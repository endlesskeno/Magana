#!/usr/bin/env node
/* Lists every Hausa lesson step that has no native recording, unit by unit.
   Usage: node tools/audio-gaps.js [--words]   (--words: also list the distinct Hausa texts, for searching) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = path.join(__dirname, '..', 'app', 'js', 'data', 'hausa.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox);
const course = sandbox.window.COURSE.ha;

const missing = new Map();
let total = 0, without = 0;
for (const u of course.units) {
  const rows = [];
  for (const s of u.steps) {
    if (!['meet', 'say', 'hear'].includes(s.t)) continue;
    total++;
    if (s.audio) continue;
    without++;
    rows.push(s);
    if (!missing.has(s.ha)) missing.set(s.ha, []);
    missing.get(s.ha).push(s.id);
  }
  const meets = rows.filter((s) => s.t === 'meet').length;
  console.log(`${u.id.padEnd(4)} ${String(rows.length).padStart(3)} without audio  (${meets} new cards, ${rows.length - meets} sentences)`);
}
console.log(`\n${without} of ${total} steps have no recording · ${missing.size} distinct Hausa texts`);
if (process.argv.includes('--words')) {
  for (const [ha, ids] of missing) console.log(`${ids.join(',')}\t${ha}`);
}
