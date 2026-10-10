// Build vendor/fonts/fonts-inline.css: latin-subset @font-face blocks with woff2 inlined as data URIs.
import fs from 'node:fs';
const css = fs.readFileSync(process.argv[2], 'utf8');
const blocks = css.split(/(?=\/\* [a-z-]+ \*\/)/).filter(b => b.startsWith('/* latin */'));
const cache = new Map();
let out = '/* Brand fonts (Google Fonts, OFL), latin subset, inlined for offline use */\n';
for (const b of blocks) {
  const url = b.match(/url\((https:[^)]+)\)/)[1];
  if (!cache.has(url)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('fetch failed ' + url);
    cache.set(url, Buffer.from(await res.arrayBuffer()).toString('base64'));
  }
  out += b.replace('/* latin */', '').replace(/url\([^)]+\) format\('woff2'\)/, `url(data:font/woff2;base64,${cache.get(url)}) format('woff2')`).trim() + '\n';
}
fs.writeFileSync(process.argv[3], out);
console.log('faces', blocks.length, 'unique files', cache.size, 'bytes', out.length);
