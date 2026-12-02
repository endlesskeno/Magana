#!/usr/bin/env node
/* Cut every lesson clip out of the long FSI recordings into its own small MP3 file.
   Why: playing a 2-second phrase by seeking inside a 6–27 MB recording is slow or stalls on a phone
   connection. A small file starts at once, needs no seeking, and "Download audio" stays tiny.
   How: MP3 is a chain of independent frames (~26 ms each). We copy the frames that fall inside the
   clip's time range (plus one frame before, so the decoder warms up). No re-encoding, no extra tools.
   Clip specs come from the `cut` field the lessons put on each FSI clip (see fsiUnit in hausa.js).
   Usage: node tools/cut-clips.js   (skips clips that already exist) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'app');
const file = path.join(root, 'js', 'data', 'hausa.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });

const BITRATES = { // kbps, by [version][layer] — only Layer III is used here
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

function frameAt(b, i) {
  if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
  const ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3;
  if (ver === 1 || layer !== 1) return null; // Layer III only
  const bi = (b[i + 2] >> 4) & 15, si = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
  if (bi === 0 || bi === 15 || si === 3) return null;
  const kbps = BITRATES[ver === 3 ? 1 : 2][bi], sr = RATES[ver][si];
  const spf = ver === 3 ? 1152 : 576;
  const len = Math.floor(((ver === 3 ? 144 : 72) * kbps * 1000) / sr) + pad;
  return { len, dur: spf / sr };
}

const frameCache = {};
function frames(src) {
  if (frameCache[src]) return frameCache[src];
  const b = fs.readFileSync(path.join(root, src));
  let i = 0;
  if (b.slice(0, 3).toString() === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  const out = []; let t = 0;
  while (i < b.length) {
    const f = frameAt(b, i);
    // a real frame is followed by another frame header (or the end of the file)
    if (f && (i + f.len >= b.length || frameAt(b, i + f.len))) { out.push({ pos: i, len: f.len, t }); t += f.dur; i += f.len; }
    else i++;
  }
  return (frameCache[src] = { b, list: out });
}

const specs = new Map();
for (const course of Object.values(sandbox.window.COURSE || {})) {
  for (const unit of course.units) for (const s of unit.steps) {
    if (s.audio && s.audio.cut) specs.set(s.audio.src, s.audio.cut);
  }
}

let made = 0, kept = 0, bytes = 0;
for (const [dest, cut] of specs) {
  const out = path.join(root, dest);
  if (fs.existsSync(out)) { kept++; bytes += fs.statSync(out).size; continue; }
  const { b, list } = frames(cut.from);
  const first = Math.max(0, list.findIndex((f) => f.t >= cut.start) - 1);
  let last = list.findIndex((f) => f.t > cut.end); if (last < 0) last = list.length;
  const parts = list.slice(first, last).map((f) => b.subarray(f.pos, f.pos + f.len));
  if (!parts.length) { console.log('✗ empty clip', dest); process.exitCode = 1; continue; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.concat(parts));
  made++; bytes += fs.statSync(out).size;
}
console.log(`${specs.size} clips: ${made} cut, ${kept} already there · ${(bytes / 1024).toFixed(0)} KB in all`);
