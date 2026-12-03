#!/usr/bin/env node
/* Finds and downloads native recordings for the French lessons, and writes app/js/data/french-audio.js.
   1. Tatoeba (tatoeba.org): sentences recorded by native speakers. Only recordings that carry a licence are used
      (CC BY-SA 4.0 or CC BY-NC 4.0 — Magana is free and non-commercial); ones with no licence are skipped.
   2. Lingua Libre (on Wikimedia Commons, CC BY-SA 4.0): single words and short phrases, for the New cards.
   A step gets a recording only when the recorded text is EXACTLY its text (ignoring capitals and punctuation).
   Usage: node tools/fetch-french-audio.js            download + write the index
          node tools/fetch-french-audio.js --suggest  also list recorded Tatoeba sentences that use only words
                                                       met by the end of each unit (ideas for "hear" cards)
   The Tatoeba exports (~110 MB unpacked) are kept in sources/tatoeba/ (not uploaded). Unpacking needs Python. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'sources', 'tatoeba');
const OUT = path.join(ROOT, 'app', 'audio', 'fr');
const UA = { 'User-Agent': 'magana-language-app/1.0 (personal study app)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Prolific Lingua Libre speakers whose files are looked up by exact name first, in this order (Dec 2026 they had nearly every common word)
const LL_SPEAKERS = ['WikiLucas00', 'LoquaxFR', 'Poslovitch', 'Lepticed7', 'GrandCelinien'];

// ---- the course (without any audio index, so every step is looked at) ----
const sb = { window: {} }; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'app', 'js', 'data', 'french.js'), 'utf8'), sb);
const course = sb.window.COURSE.fr; const key = sb.window.COURSE_KEY;
const steps = course.units.flatMap((u) => u.steps.filter((s) => ['meet', 'say', 'hear'].includes(s.t)).map((s) => ({ ...s, unit: u.id })));

async function download(url, file) {
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) { fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return true; }
      if (r.status !== 429 && r.status < 500) return false;
      await sleep(30000 * (i + 1)); // too many requests / server trouble: wait and try again
    } catch (e) { await sleep(5000 * (i + 1)); } // the connection dropped: try again
  }
  return false;
}

async function tatoeba() {
  fs.mkdirSync(SRC, { recursive: true });
  const need = [['sentences_with_audio.csv', 'https://downloads.tatoeba.org/exports/sentences_with_audio.tar.bz2'],
    ['fra_sentences.tsv', 'https://downloads.tatoeba.org/exports/per_language/fra/fra_sentences.tsv.bz2']];
  for (const [name, url] of need) {
    if (fs.existsSync(path.join(SRC, name))) continue;
    const bz = path.join(SRC, path.basename(url));
    console.log('downloading', url); if (!(await download(url, bz))) throw new Error('could not download ' + url);
    execFileSync('python', ['-I', '-c', `import bz2,tarfile,shutil,sys,os
d,f=sys.argv[1],sys.argv[2]
if f.endswith('.tar.bz2'): tarfile.open(f,'r:bz2').extractall(d, filter='data')
else: shutil.copyfileobj(bz2.open(f), open(f[:-4],'wb'))`, SRC, bz]);
  }
  const fra = new Map();
  for (const line of fs.readFileSync(path.join(SRC, 'fra_sentences.tsv'), 'utf8').split('\n')) {
    const [id, , text] = line.split('\t'); if (text) fra.set(id, text.trim());
  }
  const rank = (lic) => (/BY-SA|CC0/.test(lic) ? 0 : 1); // prefer the freest licence
  const byKey = new Map();
  for (const line of fs.readFileSync(path.join(SRC, 'sentences_with_audio.csv'), 'utf8').split('\n')) {
    const [sid, aid, user, lic] = line.split('\t');
    if (!lic || !fra.has(sid)) continue;
    const k = key(fra.get(sid)); const rec = { sid, aid, user, lic, text: fra.get(sid) };
    const old = byKey.get(k); if (!old || rank(lic) < rank(old.lic)) byKey.set(k, rec);
  }
  return byKey;
}

const api = async (params) => {
  for (let i = 0; i < 4; i++) {
    try { return await (await fetch('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ format: 'json', ...params }), { headers: UA })).json(); }
    catch (e) { await sleep(5000 * (i + 1)); }
  }
  return {};
};
// Exact file names: "LL-Q150 (fra)-<speaker>-<text>.wav", text as written on the card, in lower case, with ' or ’.
const llNames = (text) => {
  const t = text.replace(/\s*[?!.]+\s*$/, '').trim();
  return [...new Set([t.toLowerCase(), t, t.toLowerCase().replace(/'/g, '’')])];
};
async function llExact(texts) {
  const want = []; // [title, textKey, speakerRank]
  for (const text of texts) for (const [r, sp] of LL_SPEAKERS.entries()) for (const n of llNames(text)) want.push([`File:LL-Q150 (fra)-${sp}-${n}.wav`, key(text), r]);
  const found = new Set();
  for (let i = 0; i < want.length; i += 50) {
    const d = await api({ action: 'query', titles: want.slice(i, i + 50).map((w) => w[0]).join('|') });
    const norm = Object.fromEntries(((d.query || {}).normalized || []).map((n) => [n.to, n.from]));
    for (const p of Object.values((d.query || {}).pages || {})) if (p.pageid) found.add(norm[p.title] || p.title);
    await sleep(500);
  }
  const best = new Map();
  for (const [title, k, r] of want) if (found.has(title) && (!best.has(k) || r < best.get(k).r)) best.set(k, { title, r });
  return best;
}
async function linguaLibre(text, exact) {
  let title = exact && exact.title;
  if (!title) {
    const q = `intitle:"LL-Q150 (fra)" "${text.replace(/[?!.]/g, '').trim()}"`;
    const d = await api({ action: 'query', list: 'search', srnamespace: '6', srlimit: '50', srsearch: q });
    const hits = ((d.query || {}).search || []).map((h) => h.title)
      .map((t) => ({ t, m: /^File:LL-Q150 \(fra\)-(.+?)-(.+)\.(wav|ogg|flac|mp3)$/.exec(t) }))
      .filter((h) => h.m && key(h.m[2]) === key(text));
    if (!hits.length) return null;
    hits.sort((a, b) => ((LL_SPEAKERS.indexOf(a.m[1]) + 1 || 99) - (LL_SPEAKERS.indexOf(b.m[1]) + 1 || 99)));
    title = hits[0].t;
  }
  const hm = /^File:LL-Q150 \(fra\)-(.+?)-(.+)\.(wav|ogg|flac|mp3)$/.exec(title);
  const hits = [{ m: hm }];
  const info = await api({ action: 'query', prop: 'imageinfo|videoinfo', iiprop: 'url|extmetadata', viprop: 'derivatives', titles: title });
  if (!info.query) return null;
  const page = Object.values(info.query.pages)[0];
  const ii = (page.imageinfo || [])[0]; if (!ii) return null;
  const mp3 = ((page.videoinfo || [{}])[0].derivatives || []).find((x) => /audio\/mpeg/.test(x.type));
  const md = ii.extmetadata || {};
  return { title, speaker: hits[0].m[1], url: mp3 ? mp3.src : ii.url, ext: mp3 ? 'mp3' : hits[0].m[3],
    lic: (md.LicenseShortName || {}).value || 'CC BY-SA 4.0', page: ii.descriptionurl };
}

(async () => {
  const tat = await tatoeba();
  console.log(`Tatoeba: ${tat.size} French sentences with a licensed recording`);
  fs.mkdirSync(path.join(OUT, 'tatoeba'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'll'), { recursive: true });
  const index = {}; const credits = [];
  const texts = [...new Map(steps.map((s) => [key(s.fr), s])).values()];
  let nT = 0, nL = 0;
  const llWanted = texts.filter((s) => !tat.has(key(s.fr)) && (s.t === 'meet' || s.fr.split(' ').length <= 3)).map((s) => s.fr);
  const exact = await llExact(llWanted);
  console.log(`Lingua Libre: ${exact.size} of ${llWanted.length} words/short phrases found by exact file name`);
  for (const s of texts) {
    const k = key(s.fr); const t = tat.get(k);
    if (t) {
      const file = path.join(OUT, 'tatoeba', t.sid + '.mp3');
      if (!fs.existsSync(file)) { await sleep(1500); if (!(await download('https://tatoeba.org/audio/download/' + t.aid, file))) { console.log('  ✗ download failed', t.text); continue; } }
      index[k] = { src: `audio/fr/tatoeba/${t.sid}.mp3`, credit: `Tatoeba · ${t.user} · ${t.lic}` };
      credits.push({ file: `tatoeba/${t.sid}.mp3`, text: t.text, source: `https://tatoeba.org/sentences/show/${t.sid}`, author: t.user, license: t.lic });
      nT++; continue;
    }
    if (s.t !== 'meet' && s.fr.split(' ').length > 3) continue; // Lingua Libre is words and short phrases
    await sleep(1000);
    const l = await linguaLibre(s.fr, exact.get(k)).catch(() => null);
    if (!l) continue;
    const name = l.title.replace(/^File:/, '').replace(/[^\w.-]+/g, '_').replace(/\.\w+$/, '') + '.' + l.ext;
    const file = path.join(OUT, 'll', name);
    if (!fs.existsSync(file)) { await sleep(1500); if (!(await download(l.url, file))) { console.log('  ✗ download failed', l.title); continue; } }
    index[k] = { src: `audio/fr/ll/${name}`, credit: `Lingua Libre · ${l.speaker} · ${l.lic}` };
    credits.push({ file: `ll/${name}`, text: s.fr, source: l.page, author: l.speaker, license: l.lic });
    nL++;
  }
  // remove recordings no lesson uses any more (a text changed, or a better speaker was found)
  const usedFiles = new Set(credits.map((c) => c.file));
  for (const dir of ['tatoeba', 'll']) for (const f of fs.readdirSync(path.join(OUT, dir))) {
    if (!usedFiles.has(`${dir}/${f}`)) { fs.unlinkSync(path.join(OUT, dir, f)); console.log('  removed unused', `${dir}/${f}`); }
  }
  fs.writeFileSync(path.join(OUT, 'CREDITS.json'), JSON.stringify(credits, null, 1));
  fs.writeFileSync(path.join(ROOT, 'app', 'js', 'data', 'french-audio.js'),
    `/* Native French recordings for the lessons, by exact text. Generated by tools/fetch-french-audio.js — do not edit by hand.
   Tatoeba sentence recordings (CC BY-SA 4.0 / CC BY-NC 4.0) and Lingua Libre word recordings (CC BY-SA 4.0).
   Full credits: app/audio/fr/CREDITS.json */
