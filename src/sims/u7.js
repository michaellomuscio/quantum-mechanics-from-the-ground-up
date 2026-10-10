/* Unit 7 simulations: partialWaves, born.
   Also exposes QM.u7, the scattering helpers shared by these sims and the Unit 7 lecture scenes:
   spherical Bessel functions, Legendre polynomials, phase shifts, partial-wave amplitudes, Born amplitudes.
   Natural units ħ = m = 1. Lengths in partialWaves are in units of the target radius a. No DOM work at load time. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const X = QM.u7 = {};

  // ======================================================================
  // Spherical Bessel functions j_l(x) and n_l(x), l = 0..L, for x > 0.
  // Convention: j_0 = sin x / x, n_0 = −cos x / x (so n_l is y_l in scipy’s naming).
  //  n_l: upward recurrence n_{l+1} = (2l+1)/x n_l − n_{l−1}, stable because n_l grows with l.
  //  j_l: upward recurrence only where it is stable (x > L); otherwise Miller’s downward recurrence,
  //       normalized to j_0 or j_1, and the power series for small x.
  // ======================================================================
  function sphj(L, x, out) {
    const M = Math.max(L, 1);
    const j = out && out.length > M ? out : new Float64Array(M + 1);
    if (x === 0) { j.fill(0); j[0] = 1; return j; }
    if (x < 0.5) {
      // j_l(x) = x^l/(2l+1)!! · Σ_k (−x²/2)^k / (k! (2l+3)(2l+5)…(2l+2k+1))
      const y = -0.5 * x * x;
      let pref = 1;
      for (let l = 0; l <= M; l++) {
        if (l > 0) pref *= x / (2 * l + 1);
        let term = 1, sum = 1;
        for (let k = 1; k < 40; k++) { term *= y / (k * (2 * l + 2 * k + 1)); sum += term; if (Math.abs(term) < 1e-17 * Math.abs(sum)) break; }
        j[l] = pref * sum;
      }
      return j;
    }
    const s = Math.sin(x), c = Math.cos(x);
    const j0 = s / x, j1 = s / (x * x) - c / x;
    if (x > M + 1) {
      j[0] = j0; j[1] = j1;
      for (let l = 1; l < M; l++) j[l + 1] = (2 * l + 1) / x * j[l] - j[l - 1];
      return j;
    }
    const top = Math.max(M, Math.ceil(x));
    const start = top + 16 + Math.ceil(Math.sqrt(40 * top));
    let jp = 0, jc = 1e-30;            // j_{l+1}, j_l (unnormalized)
    for (let l = start; l > 0; l--) {
      const jm = (2 * l + 1) / x * jc - jp;
      jp = jc; jc = jm;                 // now jc = j_{l-1}
      if (l - 1 <= M) j[l - 1] = jc;
      if (Math.abs(jc) > 1e250) {       // rescale to avoid overflow; the ratio is all that matters
        jc *= 1e-250; jp *= 1e-250;
        for (let k = l - 1; k <= M; k++) j[k] *= 1e-250;
      }
    }
    const f = Math.abs(j0) >= Math.abs(j1) ? j0 / j[0] : j1 / j[1];
    for (let l = 0; l <= M; l++) j[l] *= f;
    return j;
  }
  function sphn(L, x, out) {
    const M = Math.max(L, 1);
    const n = out && out.length > M ? out : new Float64Array(M + 1);
    const s = Math.sin(x), c = Math.cos(x);
    n[0] = -c / x; n[1] = -c / (x * x) - s / x;
    for (let l = 1; l < M; l++) n[l + 1] = (2 * l + 1) / x * n[l] - n[l - 1];
    return n;
  }
  // values and derivatives: j_l′ = j_{l−1} − (l+1) j_l / x, j_0′ = −j_1 (same for n)
  function sphjn(L, x) {
    const j = sphj(L + 1, x), n = sphn(L + 1, x);
    const jp = new Float64Array(L + 1), np = new Float64Array(L + 1);
    jp[0] = -j[1]; np[0] = -n[1];
    for (let l = 1; l <= L; l++) { jp[l] = j[l - 1] - (l + 1) * j[l] / x; np[l] = n[l - 1] - (l + 1) * n[l] / x; }
    return { j: j, n: n, jp: jp, np: np };
  }
  X.sphj = sphj; X.sphn = sphn; X.sphjn = sphjn;

  // Legendre polynomials P_0..P_L at c = cos θ
  function legendreAll(L, c, out) {
    const p = out && out.length > L ? out : new Float64Array(Math.max(L, 1) + 1);
    p[0] = 1; if (L >= 1) p[1] = c;
    for (let l = 1; l < L; l++) p[l + 1] = ((2 * l + 1) * c * p[l] - l * p[l - 1]) / (l + 1);
    return p;
  }
  X.legendreAll = legendreAll;

  // reduce an angle to (−π/2, π/2]; the phase shift is defined modulo π
  function principal(d) { d = d % PI; if (d > PI / 2) d -= PI; if (d <= -PI / 2) d += PI; return d; }
  X.principal = principal;

  // ======================================================================
  // Phase shifts (modulo π) for a hard sphere of radius a = 1 and for an attractive square well of
  // radius 1 and strength z0 = a√(2mV0)/ħ. Units: lengths in a, so k means ka.
  //  hard:  tan δ_l = j_l(ka) / n_l(ka)
  //  well:  tan δ_l = [k j_l′(ka) j_l(Ka) − K j_l′(Ka) j_l(ka)] / [k n_l′(ka) j_l(Ka) − K j_l′(Ka) n_l(ka)],  K = √(k² + z0²)
  // ======================================================================
  X.lmaxFor = ka => Math.min(60, Math.ceil(ka + 4 * Math.cbrt(Math.max(ka, 1)) + 6));
  function shiftsHard(ka, L) {
    const j = sphj(L, ka), n = sphn(L, ka), d = new Float64Array(L + 1);
    for (let l = 0; l <= L; l++) d[l] = principal(Math.atan2(j[l], n[l]));
    return d;
  }
  function shiftsWell(ka, z0, L) {
    const K = Math.sqrt(ka * ka + z0 * z0), A = sphjn(L, ka), B = sphjn(L, K), d = new Float64Array(L + 1);
    for (let l = 0; l <= L; l++) {
      const num = ka * A.jp[l] * B.j[l] - K * B.jp[l] * A.j[l];
      const den = ka * A.np[l] * B.j[l] - K * B.jp[l] * A.n[l];
      d[l] = principal(Math.atan2(num, den));
    }
    return d;
  }
  X.shiftsHard = shiftsHard; X.shiftsWell = shiftsWell;
  X.shifts = (kind, ka, z0, L) => (kind === 'well' ? shiftsWell(ka, z0, L) : shiftsHard(ka, L));
  // number of bound states with angular momentum l in the well (a new one appears when j_{l−1}(z0) = 0)
  X.boundCount = function (z0, l) {
    if (l === 0) return Math.floor(z0 / PI + 0.5);
    const n = Math.max(240, Math.ceil(z0 * 60));
    let count = 0, prev = 1;
    for (let i = 1; i <= n; i++) { const v = sphj(l - 1, z0 * i / n)[l - 1]; if (v * prev < 0) count++; if (v !== 0) prev = v; }
    return count;
  };
  // continuous branch of a phase shift along a grid, refining wherever it changes by more than ~0.35 rad
  function unwrapCurve(xs, ps, fn, start) {
    const ox = [xs[0]], oy = [start];
    const near = (p, ref) => p + PI * Math.round((ref - p) / PI);
    function seg(xa, ya, xb, pb, depth) {
      const yb = near(pb, ya);
      if (Math.abs(yb - ya) > 0.35 && depth < 14) {
        const xm = 0.5 * (xa + xb), ym = seg(xa, ya, xm, fn(xm), depth + 1);
        return seg(xm, ym, xb, pb, depth + 1);
      }
      ox.push(xb); oy.push(yb);
      return yb;
    }
    let y = start;
    for (let i = 1; i < xs.length; i++) y = seg(xs[i - 1], y, xs[i], ps[i], 0);
    return { x: ox, y: oy };
  }
  X.unwrapCurve = unwrapCurve;
  // δ_l(ka) for l = 0..L on [ka0, ka1], continuous, with δ_l(0⁺) = N_l π (Levinson’s theorem)
  X.phaseCurves = function (kind, z0, ka0, ka1, n, L) {
    const xs = N.linspace(ka0, ka1, n), all = [];
    for (let i = 0; i < n; i++) all.push(X.shifts(kind, xs[i], z0, L));
    const curves = [];
    for (let l = 0; l <= L; l++) {
      const Nl = kind === 'well' ? X.boundCount(z0, l) : 0;
      const ps = all.map(d => d[l]);
      curves.push(unwrapCurve(xs, ps, x => X.shifts(kind, x, z0, l)[l], Nl * PI + ps[0]));
    }
    return curves;
  };
  // value of a continuous curve at x, snapped to the branch of the principal value p
  X.onBranch = function (cv, x, p) {
    const xs = cv.x, ys = cv.y;
    let i = 1; while (i < xs.length - 1 && xs[i] < x) i++;
    const t = U.clamp((x - xs[i - 1]) / ((xs[i] - xs[i - 1]) || 1), 0, 1), ref = ys[i - 1] + t * (ys[i] - ys[i - 1]);
    return p + PI * Math.round((ref - p) / PI);
  };
  // partial cross sections σ_l / πa² and their total
  X.sigmaParts = function (d, ka) {
    const parts = new Float64Array(d.length);
    let tot = 0;
    for (let l = 0; l < d.length; l++) { const s = Math.sin(d[l]); parts[l] = 4 * (2 * l + 1) * s * s / (ka * ka); tot += parts[l]; }
    return { parts: parts, total: tot };
  };
  // k f(θ) = Σ (2l+1) e^{iδ_l} sin δ_l P_l(cos θ), returned as [re, im]
  X.kf = function (d, c, Pbuf) {
    const L = d.length - 1, p = legendreAll(L, c, Pbuf);
    let re = 0, im = 0;
    for (let l = 0; l <= L; l++) { const s = Math.sin(d[l]), w = (2 * l + 1) * s * p[l]; re += w * Math.cos(d[l]); im += w * s; }
    return [re, im];
  };
  X.hardSigma = ka => X.sigmaParts(shiftsHard(ka, X.lmaxFor(ka)), ka).total;

  // ---------------------------------------------------------------- drawing helpers
  const LCOL = ['purple', 'teal', 'coral', 'sky', 'gold', 'slate'];
  function lab(ctx, t, x, y, fs, col, align, a) { P.text(ctx, t, x, y, { font: P.fonts.label(fs), color: col, align: align || 'left', alpha: a }); }
  function mono(ctx, t, x, y, fs, col, align, a) { P.text(ctx, t, x, y, { font: P.fonts.mono(fs), color: col, align: align || 'left', alpha: a }); }
  // spread labels vertically so none collide; items: [{y, ...}] sorted in place, returns them
  function spread(items, gap, lo, hi) {
    items.sort((a, b) => a.y - b.y);
    for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + gap);
    if (items.length && items[items.length - 1].y > hi) { items[items.length - 1].y = hi; for (let i = items.length - 2; i >= 0; i--) items[i].y = Math.min(items[i].y, items[i + 1].y - gap); }
    if (items.length && items[0].y < lo) { items[0].y = lo; for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + gap); }
    return items;
  }
  X.spread = spread;

  // ======================================================================
  // partialWaves — phase shifts, partial and total cross sections, and the angular distribution
  // for a hard sphere or an attractive square well. Lengths in units of the radius a.
  // cfg: { kind: 'hard'|'well', ka, z0, parts, kaMax, animate, drive(T, s) → params (stage) }
  // set({ kind, ka, z0, parts })
  // ======================================================================
  QM.sim('partialWaves', {
    title: 'Partial waves and phase shifts',
    tag: 'SCATTERING',
    mount(env, cfg) {
      const st = { kind: cfg.kind || 'hard', ka: cfg.ka !== undefined ? cfg.ka : 1, z0: cfg.z0 !== undefined ? cfg.z0 : 3, parts: cfg.parts !== false, anim: !!cfg.animate };
      const KA0 = 0.01, KA1 = cfg.kaMax || 10, LALL = X.lmaxFor(KA1), LSHOW = 5;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let curves = null, sig = null, key = '';
      const Pbuf = new Float64Array(LALL + 2);
      function build() {
        const k = st.kind + ':' + (st.kind === 'well' ? st.z0.toFixed(4) : '');
        if (k === key) return;
        key = k;
        curves = X.phaseCurves(st.kind, st.z0, KA0, KA1, 900, LALL);
        // total and partial cross sections on the union of the refined points of the low-l curves
        const xs = new Set();
        for (let l = 0; l <= Math.min(LSHOW, LALL); l++) curves[l].x.forEach(x => xs.add(x));
        const arr = Array.from(xs).sort((a, b) => a - b);
        sig = { x: arr, total: [], parts: [] };
        for (let l = 0; l <= LSHOW; l++) sig.parts.push([]);
        arr.forEach(x => {
          const L = X.lmaxFor(x), d = X.shifts(st.kind, x, st.z0, L), s = X.sigmaParts(d, x);
          sig.total.push(s.total);
          for (let l = 0; l <= LSHOW; l++) sig.parts[l].push(l <= L ? s.parts[l] : 0);
        });
      }
      // controls
      const ctl = env.controls;
      let sKa = null, sZ = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Target', options: [['hard', 'Hard sphere'], ['well', 'Attractive well']], value: st.kind, onChange: v => { st.kind = v; sync(); } });
        sKa = UI.slider(ctl, { label: 'Energy, as $ka$', min: 0.02, max: KA1, step: 0.01, value: st.ka, fmt: v => v.toFixed(2), onInput: v => { st.ka = v; } });
        sZ = UI.slider(ctl, { label: 'Well strength $z_0 = a\\sqrt{2mV_0}/\\hbar$', min: 0.2, max: 12, step: 0.01, value: st.z0, fmt: v => v.toFixed(2), onInput: v => { st.z0 = v; } });
        UI.toggle(ctl, { label: 'Partial cross sections $\\sigma_l$', value: st.parts, onChange: v => { st.parts = v; } });
        UI.toggle(ctl, { label: 'Sweep the energy', value: st.anim, onChange: v => { st.anim = v; } });
        UI.msg(ctl, 'Left: the phase shifts $\\delta_l$ and the cross section $\\sigma$ (in units of the classical $\\pi a^2$) against $ka$, with your energy marked in gold. Right: the angular distribution $|f(\\theta)|^2$ for a beam coming from the left, and the share of $\\sigma$ carried by each $l$.');
        UI.legend(env.legendEl, LCOL.map((cn, l) => ({ label: '$l = ' + l + '$', color: QM.col(cn) })).concat([{ label: 'total $\\sigma$', color: QM.col('fg') }]));
      }
      function sync() { if (sZ) sZ.el.hidden = st.kind !== 'well'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'ka', label: '$ka$' }, { key: 'd0', label: '$\\delta_0$' }, { key: 'd1', label: '$\\delta_1$' }, { key: 'd2', label: '$\\delta_2$' },
        { key: 's', label: '$\\sigma/\\pi a^2$' }, { key: 's0', label: 'share from $l = 0$' }, { key: 'nl', label: '99% of $\\sigma$ from' }]);
      const deg = d => (d * 180 / PI).toFixed(1) + '°';
      function draw() {
        build();
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const ka = U.clamp(st.ka, KA0, KA1), L = X.lmaxFor(ka);
        const pr = X.shifts(st.kind, ka, st.z0, L);
        const d = Array.from(pr, (p, l) => (l <= LALL ? X.onBranch(curves[l], ka, p) : p));
        const sp = X.sigmaParts(pr, ka);
        // ---- layout
        const lw = Math.round(w * 0.58), padL = Math.round(fs * 3.4), top = Math.round(fs * 2.1), bot = Math.round(fs * 2.9);
        const gap = Math.round(fs * (stage ? 3.0 : 3.6)), colH = hh - top - bot, hA = Math.round((colH - gap) * 0.5);
        const A = P.frame(padL, top, lw - padL - fs * 3.2, hA, [0, KA1], [0, 1]);
        // phase-shift range in units of π
        let lo = 0, hi = 0;
        for (let l = 0; l <= LSHOW; l++) curves[l].y.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
        lo = Math.floor(lo / (PI / 2) - 0.15) * PI / 2; hi = Math.ceil(hi / (PI / 2) + 0.15) * PI / 2;
        if (hi - lo < PI) hi = lo + PI;
        A.yr = [lo, hi];
        const step = hi - lo > 4 * PI ? PI : PI / 2;
        const yt = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) yt.push(v);
        P.grid(ctx, A, c, { font: fs, nx: 5, yticks: yt, fmtY: P.fmtPi(2) });
        lab(ctx, 'Phase shift δ for each l', A.x, A.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        const ends = [];
        for (let l = LSHOW; l >= 0; l--) {
          const col = c[LCOL[l]];
          P.path(ctx, A, curves[l].x, curves[l].y, { color: col, width: stage ? 2.5 : 2 });
          ends.push({ y: A.Y(curves[l].y[curves[l].y.length - 1]), t: 'l=' + l, col: col });
        }
        spread(ends, fs + 2, A.y + fs * 0.5, A.y + A.h - fs * 0.3).forEach(e => mono(ctx, e.t, A.x + A.w + 8, e.y + fs * 0.35, fs - 1, e.col));
        // ---- cross sections
        const B = P.frame(padL, A.y + A.h + gap, A.w, colH - hA - gap, [0, KA1], [0, 1]);
        let smax = 0;
        for (let i = 0; i < sig.x.length; i++) if (sig.x[i] > 0.15) smax = Math.max(smax, sig.total[i]);
        smax = st.kind === 'hard' ? 4.6 : Math.min(Math.max(smax * 1.08, 4.6), 80);
        B.yr = [0, smax];
        P.grid(ctx, B, c, { font: fs, nx: 5, ny: 4 });
        lab(ctx, 'Cross section σ / πa²', B.x, B.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        mono(ctx, 'ka', B.x + B.w, B.y + B.h + fs * 2.6, fs, c.fg2, 'right');
        if (st.kind === 'hard') {
          [[4, '4πa²'], [2, '2πa²'], [1, 'πa²']].forEach(([v, t]) => { P.hline(ctx, B, v, { color: c.fg3, width: 1, alpha: 0.8 }); mono(ctx, t, B.x + B.w + 8, B.Y(v) + fs * 0.35, fs - 1, c.fg3); });
        } else {
          [0, 1].forEach(l => P.fn(ctx, B, x => 4 * (2 * l + 1) / (x * x), { from: 0.05, to: KA1, color: c[LCOL[l]], width: 1, alpha: 0.4 }));
          P.hline(ctx, B, 1, { color: c.fg3, width: 1, alpha: 0.8 });
          mono(ctx, 'πa²', B.x + B.w + 8, B.Y(1) + fs * 0.35, fs - 1, c.fg3);
        }
        if (st.parts) for (let l = LSHOW; l >= 0; l--) P.path(ctx, B, sig.x, sig.parts[l], { color: c[LCOL[l]], width: stage ? 1.8 : 1.4, alpha: 0.9 });
        P.path(ctx, B, sig.x, sig.total, { color: c.fg, width: stage ? 3 : 2.5 });
        // current energy
        [A, B].forEach(F => P.vline(ctx, F, ka, { color: c.gold, width: 1.5 }));
        for (let l = 0; l <= LSHOW; l++) P.dot(ctx, A.X(ka), A.Y(d[l]), { r: stage ? 5 : 4, color: c[LCOL[l]], ring: c.bg });
        P.dot(ctx, B.X(ka), B.Y(Math.min(sp.total, smax)), { r: stage ? 6 : 4.5, color: c.fg, ring: c.bg });
        mono(ctx, 'ka = ' + ka.toFixed(2), A.x + A.w, A.y - Math.round(fs * 0.8), fs, c.gold, 'right');
        // ---- angular distribution (polar), beam from the left
        const rx = lw + Math.round(fs * 1.6), rw = w - rx - fs;
        const Rp = Math.min(rw * 0.42, (colH * 0.56) / 2);
        const pcx = rx + rw / 2 + fs * 0.6, pcy = top + Rp + fs * 0.6;
        const n = 181, rs = new Float64Array(n);
        let fmax = 0;
        for (let i = 0; i < n; i++) { const th = PI * i / (n - 1), z = X.kf(pr, Math.cos(th), Pbuf); rs[i] = (z[0] * z[0] + z[1] * z[1]) / (ka * ka); fmax = Math.max(fmax, rs[i]); }
        lab(ctx, 'Angular distribution |f(θ)|²', rx, top - Math.round(fs * 0.8), fs + 1, c.fg2);
        ctx.save();
        ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
        [0.5, 1].forEach(f => { ctx.beginPath(); ctx.arc(pcx, pcy, Rp * f, 0, 2 * PI); ctx.stroke(); });
        ctx.strokeStyle = c.axis; ctx.beginPath(); ctx.moveTo(pcx - Rp - fs, pcy); ctx.lineTo(pcx + Rp + fs * 0.5, pcy); ctx.stroke();
        ctx.restore();
        P.arrow(ctx, pcx - Rp - fs * 3.4, pcy, pcx - Rp - fs * 0.6, pcy, { color: c.fg2, width: stage ? 2.5 : 2, head: stage ? 11 : 8 });
        mono(ctx, 'beam', pcx - Rp - fs * 3.4, pcy - fs * 0.7, fs - 1, c.fg3);
        if (st.kind === 'hard' && 0.25 / fmax > 0.06) { ctx.save(); ctx.strokeStyle = c.coral; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pcx, pcy, Rp * Math.min(1, 0.25 / fmax), 0, 2 * PI); ctx.stroke(); ctx.restore(); }
        const pts = [];
        for (let i = 0; i < n; i++) { const th = PI * i / (n - 1), r = Rp * rs[i] / (fmax || 1); pts.push([pcx + r * Math.cos(th), pcy - r * Math.sin(th)]); }
        for (let i = n - 1; i >= 0; i--) { const th = PI * i / (n - 1), r = Rp * rs[i] / (fmax || 1); pts.push([pcx + r * Math.cos(th), pcy + r * Math.sin(th)]); }
        ctx.save(); ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fillStyle = c.purple; ctx.globalAlpha = mode === 'dark' ? 0.22 : 0.16; ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = c.purple; ctx.lineWidth = stage ? 2.5 : 2; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
        P.dot(ctx, pcx, pcy, { r: stage ? 4 : 3, color: c.fg2, ring: false });
        mono(ctx, 'outer ring: ' + U.sig(fmax, 3) + ' a²', rx, pcy + Rp + fs * 1.5, fs - 1, c.fg3, 'left');
        if (st.kind === 'hard' && 0.25 / fmax > 0.06) mono(ctx, 'coral ring: classical a²/4', rx, pcy + Rp + fs * 2.7, fs - 1, c.coral, 'left');
        // ---- share of σ from each l
        const by = pcy + Rp + fs * (st.kind === 'hard' ? 4.4 : 3.4), bh = hh - by - bot + fs * (stage ? 0.4 : -0.6);
        const nb = Math.min(LALL, Math.max(4, Math.ceil(ka + 3)));
        const G = P.frame(rx + fs * 1.8, by + fs * 1.2, rw - fs * 1.8, Math.max(20, bh - fs * 1.2), [-0.75, nb + 0.5], [0, 1]);
        lab(ctx, 'Share of σ from each l', rx, by, fs + 1, c.fg2);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 0.5, 1], xticks: false });
        const bwid = Math.max(2, G.w / (nb + 1) - (stage ? 6 : 4));
        let cum = 0, n99 = 0;
        for (let l = 0; l <= L; l++) { cum += sp.parts[l]; if (cum < 0.99 * sp.total) n99 = l + 1; }
        for (let l = 0; l <= nb; l++) {
          const v = l <= L ? sp.parts[l] / (sp.total || 1) : 0;
          const col = l <= LSHOW ? c[LCOL[l]] : c.fg3;
          ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = 0.9;
          if (v > 0.002) ctx.fillRect(G.X(l) - bwid / 2, G.Y(v), bwid, G.Y(0) - G.Y(v));
          ctx.restore();
          if (nb <= 12 || l % 2 === 0) mono(ctx, String(l), G.X(l), G.y + G.h + fs + 2, fs - 2, c.fg3, 'center');
        }
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('ka', ka.toFixed(2)); ro.set('d0', deg(d[0])); ro.set('d1', deg(d[1])); ro.set('d2', deg(d[2]));
        ro.set('s', U.fmt(sp.total, 3)); ro.set('s0', U.fmt(sp.parts[0] / (sp.total || 1), 3)); ro.set('nl', 'l ≤ ' + Math.max(0, n99));
      }
      env.loop(dt => {
        if (env.stage) return;
        if (st.anim && dt > 0) { st.ka += dt * 0.6; if (st.ka > KA1) st.ka = 0.05; if (sKa) sKa.set(st.ka, true); }
        draw();
      });
      const api = {
        set(p) {
          if (p.kind) { st.kind = p.kind; sync(); }
          if (p.ka !== undefined) { st.ka = p.ka; if (sKa) sKa.set(p.ka, true); }
          if (p.z0 !== undefined) { st.z0 = p.z0; if (sZ) sZ.set(p.z0, true); }
          if (p.parts !== undefined) st.parts = !!p.parts;
        },
        frame(s) { if (cfg.drive) api.set(cfg.drive(s.T, s) || {}); draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // born — the first Born approximation for three central potentials, ħ = m = 1.
  //   f(q) = −(2/q) ∫ r V(r) sin(qr) dr = −Ṽ(q)/2π,   q = 2k sin(θ/2),   dσ/dΩ = |f(q)|²
  //   yukawa  V = g e^{−r/R}/r        f = −2gR²/(1 + q²R²)    Coulomb limit R → ∞: f = −2g/q² (Rutherford)
  //   gauss   V = g e^{−r²/R²}        f = −(√π/2) g R³ e^{−q²R²/4}
  //   sphere  V = g for r < R         f = −2g (sin qR − qR cos qR)/q³
  // Validity: the first correction at the center, |ψ₁(0)| = (2/k)|∫ V e^{ikr} sin kr dr|, should be ≪ 1.
  // cfg: { pot, R, k, theta (degrees), g, ruth, sweep, qMax, rMax, ylog: [lo, hi] (fixed log10 range), fmax, drive(T, s) }
  // set({ pot, R, k, theta, g, ruth, sweep })
  // ======================================================================
  const BORN = {
    yukawa: { label: 'Yukawa', V: (r, g, R) => g * Math.exp(-r / R) / r, f: (q, g, R) => -2 * g * R * R / (1 + q * q * R * R) },
    gauss: { label: 'Gaussian', V: (r, g, R) => g * Math.exp(-r * r / (R * R)), f: (q, g, R) => -0.5 * Math.sqrt(PI) * g * R * R * R * Math.exp(-q * q * R * R / 4) },
    sphere: { label: 'Soft sphere', V: (r, g, R) => (r < R ? g : 0), f: (q, g, R) => { const x = q * R; return x < 1e-3 ? -2 * g * R * R * R / 3 * (1 - x * x / 10) : -2 * g * (Math.sin(x) - x * Math.cos(x)) / (q * q * q); } }
  };
  X.born = BORN;
  // |ψ₁(0)|: Yukawa (g/k)|ln(1 − 2ikR)|, soft sphere in closed form, Gaussian by quadrature
  X.bornCheck = function (pot, g, R, k) {
    if (pot === 'yukawa') { const y = 2 * k * R; return (g / k) * Math.hypot(0.5 * Math.log(1 + y * y), Math.atan(y)); }
    if (pot === 'sphere') return (2 / k) * Math.hypot(g * (1 - Math.cos(2 * k * R)) / (4 * k), 0.5 * g * (R - Math.sin(2 * k * R) / (2 * k)));
    const V = r => g * Math.exp(-r * r / (R * R));
    const re = N.simpson(r => V(r) * Math.sin(k * r) * Math.cos(k * r), 0, 6 * R, 600), im = N.simpson(r => V(r) * Math.sin(k * r) * Math.sin(k * r), 0, 6 * R, 600);
    return (2 / k) * Math.hypot(re, im);
  };
  // total Born cross section, σ = (2π/k²) ∫₀^{2k} |f(q)|² q dq
  X.bornSigma = (pot, g, R, k) => (2 * PI / (k * k)) * N.simpson(q => { const f = BORN[pot].f(q, g, R); return f * f * q; }, 0, 2 * k, 600);
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const pow10 = n => (n === 0 ? '1' : n === 1 ? '10' : '10' + String(n).split('').map(ch => SUP[ch] || ch).join(''));
  X.pow10 = pow10;

  QM.sim('born', {
    title: 'The Born approximation',
    tag: 'SCATTERING',
    mount(env, cfg) {
      const st = { pot: cfg.pot || 'yukawa', R: cfg.R || 1, k: cfg.k || 1.5, th: cfg.theta !== undefined ? cfg.theta : 60, g: cfg.g !== undefined ? cfg.g : 0.15, ruth: cfg.ruth !== false, sweep: !!cfg.sweep, T: 0 };
      const QMAX = cfg.qMax || 8, RMAX = cfg.rMax || 6;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sR = null, sK = null, sTh = null, sG = null, tR = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Potential', options: [['yukawa', 'Yukawa'], ['gauss', 'Gaussian'], ['sphere', 'Soft sphere']], value: st.pot, onChange: v => { st.pot = v; sync(); } });
        sR = UI.slider(ctl, { label: 'Range $R$', min: 0.2, max: 6, step: 0.01, value: st.R, fmt: v => v.toFixed(2), onInput: v => { st.R = v; } });
        sK = UI.slider(ctl, { label: 'Beam wave number $k$', min: 0.1, max: 4, step: 0.01, value: st.k, fmt: v => v.toFixed(2), onInput: v => { st.k = v; } });
        sTh = UI.slider(ctl, { label: 'Marker angle $\\theta$', min: 0, max: 180, step: 0.5, value: st.th, fmt: v => v.toFixed(1) + '°', onInput: v => { st.th = v; } });
        sG = UI.slider(ctl, { label: 'Strength $g$', min: 0.02, max: 2, step: 0.01, value: st.g, fmt: v => v.toFixed(2), onInput: v => { st.g = v; } });
        tR = UI.toggle(ctl, { label: 'Rutherford limit, $R \\to \\infty$', value: st.ruth, onChange: v => { st.ruth = v; } });
        UI.toggle(ctl, { label: 'Sweep the angle', value: st.sweep, onChange: v => { st.sweep = v; } });
        UI.msg(ctl, 'Units: $\\hbar = m = 1$. Top left: the Born $\\dd\\sigma/\\dd\\Omega$ against angle, on a log scale. Bottom left: the amplitude against momentum transfer, $-f(q) = \\tilde V(q)/2\\pi$, which is fixed by the potential alone. The energy only sets the reachable stretch $0 \\le q \\le 2k$ (shaded). Gold marks your angle $\\theta$ and its $q = 2k\\sin(\\theta/2)$. The strength $g$ rescales every curve, so it matters only for the validity check. The potentials: Yukawa $g\\,e^{-r/R}/r$, Gaussian $g\\,e^{-r^2/R^2}$, soft sphere $g$ for $r < R$.');
        UI.legend(env.legendEl, [{ label: 'first Born approximation', color: QM.col('purple') }, { label: 'Rutherford (Coulomb, same $g$)', color: QM.col('fg3') }, { label: 'reachable $q$, and the marker', color: QM.col('gold') }]);
      }
      function sync() { if (tR) tR.el.hidden = st.pot !== 'yukawa'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'th', label: 'angle $\\theta$' }, { key: 'q', label: '$q = 2k\\sin(\\theta/2)$' }, { key: 'qR', label: '$qR$' }, { key: 'ds', label: '$\\dd\\sigma/\\dd\\Omega$ at $\\theta$' },
        { key: 'ratio', label: 'Rutherford ratio' }, { key: 'sig', label: 'total $\\sigma$ (Born)' }, { key: 'chk', label: 'Born check $|\\psi_1(0)|$' }]);
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12, lwid = stage ? 3 : 2.5;
        const B_ = BORN[st.pot], g = st.g, R = st.R, k = st.k, thd = U.clamp(st.th, 0, 180), th = thd * PI / 180;
        const q0 = 2 * k * Math.sin(th / 2), f0 = B_.f(q0, g, R);
        const isY = st.pot === 'yukawa', showR = isY && st.ruth;
        // ---- layout: two panels on the left, two on the right
        const lw = Math.round(w * 0.6), padL = Math.round(fs * 3.6), top = Math.round(fs * 2.1), bot = Math.round(fs * 2.9);
        const gap = Math.round(fs * (stage ? 3.2 : 3.8)), colH = hh - top - bot, hA = Math.round((colH - gap) * 0.56);
        // ---- A: dσ/dΩ against θ, log scale
        const nT = 361, ths = new Float64Array(nT), ly = new Float64Array(nT), lr = new Float64Array(nT);
        let mx = -Infinity, mn = Infinity;
        for (let i = 0; i < nT; i++) {
          const t = PI * i / (nT - 1), q = 2 * k * Math.sin(t / 2), f = B_.f(q, g, R);
          ths[i] = 180 * i / (nT - 1);
          ly[i] = Math.log10(Math.max(f * f, 1e-300));
          lr[i] = i ? Math.log10(4 * g * g / (q * q * q * q)) : NaN;
          mx = Math.max(mx, ly[i]); if (ly[i] > -200) mn = Math.min(mn, ly[i]);
        }
        let lo, hi;
        if (cfg.ylog) { lo = cfg.ylog[0]; hi = cfg.ylog[1]; }
        else {
          hi = mx; if (showR) { hi = Math.max(hi, lr[Math.round(nT * 6 / 180)]); mn = Math.min(mn, lr[nT - 1]); }
          hi = Math.ceil(hi + 0.15); lo = Math.max(Math.floor(mn - 0.15), hi - 7);
          if (hi - lo < 3) lo = hi - 3;
        }
        const A = P.frame(padL, top, lw - padL, hA, [0, 180], [lo, hi]);
        const ystep = hi - lo > 6 ? 2 : 1, yt = [];
        for (let v = Math.ceil(lo / ystep) * ystep; v <= hi + 1e-9; v += ystep) yt.push(v);
        P.grid(ctx, A, c, { font: fs, yticks: yt, fmtY: pow10, xticks: [0, 30, 60, 90, 120, 150, 180], fmtX: v => v + '°', zero: false });
        lab(ctx, 'Born cross section dσ/dΩ (log scale)', A.x, A.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        mono(ctx, 'k = ' + k.toFixed(2) + '   R = ' + R.toFixed(2), A.x + A.w, A.y - Math.round(fs * 0.8), fs, c.gold, 'right');
        if (showR) {
          P.path(ctx, A, ths, lr, { color: c.fg3, width: stage ? 2.2 : 1.8 });
          const iR = Math.round(nT * (Math.abs(thd - 30) < 22 ? 62 : 24) / 180);   // keep the label off the gold marker
          if (lr[iR] < hi - 0.3 && lr[iR] > lo) mono(ctx, 'Rutherford', A.X(ths[iR]) + fs * 0.6, A.Y(lr[iR]) - fs * 0.5, fs - 1, c.fg2);
        }
        P.path(ctx, A, ths, ly, { color: c.purple, width: lwid });
        {
          // direct label just above the curve, at the first place (from the right) where it fits inside the panel
          const txt = 'Born: ' + B_.label;
          ctx.save(); ctx.font = P.fonts.mono(fs - 1); const tw = ctx.measureText(txt).width + fs; ctx.restore();
          for (const fr of [0.86, 0.66, 0.46, 0.26]) {
            const xc = U.clamp(A.x + A.w * fr, A.x + tw / 2, A.x + A.w - tw / 2);
            const i0 = Math.max(0, Math.floor((A.iX(xc - tw / 2) / 180) * (nT - 1))), i1 = Math.min(nT - 1, Math.ceil((A.iX(xc + tw / 2) / 180) * (nT - 1)));
            let top_ = -Infinity; for (let i = i0; i <= i1; i++) top_ = Math.max(top_, ly[i], showR && isFinite(lr[i]) ? lr[i] : -Infinity);
            const yl = A.Y(Math.min(top_, hi)) - fs * 0.7;
            if (yl > A.y + fs * 0.9 && yl < A.y + A.h - fs * 0.4) { mono(ctx, txt, xc, yl, fs - 1, c.purple, 'center'); break; }
          }
        }
        P.vline(ctx, A, thd, { color: c.gold, width: 1.5 });
        const lyt = Math.log10(Math.max(f0 * f0, 1e-300));
        if (lyt >= lo && lyt <= hi) P.dot(ctx, A.X(thd), A.Y(lyt), { r: stage ? 6 : 4.5, color: c.gold, ring: c.bg });
        mono(ctx, 'θ', A.x + A.w, A.y + A.h + fs * 2.6, fs, c.fg2, 'right');
        // ---- B: the amplitude against q, the Fourier transform of V
        const B = P.frame(padL, A.y + A.h + gap, lw - padL, colH - hA - gap, [0, QMAX], [0, 1]);
        const nQ = 400, qs = new Float64Array(nQ), ys = new Float64Array(nQ), yc = new Float64Array(nQ);
        let bmax = 0, bmin = 0;
        for (let i = 0; i < nQ; i++) { const q = QMAX * i / (nQ - 1); qs[i] = q; ys[i] = -B_.f(q, g, R); yc[i] = q > 0 ? 2 * g / (q * q) : NaN; bmax = Math.max(bmax, ys[i]); bmin = Math.min(bmin, ys[i]); }
        if (cfg.fmax) bmax = cfg.fmax;
        B.yr = [bmin < 0 ? Math.max(bmin * 1.15, -bmax) : -0.06 * bmax, bmax * 1.15 || 1];
        const qr = Math.min(2 * k, QMAX);
        ctx.save(); ctx.fillStyle = c.gold; ctx.globalAlpha = mode === 'dark' ? 0.12 : 0.1; ctx.fillRect(B.x, B.y, B.X(qr) - B.x, B.h); ctx.restore();
        P.grid(ctx, B, c, { font: fs, ny: 3, nx: 6, fmtY: v => U.sig(v, 2) });
        lab(ctx, 'Fourier transform of V: −f(q) = Ṽ(q)/2π', B.x, B.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        if (qr < QMAX - 0.6) mono(ctx, 'q = 2k', B.X(qr) + 6, B.y + fs * 1.1, fs - 1, c.gold);
        if (showR) P.path(ctx, B, qs, yc, { color: c.fg3, width: stage ? 2.2 : 1.8 });
        P.path(ctx, B, qs, ys, { color: c.purple, width: lwid });
        if (q0 <= QMAX) { P.vline(ctx, B, q0, { color: c.gold, width: 1.5 }); P.dot(ctx, B.X(q0), B.Y(U.clamp(-f0, B.yr[0], B.yr[1])), { r: stage ? 6 : 4.5, color: c.gold, ring: c.bg }); }
        mono(ctx, 'q', B.x + B.w, B.y + B.h + fs * 2.6, fs, c.fg2, 'right');
        // ---- C: the potential
        const rx = lw + Math.round(fs * 2.4), rw = w - rx - fs, hC = Math.round(colH * 0.4);
        const vtop = isY ? 12 * g / RMAX : 1.3 * g;
        const C = P.frame(rx, top, rw, hC, [0, RMAX], [0, vtop]);
        P.grid(ctx, C, c, { font: fs - 1, yticks: [0], ylabels: false, nx: 4 });
        lab(ctx, 'Potential V(r): ' + B_.label, C.x, C.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        const nr = 300, rs = new Float64Array(nr), vs = new Float64Array(nr), vcl = new Float64Array(nr);
        for (let i = 0; i < nr; i++) { const r = RMAX * (i + 0.5) / nr; rs[i] = r; vs[i] = Math.min(B_.V(r, g, R), vtop * 3); vcl[i] = Math.min(g / r, vtop * 3); }
        P.potential(ctx, C, rs, vs, c, { alpha: mode === 'dark' ? 0.55 : 0.6, line: c.purple, width: stage ? 2.5 : 2 });
        if (showR) P.path(ctx, C, rs, vcl, { color: c.fg3, width: stage ? 2 : 1.5 });
        if (R <= RMAX) { P.vline(ctx, C, R, { color: c.gold, width: 1.2 }); mono(ctx, 'R', C.X(R) + 5, C.y + fs, fs - 1, c.gold); }
        // ---- D: the momentum-transfer triangle
        const dy = C.y + C.h + Math.round(fs * 4.2), dh = hh - dy - bot + fs * 0.6;
        lab(ctx, 'Momentum transfer', rx, dy - Math.round(fs * 0.8), fs + 1, c.fg2);
        mono(ctx, 'q = 2k sin(θ/2) = ' + U.fmt(q0, 2), rx, dy + Math.round(fs * 0.7), fs - 1, c.gold, 'left');
        const Lp = Math.max(10, Math.min(rw * 0.4, (dh - fs * 1.2) * 0.7)), ox = rx + rw * 0.5, oy = dy + dh * 0.88;
        const kx = ox + Lp, ky = oy, px = ox + Lp * Math.cos(th), py = oy - Lp * Math.sin(th);
        const dq = Lp * Math.cos(th / 2), ar = Math.max(6, Math.min(Lp * 0.3, dq * 0.55));   // dq: distance from the apex to the q arrow
        ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ox, oy, ar, -th, 0); ctx.stroke(); ctx.restore();
        P.arrow(ctx, ox, oy, kx, ky, { color: c.fg2, width: stage ? 2.5 : 2, head: stage ? 12 : 9 });
        P.arrow(ctx, ox, oy, px, py, { color: c.purple, width: stage ? 2.5 : 2, head: stage ? 12 : 9 });
        if (q0 > 1e-3 * k) P.arrow(ctx, kx, ky, px, py, { color: c.gold, width: stage ? 3 : 2.4, head: stage ? 12 : 9 });
        mono(ctx, 'k', ox + Lp * 0.5, oy + fs * 1.3, fs, c.fg2, 'center');
        mono(ctx, 'k′', ox + Lp * 0.55 * Math.cos(th) - fs * 0.9 * Math.sin(th), oy - Lp * 0.55 * Math.sin(th) - fs * 0.9 * Math.cos(th) + fs * 0.35, fs, c.purple, 'center');
        if (q0 > 0.15 * k) mono(ctx, 'q', (kx + px) / 2 + fs * 0.9 * Math.cos(th / 2), (ky + py) / 2 - fs * 0.9 * Math.sin(th / 2) + fs * 0.35, fs, c.gold, 'center');
        if (thd > 8 && ar + fs * 1.1 < dq) mono(ctx, 'θ', ox + (ar + fs * 0.65) * Math.cos(th / 2), oy - (ar + fs * 0.65) * Math.sin(th / 2) + fs * 0.35, fs - 1, c.fg2, 'center');
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        // ---- readouts
        const chk = X.bornCheck(st.pot, g, R, k);
        ro.set('th', thd.toFixed(1) + '°'); ro.set('q', U.fmt(q0, 3)); ro.set('qR', U.fmt(q0 * R, 3)); ro.set('ds', U.sig(f0 * f0, 3));
        ro.set('ratio', isY && q0 > 0 ? U.fmt(Math.pow(q0 * q0 * R * R / (1 + q0 * q0 * R * R), 2), 3) : '—');
        ro.set('sig', U.sig(X.bornSigma(st.pot, g, R, k), 3)); ro.set('chk', U.fmt(chk, 2) + (chk < 0.15 ? ' (good)' : chk < 0.4 ? ' (fair)' : ' (poor)'));
      }
      env.loop(dt => {
        if (env.stage) return;
        if (st.sweep && dt > 0) { st.T += dt; st.th = 90 * (1 - Math.cos(0.6 * st.T)); if (sTh) sTh.set(st.th, true); }
        draw();
      });
      const api = {
        set(p) {
          if (p.pot && BORN[p.pot]) { st.pot = p.pot; sync(); }
          if (p.R !== undefined) { st.R = p.R; if (sR) sR.set(p.R, true); }
          if (p.k !== undefined) { st.k = p.k; if (sK) sK.set(p.k, true); }
          if (p.theta !== undefined) { st.th = p.theta; if (sTh) sTh.set(p.theta, true); }
          if (p.g !== undefined) { st.g = p.g; if (sG) sG.set(p.g, true); }
          if (p.ruth !== undefined) { st.ruth = !!p.ruth; if (tR) tR.set(st.ruth, true); }
          if (p.sweep !== undefined) st.sweep = !!p.sweep;
        },
        frame(s) {
          if (cfg.drive) api.set(cfg.drive(s.T, s) || {});
          if (st.sweep) st.th = 90 * (1 - Math.cos(0.6 * s.T));
          draw();
        }
      };
      if (env.stage) draw();
      return api;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
