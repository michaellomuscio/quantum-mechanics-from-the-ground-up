/* Part III, unit 1 (lessons 1.1 to 1.6) simulations.
   q1aBorn   a normalized wave function on a line: its real and imaginary parts, |Ψ|² colored by phase, and the
             probability P(a ≤ x ≤ b) as a shaded area; a global phase that changes nothing measurable and a
             relative phase between two parts that moves probability around.
   q1aTerms  the Schrödinger equation read term by term: Ψ, the bending term −½Ψ″, the potential term VΨ, and the
             rate of change ∂Ψ/∂t = −i(−½Ψ″ + VΨ), each with real and imaginary parts, stepped forward in time.
   q1aNorm   normalization: |AΨ|² for several shapes, the area counted inside a window ε ≤ |x| ≤ X, how that area
             behaves as the window opens up, and which shapes have no normalizing constant at all. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const def = (v, d) => (v === undefined ? d : v);
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const fmtPi = v => (v / PI).toFixed(2) + 'π';

  // Stage canvases are measured with getBoundingClientRect, which includes the player's CSS scale.
  // Re-fit them to their layout size so drawing coordinates stay in stage pixels at any player width.
  function stageFit(cv, env) {
    if (!env.stage || !cv.box) return;
    const W = cv.box.offsetWidth, H = cv.box.offsetHeight;
    if (!W || !H) return;
    const pr = Math.min(3, (env.pixelRatio ? env.pixelRatio() : 1) || 1);
    if (cv.w !== W || cv.h !== H || cv.dpr !== pr || cv.canvas.width !== Math.round(W * pr)) {
      cv.w = W; cv.h = H; cv.dpr = pr;
      cv.canvas.width = Math.round(W * pr); cv.canvas.height = Math.round(H * pr);
      cv.canvas.style.width = W + 'px'; cv.canvas.style.height = H + 'px';
    }
  }

  // ======================================================================
  // q1aBorn
  // cfg: { shape: 'two'|'lumpy'|'gauss'|'box', a, b, alpha (global phase), beta (relative phase), view: 'phase'|'parts'|'both' }
  // set({ shape, a, b, alpha, beta, view })
  // Units: lengths in arbitrary units; Ψ is normalized numerically on the grid (trapezoid rule).
  // ======================================================================
  const gauss = (x, c, w) => Math.exp(-(x - c) * (x - c) / (4 * w * w));
  const BORN_SHAPES = {
    two: { label: 'Two pieces', rel: true, f: (x, beta) => { const g1 = gauss(x, -1, 0.8), g2 = gauss(x, 1, 0.8), ph2 = -2.5 * x + beta; return [g1 * Math.cos(2.5 * x) + g2 * Math.cos(ph2), g1 * Math.sin(2.5 * x) + g2 * Math.sin(ph2)]; } },
    lumpy: { label: 'Lumpy', rel: true, f: (x, beta) => { const g1 = Math.exp(-(x + 1.3) * (x + 1.3) / (2 * 0.55 * 0.55)), g2 = 0.75 * Math.exp(-(x - 1.1) * (x - 1.1) / (2 * 0.7 * 0.7)), ph2 = -2.5 * x + beta; return [g1 * Math.cos(4 * x) + g2 * Math.cos(ph2), g1 * Math.sin(4 * x) + g2 * Math.sin(ph2)]; } },
    gauss: { label: 'Gaussian', f: x => { const g = gauss(x, 0, 0.9); return [g * Math.cos(2 * x), g * Math.sin(2 * x)]; } },
    // a box of width 4 with a winding phase; half weight on the edge nodes makes the trapezoid area exact
    box: { label: 'Box', f: x => { const w = x > 1e-9 && x < 4 - 1e-9 ? 1 : (Math.abs(x) < 1e-9 || Math.abs(x - 4) < 1e-9 ? 0.5 : 0); return [w * Math.cos(2.5 * x), w * Math.sin(2.5 * x)]; } }
  };

  QM.sim('q1aBorn', {
    title: 'The Born rule',
    tag: 'WAVE FUNCTION AND PROBABILITY',
    mount(env, cfg) {
      const st = { shape: BORN_SHAPES[cfg.shape] ? cfg.shape : 'two', a: def(cfg.a, -1), b: def(cfg.b, 1), alpha: def(cfg.alpha, 0), beta: def(cfg.beta, 0), view: cfg.view || 'phase' };
      const n = 961, X0 = -6, X1 = 6, dx = (X1 - X0) / (n - 1);
      const xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n), rho = new Float64Array(n), cum = new Float64Array(n);
      for (let i = 0; i < n; i++) xs[i] = X0 + i * dx;
      let rmax = 1, pmax = 1;
      function compute() {
        const sh = BORN_SHAPES[st.shape];
        for (let i = 0; i < n; i++) { const v = sh.f(xs[i], st.beta); re[i] = v[0]; im[i] = v[1]; }
        let tot = 0;
        for (let i = 1; i < n; i++) tot += 0.5 * dx * (re[i] * re[i] + im[i] * im[i] + re[i - 1] * re[i - 1] + im[i - 1] * im[i - 1]);
        const k = 1 / Math.sqrt(tot || 1), ca = Math.cos(st.alpha) * k, sa = Math.sin(st.alpha) * k;
        rmax = 0; pmax = 0;
        for (let i = 0; i < n; i++) {
          const a = re[i], b = im[i];
          re[i] = a * ca - b * sa; im[i] = a * sa + b * ca;
          rho[i] = re[i] * re[i] + im[i] * im[i];
          rmax = Math.max(rmax, Math.abs(re[i]), Math.abs(im[i])); pmax = Math.max(pmax, rho[i]);
          cum[i] = i ? cum[i - 1] + 0.5 * dx * (rho[i] + rho[i - 1]) : 0;
        }
      }
      // cumulative probability at any x, by linear interpolation of the trapezoid sums
      const cumAt = x => {
        const u = (U.clamp(x, X0, X1) - X0) / dx, i = Math.min(n - 2, Math.floor(u)), f = u - i;
        return cum[i] + f * (cum[i + 1] - cum[i]);
      };
      // the state is normalized to the grid, but a smooth shape is chosen so the scales stay fixed while phases change
      compute();
      const scale0 = { two: null, lumpy: null, gauss: null, box: null };
      const scales = () => { if (!scale0[st.shape]) { const keep = st.alpha; st.alpha = 0; let pm = 0, rm = 0; for (let k = 0; k < 8; k++) { const b0 = st.beta; st.beta = k * PI / 4; compute(); pm = Math.max(pm, pmax); rm = Math.max(rm, rmax); st.beta = b0; } st.alpha = keep; compute(); scale0[st.shape] = { p: pm, r: rm }; } return scale0[st.shape]; };

      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      let betaSl = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Wave function', options: Object.keys(BORN_SHAPES).map(k => [k, BORN_SHAPES[k].label]), value: st.shape, onChange: v => { st.shape = v; sync(); compute(); } });
        UI.slider(ctl, { label: 'Left end $a$', min: -6, max: 6, step: 0.05, value: st.a, fmt: v => v.toFixed(2), onInput: v => { st.a = v; } });
        UI.slider(ctl, { label: 'Right end $b$', min: -6, max: 6, step: 0.05, value: st.b, fmt: v => v.toFixed(2), onInput: v => { st.b = v; } });
        UI.slider(ctl, { label: 'Global phase $\\alpha$ (multiplies all of $\\Psi$)', min: 0, max: TAU, step: 0.01, value: st.alpha, fmt: fmtPi, onInput: v => { st.alpha = v; compute(); } });
        betaSl = UI.slider(ctl, { label: 'Relative phase $\\beta$ (multiplies the right-hand piece only)', min: 0, max: TAU, step: 0.01, value: st.beta, fmt: fmtPi, onInput: v => { st.beta = v; compute(); } });
        UI.seg(ctl, { label: 'Show', options: [['phase', 'Density + phase'], ['parts', 'Re and Im'], ['both', 'Both']], value: st.view, onChange: v => { st.view = v; } });
        UI.msg(ctl, 'The wave function is kept normalized for you. The bright area between the gold lines is $P(a \\le x \\le b) = \\int_a^b |\\Psi|^2\\,\\dd x$. Lengths are in arbitrary units.');
      }
      function sync() { if (betaSl) betaSl.el.style.display = BORN_SHAPES[st.shape].rel ? '' : 'none'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'P', label: '$P(a \\le x \\le b)$' }, { key: 'tot', label: 'total probability' }, { key: 'w', label: 'width $b - a$' }, { key: 'pa', label: '$|\\Psi|^2$ at $x = a$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'Re $\\Psi$', color: QM.col('purple') }, { label: 'Im $\\Psi$', color: QM.col('teal') }, { label: 'the ends $a$ and $b$; the bright area between them is $P(a \\le x \\le b)$', color: QM.col('gold') }]);

      function draw() {
        stageFit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const sc = scales();
        const lo = Math.min(st.a, st.b), hi = Math.max(st.a, st.b);
        const padL = env.stage ? 60 : 30, padR = env.stage ? 30 : 14, top = fs * 3.2, bot = h - fs * 3.6;
        const both = st.view === 'both', showD = st.view !== 'parts', showR = st.view !== 'phase';
        const gap = both ? fs * 2.2 : 0, hR = both ? (bot - top - gap) * 0.42 : bot - top;
        const FR = showR ? P.frame(padL, top, w - padL - padR, hR, [X0, X1], [-sc.r * 1.15, sc.r * 1.15]) : null;
        const FD = showD ? P.frame(padL, both ? top + hR + gap : top, w - padL - padR, both ? bot - top - hR - gap : bot - top, [X0, X1], [-sc.p * 0.06, sc.p * 1.18]) : null;
        if (FR) {
          P.grid(ctx, FR, c, { font: fs, yticks: [0], ylabels: false, xticks: FD ? false : undefined, nx: 12 });
          P.path(ctx, FR, xs, re, { color: c.purple, width: env.stage ? 2.5 : 2 });
          P.path(ctx, FR, xs, im, { color: c.teal, width: env.stage ? 2.5 : 2 });
          P.text(ctx, 'Re Ψ', FR.x + 4, FR.y + fs * 0.4, { font: lab(fs), color: c.purple });
          P.text(ctx, 'Im Ψ', FR.x + fs * 4, FR.y + fs * 0.4, { font: lab(fs), color: c.teal });
          [lo, hi].forEach(v => P.vline(ctx, FR, v, { color: c.gold, width: 1.5, alpha: 0.8 }));
        }
        if (FD) {
          P.grid(ctx, FD, c, { font: fs, yticks: [0], ylabels: false, nx: 12 });
          // the whole density faint, the part between a and b at full strength: that area is the probability
          P.phaseArea(ctx, FD, xs, re, im, { mode: mode, scale: 1, alpha: 0.22, outline: false });
          const i0 = Math.max(0, Math.ceil((lo - X0) / dx)), i1 = Math.min(n - 1, Math.floor((hi - X0) / dx));
          if (i1 > i0) P.phaseArea(ctx, FD, xs.subarray(i0, i1 + 1), re.subarray(i0, i1 + 1), im.subarray(i0, i1 + 1), { mode: mode, scale: 1, alpha: 0.95, outline: false });
          P.path(ctx, FD, xs, rho, { color: c.fg, width: env.stage ? 2 : 1.5, alpha: 0.85 });
          [lo, hi].forEach(v => P.vline(ctx, FD, v, { color: c.gold, width: env.stage ? 2.5 : 2 }));
          P.text(ctx, '|Ψ|²', FD.x + 4, FD.y + fs * 0.4, { font: lab(fs + 1), color: c.fg2 });
          P.phaseWheel(ctx, FD.x + FD.w - fs * 1.8, FD.y + fs * 1.6, fs * 1.1, mode, c);
          P.text(ctx, 'phase', FD.x + FD.w - fs * 1.8, FD.y + fs * 3.6, { font: mono(fs - 3), color: c.fg3, align: 'center' });
        }
        const F = FD || FR;
        P.text(ctx, 'a', F.X(lo), top - fs * 0.6, { font: mono(fs), color: c.gold, align: 'center' });
        P.text(ctx, 'b', F.X(hi), top - fs * 0.6, { font: mono(fs), color: c.gold, align: 'center' });
        P.text(ctx, 'x', F.x + F.w - 4, F.y + F.h - 8, { font: mono(fs), color: c.fg2, align: 'right' });
        const Pab = cumAt(hi) - cumAt(lo), tot = cum[n - 1];
        P.text(ctx, 'P(a ≤ x ≤ b) = ' + Pab.toFixed(3), padL, fs * 1.3, { font: mono(fs + 2), color: c.gold });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const ia = Math.round((U.clamp(lo, X0, X1) - X0) / dx);
        ro.set('P', Pab.toFixed(3)); ro.set('tot', tot.toFixed(3)); ro.set('w', (hi - lo).toFixed(2)); ro.set('pa', U.fmt(rho[ia], 3));
      }
      env.loop(() => { if (!env.stage) draw(); });
      return {
        frame() { draw(); },
        set(p) {
          if (p.shape && BORN_SHAPES[p.shape]) st.shape = p.shape;
          ['a', 'b', 'alpha', 'beta', 'view'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          sync(); compute();
        }
      };
    }
  });

  // ======================================================================
  // q1aTerms
  // cfg: { state: 'rest'|'moving'|'wiggly'|'two', potential: 'none'|'step'|'ramp'|'well', autoplay (default false) }
  // set({ state, potential, play, step, reset })
  // Units ħ = m = 1. Split-step solver on [−16, 16] with no absorber (so the total stays exactly 1);
  // the panels show [−8, 8]. The terms are evaluated with central differences on the solver grid.
  // ======================================================================
  const TERM_STATES = {
    rest: { label: 'Bump at rest', f: x => [Math.exp(-(x + 1) * (x + 1) / (4 * 0.64)), 0] },
    moving: { label: 'Moving packet', f: x => { const a = Math.exp(-(x + 3) * (x + 3) / (4 * 0.64)); return [a * Math.cos(1.5 * x), a * Math.sin(1.5 * x)]; } },
    wiggly: { label: 'Wiggly bump', f: x => [Math.exp(-(x + 1) * (x + 1) / (4 * 1.0)) * Math.cos(3 * (x + 1)), 0] },
    two: { label: 'Two bumps', f: x => [Math.exp(-(x + 2.5) * (x + 2.5) / (4 * 0.36)) + Math.exp(-(x - 2.5) * (x - 2.5) / (4 * 0.36)), 0] }
  };
  const TERM_POTS = {
    none: { label: 'None', V: () => 0 },
    step: { label: 'Step', V: x => 1.5 * 0.5 * (1 + Math.tanh((x - 1) / 0.2)) },
    ramp: { label: 'Ramp', V: x => 0.3 * x },
    well: { label: 'Well', V: x => 0.15 * x * x }
  };

  QM.sim('q1aTerms', {
    title: 'Reading the equation term by term',
    tag: 'SCHRÖDINGER EQUATION',
    mount(env, cfg) {
      const st = { state: TERM_STATES[cfg.state] ? cfg.state : 'rest', pot: TERM_POTS[cfg.potential] ? cfg.potential : 'none', playing: !!cfg.autoplay };
      const sim = new QM.num.TDSE({ n: 1024, xmin: -16, xmax: 16, dt: 0.002, absorb: 0 });
      const W0 = -8, W1 = 8;
      const i0 = Math.round((W0 - sim.xmin) / sim.dx), i1 = Math.round((W1 - sim.xmin) / sim.dx), m = i1 - i0 + 1;
      const xs = new Float64Array(m), Ar = new Float64Array(m), Ai = new Float64Array(m), Kr = new Float64Array(m), Ki = new Float64Array(m), Pr = new Float64Array(m), Pi = new Float64Array(m), Dr = new Float64Array(m), Di = new Float64Array(m), Vw = new Float64Array(m);
      for (let j = 0; j < m; j++) xs[j] = sim.x[i0 + j];
      let sPsi = 1, sTerm = 1, acc = 0;
      function terms() {
        const re = sim.re, im = sim.im, dx2 = sim.dx * sim.dx;
        let tmax = 0;
        for (let j = 0; j < m; j++) {
          const i = i0 + j;
          Ar[j] = re[i]; Ai[j] = im[i]; Vw[j] = sim.V[i];
          Kr[j] = -0.5 * (re[i + 1] - 2 * re[i] + re[i - 1]) / dx2; Ki[j] = -0.5 * (im[i + 1] - 2 * im[i] + im[i - 1]) / dx2;
          Pr[j] = sim.V[i] * re[i]; Pi[j] = sim.V[i] * im[i];
          const Rr = Kr[j] + Pr[j], Ri = Ki[j] + Pi[j];
          Dr[j] = Ri; Di[j] = -Rr; // ∂Ψ/∂t = −i (ĤΨ)
          tmax = Math.max(tmax, Math.hypot(Kr[j], Ki[j]), Math.hypot(Pr[j], Pi[j]), Math.hypot(Rr, Ri));
        }
        return tmax;
      }
      function reset() {
        sim.setPotential(TERM_POTS[st.pot].V);
        sim.setState(TERM_STATES[st.state].f);
        acc = 0;
        let pm = 0; for (let i = 0; i < sim.n; i++) pm = Math.max(pm, Math.hypot(sim.re[i], sim.im[i]));
        sPsi = pm * 1.25;
        sTerm = Math.max(0.05, terms() * 1.15);
      }
      reset();

      const cv = env.canvas({ aspect: cfg.aspect || 16 / 11, narrowAspect: 0.9 });
      let bPlay = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Starting wave function', options: Object.keys(TERM_STATES).map(k => [k, TERM_STATES[k].label]), value: st.state, onChange: v => { st.state = v; reset(); } });
        UI.seg(ctl, { label: 'Potential $V(x)$', options: Object.keys(TERM_POTS).map(k => [k, TERM_POTS[k].label]), value: st.pot, onChange: v => { st.pot = v; reset(); } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Step', onClick: () => { sim.step(25); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Units $\\hbar = m = 1$. **Step** advances time by $0.05$. The three lower panels share one vertical scale, so their sizes can be compared directly.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'tot', label: 'total $\\int|\\Psi|^2\\,\\dd x$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'k', label: 'max bending term' }, { key: 'v', label: 'max $|V\\Psi|$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'real part', color: QM.col('purple') }, { label: 'imaginary part', color: QM.col('teal') }, { label: '$V(x)$', color: QM.col('potentialLine') }]);

      function draw() {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 17 : 12;
        const tm = terms();
        if (tm * 1.05 > sTerm) sTerm = tm * 1.05;
        const padL = env.stage ? 40 : 18, padR = env.stage ? 24 : 12, top = fs * 2.0, bottom = fs * 4.4, gap = fs * 2.3;
        const ph = (h - top - bottom - 3 * gap) / 4;
        const titles = [['Ψ', 'the wave function'], ['−½ ∂²Ψ/∂x²', 'the bending term'], ['V Ψ', 'the potential term'], ['∂Ψ/∂t = −i (bending + potential)', 'the rate of change']];
        const data = [[Ar, Ai, sPsi], [Kr, Ki, sTerm], [Pr, Pi, sTerm], [Dr, Di, sTerm]];
        let vmax = 0; for (let j = 0; j < m; j++) vmax = Math.max(vmax, Math.abs(Vw[j]));
        for (let k = 0; k < 4; k++) {
          const y = top + k * (ph + gap);
          const F = P.frame(padL, y, w - padL - padR, ph, [W0, W1], [-data[k][2], data[k][2]]);
          P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xticks: k === 3 ? undefined : false, nx: 8 });
          if (k === 0 && vmax > 1e-9) {
            const Vs = new Float64Array(m); for (let j = 0; j < m; j++) Vs[j] = Vw[j] / vmax * 0.9 * data[0][2];
            P.potential(ctx, F, xs, Vs, c, { alpha: env.mode() === 'dark' ? 0.45 : 0.5, base: 0 });
          }
          P.path(ctx, F, xs, data[k][0], { color: c.purple, width: env.stage ? 2.5 : 2 });
          P.path(ctx, F, xs, data[k][1], { color: c.teal, width: env.stage ? 2.5 : 2 });
          P.text(ctx, titles[k][0], F.x, y - fs * 0.55, { font: lab(fs + 1), color: c.fg });
          ctx.save(); ctx.font = lab(fs + 1); const tw = ctx.measureText(titles[k][0]).width; ctx.restore();
          P.text(ctx, titles[k][1], F.x + tw + fs, y - fs * 0.55, { font: mono(fs - 1), color: c.fg3 });
        }
        P.text(ctx, 'x', w - padR - 4, h - bottom - 8, { font: mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 't = ' + sim.t.toFixed(2), padL, h - fs * 0.7, { font: mono(fs), color: c.gold });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        let km = 0, vm = 0; for (let j = 0; j < m; j++) { km = Math.max(km, Math.hypot(Kr[j], Ki[j])); vm = Math.max(vm, Math.hypot(Pr[j], Pi[j])); }
        ro.set('t', sim.t.toFixed(2)); ro.set('tot', sim.norm().toFixed(4)); ro.set('x', U.fmt(sim.expX(), 2)); ro.set('k', U.fmt(km, 3)); ro.set('v', U.fmt(vm, 3));
      }
      env.loop(dt => {
        if (!env.stage && st.playing && dt > 0) {
          acc += dt * 0.8;
          const n = Math.min(400, Math.floor(acc / sim.dt));
          if (n > 0) { sim.step(n); acc -= n * sim.dt; }
        }
        if (!env.stage) draw();
      });
      return {
        frame() { draw(); },
        set(p) {
          if (p.state && TERM_STATES[p.state]) st.state = p.state;
          if (p.potential && TERM_POTS[p.potential]) st.pot = p.potential;
          if (p.state || p.potential || p.reset) reset();
          if (p.step) sim.step(Math.round(p.step / sim.dt));
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // q1aNorm
  // cfg: { shape: 'box'|'triangle'|'exp'|'gauss'|'plane'|'tail'|'spike'|'mild', A, X (window half-width), eps (gap) }
  // set({ shape, A, X, eps, normalize })
  // Each shape f has a known area for the window ε ≤ |x| ≤ X (area(X, ε) below, with A = 1) and a total over the
  // whole line (Infinity when it diverges). Lengths are in arbitrary units.
  // ======================================================================
  function erf(x) { // Abramowitz and Stegun 7.1.26, |error| < 1.5e-7
    const s = x < 0 ? -1 : 1, ax = Math.abs(x), t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  }
  const clampW = (X, e, top) => [Math.max(0, e), Math.max(Math.max(0, e), Math.min(X, top))];
  const NORM_SHAPES = {
    box: { label: 'Box', tex: '1 \\text{ for } |x| \\le 1', f2: x => (Math.abs(x) <= 1 ? 1 : 0), total: 2, area: (X, e) => { const [a, b] = clampW(X, e, 1); return 2 * (b - a); } },
    triangle: { label: 'Triangle', tex: '1 - |x| \\text{ for } |x| \\le 1', f2: x => (Math.abs(x) <= 1 ? (1 - Math.abs(x)) * (1 - Math.abs(x)) : 0), total: 2 / 3, area: (X, e) => { const [a, b] = clampW(X, e, 1); return 2 * (Math.pow(1 - a, 3) - Math.pow(1 - b, 3)) / 3; } },
    exp: { label: 'Exponential', tex: 'e^{-|x|}', f2: x => Math.exp(-2 * Math.abs(x)), total: 1, area: (X, e) => { const [a, b] = clampW(X, e, Infinity); return Math.exp(-2 * a) - Math.exp(-2 * b); } },
    gauss: { label: 'Gaussian', tex: 'e^{-x^2/4}', f2: x => Math.exp(-x * x / 2), total: Math.sqrt(TAU), area: (X, e) => { const [a, b] = clampW(X, e, Infinity); return Math.sqrt(TAU) * (erf(b / Math.SQRT2) - erf(a / Math.SQRT2)); } },
    plane: { label: 'Plane wave', tex: 'e^{ikx}', f2: () => 1, total: Infinity, area: (X, e) => { const [a, b] = clampW(X, e, Infinity); return 2 * (b - a); } },
    tail: { label: 'Slow tail', tex: '1/\\sqrt{1 + |x|}', f2: x => 1 / (1 + Math.abs(x)), total: Infinity, area: (X, e) => { const [a, b] = clampW(X, e, Infinity); return 2 * Math.log((1 + b) / (1 + a)); } },
    spike: { label: 'Spike 1/|x|', tex: '1/|x| \\text{ for } |x| \\le 1', singular: true, f2: x => (Math.abs(x) <= 1 && x !== 0 ? 1 / (x * x) : 0), total: Infinity, area: (X, e) => { const [a, b] = clampW(X, e, 1); return a <= 0 ? (b > 0 ? Infinity : 0) : 2 * (1 / a - 1 / Math.max(a, b)); } },
    mild: { label: 'Mild spike', tex: '|x|^{-1/4} \\text{ for } |x| \\le 1', singular: true, f2: x => (Math.abs(x) <= 1 && x !== 0 ? 1 / Math.sqrt(Math.abs(x)) : 0), total: 4, area: (X, e) => { const [a, b] = clampW(X, e, 1); return 4 * (Math.sqrt(b) - Math.sqrt(a)); } }
  };

  QM.sim('q1aNorm', {
    title: 'Normalizing a wave function',
    tag: 'NORMALIZATION',
    mount(env, cfg) {
      const st = { shape: NORM_SHAPES[cfg.shape] ? cfg.shape : 'triangle', A: def(cfg.A, 1), X: def(cfg.X, 4), eps: def(cfg.eps, 0) };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1 });
      let sA = null, sE = null, msg = null;
      const logA = v => Math.pow(10, v);
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Shape $f(x)$', options: Object.keys(NORM_SHAPES).map(k => [k, NORM_SHAPES[k].label]), value: st.shape, onChange: v => { st.shape = v; if (!NORM_SHAPES[v].singular) { st.eps = 0; if (sE) sE.set(Math.log10(1e-4), true); } sync(); } });
        sA = UI.slider(ctl, { label: 'Constant $A$', min: -1.5, max: 1, step: 0.005, value: Math.log10(st.A), fmt: v => U.sig(logA(v), 3), onInput: v => { st.A = logA(v); } });
        UI.slider(ctl, { label: 'Window half-width $X$', min: 0.1, max: 20, step: 0.05, value: st.X, fmt: v => v.toFixed(2), onInput: v => { st.X = v; } });
        sE = UI.slider(ctl, { label: 'Gap around zero $\\varepsilon$', min: -4, max: Math.log10(0.5), step: 0.01, value: Math.log10(Math.max(1e-4, st.eps)), fmt: v => (v <= -3.999 ? '0' : U.sig(Math.pow(10, v), 2)), onInput: v => { st.eps = v <= -3.999 ? 0 : Math.pow(10, v); } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Normalize', kind: 'primary', onClick: () => { const N = NORM_SHAPES[st.shape].total; if (isFinite(N)) { st.A = 1 / Math.sqrt(N); sA.set(Math.log10(st.A), true); msg.el.textContent = ''; } else msg.el.textContent = 'No constant works: the total area under |f|² is infinite.'; } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.A = 1; sA.set(0, true); msg.el.textContent = ''; } });
        msg = UI.msg(ctl, '');
        UI.msg(ctl, 'The counted area is $|A|^2\\int |f|^2\\,\\dd x$ over $\\varepsilon \\le |x| \\le X$. Normalizing means making the area over the **whole line** equal to 1. The gap $\\varepsilon$ matters only for the spikes.');
      }
      function sync() { if (sE) sE.el.style.display = NORM_SHAPES[st.shape].singular ? '' : 'none'; if (msg) msg.el.textContent = ''; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'win', label: 'area in the window' }, { key: 'tot', label: 'total area' }, { key: 'need', label: '$A$ that normalizes' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|A f(x)|^2$', color: QM.col('purple') }, { label: 'counted region and its edges', color: QM.col('gold') }]);

      function draw() {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const sh = NORM_SHAPES[st.shape], A2 = st.A * st.A;
        const padL = env.stage ? 60 : 34, padR = env.stage ? 30 : 14;
        const topY = fs * 3, gap = fs * 4.2, bottom = fs * 3.6;
        const hT = (h - topY - gap - bottom) * 0.55, hB = h - topY - gap - bottom - hT;
        // top: |A f|² with the counted region
        const ymax = Math.max(1.2 * A2, 0.05) * (sh.singular ? 6 : 1.15);
        const FT = P.frame(padL, topY, w - padL - padR, hT, [-5, 5], [0, ymax]);
        P.grid(ctx, FT, c, { font: fs, yticks: [0], ylabels: false, nx: 10 });
        const n = 1001, xs = new Float64Array(n), ys = new Float64Array(n), yc = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const x = -5 + 10 * i / (n - 1), v = A2 * sh.f2(x);
          xs[i] = x; ys[i] = Math.min(v, ymax * 3);
          yc[i] = Math.abs(x) >= st.eps && Math.abs(x) <= st.X ? ys[i] : 0;
        }
        P.area(ctx, FT, xs, ys, { color: c.purple, alpha: 0.14 });
        P.area(ctx, FT, xs, yc, { color: c.gold, alpha: 0.42 });
        P.path(ctx, FT, xs, ys, { color: c.purple, width: env.stage ? 3 : 2.5 });
        [-st.X, st.X].forEach(v => { if (Math.abs(v) <= 5) P.vline(ctx, FT, v, { color: c.gold, width: 2 }); });
        if (sh.singular && st.eps > 0.01) [-st.eps, st.eps].forEach(v => P.vline(ctx, FT, v, { color: c.gold, width: 1.5, alpha: 0.7 }));
        P.text(ctx, '|A f(x)|²', FT.x + 4, FT.y - fs * 0.5, { font: lab(fs + 1), color: c.fg2 });
        P.text(ctx, 'x', FT.x + FT.w - 2, FT.y + FT.h - 8, { font: mono(fs), color: c.fg2, align: 'right' });
        // bottom: the counted area as the window opens up (outward in X, or, for a spike, inward as the gap ε shrinks)
        const Iw = A2 * sh.area(st.X, st.eps);
        const m = 400, Us = new Float64Array(m), Is = new Float64Array(m);
        let FB;
        if (!sh.singular) {
          const Xmax = 20, ytop = 3;
          FB = P.frame(padL, topY + hT + gap, w - padL - padR, hB, [0, Xmax], [0, ytop]);
          P.grid(ctx, FB, c, { font: fs, yticks: [0, 1, 2, 3], nx: 10 });
          for (let j = 0; j < m; j++) { const X = Xmax * (j + 1) / m; Us[j] = X; const I = A2 * sh.area(X, st.eps); Is[j] = isFinite(I) ? Math.min(I, ytop * 1.5) : NaN; }
          P.path(ctx, FB, Us, Is, { color: c.purple, width: env.stage ? 3 : 2.5 });
          if (isFinite(Iw) && Iw <= ytop) P.dot(ctx, FB.X(st.X), FB.Y(Iw), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
          P.text(ctx, 'area in the window, as the half-width X grows', FB.x + 4, FB.y - fs * 0.5, { font: lab(fs + 1), color: c.fg2 });
          P.text(ctx, 'X', FB.x + FB.w - 4, FB.y + FB.h - 8, { font: mono(fs), color: c.fg2, align: 'right' });
        } else {
          // u = −log10 ε runs from 0.3 (ε = 0.5) to 4 (ε = 0.0001): moving right, the gap closes
          const ytop = 6;
          FB = P.frame(padL, topY + hT + gap, w - padL - padR, hB, [0.3, 4], [0, ytop]);
          P.grid(ctx, FB, c, { font: fs, yticks: [0, 2, 4, 6], xticks: [1, 2, 3], fmtX: u => 'ε = ' + ['', '0.1', '0.01', '0.001'][Math.round(u)] });
          P.text(ctx, 'ε → 0', FB.x + FB.w - 4, FB.y + FB.h + fs * 1.6, { font: mono(fs), color: c.fg2, align: 'right' });
          for (let j = 0; j < m; j++) { const u = 0.3 + 3.7 * (j + 1) / m; Us[j] = u; const I = A2 * sh.area(st.X, Math.pow(10, -u)); Is[j] = isFinite(I) ? Math.min(I, ytop * 1.5) : NaN; }
          P.path(ctx, FB, Us, Is, { color: c.purple, width: env.stage ? 3 : 2.5 });
          const u0 = st.eps > 0 ? -Math.log10(st.eps) : 4;
          if (isFinite(Iw) && Iw <= ytop && u0 >= 0.3 && u0 <= 4) P.dot(ctx, FB.X(u0), FB.Y(Iw), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
          if (!isFinite(Iw)) P.text(ctx, 'with no gap the area is infinite: open the gap ε to count around the spike', FB.x + FB.w / 2, FB.Y(4.6), { font: lab(fs), color: c.coral, align: 'center' });
          P.text(ctx, 'area in the window, as the gap ε around zero closes', FB.x + 4, FB.y - fs * 0.5, { font: lab(fs + 1), color: c.fg2 });
        }
        P.hline(ctx, FB, 1, { color: c.gold, width: 1.5, alpha: 0.85 });
        P.text(ctx, 'target: 1', FB.x + FB.w - 4, FB.Y(1) - 8, { font: mono(fs - 1), color: c.gold, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const tot = sh.total;
        ro.set('win', isFinite(Iw) ? U.fmt(Iw, 3) : '∞');
        ro.set('tot', isFinite(tot) ? U.fmt(A2 * tot, 3) : '∞');
        ro.set('need', isFinite(tot) ? U.fmt(1 / Math.sqrt(tot), 3) : 'none');
      }
      env.loop(() => { if (!env.stage) draw(); });
      return {
        frame() { draw(); },
        set(p) {
          if (p.shape && NORM_SHAPES[p.shape]) st.shape = p.shape;
          ['A', 'X', 'eps'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.normalize && isFinite(NORM_SHAPES[st.shape].total)) st.A = 1 / Math.sqrt(NORM_SHAPES[st.shape].total);
          sync();
        }
      };
    }
  });
})();
