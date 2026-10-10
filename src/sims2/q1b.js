/* Part III, Unit 1, lessons 1.7 to 1.12 (q1l7–q1l12) simulations.
   q1bFlow   probability flowing through an interval: a free Gaussian packet (exact formulas) or two
             counter-propagating plane waves; the current J, the probability between a and b, and the
             running integral of J(a) − J(b), which tracks it exactly (the continuity equation).
   q1bAverages  many copies of one state, each measured once: histogram, running mean, the exact ⟨x⟩ and σx,
             the band ⟨x⟩ ± σx, and a demonstration that measuring one copy twice gives the same result twice.
   q1bSandwich  the momentum sandwich Ψ*(p̂Ψ) for a real shape times a phase (none, e^{ik0x}, or a chirp e^{iβx²}):
             its real part integrates to ⟨p⟩, its imaginary part to zero; ⟨T⟩ = ½∫|Ψ′|² alongside.
   Units ħ = m = 1 throughout. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const def = (v, d) => (v === undefined ? d : v);

  // Abramowitz and Stegun 7.1.26 (error below 1.5e-7)
  function erf(x) {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
  }
  // Free Gaussian packet with ħ = 1 and mass m, exact. o: { x0, s0, k0, m }.
  function packetPars(o, t) {
    const tau = t / (2 * o.m * o.s0 * o.s0);
    return { tau: tau, st: o.s0 * Math.sqrt(1 + tau * tau), c: o.x0 + o.k0 * t / o.m };
  }
  function packetPsi(o, x, t) {
    const tau = t / (2 * o.m * o.s0 * o.s0), u = x - o.x0 - o.k0 * t / o.m;
    // exponent: −u² / (4 s0² (1 + iτ)) + i k0 (x − v0 t / 2); prefactor (2π s0²)^(−1/4) (1 + iτ)^(−1/2)
    const d = 1 + tau * tau, a = -u * u / (4 * o.s0 * o.s0);
    const er = a / d, ei = -a * tau / d + o.k0 * (x - 0.5 * o.k0 * t / o.m);
    const mag = Math.pow(TAU * o.s0 * o.s0, -0.25) * Math.pow(d, -0.25) * Math.exp(er), ph = ei - 0.5 * Math.atan(tau);
    return [mag * Math.cos(ph), mag * Math.sin(ph)];
  }
  function packetRho(o, x, t) { const p = packetPars(o, t), u = x - p.c; return Math.exp(-u * u / (2 * p.st * p.st)) / Math.sqrt(TAU * p.st * p.st); }
  function packetJ(o, x, t) { const p = packetPars(o, t), u = x - p.c; return packetRho(o, x, t) * (o.k0 + u * p.tau / (2 * o.s0 * o.s0 * (1 + p.tau * p.tau))) / o.m; }
  function packetPab(o, a, b, t) { const p = packetPars(o, t), z = x => 0.5 * (1 + erf((x - p.c) / (Math.SQRT2 * p.st))); return z(b) - z(a); }

  // ======================================================================
  // q1bFlow
  // cfg: { mode: 'packet'|'waves', k0 (3), sigma (2), x0 (−14), a (−2), b (3), k (1.5), r (0.6), phi (0), showJ (true) }
  // set({ mode, k0, sigma, a, b, k, r, phi, reset, play })
  // ======================================================================
  QM.sim('q1bFlow', {
    title: 'Probability flowing through an interval',
    tag: 'CONTINUITY EQUATION',
    mount(env, cfg) {
      const st = {
        mode: cfg.mode || 'packet', k0: def(cfg.k0, 3), s0: def(cfg.sigma, 2), x0: def(cfg.x0, -14),
        a: def(cfg.a, -2), b: def(cfg.b, 3), k: def(cfg.k, 1.5), r: def(cfg.r, 0.6), phi: def(cfg.phi, 0),
        showJ: cfg.showJ !== false, playing: cfg.autoplay !== false, speed: def(cfg.speed, 1), t: 0
      };
      const XR = [-16, 16];
      const startX = k => (k > 0 ? -14 : k < 0 ? 14 : 0);
      let hist = [], integ = 0, lastJd = null;
      const pk = () => ({ x0: st.x0, s0: st.s0, k0: st.k0, m: 1 });
      const ends = () => (st.a <= st.b ? [st.a, st.b] : [st.b, st.a]);
      function waveAt(x, t) { // e^{i(kx − ωt)} + r e^{iφ} e^{−i(kx + ωt)}, ω = k²/2
        const w = 0.5 * st.k * st.k, p1 = st.k * x - w * t, p2 = -st.k * x - w * t + st.phi;
        return [Math.cos(p1) + st.r * Math.cos(p2), Math.sin(p1) + st.r * Math.sin(p2)];
      }
      const waveRho = x => 1 + st.r * st.r + 2 * st.r * Math.cos(2 * st.k * x - st.phi);
      const waveJ = () => st.k * (1 - st.r * st.r);
      function wavePab(a, b) { // ∫ρ dx in closed form
        const k2 = 2 * st.k;
        return (1 + st.r * st.r) * (b - a) + (st.r / st.k) * (Math.sin(k2 * b - st.phi) - Math.sin(k2 * a - st.phi));
      }
      const J = (x, t) => (st.mode === 'packet' ? packetJ(pk(), x, t) : waveJ());
      const Pab = t => { const [a, b] = ends(); return st.mode === 'packet' ? packetPab(pk(), a, b, t) : wavePab(a, b); };
      function reset() { st.t = 0; hist = []; integ = 0; lastJd = null; record(0); }
      function record(dt) {
        const [a, b] = ends(), jd = J(a, st.t) - J(b, st.t);
        if (lastJd !== null && dt > 0) integ += 0.5 * (jd + lastJd) * dt;
        lastJd = jd;
        hist.push([st.t, Pab(st.t), Pab(0) + integ]);
        if (hist.length > 4000) hist.splice(0, hist.length - 4000);
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      let pkCtl = [], wvCtl = [], bp = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'State', options: [['packet', 'Moving packet'], ['waves', 'Two plane waves']], value: st.mode, onChange: v => { st.mode = v; sync(); reset(); } });
        pkCtl.push(UI.slider(ctl, { label: 'Packet wave number $k_0$', min: -4, max: 4, step: 0.1, value: st.k0, fmt: v => v.toFixed(1), onInput: v => { st.k0 = v; st.x0 = startX(v); reset(); } }));
        pkCtl.push(UI.slider(ctl, { label: 'Starting width $\\sigma$', min: 0.5, max: 3, step: 0.05, value: st.s0, fmt: v => v.toFixed(2), onInput: v => { st.s0 = v; reset(); } }));
        wvCtl.push(UI.slider(ctl, { label: 'Wave number $k$', min: 0.5, max: 3, step: 0.05, value: st.k, fmt: v => v.toFixed(2), onInput: v => { st.k = v; reset(); } }));
        wvCtl.push(UI.slider(ctl, { label: 'Reflected size $|B|/|A|$', min: 0, max: 1, step: 0.01, value: st.r, fmt: v => v.toFixed(2), onInput: v => { st.r = v; reset(); } }));
        wvCtl.push(UI.slider(ctl, { label: 'Relative phase', min: 0, max: TAU, step: 0.01, value: st.phi, fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { st.phi = v; reset(); } }));
        UI.slider(ctl, { label: 'Left end $a$', min: -12, max: 12, step: 0.1, value: st.a, fmt: v => v.toFixed(1), onInput: v => { st.a = v; reset(); } });
        UI.slider(ctl, { label: 'Right end $b$', min: -12, max: 12, step: 0.1, value: st.b, fmt: v => v.toFixed(1), onInput: v => { st.b = v; reset(); } });
        UI.toggle(ctl, { label: 'Show the current $J(x)$', value: st.showJ, onChange: v => { st.showJ = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Units $\\hbar = m = 1$. The gold arrows at $a$ and $b$ show the current there: pointing right means probability flowing to the right.');
      }
      function sync() { pkCtl.forEach(s => { s.el.hidden = st.mode !== 'packet'; }); wvCtl.forEach(s => { s.el.hidden = st.mode !== 'waves'; }); }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 't', label: 'time $t$' }, { key: 'P', label: '$P_{ab}$' }, { key: 'Ja', label: '$J(a)$' }, { key: 'Jb', label: '$J(b)$' },
        { key: 'dJ', label: '$J(a) - J(b)$' }, { key: 'dP', label: '$\\dd P_{ab}/\\dd t$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'current $J$', color: QM.col('gold') }, { label: '$P_{ab}(t)$', color: QM.col('purple') }, { label: '$P_{ab}(0) + \\int (J(a) - J(b))\\,\\dd t$', color: QM.col('teal') }]);
      reset();
      env.loop(dt => {
        if (st.playing && dt > 0) {
          const h = dt * st.speed * 1.2, n = Math.max(1, Math.ceil(h / 0.01));
          for (let i = 0; i < n; i++) { st.t += h / n; record(h / n); }
        }
        draw();
      });
      const f3 = v => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const padL = fs * 2.6, padR = fs * 2, top = fs * 2.2, bot = fs * 3.6, W = w - padL - padR;
        const Hs = h - top - bot, hF = Hs * 0.4, g1 = fs * 2.6, hJ = Hs * 0.19, g2 = fs * 4.2, hG = Hs - hF - g1 - hJ - g2;
        const [a, b] = ends(), t = st.t;
        const peak = st.mode === 'packet' ? 1 / Math.sqrt(TAU * st.s0 * st.s0) : (1 + st.r) * (1 + st.r);
        const F = P.frame(padL, top, W, hF, XR, [-0.04 * peak, 1.18 * peak]);
        const jm = 1.2 * (st.mode === 'packet' ? Math.max(0.3, Math.abs(st.k0)) * peak : Math.max(0.3, st.k));
        const FJ = P.frame(padL, top + hF + g1, W, hJ, XR, [-jm, jm]);
        P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xticks: false });
        P.grid(ctx, FJ, c, { font: fs, yticks: [0], ylabels: false, nx: 8 });
        // the interval, through both panels
        ctx.save(); ctx.globalAlpha = mode === 'dark' ? 0.13 : 0.09; ctx.fillStyle = c.purple; ctx.fillRect(F.X(a), F.y, F.X(b) - F.X(a), FJ.y + FJ.h - F.y); ctx.restore();
        [a, b].forEach(x => { ctx.save(); ctx.strokeStyle = c.purple; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(Math.round(F.X(x)) + 0.5, F.y); ctx.lineTo(Math.round(F.X(x)) + 0.5, FJ.y + FJ.h); ctx.stroke(); ctx.restore(); });
        P.text(ctx, 'a', F.X(a), F.y - fs * 0.5, { font: mono(fs + 1), color: c.purple, align: 'center' });
        P.text(ctx, 'b', F.X(b), F.y - fs * 0.5, { font: mono(fs + 1), color: c.purple, align: 'center' });
        // the state and its current
        const n = 700, xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n), js = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const x = XR[0] + (XR[1] - XR[0]) * i / (n - 1), v = st.mode === 'packet' ? packetPsi(pk(), x, t) : waveAt(x, t);
          xs[i] = x; re[i] = v[0]; im[i] = v[1]; js[i] = J(x, t);
        }
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, scale: 1, outlineColor: c.fg });
        P.text(ctx, '|Ψ|²', F.x + 4, F.y + fs, { font: mono(fs), color: c.fg2 });
        if (st.showJ) {
          P.path(ctx, FJ, xs, js, { color: c.gold, width: env.stage ? 3 : 2.2 });
          P.text(ctx, 'current J(x)', FJ.x + 4, FJ.y + fs * 0.6, { font: mono(fs), color: c.gold });
        }
        P.text(ctx, 'x', FJ.x + FJ.w + fs * 0.6, FJ.Y(0) + fs * 0.4, { font: mono(fs), color: c.fg2 });
        // arrows for J(a), J(b), in the gap between the panels
        const Ja = J(a, t), Jb = J(b, t), len = 60 * (env.stage ? 1.5 : 1), ya = F.y + F.h + g1 * 0.5;
        [[a, Ja], [b, Jb]].forEach(([x, j]) => {
          const L = U.clamp(len * j / jm * 1.2, -2 * len, 2 * len);
          if (Math.abs(L) > 3) P.arrow(ctx, F.X(x), ya, F.X(x) + L, ya, { color: c.gold, width: env.stage ? 3 : 2.2, head: env.stage ? 12 : 9 });
          else P.dot(ctx, F.X(x), ya, { r: 3, color: c.gold, ring: false });
        });
        // history of P_ab and of P_ab(0) + ∫(J(a) − J(b)) dt
        const tv = Math.max(st.mode === 'packet' ? 12 : 6, t * 1.05);
        let pmax = 1.05;
        if (st.mode === 'waves') { pmax = 0; hist.forEach(r => { pmax = Math.max(pmax, r[1], r[2]); }); pmax = Math.max(0.5, pmax * 1.25); }
        const G = P.frame(padL, top + hF + g1 + hJ + g2, W, hG, [0, tv], [0, pmax]);
        P.grid(ctx, G, c, { font: fs, ny: 3, nx: 6 });
        if (hist.length > 1) {
          const ts = hist.map(r => r[0]), p1 = hist.map(r => r[1]), p2 = hist.map(r => r[2]);
          P.path(ctx, G, ts, p1, { color: c.purple, width: env.stage ? 5 : 4.5 });
          P.path(ctx, G, ts, p2, { color: c.teal, width: env.stage ? 2.2 : 1.6 });
        }
        P.dot(ctx, G.X(t), G.Y(Pab(t)), { r: env.stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        P.text(ctx, st.mode === 'packet' ? 'probability between a and b' : 'area under ρ between a and b', G.x + 4, G.y - fs * 0.6, { font: lab(fs + 1), color: c.fg2 });
        P.text(ctx, 't', G.x + G.w + fs * 0.6, G.Y(0) + fs * 0.4, { font: mono(fs), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        // readouts
        let dP = Ja - Jb;
        if (st.playing && hist.length > 6) { const r1 = hist[hist.length - 1], r0 = hist[hist.length - 6]; if (r1[0] > r0[0]) dP = (r1[1] - r0[1]) / (r1[0] - r0[0]); }
        ro.set('t', U.fmt(t, 2)); ro.set('P', f3(Pab(t))); ro.set('Ja', f3(Ja)); ro.set('Jb', f3(Jb)); ro.set('dJ', f3(Ja - Jb)); ro.set('dP', f3(dP));
      }
      return {
        set(p) {
          ['mode', 'k0', 'a', 'b', 'k', 'r', 'phi', 'showJ', 'speed'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.sigma !== undefined) st.s0 = p.sigma;
          if (p.k0 !== undefined) st.x0 = startX(p.k0);
          if (p.play !== undefined) st.playing = p.play;
          sync(); reset();
        }
      };
    }
  });

  // ======================================================================
  // q1bAverages
  // cfg: { state: 'wall'|'dots'|'lumps'|'gauss', k (power in x^k e^(−x), wall only), rate, stream }
  // set({ state, k, clear, draw: n, twice })
  // ======================================================================
  const gpdf = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (Math.sqrt(TAU) * s);
  const fact = n => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
  const randn = r => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  const AVG_STATES = {
    wall: { label: 'Against a wall', range: k => [-0.3, Math.max(6, 2.5 * k + 4)], pdf: (x, k) => (x <= 0 ? 0 : Math.pow(2, 2 * k + 1) * Math.pow(x, 2 * k) * Math.exp(-2 * x) / fact(2 * k)), draw: (r, k) => { let s = 0; for (let i = 0; i < 2 * k + 1; i++) s -= Math.log(1 - r()); return s / 2; }, mode: k => k, formula: k => 'Ψ ∝ x' + (k === 1 ? '' : ['', '', '²', '³', '⁴'][k]) + ' e^(−x),  x ≥ 0' },
    dots: { label: 'Two dots', range: () => [-4, 4], pdf: x => (Math.abs(x) >= 1 && Math.abs(x) <= 3 ? 0.25 : 0), draw: r => (r() < 0.5 ? -1 : 1) * (1 + 2 * r()), formula: () => 'flat for 1 < |x| < 3, zero elsewhere' },
    lumps: { label: 'Two lumps', range: () => [-3.5, 4], pdf: x => 0.7 * gpdf(x, -1, 0.5) + 0.3 * gpdf(x, 2, 0.45), draw: r => (r() < 0.7 ? -1 + 0.5 * randn(r) : 2 + 0.45 * randn(r)), mode: () => -1, formula: () => '70% near x = −1, 30% near x = 2' },
    gauss: { label: 'Gaussian', range: () => [-4, 4], pdf: x => gpdf(x, 0, 1), draw: r => randn(r), mode: () => 0, formula: () => 'Gaussian, center 0, width 1' }
  };
  function simpsonQ(f, a, b, n) { n = n || 2000; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }

  QM.sim('q1bAverages', {
    title: 'Many copies, one measurement each',
    tag: 'EXPECTATION VALUES',
    mount(env, cfg) {
      const st = { state: cfg.state || 'wall', k: def(cfg.k, 1), stream: cfg.stream !== undefined ? !!cfg.stream : true, rate: def(cfg.rate, 6), t: 0, acc: 0, bins: 48 };
      let rand = U.rng(def(cfg.seed, env.stage ? 5 : (Math.random() * 1e9) >>> 0));
      let xs = [], counts = null, sum = 0, sum2 = 0, trace = [], exact = null, tw = null;
      const S = () => AVG_STATES[st.state] || AVG_STATES.wall;
      function computeExact() {
        const s = S(), r = s.range(st.k), pdf = x => s.pdf(x, st.k);
        const lo = Math.min(r[0], -12), hi = Math.max(r[1], 30);
        const m0 = simpsonQ(pdf, lo, hi, 24000), m1 = simpsonQ(x => x * pdf(x), lo, hi, 24000) / m0, m2 = simpsonQ(x => x * x * pdf(x), lo, hi, 24000) / m0;
        const sd = Math.sqrt(Math.max(0, m2 - m1 * m1));
        let pmax = 0; for (let i = 0; i <= 800; i++) pmax = Math.max(pmax, pdf(r[0] + (r[1] - r[0]) * i / 800));
        exact = { mean: m1, sd: sd, within: simpsonQ(pdf, m1 - sd, m1 + sd, 6000), pmax: pmax, range: r };
      }
      function clear() { xs = []; counts = new Float64Array(st.bins); sum = 0; sum2 = 0; trace = []; }
      function addOne() {
        const x = S().draw(rand, st.k), r = exact.range;
        xs.push(x); sum += x; sum2 += x * x;
        const b = Math.floor((x - r[0]) / ((r[1] - r[0]) / st.bins)); if (b >= 0 && b < st.bins) counts[b]++;
        const n = xs.length; if (n <= 30 || n >= (trace.length ? trace[trace.length - 1][0] * 1.03 : 0)) trace.push([n, sum / n]);
      }
      const draws = k => { for (let i = 0; i < k; i++) addOne(); };
      function twice() { const x1 = S().draw(rand, st.k); tw = { x1: x1, x2: x1 + 0.012 * (exact.range[1] - exact.range[0]) * randn(rand), t0: st.t }; }
      computeExact(); clear();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      let kSl = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'State', options: Object.keys(AVG_STATES).map(k => [k, AVG_STATES[k].label]), value: st.state, onChange: v => { st.state = v; tw = null; computeExact(); clear(); sync(); } });
        kSl = UI.slider(ctl, { label: 'Power $k$ in $x^k e^{-x}$', min: 1, max: 4, step: 1, value: st.k, fmt: v => String(v), onInput: v => { st.k = v; tw = null; computeExact(); clear(); } });
        const row = UI.row(ctl);
        [1, 10, 100, 1000].forEach(k => UI.button(row, { label: k === 1 ? 'Measure 1' : '+' + k, kind: k === 1 ? 'primary' : '', onClick: () => draws(k) }));
        UI.toggle(ctl, { label: 'Keep measuring new copies', value: st.stream, onChange: v => { st.stream = v; } });
        UI.slider(ctl, { label: 'Rate', min: 0, max: 3, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2) + ' per s', onInput: v => { st.rate = Math.pow(10, v); } });
        const row2 = UI.row(ctl);
        UI.button(row2, { label: 'Measure one copy twice', onClick: () => twice() });
        UI.button(row2, { label: 'Clear', icon: 'reset', onClick: () => { tw = null; clear(); } });
        UI.msg(ctl, 'Each blue bar counts results in a small range, scaled as a density so it can be compared with $\\rho(x)$. The gold line is the running mean; the gray line is the exact $\\expval{x}$. The shaded band is $\\expval{x} \\pm \\sigma_x$.');
      }
      function sync() { if (kSl) kSl.el.hidden = st.state !== 'wall'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'N', label: 'copies measured' }, { key: 'm', label: 'running mean' }, { key: 'mx', label: 'exact $\\expval{x}$' },
        { key: 's', label: 'sample spread' }, { key: 'sx', label: 'exact $\\sigma_x$' }, { key: 'w', label: 'within $\\pm\\sigma_x$' }, { key: 'wx', label: 'exact, within $\\pm\\sigma_x$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\rho(x) = |\\Psi|^2$', color: QM.col('purple') }, { label: 'results, as a density', color: QM.col('sky') }, { label: 'running mean', color: QM.col('gold') }, { label: 'exact $\\expval{x}$', color: QM.col('fg3') }]);
      env.loop(dt => {
        st.t += dt;
        if (st.stream && dt > 0 && !(tw && st.t - tw.t0 < 6)) { st.acc += dt * st.rate * (1 + xs.length / 60); const k = Math.min(500, Math.floor(st.acc)); if (k > 0) { draws(k); st.acc -= k; } }
        draw();
      });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12, s = S(), r = exact.range;
        const padL = fs * 3, padR = fs * 1.6, top = fs * 2.4, Hs = h - top - fs * 3.6, hF = Hs * 0.62, gap = fs * 4.4, hG = Hs - hF - gap;
        const F = P.frame(padL, top, w - padL - padR, hF, r, [0, exact.pmax * 1.3]);
        P.grid(ctx, F, c, { font: fs, ny: 4 });
        const n = xs.length, bw = (r[1] - r[0]) / st.bins;
        const twA = tw ? Math.max(0, Math.min(1, (6 - (st.t - tw.t0)) / 0.8)) : 0, tp = tw ? st.t - tw.t0 : 99;
        // ±σ band and the exact mean
        ctx.save(); ctx.globalAlpha = 0.1 * (1 - 0.7 * twA); ctx.fillStyle = c.gold; ctx.fillRect(F.X(exact.mean - exact.sd), F.y, F.X(exact.mean + exact.sd) - F.X(exact.mean - exact.sd), F.h); ctx.restore();
        if (n > 0) {
          ctx.save(); F.clip(ctx); ctx.fillStyle = c.sky; ctx.globalAlpha = 0.42 * (1 - 0.7 * twA);
          for (let b = 0; b < st.bins; b++) { if (!counts[b]) continue; const v = counts[b] / (n * bw), x0 = F.X(r[0] + b * bw), x1 = F.X(r[0] + (b + 1) * bw); ctx.fillRect(x0 + 0.5, F.Y(v), Math.max(1, x1 - x0 - 1), F.Y(0) - F.Y(v)); }
          ctx.restore();
        }
        // the density, morphing into a spike while one copy is measured twice
        const mix = tw ? U.smooth(0.8, 1.7, tp) * twA : 0, wS = 0.012 * (r[1] - r[0]);
        P.fn(ctx, F, x => (1 - mix) * s.pdf(x, st.k) + (tw ? mix * gpdf(x, tw.x1, wS) : 0), { color: c.purple, width: env.stage ? 3 : 2.5, n: 900 });
        P.vline(ctx, F, exact.mean, { color: c.fg3, width: 1.5 });
        if (n > 0) P.vline(ctx, F, sum / n, { color: c.gold, width: 2 });
        P.text(ctx, s.formula(st.k), F.x + F.w, F.y - fs * 0.7, { font: mono(fs - 1), color: c.fg2, align: 'right' });
        P.text(ctx, 'copies measured: ' + n.toLocaleString('en-US'), F.x, F.y - fs * 0.7, { font: mono(fs), color: c.fg });
        if (tw && twA > 0) {
          const yA = F.Y(0) - fs * 0.6, drop = (p0, x) => { const q = U.clamp((tp - p0) / 0.5, 0, 1); return [F.X(x), F.y + (yA - F.y) * q]; };
          const d1 = drop(0, tw.x1); P.dot(ctx, d1[0], d1[1], { r: env.stage ? 8 : 6, color: c.coral, ring: c.bg, alpha: twA });
          if (tp > 1.8) { const d2 = drop(1.8, tw.x2); P.dot(ctx, d2[0], d2[1] - fs * 1.1, { r: env.stage ? 8 : 6, color: c.teal, ring: c.bg, alpha: twA }); }
          P.text(ctx, 'first result ' + U.fmt(tw.x1, 2), F.x + 6, F.y + fs * 1.2, { font: mono(fs), color: c.coral, alpha: twA });
          if (tp > 1.8) P.text(ctx, 'immediate second result ' + U.fmt(tw.x2, 2), F.x + 6, F.y + fs * 2.6, { font: mono(fs), color: c.teal, alpha: twA });
        }
        // running mean against the number of copies (log scale)
        const nMax = Math.max(10, n), G = P.frame(padL, top + hF + gap, w - padL - padR, hG, [0, Math.log10(nMax) * 1.02], [exact.mean - 2.2 * exact.sd, exact.mean + 2.2 * exact.sd]);
        P.grid(ctx, G, c, { font: fs, yticks: [exact.mean], ylabels: false, xticks: [0, 1, 2, 3, 4, 5].filter(v => v <= Math.log10(nMax) * 1.02), fmtX: v => ['1', '10', '100', '1000', '10⁴', '10⁵'][Math.round(v)] || '' });
        P.hline(ctx, G, exact.mean, { color: c.fg3, width: 1.5 });
        if (trace.length > 1) P.path(ctx, G, trace.map(q => Math.log10(q[0])), trace.map(q => q[1]), { color: c.gold, width: env.stage ? 3 : 2.2 });
        P.text(ctx, 'running mean against the number of copies measured (log scale)', G.x, G.y - fs * 0.7, { font: lab(fs + 1), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        // readouts
        const m = n ? sum / n : NaN, sd = n > 1 ? Math.sqrt(Math.max(0, sum2 / n - m * m)) : NaN;
        let inside = 0; if (n) { for (let i = 0; i < n; i++) if (Math.abs(xs[i] - exact.mean) < exact.sd) inside++; }
        ro.set('N', String(n)); ro.set('m', U.fmt(m, 3)); ro.set('mx', U.fmt(exact.mean, 3)); ro.set('s', U.fmt(sd, 3)); ro.set('sx', U.fmt(exact.sd, 3));
        ro.set('w', n ? (100 * inside / n).toFixed(1) + '%' : '—'); ro.set('wx', (100 * exact.within).toFixed(1) + '%');
      }
      return {
        set(p) {
          if (p.state) { st.state = p.state; tw = null; computeExact(); clear(); sync(); }
          if (p.k !== undefined) { st.k = p.k; computeExact(); clear(); }
          if (p.clear) clear();
          if (p.draw) draws(p.draw);
          if (p.twice) twice();
          if (p.stream !== undefined) st.stream = p.stream;
        }
      };
    }
  });

  // ======================================================================
  // q1bSandwich
  // cfg: { shape: 'gauss'|'wall'|'lumps', phase: 'none'|'linear'|'chirp', k0 (2), beta (0.3), x0 (0) }
  // set({ shape, phase, k0, beta, x0 })
  // ======================================================================
  const SHAPES_P = {
    gauss: { label: 'Gaussian', f: x => Math.exp(-x * x / 4) },
    wall: { label: 'Against a wall', f: x => (x > 0 ? x * Math.exp(-x) : 0) },
    lumps: { label: 'Two lumps', f: x => Math.exp(-(x - 2.5) * (x - 2.5) / 0.72) + Math.exp(-(x + 2.5) * (x + 2.5) / 0.72) }
  };
  QM.sim('q1bSandwich', {
    title: 'The momentum sandwich',
    tag: 'MOMENTUM OPERATOR',
    mount(env, cfg) {
      const st = { shape: cfg.shape || 'gauss', phase: cfg.phase || 'linear', k0: def(cfg.k0, 2), beta: def(cfg.beta, 0.3), x0: def(cfg.x0, 0) };
      const N = 3000, XR = [-10, 10], dx = (XR[1] - XR[0]) / (N - 1);
      const xs = new Float64Array(N), re = new Float64Array(N), im = new Float64Array(N), Ir = new Float64Array(N), Ii = new Float64Array(N);
      for (let i = 0; i < N; i++) xs[i] = XR[0] + i * dx;
      let res = null;
      function compute() {
        const f = SHAPES_P[st.shape].f;
        let nrm = 0;
        for (let i = 0; i < N; i++) {
          const x = xs[i], a = f(x - st.x0), th = st.phase === 'linear' ? st.k0 * x : st.phase === 'chirp' ? st.beta * x * x : 0;
          re[i] = a * Math.cos(th); im[i] = a * Math.sin(th); nrm += a * a * dx;
        }
        const sN = 1 / Math.sqrt(nrm || 1);
        for (let i = 0; i < N; i++) { re[i] *= sN; im[i] *= sN; }
        let P = 0, Q = 0, T = 0, X = 0, imax = 0;
        for (let i = 0; i < N; i++) {
          const ip = Math.min(N - 1, i + 1), im_ = Math.max(0, i - 1), h = (ip - im_) * dx;
          const dr = (re[ip] - re[im_]) / h, di = (im[ip] - im[im_]) / h;
          // Ψ*(−iΨ′) = −i (re − i im)(dr + i di) = (re di − im dr) − i (re dr + im di)
          Ir[i] = re[i] * di - im[i] * dr; Ii[i] = -(re[i] * dr + im[i] * di);
          P += Ir[i] * dx; Q += Ii[i] * dx; T += 0.5 * (dr * dr + di * di) * dx; X += xs[i] * (re[i] * re[i] + im[i] * im[i]) * dx;
          imax = Math.max(imax, Math.abs(Ir[i]), Math.abs(Ii[i]));
        }
        let pmax = 0; for (let i = 0; i < N; i++) pmax = Math.max(pmax, re[i] * re[i] + im[i] * im[i]);
        res = { p: P, q: Q, T: T, x: X, imax: imax, pmax: pmax };
      }
      compute();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      let sK = null, sB = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Real shape $f(x)$', options: Object.keys(SHAPES_P).map(k => [k, SHAPES_P[k].label]), value: st.shape, onChange: v => { st.shape = v; compute(); } });
        UI.seg(ctl, { label: 'Phase', options: [['none', 'None'], ['linear', '$e^{ik_0x}$'], ['chirp', '$e^{i\\beta x^2}$']], value: st.phase, onChange: v => { st.phase = v; sync(); compute(); } });
        sK = UI.slider(ctl, { label: 'Wave number $k_0$', min: -4, max: 4, step: 0.05, value: st.k0, fmt: v => v.toFixed(2), onInput: v => { st.k0 = v; compute(); } });
        sB = UI.slider(ctl, { label: 'Chirp $\\beta$', min: -1, max: 1, step: 0.01, value: st.beta, fmt: v => v.toFixed(2), onInput: v => { st.beta = v; compute(); } });
        UI.slider(ctl, { label: 'Shift the shape by $x_0$', min: -4, max: 4, step: 0.05, value: st.x0, fmt: v => v.toFixed(2), onInput: v => { st.x0 = v; compute(); } });
        UI.msg(ctl, 'Units $\\hbar = m = 1$. The lower panel is the integrand $\\Psi^*(\\hat p\\Psi)$ with $\\hat p = -i\\,\\partial/\\partial x$. Its gold real part integrates to $\\expval{p}$; its teal imaginary part always integrates to zero.');
      }
      function sync() { if (sK) sK.el.hidden = st.phase !== 'linear'; if (sB) sB.el.hidden = st.phase !== 'chirp'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'p', label: '$\\expval{p}$, gold area' }, { key: 'q', label: 'teal area' }, { key: 'x', label: '$\\expval{x}$' }, { key: 'T', label: '$\\expval{T}$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'real part of $\\Psi^*\\hat p\\Psi$', color: QM.col('gold') }, { label: 'imaginary part', color: QM.col('teal') }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const padL = fs * 2.4, padR = fs * 1.6, top = fs * 2.2, Hs = h - top - fs * 3.4, hF = Hs * 0.44, gap = fs * 4, hG = Hs - hF - gap;
        const F = P.frame(padL, top, w - padL - padR, hF, XR, [-0.05 * res.pmax, 1.2 * res.pmax]);
        P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, nx: 8 });
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, scale: 1, outlineColor: c.fg });
        P.text(ctx, '|Ψ|²', F.x + 4, F.y + fs, { font: mono(fs), color: c.fg2 });
        const im_ = Math.max(0.05, res.imax) * 1.15, G = P.frame(padL, top + hF + gap, w - padL - padR, hG, XR, [-im_, im_]);
        P.grid(ctx, G, c, { font: fs, yticks: [0], ylabels: false, nx: 8 });
        P.area(ctx, G, xs, Ir, { color: c.gold, alpha: 0.28 });
        P.path(ctx, G, xs, Ir, { color: c.gold, width: env.stage ? 3 : 2.2 });
        P.path(ctx, G, xs, Ii, { color: c.teal, width: env.stage ? 2.5 : 1.8 });
        P.text(ctx, 'Ψ* (p̂ Ψ)', G.x + 4, G.y - fs * 0.6, { font: lab(fs + 1), color: c.fg2 });
        P.text(ctx, 'x', G.x + G.w + fs * 0.6, G.Y(0) + fs * 0.4, { font: mono(fs), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const f3 = v => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));
        ro.set('p', f3(res.p)); ro.set('q', f3(res.q)); ro.set('x', f3(res.x)); ro.set('T', f3(res.T));
      }
      return { set(p) { ['shape', 'phase', 'k0', 'beta', 'x0'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); sync(); compute(); } };
    }
  });
})();
