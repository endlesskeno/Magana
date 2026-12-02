/* Magana — a personal language-learning app. No accounts, no servers, no API keys.
   Everything is stored on this device (localStorage + Cache Storage). */
(() => {
  'use strict';

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let toastTimer;
  function toast(msg, ms = 2600) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  const LANGS = {
    ha: { name: 'Hausa', phase: 'Now · Phase 1' },
    fr: { name: 'French', phase: 'Next · Phase 2' },
    ar: { name: 'Arabic', phase: 'Later · Phase 3' },
  };
  const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];
  const INTERVALS = [1, 1, 3, 7, 14, 30, 60, 120]; // days, by Leitner box

  // Hand-drawn line doodles (drawn for Magana, stroke follows the text colour)
  const svgOpen = (w, h) => `<svg class="doodle" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
  const DOODLE = {
    tea: svgOpen(200, 150) + '<path d="M52 78 C58 77 86 78 86 78 C108 79 118 77 120 78 C121 96 117 118 86 120 C58 121 52 100 52 78 Z"/><path d="M119 86 C134 82 140 92 136 100 C133 106 124 108 116 105"/><path d="M40 128 C70 136 110 136 136 127"/><path d="M74 66 C66 58 80 52 72 42 C66 34 76 30 74 24"/><path d="M96 64 C88 56 102 50 94 40 C88 32 98 28 96 22"/><path d="M150 46 C138 46 132 36 138 26 C142 16 156 12 166 16 C178 12 190 22 186 34 C190 44 178 52 166 48 C160 52 154 50 150 46 Z"/><circle cx="136" cy="60" r="4"/><circle cx="128" cy="70" r="2.4"/><path d="M156 28 C156 22 166 20 168 26 C170 31 162 32 162 37"/><circle cx="162" cy="42" r="1.2"/></svg>',
    keke: svgOpen(220, 140) + '<path d="M44 98 C46 76 52 50 60 36 C64 30 70 28 78 28 L150 29 C160 28 166 34 168 44 L176 98"/><path d="M54 31 C90 21 130 22 168 31"/><path d="M70 42 L112 42 L112 70 L64 70 C66 58 68 50 70 42 Z"/><path d="M124 42 L156 43 C160 52 162 60 163 70 L124 70 Z"/><path d="M38 98 C80 99 140 97 188 98"/><circle cx="66" cy="108" r="13"/><circle cx="150" cy="108" r="13"/><circle cx="66" cy="108" r="3"/><circle cx="150" cy="108" r="3"/><path d="M176 98 L192 110"/><circle cx="196" cy="112" r="9"/><path d="M8 58 L28 58"/><path d="M14 72 L32 72"/><path d="M6 86 L24 86"/></svg>',
    talk: svgOpen(200, 140) + '<path d="M30 30 C30 18 40 12 54 12 L104 12 C118 13 126 20 126 32 L126 54 C126 66 118 73 104 73 L66 74 L46 92 L52 74 C38 73 30 66 30 54 Z"/><path d="M48 34 C70 33 90 35 108 34"/><path d="M48 51 C62 50 78 52 92 51"/><path d="M110 86 C110 80 116 78 122 78 L166 78 C176 78 182 84 182 94 L182 106 C182 116 176 121 166 121 L156 121 L162 134 L142 121 L124 121 C114 121 110 115 110 106 Z"/><path d="M126 96 C140 95 154 97 166 96"/><path d="M126 108 C136 107 146 109 152 108"/></svg>',
  };
  const doodleFor = (text) => /\b(tea|water|drink(ing)?|eat(ing)?|food|thank you)\b/i.test(text) ? DOODLE.tea
    : /\b(market|going|coming|home|far|close|journey|keke|working|where|east|groundnuts)\b/i.test(text) ? DOODLE.keke : DOODLE.talk;
  const PLAY_SVG = '<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M3 2 L18 11 L3 20 Z" fill="#111" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>';
  const PLAY_SVG_LIME = PLAY_SVG.split('#111').join('#D6F15A');

  // ---------- state ----------
  const KEY = 'magana.v1';
  const defaults = () => ({
    v: 1, lang: 'ha', started: dayKey(),
    settings: { pause: 6, dataSaver: 'auto', handsFree: false, cue: '', friend: '', rate: 0.95 },
    days: {},            // { 'YYYY-MM-DD': { ha: {min, mode, n}, fr: {...} } }
    pos: { ha: 0 },      // index into the flattened course steps
    deck: {},            // { 'ha:u1-03': { box, due, seen } }
    missions: {},        // { 'YYYY-MM-DD': { id, done } }
    fr: { track: 18 },
    tried: {},           // media items tried
    listen: {},          // last phrase reached in each native recording
    flags: {},           // sentences flagged for a native speaker to check
  });
  let S = load();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) { const d = defaults(); return { ...d, ...s, settings: { ...d.settings, ...s.settings }, fr: { ...d.fr, ...s.fr } }; }
    } catch (e) { /* fall through */ }
    return defaults();
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  // ---------- network / data saver ----------
  function connType() { const c = navigator.connection; return c ? { type: c.type, saveData: c.saveData } : {}; }
  function saverActive() {
    const m = S.settings.dataSaver;
    if (m === 'on') return true;
    if (m === 'off') return !navigator.onLine;
    const c = connType();
    return !navigator.onLine || c.type === 'cellular' || c.saveData === true;
  }
  function renderNetChip() {
    const chip = $('#netChip');
    const m = S.settings.dataSaver;
    let label, cls = '';
    if (!navigator.onLine) { label = '✈ Offline'; cls = 'off'; }
    else if (saverActive()) { label = '💾 Data saver'; cls = 'saver'; }
    else label = '🛜 Online';
    chip.textContent = label + (m === 'auto' ? ' · auto' : '');
    chip.className = 'chip ' + cls;
  }
  $('#netChip').addEventListener('click', () => {
    const order = ['auto', 'on', 'off'];
    S.settings.dataSaver = order[(order.indexOf(S.settings.dataSaver) + 1) % 3];
    save(); renderNetChip();
    toast({ auto: 'Auto: data saver turns on when you are offline or on mobile data.', on: 'Data saver ON: only downloaded audio plays, and streaming links ask before opening.', off: 'Data saver OFF: streaming allowed.' }[S.settings.dataSaver], 4000);
    render();
  });
  addEventListener('online', () => { renderNetChip(); render(); });
  addEventListener('offline', () => { renderNetChip(); render(); });
  if (navigator.connection) navigator.connection.addEventListener?.('change', () => { renderNetChip(); });

  // ---------- course data ----------
  const course = (lang = S.lang) => (window.COURSE || {})[lang];
  function flat(lang = S.lang) {
    const c = course(lang); if (!c) return [];
    const out = [];
    c.units.forEach((u, ui) => u.steps.forEach((st, si) => out.push({ ...st, ui, si, unitId: u.id })));
    return out;
  }
  // graded practice steps: 'say' (English → build the Hausa) and 'hear' (Hausa → work out the meaning)
  const isPractice = (s) => s.t === 'say' || s.t === 'hear';
  // Unit number from its id (u10 → 10, r1 → R1), so review units don't shift the numbering
  const unitNum = (u) => (u.review ? 'R' : '') + String(u.id).replace(/^\D+/, '');
  const unitLabel = (u) => (u.review ? 'Review ' : 'Unit ') + String(u.id).replace(/^\D+/, '');
  const sayItems = (lang = S.lang) => flat(lang).filter(isPractice);
  const deckKey = (id, lang = S.lang) => `${lang}:${id}`;
  function dueReviews(lang = S.lang) {
    const today = dayKey();
    const byId = Object.fromEntries(sayItems(lang).map((s) => [s.id, s]));
    return Object.entries(S.deck)
      .filter(([k, v]) => k.startsWith(lang + ':') && v.due <= today)
      .sort((a, b) => a[1].due.localeCompare(b[1].due))
      .map(([k]) => byId[k.slice(lang.length + 1)])
      .filter(Boolean);
  }
  const knownCount = (lang = S.lang) => Object.keys(S.deck).filter((k) => k.startsWith(lang + ':')).length;

  function schedule(item, g) {
    const k = deckKey(item.id);
    const c = S.deck[k] || { box: 0, seen: 0 };
    if (g === 'good') c.box = Math.min(c.box + 1, INTERVALS.length - 1);
    else if (g === 'ok') c.box = Math.max(c.box, 1);
    else c.box = 0;
    c.seen += 1;
    c.due = addDays(dayKey(), INTERVALS[c.box]);
    S.deck[k] = c;
  }

  // ---------- consistency ----------
  const didDay = (k) => !!(S.days[k] && Object.keys(S.days[k]).length);
  function logDay(lang, data) {
    const k = dayKey();
    S.days[k] = S.days[k] || {};
    const prev = S.days[k][lang] || { min: 0, n: 0 };
    S.days[k][lang] = { min: prev.min + (data.min || 0), n: prev.n + (data.n || 0), mode: data.mode || prev.mode };
    save();
  }
  function consistency() {
    const t = dayKey(), y = addDays(t, -1);
    const any = Object.keys(S.days).length > 0;
    if (didDay(t)) return { kind: 'done', title: 'Done for today ✓', msg: 'Anything more today is a bonus. Go use a phrase on a real person.' };
    if (!any) return { kind: 'new', title: 'Day one', msg: 'Start small: the 5-minute session is enough.' };
    if (didDay(y)) return { kind: 'ok', title: 'You practised yesterday', msg: 'Keep the chain going. Even 5 minutes counts as a full day.' };
    return { kind: 'twice', title: "Don't miss twice", msg: 'Missing one day changes nothing. Missing two starts to. Do the 5-minute session now — that is all.' };
  }
  function last7() { const t = dayKey(); return [...Array(7)].map((_, i) => addDays(t, i - 6)); }
  function countDays(n) { const t = dayKey(); let c = 0; for (let i = 0; i < n; i++) if (didDay(addDays(t, -i))) c++; return c; }
  function bestNeverMissTwice() {
    // longest run of days with no two consecutive misses
    const keys = Object.keys(S.days).sort(); if (!keys.length) return 0;
    let best = 0, run = 0, misses = 0, k = keys[0]; const end = dayKey();
    while (k <= end) {
      if (didDay(k)) { run++; misses = 0; } else { misses++; if (misses >= 2) run = 0; else run++; }
      best = Math.max(best, run); k = addDays(k, 1);
    }
    return best;
  }

  // ---------- missions ----------
  function todaysMission() {
    const c = course(); if (!c || !c.missions) return null;
    const t = dayKey();
    const stored = S.missions[t];
    if (stored && stored.done) return { ...c.missions.find((m) => m.id === stored.id), done: true };
    // only missions whose phrase you have already practised
    const pool = c.missions.filter((m) => S.deck[deckKey(m.needs)]);
    if (!pool.length) return null;
    if (stored && pool.some((m) => m.id === stored.id)) return { ...pool.find((m) => m.id === stored.id), done: false };
    const seed = [...t].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const fresh = pool.filter((m) => !Object.values(S.missions).some((x) => x.id === m.id && x.done));
    const list = fresh.length ? fresh : pool;
    const m = list[seed % list.length];
    S.missions[t] = { id: m.id, done: false }; save();
    return { ...m, done: false };
  }

  // ---------- speech + audio ----------
  let voices = [];
  const loadVoices = () => { voices = speechSynthesis.getVoices(); };
  if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function pickVoice(lang) {
    const prefs = { en: ['en-NG', 'en-GB', 'en-US', 'en'], fr: ['fr-FR', 'fr'], ar: ['ar-SA', 'ar'] }[lang] || [lang];
    for (const p of prefs) { const v = voices.find((x) => x.lang.replace('_', '-').startsWith(p)); if (v) return v; }
    return null;
  }
  function speak(text, lang = 'en') {
    return new Promise((res) => {
      if (!('speechSynthesis' in window) || !text) return res();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice(lang); if (v) u.voice = v;
      u.lang = v ? v.lang : (lang === 'en' ? 'en-GB' : lang);
      u.rate = S.settings.rate;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      speechSynthesis.speak(u);
      setTimeout(fin, 1500 + text.length * 85);
    });
  }
  const audioEl = new Audio(); audioEl.preload = 'auto';
  window.__maganaAudio = audioEl; // handy for debugging playback from the console
  // Plays a recording, or a clip { src, start, end } inside a long one (Listen & Repeat).
  // btn (optional): the play button that was tapped — it shows "loading" and any problem is explained.
  async function playClip(a, btn) {
    if (!a) return false;
    const c = typeof a === 'string' ? { src: a } : a;
    const say = (msg) => { if (btn) toast(msg, 4500); };
    const local = c.src.startsWith('blob:'); // a friend's recording, stored on this phone: always plays, even offline
    const cached = local || ('caches' in window ? await caches.match(new URL(c.src, location.href).href).catch(() => null) : null);
    if (!cached) {
      if (!navigator.onLine) { say('You are offline and this recording is not downloaded. Download the unit on Wi-Fi (Learn tab → ⬇).'); return false; }
      // Lesson recordings are tiny files (a few KB), so they may stream even on mobile data.
      // Data saver still holds back the long recordings (Listen & Repeat), and everything when it is set to ON.
      if (saverActive() && (S.settings.dataSaver === 'on' || c.start != null)) {
        say(S.settings.dataSaver === 'on'
          ? 'Data saver is ON, so only downloaded audio plays. Tap the chip at the top to change it, or download the unit on Wi-Fi.'
          : 'This long recording is not downloaded, and you seem to be on mobile data. Download it on Wi-Fi first.');
        return false;
      }
    }
    if (cancelClip) cancelClip(); // a new sound always cancels the previous one completely
    if (btn) btn.classList.add('loading');
    return new Promise((res) => {
      const el = audioEl;
      let done = false, started = false;
      const finish = (ok) => {
        if (done) return; done = true;
        clearTimeout(slow);
        if (btn) btn.classList.remove('loading');
        ['timeupdate', 'ended', 'error', 'loadedmetadata', 'seeked', 'playing'].forEach((ev, i) => el.removeEventListener(ev, [onTime, onEnd, onErr, onMeta, onSeeked, onPlaying][i]));
        if (cancelClip === cancel) cancelClip = null;
        res(ok);
      };
      const cancel = () => { el.pause(); finish(false); };
      const onEnd = () => finish(true);
      const onErr = (e) => {
        if (!done && btn) say(e && e.name === 'NotAllowedError'
          ? 'Your phone blocked the sound. Tap ▶ again.'
          : 'The recording could not play. Check your connection — or download the unit on Wi-Fi so it works offline.');
        finish(false);
      };
      const onPlaying = () => { started = true; if (btn) btn.classList.remove('loading'); };
      // If nothing has started after 15 s, stop waiting and say why.
      const slow = setTimeout(() => { if (!started) { say('The recording is taking too long to load. Check your connection, or download the unit on Wi-Fi.'); el.pause(); finish(false); } }, 15000);
      const onTime = () => { if (c.end != null && el.currentTime >= c.end) { el.pause(); finish(true); } };
      // Only play once we are really at the clip's start — never play the wrong part of a long recording.
      const onSeeked = () => { if (Math.abs(el.currentTime - c.start) > 0.75) return onErr(); el.play().catch(onErr); };
      const onMeta = () => { if (c.start) { el.addEventListener('seeked', onSeeked); el.currentTime = c.start; } else el.play().catch(onErr); };
      el.addEventListener('timeupdate', onTime); el.addEventListener('ended', onEnd); el.addEventListener('error', onErr);
      el.addEventListener('loadedmetadata', onMeta); el.addEventListener('playing', onPlaying);
      cancelClip = cancel;
      el.pause(); el.src = c.src; el.load();
    });
  }
  let cancelClip = null;
  function stopAll() { try { speechSynthesis.cancel(); } catch (e) {} if (cancelClip) cancelClip(); audioEl.pause(); }

  // ---------- FRIEND RECORDINGS ("Record a friend") ----------
  // A Hausa speaker records, on this phone, the lines that have no native recording yet.
  // Kept in IndexedDB (the audio itself) and never uploaded. Keyed by language + the Hausa words,
  // so one recording serves every step with the same words.
  const FRIEND = new Map(); // 'ha:na gode' → { url, by, at, ha, en }
  const friendKey = (ha, lang = S.lang) => lang + ':' + String(ha).toLowerCase().replace(/[“”"?!.,…:;()]/g, ' ').replace(/\s+/g, ' ').trim();
  let friendDbP = null;
  function friendDb() {
    if (!friendDbP) friendDbP = new Promise((res, rej) => {
      const r = indexedDB.open('magana-voices', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('voices', { keyPath: 'key' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return friendDbP;
  }
  async function friendTx(mode, fn) {
    const db = await friendDb();
    return new Promise((res, rej) => {
      const tx = db.transaction('voices', mode); let out;
      const req = fn(tx.objectStore('voices'));
      if (req) req.onsuccess = () => { out = req.result; };
      tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  }
  function rememberFriend(v) {
    const old = FRIEND.get(v.key); if (old) URL.revokeObjectURL(old.url);
    FRIEND.set(v.key, { url: URL.createObjectURL(v.blob), by: v.by, at: v.at, ha: v.ha, en: v.en });
  }
  async function loadFriend() { try { ((await friendTx('readonly', (st) => st.getAll())) || []).forEach(rememberFriend); } catch (e) { /* no IndexedDB: feature just stays empty */ } }
  async function saveFriend(it, blob, by) {
    const v = { key: friendKey(it.ha), lang: S.lang, ha: it.ha, en: it.en, by, at: dayKey(), blob, type: blob.type };
    await friendTx('readwrite', (st) => st.put(v)); rememberFriend(v);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // ask the phone not to clear them
  }
  async function deleteFriend(key) {
    await friendTx('readwrite', (st) => st.delete(key));
    const old = FRIEND.get(key); if (old) URL.revokeObjectURL(old.url); FRIEND.delete(key);
  }
  // What a step plays: the native recording if there is one, otherwise a friend's.
  function audioFor(it) {
    if (it.audio) return it.audio;
    const v = it.ha && FRIEND.get(friendKey(it.ha));
    return v ? { src: v.url, credit: '🎙 recorded by ' + (v.by || 'a friend'), friend: true } : null;
  }
  // Lines still waiting for a voice: from the current unit to the end, then the earlier units.
  // Frames with "…" (Ban … ba) are left out — there is nothing natural to read.
  function recordList() {
    const c = course(); if (!c) return [];
    const all = flat(); const pos = S.pos[S.lang] || 0;
    const cur = all.length ? all[Math.min(pos, all.length - 1)].ui : 0;
    const order = c.units.map((u, ui) => ui).sort((a, b) => ((a < cur) - (b < cur)) || a - b);
    const seen = new Set(), out = [];
    for (const ui of order) for (const s of c.units[ui].steps) {
      if (!['meet', 'say', 'hear'].includes(s.t) || s.audio || !s.ha || s.ha.includes('…')) continue;
      const k = friendKey(s.ha); if (seen.has(k) || FRIEND.has(k)) continue;
      seen.add(k); out.push({ ...s, unitName: unitLabel(c.units[ui]) });
    }
    return out;
  }

  let recorder = null; // { items, i, by, state: 'idle' | 'rec' | 'review', stream, mr, blob, url, single, kept }
  function openRecorder(items, single) {
    if (!items.length) { toast('Every line has a recording. Madalla!'); return; }
    stopAll();
    recorder = { items, i: 0, by: (S.settings.recBy || S.settings.friend || '').trim(), state: 'idle', single: !!single, kept: 0 };
    render(); scrollTo(0, 0);
  }
  function closeRecorder() {
    const R = recorder; if (!R) return;
    clearTimeout(R.limit);
    try { if (R.mr && R.mr.state !== 'inactive') { R.mr.onstop = null; R.mr.stop(); } } catch (e) {}
    if (R.stream) R.stream.getTracks().forEach((t) => t.stop());
    if (R.url) URL.revokeObjectURL(R.url);
    recorder = null; stopAll();
  }
  async function recStart() {
    const R = recorder;
    try {
      if (!R.stream) R.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) { toast('The microphone is not available. Allow microphone access for Magana, then tap ● again.', 5000); return; }
    if (recorder !== R) return;
    stopAll();
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    R.chunks = [];
    R.mr = new MediaRecorder(R.stream, type ? { mimeType: type } : undefined);
    R.mr.ondataavailable = (e) => { if (e.data && e.data.size) R.chunks.push(e.data); };
    R.mr.onstop = () => {
      if (recorder !== R) return;
      R.blob = new Blob(R.chunks, { type: (R.mr && R.mr.mimeType) || type || 'audio/webm' });
      if (R.url) URL.revokeObjectURL(R.url);
      R.url = URL.createObjectURL(R.blob); R.mr = null; R.state = 'review';
      render(); playClip({ src: R.url });
    };
    R.mr.start(); R.state = 'rec'; render();
    R.limit = setTimeout(() => recStop(), 20000); // nobody needs more than 20 s for one line
  }
  function recStop() {
    const R = recorder; if (!R || !R.mr || R.mr.state !== 'recording') return;
    clearTimeout(R.limit);
    const mr = R.mr; setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, 350); // don't clip the last syllable
  }
  function recNext() {
    const R = recorder;
    if (R.url) URL.revokeObjectURL(R.url);
    R.blob = null; R.url = null; R.state = 'idle'; R.i++;
    if (R.single && R.i >= R.items.length) { closeRecorder(); render(); return; }
    render();
  }
  function viewRecorder() {
    const R = recorder; const it = R.items[R.i];
    if (!it) {
      view().innerHTML = `<div class="tile lime"><div class="label">Recording session done</div><h1 style="font-size:64px;margin:10px 0 6px">MADALLA!</h1>
        <div>${R.kept} new recording${R.kept === 1 ? '' : 's'}${R.by ? ' by <b>' + esc(R.by) + '</b>' : ''}. They now play in your lessons.</div>
        <div class="small" style="margin-top:8px">Say thank you: <b>Na gode sosai!</b></div></div>
        <button class="cta" type="button" id="recDone">Back to Progress <span>→</span></button>`;
      $('#recDone').onclick = () => { closeRecorder(); tab = 'progress'; render(); };
      return;
    }
    const len = it.ha.length;
    const pct = Math.round((R.i / R.items.length) * 100);
    const flagged = !!S.flags[deckKey(it.id)];
    const msg = R.state === 'rec' ? 'Recording… tap ■ when they finish.'
      : R.state === 'review' ? 'Listen back. Keep it, or record again.'
      : 'Tap ● and hand the phone over.';
    view().innerHTML = `<div class="runner">
      <div class="runner-head"><button class="x" id="recX" type="button" aria-label="Stop recording">✕</button>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <span class="count-label">${R.single ? 'record' : `${R.i + 1} / ${R.items.length}`}</span></div>
      <div class="tile lime meet">
        <div class="label">Record a friend · ${esc(it.unitName || '')}${R.by ? ' · ' + esc(R.by) : ''}</div>
        <div class="hand">Don Allah, karanta wannan — please say this the way you normally would.</div>
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(it.ha)}</div>
        <div class="meet-en">${esc(it.en)}</div>
      </div>
      <div class="row" style="gap:14px;margin:16px 2px">
        <button class="rec ${R.state === 'rec' ? 'live' : ''}" id="recGo" type="button" aria-label="${R.state === 'rec' ? 'Stop' : 'Record'}">${R.state === 'rec' ? '■' : '●'}</button>
        <div class="small">${msg}</div></div>
      ${R.state === 'review' ? `<button class="cta" id="recKeep" type="button">Keep it <span>✓</span></button>
        <div class="row" style="gap:10px;margin:10px 0"><button class="btn ghost small" id="recPlay" type="button">▶ Listen again</button>
          <button class="btn ghost small" id="recAgain" type="button">↺ Record again</button></div>` : ''}
      <div class="row spread" style="margin-top:6px">
        <button class="lazy hand" id="recSkip" type="button" style="width:auto">${R.single ? 'Cancel' : 'Skip →'}</button>
        <button class="flag ${flagged ? 'on' : ''}" id="recFlag" type="button" style="color:var(--ink)">⚑ ${flagged ? 'Flagged: not natural' : 'Not natural Hausa?'}</button></div>
    </div>`;
    $('#recX').onclick = () => { const k = R.kept; closeRecorder(); render(); if (k) toast(`${k} recording${k === 1 ? '' : 's'} kept. Na gode!`); };
    $('#recGo').onclick = () => (R.state === 'rec' ? recStop() : recStart());
    $('#recSkip').onclick = () => { if (R.state === 'rec') return; if (R.single) { closeRecorder(); render(); } else recNext(); };
    $('#recFlag').onclick = () => {
      const k = deckKey(it.id);
      if (S.flags[k]) delete S.flags[k];
      else {
        const fix = prompt('What would a Hausa speaker say instead? (optional — type it, or leave empty)', '');
        S.flags[k] = { en: it.en, ha: it.ha, at: dayKey(), fix: (fix || '').trim() };
      }
      save(); render();
    };
    if (R.state === 'review') {
      $('#recPlay').onclick = (e) => playClip({ src: R.url }, e.currentTarget);
      $('#recAgain').onclick = () => { stopAll(); R.state = 'idle'; recStart(); };
      $('#recKeep').onclick = async (e) => {
        e.currentTarget.disabled = true; stopAll();
        try { await saveFriend(it, R.blob, R.by); R.kept++; recNext(); }
        catch (err) { toast('Could not save the recording on this phone (storage full?).', 4500); e.currentTarget.disabled = false; }
      };
    }
  }

  var updateReady = false; // set when a new app version has taken over (see boot)

  // ---------- routing ----------
  let tab = 'today';
  let runner = null; // active session
  let ui = { level: 0, type: 'all' };
  const view = () => $('#view');

  function renderLangs() {
    $('#langs').innerHTML = Object.entries(LANGS).map(([k, l]) =>
      `<button type="button" data-lang="${k}" class="${S.lang === k ? 'on' : ''}">${l.name}<small>${l.phase}</small></button>`).join('');
    $$('#langs button').forEach((b) => b.addEventListener('click', () => {
      if (runner) { if (!confirm('Leave the session? Progress so far is saved.')) return; endRunner(false); }
      closePlayer(); closeRecorder(); S.lang = b.dataset.lang; save(); render();
    }));
  }
  function renderTabs() { $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); }
  $$('#tabs button').forEach((b) => b.addEventListener('click', () => {
    if (runner) { if (!confirm('Leave the session? Progress so far is saved.')) return; endRunner(false); }
    closePlayer(); closeRecorder(); tab = b.dataset.tab; render(); scrollTo(0, 0);
  }));

  function render() {
    // a new version arrived while a lesson was running: refresh as soon as the lesson ends
    if (updateReady && !runner && !player && !recorder) { location.reload(); return; }
    renderLangs(); renderTabs(); renderNetChip();
    if (recorder) return viewRecorder();
    if (runner) return renderRunner();
    ({ today: viewToday, learn: viewLearn, media: viewMedia, progress: viewProgress, settings: viewSettings }[tab])();
  }

  // ---------- TODAY ----------
  function dotsHtml() {
    const t = dayKey(), L = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return `<div class="dots" aria-label="Last 7 days">${last7().map((k) => {
      const [y, m, d] = k.split('-').map(Number);
      return `<span class="dot ${didDay(k) ? 'on' : ''} ${k === t ? 'today' : ''}" title="${k}">${L[new Date(y, m - 1, d).getDay()]}</span>`;
    }).join('')}</div>`;
  }
  function statusCard() {
    const st = consistency();
    const note = { done: 'done for today ✓', ok: 'never miss twice ✓', twice: 'don’t miss twice — 5 min now', new: 'day one · start small' }[st.kind];
    return `<div class="week"><div><div class="label">This week</div>${dotsHtml()}</div><div class="hand">${esc(note)}</div></div>
      ${st.kind === 'twice' ? `<div class="small muted" style="margin:4px 2px 0">${esc(st.msg)}</div>` : ''}
      ${S.settings.cue ? `<div class="small muted" style="margin:4px 2px 0">Your plan: <b>${esc(S.settings.cue)}</b></div>` : `<div class="small" style="margin:4px 2px 0"><a href="#" data-go="settings">Set your “after I ___, I study” plan →</a></div>`}`;
  }
  function viewToday() {
    if (S.lang === 'fr') return viewTodayFrench();
    if (S.lang === 'ar') return viewTodayArabic();
    const c = course(); const all = flat(); const pos = S.pos.ha || 0;
    const due = dueReviews().length; const finished = pos >= all.length;
    const cur = all[Math.min(pos, all.length - 1)]; const unit = c.units[cur.ui];
    const m = todaysMission();
    let start = 0; for (let i = 0; i < cur.ui; i++) start += c.units[i].steps.length;
    const left = unit.steps.slice(Math.max(0, pos - start)).filter(isPractice).length;
    const headline = finished ? 'MADALLA!' : (unit.headline || unit.title);
    view().innerHTML = `
      ${statusCard()}
      <div class="tile lime hero" style="margin-top:14px">
        <div><span class="pill">${finished ? 'Phase 1 complete' : `${unitLabel(unit)}${unit.review ? '' : ' · ' + esc(unit.short || unit.title)}`}</span></div>
        <div class="headline ${headline.length > 9 ? 'long' : ''}">${headline.split(' ').map(esc).join('<br>')}</div>
        <div class="hero-foot"><span class="serif">${esc(finished ? '“Wonderful.”' : (unit.tagline || ''))}</span>
          <span class="label">${finished ? 'next: your 5-minute conversation' : `${left} left in unit`} · ${due} to review</span></div>
      </div>
      <div class="bento2 notched" style="margin-top:10px">
        <div class="tile sky"><div class="num">${knownCount()}</div><div class="caption">sentences you<br>can say</div></div>
        <div class="tile pink"><div class="num">${countDays(7)}/7</div><div class="caption">days this week —<br>sannu-sannu</div></div>
      </div>
      <button class="cta" data-act="full" type="button">Start today’s session <span>→</span></button>
      <button class="lazy hand" data-act="lazy" type="button">or a lazy day · 5 minutes</button>
      <label class="switch small"><span>🎧 Hands-free (traffic, walking)</span><input type="checkbox" id="hf" ${S.settings.handsFree ? 'checked' : ''}></label>
      ${m ? `<div class="tile mint mission"><div class="label">Today’s mission</div>
        <div class="ha">${esc(m.ha)}</div><div class="small">${esc(m.text)}</div>
        <button class="btn small ${m.done ? 'primary' : ''}" data-act="mission" type="button" style="margin-top:12px">${m.done ? '✓ Done — nice!' : 'I did it'}</button>${DOODLE.keke}</div>`
        : `<div class="tile mint mission"><div class="label">Today’s mission</div><div class="small" style="margin-top:8px">Finish your first session to unlock a phrase to use on a real person today.</div>${DOODLE.keke}</div>`}
      <div class="tile"><div class="label">Reward</div><div style="margin-top:6px">After your session, pick something from <a href="#" data-go="media">Culture</a> — music, a Kannywood scene, BBC Hausa. Keep a favourite just for after practice.</div></div>`;
    wireToday();
  }
  function wireToday() {
    $$('[data-act=full]').forEach((b) => b.onclick = () => startRunner('full'));
    $$('[data-act=lazy]').forEach((b) => b.onclick = () => startRunner('lazy'));
    const hf = $('#hf'); if (hf) hf.onchange = () => { S.settings.handsFree = hf.checked; save(); };
    $$('[data-act=mission]').forEach((b) => b.onclick = () => { const t = dayKey(); if (S.missions[t]) { S.missions[t].done = !S.missions[t].done; save(); if (S.missions[t].done) toast('That is the real goal. Well done.'); render(); } });
    $$('[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); tab = a.dataset.go; render(); });
  }
  function viewTodayFrench() {
    const n = S.fr.track;
    view().innerHTML = `
      ${statusCard()}
      <div class="card stack">
        <div class="prompt-label">French · Language Transfer</div>
        <h2>Next: track ${n + 1}</h2>
        <div class="muted small">French is Phase 2 (after your Hausa base, around month 5). When you start, go back to about track 10 as review. You can still log a track any time — it counts as a practice day.</div>
        <a class="btn ghost big" href="https://www.languagetransfer.org/" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">Open Language Transfer ↗</a>
        <button class="btn primary big" data-act="track" type="button">✓ I finished track ${n + 1}</button>
        <div class="row"><button class="btn small ghost" data-act="minus" type="button">− track</button><button class="btn small ghost" data-act="plus" type="button">+ track</button><span class="small muted">Adjust if the number is wrong</span></div>
      </div>
      <div class="card"><div class="prompt-label">Tip</div>Language Transfer tracks download inside its own app, so they work offline. Pause before every answer and say it out loud — that pause is the whole method.</div>`;
    $('[data-act=track]').onclick = () => { S.fr.track++; logDay('fr', { min: 10, n: 1, mode: 'lt' }); toast(`Track ${S.fr.track} logged. Practice day counted.`); render(); };
    $('[data-act=minus]').onclick = () => { S.fr.track = Math.max(0, S.fr.track - 1); save(); render(); };
    $('[data-act=plus]').onclick = () => { S.fr.track++; save(); render(); };
    $$('[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); tab = a.dataset.go; render(); });
  }
  function viewTodayArabic() {
    view().innerHTML = `
      ${statusCard()}
      <div class="card stack"><div class="prompt-label">Arabic · Phase 3</div><h2>Not yet — and that's the plan</h2>
      <div class="muted">One language at a time. For now Arabic is ear-training only: if you like, play some Arabic music from the Culture tab. When Phase 3 starts we'll begin with the alphabet (1–2 weeks), then core Modern Standard Arabic, then the dialect of wherever the work is.</div>
      <button class="btn" data-go="media" type="button">Browse Arabic culture</button></div>`;
    $$('[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); tab = a.dataset.go; render(); });
  }

  // ---------- SESSION RUNNER ----------
  function startRunner(mode) {
    const all = flat(); const reviews = dueReviews();
    const items = [];
    const maxReview = mode === 'full' ? 10 : 5;
    reviews.slice(0, maxReview).forEach((s) => items.push({ ...s, review: true }));
    let newSay = mode === 'full' ? 12 : (items.length ? 0 : 4);
    let p = S.pos[S.lang] || 0;
    while (p < all.length && newSay > 0) { const st = all[p]; items.push({ ...st, review: false, flat: p }); if (isPractice(st)) newSay--; p++; }
    if (!items.length) { toast('Nothing due and the course is finished for now. More units are coming!'); return; }
    runner = { mode, items, i: 0, phase: 'prompt', t0: Date.now(), n: 0, token: Math.random() };
    render(); scrollTo(0, 0);
  }
  function endRunner(completed) {
    stopAll();
    if (runner && (completed || runner.n >= 3)) {
      const min = Math.max(1, Math.round((Date.now() - runner.t0) / 60000));
      logDay(S.lang, { min, n: runner.n, mode: runner.mode });
    }
    const r = runner; runner = null;
    return r;
  }
  function advanceRunner() {
    const it = runner.items[runner.i];
    if (!it.review && it.flat != null) S.pos[S.lang] = Math.max(S.pos[S.lang] || 0, it.flat + 1);
    save();
    runner.i++; runner.phase = 'prompt'; runner.token = Math.random();
    if (runner.i >= runner.items.length) return finishRunner();
    render();
  }
  function finishRunner() {
    const r = endRunner(true);
    const min = Math.max(1, Math.round((Date.now() - r.t0) / 60000));
    const m = todaysMission();
    view().innerHTML = `
      <div class="tile lime"><div class="label">Session done</div><h1 style="font-size:64px;margin:10px 0 6px">MADALLA!</h1>
        <div>${min} min · ${r.n} sentence${r.n === 1 ? '' : 's'} practised · you can now say <b>${knownCount()}</b> sentences.</div>
        ${dotsHtml()}</div>
      ${m ? `<div class="tile mint mission"><div class="label">Now use it</div><div class="ha">${esc(m.ha)}</div><div class="small">${esc(m.text)}</div>${DOODLE.keke}</div>` : ''}
      <div class="tile pink"><div class="label">Your reward</div><div style="margin-top:6px">${rewardPick()}</div></div>
      <button class="cta" type="button" id="backHome">Back to Today <span>→</span></button>`;
    $('#backHome').onclick = () => { tab = 'today'; render(); };
  }
  function rewardPick() {
    const list = (window.MEDIA || []).filter((m) => m.lang === S.lang && m.level <= 1 && !(saverActive() && m.data));
    if (!list.length) return 'Put on a song in the language you are learning.';
    const m = list[(new Date().getDate()) % list.length];
    return `<b>${esc(m.title)}</b> <span class="muted">— ${esc(m.by || '')}</span><br><span class="small">${esc(m.how || m.why)}</span>${m.url ? `<br><a href="${esc(m.url)}" target="_blank" rel="noopener">Open ↗</a>` : ''}`;
  }

  function renderRunner() {
    const r = runner; const it = r.items[r.i];
    const au = audioFor(it); // native recording, or a friend's
    // cards without a native recording can be recorded by a Hausa speaker, right here
    const recBtn = !it.audio && it.ha && !it.ha.includes('…') ? `<button class="flag" id="recThis" type="button">🎙 ${au ? 'Record again' : 'Record a friend'}</button>` : '';
    const pct = Math.round((r.i / r.items.length) * 100);
    const hf = S.settings.handsFree;
    const head = `<div class="runner-head"><button class="x" id="quit" type="button" aria-label="Stop the session">✕</button>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <span class="count-label">${r.i + 1} / ${r.items.length}${hf ? ' · 🎧' : ''}</span></div>`;
    let body = '';
    if (it.t === 'teach') {
      body = `<div class="tile pink"><div class="label">Idea${r.mode === 'lazy' ? ' · lazy day' : ''}</div><div class="teach">${esc(it.text)}</div></div>
        <button class="cta" id="next" type="button">Continue <span>→</span></button>
        <button class="lazy hand" id="replay" type="button">🔊 read it to me</button>`;
    } else if (it.t === 'meet') {
      // Meet it first: hear and see the Hausa, say it, THEN learn what it means. Nothing is ever asked before it is met.
      const len = it.ha.length;
      const credit = au && au.credit ? au.credit : 'native speaker';
      body = `<div class="tile lime meet"><div class="label">New ${esc(it.kind || (it.ha.includes(' ') ? 'phrase' : 'word'))}${r.mode === 'lazy' ? ' · lazy day' : ''}</div>
        ${au ? `<button class="play dark" id="play" type="button" aria-label="Play the native speaker">${PLAY_SVG_LIME}</button>` : ''}
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(it.ha)}</div>
        ${r.phase === 'prompt'
          ? `<div class="hand">${au ? 'listen, then say it out loud — twice' : 'no recording yet — say it the way it’s written'}</div>`
          : `<div class="meet-en">${esc(it.en)}</div>${it.note ? `<div class="hand" style="margin-top:6px">${esc(it.note)}</div>` : ''}${recBtn ? `<div style="margin-top:4px">${recBtn}</div>` : ''}`}
        ${au ? `<div class="no-audio" style="margin-top:10px">▶ ${esc(credit)}</div>` : ''}</div>
        ${r.phase === 'prompt'
          ? `<button class="cta" id="reveal" type="button">What does it mean? <span>→</span></button>`
          : `<button class="cta" id="next" type="button">Got it <span>→</span></button>`}`;
    } else if (it.t === 'hear' && r.phase === 'prompt') {
      // Hear it, understand it: real Hausa first — the learner works out the meaning, then checks.
      const len = it.ha.length;
      body = `<div class="tile sky prompt-tile"><div class="label">What does this mean?${it.review ? '<span class="review-tag">review</span>' : ''}</div>
        ${au ? `<button class="play dark hear-play" id="play" type="button" aria-label="Play the native speaker">${PLAY_SVG_LIME}</button>` : ''}
        <div class="answer hear-ha ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(it.ha)}</div>
        <div class="label" style="opacity:.55">${au ? 'Listen · say the meaning out loud' : 'Read it aloud · say the meaning'}</div></div>
        <button class="cta" id="reveal" type="button">Show meaning <span>→</span></button>`;
    } else if (it.t === 'hear') {
      const flagged = !!S.flags[deckKey(it.id)];
      body = `<div class="panel"><div class="label">${esc(it.ha)}</div>
        ${au ? `<button class="play" id="play" type="button" aria-label="Play the native speaker">${PLAY_SVG}</button>` : ''}
        <div class="meet-en" style="margin:12px 70px 6px 0">${esc(it.en)}</div>
        ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
        <div class="row spread" style="margin-top:6px">
          <span class="no-audio">${au ? '▶ ' + esc(au.credit || 'native speaker') : 'no recording yet'}</span>
          <button class="flag ${flagged ? 'on' : ''}" id="flag" type="button">⚑ ${flagged ? 'Flagged to check' : 'Flag for a Hausa speaker'}</button>
        </div>
        ${recBtn ? `<div class="row" style="justify-content:flex-end">${recBtn}</div>` : ''}
        ${hf ? `<div class="hand" style="margin-top:14px;color:var(--lime)">hands-free: moving on…</div>` : `<div class="grade">
          <button class="btn g-miss" data-g="miss" type="button">Missed</button>
          <button class="btn g-ok" data-g="ok" type="button">Almost</button>
          <button class="btn g-good" data-g="good" type="button">Got it</button></div>`}
        </div>`;
    } else if (r.phase === 'prompt') {
      const mm = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(it.en);
      const main = mm ? mm[1] : it.en, aside = mm ? mm[2] : '';
      body = `<div class="tile sky prompt-tile"><div class="label">How would you say…${it.review ? '<span class="review-tag">review</span>' : ''}</div>
        ${doodleFor(it.en)}
        <div class="prompt">${esc(main)}</div>${aside ? `<div class="hand">(${esc(aside)})</div>` : ''}
        <div class="count"><i id="countbar"></i></div>
        <div class="label" style="opacity:.55">Think · say it out loud</div></div>
        <button class="cta" id="reveal" type="button">Show answer <span>→</span></button>`;
    } else {
      const flagged = !!S.flags[deckKey(it.id)];
      const len = it.ha.length;
      body = `<div class="panel"><div class="label">${esc(it.en)}</div>
        ${au ? `<button class="play" id="play" type="button" aria-label="Play the native speaker">${PLAY_SVG}</button>` : ''}
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(it.ha)}</div>
        ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
        <div class="row spread" style="margin-top:6px">
          <span class="no-audio">${au ? '▶ ' + esc(au.credit || 'native speaker') : 'no recording yet'}</span>
          <button class="flag ${flagged ? 'on' : ''}" id="flag" type="button">⚑ ${flagged ? 'Flagged to check' : 'Flag for a Hausa speaker'}</button>
        </div>
        ${recBtn ? `<div class="row" style="justify-content:flex-end">${recBtn}</div>` : ''}
        ${hf ? `<div class="hand" style="margin-top:14px;color:var(--lime)">hands-free: moving on…</div>` : `<div class="grade">
          <button class="btn g-miss" data-g="miss" type="button">Missed</button>
          <button class="btn g-ok" data-g="ok" type="button">Almost</button>
          <button class="btn g-good" data-g="good" type="button">Got it</button></div>`}
        </div>`;
    }
    view().innerHTML = `<div class="runner">${head}${body}</div>`;
    $('#quit').onclick = () => { const r2 = endRunner(false); render(); if (r2 && r2.n >= 3) toast('Saved. That still counts as a practice day.'); };
    const token = r.token;
    const alive = () => runner && runner.token === token;
    const rt = $('#recThis');
    if (rt) rt.onclick = () => { const u = course().units.find((x) => x.id === it.unitId); openRecorder([{ ...it, unitName: u ? unitLabel(u) : '' }], true); };

    if (it.t === 'teach') {
      $('#next').onclick = () => { stopAll(); advanceRunner(); };
      $('#replay').onclick = () => speak(it.text);
      if (hf) (async () => { await speak(it.text); await sleep(700); if (alive()) advanceRunner(); })();
    } else if (it.t === 'meet') {
      const play = $('#play'); if (play) play.onclick = () => playClip(au, play);
      if (r.phase === 'prompt') {
        const reveal = () => { if (!alive()) return; stopAll(); runner.phase = 'answer'; render(); };
        $('#reveal').onclick = reveal;
        (async () => {
          if (au) { await playClip(au); if (hf && alive()) { await sleep(2500); if (alive()) await playClip(au); } }
          if (hf) { await sleep(2500); reveal(); }
        })();
      } else {
        $('#next').onclick = () => { stopAll(); advanceRunner(); };
        if (hf) (async () => { await speak('It means: ' + it.en); await sleep(900); if (alive()) advanceRunner(); })();
      }
    } else if (it.t === 'hear' && r.phase === 'prompt') {
      // never speak the English here — the point is to work it out from the Hausa
      const reveal = () => { if (!alive()) return; stopAll(); runner.phase = 'answer'; render(); };
      $('#reveal').onclick = reveal;
      const play = $('#play'); if (play) play.onclick = () => playClip(au, play);
      (async () => {
        if (au) { await playClip(au); if (hf && alive()) { await sleep(1500); if (alive()) await playClip(au); } }
        if (hf) { await sleep(S.settings.pause * 1000); reveal(); }
      })();
    } else if (r.phase === 'prompt') {
      const reveal = () => { if (!alive()) return; stopAll(); runner.phase = 'answer'; render(); };
      $('#reveal').onclick = reveal;
      (async () => {
        await speak('How would you say: ' + it.en);
        if (!alive()) return;
        const bar = $('#countbar'); const secs = S.settings.pause;
        if (bar) { bar.style.transition = `width ${secs}s linear`; requestAnimationFrame(() => { bar.style.width = '100%'; }); }
        if (hf) { await sleep(secs * 1000); reveal(); }
      })();
    } else {
      const grade = (g) => { if (!alive()) return; stopAll(); schedule(it, g); runner.n++; advanceRunner(); };
      $$('[data-g]').forEach((b) => b.onclick = () => grade(b.dataset.g));
      const play = $('#play'); if (play) play.onclick = () => playClip(au, play);
      $('#flag').onclick = (e) => {
        const k = deckKey(it.id); const b = e.currentTarget;
        if (S.flags[k]) delete S.flags[k]; else S.flags[k] = { en: it.en, ha: it.ha, at: dayKey() };
        save(); const on = !!S.flags[k];
        b.classList.toggle('on', on); b.textContent = '⚑ ' + (on ? 'Flagged to check' : 'Flag for a Hausa speaker');
      };
      (async () => {
        if (au) await playClip(au); else await sleep(400);
        if (hf) { await sleep(au ? 1200 : 3500); if (alive()) grade('ok'); }
      })();
    }
  }

  // ---------- LEARN ----------
  function unitAudio(u) { return u.steps.filter((s) => s.audio).map((s) => (typeof s.audio === 'string' ? s.audio : s.audio.src)); }
  function viewLearn() {
    if (player) return viewPlayer();
    const c = course();
    if (!c) {
      view().innerHTML = `<div class="card"><h2>${LANGS[S.lang].name} lessons</h2><div class="muted">${S.lang === 'fr'
        ? 'For French you are using Language Transfer (tracked on the Today tab). Review sentences and extra drills will be added when Phase 2 starts.'
        : 'Arabic lessons will be built when Phase 3 starts: alphabet first, then core Modern Standard Arabic.'}</div></div>`;
      return;
    }
    const all = flat(); const pos = S.pos[S.lang] || 0;
    let offset = 0;
    const units = c.units.map((u, ui) => {
      const start = offset; offset += u.steps.length;
      const done = Math.max(0, Math.min(u.steps.length, pos - start));
      const pct = Math.round((done / u.steps.length) * 100);
      const audio = unitAudio(u);
      return `<div class="card"><div class="unit"><div class="num">${unitNum(u)}</div><div style="flex:1">
        <h3>${esc(u.title)}</h3><div class="small muted">${esc(u.goal)}</div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <div class="row wrap small" style="margin-top:8px;gap:6px">
          <span class="muted">${u.steps.filter(isPractice).length} sentences · ${pct}%</span>
          <button class="btn small ghost" data-jump="${start}" type="button">${done > 0 && done < u.steps.length ? 'Restart unit' : 'Start here'}</button>
          <button class="btn small ghost" data-dl="${ui}" type="button" ${audio.length ? '' : 'disabled'}>${audio.length ? '⬇ Download audio' : 'No audio yet'}</button>
        </div></div></div></div>`;
    }).join('');
    view().innerHTML = `
      <h1>${LANGS[S.lang].name} course</h1>
      <div class="warnbox">These lessons were written by Claude and have <b>not yet been checked by a native speaker</b>. Use ⚑ in a session to flag anything a Hausa speaker corrects. Hausa spelling does not mark tone or vowel length, so trust the audio over the spelling.</div>
      <div class="card"><div class="prompt-label">How these lessons work</div>
        <div class="small">Like Language Transfer: you are given an idea, then asked to build sentences with it. Pause, say it out loud, then check. No memorising lists. Every sentence you build goes into your review deck, which brings it back just before you would forget it.</div></div>
      ${units}`;
    $$('[data-jump]').forEach((b) => b.onclick = () => { if (confirm('Move your position to the start of this unit?')) { S.pos[S.lang] = +b.dataset.jump; save(); toast('Position set. Start a session from Today.'); render(); } });
    $$('[data-dl]').forEach((b) => b.onclick = () => downloadUnit(c.units[+b.dataset.dl], b));
    const lib = (window.AUDIO_LIBRARY || {})[S.lang];
    if (lib) {
      view().insertAdjacentHTML('beforeend', `<h2 style="margin-top:22px">Listen &amp; repeat · native speakers</h2>
        <div class="small muted">Real recordings, played one phrase at a time with a pause for you to say it back. Good for the bus: turn on Auto.</div>
        ${lib.map((g, gi) => `<div class="card"><h3>${esc(g.group)}</h3><div class="small muted">${esc(g.about)}</div>
          <div class="row wrap" style="gap:6px;margin-top:10px">${g.items.map((it, ii) => `<button class="btn small ghost" type="button" data-play="${gi}:${ii}">${esc(it.title)}${S.listen && S.listen[it.id] ? ' ·' : ''}</button>`).join('')}</div>
          <div class="small" style="margin-top:8px"><a href="${esc(g.book)}" target="_blank" rel="noopener">Open the book (PDF, ${esc(g.bookSize)})</a></div></div>`).join('')}`);
      $$('[data-play]').forEach((b) => b.onclick = () => { const [gi, ii] = b.dataset.play.split(':').map(Number); openPlayer(lib[gi].items[ii], lib[gi]); });
    }
  }

  // ---------- LISTEN & REPEAT PLAYER ----------
  let player = null;
  function closePlayer() { if (player) { player.auto = false; player.token = 0; } player = null; stopAll(); }
  function openPlayer(item, group) {
    player = { item, group, segs: null, i: 0, auto: false, token: Math.random(), status: 'Finding the phrases in this recording…' };
    render(); scrollTo(0, 0); loadSegments(player);
  }
  async function segmentAudio(buf) {
    const ctx = new OfflineAudioContext(1, 1, 8000);
    const ab = await ctx.decodeAudioData(buf);
    const ch = ab.getChannelData(0), sr = ab.sampleRate, win = 0.02, n = Math.floor(win * sr);
    const env = [];
    for (let i = 0; i + n <= ch.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += ch[j] * ch[j]; env.push(Math.sqrt(s / n)); }
    const sorted = [...env].sort((a, b) => a - b);
    const noise = sorted[Math.floor(sorted.length * 0.1)], peak = sorted[Math.floor(sorted.length * 0.98)];
    const thr = noise + (peak - noise) * 0.02;
    const segs = []; let on = false, st = 0, last = 0;
    env.forEach((v, i) => {
      const t = i * win;
      if (v > thr) { if (!on) { on = true; st = t; } last = t; }
      else if (on && t - last > 0.45) { on = false; if (last + win - st >= 0.3) segs.push([+Math.max(0, st - 0.12).toFixed(2), +(last + win + 0.2).toFixed(2)]); }
    });
    if (on && last + win - st >= 0.3) segs.push([+Math.max(0, st - 0.12).toFixed(2), +(last + win + 0.2).toFixed(2)]);
    return segs;
  }
  async function loadSegments(p) {
    const key = 'magana.segs.' + p.item.id;
    const done = (segs) => { if (player !== p) return; p.segs = segs; p.i = Math.min((S.listen || {})[p.item.id] || 0, segs.length - 1); render(); };
    try {
      const cached = localStorage.getItem(key);
      if (cached) return done(JSON.parse(cached));
      const url = new URL(p.item.src, location.href).href;
      if (saverActive() && !(await caches.match(url))) { p.status = 'This recording is not downloaded yet. Download it on Wi-Fi (button below), or switch data saver off.'; return render(); }
      const segs = await segmentAudio(await (await fetch(p.item.src)).arrayBuffer());
      try { localStorage.setItem(key, JSON.stringify(segs)); } catch (e) { /* storage full: fine, recompute next time */ }
      done(segs);
    } catch (e) { if (player === p) { p.status = 'Could not load this recording. Check your connection.'; render(); } }
  }
  function viewPlayer() {
    const p = player, segs = p.segs, n = segs ? segs.length : 0;
    view().innerHTML = `
      <button class="btn small ghost" id="plBack" type="button">← Audio library</button>
      <h1>${esc(p.item.title)}</h1><div class="small muted">${esc(p.group.group)}</div>
      <div class="card stack">
        ${segs ? `<div class="row spread"><span class="prompt-label">Phrase ${p.i + 1} / ${n}</span><span class="small muted">${p.auto ? 'Auto: listen · repeat · next' : 'Tap play, then say it back'}</span></div>
          <div class="progress"><i style="width:${Math.round(((p.i + 1) / n) * 100)}%"></i></div>
          <div class="grade"><button class="btn" id="plPrev" type="button">⏮ Back</button><button class="btn primary" id="plPlay" type="button">▶ Play</button><button class="btn" id="plNext" type="button">Next ⏭</button></div>
          <button class="btn ${p.auto ? 'accent' : 'ghost'} big" id="plAuto" type="button">${p.auto ? '■ Stop auto' : '🎧 Auto (hands-free)'}</button>`
        : `<div class="muted">${esc(p.status)}</div>`}
      </div>
      <div class="card small stack"><div><b>How:</b> listen to the phrase, then say it out loud in the pause, copying the tune exactly — Hausa tones are in the melody. Go back to the start of a recording a few times before moving on.</div>
        ${p.item.page ? `<div>Read along: <a href="${esc(p.group.book)}#page=${p.item.page}" target="_blank" rel="noopener">book page ${p.item.page - 20}</a> (the first phrase is usually the announcement)</div>` : ''}
        <div class="row wrap"><button class="btn small ghost" id="plDl" type="button">⬇ Download for offline</button>
        <button class="btn small ghost" id="plStart" type="button">⟲ Back to the first phrase</button></div></div>`;
    $('#plBack').onclick = () => { closePlayer(); render(); };
    $('#plDl').onclick = (e) => downloadUnit({ steps: [{ audio: p.item.src }] }, e.currentTarget);
    $('#plStart').onclick = () => { setPhrase(0); render(); };
    if (!segs) return;
    $('#plPlay').onclick = () => playPhrase();
    $('#plPrev').onclick = () => { setPhrase(p.i - 1); render(); playPhrase(); };
    $('#plNext').onclick = () => { setPhrase(p.i + 1); render(); playPhrase(); };
    $('#plAuto').onclick = () => { p.auto = !p.auto; p.token = Math.random(); stopAll(); render(); if (p.auto) autoLoop(p, p.token); };
  }
  function setPhrase(i) { const p = player; p.i = Math.max(0, Math.min(p.segs.length - 1, i)); S.listen = S.listen || {}; S.listen[p.item.id] = p.i; save(); }
  function playPhrase() { const p = player, [start, end] = p.segs[p.i]; return playClip({ src: p.item.src, start, end }); }
  async function autoLoop(p, token) {
    const alive = () => player === p && p.auto && p.token === token;
    while (alive()) {
      const [start, end] = p.segs[p.i];
      const ok = await playClip({ src: p.item.src, start, end });
      if (!ok || !alive()) break;
      await sleep((end - start) * 1600 + 1200); // your turn to repeat
      if (!alive()) break;
      if (p.i >= p.segs.length - 1) { p.auto = false; toast('End of the recording. Well done!'); render(); break; }
      setPhrase(p.i + 1); render();
    }
  }
  async function downloadUnit(u, btn) {
    const urls = [...new Set(unitAudio(u))];
    if (!urls.length) return;
    if (!navigator.onLine) return toast('You are offline. Connect to Wi-Fi to download.');
    if (saverActive() && !confirm('You seem to be on mobile data or data saver. Download anyway?')) return;
    btn.disabled = true; btn.textContent = 'Downloading…';
    try { const cache = await caches.open('magana-audio'); await cache.addAll(urls); btn.textContent = '✓ Available offline'; toast('Unit audio saved for offline use.'); }
    catch (e) { btn.disabled = false; btn.textContent = '⬇ Retry download'; toast('Download failed. Try again on Wi-Fi.'); }
  }

  // ---------- MEDIA ----------
  const PROVERBS = {
    ha: ['Sannu-sannu bai hana zuwa ba.', 'Going slowly doesn’t stop you arriving.'],
    fr: ['Petit à petit, l’oiseau fait son nid.', 'Little by little, the bird builds its nest.'],
    ar: ['مَن جَدَّ وَجَد', 'Whoever strives, finds.'],
  };
  const TYPE_LABEL = { course: 'Course', podcast: 'Podcast / audio', tv: 'TV & film', music: 'Music', book: 'Reading', video: 'YouTube', news: 'News & radio', work: 'For work' };
  function viewMedia() {
    const all = (window.MEDIA || []).filter((m) => m.lang === S.lang);
    const guide = (window.LEVEL_GUIDE || {})[S.lang] || [];
    const lvl = ui.level;
    const items = all.filter((m) => m.level === lvl);
    const types = [...new Set(items.map((m) => m.type))];
    const shown = items.filter((m) => ui.type === 'all' || m.type === ui.type);
    const saver = saverActive();
    const g = guide[lvl] || {};
    view().innerHTML = `
      <h1>${LANGS[S.lang].name} culture</h1>
      <div class="levels">${LEVELS.map((l, i) => `<button type="button" data-l="${i}" class="${i === lvl ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${(() => { const p = PROVERBS[S.lang]; return p ? `<div class="tile lime proverb"><span class="serif">“${esc(p[0])}”</span><span class="hand">${esc(p[1])}</span></div>` : ''; })()}
      <div class="tile ink"><div class="label">${esc(LEVELS[lvl])}${g.cefr ? ' · ' + esc(g.cefr) : ''}</div>
        ${g.can ? `<div style="margin-top:6px"><b>You can:</b> ${esc(g.can)}</div>` : ''}
        ${g.how ? `<div class="small" style="margin-top:6px;opacity:.85"><b>How to use media now:</b> ${esc(g.how)}</div>` : ''}</div>
      <div class="levels">${['all', ...types].map((t) => `<button type="button" data-t="${t}" class="${ui.type === t ? 'on' : ''}">${t === 'all' ? 'All' : TYPE_LABEL[t] || t}</button>`).join('')}</div>
      ${saver ? `<div class="warnbox">Data saver is on: links that stream video or audio are marked. Save them for Wi-Fi.</div>` : ''}
      ${shown.map((m) => `<div class="tile media-item type-${esc(m.type)}">
        <div class="row wrap" style="gap:6px"><span class="pill solid">${esc(TYPE_LABEL[m.type] || m.type)}</span><span class="pill ${m.cost === 'paid' ? 'paid' : 'free'}">${m.cost === 'paid' ? 'Paid' : m.cost === 'mixed' ? 'Part free' : 'Free'}</span>${m.data ? '<span class="pill data">Uses data</span>' : ''}</div>
        <h3>${esc(m.title)}</h3>${m.by ? `<div class="by">${esc(m.by)}</div>` : ''}
        <p>${esc(m.why)}</p>
        ${m.how ? `<div class="how"><b>How:</b> ${esc(m.how)}</div>` : ''}
        <div class="row" style="margin-top:10px;gap:8px">
          ${m.url ? `<a class="btn small" href="${esc(m.url)}" target="_blank" rel="noopener" data-open="${esc(m.id)}" data-heavy="${m.data ? 1 : 0}">Open ↗</a>` : ''}
          <button class="btn small ghost" data-tried="${esc(m.id)}" type="button">${S.tried[m.id] ? '✓ Tried' : 'Mark as tried'}</button>
        </div></div>`).join('') || '<div class="card muted">Nothing here yet.</div>'}
      <div class="small muted" style="margin:10px 2px">Links to YouTube open a search, so you always land on current uploads. Check that a channel is official where you can.</div>`;
    $$('[data-l]').forEach((b) => b.onclick = () => { ui.level = +b.dataset.l; ui.type = 'all'; render(); });
    $$('[data-t]').forEach((b) => b.onclick = () => { ui.type = b.dataset.t; render(); });
    $$('[data-tried]').forEach((b) => b.onclick = () => { const id = b.dataset.tried; if (S.tried[id]) delete S.tried[id]; else S.tried[id] = dayKey(); save(); render(); });
    $$('[data-open]').forEach((a) => a.addEventListener('click', (e) => {
      if (a.dataset.heavy === '1' && saverActive() && !confirm('This streams video/audio and will use mobile data. Open anyway?')) e.preventDefault();
    }));
  }

  // ---------- PROGRESS ----------
  let rec = null, recChunks = [], recBlob = null;
  function viewProgress() {
    const t = dayKey();
    // 8-week grid ending this week (Mon-first)
    const d = new Date(); const dow = (d.getDay() + 6) % 7; const weekStart = addDays(t, -dow);
    const start = addDays(weekStart, -7 * 7);
    let cells = '';
    for (let i = 0; i < 56; i++) {
      const k = addDays(start, i);
      const day = S.days[k] || {};
      const cls = k > t ? 'future' : day.ha ? 'on' : day.fr || day.ar ? 'fr' : '';
      cells += `<div class="cell ${cls}" title="${k}"></div>`;
    }
    const minutes = Object.values(S.days).reduce((a, day) => a + Object.values(day).reduce((b, x) => b + (x.min || 0), 0), 0);
    const flags = Object.entries(S.flags);
    const friend = S.settings.friend || 'your Hausa-speaking friend';
    const waiting = S.lang === 'ha' ? recordList().length : 0;
    view().innerHTML = `
      <h1>Progress</h1>
      <div class="stats">
        <div class="card"><div class="stat">${knownCount('ha')}</div><div class="small muted">Hausa sentences you can say</div></div>
        <div class="card"><div class="stat">${countDays(30)}</div><div class="small muted">practice days, last 30</div></div>
        <div class="card"><div class="stat">${bestNeverMissTwice()}</div><div class="small muted">best run (never missing twice)</div></div>
      </div>
      <div class="card"><div class="prompt-label">Last 8 weeks</div><div class="row small muted" style="gap:14px;margin-bottom:6px"><span>■ <span style="color:var(--brand)">Hausa</span></span><span>■ <span style="color:#6a5acd">French / Arabic</span></span><span>${minutes} min total</span></div>
        <div class="grid">${cells}</div></div>
      <div class="card stack"><div class="prompt-label">Weekly check-in · accountability</div>
        <div>Once a week, record yourself saying everything you can in Hausa — greetings, what you're doing, what you want. Send it to <b>${esc(friend)}</b> and ask them to reply in Hausa.</div>
        <div class="row" style="gap:14px"><button class="rec ${rec ? 'live' : ''}" id="recBtn" type="button" aria-label="Record">${rec ? '■' : '●'}</button>
          <div class="small muted">${rec ? 'Recording… tap to stop.' : recBlob ? 'Recorded. Listen, then share.' : 'Tap to record (stays on your phone).'}</div></div>
        ${recBlob ? `<audio controls src="${URL.createObjectURL(recBlob)}" style="width:100%"></audio><button class="btn primary" id="shareRec" type="button">Share to WhatsApp…</button>` : ''}
      </div>
      ${S.lang === 'ha' ? `<div class="card stack"><div class="prompt-label">Record a friend</div>
        <div><b>${FRIEND.size}</b> line${FRIEND.size === 1 ? '' : 's'} recorded by friends · <b>${waiting}</b> still without any recording.</div>
        <div class="small muted">Sit with a Hausa speaker and hand them the phone. They read each line aloud the way they'd really say it; you keep the good takes. Their voice then plays in your lessons, offline too. If a line isn't natural Hausa, they tap ⚑ and tell you what they'd say. Recordings stay on this phone — back them up in Settings.</div>
        <label class="field"><span>Who is recording?</span><input type="text" id="recBy" placeholder="Their name" value="${esc(S.settings.recBy || S.settings.friend)}"></label>
        <button class="btn primary" id="recSession" type="button">🎙 Start a recording session</button>
        ${FRIEND.size ? `<details><summary class="small">Your friends' recordings (${FRIEND.size})</summary><ul class="voices">${[...FRIEND].filter(([k]) => k.startsWith(S.lang + ':')).map(([k, v]) => `<li><button class="btn small ghost" type="button" data-vplay="${esc(k)}">▶</button> <b>${esc(v.ha)}</b> <span class="small muted">· ${esc(v.by || 'friend')}</span> <button class="btn small ghost" type="button" data-vdel="${esc(k)}" aria-label="Delete">✕</button></li>`).join('')}</ul></details>` : ''}
      </div>` : ''}
      <div class="card"><div class="prompt-label">Flagged for a native speaker (${flags.length})</div>
        ${flags.length ? `<div class="small muted">Show these to a Hausa speaker and ask if they sound natural.</div><ul>${flags.map(([, f]) => `<li><b>${esc(f.ha)}</b> — ${esc(f.en)}${f.fix ? `<br><span class="small">A speaker would say: <b>${esc(f.fix)}</b></span>` : ''}</li>`).join('')}</ul>` : '<div class="small muted">Nothing flagged yet.</div>'}
      </div>`;
    $('#recBtn').onclick = toggleRec;
    const by = $('#recBy'); if (by) by.oninput = (e) => { S.settings.recBy = e.target.value; save(); };
    const rs = $('#recSession'); if (rs) rs.onclick = () => openRecorder(recordList());
    $$('[data-vplay]').forEach((b) => b.onclick = () => { const v = FRIEND.get(b.dataset.vplay); if (v) playClip({ src: v.url }, b); });
    $$('[data-vdel]').forEach((b) => b.onclick = async () => {
      const v = FRIEND.get(b.dataset.vdel);
      if (v && confirm(`Delete the recording of "${v.ha}"? It can't be undone (unless you have a backup).`)) { await deleteFriend(b.dataset.vdel); render(); }
    });
    const sh = $('#shareRec'); if (sh) sh.onclick = shareRec;
  }
  async function toggleRec() {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); recChunks = [];
      rec.ondataavailable = (e) => recChunks.push(e.data);
      rec.onstop = () => { recBlob = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' }); stream.getTracks().forEach((t) => t.stop()); rec = null; render(); };
      rec.start(); render();
    } catch (e) { toast('Microphone not available. Allow microphone access for this site.'); }
  }
  async function shareRec() {
    const ext = recBlob.type.includes('mp4') ? 'm4a' : 'webm';
    const file = new File([recBlob], `hausa-checkin-${dayKey()}.${ext}`, { type: recBlob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: 'My Hausa check-in this week. Ka/Ki gyara min! (Correct me!)' }); } catch (e) { /* cancelled */ }
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      toast('Saved the file. Send it from WhatsApp as an attachment.');
    }
  }

  // ---------- SETTINGS ----------
  function viewSettings() {
    const s = S.settings;
    view().innerHTML = `
      <h1>Settings</h1>
      <div class="card">
        <label class="field"><span>Your habit plan — "After I ___, I do my Hausa session"</span>
          <input type="text" id="cue" placeholder="e.g. After I eat breakfast" value="${esc(s.cue)}"></label>
        <div class="small muted">Set a repeating phone alarm at that moment named "Hausa: 5 min". (A website can't send reliable daily reminders without a paid server.)</div>
        <label class="field"><span>Accountability friend (Hausa speaker)</span><input type="text" id="friend" placeholder="Name" value="${esc(s.friend)}"></label>
      </div>
      <div class="card">
        <label class="field"><span>Thinking pause before the answer: <b id="pv">${s.pause}s</b></span><input type="range" id="pause" min="3" max="15" value="${s.pause}" style="width:100%"></label>
        <label class="field"><span>Voice speed: <b id="rv">${s.rate}</b></span><input type="range" id="rate" min="0.6" max="1.3" step="0.05" value="${s.rate}" style="width:100%"></label>
        <div class="switch"><span>🎧 Hands-free mode</span><input type="checkbox" id="hf2" ${s.handsFree ? 'checked' : ''}></div>
        <label class="field"><span>Data saver</span><select id="ds">
          <option value="auto" ${s.dataSaver === 'auto' ? 'selected' : ''}>Auto — on when offline or on mobile data</option>
          <option value="on" ${s.dataSaver === 'on' ? 'selected' : ''}>Always on (out and about)</option>
          <option value="off" ${s.dataSaver === 'off' ? 'selected' : ''}>Off (at home on Wi-Fi)</option></select></label>
        <button class="btn ghost small" id="testVoice" type="button">🔊 Test voice</button>
      </div>
      <div class="card stack"><div class="prompt-label">Your data</div>
        <div class="small muted">Everything lives on this phone only. Back up now and then (e.g. send the file to yourself on WhatsApp).</div>
        <div class="row wrap"><button class="btn small" id="exp" type="button">⬇ Back up</button>
        <button class="btn small" id="expRec" type="button">⬇ Back up friends' recordings (${FRIEND.size})</button>
        <label class="btn small ghost" style="display:inline-block">⬆ Restore<input type="file" id="imp" accept="application/json,.json" hidden></label>
        <button class="btn small ghost" id="reset" type="button" style="color:var(--warn)">Reset everything</button></div>
      </div>
      <div class="card small"><div class="prompt-label">About the audio</div>
        English prompts use your phone's built-in voice (works offline). Native Hausa audio comes from the FSI Hausa Basic Course (1963) and Peace Corps Hausa lessons, both US-government recordings that are free to use. Greeting clips were matched to sentences automatically — if one sounds wrong, flag it with ⚑. Lines marked 🎙 were recorded on this phone by a Hausa-speaking friend (Progress → Record a friend).</div>
      <div class="small muted" style="text-align:center;margin:16px 0">Magana v0.1 · started ${esc(S.started)}</div>`;
    $('#cue').oninput = (e) => { s.cue = e.target.value; save(); };
    $('#friend').oninput = (e) => { s.friend = e.target.value; save(); };
    $('#pause').oninput = (e) => { s.pause = +e.target.value; $('#pv').textContent = s.pause + 's'; save(); };
    $('#rate').oninput = (e) => { s.rate = +e.target.value; $('#rv').textContent = s.rate; save(); };
    $('#hf2').onchange = (e) => { s.handsFree = e.target.checked; save(); };
    $('#ds').onchange = (e) => { s.dataSaver = e.target.value; save(); renderNetChip(); };
    $('#testVoice').onclick = () => speak('How would you say: I am coming?');
    $('#exp').onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `magana-backup-${dayKey()}.json`; a.click();
    };
    $('#expRec').onclick = async () => {
      if (!FRIEND.size) { toast('No recordings yet. Start one in Progress → Record a friend.'); return; }
      const all = (await friendTx('readonly', (st) => st.getAll())) || [];
      const toData = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      const items = [];
      for (const v of all) items.push({ key: v.key, lang: v.lang, ha: v.ha, en: v.en, by: v.by, at: v.at, type: v.type, data: await toData(v.blob) });
      const blob = new Blob([JSON.stringify({ kind: 'magana-recordings', v: 1, items })], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `magana-recordings-${dayKey()}.json`; a.click();
    };
    $('#imp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (data.kind === 'magana-recordings') { // friends' recordings
          let n = 0;
          for (const r of data.items || []) {
            const blob = await (await fetch(r.data)).blob();
            const v = { key: r.key, lang: r.lang, ha: r.ha, en: r.en, by: r.by, at: r.at, type: r.type, blob };
            await friendTx('readwrite', (st) => st.put(v)); rememberFriend(v); n++;
          }
          toast(`${n} recording${n === 1 ? '' : 's'} restored.`); render(); return;
        }
        if (data.v !== 1) throw new Error('bad'); localStorage.setItem(KEY, JSON.stringify(data)); S = load(); toast('Backup restored.'); render();
      }
      catch (err) { toast('That file is not a Magana backup.'); }
    };
    $('#reset').onclick = () => { if (confirm('Delete all progress on this phone? This cannot be undone. (Back up first!)')) { localStorage.removeItem(KEY); S = load(); render(); } };
  }

  // When a course is rewritten, move the saved position to the first sentence not yet learned
  // (stepping back over its New cards), so nobody skips or repeats material. The review deck is kept by id.
  function migrateCourses() {
    S.courseV = S.courseV || {};
    for (const lang of Object.keys(window.COURSE || {})) {
      const c = window.COURSE[lang];
      if (!c.version || S.courseV[lang] === c.version) continue;
      if (S.pos[lang]) {
        const all = flat(lang);
        let i = all.findIndex((s) => isPractice(s) && !S.deck[`${lang}:${s.id}`]);
        if (i < 0) i = all.length;
        while (i > 0 && !isPractice(all[i - 1])) i--;
        S.pos[lang] = i;
      }
      S.courseV[lang] = c.version;
    }
    save();
  }
  migrateCourses();

  // ---------- boot ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // When a new version takes over, refresh so the new lessons and fixes show up at once —
    // but never in the middle of a lesson (render() picks it up when the lesson ends).
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; } // first install on this phone: nothing to refresh
      if (updateReady) return;
      updateReady = true;
      if (!runner && !player && !recorder) location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  render();
  // friends' recordings come from IndexedDB: show them as soon as they're loaded (never interrupt a lesson)
  loadFriend().then(() => { if (FRIEND.size && !runner && !player && !recorder) render(); });
})();