window.AUDIO_INDEX = window.AUDIO_INDEX || {};
window.AUDIO_INDEX.fr = ${JSON.stringify(index, null, 1)};
`);
  console.log(`${texts.length} distinct lesson texts · ${nT} from Tatoeba · ${nL} from Lingua Libre · ${texts.length - nT - nL} without`);

  if (process.argv.includes('--suggest')) {
    // Every recorded sentence (≤ 8 words) that uses only words met by the end of each unit.
    const tok = (s) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[«»“”"?!.,…:;()]/g, ' ').split(/[\s-]+/)
      .flatMap((w) => { const m = /^(c|j|l|n|d|m|t|s|qu|jusqu)'(.+)$/.exec(w); return m ? [m[1] + "'", m[2]] : [w]; }).filter(Boolean);
    const known = new Set(); const used = new Set(texts.map((s) => key(s.fr)));
    for (const u of course.units) {
      for (const s of u.steps) {
        if (s.t === 'meet') tok(s.fr).forEach((w) => known.add(w));
        if (s.t === 'teach' && s.words) s.words.forEach((w) => tok(w).forEach((x) => known.add(x)));
      }
      const fits = [...tat.values()].filter((t) => !used.has(key(t.text)) && t.text.split(' ').length <= 8 && tok(t.text).every((w) => known.has(w)));
      fits.forEach((t) => used.add(key(t.text)));
      console.log(`\n${u.id}: ${fits.length} recorded sentences fit`);
      fits.slice(0, 40).forEach((t) => console.log(`  ${t.text}   [${t.user}, ${t.lic}]`));
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
