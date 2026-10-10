/* Core registry and utilities. Must not touch the DOM at load time (tools/check.mjs runs this in Node). */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};
  QM.units = QM.units || [];
  QM.unitMap = QM.unitMap || {};
  QM.lessons = QM.lessons || {};
  QM.sims = QM.sims || {};
  QM.scenes = QM.scenes || {};
  QM.narrationData = QM.narrationData || {};
  QM.loadErrors = QM.loadErrors || [];

  // ---------- registration ----------
  QM.unit = function (def) {
    if (!def || !def.id) throw new Error('QM.unit needs an id');
    const existing = QM.unitMap[def.id];
    if (existing) { Object.assign(existing, def); return existing; }
    const u = Object.assign({ lessons: [] }, def);
    QM.units.push(u);
    QM.unitMap[u.id] = u;
    return u;
  };

  // Lesson stubs come from content/syllabus.js; unit files merge the full lesson in.
  QM.lesson = function (def) {
    if (!def || !def.id) throw new Error('QM.lesson needs an id');
    const prev = QM.lessons[def.id];
    const merged = Object.assign({}, prev || {}, def);
    if (prev && prev.unit && !def.unit) merged.unit = prev.unit;
    QM.lessons[def.id] = merged;
    if (!prev && merged.unit && QM.unitMap[merged.unit]) {
      const u = QM.unitMap[merged.unit];
      if (u.lessons.indexOf(def.id) < 0) u.lessons.push(def.id);
    }
    return merged;
  };

  QM.sim = function (name, def) { QM.sims[name] = Object.assign({ name: name }, def); return QM.sims[name]; };
  QM.scene = function (type, impl) { QM.scenes[type] = impl; return impl; };

  // Ordered list of lesson ids following the syllabus.
  QM.order = function () {
    const out = [];
    QM.units.forEach(u => u.lessons.forEach(id => { if (QM.lessons[id]) out.push(id); }));
    return out;
  };
  QM.lessonCode = function (id) {
    const l = QM.lessons[id];
    if (!l) return id;
    const u = QM.unitMap[l.unit];
    const idx = u ? u.lessons.indexOf(id) + 1 : 0;
    return (u ? u.num : '?') + '.' + idx;
  };

  // ---------- utilities ----------
  const U = QM.u = {};
  U.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.inv = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
  // Brand easing cubic-bezier(0.22, 1, 0.36, 1) approximated by a quintic ease-out.
  U.ease = t => { t = U.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); };
  U.easeInOut = t => { t = U.clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  U.smooth = (a, b, x) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.fmt = function (v, d) {
    if (v === undefined || v === null || !isFinite(v)) return '—';
    d = d === undefined ? 3 : d;
    const a = Math.abs(v);
    if (a !== 0 && (a < Math.pow(10, -d) || a >= 1e5)) return v.toExponential(Math.max(1, d - 1)).replace('e', '×10^').replace('+', '');
    return v.toFixed(d).replace(/^-0\.(0+)$/, '0.$1');
  };
  U.sig = function (v, s) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    s = s || 3;
    const p = Math.floor(Math.log10(Math.abs(v)));
    if (p >= 5 || p < -3) return v.toExponential(s - 1);
    return v.toFixed(Math.max(0, s - 1 - p));
  };
  U.mmss = function (t) {
    t = Math.max(0, Math.round(t || 0));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  };
  U.hash = function (str) { // FNV-1a 32-bit, hex
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  U.words = s => (String(s).trim().match(/\S+/g) || []).length;
  U.rng = function (seed) { // mulberry32
    let a = (seed >>> 0) || 1;
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  U.debounce = function (fn, ms) { let id; return function () { const a = arguments, s = this; clearTimeout(id); id = setTimeout(() => fn.apply(s, a), ms); }; };
  U.esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Narration text: a beat's `say` is a string (segments split on " | ") or an array of strings.
  U.segments = function (say) {
    if (!say) return [];
    if (Array.isArray(say)) return say.map(s => String(s).trim()).filter(Boolean);
    return String(say).split(/\s+\|\s+/).map(s => s.trim()).filter(Boolean);
  };
  // Seconds of narration estimated from word count (Kokoro af_heart at 1.0 ≈ 2.75 words/s).
  U.estSeconds = s => Math.max(1.3, U.words(s) / 2.45); // Kokoro af_heart at speed 0.9

  // ---------- storage (per-viewer convenience only) ----------
  const KEY = 'qm-course-v1';
  QM.store = {
    _mem: null,
    load() {
      if (this._mem) return this._mem;
      let data = null;
      try { data = JSON.parse(root.localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
      this._mem = data && typeof data === 'object' ? data : { lessons: {}, last: null };
      if (!this._mem.lessons) this._mem.lessons = {};
      return this._mem;
    },
    save() { try { root.localStorage.setItem(KEY, JSON.stringify(this._mem)); } catch (e) { /* storage unavailable */ } },
    lesson(id) { const d = this.load(); if (!d.lessons[id]) d.lessons[id] = { watched: 0, problems: {}, tasks: {}, done: false }; return d.lessons[id]; },
    update(id, fn) { const l = this.lesson(id); fn(l); this.save(); return l; },
    setLast(id) { const d = this.load(); d.last = id; this.save(); },
    reset() { this._mem = { lessons: {}, last: null }; this.save(); }
  };

  // ---------- color system ----------
  // Series order validated for CVD separation and contrast (see tools/palette_fit.mjs):
  // purple, teal, coral, sky, gold. Dark steps are used on the lecture stage.
  QM.palette = {
    dark: { bg: '#0A0A0B', panel: '#131315', fg: '#F8F8F8', fg2: '#B8B8BF', fg3: '#8B8B93', grid: '#232327', axis: '#4A4A52', potential: '#3A3A42', potentialLine: '#8B8B93',
      purple: '#a96bdb', teal: '#00a991', coral: '#e05c48', sky: '#449acb', gold: '#b78c1f', slate: '#7C8B9C', white: '#F8F8F8', soft: '#C49AE8', good: '#4CC48E', bad: '#EF7A68', accent: '#A96BDB', brand: '#7B2FBE' },
    light: { bg: '#FFFFFF', panel: '#F8F8F8', fg: '#0A0A0B', fg2: '#5F5F67', fg3: '#85858D', grid: '#E2E2E6', axis: '#9A9AA2', potential: '#E2E2E6', potentialLine: '#85858D',
      purple: '#782bbb', teal: '#009880', coral: '#d24f3c', sky: '#3089b9', gold: '#ac8208', slate: '#5A6B7E', white: '#0A0A0B', soft: '#7B2FBE', good: '#17784F', bad: '#B3392A', accent: '#7B2FBE', brand: '#7B2FBE' }
  };
  QM.seriesOrder = ['purple', 'teal', 'coral', 'sky', 'gold'];
  QM.themeMode = function () {
    if (typeof document === 'undefined') return 'light';
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  QM.colors = mode => QM.palette[mode || QM.themeMode()];
  QM.col = function (name, mode) {
    if (!name) return QM.colors(mode).purple;
    if (name[0] === '#' || name.startsWith('rgb')) return name;
    const c = QM.colors(mode)[name];
    return c || name;
  };
})(typeof window !== 'undefined' ? window : globalThis);
