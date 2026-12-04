#!/usr/bin/env node
/* Checks the Matrix (app/js/data/hausa-matrix.js, french-matrix.js) against the course:
   - every `needs` points to a real course step;
   - every word of every sentence the Matrix can make has been met by the time that sentence unlocks.
   Usage: node tools/check-matrix.js [ha|fr] [--samples] [--all] [--fem]
     ha / fr    only that language (default: both)
     --samples  one example sentence per pattern (verb × tense × kind)
     --all      every sentence
     --fem      French: build "je" sentences as a woman would say them
   Exit code 1 on any problem. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'app', 'js', 'data');
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['hausa.js', 'hausa-matrix.js', 'french-audio.js', 'french.js', 'french-matrix.js']) {
  if (fs.existsSync(path.join(root, f))) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}
const only = process.argv.find((a) => /^(ha|fr)$/.test(a));
const opts = { me: process.argv.includes('--fem') ? 'f' : 'm' };

// the same tokens as tools/check-lessons.js
const tokens = (s, lang) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[«»“”"?!.,…:;()]/g, ' ')
  .split(lang === 'fr' ? /[\s-]+/ : /\s+/)
  .flatMap((w) => {
    if (lang !== 'fr') return [w.replace(/^'+|'+$/g, '')];
    const m = /^(c|j|l|n|d|m|t|s|qu|jusqu)'(.+)$/.exec(w);
    return m ? [m[1] + "'", m[2]] : [w];
  })
  .filter(Boolean);

let problems = 0;
for (const [lang, M] of Object.entries(sandbox.window.MATRIX || {})) {
  if (!M || (only && lang !== only)) continue;
  const course = sandbox.window.COURSE[lang];
  console.log(`\n=== ${lang} ===`);
  // position of every step + what is known at each position
  const pos = new Map(); const knownAt = []; const known = new Set(); let i = 0;
  for (const u of course.units) for (const st of u.steps) {
    if (st.t === 'meet') tokens(st.ha, lang).forEach((w) => known.add(w));
    if (st.t === 'teach' && st.words) st.words.forEach((w) => tokens(w, lang).forEach((x) => known.add(x)));
    if (st.id) pos.set(st.id, i);
    knownAt[i] = new Set(known); i++;
  }
  const badId = new Set();
  const specs = M.allSpecs();
  const patterns = new Map();
  const unlock = [];
  const seenText = new Set();
  for (const spec of specs) {
    const s = M.build(spec, opts);
    const miss = s.needs.filter((n) => !pos.has(n));
    if (miss.length) { miss.forEach((n) => { if (!badId.has(n)) { badId.add(n); problems++; console.log(`✗ ${n.startsWith('missing:') ? 'word never met in the course: ' + n.slice(8) : 'unknown step id ' + n} (used by ${s.key}, e.g. "${s.ha}")`); } }); continue; }
    const at = Math.max(...s.needs.map((n) => pos.get(n)));
    const unmet = tokens(s.ha, lang).filter((w) => !knownAt[at].has(w));
    if (unmet.length) { problems++; console.log(`✗ "${s.ha}" unlocks at ${course.units.flatMap((u) => u.steps)[at].id} but ${unmet.join(', ')} not met yet`); }
    if (!patterns.has(s.key)) patterns.set(s.key, []);
    patterns.get(s.key).push(s);
    unlock.push(at);
    if (process.argv.includes('--all') && !seenText.has(s.ha)) { seenText.add(s.ha); console.log(`${s.ha.padEnd(48)} ${s.en}${s.hint ? ' (' + s.hint + ')' : ''}`); }
  }
  if (process.argv.includes('--samples')) {
    for (const [k, list] of patterns) {
      const s = list.find((x) => x.spec.person === 'he' && x.spec.time == null) || list.find((x) => x.spec.person === 'vous') || list[0];
      console.log(`${k.padEnd(26)} ${s.ha.padEnd(44)} ${s.en}${s.hint ? ' (' + s.hint + ')' : ''}`);
    }
  }
  console.log(`${specs.length} sentences · ${patterns.size} patterns (verb × tense × kind) · ${M.V.length} verbs`);
  const byUnit = {}; const flat = course.units.flatMap((u) => u.steps.map(() => u.id));
  unlock.forEach((a) => { byUnit[flat[a]] = (byUnit[flat[a]] || 0) + 1; });
  console.log('unlock as you go: ' + Object.entries(byUnit).map(([u, n]) => `${u} +${n}`).join(', '));
}
if (problems) { console.log(`\n${problems} problem(s).`); process.exit(1); }
console.log('\n✓ Every Matrix sentence uses only words met by the time it unlocks.');
