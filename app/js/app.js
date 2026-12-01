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
  const sayItems = (lang = S.lang) => flat(lang).filter((s) => s.t === 'say');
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
  async function playClip(a) {
    if (!a) return false;
    const c = typeof a === 'string' ? { src: a } : a;
    if (saverActive() && 'caches' in window) {
      const hit = await caches.match(new URL(c.src, location.href).href).catch(() => null);
      if (!hit) { toast('This audio is not downloaded yet. Download the unit on Wi-Fi (Learn tab).'); return false; }
    }
    return new Promise((res) => {
      const el = audioEl;
      const cleanup = () => { el.removeEventListener('timeupdate', onTime); el.removeEventListener('ended', onEnd); el.removeEventListener('error', onErr); };
      const onEnd = () => { cleanup(); res(true); };
      const onErr = () => { cleanup(); res(false); };
      const onTime = () => { if (c.end != null && el.currentTime >= c.end) { el.pause(); onEnd(); } };
      el.addEventListener('timeupdate', onTime); el.addEventListener('ended', onEnd); el.addEventListener('error', onErr);
      el.addEventListener('loadedmetadata', () => { if (c.start) el.currentTime = c.start; el.play().catch(onErr); }, { once: true });
      el.src = c.src; el.load();
    });
  }
  function stopAll() { try { speechSynthesis.cancel(); } catch (e) {} audioEl.pause(); }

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
      closePlayer(); S.lang = b.dataset.lang; save(); render();
    }));
  }
  function renderTabs() { $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); }
  $$('#tabs button').forEach((b) => b.addEventListener('click', () => {
    if (runner) { if (!confirm('Leave the session? Progress so far is saved.')) return; endRunner(false); }
    closePlayer(); tab = b.dataset.tab; render(); scrollTo(0, 0);
  }));

  function render() {
    renderLangs(); renderTabs(); renderNetChip();
    if (runner) return renderRunner();
    ({ today: viewToday, learn: viewLearn, media: viewMedia, progress: viewProgress, settings: viewSettings }[tab])();
  }

  // ---------- TODAY ----------
  function dotsHtml() {
    const t = dayKey();
    return `<div class="dots" aria-label="Last 7 days">${last7().map((k) => `<span class="dot ${didDay(k) ? 'on' : ''} ${k === t ? 'today' : ''}" title="${k}"></span>`).join('')}</div>`;
  }
  function statusCard() {
    const st = consistency();
    return `<div class="card status ${st.kind}"><h2>${esc(st.title)}</h2><div class="muted">${esc(st.msg)}</div>${dotsHtml()}
      ${S.settings.cue ? `<div class="small muted" style="margin-top:8px">Your plan: <b>${esc(S.settings.cue)}</b></div>` : `<div class="small" style="margin-top:8px"><a href="#" data-go="settings">Set your "after I ___, I study" plan →</a></div>`}</div>`;
  }
  function viewToday() {
    if (S.lang === 'fr') return viewTodayFrench();
    if (S.lang === 'ar') return viewTodayArabic();
    const c = course(); const all = flat(); const pos = S.pos.ha || 0;
    const due = dueReviews().length; const finished = pos >= all.length;
    const cur = all[Math.min(pos, all.length - 1)]; const unit = c.units[cur.ui];
    const m = todaysMission();
    view().innerHTML = `
      ${statusCard()}
      <div class="card stack">
        <div class="row spread"><div><div class="prompt-label">Up next</div><h2>${finished ? 'Course complete (for now)' : esc(unit.title)}</h2></div></div>
        <div class="muted small">${due} sentence${due === 1 ? '' : 's'} due for review · you can say ${knownCount()} sentences</div>
        <button class="btn primary big" data-act="full" type="button">▶ Start today's session <span class="small" style="font-weight:500">~15 min</span></button>
        <button class="btn ghost big" data-act="lazy" type="button">Lazy day: 5 minutes</button>
        <label class="switch small"><span>🎧 Hands-free (for traffic / walking)</span><input type="checkbox" id="hf" ${S.settings.handsFree ? 'checked' : ''}></label>
      </div>
      ${m ? `<div class="card mission"><div class="prompt-label">Today's mission — use it on a real person</div>
        <div class="ha">${esc(m.ha)}</div><div>${esc(m.text)}</div>
        <div class="row" style="margin-top:10px"><button class="btn small ${m.done ? 'primary' : ''}" data-act="mission" type="button">${m.done ? '✓ Done — nice!' : 'I did it'}</button></div></div>`
        : `<div class="card mission"><div class="prompt-label">Today's mission</div><div>Finish your first session to unlock a real-life mission: a phrase to use on a real person today.</div></div>`}
      <div class="card"><div class="prompt-label">Reward</div><div>After your session, pick something from <a href="#" data-go="media">Culture</a> — music, a Kannywood scene, BBC Hausa. Keep a favourite thing just for after practice.</div></div>`;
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
    while (p < all.length && newSay > 0) { const st = all[p]; items.push({ ...st, review: false, flat: p }); if (st.t === 'say') newSay--; p++; }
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
      <div class="card status done stack"><h1>Session done ✓</h1>
        <div>${min} min · ${r.n} sentence${r.n === 1 ? '' : 's'} practised · you can now say <b>${knownCount()}</b> sentences.</div>
        ${dotsHtml()}</div>
      ${m ? `<div class="card mission"><div class="prompt-label">Now use it</div><div class="ha">${esc(m.ha)}</div><div>${esc(m.text)}</div></div>` : ''}
      <div class="card"><div class="prompt-label">Your reward</div><div>${rewardPick()}</div></div>
      <button class="btn big" type="button" id="backHome">Back to Today</button>`;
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
    const pct = Math.round((r.i / r.items.length) * 100);
    const hf = S.settings.handsFree;
    const head = `<div class="row spread"><button class="btn small ghost" id="quit" type="button">✕ Stop</button>
      <span class="small muted">${r.i + 1} / ${r.items.length}${r.mode === 'lazy' ? ' · lazy day' : ''}${hf ? ' · 🎧' : ''}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>`;
    let body = '';
    if (it.t === 'teach') {
      body = `<div class="card"><div class="prompt-label">Idea</div><div class="teach">${esc(it.text)}</div></div>
        <button class="btn primary big" id="next" type="button">Continue</button>
        <button class="btn ghost" id="replay" type="button">🔊 Read it to me</button>`;
    } else if (r.phase === 'prompt') {
      body = `<div class="card"><div class="prompt-label">How would you say…${it.review ? '<span class="review-tag">review</span>' : ''}</div>
        <div class="prompt">${esc(it.en)}</div>
        <div class="count"><i id="countbar"></i></div>
        <div class="small muted">Say it out loud before you look. Wrong is fine — thinking is the point.</div></div>
        <button class="btn primary big" id="reveal" type="button">Show answer</button>`;
    } else {
      const flagged = !!S.flags[deckKey(it.id)];
      body = `<div class="card"><div class="prompt-label">${esc(it.en)}</div>
        <div class="answer">${esc(it.ha)}</div>
        ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
        <div class="row spread" style="margin-top:10px">
          ${it.audio ? `<button class="btn small" id="play" type="button">🔊 Native speaker</button>` : `<span class="small muted">No recording for this one yet</span>`}
          <button class="flag ${flagged ? 'on' : ''}" id="flag" type="button">⚑ ${flagged ? 'Flagged to check' : 'Flag for a Hausa speaker'}</button>
        </div></div>
        ${hf ? `<div class="small muted">Hands-free: moving on automatically…</div>` : `<div class="grade">
          <button class="btn g-miss" data-g="miss" type="button">Missed</button>
          <button class="btn g-ok" data-g="ok" type="button">Almost</button>
          <button class="btn g-good" data-g="good" type="button">Got it</button></div>`}`;
    }
    view().innerHTML = `<div class="runner">${head}${body}</div>`;
    $('#quit').onclick = () => { const r2 = endRunner(false); render(); if (r2 && r2.n >= 3) toast('Saved. That still counts as a practice day.'); };
    const token = r.token;
    const alive = () => runner && runner.token === token;

    if (it.t === 'teach') {
      $('#next').onclick = () => { stopAll(); advanceRunner(); };
      $('#replay').onclick = () => speak(it.text);
      if (hf) (async () => { await speak(it.text); await sleep(700); if (alive()) advanceRunner(); })();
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
      const play = $('#play'); if (play) play.onclick = () => playClip(it.audio);
      $('#flag').onclick = (e) => {
        const k = deckKey(it.id); const b = e.currentTarget;
        if (S.flags[k]) delete S.flags[k]; else S.flags[k] = { en: it.en, ha: it.ha, at: dayKey() };
        save(); const on = !!S.flags[k];
        b.classList.toggle('on', on); b.textContent = '⚑ ' + (on ? 'Flagged to check' : 'Flag for a Hausa speaker');
      };
      (async () => {
        if (it.audio) await playClip(it.audio); else await sleep(400);
        if (hf) { await sleep(it.audio ? 1200 : 3500); if (alive()) grade('ok'); }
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
      return `<div class="card"><div class="unit"><div class="num">${ui}</div><div style="flex:1">
        <h3>${esc(u.title)}</h3><div class="small muted">${esc(u.goal)}</div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <div class="row wrap small" style="margin-top:8px;gap:6px">
          <span class="muted">${u.steps.filter((s) => s.t === 'say').length} sentences · ${pct}%</span>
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
      <div class="card"><div class="prompt-label">${esc(LEVELS[lvl])}${g.cefr ? ' · ' + esc(g.cefr) : ''}</div>
        ${g.can ? `<div><b>You can:</b> ${esc(g.can)}</div>` : ''}
        ${g.how ? `<div class="small" style="margin-top:6px"><b>How to use media now:</b> ${esc(g.how)}</div>` : ''}</div>
      <div class="levels">${['all', ...types].map((t) => `<button type="button" data-t="${t}" class="${ui.type === t ? 'on' : ''}">${t === 'all' ? 'All' : TYPE_LABEL[t] || t}</button>`).join('')}</div>
      ${saver ? `<div class="warnbox">Data saver is on: links that stream video or audio are marked. Save them for Wi-Fi.</div>` : ''}
      ${shown.map((m) => `<div class="card media-item">
        <div><span class="pill">${esc(TYPE_LABEL[m.type] || m.type)}</span><span class="pill ${m.cost === 'paid' ? 'paid' : 'free'}">${m.cost === 'paid' ? 'Paid' : m.cost === 'mixed' ? 'Part free' : 'Free'}</span>${m.data ? '<span class="pill data">Uses data</span>' : ''}</div>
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
      <div class="card"><div class="prompt-label">Flagged for a native speaker (${flags.length})</div>
        ${flags.length ? `<div class="small muted">Show these to a Hausa speaker and ask if they sound natural.</div><ul>${flags.map(([, f]) => `<li><b>${esc(f.ha)}</b> — ${esc(f.en)}</li>`).join('')}</ul>` : '<div class="small muted">Nothing flagged yet.</div>'}
      </div>`;
    $('#recBtn').onclick = toggleRec;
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
        <label class="btn small ghost" style="display:inline-block">⬆ Restore<input type="file" id="imp" accept="application/json" hidden></label>
        <button class="btn small ghost" id="reset" type="button" style="color:var(--warn)">Reset everything</button></div>
      </div>
      <div class="card small"><div class="prompt-label">About the audio</div>
        English prompts use your phone's built-in voice (works offline). Native Hausa audio comes from the FSI Hausa Basic Course (1963) and Peace Corps Hausa lessons, both US-government recordings that are free to use. Greeting clips were matched to sentences automatically — if one sounds wrong, flag it with ⚑.</div>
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
    $('#imp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const data = JSON.parse(await f.text()); if (data.v !== 1) throw new Error('bad'); localStorage.setItem(KEY, JSON.stringify(data)); S = load(); toast('Backup restored.'); render(); }
      catch (err) { toast('That file is not a Magana backup.'); }
    };
    $('#reset').onclick = () => { if (confirm('Delete all progress on this phone? This cannot be undone. (Back up first!)')) { localStorage.removeItem(KEY); S = load(); render(); } };
  }

  // ---------- boot ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  render();
})();
