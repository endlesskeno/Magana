#!/usr/bin/env node
/* Checks the Matrix (app/js/data/hausa-matrix.js) against the course:
   - every `needs` points to a real course step;
   - every word of every sentence the Matrix can make has been met by the time that sentence unlocks.
   Usage: node tools/check-matrix.js [--samples] [--all]
     --samples  one example sentence per pattern (verb × tense × kind)
     --all      every sentence
   Exit code 1 on any problem. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'app', 'js', 'data');
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['hausa.js', 'hausa-matrix.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
const M = sandbox.window.MATRIX.ha;
const course = sandbox.window.COURSE.ha;

const tokens = (s) => s.toLowerCase().replace(/[“”"?!.,…:;()]/g, ' ').split(/\s+/).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);

// position of every step + what is known at each position
const pos = new Map(); const knownAt = []; const known = new Set(); let i = 0;
for (const u of course.units) for (const st of u.steps) {
  if (st.t === 'meet') tokens(st.ha).forEach((w) => known.add(w));
  if (st.t === 'teach' && st.words) st.words.forEach((w) => tokens(w).forEach((x) => known.add(x)));
  if (st.id) pos.set(st.id, i);
  knownAt[i] = new Set(known); i++;
}

let problems = 0;
const badId = new Set();
const specs = M.allSpecs();
const patterns = new Map();
const unlock = [];
for (const spec of specs) {
  const s = M.build(spec);
  const miss = s.needs.filter((n) => !pos.has(n));
  if (miss.length) { miss.forEach((n) => { if (!badId.has(n)) { badId.add(n); problems++; console.log(`✗ unknown step id ${n} (used by ${s.key})`); } }); continue; }
  const at = Math.max(...s.needs.map((n) => pos.get(n)));
  const unmet = tokens(s.ha).filter((w) => !knownAt[at].has(w));
  if (unmet.length) { problems++; console.log(`✗ "${s.ha}" unlocks at ${course.units.flatMap((u) => u.steps)[at].id} but ${unmet.join(', ')} not met yet`); }
  if (!patterns.has(s.key)) patterns.set(s.key, []);
  patterns.get(s.key).push(s);
  unlock.push(at);
  if (process.argv.includes('--all')) console.log(`${s.ha.padEnd(40)} ${s.en}${s.hint ? ' (' + s.hint + ')' : ''}`);
}
if (process.argv.includes('--samples')) {
  for (const [k, list] of patterns) { const s = list.find((x) => x.spec.person === 'he') || list[0]; console.log(`${k.padEnd(22)} ${s.ha.padEnd(36)} ${s.en}`); }
}
console.log(`\n${specs.length} sentences · ${patterns.size} patterns (verb × tense × kind) · ${M.V.length} verbs`);
const byUnit = {}; const flat = course.units.flatMap((u) => u.steps.map(() => u.id));
unlock.forEach((a) => { byUnit[flat[a]] = (byUnit[flat[a]] || 0) + 1; });
console.log('unlock as you go: ' + Object.entries(byUnit).map(([u, n]) => `${u} +${n}`).join(', '));
if (problems) { console.log(`${problems} problem(s).`); process.exit(1); }
console.log('✓ Every Matrix sentence uses only words met by the time it unlocks.');
