// Registers a synthetic lesson using every scene type, renders each beat, and saves screenshots.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const port = 9900 + Math.floor(Math.random() * 40), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qms-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 60 && !list; i++) { await sleep(150); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) { } }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const pend = new Map(); const errs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params) => new Promise(r => { const i = ++n; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'dev.html') + '?test' });
await sleep(1500); await ev('document.fonts.ready.then(()=>true)');
await ev(`QM.lesson({ id: 'zz1', unit: 'u8', title: 'Scene smoke test', hook: 'x', lecture: [
  { show: { type: 'split', title: 'Split with plot and eq', left: { type: 'plot', x: [-4, 4], y: [-0.2, 1.2], V: { f: x => 0.05 * x * x }, psi: [{ f: (x, s) => { const a = Math.exp(-x * x / 2); return [a * Math.cos(2 * x - s.T), a * Math.sin(2 * x - s.T)]; }, show: 'phase' }], points: [{ x: 0, y: 1, label: 'peak', at: 1 }], marks: [{ tex: '\\\\psi(x)', x: 2, y: 0.9, at: 0 }] }, right: { type: 'eq', lines: ['E = \\\\hbar\\\\omega', { tex: 'p = \\\\hbar k', at: 1, box: true }] } }, say: ['One.', 'Two.'] },
  { show: { type: 'sim', title: 'Live tdse on stage', sim: 'tdse', config: { preset: 'barrier', view: 'phase' }, cues: { 1: { V0: 1.0 } } }, say: ['Watch the packet.', 'Now lower the barrier.'] },
  { show: { type: 'sim', sim: 'twolevel', config: { theta: 1.0, field: { x: 1, y: 0, z: 1 } } }, say: ['Bloch sphere on stage.'] },
  { show: { type: 'sim', sim: 'eigenstates', config: { preset: 'harmonic', mode: 'shoot', E: 1.45 }, cues: { 1: { E: 1.5 } } }, say: ['Shooting below.', 'At the eigenvalue.'] },
  { show: { type: 'sim', sim: 'superposition', config: { system: 'well', coeffs: [[1, 0], [1, 0]] } }, say: ['Superposition on stage.'] },
  { show: { type: 'sim', sim: 'transmission', config: { preset: 'double', V0: 2, a: 1.5, E: 1 } }, say: ['Transmission on stage.'] },
  { show: { type: 'sim', sim: 'fourier', config: { mode: 'packet', count: 31 } }, say: ['Fourier on stage.'] },
  { show: { type: 'table', title: 'A table', head: ['$n$', '$E_n$', 'nodes'], rows: [['1', '$E_1$', '0'], ['2', '$4E_1$', '1'], ['3', '$9E_1$', '2']] }, say: ['Row one.', 'Row two.', 'Row three.'] },
  { show: { type: 'big', kicker: 'THE POINT', text: 'Probability, *not* trajectory.', sub: 'Everything else follows.' }, say: ['A big statement.'] },
  { show: { type: 'big', display: true, align: 'center', text: 'Quantized' }, say: ['Display caps.'] },
  { show: { type: 'bullets', title: 'Numbered', numbered: true, items: ['First $a$', 'Second', 'Third'] }, say: ['A.', 'B.', 'C.'] },
  { show: { type: 'plot', title: 'Plot with curves and lines', x: [0, 6.3], y: [-1.2, 1.2], pi: 2, curves: [{ f: (x, s) => Math.sin(x - s.T), label: '\\\\sin(x - t)' }, { f: x => Math.cos(x), at: 1, label: '\\\\cos x' }], vlines: [{ x: 3.14, label: '\\\\pi', at: 1 }], hlines: [{ y: 0.5, label: 'y = 1/2', at: 1 }], legend: [{ label: 'sine', color: 'purple' }, { label: 'cosine', color: 'teal' }] }, say: ['Sine.', 'Cosine.'] }
] });`);
const info = await ev(`QM.test.open('zz1')`);
fs.mkdirSync(path.join(ROOT, 'tools/shots/zz1'), { recursive: true });
for (let i = 0; i < info.beats.length; i++) {
  await ev(`QM.test.beat(${i}, 0.9)`); await sleep(120); await ev(`QM.test.beat(${i}, 0.95)`); await sleep(60);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1280, height: 720, scale: 0.5 } });
  fs.writeFileSync(path.join(ROOT, `tools/shots/zz1/b${String(i).padStart(2, '0')}.png`), Buffer.from(r.data, 'base64'));
}
console.log(JSON.stringify(await ev('JSON.stringify(QM.test.errors())')), errs);
chrome.kill('SIGKILL'); fs.rmSync(prof, { recursive: true, force: true }); process.exit(0);
