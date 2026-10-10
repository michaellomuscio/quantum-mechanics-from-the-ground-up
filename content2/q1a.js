/* Part III · Unit 1 · The wave function, lessons 1.1 to 1.6 (edition 2).
   1.1 A particle that interferes        1.2 The wave function and the Born rule
   1.3 Meeting the Schrödinger equation   1.4 Testing a plane wave
   1.5 Normalization                       1.6 Why total probability stays at one
   Canvas helpers below are adapted from the edition-1 unit 1 file (content/u1.js). */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers ----------
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);
  // complex arithmetic on [re, im] pairs
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const cexp = a => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
  const csqrt = a => { const r = Math.hypot(a[0], a[1]), th = Math.atan2(a[1], a[0]); return [Math.sqrt(r) * Math.cos(th / 2), Math.sqrt(r) * Math.sin(th / 2)]; };
  // Free Gaussian packet, exact (hbar = m = 1): starts at x0 with width s (σ of |Ψ|²) and wave number k0.
  function freePacket(x, t, x0, s, k0) {
    const D = [1, t / (2 * s * s)], u = x - x0 - k0 * t;
    const ex = cdiv([-u * u / (4 * s * s), 0], D);
    const pre = cdiv([Math.pow(TAU * s * s, -0.25), 0], csqrt(D));
    return cmul(pre, cexp([ex[0], ex[1] + k0 * x - k0 * k0 * t / 2]));
  }
  // sample a complex function on a grid: { xs, re, im }
  function sampleC(f, a, b, n) {
    const xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) { const x = a + (b - a) * i / (n - 1), v = f(x); xs[i] = x; re[i] = v[0]; im[i] = v[1]; }
    return { xs: xs, re: re, im: im };
  }
  // Run the split-step solver once (hbar = m = 1) and keep frames, so a scene stays a pure function of its clock.
  // o: { xmin, xmax, n, dt, V, x0, sigma, k0, tmax, save, stride, cut, absorb }
  function runTDSE(o) {
    const sim = new QM.num.TDSE({ n: o.n || 1024, xmin: o.xmin, xmax: o.xmax, dt: o.dt || 0.02, absorb: o.absorb === undefined ? 0.1 : o.absorb, absorbStrength: 3, V: o.V || (() => 0) });
    sim.gaussian(o.x0, o.sigma, o.k0);
    const every = Math.max(1, Math.round((o.save || 0.05) / sim.dt)), stride = o.stride || 2, m = Math.floor(sim.n / stride), cut = o.cut || 0;
    const xs = new Float64Array(m), Vs = new Float64Array(m);
    for (let j = 0; j < m; j++) { xs[j] = sim.x[j * stride]; Vs[j] = sim.V[j * stride]; }
    const frames = [], steps = Math.ceil(o.tmax / sim.dt);
    for (let k = 0; k <= steps; k++) {
      if (k) sim.step(1);
      if (k % every) continue;
      const re = new Float32Array(m), im = new Float32Array(m);
      for (let j = 0; j < m; j++) { re[j] = sim.re[j * stride]; im[j] = sim.im[j * stride]; }
      const mo = sim.momentum();
      frames.push({ t: sim.t, re: re, im: im, x: sim.expX(), sx: sim.sigmaX(), p: mo.meanP, E: mo.kinetic + sim.expV(), PL: sim.prob(-1e9, cut), PR: sim.prob(cut, 1e9), norm: sim.norm() });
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
  // Far-field two-slit pattern with the doubleSlit sim's defaults (d = 0.4 μm, a = 0.08 μm, λ = 50 pm, L = 1 m); y in mm.
  const slitEnv = y => { const u = 1.6 * PI * y; return Math.abs(u) < 1e-9 ? 1 : Math.pow(Math.sin(u) / u, 2); };
  const twoSlit = y => 2 * slitEnv(y) * (1 + Math.cos(16 * PI * y));

  // =====================================================================================
  // 1.1  A particle that interferes
  // =====================================================================================
  QM.lesson({
    id: 'q1l1',
    title: 'A particle that interferes',
    hook: 'Single electrons build an interference pattern one dot at a time, and amplitudes that add before they are squared explain it.',
    objectives: [
      'Describe the single-electron two-slit experiment, and say which features are random and which are lawful.',
      'Explain why opening a second slit can lower the count at some points, using amplitudes that add before they are squared.',
      'Compute a two-path rate $P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\cos\\Delta\\phi$ and a fringe spacing $\\lambda L/d$ with $\\lambda = h/p$.',
      'Explain why recording which slit each electron passes removes the stripes.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.1', title: 'A particle that interferes', sub: 'Single electrons, two slits, and a pattern that ordinary probabilities cannot explain' },
        say: ['Welcome to Part Three, where the quantum mechanics begins.', 'We start with one experiment: electrons fired one at a time at a wall with two narrow slits.', 'What builds up on the screen behind the wall is the central puzzle of the subject.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The experiment: electrons through two slits, one at a time', 'Random arrivals, lawful patterns', 'Probabilities that refuse to add', 'Amplitudes: add the arrows, then square', 'Asking which slit, and what the answer costs'] },
        say: ['Here is the plan.', 'First, the experiment itself, run one electron at a time.', 'Then we separate what is random from what is lawful.', 'Next comes a test that ordinary particles fail: probabilities that refuse to add.', 'The repair uses a tool you already own, adding complex numbers as arrows. It also tells us exactly where the stripes fall.', 'Finally, we ask which slit each electron went through, and see what that question costs.'],
        hold: 1
      },
      {
        section: 'One electron at a time',
        // growth 4.3 and the hold after cue 4 put about 300 electrons on the screen at "a few hundred" and
        // 1,500 to 2,000 at "a few thousand" with recorded narration (about 0.84 of the estimated timing)
        show: { type: 'sim', title: 'Electrons arrive one at a time', sim: 'doubleSlit', rect: { x: 50, y: 140, w: 1180, h: 530 }, config: { idle: true, rate0: 0.5, growth: 4.3, maxN: 6000 }, cues: { 1: { restart: 1 }, 6: { theory: true } } },
        say: [
          'Here is the experiment, seen from above: a source on the left, a wall with two narrow slits, and a screen on the right.',
          'The source is so weak that only one electron is in the apparatus at a time. Watch the first few arrive.',
          'Each electron lands whole, as a single dot at a single place. Nothing about one arrival looks like a wave.',
          'Where will the next one land? Nobody can say. Electrons prepared in exactly the same way land in different places.'
        ]
      },
      {
        say: ['Now let it run. After a few hundred electrons, faint bands begin to show.'],
        hold: 2
      },
      {
        say: [
          'After a few thousand, the screen is striped: bright bands where many electrons land, and dark bands where almost none do.',
          'The counts on the right trace the same stripes. The purple curve is the prediction we will build in this lesson.'
        ]
      },
      {
        show: {
          type: 'cards', title: 'Random one at a time, lawful in bulk', cols: 3,
          cards: [
            { k: '01 · Random', head: 'Each arrival', body: 'No known way of preparing the electrons tells you where the next one will land.', at: 1 },
            { k: '02 · Lawful', head: 'The pattern', body: 'The fraction of many electrons that lands in any strip of the screen is fixed, and it can be computed.', at: 2 },
            { k: '03 · Alone', head: 'Not a crowd effect', body: 'The stripes form with one electron in the apparatus at a time, so they cannot come from electrons pushing on each other.', at: 3 }
          ]
        },
        say: [
          'Two facts sit side by side here.',
          'Single arrivals are random. The theory predicts only probabilities, never where one particular electron will land.',
          'Yet the pattern is lawful. As in Part One, a probability is a fraction over many trials, and the fraction landing in each strip of the screen is fixed.',
          'And it is not a crowd effect: the stripes form with one electron at a time. Neutrons, atoms, and large molecules make the same kind of stripes.'
        ]
      },
      {
        section: 'Probabilities do not add',
        show: {
          type: 'canvas', title: 'Opening a second slit can remove electrons',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(140, 170, 700, 380, [-0.5, 0.5], [0, 4.25]);
            g.grid(F, { yticks: [0, 1, 2, 3, 4], ylabels: false, xticks: [-0.5, -0.25, 0, 0.25, 0.5] });
            g.text('position on the screen (mm)', F.x + F.w, F.y + F.h + 46, { font: 'heading', size: 18, color: c.fg2, align: 'right' });
            g.text('arrivals per unit length', F.x, F.y - 22, { font: 'heading', size: 18, color: c.fg2 });
            const sw = k => (s.cue < k ? 0 : g.U.easeInOut((s.T - s.cues[k]) / 1.1));
            if (sw(1) > 0) g.fn(F, slitEnv, { color: c.teal, width: 3, upto: sw(1) });
            if (sw(2) > 0) g.fn(F, slitEnv, { color: c.coral, width: 2.5, upto: sw(2) });
            if (sw(3) > 0) g.fn(F, y => 2 * slitEnv(y), { color: c.fg3, width: 2.5, upto: sw(3) });
            if (sw(4) > 0) g.fn(F, twoSlit, { color: c.purple, width: 3, upto: sw(4), n: 900 });
            const L = [['P_1', 'top slit only', c.teal, 1], ['P_2', 'bottom slit only', c.coral, 2], ['P_1 + P_2', 'if each electron used one slit', c.fg3, 3], ['P_{12}', 'both slits open', c.purple, 4]];
            L.forEach(([tx, txt, col, k], i) => {
              const a = g.alpha(s, k);
              const y = 230 + 82 * i;
              g.line(890, y, 926, y, { color: col, width: 4, alpha: a });
              g.tex('lg' + i, tx, 942, y - 12, { size: 26, color: col, anchor: 'w', alpha: a });
              g.text(txt, 942, y + 18, { font: 'body', size: 18, color: c.fg2, alpha: a });
            });
            const a5 = g.alpha(s, 5, 0.6);
            if (a5 > 0) {
              const y0 = 1 / 16;
              g.line(F.X(y0), F.Y(0), F.X(y0), F.Y(2 * slitEnv(y0)), { color: c.gold, width: 2, alpha: a5 });
              g.dot(F.X(y0), F.Y(0), { r: 8, color: c.gold, alpha: a5 });
              g.dot(F.X(y0), F.Y(2 * slitEnv(y0)), { r: 6, color: c.gold, alpha: a5 });
              g.md('gp', 'At the gold point: one slit open, electrons arrive. Both open: almost none.', 640, 640, { size: 24, color: c.gold, alpha: a5 });
            }
          }
        },
        say: [
          'Now a test that ordinary particles fail.',
          'Cover the bottom slit. The electrons pile up in one broad band, the teal curve. Call this distribution P one.',
          'Cover the top slit instead, and you get P two, in coral: the same band, shifted by a distance too small to see here.',
          'If each electron went through one slit or the other, like a tiny bullet, opening both would simply add the two bands. That sum is the gray curve.'
        ]
      },
      {
        say: [
          'Here is what actually happens with both slits open: the purple stripes.',
          'Look at the gold point. With one slit open, electrons arrive there. Open the second slit, and they almost stop arriving.'
        ],
        hold: 1,
        ask: { q: 'At the gold point, $P_1$ and $P_2$ are both positive, yet with both slits open almost no electrons arrive. What must the quantities we combine for the two slits be able to do?', choices: ['Add up, like any two probabilities', 'Cancel each other, so they must carry a sign or a phase', 'Depend on how many electrons are in the apparatus at once', 'Nothing special: dark stripes come from electrons colliding'], answer: 1, explain: 'Two positive numbers cannot add to zero. Whatever we combine for the two slits must be able to cancel. Complex numbers can: two arrows pointing in opposite directions add to nothing. The stripes form one electron at a time, so collisions play no part.' }
      },
      {
        section: 'Amplitudes add',
        show: {
          type: 'canvas', title: 'Recall: two complex numbers add like arrows',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const cx = 330, cy = 405, u = 112;
            const X = a => cx + a * u, Y = b => cy - b * u;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            g.line(cx - 2.3 * u, cy, cx + 2.3 * u, cy, { color: c.axis, width: 1.5, alpha: a0 });
            g.line(cx, cy + 2.15 * u, cx, cy - 2.15 * u, { color: c.axis, width: 1.5, alpha: a0 });
            g.text('Re', cx + 2.3 * u, cy + 22, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            g.text('Im', cx + 10, cy - 2.1 * u, { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
            const phi1 = 0.25, t2 = since(s, 2);
            const dphi = t2 < 0 ? 1.15 : 1.15 + 0.55 * t2;
            const z1 = [Math.cos(phi1), Math.sin(phi1)], z2 = [Math.cos(phi1 + dphi), Math.sin(phi1 + dphi)];
            const zs = [z1[0] + z2[0], z1[1] + z2[1]];
            if (a1 > 0 && Math.hypot(zs[0], zs[1]) > 0.03) g.arrow(X(0), Y(0), X(zs[0]), Y(zs[1]), { color: c.gold, width: 6, head: 20, alpha: a1 });
            g.arrow(X(0), Y(0), X(z1[0]), Y(z1[1]), { color: c.purple, width: 4, head: 16, alpha: a0 });
            g.arrow(X(z1[0]), Y(z1[1]), X(zs[0]), Y(zs[1]), { color: c.teal, width: 4, head: 16, alpha: a0 });
            g.tex('z1', 'z_1', X(z1[0] / 2) + 6, Y(z1[1] / 2) + 22, { size: 26, color: c.purple, alpha: a0 });
            g.tex('z2', 'z_2', X(z1[0] + z2[0] / 2) + 22, Y(z1[1] + z2[1] / 2) - 8, { size: 26, color: c.teal, alpha: a0 });
            const zl = Math.hypot(zs[0], zs[1]);
            if (zl > 0.35) {
              const side = (zs[0] * z1[1] - zs[1] * z1[0]) < 0 ? 1 : -1, nx = -side * zs[1] / zl, ny = side * zs[0] / zl;
              g.tex('zs', 'z_1 + z_2', X(zs[0] / 2 + 0.34 * nx), Y(zs[1] / 2 + 0.34 * ny), { size: 26, color: c.gold, alpha: a1 * g.clamp((zl - 0.35) / 0.25, 0, 1) });
            }
            // squared length against the angle between the arrows
            const G = g.frame(700, 205, 470, 330, [0, TAU], [0, 4.4]);
            if (a2 > 0) {
              ctx.save(); ctx.globalAlpha = a2;
              g.grid(G, { yticks: [0, 1, 2, 3, 4], xticks: g.P.piTicks(0, TAU, 2), fmtX: g.P.fmtPi(2) });
              ctx.restore();
              g.fn(G, x => 2 + 2 * Math.cos(x), { color: c.purple, width: 3, alpha: a2 });
              const dm = ((dphi % TAU) + TAU) % TAU, val = 2 + 2 * Math.cos(dm);
              g.vline(G, dm, { color: c.gold, width: 1.5, alpha: a2 });
              g.dot(G.X(dm), G.Y(val), { r: 8, color: c.gold, alpha: a2 });
              g.text('angle between the arrows', G.x + G.w, G.y + G.h + 44, { font: 'heading', size: 18, color: c.fg2, align: 'right', alpha: a2 });
              g.tex('ylab', '|z_1 + z_2|^2', G.x, G.y - 26, { size: 24, color: c.fg2, anchor: 'w', alpha: a2 });
              g.text('= ' + val.toFixed(2), G.x + 150, G.y - 26, { font: 'mono', size: 22, color: c.gold, alpha: a2 });
            }
            if (a3 > 0) {
              g.tex('mx', '(1 + 1)^2 = 4', G.X(TAU) - 12, G.Y(4) - 22, { size: 22, color: c.fg, anchor: 'e', alpha: a3 });
              g.tex('mn', '(1 - 1)^2 = 0', G.X(PI), G.Y(1.3), { size: 22, color: c.fg, alpha: a3 });
            }
            if (a4 > 0) {
              g.hline(G, 2, { color: c.fg2, width: 2, alpha: a4 });
              g.tex('avg', '|z_1|^2 + |z_2|^2 = 2', G.X(1.55 * PI), G.Y(2) - 22, { size: 22, color: c.fg2, alpha: a4 });
            }
          }
        },
        say: [
          'Part One gave us the tool we need. Recall from the lesson on waves as rotating arrows how two complex numbers add.',
          'Draw one as a purple arrow and the other as a teal arrow starting at its tip. Their sum is the gold arrow.',
          'Now turn the teal arrow while keeping its length fixed. The gold arrow grows and shrinks with the angle between the two.',
          'Pointing the same way, the lengths add. Pointing in opposite directions, they cancel, and two equal arrows add to nothing.',
          'So the squared length of the sum swings above and below the sum of the squared lengths, the gray line.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The squared length of a sum, step by step', size: 'sm',
          lines: [
            { tex: 'z_1 = A\\,e^{i\\phi_1}, \\qquad z_2 = B\\,e^{i\\phi_2}', note: 'polar form: lengths $A, B$; angles $\\phi_1, \\phi_2$ (M1.3)', at: 1 },
            { tex: '|z_1 + z_2|^2 = (z_1 + z_2)(z_1 + z_2)^* = |z_1|^2 + |z_2|^2 + z_1^*z_2 + z_1z_2^*', note: '$|z|^2 = zz^*$ (M1.2); expand', at: 2 },
            { tex: 'z_1^*z_2 = AB\\,e^{i(\\phi_2 - \\phi_1)}, \\qquad z_1z_2^* = \\big(z_1^*z_2\\big)^*', note: 'conjugating flips the sign of an angle', at: 3 },
            { tex: 'z_1^*z_2 + z_1z_2^* = 2\\operatorname{Re}\\big(z_1^*z_2\\big) = 2AB\\cos(\\phi_2 - \\phi_1)', note: '$w + w^* = 2\\operatorname{Re} w$; Euler', at: 4 },
            { tex: '|z_1 + z_2|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi, \\qquad \\Delta\\phi = \\phi_2 - \\phi_1', at: 5, box: true }
          ]
        },
        say: [
          'Here is the same fact in symbols, as you met it in Part One.',
          'Write the two numbers in polar form, with lengths A and B and angles phi one and phi two.',
          'The squared length of a complex number is the number times its conjugate. For the sum, this expands into four terms; the first two are A squared and B squared.',
          'Conjugating z one flips the sign of its angle, so z one star times z two is A B times e to the i, phi two minus phi one. The other cross term is its conjugate.',
          'A number plus its conjugate is twice its real part. By Euler’s formula, that is two A B times the cosine of phi two minus phi one, which we call delta phi.',
          'So the squared length is A squared plus B squared, plus a cross term that can be positive or negative.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'The rule for two slits',
          lines: [
            { tex: '\\psi_1(y), \\ \\psi_2(y)', note: 'a complex amplitude from each slit, at each point $y$ of the screen', at: 1 },
            { tex: 'P_1 = |\\psi_1|^2, \\qquad P_2 = |\\psi_2|^2', note: 'one slit open at a time', at: 2 },
            { tex: 'P_{12} = |\\psi_1 + \\psi_2|^2', note: 'both open: add the amplitudes, then square', at: 3 },
            { tex: 'P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\,\\cos\\Delta\\phi', note: 'the cross term is interference', at: 4, box: true }
          ]
        },
        say: [
          'Quantum mechanics turns this into the rule for the slits.',
          'At each landing point y, each slit contributes a complex number called an amplitude: psi one for the top slit, psi two for the bottom.',
          'With one slit open, the chance of landing near y is the absolute square of that amplitude. That gives P one and P two.',
          'With both slits open, we add the two amplitudes first, and then square the sum.',
          'The previous step, with lengths equal to the square roots of P one and P two, gives the boxed formula. The cross term is the interference.',
          'In words: for alternatives that nobody can tell apart, add the amplitudes, not the probabilities.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Where the stripes fall',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const wx = 210, sx = 680, cy0 = 410, half = 80, gap = 10;
            const y1 = cy0 - half, y2 = cy0 + half;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            g.line(wx, 180, wx, y1 - gap, { color: c.potentialLine, width: 7, alpha: a0 });
            g.line(wx, y1 + gap, wx, y2 - gap, { color: c.potentialLine, width: 7, alpha: a0 });
            g.line(wx, y2 + gap, wx, 640, { color: c.potentialLine, width: 7, alpha: a0 });
            g.line(sx, 180, sx, 640, { color: c.fg2, width: 3, alpha: a0 });
            g.text('slits', wx, 160, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            g.text('screen', sx, 160, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            g.line(wx + 8, cy0, sx - 4, cy0, { color: c.fg3, width: 1, alpha: 0.45 * a0 });
            const t1 = Math.max(0, since(s, 1));
            const yp = cy0 - (150 + 55 * Math.sin(0.45 * t1));
            const r1 = Math.hypot(sx - wx, yp - y1), r2 = Math.hypot(sx - wx, yp - y2);
            g.line(wx, y1, sx, yp, { color: c.teal, width: 3, alpha: a0 });
            g.line(wx, y2, sx, yp, { color: c.coral, width: 3, alpha: a0 });
            g.dot(sx, yp, { r: 8, color: c.fg, alpha: a0 });
            g.tex('r1', 'r_1', (wx + sx) / 2 - 10, (y1 + yp) / 2 - 22, { size: 26, color: c.teal, alpha: a0 });
            g.tex('r2', 'r_2', (wx + sx) / 2 + 30, (y2 + yp) / 2 + 26, { size: 26, color: c.coral, alpha: a0 });
            // the extra path of the lower ray: the part of r2 farther than r1 from the point
            if (a1 > 0) {
              const ux = (sx - wx) / r2, uy = (yp - y2) / r2, ex = wx + (r2 - r1) * ux, ey = y2 + (r2 - r1) * uy;
              const th1 = Math.atan2(y1 - yp, wx - sx), th2 = Math.atan2(ey - yp, ex - sx);
              ctx.save(); ctx.globalAlpha = 0.6 * a1; ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.arc(sx, yp, r1, Math.min(th1, th2), Math.max(th1, th2)); ctx.stroke(); ctx.restore();
              g.line(wx, y2, ex, ey, { color: c.gold, width: 6, alpha: a1 });
              g.text('extra path', ex + 14, ey + 24, { font: 'mono', size: 16, color: c.gold, alpha: a1 });
            }
            // d, L, y
            g.line(wx - 34, y1, wx - 34, y2, { color: c.fg2, width: 1.5, alpha: a2 });
            g.tex('dl', 'd', wx - 54, cy0, { size: 26, color: c.fg2, alpha: a2 });
            g.line(wx, 662, sx, 662, { color: c.fg2, width: 1.5, alpha: a2 });
            g.tex('Ll', 'L', (wx + sx) / 2, 646, { size: 24, color: c.fg2, alpha: a2 });
            g.line(sx + 26, cy0, sx + 26, yp, { color: c.fg2, width: 1.5, alpha: a2 });
            g.line(sx + 18, cy0, sx + 34, cy0, { color: c.fg2, width: 1.5, alpha: a2 });
            g.tex('yl', 'y', sx + 46, (cy0 + yp) / 2, { size: 26, color: c.fg2, alpha: a2 });
            // the formulas
            g.tex('f1', '\\Delta\\phi = 2\\pi\\,\\dfrac{r_2 - r_1}{\\lambda}', 1000, 230, { size: 32, alpha: a1 });
            g.tex('f2', 'r_2 - r_1 \\approx \\dfrac{d\\,y}{L}', 1000, 335, { size: 32, alpha: a2 });
            g.text('for a distant screen (P.2)', 1000, 385, { font: 'body', size: 18, color: c.fg3, align: 'center', alpha: a2 });
            g.tex('f3', '\\text{bright: } \\dfrac{d\\,y}{L} = 0,\\ \\lambda,\\ 2\\lambda,\\ \\dots', 1000, 450, { size: 28, alpha: a3 });
            g.tex('f4', '\\Delta y = \\dfrac{\\lambda L}{d}', 1000, 530, { size: 36, color: c.gold, alpha: a3 });
            g.tex('f5', '\\lambda = \\dfrac{h}{p}', 1000, 615, { size: 32, alpha: a4 });
            g.text('de Broglie (P.3)', 1120, 612, { font: 'body', size: 18, color: c.fg3, alpha: a4 });
          }
        },
        say: [
          'Where do the stripes fall? The angle between the two amplitudes comes from the two path lengths.',
          'The paths from the two slits to a point on the screen have lengths r one and r two. Each wavelength of extra path, the gold piece, adds one full turn.',
          'Recall from Part Two that for a distant screen the extra path is d times y over L, with d the slit separation and L the distance to the screen.',
          'Bright stripes need a whole number of wavelengths of extra path, so neighboring bright stripes are lambda L over d apart.',
          'And for an electron, lambda is the de Broglie wavelength: Planck’s constant over the momentum.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The numbers in the experiment you watched', size: 'sm',
          lines: [
            { tex: '\\lambda = 50\\ \\text{pm}, \\qquad d = 0.40\\ \\mu\\text{m}, \\qquad L = 1.0\\ \\text{m}', at: 1 },
            { tex: '\\Delta y = \\frac{\\lambda L}{d} = \\frac{(50\\times10^{-12}\\ \\text{m})(1.0\\ \\text{m})}{0.40\\times10^{-6}\\ \\text{m}} = 1.25\\times10^{-4}\\ \\text{m}', note: 'substitute', at: 2 },
            { tex: '\\Delta y = 0.125\\ \\text{mm}', note: 'an eighth of a millimeter', at: 3, box: true },
            { tex: 'K = \\frac{p^2}{2m} = \\frac{(hc/\\lambda)^2}{2mc^2} = \\frac{(24\\,800\\ \\text{eV})^2}{2\\,(511\\,000\\ \\text{eV})} \\approx 600\\ \\text{eV}', note: '$hc = 1240$ eV·nm', at: 4 }
          ]
        },
        say: [
          'Now the numbers from the simulation you just watched.',
          'The wavelength is fifty picometers, the slits are zero point four micrometers apart, and the screen is one meter away.',
          'Lambda L over d is fifty times ten to the minus twelve meters, times one meter, over zero point four times ten to the minus six meters.',
          'That is an eighth of a millimeter: tiny, but easy for a good detector to resolve.',
          'The electrons’ energy follows from the momentum, h over lambda. The kinetic energy, p squared over two m, is about six hundred electron volts.'
        ]
      },
      {
        section: 'Which slit?',
        show: { type: 'sim', title: 'Watching the slits', sim: 'doubleSlit', rect: { x: 50, y: 140, w: 1180, h: 530 }, config: { detector: true, sharpness: 1, idle: true, rate0: 1.5, growth: 1.7, maxN: 6000 }, cues: { 2: { restart: 2 }, 3: { compare: true } } },
        say: [
          'Now ask the obvious question. Which slit did each electron go through?',
          'Put a detector beside each slit, shown in teal and coral. Each one records an electron passing, without stopping it.'
        ],
        ask: { q: 'Detectors at the slits now record which slit each electron passes, without stopping it. What builds up on the screen?', choices: ['The same stripes as before', 'The same stripes, shifted by half a stripe', 'The smooth sum $P_1 + P_2$, with no stripes', 'Nothing: detected electrons never reach the screen'], answer: 2, explain: 'Once the path is recorded, the two alternatives can be told apart, so their probabilities add instead of their amplitudes. Each electron contributes to $P_1$ or to $P_2$, and the screen shows the smooth sum.' }
      },
      {
        say: [
          'The detectors fire one at a time, at one slit or the other, never both. Each dot is colored by the slit where its electron was seen.',
          'And the stripes are gone. The screen fills in smoothly, matching the gray curve, P one plus P two.',
          'It does not matter whether anyone reads the detectors. The record only has to exist.',
          'In words: once the alternatives can be told apart, their probabilities add, and the interference term disappears.',
          'What a single electron does between source and screen is still debated, and Unit 8 returns to it. The statistics, and this rule, are not in doubt.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Single arrivals are random; the pattern built from many arrivals is lawful.',
            'Opening a second slit can remove electrons from a point, so the probabilities for two slits do not simply add.',
            'Each slit contributes a complex amplitude. Add the amplitudes, then square: $P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\cos\\Delta\\phi$.',
            'Bright stripes are $\\lambda L/d$ apart, with $\\lambda = h/p$. A record of the path removes the cross term.'
          ]
        },
        say: [
          'To recap.',
          'Single arrivals are random, but the pattern built from many arrivals is lawful.',
          'Opening a second slit can remove electrons from a point, so probabilities for the two slits do not simply add.',
          'Each slit contributes a complex amplitude. We add the amplitudes and then square, which produces the interference term.',
          'Stripes are lambda L over d apart, and a record of the path removes them. Next, the amplitude becomes a whole function: the wave function.'
        ]
      }
    ],
    explore: [
      {
        sim: 'doubleSlit', title: 'Electrons through two slits',
        config: { rate: 3, theory: true },
        intro: 'Electrons leave the source one at a time and pass two slits a distance $d$ apart; the screen is $L = 1$ m beyond them. The middle panel shows the screen face on. The right panel counts arrivals by height, with the prediction $|\\psi_1 + \\psi_2|^2$ in purple and, if you switch it on, the no-interference sum $P_1 + P_2$ in gray. Changing a setting clears the screen.',
        tasks: [
          'At about 3 electrons per second, watch single arrivals. Before you raise the rate, predict whether any part of the central region will stay nearly empty. Then raise the rate to about 500 per second and compare the counts with the purple curve.',
          'The **fringe spacing** readout is $\\lambda L/d$. Predict the spacing for $d = 0.80\\ \\mu$m with $\\lambda = 50$ pm, then set it and check. Then predict what doubling $\\lambda$ would do instead.',
          'Watch the **electron energy** readout. Predict the factor by which the energy changes when you halve the wavelength from 50 pm to 25 pm, then try it. (Recall $K = p^2/2m$ and $p = h/\\lambda$.)',
          'Under **Slits open**, choose **Top only** and predict the shape first. Then switch back to **Both** with the gray curve on, and find a height on the screen that gets electrons with one slit open but almost none with both.',
          'Turn on the which-path detector at sharpness 1 and compare the counts with the gray curve. Then lower the sharpness slowly and watch the **fringe visibility** readout: a detector that only partly tells the slits apart leaves fainter stripes.'
        ]
      }
    ],
    examples: [
      {
        title: 'Stripes from 1.5 keV electrons',
        prompt: 'Electrons with kinetic energy $K = 1.50$ keV pass two slits $d = 0.300\\ \\mu$m apart and land on a screen $L = 1.20$ m away. Find (a) their de Broglie wavelength, (b) the spacing of the bright stripes, and (c) how far the tenth bright stripe from the center moves if the electron energy drifts up by 1 percent. Use $hc = 1240$ eV·nm and $m_ec^2 = 511$ keV.',
        steps: [
          '**Momentum, in energy units.** $K$ is far below $m_ec^2$, so $p = \\sqrt{2mK}$ is accurate. Multiply by $c$: $pc = \\sqrt{2(m_ec^2)K} = \\sqrt{2(511\\,000)(1500)}\\ \\text{eV} = 3.92\\times10^4$ eV.',
          '**Wavelength.** $\\lambda = \\dfrac{h}{p} = \\dfrac{hc}{pc} = \\dfrac{1240\\ \\text{eV·nm}}{3.92\\times10^4\\ \\text{eV}} = 0.0317\\ \\text{nm} = 31.7$ pm.',
          '**Stripe spacing.** $\\Delta y = \\dfrac{\\lambda L}{d} = \\dfrac{(31.7\\times10^{-12}\\ \\text{m})(1.20\\ \\text{m})}{0.300\\times10^{-6}\\ \\text{m}} = 1.27\\times10^{-4}$ m $= 0.127$ mm.',
          '**The tenth stripe.** Bright stripes sit at $y_n = n\\,\\Delta y$, so the tenth is at $y_{10} = 10\\,(0.127\\ \\text{mm}) = 1.27$ mm from the center.',
          '**How $\\lambda$ depends on $K$.** Write $\\lambda = C\\,K^{-1/2}$ with $C = hc/\\sqrt{2m_ec^2}$. Then $\\dfrac{\\dd\\lambda}{\\dd K} = -\\dfrac12\\,C\\,K^{-3/2} = -\\dfrac{\\lambda}{2K}$, so $\\dfrac{\\dd\\lambda}{\\lambda} = -\\dfrac12\\,\\dfrac{\\dd K}{K}$.',
          '**Apply the drift.** A 1 percent rise in $K$ shrinks $\\lambda$, and with it every $y_n = n\\lambda L/d$, by about 0.5 percent. The tenth stripe moves inward by $0.005 \\times 1.27\\ \\text{mm} = 0.0063$ mm, about 6 micrometers.',
          '**Check.** The central stripe ($n = 0$) does not move at all, and the shift grows in proportion to $n$. If the energy wanders, the outer stripes blur first, which is why such experiments need a steady accelerating voltage.'
        ],
        takeaway: 'The de Broglie wavelength is quickest in energy units, $\\lambda = hc/\\sqrt{2(mc^2)K}$. Because $\\lambda \\propto K^{-1/2}$, a small relative change in energy moves every stripe by minus half that relative change, times its distance from the center.'
      },
      {
        title: 'Where opening a slit removes electrons',
        prompt: 'A small detector sits on the screen. With only the top slit open it counts 225 electrons per minute; with only the bottom slit open, 64 per minute. Over the few stripes we look at, these two rates hardly change. Now both slits are open, and the detector is moved slowly across one stripe. (a) What does it count at the darkest point? (b) Over what fraction of the stripe does it count fewer electrons than with the top slit alone? (c) What is the average count over the stripe?',
        steps: [
          '**Amplitude sizes.** Rates are absolute squares of amplitudes, so in units where the rate is $|\\psi|^2$ per minute, $|\\psi_1| = \\sqrt{225} = 15$ and $|\\psi_2| = \\sqrt{64} = 8$.',
          '**The rate across a stripe.** $P_{12} = 225 + 64 + 2(15)(8)\\cos\\Delta\\phi = 289 + 240\\cos\\Delta\\phi$, and $\\Delta\\phi$ grows steadily through one full turn across the stripe.',
          '**(a) Darkest point.** There $\\cos\\Delta\\phi = -1$, so $P_{12} = 289 - 240 = 49$ per minute, which is $(15 - 8)^2$. Opening the bottom slit, which alone sends 64 per minute here, has cut the count from 225 to 49.',
          '**(b) When is the count below 225?** We need $289 + 240\\cos\\Delta\\phi < 225$, that is, $\\cos\\Delta\\phi < -\\dfrac{64}{240} = -0.267$.',
          '**Measure the angles.** $\\cos\\theta = -0.267$ at $\\theta = 1.84$ rad, so the condition holds for $1.84 < \\Delta\\phi < 2\\pi - 1.84$, a range of $2\\pi - 2(1.84) = 2.60$ rad.',
          '**Fraction of the stripe.** Since $\\Delta\\phi$ grows steadily, the fraction is $\\dfrac{2.60}{2\\pi} = 0.41$. On about 41 percent of each stripe, opening the second slit removes electrons.',
          '**(c) Average.** Over a full turn $\\cos\\Delta\\phi$ averages to zero, so the average rate is $289 = 225 + 64$ per minute. Interference moves arrivals around; it does not change their total.'
        ],
        takeaway: 'Work with amplitude sizes, the square roots of rates, and turn every question about a stripe into a question about the angle $\\Delta\\phi$, which grows steadily across it. Interference moves arrivals from dark places to bright ones without changing the average.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Random or lawful', prompt: 'In the single-electron two-slit experiment with no detectors at the slits, which of these does quantum mechanics predict? Select all that apply.', choices: ['Where the next electron will land', 'The fraction of many electrons that land in a given strip of the screen', 'The spacing between bright stripes', 'Which slit a particular electron went through', 'That the stripes disappear when a reliable which-path detector is added'], answer: [1, 2, 4], hints: ['The theory gives probabilities. Ask which choices are statements about the distribution of many arrivals.'], solution: 'The theory predicts the distribution $|\\psi_1 + \\psi_2|^2$, so it predicts fractions of many electrons (b), the stripe spacing $\\lambda L/d$ (c), and the loss of stripes when the path is recorded (e). It does not predict where one electron lands (a). With no record of the path, the theory supplies no answer to which slit an electron used (d): the stripes themselves require both amplitudes to contribute.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Stripe spacing', prompt: 'Electrons with de Broglie wavelength 40 pm pass two slits 0.50 μm apart, and the screen is 1.2 m away. What is the spacing between bright stripes, in millimeters?', answer: 0.096, units: 'mm', hints: ['Use $\\Delta y = \\lambda L/d$ with everything in meters.'], solution: '$\\Delta y = \\dfrac{\\lambda L}{d} = \\dfrac{(40\\times10^{-12}\\ \\text{m})(1.2\\ \\text{m})}{0.50\\times10^{-6}\\ \\text{m}} = 9.6\\times10^{-5}$ m $= 0.096$ mm, a little under a tenth of a millimeter.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Moving the slits apart', prompt: 'The slit separation $d$ is doubled while everything else stays the same. What happens to the spacing between bright stripes?', choices: ['It doubles', 'It halves', 'It stays the same', 'It becomes four times larger'], answer: 1, why: ['The spacing is $\\lambda L/d$, and $d$ is in the denominator.', '$\\Delta y = \\lambda L/d$, so doubling $d$ halves $\\Delta y$.', 'The extra path $dy/L$ depends on $d$, so the stripes move.', 'Nothing in $\\lambda L/d$ is squared.'], hints: ['Look at where $d$ sits in $\\Delta y = \\lambda L/d$.'], solution: '$\\Delta y = \\lambda L/d$, so doubling $d$ halves the spacing. The extra path $dy/L$ grows twice as fast with $y$, so each wavelength of extra path is reached in half the distance.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'de Broglie wavelength', prompt: 'Electrons are accelerated from rest through 340 V, so each gains 340 eV of kinetic energy. Find their de Broglie wavelength in picometers. Use $hc = 1240$ eV·nm and $m_ec^2 = 0.511$ MeV.', answer: 66.5, units: 'pm', hints: ['In energy units, $pc = \\sqrt{2(m_ec^2)K}$.', 'Then $\\lambda = hc/(pc)$.'], solution: '$pc = \\sqrt{2(0.511\\times10^6\\ \\text{eV})(340\\ \\text{eV})} = \\sqrt{3.475\\times10^8}\\ \\text{eV} = 1.864\\times10^4$ eV. Then $\\lambda = \\dfrac{1240\\ \\text{eV·nm}}{1.864\\times10^4\\ \\text{eV}} = 0.0665$ nm $= 66.5$ pm, smaller than an atom.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Two rates at one point', prompt: 'At one point on the screen a detector counts 90 electrons per minute with only the top slit open, and 40 per minute with only the bottom slit open. With both open, the phase difference there is $\\Delta\\phi = \\pi/3$. What count rate do you expect, per minute?', answer: 190, units: 'per minute', hints: ['Use $P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\cos\\Delta\\phi$.', '$\\sqrt{90 \\cdot 40} = 60$ and $\\cos(\\pi/3) = \\tfrac12$.'], solution: '$P_{12} = 90 + 40 + 2\\sqrt{90 \\cdot 40}\\,\\cos\\dfrac{\\pi}{3} = 130 + 2(60)\\left(\\tfrac12\\right) = 190$ per minute. That is more than the 130 the two slits give separately: this point lies on the bright side of a stripe.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Reading the phase from counts', prompt: 'At one point on the screen a detector counts 49 electrons per minute with only the top slit open, and 25 per minute with only the bottom slit open. With both slits open it counts 32 per minute. What is $\\cos\\Delta\\phi$ at that point?', answer: -0.6, tolAbs: 0.005, hints: ['Use $P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\cos\\Delta\\phi$ and solve for the cosine.', '$\\sqrt{49 \\cdot 25} = 35$, so $P_{12} = 74 + 70\\cos\\Delta\\phi$.'], solution: 'Here $\\sqrt{P_1P_2} = \\sqrt{49 \\cdot 25} = 7 \\cdot 5 = 35$, so $P_{12} = 49 + 25 + 2(35)\\cos\\Delta\\phi = 74 + 70\\cos\\Delta\\phi$. Setting this equal to 32 gives $70\\cos\\Delta\\phi = 32 - 74 = -42$, so $\\cos\\Delta\\phi = -0.6$. The point lies on the dark side of a stripe: fewer electrons arrive than the 74 per minute the two slits give separately. Check: $74 + 70(-0.6) = 74 - 42 = 32$.' },
      { id: 'p7', level: 2, type: 'choice', tag: 'A record nobody reads', prompt: 'Detectors at the slits record which slit each electron passes, without stopping it, but nobody ever looks at the records. What builds up on the screen?', choices: ['The usual stripes, because nobody knows the paths', 'No stripes: the smooth sum $P_1 + P_2$', 'Stripes shifted by half a stripe', 'Nothing reaches the screen'], answer: 1, why: ['Knowledge in someone’s head is not what matters; the existence of the record is.', 'A record that can tell the paths apart makes the alternatives distinguishable, so probabilities add.', 'A half-stripe shift needs an extra phase of $\\pi$ between the amplitudes, not a record.', 'The detectors record the electrons without stopping them.'], hints: ['The rule depends on whether the alternatives can be told apart, not on whether someone does tell them apart.'], solution: 'The smooth sum $P_1 + P_2$. Once a record that distinguishes the two paths exists, the alternatives are distinguishable, so their probabilities add and the interference term is gone. Whether anyone reads the record makes no difference to the screen.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Working backward', prompt: 'Slits 0.40 μm apart and a screen 1.0 m away give bright stripes 0.20 mm apart. Through what voltage were the electrons accelerated from rest? Use $hc = 1240$ eV·nm and $m_ec^2 = 0.511$ MeV.', answer: 235, units: 'V', hints: ['First get $\\lambda$ from $\\Delta y = \\lambda L/d$.', 'Then $pc = hc/\\lambda$ and $K = (pc)^2/(2m_ec^2)$. The voltage in volts equals $K$ in electron volts.'], solution: 'Rearranging $\\Delta y = \\lambda L/d$ gives $\\lambda = \\dfrac{d\\,\\Delta y}{L} = \\dfrac{(0.40\\times10^{-6})(0.20\\times10^{-3})}{1.0}$ m $= 8.0\\times10^{-11}$ m $= 0.080$ nm. Then $pc = \\dfrac{1240\\ \\text{eV·nm}}{0.080\\ \\text{nm}} = 15\\,500$ eV and $K = \\dfrac{(15\\,500)^2}{2(511\\,000)}$ eV $= 235$ eV. Each electron gains 1 eV per volt, so the voltage is about 235 V.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Interference only moves electrons', prompt: 'Suppose $P_1$ and $P_2$ hardly change across a few stripes, while $\\Delta\\phi$ grows steadily with $y$. (a) Show that the average of $P_{12} = P_1 + P_2 + 2\\sqrt{P_1P_2}\\cos\\Delta\\phi$ over one full stripe is $P_1 + P_2$. (b) The visibility of the stripes is $V = (P_{max} - P_{min})/(P_{max} + P_{min})$. Show that $V = 2\\sqrt{P_1P_2}/(P_1 + P_2)$, and that $V = 1$ only when $P_1 = P_2$.', hints: ['(a) Over one stripe, $\\Delta\\phi$ runs through a full turn, and the cosine averages to zero over a full turn.', '(b) $P_{max} = (\\sqrt{P_1} + \\sqrt{P_2})^2$ and $P_{min} = (\\sqrt{P_1} - \\sqrt{P_2})^2$. For the last part, expand $(\\sqrt{P_1} - \\sqrt{P_2})^2 \\ge 0$.'], solution: '(a) Across one stripe $\\Delta\\phi$ increases by $2\\pi$, and $\\dfrac{1}{2\\pi}\\displaystyle\\int_0^{2\\pi}\\cos\\theta\\,\\dd\\theta = \\dfrac{1}{2\\pi}\\big[\\sin\\theta\\big]_0^{2\\pi} = 0$. So the average of $P_{12}$ is $P_1 + P_2$: interference moves arrivals from dark stripes to bright ones and creates or destroys none. (b) The largest value of the cosine is $1$ and the smallest is $-1$, so $P_{max} = P_1 + P_2 + 2\\sqrt{P_1P_2} = (\\sqrt{P_1} + \\sqrt{P_2})^2$ and $P_{min} = (\\sqrt{P_1} - \\sqrt{P_2})^2$. Then $P_{max} - P_{min} = 4\\sqrt{P_1P_2}$ and $P_{max} + P_{min} = 2(P_1 + P_2)$, so $V = \\dfrac{2\\sqrt{P_1P_2}}{P_1 + P_2}$. Expanding $(\\sqrt{P_1} - \\sqrt{P_2})^2 \\ge 0$ gives $P_1 + P_2 \\ge 2\\sqrt{P_1P_2}$, so $V \\le 1$, with equality exactly when $\\sqrt{P_1} = \\sqrt{P_2}$, that is, $P_1 = P_2$. Only equal slits give perfectly dark stripes.' }
    ],
    keyIdeas: [
      'Single quantum events are random, but the statistics of many events are lawful and can be computed.',
      'For two slits, $P_{12} \\ne P_1 + P_2$: opening a second slit can lower the count at some points of the screen.',
      'Each alternative that nobody can tell apart contributes a complex amplitude. Amplitudes add, and the probability is the absolute square of the sum, which contains an interference term.',
      'Bright stripes are $\\lambda L/d$ apart, where $\\lambda = h/p$ is the de Broglie wavelength.',
      'A record of which slit was used, read or not, removes the interference term; then the probabilities add.'
    ],
    equations: [
      { label: 'Adding two complex numbers', tex: '|z_1 + z_2|^2 = A^2 + B^2 + 2AB\\cos(\\phi_2 - \\phi_1)' },
      { label: 'Two paths', tex: 'P_{12} = |\\psi_1 + \\psi_2|^2 = P_1 + P_2 + 2\\sqrt{P_1P_2}\\,\\cos\\Delta\\phi' },
      { label: 'Phase from path difference', tex: '\\Delta\\phi = \\frac{2\\pi}{\\lambda}\\,(r_2 - r_1)' },
      { label: 'Stripe spacing', tex: '\\Delta y = \\frac{\\lambda L}{d}' },
      { label: 'de Broglie wavelength', tex: '\\lambda = \\frac{h}{p}' }
    ],
    terms: [
      { term: 'Probability amplitude', def: 'A complex number whose absolute square is a probability. Amplitudes for alternatives that cannot be told apart add.' },
      { term: 'Interference term', def: 'The cross term $2\\sqrt{P_1P_2}\\cos\\Delta\\phi$ in $|\\psi_1 + \\psi_2|^2$, which can raise or lower the probability.' },
      { term: 'Stripe (fringe) spacing', def: 'The distance $\\lambda L/d$ between neighboring bright stripes on a distant screen.' },
      { term: 'de Broglie wavelength', def: 'The wavelength $\\lambda = h/p$ associated with a particle of momentum $p$.' },
      { term: 'Which-path information', def: 'A record, in a detector or anything else, of which alternative a particle took. When it exists, the alternatives no longer interfere.' },
      { term: 'Fringe visibility', def: '$V = (P_{max} - P_{min})/(P_{max} + P_{min})$, the contrast of a striped pattern.' }
    ],
    further: [
      'R. P. Feynman, R. B. Leighton, and M. Sands, *The Feynman Lectures on Physics*, Vol. III, chapter 1, for a classic discussion of two-slit experiments.',
      'A. Tonomura and coworkers, *American Journal of Physics* 57, 117 (1989), for photographs of an electron pattern building up dot by dot; M. Arndt and coworkers, *Nature* 401, 680 (1999), for interference of $\\text{C}_{60}$ molecules.'
    ]
  });

  // =====================================================================================
  // 1.2  The wave function and the Born rule
  // =====================================================================================
  // a lumpy wave function with two parts of different wave number (adapted from edition 1)
  const bornPsi = x => {
    const g1 = Math.exp(-(x + 1.3) * (x + 1.3) / (2 * 0.55 * 0.55)), g2 = 0.75 * Math.exp(-(x - 1.1) * (x - 1.1) / (2 * 0.7 * 0.7));
    return [g1 * Math.cos(4 * x) + g2 * Math.cos(-2.5 * x), g1 * Math.sin(4 * x) + g2 * Math.sin(-2.5 * x)];
  };
  // a unit dial with an arrow at angle th (stage pixels), used for phase factors
  function dial(g, cx, cy, r, th, col, a) {
    g.circle(cx, cy, r, { color: g.c.grid, width: 2, alpha: a });
    g.line(cx - r - 10, cy, cx + r + 10, cy, { color: g.c.axis, width: 1, alpha: a });
    g.line(cx, cy - r - 10, cx, cy + r + 10, { color: g.c.axis, width: 1, alpha: a });
    g.arrow(cx, cy, cx + r * Math.cos(th), cy - r * Math.sin(th), { color: col, width: 4, head: 16, alpha: a });
  }
  const wrapAngle = th => ((th % TAU) + TAU) % TAU;

  QM.lesson({
    id: 'q1l2',
    title: 'The wave function and the Born rule',
    hook: 'A complex function whose squared size is a probability density.',
    objectives: [
      'Describe the wave function $\\Psi(x,t)$ as one complex number at every point and time, and compute $|\\Psi|^2 = \\Psi^*\\Psi$ from its real and imaginary parts.',
      'Use the Born rule $P(a \\le x \\le b) = \\int_a^b |\\Psi(x,t)|^2\\,\\dd x$ to find the probability of finding a particle in an interval.',
      'State the normalization condition and the units of $\\Psi$ in one dimension.',
      'Explain why a global phase $e^{i\\alpha}$ changes nothing measurable, while a relative phase between overlapping parts of $\\Psi$ moves probability around.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.2', title: 'The wave function and the Born rule', sub: 'A complex number at every point, and how its size becomes a probability' },
        say: ['In the last lesson, each slit contributed one complex amplitude at each point of the screen, and their sum decided where electrons land.', 'Now the amplitude becomes a whole function, the wave function. Its absolute square tells us where a particle is likely to be found.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['From one amplitude to a complex function, $\\Psi(x,t)$', 'Its absolute square, $|\\Psi|^2 = \\Psi^*\\Psi$', 'The Born rule: probability is area under $|\\Psi|^2$', 'Normalization, and the units of $\\Psi$', 'What the phase does, and what it cannot do'] },
        say: ['Here is the plan.', 'First, we move from a single amplitude to a complex function of position and time.', 'Then we compute its absolute square, using the conjugate from Part One.', 'Next comes the Born rule, which turns that square into probabilities, as areas under a curve.', 'Then we fix the overall size of the wave function, and find its units.', 'Finally, we ask what the phase of the wave function does, and what it cannot do.'],
        hold: 1
      },
      {
        section: 'The wave function',
        show: {
          type: 'canvas', title: 'A complex number at every point',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const t3 = since(s, 3), t = t3 < 0 ? 0 : 0.3 * t3;
            const f = x => freePacket(x, t, -1.4, 0.9, 1.3);
            const amax = Math.pow(TAU * 0.81, -0.25);
            // the name, until the curves arrive
            g.tex('nm', '\\Psi(x,t)', 640, 255, { size: 64, alpha: a0 * (1 - a2) });
            g.text('the wave function', 640, 320, { font: 'heading', size: 22, color: c.fg2, align: 'center', alpha: a0 * (1 - a2) });
            // real and imaginary parts
            const F1 = g.frame(120, 165, 1040, 200, [-6, 6], [-0.75, 0.75]);
            if (a2 > 0) {
              const S = sampleC(f, -6, 6, 481);
              g.hline(F1, 0, { color: c.axis, alpha: a2 });
              g.path(F1, S.xs, S.re, { color: c.purple, width: 2.5, alpha: a2 });
              g.path(F1, S.xs, S.im, { color: c.teal, width: 2.5, alpha: a2 });
              g.tex('re', '\\operatorname{Re}\\Psi', F1.x + F1.w + 14, F1.y + 40, { size: 24, color: c.purple, anchor: 'w', alpha: a2 });
              g.tex('im', '\\operatorname{Im}\\Psi', F1.x + F1.w + 14, F1.y + F1.h - 40, { size: 24, color: c.teal, anchor: 'w', alpha: a2 });
            }
            // one dial per sample point: the arrow is the complex number Ψ there
            const y0 = 548, R = 23;
            g.line(F1.x, y0 + 50, F1.x + F1.w, y0 + 50, { color: c.axis, width: 1.5, alpha: a0 });
            g.text('x', F1.x + F1.w + 14, y0 + 50, { font: 'mono', size: 18, color: c.fg2, alpha: a0 });
            for (let k = 0; k <= 22; k++) {
              const x = -5.5 + 0.5 * k, X = F1.X(x), v = f(x), r = Math.hypot(v[0], v[1]), m = r / amax;
              g.line(X, y0 + 44, X, y0 + 56, { color: c.axis, width: 1.5, alpha: a0 });
              if (a1 <= 0) continue;
              g.circle(X, y0, R, { color: c.grid, width: 1.5, alpha: a1 });
              if (m > 0.04) g.arrow(X, y0, X + R * m * v[0] / r, y0 - R * m * v[1] / r, { color: g.P.phaseColor(Math.atan2(v[1], v[0]), 'dark'), width: 3, head: 10, alpha: a1 });
            }
            g.text('one arrow per point: length |Ψ|, angle and color = the phase of Ψ', F1.x, y0 - 46, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            if (t3 >= 0) g.text('t = ' + t.toFixed(2), F1.x + F1.w, y0 - 46, { font: 'mono', size: 16, color: c.gold, align: 'right', alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Quantum mechanics describes a particle on a line by one complex number at every point x, at every time t. This function is the wave function, written capital psi of x and t.',
          'Each value is a complex number, so we can draw it as an arrow, as in Part One. Here is one arrow at each of many points along the line.',
          'The same information can be drawn as two ordinary curves: the real part in purple and the imaginary part in teal.',
          'As time passes, the arrows turn and the curves move. How they move is the subject of the next lesson.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The absolute square of a complex function',
          lines: [
            { tex: '\\Psi(x,t) = u(x,t) + i\\,v(x,t)', note: 'real part $u$, imaginary part $v$: both real functions', at: 1 },
            { tex: '\\Psi^* = u - i\\,v', note: 'the complex conjugate flips the sign of $i$ (M1.2)', at: 2 },
            { tex: '\\Psi^*\\Psi = (u - iv)(u + iv) = u^2 + iuv - ivu - i^2v^2', note: 'expand', at: 3 },
            { tex: '|\\Psi|^2 = \\Psi^*\\Psi = u^2 + v^2', note: 'the middle terms cancel, and $-i^2 = +1$', at: 4, box: true }
          ]
        },
        say: [
          'Next we need the size of each arrow. Recall from Part One how to find the squared length of a complex number.',
          'Split the wave function into its real part, u, and its imaginary part, v. Both are ordinary real functions of x and t.',
          'The complex conjugate, psi star, flips the sign of the imaginary part: u minus i v.',
          'Multiply psi star by psi and expand the brackets, term by term.',
          'The two middle terms cancel, and minus i squared is plus one. What is left is u squared plus v squared.',
          'In words: the absolute square of psi is real and never negative. At each point, it is the squared length of the arrow there.'
        ],
        hold: 1.2,
        ask: { q: 'At one point, $\\Psi = 3 - 4i$ (in some units). What is $|\\Psi|^2$ there?', choices: ['$-7 - 24i$', '$25$', '$7$', '$5$'], answer: 1, explain: '$|\\Psi|^2 = \\Psi^*\\Psi = (3 + 4i)(3 - 4i) = 9 + 16 = 25$, which is $u^2 + v^2$. Squaring without the conjugate gives $(3 - 4i)^2 = -7 - 24i$, which is not even real. And $5$ is $|\\Psi|$, the length of the arrow, not its square.' }
      },
      {
        show: {
          type: 'eq', title: 'Recall: probability densities (M2.3)',
          lines: [
            { tex: 'P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x', note: 'probability is area under the density', at: 1 },
            { tex: '\\rho(x) \\ge 0, \\qquad \\int_{-\\infty}^{\\infty} \\rho(x)\\,\\dd x = 1', note: 'never negative; total area one', at: 2 },
            { tex: '[\\rho] = \\frac{1}{\\text{length}}', note: '$\\rho\\,\\dd x$ is a pure number, a probability', at: 3 }
          ]
        },
        say: [
          'To turn that square into probabilities, recall probability densities from Part One.',
          'When an outcome can be any point on a line, we describe it by a density, rho of x. The probability of landing between a and b is the area under rho from a to b.',
          'A density is never negative, and its total area is one, because the outcome must land somewhere.',
          'And a density has units of one over length, since rho times a small length d x is a probability, a pure number.'
        ]
      },
      {
        section: 'The Born rule',
        show: {
          type: 'canvas', title: 'The Born rule: probability is area',
          setup(g) {
            const S = sampleC(bornPsi, -4.5, 4.5, 721);
            let nrm = 0; const dx = S.xs[1] - S.xs[0];
            for (let i = 0; i < S.xs.length; i++) nrm += (S.re[i] * S.re[i] + S.im[i] * S.im[i]) * dx;
            const k = 1 / Math.sqrt(nrm);
            for (let i = 0; i < S.xs.length; i++) { S.re[i] *= k; S.im[i] *= k; }
            const rho = new Float64Array(S.xs.length), cum = new Float64Array(S.xs.length);
            let mx = 0;
            for (let i = 0; i < S.xs.length; i++) { rho[i] = S.re[i] * S.re[i] + S.im[i] * S.im[i]; mx = Math.max(mx, rho[i]); if (i) cum[i] = cum[i - 1] + 0.5 * (rho[i] + rho[i - 1]) * dx; }
            Object.assign(g.state, { S: S, rho: rho, cum: cum, mx: mx, dx: dx });
          },
          draw(g, s) {
            const c = g.c, st = g.state, S = st.S, n = S.xs.length;
            g.tex('br', '\\rho(x,t) = |\\Psi(x,t)|^2', 640, 172, { size: 36, alpha: g.alpha(s, 0) });
            const F = g.frame(150, 250, 880, 290, [-4, 4], [0, st.mx * 1.12]);
            const a1 = g.alpha(s, 1, 0.7);
            if (a1 > 0) {
              g.hline(F, 0, { color: c.axis, alpha: a1 });
              phaseFill(g, F, S, a1);
              g.tex('rho', '|\\Psi|^2', F.x + F.w + 18, F.y + 40, { size: 26, anchor: 'w', alpha: a1 });
              g.ctx.globalAlpha = a1; g.P.phaseWheel(g.ctx, F.x + F.w + 56, F.y + 130, 26, 'dark', c); g.ctx.globalAlpha = 1;
              g.text('phase', F.x + F.w + 56, F.y + 176, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a1 });
              g.text('x', F.x + F.w, F.Y(0) + 26, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a1 });
            }
            const idx = v => Math.max(0, Math.min(n - 1, Math.round((v - S.xs[0]) / st.dx)));
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const xa = -0.4, t2 = since(s, 2);
              const xb = xa + 3.0 * g.U.easeInOut(Math.max(0, t2 - 0.6) / 3.2) + 0.02;
              const xs = [], ys = [];
              for (let i = 0; i < n; i++) if (S.xs[i] >= xa && S.xs[i] <= xb) { xs.push(S.xs[i]); ys.push(st.rho[i]); }
              if (xs.length > 1) g.area(F, xs, ys, { color: c.gold, alpha: 0.45 * a2 });
              g.vline(F, xa, { color: c.gold, width: 2, alpha: a2 });
              g.vline(F, xb, { color: c.gold, width: 2, alpha: a2 });
              g.text('a', F.X(xa), F.y - 14, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: a2 });
              g.text('b', F.X(xb), F.y - 14, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: a2 });
              g.text('area = ' + (st.cum[idx(xb)] - st.cum[idx(xa)]).toFixed(3), F.x, F.y - 14, { font: 'mono', size: 20, color: c.gold, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const x0 = -2.05, hw = 0.06, xs = [], ys = [];
              for (let i = 0; i < n; i++) if (S.xs[i] >= x0 - hw && S.xs[i] <= x0 + hw) { xs.push(S.xs[i]); ys.push(st.rho[i]); }
              if (xs.length > 1) g.area(F, xs, ys, { color: c.sky, alpha: 0.95 * a3 });
              g.tex('dx', '|\\Psi(x)|^2\\,\\dd x', F.X(x0) - 16, F.Y(st.rho[idx(x0)]) - 26, { size: 22, color: c.sky, anchor: 'e', alpha: a3 });
            }
            const a4 = g.alpha(s, 4);
            if (a4 > 0) {
              g.rect(330, 596, 620, 64, { color: c.purple, width: 2, alpha: a4 });
              g.tex('pab', 'P(a \\le x \\le b) = \\int_a^b |\\Psi(x,t)|^2\\,\\dd x', 640, 628, { size: 30, alpha: a4 });
            }
          }
        },
        say: [
          'Now the central rule of the subject. The absolute square of the wave function is exactly such a density. This is the Born rule.',
          'Here is the absolute square of one wave function, drawn as height. The color shows the phase, the angle of each arrow, read from the wheel.',
          'The probability of finding the particle between a and b, at time t, is the area under this curve from a to b. Watch the area grow as b moves right.',
          'For a very short interval of width d x, the area is height times width: the absolute square of psi times d x.',
          'In words: psi itself is not a probability. Its absolute square is a probability per unit length, and areas under it are probabilities.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'Using the rule: a flat wave function', size: 'sm',
          lines: [
            { tex: '\\Psi(x) = A\\,e^{ikx} \\quad (0 \\le x \\le L), \\qquad \\Psi(x) = 0 \\quad \\text{elsewhere}', at: 1 },
            { tex: '|\\Psi|^2 = |A|^2\\,\\big|e^{ikx}\\big|^2 = |A|^2\\big(\\cos^2 kx + \\sin^2 kx\\big) = |A|^2', note: '$|zw| = |z|\\,|w|$ (M1.2); Euler (M1.3)', at: 2 },
            { tex: 'P\\big(0 \\le x \\le \\tfrac{L}{4}\\big) = \\int_0^{L/4} |A|^2\\,\\dd x = |A|^2\\,\\frac{L}{4}', note: 'the area of a rectangle', at: 3 },
            { tex: '|A|^2 L = 1 \\;\\Longrightarrow\\; |A|^2 = \\frac{1}{L}, \\qquad P\\big(0 \\le x \\le \\tfrac{L}{4}\\big) = \\frac{1}{4}', note: 'the particle is somewhere in the box', at: 4, box: true }
          ]
        },
        say: [
          'Let us use the rule on a simple wave function.',
          'Take psi equal to a constant A times e to the i k x between zero and L, and zero everywhere else.',
          'Its absolute square is the absolute square of A times that of e to the i k x. By Euler’s formula the second factor is cosine squared plus sine squared, which is one.',
          'So the density is flat. The probability of the first quarter of the interval is the area of a rectangle: A squared times L over four.',
          'The particle is certainly somewhere between zero and L, so the total area must be one. That makes the absolute square of A equal to one over L, and the first quarter holds one quarter of the probability.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Normalization, and the units of $\\Psi$',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} |\\Psi(x,t)|^2\\,\\dd x = 1', note: 'normalization: the particle is somewhere', at: 0, box: true },
            { tex: '\\int |c\\,\\Psi|^2\\,\\dd x = |c|^2 \\int |\\Psi|^2\\,\\dd x', note: 'a constant factor scales the total by $|c|^2$', at: 1 },
            { tex: '\\big[\\,|\\Psi|^2\\,\\big] = \\frac{1}{\\text{length}} \\quad\\Longrightarrow\\quad [\\Psi] = \\frac{1}{\\sqrt{\\text{length}}}', note: 'in one dimension', at: 2 },
            { tex: 'A = \\frac{1}{\\sqrt{L}}', note: 'the flat example passes the check', at: 3 }
          ]
        },
        say: [
          'The same requirement holds for every wave function. Integrated over the whole line, the absolute square must give one. This is called normalization.',
          'If the integral comes out wrong, multiply psi by a constant c. The total is multiplied by the absolute square of c, so a suitable c fixes it. Lesson 1.5 does this for many shapes.',
          'Normalization also fixes the units. The absolute square of psi is a density, with units of one over length, so psi itself has units of one over the square root of a length.',
          'Our flat example passes the check. A, one over the square root of L, has exactly those units.'
        ]
      },
      {
        section: 'What the phase does',
        show: {
          type: 'canvas', title: 'An overall phase changes nothing you can measure',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a2 = g.alpha(s, 2), t1 = since(s, 1), al = t1 < 0 ? 0 : 0.8 * t1;
            const ca = Math.cos(al), sa = Math.sin(al), A0 = Math.pow(TAU * 0.81, -0.25);
            const S = sampleC(x => { const gg = A0 * Math.exp(-x * x / (4 * 0.81)), r = gg * Math.cos(1.6 * x), i = gg * Math.sin(1.6 * x); return [r * ca - i * sa, r * sa + i * ca]; }, -5, 5, 401);
            const F1 = g.frame(110, 175, 780, 180, [-5, 5], [-0.72, 0.72]), F2 = g.frame(110, 425, 780, 200, [-5, 5], [0, 0.5]);
            g.hline(F1, 0, { color: c.axis, alpha: a0 });
            g.path(F1, S.xs, S.re, { color: c.purple, width: 2.5, alpha: a0 });
            g.path(F1, S.xs, S.im, { color: c.teal, width: 2.5, alpha: a0 });
            g.tex('re', '\\operatorname{Re}', F1.x - 12, F1.y + 30, { size: 22, color: c.purple, anchor: 'e', alpha: a0 });
            g.tex('im', '\\operatorname{Im}', F1.x - 12, F1.y + F1.h - 30, { size: 22, color: c.teal, anchor: 'e', alpha: a0 });
            g.hline(F2, 0, { color: c.axis, alpha: a0 });
            phaseFill(g, F2, S, a0);
            g.tex('rho', '|\\Psi|^2', F2.x - 12, F2.y + 40, { size: 24, anchor: 'e', alpha: a0 });
            dial(g, 1065, 300, 82, al, c.gold, a0);
            g.tex('fac', 'e^{i\\alpha}', 1065, 182, { size: 30, color: c.gold, alpha: a0 });
            g.text('α = ' + wrapAngle(al).toFixed(2), 1065, 418, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: a0 });
            g.tex('inv', '|e^{i\\alpha}\\Psi|^2 = |e^{i\\alpha}|^2\\,|\\Psi|^2 = |\\Psi|^2', 1050, 545, { size: 25, alpha: a2 });
          }
        },
        say: [
          'Now the phase. Multiply the whole wave function by one constant phase factor, e to the i alpha. Every arrow turns by the same angle.',
          'Watch the real and imaginary parts change completely as alpha turns. The colors cycle too.',
          'But the height does not move at all. The absolute square of e to the i alpha is one, so the absolute square of psi is unchanged everywhere.',
          'In words: an overall phase is invisible. Psi and e to the i alpha times psi make exactly the same predictions, for position and, as we will see, for everything else.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A relative phase moves probability',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a2 = g.alpha(s, 2), t1 = since(s, 1), be = t1 < 0 ? 0 : 0.7 * t1;
            const N = 1 / Math.sqrt(2 * Math.sqrt(TAU) * 0.8);
            const g1 = x => Math.exp(-(x + 1) * (x + 1) / (4 * 0.64)), g2 = x => Math.exp(-(x - 1) * (x - 1) / (4 * 0.64));
            const S = sampleC(x => { const p2 = -2.5 * x + be; return [N * (g1(x) * Math.cos(2.5 * x) + g2(x) * Math.cos(p2)), N * (g1(x) * Math.sin(2.5 * x) + g2(x) * Math.sin(p2))]; }, -4.5, 4.5, 541);
            const F = g.frame(110, 190, 780, 380, [-4.5, 4.5], [0, 0.56]);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            phaseFill(g, F, S, a0);
            g.fn(F, x => N * N * g1(x) * g1(x), { color: c.teal, width: 2, alpha: 0.9 * a0 });
            g.fn(F, x => N * N * g2(x) * g2(x), { color: c.coral, width: 2, alpha: 0.9 * a0 });
            g.tex('p1', '|\\psi_1|^2', F.X(-2.6), F.Y(0.27), { size: 24, color: c.teal, alpha: a0 });
            g.tex('p2', '|\\psi_2|^2', F.X(2.6), F.Y(0.27), { size: 24, color: c.coral, alpha: a0 });
            g.text('x', F.x + F.w, F.Y(0) + 24, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a0 });
            dial(g, 1065, 300, 82, be, c.coral, a0);
            g.tex('fac', 'e^{i\\beta}', 1065, 182, { size: 30, color: c.coral, alpha: a0 });
            g.text('β = ' + wrapAngle(be).toFixed(2), 1065, 418, { font: 'mono', size: 20, color: c.coral, align: 'center', alpha: a0 });
            g.tex('cross', '|\\psi_1 + e^{i\\beta}\\psi_2|^2 = |\\psi_1|^2 + |\\psi_2|^2 + 2\\,\\operatorname{Re}\\big(e^{i\\beta}\\,\\psi_1^*\\psi_2\\big)', 640, 630, { size: 26, alpha: a2 });
          }
        },
        say: [
          'A phase on only part of the wave function is a different matter. Here psi is the sum of two overlapping pieces, psi one and psi two.',
          'Multiply only psi two by e to the i beta. Where the pieces overlap, the stripes slide as beta turns, just like the stripes behind two slits.',
          'The reason is the cross term from the last lesson. It contains the angle between the two arrows at each point, and beta changes that angle.',
          'In words: an overall phase is invisible, but a relative phase between overlapping parts of psi moves probability from place to place.'
        ],
        hold: 1,
        ask: { q: 'Which change to a wave function can a position measurement detect?', choices: ['Multiplying all of $\\Psi$ by $-1$', 'Multiplying all of $\\Psi$ by $i$', 'Multiplying only the right-hand piece by $-1$, where it overlaps the left-hand piece', 'Multiplying all of $\\Psi$ by $e^{i\\pi/7}$'], answer: 2, explain: 'Multiplying by $-1 = e^{i\\pi}$, by $i = e^{i\\pi/2}$, or by $e^{i\\pi/7}$ is a global phase, which never changes $|\\Psi|^2$. Flipping the sign of one piece changes the relative phase by $\\pi$, so in the overlap the cross term changes sign: bright and dark stripes swap.' }
      },
      {
        show: {
          type: 'cards', title: 'What the wave function is, and is not', cols: 3,
          cards: [
            { k: 'Not measured directly', head: 'No meter reads $\\Psi$', body: 'A position measurement gives one result each time, never the value of $\\Psi$ at a point.', at: 1 },
            { k: 'Probabilities', head: 'From $|\\Psi|^2$', body: 'Repeated on many particles prepared the same way, the results are distributed as $|\\Psi|^2$.', at: 2 },
            { k: 'Beyond the square', head: 'The phase matters', body: 'Relative phases decide interference, and the coming lessons show that the phase carries motion too.', at: 3 }
          ]
        },
        say: [
          'Let us collect what the wave function is, and what it is not.',
          'No experiment reads off psi at a point. A position measurement gives one result each time.',
          'Repeat the measurement on many particles prepared the same way, and the results are distributed according to the absolute square of psi.',
          'Yet psi carries more than its absolute square. Relative phases decide interference, and in the coming lessons the phase turns out to carry motion too.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The wave function $\\Psi(x,t)$ is one complex number at every point and time.',
            '$|\\Psi|^2 = \\Psi^*\\Psi = u^2 + v^2$ is a probability density: $P(a \\le x \\le b) = \\int_a^b |\\Psi|^2\\,\\dd x$.',
            'Normalization: $\\int |\\Psi|^2\\,\\dd x = 1$, so in one dimension $\\Psi$ has units of $1/\\sqrt{\\text{length}}$.',
            'A global phase is invisible; a relative phase between overlapping parts moves probability.'
          ]
        },
        say: [
          'To recap.',
          'The wave function is one complex number at every point and every time.',
          'Its absolute square, psi star psi, is a probability density. That is the Born rule: probabilities are areas under the absolute square.',
          'The total area must be one, which is normalization, and it gives psi units of one over the square root of a length.',
          'An overall phase is invisible, while a relative phase moves probability around. Next, we meet the equation that tells psi how to change in time.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q1aBorn', title: 'The Born rule',
        config: { shape: 'two', a: 0, b: 6, view: 'phase' },
        intro: 'A normalized wave function on a line, with lengths in arbitrary units. The filled curve is $|\\Psi|^2$, colored by the phase of $\\Psi$; switch **Show** to see the real and imaginary parts. The bright area between the gold lines is $P(a \\le x \\le b)$. The **global phase** slider multiplies all of $\\Psi$ by $e^{i\\alpha}$; the **relative phase** slider multiplies only the right-hand piece by $e^{i\\beta}$.',
        tasks: [
          'With **Two pieces** and $\\beta = 0$, the interval runs from $a = 0$ to $b = 6$, the right half. Predict $P$ before you read it, using the symmetry of the picture. Then check the readout.',
          'Turn the **global phase** $\\alpha$ all the way around, first with **Show** on **Density + phase**, then on **Re and Im**. Which pictures change, and which readouts change? Explain with $|e^{i\\alpha}\\Psi|^2 = |\\Psi|^2$.',
          'Return $\\alpha$ to 0 and turn the **relative phase** $\\beta$ slowly. Watch the stripes in the overlap and the readout for the right half. Before you look, predict whether $P$ for the right half can move away from one half. Where does the extra probability come from?',
          'Choose **Box**. The density is flat between 0 and 4. Predict $P$ for $a = 1$, $b = 2$, then set the interval and check. Does the winding phase of the box change your answer?',
          'Choose **Gaussian**. Find, by moving both ends, an interval of width 1 that holds as much probability as possible. Where is it, and how much does it hold?'
        ]
      }
    ],
    examples: [
      {
        title: 'A wave function with an imaginary part',
        prompt: 'A particle has $\\Psi(x) = A\\,(1 + i\\,x/L)$ for $0 \\le x \\le L$, and $\\Psi = 0$ elsewhere, with $A$ real and positive. Normalize $\\Psi$, then find the probability that the particle is in the left half, $0 \\le x \\le L/2$.',
        steps: [
          '**Real and imaginary parts.** $u = A$ and $v = A\\,x/L$, both real.',
          '**Absolute square.** $|\\Psi|^2 = u^2 + v^2 = A^2\\Big(1 + \\dfrac{x^2}{L^2}\\Big)$. The imaginary part adds to the density; it does not cancel anything.',
          '**Total area.** $\\displaystyle\\int_0^L A^2\\Big(1 + \\frac{x^2}{L^2}\\Big)\\dd x = A^2\\Big[x + \\frac{x^3}{3L^2}\\Big]_0^L = A^2\\Big(L + \\frac{L}{3}\\Big) = \\frac{4A^2L}{3}$.',
          '**Normalize.** Set $\\dfrac{4A^2L}{3} = 1$, so $A^2 = \\dfrac{3}{4L}$ and $A = \\sqrt{\\dfrac{3}{4L}}$. The units are $1/\\sqrt{\\text{length}}$, as they must be.',
          '**Left half.** $P = A^2\\Big[x + \\dfrac{x^3}{3L^2}\\Big]_0^{L/2} = \\dfrac{3}{4L}\\Big(\\dfrac{L}{2} + \\dfrac{L}{24}\\Big)$.',
          '**Simplify.** $\\dfrac{L}{2} + \\dfrac{L}{24} = \\dfrac{13L}{24}$, so $P = \\dfrac34 \\cdot \\dfrac{13}{24} = \\dfrac{13}{32} \\approx 0.406$.',
          '**Check.** The density grows with $x$, so the left half should hold less than half the probability, and it does. The right half holds $1 - \\tfrac{13}{32} = \\tfrac{19}{32}$.'
        ],
        takeaway: 'Always square the size, $|\\Psi|^2 = u^2 + v^2$, before integrating. Normalize first with the total area, then compute the area over the interval you care about.'
      },
      {
        title: 'How bright is the bright part of a stripe?',
        prompt: 'Near the center of a two-slit pattern, the density of electrons along the screen is $\\rho(y) = A\\cos^2(\\pi y/\\Delta)$, where $\\Delta$ is the stripe spacing; the slowly varying envelope is ignored. Consider only electrons that land in the central stripe, $-\\Delta/2 \\le y \\le \\Delta/2$. (a) Normalize $\\rho$ on that interval. (b) Find the probability of landing in its middle half, $|y| \\le \\Delta/4$. (c) Compare with which-path detectors switched on.',
        steps: [
          '**Rewrite the square.** Use $\\cos^2\\theta = \\tfrac12(1 + \\cos 2\\theta)$: $\\rho(y) = \\dfrac{A}{2}\\Big(1 + \\cos\\dfrac{2\\pi y}{\\Delta}\\Big)$.',
          '**Antiderivative.** $\\displaystyle\\int \\cos^2\\frac{\\pi y}{\\Delta}\\,\\dd y = \\frac{y}{2} + \\frac{\\Delta}{4\\pi}\\sin\\frac{2\\pi y}{\\Delta}$.',
          '**Normalize.** Between $-\\Delta/2$ and $\\Delta/2$ the sine term is zero at both ends, so the area is $A\\cdot\\dfrac{\\Delta}{2}$. Setting it to 1 gives $A = \\dfrac{2}{\\Delta}$, with units of one over length, as a density needs.',
          '**Middle half.** $P = \\dfrac{2}{\\Delta}\\Big[\\dfrac{y}{2} + \\dfrac{\\Delta}{4\\pi}\\sin\\dfrac{2\\pi y}{\\Delta}\\Big]_{-\\Delta/4}^{\\Delta/4}$.',
          '**Evaluate.** At $y = \\pm\\Delta/4$ the sine is $\\pm 1$, so the bracket is $\\dfrac{\\Delta}{4} + \\dfrac{\\Delta}{2\\pi}$, and $P = \\dfrac12 + \\dfrac{1}{\\pi} \\approx 0.818$.',
          '**Detectors on.** The cross term disappears, and with the envelope ignored the density over the stripe is flat, $1/\\Delta$. The middle half then gets exactly $\\tfrac12$.',
          '**Interpretation.** Interference neither creates nor destroys electrons. Here it moves a fraction $1/\\pi \\approx 32$ percent of them from the outer parts of the stripe into its middle.'
        ],
        takeaway: 'The Born rule turns a density into probabilities by integration, after normalizing on the region you care about. The interference term only redistributes probability.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Absolute square', prompt: 'At one point, a wave function has the value $\\Psi = (0.3 - 0.4i)\\ \\text{nm}^{-1/2}$. What is $|\\Psi|^2$ there, in $\\text{nm}^{-1}$?', answer: 0.25, units: 'nm⁻¹', hints: ['$|\\Psi|^2 = u^2 + v^2$ with $u = 0.3$ and $v = -0.4$.'], solution: '$|\\Psi|^2 = \\Psi^*\\Psi = (0.3 + 0.4i)(0.3 - 0.4i) = 0.09 + 0.16 = 0.25\\ \\text{nm}^{-1}$. The sign of the imaginary part does not matter, since it is squared.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A short interval', prompt: 'Using the value from the previous problem, estimate the probability of finding the particle within a short interval of width 0.02 nm around that point.', answer: 0.005, hints: ['For a short interval, the area is height times width: $|\\Psi|^2\\,\\dd x$.'], solution: '$P \\approx |\\Psi|^2\\,\\dd x = (0.25\\ \\text{nm}^{-1})(0.02\\ \\text{nm}) = 0.005$. The units cancel, as they must for a probability.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Units', prompt: 'For a particle on a line, with lengths in meters, what are the units of $\\Psi$?', choices: ['$\\text{m}^{-1}$', '$\\text{m}^{-1/2}$', '$\\text{m}$', 'none: $\\Psi$ is a pure number'], answer: 1, why: ['Those are the units of $|\\Psi|^2$, the density.', '$|\\Psi|^2\\,\\dd x$ is a pure number, so $|\\Psi|^2$ has units $\\text{m}^{-1}$ and $\\Psi$ has units $\\text{m}^{-1/2}$.', 'Then $|\\Psi|^2\\,\\dd x$ would have units of $\\text{m}^3$.', 'Then $|\\Psi|^2\\,\\dd x$ would have units of meters, not a pure number.'], hints: ['$|\\Psi|^2\\,\\dd x$ is a probability, a pure number.'], solution: 'Since $|\\Psi|^2\\,\\dd x$ is a probability and $\\dd x$ is a length, $|\\Psi|^2$ has units of $\\text{m}^{-1}$. Taking the square root, $\\Psi$ has units of $\\text{m}^{-1/2}$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'An invisible change', prompt: 'Which of these changes to a wave function leaves every position probability unchanged?', choices: ['Multiplying $\\Psi$ by 2', 'Multiplying $\\Psi$ by $i$', 'Replacing $\\Psi$ by its real part', 'Adding 0.1 to $\\Psi$ everywhere'], answer: 1, why: ['That multiplies $|\\Psi|^2$ by 4, and the state is no longer normalized.', '$i = e^{i\\pi/2}$ is a global phase: $|i\\Psi|^2 = |i|^2|\\Psi|^2 = |\\Psi|^2$.', 'That drops $v^2$ from $|\\Psi|^2 = u^2 + v^2$.', 'That changes $|\\Psi|^2$ at every point where it matters, and spoils normalization.'], hints: ['Which of these is multiplication by a number of absolute value one?'], solution: 'Multiplying by $i$. Since $|i| = 1$, $|i\\Psi|^2 = |\\Psi|^2$ at every point: $i$ is the global phase $e^{i\\pi/2}$.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'Normalize a box', prompt: 'A wave function is $\\Psi(x) = A\\,e^{ikx}$ for $-a \\le x \\le 2a$ and zero elsewhere. Find the real, positive $A$ that normalizes it. Enter it in terms of `a`.', answer: '1/sqrt(3*a)', vars: { a: [0.5, 3] }, placeholder: '1/sqrt(...)', hints: ['$|\\Psi|^2 = |A|^2$ on the interval, whatever $k$ is.', 'The interval has length $3a$.'], solution: '$|\\Psi|^2 = |A|^2|e^{ikx}|^2 = A^2$ on an interval of length $3a$, so the total area is $3aA^2$. Setting it to 1 gives $A = 1/\\sqrt{3a}$, which has units of $1/\\sqrt{\\text{length}}$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Two separate pieces', prompt: 'A wave function is $\\Psi = A$ for $0 \\le x \\le L$, $\\Psi = 2iA$ for $2L \\le x \\le 3L$, and zero elsewhere. What is the probability of finding the particle in the right-hand piece?', answer: 0.8, hints: ['$|2iA|^2 = 4|A|^2$.', 'Normalize first: the total area is $|A|^2L + 4|A|^2L$.'], solution: 'The densities are $|A|^2$ on the left piece and $|2iA|^2 = 4|A|^2$ on the right piece. The total area is $5|A|^2L = 1$, so $|A|^2 = 1/(5L)$, and the right piece holds $4|A|^2L = 4/5 = 0.8$. The factor $i$ is a phase that changes nothing here, because the pieces do not overlap.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A narrow window on a Gaussian', prompt: 'A particle has $\\Psi(x) = (2\\pi\\sigma^2)^{-1/4}\\,e^{-x^2/4\\sigma^2}\\,e^{ik_0x}$ with $\\sigma = 0.50$ nm. Estimate the probability of finding it within 0.010 nm of $x = 0.50$ nm, that is, in an interval of width 0.020 nm.', answer: 0.00968, hints: ['$|e^{ik_0x}|^2 = 1$, so $|\\Psi|^2 = \\dfrac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-x^2/2\\sigma^2}$.', 'For a short interval, $P \\approx |\\Psi(x)|^2\\,\\dd x$.'], solution: 'The phase factor drops out: $|\\Psi|^2 = \\dfrac{1}{\\sqrt{2\\pi}\\,\\sigma}e^{-x^2/2\\sigma^2}$. At $x = 0.50$ nm, $\\dfrac{x^2}{2\\sigma^2} = \\dfrac12$, so $|\\Psi|^2 = \\dfrac{e^{-1/2}}{\\sqrt{2\\pi}(0.50\\ \\text{nm})} = (0.798)(0.607)\\ \\text{nm}^{-1} = 0.484\\ \\text{nm}^{-1}$. Then $P \\approx (0.484\\ \\text{nm}^{-1})(0.020\\ \\text{nm}) = 0.0097$. The exact integral agrees to three figures, because the density hardly changes over so short an interval.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'Relative phase in an overlap', prompt: 'Let $f = 1$ for $0 \\le x \\le 2$ and $g = 1$ for $1 \\le x \\le 3$ (each zero elsewhere), and let $\\Psi = A\\,(f + e^{i\\beta}g)$ with $A$ chosen to normalize $\\Psi$. Find the probability of finding the particle in the overlap, $1 \\le x \\le 2$, as a function of $\\beta$. Enter it using `beta`.', answer: '(1 + cos(beta))/(2 + cos(beta))', vars: { beta: [0.1, 3] }, placeholder: '(...)/(...)', hints: ['Since $f$ and $g$ are real, $|f + e^{i\\beta}g|^2 = f^2 + g^2 + 2fg\\cos\\beta$.', 'Outside the overlap only one of $f, g$ is nonzero. Inside it, $|\\Psi|^2 = |A|^2(2 + 2\\cos\\beta)$.'], solution: 'Since $f$ and $g$ are real, $|\\Psi|^2 = |A|^2\\big(f^2 + g^2 + 2fg\\cos\\beta\\big)$. On $[0, 1]$ and $[2, 3]$ the density is $|A|^2$; on the overlap $[1, 2]$ it is $|A|^2(2 + 2\\cos\\beta)$. The total area is $|A|^2\\big(1 + 1 + 2 + 2\\cos\\beta\\big) = |A|^2(4 + 2\\cos\\beta)$, so $|A|^2 = \\dfrac{1}{4 + 2\\cos\\beta}$. The overlap holds $\\dfrac{2 + 2\\cos\\beta}{4 + 2\\cos\\beta} = \\dfrac{1 + \\cos\\beta}{2 + \\cos\\beta}$. In phase ($\\beta = 0$) the overlap holds $2/3$; with $\\beta = \\pi$ the pieces cancel there and it holds nothing. The relative phase moves probability into or out of the overlap.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Why the absolute square', prompt: 'Someone proposes using $\\Psi^2$, or $(\\operatorname{Re}\\Psi)^2$, in place of $|\\Psi|^2$ as the probability density. Show that $|\\Psi|^2$ is the only one of the three that is always real and non-negative and also unchanged when $\\Psi$ is multiplied by a constant phase $e^{i\\alpha}$. Use $\\Psi = e^{ikx}$ on a short interval as a test case.', hints: ['For $\\Psi = e^{ikx}$, compute each candidate. Which is complex? Which oscillates with $x$?', 'Then multiply $\\Psi$ by $e^{i\\alpha}$ and recompute each candidate.'], solution: 'For $\\Psi = e^{ikx}$: $\\Psi^2 = e^{2ikx} = \\cos 2kx + i\\sin 2kx$, which is complex, so it cannot be a probability density. $(\\operatorname{Re}\\Psi)^2 = \\cos^2 kx$ is real and non-negative, but multiplying $\\Psi$ by $e^{i\\alpha}$ turns it into $\\cos^2(kx + \\alpha)$: the predicted pattern would shift with a phase that, as the global phase of the whole state, should be unobservable. In fact $(\\operatorname{Re}\\,e^{i\\alpha}\\Psi)^2$ changes with $\\alpha$ for every nonzero $\\Psi$: for a real $\\Psi$ it is $\\Psi^2\\cos^2\\alpha$, which even vanishes everywhere at $\\alpha = \\pi/2$. Finally $|\\Psi|^2 = \\Psi^*\\Psi = u^2 + v^2$ is always real and non-negative, and $|e^{i\\alpha}\\Psi|^2 = |e^{i\\alpha}|^2|\\Psi|^2 = |\\Psi|^2$. For the test case, $|e^{ikx}|^2 = 1$: a flat density, the same for every $\\alpha$. Only the absolute square meets both requirements.' }
    ],
    keyIdeas: [
      'A particle on a line is described by a complex wave function $\\Psi(x,t)$: one complex number at every point and every time.',
      '$|\\Psi|^2 = \\Psi^*\\Psi = (\\operatorname{Re}\\Psi)^2 + (\\operatorname{Im}\\Psi)^2$ is real and never negative.',
      'Born rule: $|\\Psi(x,t)|^2$ is the probability density for position, so $P(a \\le x \\le b) = \\int_a^b|\\Psi|^2\\,\\dd x$.',
      'Normalization, $\\int_{-\\infty}^{\\infty}|\\Psi|^2\\,\\dd x = 1$, says the particle is somewhere. In one dimension $\\Psi$ has units of $1/\\sqrt{\\text{length}}$.',
      'A global phase $e^{i\\alpha}$ changes nothing measurable. A relative phase between overlapping parts of $\\Psi$ moves probability around.'
    ],
    equations: [
      { label: 'Absolute square', tex: '|\\Psi|^2 = \\Psi^*\\Psi = (\\operatorname{Re}\\Psi)^2 + (\\operatorname{Im}\\Psi)^2' },
      { label: 'Born rule', tex: 'P(a \\le x \\le b) = \\int_a^b |\\Psi(x,t)|^2\\,\\dd x' },
      { label: 'Normalization', tex: '\\int_{-\\infty}^{\\infty} |\\Psi(x,t)|^2\\,\\dd x = 1' },
      { label: 'A global phase is invisible', tex: '|e^{i\\alpha}\\Psi|^2 = |\\Psi|^2' },
      { label: 'Two overlapping parts', tex: '|\\psi_1 + e^{i\\beta}\\psi_2|^2 = |\\psi_1|^2 + |\\psi_2|^2 + 2\\operatorname{Re}\\big(e^{i\\beta}\\psi_1^*\\psi_2\\big)' }
    ],
    terms: [
      { term: 'Wave function', def: 'The complex-valued function $\\Psi(x,t)$ that describes the state of a particle. Its absolute square is the probability density for position.' },
      { term: 'Born rule', def: 'The rule that $|\\Psi(x,t)|^2\\,\\dd x$ is the probability of finding the particle between $x$ and $x + \\dd x$ at time $t$.' },
      { term: 'Probability density', def: 'A function $\\rho(x) \\ge 0$ whose areas are probabilities; in one dimension it has units of one over length.' },
      { term: 'Normalization', def: 'The condition $\\int|\\Psi|^2\\,\\dd x = 1$: the particle is certainly somewhere.' },
      { term: 'Global phase', def: 'A constant factor $e^{i\\alpha}$ multiplying the whole wave function. It changes no prediction.' },
      { term: 'Relative phase', def: 'A phase difference between two parts of a wave function. Where the parts overlap, it changes the probability density.' }
    ],
    further: [
      'M. Born, *Zeitschrift für Physik* 37, 863 (1926), the scattering paper in which the probability interpretation first appeared.',
      'Lesson 1.5 normalizes many shapes; Lesson 1.6 shows that the Schrödinger equation keeps a normalized state normalized.'
    ]
  });

  // =====================================================================================
  // 1.3  Meeting the Schrödinger equation
  // =====================================================================================
  const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // piecewise-linear clock tied to narration cues: values vs[k] at the start of cue k, held after the last
  function cueClock(s, vs, tail) {
    const k = Math.min(s.cue, vs.length - 1);
    if (k >= vs.length - 1) return vs[vs.length - 1] + (tail || 0) * Math.max(0, s.T - s.cues[vs.length - 1]);
    const t0 = s.cues[k], t1 = s.cues[k + 1] === undefined ? t0 + 8 : s.cues[k + 1];
    return vs[k] + (vs[k + 1] - vs[k]) * g01((s.T - t0) / Math.max(0.1, t1 - t0));
  }
  const g01 = t => Math.min(1, Math.max(0, t));

  QM.lesson({
    id: 'q1l3',
    title: 'Meeting the Schrödinger equation',
    hook: 'The equation that moves the wave function, read one term at a time.',
    objectives: [
      'Write the time-dependent Schrödinger equation and say what each of its three terms does.',
      'Check that every term has units of energy times the units of $\\Psi$, and use $\\hbar = 1.055\\times10^{-34}$ J·s.',
      'Explain why $\\Psi(x,0)$ alone determines $\\Psi(x,t)$, and say where the direction of motion is stored.',
      'Show step by step that any combination $c_1\\Psi_1 + c_2\\Psi_2$ of solutions is again a solution.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.3', title: 'Meeting the Schrödinger equation', sub: 'The rule that moves the wave function, read one term at a time' },
        say: ['The wave function tells us where a particle is likely to be found, right now.', 'This lesson meets the equation that tells the wave function how to change, and reads it slowly, one term at a time.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two kinds of derivative: in time and along the line', 'The equation, and each of its three terms', 'Units: every term is an energy times $\\Psi$', 'First order in time: the present fixes the future', 'Linearity: solutions add'] },
        say: ['Here is the plan.', 'First, a quick recall of partial derivatives, since psi depends on both x and t.', 'Then the equation itself, read one term at a time.', 'Next, a units check, which shows that every term is an energy times psi.', 'Then a key structural fact: knowing psi now fixes psi at every later time.', 'Finally, the equation is linear, so solutions can be added. That is why amplitudes add.'],
        hold: 1
      },
      {
        section: 'Two kinds of derivative',
        show: {
          type: 'canvas', title: 'Recall: partial derivatives (M4.5)',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 175, 980, 420, [-4, 4], [-0.3, 1.3]);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const f = (x, t) => Math.exp(-(x - 0.6 * t) * (x - 0.6 * t));
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            g.text('x', F.x + F.w, F.Y(0) + 24, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a0 });
            if (a1 > 0) g.fn(F, x => f(x, 0.9), { color: c.soft, width: 2, alpha: 0.55 * a1 });
            g.fn(F, x => f(x, 0), { color: c.purple, width: 3, alpha: a0 });
            g.tex('f0', 'f(x,t)', F.X(-1.55), F.Y(0.92), { size: 26, color: c.purple, alpha: a0 });
            if (a1 > 0) {
              const x0 = 0.9;
              g.tex('f1', 'f(x, t + \\Delta t)', F.X(2.05), F.Y(0.95), { size: 24, color: c.soft, alpha: a1 });
              g.arrow(F.X(x0), F.Y(f(x0, 0)), F.X(x0), F.Y(f(x0, 0.9)) + 4, { color: c.gold, width: 3.5, head: 14, alpha: a1 });
              g.dot(F.X(x0), F.Y(f(x0, 0)), { r: 6, color: c.gold, alpha: a1 });
              g.tex('dt', '\\pdv{f}{t}: \\text{ change in time, } x \\text{ fixed}', F.X(x0) + 18, F.Y(0.34), { size: 22, color: c.gold, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              const x1 = -0.75, y1 = f(x1, 0), m = -2 * x1 * y1;
              g.line(F.X(x1 - 0.45), F.Y(y1 - 0.45 * m), F.X(x1 + 0.45), F.Y(y1 + 0.45 * m), { color: c.teal, width: 3, alpha: a2 });
              g.dot(F.X(x1), F.Y(y1), { r: 6, color: c.teal, alpha: a2 });
              g.tex('dx', '\\pdv{f}{x}: \\text{ slope, } t \\text{ fixed}', F.X(x1) - 24, F.Y(y1) + 4, { size: 22, color: c.teal, anchor: 'e', alpha: a2 });
            }
            if (a3 > 0) {
              g.fn(F, x => 1 - x * x, { color: c.coral, width: 3, from: -0.42, to: 0.42, alpha: a3 });
              g.tex('d2', '\\pdv{^2 f}{x^2} < 0: \\text{ bends down}', F.X(0.3), F.Y(1.2), { size: 22, color: c.coral, alpha: a3 });
              g.tex('d2b', '\\pdv{^2 f}{x^2} > 0: \\text{ bends up}', F.X(-2.45), F.Y(0.2), { size: 20, color: c.fg2, alpha: a3 });
            }
          }
        },
        say: [
          'Psi depends on two variables, so first recall partial derivatives from Part One. Here is a function of x and t, drawn at one moment.',
          'The partial derivative with respect to t asks how the function changes in time at one fixed place. Here it is the gold arrow, from now to a moment later.',
          'The partial derivative with respect to x asks how it changes along the line at one fixed time. That is the slope, the teal line.',
          'And the second x derivative measures bending: how fast the slope itself changes. At the top of a bump the curve bends down, and the second derivative is negative.'
        ]
      },
      {
        section: 'The equation',
        show: {
          type: 'canvas', title: 'The time-dependent Schrödinger equation',
          draw(g, s) {
            const c = g.c, y = 290, a0 = g.alpha(s, 0);
            const T = [
              { key: 'tA', tex: 'i\\hbar\\,\\pdv{\\Psi}{t}', x: 320, w: 150, col: c.purple, at: 1, lab: ['rate of change', 'of Ψ in time'] },
              { key: 'tB', tex: '-\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2}', x: 640, w: 250, col: c.teal, at: 2, lab: ['kinetic energy:', 'the bending of Ψ'] },
              { key: 'tC', tex: 'V(x,t)\\,\\Psi', x: 960, w: 170, col: c.coral, at: 3, lab: ['potential energy,', 'point by point'] }
            ];
            g.tex('eqs', '=', 462, y, { size: 56, alpha: a0 });
            g.tex('pls', '+', 820, y, { size: 56, alpha: a0 });
            T.forEach(t => {
              const a = g.alpha(s, t.at);
              g.tex(t.key, t.tex, t.x, y, { size: 56, alpha: a0, color: a > 0.5 ? t.col : c.fg });
              g.line(t.x - t.w / 2, y + 66, t.x + t.w / 2, y + 66, { color: t.col, width: 3, alpha: a });
              t.lab.forEach((ln, j) => g.text(ln, t.x, y + 98 + 30 * j, { size: 22, color: c.fg2, align: 'center', alpha: a }));
            });
            g.tex('hb', '\\hbar = \\frac{h}{2\\pi} = 1.055\\times 10^{-34}\\ \\text{J·s}', 640, 545, { size: 34, color: c.gold, alpha: g.alpha(s, 4) });
            g.md('inw', 'How fast $\\Psi$ changes at each point is set by its bending there and by the potential there.', 640, 626, { size: 24, color: c.fg2, alpha: g.alpha(s, 5) });
          }
        },
        say: [
          'Here is the time-dependent Schrödinger equation, for a particle of mass m moving along a line, with potential energy V of x and t.',
          'On the left: i h bar times the rate of change of psi in time, at each fixed point.',
          'The first term on the right contains the second x derivative of psi, its bending. It carries the kinetic energy.',
          'The second term multiplies psi, point by point, by the potential energy at that point.',
          'The constant h bar is Planck’s constant divided by two pi, about one point oh five five times ten to the minus thirty-four joule seconds.',
          'In words: how fast psi changes at each point is set by its bending there, and by the potential there.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The bending term carries kinetic energy',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const t2 = since(s, 2), k = t2 < 0 ? 1 : 1 + 1.5 * (0.5 - 0.5 * Math.cos(0.55 * t2));
            const F = g.frame(110, 250, 700, 330, [-TAU, TAU], [-3.4, 3.4]);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            g.fn(F, x => Math.sin(k * x), { color: c.purple, width: 3, alpha: a0, n: 500 });
            g.tex('psi', '\\psi = \\sin kx', F.x + 6, F.y - 18, { size: 24, color: c.purple, anchor: 'w', alpha: a0 });
            if (a2 > 0) {
              g.fn(F, x => 0.5 * k * k * Math.sin(k * x), { color: c.teal, width: 3, alpha: a2, n: 500 });
              g.tex('kt', '-\\tfrac{1}{2}\\,\\psi\'\'', F.x + 250, F.y - 18, { size: 24, color: c.teal, anchor: 'w', alpha: a2 });
              g.text('units ħ = m = 1', F.x + F.w, F.y + F.h + 30, { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a2 });
            }
            g.tex('d2', '\\pdv{^2}{x^2}\\sin kx = -k^2\\sin kx', 1030, 260, { size: 28, alpha: a1 });
            g.tex('ke', '-\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\psi}{x^2} = \\frac{\\hbar^2k^2}{2m}\\,\\psi', 1030, 360, { size: 28, color: c.teal, alpha: a2 });
            if (a2 > 0) g.text('k = ' + k.toFixed(2) + '    k²/2 = ' + (k * k / 2).toFixed(2), 1030, 440, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: a2 });
            g.tex('lam', 'k = \\frac{2\\pi}{\\lambda}: \\text{ shorter } \\lambda,\\ \\text{more kinetic energy}', 1030, 540, { size: 22, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Now look closer at the bending term: minus h bar squared over two m, times the second x derivative of psi.',
          'Take a simple wave, psi equal to the sine of k x. Each x derivative brings out a factor of k, and after two of them the sine returns with a minus sign.',
          'So the bending term is h bar squared k squared over two m, times psi. Watch it as k grows: tighter wiggles bend more, and the term grows like k squared.',
          'In words: the more sharply psi bends, the more kinetic energy it carries. Short wavelengths mean high kinetic energy, just as de Broglie’s relation suggests.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The potential term acts point by point',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const V = x => 1.6 * smoothstep(-0.6, 1.4, x), psi = x => Math.exp(-(x - 0.3) * (x - 0.3) / (2 * 0.95 * 0.95));
            const F = g.frame(130, 200, 1020, 360, [-4, 4], [-0.15, 1.95]);
            const xs = [], Vs = [];
            for (let i = 0; i <= 300; i++) { const x = -4 + 8 * i / 300; xs.push(x); Vs.push(V(x)); }
            g.ctx.save(); g.ctx.globalAlpha = a0; g.potential(F, xs, Vs, { alpha: 0.6, base: 0 }); g.ctx.restore();
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            g.text('V(x)', F.X(3.2), F.Y(1.6) - 16, { font: 'mono', size: 18, color: c.fg2, alpha: a0 });
            g.fn(F, psi, { color: c.purple, width: 3, alpha: a1 });
            g.fn(F, x => V(x) * psi(x), { color: c.coral, width: 3, alpha: a1 });
            g.tex('pl', '\\psi', F.X(-1.7), F.Y(psi(-1.7)) - 20, { size: 26, color: c.purple, alpha: a1 });
            g.tex('vl', 'V\\psi', F.X(2.1), F.Y(V(2.1) * psi(2.1)) - 26, { size: 26, color: c.coral, alpha: a1 });
            if (a2 > 0) {
              const t2 = since(s, 2), xsv = -3 + 6 * (0.5 - 0.5 * Math.cos(0.42 * t2));
              g.vline(F, xsv, { color: c.gold, width: 2, alpha: a2 });
              g.dot(F.X(xsv), F.Y(psi(xsv)), { r: 6, color: c.purple, alpha: a2 });
              g.dot(F.X(xsv), F.Y(V(xsv) * psi(xsv)), { r: 6, color: c.coral, alpha: a2 });
              g.text('V = ' + V(xsv).toFixed(2) + '   ψ = ' + psi(xsv).toFixed(2) + '   Vψ = ' + (V(xsv) * psi(xsv)).toFixed(2), F.x, F.y - 20, { font: 'mono', size: 20, color: c.gold, alpha: a2 });
            }
            g.md('cmp', 'The bending term links each point to its **neighbors**. The potential term uses **this point only**.', 640, 628, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'The potential term is the simplest. At each point x, multiply psi by the potential energy at that point.',
          'Here the gray curve is a potential that rises to a plateau, and the purple curve is psi. Their product, in coral, is zero wherever the potential is zero.',
          'Follow the gold line across. At each point the coral value is just V times psi there. No derivatives and no neighbors, only the value at that point.',
          'So the bending term links each point to its neighbors, while the potential term acts on each point alone.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Every term is an energy times $\\Psi$', size: 'sm',
          lines: [
            { tex: '\\Big[\\,i\\hbar\\,\\pdv{\\Psi}{t}\\,\\Big] = (\\text{J·s})\\cdot\\frac{[\\Psi]}{\\text{s}} = \\text{J}\\,[\\Psi]', note: 'the seconds cancel', at: 1 },
            { tex: '\\Big[\\,\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2}\\,\\Big] = \\frac{\\text{J}^2\\,\\text{s}^2}{\\text{kg}}\\cdot\\frac{[\\Psi]}{\\text{m}^2}', note: 'two $x$ derivatives: divide by meters twice', at: 2 },
            { tex: '\\text{J} = \\frac{\\text{kg·m}^2}{\\text{s}^2} \\;\\Longrightarrow\\; \\frac{\\text{J}^2\\,\\text{s}^2}{\\text{kg·m}^2} = \\text{J}\\cdot\\frac{\\text{kg·m}^2}{\\text{s}^2}\\cdot\\frac{\\text{s}^2}{\\text{kg·m}^2} = \\text{J}', note: 'replace one joule', at: 3 },
            { tex: '\\big[\\,V\\Psi\\,\\big] = \\text{J}\\,[\\Psi]', note: 'all three terms: an energy times $\\Psi$', at: 4, box: true }
          ]
        },
        say: [
          'A good check on any equation is its units. Here every term turns out to be an energy times the units of psi.',
          'On the left, h bar is in joule seconds, and the time derivative divides by seconds. The seconds cancel, leaving joules times the units of psi.',
          'In the bending term, h bar squared is joules squared times seconds squared, the mass is in kilograms, and two x derivatives divide by meters squared.',
          'Write one of the joules as a kilogram meter squared per second squared. The kilograms, meters, and seconds all cancel, leaving joules.',
          'And V is a potential energy, so V psi is joules times psi too. The right side is the energy, or Hamiltonian, acting on psi.'
        ]
      },
      {
        section: 'First order in time',
        show: {
          type: 'eq', title: 'The present fixes the future',
          lines: [
            { tex: '\\pdv{\\Psi}{t} = \\frac{1}{i\\hbar}\\Big[-\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} + V\\Psi\\Big]', note: 'the right side needs only $\\Psi$ now', at: 1 },
            { tex: '\\Psi(x, t + \\Delta t) \\approx \\Psi(x, t) + \\Delta t\\,\\pdv{\\Psi}{t}', note: 'one small step forward; then repeat', at: 2 },
            { tex: '\\Psi(x, 0) \\;\\Longrightarrow\\; \\Psi(x, t) \\ \\text{ at every later } t', note: 'as $\\dv{y}{t} = ky$ needs one starting value (M4.1)', at: 3, box: true }
          ]
        },
        say: [
          'Here is a key structural fact. The equation contains only the first derivative in time.',
          'Divide both sides by i h bar. The right side needs only psi as it is now, its values and its bending, so it gives the rate of change everywhere.',
          'Take a small step forward in time at that rate, then compute the rate again, and step again. Each step needs nothing but the current psi.',
          'So the whole future follows from psi at one moment, just as the equation d y d t equals k y in Part One needed only one starting value.'
        ],
        ask: { q: 'To predict $\\Psi(x,t)$ at all later times, which of these must you be given?', choices: ['$\\Psi(x,0)$, together with $V$ and $m$', '$\\Psi(x,0)$ and also $\\partial\\Psi/\\partial t$ at $t = 0$', 'The starting position and velocity of the particle', '$|\\Psi(x,0)|^2$, together with $V$ and $m$'], answer: 0, explain: 'The equation is first order in time: it computes $\\partial\\Psi/\\partial t$ from $\\Psi$ itself. So $\\Psi(x,0)$, with the potential and the mass, fixes the future. $|\\Psi(x,0)|^2$ alone is not enough, because it forgets the phase, as the next scene shows.' }
      },
      {
        show: {
          type: 'canvas', title: 'The state is the whole function',
          draw(g, s) {
            const c = g.c, sg = 0.9, k0 = 2;
            const t = s.cue >= 2 ? Math.min(4, 0.7 * Math.max(0, s.T - s.cues[2] - 0.4)) : 0;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            g.text('Newton: second order in time', 110, 168, { font: 'heading', size: 24, alpha: a0 });
            g.md('nL', 'The starting state is a position and a velocity, $x(0)$ and $v(0)$.', 110, 192, { size: 21, color: c.fg2, anchor: 'nw', width: 500, alpha: a0 });
            g.text('Schrödinger: first order in time', 700, 168, { font: 'heading', size: 24, alpha: a1 });
            g.md('sR', 'The starting state is the whole function $\\Psi(x,0)$.', 700, 192, { size: 21, color: c.fg2, anchor: 'nw', width: 470, alpha: a1 });
            const F1 = g.frame(110, 300, 1060, 130, [-14, 14], [0, 0.48]), F2 = g.frame(110, 470, 1060, 130, [-14, 14], [0, 0.48]);
            [[F1, k0, 'phase winds one way'], [F2, -k0, 'phase winds the other way']].forEach(([F, k, lab]) => {
              const S = sampleC(x => freePacket(x, t, 0, sg, k), -14, 14, 481);
              g.hline(F, 0, { color: c.axis, alpha: a1 });
              phaseFill(g, F, S, a1);
              g.text(lab, F.x, F.y - 6, { font: 'mono', size: 17, color: c.fg3, alpha: a1 });
            });
            g.md('cap', 'Same $|\\Psi|^2$ at $t = 0$. Different phases, different futures.', 640, 645, { size: 24, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Compare Newton’s law. It is second order in time, so you must give a starting position and a starting velocity.',
          'Here the starting state is the whole function psi at one moment. So where is the velocity?',
          'In the phase. These two packets have the same absolute square, but their phases wind in opposite directions. Let them go, and one moves right while the other moves left.',
          'In words: the absolute square says where the particle is likely to be, and the phase says where it is going.'
        ],
        hold: 1
      },
      {
        section: 'Linearity',
        show: {
          type: 'eq', title: 'Linearity: solutions add', size: 'sm',
          lines: [
            { tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2}{x^2} + V, \\qquad i\\hbar\\,\\pdv{\\Psi}{t} = \\hat H\\Psi', note: 'the right side as one operator (M5.5)', at: 0 },
            { tex: '\\Psi = c_1\\Psi_1 + c_2\\Psi_2', note: '$\\Psi_1, \\Psi_2$ solutions; $c_1, c_2$ any complex constants', at: 1 },
            { tex: '\\pdv{\\Psi}{t} = c_1\\pdv{\\Psi_1}{t} + c_2\\pdv{\\Psi_2}{t}, \\qquad \\hat H\\Psi = c_1\\hat H\\Psi_1 + c_2\\hat H\\Psi_2', note: 'derivatives and multiplying by $V$ respect sums', at: 2 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = c_1\\Big(i\\hbar\\,\\pdv{\\Psi_1}{t}\\Big) + c_2\\Big(i\\hbar\\,\\pdv{\\Psi_2}{t}\\Big) = c_1\\hat H\\Psi_1 + c_2\\hat H\\Psi_2', note: 'each $\\Psi_j$ solves the equation', at: 3 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = \\hat H\\Psi', note: 'the combination solves it too', at: 4, box: true }
          ]
        },
        say: [
          'The last structural fact is linearity. Collect the right side into one operator, H hat: the bending term plus V times psi.',
          'Suppose psi one and psi two are both solutions, and c one and c two are any complex constants. Try the combination.',
          'The time derivative of a sum is the sum of the derivatives, and constants come out front. H hat splits the same way, since second derivatives and multiplying by V both respect sums.',
          'So the left side is c one times i h bar times the rate of change of psi one, plus the same for psi two, and each equals H hat on its own psi.',
          'Recombine, and we get H hat acting on the combination. The combination solves the equation too. This is the superposition principle.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Superposition at work',
          draw(g, s) {
            const c = g.c, sg = 1.2, r2 = Math.SQRT1_2;
            const t = cueClock(s, [0, 1.6, 3.2, 4.8], 0.05);
            const S = sampleC(x => { const p = freePacket(x, t, -6, sg, 2.5), q = freePacket(x, t, 6, sg, -2.5); return [r2 * (p[0] + q[0]), r2 * (p[1] + q[1])]; }, -12, 12, 961);
            const F = g.frame(110, 190, 1060, 400, [-12, 12], [0, 0.56]);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            phaseFill(g, F, S, a0);
            g.fn(F, x => { const p = freePacket(x, t, -6, sg, 2.5); return 0.5 * (p[0] * p[0] + p[1] * p[1]); }, { color: c.teal, width: 2, alpha: 0.85 * a1, n: 600 });
            g.fn(F, x => { const q = freePacket(x, t, 6, sg, -2.5); return 0.5 * (q[0] * q[0] + q[1] * q[1]); }, { color: c.coral, width: 2, alpha: 0.85 * a1, n: 600 });
            g.tex('lab', '|\\Psi_1 + \\Psi_2|^2 / 2', F.x, F.y - 20, { size: 24, anchor: 'w', alpha: a0 });
            g.tex('l1', '\\text{each part alone}', F.x + F.w, F.y - 20, { size: 22, anchor: 'e', color: c.fg2, alpha: a1 });
            g.text('x', F.x + F.w, F.Y(0) + 26, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a0 });
            g.text('t = ' + t.toFixed(1) + '   (units ħ = m = 1)', F.x, F.y + F.h + 44, { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
          }
        },
        say: [
          'Here is superposition at work. Two packets, each a solution on its own, move toward each other.',
          'Where they overlap, the absolute square of their sum shows stripes: the same cross term as behind two slits. The thin curves show each part alone.',
          'Then they pass through each other. Each part simply follows the equation, as if the other were not there.',
          'In words: because the equation is linear, amplitudes add. That is exactly the rule the two-slit experiment demanded.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'One factor of $i$ turns fading into turning',
          draw(g, s) {
            const c = g.c, sg = 0.8, D = 0.5;
            const per = 10, tl = ((s.T % per) + per) % per, fade = Math.min(1, tl / 0.4, (per - tl) / 0.5), t = 0.55 * tl;
            const FL = g.frame(110, 300, 470, 220, [-8, 8], [0, 0.56]), FR = g.frame(700, 300, 470, 220, [-8, 8], [0, 0.56]);
            const aL = g.alpha(s, 0), aR = g.alpha(s, 1);
            g.text('Heat equation (M4.5)', 110, 172, { font: 'heading', size: 26, alpha: aL });
            g.tex('heq', '\\pdv{u}{t} = D\\,\\pdv{^2u}{x^2}', 110, 228, { size: 30, anchor: 'w', alpha: aL });
            g.text('Free Schrödinger equation', 700, 172, { font: 'heading', size: 26, alpha: aR });
            g.tex('seq', '\\pdv{\\Psi}{t} = \\frac{i\\hbar}{2m}\\,\\pdv{^2\\Psi}{x^2}', 700, 228, { size: 30, anchor: 'w', alpha: aR });
            g.text('divide by iħ, and use 1/i = −i', 700, 268, { font: 'mono', size: 15, color: c.fg3, alpha: aR });
            const q = 1 + D * t / (sg * sg), xs = [], u2 = [];
            for (let i = 0; i <= 300; i++) { const x = -8 + 16 * i / 300, u = Math.pow(TAU * sg * sg, -0.25) / Math.sqrt(q) * Math.exp(-x * x / (4 * (sg * sg + D * t))); xs.push(x); u2.push(u * u); }
            g.hline(FL, 0, { color: c.axis, alpha: aL });
            if (aL * fade > 0.003) { g.area(FL, xs, u2, { color: c.sky, alpha: 0.35 * aL * fade }); g.path(FL, xs, u2, { color: c.sky, width: 2.5, alpha: aL * fade }); }
            g.text('u²', FL.x + 6, FL.y + 10, { font: 'mono', size: 18, color: c.sky, alpha: aL });
            g.text('∫u² dx = ' + (1 / Math.sqrt(q)).toFixed(2), FL.x + FL.w, FL.y + 10, { font: 'mono', size: 19, color: c.sky, align: 'right', alpha: aL });
            const S = sampleC(x => freePacket(x, t, 0, sg, 0), -8, 8, 321);
            g.hline(FR, 0, { color: c.axis, alpha: aR });
            phaseFill(g, FR, S, aR * fade);
            g.text('|Ψ|²', FR.x + 6, FR.y + 10, { font: 'mono', size: 18, color: c.fg2, alpha: aR });
            g.text('∫|Ψ|² dx = 1.00', FR.x + FR.w, FR.y + 10, { font: 'mono', size: 19, color: c.fg, align: 'right', alpha: aR });
            const a2 = g.alpha(s, 2);
            g.tex('mL', 'e^{ikx} \\;\\to\\; e^{-Dk^2t}\\,e^{ikx}', FL.x + FL.w / 2, 585, { size: 28, color: c.sky, alpha: a2 });
            g.tex('mR', 'e^{ikx} \\;\\to\\; e^{-i\\hbar k^2t/2m}\\,e^{ikx}', FR.x + FR.w / 2, 585, { size: 28, color: c.purple, alpha: a2 });
            g.text('each wave fades', FL.x + FL.w / 2, 636, { size: 20, color: c.fg2, align: 'center', alpha: a2 });
            g.text('each wave only turns', FR.x + FR.w / 2, 636, { size: 20, color: c.fg2, align: 'center', alpha: a2 });
          }
        },
        say: [
          'One last comparison shows what the factor i does. In the heat equation from Part One, temperature changes at a rate D times its bending, so a hot spot spreads and fades.',
          'With no potential, divide the Schrödinger equation by i h bar. It has exactly the same form, but the constant is i h bar over two m, an imaginary number.',
          'That factor of i turns fading into turning. Each wave inside psi only turns its phase, so psi spreads while its total probability stays at one. Lesson 1.6 proves it.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The Schrödinger equation: $i\\hbar\\,\\partial_t\\Psi = -\\frac{\\hbar^2}{2m}\\partial_x^2\\Psi + V\\Psi$.',
            'The bending term carries kinetic energy; the potential term acts point by point. Every term is an energy times $\\Psi$.',
            'First order in time: $\\Psi(x,0)$ fixes the future, and the phase of $\\Psi$ stores where the particle is going.',
            'Linear: combinations of solutions are solutions, so amplitudes add.'
          ]
        },
        say: [
          'To recap.',
          'The Schrödinger equation sets i h bar times the rate of change of psi equal to a bending term plus a potential term.',
          'The bending term carries the kinetic energy, the potential term acts point by point, and every term is an energy times psi.',
          'The equation is first order in time, so psi now fixes psi later, and the phase stores where the particle is going.',
          'And it is linear, so solutions add. Next, we test the equation on the simplest wave of all, a plane wave.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q1aTerms', title: 'Reading the equation term by term',
        config: { state: 'rest', potential: 'none' },
        intro: 'Units $\\hbar = m = 1$. The top panel is $\\Psi$ (real part purple, imaginary part teal) with the potential in gray. The next two panels are the two terms on the right side of the equation, the bending term $-\\tfrac12\\,\\partial_x^2\\Psi$ and the potential term $V\\Psi$. The bottom panel is their sum divided by $i$: the rate of change $\\partial\\Psi/\\partial t$. **Step** advances time by a small amount; **Play** keeps going.',
        tasks: [
          'With **Bump at rest** and no potential, $\\Psi$ starts out real. Before you look at the bottom panel, predict whether $\\partial\\Psi/\\partial t$ is real or imaginary. Then check, and explain it with the factor $1/i = -i$.',
          'Where is the bending term largest for the bump: at its peak, on its sides, or far away? Predict, then compare with the second panel. Where does it change sign?',
          'Choose **Wiggly bump**. Predict how the bending term compares with the plain bump, then look. Relate what you see to the factor $k^2$ in $-\\tfrac12\\,\\partial_x^2 \\sin kx = \\tfrac12 k^2 \\sin kx$.',
          'Choose the **Step** potential. Predict where $V\\Psi$ is zero, then check the third panel. Which part of $\\Psi$ does the potential term act on, and which part does it leave alone?',
          'Choose **Moving packet** and press **Play**. Watch the **total probability** readout while $\\Psi$ moves and spreads. Predict whether it will change, then check. (Lesson 1.6 proves what you see.)'
        ]
      }
    ],
    examples: [
      {
        title: 'How big is the bending term for an electron?',
        prompt: 'An electron’s wave function changes appreciably over a distance of about $\\ell = 0.10$ nm. Estimate the size of the bending term, as an energy, in electron volts. Then repeat for a proton, and for an electron spread over $\\ell = 10$ nm. Use $\\hbar c = 197.3$ eV·nm, $m_ec^2 = 0.511$ MeV, and $m_pc^2 = 938$ MeV.',
        steps: [
          '**Why that combination.** If $\\Psi$ changes by about its own size over a distance $\\ell$, then $\\partial^2\\Psi/\\partial x^2$ is roughly $\\Psi/\\ell^2$. The bending term is then roughly $\\dfrac{\\hbar^2}{2m\\ell^2}\\,\\Psi$: an energy times $\\Psi$.',
          '**Use energy units.** Multiply top and bottom by $c^2$: $\\dfrac{\\hbar^2}{2m\\ell^2} = \\dfrac{(\\hbar c)^2}{2(mc^2)\\,\\ell^2}$. Now everything is in eV and nm.',
          '**The electron’s constant.** $\\dfrac{(\\hbar c)^2}{2m_ec^2} = \\dfrac{(197.3\\ \\text{eV·nm})^2}{2(511\\,000\\ \\text{eV})} = 0.0381\\ \\text{eV·nm}^2$.',
          '**Electron, 0.10 nm.** Divide by $\\ell^2 = 0.010\\ \\text{nm}^2$: about $3.8$ eV, the energy scale of chemistry.',
          '**Proton.** Its mass is $938/0.511 = 1836$ times larger, so the energy is 1836 times smaller: about $2.1\\times10^{-3}$ eV.',
          '**Electron, 10 nm.** Now $\\ell$ is 100 times larger, so the energy is $100^2 = 10^4$ times smaller: about $3.8\\times10^{-4}$ eV.',
          '**Interpretation.** Confining a light particle to atomic size costs electron volts. Spreading it out, or making it heavier, shrinks the bending term. Quantum effects are strongest for light, tightly confined particles.'
        ],
        takeaway: 'Estimate a derivative by dividing by the length over which the function changes. Convert $\\hbar^2/2m$ to energy units with $\\hbar c$ and $mc^2$: for an electron it is $0.0381$ eV·nm².'
      },
      {
        title: 'Sums work, products do not',
        prompt: 'Suppose $\\Psi_1$ and $\\Psi_2$ both solve the Schrödinger equation with the same potential $V$. Show that $\\Psi_1 + \\Psi_2$ is a solution, and find the condition for the product $\\Psi_1\\Psi_2$ to be one. Primes denote $x$ derivatives.',
        steps: [
          '**The sum, left side.** $i\\hbar\\,\\partial_t(\\Psi_1 + \\Psi_2) = i\\hbar\\,\\partial_t\\Psi_1 + i\\hbar\\,\\partial_t\\Psi_2$.',
          '**Use the equation for each.** That equals $\\hat H\\Psi_1 + \\hat H\\Psi_2 = \\hat H(\\Psi_1 + \\Psi_2)$, since second derivatives and multiplication by $V$ distribute over sums. So the sum is a solution.',
          '**The product, left side.** By the product rule, $i\\hbar\\,\\partial_t(\\Psi_1\\Psi_2) = (i\\hbar\\,\\partial_t\\Psi_1)\\,\\Psi_2 + \\Psi_1\\,(i\\hbar\\,\\partial_t\\Psi_2) = (\\hat H\\Psi_1)\\,\\Psi_2 + \\Psi_1\\,(\\hat H\\Psi_2)$.',
          '**Write it out.** That is $-\\dfrac{\\hbar^2}{2m}\\big(\\Psi_1^{\\prime\\prime}\\Psi_2 + \\Psi_1\\Psi_2^{\\prime\\prime}\\big) + 2V\\Psi_1\\Psi_2$.',
          '**The product, right side.** The product rule twice gives $(\\Psi_1\\Psi_2)^{\\prime\\prime} = \\Psi_1^{\\prime\\prime}\\Psi_2 + 2\\Psi_1^{\\prime}\\Psi_2^{\\prime} + \\Psi_1\\Psi_2^{\\prime\\prime}$, so $\\hat H(\\Psi_1\\Psi_2) = -\\dfrac{\\hbar^2}{2m}\\big(\\Psi_1^{\\prime\\prime}\\Psi_2 + 2\\Psi_1^{\\prime}\\Psi_2^{\\prime} + \\Psi_1\\Psi_2^{\\prime\\prime}\\big) + V\\Psi_1\\Psi_2$.',
          '**Subtract.** Left minus right is $\\dfrac{\\hbar^2}{m}\\,\\Psi_1^{\\prime}\\Psi_2^{\\prime} + V\\Psi_1\\Psi_2$.',
          '**Condition.** The product is a solution only if $\\dfrac{\\hbar^2}{m}\\Psi_1^{\\prime}\\Psi_2^{\\prime} + V\\Psi_1\\Psi_2 = 0$ at every $x$ and $t$, which almost never holds. Linearity covers sums and constant multiples, not products.'
        ],
        takeaway: 'To test whether something solves the equation, compute both sides separately and compare. Sums and constant multiples always pass; products and powers generally fail.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Which term', prompt: 'Which term of the Schrödinger equation depends on how sharply $\\Psi$ bends?', choices: ['$i\\hbar\\,\\partial\\Psi/\\partial t$', '$-\\dfrac{\\hbar^2}{2m}\\,\\partial^2\\Psi/\\partial x^2$', '$V\\Psi$', 'none of them'], answer: 1, why: ['That is the rate of change in time, on the left side.', 'The second $x$ derivative measures bending, and this term carries the kinetic energy.', 'That multiplies $\\Psi$ by the potential at each point; it does not look at neighboring points.', 'The second derivative term does.'], hints: ['Bending is measured by the second derivative along the line.'], solution: 'The kinetic term $-\\dfrac{\\hbar^2}{2m}\\,\\partial^2\\Psi/\\partial x^2$. The second $x$ derivative measures how fast the slope changes, which is the bending of the curve.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Partial derivatives', prompt: 'For $f(x,t) = x^3t^2$, evaluate $\\partial^2 f/\\partial x^2$ at $x = 2$, $t = 3$.', answer: 108, hints: ['Hold $t$ fixed and differentiate twice in $x$.'], solution: 'Holding $t$ fixed, $\\partial f/\\partial x = 3x^2t^2$ and $\\partial^2 f/\\partial x^2 = 6x\\,t^2$. At $x = 2$, $t = 3$: $6(2)(9) = 108$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Units of h bar', prompt: 'In SI units, what are the units of $\\hbar$?', choices: ['J·s', 'J/s', 'J·m', 'kg·m/s'], answer: 0, why: ['Energy times time: $\\hbar\\omega$ is an energy when $\\omega$ is in $\\text{s}^{-1}$.', 'Then $\\hbar\\,\\partial\\Psi/\\partial t$ would not be an energy times $\\Psi$.', 'J·m is the unit of $\\hbar c$, not of $\\hbar$.', 'Those are units of momentum, which is $\\hbar k$, not $\\hbar$.'], hints: ['$i\\hbar\\,\\partial\\Psi/\\partial t$ must be an energy times $\\Psi$, and $\\partial/\\partial t$ divides by seconds.'], solution: 'Joule seconds. Since $\\partial/\\partial t$ divides by seconds, $\\hbar$ must supply joules times seconds for $i\\hbar\\,\\partial\\Psi/\\partial t$ to be an energy times $\\Psi$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'h bar in eV·s', prompt: 'Convert $\\hbar = 1.055\\times10^{-34}$ J·s to eV·s, using $1\\ \\text{eV} = 1.602\\times10^{-19}$ J.', answer: 6.586e-16, tol: 0.01, units: 'eV·s', hints: ['Divide the value in joule seconds by the number of joules in one electron volt.'], solution: '$\\hbar = \\dfrac{1.055\\times10^{-34}\\ \\text{J·s}}{1.602\\times10^{-19}\\ \\text{J/eV}} = 6.59\\times10^{-16}$ eV·s. In these units, an energy of 1 eV makes a phase turn at $1/\\hbar \\approx 1.5\\times10^{15}$ radians per second.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Size of the bending term', prompt: 'An electron’s wave function changes appreciably over $\\ell = 0.20$ nm. Estimate the bending term as an energy, $\\hbar^2/(2m_e\\ell^2)$, in eV. Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511$ MeV.', answer: 0.952, units: 'eV', hints: ['Write $\\dfrac{\\hbar^2}{2m\\ell^2} = \\dfrac{(\\hbar c)^2}{2(mc^2)\\ell^2}$.'], solution: '$\\dfrac{(\\hbar c)^2}{2m_ec^2} = \\dfrac{(197.3)^2}{2(511\\,000)}$ eV·nm² $= 0.0381$ eV·nm². Dividing by $\\ell^2 = 0.040$ nm² gives about $0.95$ eV. Doubling the length from 0.10 nm to 0.20 nm cut the energy by a factor of four.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Which are solutions', prompt: 'Suppose $\\Psi_1$ and $\\Psi_2$ both solve the Schrödinger equation with the same potential. Which of these are also solutions? Select all that apply.', choices: ['$\\Psi_1 + \\Psi_2$', '$(2 - 3i)\\,\\Psi_1$', '$\\Psi_1\\Psi_2$', '$\\Psi_1^2$', '$(\\Psi_1 - \\Psi_2)/\\sqrt2$'], answer: [0, 1, 4], hints: ['Linearity covers sums and constant multiples, with complex constants allowed.', 'The second worked example shows what goes wrong with a product; a square is a product too.'], solution: 'Sums and constant multiples are solutions by linearity, so (a), (b), and (e) work; the constants may be complex. The product (c) fails, as the second worked example shows: the two sides differ by $\\frac{\\hbar^2}{m}\\Psi_1^{\\prime}\\Psi_2^{\\prime} + V\\Psi_1\\Psi_2$. The square (d) is the product of $\\Psi_1$ with itself, so it fails for the same reason.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'One small step', prompt: 'At one point, $\\Psi = 0.40\\ \\text{nm}^{-1/2}$ (a real number) and the right side of the equation there is $\\hat H\\Psi = (2.0\\ \\text{eV})\\,\\Psi$. Take one small time step, $\\Psi(t + \\Delta t) \\approx \\Psi(t) + \\Delta t\\,\\partial\\Psi/\\partial t$, with $\\Delta t = 1.0\\times10^{-17}$ s and $\\hbar = 6.582\\times10^{-16}$ eV·s. What is the imaginary part of $\\Psi$ at that point after the step, in $\\text{nm}^{-1/2}$?', answer: -0.0122, hints: ['$\\partial\\Psi/\\partial t = \\hat H\\Psi/(i\\hbar)$, and $1/i = -i$.', 'So $\\partial\\Psi/\\partial t = -i\\,(2.0\\ \\text{eV})(0.40)/\\hbar$.'], solution: '$\\dfrac{\\partial\\Psi}{\\partial t} = \\dfrac{\\hat H\\Psi}{i\\hbar} = -i\\,\\dfrac{(2.0\\ \\text{eV})(0.40\\ \\text{nm}^{-1/2})}{6.582\\times10^{-16}\\ \\text{eV·s}} = -i\\,(1.22\\times10^{15})\\ \\text{nm}^{-1/2}/\\text{s}$. Multiplying by $\\Delta t$ gives a change of $-0.0122\\,i\\ \\text{nm}^{-1/2}$, so the imaginary part becomes $-0.0122$. The change is at right angles to the real value $0.40$: the arrow at this point has started to turn clockwise.' },
      { id: 'p8', level: 3, type: 'open', tag: 'A real wave function cannot stay real', prompt: 'Suppose that at $t = 0$ the wave function is real everywhere and $V$ is real. Show that $\\partial\\Psi/\\partial t$ at $t = 0$ is purely imaginary. Then explain why $\\Psi$ cannot stay real at later times unless $\\hat H\\Psi = 0$ everywhere.', hints: ['If $\\Psi$ is real, so is $\\hat H\\Psi$: second derivatives of a real function are real, and $V$ is real.', 'Then $\\partial\\Psi/\\partial t = \\hat H\\Psi/(i\\hbar) = -i\\,\\hat H\\Psi/\\hbar$.'], solution: 'If $\\Psi(x,0)$ is real, then $\\partial^2\\Psi/\\partial x^2$ is real, and so is $V\\Psi$ because $V$ is real. So $\\hat H\\Psi$ is real at every point. The equation gives $\\dfrac{\\partial\\Psi}{\\partial t} = \\dfrac{\\hat H\\Psi}{i\\hbar} = -\\dfrac{i}{\\hbar}\\,\\hat H\\Psi$, which is $-i$ times a real number: purely imaginary. A short time later, $\\Psi \\approx \\Psi(x,0) - \\dfrac{i\\,\\Delta t}{\\hbar}\\hat H\\Psi$ has a nonzero imaginary part wherever $\\hat H\\Psi \\ne 0$. So a real wave function stays real only if $\\hat H\\Psi = 0$ everywhere. The equation itself forces wave functions to be complex.' },
      { id: 'p9', level: 3, type: 'choice', tag: 'Squeezing a solution', prompt: 'Suppose $\\Psi(x,t)$ solves the free Schrödinger equation, $i\\hbar\\,\\partial_t\\Psi = -\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi$. Which of these is also a solution, for every such $\\Psi$?', choices: ['$\\Psi(2x, 2t)$', '$\\Psi(2x, 4t)$', '$\\Psi(4x, 2t)$', '$2\\,\\Psi(x, 2t)$'], answer: 1, why: ['Squeezing $x$ by 2 multiplies the bending term by 4, but the time derivative only by 2.', 'Correct: the time derivative and the bending term both pick up the same factor, 4.', 'Here the bending term picks up a factor 16, and the time derivative only 2.', 'The factor 2 in front is harmless by linearity, but $\\Psi(x, 2t)$ doubles the time derivative and leaves the bending term alone.'], hints: ['Let $\\Phi(x,t) = \\Psi(ax, bt)$. By the chain rule, $\\partial_t\\Phi = b\\,\\partial_t\\Psi$ and $\\partial_x^2\\Phi = a^2\\,\\partial_x^2\\Psi$, with the derivatives of $\\Psi$ evaluated at $(ax, bt)$.', 'Substitute into the equation. The two sides balance for every $\\Psi$ only if $b = a^2$.'], solution: 'Let $\\Phi(x,t) = \\Psi(ax, bt)$. By the chain rule, $\\partial_t\\Phi = b\\,\\partial_t\\Psi$ and $\\partial_x^2\\Phi = a^2\\,\\partial_x^2\\Psi$, with the derivatives of $\\Psi$ taken at the point $(ax, bt)$. Since $\\Psi$ solves the equation at every point, $i\\hbar\\,\\partial_t\\Psi = -\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi$ there. So $i\\hbar\\,\\partial_t\\Phi = b\\Big(-\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi\\Big)$, while $-\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Phi = a^2\\Big(-\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi\\Big)$. These agree for every $\\Psi$ only when $b = a^2$. Only $\\Psi(2x, 4t)$ has $b = a^2$; a constant factor in front never matters, by linearity. In words: squeeze a wave function to half its width and everything happens four times as fast, because the bending term grows as one over the width squared, as in the first worked example.' }
    ],
    keyIdeas: [
      'The Schrödinger equation is $i\\hbar\\,\\partial_t\\Psi = -\\frac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi + V\\Psi$, with $\\hbar = h/2\\pi = 1.055\\times10^{-34}$ J·s.',
      'The kinetic term is $-\\hbar^2/2m$ times the bending of $\\Psi$: sharper bending means more kinetic energy. The potential term multiplies $\\Psi$ by $V$ point by point.',
      'Every term has units of energy times the units of $\\Psi$; the right side is the energy operator $\\hat H$ acting on $\\Psi$.',
      'The equation is first order in time, so $\\Psi(x,0)$ alone fixes $\\Psi(x,t)$. The direction of motion is stored in the phase of $\\Psi$.',
      'The equation is linear: any combination $c_1\\Psi_1 + c_2\\Psi_2$ of solutions is a solution. This is the superposition principle, and it is why amplitudes add.'
    ],
    equations: [
      { label: 'Schrödinger equation', tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} + V(x,t)\\,\\Psi' },
      { label: 'The energy operator', tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2}{x^2} + V, \\qquad i\\hbar\\,\\pdv{\\Psi}{t} = \\hat H\\Psi' },
      { label: 'Reduced Planck constant', tex: '\\hbar = \\frac{h}{2\\pi} = 1.055\\times10^{-34}\\ \\text{J·s} = 6.582\\times10^{-16}\\ \\text{eV·s}' },
      { label: 'Superposition', tex: '\\Psi_1, \\Psi_2 \\text{ solutions} \\;\\Longrightarrow\\; c_1\\Psi_1 + c_2\\Psi_2 \\text{ is a solution}' }
    ],
    terms: [
      { term: 'Schrödinger equation', def: 'The equation $i\\hbar\\,\\partial_t\\Psi = \\hat H\\Psi$ that determines how a wave function changes in time.' },
      { term: 'Hamiltonian', def: 'The energy operator $\\hat H = -\\frac{\\hbar^2}{2m}\\partial_x^2 + V$ on the right side of the Schrödinger equation.' },
      { term: 'Kinetic (bending) term', def: 'The term $-\\frac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi$, which grows with how sharply $\\Psi$ bends.' },
      { term: 'Reduced Planck constant', def: '$\\hbar = h/2\\pi \\approx 1.055\\times10^{-34}$ J·s, the constant that sets the scale of quantum effects.' },
      { term: 'First order in time', def: 'Containing only the first time derivative, so that one starting function fixes all later times.' },
      { term: 'Superposition principle', def: 'Because the Schrödinger equation is linear, any linear combination of solutions is a solution.' }
    ],
    further: [
      'E. Schrödinger, *Annalen der Physik* 79, 361 (1926), the first of the papers in which the equation appeared, there for stationary states.',
      'Lesson 1.4 tests the equation on a plane wave; Lesson 1.6 proves that it keeps the total probability at one.'
    ]
  });

  // =====================================================================================
  // 1.4  Testing a plane wave
  // =====================================================================================
  const BARRIER = x => (Math.abs(x) < 0.5 ? 2.4 : 0);

  QM.lesson({
    id: 'q1l4',
    title: 'Testing a plane wave',
    hook: 'Substituting a single wave into the equation gives E = ħω and p = ħk.',
    objectives: [
      'Compute $\\partial\\Psi/\\partial t$ and $\\partial^2\\Psi/\\partial x^2$ for a plane wave $A\\,e^{i(kx - \\omega t)}$, one step at a time.',
      'Show that a plane wave solves the free Schrödinger equation exactly when $\\omega = \\hbar k^2/2m$.',
      'Use $E = \\hbar\\omega$ and $p = \\hbar k$ to read that condition as $E = p^2/2m$, and compute energies from wavelengths.',
      'Explain why a single plane wave cannot be normalized, and why a real particle is a packet of plane waves.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.4', title: 'Testing a plane wave', sub: 'Put the simplest wave into the equation, and out come energy and momentum' },
        say: ['Last lesson we met the Schrödinger equation. Now we put it to work on the simplest wave there is, a plane wave.', 'The test takes a few lines of calculus, and what comes out is the link between waves and particles: energy and momentum.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The candidate: a plane wave, $A\\,e^{i(kx - \\omega t)}$', 'Its derivatives in time and in space', 'Substitute: the dispersion relation', 'Reading it: $E = \\hbar\\omega$, $p = \\hbar k$, and $E = p^2/2m$', 'Why a real particle is a packet'] },
        say: ['Here is the plan.', 'First, the candidate solution, a plane wave, recalled from Part One.', 'Then its derivatives in time and in space, each step written out.', 'Substituting them into the equation gives a condition called the dispersion relation.', 'We then read that condition in the language of energy and momentum.', 'Finally, we see why one plane wave cannot describe a real particle, and what can.'],
        hold: 1
      },
      {
        section: 'The candidate',
        show: {
          type: 'canvas', title: 'Recall: a plane wave is a row of turning arrows (M1.4)',
          draw(g, s) {
            const c = g.c, k = 1.4, w = 1.1;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const t2 = since(s, 2), t = t2 < 0 ? 0 : t2;
            const F1 = g.frame(120, 185, 1040, 170, [-6, 6], [-1.35, 1.35]);
            g.hline(F1, 0, { color: c.axis, alpha: a0 });
            g.fn(F1, x => Math.cos(k * x - w * t), { color: c.purple, width: 3, alpha: a0, n: 500 });
            g.fn(F1, x => Math.sin(k * x - w * t), { color: c.teal, width: 2.5, alpha: a0, n: 500 });
            g.tex('re', '\\operatorname{Re}', F1.x + F1.w + 14, F1.y + 34, { size: 22, color: c.purple, anchor: 'w', alpha: a0 });
            g.tex('im', '\\operatorname{Im}', F1.x + F1.w + 14, F1.y + F1.h - 34, { size: 22, color: c.teal, anchor: 'w', alpha: a0 });
            g.tex('pw', '\\Psi = A\\,e^{i(kx - \\omega t)}', 640, 160, { size: 30, alpha: a0 });
            const y0 = 515, R = 21;
            for (let j = 0; j <= 24; j++) {
              const x = -6 + 0.5 * j, X = F1.X(x), th = k * x - w * t;
              g.circle(X, y0, R, { color: c.grid, width: 1.5, alpha: a0 });
              g.arrow(X, y0, X + 0.85 * R * Math.cos(th), y0 - 0.85 * R * Math.sin(th), { color: g.P.phaseColor(th, 'dark'), width: 3, head: 9, alpha: a0 });
            }
            g.line(F1.x, y0 + 42, F1.x + F1.w, y0 + 42, { color: c.axis, width: 1.5, alpha: a0 });
            g.text('x', F1.x + F1.w + 14, y0 + 42, { font: 'mono', size: 18, color: c.fg2, alpha: a0 });
            const ab = a1 * (1 - a2);
            if (ab > 0) {
              const xa = 0, xb = TAU / k, yb = F1.y - 8;
              g.line(F1.X(xa), yb, F1.X(xb), yb, { color: c.gold, width: 2.5, alpha: ab });
              g.line(F1.X(xa), yb - 8, F1.X(xa), yb + 8, { color: c.gold, width: 2.5, alpha: ab });
              g.line(F1.X(xb), yb - 8, F1.X(xb), yb + 8, { color: c.gold, width: 2.5, alpha: ab });
              g.tex('lam', '\\lambda = 2\\pi/k', F1.X(xb) + 14, yb, { size: 22, color: c.gold, anchor: 'w', alpha: ab });
              [xa, xb].forEach(x => g.circle(F1.X(x), y0, R + 5, { color: c.gold, width: 2.5, alpha: ab }));
            }
            g.text('each arrow turns clockwise: one turn every period 2π/ω', F1.x, y0 + 82, { font: 'mono', size: 16, color: c.gold, alpha: a2 });
          }
        },
        say: [
          'Recall from Part One the complex wave A times e to the i, k x minus omega t. A is a constant, k is the wave number, and omega is the angular frequency.',
          'At every point it is an arrow of the same length. Along the line, the arrows make one full turn every wavelength, two pi over k.',
          'In time, each arrow turns clockwise, once every period, two pi over omega. The real part is a cosine wave whose crests move to the right.',
          'This is our candidate. With no potential, does it solve the Schrödinger equation, and if so, for which omega?'
        ]
      },
      {
        section: 'The derivatives',
        show: {
          type: 'eq', title: 'The time derivative',
          lines: [
            { tex: '\\Psi = A\\,e^{i(kx - \\omega t)}, \\qquad V = 0', note: 'a free particle', at: 1 },
            { tex: '\\pdv{}{t}\\,e^{u} = e^{u}\\,\\pdv{u}{t}, \\qquad u = i(kx - \\omega t), \\qquad \\pdv{u}{t} = -i\\omega', note: 'chain rule, with $x$ held fixed', at: 2 },
            { tex: '\\pdv{\\Psi}{t} = -i\\omega\\,\\Psi', at: 3 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = i\\hbar\\,(-i\\omega)\\,\\Psi = -i^2\\,\\hbar\\omega\\,\\Psi = \\hbar\\omega\\,\\Psi', note: '$-i^2 = +1$', at: 4, box: true }
          ]
        },
        say: [
          'Start with the left side of the equation, which needs the time derivative.',
          'Our wave is psi equals A e to the i, k x minus omega t. There is no potential: this is a free particle.',
          'The exponential function is its own derivative, so by the chain rule we just multiply by the derivative of the exponent. Holding x fixed, that derivative is minus i omega.',
          'So the time derivative of psi is just minus i omega times psi.',
          'Multiply by i h bar. The factor i times minus i is minus i squared, which is plus one. The left side is h bar omega times psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The space derivatives',
          lines: [
            { tex: '\\pdv{u}{x} = ik \\quad\\Longrightarrow\\quad \\pdv{\\Psi}{x} = ik\\,\\Psi', note: 'now hold $t$ fixed', at: 1 },
            { tex: '\\pdv{^2\\Psi}{x^2} = ik\\,\\pdv{\\Psi}{x} = (ik)^2\\,\\Psi = -k^2\\,\\Psi', note: 'differentiate again; $i^2 = -1$', at: 2 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} = -\\frac{\\hbar^2}{2m}\\,(-k^2)\\,\\Psi = \\frac{\\hbar^2k^2}{2m}\\,\\Psi', note: 'the two minus signs cancel', at: 3, box: true }
          ]
        },
        say: [
          'Now the right side, which needs two x derivatives.',
          'Holding t fixed, the x derivative of the exponent is i k. So one x derivative multiplies psi by i k.',
          'A second derivative brings down another i k. That gives i k squared, which is minus k squared, times psi.',
          'Multiply by minus h bar squared over two m. The two minus signs cancel, and the right side is h bar squared k squared over two m, times psi: the bending term from last lesson.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Substitute into the equation',
          lines: [
            { tex: '\\hbar\\omega\\,\\Psi = \\frac{\\hbar^2k^2}{2m}\\,\\Psi', note: 'left side equals right side', at: 1 },
            { tex: '|\\Psi| = |A| \\ne 0 \\ \\text{ everywhere: divide both sides by } \\Psi', at: 2 },
            { tex: '\\hbar\\omega = \\frac{\\hbar^2k^2}{2m} \\qquad\\Longleftrightarrow\\qquad \\omega = \\frac{\\hbar k^2}{2m}', note: 'the free dispersion relation', at: 3, box: true }
          ]
        },
        say: [
          'Now set the two sides equal.',
          'The left side is h bar omega times psi, and the right side is h bar squared k squared over two m, times psi.',
          'Psi is never zero, since its absolute value is A at every point. So we may divide both sides by psi.',
          'What remains is a condition linking omega to k: omega equals h bar k squared over two m. It is called the dispersion relation.',
          'In words: a plane wave does solve the free equation, but only if its frequency and its wave number are tied together this way.'
        ],
        hold: 1.5,
        ask: { q: 'You double the wave number $k$ of a free plane wave. What happens to its angular frequency $\\omega$?', choices: ['It doubles', 'It becomes four times larger', 'It halves', 'It stays the same'], answer: 1, explain: '$\\omega = \\hbar k^2/2m$ grows as the square of $k$, so doubling $k$ multiplies $\\omega$ by four. Light in empty space is different: there $\\omega = ck$ grows in proportion to $k$.' }
      },
      {
        section: 'Energy and momentum',
        show: {
          type: 'eq', title: 'Reading the result',
          lines: [
            { tex: 'E = \\hbar\\omega', note: 'energy from frequency (Planck and Einstein, P.3)', at: 1 },
            { tex: 'p = \\frac{h}{\\lambda} = \\frac{h}{2\\pi}\\cdot\\frac{2\\pi}{\\lambda} = \\hbar k', note: 'de Broglie (P.3), with $k = 2\\pi/\\lambda$', at: 2 },
            { tex: '\\hbar\\omega = \\frac{(\\hbar k)^2}{2m}', note: 'the dispersion relation, regrouped', at: 3 },
            { tex: 'E = \\frac{p^2}{2m}', note: 'the kinetic energy of a free particle (P.1)', at: 4, box: true }
          ]
        },
        say: [
          'Now read the dispersion relation in the language of particles.',
          'In Part Two, a quantum of light carries energy h bar times its angular frequency. Take the same rule for matter: E equals h bar omega.',
          'De Broglie’s relation says p equals h over lambda. Write h as two pi times h bar; then two pi over lambda is k. So p equals h bar k.',
          'Now regroup the dispersion relation: h bar omega equals h bar k, squared, over two m.',
          'With E for h bar omega and p for h bar k, it says E equals p squared over two m: the kinetic energy of a free particle.',
          'In words: the Schrödinger equation has the classical link between energy and momentum built into its waves.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'An electron with a 0.20 nm wavelength', size: 'sm',
          lines: [
            { tex: 'pc = \\frac{hc}{\\lambda} = \\frac{1240\\ \\text{eV·nm}}{0.20\\ \\text{nm}} = 6200\\ \\text{eV}', note: 'work in energy units', at: 1 },
            { tex: 'E = \\frac{p^2}{2m} = \\frac{(pc)^2}{2mc^2} = \\frac{(6200\\ \\text{eV})^2}{2\\,(511\\,000\\ \\text{eV})} = 37.6\\ \\text{eV}', note: '$m_ec^2 = 0.511$ MeV', at: 2 },
            { tex: '\\omega = \\frac{E}{\\hbar} = \\frac{37.6\\ \\text{eV}}{6.582\\times10^{-16}\\ \\text{eV·s}} = 5.7\\times10^{16}\\ \\text{s}^{-1}', note: '$\\hbar$ in eV·s', at: 3, box: true }
          ]
        },
        say: [
          'Some numbers make this concrete. Take an electron whose wavelength is zero point two nanometers, about the size of an atom.',
          'Multiply the momentum by c to work in energy units. p c is h c over lambda: twelve hundred forty electron volt nanometers over zero point two nanometers, or sixty-two hundred electron volts.',
          'The energy is p c squared over two m c squared. With the electron’s rest energy of five hundred eleven thousand electron volts, that is about thirty-eight electron volts.',
          'And the phase turns at omega equals E over h bar: about five point seven times ten to the sixteen radians every second.'
        ]
      },
      {
        section: 'A wave with no location',
        show: {
          type: 'canvas', title: 'A plane wave cannot be normalized',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.tex('ab', '|\\Psi|^2 = |A|^2\\,\\big|e^{i(kx - \\omega t)}\\big|^2 = |A|^2', 640, 190, { size: 32, alpha: a0 });
            const F = g.frame(130, 300, 1020, 130, [-6, 6], [0, 1.15]);
            const ph = 1.5 * s.T, pw = sampleC(x => [0.8 * Math.cos(3 * x - ph), 0.8 * Math.sin(3 * x - ph)], -6, 6, 481);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            phaseFill(g, F, pw, a0);
            const ya = F.Y(0.32);
            g.arrow(F.x - 8, ya, F.x - 56, ya, { color: c.fg2, width: 2.5, alpha: a1 });
            g.arrow(F.x + F.w + 8, ya, F.x + F.w + 56, ya, { color: c.fg2, width: 2.5, alpha: a1 });
            g.text('and so on, forever', F.x + F.w, F.y - 14, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a1 });
            g.tex('inf', '\\int_{-\\infty}^{\\infty} |\\Psi|^2\\,\\dd x = |A|^2\\int_{-\\infty}^{\\infty}\\dd x = \\infty', 640, 520, { size: 30, alpha: a1 });
            g.md('no', 'A definite momentum $\\hbar k$, and no location at all: an idealization, not a particle.', 640, 615, { size: 25, color: c.gold, alpha: a2 });
          }
        },
        say: [
          'There is a catch. The absolute square of a plane wave is the absolute square of A, at every point and at every time.',
          'So the particle would be equally likely to be anywhere on the infinite line. The total area under the absolute square is infinite, for any nonzero A.',
          'A single plane wave therefore cannot be normalized. It has a perfectly definite momentum but no location at all. It is a useful idealization, not a particle.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Adding plane waves makes a packet',
          draw(g, s) {
            const c = g.c, k0 = 2.2, sk = 0.5;
            const N = s.cue >= 2 ? 15 : s.cue >= 1 ? 3 : 1, dk = N === 3 ? 0.48 : 0.22;
            const ks = [], ws = [];
            let wsum = 0;
            for (let j = 0; j < N; j++) { const kk = k0 + (j - (N - 1) / 2) * dk; ks.push(kk); const ww = Math.exp(-(kk - k0) * (kk - k0) / (4 * sk * sk)); ws.push(ww); wsum += ww; }
            const S = sampleC(x => { let re = 0, im = 0; for (let j = 0; j < N; j++) { re += ws[j] * Math.cos(ks[j] * x); im += ws[j] * Math.sin(ks[j] * x); } return [re / wsum, im / wsum]; }, -12, 12, 961);
            const F = g.frame(110, 250, 1060, 300, [-12, 12], [0, 1.15]);
            const aN = g.alpha(s, Math.min(s.cue, 2), 0.8);
            g.hline(F, 0, { color: c.axis });
            phaseFill(g, F, S, s.cue >= 1 ? aN : 1);
            g.text('|Ψ|² of a sum of ' + N + (N === 1 ? ' plane wave' : ' plane waves'), F.x, F.y - 26, { font: 'mono', size: 18, color: c.fg2 });
            // the wave numbers used, as a small bar chart
            const B = g.frame(870, 150, 300, 70, [k0 - 1.9, k0 + 1.9], [0, 1.1]);
            g.hline(B, 0, { color: c.axis });
            ks.forEach((kk, j) => g.line(B.X(kk), B.Y(0), B.X(kk), B.Y(ws[j]), { color: c.sky, width: 3 }));
            g.text('wave numbers k', B.x + B.w, B.y + B.h + 20, { font: 'mono', size: 15, color: c.sky, align: 'right' });
            g.md('cap', 'A packet: localized and normalizable, built from a **spread of wave numbers**.', 640, 625, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'The way out uses linearity. Each plane wave with its own k is a solution, so any sum of them is a solution too.',
          'Add a few plane waves whose wave numbers are close together. Where their crests line up they reinforce, and elsewhere they partly cancel.',
          'With many waves the cancellation is nearly complete, except in one region. With a continuous spread of wave numbers, the sum is a wave packet: localized, and normalizable.',
          'Later in this unit we build packets carefully. For now, notice that a real particle is a packet with a spread of wave numbers, and so a spread of momenta.'
        ]
      },
      {
        section: 'Watching it move',
        show: {
          type: 'canvas', title: 'The equation at work: a free packet',
          setup(g) { g.state.R = runTDSE({ xmin: -40, xmax: 40, x0: -16, sigma: 1.2, k0: 2.5, tmax: 12.5, save: 0.04 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, f = frameAt(R, Math.min(12.5, 0.62 * s.T));
            const F = g.frame(110, 200, 1060, 360, [-24, 24], [-0.03, 0.4]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-20, -10, 0, 10, 20] });
            phaseFill(g, F, frameS(R, f), 1);
            g.vline(F, f.x, { color: c.gold, width: 1.5, y0: 0, y1: 0.39 });
            g.text('⟨x⟩', F.X(f.x) + 8, F.y + 12, { font: 'mono', size: 18, color: c.gold });
            chips(g, [['TIME t', f.t.toFixed(1)], ['⟨x⟩', f.x.toFixed(1), c.gold], ['WIDTH σx', f.sx.toFixed(2)], ['TOTAL ∫|Ψ|² dx', f.norm.toFixed(3)]], 1170, 140);
            g.text('x', F.x + F.w, F.Y(0) + 34, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            g.text('units: ħ = m = 1, so the packet moves at k₀ = 2.5', F.x, 640, { font: 'mono', size: 16, color: c.fg3 });
          }
        },
        say: [
          'Here is the equation at work, solved numerically for a free packet whose wave numbers lie near a central value, k zero. It glides to the right at a steady speed, h bar k zero over m.',
          'That is the speed of a classical particle with momentum h bar k zero. The packet also spreads, because its different wave numbers travel at different speeds, while its total probability stays at one.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The same equation, with a barrier',
          setup(g) { g.state.R = runTDSE({ xmin: -40, xmax: 40, x0: -12, sigma: 2.5, k0: 1.8, V: BARRIER, tmax: 14, save: 0.04 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, kc = 2;
            const t = s.cue < kc ? Math.min(2.0, 0.5 * s.T) : Math.min(14, 2.0 + 0.8 * (s.T - s.cues[kc]));
            const f = frameAt(R, t), vs = 0.27 / 2.4;
            const F = g.frame(110, 200, 1060, 360, [-24, 24], [-0.02, 0.32]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-20, -10, 0, 10, 20] });
            g.potential(F, R.xs, Array.from(R.V, v => v * vs), { alpha: 0.75, base: 0 });
            g.hline(F, R.frames[0].E * vs, { color: c.gold, width: 1.5, alpha: 0.9 * g.alpha(s, 1) });
            g.text('⟨E⟩', F.x + 8, F.Y(R.frames[0].E * vs) - 12, { font: 'mono', size: 17, color: c.gold, alpha: g.alpha(s, 1) });
            phaseFill(g, F, frameS(R, f), 1);
            chips(g, [['P(left of 0)', f.PL.toFixed(2), c.coral], ['P(right of 0)', f.PR.toFixed(2), c.teal]], 1170, 140);
            g.text('x', F.x + F.w, F.Y(0) + 34, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
          }
        },
        say: [
          'Now put a barrier in the way, the gray block.',
          'Its top is about one and a half times the packet’s average energy, marked by the gold line.'
        ],
        ask: { q: 'The packet’s average energy is below the top of the barrier. What does the Schrödinger equation predict?', choices: ['The whole packet bounces back, like a ball off a wall', 'The whole packet passes over the barrier', 'Part of the packet reflects and part gets through', 'The packet stops at the barrier and stays there'], answer: 2, explain: 'A wave meeting a barrier splits: part of $\\Psi$ reflects and part leaks through, even when the average energy is below the top. Each electron is still detected whole, on one side or the other, with probabilities given by the two areas.' }
      },
      {
        say: [
          'The packet splits. Part reflects, and part leaks through the barrier, though a classical particle with this energy never could.',
          'Each electron is still found whole, on one side or the other, with probabilities given by the two areas. Unit 2 explains this tunneling.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Each derivative of $A\\,e^{i(kx - \\omega t)}$ brings down a factor: $-i\\omega$ for $t$, and $ik$ for $x$.',
            'A free plane wave solves the equation exactly when $\\hbar\\omega = \\hbar^2k^2/2m$.',
            'With $E = \\hbar\\omega$ and $p = \\hbar k$, that is $E = p^2/2m$.',
            'A plane wave has the same $|\\Psi|^2$ everywhere, so it cannot be normalized; a real particle is a packet.'
          ]
        },
        say: [
          'To recap.',
          'Each derivative of a plane wave brings down a factor: minus i omega for time, and i k for space.',
          'So a free plane wave solves the Schrödinger equation exactly when h bar omega equals h bar squared k squared over two m.',
          'With energy h bar omega and momentum h bar k, that is E equals p squared over two m.',
          'A plane wave cannot be normalized, so a real particle is a packet of plane waves. Next, we learn to normalize the wave functions that can be.'
        ]
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'Wave packet lab',
        config: { preset: 'free', presets: ['free', 'barrier', 'step'] },
        intro: 'The simulation solves the Schrödinger equation on a grid, in units with $\\hbar = m = 1$. The filled curve is $|\\Psi|^2$, colored by phase. The gold vertical line marks $\\langle x\\rangle$, and the thin gold horizontal line marks the average energy $\\langle H\\rangle$. The edges of the window absorb the packet so that it cannot wrap around.',
        tasks: [
          'With **Free** selected and $k_0 = 2.5$, the packet starts at $x = -12$. If it moves at $\\hbar k_0/m$, predict $\\langle x\\rangle$ at $t = 4$. Press **Reset**, pause near $t = 4$, and check the readout.',
          'Set $k_0 = 1.5$, then $k_0 = 3.0$, pressing **Reset** each time. Predict the ratio of the two values of $\\langle H\\rangle$ from $E = p^2/2m$, then compare. (A Gaussian packet also carries a small extra energy from its width, so expect a ratio a little under 4.)',
          'Switch **Show** to **Re and Im** and watch the crests inside the packet. Do they move faster or slower than the packet as a whole? Compare with the first worked example.',
          'Make $k_0$ negative. Predict which way the packet moves, and what has changed in its phase. Then check.',
          'Choose **Barrier**. Predict how $P(\\text{right of } 0)$ after the collision changes as you raise the height $V_0$ from 1 to 4. Try a few values, resetting the packet each time.'
        ]
      }
    ],
    examples: [
      {
        title: 'Crests move at half the speed',
        prompt: 'An electron plane wave has kinetic energy $E = 10.0$ eV. Find its momentum, its wavelength, and the speed of the electron. Then find the speed at which the crests of $\\operatorname{Re}\\Psi$ move, and compare. Use $hc = 1240$ eV·nm, $m_ec^2 = 511$ keV, and $c = 3.00\\times10^8$ m/s.',
        steps: [
          '**Momentum, in energy units.** From $E = p^2/2m$, $pc = \\sqrt{2(m_ec^2)E} = \\sqrt{2(511\\,000)(10.0)}\\ \\text{eV} = 3197$ eV.',
          '**Wavelength.** $\\lambda = \\dfrac{hc}{pc} = \\dfrac{1240\\ \\text{eV·nm}}{3197\\ \\text{eV}} = 0.388$ nm.',
          '**Electron speed.** $v = \\dfrac{p}{m} = c\\,\\dfrac{pc}{m_ec^2} = (3.00\\times10^8\\ \\text{m/s})\\,\\dfrac{3197}{511\\,000} = 1.88\\times10^6$ m/s.',
          '**Where a crest goes.** A crest is a place where the phase $kx - \\omega t$ keeps a fixed value. Setting $kx - \\omega t = \\text{constant}$ and differentiating in time gives $k\\,\\dv{x}{t} = \\omega$, so a crest moves at $\\omega/k$.',
          '**Crest speed.** $\\dfrac{\\omega}{k} = \\dfrac{\\hbar\\omega}{\\hbar k} = \\dfrac{E}{p} = c\\,\\dfrac{E}{pc} = (3.00\\times10^8\\ \\text{m/s})\\,\\dfrac{10.0}{3197} = 9.38\\times10^5$ m/s.',
          '**Compare.** That is exactly half of $v$. In general, $\\dfrac{\\omega}{k} = \\dfrac{\\hbar k}{2m} = \\dfrac{p}{2m} = \\dfrac{v}{2}$ for every free plane wave.',
          '**Interpretation.** The crests are not the particle. A packet built from such waves moves at the full speed $v$, as the simulation shows; Unit 2 explains why.'
        ],
        takeaway: 'Use $E = \\hbar\\omega$ and $p = \\hbar k$ to move between wave and particle language. For a free particle the crests move at $v/2$, so never identify them with the particle.'
      },
      {
        title: 'A plane wave where the potential is constant',
        prompt: 'In a region where the potential has a constant value $V_0$, find the condition for $\\Psi = A\\,e^{i(kx - \\omega t)}$ to solve the Schrödinger equation. Then an electron with energy $E = 5.0$ eV moves from a region with $V = 0$ into one with $V_0 = 3.0$ eV. Find its de Broglie wavelength in each region. Use $hc = 1240$ eV·nm and $m_ec^2 = 511$ keV.',
        steps: [
          '**Left side.** As before, $i\\hbar\\,\\partial_t\\Psi = \\hbar\\omega\\,\\Psi$.',
          '**Right side.** The bending term gives $\\dfrac{\\hbar^2k^2}{2m}\\Psi$ as before, and the potential term gives $V_0\\Psi$. Together: $\\Big(\\dfrac{\\hbar^2k^2}{2m} + V_0\\Big)\\Psi$.',
          '**Condition.** Dividing by $\\Psi$: $\\hbar\\omega = \\dfrac{\\hbar^2k^2}{2m} + V_0$. In particle language, $E = \\dfrac{p^2}{2m} + V_0$: kinetic plus potential energy.',
          '**Kinetic energy in each region.** The total $E = 5.0$ eV is the same everywhere, so $K = E - V_0$ is 5.0 eV where $V = 0$ and 2.0 eV where $V = V_0$.',
          '**First region.** $pc = \\sqrt{2(511\\,000)(5.0)}$ eV $= 2261$ eV, so $\\lambda = 1240/2261$ nm $= 0.548$ nm.',
          '**Second region.** $pc = \\sqrt{2(511\\,000)(2.0)}$ eV $= 1430$ eV, so $\\lambda = 1240/1430$ nm $= 0.867$ nm.',
          '**Check.** $\\lambda \\propto 1/\\sqrt{K}$, and $\\sqrt{5.0/2.0} = 1.58 = 0.867/0.548$. Where the potential is higher, the electron is slower and its wave is longer.'
        ],
        takeaway: 'A constant potential just adds to the energy: $\\hbar\\omega = \\hbar^2k^2/2m + V_0$. The wavelength is set by the kinetic energy $E - V_0$, so it stretches wherever the potential rises.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Dispersion relation', prompt: 'In units where $\\hbar = m = 1$, a free plane wave has wave number $k = 3.0$. What must its angular frequency $\\omega$ be?', answer: 4.5, hints: ['$\\omega = \\hbar k^2/2m$.'], solution: '$\\omega = \\dfrac{\\hbar k^2}{2m} = \\dfrac{(1)(3.0)^2}{2(1)} = 4.5$. Any other value of $\\omega$ would make the two sides of the equation differ.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Which is not a solution', prompt: 'For a free particle ($V = 0$), which of these is **not** a solution of the Schrödinger equation? Here $\\omega_k = \\hbar k^2/2m$.', choices: ['$e^{i(kx - \\omega_k t)}$', '$e^{-i(kx + \\omega_k t)}$', '$\\cos(kx)\\,e^{-i\\omega_k t}$', '$e^{i(kx - \\omega_{2k} t)}$'], answer: 3, why: ['A plane wave moving right, with the right frequency: a solution.', 'This is $e^{i(-kx - \\omega_k t)}$, a wave moving left; $\\omega$ depends on $k^2$, so the frequency is right: a solution.', '$\\cos kx = \\tfrac12(e^{ikx} + e^{-ikx})$, a sum of two solutions with the same frequency, so by linearity a solution.', 'The time dependence belongs to wave number $2k$ but the space dependence has $k$, so the left side is four times the right.'], hints: ['Substitute $e^{i(kx - \\omega t)}$ and see what $\\omega$ must be for each choice.'], solution: 'Substituting $e^{i(kx - \\omega t)}$ requires $\\omega = \\omega_k$. The last choice has $\\omega_{2k} = 4\\omega_k$, so it fails. The standing wave $\\cos(kx)\\,e^{-i\\omega_k t}$ works because both of its plane-wave pieces have the same frequency.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Energy from wavelength', prompt: 'An electron has de Broglie wavelength 0.30 nm. What is its kinetic energy, in eV? Use $hc = 1240$ eV·nm and $m_ec^2 = 0.511$ MeV.', answer: 16.7, units: 'eV', hints: ['$pc = hc/\\lambda$.', 'Then $E = (pc)^2/(2m_ec^2)$.'], solution: '$pc = \\dfrac{1240\\ \\text{eV·nm}}{0.30\\ \\text{nm}} = 4133$ eV, so $E = \\dfrac{(4133)^2}{2(511\\,000)}$ eV $= 16.7$ eV. Halving the wavelength would quadruple this energy.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Where is the particle', prompt: 'For a plane wave $\\Psi = A\\,e^{i(kx - \\omega t)}$, which statement is true?', choices: ['The particle is most likely to be found at the crests of $\\operatorname{Re}\\Psi$', '$|\\Psi|^2$ has the same value at every point', '$|\\Psi|^2$ oscillates in time at frequency $\\omega$', 'The particle moves at the crest speed $\\omega/k$'], answer: 1, why: ['The crests belong to the real part only; $|\\Psi|^2 = (\\operatorname{Re}\\Psi)^2 + (\\operatorname{Im}\\Psi)^2$ is flat.', '$|\\Psi|^2 = |A|^2|e^{i(kx - \\omega t)}|^2 = |A|^2$ everywhere.', 'The time dependence is a phase, and $|e^{-i\\omega t}| = 1$.', 'A particle moves at $v = \\hbar k/m$, twice the crest speed.'], hints: ['Compute $|\\Psi|^2$ using $|e^{i\\theta}| = 1$.'], solution: '$|\\Psi|^2 = |A|^2$ at every point and every time. The wave has a definite momentum but no preferred location at all, which is why it cannot be normalized.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Turns per second', prompt: 'The phase of a free electron’s plane wave turns at angular frequency $\\omega = E/\\hbar$. For $E = 2.5$ eV, how many full turns does it make per second? Use $h = 4.136\\times10^{-15}$ eV·s.', answer: 6.04e14, units: 'per second', hints: ['Turns per second is $\\omega/2\\pi = E/(2\\pi\\hbar) = E/h$.'], solution: '$f = \\dfrac{\\omega}{2\\pi} = \\dfrac{E}{h} = \\dfrac{2.5\\ \\text{eV}}{4.136\\times10^{-15}\\ \\text{eV·s}} = 6.0\\times10^{14}$ turns per second. This rate shifts if you move the zero of energy, so it cannot be measured on its own; only differences between phases show up in experiments.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Slow neutrons', prompt: 'A neutron beam used to study crystals has de Broglie wavelength 0.25 nm. What is the kinetic energy of the neutrons, in meV? Use $hc = 1240$ eV·nm and $m_nc^2 = 939.6$ MeV.', answer: 13.1, units: 'meV', hints: ['$pc = hc/\\lambda$, then $E = (pc)^2/(2m_nc^2)$.'], solution: '$pc = 1240/0.25$ eV $= 4960$ eV, so $E = \\dfrac{(4960)^2}{2(939.6\\times10^6)}$ eV $= 0.0131$ eV $= 13.1$ meV. Because a neutron is about 1840 times heavier than an electron, the same wavelength needs about 1840 times less kinetic energy.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Crests versus particle', prompt: 'An electron has kinetic energy 25 eV. At what speed do the crests of its plane wave move, in m/s? Use $m_ec^2 = 0.511$ MeV and $c = 3.00\\times10^8$ m/s.', answer: 1.48e6, units: 'm/s', hints: ['First find the electron speed, $v = c\\sqrt{2E/m_ec^2}$.', 'For a free plane wave the crests move at $\\omega/k = v/2$.'], solution: 'The electron speed is $v = c\\sqrt{\\dfrac{2E}{m_ec^2}} = (3.00\\times10^8)\\sqrt{\\dfrac{50}{511\\,000}}$ m/s $= 2.97\\times10^6$ m/s. The crests move at $\\omega/k = \\hbar k/2m = v/2 = 1.48\\times10^6$ m/s.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'Two plane waves', prompt: 'Two free plane waves, each satisfying the dispersion relation, are added: $\\Psi = e^{i(k_1x - \\omega_1t)} + e^{i(k_2x - \\omega_2t)}$. Then $|\\Psi|^2 = 2 + 2\\cos\\big[(k_2 - k_1)x - (\\omega_2 - \\omega_1)t\\big]$, a pattern of bright bands. At what speed do the bright bands move? Enter it using `hbar`, `m`, `k1`, and `k2`.', answer: 'hbar*(k1 + k2)/(2*m)', vars: { hbar: [0.5, 2], m: [0.5, 3], k1: [0.5, 2], k2: [2.5, 4] }, placeholder: 'hbar*(...)/(2*m)', hints: ['A band moves so that $(k_2 - k_1)x - (\\omega_2 - \\omega_1)t$ stays fixed, so its speed is $(\\omega_2 - \\omega_1)/(k_2 - k_1)$.', 'Use $\\omega = \\hbar k^2/2m$ and factor $k_2^2 - k_1^2 = (k_2 - k_1)(k_2 + k_1)$.'], solution: 'A bright band keeps $(k_2 - k_1)x - (\\omega_2 - \\omega_1)t$ fixed, so it moves at $\\dfrac{\\omega_2 - \\omega_1}{k_2 - k_1} = \\dfrac{\\hbar(k_2^2 - k_1^2)}{2m(k_2 - k_1)} = \\dfrac{\\hbar(k_1 + k_2)}{2m}$. That is $\\hbar\\bar{k}/m$ with $\\bar k = (k_1 + k_2)/2$: the particle speed at the average wave number, twice the crest speed. This is a first look at the group velocity of Unit 2.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Why not a real wave?', prompt: 'Show that the real traveling wave $\\Psi = \\cos(kx - \\omega t)$, with $k \\ne 0$, does not solve the free Schrödinger equation for any $\\omega$. Then explain why the standing wave $\\cos(kx)\\,e^{-i\\omega_k t}$, with $\\omega_k = \\hbar k^2/2m$, does.', hints: ['Compute $i\\hbar\\,\\partial_t\\Psi$: it contains $\\sin(kx - \\omega t)$ times $i$.', 'The right side is a real multiple of $\\cos(kx - \\omega t)$. Can an imaginary multiple of a sine equal a real multiple of a cosine at every $x$ and $t$?'], solution: 'For $\\Psi = \\cos(kx - \\omega t)$: $i\\hbar\\,\\partial_t\\Psi = i\\hbar\\omega\\sin(kx - \\omega t)$, which is purely imaginary, while $-\\dfrac{\\hbar^2}{2m}\\partial_x^2\\Psi = \\dfrac{\\hbar^2k^2}{2m}\\cos(kx - \\omega t)$, which is real. Equal at every point, the real parts give $\\dfrac{\\hbar^2k^2}{2m}\\cos(kx - \\omega t) = 0$, impossible for $k \\ne 0$. So no real traveling wave works. The standing wave is different: $\\cos(kx)\\,e^{-i\\omega_kt} = \\tfrac12\\big(e^{i(kx - \\omega_kt)} + e^{i(-kx - \\omega_kt)}\\big)$ is a sum of two plane waves with the same frequency, each a solution, so by linearity it is a solution. The equation needs complex wave functions, and the factor $e^{-i\\omega t}$ is what makes a standing wave legal.' }
    ],
    keyIdeas: [
      'For a plane wave $A\\,e^{i(kx - \\omega t)}$, each time derivative brings down $-i\\omega$ and each space derivative brings down $ik$.',
      'A free plane wave solves the Schrödinger equation exactly when $\\hbar\\omega = \\hbar^2k^2/2m$, the free dispersion relation.',
      'With $E = \\hbar\\omega$ and $p = \\hbar k$, the dispersion relation is the classical $E = p^2/2m$.',
      'A plane wave has $|\\Psi|^2 = |A|^2$ everywhere, so it cannot be normalized. A real particle is a packet built from many plane waves.',
      'For a free particle, crests move at $\\omega/k = v/2$, but packets move at the particle speed $v = \\hbar k/m$.'
    ],
    equations: [
      { label: 'Plane wave', tex: '\\Psi = A\\,e^{i(kx - \\omega t)}, \\qquad \\pdv{\\Psi}{t} = -i\\omega\\Psi, \\qquad \\pdv{^2\\Psi}{x^2} = -k^2\\Psi' },
      { label: 'Free dispersion relation', tex: '\\omega = \\frac{\\hbar k^2}{2m}' },
      { label: 'Energy and momentum of a wave', tex: 'E = \\hbar\\omega, \\qquad p = \\hbar k = \\frac{h}{\\lambda}' },
      { label: 'Free particle', tex: 'E = \\frac{p^2}{2m}' },
      { label: 'In a constant potential', tex: '\\hbar\\omega = \\frac{\\hbar^2k^2}{2m} + V_0' }
    ],
    terms: [
      { term: 'Plane wave', def: 'The wave $A\\,e^{i(kx - \\omega t)}$ with a single wave number and frequency. It has $|\\Psi|^2 = |A|^2$ everywhere.' },
      { term: 'Dispersion relation', def: 'The relation between frequency and wave number required by a wave equation; for a free particle, $\\omega = \\hbar k^2/2m$.' },
      { term: 'Phase velocity', def: 'The speed $\\omega/k$ of the crests of a wave. For a free particle it is half the particle speed.' },
      { term: 'Wave packet', def: 'A localized, normalizable wave function built by adding plane waves with a spread of wave numbers.' },
      { term: 'Free particle', def: 'A particle with no potential energy acting on it, $V = 0$.' }
    ],
    further: [
      'Lesson 1.11 builds wave packets from plane waves; Unit 2 shows why a packet moves at $\\hbar k/m$ while its crests move at half that speed.'
    ]
  });

  // =====================================================================================
  // 1.5  Normalization
  // =====================================================================================
  const erfA = x => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), t = 1 / (1 + 0.3275911 * ax); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)); };

  QM.lesson({
    id: 'q1l5',
    title: 'Normalization',
    hook: 'Scaling a wave function so the total probability is one, and why some functions cannot be scaled.',
    objectives: [
      'Explain why $\\int|\\Psi|^2\\,\\dd x = 1$, and why multiplying a solution by a constant is allowed.',
      'Normalize a box, a triangle, a two-sided exponential, and a Gaussian, doing every integral.',
      'Decide whether a function is square-integrable by checking both its tails and any spikes.',
      'Explain why a plane wave and a $1/x$ spike cannot be normalized, while a packet can.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.5', title: 'Normalization', sub: 'Scaling a wave function so the total probability is one, and why some cannot be scaled' },
        say: ['A wave function must say that the particle is certainly somewhere. That requirement fixes its overall size.', 'In this lesson we find that size for several shapes, doing every integral, and meet functions that cannot be normalized at all.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why the total must be one, and why we may rescale', 'A three-step recipe, tried on a box', 'Two shapes with corners: a triangle and an exponential', 'A Gaussian, using the integral from Part One', 'Functions that cannot be normalized'] },
        say: ['Here is the plan.', 'First, why the total probability must be one, and why we are allowed to rescale a wave function.', 'Then a three-step recipe, tried on the simplest shape, a box.', 'Next, two shapes with sharp corners: a triangle and a two-sided exponential.', 'Then the Gaussian, using the famous integral from Part One.', 'Finally, functions that cannot be normalized, and the property that a wave function needs.'],
        hold: 1
      },
      {
        section: 'Why the total is one',
        show: {
          type: 'canvas', title: 'Scaling a solution until its total probability is one',
          setup(g) {
            const f = x => Math.exp(-(x + 1) * (x + 1) / 1.5) + 0.6 * Math.exp(-(x - 1.8) * (x - 1.8) / 0.8);
            let I = 0; for (let i = 0; i <= 4000; i++) { const x = -10 + 20 * i / 4000; I += f(x) * f(x) * (20 / 4000); }
            g.state.f = f; g.state.I = I;
          },
          draw(g, s) {
            const c = g.c, st = g.state, A1 = 1 / Math.sqrt(st.I);
            const k = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 0.3) / 2.4) : 0, A = 1 + (A1 - 1) * k;
            const F = g.frame(130, 220, 1020, 300, [-6, 6], [0, 1.15]);
            g.hline(F, 0, { color: c.axis });
            const xs = [], ys = [];
            for (let i = 0; i <= 400; i++) { const x = -6 + 12 * i / 400, v = A * st.f(x); xs.push(x); ys.push(v * v); }
            g.area(F, xs, ys, { color: c.purple, alpha: 0.35 });
            g.path(F, xs, ys, { color: c.purple, width: 3 });
            g.tex('lab', '|A\\,\\Psi|^2', F.X(-1) + 16, F.Y(A * A) - 22, { size: 24, color: c.purple, anchor: 'w' });
            chips(g, [['CONSTANT A', A.toFixed(3)], ['AREA ∫|AΨ|² dx', (A * A * st.I).toFixed(3), k >= 0.999 ? c.good : c.fg]], 1150, 150);
            g.tex('lin', 'i\\hbar\\,\\pdv{\\Psi}{t} = \\hat H\\Psi \\;\\Longrightarrow\\; i\\hbar\\,\\pdv{(A\\Psi)}{t} = \\hat H(A\\Psi)', 640, 585, { size: 26, alpha: g.alpha(s, 1) * (1 - g.alpha(s, 3)) });
            g.md('cap', 'The equation fixes the **shape** of $\\Psi$. Normalization fixes its **size**.', 640, 600, { size: 26, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Recall from Part One that the probabilities of all possible outcomes add to one. For position the outcomes fill the whole line, so the area under the absolute square of psi must be one.',
          'Linearity, from Lesson 1.3, says that a constant multiple of a solution is also a solution. So we may scale any solution by a constant A.',
          'Scaling psi by A multiplies its absolute square, and so the area, by the absolute square of A. Watch the area reach exactly one.',
          'In words: the equation fixes the shape of psi, and normalization fixes its size.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The recipe, in three steps',
          lines: [
            { tex: '\\text{1.}\\ \\ N = \\int_{-\\infty}^{\\infty} |f(x)|^2\\,\\dd x', note: 'the area for the unscaled shape $f$', at: 1 },
            { tex: '\\text{2.}\\ \\ |A|^2 N = 1 \\;\\Longrightarrow\\; |A| = \\frac{1}{\\sqrt N}', note: 'scaling by $A$ multiplies the area by $|A|^2$', at: 2 },
            { tex: '\\text{3.}\\ \\ A = \\frac{1}{\\sqrt N} \\ \\ \\text{(real and positive)}', note: 'a global phase changes nothing (Lesson 1.2)', at: 3 },
            { tex: 'f = 1 \\text{ on } [-a, a]: \\quad N = 2a, \\quad A = \\frac{1}{\\sqrt{2a}}', note: 'a box of width $2a$', at: 4, box: true }
          ]
        },
        say: [
          'Here is the recipe, in three steps.',
          'First, compute the area under the absolute square of the unscaled shape. Call it N.',
          'Second, scaling by A multiplies that area by the absolute square of A. Setting the result to one gives the size of A: one over the square root of N.',
          'Third, the phase of A is free, because a global phase changes nothing. So we choose A real and positive.',
          'For a box of height one between minus a and a, the area is two a, so A is one over the square root of two a.'
        ]
      },
      {
        section: 'Shapes with corners',
        show: {
          type: 'canvas', title: 'A triangle',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const F = g.frame(150, 210, 980, 360, [-1.6, 1.6], [-0.06, 1.2]);
            const tri = x => (Math.abs(x) <= 1 ? 1 - Math.abs(x) : 0);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            [-1, 0, 1].forEach(v => g.text(v === 0 ? '0' : (v < 0 ? '−a' : 'a'), F.X(v), F.Y(0) + 26, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a0 }));
            g.fn(F, tri, { color: c.purple, width: 3, alpha: a0, n: 801 });
            g.tex('fl', 'f(x) = 1 - \\frac{|x|}{a}', F.X(-1.15), F.Y(0.82), { size: 28, color: c.purple, alpha: a0 });
            if (a1 > 0) {
              const xs = [], ys = [];
              for (let i = 0; i <= 400; i++) { const x = -1 + 2 * i / 400; xs.push(x); ys.push(tri(x) * tri(x)); }
              g.area(F, xs, ys, { color: c.sky, alpha: 0.32 * a1 });
              g.path(F, xs, ys, { color: c.sky, width: 2.5, alpha: a1 });
              g.tex('f2', '|f|^2 = \\Big(1 - \\frac{|x|}{a}\\Big)^2', F.X(0.95), F.Y(0.62), { size: 26, color: c.sky, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              const xs = [], ys = [];
              for (let i = 0; i <= 200; i++) { const x = i / 200; xs.push(x); ys.push((1 - x) * (1 - x)); }
              g.area(F, xs, ys, { color: c.gold, alpha: 0.5 * a2 });
              g.text('the right half: here |x| = x', F.X(0.5), F.Y(0) + 62, { font: 'mono', size: 17, color: c.gold, align: 'center', alpha: a2 });
            }
          }
        },
        say: [
          'Now a shape with corners, a triangle. Let f be one minus the absolute value of x over a, between minus a and a, and zero outside.',
          'Its absolute square is the square of that, the filled curve. The peak is still one, but the square falls faster toward the edges.',
          'The shape is symmetric, so the total area is twice the area of the right half, where the absolute value of x is just x.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The triangle, step by step', size: 'sm',
          lines: [
            { tex: 'N = \\int_{-a}^{a}\\Big(1 - \\frac{|x|}{a}\\Big)^2\\dd x = 2\\int_0^{a}\\Big(1 - \\frac{x}{a}\\Big)^2\\dd x', note: 'symmetry', at: 1 },
            { tex: 'u = 1 - \\frac{x}{a}, \\qquad \\dd u = -\\frac{\\dd x}{a}, \\qquad x: 0 \\to a \\ \\text{ means } \\ u: 1 \\to 0', note: 'substitute', at: 2 },
            { tex: 'N = 2\\int_1^0 u^2\\,(-a\\,\\dd u) = 2a\\int_0^1 u^2\\,\\dd u = 2a\\cdot\\frac13 = \\frac{2a}{3}', note: 'flipping the limits absorbs the minus sign', at: 3 },
            { tex: 'A = \\frac{1}{\\sqrt N} = \\sqrt{\\frac{3}{2a}}', note: 'units: $1/\\sqrt{\\text{length}}$', at: 4, box: true }
          ]
        },
        say: [
          'Here is the integral, done step by step.',
          'By symmetry, the area is twice the integral from zero to a of one minus x over a, squared.',
          'Substitute u equals one minus x over a. Then d u is minus d x over a, and as x runs from zero to a, u runs from one down to zero.',
          'The minus sign flips the limits back. What remains is two a times the integral of u squared from zero to one, which is two a over three.',
          'So A is the square root of three over two a. It has units of one over the square root of a length, as it must.'
        ],
        ask: { q: 'You make the triangle twice as wide, replacing $a$ by $2a$. How does the normalizing constant $A$ change?', choices: ['It doubles', 'It is divided by $\\sqrt2$', 'It is divided by 2', 'It stays the same'], answer: 1, explain: '$A = \\sqrt{3/2a}$, so replacing $a$ by $2a$ divides $A$ by $\\sqrt2$. A wider shape has more area, so it needs a smaller height; since the area goes as $A^2 \\times$ width, the height goes as one over the square root of the width.' }
      },
      {
        show: {
          type: 'canvas', title: 'A two-sided exponential',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            const F = g.frame(110, 220, 560, 330, [-3.2, 3.2], [-0.05, 1.15]);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            g.fn(F, x => Math.exp(-Math.abs(x)), { color: c.purple, width: 3, alpha: a0, n: 801 });
            g.fn(F, x => Math.exp(-2 * Math.abs(x)), { color: c.sky, width: 2.5, alpha: a0, fill: true, fillAlpha: 0.3, n: 801 });
            g.tex('f', 'f = e^{-|x|/b}', F.X(-2.9), F.Y(0.62), { size: 24, color: c.purple, anchor: 'w', alpha: a0 });
            g.tex('f2', '|f|^2', F.X(-0.95), F.Y(0.3), { size: 22, color: c.sky, anchor: 'e', alpha: a0 });
            g.text('b = 1 here', F.x + F.w, F.y + F.h + 30, { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a0 });
            // the right-hand area, swept out to show it settles
            const t2 = since(s, 2), X = t2 < 0 ? 0 : 3.2 * g.U.easeInOut(t2 / 5);
            if (a2 > 0 && X > 0.01) {
              const xs = [], ys = [];
              for (let i = 0; i <= 160; i++) { const x = X * i / 160; xs.push(x); ys.push(Math.exp(-2 * x)); }
              g.area(F, xs, ys, { color: c.gold, alpha: 0.55 * a2 });
              g.text('area from 0 to X = ' + (0.5 * (1 - Math.exp(-2 * X))).toFixed(3), F.X(0.55), F.Y(0.95), { font: 'mono', size: 19, color: c.gold, alpha: a2 });
            }
            g.tex('l1', 'N = 2\\int_0^{\\infty} e^{-2x/b}\\,\\dd x', 960, 255, { size: 28, alpha: a1 });
            g.tex('l2', '= 2\\,\\Big[-\\frac{b}{2}\\,e^{-2x/b}\\Big]_0^{\\infty}', 960, 345, { size: 28, alpha: a2 });
            g.tex('l3', '= 2\\Big(0 + \\frac{b}{2}\\Big) = b', 960, 440, { size: 28, alpha: a3 });
            g.tex('l4', 'A = \\frac{1}{\\sqrt b}', 960, 540, { size: 32, color: c.gold, alpha: a4 });
          }
        },
        say: [
          'The next shape decays forever: f equals e to the minus absolute value of x over b. Squaring doubles the rate of decay.',
          'Again use symmetry: the area is twice the integral from zero to infinity of e to the minus two x over b.',
          'The antiderivative is minus b over two, times the same exponential. Watch the area on the right fill in: it settles toward a finite value.',
          'At infinity the exponential is zero, and at zero it is one, so the bracket is b over two, and twice that is b. The area is finite even though the function never reaches zero.',
          'So A is one over the square root of b.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A Gaussian, with the integral from Part One',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} e^{-\\alpha x^2}\\,\\dd x = \\sqrt{\\frac{\\pi}{\\alpha}}', note: 'recall M2.4', at: 1 },
            { tex: 'f(x) = e^{-x^2/4\\sigma^2}, \\qquad |f|^2 = e^{-x^2/2\\sigma^2}', note: 'squaring doubles the exponent', at: 2 },
            { tex: 'N = \\sqrt{\\frac{\\pi}{1/(2\\sigma^2)}} = \\sqrt{2\\pi\\sigma^2}', note: 'here $\\alpha = 1/(2\\sigma^2)$', at: 3 },
            { tex: 'A = \\frac{1}{\\sqrt N} = \\frac{1}{(2\\pi\\sigma^2)^{1/4}}', note: 'a fourth root', at: 4, box: true }
          ]
        },
        say: [
          'Now the Gaussian.',
          'Recall from Part One the integral of e to the minus alpha x squared over the whole line: the square root of pi over alpha.',
          'Take f equal to e to the minus x squared over four sigma squared. Squaring doubles the exponent, so the absolute square is e to the minus x squared over two sigma squared.',
          'That is the Gaussian integral with alpha equal to one over two sigma squared. So N is the square root of two pi sigma squared.',
          'And A is one over the square root of N: one over the fourth root of two pi sigma squared.',
          'In words: with this choice, the absolute square of psi is exactly the normalized Gaussian density of Part One, with standard deviation sigma.'
        ],
        hold: 1.2,
        ask: { q: 'A normalized Gaussian $\\Psi$ is multiplied by $e^{ik_0x}$, which sets it moving. Is the new wave function still normalized?', choices: ['Yes: $|e^{ik_0x}| = 1$, so $|\\Psi|^2$ is unchanged', 'No: the area grows by a factor $e^{k_0}$', 'Only if $k_0 = 0$', 'No: the area becomes infinite'], answer: 0, explain: '$|\\Psi\\,e^{ik_0x}|^2 = |\\Psi|^2\\,|e^{ik_0x}|^2 = |\\Psi|^2$ at every point, so the area is still one. A phase that varies with $x$ does matter for motion, but it never changes normalization.' }
      },
      {
        section: 'Shapes that cannot be normalized',
        show: {
          type: 'canvas', title: 'A plane wave: the area never stops growing',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const t1 = since(s, 1), X = t1 < 0 ? 1 : 1 + 9 * g.U.easeInOut(t1 / 9);
            const F = g.frame(130, 190, 1020, 120, [-10, 10], [0, 1.15]);
            const ph = 1.5 * s.T, pw = sampleC(x => [0.8 * Math.cos(2.5 * x - ph), 0.8 * Math.sin(2.5 * x - ph)], -10, 10, 801);
            g.hline(F, 0, { color: c.axis, alpha: a0 });
            phaseFill(g, F, pw, 0.35 * a0);
            const inW = { xs: [], re: [], im: [] };
            for (let i = 0; i < pw.xs.length; i++) if (Math.abs(pw.xs[i]) <= X) { inW.xs.push(pw.xs[i]); inW.re.push(pw.re[i]); inW.im.push(pw.im[i]); }
            if (inW.xs.length > 1) phaseFill(g, F, inW, a0);
            [-X, X].forEach(v => g.vline(F, v, { color: c.gold, width: 2.5, alpha: a1 }));
            g.text('−X', F.X(-X), F.y - 14, { font: 'mono', size: 18, color: c.gold, align: 'center', alpha: a1 });
            g.text('X', F.X(X), F.y - 14, { font: 'mono', size: 18, color: c.gold, align: 'center', alpha: a1 });
            // area in the window against X
            const G = g.frame(130, 380, 1020, 230, [0, 10], [0, 2.2]);
            g.grid(G, { yticks: [0, 1, 2], xticks: [0, 2, 4, 6, 8, 10], alpha: a1 });
            g.text('area inside the window', G.x, G.y - 14, { font: 'heading', size: 18, color: c.fg2, alpha: a1 });
            g.text('X', G.x + G.w, G.y + G.h + 40, { font: 'mono', size: 17, color: c.fg2, align: 'right', alpha: a1 });
            if (a1 > 0) {
              g.fn(G, x => 0.5 * 2 * x, { color: c.coral, width: 3, to: X, alpha: a1 });
              g.dot(G.X(Math.min(X, 2.2)), G.Y(Math.min(X, 2.2)), { r: 7, color: c.coral, alpha: a1 * (X < 2.2 ? 1 : 0) });
              g.text('plane wave: 2X|A|²', G.X(2.5), G.Y(1.95), { font: 'mono', size: 17, color: c.coral, alpha: a1 });
            }
            if (a2 > 0) {
              g.fn(G, x => erfA(x / Math.SQRT2), { color: c.teal, width: 3, to: X, alpha: a2 });
              g.text('normalized Gaussian: levels off at 1', G.X(4.2), G.Y(1) - 18, { font: 'mono', size: 17, color: c.teal, alpha: a2 });
            }
          }
        },
        say: [
          'Not every function can be normalized. Take a plane wave, whose absolute square equals the absolute square of A everywhere.',
          'Count the area inside a window from minus X to X. For the plane wave it is the absolute square of A times two X, and it grows without limit as the window widens.',
          'Compare a normalized Gaussian, in teal. Its area levels off at one as the window widens.',
          'For the plane wave, the only A that keeps the total finite is A equal to zero, which describes no particle at all.',
          'Lesson 1.4 showed the way out: a packet built from many plane waves has a finite area.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'A spike: infinite height is allowed, infinite area is not',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a3 = g.alpha(s, 3);
            const t1 = since(s, 1), eps = t1 < 0 ? 0.3 : Math.max(0.002, 0.3 * Math.exp(-0.32 * t1));
            const panel = (x0, f2, ymax, col, a, key, texF, areaF) => {
              const F = g.frame(x0, 230, 480, 300, [0, 1], [0, ymax]);
              g.hline(F, 0, { color: c.axis, alpha: a });
              const xs = [], ys = [], xc = [], yc = [];
              for (let i = 1; i <= 600; i++) { const x = i / 600; xs.push(x); ys.push(Math.min(f2(x), ymax * 2)); if (x >= eps) { xc.push(x); yc.push(Math.min(f2(x), ymax * 2)); } }
              if (a > 0 && t1 >= 0 && xc.length > 1) g.area(F, xc, yc, { color: col, alpha: 0.35 * a });
              g.path(F, xs, ys, { color: col, width: 3, alpha: a });
              if (t1 >= 0) g.vline(F, eps, { color: c.gold, width: 2, alpha: a });
              g.text('0', F.X(0), F.Y(0) + 24, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
              g.text('1', F.X(1), F.Y(0) + 24, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
              g.tex(key, texF, F.x + F.w / 2, 190, { size: 26, color: col, alpha: a });
              if (t1 >= 0) g.text('area from ε to 1 = ' + areaF(eps).toFixed(2), F.x + F.w / 2, 585, { font: 'mono', size: 19, color: col, align: 'center', alpha: a });
            };
            panel(110, x => 1 / (x * x), 30, c.coral, a0, 'sp', '|f|^2 = \\frac{1}{x^2} \\ \\text{ for } \\ f = \\frac{1}{x}', e => 1 / e - 1);
            panel(690, x => 1 / Math.sqrt(x), 30, c.teal, a3, 'ml', '|f|^2 = \\frac{1}{\\sqrt x} \\ \\text{ for } \\ f = \\frac{1}{x^{1/4}}', e => 2 - 2 * Math.sqrt(e));
            if (t1 >= 0) g.text('gap ε = ' + eps.toFixed(3), 640, 640, { font: 'mono', size: 18, color: c.gold, align: 'center', alpha: a1 });
          }
        },
        say: [
          'A function can also fail by blowing up. Take f equal to one over x near zero. Its absolute square is one over x squared.',
          'Leave a tiny gap of width epsilon next to zero, and integrate from epsilon to one. The result is one over epsilon, minus one.',
          'As epsilon shrinks, that grows without bound. The spike holds infinite area, so one over x cannot be normalized.',
          'A milder spike is allowed. For one over the fourth root of x, the absolute square is one over the square root of x, and its area from zero to one is just two.',
          'In words: a wave function may even be infinite at a point, as long as the area under its absolute square stays finite.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'What a wave function needs: a finite area under $|\\Psi|^2$', cols: 3,
          cards: [
            { k: 'The requirement', head: 'Square-integrable', body: '$\\int_{-\\infty}^{\\infty}|\\Psi|^2\\,\\dd x$ is finite and not zero. Then one constant sets it to 1.', at: 1 },
            { k: 'Allowed', head: 'Corners, tails, mild spikes', body: 'Triangles, exponential and Gaussian tails, even a spike like $|x|^{-1/4}$.', at: 2 },
            { k: 'Not allowed', head: 'Too flat, or too sharp', body: 'A plane wave, a tail like $1/\\sqrt{|x|}$, or a spike like $1/x$: the area is infinite.', at: 3 }
          ]
        },
        say: [
          'Here is the property a wave function needs.',
          'The area under its absolute square must be finite, and not zero. Such a function is called square-integrable, and one constant then sets the area to one.',
          'Corners, tails that die away fast enough, and even mild spikes are all allowed.',
          'Functions that are too flat far away, like a plane wave, or too sharp at a point, like one over x, are not. Their area is infinite.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Normalization: $\\int|\\Psi|^2\\,\\dd x = 1$. Find the area $N$ of the unscaled shape, then take $A = 1/\\sqrt N$.',
            'Box $[-a, a]$: $1/\\sqrt{2a}$. Triangle: $\\sqrt{3/2a}$. Exponential $e^{-|x|/b}$: $1/\\sqrt b$. Gaussian $e^{-x^2/4\\sigma^2}$: $(2\\pi\\sigma^2)^{-1/4}$.',
            'Only square-integrable functions can be normalized: not plane waves, not $1/x$ spikes.'
          ]
        },
        say: [
          'To recap.',
          'To normalize, find the area under the absolute square of the unscaled shape, then divide the shape by the square root of that area.',
          'We found the constants for a box, a triangle, a two-sided exponential, and a Gaussian.',
          'Only square-integrable functions can be normalized: not plane waves, and not spikes as sharp as one over x. Next lesson asks whether a normalized state stays normalized as time passes.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q1aNorm', title: 'Normalizing a wave function',
        config: { shape: 'triangle', A: 1, X: 4 },
        intro: 'Choose a shape $f(x)$ and a constant $A$. The top panel shows $|A f|^2$, with the counted region $\\varepsilon \\le |x| \\le X$ in gold. The lower panel shows how the counted area grows as the window half-width $X$ opens up. **Normalize** sets $A$ so the area over the whole line is 1, when that is possible.',
        tasks: [
          'With **Triangle** and $A = 1$, predict the area over the whole line (take $a = 1$). Check the readout, then predict the normalizing $A$ before you press **Normalize**.',
          'Choose **Exponential**. Before pressing **Normalize**, use the lower panel to estimate how large $X$ must be before the area is within 1 percent of its final value. Compare with $e^{-2X} = 0.01$.',
          'Choose **Gaussian** and press **Normalize**. Then drag $A$ to twice that value. Predict the new total area before you look.',
          'Choose **Plane wave**. Try to find an $A$ that makes the area over the whole line equal to 1. Watch the lower panel as you change $A$. Then press **Normalize** and read the message.',
          'Choose **Spike 1/|x|** and open the gap $\\varepsilon$. Predict what happens to the counted area as you shrink $\\varepsilon$ toward 0. Then compare with **Mild spike**, and explain the difference with the integrals from the lesson.'
        ]
      }
    ],
    examples: [
      {
        title: 'Two Gaussian pieces with a relative phase',
        prompt: 'A wave function is made of two Gaussian pieces a distance $2d$ apart: $\\Psi = A\\big[g(x - d) + e^{i\\beta}g(x + d)\\big]$ with $g(x) = e^{-x^2/4\\sigma^2}$. Find the normalizing constant $A$ (real and positive) as a function of $d$, $\\sigma$, and $\\beta$, and check the limits.',
        steps: [
          '**Absolute square.** Since $g$ is real, $|\\Psi|^2 = A^2\\big[g(x-d)^2 + g(x+d)^2 + 2\\,g(x-d)\\,g(x+d)\\cos\\beta\\big]$, the two-part formula from Lesson 1.2.',
          '**The single pieces.** Each $\\int g(x \\mp d)^2\\,\\dd x = \\sqrt{2\\pi}\\,\\sigma$: shifting a function does not change its area, and the Gaussian integral gives $\\sqrt{2\\pi\\sigma^2}$.',
          '**The overlap: add the exponents.** $g(x - d)\\,g(x + d) = \\exp\\Big[-\\dfrac{(x - d)^2 + (x + d)^2}{4\\sigma^2}\\Big] = \\exp\\Big[-\\dfrac{2x^2 + 2d^2}{4\\sigma^2}\\Big] = e^{-d^2/2\\sigma^2}\\,e^{-x^2/2\\sigma^2}$.',
          '**Integrate the overlap.** The $x$ dependence is the same Gaussian as before, so $\\int g(x-d)\\,g(x+d)\\,\\dd x = e^{-d^2/2\\sigma^2}\\sqrt{2\\pi}\\,\\sigma$.',
          '**Total.** $N = 2\\sqrt{2\\pi}\\,\\sigma\\,\\big(1 + e^{-d^2/2\\sigma^2}\\cos\\beta\\big)$, so $A = \\Big[2\\sqrt{2\\pi}\\,\\sigma\\,\\big(1 + e^{-d^2/2\\sigma^2}\\cos\\beta\\big)\\Big]^{-1/2}$.',
          '**Far apart.** When $d \\gg \\sigma$ the overlap factor vanishes and $N = 2\\sqrt{2\\pi}\\,\\sigma$: each piece holds half the probability, whatever $\\beta$ is.',
          '**On top of each other.** At $d = 0$, $\\beta = 0$ gives $N = 4\\sqrt{2\\pi}\\,\\sigma$, the area of $2g$. And $\\beta = \\pi$ gives $N = 0$: the pieces cancel completely, $\\Psi = 0$, and there is nothing to normalize.'
        ],
        takeaway: 'When pieces overlap, their cross term enters the normalization, so the constant depends on the relative phase. Combine exponents before integrating products of Gaussians.'
      },
      {
        title: 'A flat middle with exponential tails',
        prompt: 'A wave function is flat in the middle and decays outside: $\\Psi = A$ for $|x| \\le a$, and $\\Psi = A\\,e^{-(|x| - a)/b}$ for $|x| > a$. Normalize it, then find the probability that the particle is found outside the flat region when $b = a/2$.',
        steps: [
          '**The pieces join.** At $|x| = a$ the outer formula gives $A\\,e^{0} = A$, so $\\Psi$ is continuous. It has a corner there, which is allowed.',
          '**Absolute square.** $|\\Psi|^2 = A^2$ inside, and $A^2 e^{-2(|x| - a)/b}$ outside.',
          '**Inside area.** A rectangle: $A^2 \\cdot 2a$.',
          '**Outside area.** By symmetry, $2A^2\\displaystyle\\int_a^{\\infty} e^{-2(x - a)/b}\\,\\dd x$. Substitute $u = x - a$: $2A^2\\displaystyle\\int_0^{\\infty} e^{-2u/b}\\,\\dd u = 2A^2\\cdot\\dfrac{b}{2} = A^2 b$.',
          '**Normalize.** $A^2(2a + b) = 1$, so $A = \\dfrac{1}{\\sqrt{2a + b}}$.',
          '**Outside probability.** $P(|x| > a) = A^2 b = \\dfrac{b}{2a + b}$. With $b = a/2$: $\\dfrac{a/2}{2a + a/2} = \\dfrac{1}{5} = 0.2$.',
          '**Interpretation.** One fifth of the probability lies in the tails. Shapes like this appear in Unit 2, where a particle in a finite well leaks into the region outside it.'
        ],
        takeaway: 'Split the line where the formula changes, use symmetry, and add the areas of the pieces. The probability in a region is that region’s share of the total area.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A box', prompt: 'A wave function is $\\Psi = A$ for $0 \\le x \\le 4.0$ nm and zero elsewhere. Find the real, positive $A$, in $\\text{nm}^{-1/2}$.', answer: 0.5, units: '$\\text{nm}^{-1/2}$', hints: ['The area is $A^2$ times the width.'], solution: 'The area is $A^2(4.0\\ \\text{nm}) = 1$, so $A^2 = 0.25\\ \\text{nm}^{-1}$ and $A = 0.50\\ \\text{nm}^{-1/2}$.' },
      { id: 'p2', level: 1, type: 'expr', tag: 'A lopsided exponential', prompt: 'A wave function decays twice as slowly on the right as on the left: $\\Psi = A\\,e^{x/b}$ for $x < 0$ and $\\Psi = A\\,e^{-x/2b}$ for $x \\ge 0$. Find the real, positive $A$. Enter it in terms of `b`.', answer: 'sqrt(2/(3*b))', vars: { b: [0.5, 3] }, placeholder: 'sqrt(...)', hints: ['There is no symmetry to use: compute the area on each side separately. Square first.', 'On the left $|\\Psi|^2 = A^2e^{2x/b}$; on the right $|\\Psi|^2 = A^2e^{-x/b}$.'], solution: 'Left side: $\\displaystyle\\int_{-\\infty}^0 e^{2x/b}\\,\\dd x = \\Big[\\frac{b}{2}\\,e^{2x/b}\\Big]_{-\\infty}^0 = \\frac{b}{2}$. Right side: $\\displaystyle\\int_0^{\\infty} e^{-x/b}\\,\\dd x = \\Big[-b\\,e^{-x/b}\\Big]_0^{\\infty} = b$. So $N = \\dfrac{b}{2} + b = \\dfrac{3b}{2}$ and $A = \\sqrt{\\dfrac{2}{3b}}$. Check: the two pieces meet at $x = 0$ with the same value $A$, so $\\Psi$ is continuous, with a corner there. The slower right side holds two thirds of the probability.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Rescaling', prompt: 'An unnormalized wave function has $\\int|\\Psi|^2\\,\\dd x = 4$. By what factor must you multiply $\\Psi$ to normalize it?', choices: ['$1/4$', '$1/2$', '$2$', '$4$'], answer: 1, why: ['That would multiply the area by $1/16$.', 'Multiplying $\\Psi$ by $c$ multiplies the area by $c^2$, and $(1/2)^2 \\cdot 4 = 1$.', 'That would make the area 16.', 'That would make the area 64.'], hints: ['The area scales as the square of the factor.'], solution: 'Multiplying $\\Psi$ by $c$ multiplies the area by $|c|^2$. We need $|c|^2 \\cdot 4 = 1$, so $c = 1/2$.' },
      { id: 'p4', level: 2, type: 'multi', tag: 'Which can be normalized', prompt: 'Which of these functions can be normalized on the whole line? Select all that apply.', choices: ['$e^{-x^2}$', '$e^{ikx}$', '$\\dfrac{1}{1 + x^2}$', '$\\dfrac{1}{\\sqrt{1 + |x|}}$', '$|x|^{-1/3}\\,e^{-x^2}$', '$\\dfrac{\\sin x}{x}$'], answer: [0, 2, 4, 5], hints: ['Check the tails: $|f|^2$ must fall faster than $1/|x|$.', 'Check any spikes: near $x = 0$, $|f|^2 \\sim |x|^{-q}$ is integrable only if $q < 1$.'], solution: '(a) A Gaussian: yes. (b) A plane wave: $|f|^2 = 1$, infinite area: no. (c) $|f|^2 = (1 + x^2)^{-2}$ falls like $x^{-4}$: yes. (d) $|f|^2 = 1/(1 + |x|)$ falls like $1/|x|$, whose integral grows like a logarithm: no. (e) Near zero $|f|^2 \\sim |x|^{-2/3}$, and $2/3 < 1$, so the spike has finite area, and the Gaussian handles the tails: yes. (f) $\\sin x/x$ is finite at 0 (it tends to 1), and $|f|^2 \\le 1/x^2$ far out: yes.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A flat top with sloping sides', prompt: 'A wave function has a flat top and straight sloping sides: $\\Psi = A$ for $|x| \\le a$, $\\Psi = A\\,(2 - |x|/a)$ for $a \\le |x| \\le 2a$, and zero beyond. With $a = 0.75$ nm, find the real, positive $A$, in $\\text{nm}^{-1/2}$.', answer: 0.7071, units: '$\\text{nm}^{-1/2}$', hints: ['Split the line where the formula changes, and use symmetry for the two sides.', 'On one side, substitute $u = 2 - x/a$: as $x$ runs from $a$ to $2a$, $u$ runs from 1 down to 0.'], solution: 'The flat top contributes $A^2 \\cdot 2a$. On the right side, with $u = 2 - x/a$ and $\\dd x = -a\\,\\dd u$, $\\displaystyle\\int_a^{2a}\\Big(2 - \\frac{x}{a}\\Big)^2\\dd x = a\\int_0^1 u^2\\,\\dd u = \\frac{a}{3}$, and the left side gives the same. So $N = 2a + \\dfrac{2a}{3} = \\dfrac{8a}{3} = \\dfrac{8(0.75\\ \\text{nm})}{3} = 2.0$ nm, and $A = \\dfrac{1}{\\sqrt{2.0\\ \\text{nm}}} = 0.707\\ \\text{nm}^{-1/2}$. Check: each sloping side adds $a/3$, just as each side of the triangle in the lesson did, and the sides hold a quarter of the probability.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'A Gaussian with a node', prompt: 'Normalize $\\Psi = A\\,x\\,e^{-x^2/4\\sigma^2}$, a Gaussian shape with a node at the center. Enter the real, positive $A$ in terms of `sigma`.', answer: '1/((2*pi)^(1/4)*sigma^(3/2))', vars: { sigma: [0.5, 3] }, placeholder: '1/(...)', hints: ['$|\\Psi|^2 = A^2x^2e^{-x^2/2\\sigma^2}$. You need $\\int x^2e^{-\\alpha x^2}\\,\\dd x$ with $\\alpha = 1/(2\\sigma^2)$.', 'From M2.4: differentiating $\\int e^{-\\alpha x^2}\\,\\dd x = \\sqrt{\\pi}\\,\\alpha^{-1/2}$ with respect to $\\alpha$ and changing sign gives $\\int x^2e^{-\\alpha x^2}\\,\\dd x = \\dfrac{\\sqrt\\pi}{2}\\,\\alpha^{-3/2}$.'], solution: '$|\\Psi|^2 = A^2x^2e^{-x^2/2\\sigma^2}$, so with $\\alpha = 1/(2\\sigma^2)$ we need $\\displaystyle\\int x^2e^{-\\alpha x^2}\\,\\dd x = \\frac{\\sqrt\\pi}{2}\\,\\alpha^{-3/2} = \\frac{\\sqrt\\pi}{2}\\,(2\\sigma^2)^{3/2} = \\frac{\\sqrt\\pi}{2}\\cdot 2\\sqrt2\\,\\sigma^3 = \\sqrt{2\\pi}\\,\\sigma^3$. Setting $A^2\\sqrt{2\\pi}\\,\\sigma^3 = 1$ gives $A = \\dfrac{1}{(2\\pi)^{1/4}\\,\\sigma^{3/2}}$. Check the units: $\\sigma^{-3/2}$ times $x$ is $1/\\sqrt{\\text{length}}$, as a wave function needs.' },
      { id: 'p7', level: 3, type: 'expr', tag: 'How sharp a spike', prompt: 'For $\\Psi = A\\,x^{-p}$ on $0 < x \\le 1$ (zero elsewhere), with $0 < p < 1/2$, find the real, positive $A$. Enter it in terms of `p`. What goes wrong when $p \\ge 1/2$?', answer: 'sqrt(1 - 2*p)', vars: { p: [0.05, 0.45] }, placeholder: 'sqrt(...)', hints: ['$\\displaystyle\\int_\\varepsilon^1 x^{-2p}\\,\\dd x = \\frac{1 - \\varepsilon^{1 - 2p}}{1 - 2p}$ for $p \\ne 1/2$.', 'As $\\varepsilon \\to 0$, $\\varepsilon^{1 - 2p} \\to 0$ only if $1 - 2p > 0$.'], solution: 'For $p < 1/2$, $\\displaystyle\\int_0^1 x^{-2p}\\,\\dd x = \\lim_{\\varepsilon\\to0}\\frac{1 - \\varepsilon^{1-2p}}{1 - 2p} = \\frac{1}{1 - 2p}$, so $A = \\sqrt{1 - 2p}$. For $p > 1/2$ the power $\\varepsilon^{1 - 2p}$ blows up as $\\varepsilon \\to 0$, and at $p = 1/2$ the integral is $-\\ln\\varepsilon$, which also diverges. So $x^{-p}$ can be normalized near zero exactly when $p < 1/2$: the spike $|\\Psi|^2 = x^{-2p}$ must be milder than $1/x$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Adding two normalized states', prompt: 'Let $\\Psi_1$ and $\\Psi_2$ each be normalized. (a) Show that $\\Psi = (\\Psi_1 + \\Psi_2)/\\sqrt2$ is normalized if the two never overlap (one is zero wherever the other is not). (b) In general, show that $\\int|\\Psi_1 + \\Psi_2|^2\\,\\dd x = 2 + 2\\operatorname{Re}\\int\\Psi_1^*\\Psi_2\\,\\dd x$, and give the normalizing constant for $\\Psi_1 + \\Psi_2$.', hints: ['Expand $|\\Psi_1 + \\Psi_2|^2 = |\\Psi_1|^2 + |\\Psi_2|^2 + \\Psi_1^*\\Psi_2 + \\Psi_1\\Psi_2^*$.', 'The last two terms are a number and its conjugate.'], solution: 'Expanding, $|\\Psi_1 + \\Psi_2|^2 = |\\Psi_1|^2 + |\\Psi_2|^2 + \\Psi_1^*\\Psi_2 + \\Psi_1\\Psi_2^* = |\\Psi_1|^2 + |\\Psi_2|^2 + 2\\operatorname{Re}(\\Psi_1^*\\Psi_2)$. Integrating, and using that each is normalized, $\\int|\\Psi_1 + \\Psi_2|^2\\,\\dd x = 2 + 2\\operatorname{Re}\\int\\Psi_1^*\\Psi_2\\,\\dd x$. (a) If they never overlap, $\\Psi_1^*\\Psi_2 = 0$ everywhere, the total is 2, and dividing by $\\sqrt2$ normalizes. (b) In general the normalizing constant is $A = \\Big(2 + 2\\operatorname{Re}\\displaystyle\\int\\Psi_1^*\\Psi_2\\,\\dd x\\Big)^{-1/2}$. The overlap integral can be positive or negative, so overlapping states can add up to more or less than the sum of their probabilities, as in the first worked example.' }
    ],
    keyIdeas: [
      'The total probability must be one: $\\int_{-\\infty}^{\\infty}|\\Psi|^2\\,\\dd x = 1$. Linearity allows rescaling, so the equation fixes the shape of $\\Psi$ and normalization fixes its size.',
      'Recipe: compute the area $N$ under $|f|^2$ for the unscaled shape, then $A = 1/\\sqrt N$, chosen real and positive.',
      'Box $[-a, a]$: $A = 1/\\sqrt{2a}$. Triangle: $\\sqrt{3/2a}$. Exponential $e^{-|x|/b}$: $1/\\sqrt b$. Gaussian $e^{-x^2/4\\sigma^2}$: $(2\\pi\\sigma^2)^{-1/4}$.',
      'Only square-integrable functions can be normalized. Tails of $|\\Psi|^2$ must fall faster than $1/|x|$, and spikes must be milder than $1/|x|$.',
      'A plane wave cannot be normalized, but a packet built from many plane waves can.'
    ],
    equations: [
      { label: 'Normalization', tex: '\\int_{-\\infty}^{\\infty} |\\Psi(x,t)|^2\\,\\dd x = 1' },
      { label: 'The constant', tex: 'A = \\frac{1}{\\sqrt N}, \\qquad N = \\int_{-\\infty}^{\\infty}|f(x)|^2\\,\\dd x' },
      { label: 'Gaussian integral', tex: '\\int_{-\\infty}^{\\infty} e^{-\\alpha x^2}\\,\\dd x = \\sqrt{\\frac{\\pi}{\\alpha}}' },
      { label: 'Normalized Gaussian', tex: '\\Psi = (2\\pi\\sigma^2)^{-1/4}\\,e^{-x^2/4\\sigma^2}, \\qquad |\\Psi|^2 = \\frac{e^{-x^2/2\\sigma^2}}{\\sqrt{2\\pi}\\,\\sigma}' }
    ],
    terms: [
      { term: 'Normalization constant', def: 'The constant $A$ that makes $\\int|A f|^2\\,\\dd x = 1$, usually chosen real and positive.' },
      { term: 'Square-integrable', def: 'A function whose $\\int|f|^2\\,\\dd x$ over the whole line is finite. Only such functions, other than zero, can be normalized.' },
      { term: 'Normalizable', def: 'Able to be scaled to total probability one: square-integrable and not identically zero.' },
      { term: 'Wave packet', def: 'A localized, normalizable wave function built from many plane waves.' }
    ],
    further: [
      'Lesson 1.6 proves that the Schrödinger equation keeps a normalized state normalized; the integrals of this lesson then need to be done only once.'
    ]
  });

  // =====================================================================================
  // 1.6  Why total probability stays at one
  // =====================================================================================
  const SMOOTH_BARRIER = x => 2.4 * Math.exp(-x * x / (2 * 0.45 * 0.45));

  QM.lesson({
    id: 'q1l6',
    title: 'Why total probability stays at one',
    hook: 'The Schrödinger equation keeps a normalized state normalized forever.',
    objectives: [
      'Differentiate $P(t) = \\int|\\Psi|^2\\,\\dd x$ under the integral sign, using the product rule.',
      'Write the Schrödinger equation and its complex conjugate, and show that the potential terms cancel because $V$ is real.',
      'Recognize what remains as a total $x$ derivative, and explain why the boundary terms vanish.',
      'State exactly which assumptions the proof uses, and what fails without each one.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 1 · Lesson 1.6', title: 'Why total probability stays at one', sub: 'A short proof, one line at a time, that the equation never creates or destroys probability' },
        say: ['We normalize a wave function at one moment, but the wave function keeps changing.', 'This lesson proves that the Schrödinger equation keeps the total probability at exactly one, forever. We will take the proof one line at a time.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The question, and an experiment', 'Differentiate the total probability', 'Use the equation and its complex conjugate', 'The potential terms cancel', 'A total derivative, and the ends of the line'] },
        say: ['Here is the plan.', 'First, the question, and an experiment that suggests the answer.', 'Then we differentiate the total probability with respect to time.', 'We bring in the Schrödinger equation, and its complex conjugate.', 'We watch the potential terms cancel, because the potential is real.', 'What remains is a total derivative, which leaves only the two ends of the line, where psi vanishes.'],
        hold: 1
      },
      {
        section: 'The question',
        show: {
          type: 'canvas', title: 'Probability moves, but the total stays put',
          setup(g) { g.state.R = runTDSE({ xmin: -40, xmax: 40, x0: -10, sigma: 2, k0: 2, V: SMOOTH_BARRIER, tmax: 13, save: 0.04 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, f = frameAt(R, Math.min(13, 0.42 * s.T)), vs = 0.27 / 2.4;
            const F = g.frame(110, 200, 780, 340, [-22, 22], [-0.02, 0.32]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [-20, -10, 0, 10, 20] });
            g.potential(F, R.xs, Array.from(R.V, v => v * vs), { alpha: 0.75, base: 0 });
            phaseFill(g, F, frameS(R, f), 1);
            g.text('x', F.x + F.w, F.Y(0) + 36, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            const by = 520, bh = 300, bw = 56;
            [[960, f.PL, c.coral, 'left'], [1060, f.PR, c.teal, 'right']].forEach(([x, P, col, lab]) => {
              g.rect(x, by - bh, bw, bh, { color: c.grid, width: 1 });
              g.rect(x, by - bh * P, bw, bh * P, { fill: col, alpha: 0.85 });
              g.text(P.toFixed(2), x + bw / 2, by - bh * P - 18, { font: 'mono', size: 20, color: col, align: 'center' });
              g.text(lab, x + bw / 2, by + 22, { font: 'mono', size: 17, color: c.fg2, align: 'center' });
            });
            const a1 = g.alpha(s, 1);
            g.text('total', 1088, 586, { font: 'mono', size: 16, color: c.fg3, align: 'center' });
            g.text(f.norm.toFixed(3), 1088, 614, { font: 'mono', size: 24, color: a1 > 0.5 ? c.gold : c.fg, align: 'center' });
          }
        },
        say: [
          'Here is a packet running into a barrier. The bars show the probability on each side of the middle, and the number below shows the total.',
          'As the packet splits, probability moves from the left to the right. But the total stays at one, to every digit shown.',
          'Is that an accident of these numbers, or a law? If the total could drift, the Born rule would give probabilities that no longer add to one. The equation itself must forbid it.'
        ]
      },
      {
        section: 'The proof',
        show: {
          type: 'eq', title: 'Step 1: differentiate under the integral',
          lines: [
            { tex: 'P(t) = \\int_{-\\infty}^{\\infty} \\Psi^*\\Psi\\,\\dd x', note: 'the total probability, with $|\\Psi|^2 = \\Psi^*\\Psi$', at: 1 },
            { tex: '\\dv{P}{t} = \\int_{-\\infty}^{\\infty} \\pdv{}{t}\\big(\\Psi^*\\Psi\\big)\\,\\dd x', note: 'the limits do not depend on $t$', at: 2 },
            { tex: '\\pdv{}{t}\\big(\\Psi^*\\Psi\\big) = \\Psi^*\\,\\pdv{\\Psi}{t} + \\Psi\\,\\pdv{\\Psi^*}{t}', note: 'the product rule', at: 3, box: true }
          ]
        },
        say: [
          'Step one: differentiate the total probability.',
          'Write it as P of t, the integral over the whole line of psi star times psi, which is the absolute square from Lesson 1.2.',
          'The limits of the integral do not depend on time, so the time derivative can move inside, where it becomes a partial derivative.',
          'Inside, use the product rule: psi star times the rate of change of psi, plus psi times the rate of change of psi star.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 2: the equation gives $\\partial\\Psi/\\partial t$',
          lines: [
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} + V\\Psi', note: 'the Schrödinger equation', at: 1 },
            { tex: '\\frac{1}{i} = \\frac{i}{i^2} = -i', note: 'multiply top and bottom by $i$ (M1.1)', at: 2 },
            { tex: '\\pdv{\\Psi}{t} = -\\frac{i}{\\hbar}\\Big[-\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} + V\\Psi\\Big]', note: 'divide both sides by $i\\hbar$', at: 3 },
            { tex: '\\pdv{\\Psi}{t} = \\frac{i\\hbar}{2m}\\,\\pdv{^2\\Psi}{x^2} - \\frac{i}{\\hbar}\\,V\\Psi', note: 'multiply out', at: 4, box: true }
          ]
        },
        say: [
          'Step two: use the Schrödinger equation to replace the rate of change of psi.',
          'Here is the equation. We need to divide both sides by i h bar.',
          'Dividing by i is the same as multiplying by minus i, because one over i equals i over i squared, which is minus i.',
          'So each term on the right is multiplied by minus i over h bar.',
          'The bending term becomes i h bar over two m times the second x derivative of psi, and the potential term becomes minus i over h bar times V psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 3: the conjugate equation gives $\\partial\\Psi^*/\\partial t$',
          lines: [
            { tex: '\\Big(\\pdv{\\Psi}{t}\\Big)^* = \\pdv{\\Psi^*}{t}', note: '$x$ and $t$ are real, so conjugating and differentiating commute', at: 1 },
            { tex: '(zw)^* = z^*w^*, \\qquad i^* = -i, \\qquad V^* = V', note: 'conjugate each factor (M1.2); $V$ is real', at: 2 },
            { tex: '\\pdv{\\Psi^*}{t} = -\\frac{i\\hbar}{2m}\\,\\pdv{^2\\Psi^*}{x^2} + \\frac{i}{\\hbar}\\,V\\Psi^*', note: 'every $i$ has flipped sign', at: 3, box: true }
          ]
        },
        say: [
          'Step three: we also need the rate of change of psi star. Take the complex conjugate of both sides of the last equation.',
          'Conjugating commutes with differentiating, because x and t are real. So the left side becomes the rate of change of psi star.',
          'On the right, conjugate each factor. Each i becomes minus i, psi becomes psi star, and V stays V, because the potential is a real function.',
          'So in the conjugate equation, every i has flipped its sign. Keep this line in mind: it is where the reality of V enters.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 4: substitute, and the potential terms cancel', size: 'sm',
          lines: [
            { tex: '\\Psi^*\\pdv{\\Psi}{t} = \\frac{i\\hbar}{2m}\\,\\Psi^*\\pdv{^2\\Psi}{x^2} - \\frac{i}{\\hbar}\\,V\\,\\Psi^*\\Psi', note: 'step 2, times $\\Psi^*$', at: 1 },
            { tex: '\\Psi\\pdv{\\Psi^*}{t} = -\\frac{i\\hbar}{2m}\\,\\Psi\\pdv{^2\\Psi^*}{x^2} + \\frac{i}{\\hbar}\\,V\\,\\Psi\\Psi^*', note: 'step 3, times $\\Psi$', at: 2 },
            { tex: '-\\frac{i}{\\hbar}\\,V|\\Psi|^2 + \\frac{i}{\\hbar}\\,V|\\Psi|^2 = 0', note: 'the potential pieces cancel', at: 3 },
            { tex: '\\pdv{}{t}|\\Psi|^2 = \\frac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{^2\\Psi}{x^2} - \\Psi\\pdv{^2\\Psi^*}{x^2}\\Big)', note: 'what survives when we add', at: 4, box: true }
          ]
        },
        say: [
          'Step four: put both results into the product rule from step one.',
          'Multiply the equation for the rate of change of psi by psi star. That gives a bending piece and a potential piece.',
          'Multiply the conjugate equation by psi. Again a bending piece and a potential piece, with every i flipped.',
          'Now add them. The potential pieces are minus i over h bar times V times the absolute square, and plus the same thing. They cancel exactly.',
          'What survives is i h bar over two m, times psi star times the bending of psi, minus psi times the bending of psi star.',
          'In words: the potential cannot create or destroy probability, because it is real. Only the bending terms remain.'
        ],
        hold: 1.5,
        ask: { q: 'Where did the proof use the fact that $V$ is real?', choices: ['In the product rule, step 1', 'In conjugating the equation, so that the potential pieces cancel in step 4', 'In dividing by $i\\hbar$, step 2', 'Nowhere: the potential pieces always cancel'], answer: 1, explain: 'Conjugating $V\\Psi$ gives $V^*\\Psi^*$. Only when $V^* = V$ are the two potential pieces equal and opposite. With a complex $V$ they would leave $\\frac{i}{\\hbar}(V^* - V)|\\Psi|^2$, and the total probability could change.' }
      },
      {
        show: {
          type: 'eq', title: 'Step 5: a total derivative', size: 'sm',
          lines: [
            { tex: '\\pdv{}{x}\\Big(\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big)', note: 'differentiate this bracket', at: 1 },
            { tex: '= \\pdv{\\Psi^*}{x}\\pdv{\\Psi}{x} + \\Psi^*\\pdv{^2\\Psi}{x^2} - \\pdv{\\Psi}{x}\\pdv{\\Psi^*}{x} - \\Psi\\pdv{^2\\Psi^*}{x^2}', note: 'the product rule, twice', at: 2 },
            { tex: '= \\Psi^*\\pdv{^2\\Psi}{x^2} - \\Psi\\pdv{^2\\Psi^*}{x^2}', note: 'the products of first derivatives cancel', at: 3 },
            { tex: '\\pdv{}{t}|\\Psi|^2 = \\pdv{}{x}\\Big[\\frac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big)\\Big]', note: 'the rate of change of the density is an $x$ derivative', at: 4, box: true }
          ]
        },
        say: [
          'Step five is the clever one. The bracket we are left with is itself the x derivative of something simpler.',
          'Try differentiating psi star times the slope of psi, minus psi times the slope of psi star.',
          'The product rule, used twice, gives four terms.',
          'The two products of first derivatives are equal and opposite, so they cancel. What remains is exactly our bracket.',
          'So at every point, the rate of change of the density is the x derivative of one quantity. That is called a total derivative.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 6: only the ends of the line survive',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} \\pdv{F}{x}\\,\\dd x = F(\\infty) - F(-\\infty)', note: 'the fundamental theorem of calculus', at: 1 },
            { tex: '\\dv{P}{t} = \\frac{i\\hbar}{2m}\\Big[\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big]_{-\\infty}^{\\infty}', at: 2 },
            { tex: '\\Psi \\to 0 \\ \\text{ and } \\ \\pdv{\\Psi}{x} \\to 0 \\ \\text{ as } \\ x \\to \\pm\\infty', note: 'a normalizable wave function dies away far out', at: 3 },
            { tex: '\\dv{P}{t} = 0', at: 4, box: true }
          ]
        },
        say: [
          'Step six: integrate over the whole line.',
          'The integral of an x derivative is just the difference of its values at the two ends, by the fundamental theorem of calculus.',
          'So the rate of change of the total probability is i h bar over two m, times the bracket evaluated at plus and minus infinity.',
          'A normalizable wave function dies away far out, and so does its slope. So the bracket is zero at both ends.',
          'Therefore the total probability never changes.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Normalized once, normalized forever',
          setup(g) { g.state.R = runTDSE({ xmin: -8, xmax: 8, n: 512, stride: 1, dt: 0.005, absorb: 0, V: x => 60 * 0.5 * (1 + Math.tanh((Math.abs(x) - 6) / 0.15)), x0: -2, sigma: 0.9, k0: 3, tmax: 20, save: 0.05 }); },
          draw(g, s) {
            const c = g.c, R = g.state.R, f = frameAt(R, Math.min(20, 0.7 * s.T));
            const F = g.frame(130, 210, 1020, 330, [-6.6, 6.6], [-0.02, 0.62]);
            g.rect(F.X(-6.6), F.y, F.X(-6) - F.X(-6.6), F.h, { fill: c.potential, alpha: 0.8 });
            g.rect(F.X(6), F.y, F.X(6.6) - F.X(6), F.h, { fill: c.potential, alpha: 0.8 });
            g.hline(F, 0, { color: c.axis });
            phaseFill(g, F, frameS(R, f), 1);
            g.text('walls', F.X(-6.3), F.y - 14, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            g.text('walls', F.X(6.3), F.y - 14, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            chips(g, [['TIME t', f.t.toFixed(1)], ['TOTAL ∫|Ψ|² dx', f.norm.toFixed(4), c.good]], 1150, 140);
            g.text('units: ħ = m = 1', F.x, F.y + F.h + 30, { font: 'mono', size: 15, color: c.fg3 });
            g.md('w', 'Probability is never created or destroyed. It only moves.', 640, 625, { size: 26, color: c.gold, alpha: g.alpha(s, 1) });
          }
        },
        say: [
          'Here is the result at work: a packet trapped between two walls, bouncing and interfering with itself for a long time. The total stays at one.',
          'In words: probability is never created or destroyed. It can only move around, and the next lesson gives that movement a name.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'cards', title: 'What the proof used, and what it did not', cols: 3,
          cards: [
            { k: 'Used', head: '$V$ is real', body: 'The potential pieces cancelled only because $V^* = V$.', at: 1 },
            { k: 'Used', head: '$\\Psi$ dies away far out', body: 'So the bracket vanishes at $\\pm\\infty$, as it does for any physically reasonable normalizable state.', at: 2 },
            { k: 'Not needed', head: 'Anything else', body: '$V$ may change in time, and $\\Psi$ may have any shape: the cancellation happens at every instant.', at: 3 }
          ]
        },
        say: [
          'Here is exactly what the proof needed.',
          'First, the potential is real. Without that, the potential pieces would not cancel, and probability could leak away. The next lesson shows how physicists use that on purpose.',
          'Second, psi dies away far out, so the bracket vanishes at both ends. Every physically reasonable normalizable wave function does this.',
          'Nothing else was needed. The potential may even change in time, as when a laser shines on an atom: the cancellation happens at every instant.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Without the factor $i$, the total would fade', size: 'sm',
          lines: [
            { tex: '\\pdv{u}{t} = D\\,\\pdv{^2u}{x^2}', note: 'the heat equation (M4.5), with $u$ real', at: 0 },
            { tex: '\\dv{}{t}\\int u^2\\,\\dd x = \\int 2u\\,\\pdv{u}{t}\\,\\dd x = 2D\\int u\\,\\pdv{^2u}{x^2}\\,\\dd x', note: 'chain rule, then the equation', at: 1 },
            { tex: '= 2D\\Big[u\\,\\pdv{u}{x}\\Big]_{-\\infty}^{\\infty} - 2D\\int\\Big(\\pdv{u}{x}\\Big)^2\\dd x', note: 'integrate by parts', at: 2 },
            { tex: '= -2D\\int\\Big(\\pdv{u}{x}\\Big)^2\\dd x \\;\\le\\; 0', note: 'the ends vanish; a square is never negative', at: 3, box: true }
          ]
        },
        say: [
          'To see what the factor i bought us, run the same argument on the heat equation from Part One, where u is a real temperature profile.',
          'Differentiate the integral of u squared, and use the equation. We get two D times the integral of u times the bending of u.',
          'Integrate by parts. The boundary term vanishes at the ends, as before, leaving minus two D times the integral of the slope squared.',
          'That can never be positive, and it is zero only for a flat profile, so for the heat equation the total always shrinks. The factor i turns that loss into perfect conservation.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Differentiate $\\int|\\Psi|^2\\,\\dd x$ under the integral, using the product rule.',
            'The equation and its conjugate replace $\\partial_t\\Psi$ and $\\partial_t\\Psi^*$; the potential pieces cancel because $V$ is real.',
            'What remains is a total $x$ derivative, so only the ends contribute, and there $\\Psi$ vanishes.',
            'So $\\int|\\Psi|^2\\,\\dd x$ stays at 1 forever. Without the $i$, as in the heat equation, it would decay.'
          ]
        },
        say: [
          'To recap.',
          'We differentiated the total probability under the integral, using the product rule.',
          'The Schrödinger equation and its conjugate replaced the rates of change, and the potential pieces cancelled because V is real.',
          'What remained was a total derivative, so only the two ends contribute, and there psi vanishes.',
          'So the total stays at one forever. Next, we give that total derivative a name, and watch probability flow.'
        ]
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'Probability on each side',
        config: { preset: 'barrier', presets: ['barrier', 'step', 'free'] },
        intro: 'Units $\\hbar = m = 1$. Among the readouts are $P(\\text{left of } 0)$ and $P(\\text{right of } 0)$, the areas under $|\\Psi|^2$ on each side of $x = 0$. The edges of the window carry an imaginary potential that absorbs whatever reaches them, so the packet cannot wrap around.',
        tasks: [
          'Before pressing **Reset**, predict $P(\\text{left}) + P(\\text{right})$ at each moment while the packet is away from the edges. Run the collision and watch the two readouts.',
          'Raise the barrier height $V_0$ to 4 and press **Reset**. The split between left and right changes. Predict whether the sum changes too, then check.',
          'Switch **Show** to **Re and Im** during the collision. $\\Psi$ changes completely, yet the sum stays put. Which step of the proof guarantees that?',
          'Let the reflected and transmitted packets reach the edges of the window. Predict what happens to $P(\\text{left}) + P(\\text{right})$ then. Which assumption of the proof does the absorbing edge break?',
          'Choose **Free** and watch the packet spread for a long time before it reaches an edge. Does the sum change while the packet spreads? Explain with step 6.'
        ]
      }
    ],
    examples: [
      {
        title: 'How a winding phase moves the density',
        prompt: 'At one instant a wave function is $\\Psi = g(x)\\,e^{ikx}$, with $g$ real and $k$ a constant. Use the step-four result, $\\partial_t|\\Psi|^2 = \\dfrac{i\\hbar}{2m}\\big(\\Psi^*\\Psi^{\\prime\\prime} - \\Psi\\Psi^{*\\prime\\prime}\\big)$, to find how the density is changing at that instant. Primes are $x$ derivatives.',
        steps: [
          '**Slope.** By the product rule, $\\Psi^{\\prime} = (g^{\\prime} + ikg)\\,e^{ikx}$.',
          '**Bending.** Differentiate again: $\\Psi^{\\prime\\prime} = (g^{\\prime\\prime} + 2ikg^{\\prime} - k^2g)\\,e^{ikx}$.',
          '**Multiply by the conjugate.** With $\\Psi^* = g\\,e^{-ikx}$ the exponentials cancel: $\\Psi^*\\Psi^{\\prime\\prime} = g\\,g^{\\prime\\prime} + 2ik\\,g\\,g^{\\prime} - k^2g^2$.',
          '**The other term.** $\\Psi\\Psi^{*\\prime\\prime}$ is the complex conjugate of that: $g\\,g^{\\prime\\prime} - 2ik\\,g\\,g^{\\prime} - k^2g^2$.',
          '**Subtract.** Everything cancels except the middle terms: $\\Psi^*\\Psi^{\\prime\\prime} - \\Psi\\Psi^{*\\prime\\prime} = 4ik\\,g\\,g^{\\prime}$.',
          '**Multiply by $i\\hbar/2m$.** $\\partial_t|\\Psi|^2 = \\dfrac{i\\hbar}{2m}\\,4ik\\,g\\,g^{\\prime} = -\\dfrac{2\\hbar k}{m}\\,g\\,g^{\\prime} = -\\dfrac{\\hbar k}{m}\\,\\pdv{(g^2)}{x}$, using $(g^2)^{\\prime} = 2gg^{\\prime}$.',
          '**Interpret.** With $\\rho = g^2$ and $v = \\hbar k/m$, this says $\\partial_t\\rho = -v\\,\\partial_x\\rho$, which is how a shape sliding to the right at speed $v$ changes: the packet speed of Lesson 1.4. For $k = 0$, a real $\\Psi$, the density is momentarily not changing at all.'
        ],
        takeaway: 'The step-four formula turns a wave function into the rate of change of its density. A phase winding as $e^{ikx}$ makes the density slide at $\\hbar k/m$; the density of a real wave function starts out momentarily still.'
      },
      {
        title: 'A ring has no ends',
        prompt: 'A particle moves on a ring of circumference $L$. Its wave function satisfies $\\Psi(x + L, t) = \\Psi(x, t)$: going once around returns to the same point. Nothing dies away at large distances here. Show that $\\int_0^L|\\Psi|^2\\,\\dd x$ is still constant in time.',
        steps: [
          '**Steps one to five are local.** They used the equation only at each point, so again $\\partial_t|\\Psi|^2 = \\partial_xF$ with $F = \\dfrac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big)$.',
          '**Integrate around the ring.** $\\dv{}{t}\\displaystyle\\int_0^L|\\Psi|^2\\,\\dd x = \\int_0^L\\pdv{F}{x}\\,\\dd x = F(L) - F(0)$.',
          '**Use periodicity.** $\\Psi(L) = \\Psi(0)$, and differentiating $\\Psi(x + L) = \\Psi(x)$ with respect to $x$ shows that the slope repeats too: $\\Psi^{\\prime}(L) = \\Psi^{\\prime}(0)$.',
          '**The two end values agree.** $F$ is built from $\\Psi$, $\\Psi^*$, and their slopes, so $F(L) = F(0)$, and the rate of change is zero.',
          '**Check with a wave.** With $V = 0$, $\\Psi = L^{-1/2}\\,e^{i(kx - \\omega t)}$ with $k = 2\\pi n/L$ for a whole number $n$, and $\\omega = \\hbar k^2/2m$, is periodic and solves the equation. Its $|\\Psi|^2 = 1/L$ integrates to 1 over the ring at every time, unlike a plane wave on the infinite line.',
          '**Interpretation.** The real requirement is that no probability enters or leaves through the edges of the region. A ring has no edges, so its total is conserved.'
        ],
        takeaway: 'The boundary step can be satisfied in different ways: decay far away on the whole line, periodicity on a ring, or $\\Psi = 0$ at hard walls. Each makes the two end values of $F$ cancel.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Step 1', prompt: 'Why may the time derivative move inside $\\displaystyle\\int_{-\\infty}^{\\infty}|\\Psi|^2\\,\\dd x$?', choices: ['The limits of integration do not depend on $t$', 'The wave function is normalized', 'The potential is real', 'The wave function is real'], answer: 0, why: ['With fixed limits, $\\dfrac{\\dd}{\\dd t}$ of the integral is the integral of $\\partial/\\partial t$.', 'Normalization is what we are trying to show stays true; it is not needed for this step.', 'The potential has not appeared yet in step 1.', 'Wave functions are generally complex.'], hints: ['What could make differentiating an integral more complicated?'], solution: 'The limits are fixed, so differentiating the integral with respect to $t$ is the same as integrating the partial derivative with respect to $t$. (For a nicely behaved $\\Psi$ this exchange is safe.)' },
      { id: 'p2', level: 1, type: 'choice', tag: 'The product rule', prompt: 'Which expression equals $\\dfrac{\\partial}{\\partial t}\\big(\\Psi^*\\Psi\\big)$?', choices: ['$2\\Psi^*\\,\\dfrac{\\partial\\Psi}{\\partial t}$', '$\\Psi^*\\,\\dfrac{\\partial\\Psi}{\\partial t} + \\Psi\\,\\dfrac{\\partial\\Psi^*}{\\partial t}$', '$\\dfrac{\\partial\\Psi^*}{\\partial t}\\,\\dfrac{\\partial\\Psi}{\\partial t}$', '$2\\operatorname{Re}\\Big(\\Psi\\,\\dfrac{\\partial\\Psi}{\\partial t}\\Big)$'], answer: 1, why: ['$\\Psi^*$ and $\\Psi$ change differently; you cannot treat them as the same factor.', 'The product rule for two factors.', 'That is the product of the derivatives, not the derivative of the product.', 'This is missing a conjugate; $2\\operatorname{Re}(\\Psi^*\\partial_t\\Psi)$ would be correct.'], hints: ['Treat $\\Psi^*$ and $\\Psi$ as two different functions.'], solution: 'By the product rule, $\\partial_t(\\Psi^*\\Psi) = \\Psi^*\\,\\partial_t\\Psi + \\Psi\\,\\partial_t\\Psi^*$. The two terms are complex conjugates of each other, so their sum is real, as a rate of change of $|\\Psi|^2$ must be.' },
      { id: 'p3', level: 1, type: 'complex', tag: 'Dividing by i', prompt: 'Write $\\dfrac{1}{i}$ in the form $a + bi$.', answer: '-i', hints: ['Multiply top and bottom by $i$, and use $i^2 = -1$.'], solution: '$\\dfrac{1}{i} = \\dfrac{i}{i \\cdot i} = \\dfrac{i}{-1} = -i$. Check: $i \\cdot (-i) = -i^2 = 1$. This is why dividing the Schrödinger equation by $i\\hbar$ multiplies each term by $-i/\\hbar$.' },
      { id: 'p4', level: 2, type: 'choice', tag: 'A potential made of Ψ', prompt: 'A cloud of ultracold atoms is often described by an equation in which the potential depends on the wave function itself: $i\\hbar\\,\\partial_t\\Psi = -\\dfrac{\\hbar^2}{2m}\\,\\partial_x^2\\Psi + g\\,|\\Psi|^2\\,\\Psi$, with $g$ a real constant. For a $\\Psi$ that dies away far out, does $\\int|\\Psi|^2\\,\\dd x$ stay constant?', choices: ['Yes: at each instant $g|\\Psi|^2$ is a real function of $x$, so it plays the part of a real $V$ in step 4', 'No: the equation is not linear, so the proof fails', 'No: this potential changes in time, so the potential pieces no longer cancel', 'Only if $g = 0$'], answer: 0, why: ['Correct. With $U = g|\\Psi|^2$, the potential pieces are $-\\frac{i}{\\hbar}U|\\Psi|^2 + \\frac{i}{\\hbar}U^*|\\Psi|^2$, which cancel because $U^* = U$.', 'The proof never used linearity. It used the equation at each point and instant, a real factor multiplying $\\Psi$, and vanishing ends.', 'A potential that changes in time is fine: the cancellation happens at each instant.', 'The cancellation works for any real $g$.'], hints: ['Look again at step 4. What property of $V$ made the potential pieces cancel?', 'At one instant, $g|\\Psi(x,t)|^2$ is just some function of $x$. Is it real?'], solution: 'Yes. Call $U(x,t) = g|\\Psi(x,t)|^2$. At each instant it is a real function of $x$, because $g$ and $|\\Psi|^2$ are real. Steps 1 to 6 then go through with $V$ replaced by $U$: the potential pieces are $-\\frac{i}{\\hbar}U|\\Psi|^2 + \\frac{i}{\\hbar}U^*|\\Psi|^2 = 0$ since $U^* = U$, the bending terms still form a total $x$ derivative, and the ends contribute nothing. Linearity was never used, so this equation keeps the total fixed even though sums of its solutions are no longer solutions.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'What the proof needs', prompt: 'Which of these assumptions does the proof that $\\int|\\Psi|^2\\,\\dd x$ stays constant actually use? Select all that apply.', choices: ['$V$ is real', '$\\Psi^*\\,\\partial_x\\Psi \\to 0$ as $x \\to \\pm\\infty$', '$V$ does not depend on time', '$\\Psi$ is a plane wave or a sum of plane waves', '$\\Psi$ is real'], answer: [0, 1], hints: ['Go through the six steps and note where each one could fail.'], solution: 'Only the first two. The potential pieces cancel because $V^* = V$, and the boundary terms vanish because $\\Psi^*\\partial_x\\Psi \\to 0$ far away. Nothing requires $V$ to be constant in time: the cancellation happens at each instant, so probability is conserved in a time-dependent potential too. $\\Psi$ need not have any special form, and a real $\\Psi$ would not even stay real.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A density on the move', prompt: 'In units with $\\hbar = m = 1$, at $t = 0$ a particle has $\\Psi = (2\\pi)^{-1/4}e^{-x^2/4}\\,e^{2ix}$. Using the result of the first worked example, find $\\partial|\\Psi|^2/\\partial t$ at $x = 1$ at that instant.', answer: 0.484, hints: ['Here $g = (2\\pi)^{-1/4}e^{-x^2/4}$, $k = 2$, and $\\rho = g^2 = (2\\pi)^{-1/2}e^{-x^2/2}$.', 'Use $\\partial_t\\rho = -\\dfrac{\\hbar k}{m}\\,\\partial_x\\rho$, and $\\partial_x\\rho = -x\\,\\rho$.'], solution: 'With $\\rho = (2\\pi)^{-1/2}e^{-x^2/2}$, $\\partial_x\\rho = -x\\rho$, which at $x = 1$ is $-(2\\pi)^{-1/2}e^{-1/2} = -(0.399)(0.607) = -0.242$. Then $\\partial_t\\rho = -\\dfrac{\\hbar k}{m}\\,\\partial_x\\rho = -2(-0.242) = 0.484$. The density is rising at $x = 1$, just ahead of the peak, because the packet is moving to the right.' },
      { id: 'p7', level: 3, type: 'choice', tag: 'A real wave function', prompt: 'At $t = 0$ a wave function is real everywhere, such as a bump at rest. According to the step-four result, what is $\\partial|\\Psi|^2/\\partial t$ at $t = 0$?', choices: ['Zero at every point', 'Positive wherever $\\Psi$ bends downward', 'Negative everywhere, as the bump spreads', 'It cannot be found without solving the equation'], answer: 0, why: ['For real $\\Psi$, $\\Psi^*\\Psi^{\\prime\\prime} - \\Psi\\Psi^{*\\prime\\prime} = \\Psi\\Psi^{\\prime\\prime} - \\Psi\\Psi^{\\prime\\prime} = 0$.', 'The bending enters through $\\Psi^*\\Psi^{\\prime\\prime} - \\Psi\\Psi^{*\\prime\\prime}$, which vanishes for real $\\Psi$.', 'The bump does spread, but only later, once $\\Psi$ has become complex.', 'The step-four result gives it directly from $\\Psi$ at that instant.'], hints: ['Set $\\Psi^* = \\Psi$ in the step-four result.'], solution: 'For a real $\\Psi$, $\\Psi^* = \\Psi$, so $\\Psi^*\\Psi^{\\prime\\prime} - \\Psi\\Psi^{*\\prime\\prime} = \\Psi\\Psi^{\\prime\\prime} - \\Psi\\Psi^{\\prime\\prime} = 0$ at every point. The density is momentarily still, even though $\\Psi$ itself is changing: by Lesson 1.3 it immediately gains an imaginary part. The spreading shows up a moment later, once $\\Psi$ is complex. This matches the first worked example with $k = 0$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'How much i is needed', prompt: 'Consider the equation $\\partial_t\\Psi = c\\,\\partial_x^2\\Psi$ with a complex constant $c$, for a $\\Psi$ that dies away far out, together with its slope. The free Schrödinger equation is the case $c = i\\hbar/2m$, and the heat equation is the case $c = D$. Show that $\\dfrac{\\dd}{\\dd t}\\displaystyle\\int|\\Psi|^2\\,\\dd x = -2\\operatorname{Re}(c)\\int\\Big|\\pdv{\\Psi}{x}\\Big|^2\\dd x$. For which $c$ is the total conserved for every $\\Psi$, and what happens otherwise?', hints: ['As in step 1, $\\dfrac{\\dd}{\\dd t}\\displaystyle\\int|\\Psi|^2\\,\\dd x = \\int\\big(\\Psi^*\\,\\partial_t\\Psi + \\Psi\\,\\partial_t\\Psi^*\\big)\\,\\dd x$. Conjugating the equation gives $\\partial_t\\Psi^* = c^*\\,\\partial_x^2\\Psi^*$.', 'Integrate by parts: $\\displaystyle\\int\\Psi^*\\Psi^{\\prime\\prime}\\,\\dd x = \\big[\\Psi^*\\Psi^{\\prime}\\big]_{-\\infty}^{\\infty} - \\int\\Psi^{*\\prime}\\Psi^{\\prime}\\,\\dd x$. Do the same for $\\displaystyle\\int\\Psi\\,\\Psi^{*\\prime\\prime}\\,\\dd x$.'], solution: 'By the product rule, $\\dfrac{\\dd}{\\dd t}\\displaystyle\\int|\\Psi|^2\\,\\dd x = \\int\\big(\\Psi^*\\,\\partial_t\\Psi + \\Psi\\,\\partial_t\\Psi^*\\big)\\,\\dd x$. The equation gives $\\partial_t\\Psi = c\\,\\Psi^{\\prime\\prime}$, and conjugating it gives $\\partial_t\\Psi^* = c^*\\,\\Psi^{*\\prime\\prime}$, so the integrand is $c\\,\\Psi^*\\Psi^{\\prime\\prime} + c^*\\,\\Psi\\Psi^{*\\prime\\prime}$. Integrating by parts, $\\displaystyle\\int\\Psi^*\\Psi^{\\prime\\prime}\\,\\dd x = \\big[\\Psi^*\\Psi^{\\prime}\\big]_{-\\infty}^{\\infty} - \\int\\Psi^{*\\prime}\\Psi^{\\prime}\\,\\dd x = -\\int|\\Psi^{\\prime}|^2\\,\\dd x$, because the boundary term vanishes far out. In the same way $\\displaystyle\\int\\Psi\\Psi^{*\\prime\\prime}\\,\\dd x = -\\int|\\Psi^{\\prime}|^2\\,\\dd x$. So $\\dfrac{\\dd}{\\dd t}\\displaystyle\\int|\\Psi|^2\\,\\dd x = -(c + c^*)\\int|\\Psi^{\\prime}|^2\\,\\dd x = -2\\operatorname{Re}(c)\\int|\\Psi^{\\prime}|^2\\,\\dd x$, using $c + c^* = 2\\operatorname{Re}(c)$. The integral $\\int|\\Psi^{\\prime}|^2\\,\\dd x$ is positive for every $\\Psi$ that is not zero. So the total is conserved for every $\\Psi$ exactly when $\\operatorname{Re}(c) = 0$, that is, when $c$ is purely imaginary, as for the Schrödinger equation with $c = i\\hbar/2m$. If $\\operatorname{Re}(c) > 0$, as for the heat equation, the total shrinks; if $\\operatorname{Re}(c) < 0$, it grows. Its size does not matter: what conserves the total is a purely imaginary constant, which is exactly what the factor $i$ in the Schrödinger equation provides.' }
    ],
    keyIdeas: [
      'If the total probability could drift, the Born rule would fail. The Schrödinger equation guarantees $\\dv{}{t}\\int|\\Psi|^2\\,\\dd x = 0$.',
      'The proof: differentiate under the integral, use the equation and its conjugate, cancel the potential pieces, recognize a total $x$ derivative, and evaluate it at the ends.',
      'The potential pieces cancel only because $V$ is real; the ends contribute nothing because a normalizable $\\Psi$ dies away far out.',
      'The proof works at every instant, so it holds even when $V$ changes in time.',
      'Without the factor $i$, as in the heat equation, the same steps show that $\\int u^2\\,\\dd x$ can only decrease.'
    ],
    equations: [
      { label: 'Product rule for the density', tex: '\\pdv{}{t}|\\Psi|^2 = \\Psi^*\\,\\pdv{\\Psi}{t} + \\Psi\\,\\pdv{\\Psi^*}{t}' },
      { label: 'The conjugate equation', tex: '-i\\hbar\\,\\pdv{\\Psi^*}{t} = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi^*}{x^2} + V\\Psi^* \\quad (V \\text{ real})' },
      { label: 'A total derivative', tex: '\\pdv{}{t}|\\Psi|^2 = \\pdv{}{x}\\Big[\\frac{i\\hbar}{2m}\\Big(\\Psi^*\\pdv{\\Psi}{x} - \\Psi\\pdv{\\Psi^*}{x}\\Big)\\Big]' },
      { label: 'Conservation of probability', tex: '\\dv{}{t}\\int_{-\\infty}^{\\infty} |\\Psi|^2\\,\\dd x = 0' }
    ],
    terms: [
      { term: 'Conservation of probability', def: 'The fact that $\\int|\\Psi|^2\\,\\dd x$ does not change in time for any solution of the Schrödinger equation with a real potential.' },
      { term: 'Complex conjugate equation', def: 'The equation obtained by conjugating both sides of the Schrödinger equation: $-i\\hbar\\,\\partial_t\\Psi^* = \\hat H\\Psi^*$ for real $V$.' },
      { term: 'Total derivative', def: 'An expression of the form $\\partial F/\\partial x$; its integral depends only on the values of $F$ at the ends.' },
      { term: 'Boundary term', def: 'The end values $F(b) - F(a)$ left over when an $x$ derivative is integrated; here they vanish because $\\Psi \\to 0$ far away.' }
    ],
    further: [
      'Lesson 1.7 names the quantity in square brackets in step 5, with a minus sign, the probability current, and uses it to follow probability from place to place.'
    ]
  });
})();
