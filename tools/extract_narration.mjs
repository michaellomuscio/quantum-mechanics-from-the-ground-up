// Writes tools/build/narration_src.json: every lesson's narration segments, grouped by beat.
// node tools/extract_narration.mjs [ids or units...]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ENGINE_JS, SIM_JS, CONTENT_JS, NARR_SRC } from './files.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
globalThis.katex = require('katex');
globalThis.QM = { loadErrors: [] };
for (const f of [...ENGINE_JS, ...SIM_JS, ...CONTENT_JS]) {
  try { vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); }
  catch (e) { console.error('load error', f, String(e.message).slice(0, 200)); }
}
const args = process.argv.slice(2);
const out = {};
for (const id of QM.order()) {
  const l = QM.lessons[id];
  if (!l.lecture || !l.lecture.length) continue;
  if (args.length && !args.some(a => a === id || a === l.unit)) continue;
  out[id] = { hash: QM.narrationHash(l), beats: l.lecture.map(b => ({ segs: QM.u.segments(b.say), hold: b.hold || 0 })) };
}
fs.mkdirSync(path.join(ROOT, 'tools/build'), { recursive: true });
const file = path.join(ROOT, NARR_SRC);
fs.writeFileSync(file, JSON.stringify(out, null, 1));
const nSeg = Object.values(out).reduce((a, l) => a + l.beats.reduce((b, x) => b + x.segs.length, 0), 0);
const nChar = Object.values(out).reduce((a, l) => a + l.beats.reduce((b, x) => b + x.segs.join(' ').length, 0), 0);
console.log(`${Object.keys(out).length} lessons, ${nSeg} segments, ${nChar} characters → ${path.relative(ROOT, file)}`);
