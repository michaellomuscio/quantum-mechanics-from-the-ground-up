// Static validation of course content. Usage:
//   node tools/check.mjs            all lessons that have content
//   node tools/check.mjs u4         one unit       node tools/check.mjs u4l3   one lesson
// Exit code 1 if any ERROR. Warnings are advisory.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ENGINE_JS, SIM_JS, CONTENT_JS, EDITION } from './files.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
globalThis.katex = require('katex');
globalThis.QM = { loadErrors: [] };
const load = f => {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  try { vm.runInThisContext(src, { filename: f }); }
  catch (e) { QM.loadErrors.push({ file: f, message: String(e && e.stack || e).split('\n').slice(0, 4).join(' | ') }); }
};
[...ENGINE_JS, ...SIM_JS, ...CONTENT_JS].forEach(load);

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const ids = QM.order().filter(id => {
  const l = QM.lessons[id];
  if (!args.length) return l.lecture && l.lecture.length;
  return args.some(a => id === a || l.unit === a);
});
let errors = 0, warnings = 0;
const out = [];
const E = (id, msg) => { errors++; out.push(`  ERROR ${id}: ${msg}`); };
const W = (id, msg) => { warnings++; out.push(`  warn  ${id}: ${msg}`); };

// a load error is an error when the broken file holds a lesson being checked (split files such as content2/q1a.js included)
const holds = f => { try { const src = fs.readFileSync(path.join(ROOT, f), 'utf8'); return args.some(a => new RegExp("\\bid:\\s*'" + a + (/l\d+$/.test(a) ? "'" : "l\\d+'")).test(src)); } catch (e) { return false; } };
const mine = f => !args.length || args.some(a => f.includes('/' + a.replace(/l\d+$/, '') + '.js') || f.includes('/' + a + '.js')) || holds(f);
QM.loadErrors.forEach(e => (mine(e.file) || /^src\/(?!sims)/.test(e.file) ? E : W)('load', `${e.file}: ${e.message}`));
out.splice(0).forEach(line => console.log(line));
const BAD_SAY = /[$\\^_{}<>=+*\/\[\]#~|]|[Ͱ-Ͽħℏ∂∫∑√∞≈≠≤≥±×→⟨⟩]/;
const ABBR = /\b(e\.g\.|i\.e\.|etc\.|vs\.|cf\.)/i;
const SCENES = Object.keys(QM.scenes);

function texCheck(id, where, tex) {
  try { katex.renderToString('\\displaystyle ' + QM.texPre(tex), { throwOnError: true, macros: Object.assign({}, QM.texMacros), strict: 'ignore' }); }
  catch (e) { E(id, `${where}: KaTeX: ${String(e.message).slice(0, 160)}`); }
}
function mdCheck(id, where, md) {
  if (typeof md !== 'string') return;
  QM.texErrors.length = 0;
  QM.md(md);
  QM.texErrors.forEach(t => E(id, `${where}: KaTeX: ${t.message.slice(0, 140)} in "${t.tex.slice(0, 60)}"`));
  if (/\$[^$]*$/.test(md.replace(/\$\$[\s\S]*?\$\$/g, '').replace(/\$[^$]*\$/g, ''))) W(id, `${where}: unmatched $`);
}

for (const id of ids) {
  const l = QM.lessons[id];
  const nOut = out.length;
  const req = (k, min) => { const v = l[k]; if (!Array.isArray(v) || v.length < min) E(id, `${k} needs at least ${min} item(s), has ${Array.isArray(v) ? v.length : 0}`); };
  if (!l.title) E(id, 'missing title');
  if (!l.hook) E(id, 'missing hook');
  req('objectives', 2); req('lecture', 6); req('examples', 1); req('problems', 4); req('keyIdeas', 3); req('equations', 2); req('terms', 3);
  if (!Array.isArray(l.explore)) W(id, 'no explore array (use [] if the lesson has no simulation)');
  // lecture
  let words = 0, est = 0;
  (l.lecture || []).forEach((b, i) => {
    const segs = QM.u.segments(b.say);
    if (!segs.length) E(id, `beat ${i}: empty say`);
    segs.forEach((s, k) => {
      words += QM.u.words(s); est += QM.u.estSeconds(s) + 0.28;
      if (BAD_SAY.test(s)) E(id, `beat ${i} seg ${k}: narration has a symbol the voice cannot read: "${s.match(BAD_SAY)[0]}" in "${s.slice(0, 70)}"`);
      if (ABBR.test(s)) W(id, `beat ${i} seg ${k}: abbreviation "${s.match(ABBR)[0]}" reads badly aloud`);
      if (QM.u.words(s) > 48) W(id, `beat ${i} seg ${k}: long segment (${QM.u.words(s)} words); split it so visuals can follow`);
    });
    if (i === 0 && !b.show) W(id, 'beat 0 has no show; a default title card will be used');
    if (b.show && !b.show.continue) {
      if (!SCENES.includes(b.show.type)) E(id, `beat ${i}: unknown scene type "${b.show.type}"`);
      const sp = b.show;
      ['title', 'note', 'text', 'sub'].forEach(k => { if (typeof sp[k] === 'string') mdCheck(id, `beat ${i}.show.${k}`, sp[k]); });
      (sp.lines || []).forEach((ln, j) => texCheck(id, `beat ${i} eq line ${j}`, typeof ln === 'string' ? ln : ln.tex));
      (sp.lines || []).forEach((ln, j) => { if (ln && ln.note) mdCheck(id, `beat ${i} eq note ${j}`, ln.note); });
      (sp.items || []).forEach((it, j) => mdCheck(id, `beat ${i} bullet ${j}`, typeof it === 'string' ? it : it.text));
      (sp.cards || []).forEach((c, j) => { if (c.tex) texCheck(id, `beat ${i} card ${j}`, c.tex); mdCheck(id, `beat ${i} card ${j} body`, c.body); });
      (sp.rows || []).forEach((r, j) => r.forEach((c, k) => mdCheck(id, `beat ${i} table ${j},${k}`, String(c))));
      ['left', 'right'].forEach(k => { if (sp[k] && !SCENES.includes(sp[k].type)) E(id, `beat ${i}: split ${k} has unknown type "${sp[k].type}"`); });
      if (sp.type === 'canvas' && typeof sp.draw !== 'function') E(id, `beat ${i}: canvas scene needs draw(g, s)`);
      if (sp.type === 'sim' && !QM.sims[sp.sim]) E(id, `beat ${i}: sim "${sp.sim}" is not registered`);
      // count reveal cues vs segments in span: rough sanity
      const span = [b];
      for (let j = i + 1; j < l.lecture.length && (!l.lecture[j].show || l.lecture[j].show.continue); j++) span.push(l.lecture[j]);
      const nCues = span.reduce((a, bb) => a + QM.u.segments(bb.say).length, 0);
      const ats = [];
      const off = sp.offset || 0;
      (sp.lines || []).forEach((ln, j) => ats.push(typeof ln === 'object' && ln.at !== undefined ? ln.at : (sp.at ? sp.at[j] : j + off)));
      (sp.items || []).forEach((it, j) => ats.push(typeof it === 'object' && it.at !== undefined ? it.at : (sp.at ? sp.at[j] : j + off)));
      (sp.cards || []).forEach((c, j) => ats.push(c.at !== undefined ? c.at : j + off));
      const mx = Math.max(-1, ...ats);
      const nItems = (sp.lines || sp.items || sp.cards || []).length;
      const defaulted = (sp.lines || []).every(ln => typeof ln === 'string' || ln.at === undefined) && (sp.items || []).every(it => typeof it === 'string' || it.at === undefined) && (sp.cards || []).every(c => c.at === undefined) && !sp.at && !sp.offset;
      if (nItems >= 2 && defaulted && nCues === nItems + 1) W(id, `beat ${i}: ${nItems} elements reveal at cues 0..${nItems - 1} but there are ${nCues} segments. If the first segment is an introduction, every element will light up one segment early: add offset: 1 or explicit at values.`);
      if (nItems >= 2 && !defaulted && ats.length && Math.min(...ats) === 0 && nCues === nItems + 1 && /^(here is|to recap|let us|let's|now|next|so far|first|finally|why|this)/i.test(QM.u.segments(b.say)[0] || '')) W(id, `beat ${i}: the first element appears during the opening sentence "${(QM.u.segments(b.say)[0] || '').slice(0, 40)}..."; check that it is not one ahead of the narration.`);
      if (mx >= nCues) E(id, `beat ${i}: element reveals at cue ${mx} but the scene only has ${nCues} narration segment(s) (cues 0..${nCues - 1}); it would never appear`);
    }
    if (b.ask) {
      const a = b.ask;
      if (!a.q || !Array.isArray(a.choices) || a.choices.length < 2 || !(a.answer >= 0 && a.answer < a.choices.length)) E(id, `beat ${i}: ask needs q, choices, and a valid answer index`);
      mdCheck(id, `beat ${i} ask`, a.q); (a.choices || []).forEach((c, j) => mdCheck(id, `beat ${i} ask choice ${j}`, c)); mdCheck(id, `beat ${i} ask explain`, a.explain);
    }
  });
  const mins = est / 60;
  // edition 2 is slower and fuller: aim for 900 to 1,250 words (about 7 to 9 minutes)
  const [loM, hiM, aim] = EDITION === 'v2' ? [5.5, 10.5, '7 to 9 (900 to 1,250 words)'] : [2.5, 9.5, '3 to 7'];
  if (mins > hiM) W(id, `lecture is long: ~${mins.toFixed(1)} min (${words} words). Aim for ${aim}.`);
  if (mins < loM) W(id, `lecture is short: ~${mins.toFixed(1)} min (${words} words). Aim for ${aim}.`);
  if (EDITION === 'v2') (l.lecture || []).forEach((b, i) => { const n = QM.u.segments(b.say).length; if (n > 6) W(id, `beat ${i}: ${n} segments; edition 2 allows at most 6 per beat (one idea per beat)`); QM.u.segments(b.say).forEach((sg, k) => { if (QM.u.words(sg) > 42) W(id, `beat ${i} seg ${k}: ${QM.u.words(sg)} words; keep edition-2 segments to about 40 words or fewer so the visuals can follow`); }); });
  if (EDITION === 'v2' && ((l.lecture || []).length < 12 || (l.lecture || []).length > 16)) W(id, `${(l.lecture || []).length} beats; edition 2 aims for 12 to 16`);
  // text fields
  QM.collectText(l).forEach(t => mdCheck(id, t.where, t.md));
  (l.equations || []).forEach((e, i) => texCheck(id, `equations[${i}]`, e.tex));
  (l.objectives || []).forEach((o, i) => mdCheck(id, `objectives[${i}]`, o));
  // explore
  (l.explore || []).forEach((ex, i) => {
    if (!QM.sims[ex.sim]) E(id, `explore[${i}]: sim "${ex.sim}" is not registered`);
    if (!ex.tasks || ex.tasks.length < 2) W(id, `explore[${i}]: add at least two tasks`);
  });
  // examples
  (l.examples || []).forEach((ex, i) => { if (!ex.title || !ex.prompt || !(ex.steps && ex.steps.length >= 2)) E(id, `examples[${i}] needs title, prompt, and 2+ steps`); });
  // problems
  const pids = new Set();
  (l.problems || []).forEach((p, i) => {
    const where = `problems[${i}]`;
    if (p.id) { if (pids.has(p.id)) E(id, `${where}: duplicate id ${p.id}`); pids.add(p.id); }
    if (!p.prompt) E(id, `${where}: missing prompt`);
    if (!p.solution) E(id, `${where}: missing solution`);
    if (!p.level || p.level < 1 || p.level > 3) W(id, `${where}: level should be 1, 2, or 3`);
    const t = p.type || 'open';
    if (t === 'numeric') { if (typeof p.answer !== 'number' || !isFinite(p.answer)) E(id, `${where}: numeric answer must be a finite number`); }
    else if (t === 'expr') {
      try { const ok = QM.expr.equivalent(p.answer, p.answer, p.vars || {}); if (!ok) E(id, `${where}: expr answer is not equivalent to itself (domain issue?)`); }
      catch (e) { E(id, `${where}: expr answer does not parse: ${e.message}`); }
    } else if (t === 'complex') {
      try { (Array.isArray(p.answer) ? p.answer : [p.answer]).forEach(a => { const v = QM.expr.evaluateC(QM.expr.parseC(a), {}); if (!v.every(isFinite)) throw new Error('not finite'); if (p.form !== 'any' && !QM.expr.isRect(a)) throw new Error('reference answer "' + a + '" is not in a + bi form'); }); }
      catch (e) { E(id, `${where}: complex answer problem: ${e.message}`); }
    } else if (t === 'choice') { if (!Array.isArray(p.choices) || !(p.answer >= 0 && p.answer < p.choices.length)) E(id, `${where}: choice needs choices and a valid answer index`); }
    else if (t === 'multi') { if (!Array.isArray(p.choices) || !Array.isArray(p.answer) || !p.answer.every(a => a >= 0 && a < p.choices.length)) E(id, `${where}: multi needs choices and an array of answer indices`); }
    else if (t !== 'open') E(id, `${where}: unknown type "${t}"`);
    if (!p.hints || !p.hints.length) W(id, `${where}: no hints`);
  });
  const types = (l.problems || []).map(p => p.type || 'open');
  if (types.filter(t => t !== 'open').length < 2) W(id, 'fewer than two auto-checked problems (numeric, expr, choice, multi)');
  const status = out.length === nOut ? 'ok' : '';
  console.log(`${id.padEnd(6)} ${QM.lessonCode(id).padEnd(4)} ${(l.title || '').slice(0, 44).padEnd(44)} ${String(words).padStart(5)} words ~${mins.toFixed(1)} min  beats ${(l.lecture || []).length}  problems ${(l.problems || []).length} ${status}`);
  out.splice(nOut).forEach(line => console.log(line));
}
console.log(`\n${ids.length} lesson(s) checked: ${errors} error(s), ${warnings} warning(s).`);
process.exit(errors ? 1 : 0);
