/* Part III · Unit 1 · The wave function, lessons 1.7 to 1.12: probability current, expectation values,
   the momentum operator, Ehrenfest's theorem, localizing a wave, and the uncertainty principle. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers for this file's canvas scenes ----------
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const cexp = a => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
  const csqrt = a => { const r = Math.hypot(a[0], a[1]), th = Math.atan2(a[1], a[0]); return [Math.sqrt(r) * Math.cos(th / 2), Math.sqrt(r) * Math.sin(th / 2)]; };
  // Free Gaussian packet, exact (hbar = m = 1): starts at x0 with width s and wave number k0.
  function freePacket(x, t, x0, s, k0) {
    const D = [1, t / (2 * s * s)], u = x - x0 - k0 * t;
    const ex = cdiv([-u * u / (4 * s * s), 0], D);
    const pre = cdiv([Math.pow(TAU * s * s, -0.25), 0], csqrt(D));
    return cmul(pre, cexp([ex[0], ex[1] + k0 * x - k0 * k0 * t / 2]));
  }
  // The same packet with hbar = 1 and mass m (o: { x0, s0, k0, m }): wave function, density, current, P(a < x < b).
  const erf = x => { const s = x < 0 ? -1 : 1, z = Math.abs(x), t = 1 / (1 + 0.3275911 * z); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)); };
  const pkPars = (o, t) => { const tau = t / (2 * o.m * o.s0 * o.s0); return { tau: tau, st: o.s0 * Math.sqrt(1 + tau * tau), c: o.x0 + o.k0 * t / o.m }; };
  function pkPsi(o, x, t) {
    const tau = t / (2 * o.m * o.s0 * o.s0), u = x - o.x0 - o.k0 * t / o.m, d = 1 + tau * tau, a = -u * u / (4 * o.s0 * o.s0);
    const mag = Math.pow(TAU * o.s0 * o.s0, -0.25) * Math.pow(d, -0.25) * Math.exp(a / d), ph = -a * tau / d + o.k0 * (x - 0.5 * o.k0 * t / o.m) - 0.5 * Math.atan(tau);
    return [mag * Math.cos(ph), mag * Math.sin(ph)];
  }
  const pkRho = (o, x, t) => { const p = pkPars(o, t), u = x - p.c; return Math.exp(-u * u / (2 * p.st * p.st)) / Math.sqrt(TAU * p.st * p.st); };
  const pkJ = (o, x, t) => { const p = pkPars(o, t), u = x - p.c; return pkRho(o, x, t) * (o.k0 + u * p.tau / (2 * o.s0 * o.s0 * (1 + p.tau * p.tau))) / o.m; };
  const pkPab = (o, a, b, t) => { const p = pkPars(o, t), z = x => 0.5 * (1 + erf((x - p.c) / (Math.SQRT2 * p.st))); return z(b) - z(a); };
  // sample a complex function on a grid: { xs, re, im }
  function sampleC(f, a, b, n) {
    const xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) { const x = a + (b - a) * i / (n - 1), v = f(x); xs[i] = x; re[i] = v[0]; im[i] = v[1]; }
    return { xs: xs, re: re, im: im };
  }
  // Run the split-step solver once (hbar = m = 1) and keep frames, so a scene stays a pure function of its clock.
  // o: { xmin, xmax, n, dt, V, W, x0, sigma, k0, tmax, save, stride, cut, current, absorb }
  function runTDSE(o) {
    const sim = new QM.num.TDSE({ n: o.n || 1024, xmin: o.xmin, xmax: o.xmax, dt: o.dt || 0.02, absorb: o.absorb === undefined ? 0.1 : o.absorb, absorbStrength: 3, V: o.V || (() => 0) });
    if (o.W) { for (let i = 0; i < sim.n; i++) sim.W[i] = Math.max(sim.W[i], o.W(sim.x[i])); sim.setDt(sim.dt); }
    sim.gaussian(o.x0, o.sigma, o.k0);
    const every = Math.max(1, Math.round((o.save || 0.05) / sim.dt)), stride = o.stride || 2, m = Math.floor(sim.n / stride), cut = o.cut || 0;
    const xs = new Float64Array(m), Vs = new Float64Array(m);
    for (let j = 0; j < m; j++) { xs[j] = sim.x[j * stride]; Vs[j] = sim.V[j * stride]; }
    let ic = 0; for (let i = 0; i < sim.n; i++) if (sim.x[i] < cut - 1e-9) ic = i;
    const Jb = new Float64Array(sim.n), frames = [], steps = Math.ceil(o.tmax / sim.dt);
    let Jint = 0, Jprev = 0, PR0 = 0;
    for (let k = 0; k <= steps; k++) {
      if (k) sim.step(1);
      if (o.current) { sim.current(Jb); const J0 = 0.5 * (Jb[ic] + Jb[ic + 1]); if (k) Jint += 0.5 * (Jprev + J0) * sim.dt; Jprev = J0; }
      if (k % every) continue;
      const re = new Float32Array(m), im = new Float32Array(m);
      for (let j = 0; j < m; j++) { re[j] = sim.re[j * stride]; im[j] = sim.im[j * stride]; }
      const mo = sim.momentum();
      const f = { t: sim.t, re: re, im: im, x: sim.expX(), sx: sim.sigmaX(), p: mo.meanP, sp: mo.sigmaP, PL: sim.prob(-1e9, cut), PR: sim.prob(cut, 1e9), norm: sim.norm() };
      if (!k) PR0 = f.PR;
      if (o.current) { const J = new Float32Array(m); for (let j = 0; j < m; j++) J[j] = Jb[j * stride]; f.J = J; f.flowed = PR0 + Jint; }
      frames.push(f);
    }
    return { xs: xs, V: Vs, frames: frames, dtSave: every * sim.dt };
  }
  const frameAt = (R, t) => R.frames[Math.max(0, Math.min(R.frames.length - 1, Math.round(t / R.dtSave)))];
  const frameS = (R, f) => ({ xs: R.xs, re: f.re, im: f.im });
  // phase-colored density whose outline fades with it
  function phaseFill(g, F, S, a, o) {
    if (a <= 0.003) return;
    g.phaseArea(F, S.xs, S.re, S.im, Object.assign({ alpha: 0.92 * a, outlineColor: 'rgba(248,248,248,' + a.toFixed(3) + ')' }, o || {}));
  }
  // small readout chips (label above value), right-aligned at xr
  function chips(g, items, xr, y, a) {
    const c = g.c, gap = 34, ctx = g.ctx;
    ctx.save();
    const ws = items.map(([l, v]) => {
      ctx.font = '500 14px "IBM Plex Mono", ui-monospace, monospace'; const wl = ctx.measureText(l).width + 1.5 * l.length;
      ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace'; const wv = ctx.measureText(v).width + 1.5 * v.length;
      return Math.max(wl, wv, 60);
    });
    ctx.restore();
    let x = xr - ws.reduce((p, q) => p + q, 0) - gap * (items.length - 1);
    items.forEach(([l, v, col], i) => {
      g.text(l, x, y, { font: 'mono', size: 14, color: c.fg3, alpha: a });
      g.text(v, x, y + 26, { font: 'mono', size: 22, color: col || c.fg, alpha: a });
      x += ws[i] + gap;
    });
  }
  // Scene time to simulated time, piecewise linear between keyframes tied to narration cues:
  // keys = [[cue, seconds after that cue starts, value], ...] in increasing time order.
  function keyed(s, keys) {
    const pts = keys.map(([k, d, v]) => [(s.cues && s.cues[k] !== undefined ? s.cues[k] : 0) + d, v]);
    if (s.T <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (s.T <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return v0 + (v1 - v0) * (s.T - t0) / Math.max(1e-6, t1 - t0); }
    return pts[pts.length - 1][1];
  }
  const fix = (v, d) => { const s = v.toFixed(d); return /^-0\.0*$/.test(s) ? s.slice(1) : s; };
  const SMOOTH_BARRIER = x => 2.4 * Math.exp(-x * x / (2 * 0.45 * 0.45));
  const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ABSORB = x => 0.25 * smoothstep(2, 6, x);

  // =====================================================================================
  // 1.7  Probability current
  // =====================================================================================
  const FLOW = { m: 4, k0: 8, s0: 1, x0: -7 }, FA = 0, FB = 4, FLOW_T = 8.6;

  QM.lesson({
    id: 'q1l7',
    title: 'Probability current',
    hook: 'Probability moves from place to place like a fluid, and a local law, the continuity equation, keeps the books.',
    objectives: [
      'Define the probability current $J = \\frac{\\hbar}{m}\\Im\\big(\\Psi^*\\,\\partial\\Psi/\\partial x\\big)$ and say where it comes from in the proof of Lesson 1.6.',
      'Use the continuity equation $\\partial\\rho/\\partial t + \\partial J/\\partial x = 0$, and its integrated form $\\dd P_{ab}/\\dd t = J(a) - J(b)$, to track probability entering and leaving a region.',
      'Compute the current of a plane wave ($J = v\\rho$), of a standing wave, and of any real function times a constant phase ($J = 0$).',
      'Explain how a potential with a negative imaginary part removes probability.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.7', title: 'Probability current', sub: 'How probability moves from place to place, and the law it obeys' },
        say: ['In the last lesson we proved that the total probability stays equal to one.', 'But the total hides a lot of motion. A packet that starts on the left can end up on the right, so probability must travel.', 'This lesson finds the rate at which probability flows past each point, and the law that the flow obeys.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Pick up where Lesson 1.6 ended: a total derivative', 'Name the probability current $J$', 'The continuity equation: flow in minus flow out', 'Currents of plane waves and standing waves', 'Probability crossing a barrier, and leaky potentials'] },
        say: ['Here is the plan.', 'We pick up the proof from the last lesson at its final step.', 'One piece of that step deserves a name, the probability current.', 'With it, conservation becomes a local law, the continuity equation.', 'Next we compute the current for the simplest waves, and find that flow lives in the phase.', 'Finally we watch probability cross a barrier, and see what happens when the potential is not real.'],
        hold: 1
      },
      {
        section: 'Where the current comes from',
        show: {
          type: 'eq', title: 'Where Lesson 1.6 left off', size: 'sm',
          lines: [
            { tex: '\\rho(x,t) = |\\Psi(x,t)|^2 = \\Psi^*\\Psi', note: 'the probability density', at: 1 },
            { tex: '\\pdv{\\rho}{t} = \\Psi^*\\pdv{\\Psi}{t} + \\Psi\\pdv{\\Psi^*}{t}', note: 'product rule', at: 2 },
            { tex: '\\pdv{\\rho}{t} = \\frac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{^2\\Psi}{x^2} - \\Psi\\pdv{^2\\Psi^*}{x^2}\\Big)', note: 'the equation and its conjugate; the $V$ terms cancel', at: 3 },
            { tex: '\\pdv{\\rho}{t} = \\pdv{}{x}\\Big[\\frac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big)\\Big]', note: 'a total derivative in $x$', at: 4, box: true }
          ]
        },
        say: ['Start where the last lesson ended.', 'Write rho for the probability density, Psi star times Psi. It depends on both x and t.', 'By the product rule, its rate of change is Psi star times the time derivative of Psi, plus Psi times the time derivative of Psi star.', 'The Schrödinger equation and its complex conjugate replace both time derivatives. The potential terms cancel, because V is real, and second derivatives in x remain.', 'Last time we saw that this difference is the x derivative of a single bracket. We integrated it over all x, and it vanished at infinity. Today we keep the bracket.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Naming the bracket', size: 'sm',
          lines: [
            { tex: 'z = \\Psi^*\\pdv{\\Psi}{x}, \\qquad z^* = \\Psi\\pdv{\\Psi^*}{x}', note: 'the second product is the conjugate of the first', at: 0 },
            { tex: 'z - z^* = (a + bi) - (a - bi) = 2i\\,\\Im z', note: 'real parts cancel, imaginary parts double', at: 1 },
            { tex: '\\frac{i\\hbar}{2m}\\,(z - z^*) = \\frac{i\\hbar}{2m}\\,2i\\,\\Im z = -\\frac{\\hbar}{m}\\,\\Im z', note: 'because $i \\cdot i = -1$', at: 2 },
            { tex: 'J(x,t) = \\frac{\\hbar}{m}\\,\\Im\\Big(\\Psi^*\\pdv{\\Psi}{x}\\Big)', note: 'the probability current', at: 3, box: true },
            { tex: '\\pdv{\\rho}{t} = -\\pdv{J}{x}', note: 'the result of Lesson 1.6, renamed', at: 4 }
          ]
        },
        say: ['Call the first product z, Psi star times the slope of Psi. The second, Psi times the slope of Psi star, is its complex conjugate, z star.', 'A number minus its own conjugate is two i times its imaginary part. Write z as a plus b i: the real parts cancel, and the imaginary parts double.', 'Multiply by i h bar over two m. Since i times i is minus one, the bracket becomes minus h bar over m, times the imaginary part of z.', 'Drop the minus sign and give the rest a name. The probability current, J, is h bar over m, times the imaginary part of Psi star times the slope of Psi.', 'With this name, the result of the last lesson reads: the rate of change of rho is minus the slope of J.'],
        hold: 1.2
      },
      {
        show: {
          type: 'cards', title: 'The continuity equation', cols: 3,
          cards: [
            { k: 'The law', head: 'Local conservation', tex: '\\pdv{\\rho}{t} + \\pdv{J}{x} = 0', texSize: 30, body: 'At every point, at every moment.', at: 1, accent: true },
            { k: 'Familiar', head: 'Charge and fluids obey it too', body: 'Nothing is created or destroyed. It only moves from place to place.', at: 2 },
            { k: 'Units', head: 'Probability per second', tex: '[\\rho] = \\text{m}^{-1}, \\quad [J] = \\text{s}^{-1}', texSize: 28, body: '$J$ counts the probability passing a point each second.', at: 3 }
          ]
        },
        say: ['Move the slope of J to the left-hand side.', 'This is the continuity equation. The rate of change of the density, plus the slope of the current, is zero, at every point and at every moment.', 'Electric charge obeys the same law, and so does water in a pipe. The stuff is never created or destroyed. It only moves.', 'Check the units. Rho is probability per unit length, so J is probability per unit time: how much probability passes a point each second.']
      },
      {
        section: 'Flow through an interval',
        show: {
          type: 'eq', title: 'Flow in minus flow out', size: 'sm',
          lines: [
            { tex: 'P_{ab}(t) = \\int_a^b \\rho(x,t)\\,\\dd x', note: 'probability of finding the particle between $a$ and $b$', at: 0 },
            { tex: '\\dv{P_{ab}}{t} = \\int_a^b \\pdv{\\rho}{t}\\,\\dd x = -\\int_a^b \\pdv{J}{x}\\,\\dd x', note: 'differentiate under the integral; use continuity', at: 1 },
            { tex: '= -\\big[J(b,t) - J(a,t)\\big]', note: 'the fundamental theorem of calculus', at: 2 },
            { tex: '\\dv{P_{ab}}{t} = J(a,t) - J(b,t)', note: 'flow in at $a$, minus flow out at $b$', at: 3, box: true }
          ]
        },
        say: ['Now a question you could test in a laboratory: what is the probability of finding the particle between two points, a and b? Call it P sub a b.', 'Its rate of change is the integral of the rate of change of rho. By continuity, that is minus the integral of the slope of J.', 'The integral of a slope is the difference of its end values, by the fundamental theorem of calculus.', 'So the probability between a and b changes by the current in at a, minus the current out at b. In words: probability cannot vanish here and reappear there. It must cross the ends.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'A packet passing through an interval',
          setup(g) {
            const ts = [], ps = [];
            for (let i = 0; i <= 300; i++) { const t = FLOW_T * i / 300; ts.push(t); ps.push(pkPab(FLOW, FA, FB, t)); }
            g.state.ts = ts; g.state.ps = ps;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const t = keyed(s, [[0, 0, 0], [1, 0, 2.4], [2, 0, 4.4], [3, 0, 6.6], [3, 7, FLOW_T]]);
            const F = g.frame(110, 170, 1060, 240, [-10, 12], [-0.1, 0.46]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            g.rect(F.X(FA), F.y, F.X(FB) - F.X(FA), F.h, { fill: c.purple, alpha: 0.13 });
            g.vline(F, FA, { color: c.purple, width: 2 }); g.vline(F, FB, { color: c.purple, width: 2 });
            g.tex('fa', 'a', F.X(FA), F.y - 8, { size: 26, anchor: 's', color: c.soft });
            g.tex('fb', 'b', F.X(FB), F.y - 8, { size: 26, anchor: 's', color: c.soft });
            phaseFill(g, F, sampleC(x => pkPsi(FLOW, x, t), -10, 12, 900), 1);
            const Ja = pkJ(FLOW, FA, t), Jb = pkJ(FLOW, FB, t), y = F.Y(0) + 22;
            [[FA, Ja], [FB, Jb]].forEach(([x, j]) => {
              const L = 120 * j / 0.73;
              if (L > 3) g.arrow(F.X(x), y, F.X(x) + L, y, { color: c.gold, width: 3, head: 13 });
              else g.dot(F.X(x), y, { r: 4, color: c.gold });
            });
            g.text('|Ψ|²', F.x + 6, F.y + 14, { font: 'mono', size: 18, color: c.fg2 });
            g.text('gold arrows: the current J at a and at b', F.x + F.w, F.y + F.h + 22, { font: 'mono', size: 16, color: c.gold, align: 'right' });
            // the probability inside, traced in time
            const G = g.frame(110, 480, 700, 130, [0, FLOW_T], [0, 1.05]);
            g.grid(G, { yticks: [0, 0.5, 1], xticks: false });
            const n = Math.max(2, Math.round(300 * t / FLOW_T) + 1);
            g.path(G, st.ts.slice(0, n), st.ps.slice(0, n), { color: c.gold, width: 3 });
            const P = pkPab(FLOW, FA, FB, t);
            g.dot(G.X(t), G.Y(P), { r: 7, color: c.gold });
            g.text('probability between a and b', G.x, G.y - 16, { font: 'mono', size: 17, color: c.gold });
            g.text('t', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 16, color: c.fg2, align: 'right' });
            chips(g, [['J(a)', fix(Ja, 2), c.gold], ['J(b)', fix(Jb, 2), c.gold], ['J(a) − J(b)', fix(Ja - Jb, 2)]], 1170, 506);
            g.md('rule', 'slope of the curve $= J(a) - J(b)$', 1170, 590, { size: 23, color: c.fg2, anchor: 'e', alpha: g.alpha(s, 3) });
          }
        },
        say: ['Here is that law at work. A packet moves right, toward the shaded interval. The gold arrows show the current at its ends.', 'As the packet arrives, current flows in at a, and almost none flows out at b. The probability inside, traced below, climbs.', 'Then the packet reaches b. Current now leaves at b faster than it enters at a, and the probability inside falls.', 'At every moment, the slope of the traced curve equals the current in at a, minus the current out at b.']
      },
      {
        section: 'Currents of simple waves',
        show: {
          type: 'eq', title: 'The current of a plane wave', size: 'sm',
          lines: [
            { tex: '\\Psi = A\\,e^{i(kx - \\omega t)}', note: 'a plane wave, from Lesson 1.4', at: 0 },
            { tex: '\\pdv{\\Psi}{x} = ik\\,A\\,e^{i(kx - \\omega t)} = ik\\,\\Psi', note: 'the slope brings down $ik$', at: 1 },
            { tex: '\\Psi^*\\pdv{\\Psi}{x} = ik\\,\\Psi^*\\Psi = ik\\,|A|^2', note: 'because $|e^{i\\theta}| = 1$', at: 2 },
            { tex: 'J = \\frac{\\hbar}{m}\\,\\Im\\big(ik\\,|A|^2\\big) = \\frac{\\hbar k}{m}\\,|A|^2', at: 3 },
            { tex: 'J = v\\,\\rho, \\qquad v = \\frac{\\hbar k}{m} = \\frac{p}{m}', note: 'density times speed', at: 4, box: true }
          ]
        },
        say: ['Now compute some currents, starting with the plane wave A e to the i, k x minus omega t, from Lesson 1.4.', 'Differentiating in x brings down a factor i k, so the slope of Psi is i k times Psi.', 'Multiply by Psi star. Since e to the i times a real number has size one, Psi star times Psi is the squared size of A, so the product is i k times the squared size of A.', 'Its imaginary part is k times the squared size of A. Multiply by h bar over m to get J.', 'And h bar k over m is the momentum over the mass, the velocity. So the current is velocity times density. In words: probability flows like a fluid moving at the particle’s speed.'],
        hold: 1.2,
        ask: { q: 'The plane wave $A\\,e^{-ikx}\\,e^{-i\\omega t}$ has $k > 0$. What is its current?', choices: ['$+\\dfrac{\\hbar k}{m}|A|^2$', '$-\\dfrac{\\hbar k}{m}|A|^2$', '$0$, because the density is the same everywhere', 'It changes sign as time passes'], answer: 1, explain: 'The slope now brings down $-ik$, so $\\Psi^*\\,\\partial\\Psi/\\partial x = -ik|A|^2$ and $J = -\\frac{\\hbar k}{m}|A|^2$. The wave moves to the left, and so does the probability. A uniform density does not mean zero current.' }
      },
      {
        show: {
          type: 'canvas', title: 'A standing wave carries no current',
          draw(g, s) {
            const c = g.c, k = 1.4, w = 1.3 * s.T, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const F1 = g.frame(110, 172, 690, 64, [-8, 8], [0, 1.25]), F2 = g.frame(110, 296, 690, 64, [-8, 8], [0, 1.25]);
            [[F1, 1], [F2, -1]].forEach(([F, sg]) => {
              g.hline(F, 0, { color: c.axis, alpha: a0 });
              phaseFill(g, F, sampleC(x => [Math.cos(sg * k * x - w), Math.sin(sg * k * x - w)], -8, 8, 500), a0, { scale: 0.85 });
              for (let x = -6; x <= 6; x += 4) { const x1 = F.X(x) - sg * 34, x2 = F.X(x) + sg * 34; g.arrow(x1, F.Y(0) + 18, x2, F.Y(0) + 18, { color: c.gold, width: 2.5, head: 11, alpha: a0 }); }
            });
            g.tex('w1', 'A\\,e^{i(kx - \\omega t)}', 840, F1.y + 18, { size: 28, anchor: 'w', alpha: a0 });
            g.tex('j1', 'J = +\\tfrac{\\hbar k}{m}|A|^2', 840, F1.y + 62, { size: 24, anchor: 'w', color: c.gold, alpha: a0 });
            g.tex('w2', 'A\\,e^{-i(kx + \\omega t)}', 840, F2.y + 18, { size: 28, anchor: 'w', alpha: a0 });
            g.tex('j2', 'J = -\\tfrac{\\hbar k}{m}|A|^2', 840, F2.y + 62, { size: 24, anchor: 'w', color: c.gold, alpha: a0 });
            const F3 = g.frame(110, 420, 690, 150, [-8, 8], [-0.3, 4.6]);
            if (a1 > 0) {
              g.hline(F3, 0, { color: c.axis, alpha: a1 });
              phaseFill(g, F3, sampleC(x => { const r = 2 * Math.cos(k * x); return [r * Math.cos(-w), r * Math.sin(-w)]; }, -8, 8, 700), a1);
              g.tex('w3', '\\Psi = 2A\\cos(kx)\\,e^{-i\\omega t}', 840, F3.y + 30, { size: 28, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              g.hline(F3, 0, { color: c.gold, width: 3, alpha: a2 });
              g.tex('pr', '\\Psi^*\\pdv{\\Psi}{x} = -4|A|^2k\\,\\sin kx\\cos kx', 840, F3.y + 86, { size: 24, anchor: 'w', alpha: a2 });
              g.tex('j3', '\\text{real, so } J = 0', 840, F3.y + 132, { size: 26, anchor: 'w', color: c.gold, alpha: a2 });
            }
            g.md('rule', 'Any real function of $x$ times a constant phase carries **no current**.', 640, 640, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: ['Now add two plane waves of equal size moving in opposite directions. Their currents are equal and opposite.', 'The sum is two A cosine k x, times e to the minus i omega t: a real function of x, times a phase that is the same at every point.', 'In Psi star times the slope, that phase meets its own conjugate and cancels. What remains is real, so the current is zero everywhere.', 'The density ripples, but nothing flows. The same holds for any real function times a constant phase. Flow lives in how the phase changes from point to point.'],
        hold: 1
      },
      {
        section: 'A collision',
        show: {
          type: 'canvas', title: 'Probability crossing a barrier',
          setup(g) { g.state.R = runTDSE({ xmin: -40, xmax: 40, x0: -10, sigma: 2, k0: 2, V: SMOOTH_BARRIER, tmax: 13, save: 0.04, current: true }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, t = keyed(s, [[0, 0, 0], [1, 0, 3.6], [2, 0, 7.2], [3, 0, 10], [3, 10, 13]]), f = frameAt(R, t), vs = 0.27 / 2.4;
            const F = g.frame(110, 170, 780, 230, [-22, 22], [0, 0.3]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            g.potential(F, R.xs, Array.from(R.V, v => v * vs), { alpha: 0.75, base: 0 });
            phaseFill(g, F, frameS(R, f), 1);
            g.text('|Ψ|²', F.x + 6, F.y + 12, { font: 'mono', size: 17, color: c.fg2 });
            const FJ = g.frame(110, 430, 780, 150, [-22, 22], [-0.45, 0.45]);
            g.grid(FJ, { yticks: [0], ylabels: false, xticks: [-20, -10, 0, 10, 20] });
            g.path(FJ, R.xs, Array.from(f.J), { color: c.gold, width: 3 });
            g.text('current J', FJ.x + 6, FJ.y + 8, { font: 'mono', size: 17, color: c.gold });
            g.text('above the axis: flow to the right', FJ.x + FJ.w - 4, FJ.y + 8, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            g.text('below: flow to the left', FJ.x + FJ.w - 4, FJ.y + FJ.h - 8, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            g.text('x', FJ.x + FJ.w, FJ.y + FJ.h + 44, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            const by = 520, bh = 300, bw = 56;
            [[960, f.PL, c.coral, 'left'], [1060, f.PR, c.teal, 'right']].forEach(([x, P, col, lab]) => {
              g.rect(x, by - bh, bw, bh, { color: c.grid, width: 1 });
              g.rect(x, by - bh * P, bw, bh * P, { fill: col, alpha: 0.85 });
              g.text(P.toFixed(2), x + bw / 2, by - bh * P - 18, { font: 'mono', size: 20, color: col, align: 'center' });
              g.text(lab, x + bw / 2, by + 22, { font: 'mono', size: 17, color: c.fg2, align: 'center' });
            });
            const a3 = g.alpha(s, 3);
            g.text('flowed through the center', 1088, 590, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a3 });
            g.text('∫ J(0, t) dt = ' + f.flowed.toFixed(2), 1088, 618, { font: 'mono', size: 19, color: c.gold, align: 'center', alpha: a3 });
          }
        },
        say: ['Now a collision. A packet runs toward a smooth barrier. The gold curve below it is the current, and the bars show the probability on each side of the barrier’s center.', 'As the packet hits, current flows through the center, and the right-hand bar grows. It can grow only while current is crossing.', 'The reflected part heads back to the left. There the gold curve dips below the axis: the current is negative.', 'Under the bars is the time integral of the current at the center. It matches the right-hand bar at every moment.'],
        ask: { q: 'Long after the collision, $P(\\text{left})$ and $P(\\text{right})$ have stopped changing. What is the current inside the reflected and the transmitted packets?', choices: ['Zero in both, since the probabilities no longer change', 'Negative in the reflected packet, positive in the transmitted one', 'Positive in both', 'Negative in both'], answer: 1, explain: 'Each packet is still moving, so each carries current in its own direction: negative going left, positive going right. What has fallen to zero is the current through the center, where neither packet is any longer. That is why the two probabilities have stopped changing.' }
      },
      {
        section: 'Leaky potentials',
        show: {
          type: 'eq', title: 'When the potential is not real', size: 'sm',
          lines: [
            { tex: 'V(x) = V_R(x) - i\\,\\Gamma(x), \\qquad \\Gamma \\ge 0', at: 0 },
            { tex: '\\Psi^*\\Big(\\!-\\frac{i}{\\hbar}V\\Psi\\Big) + \\Psi\\Big(\\frac{i}{\\hbar}V^*\\Psi^*\\Big) = -\\frac{i}{\\hbar}\\big(V - V^*\\big)\\,\\rho', note: 'the potential terms in $\\partial\\rho/\\partial t$', at: 1 },
            { tex: 'V - V^* = -2i\\Gamma \\quad\\Rightarrow\\quad -\\frac{i}{\\hbar}\\big(V - V^*\\big)\\,\\rho = -\\frac{2\\Gamma}{\\hbar}\\,\\rho', note: 'no longer zero', at: 2 },
            { tex: '\\pdv{\\rho}{t} + \\pdv{J}{x} = -\\frac{2\\Gamma}{\\hbar}\\,\\rho', note: 'a sink wherever $\\Gamma > 0$', at: 3 },
            { tex: '\\Gamma \\text{ constant:}\\quad \\dv{P}{t} = -\\frac{2\\Gamma}{\\hbar}\\,P \\quad\\Rightarrow\\quad P(t) = e^{-2\\Gamma t/\\hbar}', at: 4, box: true }
          ]
        },
        say: ['That cancellation needed V to be real. Suppose instead that the potential has a negative imaginary part, minus i Gamma, with Gamma positive.', 'Look again at the potential terms in the rate of change of rho, one from the equation and one from its conjugate. Together they are minus i over h bar, times V minus V star, times rho.', 'For a real potential, V minus V star is zero. Now it is minus two i Gamma, which leaves minus two Gamma over h bar, times rho.', 'So the continuity equation gains a sink. Where Gamma is positive, probability disappears instead of flowing elsewhere.', 'If Gamma is constant, integrate over all x. The current terms vanish at infinity, and the total probability decays exponentially.']
      },
      {
        show: {
          type: 'canvas', title: 'An absorbing region',
          setup(g) { g.state.R = runTDSE({ xmin: -40, xmax: 40, x0: -10, sigma: 1.5, k0: 2, W: ABSORB, tmax: 14, save: 0.04 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, t = keyed(s, [[0, 0, 0], [1, 0, 8.5], [1, 11, 14]]), f = frameAt(R, t);
            const F = g.frame(110, 180, 1060, 260, [-20, 20], [-0.02, 0.3]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-20, -10, 0, 10, 20] });
            g.fn(F, x => 0.55 * ABSORB(x), { color: c.purple, width: 2, fill: true, fillAlpha: 0.18 });
            g.tex('gam', '\\Gamma(x)', F.X(14), F.Y(0.155), { size: 26, color: c.soft, anchor: 's' });
            phaseFill(g, F, frameS(R, f), 1);
            const G = g.frame(110, 500, 1060, 120, [0, 14], [0, 1.08]);
            g.grid(G, { yticks: [0, 0.5, 1], xticks: [0, 2, 4, 6, 8, 10, 12, 14] });
            const ts = [], ps = [];
            R.frames.forEach(fr => { if (fr.t <= t + 1e-9) { ts.push(fr.t); ps.push(fr.norm); } });
            if (ts.length > 1) g.path(G, ts, ps, { color: c.gold, width: 3 });
            g.dot(G.X(f.t), G.Y(f.norm), { r: 7, color: c.gold });
            g.text('total probability  ' + f.norm.toFixed(2), G.x + G.w - 6, G.y - 14, { font: 'mono', size: 18, color: c.gold, align: 'right' });
            g.text('t', G.x + G.w, G.y + G.h + 40, { font: 'mono', size: 17, color: c.fg2, align: 'right' });
          }
        },
        say: ['Here a packet runs into a region where Gamma switches on, drawn in purple. There the packet fades, and the total probability, traced below, falls.', 'This models absorption, such as a neutron captured by a nucleus. The wave packet lab in this course uses the same trick at the edges of its window, so packets vanish instead of wrapping around.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The probability current $J = \\frac{\\hbar}{m}\\Im\\big(\\Psi^*\\,\\partial\\Psi/\\partial x\\big)$ is probability per second passing a point.',
            'Continuity: $\\partial\\rho/\\partial t + \\partial J/\\partial x = 0$, so $\\dd P_{ab}/\\dd t = J(a) - J(b)$.',
            'A plane wave has $J = v\\rho$. A real function times a constant phase has $J = 0$.',
            'A negative imaginary part $-i\\Gamma$ of the potential is a sink; for constant $\\Gamma$, $P(t) = e^{-2\\Gamma t/\\hbar}$.'
          ]
        },
        say: ['To recap.', 'The probability current, J, is h bar over m times the imaginary part of Psi star times the slope of Psi: probability per second passing a point.', 'By continuity, the probability in an interval changes by the current in, minus the current out.', 'A plane wave carries velocity times density, and a real function times a constant phase carries nothing. Flow lives in the phase.', 'An imaginary part of the potential acts as a sink. Next, the averages that probability predicts.']
      }
    ],
    explore: [
      {
        sim: 'q1bFlow', title: 'Probability flowing through an interval',
        config: { mode: 'packet', k0: 3, sigma: 2, a: -2, b: 3 },
        intro: 'Units $\\hbar = m = 1$. A free Gaussian packet, computed exactly, passes the purple interval from $a$ to $b$. The gold curve is the current $J(x)$, and the gold arrows show its value at the two ends. Below, the purple curve is $P_{ab}(t)$ and the thin teal curve is $P_{ab}(0)$ plus the running integral of $J(a) - J(b)$. The second mode replaces the packet by two plane waves moving in opposite directions.',
        tasks: [
          'Press **Reset** and watch the packet cross the interval. Before it arrives, predict the sign of $J(a) - J(b)$ while the packet is entering, and while it is leaving. Then compare with the readouts and with the slope of the purple curve.',
          'Watch the thin teal curve. Predict whether it ever separates from the purple curve $P_{ab}(t)$, then check over a whole passage. Which equation would be violated if it did?',
          'Set $k_0 = -3$, so the packet comes in from the right. Predict the signs of $J(a)$ and $J(b)$ while it passes, then check.',
          'Set $k_0 = 0$: the packet now sits at the origin and spreads. Move the ends to $a = -1$ and $b = 1$ and press **Reset**. Predict which way each arrow points and whether $P_{ab}$ rises or falls. The second worked example explains what you see.',
          'Choose **Two plane waves** with $|B|/|A| = 0.6$ and $k = 1.5$. The density ripples, but predict whether $J(a)$ and $J(b)$ differ, then compare them with $k\\,(1 - |B|^2/|A|^2)$. Finally set $|B|/|A| = 1$.'
        ]
      },
      {
        sim: 'tdse', title: 'A packet meets a barrier',
        config: { preset: 'barrier', presets: ['barrier', 'step', 'free'] },
        intro: 'Units $\\hbar = m = 1$. The readouts $P(\\text{left of } 0)$ and $P(\\text{right of } 0)$ are the areas under $|\\Psi|^2$ on each side of $x = 0$, the middle of the barrier. The edges of the window carry an imaginary potential that absorbs whatever reaches them.',
        tasks: [
          'Press **Reset** and run the collision. While the packets are still away from the edges of the window, predict $P(\\text{left}) + P(\\text{right})$ at each moment, then watch the two readouts.',
          'Pause in the middle of the collision, while $P(\\text{right})$ is growing. What sign must the current at $x = 0$ have? Predict whether $|\\Psi|^2$ at $x = 0$ is zero, then look.',
          'Let the reflected and transmitted packets reach the edges. Predict what happens to $P(\\text{left}) + P(\\text{right})$, and explain it with the absorbing potential.',
          'Raise the barrier height $V_0$ to 4 and press **Reset**. Predict whether the final $P(\\text{right})$ is larger or smaller than with the default height, then check.'
        ]
      }
    ],
    examples: [
      {
        title: 'How far apart are the electrons in a beam?',
        prompt: 'An electron gun sends a steady, weak beam of electrons with kinetic energy 100 eV through an apparatus 1.5 m long, and a detector at the far end counts 2000 electrons per second. Treat every electron as the same plane wave, and read $\\rho$ as the number of electrons per meter of beam and $J$ as the number crossing a point per second. How far apart are successive electrons, on average? How often is a second electron inside the apparatus at the same time? Use $m_ec^2 = 0.511$ MeV and $c = 3.00\\times10^8$ m/s.',
        steps: [
          '**The relation.** For a plane wave $J = v\\rho$. In a steady beam the count rate at the detector is $J$, so the density of the beam is $\\rho = J/v$.',
          '**Speed from energy.** $K = \\tfrac12 mv^2$ gives $v = c\\sqrt{2K/(m_ec^2)} = c\\sqrt{200/511\\,000} = 0.0198\\,c$.',
          '**In meters per second.** $v = 0.0198 \\times 3.00\\times10^8$ m/s $= 5.93\\times10^6$ m/s.',
          '**Density.** $\\rho = J/v = (2000\\ \\text{s}^{-1})/(5.93\\times10^6\\ \\text{m/s}) = 3.37\\times10^{-4}$ electrons per meter.',
          '**Spacing.** The average distance between successive electrons is $1/\\rho = 2.97\\times10^3$ m, about 3 km.',
          '**Overlap.** The expected number of electrons inside the 1.5 m apparatus at any moment is $\\rho \\times 1.5\\ \\text{m} = 5.1\\times10^{-4}$, so a second electron is present during only about one passage in two thousand.',
          '**Interpretation.** Each electron crosses the apparatus alone. An interference pattern built from many such electrons, as in Lesson 1.1, cannot come from electrons acting on each other: it is built up from each electron’s own wave function.'
        ],
        takeaway: 'Read $J = v\\rho$ backward: a count rate and a speed give the density of a beam. For weak beams the density is tiny, which is why single-particle interference experiments really are single-particle.'
      },
      {
        title: 'Where a spreading packet’s probability goes',
        prompt: 'At one instant a free packet that has been spreading has the form $\\Psi(x) = A\\,e^{-x^2/4\\sigma^2}\\,e^{i\\beta x^2}$, with $A$, $\\sigma$, and $\\beta$ real and $\\beta > 0$. Find the current $J(x)$ and the local velocity $v(x) = J/\\rho$. Which way does probability flow on each side of the center, and what happens to the density at the center?',
        steps: [
          '**Split amplitude and phase.** Write $\\Psi = R(x)\\,e^{i\\beta x^2}$ with the real amplitude $R = A\\,e^{-x^2/4\\sigma^2}$, so that $\\rho = R^2$.',
          '**Slope, by the product rule.** $\\Psi\' = R\'\\,e^{i\\beta x^2} + R\\,(2i\\beta x)\\,e^{i\\beta x^2} = \\big(R\' + 2i\\beta x\\,R\\big)\\,e^{i\\beta x^2}$.',
          '**Multiply by $\\Psi^*$.** $\\Psi^* = R\\,e^{-i\\beta x^2}$, and the two phase factors cancel: $\\Psi^*\\Psi\' = RR\' + 2i\\beta x\\,R^2$.',
          '**Imaginary part.** $RR\'$ is real, so $\\Im\\big(\\Psi^*\\Psi\'\\big) = 2\\beta x\\,R^2 = 2\\beta x\\,\\rho$.',
          '**Current.** $J = \\dfrac{\\hbar}{m}\\,2\\beta x\\,\\rho = \\dfrac{2\\hbar\\beta x}{m}\\,\\rho$.',
          '**Local velocity.** $v(x) = J/\\rho = 2\\hbar\\beta x/m$: zero at the center, positive to the right of it, negative to the left, and larger the farther out you go.',
          '**Interpretation.** Probability streams outward on both sides: the packet is spreading. Continuity agrees: at the center $\\partial J/\\partial x = 2\\hbar\\beta\\,\\rho(0)/m > 0$, so $\\partial\\rho/\\partial t < 0$ and the peak is falling.'
        ],
        takeaway: 'For $\\Psi = R\\,e^{i\\theta}$ with real $R$ and $\\theta$, the current is $J = \\frac{\\hbar}{m}\\,\\theta\'\\,R^2$. The amplitude says how much probability is present; the slope of the phase says how fast it moves.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Flow in, flow out', prompt: 'At one instant the probability of finding an electron between $x = 0$ and $x = 1.0$ nm is 0.25. The current is $J = 4.0\\times10^{12}\\ \\text{s}^{-1}$ at $x = 0$ and $J = 1.0\\times10^{12}\\ \\text{s}^{-1}$ at $x = 1.0$ nm. At what rate is the probability between the two points changing, in $\\text{s}^{-1}$? (Positive means growing.)', answer: 3.0e12, hints: ['Use $\\dd P_{ab}/\\dd t = J(a) - J(b)$ with $a = 0$ and $b = 1.0$ nm.'], solution: '$\\dd P_{ab}/\\dd t = J(a) - J(b) = 4.0\\times10^{12} - 1.0\\times10^{12} = 3.0\\times10^{12}\\ \\text{s}^{-1}$. More probability enters on the left than leaves on the right, so the probability inside is growing. (At this rate it would rise by 0.003 in a femtosecond; the currents themselves change as the state moves.)' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Units of current', prompt: 'In one dimension, what are the SI units of the probability current $J$?', choices: ['$\\text{m}^{-1}$', '$\\text{s}^{-1}$', '$\\text{m/s}$', '$\\text{m}^{-1}\\,\\text{s}^{-1}$'], answer: 1, why: ['Those are the units of the density $\\rho$, probability per length.', 'Right. $\\partial J/\\partial x$ must match $\\partial\\rho/\\partial t$, which has units $\\text{m}^{-1}\\,\\text{s}^{-1}$, so $J$ has units $\\text{s}^{-1}$.', 'That is a velocity. $J = v\\rho$ multiplies it by a density.', 'Those are the units of $\\partial\\rho/\\partial t$ and of $\\partial J/\\partial x$, not of $J$ itself.'], hints: ['In the continuity equation, $\\partial J/\\partial x$ has the same units as $\\partial\\rho/\\partial t$.'], solution: '$\\rho$ is probability per length, $\\text{m}^{-1}$, so $\\partial\\rho/\\partial t$ is in $\\text{m}^{-1}\\,\\text{s}^{-1}$. For $\\partial J/\\partial x$ to match, $J$ must be in $\\text{s}^{-1}$: probability per second passing a point. Check with $J = v\\rho$: $(\\text{m/s})(\\text{m}^{-1}) = \\text{s}^{-1}$.' },
      { id: 'p3', level: 1, type: 'multi', tag: 'No flow anywhere', prompt: 'Which of these wave functions carry zero current at every point? ($A$, $k$, $\\omega$, $E$, and $\\beta$ are real and nonzero.) Select all that apply.', choices: ['$A\\sin(kx)\\,e^{-i\\omega t}$', '$A\\,e^{i(kx - \\omega t)}$', '$(1 + i)\\,e^{-x^2}$', '$A\\big(e^{ikx} + \\tfrac12 e^{-ikx}\\big)$', '$x\\,e^{-x^2}\\,e^{-iEt/\\hbar}$', '$e^{-x^2}\\,e^{i\\beta x^2}$'], answer: [0, 2, 4], hints: ['A real function of $x$ times a phase that does not depend on $x$ has $\\Psi^*\\,\\partial\\Psi/\\partial x$ real.', 'For the fourth, unequal waves moving in opposite directions leave a net flow.'], solution: 'The first, third, and fifth are each a real function of $x$ times a factor that does not depend on $x$ ($e^{-i\\omega t}$, $1 + i$, $e^{-iEt/\\hbar}$), so $\\Psi^*\\,\\partial\\Psi/\\partial x$ is real and $J = 0$. The plane wave has $J = \\hbar k|A|^2/m$. In the fourth, the right-moving wave is larger than the left-moving one, so there is a net current to the right. The last has a phase $\\beta x^2$ that varies with $x$, which gives $J = \\frac{2\\hbar\\beta x}{m}\\rho$, nonzero away from $x = 0$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Counting a beam', prompt: 'A beam of electrons has on average 5.0 electrons per millimeter of its length, all moving at $3.0\\times10^6$ m/s. Using $J = v\\rho$, how many electrons cross a fixed point each second?', answer: 1.5e10, hints: ['Convert the density to electrons per meter first.'], solution: '$\\rho = 5.0\\ \\text{mm}^{-1} = 5.0\\times10^3\\ \\text{m}^{-1}$, so $J = v\\rho = (3.0\\times10^6\\ \\text{m/s})(5.0\\times10^3\\ \\text{m}^{-1}) = 1.5\\times10^{10}\\ \\text{s}^{-1}$. That is an electric current of $1.5\\times10^{10} \\times 1.6\\times10^{-19}$ C/s, about 2.4 nA.' },
      { id: 'p5', level: 2, type: 'choice', tag: 'Stationary states', prompt: 'In a stationary state the density $\\rho = |\\Psi|^2$ does not change in time. What does the continuity equation then say about the current?', choices: ['$J = 0$ everywhere', '$J$ has the same value at every $x$', '$J = v\\rho$ at every $x$', '$J$ changes sign at every node of $\\Psi$'], answer: 1, why: ['Not necessarily. A plane wave is a stationary state, and its current is not zero.', 'Right. With $\\partial\\rho/\\partial t = 0$, continuity gives $\\partial J/\\partial x = 0$, so $J$ is constant in $x$.', 'That holds for a single plane wave, not for every stationary state.', 'A constant cannot change sign.'], hints: ['Set $\\partial\\rho/\\partial t = 0$ in the continuity equation.'], solution: 'With $\\partial\\rho/\\partial t = 0$ the continuity equation becomes $\\partial J/\\partial x = 0$, so $J$ is the same at every point. Its value need not be zero: a stationary beam carries a steady current. This is why, in Unit 2, the current to the left of a barrier must equal the current to the right of it.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Current from a phase', prompt: 'In units with $\\hbar = m = 1$, a wave function at one instant is $\\Psi(x) = e^{-x^2/2}\\,e^{i(3x + x^3)}$. Find the current $J$ at $x = 1$.', answer: 2.207, tol: 0.01, hints: ['Write $\\Psi = R\\,e^{i\\theta}$ with real $R = e^{-x^2/2}$ and $\\theta = 3x + x^3$.', 'Then $\\Psi^*\\Psi\' = RR\' + i\\theta\'R^2$, so $J = \\theta\'R^2$ in these units.'], solution: 'With $R = e^{-x^2/2}$ and $\\theta = 3x + x^3$, the product rule gives $\\Psi\' = (R\' + i\\theta\'R)\\,e^{i\\theta}$, so $\\Psi^*\\Psi\' = RR\' + i\\theta\'R^2$ and $J = \\theta\'R^2 = (3 + 3x^2)\\,e^{-x^2}$. At $x = 1$: $J = 6e^{-1} = 2.21$. The local velocity there is $J/\\rho = \\theta\' = 6$: the slope of the phase sets the speed of the flow.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Flux through a point', prompt: 'A packet strikes a barrier centered at $x = 0$. A simulation records the current at the center as $J(0, t) = J_0\\,e^{-(t - t_0)^2/\\tau^2}$, with $J_0 = 4.0\\times10^{12}\\ \\text{s}^{-1}$ and $\\tau = 0.10$ ps. Before the collision there was no probability to the right of $x = 0$. What is the probability of finding the particle to the right of the barrier long after the collision?', answer: 0.709, hints: ['Take $a = 0$ and let $b$ run far to the right, where $J = 0$. Then $\\dd P_{\\text{right}}/\\dd t = J(0, t)$.', 'Integrate over all time. With $u = (t - t_0)/\\tau$, $\\int e^{-(t - t_0)^2/\\tau^2}\\,\\dd t = \\tau\\int e^{-u^2}\\,\\dd u = \\tau\\sqrt\\pi$ (Lesson M2.4).'], solution: 'The probability to the right of the center can change only by flow through $x = 0$. With $a = 0$ and $b$ far to the right, where nothing flows, $\\dd P_{ab}/\\dd t = J(a) - J(b)$ becomes $\\dd P_{\\text{right}}/\\dd t = J(0, t)$. Integrate from long before the collision to long after: $P_{\\text{right}} = 0 + \\int J(0, t)\\,\\dd t = J_0\\,\\tau\\sqrt\\pi$, using $u = (t - t_0)/\\tau$ and $\\int e^{-u^2}\\,\\dd u = \\sqrt\\pi$. Numerically, $(4.0\\times10^{12}\\ \\text{s}^{-1})(1.0\\times10^{-13}\\ \\text{s})(1.772) = 0.71$. So the particle gets through with probability 0.71 and is reflected with probability 0.29. This is the check in the lecture’s barrier collision: the area under the current at the center equals the probability that has crossed it.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'Into an absorber', prompt: 'A wave $\\Psi = A\\,e^{ikx}\\,e^{-\\kappa x}\\,e^{-iEt/\\hbar}$, with $k$ and $\\kappa$ positive, travels to the right through a medium where the potential is a constant $-i\\Gamma$. Its density is steady in time but falls off with $x$. Use the continuity equation with the sink, $\\partial\\rho/\\partial t + \\partial J/\\partial x = -\\frac{2\\Gamma}{\\hbar}\\rho$, to find $\\kappa$. Enter it in terms of `m`, `Gamma`, `hbar`, and `k`.', answer: 'm*Gamma/(hbar^2*k)', vars: { m: [0.5, 3], Gamma: [0.1, 2], hbar: [0.5, 2], k: [0.5, 3] }, placeholder: '...', hints: ['First find $\\rho$ and $J$. The slope of $\\Psi$ is $(ik - \\kappa)\\Psi$.', 'The density does not depend on $t$, so the continuity equation becomes $\\partial J/\\partial x = -\\frac{2\\Gamma}{\\hbar}\\rho$.'], solution: 'The density is $\\rho = |A|^2e^{-2\\kappa x}$. The slope is $\\Psi\' = (ik - \\kappa)\\Psi$, so $\\Psi^*\\Psi\' = (ik - \\kappa)\\rho$ and $J = \\frac{\\hbar k}{m}\\rho$. Then $\\partial J/\\partial x = \\frac{\\hbar k}{m}(-2\\kappa)\\rho$. With $\\partial\\rho/\\partial t = 0$, the continuity equation with the sink requires $-\\frac{2\\hbar k\\kappa}{m}\\rho = -\\frac{2\\Gamma}{\\hbar}\\rho$, so $\\kappa = \\dfrac{m\\Gamma}{\\hbar^2k}$. Check: the probability falls by $e$ over the distance $1/2\\kappa = \\hbar v/2\\Gamma$ with $v = \\hbar k/m$, which is the speed times the lifetime $\\hbar/2\\Gamma$, exactly what the decay law in time predicts. Substituting $\\Psi$ into the Schrödinger equation gives the same $\\kappa$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'No flow next to a wall', prompt: 'A particle is in a stationary state $\\Psi(x,t) = \\psi(x)\\,e^{-iEt/\\hbar}$ of a real potential that is infinite for $x < 0$, so $\\psi(0) = 0$. (a) Show that $J$ does not depend on $t$. (b) Use the continuity equation to show that $J$ does not depend on $x$. (c) Conclude that $J = 0$ everywhere. (d) Writing $\\psi = R\\,e^{i\\theta}$ with real $R$ and $\\theta$, show that the phase $\\theta$ is constant on any interval where $\\psi \\ne 0$.', hints: ['In $\\Psi^*\\,\\partial\\Psi/\\partial x$, the time factors are $e^{iEt/\\hbar}$ and $e^{-iEt/\\hbar}$.', 'For (d), the second worked example gives $J = \\frac{\\hbar}{m}\\theta\'R^2$.'], solution: '(a) $\\Psi^*\\,\\partial\\Psi/\\partial x = \\psi^*e^{iEt/\\hbar}\\,\\psi\'e^{-iEt/\\hbar} = \\psi^*\\psi\'$, which has no $t$ in it, so neither does $J$. (b) Likewise $\\rho = |\\psi|^2$ does not depend on $t$, so the continuity equation gives $\\partial J/\\partial x = -\\partial\\rho/\\partial t = 0$: $J$ is the same at every $x$. (c) At the wall $\\psi(0) = 0$, so $J(0) = \\frac{\\hbar}{m}\\Im\\big(\\psi^*(0)\\psi\'(0)\\big) = 0$. A constant that vanishes at one point vanishes everywhere. (d) With $\\psi = Re^{i\\theta}$, $\\psi\' = (R\' + i\\theta\'R)e^{i\\theta}$, so $J = \\frac{\\hbar}{m}\\theta\'R^2$. Since $J = 0$, wherever $R \\ne 0$ we must have $\\theta\' = 0$. So the wave function is a real function times a constant phase on each such interval: a state of definite energy next to a wall can always be written as a real function, a fact Unit 2 uses constantly.' }
    ],
    keyIdeas: [
      'The last step of the conservation proof is a total derivative. Naming the bracket gives the probability current $J = \\frac{\\hbar}{m}\\Im\\big(\\Psi^*\\,\\partial\\Psi/\\partial x\\big)$, the probability per second flowing past a point.',
      'The continuity equation $\\partial\\rho/\\partial t + \\partial J/\\partial x = 0$ says probability is conserved locally: the probability in an interval changes only by the current through its ends.',
      'A plane wave has $J = v\\rho$ with $v = \\hbar k/m$. A real function times a constant phase has $J = 0$: flow lives in how the phase varies with $x$.',
      'A potential with a negative imaginary part $-i\\Gamma$ removes probability; for constant $\\Gamma$, $P(t) = e^{-2\\Gamma t/\\hbar}$.'
    ],
    equations: [
      { label: 'Probability current', tex: 'J(x,t) = \\frac{\\hbar}{m}\\,\\Im\\Big(\\Psi^*\\pdv{\\Psi}{x}\\Big)' },
      { label: 'Continuity equation', tex: '\\pdv{\\rho}{t} + \\pdv{J}{x} = 0, \\qquad \\rho = |\\Psi|^2' },
      { label: 'Flow through an interval', tex: '\\dv{}{t}\\int_a^b\\rho\\,\\dd x = J(a,t) - J(b,t)' },
      { label: 'Plane wave', tex: 'A\\,e^{i(kx - \\omega t)}:\\quad J = \\frac{\\hbar k}{m}|A|^2 = v\\,\\rho' },
      { label: 'Absorbing potential', tex: 'V = V_R - i\\Gamma:\\quad \\pdv{\\rho}{t} + \\pdv{J}{x} = -\\frac{2\\Gamma}{\\hbar}\\,\\rho' }
    ],
    terms: [
      { term: 'Probability density', def: '$\\rho(x,t) = |\\Psi(x,t)|^2$, probability per unit length.' },
      { term: 'Probability current', def: '$J = \\frac{\\hbar}{m}\\Im\\big(\\Psi^*\\,\\partial\\Psi/\\partial x\\big)$: the probability per unit time flowing past a point, positive to the right.' },
      { term: 'Continuity equation', def: 'The local conservation law $\\partial\\rho/\\partial t + \\partial J/\\partial x = 0$: density changes only by flow.' },
      { term: 'Absorbing potential', def: 'A potential with a negative imaginary part, $V_R - i\\Gamma$, which removes probability at the local rate $2\\Gamma\\rho/\\hbar$. In nuclear physics it is called an optical potential.' }
    ],
    further: ['Lesson 1.9 uses the continuity equation to find how fast the average position moves, and Unit 2 reads reflection and transmission probabilities from currents.']
  });
  // =====================================================================================
  // 1.8  Expectation values
  // =====================================================================================
  // The wall state of this lesson, Ψ = A x e^(−x/b) for x ≥ 0, in units of b: ρ = 4x²e^(−2x).
  const WALL = x => (x <= 0 ? 0 : 4 * x * x * Math.exp(-2 * x));
  const wallDraw = r => (-Math.log(1 - r()) - Math.log(1 - r()) - Math.log(1 - r())) / 2;
  const inB = v => (v === 0 ? '0' : v === 1 ? 'b' : v + 'b');
  // a histogram of the first N samples, drawn as a density
  function histo(g, F, smp, N, lo, hi, nb, color, a) {
    if (N <= 0 || a <= 0) return;
    const w = (hi - lo) / nb, h = new Float64Array(nb);
    for (let k = 0; k < N; k++) { const b = Math.floor((smp[k] - lo) / w); if (b >= 0 && b < nb) h[b]++; }
    // bars are clipped at the top of the frame: with only a few samples a single bar is very tall
    for (let b = 0; b < nb; b++) if (h[b]) { const v = h[b] / (N * w), x0 = F.X(lo + b * w), x1 = F.X(lo + (b + 1) * w), yt = Math.max(F.y, F.Y(v)); g.rect(x0 + 1, yt, x1 - x0 - 2, F.Y(0) - yt, { fill: color, alpha: 0.5 * a }); }
  }
  const nOf = Tm => (Tm < 0 ? 0 : Math.floor(1.4 * Tm + Math.exp(Tm / 2.3) - 1));
  const gauss = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (Math.sqrt(TAU) * s);

  QM.lesson({
    id: 'q1l8',
    title: 'Expectation values',
    hook: 'The average of many measurements on identically prepared systems, computed straight from the wave function.',
    objectives: [
      'Explain what an expectation value predicts: the average over many identically prepared copies, each measured once.',
      'Compute $\\expval{x} = \\int x\\,|\\Psi|^2\\,\\dd x$ and $\\expval{f(x)} = \\int \\Psi^*\\,f(x)\\,\\Psi\\,\\dd x$ for a given wave function, doing the integrals by hand.',
      'Find the spread from $\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2$.',
      'Say what an expectation value is not: a single result, a likely value, or an average of repeated measurements on one particle.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.8', title: 'Expectation values', sub: 'The average of many measurements, predicted by the wave function' },
        say: ['A single position measurement gives a random result, and quantum mechanics cannot tell you in advance which one.', 'What it does predict, exactly, is the average over many measurements. This lesson shows how to compute that average from the wave function, and how to read it.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Many copies, one measurement each', 'The expectation value $\\expval{x}$ as an integral', 'The integrals, worked in full for one state', 'Averages of other quantities, and the spread $\\sigma_x$', 'What an expectation value is not'] },
        say: ['Here is the plan.', 'First, what an average means when each result is random.', 'Then the formula for the average position, built from Part I.', 'We do every integral for one wave function.', 'Then we average other quantities and measure the spread.', 'Finally, three things an expectation value is not.'],
        hold: 1
      },
      {
        section: 'Many copies',
        show: {
          type: 'canvas', title: 'Many copies, one measurement each',
          setup(g) {
            const r = g.U.rng(17), smp = [], pre = [0];
            for (let k = 0; k < 3000; k++) { const x = wallDraw(r); smp.push(x); pre.push(pre[k] + x); }
            g.state.smp = smp; g.state.pre = pre;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const F = g.frame(150, 200, 980, 320, [-0.2, 6], [0, 0.72]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4, 5, 6], fmtX: inB });
            const N = Math.min(3000, nOf(s.cue >= 1 ? s.T - s.cues[1] : -1));
            histo(g, F, st.smp, N, -0.2, 6, 50, c.sky, 1);
            g.fn(F, WALL, { color: c.purple, width: 3 });
            g.text('|Ψ|²', F.X(2.25) + 10, F.Y(0.3), { font: 'mono', size: 18, color: c.purple });
            for (let k = Math.max(0, N - 5); k < N; k++) g.dot(F.X(st.smp[k]), F.Y(0) - 10, { r: 6, color: c.gold });
            const a2 = g.alpha(s, 2), run = N ? st.pre[N] / N : 0;
            if (N && a2 > 0) g.vline(F, run, { color: c.gold, width: 3, alpha: a2 });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) { g.vline(F, 1.5, { color: c.fg, width: 1.5, alpha: a3 }); g.tex('ex', '\\expval{x}', F.X(1.5), F.y - 8, { size: 28, anchor: 's', alpha: a3 }); }
            chips(g, [['COPIES MEASURED', String(N)], ['RUNNING AVERAGE', N ? run.toFixed(3) + ' b' : '—', c.gold]], 1130, 120, g.alpha(s, 1));
          }
        },
        say: ['Imagine preparing a huge number of particles, all in the same state Psi. Such a collection is called an ensemble.', 'Measure the position of each particle once. The results scatter, and their histogram fills in the shape of the density, the squared size of Psi.', 'Now average the results as they arrive. The running average, the gold line, wanders at first, then settles on a definite number.', 'That number is the expectation value of x, written x between angle brackets. It is what quantum mechanics predicts for the average over the ensemble.']
      },
      {
        show: {
          type: 'eq', title: 'From a histogram to an integral', size: 'sm',
          lines: [
            { tex: '\\expval{x} = \\sum_j x_j\\,P_j', note: 'Lesson M2.1: each outcome times its probability', at: 0 },
            { tex: 'P(\\text{between } x \\text{ and } x + \\dd x) = \\rho(x)\\,\\dd x', note: 'Lesson M2.3: densities give probabilities', at: 1 },
            { tex: '\\expval{x} = \\int_{-\\infty}^{\\infty} x\\,\\rho(x,t)\\,\\dd x = \\int_{-\\infty}^{\\infty} x\\,|\\Psi(x,t)|^2\\,\\dd x', note: 'the sum becomes an integral', at: 2, box: true },
            { tex: '\\expval{x} = \\int_{-\\infty}^{\\infty} \\Psi^*\\,x\\,\\Psi\\,\\dd x', note: 'the same integral, as a sandwich', at: 3 }
          ]
        },
        say: ['Recall from Lesson M2.1 how an average works for separate outcomes: multiply each outcome by its probability, and add.', 'For a continuous variable, Lesson M2.3 used a density. The probability of landing in a small interval of width d x is rho times d x.', 'So the sum becomes an integral. The expectation value of x is the integral of x times the density, which is x times the squared size of Psi.', 'Since the squared size is Psi star times Psi, we can also write x sandwiched between Psi star and Psi. That sandwich is the form that will generalize, in the next lesson, to momentum.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The expectation value as a balance point',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const F = g.frame(150, 190, 980, 300, [-0.2, 6], [0, 0.75]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4, 5, 6], fmtX: inB });
            g.fn(F, WALL, { color: c.purple, width: 3, fill: true, fillAlpha: 0.22, alpha: a0 });
            g.tex('rl', '\\rho(x)', F.X(0.42), F.Y(0.36), { size: 26, color: c.soft, anchor: 'e', alpha: a0 });
            g.tex('wall', '\\text{wall}', F.X(0) - 8, F.Y(0.36), { size: 22, color: c.fg2, anchor: 'e', alpha: a0 });
            g.line(F.X(0), F.y + 10, F.X(0), F.Y(0), { color: c.fg2, width: 4, alpha: a0 });
            if (a1 > 0) {
              g.fn(F, x => x * WALL(x), { color: c.gold, width: 3, fill: true, fillAlpha: 0.16, alpha: a1, upto: g.U.easeInOut((s.T - s.cues[1]) / 1.4) });
              g.tex('gl', 'x\\,\\rho(x):\\ \\text{area} = \\expval{x}', F.X(2.6), F.Y(0.6), { size: 26, color: c.gold, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              const x = F.X(1.5), y = F.Y(0);
              g.line(F.X(0), y + 3, F.X(6), y + 3, { color: c.fg2, width: 5, alpha: a2 });
              g.poly([[x, y + 6], [x - 18, y + 36], [x + 18, y + 36]], { fill: c.fg, close: true, alpha: a2 });
              g.text('balance point  1.5 b', x + 10, y + 58, { font: 'mono', size: 18, color: c.fg, alpha: a2 });
            }
            if (a3 > 0) {
              g.line(F.X(1), F.Y(WALL(1)), F.X(1), F.Y(0), { color: c.teal, width: 1.5, alpha: a3 });
              g.dot(F.X(1), F.Y(WALL(1)), { r: 8, color: c.teal, alpha: a3 });
              g.text('peak at b', F.X(1) - 10, F.Y(0) + 58, { font: 'mono', size: 18, color: c.teal, align: 'right', alpha: a3 });
            }
          }
        },
        say: ['Here is a picture of the integral, for a particle held against a wall at x equals zero. The purple curve is its density.', 'The gold curve is x times the density: each position weighted by how far out it is. The area under the gold curve is the expectation value.', 'There is a mechanical picture too. If the density were mass spread along a rod, the expectation value would be the point where the rod balances.', 'Notice that the balance point is not under the peak. We will see exactly how far apart they are.']
      },
      {
        section: 'Doing the integrals',
        show: {
          type: 'eq', title: 'One integral we will use again and again', size: 'sm',
          lines: [
            { tex: 'I_n = \\int_0^{\\infty} x^n\\,e^{-cx}\\,\\dd x, \\qquad c > 0', at: 0 },
            { tex: 'I_n = \\Big[-\\frac{x^n e^{-cx}}{c}\\Big]_0^{\\infty} + \\frac{n}{c}\\int_0^{\\infty} x^{n-1}e^{-cx}\\,\\dd x', note: 'by parts: $u = x^n$, $\\dd v = e^{-cx}\\,\\dd x$', at: 1 },
            { tex: '\\Big[-\\frac{x^n e^{-cx}}{c}\\Big]_0^{\\infty} = 0 - 0', note: 'the exponential wins at infinity; $x^n = 0$ at $0$', at: 2 },
            { tex: 'I_n = \\frac{n}{c}\\,I_{n-1}, \\qquad I_0 = \\frac{1}{c}', at: 3 },
            { tex: 'I_n = \\frac{n!}{c^{\\,n+1}}', note: 'apply the step $n$ times', at: 4, box: true }
          ]
        },
        say: ['Expectation values are integrals, and one family appears constantly: the integral from zero to infinity of x to the n, times e to the minus c x.', 'Integrate by parts, with u equal to x to the n, and d v equal to the exponential. The new integral has one less power of x, times n over c.', 'The boundary term vanishes at both ends. At infinity the exponential beats any power of x, and at zero, x to the n is zero.', 'So each integral is n over c times the one before. The simplest, with no power of x, is one over c.', 'Apply the step n times and the factors multiply: n factorial over c to the n plus one.']
      },
      {
        show: {
          type: 'eq', title: 'A particle held against a wall', size: 'sm',
          lines: [
            { tex: '\\Psi(x) = A\\,x\\,e^{-x/b}\\ \\ (x \\ge 0), \\qquad \\Psi = 0\\ \\ (x < 0)', note: 'zero at the wall, decaying away from it', at: 0 },
            { tex: '1 = A^2\\!\\int_0^{\\infty} x^2 e^{-2x/b}\\,\\dd x = A^2\\,\\frac{2!}{(2/b)^3} = A^2\\,\\frac{b^3}{4}', note: '$n = 2$, $c = 2/b$', at: 1 },
            { tex: 'A^2 = \\frac{4}{b^3}', at: 2 },
            { tex: '\\expval{x} = \\frac{4}{b^3}\\int_0^{\\infty} x^3 e^{-2x/b}\\,\\dd x = \\frac{4}{b^3}\\cdot\\frac{3!}{(2/b)^4} = \\frac{4}{b^3}\\cdot\\frac{6\\,b^4}{16}', note: '$n = 3$', at: 3 },
            { tex: '\\expval{x} = \\tfrac32\\,b', note: 'the peak of $\\rho$ is at $x = b$', at: 4, box: true }
          ]
        },
        say: ['Now use it. The particle against the wall has a wave function like A x e to the minus x over b. It is zero at the wall, rises, then decays. Here b is a length.', 'First normalize. The squared size of Psi is A squared x squared e to the minus two x over b: our integral with n equal to two and c equal to two over b. It gives A squared b cubed over four.', 'Setting that equal to one gives A squared equals four over b cubed.', 'For the average, one more power of x, so n equals three. Three factorial over two over b to the fourth is six b to the fourth over sixteen.', 'Multiply out: the expectation value of x is three halves b. The density peaks at x equals b, but the average lies half a b farther out, pulled by the long tail.'],
        hold: 1,
        ask: { q: 'You prepare one particle in this state and measure its position once. Which statement is right?', choices: ['The result will be $\\tfrac32 b$', 'The result will be $b$, the most likely position', 'The result is random; the average of many such results, on fresh copies, approaches $\\tfrac32 b$', 'The result will lie between $b$ and $\\tfrac32 b$'], answer: 2, explain: 'One measurement gives one random value distributed by $\\rho$. It can land anywhere $\\rho$ is nonzero, from near the wall to far out in the tail. Only the average over many identically prepared copies is predicted to be $\\tfrac32 b$.' }
      },
      {
        section: 'Other averages and the spread',
        show: {
          type: 'eq', title: 'Averages of other quantities', size: 'sm',
          lines: [
            { tex: '\\expval{f(x)} = \\int \\Psi^*\\,f(x)\\,\\Psi\\,\\dd x = \\int f(x)\\,\\rho(x)\\,\\dd x', note: 'weight $f$ at each point by the density', at: 0 },
            { tex: '\\expval{V} = \\int V(x)\\,\\rho(x)\\,\\dd x', note: 'for example, the average potential energy', at: 1 },
            { tex: '\\expval{x^2} = \\frac{4}{b^3}\\int_0^{\\infty} x^4 e^{-2x/b}\\,\\dd x = \\frac{4}{b^3}\\cdot\\frac{4!}{(2/b)^5} = 3\\,b^2', note: 'the wall state, $n = 4$', at: 2 },
            { tex: '\\expval{x}^2 = \\tfrac94\\,b^2 \\;\\ne\\; \\expval{x^2}', note: 'the average of a square is not the square of the average', at: 3 }
          ]
        },
        say: ['The same recipe averages any function of position. Weight the function at each point by the density, and integrate. As a sandwich, f of x sits between Psi star and Psi.', 'For example, the average potential energy is the integral of V times the density.', 'For the wall state, the average of x squared needs n equal to four. Four factorial over two over b to the fifth, times four over b cubed, gives three b squared.', 'Compare the square of the average, nine fourths b squared. They differ. In general, the average of a function is not the function of the average.']
      },
      {
        show: {
          type: 'eq', title: 'The spread', size: 'sm',
          lines: [
            { tex: '\\sigma_x^2 = \\expval{(x - \\expval{x})^2}', note: 'Lesson M2.2: the average squared distance from the mean', at: 0 },
            { tex: '= \\expval{x^2} - 2\\expval{x}\\expval{x} + \\expval{x}^2', note: 'expand; the constant $\\expval{x}$ comes out of the average', at: 1 },
            { tex: '\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2', at: 2, box: true },
            { tex: '\\text{wall state:}\\quad \\sigma_x^2 = 3b^2 - \\tfrac94\\,b^2 = \\tfrac34\\,b^2, \\qquad \\sigma_x = \\tfrac{\\sqrt3}{2}\\,b \\approx 0.87\\,b', at: 3 }
          ]
        },
        say: ['How far do results typically land from the average? Lesson M2.2 answered with the variance, the average squared distance from the mean.', 'Expand the square. In the middle term, the mean is a constant, so it comes outside the average, and the term becomes minus two times the mean squared.', 'Collect terms. The variance is the average of x squared minus the square of the average. Its square root, sigma x, is the standard deviation.', 'For the wall state, three b squared minus nine fourths b squared leaves three fourths b squared, so sigma x is about zero point eight seven b.'],
        hold: 1
      },
      {
        section: 'What it is not',
        show: {
          type: 'cards', title: 'What an expectation value is not', cols: 3,
          cards: [
            { k: 'Not one result', head: 'Single measurements are random', body: 'One measurement gives one value drawn from $\\rho$. Only the average over many copies is predicted.', at: 1 },
            { k: 'Not a likely value', head: 'The average can sit where $\\rho$ is small', body: 'It can even sit where $\\rho = 0$, as the next picture shows.', at: 2 },
            { k: 'Not a repeat', head: 'Fresh copies, not one particle again', body: 'Measuring one particle twice in quick succession gives the same answer twice.', at: 3 }
          ]
        },
        say: ['Three cautions about what an expectation value is not.', 'It is not the result of a single measurement. One measurement gives one random value. Only the average over many copies is predicted.', 'It is not necessarily a likely value. The average can sit where the density is small, or even zero.', 'And it is not an average over repeated measurements of one particle. Measure one particle twice in quick succession, and you get the same answer twice.']
      },
      {
        show: {
          type: 'canvas', title: 'An average where the particle never is',
          setup(g) {
            const r = g.U.rng(29), smp = [], pre = [0];
            for (let k = 0; k < 3000; k++) { const x = (r() < 0.5 ? -1 : 1) * (1 + 2 * r()); smp.push(x); pre.push(pre[k] + x); }
            g.state.smp = smp; g.state.pre = pre;
          },
          draw(g, s) {
            const c = g.c, st = g.state, a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const F = g.frame(150, 200, 980, 300, [-4, 4], [0, 0.42]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-3, -2, -1, 0, 1, 2, 3], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : v === -1 ? '−a' : (v < 0 ? '−' : '') + Math.abs(v) + 'a') });
            const N = Math.min(3000, nOf(s.cue >= 1 ? s.T - s.cues[1] : -1));
            histo(g, F, st.smp, N, -4, 4, 64, c.sky, 1);
            g.fn(F, x => (Math.abs(x) >= 1 && Math.abs(x) <= 3 ? 0.25 : 0), { color: c.purple, width: 3, n: 1600 });
            g.text('dot 1', F.X(-2), F.Y(0.37), { font: 'mono', size: 18, color: c.purple, align: 'center' });
            g.text('dot 2', F.X(2), F.Y(0.37), { font: 'mono', size: 18, color: c.purple, align: 'center' });
            for (let k = Math.max(0, N - 5); k < N; k++) g.dot(F.X(st.smp[k]), F.Y(0) - 10, { r: 6, color: c.gold });
            const run = N ? st.pre[N] / N : 0;
            if (N && a1 > 0) g.vline(F, run, { color: c.gold, width: 3, alpha: a1 });
            if (a1 > 0) g.tex('ex', '\\expval{x} = 0', F.X(0), F.y - 8, { size: 28, anchor: 's', alpha: a1 });
            if (a2 > 0) { g.rect(F.X(-1), F.y, F.X(1) - F.X(-1), F.h, { fill: c.coral, alpha: 0.1 * a2 }); g.md('none', 'No measurement ever lands in the gap.', 640, 580, { size: 24, color: c.fg2, alpha: a2 }); }
            chips(g, [['COPIES MEASURED', String(N)], ['RUNNING AVERAGE', N ? fix(run, 3) + ' a' : '—', c.gold]], 1130, 120, a1);
          }
        },
        say: ['Here is a particle shared between two separate regions, like an electron spread over two quantum dots. Its density is flat over each dot and zero in the gap between them.', 'Measure many copies. Half the results land in each dot, and the running average settles at zero, right in the middle of the gap.', 'Yet no measurement ever returns a value near zero. The expectation value is a perfectly good average, and a completely unlikely result.'],
        ask: { q: 'For this state, what fraction of single measurements give a result within $0.5a$ of $\\expval{x} = 0$?', choices: ['About half', 'About a quarter', 'None', 'All of them'], answer: 2, explain: 'The density is zero for $|x| < a$, so no result can land within $0.5a$ of zero. The average is the balance point of the two dots, and nothing sits there.' }
      },
      {
        show: {
          type: 'canvas', title: 'Measuring one particle twice',
          draw(g, s) {
            const c = g.c, x1 = 2.2, x3 = 0.9, sp = 0.06;
            const F = g.frame(150, 200, 980, 300, [-0.2, 6], [0, 0.75]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4, 5, 6], fmtX: inB });
            const on = (k, d) => (s.cue >= k ? g.U.easeInOut((s.T - s.cues[k]) / (d || 1.2)) : 0);
            const mix = on(1, 1.6) * (1 - on(3, 1.0));
            g.fn(F, x => (1 - mix) * WALL(x) + mix * gauss(x, x1, sp), { color: c.purple, width: 3, fill: true, fillAlpha: 0.2, n: 1400 });
            const drop = (k, x, col, dy) => { const q = s.cue >= k ? g.U.clamp((s.T - s.cues[k] - (dy || 0)) / 0.6, 0, 1) : 0; if (q > 0) g.dot(F.X(x), F.y + (F.Y(0) - 12 - F.y) * q, { r: 9, color: col }); return q; };
            const q1 = drop(0, x1, c.coral, 0.6);
            if (q1 >= 1) g.text('first result  2.20 b', 150, 560, { font: 'mono', size: 20, color: c.coral, alpha: 1 - 0.5 * on(3) });
            if (mix > 0.05 && s.cue < 3) g.text('just after: a narrow spike at 2.20 b', F.X(x1) + 44, F.y + 30, { font: 'mono', size: 18, color: c.soft, alpha: Math.min(1, mix * 2) });
            const q2 = drop(2, x1 + 0.01, c.teal, 0.3);
            if (q2 >= 1) g.text('immediate second result  2.20 b', 150, 596, { font: 'mono', size: 20, color: c.teal, alpha: 1 - 0.5 * on(3) });
            const q3 = drop(3, x3, c.gold, 1.0);
            if (q3 >= 1) g.text('a fresh copy  0.90 b', 760, 560, { font: 'mono', size: 20, color: c.gold });
          }
        },
        say: ['Now take one particle in the wall state and measure its position. Say the result is two point two b.', 'The measurement changes the state. Just afterward, the wave function is concentrated in a narrow spike at the value that was found.', 'So a second measurement, made immediately, finds the particle at two point two b again. Unit 3 makes this rule precise.', 'To sample the original density again, you need a fresh copy, prepared the same way. That is why expectation values average over many copies, each measured once.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\expval{x} = \\int x\\,|\\Psi|^2\\,\\dd x$ is the average position over many identically prepared copies, each measured once.',
            'Any function of position: $\\expval{f(x)} = \\int \\Psi^*\\,f(x)\\,\\Psi\\,\\dd x$, and in general $\\expval{f(x)} \\ne f(\\expval{x})$.',
            'The spread: $\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2$.',
            'An expectation value is not one result, need not be likely, and is not a repeat on one particle.'
          ]
        },
        say: ['To recap.', 'The expectation value of x is the integral of x times the squared size of Psi: the average position over many identically prepared copies, each measured once.', 'Any function of position is averaged the same way, and the average of a function is usually not the function of the average.', 'The spread, sigma x, comes from the average of x squared minus the square of the average.', 'And an average is not a single result, need not be likely, and is not a repeat on one particle. Next: the average momentum, and the operator that computes it.']
      }
    ],
    explore: [
      {
        sim: 'q1bAverages', title: 'Many copies, one measurement each',
        config: { state: 'wall', k: 1 },
        intro: 'Each press measures the position of freshly prepared copies of the same state. Blue bars show the results as a density, the purple curve is $\\rho = |\\Psi|^2$, the gold line is the running mean, and the gray line is the exact $\\expval{x}$. The shaded band is $\\expval{x} \\pm \\sigma_x$. In **Against a wall**, $\\Psi \\propto x^k e^{-x}$, which is the lecture’s wall state with $b = 1$ when $k = 1$.',
        tasks: [
          'With **Against a wall** and $k = 1$, predict where the running mean settles, using $\\expval{x} = \\tfrac32 b$. Then press **+100** a few times and compare.',
          'Compare the peak of $\\rho$ with $\\expval{x}$. Predict how far apart they are when you raise $k$ to 4, then check. (For $\\Psi \\propto x^k e^{-x}$, the peak is at $x = k$ and $\\expval{x} = k + \\tfrac12$.)',
          'Choose **Two dots**. Before measuring, predict $\\expval{x}$ and the share of results within $\\pm\\sigma_x$ of it. Then measure a thousand copies and compare with the readouts. The first worked example computes both.',
          'Press **Measure one copy twice**. Predict the second result before it appears. Then measure a single fresh copy. Which of the two procedures samples the original density?',
          'Choose **Two lumps**: 70 percent of the probability near $x = -1$ and 30 percent near $x = 2$. Predict $\\expval{x}$ from these weights alone, then check it against the exact value.'
        ]
      }
    ],
    examples: [
      {
        title: 'One electron, two quantum dots',
        prompt: 'An electron is shared equally between two quantum dots. Model its wave function as $\\Psi = \\dfrac{1}{2\\sqrt a}$ for $a < |x| < 3a$ and zero elsewhere. Find $\\expval{x}$, $\\expval{x^2}$, and $\\sigma_x$, and the probability that a measurement lands within $\\sigma_x$ of $\\expval{x}$.',
        steps: [
          '**Check the normalization.** $\\rho = |\\Psi|^2 = \\dfrac{1}{4a}$ on two intervals of length $2a$ each, so $\\int\\rho\\,\\dd x = \\dfrac{1}{4a}\\cdot 4a = 1$.',
          '**The average.** $\\int_{a}^{3a} x\\,\\dd x = \\tfrac12(9a^2 - a^2) = 4a^2$ and $\\int_{-3a}^{-a} x\\,\\dd x = -4a^2$. They cancel, so $\\expval{x} = 0$: the middle of the gap.',
          '**The average of $x^2$.** Both dots contribute equally: $\\expval{x^2} = 2\\cdot\\dfrac{1}{4a}\\int_a^{3a}x^2\\,\\dd x = \\dfrac{1}{2a}\\cdot\\dfrac{27a^3 - a^3}{3} = \\dfrac{13}{3}\\,a^2$.',
          '**The spread.** $\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2 = \\tfrac{13}{3}a^2$, so $\\sigma_x = \\sqrt{13/3}\\;a = 2.08\\,a$.',
          '**Within one $\\sigma_x$.** The band $|x| < 2.08a$ contains the inner parts $a < |x| < 2.08a$ of both dots, a total length $2(1.08a) = 2.16a$, so the probability is $2.16a/4a = 0.54$.',
          '**Compare.** For a Gaussian, Lesson M2.4 found 0.68. Here the band catches only the inner halves of the dots, and none of it lands at the average itself.',
          '**Interpretation.** The spread is set mostly by the distance between the dots: squeeze each dot to a point at $\\pm 2a$ and $\\sigma_x \\to 2a$. A large $\\sigma_x$ need not mean a blurry particle, only results that are far apart.'
        ],
        takeaway: 'Use symmetry first: an even density gives $\\expval{x} = 0$ with no work. Then $\\sigma_x^2 = \\expval{x^2}$, and each region contributes its own piece of the integral.'
      },
      {
        title: 'Losses at a wall: an average set by rare positions',
        prompt: 'An electron is held against a wall at $x = 0$ in the lecture’s wall state, $\\Psi = A\\,x\\,e^{-x/b}$, with $b = 1.0$ nm. The surface of the wall slowly absorbs electrons. In the language of Lesson 1.7 it adds an imaginary potential $-i\\Gamma(x)$ with $\\Gamma(x) = \\Gamma_0\\,e^{-x/\\lambda}$ and $\\lambda = 0.10$ nm, so probability is lost at the rate $\\frac{2}{\\hbar}\\int\\Gamma\\,\\rho\\,\\dd x = \\frac{2\\Gamma_0}{\\hbar}\\expval{e^{-x/\\lambda}}$. Find $\\expval{x}$ and $\\expval{e^{-x/\\lambda}}$, and compare the latter with $e^{-\\expval{x}/\\lambda}$. Which positions supply most of the loss?',
        steps: [
          '**Average distance.** From the lecture, $\\expval{x} = \\tfrac32 b = 1.5$ nm.',
          '**Set up the average.** $\\expval{e^{-x/\\lambda}} = \\displaystyle\\int_0^{\\infty} e^{-x/\\lambda}\\,\\rho\\,\\dd x = \\dfrac{4}{b^3}\\int_0^{\\infty} x^2\\,e^{-(2/b + 1/\\lambda)x}\\,\\dd x$. The two exponentials combine into one.',
          '**Use $I_n$.** With $n = 2$ and $c = 2/b + 1/\\lambda = 2 + 10 = 12\\ \\text{nm}^{-1}$, the integral is $2!/c^3 = 2/1728\\ \\text{nm}^3$. So $\\expval{e^{-x/\\lambda}} = (4\\ \\text{nm}^{-3})(2/1728\\ \\text{nm}^3) = 1/216 = 4.6\\times10^{-3}$.',
          '**At the average position.** $e^{-\\expval{x}/\\lambda} = e^{-15} = 3.1\\times10^{-7}$, about fifteen thousand times smaller than the true average.',
          '**Where the integrand peaks.** $x^2e^{-12x}$ has zero slope where $2x - 12x^2 = 0$, at $x = 1/6$ nm $\\approx 0.17$ nm, much closer to the wall than $\\expval{x}$.',
          '**Rare visits, most of the loss.** Integrating by parts twice, as for $I_n$ but stopping at $h$, gives $\\int_0^h x^2e^{-cx}\\,\\dd x = \\dfrac{2}{c^3}\\big[1 - e^{-ch}\\big(1 + ch + \\tfrac12(ch)^2\\big)\\big]$. Take $h = 0.5$ nm. For $\\rho$ alone ($c = 2\\ \\text{nm}^{-1}$, $ch = 1$), the electron is within 0.5 nm of the wall only 8 percent of the time. For the loss ($c = 12\\ \\text{nm}^{-1}$, $ch = 6$), those same positions supply 94 percent of the average.',
          '**Interpretation.** For a function this steep, the average is set by rare positions close to the wall, not by the typical one. Putting $\\expval{x}$ into $e^{-x/\\lambda}$ would underestimate the loss rate by four orders of magnitude.'
        ],
        takeaway: 'Average a function of position by weighting it with $\\rho$ and integrating, never by evaluating it at $\\expval{x}$. An exponential weight folds straight into $I_n$: add its decay rate to $c$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Spread from two averages', prompt: 'For some state, $\\expval{x} = 2.0$ nm and $\\expval{x^2} = 5.0\\ \\text{nm}^2$. Find $\\sigma_x$ in nanometers.', answer: 1.0, units: 'nm', hints: ['Use $\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2$.'], solution: '$\\sigma_x^2 = 5.0 - (2.0)^2 = 1.0\\ \\text{nm}^2$, so $\\sigma_x = 1.0$ nm. Check: $\\expval{x^2}$ must be at least $\\expval{x}^2$, since $\\sigma_x^2$ cannot be negative.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'What is predicted', prompt: 'A state has $\\expval{x} = 4.0$ nm. Which statement is correct?', choices: ['Every position measurement on this state gives 4.0 nm', 'The average of position measurements on many identically prepared copies approaches 4.0 nm', 'The most likely result of a position measurement is 4.0 nm', 'Measuring the same particle many times in quick succession and averaging gives 4.0 nm'], answer: 1, why: ['Single results are random and spread out by $\\sigma_x$.', 'Right. That is what an expectation value predicts.', 'The most likely value is where $\\rho$ peaks, which need not be the average. For the wall state the peak is at $b$ and the average at $\\tfrac32 b$.', 'Repeated quick measurements of one particle return the first result again and again.'], hints: ['Recall the three cautions.'], solution: 'An expectation value is an ensemble average: prepare many copies in the same state, measure each once, and average. Single results are random, the peak of $\\rho$ can differ from the average, and quick repeats on one particle just return the first result.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Shifting a state', prompt: 'A wave function $\\Psi(x)$ has $\\expval{x} = 1.5$ nm. The shifted state $\\Phi(x) = \\Psi(x - 2.0\\ \\text{nm})$ has the same shape, moved 2.0 nm to the right. What is $\\expval{x}$ for $\\Phi$, in nanometers?', answer: 3.5, units: 'nm', hints: ['Write $\\expval{x}_\\Phi = \\int x\\,|\\Psi(x - 2)|^2\\,\\dd x$ and substitute $u = x - 2$.'], solution: 'With $u = x - 2.0$ nm, $\\int x\\,|\\Psi(x - 2)|^2\\,\\dd x = \\int (u + 2)\\,|\\Psi(u)|^2\\,\\dd u = \\expval{x}_\\Psi + 2\\int|\\Psi|^2\\,\\dd u = 1.5 + 2.0 = 3.5$ nm. The normalization integral is 1, so shifting the state shifts its average by the same amount, and leaves $\\sigma_x$ unchanged.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Anywhere in a tube', prompt: 'A particle is equally likely to be found anywhere in a tube from $x = 0$ to $x = L$: $\\Psi = 1/\\sqrt L$ there and zero elsewhere, so $\\expval{x} = L/2$ and $\\sigma_x = L/\\sqrt{12}$ (Lesson M2.3). What fraction of position measurements land within $\\sigma_x$ of $\\expval{x}$?', answer: 0.577, tol: 0.01, hints: ['The band from $\\expval{x} - \\sigma_x$ to $\\expval{x} + \\sigma_x$ has length $2\\sigma_x$, and it lies inside the tube, where $\\rho = 1/L$.'], solution: 'The band has length $2\\sigma_x = 2L/\\sqrt{12} = L/\\sqrt3$, and the density there is $1/L$, so the probability is $\\dfrac1L\\cdot\\dfrac{L}{\\sqrt3} = \\dfrac{1}{\\sqrt3} = 0.577$, whatever the length of the tube. Compare 0.68 for a Gaussian (Lesson M2.4) and 0.54 for the two dots of the first worked example: the share within one $\\sigma_x$ depends on the shape of the density.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'A steeper rise', prompt: 'A particle near a wall has $\\Psi = A\\,x^2e^{-x/b}$ for $x \\ge 0$ and zero for $x < 0$. Find $\\expval{x}$. Enter it in terms of `b`.', answer: '5*b/2', vars: { b: [0.5, 4] }, placeholder: '...', hints: ['$|\\Psi|^2 = A^2x^4e^{-2x/b}$. You do not need $A$ itself: $\\expval{x}$ is a ratio of two integrals.', 'Use $I_n = n!/c^{n+1}$ with $c = 2/b$, for $n = 5$ and $n = 4$.'], solution: '$\\expval{x} = \\dfrac{\\int_0^{\\infty}x^5e^{-2x/b}\\,\\dd x}{\\int_0^{\\infty}x^4e^{-2x/b}\\,\\dd x} = \\dfrac{5!/c^6}{4!/c^5} = \\dfrac5c = \\dfrac{5b}{2}$. The steeper rise from the wall pushes the whole distribution outward: compare $\\tfrac32 b$ for $\\Psi \\propto x\\,e^{-x/b}$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Unequal boxes', prompt: 'A wave function is $\\Psi = A$ for $0 < x < 1$ nm, $\\Psi = 2A$ for $2 < x < 3$ nm, and zero elsewhere. Find $\\sigma_x$ in nanometers.', answer: 0.850, tol: 0.01, units: 'nm', hints: ['Normalize first: $A^2(1\\ \\text{nm}) + 4A^2(1\\ \\text{nm}) = 1$. So the two boxes carry probabilities 0.2 and 0.8.', 'Within a box from $p$ to $q$ with total probability $w$, the contribution to $\\expval{x^2}$ is $\\dfrac{w}{q - p}\\int_p^q x^2\\,\\dd x$.'], solution: 'Normalization gives $5A^2 = 1\\ \\text{nm}^{-1}$, so the boxes carry probabilities $0.2$ and $0.8$. Then $\\expval{x} = 0.2(0.5) + 0.8(2.5) = 2.1$ nm, and $\\expval{x^2} = 0.2\\cdot\\tfrac13 + 0.8\\cdot\\tfrac{27 - 8}{3} = 0.0667 + 5.0667 = 5.133\\ \\text{nm}^2$. So $\\sigma_x^2 = 5.133 - 4.41 = 0.723\\ \\text{nm}^2$ and $\\sigma_x = 0.85$ nm. The average sits in the gap again, but closer to the heavier box.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Averages of functions', prompt: 'For every normalized state and every constant $c$, which of these are always true? Select all that apply.', choices: ['$\\expval{x + c} = \\expval{x} + c$', '$\\expval{cx} = c\\expval{x}$', '$\\expval{x^2} = \\expval{x}^2$', '$\\expval{x^2} \\ge \\expval{x}^2$', '$\\expval{1/x} = 1/\\expval{x}$', '$\\expval{e^x} = e^{\\expval{x}}$'], answer: [0, 1, 3], hints: ['Averages are integrals against $\\rho$, so they are linear.', 'What does $\\expval{x^2} - \\expval{x}^2$ measure, and can it be negative?'], solution: 'Averaging is linear, because the integral is linear and $\\int\\rho\\,\\dd x = 1$: so $\\expval{x + c} = \\expval{x} + c$ and $\\expval{cx} = c\\expval{x}$. And $\\expval{x^2} - \\expval{x}^2 = \\sigma_x^2 \\ge 0$, with equality only for a state with no spread at all. For nonlinear functions such as $x^2$, $1/x$, and $e^x$, the average of the function generally differs from the function of the average, as the wall state showed.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'Relative spread', prompt: 'For $\\Psi = A\\,x^k e^{-x/b}$ on $x \\ge 0$ ($k$ a positive integer), find the relative spread $\\sigma_x/\\expval{x}$. Enter it in terms of `k`.', answer: '1/sqrt(2*k+1)', vars: { k: [1, 6] }, placeholder: '...', hints: ['$|\\Psi|^2 \\propto x^{2k}e^{-2x/b}$. Every average is a ratio $I_{m}/I_{2k}$ with $c = 2/b$.', '$\\expval{x} = (2k + 1)/c$ and $\\expval{x^2} = (2k + 2)(2k + 1)/c^2$.'], solution: 'With $c = 2/b$: $\\expval{x} = I_{2k+1}/I_{2k} = (2k + 1)/c$ and $\\expval{x^2} = I_{2k+2}/I_{2k} = (2k + 2)(2k + 1)/c^2$. So $\\sigma_x^2 = \\dfrac{(2k + 1)\\big[(2k + 2) - (2k + 1)\\big]}{c^2} = \\dfrac{2k + 1}{c^2}$, and $\\sigma_x/\\expval{x} = \\dfrac{\\sqrt{2k + 1}/c}{(2k + 1)/c} = \\dfrac{1}{\\sqrt{2k + 1}}$. For $k = 1$ this is $1/\\sqrt3 = 0.58$, matching $\\sigma_x = \\tfrac{\\sqrt3}{2}b$ and $\\expval{x} = \\tfrac32 b$. Larger $k$ gives a distribution that is narrow compared with its distance from the wall.' },
      { id: 'p9', level: 3, type: 'open', tag: 'A state with no spread to speak of', prompt: 'Consider $\\Psi(x) = A\\,(x^2 + a^2)^{-3/4}$ on the whole line. (a) Show that it can be normalized, and find $A^2$. (Substitute $x = a\\tan\\theta$.) (b) Show that $\\expval{x}$ exists and equals zero. (c) Show that $\\expval{x^2}$ is infinite, so $\\sigma_x$ is too. (d) What would you see if you measured many copies and tracked the sample spread?', hints: ['With $x = a\\tan\\theta$, $\\dd x = a\\sec^2\\theta\\,\\dd\\theta$ and $x^2 + a^2 = a^2\\sec^2\\theta$.', 'For large $|x|$, $x^2|\\Psi|^2$ behaves like $A^2/|x|$.'], solution: '(a) $\\int_{-\\infty}^{\\infty}\\dfrac{\\dd x}{(x^2 + a^2)^{3/2}} = \\int_{-\\pi/2}^{\\pi/2}\\dfrac{a\\sec^2\\theta\\,\\dd\\theta}{a^3\\sec^3\\theta} = \\dfrac{1}{a^2}\\int_{-\\pi/2}^{\\pi/2}\\cos\\theta\\,\\dd\\theta = \\dfrac{2}{a^2}$, so $A^2 = a^2/2$. (b) For large $|x|$, $|x|\\,|\\Psi|^2 \\approx A^2/x^2$, which is integrable, so $\\int x|\\Psi|^2\\,\\dd x$ converges; the integrand is odd, so it equals 0. (c) For large $|x|$, $x^2|\\Psi|^2 \\approx A^2/|x|$, and $\\int^{R}\\dd x/x$ grows like $\\ln R$ without bound, so $\\expval{x^2} = \\infty$ and $\\sigma_x = \\infty$. (d) The running mean would settle toward 0, but the sample spread would keep creeping upward as rare, far-out results arrive, never settling. A normalizable wave function need not have finite averages of every power of $x$; when $\\sigma_x$ is quoted, it is assumed to exist.' }
    ],
    keyIdeas: [
      'An expectation value is the average result over many identically prepared copies, each measured once. Single results are random.',
      'The average position is $\\expval{x} = \\int x\\,|\\Psi|^2\\,\\dd x = \\int\\Psi^*\\,x\\,\\Psi\\,\\dd x$, the balance point of the density; any function of position is averaged the same way.',
      'The spread is $\\sigma_x = \\sqrt{\\expval{x^2} - \\expval{x}^2}$. In general $\\expval{f(x)} \\ne f(\\expval{x})$.',
      'The average need not be a likely value, and repeating a measurement on one particle returns the first result: averages are over fresh copies.'
    ],
    equations: [
      { label: 'Expectation value of position', tex: '\\expval{x} = \\int_{-\\infty}^{\\infty}\\Psi^*\\,x\\,\\Psi\\,\\dd x = \\int x\\,|\\Psi|^2\\,\\dd x' },
      { label: 'Any function of position', tex: '\\expval{f(x)} = \\int_{-\\infty}^{\\infty}\\Psi^*\\,f(x)\\,\\Psi\\,\\dd x' },
      { label: 'Spread', tex: '\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2' },
      { label: 'A workhorse integral', tex: '\\int_0^{\\infty}x^n e^{-cx}\\,\\dd x = \\frac{n!}{c^{n+1}}' }
    ],
    terms: [
      { term: 'Ensemble', def: 'A large collection of systems, all prepared in the same state. Quantum probabilities and averages describe it.' },
      { term: 'Expectation value', def: 'The predicted average $\\expval{Q}$ of the results of measuring $Q$ once on each member of an ensemble.' },
      { term: 'Standard deviation', def: '$\\sigma_x = \\sqrt{\\expval{x^2} - \\expval{x}^2}$, the typical distance of results from their average.' },
      { term: 'Most likely position', def: 'Where $|\\Psi|^2$ is largest. In general it differs from $\\expval{x}$.' }
    ],
    further: ['Lesson 1.9 asks how fast $\\expval{x}$ moves, and finds the momentum operator. Lesson 3.6 states the measurement rule that makes quick repeats agree.']
  });
  // =====================================================================================
  // 1.9  The momentum operator
  // =====================================================================================
  const SW = { x0: 1.5, s: 1, k0: 2 };   // a packet for the boundary-term picture (hbar = m = 1, t = 0)
  const swRho = x => gauss(x, SW.x0, SW.s);

  QM.lesson({
    id: 'q1l9',
    title: 'The momentum operator',
    hook: 'Asking how fast the average position moves leads straight to the operator −iħ ∂/∂x.',
    objectives: [
      'Derive $m\\,\\dd\\expval{x}/\\dd t = \\int\\Psi^*\\big(-i\\hbar\\,\\partial\\Psi/\\partial x\\big)\\dd x$ from the continuity equation, saying why each boundary term vanishes.',
      'Use the momentum operator $\\hat p = -i\\hbar\\,\\partial/\\partial x$ to compute $\\expval{p}$, and show that plane waves are its eigenfunctions with eigenvalue $\\hbar k$.',
      'Show that a real wave function has $\\expval{p} = 0$, and that $\\Psi = f\\,e^{ik_0x}$ with real $f$ has $\\expval{p} = \\hbar k_0$.',
      'Build the operator for any $Q(x, p)$, and compute $\\expval{T} = \\frac{\\hbar^2}{2m}\\int|\\partial\\Psi/\\partial x|^2\\,\\dd x$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.9', title: 'The momentum operator', sub: 'How fast the average position moves, and the operator hiding in the answer' },
        say: ['For position, the average is easy: weight each x by the density. Momentum is harder. The wave function is a function of x, so where is the momentum?', 'This lesson finds it by asking a simple question: how fast does the average position move? The answer contains an operator, minus i h bar times the derivative.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['How fast does $\\expval{x}$ move? Continuity and integration by parts', 'Why the boundary terms vanish', 'The momentum operator $\\hat p = -i\\hbar\\,\\partial/\\partial x$', 'Plane waves, and why a real $\\Psi$ has $\\expval{p} = 0$', 'Averages of any $Q(x, p)$, and kinetic energy'] },
        say: ['Here is the plan.', 'We differentiate the average position, using continuity and integration by parts.', 'We check carefully why the boundary terms vanish.', 'Then we read off the momentum operator.', 'We apply it to plane waves and to real wave functions.', 'And we extend the rule to any quantity, including kinetic energy.'],
        hold: 1
      },
      {
        section: 'How fast does the average move?',
        show: {
          type: 'eq', title: 'Differentiating the average position', size: 'sm',
          lines: [
            { tex: '\\dv{\\expval{x}}{t} = \\dv{}{t}\\int x\\,\\rho\\,\\dd x = \\int x\\,\\pdv{\\rho}{t}\\,\\dd x', note: 'only $\\rho$ depends on $t$', at: 1 },
            { tex: '= -\\int x\\,\\pdv{J}{x}\\,\\dd x', note: 'continuity, Lesson 1.7', at: 2 },
            { tex: '= -\\Big[x\\,J\\Big]_{-\\infty}^{\\infty} + \\int J\\,\\dd x', note: 'by parts: $u = x$, $\\dd v = \\partial_x J\\,\\dd x$', at: 3 },
            { tex: '\\dv{\\expval{x}}{t} = \\int_{-\\infty}^{\\infty} J\\,\\dd x', note: 'the boundary term vanishes', at: 4, box: true }
          ]
        },
        say: ['Here is the question: how fast does the expectation value of x change in time?', 'Differentiate under the integral. Inside, x is just the integration variable, a label for position, so only the density depends on time.', 'The continuity equation from Lesson 1.7 replaces the rate of change of rho with minus the slope of the current.', 'Now integrate by parts, with u equal to x and d v equal to the slope of J. That moves the derivative off J, leaving a boundary term plus the integral of J itself.', 'The boundary term vanishes, for a reason we check next. So the average position moves at a rate equal to the total current.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Why the boundary term vanishes',
          draw(g, s) {
            const c = g.c, a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const F = g.frame(110, 190, 1060, 320, [-9, 12], [-1.1, 1.6]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-8, -4, 0, 4, 8, 12] });
            const J = x => SW.k0 * swRho(x);
            g.fn(F, J, { color: c.gold, width: 3, n: 900 });
            g.fn(F, x => x * J(x), { color: c.purple, width: 3, n: 900 });
            g.tex('lj', 'J(x)', F.X(-0.6), F.Y(0.62), { size: 26, color: c.gold, anchor: 'e' });
            g.tex('lxj', 'x\\,J(x)', F.X(3.3), F.Y(1.25), { size: 26, color: c.soft, anchor: 'w' });
            if (a1 > 0) {
              [[-9, -5], [8, 12]].forEach(([u, v]) => g.rect(F.X(u), F.y, F.X(v) - F.X(u), F.h, { fill: c.teal, alpha: 0.1 * a1 }));
              g.tex('e1', 'x\\,J \\to 0', F.X(-7), F.Y(-0.6), { size: 26, color: c.teal, alpha: a1 });
              g.tex('e2', 'x\\,J \\to 0', F.X(10), F.Y(-0.6), { size: 26, color: c.teal, alpha: a1 });
            }
            g.md('why', 'Far out, $\\Psi$ and its slope shrink faster than any power of $x$ grows.', 640, 590, { size: 24, color: c.fg2, alpha: a2 });
          }
        },
        say: ['Why does x times J vanish at plus and minus infinity? The gold curve is the current of a packet, and the purple curve is x times that current.', 'Far from the packet, x keeps growing, but the wave function and its slope shrink exponentially. The product still goes to zero at both ends.', 'For every state in this course, the wave function and its slopes fall off this fast. Every boundary term in this lesson vanishes for the same reason.']
      },
      {
        show: {
          type: 'eq', title: 'From the current back to the wave function', size: 'sm',
          lines: [
            { tex: '\\int J\\,\\dd x = \\frac{\\hbar}{m}\\,\\Im\\int\\Psi^*\\pdv{\\Psi}{x}\\,\\dd x', note: 'the definition of $J$', at: 0 },
            { tex: '\\pdv{}{x}\\big(\\Psi^*\\Psi\\big) = \\pdv{\\Psi^*}{x}\\,\\Psi + \\Psi^*\\pdv{\\Psi}{x} = 2\\,\\Re\\Big(\\Psi^*\\pdv{\\Psi}{x}\\Big)', note: 'product rule; the two terms are conjugates', at: 1 },
            { tex: '\\Re\\int\\Psi^*\\pdv{\\Psi}{x}\\,\\dd x = \\frac12\\int\\pdv{\\rho}{x}\\,\\dd x = \\frac12\\Big[\\rho\\Big]_{-\\infty}^{\\infty} = 0', at: 2 },
            { tex: '\\int\\Psi^*\\pdv{\\Psi}{x}\\,\\dd x = i\\,\\Im\\int\\Psi^*\\pdv{\\Psi}{x}\\,\\dd x', note: 'no real part', at: 3 },
            { tex: '\\dv{\\expval{x}}{t} = \\frac{\\hbar}{m}\\cdot\\frac{1}{i}\\int\\Psi^*\\pdv{\\Psi}{x}\\,\\dd x = \\frac{1}{m}\\int\\Psi^*\\Big(-i\\hbar\\pdv{}{x}\\Big)\\Psi\\,\\dd x', note: 'because $1/i = -i$', at: 4, box: true }
          ]
        },
        say: ['Now write the current in terms of Psi. The integral of J is h bar over m, times the imaginary part of the integral of Psi star times the slope of Psi.', 'What about the real part of that integral? By the product rule, the slope of Psi star Psi is a number plus its own conjugate, which is twice its real part.', 'So the real part of the integral is half the integral of the slope of rho: half of rho at infinity minus rho at minus infinity, which is zero.', 'The integral has no real part. It is i times its imaginary part.', 'Turn that around: the imaginary part is the integral divided by i, and one over i is minus i. The result is one over m, times a sandwich: Psi star, then minus i h bar times the slope of Psi.'],
        hold: 1.2
      },
      {
        section: 'The momentum operator',
        show: {
          type: 'eq', title: 'Momentum becomes an operator',
          lines: [
            { tex: 'p = m\\,\\dv{x}{t}', note: 'classical momentum, Lesson P.1', at: 0 },
            { tex: '\\expval{p} \\equiv m\\,\\dv{\\expval{x}}{t} = \\int\\Psi^*\\Big(-i\\hbar\\,\\pdv{}{x}\\Big)\\Psi\\,\\dd x', note: 'define the average momentum the same way', at: 1 },
            { tex: '\\hat p = -i\\hbar\\,\\pdv{}{x}', note: 'the momentum operator', at: 2, box: true },
            { tex: '\\expval{x} = \\int\\Psi^*\\,x\\,\\Psi\\,\\dd x, \\qquad \\expval{p} = \\int\\Psi^*\\,\\hat p\\,\\Psi\\,\\dd x', note: 'two sandwiches', at: 3 }
          ]
        },
        say: ['Classically, momentum is mass times velocity, as in Lesson P.1.', 'So define the average momentum as m times the rate of change of the average position. Our result then says it is a sandwich: Psi star, times minus i h bar times the slope of Psi, integrated over all x.', 'The thing in the middle is the momentum operator, p hat. It says: take the derivative with respect to x, and multiply by minus i h bar.', 'Compare the two averages. Position sandwiches multiplication by x, and momentum sandwiches p hat. In quantum mechanics, each measurable quantity has its own operator.'],
        hold: 1.2
      },
      {
        section: 'Plane waves and real waves',
        show: {
          type: 'eq', title: 'A plane wave has a definite momentum',
          lines: [
            { tex: '\\hat p\\,f(x) = -i\\hbar\\,f\'(x)', note: 'Lesson M5.5: an operator turns one function into another', at: 0 },
            { tex: '\\hat p\\,e^{ikx} = -i\\hbar\\,(ik)\\,e^{ikx}', note: 'the derivative brings down $ik$', at: 1 },
            { tex: '= \\hbar k\\,e^{ikx}', note: 'because $-i \\cdot i = 1$', at: 2 },
            { tex: '\\hat p\\,e^{ikx} = \\hbar k\\,e^{ikx}', note: 'an eigenfunction, with eigenvalue $\\hbar k$', at: 3, box: true }
          ]
        },
        say: ['Recall from Lesson M5.5 that an operator is a rule that turns one function into another. The momentum operator takes the slope and multiplies by minus i h bar.', 'Apply it to the plane wave e to the i k x. The derivative brings down i k.', 'Minus i times i is one, so the result is h bar k times the same plane wave.', 'The operator hands back the same function, times a number. Such a function is an eigenfunction, and the number h bar k is its eigenvalue: the de Broglie momentum of Lesson P.3.'],
        ask: { q: 'What does $\\hat p$ do to $e^{-ikx}$, with $k > 0$?', choices: ['It gives $\\hbar k\\,e^{-ikx}$', 'It gives $-\\hbar k\\,e^{-ikx}$', 'It gives $-i\\hbar k\\,e^{-ikx}$', 'It gives $i\\hbar k\\,e^{ikx}$'], answer: 1, explain: 'The derivative brings down $-ik$, and $-i\\hbar\\cdot(-ik) = i^2\\hbar k = -\\hbar k$. A wave moving to the left has negative momentum, $-\\hbar k$.' }
      },
      {
        show: {
          type: 'eq', title: 'A real shape times a phase', size: 'sm',
          lines: [
            { tex: '\\Psi = f(x)\\,e^{ik_0x}, \\qquad f \\text{ real}', at: 0 },
            { tex: '\\hat p\\,\\Psi = -i\\hbar\\,\\big(f\' + ik_0 f\\big)\\,e^{ik_0x}', note: 'product rule', at: 1 },
            { tex: '\\Psi^*\\,\\hat p\\,\\Psi = \\hbar k_0\\,f^2 - i\\hbar\\,f f\'', note: 'the phases cancel', at: 2 },
            { tex: '\\int f f\'\\,\\dd x = \\tfrac12\\Big[f^2\\Big]_{-\\infty}^{\\infty} = 0 \\quad\\Rightarrow\\quad \\expval{p} = \\hbar k_0', note: 'using $\\int f^2\\,\\dd x = 1$', at: 3, box: true },
            { tex: 'k_0 = 0: \\quad \\expval{p} = 0', note: 'a real wave function has no average momentum', at: 4 }
          ]
        },
        say: ['Now a packet: a real shape, f of x, times the phase e to the i k zero x.', 'By the product rule, p hat acting on Psi gives minus i h bar, times f prime plus i k zero f, times the phase.', 'Multiply by Psi star, which is f times e to the minus i k zero x. The phases cancel, leaving h bar k zero f squared, minus i h bar f times f prime.', 'The second term is half the derivative of f squared, so it integrates to zero. The first integrates to h bar k zero, because f squared is normalized.', 'And with k zero equal to zero, the average momentum vanishes. Any real wave function has zero average momentum.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The sandwich, drawn',
          draw(g, s) {
            const c = g.c, a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const k0 = 2.5 * (1 - (s.cue >= 3 ? g.U.easeInOut((s.T - s.cues[3] - 0.5) / 3) : 0));
            const f = x => Math.pow(TAU, -0.25) * Math.exp(-x * x / 4), fp = x => -x / 2 * f(x);
            const F = g.frame(110, 170, 1060, 210, [-6, 6], [-0.02, 0.46]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            phaseFill(g, F, sampleC(x => [f(x) * Math.cos(k0 * x), f(x) * Math.sin(k0 * x)], -6, 6, 700), 1);
            g.text('Ψ = f(x) e^(ik₀x), colored by phase', F.x + 6, F.y + 10, { font: 'mono', size: 17, color: c.fg2 });
            const G = g.frame(110, 440, 1060, 190, [-6, 6], [-0.55, 1.12]);
            g.grid(G, { yticks: [0], ylabels: false, xticks: [-6, -4, -2, 0, 2, 4, 6] });
            if (a1 > 0) g.fn(G, x => -f(x) * fp(x), { color: c.teal, width: 3, alpha: a1, n: 700 });
            if (a2 > 0) g.fn(G, x => k0 * f(x) * f(x), { color: c.gold, width: 3, fill: true, fillAlpha: 0.22, alpha: a2, n: 700 });
            g.text('Ψ* (p̂ Ψ) / ħ', G.x + 6, G.y - 14, { font: 'mono', size: 17, color: c.fg2 });
            chips(g, [['k₀', fix(k0, 2)], ['GOLD AREA = ⟨p⟩ / ħ', fix(k0, 2), c.gold], ['TEAL AREA', '0.00', c.teal]], 1170, 120, a2);
          }
        },
        say: ['Here is that integrand drawn. The top panel is the packet, colored by its phase. Below is Psi star times p hat Psi.', 'The teal curve is its imaginary part. It is odd about the center of the packet, so its area is zero.', 'The gold curve is its real part, h bar k zero times the density. Its area is the average momentum.', 'Now turn k zero down to zero. The colors stop changing along the packet, the gold area shrinks away, and the average momentum goes to zero. Motion lives in the phase.']
      },
      {
        section: 'Averages of anything',
        show: {
          type: 'cards', title: 'Every quantity becomes an operator', cols: 3,
          cards: [
            { k: 'The rule', head: 'Replace $p$ by $\\hat p$ and sandwich', tex: '\\expval{Q} = \\int\\Psi^*\\,\\hat Q\\,\\Psi\\,\\dd x', texSize: 28, body: 'Build $\\hat Q$ from the classical $Q(x, p)$.', at: 0 },
            { k: 'Kinetic energy', head: 'Apply $\\hat p$ twice', tex: '\\hat T = \\frac{\\hat p^{\\,2}}{2m} = -\\frac{\\hbar^2}{2m}\\pdv{^2}{x^2}', texSize: 26, body: 'Because $(-i\\hbar)^2 = -\\hbar^2$.', at: 1 },
            { k: 'Energy', head: 'The Hamiltonian', tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\pdv{^2}{x^2} + V(x)', texSize: 26, body: 'The Schrödinger equation reads $i\\hbar\\,\\partial\\Psi/\\partial t = \\hat H\\Psi$.', at: 2 }
          ]
        },
        say: ['The same rule works for any quantity built from position and momentum. Write it classically, replace p by the momentum operator, and sandwich the result between Psi star and Psi.', 'Kinetic energy is p squared over two m. Applying p hat twice gives minus i h bar, squared, times the second derivative, which is minus h bar squared times the second derivative.', 'Add the potential energy and you get the energy operator, the Hamiltonian, H hat. The right side of the Schrödinger equation has been H hat acting on Psi all along.']
      },
      {
        show: {
          type: 'eq', title: 'Kinetic energy, by parts', size: 'sm',
          lines: [
            { tex: '\\expval{T} = -\\frac{\\hbar^2}{2m}\\int\\Psi^*\\,\\pdv{^2\\Psi}{x^2}\\,\\dd x', at: 0 },
            { tex: '= -\\frac{\\hbar^2}{2m}\\Big[\\Psi^*\\pdv{\\Psi}{x}\\Big]_{-\\infty}^{\\infty} + \\frac{\\hbar^2}{2m}\\int\\pdv{\\Psi^*}{x}\\,\\pdv{\\Psi}{x}\\,\\dd x', note: 'by parts: $u = \\Psi^*$, $\\dd v = \\Psi\'\'\\,\\dd x$', at: 1 },
            { tex: '\\expval{T} = \\frac{\\hbar^2}{2m}\\int\\Big|\\pdv{\\Psi}{x}\\Big|^2\\dd x \\ge 0', note: 'the boundary term vanishes', at: 2, box: true },
            { tex: '\\text{wall state of Lesson 1.8:}\\quad \\expval{T} = \\frac{\\hbar^2}{2mb^2}', note: '$\\int|\\Psi\'|^2\\,\\dd x = 1/b^2$', at: 3 }
          ]
        },
        say: ['Here is one sandwich worked out. The average kinetic energy is minus h bar squared over two m, times the integral of Psi star times the second derivative of Psi.', 'Integrate by parts, with u equal to Psi star and d v equal to the second derivative. The boundary term vanishes, and one derivative moves onto Psi star.', 'The result is h bar squared over two m, times the integral of the squared size of the slope. It can never be negative, and the more a wave function bends, the more kinetic energy it carries.', 'For the wall state of the last lesson, the squared slope integrates to one over b squared, so the average kinetic energy is h bar squared over two m b squared. Squeeze the state, and the energy rises.'],
        hold: 1
      },
      {
        section: 'Checking the result',
        show: {
          type: 'canvas', title: 'The slope of the average is the average momentum',
          setup(g) { g.state.R = runTDSE({ xmin: -12, xmax: 12, n: 1024, dt: 0.01, absorb: 0, V: x => 0.5 * x * x, x0: -3, sigma: 0.7071, k0: 0, tmax: 9.6, save: 0.04 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, t = keyed(s, [[0, 0, 0], [1, 0, 2.6], [2, 0, 5.6], [2, 9, 9.6]]), f = frameAt(R, t), a1 = g.alpha(s, 1);
            const F = g.frame(110, 160, 1060, 220, [-6, 6], [-0.03, 0.62]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            g.potential(F, R.xs, Array.from(R.V, v => v * 0.58 / 18), { alpha: 0.6, base: 0 });
            phaseFill(g, F, frameS(R, f), 1);
            g.vline(F, f.x, { color: c.purple, width: 2.5, y0: 0, y1: 0.6 });
            g.tex('ex', '\\expval{x}', F.X(f.x) + 10, F.y + 14, { size: 24, color: c.soft, anchor: 'w' });
            const G = g.frame(110, 440, 1060, 170, [0, 9.6], [-3.6, 3.6]);
            g.grid(G, { yticks: [0], ylabels: false, xticks: false });
            const ts = [], xs = [];
            R.frames.forEach(fr => { if (fr.t <= t + 1e-9) { ts.push(fr.t); xs.push(fr.x); } });
            if (ts.length > 1) g.path(G, ts, xs, { color: c.purple, width: 3 });
            if (a1 > 0) { const d = 0.7, sl = f.p; g.line(G.X(t - d), G.Y(f.x - sl * d), G.X(t + d), G.Y(f.x + sl * d), { color: c.gold, width: 4, alpha: a1 }); }
            g.dot(G.X(t), G.Y(f.x), { r: 7, color: c.purple });
            g.text('⟨x⟩(t)', G.x + 6, G.y - 14, { font: 'mono', size: 17, color: c.soft });
            g.text('gold slope: ⟨p⟩ / m from p̂', G.x + 120, G.y - 14, { font: 'mono', size: 17, color: c.gold, alpha: a1 });
            g.text('t', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 16, color: c.fg2, align: 'right' });
            chips(g, [['⟨x⟩', fix(f.x, 2)], ['⟨p⟩ / m', fix(f.p, 2), c.gold]], 1170, 116);
          }
        },
        say: ['Here is the result tested on a packet swinging in a well. The lower curve traces the expectation value of x over time.', 'The gold segment through the moving point has slope equal to the average momentum over m, computed separately with p hat. At every moment it lies along the curve.', 'At the turning points the average position stops for an instant, and the average momentum passes through zero.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$m\\,\\dd\\expval{x}/\\dd t = \\int\\Psi^*\\big(-i\\hbar\\,\\partial\\Psi/\\partial x\\big)\\dd x$: continuity plus one integration by parts.',
            'The momentum operator is $\\hat p = -i\\hbar\\,\\partial/\\partial x$, and $\\expval{p} = \\int\\Psi^*\\,\\hat p\\,\\Psi\\,\\dd x$.',
            'Plane waves are eigenfunctions: $\\hat p\\,e^{ikx} = \\hbar k\\,e^{ikx}$. A real $\\Psi$ has $\\expval{p} = 0$.',
            'Any $Q(x, p)$: replace $p$ by $\\hat p$ and sandwich. $\\expval{T} = \\frac{\\hbar^2}{2m}\\int|\\partial\\Psi/\\partial x|^2\\,\\dd x \\ge 0$.'
          ]
        },
        say: ['To recap.', 'Differentiating the average position, with continuity and one integration by parts, gives a sandwich with minus i h bar times the derivative inside.', 'That operator is the momentum operator, and the average momentum is its sandwich.', 'Plane waves are its eigenfunctions, with eigenvalue h bar k, and any real wave function has zero average momentum.', 'Every quantity built from x and p becomes an operator the same way. Next: how fast the average momentum changes, and how close that comes to Newton.']
      }
    ],
    explore: [
      {
        sim: 'q1bSandwich', title: 'The momentum sandwich',
        config: { shape: 'gauss', phase: 'linear', k0: 2 },
        intro: 'Units $\\hbar = m = 1$. Pick a real shape $f(x)$ and multiply it by a phase. The top panel shows $|\\Psi|^2$ colored by phase. The lower panel shows the integrand $\\Psi^*(\\hat p\\Psi)$: its gold real part has area $\\expval{p}$, and its teal imaginary part always has area zero.',
        tasks: [
          'With **Gaussian** and the phase $e^{ik_0x}$ at $k_0 = 2$, predict $\\expval{p}$ before you read it. Then set $k_0 = -3$ and predict again.',
          'Choose the phase **None**. Predict the area of the gold part for each of the three shapes, then check. Which part of the integrand is left?',
          'Choose the chirp $e^{i\\beta x^2}$ with $\\beta = 0.5$ and the **Gaussian**. Predict $\\expval{p}$, then check. Now shift the shape to $x_0 = 2$ and predict again. Problem 5 explains the result.',
          'Return to $e^{ik_0x}$. Record $\\expval{T}$ at $k_0 = 0$, 1, and 2. Predict a formula for $\\expval{T}$ as a function of $k_0$, then test it at $k_0 = 3$.',
          'At $k_0 = 0$, compare $\\expval{T}$ for **Against a wall** and for **Gaussian**. Which is larger? Explain it with $\\expval{T} = \\tfrac12\\int|\\Psi\'|^2\\,\\dd x$ by looking at where each shape bends sharply.'
        ]
      },
      {
        sim: 'tdse', title: 'Watching the average move',
        config: { preset: 'harmonic', presets: ['harmonic', 'free'] },
        intro: 'The wave packet lab, in units $\\hbar = m = 1$. The readouts include $\\expval{x}$ and $\\expval{p}$, computed independently from the wave function, so you can test $m\\,\\dd\\expval{x}/\\dd t = \\expval{p}$ directly.',
        tasks: [
          'With **Harmonic** selected, pause when $\\expval{x}$ reaches a turning point. Predict $\\expval{p}$, then read it.',
          'Pause, note $t$ and $\\expval{x}$, play for a moment, and pause again. Estimate $\\dd\\expval{x}/\\dd t$ from the two readings and compare with $\\expval{p}$ (here $m = 1$).',
          'Choose **Free**. Predict whether $\\expval{p}$ changes as the packet moves and spreads, then watch the readout. What does that say about $\\expval{x}$ as a function of time?'
        ]
      }
    ],
    examples: [
      {
        title: 'Two waves on a ring',
        prompt: 'An electron moves on a ring-shaped molecule of circumference $L = 1.0$ nm, so $x$ runs from 0 to $L$ and wave functions repeat after one turn. Its state is $\\Psi = \\dfrac{1}{\\sqrt{5L}}\\big(e^{ik_1x} + 2e^{ik_2x}\\big)$ with $k_1 = 2\\pi/L$ and $k_2 = 4\\pi/L$. Find $\\expval{p}$ and $\\expval{T}$. Use $hc = 2\\pi\\hbar c = 1240$ eV·nm and $m_ec^2 = 0.511$ MeV.',
        steps: [
          '**Normalization.** $|\\Psi|^2 = \\dfrac{1}{5L}\\big(1 + 4 + 4\\cos(k_2 - k_1)x\\big)$. Over one turn, $(k_2 - k_1)L = 2\\pi$, so the cosine integrates to zero and $\\int_0^L|\\Psi|^2\\,\\dd x = 1$.',
          '**Apply $\\hat p$.** Each term is an eigenfunction: $\\hat p\\Psi = \\dfrac{1}{\\sqrt{5L}}\\big(\\hbar k_1e^{ik_1x} + 2\\hbar k_2e^{ik_2x}\\big)$.',
          '**Sandwich.** $\\Psi^*\\hat p\\Psi = \\dfrac{1}{5L}\\Big[\\hbar k_1 + 4\\hbar k_2 + 2\\hbar k_2\\,e^{i(k_2 - k_1)x} + 2\\hbar k_1\\,e^{-i(k_2 - k_1)x}\\Big]$.',
          '**Cross terms vanish.** $\\int_0^L e^{\\pm i(k_2 - k_1)x}\\,\\dd x = 0$, again because $(k_2 - k_1)L = 2\\pi$. So $\\expval{p} = \\tfrac15\\hbar k_1 + \\tfrac45\\hbar k_2$.',
          '**Numbers.** $\\hbar k_1c = hc/L = 1240$ eV and $\\hbar k_2c = 2480$ eV, so $\\expval{p}c = \\tfrac15(1240) + \\tfrac45(2480) = 2230$ eV.',
          '**Kinetic energy.** The same steps with $\\hat p^2/2m$ give $\\expval{T} = \\tfrac15\\dfrac{(\\hbar k_1)^2}{2m} + \\tfrac45\\dfrac{(\\hbar k_2)^2}{2m} = \\dfrac{(hc/L)^2}{2m_ec^2}\\cdot\\dfrac{1 + 16}{5} = 1.50\\ \\text{eV} \\times 3.4 = 5.1$ eV.',
          '**Interpretation.** The weights $\\tfrac15$ and $\\tfrac45$, the squared sizes of the normalized amplitudes, act like probabilities for the two momenta $\\hbar k_1$ and $\\hbar k_2$. Unit 3 shows that this is exactly what they are.'
        ],
        takeaway: 'When a state is a sum of plane waves that are orthogonal over the region, every cross term in the sandwich integrates to zero, and an average is a weighted sum of the eigenvalues.'
      },
      {
        title: 'The kinetic energy of an electron at a wall',
        prompt: 'The electron of the second worked example of Lesson 1.8 is held against a wall in the state $\\Psi = A\\,x\\,e^{-x/b}$, with $b = 1.0$ nm. Find its average momentum and its average kinetic energy in meV. How does $\\expval{T}$ change if the electron is held twice as close, with $b = 0.50$ nm? Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511$ MeV.',
        steps: [
          '**Average momentum.** $\\Psi$ is real, so $\\expval{p} = 0$: the electron is as likely to be moving toward the wall as away from it.',
          '**Kinetic energy as a squared slope.** $\\expval{T} = \\dfrac{\\hbar^2}{2m}\\displaystyle\\int_0^{\\infty}\\Big|\\dfrac{\\dd\\Psi}{\\dd x}\\Big|^2\\dd x$.',
          '**The slope.** $\\Psi\' = A\\,e^{-x/b}\\big(1 - x/b\\big)$, so $|\\Psi\'|^2 = A^2e^{-2x/b}\\big(1 - 2x/b + x^2/b^2\\big)$.',
          '**The integral.** With $c = 2/b$: $I_0 - \\tfrac2b I_1 + \\tfrac{1}{b^2}I_2 = \\tfrac b2 - \\tfrac b2 + \\tfrac b4 = \\tfrac b4$. Times $A^2 = 4/b^3$, this gives $1/b^2$, so $\\expval{T} = \\dfrac{\\hbar^2}{2mb^2}$.',
          '**Numbers.** $\\expval{T} = \\dfrac{(\\hbar c)^2}{2\\,m_ec^2\\,b^2} = \\dfrac{(197.3\\ \\text{eV·nm})^2}{2(0.511\\times10^6\\ \\text{eV})(1.0\\ \\text{nm})^2} = 0.038$ eV $= 38$ meV.',
          '**Where it comes from.** $|\\Psi\'|^2 = A^2e^{-2x/b}(1 - x/b)^2$ is largest at the wall, where $\\Psi$ rises steeply, and zero at the peak $x = b$. The steep rise next to the wall carries most of the kinetic energy.',
          '**Squeeze it.** $\\expval{T}$ grows as $1/b^2$, so at $b = 0.50$ nm it is four times larger: 152 meV.',
          '**Interpretation.** Holding an electron about a nanometer from a wall gives it more kinetic energy than the thermal energy per direction of motion at room temperature, $\\tfrac12k_BT \\approx 13$ meV, and squeezing it further raises the cost quickly. Lesson 1.12 shows that this cost cannot be avoided.'
        ],
        takeaway: 'Compute $\\expval{T}$ from the squared slope, $\\frac{\\hbar^2}{2m}\\int|\\Psi\'|^2\\,\\dd x$: after one integration by parts it needs only first derivatives, and it is visibly positive. Squeezing a shape to $1/s$ of its width multiplies $\\expval{T}$ by $s^2$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Eigenfunctions of momentum', prompt: 'Which of these functions are eigenfunctions of $\\hat p = -i\\hbar\\,\\dd/\\dd x$? Select all that apply.', choices: ['$e^{3ix}$', '$\\cos 3x$', '$e^{-2ix}$', '$e^{ix^2}$', '$7$, a constant'], answer: [0, 2, 4], hints: ['Apply $\\hat p$ and check whether you get the same function times a constant.'], solution: '$\\hat p\\,e^{3ix} = 3\\hbar\\,e^{3ix}$ and $\\hat p\\,e^{-2ix} = -2\\hbar\\,e^{-2ix}$: eigenfunctions with eigenvalues $3\\hbar$ and $-2\\hbar$. A constant gives $\\hat p\\,7 = 0 = 0\\cdot 7$, eigenvalue zero. But $\\hat p\\cos 3x = 3i\\hbar\\sin 3x$, a different function, and $\\hat p\\,e^{ix^2} = 2\\hbar x\\,e^{ix^2}$, whose factor $2\\hbar x$ is not a constant. The cosine is a sum of two eigenfunctions with opposite momenta, so it has no single momentum.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Momentum of a packet', prompt: 'An electron packet $\\Psi = f(x)\\,e^{ik_0x}$, with $f$ real and $k_0 = 4.0\\ \\text{nm}^{-1}$, has $\\expval{p} = \\hbar k_0$. Find $\\expval{p}c$ in eV, using $\\hbar c = 197.3$ eV·nm.', answer: 789, units: 'eV', hints: ['$\\expval{p}c = \\hbar c\\,k_0$.'], solution: '$\\expval{p}c = \\hbar c\\,k_0 = (197.3\\ \\text{eV·nm})(4.0\\ \\text{nm}^{-1}) = 789$ eV. Whatever the shape $f$, only the phase sets the average momentum.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Real wave functions', prompt: 'A wave function $\\Psi(x)$ is real and normalizable. What is $\\expval{p}$?', choices: ['$0$', '$\\hbar$ times the slope of $\\Psi$ at its peak', 'An imaginary number', 'It depends on the shape of $\\Psi$'], answer: 0, why: ['Right. $\\Psi\\Psi\' = \\tfrac12(\\Psi^2)\'$ integrates to zero.', 'An average is an integral over all $x$, not a value at one point.', 'An average momentum is always real: it is $m$ times the rate of change of the real number $\\expval{x}$.', 'The integral vanishes for every real shape.'], hints: ['Write $\\expval{p} = -i\\hbar\\int\\Psi\\Psi\'\\,\\dd x$ and notice that $\\Psi\\Psi\' = \\tfrac12(\\Psi^2)\'$.'], solution: '$\\expval{p} = -i\\hbar\\int\\Psi\\Psi\'\\,\\dd x = -\\tfrac{i\\hbar}{2}\\big[\\Psi^2\\big]_{-\\infty}^{\\infty} = 0$. A real wave function, or a real one times a constant phase, describes a state with no average motion.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'Opposite ways round', prompt: 'On a ring of circumference $L = 2.0$ nm, an electron is in the state $\\Psi = \\dfrac{1}{\\sqrt{2L}}\\big(e^{ik_1x} + e^{ik_2x}\\big)$ with $k_1 = 2\\pi/L$ and $k_2 = -4\\pi/L$. Find $\\expval{p}c$ in eV. Use $hc = 1240$ eV·nm.', answer: -310, units: 'eV', hints: ['Each term is an eigenfunction of $\\hat p$, and the cross terms integrate to zero around the ring.', 'So $\\expval{p} = \\tfrac12\\hbar k_1 + \\tfrac12\\hbar k_2$.'], solution: 'As in the first worked example, the cross terms vanish around the ring, so $\\expval{p} = \\tfrac12\\hbar k_1 + \\tfrac12\\hbar k_2$. Here $\\hbar k_1 = h/L$ and $\\hbar k_2 = -2h/L$, so $\\expval{p}c = \\tfrac12\\,\\dfrac{hc}{L}\\,(1 - 2)$. With $hc/L = 620$ eV, $\\expval{p}c = \\tfrac12(620)(-1) = -310$ eV. The wave going the negative way has twice the momentum, so the average points that way.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'A chirp off center', prompt: 'A packet $\\Psi = A\\,e^{-(x - x_0)^2/4\\sigma^2}\\,e^{i\\beta x^2}$ has a chirp centered on $x = 0$, while its density is centered on $x_0$. Find $\\expval{p}$. Enter it in terms of `hbar`, `beta`, and `x0`.', answer: '2*hbar*beta*x0', vars: { hbar: [0.5, 2], beta: [0.1, 2], x0: [0.2, 3] }, placeholder: '...', hints: ['Write $\\Psi = R\\,e^{i\\beta x^2}$ with real $R$. Then $\\Psi^*\\hat p\\Psi = -i\\hbar RR\' + 2\\hbar\\beta x R^2$.', 'The first term integrates to zero. The second gives $2\\hbar\\beta\\expval{x}$.'], solution: 'With $\\Psi = Re^{i\\beta x^2}$, $\\Psi\' = (R\' + 2i\\beta xR)e^{i\\beta x^2}$, so $\\Psi^*\\hat p\\Psi = -i\\hbar RR\' + 2\\hbar\\beta xR^2$. The first term is $-\\tfrac{i\\hbar}{2}(R^2)\'$ and integrates to zero; the second gives $2\\hbar\\beta\\int xR^2\\,\\dd x = 2\\hbar\\beta\\expval{x} = 2\\hbar\\beta x_0$. The local momentum $2\\hbar\\beta x$ varies across the packet, and the average samples it at the packet’s center. With $x_0 = 0$ the packet spreads symmetrically and goes nowhere.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'Kinetic energy near a wall', prompt: 'Find $\\expval{T}$ for $\\Psi = A\\,x^2e^{-x/b}$ on $x \\ge 0$ (zero for $x < 0$). Enter it in terms of `hbar`, `m`, and `b`.', answer: 'hbar^2/(6*m*b^2)', vars: { hbar: [0.5, 2], m: [0.5, 3], b: [0.5, 3] }, placeholder: '...', hints: ['Normalize with $I_4$: $A^2 = 4/(3b^5)$.', 'Use $\\expval{T} = \\frac{\\hbar^2}{2m}\\int|\\Psi\'|^2\\,\\dd x$ with $\\Psi\' = A\\,(2x - x^2/b)\\,e^{-x/b}$.'], solution: 'With $c = 2/b$, $A^2I_4 = A^2\\cdot\\tfrac34 b^5 = 1$, so $A^2 = \\dfrac{4}{3b^5}$. The slope is $\\Psi\' = A(2x - x^2/b)e^{-x/b}$, so $\\int|\\Psi\'|^2\\,\\dd x = A^2\\big[4I_2 - \\tfrac4bI_3 + \\tfrac{1}{b^2}I_4\\big] = A^2\\big[b^3 - \\tfrac32b^3 + \\tfrac34b^3\\big] = A^2\\,\\tfrac{b^3}{4} = \\dfrac{1}{3b^2}$. Then $\\expval{T} = \\dfrac{\\hbar^2}{6mb^2}$, a third of the value for $\\Psi \\propto x\\,e^{-x/b}$: this state rises gently from the wall and spreads over a larger region, so it bends less.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'A twisted packet', prompt: 'In units with $\\hbar = m = 1$, a packet is $\\Psi = (2\\pi)^{-1/4}\\,e^{-x^2/4}\\,e^{i(2x + x^3/2)}$. Its density is a normalized Gaussian with $\\sigma = 1$, so $\\expval{x^2} = 1$ and $\\expval{x^4} = 3$ (Lesson M2.4). Find its average kinetic energy $\\expval{T}$.', answer: 8.5, tol: 0.01, hints: ['Write $\\Psi = R\\,e^{i\\theta}$ with real $R = (2\\pi)^{-1/4}e^{-x^2/4}$ and $\\theta = 2x + x^3/2$. By the product rule, $\\Psi\' = (R\' + i\\theta\'R)\\,e^{i\\theta}$, so $|\\Psi\'|^2 = R\'^2 + \\theta\'^2R^2$.', 'Here $R\' = -\\tfrac x2R$, so $\\int R\'^2\\,\\dd x = \\tfrac14\\expval{x^2}$, and $\\int\\theta\'^2R^2\\,\\dd x = \\big\\langle(2 + \\tfrac32x^2)^2\\big\\rangle$. Then $\\expval{T} = \\tfrac12\\int|\\Psi\'|^2\\,\\dd x$.'], solution: 'Write $\\Psi = Re^{i\\theta}$ with $R = (2\\pi)^{-1/4}e^{-x^2/4}$ and $\\theta = 2x + \\tfrac12x^3$. The product rule gives $\\Psi\' = (R\' + i\\theta\'R)e^{i\\theta}$, and because $R\'$, $\\theta\'$, and $R$ are real, $|\\Psi\'|^2 = R\'^2 + \\theta\'^2R^2$. First, $R\' = -\\tfrac x2R$, so $\\int R\'^2\\,\\dd x = \\tfrac14\\int x^2R^2\\,\\dd x = \\tfrac14\\expval{x^2} = 0.25$. Second, $\\theta\' = 2 + \\tfrac32x^2$, so $\\int\\theta\'^2R^2\\,\\dd x = \\big\\langle 4 + 6x^2 + \\tfrac94x^4\\big\\rangle = 4 + 6(1) + \\tfrac94(3) = 16.75$. So $\\expval{T} = \\tfrac12(0.25 + 16.75) = 8.5$. For comparison, $\\expval{p} = \\int\\theta\'R^2\\,\\dd x = \\big\\langle 2 + \\tfrac32x^2\\big\\rangle = 3.5$, as in Problem 5, so $\\expval{p}^2/2m = 6.125$. The extra 2.375 comes from the spread of momenta: 0.125 from the bending of the Gaussian shape, and 2.25 from the local momentum $\\theta\'$ varying across the packet.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Why the average momentum is real', prompt: 'Show in two ways that $\\expval{p} = \\int\\Psi^*\\big(-i\\hbar\\,\\partial\\Psi/\\partial x\\big)\\dd x$ is real for every normalizable $\\Psi$. (a) Use its definition as $m\\,\\dd\\expval{x}/\\dd t$. (b) Directly: compute $\\expval{p}^*$ and integrate by parts.', hints: ['(a) Is $\\expval{x}$ real?', '(b) $\\expval{p}^* = \\int\\Psi\\,\\big(i\\hbar\\,\\partial\\Psi^*/\\partial x\\big)\\dd x$. Move the derivative from $\\Psi^*$ onto $\\Psi$.'], solution: '(a) $\\expval{x} = \\int x|\\Psi|^2\\,\\dd x$ is an integral of real quantities, so it is real at every moment, and so is its rate of change. Hence $\\expval{p} = m\\,\\dd\\expval{x}/\\dd t$ is real. (b) Conjugating, $\\expval{p}^* = \\int\\Psi\\,\\big(i\\hbar\\,\\partial_x\\Psi^*\\big)\\,\\dd x$. Integrate by parts with $u = \\Psi$ and $\\dd v = \\partial_x\\Psi^*\\,\\dd x$: $\\expval{p}^* = i\\hbar\\big[\\Psi\\Psi^*\\big]_{-\\infty}^{\\infty} - i\\hbar\\int\\Psi^*\\,\\partial_x\\Psi\\,\\dd x$. The boundary term vanishes because $\\Psi \\to 0$, and what remains is $\\int\\Psi^*(-i\\hbar\\,\\partial_x\\Psi)\\,\\dd x = \\expval{p}$. A number equal to its own conjugate is real. The factor $-i$ in $\\hat p$ is exactly what makes this work: without it, $\\int\\Psi^*\\partial_x\\Psi\\,\\dd x$ alone would be purely imaginary.' }
    ],
    keyIdeas: [
      'The continuity equation and one integration by parts give $m\\,\\dd\\expval{x}/\\dd t = \\int\\Psi^*\\big(-i\\hbar\\,\\partial\\Psi/\\partial x\\big)\\,\\dd x$. Boundary terms vanish because physical wave functions die away fast.',
      'Defining $\\expval{p} = m\\,\\dd\\expval{x}/\\dd t$ identifies the momentum operator $\\hat p = -i\\hbar\\,\\partial/\\partial x$; averages of momentum are sandwiches $\\int\\Psi^*\\,\\hat p\\,\\Psi\\,\\dd x$.',
      'Plane waves are eigenfunctions of $\\hat p$ with eigenvalue $\\hbar k$. A real shape times $e^{ik_0x}$ has $\\expval{p} = \\hbar k_0$; a real wave function has $\\expval{p} = 0$.',
      'Any quantity $Q(x, p)$ becomes an operator by replacing $p$ with $\\hat p$. Kinetic energy is $\\hat T = -\\frac{\\hbar^2}{2m}\\partial^2/\\partial x^2$, and $\\expval{T} = \\frac{\\hbar^2}{2m}\\int|\\partial\\Psi/\\partial x|^2\\,\\dd x \\ge 0$.'
    ],
    equations: [
      { label: 'Momentum operator', tex: '\\hat p = -i\\hbar\\,\\pdv{}{x}' },
      { label: 'Average momentum', tex: '\\expval{p} = m\\,\\dv{\\expval{x}}{t} = \\int_{-\\infty}^{\\infty}\\Psi^*\\Big(-i\\hbar\\,\\pdv{\\Psi}{x}\\Big)\\dd x' },
      { label: 'Plane waves', tex: '\\hat p\\,e^{ikx} = \\hbar k\\,e^{ikx}' },
      { label: 'Kinetic energy', tex: '\\expval{T} = \\frac{\\hbar^2}{2m}\\int_{-\\infty}^{\\infty}\\Big|\\pdv{\\Psi}{x}\\Big|^2\\dd x' },
      { label: 'Hamiltonian', tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\pdv{^2}{x^2} + V(x)' }
    ],
    terms: [
      { term: 'Operator', def: 'A rule that turns one function into another, such as multiplying by $x$ or applying $-i\\hbar\\,\\partial/\\partial x$.' },
      { term: 'Momentum operator', def: '$\\hat p = -i\\hbar\\,\\partial/\\partial x$. Its sandwich gives $\\expval{p} = m\\,\\dd\\expval{x}/\\dd t$.' },
      { term: 'Eigenfunction and eigenvalue', def: 'A function that an operator returns multiplied by a number, the eigenvalue. Plane waves $e^{ikx}$ are eigenfunctions of $\\hat p$ with eigenvalue $\\hbar k$.' },
      { term: 'Hamiltonian', def: 'The energy operator $\\hat H = \\hat p^2/2m + V(x)$. The Schrödinger equation is $i\\hbar\\,\\partial\\Psi/\\partial t = \\hat H\\Psi$.' }
    ],
    further: ['Lesson 1.10 applies the same strategy to $\\expval{p}$ and finds Ehrenfest’s theorem. Unit 3 treats operators like $\\hat p$ systematically, as Hermitian operators.']
  });
  // =====================================================================================
  // 1.10  Ehrenfest's theorem
  // =====================================================================================
  // A packet in a well, its average position, and a classical particle with the same start (hbar = 1).
  function ehrenfestScene(o) {
    return {
      setup(g) {
        const R = runTDSE({ xmin: -12, xmax: 12, n: 1024, dt: 0.01, absorb: 0, V: o.V, x0: o.x0, sigma: 0.7071, k0: 0, tmax: o.tmax, save: 0.04 });
        const xc = [], h = 0.001, per = Math.round(R.dtSave / h);
        let x = o.x0, p = 0;
        for (let k = 0; k < R.frames.length; k++) { xc.push(x); for (let i = 0; i < per; i++) { p -= 0.5 * h * o.dV(x); x += h * p; p -= 0.5 * h * o.dV(x); } }
        g.state.R = R; g.state.xc = xc;
      },
      draw(g, s) {
        const c = g.c, R = g.state.R, xc = g.state.xc, t = Math.min(o.tmax, o.rate * s.T), f = frameAt(R, t);
        const idx = Math.max(0, Math.min(R.frames.length - 1, Math.round(t / R.dtSave)));
        const F = g.frame(110, 170, 1060, 290, [-6, 6], [-0.03, 0.62]), vs = 0.58 / o.V(5.2);
        g.grid(F, { yticks: [0], ylabels: false, xticks: false });
        g.potential(F, R.xs, Array.from(R.V, v => v * vs), { alpha: 0.6, base: 0 });
        phaseFill(g, F, frameS(R, f), 1);
        g.vline(F, f.x, { color: c.purple, width: 2.5, y0: 0, y1: 0.6 });
        g.tex('ex', '\\expval{x}', F.X(f.x) + 8, F.y + 14, { size: 24, color: c.soft, anchor: 'w' });
        g.dot(F.X(xc[idx]), F.Y(0), { r: 10, color: c.coral });
        g.text('classical', F.X(xc[idx]), F.Y(0) + 28, { font: 'mono', size: 16, color: c.coral, align: 'center' });
        const G = g.frame(110, 520, 1060, 110, [0, o.tmax], [-4.2, 4.2]);
        g.grid(G, { yticks: [0], ylabels: false, xticks: false });
        const n = idx + 1, ts = new Float64Array(n), xq = new Float64Array(n), xk = new Float64Array(n);
        for (let k = 0; k < n; k++) { ts[k] = R.frames[k].t; xq[k] = R.frames[k].x; xk[k] = xc[k]; }
        if (n > 1) { g.path(G, ts, xk, { color: c.coral, width: 6 }); g.path(G, ts, xq, { color: c.purple, width: 2.5 }); }
        g.text('⟨x⟩(t)', G.x + 6, G.y - 12, { font: 'mono', size: 16, color: c.soft });
        g.text('classical x(t)', G.x + 100, G.y - 12, { font: 'mono', size: 16, color: c.coral });
        g.text('t', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 16, color: c.fg2, align: 'right' });
        if (o.label) g.tex('vlab', o.label, F.x + F.w, F.y - 22, { size: 26, color: c.fg2, anchor: 'e' });
      }
    };
  }
  const HO_SCENE = ehrenfestScene({ V: x => 0.5 * x * x, dV: x => x, x0: -3.5, tmax: 19, rate: 0.75, label: 'V = \\tfrac12 m\\omega^2x^2' });
  const AN_SCENE = ehrenfestScene({ V: x => 0.5 * x * x + 0.01 * x * x * x * x, dV: x => x + 0.04 * x * x * x, x0: -3.5, tmax: 22, rate: 0.8, label: 'V = \\tfrac12 m\\omega^2x^2 + \\lambda x^4' });
  // The same quartic well for a light and a heavy particle (V scaled with m, so the classical path is the same).
  const QV = x => 0.5 * x * x + 0.01 * x * x * x * x, QdV = x => x + 0.04 * x * x * x;
  function massRun(m) {
    const sim = new QM.num.TDSE({ n: 2048, xmin: -12, xmax: 12, dt: 0.004, absorb: 0, mass: m, V: x => m * QV(x) });
    sim.gaussian(-3.5, Math.sqrt(1 / (2 * m)), 0);
    const every = 10, xs = [], ts = [];
    for (let k = 0; k <= 5500; k++) { if (k) sim.step(1); if (k % every === 0) { ts.push(sim.t); xs.push(sim.expX()); } }
    return { ts: ts, xs: xs };
  }
  // the force picture: a packet under a straight-line force, then under a curved one
  const FB_X = 1.6, FB_S = 0.8, Flin = x => -1.64 * x, Fcub = x => -x - 0.25 * x * x * x;

  QM.lesson({
    id: 'q1l10',
    title: 'Ehrenfest’s theorem',
    hook: 'Averages obey a Newton-like law, exactly, and the small difference from Newton explains when the world looks classical.',
    objectives: [
      'Derive $\\dd\\expval{p}/\\dd t = \\expval{-\\partial V/\\partial x}$ step by step: product rule, the Schrödinger equation, and integration by parts.',
      'Explain why the averages obey Newton’s law exactly when the force is linear in $x$, and why they do not in general.',
      'Estimate the difference between the average force and the force at the average with $\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2$.',
      'Use Ehrenfest’s theorem to predict $\\expval{x}(t)$ in linear and harmonic potentials, for any state.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.10', title: 'Ehrenfest’s theorem', sub: 'Averages obey a law that looks like Newton’s, exactly' },
        say: ['In the last lesson, the average position moved with the average momentum: m times its rate of change is the expectation value of p.', 'Classical mechanics adds a second law: momentum changes because of force. This lesson asks whether the average momentum obeys it too. The answer is yes, exactly, with one twist that matters.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Differentiate $\\expval{p}$: product rule and the Schrödinger equation', 'The potential part: the average force appears', 'The kinetic part: a total derivative that vanishes', 'Ehrenfest’s theorem, and when it is Newton’s law', 'Quantum averages and classical particles, side by side'] },
        say: ['Here is the plan.', 'We differentiate the average momentum, using the product rule and the Schrödinger equation.', 'The potential part turns into the average force.', 'The kinetic part turns out to be a total derivative, and it vanishes.', 'The result is Ehrenfest’s theorem. We ask when it is exactly Newton’s law.', 'And we watch quantum averages and classical particles move side by side.'],
        hold: 1
      },
      {
        section: 'How fast does the average momentum change?',
        show: {
          type: 'eq', title: 'Differentiating the average momentum', size: 'sm',
          lines: [
            { tex: '\\expval{p} = -i\\hbar\\int\\Psi^*\\,\\pdv{\\Psi}{x}\\,\\dd x', note: 'Lesson 1.9', at: 0 },
            { tex: '\\dv{\\expval{p}}{t} = -i\\hbar\\int\\Big(\\pdv{\\Psi^*}{t}\\,\\pdv{\\Psi}{x} + \\Psi^*\\,\\pdv{}{x}\\pdv{\\Psi}{t}\\Big)\\dd x', note: 'product rule; swap the order of $\\partial_t$ and $\\partial_x$', at: 1 },
            { tex: '\\pdv{\\Psi}{t} = -\\frac{i}{\\hbar}\\,\\hat H\\Psi, \\qquad \\pdv{\\Psi^*}{t} = \\frac{i}{\\hbar}\\,\\hat H\\Psi^*', note: 'the equation and its conjugate; $V$ real', at: 2 },
            { tex: '\\dv{\\expval{p}}{t} = \\int\\Big[\\big(\\hat H\\Psi^*\\big)\\,\\Psi\' - \\Psi^*\\,\\big(\\hat H\\Psi\\big)\'\\Big]\\dd x', note: 'because $-i\\hbar\\cdot\\frac{i}{\\hbar} = 1$; primes are $x$ derivatives', at: 3, box: true }
          ]
        },
        say: ['Start from the average momentum: minus i h bar, times the integral of Psi star times the slope of Psi.', 'Differentiate in time, under the integral, with the product rule. One term has the time derivative of Psi star. The other has the time derivative of the slope of Psi, which equals the slope of the time derivative.', 'The Schrödinger equation gives the time derivative of Psi: minus i over h bar, times H hat Psi. Its conjugate gives plus i over h bar, times H hat Psi star, since V is real.', 'Substitute both. Minus i h bar times i over h bar is one. What remains is H hat Psi star times the slope of Psi, minus Psi star times the slope of H hat Psi. A prime means a derivative in x.'],
        hold: 1
      },
      {
        section: 'The two parts',
        show: {
          type: 'eq', title: 'The potential part: the average force', size: 'sm',
          lines: [
            { tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\pdv{^2}{x^2} + V(x)', note: 'split the Hamiltonian in two', at: 0 },
            { tex: '\\int\\Big[V\\Psi^*\\,\\Psi\' - \\Psi^*\\big(V\\Psi\\big)\'\\Big]\\dd x', note: 'the potential part', at: 1 },
            { tex: '\\big(V\\Psi\\big)\' = V\'\\,\\Psi + V\\,\\Psi\'', note: 'product rule', at: 2 },
            { tex: '\\int\\Big[V\\Psi^*\\Psi\' - V\'\\Psi^*\\Psi - V\\Psi^*\\Psi\'\\Big]\\dd x = -\\int V\'\\,|\\Psi|^2\\,\\dd x', note: 'the first and last terms cancel', at: 3, box: true }
          ]
        },
        say: ['Now split the Hamiltonian into its two parts, kinetic and potential, and take them one at a time.', 'The potential part is V Psi star times the slope of Psi, minus Psi star times the slope of V Psi.', 'By the product rule, the slope of V Psi is V prime times Psi, plus V times the slope of Psi.', 'Substitute. The first and last terms are identical with opposite signs, so they cancel. Only minus V prime times the density survives: minus the average slope of the potential.']
      },
      {
        show: {
          type: 'eq', title: 'The kinetic part: a total derivative', size: 'sm',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\int\\Big[\\Psi^{*\\prime\\prime}\\,\\Psi\' - \\Psi^*\\,\\Psi\'\'\'\\Big]\\dd x', note: 'the kinetic part', at: 0 },
            { tex: '\\dv{}{x}\\Big(\\Psi^{*\\prime}\\Psi\' - \\Psi^*\\Psi\'\'\\Big) = \\Psi^{*\\prime\\prime}\\Psi\' + \\Psi^{*\\prime}\\Psi\'\' - \\Psi^{*\\prime}\\Psi\'\' - \\Psi^*\\Psi\'\'\'', note: 'product rule on each product', at: 1 },
            { tex: '= \\Psi^{*\\prime\\prime}\\,\\Psi\' - \\Psi^*\\,\\Psi\'\'\'', note: 'the middle terms cancel', at: 2 },
            { tex: '-\\frac{\\hbar^2}{2m}\\Big[\\Psi^{*\\prime}\\Psi\' - \\Psi^*\\Psi\'\'\\Big]_{-\\infty}^{\\infty} = 0', note: '$\\Psi$ and its slopes vanish far away', at: 3, box: true }
          ]
        },
        say: ['The kinetic part has third derivatives in it, which looks worse. It is better than it looks.', 'Guess that it is a total derivative, and check. Differentiate Psi star prime times Psi prime, minus Psi star times Psi double prime, with the product rule on each product.', 'The two middle terms are equal and opposite, and they cancel. What is left is exactly the integrand we had.', 'So the kinetic part is a difference of end values, and the wave function and its slopes vanish far away. The kinetic part contributes nothing.']
      },
      {
        section: 'Ehrenfest’s theorem',
        show: {
          type: 'eq', title: 'Ehrenfest’s theorem',
          lines: [
            { tex: '\\dv{\\expval{p}}{t} = \\Big\\langle -\\pdv{V}{x}\\Big\\rangle', note: 'the average force', at: 1, box: true },
            { tex: 'm\\,\\dv{\\expval{x}}{t} = \\expval{p}', note: 'Lesson 1.9', at: 2 },
            { tex: 'm\\,\\dv{^2\\expval{x}}{t^2} = \\expval{F(x)}, \\qquad F = -\\pdv{V}{x}', note: 'combine the two', at: 3 }
          ]
        },
        say: ['Put the pieces together.', 'The average momentum changes at a rate equal to the average of minus the slope of the potential. Minus the slope of V is the force, so this is the average force. This is Ehrenfest’s theorem.', 'From the last lesson, m times the rate of change of the average position is the average momentum.', 'Combine them: m times the second derivative of the average position equals the average force. It looks like Newton’s second law for the averages, and it holds exactly, for every state and every real potential.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The twist: the average of the force',
          draw(g, s) {
            const c = g.c, mix = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 0.3) / 2) : 0;
            const Fx = x => (1 - mix) * Flin(x) + mix * Fcub(x);
            const F = g.frame(150, 170, 980, 420, [-0.6, 4.2], [-7, 1.5]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4] });
            const rho = x => gauss(x, FB_X, FB_S);
            g.fn(F, x => rho(x) * 5 - 7, { color: c.purple, width: 2.5, fill: true, fillAlpha: 0.25, base: -7 });
            g.text('the packet’s density', F.X(0.95), F.Y(-7 + 5 * rho(0.95)) - 14, { font: 'mono', size: 16, color: c.soft, align: 'right' });
            g.fn(F, Fx, { color: c.fg, width: 3 });
            g.text('force F(x)', F.X(0.2), F.Y(0) - 16, { font: 'mono', size: 17, color: c.fg2 });
            let num = 0, den = 0; for (let i = 0; i <= 600; i++) { const x = FB_X - 5 * FB_S + 10 * FB_S * i / 600, w = rho(x); num += w * Fx(x); den += w; }
            const avg = num / den, atx = Fx(FB_X);
            g.vline(F, FB_X, { color: c.fg3, width: 1.5 });
            g.dot(F.X(FB_X), F.Y(atx), { r: 9, color: c.coral });
            g.line(F.X(FB_X - 0.9), F.Y(avg), F.X(FB_X + 0.9), F.Y(avg), { color: c.gold, width: 3 });
            g.dot(F.X(FB_X), F.Y(avg), { r: 6, color: c.gold });
            g.text('F at the average position', F.X(FB_X) + 22, F.Y(atx) - 16, { font: 'mono', size: 18, color: c.coral });
            g.text('average of F over the packet', F.X(FB_X + 0.95) + 10, F.Y(avg) + 14, { font: 'mono', size: 18, color: c.gold });
            g.text(mix < 0.5 ? 'straight-line force' : 'curved force', F.x + F.w, F.y + 14, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
          }
        },
        say: ['Here is the twist. Newton’s law for a particle at the average position would need the force at the average position. Ehrenfest gives the average of the force over the whole packet.', 'For a force that is a straight line in x, like a spring, these are the same. The two markers coincide, and the average moves exactly like a classical particle.', 'For a curved force, they differ. The packet samples the force across its width, and because the curve bends, the average force misses the force at the center.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'When the averages follow Newton exactly',
          lines: [
            { tex: 'F(x) = a + bx \\quad\\Rightarrow\\quad \\expval{F} = a + b\\expval{x} = F(\\expval{x})', note: 'averaging is linear', at: 0 },
            { tex: 'V = 0, \\qquad V = mgx, \\qquad V = \\tfrac12 m\\omega^2x^2', note: 'free, uniform field, harmonic', at: 1 },
            { tex: 'V = \\lambda x^4: \\quad \\expval{F} = -4\\lambda\\expval{x^3} \\ne -4\\lambda\\expval{x}^3', note: 'quartic: not exact', at: 2 }
          ]
        },
        say: ['When exactly do the averages follow Newton? Whenever the force is linear in x, because the average of a straight line is the straight line at the average.', 'That covers the free particle, a uniform field such as gravity, and the harmonic oscillator: every potential that is at most quadratic.', 'For a quartic potential the force grows like x cubed, and the average of x cubed is not the cube of the average. There, the averages drift away from the classical path.']
      },
      {
        section: 'Side by side',
        show: Object.assign({ type: 'canvas', title: 'In a harmonic well, the average is exactly classical' }, HO_SCENE),
        say: ['Here is a packet in a harmonic well, with a classical particle in coral, started from the same average position and momentum. The purple line marks the quantum average.', 'They move together, swing after swing, and the traces below lie on top of each other. The force is linear, so Ehrenfest’s theorem is Newton’s law.'],
        ask: { q: 'Now add a small $x^4$ term to the well, so the force gets an $x^3$ part. Will $\\expval{x}$ keep following the classical particle?', choices: ['Yes, exactly, as in every potential', 'Yes, but only while the packet moves slowly', 'Not exactly: the average force is no longer the force at the average position', 'No, because Ehrenfest’s theorem fails for such potentials'], answer: 2, explain: 'Ehrenfest’s theorem holds in every potential. What fails is the step $\\expval{F(x)} = F(\\expval{x})$, which is exact only for a force linear in $x$. A spread-out packet samples the force over a range of positions, so its center drifts away from the classical path.' }
      },
      {
        show: Object.assign({ type: 'canvas', title: 'Add a quartic term, and the average drifts away' }, AN_SCENE),
        say: ['Now the same packet in the same well, with a small quartic term added, so the force has a part that grows like x cubed.', 'For a swing or two the two still move together. Then they part: the packet spreads over a region where the force is curved, and the quantum swing loses step with the classical one.', 'Ehrenfest’s theorem still holds exactly here. What fails is Newton’s law for the averages.']
      },
      {
        show: {
          type: 'eq', title: 'How large is the miss?', size: 'sm',
          lines: [
            { tex: 'F(x) = F(\\bar x) + F\'(\\bar x)\\,(x - \\bar x) + \\tfrac12F\'\'(\\bar x)\\,(x - \\bar x)^2 + \\cdots', note: 'Taylor series about $\\bar x = \\expval{x}$', at: 0 },
            { tex: '\\expval{x - \\bar x} = 0, \\qquad \\expval{(x - \\bar x)^2} = \\sigma_x^2', note: 'the mean and the spread', at: 1 },
            { tex: '\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2', note: 'the correction grows with the spread', at: 2, box: true }
          ]
        },
        say: ['How large is the miss? Expand the force in a Taylor series about the average position, which we call x bar.', 'Average term by term. The linear term averages to zero, by the definition of the mean, and the quadratic term averages to the variance, sigma x squared.', 'So the average force is the force at the average, plus one half the second derivative of the force, times sigma x squared. A narrow packet, or a gently curved force, makes the miss small.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'A heavier particle stays classical longer',
          setup(g) {
            g.state.L = massRun(1); g.state.H = massRun(40);
            const xc = [], h = 0.0005; let x = -3.5, p = 0;
            g.state.L.ts.forEach((t, k) => { xc.push(x); if (k < g.state.L.ts.length - 1) { const dt = g.state.L.ts[k + 1] - t, n = Math.round(dt / h); for (let i = 0; i < n; i++) { p -= 0.5 * h * QdV(x); x += h * p; p -= 0.5 * h * QdV(x); } } });
            g.state.xc = xc;
          },
          draw(g, s) {
            const c = g.c, st = g.state, T = 22, t = Math.min(T, 0.85 * s.T), n = Math.max(2, Math.min(st.xc.length, Math.round(t / (st.L.ts[1] - st.L.ts[0])) + 1)), aH = g.alpha(s, 1);
            const G = g.frame(110, 200, 1060, 360, [0, T], [-4.3, 4.3]);
            g.grid(G, { yticks: [0], ylabels: false, xticks: false });
            g.path(G, st.L.ts.slice(0, n), st.xc.slice(0, n), { color: c.coral, width: 8, alpha: 0.85 });
            g.path(G, st.L.ts.slice(0, n), st.L.xs.slice(0, n), { color: c.purple, width: 2.5 });
            if (aH > 0) g.path(G, st.H.ts.slice(0, n), st.H.xs.slice(0, n), { color: c.teal, width: 2.5, alpha: aH });
            g.text('classical x(t)', G.x, G.y - 40, { font: 'mono', size: 17, color: c.coral });
            g.text('⟨x⟩, mass m', G.x + 190, G.y - 40, { font: 'mono', size: 17, color: c.soft });
            g.text('⟨x⟩, mass 40 m', G.x + 360, G.y - 40, { font: 'mono', size: 17, color: c.teal, alpha: aH });
            g.text('t', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 16, color: c.fg2, align: 'right' });
            g.md('cap', 'Same well, same classical path: the potential is scaled with the mass.', 640, 630, { size: 22, color: c.fg2, alpha: aH });
          }
        },
        say: ['Here is the miss over a long run, in the quartic well. The thick coral curve is the classical path, and the purple curve is the quantum average for our particle.', 'The teal curve is the same experiment with a particle forty times heavier, in a well scaled so that the classical path is identical. Its packet stays much narrower, and its average follows the classical path far longer.', 'That is why baseballs obey Newton. Their packets can stay narrow compared with the distance over which any force changes, so the correction is utterly negligible.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\dd\\expval{p}/\\dd t = \\expval{-\\partial V/\\partial x}$: the potential part gives the average force, and the kinetic part is a total derivative.',
            'With $m\\,\\dd\\expval{x}/\\dd t = \\expval{p}$, the averages obey $m\\,\\dd^2\\expval{x}/\\dd t^2 = \\expval{F}$, exactly.',
            'For forces linear in $x$ (free, uniform, harmonic), $\\expval{F} = F(\\expval{x})$: the averages follow Newton exactly.',
            'Otherwise $\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2$: narrow packets behave classically.'
          ]
        },
        say: ['To recap.', 'The average momentum changes at the rate of the average force. The potential part of the calculation gives that force, and the kinetic part is a total derivative that vanishes.', 'Together with the last lesson, m times the acceleration of the average position equals the average force, exactly.', 'When the force is linear in x, the average force is the force at the average, and the averages follow Newton exactly.', 'Otherwise the miss grows with the spread of the packet, which is why narrow packets, and heavy objects, behave classically. Next: how narrow a packet can be.']
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'Quantum averages and a classical particle',
        config: { preset: 'harmonic', presets: ['harmonic', 'anharmonic', 'doublewell'], classical: true },
        intro: 'Units $\\hbar = m = 1$; the harmonic well has $\\omega = 1$. The coral dot is a classical particle started from the same $\\expval{x}$ and $\\expval{p}$ as the packet and moved by Newton’s law. The gold vertical line marks $\\expval{x}$.',
        tasks: [
          'With **Harmonic** selected, watch the coral dot and the gold line for several swings. Predict whether they ever separate, then check. Does $\\sigma_x$ stay fixed?',
          'Set the packet width $\\sigma$ to 0.35, then to 1.4, resetting each time. Predict whether $\\expval{x}$ still follows the coral dot. Watch $\\sigma_x$: what changes, and what does not?',
          'Choose **Quartic**. Predict how long the agreement lasts compared with the harmonic well. Watch $\\expval{x}$ during the first few swings and again later, near a turning point of the coral dot.',
          'Still in **Quartic**, make the packet narrower ($\\sigma = 0.4$) and then wider ($\\sigma = 1.2$). Use $\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2$ to predict which one stays classical longer, then check.',
          'Choose **Double well**. The classical particle starts at rest at the bottom of the left well and stays there. Predict what $\\expval{x}$ does over the next half minute, then watch. Unit 2 explains it: tunneling.'
        ]
      }
    ],
    examples: [
      {
        title: 'Pushing a trapped ion',
        prompt: 'A calcium ion (mass $m = 40$ u, charge $e$) sits at rest in a harmonic trap with $\\omega = 2\\pi\\times1.0$ MHz, centered at $x = 0$. At $t = 0$ a uniform electric field $E = 1.0$ V/m is switched on along $x$. Find $\\expval{x}(t)$ exactly, whatever the shape of the ion’s wave function, and compare the size of the motion with the width $\\sigma_x = 11$ nm of the ion’s ground state. Use $1\\ \\text{u} = 1.661\\times10^{-27}$ kg and $e = 1.602\\times10^{-19}$ C.',
        steps: [
          '**The force is linear.** $V = \\tfrac12m\\omega^2x^2 - eEx$, so $F = -m\\omega^2x + eE$, a straight line in $x$.',
          '**Ehrenfest is exact.** $\\expval{F} = -m\\omega^2\\expval{x} + eE$, so $m\\,\\dd^2\\expval{x}/\\dd t^2 = -m\\omega^2\\expval{x} + eE$ for every state.',
          '**Shift the origin.** With $x_{\\text{eq}} = eE/(m\\omega^2)$ and $u = \\expval{x} - x_{\\text{eq}}$, the equation becomes $\\ddot u = -\\omega^2u$.',
          '**Use the start.** $\\expval{x}(0) = 0$ and $\\expval{p}(0) = 0$, so $u = -x_{\\text{eq}}\\cos\\omega t$ and $\\expval{x}(t) = x_{\\text{eq}}\\,(1 - \\cos\\omega t)$.',
          '**Numbers.** $x_{\\text{eq}} = \\dfrac{(1.602\\times10^{-19})(1.0)}{(40 \\times 1.661\\times10^{-27})(2\\pi\\times10^6)^2}\\ \\text{m} = 6.1\\times10^{-8}$ m $= 61$ nm.',
          '**Compare.** The center swings between 0 and $2x_{\\text{eq}} = 122$ nm, about eleven times the width of the ground state, once every microsecond.',
          '**Interpretation.** The field shifts the center of the trap, and the ion’s average sloshes about the new center exactly as a classical ion would, with no approximation. Ion-trap experiments move ions between zones by shifting the trap center in this way, but gradually, so that the ion is not left sloshing.'
        ],
        takeaway: 'When the force is linear in $x$, Ehrenfest’s theorem closes into Newton’s equation for $\\expval{x}$: solve it once, classically, and the answer holds for every quantum state.'
      },
      {
        title: 'Why a bond is longer than its classical length',
        prompt: 'Near its minimum at $r_e = 0.741$ Å, the potential of the hydrogen molecule is $V \\approx \\tfrac12ku^2 - \\kappa u^3$ in the stretch $u = r - r_e$, with $k = 35.9\\ \\text{eV/Å}^2$ and $\\kappa = 38.9\\ \\text{eV/Å}^3$, both found from its measured spectrum (the bond softens when stretched). In the ground state, which has a definite energy, the spread of the stretch is $\\sigma_u = 0.087$ Å. Use Ehrenfest’s theorem to estimate the average stretch $\\expval{u}$.',
        steps: [
          '**A stationary state.** In a state of definite energy every average is constant (Unit 2), so $\\dd\\expval{p}/\\dd t = 0$, and Ehrenfest says $\\expval{F} = 0$.',
          '**The force.** $F = -\\dd V/\\dd u = -ku + 3\\kappa u^2$: a straight line plus a curved part.',
          '**Average it.** $\\expval{F} = -k\\expval{u} + 3\\kappa\\expval{u^2} = 0$, so $\\expval{u} = 3\\kappa\\expval{u^2}/k$.',
          '**Use the spread.** $\\expval{u^2} = \\sigma_u^2 + \\expval{u}^2 \\approx \\sigma_u^2$, since $\\expval{u}$ turns out much smaller than $\\sigma_u$.',
          '**Numbers.** $\\expval{u} \\approx \\dfrac{3(38.9)(0.087)^2}{35.9}\\ \\text{Å} = 0.025$ Å, about 3 percent of $r_e$. Check: $0.025^2$ is less than a tenth of $0.087^2$, so dropping it was fair.',
          '**Compare.** A classical molecule at rest sits at $r_e$, where the force vanishes. The quantum molecule cannot sit still: its spread samples the softer outer side of the potential, and the balance point moves out.',
          '**Interpretation.** A heavier isotope has a smaller spread, so its average bond is shorter: for $\\text{D}_2$ the estimate gives 0.017 Å. Isotope effects on bond lengths come straight from Ehrenfest’s theorem and a curved force.'
        ],
        takeaway: 'In a stationary state Ehrenfest’s theorem says the average force is zero. With a curved force, that pins the average position away from the classical equilibrium, by an amount set by the spread.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Exactly classical', prompt: 'In which of these potentials does $\\expval{x}(t)$ follow a classical trajectory exactly, for every initial state? Select all that apply.', choices: ['$V = 0$', '$V = -qEx$, a uniform electric field', '$V = \\tfrac12kx^2 + mgx$', '$V = \\lambda x^4$', '$V = V_0\\,e^{-x^2/a^2}$', '$V = \\alpha|x|$'], answer: [0, 1, 2], hints: ['Exactness needs $\\expval{F(x)} = F(\\expval{x})$ for every state, which holds when $F$ is linear in $x$.'], solution: 'The first three have forces $0$, $qE$, and $-kx - mg$: straight lines in $x$, so $\\expval{F} = F(\\expval{x})$ and Ehrenfest’s theorem is Newton’s law for the averages. The quartic and the Gaussian bump have curved forces. The V-shaped well $\\alpha|x|$ has a force that jumps from $+\\alpha$ to $-\\alpha$ at the origin, not a straight line, so a packet straddling the origin feels an average force different from the force at its center.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Rate of change of momentum', prompt: 'An electron is in a region with a uniform electric field of strength $2.0$ kV/m. Whatever its state, $\\expval{p}$ changes at a constant rate. Find the size of that rate, in newtons. Use $e = 1.602\\times10^{-19}$ C.', answer: 3.2e-16, units: 'N', hints: ['The force $-\\partial V/\\partial x$ is the same at every point: $eE$ in size.'], solution: 'The force is $eE$ at every $x$, so $\\expval{-\\partial V/\\partial x} = eE$ in every state, and $|\\dd\\expval{p}/\\dd t| = eE = (1.602\\times10^{-19})(2.0\\times10^3)\\ \\text{N} = 3.2\\times10^{-16}$ N, exactly as for a classical electron.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A kick in a trap', prompt: 'An atom in a harmonic trap with $\\omega = 2\\pi\\times50$ kHz has, at $t = 0$, $\\expval{x} = 0$ and $\\expval{p}/m = 2.0$ m/s, though its wave function is not a Gaussian. Find $\\expval{x}$ at $t = 2.0\\ \\mu$s, in micrometers.', answer: 3.74, tol: 0.01, units: 'μm', hints: ['The force is linear, so $\\dd^2\\expval{x}/\\dd t^2 = -\\omega^2\\expval{x}$ exactly.', 'With these starting values, $\\expval{x} = (v_0/\\omega)\\sin\\omega t$.'], solution: 'Ehrenfest gives $\\dd^2\\expval{x}/\\dd t^2 = -\\omega^2\\expval{x}$, with $\\expval{x}(0) = 0$ and $\\dd\\expval{x}/\\dd t = 2.0$ m/s at $t = 0$. So $\\expval{x} = (v_0/\\omega)\\sin\\omega t$. With $\\omega = 3.14\\times10^5\\ \\text{s}^{-1}$, $v_0/\\omega = 6.37\\ \\mu$m and $\\omega t = 0.628$ rad, so $\\expval{x} = 6.37 \\times 0.588 = 3.74\\ \\mu$m. The shape of the packet never enters.' },
      { id: 'p4', level: 2, type: 'expr', tag: 'A lopsided trap', prompt: 'In the potential $V = \\kappa x^3$ (one side of a lopsided trap), a packet has average position $\\bar x$ and spread $\\sigma$. Find $\\expval{F} - F(\\bar x)$ exactly, for any shape of packet. Enter it in terms of `kappa` and `sigma`.', answer: '-3*kappa*sigma^2', vars: { kappa: [0.1, 2], sigma: [0.1, 2] }, placeholder: '...', hints: ['$F = -3\\kappa x^2$.', 'Use $\\expval{x^2} = \\sigma^2 + \\bar x^2$, which holds for every distribution.'], solution: 'With $F = -3\\kappa x^2$: $\\expval{F} = -3\\kappa\\expval{x^2} = -3\\kappa(\\sigma^2 + \\bar x^2)$ and $F(\\bar x) = -3\\kappa\\bar x^2$, so $\\expval{F} - F(\\bar x) = -3\\kappa\\sigma^2$ exactly. The extra push is the same wherever the packet is, and it grows with the spread. The Taylor formula gives the same, since $\\tfrac12F\'\' = -3\\kappa$ is constant here.' },
      { id: 'p5', level: 2, type: 'choice', tag: 'Stationary states', prompt: 'A particle is in a state of definite energy in a lopsided, smooth well, so all its averages are constant in time. What is $\\expval{\\dd V/\\dd x}$?', choices: ['Zero', 'The slope of $V$ at $\\expval{x}$', 'Positive, because the well is lopsided', 'It cannot be found without solving for the state'], answer: 0, why: ['Right. $\\expval{p}$ is constant, so Ehrenfest gives $\\expval{-\\partial V/\\partial x} = 0$.', 'That would be true only for a force linear in $x$.', 'The lopsidedness shifts where the particle sits, not the average force, which must balance.', 'Ehrenfest’s theorem settles it without solving anything.'], hints: ['If every average is constant, what is $\\dd\\expval{p}/\\dd t$?'], solution: 'Constant averages give $\\dd\\expval{p}/\\dd t = 0$, so Ehrenfest’s theorem says $\\expval{\\partial V/\\partial x} = 0$: the average force vanishes. In a lopsided well this does not put $\\expval{x}$ at the minimum, as the second worked example shows.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A stronger pull', prompt: 'A packet with a symmetric density, center $\\bar x = 2.0$ nm, and spread $\\sigma = 0.50$ nm sits in the potential $V = \\lambda x^4$. By what factor is the average force larger than the force at the center?', answer: 1.1875, tol: 0.005, hints: ['$F = -4\\lambda x^3$. Write $x = \\bar x + u$ and average $(\\bar x + u)^3$.', 'For a symmetric density, $\\expval{u} = \\expval{u^3} = 0$ and $\\expval{u^2} = \\sigma^2$.'], solution: '$\\expval{x^3} = \\bar x^3 + 3\\bar x^2\\expval{u} + 3\\bar x\\expval{u^2} + \\expval{u^3} = \\bar x^3 + 3\\bar x\\sigma^2$. So $\\dfrac{\\expval{F}}{F(\\bar x)} = 1 + \\dfrac{3\\sigma^2}{\\bar x^2} = 1 + \\dfrac{3(0.25)}{4.0} = 1.19$. The packet is pulled back almost 20 percent harder than a particle at its center, because the force grows faster than linearly on its outer side.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Isotopes', prompt: 'In the second worked example, the average stretch of the bond is $\\expval{u} \\approx 3\\kappa\\sigma_u^2/k$, with $\\sigma_u^2 = \\hbar/(2\\mu\\omega)$ and $\\omega = \\sqrt{k/\\mu}$, where $\\mu$ is the reduced mass. For $\\text{H}_2$, $\\mu = 0.504$ u and $\\expval{u} = 0.025$ Å. Estimate $\\expval{u}$ for HD, with $\\mu = 0.672$ u, in ångströms.', answer: 0.0217, tol: 0.03, units: 'Å', hints: ['$\\sigma_u^2 = \\hbar/(2\\sqrt{k\\mu})$, so it scales as $\\mu^{-1/2}$; $k$ and $\\kappa$ do not depend on the isotope.'], solution: 'The force constants come from the electrons, so they are the same for every isotope. Only $\\sigma_u^2 = \\hbar/(2\\sqrt{k\\mu})$ changes, as $\\mu^{-1/2}$. So $\\expval{u}_{\\text{HD}} = 0.025\\ \\text{Å} \\times\\sqrt{0.504/0.672} = 0.025 \\times 0.866 = 0.0217$ Å. The heavier molecule spreads less, samples less of the soft outer side, and has a slightly shorter average bond.' },
      { id: 'p8', level: 3, type: 'open', tag: 'The push of a wall', prompt: 'A particle is confined to $x > 0$ by a hard wall, so $\\Psi(0, t) = 0$, and moves in a smooth potential $V(x)$ there. (a) Redo the kinetic part of the derivation on $0 < x < \\infty$ and show that the boundary term at the wall does not vanish: $\\dfrac{\\dd\\expval{p}}{\\dd t} = \\dfrac{\\hbar^2}{2m}\\Big|\\pdv{\\Psi}{x}\\Big|^2_{x=0} - \\Big\\langle\\pdv{V}{x}\\Big\\rangle$. (b) Interpret the first term. (c) For a stationary state of a neutron above a mirror, with $V = mgx$, find $|\\partial\\psi/\\partial x|^2$ at the mirror.', hints: ['The kinetic part is $-\\frac{\\hbar^2}{2m}\\big[\\Psi^{*\\prime}\\Psi\' - \\Psi^*\\Psi\'\'\\big]_0^{\\infty}$. Only the end at $x = 0$ survives, and $\\Psi(0) = 0$ there.', 'For (c), a stationary state has $\\dd\\expval{p}/\\dd t = 0$.'], solution: '(a) The potential part is unchanged: $-\\expval{\\partial V/\\partial x}$, with the average over $x > 0$. The kinetic part is still a total derivative, $-\\frac{\\hbar^2}{2m}\\big[\\Psi^{*\\prime}\\Psi\' - \\Psi^*\\Psi\'\'\\big]_0^{\\infty}$. At infinity it vanishes as before. At $x = 0$, $\\Psi^* = 0$ kills the second product, so the bracket at the lower limit is $|\\Psi\'(0)|^2$, and subtracting the lower limit gives $+\\frac{\\hbar^2}{2m}|\\Psi\'(0)|^2$. (b) It is the average force of the wall on the particle, always pushing toward positive $x$, and largest when the wave function hits the wall steeply. (c) In a stationary state the two forces balance: $\\frac{\\hbar^2}{2m}|\\psi\'(0)|^2 = mg$, so $|\\psi\'(0)|^2 = 2m^2g/\\hbar^2$. Remarkably, this holds for every stationary state above the mirror, not just the ground state.' }
    ],
    keyIdeas: [
      'Differentiating $\\expval{p}$ with the product rule and the Schrödinger equation gives two parts: the potential part is the average force, and the kinetic part is a total derivative that vanishes.',
      'Ehrenfest’s theorem: $\\dd\\expval{p}/\\dd t = \\expval{-\\partial V/\\partial x}$, and with $m\\,\\dd\\expval{x}/\\dd t = \\expval{p}$, $m\\,\\dd^2\\expval{x}/\\dd t^2 = \\expval{F}$, exactly, for every state.',
      'The averages follow Newton exactly when $F$ is linear in $x$: free particles, uniform fields, and harmonic wells.',
      'Otherwise $\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2$. Narrow packets, and so heavy objects, behave classically.'
    ],
    equations: [
      { label: 'Ehrenfest’s theorem', tex: '\\dv{\\expval{p}}{t} = \\Big\\langle -\\pdv{V}{x}\\Big\\rangle' },
      { label: 'Average velocity', tex: 'm\\,\\dv{\\expval{x}}{t} = \\expval{p}' },
      { label: 'Newton for averages, when exact', tex: 'F = a + bx:\\quad m\\,\\dv{^2\\expval{x}}{t^2} = F(\\expval{x})' },
      { label: 'The size of the miss', tex: '\\expval{F} \\approx F(\\bar x) + \\tfrac12F\'\'(\\bar x)\\,\\sigma_x^2' }
    ],
    terms: [
      { term: 'Ehrenfest’s theorem', def: 'The exact statements $m\\,\\dd\\expval{x}/\\dd t = \\expval{p}$ and $\\dd\\expval{p}/\\dd t = \\expval{-\\partial V/\\partial x}$.' },
      { term: 'Average force', def: '$\\expval{F} = \\int F(x)\\,|\\Psi|^2\\,\\dd x$, the force averaged over the packet. In general it differs from the force at $\\expval{x}$.' },
      { term: 'Classical limit', def: 'The regime where a packet stays narrow compared with the distance over which the force changes, so $\\expval{x}$ follows Newton’s law.' }
    ],
    further: ['Lesson 3.12 derives Ehrenfest’s theorem again, in one line, from commutators. Lesson 2.11 meets the coherent states, packets that swing in a harmonic well without changing shape.']
  });
  // =====================================================================================
  // 1.11  Localizing a wave
  // =====================================================================================
  // four packet shapes with their wave-number distributions (all real, so the mean wave number is 0)
  const gsh = s => x => Math.exp(-x * x / (4 * s * s));
  const SHAPES = [
    { name: 'Gaussian', f: gsh(1), F: k => Math.exp(-2 * k * k) },
    { name: 'tent', f: x => Math.max(0, 1 - Math.abs(x) / Math.sqrt(10)), F: k => { const u = k * Math.sqrt(10) / 2; return Math.abs(u) < 1e-6 ? 1 : Math.pow(Math.sin(u) / u, 4); } },
    { name: 'cusp', f: x => Math.exp(-Math.abs(x) / Math.SQRT2), F: k => 1 / Math.pow(1 + 2 * k * k, 2) },
    { name: 'two lumps', f: x => gsh(0.5)(x - 2) + gsh(0.5)(x + 2), F: k => Math.pow(Math.cos(2 * k), 2) * Math.exp(-0.5 * k * k) }
  ];
  function widths(f) {
    const n = 60001, a = -30, b = 30, dx = (b - a) / (n - 1);
    let N = 0, X = 0, X2 = 0, D = 0;
    for (let i = 1; i < n - 1; i++) { const x = a + i * dx, v = f(x), d = (f(x + dx) - f(x - dx)) / (2 * dx); N += v * v; X += x * v * v; X2 += x * x * v * v; D += d * d; }
    const m = X / N;
    return { sx: Math.sqrt(X2 / N - m * m), sk: Math.sqrt(D / N) };
  }
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);

  QM.lesson({
    id: 'q1l11',
    title: 'Localizing a wave',
    hook: 'A narrow wave packet needs many wave numbers, and the Gaussian pays the smallest price.',
    objectives: [
      'Explain how adding plane waves with a spread of wave numbers produces beats, and then a single localized packet.',
      'Find the spacing $2\\pi/\\Delta k$ of the bumps made by two plane waves, and explain why a packet needs a continuous spread of $k$.',
      'Compute the wave-number spread of a Gaussian packet, $\\sigma_k = 1/2\\sigma_x$, and read widths off plots.',
      'State the bound $\\sigma_x\\sigma_k \\ge \\tfrac12$ and explain why other shapes do worse than a Gaussian.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.11', title: 'Localizing a wave', sub: 'Why a narrow packet needs many wave numbers' },
        say: ['A plane wave has a perfectly definite momentum, but it is spread evenly over all of space. A real particle, like an electron leaving a gun, is somewhere.', 'This lesson builds a localized particle out of plane waves, and finds the price. The narrower the packet, the wider the range of wave numbers it needs.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One plane wave: definite momentum, no position', 'Two waves: a row of bumps', 'Many waves: a single lump', 'The trade-off between width in $x$ and spread in $k$', 'Other shapes, and why the Gaussian is special'] },
        say: ['Here is the plan.', 'One plane wave first: a definite momentum, but no position at all.', 'Then two waves, which interfere into a row of bumps.', 'Then many waves, which leave a single lump.', 'We measure the trade-off between the width in x and the spread in k.', 'And we compare shapes, and see why the Gaussian is special.'],
        hold: 1
      },
      {
        section: 'From waves to a packet',
        show: {
          type: 'canvas', title: 'One plane wave is everywhere',
          draw(g, s) {
            const c = g.c, k = 2.2, w = 1.6 * s.T, a1 = g.alpha(s, 1);
            const F = g.frame(110, 180, 1060, 200, [-8, 8], [-1.25, 1.25]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            g.fn(F, x => Math.cos(k * x - w), { color: c.purple, width: 3, n: 800 });
            g.fn(F, x => Math.sin(k * x - w), { color: c.teal, width: 3, n: 800 });
            g.text('Re Ψ', F.x + 6, F.y - 12, { font: 'mono', size: 17, color: c.soft });
            g.text('Im Ψ', F.x + 80, F.y - 12, { font: 'mono', size: 17, color: c.teal });
            const G = g.frame(110, 450, 1060, 110, [-8, 8], [0, 1.3]);
            g.hline(G, 0, { color: c.axis, alpha: a1 });
            phaseFill(g, G, sampleC(x => [Math.cos(k * x - w), Math.sin(k * x - w)], -8, 8, 600), a1);
            g.text('|Ψ|², colored by phase: the same at every x', G.x + 6, G.y - 12, { font: 'mono', size: 17, color: c.fg2, alpha: a1 });
            g.arrow(G.x - 10, G.Y(0.5), G.x - 54, G.Y(0.5), { color: c.fg2, width: 2.5, alpha: a1 });
            g.arrow(G.x + G.w + 10, G.Y(0.5), G.x + G.w + 54, G.Y(0.5), { color: c.fg2, width: 2.5, alpha: a1 });
            g.md('nn', 'Infinite area under $|\\Psi|^2$: it cannot be normalized.', 640, 620, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Start with a single plane wave, A e to the i, k x minus omega t. Its real and imaginary parts, a cosine and a sine, slide along together.', 'Its density is the squared size of A, the same everywhere. By Lesson 1.9 it has a definite momentum, h bar k, but its position is completely undetermined.', 'It also cannot be normalized, as Lesson 1.5 showed. To describe a particle that is somewhere, we need more than one wave.']
      },
      {
        show: {
          type: 'eq', title: 'Two plane waves',
          lines: [
            { tex: '\\Psi = e^{ik_1x} + e^{ik_2x}', at: 0 },
            { tex: '|Ae^{i\\phi_1} + Be^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos(\\phi_2 - \\phi_1)', note: 'Lesson M1.4', at: 1 },
            { tex: '|\\Psi|^2 = 1 + 1 + 2\\cos\\big((k_2 - k_1)\\,x\\big)', note: '$A = B = 1$ and $\\phi_j = k_jx$', at: 2 },
            { tex: '\\text{peaks every } \\frac{2\\pi}{\\Delta k}, \\qquad \\Delta k = k_2 - k_1', note: 'where the cosine returns to 1', at: 3, box: true }
          ]
        },
        say: ['Add a second plane wave, with a slightly different wave number, k two.', 'Recall from Lesson M1.4 the squared size of a sum of two arrows: A squared plus B squared, plus two A B times the cosine of the difference of their angles.', 'Here both sizes are one, and the angles are k one x and k two x. So the density is two, plus two cosine of k two minus k one, times x.', 'The density now has bumps. They peak wherever the cosine returns to one, which happens every two pi over delta k, where delta k is the difference of the two wave numbers.']
      },
      {
        show: {
          type: 'canvas', title: 'Two waves make a row of bumps',
          draw(g, s) {
            const c = g.c, km = 6, dk = 1.2 - 0.6 * (s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 0.3) / 2.2) : 0);
            const k1 = km - dk / 2, k2 = km + dk / 2, a1 = g.alpha(s, 1);
            const F = g.frame(110, 170, 1060, 150, [-11, 11], [-2.3, 2.3]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            g.fn(F, x => Math.cos(k1 * x), { color: c.fg3, width: 1.2, n: 1600 });
            g.fn(F, x => Math.cos(k2 * x), { color: c.fg3, width: 1.2, n: 1600 });
            g.fn(F, x => Math.cos(k1 * x) + Math.cos(k2 * x), { color: c.purple, width: 2.5, n: 1600 });
            g.text('two waves (gray) and their sum (purple), real parts', F.x + 6, F.y - 12, { font: 'mono', size: 17, color: c.fg2 });
            const G = g.frame(110, 400, 1060, 170, [-11, 11], [0, 4.6]);
            g.grid(G, { yticks: [0], ylabels: false, xticks: false });
            if (a1 > 0) {
              phaseFill(g, G, sampleC(x => [Math.cos(k1 * x) + Math.cos(k2 * x), Math.sin(k1 * x) + Math.sin(k2 * x)], -11, 11, 1200), a1);
              const L = 2 * PI / dk, y = G.y + 14;
              g.arrow(G.X(0) + 6, y, G.X(L) - 4, y, { color: c.gold, width: 2.5, head: 10, alpha: a1 });
              g.arrow(G.X(L) - 6, y, G.X(0) + 4, y, { color: c.gold, width: 2.5, head: 10, alpha: a1 });
              g.tex('sp', '2\\pi/\\Delta k', G.X(L / 2), y - 6, { size: 24, anchor: 's', color: c.gold, alpha: a1 });
              g.text('|Ψ|²', G.x + 6, G.y - 14, { font: 'mono', size: 17, color: c.fg2, alpha: a1 });
            }
            chips(g, [['Δk', dk.toFixed(2)], ['BUMP SPACING 2π/Δk', (2 * PI / dk).toFixed(1)]], 1170, 610, g.alpha(s, 2));
          }
        },
        say: ['Here are the two waves, drawn thin, and their sum in purple. Where their crests line up, the sum is large. Half a beat later, they cancel.', 'The density, below, is a row of bumps, repeating every two pi over delta k.', 'Now bring the two wave numbers closer together. The bumps grow wider. To make narrow bumps, the wave numbers must be far apart.']
      },
      {
        show: {
          type: 'canvas', title: 'More waves leave a single lump',
          draw(g, s) {
            const c = g.c, k0 = 3, sk = 0.5;
            const steps = [2, 3, 5, 9, 17, 33], M = steps[Math.min(steps.length - 1, Math.floor(Math.max(0, since(s, 1)) / 2.2))];
            const F2 = g.frame(110, 200, 1060, 330, [-12, 12], [-1.15, 1.15]);
            g.hline(F2, 0, { color: c.axis });
            const ks = [], as = [];
            for (let j = 0; j < M; j++) { const k = k0 - 2.5 * sk + 5 * sk * j / (M - 1); ks.push(k); as.push(Math.exp(-(k - k0) * (k - k0) / (4 * sk * sk))); }
            const n = 900, xs = new Float64Array(n), re = new Float64Array(n), env = new Float64Array(n);
            let mx = 0;
            for (let i = 0; i < n; i++) {
              const x = -12 + 24 * i / (n - 1); let r = 0, m = 0;
              for (let j = 0; j < M; j++) { r += as[j] * Math.cos(ks[j] * x); m += as[j] * Math.sin(ks[j] * x); }
              xs[i] = x; re[i] = r; env[i] = Math.hypot(r, m); mx = Math.max(mx, env[i]);
            }
            for (let i = 0; i < n; i++) { re[i] /= mx; env[i] /= mx; }
            g.path(F2, xs, env, { color: c.gold, width: 2 });
            g.path(F2, xs, re, { color: c.purple, width: 2.5 });
            g.text(M + ' plane waves added', F2.x + F2.w, F2.y - 14, { font: 'mono', size: 19, color: c.purple, align: 'right' });
            g.text('Re ψ', F2.x, F2.y - 14, { font: 'mono', size: 17, color: c.soft });
            g.text('envelope |ψ|', F2.x + 80, F2.y - 14, { font: 'mono', size: 17, color: c.gold });
            g.md('cap', 'Wave numbers spread over $k_0 \\pm 2.5\\,\\sigma_k$, weighted by a Gaussian.', 640, 600, { size: 22, color: c.fg2 });
          }
        },
        say: ['Two waves give a whole row of bumps. To get a single lump, add more waves, with wave numbers filling the range between, and weights largest in the middle.', 'As the number of waves grows, neighboring wave numbers move closer, so the repeats move farther apart. Between them, the waves cancel more and more completely.', 'With a continuous spread of wave numbers, the repeats move off to infinity. One lump remains: a wave packet, localized in position, with a spread of momenta.']
      },
      {
        show: {
          type: 'eq', title: 'From a sum to an integral', size: 'sm',
          lines: [
            { tex: '\\Psi(x) = \\sum_j c_j\\,e^{ik_jx}', note: 'a sum of plane waves', at: 0 },
            { tex: '\\Psi(x) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty}\\phi(k)\\,e^{ikx}\\,\\dd k', note: 'a continuous spread of wave numbers', at: 1, box: true },
            { tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty}\\Psi(x)\\,e^{-ikx}\\,\\dd x', note: 'Lesson M5.3: the Fourier transform', at: 2 },
            { tex: '\\int|\\Psi(x)|^2\\,\\dd x = \\int|\\phi(k)|^2\\,\\dd k', note: 'Plancherel’s theorem', at: 3 }
          ]
        },
        say: ['In symbols: a few waves make a sum, with an amplitude c for each wave number.', 'A continuous spread replaces the sum by an integral. The amplitude for each wave number becomes a function, phi of k.', 'You met this pair in Lesson M5.3. Phi of k is the Fourier transform of Psi, and Psi is the inverse transform of phi.', 'And Plancherel’s theorem says the two have the same total squared size. If Psi is normalized, so is phi, and the squared size of phi tells how much of each wave number the packet contains.']
      },
      {
        section: 'The trade-off',
        show: {
          type: 'canvas', title: 'The trade-off',
          draw(g, s) {
            const c = g.c, k0 = 4;
            const sk = 0.3 + 0.9 * (0.5 - 0.5 * Math.cos(0.7 * s.T)), sx = 1 / (2 * sk);
            const K = g.frame(110, 190, 1060, 150, [k0 - 4, k0 + 4], [0, 1.12]);
            g.grid(K, { yticks: [0], ylabels: false, xticks: [0, 2, 4, 6, 8] });
            g.fn(K, k => Math.exp(-(k - k0) * (k - k0) / (2 * sk * sk)), { color: c.sky, width: 3, fill: true, fillAlpha: 0.25 });
            const yb = K.Y(Math.exp(-0.5));
            g.line(K.X(k0 - sk), yb, K.X(k0 + sk), yb, { color: c.sky, width: 2.5 });
            g.text('wave numbers  |φ(k)|²', K.x, K.y - 14, { font: 'mono', size: 17, color: c.sky });
            g.text('k', K.x + K.w, K.Y(0) + 34, { font: 'mono', size: 17, color: c.fg2, align: 'right' });
            const X = g.frame(110, 420, 1060, 180, [-6, 6], [0, 1.12]);
            g.grid(X, { yticks: [0], ylabels: false, xticks: [-6, -4, -2, 0, 2, 4, 6] });
            phaseFill(g, X, sampleC(x => { const e = Math.exp(-x * x / (4 * sx * sx)); return [e * Math.cos(k0 * x), e * Math.sin(k0 * x)]; }, -6, 6, 700), 1);
            const yb2 = X.Y(Math.exp(-0.5));
            g.line(X.X(-sx), yb2, X.X(sx), yb2, { color: c.fg, width: 2.5 });
            g.text('position  |ψ(x)|²', X.x, X.y - 14, { font: 'mono', size: 17, color: c.fg2 });
            g.text('x', X.x + X.w, X.Y(0) + 34, { font: 'mono', size: 17, color: c.fg2, align: 'right' });
            chips(g, [['σk', sk.toFixed(2), c.sky], ['σx', sx.toFixed(2)], ['σx · σk', (sx * sk).toFixed(3), c.gold]], 1170, 116, g.alpha(s, 2));
            g.text('heights rescaled to the same peak', X.x + X.w, X.y - 14, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
          }
        },
        say: ['Here is the trade-off, for a Gaussian spread of wave numbers on top and the packet it builds below. The bars mark plus and minus one standard deviation.', 'Squeeze the spread in k, and the packet grows wider. Widen the spread in k, and the packet narrows.', 'The readouts track sigma k, sigma x, and their product. Through all of this, the product stays fixed at exactly one half.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The Gaussian, computed', size: 'sm',
          lines: [
            { tex: '\\Psi(x) = A\\,e^{-x^2/4\\sigma_x^2}\\,e^{ik_0x}', note: 'a Gaussian packet; $|\\Psi|^2$ has width $\\sigma_x$', at: 0 },
            { tex: '\\phi(k) = \\frac{A}{\\sqrt{2\\pi}}\\int e^{-x^2/4\\sigma_x^2 + iqx}\\,\\dd x, \\qquad q = k_0 - k', at: 1 },
            { tex: '-\\frac{x^2}{4\\sigma_x^2} + iqx = -\\frac{(x - 2i\\sigma_x^2q)^2}{4\\sigma_x^2} - \\sigma_x^2q^2', note: 'complete the square; expand to check', at: 2 },
            { tex: '\\phi(k) = C\\,e^{-\\sigma_x^2(k - k_0)^2}', note: 'what is left of the integral is a constant', at: 3 },
            { tex: '|\\phi|^2 \\propto e^{-2\\sigma_x^2(k - k_0)^2} = e^{-(k - k_0)^2/2\\sigma_k^2} \\quad\\Rightarrow\\quad \\sigma_k = \\frac{1}{2\\sigma_x}, \\quad \\sigma_x\\sigma_k = \\frac12', at: 4, box: true }
          ]
        },
        say: ['Here is the calculation behind that one half, as in Lesson M5.3. Take a Gaussian packet whose density has width sigma x, carrying wave number k zero.', 'Its transform is an integral of a Gaussian times e to the i q x, where q is k zero minus k.', 'Complete the square in the exponent. You can check the identity by expanding the square on the right.', 'The squared term is still a Gaussian in x. Its integral is a constant, the same for every k, so phi of k is a constant times e to the minus sigma x squared, k minus k zero, squared.', 'Square it: a Gaussian in k, whose width is one over two sigma x. So sigma x times sigma k is exactly one half, whatever the width.'],
        hold: 1.2,
        ask: { q: 'A Gaussian packet has $\\sigma_x = 2.0$ nm. You double its spread of wave numbers, $\\sigma_k$. What is the new $\\sigma_x$?', choices: ['4.0 nm', '2.0 nm', '1.0 nm', '0.5 nm'], answer: 2, explain: 'For a Gaussian, $\\sigma_x = 1/2\\sigma_k$. Doubling $\\sigma_k$ halves $\\sigma_x$, from 2.0 nm to 1.0 nm. The product stays at one half.' }
      },
      {
        show: {
          type: 'canvas', title: 'Reading a width off a plot',
          draw(g, s) {
            const c = g.c, a1 = g.alpha(s, 1);
            const F = g.frame(150, 180, 980, 380, [-4, 4], [0, 1.15]);
            g.grid(F, { yticks: [0, 0.5, 0.61, 1], xticks: [-3, -2, -1, 0, 1, 2, 3], fmtX: v => (v === 0 ? '0' : (v < 0 ? '−' : '') + (Math.abs(v) === 1 ? '' : Math.abs(v)) + 'σ'), fmtY: v => (v === 0.61 ? '0.61' : String(v)) });
            g.fn(F, x => Math.exp(-x * x / 2), { color: c.purple, width: 3, fill: true, fillAlpha: 0.2 });
            const y1 = Math.exp(-0.5);
            g.line(F.X(-1), F.Y(y1), F.X(1), F.Y(y1), { color: c.gold, width: 3 });
            g.dot(F.X(-1), F.Y(y1), { r: 7, color: c.gold }); g.dot(F.X(1), F.Y(y1), { r: 7, color: c.gold });
            g.text('at 61% of the peak: x = ±σ', F.X(1) + 18, F.Y(y1), { font: 'mono', size: 19, color: c.gold });
            if (a1 > 0) {
              const h = Math.sqrt(2 * Math.log(2));
              g.line(F.X(-h), F.Y(0.5), F.X(h), F.Y(0.5), { color: c.teal, width: 3, alpha: a1 });
              g.text('width at half peak: 2.355 σ', F.X(h) + 18, F.Y(0.5), { font: 'mono', size: 19, color: c.teal, alpha: a1 });
            }
          }
        },
        say: ['A practical skill: reading sigma off a plot of a Gaussian density. The curve falls to sixty one percent of its peak at exactly one sigma from the center, because e to the minus one half is zero point six one.', 'Plots often quote the full width at half the peak instead. For a Gaussian it is about two point three five five sigma.']
      },
      {
        section: 'Other shapes',
        show: {
          type: 'canvas', title: 'Other shapes do worse',
          setup(g) { g.state.w = SHAPES.map(sh => widths(sh.f)); },
          draw(g, s) {
            const c = g.c;
            g.text('|ψ(x)|²', 110, 150, { font: 'mono', size: 16, color: c.fg2 });
            g.text('|φ(k)|²', 640, 150, { font: 'mono', size: 16, color: c.sky });
            g.text('σx · σk', 1190, 150, { font: 'mono', size: 16, color: c.gold, align: 'right' });
            SHAPES.forEach((sh, i) => {
              const a = g.alpha(s, i === 0 ? 0 : i === 3 ? 2 : 1, 0.6), y0 = 170 + 118 * i;
              const FX = g.frame(110, y0, 470, 92, [-6.5, 6.5], [0, 1.1]), FK = g.frame(640, y0, 380, 92, [-4, 4], [0, 1.1]);
              const mx = sh.f(0) > 0.5 ? sh.f(0) : Math.max(sh.f(2), 1e-9);
              g.hline(FX, 0, { color: c.axis, alpha: a }); g.hline(FK, 0, { color: c.axis, alpha: a });
              if (a > 0) {
                g.fn(FX, x => Math.pow(sh.f(x) / mx, 2), { color: c.purple, width: 2.5, fill: true, fillAlpha: 0.22, alpha: a, n: 500 });
                g.fn(FK, k => sh.F(k), { color: c.sky, width: 2.5, fill: true, fillAlpha: 0.22, alpha: a, n: 500 });
              }
              g.text(sh.name, FX.x + 4, FX.y + 6, { font: 'mono', size: 15, color: c.fg3, alpha: a });
              const p = g.state.w[i].sx * g.state.w[i].sk;
              g.text(p.toFixed(3), 1190, y0 + 52, { font: 'mono', size: 30, color: i === 0 ? c.gold : c.fg, align: 'right', alpha: a });
            });
          }
        },
        say: ['Is one half the best possible? Here are four packets, each with its spread of wave numbers on the right. The Gaussian gives one half.', 'A tent and a cusp both give more. Their corners need extra high wave numbers to build the sharp features.', 'Two separated lumps do much worse. They are spread out in position, yet no narrower in k than one lump alone; their wave numbers just pick up ripples.']
      },
      {
        show: {
          type: 'cards', title: 'The bound', cols: 3,
          cards: [
            { k: 'Every state', head: 'A floor under the product', tex: '\\sigma_x\\,\\sigma_k \\ge \\frac12', texSize: 30, body: 'For every wave function. Lesson 3.8 proves it in general.', at: 1, accent: true },
            { k: 'Gaussians only', head: 'Reaching the floor', body: 'Only Gaussian packets reach exactly one half, wherever they are centered and whatever their $k_0$.', at: 2 },
            { k: 'Next lesson', head: 'Bring in $p = \\hbar k$', body: 'Multiply by $\\hbar$, and this fact about waves becomes a statement about momentum.', at: 3 }
          ]
        },
        say: ['These pictures are instances of a theorem.', 'For every wave function, sigma x times sigma k is at least one half. Lesson 3.8 proves it in general.', 'Only Gaussians reach the bound exactly, wherever they are centered and whatever their central wave number.', 'And since momentum is h bar k, the next lesson turns this fact about waves into the uncertainty principle.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Two plane waves make bumps every $2\\pi/\\Delta k$; a continuous spread of $k$ leaves a single packet.',
            'A packet is a Fourier integral: $\\Psi(x) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k$, and $|\\phi(k)|^2$ is its spread of wave numbers.',
            'For a Gaussian, $\\sigma_k = 1/2\\sigma_x$: narrower in $x$ means wider in $k$.',
            'For every state $\\sigma_x\\sigma_k \\ge \\tfrac12$, with equality only for Gaussians.'
          ]
        },
        say: ['To recap.', 'Two plane waves make a row of bumps, spaced two pi over delta k apart. A continuous spread of wave numbers leaves a single packet.', 'The packet is a Fourier integral over wave numbers, and the squared size of phi of k says how much of each wave number it contains.', 'For a Gaussian, sigma k is one over two sigma x: squeezing in x widens the spread in k.', 'And for every state, the product is at least one half, with equality only for Gaussians. Next lesson: what this means for momentum.']
      }
    ],
    explore: [
      {
        sim: 'fourier', title: 'Building a wave packet',
        config: { mode: 'packet', k0: 5, sigmaK: 1, count: 41 },
        intro: 'Plane waves with wave numbers near $k_0$ are added with Gaussian weights of spread $\\sigma_k$ (top). Below is their sum, $\\operatorname{Re}\\psi(x)$, with its envelope. The readouts give $\\sigma_k$, the width $\\sigma_x$ of the packet as drawn, and their product.',
        tasks: [
          'Set $\\sigma_k = 0.5$. Predict $\\sigma_x$ before you read it. Repeat for $\\sigma_k = 2$. Which readout never changes?',
          'Lower the number of plane waves to 9 with $\\sigma_k = 1$. The sum now repeats. The 9 waves span $9\\sigma_k$ in $k$, so their spacing is $\\Delta k = 9\\sigma_k/8$. Predict the repeat distance $2\\pi/\\Delta k$, then compare with the label.',
          'Now lower the count to 3. Predict what the sum looks like, using the two-wave result of the lecture, then check.',
          'Change $k_0$ from 5 to 2. Predict whether $\\sigma_x$ changes, then check. Which feature of the packet does $k_0$ control?'
        ]
      },
      {
        sim: 'packetShapes', title: 'Packet shapes and their spreads',
        config: { shape: 'tent', width: 1 },
        intro: 'Choose a packet shape and its width. The top panel shows $|\\psi(x)|^2$ colored by phase; the bottom panel shows its distribution of wave numbers $|\\phi(k)|^2$, computed numerically. The thin gray curve is the narrowest distribution any state with this $\\sigma_x$ can have.',
        tasks: [
          'Start with **Tent**. Predict whether a narrower or wider tent changes the product $\\sigma_x\\sigma_k$. Then try it, and explain.',
          'Choose **Gaussian** with no chirp and confirm that the product is $\\tfrac12$ at every width. Then raise the chirp $\\beta$. Predict which of $\\sigma_x$ and $\\sigma_k$ changes. (Problem 7 finds the formula.)',
          'Choose **Two lumps** and raise the separation $d$ from 0 to 8. Predict how $\\sigma_x$, $\\sigma_k$, and the product change. Why do ripples appear in $|\\phi(k)|^2$?',
          'Try to beat the bound: with any shape and settings, can you push the product below 0.5?'
        ]
      }
    ],
    examples: [
      {
        title: 'Three waves make sharper bumps',
        prompt: 'Add three plane waves with the middle one twice as strong: $\\Psi = e^{i(k_0 - \\Delta)x} + 2e^{ik_0x} + e^{i(k_0 + \\Delta)x}$. Find $|\\Psi|^2$, where its peaks and zeros are, and compare the width of each bump (full width at half its peak) with the two-wave case $e^{ik_1x} + e^{ik_2x}$ that has the same peak spacing. Take $\\Delta = 1.0\\ \\text{nm}^{-1}$.',
        steps: [
          '**Factor out the middle wave.** $\\Psi = e^{ik_0x}\\big(e^{-i\\Delta x} + 2 + e^{i\\Delta x}\\big)$.',
          '**Use Euler.** $e^{i\\Delta x} + e^{-i\\Delta x} = 2\\cos\\Delta x$ (Lesson M1.3), so $\\Psi = 2e^{ik_0x}\\big(1 + \\cos\\Delta x\\big) = 4e^{ik_0x}\\cos^2(\\Delta x/2)$, using $1 + \\cos\\theta = 2\\cos^2(\\theta/2)$.',
          '**Density.** $|e^{ik_0x}| = 1$, so $|\\Psi|^2 = 16\\cos^4(\\Delta x/2)$.',
          '**Peaks and zeros.** Peaks where $\\cos(\\Delta x/2) = \\pm1$: every $2\\pi/\\Delta = 6.3$ nm. Zeros halfway between, where $\\cos(\\Delta x/2) = 0$.',
          '**Width of a bump.** Half height needs $\\cos^4(\\Delta x/2) = \\tfrac12$, so $\\cos(\\Delta x/2) = 0.841$ and $\\Delta x/2 = 0.572$. The full width is $4(0.572)/\\Delta = 2.29$ nm.',
          '**Two waves, same spacing.** With $k_2 - k_1 = \\Delta$, $|\\Psi|^2 = 4\\cos^2\\big(\\Delta x/2\\big)$, which falls to half at $\\Delta x/2 = \\pi/4$: full width $\\pi/\\Delta = 3.14$ nm.',
          '**Interpretation.** Spreading the same range of wave numbers over more waves, with weights largest in the middle, sharpens each bump by a factor of 1.37. Many waves with Gaussian weights sharpen them all the way to a single packet.'
        ],
        takeaway: 'Factor out the central wave and pair up the others with Euler’s formula. The spacing of the repeats is set by the spacing of the wave numbers; the sharpness of each bump by how the weights are spread.'
      },
      {
        title: 'How many wavelengths fit in a packet?',
        prompt: 'An electron packet must be localized to $\\sigma_x = 2.0$ nm, and its central wavelength is $\\lambda_0 = 0.10$ nm. What is the smallest possible spread of wave numbers, as a fraction of the central wave number? Relate the answer to the number of wavelengths that fit across the packet.',
        steps: [
          '**The bound.** $\\sigma_x\\sigma_k \\ge \\tfrac12$, with equality for a Gaussian, so the smallest spread is $\\sigma_k = 1/2\\sigma_x = 0.25\\ \\text{nm}^{-1}$.',
          '**The central wave number.** $k_0 = 2\\pi/\\lambda_0 = 2\\pi/(0.10\\ \\text{nm}) = 62.8\\ \\text{nm}^{-1}$.',
          '**Relative spread.** $\\sigma_k/k_0 = 0.25/62.8 = 0.0040$, or 0.4 percent.',
          '**Wavelengths across the packet.** From $-\\sigma_x$ to $+\\sigma_x$ there are $2\\sigma_x/\\lambda_0 = 40$ wavelengths.',
          '**The pattern.** For a Gaussian, $\\dfrac{\\sigma_k}{k_0}\\cdot\\dfrac{2\\sigma_x}{\\lambda_0} = \\dfrac{\\lambda_0}{4\\pi\\sigma_x}\\cdot\\dfrac{2\\sigma_x}{\\lambda_0} = \\dfrac{1}{2\\pi}$, whatever the numbers. Check: $0.0040 \\times 40 = 0.16 = 1/2\\pi$.',
          '**Interpretation.** A packet 40 wavelengths long has a nearly definite wave number. A pulse only three wavelengths long would need a relative spread of $1/(2\\pi \\cdot 3) = 5$ percent. The same trade sets the range of colors in the shortest laser pulses.'
        ],
        takeaway: 'The relative spread of wave numbers is about one over $2\\pi$ times the number of wavelengths in the packet. A wave must be many wavelengths long to have a sharp wave number.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Beats', prompt: 'Two plane waves with $k_1 = 10.0\\ \\text{nm}^{-1}$ and $k_2 = 10.5\\ \\text{nm}^{-1}$ are added. How far apart are the peaks of $|\\Psi|^2$, in nanometers?', answer: 12.57, tol: 0.01, units: 'nm', hints: ['The peaks repeat every $2\\pi/\\Delta k$.'], solution: '$\\Delta k = 0.5\\ \\text{nm}^{-1}$, so the peaks are $2\\pi/0.5 = 12.6$ nm apart, about 20 wavelengths of either wave.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Squeezing in k', prompt: 'A Gaussian packet’s spread of wave numbers $\\sigma_k$ is cut in half. What happens to its width $\\sigma_x$?', choices: ['It halves', 'It stays the same', 'It doubles', 'It quadruples'], answer: 2, why: ['That would happen if $\\sigma_k$ doubled.', 'For a Gaussian the two widths are tied: $\\sigma_x = 1/2\\sigma_k$.', 'Right: $\\sigma_x = 1/2\\sigma_k$, so halving $\\sigma_k$ doubles $\\sigma_x$.', 'The relation is inverse, not inverse square.'], hints: ['For a Gaussian, $\\sigma_x\\sigma_k = \\tfrac12$.'], solution: 'With $\\sigma_x\\sigma_k = \\tfrac12$ held fixed, halving $\\sigma_k$ doubles $\\sigma_x$. A sharper spread of wave numbers means a longer packet.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Reading a plot', prompt: 'A plot of a Gaussian density $|\\Psi|^2$ shows it falling to 61 percent of its peak 1.2 nm on either side of the center. What is the packet’s smallest possible spread of wave numbers, $\\sigma_k$, in $\\text{nm}^{-1}$?', answer: 0.417, tol: 0.01, units: 'nm⁻¹', hints: ['The 61 percent points are at $\\pm\\sigma_x$.', 'For a Gaussian packet, $\\sigma_k = 1/2\\sigma_x$, the smallest any packet of that width can have.'], solution: 'The 61 percent points mark $\\sigma_x = 1.2$ nm, since $e^{-1/2} = 0.61$. A Gaussian has $\\sigma_k = 1/(2 \\times 1.2\\ \\text{nm}) = 0.42\\ \\text{nm}^{-1}$, the minimum allowed by $\\sigma_x\\sigma_k \\ge \\tfrac12$. If its phase were not simply $e^{ik_0x}$ (a chirp, for example), $\\sigma_k$ would be larger.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'A short pulse', prompt: 'A Gaussian packet has central wavelength $\\lambda_0 = 800$ nm (a light pulse obeys the same mathematics), and $2\\sigma_x$ equals 5 central wavelengths. What is its relative spread of wave numbers, $\\sigma_k/k_0$?', answer: 0.0318, tol: 0.02, hints: ['From the second worked example: $\\dfrac{\\sigma_k}{k_0}\\cdot\\dfrac{2\\sigma_x}{\\lambda_0} = \\dfrac{1}{2\\pi}$ for a Gaussian.'], solution: 'With $2\\sigma_x/\\lambda_0 = 5$, $\\sigma_k/k_0 = \\dfrac{1}{2\\pi \\cdot 5} = 0.032$, about 3 percent. The wavelength does not matter, only the number of wavelengths in the pulse.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'What changes the widths', prompt: 'For a packet $\\Psi(x)$, which of these operations leave both $\\sigma_x$ and $\\sigma_k$ unchanged? Select all that apply.', choices: ['Shifting it: $\\Psi(x) \\to \\Psi(x - a)$', 'Multiplying by $e^{ik_0x}$', 'Multiplying by a constant phase $e^{i\\alpha}$', 'Stretching it: $\\Psi(x) \\to \\Psi(x/2)/\\sqrt2$', 'Multiplying by a chirp $e^{i\\beta x^2}$'], answer: [0, 1, 2], hints: ['A shift in $x$ multiplies $\\phi(k)$ by a phase; a factor $e^{ik_0x}$ shifts $\\phi$ in $k$.'], solution: 'Shifting $\\Psi$ moves $|\\Psi|^2$ without changing its shape and only multiplies $\\phi(k)$ by $e^{-ika}$, so neither width changes. Multiplying by $e^{ik_0x}$ shifts $\\phi(k)$ to $\\phi(k - k_0)$ and leaves $|\\Psi|^2$ alone. A constant phase changes nothing measurable. Stretching doubles $\\sigma_x$ and halves $\\sigma_k$, keeping the product. A chirp leaves $\\sigma_x$ alone but widens the spread of wave numbers.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Zeros of three waves', prompt: 'For the three-wave state of the first worked example with $\\Delta = 2.0\\ \\text{nm}^{-1}$, how far apart are neighboring zeros of $|\\Psi|^2$, in nanometers?', answer: 3.14, tol: 0.01, units: 'nm', hints: ['$|\\Psi|^2 = 16\\cos^4(\\Delta x/2)$ vanishes where $\\Delta x/2$ is an odd multiple of $\\pi/2$.'], solution: 'Zeros sit at $\\Delta x/2 = \\pi/2 + n\\pi$, that is $x = (2n + 1)\\pi/\\Delta$, so neighbors are $2\\pi/\\Delta = 3.14$ nm apart, the same as the spacing of the peaks.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'The price of a chirp', prompt: 'A packet $\\Psi = A\\,e^{-x^2/4\\sigma^2}\\,e^{i\\beta x^2}$ has $\\sigma = 1.0$ nm and $\\beta = 0.30\\ \\text{nm}^{-2}$. Use $\\sigma_k^2 = \\int|\\partial\\Psi/\\partial x|^2\\,\\dd x$ (true when $\\expval{k} = 0$, by Plancherel’s theorem, since differentiating multiplies $\\phi$ by $ik$) to find $\\sigma_x\\sigma_k$.', answer: 0.781, tol: 0.01, hints: ['$\\partial\\Psi/\\partial x = \\big(-\\tfrac{x}{2\\sigma^2} + 2i\\beta x\\big)\\Psi$, so $|\\partial\\Psi/\\partial x|^2 = \\big(\\tfrac{1}{4\\sigma^4} + 4\\beta^2\\big)x^2|\\Psi|^2$.', 'That integrates to $\\big(\\tfrac{1}{4\\sigma^4} + 4\\beta^2\\big)\\sigma^2$.'], solution: 'The packet is symmetric, so $\\expval{k} = 0$ and $\\sigma_k^2 = \\int|\\Psi\'|^2\\,\\dd x$. With $\\Psi\' = (-x/2\\sigma^2 + 2i\\beta x)\\Psi$, $|\\Psi\'|^2 = (1/4\\sigma^4 + 4\\beta^2)\\,x^2|\\Psi|^2$, which integrates to $(1/4\\sigma^4 + 4\\beta^2)\\sigma^2$. So $\\sigma_k^2 = \\dfrac{1}{4\\sigma^2} + 4\\beta^2\\sigma^2 = 0.25 + 0.36 = 0.61\\ \\text{nm}^{-2}$ and $\\sigma_x\\sigma_k = (1.0)(0.781) = 0.78$. The chirp adds a local wave number $2\\beta x$ that varies across the packet, widening the spread without narrowing the packet.' },
      { id: 'p8', level: 3, type: 'open', tag: 'A wave function that jumps', prompt: 'Take $\\Psi(x) = \\sqrt{2\\kappa}\\,e^{-\\kappa x}$ for $x > 0$ and $\\Psi = 0$ for $x < 0$, with $\\kappa > 0$: a state that jumps from zero to its largest value at $x = 0$. (a) Show that $\\phi(k) = \\sqrt{\\kappa/\\pi}\\,\\big/(\\kappa + ik)$, so that $|\\phi(k)|^2 = \\dfrac{\\kappa/\\pi}{\\kappa^2 + k^2}$. (b) Check Plancherel’s theorem: $\\int|\\phi|^2\\,\\dd k = 1$. (c) Show that $\\sigma_k$ is infinite. (d) Explain this in terms of the shape of $\\Psi$. What would the formula $\\sigma_k^2 = \\int|\\partial\\Psi/\\partial x|^2\\,\\dd x$ of Problem 7 give if you ignored the jump?', hints: ['(a) $\\phi(k) = \\dfrac{\\sqrt{2\\kappa}}{\\sqrt{2\\pi}}\\displaystyle\\int_0^{\\infty}e^{-(\\kappa + ik)x}\\,\\dd x$, and $\\int_0^{\\infty}e^{-sx}\\,\\dd x = 1/s$ holds for complex $s$ too, as long as $e^{-sx}$ dies away: here $|e^{-(\\kappa + ik)x}| = e^{-\\kappa x}$.', '(b) $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\dd k}{\\kappa^2 + k^2} = \\frac{\\pi}{\\kappa}$: substitute $k = \\kappa\\tan\\theta$.', '(c) For large $|k|$, $k^2|\\phi|^2$ approaches the constant $\\kappa/\\pi$.'], solution: '(a) $\\phi(k) = \\dfrac{1}{\\sqrt{2\\pi}}\\displaystyle\\int_0^{\\infty}\\sqrt{2\\kappa}\\,e^{-\\kappa x}e^{-ikx}\\,\\dd x = \\sqrt{\\dfrac{\\kappa}{\\pi}}\\int_0^{\\infty}e^{-(\\kappa + ik)x}\\,\\dd x = \\sqrt{\\dfrac{\\kappa}{\\pi}}\\cdot\\dfrac{1}{\\kappa + ik}$, because $e^{-(\\kappa + ik)x} \\to 0$ as $x \\to \\infty$. Multiplying by the conjugate, $|\\phi|^2 = \\dfrac{\\kappa}{\\pi}\\cdot\\dfrac{1}{(\\kappa + ik)(\\kappa - ik)} = \\dfrac{\\kappa/\\pi}{\\kappa^2 + k^2}$. (b) With $k = \\kappa\\tan\\theta$, $\\dd k = \\kappa\\sec^2\\theta\\,\\dd\\theta$ and $\\kappa^2 + k^2 = \\kappa^2\\sec^2\\theta$, so $\\displaystyle\\int\\frac{\\dd k}{\\kappa^2 + k^2} = \\frac1\\kappa\\int_{-\\pi/2}^{\\pi/2}\\dd\\theta = \\frac\\pi\\kappa$ and $\\int|\\phi|^2\\,\\dd k = \\dfrac\\kappa\\pi\\cdot\\dfrac\\pi\\kappa = 1$. That matches $\\int|\\Psi|^2\\,\\dd x = 2\\kappa\\int_0^{\\infty}e^{-2\\kappa x}\\,\\dd x = 1$. (c) $\\expval{k^2} = \\dfrac\\kappa\\pi\\displaystyle\\int\\frac{k^2\\,\\dd k}{\\kappa^2 + k^2}$. The fraction approaches 1 for large $|k|$, so the integral grows without bound: $\\expval{k^2}$ is infinite, and so is $\\sigma_k$. (d) A jump needs arbitrarily short wavelengths to build, and here the weights of large $|k|$ fall off only like $1/k^2$, too slowly for $\\expval{k^2}$ to exist. Ignoring the jump, Problem 7’s formula would give $\\int_0^{\\infty}\\kappa^2|\\Psi|^2\\,\\dd x = \\kappa^2$, a finite and wrong answer: the formula holds only for a continuous $\\Psi$. At a jump the slope is an infinitely tall spike, a multiple of the delta function of Lesson M5.4, and the area under its square is infinite. Lesson 1.12 shows that $\\expval{p^2} = \\hbar^2\\expval{k^2}$, so a wave function that jumps would carry infinite kinetic energy. That is why a wave function next to a hard wall must rise from zero continuously, as the wall state $A\\,x\\,e^{-x/b}$ of Lesson 1.8 does.' }
    ],
    keyIdeas: [
      'A single plane wave has a definite wave number and no position. Two waves make bumps every $2\\pi/\\Delta k$; a continuous spread of wave numbers leaves a single packet.',
      'A packet is a Fourier integral, $\\Psi(x) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k$, and $|\\phi(k)|^2$ measures how much of each wave number it contains.',
      'For a Gaussian, $\\sigma_k = 1/2\\sigma_x$: squeezing a packet in $x$ widens it in $k$.',
      'For every state, $\\sigma_x\\sigma_k \\ge \\tfrac12$, with equality only for Gaussians. Corners, cusps, and separated lumps all do worse.'
    ],
    equations: [
      { label: 'Two-wave bumps', tex: '|e^{ik_1x} + e^{ik_2x}|^2 = 2 + 2\\cos(\\Delta k\\,x)' },
      { label: 'A packet as a Fourier integral', tex: '\\Psi(x) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k' },
      { label: 'Gaussian widths', tex: '\\sigma_k = \\frac{1}{2\\sigma_x}' },
      { label: 'The Fourier bound', tex: '\\sigma_x\\,\\sigma_k \\ge \\frac12' }
    ],
    terms: [
      { term: 'Wave packet', def: 'A localized wave built by superposing plane waves with a spread of wave numbers.' },
      { term: 'Beats', def: 'The regular rise and fall of a sum of two waves with nearby wave numbers, repeating every $2\\pi/\\Delta k$.' },
      { term: 'Wave-number distribution', def: '$|\\phi(k)|^2$, where $\\phi$ is the Fourier transform of $\\Psi$: how much of each wave number a packet contains.' },
      { term: 'Full width at half maximum', def: 'The width of a peak at half its height. For a Gaussian it is $2\\sqrt{2\\ln 2}\\,\\sigma \\approx 2.355\\,\\sigma$.' }
    ],
    further: ['Lesson 1.12 turns $\\sigma_x\\sigma_k \\ge \\tfrac12$ into the uncertainty principle. Lesson 3.8 proves the general bound for any pair of observables.']
  });
  // =====================================================================================
  // 1.12  The uncertainty principle
  // =====================================================================================
  const spread = (s0, t) => s0 * Math.sqrt(1 + Math.pow(t / (2 * s0 * s0), 2));
  const randnU = r => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  // σx·σp/ħ for states met in this unit
  const PRODUCTS = [['Gaussian', 0.5], ['tent', 0.5477], ['wall state, x² e^(−x/b)', 0.6455], ['cusp, e^(−|x|/a)', 0.7071], ['wall state, x e^(−x/b)', 0.8660], ['two lumps', 2.056]];

  QM.lesson({
    id: 'q1l12',
    title: 'The uncertainty principle',
    hook: 'σxσp ≥ ħ/2: what it says, what it does not say, and how big the effect is.',
    objectives: [
      'Derive $\\sigma_p = \\hbar\\sigma_k$ and turn the Fourier bound $\\sigma_x\\sigma_k \\ge \\tfrac12$ into $\\sigma_x\\sigma_p \\ge \\hbar/2$.',
      'Say what the uncertainty principle claims (spreads of results on identically prepared copies) and what it does not (clumsy instruments, limits on single results).',
      'Turn a confinement length into a lower bound on momentum spread and kinetic energy, and estimate the size of the effect for electrons, atoms, and everyday objects.',
      'Explain why a narrower free packet spreads faster.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.12', title: 'The uncertainty principle', sub: 'What it says, what it does not say, and how big it is' },
        say: ['A particle with a definite position and a definite momentum is the starting point of classical mechanics.', 'Quantum mechanics rules it out. The reason is the wave mathematics of the last lesson, and this lesson turns it into the most famous inequality in physics.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['From $\\sigma_x\\sigma_k \\ge \\tfrac12$ to $\\sigma_x\\sigma_p \\ge \\hbar/2$', 'What the two spreads mean', 'What the principle does not say', 'How big it is: an electron and a baseball', 'Confinement costs energy, and narrow packets spread fast'] },
        say: ['Here is the plan.', 'First we turn the bound on wave numbers into a bound on momentum.', 'Then we pin down what the two spreads mean, in terms of many identical copies.', 'Next, what the principle does not say.', 'Then the size of the effect, for an electron and for a baseball.', 'Finally, two consequences: confinement costs energy, and narrow packets spread fast.'],
        hold: 1
      },
      {
        section: 'From waves to momentum',
        show: {
          type: 'eq', title: 'The momentum spread is $\\hbar$ times the spread of $k$', size: 'sm',
          lines: [
            { tex: '\\Psi(x) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k', note: 'Lesson 1.11', at: 0 },
            { tex: '\\hat p\\,\\Psi = -i\\hbar\\pdv{\\Psi}{x} = \\frac{1}{\\sqrt{2\\pi}}\\int\\hbar k\\,\\phi(k)\\,e^{ikx}\\,\\dd k', note: 'each plane wave picks up its eigenvalue $\\hbar k$', at: 1 },
            { tex: '\\expval{p} = \\int\\Psi^*\\,\\hat p\\,\\Psi\\,\\dd x = \\int\\phi^*(k)\\,\\hbar k\\,\\phi(k)\\,\\dd k = \\hbar\\expval{k}', note: 'Plancherel for two functions, from $\\int e^{i(k - k\')x}\\,\\dd x = 2\\pi\\,\\delta(k - k\')$ (M5.4)', at: 2 },
            { tex: '\\expval{p^2} = \\int\\phi^*(k)\\,\\hbar^2k^2\\,\\phi(k)\\,\\dd k = \\hbar^2\\expval{k^2}', note: 'apply $\\hat p$ twice', at: 3 },
            { tex: '\\sigma_p^2 = \\expval{p^2} - \\expval{p}^2 = \\hbar^2\\big(\\expval{k^2} - \\expval{k}^2\\big) \\quad\\Rightarrow\\quad \\sigma_p = \\hbar\\,\\sigma_k', at: 3, box: true }
          ]
        },
        say: ['Start from the packet as a sum of plane waves: an integral over wave numbers, with amplitudes phi of k.', 'Apply the momentum operator. Differentiating under the integral, each plane wave picks up its own eigenvalue, h bar k.', 'Now sandwich with Psi star. Plancherel’s theorem, in its form for a product of two functions, moves the integral from x to k. The average momentum is h bar times the average wave number.', 'Apply p hat twice, and the same steps give h bar squared times the average of k squared. So the momentum spread is h bar times the spread of wave numbers.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The uncertainty principle',
          lines: [
            { tex: '\\sigma_x\\,\\sigma_k \\ge \\frac12', note: 'Lesson 1.11, for every state', at: 0 },
            { tex: '\\sigma_p = \\hbar\\,\\sigma_k', note: 'the step we just took', at: 1 },
            { tex: '\\sigma_x\\,\\sigma_p = \\hbar\\,\\sigma_x\\sigma_k \\ge \\frac{\\hbar}{2}', note: 'the Heisenberg uncertainty principle', at: 2, box: true },
            { tex: '\\text{Gaussian:}\\quad \\sigma_p = \\frac{\\hbar}{2\\sigma_x}', note: 'equality', at: 3 }
          ]
        },
        say: ['Now combine. Lesson 1.11 stated a theorem: sigma x times sigma k is at least one half, for every state.', 'And the momentum spread is h bar times the wave-number spread.', 'Multiply: sigma x times sigma p is at least h bar over two. This is the Heisenberg uncertainty principle.', 'A Gaussian packet reaches the bound exactly, with a momentum spread of h bar over two sigma x. In words: squeeze a particle into a smaller region, and its momentum must spread out.'],
        hold: 1.5
      },
      {
        section: 'What the spreads mean',
        show: {
          type: 'canvas', title: 'Two experiments on identical copies',
          setup(g) { const r = g.U.rng(41), zx = [], zp = []; for (let k = 0; k < 6000; k++) { zx.push(randnU(r)); zp.push(randnU(r)); } g.state.zx = zx; g.state.zp = zp; },
          draw(g, s) {
            const c = g.c, st = g.state, squeezed = s.cue >= 2;
            const sx = squeezed ? 0.5 : 1.0, sp = 0.5 / sx, off = squeezed ? 3000 : 0;
            const T0 = squeezed ? s.cues[2] + 0.4 : 0.6, Tm = s.T - T0, N = Tm < 0 ? 0 : Math.min(3000, Math.floor(3 * Tm + Math.exp(Tm / 1.6) - 1));
            const FX = g.frame(110, 200, 500, 300, [-3.5, 3.5], [0, 0.95]), FP = g.frame(690, 200, 500, 300, [-3.5, 3.5], [0, 0.95]);
            g.grid(FX, { yticks: [0], ylabels: false, xticks: [-3, -2, -1, 0, 1, 2, 3] });
            g.grid(FP, { yticks: [0], ylabels: false, xticks: [-3, -2, -1, 0, 1, 2, 3] });
            const xs = st.zx.slice(off, off + 3000).map(z => sx * z), ps = st.zp.slice(off, off + 3000).map(z => sp * z);
            histo(g, FX, xs, N, -3.5, 3.5, 40, c.sky, 1);
            histo(g, FP, ps, N, -3.5, 3.5, 40, c.teal, 1);
            g.fn(FX, x => gauss(x, 0, sx), { color: c.purple, width: 3 });
            g.fn(FP, p => gauss(p, 0, sp), { color: c.gold, width: 3 });
            g.text('position results  x (nm)', FX.x, FX.y - 14, { font: 'mono', size: 17, color: c.sky });
            g.text('momentum results  p (ħ per nm)', FP.x, FP.y - 14, { font: 'mono', size: 17, color: c.teal });
            g.text('copies measured on each side: ' + N, 640, 560, { font: 'mono', size: 17, color: c.fg2, align: 'center' });
            chips(g, [['σx (nm)', sx.toFixed(2)], ['σp (ħ/nm)', sp.toFixed(2)], ['σx · σp', '0.50 ħ', c.gold]], 1170, 600, g.alpha(s, 1));
          }
        },
        say: ['What do sigma x and sigma p mean? Prepare many particles in the same state. On half of them measure position, and on the other half, momentum.', 'The two piles of results have spreads sigma x and sigma p. The principle says their product can never fall below h bar over two.', 'Now prepare the copies in a state twice as narrow. The position results bunch together, and the momentum results spread out twice as far. The product stays at the bound.']
      },
      {
        show: {
          type: 'cards', title: 'What the principle does not say', cols: 3,
          cards: [
            { k: 'Not clumsiness', head: 'No better microscope beats it', body: 'It holds for every wave function, before anything is measured.', at: 1 },
            { k: 'Not one result', head: 'A single reading can be sharp', body: 'One position measurement can be as precise as you like. A particle prepared that sharply has a wide spread of momenta.', at: 2 },
            { k: 'Not a paradox', head: 'A property of waves', body: 'A wave cannot be both short and of a single wavelength.', at: 3 }
          ]
        },
        say: ['Now be careful about what the principle does not say.', 'It is not about clumsy instruments. It holds for every wave function before anything is measured, so no better microscope gets around it.', 'It does not limit single results. One position measurement can be as sharp as you like, but a particle prepared that sharply has a wide spread of momenta.', 'And it is not a paradox. A wave simply cannot be both short and of a single wavelength, as the last lesson showed.'],
        ask: { q: 'Which statement about $\\sigma_x\\sigma_p \\ge \\hbar/2$ is correct?', choices: ['It holds because measuring position always disturbs the particle', 'It limits how precisely any single position measurement can be made', 'No state has both a small spread of positions and a small spread of momenta, each measured on separate copies', 'It applies to electrons but not to heavier particles'], answer: 2, explain: '$\\sigma_x$ and $\\sigma_p$ are spreads of results on many identically prepared copies. The bound holds for every state before anything is measured, single results can be arbitrarily sharp, and it applies to every particle; for heavy ones it is simply too small to notice.' }
      },
      {
        show: { type: 'sim', title: 'Sharpen the position, and the momentum spreads', sim: 'tdse', config: { preset: 'free', presets: ['free'], k0: 2, sigma: 1.6, x0: -10, showP: true, speed: 0.3, stageReadouts: ['sx', 'sp'] }, cues: { 1: { measure: true } }, rect: { x: 90, y: 130, w: 1100, h: 520 } },
        say: ['Here is the second caution on the wave packet lab. The packet moves to the right, and below it is its distribution of wave numbers: narrow, because the packet is wide.', 'Now measure its position. The packet collapses to a sharp spike where the particle was found, and its momentum distribution spreads out at once. A sharp position is paid for in momentum.', 'The narrow spike then flies apart quickly, for a reason we come to at the end of this lesson.']
      },
      {
        section: 'How big is it?',
        show: {
          type: 'eq', title: 'Confinement costs energy',
          lines: [
            { tex: '\\expval{T} = \\frac{\\expval{p^2}}{2m}', at: 0 },
            { tex: '\\expval{p^2} = \\sigma_p^2 + \\expval{p}^2 \\ge \\sigma_p^2', note: 'Lesson M2.2: $\\sigma_p^2 = \\expval{p^2} - \\expval{p}^2$', at: 1 },
            { tex: '\\sigma_p \\ge \\frac{\\hbar}{2\\sigma_x} \\quad\\Rightarrow\\quad \\expval{T} \\ge \\frac{\\hbar^2}{8m\\sigma_x^2}', note: 'the uncertainty principle', at: 2, box: true }
          ]
        },
        say: ['A first consequence, in steps. The average kinetic energy is the average of p squared, over two m.', 'The average of p squared is the variance plus the square of the average, as in Lesson M2.2, so it is at least sigma p squared.', 'And sigma p is at least h bar over two sigma x. So the average kinetic energy is at least h bar squared over eight m sigma x squared. A confined particle can never have zero kinetic energy.']
      },
      {
        show: {
          type: 'table', title: 'How big is the effect?',
          head: ['', 'electron in an atom', 'baseball'],
          rows: [
            ['mass $m$', '$9.11\\times10^{-31}$ kg', '0.145 kg'],
            ['confined to $\\sigma_x$', '0.05 nm', '1 μm'],
            ['smallest $\\sigma_v = \\hbar/2m\\sigma_x$', '$1.2\\times10^{6}$ m/s', '$3.6\\times10^{-28}$ m/s'],
            ['kinetic energy at least $\\hbar^2/8m\\sigma_x^2$', '3.8 eV', '$1\\times10^{-56}$ J']
          ],
          at: [0, 0, 1, 2]
        },
        say: ['Two examples show the scale. First, confine an electron to a position spread of five hundredths of a nanometer, about the size of an atom.', 'Its velocity must then be uncertain by at least a million meters per second.', 'That carries a kinetic energy of a few electron volts, the energy scale of atoms. Confinement alone explains why atomic energies come in electron volts.', 'Now pin a baseball down to a micrometer. The smallest spread in its velocity is about four times ten to the minus twenty eight meters per second. The bound is real, but for everyday objects it is irrelevant.']
      },
      {
        show: {
          type: 'canvas', title: 'Diffraction is uncertainty',
          draw(g, s) {
            const c = g.c, k = 2, prog = g.U.easeInOut(s.T / 3), a1 = g.alpha(s, 1);
            [[0.6, 180, 'narrow opening: the beam fans out widely'], [1.6, 420, 'wide opening: the beam stays narrow']].forEach(([s0, y0, lab], row) => {
              const a = row === 0 ? 1 : a1;
              if (a <= 0) return;
              const F = g.frame(180, y0, 920, 180, [0, 40], [-7, 7]), zR = 2 * k * s0 * s0, nz = 110, ny = 44, z1 = 40 * prog;
              for (let i = 0; i < nz; i++) {
                const z0 = 40 * i / nz; if (z0 > z1) break;
                const sz = s0 * Math.sqrt(1 + Math.pow(z0 / zR, 2));
                for (let j = 0; j < ny; j++) {
                  const yv = -7 + 14 * (j + 0.5) / ny, I = (s0 / sz) * Math.exp(-yv * yv / (2 * sz * sz));
                  if (I > 0.02) g.rect(F.X(z0), F.Y(yv + 7 / ny), F.X(40 / nz) - F.X(0) + 1.2, F.h / ny + 1.2, { fill: c.sky, alpha: Math.min(1, I) * a });
                }
              }
              g.fn(F, z => s0 * Math.sqrt(1 + Math.pow(z / zR, 2)), { color: c.gold, width: 2, from: 0, to: Math.max(0.01, z1), alpha: a });
              g.fn(F, z => -s0 * Math.sqrt(1 + Math.pow(z / zR, 2)), { color: c.gold, width: 2, from: 0, to: Math.max(0.01, z1), alpha: a });
              g.rect(F.X(0) - 8, F.y, 8, F.Y(2.2 * s0) - F.y, { fill: c.fg3, alpha: a });
              g.rect(F.X(0) - 8, F.Y(-2.2 * s0), 8, F.y + F.h - F.Y(-2.2 * s0), { fill: c.fg3, alpha: a });
              g.text(lab, F.x, F.y - 12, { font: 'mono', size: 17, color: c.fg2, alpha: a });
            });
            g.tex('ang', '\\sigma_\\theta \\approx \\frac{\\sigma_p}{p} = \\frac{1}{2k\\sigma_y}', 640, 640, { size: 28, alpha: g.alpha(s, 2) });
          }
        },
        say: ['The same trade governs every wave, including a beam passing through an opening. Squeezing the beam across its width gives it a spread of sideways momentum, so it fans out.', 'Make the opening wider and the beam stays narrow much longer. The gold lines mark plus and minus one sigma across the beam.', 'The angle of the fan is about sigma p over p, which is one over two k sigma, where sigma is the width at the opening. This is diffraction, seen as uncertainty.']
      },
      {
        show: {
          type: 'canvas', title: 'Every state we have met obeys it',
          draw(g, s) {
            const c = g.c, F = g.frame(470, 170, 680, 420, [0, 2.2], [0, PRODUCTS.length]), a1 = g.alpha(s, 1);
            g.grid(F, { yticks: false, xticks: [0, 0.5, 1, 1.5, 2], fmtX: v => (v === 0 ? '0' : v + ' ħ') });
            PRODUCTS.forEach(([name, v], i) => {
              const y0 = F.Y(PRODUCTS.length - i) + 12, h = F.h / PRODUCTS.length - 24, a = g.alpha(s, i < 2 ? 0 : 1);
              g.rect(F.X(0), y0, F.X(Math.min(v, 2.2)) - F.X(0), h, { fill: i === 0 ? c.gold : c.sky, alpha: 0.8 * a });
              g.text(name, F.x - 16, y0 + h / 2, { font: 'mono', size: 17, color: c.fg2, align: 'right', alpha: a });
              g.text(v.toFixed(3), F.X(Math.min(v, 2.2)) + 10, y0 + h / 2, { font: 'mono', size: 18, color: c.fg, alpha: a, align: v > 2 ? 'right' : 'left' });
            });
            g.line(F.X(0.5), F.y - 10, F.X(0.5), F.y + F.h, { color: c.coral, width: 3 });
            g.text('the bound, ħ/2', F.X(0.5) + 8, F.y - 18, { font: 'mono', size: 17, color: c.coral });
            g.text('σx · σp', F.x + F.w, F.y + F.h + 44, { font: 'mono', size: 16, color: c.fg2, align: 'right', alpha: a1 });
          }
        },
        say: ['Here is the product sigma x times sigma p for states from this unit. The Gaussian sits exactly on the bound, and the tent from the last lesson just above it.', 'The wall states of Lessons 1.8 and 1.9 come in above, at about zero point six five and zero point eight seven h bar. The cusp and the two separated lumps do worse. No state falls below the line.']
      },
      {
        section: 'Uncertainty in motion',
        show: {
          type: 'canvas', title: 'Narrow packets spread faster',
          draw(g, s) {
            const c = g.c, kc = 1, t = s.cue < kc ? 0 : Math.min(6, 0.55 * Math.max(0, s.T - s.cues[kc] - 0.3));
            const rows = [[0.6, c.purple, 'narrow: σ₀ = 0.6'], [1.8, c.teal, 'wide: σ₀ = 1.8']];
            rows.forEach(([s0, col, lab], i) => {
              const F = g.frame(110, 175 + 145 * i, 1060, 110, [-12, 12], [0, 0.7]);
              g.hline(F, 0, { color: c.axis });
              phaseFill(g, F, sampleC(x => freePacket(x, t, 0, s0, 0), -12, 12, 601), 1);
              g.text(lab, F.x, F.y - 10, { font: 'mono', size: 17, color: col });
              g.text('σx = ' + spread(s0, t).toFixed(2), F.x + F.w, F.y - 10, { font: 'mono', size: 17, color: col, align: 'right' });
            });
            const G = g.frame(110, 480, 640, 140, [0, 6], [0, 5.5]);
            g.grid(G, { yticks: [0, 2, 4], xticks: [0, 1, 2, 3, 4, 5, 6] });
            rows.forEach(([s0, col]) => { if (t > 0.01) g.fn(G, tt => spread(s0, tt), { from: 0, to: t, color: col, width: 3 }); g.dot(G.X(t), G.Y(spread(s0, t)), { r: 6, color: col }); });
            g.text('σx(t)', G.x, G.y - 14, { font: 'mono', size: 16, color: c.fg2 });
            g.text('t  (ħ = m = 1)', G.x + G.w, G.y + G.h + 40, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            g.tex('form', '\\sigma_x(t) = \\sigma_0\\sqrt{1 + \\Big(\\frac{\\hbar t}{2m\\sigma_0^2}\\Big)^2}', 980, 545, { size: 30, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Uncertainty also explains why free packets spread. Here are two packets at rest, one three times narrower than the other.'],
        ask: { q: 'Both packets are free and start at rest. Which one spreads faster?', choices: ['The narrow one', 'The wide one', 'Both at the same rate', 'Neither: free packets keep their shape'], answer: 0, explain: 'The narrow packet has the larger momentum spread, $\\sigma_p = \\hbar/2\\sigma_0$, so its parts move apart faster. At late times its width grows like $\\sigma_p t/m$.' }
      },
      {
        say: ['The narrow packet spreads much faster, and soon overtakes the wide one. It was built from a wider range of wave numbers, so its parts have a wider range of velocities, and they separate.', 'For a Gaussian, the width grows by this formula, which Lesson 2.13 derives. At late times it grows in proportion to t, at the velocity spread h bar over two m sigma zero. Squeeze a particle, and it flies apart sooner.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\sigma_p = \\hbar\\sigma_k$, so the Fourier bound becomes $\\sigma_x\\sigma_p \\ge \\hbar/2$; Gaussians reach it.',
            '$\\sigma_x$ and $\\sigma_p$ are spreads of results on identically prepared copies, not limits on single readings or on instruments.',
            'Confinement costs energy: $\\expval{T} \\ge \\hbar^2/8m\\sigma_x^2$, electron volts for atoms, nothing measurable for baseballs.',
            'A narrow packet has a wide spread of velocities and spreads fast.'
          ]
        },
        say: ['To recap.', 'The momentum spread is h bar times the spread of wave numbers, so the Fourier bound becomes sigma x times sigma p at least h bar over two. Gaussians reach it.', 'The two spreads describe results on many identically prepared copies. They do not limit single readings, and they are not about clumsy instruments.', 'Confinement costs kinetic energy: electron volts for an atom, nothing measurable for a baseball.', 'And narrow packets spread fast. That completes Unit 1. Unit 2 looks for states of definite energy, and solves the Schrödinger equation for them.']
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'Uncertainty in a moving packet',
        config: { preset: 'free', presets: ['free'], k0: 2, sigma: 1, showP: true },
        intro: 'The wave packet lab with the momentum distribution shown below the packet. Units $\\hbar = m = 1$, so $\\sigma_p = \\sigma_k$ and the bound reads $\\sigma_x\\sigma_p \\ge 0.5$.',
        tasks: [
          'Press **Reset** and pause at once. Multiply the readouts $\\sigma_x$ and $\\sigma_p$, and compare with 0.5.',
          'Let the packet run. Predict what happens to $\\sigma_x$, to $\\sigma_p$, and to their product, then watch. How can the product grow while $\\sigma_p$ stays fixed?',
          'Set the width $\\sigma$ to 0.4 and reset. Predict $\\sigma_p$ before you look. The spreading formula predicts the width doubles at $t = 2\\sqrt3\\,\\sigma_0^2$; check it.',
          'Press **Measure x** while the packet moves. Predict what happens to the momentum distribution, then look. Explain it with the uncertainty principle.'
        ]
      },
      {
        sim: 'packetShapes', title: 'Packet shapes against the bound',
        config: { shape: 'cusp', width: 1 },
        intro: 'The same shapes as Lesson 1.11, now read as a test of $\\sigma_x\\sigma_p \\ge \\hbar/2$: in units with $\\hbar = 1$, $\\sigma_p = \\sigma_k$. The last readout gives the product divided by its smallest possible value.',
        tasks: [
          'For **Cusp**, predict the product in units of $\\hbar$ before you look. Then change the width and explain why the product does not move.',
          'Choose **Gaussian** and add a chirp $\\beta$. Predict whether the packet’s position spread changes, then check. What does the chirp do to the momentum spread?',
          'Choose **Two lumps**. Predict whether separating the lumps raises or lowers $\\sigma_p$, then check against $\\sigma_x$.'
        ]
      }
    ],
    examples: [
      {
        title: 'How still can a trapped atom be?',
        prompt: 'An optical tweezer holds a rubidium-87 atom ($m = 1.443\\times10^{-25}$ kg) so that its position spread along one direction is $\\sigma_x = 50$ nm. Find the smallest possible spread of its velocity, and its smallest possible average kinetic energy along that direction. Express the energy as a temperature through $\\tfrac12 k_BT$, the average kinetic energy per direction of motion at temperature $T$. Use $\\hbar = 1.055\\times10^{-34}$ J·s and $k_B = 1.381\\times10^{-23}$ J/K.',
        steps: [
          '**Momentum spread.** $\\sigma_p \\ge \\dfrac{\\hbar}{2\\sigma_x} = \\dfrac{1.055\\times10^{-34}}{2(50\\times10^{-9})}\\ \\text{kg·m/s} = 1.05\\times10^{-27}$ kg·m/s.',
          '**Velocity spread.** $\\sigma_v = \\sigma_p/m = (1.05\\times10^{-27})/(1.443\\times10^{-25})$ m/s $= 7.3\\times10^{-3}$ m/s, about 7 mm/s.',
          '**Kinetic energy.** $\\expval{T} \\ge \\sigma_p^2/2m = (1.05\\times10^{-27})^2/(2 \\times 1.443\\times10^{-25})$ J $= 3.9\\times10^{-30}$ J.',
          '**As a temperature.** Setting $\\tfrac12k_BT = 3.9\\times10^{-30}$ J gives $T = 2(3.9\\times10^{-30})/(1.381\\times10^{-23})$ K $= 5.6\\times10^{-7}$ K.',
          '**Squeeze harder.** The floor scales as $1/\\sigma_x^2$. At $\\sigma_x = 25$ nm the velocity spread doubles to 15 mm/s and the temperature floor rises fourfold, to 2.2 μK.',
          '**Interpretation.** Holding an atom more tightly forces it to move more. Laser-cooled atoms are only a few microkelvin warm, so for an atom held this tightly the floor set by the uncertainty principle is not negligible.'
        ],
        takeaway: 'Confinement sets a floor on motion: $\\sigma_v \\ge \\hbar/2m\\sigma_x$ and $\\expval{T} \\ge \\hbar^2/8m\\sigma_x^2$. Converting the energy to a temperature shows when the floor matters in an experiment.'
      },
      {
        title: 'Checking the bound for the wall state',
        prompt: 'For the wall state $\\Psi = A\\,x\\,e^{-x/b}$ of Lessons 1.8 and 1.9, compute $\\sigma_x\\sigma_p$ and compare it with $\\hbar/2$. Use the results already found: $\\expval{x} = \\tfrac32b$, $\\expval{x^2} = 3b^2$, and $\\expval{T} = \\hbar^2/2mb^2$.',
        steps: [
          '**Position spread.** $\\sigma_x^2 = \\expval{x^2} - \\expval{x}^2 = 3b^2 - \\tfrac94b^2 = \\tfrac34b^2$, so $\\sigma_x = \\tfrac{\\sqrt3}{2}\\,b$.',
          '**Average momentum.** $\\Psi$ is real, so $\\expval{p} = 0$ (Lesson 1.9).',
          '**Average of $p^2$.** $\\expval{p^2} = 2m\\expval{T} = 2m\\cdot\\dfrac{\\hbar^2}{2mb^2} = \\dfrac{\\hbar^2}{b^2}$.',
          '**Momentum spread.** $\\sigma_p^2 = \\expval{p^2} - \\expval{p}^2 = \\hbar^2/b^2$, so $\\sigma_p = \\hbar/b$.',
          '**The product.** $\\sigma_x\\sigma_p = \\tfrac{\\sqrt3}{2}\\,b\\cdot\\dfrac{\\hbar}{b} = \\tfrac{\\sqrt3}{2}\\,\\hbar = 0.87\\,\\hbar$.',
          '**Compare.** $0.87\\,\\hbar > 0.5\\,\\hbar$: the bound holds, with room to spare, because the wall state is not a Gaussian. Its sharp corner at the wall needs extra momentum spread, and its long tail adds position spread. Note that $b$ cancels: the product depends on the shape, not the size.'
        ],
        takeaway: 'To test the bound, get $\\sigma_x$ from $\\expval{x}$ and $\\expval{x^2}$, and $\\sigma_p$ from $\\expval{p}$ and $\\expval{p^2} = 2m\\expval{T}$. Rescaling a state never changes $\\sigma_x\\sigma_p$; only its shape does.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Confined electron', prompt: 'An electron is confined so that $\\sigma_x = 0.10$ nm. What is the smallest possible $\\sigma_p$, expressed as $\\sigma_pc$ in eV? Use $\\hbar c = 197.3$ eV·nm.', answer: 987, units: 'eV', hints: ['$\\sigma_pc \\ge \\hbar c/2\\sigma_x$.'], solution: '$\\sigma_pc \\ge \\dfrac{\\hbar c}{2\\sigma_x} = \\dfrac{197.3\\ \\text{eV·nm}}{0.20\\ \\text{nm}} = 987$ eV. For comparison, an electron with kinetic energy 1 eV has $pc \\approx 1000$ eV: the momentum spread of an atom-sized electron is as large as the momentum of an electron volt electron.' },
      { id: 'p2', level: 1, type: 'multi', tag: 'Allowed spreads', prompt: 'A state has $\\sigma_x = 1.0$ nm. Which values of $\\sigma_p$ are possible? Select all that apply.', choices: ['$0.2\\,\\hbar$ per nm', '$0.5\\,\\hbar$ per nm', '$0.8\\,\\hbar$ per nm', '$5\\,\\hbar$ per nm'], answer: [1, 2, 3], hints: ['The bound is $\\sigma_p \\ge \\hbar/2\\sigma_x$. There is no upper limit.'], solution: 'The bound requires $\\sigma_p \\ge \\hbar/(2 \\times 1.0\\ \\text{nm}) = 0.5\\,\\hbar$ per nm. A Gaussian has exactly $0.5$; other shapes have more, and a state can have as large a momentum spread as you like. Only $0.2\\,\\hbar$ per nm is impossible.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A thin layer', prompt: 'An electron in a thin semiconductor layer has a position spread $\\sigma_x = 2.0$ nm across the layer. What is the smallest possible average kinetic energy for motion across the layer, in meV? Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511$ MeV.', answer: 2.38, tol: 0.02, units: 'meV', hints: ['$\\expval{T} \\ge \\dfrac{\\hbar^2}{8m\\sigma_x^2} = \\dfrac{(\\hbar c)^2}{8\\,(m_ec^2)\\,\\sigma_x^2}$.'], solution: '$\\expval{T} \\ge \\dfrac{(197.3)^2}{8\\,(0.511\\times10^6)(2.0)^2}\\ \\text{eV} = 2.4\\times10^{-3}$ eV $= 2.4$ meV. Thermal energies at room temperature are about 25 meV, which is why such layers show their quantum effects most clearly when cold.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'A bacterium', prompt: 'A bacterium of mass $1.0\\times10^{-15}$ kg is located by a microscope to within $\\sigma_x = 10$ nm. What is the smallest possible spread of its velocity, in m/s? Use $\\hbar = 1.055\\times10^{-34}$ J·s.', answer: 5.3e-12, tol: 0.02, units: 'm/s', hints: ['$\\sigma_v = \\sigma_p/m \\ge \\hbar/2m\\sigma_x$.'], solution: '$\\sigma_v \\ge \\dfrac{1.055\\times10^{-34}}{2(1.0\\times10^{-15})(1.0\\times10^{-8})}\\ \\text{m/s} = 5.3\\times10^{-12}$ m/s, about 0.2 mm per year. Even for a living cell, a thousand times smaller than a grain of sand, the bound is utterly negligible.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'Minimum uncertainty', prompt: 'Which of these states have $\\sigma_x\\sigma_p = \\hbar/2$ exactly? Select all that apply.', choices: ['A Gaussian $e^{-(x - x_0)^2/4\\sigma^2}$, for any center $x_0$', 'A Gaussian times $e^{ik_0x}$', 'A Gaussian with a chirp, $e^{-x^2/4\\sigma^2}e^{i\\beta x^2}$ with $\\beta \\ne 0$', 'The wall state $x\\,e^{-x/b}$ on $x > 0$', '$e^{-x^2/2b^2}$', '$x\\,e^{-x^2/2b^2}$'], answer: [0, 1, 4], hints: ['Shifting in $x$ or multiplying by $e^{ik_0x}$ changes neither spread.', 'A chirp adds a local wave number $2\\beta x$ that varies across the packet.'], solution: 'Shifting a Gaussian or multiplying it by $e^{ik_0x}$ moves it in $x$ or in $k$ without changing either width, so (a) and (b) reach $\\hbar/2$, and $e^{-x^2/2b^2}$ is itself a Gaussian. The chirped Gaussian has the same $\\sigma_x$ but a larger $\\sigma_k$, so it lies above the bound. The wall state gives $0.87\\,\\hbar$ (the second worked example), and $x\\,e^{-x^2/2b^2}$ gives $\\tfrac32\\hbar$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Released from a tweezer', prompt: 'The atom of the first worked example ($m = 1.443\\times10^{-25}$ kg) is released with a Gaussian position spread $\\sigma_0 = 50$ nm. Using $\\sigma_x(t) = \\sigma_0\\sqrt{1 + (\\hbar t/2m\\sigma_0^2)^2}$, how long until its width has doubled, in microseconds? Use $\\hbar = 1.055\\times10^{-34}$ J·s.', answer: 11.85, tol: 0.02, units: 'μs', hints: ['Set $1 + (\\hbar t/2m\\sigma_0^2)^2 = 4$.', 'So $t = 2\\sqrt3\\,m\\sigma_0^2/\\hbar$.'], solution: 'Doubling needs $(\\hbar t/2m\\sigma_0^2)^2 = 3$, so $t = 2\\sqrt3\\,m\\sigma_0^2/\\hbar = \\dfrac{2(1.732)(1.443\\times10^{-25})(2.5\\times10^{-15})}{1.055\\times10^{-34}}\\ \\text{s} = 1.19\\times10^{-5}$ s, about 12 μs. Released atoms spread quickly on laboratory time scales, which experiments use to measure their momentum spread.' },
      { id: 'p7', level: 3, type: 'expr', tag: 'Approaching the bound', prompt: 'For the family $\\Psi = A\\,x^ke^{-x/b}$ on $x > 0$ ($k$ a positive integer), Lesson 1.8 found $\\sigma_x = \\tfrac12\\sqrt{2k + 1}\\,b$. Show that $\\expval{p^2} = \\hbar^2/\\big((2k - 1)\\,b^2\\big)$, and find $\\sigma_x\\sigma_p$ in units of $\\hbar$. Enter $\\sigma_x\\sigma_p/\\hbar$ in terms of `k`.', answer: 'sqrt((2*k+1)/(2*k-1))/2', vars: { k: [1, 6] }, placeholder: '...', hints: ['$\\expval{p^2} = \\hbar^2\\int|\\Psi\'|^2\\,\\dd x$, with $\\Psi\' = A\\,(kx^{k-1} - x^k/b)\\,e^{-x/b}$.', 'With $c = 2/b$, the ratio is $\\big[k^2I_{2k-2} - \\tfrac{2k}{b}I_{2k-1} + \\tfrac{1}{b^2}I_{2k}\\big]/I_{2k}$.'], solution: 'With $c = 2/b$ and $I_n = n!/c^{n+1}$: $\\dfrac{I_{2k-2}}{I_{2k}} = \\dfrac{c^2}{(2k)(2k - 1)}$ and $\\dfrac{I_{2k-1}}{I_{2k}} = \\dfrac{c}{2k}$. So $\\dfrac{\\expval{p^2}}{\\hbar^2} = \\dfrac{k^2c^2}{2k(2k - 1)} - \\dfrac{2k}{b}\\cdot\\dfrac{c}{2k} + \\dfrac{1}{b^2} = \\dfrac{2k}{(2k - 1)b^2} - \\dfrac{2}{b^2} + \\dfrac{1}{b^2} = \\dfrac{1}{(2k - 1)b^2}$. With $\\expval{p} = 0$, $\\sigma_p = \\hbar/(\\sqrt{2k - 1}\\,b)$, and $\\dfrac{\\sigma_x\\sigma_p}{\\hbar} = \\dfrac12\\sqrt{\\dfrac{2k + 1}{2k - 1}}$. For $k = 1$ this is $0.87$, as in the second worked example; for $k = 2$, $0.65$; and as $k$ grows it approaches $\\tfrac12$ from above, never below. Large $k$ makes the state smooth and nearly Gaussian around its peak.' },
      { id: 'p8', level: 3, type: 'open', tag: 'What the product ignores', prompt: 'Show that $\\sigma_x\\sigma_p$ does not change when a state is (a) shifted, $\\Psi(x) \\to \\Psi(x - a)$; (b) given a push, $\\Psi(x) \\to e^{iqx}\\Psi(x)$; (c) rescaled, $\\Psi(x) \\to \\sqrt s\\,\\Psi(sx)$ with $s > 0$. What does this say about which property of a state the product measures?', hints: ['(a) Substitute $u = x - a$ in each average.', '(b) $e^{iqx}$ leaves $|\\Psi|^2$ alone and adds $\\hbar q$ to $\\hat p$ acting on the state.', '(c) Substitute $u = sx$. How do $\\sigma_x$ and $\\sigma_p$ each change?'], solution: '(a) With $u = x - a$, $\\expval{x} \\to \\expval{x} + a$ and $\\expval{x^2} \\to \\expval{x^2} + 2a\\expval{x} + a^2$, so $\\sigma_x^2$ is unchanged; derivatives in $x$ and in $u$ agree, so $\\expval{p}$ and $\\expval{p^2}$ are unchanged. (b) $|\\Psi|^2$ is untouched, so $\\sigma_x$ is too. And $\\hat p(e^{iqx}\\Psi) = e^{iqx}(\\hat p + \\hbar q)\\Psi$, so every momentum result shifts by $\\hbar q$: $\\expval{p} \\to \\expval{p} + \\hbar q$, and $\\sigma_p$ is unchanged. (c) $\\sqrt s\\,\\Psi(sx)$ is normalized (substitute $u = sx$). Its positions are those of $\\Psi$ divided by $s$, so $\\sigma_x \\to \\sigma_x/s$; each derivative brings out a factor $s$, so $\\sigma_p \\to s\\,\\sigma_p$. The product is unchanged. Together: $\\sigma_x\\sigma_p$ ignores where a state is, how fast it moves, and how big it is. It measures only its shape, which is why the bound $\\hbar/2$, reached by the Gaussian, is a property of shapes.' }
    ],
    keyIdeas: [
      'Differentiating a packet multiplies each plane wave by its eigenvalue $\\hbar k$, so $\\sigma_p = \\hbar\\sigma_k$ and the Fourier bound becomes $\\sigma_x\\sigma_p \\ge \\hbar/2$. Gaussians reach it.',
      'The two spreads describe results on many identically prepared copies, with position measured on some and momentum on others. The bound holds before anything is measured; single readings can be arbitrarily sharp.',
      'Confinement costs energy: $\\expval{T} \\ge \\hbar^2/8m\\sigma_x^2$. That is electron volts for an electron in an atom and nothing measurable for a baseball.',
      'A narrow packet has a large velocity spread and spreads quickly: $\\sigma_x(t) = \\sigma_0\\sqrt{1 + (\\hbar t/2m\\sigma_0^2)^2}$ for a free Gaussian.'
    ],
    equations: [
      { label: 'Momentum and wave-number spreads', tex: '\\sigma_p = \\hbar\\,\\sigma_k' },
      { label: 'Uncertainty principle', tex: '\\sigma_x\\,\\sigma_p \\ge \\frac{\\hbar}{2}' },
      { label: 'Confinement energy', tex: '\\expval{T} \\ge \\frac{\\hbar^2}{8m\\sigma_x^2}' },
      { label: 'Spreading of a free Gaussian', tex: '\\sigma_x(t) = \\sigma_0\\sqrt{1 + \\Big(\\frac{\\hbar t}{2m\\sigma_0^2}\\Big)^2}' }
    ],
    terms: [
      { term: 'Uncertainty principle', def: 'The inequality $\\sigma_x\\sigma_p \\ge \\hbar/2$, satisfied by every quantum state.' },
      { term: 'Minimum-uncertainty state', def: 'A state with $\\sigma_x\\sigma_p = \\hbar/2$ exactly. In one dimension these are the Gaussians, with any center and any factor $e^{ik_0x}$.' },
      { term: 'Confinement energy', def: 'The kinetic energy a particle must have because it is localized: at least $\\hbar^2/8m\\sigma_x^2$.' },
      { term: 'Spreading', def: 'The growth of $\\sigma_x$ for a free packet, caused by its spread of velocities $\\sigma_p/m$.' }
    ],
    further: ['Lesson 2.13 derives the spreading of a free packet. Lesson 3.8 proves a general uncertainty principle for any two observables that do not commute.']
  });
})();
