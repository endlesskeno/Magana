#!/usr/bin/env node
/* Magana lesson checker — the "meet it first" rule.
   Walks every unit in order and fails if a "How would you say…?" step asks for a word
   that has not been introduced earlier by a "meet" step (or listed in a teach step's `words`).
   Usage: node tools/check-lessons.js [app/js/data/hausa.js]
   Exit code 1 if any lesson breaks the rule. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = process.argv[2] || path.join(__dirname, '..', 'app', 'js', 'data', 'hausa.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });

const tokens = (s) => s.toLowerCase()
  .replace(/[“”"?!.,…:;()]/g, ' ')
  .split(/\s+/)
  .map((w) => w.replace(/^'+|'+$/g, ''))
  .filter(Boolean);

let problems = 0, checked = 0, meets = 0, withAudio = 0, total = 0;
for (const [lang, course] of Object.entries(sandbox.window.COURSE || {})) {
  const known = new Set();
  const ids = new Set();
  for (const unit of course.units) {
    for (const step of unit.steps) {
      if (step.id) {
        if (ids.has(step.id)) { console.log(`✗ [${lang}/${unit.id}] duplicate id ${step.id}`); problems++; }
        ids.add(step.id);
      }
      if (step.t === 'meet' || step.t === 'say' || step.t === 'hear') { total++; if (step.audio) withAudio++; }
      if (step.t === 'meet') { meets++; tokens(step.ha).forEach((w) => known.add(w)); }
      if (step.t === 'teach' && step.words) step.words.forEach((w) => tokens(w).forEach((x) => known.add(x)));
      if (step.t === 'say' || step.t === 'hear') {
        checked++;
        const missing = tokens(step.ha).filter((w) => !known.has(w));
        if (missing.length) {
          problems++;
          const verb = step.t === 'say' ? 'asks for' : 'plays';
          console.log(`✗ [${lang}/${unit.id}] ${step.id} ${verb} "${step.ha}" before meeting: ${missing.join(', ')}`);
        }
      }
      if (unit.review && step.t === 'meet') { problems++; console.log(`✗ [${lang}/${unit.id}] review units must not introduce new words (${step.ha})`); }
    }
  }
  for (const m of course.missions || []) {
    if (!ids.has(m.needs)) { console.log(`✗ [${lang}] mission ${m.id} needs unknown step ${m.needs}`); problems++; }
  }
}
console.log(`\n${checked} practice steps checked ("say" + "hear") · ${meets} "meet" steps · ${withAudio}/${total} with a native recording`);
if (problems) { console.log(`${problems} problem(s): fix them before publishing.`); process.exit(1); }
console.log('✓ Every word is met before it is asked for.');
