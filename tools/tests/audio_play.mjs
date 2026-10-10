// Plays lesson audio in headless Chrome and checks that the clock, beat, and captions advance together.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const id = process.argv[2] || 'u2l2';
const port = 9950 + Math.floor(Math.random() * 40), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qma-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 60 && !list; i++) { await sleep(150); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) { } }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } };
const send = (method, params) => new Promise(r => { const i = ++n; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
const ev = async x => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result.value;
await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'dist/local/index.html') + '#' + id });
await sleep(2500);
await ev(`document.querySelector('.stage-cover').click(), true`);
for (const t of [3, 6]) {
  await sleep(3000);
  const r = await ev(`(() => { const a = document.querySelector('.time').textContent; const c = document.querySelector('.captions').textContent; const on = document.querySelector('.transcript button.on'); return { time: a, caption: c.slice(0, 80), beat: on ? on.textContent.slice(0, 60) : null }; })()`);
  console.log(`after ${t}s:`, JSON.stringify(r));
}
await ev(`document.querySelector('.player .cbtn').click(), true`);
const paused = await ev(`document.querySelector('.time').textContent`); await sleep(1500);
console.log('paused at', paused, '→ still', await ev(`document.querySelector('.time').textContent`));
chrome.kill('SIGKILL'); fs.rmSync(prof, { recursive: true, force: true }); process.exit(0);
