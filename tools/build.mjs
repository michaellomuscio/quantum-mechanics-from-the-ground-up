// node tools/build.mjs            → writes dev.html (loads sources) and dist/local + dist/artifact (everything inlined)
// node tools/build.mjs --dev-only → writes dev.html only
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { CSS, VENDOR_JS, ENGINE_JS, SIM_JS, CONTENT_JS, NARRATION_JS, DEV_HTML, DIST_DIR, AUDIO_DIR, AUDIO_DIR_ARTIFACT, RELEASE_JSON, TITLE } from './files.mjs';
import { devHtml, ERR_HOOK, BOOT } from './devpage.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const exists = f => fs.existsSync(path.join(ROOT, f));
const DESC = 'An interactive introductory course in quantum mechanics: narrated lectures, simulations, worked examples, and problem sets.';
fs.writeFileSync(path.join(ROOT, DEV_HTML), devHtml());
if (process.argv.includes('--dev-only')) { console.log('wrote ' + DEV_HTML); process.exit(0); }

// ---------- inlined build ----------
function katexCss() {
  let css = rd('vendor/katex/katex.min.css');
  css = css.replace(/src:url\(fonts\/([^)]+?\.woff2)\) format\("woff2"\)(?:,url\([^)]+\) format\("[^"]+"\))*/g, (m, f) => {
    const b64 = fs.readFileSync(path.join(ROOT, 'vendor/katex/fonts', f)).toString('base64');
    return `src:url(data:font/woff2;base64,${b64}) format("woff2")`;
  });
  return css;
}
const safeScript = s => s.replace(/<\/script/gi, '<\\/script');
function bundle() {
  const css = [rd('vendor/fonts/fonts-inline.css'), katexCss(), rd('src/styles.css')].join('\n');
  const parts = [];
  // edition 2 ships released lessons only: leave out content files with none of them, and drafts that do not parse yet
  const released = RELEASE_JSON && exists(RELEASE_JSON) ? JSON.parse(rd(RELEASE_JSON)) : null;
  const idsIn = src => [...src.matchAll(/\bid:\s*'([a-z]+\d*l\d+)'/g)].map(m => m[1]);
  for (const f of [...VENDOR_JS, ...ENGINE_JS, ...SIM_JS, ...CONTENT_JS]) {
    const src = rd(f);
    const draft = released && /^(content2|src\/sims2)\//.test(f) && !/syllabus\.js$/.test(f);
    const mine = draft && f.startsWith('content2/') ? idsIn(src).filter(id => released.includes(id)) : [];
    if (draft && f.startsWith('content2/') && !mine.length) { console.log('  (not shipped yet: ' + f + ')'); continue; }
    if (draft) {
      try { new vm.Script(src, { filename: f }); }
      catch (e) {
        if (mine.length) throw new Error(f + ' holds released lessons (' + mine.join(', ') + ') but does not parse: ' + e.message);
        console.log('  (skipped, does not parse yet: ' + f + ')'); continue;
      }
    }
    parts.push({ f, src });
  }
  // published audio uses .mp4 (same MPEG-4 audio bytes as .m4a; .mp4 is the served media type)
  if (exists(NARRATION_JS)) parts.push({ f: NARRATION_JS, src: rd(NARRATION_JS).replace(/\.m4a"/g, '.mp4"') });
  // edition 2 ships only released lessons; the rest become "Soon" stubs (their syllabus entry stays)
  if (RELEASE_JSON && exists(RELEASE_JSON)) {
    const keep = JSON.parse(rd(RELEASE_JSON));
    parts.push({ f: 'release', src: `(function(){var keep=${JSON.stringify(keep)};Object.keys(QM.lessons).forEach(function(id){if(keep.indexOf(id)<0){var l=QM.lessons[id];['lecture','explore','examples','problems','keyIdeas','equations','terms','objectives','summary'].forEach(function(k){delete l[k];});}});})();` });
  }
  // each file in its own <script> so one failure cannot take the rest down
  const scripts = parts.map(p => `<script data-src="${p.f}">\n${safeScript(p.src)}\n</script>`).join('\n');
  return { css, scripts };
}
const { css, scripts } = bundle();
const head = `<title>${TITLE}</title>\n<meta name="description" content="${DESC}">\n<style>\n${css}\n</style>\n<script>${ERR_HOOK}</script>`;
const body = `<div id="app"></div>\n${scripts}\n<script>${BOOT}</script>`;

for (const d of [DIST_DIR + '/local', DIST_DIR + '/artifact']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
const local = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${head}\n</head><body>\n${body}\n</body></html>\n`;
fs.writeFileSync(path.join(ROOT, DIST_DIR, 'local/index.html'), local);
// the Artifact host supplies doctype/head/body
fs.writeFileSync(path.join(ROOT, DIST_DIR, 'artifact/index.html'), `${head}\n${body}\n`);
// audio next to the page
// local build: full-quality audio; artifact build: the compact copy when one exists (edition 2)
const keepIds = RELEASE_JSON && exists(RELEASE_JSON) ? JSON.parse(rd(RELEASE_JSON)) : null;
let nAudio = 0;
for (const [src, dst] of [[AUDIO_DIR, DIST_DIR + '/local/audio'], [AUDIO_DIR_ARTIFACT, DIST_DIR + '/artifact/audio']]) {
  const from = path.join(ROOT, src), to = path.join(ROOT, dst);
  fs.mkdirSync(to, { recursive: true });
  for (const old of fs.readdirSync(to)) fs.rmSync(path.join(to, old));
  if (!fs.existsSync(from)) continue;
  for (const f of fs.readdirSync(from)) if (f.endsWith('.m4a') && (!keepIds || keepIds.includes(f.replace(/\.m4a$/, '')))) { fs.copyFileSync(path.join(from, f), path.join(to, f.replace(/\.m4a$/, '.mp4'))); if (dst.endsWith('local/audio')) nAudio++; }
}
const mb = n => (n / 1048576).toFixed(2) + ' MB';
console.log(DEV_HTML + ', ' + DIST_DIR + '/local/index.html (' + mb(local.length) + '), ' + DIST_DIR + '/artifact/index.html, audio files:', nAudio);
