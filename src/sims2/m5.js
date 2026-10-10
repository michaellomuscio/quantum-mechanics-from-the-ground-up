/* Part I, unit M5 (functions as vectors) simulations.
   m5Sampling   two functions sampled at N points: the weighted sum of products converges to the inner product
   m5Series     Fourier sine series on [0, 1]: partial sums, coefficient bars, share of the squared length captured
   m5Transform  a shape, shifted and modulated, beside its exact Fourier transform, with widths and Plancherel
   m5Delta      narrow spikes of unit area and the sifting integral, for several spike shapes and test functions
   m5Operators  an operator acting on a test function, with the ratio (Âf)/f as an eigenfunction test */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;

  // "0.1719", "−0.0002 + 1.0000i"
  const fmtZ = (re, im, d) => {
    d = d === undefined ? 4 : d;
    const r = Math.abs(re) < 0.5 * Math.pow(10, -d) ? 0 : re, m = Math.abs(im) < 0.5 * Math.pow(10, -d) ? 0 : im;
    const rs = r.toFixed(d).replace('-', '−');
    if (m === 0) return rs;
    return rs + (m < 0 ? ' − ' : ' + ') + Math.abs(m).toFixed(d) + 'i';
  };

  // ======================================================================
  // m5Sampling: sample f and g at N midpoints of [a, b]; the sum of f*(x_i) g(x_i) Δx tends to ⟨f|g⟩.
  // cfg: { pair: 'line'|'s12'|'s11'|'s23'|'half'|'cplx', n: 8, conj: true }
  // set({ pair, n, conj })
  // ======================================================================
  const PAIRS = {
    line: { label: 'x and 1 − x, on [0, 1]', f: x => [x, 0], g: x => [1 - x, 0], a: 0, b: 1, fl: 'f = x', gl: 'g = 1 − x', exact: () => [1 / 6, 0], exactTex: '1/6' },
    s12: { label: 'sin πx and sin 2πx, on [0, 1]', f: x => [Math.sin(PI * x), 0], g: x => [Math.sin(TAU * x), 0], a: 0, b: 1, fl: 'f = sin πx', gl: 'g = sin 2πx', exact: () => [0, 0], exactTex: '0' },
    s11: { label: 'sin πx with itself, on [0, 1]', f: x => [Math.sin(PI * x), 0], g: x => [Math.sin(PI * x), 0], a: 0, b: 1, fl: 'f = sin πx', gl: 'g = sin πx', exact: () => [0.5, 0], exactTex: '1/2' },
    s23: { label: 'sin 2πx and sin 3πx, on [0, 1]', f: x => [Math.sin(TAU * x), 0], g: x => [Math.sin(3 * PI * x), 0], a: 0, b: 1, fl: 'f = sin 2πx', gl: 'g = sin 3πx', exact: () => [0, 0], exactTex: '0' },
    half: { label: 'sin πx and sin 2πx, on [0, 1/2]', f: x => [Math.sin(PI * x), 0], g: x => [Math.sin(TAU * x), 0], a: 0, b: 0.5, fl: 'f = sin πx', gl: 'g = sin 2πx', exact: () => [2 / (3 * PI), 0], exactTex: '2/3π' },
    cplx: { label: 'e^(2πix) with itself, on [0, 1]', f: x => [Math.cos(TAU * x), Math.sin(TAU * x)], g: x => [Math.cos(TAU * x), Math.sin(TAU * x)], a: 0, b: 1, fl: 'f = e^(2πix)', gl: 'g = e^(2πix)', complex: true, exact: conj => (conj ? [1, 0] : [0, 0]), exactTex: '1' }
  };
  QM.sim('m5Sampling', {
    title: 'Inner products by sampling',
    tag: 'FUNCTIONS AS VECTORS',
    mount(env, cfg) {
      const st = { pair: PAIRS[cfg.pair] ? cfg.pair : 'line', n: cfg.n || 8, conj: cfg.conj !== false };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      const ctl = env.controls;
      let conjCtl = null;
      if (!env.stage) {
        UI.select(ctl, { label: 'Functions $f$ and $g$', options: Object.keys(PAIRS).map(k => [k, PAIRS[k].label]), value: st.pair, onChange: v => { st.pair = v; sync(); } });
        UI.slider(ctl, { label: 'Number of samples $N$', min: 1, max: 100, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; } });
        conjCtl = UI.toggle(ctl, { label: 'Conjugate the first function, $f^*$', value: st.conj, onChange: v => { st.conj = v; } });
        UI.msg(ctl, 'Each bar has height $\\operatorname{Re}\\big(f^*(x_i)\\,g(x_i)\\big)$ and width $\\Delta x$, so its area is one term of the sum. Bars below the axis count as negative.');
      }
      function sync() { if (conjCtl) conjCtl.el.style.display = PAIRS[st.pair].complex ? '' : 'none'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'n', label: 'samples $N$' }, { key: 'sum', label: '$\\sum f^*(x_i)\\,g(x_i)\\,\\Delta x$' }, { key: 'exact', label: 'exact integral' }, { key: 'nf', label: '$\\norm{f}$, sampled' }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), pr = PAIRS[st.pair], N = Math.max(1, Math.round(st.n));
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12, padL = env.stage ? 70 : 44, padR = env.stage ? 30 : 16;
        const conj = pr.complex ? st.conj : true;
        // top: the two functions with their samples
        // vertical ranges fitted to what is drawn
        const prod = x => { const a = pr.f(x), b = pr.g(x), ar = a[0], ai = conj ? -a[1] : a[1]; return [ar * b[0] - ai * b[1], ar * b[1] + ai * b[0]]; };
        let tmn = 0, tmx = 0, pmn = 0, pmx = 0;
        for (let i = 0; i <= 200; i++) { const x = pr.a + (pr.b - pr.a) * i / 200, fv = pr.f(x), gv = pr.g(x), pv = prod(x)[0]; tmn = Math.min(tmn, fv[0], fv[1], gv[0]); tmx = Math.max(tmx, fv[0], fv[1], gv[0]); pmn = Math.min(pmn, pv); pmx = Math.max(pmx, pv); }
        const span = (lo, hi) => { const m = Math.max(0.05, hi - lo) * 0.12; return [lo < -1e-9 ? lo - m : -m * 0.4, hi > 1e-9 ? hi + m : m * 0.4]; };
        const top = P.frame(padL, 20, w - padL - padR, hh * 0.36, [pr.a, pr.b], span(tmn, tmx));
        P.grid(ctx, top, c, { font: fs, yticks: tmn < -0.5 ? [-1, 0, 1] : [0, 0.5, 1], xticks: pr.b === 1 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.125, 0.25, 0.375, 0.5] });
        const dx = (pr.b - pr.a) / N;
        P.fn(ctx, top, x => pr.f(x)[0], { color: c.purple, width: 2.5 });
        if (!pr.complex) P.fn(ctx, top, x => pr.g(x)[0], { color: c.teal, width: 2.5 });
        else P.fn(ctx, top, x => pr.f(x)[1], { color: c.teal, width: 2.5 });
        for (let i = 0; i < N; i++) {
          const x = pr.a + (i + 0.5) * dx;
          P.dot(ctx, top.X(x), top.Y(pr.f(x)[0]), { r: N > 50 ? 2 : 4, color: c.purple, ring: c.bg, ringWidth: 1 });
          P.dot(ctx, top.X(x), top.Y(pr.complex ? pr.f(x)[1] : pr.g(x)[0]), { r: N > 50 ? 2 : 4, color: c.teal, ring: c.bg, ringWidth: 1 });
        }
        P.text(ctx, pr.complex ? 'Re f (purple) and Im f (teal); here g = f' : pr.fl + ' (purple)    ' + pr.gl + ' (teal)', top.x + 4, top.y + fs, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        // bottom: Re(f* g) at the samples as bars of width Δx, with the exact product
        const bot = P.frame(padL, top.y + top.h + (env.stage ? 64 : 46), w - padL - padR, hh - top.h - (env.stage ? 130 : 96), [pr.a, pr.b], span(pmn, pmx));
        const pt = Math.max(Math.abs(pmn), Math.abs(pmx)) < 0.4 ? 0.1 : 0.5;
        P.grid(ctx, bot, c, { font: fs, yticks: [-2, -1.5, -1, -0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 1, 1.5, 2].filter(v => Math.abs(v / pt - Math.round(v / pt)) < 1e-9 && v >= bot.yr[0] && v <= bot.yr[1]), xticks: false });
        let sr = 0, si = 0, nf = 0;
        for (let i = 0; i < N; i++) {
          const x = pr.a + (i + 0.5) * dx, p = prod(x), fv = pr.f(x);
          sr += p[0] * dx; si += p[1] * dx; nf += (fv[0] * fv[0] + fv[1] * fv[1]) * dx;
          const x0 = bot.X(pr.a + i * dx), x1 = bot.X(pr.a + (i + 1) * dx), y0 = bot.Y(0), y1 = bot.Y(p[0]);
          ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = p[0] >= 0 ? c.gold : c.coral;
          ctx.fillRect(x0 + (N < 60 ? 1 : 0), Math.min(y0, y1), Math.max(1, x1 - x0 - (N < 60 ? 2 : 0)), Math.abs(y1 - y0)); ctx.restore();
        }
        P.fn(ctx, bot, x => prod(x)[0], { color: c.fg2, width: 1.5 });
        P.text(ctx, (conj ? 'Re( f* g ) at each sample' : 'Re( f g ) at each sample, with no conjugate') + '; each bar is Δx wide', bot.x + 4, bot.y + fs, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const ex = pr.exact(conj);
        ro.set('n', String(N)); ro.set('sum', fmtZ(sr, si, 4)); ro.set('exact', fmtZ(ex[0], ex[1], 4) + '  (' + (pr.complex && !conj ? '0' : pr.exactTex) + ')'); ro.set('nf', U.fmt(Math.sqrt(nf), 4));
      }
      return { set(p) { if (p.pair && PAIRS[p.pair]) st.pair = p.pair; if (p.n !== undefined) st.n = p.n; if (p.conj !== undefined) st.conj = p.conj; sync(); } };
    }
  });

  // ======================================================================
  // m5Series: Fourier sine series on [0, 1] with φn = √2 sin(nπx). Exact coefficients for each target.
  // cfg: { target: 'plateau'|'bump'|'ramp'|'line'|'cube'|'offset', terms: 5, newest: false }
  // set({ target, terms, newest })
  // ======================================================================
  const S2 = Math.SQRT2;
  const TARGETS = {
    plateau: { label: 'Plateau from 1/4 to 3/4', f: x => (x > 0.25 && x < 0.75 ? 1 : 0), c: n => S2 / (n * PI) * (Math.cos(n * PI / 4) - Math.cos(3 * n * PI / 4)), norm2: 0.5, yr: [-0.3, 1.3] },
    bump: { label: 'Smooth bump, sin² πx', f: x => Math.pow(Math.sin(PI * x), 2), c: n => (n % 2 ? S2 * -4 / (PI * n * (n * n - 4)) : 0), norm2: 3 / 8, yr: [-0.3, 1.3] },
    ramp: { label: 'Ramp, x', f: x => x, c: n => S2 * (n % 2 ? 1 : -1) / (n * PI), norm2: 1 / 3, yr: [-0.4, 1.3] },
    line: { label: 'Tilted line, 1 − 2x', f: x => 1 - 2 * x, c: n => (n % 2 ? 0 : 2 * S2 / (n * PI)), norm2: 1 / 3, yr: [-1.35, 1.35] },
    cube: { label: 'sin³ πx', f: x => Math.pow(Math.sin(PI * x), 3), c: n => (n === 1 ? 3 / (4 * S2) : n === 3 ? -1 / (4 * S2) : 0), norm2: 5 / 16, yr: [-0.3, 1.3] },
    offset: { label: 'Off-center plateau, 0.1 to 0.4', f: x => (x > 0.1 && x < 0.4 ? 1 : 0), c: n => S2 / (n * PI) * (Math.cos(0.1 * n * PI) - Math.cos(0.4 * n * PI)), norm2: 0.3, yr: [-0.3, 1.3] }
  };
  QM.sim('m5Series', {
    title: 'Fourier series on an interval',
    tag: 'FOURIER SERIES',
    mount(env, cfg) {
      const st = { target: TARGETS[cfg.target] ? cfg.target : 'plateau', terms: cfg.terms || 5, newest: !!cfg.newest };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      const ctl = env.controls;
      if (!env.stage) {
        UI.select(ctl, { label: 'Function $f$ on $[0, 1]$', options: Object.keys(TARGETS).map(k => [k, TARGETS[k].label]), value: st.target, onChange: v => { st.target = v; } });
        UI.slider(ctl, { label: 'Terms kept, $N$', min: 1, max: 100, step: 1, value: st.terms, fmt: v => String(v), onInput: v => { st.terms = v; } });
        UI.toggle(ctl, { label: 'Show the newest term, $c_N\\phi_N$', value: st.newest, onChange: v => { st.newest = v; } });
        UI.msg(ctl, 'The purple curve is the partial sum $\\sum_{n \\le N} c_n\\phi_n$ with $\\phi_n = \\sqrt2\\sin(n\\pi x)$. The bars are the coefficients $c_n = \\braket{\\phi_n}{f}$; the ones in the sum are purple.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'N', label: 'terms $N$' }, { key: 'cN', label: '$c_N$' }, { key: 'sum', label: '$\\sum_{n \\le N} c_n^2$' }, { key: 'frac', label: 'share of $\\norm{f}^2$' }, { key: 'max', label: 'max of the sum' }]);
      let cache = null;
      function compute() {
        const T = TARGETS[st.target], N = Math.max(1, Math.round(st.terms)), key = st.target + ':' + N;
        if (cache && cache.key === key) return cache;
        const cs = []; for (let n = 1; n <= 100; n++) cs.push(T.c(n));
        const m = 700, xs = new Float64Array(m + 1), ys = new Float64Array(m + 1);
        let mx = -Infinity;
        for (let i = 0; i <= m; i++) { const x = i / m; let v = 0; for (let n = 1; n <= N; n++) v += cs[n - 1] * S2 * Math.sin(n * PI * x); xs[i] = x; ys[i] = v; mx = Math.max(mx, v); }
        let sum = 0; for (let n = 1; n <= N; n++) sum += cs[n - 1] * cs[n - 1];
        cache = { key: key, T: T, N: N, cs: cs, xs: xs, ys: ys, max: mx, sum: sum };
        return cache;
      }
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), r = compute(), T = r.T, N = r.N;
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12, padL = env.stage ? 70 : 44, padR = env.stage ? 30 : 16;
        const X = P.frame(padL, 28, w - padL - padR, hh * 0.47, [0, 1], T.yr);
        P.grid(ctx, X, c, { font: fs, yticks: T.yr[0] < -1 ? [-1, 0, 1] : [0, 1], xticks: [0, 0.25, 0.5, 0.75, 1] });
        P.fn(ctx, X, T.f, { color: c.fg3, width: 2.5, n: 1400 });
        if (st.newest) P.fn(ctx, X, x => r.cs[N - 1] * S2 * Math.sin(N * PI * x), { color: c.teal, width: 1.5, n: 1400 });
        P.path(ctx, X, r.xs, r.ys, { color: c.purple, width: 2.5 });
        P.text(ctx, 'f (gray) and the sum of ' + N + (N === 1 ? ' term' : ' terms') + ' (purple)', X.x, X.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        const cmax = Math.max(0.05, ...r.cs.slice(0, 40).map(Math.abs)) * 1.15;
        const B = P.frame(X.x, X.y + X.h + (env.stage ? 80 : 58), X.w, hh - X.h - (env.stage ? 165 : 126), [0.3, 40.7], [-cmax, cmax]);
        P.grid(ctx, B, c, { font: fs, yticks: [0], xticks: [1, 5, 10, 15, 20, 25, 30, 35] });
        for (let n = 1; n <= 40; n++) {
          const v = r.cs[n - 1]; if (Math.abs(v) < 1e-9) continue;
          const on = n <= N, x0 = B.X(n - 0.35), x1 = B.X(n + 0.35), y0 = B.Y(0), y1 = B.Y(v);
          ctx.save(); ctx.globalAlpha = on ? 1 : 0.35; ctx.fillStyle = on ? c.purple : c.fg3; ctx.fillRect(x0, Math.min(y0, y1), Math.max(1, x1 - x0), Math.abs(y1 - y0)); ctx.restore();
        }
        P.text(ctx, 'coefficients  cₙ = ⟨φₙ | f⟩  for n = 1 to 40', B.x, B.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('N', String(N)); ro.set('cN', U.fmt(r.cs[N - 1], 4).replace('-', '−')); ro.set('sum', U.fmt(r.sum, 4)); ro.set('frac', (100 * r.sum / T.norm2).toFixed(2) + '%'); ro.set('max', U.fmt(r.max, 3));
      }
      return { set(p) { if (p.target && TARGETS[p.target]) st.target = p.target; if (p.terms !== undefined) st.terms = p.terms; if (p.newest !== undefined) st.newest = p.newest; } };
    }
  });

  // ======================================================================
  // m5Transform: f(x) = e^{i k0 x} s(x − x0) and its Fourier transform φ(k) = (1/√2π) ∫ f e^{−ikx} dx,
  // the course convention, from exact formulas: φ(k) = e^{−i(k − k0) x0} S(k − k0).
  // cfg: { shape: 'box'|'gauss'|'tent'|'twin'|'doublet', w: 1, x0: 0, k0: 0, d: 2 }   set({ shape, w, x0, k0, d })
  // ======================================================================
  const R2P = Math.sqrt(2 * PI);
  const SHAPES = {
    box: { label: 'Box of half-width w', s: (x, p) => (Math.abs(x) < p.w ? 1 : 0), S: (q, p) => [Math.abs(q) < 1e-9 ? 2 * p.w / R2P : 2 * Math.sin(q * p.w) / (q * R2P), 0], jumps: true, tail: K => 2 / (PI * K) },
    gauss: { label: 'Gaussian e^(−x²/4w²)', s: (x, p) => Math.exp(-x * x / (4 * p.w * p.w)), S: (q, p) => [p.w * S2 * Math.exp(-p.w * p.w * q * q), 0] },
    tent: { label: 'Tent of half-width w', s: (x, p) => Math.max(0, 1 - Math.abs(x) / p.w), S: (q, p) => { const u = q * p.w / 2; return [Math.abs(u) < 1e-6 ? p.w / R2P : p.w * Math.pow(Math.sin(u) / u, 2) / R2P, 0]; } },
    twin: { label: 'Two Gaussians at ±d', s: (x, p) => Math.exp(-(x - p.d) * (x - p.d) / (4 * p.w * p.w)) + Math.exp(-(x + p.d) * (x + p.d) / (4 * p.w * p.w)), S: (q, p) => [2 * Math.cos(q * p.d) * p.w * S2 * Math.exp(-p.w * p.w * q * q), 0] },
    doublet: { label: 'Doublet: −1 then +1', s: (x, p) => (x > 0 && x < p.w ? 1 : x < 0 && x > -p.w ? -1 : 0), S: (q, p) => [0, Math.abs(q) < 1e-9 ? 0 : -4 * Math.pow(Math.sin(q * p.w / 2), 2) / (q * R2P)], jumps: true, tail: K => 6 / (PI * K) }
  };
  QM.sim('m5Transform', {
    title: 'A function and its Fourier transform',
    tag: 'FOURIER TRANSFORM',
    mount(env, cfg) {
      const st = { shape: SHAPES[cfg.shape] ? cfg.shape : 'gauss', w: cfg.w || 1, x0: cfg.x0 || 0, k0: cfg.k0 || 0, d: cfg.d === undefined ? 2 : cfg.d };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      const ctl = env.controls;
      let dCtl = null;
      if (!env.stage) {
        UI.select(ctl, { label: 'Shape', options: Object.keys(SHAPES).map(k => [k, SHAPES[k].label]), value: st.shape, onChange: v => { st.shape = v; sync(); } });
        UI.slider(ctl, { label: 'Width $w$', min: 0.3, max: 3, step: 0.05, value: st.w, onInput: v => { st.w = v; } });
        UI.slider(ctl, { label: 'Shift $x_0$', min: -4, max: 4, step: 0.1, value: st.x0, onInput: v => { st.x0 = v; } });
        UI.slider(ctl, { label: 'Wave number $k_0$, multiplying by $e^{ik_0x}$', min: -6, max: 6, step: 0.1, value: st.k0, onInput: v => { st.k0 = v; } });
        dCtl = UI.slider(ctl, { label: 'Separation $d$', min: 0, max: 5, step: 0.1, value: st.d, onInput: v => { st.d = v; } });
        UI.msg(ctl, 'Top: $f(x) = e^{ik_0x}\\,s(x - x_0)$. Bottom: $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,e^{-ikx}\\,\\dd x$. Purple is the real part, teal the imaginary part, gray the size.');
      }
      function sync() { if (dCtl) dCtl.el.style.display = st.shape === 'twin' ? '' : 'none'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'sx', label: '$\\sigma_x$' }, { key: 'sk', label: '$\\sigma_k$' }, { key: 'prod', label: '$\\sigma_x\\sigma_k$' }, { key: 'nx', label: '$\\int\\abs{f}^2\\dd x$' }, { key: 'nk', label: '$\\int\\abs{\\phi}^2\\dd k$' }]);
      const f = x => { const sh = SHAPES[st.shape], v = sh.s(x - st.x0, st); return [v * Math.cos(st.k0 * x), v * Math.sin(st.k0 * x)]; };
      const phi = k => { const sh = SHAPES[st.shape], q = k - st.k0, S = sh.S(q, st), c = Math.cos(-q * st.x0), s = Math.sin(-q * st.x0); return [S[0] * c - S[1] * s, S[0] * s + S[1] * c]; };
      let cache = null;
      function stats() {
        const key = [st.shape, st.w, st.x0, st.k0, st.d].join(':');
        if (cache && cache.key === key) return cache;
        const sh = SHAPES[st.shape], n = 6000, a = -30, b = 30, h = (b - a) / n;
        let m0 = 0, m1 = 0, m2 = 0, d2 = 0;
        for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * h, v = sh.s(x, st), p = v * v; m0 += p; m1 += p * x; m2 += p * x * x; const dv = (sh.s(x + 0.5 * h, st) - sh.s(x - 0.5 * h, st)) / h; d2 += dv * dv; }
        const mean = m1 / m0, sx = Math.sqrt(Math.max(0, m2 / m0 - mean * mean)), sk = sh.jumps ? Infinity : Math.sqrt(d2 / m0);
        let nk = 0; const K = 400, hk = 0.01;
        for (let k = -K; k <= K; k += hk) { const v = sh.S(k, st); nk += (v[0] * v[0] + v[1] * v[1]) * hk; }
        if (sh.tail) nk += sh.tail(K);
        cache = { key: key, sx: sx, sk: sk, nx: m0 * h, nk: nk };
        return cache;
      }
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), r = stats();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12, padL = env.stage ? 70 : 44, padR = env.stage ? 30 : 16;
        let fm = 0.05, pm = 0.05;
        for (let i = 0; i <= 400; i++) { const v = f(-8 + 16 * i / 400); fm = Math.max(fm, Math.hypot(v[0], v[1])); const u = phi(-10 + 20 * i / 400); pm = Math.max(pm, Math.hypot(u[0], u[1])); }
        const X = P.frame(padL, 28, w - padL - padR, hh * 0.36, [-8, 8], [-1.15 * fm, 1.15 * fm]);
        P.grid(ctx, X, c, { font: fs, yticks: [0], ylabels: false, xticks: [-8, -6, -4, -2, 0, 2, 4, 6, 8] });
        P.fn(ctx, X, x => Math.hypot(...f(x)), { color: c.fg3, width: 1.5, n: 1200 });
        P.fn(ctx, X, x => f(x)[0], { color: c.purple, width: 2.5, n: 1200 });
        if (Math.abs(st.k0) > 1e-9) P.fn(ctx, X, x => f(x)[1], { color: c.teal, width: 2.5, n: 1200 });
        P.text(ctx, 'f(x)    x →', X.x, X.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        const K = P.frame(padL, X.y + X.h + (env.stage ? 80 : 58), w - padL - padR, hh - X.h - (env.stage ? 165 : 120), [-10, 10], [-1.15 * pm, 1.15 * pm]);
        P.grid(ctx, K, c, { font: fs, yticks: [0], ylabels: false, xticks: [-8, -6, -4, -2, 0, 2, 4, 6, 8] });
        P.fn(ctx, K, k => Math.hypot(...phi(k)), { color: c.fg3, width: 1.5, n: 1200 });
        P.fn(ctx, K, k => phi(k)[0], { color: c.purple, width: 2.5, n: 1200 });
        P.fn(ctx, K, k => phi(k)[1], { color: c.teal, width: 2.5, n: 1200 });
        P.text(ctx, 'φ(k)    k →', K.x, K.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('sx', U.fmt(r.sx, 3)); ro.set('sk', isFinite(r.sk) ? U.fmt(r.sk, 3) : '∞, f jumps'); ro.set('prod', isFinite(r.sk) ? U.fmt(r.sx * r.sk, 3) : '∞');
        ro.set('nx', U.fmt(r.nx, 3)); ro.set('nk', U.fmt(r.nk, 3));
      }
      return { set(p) { ['w', 'x0', 'k0', 'd'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (p.shape && SHAPES[p.shape]) st.shape = p.shape; sync(); } };
    }
  });

  // ======================================================================
  // m5Delta: narrow spikes δε(x − a) of unit area, and the sifting integral ∫ f(x) δε(x − a) dx → f(a).
  // cfg: { shape: 'box'|'tent'|'gauss'|'lorentz'|'sinc', eps: 0.5, a: 1, fn: 'cos'|'bell'|'rational'|'step' }
  // set({ shape, eps, a, fn })
  // ======================================================================
  const SPIKES = {
    box: { label: 'Box of width ε', d: (y, e) => (Math.abs(y) < e / 2 ? 1 / e : 0), reach: e => e / 2 },
    tent: { label: 'Triangle of half-width ε', d: (y, e) => Math.max(0, (1 - Math.abs(y) / e) / e), reach: e => e },
    gauss: { label: 'Gaussian of width ε', d: (y, e) => Math.exp(-y * y / (2 * e * e)) / (e * Math.sqrt(TAU)), reach: e => 10 * e },
    lorentz: { label: 'Lorentzian, ε / π(x² + ε²)', d: (y, e) => e / (PI * (y * y + e * e)), reach: () => 200 },
    sinc: { label: 'Sum of waves, sin(x/ε) / πx', d: (y, e) => (Math.abs(y) < 1e-9 ? 1 / (PI * e) : Math.sin(y / e) / (PI * y)), reach: e => Math.min(3000, 600 * e + 200), step: e => Math.min(e / 12, 0.05) }
  };
  const TESTS = {
    cos: { label: 'f(x) = cos x', f: x => Math.cos(x), yr: [-1.12, 1.45] },
    bell: { label: 'f(x) = e^(−(x − 1)²)', f: x => Math.exp(-(x - 1) * (x - 1)) },
    rational: { label: 'f(x) = 1/(1 + x²)', f: x => 1 / (1 + x * x) },
    step: { label: 'f(x) = step: 0, then 1 for x > 0', f: x => (x > 0 ? 1 : x < 0 ? 0 : 0.5), far: [0, 1] }
  };
  QM.sim('m5Delta', {
    title: 'Spikes that sift',
    tag: 'THE DELTA FUNCTION',
    mount(env, cfg) {
      const st = { shape: SPIKES[cfg.shape] ? cfg.shape : 'box', eps: cfg.eps || 0.5, a: cfg.a === undefined ? 1 : cfg.a, fn: TESTS[cfg.fn] ? cfg.fn : 'cos' };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.1 });
      const ctl = env.controls;
      if (!env.stage) {
        UI.select(ctl, { label: 'Spike', options: Object.keys(SPIKES).map(k => [k, SPIKES[k].label]), value: st.shape, onChange: v => { st.shape = v; } });
        UI.slider(ctl, { label: 'Width $\\varepsilon$', min: Math.log10(0.01), max: 0, step: 0.01, value: Math.log10(st.eps), fmt: v => U.sig(Math.pow(10, v), 2), onInput: v => { st.eps = Math.pow(10, v); } });
        UI.slider(ctl, { label: 'Position $a$', min: -2, max: 2, step: 0.05, value: st.a, fmt: v => v.toFixed(2), onInput: v => { st.a = v; } });
        UI.select(ctl, { label: 'Test function', options: Object.keys(TESTS).map(k => [k, TESTS[k].label]), value: st.fn, onChange: v => { st.fn = v; } });
        UI.msg(ctl, 'The purple spike always has area one; it is drawn scaled to fit. The gold bar marks the value of $\\int f(x)\\,\\delta_\\varepsilon(x - a)\\,\\dd x$, a weighted average of $f$ near $a$. The gold dot is $f(a)$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'area', label: 'area of the spike' }, { key: 'peak', label: 'height of the spike' }, { key: 'int', label: '$\\int f\\,\\delta_\\varepsilon\\,\\dd x$' }, { key: 'fa', label: '$f(a)$' }, { key: 'diff', label: 'difference' }]);
      let cache = null;
      function compute() {
        const key = [st.shape, st.eps, st.a, st.fn].join(':');
        if (cache && cache.key === key) return cache;
        const sp = SPIKES[st.shape], T = TESTS[st.fn], f = T.f, e = st.eps, R = Math.min(3000, sp.reach(e));
        const h = sp.step ? sp.step(e) : Math.min(e / 40, R / 400, R > 100 ? 0.02 : 1), n = Math.min(1200000, Math.ceil(2 * R / h)), hh = 2 * R / n;
        let area = 0, I = 0;
        for (let i = 0; i < n; i++) { const y = -R + (i + 0.5) * hh, d = sp.d(y, e); area += d * hh; I += f(st.a + y) * d * hh; }
        if (st.shape === 'lorentz') { area += 2 * e / (PI * R); if (T.far) I += (T.far[0] + T.far[1]) * e / (PI * R); } // the tails beyond the window
        cache = { key: key, area: area, I: I, fa: f(st.a), peak: sp.d(0, e) };
        return cache;
      }
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), r = compute(), sp = SPIKES[st.shape], f = TESTS[st.fn].f;
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12, padL = env.stage ? 70 : 44, padR = env.stage ? 30 : 16;
        const F = P.frame(padL, 30, w - padL - padR, hh - (env.stage ? 110 : 76), [-3, 3], TESTS[st.fn].yr || [-0.25, 1.45]);
        P.grid(ctx, F, c, { font: fs, yticks: TESTS[st.fn].yr ? [-1, -0.5, 0, 0.5, 1] : [0, 0.5, 1], xticks: [-3, -2, -1, 0, 1, 2, 3] });
        // the spike, scaled so that its peak sits at 1.3 on this axis
        const sc = 1.3 / r.peak;
        P.fn(ctx, F, x => sp.d(x - st.a, st.eps) * sc, { color: c.purple, width: 2, n: 2400, fill: true, fillAlpha: 0.18 });
        P.fn(ctx, F, f, { color: c.teal, width: 2.5, n: 1200 });
        P.vline(ctx, F, st.a, { color: c.fg3, width: 1 });
        P.hline(ctx, F, r.I, { color: c.gold, width: 3, x0: st.a - 0.45, x1: st.a + 0.45 });
        P.dot(ctx, F.X(st.a), F.Y(r.fa), { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 });
        P.text(ctx, 'spike drawn scaled: true height ' + U.sig(r.peak, 3), F.x + 4, F.y - 10, { size: fs, color: c.purple, font: P.fonts.label(fs) });
        P.text(ctx, TESTS[st.fn].label, F.x + F.w, F.y - 10, { size: fs, color: c.teal, align: 'right', font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('area', U.fmt(r.area, 4)); ro.set('peak', U.sig(r.peak, 3)); ro.set('int', U.fmt(r.I, 4).replace('-', '−')); ro.set('fa', U.fmt(r.fa, 4).replace('-', '−')); ro.set('diff', U.fmt(r.I - r.fa, 4).replace('-', '−'));
      }
      return { set(p) { ['eps', 'a'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (p.shape && SPIKES[p.shape]) st.shape = p.shape; if (p.fn && TESTS[p.fn]) st.fn = p.fn; } };
    }
  });

  // ======================================================================
  // m5Operators: an operator acting on a test function, with the ratio (Âf)/f as an eigenfunction test.
  // Derivatives come from closed forms, so the test is exact.
  // cfg: { op: 'x'|'D'|'D2'|'xD'|'Dx'|'comm'|'H', fn: 'exp'|'sin'|'cos'|'pow'|'gauss'|'xgauss', k: 0.5, n: 2 }
  // set({ op, fn, k, n })
  // ======================================================================
  const OPS = {
    x: { label: 'multiply by x', act: (f, d1, d2, x) => x * f },
    D: { label: 'd/dx', act: (f, d1) => d1 },
    D2: { label: 'd²/dx²', act: (f, d1, d2) => d2 },
    xD: { label: 'x d/dx  (differentiate, then multiply by x)', act: (f, d1, d2, x) => x * d1 },
    Dx: { label: 'd/dx x  (multiply by x, then differentiate)', act: (f, d1, d2, x) => f + x * d1 },
    comm: { label: 'the commutator  x d/dx − d/dx x', act: (f, d1, d2, x) => x * d1 - (f + x * d1) },
    H: { label: '−d²/dx² + x²', act: (f, d1, d2, x) => -d2 + x * x * f }
  };
  const FNS = {
    exp: { label: 'e^(kx)', v: (x, p) => { const e = Math.exp(p.k * x); return [e, p.k * e, p.k * p.k * e]; }, usesK: true },
    sin: { label: 'sin kx', v: (x, p) => [Math.sin(p.k * x), p.k * Math.cos(p.k * x), -p.k * p.k * Math.sin(p.k * x)], usesK: true },
    cos: { label: 'cos kx', v: (x, p) => [Math.cos(p.k * x), -p.k * Math.sin(p.k * x), -p.k * p.k * Math.cos(p.k * x)], usesK: true },
    pow: { label: 'xⁿ', v: (x, p) => { const n = p.n; return [Math.pow(x, n), n ? n * Math.pow(x, n - 1) : 0, n > 1 ? n * (n - 1) * Math.pow(x, n - 2) : 0]; }, usesN: true },
    gauss: { label: 'e^(−x²/2)', v: x => { const e = Math.exp(-x * x / 2); return [e, -x * e, (x * x - 1) * e]; } },
    xgauss: { label: 'x e^(−x²/2)', v: x => { const e = Math.exp(-x * x / 2); return [x * e, (1 - x * x) * e, (x * x * x - 3 * x) * e]; } }
  };
  QM.sim('m5Operators', {
    title: 'Operators and eigenfunctions',
    tag: 'OPERATORS',
    mount(env, cfg) {
      const st = { op: OPS[cfg.op] ? cfg.op : 'D', fn: FNS[cfg.fn] ? cfg.fn : 'exp', k: cfg.k === undefined ? 0.5 : cfg.k, n: cfg.n === undefined ? 2 : cfg.n };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      const ctl = env.controls;
      let kCtl = null, nCtl = null;
      if (!env.stage) {
        UI.select(ctl, { label: 'Operator $\\hat A$', options: Object.keys(OPS).map(k => [k, OPS[k].label]), value: st.op, onChange: v => { st.op = v; } });
        UI.select(ctl, { label: 'Test function $f$', options: Object.keys(FNS).map(k => [k, FNS[k].label]), value: st.fn, onChange: v => { st.fn = v; sync(); } });
        kCtl = UI.slider(ctl, { label: 'Constant $k$', min: -2, max: 2, step: 0.1, value: st.k, fmt: v => v.toFixed(1), onInput: v => { st.k = v; } });
        nCtl = UI.slider(ctl, { label: 'Power $n$', min: 0, max: 4, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; } });
        UI.msg(ctl, 'Purple is $f$ and gold is $\\hat A f$. The teal curve below is the ratio $(\\hat A f)/f$, drawn where $f$ is not close to zero. A flat ratio means $f$ is an eigenfunction, and its height is the eigenvalue.');
      }
      function sync() { if (kCtl) kCtl.el.style.display = FNS[st.fn].usesK ? '' : 'none'; if (nCtl) nCtl.el.style.display = FNS[st.fn].usesN ? '' : 'none'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'op', label: 'operator' }, { key: 'eig', label: 'eigenfunction?' }, { key: 'lam', label: 'eigenvalue' }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), op = OPS[st.op], fn = FNS[st.fn];
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12, padL = env.stage ? 70 : 44, padR = env.stage ? 30 : 16;
        const m = 400, xs = new Float64Array(m + 1), fv = new Float64Array(m + 1), av = new Float64Array(m + 1);
        let big = 0;
        for (let i = 0; i <= m; i++) { const x = -3 + 6 * i / m, v = fn.v(x, st); xs[i] = x; fv[i] = v[0]; av[i] = op.act(v[0], v[1], v[2], x); big = Math.max(big, Math.abs(v[0])); }
        let ymax = 0.5; for (let i = 0; i <= m; i++) ymax = Math.max(ymax, Math.abs(fv[i]), Math.abs(av[i]));
        ymax = Math.min(ymax, 40) * 1.1;
        const T = P.frame(padL, 28, w - padL - padR, hh * 0.5, [-3, 3], [-ymax, ymax]);
        P.grid(ctx, T, c, { font: fs, xticks: [-3, -2, -1, 0, 1, 2, 3] });
        P.path(ctx, T, xs, fv, { color: c.purple, width: 2.5 });
        P.path(ctx, T, xs, av, { color: c.gold, width: 2.5 });
        P.text(ctx, 'f (purple) and Âf (gold)', T.x, T.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        // ratio panel
        const rs = new Float64Array(m + 1); let rmin = Infinity, rmax = -Infinity, rsum = 0, rn = 0;
        for (let i = 0; i <= m; i++) { if (Math.abs(fv[i]) > 1e-3 * big && big > 0) { rs[i] = av[i] / fv[i]; rmin = Math.min(rmin, rs[i]); rmax = Math.max(rmax, rs[i]); rsum += rs[i]; rn++; } else rs[i] = NaN; }
        const mean = rn ? rsum / rn : 0, flat = rn > 10 && (rmax - rmin) < 1e-6 * (1 + Math.abs(mean));
        const lo = flat ? mean - 2 : Math.max(-12, Math.min(-2, rmin)), hi = flat ? mean + 2 : Math.min(12, Math.max(2, rmax));
        const R = P.frame(padL, T.y + T.h + (env.stage ? 70 : 52), w - padL - padR, hh - T.h - (env.stage ? 150 : 112), [-3, 3], [lo, hi]);
        P.grid(ctx, R, c, { font: fs, xticks: false });
        for (let i = 0; i <= m; i++) if (isFinite(rs[i])) rs[i] = Math.max(lo - 1, Math.min(hi + 1, rs[i]));
        P.path(ctx, R, xs, rs, { color: c.teal, width: 2.5 });
        P.text(ctx, 'ratio  (Âf)/f', R.x, R.y - 10, { size: fs, color: c.teal, font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('op', op.label.split('  ')[0]); ro.set('eig', flat ? 'yes' : 'no'); ro.set('lam', flat ? U.fmt(mean, 3).replace('-', '−') : '—');
      }
      return { set(p) { if (p.op && OPS[p.op]) st.op = p.op; if (p.fn && FNS[p.fn]) st.fn = p.fn; if (p.k !== undefined) st.k = p.k; if (p.n !== undefined) st.n = p.n; sync(); } };
    }
  });
})();
