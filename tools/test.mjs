// Headless-Chrome runtime test via the DevTools protocol (no dependencies; Node 22+ WebSocket).
//   node tools/test.mjs u2l2                 render every beat, mount sims, report errors
//   node tools/test.mjs u2l2 --shots         also save screenshots to tools/shots/u2l2/
//   node tools/test.mjs u2l2 --shots --beats 3,4 --fracs 0.2,0.9 --dark
//   node tools/test.mjs u4                   every lesson in unit 4 that has content
//   node tools/test.mjs --page home --width 390 --shots   screenshot a page (home, u2, u2l2, formulas, about)
//   node tools/test.mjs all
// Uses dev.html (sources) by default; --dist tests dist/local/index.html.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { DEV_HTML, DIST_DIR } from './files.mjs';
import { devHtml } from './devpage.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const flag = n => argv.includes('--' + n);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const targets = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && ['beats', 'fracs', 'page', 'width', 'height', 'out', 'wait'].includes(argv[i - 1].slice(2))));
const SHOTS = flag('shots');
const OUT = path.join(ROOT, opt('out', 'tools/shots'));
const fracs = opt('fracs', '0.12,0.88').split(',').map(Number);
const onlyBeats = opt('beats', null) ? opt('beats').split(',').map(Number) : null;
// a private dev page per run, listing the source files present right now (parallel authors add files; nobody needs to rebuild)
const TMP_PAGE = flag('dist') ? null : path.join(ROOT, `.dev-test-${process.pid}.html`);
if (TMP_PAGE) { fs.writeFileSync(TMP_PAGE, devHtml()); process.on('exit', () => { try { fs.rmSync(TMP_PAGE, { force: true }); } catch (e) { } }); ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(sig => process.on(sig, () => process.exit(130))); }
const pageUrl = 'file://' + (TMP_PAGE || path.join(ROOT, DIST_DIR + '/local/index.html'));

