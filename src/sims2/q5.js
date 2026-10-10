/* Part III, Unit 5 (edition 2): simulations for identical particles and matter.
   q5Joint   two particles in an infinite well of width a: the joint density |Ψ(x₁, x₂)|² on the square of positions,
             the probability of a region, the density of each particle alone, and a slice x₁ = c that shows
             whether learning x₁ changes the odds for x₂ (it never does for a product state)
   q5Bloch   a Bloch state of the Dirac comb over six cells: |ψ|² colored by phase with one phase arrow per cell,
             its periodic part u(x) = e^(−iKx)ψ(x), and the phase per cell e^(iKa) on the unit circle beside
             the N allowed phases of a ring of N cells
   Lengths are in units of the box width a (q5Joint) or the cell length a (q5Bloch). The edition-1 Unit 5 helpers on QM.u5 (heat maps, the Dirac comb)
   are loaded before this file and are used only inside mount and draw functions. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const wpsi = (n, x) => Math.SQRT2 * Math.sin(n * PI * x);

  // ======================================================================
  // q5Joint
  // States (a = 1): product ψ_{n1}(x₁)ψ_{n2}(x₂); 'same' [ψ₁(x₁)ψ₁(x₂) + ψ₂(x₁)ψ₂(x₂)]/√2 (both particles tend to be
  // on the same side); 'opposite' with a minus sign (they tend to be on opposite sides). The two sums are snapshots
  // at one instant (their terms have energies 2E₁ and 8E₁, so they are not stationary).
  // Regions: rectangles [x₁ from, to] × [x₂ from, to], the triangle x₁ < x₂, and the band |x₁ − x₂| < a/4.
  // Probabilities use a 240 × 240 midpoint grid; boundary cells of the triangle and the band count one half,
  // so the region boundaries are treated exactly to the accuracy shown.
  // cfg: { state, n1, n2, region, slice, showSlice, history (stage: list every region visited), anim }
  // set({ state, n1, n2, region, slice, showSlice })
  // ======================================================================
  const JM = 240;
  const J_REG = {
    none: { label: 'No region' },
    left: { label: 'Both in the left half', r: [0, 0.5, 0, 0.5] },
    split: { label: 'Particle 1 left, particle 2 right', r: [0, 0.5, 0.5, 1] },
    strip: { label: 'Particle 1 in the left half', r: [0, 0.5, 0, 1] },
    middle: { label: 'Both in the middle half', r: [0.25, 0.75, 0.25, 0.75] },
    order: { label: 'Particle 1 left of particle 2', w: (i, j) => (i < j ? 1 : i === j ? 0.5 : 0) },
    near: { label: 'Within a/4 of each other', w: (i, j) => { const d = Math.abs(i - j); return d < JM / 4 ? 1 : d === JM / 4 ? 0.5 : 0; } }
  };
  const J_STATE_LABEL = { product: 'product state', same: 'sum: same side', opposite: 'sum: opposite sides' };
  function jAmp(state, n1, n2) {
    if (state === 'same') return (x1, x2) => (wpsi(1, x1) * wpsi(1, x2) + wpsi(2, x1) * wpsi(2, x2)) * Math.SQRT1_2;
    if (state === 'opposite') return (x1, x2) => (wpsi(1, x1) * wpsi(1, x2) - wpsi(2, x1) * wpsi(2, x2)) * Math.SQRT1_2;
    return (x1, x2) => wpsi(n1, x1) * wpsi(n2, x2);
  }
  // density of particle 1 alone at x₁ (exact)
  function jRho1(state, n1, x) {
    if (state === 'product') return wpsi(n1, x) * wpsi(n1, x);
    return 0.5 * (wpsi(1, x) * wpsi(1, x) + wpsi(2, x) * wpsi(2, x));
  }
  function jRho2(state, n2, x) { return state === 'product' ? wpsi(n2, x) * wpsi(n2, x) : 0.5 * (wpsi(1, x) * wpsi(1, x) + wpsi(2, x) * wpsi(2, x)); }
  const jCache = new Map();
  function jCompute(state, n1, n2) {
    const key = state === 'product' ? 'p' + n1 + ',' + n2 : state;
    if (jCache.has(key)) return jCache.get(key);
    const f = jAmp(state, n1, n2), M = JM, D = new Float32Array(M * M), r1 = new Float64Array(M), r2 = new Float64Array(M);
    let mx = 0;
    for (let j = 0; j < M; j++) {
      const x2 = (j + 0.5) / M;
      for (let i = 0; i < M; i++) { const v = f((i + 0.5) / M, x2), d = v * v; D[j * M + i] = d; if (d > mx) mx = d; r1[i] += d / M; r2[j] += d / M; }
    }
    // the largest conditional density over a set of slices, for a steady vertical scale
    let cmax = 0;
    for (let k = 1; k < 50; k++) {
      const c = k / 50, r = jRho1(state, n1, c);
      if (r < 0.02) continue;
      for (let q = 0; q <= 100; q++) { const v = f(c, q / 100); cmax = Math.max(cmax, v * v / r); }
    }
    const out = { key: key, f: f, D: D, M: M, max: mx, r1: r1, r2: r2, cmax: Math.max(2.2, cmax), imgs: {}, P: {} };
    if (jCache.size > 24) jCache.clear();
    jCache.set(key, out);
    return out;
  }
  // probability of a region, and of each particle's own range (rectangles only)
  function jProbs(d, reg) {
    if (d.P[reg]) return d.P[reg];
    const R = J_REG[reg], M = d.M;
    if (!R || reg === 'none') return (d.P[reg] = { p: NaN, p1: NaN, p2: NaN });
    let s = 0, p1 = NaN, p2 = NaN;
    if (R.r) {
      const [a1, b1, a2, b2] = R.r, inside = (k, a, b) => { const x = (k + 0.5) / M; return x > a && x < b; };
      p1 = 0; p2 = 0;
      for (let i = 0; i < M; i++) { if (inside(i, a1, b1)) p1 += d.r1[i] / M; if (inside(i, a2, b2)) p2 += d.r2[i] / M; }
      for (let j = 0; j < M; j++) { if (!inside(j, a2, b2)) continue; for (let i = 0; i < M; i++) if (inside(i, a1, b1)) s += d.D[j * M + i]; }
    } else {
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const w = R.w(i, j); if (w) s += w * d.D[j * M + i]; }
    }
    return (d.P[reg] = { p: s / (M * M), p1: p1, p2: p2 });
  }
  // outline of a region in square pixel coordinates: list of (x₁, x₂) corners
  function jPoly(reg) {
    const R = J_REG[reg];
    if (!R || reg === 'none') return null;
    if (R.r) { const [a1, b1, a2, b2] = R.r; return [[a1, a2], [b1, a2], [b1, b2], [a1, b2]]; }
    if (reg === 'order') return [[0, 0], [1, 1], [0, 1]];
    if (reg === 'near') return [[0, 0], [0.25, 0], [1, 0.75], [1, 1], [0.75, 1], [0, 0.25]];
    return null;
  }

  QM.sim('q5Joint', {
    title: 'Two particles in a box: joint probabilities',
    tag: 'TWO PARTICLES',
    mount(env, cfg) {
      const U5 = QM.u5;
      const st = {
        state: cfg.state || 'product', n1: cfg.n1 || 1, n2: cfg.n2 || 2,
        region: cfg.region === undefined ? 'left' : cfg.region, slice: cfg.slice === undefined ? 0.3 : cfg.slice,
        showSlice: cfg.showSlice !== false, history: !!cfg.history, hist: [], fadeFrom: null, fadeT: -10, T: 0
      };
      if (st.history && J_REG[st.region] && st.region !== 'none') st.hist.push(st.region);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let cState = null, cN1 = null, cN2 = null, cReg = null, cSl = null;
      if (!env.stage) {
        cState = UI.seg(ctl, { label: 'Wave function', options: [['product', 'Product'], ['same', 'Sum (+)'], ['opposite', 'Sum (−)']], value: st.state, onChange: v => { st.state = v; } });
        cN1 = UI.slider(ctl, { label: 'Particle 1 state $n_1$ (product)', min: 1, max: 4, step: 1, value: st.n1, fmt: v => String(v), onInput: v => { st.n1 = v; } });
        cN2 = UI.slider(ctl, { label: 'Particle 2 state $n_2$ (product)', min: 1, max: 4, step: 1, value: st.n2, fmt: v => String(v), onInput: v => { st.n2 = v; } });
        cReg = UI.select(ctl, { label: 'Region of the square', options: Object.keys(J_REG).map(k => [k, J_REG[k].label]), value: st.region, onChange: v => { st.region = v; } });
        cSl = UI.slider(ctl, { label: 'Slice at $x_1 = c$', min: 0.02, max: 0.98, step: 0.01, value: st.slice, fmt: v => v.toFixed(2) + ' a', onInput: v => { st.slice = v; } });
        UI.msg(ctl, 'The square is the $(x_1, x_2)$ plane for a well of width $a$; brighter means larger $|\\Psi(x_1, x_2)|^2$. The curves along the top and right edges are the densities of particle 1 and particle 2 alone. **Product** is $\\psi_{n_1}(x_1)\\psi_{n_2}(x_2)$. **Sum (+)** is $[\\psi_1(x_1)\\psi_1(x_2) + \\psi_2(x_1)\\psi_2(x_2)]/\\sqrt2$ and **Sum (−)** has a minus sign; both are snapshots at one instant. The teal line is the slice $x_1 = c$; the right panel compares the density of $x_2$ along that slice (rescaled to total 1) with the density of particle 2 alone.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'p', label: 'P(region)' }, { key: 'p1', label: '$P_1$, particle 1' }, { key: 'p2', label: '$P_2$, particle 2' },
        { key: 'pp', label: '$P_1 \\times P_2$' }, { key: 'E', label: 'energy ($E_1$)' }]);
      env.loop(dt => { if (!env.stage) { st.T += dt; draw({ state: st.state, n1: st.n1, n2: st.n2, region: st.region, slice: st.slice, fade: 1, prev: null }); } });
      function heatImg(d, mode) { if (!d.imgs[mode]) d.imgs[mode] = U5.heatCanvas(d, mode, { max: d.max }); return d.imgs[mode]; }
      function draw(v) {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12, narrow = w < 560;
        const d = jCompute(v.state, v.n1, v.n2);
        const mT = stage ? 54 : narrow ? 30 : 40, gap = stage ? 10 : 6, padT = stage ? 34 : 24, padB = stage ? 50 : 34, padL = stage ? 52 : 30;
        let S = h - padT - mT - gap - padB;
        S = narrow ? Math.min(S, w - padL - gap - mT - 14) : Math.min(S, (w - padL) * 0.5);
        const hx = padL, hy = padT + mT + gap;
        const X = x => hx + x * S, Y = y => hy + S - y * S;
        // ---- heat map (cross-fade from the previous state on the stage) ----
        ctx.fillStyle = U5.rampColor(mode, 0); ctx.fillRect(hx, hy, S, S);
        if (v.prev && v.fade < 1) U5.drawHeat(ctx, heatImg(v.prev, mode), hx, hy, S, 0, 1 - v.fade);
        U5.drawHeat(ctx, heatImg(d, mode), hx, hy, S, 0, v.prev ? v.fade : 1);
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, hy + 0.5, S - 1, S - 1);
        ctx.save(); ctx.strokeStyle = c.fg2; ctx.globalAlpha = 0.55; ctx.lineWidth = stage ? 1.5 : 1.1;
        ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); ctx.restore();
        // ---- region ----
        const poly = jPoly(v.region);
        if (poly) {
          ctx.save(); ctx.beginPath(); poly.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])))); ctx.closePath();
          ctx.fillStyle = c.gold; ctx.globalAlpha = mode === 'dark' ? 0.2 : 0.1; ctx.fill();
          ctx.globalAlpha = 1; ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 3 : 2.2; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
        }
        // ---- slice ----
        const cs = U.clamp(v.slice, 0.01, 0.99);
        if (st.showSlice && !narrow) {
          ctx.save(); ctx.strokeStyle = c.teal; ctx.lineWidth = stage ? 2.6 : 2; ctx.beginPath(); ctx.moveTo(X(cs), Y(0)); ctx.lineTo(X(cs), Y(1)); ctx.stroke(); ctx.restore();
          P.text(ctx, 'c', X(cs), hy + S + fs + 4, { font: P.fonts.mono(fs), color: c.teal, align: 'center' });
        }
        // ---- ticks and names ----
        const tf = P.fonts.tick(fs);
        P.text(ctx, '0', hx, hy + S + fs + 4, { font: tf, color: c.fg3, align: 'center' });
        if (!(st.showSlice && Math.abs(cs - 1) < 0.08)) P.text(ctx, 'a', hx + S, hy + S + fs + 4, { font: tf, color: c.fg3, align: 'center' });
        P.text(ctx, 'a', hx - 6, hy + fs * 0.4, { font: tf, color: c.fg3, align: 'right' });
        const nameX = st.showSlice && Math.abs(cs - 0.5) < 0.09 ? hx + S * 0.72 : hx + S / 2;
        P.text(ctx, 'x₁', nameX, hy + S + fs + 8, { font: P.fonts.mono(fs + 1), color: c.fg2, align: 'center' });
        P.text(ctx, 'x₂', hx - 8, hy + S / 2 + 5, { font: P.fonts.mono(fs + 1), color: c.fg2, align: 'right' });
        // ---- densities of each particle alone, along the edges ----
        const mmax = 2.25, tp = [], rp = [];
        for (let i = 0; i <= 160; i++) { const x = i / 160; tp.push([X(x), hy - gap - jRho1(v.state, v.n1, x) / mmax * mT]); rp.push([hx + S + gap + jRho2(v.state, v.n2, x) / mmax * mT, Y(x)]); }
        [[tp, [hx, hy - gap], [hx + S, hy - gap]], [rp, [hx + S + gap, hy + S], [hx + S + gap, hy]]].forEach(([pts, a0, a1]) => {
          ctx.save();
          ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(a1[0], a1[1]); ctx.closePath();
          ctx.fillStyle = c.purple; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1;
          ctx.strokeStyle = c.purple; ctx.lineWidth = stage ? 2.2 : 1.8; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
          ctx.restore();
        });
        P.text(ctx, 'particle 1 alone', hx, padT - (stage ? 10 : 7), { font: P.fonts.label(fs), color: c.fg2 });
        const pr = jProbs(d, v.region);
        // ---- right panel ----
        if (!narrow) {
          const rx = hx + S + gap + mT + (stage ? 64 : 38), rw = w - rx - (stage ? 20 : 12);
          let y0 = padT + mT + gap;
          if (st.showSlice) {
            const sh = Math.round(S * (poly ? 0.5 : 0.78));
            const F = P.frame(rx, y0, rw, sh, [0, 1], [0, d.cmax * 1.08]);
            P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xticks: [0, 0.5, 1], fmtX: t => (t === 0 ? '0' : t === 1 ? 'a' : 'a/2') });
            P.text(ctx, 'x₂', F.x + F.w, F.y + F.h + fs * 2.9, { font: P.fonts.mono(fs), color: c.fg3, align: 'right' });
            P.text(ctx, 'density of x₂ along the slice', rx, padT - (stage ? 10 : 7), { font: P.fonts.label(fs), color: c.teal });
            P.text(ctx, 'particle 2 alone', rx, padT - (stage ? 10 : 7) + fs * 1.35, { font: P.fonts.label(fs), color: c.purple });
            const n = 200, xs = new Float64Array(n), ys = new Float64Array(n), ms = new Float64Array(n), r = jRho1(v.state, v.n1, cs);
            for (let k = 0; k < n; k++) { const x = k / (n - 1); xs[k] = x; const a = d.f(cs, x); ys[k] = r > 1e-3 ? a * a / r : NaN; ms[k] = jRho2(v.state, v.n2, x); }
            P.area(ctx, F, xs, ms, { color: c.purple, alpha: 0.14 });
            P.path(ctx, F, xs, ms, { color: c.purple, width: stage ? 2.2 : 1.6, alpha: 0.85 });
            if (r > 1e-3) P.path(ctx, F, xs, ys, { color: c.teal, width: stage ? 3.2 : 2.4 });
            else P.text(ctx, 'particle 1 is never found at x₁ = c', F.x + F.w / 2, F.y + F.h * 0.45, { font: P.fonts.body(fs), color: c.fg2, align: 'center' });
            y0 = F.y + F.h + (stage ? 62 : 40);
          }
          if (!st.showSlice) y0 += stage ? 46 : 20;
          if (poly) {
            const big = !st.showSlice && stage, bh = big ? 22 : stage ? 16 : 11, rowH = big ? 92 : stage ? 46 : 30, lf = big ? fs + 4 : fs;
            const bx = rx + (big ? 0 : stage ? 104 : 66), bw = (big ? rw - 110 : rw - (stage ? 120 : 78) - (stage ? 70 : 46));
            const list = st.history && !st.showSlice ? st.hist.slice() : [v.region];
            if (list.indexOf(v.region) < 0) list.push(v.region);
            list.forEach((rg, k) => {
              const on = rg === v.region, q = jProbs(d, rg), y = y0 + k * rowH;
              if (big) {
                P.text(ctx, J_REG[rg].label, rx, y, { font: P.fonts.label(lf), color: on ? c.gold : c.fg3 });
                ctx.save(); ctx.fillStyle = c.grid; ctx.fillRect(bx, y + 18, bw, bh); ctx.fillStyle = on ? c.gold : c.fg3; ctx.globalAlpha = on ? 1 : 0.6; ctx.fillRect(bx, y + 18, Math.max(1, bw * U.clamp(q.p, 0, 1)), bh); ctx.restore();
                P.text(ctx, q.p.toFixed(3), bx + bw + 16, y + 18 + bh * 0.85, { font: P.fonts.mono(fs + 4), color: on ? c.fg : c.fg2 });
                return;
              }
              P.text(ctx, J_REG[rg].label, rx, y, { font: P.fonts.label(fs + (stage ? 1 : 0)), color: c.gold });
              const rows = [['joint P', q.p, c.gold]];
              if (isFinite(q.p1)) rows.push(['P₁ × P₂', q.p1 * q.p2, c.fg3]);
              rows.forEach(([lab, val, col], r) => {
                const yy = y + (stage ? 24 : 16) + r * rowH;
                P.text(ctx, lab, rx, yy + bh * 0.8, { font: P.fonts.mono(fs - 1), color: c.fg2 });
                ctx.save(); ctx.fillStyle = c.grid; ctx.fillRect(bx, yy, bw, bh); ctx.fillStyle = col; ctx.fillRect(bx, yy, Math.max(1, bw * U.clamp(val, 0, 1)), bh); ctx.restore();
                P.text(ctx, isFinite(val) ? val.toFixed(3) : '—', bx + bw + (stage ? 8 : 6), yy + bh * 0.85, { font: P.fonts.mono(fs), color: r ? c.fg2 : c.fg });
              });
              if (!isFinite(q.p1)) P.text(ctx, 'not a rectangle: no product rule', rx, y + (stage ? 24 : 16) + rowH + bh * 0.8, { font: P.fonts.mono(fs - 2), color: c.fg3 });
            });
          }
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        ro.set('p', isFinite(pr.p) ? pr.p.toFixed(3) : '—');
        ro.set('p1', isFinite(pr.p1) ? pr.p1.toFixed(3) : '—'); ro.set('p2', isFinite(pr.p2) ? pr.p2.toFixed(3) : '—');
        ro.set('pp', isFinite(pr.p1) ? (pr.p1 * pr.p2).toFixed(3) : '—');
        ro.set('E', v.state === 'product' ? String(v.n1 * v.n1 + v.n2 * v.n2) : 'mixed: 2 and 8');
      }
      const api = {
        set(p, s) {
          if (p.state && p.state !== st.state) {
            st.fadeFrom = jCompute(st.state, st.n1, st.n2);
            st.fadeT = s && s.cues && p.at !== undefined ? s.cues[p.at] : (s ? s.T : st.T);
            st.state = p.state; if (cState) cState.set(p.state, true);
          }
          if (p.n1 !== undefined) { st.n1 = p.n1; if (cN1) cN1.set(p.n1, true); }
          if (p.n2 !== undefined) { st.n2 = p.n2; if (cN2) cN2.set(p.n2, true); }
          if (p.region !== undefined) { st.region = p.region; if (cReg) cReg.set(p.region, true); if (st.history && p.region !== 'none' && st.hist.indexOf(p.region) < 0) st.hist.push(p.region); }
          if (p.slice !== undefined) { st.slice = p.slice; if (cSl) cSl.set(p.slice, true); }
          if (p.showSlice !== undefined) st.showSlice = !!p.showSlice;
        },
        frame(s) {
          const v = U5.animAt(cfg.anim, { slice: st.slice }, s);
          const fade = st.fadeFrom ? U.clamp((s.T - st.fadeT) / 0.6, 0, 1) : 1;
          draw({ state: st.state, n1: st.n1, n2: st.n2, region: st.region, slice: v.slice, fade: fade, prev: fade < 1 ? st.fadeFrom : null });
        }
      };
      if (env.stage) draw({ state: st.state, n1: st.n1, n2: st.n2, region: st.region, slice: st.slice, fade: 1, prev: null });
      return api;
    }
  });

  // ======================================================================
  // q5Bloch: a Bloch state of the Dirac comb V = α Σ_j δ(x − ja), strength β = mαa/ħ², over `cells` cells.
  // Top: |ψ|² colored by the phase of ψ (spikes in gray), with an arrow per cell showing the phase at the cell center.
  // Bottom: the periodic part u(x) = e^{−iKx} ψ(x), identical in every cell.
  // Right: the unit circle of phases per cell e^{iKa}; for a ring of N cells, the N allowed phases e^{2πij/N}.
  // Units: x in units of a; K a = π·ka; energies in units of E₁ = π²ħ²/2ma², so E/E₁ = (z/π)² with z = ka.
  // The state comes from QM.u5.combBloch (edition-1 comb helpers). With β = 0 it is the free plane wave, folded.
  // cfg: { beta, band, ka (in units of π, −1 < ka ≤ 1), N, snap, cells, anim }   set({ beta, band, ka, N, snap })
  // ======================================================================
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function blochState(beta, band, th, xs) {
    const U5 = QM.u5, bd = U5.combBands(beta, band)[band - 1];
    const B = U5.combBloch(beta, bd, th, xs);
    let mx = 0;
    for (let i = 0; i < xs.length; i++) mx = Math.max(mx, Math.hypot(B.re[i], B.im[i]));
    if (mx < 1e-9) { for (let i = 0; i < xs.length; i++) { B.re[i] = 1; B.im[i] = 0; } } // the K = 0 free state: a constant
    return { re: B.re, im: B.im, z: B.z };
  }
  QM.sim('q5Bloch', {
    title: 'A Bloch wave',
    tag: 'BLOCH’S THEOREM',
    mount(env, cfg) {
      const U5 = QM.u5;
      const st = { beta: cfg.beta === undefined ? 1.5 : cfg.beta, band: cfg.band || 1, ka: cfg.ka === undefined ? 0.25 : cfg.ka, N: cfg.N || 8, snap: !!cfg.snap, cells: cfg.cells || 6 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      const xs = new Float64Array(721);
      let cKa = null;
      const snapKa = v => (st.snap ? Math.round(v * st.N / 2) * 2 / st.N : v);
      const wrap = v => { let w = ((v + 1) % 2 + 2) % 2 - 1; if (w <= -1 + 1e-9) w = 1; return w; };
      if (!env.stage) {
        cKa = UI.slider(ctl, { label: 'Phase per cell $Ka$, in units of $\\pi$', min: -1, max: 1, step: 0.005, value: st.ka, fmt: v => v.toFixed(3) + 'π', onInput: v => { st.ka = wrap(snapKa(v)); if (st.snap) cKa.set(st.ka, true); } });
        UI.seg(ctl, { label: 'Ring of $N$ cells', options: [['4', '4'], ['6', '6'], ['8', '8'], ['12', '12'], ['24', '24']], value: String(st.N), onChange: v => { st.N = +v; if (st.snap) { st.ka = wrap(snapKa(st.ka)); cKa.set(st.ka, true); } } });
        UI.toggle(ctl, { label: 'Only the allowed $K$ of the ring', value: st.snap, onChange: v => { st.snap = v; if (v) { st.ka = wrap(snapKa(st.ka)); cKa.set(st.ka, true); } } });
        UI.seg(ctl, { label: 'Band', options: [['1', '1'], ['2', '2']], value: String(st.band), onChange: v => { st.band = +v; } });
        UI.slider(ctl, { label: 'Spike strength $\\beta = m\\alpha a/\\hbar^2$', min: 0, max: 8, step: 0.1, value: st.beta, fmt: v => v.toFixed(1), onInput: v => { st.beta = v; } });
        UI.msg(ctl, 'Top: the density $|\\psi|^2$ of a Bloch state of the row of spikes, colored by the phase of $\\psi$; the arrows show the phase at the center of each cell. Bottom: the periodic part $u(x) = e^{-iKx}\\psi(x)$. Right: the phase per cell $e^{iKa}$ on the unit circle (gold), with the $N$ phases a ring of $N$ cells allows (dots). Energies are in units of $E_1 = \\pi^2\\hbar^2/2ma^2$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'ka', label: '$Ka$' }, { key: 'ph', label: '$e^{iKa}$' }, { key: 'j', label: '$j$ on the ring' }, { key: 'rep', label: '$\\psi$ repeats after' }, { key: 'E', label: '$E/E_1$' }]);
      env.loop(() => { if (!env.stage) draw(st.beta, st.ka, st.band); });
      function draw(beta, ka, band) {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12, narrow = w < 560;
        const cells = st.cells, th = PI * ka;
        for (let i = 0; i < xs.length; i++) xs[i] = cells * i / (xs.length - 1);
        const B = blochState(Math.max(0, beta), band, th, xs);
        const ur = new Float64Array(xs.length), ui = new Float64Array(xs.length);
        for (let i = 0; i < xs.length; i++) { const cs = Math.cos(th * xs[i]), sn = Math.sin(th * xs[i]); ur[i] = B.re[i] * cs + B.im[i] * sn; ui[i] = B.im[i] * cs - B.re[i] * sn; }
        const padL = stage ? 30 : 16, padT = stage ? 34 : 22, gapY = stage ? 70 : 46;
        const wA = narrow ? w - 2 * padL : Math.round(w * 0.64), arrowRow = stage ? 64 : 42;
        const hA = Math.round((h - padT - arrowRow - gapY - (stage ? 64 : 40)) * 0.55), hB = Math.round((h - padT - arrowRow - gapY - (stage ? 64 : 40)) * 0.45);
        const yA = padT + arrowRow, yB = yA + hA + gapY;
        const FA = P.frame(padL, yA, wA, hA, [0, cells], [-0.04, 1.1]), FB = P.frame(padL, yB, wA, hB, [0, cells], [-0.04, 1.1]);
        // spikes and cell boundaries
        [FA, FB].forEach(F => {
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.x, F.Y(0) + 0.5); ctx.lineTo(F.x + F.w, F.Y(0) + 0.5); ctx.stroke(); ctx.restore();
          for (let j = 0; j <= cells; j++) {
            const X0 = F.X(j);
            ctx.save(); ctx.strokeStyle = beta > 1e-6 ? c.potentialLine : c.grid; ctx.lineWidth = beta > 1e-6 ? (stage ? 2.4 : 1.8) : 1; ctx.globalAlpha = beta > 1e-6 ? 0.9 : 0.8;
            ctx.beginPath(); ctx.moveTo(X0, F.Y(0)); ctx.lineTo(X0, F.Y(1.08)); ctx.stroke(); ctx.restore();
          }
        });
        P.phaseArea(ctx, FA, xs, B.re, B.im, { scale: 1, mode: mode, alpha: 0.95 });
        P.phaseArea(ctx, FB, xs, ur, ui, { scale: 1, mode: mode, alpha: 0.95 });
        for (let j = 0; j <= cells; j++) P.text(ctx, j === 0 ? '0' : j === 1 ? 'a' : j + 'a', FB.X(j), FB.y + FB.h + fs + 4, { font: P.fonts.tick(fs), color: c.fg3, align: 'center' });
        P.text(ctx, '|ψ|², colored by the phase of ψ', FA.x, padT - (stage ? 8 : 6), { font: P.fonts.label(fs), color: c.fg2 });
        P.text(ctx, 'u(x) = exp(−iKx) ψ(x): the periodic part', FB.x, FB.y - (stage ? 12 : 8), { font: P.fonts.label(fs), color: c.fg2 });
        // phase arrows, one per cell, at the cell centers
        const ar = Math.min(arrowRow * 0.36, FA.w / cells * 0.3);
        for (let j = 0; j < cells; j++) {
          const i = Math.round((j + 0.5) / cells * (xs.length - 1)), ph = Math.atan2(B.im[i], B.re[i]), x0 = FA.X(j + 0.5), y0 = yA - arrowRow * 0.52;
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x0, y0, ar, 0, 2 * PI); ctx.stroke(); ctx.restore();
          P.arrow(ctx, x0, y0, x0 + ar * 0.88 * Math.cos(ph), y0 - ar * 0.88 * Math.sin(ph), { color: P.phaseColor(ph, mode), width: stage ? 3 : 2.2, head: stage ? 10 : 7 });
        }
        // unit circle of phases per cell
        const E = Math.pow(B.z / PI, 2);
        if (!narrow) {
          const cx = FA.x + FA.w + (w - FA.x - FA.w) / 2, R = Math.min((w - FA.x - FA.w) * 0.32, h * 0.24), cy = yA + R + (stage ? 30 : 18);
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - R - 10, cy); ctx.lineTo(cx + R + 10, cy); ctx.moveTo(cx, cy - R - 10); ctx.lineTo(cx, cy + R + 10); ctx.stroke(); ctx.restore();
          for (let j = 0; j < st.N; j++) { const a = 2 * PI * j / st.N; P.dot(ctx, cx + R * Math.cos(a), cy - R * Math.sin(a), { r: stage ? 6 : 4.5, color: c.fg3, ring: c.bg }); }
          if (Math.abs(th) > 1e-3) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 2.4 : 1.8; ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, -th, th > 0); ctx.stroke(); ctx.restore(); }
          P.arrow(ctx, cx, cy, cx + R * Math.cos(th), cy - R * Math.sin(th), { color: c.gold, width: stage ? 3.4 : 2.6, head: stage ? 14 : 10 });
          P.text(ctx, 'phase per cell, exp(iKa)', cx, padT - (stage ? 8 : 6), { font: P.fonts.label(fs), color: c.gold, align: 'center' });
          P.text(ctx, 'dots: the ' + st.N + ' phases of a ring of ' + st.N + ' cells', cx, cy + R + fs * 2.2, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'center' });
          P.text(ctx, 'Ka = ' + (Math.abs(ka) < 5e-4 ? '0' : ka.toFixed(2) + 'π'), cx, cy + R + fs * 3.9, { font: P.fonts.mono(fs + 1), color: c.fg, align: 'center' });
          P.text(ctx, 'E = ' + E.toFixed(3) + ' E₁' + (beta > 1e-6 ? ',  β = ' + beta.toFixed(1) : ',  free'), cx, cy + R + fs * 5.4, { font: P.fonts.mono(fs - 1), color: c.fg2, align: 'center' });
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        // readouts
        const jr = ka * st.N / 2, onRing = Math.abs(jr - Math.round(jr)) < 1e-6, jj = Math.round(jr);
        let rep = '—';
        if (onRing) rep = String(st.N / gcd(Math.abs(jj) % st.N, st.N));
        else { for (let q = 1; q <= 48; q++) { const p = ka * q / 2; if (Math.abs(p - Math.round(p)) < 1e-6) { rep = String(q); break; } } if (rep === '—') rep = 'more than 48'; }
        ro.set('ka', (Math.abs(ka) < 5e-4 ? '0' : ka.toFixed(3) + 'π'));
        const re = Math.cos(th), im = Math.sin(th);
        ro.set('ph', U.fmt(re, 3) + (im < 0 ? ' − ' : ' + ') + U.fmt(Math.abs(im), 3) + 'i');
        ro.set('j', onRing ? String(jj) : 'not allowed'); ro.set('rep', rep + (rep === '1' ? ' cell' : ' cells')); ro.set('E', E.toFixed(3));
      }
      if (env.stage) draw(st.beta, st.ka, st.band);
      return {
        set(p) {
          if (p.beta !== undefined) st.beta = p.beta;
          if (p.band !== undefined) st.band = p.band;
          if (p.N !== undefined) st.N = p.N;
          if (p.snap !== undefined) st.snap = !!p.snap;
          if (p.ka !== undefined) { st.ka = wrap(snapKa(p.ka)); if (cKa) cKa.set(st.ka, true); }
        },
        frame(s) {
          const v = U5.animAt(cfg.anim, { ka: st.ka, beta: st.beta }, s);
          draw(v.beta, v.ka, st.band);
        }
      };
    }
  });
})();
