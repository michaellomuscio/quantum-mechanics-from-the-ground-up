// Single source of truth for load order (dev pages, build, check, test).
// Edition 2 (content2/, src/sims2/, audio2/, dev2.html, dist2/) is the default; COURSE=v1 selects edition 1.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const V2_ID = /^(s0|m\d|p1|q\d)(l\d+)?$/;
// edition 2 is the course; COURSE=v1 (or an edition-1 lesson id such as u2l2) selects the earlier 48-lesson draft
const V1_ID = /^u\d(l\d+)?$/;
export const EDITION = process.env.COURSE === 'v1' || (process.env.COURSE !== 'v2' && process.argv.slice(2).some(a => V1_ID.test(a))) ? 'v1' : 'v2';
const V2 = EDITION === 'v2';
const listJs = dir => (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.js') && f !== 'syllabus.js').sort().map(f => `${dir}/${f}`) : []);

export const CSS = ['vendor/fonts/fonts-inline.css', 'vendor/katex/katex.min.css', 'src/styles.css'];
export const VENDOR_JS = ['vendor/katex/katex.min.js'];
export const ENGINE_JS = ['src/core.js', 'src/md.js', 'src/num.js', 'src/plot.js', 'src/ui.js', 'src/scenes.js', 'src/player.js', 'src/practice.js', 'src/app.js'];
export const UNITS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
// edition-1 sims stay loaded in edition 2: they are reused
const SIMS_V1 = ['src/sims/core.js', ...UNITS.map(n => `src/sims/u${n}.js`)];
export const SIM_JS = V2 ? [...SIMS_V1, ...listJs('src/sims2')] : SIMS_V1;
export const CONTENT_JS = V2 ? ['content2/syllabus.js', ...listJs('content2')] : ['content/syllabus.js', 'content/u2l2.js', ...UNITS.map(n => `content/u${n}.js`)];
export const AUDIO_DIR = V2 ? 'audio2' : 'audio';
// edition 2 also keeps a compact HE-AAC copy of the narration for the artifact (size cap); the local build uses full quality
export const AUDIO_DIR_ARTIFACT = V2 && fs.existsSync(path.join(ROOT, 'audio2c')) ? 'audio2c' : AUDIO_DIR;
// lessons cleared for release (edition 2): others ship as "Soon" stubs until they are finished and narrated
export const RELEASE_JSON = V2 ? 'tools/release_v2.json' : null;
export const NARRATION_JS = `${AUDIO_DIR}/narration.js`;
export const DEV_HTML = V2 ? 'dev2.html' : 'dev.html';
export const DIST_DIR = V2 ? 'dist2' : 'dist';
export const NARR_SRC = V2 ? 'tools/build/narration_src_v2.json' : 'tools/build/narration_src.json';
export const TITLE = V2 ? 'Quantum Mechanics from the Ground Up' : 'Quantum Mechanics in 48 Lessons';