async function main() {
  const port = 9300 + Math.floor(Math.random() * 600);
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qmtest-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });
  const cleanup = () => { try { chrome.kill('SIGKILL'); } catch (e) { } try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } };
  process.on('exit', cleanup);
  let list = null;
  for (let i = 0; i < 80 && !list; i++) { await sleep(150); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) { } }
  const page = list && list.find(t => t.type === 'page');
  if (!page) throw new Error('Chrome did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map(); const consoleErrors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; const where = d.url ? ` [in ${String(d.url).split('/').slice(-2).join('/')}:${(d.lineNumber || 0) + 1}]` : ''; consoleErrors.push('exception: ' + (d.exception && d.exception.description || d.text).split('\n').slice(0, 3).join(' | ') + where); }
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push('console.error: ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|narration\.js/.test(m.params.entry.url || '')) consoleErrors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  };
  const send = (method, params) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  const ev = async (expr, await_ = true) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: await_, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text); return r.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
  const width = +opt('width', 1440), height = +opt('height', 1000);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  if (flag('dark') || flag('light')) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: flag('dark') ? 'dark' : 'light' }] });
  const url = pageUrl + (opt('page', null) ? '' : '?test');
  await send('Page.navigate', { url });
  await waitFor(ev, '!!(window.QM && QM.test && document.readyState === "complete")');
  await ev('document.fonts.ready.then(() => true)');
  await sleep(150);
  const shoot = async (file, clip) => {
    const r = await send('Page.captureScreenshot', clip ? { format: 'png', clip: Object.assign({ scale: 1 }, clip), captureBeyondViewport: true } : { format: 'png', captureBeyondViewport: true });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  };
  let totalErr = 0;
  const loadErrs = JSON.parse(await ev('JSON.stringify(QM.loadErrors || [])'));
  const unitsOf = targets.filter(t => t !== 'all').map(t => t.replace(/l\d+$/, ''));
  loadErrs.forEach(e => { const mine = !unitsOf.length || unitsOf.some(u => (e.file || '').includes(u + '.js')) || /^src\/(?!sims)/.test(e.file || '') || /u2l2/.test(e.file || ''); console.log((mine ? 'LOAD ERROR ' : 'note: another unit has a load error ') + JSON.stringify(e)); if (mine) totalErr++; });

  if (opt('page', null)) {
    const pg = opt('page');
    await ev(`QM.test.page(${JSON.stringify(pg)})`);
    await sleep(+opt('wait', 900));
    const h = await ev('Math.min(document.documentElement.scrollHeight, 7000)');
    await send('Emulation.setDeviceMetricsOverride', { width, height: Math.max(height, h), deviceScaleFactor: 1, mobile: width < 600 });
    await sleep(400);
    const sw = await ev('document.documentElement.scrollWidth');
    if (sw > width + 1) { console.log(`  horizontal overflow: scrollWidth ${sw} > ${width}`); totalErr++; }
    const f = path.join(OUT, 'pages', `${pg}-${width}${flag('dark') ? '-dark' : flag('light') ? '-light' : ''}.png`);
    if (SHOTS) { await shoot(f); console.log('  shot', path.relative(ROOT, f)); }
    report(await ev('JSON.stringify(QM.test.errors())'));
    finish(); return;
  }

  let ids = await ev('JSON.stringify(QM.order().filter(id => QM.lessons[id].lecture && QM.lessons[id].lecture.length))');
  ids = JSON.parse(ids);
  const want = targets.includes('all') || !targets.length ? ids : ids.filter(id => targets.some(t => id === t || id.startsWith(t + 'l')));
  if (!want.length) console.log('No matching lessons with content for', targets.join(' '));
  for (const id of want) {
    if (flag('practice')) {
      const res = await ev(`QM.test.practice(${JSON.stringify(id)})`);
      const bad = res.filter(r => !r.ok);
      console.log(`${id}: ${res.length} items checked through the UI, ${bad.length} rejected`);
      bad.forEach(r => { console.log('  REJECTED', r.id, r.type || '', '::', r.msg); totalErr++; });
      totalErr += report(await ev('JSON.stringify(QM.test.errors())'));
      await ev('(QM.runtimeErrors = [], QM.texErrors.length = 0, true)');
      continue;
    }
    const info = await ev(`QM.test.open(${JSON.stringify(id)})`);
    console.log(`${id}: ${info.beats.length} beats, ${info.scenes} scenes, ${(info.total / 60).toFixed(1)} min`);
    for (let i = 0; i < info.beats.length; i++) {
      if (onlyBeats && !onlyBeats.includes(i)) continue;
      for (const fr of fracs) {
        await ev(`QM.test.beat(${i}, ${fr})`);
        await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
        if (SHOTS) await shoot(path.join(OUT, id, `b${String(i).padStart(2, '0')}-${Math.round(fr * 100)}.png`), { x: 0, y: 0, width: 1280, height: 720 });
      }
    }
    // overflow check of stage text: any scene element extending outside 1280x720
    const over = await ev(`(() => { const out = []; document.querySelectorAll('.stage-inner .layer .html *').forEach(el => { if (el instanceof SVGElement || el.closest('.katex')) return; const r = el.getBoundingClientRect(); if (r.width && (r.right > 1281 || r.bottom > 721 || r.left < -1)) out.push((el.className || el.tagName) + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out.slice(0, 5); })()`);
    if (over.length) console.log('  stage overflow (last frame):', over.join(' ; '));
    // sims
    const nSims = await ev(`QM.test.sims(${JSON.stringify(id)}, ${JSON.stringify(flag('dark') ? 'dark' : 'light')})`);
    if (nSims) {
      await sleep(+opt('wait', 1400));
      for (let k = 0; k < nSims; k++) {
        if (SHOTS) {
          // sims pause while off screen (IntersectionObserver), so bring each into view and let it draw first
          await ev(`(document.getElementById('sim-${k}').scrollIntoView({ block: 'center' }), true)`);
          await sleep(k ? 900 : 300);
          const r = await ev(`(() => { const e = document.getElementById('sim-${k}'); const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; })()`);
          await shoot(path.join(OUT, id, `sim${k}-${flag('dark') ? 'dark' : 'light'}.png`), r);
        }
      }
      console.log(`  ${nSims} sim(s) mounted`);
    }
    totalErr += report(await ev('JSON.stringify(QM.test.errors())'));
    await ev('(QM.runtimeErrors = [], QM.texErrors.length = 0, true)');
  }
  function report(json) {
    const e = JSON.parse(json);
    let n = 0;
    e.runtime.forEach(x => { console.log('  RUNTIME', x.where, '::', x.message.split('\n').slice(0, 3).join(' | ')); n++; });
    e.tex.forEach(x => { console.log('  TEX', x.message.slice(0, 120), '::', x.tex.slice(0, 80)); n++; });
    while (consoleErrors.length) { console.log('  CONSOLE', consoleErrors.shift()); n++; }
    return n;
  }
  function finish() { console.log(totalErr ? `\n${totalErr} problem(s) found.` : '\nNo runtime errors.'); ws.close(); cleanup(); process.exit(totalErr ? 1 : 0); }
  if (SHOTS) console.log('screenshots in', path.relative(ROOT, OUT));
  finish();
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(ev, expr) { for (let i = 0; i < 100; i++) { try { if (await ev(expr, false)) return; } catch (e) { } await sleep(100); } throw new Error('timeout waiting for ' + expr); }
main().catch(e => { console.error('test failed:', e.message); process.exit(2); });
