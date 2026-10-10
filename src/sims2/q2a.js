/* Part III, Unit 2, lessons 2.1 to 2.6 (stationary states and the infinite square well): simulations.
   Natural units ħ = m = 1 throughout, and the box runs from x = 0 to x = a = 1.
   q2aEigenTest  apply Ĥ to a trial function and see whether Ĥψ is a multiple of ψ (Lesson 2.1)
   q2aWallFit    a sine-plus-cosine trial inside the box: which wave numbers fit both walls (Lesson 2.4)
   q2aExpand     expand a starting state in the box's stationary states: partial sums, probabilities, energy (Lesson 2.6) */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const minus = s => String(s).replace(/-/g, '−');
  const fmt = (v, d) => minus(U.fmt(Math.abs(v) < 5e-4 ? 0 : v, d)); // round-off below 0.0005 reads as 0.000

  // ======================================================================
  // q2aEigenTest: is the trial function an eigenfunction of Ĥ = −½ d²/dx² + V(x)?
  // cfg: { potential: 'free'|'harmonic', trial: 'sine'|'gauss'|'xgauss'|'twosines', p }
  // set({ potential, trial, p })
  // ======================================================================
  const TRIALS = {
    sine: { label: '$\\sin px$', f: (x, p) => Math.sin(p * x), d2: (x, p) => -p * p * Math.sin(p * x), p: [0.5, 3, 2] },
    gauss: { label: 'bell $e^{-px^2}$', f: (x, p) => Math.exp(-p * x * x), d2: (x, p) => (4 * p * p * x * x - 2 * p) * Math.exp(-p * x * x), p: [0.1, 1.5, 1] },
    xgauss: { label: '$x$ · bell', f: (x, p) => x * Math.exp(-p * x * x), d2: (x, p) => (4 * p * p * x * x * x - 6 * p * x) * Math.exp(-p * x * x), p: [0.1, 1.5, 0.3] },
    twosines: { label: '$\\sin 2x + 0.7\\sin px$', f: (x, p) => Math.sin(2 * x) + 0.7 * Math.sin(p * x), d2: (x, p) => -4 * Math.sin(2 * x) - 0.7 * p * p * Math.sin(p * x), p: [0.5, 3.5, 3] }
  };
  const POTS = { free: { label: 'No potential', V: () => 0 }, harmonic: { label: 'Harmonic $V = x^2/2$', V: x => 0.5 * x * x } };

  QM.sim('q2aEigenTest', {
    title: 'Is it an eigenfunction?',
    tag: 'TIME-INDEPENDENT SCHRÖDINGER EQUATION',
    aspect: 16 / 10,
    mount(env, cfg) {
      const st = { pot: cfg.potential || 'free', trial: cfg.trial || 'sine', p: cfg.p !== undefined ? cfg.p : null };
      if (st.p === null) st.p = TRIALS[st.trial].p[2];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      const ctl = env.controls;
      let sP = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Potential', options: Object.keys(POTS).map(k => [k, POTS[k].label]), value: st.pot, onChange: v => { st.pot = v; } });
        UI.seg(ctl, { label: 'Trial function $\\psi$', options: Object.keys(TRIALS).map(k => [k, TRIALS[k].label]), value: st.trial, onChange: v => { st.trial = v; syncP(true); } });
        sP = UI.slider(ctl, { label: 'Parameter $p$', min: 0.1, max: 3.5, step: 0.01, value: st.p, fmt: v => v.toFixed(2), onInput: v => { st.p = v; } });
        UI.msg(ctl, 'Purple: the trial $\\psi$. Gold: $\\hat H\\psi$. Below, teal: the ratio $\\hat H\\psi/\\psi$ at each point. An eigenfunction makes that ratio the same number everywhere, and the number is $E$.');
      }
      function syncP(reset) {
        if (!sP) return;
        const r = TRIALS[st.trial].p;
        sP.input.min = String(r[0]); sP.input.max = String(r[1]);
        if (reset) { st.p = r[2]; }
        sP.set(st.p, true);
      }
      syncP(false);
      const ro = UI.readouts(env.readoutsEl, [{ key: 'E', label: 'average of $\\hat H\\psi/\\psi$' }, { key: 'sd', label: 'spread of $\\hat H\\psi/\\psi$' }, { key: 'v', label: 'verdict' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\psi$', color: QM.col('purple') }, { label: '$\\hat H\\psi$', color: QM.col('gold') }, { label: '$\\hat H\\psi/\\psi$', color: QM.col('teal') }, { label: '$V(x)$', color: QM.col('potentialLine') }]);
      const NX = 481, X0 = -4, X1 = 4;
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const T = TRIALS[st.trial], V = POTS[st.pot].V, p = st.p;
        const xs = new Float64Array(NX), ps = new Float64Array(NX), hs = new Float64Array(NX);
        let mx = 1e-9;
        for (let i = 0; i < NX; i++) {
          const x = X0 + (X1 - X0) * i / (NX - 1); xs[i] = x;
          ps[i] = T.f(x, p); hs[i] = -0.5 * T.d2(x, p) + V(x) * ps[i];
          mx = Math.max(mx, Math.abs(ps[i]), Math.abs(hs[i]));
        }
        const padL = env.stage ? 70 : 42, padR = env.stage ? 24 : 14;
        const topH = (hh - (env.stage ? 90 : 64)) * 0.56;
        const F = P.frame(padL, env.stage ? 22 : 14, w - padL - padR, topH, [X0, X1], [-1.12 * mx, 1.12 * mx]);
        P.grid(ctx, F, c, { font: fs, nx: 8, yticks: [0], ylabels: false });
        if (st.pot !== 'free') {
          const Vs = new Float64Array(NX); for (let i = 0; i < NX; i++) Vs[i] = Math.min(V(xs[i]), 8) / 8 * 1.1 * mx - 1.1 * mx;
          P.potential(ctx, F, xs, Vs, c, { alpha: mode === 'dark' ? 0.35 : 0.45, base: -1.12 * mx });
        }
        P.path(ctx, F, xs, hs, { color: c.gold, width: env.stage ? 3 : 2.2 });
        P.path(ctx, F, xs, ps, { color: c.purple, width: env.stage ? 3 : 2.4 });
        P.text(ctx, 'ψ and Ĥψ', F.x + 6, F.y + fs, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        // the ratio Ĥψ/ψ where ψ is not tiny, and its ψ²-weighted average and spread
        let w0 = 0, m1 = 0, m2 = 0, cut = 0.04 * Math.max(...Array.from(ps, Math.abs));
        const rs = new Float64Array(NX);
        for (let i = 0; i < NX; i++) {
          const a = Math.abs(ps[i]);
          if (a < cut) { rs[i] = NaN; continue; }
          const r = hs[i] / ps[i]; rs[i] = r;
          const wt = ps[i] * ps[i]; w0 += wt; m1 += wt * r; m2 += wt * r * r;
        }
        const avg = w0 ? m1 / w0 : 0, sd = w0 ? Math.sqrt(Math.max(0, m2 / w0 - avg * avg)) : 0;
        const lo = Math.min(-0.5, Math.floor(avg - 3)), hi = Math.max(4, Math.ceil(avg + 3));
        const G = P.frame(padL, F.y + F.h + (env.stage ? 46 : 34), w - padL - padR, hh - F.h - F.y - (env.stage ? 112 : 80), [X0, X1], [lo, hi]);
        P.grid(ctx, G, c, { font: fs, nx: 8, ny: 4, xlabel: 'x' });
        P.hline(ctx, G, avg, { color: c.gold, width: 1.5, alpha: 0.7 });
        const rsC = Array.from(rs, v => (isFinite(v) ? U.clamp(v, lo - 1, hi + 1) : NaN));
        // draw the ratio in pieces (gaps where ψ is near a node)
        ctx.save(); G.clip(ctx); ctx.strokeStyle = c.teal; ctx.lineWidth = env.stage ? 3 : 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
        let pen = false;
        for (let i = 0; i < NX; i++) { const v = rsC[i]; if (!isFinite(v)) { pen = false; continue; } const X = G.X(xs[i]), Y = G.Y(v); if (!pen) { ctx.moveTo(X, Y); pen = true; } else ctx.lineTo(X, Y); }
        ctx.stroke(); ctx.restore();
        P.text(ctx, 'Ĥψ / ψ', G.x + 6, G.y + fs, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        const eig = sd < 1e-3 * Math.max(1, Math.abs(avg));
        P.text(ctx, eig ? 'Ĥψ = Eψ with E = ' + fmt(avg, 3) : 'Ĥψ is not a multiple of ψ', G.x + G.w - 6, G.y + fs, { size: fs + 1, color: eig ? c.good : c.coral, align: 'right', font: P.fonts.label(fs + 1) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('E', fmt(avg, 3)); ro.set('sd', fmt(sd, 3)); ro.set('v', eig ? 'eigenfunction' : 'not an eigenfunction');
      }
      return {
        set(q) {
          if (q.potential) st.pot = q.potential;
          if (q.trial) { st.trial = q.trial; if (q.p === undefined) st.p = TRIALS[st.trial].p[2]; }
          if (q.p !== undefined) st.p = q.p;
          syncP(false);
        }
      };
    }
  });

  // ======================================================================
  // q2aWallFit: inside the box 0 < x < a the trial is ψ = sin kx + B cos kx. Both walls need ψ = 0.
  // cfg: { kfrac: ka/π, B, showFits }
  // set({ kfrac, B, showFits })
  // ======================================================================
  QM.sim('q2aWallFit', {
    title: 'Which waves fit in the box?',
    tag: 'INFINITE SQUARE WELL',
    aspect: 16 / 9,
    mount(env, cfg) {
      const st = { kf: cfg.kfrac !== undefined ? cfg.kfrac : 1.6, B: cfg.B || 0, fits: !!cfg.showFits };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.1 });
      const ctl = env.controls;
      let sK = null, sB = null;
      if (!env.stage) {
        sK = UI.slider(ctl, { label: 'Wave number $ka/\\pi$', min: 0.2, max: 5.2, step: 0.01, value: st.kf, fmt: v => v.toFixed(2), onInput: v => { st.kf = v; } });
        sB = UI.slider(ctl, { label: 'Cosine part $B$', min: 0, max: 1, step: 0.01, value: st.B, fmt: v => v.toFixed(2), onInput: v => { st.B = v; } });
        UI.toggle(ctl, { label: 'Show the allowed sines', value: st.fits, onChange: v => { st.fits = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Snap to the nearest fit', onClick: () => { st.kf = Math.max(1, Math.round(st.kf)); st.B = 0; sK.set(st.kf, true); sB.set(0, true); } });
        UI.msg(ctl, 'The trial is $\\psi = \\sin kx + B\\cos kx$ between the walls at $x = 0$ and $x = a$. A wall dot turns green when $\\psi$ is zero there. Units: $E_1 = \\pi^2\\hbar^2/2ma^2$, so $E/E_1 = (ka/\\pi)^2$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'k', label: '$ka/\\pi$' }, { key: 'E', label: '$E/E_1$' }, { key: 'l', label: '$\\psi(0)$' }, { key: 'r', label: '$\\psi(a)$' }, { key: 'n', label: 'nodes inside' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'trial $\\psi$', color: QM.col('purple') }, { label: 'allowed sines', color: QM.col('fg3') }, { label: 'trial energy', color: QM.col('gold') }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const kpi = st.kf * PI, B = st.B, psi = x => Math.sin(kpi * x) + B * Math.cos(kpi * x);
        const ladderW = env.stage ? 260 : Math.max(120, Math.min(200, w * 0.24));
        const F = P.frame(env.stage ? 60 : 30, env.stage ? 54 : 34, w - ladderW - (env.stage ? 110 : 60), hh - (env.stage ? 110 : 70), [-0.1, 1.1], [-1.6, 1.6]);
        // walls
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.85;
        ctx.fillRect(F.X(-0.1), F.y, F.X(0) - F.X(-0.1), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.1) - F.X(1), F.h); ctx.restore();
        P.hline(ctx, F, 0, { color: c.axis, width: 1, x0: 0, x1: 1 });
        if (st.fits) for (let n = 1; n <= 5; n++) P.fn(ctx, F, x => Math.sin(n * PI * x), { from: 0, to: 1, color: c.fg3, width: 1.4, alpha: 0.6 });
        P.fn(ctx, F, psi, { from: 0, to: 1, color: c.purple, width: env.stage ? 3.5 : 2.8 });
        const l = psi(0), r = psi(1), okL = Math.abs(l) < 0.02, okR = Math.abs(r) < 0.02;
        P.dot(ctx, F.X(0), F.Y(l), { r: env.stage ? 9 : 7, color: okL ? c.good : c.coral, ring: c.bg, ringWidth: 2 });
        P.dot(ctx, F.X(1), F.Y(r), { r: env.stage ? 9 : 7, color: okR ? c.good : c.coral, ring: c.bg, ringWidth: 2 });
        P.text(ctx, '0', F.X(0), F.y + F.h + fs + 6, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
        P.text(ctx, 'a', F.X(1), F.y + F.h + fs + 6, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
        const msg = okL && okR ? 'fits both walls: an allowed state' : !okL && !okR ? 'misses both walls' : !okL ? 'misses the left wall' : 'misses the right wall';
        P.text(ctx, msg, F.x + F.w / 2, F.y - (env.stage ? 16 : 10), { size: fs + 2, color: okL && okR ? c.good : c.coral, align: 'center', font: P.fonts.label(fs + 2) });
        // the energy ladder E/E1 = n^2, with the trial energy
        const G = P.frame(w - ladderW - (env.stage ? 10 : 6), F.y, ladderW - (env.stage ? 70 : 44), F.h, [0, 1], [0, 28]);
        P.text(ctx, 'E / E₁', G.x, G.y - (env.stage ? 16 : 10), { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        for (let n = 1; n <= 5; n++) {
          const on = okL && okR && Math.round(st.kf) === n;
          P.hline(ctx, G, n * n, { color: on ? c.good : c.fg3, width: on ? 2.5 : 1.2 });
          P.text(ctx, String(n * n), G.x + G.w + 6, G.Y(n * n) + 4, { size: fs - 1, color: c.fg3, font: P.fonts.mono(fs - 1) });
        }
        const Er = st.kf * st.kf;
        if (Er <= 28) { P.hline(ctx, G, Er, { color: c.gold, width: 2.5 }); P.dot(ctx, G.x, G.Y(Er), { r: env.stage ? 6 : 5, color: c.gold, ring: c.bg }); }
        let nodes = 0; let prev = psi(0.002);
        for (let i = 2; i <= 998; i++) { const v = psi(i / 1000); if (v * prev < 0) nodes++; if (v !== 0) prev = v; }
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('k', st.kf.toFixed(2)); ro.set('E', Er.toFixed(2)); ro.set('l', fmt(l, 3)); ro.set('r', fmt(r, 3)); ro.set('n', String(nodes));
      }
      return {
        set(q) {
          if (q.kfrac !== undefined) { st.kf = q.kfrac; if (sK) sK.set(st.kf, true); }
          if (q.B !== undefined) { st.B = q.B; if (sB) sB.set(st.B, true); }
          if (q.showFits !== undefined) st.fits = q.showFits;
        }
      };
    }
  });

  // ======================================================================
  // q2aExpand: a starting state Ψ(x,0) in the box, its coefficients c_n = ∫ψ_nΨ dx, partial sums,
  // energy probabilities, and the average energy from the first N terms against the exact value.
  // cfg: { target: 'hump'|'scurve'|'corner'|'bump'|'ramp', terms, bars: 'prob'|'energy' }
  // set({ target, terms, bars })
  // ======================================================================
  const NC = 80, MQ = 4000;
  const XTARGETS = {
    hump: { label: 'Smooth hump', f: x => Math.pow(Math.sin(PI * x), 2) },
    scurve: { label: 'S-curve', f: x => Math.sin(PI * x) * Math.sin(2 * PI * x) },
    corner: { label: 'Corner', f: x => Math.abs(Math.sin(2 * PI * x)) },
    bump: { label: 'Narrow bump', f: x => Math.exp(-Math.pow(x - 0.3, 2) / (2 * 0.05 * 0.05)) },
    ramp: { label: 'Jump at the wall', f: x => x, jump: true }
  };
  const XCACHE = {};
  function expandTarget(key) {
    if (XCACHE[key]) return XCACHE[key];
    const T = XTARGETS[key], f = T.f;
    let n2 = 0, d2 = 0;
    const h = 1 / MQ;
    for (let i = 0; i <= MQ; i++) { const x = i * h, w = (i === 0 || i === MQ) ? 0.5 : 1; n2 += w * f(x) * f(x) * h; }
    const A = 1 / Math.sqrt(n2);
    for (let i = 0; i < MQ; i++) { const x0 = i * h, x1 = x0 + h, d = (f(x1) - f(x0)) / h * A; d2 += d * d * h; }
    const c = [];
    for (let n = 1; n <= NC; n++) {
      let s = 0;
      for (let i = 0; i <= MQ; i++) { const x = i * h, w = (i === 0 || i === MQ) ? 0.5 : 1; s += w * A * f(x) * Math.SQRT2 * Math.sin(n * PI * x) * h; }
      c.push(Math.abs(s) < 1e-12 ? 0 : s);
    }
    // exact <H>/E1 from the slope formula: (ħ²/2m)∫|Ψ'|² dx divided by π²ħ²/2m (a = 1); a jump makes it infinite
    XCACHE[key] = { A: A, c: c, Hexact: T.jump ? Infinity : d2 / (PI * PI) };
    return XCACHE[key];
  }

  QM.sim('q2aExpand', {
    title: 'Expanding a state in the box',
    tag: 'FOURIER’S TRICK',
    aspect: 16 / 10,
    mount(env, cfg) {
      const st = { target: cfg.target || 'hump', N: cfg.terms || 3, bars: cfg.bars || 'prob' };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1 });
      const ctl = env.controls;
      let sN = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Starting state $\\Psi(x,0)$', options: (cfg.targets || Object.keys(XTARGETS)).map(k => [k, XTARGETS[k].label]), value: st.target, onChange: v => { st.target = v; } });
        sN = UI.slider(ctl, { label: 'Terms kept $N$', min: 1, max: 40, step: 1, value: st.N, fmt: v => String(v), onInput: v => { st.N = v; } });
        UI.seg(ctl, { label: 'Bars show', options: [['prob', 'probability $|c_n|^2$'], ['energy', 'energy share $n^2|c_n|^2$']], value: st.bars, onChange: v => { st.bars = v; } });
        UI.msg(ctl, 'Gray: the starting state. Purple: the sum of its first $N$ terms $c_n\\psi_n$. The bars are computed with Fourier’s trick, $c_n = \\int_0^a\\psi_n\\,\\Psi(x,0)\\,\\dd x$. Energies in units of $E_1$, so $E_n = n^2$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'N', label: 'terms $N$' }, { key: 'P', label: '$\\sum_{n \\le N}|c_n|^2$' }, { key: 'H', label: '$\\langle H\\rangle/E_1$, $N$ terms' }, { key: 'Hx', label: '$\\langle H\\rangle/E_1$, exact' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\Psi(x,0)$', color: QM.col('fg3') }, { label: 'sum of $N$ terms', color: QM.col('purple') }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const D = expandTarget(st.target), T = XTARGETS[st.target], N = Math.max(1, Math.min(NC, Math.round(st.N)));
        const xs = new Float64Array(401), ys = new Float64Array(401), ps = new Float64Array(401);
        let ymax = 0.5, ymin = 0;
        for (let i = 0; i <= 400; i++) {
          const x = i / 400; xs[i] = x; ys[i] = D.A * T.f(x);
          let v = 0; for (let n = 1; n <= N; n++) if (D.c[n - 1]) v += D.c[n - 1] * Math.SQRT2 * Math.sin(n * PI * x);
          ps[i] = v; ymax = Math.max(ymax, ys[i], v); ymin = Math.min(ymin, ys[i], v);
        }
        const padL = env.stage ? 60 : 34, topH = (hh - (env.stage ? 100 : 70)) * 0.55;
        const F = P.frame(padL, env.stage ? 24 : 16, w - padL - (env.stage ? 30 : 16), topH, [-0.05, 1.05], [Math.min(-0.25, ymin * 1.1), ymax * 1.12]);
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.8;
        ctx.fillRect(F.X(-0.05), F.y, F.X(0) - F.X(-0.05), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.05) - F.X(1), F.h); ctx.restore();
        P.hline(ctx, F, 0, { color: c.axis, width: 1, x0: 0, x1: 1 });
        P.path(ctx, F, xs, ys, { color: c.fg3, width: env.stage ? 5 : 4 });
        P.path(ctx, F, xs, ps, { color: c.purple, width: env.stage ? 3 : 2.4 });
        P.text(ctx, '0', F.X(0), F.y + F.h + fs + 4, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
        P.text(ctx, 'a', F.X(1), F.y + F.h + fs + 4, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
        // bars
        const nb = 30, en = st.bars === 'energy';
        const vals = []; for (let n = 1; n <= nb; n++) { const p = D.c[n - 1] * D.c[n - 1]; vals.push(en ? n * n * p : p); }
        const vmax = Math.max(0.05, ...vals) * 1.12;
        const G = P.frame(padL, F.y + F.h + (env.stage ? 64 : 48), F.w, hh - F.y - F.h - (env.stage ? 130 : 96), [0.3, nb + 0.7], [0, vmax]);
        P.grid(ctx, G, c, { font: fs, ny: 3, xticks: [1, 5, 10, 15, 20, 25, 30] });
        const bw = Math.max(2, (G.X(1) - G.X(0)) * 0.7);
        for (let n = 1; n <= nb; n++) {
          const v = vals[n - 1]; if (v < 1e-7) continue;
          ctx.fillStyle = n <= N ? c.purple : c.fg3; ctx.globalAlpha = n <= N ? 1 : 0.45;
          ctx.fillRect(G.X(n) - bw / 2, G.Y(v), bw, G.Y(0) - G.Y(v));
        }
        ctx.globalAlpha = 1;
        P.text(ctx, en ? 'energy share  n²|cₙ|²' : 'probability  P(Eₙ) = |cₙ|²', G.x, G.y - (env.stage ? 12 : 8), { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.text(ctx, 'n', G.x - 14, G.y + G.h + 7 + fs * 0.8, { size: fs, color: c.fg3, align: 'right', font: P.fonts.mono(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        let sP = 0, sH = 0; for (let n = 1; n <= N; n++) { const p = D.c[n - 1] * D.c[n - 1]; sP += p; sH += n * n * p; }
        ro.set('N', String(N)); ro.set('P', sP.toFixed(4)); ro.set('H', sH.toFixed(3)); ro.set('Hx', isFinite(D.Hexact) ? D.Hexact.toFixed(3) : '∞');
      }
      return {
        set(q) {
          if (q.target && XTARGETS[q.target]) st.target = q.target;
          if (q.terms !== undefined) { st.N = q.terms; if (sN) sN.set(st.N, true); }
          if (q.bars) st.bars = q.bars;
        }
      };
    }
  });
})();
