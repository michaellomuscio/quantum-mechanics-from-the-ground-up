/* Part III, Unit 3, lessons 3.7 to 3.12 (q3l7–q3l12) simulations. Units: ħ = 1 (and m = ω = 1 where they appear).
   q3bMomentum  a wave function in position space beside its momentum-space wave function Φ(p), with a momentum
                window whose probability is read out. States: Gaussian packet, two separated humps, a box state,
                a one-sided exponential, and a finite wave train. Every Φ(p) is an exact closed form.
   q3bRobertson the Robertson proof as a picture: for a chosen wave function, z = ⟨f|g⟩ with f = (x − ⟨x⟩)ψ and
                g = (p − ⟨p⟩)ψ is a point in the complex plane; Schwarz keeps it inside a circle of radius σxσp, and
                [x, p] = i fixes Im z = 1/2. Shapes: Gaussian (with an optional twist e^{iβx²}), hyperbolic secant,
                tent, square-well states, two-sided exponential, first excited oscillator state, two humps.
   q3bClock     how fast a state can change: a superposition of the four lowest oscillator levels (ħ = m = ω = 1).
                Live traces of ⟨Q⟩ ± σQ for Q = x or x², the time Δt_Q = σQ/|d⟨Q⟩/dt| and the product σH Δt_Q,
                and the survival probability S(t) against the speed-limit bound cos²(σH t). All exact.
   q3bTwoState  a two-state system H = [[δ/2, W], [W*, −δ/2]] (E₀ = 0, ħ = 1): the two energies against the mismatch
                (an avoided crossing), the amplitudes c₁ and c₂ as turning arrows, and P₁(t), P₂(t) with Rabi's
                amplitude marked. Exact evolution, U = cos(ΔE t/2) − i sin(ΔE t/2) n·σ.
   Nothing here touches the DOM at load time. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const def = (v, d) => (v === undefined ? d : v);
  const minus = s => String(s).replace(/^-/, '−');
  function simpson(f, a, b, n) { n = n || 2000; if (n % 2) n++; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
  function txt(ctx, s, x, y, size, color, o) { o = o || {}; P.text(ctx, s, x, y, { font: o.mono ? mono(size) : lab(size), color: color, align: o.align || 'left', baseline: o.baseline || 'middle', alpha: o.alpha }); }

  // ======================================================================
  // q3bMomentum
  // cfg: { state: 'gauss'|'humps'|'box'|'exp'|'train', sigma (1), p0 (0), d (2.5), n (1), kappa (1), L (6),
  //        wc (window center, 0), ww (window half-width, 1), window (true), states: [list offered] }
  // set({ state, sigma, p0, d, n, kappa, L, wc, ww, window })
  // ======================================================================
  const BOXA = 4, XWALL = -3, XR = [-8, 8];
  const MSTATES = {
    gauss: 'Gaussian packet', humps: 'Two humps', box: 'Particle in a box', exp: 'Released from a wall', train: 'Finite wave train'
  };
  QM.sim('q3bMomentum', {
    title: 'Position space and momentum space',
    tag: 'MOMENTUM-SPACE WAVE FUNCTION',
    mount(env, cfg) {
      const st = {
        state: MSTATES[cfg.state] ? cfg.state : 'gauss', sigma: def(cfg.sigma, 1), p0: def(cfg.p0, 0), d: def(cfg.d, 2.5),
        n: def(cfg.n, 1), kappa: def(cfg.kappa, 1), L: def(cfg.L, 6), wc: def(cfg.wc, 0), ww: def(cfg.ww, 1), window: cfg.window !== false
      };
      const list = (cfg.states || Object.keys(MSTATES)).filter(k => MSTATES[k]);
      // ---------- the states ----------
      const gN = s => Math.pow(TAU * s * s, -0.25);
      function psi(x) { // [re, im]
        const s = st.sigma;
        switch (st.state) {
          case 'gauss': { const a = gN(s) * Math.exp(-x * x / (4 * s * s)); return [a * Math.cos(st.p0 * x), a * Math.sin(st.p0 * x)]; }
          case 'humps': { const e = Math.exp(-st.d * st.d / (2 * s * s)), Nn = 1 / Math.sqrt(2 * (1 + e)); const g = u => gN(s) * Math.exp(-u * u / (4 * s * s)); return [Nn * (g(x - st.d) + g(x + st.d)), 0]; }
          case 'box': { if (Math.abs(x) >= BOXA / 2) return [0, 0]; return [Math.sqrt(2 / BOXA) * Math.sin(st.n * PI * (x + BOXA / 2) / BOXA), 0]; }
          case 'exp': { if (x < XWALL) return [0, 0]; return [Math.sqrt(2 * st.kappa) * Math.exp(-st.kappa * (x - XWALL)), 0]; }
          default: { if (Math.abs(x) >= st.L / 2) return [0, 0]; const a = 1 / Math.sqrt(st.L); return [a * Math.cos(st.p0 * x), a * Math.sin(st.p0 * x)]; }
        }
      }
      function phi2(p) { // |Φ(p)|²
        const s = st.sigma;
        switch (st.state) {
          case 'gauss': return Math.sqrt(2 / PI) * s * Math.exp(-2 * s * s * (p - st.p0) * (p - st.p0));
          case 'humps': { const e = Math.exp(-st.d * st.d / (2 * s * s)), c = Math.cos(p * st.d); return (2 / (1 + e)) * c * c * Math.sqrt(2 / PI) * s * Math.exp(-2 * s * s * p * p); }
          case 'box': { const k = st.n * PI / BOXA, den = k * k - p * p; if (Math.abs(den) < 1e-7 * k * k) return BOXA / (4 * PI); const sg = st.n % 2 ? -1 : 1; return (k * k / (PI * BOXA)) * 2 * (1 - sg * Math.cos(p * BOXA)) / (den * den); }
          case 'exp': return st.kappa / (PI * (st.kappa * st.kappa + p * p));
          default: { const q = p - st.p0; if (Math.abs(q) < 1e-9) return st.L / TAU; const sn = Math.sin(q * st.L / 2); return (2 / (PI * st.L)) * sn * sn / (q * q); }
        }
      }
      function stats() {
        const s = st.sigma;
        switch (st.state) {
          case 'gauss': return { sx: s, mp: st.p0, sp: 1 / (2 * s) };
          case 'humps': { const e = Math.exp(-st.d * st.d / (2 * s * s)); const x2 = (s * s + st.d * st.d + s * s * e) / (1 + e); const p2 = (1 + e * (1 - st.d * st.d / (s * s))) / (4 * s * s * (1 + e)); return { sx: Math.sqrt(x2), mp: 0, sp: Math.sqrt(Math.max(0, p2)) }; }
          case 'box': return { sx: BOXA * Math.sqrt(1 / 12 - 1 / (2 * st.n * st.n * PI * PI)), mp: 0, sp: st.n * PI / BOXA };
          case 'exp': return { sx: 1 / (2 * st.kappa), mp: NaN, sp: Infinity };
          default: return { sx: st.L / Math.sqrt(12), mp: NaN, sp: Infinity };
        }
      }
      function pRange() {
        switch (st.state) {
          case 'gauss': { const hw = Math.max(2.5, 2.7 / st.sigma); return [st.p0 - hw, st.p0 + hw]; }
          case 'humps': { const hw = Math.max(2.5, 2.7 / st.sigma); return [-hw, hw]; }
          case 'box': { const hw = (st.n + 3.2) * PI / BOXA; return [-hw, hw]; }
          case 'exp': return [-8 * st.kappa, 8 * st.kappa];
          default: { const hw = Math.max(2.5, 9 * PI / st.L); return [st.p0 - hw, st.p0 + hw]; }
        }
      }
      const windowProb = () => { const a = st.wc - st.ww, b = st.wc + st.ww; return simpson(p => phi2(p + 1e-9), a, b, 3000); };
      // ---------- controls ----------
      const S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.state = UI.select(ctl, { label: 'Wave function', options: list.map(k => [k, MSTATES[k]]), value: st.state, onChange: v => { st.state = v; sync(); } });
        S.sigma = UI.slider(ctl, { label: 'Packet width $\\sigma$', min: 0.3, max: 2.5, step: 0.05, value: st.sigma, fmt: v => v.toFixed(2), onInput: v => { st.sigma = v; } });
        S.p0 = UI.slider(ctl, { label: 'Mean momentum $p_0$', min: -3, max: 3, step: 0.05, value: st.p0, fmt: v => minus(v.toFixed(2)), onInput: v => { st.p0 = v; } });
        S.d = UI.slider(ctl, { label: 'Hump centers $\\pm d$', min: 0.5, max: 5, step: 0.05, value: st.d, fmt: v => '±' + v.toFixed(2), onInput: v => { st.d = v; } });
        S.n = UI.slider(ctl, { label: 'Box level $n$', min: 1, max: 8, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = Math.round(v); } });
        S.kappa = UI.slider(ctl, { label: 'Decay rate $\\kappa$', min: 0.2, max: 3, step: 0.05, value: st.kappa, fmt: v => v.toFixed(2), onInput: v => { st.kappa = v; } });
        S.L = UI.slider(ctl, { label: 'Train length $L$', min: 1, max: 16, step: 0.1, value: st.L, fmt: v => v.toFixed(1), onInput: v => { st.L = v; } });
        UI.heading(ctl, 'Momentum window');
        S.wc = UI.slider(ctl, { label: 'Window center', min: -20, max: 20, step: 0.05, value: st.wc, fmt: v => minus(v.toFixed(2)), onInput: v => { st.wc = v; } });
        S.ww = UI.slider(ctl, { label: 'Window half-width', min: 0.05, max: 20, step: 0.05, value: st.ww, fmt: v => v.toFixed(2), onInput: v => { st.ww = v; } });
        UI.toggle(ctl, { label: 'Show the window', value: st.window, onChange: v => { st.window = v; } });
        UI.msg(ctl, 'Units: $\\hbar = 1$, so momentum and wave number are the same. The box has width $a = 4$, and the wall sits at $x = -3$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'sx', label: '$\\sigma_x$' }, { key: 'mp', label: '$\\langle p\\rangle$' }, { key: 'sp', label: '$\\sigma_p$' }, { key: 'prod', label: '$\\sigma_x\\sigma_p$' }, { key: 'P', label: 'P(window)' }]);
      function sync() {
        if (!S.sigma) return;
        const on = { sigma: ['gauss', 'humps'], p0: ['gauss', 'train'], d: ['humps'], n: ['box'], kappa: ['exp'], L: ['train'] };
        Object.keys(on).forEach(k => { S[k].el.hidden = on[k].indexOf(st.state) < 0; });
      }
      sync();
      // ---------- drawing ----------
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 10.5 : 12);
        const padL = fs * 2.4, padR = fs * 1.6, top = fs * 2.4, gap = fs * 4.6, bot = fs * 3.4;
        const Hs = h - top - gap - bot, hX = Hs * 0.42, hP = Hs - hX;
        // position space
        const nx = 900, xs = new Float64Array(nx), re = new Float64Array(nx), im = new Float64Array(nx);
        let ymx = 1e-9;
        for (let i = 0; i < nx; i++) { const x = XR[0] + (XR[1] - XR[0]) * i / (nx - 1), v = psi(x); xs[i] = x; re[i] = v[0]; im[i] = v[1]; ymx = Math.max(ymx, v[0] * v[0] + v[1] * v[1]); }
        const F = P.frame(padL, top, w - padL - padR, hX, XR, [0, ymx * 1.18]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [0], ylabels: false, nx: 8 });
        if (st.state === 'box') { ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = mode === 'dark' ? 0.55 : 0.6; ctx.fillRect(F.X(XR[0]), F.y, F.X(-BOXA / 2) - F.X(XR[0]), F.h); ctx.fillRect(F.X(BOXA / 2), F.y, F.X(XR[1]) - F.X(BOXA / 2), F.h); ctx.restore(); }
        if (st.state === 'exp') { ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = mode === 'dark' ? 0.55 : 0.6; ctx.fillRect(F.X(XR[0]), F.y, F.X(XWALL) - F.X(XR[0]), F.h); ctx.restore(); }
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, outlineColor: c.fg });
        txt(ctx, 'position space   |Ψ(x)|², colored by phase', F.x, F.y - fs * 0.9, fs, c.fg2);
        txt(ctx, 'x', F.x + F.w + fs * 0.5, F.Y(0) + fs * 0.3, fs, c.fg2, { mono: true });
        // momentum space
        const pr = pRange(), np = 900, ps = new Float64Array(np), ds = new Float64Array(np);
        let pmx = 1e-9;
        for (let i = 0; i < np; i++) { const p = pr[0] + (pr[1] - pr[0]) * i / (np - 1) + 1e-9; ps[i] = p; ds[i] = phi2(p); pmx = Math.max(pmx, ds[i]); }
        const G = P.frame(padL, top + hX + gap, w - padL - padR, hP, pr, [0, pmx * 1.18]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0], ylabels: false, nx: 8 });
        P.area(ctx, G, ps, ds, { color: c.sky, alpha: mode === 'dark' ? 0.2 : 0.16 });
        if (st.window) {
          const a = Math.max(pr[0], st.wc - st.ww), b = Math.min(pr[1], st.wc + st.ww);
          if (b > a) {
            const m = 300, wx = new Float64Array(m), wy = new Float64Array(m);
            for (let i = 0; i < m; i++) { wx[i] = a + (b - a) * i / (m - 1); wy[i] = phi2(wx[i] + 1e-9); }
            P.area(ctx, G, wx, wy, { color: c.gold, alpha: mode === 'dark' ? 0.5 : 0.42 });
          }
          [st.wc - st.ww, st.wc + st.ww].forEach(v => { if (v >= pr[0] && v <= pr[1]) P.vline(ctx, G, v, { color: c.gold, width: env.stage ? 2 : 1.5 }); });
        }
        P.path(ctx, G, ps, ds, { color: c.sky, width: env.stage ? 3 : 2.2 });
        txt(ctx, 'momentum space   |Φ(p)|²', G.x, G.y - fs * 0.9, fs, c.sky);
        txt(ctx, 'p', G.x + G.w + fs * 0.5, G.Y(0) + fs * 0.3, fs, c.fg2, { mono: true });
        const S0 = stats(), Pw = windowProb();
        if (st.window) txt(ctx, 'P(' + minus((st.wc - st.ww).toFixed(2)) + ' < p < ' + minus((st.wc + st.ww).toFixed(2)) + ') = ' + Pw.toFixed(3), G.x + G.w, G.y - fs * 0.9, fs, c.gold, { align: 'right', mono: true });
        if (!isFinite(S0.sp)) txt(ctx, 'the jump in Ψ makes the tails fall only as 1/p²: σp is infinite', G.x + G.w, G.y + fs * 0.8, fs - 1, c.fg3, { align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('sx', U.fmt(S0.sx, 3)); ro.set('mp', isFinite(S0.mp) ? minus(U.fmt(S0.mp, 3)) : '—'); ro.set('sp', isFinite(S0.sp) ? U.fmt(S0.sp, 3) : '∞');
        ro.set('prod', isFinite(S0.sp) ? U.fmt(S0.sx * S0.sp, 3) : '∞'); ro.set('P', st.window ? Pw.toFixed(3) : '—');
      }
      env.loop(() => { if (!env.stage) draw(); });
      return {
        frame() { draw(); },
        set(p) {
          ['state', 'sigma', 'p0', 'd', 'n', 'kappa', 'L', 'wc', 'ww', 'window'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (S.state) { S.state.set(st.state, true); ['sigma', 'p0', 'd', 'n', 'kappa', 'L', 'wc', 'ww'].forEach(k => S[k] && S[k].set(st[k], true)); }
          sync();
        }
      };
    }
  });

  // ======================================================================
  // q3bRobertson
  // cfg: { shape: 'gauss'|'sech'|'tent'|'well'|'cusp'|'ho1'|'humps', sigma (1), beta (0), n (1), d (2), p0 (0), shapes: [...] }
  // set({ shape, sigma, beta, n, d, p0 })
  // ======================================================================
  const USHAPES = { gauss: 'Gaussian', sech: 'Hyperbolic secant', tent: 'Tent', well: 'Square-well state', cusp: 'Two-sided exponential', ho1: 'Oscillator, first excited state', humps: 'Two humps' };
  QM.sim('q3bRobertson', {
    title: 'The uncertainty bound as a picture',
    tag: 'ROBERTSON RELATION',
    mount(env, cfg) {
      const st = { shape: USHAPES[cfg.shape] ? cfg.shape : 'gauss', sigma: def(cfg.sigma, 1), beta: def(cfg.beta, 0), n: def(cfg.n, 1), d: def(cfg.d, 2), p0: def(cfg.p0, 0) };
      const list = (cfg.shapes || Object.keys(USHAPES)).filter(k => USHAPES[k]);
      // grid with dx = 1/128, so the kinks at 0, ±2, and ±2.5 fall on grid points; derivatives live on cell midpoints
      const NX = 4097, XL = 16, dx = 2 * XL / (NX - 1), M = NX - 1;
      const xs = new Float64Array(NX), re = new Float64Array(NX), im = new Float64Array(NX);
      for (let i = 0; i < NX; i++) xs[i] = -XL + i * dx;
      let R = null;
      function amp(x) { // real envelope before the phases
        const s = st.sigma;
        switch (st.shape) {
          case 'gauss': return Math.exp(-x * x / (4 * s * s));
          case 'sech': return 1 / Math.cosh(x);
          case 'tent': return Math.max(0, 1 - Math.abs(x) / 2.5);
          case 'well': return Math.abs(x) >= 2 ? 0 : Math.sin(st.n * PI * (x + 2) / 4);
          case 'cusp': return Math.exp(-Math.abs(x));
          case 'ho1': return x * Math.exp(-x * x / 2);
          default: { const h = 0.6; return Math.exp(-(x - st.d) * (x - st.d) / (4 * h * h)) + Math.exp(-(x + st.d) * (x + st.d) / (4 * h * h)); }
        }
      }
      function compute() {
        const tw = st.shape === 'gauss' ? st.beta : 0;
        for (let i = 0; i < NX; i++) { const x = xs[i], a = amp(x), ph = tw * x * x + st.p0 * x; re[i] = a * Math.cos(ph); im[i] = a * Math.sin(ph); }
        let nn = 0;
        for (let i = 0; i < M; i++) { const r = 0.5 * (re[i] + re[i + 1]), q = 0.5 * (im[i] + im[i + 1]); nn += (r * r + q * q) * dx; }
        const k = 1 / Math.sqrt(nn);
        for (let i = 0; i < NX; i++) { re[i] *= k; im[i] *= k; }
        let mx = 0, mp = 0;
        for (let i = 0; i < M; i++) {
          const xm = xs[i] + 0.5 * dx, r = 0.5 * (re[i] + re[i + 1]), q = 0.5 * (im[i] + im[i + 1]), dr = (re[i + 1] - re[i]) / dx, dq = (im[i + 1] - im[i]) / dx;
          mx += xm * (r * r + q * q) * dx; mp += (r * dq - q * dr) * dx;
        }
        let sx2 = 0, sp2 = 0, zr = 0, zi = 0;
        for (let i = 0; i < M; i++) {
          const u = xs[i] + 0.5 * dx - mx, r = 0.5 * (re[i] + re[i + 1]), q = 0.5 * (im[i] + im[i + 1]), dr = (re[i + 1] - re[i]) / dx, dq = (im[i + 1] - im[i]) / dx;
          const gr = dq - mp * r, gi = -dr - mp * q; // g = −iψ′ − ⟨p⟩ψ
          sx2 += u * u * (r * r + q * q) * dx; sp2 += (gr * gr + gi * gi) * dx;
          zr += u * (r * gr + q * gi) * dx; zi += u * (r * gi - q * gr) * dx;
        }
        R = { mx: mx, mp: mp, sx: Math.sqrt(sx2), sp: Math.sqrt(sp2), zr: zr, zi: zi };
      }
      const S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.shape = UI.select(ctl, { label: 'Wave function', options: list.map(k => [k, USHAPES[k]]), value: st.shape, onChange: v => { st.shape = v; sync(); compute(); } });
        S.sigma = UI.slider(ctl, { label: 'Width $\\sigma$', min: 0.4, max: 2, step: 0.02, value: st.sigma, fmt: v => v.toFixed(2), onInput: v => { st.sigma = v; compute(); } });
        S.beta = UI.slider(ctl, { label: 'Twist $\\beta$ in $e^{i\\beta x^2}$', min: -1, max: 1, step: 0.01, value: st.beta, fmt: v => minus(v.toFixed(2)), onInput: v => { st.beta = v; compute(); } });
        S.n = UI.slider(ctl, { label: 'Well level $n$', min: 1, max: 4, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = Math.round(v); compute(); } });
        S.d = UI.slider(ctl, { label: 'Hump centers $\\pm d$', min: 0, max: 4, step: 0.05, value: st.d, fmt: v => '±' + v.toFixed(2), onInput: v => { st.d = v; compute(); } });
        S.p0 = UI.slider(ctl, { label: 'Mean momentum $p_0$', min: -3, max: 3, step: 0.05, value: st.p0, fmt: v => minus(v.toFixed(2)), onInput: v => { st.p0 = v; compute(); } });
        UI.msg(ctl, 'Units: $\\hbar = 1$. Here $f = (x - \\langle x\\rangle)\\psi$ and $g = (\\hat p - \\langle p\\rangle)\\psi$, so $\\sigma_x = \\lVert f\\rVert$ and $\\sigma_p = \\lVert g\\rVert$. The square well has width 4 and the tent half-width 2.5.');
      }
      function sync() {
        if (!S.sigma) return;
        S.sigma.el.hidden = ['gauss', 'humps'].indexOf(st.shape) < 0; S.beta.el.hidden = st.shape !== 'gauss';
        S.n.el.hidden = st.shape !== 'well'; S.d.el.hidden = st.shape !== 'humps';
      }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'sx', label: '$\\sigma_x$' }, { key: 'sp', label: '$\\sigma_p$' }, { key: 'pr', label: '$\\sigma_x\\sigma_p$' }, { key: 'zr', label: '$\\operatorname{Re} z$' }, { key: 'zi', label: '$\\operatorname{Im} z$' }]);
      compute();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 0.85 });
      const f3 = v => minus((Math.abs(v) < 5e-4 ? 0 : v).toFixed(3));
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 10.5 : 12);
        const narrow = w < 560;
        // panel rectangles
        const pad = fs * 2.2;
        const A = narrow ? { x: pad, y: fs * 2.4, w: w - 2 * pad, h: h * 0.36 } : { x: pad, y: fs * 2.6, w: w * 0.5 - pad * 1.5, h: h - fs * 6.2 };
        const Bx = narrow ? { x: pad, y: A.y + A.h + fs * 4, w: w - 2 * pad, h: h - (A.y + A.h + fs * 4) - fs * 2.6 } : { x: w * 0.5 + pad * 0.5, y: fs * 2.6, w: w * 0.5 - pad * 1.5, h: h - fs * 6.2 };
        // the wave function
        let ym = 1e-9; for (let i = 0; i < NX; i++) ym = Math.max(ym, re[i] * re[i] + im[i] * im[i]);
        const vx = st.shape === 'humps' ? 7 : 6;
        const F = P.frame(A.x, A.y, A.w, A.h, [-vx, vx], [0, ym * 1.2]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [0], ylabels: false, nx: 6 });
        if (st.shape === 'well') { ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = mode === 'dark' ? 0.55 : 0.6; ctx.fillRect(F.X(-vx), F.y, F.X(-2) - F.X(-vx), F.h); ctx.fillRect(F.X(2), F.y, F.X(vx) - F.X(2), F.h); ctx.restore(); }
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, outlineColor: c.fg });
        txt(ctx, '|ψ(x)|², colored by phase', F.x, F.y - fs * 0.9, fs, c.fg2);
        // the complex plane of z
        const pr = R.sx * R.sp, Rz = Math.max(0.75, 1.15 * pr, 1.15 * Math.hypot(R.zr, R.zi));
        const ux = Bx.w / (2 * Rz), uy = Bx.h / (1.3 * Rz), u = Math.min(ux, uy);
        const ox = Bx.x + Bx.w / 2, oy = Bx.y + Bx.h - 0.12 * Rz * u;
        const X = v => ox + v * u, Y = v => oy - v * u;
        ctx.save(); ctx.beginPath(); ctx.rect(Bx.x, Bx.y, Bx.w, Bx.h); ctx.clip();
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X(-Rz), Y(0)); ctx.lineTo(X(Rz), Y(0)); ctx.moveTo(X(0), Y(-0.12 * Rz)); ctx.lineTo(X(0), Y(1.15 * Rz)); ctx.stroke();
        ctx.strokeStyle = c.gold; ctx.lineWidth = env.stage ? 3 : 2.2; ctx.beginPath(); ctx.moveTo(X(-Rz), Y(0.5)); ctx.lineTo(X(Rz), Y(0.5)); ctx.stroke();
        // z lives in the upper half-plane, so only the upper half of each circle is drawn
        ctx.strokeStyle = c.teal; ctx.lineWidth = env.stage ? 2 : 1.5; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(X(0), Y(0), 0.5 * u, PI, TAU); ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = c.purple; ctx.lineWidth = env.stage ? 3 : 2.4; ctx.beginPath(); ctx.arc(X(0), Y(0), pr * u, PI, TAU); ctx.stroke();
        ctx.restore();
        P.dot(ctx, X(R.zr), Y(R.zi), { r: env.stage ? 8 : 6, color: c.fg, ring: c.bg, ringWidth: 2 });
        txt(ctx, 'z', X(R.zr) + fs * 0.7, Y(R.zi) - fs * 0.8, fs + 2, c.fg, { mono: true });
        txt(ctx, 'Im z = ħ/2', X(Rz) - 4, Y(0.5) - fs * 0.75, fs - 1, c.gold, { align: 'right' });
        txt(ctx, 'Re z', X(Rz) - 2, Y(0) + fs * 0.9, fs - 1, c.fg3, { align: 'right', mono: true });
        txt(ctx, 'Im z', X(0) + 6, Bx.y + fs * 0.4, fs - 1, c.fg3, { mono: true });
        txt(ctx, 'purple circle: radius σxσp = ' + pr.toFixed(3), Bx.x, Bx.y - fs * 0.9, fs, c.purple);
        txt(ctx, 'teal circle: the bound ħ/2', Bx.x + Bx.w, Bx.y - fs * 0.9, fs, c.teal, { align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('sx', U.fmt(R.sx, 3)); ro.set('sp', U.fmt(R.sp, 3)); ro.set('pr', U.fmt(pr, 3)); ro.set('zr', f3(R.zr)); ro.set('zi', f3(R.zi));
      }
      env.loop(() => { if (!env.stage) draw(); });
      return {
        frame() { draw(); },
        set(p) {
          ['shape', 'sigma', 'beta', 'n', 'd', 'p0'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (S.shape) { S.shape.set(st.shape, true); ['sigma', 'beta', 'n', 'd', 'p0'].forEach(k => S[k].set(st[k], true)); }
          sync(); compute();
        }
      };
    }
  });

  // ======================================================================
  // q3bClock
  // cfg: { preset: 'two'|'tilt'|'skip'|'three'|'four', obs: 'x'|'x2', mags: [4], phases: [4], speed (1), autoplay }
  // set({ preset, obs, mags, phases, speed, reset, play })
  // ======================================================================
  const CPRE = {
    two: { label: 'ψ₀ + ψ₁, equal weights', m: [1, 1, 0, 0] },
    tilt: { label: 'Mostly ψ₀, a little ψ₁', m: [3, 1, 0, 0] },
    skip: { label: 'ψ₀ + ψ₂', m: [1, 0, 1, 0] },
    three: { label: 'ψ₀ + ψ₁ + ψ₂', m: [1, 1, 1, 0] },
    four: { label: 'ψ₀ + ψ₁ + ψ₂ + ψ₃', m: [1, 1, 1, 1] }
  };
  const NB = 8; // basis size for exact matrix elements of x, x², x⁴ on states with n ≤ 3
  const XM = (() => { const m = []; for (let i = 0; i < NB; i++) { m.push(new Float64Array(NB)); } for (let n = 0; n < NB - 1; n++) { const v = Math.sqrt((n + 1) / 2); m[n][n + 1] = v; m[n + 1][n] = v; } return m; })();
  const mmul = (A, B) => { const C = []; for (let i = 0; i < NB; i++) { const r = new Float64Array(NB); for (let j = 0; j < NB; j++) { let t = 0; for (let k = 0; k < NB; k++) t += A[i][k] * B[k][j]; r[j] = t; } C.push(r); } return C; };
  const X2M = mmul(XM, XM), X4M = mmul(X2M, X2M);
  QM.sim('q3bClock', {
    title: 'How fast can a state change?',
    tag: 'ENERGY AND TIME',
    mount(env, cfg) {
      const st = { preset: CPRE[cfg.preset] ? cfg.preset : 'two', obs: cfg.obs === 'x2' ? 'x2' : 'x', mags: null, phases: (cfg.phases || [0, 0, 0, 0]).slice(), speed: def(cfg.speed, 1), playing: cfg.autoplay !== false, t: 0, minProd: Infinity };
      st.mags = (cfg.mags || CPRE[st.preset].m).slice();
      let cf = null, sH = 0, Emean = 0;
      function prep() {
        let nn = 0; st.mags.forEach(m => { nn += m * m; });
        nn = Math.sqrt(nn) || 1;
        cf = st.mags.map((m, k) => [m / nn * Math.cos(st.phases[k] || 0), m / nn * Math.sin(st.phases[k] || 0)]);
        let e1 = 0, e2 = 0; cf.forEach((z, k) => { const p = z[0] * z[0] + z[1] * z[1], E = k + 0.5; e1 += p * E; e2 += p * E * E; });
        Emean = e1; sH = Math.sqrt(Math.max(0, e2 - e1 * e1));
        st.minProd = Infinity;
      }
      function coefAt(t) { const out = []; for (let n = 0; n < NB; n++) { if (n < 4) { const ph = -(n + 0.5) * t, c = cf[n]; out.push([c[0] * Math.cos(ph) - c[1] * Math.sin(ph), c[0] * Math.sin(ph) + c[1] * Math.cos(ph)]); } else out.push([0, 0]); } return out; }
      function ev(M, c) { let s = 0; for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) { if (!M[i][j]) continue; s += M[i][j] * (c[i][0] * c[j][0] + c[i][1] * c[j][1]); } return s; }
      function qstats(t) {
        const c = coefAt(t);
        if (st.obs === 'x') { const m = ev(XM, c), m2 = ev(X2M, c); return { m: m, s: Math.sqrt(Math.max(0, m2 - m * m)) }; }
        const m = ev(X2M, c), m2 = ev(X4M, c); return { m: m, s: Math.sqrt(Math.max(0, m2 - m * m)) };
      }
      function rate(t) { const h = 1e-4; return (qstats(t + h).m - qstats(t - h).m) / (2 * h); }
      function survival(t) { let re = 0, im = 0; cf.forEach((z, k) => { const p = z[0] * z[0] + z[1] * z[1], ph = -(k + 0.5) * t; re += p * Math.cos(ph); im += p * Math.sin(ph); }); return re * re + im * im; }
      const bound = t => { const u = sH * t; return u >= PI / 2 ? 0 : Math.cos(u) * Math.cos(u); };
      prep();
      // ---------- controls ----------
      const S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.preset = UI.select(ctl, { label: 'Starting state', options: Object.keys(CPRE).map(k => [k, CPRE[k].label]), value: st.preset, onChange: v => { st.preset = v; st.mags = CPRE[v].m.slice(); st.phases = [0, 0, 0, 0]; syncSliders(); prep(); st.t = 0; } });
        S.obs = UI.seg(ctl, { label: 'Watch the observable', options: [['x', 'Position $x$'], ['x2', '$x^2$']], value: st.obs, onChange: v => { st.obs = v; st.minProd = Infinity; } });
        UI.heading(ctl, 'Weights of the levels');
        S.m = [0, 1, 2, 3].map(k => UI.slider(ctl, { label: 'Weight of $\\psi_' + k + '$', min: 0, max: 3, step: 0.05, value: st.mags[k], fmt: v => v.toFixed(2), onInput: v => { st.mags[k] = v; prep(); st.t = 0; } }));
        S.ph = [1, 2, 3].map(k => UI.slider(ctl, { label: 'Phase of $\\psi_' + k + '$', min: 0, max: TAU, step: 0.01, value: st.phases[k], fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { st.phases[k] = v; prep(); st.t = 0; } }));
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.t = 0; st.minProd = Infinity; } });
        UI.msg(ctl, 'Units: $\\hbar = m = \\omega = 1$, so $E_n = n + \\tfrac12$ and one period is $2\\pi$. Weights are rescaled so the state is normalized.');
      }
      function syncSliders() { if (!S.m) return; S.m.forEach((sl, k) => sl.set(st.mags[k], true)); S.ph.forEach((sl, i) => sl.set(st.phases[i + 1], true)); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'sH', label: '$\\sigma_H$' }, { key: 'dt', label: '$\\Delta t_Q$' }, { key: 'pr', label: '$\\sigma_H\\,\\Delta t_Q$' }, { key: 'mn', label: 'smallest so far' }, { key: 'S', label: 'survival $S(t)$' }]);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 11, narrowAspect: 0.9 });
      const TW = 4 * PI;
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 10.5 : 12);
        const padL = fs * 2.8, padR = fs * 1.6, W = w - padL - padR;
        const g1 = fs * 3.6, top = fs * 2.2, avail = h - top - 2 * g1 - fs * 3.4;
        const H1 = avail * 0.37, H2 = avail * 0.36, H3 = avail * 0.27;
        const t = st.t, c0 = coefAt(t);
        // 1. the state in the well
        const nx = 360, xs = new Float64Array(nx), re = new Float64Array(nx), im = new Float64Array(nx), Vs = new Float64Array(nx);
        let ym = 0.2;
        for (let i = 0; i < nx; i++) { const x = -4.5 + 9 * i / (nx - 1); xs[i] = x; let r = 0, q = 0; for (let n = 0; n < 4; n++) { const ps = QM.num.hoPsi(n, x); r += c0[n][0] * ps; q += c0[n][1] * ps; } re[i] = r; im[i] = q; ym = Math.max(ym, r * r + q * q); Vs[i] = x * x / 2; }
        const F = P.frame(padL, top, W, H1, [-4.5, 4.5], [0, Math.max(0.65, ym * 1.15)]);
        const vsc = F.yr[1] * 0.9 / 10.1;
        P.potential(ctx, F, xs, Vs.map(v => v * vsc), c, { alpha: mode === 'dark' ? 0.45 : 0.55, base: 0 });
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, outlineColor: c.fg });
        const q0 = qstats(t), mx = st.obs === 'x' ? q0.m : null;
        if (mx !== null) P.vline(ctx, F, mx, { color: c.gold, width: 1.6, y0: 0, y1: F.yr[1] * 0.92 });
        txt(ctx, '|Ψ(x, t)|² in the oscillator well', F.x, F.y - fs * 0.7, fs, c.fg2);
        // 2. <Q> ± σQ over time
        const yq = st.obs === 'x' ? [-2.4, 2.4] : [-0.5, 7];
        const G = P.frame(padL, top + H1 + g1, W, H2, [0, TW], yq);
        P.grid(ctx, G, c, { font: fs - 1, ny: 4, xticks: [0, PI, 2 * PI, 3 * PI, 4 * PI], fmtX: P.fmtPi(1) });
        const m = 400, ts = new Float64Array(m), mean = new Float64Array(m), up = [], dn = [];
        for (let i = 0; i < m; i++) { const tt = TW * i / (m - 1), qs = qstats(tt); ts[i] = tt; mean[i] = qs.m; up.push([G.X(tt), G.Y(qs.m + qs.s)]); dn.push([G.X(tt), G.Y(qs.m - qs.s)]); }
        ctx.save(); G.clip(ctx); ctx.fillStyle = c.gold; ctx.globalAlpha = mode === 'dark' ? 0.16 : 0.14; ctx.beginPath(); up.concat(dn.reverse()).forEach((pt, i) => (i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath(); ctx.fill(); ctx.restore();
        P.path(ctx, G, ts, mean, { color: c.gold, width: env.stage ? 3 : 2.2 });
        const tl = t % TW, ql = qstats(tl), rl = rate(tl), dt = ql.s / Math.max(1e-9, Math.abs(rl));
        if (isFinite(dt) && dt < 50) {
          const t2 = Math.min(TW, tl + dt), y2 = ql.m + Math.sign(rl) * ql.s * (t2 - tl) / dt;
          ctx.save(); G.clip(ctx);
          P.path(ctx, G, [tl, t2], [ql.m, ql.m], { color: c.sky, width: env.stage ? 3.5 : 2.6, clip: false });
          P.path(ctx, G, [tl, t2], [ql.m, y2], { color: c.fg2, width: 1.4, clip: false });
          ctx.restore();
        }
        P.dot(ctx, G.X(tl), G.Y(ql.m), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
        txt(ctx, (st.obs === 'x' ? '⟨x⟩' : '⟨x²⟩') + ' with ± one standard deviation; blue: Δt, the time to move one σ at the present speed', G.x, G.y - fs * 0.8, fs, c.fg2);
        // 3. survival probability and the speed limit
        const B = P.frame(padL, top + H1 + g1 + H2 + g1, W, H3, [0, TW], [0, 1.08]);
        P.grid(ctx, B, c, { font: fs - 1, yticks: [0, 0.5, 1], xticks: [0, PI, 2 * PI, 3 * PI, 4 * PI], fmtX: P.fmtPi(1) });
        const ss = new Float64Array(m), bb = new Float64Array(m);
        for (let i = 0; i < m; i++) { ss[i] = survival(ts[i]); bb[i] = bound(ts[i]); }
        P.path(ctx, B, ts, bb, { color: c.coral, width: env.stage ? 2.5 : 2 });
        P.path(ctx, B, ts, ss, { color: c.purple, width: env.stage ? 3 : 2.4 });
        P.dot(ctx, B.X(tl), B.Y(survival(tl)), { r: env.stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        txt(ctx, 'survival probability S(t) = |⟨Ψ(0)|Ψ(t)⟩|²', B.x, B.y - fs * 0.8, fs, c.purple);
        txt(ctx, 'coral: the lower limit cos²(σH t)', B.x + B.w, B.y - fs * 0.8, fs, c.coral, { align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        // readouts
        const prod = sH * dt;
        if (isFinite(prod) && t > 0) st.minProd = Math.min(st.minProd, prod);
        ro.set('t', U.fmt(t, 2)); ro.set('sH', U.fmt(sH, 3)); ro.set('dt', isFinite(dt) && dt < 1e6 ? U.fmt(dt, 3) : '∞');
        ro.set('pr', isFinite(prod) && prod < 1e6 ? U.fmt(prod, 3) : '∞'); ro.set('mn', isFinite(st.minProd) ? U.fmt(st.minProd, 3) : '—'); ro.set('S', U.fmt(survival(t), 3));
      }
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) st.t += dt * st.speed * 0.9;
        draw();
      });
      return {
        frame(s) { if (st.playing) st.t = 0.9 * st.speed * s.T; draw(); },
        set(p) {
          if (p.preset && CPRE[p.preset]) { st.preset = p.preset; st.mags = CPRE[p.preset].m.slice(); st.phases = [0, 0, 0, 0]; }
          if (p.mags) st.mags = p.mags.slice();
          if (p.phases) st.phases = p.phases.slice();
          if (p.obs) st.obs = p.obs === 'x2' ? 'x2' : 'x';
          if (p.speed !== undefined) st.speed = p.speed;
          if (p.play !== undefined) st.playing = !!p.play;
          if (S.preset) { S.preset.set(st.preset, true); S.obs.set(st.obs, true); syncSliders(); }
          prep(); if (p.reset) st.t = 0;
        }
      };
    }
  });

  // ======================================================================
  // q3bTwoState
  // cfg: { delta (0), W (1), chi (0), start: '1'|'2'|'plus'|'iplus', speed (1), autoplay }
  // set({ delta, W, chi, start, speed, play, reset, tween: { delta, W }, at, dur })
  // ======================================================================
  const TSTART = { '1': 'State |1⟩', '2': 'State |2⟩', plus: '(|1⟩ + |2⟩)/√2', iplus: '(|1⟩ + i|2⟩)/√2' };
  function tsInit(k) { const r = Math.SQRT1_2; return k === '2' ? [0, 0, 1, 0] : k === 'plus' ? [r, 0, r, 0] : k === 'iplus' ? [r, 0, 0, r] : [1, 0, 0, 0]; }
  QM.sim('q3bTwoState', {
    title: 'Two coupled states',
    tag: 'TWO-STATE SYSTEMS',
    mount(env, cfg) {
      const N = QM.num;
      const st = { delta: def(cfg.delta, 0), W: def(cfg.W, 1), chi: def(cfg.chi, 0), start: TSTART[cfg.start] ? cfg.start : '1', speed: def(cfg.speed, 1), playing: cfg.autoplay !== false, t: 0, tw: [] };
      const field = () => ({ x: 2 * st.W * Math.cos(st.chi), y: -2 * st.W * Math.sin(st.chi), z: st.delta });
      const dE = () => Math.hypot(st.delta, 2 * st.W);
      const stateAt = t => N.spin.evolve(tsInit(st.start), field(), t);
      const P2 = t => { const s = stateAt(t); return s[2] * s[2] + s[3] * s[3]; };
      const S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.start = UI.select(ctl, { label: 'Starting state', options: Object.keys(TSTART).map(k => [k, TSTART[k]]), value: st.start, onChange: v => { st.start = v; st.t = 0; } });
        S.delta = UI.slider(ctl, { label: 'Mismatch $\\delta = H_{11} - H_{22}$', min: -4, max: 4, step: 0.05, value: st.delta, fmt: v => minus(v.toFixed(2)), onInput: v => { st.delta = v; st.t = 0; } });
        S.W = UI.slider(ctl, { label: 'Coupling size $\\abs{W}$', min: 0, max: 2, step: 0.02, value: st.W, fmt: v => v.toFixed(2), onInput: v => { st.W = v; st.t = 0; } });
        S.chi = UI.slider(ctl, { label: 'Coupling phase: $W = \\abs{W}e^{i\\chi}$', min: 0, max: TAU, step: 0.01, value: st.chi, fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { st.chi = v; st.t = 0; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.t = 0; } });
        UI.msg(ctl, 'Units: $\\hbar = 1$, and the energies are measured from $E_0$, the average of the two diagonal entries. The arrows show the complex amplitudes $c_1$ and $c_2$; their squared lengths are $P_1$ and $P_2$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'dE', label: '$\\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}$' }, { key: 'amp', label: '$4\\abs{W}^2/\\Delta E^2$' }, { key: 'T', label: 'period $2\\pi\\hbar/\\Delta E$' }, { key: 't', label: 'time $t$' }, { key: 'P2', label: '$P_2(t)$' }]);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.95 });
      function arrowDial(ctx, c, cx, cy, r, z, col, label, fs) {
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = c.grid; ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke(); ctx.restore();
        const m = Math.hypot(z[0], z[1]);
        if (m > 0.02) P.arrow(ctx, cx, cy, cx + r * z[0], cy - r * z[1], { color: col, width: env.stage ? 3.5 : 2.6, head: Math.max(7, Math.min(14, r * m * 0.35)) });
        else P.dot(ctx, cx, cy, { r: 3, color: col, ring: false });
        txt(ctx, label, cx, cy + r + fs * 1.1, fs, col, { align: 'center' });
        txt(ctx, 'P = ' + (m * m).toFixed(2), cx, cy + r + fs * 2.4, fs - 1, c.fg2, { align: 'center', mono: true });
      }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 10.5 : 12);
        const padL = fs * 2.6, padR = fs * 1.6, top = fs * 2.3, gap = fs * 4.4, bot = fs * 3.4;
        const Hs = h - top - gap - bot, hA = Hs * 0.5, hB = Hs - hA;
        const wA = (w - padL - padR) * 0.56;
        // (A) levels against the mismatch
        const dr = 4, er = Math.max(2.2, 0.5 * Math.hypot(dr, 2 * st.W) * 1.08);
        const A = P.frame(padL, top, wA, hA, [-dr, dr], [-er, er]);
        P.grid(ctx, A, c, { font: fs - 1, ny: 4, nx: 8 });
        P.fn(ctx, A, d => d / 2, { color: c.fg3, width: 1.2 });
        P.fn(ctx, A, d => -d / 2, { color: c.fg3, width: 1.2 });
        P.fn(ctx, A, d => 0.5 * Math.hypot(d, 2 * st.W), { color: c.coral, width: env.stage ? 3 : 2.4 });
        P.fn(ctx, A, d => -0.5 * Math.hypot(d, 2 * st.W), { color: c.sky, width: env.stage ? 3 : 2.4 });
        P.vline(ctx, A, st.delta, { color: c.gold, width: 1.5 });
        P.dot(ctx, A.X(st.delta), A.Y(0.5 * dE()), { r: env.stage ? 6 : 4.5, color: c.coral, ring: c.bg });
        P.dot(ctx, A.X(st.delta), A.Y(-0.5 * dE()), { r: env.stage ? 6 : 4.5, color: c.sky, ring: c.bg });
        txt(ctx, 'energies E± against the mismatch δ (gray: no coupling)', A.x, A.y - fs * 0.8, fs, c.fg2);
        txt(ctx, 'δ', A.x + A.w + fs * 0.5, A.Y(-er) + fs * 0.2, fs, c.fg2, { mono: true });
        // (B) amplitudes as turning arrows
        const s0 = stateAt(st.t), bx = padL + wA + fs * 3, bw = w - padR - bx, r = Math.min(bw * 0.2, hA * 0.3);
        const c1 = [s0[0], s0[1]], c2 = [s0[2], s0[3]];
        txt(ctx, 'amplitudes c₁ and c₂ in the complex plane', bx, top - fs * 0.8, fs, c.fg2);
        arrowDial(ctx, c, bx + bw * 0.27, top + hA * 0.45, r, c1, c.purple, 'c₁  (state |1⟩)', fs);
        arrowDial(ctx, c, bx + bw * 0.75, top + hA * 0.45, r, c2, c.teal, 'c₂  (state |2⟩)', fs);
        // (C) probabilities over time
        const per = 2 * PI / Math.max(1e-6, dE()), TW = Math.max(4 * PI, Math.min(60, 2.2 * per));
        const G = P.frame(padL, top + hA + gap, w - padL - padR, hB, [0, TW], [0, 1.08]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 0.5, 1], nx: 8 });
        const n = 500, ts = new Float64Array(n), p1 = new Float64Array(n), p2 = new Float64Array(n);
        for (let i = 0; i < n; i++) { const t = TW * i / (n - 1), sv = stateAt(t); ts[i] = t; p2[i] = sv[2] * sv[2] + sv[3] * sv[3]; p1[i] = 1 - p2[i]; }
        if (st.start === '1') P.hline(ctx, G, 4 * st.W * st.W / (dE() * dE() || 1), { color: c.gold, width: 1.5 });
        P.path(ctx, G, ts, p1, { color: c.purple, width: env.stage ? 3 : 2.2 });
        P.path(ctx, G, ts, p2, { color: c.teal, width: env.stage ? 3 : 2.2 });
        const tl = st.t % TW;
        P.vline(ctx, G, tl, { color: c.fg3, width: 1 });
        P.dot(ctx, G.X(tl), G.Y(1 - P2(tl)), { r: env.stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        P.dot(ctx, G.X(tl), G.Y(P2(tl)), { r: env.stage ? 6 : 4.5, color: c.teal, ring: c.bg });
        txt(ctx, 'purple: P₁(t)   teal: P₂(t)' + (st.start === '1' ? '   gold: Rabi amplitude 4|W|²/ΔE²' : ''), G.x, G.y - fs * 0.8, fs, c.fg2);
        txt(ctx, 't', G.x + G.w + fs * 0.5, G.Y(0) + fs * 0.3, fs, c.fg2, { mono: true });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('dE', U.fmt(dE(), 3)); ro.set('amp', U.fmt(4 * st.W * st.W / (dE() * dE() || 1), 3)); ro.set('T', dE() > 1e-6 ? U.fmt(per, 3) : '∞'); ro.set('t', U.fmt(st.t, 2)); ro.set('P2', U.fmt(P2(st.t), 3));
      }
      const KEYS = { delta: [() => st.delta, v => { st.delta = v; }], W: [() => st.W, v => { st.W = v; }] };
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) st.t += dt * st.speed;
        draw();
      });
      return {
        frame(s) {
          st.tw.forEach(tw => { const t0 = tw.at !== undefined && s.cues[tw.at] !== undefined ? s.cues[tw.at] : 0; KEYS[tw.key][1](tw.from + (tw.to - tw.from) * U.easeInOut((s.T - t0) / tw.dur)); });
          if (st.playing) st.t = st.speed * s.T;
          draw();
        },
        set(p) {
          ['delta', 'W', 'chi', 'speed'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.start && TSTART[p.start]) st.start = p.start;
          if (p.play !== undefined) st.playing = !!p.play;
          if (p.reset) st.t = 0;
          if (p.tween) Object.keys(p.tween).forEach(k => { if (KEYS[k]) { st.tw = st.tw.filter(t => t.key !== k); st.tw.push({ key: k, from: KEYS[k][0](), to: p.tween[k], at: p.at, dur: p.dur || 2 }); } });
          if (S.start) { S.start.set(st.start, true); S.delta.set(st.delta, true); S.W.set(st.W, true); S.chi.set(st.chi, true); }
        }
      };
    }
  });
})();
