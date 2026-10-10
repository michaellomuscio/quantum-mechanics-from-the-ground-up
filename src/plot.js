/* Canvas plotting in the course chart style: horizontal gridlines only, recessive axes,
   2.5px lines, no dashes, brand stamp bottom-right. Works in page sims and on the lecture stage. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const P = QM.plot = {};
  const U = QM.u;

  P.fonts = {
    tick: s => `500 ${s || 12}px Figtree, system-ui, sans-serif`,
    label: s => `600 ${s || 13}px Urbanist, system-ui, sans-serif`,
    mono: s => `500 ${s || 11}px "IBM Plex Mono", ui-monospace, monospace`,
    stamp: s => `400 ${s || 12}px "Bebas Neue", Impact, sans-serif`,
    body: s => `500 ${s || 16}px Figtree, system-ui, sans-serif`
  };

  // ---------- frames ----------
  P.frame = function (x, y, w, h, xr, yr) {
    const F = { x: x, y: y, w: w, h: h, xr: xr.slice(), yr: yr.slice() };
    F.X = v => x + (v - F.xr[0]) / (F.xr[1] - F.xr[0]) * w;
    F.Y = v => y + h - (v - F.yr[0]) / (F.yr[1] - F.yr[0]) * h;
    F.iX = px => F.xr[0] + (px - x) / w * (F.xr[1] - F.xr[0]);
    F.iY = py => F.yr[0] + (y + h - py) / h * (F.yr[1] - F.yr[0]);
    F.clip = ctx => { ctx.beginPath(); ctx.rect(x, y - 1, w, h + 2); ctx.clip(); };
    F.inside = (px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
    return F;
  };

  // ---------- axes & grid ----------
  P.grid = function (ctx, F, th, o) {
    o = o || {};
    const fs = o.font || 12;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.lineWidth = 1;
    const yt = o.yticks === false ? [] : (o.yticks || QM.num.niceTicks(F.yr[0], F.yr[1], o.ny || 4));
    ctx.font = P.fonts.tick(fs);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    yt.forEach(v => {
      const py = Math.round(F.Y(v)) + 0.5;
      if (py < F.y - 1 || py > F.y + F.h + 1) return;
      ctx.strokeStyle = v === 0 && o.zero !== false ? th.axis : th.grid;
      ctx.beginPath(); ctx.moveTo(F.x, py); ctx.lineTo(F.x + F.w, py); ctx.stroke();
      if (o.ylabels !== false) { ctx.fillStyle = th.fg3; ctx.fillText((o.fmtY || fmtTick)(v), F.x - 8, py); }
    });
    // baseline along the bottom when zero is not inside the range
    if (o.baseline !== false && !(F.yr[0] <= 0 && F.yr[1] >= 0 && yt.indexOf(0) >= 0)) {
      ctx.strokeStyle = th.axis; const py = Math.round(F.y + F.h) + 0.5;
      ctx.beginPath(); ctx.moveTo(F.x, py); ctx.lineTo(F.x + F.w, py); ctx.stroke();
    }
    const xt = o.xticks === false ? [] : (o.xticks || QM.num.niceTicks(F.xr[0], F.xr[1], o.nx || 6));
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = th.fg3;
    xt.forEach(v => {
      const px = F.X(v);
      if (px < F.x - 1 || px > F.x + F.w + 1) return;
      ctx.fillText((o.fmtX || fmtTick)(v), px, F.y + F.h + 7);
    });
    ctx.font = P.fonts.label(fs + 1); ctx.fillStyle = th.fg2;
    if (o.xlabel) { ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(o.xlabel, F.x + F.w / 2, F.y + F.h + 8 + fs + 4); }
    if (o.ylabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(o.ylabel, F.x, F.y - 8); }
    ctx.restore();
  };
  function fmtTick(v) {
    const a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 1000 || a < 0.01) return v.toExponential(0);
    return String(+v.toPrecision(3));
  }
  P.fmtTick = fmtTick;
  P.piTicks = function (a, b, denom) { // ticks in multiples of π/denom with labels
    denom = denom || 1;
    const out = [];
    for (let k = Math.ceil(a / (Math.PI / denom)); k * Math.PI / denom <= b + 1e-9; k++) out.push(k * Math.PI / denom);
    return out;
  };
  P.fmtPi = function (denom) {
    return v => {
      const k = Math.round(v / (Math.PI / (denom || 1)));
      if (k === 0) return '0';
      const g = gcd(Math.abs(k), denom || 1), n = k / g, d = (denom || 1) / g;
      const num = n === 1 ? 'π' : n === -1 ? '−π' : (n < 0 ? '−' : '') + Math.abs(n) + 'π';
      return d === 1 ? num : num + '/' + d;
    };
  };
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  // ---------- marks ----------
  P.path = function (ctx, F, xs, ys, o) {
    o = o || {};
    const n = xs.length;
    const upto = o.upto === undefined ? 1 : U.clamp(o.upto, 0, 1);
    if (upto <= 0) return;
    const last = Math.max(1, Math.floor((n - 1) * upto));
    ctx.save();
    if (o.clip !== false) F.clip(ctx);
    ctx.strokeStyle = o.color || '#A96BDB';
    ctx.lineWidth = o.width || 2.5;
    ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    let pen = false;
    const ylim = Math.abs(F.yr[1] - F.yr[0]) * 50;
    for (let i = 0; i <= last; i++) {
      const y = ys[i];
      if (!isFinite(y) || Math.abs(y) > ylim) { pen = false; continue; }
      const px = F.X(xs[i]), py = F.Y(y);
      if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  };
  P.fn = function (ctx, F, f, o) {
    o = o || {};
    const n = o.n || Math.max(200, Math.round(F.w));
    const a = o.from === undefined ? F.xr[0] : o.from, b = o.to === undefined ? F.xr[1] : o.to;
    const xs = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) { xs[i] = a + (b - a) * i / (n - 1); ys[i] = f(xs[i]); }
    if (o.fill) P.area(ctx, F, xs, ys, { color: o.fillColor || o.color, alpha: (o.fillAlpha === undefined ? 0.22 : o.fillAlpha) * (o.alpha === undefined ? 1 : o.alpha), base: o.base, upto: o.upto });
    P.path(ctx, F, xs, ys, o);
    return { xs: xs, ys: ys };
  };
  P.area = function (ctx, F, xs, ys, o) {
    o = o || {};
    const n = xs.length, base = o.base || 0;
    const upto = o.upto === undefined ? 1 : U.clamp(o.upto, 0, 1);
    if (upto <= 0) return;
    const last = Math.max(1, Math.floor((n - 1) * upto));
    ctx.save();
    if (o.clip !== false) F.clip(ctx);
    ctx.fillStyle = o.color || '#A96BDB';
    ctx.globalAlpha *= o.alpha === undefined ? 0.22 : o.alpha;
    ctx.beginPath();
    ctx.moveTo(F.X(xs[0]), F.Y(base));
    for (let i = 0; i <= last; i++) { const y = isFinite(ys[i]) ? ys[i] : base; ctx.lineTo(F.X(xs[i]), F.Y(y)); }
    ctx.lineTo(F.X(xs[last]), F.Y(base));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  // |ψ|² filled with color encoding the phase of ψ.
  P.phaseArea = function (ctx, F, xs, re, im, o) {
    o = o || {};
    const n = xs.length, scale = o.scale || 1, base = o.base || 0, mode = o.mode || 'dark';
    const upto = o.upto === undefined ? 1 : U.clamp(o.upto, 0, 1);
    const last = Math.max(1, Math.floor((n - 1) * upto));
    ctx.save();
    if (o.clip !== false) F.clip(ctx);
    ctx.globalAlpha *= o.alpha === undefined ? 0.95 : o.alpha;
    const yb = F.Y(base);
    for (let i = 0; i < last; i++) {
      const p = (re[i] * re[i] + im[i] * im[i]) * scale;
      const p2 = (re[i + 1] * re[i + 1] + im[i + 1] * im[i + 1]) * scale;
      if (p < 1e-6 * scale && p2 < 1e-6 * scale) continue;
      const x0 = F.X(xs[i]), x1 = F.X(xs[i + 1]);
      ctx.fillStyle = P.phaseColor(Math.atan2(im[i], re[i]), mode);
      ctx.beginPath();
      ctx.moveTo(x0, yb); ctx.lineTo(x0, F.Y(base + p)); ctx.lineTo(x1 + 0.6, F.Y(base + p2)); ctx.lineTo(x1 + 0.6, yb);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (o.outline !== false) {
      const ys = new Float64Array(n);
      for (let i = 0; i < n; i++) ys[i] = base + (re[i] * re[i] + im[i] * im[i]) * scale;
      P.path(ctx, F, xs, ys, { color: o.outlineColor || (mode === 'dark' ? '#F8F8F8' : '#0A0A0B'), width: o.outlineWidth || 1.5, alpha: 0.9 * (o.alpha === undefined ? 1 : Math.min(1, o.alpha / 0.95)), upto: upto });
    }
  };
  // Potential: gray region from the curve down to the frame floor, with an outline.
  P.potential = function (ctx, F, xs, Vs, th, o) {
    o = o || {};
    const scale = o.scale || 1, off = o.offset || 0, n = xs.length;
    const top = F.yr[1] + (F.yr[1] - F.yr[0]);
    const floorY = o.base === undefined ? F.y + F.h + 2 : F.Y(o.base);
    ctx.save(); F.clip(ctx);
    ctx.fillStyle = o.fill || th.potential; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (o.alpha === undefined ? 0.55 : o.alpha);
    ctx.beginPath(); ctx.moveTo(F.X(xs[0]), floorY);
    for (let i = 0; i < n; i++) { const v = Math.min(top, Vs[i] * scale + off); ctx.lineTo(F.X(xs[i]), F.Y(isFinite(v) ? v : top)); }
    ctx.lineTo(F.X(xs[n - 1]), floorY); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = a0; ctx.strokeStyle = o.line || th.potentialLine; ctx.lineWidth = o.width || 1.5;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const v = Math.min(top, Vs[i] * scale + off); const px = F.X(xs[i]), py = F.Y(isFinite(v) ? v : top); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
    ctx.restore();
  };
  P.vline = function (ctx, F, x, o) { o = o || {}; const px = Math.round(F.X(x)) + 0.5; ctx.save(); ctx.strokeStyle = o.color || '#6B6B73'; ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.lineWidth = o.width || 1; ctx.beginPath(); ctx.moveTo(px, o.y0 === undefined ? F.y : F.Y(o.y0)); ctx.lineTo(px, o.y1 === undefined ? F.y + F.h : F.Y(o.y1)); ctx.stroke(); ctx.restore(); };
  P.hline = function (ctx, F, y, o) { o = o || {}; const py = Math.round(F.Y(y)) + 0.5; ctx.save(); ctx.strokeStyle = o.color || '#6B6B73'; ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.lineWidth = o.width || 1; ctx.beginPath(); ctx.moveTo(o.x0 === undefined ? F.x : F.X(o.x0), py); ctx.lineTo(o.x1 === undefined ? F.x + F.w : F.X(o.x1), py); ctx.stroke(); ctx.restore(); };
  P.dot = function (ctx, x, y, o) { o = o || {}; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.beginPath(); ctx.arc(x, y, o.r || 4, 0, 2 * Math.PI); ctx.fillStyle = o.color || '#A96BDB'; ctx.fill(); if (o.ring !== false) { ctx.lineWidth = o.ringWidth || 1.5; ctx.strokeStyle = o.ring || '#0A0A0B'; ctx.stroke(); } ctx.restore(); };
  P.arrow = function (ctx, x1, y1, x2, y2, o) {
    o = o || {};
    const w = o.width || 2.5, head = o.head || Math.max(8, w * 4);
    const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.strokeStyle = ctx.fillStyle = o.color || '#F8F8F8'; ctx.lineWidth = w; ctx.lineCap = 'round';
    if (len > head * 0.6) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.7, y2 - Math.sin(a) * head * 0.7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
    ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  P.text = function (ctx, s, x, y, o) {
    o = o || {};
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.font = o.font || P.fonts.body(o.size || 16);
    ctx.fillStyle = o.color || '#F8F8F8';
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'alphabetic';
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  P.stamp = function () { };  // canvases carry no watermark

  // ---------- phase colors: a cyclic map built from the brand hues ----------
  const STOPS = {
    dark: ['#a96bdb', '#449acb', '#00a991', '#b78c1f', '#e05c48'],
    light: ['#782bbb', '#3089b9', '#009880', '#ac8208', '#d24f3c']
  };
  const LUT = {};
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function buildLUT(mode) {
    const s = STOPS[mode].map(hex), n = 360, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / n * s.length, k = Math.floor(t), f = t - k;
      const a = s[k % s.length], b = s[(k + 1) % s.length];
      out[i] = 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
    }
    return out;
  }
  P.phaseColor = function (phase, mode) {
    mode = mode === 'light' ? 'light' : 'dark';
    const L = LUT[mode] || (LUT[mode] = buildLUT(mode));
    let i = Math.round(((phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * 360) % 360;
    return L[i];
  };
  // A small phase-wheel legend drawn at (cx, cy)
  P.phaseWheel = function (ctx, cx, cy, r, mode, th) {
    ctx.save();
    for (let i = 0; i < 72; i++) {
      const a0 = i / 72 * 2 * Math.PI, a1 = (i + 1.2) / 72 * 2 * Math.PI;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -a1, -a0); ctx.closePath();
      ctx.fillStyle = P.phaseColor(a0, mode); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.45, 0, 2 * Math.PI); ctx.fillStyle = th ? th.bg : '#0A0A0B'; ctx.fill();
    ctx.restore();
  };

  // ---------- DOM canvas helper (page sims) ----------
  // Creates a DPR-aware canvas filling `parent`. `aspect` = width / height. Calls onResize(w, h).
  P.canvas = function (parent, o) {
    o = o || {};
    const box = document.createElement('div');
    box.className = 'sim-canvas';
    if (o.height) box.style.height = o.height + 'px';
    else box.style.aspectRatio = String(o.aspect || 16 / 9);
    const cv = document.createElement('canvas');
    box.appendChild(cv); parent.appendChild(box);
    const ctx = cv.getContext('2d');
    const view = { canvas: cv, ctx: ctx, box: box, w: 0, h: 0, dpr: 1, onResize: null, _ar: o.height ? null : (o.aspect || 16 / 9) };
    const fit = () => {
      // layout size, not getBoundingClientRect: on the lecture stage the player scales everything with a CSS
      // transform, and drawing coordinates must stay in stage pixels at any player width
      const br = box.getBoundingClientRect();
      const r = { width: box.offsetWidth || br.width, height: box.offsetHeight || br.height };
      const dpr = Math.min(3, (o.pixelRatio ? o.pixelRatio() : root.devicePixelRatio) || 1);
      if (!o.height && o.aspect) { const want = r.width < 560 ? Math.min(o.aspect, o.narrowAspect || 1.3) : o.aspect; if (view._ar !== want) { view._ar = want; box.style.aspectRatio = String(want); return; } }
      const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
      if (w === view.w && h === view.h && dpr === view.dpr) return;
      view.w = w; view.h = h; view.dpr = dpr;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (view.onResize) view.onResize(w, h);
    };
    view.fit = fit;
    view.begin = function () { ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, view.w, view.h); };
    if (root.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(box); view.destroy = () => ro.disconnect(); }
    else { root.addEventListener('resize', fit); view.destroy = () => root.removeEventListener('resize', fit); }
    fit();
    return view;
  };
})(typeof window !== 'undefined' ? window : globalThis);
