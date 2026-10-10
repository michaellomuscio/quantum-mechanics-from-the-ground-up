/* Part III · Unit 2 (stationary states), lessons 2.7 to 2.12, edition 2.
   2.7 superpositions in motion · 2.8 to 2.10 the harmonic oscillator · 2.11 coherent states · 2.12 the free particle.
   Canvas scenes draw in the 1280 × 720 stage, and every picture is a pure function of the scene state s. */
(function () {
  'use strict';
  const PI = Math.PI;

  // ---------------------------------------------------------------- the infinite well, a = 1 and ħ = m = 1
  // ψ_n = √2 sin(nπx), E_n = n²π²/2, so the revival time is 2π/E_1 = 4/π.
  const wpsi = (n, x) => Math.SQRT2 * Math.sin(n * PI * x);
  const wE = n => n * n * PI * PI / 2;
  function wellWalls(g, F, alpha) {
    const c = g.c, a = alpha === undefined ? 0.7 : alpha;
    g.rect(F.X(F.xr[0]), F.y, F.X(0) - F.X(F.xr[0]), F.h, { fill: c.potential, alpha: a });
    g.rect(F.X(1), F.y, F.X(F.xr[1]) - F.X(1), F.h, { fill: c.potential, alpha: a });
    g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
  }
  // colored square plus label, for the small legends at the top of canvas scenes
  function chip(g, key, x, y, color, md, a) {
    g.rect(x, y - 8, 16, 16, { fill: color, alpha: a });
    g.md(key, md, x + 26, y, { size: 22, color: g.c.fg2, anchor: 'w', alpha: a });
  }
  // Two-state mixture (equal weights) of well states m and n: frozen part, cross term, density, and center.
  // o: { avgAt, crossAt, densAt, centerAt, rate (scene seconds → well time), side(g, s, info) for the right panel }
  function slosh(m, n, title, o) {
    o = o || {};
    const k = o.rate || 0.1213; // the 1–2 slosh then takes 3.5 scene seconds
    const xmn = (m + n) % 2 ? -8 * m * n / (PI * PI * Math.pow(m * m - n * n, 2)) : 0;
    const w = wE(n) - wE(m);
    return {
      type: 'canvas', title: title,
      draw(g, s) {
        const c = g.c, t = s.T * k, cw = Math.cos(w * t);
        const F = g.frame(110, 200, 620, 380, [-0.08, 1.08], [-2.3, 4.3]);
        wellWalls(g, F);
        const avg = x => 0.5 * (wpsi(m, x) ** 2 + wpsi(n, x) ** 2), cross = x => wpsi(m, x) * wpsi(n, x) * cw;
        const aA = g.alpha(s, o.avgAt || 0, 0.6), aC = g.alpha(s, o.crossAt || 0, 0.6), aD = g.alpha(s, o.densAt || 0, 0.6);
        const aX = g.alpha(s, o.centerAt === undefined ? (o.densAt || 0) : o.centerAt, 0.6);
        g.fn(F, x => avg(x) + cross(x), { from: 0, to: 1, color: c.purple, width: 3, fill: true, fillAlpha: 0.28, alpha: aD });
        g.fn(F, avg, { from: 0, to: 1, color: c.sky, width: 2, alpha: 0.85 * aA });
        g.fn(F, cross, { from: 0, to: 1, color: c.gold, width: 2.5, alpha: aC });
        const ex = 0.5 + xmn * cw;
        g.vline(F, ex, { color: c.fg, width: 1.5, y0: -2.3, y1: 4.1, alpha: aX });
        g.text('⟨x⟩', F.X(ex) + 8, F.y + 12, { font: 'mono', size: 18, color: c.fg2, alpha: aX });
        g.text('0', F.X(0), F.Y(-2.3) + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
        g.text('a', F.X(1), F.Y(-2.3) + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
        chip(g, 'lgA', 120, 150, c.sky, 'frozen part', aA);
        chip(g, 'lgC', 320, 150, c.gold, 'cross term', aC);
        chip(g, 'lgD', 510, 150, c.purple, 'density $|\\Psi|^2$', aD);
        if (o.side) o.side(g, s, { t: t, w: w, cw: cw, ex: ex, xmn: xmn, k: k });
      }
    };
  }
  // A narrow packet in the well, expanded in 40 stationary states (the same packet as the carpet below).
  const PK = { x0: 0.3, s0: 0.07, k0: 16, terms: 40 };
  let PACKET = null;
  function packet() {
    if (PACKET) return PACKET;
    const NF = 2000, re = [], im = [];
    for (let n = 1; n <= PK.terms; n++) {
      let sr = 0, si = 0;
      for (let i = 0; i <= NF; i++) {
        const x = i / NF, wgt = (i === 0 || i === NF ? 0.5 : 1) / NF;
        const env = Math.exp(-((x - PK.x0) * (x - PK.x0)) / (4 * PK.s0 * PK.s0)), b = wpsi(n, x) * env * wgt;
        sr += b * Math.cos(PK.k0 * x); si += b * Math.sin(PK.k0 * x);
      }
      re.push(sr); im.push(si);
    }
    const nrm = Math.sqrt(re.reduce((a, v, i) => a + v * v + im[i] * im[i], 0));
    PACKET = { re: re.map(v => v / nrm), im: im.map(v => v / nrm) };
    return PACKET;
  }
  function packetAt(t, xs) {
    const Pk = packet(), re = new Float64Array(xs.length), im = new Float64Array(xs.length);
    for (let n = 1; n <= PK.terms; n++) {
      const ph = -wE(n) * t, cr = Math.cos(ph), ci = Math.sin(ph);
      const ar = Pk.re[n - 1] * cr - Pk.im[n - 1] * ci, ai = Pk.re[n - 1] * ci + Pk.im[n - 1] * cr;
      for (let i = 0; i < xs.length; i++) { const b = wpsi(n, xs[i]); re[i] += ar * b; im[i] += ai * b; }
    }
    return { re: re, im: im };
  }
  // Piecewise-linear keyframes [[sceneTime, value], ...] → value at time T
  function keyed(K, T) {
    if (T <= K[0][0]) return K[0][1];
    for (let i = 0; i + 1 < K.length; i++) if (T < K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * (T - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0]);
    return K[K.length - 1][1];
  }

  // ======================================================================= 2.7
  QM.lesson({
    id: 'q2l7',
    title: 'Superpositions in motion',
    hook: 'Mix two stationary states and the probability sloshes at a frequency set by their energy gap. Mix many, and the infinite well rebuilds any packet.',
    objectives: [
      'Compute $|\\Psi(x,t)|^2$ for a mixture of two well states and show that it oscillates at $\\omega = (E_2 - E_1)/\\hbar$.',
      'Find $\\langle x\\rangle(t)$ for a two-state mixture in the well, including the cross integral $x_{12} = -16a/9\\pi^2$.',
      'Explain why a mixture of $\\psi_1$ and $\\psi_3$ breathes while its center stays fixed.',
      'Explain why every state in the well revives at $T_{\\text{rev}} = 2\\pi\\hbar/E_1$ and is mirrored at half that time.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.7', title: 'Superpositions in motion', sub: 'Sloshing, breathing, and a wave packet that rebuilds itself' },
        say: ['A single stationary state never changes: its density is frozen.', 'Mix two or more, and the probability starts to move. This lesson follows that motion in the infinite square well, step by step.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two states: the density sloshes', 'How far the center swings', 'States one and three: breathing', 'Many states: a narrow packet', 'Collapse and revival'] },
        say: ['Here is the plan.', 'First, mix the two lowest states of the well and watch the density slosh.', 'Then compute how far its center swings.', 'Next, mix states one and three, which breathe instead.', 'Then build a narrow packet, which needs many states.', 'And finally, watch that packet fall apart and rebuild itself.'],
        hold: 1
      },
      {
        section: 'Two states',
        show: {
          type: 'eq', title: 'What we already know', size: 'sm',
          lines: [
            { tex: '\\Psi(x,t) = \\sum_n c_n\\,\\psi_n(x)\\,e^{-iE_nt/\\hbar}', note: 'Lesson 2.3', at: 1 },
            { tex: '\\psi_n(x) = \\sqrt{\\frac{2}{a}}\\,\\sin\\frac{n\\pi x}{a}, \\qquad 0 \\le x \\le a', note: 'Lesson 2.5', at: 2 },
            { tex: 'E_n = n^2E_1, \\qquad E_1 = \\frac{\\pi^2\\hbar^2}{2ma^2}', note: 'Lesson 2.4', at: 3 }
          ]
        },
        say: ['First, gather what we know.', 'Every solution is a sum of stationary states, each with a fixed coefficient, c sub n, and a turning clock, e to the minus i E sub n t over h bar.', 'In a well of width a, the states are sine waves: root two over a, times the sine of n pi x over a.', 'The energies are n squared times E sub one, which is pi squared h bar squared over two m a squared, where m is the mass.']
      },
      {
        show: {
          type: 'eq', title: 'Two states: the density, recalled', size: 'sm',
          lines: [
            { tex: '\\Psi = c_1\\psi_1\\,e^{-iE_1t/\\hbar} + c_2\\psi_2\\,e^{-iE_2t/\\hbar}', note: 'Lesson 2.3; $c_1$, $c_2$ real, and the $\\psi_n$ real too', at: 0 },
            { tex: '|\\Psi|^2 = \\Psi^*\\Psi', note: 'conjugating flips the sign of every $i$', at: 1 },
            { tex: '= c_1^2\\psi_1^2 + c_2^2\\psi_2^2 + c_1c_2\\,\\psi_1\\psi_2\\big(e^{i\\omega t} + e^{-i\\omega t}\\big)', note: '$\\omega = (E_2 - E_1)/\\hbar$', at: 2 },
            { tex: '= c_1^2\\psi_1^2 + c_2^2\\psi_2^2 + 2c_1c_2\\,\\psi_1\\psi_2\\cos\\omega t', note: '$e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$', at: 4, box: true }
          ]
        },
        say: ['Recall from lesson two point three how two states mix. Take the two lowest states of the well, with real coefficients.', 'The density is psi star times psi. Conjugating flips the sign of every i, so each clock in psi star turns backward.', 'Multiplying out gives four terms. In the two squared terms, each clock meets its own reverse, and they cancel.', 'In the two cross terms they do not. What survives is e to the i omega t, plus e to the minus i omega t, with omega the energy difference over h bar.', 'By Euler’s formula, that sum is two cosine omega t. So the density is a frozen part, plus a cross term that oscillates.'],
        hold: 1
      },
      {
        show: slosh(1, 2, 'Sloshing in the well', {
          avgAt: 0, crossAt: 1, densAt: 2,
          side(g, s, I) {
            const c = g.c, a3 = g.alpha(s, 3, 0.6), a4 = g.alpha(s, 4, 0.6);
            g.md('per', 'One full slosh: $\\;T = \\dfrac{2\\pi}{\\omega} = \\dfrac{2\\pi\\hbar}{E_2 - E_1}$', 980, 260, { size: 26, color: c.fg, alpha: a3 });
            g.md('gap', 'In the well, $E_2 - E_1 = 3E_1$.', 980, 330, { size: 24, color: c.fg2, alpha: a3 });
            g.md('bohr', '**Bohr frequency:** $\\;\\omega = \\dfrac{E_2 - E_1}{\\hbar}$', 980, 450, { size: 26, color: c.gold, alpha: a4 });
          }
        }),
        say: ['Here is an equal mixture. The pale blue curve is the frozen part, the average of the two squared states.', 'The gold curve is the cross term: positive on one side, negative on the other, and flipping sign as the cosine swings.', 'Their sum, the purple density, sloshes from side to side. The white line marks its center.', 'One full slosh takes two pi over omega, which is two pi h bar over the energy gap. In the well, the gap is three E sub one.', 'In words: two states make the density oscillate at their energy difference over h bar. This is called the Bohr frequency.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Where is the center?', size: 'sm',
          lines: [
            { tex: '\\langle x\\rangle = \\int_0^a x\\,|\\Psi|^2\\,\\dd x', at: 0 },
            { tex: '= c_1^2\\,x_{11} + c_2^2\\,x_{22} + 2c_1c_2\\,x_{12}\\cos\\omega t', note: '$x_{mn} \\equiv \\int_0^a \\psi_m\\,x\\,\\psi_n\\,\\dd x$', at: 1 },
            { tex: 'x_{11} = x_{22} = \\frac a2', note: 'each $\\psi_n^2$ is symmetric about the middle', at: 2 },
            { tex: '\\langle x\\rangle = \\frac a2 + 2c_1c_2\\,x_{12}\\cos\\omega t', note: 'since $c_1^2 + c_2^2 = 1$', at: 3, box: true }
          ]
        },
        say: ['Where is the center? It is the expectation value of x: multiply the density by x, and integrate across the well.', 'The density has three terms, so the integral splits into three integrals of psi sub m, times x, times psi sub n. Call each one x sub m n.', 'Each squared state is symmetric about the middle, so x one one and x two two both equal a over two.', 'Since c one squared plus c two squared is one, those terms add up to a over two. Everything that moves sits in the cross integral, x sub one two.']
      },
      {
        show: {
          type: 'eq', title: 'The cross integral', size: 'sm',
          lines: [
            { tex: 'x_{12} = \\frac{2}{a}\\int_0^a x\\,\\sin\\frac{\\pi x}{a}\\,\\sin\\frac{2\\pi x}{a}\\,\\dd x', at: 0 },
            { tex: '= \\frac{1}{a}\\int_0^a x\\Big(\\cos\\frac{\\pi x}{a} - \\cos\\frac{3\\pi x}{a}\\Big)\\dd x', note: '$\\sin A\\sin B = \\tfrac12[\\cos(A - B) - \\cos(A + B)]$', at: 1 },
            { tex: '\\int_0^a x\\cos kx\\,\\dd x = \\Big[\\frac{x\\sin kx}{k}\\Big]_0^a - \\frac1k\\int_0^a \\sin kx\\,\\dd x', note: 'by parts, with $k = n\\pi/a$', at: 2 },
            { tex: '= 0 + \\Big[\\frac{\\cos kx}{k^2}\\Big]_0^a = \\Big(\\frac{a}{n\\pi}\\Big)^2\\big[(-1)^n - 1\\big]', note: '$\\sin n\\pi = 0$ and $\\cos n\\pi = (-1)^n$', at: 3 },
            { tex: 'x_{12} = \\frac1a\\Big(-\\frac{2a^2}{\\pi^2} + \\frac{2a^2}{9\\pi^2}\\Big) = -\\frac{16a}{9\\pi^2} \\approx -0.180\\,a', note: 'for odd $n$ the bracket is $-2$', at: 4, box: true }
          ]
        },
        say: ['Now the cross integral. Write out both sines, with the factor two over a from the normalizations.', 'A product of two sines is half a difference of cosines: the cosine of the difference of the angles, minus the cosine of their sum.', 'Each piece is x times a cosine, with k equal to n pi over a. Integrate by parts: x times the sine over k, minus the integral of the sine over k.', 'The first part vanishes, because the sine is zero at both walls. The integral of the sine gives the cosine over k squared, so the result is a over n pi, squared, times minus one to the n, minus one.', 'For n equal to one and to three, that bracket is minus two. So x sub one two is minus sixteen a over nine pi squared, about minus point one eight times the width.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The center swings',
          draw(g, s) {
            const c = g.c, k = 0.1213, w = wE(2) - wE(1), A = 16 / (9 * PI * PI);
            g.tex('res', '\\langle x\\rangle(t) = \\dfrac a2 - \\dfrac{16a}{9\\pi^2}\\cos\\omega t', 640, 140, { size: 30, alpha: g.alpha(s, 0) });
            // the well, small, with the density and its center
            const a1 = g.alpha(s, 1, 0.6);
            const W = g.frame(96, 250, 380, 250, [-0.08, 1.08], [-0.2, 4.3]);
            g.ctx.globalAlpha = a1;
            wellWalls(g, W);
            const cw = Math.cos(w * s.T * k), ex = 0.5 - A * cw;
            g.fn(W, x => 0.5 * (wpsi(1, x) ** 2 + wpsi(2, x) ** 2) + wpsi(1, x) * wpsi(2, x) * cw, { from: 0, to: 1, color: c.purple, width: 2.5, fill: true, fillAlpha: 0.28 });
            g.vline(W, ex, { color: c.fg, width: 1.5, y0: -0.2, y1: 4.2 });
            g.dot(W.X(ex), W.Y(-0.2), { r: 7, color: c.fg });
            g.ctx.globalAlpha = 1;
            g.text('0', W.X(0), W.Y(-0.2) + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a1 });
            g.text('a', W.X(1), W.Y(-0.2) + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a1 });
            // the trace: ⟨x⟩/a over the last 8 scene seconds, time running to the right
            const G = g.frame(620, 230, 520, 300, [0, 8], [0, 1]);
            g.ctx.globalAlpha = a1;
            g.grid(G, { yticks: [0, 0.32, 0.5, 0.68, 1], xticks: false, fmtY: v => (v === 0 ? '0' : v === 1 ? 'a' : v.toFixed(2) + ' a') });
            const span = Math.min(8, s.T), pts = [];
            for (let i = 0; i <= 240; i++) { const tt = s.T - span + span * i / 240; pts.push([G.X(span * i / 240), G.Y(0.5 - A * Math.cos(w * tt * k))]); }
            g.poly(pts, { color: c.purple, width: 3 });
            g.dot(G.X(span), G.Y(ex), { r: 7, color: c.fg });
            g.ctx.globalAlpha = 1;
            g.text('time →', G.x + G.w, G.y + G.h + 26, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a1 });
            g.text('center ⟨x⟩', G.x, G.y - 22, { font: 'heading', size: 19, color: c.fg2, alpha: a1 });
            g.md('mom', 'Average momentum: $\\;\\langle p\\rangle = m\\,\\dv{\\langle x\\rangle}{t} = \\dfrac{16am\\omega}{9\\pi^2}\\sin\\omega t = \\dfrac{8\\hbar}{3a}\\sin\\omega t$', 640, 592, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('mom2', 'using $\\;\\omega = 3E_1/\\hbar = 3\\pi^2\\hbar/2ma^2$', 640, 652, { size: 21, color: c.fg3, alpha: g.alpha(s, 2) });
          }
        },
        say: ['For an equal mixture, two c one c two is exactly one. So the center is a over two, minus sixteen a over nine pi squared, times cosine omega t.', 'It starts left of the middle, near point three two of the width, swings out to point six eight, and returns once every period.', 'In words: the average position oscillates at the Bohr frequency, with an amplitude of eighteen percent of the width. The average momentum swings a quarter period out of step.'],
        hold: 1.2,
        ask: { q: 'Now mix $\\psi_1$ and $\\psi_3$ equally instead. What does $\\langle x\\rangle$ do?', choices: ['It oscillates at $(E_3 - E_1)/\\hbar$, with a larger swing.', 'It stays at $a/2$, although the density changes.', 'It stays at $a/2$, and the density is frozen.', 'It drifts toward one wall.'], answer: 1, explain: 'The cross integral $x_{13}$ contains $\\sin\\frac{\\pi x}{a}\\sin\\frac{3\\pi x}{a} = \\tfrac12\\big[\\cos\\frac{2\\pi x}{a} - \\cos\\frac{4\\pi x}{a}\\big]$. Both cosines have even $n$, where the bracket $(-1)^n - 1$ is zero, so $x_{13} = 0$ and the center stays at $a/2$. The density still changes through its cross term, but symmetrically about the middle.' }
      },
      {
        section: 'Breathing',
        show: slosh(1, 3, 'States one and three: breathing', {
          avgAt: 0, crossAt: 0, densAt: 0,
          side(g, s, I) {
            const c = g.c, a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            g.md('sym', 'Both states, and their cross term, are symmetric about the middle.', 980, 280, { size: 24, color: c.fg2, width: 380, alpha: a1 });
            g.md('cen', 'Center fixed at $\\;a/2$', 980, 370, { size: 26, color: c.fg, alpha: a1 });
            g.md('gap3', 'Breathing rate: $\\;\\dfrac{E_3 - E_1}{\\hbar} = \\dfrac{8E_1}{\\hbar}$', 980, 470, { size: 26, color: c.gold, alpha: a2 });
          }
        }),
        say: ['Here is that mixture. The density breathes: it gathers in the middle, spreads toward both walls, and gathers again.', 'Both states are symmetric about the middle, and so is their cross term. A symmetric density keeps its center in the middle.', 'The breathing runs at the gap E three minus E one, which is eight E sub one. In words: a state can change shape while its average position stays still.']
      },
      {
        section: 'Many states',
        show: {
          type: 'canvas', title: 'A narrow packet needs many states',
          setup() { packet(); },
          draw(g, s) {
            const c = g.c, Pk = packet();
            const F = g.frame(100, 200, 560, 330, [-0.08, 1.08], [-0.2, 6.6]);
            wellWalls(g, F);
            const xs = []; for (let i = 0; i <= 500; i++) xs.push(i / 500);
            const z = packetAt(0, xs);
            g.ctx.globalAlpha = g.alpha(s, 0, 0.6);
            g.phaseArea(F, xs, z.re, z.im, { scale: 1, alpha: 0.9, outlineColor: '#F8F8F8' });
            g.ctx.globalAlpha = 1;
            g.arrow(F.X(PK.x0) - 30, F.Y(5.9), F.X(PK.x0) + 60, F.Y(5.9), { color: c.gold, width: 2.5, head: 11, alpha: g.alpha(s, 0) });
            g.text('moving right', F.X(PK.x0) + 72, F.Y(5.9) + 1, { size: 20, color: c.gold, alpha: g.alpha(s, 0) });
            const B = g.frame(760, 220, 430, 300, [0.3, 14.7], [0, 0.3]);
            const a = g.alpha(s, 1, 0.6);
            g.ctx.globalAlpha = a;
            g.grid(B, { yticks: [0, 0.1, 0.2, 0.3], xticks: [1, 4, 7, 10, 13], fmtY: v => v.toFixed(1) });
            const nOn = s.cue >= 1 ? Math.min(14, Math.floor((s.T - s.cues[1]) * 4)) : 0;
            for (let n = 1; n <= 14; n++) {
              const p = Pk.re[n - 1] ** 2 + Pk.im[n - 1] ** 2;
              g.rect(B.X(n - 0.36), B.Y(p), B.X(0.72) - B.X(0), B.Y(0) - B.Y(p), { fill: n <= nOn ? c.purple : c.fg3, alpha: n <= nOn ? 1 : 0.25 });
            }
            g.ctx.globalAlpha = 1;
            g.tex('bl', 'P(E_n) = |c_n|^2', B.x, B.y - 32, { size: 26, color: c.fg2, anchor: 'w', alpha: a });
            g.text('n', B.x + B.w, B.y + B.h + 44, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a });
            g.md('cap', 'Each term turns at its own rate, $\\;E_n/\\hbar = n^2E_1/\\hbar$.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Now the other extreme: a narrow wave packet, squeezed into one part of the well and moving right.', 'By Fourier’s trick from lesson two point six, it is a sum of many stationary states. Each bar shows the probability of one energy.', 'Every term has its own clock, turning at a rate proportional to n squared. What happens when they all run at once?']
      },
      {
        section: 'Collapse and revival',
        show: {
          type: 'sim', title: 'Collapse and revival', sim: 'q2bCarpet', rect: { x: 200, y: 112, w: 880, h: 556 },
          config: {
            x0: 0.3, sigma: 0.07, k0: 16, showReturn: false,
            // time keyframes tied to the narration: bounce, collapse, hold at a quarter and a half, then the full revival
            drive(T, s) { const C = s.cues, c1 = C[1] || 8, c2 = C[2] || 14, c3 = C[3] || 22; return keyed([[0.4, 0], [c1, 0.1], [c2, 0.2], [c2 + 1.2, 0.25], [c2 + 3.6, 0.25], [c3 - 2.6, 0.5], [c3 - 0.2, 0.5], [c3 + 4, 1]], T); }
          }
        },
        say: ['At first the packet runs to the wall and bounces back, like a classical particle. Below it, each row of the picture is the density at one moment, with time running down.', 'But the clocks drift out of step. The packet spreads, and the well fills with ripples. This is the collapse.', 'At a quarter of a special time, two copies appear. At half the special time, a single packet returns: the mirror image of the one we started with.', 'And at the full special time, called the revival time, the packet is back exactly as it began.']
      },
      {
        show: {
          type: 'eq', title: 'Why the packet rebuilds itself', size: 'sm',
          lines: [
            { tex: 'e^{-iE_nt/\\hbar} = e^{-in^2E_1t/\\hbar}', note: 'every clock turns at $n^2$ times the slowest rate', at: 0 },
            { tex: 'T_{\\text{rev}} = \\frac{2\\pi\\hbar}{E_1} = \\frac{4ma^2}{\\pi\\hbar}', note: 'the slowest clock turns exactly once', at: 1 },
            { tex: 'e^{-iE_nT_{\\text{rev}}/\\hbar} = e^{-2\\pi i\\,n^2} = 1 \\quad \\text{for every } n', at: 2 },
            { tex: '\\Psi(x, T_{\\text{rev}}) = \\sum_n c_n\\,\\psi_n(x) = \\Psi(x, 0)', at: 3, box: true }
          ]
        },
        say: ['Why does it come back? Every energy is a whole number squared times E sub one, so every clock turns at n squared times the slowest rate.', 'Wait until the slowest clock has turned exactly once. That takes two pi h bar over E sub one, which works out to four m a squared over pi h bar.', 'By then, clock n has turned n squared times, a whole number of turns, so every clock reads one at the same instant.', 'Every term is back where it started, and so is the sum: the wave function at the revival time equals the wave function at time zero.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Half way: a mirror image', size: 'sm',
          lines: [
            { tex: 'e^{-iE_nT_{\\text{rev}}/2\\hbar} = e^{-i\\pi n^2} = (-1)^n', note: '$n^2$ is odd exactly when $n$ is odd', at: 1 },
            { tex: '\\psi_n(a - x) = (-1)^{n+1}\\,\\psi_n(x)', note: 'odd $n$ symmetric about the middle, even $n$ antisymmetric', at: 2 },
            { tex: '\\Psi\\big(x, \\tfrac12T_{\\text{rev}}\\big) = \\sum_n c_n(-1)^n\\psi_n(x) = -\\Psi(a - x, 0)', at: 3, box: true }
          ]
        },
        say: ['Half way to the revival, the packet is mirrored. Here is why.', 'At half the revival time, clock n has turned through pi n squared: that gives plus one for even n, and minus one for odd n.', 'Recall from lesson two point five that reflecting about the middle, x to a minus x, leaves the odd n states alone and flips the sign of the even n states.', 'The two sign patterns combine: the state is minus the starting state, reflected about the middle. A minus sign is only a phase, so the density is an exact mirror image.'],
        hold: 1,
        ask: { q: 'A narrow packet starts at $x = 0.2\\,a$, moving right. Where is it at $t = \\tfrac12T_{\\text{rev}}$, and which way does it move?', choices: ['At $0.2\\,a$, moving right', 'At $0.8\\,a$, moving right', 'At $0.8\\,a$, moving left', 'Spread evenly over the well'], answer: 2, explain: '$\\Psi(x, \\tfrac12T_{\\text{rev}}) = -\\Psi(a - x, 0)$. Reflecting $x \\to a - x$ moves the packet from $0.2\\,a$ to $0.8\\,a$. It also turns the factor $e^{ik_0x}$ that made the packet move right into $e^{ik_0(a - x)}$, a constant times $e^{-ik_0x}$, so the mirror image moves left.' }
      },
      {
        show: {
          type: 'table', title: 'An electron in a well', size: 30,
          head: ['Well width', '$E_1$', 'Slosh period, states 1 and 2', 'Revival time'],
          rows: [['0.50 nm', '1.50 eV', '0.92 fs', '2.8 fs'], ['1.00 nm', '0.376 eV', '3.67 fs', '11.0 fs'], ['2.00 nm', '0.094 eV', '14.7 fs', '44.0 fs']],
          at: [1, 1, 2]
        },
        say: ['How fast is this for an electron?', 'In a well one nanometer wide, the two-state slosh takes under four femtoseconds, and the revival takes eleven.', 'Double the width, and every time grows by four. Real wells only approximate energies proportional to n squared, so their revivals are partial.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Two stationary states make the density oscillate at the Bohr frequency $\\omega = (E_2 - E_1)/\\hbar$. All the motion is in the cross term.',
            'In the well, an equal mix of $\\psi_1$ and $\\psi_2$ swings its center by $16a/9\\pi^2 \\approx 0.18\\,a$. A mix of $\\psi_1$ and $\\psi_3$ only breathes.',
            'A narrow packet needs many states. It collapses, then revives exactly at $T_{\\text{rev}} = 2\\pi\\hbar/E_1$, and it is mirrored at half that time.'
          ]
        },
        say: ['To recap.', 'Two stationary states make the density oscillate at their energy gap over h bar, and all the motion lives in the cross term.', 'In the well, an equal mix of the two lowest states swings its center by eighteen percent of the width, while states one and three only breathe.', 'A narrow packet collapses, then revives exactly at the revival time, because every energy is n squared times E one. Next: the harmonic oscillator.']
      }
    ],
    explore: [
      {
        sim: 'superposition', title: 'Sloshing and breathing in the well',
        config: { system: 'well', coeffs: [[1, 0], [1, 0]], nmax: 4 },
        intro: 'The well has width 1 and $\\hbar = m = 1$, so $E_n = n^2\\pi^2/2$ and the revival time is $T_{\\text{rev}} = 4/\\pi \\approx 1.273$. The sliders set the size and phase of each coefficient (the sim normalizes them for you). The readouts show the time, $\\langle x\\rangle$, $\\langle H\\rangle$, $\\sigma_H$, and the period of the motion.',
        tasks: [
          'With $|c_1| = |c_2|$ and both phases zero, predict the extremes of $\\langle x\\rangle$ from $\\tfrac12 \\pm \\tfrac{16}{9\\pi^2}$. Pause near a turning point and compare.',
          'Predict $\\langle H\\rangle$ and $\\sigma_H$ before you read them. Then change the phase of $c_2$. Which readouts change, and which stay the same?',
          'Set $|c_1| = |c_3| = 1$ and $|c_2| = 0$. Predict what $\\langle x\\rangle$ will do and what period the readout will show, then play.',
          'Set $|c_2| = |c_3| = 1$ and $|c_1| = 0$. Predict the period from $E_3 - E_2$, and predict whether the center moves. Then check.'
        ]
      },
      {
        sim: 'q2bCarpet', title: 'Collapse and revival',
        config: { x0: 0.3, sigma: 0.06, k0: 20 },
        intro: 'A Gaussian packet in a well of width 1, with $\\hbar = m = 1$. The carpet below the packet shows the density at every moment from $0$ to $T_{\\text{rev}}$, time running down. The gold curve on the right is the return probability $|\\langle\\Psi(0)|\\Psi(t)\\rangle|^2$: how much of the starting state is present at time $t$.',
        tasks: [
          'Press **Play** and watch the return probability. Predict the time at which it first climbs back to 1, then check it on the time readout.',
          'Drag the time slider to $\\tfrac12$. Where is the packet, and which way is it moving? Nudge the slider forward a little and watch $\\langle x\\rangle$ to find out.',
          'Set the time to $\\tfrac14$. How many copies of the packet do you see, and what is the return probability? Explain the value using the two copies found in problem 8.',
          'Set $x_0 = 0.5$ and $k_0 = 0$, so the packet sits still in the middle. It is symmetric about the middle, so only odd $n$ appear. Find the first time the return probability reaches 1 again, and compare with problem 7.',
          'Widen the packet to $\\sigma = 0.12$. Predict how the number of states used changes, then look at how the carpet changes.'
        ]
      }
    ],
    examples: [
      {
        title: 'Designing a slosh',
        prompt: 'You want a particle in an infinite well of width $a$ whose center starts exactly in the middle, moves to the right first, and swings half as far as in the equal mixture of the lecture. Find a state $\\Psi(x,0) = c_1\\psi_1 + c_2\\psi_2$ that does it, with more weight on $\\psi_1$.',
        steps: [
          '**Allow a phase.** Write $c_1 = r_1$ and $c_2 = r_2e^{i\\phi}$, with $r_1, r_2 \\ge 0$ and $r_1^2 + r_2^2 = 1$. A phase shared by both coefficients never shows up in $|\\Psi|^2$, so only the relative phase $\\phi$ can matter.',
          '**The cross terms.** With the clocks attached, the cross terms of $\\Psi^*\\Psi$ are $r_1r_2\\,\\psi_1\\psi_2\\big(e^{i\\phi}e^{-i\\omega t} + e^{-i\\phi}e^{i\\omega t}\\big)$, with $\\omega = (E_2 - E_1)/\\hbar$. With $\\theta = \\omega t - \\phi$ they are $r_1r_2\\,\\psi_1\\psi_2(e^{-i\\theta} + e^{i\\theta}) = 2r_1r_2\\,\\psi_1\\psi_2\\cos(\\omega t - \\phi)$.',
          '**The center.** Exactly as in the lecture, $\\langle x\\rangle = \\dfrac a2 + 2r_1r_2\\,x_{12}\\cos(\\omega t - \\phi) = \\dfrac a2 - 2r_1r_2\\,\\dfrac{16a}{9\\pi^2}\\cos(\\omega t - \\phi)$. The sizes set how far the center swings; the phase sets when.',
          '**Half the swing.** The equal mixture has $2r_1r_2 = 2\\cdot\\tfrac{1}{\\sqrt2}\\cdot\\tfrac{1}{\\sqrt2} = 1$, so we need $2r_1r_2 = \\tfrac12$.',
          '**Solve for the sizes.** Add $2r_1r_2 = \\tfrac12$ to $r_1^2 + r_2^2 = 1$, then subtract it: $(r_1 + r_2)^2 = \\tfrac32$ and $(r_1 - r_2)^2 = \\tfrac12$. With $r_1 > r_2$, $r_1 + r_2 = 1.225$ and $r_1 - r_2 = 0.707$, so $r_1 = 0.966$ and $r_2 = 0.259$.',
          '**Start in the middle.** Now $2r_1r_2\\cdot\\dfrac{16a}{9\\pi^2} = \\dfrac{8a}{9\\pi^2}$, so at $t = 0$, $\\langle x\\rangle = \\dfrac a2 - \\dfrac{8a}{9\\pi^2}\\cos\\phi$. This equals $a/2$ only if $\\cos\\phi = 0$: $\\phi = \\pi/2$ or $\\phi = -\\pi/2$.',
          '**Move right first.** $\\dv{\\langle x\\rangle}{t} = \\dfrac{8a\\omega}{9\\pi^2}\\sin(\\omega t - \\phi)$, which at $t = 0$ is $-\\dfrac{8a\\omega}{9\\pi^2}\\sin\\phi$. That is positive only if $\\sin\\phi = -1$, so $\\phi = -\\pi/2$ and $c_2 = 0.259\\,e^{-i\\pi/2} = -0.259\\,i$.',
          '**The state, checked.** $\\Psi(x,0) = 0.966\\,\\psi_1 - 0.259\\,i\\,\\psi_2$, with $0.966^2 + 0.259^2 = 1.000$. Then $\\langle x\\rangle = \\dfrac a2 - \\dfrac{8a}{9\\pi^2}\\cos\\big(\\omega t + \\tfrac\\pi2\\big) = \\dfrac a2 + \\dfrac{8a}{9\\pi^2}\\sin\\omega t \\approx \\dfrac a2 + 0.090\\,a\\sin\\omega t$: it starts in the middle, moves right, and swings $0.090\\,a$ each way, half of $0.180\\,a$.'
        ],
        takeaway: 'The sizes of the coefficients set how far a mixture swings, through $2|c_1||c_2|$, and the relative phase sets when the swing starts. A phase shared by every coefficient changes nothing, but a relative phase shifts every cross term in time.'
      },
      {
        title: 'Three states, two notes',
        prompt: 'An electron in an infinite well of width $a = 1.00$ nm starts in $\\Psi(x,0) = \\tfrac{1}{\\sqrt3}(\\psi_1 + \\psi_2 + \\psi_3)$. At which frequencies does its center move, and when does that motion first repeat? Use $E_1 = 0.376$ eV for this well and $h = 4.136\\times10^{-15}$ eV·s.',
        steps: [
          '**Expand the center.** With $c_n = 1/\\sqrt3$, the density has three squared terms and three cross terms, each cross term doubled as in the lecture: $\\langle x\\rangle = \\tfrac13(x_{11} + x_{22} + x_{33}) + \\tfrac23\\big(x_{12}\\cos\\omega_{21}t + x_{13}\\cos\\omega_{31}t + x_{23}\\cos\\omega_{32}t\\big)$, where $\\omega_{mn} = (E_m - E_n)/\\hbar$.',
          '**The squared terms.** Every $x_{nn} = a/2$, so the first bracket gives $\\tfrac13 \\cdot 3 \\cdot \\tfrac a2 = \\tfrac a2$.',
          '**The pair 1 and 3.** $\\sin\\frac{\\pi x}{a}\\sin\\frac{3\\pi x}{a} = \\tfrac12\\big[\\cos\\frac{2\\pi x}{a} - \\cos\\frac{4\\pi x}{a}\\big]$. Both cosines have even $n$, where the by-parts bracket $(-1)^n - 1$ vanishes, so $x_{13} = 0$.',
          '**The pair 2 and 3.** $\\sin\\frac{2\\pi x}{a}\\sin\\frac{3\\pi x}{a} = \\tfrac12\\big[\\cos\\frac{\\pi x}{a} - \\cos\\frac{5\\pi x}{a}\\big]$, so $x_{23} = \\dfrac1a\\Big(-\\dfrac{2a^2}{\\pi^2} + \\dfrac{2a^2}{25\\pi^2}\\Big) = -\\dfrac{48a}{25\\pi^2} \\approx -0.195\\,a$.',
          '**Assemble.** With $x_{12} \\approx -0.180\\,a$ from the lecture, $\\langle x\\rangle = \\dfrac a2 - a\\big(0.120\\cos\\omega_{21}t + 0.130\\cos\\omega_{32}t\\big)$.',
          '**Two notes.** $\\hbar\\omega_{21} = 3E_1 = 1.13$ eV and $\\hbar\\omega_{32} = 5E_1 = 1.88$ eV, with periods $h/3E_1 = 3.67$ fs and $h/5E_1 = 2.20$ fs. The pair 1 and 3, at $8E_1$, reshapes the density but never moves the center.',
          '**First repeat.** Both cosines return together when $3E_1t/\\hbar$ and $5E_1t/\\hbar$ are both whole multiples of $2\\pi$. Since 3 and 5 share no factor, that first happens at $t = 2\\pi\\hbar/E_1 = h/E_1 = 11.0$ fs: three slow periods and five fast ones. It is the revival time of this well.',
          '**Check.** At $t = 0$ the center is at $\\tfrac a2 - (0.120 + 0.130)\\,a = 0.25\\,a$: the three states add up mostly in the left half. At $\\tfrac12T_{\\text{rev}}$ both cosines equal $-1$ and the center is at $0.75\\,a$, the mirror point, as the lecture predicts.'
        ],
        takeaway: 'Each pair of levels contributes its own Bohr frequency, but only pairs with a nonzero cross integral move the center. The motion repeats when every frequency present comes back into step at once.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Slosh period',
        prompt: 'An electron in an infinite well of width $0.80$ nm is in a mixture of $\\psi_1$ and $\\psi_2$. Find the period of the slosh, in femtoseconds. Use $\\hbar c = 197.3$ eV·nm, $mc^2 = 0.511$ MeV, and $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 2.347, tol: 0.01, units: 'fs',
        hints: ['First find $E_1 = \\pi^2(\\hbar c)^2/(2mc^2a^2)$ in electron volts.', 'The density oscillates at $(E_2 - E_1)/\\hbar = 3E_1/\\hbar$, so the period is $2\\pi\\hbar/3E_1 = h/3E_1$.'],
        solution: '$E_1 = \\dfrac{\\pi^2(197.3)^2}{2(0.511\\times10^6)(0.80)^2}$ eV $= 0.587$ eV, so $E_2 - E_1 = 3E_1 = 1.762$ eV. The period is $T = h/(E_2 - E_1) = 4.136\\times10^{-15}/1.762$ s $= 2.35\\times10^{-15}$ s $= 2.35$ fs. A narrower well has larger gaps, so it sloshes faster.'
      },
      {
        id: 'p2', level: 1, type: 'multi', tag: 'What moves',
        prompt: 'A particle in the infinite well is in the state $\\tfrac{1}{\\sqrt2}\\big(\\psi_1e^{-iE_1t/\\hbar} + \\psi_2e^{-iE_2t/\\hbar}\\big)$. Which of these change in time? Select all that apply.',
        choices: ['$\\langle x\\rangle$', '$\\langle H\\rangle$', 'The probability of finding the particle in the left half', 'The probability that an energy measurement gives $E_1$', '$\\langle p\\rangle$'],
        answer: [0, 2, 4],
        hints: ['Anything built from the density can move through the cross term. Anything built only from the sizes $|c_n|^2$ cannot.'],
        solution: '$\\langle x\\rangle$, $\\langle p\\rangle$, and the probability of the left half all contain the cross term $\\cos\\big((E_2 - E_1)t/\\hbar\\big)$, so they oscillate. $\\langle H\\rangle = \\sum|c_n|^2E_n$ and $P(E_1) = |c_1|^2$ depend only on the sizes of the coefficients, which never change.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Breathing versus sloshing',
        prompt: 'In the same well, compare the breathing of an equal mixture of $\\psi_1$ and $\\psi_3$ with the slosh of an equal mixture of $\\psi_1$ and $\\psi_2$. What is the ratio of the breathing period to the slosh period?',
        answer: 0.375, tol: 0.005,
        hints: ['Each period is $2\\pi\\hbar$ divided by the energy gap of its pair.', '$E_3 - E_1 = 8E_1$ and $E_2 - E_1 = 3E_1$.'],
        solution: 'With $T = 2\\pi\\hbar/\\Delta E$, the ratio is $\\dfrac{T_{13}}{T_{12}} = \\dfrac{E_2 - E_1}{E_3 - E_1} = \\dfrac{3E_1}{8E_1} = \\dfrac38 = 0.375$. The breathing is faster, because states one and three are further apart in energy.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'Heavier, slower',
        prompt: 'An electron and a proton are each placed in an infinite well of the same width. The proton is 1836 times heavier. How do their revival times compare?',
        choices: ['They are equal.', 'The proton’s is about 43 times longer.', 'The proton’s is about 1836 times longer.', 'The proton’s is about 1836 times shorter.'],
        answer: 2,
        why: ['The revival time depends on the mass through $E_1$.', '$\\sqrt{1836} \\approx 43$, but the revival time is proportional to $m$, not to $\\sqrt m$.', '$T_{\\text{rev}} = 4ma^2/\\pi\\hbar$ is proportional to the mass.', 'A heavier particle has smaller energies and slower clocks.'],
        hints: ['Write $T_{\\text{rev}} = 2\\pi\\hbar/E_1$ and look at how $E_1$ depends on $m$.'],
        solution: '$E_1 = \\pi^2\\hbar^2/2ma^2$ falls as $1/m$, so $T_{\\text{rev}} = 2\\pi\\hbar/E_1 = 4ma^2/\\pi\\hbar$ grows in proportion to $m$. The proton’s revival takes 1836 times longer.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A smaller swing',
        prompt: 'A particle in a well of width $a$ starts in $\\Psi(x,0) = 0.6\\,\\psi_1 + 0.8\\,\\psi_2$. Find the amplitude of the oscillation of $\\langle x\\rangle$, in units of $a$.',
        answer: 0.1729, tol: 0.01,
        hints: ['Check the normalization first: $0.6^2 + 0.8^2 = 1$.', 'The lecture found $\\langle x\\rangle = \\tfrac a2 + 2c_1c_2\\,x_{12}\\cos\\omega t$ with $x_{12} = -16a/9\\pi^2$.'],
        solution: 'Here $2c_1c_2 = 2(0.6)(0.8) = 0.96$, so the amplitude is $0.96 \\times \\dfrac{16a}{9\\pi^2} = 0.96 \\times 0.180\\,a = 0.173\\,a$. The equal mixture gives the largest possible swing, $0.180\\,a$, because $2c_1c_2 \\le c_1^2 + c_2^2 = 1$, with equality only when $c_1 = c_2$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A slow revival',
        prompt: 'A rubidium-87 atom, of mass $1.443\\times10^{-25}$ kg, is held in an optical box that acts like an infinite well of width $1.0\\ \\mu$m. Find its revival time in milliseconds. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        answer: 1.7415, tol: 0.01, units: 'ms',
        hints: ['$T_{\\text{rev}} = 4ma^2/\\pi\\hbar$.'],
        solution: '$T_{\\text{rev}} = \\dfrac{4(1.443\\times10^{-25})(1.0\\times10^{-6})^2}{\\pi(1.055\\times10^{-34})}$ s $= \\dfrac{5.77\\times10^{-37}}{3.31\\times10^{-34}}$ s $= 1.74\\times10^{-3}$ s $= 1.74$ ms. Compared with an electron in a 1 nm well (11 fs), the mass is $1.6\\times10^5$ times larger and the width squared $10^6$ times larger, so the time is about $1.6\\times10^{11}$ times longer.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Odd states only',
        prompt: 'A particle in the infinite well is in $\\tfrac{1}{\\sqrt3}(\\psi_1 + \\psi_3 + \\psi_5)$. After what time does its density first return to its starting shape? Give the answer as a fraction of $T_{\\text{rev}}$.',
        answer: 0.125, tol: 0.005,
        hints: ['The density has a cross term for each pair, oscillating at $(E_m - E_n)/\\hbar$. Find the three gaps in units of $E_1$.', 'The gaps are $8E_1$, $16E_1$, and $24E_1$. When does the slowest cross term complete a full cycle?'],
        solution: 'The gaps are $(9 - 1)E_1 = 8E_1$, $(25 - 9)E_1 = 16E_1$, and $(25 - 1)E_1 = 24E_1$. A cross term $\\cos\\big((E_m - E_n)t/\\hbar\\big)$ returns to its start when $(E_m - E_n)t/\\hbar$ is a whole multiple of $2\\pi$. All three gaps are multiples of $8E_1$, so all three return together, for the first time, when $8E_1t/\\hbar = 2\\pi$, that is, at $t = 2\\pi\\hbar/8E_1 = T_{\\text{rev}}/8 = 0.125\\,T_{\\text{rev}}$. More generally, every odd square is one more than a multiple of 8 (1, 9, 25, 49, and so on), so at $T_{\\text{rev}}/8$ every odd-$n$ clock shows the same phase, $e^{-i\\pi/4}$. That common phase is invisible, so any state built only from odd $n$ repeats its density at least this often.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Two copies',
        prompt: 'Show that at a quarter of the revival time, the state in the infinite well is $\\Psi(x, \\tfrac14T_{\\text{rev}}) = \\tfrac{1-i}{2}\\,\\Psi_0(x) - \\tfrac{1+i}{2}\\,\\Psi_0(a - x)$, where $\\Psi_0(x) = \\Psi(x,0)$. Explain why, for a narrow packet away from the middle, this means two copies, each found with probability one half.',
        hints: ['Find the phase $e^{-iE_nT_{\\text{rev}}/4\\hbar} = e^{-i\\pi n^2/2}$ separately for odd and for even $n$.', 'Split $\\Psi_0$ into its odd-$n$ part and its even-$n$ part, and write each in terms of $\\Psi_0(x)$ and $\\Psi_0(a - x)$ using $\\psi_n(a - x) = (-1)^{n+1}\\psi_n(x)$.'],
        solution: 'For odd $n$, $n^2$ is one more than a multiple of 4, so the phase is $e^{-i\\pi/2} = -i$. For even $n$, $n^2$ is a multiple of 4, so the phase is $1$. Write $\\Psi_0 = A + B$, with $A$ the sum of the odd-$n$ terms and $B$ the sum of the even-$n$ terms. Then $\\Psi(x, \\tfrac14T_{\\text{rev}}) = -iA(x) + B(x)$. Reflection leaves odd-$n$ states alone and flips even-$n$ states, so $\\Psi_0(a - x) = A(x) - B(x)$. Adding and subtracting, $A = \\tfrac12[\\Psi_0(x) + \\Psi_0(a - x)]$ and $B = \\tfrac12[\\Psi_0(x) - \\Psi_0(a - x)]$. Substituting, $-iA + B = \\tfrac{1-i}{2}\\Psi_0(x) - \\tfrac{1+i}{2}\\Psi_0(a - x)$. If the packet is narrow and away from the middle, $\\Psi_0(x)$ and $\\Psi_0(a - x)$ do not overlap, so the density is $\\tfrac12|\\Psi_0(x)|^2 + \\tfrac12|\\Psi_0(a - x)|^2$, since $\\big|\\tfrac{1 \\mp i}{2}\\big|^2 = \\tfrac12$. That is one copy where the packet started and one at its mirror point, each with probability one half, which is what the carpet shows.'
      }
    ],
    keyIdeas: [
      'In a mixture of two stationary states, everything that moves oscillates at the Bohr frequency $(E_2 - E_1)/\\hbar$. All the motion is carried by the cross term.',
      'The center moves only if the cross integral $x_{mn} = \\int\\psi_m\\,x\\,\\psi_n\\,\\dd x$ is nonzero. In the well, $x_{12} = -16a/9\\pi^2$, while $x_{13} = 0$ by symmetry.',
      'Motion never changes $\\langle H\\rangle$ or the probabilities $|c_n|^2$. The relative phase of the coefficients shifts the motion in time.',
      'Because $E_n = n^2E_1$, every clock in the well realigns at $T_{\\text{rev}} = 2\\pi\\hbar/E_1 = 4ma^2/\\pi\\hbar$, so any state revives exactly, with a mirror image at $T_{\\text{rev}}/2$.'
    ],
    equations: [
      { label: 'Two-state density', tex: '|\\Psi|^2 = c_1^2\\psi_1^2 + c_2^2\\psi_2^2 + 2c_1c_2\\,\\psi_1\\psi_2\\cos\\omega t' },
      { label: 'Bohr frequency', tex: '\\omega = \\frac{E_2 - E_1}{\\hbar}' },
      { label: 'Sloshing in the well', tex: '\\langle x\\rangle = \\frac a2 - \\frac{16a}{9\\pi^2}\\cos\\omega t' },
      { label: 'Revival time', tex: 'T_{\\text{rev}} = \\frac{2\\pi\\hbar}{E_1} = \\frac{4ma^2}{\\pi\\hbar}' }
    ],
    terms: [
      { term: 'Cross term', def: 'The part of $|\\Psi|^2$ that mixes two components, such as $2c_1c_2\\psi_1\\psi_2\\cos\\omega t$. It carries all the time dependence of a two-state mixture.' },
      { term: 'Bohr frequency', def: 'The angular frequency $(E_m - E_n)/\\hbar$ at which a mixture of two stationary states oscillates.' },
      { term: 'Cross integral', def: 'An integral $x_{mn} = \\int\\psi_m^*\\,x\\,\\psi_n\\,\\dd x$ connecting two states. It decides whether a mixture moves its center. It is also called a matrix element.' },
      { term: 'Quantum revival', def: 'The exact return of a wave function to its starting form, which happens when every clock $e^{-iE_nt/\\hbar}$ realigns at once.' },
      { term: 'Fractional revival', def: 'A time, such as $T_{\\text{rev}}/4$, at which the wave function becomes a sum of a few copies of the starting packet.' }
    ],
    further: [
      'The density-versus-time picture is called a quantum carpet. Its whole pattern repeats at the revival time, and its mirror symmetry at half that time is the result derived in the lecture.',
      'Lesson 3.9 returns to the sloshing state to show how quickly a state can change given its spread of energies.'
    ]
  });
  // ======================================================================= 2.8
  // A lopsided (Morse-shaped) well for the zoom picture: D(1 − e^(−αx))², with V''(0) = 2Dα².
  const MORSE = { D: 6, al: 0.7 };
  MORSE.V = x => MORSE.D * Math.pow(1 - Math.exp(-MORSE.al * x), 2);
  MORSE.k = 2 * MORSE.D * MORSE.al * MORSE.al;

  QM.lesson({
    id: 'q2l8',
    title: 'The harmonic oscillator: setting up',
    hook: 'Every smooth minimum looks like a parabola, and the commutator of x and p does the rest.',
    objectives: [
      'Expand a potential about a minimum and identify the spring constant $k = V\'\'(x_0)$ and the angular frequency $\\omega = \\sqrt{k/m}$.',
      'Write the quantum oscillator Hamiltonian $\\hat H = \\hat p^2/2m + \\tfrac12m\\omega^2x^2$, with $\\hat p = -i\\hbar\\,\\dd/\\dd x$.',
      'Compute the commutator $\\comm{x}{\\hat p} = i\\hbar$ by acting on a test function.',
      'Factor $\\hat p^2 + (m\\omega x)^2$ into two first-order operators and find the constant the commutator leaves over.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.8', title: 'The harmonic oscillator: setting up', sub: 'Why parabolas are everywhere, and the algebra that will solve them', size: 104 },
        say: ['The harmonic oscillator may be the most useful model in all of physics.', 'This lesson shows why it turns up everywhere, writes down its quantum Hamiltonian, and sets up the algebra that solves it in the next lesson.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why every smooth minimum is a parabola', 'The classical oscillator and its Hamiltonian', 'The quantum Hamiltonian', 'Operators that do not commute: $\\comm{x}{\\hat p} = i\\hbar$', 'Factoring a sum of two squares'] },
        say: ['Here is the plan.', 'First, why the bottom of almost any smooth potential is a parabola.', 'Then the classical oscillator, with its energy written as a Hamiltonian.', 'Then the quantum version, where momentum becomes an operator.', 'Then a key fact: position and momentum do not commute.', 'And finally, we use that fact to factor the Hamiltonian.'],
        hold: 1
      },
      {
        section: 'Why oscillators',
        show: {
          type: 'eq', title: 'Near a minimum: a Taylor expansion', size: 'sm',
          lines: [
            { tex: 'V(x) = V(x_0) + V\'(x_0)\\,(x - x_0) + \\tfrac12V\'\'(x_0)\\,(x - x_0)^2 + \\tfrac16V\'\'\'(x_0)\\,(x - x_0)^3 + \\cdots', at: 0 },
            { tex: 'V\'(x_0) = 0', note: 'at a minimum the slope is zero', at: 1 },
            { tex: 'V(x) \\approx V(x_0) + \\tfrac12k\\,(x - x_0)^2, \\qquad k \\equiv V\'\'(x_0)', note: 'near $x_0$, higher powers are much smaller', at: 2 },
            { tex: 'V(x) = \\tfrac12k\\,x^2', note: 'measure $x$ from $x_0$, and energy from $V(x_0)$', at: 3, box: true }
          ]
        },
        say: ['Take any smooth potential with a minimum at a point x zero, and expand it in a Taylor series about that point.', 'At a minimum the slope is zero, so the linear term drops out.', 'Close to the minimum, the cubic and higher terms carry extra powers of a small distance, so they are much smaller than the quadratic term. What remains is a parabola, with stiffness k equal to the second derivative.', 'Measure position from the minimum and energy from its bottom, and the potential is simply one half k x squared.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Every minimum looks like a parabola',
          draw(g, s) {
            const c = g.c, k = MORSE.k;
            const t1 = s.cue >= 1 ? s.T - s.cues[1] : 0;
            const w = 3.2 * Math.pow(0.01, g.U.easeInOut(t1 / 7));
            const F = g.frame(170, 190, 940, 400, [-w, w], [-0.06 * 0.5 * k * w * w, 1.0 * 0.5 * k * w * w]);
            g.grid(F, { yticks: false, xticks: false });
            g.fn(F, x => 0.5 * k * x * x, { color: c.gold, width: 3, alpha: g.alpha(s, 0, 0.6) });
            g.fn(F, MORSE.V, { color: c.purple, width: 3.5 });
            g.dot(F.X(0), F.Y(0), { r: 7, color: c.fg });
            chip(g, 'vl', 180, 150, c.purple, 'the lopsided well $V(x)$', 1);
            chip(g, 'pl', 520, 150, c.gold, 'the parabola $\\tfrac12V\'\'(x_0)\\,(x - x_0)^2$', g.alpha(s, 0, 0.6));
            g.text('window ± ' + w.toFixed(2), F.x + F.w, F.y + F.h + 34, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: g.alpha(s, 1) });
            g.md('kw', 'Small vibrations: $\\;k = V\'\'(x_0), \\quad \\omega = \\sqrt{k/m}$', 640, 645, { size: 26, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is a lopsided well, steep on one side and shallow on the other. The gold parabola matches its value, slope, and curvature at the bottom.', 'Now zoom in toward the minimum. As the window shrinks, the two curves become impossible to tell apart.', 'So gentle vibrations about any smooth minimum all obey the same law, set by the curvature at the bottom.']
      },
      {
        show: {
          type: 'cards', title: 'Oscillators everywhere', cols: 2, offset: 1,
          cards: [
            { k: 'MOLECULES', head: 'Bonds that stretch', body: 'The two atoms of a molecule vibrate as if joined by a spring.' },
            { k: 'SOLIDS', head: 'Atoms in a lattice', body: 'Each atom vibrates about a minimum made by its neighbors.' },
            { k: 'TRAPS', head: 'Ions and atoms held by fields', body: 'Electric and laser traps are parabolas near their centers.' },
            { k: 'LIGHT', head: 'Modes of a cavity', body: 'Each mode of the electromagnetic field obeys the oscillator equation.' }
          ]
        },
        say: ['That is why oscillators are everywhere.', 'The two atoms of a molecule vibrate as if joined by a spring.', 'Atoms in a crystal vibrate about the minima made by their neighbors.', 'Ions and atoms held in electric or laser traps sit near the bottom of a parabola.', 'Even each mode of light in a cavity obeys the oscillator equation.']
      },
      {
        show: {
          type: 'canvas', title: 'The classical oscillator',
          draw(g, s) {
            const c = g.c, A = 1.2, om = 2 * PI / 3; // one swing every 3 scene seconds
            const F = g.frame(96, 200, 520, 380, [-1.6, 1.6], [-0.06, 1.3]);
            const xs = [], Vs = [];
            for (let i = 0; i <= 300; i++) { const x = -1.6 + 3.2 * i / 300; xs.push(x); Vs.push(0.5 * x * x); }
            g.potential(F, xs, Vs, { alpha: 0.5 });
            const x = A * Math.cos(om * s.T), E = 0.5 * A * A, Vx = 0.5 * x * x;
            const aE = g.alpha(s, 2, 0.6);
            g.hline(F, E, { color: c.gold, width: 1.5, x0: -A, x1: A, alpha: aE });
            g.dot(F.X(x), F.Y(Vx), { r: 11, color: c.purple });
            const aF = g.alpha(s, 0, 0.6);
            if (Math.abs(x) > 0.05) g.arrow(F.X(x), F.Y(Vx) - 28, F.X(x) - 70 * x, F.Y(Vx) - 28, { color: c.coral, width: 3, head: 12, alpha: aF });
            // energy bar: potential (purple) below, kinetic (teal) above
            const bx = 660, bw = 34, yb = F.Y(0), hP = F.Y(0) - F.Y(Vx), hT = F.Y(0) - F.Y(E);
            g.rect(bx, yb - hP, bw, hP, { fill: c.purple, alpha: aE });
            g.rect(bx, yb - hT, bw, hT - hP, { fill: c.teal, alpha: aE });
            g.text('kinetic', bx + bw / 2, yb - hT - 34, { size: 18, color: c.teal, align: 'center', alpha: aE });
            g.text('potential', bx + bw / 2, yb + 22, { size: 18, color: c.purple, align: 'center', alpha: aE });
            g.tex('f1', 'F = -\\dv{V}{x} = -kx', 770, 250, { size: 30, anchor: 'w', alpha: aF });
            g.tex('f2', 'm\\,\\ddot x = -kx \\;\\Rightarrow\\; x(t) = A\\cos(\\omega t - \\varphi)', 770, 340, { size: 28, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('f3', '\\omega = \\sqrt{k/m}', 770, 400, { size: 28, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('f4', 'H = \\dfrac{p^2}{2m} + \\dfrac12kx^2 = \\dfrac{p^2}{2m} + \\dfrac12m\\omega^2x^2', 770, 500, { size: 28, anchor: 'w', color: c.gold, alpha: aE });
            g.text('energy E', F.X(A) + 14, F.Y(E), { size: 18, color: c.gold, alpha: aE });
          }
        },
        say: ['Recall the classical oscillator from lesson P point one. The force is minus the slope of the potential: minus k x, always pulling back toward the middle.', 'Newton’s law, mass times acceleration equals minus k x, is solved by cosines with angular frequency omega, the square root of k over m. The period is the same for every amplitude.', 'The energy, written in terms of position and momentum, is the Hamiltonian: p squared over two m, plus one half k x squared. With k equal to m omega squared, that is the standard form.']
      },
      {
        show: {
          type: 'eq', title: 'The quantum Hamiltonian', size: 'sm',
          lines: [
            { tex: '\\hat p = -i\\hbar\\dv{}{x}', note: 'Lesson 1.9', at: 0 },
            { tex: '\\hat H = \\frac{\\hat p^2}{2m} + \\frac12m\\omega^2x^2 = -\\frac{\\hbar^2}{2m}\\frac{\\dd^2}{\\dd x^2} + \\frac12m\\omega^2x^2', at: 1 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\psi\'\' + \\frac12m\\omega^2x^2\\,\\psi = E\\,\\psi', note: 'the stationary states, Lesson 2.1', at: 2, box: true }
          ]
        },
        say: ['To make the oscillator quantum, keep the same energy, but let momentum become the operator minus i h bar d by d x, as in lesson one point nine.', 'Then p squared is minus h bar squared times a second derivative, and the Hamiltonian is a kinetic term plus the parabola.', 'Its stationary states solve this equation, from lesson two point one: H psi equals E psi.', 'One could attack it with a power series, but there is a faster road, and it starts with an old algebra trick.']
      },
      {
        section: 'Order matters',
        show: {
          type: 'eq', title: 'Factoring a sum of two squares', size: 'sm',
          lines: [
            { tex: 'u^2 + v^2 = (u - iv)(u + iv)', note: 'for numbers', at: 1 },
            { tex: '(u - iv)(u + iv) = u^2 + iuv - ivu - i^2v^2', note: 'expand: four terms', at: 2 },
            { tex: '= u^2 + v^2 + i\\,(uv - vu)', note: '$-i^2 = +1$; group the middle terms', at: 3 },
            { tex: 'uv - vu = 0', note: 'true for numbers, so the middle terms cancel', at: 4, box: true }
          ]
        },
        say: ['Here is the trick. The Hamiltonian is a sum of two squares: one for momentum, one for position.', 'For ordinary numbers, a sum of two squares factors into a product of two conjugates: u minus i v, times u plus i v.', 'To check, expand the product into four terms: u squared, i u v, minus i v u, and minus i squared v squared.', 'Minus i squared is plus one, so the last term is v squared, and the middle terms combine into i times u v minus v u.', 'For numbers, u v equals v u, so the middle terms cancel. For operators, that last step can fail.']
      },
      {
        show: {
          type: 'canvas', title: 'For operators, the order matters',
          draw(g, s) {
            const c = g.c, f = x => Math.exp(-(x - 1) * (x - 1)), fp = x => -2 * (x - 1) * f(x);
            const F = g.frame(96, 200, 660, 380, [-1, 3.2], [-1.6, 1.7]);
            g.grid(F, { yticks: [0], xticks: [-1, 0, 1, 2, 3] });
            const a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6), a4 = g.alpha(s, 4, 0.6);
            g.fn(F, f, { color: c.purple, width: 3, alpha: a1 });
            g.fn(F, x => x * fp(x), { color: c.teal, width: 2.5, alpha: a2 });
            g.fn(F, x => f(x) + x * fp(x), { color: c.coral, width: 2.5, alpha: a3 });
            const up = s.cue >= 4 ? g.U.easeInOut((s.T - s.cues[4]) / 1.6) : 0;
            g.fn(F, x => (f(x) + x * fp(x)) - x * fp(x), { color: c.gold, width: 6, alpha: 0.8 * a4, upto: up });
            g.md('h0', 'A product $AB$ acting on $f$: apply $B$ first, then $A$.', 640, 140, { size: 24, color: c.fg2, alpha: g.alpha(s, 0) });
            g.md('h1', 'test function $\\;f(x)$', 820, 250, { size: 26, color: c.purple, anchor: 'w', alpha: a1 });
            g.md('h2', 'differentiate, then multiply: $\\;x\\,f\'$', 820, 330, { size: 26, color: c.teal, anchor: 'w', alpha: a2 });
            g.md('h3', 'multiply, then differentiate: $\\;(xf)\' = f + x\\,f\'$', 820, 410, { size: 26, color: c.coral, anchor: 'w', alpha: a3, width: 380 });
            g.md('h4', 'difference: $\\;(xf)\' - x\\,f\' = f$', 820, 510, { size: 26, color: c.gold, anchor: 'w', alpha: a4 });
          }
        },
        say: ['Recall from lesson M five point five how operators multiply: a product acting on a function applies the right-hand operator first.', 'Take a test function f, the purple bump.', 'Differentiate first, then multiply by x. The result is x times f prime, the teal curve.', 'Now multiply by x first, then differentiate. The product rule gives f plus x f prime, the coral curve.', 'Their difference, in gold, lands exactly on f. The two orders differ by the function itself, so these two operators do not commute.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The commutator of $x$ and $\\hat p$', size: 'sm',
          lines: [
            { tex: '\\comm{A}{B} \\equiv AB - BA', at: 0 },
            { tex: '\\comm{x}{\\hat p}\\,f = x\\Big(-i\\hbar\\dv{f}{x}\\Big) - \\Big(-i\\hbar\\dv{}{x}\\Big)\\big(xf\\big)', note: 'act on a test function $f$', at: 1 },
            { tex: '= -i\\hbar\\,xf\' + i\\hbar\\big(f + xf\'\\big) = i\\hbar\\,f', note: 'product rule; the $xf\'$ terms cancel', at: 2 },
            { tex: '\\comm{x}{\\hat p} = i\\hbar', note: 'the canonical commutation relation', at: 3, box: true }
          ]
        },
        say: ['The commutator of two operators measures exactly this. It is A B minus B A, which is zero when the order does not matter.', 'For x and p, act on a test function f. One term is x times minus i h bar f prime. The other differentiates x f, times minus i h bar.', 'Expand with the product rule. The two x f prime terms cancel, and one term survives: i h bar f.', 'That holds for every f, so x p minus p x equals i h bar. In words: the two orders always differ by i h bar times the function. This is the canonical commutation relation.'],
        hold: 1.5,
        ask: { q: 'What is $\\comm{\\hat p}{x}$?', choices: ['$i\\hbar$', '$-i\\hbar$', '$0$', '$\\hbar$'], answer: 1, explain: '$\\comm{\\hat p}{x} = \\hat px - x\\hat p = -(x\\hat p - \\hat px) = -\\comm{x}{\\hat p} = -i\\hbar$. Swapping the two operators in a commutator flips its sign.' }
      },
      {
        section: 'Factoring the Hamiltonian',
        show: {
          type: 'eq', title: 'Does the oscillator factor?', size: 'xs',
          lines: [
            { tex: '\\hat p^2 + (m\\omega x)^2 \\;\\overset{?}{=}\\; (m\\omega x - i\\hat p)(m\\omega x + i\\hat p)', note: '$u = m\\omega x$, $v = \\hat p$', at: 0 },
            { tex: '(m\\omega x - i\\hat p)(m\\omega x + i\\hat p)f = m^2\\omega^2x^2f + im\\omega\\,x\\hat pf - im\\omega\\,\\hat pxf + \\hat p^2f', at: 1 },
            { tex: '= \\big(\\hat p^2 + m^2\\omega^2x^2\\big)f + im\\omega\\,\\comm{x}{\\hat p}f', note: 'group the middle terms', at: 2 },
            { tex: '= \\big(\\hat p^2 + m^2\\omega^2x^2 - \\hbar m\\omega\\big)f', note: 'since $im\\omega\\,(i\\hbar) = -\\hbar m\\omega$', at: 3, box: true }
          ]
        },
        say: ['Now apply the trick to the oscillator, with m omega x as u and p as v. Does the sum of squares factor?', 'Let the product act on a test function, and expand into four terms, keeping every product in order: x before p in one middle term, p before x in the other.', 'The first and last terms give back the sum of squares. The two middle terms group into i m omega, times x p minus p x: a commutator.', 'The commutator is i h bar, and i times i is minus one. So the product equals the sum of squares, minus h bar m omega.']
      },
      {
        show: {
          type: 'eq', title: 'The Hamiltonian, factored', size: 'sm',
          lines: [
            { tex: '\\hat p^2 + (m\\omega x)^2 = (m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\hbar m\\omega', at: 0 },
            { tex: '\\hat H = \\frac{1}{2m}\\Big[\\hat p^2 + (m\\omega x)^2\\Big]', at: 1 },
            { tex: '\\hat H = \\frac{1}{2m}\\,(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\frac12\\hbar\\omega', note: 'since $\\hbar m\\omega/2m = \\tfrac12\\hbar\\omega$', at: 2, box: true }
          ]
        },
        say: ['Move that constant across: the sum of squares is the product of the two factors, plus h bar m omega.', 'The Hamiltonian is one over two m, times the sum of squares.', 'So H is one over two m, times the product of the two factors, plus one half h bar omega.', 'In words: the oscillator Hamiltonian is a product of two first-order operators, plus a constant. That constant, one half h bar omega, will turn out to be the lowest energy the oscillator can have.'],
        hold: 1.5,
        ask: { q: 'Reverse the order of the factors. What is $(m\\omega x + i\\hat p)(m\\omega x - i\\hat p)$?', choices: ['$\\hat p^2 + (m\\omega x)^2 - \\hbar m\\omega$', '$\\hat p^2 + (m\\omega x)^2 + \\hbar m\\omega$', '$\\hat p^2 + (m\\omega x)^2$', '$\\hat p^2 - (m\\omega x)^2$'], answer: 1, explain: 'Expanding, the middle terms are now $-im\\omega\\,x\\hat p + im\\omega\\,\\hat px = -im\\omega\\comm{x}{\\hat p} = -im\\omega(i\\hbar) = +\\hbar m\\omega$. Reversing the order flips the sign of the leftover constant. The next lesson uses both orders.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Near any smooth minimum, $V \\approx \\tfrac12k(x - x_0)^2$ with $k = V\'\'(x_0)$: small vibrations are harmonic, with $\\omega = \\sqrt{k/m}$.',
            'The quantum oscillator: $\\hat H = \\hat p^2/2m + \\tfrac12m\\omega^2x^2$, with $\\hat p = -i\\hbar\\,\\dd/\\dd x$.',
            'Acting on a test function shows $\\comm{x}{\\hat p} = i\\hbar$.',
            'So $\\hat H = \\tfrac{1}{2m}(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\tfrac12\\hbar\\omega$.'
          ]
        },
        say: ['To recap.', 'Near any smooth minimum, a potential is a parabola, so small vibrations are harmonic, with omega the square root of the curvature over the mass.', 'The quantum oscillator keeps the classical energy, with momentum as the operator minus i h bar d by d x.', 'Position and momentum do not commute: their commutator is i h bar.', 'Because of that, the Hamiltonian is a product of two first-order factors, plus one half h bar omega. In the next lesson, those factors become a ladder.']
      }
    ],
    explore: [
      {
        sim: 'q2bMinimum', title: 'Every minimum looks like a parabola',
        config: { preset: 'lopsided' },
        intro: 'Pick a potential. The gold parabola is its Taylor expansion to second order at the minimum $x_0$. A ball of mass $m = 1$ is released at rest from $x_0 + A$ in each curve: purple in the true potential, gold in the parabola. The readouts compare the parabola’s period $2\\pi/\\omega$ with the true period.',
        tasks: [
          'With the **Lopsided well**, read $k$ and predict $\\omega = \\sqrt{k}$ and the period $2\\pi/\\omega$. Then set a small amplitude, $A = 0.1$, and compare the true period with your prediction.',
          'Raise the amplitude step by step to $A = 2$. Does the true period grow or shrink? Watch the lower panel: when do the two balls drift apart?',
          'Switch to the **Lattice site**. Predict $k$ from $V = 3\\sin^2x \\approx 3x^2$ before you read it. At large amplitude, which way does the period change, and why? (Compare the potential with its parabola away from the bottom.)',
          'Try the **Double well**. The parabola is fitted at the right-hand minimum, $x_0 = 1$. Find $V\'\'(1)$ by hand from $V = (x^2 - 1)^2$ and check it against the readout.',
          'Switch to the **Quartic**, $V = x^4/2$. Why is there no parabola? Change the amplitude and describe how the period depends on it.'
        ]
      },
      {
        sim: 'eigenstates', title: 'A preview: the quantum levels',
        config: { preset: 'harmonic', presets: ['harmonic', 'quartic'], count: 6, zeroBased: true },
        intro: 'The lowest stationary states of $V = \\tfrac12x^2$ with $\\hbar = m = \\omega = 1$, drawn on their energy levels and labeled from $n = 0$. The next lesson derives these energies with algebra alone.',
        tasks: [
          'Read the energies of the first five levels. What is the gap between neighbors? What is the lowest energy?',
          'Switch to the **Quartic**. Are its levels evenly spaced? Connect your answer to the fact that the quartic has no parabola at its bottom.'
        ]
      }
    ],
    examples: [
      {
        title: 'An atom in an optical lattice',
        prompt: 'Two counter-propagating laser beams of wavelength $\\lambda = 1064$ nm make a potential $V(x) = V_0\\sin^2(kx)$ for a rubidium-87 atom, with $k = 2\\pi/\\lambda$ and $m = 1.443\\times10^{-25}$ kg. Find the angular frequency of small oscillations in one site, express $\\hbar\\omega$ in terms of the recoil energy $E_R = \\hbar^2k^2/2m$, and evaluate the frequency $f = \\omega/2\\pi$ for a depth $V_0 = 10E_R$. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        steps: [
          '**Find a minimum.** $V\\ge 0$, and $V = 0$ wherever $\\sin(kx) = 0$, for example at $x_0 = 0$. The sites repeat every $\\pi/k = \\lambda/2 = 532$ nm.',
          '**Taylor-expand.** With $\\sin\\theta = \\theta - \\theta^3/6 + \\cdots$, squaring gives $\\sin^2\\theta = \\theta^2 - \\theta^4/3 + \\cdots$. So $V(x) = V_0k^2x^2 - \\tfrac13V_0k^4x^4 + \\cdots$.',
          '**Match the parabola.** Comparing $V_0k^2x^2$ with $\\tfrac12m\\omega^2x^2$ gives $m\\omega^2 = 2V_0k^2$, so $\\omega = k\\sqrt{2V_0/m}$.',
          '**Use the recoil energy.** $\\hbar\\omega = \\hbar k\\sqrt{2V_0/m} = \\sqrt{4V_0\\cdot\\hbar^2k^2/2m} = 2\\sqrt{V_0E_R}$. For $V_0 = 10E_R$, $\\hbar\\omega = 2\\sqrt{10}\\,E_R = 6.32\\,E_R$.',
          '**Numbers for the recoil.** $k = 2\\pi/(1064\\times10^{-9}\\ \\text{m}) = 5.91\\times10^6\\ \\text{m}^{-1}$, so $E_R = \\hbar^2k^2/2m = 1.34\\times10^{-30}$ J, and $E_R/h = 2.03$ kHz.',
          '**The trap frequency.** $f = \\omega/2\\pi = \\hbar\\omega/h = 6.32 \\times 2.03$ kHz $= 12.8$ kHz.',
          '**How good is the parabola?** The quartic term is $\\tfrac13k^2x^2$ times the quadratic one. A tenth of the way to the next site, at $kx = \\pi/10$, that ratio is only $(\\pi/10)^2/3 = 0.033$: the bottom of each site really is a parabola.'
        ],
        takeaway: 'To find $\\omega$, expand the potential about its minimum, match the quadratic term to $\\tfrac12m\\omega^2x^2$, and check the next term of the series to see how far the parabola can be trusted.'
      },
      {
        title: 'The same factoring without units',
        prompt: 'Measure position in units of $\\ell = \\sqrt{\\hbar/m\\omega}$, so $\\xi = x/\\ell$, and write $D = \\dd/\\dd\\xi$. Show that $\\hat H = \\hbar\\omega\\big[\\tfrac12(\\xi - D)(\\xi + D) + \\tfrac12\\big]$, and check the identity on the test function $f(\\xi) = \\xi$.',
        steps: [
          '**Change variables.** $\\dd/\\dd x = (1/\\ell)\\,D$, so $-\\dfrac{\\hbar^2}{2m}\\dfrac{\\dd^2}{\\dd x^2} = -\\dfrac{\\hbar^2}{2m\\ell^2}D^2 = -\\tfrac12\\hbar\\omega\\,D^2$, using $\\ell^2 = \\hbar/m\\omega$.',
          '**The potential.** $\\tfrac12m\\omega^2x^2 = \\tfrac12m\\omega^2\\ell^2\\xi^2 = \\tfrac12\\hbar\\omega\\,\\xi^2$. So $\\hat H = \\tfrac12\\hbar\\omega\\,(-D^2 + \\xi^2)$.',
          '**Expand the product on a test function.** $(\\xi - D)(\\xi + D)f = \\xi^2f + \\xi Df - D(\\xi f) - D^2f$.',
          '**Product rule.** $D(\\xi f) = f + \\xi Df$, so the middle terms give $\\xi Df - f - \\xi Df = -f$. Hence $(\\xi - D)(\\xi + D) = \\xi^2 - D^2 - 1$.',
          '**Rearrange.** $-D^2 + \\xi^2 = (\\xi - D)(\\xi + D) + 1$, so $\\hat H = \\tfrac12\\hbar\\omega\\big[(\\xi - D)(\\xi + D) + 1\\big] = \\hbar\\omega\\big[\\tfrac12(\\xi - D)(\\xi + D) + \\tfrac12\\big]$.',
          '**Check with $f = \\xi$.** Left side: $(-D^2 + \\xi^2)\\,\\xi = 0 + \\xi^3$. Right side: $(\\xi + D)\\xi = \\xi^2 + 1$, then $(\\xi - D)(\\xi^2 + 1) = \\xi^3 + \\xi - 2\\xi = \\xi^3 - \\xi$, and adding $1\\cdot\\xi$ gives $\\xi^3$. They agree.'
        ],
        takeaway: 'In natural units the commutator is simply $D\\xi - \\xi D = 1$ (acting on any $f$, $D(\\xi f) - \\xi Df = f$), and the factoring leaves the same constant, $\\tfrac12\\hbar\\omega$. Checking an operator identity on one simple test function is a quick way to catch sign errors.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'complex', tag: 'Factoring numbers',
        prompt: 'Check the factoring of a sum of squares for numbers: compute $(3 - 2i)(3 + 2i)$.',
        answer: '13',
        hints: ['Expand into four terms, then use $i^2 = -1$.'],
        solution: '$(3 - 2i)(3 + 2i) = 9 + 6i - 6i - 4i^2 = 9 + 4 = 13 = 3^2 + 2^2$. The middle terms cancel because $3 \\cdot 2i$ and $2i \\cdot 3$ are equal: numbers commute.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Units',
        prompt: 'What are the SI units of the commutator $\\comm{x}{\\hat p}$?',
        choices: ['meters', 'joules', 'joule-seconds', 'kilogram meters per second'],
        answer: 2,
        why: ['That is the unit of $x$ alone.', 'That is an energy.', 'Meters times kilogram meters per second is kg·m²/s, which equals J·s, the unit of $\\hbar$.', 'That is the unit of momentum alone.'],
        hints: ['A commutator of $x$ and $\\hat p$ has the units of $x$ times $p$.'],
        solution: '$\\comm{x}{\\hat p} = x\\hat p - \\hat px$ has the units of position times momentum: m · kg·m/s = kg·m²/s = J·s. That matches $i\\hbar$, since $\\hbar = 1.055\\times10^{-34}$ J·s.'
      },
      {
        id: 'p3', level: 1, type: 'multi', tag: 'Which pairs commute?',
        prompt: 'Which of these pairs of operators commute? Select all that apply. ($\\hat H_{\\text{free}} = \\hat p^2/2m$ and $\\hat H_{\\text{osc}} = \\hat p^2/2m + \\tfrac12m\\omega^2x^2$.)',
        choices: ['$x$ and $x^2$', '$\\hat p$ and $\\hat p^2$', '$x$ and $\\hat p$', '$\\hat p$ and $\\hat H_{\\text{free}}$', '$\\hat p$ and $\\hat H_{\\text{osc}}$'],
        answer: [0, 1, 3],
        hints: ['Multiplications by functions of $x$ commute with each other, and so do powers of the same derivative.', 'For the last one, ask whether $\\hat p$ commutes with $x^2$.'],
        solution: 'Multiplying by $x$ and by $x^2$ can be done in either order, and so can differentiating once and twice, so the first two pairs commute. $x$ and $\\hat p$ do not: their commutator is $i\\hbar$. $\\hat p$ commutes with $\\hat p^2/2m$, but not with the oscillator, because $\\hat p$ does not commute with $x^2$. Acting on a test function, $\\comm{\\hat p}{x^2}f = -i\\hbar\\big((x^2f)\' - x^2f\'\\big) = -2i\\hbar\\,xf$. That matches physics: with no force, momentum is conserved; in the oscillator it is not.'
      },
      {
        id: 'p4', level: 2, type: 'expr', tag: 'A Gaussian dip',
        prompt: 'A particle of mass $m$ sits at the bottom of the dip $V(x) = -V_0\\,e^{-x^2/b^2}$, with $V_0 > 0$. Find the angular frequency of small oscillations. Enter it in terms of `V0`, `m`, and `b`.',
        answer: 'sqrt(2*V0/(m*b^2))', vars: { V0: [0.5, 3], m: [0.5, 3], b: [0.5, 3] }, placeholder: 'sqrt(...)',
        hints: ['The minimum is at $x = 0$. Either differentiate twice, or expand $e^{-u} = 1 - u + \\cdots$ with $u = x^2/b^2$.', 'You should find $V \\approx -V_0 + V_0x^2/b^2$, so $k = 2V_0/b^2$.'],
        solution: 'Expanding, $V(x) = -V_0\\big(1 - x^2/b^2 + \\cdots\\big) = -V_0 + \\dfrac{V_0}{b^2}x^2 + \\cdots$. Matching $\\tfrac12kx^2$ gives $k = 2V_0/b^2$, so $\\omega = \\sqrt{k/m} = \\sqrt{2V_0/(mb^2)}$. A deeper or narrower dip is stiffer and vibrates faster.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Commuting past the energy',
        prompt: 'Compute the commutator of the oscillator Hamiltonian $\\hat H = \\hat p^2/2m + \\tfrac12m\\omega^2x^2$ with $x$ by letting $\\comm{\\hat H}{x} = \\hat Hx - x\\hat H$ act on a test function $f$, keeping every product in order. The result has the form $\\comm{\\hat H}{x}f = C\\,\\dfrac{i\\hbar}{m}\\,\\hat pf$. Find $C$.',
        answer: -1, tolAbs: 1e-9,
        hints: ['The potential term only multiplies, so its part of $\\hat H(xf) - x\\hat Hf$ cancels. Only $\\hat p^2/2m = -\\tfrac{\\hbar^2}{2m}\\,\\dd^2/\\dd x^2$ matters.', 'By the product rule twice, $(xf)\'\' = 2f\' + xf\'\'$. Compare the result with $\\tfrac{i\\hbar}{m}\\hat pf = \\tfrac{i\\hbar}{m}(-i\\hbar f\') = \\tfrac{\\hbar^2}{m}f\'$.'],
        solution: 'The potential parts give $\\tfrac12m\\omega^2x^2\\,(xf) - x\\,\\tfrac12m\\omega^2x^2f = 0$. The kinetic parts give $-\\tfrac{\\hbar^2}{2m}\\big[(xf)\'\' - xf\'\'\\big] = -\\tfrac{\\hbar^2}{2m}\\big[2f\' + xf\'\' - xf\'\'\\big] = -\\tfrac{\\hbar^2}{m}f\'$. Since $\\tfrac{i\\hbar}{m}\\hat pf = \\tfrac{i\\hbar}{m}(-i\\hbar f\') = \\tfrac{\\hbar^2}{m}f\'$, this is $-\\tfrac{i\\hbar}{m}\\hat pf$, so $C = -1$ and $\\comm{\\hat H}{x} = -\\tfrac{i\\hbar}{m}\\hat p$. Check with the canonical commutator: $\\hat p^2x - x\\hat p^2 = \\hat p(\\hat px - x\\hat p) + (\\hat px - x\\hat p)\\hat p$ (expand the right side and the two $\\hat px\\hat p$ terms cancel), and each bracket is $-i\\hbar$, so $\\comm{\\hat p^2}{x} = -2i\\hbar\\,\\hat p$. Dividing by $2m$ gives the same answer. Commuting the energy past the position leaves $\\hat p/m$, a velocity: Lesson 3.12 shows that this is how a commutator with $\\hat H$ tells you how an average changes in time.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'How far is small?',
        prompt: 'A particle moves in $V(x) = V_0\\big(e^{x/L} - 1 - x/L\\big)$, which has its minimum at $x = 0$. At what displacement $x$, in units of $L$, does the cubic term of the Taylor series reach 10 percent of the quadratic term?',
        answer: 0.3, tol: 0.01,
        hints: ['Expand $e^{u} = 1 + u + \\tfrac12u^2 + \\tfrac16u^3 + \\cdots$ with $u = x/L$.', 'The quadratic term is $\\tfrac12V_0u^2$ and the cubic term is $\\tfrac16V_0u^3$. Their ratio is $u/3$.'],
        solution: 'With $u = x/L$, $V = V_0\\big(\\tfrac12u^2 + \\tfrac16u^3 + \\cdots\\big)$: the constant and linear terms cancel, as they must at a minimum. The ratio of the cubic term to the quadratic term is $\\tfrac16u^3/\\tfrac12u^2 = u/3$, which equals $0.1$ at $u = 0.3$, so $x = 0.3\\,L$. Within about a third of $L$ the motion is harmonic to ten percent.'
      },
      {
        id: 'p7', level: 3, type: 'expr', tag: 'A tilted quartic',
        prompt: 'A particle of mass $m$ moves in $V(x) = V_0\\big[(x/L)^4 - 4x/L\\big]$ with $V_0 > 0$. Find the minimum, then the angular frequency of small oscillations about it. Enter $\\omega$ in terms of `V0`, `m`, and `L`.',
        answer: 'sqrt(12*V0/(m*L^2))', vars: { V0: [0.5, 3], m: [0.5, 3], L: [0.5, 3] }, placeholder: 'sqrt(...)',
        hints: ['Solve $V\'(x) = V_0\\big(4x^3/L^4 - 4/L\\big) = 0$.', 'The minimum is at $x_0 = L$. Now compute $V\'\'(x_0)$.'],
        solution: '$V\'(x) = V_0\\big(4x^3/L^4 - 4/L\\big) = 0$ gives $x^3 = L^3$, so $x_0 = L$. Then $V\'\'(x) = 12V_0x^2/L^4$, so $k = V\'\'(L) = 12V_0/L^2 > 0$, confirming a minimum. The angular frequency is $\\omega = \\sqrt{k/m} = \\sqrt{12V_0/(mL^2)}$. The untilted quartic $x^4$ has zero curvature at its bottom; the tilt moves the minimum to a place where the curvature is not zero.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'A first stationary state',
        prompt: 'Find the constant $\\beta$ for which $(m\\omega x + i\\hat p)\\,e^{-\\beta x^2} = 0$. Then use the factored Hamiltonian from the lecture to find the energy of $\\psi(x) = e^{-\\beta x^2}$ without computing a second derivative.',
        hints: ['$i\\hat p = i(-i\\hbar)\\,\\dd/\\dd x = \\hbar\\,\\dd/\\dd x$.', 'In $\\hat H = \\tfrac{1}{2m}(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\tfrac12\\hbar\\omega$, the right-hand factor acts first.'],
        solution: 'Since $i\\hat p = \\hbar\\,\\dd/\\dd x$, $(m\\omega x + i\\hat p)\\psi = m\\omega x\\psi + \\hbar\\psi\' = (m\\omega x - 2\\beta\\hbar x)\\,\\psi$. This vanishes for every $x$ when $\\beta = m\\omega/2\\hbar$. Then $\\hat H\\psi = \\tfrac{1}{2m}(m\\omega x - i\\hat p)\\big[(m\\omega x + i\\hat p)\\psi\\big] + \\tfrac12\\hbar\\omega\\,\\psi = 0 + \\tfrac12\\hbar\\omega\\,\\psi$. So $\\psi = e^{-m\\omega x^2/2\\hbar}$ is a stationary state with energy $E = \\tfrac12\\hbar\\omega$. Check directly: $\\psi\'\' = (4\\beta^2x^2 - 2\\beta)\\psi$, and $-\\tfrac{\\hbar^2}{2m}(4\\beta^2x^2 - 2\\beta) + \\tfrac12m\\omega^2x^2 = -\\tfrac12m\\omega^2x^2 + \\tfrac12\\hbar\\omega + \\tfrac12m\\omega^2x^2 = \\tfrac12\\hbar\\omega$. The next lesson shows this Gaussian is the lowest state of all.'
      }
    ],
    keyIdeas: [
      'Near any smooth minimum, $V(x) \\approx V(x_0) + \\tfrac12V\'\'(x_0)(x - x_0)^2$, so small vibrations are harmonic with $\\omega = \\sqrt{V\'\'(x_0)/m}$.',
      'The quantum oscillator has $\\hat H = \\hat p^2/2m + \\tfrac12m\\omega^2x^2$, with $\\hat p = -i\\hbar\\,\\dd/\\dd x$.',
      'Operators act right to left, and $x$ and $\\hat p$ do not commute: $\\comm{x}{\\hat p} = i\\hbar$, found by acting on a test function.',
      'Because of the commutator, a sum of squares factors only up to a constant: $\\hat H = \\tfrac{1}{2m}(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\tfrac12\\hbar\\omega$.'
    ],
    equations: [
      { label: 'Small oscillations', tex: 'k = V\'\'(x_0), \\qquad \\omega = \\sqrt{k/m}' },
      { label: 'Oscillator Hamiltonian', tex: '\\hat H = \\frac{\\hat p^2}{2m} + \\frac12m\\omega^2x^2' },
      { label: 'Canonical commutator', tex: '\\comm{x}{\\hat p} = i\\hbar' },
      { label: 'Factored Hamiltonian', tex: '\\hat H = \\frac{1}{2m}(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\frac12\\hbar\\omega' }
    ],
    terms: [
      { term: 'Harmonic approximation', def: 'Keeping only the quadratic term of the Taylor series of $V$ about a minimum, $V \\approx \\tfrac12k(x - x_0)^2$.' },
      { term: 'Spring constant', def: 'The curvature $k = V\'\'(x_0)$ at a minimum. With mass $m$ it sets the angular frequency $\\omega = \\sqrt{k/m}$.' },
      { term: 'Commutator', def: 'For two operators, $\\comm{A}{B} = AB - BA$. It is zero when the order of acting does not matter.' },
      { term: 'Canonical commutation relation', def: 'The identity $\\comm{x}{\\hat p} = i\\hbar$, found by acting on a test function.' },
      { term: 'Test function', def: 'An arbitrary function that operators act on, used to work out an identity between operators.' }
    ],
    further: [
      'The same commutator reappears for angular momentum in Unit 4 and is the seed of the general uncertainty principle in Lesson 3.8.'
    ]
  });

  // ======================================================================= 2.9
  // Oscillator drawings use ħ = m = ω = 1, so E_n = n + 1/2 and ψ_n = QM.num.hoPsi(n, x).
  function hoLevels(g, F, nmax, o) {
    o = o || {};
    const c = g.c, xs = [];
    for (let i = 0; i <= 300; i++) xs.push(F.xr[0] + (F.xr[1] - F.xr[0]) * i / 300);
    g.potential(F, xs, xs.map(x => 0.5 * x * x), { alpha: 0.5 });
    for (let n = 0; n <= nmax; n++) {
      const E = n + 0.5, xt = Math.sqrt(2 * E);
      g.hline(F, E, { color: n === o.hi ? c.purple : c.fg3, width: n === o.hi ? 2 : 1, x0: -xt, x1: xt, alpha: o.levelAlpha === undefined ? 1 : o.levelAlpha });
    }
  }

  QM.lesson({
    id: 'q2l9',
    title: 'Ladder operators and the oscillator spectrum',
    hook: 'Raising and lowering operators climb a ladder with equal rungs.',
    objectives: [
      'Define $a_\\pm = (m\\omega x \\mp i\\hat p)/\\sqrt{2\\hbar m\\omega}$ and show that $\\hat H = \\hbar\\omega(a_+a_- + \\tfrac12)$ and $\\comm{a_-}{a_+} = 1$.',
      'Show step by step that $a_+$ raises the energy of a stationary state by $\\hbar\\omega$ and $a_-$ lowers it by $\\hbar\\omega$.',
      'Find the ground state from $a_-\\psi_0 = 0$, normalize it, and derive $E_n = (n + \\tfrac12)\\hbar\\omega$.',
      'Derive and use $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$ and $a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.9', title: 'Ladder operators and the oscillator spectrum', sub: 'Two operators that climb and descend, and the ladder they build', size: 96 },
        say: ['In the last lesson, the oscillator Hamiltonian split into two first-order factors, plus a constant.', 'This lesson turns those factors into a ladder, and finds every energy without solving a second-order equation.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Raising and lowering operators, $a_+$ and $a_-$', 'The Hamiltonian, and $\\comm{a_-}{a_+} = 1$', 'Climbing and descending the ladder', 'The bottom rung: the ground state', 'Every energy, and the square-root factors'] },
        say: ['Here is the plan.', 'First, name and scale the two factors.', 'Then rewrite the Hamiltonian, and find their commutator.', 'Then show that one climbs the energy ladder and the other descends.', 'Then find where the ladder stops: the ground state.', 'And finally, every energy, with the square roots that keep the states normalized.'],
        hold: 1
      },
      {
        section: 'Ladder operators',
        show: {
          type: 'eq', title: 'Naming the factors', size: 'sm',
          lines: [
            { tex: '\\hat H = \\frac{1}{2m}\\,(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) + \\frac12\\hbar\\omega', note: 'Lesson 2.8', at: 0 },
            { tex: 'a_\\pm \\equiv \\frac{1}{\\sqrt{2\\hbar m\\omega}}\\,\\big(m\\omega x \\mp i\\hat p\\big)', note: '$a_+$ has $-i\\hat p$; $a_-$ has $+i\\hat p$', at: 1 },
            { tex: '\\frac{1}{2m}\\,(m\\omega x - i\\hat p)(m\\omega x + i\\hat p) = \\frac{2\\hbar m\\omega}{2m}\\,a_+a_- = \\hbar\\omega\\,a_+a_-', at: 2 },
            { tex: '\\hat H = \\hbar\\omega\\Big(a_+a_- + \\frac12\\Big)', note: 'in $a_+a_-$, the $a_-$ acts first', at: 3, box: true }
          ]
        },
        say: ['Start where the last lesson ended: H is one over two m, times two factors, plus one half h bar omega.', 'Divide each factor by the square root of two h bar m omega to make it dimensionless. The raising operator, a plus, has minus i p; the lowering operator, a minus, has plus i p.', 'Then the product of the factors is two h bar m omega times a plus a minus. Divided by two m, it is h bar omega times a plus a minus.', 'So H is h bar omega, times a plus a minus plus one half, with a minus acting first.']
      },
      {
        show: {
          type: 'eq', title: 'The other order, on a test function', size: 'xs',
          lines: [
            { tex: 'a_-a_+f = \\frac{1}{2\\hbar m\\omega}\\,(m\\omega x + i\\hat p)(m\\omega x - i\\hat p)\\,f', note: 'now $a_+$ acts first', at: 0 },
            { tex: '= \\frac{1}{2\\hbar m\\omega}\\Big[m^2\\omega^2x^2f - im\\omega\\,x\\hat pf + im\\omega\\,\\hat p\\,(xf) + \\hat p^2f\\Big]', note: 'expand: four terms, each product in order', at: 1 },
            { tex: '= \\frac{1}{2\\hbar m\\omega}\\Big[\\big(\\hat p^2 + m^2\\omega^2x^2\\big)f - im\\omega\\,\\comm{x}{\\hat p}f\\Big]', note: 'group the middle terms', at: 2 },
            { tex: '= \\frac{1}{2\\hbar m\\omega}\\Big[\\hat p^2 + m^2\\omega^2x^2 + \\hbar m\\omega\\Big]f', note: 'since $-im\\omega\\,(i\\hbar) = +\\hbar m\\omega$', at: 3, box: true }
          ]
        },
        say: ['Now multiply the factors in the other order, a minus on the left and a plus on the right, and let the product act on a test function f.', 'Expand into four terms, keeping every product in order. In the last term, i p times minus i p is plus p squared, because minus i squared is one.', 'The two middle terms group into minus i m omega, times x p minus p x: the commutator of x and p.', 'That commutator is i h bar, and minus i times i is plus one. So this time the constant is plus h bar m omega: it has flipped sign.']
      },
      {
        show: {
          type: 'eq', title: 'Both orders, and their commutator', size: 'sm',
          lines: [
            { tex: 'a_-a_+ = \\frac{\\hat p^2 + (m\\omega x)^2}{2\\hbar m\\omega} + \\frac{\\hbar m\\omega}{2\\hbar m\\omega} = \\frac{\\hat H}{\\hbar\\omega} + \\frac12', note: 'since $\\hat p^2 + (m\\omega x)^2 = 2m\\hat H$', at: 0 },
            { tex: 'a_+a_- = \\frac{\\hat H}{\\hbar\\omega} - \\frac12', note: 'from $\\hat H = \\hbar\\omega\\big(a_+a_- + \\tfrac12\\big)$', at: 1 },
            { tex: '\\comm{a_-}{a_+} = a_-a_+ - a_+a_- = 1', at: 2, box: true }
          ]
        },
        say: ['Split the bracket in two. The sum of squares is two m H, so dividing by two h bar m omega leaves H over h bar omega. The constant leaves one half.', 'The first order comes from the Hamiltonian we just wrote: a plus a minus is H over h bar omega, minus one half.', 'Subtract the two, and the H terms cancel: the commutator of a minus with a plus is exactly one. In words: swapping the two ladder operators always costs exactly one.'],
        hold: 1
      },
      {
        section: 'Climbing',
        show: {
          type: 'eq', title: '$a_+$ climbs one rung', size: 'xs',
          lines: [
            { tex: '\\hat H\\psi = E\\psi', note: 'any stationary state', at: 0 },
            { tex: '\\hat H\\,(a_+\\psi) = \\hbar\\omega\\Big(a_+a_- + \\frac12\\Big)a_+\\psi = \\hbar\\omega\\Big(a_+a_-a_+ + \\frac12a_+\\Big)\\psi', note: 'multiply out', at: 1 },
            { tex: '= \\hbar\\omega\\,a_+\\Big(a_-a_+ + \\frac12\\Big)\\psi = \\hbar\\omega\\,a_+\\Big(a_+a_- + 1 + \\frac12\\Big)\\psi', note: 'pull $a_+$ out; swap with $a_-a_+ = a_+a_- + 1$', at: 2 },
            { tex: '= a_+\\big(\\hat H + \\hbar\\omega\\big)\\psi = a_+\\big(E + \\hbar\\omega\\big)\\psi', note: 'since $\\hbar\\omega(a_+a_- + \\tfrac12) = \\hat H$', at: 3 },
            { tex: '\\hat H\\,(a_+\\psi) = (E + \\hbar\\omega)\\,(a_+\\psi)', note: 'the number $E + \\hbar\\omega$ passes through $a_+$', at: 4, box: true }
          ]
        },
        say: ['Now suppose psi is a stationary state with energy E. What does H do to a plus psi?', 'Write H in ladder form, let it act on a plus psi, and multiply out.', 'Both terms start with a plus, so pull it out to the left. Inside, swap a minus a plus for a plus a minus, plus one.', 'The bracket is H over h bar omega, plus one, so it acts on psi as H plus h bar omega, and H psi is E psi.', 'A plain number passes straight through a plus, so a plus psi is a stationary state with energy E plus h bar omega. In words: a plus climbs one rung of the ladder.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: '$a_-$ descends one rung', size: 'xs',
          lines: [
            { tex: '\\hat H\\,(a_-\\psi) = \\hbar\\omega\\Big(a_+a_-a_- + \\frac12a_-\\Big)\\psi', note: 'the same start', at: 0 },
            { tex: 'a_+a_- = a_-a_+ - 1', note: 'the commutator, used the other way', at: 1 },
            { tex: '= \\hbar\\omega\\Big(a_-a_+a_- - a_- + \\frac12a_-\\Big)\\psi = \\hbar\\omega\\,a_-\\Big(a_+a_- - 1 + \\frac12\\Big)\\psi', note: 'now pull $a_-$ out', at: 2 },
            { tex: '\\hat H\\,(a_-\\psi) = a_-\\big(\\hat H - \\hbar\\omega\\big)\\psi = (E - \\hbar\\omega)\\,(a_-\\psi)', at: 3, box: true }
          ]
        },
        say: ['The lowering operator works the same way. Apply H to a minus psi, and multiply out.', 'This time use the commutator the other way round: a plus a minus is a minus a plus, minus one.', 'Every term then starts with a minus. Pull it out to the left, and the bracket is a plus a minus, minus one half.', 'That is H minus h bar omega. So a minus psi has energy E minus h bar omega: a minus descends one rung.']
      },
      {
        show: {
          type: 'canvas', title: 'A ladder with a bottom rung',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(220, 150, 560, 490, [-4.2, 4.2], [0, 7.6]);
            hoLevels(g, F, 6, { levelAlpha: 0.9 });
            // the token climbs two rungs, then descends to the bottom and stops
            const seq = [3, 4, 5, 4, 3, 2, 1, 0, 0], step = 1.25, tt = s.T / step;
            const i = Math.min(seq.length - 2, Math.floor(tt)), f = g.U.easeInOut(tt - i);
            const n = seq[i] + (seq[i + 1] - seq[i]) * f, up = seq[i + 1] > seq[i], moving = seq[i + 1] !== seq[i];
            g.dot(F.X(0), F.Y(n + 0.5), { r: 11, color: c.purple });
            if (moving) {
              const x = F.X(1.6), y0 = F.Y(seq[i] + 0.5), y1 = F.Y(seq[i + 1] + 0.5);
              g.arrow(x, y0, x, y0 + (y1 - y0) * f, { color: up ? c.teal : c.coral, width: 3, head: 12 });
              g.tex('op', up ? 'a_+' : 'a_-', x + 18, (y0 + y1) / 2, { size: 30, color: up ? c.teal : c.coral, anchor: 'w' });
            }
            for (let k = 0; k <= 6; k++) g.tex('E' + k, k === 0 ? 'E_0' : 'E_0 + ' + (k === 1 ? '' : k) + '\\hbar\\omega', F.x + F.w + 24, F.Y(k + 0.5), { size: 22, color: c.fg2, anchor: 'w' });
            const a2 = g.alpha(s, 1);
            g.md('b1', 'Energies are never negative, so the descent must stop.', 940, 330, { size: 24, color: c.fg2, alpha: a2, width: 260, anchor: 'w' });
            g.md('b2', 'The lowest rung: $\\psi_0$.', 940, 440, { size: 26, color: c.gold, alpha: a2, width: 260, anchor: 'w' });
          }
        },
        say: ['Picture the ladder. Start on any rung. Apply a plus and you climb one step of h bar omega; apply a minus and you drop one.', 'Can you step down forever? No: an oscillator’s energy is never negative, as we check next, so the descent must stop at a lowest rung, psi zero.'],
        ask: { q: 'Let $\\psi_0$ be the lowest rung. What is $a_-\\psi_0$?', choices: ['A state with energy $E_0 - \\hbar\\omega$, below the ladder', 'The zero function: $a_-\\psi_0 = 0$', '$\\psi_0$ itself', 'It depends on how $\\psi_0$ is normalized'], answer: 1, explain: 'If $a_-\\psi_0$ were a genuine state, it would have energy $E_0 - \\hbar\\omega$, below the lowest rung. The only escape is $a_-\\psi_0 = 0$, which is not a state at all. That single equation will pin down the ground state.' }
      },
      {
        show: {
          type: 'eq', title: 'Why the energy cannot be negative', size: 'sm',
          lines: [
            { tex: 'E = \\langle\\hat H\\rangle = \\frac{1}{2m}\\,\\langle\\hat p^2\\rangle + \\frac12m\\omega^2\\,\\langle x^2\\rangle', at: 0 },
            { tex: '\\langle\\hat p^2\\rangle = -\\hbar^2\\int\\psi^*\\psi\'\'\\,\\dd x = \\hbar^2\\int|\\psi\'|^2\\,\\dd x \\;\\ge\\; 0', note: 'integrate by parts; the boundary term vanishes', at: 1 },
            { tex: '\\langle x^2\\rangle = \\int x^2\\,|\\psi|^2\\,\\dd x \\;\\ge\\; 0', at: 2 },
            { tex: 'E \\ge 0 \\quad\\Longrightarrow\\quad a_-\\psi_0 = 0', note: 'otherwise $a_-\\psi_0$ would be a rung below the bottom', at: 3, box: true }
          ]
        },
        say: ['Why can the energy not be negative? For a stationary state, E is the average of H: a kinetic part plus a potential part.', 'The kinetic part integrates psi star times psi double prime. One integration by parts, whose boundary term vanishes far away, makes it h bar squared times the integral of the size of psi prime, squared: never negative.', 'The potential part averages x squared, which is never negative either.', 'So E is at least zero, and a minus psi zero must be zero. Otherwise it would be a rung below the bottom.']
      },
      {
        section: 'The bottom rung',
        show: {
          type: 'eq', title: 'Solving for the ground state', size: 'sm',
          lines: [
            { tex: '\\Big(m\\omega x + \\hbar\\dv{}{x}\\Big)\\psi_0 = 0', note: '$\\sqrt{2\\hbar m\\omega}\\,a_-\\psi_0 = 0$, with $i\\hat p = i(-i\\hbar)\\dv{}{x} = \\hbar\\dv{}{x}$', at: 0 },
            { tex: '\\dv{\\psi_0}{x} = -\\frac{m\\omega}{\\hbar}\\,x\\,\\psi_0', note: 'a first-order equation, Lesson M4.1', at: 1 },
            { tex: '\\int\\frac{\\dd\\psi_0}{\\psi_0} = -\\frac{m\\omega}{\\hbar}\\int x\\,\\dd x \\quad\\Longrightarrow\\quad \\ln\\psi_0 = -\\frac{m\\omega}{2\\hbar}\\,x^2 + C', note: 'separate and integrate', at: 2 },
            { tex: '\\psi_0(x) = A\\,e^{-m\\omega x^2/2\\hbar}', note: 'with $A = e^C$', at: 3, box: true }
          ]
        },
        say: ['Multiply a minus psi zero equals zero by the square root in front. Since i p is h bar d by d x, this reads: m omega x psi zero, plus h bar psi zero prime, is zero.', 'That is a first-order equation like those in lesson M four point one: the slope of psi zero is minus m omega x over h bar, times psi zero.', 'Separate the variables and integrate: the log of psi zero is minus m omega x squared over two h bar, plus a constant.', 'Exponentiate: the ground state is a Gaussian, a constant times e to the minus m omega x squared over two h bar.']
      },
      {
        show: {
          type: 'eq', title: 'Normalizing it, and its energy', size: 'sm',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty}|A|^2e^{-m\\omega x^2/\\hbar}\\,\\dd x = |A|^2\\sqrt{\\frac{\\pi\\hbar}{m\\omega}} = 1', note: '$\\int e^{-\\alpha x^2}\\dd x = \\sqrt{\\pi/\\alpha}$, Lesson M2.4', at: 0 },
            { tex: '\\psi_0(x) = \\Big(\\frac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}e^{-m\\omega x^2/2\\hbar}', at: 1, box: true },
            { tex: '\\hat H\\psi_0 = \\hbar\\omega\\Big(a_+a_-\\psi_0 + \\frac12\\psi_0\\Big) = \\frac12\\hbar\\omega\\,\\psi_0', note: 'because $a_-\\psi_0 = 0$', at: 2 },
            { tex: 'E_0 = \\tfrac12\\hbar\\omega', note: 'the zero-point energy', at: 3, box: true }
          ]
        },
        say: ['Normalize it with the Gaussian integral from lesson M two point four, root pi over alpha, with alpha equal to m omega over h bar.', 'That fixes the constant: m omega over pi h bar, to the one quarter.', 'Its energy comes for free. In H, the a minus gives zero on psi zero, and only the one half survives.', 'So E zero is one half h bar omega. In words: the oscillator can never be completely still. Its lowest energy sits half a rung above the bottom of the parabola.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The whole spectrum',
          draw(g, s) {
            const c = g.c, N = g.N;
            const F = g.frame(150, 150, 600, 490, [-4.6, 4.6], [0, 6.4]);
            hoLevels(g, F, 5, { levelAlpha: 0.7 });
            for (let n = 0; n <= 5; n++) {
              const a = g.U.ease((s.T - 0.45 * n) / 0.6);
              if (a <= 0) continue;
              g.fn(F, x => n + 0.5 + 0.36 * N.hoPsi(n, x) / 0.75, { color: n ? c.sky : c.purple, width: 2.5, alpha: a, upto: a });
              g.tex('h' + n, 'E_' + n + ' = ' + (n === 0 ? '\\tfrac12' : '\\tfrac{' + (2 * n + 1) + '}{2}') + '\\hbar\\omega', F.x + F.w + 20, F.Y(n + 0.5), { size: 22, color: n ? c.fg2 : c.purple, anchor: 'w', alpha: a });
            }
            const a1 = g.alpha(s, 1, 0.6);
            g.md('one', 'A single bottom rung, so a single ladder. No top: $a_+\\psi = 0$ only for $e^{+m\\omega x^2/2\\hbar}$, which blows up.', 1080, 300, { size: 21, color: c.fg2, width: 300, alpha: a1 });
            const a2 = g.alpha(s, 2, 0.6), B = g.frame(1010, 430, 170, 200, [0, 1], [0, 3.4]);
            g.text('the infinite well: E ∝ n²', B.x + B.w / 2, B.y - 18, { font: 'heading', size: 18, color: c.fg2, align: 'center', alpha: a2 });
            for (let n = 1; n <= 3; n++) g.hline(B, 0.4 + (n * n - 1) / 3, { color: c.fg3, width: 1.5, alpha: a2 });
          }
        },
        say: ['Now climb. Each a plus adds h bar omega, so the energies are n plus one half, times h bar omega, for every whole number n.', 'There is only one ladder, because the equation for the bottom rung has only one solution. And it has no top: a plus psi equals zero only for a growing Gaussian.', 'Compare the infinite well, whose rungs spread apart as n squared. The oscillator’s rungs are evenly spaced.']
      },
      {
        section: 'The square roots',
        show: {
          type: 'eq', title: 'How big is each step?', size: 'sm',
          lines: [
            { tex: 'a_+\\psi_n = c_n\\,\\psi_{n+1}', note: 'with $\\psi_n$ and $\\psi_{n+1}$ normalized', at: 0 },
            { tex: '\\int f^*\\,(a_-g)\\,\\dd x = \\int (a_+f)^*\\,g\\,\\dd x', note: '$x$ is real; by parts, $\\int f^*\\hbar g\'\\,\\dd x = \\int(-\\hbar f\')^*g\\,\\dd x$', at: 1 },
            { tex: '|c_n|^2 = \\int (a_+\\psi_n)^*(a_+\\psi_n)\\,\\dd x = \\int \\psi_n^*\\,a_-a_+\\psi_n\\,\\dd x', note: 'move one $a_+$ across as $a_-$', at: 2 },
            { tex: 'a_-a_+\\psi_n = \\Big(\\frac{\\hat H}{\\hbar\\omega} + \\frac12\\Big)\\psi_n = (n + 1)\\,\\psi_n \\quad\\Longrightarrow\\quad |c_n|^2 = n + 1', at: 3, box: true }
          ]
        },
        say: ['One detail remains. a plus takes psi n to some multiple, c sub n, of the normalized psi n plus one. How big is it?', 'First, a tool. Inside an integral, a minus acting on one function can move onto the other as a plus. The x part moves across unchanged, and integrating by parts flips the sign of the derivative.', 'So c n squared, the integral of a plus psi n times its conjugate, becomes the integral of psi n star times a minus a plus psi n.', 'And a minus a plus is H over h bar omega plus one half, which gives n plus one on psi n.']
      },
      {
        show: {
          type: 'eq', title: 'The ladder, normalized', size: 'sm',
          lines: [
            { tex: 'a_+\\psi_n = \\sqrt{n+1}\\;\\psi_{n+1}', note: 'taking $c_n$ real and positive', at: 0 },
            { tex: 'a_-\\psi_n = d_n\\,\\psi_{n-1}, \\qquad |d_n|^2 = \\int\\psi_n^*\\,a_+a_-\\psi_n\\,\\dd x = n', note: 'move $a_-$ across as $a_+$', at: 1 },
            { tex: 'a_-\\psi_n = \\sqrt{n}\\;\\psi_{n-1}', note: 'and $a_-\\psi_0 = 0$, as it must be', at: 2 },
            { tex: '\\psi_n = \\frac{1}{\\sqrt{n!}}\\,(a_+)^n\\,\\psi_0', at: 3, box: true }
          ]
        },
        say: ['Taking the factor positive, a plus psi n is root n plus one, times psi n plus one.', 'For a minus, the same move gives the integral of psi n star times a plus a minus psi n, which is n.', 'So a minus psi n is root n times psi n minus one, and zero on psi zero, as it must be.', 'Climbing from the ground state adds a square root per step, so psi n is a plus to the n on psi zero, over root n factorial.']
      },
      {
        show: { type: 'sim', title: 'Climbing the ladder', sim: 'ladder', config: { start: 0 }, cues: { 1: { apply: 'up' }, 2: { apply: 'up' }, 3: { apply: 'up' }, 4: { apply: 'down' } } },
        say: ['Here is the ladder at work, starting from the Gaussian on the bottom rung.', 'Apply a plus: a factor of root one, and the first excited state, with one node.', 'Again: a factor of root two, and a second node appears.', 'And again, root three. Each climb adds a node and one h bar omega.', 'Now step back down with a minus. The factor is root three once more.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$a_\\pm = (m\\omega x \\mp i\\hat p)/\\sqrt{2\\hbar m\\omega}$, $\\;\\hat H = \\hbar\\omega(a_+a_- + \\tfrac12)$, and $\\comm{a_-}{a_+} = 1$.',
            '$a_+$ raises a stationary state by $\\hbar\\omega$; $a_-$ lowers it by $\\hbar\\omega$.',
            'The ladder stops where $a_-\\psi_0 = 0$: a Gaussian with $E_0 = \\tfrac12\\hbar\\omega$.',
            '$E_n = (n + \\tfrac12)\\hbar\\omega$, with $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$ and $a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}$.'
          ]
        },
        say: ['To recap.', 'The ladder operators mix x and p. H is h bar omega times a plus a minus plus one half, and their commutator is one.', 'A plus raises a stationary state by h bar omega, and a minus lowers it by the same amount.', 'The ladder stops where a minus gives zero: a Gaussian, with energy one half h bar omega.', 'Every rung lies whole steps higher, with the factors root n plus one and root n.']
      }
    ],
    explore: [
      {
        sim: 'ladder', title: 'Ladder operators',
        config: { start: 0 },
        intro: 'The state is a list of amplitudes on the rungs $n = 0$ to $9$, shown as bars, with the wave function drawn in the parabola on the right. Units: $\\hbar = m = \\omega = 1$, so $E_n = n + \\tfrac12$. Each step multiplies the amplitude on rung $n$ by $\\sqrt{n+1}$ going up or by $\\sqrt n$ going down.',
        tasks: [
          'Turn off rescaling. Starting from $\\psi_0$, predict the squared norm after one, two, and three applications of $a_+$. Then check the readout. What sequence appears?',
          'Reset and apply $a_-$ to $\\psi_0$. Explain what the result means for the ladder.',
          'Start from $\\psi_2$ with rescaling off. Apply $a_+$ then $a_-$ and note the squared norm; its square root is the number multiplying $\\psi_2$. Reset and apply $a_-$ then $a_+$. Explain the difference of the two numbers using $\\comm{a_-}{a_+} = 1$.',
          'Start from $(\\psi_0 + \\psi_1)/\\sqrt2$ and apply $a_-$ once. Predict the resulting state and its squared norm before you look.'
        ]
      },
      {
        sim: 'eigenstates', title: 'The oscillator on its levels',
        config: { preset: 'harmonic', presets: ['harmonic', 'infinite'], count: 7, zeroBased: true },
        intro: 'The levels of $V = \\tfrac12x^2$ with $\\hbar = m = \\omega = 1$, labeled from $n = 0$. Select a level on the plot to highlight it.',
        tasks: [
          'Read $E_n$ for $n = 0$ to $4$. Predict $E_6$ from $E_n = n + \\tfrac12$, then select it and check.',
          'Switch to the **Infinite well** and compare the gaps between neighboring levels with the oscillator’s equal steps.'
        ]
      }
    ],
    examples: [
      {
        title: 'Checking the commutator on one rung',
        prompt: 'Using only $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$ and $a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}$, compute $a_-a_+\\psi_2$ and $a_+a_-\\psi_2$. Check that their difference is $\\psi_2$, and use $\\hat H = \\hbar\\omega(a_+a_- + \\tfrac12)$ to find the energy of $\\psi_2$.',
        steps: [
          '**Right to left.** In $a_-a_+\\psi_2$ the $a_+$ acts first: $a_+\\psi_2 = \\sqrt3\\,\\psi_3$.',
          '**Then descend.** $a_-(\\sqrt3\\,\\psi_3) = \\sqrt3\\cdot\\sqrt3\\,\\psi_2 = 3\\,\\psi_2$. So $a_-a_+\\psi_2 = 3\\,\\psi_2$.',
          '**The other order.** $a_-\\psi_2 = \\sqrt2\\,\\psi_1$, then $a_+(\\sqrt2\\,\\psi_1) = \\sqrt2\\cdot\\sqrt2\\,\\psi_2 = 2\\,\\psi_2$. So $a_+a_-\\psi_2 = 2\\,\\psi_2$.',
          '**The commutator.** $(a_-a_+ - a_+a_-)\\psi_2 = (3 - 2)\\,\\psi_2 = \\psi_2$, exactly what $\\comm{a_-}{a_+} = 1$ requires.',
          '**The energy.** $\\hat H\\psi_2 = \\hbar\\omega\\big(a_+a_-\\psi_2 + \\tfrac12\\psi_2\\big) = \\hbar\\omega\\big(2 + \\tfrac12\\big)\\psi_2 = \\tfrac52\\hbar\\omega\\,\\psi_2$.',
          '**Check.** $E_2 = (2 + \\tfrac12)\\hbar\\omega = \\tfrac52\\hbar\\omega$. In general $a_+a_-\\psi_n = n\\,\\psi_n$: the product $a_+a_-$ counts the rung, which is why it is called the number operator.'
        ],
        takeaway: 'Apply products of ladder operators right to left, one rung at a time, collecting a square root at each step. The two orders differ by exactly one, and $a_+a_-$ simply counts the rung.'
      },
      {
        title: 'Cooling a trapped ion down the ladder',
        prompt: 'A single ion oscillates in a trap at $f = 2.00$ MHz, so $\\omega = 2\\pi f$. It starts on rung $n = 5$, and laser cooling removes one quantum $\\hbar\\omega$ at a time. Express $\\hbar\\omega$ in electron volts and as a temperature $\\hbar\\omega/k_B$, find the energy that must be removed to reach the ground state, and say what remains. Use $h = 6.626\\times10^{-34}$ J·s $= 4.136\\times10^{-15}$ eV·s and $k_B = 1.381\\times10^{-23}$ J/K.',
        steps: [
          '**One rung.** $\\hbar\\omega = hf = (4.136\\times10^{-15}\\ \\text{eV·s})(2.00\\times10^{6}\\ \\text{s}^{-1}) = 8.27\\times10^{-9}$ eV.',
          '**As a temperature.** $\\hbar\\omega/k_B = (6.626\\times10^{-34})(2.00\\times10^{6})/(1.381\\times10^{-23})$ K $= 9.60\\times10^{-5}$ K $= 96\\ \\mu$K.',
          '**The starting energy.** $E_5 = (5 + \\tfrac12)\\hbar\\omega = 5.5 \\times 96\\ \\mu\\text{K} = 528\\ \\mu$K, in temperature units.',
          '**The steps.** Each step is one application of the lowering idea, $n \\to n - 1$, removing exactly $\\hbar\\omega$ because the rungs are equally spaced. Five steps take the ion from $n = 5$ to $n = 0$.',
          '**Energy removed.** $5\\hbar\\omega = 480\\ \\mu$K in temperature units, or $4.1\\times10^{-8}$ eV.',
          '**What remains.** The ground state keeps $E_0 = \\tfrac12\\hbar\\omega = 48\\ \\mu$K. No further step is possible, since $a_-\\psi_0 = 0$: the zero-point motion cannot be removed.'
        ],
        takeaway: 'Equal spacing makes oscillator bookkeeping simple: every step up or down is one $\\hbar\\omega$, and the floor is always $\\tfrac12\\hbar\\omega$, never zero.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Zero-point energy',
        prompt: 'A carbon monoxide molecule absorbs infrared light of wavelength $4.67\\ \\mu$m when its vibration jumps from $n = 0$ to $n = 1$. Treating the bond as a harmonic oscillator, find its zero-point energy in electron volts. Use $hc = 1239.8$ eV·nm.',
        answer: 0.13275, tol: 0.01, units: 'eV',
        hints: ['The jump from $n = 0$ to $n = 1$ costs exactly one rung, $\\hbar\\omega$.', 'Then $E_0 = \\tfrac12\\hbar\\omega$.'],
        solution: 'The photon energy is one rung: $\\hbar\\omega = hc/\\lambda = 1239.8\\ \\text{eV·nm}/4670\\ \\text{nm} = 0.2655$ eV. The zero-point energy is half of it, $E_0 = \\tfrac12\\hbar\\omega = 0.133$ eV. Even at absolute zero the bond keeps vibrating with this energy.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Counting rungs',
        prompt: 'What is $a_+a_-\\psi_4$?',
        choices: ['$4\\,\\psi_4$', '$5\\,\\psi_4$', '$2\\,\\psi_3$', '$\\sqrt{20}\\,\\psi_4$'],
        answer: 0,
        why: ['$a_-\\psi_4 = 2\\,\\psi_3$, then $a_+\\psi_3 = 2\\,\\psi_4$: the product is $4\\,\\psi_4$.', 'That is $a_-a_+\\psi_4$, the other order.', 'That is only the first step, $a_-\\psi_4$.', 'The square roots on the way down and back up are the same, $\\sqrt4$ twice, not $\\sqrt4\\sqrt5$.'],
        hints: ['Apply the operators right to left: $a_-$ first.'],
        solution: '$a_-\\psi_4 = \\sqrt4\\,\\psi_3 = 2\\,\\psi_3$, then $a_+(2\\psi_3) = 2\\sqrt4\\,\\psi_4 = 4\\,\\psi_4$. The product $a_+a_-$ counts the rung: $a_+a_-\\psi_n = n\\,\\psi_n$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Two steps up',
        prompt: 'The state $a_+a_+\\psi_1$, once normalized, is a stationary state. What is its energy, in units of $\\hbar\\omega$?',
        answer: 3.5, tol: 0.001,
        hints: ['Each $a_+$ climbs one rung. Which rung do you land on?'],
        solution: '$a_+\\psi_1 = \\sqrt2\\,\\psi_2$ and $a_+\\psi_2 = \\sqrt3\\,\\psi_3$, so $a_+a_+\\psi_1 = \\sqrt6\\,\\psi_3$. Normalized, it is $\\psi_3$, with energy $E_3 = (3 + \\tfrac12)\\hbar\\omega = 3.5\\,\\hbar\\omega$. The factor $\\sqrt6$ changes the size of the state, not its energy.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Ladder arithmetic',
        prompt: 'The state $a_-a_+a_+\\psi_2$ equals $C\\,\\psi_3$. Find $C$.',
        answer: 6.9282, tol: 0.002,
        hints: ['Work right to left: $a_+\\psi_2 = \\sqrt3\\,\\psi_3$.', 'Then $a_+\\psi_3 = \\sqrt4\\,\\psi_4$ and $a_-\\psi_4 = \\sqrt4\\,\\psi_3$.'],
        solution: '$a_+\\psi_2 = \\sqrt3\\,\\psi_3$, then $a_+\\psi_3 = 2\\,\\psi_4$, then $a_-\\psi_4 = 2\\,\\psi_3$. So $C = \\sqrt3 \\cdot 2 \\cdot 2 = 4\\sqrt3 \\approx 6.93$. Check the rungs: two steps up and one down is one step up, from $\\psi_2$ to $\\psi_3$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Raising a mixture',
        prompt: 'Apply $a_+$ to the normalized state $\\tfrac{1}{\\sqrt2}(\\psi_0 + \\psi_1)$. What is the squared norm, $\\int|\\Phi|^2\\,\\dd x$, of the result $\\Phi$?',
        answer: 1.5, tol: 0.001,
        hints: ['$a_+$ is linear: apply it to each term. $a_+\\psi_0 = \\psi_1$ and $a_+\\psi_1 = \\sqrt2\\,\\psi_2$.', 'The $\\psi_n$ are orthonormal, so the squared norm is the sum of the squared coefficients.'],
        solution: '$\\Phi = \\tfrac{1}{\\sqrt2}\\big(\\psi_1 + \\sqrt2\\,\\psi_2\\big)$. By orthonormality, $\\int|\\Phi|^2\\,\\dd x = \\tfrac12\\big(1^2 + (\\sqrt2)^2\\big) = \\tfrac32$. The norm grows because $a_+$ multiplies higher rungs by larger square roots.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A quantum drum',
        prompt: 'A tiny mechanical resonator vibrates at $f = 5.0$ GHz. At what temperature $T$ does the thermal energy $k_BT$ equal one rung, $\\hbar\\omega$? Give $T$ in kelvin. Use $h = 6.626\\times10^{-34}$ J·s and $k_B = 1.381\\times10^{-23}$ J/K.',
        answer: 0.2399, tol: 0.01, units: 'K',
        hints: ['$\\hbar\\omega = hf$.'],
        solution: '$T = \\hbar\\omega/k_B = hf/k_B = (6.626\\times10^{-34})(5.0\\times10^{9})/(1.381\\times10^{-23})$ K $= 0.24$ K. Well below this temperature the resonator is almost always on its bottom rung, which is why experiments that reach the mechanical ground state run at tens of millikelvin.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A quadratic times a Gaussian',
        prompt: 'Consider the state $\\phi(x) \\propto x^2\\,\\psi_0(x)$. Using $x = \\sqrt{\\hbar/2m\\omega}\\,(a_+ + a_-)$, which follows from adding the definitions of $a_\\pm$, write $\\phi$ in terms of $\\psi_0$ and $\\psi_2$, and find $\\langle\\hat H\\rangle$ in units of $\\hbar\\omega$.',
        answer: 1.8333, tol: 0.005,
        hints: ['$(a_+ + a_-)^2\\psi_0 = (a_+^2 + a_+a_- + a_-a_+ + a_-^2)\\psi_0$. Two of these terms vanish.', 'You should get $(a_+ + a_-)^2\\psi_0 = \\sqrt2\\,\\psi_2 + \\psi_0$.'],
        solution: 'Up to a constant, $\\phi \\propto (a_+ + a_-)^2\\psi_0 = a_+^2\\psi_0 + a_+a_-\\psi_0 + a_-a_+\\psi_0 + a_-^2\\psi_0$. Here $a_+^2\\psi_0 = a_+\\psi_1 = \\sqrt2\\,\\psi_2$, $a_+a_-\\psi_0 = 0$, $a_-a_+\\psi_0 = a_-\\psi_1 = \\psi_0$, and $a_-^2\\psi_0 = 0$. So $\\phi \\propto \\sqrt2\\,\\psi_2 + \\psi_0$, with squared norm $2 + 1 = 3$. The energy probabilities are $P(E_0) = \\tfrac13$ and $P(E_2) = \\tfrac23$, so $\\langle\\hat H\\rangle = \\tfrac13\\cdot\\tfrac12\\hbar\\omega + \\tfrac23\\cdot\\tfrac52\\hbar\\omega = \\tfrac{11}{6}\\hbar\\omega \\approx 1.83\\,\\hbar\\omega$. Only even rungs appear, because $x^2\\psi_0$ is an even function.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'No top rung',
        prompt: 'Show that $a_-\\psi = 0$ has exactly one normalizable solution up to a constant, while $a_+\\psi = 0$ has none. Explain what each fact means for the ladder of energies.',
        hints: ['$a_\\pm \\propto m\\omega x \\mp \\hbar\\,\\dd/\\dd x$. Each equation is first order, so it has a one-parameter family of solutions.', 'Solve $a_+\\psi = 0$ by separating variables, and check whether the solution can be normalized.'],
        solution: 'With $i\\hat p = \\hbar\\,\\dd/\\dd x$, $a_-\\psi = 0$ reads $\\hbar\\psi\' = -m\\omega x\\,\\psi$, a first-order equation whose solutions are $\\psi = Ae^{-m\\omega x^2/2\\hbar}$: one Gaussian, up to the constant $A$. Similarly $a_+\\psi = 0$ reads $\\hbar\\psi\' = +m\\omega x\\,\\psi$, so $\\psi = Ae^{+m\\omega x^2/2\\hbar}$, which grows without bound and cannot be normalized unless $A = 0$. Meaning: every downward chain of rungs must end at a state killed by $a_-$, and there is only one such state, so there is only one ladder and every stationary state lies on it. Applying $a_+$ never gives zero, so the ladder continues upward forever: $E_n = (n + \\tfrac12)\\hbar\\omega$ for every $n = 0, 1, 2, \\ldots$.'
      }
    ],
    keyIdeas: [
      'The ladder operators $a_\\pm = (m\\omega x \\mp i\\hat p)/\\sqrt{2\\hbar m\\omega}$ give $\\hat H = \\hbar\\omega(a_+a_- + \\tfrac12)$, and $\\comm{a_-}{a_+} = 1$.',
      'Acting on a stationary state of energy $E$, $a_+$ gives one of energy $E + \\hbar\\omega$ and $a_-$ one of energy $E - \\hbar\\omega$.',
      'Energies cannot be negative, so the ladder ends where $a_-\\psi_0 = 0$: a Gaussian with zero-point energy $\\tfrac12\\hbar\\omega$. Hence $E_n = (n + \\tfrac12)\\hbar\\omega$.',
      'Moving $a_-$ across an integral as $a_+$ gives the step sizes: $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$, $a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}$, and $\\psi_n = (a_+)^n\\psi_0/\\sqrt{n!}$.'
    ],
    equations: [
      { label: 'Ladder operators', tex: 'a_\\pm = \\frac{1}{\\sqrt{2\\hbar m\\omega}}\\big(m\\omega x \\mp i\\hat p\\big)' },
      { label: 'Hamiltonian and commutator', tex: '\\hat H = \\hbar\\omega\\big(a_+a_- + \\tfrac12\\big), \\qquad \\comm{a_-}{a_+} = 1' },
      { label: 'Oscillator energies', tex: 'E_n = \\big(n + \\tfrac12\\big)\\hbar\\omega' },
      { label: 'Ground state', tex: '\\psi_0 = \\Big(\\frac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}e^{-m\\omega x^2/2\\hbar}' },
      { label: 'Ladder steps', tex: 'a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}, \\quad a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}' }
    ],
    terms: [
      { term: 'Ladder operators', def: 'The raising and lowering operators $a_\\pm$, which turn a stationary state of energy $E$ into one of energy $E \\pm \\hbar\\omega$.' },
      { term: 'Raising operator', def: '$a_+ = (m\\omega x - i\\hat p)/\\sqrt{2\\hbar m\\omega}$, with $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$.' },
      { term: 'Lowering operator', def: '$a_- = (m\\omega x + i\\hat p)/\\sqrt{2\\hbar m\\omega}$, with $a_-\\psi_n = \\sqrt n\\,\\psi_{n-1}$ and $a_-\\psi_0 = 0$.' },
      { term: 'Zero-point energy', def: 'The lowest possible energy of a confined system: $\\tfrac12\\hbar\\omega$ for the oscillator, never zero.' },
      { term: 'Number operator', def: '$a_+a_-$, with $a_+a_-\\psi_n = n\\,\\psi_n$. It counts the rung, and $\\hat H = \\hbar\\omega(a_+a_- + \\tfrac12)$.' }
    ],
    further: [
      'The same ladder idea, with different operators, gives the allowed values of angular momentum in Lessons 4.9 and 4.10.'
    ]
  });

  // ======================================================================= 2.10
  QM.lesson({
    id: 'q2l10',
    title: 'Oscillator wave functions',
    hook: 'Hermite polynomials, node counts, and the approach to the classical picture.',
    objectives: [
      'Rewrite the ladder operators in the dimensionless position $\\xi = x/\\ell$, with $\\ell = \\sqrt{\\hbar/m\\omega}$, and build $\\psi_1$ and $\\psi_2$ from $\\psi_0$ by hand.',
      'Write $\\psi_n$ as a Hermite polynomial times a Gaussian, and state its number of nodes and its parity.',
      'Locate the classical turning points, and compare $|\\psi_n|^2$ with the classical density $1/\\pi\\sqrt{A^2 - x^2}$ at large $n$.',
      'Compute $\\langle x\\rangle_n$ and $\\langle x^2\\rangle_n$ by writing $x$ with ladder operators.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.10', title: 'Oscillator wave functions', sub: 'Building the states, reading their shapes, and finding the classical limit' },
        say: ['The last lesson found every energy of the oscillator, and a recipe for every state: start from the Gaussian and climb with a plus.', 'This lesson follows that recipe, reads off the shapes of the states, and watches them approach classical motion.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A natural unit of length', 'Climbing by hand: $\\psi_1$ and $\\psi_2$', 'Hermite polynomials, nodes, and parity', 'Past the turning points, and the classical limit', 'Averages from ladder operators'] },
        say: ['Here is the plan.', 'First, a natural unit of length that keeps the algebra clean.', 'Then we build the first two excited states by hand.', 'Then the general pattern: Hermite polynomials, nodes, and symmetry.', 'Then where the particle can be found, compared with a classical oscillator.', 'And finally, averages computed with ladder operators instead of integrals.'],
        hold: 1
      },
      {
        section: 'A natural length',
        show: {
          type: 'eq', title: 'Measuring position in natural units', size: 'sm',
          lines: [
            { tex: '\\ell = \\sqrt{\\frac{\\hbar}{m\\omega}}, \\qquad \\xi = \\frac{x}{\\ell}', note: 'a length built from $\\hbar$, $m$, and $\\omega$', at: 0 },
            { tex: 'm\\omega x = \\sqrt{\\hbar m\\omega}\\;\\xi, \\qquad i\\hat p = \\hbar\\dv{}{x} = \\sqrt{\\hbar m\\omega}\\,\\dv{}{\\xi}', note: 'since $\\dd/\\dd x = (1/\\ell)\\,\\dd/\\dd\\xi$', at: 1 },
            { tex: 'a_\\pm = \\frac{1}{\\sqrt2}\\Big(\\xi \\mp \\dv{}{\\xi}\\Big)', note: 'divide by $\\sqrt{2\\hbar m\\omega}$', at: 2, box: true },
            { tex: '\\psi_0 = C\\,e^{-\\xi^2/2}, \\qquad C = \\Big(\\frac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}', note: 'since $m\\omega x^2/\\hbar = \\xi^2$', at: 3 }
          ]
        },
        say: ['Every oscillator has a natural length, ell, the square root of h bar over m omega. Measure position in units of it, and call the result xi.', 'Then m omega x is the square root of h bar m omega, times xi. And i p, which is h bar d by d x, becomes the same square root, times d by d xi.', 'Divide by the square root of two h bar m omega, and the ladder operators become simple: one over root two, times xi minus or plus the derivative.', 'The ground state is a constant C times e to the minus xi squared over two.']
      },
      {
        section: 'Climbing by hand',
        show: {
          type: 'eq', title: 'The first excited state', size: 'sm',
          lines: [
            { tex: '\\psi_1 = a_+\\psi_0 = \\frac{1}{\\sqrt2}\\Big(\\xi - \\dv{}{\\xi}\\Big)\\,C\\,e^{-\\xi^2/2}', note: 'the step factor is $\\sqrt1$', at: 0 },
            { tex: '\\dv{}{\\xi}\\,e^{-\\xi^2/2} = -\\xi\\,e^{-\\xi^2/2}', note: 'chain rule', at: 1 },
            { tex: '\\psi_1 = \\frac{C}{\\sqrt2}\\,(\\xi + \\xi)\\,e^{-\\xi^2/2} = \\sqrt2\\,C\\,\\xi\\,e^{-\\xi^2/2}', note: 'odd, with one node at $\\xi = 0$', at: 2, box: true }
          ]
        },
        say: ['Now climb by hand. The first excited state is a plus acting on psi zero, and on the bottom rung the step factor is root one.', 'By the chain rule, the derivative of the Gaussian is minus xi times the Gaussian.', 'So xi minus d by d xi gives xi plus xi, which is two xi. Divided by root two, psi one is root two C, times xi, times the Gaussian: an odd function with a single node, at the center.']
      },
      {
        show: {
          type: 'eq', title: 'The second excited state', size: 'sm',
          lines: [
            { tex: '\\psi_2 = \\frac{1}{\\sqrt2}\\,a_+\\psi_1 = \\frac{1}{\\sqrt2}\\cdot\\frac{1}{\\sqrt2}\\Big(\\xi - \\dv{}{\\xi}\\Big)\\,\\sqrt2\\,C\\,\\xi\\,e^{-\\xi^2/2}', note: 'since $a_+\\psi_1 = \\sqrt2\\,\\psi_2$', at: 0 },
            { tex: '\\dv{}{\\xi}\\big(\\xi\\,e^{-\\xi^2/2}\\big) = (1 - \\xi^2)\\,e^{-\\xi^2/2}', note: 'product rule', at: 1 },
            { tex: '\\psi_2 = \\frac{C}{\\sqrt2}\\big(\\xi^2 - 1 + \\xi^2\\big)e^{-\\xi^2/2} = \\frac{C}{\\sqrt2}\\big(2\\xi^2 - 1\\big)e^{-\\xi^2/2}', note: 'even, with nodes at $\\xi = \\pm 1/\\sqrt2$', at: 2, box: true }
          ]
        },
        say: ['Climb once more. Now the step factor is root two, so psi two is a plus psi one, divided by root two.', 'This time we need the derivative of xi times the Gaussian. The product rule gives one minus xi squared, times the Gaussian.', 'Subtracting, xi squared minus one plus xi squared leaves two xi squared minus one. So psi two is an even quadratic times the Gaussian, with two nodes, at plus and minus one over root two.']
      },
      {
        section: 'The pattern',
        show: {
          type: 'eq', title: 'Hermite polynomials', size: 'sm',
          lines: [
            { tex: '\\psi_n(\\xi) = \\Big(\\frac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}\\frac{1}{\\sqrt{2^n\\,n!}}\\,H_n(\\xi)\\,e^{-\\xi^2/2}', at: 1, box: true },
            { tex: 'H_0 = 1, \\quad H_1 = 2\\xi, \\quad H_2 = 4\\xi^2 - 2, \\quad H_3 = 8\\xi^3 - 12\\xi', note: 'Lesson M4.6', at: 2 },
            { tex: 'H_{n+1} = 2\\xi\\,H_n - 2n\\,H_{n-1}', note: 'one recursion builds them all', at: 3 }
          ]
        },
        say: ['Each climb multiplies by xi and differentiates, so the polynomial in front of the Gaussian gains one degree per rung.', 'With the standard scaling, those polynomials are the Hermite polynomials, H sub n. Psi n is the constant C, over the square root of two to the n times n factorial, times H n of xi, times the Gaussian.', 'Here are the first four, which you met in lesson M four point six as power series that stop. Check: H two over root eight is two xi squared minus one, over root two, exactly what we built.', 'And one recursion builds the rest: H n plus one is two xi H n, minus two n H n minus one.']
      },
      {
        show: {
          type: 'canvas', title: 'Nodes and parity',
          draw(g, s) {
            const c = g.c, N = g.N;
            const F = g.frame(140, 140, 680, 470, [-5, 5], [0, 7.5]);
            hoLevels(g, F, 6, { levelAlpha: 0.6 });
            const aP = g.alpha(s, 1, 0.6);
            for (let n = 0; n <= 6; n++) {
              const a = g.U.ease((s.T - 0.4 * n) / 0.6);
              if (a <= 0) continue;
              const amp = 0.38 / Math.max(0.45, Math.abs(N.hoPsi(n, 0)) + 0.25);
              g.fn(F, x => n + 0.5 + 1.15 * amp * N.hoPsi(n, x), { color: c.sky, width: 2.5, alpha: a, upto: a });
              let prev = N.hoPsi(n, -6);
              for (let x = -6 + 0.01; x <= 6; x += 0.01) { const v = N.hoPsi(n, x); if (prev * v < 0) g.dot(F.X(x), F.Y(n + 0.5), { r: 4.5, color: c.gold, alpha: a }); prev = v; }
              g.text(n + (n === 1 ? ' node' : ' nodes'), F.x + F.w + 22, F.Y(n + 0.5), { font: 'mono', size: 17, color: c.fg2, alpha: a });
              g.text(n % 2 ? 'odd' : 'even', F.x + F.w + 150, F.Y(n + 0.5), { font: 'mono', size: 17, color: n % 2 ? c.coral : c.teal, alpha: a * aP });
            }
            g.dot(150, 645, { r: 6, color: c.gold });
            g.text('nodes', 164, 645, { size: 20, color: c.fg2 });
          }
        },
        say: ['Drawn on their energy levels, the states follow a clear pattern. Psi n has exactly n nodes, marked in gold.', 'And they alternate between even and odd. Psi n has the parity of n, because H n contains only even powers of xi or only odd powers.'],
        ask: { q: 'Which description fits $\\psi_6$?', choices: ['Even, with 6 nodes', 'Odd, with 6 nodes', 'Even, with 7 nodes', 'Odd, with 5 nodes'], answer: 0, explain: '$\\psi_6 \\propto H_6(\\xi)\\,e^{-\\xi^2/2}$. $H_6$ has degree 6, with only even powers of $\\xi$, and six real zeros. The Gaussian is even and never zero, so $\\psi_6$ is even with exactly 6 nodes.' }
      },
      {
        section: 'Past the turning points',
        show: {
          type: 'eq', title: 'Where a classical oscillator turns around', size: 'sm',
          lines: [
            { tex: '\\tfrac12m\\omega^2x^2 = E_n = \\big(n + \\tfrac12\\big)\\hbar\\omega', note: 'all the energy is potential at a turning point', at: 0 },
            { tex: 'x^2 = (2n + 1)\\,\\frac{\\hbar}{m\\omega} = (2n + 1)\\,\\ell^2', at: 1 },
            { tex: '\\xi_{\\text{turn}} = \\pm\\sqrt{2n + 1}', at: 2, box: true }
          ]
        },
        say: ['A classical oscillator with energy E n turns around where it momentarily stops, so all of its energy is potential: one half m omega squared x squared equals E n.', 'Solving for x squared gives two n plus one, times h bar over m omega, which is two n plus one times ell squared.', 'So in natural units the turning points sit at plus and minus the square root of two n plus one.']
      },
      {
        show: {
          type: 'canvas', title: 'Leaking past the turning points',
          draw(g, s) {
            const c = g.c, N = g.N;
            const F = g.frame(100, 150, 760, 470, [-4.6, 4.6], [0, 4.2]);
            const xs = []; for (let i = 0; i <= 500; i++) xs.push(-4.6 + 9.2 * i / 500);
            g.potential(F, xs, xs.map(x => 0.5 * x * x), { alpha: 0.45 });
            const a1 = g.alpha(s, 2, 0.8);
            [[0, 1 - a1], [2, a1]].forEach(([n, a]) => {
              if (a <= 0.01) return;
              const E = n + 0.5, A = Math.sqrt(2 * E), sc = 2.3;
              const inner = xs.map(x => (Math.abs(x) <= A ? E + sc * N.hoPsi(n, x) ** 2 : E)), outer = xs.map(x => (Math.abs(x) > A ? E + sc * N.hoPsi(n, x) ** 2 : E));
              g.ctx.globalAlpha = a;
              g.hline(F, E, { color: c.fg3, width: 1 });
              g.area(F, xs, inner, { base: E, color: c.purple, alpha: 0.4 });
              g.area(F, xs, outer, { base: E, color: c.coral, alpha: 0.8 });
              g.path(F, xs, xs.map(x => E + sc * N.hoPsi(n, x) ** 2), { color: c.fg, width: 2 });
              g.dot(F.X(-A), F.Y(E), { r: 7, color: c.coral }); g.dot(F.X(A), F.Y(E), { r: 7, color: c.coral });
              g.ctx.globalAlpha = 1;
              g.tex('lab' + n, '|\\psi_' + n + '|^2', F.X(-3.7), F.Y(E) - 40, { size: 26, color: c.fg, alpha: a });
            });
            g.md('t1', 'Coral dots: the turning points,', 900, 280, { size: 22, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('t1b', '\\xi = \\pm\\sqrt{2n + 1}', 900, 322, { size: 26, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('t2', 'Coral shading: where $V > E$, forbidden to a classical particle', 900, 430, { size: 22, color: c.coral, width: 320, anchor: 'w', alpha: g.alpha(s, 0) });
          }
        },
        say: ['Here is the ground state on its energy level. The coral dots are its turning points. Beyond them the potential energy exceeds the total energy, so a classical particle could never be there.', 'Yet the density spills past the dots, shaded in coral, and fades out like the Gaussian.', 'Every state does this. Here is psi two.'],
        ask: { q: 'A classical oscillator has the same energy as the ground state. Where does it spend most of its time?', choices: ['Near the center, where the potential is lowest', 'Near the turning points, where it moves slowest', 'Equally at every point between the turning points', 'Mostly beyond the turning points'], answer: 1, explain: 'A classical particle lingers where it moves slowly, so its density peaks at the turning points. The quantum ground state does the opposite: it peaks at the center. Agreement returns only at large $n$, as the next pictures show.' }
      },
      {
        section: 'The classical limit',
        show: {
          type: 'eq', title: 'How a classical oscillator spends its time', size: 'sm',
          lines: [
            { tex: 'x(t) = A\\cos\\omega t \\quad\\Longrightarrow\\quad |v| = \\omega\\sqrt{A^2 - x^2}', note: 'since $\\sin^2 = 1 - \\cos^2$', at: 0 },
            { tex: 'P_{\\text{cl}}(x)\\,\\dd x = \\frac{\\dd t}{T/2} = \\frac{\\dd x}{|v|\\,(\\pi/\\omega)}', note: 'the fraction of a half period spent in $\\dd x$', at: 1 },
            { tex: 'P_{\\text{cl}}(x) = \\frac{1}{\\pi\\sqrt{A^2 - x^2}}', note: 'smallest at the center, largest at the turning points', at: 2, box: true }
          ]
        },
        say: ['To compare fairly, ask how a classical oscillator spends its time. With x equal to A cosine omega t, the speed at position x is omega times the square root of A squared minus x squared.', 'In a half period, pi over omega, the particle sweeps once from one turning point to the other. The time it spends in a small interval d x is d x over the speed.', 'Dividing gives the classical density: one over pi times the square root of A squared minus x squared. It is lowest in the middle, where the particle moves fastest, and peaks at the turning points.']
      },
      {
        show: {
          type: 'canvas', title: 'Large n looks classical',
          draw(g, s) {
            const c = g.c, N = g.N;
            const t1 = s.cue >= 1 ? s.T - s.cues[1] : 0;
            const n = s.cue >= 1 ? Math.min(40, Math.floor(t1 * 3)) : 0;
            const A = Math.sqrt(2 * n + 1), L = 10;
            const F = g.frame(130, 200, 1020, 380, [-L, L], [0, 0.62]);
            g.grid(F, { yticks: [0], xticks: [-8, -4, 0, 4, 8] });
            g.fn(F, x => { const p = N.hoPsi(n, x); return p * p; }, { color: c.purple, width: 2, fill: true, fillAlpha: 0.3, n: 1400 });
            g.fn(F, x => (Math.abs(x) < A * 0.999 ? 1 / (PI * Math.sqrt(A * A - x * x)) : NaN), { color: c.gold, width: 3, from: -A * 0.999, to: A * 0.999, n: 900 });
            g.vline(F, A, { color: c.coral, width: 1.5, y0: 0, y1: 0.6 }); g.vline(F, -A, { color: c.coral, width: 1.5, y0: 0, y1: 0.6 });
            g.text('n = ' + n, F.x, 158, { font: 'mono', size: 26, color: c.fg });
            g.rect(500, 150, 16, 16, { fill: c.purple });
            g.md('qd', '$|\\psi_n(\\xi)|^2$', 526, 158, { size: 24, color: c.fg2, anchor: 'w' });
            g.rect(720, 150, 16, 16, { fill: c.gold });
            g.md('cl', 'classical $\\;P_{\\text{cl}} = \\dfrac{1}{\\pi\\sqrt{A^2 - \\xi^2}}$', 746, 158, { size: 24, color: c.fg2, anchor: 'w' });
            g.md('cap', 'Coral lines: the classical turning points, $\\xi = \\pm\\sqrt{2n+1}$, at the same energy.', 640, 640, { size: 22, color: c.fg2 });
          }
        },
        say: ['Now compare them. The gold curve is the classical density at the same energy, and the purple curve is the quantum density.', 'Let n grow. At small n the two disagree completely. As n rises, the quantum density wiggles faster and faster, and its average settles onto the classical curve, peaks at the turning points and all. This is the correspondence principle at work.']
      },
      {
        section: 'Averages',
        show: {
          type: 'eq', title: 'Position, written with ladder operators', size: 'sm',
          lines: [
            { tex: 'a_+ + a_- = \\frac{1}{\\sqrt2}\\big(2\\xi\\big) = \\sqrt2\\,\\xi \\quad\\Longrightarrow\\quad x = \\frac{\\ell}{\\sqrt2}\\,\\big(a_+ + a_-\\big)', note: 'the derivatives cancel', at: 0 },
            { tex: '\\langle x\\rangle_n = \\frac{\\ell}{\\sqrt2}\\int\\psi_n\\big(\\sqrt{n+1}\\,\\psi_{n+1} + \\sqrt n\\,\\psi_{n-1}\\big)\\dd x = 0', note: 'different rungs are orthogonal', at: 1 },
            { tex: 'x^2 = \\frac{\\ell^2}{2}\\big(a_+^2 + a_+a_- + a_-a_+ + a_-^2\\big)', note: 'square, keeping the order of each product', at: 2 }
          ]
        },
        say: ['Averages need no integrals of Gaussians at all. Add the two ladder operators: the derivatives cancel, leaving root two xi. So x is ell over root two, times a plus plus a minus.', 'Acting on psi n, x makes a mixture of psi n plus one and psi n minus one, and both are orthogonal to psi n. So the average position is zero, as the symmetry of every state demands.', 'For x squared, square the sum, keeping the order in each product. Four terms appear.']
      },
      {
        show: {
          type: 'eq', title: 'The average of $x^2$', size: 'sm',
          lines: [
            { tex: '\\int\\psi_n\\,a_\\pm^2\\,\\psi_n\\,\\dd x = 0', note: 'two rungs up or down: orthogonal', at: 0 },
            { tex: 'a_+a_-\\psi_n = n\\,\\psi_n, \\qquad a_-a_+\\psi_n = (n+1)\\,\\psi_n', note: 'Lesson 2.9', at: 1 },
            { tex: '\\langle x^2\\rangle_n = \\frac{\\ell^2}{2}\\,(2n + 1) = \\Big(n + \\frac12\\Big)\\frac{\\hbar}{m\\omega}', at: 2, box: true },
            { tex: '\\langle V\\rangle_n = \\tfrac12m\\omega^2\\langle x^2\\rangle_n = \\tfrac12\\big(n + \\tfrac12\\big)\\hbar\\omega = \\tfrac12E_n', at: 3 }
          ]
        },
        say: ['The terms with a plus squared and a minus squared move psi n up or down two rungs, so their averages vanish.', 'The two middle terms stay on the rung: a plus a minus gives n, and a minus a plus gives n plus one.', 'So the average of x squared is ell squared over two, times two n plus one, which is n plus one half, times h bar over m omega.', 'Multiply by one half m omega squared: the average potential energy is exactly half of E n. In words: in every stationary state, the energy is shared equally between kinetic and potential.'],
        hold: 1.2
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'With $\\xi = x/\\ell$ and $\\ell = \\sqrt{\\hbar/m\\omega}$: $\\;a_\\pm = (\\xi \\mp \\dd/\\dd\\xi)/\\sqrt2$.',
            '$\\psi_n$ is a Hermite polynomial of degree $n$ times $e^{-\\xi^2/2}$: $n$ nodes, parity $(-1)^n$.',
            'The states leak past the turning points $\\xi = \\pm\\sqrt{2n+1}$; at large $n$ they approach $P_{\\text{cl}} = 1/\\pi\\sqrt{A^2 - x^2}$.',
            '$\\langle x\\rangle_n = 0$ and $\\langle x^2\\rangle_n = (n + \\tfrac12)\\hbar/m\\omega$, so $\\langle V\\rangle_n = \\tfrac12E_n$.'
          ]
        },
        say: ['To recap.', 'In the natural length ell, the ladder operators are xi minus or plus a derivative, over root two.', 'Climbing from the Gaussian gives Hermite polynomials times the Gaussian, with n nodes and alternating parity.', 'The states leak past the classical turning points, and at large n they settle onto the classical density.', 'With x written in ladder operators, averages become counting, and the potential energy carries exactly half of E n. Next: a special mixture of all these states that moves like a classical oscillator.']
      }
    ],
    explore: [
      {
        sim: 'q2bClassical', title: 'Quantum and classical densities',
        config: { n: 10 },
        intro: 'The density $|\\psi_n(\\xi)|^2$ (purple) and the classical density at the same energy (gold), in units with $\\hbar = m = \\omega = 1$. The coral regions lie beyond the turning points, where a classical particle cannot go. **Locally averaged** smooths the quantum density over one wavelength at the center.',
        tasks: [
          'Step from $n = 0$ to $n = 5$ and read the node count each time. Then predict the number of nodes for $n = 37$ and check.',
          'At $n = 10$, compare the height of the quantum density at its peaks near $\\xi = 0$ with the classical curve there. Roughly what factor separates them? Problem 8 explains it.',
          'Turn on **Locally averaged** and raise $n$ from 5 to 60. Describe how the averaged curve and the classical curve come together.',
          'Watch the readout for the probability beyond the turning points as $n$ grows. Does it vanish, and how fast does it shrink?',
          'Check the readout $\\langle\\xi^2\\rangle$ against $n + \\tfrac12$ for three values of $n$.'
        ]
      },
      {
        sim: 'eigenstates', title: 'The oscillator states on their levels',
        config: { preset: 'harmonic', presets: ['harmonic'], count: 8, zeroBased: true, show: 'prob' },
        intro: 'The densities of the oscillator states, drawn on their levels, with $\\hbar = m = \\omega = 1$ and $n$ counted from 0.',
        tasks: [
          'Find the classical turning points of the ground state, $\\xi = \\pm1$, on the plot. Does the density stop there?',
          'Switch the drawing to $\\psi_n$ and check the parity of each state against $(-1)^n$.'
        ]
      }
    ],
    examples: [
      {
        title: 'A trapped ion in real units',
        prompt: 'A beryllium-9 ion, of mass $1.497\\times10^{-26}$ kg, oscillates in a trap at $f = 3.00$ MHz. Find its natural length $\\ell$, the standard deviation of its position in the ground state, and the classical turning point at $n = 10$. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        steps: [
          '**Angular frequency.** $\\omega = 2\\pi f = 1.885\\times10^7\\ \\text{s}^{-1}$.',
          '**Natural length.** $\\ell = \\sqrt{\\hbar/m\\omega} = \\sqrt{(1.055\\times10^{-34})/((1.497\\times10^{-26})(1.885\\times10^7))}$ m $= 1.93\\times10^{-8}$ m $= 19.3$ nm.',
          '**The ground-state density.** $|\\psi_0|^2 \\propto e^{-\\xi^2} = e^{-x^2/\\ell^2}$. Matching $e^{-x^2/2\\sigma^2}$ (Lesson M2.4) gives $2\\sigma^2 = \\ell^2$.',
          '**Ground-state spread.** $\\sigma_x = \\ell/\\sqrt2 = 13.7$ nm. Check with the lecture: $\\langle x^2\\rangle_0 = \\tfrac12\\ell^2$, so $\\sigma_x = \\ell/\\sqrt2$, the same.',
          '**Turning point at $n = 10$.** $\\xi_{\\text{turn}} = \\sqrt{2\\cdot10 + 1} = \\sqrt{21} = 4.58$, so $x_{\\text{turn}} = 4.58\\,\\ell = 88.6$ nm.',
          '**Interpretation.** Even ten quanta up, the ion stays within about 90 nm of the center, a fraction of the wavelength of the light used to cool it. The amplitude grows only as the square root of the energy.'
        ],
        takeaway: 'Every oscillator length comes from $\\ell = \\sqrt{\\hbar/m\\omega}$: the ground state has $\\sigma_x = \\ell/\\sqrt2$, and the turning point of level $n$ is $\\sqrt{2n+1}\\,\\ell$.'
      },
      {
        title: 'How far apart are the nodes?',
        prompt: 'Find the nodes of $\\psi_4$ and its classical turning points. Then show that neighboring nodes sit about half a local wavelength apart, where the local wavelength is set by the classical momentum at each point.',
        steps: [
          '**The polynomial.** The recursion with $n = 3$ gives $H_4 = 2\\xi H_3 - 6H_2 = 2\\xi(8\\xi^3 - 12\\xi) - 6(4\\xi^2 - 2) = 16\\xi^4 - 48\\xi^2 + 12$, the polynomial Lesson M4.6 built from a series.',
          '**The nodes.** Lesson M4.6 found its zeros by setting $u = \\xi^2$: $16u^2 - 48u + 12 = 0$ gives $u = \\tfrac{3 \\pm \\sqrt6}{2}$, so $\\xi = \\pm0.525$ and $\\xi = \\pm1.651$. Four nodes, placed symmetrically because $\\psi_4$ is even.',
          '**The turning points.** $\\xi_{\\text{turn}} = \\pm\\sqrt{2\\cdot4 + 1} = \\pm3$. All four nodes lie inside.',
          '**A local wave number.** In natural units $\\hat H = \\tfrac12\\hbar\\omega\\big(-\\dd^2/\\dd\\xi^2 + \\xi^2\\big)$, so $\\hat H\\psi = (n + \\tfrac12)\\hbar\\omega\\,\\psi$ becomes $\\psi\'\' = -(2n + 1 - \\xi^2)\\,\\psi$. Where the bracket is positive, this looks locally like $\\psi\'\' = -k^2\\psi$ of Lesson M4.2, with $k(\\xi) = \\sqrt{2n + 1 - \\xi^2} = \\sqrt{9 - \\xi^2}$. Such a wave crosses zero every half wavelength, $\\pi/k$.',
          '**At the center.** $k(0) = 3$, so $\\pi/k = 1.047$. The two central nodes are $2 \\times 0.525 = 1.050$ apart.',
          '**Further out.** Midway between $0.525$ and $1.651$, at $\\xi = 1.09$, $k = \\sqrt{9 - 1.19} = 2.80$ and $\\pi/k = 1.12$. The actual spacing is $1.651 - 0.525 = 1.126$. The nodes spread out where $k$ shrinks.',
          '**What $k$ means.** A classical oscillator with this energy has momentum $\\sqrt{2m(E - V)} = (\\hbar/\\ell)\\sqrt{2n + 1 - \\xi^2}$ at $\\xi$. So $k$ is the classical momentum in units of $\\hbar/\\ell$, and the local wavelength is the de Broglie wavelength $h/p$: long where the classical particle moves slowly.',
          '**Beyond the turning points.** There $2n + 1 - \\xi^2 < 0$, so $\\psi\'\'/\\psi > 0$ and $\\psi$ curves away from the axis. A function that curves away from the axis and still decays to zero far away cannot cross zero, so no node lies beyond $\\pm3$.'
        ],
        takeaway: 'Between the turning points a stationary state oscillates with the local wave number $k = \\sqrt{2n + 1 - \\xi^2}$, so its nodes sit about half a local wavelength apart and spread out where the classical particle slows down. Beyond the turning points there are no nodes at all.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Shape',
        prompt: 'Which description fits $\\psi_5$?',
        choices: ['Even, with 5 nodes', 'Odd, with 5 nodes', 'Odd, with 6 nodes', 'Even, with 4 nodes'],
        answer: 1,
        why: ['Parity is $(-1)^n$, so $n = 5$ is odd.', '$H_5$ has degree 5 and only odd powers of $\\xi$: five zeros, odd parity.', 'The node count equals $n$, not $n + 1$.', 'That describes $\\psi_4$.'],
        hints: ['$\\psi_n$ is $H_n(\\xi)$ times an even Gaussian that is never zero.'],
        solution: '$\\psi_5 \\propto H_5(\\xi)e^{-\\xi^2/2}$. The Gaussian is even and positive, so nodes and parity come from $H_5$: five real zeros (one of them at $\\xi = 0$) and odd parity.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Turning point',
        prompt: 'An oscillator has natural length $\\ell = 20$ nm. How far from the center is the classical turning point of the $n = 12$ state, in nanometers?',
        answer: 100, tol: 0.005, units: 'nm',
        hints: ['$\\xi_{\\text{turn}} = \\sqrt{2n + 1}$, and $x = \\xi\\,\\ell$.'],
        solution: '$\\xi_{\\text{turn}} = \\sqrt{25} = 5$, so $x_{\\text{turn}} = 5\\ell = 100$ nm. The amplitude grows only as the square root of $2n + 1$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Natural length',
        prompt: 'An electron in a semiconductor quantum dot is confined by a parabolic potential with level spacing $\\hbar\\omega = 10.0$ meV. Find the natural length $\\ell = \\sqrt{\\hbar/m\\omega}$ in nanometers, using the free-electron mass. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 2.760, tol: 0.01, units: 'nm',
        hints: ['Multiply top and bottom by $c$: $\\ell = \\sqrt{\\hbar^2/m\\hbar\\omega} = \\hbar c/\\sqrt{(mc^2)(\\hbar\\omega)}$.'],
        solution: '$\\ell = \\dfrac{\\hbar c}{\\sqrt{(mc^2)(\\hbar\\omega)}} = \\dfrac{197.3\\ \\text{eV·nm}}{\\sqrt{(0.511\\times10^6\\ \\text{eV})(0.0100\\ \\text{eV})}} = \\dfrac{197.3}{71.5}$ nm $= 2.76$ nm. (In a real dot the electron’s effective mass is smaller, which makes $\\ell$ larger.)'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Where psi one peaks',
        prompt: 'At what positive value of $\\xi$ is the density $|\\psi_1|^2 \\propto \\xi^2e^{-\\xi^2}$ largest?',
        answer: 1, tol: 0.005,
        hints: ['Differentiate $\\xi^2e^{-\\xi^2}$ and set the result to zero.'],
        solution: '$\\dv{}{\\xi}\\big(\\xi^2e^{-\\xi^2}\\big) = (2\\xi - 2\\xi^3)e^{-\\xi^2} = 2\\xi(1 - \\xi^2)e^{-\\xi^2}$, which vanishes at $\\xi = 1$ (and at the node, $\\xi = 0$). The peaks sit at $\\xi = \\pm1$, inside the turning points $\\pm\\sqrt3 \\approx \\pm1.73$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Check a state',
        prompt: 'In natural units, $\\hat H = \\tfrac12\\hbar\\omega\\big(-\\dd^2/\\dd\\xi^2 + \\xi^2\\big)$. Apply it to $f(\\xi) = (2\\xi^3 - 3\\xi)\\,e^{-\\xi^2/2}$ and show that $f$ is a stationary state. What is its energy, in units of $\\hbar\\omega$?',
        answer: 3.5, tol: 0.001,
        hints: ['First derivative: $f\' = (-2\\xi^4 + 9\\xi^2 - 3)\\,e^{-\\xi^2/2}$.', 'Second derivative: $f\'\' = (2\\xi^5 - 17\\xi^3 + 21\\xi)\\,e^{-\\xi^2/2}$. Now form $-f\'\' + \\xi^2f$.'],
        solution: '$f\' = (6\\xi^2 - 3)e^{-\\xi^2/2} - \\xi(2\\xi^3 - 3\\xi)e^{-\\xi^2/2} = (-2\\xi^4 + 9\\xi^2 - 3)e^{-\\xi^2/2}$. Differentiating again, $f\'\' = (-8\\xi^3 + 18\\xi)e^{-\\xi^2/2} - \\xi(-2\\xi^4 + 9\\xi^2 - 3)e^{-\\xi^2/2} = (2\\xi^5 - 17\\xi^3 + 21\\xi)e^{-\\xi^2/2}$. Then $-f\'\' + \\xi^2f = (-2\\xi^5 + 17\\xi^3 - 21\\xi + 2\\xi^5 - 3\\xi^3)e^{-\\xi^2/2} = (14\\xi^3 - 21\\xi)e^{-\\xi^2/2} = 7f$. So $\\hat Hf = \\tfrac72\\hbar\\omega\\,f$: a stationary state with $E = 3.5\\,\\hbar\\omega = E_3$. Indeed $2\\xi^3 - 3\\xi = \\tfrac14H_3$, so $f$ is a multiple of $\\psi_3$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A mixture',
        prompt: 'An oscillator is in $\\tfrac{1}{\\sqrt2}(\\psi_1 + \\psi_3)$ at $t = 0$. Using $x = \\tfrac{\\ell}{\\sqrt2}(a_+ + a_-)$, find $\\langle x^2\\rangle$ in units of $\\ell^2$.',
        answer: 3.7247, tol: 0.005,
        hints: ['$\\langle x^2\\rangle = \\tfrac{\\ell^2}{2}\\langle(a_+ + a_-)^2\\rangle$. The diagonal pieces give $2n + 1$ for each state.', 'The cross pieces come from $a_-^2\\psi_3 = \\sqrt3\\sqrt2\\,\\psi_1$ and $a_+^2\\psi_1 = \\sqrt2\\sqrt3\\,\\psi_3$.'],
        solution: 'Write $\\Psi = \\tfrac{1}{\\sqrt2}(\\psi_1 + \\psi_3)$. Then $\\langle(a_+ + a_-)^2\\rangle = \\tfrac12\\big[(2\\cdot1 + 1) + (2\\cdot3 + 1) + \\int\\psi_1(a_+ + a_-)^2\\psi_3\\,\\dd x + \\int\\psi_3(a_+ + a_-)^2\\psi_1\\,\\dd x\\big]$. In the first cross integral only $a_-^2\\psi_3 = \\sqrt6\\,\\psi_1$ survives, and in the second only $a_+^2\\psi_1 = \\sqrt6\\,\\psi_3$. So $\\langle(a_+ + a_-)^2\\rangle = \\tfrac12(3 + 7 + 2\\sqrt6) = 5 + \\sqrt6$, and $\\langle x^2\\rangle = \\tfrac{\\ell^2}{2}(5 + \\sqrt6) = 3.72\\,\\ell^2$. The cross terms carry the time dependence, at the gap $E_3 - E_1 = 2\\hbar\\omega$, so this packet breathes at twice the oscillator frequency.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'A shaking molecule',
        prompt: 'Model the bond of a hydrogen molecule as an oscillator with $\\hbar\\omega = 0.546$ eV and reduced mass $\\mu c^2 = 469.5$ MeV. Find the standard deviation of the bond length in the ground state, in picometers. Use $\\hbar c = 197.3$ eV·nm.',
        answer: 8.715, tol: 0.01, units: 'pm',
        hints: ['$\\ell = \\hbar c/\\sqrt{(\\mu c^2)(\\hbar\\omega)}$, and the ground state has $\\sigma_x = \\ell/\\sqrt2$.'],
        solution: '$\\ell = \\dfrac{197.3\\ \\text{eV·nm}}{\\sqrt{(469.5\\times10^6\\ \\text{eV})(0.546\\ \\text{eV})}} = \\dfrac{197.3}{1.601\\times10^4}$ nm $= 0.01232$ nm $= 12.32$ pm, so $\\sigma_x = \\ell/\\sqrt2 = 8.7$ pm. The bond is about 74 pm long, so even at absolute zero its length jitters by about twelve percent.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Twice the classical value',
        prompt: 'For even $n$, the density at the center is $|\\psi_n(0)|^2 = \\dfrac{1}{\\sqrt\\pi\\,\\ell}\\binom{n}{n/2}\\dfrac{1}{2^n}$. For $n = 20$, compute the ratio of $|\\psi_{20}(0)|^2$ to the classical density at the center, $P_{\\text{cl}}(0) = 1/(\\pi A)$ with $A = \\sqrt{2n+1}\\,\\ell$.',
        answer: 2.0, tol: 0.005,
        hints: ['$\\binom{20}{10} = 184756$ and $2^{20} = 1048576$.', 'The factors of $\\ell$ cancel in the ratio.'],
        solution: 'In units of $1/\\ell$: $|\\psi_{20}(0)|^2 = \\dfrac{184756}{1048576\\sqrt\\pi} = \\dfrac{0.17620}{1.77245} = 0.09941$, and $P_{\\text{cl}}(0) = \\dfrac{1}{\\pi\\sqrt{41}} = 0.04971$. The ratio is $2.00$. The quantum density wiggles between zero at its nodes and about twice the classical value at its peaks, so its local average, half of the peak value, matches the classical density. That is the correspondence principle, made quantitative. (The formula itself follows from the recursion at $\\xi = 0$, where $H_n(0) = -2(n - 1)H_{n-2}(0)$.)'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Hermite from the ladder',
        prompt: 'Write $\\psi_n = c_n\\,H_n(\\xi)\\,e^{-\\xi^2/2}$ with $c_n = (m\\omega/\\pi\\hbar)^{1/4}/\\sqrt{2^nn!}$. Show that $a_+\\psi_n = \\sqrt{n+1}\\,\\psi_{n+1}$ requires $H_{n+1} = 2\\xi H_n - \\dv{H_n}{\\xi}$, and check this for $n = 2$.',
        hints: ['Apply $a_+ = \\tfrac{1}{\\sqrt2}(\\xi - \\dd/\\dd\\xi)$ to $H_ne^{-\\xi^2/2}$, using the product rule on the derivative.', 'Show that $\\sqrt{n+1}\\,c_{n+1} = c_n/\\sqrt2$.'],
        solution: 'With the product rule, $\\big(\\xi - \\tfrac{\\dd}{\\dd\\xi}\\big)\\big(H_ne^{-\\xi^2/2}\\big) = \\xi H_ne^{-\\xi^2/2} - H_n\'e^{-\\xi^2/2} + \\xi H_ne^{-\\xi^2/2} = (2\\xi H_n - H_n\')e^{-\\xi^2/2}$. So $a_+\\psi_n = \\tfrac{c_n}{\\sqrt2}(2\\xi H_n - H_n\')e^{-\\xi^2/2}$. On the other side, $\\sqrt{n+1}\\,c_{n+1} = \\sqrt{n+1}\\,\\dfrac{c_n}{\\sqrt{2(n+1)}} = \\dfrac{c_n}{\\sqrt2}$, so $\\sqrt{n+1}\\,\\psi_{n+1} = \\tfrac{c_n}{\\sqrt2}H_{n+1}e^{-\\xi^2/2}$. Comparing the two, $H_{n+1} = 2\\xi H_n - H_n\'$. Check with $n = 2$: $2\\xi(4\\xi^2 - 2) - 8\\xi = 8\\xi^3 - 12\\xi = H_3$. Combined with the recursion of the lecture, this also gives $H_n\' = 2nH_{n-1}$.'
      }
    ],
    keyIdeas: [
      'In the natural length $\\ell = \\sqrt{\\hbar/m\\omega}$, with $\\xi = x/\\ell$, the ladder operators are $a_\\pm = (\\xi \\mp \\dd/\\dd\\xi)/\\sqrt2$.',
      'Climbing from the Gaussian gives $\\psi_n = (m\\omega/\\pi\\hbar)^{1/4}H_n(\\xi)e^{-\\xi^2/2}/\\sqrt{2^nn!}$: $n$ nodes, all inside the turning points, and parity $(-1)^n$.',
      'Every state spills past the classical turning points $\\xi = \\pm\\sqrt{2n+1}$. At large $n$ the locally averaged density approaches the classical $1/\\pi\\sqrt{A^2 - x^2}$.',
      'Writing $x = \\tfrac{\\ell}{\\sqrt2}(a_+ + a_-)$ turns averages into counting: $\\langle x\\rangle_n = 0$, $\\langle x^2\\rangle_n = (n + \\tfrac12)\\hbar/m\\omega$, and $\\langle V\\rangle_n = \\tfrac12E_n$.'
    ],
    equations: [
      { label: 'Natural length', tex: '\\ell = \\sqrt{\\frac{\\hbar}{m\\omega}}, \\qquad \\xi = \\frac{x}{\\ell}' },
      { label: 'Oscillator states', tex: '\\psi_n = \\Big(\\frac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}\\frac{1}{\\sqrt{2^nn!}}\\,H_n(\\xi)\\,e^{-\\xi^2/2}' },
      { label: 'Hermite recursion', tex: 'H_{n+1} = 2\\xi H_n - 2nH_{n-1}' },
      { label: 'Classical density', tex: 'P_{\\text{cl}}(x) = \\frac{1}{\\pi\\sqrt{A^2 - x^2}}' },
      { label: 'Spread of a stationary state', tex: '\\langle x^2\\rangle_n = \\Big(n + \\frac12\\Big)\\frac{\\hbar}{m\\omega}' }
    ],
    terms: [
      { term: 'Natural length', def: 'The length $\\ell = \\sqrt{\\hbar/m\\omega}$ set by the oscillator. The ground state has $\\sigma_x = \\ell/\\sqrt2$.' },
      { term: 'Hermite polynomials', def: 'The polynomials $H_n(\\xi)$ with $H_0 = 1$, $H_1 = 2\\xi$, and $H_{n+1} = 2\\xi H_n - 2nH_{n-1}$. Times $e^{-\\xi^2/2}$ they give the oscillator states.' },
      { term: 'Parity', def: 'Whether a function is even, $f(-\\xi) = f(\\xi)$, or odd, $f(-\\xi) = -f(\\xi)$. The oscillator state $\\psi_n$ has parity $(-1)^n$.' },
      { term: 'Classical turning point', def: 'A point where $V(x) = E$, so a classical particle stops and reverses. For the oscillator, $\\xi = \\pm\\sqrt{2n+1}$.' },
      { term: 'Correspondence principle', def: 'The requirement that quantum predictions approach classical ones in the limit of large quantum numbers.' }
    ],
    further: [
      'Lesson 2.18 explains, through the shooting method, why a wave function curves away from the axis beyond a turning point and toward it inside.'
    ]
  });

  // ======================================================================= 2.11
  // Poisson probabilities e^(−m) mⁿ/n!, computed with logarithms
  const poisson = (m, n) => { let lp = -m + n * Math.log(m); for (let k = 2; k <= n; k++) lp -= Math.log(k); return Math.exp(lp); };

  QM.lesson({
    id: 'q2l11',
    title: 'Coherent states',
    hook: 'A special superposition that swings like a classical oscillator and never spreads.',
    objectives: [
      'Find the eigenstates of the lowering operator by expanding in the $\\psi_n$, and normalize them with the series for $e^u$.',
      'Show that a coherent state stays coherent in time, with $\\alpha(t) = \\alpha\\,e^{-i\\omega t}$.',
      'Compute $\\langle x\\rangle(t)$, $\\langle p\\rangle(t)$, and $\\sigma_x$ for a coherent state with ladder operators, and explain why its center moves classically.',
      'Use the Poisson weights $P(n) = e^{-|\\alpha|^2}|\\alpha|^{2n}/n!$, with mean $|\\alpha|^2$, and explain the classical limit.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.11', title: 'Coherent states', sub: 'The quantum state that moves most like a mass on a spring' },
        say: ['A single oscillator state never moves, and most mixtures change shape as they go.', 'This lesson builds one special mixture that swings back and forth exactly like a classical oscillator, and never spreads at all.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['An eigenstate of the lowering operator', 'Its coefficients, and the Poisson weights', 'Letting time run', 'A center that swings, a width that stays fixed', 'Why the center is classical, and the classical limit'] },
        say: ['Here is the plan.', 'First, a state that the lowering operator only multiplies by a number.', 'Then its coefficients, and the probability of each energy.', 'Then let time run, and see what happens to it.', 'Then where it is, and how wide, at every moment.', 'And finally, why its center moves classically, and how it becomes everyday motion.'],
        hold: 1
      },
      {
        section: 'An eigenstate of a minus',
        show: {
          type: 'eq', title: 'An eigenstate of the lowering operator', size: 'sm',
          lines: [
            { tex: 'a_-\\,\\Phi_\\alpha = \\alpha\\,\\Phi_\\alpha, \\qquad \\alpha \\text{ any complex number}', at: 0 },
            { tex: '\\Phi_\\alpha = \\sum_{n=0}^{\\infty} c_n\\,\\psi_n', note: 'expand on the ladder, Lesson 2.9', at: 1 },
            { tex: 'a_-\\Phi_\\alpha = \\sum_{n=1}^{\\infty}c_n\\sqrt n\\;\\psi_{n-1} = \\sum_{n=0}^{\\infty}c_{n+1}\\sqrt{n+1}\\;\\psi_n', note: 'apply $a_-$, then shift the index', at: 2 },
            { tex: 'c_{n+1}\\sqrt{n+1} = \\alpha\\,c_n', note: 'match the coefficient of each $\\psi_n$', at: 3, box: true }
          ]
        },
        say: ['Look for a state that the lowering operator simply multiplies by a number, alpha, which may be any complex number.', 'Expand the unknown state on the ladder of oscillator states, with coefficients c sub n still to be found.', 'Apply a minus term by term: each psi n becomes root n times psi n minus one. Then shift the counting by one, so each term is labeled by the state it lands on.', 'Now both sides are sums over the same orthonormal states, so their coefficients must match one by one: c n plus one, times root n plus one, equals alpha c n.']
      },
      {
        show: {
          type: 'eq', title: 'The coefficients, and normalization', size: 'sm',
          lines: [
            { tex: 'c_1 = \\alpha\\,c_0, \\qquad c_2 = \\frac{\\alpha}{\\sqrt2}\\,c_1 = \\frac{\\alpha^2}{\\sqrt{2!}}\\,c_0, \\qquad c_3 = \\frac{\\alpha}{\\sqrt3}\\,c_2 = \\frac{\\alpha^3}{\\sqrt{3!}}\\,c_0', at: 0 },
            { tex: 'c_n = \\frac{\\alpha^n}{\\sqrt{n!}}\\,c_0', at: 1 },
            { tex: '\\sum_n|c_n|^2 = |c_0|^2\\sum_{n=0}^{\\infty}\\frac{\\big(|\\alpha|^2\\big)^n}{n!} = |c_0|^2\\,e^{|\\alpha|^2} = 1', note: 'the Taylor series of $e^u$, with $u = |\\alpha|^2$', at: 2 },
            { tex: '\\Phi_\\alpha = e^{-|\\alpha|^2/2}\\sum_{n=0}^{\\infty}\\frac{\\alpha^n}{\\sqrt{n!}}\\,\\psi_n', note: 'a coherent state', at: 3, box: true }
          ]
        },
        say: ['Run the rule up the ladder. c one is alpha c zero; c two is alpha over root two times c one, so alpha squared over root two factorial, times c zero; and so on.', 'The pattern: c n is alpha to the n, over the square root of n factorial, times c zero.', 'Normalize. The squared sizes add up to c zero squared, times the sum of the size of alpha squared to the n, over n factorial. That is the Taylor series of the exponential.', 'So c zero is e to the minus the size of alpha squared over two. This is a coherent state, one for every complex alpha.']
      },
      {
        show: {
          type: 'eq', title: 'Its energies: the Poisson distribution', size: 'sm',
          lines: [
            { tex: 'P(n) = |c_n|^2 = e^{-|\\alpha|^2}\\,\\frac{|\\alpha|^{2n}}{n!}', note: 'a Poisson distribution', at: 0 },
            { tex: '\\bar n = \\sum_n n\\,P(n) = e^{-|\\alpha|^2}\\,|\\alpha|^2\\sum_{n=1}^{\\infty}\\frac{|\\alpha|^{2(n-1)}}{(n-1)!} = |\\alpha|^2', note: 'cancel $n$ against $n!$, then sum the series again', at: 1 },
            { tex: '\\langle\\hat H\\rangle = \\Big(\\bar n + \\frac12\\Big)\\hbar\\omega = \\Big(|\\alpha|^2 + \\frac12\\Big)\\hbar\\omega', at: 2, box: true }
          ]
        },
        say: ['An energy measurement finds rung n with probability c n squared: e to the minus the size of alpha squared, times the size of alpha squared to the n, over n factorial. This is a Poisson distribution.', 'For the average rung, cancel the n against n factorial and pull out one factor of the size of alpha squared. The same exponential series remains, so the average is the size of alpha squared.', 'So the average energy is that many quanta above the ground state: the size of alpha squared, plus one half, times h bar omega.']
      },
      {
        section: 'Letting time run',
        show: {
          type: 'eq', title: 'A coherent state stays coherent', size: 'sm',
          lines: [
            { tex: '\\Psi(x,t) = e^{-|\\alpha|^2/2}\\sum_n\\frac{\\alpha^n}{\\sqrt{n!}}\\,\\psi_n\\,e^{-i(n + \\frac12)\\omega t}', note: 'each rung turns at $E_n/\\hbar = (n + \\tfrac12)\\,\\omega$', at: 0 },
            { tex: '= e^{-i\\omega t/2}\\;e^{-|\\alpha|^2/2}\\sum_n\\frac{\\big(\\alpha\\,e^{-i\\omega t}\\big)^n}{\\sqrt{n!}}\\,\\psi_n', note: 'split the clock: $e^{-in\\omega t} = \\big(e^{-i\\omega t}\\big)^n$', at: 1 },
            { tex: '\\Psi(x,t) = e^{-i\\omega t/2}\\;\\Phi_{\\alpha(t)}(x), \\qquad \\alpha(t) = \\alpha\\,e^{-i\\omega t}', note: 'and $|\\alpha(t)| = |\\alpha|$', at: 2, box: true }
          ]
        },
        say: ['Now let time run. Rung n has energy n plus one half, times h bar omega, so its clock is e to the minus i, n plus one half, omega t.', 'Split each clock in two: a common factor, e to the minus i omega t over two, and e to the minus i omega t, to the n. That second factor joins alpha to the n.', 'The result is the same kind of state, with alpha replaced by alpha e to the minus i omega t, of the same size. In words: a coherent state stays coherent, and its label turns clockwise in the complex plane.'],
        hold: 1,
        ask: { q: 'A coherent state has $\\alpha = 2$ at $t = 0$. What is its label a quarter period later, at $\\omega t = \\pi/2$?', choices: ['$2i$', '$-2i$', '$-2$', '$2$, since $|\\alpha|$ never changes'], answer: 1, explain: '$\\alpha(t) = \\alpha\\,e^{-i\\omega t} = 2e^{-i\\pi/2} = -2i$. The factor $e^{-i\\omega t}$ turns the label clockwise, so a quarter period later it points straight down. Its size stays 2, but its direction changes. The next beats show what that means for the packet: it is crossing the middle, moving left.' }
      },
      {
        show: { type: 'sim', title: 'The label turns, the packet swings', sim: 'q2bCoherent', config: { alpha: [2, 0], bars: false, rate: PI / 2 }, rect: { x: 60, y: 120, w: 1160, h: 540 } },
        say: ['Here is the picture, with the size of alpha equal to two. On the left, alpha is an arrow in the complex plane, turning clockwise once per period.', 'On the right is the packet in the parabola. Its center tracks the real part of alpha, marked by the purple dot on the real axis.', 'When alpha points straight up or down, the center crosses the middle at full speed: the momentum tracks the imaginary part. We check this next.']
      },
      {
        section: 'Center and width',
        show: {
          type: 'eq', title: 'Where it is', size: 'sm',
          lines: [
            { tex: '\\langle a_-\\rangle = \\int\\Psi^*\\,a_-\\Psi\\,\\dd x = \\alpha(t), \\qquad \\langle a_+\\rangle = \\alpha(t)^*', note: 'move $a_+$ across as $a_-$, Lesson 2.9', at: 0 },
            { tex: 'x = \\frac{\\ell}{\\sqrt2}\\big(a_+ + a_-\\big) \\;\\Longrightarrow\\; \\langle x\\rangle = \\frac{\\ell}{\\sqrt2}\\big(\\alpha(t) + \\alpha(t)^*\\big) = \\sqrt2\\,\\ell\\,\\Re\\alpha(t)', note: '$\\ell = \\sqrt{\\hbar/m\\omega}$, Lesson 2.10', at: 1 },
            { tex: '\\langle x\\rangle = \\sqrt2\\,\\ell\\,|\\alpha|\\cos(\\omega t - \\varphi), \\qquad \\alpha = |\\alpha|\\,e^{i\\varphi}', at: 2, box: true },
            { tex: '\\hat p = \\frac{i\\hbar}{\\sqrt2\\,\\ell}\\big(a_+ - a_-\\big) \\;\\Longrightarrow\\; \\langle\\hat p\\rangle = \\sqrt2\\,\\frac{\\hbar}{\\ell}\\,\\Im\\alpha(t)', note: 'subtract the definitions; $\\alpha^* - \\alpha = -2i\\,\\Im\\alpha$', at: 3 }
          ]
        },
        say: ['For an eigenstate of a minus, the average of a minus is just alpha of t. Moving a plus across the integral as an a minus shows that the average of a plus is its conjugate.', 'Position is ell over root two, times a plus plus a minus, with ell the natural length. So its average is ell over root two times alpha plus its conjugate: root two ell, times the real part of alpha.', 'Write alpha as its size times e to the i phi. Then the center swings as a cosine, with amplitude root two ell times the size of alpha: exactly like a classical oscillator.', 'Subtracting the two definitions instead gives momentum, and its average is root two h bar over ell, times the imaginary part of alpha.']
      },
      {
        show: {
          type: 'eq', title: 'How wide it is', size: 'sm',
          lines: [
            { tex: 'x^2 = \\frac{\\ell^2}{2}\\big(a_+^2 + a_-^2 + 2a_+a_- + 1\\big)', note: 'expand, then use $a_-a_+ = a_+a_- + 1$', at: 0 },
            { tex: '\\langle a_-^2\\rangle = \\alpha^2, \\quad \\langle a_+^2\\rangle = \\alpha^{*2}, \\quad \\langle a_+a_-\\rangle = \\int(a_-\\Psi)^*(a_-\\Psi)\\,\\dd x = |\\alpha|^2', at: 1 },
            { tex: '\\langle x^2\\rangle = \\frac{\\ell^2}{2}\\Big[\\big(\\alpha + \\alpha^*\\big)^2 + 1\\Big]', note: 'since $\\alpha^2 + \\alpha^{*2} + 2|\\alpha|^2 = (\\alpha + \\alpha^*)^2$', at: 2 },
            { tex: '\\sigma_x^2 = \\langle x^2\\rangle - \\langle x\\rangle^2 = \\frac{\\ell^2}{2} \\quad\\text{at every moment}', note: 'the ground-state width', at: 3, box: true }
          ]
        },
        say: ['Now the width. Expand x squared in ladder operators, and use the commutator to put the middle terms in the order a plus a minus. A plus one appears.', 'Each term is now easy. a minus squared gives alpha squared, and a plus squared its conjugate. For a plus a minus, move a plus across: that is the squared size of a minus Psi, the size of alpha squared.', 'The alpha terms combine into a perfect square: alpha plus its conjugate, squared, plus one, all times ell squared over two.', 'Subtract the square of the average, and everything with alpha cancels. The variance is ell squared over two, the ground-state value, at every moment. In words: the packet swings without ever changing its width.'],
        hold: 1.2
      },
      {
        show: {
          type: 'sim', title: 'Solving the equation: a coherent state in motion', sim: 'u2stage',
          config: { base: 'tdse', cfg: { preset: 'harmonic', presets: ['harmonic'], x0: -4, sigma: 0.7071, classical: true }, at: { 3: { sigma: 1.414 } }, chips: [['t', 'TIME'], ['x', '⟨x⟩'], ['sx', 'WIDTH σx']] }
        },
        say: ['Here is a direct numerical solution of the Schrödinger equation. The packet starts as the ground-state Gaussian, pulled four natural lengths to the left.', 'It swings from side to side, and the coral dot, a classical particle released from the same point, stays exactly at its center.', 'Watch the width readout. It holds still.', 'Now restart with a Gaussian twice as wide. It still swings, but its width breathes in and out twice per period. Only the ground-state width stays fixed.']
      },
      {
        section: 'Why it is classical',
        show: {
          type: 'eq', title: 'Why the center is exactly classical', size: 'sm',
          lines: [
            { tex: '\\dv{\\langle x\\rangle}{t} = \\frac{\\langle\\hat p\\rangle}{m}, \\qquad \\dv{\\langle\\hat p\\rangle}{t} = \\Big\\langle -\\dv{V}{x}\\Big\\rangle', note: 'Ehrenfest’s theorem, Lesson 1.10', at: 0 },
            { tex: '-\\dv{V}{x} = -m\\omega^2x \\quad\\Longrightarrow\\quad \\Big\\langle -\\dv{V}{x}\\Big\\rangle = -m\\omega^2\\langle x\\rangle', note: 'a linear force averages to the force at the average', at: 1 },
            { tex: '\\frac{\\dd^2\\langle x\\rangle}{\\dd t^2} = -\\omega^2\\langle x\\rangle', note: 'Newton’s law, for every state of the oscillator', at: 2, box: true },
            { tex: 'V = \\lambda x^4: \\quad \\Big\\langle -\\dv{V}{x}\\Big\\rangle = -4\\lambda\\langle x^3\\rangle \\ne -4\\lambda\\langle x\\rangle^3', note: 'other potentials break the match', at: 3 }
          ]
        },
        say: ['Why does the center follow the classical path so faithfully? Recall Ehrenfest’s theorem from lesson one point ten: the average position changes at the average momentum over m, and the average momentum changes at the average force.', 'In a parabola the force is minus m omega squared x, a straight line. The average of a straight line is its value at the average position.', 'So the center obeys Newton’s law exactly, for every state of the oscillator, coherent or not.', 'In other potentials, the average force differs from the force at the average position, and the center drifts off the classical path. What sets the coherent state apart is its fixed shape.']
      },
      {
        show: {
          type: 'eq', title: 'How sharp is its energy?', size: 'sm',
          lines: [
            { tex: '\\langle n(n-1)\\rangle = \\sum_n n(n-1)\\,P(n) = e^{-|\\alpha|^2}\\,|\\alpha|^4\\sum_{n=2}^{\\infty}\\frac{|\\alpha|^{2(n-2)}}{(n-2)!} = |\\alpha|^4', note: 'cancel $n(n-1)$ against $n!$', at: 0 },
            { tex: '\\langle n^2\\rangle = \\langle n(n-1)\\rangle + \\langle n\\rangle = |\\alpha|^4 + |\\alpha|^2', note: 'since $n^2 = n(n-1) + n$', at: 1 },
            { tex: '\\sigma_n^2 = \\langle n^2\\rangle - \\bar n^2 = |\\alpha|^2, \\qquad \\sigma_n = |\\alpha|', note: 'the variance, Lesson M2.2', at: 2, box: true }
          ]
        },
        say: ['How sharp is a coherent state’s energy? Start with the average of n times n minus one. Those two factors cancel against n factorial, and the same exponential series is left, times the size of alpha to the fourth.', 'Since n squared is n times n minus one, plus n, the average of n squared is the size of alpha to the fourth, plus the size of alpha squared.', 'Subtract the square of the mean, and the fourth powers cancel. The variance is the size of alpha squared, so the spread of the rung number is the size of alpha.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Sharper, relative to the mean',
          draw(g, s) {
            const c = g.c;
            [[4, 150, 520, 12, 0], [25, 700, 1180, 45, 1]].forEach(([m, x0, x1, nmax, j]) => {
              const a = g.alpha(s, j, 0.6);
              if (a <= 0) return;
              const B = g.frame(x0, 250, x1 - x0, 290, [-0.6, nmax + 0.6], [0, m === 4 ? 0.22 : 0.09]);
              g.ctx.globalAlpha = a;
              g.grid(B, { yticks: [0], xticks: m === 4 ? [0, 4, 8, 12] : [0, 10, 20, 30, 40] });
              for (let n = 0; n <= nmax; n++) { const p = poisson(m, n), bw = (B.X(1) - B.X(0)) * 0.72; g.rect(B.X(n) - bw / 2, B.Y(p), bw, B.Y(0) - B.Y(p), { fill: c.purple }); }
              g.ctx.globalAlpha = 1;
              g.tex('t' + j, '|\\alpha|^2 = ' + m, B.x, B.y - 34, { size: 28, anchor: 'w', alpha: a });
              g.text('n', B.x + B.w, B.y + B.h + 46, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a });
              g.md('r' + j, 'mean $' + m + '$, spread $\\sigma_n = ' + Math.sqrt(m) + '$, relative spread $' + (1 / Math.sqrt(m)).toFixed(2) + '$', B.x + B.w / 2, B.y + B.h + 92, { size: 22, color: c.fg2, alpha: a });
            });
            g.md('sp', 'Spread $\\;\\sigma_n = |\\alpha| = \\sqrt{\\bar n}$, so the relative spread is $\\;\\sigma_n/\\bar n = 1/|\\alpha|$', 640, 145, { size: 24, color: c.fg2, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Here are the rung probabilities when the size of alpha squared is four: a mean of four, with a spread of two.', 'With a mean of twenty five, the spread is five. Relative to the mean, the spread shrinks as one over the size of alpha.']
      },
      {
        show: { type: 'big', kicker: 'THE CLASSICAL LIMIT', text: 'A 10 g mass on a spring: $\\;|\\alpha|^2 \\approx 1.5\\times10^{28}$', sub: 'Swinging 5 mm each way at 2 Hz. Relative energy spread $1/|\\alpha| \\approx 8\\times10^{-15}$; quantum width $\\sigma_x = \\ell/\\sqrt2 \\approx 2\\times10^{-17}$ m.' },
        say: ['For everyday objects, alpha is enormous. A ten gram mass swinging on a spring at two hertz, five millimeters each way, carries about ten to the twenty eight quanta.', 'Its energy is sharp to one part in ten to the fourteen, and its quantum width is about two times ten to the minus seventeen meters. Every quantum feature is still there, just far too small to see.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A coherent state is an eigenstate of $a_-$: $\\;\\Phi_\\alpha = e^{-|\\alpha|^2/2}\\sum_n \\alpha^n\\psi_n/\\sqrt{n!}$.',
            'Its rung numbers are Poisson distributed, with mean $|\\alpha|^2$ and spread $|\\alpha|$.',
            'It stays coherent, with $\\alpha(t) = \\alpha e^{-i\\omega t}$: $\\langle x\\rangle = \\sqrt2\\,\\ell\\,|\\alpha|\\cos(\\omega t - \\varphi)$ and $\\sigma_x = \\ell/\\sqrt2$ at all times.',
            'Ehrenfest makes every oscillator center classical; a huge $|\\alpha|$ makes the whole state look classical.'
          ]
        },
        say: ['To recap.', 'A coherent state is an eigenstate of the lowering operator, built from every rung with weights alpha to the n over root n factorial.', 'Its energies follow a Poisson distribution, with an average of the size of alpha squared quanta.', 'In time it stays coherent: alpha turns, the center swings like a classical oscillator, and the width stays at the ground-state value.', 'Ehrenfest’s theorem makes every oscillator center classical, and a huge alpha makes the whole state look classical. Next, we leave the oscillator for a particle with no potential at all.']
      }
    ],
    explore: [
      {
        sim: 'q2bCoherent', title: 'A coherent state',
        config: { alpha: [2, 0] },
        intro: 'Drag the gold point to choose $\\alpha$ at $t = 0$. Units: $\\hbar = m = \\omega = 1$, so $\\ell = 1$, one period is $2\\pi \\approx 6.28$, $\\langle x\\rangle = \\sqrt2\\,\\Re\\alpha(t)$, and $\\langle p\\rangle = \\sqrt2\\,\\Im\\alpha(t)$. The width factor replaces the coherent state by a Gaussian of a different width with the same center and momentum.',
        tasks: [
          'With $\\alpha = 2$, predict the amplitude of $\\langle x\\rangle$ and the value of $\\langle H\\rangle$. Then check them against the readouts.',
          'Drag $\\alpha$ to $2i$. Where does the packet start, and which way does it move first? Explain with $\\alpha(t) = \\alpha e^{-it}$.',
          'Set $\\alpha = 3$. Predict which rungs are most likely (compare $P(9)/P(8) = |\\alpha|^2/9$) and the probability of finding the ground state, then read the bars and $P(n = 0)$.',
          'Set the width factor to $2$. Watch $\\sigma_x$ over one period: at what times is it smallest? Do the rung probabilities still look Poisson?',
          'Return to the coherent state and set $\\alpha = 0$. What state is this, and why does nothing move?'
        ]
      },
      {
        sim: 'tdse', title: 'Coherent states in the wave-packet lab',
        config: { preset: 'harmonic', presets: ['harmonic', 'anharmonic'], x0: -4, k0: 0, sigma: 0.7071, classical: true },
        intro: 'The potential is $V = \\tfrac12x^2$ with $\\hbar = m = \\omega = 1$, so the ground-state width is $\\sigma_0 = 1/\\sqrt2 \\approx 0.707$ and the period is $2\\pi$. The coral dot is a classical particle started from the same place.',
        tasks: [
          'Before you press anything, predict how the $\\sigma_x$ readout will change during one period. Then watch it.',
          'Set the packet width $\\sigma$ to $1.40$. Predict the smallest width the packet will reach and when it reaches it. Check with the readouts.',
          'Return $\\sigma$ to $0.70$ and give the packet momentum $k_0 = 2$. Predict the amplitude of $\\langle x\\rangle$ from energy conservation, $\\tfrac12A^2 = \\tfrac12x_0^2 + \\tfrac12k_0^2$, then check the turning points.',
          'Switch to **Quartic**. Does the packet keep its shape? Does the classical particle stay with $\\langle x\\rangle$? Explain the difference.'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading a coherent state from its label',
        prompt: 'An oscillator with natural length $\\ell$ is in the coherent state with $\\alpha = 1 + i\\sqrt3$ at $t = 0$. Find $\\langle x\\rangle(t)$ and $\\langle p\\rangle(t)$, say where the packet starts and which way it moves, find when it first reaches its turning point, and give $\\langle\\hat H\\rangle$ and the probability of the ground state.',
        steps: [
          '**Size and phase.** $|\\alpha| = \\sqrt{1 + 3} = 2$ and $\\varphi = \\arctan\\sqrt3 = \\pi/3$, so $\\alpha = 2e^{i\\pi/3}$.',
          '**Let it turn.** $\\alpha(t) = 2e^{i(\\pi/3 - \\omega t)}$, so $\\Re\\alpha(t) = 2\\cos(\\omega t - \\pi/3)$ and $\\Im\\alpha(t) = -2\\sin(\\omega t - \\pi/3)$.',
          '**Center.** $\\langle x\\rangle = \\sqrt2\\,\\ell\\,\\Re\\alpha(t) = 2\\sqrt2\\,\\ell\\cos(\\omega t - \\pi/3)$. At $t = 0$ it is $2\\sqrt2\\,\\ell\\cos(\\pi/3) = \\sqrt2\\,\\ell$, to the right of the middle.',
          '**Momentum.** $\\langle\\hat p\\rangle = \\sqrt2\\,\\tfrac{\\hbar}{\\ell}\\,\\Im\\alpha(t) = -2\\sqrt2\\,\\tfrac{\\hbar}{\\ell}\\sin(\\omega t - \\pi/3)$. At $t = 0$ it is $+\\sqrt6\\,\\hbar/\\ell$: the packet starts out moving right, outward.',
          '**Turning point.** The cosine peaks when $\\omega t = \\pi/3$, so the packet reaches $\\langle x\\rangle = 2\\sqrt2\\,\\ell$ at $t = \\pi/3\\omega$, one sixth of a period after release, and turns back.',
          '**Energy.** $\\langle\\hat H\\rangle = (|\\alpha|^2 + \\tfrac12)\\hbar\\omega = 4.5\\,\\hbar\\omega$, and $P(0) = e^{-|\\alpha|^2} = e^{-4} = 0.018$.',
          '**Check with classical energy.** A classical oscillator of amplitude $A = 2\\sqrt2\\,\\ell$ has energy $\\tfrac12m\\omega^2A^2 = 4m\\omega^2\\ell^2 = 4\\hbar\\omega$, using $\\ell^2 = \\hbar/m\\omega$. Adding the zero-point $\\tfrac12\\hbar\\omega$ gives $4.5\\,\\hbar\\omega$, as found.'
        ],
        takeaway: 'Everything about a coherent state is in its label: the size of $\\alpha$ sets the amplitude and the energy, its phase sets where the swing starts, and $\\alpha$ simply turns clockwise in time.'
      },
      {
        title: 'Between quantum and classical: a vibrating cantilever',
        prompt: 'A cantilever of effective mass $1.0\\times10^{-15}$ kg (one picogram) vibrates at $f = 1.0$ MHz with amplitude $1.0$ nm. Treat it as a coherent state. Estimate $\\bar n = |\\alpha|^2$, the relative spread in energy, and the width $\\sigma_x$, and compare the width with the amplitude. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        steps: [
          '**Energy.** $\\omega = 2\\pi f = 6.28\\times10^6\\ \\text{s}^{-1}$, so $E = \\tfrac12m\\omega^2A^2 = \\tfrac12(10^{-15})(6.28\\times10^6)^2(10^{-9})^2$ J $= 1.97\\times10^{-20}$ J.',
          '**One quantum.** $\\hbar\\omega = (1.055\\times10^{-34})(6.28\\times10^6)$ J $= 6.63\\times10^{-28}$ J.',
          '**Mean rung.** $\\bar n \\approx E/\\hbar\\omega = 3.0\\times10^7$, so $|\\alpha| \\approx 5.5\\times10^3$.',
          '**Energy spread.** $\\sigma_n/\\bar n = 1/|\\alpha| \\approx 1.8\\times10^{-4}$: small, but about ten orders of magnitude larger than the $8\\times10^{-15}$ of the mass on a spring in the lecture.',
          '**Width.** $\\sigma_x = \\ell/\\sqrt2 = \\sqrt{\\hbar/2m\\omega} = \\sqrt{(1.055\\times10^{-34})/(2\\times10^{-15}\\times6.28\\times10^6)}$ m $= 9.2\\times10^{-14}$ m.',
          '**Compare.** The width is about $10^{-4}$ of the 1 nm amplitude. The motion still looks classical, but the quantum jitter is within reach of the most sensitive position measurements, which is why such devices are used to study the boundary between the two.'
        ],
        takeaway: 'For a coherent state, $|\\alpha|^2 \\approx E/\\hbar\\omega$ measures how classical the motion is: relative fluctuations scale as $1/|\\alpha|$.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Poisson',
        prompt: 'A coherent state has $|\\alpha|^2 = 3$. What is the probability that an energy measurement finds the oscillator on rung $n = 2$?',
        answer: 0.22404, tol: 0.01,
        hints: ['$P(n) = e^{-|\\alpha|^2}|\\alpha|^{2n}/n!$.'],
        solution: '$P(2) = e^{-3}\\,3^2/2! = 0.04979 \\times 4.5 = 0.224$. The rungs $n = 2$ and $n = 3$ tie as the most likely outcomes, since $P(3)/P(2) = 3/3 = 1$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Mean energy',
        prompt: 'A coherent state has $\\alpha = 2 + i$. What is $\\langle\\hat H\\rangle$, in units of $\\hbar\\omega$?',
        answer: 5.5, tol: 0.001,
        hints: ['$\\langle\\hat H\\rangle = (|\\alpha|^2 + \\tfrac12)\\hbar\\omega$, and $|\\alpha|^2 = 2^2 + 1^2$.'],
        solution: '$|\\alpha|^2 = 4 + 1 = 5$, so $\\langle\\hat H\\rangle = 5.5\\,\\hbar\\omega$: five quanta on average above the zero-point energy. The phase of $\\alpha$ does not affect the energy.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'What is shared',
        prompt: 'Which of these is the same for every coherent state of a given oscillator, whatever $\\alpha$ is?',
        choices: ['The amplitude of $\\langle x\\rangle$', 'The width $\\sigma_x$', 'The average energy', 'The probability of the ground state'],
        answer: 1,
        why: ['The amplitude is $\\sqrt2\\,\\ell\\,|\\alpha|$, which grows with $|\\alpha|$.', 'Every coherent state has $\\sigma_x = \\ell/\\sqrt2$, the ground-state width, at all times.', 'The energy is $(|\\alpha|^2 + \\tfrac12)\\hbar\\omega$.', 'That is $e^{-|\\alpha|^2}$, which falls as $|\\alpha|$ grows.'],
        hints: ['Look at which result in the lecture had no $\\alpha$ in it.'],
        solution: 'The width: $\\sigma_x^2 = \\ell^2/2$ for every $\\alpha$ and every $t$. Every coherent state is the ground-state Gaussian, moved and set swinging.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Amplitude',
        prompt: 'A coherent state has $\\alpha = 3$ at $t = 0$. What is the amplitude of the oscillation of $\\langle x\\rangle$, in units of $\\ell$?',
        answer: 4.2426, tol: 0.005,
        hints: ['$\\langle x\\rangle = \\sqrt2\\,\\ell\\,|\\alpha|\\cos(\\omega t - \\varphi)$.'],
        solution: 'The amplitude is $\\sqrt2\\,\\ell\\,|\\alpha| = 3\\sqrt2\\,\\ell = 4.24\\,\\ell$. Check with energy: $\\tfrac12m\\omega^2(3\\sqrt2\\,\\ell)^2 = 9\\hbar\\omega = |\\alpha|^2\\hbar\\omega$, the energy above the zero point.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Finding the ground state',
        prompt: 'A coherent state has $\\langle\\hat H\\rangle = 2.5\\,\\hbar\\omega$. What is the probability that an energy measurement finds the ground state?',
        answer: 0.13534, tol: 0.01,
        hints: ['First find $|\\alpha|^2$ from $\\langle\\hat H\\rangle = (|\\alpha|^2 + \\tfrac12)\\hbar\\omega$.'],
        solution: '$|\\alpha|^2 = 2.5 - 0.5 = 2$, and $P(0) = e^{-|\\alpha|^2} = e^{-2} = 0.135$. Even with two quanta on average, the oscillator is found with no quanta about one time in seven.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A swinging ion',
        prompt: 'A trapped ion with natural length $\\ell = 20$ nm is put into a coherent state whose center swings with an amplitude of $200$ nm. What is its mean number of quanta, $\\bar n$?',
        answer: 50, tol: 0.005,
        hints: ['The amplitude is $\\sqrt2\\,\\ell\\,|\\alpha|$. Solve for $|\\alpha|$.'],
        solution: '$|\\alpha| = 200/(\\sqrt2 \\times 20) = 7.07$, so $\\bar n = |\\alpha|^2 = 50$. The relative spread in energy is $1/|\\alpha| = 0.14$, small but far from classical.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A photon kick',
        prompt: 'A trapped ion in its ground state ($\\ell = 20$ nm) absorbs a photon of wavelength $313$ nm, which gives it a sudden momentum kick $p_0 = h/\\lambda$, so the state becomes $e^{ip_0x/\\hbar}\\psi_0(x)$. This is a coherent state. Find its $|\\alpha|^2$, then the probability that the ion is still in its ground state of motion.',
        answer: 0.92257, tol: 0.005,
        hints: ['The kicked state is centered at $x = 0$ with average momentum $p_0$. Compare with $\\langle x\\rangle = \\sqrt2\\,\\ell\\Re\\alpha$ and $\\langle\\hat p\\rangle = \\sqrt2\\,(\\hbar/\\ell)\\Im\\alpha$.', 'So $\\alpha = i\\,p_0\\ell/(\\sqrt2\\,\\hbar) = i\\,k\\ell/\\sqrt2$ with $k = 2\\pi/\\lambda$, and the ground-state probability is $e^{-|\\alpha|^2}$.'],
        solution: 'The kick leaves the Gaussian in place and gives it momentum $p_0 = \\hbar k$, with $k = 2\\pi/\\lambda = 2\\pi/313\\ \\text{nm} = 0.02007\\ \\text{nm}^{-1}$. Matching $\\langle x\\rangle = 0$ and $\\langle\\hat p\\rangle = p_0$ gives $\\Re\\alpha = 0$ and $\\Im\\alpha = p_0\\ell/(\\sqrt2\\,\\hbar) = k\\ell/\\sqrt2$. With $k\\ell = 0.4015$, $|\\alpha|^2 = (k\\ell)^2/2 = 0.0806$. The ground-state probability is $P(0) = e^{-|\\alpha|^2} = e^{-0.0806} = 0.923$. About 92 percent of the time the photon is absorbed without changing the ion’s vibration at all, because the ion is held in a region much smaller than the wavelength.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'The wave function',
        prompt: 'Starting from $a_-\\Phi_\\alpha = \\alpha\\,\\Phi_\\alpha$ with $a_- = \\tfrac{1}{\\sqrt{2\\hbar m\\omega}}\\big(m\\omega x + \\hbar\\,\\tfrac{\\dd}{\\dd x}\\big)$, find $\\Phi_\\alpha(x)$. Show that it is the ground-state Gaussian centered at $x_0 = \\sqrt2\\,\\ell\\,\\Re\\alpha$, times $e^{ip_0x/\\hbar}$ with $p_0 = \\sqrt2\\,(\\hbar/\\ell)\\Im\\alpha$.',
        hints: ['The eigenvalue condition is a first-order equation: $\\hbar\\Phi\' = \\big(\\sqrt{2\\hbar m\\omega}\\,\\alpha - m\\omega x\\big)\\Phi$. Separate variables as for the ground state.', 'Complete the square in the real part of the exponent.'],
        solution: 'Rearranging, $\\Phi\'/\\Phi = \\big(\\sqrt{2\\hbar m\\omega}\\,\\alpha - m\\omega x\\big)/\\hbar$. Integrating, $\\ln\\Phi = -\\dfrac{m\\omega}{2\\hbar}x^2 + \\dfrac{\\sqrt{2\\hbar m\\omega}}{\\hbar}\\,\\alpha x + \\text{const} = -\\dfrac{x^2}{2\\ell^2} + \\dfrac{\\sqrt2\\,\\alpha x}{\\ell} + \\text{const}$, using $\\ell^2 = \\hbar/m\\omega$. Write $\\alpha = \\alpha_r + i\\alpha_i$. The real part of the exponent is $-\\dfrac{1}{2\\ell^2}\\big(x^2 - 2\\sqrt2\\,\\ell\\alpha_rx\\big) = -\\dfrac{(x - x_0)^2}{2\\ell^2} + \\text{const}$ with $x_0 = \\sqrt2\\,\\ell\\alpha_r$. The imaginary part is $\\sqrt2\\,\\alpha_ix/\\ell = p_0x/\\hbar$ with $p_0 = \\sqrt2\\,\\hbar\\alpha_i/\\ell$. So $\\Phi_\\alpha = \\Big(\\dfrac{m\\omega}{\\pi\\hbar}\\Big)^{1/4}e^{-m\\omega(x - x_0)^2/2\\hbar}\\,e^{ip_0x/\\hbar}$, up to a constant phase: the ground state, moved to $x_0$ and given momentum $p_0$. Its width is that of $\\psi_0$, which is why $\\sigma_x$ never changes.'
      }
    ],
    keyIdeas: [
      'A coherent state is an eigenstate of the lowering operator, $a_-\\Phi_\\alpha = \\alpha\\Phi_\\alpha$, with $\\Phi_\\alpha = e^{-|\\alpha|^2/2}\\sum_n\\alpha^n\\psi_n/\\sqrt{n!}$.',
      'Its rung numbers are Poisson distributed: $P(n) = e^{-|\\alpha|^2}|\\alpha|^{2n}/n!$, with mean $|\\alpha|^2$ and spread $|\\alpha|$.',
      'Time evolution keeps it coherent, with $\\alpha(t) = \\alpha e^{-i\\omega t}$: $\\langle x\\rangle = \\sqrt2\\,\\ell\\,\\Re\\alpha(t)$, $\\langle\\hat p\\rangle = \\sqrt2\\,(\\hbar/\\ell)\\Im\\alpha(t)$, and $\\sigma_x = \\ell/\\sqrt2$ at all times.',
      'Ehrenfest’s theorem makes the center of every oscillator state move classically. For large $|\\alpha|$ the relative fluctuations, of order $1/|\\alpha|$, become invisible.'
    ],
    equations: [
      { label: 'Coherent state', tex: '\\Phi_\\alpha = e^{-|\\alpha|^2/2}\\sum_{n}\\frac{\\alpha^n}{\\sqrt{n!}}\\,\\psi_n, \\qquad a_-\\Phi_\\alpha = \\alpha\\,\\Phi_\\alpha' },
      { label: 'Poisson weights', tex: 'P(n) = e^{-|\\alpha|^2}\\frac{|\\alpha|^{2n}}{n!}, \\qquad \\bar n = |\\alpha|^2' },
      { label: 'Time evolution', tex: '\\alpha(t) = \\alpha\\,e^{-i\\omega t}' },
      { label: 'Center and width', tex: '\\langle x\\rangle = \\sqrt2\\,\\ell\\,\\Re\\alpha(t), \\qquad \\sigma_x = \\frac{\\ell}{\\sqrt2}' }
    ],
    terms: [
      { term: 'Coherent state', def: 'An eigenstate of the lowering operator $a_-$. For the oscillator it is the ground-state Gaussian, displaced and set moving, and it keeps its shape.' },
      { term: 'Poisson distribution', def: 'The probabilities $e^{-\\mu}\\mu^n/n!$ for $n = 0, 1, 2, \\ldots$, with mean $\\mu$ and spread $\\sqrt\\mu$. A coherent state has $\\mu = |\\alpha|^2$.' },
      { term: 'Classical limit', def: 'The regime of large quantum numbers, where relative quantum fluctuations become negligible and the motion looks classical.' }
    ],
    further: [
      'Schrödinger described these states in 1926, as oscillator wave packets that follow the classical motion without spreading. In 1963 Roy Glauber applied them to light, where each mode of the electromagnetic field is an oscillator, and gave them the name coherent states. The light of an ideal single-mode laser is well described by a coherent state, which is why its photon counts follow Poisson statistics.'
    ]
  });

  // ======================================================================= 2.12
  QM.lesson({
    id: 'q2l12',
    title: 'The free particle: plane waves and packets',
    hook: 'With no potential, real particles are wave packets built from plane waves.',
    objectives: [
      'Solve the time-independent equation with $V = 0$, and explain why every positive energy is allowed.',
      'Explain why a plane wave $e^{i(kx - \\omega t)}$, with $\\omega = \\hbar k^2/2m$, cannot be normalized, and why it is still a useful building block.',
      'Write a packet as $\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{i(kx - \\omega t)}\\,\\dd k$ and find $\\phi(k)$ from $\\Psi(x,0)$.',
      'Use Plancherel’s theorem to show that a packet stays normalized, and build packets from given weights.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.12', title: 'The free particle: plane waves and packets', sub: 'No potential, no quantization, and a continuum of building blocks', size: 88 },
        say: ['So far every potential has held the particle in: a well, a parabola. Now take the potential away completely.', 'This lesson finds the stationary states of a free particle, shows why none of them is a particle on its own, and builds real particles out of them.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Stationary states with no potential', 'Why a plane wave is not a particle', 'From a sum over $n$ to an integral over $k$', 'Finding the weights $\\phi(k)$ from the starting state', 'Normalization that lasts, and a packet that splits'] },
        say: ['Here is the plan.', 'First, solve the time-independent equation with no potential.', 'Then see why its solutions, plane waves, cannot describe a particle on their own.', 'Then add them up, with the sum over n becoming an integral over k.', 'Then find the weights from the starting wave function.', 'And finally, check that normalization lasts, and build a packet that splits in two.'],
        hold: 1
      },
      {
        section: 'Plane waves',
        show: {
          type: 'eq', title: 'No potential: the stationary states', size: 'sm',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\psi\'\' = E\\,\\psi', note: 'the time-independent equation with $V = 0$', at: 0 },
            { tex: '\\psi\'\' = -k^2\\psi, \\qquad k = \\frac{\\sqrt{2mE}}{\\hbar}', note: 'for $E > 0$; Lesson M4.2', at: 1 },
            { tex: '\\psi(x) = A\\,e^{ikx} + B\\,e^{-ikx}', note: 'two solutions for every positive energy', at: 2 },
            { tex: 'E < 0: \\quad \\psi \\propto e^{\\pm\\kappa x}', note: 'grows without bound on one side, Lesson M4.3', at: 3 }
          ]
        },
        say: ['With no potential, the time-independent equation keeps only its kinetic term: minus h bar squared over two m, times psi double prime, equals E psi.', 'For a positive energy, rearrange: psi double prime is minus k squared psi, with k equal to the square root of two m E, over h bar. This is the oscillating equation of lesson M four point two.', 'Its solutions are e to the i k x and e to the minus i k x: two independent solutions for every positive energy.', 'A negative energy would give real exponentials, which blow up on one side, as in lesson M four point three. So E must be positive, and nothing else restricts it.']
      },
      {
        show: {
          type: 'eq', title: 'Attach the clock: plane waves', size: 'sm',
          lines: [
            { tex: '\\Psi_k(x,t) = e^{ikx}\\,e^{-iEt/\\hbar} = e^{i(kx - \\omega t)}', note: 'every stationary state carries a clock, Lesson 2.1', at: 0 },
            { tex: '\\omega = \\frac{E}{\\hbar} = \\frac{\\hbar k^2}{2m}', note: 'using $E = \\hbar^2k^2/2m$', at: 1 },
            { tex: 'k > 0: \\text{ moving right}, \\qquad k < 0: \\text{ moving left}', note: 'one label, $k$, for both solutions', at: 2 },
            { tex: '\\hat p\\,e^{ikx} = -i\\hbar\\dv{}{x}\\,e^{ikx} = \\hbar k\\,e^{ikx}', note: 'definite momentum $\\hbar k$, Lesson 1.9', at: 3, box: true }
          ]
        },
        say: ['Attach the clock that every stationary state carries, e to the minus i E t over h bar. The result is a plane wave: e to the i, k x minus omega t.', 'Here omega is E over h bar, which is h bar k squared over two m.', 'Let k run over all real numbers. Positive k gives a wave moving right, and negative k a wave moving left, so the single label k covers both solutions.', 'Each plane wave has a definite momentum, h bar k. In words: with no walls, every positive energy is allowed, so the energies form a continuum instead of a ladder.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'One plane wave',
          draw(g, s) {
            const c = g.c, k = 1.6, w = 1.9, t = s.T;
            const F = g.frame(110, 190, 1060, 230, [0, 20], [-1.35, 1.35]);
            g.grid(F, { yticks: [0], xticks: false });
            g.fn(F, x => Math.cos(k * x - w * t), { color: c.purple, width: 3, n: 900 });
            g.fn(F, x => Math.sin(k * x - w * t), { color: c.teal, width: 2.5, n: 900 });
            chip(g, 'reP', 120, 150, c.purple, '$\\Re\\Psi_k$', 1);
            chip(g, 'imP', 280, 150, c.teal, '$\\Im\\Psi_k$', 1);
            const G = g.frame(110, 480, 1060, 120, [0, 20], [0, 1.6]);
            const xs = [], re = [], im = [];
            for (let i = 0; i <= 600; i++) { const x = 20 * i / 600; xs.push(x); re.push(Math.cos(k * x - w * t)); im.push(Math.sin(k * x - w * t)); }
            const a1 = g.alpha(s, 1, 0.6);
            g.ctx.globalAlpha = a1;
            g.phaseArea(G, xs, re, im, { scale: 1, alpha: 0.9, outlineColor: '#F8F8F8' });
            g.ctx.globalAlpha = 1;
            g.md('dl', '$|\\Psi_k|^2 = 1$: the same at every point, at every time', 640, 640, { size: 24, color: c.fg2, alpha: a1 });
          }
        },
        say: ['Here is one plane wave. Its real part, purple, and its imaginary part, teal, slide along together, a quarter wavelength apart.', 'Below is its density, the squared size: exactly one, at every point and at every time. The colors show the phase turning, but the density never changes.']
      },
      {
        show: {
          type: 'eq', title: 'A plane wave cannot be normalized', size: 'sm',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty}\\big|A\\,e^{i(kx - \\omega t)}\\big|^2\\,\\dd x = |A|^2\\int_{-\\infty}^{\\infty}1\\,\\dd x = \\infty', note: 'for any $A \\ne 0$', at: 0 },
            { tex: '|\\Psi_k|^2 = |A|^2 \\text{ at every } x', note: 'no position at all, Lesson 1.4', at: 1 },
            { tex: '\\Psi_k: \\text{ a building block, not a state}', at: 2, box: true }
          ]
        },
        say: ['Can a plane wave describe a particle? Try to normalize it. Its squared size is the constant A squared, and integrating a constant over the whole line gives infinity, for any A except zero.', 'In words: the particle would be equally likely to be anywhere on an infinite line. Lesson one point four met this problem; now we solve it.', 'So a plane wave is not a state. It is a building block, just like a stationary state of the well, and real states are sums of them.'],
        ask: { q: 'Which statement about a single plane wave $e^{i(kx - \\omega t)}$, with $\\omega = \\hbar k^2/2m$, is correct?', choices: ['It solves the Schrödinger equation, but cannot be normalized.', 'It does not solve the Schrödinger equation.', 'Its energy is not definite.', 'Its density travels to the right at speed $\\omega/k$.'], answer: 0, explain: 'It solves the free Schrödinger equation, with definite energy $\\hbar\\omega = \\hbar^2k^2/2m$ and definite momentum $\\hbar k$. But $|\\Psi|^2$ is the same constant everywhere, so nothing travels and no constant can normalize it.' }
      },
      {
        section: 'Wave packets',
        show: {
          type: 'eq', title: 'From a sum to an integral', size: 'sm',
          lines: [
            { tex: '\\Psi(x,t) = \\sum_n c_n\\,\\psi_n(x)\\,e^{-iE_nt/\\hbar}', note: 'the well: a discrete label, Lesson 2.3', at: 0 },
            { tex: '\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty}\\phi(k)\\,e^{i(kx - \\omega t)}\\,\\dd k', note: 'no potential: a continuous label', at: 1, box: true },
            { tex: 'n \\to k, \\qquad c_n \\to \\phi(k), \\qquad \\sum_n \\to \\int\\dd k', note: '$1/\\sqrt{2\\pi}$ follows Lesson M5.3', at: 3 }
          ]
        },
        say: ['In the well, the general solution was a sum over stationary states, each with a fixed coefficient and its own clock.', 'With no potential the label k is continuous, so the sum becomes an integral: one over root two pi, times the integral of phi of k, times a plane wave with its clock.', 'Each plane wave solves the Schrödinger equation, so by linearity the whole integral does too.', 'The label n has become k, the coefficients have become a weight function, phi of k, and the sum has become an integral. The factor one over root two pi follows the convention of lesson M five point three.']
      },
      {
        show: {
          type: 'sim', title: 'Plane waves add up to a packet', sim: 'q2bPacket', rect: { x: 60, y: 115, w: 1160, h: 555 },
          config: { shape: 'gauss', k0: 1.6, sk: 0.35, re: true, drive(T, s) { return { t: s.cue >= 2 ? (T - s.cues[2]) * 0.45 : 0 }; } }
        },
        say: ['Here is a weight function at the top: a Gaussian bump centered on k zero. Every wave number under the bump contributes one plane wave.', 'Added up, the waves cancel almost everywhere and survive in one region: a localized packet, below. Lesson one point eleven built packets like this one wave at a time.', 'Now let time run. Each wave turns with its own clock, and the packet moves off to the right. How fast it moves, and how its shape changes, is the subject of the next lesson.']
      },
      {
        section: 'Finding the weights',
        show: {
          type: 'eq', title: 'Fourier’s trick for a continuous label', size: 'sm',
          lines: [
            { tex: '\\Psi(x,0) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k', note: 'set $t = 0$', at: 0 },
            { tex: '\\int\\Psi(x,0)\\,e^{-ik\'x}\\,\\dd x = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\Big[\\int e^{i(k - k\')x}\\,\\dd x\\Big]\\dd k', note: 'multiply by $e^{-ik\'x}$; integrate over $x$', at: 1 },
            { tex: '\\int_{-\\infty}^{\\infty} e^{i(k - k\')x}\\,\\dd x = 2\\pi\\,\\delta(k - k\')', note: 'Lesson M5.4', at: 2 },
            { tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty}\\Psi(x,0)\\,e^{-ikx}\\,\\dd x', note: 'the right side was $\\sqrt{2\\pi}\\,\\phi(k\')$; divide, rename $k\'$ as $k$', at: 3, box: true }
          ]
        },
        say: ['How do we find the weights for a given starting state? Set t to zero: the packet becomes an inverse Fourier transform of phi.', 'Now repeat Fourier’s trick from the well: multiply by the conjugate of one building block, e to the minus i k prime x, and integrate over x. The x integral moves inside.', 'From lesson M five point four, the integral of e to the i, k minus k prime, x, over all x is two pi times a delta function, which picks out k equal to k prime.', 'What survives is root two pi times phi of k prime. Renaming k prime as k, the weights are the Fourier transform of the starting state, as lesson M five point three promised.']
      },
      {
        section: 'Normalization',
        show: {
          type: 'eq', title: 'Normalization lasts', size: 'sm',
          lines: [
            { tex: '\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int\\Big[\\phi(k)\\,e^{-i\\omega(k)t}\\Big]\\,e^{ikx}\\,\\dd k', note: 'at time $t$ the weight is $\\phi(k)\\,e^{-i\\omega t}$', at: 0 },
            { tex: '\\int|\\Psi(x,t)|^2\\,\\dd x = \\int\\big|\\phi(k)\\,e^{-i\\omega(k)t}\\big|^2\\,\\dd k', note: 'Plancherel, Lesson M5.3', at: 1 },
            { tex: '= \\int|\\phi(k)|^2\\,\\dd k = 1', note: 'since $|e^{-i\\omega t}| = 1$', at: 2, box: true }
          ]
        },
        say: ['Is the packet normalized, and does it stay that way? Group each weight with its clock: at time t, the packet is the inverse transform of phi of k times e to the minus i omega t.', 'Plancherel’s theorem says a transform preserves the integral of the squared size. So the norm of the packet equals the integral of the size of phi times its clock, squared.', 'A clock has size one. So normalize phi once, and the packet is normalized forever. In words: each plane wave keeps its weight; only the phases change.'],
        hold: 1.2
      },
      {
        section: 'A packet that splits',
        show: {
          type: 'eq', title: 'A packet of our own', size: 'sm',
          lines: [
            { tex: '\\phi(k) = N\\Big[e^{-\\sigma^2(k - k_1)^2} + e^{-\\sigma^2(k + k_1)^2}\\Big]', note: 'bumps at $+k_1$ and $-k_1$', at: 0 },
            { tex: '\\phi(k - k_1) \\;\\longleftrightarrow\\; e^{ik_1x}\\,f(x)', note: 'substitute $q = k - k_1$', at: 1 },
            { tex: 'e^{-\\sigma^2k^2} \\;\\longleftrightarrow\\; \\frac{1}{\\sqrt2\\,\\sigma}\\,e^{-x^2/4\\sigma^2}', note: 'the Gaussian pair, Lesson M5.3', at: 2 },
            { tex: '\\Psi(x,0) = \\frac{N}{\\sqrt2\\,\\sigma}\\big(e^{ik_1x} + e^{-ik_1x}\\big)e^{-x^2/4\\sigma^2} = \\frac{\\sqrt2\\,N}{\\sigma}\\cos(k_1x)\\,e^{-x^2/4\\sigma^2}', at: 3, box: true }
          ]
        },
        say: ['Now build a packet of our own. Take a weight with two Gaussian bumps, at plus k one and minus k one: equal amounts of motion to the right and to the left.', 'First a rule. Shifting a weight by k one multiplies its packet by the plane wave e to the i k one x. To see it, substitute q equals k minus k one in the integral.', 'From lesson M five point three, the Gaussian weight e to the minus sigma squared k squared gives the Gaussian packet one over root two sigma, times e to the minus x squared over four sigma squared.', 'So each bump gives the same Gaussian times a plane wave, one moving each way. The two plane waves add to two cosine k one x: a Gaussian envelope filled with a cosine.']
      },
      {
        show: {
          type: 'sim', title: 'The packet splits', sim: 'q2bPacket', rect: { x: 60, y: 115, w: 1160, h: 555 },
          config: { shape: 'two', k0: 0, sk: 0.25, d: 2, autoscale: true, drive(T, s) { return { t: s.cue >= 1 ? (T - s.cues[1]) * 0.3 : 0 }; } }
        },
        say: ['Here is that packet: a single bump, with ripples from the cosine.', 'Let time run. The waves near plus k one carry their share to the right, and the waves near minus k one carry theirs to the left. The packet splits in two.', 'Each half holds half of the probability, matching the two equal bumps in phi of k. The weights never change; only the arrangement in space does.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'With $V = 0$, every $E > 0$ is allowed: $\\Psi_k = e^{i(kx - \\omega t)}$ with $\\omega = \\hbar k^2/2m$, for every real $k$.',
            'A plane wave cannot be normalized. It is a building block, not a state.',
            'Real states are packets, $\\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{i(kx - \\omega t)}\\,\\dd k$, with $\\phi$ the Fourier transform of $\\Psi(x,0)$.',
            'By Plancherel, $\\int|\\Psi|^2\\,\\dd x = \\int|\\phi|^2\\,\\dd k$ at every time: the weights never change.'
          ]
        },
        say: ['To recap.', 'With no potential, every positive energy is allowed, with one plane wave for every real wave number.', 'A plane wave cannot be normalized, so it is a building block, not a particle.', 'Real particles are packets: integrals of plane waves, weighted by phi of k, the Fourier transform of the starting state.', 'Plancherel keeps every packet normalized forever, because the weights never change. Next lesson: how fast a packet moves, and how it spreads.']
      }
    ],
    explore: [
      {
        sim: 'q2bPacket', title: 'A packet from plane waves',
        config: { shape: 'gauss', k0: 1.5, sk: 0.5 },
        intro: 'Choose a weight $\\phi(k)$ at the top; the packet it builds is drawn below, with $\\hbar = m = 1$ so that each plane wave turns at $\\omega = k^2/2$. The readouts compare $\\int|\\phi|^2\\,\\dd k$ with $\\int|\\Psi|^2\\,\\dd x$ over the window.',
        tasks: [
          'With the **Gaussian** weight, check that the two normalization readouts agree. Press **Play** and watch $\\int|\\Psi|^2\\,\\dd x$ as the packet moves and changes shape. When does it finally drop, and why?',
          'Choose **Two bumps** and set $k_0 = 0$. Predict what the packet will do, then play. What fraction of the probability goes each way?',
          'Move $k_0$ to $1$ with the two bumps. The bumps are now at $k_0 \\pm d$. Predict the speed ordering of the two halves before you play.',
          'Choose **With a notch**. Predict the density at $x = 0$ at $t = 0$ (problem 6 helps), then check.',
          'Choose **Flat** and compare its packet with the Gaussian of the same $\\sigma_k$. Which has side ripples, and why might sharp edges in $\\phi(k)$ cause them?'
        ]
      },
      {
        sim: 'fourier', title: 'Adding plane waves one by one',
        config: { mode: 'packet', k0: 3, sigmaK: 0.6, count: 15 },
        intro: 'The top panel shows the amplitude of each plane wave in a finite sum, and the bottom panel shows their sum. With finitely many waves the sum is a series; as the waves crowd together it becomes the integral of the lecture.',
        tasks: [
          'With 15 waves, copies of the packet repeat at regular intervals. Read the gap $\\Delta k$ between neighboring waves and predict the spacing of the copies from $2\\pi/\\Delta k$. Then raise the number of waves until only one packet remains.',
          'Halve $\\sigma_k$. Predict what happens to $\\sigma_x$ and to the product $\\sigma_x\\sigma_k$, then check the readouts.',
          'Set $k_0 = 0$. The sum still gives a localized packet. What has changed in it, and why?'
        ]
      }
    ],
    examples: [
      {
        title: 'A particle in two places: stripes in $k$',
        prompt: 'A particle starts in two well-separated lumps, $\\Psi(x,0) = \\tfrac{1}{\\sqrt2}\\big[f(x - a) + f(x + a)\\big]$, where $f(x) = (2\\pi\\sigma^2)^{-1/4}e^{-x^2/4\\sigma^2}$ is a normalized Gaussian and $a \\gg \\sigma$. Find $\\phi(k)$ and describe $|\\phi(k)|^2$.',
        steps: [
          '**One lump.** By the Gaussian pair of Lesson M5.3, with the constant $(2\\pi\\sigma^2)^{-1/4}$ carried along, $f$ has the transform $\\phi_f(k) = \\big(\\tfrac{2\\sigma^2}{\\pi}\\big)^{1/4}e^{-\\sigma^2k^2}$.',
          '**A shift in $x$.** In $\\tfrac{1}{\\sqrt{2\\pi}}\\int f(x - a)\\,e^{-ikx}\\,\\dd x$, substitute $u = x - a$. Then $e^{-ikx} = e^{-ika}e^{-iku}$, and the result is $e^{-ika}\\,\\phi_f(k)$.',
          '**Both lumps.** By linearity, $\\phi(k) = \\tfrac{1}{\\sqrt2}\\big(e^{-ika} + e^{ika}\\big)\\phi_f(k) = \\sqrt2\\cos(ka)\\,\\phi_f(k)$, using $e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$.',
          '**The weights.** $|\\phi(k)|^2 = 2\\cos^2(ka)\\,|\\phi_f(k)|^2$: the single-lump Gaussian, cut into stripes by $\\cos^2(ka)$.',
          '**The stripes.** $\\cos^2(ka) = 0$ at $ka = \\pi/2, 3\\pi/2, \\ldots$, so the dark stripes are $\\pi/a$ apart. Lumps $2a = 6$ nm apart give stripes every $\\pi/(3\\ \\text{nm}) = 1.05\\ \\text{nm}^{-1}$.',
          '**Check the normalization.** $\\int 2\\cos^2(ka)|\\phi_f|^2\\,\\dd k = \\int(1 + \\cos 2ka)|\\phi_f|^2\\,\\dd k \\approx 1$, because $\\cos 2ka$ swings many times across the Gaussian when $a \\gg \\sigma$ and averages away. Plancherel agrees: the lumps barely overlap, so $\\int|\\Psi|^2\\,\\dd x \\approx 1$ too.'
        ],
        takeaway: 'A particle in two places at once has a striped distribution of wave numbers, with stripes $\\pi/a$ apart: the arithmetic of the two-slit pattern, with $x$ and $k$ trading roles.'
      },
      {
        title: 'An electron packet in numbers',
        prompt: 'An electron packet has a Gaussian weight with $|\\phi(k)|^2$ centered at $k_0 = 10.0$ nm$^{-1}$ and standard deviation $\\sigma_k = 1.0$ nm$^{-1}$. Find its central wavelength, its width $\\sigma_x$ if it is a plain Gaussian packet, and the energies of the plane waves at $k_0$ and at $k_0 \\pm 2\\sigma_k$. Use $\\hbar^2/2m = 0.0381$ eV·nm$^2$ for an electron.',
        steps: [
          '**Wavelength.** $\\lambda_0 = 2\\pi/k_0 = 2\\pi/(10.0\\ \\text{nm}^{-1}) = 0.628$ nm.',
          '**Width in $x$.** A Gaussian packet with no extra phases has $\\sigma_x\\sigma_k = \\tfrac12$ (Lesson M5.3), so $\\sigma_x = 1/(2\\sigma_k) = 0.50$ nm, less than one wavelength.',
          '**Central energy.** $E(k_0) = \\hbar^2k_0^2/2m = 0.0381 \\times 100$ eV $= 3.81$ eV.',
          '**The spread of energies.** At $k = 8.0$ nm$^{-1}$, $E = 0.0381 \\times 64$ eV $= 2.44$ eV. At $k = 12.0$ nm$^{-1}$, $E = 0.0381 \\times 144$ eV $= 5.49$ eV.',
          '**Interpretation.** A packet half a nanometer wide is built from plane waves whose energies span several electron volts. It has no definite energy, just as a narrow packet in the well needed many states in Lesson 2.7.',
          '**What stays fixed.** The weights $|\\phi(k)|^2$, and with them this whole range of energies, never change as the packet moves. Only the phases do.'
        ],
        takeaway: 'To read a packet, look at its weights: the center sets the typical wavelength and energy, and the spread in $k$ sets both the width in $x$ and the range of energies.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'One plane wave',
        prompt: 'A free electron is in a plane wave with $k = 5.0$ nm$^{-1}$. What is its energy, in electron volts? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.9522, tol: 0.01, units: 'eV',
        hints: ['$E = \\hbar^2k^2/2m = (\\hbar c\\,k)^2/(2mc^2)$.'],
        solution: '$E = \\dfrac{(197.3 \\times 5.0)^2}{2 \\times 0.511\\times10^6}$ eV $= \\dfrac{9.73\\times10^5}{1.022\\times10^6}$ eV $= 0.952$ eV. The wavelength is $2\\pi/k = 1.26$ nm. Any positive energy is possible; this one is just one point of the continuum.'
      },
      {
        id: 'p2', level: 1, type: 'multi', tag: 'Free solutions',
        prompt: 'In units with $\\hbar = m = 1$, which of these solve the free Schrödinger equation $i\\,\\partial_t\\Psi = -\\tfrac12\\partial_x^2\\Psi$? Select all that apply.',
        choices: ['$e^{i(2x - 2t)}$', '$e^{i(2x - 4t)}$', '$e^{-i(3x + 4.5t)}$', '$\\cos(2x)\\,e^{-2it}$', '$e^{i(x - t)}$'],
        answer: [0, 2, 3],
        hints: ['A plane wave $e^{i(kx - \\omega t)}$ works only if $\\omega = k^2/2$.', 'Write $e^{-i(3x + 4.5t)}$ as $e^{i(kx - \\omega t)}$: what are $k$ and $\\omega$? And $\\cos 2x$ is a sum of two plane waves.'],
        solution: '$e^{i(2x - 2t)}$ has $k = 2$, $\\omega = 2 = k^2/2$: yes. $e^{i(2x - 4t)}$ would need $\\omega = 2$: no. $e^{-i(3x + 4.5t)} = e^{i(-3x - 4.5t)}$ has $k = -3$ and $\\omega = 4.5 = k^2/2$: yes, a wave moving left. $\\cos(2x)e^{-2it} = \\tfrac12\\big(e^{i(2x - 2t)} + e^{i(-2x - 2t)}\\big)$ is a sum of two solutions with the same $\\omega$: yes, a standing wave. $e^{i(x - t)}$ would need $\\omega = \\tfrac12$: no.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Width from weights',
        prompt: 'A Gaussian packet with no extra phases has weights $|\\phi(k)|^2$ with standard deviation $\\sigma_k = 0.25$ nm$^{-1}$. What is its width $\\sigma_x$, in nanometers?',
        answer: 2.0, tol: 0.005, units: 'nm',
        hints: ['For such a Gaussian, $\\sigma_x\\sigma_k = \\tfrac12$ (Lesson M5.3).'],
        solution: '$\\sigma_x = 1/(2\\sigma_k) = 1/(0.50\\ \\text{nm}^{-1}) = 2.0$ nm. A narrower spread of wave numbers makes a wider packet.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Who goes where',
        prompt: 'A packet’s weight has two well-separated bumps: one near $k = +3$ nm$^{-1}$ that holds 80 percent of $\\int|\\phi|^2\\,\\dd k$, and one near $k = -3$ nm$^{-1}$ that holds the rest. Long after the packet splits, what is the probability of finding the particle in the part moving left?',
        answer: 0.2, tol: 0.005,
        hints: ['The weights never change. Each bump carries its own share of the probability.'],
        solution: 'The bump near $-3$ nm$^{-1}$ holds 20 percent of $\\int|\\phi|^2\\,\\dd k$, and the size of each weight never changes, so the left-moving part carries probability $0.2$ forever. Plancherel ties the two descriptions together: once the halves have separated, $\\int|\\Psi|^2$ over each half equals $\\int|\\phi|^2$ over the matching bump.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Normalize a weight',
        prompt: 'Find the positive constant $N$ that normalizes the weight $\\phi(k) = N\\,k\\,e^{-k^2/2}$, with $k$ in nm$^{-1}$, so that $\\int|\\phi|^2\\,\\dd k = 1$. Give $N$ in units of nm$^{3/2}$.',
        answer: 1.0623, tol: 0.005,
        hints: ['You need $\\int k^2e^{-k^2}\\,\\dd k$. From Lesson M2.4, $\\int x^2e^{-\\alpha x^2}\\dd x = \\tfrac12\\sqrt{\\pi}\\,\\alpha^{-3/2}$.'],
        solution: '$\\int|\\phi|^2\\,\\dd k = N^2\\int k^2e^{-k^2}\\,\\dd k = N^2\\cdot\\tfrac12\\sqrt\\pi$, using $\\alpha = 1$. Setting this to one gives $N^2 = 2/\\sqrt\\pi = 1.128$, so $N = 1.062$. This weight has no plane waves at $k = 0$, and equal amounts at $\\pm k$.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'A packet with a node',
        prompt: 'The weight $\\phi(k) = k\\,e^{-\\sigma^2k^2}$ (not normalized) builds the starting state $\\Psi(x,0) = i\\,C\\,x\\,e^{-x^2/4\\sigma^2}$. Find $C$. Enter it in terms of `s` for $\\sigma$.',
        answer: '1/(2*sqrt(2)*s^3)', vars: { s: [0.5, 2] }, placeholder: '1/(...)',
        hints: ['$k\\,e^{ikx} = -i\\,\\dd(e^{ikx})/\\dd x$, so the factor $k$ becomes $-i\\,\\dd/\\dd x$ outside the integral.', 'The integral without the $k$ is the Gaussian pair: $\\tfrac{1}{\\sqrt2\\,\\sigma}e^{-x^2/4\\sigma^2}$. Now differentiate.'],
        solution: '$\\Psi(x,0) = \\dfrac{1}{\\sqrt{2\\pi}}\\displaystyle\\int k\\,e^{-\\sigma^2k^2}e^{ikx}\\,\\dd k = -i\\dv{}{x}\\Big[\\dfrac{1}{\\sqrt{2\\pi}}\\displaystyle\\int e^{-\\sigma^2k^2}e^{ikx}\\,\\dd k\\Big] = -i\\dv{}{x}\\Big[\\dfrac{1}{\\sqrt2\\,\\sigma}e^{-x^2/4\\sigma^2}\\Big]$. The derivative brings down $-x/2\\sigma^2$, so $\\Psi(x,0) = -i\\cdot\\dfrac{1}{\\sqrt2\\,\\sigma}\\cdot\\Big(-\\dfrac{x}{2\\sigma^2}\\Big)e^{-x^2/4\\sigma^2} = \\dfrac{i\\,x}{2\\sqrt2\\,\\sigma^3}\\,e^{-x^2/4\\sigma^2}$, so $C = 1/(2\\sqrt2\\,\\sigma^3)$. A weight that vanishes at $k = 0$ gives a packet with a node at $x = 0$, the same shape as the oscillator’s $\\psi_1$.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Plancherel, checked',
        prompt: 'Take $\\sigma = 1$ in problem 6, so $\\phi(k) = k\\,e^{-k^2}$ and $\\Psi(x,0) = \\dfrac{i\\,x}{2\\sqrt2}\\,e^{-x^2/4}$. Compute $\\int|\\phi(k)|^2\\,\\dd k$, and check that $\\int|\\Psi(x,0)|^2\\,\\dd x$ gives the same number.',
        answer: 0.31333, tol: 0.005,
        hints: ['$\\int k^2e^{-2k^2}\\,\\dd k$ uses $\\int x^2e^{-\\alpha x^2}\\dd x = \\tfrac12\\sqrt\\pi\\,\\alpha^{-3/2}$ with $\\alpha = 2$.', 'For $\\Psi$: $\\int\\frac{x^2}{8}e^{-x^2/2}\\,\\dd x$, the same formula with $\\alpha = \\tfrac12$.'],
        solution: 'In $k$: $\\int k^2e^{-2k^2}\\,\\dd k = \\tfrac12\\sqrt\\pi\\cdot2^{-3/2} = 0.3133$. In $x$: $\\int\\frac{x^2}{8}e^{-x^2/2}\\,\\dd x = \\frac18\\cdot\\tfrac12\\sqrt\\pi\\cdot(\\tfrac12)^{-3/2} = \\frac18\\cdot\\tfrac12\\sqrt\\pi\\cdot2\\sqrt2 = \\frac{\\sqrt{2\\pi}}{8} = 0.3133$. They agree, as Plancherel requires. Dividing both $\\phi$ and $\\Psi$ by $\\sqrt{0.3133}$ normalizes the pair at once.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Overlapping bumps',
        prompt: 'The weight $\\phi(k) = N\\big[e^{-\\sigma^2(k - k_1)^2} + e^{-\\sigma^2(k + k_1)^2}\\big]$ has $\\sigma = 0.50$ nm and $k_1 = 1.0$ nm$^{-1}$, so its two bumps overlap. Find the positive $N$ that normalizes it, in nm$^{1/2}$.',
        answer: 0.35237, tol: 0.005,
        hints: ['Square the bracket: two squared terms and a cross term. Each squared term integrates to $\\sqrt{\\pi/2\\sigma^2}$.', 'In the cross term, $(k - k_1)^2 + (k + k_1)^2 = 2k^2 + 2k_1^2$, so it integrates to $e^{-2\\sigma^2k_1^2}\\sqrt{\\pi/2\\sigma^2}$ and appears twice.'],
        solution: '$\\int|\\phi|^2\\,\\dd k = N^2\\Big[2\\sqrt{\\tfrac{\\pi}{2\\sigma^2}} + 2e^{-2\\sigma^2k_1^2}\\sqrt{\\tfrac{\\pi}{2\\sigma^2}}\\Big] = N^2\\,\\dfrac{\\sqrt{2\\pi}}{\\sigma}\\big(1 + e^{-2\\sigma^2k_1^2}\\big)$. With $\\sigma = 0.5$ and $k_1 = 1$: $\\sqrt{2\\pi}/\\sigma = 5.013$ and $1 + e^{-0.5} = 1.607$, so $N^2 = 1/8.054 = 0.1242$ and $N = 0.352$. Ignoring the overlap would give $N = 0.447$, about 27 percent too large: when bumps overlap, their cross term counts.'
      }
    ],
    keyIdeas: [
      'With $V = 0$ there are no boundary conditions to quantize anything: every $E > 0$ is allowed, with plane waves $e^{i(kx - \\omega t)}$, $\\omega = \\hbar k^2/2m$, for every real $k$.',
      'A plane wave has a definite momentum $\\hbar k$ but the same density everywhere, so it cannot be normalized. It is a building block, not a state.',
      'Physical states are packets, $\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)e^{i(kx - \\omega t)}\\dd k$, whose weights are the Fourier transform of $\\Psi(x,0)$.',
      'By Plancherel, $\\int|\\Psi(x,t)|^2\\dd x = \\int|\\phi(k)|^2\\dd k$ at every time: each plane wave keeps its weight, and only the phases change.'
    ],
    equations: [
      { label: 'Plane waves', tex: '\\Psi_k(x,t) = e^{i(kx - \\omega t)}, \\qquad \\omega = \\frac{\\hbar k^2}{2m}' },
      { label: 'Wave packet', tex: '\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{i(kx - \\omega t)}\\,\\dd k' },
      { label: 'The weights', tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int\\Psi(x,0)\\,e^{-ikx}\\,\\dd x' },
      { label: 'Plancherel', tex: '\\int|\\Psi(x,t)|^2\\,\\dd x = \\int|\\phi(k)|^2\\,\\dd k' }
    ],
    terms: [
      { term: 'Free particle', def: 'A particle with no potential energy, $V = 0$ everywhere.' },
      { term: 'Plane wave', def: 'The separable free solution $e^{i(kx - \\omega t)}$, with definite momentum $\\hbar k$ and energy $\\hbar\\omega = \\hbar^2k^2/2m$, but infinite norm.' },
      { term: 'Continuous spectrum', def: 'A set of allowed energies that fills an interval, here every $E > 0$, instead of a discrete ladder.' },
      { term: 'Wave packet', def: 'A normalizable superposition of plane waves, $\\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)e^{i(kx - \\omega t)}\\dd k$.' },
      { term: 'Weight function', def: 'The function $\\phi(k)$ that says how much of each plane wave a packet contains; the Fourier transform of $\\Psi(x,0)$.' }
    ],
    further: [
      'Lesson 2.13 sets these packets moving: it finds their speed, the group velocity, and how fast they spread.',
      'Lesson 3.7 shows that $|\\phi(k)|^2$ is the probability density for momentum $\\hbar k$.'
    ]
  });
})();
