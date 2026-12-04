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
    ha: { name: 'Hausa', phase: 'Phase 1 · keep warm' },
    fr: { name: 'French', phase: 'Now · Phase 2' },
    ar: { name: 'Arabic', phase: 'Later · Phase 3' },
  };
  // The few words the app says in the language you are learning (praise, thanks, asking a friend to read).
  const LW = {
    ha: { bravo: 'MADALLA!', bravoEn: '“Wonderful.”', slow: 'sannu-sannu', thanks: 'Na gode sosai!', thanksShort: 'Na gode!',
      readThis: 'Don Allah, karanta wannan — please say this the way you normally would.', reward: 'music, a Kannywood scene, BBC Hausa',
      correctMe: 'Ka/Ki gyara min! (Correct me!)',
      spelling: 'Hausa spelling does not mark tone or vowel length, so trust the audio over the spelling.' },
    fr: { bravo: 'BRAVO !', bravoEn: '“Well done.”', slow: 'petit à petit', thanks: 'Merci beaucoup !', thanksShort: 'Merci !',
      readThis: "S'il vous plaît, lisez ceci — please say this the way you normally would.", reward: 'a song, a West African series, RFI',
      correctMe: 'Corrige-moi ! (Correct me!)',
      spelling: 'French spelling has many silent letters, so trust the audio over the spelling. Lines with no native recording are read by your phone’s French voice (marked “phone voice”) until a friend records them.' },
    ar: { bravo: 'MUMTAZ!', bravoEn: '“Excellent.”', slow: 'shwayya shwayya', thanks: 'Shukran jazilan!', thanksShort: 'Shukran!',
      readThis: 'Please say this the way you normally would.', reward: 'some Arabic music', correctMe: '(Correct me!)', spelling: '' },
  };
  const L = (k) => (LW[S.lang] || LW.ha)[k];
  const speakerName = () => `a ${LANGS[S.lang].name} speaker`;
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
    mxCheck: {},         // Matrix patterns a Hausa speaker checked: { 'je:past:neg': { ok, ha, en, fix, by, at } }
    mine: [],            // Stage 2 · My sentences: [{ id, lang, ha, en, src, from, note, ok, at }]
    listenLog: [],       // Stage 2 · listening routine sessions: [{ at, src, title, min, gist, mined }]
    cando: {},           // can-do checks ticked: { 's2-yesterday': 'YYYY-MM-DD' }
    read: { done: {}, log: [] }, // reading ladder: done { 'st:0087': date, 'fsi:11': date }, log [{ at, rung, title, min }]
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
  // Stage 2 · My sentences join the same review deck: first as "What does this mean?" (hear),
  // then, once you know them (box 2+), as "How would you say…?" (say).
  const mineNote = (m) => [m.from || m.src, m.note, m.ok ? '' : `not yet checked by a ${(LANGS[m.lang] || LANGS.ha).name} speaker`].filter(Boolean).join(' · ');
  const mineItems = (lang = S.lang) => (S.mine || []).filter((m) => m.lang === lang).map((m) => {
    const box = (S.deck[deckKey(m.id, lang)] || {}).box || 0;
    return { t: box < 2 ? 'hear' : 'say', id: m.id, ha: m.ha, en: m.en, note: 'My sentence · ' + mineNote(m), mine: true };
  });
  const sayItems = (lang = S.lang) => flat(lang).filter(isPractice).concat(mineItems(lang));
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
    if (a.tts) { if (cancelClip) cancelClip(); await speak(a.tts, a.lang); return true; } // phone voice (see audioFor)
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
    if (v) return { src: v.url, credit: '🎙 recorded by ' + (v.by || 'a friend'), friend: true };
    // French (and later Arabic): the phone's own voice reads the line until a native recording or a friend's exists.
    // Hausa has no phone voice, so it stays silent rather than mispronounced.
    if (it.ha && S.lang !== 'ha' && S.settings.phoneVoice !== false && pickVoice(S.lang) && !it.ha.includes('…')) {
      return { tts: it.ha, lang: S.lang, credit: 'phone voice · not a native speaker' };
    }
    return null;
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
    if (!items.length) { toast('Every line has a recording. ' + L('thanksShort')); return; }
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
      view().innerHTML = `<div class="tile lime"><div class="label">Recording session done</div><h1 style="font-size:64px;margin:10px 0 6px">${L('bravo')}</h1>
        <div>${R.kept} new recording${R.kept === 1 ? '' : 's'}${R.by ? ' by <b>' + esc(R.by) + '</b>' : ''}. They now play in your lessons.</div>
        <div class="small" style="margin-top:8px">Say thank you: <b>${L('thanks')}</b></div></div>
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
        <div class="hand">${esc(L('readThis'))}</div>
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
        <button class="flag ${flagged ? 'on' : ''}" id="recFlag" type="button" style="color:var(--ink)">⚑ ${flagged ? 'Flagged: not natural' : `Not natural ${LANGS[S.lang].name}?`}</button></div>
    </div>`;
    $('#recX').onclick = () => { const k = R.kept; closeRecorder(); render(); if (k) toast(`${k} recording${k === 1 ? '' : 's'} kept. ${L('thanksShort')}`); };
    $('#recGo').onclick = () => (R.state === 'rec' ? recStop() : recStart());
    $('#recSkip').onclick = () => { if (R.state === 'rec') return; if (R.single) { closeRecorder(); render(); } else recNext(); };
    $('#recFlag').onclick = () => {
      const k = deckKey(it.id);
      if (S.flags[k]) delete S.flags[k];
      else {
        const fix = prompt(`What would ${speakerName()} say instead? (optional — type it, or leave empty)`, '');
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
      closePlayer(); closeRecorder(); closeMatrix(); closeStage2(); S.lang = b.dataset.lang; save(); render();
    }));
  }
  function renderTabs() { $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); }
  $$('#tabs button').forEach((b) => b.addEventListener('click', () => {
    if (runner) { if (!confirm('Leave the session? Progress so far is saved.')) return; endRunner(false); }
    closePlayer(); closeRecorder(); closeMatrix(); closeStage2(); tab = b.dataset.tab; render(); scrollTo(0, 0);
  }));

  function render() {
    // a new version arrived while a lesson was running: refresh as soon as the lesson ends
    if (updateReady && !runner && !player && !recorder && !mx && !st2) { location.reload(); return; }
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
    if (S.lang === 'ar') return viewTodayArabic();
    if (!course()) return viewTodayFrench();
    const c = course(); const all = flat(); const pos = S.pos[S.lang] || 0;
    const due = dueReviews().length; const finished = pos >= all.length;
    const cur = all[Math.min(pos, all.length - 1)]; const unit = c.units[cur.ui];
    const m = todaysMission();
    let start = 0; for (let i = 0; i < cur.ui; i++) start += c.units[i].steps.length;
    const left = unit.steps.slice(Math.max(0, pos - start)).filter(isPractice).length;
    const headline = finished ? L('bravo') : (unit.headline || unit.title);
    view().innerHTML = `
      ${statusCard()}
      <div class="tile lime hero" style="margin-top:14px">
        <div><span class="pill">${finished ? (S.lang === 'ha' ? 'Phase 1 complete' : 'All units done') : `${unitLabel(unit)}${unit.review ? '' : ' · ' + esc(unit.short || unit.title)}`}</span></div>
        <div class="headline ${headline.length > 9 ? 'long' : ''}">${headline.split(' ').map(esc).join('<br>')}</div>
        <div class="hero-foot"><span class="serif">${esc(finished ? L('bravoEn') : (unit.tagline || ''))}</span>
          <span class="label">${finished ? (S.lang === 'ha' ? 'next: your 5-minute conversation' : 'reviews keep coming · more units soon') : `${left} left in unit`} · ${due} to review</span></div>
      </div>
      <div class="bento2 notched" style="margin-top:10px">
        <div class="tile sky"><div class="num">${knownCount()}</div><div class="caption">sentences you<br>can say</div></div>
        <div class="tile pink"><div class="num">${countDays(7)}/7</div><div class="caption">days this week —<br>${esc(L('slow'))}</div></div>
      </div>
      ${c.withLT ? ltCard() : ''}
      <button class="cta" data-act="full" type="button">Start today’s session <span>→</span></button>
      <button class="lazy hand" data-act="lazy" type="button">or a lazy day · 5 minutes</button>
      ${MX() && mxPool().list.length ? `<button class="lazy hand" data-act="matrix" type="button" style="padding-top:0">or play the Matrix · build your own sentences ↗</button>` : ''}
      <label class="switch small"><span>🎧 Hands-free (traffic, walking)</span><input type="checkbox" id="hf" ${S.settings.handsFree ? 'checked' : ''}></label>
      ${m ? `<div class="tile mint mission"><div class="label">Today’s mission</div>
        <div class="ha">${esc(m.ha)}</div><div class="small">${esc(m.text)}</div>
        <button class="btn small ${m.done ? 'primary' : ''}" data-act="mission" type="button" style="margin-top:12px">${m.done ? '✓ Done — nice!' : 'I did it'}</button>${DOODLE.keke}</div>`
        : `<div class="tile mint mission"><div class="label">Today’s mission</div><div class="small" style="margin-top:8px">Finish your first session to unlock a phrase to use on a real person today.</div>${DOODLE.keke}</div>`}
      ${S2[S.lang] ? `<div class="tile pink"><div class="label">Stage 2 · Bridge</div>
        <div style="margin-top:6px">Heard something good today? Keep it. ${listenWeek()} listening session${listenWeek() === 1 ? '' : 's'} this week — aim for 2–3.</div>
        <div class="row wrap" style="gap:8px;margin-top:12px"><button class="btn small primary" data-act="mine" type="button">+ Add a sentence</button>
          <button class="btn small" data-act="listen" type="button">🎧 Listening routine</button></div></div>` : ''}
      <div class="tile"><div class="label">Reward</div><div style="margin-top:6px">After your session, pick something from <a href="#" data-go="media">Culture</a> — ${esc(L('reward'))}. Keep a favourite just for after practice.</div></div>`;
    wireToday();
    if (c.withLT) wireLT();
  }
  // French: Language Transfer is the teacher; Magana's units review the same ground.
  function ltCard() {
    const n = S.fr.track;
    return `<div class="card stack" style="margin-top:10px"><div class="prompt-label">Your teacher · Language Transfer</div>
      <div class="row spread"><h2 style="margin:0">Next: track ${n + 1}</h2>
        <a class="btn small ghost" href="https://www.languagetransfer.org/french" target="_blank" rel="noopener" style="text-decoration:none">Open ↗</a></div>
      <div class="small muted">Do the track first (10–15 min), then today's session reviews it. Each track counts as a practice day. Pause before every answer and say it out loud — that pause is the whole method.</div>
      <div class="row wrap" style="gap:8px"><button class="btn small primary" data-act="track" type="button">✓ I finished track ${n + 1}</button>
        <button class="btn small ghost" data-act="minus" type="button" aria-label="One track back">− track</button><button class="btn small ghost" data-act="plus" type="button" aria-label="One track on">+ track</button></div></div>`;
  }
  function wireLT() {
    $('[data-act=track]').onclick = () => { S.fr.track++; logDay('fr', { min: 10, n: 1, mode: 'lt' }); toast(`Track ${S.fr.track} logged. Practice day counted.`); render(); };
    $('[data-act=minus]').onclick = () => { S.fr.track = Math.max(0, S.fr.track - 1); save(); render(); };
    $('[data-act=plus]').onclick = () => { S.fr.track++; save(); render(); };
  }
  function wireToday() {
    $$('[data-act=full]').forEach((b) => b.onclick = () => startRunner('full'));
    $$('[data-act=lazy]').forEach((b) => b.onclick = () => startRunner('lazy'));
    $$('[data-act=matrix]').forEach((b) => b.onclick = () => { tab = 'learn'; openMatrix(); });
    $$('[data-act=mine]').forEach((b) => b.onclick = () => { tab = 'learn'; openStage2('add', { back: 'mine' }); });
    $$('[data-act=listen]').forEach((b) => b.onclick = () => { tab = 'learn'; openStage2('listen'); });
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
    // your own new sentences (Stage 2), a few per session so they don't pile up
    mineItems().filter((m) => !S.deck[deckKey(m.id)]).slice(0, mode === 'full' ? 5 : 2).forEach((m) => items.push({ ...m, review: false }));
    if (!items.length) { toast('Nothing due right now. Add a sentence you heard (Learn → Stage 2), or play the Matrix.', 4000); return; }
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
      <div class="tile lime"><div class="label">Session done</div><h1 style="font-size:64px;margin:10px 0 6px">${L('bravo')}</h1>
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
    const recBtn = !it.audio && it.ha && !it.ha.includes('…') ? `<button class="flag" id="recThis" type="button">🎙 ${au && !au.tts ? 'Record again' : 'Record a friend'}</button>` : '';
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
          <button class="flag ${flagged ? 'on' : ''}" id="flag" type="button">⚑ ${flagged ? 'Flagged to check' : 'Flag for ' + speakerName()}</button>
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
          <button class="flag ${flagged ? 'on' : ''}" id="flag" type="button">⚑ ${flagged ? 'Flagged to check' : 'Flag for ' + speakerName()}</button>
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
        b.classList.toggle('on', on); b.textContent = '⚑ ' + (on ? 'Flagged to check' : 'Flag for ' + speakerName());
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
    if (mx) return viewMatrix();
    if (st2) return viewStage2();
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
      <div class="warnbox">These lessons were written by Claude and have <b>not yet been checked by a native speaker</b>. Use ⚑ in a session to flag anything ${speakerName()} corrects. ${esc(L('spelling'))}</div>
      <div class="card"><div class="prompt-label">How these lessons work</div>
        <div class="small">${c.withLT
          ? 'Language Transfer teaches; these units make it stick. They cover the same ground as its early tracks — in the same order, with different sentences — so do a track, then a session here. Every sentence you build goes into your review deck, which brings it back just before you would forget it.'
          : 'Like Language Transfer: you are given an idea, then asked to build sentences with it. Pause, say it out loud, then check. No memorising lists. Every sentence you build goes into your review deck, which brings it back just before you would forget it.'}</div></div>
      ${S2[S.lang] ? `<div class="tile lime"><div class="label">Stage 2 · Bridge</div>
        <div class="headline long" style="font-size:44px;margin:6px 0">${esc(S2L().tile)}</div>
        <div class="small">Keep the sentences you hear (<b>${myMine().length}</b> so far), ${esc(S2L().tileText)}, read picture stories, and check when you’re ready for Stage 3.</div>
        <button class="btn small" id="s2Open" type="button" style="margin-top:12px">Open Stage 2 →</button></div>` : ''}
      ${MX() ? `<div class="tile sky"><div class="label">The Matrix · conversation generator</div>
        <div class="headline long" style="font-size:44px;margin:6px 0">${mxPool().list.length} SENTENCES</div>
        <div class="small">you can build from what you’ve met — who × when × verb, grown with places, times, “not” and questions. Plus <b>Talk about you</b>: answer real questions about your life.</div>
        <button class="btn small" id="mxOpen" type="button" style="margin-top:12px">Open the Matrix →</button></div>` : ''}
      ${units}`;
    const mo = $('#mxOpen'); if (mo) mo.onclick = () => openMatrix();
    const so = $('#s2Open'); if (so) so.onclick = () => openStage2();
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

  // ---------- THE MATRIX (conversation generator) ----------
  // Who × when × a few verbs, grown outward with a place, a thing, a time, "not" and questions.
  // Safe by design: every sentence comes from the hand-written table in data/hausa-matrix.js (never glued freely),
  // only from pieces you have already met, and a pattern a Hausa speaker marks "not natural" is never generated again.
  let mx = null; // { screen: 'home' | 'drill' | 'you' | 'check', f: filters, cur, phase, n, t0, ... }
  let mxCache = null;
  const MX = () => (window.MATRIX || {})[S.lang];
  const MX_KIND = { pos: 'Statement', neg: 'Not', yn: 'Yes / no?', where: 'Where?', what: 'What?', when: 'When?' };
  const MX_WEIGHT = { pos: 3, neg: 2, yn: 2, where: 1, what: 1, when: 1 };
  const MX_WHO = { i: ['I', ''], km: ['you', 'man'], kf: ['you', 'woman'], he: ['he', ''], she: ['she', ''], we: ['we', ''], pl: ['you', 'all'], they: ['they', ''] };
  // the few lines that differ per language
  const MXT = {
    ha: { opens: 'The Matrix opens after Unit 1, when you have met ina, kana, yana… and your first verbs.',
      forms: 'every verb’s forms (ina <b>zuwa</b> but na <b>je</b>; ina <b>cin</b> abinci but na <b>ci</b>) and the words it may take are written out by hand.',
      askLine: 'Don Allah, duba — would you say it like this?', done: 'NA GODE!',
      youQ: 'In Hausa, “you” changes for a man or a woman (<b>kana</b> / <b>kina</b>). Which should people use when they ask <i>you</i>?',
      youM: 'Ask me as a man · kana', youF: 'Ask me as a woman · kina', youSoon: 'they come with Units 1–5' },
    fr: { opens: 'The Matrix opens in Unit 4, once you have met je veux and your first verbs.',
      forms: 'every verb’s forms (je <b>viens</b> but vous <b>venez</b>; j’<b>ai</b> mangé but je <b>suis</b> allé) and the words it may take are written out by hand.',
      askLine: 'S’il vous plaît — would you say it like this?', done: 'MERCI !',
      youQ: 'French adds an -e for a woman: je suis allé → je suis allé<b>e</b>, je suis fatigué → fatigué<b>e</b>. Which should your answers use?',
      youM: 'I’m a man · je suis allé', youF: 'I’m a woman · je suis allée', youSoon: 'they come with Units 4–8' },
  };
  const MT = (k) => (MXT[S.lang] || MXT.ha)[k];
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const mxOpts = () => ({ me: S.settings.me });
  // a speaker's checks are kept per pattern: Hausa keys have no prefix ('je:past:neg'), other languages 'fr/aller:past:neg'
  const mxPat = (sp) => (S.lang === 'ha' ? '' : S.lang + '/') + `${sp.verb}:${sp.aspect}:${sp.mode}`;
  const mxMine = (k) => (S.lang === 'ha' ? !k.includes('/') : k.startsWith(S.lang + '/'));
  const mxChecks = () => Object.entries(S.mxCheck || {}).filter(([k]) => mxMine(k));
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const specKey = (p) => [p.verb, p.person, p.aspect, p.mode, p.obj, p.time].join('|');
  // Every sentence you can make right now (cached until your position moves or a speaker check changes).
  function mxPool() {
    const M = MX(); if (!M) return null;
    const pos = S.pos[S.lang] || 0, sig = S.lang + ':' + pos + ':' + JSON.stringify(S.mxCheck || {}).length + ':' + (S.settings.me || '');
    if (mxCache && mxCache.sig === sig) return mxCache;
    const idx = {}; flat().forEach((s, i) => { if (s.id) idx[s.id] = i; });
    const met = (n) => idx[n] != null && idx[n] < pos;
    const bad = new Set(mxChecks().filter(([, c]) => c.ok === false).map(([k]) => k));
    const list = [], by = new Map(), opts = mxOpts();
    for (const spec of M.allSpecs()) {
      const s = M.build(spec, opts);
      if (bad.has(s.key) || !s.needs.every(met)) continue;
      list.push(s); by.set(specKey(spec), s);
    }
    mxCache = { sig, list, by, met };
    return mxCache;
  }
  const mxVerbs = () => { const P = mxPool(); return P ? [...new Set(P.list.map((s) => s.spec.verb))] : []; };
  // A fair random pick: verb, then tense, then kind (statements more often), then any variant —
  // so verbs with many places or foods don't crowd out the others.
  function mxPick(f = {}, avoid) {
    const P = mxPool(); if (!P) return null;
    let L = P.list.filter((s) => (!f.verb || s.spec.verb === f.verb) && (!f.person || s.spec.person === f.person)
      && (!f.aspect || s.spec.aspect === f.aspect) && (!f.modes || f.modes.includes(s.spec.mode)));
    if (!L.length) return null;
    for (const k of ['verb', 'aspect']) { const v = rnd([...new Set(L.map((s) => s.spec[k]))]); L = L.filter((s) => s.spec[k] === v); }
    const modes = [...new Set(L.map((s) => s.spec.mode))];
    let w = Math.random() * modes.reduce((a, m) => a + MX_WEIGHT[m], 0);
    const mode = modes.find((m) => (w -= MX_WEIGHT[m]) < 0) || modes[0];
    L = L.filter((s) => s.spec.mode === mode);
    const short = L.filter((s) => s.spec.time == null); // short sentences first; time words come when you grow it
    if (short.length && Math.random() < 0.7) L = short;
    const pick = L.filter((s) => s.ha !== avoid);
    return rnd(pick.length ? pick : L);
  }
  // Another sentence that differs from spec only where `change` says (a value, or a test function).
  function mxVariant(sp, change) {
    const L = mxPool().list.filter((x) => ['verb', 'person', 'aspect', 'mode', 'obj', 'time'].every((k) => {
      const c = change[k];
      if (c === undefined) return x.spec[k] === sp[k];
      return typeof c === 'function' ? c(x.spec[k]) : x.spec[k] === c;
    }));
    return L.length ? rnd(L) : null;
  }
  const any = () => true, some = (v) => v != null, none = (v) => v == null;
  function mxGrow(s) {
    const sp = s.spec, v = MX().V.find((x) => x.id === sp.verb);
    const steps = [];
    if (sp.obj == null && v.obj && !['where', 'what'].includes(sp.mode)) steps.push({ obj: some });
    if (sp.time == null && sp.mode !== 'when') steps.push({ time: some });
    if (sp.mode === 'pos') steps.push({ mode: 'neg' }, { mode: 'yn' });
    if (sp.mode === 'neg') steps.push({ mode: 'yn' });
    if (sp.mode === 'yn') steps.push({ mode: (m) => ['where', 'what', 'when'].includes(m), obj: any, time: any });
    for (const ch of steps) { const n = mxVariant(sp, ch); if (n) return n; }
    return null;
  }
  function mxChange(s, what) {
    const sp = s.spec;
    if (what === 'who') return mxVariant(sp, { person: (p) => p !== sp.person }) || mxVariant(sp, { person: (p) => p !== sp.person, obj: any, time: any });
    if (what === 'when') return mxVariant(sp, { aspect: (a) => a !== sp.aspect, time: sp.time == null ? none : some })
      || mxVariant(sp, { aspect: (a) => a !== sp.aspect, time: any, obj: any }) || mxVariant(sp, { aspect: (a) => a !== sp.aspect, time: any, obj: any, mode: any });
    if (what === 'verb') return mxVariant(sp, { verb: (v) => v !== sp.verb, obj: any, time: sp.time == null ? none : any })
      || mxVariant(sp, { verb: (v) => v !== sp.verb, obj: any, time: any, aspect: any });
    return null;
  }
  function openMatrix(screen = 'home') {
    stopAll();
    mx = { screen, f: { kinds: ['pos', 'neg', 'q'] }, n: 0, t0: Date.now(), phase: 'prompt' };
    if (screen === 'you') mxAsk();
    render(); scrollTo(0, 0);
  }
  function closeMatrix() {
    if (!mx) return;
    // saying 5+ sentences counts as a practice day, like a lesson
    if (mx.n >= 5) logDay(S.lang, { min: Math.max(1, Math.round((Date.now() - mx.t0) / 60000)), n: mx.n, mode: 'matrix' });
    mx = null; stopAll();
  }
  function mxModes() {
    const k = mx.f.kinds, out = [];
    if (k.includes('pos')) out.push('pos');
    if (k.includes('neg')) out.push('neg');
    if (k.includes('q')) out.push('yn', 'where', 'what', 'when');
    return out;
  }
  function mxShow(s) { stopAll(); mx.cur = s; mx.phase = 'prompt'; mx.token = Math.random(); render(); }
  function mxStartDrill() {
    const s = mxPick({ verb: mx.f.verb, person: mx.f.person, aspect: mx.f.aspect, modes: mxModes() });
    if (!s) { toast('Nothing to make with that choice yet. Try another verb, box, or kind.'); return; }
    mx.screen = 'drill'; mxShow(s); scrollTo(0, 0);
  }
  const mxHtml = (s) => s.parts.map((p, i) => `<span class="mxp ${p.role}">${esc(i === 0 ? p.ha.charAt(0).toUpperCase() + p.ha.slice(1) : p.ha)}</span>`).join(' ') + (/ \?$/.test(s.ha) ? ' ?' : /\?$/.test(s.ha) ? '?' : '');
  const mxHint = (s) => s.hint ? ` (${s.hint})` : '';
  function mxCheckBadge(s) {
    const c = (S.mxCheck || {})[s.key];
    return c && c.ok ? `✓ pattern checked by ${esc(c.by || speakerName())}` : `pattern not yet checked by ${speakerName()}`;
  }
  function viewMatrix() {
    if (mx.screen === 'drill') return viewMatrixDrill();
    if (mx.screen === 'you') return viewMatrixYou();
    if (mx.screen === 'check') return viewMatrixCheck();
    const M = MX(), P = mxPool();
    const verbs = mxVerbs();
    const cellHas = (p, a) => P.list.some((s) => s.spec.person === p && s.spec.aspect === a);
    const lwMet = (p, a) => { const x = M.LW[a][p]; return x && P.met(x[1]) ? x[0] : ''; };
    const who = (p) => p.who || MX_WHO[p.id];
    const wide = M.ASPECTS.length > 4;
    const grid = `<div class="mx-grid ${wide ? 'wide' : ''}" style="grid-template-columns:${wide ? '44px' : '58px'} repeat(${M.ASPECTS.length}, 1fr)"><span></span>${M.ASPECTS.map((a) => `<span class="h">${esc(a.label)}</span>`).join('')}
      ${M.PERSONS.map((p) => `<span class="p">${esc(who(p)[0])}${who(p)[1] ? `<small>${esc(who(p)[1])}</small>` : ''}</span>${M.ASPECTS.map((a) => {
        const has = cellHas(p.id, a.id), on = mx.f.person === p.id && mx.f.aspect === a.id;
        return `<button class="mx-cell ${on ? 'on' : ''}" type="button" data-cell="${p.id}:${a.id}" ${has ? '' : 'disabled'}>${has ? esc(lwMet(p.id, a.id) || '✓') : '·'}</button>`;
      }).join('')}`).join('')}</div>`;
    const checks = mxChecks().map(([, c]) => c);
    const patterns = new Set(M.allSpecs().map(mxPat)).size;
    const bad = mxChecks().filter(([, c]) => c.ok === false);
    view().innerHTML = `
      <button class="btn small ghost" id="mxBack" type="button">← Lessons</button>
      <h1>The Matrix</h1>
      <div class="small muted">A few pieces make hundreds of sentences. Pick who and when (or let it surprise you), say the sentence out loud <b>before</b> you see it, then grow it: add a place, a time, “not”, a question.</div>
      <div class="tile lime" style="margin-top:12px"><div class="num">${P.list.length}</div>
        <div class="caption">sentences you can build now · from ${verbs.length} verb${verbs.length === 1 ? '' : 's'} you have met. More unlock as the course goes on.</div></div>
      ${P.list.length ? `
      <div class="card"><div class="prompt-label">Who × when · tap a box to stay on it</div>${grid}
        <div class="prompt-label" style="margin-top:14px">Verb</div>
        <div class="mx-chips">${verbs.map((v) => { const V = M.V.find((x) => x.id === v); return `<button class="chip ${mx.f.verb === v ? 'on' : ''}" type="button" data-verb="${v}">${esc(V.en.base)} · <b>${esc(V.label || V.verb || V.cont)}</b></button>`; }).join('')}</div>
        <div class="prompt-label" style="margin-top:14px">Kinds</div>
        <div class="mx-chips">${[['pos', 'Statements'], ['neg', 'Not'], ['q', 'Questions']].map(([k, l]) => `<button class="chip ${mx.f.kinds.includes(k) ? 'on' : ''}" type="button" data-kind="${k}">${l}</button>`).join('')}</div>
        <button class="cta" id="mxGo" type="button">${mx.f.verb || mx.f.person ? 'Start with this' : 'Start · surprise me'} <span>→</span></button>
      </div>
      <div class="tile mint"><div class="label">Talk about you</div>
        <div style="margin-top:6px">Someone asks you something in ${esc(LANGS[S.lang].name)}. Answer out loud about your own life, then compare with a model answer.</div>
        <button class="btn small" id="mxYou" type="button" style="margin-top:12px">Answer questions →</button></div>` : `<div class="card small muted">${esc(MT('opens'))}</div>`}
      <div class="card stack"><div class="prompt-label">Why you can trust these sentences</div>
        <div class="small">• Nothing is glued together freely: ${MT('forms')}<br>
        • Only words you have already met in a lesson are used — checked for every one of the ${M.allSpecs().length.toLocaleString()} possible sentences.<br>
        • You always see the correct sentence after you try — so you never practise your own guess.<br>
        • ${cap1(speakerName())} can check one example of each pattern. A pattern they mark “not natural” is never shown again.</div>
        <div><b>${checks.filter((c) => c.ok).length}</b> of ${patterns} patterns checked by a speaker${bad.length ? ` · <b>${bad.length}</b> switched off` : ''}.</div>
        <button class="btn primary" id="mxCheck" type="button">✓ Check with ${esc(speakerName())}</button>
        ${bad.length ? `<details><summary class="small">Switched off by a speaker (${bad.length})</summary><ul class="voices">${bad.map(([k, c]) => `<li><b>${esc(c.ha)}</b><span class="small">${c.fix ? 'say: ' + esc(c.fix) : ''}</span><button class="btn small ghost" type="button" data-mxon="${esc(k)}">Allow again</button></li>`).join('')}</ul></details>` : ''}
      </div>`;
    $('#mxBack').onclick = () => { closeMatrix(); render(); };
    $$('[data-cell]').forEach((b) => b.onclick = () => {
      const [p, a] = b.dataset.cell.split(':');
      if (mx.f.person === p && mx.f.aspect === a) { mx.f.person = mx.f.aspect = null; } else { mx.f.person = p; mx.f.aspect = a; }
      render();
    });
    $$('[data-verb]').forEach((b) => b.onclick = () => { mx.f.verb = mx.f.verb === b.dataset.verb ? null : b.dataset.verb; render(); });
    $$('[data-kind]').forEach((b) => b.onclick = () => {
      const k = b.dataset.kind, K = mx.f.kinds;
      mx.f.kinds = K.includes(k) ? (K.length > 1 ? K.filter((x) => x !== k) : K) : [...K, k]; render();
    });
    const go = $('#mxGo'); if (go) go.onclick = mxStartDrill;
    const you = $('#mxYou'); if (you) you.onclick = () => { mx.screen = 'you'; mxAsk(); render(); scrollTo(0, 0); };
    $('#mxCheck').onclick = () => { mx.screen = 'check'; mx.ci = 0; render(); scrollTo(0, 0); };
    $$('[data-mxon]').forEach((b) => b.onclick = () => { delete S.mxCheck[b.dataset.mxon]; delete S.flags[S.lang + ':mx:' + b.dataset.mxon]; save(); mxCache = null; render(); });
  }
  function mxFlagBtn(s) {
    const k = S.lang + ':mx:' + s.ha.toLowerCase();
    return `<button class="flag ${S.flags[k] ? 'on' : ''}" id="mxFlag" type="button">⚑ ${S.flags[k] ? 'Flagged to check' : 'Flag for ' + speakerName()}</button>`;
  }
  function wireMxFlag(s) {
    const b = $('#mxFlag'); if (!b) return;
    b.onclick = () => {
      const k = S.lang + ':mx:' + s.ha.toLowerCase();
      if (S.flags[k]) delete S.flags[k]; else S.flags[k] = { en: s.en + mxHint(s), ha: s.ha, at: dayKey() };
      save(); const on = !!S.flags[k]; b.classList.toggle('on', on); b.textContent = '⚑ ' + (on ? 'Flagged to check' : 'Flag for ' + speakerName());
    };
  }
  function viewMatrixDrill() {
    const s = mx.cur; const au = audioFor({ ha: s.ha });
    const head = `<div class="runner-head"><button class="x" id="mxX" type="button" aria-label="Back to the Matrix">✕</button>
      <div class="bar"><i style="width:${Math.min(100, mx.n * 10)}%"></i></div><span class="count-label">${mx.n} said</span></div>`;
    let body;
    if (mx.phase === 'prompt') {
      body = `<div class="tile sky prompt-tile"><div class="label">The Matrix · ${esc(MX_KIND[s.spec.mode])}</div>
        ${doodleFor(s.en)}
        <div class="prompt">${esc(s.en)}</div>${s.hint ? `<div class="hand">(${esc(s.hint)})</div>` : ''}
        <div class="count"><i id="countbar"></i></div>
        <div class="label" style="opacity:.55">Think · say it out loud</div></div>
        <button class="cta" id="mxReveal" type="button">Show answer <span>→</span></button>`;
    } else {
      const len = s.ha.length;
      body = `<div class="panel"><div class="label">${esc(s.en + mxHint(s))}</div>
        ${au ? `<button class="play" id="mxPlay" type="button" aria-label="Play the recording">${PLAY_SVG}</button>` : ''}
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${mxHtml(s)}</div>
        <div class="mx-legend"><span><i style="background:var(--lime)"></i>who + when</span><span><i style="background:var(--sky)"></i>verb</span>${s.parts.some((p) => p.role === 'obj') ? '<span><i style="background:var(--pink)"></i>what / where</span>' : ''}${s.parts.some((p) => p.role === 'time') ? '<span><i style="background:var(--mint)"></i>time</span>' : ''}</div>
        <div class="row spread" style="margin-top:6px"><span class="mx-badge">${au ? '▶ ' + esc(au.credit) + ' · ' : ''}${mxCheckBadge(s)}</span>${mxFlagBtn(s)}</div></div>
        <button class="cta" id="mxGrow" type="button">Grow it <span>↗</span></button>
        <div class="mx-actions">
          <button class="btn ghost" type="button" data-ch="who">Change who</button>
          <button class="btn ghost" type="button" data-ch="when">Change when</button>
          <button class="btn ghost" type="button" data-ch="verb">Change verb</button></div>
        <button class="lazy hand" id="mxNew" type="button">or a new sentence →</button>`;
    }
    view().innerHTML = `<div class="runner">${head}${body}</div>`;
    $('#mxX').onclick = () => { stopAll(); mx.screen = 'home'; render(); scrollTo(0, 0); };
    const token = mx.token, alive = () => mx && mx.token === token;
    if (mx.phase === 'prompt') {
      $('#mxReveal').onclick = () => { if (!alive()) return; stopAll(); mx.phase = 'answer'; mx.n++; render(); };
      (async () => {
        await speak('How would you say: ' + s.en + (s.hint ? ', ' + s.hint : ''));
        if (!alive()) return;
        const bar = $('#countbar'); const secs = S.settings.pause;
        if (bar) { bar.style.transition = `width ${secs}s linear`; requestAnimationFrame(() => { bar.style.width = '100%'; }); }
      })();
    } else {
      const play = $('#mxPlay'); if (play) { play.onclick = () => playClip(au, play); playClip(au); }
      wireMxFlag(s);
      $('#mxGrow').onclick = () => { const n = mxGrow(s); if (n) mxShow(n); else { toast('Fully grown! Here is a fresh one.'); mxShow(mxPick({ verb: mx.f.verb, person: mx.f.person, aspect: mx.f.aspect, modes: mxModes() }, s.ha) || mxPick({}, s.ha)); } };
      $$('[data-ch]').forEach((b) => b.onclick = () => { const n = mxChange(s, b.dataset.ch); if (n) mxShow(n); else toast('Nothing else to swap in there yet.'); });
      $('#mxNew').onclick = () => mxShow(mxPick({ verb: mx.f.verb, person: mx.f.person, aspect: mx.f.aspect, modes: mxModes() }, s.ha));
    }
  }
  // Talk about you: a question to "you", answered about your own life; then model answers (yes and no, or a place / thing / time).
  function mxAsk() {
    const me = S.settings.me;
    if (!me) { mx.q = null; return; }
    let q = mxPick({ person: MX().askPerson || (me === 'f' ? 'kf' : 'km'), modes: ['yn', 'where', 'what', 'when'] }, mx.q && mx.q.ha);
    if (q && MX().askPerson) q = MX().build(q.spec, { ...mxOpts(), you: me }); // French: "vous êtes rentrée ?" to a woman
    mx.q = q; mx.phase = 'q'; mx.showEn = false; mx.token = Math.random();
    if (!q) return;
    const sp = q.spec, P = mxPool(), base = { ...sp, person: 'i' }, out = [];
    const add = (label, s) => { if (s) out.push({ label, s }); };
    if (sp.mode === 'yn') { add('Yes', P.by.get(specKey({ ...base, mode: 'pos' }))); add('No', P.by.get(specKey({ ...base, mode: 'neg' }))); }
    else if (sp.mode === 'where') add('For example', mxVariant({ ...base, mode: 'pos' }, { obj: some, time: sp.time == null ? any : sp.time }));
    else if (sp.mode === 'what') add('For example', mxVariant({ ...base, mode: 'pos' }, { obj: some, time: sp.time == null ? any : sp.time }));
    else if (sp.mode === 'when') add('For example', mxVariant({ ...base, mode: 'pos' }, { time: some }));
    mx.answers = out;
  }
  function viewMatrixYou() {
    const head = `<div class="runner-head"><button class="x" id="mxX" type="button" aria-label="Back to the Matrix">✕</button>
      <div class="bar"><i style="width:${Math.min(100, mx.n * 10)}%"></i></div><span class="count-label">${mx.n} answered</span></div>`;
    if (!S.settings.me) {
      view().innerHTML = `<div class="runner">${head}<div class="tile lime"><div class="label">Talk about you</div>
        <div style="margin-top:8px">${MT('youQ')}</div></div>
        <button class="cta" type="button" data-me="m">${esc(MT('youM'))} <span>→</span></button>
        <button class="cta" type="button" data-me="f" style="background:var(--pink)">${esc(MT('youF'))} <span>→</span></button>
        <div class="small muted" style="margin-top:8px">You can change this in Settings.</div></div>`;
      $('#mxX').onclick = () => { mx.screen = 'home'; render(); };
      $$('[data-me]').forEach((b) => b.onclick = () => { S.settings.me = b.dataset.me; save(); mxAsk(); render(); });
      return;
    }
    const q = mx.q;
    if (!q) {
      view().innerHTML = `<div class="runner">${head}<div class="card">No questions to “you” unlocked yet — ${esc(MT('youSoon'))}. Try the Matrix drills meanwhile.</div></div>`;
      $('#mxX').onclick = () => { mx.screen = 'home'; render(); }; return;
    }
    const au = audioFor({ ha: q.ha }); const len = q.ha.length;
    const answers = mx.answers.map((a) => `<div style="margin-top:12px"><div class="label">${esc(a.label)}</div>
      <div class="answer ${a.s.ha.length > 22 ? 'xlong' : 'long'}" style="margin-right:0">${mxHtml(a.s)}</div><div class="small" style="opacity:.8">${esc(a.s.en)}</div></div>`).join('');
    view().innerHTML = `<div class="runner">${head}
      <div class="tile lime meet"><div class="label">Someone asks you · ${esc(MX_KIND[q.spec.mode])}</div>
        ${au ? `<button class="play dark" id="mxPlay" type="button" aria-label="Play the recording">${PLAY_SVG_LIME}</button>` : ''}
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(q.ha)}</div>
        ${mx.showEn || mx.phase === 'a' ? `<div class="meet-en">${esc(q.en)}</div>` : '<button class="lazy hand" id="mxEn" type="button" style="text-align:left;padding-left:0">what does it mean? (try first)</button>'}
      </div>
      ${mx.phase === 'q' ? `<div class="hand" style="margin:12px 4px">Answer out loud — say what’s true for you. Then check the shape.</div>
        <button class="cta" id="mxModel" type="button">Show a model answer <span>→</span></button>`
      : `<div class="panel"><div class="label">A correct answer${mx.answers.length > 1 ? ' — yes or no' : ''}</div>${answers || '<div class="small">(no model answer for this one yet)</div>'}
          <div class="row spread" style="margin-top:8px"><span class="mx-badge">${mxCheckBadge(q)}</span>${mxFlagBtn(q)}</div>
          <div class="small" style="margin-top:8px;opacity:.75">Your own answer can be different — the model shows one correct way to build it.</div></div>
        <button class="cta" id="mxNext" type="button">Next question <span>→</span></button>
        ${mx.answers.length ? '<button class="lazy hand" id="mxDrill" type="button">practise this answer in the Matrix ↗</button>' : ''}`}
    </div>`;
    $('#mxX').onclick = () => { stopAll(); mx.screen = 'home'; render(); scrollTo(0, 0); };
    const play = $('#mxPlay'); if (play) { play.onclick = () => playClip(au, play); if (mx.phase === 'q') playClip(au); }
    const en = $('#mxEn'); if (en) en.onclick = () => { mx.showEn = true; render(); };
    const md = $('#mxModel'); if (md) md.onclick = () => { stopAll(); mx.phase = 'a'; mx.n++; render(); };
    const nx = $('#mxNext'); if (nx) nx.onclick = () => { stopAll(); mxAsk(); render(); scrollTo(0, 0); };
    const dr = $('#mxDrill'); if (dr) dr.onclick = () => { const a = mx.answers[0].s; mx.screen = 'drill'; mxShow(mxChange(a, 'who') || a); };
    if (mx.phase === 'a') wireMxFlag(q);
  }
  // Check with a speaker: one example of every pattern (verb × tense × kind). Patterns you can already use come first.
  function mxCheckList() {
    const M = MX(), P = mxPool(), seen = new Map();
    for (const sp of M.allSpecs()) {
      const k = mxPat(sp);
      if ((S.mxCheck || {})[k]) continue;
      const cur = seen.get(k);
      // a typical example: he/she/I, first word in the list, no time word
      const score = (x) => (['he', 'she', 'km', 'vous'].includes(x.person) ? 0 : 2) + (x.obj > 0 ? 1 : 0) + (x.time != null ? 1 : 0);
      if (!cur || score(sp) < score(cur)) seen.set(k, sp);
    }
    const opts = mxOpts();
    const list = [...seen.values()].map((sp) => M.build(sp, opts));
    const usable = new Set(P.list.map((s) => s.key));
    return list.sort((a, b) => usable.has(b.key) - usable.has(a.key));
  }
  function viewMatrixCheck() {
    const list = mxCheckList(); const s = list[Math.min(mx.ci || 0, list.length - 1)];
    const total = new Set(MX().allSpecs().map(mxPat)).size;
    const done = mxChecks().length;
    const head = `<div class="runner-head"><button class="x" id="mxX" type="button" aria-label="Back to the Matrix">✕</button>
      <div class="bar"><i style="width:${Math.round((done / total) * 100)}%"></i></div><span class="count-label">${done} / ${total}</span></div>`;
    if (!s) {
      view().innerHTML = `<div class="runner">${head}<div class="tile lime"><div class="label">All checked</div><h1 style="font-size:56px;margin:10px 0 6px">${esc(MT('done'))}</h1>
        <div>Every Matrix pattern has been looked at by ${esc(speakerName())}.</div></div>
        <button class="cta" id="mxHome" type="button">Back to the Matrix <span>→</span></button></div>`;
      $('#mxX').onclick = $('#mxHome').onclick = () => { mx.screen = 'home'; render(); };
      return;
    }
    const au = audioFor({ ha: s.ha }); const len = s.ha.length;
    const by = (S.settings.recBy || S.settings.friend || '').trim();
    view().innerHTML = `<div class="runner">${head}
      <div class="tile lime meet"><div class="label">Check with ${esc(speakerName())} · ${esc(MX_KIND[s.spec.mode])}${by ? ' · ' + esc(by) : ''}</div>
        <div class="hand">${esc(MT('askLine'))}</div>
        <div class="answer ${len > 22 ? 'xlong' : len > 12 ? 'long' : ''}">${esc(s.ha)}</div>
        <div class="meet-en">${esc(s.en + mxHint(s))}</div>
        ${au ? `<button class="btn small ghost" id="mxPlay" type="button" style="margin-top:8px">▶ ${esc(au.credit)}</button>` : ''}
      </div>
      <div class="small muted" style="margin:10px 4px">One example stands for a whole pattern: the same shape with other people, places and foods. If it’s not natural, the app stops making that kind of sentence.</div>
      <label class="field"><span>Who is checking?</span><input type="text" id="mxBy" placeholder="Their name" value="${esc(by)}"></label>
      <button class="cta" id="mxOk" type="button">✓ Natural — that’s how we say it <span>→</span></button>
      <div class="mx-actions" style="grid-template-columns:1fr 1fr 1fr">
        <button class="btn ghost" id="mxBad" type="button">⚑ Not natural</button>
        <button class="btn ghost" id="mxRec" type="button">🎙 Record it</button>
        <button class="btn ghost" id="mxSkip" type="button">Skip</button></div>
    </div>`;
    const mark = (ok, fix) => {
      const who = ($('#mxBy').value || '').trim();
      S.settings.recBy = who || S.settings.recBy;
      S.mxCheck[s.key] = { ok, ha: s.ha, en: s.en + mxHint(s), fix: fix || '', by: who, at: dayKey() };
      if (!ok) S.flags[S.lang + ':mx:' + s.key] = { ha: s.ha, en: s.en + mxHint(s) + ' (Matrix pattern — switched off)', fix: fix || '', at: dayKey() };
      save(); mxCache = null; render();
    };
    $('#mxX').onclick = () => { mx.screen = 'home'; render(); scrollTo(0, 0); };
    $('#mxBy').oninput = (e) => { S.settings.recBy = e.target.value; save(); };
    $('#mxOk').onclick = () => mark(true);
    $('#mxBad').onclick = () => { const fix = prompt('What would you say instead? (optional — type it, or leave empty)', ''); if (fix !== null) mark(false, (fix || '').trim()); };
    $('#mxSkip').onclick = () => { mx.ci = ((mx.ci || 0) + 1) % list.length; render(); };
    $('#mxRec').onclick = () => openRecorder([{ id: 'mx-' + s.key, ha: s.ha, en: s.en + mxHint(s), unitName: 'Matrix' }], true);
    const play = $('#mxPlay'); if (play) play.onclick = () => playClip(au, play);
  }

  // ---------- STAGE 2 · BRIDGE ----------
  // New Hausa now comes from real life: you hear it, keep it ("My sentences"), review it, and train your ear
  // on real broadcasts with a fixed routine. The broadcasts stay on their own sites — nothing is copied into the app.
  let st2 = null; // { screen: 'home' | 'mine' | 'add' | 'listen' | 'routine', ... }
  const MINE_SRC = [['friend', 'A friend / someone I talked to'], ['series', 'A series or film'], ['song', 'A song'], ['news', 'News / radio / podcast'], ['book', 'A book or sign'], ['other', 'Somewhere else']];
  // Per language: where to listen, and the words the routine and screens use.
  const S2 = {
    ha: {
      listen: [
        { id: 'bbc', name: 'BBC News Hausa', url: 'https://www.bbc.com/hausa', tip: 'Open a story with a video or audio clip — the text is right under it.' },
        { id: 'dw', name: 'DW Hausa', url: 'https://www.dw.com/ha/', tip: 'Short audio reports, most with the article text beside them.' },
        { id: 'voa', name: 'VOA Hausa', url: 'https://www.voahausa.com/', tip: 'Radio programmes and short videos.' },
        { id: 'rfi', name: 'RFI Hausa', url: 'https://www.rfi.fr/ha/', tip: 'News from Niger and the region — a different accent.' },
        { id: 'other', name: 'Something else', url: '', tip: 'A podcast, a Kannywood scene, a voice note from a friend — anything 1–3 minutes long.' },
      ],
      textWhere: 'BBC and DW put it under the clip', sound: 'sound Hausa', retellWith: 'ya ce…, sun je…, za su…, ba su… ba',
      tile: 'REAL HAUSA', tileText: 'train your ear on BBC / DW / VOA Hausa with a 15-minute routine',
      news: 'Real Hausa news and shows', ladderTop: 'picture books to <i>Magana Jari Ce</i>',
      ask: '“Yaya ake cewa … da Hausa?” or “Me ake nufi?”', example: ['Ba damuwa', 'No problem'], fromEg: 'e.g. Labarina, or Musa at work',
      titleEg: 'e.g. news about the rains in Kano',
    },
    fr: {
      listen: [
        { id: 'rfi-facile', name: 'RFI · Journal en français facile', url: 'https://francaisfacile.rfi.fr/', tip: 'The news in 10 minutes, spoken slowly and clearly — every episode has the full transcript. The best place to start.' },
        { id: '1jour1actu', name: '1jour1actu', url: 'https://www.1jour1actu.com/', tip: 'News explained for children, in short videos and simple articles. Easy, and a good way to learn current words.' },
        { id: 'tv5', name: 'TV5Monde · Apprendre le français', url: 'https://apprendre.tv5monde.com/', tip: 'Short real videos from French-speaking countries, sorted by level (start at A1–A2), with the text and exercises.' },
        { id: 'innerfrench', name: 'InnerFrench', url: 'https://innerfrench.com/', tip: 'A podcast in clear, slow French about interesting topics, with free transcripts. Harder: try it once RFI feels easy.' },
        { id: 'rfi', name: 'RFI (normal speed)', url: 'https://www.rfi.fr/fr/', tip: 'Real news at full speed, with a lot about Africa. For later — but try one clip a month and notice the difference.' },
        { id: 'other', name: 'Something else', url: '', tip: 'A West African series, a song, a YouTube video, a voice note from a friend — anything 1–3 minutes long.' },
      ],
      textWhere: 'RFI facile and TV5Monde have it on the same page', sound: 'sound French', retellWith: 'il a dit…, ils sont allés…, ils vont…, ils ne veulent pas…',
      tile: 'REAL FRENCH', tileText: 'train your ear on RFI’s Journal en français facile, 1jour1actu and TV5Monde with a 15-minute routine',
      news: 'Real French news and videos', ladderTop: 'picture books with a native reader to West African novels',
      ask: '“Comment on dit … en français ?” or “Qu’est-ce que ça veut dire ?”', example: ['Pas de souci', 'No worries'], fromEg: 'e.g. RFI facile, or a colleague from Benin',
      titleEg: 'e.g. RFI facile, the news of 4 December',
    },
  };
  const S2L = () => S2[S.lang] || S2.ha;
  const LISTEN_SRC = () => S2L().listen;
  const GIST = ['Nothing yet', 'A few words', 'The gist', 'Most of it'];
  const routineSteps = () => {
    const T = S2L(), lname = LANGS[S.lang].name;
    return [
      { id: 'gist', title: '1 · Gist', mins: 5, text: `Find a clip of 1–3 minutes and play it twice, start to finish. Don’t stop it, don’t read anything. Then say out loud what it was about: who, where, what happened — in English or ${lname}.` },
      { id: 'read', title: '2 · Listen and read', mins: 5, text: `Play it once more with the text in front of you (${T.textWhere}). Pause on lines you half understand. Words you know from your lessons will jump out — notice them.` },
      { id: 'shadow', title: '3 · Shadow', mins: 4, text: `Pick 20–30 seconds. Play one sentence, pause, and say it exactly like the speaker: same speed, same tune. Do the piece three times. It feels silly — it is the fastest way to ${T.sound}.` },
      { id: 'retell', title: '4 · Retell', mins: 3, text: `Without looking, tell the story in 3–5 sentences, in as much ${lname} as you can (mixing English is fine). Use what you have: ${T.retellWith}. Record it if you like, and compare next month.` },
      { id: 'mine', title: '5 · Keep 1–3 sentences', mins: 2, text: 'Choose up to three short sentences worth keeping — ones you would actually say. Add them to My sentences with the meaning. They come back in your reviews.' },
    ];
  };
  // Logs and ticks are kept per language. Entries written before French had a Stage 2 have no lang: they are Hausa.
  const mineLang = (x) => (x.lang || 'ha') === S.lang;
  const myListen = () => (S.listenLog || []).filter(mineLang);
  const canKey = (k) => (S.lang === 'ha' ? k : S.lang + ':' + k);  function openStage2(screen = 'home', extra = {}) { stopAll(); st2 = { screen, ...extra }; render(); scrollTo(0, 0); }
  function closeStage2() {
    if (!st2) return;
    if (st2.routine && !st2.routine.logged && st2.routine.step > 0) finishRoutine(false);
    st2 = null; stopAll();
  }
  const myMine = () => (S.mine || []).filter((m) => m.lang === S.lang);
  const listenWeek = () => myListen().filter((l) => l.at > addDays(dayKey(), -7)).length;
  function viewStage2() {
    if (st2.screen === 'mine') return viewMine();
    if (st2.screen === 'add') return viewMineAdd();
    if (st2.screen === 'listen') return viewListen();
    if (st2.screen === 'routine') return viewRoutine();
    if (st2.screen === 'done') return viewRoutineDone();
    if (st2.screen === 'ladder') return viewLadder();
    if (st2.screen === 'rung') return viewRung();
    if (st2.screen === 'story') return viewStory();
    const mine = myMine(), log = myListen(), T = S2L(), lname = LANGS[S.lang].name;
    const lastGist = log.filter((l) => l.gist != null).slice(-3);
    const gistOk = lastGist.length >= 3 && lastGist.every((l) => l.gist >= 2);
    const yday = (S.cando || {})[canKey('s2-yesterday')];
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Lessons</button>
      <h1>Stage 2 · Bridge</h1>
      <div class="small muted">The lessons gave you the skeleton. From here, new ${esc(lname)} comes from real life: you hear it, keep it, review it — and you train your ear on real broadcasts every week.</div>
      <div class="bento2 notched" style="margin-top:12px">
        <div class="tile pink"><div class="num">${mine.length}</div><div class="caption">my sentences</div></div>
        <div class="tile sky"><div class="num">${listenWeek()}</div><div class="caption">listening sessions<br>this week</div></div></div>
      <div class="tile lime"><div class="label">1 · My sentences</div>
        <div style="margin-top:6px">Heard something useful from a friend, a series, a song? Keep it, with its meaning — it joins your review deck like the lesson sentences. Ask ${esc(speakerName())} to say it and their voice plays in your reviews.</div>
        <div class="row wrap" style="gap:8px;margin-top:12px"><button class="btn small primary" id="s2Add" type="button">+ Add a sentence</button>
          <button class="btn small" id="s2Mine" type="button">See all (${mine.length})</button></div></div>
      <div class="tile mint"><div class="label">2 · Listening routine · 15 minutes</div>
        <div style="margin-top:6px">${esc(T.news)}, always the same five steps: gist → listen and read → shadow → retell → keep 1–3 sentences. Aim for 2–3 times a week.</div>
        <button class="btn small" id="s2Listen" type="button" style="margin-top:12px">Start listening →</button></div>
      <div class="card"><div class="prompt-label">3 · Keep the base fresh</div>
        <div class="small" style="margin-top:6px">Your daily session on Today still brings back the course sentences (and now yours). On busy days, the <a href="#" id="s2Mx">Matrix</a> is a 5-minute workout with everything you know.</div></div>
      <div class="tile sky"><div class="label">4 · Reading ladder</div>
        <div style="margin-top:6px">Seven rungs from ${T.ladderTop}. ${(() => { const r = ladderNow(); return r.need ? `You are on <b>${esc(r.title)}</b> — ${rungCount(r)} of ${r.need}.` : `You are at the top: <b>${esc(r.title)}</b>.`; })()}</div>
        <button class="btn small" id="s2Read" type="button" style="margin-top:12px">Open the ladder →</button></div>
      <div class="card stack"><div class="prompt-label">Can-do check · Stage 2 → Stage 3</div>
        <div class="small">You are ready for Stage 3 (series, weekly conversations, writing) when both are true:</div>
        <div class="small">${gistOk ? '✅' : '⬜'} <b>You follow the gist of a news clip on the second listen.</b> ${lastGist.length ? `Your last ${lastGist.length}: ${lastGist.map((l) => GIST[l.gist].toLowerCase()).join(', ')}.` : 'The listening routine asks you after each session.'}${gistOk ? '' : ' (Three in a row at “the gist” or better.)'}</div>
        <label class="switch small"><span>${yday ? '✅' : '⬜'} <b>You can tell a friend what happened yesterday</b> — in ${esc(lname)}, for a minute, without English.${yday ? ` Ticked ${esc(yday)}.` : ''}</span><input type="checkbox" id="s2Yday" ${yday ? 'checked' : ''}></label>
      </div>`;
    $('#s2Back').onclick = () => { closeStage2(); render(); };
    $('#s2Add').onclick = () => openStage2('add', { back: 'home' });
    $('#s2Mine').onclick = () => openStage2('mine');
    $('#s2Listen').onclick = () => openStage2('listen');
    $('#s2Read').onclick = () => openStage2('ladder');
    $('#s2Mx').onclick = (e) => { e.preventDefault(); closeStage2(); openMatrix(); };
    $('#s2Yday').onchange = (e) => { S.cando = S.cando || {}; if (e.target.checked) S.cando[canKey('s2-yesterday')] = dayKey(); else delete S.cando[canKey('s2-yesterday')]; save(); render(); };
  }
  function viewMine() {
    const mine = myMine().slice().reverse();
    const box = (m) => (S.deck[deckKey(m.id)] || {}).box;
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Stage 2</button>
      <h1>My sentences</h1>
      <div class="small muted">Your own ${esc(LANGS[S.lang].name)}, from real life. New ones appear in your next sessions (up to 5 a day): first “What does this mean?”, then “How would you say…?” once you know them.</div>
      <button class="cta" id="s2Add" type="button">Add a sentence <span>+</span></button>
      ${mine.length ? `<ul class="voices mine">${mine.map((m) => {
        const v = FRIEND.get(friendKey(m.ha)); const b = box(m);
        return `<li><div style="flex:1"><b>${esc(m.ha)}</b><div class="small">${esc(m.en)}</div>
          <div class="small muted">${esc(m.from || (MINE_SRC.find((x) => x[0] === m.src) || [, ''])[1])} · ${b == null ? 'new' : 'review level ' + b}${m.ok ? ' · ✓ checked' : ' · not checked yet'}${v ? ' · 🎙 ' + esc(v.by || 'friend') : ''}</div></div>
          <div class="mine-btns">${v ? `<button class="btn small ghost" type="button" data-mplay="${m.id}" aria-label="Play">▶</button>` : ''}
          <button class="btn small ghost" type="button" data-mrec="${m.id}" aria-label="Record a speaker">🎙</button>
          <button class="btn small ghost" type="button" data-medit="${m.id}" aria-label="Edit">✎</button></div></li>`;
      }).join('')}</ul>` : `<div class="card small muted" style="margin-top:12px">Nothing yet. The next time a friend says something you like — a greeting, a joke, a reply — ask ${S2L().ask}, write it down, and add it here.</div>`}`;
    $('#s2Back').onclick = () => openStage2('home');
    $('#s2Add').onclick = () => openStage2('add', { back: 'mine' });
    const byId = (id) => (S.mine || []).find((m) => m.id === id);
    $$('[data-mplay]').forEach((b) => b.onclick = () => { const v = FRIEND.get(friendKey(byId(b.dataset.mplay).ha)); if (v) playClip({ src: v.url }, b); });
    $$('[data-mrec]').forEach((b) => b.onclick = () => { const m = byId(b.dataset.mrec); openRecorder([{ ...m, unitName: 'My sentences' }], true); });
    $$('[data-medit]').forEach((b) => b.onclick = () => openStage2('add', { back: 'mine', edit: b.dataset.medit }));
  }
  function viewMineAdd() {
    const m = st2.edit ? (S.mine || []).find((x) => x.id === st2.edit) : null;
    const d = m || st2.prefill || {};
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Back</button>
      <h1>${m ? 'Edit sentence' : 'Add a sentence'}</h1>
      <div class="small muted">Short is best: 3–8 words you would really say. Write it the way it sounds to you, then ask ${esc(speakerName())} to check the spelling and meaning when you can.</div>
      <div class="card stack" style="margin-top:12px">
        <label class="field"><span>${esc(LANGS[S.lang].name)}</span><textarea id="mHa" rows="2" placeholder="e.g. ${esc(S2L().example[0])}">${esc(d.ha || '')}</textarea></label>
        <label class="field"><span>What it means</span><input type="text" id="mEn" placeholder="e.g. ${esc(S2L().example[1])}" value="${esc(d.en || '')}"></label>
        <label class="field"><span>Where did you hear it?</span><select id="mSrc">${MINE_SRC.map(([k, l]) => `<option value="${k}" ${(d.src || 'friend') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Which one? (optional)</span><input type="text" id="mFrom" placeholder="${esc(S2L().fromEg)}" value="${esc(d.from || '')}"></label>
        <label class="field"><span>Note (optional)</span><input type="text" id="mNote" placeholder="e.g. said when someone apologises" value="${esc(d.note || '')}"></label>
        <label class="switch small"><span>✓ ${esc(cap1(speakerName()))} confirmed it’s right</span><input type="checkbox" id="mOk" ${d.ok ? 'checked' : ''}></label>
        <button class="btn primary" id="mSave" type="button">${m ? 'Save changes' : 'Keep it'}</button>
        ${m ? `<button class="btn ghost small" id="mDel" type="button" style="color:var(--warn)">Delete this sentence</button>` : ''}
      </div>`;
    const inRoutine = st2.routine && !st2.routine.logged;
    const ret = st2.ret; // came from a story page: go back to the same page
    $('#s2Back').onclick = () => { if (ret) { st2 = ret; render(); } else if (inRoutine) { st2.screen = 'routine'; render(); } else openStage2(st2.back || 'home'); };
    $('#mSave').onclick = () => {
      const ha = $('#mHa').value.trim().replace(/\s+/g, ' '), en = $('#mEn').value.trim();
      if (!ha || !en) { toast('Add both the ' + LANGS[S.lang].name + ' and what it means.'); return; }
      const dup = (S.mine || []).find((x) => x !== m && x.lang === S.lang && friendKey(x.ha) === friendKey(ha));
      if (dup && !confirm(`You already have “${dup.ha}”. Keep this one too?`)) return;
      const rec = { ha, en, src: $('#mSrc').value, from: $('#mFrom').value.trim(), note: $('#mNote').value.trim(), ok: $('#mOk').checked };
      S.mine = S.mine || [];
      if (m) Object.assign(m, rec);
      else { S.mine.push({ id: 'my-' + Date.now().toString(36), lang: S.lang, at: dayKey(), ...rec }); if (inRoutine) st2.routine.mined++; }
      save(); toast(m ? 'Saved.' : 'Kept. It will come up in your next session.');
      if (ret) { st2 = ret; render(); } else if (inRoutine) { st2.screen = 'routine'; render(); } else openStage2(m ? 'mine' : (st2.back || 'mine'));
    };
    const del = $('#mDel');
    if (del) del.onclick = () => {
      if (!confirm(`Delete “${m.ha}” and its review history? This can't be undone.`)) return;
      S.mine = S.mine.filter((x) => x !== m); delete S.deck[deckKey(m.id)]; save(); openStage2('mine');
    };
    $('#mHa').focus();
  }
  function viewListen() {
    const log = myListen().slice(-8).reverse(), SRC = LISTEN_SRC();
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Stage 2</button>
      <h1>Listening routine</h1>
      <div class="small muted">About 15 minutes. You open the clip on the broadcaster’s own site; Magana walks you through the five steps and keeps the log. ${saverActive() ? '<b>You seem to be on mobile data or offline — video uses a lot of data, so Wi-Fi is better.</b>' : ''}</div>
      <div class="prompt-label" style="margin-top:14px">Where are you listening today?</div>
      ${SRC.map((s) => `<button class="card src-pick" type="button" data-src="${s.id}"><b>${esc(s.name)}</b><div class="small muted">${esc(s.tip)}</div></button>`).join('')}
      ${log.length ? `<div class="card"><div class="prompt-label">Your last sessions</div><ul class="voices">${log.map((l) => `<li><span class="small" style="flex:1"><b>${esc(l.title || (SRC.find((s) => s.id === l.src) || {}).name || '')}</b><br><span class="muted">${esc(l.at)} · ${l.min} min · understood: ${l.gist != null ? GIST[l.gist].toLowerCase() : '—'} · kept ${l.mined}</span></span></li>`).join('')}</ul></div>` : ''}`;
    $('#s2Back').onclick = () => openStage2('home');
    $$('[data-src]').forEach((b) => b.onclick = () => {
      const src = SRC.find((s) => s.id === b.dataset.src);
      st2.routine = { src: src.id, step: 0, t0: Date.now(), stepT0: Date.now(), gist: null, title: '', mined: 0 };
      st2.screen = 'routine'; render(); scrollTo(0, 0);
    });
  }
  let routineTick = null;
  function viewRoutine() {
    const ROUTINE = routineSteps(), R = st2.routine, step = ROUTINE[R.step], src = LISTEN_SRC().find((s) => s.id === R.src);
    view().innerHTML = `<div class="runner">
      <div class="runner-head"><button class="x" id="rtX" type="button" aria-label="Stop">✕</button>
        <div class="bar"><i style="width:${Math.round((R.step / ROUTINE.length) * 100)}%"></i></div>
        <span class="count-label" id="rtClock">0:00</span></div>
      <div class="tile mint"><div class="label">${esc(src.name)} · about ${step.mins} min</div>
        <h2 style="margin:8px 0 6px">${esc(step.title)}</h2>
        <div class="teach" style="font-size:18px">${esc(step.text)}</div>
        ${src.url ? `<a class="btn small" href="${esc(src.url)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:12px;text-decoration:none">Open ${esc(src.name)} ↗</a>` : ''}</div>
      ${R.step === 0 ? `<label class="field"><span>What are you listening to? (optional)</span><input type="text" id="rtTitle" placeholder="${esc(S2L().titleEg)}" value="${esc(R.title)}"></label>` : ''}
      ${R.step === 1 ? `<div class="card"><div class="prompt-label">After two listens without the text, how much did you understand?</div>
        <div class="mx-chips">${GIST.map((g, i) => `<button class="chip ${R.gist === i ? 'on' : ''}" type="button" data-gist="${i}">${g}</button>`).join('')}</div>
        <div class="small muted" style="margin-top:6px">Be honest — this is how you’ll see your ear improving.</div></div>` : ''}
      ${step.id === 'mine' ? `<div class="card"><div><b>${R.mined}</b> kept from this clip.</div><button class="btn small primary" id="rtAdd" type="button" style="margin-top:10px">+ Add a sentence</button></div>` : ''}
      <button class="cta" id="rtNext" type="button">${R.step === ROUTINE.length - 1 ? 'Finish' : 'Next step'} <span>→</span></button>
    </div>`;
    const clock = () => { const el = $('#rtClock'); if (!el || !st2 || st2.screen !== 'routine') { clearInterval(routineTick); return; } const s = Math.floor((Date.now() - R.stepT0) / 1000); el.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; };
    clearInterval(routineTick); routineTick = setInterval(clock, 1000); clock();
    $('#rtX').onclick = () => { if (R.step > 0 && confirm('Stop here? What you did so far is logged.')) { finishRoutine(false); openStage2('listen'); } else if (R.step === 0) openStage2('listen'); };
    const t = $('#rtTitle'); if (t) t.oninput = (e) => { R.title = e.target.value; };
    $$('[data-gist]').forEach((b) => b.onclick = () => { R.gist = +b.dataset.gist; render(); });
    const add = $('#rtAdd'); if (add) add.onclick = () => { st2.screen = 'add'; st2.edit = null; st2.prefill = { src: R.src === 'other' ? 'other' : 'news', from: R.title || src.name }; render(); scrollTo(0, 0); };
    $('#rtNext').onclick = () => {
      if (R.step === 1 && R.gist == null) { toast('First: how much did you understand after two listens?'); return; }
      if (R.step < ROUTINE.length - 1) { R.step++; R.stepT0 = Date.now(); render(); scrollTo(0, 0); return; }
      finishRoutine(true);
    };
  }
  function finishRoutine(completed) {
    const R = st2.routine; if (!R || R.logged) return;
    R.logged = true; clearInterval(routineTick);
    const min = Math.max(1, Math.round((Date.now() - R.t0) / 60000));
    S.listenLog = S.listenLog || [];
    S.listenLog.push({ at: dayKey(), lang: S.lang, src: R.src, title: R.title, min, gist: R.gist, mined: R.mined, steps: completed ? routineSteps().length : R.step });
    logDay(S.lang, { min, n: R.mined, mode: 'listen' });
    R.min = min;
    if (completed) { st2.screen = 'done'; render(); scrollTo(0, 0); }
  }
  function viewRoutineDone() {
    const R = st2.routine, wk = listenWeek();
    view().innerHTML = `<div class="tile lime"><div class="label">Listening done</div><h1 style="font-size:64px;margin:10px 0 6px">${esc(L('bravo'))}</h1>
        <div>${R.min} min · understood after two listens: <b>${R.gist != null ? GIST[R.gist].toLowerCase() : '—'}</b> · kept <b>${R.mined}</b> sentence${R.mined === 1 ? '' : 's'}.</div>
        <div class="small" style="margin-top:6px">${wk} session${wk === 1 ? '' : 's'} this week. Practice day counted.</div>${dotsHtml()}</div>
      <button class="cta" id="rtDone" type="button">Back to Stage 2 <span>→</span></button>`;
    $('#rtDone').onclick = () => openStage2('home');
  }

  // ---------- STAGE 2 · READING LADDER ----------
  // Rungs 1–2 are inside the app (open-licensed picture stories, Hausa with the English beside it, offline).
  // Rung 3 is the FSI book already in the app. The rest are outside the app; Magana keeps the log.
  const FSI_PDF = 'books/fsi-hausa-student-text.pdf', FSI_OFFSET = 20; // printed page + 20 = page in the PDF file
  const FSI_UNITS = [[11, 'Not going', 113], [12, 'Finding someone', 122], [13, 'Going after something', 133], [14, 'You know?', 142],
    [15, 'Going away to study', 154], [16, 'Medicine: expecting', 165], [17, 'Malingering?', 178], [18, 'Trying to collect', 186],
    [19, 'Tree-cutting', 196], [20, 'Let’s go somewhere', 206], [21, 'Let’s go to the game', 213], [22, 'What colour do you want?', 220],
    [23, 'Bikes for tikes', 236], [24, 'Get it for me', 251], [25, 'Around home', 265], [26, 'Chitchat', 275], [27, 'Save your money', 286],
    [28, 'Foot in mouth', 294], [29, 'Orders around home', 301], [30, 'Asking around', 309],
    ['A1', 'Conversation: at the office in the morning', 322], ['A2', 'Conversation: at the office', 324], ['A3', 'Conversation: about town', 328],
    ['A4', 'Conversation: at the market', 332], ['A5', 'Conversation: inspecting a school', 336], ['A7', 'Conversation: a call on an emir', 344]];
  const LADDER_HA = [
    { id: 'r1', title: 'Picture stories · level 1', kind: 'stories', items: ['0087', '0327', '0002'], need: 3,
      how: 'Three tiny picture books, inside the app — they work offline. Read each page out loud first; only then peek at the English. Read every story twice: once to understand, once for speed.' },
    { id: 'r2', title: 'Picture stories · levels 2–3', kind: 'stories', items: ['0234', '0001', '0110'], need: 3,
      how: 'Longer stories: a football match, a very tall man, and Wangari Maathai who planted millions of trees. Same method. Keep any sentence you’d like to say yourself.' },
    { id: 'r3', title: 'FSI dialogues · Units 11–30', kind: 'fsi', need: 10,
      how: 'The FSI book (already in the app) has short dialogues for Units 11–30 — they have no surviving audio, so they become reading. Read the “Basic Sentences” with the English covered, then check. The book writes tone marks (à, â) and long vowels (ā) that normal Hausa spelling leaves out — and it is 1960s Kano Hausa, so a few words are old-fashioned. Ask a friend to read the best lines and keep them.' },
    { id: 'r4', title: 'More children’s books', kind: 'log', need: 10, unit: 'book',
      links: [['African Storybook', 'https://www.africanstorybook.org/', 'Choose the language Hausa, then level 1–3.'], ['StoryWeaver', 'https://storyweaver.org.in/en/stories?language=Hausa', 'Free picture books in Hausa.']],
      how: 'Ten more picture books from the free libraries. Read out loud; keep a sentence from each.' },
    { id: 'r5', title: 'Short news', kind: 'log', need: 20, unit: 'article',
      links: [['BBC News Hausa', 'https://www.bbc.com/hausa', ''], ['DW Hausa', 'https://www.dw.com/ha/', '']],
      how: 'One short article a day: the headline and the first paragraph. Guess first, then check unknown words. News Hausa repeats the same words a lot — after twenty articles you’ll recognise most of them.' },
    { id: 'r6', title: 'Shaihu Umar', kind: 'log', need: 15, unit: 'reading session',
      how: 'A short historical novel by Abubakar Tafawa Balewa. An English translation exists, so read a page in Hausa first, then the same page in English. Buy it in a bookshop or the market, or borrow it from a library.' },
    { id: 'r7', title: 'Magana Jari Ce', kind: 'log', need: 0, unit: 'reading session',
      how: 'The classic of Hausa literature, by Abubakar Imam — this app’s name comes from it. Read a story, then retell it out loud to a friend. This is the top of the ladder: there is no finish line here.' },
  ];
  // French: three rungs of picture stories inside the app, each page read aloud by a native speaker (Global Storybooks).
  const LADDER_FR = [
    { id: 'r1', title: 'Picture stories · level 1', kind: 'stories', items: ['0002', '0008', '0009', '0067', '0129', '0302'], need: 6,
      how: 'Six tiny picture books inside the app, each page read aloud by a French speaker (Monique Bournot-Trites). Read each page out loud first, then play the recording and copy her, then peek at the English. Read every story twice: once to understand, once for speed.' },
    { id: 'r2', title: 'Picture stories · levels 2–3', kind: 'stories', items: ['0004', '0234', '0296', '0001', '0158'], need: 5,
      how: 'Longer stories: a goat, a dog and a cow; a girl who plays football; a banana seller; a very tall man; Hen and Eagle. Same method — and keep any sentence you’d like to say yourself.' },
    { id: 'r3', title: 'Picture stories · levels 3–4', kind: 'stories', items: ['0006', '0141', '0291'], need: 3,
      how: 'Real stories with a plot: Anansi the spider, a hen and a centipede, and a wedding. You will meet tenses the lessons haven’t taught yet (il était, elle a dit) — guess from the story, then check the English.' },
    { id: 'r4', title: 'More picture books', kind: 'log', need: 10, unit: 'book',
      links: [['Storybooks Nigeria · French', 'https://global-asp.github.io/storybooks-nigeria/stories/fr/', '40 stories with a recording of every page — the same library as the stories above.'],
        ['African Storybook', 'https://www.africanstorybook.org/', 'Choose the language French, then level 1–4.'], ['StoryWeaver', 'https://storyweaver.org.in/en/stories?language=French', 'Free picture books in French.']],
      how: 'Ten more picture books from the free libraries. Read out loud; keep a sentence from each.' },
    { id: 'r5', title: 'Easy news', kind: 'log', need: 20, unit: 'article',
      links: [['1jour1actu', 'https://www.1jour1actu.com/', 'News for children: short, clear, with pictures.'], ['RFI · Journal en français facile', 'https://francaisfacile.rfi.fr/', 'Read the transcript of today’s news.']],
      how: 'One short article a day: the headline and the first paragraph. Guess first, then check unknown words. News repeats the same words a lot — after twenty articles you’ll recognise most of them.' },
    { id: 'r6', title: 'Le Petit Prince', kind: 'log', need: 15, unit: 'reading session',
      how: 'Antoine de Saint-Exupéry’s short book, written in simple French and read by learners everywhere. Read a chapter in French first, then the same chapter in English. Buy it, borrow it from the Alliance Française library in Abuja, or find it in a bookshop.' },
    { id: 'r7', title: 'West African novels', kind: 'log', need: 0, unit: 'reading session',
      how: 'The top of the ladder, with no finish line: novels from French-speaking West Africa. Start with L’Enfant noir by Camara Laye (Guinea), a childhood told in clear French; then Une si longue lettre by Mariama Bâ (Senegal). Read a few pages, then tell a friend what happened.' },
  ];
  const LADDER = () => (S.lang === 'fr' ? LADDER_FR : LADDER_HA);
  const READ = () => { S.read = S.read || { done: {}, log: [] }; return S.read; };
  const storyById = (id) => ((window.STORIES || {})[S.lang] || []).find((s) => s.id === id);
  // Hausa keys stay as they were ('st:0087'); other languages are prefixed ('fr:st:0002'), since story numbers repeat.
  const stKey = (id) => (S.lang === 'ha' ? '' : S.lang + ':') + 'st:' + id;
  const readLog = () => READ().log.filter(mineLang);
  function rungCount(r) {
    const R = READ();
    if (r.kind === 'stories') return r.items.filter((id) => R.done[stKey(id)]).length;
    if (r.kind === 'fsi') return Object.keys(R.done).filter((k) => k.startsWith('fsi:')).length;
    return readLog().filter((l) => l.rung === r.id).length;
  }
  const ladderNow = () => LADDER().find((r) => !r.need || rungCount(r) < r.need);
  function logReading(rung, title, min) {
    READ().log.push({ at: dayKey(), lang: S.lang, rung, title: title || '', min: min || 0 });
    logDay(S.lang, { min: min || 10, n: 0, mode: 'read' });
  }
  function viewLadder() {
    const now = ladderNow();
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Stage 2</button>
      <h1>Reading ladder</h1>
      <div class="small muted">Read out loud — it trains your mouth and your eyes at once. Climb at your own pace; you can always look ahead. Every reading counts as a practice day.</div>
      ${LADDER().map((r, i) => {
        const n = rungCount(r), done = r.need && n >= r.need, here = r === now;
        return `<button class="card src-pick rung ${here ? 'here' : ''}" type="button" data-rung="${r.id}">
          <div class="row spread"><b>${i + 1} · ${esc(r.title)}</b><span class="small">${done ? '✓' : here ? 'you are here' : ''}</span></div>
          ${r.need ? `<div class="progress"><i style="width:${Math.min(100, Math.round((n / r.need) * 100))}%"></i></div><div class="small muted">${n} of ${r.need}</div>` : `<div class="small muted">${n} reading session${n === 1 ? '' : 's'} so far</div>`}</button>`;
      }).join('')}
      <div class="small muted" style="margin:12px 4px">${S.lang === 'fr'
        ? 'Stories in rungs 1–3: Storybooks Nigeria / African Storybook, CC BY or CC BY-NC (shown on each story), translated into French by volunteers and read aloud by Monique Bournot-Trites.'
        : 'Stories in rungs 1–2: Storybooks Nigeria / African Storybook, CC BY 3.0, translated into Hausa by volunteers.'}</div>`;
    $('#s2Back').onclick = () => openStage2('home');
    $$('[data-rung]').forEach((b) => b.onclick = () => openStage2('rung', { rung: b.dataset.rung }));
  }
  function viewRung() {
    const r = LADDER().find((x) => x.id === st2.rung), R = READ(), n = rungCount(r);
    let body = '';
    if (r.kind === 'stories') {
      body = r.items.map((id) => { const s = storyById(id); if (!s) return '';
        return `<button class="card src-pick" type="button" data-story="${id}"><div class="row spread"><b>${esc(s.title)}</b><span>${R.done[stKey(id)] ? '✓ read' : ''}</span></div>
          <div class="small muted">${esc(s.titleEn)} · level ${s.level} · ${s.pages.length} pages</div></button>`; }).join('');
    } else if (r.kind === 'fsi') {
      body = `<div class="card"><div class="small">The book is in the app: <a href="${FSI_PDF}" target="_blank" rel="noopener">open the FSI Hausa book ↗</a> (9.6 MB — download it once on Wi-Fi). Page numbers below are the ones printed in the book; your PDF viewer’s page counter is 20 higher.</div></div>
        <ul class="voices">${FSI_UNITS.map(([u, t, p]) => { const k = 'fsi:' + u, on = !!R.done[k];
          return `<li><label class="row" style="gap:10px;flex:1"><input type="checkbox" data-fsi="${u}" ${on ? 'checked' : ''}><span class="small"><b>${typeof u === 'number' ? 'Unit ' + u : 'Appendix'}</b> · ${esc(t)}<br><span class="muted">book page ${p} · PDF page ${p + FSI_OFFSET}</span></span></label>
            <a class="btn small ghost" href="${FSI_PDF}#page=${p + FSI_OFFSET}" target="_blank" rel="noopener">Open</a></li>`; }).join('')}</ul>`;
    } else {
      const mine = readLog().filter((l) => l.rung === r.id).slice(-8).reverse();
      body = `${(r.links || []).map(([name, url, tip]) => `<a class="card src-pick" href="${esc(url)}" target="_blank" rel="noopener" style="text-decoration:none"><b>${esc(name)} ↗</b>${tip ? `<div class="small muted">${esc(tip)}</div>` : ''}</a>`).join('')}
        <div class="card stack"><label class="field" style="margin:0"><span>What did you read? (optional)</span><input type="text" id="rdTitle" placeholder="${r.id === 'r5' ? 'e.g. the headline' : 'e.g. the title'}"></label>
          <button class="btn primary" id="rdLog" type="button">✓ I read one ${esc(r.unit)}</button></div>
        ${mine.length ? `<div class="card"><div class="prompt-label">Logged</div><ul class="voices">${mine.map((l) => `<li><span class="small" style="flex:1">${esc(l.title || r.unit)} <span class="muted">· ${esc(l.at)}</span></span></li>`).join('')}</ul></div>` : ''}`;
    }
    view().innerHTML = `
      <button class="btn small ghost" id="s2Back" type="button">← Reading ladder</button>
      <h1>${esc(r.title)}</h1>
      <div class="small">${esc(r.how)}</div>
      ${r.need ? `<div class="progress" style="margin-top:12px"><i style="width:${Math.min(100, Math.round((n / r.need) * 100))}%"></i></div><div class="small muted">${n} of ${r.need}${n >= r.need ? ' — rung done ✓, on to the next one' : ''}</div>` : ''}
      <button class="btn small" id="rdKeep" type="button" style="margin:10px 0">+ Keep a sentence you read</button>
      ${body}`;
    $('#s2Back').onclick = () => openStage2('ladder');
    $('#rdKeep').onclick = () => openStage2('add', { ret: { ...st2 }, prefill: { src: 'book', from: r.title } });
    $$('[data-story]').forEach((b) => b.onclick = () => openStage2('story', { story: b.dataset.story, rung: r.id, page: -1, t0: Date.now() }));
    $$('[data-fsi]').forEach((b) => b.onchange = () => {
      const k = 'fsi:' + b.dataset.fsi;
      if (b.checked) { R.done[k] = dayKey(); logReading('r3', 'FSI ' + b.dataset.fsi, 10); toast('Logged. Practice day counted.'); } else delete R.done[k];
      save(); render();
    });
    const lg = $('#rdLog');
    if (lg) lg.onclick = () => { logReading(r.id, $('#rdTitle').value.trim(), 10); save(); toast('Logged. Practice day counted.'); render(); };
  }
  // a story page's own recording (French: read by a native speaker), else a friend's, else the phone voice
  const storyAudio = (s, pg) => audioFor(pg.audio ? { audio: { src: pg.audio, credit: `read by ${s.readBy} · ${s.licence}` } } : { ha: pg.ha });
  function viewStory() {
    const s = storyById(st2.story), p = st2.page, R = READ();
    const showPics = !saverActive();
    let body;
    if (p < 0) {
      // opening a story saves its page recordings (about 100 KB each) so it can be read again offline
      const urls = s.pages.filter((x) => x.audio).map((x) => new URL(x.audio, location.href).href);
      if (urls.length && navigator.onLine && !saverActive() && 'caches' in window) {
        caches.open('magana-audio').then((c) => Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u))))).catch(() => {});
      }
      body = `<div class="tile lime"><div class="label">Level ${s.level} · ${s.pages.length} pages</div>
          <h1 style="margin:8px 0 4px">${esc(s.title)}</h1><div class="hand">${esc(s.titleEn)}</div>
          <div class="small" style="margin-top:12px">Written by ${esc(s.author)} · illustrated by ${esc(s.illustrator)} · ${esc(LANGS[S.lang].name)} translation by ${esc(s.translator)}${s.readBy ? ` · read aloud by ${esc(s.readBy)}` : ''}.<br>
          From the <a href="https://www.africanstorybook.org/" target="_blank" rel="noopener">African Storybook</a> via <a href="${esc(s.url)}" target="_blank" rel="noopener">Storybooks Nigeria</a> · ${esc(s.licence || 'CC BY 3.0')}.</div></div>
        <div class="small muted" style="margin:10px 4px">How to read: say each page out loud before you look at the English${s.readBy ? ', then play the recording and say it again, copying the reader' : ''}. The translations were made by volunteers${S.lang === 'ha' ? ', so you may meet a small spelling slip' : ''} — and the English is the original, so it doesn’t always match word for word.${showPics ? '' : ' Pictures are hidden while data saver is on.'}</div>
        <button class="cta" id="stNext" type="button">Start reading <span>→</span></button>`;
    } else {
      const pg = s.pages[p], last = p === s.pages.length - 1;
      const au = storyAudio(s, pg);
      body = `${showPics && pg.img ? `<img class="story-img" src="${esc(pg.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
        <div class="card"><div class="story-ha">${esc(pg.ha)}</div>
          ${au ? `<button class="btn small ghost" id="stPlay" type="button" style="margin-top:8px">▶ ${esc(au.credit)}</button>` : ''}
          ${st2.showEn ? `<div class="story-en">${esc(pg.en)}</div>` : `<button class="lazy hand" id="stEn" type="button" style="text-align:left;padding-left:0">show the English (read it aloud first)</button>`}
          <div class="row wrap" style="gap:12px;margin-top:6px"><button class="flag" id="stKeep" type="button" style="color:var(--ink)">+ Keep a sentence</button>
            ${pg.audio ? '' : `<button class="flag" id="stRec" type="button" style="color:var(--ink)">🎙 ${au ? 'Record again' : 'Record a friend'}</button>`}</div></div>
        <div class="row" style="gap:8px"><button class="btn ghost" id="stPrev" type="button" style="flex:1">← Back</button>
          <button class="cta" id="stNext" type="button" style="flex:2;margin-top:0">${last ? (R.done[stKey(s.id)] ? 'Finish' : 'Finish · mark as read') : 'Next page'} <span>→</span></button></div>`;
    }
    view().innerHTML = `<div class="runner"><div class="runner-head"><button class="x" id="stX" type="button" aria-label="Close the story">✕</button>
      <div class="bar"><i style="width:${Math.round(((p + 1) / s.pages.length) * 100)}%"></i></div><span class="count-label">${p < 0 ? 'cover' : `${p + 1} / ${s.pages.length}`}</span></div>${body}</div>`;
    $('#stX').onclick = () => openStage2('rung', { rung: st2.rung });
    $('#stNext').onclick = () => {
      if (p < s.pages.length - 1) { st2.page++; st2.showEn = false; render(); scrollTo(0, 0); return; }
      const first = !R.done[stKey(s.id)];
      if (first) R.done[stKey(s.id)] = dayKey();
      logReading(st2.rung, s.title, Math.max(1, Math.round((Date.now() - st2.t0) / 60000))); save();
      toast(first ? 'Story read — practice day counted. Read it once more tomorrow, faster.' : 'Read again — practice day counted.', 4000);
      openStage2('rung', { rung: st2.rung });
    };
    if (p >= 0) {
      const pg = s.pages[p];
      $('#stPrev').onclick = () => { st2.page--; st2.showEn = false; render(); scrollTo(0, 0); };
      const en = $('#stEn'); if (en) en.onclick = () => { st2.showEn = true; render(); };
      const au = storyAudio(s, pg); const pl = $('#stPlay'); if (pl) pl.onclick = () => playClip(au, pl);
      $('#stKeep').onclick = () => openStage2('add', { ret: { ...st2 }, prefill: { ha: pg.ha, en: pg.en, src: 'book', from: s.title } });
      if ($('#stRec')) $('#stRec').onclick = () => openRecorder([{ id: `st-${s.id}-${p}`, ha: pg.ha, en: pg.en, unitName: s.title }], true);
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
    const lname = LANGS[S.lang].name; const lessons = !!course();
    const friend = S.settings.friend || `a friend who speaks ${lname}`;
    const waiting = lessons ? recordList().length : 0;
    const myVoices = [...FRIEND].filter(([k]) => k.startsWith(S.lang + ':'));
    view().innerHTML = `
      <h1>Progress</h1>
      <div class="stats">
        <div class="card"><div class="stat">${knownCount(lessons ? S.lang : 'ha')}</div><div class="small muted">${lessons ? lname : 'Hausa'} sentences you can say</div></div>
        <div class="card"><div class="stat">${countDays(30)}</div><div class="small muted">practice days, last 30</div></div>
        <div class="card"><div class="stat">${bestNeverMissTwice()}</div><div class="small muted">best run (never missing twice)</div></div>
      </div>
      <div class="card"><div class="prompt-label">Last 8 weeks</div><div class="row small muted" style="gap:14px;margin-bottom:6px"><span>■ <span style="color:var(--brand)">Hausa</span></span><span>■ <span style="color:#6a5acd">French / Arabic</span></span><span>${minutes} min total</span></div>
        <div class="grid">${cells}</div></div>
      <div class="card stack"><div class="prompt-label">Weekly check-in · accountability</div>
        <div>Once a week, record yourself saying everything you can in ${lessons ? lname : 'Hausa'} — greetings, what you're doing, what you want. Send it to <b>${esc(friend)}</b> and ask them to reply in ${lessons ? lname : 'Hausa'}.</div>
        <div class="row" style="gap:14px"><button class="rec ${rec ? 'live' : ''}" id="recBtn" type="button" aria-label="Record">${rec ? '■' : '●'}</button>
          <div class="small muted">${rec ? 'Recording… tap to stop.' : recBlob ? 'Recorded. Listen, then share.' : 'Tap to record (stays on your phone).'}</div></div>
        ${recBlob ? `<audio controls src="${URL.createObjectURL(recBlob)}" style="width:100%"></audio><button class="btn primary" id="shareRec" type="button">Share to WhatsApp…</button>` : ''}
      </div>
      ${lessons ? `<div class="card stack"><div class="prompt-label">Record a friend</div>
        <div><b>${myVoices.length}</b> ${lname} line${myVoices.length === 1 ? '' : 's'} recorded by friends · <b>${waiting}</b> still without a native recording.</div>
        <div class="small muted">Sit with ${speakerName()} and hand them the phone. They read each line aloud the way they'd really say it; you keep the good takes. Their voice then plays in your lessons, offline too${S.lang === 'ha' ? '' : ' (and replaces the phone voice)'}. If a line isn't natural ${lname}, they tap ⚑ and tell you what they'd say. Recordings stay on this phone — back them up in Settings.</div>
        <label class="field"><span>Who is recording?</span><input type="text" id="recBy" placeholder="Their name" value="${esc(S.settings.recBy || S.settings.friend)}"></label>
        <button class="btn primary" id="recSession" type="button">🎙 Start a recording session</button>
        ${myVoices.length ? `<details><summary class="small">Your friends' recordings (${myVoices.length})</summary><ul class="voices">${myVoices.map(([k, v]) => `<li><button class="btn small ghost" type="button" data-vplay="${esc(k)}">▶</button> <b>${esc(v.ha)}</b> <span class="small muted">· ${esc(v.by || 'friend')}</span> <button class="btn small ghost" type="button" data-vdel="${esc(k)}" aria-label="Delete">✕</button></li>`).join('')}</ul></details>` : ''}
      </div>` : ''}
      <div class="card"><div class="prompt-label">Flagged for a native speaker (${flags.length})</div>
        ${flags.length ? `<div class="small muted">Show these to a speaker of the language and ask if they sound natural.</div><ul>${flags.map(([, f]) => `<li><b>${esc(f.ha)}</b> — ${esc(f.en)}${f.fix ? `<br><span class="small">A speaker would say: <b>${esc(f.fix)}</b></span>` : ''}</li>`).join('')}</ul>` : '<div class="small muted">Nothing flagged yet.</div>'}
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
      try { await navigator.share({ files: [file], text: `My ${course() ? LANGS[S.lang].name : 'Hausa'} check-in this week. ${course() ? L('correctMe') : LW.ha.correctMe}` }); } catch (e) { /* cancelled */ }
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
        <label class="field"><span>Talking about <i>you</i> in the Matrix (Hausa kana / kina; French allé / allée)</span><select id="me">
          <option value="" ${!s.me ? 'selected' : ''}>Ask me when I start</option>
          <option value="m" ${s.me === 'm' ? 'selected' : ''}>As a man — kana, ka… · je suis allé</option>
          <option value="f" ${s.me === 'f' ? 'selected' : ''}>As a woman — kina, kin… · je suis allée</option></select></label>
      </div>
      <div class="card">
        <label class="field"><span>Thinking pause before the answer: <b id="pv">${s.pause}s</b></span><input type="range" id="pause" min="3" max="15" value="${s.pause}" style="width:100%"></label>
        <label class="field"><span>Voice speed: <b id="rv">${s.rate}</b></span><input type="range" id="rate" min="0.6" max="1.3" step="0.05" value="${s.rate}" style="width:100%"></label>
        <div class="switch"><span>🎧 Hands-free mode</span><input type="checkbox" id="hf2" ${s.handsFree ? 'checked' : ''}></div>
        <div class="switch"><span>🗣 French: the phone’s voice reads lines that have no native recording${pickVoice('fr') ? '' : ' (no French voice found on this phone)'}</span><input type="checkbox" id="pvoice" ${s.phoneVoice !== false ? 'checked' : ''}></div>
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
    $('#me').onchange = (e) => { s.me = e.target.value; save(); };
    $('#pause').oninput = (e) => { s.pause = +e.target.value; $('#pv').textContent = s.pause + 's'; save(); };
    $('#rate').oninput = (e) => { s.rate = +e.target.value; $('#rv').textContent = s.rate; save(); };
    $('#hf2').onchange = (e) => { s.handsFree = e.target.checked; save(); };
    $('#pvoice').onchange = (e) => { s.phoneVoice = e.target.checked; save(); };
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
      if (!runner && !player && !recorder && !mx && !st2) location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  render();
  // friends' recordings come from IndexedDB: show them as soon as they're loaded (never interrupt a lesson)
  loadFriend().then(() => { if (FRIEND.size && !runner && !player && !recorder && !mx && !st2) render(); });
})();
