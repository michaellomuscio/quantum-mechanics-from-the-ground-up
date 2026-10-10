/* Part III · Unit 5 · Identical particles and matter, lessons 5.1 to 5.7 (edition 2).
   5.1 Two particles, one wave function     5.2 Bosons, fermions, and exchange     5.3 Helium and the exclusion principle
   5.4 Shells and the periodic table        5.5 The free electron gas              5.6 Bloch's theorem
   5.7 Bands and gaps
   Canvas helpers below are adapted from the edition-1 unit 5 file (content/u5.js). The heavier helpers (heat maps,
   atomic data, the Fermi sea, the Dirac comb) live on QM.u5 (src/sims/u5.js) and are used only inside draw and
   setup functions. All motion is a pure function of the scene state s. */
(function () {
  'use strict';
  const PI = Math.PI;
  const X = () => QM.u5; // resolved at draw time

  // ---------------------------------------------------------------- shared helpers
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  // eased 0→1 sweep that starts when cue k begins (plus a delay) and lasts d seconds
  const sweep = (g, s, k, d, delay) => (k > s.cue ? 0 : g.U.easeInOut((s.T - (s.cues[k] || 0) - (delay || 0)) / (d || 1)));
  const wpsi = (n, x) => Math.SQRT2 * Math.sin(n * PI * x);
  // Axis frame for an (x₁, x₂) square: tick labels 0 and a, axis names, and (optionally) the diagonal x₁ = x₂.
  function squareAxes(g, x, y, S, o) {
    o = o || {};
    const c = g.c, a = o.alpha === undefined ? 1 : o.alpha;
    if (a <= 0) return;
    g.rect(x, y, S, S, { color: c.axis, width: 1, alpha: a });
    g.text('0', x, y + S + 18, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
    g.text('a', x + S, y + S + 18, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
    g.text('a', x - 14, y, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a });
    if (o.names !== false) {
      g.text('x₁', x + S / 2, y + S + 24, { font: 'mono', size: 20, color: c.fg2, align: 'center', alpha: a });
      g.text('x₂', x - 18, y + S / 2, { font: 'mono', size: 20, color: c.fg2, align: 'right', alpha: a });
    }
    if (o.diagonal !== false) g.line(x, y + S, x + S, y, { color: c.fg2, width: 1.5, alpha: 0.75 * a * (o.diagAlpha === undefined ? 1 : o.diagAlpha) });
  }
  // a filled density curve along the top edge (o.side 'top') or the right edge ('right') of a square at (x, y), side S
  function edgeDensity(g, x, y, S, f, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, a = o.alpha === undefined ? 1 : o.alpha, hgt = o.h || 54, gap = o.gap || 8, mx = o.max || 2.2;
    if (a <= 0) return;
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const u = i / 160, v = f(u) / mx * hgt;
      pts.push(o.side === 'right' ? [x + S + gap + v, y + S - u * S] : [x + u * S, y - gap - v]);
    }
    const a0 = o.side === 'right' ? [x + S + gap, y + S] : [x, y - gap], a1 = o.side === 'right' ? [x + S + gap, y] : [x + S, y - gap];
    ctx.save(); ctx.globalAlpha *= a;
    ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(a1[0], a1[1]); ctx.closePath();
    ctx.fillStyle = o.color || c.purple; ctx.globalAlpha *= 0.18; ctx.fill(); ctx.globalAlpha /= 0.18;
    ctx.strokeStyle = o.color || c.purple; ctx.lineWidth = 2.4; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
    ctx.restore();
  }
  // Heat images of the two-particle densities for states (na, nb), all three kinds on one brightness scale.
  function trioImages(na, nb, M) {
    const U5 = X(), d = {}, img = {};
    let mx = 0;
    ['dist', 'boson', 'fermion'].forEach(k => { d[k] = U5.twoDensity(na, nb, k, M || 200); mx = Math.max(mx, d[k].max); });
    ['dist', 'boson', 'fermion'].forEach(k => { img[k] = U5.heatCanvas(d[k], 'dark', { max: mx }); });
    return img;
  }

  // =====================================================================================
  // 5.1  Two particles, one wave function
  // =====================================================================================
  QM.lesson({
    id: 'q5l1',
    title: 'Two particles, one wave function',
    hook: 'One point in a square describes where both particles are, and the wave function of the pair lives on that square.',
    objectives: [
      'Read a two-particle wave function $\\Psi(x_1, x_2)$ as a function on the square of positions, and turn $|\\Psi|^2\\,\\dd x_1\\,\\dd x_2$ into joint probabilities with double integrals.',
      'Normalize a two-particle wave function, and find the density of one particle alone by integrating over the other.',
      'Write the Hamiltonian for two noninteracting particles and show that a product $\\psi_a(x_1)\\psi_b(x_2)$ solves it with $E = E_a + E_b$.',
      'Explain why the particles of a product state are independent, and recognize a wave function that is not a product.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.1', title: 'Two particles, one wave function', sub: 'A wave function on a square, joint probabilities, and the simplest states of a pair' },
        say: ['Welcome to Unit 5.', 'Every wave function so far has described one particle. Atoms, metals, and stars are made of many particles, and quantum mechanics has to describe them together.', 'This lesson takes the first step: two particles on a line.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One point in a square records two positions', 'One wave function for the pair, and joint probabilities', 'The Hamiltonian for two particles, and product states', 'Regions, double integrals, and one particle alone', 'Independent particles, and a question about labels'] },
        say: ['Here is the plan.', 'First, a picture: one point in a square records where both particles are.', 'The pair has a single wave function on that square, and its squared size gives joint probabilities.', 'Then we write the Hamiltonian for two particles, and solve it with products of one-particle states.', 'We turn questions about the pair into regions of the square, and compute them with double integrals.', 'Finally, we see what makes two particles independent, and ask a question about labels.'],
        hold: 1
      },
      {
        section: 'Two positions, one point',
        show: {
          type: 'canvas', title: 'One point for two positions',
          draw(g, s) {
            const c = g.c;
            const p1 = t => 0.5 + 0.36 * Math.sin(0.9 * t), p2 = t => 0.5 + 0.31 * Math.sin(0.62 * t + 2);
            const x1 = p1(s.T), x2 = p2(s.T);
            // the box with two particles in it
            const a0 = g.alpha(s, 0, 0.6), bx = 120, bw = 440, fy = 470;
            g.rect(bx - 40, fy - 190, 40, 190, { fill: c.potential, alpha: a0 });
            g.rect(bx + bw, fy - 190, 40, 190, { fill: c.potential, alpha: a0 });
            g.line(bx, fy, bx + bw, fy, { color: c.axis, width: 1.5, alpha: a0 });
            g.text('0', bx, fy + 26, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a0 });
            g.text('a', bx + bw, fy + 26, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a0 });
            [[x1, c.purple, '1', 'x₁', -1], [x2, c.teal, '2', 'x₂', 1]].forEach(([x, col, lab, nm, sd]) => {
              g.dot(bx + x * bw, fy - 16, { r: 14, color: col, alpha: a0 });
              g.text(lab, bx + x * bw, fy - 50, { font: 'mono', size: 20, color: col, align: 'center', alpha: a0 });
            });
            g.md('cap0', 'Two particles in one box', bx + bw / 2, 236, { size: 24, color: c.fg2, alpha: a0 });
            // configuration space
            const a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6), qx = 740, qy = 190, S = 380;
            squareAxes(g, qx, qy, S, { alpha: a1, diagonal: false });
            if (a3 > 0) {
              g.line(qx, qy + S, qx + S, qy, { color: c.gold, width: 2.5, alpha: a3 });
              g.tex('diag', 'x_1 = x_2', qx + S - 96, qy + 34, { size: 24, color: c.gold, anchor: 'e', alpha: a3 });
            }
            if (a1 > 0) {
              const Pt = t => [qx + p1(t) * S, qy + S - p2(t) * S];
              for (let i = 1; i <= 90; i++) {
                const A = Pt(s.T - 6 * (i - 1) / 90), B = Pt(s.T - 6 * i / 90);
                g.line(A[0], A[1], B[0], B[1], { color: c.gold, width: 2, alpha: a1 * 0.6 * (1 - i / 90) });
              }
              const [px, py] = Pt(s.T);
              if (a2 > 0) {
                g.line(px, py, px, qy + S, { color: c.purple, width: 2, alpha: 0.85 * a2 });
                g.line(px, py, qx, py, { color: c.teal, width: 2, alpha: 0.85 * a2 });
                g.dot(px, qy + S, { r: 7, color: c.purple, alpha: a2 });
                g.dot(qx, py, { r: 7, color: c.teal, alpha: a2 });
              }
              g.dot(px, py, { r: 10, color: c.gold, alpha: a1 });
            }
            g.md('cap1', 'One point $(x_1, x_2)$ in a square', qx + S / 2, 150, { size: 24, color: c.fg2, alpha: a1 });
            g.md('cap3', 'On the diagonal, both particles are at the same place.', 640, 660, { size: 22, color: c.gold, alpha: a3 });
          }
        },
        say: ['Picture two particles in the same box, from zero to a. Particle one, in purple, is at x one. Particle two, in teal, is at x two.', 'Now draw a square, with x one across and x two up. One point in this square records both positions at once.', 'As the particles move, the gold point wanders. Its shadow on the bottom edge is particle one, and its shadow on the left edge is particle two.', 'Along the diagonal, x one equals x two: points there put both particles at the same place.']
      },
      {
        show: {
          type: 'eq', title: 'One wave function for the pair', size: 'sm',
          lines: [
            { tex: '\\Psi(x_1, x_2, t)', note: 'one complex number for each pair of positions: a function on the square', at: 0 },
            { tex: '|\\Psi(x_1, x_2, t)|^2\\,\\dd x_1\\,\\dd x_2', note: 'probability that particle 1 is within $\\dd x_1$ of $x_1$ **and** particle 2 is within $\\dd x_2$ of $x_2$', at: 1 },
            { tex: '\\text{one particle: } |\\psi(x)|^2\\,\\dd x \\qquad \\text{in space: } |\\psi(\\vb r)|^2\\,\\dd^3 r', note: 'Lessons M2.3 and M6.1', at: 2, size: 24 },
            { tex: 'P = \\int_{c_2}^{d_2}\\!\\!\\int_{c_1}^{d_1} |\\Psi|^2\\,\\dd x_1\\,\\dd x_2', note: 'particle 1 in $[c_1, d_1]$ and particle 2 in $[c_2, d_2]$', at: 3 },
            { tex: '\\int_0^a\\!\\!\\int_0^a |\\Psi|^2\\,\\dd x_1\\,\\dd x_2 = 1', note: 'normalization: the pair is somewhere', at: 4, box: true }
          ]
        },
        say: ['Quantum mechanics describes the pair with one wave function, psi of x one and x two. It gives one complex number for each pair of positions: a function on the square.', 'Its squared size, times a small area d x one d x two, is a joint probability: particle one near x one, and at the same time particle two near x two.', 'Recall Lessons M2.3 and M6.1. For one particle, a density times a small width is a probability; in space, a density times a small volume. Here it is a density times a small area.', 'So the probability that each particle lies in its own interval is a double integral over a rectangle of the square.', 'And the integral over the whole square is one. In words: the pair is certainly somewhere.'],
        hold: 1
      },
      {
        section: 'Two particles, one equation',
        show: {
          type: 'eq', title: 'The Hamiltonian for two particles', size: 'sm',
          lines: [
            { tex: '\\Ham = -\\frac{\\hbar^2}{2m}\\pdv{^2}{x_1^2} - \\frac{\\hbar^2}{2m}\\pdv{^2}{x_2^2} + V(x_1) + V(x_2)', at: 1, box: true },
            { tex: '-\\frac{\\hbar^2}{2m}\\pdv{^2}{x_1^2}', note: 'kinetic energy of particle 1: how $\\Psi$ bends along $x_1$, with $x_2$ held fixed (partial derivatives, Lesson M4.5)', at: 2 },
            { tex: 'V(x_1) + V(x_2)', note: 'each particle feels the potential at its own position; no force between the particles, for now', at: 3 },
            { tex: 'i\\hbar\\pdv{\\Psi}{t} = \\Ham\\Psi, \\qquad \\Ham\\psi = E\\,\\psi', note: 'the same equations as Lessons 1.3 and 2.1, now on the square', at: 4 }
          ]
        },
        say: ['How does the pair change in time? The Schrödinger equation keeps its form; only the Hamiltonian is new.', 'For two particles of mass m in the same potential V, it adds up the energies of both.', 'Each particle has its own kinetic term, a partial second derivative in its own coordinate: how psi bends along x one, with x two held fixed.', 'Each particle also feels the potential at its own position. There is no term for a force between the particles yet: they do not interact.', 'The equations are the ones you know. i h-bar times the rate of change of psi equals H psi, and stationary states solve H psi equals E psi.']
      },
      {
        show: {
          type: 'eq', title: 'Try a product of one-particle states', size: 'sm',
          lines: [
            { tex: '\\psi(x_1, x_2) = \\psi_a(x_1)\\,\\psi_b(x_2)', note: '$\\psi_a$ and $\\psi_b$: one-particle stationary states, with energies $E_a$ and $E_b$', at: 1 },
            { tex: '\\pdv{^2}{x_1^2}\\Big[\\psi_a(x_1)\\,\\psi_b(x_2)\\Big] = \\psi_a\'\'(x_1)\\,\\psi_b(x_2)', note: 'while $x_1$ varies, $\\psi_b(x_2)$ is a constant', at: 2 },
            { tex: '\\Ham\\psi = \\Big[-\\tfrac{\\hbar^2}{2m}\\psi_a\'\' + V\\psi_a\\Big]\\psi_b + \\psi_a\\Big[-\\tfrac{\\hbar^2}{2m}\\psi_b\'\' + V\\psi_b\\Big]', note: 'group the four terms by particle', at: 3 },
            { tex: '= E_a\\,\\psi_a\\psi_b + E_b\\,\\psi_a\\psi_b = (E_a + E_b)\\,\\psi', note: 'each bracket is a one-particle equation', at: 4, box: true }
          ]
        },
        say: ['Now look for stationary states. Here is a natural guess.', 'Put particle one in a one-particle stationary state, psi a, and particle two in psi b, and multiply. Their energies are E a and E b.', 'Take the second derivative with respect to x one. Only the first factor depends on x one, so psi b of x two rides along as a constant.', 'Apply the whole Hamiltonian and group the four terms by particle. Each bracket is a one-particle Hamiltonian acting on its own state.', 'So each bracket gives its energy times its state, and the product is a stationary state with energy E a plus E b.', 'In words: when the particles do not interact, each keeps its own state, and their energies simply add.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'A product state in the box',
          setup(g) { const U5 = X(); g.state.img = U5.heatCanvas(U5.twoDensity(1, 2, 'dist', 220), 'dark'); },
          draw(g, s) {
            const c = g.c, U5 = X();
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.tex('rec1', '\\psi_n(x) = \\sqrt{\\tfrac{2}{a}}\\,\\sin\\frac{n\\pi x}{a}', 300, 245, { size: 32, alpha: a0 });
            g.tex('rec2', 'E_n = n^2 E_1, \\qquad E_1 = \\frac{\\pi^2\\hbar^2}{2ma^2}', 300, 325, { size: 28, alpha: a0 });
            g.text('the infinite well (Lessons 2.4 and 2.5)', 300, 385, { font: 'body', size: 18, color: c.fg3, align: 'center', alpha: a0 });
            g.tex('prod', '\\psi_1(x_1)\\,\\psi_2(x_2)', 300, 470, { size: 34, color: c.gold, alpha: a1 });
            g.tex('en', 'E = E_1 + 4E_1 = 5E_1', 300, 535, { size: 30, color: c.gold, alpha: a1 });
            const S = 360, hx = 640, hy = 240;
            const ah = g.alpha(s, 2, 0.8);
            if (ah > 0) { g.rect(hx, hy, S, S, { fill: U5.rampColor('dark', 0), alpha: ah }); U5.drawHeat(g.ctx, g.state.img, hx, hy, S, 0, ah); }
            squareAxes(g, hx, hy, S, { alpha: g.alpha(s, 2), diagonal: false });
            edgeDensity(g, hx, hy, S, u => wpsi(1, u) * wpsi(1, u), { side: 'top', alpha: a2, h: 62 });
            edgeDensity(g, hx, hy, S, u => wpsi(2, u) * wpsi(2, u), { side: 'right', alpha: a3, h: 62 });
            g.text('particle 1: one hump', hx, hy - 92, { font: 'mono', size: 16, color: c.purple, alpha: a2 });
            g.text('particle 2:', hx + S + 82, hy + S / 2 - 12, { font: 'mono', size: 16, color: c.purple, alpha: a3 });
            g.text('two humps', hx + S + 82, hy + S / 2 + 12, { font: 'mono', size: 16, color: c.purple, alpha: a3 });
          }
        },
        say: ['Take the infinite well of Lessons 2.4 and 2.5, with states root two over a times the sine of n pi x over a, and energies n squared E one.', 'Put particle one in the ground state and particle two in the first excited state. The product has energy E one plus four E one, which is five E one.', 'Here is its density on the square. Along x one there is a single hump, the ground state of particle one.', 'Along x two there are two humps, particle two’s excited state. So the square shows two bright lobes, one above the other.'],
        ask: { q: 'In the same well, particle 1 is in $\\psi_2$ and particle 2 is in $\\psi_3$. With $E_n = n^2E_1$, what is the energy of this product state?', choices: ['$5E_1$', '$13E_1$', '$25E_1$', '$36E_1$'], answer: 1, explain: 'The energies add: $E_2 + E_3 = 4E_1 + 9E_1 = 13E_1$. The wave functions multiply, but the energies do not.' }
      },
      {
        section: 'Probabilities on the square',
        show: { type: 'sim', title: 'Questions about the pair are regions of the square', sim: 'q5Joint', config: { state: 'product', n1: 1, n2: 2, region: 'none', showSlice: false, history: true }, cues: { 1: { region: 'left' }, 2: { region: 'strip' }, 3: { region: 'order' } } },
        say: ['Every question about where the two particles are is a region of the square. Its probability is the integral of the density over that region.', 'Both particles in the left half of the box is the lower left quarter of the square. For our state, its probability is one quarter.', 'Particle one in the left half, with particle two anywhere: the whole left half of the square. The probability is one half.', 'Particle one to the left of particle two, so that x one is less than x two: the triangle above the diagonal. Again one half.']
      },
      {
        show: {
          type: 'eq', title: 'Why one quarter: a product density splits the integral', size: 'sm',
          lines: [
            { tex: '|\\psi|^2 = |\\psi_a(x_1)|^2\\,|\\psi_b(x_2)|^2', at: 1 },
            { tex: '\\int_{c_2}^{d_2}\\!\\!\\int_{c_1}^{d_1} |\\psi_a(x_1)|^2|\\psi_b(x_2)|^2\\,\\dd x_1\\,\\dd x_2 = \\int_{c_2}^{d_2} |\\psi_b(x_2)|^2\\Big[\\int_{c_1}^{d_1}|\\psi_a(x_1)|^2\\,\\dd x_1\\Big]\\dd x_2', note: 'inner integral first, with $x_2$ held fixed', at: 2, size: 24 },
            { tex: '= \\Big[\\int_{c_1}^{d_1}|\\psi_a|^2\\,\\dd x_1\\Big]\\Big[\\int_{c_2}^{d_2}|\\psi_b|^2\\,\\dd x_2\\Big] = P_1 \\times P_2', note: 'the bracket is a number, so it comes out of the outer integral', at: 3 },
            { tex: 'P(\\text{both in the left half}) = \\tfrac12 \\times \\tfrac12 = \\tfrac14', note: 'each well density is symmetric about the center, so each half holds $\\tfrac12$', at: 4, box: true }
          ]
        },
        say: ['Where did the quarter come from? Here is the calculation.', 'The density of a product state is itself a product: the squared size of psi a in x one, times the squared size of psi b in x two.', 'Do the double integral one variable at a time. First integrate over x one, holding x two fixed.', 'That inner integral is just a number, so it comes out in front, leaving the probability for particle one times the probability for particle two.', 'Each well density is symmetric about the center, so each particle is in the left half with probability one half. Together: one quarter.', 'Over the whole square, the same split shows that a product of normalized states is normalized.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The density of one particle alone', size: 'sm',
          lines: [
            { tex: '\\rho_1(x_1) = \\int_0^a |\\Psi(x_1, x_2)|^2\\,\\dd x_2', note: 'add up every place particle 2 could be', at: 1, box: true },
            { tex: 'P(c \\le x_1 \\le d) = \\int_c^d \\rho_1(x_1)\\,\\dd x_1', at: 2 },
            { tex: '\\text{product state:}\\quad \\rho_1(x_1) = |\\psi_a(x_1)|^2\\int_0^a |\\psi_b(x_2)|^2\\,\\dd x_2 = |\\psi_a(x_1)|^2', at: 3 }
          ]
        },
        say: ['Often we ask about one particle only. Where is particle one, wherever particle two happens to be?', 'Integrate the density over every value of x two. The result, rho one of x one, is the density of particle one on its own.', 'Its integral over an interval gives particle one’s probability there. These are the curves along the edges of the square.', 'For a product state, the x two integral is one. In words: each particle on its own looks exactly like a single particle in its own state.'],
        hold: 1,
        ask: { q: 'For the product state $\\psi_1(x_1)\\psi_2(x_2)$ in the well, what is the probability that particle 2 is in the left half of the box, wherever particle 1 is?', choices: ['$\\tfrac14$', '$\\tfrac12$', '$\\tfrac{1}{\\sqrt2}$', '$1$'], answer: 1, explain: 'Integrate over particle 1: $\\rho_2(x_2) = |\\psi_2(x_2)|^2$, which is symmetric about the center, so half of it lies in the left half. One quarter is the answer to a different question: both particles in the left half.' }
      },
      {
        section: 'Independent particles',
        show: { type: 'sim', title: 'Does particle 1 tell you anything about particle 2?', sim: 'q5Joint', config: { state: 'product', n1: 1, n2: 2, region: 'none', slice: 0.2, anim: [{ at: 1, to: { slice: 0.8 }, dur: 4.5 }, { at: 3, set: { slice: 0.2 } }, { at: 4, to: { slice: 0.8 }, dur: 4.5 }] }, cues: { 3: { state: 'same', at: 3 }, 5: { region: 'left' } } },
        say: ['A product state has one more special property. Slice the square at a fixed position of particle one, x one equals c: the teal line.', 'The panel on the right shows how particle two is spread along that slice. Move the slice and watch the teal curve.', 'It never changes, and it matches the purple curve for particle two alone. Learning where particle one is tells you nothing about particle two: they are independent.', 'Not every wave function is a product. Here is a sum of two products, at one instant: both particles in the ground state, plus both in the excited state.', 'Move the slice again. Now the teal curve leans toward the slice: particle two tends to be on the same side as particle one.', 'Both in the left half now has probability zero point four three, not one quarter. Lesson 8.1 calls such states entangled.'],
        hold: 1
      },
      {
        section: 'A question about labels',
        show: {
          type: 'canvas', title: 'Which particle is which?',
          setup(g) { const U5 = X(); g.state.img = U5.heatCanvas(U5.twoDensity(1, 2, 'dist', 220), 'dark'); },
          draw(g, s) {
            const c = g.c, U5 = X(), S = 330, L = 170, R = 780, Y = 215;
            const a0 = g.alpha(s, 0, 0.6), sw = sweep(g, s, 1, 1.6), th = PI * sw;
            U5.drawHeat(g.ctx, g.state.img, L, Y, S, 0, a0);
            squareAxes(g, L, Y, S, { alpha: a0 });
            U5.drawHeat(g.ctx, g.state.img, R, Y, S, th, a0);
            squareAxes(g, R, Y, S, { alpha: a0 });
            g.md('lt', 'particle 1 in $\\psi_1$, particle 2 in $\\psi_2$', L + S / 2, Y - 34, { size: 22, color: c.fg2, alpha: a0 });
            g.md('rt0', 'particle 1 in $\\psi_1$, particle 2 in $\\psi_2$', R + S / 2, Y - 34, { size: 22, color: c.fg2, alpha: a0 * (1 - g.smooth(0.45, 0.55, sw)) });
            g.md('rt1', 'particle 1 in $\\psi_2$, particle 2 in $\\psi_1$', R + S / 2, Y - 34, { size: 22, color: c.gold, alpha: g.smooth(0.45, 0.55, sw) });
            const a1 = g.alpha(s, 1, 0.5);
            g.arrow(L + S + 46, Y + S / 2, R - 66, Y + S / 2, { color: c.gold, width: 2.5, head: 14, alpha: a1 });
            g.tex('swap', 'x_1 \\leftrightarrow x_2', (L + S + R) / 2, Y + S / 2 - 30, { size: 28, color: c.gold, alpha: a1 });
            g.md('c2', 'the lobes now sit side by side', R + S / 2, Y + S + 58, { size: 22, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('c3', 'Electron and proton: two different states. Two electrons: no experiment can tell them apart.', 640, 650, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) * (1 - g.alpha(s, 4)) });
            g.md('c4', 'For two electrons, which picture is right?', 640, 650, { size: 26, color: c.fg, alpha: g.alpha(s, 4) });
          }
        },
        say: ['One last question, to set up the next lesson. Here is our product state again.', 'Swap the labels, so that particle one is the excited one. Swapping x one and x two reflects the square across its diagonal.', 'The new density is different: the two lobes now sit side by side.', 'For an electron and a proton, the difference is real: they can be told apart. Two electrons are identical, and no experiment can say which is which.', 'So for two electrons, which of these pictures is right? Neither, as the next lesson shows.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Two particles share one wave function $\\Psi(x_1, x_2)$, a function on the square of their positions.',
            '$|\\Psi|^2\\,\\dd x_1\\,\\dd x_2$ is a joint probability. A question about the pair is a region of the square, computed with a double integral.',
            'Integrating over $x_2$ gives $\\rho_1(x_1)$, the density of particle 1 alone.',
            'With no interaction, $\\psi_a(x_1)\\psi_b(x_2)$ is a stationary state with $E = E_a + E_b$, and its particles are independent.'
          ]
        },
        say: ['To recap.', 'Two particles share one wave function, a function on the square of their positions.', 'Its squared size is a joint probability density, and every question about the pair is a region of the square, computed with a double integral.', 'Integrating over one particle gives the density of the other.', 'And with no interaction, a product of one-particle states is a stationary state, with energies that add and independent particles. Next: identical particles.']
      }
    ],
    explore: [
      {
        sim: 'q5Joint', title: 'Joint probabilities in a box',
        config: { state: 'product', n1: 1, n2: 2, region: 'middle', slice: 0.3 },
        intro: 'Two particles in an infinite well of width $a$, described by one of three wave functions. The square is the $(x_1, x_2)$ plane, with lengths in units of $a$. Pick a region to see its probability, and move the slice $x_1 = c$ to see how particle 2 is spread when particle 1 is found at $c$.',
        tasks: [
          'With **Product**, $n_1 = 1$ and $n_2 = 2$, choose **Both in the middle half**. Predict the joint probability using the first worked example, then compare the gold bar with $P_1 \\times P_2$.',
          'Keep the product state and drag the slice from $c = 0.1a$ to $c = 0.9a$. Predict what the teal curve does. Then set $n_2 = 3$ and repeat. Does the teal curve ever differ from the purple one?',
          'Switch to **Sum (+)** and sweep the slice again. When $c = 0.2a$, which half of the box does particle 2 prefer? Switch to **Sum (−)** and compare.',
          'With **Sum (+)**, choose **Both in the left half** and compare the joint probability with $P_1 \\times P_2$. Then try **Sum (−)**. Use the slice to explain both answers.',
          'Choose **Within a/4 of each other**. Before you look, rank the three wave functions by how often they put the particles close together. Then check with the readout.'
        ]
      }
    ],
    examples: [
      {
        title: 'Both particles near the middle',
        prompt: 'Two distinguishable particles share an infinite well of width $a$: particle 1 is in $\\psi_1$ and particle 2 is in $\\psi_2$. Find the probability that a measurement of both positions finds both particles in the middle half of the well, $a/4 < x < 3a/4$.',
        steps: [
          '**The region.** Both in the middle half is the central square of side $a/2$ in the $(x_1, x_2)$ square.',
          '**Split the integral.** The density $|\\psi_1(x_1)|^2|\\psi_2(x_2)|^2$ is a product and the region is a rectangle, so $P = P_1 \\times P_2$, with $P_n = \\int_{a/4}^{3a/4}|\\psi_n|^2\\,\\dd x$.',
          '**An antiderivative.** With $\\sin^2\\theta = \\tfrac12(1 - \\cos 2\\theta)$, $|\\psi_n|^2 = \\tfrac2a\\sin^2\\tfrac{n\\pi x}{a} = \\tfrac1a\\big(1 - \\cos\\tfrac{2n\\pi x}{a}\\big)$, so $\\int|\\psi_n|^2\\,\\dd x = \\tfrac xa - \\tfrac{1}{2n\\pi}\\sin\\tfrac{2n\\pi x}{a}$.',
          '**Particle 1, $n = 1$.** $P_1 = \\big(\\tfrac34 - \\tfrac14\\big) - \\tfrac{1}{2\\pi}\\big(\\sin\\tfrac{3\\pi}{2} - \\sin\\tfrac{\\pi}{2}\\big) = \\tfrac12 - \\tfrac{1}{2\\pi}(-2) = \\tfrac12 + \\tfrac1\\pi = 0.818$.',
          '**Particle 2, $n = 2$.** $P_2 = \\tfrac12 - \\tfrac{1}{4\\pi}\\big(\\sin 3\\pi - \\sin\\pi\\big) = \\tfrac12$. The region holds the inner half of each of the two humps.',
          '**Multiply.** $P = 0.818 \\times 0.5 = 0.409$.',
          '**Check.** Particle 1 alone is in the middle more often than not, since its single hump is centered there; particle 2 alone exactly half the time. The product, $0.41$, sits below both, as a probability for two events at once must.'
        ],
        takeaway: 'For a product state and a rectangular region, a double integral is the product of two single integrals, one for each particle.'
      },
      {
        title: 'A wave function that is not a product',
        prompt: 'On the square $0 \\le x_1, x_2 \\le 1$ (lengths in units of $a$), take the made-up two-particle wave function $\\Psi = A(x_1 + x_2)$. It is not a stationary state; it is chosen to practice the integrals. Normalize it, find the density of particle 1 alone, and test whether the particles are independent.',
        steps: [
          '**Square it.** $|\\Psi|^2 = A^2(x_1 + x_2)^2 = A^2(x_1^2 + 2x_1x_2 + x_2^2)$.',
          '**Inner integral, over $x_2$ with $x_1$ fixed.** $\\int_0^1 (x_1^2 + 2x_1x_2 + x_2^2)\\,\\dd x_2 = x_1^2 + x_1 + \\tfrac13$.',
          '**Outer integral, over $x_1$.** $\\int_0^1 \\big(x_1^2 + x_1 + \\tfrac13\\big)\\dd x_1 = \\tfrac13 + \\tfrac12 + \\tfrac13 = \\tfrac76$.',
          '**Normalize.** $A^2 \\cdot \\tfrac76 = 1$, so $A = \\sqrt{6/7} = 0.926$.',
          '**Particle 1 alone.** The inner integral of step 2 was exactly the integral over $x_2$, so $\\rho_1(x_1) = \\tfrac67\\big(x_1^2 + x_1 + \\tfrac13\\big)$. Check: $\\int_0^1\\rho_1\\,\\dd x_1 = \\tfrac67\\cdot\\tfrac76 = 1$.',
          '**One particle in the left half.** $P_1 = \\tfrac67\\int_0^{1/2}\\big(x^2 + x + \\tfrac13\\big)\\dd x = \\tfrac67\\big(\\tfrac1{24} + \\tfrac18 + \\tfrac16\\big) = \\tfrac67\\cdot\\tfrac13 = \\tfrac27$. By the symmetry of $\\Psi$, particle 2 has the same.',
          '**Both in the left half.** $\\tfrac67\\int_0^{1/2}\\!\\int_0^{1/2}(x_1 + x_2)^2\\,\\dd x_1\\,\\dd x_2 = \\tfrac67\\big(\\tfrac{1}{48} + \\tfrac{1}{32} + \\tfrac{1}{48}\\big) = \\tfrac67\\cdot\\tfrac{7}{96} = \\tfrac{1}{16} = 0.0625$.',
          '**Compare.** Independent particles would give $\\big(\\tfrac27\\big)^2 = 0.082$. The joint value is smaller, so this $\\Psi$ is not a product: the two positions are correlated.'
        ],
        takeaway: 'Integrate one variable at a time, and keep the inner integral: it is the density of the other particle. Comparing a joint probability with the product of the single ones tests for independence.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Energies add', prompt: 'Two distinguishable particles of the same mass share an infinite well: particle 1 is in $\\psi_3$ and particle 2 is in $\\psi_1$. They do not interact. What is the energy of this product state, in units of $E_1$?', answer: 10, tolAbs: 1e-6, units: '$E_1$', hints: ['The energies of the two particles add.', 'In the infinite well, $E_n = n^2E_1$.'], solution: '$E = E_3 + E_1 = 9E_1 + E_1 = 10E_1$. The product of the two wave functions solves the two-particle equation, and each factor contributes its own energy.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Regions', prompt: 'Which region of the $(x_1, x_2)$ square corresponds to the statement “particle 2 is in the right half of the box, and particle 1 is anywhere”?', choices: ['The right half of the square, $x_1 > a/2$', 'The top half of the square, $x_2 > a/2$', 'The top right quarter of the square', 'The triangle below the diagonal, $x_2 < x_1$'], answer: 1, why: ['That is the statement about particle 1, which runs across the square.', 'Correct: particle 2 is the vertical coordinate, and “particle 1 anywhere” allows every $x_1$.', 'That also requires particle 1 to be in the right half.', 'That is the statement “particle 2 is to the left of particle 1”.'], hints: ['Particle 1 is the horizontal coordinate and particle 2 the vertical one.'], solution: 'Particle 2’s position is $x_2$, the vertical coordinate. “In the right half of the box” means $x_2 > a/2$, and “particle 1 anywhere” puts no limit on $x_1$. The region is the top half of the square.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Normalization', prompt: 'On the square $0 \\le x_1, x_2 \\le 1$ (lengths in units of $a$), a two-particle wave function is $\\Psi = A\\,x_1x_2$. Find the positive constant $A$.', answer: 3, tol: 0.001, hints: ['$|\\Psi|^2 = A^2x_1^2x_2^2$ is a product, so the double integral over the square splits.', 'Each factor is $\\int_0^1 x^2\\,\\dd x = \\tfrac13$.'], solution: '$\\int_0^1\\!\\int_0^1 A^2x_1^2x_2^2\\,\\dd x_1\\,\\dd x_2 = A^2\\big(\\int_0^1x_1^2\\,\\dd x_1\\big)\\big(\\int_0^1x_2^2\\,\\dd x_2\\big) = A^2\\cdot\\tfrac13\\cdot\\tfrac13 = \\tfrac{A^2}{9}$. Setting this to 1 gives $A = 3$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'One particle alone', prompt: 'For the normalized state $\\Psi = 3x_1x_2$ of the previous problem, what is the probability that particle 1 is found in the left half, $0 < x_1 < \\tfrac12$, wherever particle 2 is?', answer: 0.125, tol: 0.005, hints: ['First integrate over $x_2$ to get $\\rho_1(x_1)$.', 'You should find $\\rho_1(x_1) = 3x_1^2$.'], solution: '$\\rho_1(x_1) = \\int_0^1 9x_1^2x_2^2\\,\\dd x_2 = 9x_1^2\\cdot\\tfrac13 = 3x_1^2$. Then $P = \\int_0^{1/2} 3x_1^2\\,\\dd x_1 = \\big[x_1^3\\big]_0^{1/2} = \\tfrac18$. Particle 1 is more likely to be found where $x_1$ is large, because $\\Psi$ grows with $x_1$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A rectangle', prompt: 'Particle 1 is in $\\psi_1$ and particle 2 is in $\\psi_2$ of an infinite well of width $a$, a product state. Find the probability that both particles are found in the left third of the well, $0 < x < a/3$.', answer: 0.07864, tol: 0.01, hints: ['The probability is $P_1 \\times P_2$, one single integral for each particle.', 'Use $\\int_0^{a/3}|\\psi_n|^2\\,\\dd x = \\tfrac13 - \\tfrac{1}{2n\\pi}\\sin\\tfrac{2n\\pi}{3}$.'], solution: 'For $n = 1$: $P_1 = \\tfrac13 - \\tfrac{1}{2\\pi}\\sin\\tfrac{2\\pi}{3} = 0.3333 - 0.1378 = 0.1955$. For $n = 2$: $P_2 = \\tfrac13 - \\tfrac{1}{4\\pi}\\sin\\tfrac{4\\pi}{3} = 0.3333 + 0.0689 = 0.4022$. So $P = 0.1955 \\times 0.4022 = 0.0786$. Particle 2 is twice as likely as particle 1 to be in the left third, because one of its humps sits at $a/4$, inside that third.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Products', prompt: 'Which of these two-particle functions can be written as a single product $f(x_1)\\,g(x_2)$? Select all that apply.', choices: ['$e^{-(x_1^2 + x_2^2)}$', '$x_1 + x_2$', '$e^{x_1 - x_2}$', '$\\sin(x_1 + x_2)$', '$x_1^2\\,x_2$', '$(x_1 - x_2)^2$'], answer: [0, 2, 4], hints: ['Try to factor each one, using rules such as $e^{u + v} = e^ue^v$.', 'A product obeys $\\Psi(x_1, x_2)\\,\\Psi(x_1\', x_2\') = \\Psi(x_1, x_2\')\\,\\Psi(x_1\', x_2)$ for any two points. One pair of points that breaks this rules a function out.'], solution: '$e^{-(x_1^2 + x_2^2)} = e^{-x_1^2}e^{-x_2^2}$, $e^{x_1 - x_2} = e^{x_1}e^{-x_2}$, and $x_1^2x_2$ are products. The others fail the test with the points $(0, 0)$ and $(1, 1)$, or $(0, 0)$ and $(\\tfrac\\pi2, \\tfrac\\pi2)$ for the sine: for $x_1 + x_2$, $\\Psi(0,0)\\Psi(1,1) = 0$ but $\\Psi(0,1)\\Psi(1,0) = 1$; for $(x_1 - x_2)^2$, the same pair gives $0$ and $1$; for $\\sin(x_1 + x_2)$, $\\Psi(0,0)\\Psi(\\tfrac\\pi2,\\tfrac\\pi2) = 0$ but $\\Psi(0,\\tfrac\\pi2)\\Psi(\\tfrac\\pi2,0) = 1$. The sine is a sum of two products, $\\sin x_1\\cos x_2 + \\cos x_1\\sin x_2$, which is not the same as one product.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Keeping apart', prompt: 'On the square $0 \\le x_1, x_2 \\le 1$, a two-particle wave function is $\\Psi = A(x_1 - x_2)$. Normalize it, then find the probability that the two particles are found within a distance $\\tfrac12$ of each other, $|x_1 - x_2| < \\tfrac12$.', answer: 0.3125, tol: 0.01, hints: ['Expanding gives $\\iint(x_1 - x_2)^2 = \\tfrac13 - 2\\cdot\\tfrac14 + \\tfrac13 = \\tfrac16$, so $A^2 = 6$.', 'The complement, $|x_1 - x_2| > \\tfrac12$, is two corner triangles. In the lower one, set $s = x_1 - x_2$: the points with $s$ between $s$ and $s + \\dd s$ form a strip of area $(1 - s)\\,\\dd s$.'], solution: '$A^2 = 6$. In the corner triangle where $x_1 - x_2 = s > \\tfrac12$, the strip at separation $s$ has area $(1 - s)\\,\\dd s$, so its probability is $6\\int_{1/2}^{1}s^2(1 - s)\\,\\dd s = 6\\big[\\tfrac{s^3}{3} - \\tfrac{s^4}{4}\\big]_{1/2}^{1} = 6\\big(\\tfrac1{12} - \\tfrac{5}{192}\\big) = 6\\cdot\\tfrac{11}{192} = 0.344$. The other corner gives the same, so $P(|x_1 - x_2| < \\tfrac12) = 1 - 2(0.344) = 0.3125$. A uniform density would give $\\tfrac34$. This $\\Psi$ vanishes on the diagonal and keeps the particles apart; the next lesson shows that identical fermions always behave this way.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Correlation', prompt: 'Show that every product state $\\psi_a(x_1)\\psi_b(x_2)$, with $\\psi_a$ and $\\psi_b$ normalized, has $\\langle x_1x_2\\rangle = \\langle x_1\\rangle\\langle x_2\\rangle$. Then take the sum of products from the lecture, $\\Psi = [\\psi_1(x_1)\\psi_1(x_2) + \\psi_2(x_1)\\psi_2(x_2)]/\\sqrt2$ in the infinite well, and show that $\\langle x_1x_2\\rangle - \\langle x_1\\rangle\\langle x_2\\rangle = X^2$, where $X = \\int_0^a \\psi_1\\,x\\,\\psi_2\\,\\dd x$. What does the sign say?', hints: ['For the product, $\\iint x_1x_2|\\psi_a(x_1)|^2|\\psi_b(x_2)|^2$ splits into two single integrals.', 'For the sum, expand $|\\Psi|^2$ into four terms. The cross terms contain $\\psi_1(x_1)\\psi_2(x_1)\\,\\psi_1(x_2)\\psi_2(x_2)$. In $\\langle x_1\\rangle$, their $x_2$ integral is $\\int\\psi_1\\psi_2\\,\\dd x_2 = 0$.', 'Each $|\\psi_n|^2$ in the well is symmetric about $a/2$, so $\\int x|\\psi_n|^2\\,\\dd x = a/2$.'], solution: 'Product: $\\langle x_1x_2\\rangle = \\big(\\int x_1|\\psi_a|^2\\,\\dd x_1\\big)\\big(\\int x_2|\\psi_b|^2\\,\\dd x_2\\big) = \\langle x_1\\rangle\\langle x_2\\rangle$.\n\nSum: the well states are real, so $|\\Psi|^2 = \\tfrac12\\big[\\psi_1(x_1)^2\\psi_1(x_2)^2 + \\psi_2(x_1)^2\\psi_2(x_2)^2 + 2\\psi_1(x_1)\\psi_2(x_1)\\psi_1(x_2)\\psi_2(x_2)\\big]$. For $\\langle x_1\\rangle$, the first two terms give $\\tfrac12\\big(\\tfrac a2 + \\tfrac a2\\big) = \\tfrac a2$, and the cross term gives $X\\int\\psi_1\\psi_2\\,\\dd x_2 = 0$. So $\\langle x_1\\rangle = \\langle x_2\\rangle = \\tfrac a2$. For $\\langle x_1x_2\\rangle$, the first two terms give $\\tfrac12\\big(\\tfrac{a^2}{4} + \\tfrac{a^2}{4}\\big) = \\tfrac{a^2}{4}$, and the cross term gives $\\tfrac12\\cdot 2\\,X\\cdot X = X^2$. So $\\langle x_1x_2\\rangle - \\langle x_1\\rangle\\langle x_2\\rangle = X^2$. With $X = -\\tfrac{16a}{9\\pi^2}$ this is $\\tfrac{256}{81\\pi^4}a^2 = 0.032\\,a^2$. It is positive: when particle 1 is right of center, particle 2 tends to be right of center too, the same-side tendency the slice showed. A product state can never do this.' }
    ],
    keyIdeas: [
      'Two particles on a line share one wave function $\\Psi(x_1, x_2)$, a function on the square of their positions, and $|\\Psi|^2\\,\\dd x_1\\,\\dd x_2$ is a joint probability.',
      'The probability of any statement about the pair is the integral of $|\\Psi|^2$ over the matching region of the square. Integrating over $x_2$ alone gives $\\rho_1(x_1)$, the density of particle 1.',
      'For two noninteracting particles the Hamiltonian is a sum of one-particle Hamiltonians, and a product $\\psi_a(x_1)\\psi_b(x_2)$ is a stationary state with $E = E_a + E_b$.',
      'In a product state the particles are independent: probabilities of rectangles multiply, and learning $x_1$ does not change the odds for $x_2$. Sums of products can correlate the particles.'
    ],
    equations: [
      { label: 'Joint probability', tex: '|\\Psi(x_1, x_2)|^2\\,\\dd x_1\\,\\dd x_2' },
      { label: 'Normalization', tex: '\\int_0^a\\!\\!\\int_0^a |\\Psi|^2\\,\\dd x_1\\,\\dd x_2 = 1' },
      { label: 'One particle alone', tex: '\\rho_1(x_1) = \\int |\\Psi(x_1, x_2)|^2\\,\\dd x_2' },
      { label: 'Two-particle Hamiltonian', tex: '\\Ham = -\\frac{\\hbar^2}{2m}\\Big(\\pdv{^2}{x_1^2} + \\pdv{^2}{x_2^2}\\Big) + V(x_1) + V(x_2)' },
      { label: 'Product state', tex: '\\psi = \\psi_a(x_1)\\,\\psi_b(x_2), \\qquad E = E_a + E_b' }
    ],
    terms: [
      { term: 'Configuration space', def: 'The space of all the particles’ positions at once. For two particles on a line it is the $(x_1, x_2)$ plane, where the two-particle wave function lives.' },
      { term: 'Joint probability density', def: '$|\\Psi(x_1, x_2)|^2$: the probability per unit area of finding particle 1 near $x_1$ and particle 2 near $x_2$ at the same time.' },
      { term: 'Marginal density', def: 'The density of one particle alone, $\\rho_1(x_1) = \\int|\\Psi|^2\\,\\dd x_2$, found by integrating over the other particle.' },
      { term: 'Product state', def: 'A two-particle wave function of the form $\\psi_a(x_1)\\psi_b(x_2)$, with each particle in its own state.' },
      { term: 'Independent particles', def: 'Particles whose joint probabilities factor into one-particle probabilities, so that learning where one is says nothing about the other.' }
    ],
    further: [
      'Lesson 5.2 asks what happens when the two particles are identical, and finds that only symmetric or antisymmetric wave functions are allowed.',
      'Lesson 8.1 returns to wave functions that are not products, under the name entanglement.'
    ]
  });

  // =====================================================================================
  // 5.2  Bosons, fermions, and exchange
  // =====================================================================================
  QM.lesson({
    id: 'q5l2',
    title: 'Bosons, fermions, and exchange',
    hook: 'Identical particles must be symmetric or antisymmetric under exchange, with measurable consequences.',
    objectives: [
      'Explain why swapping the labels of identical particles can only multiply the wave function by $+1$ or $-1$, and build symmetric and antisymmetric states from one-particle states.',
      'Derive the Pauli exclusion principle from antisymmetry, and show that identical fermions are never found at the same point.',
      'Compute the exchange shift $\\langle (x_1 - x_2)^2\\rangle_\\pm = \\langle (x_1 - x_2)^2\\rangle_d \\mp 2|\\langle x\\rangle_{ab}|^2$ step by step, and explain why no force is involved.',
      'Combine spin and space for two electrons, and state the spin–statistics connection and where it comes from.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.2', title: 'Bosons, fermions, and exchange', sub: 'Swapping identical particles, the exclusion principle, and a force that is not a force' },
        say: ['The last lesson ended with a question. For two identical particles, which one is in which state?', 'Quantum mechanics answers with a new rule, and its consequences reach from the size of atoms to the stability of stars.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Swapping the labels of identical particles', 'Two kinds of particle: bosons and fermions', 'The Pauli exclusion principle', 'The exchange force, computed step by step', 'Spin, and which particles are which'] },
        say: ['Here is the plan.', 'We swap the labels of two identical particles and ask what that may do to the wave function.', 'The answer allows exactly two kinds of particle, bosons and fermions.', 'For fermions, it forbids two particles in the same state: the Pauli exclusion principle.', 'Then we compute how far apart identical particles sit, and find an effect that looks like a force but is not one.', 'Finally, spin joins in, and we sort the particles of nature into the two kinds.'],
        hold: 1
      },
      {
        section: 'Swapping the labels',
        show: {
          type: 'eq', title: 'What a swap may do', size: 'sm',
          lines: [
            { tex: '\\Psi(x_1, x_2) \\;\\to\\; \\Psi(x_2, x_1)', note: 'trade the labels: on the square, reflect across the diagonal (Lesson 5.1)', at: 0 },
            { tex: '|\\Psi(x_2, x_1)|^2 = |\\Psi(x_1, x_2)|^2', note: 'identical particles: relabeling cannot change any probability', at: 1 },
            { tex: '\\Psi(x_2, x_1) = \\lambda\\,\\Psi(x_1, x_2)', note: 'the rule of quantum mechanics: the swapped state is the same state, up to a constant', at: 2 },
            { tex: '\\Psi(x_1, x_2) = \\lambda\\,\\Psi(x_2, x_1) = \\lambda^2\\,\\Psi(x_1, x_2) \\;\\Rightarrow\\; \\lambda^2 = 1', note: 'swap twice: back where you started', at: 3 },
            { tex: '\\lambda = +1 \\quad\\text{or}\\quad \\lambda = -1', at: 4, box: true }
          ]
        },
        say: ['Take two identical particles, two electrons say, and swap their labels by trading x one and x two. On the square, that reflects the picture across the diagonal.', 'For identical particles, the swapped picture describes exactly the same situation. So no probability can change: the squared size must be the same before and after.', 'Quantum mechanics asks for more: the swapped wave function must be the original times a constant, lambda. This is a postulate, and every experiment so far agrees with it.', 'Now swap twice. Each swap brings a factor of lambda. But swapping twice changes nothing at all, so lambda squared is one.', 'That leaves exactly two possibilities: lambda is plus one, or lambda is minus one.'],
        hold: 1.2
      },
      {
        show: {
          type: 'cards', title: 'Two kinds of particle', cols: 2,
          cards: [
            { k: 'λ = +1', head: 'Bosons', tex: '\\Psi(x_2, x_1) = +\\Psi(x_1, x_2)', texSize: 30, body: 'The wave function keeps its sign under the swap. Example: photons.', at: 0 },
            { k: 'λ = −1', head: 'Fermions', tex: '\\Psi(x_2, x_1) = -\\Psi(x_1, x_2)', texSize: 30, body: 'The wave function changes sign under the swap. Examples: electrons, protons, neutrons.', at: 1 }
          ],
          note: 'Each kind of particle always takes the same sign.', noteAt: 2
        },
        say: ['Particles whose wave function keeps its sign under the swap are called bosons, after the physicist Bose.', 'Particles whose wave function changes sign are called fermions, after Fermi.', 'A given kind of particle always takes the same sign. The end of the lesson says which particles are which.'],
        hold: 1
      },
      {
        section: 'Building the two kinds',
        show: {
          type: 'eq', title: 'Symmetric and antisymmetric combinations', size: 'sm',
          lines: [
            { tex: '\\psi_a(x_1)\\,\\psi_b(x_2)', note: 'a product says which particle is in which state; its swap is a different function', at: 0 },
            { tex: '\\psi_\\pm(x_1, x_2) = \\frac{1}{\\sqrt2}\\Big[\\psi_a(x_1)\\,\\psi_b(x_2) \\pm \\psi_b(x_1)\\,\\psi_a(x_2)\\Big]', at: 1, box: true },
            { tex: '\\psi_\\pm(x_2, x_1) = \\frac{1}{\\sqrt2}\\Big[\\psi_a(x_2)\\,\\psi_b(x_1) \\pm \\psi_b(x_2)\\,\\psi_a(x_1)\\Big] = \\pm\\,\\psi_\\pm(x_1, x_2)', note: 'swapping trades the two terms', at: 2, size: 26 },
            { tex: 'E = E_a + E_b', note: 'each term is a product state with this energy (Lesson 5.1)', at: 3 }
          ]
        },
        say: ['The product states of the last lesson fail this test. A product says which particle is in which state, and swapping its labels gives a different function.', 'The fix is to combine the product with its swap. Adding them makes a symmetric state, for bosons. Subtracting them makes an antisymmetric state, for fermions.', 'Check it. Swapping x one and x two trades the two terms. The sum comes back unchanged, and the difference comes back with a minus sign.', 'Both terms have energy E a plus E b, so both combinations are stationary states with that energy.']
      },
      {
        show: {
          type: 'eq', title: 'Why the factor is one over root two', size: 'sm',
          lines: [
            { tex: '\\iint|\\psi_\\pm|^2 = \\tfrac12\\iint\\Big[\\,|A|^2 + |B|^2 \\pm A^*B \\pm B^*A\\,\\Big]', note: '$A = \\psi_a(x_1)\\psi_b(x_2)$, $\\;B = \\psi_b(x_1)\\psi_a(x_2)$; expand the square', at: 1 },
            { tex: '\\iint |A|^2 = \\int|\\psi_a|^2\\,\\dd x_1\\int|\\psi_b|^2\\,\\dd x_2 = 1, \\qquad \\iint |B|^2 = 1', note: 'each splits into two single integrals', at: 2 },
            { tex: '\\iint A^*B = \\int \\psi_a^*\\psi_b\\,\\dd x_1 \\int\\psi_b^*\\psi_a\\,\\dd x_2 = 0', note: 'different stationary states are orthogonal (Lesson 2.5)', at: 3 },
            { tex: '\\iint|\\psi_\\pm|^2 = \\tfrac12\\,(1 + 1 \\pm 0 \\pm 0) = 1', at: 4, box: true }
          ]
        },
        say: ['Here is why the factor is one over root two.', 'Call the two products A and B. The squared size of A plus or minus B expands into four terms, like the square of a sum.', 'The squared terms are product densities. Each splits into two single integrals of normalized states, and gives one.', 'The cross terms split too, into integrals of psi a against psi b. Different stationary states are orthogonal, so each of these is zero.', 'That leaves one half times two, which is one. So both combinations are normalized.']
      },
      {
        show: {
          type: 'canvas', title: 'Three densities, one reflection',
          setup(g) { g.state.img = trioImages(1, 2, 200); },
          draw(g, s) {
            const c = g.c, U5 = X(), S = 300, Y = 215, xs = [110, 490, 870], kinds = ['dist', 'boson', 'fermion'];
            const th = PI * sweep(g, s, 1, 1.6);
            const a = g.alpha(s, 0, 0.6);
            kinds.forEach((k, i) => {
              U5.drawHeat(g.ctx, g.state.img[k], xs[i], Y, S, th, a);
              squareAxes(g, xs[i], Y, S, { alpha: a });
              g.text(U5.KIND_LABEL[k], xs[i] + S / 2, Y - 30, { font: 'heading', size: 26, color: c[U5.KIND_COLOR[k]], align: 'center', alpha: a });
            });
            const a2 = g.alpha(s, 2, 0.5), a3 = g.alpha(s, 3, 0.5);
            if (a2 > 0) g.line(xs[2], Y + S, xs[2] + S, Y, { color: c.coral, width: 3, alpha: a2 });
            if (a3 > 0) g.line(xs[1], Y + S, xs[1] + S, Y, { color: c.teal, width: 3, alpha: a3 });
            g.md('d', 'changed by the reflection', xs[0] + S / 2, Y + S + 62, { size: 22, color: c.sky, alpha: g.alpha(s, 1, 0.5) * g.smooth(0.8, 1, th / PI) });
            g.md('b', 'gathers near the diagonal', xs[1] + S / 2, Y + S + 62, { size: 22, color: c.teal, alpha: a3 });
            g.md('f', 'zero on the diagonal', xs[2] + S / 2, Y + S + 62, { size: 22, color: c.coral, alpha: a2 });
          }
        },
        say: ['Here are the three densities side by side, for the ground and first excited states of the well: distinguishable particles, bosons, and fermions.', 'Reflect all three across the diagonal. The first map changes. The boson and fermion maps come back exactly as they were.', 'Look along the diagonal of the fermion map. The density is zero there: two identical fermions are never found at the same point.', 'The bosons do the opposite. Their density gathers near the diagonal, so they are more likely to be found close together.'],
        ask: { q: 'Two identical fermions are put in the *same* one-particle state, $a = b$. What does $\\psi_-$ become?', choices: ['A normalized state with energy $2E_a$', 'The same as the boson state', 'Zero everywhere, so there is no such state', 'A state with one particle at each wall'], answer: 2, explain: 'With $a = b$ the two terms are identical and cancel: $\\psi_a(x_1)\\psi_a(x_2) - \\psi_a(x_1)\\psi_a(x_2) = 0$. The zero function cannot be normalized, so no such state exists.' }
      },
      {
        show: {
          type: 'eq', title: 'The Pauli exclusion principle', size: 'sm',
          lines: [
            { tex: '\\Psi(x, x) = -\\Psi(x, x) \\;\\Rightarrow\\; \\Psi(x, x) = 0', note: 'set $x_1 = x_2 = x$ in the antisymmetry rule', at: 1 },
            { tex: 'a = b:\\quad \\tfrac{1}{\\sqrt2}\\Big[\\psi_a(x_1)\\,\\psi_a(x_2) - \\psi_a(x_1)\\,\\psi_a(x_2)\\Big] = 0', note: 'the zero function cannot be normalized: no such state', at: 2 },
            { tex: '\\text{Two identical fermions never occupy the same one-particle state.}', at: 3, box: true }
          ]
        },
        say: ['Two consequences follow from the minus sign, and both are versions of one famous rule.', 'First, put both particles at the same point. Antisymmetry says psi equals minus psi there, so psi is zero, for every antisymmetric wave function.', 'Second, try to put both fermions in the same state, a equals b. The two terms cancel, leaving the zero function, which cannot be normalized. There is no such state.', 'This is the Pauli exclusion principle. In words: two identical fermions can never share a state. Lesson 5.4 builds the periodic table on it.'],
        hold: 1.5
      },
      {
        section: 'The exchange force',
        show: {
          type: 'eq', title: 'How far apart are they?', size: 'sm',
          lines: [
            { tex: '\\langle (x_1 - x_2)^2\\rangle = \\langle x_1^2\\rangle + \\langle x_2^2\\rangle - 2\\,\\langle x_1x_2\\rangle', note: 'expand the square; the average of a sum is the sum of the averages', at: 1 },
            { tex: '\\langle x\\rangle_a = \\int x\\,|\\psi_a|^2\\,\\dd x, \\qquad \\langle x^2\\rangle_a = \\int x^2|\\psi_a|^2\\,\\dd x', note: 'one-particle averages (Lesson 1.8)', at: 2 },
            { tex: '\\langle x\\rangle_{ab} = \\int \\psi_a^*\\,x\\,\\psi_b\\,\\dd x', note: 'a new mixed integral: $x$ between two different states', at: 3, box: true },
            { tex: '\\text{distinguishable:}\\quad \\langle x_1^2\\rangle = \\langle x^2\\rangle_a, \\quad \\langle x_2^2\\rangle = \\langle x^2\\rangle_b, \\quad \\langle x_1x_2\\rangle = \\langle x\\rangle_a\\langle x\\rangle_b', note: 'product densities split (Lesson 5.1)', at: 4, size: 25 }
          ]
        },
        say: ['Do bosons really sit closer together, and fermions farther apart? Let us measure it.', 'A good measure of the separation is the average of x one minus x two, squared. Expanding the square gives three averages.', 'We need the one-particle averages of x and of x squared in each state, from Lesson 1.8.', 'And one new integral, x sub a b: x sandwiched between two different states. It is large only where the two states overlap.', 'For distinguishable particles in a product state, every average splits, as in the last lesson. The cross term is just the product of the two averages.']
      },
      {
        show: {
          type: 'eq', title: 'The cross term for identical particles', size: 'sm',
          lines: [
            { tex: '\\langle x_1x_2\\rangle_\\pm = \\tfrac12\\iint (A \\pm B)^*\\,x_1x_2\\,(A \\pm B)\\,\\dd x_1\\,\\dd x_2', note: 'four double integrals, as before', at: 0 },
            { tex: '\\iint A^*x_1x_2\\,A = \\iint B^*x_1x_2\\,B = \\langle x\\rangle_a\\langle x\\rangle_b', note: 'the two direct terms', at: 1 },
            { tex: '\\iint A^*x_1x_2\\,B = \\int\\psi_a^*x_1\\psi_b\\,\\dd x_1 \\int\\psi_b^*x_2\\psi_a\\,\\dd x_2 = \\langle x\\rangle_{ab}\\,\\langle x\\rangle_{ab}^* = |\\langle x\\rangle_{ab}|^2', note: 'an exchange term; the other one, $B^*x_1x_2A$, is its complex conjugate', at: 2, size: 24 },
            { tex: '\\langle x_1x_2\\rangle_\\pm = \\langle x\\rangle_a\\langle x\\rangle_b \\pm |\\langle x\\rangle_{ab}|^2', at: 3, box: true }
          ]
        },
        say: ['Now identical particles. Write psi plus or minus as A plus or minus B, and expand the average of x one times x two into four double integrals.', 'The two direct terms are product states, so each gives the product of the one-particle averages, as before.', 'The two exchange terms are new. Each splits into x sub a b times its complex conjugate, which is the squared size of x sub a b.', 'Adding all four, with the one half in front, the cross term picks up one extra piece: plus for bosons, minus for fermions.']
      },
      {
        show: {
          type: 'eq', title: 'The exchange shift', size: 'sm',
          lines: [
            { tex: '\\langle x_1^2\\rangle_\\pm = \\tfrac12\\big(\\langle x^2\\rangle_a + \\langle x^2\\rangle_b\\big) \\pm \\operatorname{Re}\\Big[\\int\\psi_a^*x_1^2\\psi_b\\,\\dd x_1\\underbrace{\\int\\psi_b^*\\psi_a\\,\\dd x_2}_{0}\\Big]', note: 'the two cross terms are complex conjugates, and each contains an overlap of orthogonal states', at: 1, size: 25 },
            { tex: '\\langle x_1^2\\rangle + \\langle x_2^2\\rangle = \\langle x^2\\rangle_a + \\langle x^2\\rangle_b', note: 'the same as for distinguishable particles', at: 2 },
            { tex: '\\langle (x_1 - x_2)^2\\rangle_\\pm = \\langle (x_1 - x_2)^2\\rangle_d \\mp 2\\,|\\langle x\\rangle_{ab}|^2', at: 3, box: true }
          ]
        },
        say: ['The squared terms hold no surprise.', 'In the average of x one squared, each cross term contains the overlap of psi b with psi a in the other variable, which is zero.', 'So the sum of the two squared terms is the same as for distinguishable particles.', 'Put the pieces together. The separation of identical particles differs from the distinguishable value by twice the squared size of x sub a b: smaller for bosons, larger for fermions.', 'In words: bosons crowd together and fermions keep apart. This is called the exchange force, but nothing in the Hamiltonian pushes or pulls. It comes from symmetry alone.'],
        hold: 1.5
      },
      {
        show: { type: 'sim', title: 'The exchange force, measured', sim: 'twoParticles', config: { na: 1, nb: 2, kind: 'dist' }, cues: { 1: { kind: 'boson' }, 2: { kind: 'fermion' } } },
        say: ['Here are the numbers for the ground and first excited states of the well. The right panel shows the distribution of x one minus x two, and the bars give its root mean square.', 'For bosons the distribution crowds toward zero, and the typical separation shrinks from about a third of the box to a fifth.', 'For fermions it splits into two humps with a hole at zero, and the typical separation grows to four tenths of the box.'],
        ask: { q: 'Two identical bosons sit in two traps far apart, so $\\psi_a$ and $\\psi_b$ never overlap. How large is the exchange shift in $\\langle (x_1 - x_2)^2\\rangle$?', choices: ['Large, because the traps are far apart and $x$ is large', 'Zero, because $\\psi_a^*\\,x\\,\\psi_b = 0$ at every point', 'Negative: the bosons repel', 'It depends on the spins of the bosons'], answer: 1, explain: 'The integrand of $\\langle x\\rangle_{ab}$ vanishes wherever either state is zero, and with no overlap that is everywhere. So the exchange shift is zero. Symmetrizing is always required in principle, but it changes nothing measurable for particles that never overlap: an electron here and one on the Moon can be treated as distinguishable.' }
      },
      {
        section: 'Spin joins in',
        show: {
          type: 'cards', title: 'Electrons: space times spin', cols: 3,
          cards: [
            { k: 'Recall · Lesson 4.14', head: 'Two spins', tex: '\\ket{\\uparrow\\uparrow},\\ \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big),\\ \\ket{\\downarrow\\downarrow}', texSize: 20, body: 'The **triplet** is symmetric under the swap. The **singlet**, $\\tfrac{1}{\\sqrt2}(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow})$, is antisymmetric.', at: 1 },
            { k: 'Singlet', head: 'Space part symmetric', body: 'The spin part supplies the minus sign. The electrons behave like the bosons above and sit closer together.', at: 2 },
            { k: 'Triplet', head: 'Space part antisymmetric', body: 'The space part supplies the minus sign. The electrons keep apart, with zero density where they would meet.', at: 3 }
          ],
          note: 'Two electrons can share one orbital only in the singlet: one spin up, one spin down.', noteAt: 4
        },
        say: ['Electrons also carry spin. The full state is a space part times a spin part, and swapping both positions and spins must give a minus sign.', 'Recall from Lesson 4.14 the states of two spins. The three triplet states are symmetric under the swap, and the singlet is antisymmetric.', 'In the singlet, the spin part supplies the minus sign, so the space part must be symmetric. These electrons behave like the bosons we just saw, and sit closer together.', 'In the triplet, the space part must supply the minus sign itself, so the electrons keep apart.', 'And two electrons can share one orbital, a symmetric space part, only in the singlet: one spin up, one spin down. The next lesson uses this in helium.']
      },
      {
        show: {
          type: 'table', title: 'Which particles are which', size: 23,
          head: ['', 'Spin', 'Examples'],
          rows: [
            ['**Bosons**', 'integer: $0, 1, 2, \\dots$', 'photons, gluons, W and Z, the Higgs boson'],
            ['**Fermions**', 'half-integer: $\\tfrac12, \\tfrac32, \\dots$', 'electrons, quarks, neutrinos, protons, neutrons'],
            ['**Composites**', 'even number of fermions inside: boson; odd: fermion', 'helium-4 atom (6 fermions): boson; helium-3 atom (5): fermion']
          ],
          at: [0, 0, 1],
          note: 'The spin–statistics theorem comes from relativistic quantum field theory (Fierz 1939, Pauli 1940). Within ordinary quantum mechanics it is a rule taken from experiment.', noteAt: 3
        },
        say: ['Which particles are which? The rule is simple. Particles with integer spin are bosons, and particles with half-integer spin are fermions.', 'A composite particle follows the count of fermions inside it, because swapping two composites swaps all their pieces, and each fermion inside contributes a minus sign.', 'So a helium four atom, with six fermions, is a boson, and a helium three atom, with five, is a fermion.', 'Why does spin decide? The proof needs relativity: it is a theorem of relativistic quantum field theory, from Fierz and Pauli around nineteen forty.', 'Ordinary quantum mechanics cannot derive it, so we take it as a rule. Every experiment so far agrees.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'For identical particles, swapping the labels can only multiply $\\Psi$ by $+1$ (bosons) or $-1$ (fermions).',
            'Symmetric and antisymmetric states: $\\tfrac{1}{\\sqrt2}\\big[\\psi_a(x_1)\\psi_b(x_2) \\pm \\psi_b(x_1)\\psi_a(x_2)\\big]$.',
            'Antisymmetry is the Pauli exclusion principle: no two identical fermions in one state, and never at one point.',
            'Exchange shifts $\\langle (x_1 - x_2)^2\\rangle$ by $\\mp 2|\\langle x\\rangle_{ab}|^2$ with no force. Integer spin means boson, half-integer spin means fermion.'
          ]
        },
        say: ['To recap.', 'For identical particles, swapping the labels can only multiply the wave function by plus one, for bosons, or minus one, for fermions.', 'We build such states by adding or subtracting a product and its swap, with a factor of one over root two.', 'The minus sign forbids two identical fermions in the same state, or at the same point. That is the exclusion principle.', 'And symmetry alone moves particles: bosons crowd together and fermions keep apart. Next, two electrons in a real atom: helium.']
      }
    ],
    explore: [
      {
        sim: 'twoParticles', title: 'Bosons and fermions in a box',
        config: { na: 1, nb: 2, kind: 'dist' },
        intro: 'Two noninteracting particles in an infinite well of width $a$, in one-particle states $n_a$ and $n_b$. The map is $|\\Psi(x_1, x_2)|^2$ for the choice of particles; the right panel shows the distribution of the separation $x_1 - x_2$ and its rms value for all three cases at once. Lengths are in units of $a$.',
        tasks: [
          'With **Distinguishable** and states 1 and 2, press **Swap the labels**. Before you switch to **Bosons** and swap again, predict whether the boson map will change. Check, then do the same for **Fermions**.',
          'Compare the three rms values for states 1 and 2. Now predict them for states 1 and 3: the product $\\psi_1\\psi_3$ is symmetric about the center of the well, so what is $\\langle x\\rangle_{13}$? Check with the readouts.',
          'Set both states to 2 and choose **Fermions**. What happens, and why? Then choose **Bosons**: how does the map compare with the distinguishable one?',
          'Watch the one-particle densities along the edges while you switch between **Bosons** and **Fermions**. Do they change? What does that say about where the difference between bosons and fermions lives?',
          'Read P(both in left half) for bosons and fermions in states 1 and 2, and compare with the second worked example.'
        ]
      }
    ],
    examples: [
      {
        title: 'One fermion per well',
        prompt: 'Two identical fermionic atoms in the same spin state are held in a double-well trap: two identical wells whose centers are $2d = 1.20\\ \\mu$m apart. In either well alone, an atom’s ground state $\\phi$ is a hump of rms width $\\sigma = 0.15\\ \\mu$m, and the humps of the two wells do not overlap. The two lowest states of the double well are the even and odd combinations of Lesson 3.10, $\\psi_\\pm = \\tfrac{1}{\\sqrt2}(\\phi_L \\pm \\phi_R)$, and the atoms occupy these two states in the antisymmetric spatial combination. Ignoring their interaction, find their rms separation, and compare it with distinguishable atoms and with bosons in the same two states.',
        steps: [
          '**Where each state lives.** Measure $x$ from the midpoint, so the wells are centered at $x = \\mp d$. Each of $\\psi_+$ and $\\psi_-$ puts half its probability in each well, so by symmetry $\\langle x\\rangle_+ = \\langle x\\rangle_- = 0$.',
          '**Mean squares.** A hump of rms width $\\sigma$ centered at $\\pm d$ has $\\langle x^2\\rangle = d^2 + \\sigma^2$, the variance plus the square of the mean (Lesson M2.2). Each $\\psi_\\pm$ is half in each well, so $\\langle x^2\\rangle_+ = \\langle x^2\\rangle_- = d^2 + \\sigma^2$.',
          '**The mixed integral.** Since $(\\phi_L + \\phi_R)(\\phi_L - \\phi_R) = \\phi_L^2 - \\phi_R^2$, $\\;\\langle x\\rangle_{+-} = \\tfrac12\\Big[\\int x\\,\\phi_L^2\\,\\dd x - \\int x\\,\\phi_R^2\\,\\dd x\\Big] = \\tfrac12(-d - d) = -d$.',
          '**Distinguishable atoms.** $\\langle (x_1 - x_2)^2\\rangle_d = \\langle x^2\\rangle_+ + \\langle x^2\\rangle_- - 2\\langle x\\rangle_+\\langle x\\rangle_- = 2(d^2 + \\sigma^2)$. With $d = 0.60\\ \\mu$m and $\\sigma = 0.15\\ \\mu$m this is $0.765\\ \\mu\\text{m}^2$: an rms separation of $0.87\\ \\mu$m.',
          '**Fermions.** Add $2|\\langle x\\rangle_{+-}|^2 = 2d^2$: $\\;\\langle (x_1 - x_2)^2\\rangle_- = 4d^2 + 2\\sigma^2 = 1.485\\ \\mu\\text{m}^2$, an rms separation of $1.22\\ \\mu$m, almost exactly the distance $2d$ between the wells.',
          '**Bosons.** Subtract $2d^2$ instead: $\\langle (x_1 - x_2)^2\\rangle_+ = 2\\sigma^2 = 0.045\\ \\mu\\text{m}^2$, an rms separation of only $0.21\\ \\mu$m, the size of a single well.',
          '**Why so extreme.** Substitute $\\psi_\\pm = (\\phi_L \\pm \\phi_R)/\\sqrt2$ and expand: $\\psi_+(x_1)\\psi_-(x_2) - \\psi_-(x_1)\\psi_+(x_2) = \\phi_R(x_1)\\phi_L(x_2) - \\phi_L(x_1)\\phi_R(x_2)$, exactly one atom in each well. With the plus sign the same expansion gives $\\phi_L(x_1)\\phi_L(x_2) - \\phi_R(x_1)\\phi_R(x_2)$: both atoms in one well, left or right. No force acts in either case.'
        ],
        takeaway: 'The exchange term is large when the two one-particle states overlap strongly. Here they overlap completely, since each spreads over both wells, so antisymmetry puts one fermion in each well while bosons in the same two states share a well.'
      },
      {
        title: 'Both particles in the left half',
        prompt: 'Two noninteracting particles in an infinite well of width $a$ occupy $\\psi_1$ and $\\psi_2$. Find the probability that both are found in the left half, $0 < x < a/2$, if they are (a) distinguishable, (b) identical bosons, (c) identical fermions.',
        steps: [
          '**Distinguishable.** The density is a product, so $P_d = \\big(\\int_0^{a/2}|\\psi_1|^2\\big)\\big(\\int_0^{a/2}|\\psi_2|^2\\big) = \\tfrac12 \\cdot \\tfrac12 = \\tfrac14$, since each well density is symmetric about the center.',
          '**Identical: expand.** $|\\psi_\\pm|^2 = \\tfrac12\\big[\\psi_1(x_1)^2\\psi_2(x_2)^2 + \\psi_2(x_1)^2\\psi_1(x_2)^2 \\pm 2\\,\\psi_1(x_1)\\psi_2(x_1)\\,\\psi_1(x_2)\\psi_2(x_2)\\big]$ for these real states.',
          '**Integrate over the quarter.** The first two terms give $\\tfrac12\\big(\\tfrac14 + \\tfrac14\\big) = \\tfrac14$. The cross term splits into $\\big(\\int_0^{a/2}\\psi_1\\psi_2\\,\\dd x\\big)^2 = I^2$, times $\\tfrac12 \\cdot 2 = 1$. So $P_\\pm = \\tfrac14 \\pm I^2$.',
          '**The overlap over half the well.** With $\\sin A\\sin B = \\tfrac12[\\cos(A - B) - \\cos(A + B)]$, $\\psi_1\\psi_2 = \\tfrac1a\\big[\\cos\\tfrac{\\pi x}{a} - \\cos\\tfrac{3\\pi x}{a}\\big]$, so $I = \\tfrac1\\pi\\sin\\tfrac\\pi2 - \\tfrac{1}{3\\pi}\\sin\\tfrac{3\\pi}{2} = \\tfrac1\\pi + \\tfrac{1}{3\\pi} = \\tfrac{4}{3\\pi}$.',
          '**Numbers.** $I^2 = \\tfrac{16}{9\\pi^2} = 0.180$. Bosons: $P_+ = 0.25 + 0.18 = 0.43$. Fermions: $P_- = 0.25 - 0.18 = 0.07$.',
          '**Read it off the picture.** Both in the left half is the lower left quarter of the square. The boson map has a bright lobe there; the fermion map is nearly dark, because its density vanishes along the diagonal that runs through that quarter.'
        ],
        takeaway: 'Any joint probability for identical particles is the distinguishable answer plus or minus an exchange term, here the square of an overlap integral taken over the region.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Antisymmetric', prompt: 'Two identical fermions in the same spin state are confined to a box, so their spatial wave function must be antisymmetric. Which of these functions of $x_1$ and $x_2$ have the required exchange symmetry? Select all that apply.', choices: ['$(x_1 - x_2)\\,e^{-(x_1^2 + x_2^2)}$', '$x_1x_2\\,e^{-(x_1^2 + x_2^2)}$', '$x_1^2 - x_2^2$', '$\\sin(x_1 - x_2)$', '$\\cos(x_1 - x_2)$', '$e^{-x_1}\\,e^{-2x_2}$'], answer: [0, 2, 3], hints: ['Swap $x_1$ and $x_2$ in each function and compare with the original. An allowed function must come back with a minus sign.'], solution: 'Swapping turns $x_1 - x_2$ into $-(x_1 - x_2)$ and leaves $x_1^2 + x_2^2$ alone, so the first function flips sign: allowed. $x_1x_2$ is unchanged: symmetric, a boson function. $x_1^2 - x_2^2$ flips sign: allowed. $\\sin(x_2 - x_1) = -\\sin(x_1 - x_2)$: allowed. $\\cos$ is even, so $\\cos(x_1 - x_2)$ is symmetric. $e^{-x_1}e^{-2x_2}$ becomes $e^{-x_2}e^{-2x_1}$, a different function that is neither symmetric nor antisymmetric, so it is not allowed for identical particles at all.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Exclusion', prompt: 'Three identical fermions in the same spin state are placed in a two-dimensional isotropic harmonic trap, whose states $(n_x, n_y)$ have energies $(n_x + n_y + 1)\\hbar\\omega$. They do not interact. What is the lowest possible total energy, in units of $\\hbar\\omega$?', answer: 5, tolAbs: 1e-6, units: '$\\hbar\\omega$', hints: ['No two of them can share a state $(n_x, n_y)$. List the states in order of energy.'], solution: 'The lowest states are $(0, 0)$ with $1\\,\\hbar\\omega$, then $(1, 0)$ and $(0, 1)$, both with $2\\,\\hbar\\omega$. One fermion in each gives $1 + 2 + 2 = 5\\,\\hbar\\omega$. Three bosons could all sit in $(0, 0)$, with $3\\,\\hbar\\omega$.' },
      { id: 'p3', level: 1, type: 'multi', tag: 'Which kind', prompt: 'Treating each atom as a single composite particle, which of these are bosons? Select all that apply.', choices: ['A hydrogen-1 atom (one proton, one electron)', 'A deuterium atom (one proton, one neutron, one electron)', 'A helium-3 atom', 'A lithium-7 atom (3 protons, 4 neutrons, 3 electrons)', 'A lithium-6 atom (3 protons, 3 neutrons, 3 electrons)', 'A photon'], answer: [0, 3, 5], hints: ['Count the fermions (protons, neutrons, electrons) inside each composite. An even count makes a boson.'], solution: 'Hydrogen-1 has 2 fermions: boson. Deuterium has 3: fermion. Helium-3 has 2 protons, 1 neutron, and 2 electrons, 5 in all: fermion. Lithium-7 has 10: boson. Lithium-6 has 9: fermion. The photon has spin 1: boson. Both lithium isotopes are used in cold-atom laboratories, one to make a condensate of bosons and the other to make a sea of fermions.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Symmetry by shape', prompt: 'A two-particle wave function has the form $\\Psi = f(x_1 - x_2)\\,g(x_1 + x_2)$, where $f$ is an odd function and $g$ is an even function. For which particles is it allowed as a spatial wave function?', choices: ['Bosons, or electrons in the spin singlet', 'Fermions in the same spin state, or electrons in the spin triplet', 'Distinguishable particles only', 'Any particles, because $g$ is even'], answer: 1, why: ['A symmetric spatial function would be needed for that.', 'Correct: the swap flips the sign of $x_1 - x_2$, and $f$ is odd, so $\\Psi$ changes sign.', 'Identical fermions can have this wave function.', 'The evenness of $g$ does not matter: $x_1 + x_2$ does not change under the swap at all.'], hints: ['Under the swap, what happens to $x_1 - x_2$ and to $x_1 + x_2$?'], solution: 'Swapping turns $x_1 - x_2$ into $-(x_1 - x_2)$ and leaves $x_1 + x_2$ unchanged. Since $f$ is odd, $f(-(x_1 - x_2)) = -f(x_1 - x_2)$, so $\\Psi$ changes sign: an antisymmetric spatial function, allowed for identical fermions with a symmetric spin part, such as two electrons in a triplet.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Same side', prompt: 'Two spin-polarized fermionic atoms occupy $\\psi_0$ and $\\psi_1$ of a one-dimensional harmonic trap, in the antisymmetric spatial state. What is the probability that a measurement of both positions finds them on the same side of the trap center?', answer: 0.18169, tol: 0.01, hints: ['First find $P(\\text{both right}) = \\tfrac14 - I^2$, with $I = \\int_0^\\infty\\psi_0\\psi_1\\,\\dd x$, as in the second worked example. Each $|\\psi_n|^2$ is symmetric, so each particle alone is on the right half the time.', 'In units where $\\ell = 1$, $\\psi_0 = \\pi^{-1/4}e^{-x^2/2}$ and $\\psi_1 = \\sqrt2\\,\\pi^{-1/4}x\\,e^{-x^2/2}$. Use $\\int_0^\\infty x\\,e^{-x^2}\\dd x = \\tfrac12$.'], solution: '$I = \\sqrt2\\,\\pi^{-1/2}\\int_0^\\infty x\\,e^{-x^2}\\dd x = \\dfrac{1}{\\sqrt{2\\pi}}$, so $I^2 = \\dfrac{1}{2\\pi} = 0.159$ and $P(\\text{both right}) = 0.25 - 0.159 = 0.091$. On the left, $\\int_{-\\infty}^0\\psi_0\\psi_1 = -I$, whose square is the same, so $P(\\text{both left}) = 0.091$ too. Together, $P(\\text{same side}) = \\tfrac12 - \\tfrac1\\pi = 0.182$. Bosons in the same two levels would give $\\tfrac12 + \\tfrac1\\pi = 0.818$, and distinguishable atoms exactly $\\tfrac12$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Exchange shift', prompt: 'Two particles occupy the one-particle states $\\psi_a$ and $\\psi_b$ of a trap. If they were distinguishable, their rms separation $\\sqrt{\\langle (x_1 - x_2)^2\\rangle}$ would be $100$ nm. As identical fermions in the same spin state, in the same two states, it is $120$ nm. What rms separation would identical bosons in the same two states have, in nm?', answer: 74.833, tol: 0.01, units: 'nm', hints: ['The exchange term shifts the mean square $\\langle (x_1 - x_2)^2\\rangle$, not the rms value: $\\langle (x_1 - x_2)^2\\rangle_\\pm = \\langle (x_1 - x_2)^2\\rangle_d \\mp 2|\\langle x\\rangle_{ab}|^2$.', 'From the fermions, $120^2 = 100^2 + 2|\\langle x\\rangle_{ab}|^2$.'], solution: 'The fermion value gives $2|\\langle x\\rangle_{ab}|^2 = 120^2 - 100^2 = 4400\\ \\text{nm}^2$. Bosons have the same shift with the opposite sign: $\\langle (x_1 - x_2)^2\\rangle_+ = 10000 - 4400 = 5600\\ \\text{nm}^2$, an rms separation of $\\sqrt{5600} = 74.8$ nm. The tempting answer, $100 - 20 = 80$ nm, assumes the rms values shift equally; it is the mean squares that do. Along the way, $|\\langle x\\rangle_{ab}| = \\sqrt{2200}\\ \\text{nm} = 46.9$ nm.' },
      { id: 'p7', level: 2, type: 'choice', tag: 'Spin and space', prompt: 'Two electrons are in a spin triplet state. Which statement about their spatial wave function $\\psi(\\vb r_1, \\vb r_2)$ is correct?', choices: ['It is symmetric, so the electrons tend to bunch together', 'It is antisymmetric, so the density for finding both at the same point is zero', 'It can be either, because spin and space are independent', 'It must be a product of two identical orbitals'], answer: 1, why: ['A symmetric space part goes with the antisymmetric singlet.', 'Correct: a symmetric spin part needs an antisymmetric space part, which vanishes whenever $\\vb r_1 = \\vb r_2$.', 'The two parts are separate factors, but their product must be antisymmetric, which ties the symmetry of one to the other.', 'Two identical orbitals make a symmetric space part, which requires the singlet.'], hints: ['The whole state, space times spin, must change sign under the swap. What does the triplet spin part do?'], solution: 'The full two-electron state must be antisymmetric. Every triplet spin state is symmetric, so the space part must be antisymmetric: $\\psi(\\vb r_2, \\vb r_1) = -\\psi(\\vb r_1, \\vb r_2)$. Setting $\\vb r_1 = \\vb r_2$ gives $\\psi = -\\psi$, so $\\psi = 0$ there. Triplet electrons avoid each other, which lowers their repulsion; the next lesson shows this in helium.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'An exchange hole', prompt: 'Two identical spinless fermions live on a ring of circumference $L$, in the momentum states $u_0 = 1/\\sqrt L$ and $u_1 = e^{2\\pi ix/L}/\\sqrt L$, in the antisymmetric combination. Find the probability that a measurement finds them within a distance $d \\le L/2$ of each other, measured along the ring. Enter it in terms of `d` and `L`.', answer: '2*d/L - sin(2*pi*d/L)/pi', vars: { d: [0.1, 1], L: [2, 4] }, placeholder: '2*d/L - ...', hints: ['Show that $|\\psi_-(x_1, x_2)|^2 = \\dfrac{1}{L^2}\\Big[1 - \\cos\\dfrac{2\\pi(x_1 - x_2)}{L}\\Big]$. It depends only on the separation $s = x_1 - x_2$.', 'Integrate $x_1$ once around the ring, which gives a factor $L$, and the separation $s$ from $-d$ to $d$.'], solution: 'With $K = 2\\pi/L$, $\\psi_- = \\tfrac{1}{\\sqrt2}\\big[u_0(x_1)u_1(x_2) - u_1(x_1)u_0(x_2)\\big] = \\dfrac{1}{\\sqrt2\\,L}\\big(e^{iKx_2} - e^{iKx_1}\\big)$. Then $|\\psi_-|^2 = \\dfrac{1}{2L^2}\\big(2 - e^{iK(x_2 - x_1)} - e^{-iK(x_2 - x_1)}\\big) = \\dfrac{1}{L^2}\\big[1 - \\cos K(x_1 - x_2)\\big]$. Integrating $x_1$ around the ring gives a factor $L$, so $P = \\dfrac1L\\displaystyle\\int_{-d}^{d}(1 - \\cos Ks)\\,\\dd s = \\dfrac{2d}{L} - \\dfrac{2}{KL}\\sin Kd = \\dfrac{2d}{L} - \\dfrac1\\pi\\sin\\dfrac{2\\pi d}{L}$. Distinguishable particles would give $2d/L$. For small $d$ the fermion result grows only like $\\tfrac{4\\pi^2}{3}(d/L)^3$: antisymmetry digs a hole around each particle where the other is rarely found, with no force involved.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Near the diagonal', prompt: 'Let $\\Psi(x_1, x_2)$ be any smooth antisymmetric two-particle wave function. Use the coordinates $c = \\tfrac12(x_1 + x_2)$ and $s = x_1 - x_2$ to show that, near the diagonal, $\\Psi \\approx s\\,h(c)$ for some function $h$, so that the density grows like $s^2$ as the particles approach each other.', hints: ['Write $\\Psi$ as a function $F(c, s)$. What does the swap do to $c$ and to $s$?', 'Antisymmetry says $F(c, -s) = -F(c, s)$: $F$ is odd in $s$. Expand it in a Taylor series in $s$ at fixed $c$.'], solution: 'Define $F(c, s) = \\Psi(c + s/2,\\ c - s/2)$, which is just $\\Psi$ in the new coordinates. The swap $x_1 \\leftrightarrow x_2$ leaves $c$ unchanged and turns $s$ into $-s$, so antisymmetry reads $F(c, -s) = -F(c, s)$: at each fixed $c$, $F$ is an odd function of $s$. Expand in a Taylor series in $s$: $F(c, s) = F(c, 0) + s\\,\\partial_sF(c, 0) + \\tfrac12s^2\\partial_s^2F(c, 0) + \\dots$ An odd function has only odd powers, so $F(c, 0) = 0$ and $\\partial_s^2F(c, 0) = 0$, leaving $F \\approx s\\,h(c)$ with $h(c) = \\partial_sF(c, 0)$, plus terms of order $s^3$. The density is then $|\\Psi|^2 \\approx s^2|h(c)|^2$: it vanishes on the diagonal and rises only quadratically. Two identical fermions are not merely forbidden from the same point; they are unlikely to be found close together.' }
    ],
    keyIdeas: [
      'For identical particles the swap $x_1 \\leftrightarrow x_2$ can only multiply $\\Psi$ by $+1$ (bosons) or $-1$ (fermions).',
      'From two orthonormal one-particle states, $\\psi_\\pm = \\tfrac{1}{\\sqrt2}[\\psi_a(x_1)\\psi_b(x_2) \\pm \\psi_b(x_1)\\psi_a(x_2)]$ is normalized and symmetric or antisymmetric.',
      'Antisymmetry is the Pauli exclusion principle: two identical fermions never share a state, and their wave function vanishes wherever $x_1 = x_2$.',
      'Exchange symmetry alone shifts $\\langle (x_1 - x_2)^2\\rangle$ by $\\mp 2|\\langle x\\rangle_{ab}|^2$, with no force in the Hamiltonian. The effect needs overlap.',
      'For electrons, space times spin must be antisymmetric: the singlet has a symmetric space part and the triplet an antisymmetric one. Integer spin means boson and half-integer spin means fermion, a theorem of relativistic quantum field theory.'
    ],
    equations: [
      { label: 'Exchange symmetry', tex: '\\Psi(x_2, x_1) = \\pm\\,\\Psi(x_1, x_2)' },
      { label: 'Symmetric and antisymmetric states', tex: '\\psi_\\pm = \\tfrac{1}{\\sqrt2}\\big[\\psi_a(x_1)\\psi_b(x_2) \\pm \\psi_b(x_1)\\psi_a(x_2)\\big]' },
      { label: 'Mixed integral', tex: '\\langle x\\rangle_{ab} = \\int \\psi_a^*\\,x\\,\\psi_b\\,\\dd x' },
      { label: 'Exchange shift', tex: '\\langle (x_1 - x_2)^2\\rangle_\\pm = \\langle (x_1 - x_2)^2\\rangle_d \\mp 2|\\langle x\\rangle_{ab}|^2' }
    ],
    terms: [
      { term: 'Identical particles', def: 'Particles with exactly the same intrinsic properties, so that no measurement can tell which is which.' },
      { term: 'Boson', def: 'A particle whose many-particle wave function is symmetric under a swap. All bosons have integer spin.' },
      { term: 'Fermion', def: 'A particle whose many-particle wave function is antisymmetric under a swap. All fermions have half-integer spin.' },
      { term: 'Pauli exclusion principle', def: 'No two identical fermions can occupy the same one-particle state, because the antisymmetric combination of a state with itself is zero.' },
      { term: 'Exchange force', def: 'The apparent attraction of identical bosons and repulsion of identical fermions that comes from exchange symmetry alone, with no interaction in the Hamiltonian.' },
      { term: 'Spin–statistics theorem', def: 'The result of relativistic quantum field theory that integer-spin particles are bosons and half-integer-spin particles are fermions.' }
    ],
    further: [
      'Lesson 5.3 uses the singlet and the triplet to explain the two families of helium levels.',
      'In two dimensions the swap argument has a loophole: quasiparticles called anyons can pick up phases other than $\\pm 1$. They appear in the fractional quantum Hall effect.'
    ]
  });

  // =====================================================================================
  // 5.3  Helium and the exclusion principle
  // =====================================================================================
  // An outgoing photon: a short wave packet leaving (x0, y) in direction dir (±1), repeating every `period` seconds.
  function photon(g, s, x0, y, dir, col, alpha, period) {
    const Pd = period || 2.2, u = ((s.T % Pd) + Pd) % Pd / Pd, ctx = g.ctx, len = 120, travel = 150;
    const xc = x0 + dir * (30 + travel * u);
    ctx.save(); ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * Math.sin(PI * u); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const t = -0.5 + i / 60, x = xc + t * len, env = Math.exp(-t * t * 14), yy = y + 12 * env * Math.sin(2 * PI * 4 * t); if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); }
    ctx.stroke(); ctx.restore();
  }

  QM.lesson({
    id: 'q5l3',
    title: 'Helium and the exclusion principle',
    hook: 'Two electrons, one nucleus, and an energy that independent electrons get badly wrong.',
    objectives: [
      'Write the helium Hamiltonian and say what each term describes, including the repulsion between the electrons.',
      'Estimate helium’s ground-state energy with independent electrons, $-108.8$ eV, correct it with the average repulsion, and compare both with the measured $-79.0$ eV.',
      'Explain screening, and why the ground state $1s^2$ must be a spin singlet.',
      'Use $\\langle V_{ee}\\rangle = J \\pm K$ to explain why ortho-helium (the triplet) lies below para-helium (the singlet), and read $J$ and $K$ off measured levels.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.3', title: 'Helium and the exclusion principle', sub: 'Two electrons, their repulsion, and two families of levels' },
        say: ['Hydrogen has one electron, and Unit 4 solved it exactly. Helium has two, and they repel each other.', 'That one extra term means there is no exact formula for helium. This lesson estimates its energy, and then uses the exclusion principle to explain its spectrum.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The helium Hamiltonian', 'Ignore the repulsion: an estimate, and the measured energy', 'The average repulsion, and screening', 'Excited helium: two families of levels', 'Why the triplet lies lower'] },
        say: ['Here is the plan.', 'First, the Hamiltonian, one term at a time.', 'Then a first estimate that ignores the repulsion, checked against experiment. It is far off.', 'We repair it with the average repulsion, and with a picture called screening.', 'Then we excite helium, and find that its levels split into two families.', 'And the exclusion principle explains which family lies lower.'],
        hold: 1
      },
      {
        section: 'The helium atom',
        show: {
          type: 'canvas', title: 'Two electrons and a nucleus',
          draw(g, s) {
            const c = g.c, cx = 400, cy = 410;
            const e1 = [cx + 200 * Math.cos(0.7 * s.T), cy - 120 * Math.sin(0.7 * s.T)];
            const e2 = [cx + 250 * Math.cos(-0.45 * s.T + 2.2), cy + 150 * Math.sin(-0.45 * s.T + 2.2)];
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            g.ctx.save(); g.ctx.globalAlpha = 0.25 * a0; g.ctx.strokeStyle = c.fg3; g.ctx.lineWidth = 1;
            g.ctx.beginPath(); g.ctx.ellipse(cx, cy, 200, 120, 0, 0, 2 * PI); g.ctx.stroke();
            g.ctx.beginPath(); g.ctx.ellipse(cx, cy, 250, 150, 0, 0, 2 * PI); g.ctx.stroke(); g.ctx.restore();
            if (a1 > 0) {
              g.arrow(cx, cy, e1[0], e1[1], { color: c.purple, width: 2.5, head: 13, alpha: a1 });
              g.arrow(cx, cy, e2[0], e2[1], { color: c.teal, width: 2.5, head: 13, alpha: a1 });
              g.tex('r1', '\\vb r_1', (cx + e1[0]) / 2 + 14, (cy + e1[1]) / 2 - 18, { size: 26, color: c.purple, alpha: a1 });
              g.tex('r2', '\\vb r_2', (cx + e2[0]) / 2 - 16, (cy + e2[1]) / 2 + 20, { size: 26, color: c.teal, alpha: a1 });
            }
            if (a2 > 0) {
              g.line(e1[0], e1[1], e2[0], e2[1], { color: c.coral, width: 2.5, alpha: a2 });
              // label off the line, on the side away from the nucleus
              const mx = (e1[0] + e2[0]) / 2, my = (e1[1] + e2[1]) / 2, dx = e2[0] - e1[0], dy = e2[1] - e1[1], L = Math.hypot(dx, dy) || 1;
              let nx = -dy / L, ny = dx / L;
              if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
              const off = 34 + Math.max(0, 70 - Math.hypot(mx - cx, my - cy));
              g.tex('r12', '|\\vb r_1 - \\vb r_2|', mx + nx * off, my + ny * off, { size: 24, color: c.coral, alpha: a2 });
            }
            g.dot(cx, cy, { r: 17, color: c.gold, alpha: a0 });
            g.dot(e1[0], e1[1], { r: 10, color: c.purple, alpha: a0 });
            g.dot(e2[0], e2[1], { r: 10, color: c.teal, alpha: a0 });
            g.text('electron 1', 880, 250, { font: 'heading', size: 24, color: c.purple, alpha: a0 });
            g.text('electron 2', 880, 290, { font: 'heading', size: 24, color: c.teal, alpha: a0 });
            g.text('nucleus, charge +2e', 880, 330, { font: 'heading', size: 24, color: c.gold, alpha: a0 });
            g.text('held fixed: 7300 times heavier', 880, 360, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            g.md('att', 'pulled in by the nucleus', 880, 440, { size: 24, color: c.fg2, anchor: 'w', alpha: a1 });
            g.md('rep', 'pushed apart by each other', 880, 490, { size: 24, color: c.coral, anchor: 'w', alpha: a2 });
          }
        },
        say: ['Helium has a nucleus of charge plus two e, and two electrons. The nucleus is more than seven thousand times heavier than an electron, so we hold it fixed at the origin.', 'Each electron is pulled toward the nucleus. Electron one sits at position r one, and electron two at r two.', 'And the two electrons push each other apart, with a strength set by the distance between them, the length of r one minus r two.']
      },
      {
        show: {
          type: 'eq', title: 'The helium Hamiltonian', size: 'sm',
          lines: [
            { tex: '\\Ham = h_1 + h_2 + V_{ee}', at: 0, size: 38 },
            { tex: 'h_i = -\\frac{\\hbar^2}{2m}\\nabla_i^2 - \\frac{2e^2}{4\\pi\\epsilon_0\\,r_i}', note: 'electron $i$ alone with the nucleus: a hydrogen-like Hamiltonian with $Z = 2$', at: 1 },
            { tex: 'V_{ee} = \\frac{e^2}{4\\pi\\epsilon_0\\,|\\vb r_1 - \\vb r_2|}', note: 'the repulsion: positive, and largest when the electrons are close', at: 2 },
            { tex: '|\\psi(\\vb r_1, \\vb r_2)|^2\\,\\dd^3r_1\\,\\dd^3r_2', note: 'one wave function for both electrons, a joint probability as in Lesson 5.1', at: 3 }
          ]
        },
        say: ['The Hamiltonian has three parts. Two of them are old friends, and one is new.', 'Each electron alone with the nucleus has a hydrogen-like Hamiltonian: kinetic energy, with the Laplacian of Lesson M6.1, plus the attraction of a charge two e.', 'The new part is the repulsion between the electrons. It is positive, and it grows when they come close.', 'The wave function depends on both positions, six coordinates in all. Its squared size times two small volumes is a joint probability, just as in Lesson 5.1.']
      },
      {
        show: {
          type: 'eq', title: 'Recall: hydrogen-like energies',
          lines: [
            { tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}', note: 'hydrogen (Lesson 4.7)', at: 1 },
            { tex: 'e^2 \\to Ze^2: \\qquad E_n = -\\frac{Z^2\\,(13.6\\ \\text{eV})}{n^2}', note: 'the energy goes as the square of the product of the charges', at: 2 },
            { tex: 'Z = 2: \\qquad E_1 = -54.4\\ \\text{eV}, \\qquad E_2 = -13.6\\ \\text{eV}', at: 3, box: true }
          ]
        },
        say: ['We need the energies of one electron and a nucleus of charge Z e.', 'Recall from Lesson 4.7 that hydrogen’s energies are minus thirteen point six electron volts over n squared.', 'That formula contains the square of the product of the two charges, so a nucleus of charge Z e multiplies every energy by Z squared.', 'For helium, Z is two. The lowest level sits at minus fifty-four point four electron volts, and the n equals two level at minus thirteen point six.']
      },
      {
        section: 'A first estimate',
        show: {
          type: 'eq', title: 'First estimate: ignore the repulsion', size: 'sm',
          lines: [
            { tex: 'V_{ee} \\to 0: \\qquad \\Ham = h_1 + h_2', note: 'two independent electrons', at: 1 },
            { tex: '\\psi = \\psi_{100}(\\vb r_1)\\,\\psi_{100}(\\vb r_2), \\qquad E = E_1 + E_1', note: 'a product state, so the energies add (Lesson 5.1)', at: 2 },
            { tex: 'E = 2\\,(-54.4\\ \\text{eV}) = -108.8\\ \\text{eV}', at: 3, box: true },
            { tex: '\\psi_{100}(\\vb r_1)\\,\\psi_{100}(\\vb r_2)\\ \\text{symmetric} \\quad\\Rightarrow\\quad \\text{spin singlet}', note: 'one orbital, two electrons: opposite spins (Lesson 5.2)', at: 4 }
          ]
        },
        say: ['For a first estimate, drop the repulsion.', 'Then the Hamiltonian is a sum of two hydrogen-like pieces, one per electron, and the equation separates.', 'Put both electrons in the lowest orbital, psi one zero zero. The product is a stationary state, and the energies add.', 'The estimate is twice minus fifty-four point four: minus one hundred eight point eight electron volts.', 'The space part is symmetric, because both electrons share one orbital. So by the last lesson, the spins must form the singlet: one up, one down.']
      },
      {
        show: {
          type: 'canvas', title: 'How far off is the estimate?',
          draw(g, s) {
            const c = g.c, F = g.frame(330, 150, 620, 470, [0, 3], [-115, 6]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            g.grid(F, { yticks: [0, -20, -40, -60, -80, -100], xticks: false, font: 18, fmtY: v => (v < 0 ? '−' : '') + Math.abs(v) });
            g.text('energy (eV)', F.x - 70, F.y - 22, { font: 'mono', size: 16, color: c.fg3 });
            // reference levels
            g.hline(F, -54.4, { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            g.text('He⁺ and one free electron', F.x + F.w + 12, F.Y(-54.4), { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            g.text('−54.4', F.x + F.w + 12, F.Y(-54.4) + 20, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            g.text('both electrons free', F.x + F.w + 12, F.Y(0) + 2, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            // measured
            const xm = 2.0;
            g.line(F.X(xm - 0.35), F.Y(-79.0), F.X(xm + 0.35), F.Y(-79.0), { color: c.fg, width: 5, alpha: a0 });
            g.text('measured: −79.0 eV', F.X(xm), F.Y(-79.0) + 30, { font: 'mono', size: 19, color: c.fg, align: 'center', alpha: a0 });
            const up1 = g.U.easeInOut((s.T - 0.6) / 1.0), up2 = g.U.easeInOut((s.T - 1.8) / 1.0);
            if (up1 > 0) {
              g.arrow(F.X(xm + 0.15), F.Y(-79.0) - 4, F.X(xm + 0.15), F.Y(g.lerp(-79.0, -54.4, up1)) + 2, { color: c.teal, width: 3, head: 12, alpha: a0 });
              g.text('+24.6', F.X(xm + 0.15) + 12, F.Y(-67), { font: 'mono', size: 17, color: c.teal, alpha: a0 * up1 });
            }
            if (up2 > 0) {
              g.arrow(F.X(xm + 0.15), F.Y(-54.4) - 4, F.X(xm + 0.15), F.Y(g.lerp(-54.4, 0, up2)) + 2, { color: c.teal, width: 3, head: 12, alpha: a0 });
              g.text('+54.4', F.X(xm + 0.15) + 12, F.Y(-27), { font: 'mono', size: 17, color: c.teal, alpha: a0 * up2 });
            }
            // estimate
            const xe = 0.9;
            if (a1 > 0) {
              const E = g.lerp(-79.0, -108.8, g.U.easeInOut((s.T - (s.cues[1] || 0)) / 1.4));
              g.line(F.X(xe - 0.35), F.Y(E), F.X(xe + 0.35), F.Y(E), { color: c.purple, width: 5, alpha: a1 });
              g.text('no repulsion: −108.8 eV', F.X(xe), F.Y(-108.8) + 30, { font: 'mono', size: 19, color: c.purple, align: 'center', alpha: a1 });
              g.line(F.X(xe + 0.35), F.Y(-79.0), F.X(xm - 0.35), F.Y(-79.0), { color: c.fg3, width: 1.2, alpha: 0.6 * a1 });
              g.arrow(F.X(xe), F.Y(-79.0) + 3, F.X(xe), F.Y(-108.8) - 6, { color: c.coral, width: 2.5, head: 12, alpha: a1 });
              g.text('29.8 eV too low', F.X(xe) + 14, F.Y(-94), { font: 'mono', size: 17, color: c.coral, alpha: a1 });
            }
            g.md('cap', 'The repulsion is not a small correction.', 640, 660, { size: 24, color: c.fg2, alpha: a2 });
          }
        },
        say: ['How good is this? Experiment measures helium’s energy directly. Removing the first electron takes twenty-four point six electron volts, and removing the second takes fifty-four point four.', 'So the true ground-state energy is minus seventy-nine point zero electron volts. The estimate is almost thirty electron volts too low.', 'In words: without the repulsion, the atom comes out far too tightly bound. The repulsion is not a small correction.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Add the average repulsion', size: 'sm',
          lines: [
            { tex: '\\langle V_{ee}\\rangle = \\iint |\\psi_{100}(\\vb r_1)|^2\\,|\\psi_{100}(\\vb r_2)|^2\\,\\frac{e^2}{4\\pi\\epsilon_0\\,|\\vb r_1 - \\vb r_2|}\\,\\dd^3r_1\\,\\dd^3r_2', note: 'the repulsion, averaged over the joint probability (Lesson 1.8)', at: 1, size: 25 },
            { tex: '\\langle V_{ee}\\rangle = \\frac58\\,Z\\,\\frac{e^2}{4\\pi\\epsilon_0\\,a} = \\frac54\\,Z\\,(13.6\\ \\text{eV}) = 34.0\\ \\text{eV}', note: 'the six-dimensional integral, done in Lesson 6.8; $a$ is the Bohr radius', at: 2 },
            { tex: 'E \\approx -108.8 + 34.0 = -74.8\\ \\text{eV}', note: 'measured: $-79.0$ eV', at: 3, box: true }
          ]
        },
        say: ['Here is a better estimate. Keep the same wave function, but include the repulsion, averaged over where the electrons are.', 'The average is a double integral over both positions: the joint probability density times the repulsion, the recipe for any expectation value.', 'The integral runs over six coordinates, and Lesson 6.8 does it carefully. Here is the result: for helium, thirty-four electron volts.', 'Adding it gives minus seventy-four point eight. Now the estimate is too high, by about four. Unit 6 shows that this is first-order perturbation theory.'],
        ask: { q: 'The estimate $-74.8$ eV lies above the measured $-79.0$ eV. What does the true ground state most likely do differently from $\\psi_{100}(\\vb r_1)\\psi_{100}(\\vb r_2)$?', choices: ['Its electrons spread out a little and stay farther from each other, so they repel less', 'Its electrons sit closer together than in the product state', 'It puts both electrons in the $2s$ orbital', 'Nothing: the 4 eV difference is measurement error'], answer: 0, explain: 'The estimate charges the electrons their full average repulsion while holding each in the bare $Z = 2$ orbital. The real electrons adjust: each orbital swells a little because the other electron partly shields the nucleus, and the electrons avoid each other. Both lower the repulsion more than they cost. Moving electrons to $2s$ would cost far more: about $40$ eV for each one, with bare $Z = 2$ orbitals.' }
      },
      {
        show: {
          type: 'canvas', title: 'Screening: one electron hides part of the nucleus',
          draw(g, s) {
            const c = g.c, F = g.frame(170, 165, 760, 380, [0, 2.4], [0, 2.3]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6), a4 = g.alpha(s, 4, 0.6);
            g.grid(F, { yticks: [0, 1, 2], xticks: [0, 0.5, 1, 1.5, 2], font: 18, alpha: a0 });
            g.text('distance of electron 2 from the nucleus, r / a', F.x + F.w, F.y + F.h + 44, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            g.text('charge electron 2 feels (units of e)', F.x, F.y - 22, { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
            const cloud = r => 32 * r * r * Math.exp(-4 * r) / 1.083;
            g.fn(F, cloud, { color: c.purple, width: 2.5, fill: true, fillAlpha: 0.28, alpha: a0 });
            g.text('cloud of electron 1', F.X(0.74), F.Y(0.86), { font: 'mono', size: 16, color: c.purple, alpha: a0 });
            const Zf = r => 2 - (1 - Math.exp(-4 * r) * (1 + 4 * r + 8 * r * r));
            // the curve is drawn from the outside in: far away first, then deep inside
            let r0 = 2.4;
            if (s.cue >= 1) r0 = 2.0;
            if (s.cue >= 2) r0 = g.lerp(2.0, 0.02, g.U.easeInOut((s.T - s.cues[2]) / 3.0));
            if (a1 > 0) {
              g.fn(F, Zf, { from: r0, to: 2.4, color: c.gold, width: 3, alpha: a1 });
              g.hline(F, 1, { color: c.fg3, width: 1.2, alpha: 0.6 * a1, x0: 1.6, x1: 2.4 });
              g.hline(F, 2, { color: c.fg3, width: 1.2, alpha: 0.6 * a2, x0: 0, x1: 0.5 });
              g.dot(F.X(r0), F.Y(Zf(r0)), { r: 10, color: c.teal, alpha: a1 });
              g.text('electron 2 feels ' + Zf(r0).toFixed(2), F.X(r0) + 16, F.Y(Zf(r0)) - 22, { font: 'mono', size: 18, color: c.teal, alpha: a1 });
            }
            g.md('far', 'far outside the cloud: $2 - 1 = 1$', F.X(2.4), F.Y(0.72), { size: 22, color: c.fg2, anchor: 'e', alpha: a1 * (1 - a3) });
            g.md('near', 'deep inside: nearly $2$', F.X(0.06), F.Y(2.18), { size: 22, color: c.fg2, anchor: 'w', alpha: a2 * (1 - a3) });
            g.md('shell', 'Only the part of the cloud inside radius $r$ counts (the shell theorem of electrostatics).', 640, 655, { size: 21, color: c.fg3, alpha: a2 * (1 - a4) });
            g.md('zeff', 'best single effective charge: $Z_{\\text{eff}} = \\tfrac{27}{16} \\approx 1.69$, giving $E = -77.5$ eV', 640, 655, { size: 24, color: c.gold, alpha: a4 });
          }
        },
        say: ['Why was the first estimate so far off? Look at one electron from the point of view of the other.', 'Electron one forms a cloud around the nucleus, shown in purple. When electron two is far outside that cloud, it feels the nucleus plus one whole electron: a net charge of one.', 'Now bring electron two inward. Deep inside the cloud, it feels nearly the full charge of two. In between, the cloud partly hides the nucleus. This is called screening.', 'So each electron feels an effective charge between one and two, and its orbital is larger than the bare one with charge two.', 'Choosing the best single effective charge, a method from Lesson 6.8, gives about one point seven, and an energy of minus seventy-seven point five, within two percent.']
      },
      {
        section: 'Excited helium',
        show: {
          type: 'eq', title: 'One electron excited: two orbitals, two choices', size: 'sm',
          lines: [
            { tex: '1s\\,2s: \\qquad E^{(0)} = -54.4 - 13.6 = -68.0\\ \\text{eV}', note: 'one electron in each orbital, repulsion ignored', at: 1 },
            { tex: '\\psi_\\pm = \\tfrac{1}{\\sqrt2}\\Big[\\psi_{1s}(\\vb r_1)\\,\\psi_{2s}(\\vb r_2) \\pm \\psi_{2s}(\\vb r_1)\\,\\psi_{1s}(\\vb r_2)\\Big]', note: 'the orbitals differ, so both combinations exist (Lesson 5.2)', at: 2 },
            { tex: '+:\\ \\text{space symmetric, spin singlet} \\qquad -:\\ \\text{space antisymmetric, spin triplet}', at: 3, size: 26 }
          ]
        },
        say: ['Now excite helium. Leave one electron in the one s orbital, and lift the other to two s.', 'Without the repulsion, the energy is minus fifty-four point four plus minus thirteen point six: minus sixty-eight electron volts.', 'The two orbitals now differ, so the space part can be symmetric or antisymmetric. Both combinations from the last lesson are allowed.', 'The symmetric space part goes with the spin singlet, and the antisymmetric one with the spin triplet.']
      },
      {
        show: {
          type: 'canvas', title: 'Two families of levels',
          draw(g, s) {
            const c = g.c, Y = E => (E < -70 ? 612 : 230 + (-57.45 - E) * 165);
            const fam = [
              { x: 470, head: 'para-helium', sub: 'singlet, S = 0', col: c.sky, side: -1, lv: [[-57.79, '1s2p ¹P'], [-58.39, '1s2s ¹S'], [-79.00, '1s² ¹S']] },
              { x: 860, head: 'ortho-helium', sub: 'triplet, S = 1', col: c.purple, side: 1, lv: [[-58.04, '1s2p ³P'], [-59.19, '1s2s ³S']] }];
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            fam.forEach((f, fi) => {
              const ah = fi === 0 ? a0 : a1;
              g.text(f.head, f.x, 162, { font: 'heading', size: 26, color: f.col, align: 'center', alpha: ah });
              g.text(f.sub, f.x, 194, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: ah });
              f.lv.forEach(([E, lab]) => {
                const show = E < -70 ? a0 : a1;
                if (show <= 0) return;
                const y = Y(E), tx = f.x + f.side * 118;
                g.line(f.x - 100, y, f.x + 100, y, { color: f.col, width: 4, alpha: show });
                g.text(lab, tx, y - 11, { font: 'mono', size: 18, color: c.fg, align: f.side < 0 ? 'right' : 'left', alpha: show });
                g.text('−' + Math.abs(E).toFixed(2) + ' eV', tx, y + 13, { font: 'mono', size: 15, color: c.fg3, align: f.side < 0 ? 'right' : 'left', alpha: show });
              });
            });
            g.rect(fam[1].x - 100, Y(-79) - 2, 200, 4, { fill: c.fg3, alpha: 0.25 * a1 });
            g.text('1s² has no triplet', fam[1].x + 118, Y(-79), { font: 'mono', size: 16, color: c.fg3, alpha: a1 });
            g.text('energy axis broken: the ground state lies 20 eV below the rest', 665, 655, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a0 });
            if (a2 > 0) {
              g.arrow(fam[0].x, Y(-57.79) + 4, fam[0].x, Y(-79) - 6, { color: c.sky, width: 2.5, head: 13, alpha: a2 });
              g.text('58 nm', fam[0].x - 14, (Y(-57.79) + Y(-79)) / 2 + 40, { font: 'mono', size: 17, color: c.sky, align: 'right', alpha: a2 });
              photon(g, s, fam[0].x, (Y(-57.79) + Y(-79)) / 2 - 10, -1, c.sky, a2, 2.0);
              g.arrow(fam[1].x, Y(-58.04) + 4, fam[1].x, Y(-59.19) - 6, { color: c.purple, width: 2.5, head: 13, alpha: a2 });
              g.text('1083 nm', fam[1].x + 14, (Y(-58.04) + Y(-59.19)) / 2 + 52, { font: 'mono', size: 17, color: c.purple, alpha: a2 });
              photon(g, s, fam[1].x, (Y(-58.04) + Y(-59.19)) / 2 - 8, 1, c.purple, a2, 2.6);
              const x0 = fam[1].x - 104, y0 = Y(-59.19) + 6, x1 = fam[0].x + 104, y1 = Y(-79) - 6;
              g.arrow(x0, y0, x1, y1, { color: c.fg3, width: 2, head: 12, alpha: 0.55 * a2 });
              const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
              g.line(mx - 11, my - 11, mx + 11, my + 11, { color: c.coral, width: 3.5, alpha: a2 });
              g.line(mx - 11, my + 11, mx + 11, my - 11, { color: c.coral, width: 3.5, alpha: a2 });
              g.text('needs a spin flip: very weak', mx + 22, my + 4, { font: 'mono', size: 16, color: c.coral, alpha: a2 });
            }
          }
        },
        say: ['Here are helium’s measured levels, counted from the fully ionized atom. The ground state, with both electrons in one s, can only be a singlet.', 'The excited levels come in two families: singlets, called para-helium, and triplets, called ortho-helium. For each pair of orbitals, the triplet lies lower.', 'Light links levels within a family but almost never across, because emitting a photon does not flip a spin. Early spectroscopists took the two families for two different gases.']
      },
      {
        show: {
          type: 'eq', title: 'Why the triplet lies lower', size: 'sm',
          lines: [
            { tex: '\\langle V_{ee}\\rangle_\\pm = \\tfrac12\\iint (A \\pm B)^*\\,V_{ee}\\,(A \\pm B)', note: '$A = \\psi_{1s}(\\vb r_1)\\psi_{2s}(\\vb r_2)$, $B = \\psi_{2s}(\\vb r_1)\\psi_{1s}(\\vb r_2)$: four terms, as in Lesson 5.2', at: 1, size: 26 },
            { tex: 'J = \\iint |\\psi_{1s}(\\vb r_1)|^2\\,V_{ee}\\,|\\psi_{2s}(\\vb r_2)|^2', note: 'direct: two clouds of charge repelling', at: 2 },
            { tex: 'K = \\iint \\psi_{1s}^*(\\vb r_1)\\,\\psi_{2s}^*(\\vb r_2)\\,V_{ee}\\,\\psi_{2s}(\\vb r_1)\\,\\psi_{1s}(\\vb r_2)', note: 'exchange: from the swapped terms; no classical picture', at: 3 },
            { tex: '\\langle V_{ee}\\rangle_\\pm = J \\pm K, \\qquad K > 0', note: 'singlet $J + K$; triplet $J - K$', at: 4, box: true }
          ]
        },
        say: ['Why does the triplet lie lower? Average the repulsion over each state, as we averaged x one times x two in the last lesson.', 'Write the state as A plus or minus B. The average splits into four terms.', 'The two direct terms are equal. Each is J, the repulsion between two clouds of charge, one shaped like one s and the other like two s.', 'The two exchange terms come from the swap, and each is K, the exchange integral. It has no classical picture.', 'So the singlet has repulsion J plus K, and the triplet J minus K. For the Coulomb force K is positive, so the triplet lies lower.', 'In words: the triplet’s antisymmetric space part keeps the electrons apart, and electrons that stay apart repel less.'],
        hold: 1.5,
        ask: { q: 'The ortho and para levels of the same orbitals differ in energy mainly because of which interaction?', choices: ['The magnetic interaction between the two electron spins', 'The Coulomb repulsion between the electrons, through the space symmetry that the spins impose', 'An extra pull of the nucleus on electrons with parallel spins', 'A repulsive force created by the exclusion principle'], answer: 1, explain: 'Spin fixes the symmetry of the space part, and the space part fixes the Coulomb repulsion, $J + K$ or $J - K$. The direct magnetic energy of two spins a fraction of a nanometer apart is about $10^{-4}$ eV, thousands of times too small. And there is no new force: the Hamiltonian is the same for both families.' }
      },
      {
        show: {
          type: 'eq', title: 'Measuring the exchange integral',
          lines: [
            { tex: 'E_{\\text{singlet}} - E_{\\text{triplet}} = (J + K) - (J - K) = 2K', at: 1 },
            { tex: '1s\\,2s: \\quad -58.39 - (-59.19) = 0.80\\ \\text{eV} \\quad\\Rightarrow\\quad K = 0.40\\ \\text{eV}', note: 'measured levels', at: 2, box: true },
            { tex: '\\text{two spins, magnetically:} \\quad \\sim 10^{-4}\\ \\text{eV}', note: 'thousands of times smaller: the splitting is electrostatic', at: 3 }
          ]
        },
        say: ['Experiment measures K directly.', 'The singlet and the triplet of the same orbitals differ by J plus K, minus J minus K, which is two K.', 'For one s two s, the measured levels are eight tenths of an electron volt apart, so K is four tenths of an electron volt.', 'The magnetic interaction of the two spins is about ten to the minus four electron volts. Spin decides the energy only through the symmetry it forces on the space part.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Helium’s Hamiltonian is two hydrogen-like pieces plus the repulsion $V_{ee}$. Without $V_{ee}$, $E = -108.8$ eV; measured, $-79.0$ eV.',
            'The average repulsion, $34.0$ eV, brings the estimate to $-74.8$ eV. Screening, $1 < Z_{\\text{eff}} < 2$, accounts for most of the rest.',
            'The ground state $1s^2$ is a singlet. Excited states come as singlets (para) and triplets (ortho).',
            'For two orbitals, $\\langle V_{ee}\\rangle = J \\pm K$ with $K > 0$: the triplet lies lower, because its electrons keep apart.'
          ]
        },
        say: ['To recap.', 'Helium’s Hamiltonian is two hydrogen-like pieces plus the repulsion. Ignoring the repulsion gives minus one hundred nine electron volts, against the measured minus seventy-nine.', 'The average repulsion brings the estimate to minus seventy-five, and screening explains most of what remains.', 'The ground state is a singlet, and the excited states come in two families, singlets and triplets.', 'And for two different orbitals, the triplet lies lower by two K, because its electrons keep apart. Next, the same ideas build every atom in the periodic table.']
      }
    ],
    explore: [
      {
        sim: 'twoParticles', title: 'Singlet and triplet in one dimension',
        config: { na: 1, nb: 2, kind: 'boson' },
        intro: 'A one-dimensional stand-in for excited helium: two electrons in the lowest two levels of a box, playing the roles of $1s$ and $2s$. The spin singlet needs a symmetric space part, which is the **Bosons** setting; the triplet needs an antisymmetric one, the **Fermions** setting.',
        tasks: [
          'Compare the rms separations for **Bosons** (the singlet) and **Fermions** (the triplet). Predict which one has the larger electron repulsion, and so the higher energy. Does this match the order of para- and ortho-helium?',
          'Switch between the two and look along the diagonal $x_1 = x_2$ of the map. A repulsion that acts only at short range is felt where the electrons meet. Which state avoids it completely?',
          'Set both states to 1, the stand-in for the helium ground state $1s^2$. Which spin state is possible now, and what does that say about ortho-helium in its lowest configuration?'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading J and K off the helium spectrum',
        prompt: 'Helium’s two $1s2s$ levels are measured at $-59.19$ eV (the triplet, ortho) and $-58.39$ eV (the singlet, para). Model them as $E_\\pm = E^{(0)} + J \\pm K$, with $+$ for the singlet and $E^{(0)}$ the energy with no repulsion. Find $J$ and $K$, and compare them with $11.4$ eV and $1.19$ eV, the values that bare hydrogen-like orbitals with $Z = 2$ give.',
        steps: [
          '**No repulsion.** With $E_n = -54.4\\ \\text{eV}/n^2$, the $1s2s$ configuration has $E^{(0)} = -54.4 - 13.6 = -68.0$ eV. Both measured levels lie about $9$ eV above it.',
          '**Add the two equations.** $E_+ + E_- = 2E^{(0)} + 2J$, so $J = \\tfrac12(-58.39 - 59.19) + 68.0 = -58.79 + 68.0 = 9.21$ eV.',
          '**Subtract them.** $E_+ - E_- = 2K = -58.39 + 59.19 = 0.80$ eV, so $K = 0.40$ eV. The singlet sits above the triplet, as $K > 0$ requires.',
          '**Compare with bare orbitals.** The bare values are larger: $11.4$ eV and $1.19$ eV. The $1s$ electron screens the nucleus, so the real $2s$ orbital is larger than the bare one, sits farther from the $1s$ cloud, and overlaps it less.',
          '**Sizes.** The direct term is more than twenty times the exchange term, yet the small exchange term decides which family lies lower.',
          '**Check.** $E^{(0)} + J - K = -68.0 + 9.21 - 0.40 = -59.19$ eV, the triplet. It works.'
        ],
        takeaway: 'Two levels built from the same orbitals pin down both repulsion integrals: their average gives $J$, and half their splitting gives $K$.'
      },
      {
        title: 'When the estimate fails: hydrogen’s negative ion',
        prompt: 'A hydrogen atom can hold a second electron, forming the ion H$^-$: one proton and two electrons. Apply the two estimates of the lecture with $Z = 1$, and compare with experiment: removing the extra electron costs $0.754$ eV.',
        steps: [
          '**The system.** H$^-$ has the helium Hamiltonian with $Z = 1$: two hydrogen-like pieces and the repulsion.',
          '**No repulsion.** Both electrons in the $1s$ orbital: $E = 2(-13.6) = -27.2$ eV.',
          '**Average repulsion.** $\\langle V_{ee}\\rangle = \\tfrac54 Z(13.6\\ \\text{eV}) = 17.0$ eV, so $E \\approx -27.2 + 17.0 = -10.2$ eV.',
          '**Compare with breaking up.** A hydrogen atom plus a distant electron at rest has $E = -13.6$ eV. The estimate, $-10.2$ eV, lies above that, so it says H$^-$ should fall apart.',
          '**Experiment.** H$^-$ is bound: $E = -13.6 - 0.754 = -14.36$ eV.',
          '**What went wrong.** The product state forces both electrons into the same small cloud. In the real ion the second electron stays mostly far outside the first, almost fully screened, and the two avoid each other. The estimate misses exactly this.',
          '**Why it matters.** The binding is weak but real. In the Sun’s visible surface layer, the photosphere, H$^-$ ions are the main source of the continuous absorption of visible light, so they set how deep into the Sun we can see.'
        ],
        takeaway: 'The average-repulsion estimate is a guide, not an answer. When the binding is weak, the way the electrons avoid each other decides the result.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Ionization', prompt: 'Helium’s ground-state energy is $-79.0$ eV. Removing one electron leaves He$^+$, a hydrogen-like ion with $Z = 2$, in its ground state. How much energy does it take to remove that first electron? Answer in eV.', answer: 24.6, tol: 0.01, units: 'eV', hints: ['A hydrogen-like ion has $E_1 = -Z^2(13.6\\ \\text{eV})$.', 'The energy needed is $E(\\text{He}^+) - E(\\text{He})$.'], solution: '$E(\\text{He}^+) = -4(13.6) = -54.4$ eV, so the energy needed is $-54.4 - (-79.0) = 24.6$ eV. Independent electrons would say $54.4$ eV, more than twice as much: the other electron’s repulsion makes the first one much easier to remove. The measured value, $24.59$ eV, is the largest of any element.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Independent electrons', prompt: 'The ion Li$^+$ has a nucleus of charge $Z = 3$ and two electrons. Ignoring their repulsion, what is its ground-state energy? Use $13.6$ eV and answer in eV.', answer: -244.8, tol: 0.005, units: 'eV', hints: ['Each electron in the $1s$ orbital of a $Z = 3$ ion has energy $-Z^2(13.6\\ \\text{eV})$.'], solution: 'Each $1s$ electron has $-9(13.6) = -122.4$ eV, and the energies add: $E = -244.8$ eV. The measured value is $-198.1$ eV, so the repulsion matters here too, though relatively less than in helium.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Ground state', prompt: 'Why does helium have no triplet (ortho) state in its ground configuration $1s^2$?', choices: ['A triplet needs an antisymmetric space part, which is zero when both electrons share the $1s$ orbital', 'Triplet states are always unstable', 'The nucleus forbids parallel spins', 'A triplet would have more kinetic energy'], answer: 0, why: ['Correct: $\\psi_{1s}(\\vb r_1)\\psi_{1s}(\\vb r_2) - \\psi_{1s}(\\vb r_2)\\psi_{1s}(\\vb r_1) = 0$.', 'The $1s2s$ triplet exists and is the longest-lived excited state of helium.', 'The nucleus does not act on the spins at all in this model.', 'The question is whether the state exists, not its energy.'], hints: ['A triplet spin part is symmetric. What must the space part be, and what is it for two electrons in the same orbital?'], solution: 'The total state must be antisymmetric. A triplet spin part is symmetric, so the space part must be antisymmetric. With both electrons in $1s$, the only antisymmetric combination is $\\tfrac{1}{\\sqrt2}[\\psi_{1s}(\\vb r_1)\\psi_{1s}(\\vb r_2) - \\psi_{1s}(\\vb r_2)\\psi_{1s}(\\vb r_1)] = 0$. There is no such state: the exclusion principle allows two electrons in one orbital only with opposite spins.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Metastable helium', prompt: 'Ortho-helium’s lowest level, $1s2s$ at $-59.19$ eV, can reach the ground state ($-79.00$ eV) only by flipping a spin, which almost never happens: left alone, an atom in it lives for about two hours. How much energy does each such atom store, in eV?', answer: 19.81, tol: 0.005, units: 'eV', hints: ['Subtract the two energies.'], solution: '$-59.19 - (-79.00) = 19.81$ eV. That is a large energy for one atom, and laboratories use beams of these metastable atoms because they release it on contact with a surface.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Exchange integral', prompt: 'Helium’s $1s2p$ levels are measured at $-58.04$ eV (triplet) and $-57.79$ eV (singlet). Using $E_\\pm = E^{(0)} + J \\pm K$ with $+$ for the singlet, find the exchange integral $K$ for these orbitals, in eV.', answer: 0.125, tol: 0.02, units: 'eV', hints: ['The splitting is $E_+ - E_- = 2K$.'], solution: '$2K = -57.79 - (-58.04) = 0.25$ eV, so $K = 0.125$ eV, about a third of the $1s2s$ value. The $2p$ orbital overlaps the $1s$ orbital less than $2s$ does, because a $p$ orbital vanishes at the nucleus; less overlap means a smaller exchange integral. (The direct term is $J = \\tfrac12(-58.04 - 57.79) + 68.0 = 10.1$ eV.)' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A heavier ion', prompt: 'The ion C$^{4+}$ has a nucleus of charge $Z = 6$ and two electrons. Estimate its ground-state energy using both electrons in $1s$ plus the average repulsion $\\tfrac54 Z(13.6\\ \\text{eV})$. Use $13.6$ eV and answer in eV.', answer: -877.2, tol: 0.003, units: 'eV', hints: ['Without repulsion: $2 \\times (-Z^2)(13.6\\ \\text{eV})$.', 'Then add $\\tfrac54 Z(13.6\\ \\text{eV})$.'], solution: 'Without repulsion, $E = 2(-36)(13.6) = -979.2$ eV. The average repulsion is $\\tfrac54(6)(13.6) = 102.0$ eV, so $E \\approx -877.2$ eV. The measured value is $-882.1$ eV, an error of only $0.6$ percent. The attraction grows as $Z^2$ and the repulsion only as $Z$, so the estimate improves as the nuclear charge grows.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Screening', prompt: 'In helium’s $1s2p$ singlet level, at $-57.79$ eV, the $2p$ electron is bound by the difference between that energy and the He$^+$ ground state, $-54.42$ eV. What effective charge $Z_{\\text{eff}}$ in $E_{\\text{bind}} = Z_{\\text{eff}}^2(13.6\\ \\text{eV})/n^2$, with $n = 2$, matches that binding?', answer: 0.996, tol: 0.01, hints: ['The binding energy is $57.79 - 54.42 = 3.37$ eV.', 'Solve $3.37 = Z_{\\text{eff}}^2(13.6)/4$.'], solution: '$E_{\\text{bind}} = 3.37$ eV, so $Z_{\\text{eff}} = 2\\sqrt{3.37/13.6} = 2\\sqrt{0.248} = 0.996$. The $2p$ electron feels almost exactly one unit of charge: the $1s$ electron screens the nucleus completely, because a $p$ electron stays outside the $1s$ cloud.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'The range of a repulsion', prompt: 'Two fermionic atoms with spin one half share a one-dimensional harmonic trap with oscillator length $b = \\sqrt{\\hbar/m\\omega}$, one in $\\psi_0$ and the other in $\\psi_1$. They repel through an interaction of range $w$ that does not depend on their spins, $V = V_0\\,e^{-(x_1 - x_2)^2/2w^2}$. Using the average of $V$ in each state, find the energy of the spin singlet minus that of the spin triplet. Enter it in terms of `V0`, `w`, and `b`.', answer: 'V0*w*b^2/sqrt(w^2+b^2)^3', vars: { V0: [0.5, 3], w: [0.2, 2], b: [0.5, 2] }, placeholder: 'V0*...', hints: ['With $\\psi_1 = \\sqrt2\\,(x/b)\\,\\psi_0$, the two spatial states are $\\psi_\\pm = \\tfrac{1}{\\sqrt2}\\big[\\psi_0(x_1)\\psi_1(x_2) \\pm \\psi_1(x_1)\\psi_0(x_2)\\big] = \\dfrac{x_2 \\pm x_1}{b}\\,\\psi_0(x_1)\\psi_0(x_2)$, where $\\psi_0(x_1)\\psi_0(x_2) = \\dfrac{1}{\\sqrt\\pi\\,b}\\,e^{-(x_1^2 + x_2^2)/2b^2}$. The singlet has the symmetric one, $\\psi_+$.', 'Switch to $c = \\tfrac12(x_1 + x_2)$ and $s = x_1 - x_2$, as in problem 9 of Lesson 5.2: $x_1^2 + x_2^2 = 2c^2 + \\tfrac12s^2$ and $\\dd x_1\\,\\dd x_2 = \\dd c\\,\\dd s$. $V$ depends on $s$ alone, so the $c$ integral can be done first.', 'Use $\\int e^{-\\lambda u^2}\\,\\dd u = \\sqrt{\\pi/\\lambda}$ and $\\int u^2e^{-\\lambda u^2}\\,\\dd u = \\tfrac12\\sqrt\\pi\\,\\lambda^{-3/2}$ (Lesson M2.4). You should find $\\langle V\\rangle_+ = V_0\\,u$ and $\\langle V\\rangle_- = V_0\\,u^3$, with $u = w/\\sqrt{w^2 + b^2}$.'], solution: 'In the coordinates $c$ and $s$, $\\psi_0(x_1)\\psi_0(x_2) = \\dfrac{1}{\\sqrt\\pi\\,b}\\,e^{-c^2/b^2}e^{-s^2/4b^2}$, so $\\psi_+ = \\dfrac{2c}{b}\\,\\psi_0\\psi_0$ and $\\psi_- = -\\dfrac{s}{b}\\,\\psi_0\\psi_0$. For the singlet,\n\n$$\\langle V\\rangle_+ = \\frac{4V_0}{\\pi b^4}\\int c^2e^{-2c^2/b^2}\\,\\dd c\\int e^{-s^2/2b^2}e^{-s^2/2w^2}\\,\\dd s = \\frac{4V_0}{\\pi b^4}\\cdot\\frac{\\sqrt\\pi\\,b^3}{4\\sqrt2}\\cdot\\sqrt{2\\pi}\\,\\frac{bw}{\\sqrt{b^2 + w^2}} = \\frac{V_0\\,w}{\\sqrt{w^2 + b^2}}.$$\n\nFor the triplet,\n\n$$\\langle V\\rangle_- = \\frac{V_0}{\\pi b^4}\\int e^{-2c^2/b^2}\\,\\dd c\\int s^2e^{-s^2/2b^2}e^{-s^2/2w^2}\\,\\dd s = \\frac{V_0}{\\pi b^4}\\cdot b\\sqrt{\\frac\\pi2}\\cdot\\sqrt{2\\pi}\\,\\frac{b^3w^3}{(b^2 + w^2)^{3/2}} = V_0\\Big(\\frac{w}{\\sqrt{w^2 + b^2}}\\Big)^3.$$\n\nWith $u = w/\\sqrt{w^2 + b^2}$, the difference is $V_0(u - u^3) = V_0u(1 - u^2)$, and $1 - u^2 = b^2/(w^2 + b^2)$, so $E_{\\text{singlet}} - E_{\\text{triplet}} = \\dfrac{V_0\\,w\\,b^2}{(w^2 + b^2)^{3/2}}$. In the lecture’s language, $J = \\tfrac12V_0(u + u^3)$ and $K = \\tfrac12V_0(u - u^3) > 0$. Check the limits. For a long range, $w \\gg b$, the splitting falls off like $V_0b^2/w^2$: an interaction that barely changes across the trap cannot tell the two spatial states apart. For a short range, $w \\ll b$, it tends to $V_0w/b$, while the triplet’s own average, $V_0(w/b)^3$, is far smaller, because its density vanishes where the atoms meet. The splitting is largest at $w = b/\\sqrt2$, when the range of the force matches the size of the trap.' },
      { id: 'p9', level: 3, type: 'open', tag: 'K is positive', prompt: 'For orthonormal orbitals $\\psi_a$ and $\\psi_b$, the exchange integral is\n\n$$K = \\iint \\psi_a^*(\\vb r_1)\\,\\psi_b^*(\\vb r_2)\\,\\frac{e^2}{4\\pi\\epsilon_0\\,|\\vb r_1 - \\vb r_2|}\\,\\psi_b(\\vb r_1)\\,\\psi_a(\\vb r_2)\\,\\dd^3r_1\\,\\dd^3r_2.$$\n\nShow that $K \\ge 0$. You may use the Fourier representation $\\dfrac{1}{4\\pi|\\vb r|} = \\displaystyle\\int \\frac{e^{i\\vb q\\cdot\\vb r}}{q^2}\\,\\frac{\\dd^3 q}{(2\\pi)^3}$ (Lesson M5.3).', hints: ['Define $f(\\vb r) = \\psi_a^*(\\vb r)\\,\\psi_b(\\vb r)$. Write the factors that depend on $\\vb r_2$ in terms of $f$ as well.', 'Insert the Fourier representation and do the $\\vb r_1$ and $\\vb r_2$ integrals first. Each one produces a Fourier transform of $f$ or of its conjugate.'], solution: 'Let $f(\\vb r) = \\psi_a^*(\\vb r)\\psi_b(\\vb r)$. The $\\vb r_1$ factors are $f(\\vb r_1)$, and the $\\vb r_2$ factors are $\\psi_b^*(\\vb r_2)\\psi_a(\\vb r_2) = f^*(\\vb r_2)$. With $\\dfrac{e^2}{4\\pi\\epsilon_0|\\vb r|} = \\dfrac{e^2}{\\epsilon_0}\\displaystyle\\int \\frac{e^{i\\vb q\\cdot\\vb r}}{q^2}\\frac{\\dd^3q}{(2\\pi)^3}$ and $\\vb r = \\vb r_1 - \\vb r_2$,\n\n$$K = \\frac{e^2}{\\epsilon_0}\\int\\frac{\\dd^3q}{(2\\pi)^3}\\,\\frac{1}{q^2}\\Big[\\int f(\\vb r_1)\\,e^{i\\vb q\\cdot\\vb r_1}\\dd^3r_1\\Big]\\Big[\\int f^*(\\vb r_2)\\,e^{-i\\vb q\\cdot\\vb r_2}\\dd^3r_2\\Big] = \\frac{e^2}{\\epsilon_0}\\int\\frac{\\dd^3q}{(2\\pi)^3}\\,\\frac{|F(\\vb q)|^2}{q^2},$$\n\nwhere $F(\\vb q) = \\int f\\,e^{i\\vb q\\cdot\\vb r}\\,\\dd^3r$ and the second bracket is $F(\\vb q)^*$. The integrand is never negative, so $K \\ge 0$. (The $1/q^2$ does no harm at small $q$, because $\\dd^3q$ supplies a factor $q^2$.) $K$ vanishes only if $f = 0$ everywhere, that is, if the two orbitals never overlap. So for any two orbitals that share space, the triplet has the lower repulsion, the mechanism behind ortho-helium and, in the next lesson, Hund’s first rule.' }
    ],
    keyIdeas: [
      'Helium’s Hamiltonian is two hydrogen-like pieces with $Z = 2$ plus the repulsion $V_{ee}$. There is no exact formula; estimates and experiment guide us.',
      'Ignoring $V_{ee}$ gives $-108.8$ eV, against the measured $-79.0$ eV. The average repulsion, $34.0$ eV, brings the estimate to $-74.8$ eV, and screening, each electron partly hiding the nucleus from the other, accounts for most of the rest.',
      'The ground state $1s^2$ must be a spin singlet. With two different orbitals, the space part can be symmetric (singlet, para-helium) or antisymmetric (triplet, ortho-helium).',
      'The average repulsion is $J + K$ for the singlet and $J - K$ for the triplet, with $K > 0$, so the triplet lies lower. Spin sets the energy only through the space symmetry it forces.'
    ],
    equations: [
      { label: 'Helium Hamiltonian', tex: '\\Ham = \\sum_{i=1}^{2}\\Big[-\\frac{\\hbar^2}{2m}\\nabla_i^2 - \\frac{2e^2}{4\\pi\\epsilon_0 r_i}\\Big] + \\frac{e^2}{4\\pi\\epsilon_0\\,|\\vb r_1 - \\vb r_2|}' },
      { label: 'Hydrogen-like levels', tex: 'E_n = -\\frac{Z^2\\,(13.6\\ \\text{eV})}{n^2}' },
      { label: 'Average repulsion in 1s²', tex: '\\langle V_{ee}\\rangle = \\tfrac54\\,Z\\,(13.6\\ \\text{eV})' },
      { label: 'Singlet and triplet repulsion', tex: '\\langle V_{ee}\\rangle = J \\pm K \\qquad (+\\ \\text{singlet},\\ -\\ \\text{triplet})' }
    ],
    terms: [
      { term: 'Electron repulsion', def: 'The term $V_{ee} = e^2/4\\pi\\epsilon_0|\\vb r_1 - \\vb r_2|$ in the Hamiltonian of an atom with two or more electrons.' },
      { term: 'Screening', def: 'The partial cancellation of the nuclear charge by other electrons, so that an electron feels an effective charge $Z_{\\text{eff}}$ smaller than $Z$.' },
      { term: 'Para- and ortho-helium', def: 'Helium states with total spin $S = 0$ (singlet) and $S = 1$ (triplet). Light almost never connects the two families.' },
      { term: 'Direct integral', def: 'The term $J$ in the repulsion $J \\pm K$: the repulsion between the two electrons’ charge clouds.' },
      { term: 'Exchange integral', def: 'The term $K$ in the repulsion $J \\pm K$, from the swapped terms of a symmetric or antisymmetric state. For the Coulomb force it is positive.' },
      { term: 'Metastable state', def: 'An excited state that can decay only very slowly, such as the $1s2s$ triplet of helium, which needs a spin flip to reach the ground state.' }
    ],
    further: [
      'Lesson 6.1 shows that averaging a new term over the old state, as this lesson did with the repulsion, is first-order perturbation theory.',
      'Lesson 6.8 finds the best effective charge for helium, $Z_{\\text{eff}} = 27/16$, and the estimate $-77.5$ eV.',
      'Measured atomic levels and ionization energies are tabulated in the NIST Atomic Spectra Database.'
    ]
  });

  // =====================================================================================
  // 5.4  Shells and the periodic table
  // =====================================================================================
  // A spin arrow from yb up to yt (or down when up is false), centered at x.
  function spinArrow(g, x, yt, yb, up, col, alpha, wid) {
    const ctx = g.ctx, hd = Math.min(16, (yb - yt) * 0.32), w = wid || 3;
    ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath();
    if (up) { ctx.moveTo(x, yb); ctx.lineTo(x, yt + hd * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, yt); ctx.lineTo(x - hd * 0.6, yt + hd); ctx.lineTo(x + hd * 0.6, yt + hd); }
    else { ctx.moveTo(x, yt); ctx.lineTo(x, yb - hd * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x - hd * 0.6, yb - hd); ctx.lineTo(x + hd * 0.6, yb - hd); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // A row of n orbital boxes (side b) at (x, y) with arrows [{ box, up, col, dy, alpha }].
  function orbitalBoxes(g, x, y, n, b, arrows, o) {
    o = o || {};
    const c = g.c, a = o.alpha === undefined ? 1 : o.alpha;
    for (let q = 0; q < n; q++) g.rect(x + q * b, y, b, b, { color: o.box || c.fg2, width: 2, alpha: a });
    arrows.forEach(ar => spinArrow(g, x + ar.box * b + (ar.up ? 0.34 : 0.66) * b, y + 0.14 * b + (ar.dy || 0), y + 0.86 * b + (ar.dy || 0), ar.up, ar.col || (ar.up ? c.purple : c.sky), a * (ar.alpha === undefined ? 1 : ar.alpha), 3.4));
  }

  QM.lesson({
    id: 'q5l4',
    title: 'Shells and the periodic table',
    hook: 'Filling orbitals two electrons at a time explains the shape of the periodic table.',
    objectives: [
      'Explain the central-field approximation, and count the electrons a subshell holds, $2(2l + 1)$, and a shell holds, $2n^2$.',
      'Write ground-state configurations by filling subshells in order of energy, and use screening and penetration to explain why $4s$ fills before $3d$.',
      'Use Hund’s first rule to place electrons in a partly filled subshell, and count the unpaired spins.',
      'Connect closed shells to the peaks of the first ionization energy and to the lengths of the rows of the periodic table.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.4', title: 'Shells and the periodic table', sub: 'Central fields, the filling order, Hund’s rule, and ionization energies' },
        say: ['Helium needed care, and it has only two electrons. Iron has twenty-six.', 'This lesson builds every atom from one approximation, the exclusion principle, and one idea from helium: screening. Out of it falls the periodic table.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One electron in the average field of the rest', 'Counting places: two electrons per orbital', 'Filling the shells, from hydrogen to argon', 'Penetration, and why $4s$ comes before $3d$', 'Hund’s first rule, and ionization energies'] },
        say: ['Here is the plan.', 'First, an approximation that gives every electron its own orbital.', 'Then we count how many electrons each shell can hold.', 'We fill the shells one electron at a time, from hydrogen to argon.', 'Screening then explains a surprise in the filling order.', 'Finally, a rule for partly filled shells, and the pattern of ionization energies across the table.'],
        hold: 1
      },
      {
        section: 'One electron at a time',
        show: {
          type: 'eq', title: 'The central-field approximation', size: 'sm',
          lines: [
            { tex: '\\Ham = \\sum_{i=1}^{Z}\\Big[-\\frac{\\hbar^2}{2m}\\nabla_i^2 - \\frac{Ze^2}{4\\pi\\epsilon_0\\,r_i}\\Big] + \\sum_{i<j}\\frac{e^2}{4\\pi\\epsilon_0\\,|\\vb r_i - \\vb r_j|}', note: '$Z$ electrons; every pair repels', at: 0, size: 26 },
            { tex: '\\text{each electron:}\\quad -\\frac{\\hbar^2}{2m}\\nabla^2 + V_{\\text{eff}}(r)', note: 'the nucleus plus the averaged charge of all the other electrons', at: 1 },
            { tex: '\\psi_{nlm} = R_{nl}(r)\\,Y_l^m(\\theta, \\phi)', note: 'spherical symmetry: the same angular parts and labels as hydrogen (Lessons 4.1 and 4.3)', at: 2 },
            { tex: 'E_{nl}\\ \\text{depends on}\\ n\\ \\text{and}\\ l', note: 'in hydrogen, on $n$ alone', at: 3, box: true }
          ]
        },
        say: ['An atom with Z electrons has a kinetic term and an attraction for each electron, plus a repulsion between every pair. Nobody can solve that exactly.', 'The central-field approximation replaces the repulsions by an average. Each electron moves in the field of the nucleus plus the averaged charge cloud of all the others.', 'That average is close to spherical, so the potential depends only on r. Each orbital is then a radial part times a spherical harmonic, with hydrogen’s labels n, l, and m.', 'One thing changes. In hydrogen the energy depends on n alone. Here it depends on l as well, and that difference shapes the periodic table.']
      },
      {
        show: {
          type: 'eq', title: 'Counting places for electrons', size: 'sm',
          lines: [
            { tex: 'm = -l, \\dots, l: \\qquad 2l + 1\\ \\text{orbitals}', note: 'one orbital for each value of $m$ (Lesson 4.3)', at: 1 },
            { tex: '\\times\\ 2\\ \\text{spins} \\quad\\Rightarrow\\quad 2(2l + 1)\\ \\text{electrons in a subshell}', note: 'the exclusion principle: one electron per orbital and spin direction', at: 2 },
            { tex: 's:\\ 2 \\qquad p:\\ 6 \\qquad d:\\ 10 \\qquad f:\\ 14', note: 'the letters stand for $l = 0, 1, 2, 3$', at: 3 },
            { tex: '\\sum_{l=0}^{n-1} 2(2l + 1) = 2\\,\\big[1 + 3 + \\dots + (2n - 1)\\big] = 2n^2', note: 'the odd numbers up to $2n - 1$ add to $n^2$, the hydrogen degeneracy of Lesson 4.7', at: 4, box: true }
          ]
        },
        say: ['Now count the places for electrons.', 'For each l, the number m runs from minus l to l. That gives two l plus one orbitals.', 'Each orbital takes two electrons, one spin up and one spin down, and no more: that is the exclusion principle. So a subshell holds two times two l plus one.', 'An s subshell holds two electrons, a p subshell six, a d subshell ten, and an f subshell fourteen.', 'A whole shell adds these for l from zero to n minus one. The odd numbers up to two n minus one add to n squared, so a shell holds two n squared electrons.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Writing a configuration',
          lines: [
            { tex: '1s^2\\,2s^2\\,2p^3', note: 'nitrogen: each occupied subshell, with its number of electrons as a superscript', at: 1 },
            { tex: '[\\text{Ne}] = 1s^2\\,2s^2\\,2p^6', note: 'a closed core is written as the noble gas that has it', at: 2 },
            { tex: '\\text{sodium: } [\\text{Ne}]\\,3s^1 \\qquad \\text{iron: } [\\text{Ar}]\\,3d^6\\,4s^2', at: 3, box: true }
          ]
        },
        say: ['Chemists write the result of this filling as a configuration.', 'List the occupied subshells, each with its number of electrons as a superscript. Nitrogen, with seven electrons, is one s two, two s two, two p three.', 'A closed core is abbreviated by the noble gas that has it. Neon’s ten electrons fill one s, two s, and two p, so they are written as neon in brackets.', 'So sodium is a neon core plus one electron in three s. Iron is an argon core plus six electrons in three d and two in four s.']
      },
      {
        section: 'Building atoms',
        show: {
          type: 'canvas', title: 'Filling the shells, two electrons per orbital',
          draw(g, s) {
            const c = g.c;
            let Z = 0;
            if (s.cue === 1) Z = Math.min(10, 1 + Math.floor((s.T - s.cues[1]) / 0.8));
            if (s.cue === 2) Z = Math.min(18, 11 + Math.floor((s.T - s.cues[2]) / 0.6));
            if (s.cue >= 3) Z = 18;
            const A = X().drawShells(g.ctx, { x: 120, y: 150, w: 600, h: 470 }, Z, { c: c, stage: true, fs: 20, alpha: g.alpha(s, 0, 0.6) });
            if (Z > 0) {
              g.text(A.sym, 800, 238, { font: 'heading', size: 104, color: c.fg });
              g.text(A.name, 802, 318, { font: 'heading', size: 30, color: c.fg2 });
              g.text('Z = ' + A.Z, 802, 360, { font: 'mono', size: 22, color: c.fg3 });
              g.text(A.config, 802, 410, { font: 'mono', size: 26, color: c.fg });
            }
            g.md('cap', 'within each shell, $s$ sits below $p$', 980, 560, { size: 24, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Here are the subshells, stacked in the order they fill. Each box is one orbital, with room for one spin up and one spin down.', 'Add electrons one at a time, each into the lowest open place. Hydrogen and helium fill one s. Lithium starts the second shell, and neon closes it at ten.', 'Sodium starts the third shell, and argon fills its three p subshell at eighteen.', 'Notice where the boxes sit: two s lies below two p, and three s below three p. Within a shell, s comes first. Why?']
      },
      {
        show: {
          type: 'canvas', title: 'Penetration: why s lies below p and d',
          setup(g) {
            const N = g.N, xs = [], Pr = [[], [], []], inside = [0, 0, 0], tot = [0, 0, 0];
            for (let i = 0; i <= 600; i++) { const r = 22 * i / 600; xs.push(r); for (let l = 0; l < 3; l++) Pr[l].push(r * r * Math.pow(N.hydrogenR(3, l, r), 2)); }
            for (let i = 0; i < 20000; i++) { const r = (i + 0.5) * 60 / 20000; for (let l = 0; l < 3; l++) { const p = r * r * Math.pow(N.hydrogenR(3, l, r), 2); tot[l] += p; if (r < 1) inside[l] += p; } }
            g.state.xs = xs; g.state.P = Pr; g.state.frac = inside.map((v, l) => v / tot[l]);
          },
          draw(g, s) {
            const c = g.c, st = g.state, F = g.frame(150, 175, 900, 360, [0, 22], [0, 0.118]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.rect(F.X(0), F.y, F.X(1) - F.X(0), F.h, { fill: c.potential, alpha: 0.75 * a0 });
            g.text('inner electrons', F.X(1) + 10, F.y + 16, { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 5, 10, 15, 20], font: 18, alpha: a0 });
            g.text('r / a', F.x + F.w, F.y + F.h + 50, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a0 });
            g.text('radial density r²|R|², hydrogen-like and schematic', F.x, F.y - 22, { font: 'mono', size: 17, color: c.fg3, alpha: a0 });
            const cols = [c.purple, c.teal, c.coral], names = ['3s', '3p', '3d'], iL = Math.round(17.2 / 22 * 600);
            for (let l = 0; l < 3; l++) {
              const up = g.U.easeInOut((s.T - (s.cues[1] || 0) - 0.5 * l) / 1.4);
              if (s.cue < 1 || up <= 0) continue;
              g.path(F, st.xs, st.P[l], { color: cols[l], width: 3, upto: up });
              g.text(names[l], F.X(17.2) + 10, F.Y(st.P[l][iL]) - 16, { font: 'mono', size: 22, color: cols[l], alpha: g.clamp((up - 0.8) * 5, 0, 1) });
            }
            if (a2 > 0) { const pul = 0.6 + 0.4 * Math.sin(3 * s.T); g.circle(F.X(0.74), F.Y(0.0148), 15, { color: c.gold, width: 2.5, alpha: a2 * pul }); }
            g.md('in', 'inner humps of $3s$ reach the core', F.X(1.6), F.Y(0.055), { size: 22, color: c.gold, anchor: 'w', alpha: a2 * (1 - a3) });
            const pct = v => (100 * v < 0.1 ? (100 * v).toPrecision(1) : (100 * v).toFixed(2)) + '%';
            g.md('frac', 'time spent inside $r < a$:  $3s$ ' + pct(st.frac[0]) + ',  $3p$ ' + pct(st.frac[1]) + ',  $3d$ ' + pct(st.frac[2]), 640, 625, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: ['The answer is screening, the idea from helium. Take sodium: ten inner electrons, and one outer electron in the third shell.', 'These are the radial densities of three s, three p, and three d, with the region of the inner electrons shaded.', 'The three s density has small inner humps that reach through the core. There the electron feels nearly the full charge of the nucleus.', 'The three d electron stays outside, where the inner electrons cancel most of the nucleus. So within a shell, s lies lowest, then p, then d. This is called penetration.']
      },
      {
        show: {
          type: 'eq', title: 'Measuring penetration in sodium', size: 'sm',
          lines: [
            { tex: 'E_{\\text{bind}} = \\frac{Z_{\\text{eff}}^2\\,(13.6\\ \\text{eV})}{n^2} \\quad\\Rightarrow\\quad Z_{\\text{eff}} = n\\sqrt{\\frac{E_{\\text{bind}}}{13.6\\ \\text{eV}}}', note: 'treat the outer electron as hydrogen-like, with an effective charge', at: 1 },
            { tex: '3s:\\ 5.14\\ \\text{eV} \\to Z_{\\text{eff}} = 1.84 \\qquad 3p:\\ 3.04\\ \\text{eV} \\to 1.42 \\qquad 3d:\\ 1.52\\ \\text{eV} \\to 1.00', note: 'measured binding energies of sodium’s outer electron, $n = 3$', at: 2, size: 25 },
            { tex: 'Z_{\\text{eff}} = 1: \\ \\text{complete screening}, \\quad 11 - 10 = 1', at: 3 }
          ]
        },
        say: ['Experiment measures this effect directly.', 'Treat the outer electron as hydrogen-like, with an effective charge chosen to match its measured binding energy. Solving for that charge gives this formula.', 'For sodium’s outer electron, three s gives an effective charge of one point eight four, three p gives one point four two, and three d gives one.', 'In words: the d electron sees the nucleus completely screened by the ten inner electrons. The s electron dives into the core and feels almost twice as much charge.'],
        hold: 1,
        ask: { q: 'Potassium has 19 electrons. The first 18 fill $1s$ through $3p$, exactly as in argon. Where does the 19th go?', choices: ['$3d$, the remaining subshell of the third shell', '$4s$', '$4p$', '$3p$, which still has room'], answer: 1, explain: 'Penetration lowers $4s$, whose inner humps reach through the argon core, below $3d$, which stays outside it. Potassium is $[\\text{Ar}]\\,4s^1$, a close cousin of sodium. ($3p$ is already full at argon.)' }
      },
      {
        show: {
          type: 'canvas', title: 'Screening reorders the levels',
          draw(g, s) {
            const c = g.c, Yv = v => 600 - v * 72;
            const yH = { 1: 0, 2: 1.6, 3: 3.6, 4: 5.3 };
            const subs = [['1s', 1, 0, 0], ['2s', 2, 0, 1.25], ['2p', 2, 1, 1.9], ['3s', 3, 0, 2.95], ['3p', 3, 1, 3.6], ['3d', 3, 2, 5.05], ['4s', 4, 0, 4.55], ['4p', 4, 1, 5.85]];
            const LX = [230, 340, 450], RX = [770, 880, 990];
            g.text('hydrogen: energy set by n alone', 340, 152, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            g.text('many electrons: n and l', 880, 152, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            const u = g.U.easeInOut((s.T - 0.8) / 4.0);
            subs.forEach(([nm, n, l, yS]) => {
              const hot = nm === '4s' || nm === '3d', yl = Yv(yH[n]);
              g.line(LX[l] - 38, yl, LX[l] + 38, yl, { color: c.fg2, width: 3.5 });
              g.text(nm, LX[l] + 44, yl, { font: 'mono', size: 17, color: c.fg3 });
              const yr = Yv(g.lerp(yH[n], yS, u)), col = hot ? c.gold : c.purple;
              g.line(RX[l] - 38, yr, RX[l] + 38, yr, { color: col, width: 3.5 });
              g.text(nm, RX[l] + 44, yr, { font: 'mono', size: 17, color: hot ? c.gold : c.fg2 });
            });
            [1, 2, 3, 4].forEach(n => g.text('n = ' + n, 150, Yv(yH[n]), { font: 'mono', size: 17, color: c.fg3, align: 'right' }));
            g.arrow(640, 380, 700, 380, { color: c.fg3, width: 2.5, head: 12, alpha: 0.8 });
            const order = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p'];
            order.forEach((nm, i) => {
              const a = s.cue >= 1 ? g.U.ease((s.T - s.cues[1] - 0.8 - 0.32 * i) / 0.4) : 0;
              g.text(nm + (i < order.length - 1 ? '  →' : ''), 300 + i * 92, 655, { font: 'mono', size: 22, color: nm === '4s' || nm === '3d' ? c.gold : c.fg, alpha: a });
            });
            g.text('not to scale', 1190, 152, { font: 'mono', size: 14, color: c.fg3, align: 'right' });
          }
        },
        say: ['Penetration can be strong enough to reorder the shells. Four s, with three inner humps, falls below three d.', 'A handy rule sums up the order: fill in order of n plus l, and for equal n plus l, smaller n first. That gives one s, two s, two p, three s, three p, four s, three d, and four p.']
      },
      {
        show: { type: 'sim', title: 'Through the first transition series', sim: 'shells', config: { Z: 18, anim: [{ at: 0, delay: 0.6, to: { Z: 36.5 }, dur: 8.5, linear: true }, { at: 1, set: { Z: 24 } }, { at: 1, delay: 6.5, set: { Z: 29 } }] } },
        say: ['After argon, potassium and calcium fill four s. Then from scandium to zinc the ten three d places fill, and four p completes krypton at thirty-six.', 'Two atoms in this stretch, chromium and copper, take an electron back from four s to make a half-filled or filled d subshell. That is how close four s and three d are in energy.']
      },
      {
        section: 'Hund’s first rule',
        show: {
          type: 'canvas', title: 'Hund’s first rule: parallel spins, separate orbitals',
          draw(g, s) {
            const c = g.c, b = 70, y0 = 270, xs = [180, 535, 890];
            const atoms = [['carbon', '2p²', 'S = 1', '11.26 eV'], ['nitrogen', '2p³', 'S = 3/2', '14.53 eV'], ['oxygen', '2p⁴', 'S = 1', '13.62 eV']];
            const ats = [0, 2, 3], al = ats.map(k => g.alpha(s, k, 0.6)), a1 = g.alpha(s, 1, 0.6), a3 = g.alpha(s, 3, 0.6);
            atoms.forEach(([nm, cf, S, ie], i) => {
              if (al[i] <= 0) return;
              const arrows = [{ box: 0, up: true }, { box: 1, up: true }];
              if (i >= 1) { const drop = i === 1 ? g.U.easeInOut((s.T - s.cues[2] - 0.6) / 1.2) : 1; arrows.push({ box: 2, up: true, dy: -150 * (1 - drop), col: i === 1 ? c.gold : c.purple }); }
              if (i === 2) { const drop = g.U.easeInOut((s.T - s.cues[3] - 0.6) / 1.2); arrows.push({ box: 0, up: false, dy: -150 * (1 - drop), col: c.gold }); }
              orbitalBoxes(g, xs[i], y0, 3, b, arrows, { alpha: al[i] });
              g.text(nm + '  ' + cf, xs[i] + 1.5 * b, y0 + b + 40, { font: 'heading', size: 24, color: c.fg, align: 'center', alpha: al[i] });
              g.text(S, xs[i] + 1.5 * b, y0 + b + 74, { font: 'mono', size: 20, color: c.fg2, align: 'center', alpha: al[i] });
              g.text('ionization ' + ie, xs[i] + 1.5 * b, y0 + b + 106, { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: a3 });
            });
            // the arrangement Hund's rule rejects for carbon
            const ar = al[0] * (1 - 0.6 * a1);
            if (ar > 0) {
              orbitalBoxes(g, xs[0] + 34, 540, 3, 46, [{ box: 0, up: true }, { box: 0, up: false }], { alpha: 0.6 * ar, box: c.fg3 });
              g.line(xs[0] + 26, 532, xs[0] + 176 + 26, 594, { color: c.coral, width: 3, alpha: ar });
              g.text('paired: higher energy', xs[0] + 1.5 * b, 620, { font: 'mono', size: 16, color: c.coral, align: 'center', alpha: ar });
            }
            g.md('why', 'parallel spins $\\Rightarrow$ antisymmetric space part $\\Rightarrow$ electrons kept apart', 640, 200, { size: 24, color: c.gold, alpha: a1 });
          }
        },
        say: ['In a partly filled subshell there are several ways to place the electrons. Hund’s first rule picks the lowest: spread them over separate orbitals with parallel spins, making the total spin as large as possible.', 'Why? Parallel spins form a symmetric spin state, which forces an antisymmetric space part. That keeps the electrons apart, exactly as in ortho-helium, so they repel less.', 'Carbon’s two p electrons sit in separate orbitals with parallel spins. Nitrogen’s three do the same, one per orbital.', 'Oxygen’s fourth p electron must pair up in an occupied orbital. Pairing costs repulsion, which is why oxygen is a little easier to ionize than nitrogen.'],
        ask: { q: 'Fluorine has five $2p$ electrons. By Hund’s first rule, how many of them are unpaired?', choices: ['$0$', '$1$', '$3$', '$5$'], answer: 1, explain: 'The first three go into separate orbitals with parallel spins; the fourth and fifth must pair up in two of those orbitals. That leaves one orbital with a single electron: one unpaired spin.' }
      },
      {
        section: 'The periodic table',
        show: {
          type: 'canvas', title: 'The periodic table in one curve',
          draw(g, s) {
            const c = g.c, U5 = X(), F = g.frame(150, 165, 980, 380, [0.5, 36.5], [0, 26]);
            g.grid(F, { yticks: [0, 5, 10, 15, 20, 25], xticks: [1, 2, 10, 18, 36], font: 17 });
            g.text('first ionization energy (eV)', F.x, F.y - 26, { font: 'mono', size: 16, color: c.fg3 });
            g.text('Z', F.x + F.w + 20, F.y + F.h + 14, { font: 'mono', size: 18, color: c.fg3 });
            const nShow = s.cue === 0 ? Math.floor(36 * g.clamp((s.T - 0.4) / 3.4, 0, 1)) : 36;
            const hi = s.cue >= 1 ? g.alpha(s, 1, 0.8) : 0, bw = F.w / 36 * 0.7;
            for (let z = 1; z <= nShow; z++) {
              const noble = [2, 10, 18, 36].indexOf(z) >= 0, alk = [3, 11, 19].indexOf(z) >= 0;
              const col = noble ? c.purple : alk ? c.teal : c.fg3, al = (noble || alk) ? 0.55 + 0.45 * hi : 0.55;
              g.rect(F.X(z) - bw / 2, F.Y(U5.IE1[z - 1]), bw, F.Y(0) - F.Y(U5.IE1[z - 1]), { fill: hi > 0 ? col : c.fg3, alpha: al });
              if ((noble || alk) && hi > 0) g.text(U5.ELEM[z - 1], F.X(z), F.Y(U5.IE1[z - 1]) - 14, { font: 'mono', size: 17, color: col, align: 'center', alpha: hi });
            }
            const a2 = g.alpha(s, 2, 0.6), rows = [[1, 2], [3, 10], [11, 18], [19, 36]], yb = F.y + F.h + 62;
            rows.forEach(([z0, z1]) => {
              if (a2 <= 0) return;
              const x0 = F.X(z0) - bw * 0.7, x1 = F.X(z1) + bw * 0.7;
              g.line(x0, yb, x1, yb, { color: c.gold, width: 3, alpha: a2 });
              g.line(x0, yb - 8, x0, yb + 8, { color: c.gold, width: 2, alpha: a2 }); g.line(x1, yb - 8, x1, yb + 8, { color: c.gold, width: 2, alpha: a2 });
              g.text(String(z1 - z0 + 1), (x0 + x1) / 2, yb + 26, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: a2 });
            });
          }
        },
        say: ['The whole pattern shows up in the energy needed to remove one electron, plotted here against Z.', 'It peaks at helium, neon, argon, and krypton, where a shell or a p subshell has just closed. One element later it collapses: lithium, sodium, and potassium each hold one well-screened electron outside a closed core.', 'And the rows of the periodic table have two, eight, eight, and eighteen elements: the numbers of places we counted, filled in the order that screening sets.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Columns of the table share their outer electrons', cols: 3,
          cards: [
            { k: 'Alkali metals', head: 'Li, Na, K: one $s$ electron', body: 'One loosely held electron outside a closed core: soft, very reactive metals that give it away.', at: 1 },
            { k: 'Halogens', head: 'F, Cl, Br: $p^5$', body: 'One electron short of a closed shell: they grab an electron from almost anything.', at: 2 },
            { k: 'Noble gases', head: 'He, Ne, Ar: closed', body: 'Nothing loose and nothing missing: they hardly react at all.', at: 3 }
          ]
        },
        say: ['The same counting explains chemistry, which depends mostly on the outer electrons.', 'Lithium, sodium, and potassium each have one electron outside a closed core. It is easy to remove, so these metals react violently, giving it away.', 'Fluorine, chlorine, and bromine are one electron short of a closed p subshell, and they take an electron from almost anything.', 'And the noble gases have nothing loose and nothing missing, so they hardly react. Elements in one column share their outer configuration, and so their chemistry.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'In the central-field approximation each electron has an orbital $\\psi_{nlm}$, with energy set by $n$ and $l$.',
            'A subshell holds $2(2l + 1)$ electrons and a shell $2n^2$, by the exclusion principle.',
            'Penetration lowers $s$ below $p$ below $d$, and puts $4s$ below $3d$: fill in order of $n + l$.',
            'Hund’s first rule: parallel spins in separate orbitals. Closed shells give the ionization peaks and the row lengths 2, 8, 8, 18.'
          ]
        },
        say: ['To recap.', 'In the central-field approximation, each electron has its own orbital, with an energy that depends on n and l.', 'By the exclusion principle, a subshell holds two times two l plus one electrons, and a shell holds two n squared.', 'Penetration of the inner electrons sets the filling order, with four s before three d.', 'Hund’s first rule spreads electrons over separate orbitals with parallel spins, and closed shells make the peaks of the ionization energy and the rows of the table. Next: electrons in a metal.']
      }
    ],
    explore: [
      {
        sim: 'shells', title: 'Building atoms',
        config: { Z: 6 },
        intro: 'Ground-state configurations from hydrogen to krypton. Each box is one orbital $(n, l, m)$ with room for one spin-up and one spin-down electron, and the subshells are stacked in the order they fill (not to scale). Gold arrows are the ones added since the previous element. The bars are measured first ionization energies.',
        tasks: [
          'Start at carbon and step to nitrogen and then oxygen with **Next**. Before each step, predict where the new arrow goes and how many electrons stay unpaired. Then compare the ionization energies of nitrogen and oxygen, and explain the drop with Hund’s first rule.',
          'Go to argon, $Z = 18$. Predict whether the next electron enters $3d$ or $4s$, then check with potassium. Step through calcium and scandium and name the subshell each one fills.',
          'Step from vanadium, $Z = 23$, to chromium. Which subshells change, and why is this an exception to the filling order? Find the other exception between $Z = 25$ and $Z = 30$.',
          'Read the ionization energies of lithium, sodium, and potassium, and of neon, argon, and krypton. Each list falls as $Z$ grows. Use screening and the size of the outer orbital to explain why.'
        ]
      }
    ],
    examples: [
      {
        title: 'How well do lithium’s inner electrons screen?',
        prompt: 'Lithium ($Z = 3$) has the configuration $1s^2\\,2s$. Its outer electron is bound by $5.39$ eV, and promoting it to $2p$ costs $1.85$ eV (the red $671$ nm line). (a) What binding energy would complete screening by the two $1s$ electrons give? (b) Find the effective charge felt by a $2s$ and by a $2p$ electron, using $E_{\\text{bind}} = Z_{\\text{eff}}^2\\,(13.6\\ \\text{eV})/n^2$.',
        steps: [
          '**Complete screening.** Two inner electrons would cancel two of the three units of nuclear charge, leaving $Z_{\\text{eff}} = 1$ and hydrogen’s $n = 2$ binding: $13.6/4 = 3.40$ eV.',
          '**The $2s$ electron.** Solve $5.39 = Z_{\\text{eff}}^2(13.6)/4$: $Z_{\\text{eff}} = 2\\sqrt{5.39/13.6} = 2\\sqrt{0.396} = 1.26$. It is bound more tightly than complete screening allows.',
          '**The $2p$ binding.** Promoting the electron costs $1.85$ eV, so the $2p$ electron is bound by $5.39 - 1.85 = 3.54$ eV.',
          '**The $2p$ electron.** $Z_{\\text{eff}} = 2\\sqrt{3.54/13.6} = 2\\sqrt{0.260} = 1.02$, almost exactly the fully screened value.',
          '**Why they differ.** The $2s$ radial density has an inner hump inside the $1s^2$ core, where the electron feels nearly all three units of charge. The $2p$ density grows only like $r^4$ near the nucleus and stays outside the core.',
          '**Consequence.** The same penetration puts $2s$ below $2p$ in every atom beyond hydrogen, so the second row of the periodic table fills $2s$ before $2p$.'
        ],
        takeaway: 'An effective charge $Z_{\\text{eff}} = n\\sqrt{E_{\\text{bind}}/13.6\\ \\text{eV}}$ turns a measured binding energy into a statement about how deeply an orbital penetrates the core.'
      },
      {
        title: 'Building a configuration: vanadium',
        prompt: 'Vanadium has $Z = 23$. Write its ground-state configuration, use Hund’s first rule to arrange its partly filled subshell, and find the number of unpaired electrons and the total spin $S$.',
        steps: [
          '**The core.** Argon’s configuration, $1s^2\\,2s^2\\,2p^6\\,3s^2\\,3p^6$, holds 18 electrons. That leaves $23 - 18 = 5$.',
          '**The order.** After $3p$ comes $4s$ ($n + l = 4$), then $3d$ ($n + l = 5$). So $4s$ takes two electrons and $3d$ the remaining three.',
          '**The configuration.** $[\\text{Ar}]\\,3d^3\\,4s^2$.',
          '**Closed parts.** The argon core and the $4s^2$ pair are closed: every orbital holds one spin up and one spin down, so they add no net spin.',
          '**Hund’s first rule.** The three $3d$ electrons go into three of the five $d$ orbitals, one each, with parallel spins.',
          '**Count.** Three unpaired electrons, so $S = 3 \\times \\tfrac12 = \\tfrac32$.',
          '**Check.** Set $Z = 23$ in the simulation: $3d$ shows three up arrows in three separate boxes (the newest one in gold), and the readout reports three unpaired electrons.'
        ],
        takeaway: 'Fill by $n + l$, set aside the closed subshells, and spread the electrons of the open subshell over separate orbitals with parallel spins before pairing any.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Capacity', prompt: 'How many electrons can the $n = 4$ shell hold, counting all of its subshells?', answer: 32, tolAbs: 1e-6, hints: ['A shell holds $2n^2$ electrons. Or add $2(2l + 1)$ for $l = 0, 1, 2, 3$.'], solution: '$2n^2 = 2(16) = 32$. By subshell: $4s$ holds 2, $4p$ holds 6, $4d$ holds 10, and $4f$ holds 14, and $2 + 6 + 10 + 14 = 32$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Configurations', prompt: 'Which is the ground-state configuration of titanium, $Z = 22$?', choices: ['$[\\text{Ar}]\\,3d^2\\,4s^2$', '$[\\text{Ar}]\\,4s^2\\,4p^2$', '$[\\text{Ar}]\\,3d^4$', '$[\\text{Ar}]\\,3d^1\\,4s^2\\,4p^1$'], answer: 0, why: ['Correct: $4s$ fills first, then $3d$ takes the last two.', '$4p$ lies above $3d$, which has room.', '$4s$ lies below $3d$ in these atoms, so it fills first.', 'An electron in $4p$ costs more energy than one in $3d$.'], hints: ['Titanium has four electrons beyond argon. Fill them in order of $n + l$.'], solution: 'Beyond argon there are $22 - 18 = 4$ electrons. By the $n + l$ rule, $4s$ (with $n + l = 4$) fills first and takes two; $3d$ ($n + l = 5$) takes the other two. Titanium is $[\\text{Ar}]\\,3d^2\\,4s^2$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Unpaired spins', prompt: 'Iron ($Z = 26$) has the configuration $[\\text{Ar}]\\,3d^6\\,4s^2$. How many unpaired electrons does Hund’s first rule give it?', answer: 4, tolAbs: 1e-6, hints: ['Only the $3d$ subshell is partly filled. It has five orbitals.', 'Place five electrons with parallel spins, one per orbital, then pair the sixth.'], solution: 'Five of the six $3d$ electrons go into the five orbitals with parallel spins. The sixth pairs up in one of them, leaving $5 - 1 = 4$ unpaired electrons, so $S = 2$. Those unpaired $d$ electrons are the source of iron’s magnetism.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Ionization', prompt: 'Which of these atoms has the largest first ionization energy?', choices: ['Lithium', 'Beryllium', 'Neon', 'Sodium'], answer: 2, why: ['Lithium has a single outer electron above a closed core, easily removed.', 'Beryllium has a closed $2s^2$ pair but an open second shell.', 'Correct: neon has just closed the $n = 2$ shell.', 'Sodium has one well-screened electron in the third shell, the easiest of all four to remove.'], hints: ['Ionization energy peaks where a shell has just closed.'], solution: 'Neon, $21.6$ eV. Its second shell has just closed, and its electrons feel a large effective charge. Lithium ($5.4$ eV) and sodium ($5.1$ eV) each have one outer electron outside a closed core, and beryllium ($9.3$ eV) lies in between.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Screening', prompt: 'Rubidium’s outer $5s$ electron is bound by $4.177$ eV. What effective charge $Z_{\\text{eff}}$ in $E_{\\text{bind}} = Z_{\\text{eff}}^2\\,(13.6\\ \\text{eV})/n^2$ reproduces this value?', answer: 2.771, tol: 0.01, hints: ['Use $n = 5$ and solve for $Z_{\\text{eff}}$.'], solution: '$Z_{\\text{eff}} = 5\\sqrt{4.177/13.6} = 5\\sqrt{0.3071} = 2.77$. Complete screening by the 36 inner electrons would leave $Z_{\\text{eff}} = 1$ and a binding of only $13.6/25 = 0.54$ eV. The $5s$ orbital has four inner humps that reach deep into the core, so on average it feels almost three units of charge.' },
      { id: 'p6', level: 2, type: 'choice', tag: 'Hund’s rule', prompt: 'Phosphorus ($3p^3$) and sulfur ($3p^4$) are neighbors in the third row. Which has the larger first ionization energy, and why?', choices: ['Sulfur, because it has a larger nuclear charge', 'Phosphorus, because sulfur’s fourth $3p$ electron must share an orbital and repels its partner', 'They are equal, because both are in the $3p$ subshell', 'Sulfur, because its $3p$ subshell is closer to full'], answer: 1, why: ['The larger charge alone would favor sulfur, but another effect wins here.', 'Correct: the paired electron is easier to remove.', 'Their values differ: $10.49$ eV and $10.36$ eV.', 'Being closer to full does not help when the extra electron must pair.'], hints: ['Draw the three $3p$ orbitals for each atom using Hund’s first rule.'], solution: 'Phosphorus has three $3p$ electrons, one per orbital with parallel spins. Sulfur’s fourth $3p$ electron must pair up in an occupied orbital, where it repels its partner strongly, so it is easier to remove. Measured: phosphorus $10.49$ eV, sulfur $10.36$ eV, the same dip as from nitrogen to oxygen.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Filling order', prompt: 'Which statements are correct? Select all that apply.', choices: ['Potassium and calcium fill $4s$ before any $3d$ orbital', 'Within one shell, an $s$ electron penetrates the inner core more than a $d$ electron does', 'The $n = 3$ shell can hold 18 electrons', 'Argon’s ground configuration includes $3d$ electrons', 'Chromium’s ground configuration is $[\\text{Ar}]\\,3d^4\\,4s^2$'], answer: [0, 1, 2], hints: ['Check each one against the $n + l$ rule, the counting rule $2n^2$, and the two exceptions in the first transition series.'], solution: 'True: $4s$ lies below $3d$ for these atoms. True: low-$l$ orbitals have inner humps that reach the core; that is penetration. True: $2(3)^2 = 18$, from $3s$, $3p$, and $3d$. False: argon stops at $3p^6$; $3d$ starts filling at scandium. False: chromium is one of the two exceptions, $[\\text{Ar}]\\,3d^5\\,4s^1$, with a half-filled $d$ subshell.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Far up the table', prompt: 'Follow the $n + l$ rule (fill in order of $n + l$, and for equal $n + l$, smaller $n$ first) far beyond krypton, ignoring exceptions. At what atomic number would the first electron enter a $g$ subshell ($l = 4$)?', answer: 121, tolAbs: 1e-6, hints: ['The first $g$ subshell is $5g$, with $n + l = 9$. Every subshell with $n + l \\le 8$ fills before it.', 'Group the subshells with $n + l \\le 8$ by their value of $n + l$ and add the capacities $2(2l + 1)$ in each group. For $n + l = 5$, for example, the group is $3d$, $4p$, $5s$: $10 + 6 + 2 = 18$.'], solution: 'Group by $n + l$. $1$: $1s$ (2). $2$: $2s$ (2). $3$: $2p, 3s$ (8). $4$: $3p, 4s$ (8). $5$: $3d, 4p, 5s$ (18). $6$: $4d, 5p, 6s$ (18). $7$: $4f, 5d, 6p, 7s$ (32). $8$: $5f, 6d, 7p, 8s$ (32). Together these hold $2 + 2 + 8 + 8 + 18 + 18 + 32 + 32 = 120$ electrons, so the 121st electron is the first to enter $5g$: $Z = 121$. Along the way, $7p$ closes at $Z = 118$, the noble gas that ends the seventh row. Each row runs from an $s$ subshell through the next $p$ subshell and holds as many electrons as one group, which is why the rows have $2, 8, 8, 18, 18, 32, 32$ elements: the group sizes come in equal pairs. For atoms this heavy, relativistic effects are expected to bend the rule, so 121 is the rule’s prediction rather than a measured fact.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Why Hund’s rule works', prompt: 'Carbon’s two $2p$ electrons could share one orbital $\\phi_a$ (paired), or occupy two different orbitals $\\phi_a$ and $\\phi_b$. Using the repulsion integrals of Lesson 5.3, explain why the lowest arrangement puts them in different orbitals with parallel spins. Assume all $2p$ orbitals have the same energy in the central field.', hints: ['If both electrons share $\\phi_a$, the space part is symmetric. What spin state is required, and what is the average repulsion?', 'In different orbitals, the triplet has repulsion $J_{ab} - K_{ab}$ and the singlet $J_{ab} + K_{ab}$, with $K_{ab} > 0$. Compare $J_{ab}$ with the repulsion of two electrons in the same orbital.'], solution: 'With both electrons in $\\phi_a$, the space part $\\phi_a(\\vb r_1)\\phi_a(\\vb r_2)$ is symmetric, so the spins must form the singlet, and the average repulsion is $J_{aa} = \\iint |\\phi_a(\\vb r_1)|^2 V_{ee}|\\phi_a(\\vb r_2)|^2$, the repulsion of two clouds of exactly the same shape, sitting on top of each other. With the electrons in $\\phi_a$ and $\\phi_b$, which point in different directions, the clouds overlap less, so $J_{ab} < J_{aa}$. The singlet then has $J_{ab} + K_{ab}$ and the triplet $J_{ab} - K_{ab}$, and $K_{ab} > 0$ makes the triplet lowest. All three arrangements have the same one-electron energies by assumption, so the triplet in separate orbitals has the lowest total energy: maximum spin, which is Hund’s first rule. The parallel spins force an antisymmetric space part, which keeps the electrons apart.' }
    ],
    keyIdeas: [
      'In the central-field approximation each electron moves in the field of the nucleus plus the averaged charge of the others, so orbitals keep hydrogen’s labels $n$, $l$, $m$, but their energy depends on both $n$ and $l$.',
      'By the exclusion principle a subshell holds $2(2l + 1)$ electrons and a shell holds $2n^2$.',
      'Penetration of the inner core makes the energy rise with $l$. Subshells fill in the order $1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p$: by $n + l$, then by $n$.',
      'Hund’s first rule, maximum total spin, is exchange symmetry again: parallel spins keep electrons apart. Closed shells produce the peaks of the ionization energy and the row lengths 2, 8, 8, 18.'
    ],
    equations: [
      { label: 'Subshell capacity', tex: 'N_{nl} = 2(2l + 1)' },
      { label: 'Shell capacity', tex: 'N_n = \\sum_{l=0}^{n-1} 2(2l + 1) = 2n^2' },
      { label: 'Effective charge', tex: 'E_{\\text{bind}} = \\frac{Z_{\\text{eff}}^2\\,(13.6\\ \\text{eV})}{n^2}' }
    ],
    terms: [
      { term: 'Central-field approximation', def: 'Treating each electron as moving in the spherically averaged field of the nucleus and all the other electrons, so that orbitals keep the hydrogen labels $n$, $l$, $m$.' },
      { term: 'Shell and subshell', def: 'A shell is the set of orbitals with one value of $n$; a subshell has one value of $n$ and of $l$, such as $3d$.' },
      { term: 'Penetration', def: 'The part of an outer orbital’s density that lies inside the inner electrons, where screening is weak. Low-$l$ orbitals penetrate the most, which lowers their energy.' },
      { term: 'Electron configuration', def: 'The list of occupied subshells with their electron counts, such as $[\\text{Ar}]\\,3d^6\\,4s^2$ for iron.' },
      { term: 'Hund’s first rule', def: 'In a partly filled subshell, the lowest arrangement has the largest total spin: electrons go into separate orbitals with parallel spins before any pair up.' },
      { term: 'Ionization energy', def: 'The energy needed to remove the most loosely bound electron from a neutral atom.' }
    ],
    further: [
      'Hund’s second and third rules, which fix the orbital and total angular momentum of the ground state, are covered in atomic physics texts; the simulation reports the resulting ground terms.',
      'Measured ionization energies for every element are tabulated in the NIST Atomic Spectra Database.'
    ]
  });

  // =====================================================================================
  // 5.5  The free electron gas
  // =====================================================================================
  // k-space axes for the square-lattice pictures: frame F with both ranges [0, view]
  function kAxes(g, F, o) {
    o = o || {};
    const c = g.c, a = o.alpha === undefined ? 1 : o.alpha, view = F.xr[1];
    g.line(F.x, F.y, F.x, F.y + F.h, { color: c.axis, width: 1.5, alpha: a });
    g.line(F.x, F.y + F.h, F.x + F.w, F.y + F.h, { color: c.axis, width: 1.5, alpha: a });
    const step = view > 12 ? 5 : view > 6 ? 2 : 1;
    for (let v = step; v <= view + 1e-9; v += step) {
      g.text(String(v), F.X(v), F.y + F.h + 20, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a });
      g.text(String(v), F.x - 10, F.Y(v), { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a });
    }
    g.text('k', F.x + F.w + 12, F.y + F.h - 4, { font: 'mono', size: 20, color: c.fg2, alpha: a });
    g.text('x', F.x + F.w + 25, F.y + F.h + 4, { font: 'mono', size: 14, color: c.fg2, alpha: a });
    g.text('k', F.x - 2, F.y - 22, { font: 'mono', size: 20, color: c.fg2, align: 'right', alpha: a });
    g.text('y', F.x - 1, F.y - 14, { font: 'mono', size: 14, color: c.fg2, alpha: a });
  }

  QM.lesson({
    id: 'q5l5',
    title: 'The free electron gas',
    hook: 'Electrons in a metal fill momentum states up to the Fermi energy, and the exclusion principle alone gives them an enormous pressure.',
    objectives: [
      'Count the states of a particle in a large box as points of a lattice in k-space, and derive $k_F = (3\\pi^2 n)^{1/3}$.',
      'Compute the Fermi energy and Fermi temperature of a metal from its electron density, and compare them with the thermal energy at room temperature.',
      'Derive the total energy $\\tfrac35 NE_F$ and the degeneracy pressure $P = \\tfrac25 nE_F$ step by step, and explain why the pressure survives at absolute zero.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.5', title: 'The free electron gas', sub: 'Counting states in k-space, the Fermi sphere, and degeneracy pressure' },
        say: ['A cubic centimeter of copper holds nearly ten to the twenty-three electrons that are free to roam through the metal.', 'This lesson treats them as a gas of fermions in a box. The exclusion principle alone gives that gas a huge energy and a huge pressure, even at absolute zero.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One electron in a box: a lattice of wave vectors', 'Counting states by measuring volume', 'Filling the lattice: the Fermi sphere and the Fermi energy', 'Copper’s numbers', 'Total energy, degeneracy pressure, and white dwarfs'] },
        say: ['Here is the plan.', 'First, the states of one electron in a box, which form a lattice.', 'For a big box, counting those states becomes measuring a volume.', 'Then we pour in electrons, two per state, and find the Fermi energy.', 'We put in the numbers for copper.', 'And we compute the total energy, find a pressure that needs no heat at all, and see it hold up dead stars.'],
        hold: 1
      },
      {
        section: 'States in a box',
        show: {
          type: 'eq', title: 'One electron in a box', size: 'sm',
          lines: [
            { tex: '\\psi = \\sqrt{\\frac{8}{l_xl_yl_z}}\\,\\sin\\frac{n_x\\pi x}{l_x}\\,\\sin\\frac{n_y\\pi y}{l_y}\\,\\sin\\frac{n_z\\pi z}{l_z}', note: 'a product of three infinite-well states (Lessons 2.4 and 2.5)', at: 1 },
            { tex: 'E = \\frac{\\hbar^2}{2m}\\Big[\\Big(\\frac{n_x\\pi}{l_x}\\Big)^2 + \\Big(\\frac{n_y\\pi}{l_y}\\Big)^2 + \\Big(\\frac{n_z\\pi}{l_z}\\Big)^2\\Big] = \\frac{\\hbar^2k^2}{2m}', note: 'the energies of the three directions add', at: 2, size: 26 },
            { tex: '\\vb k = \\Big(\\frac{n_x\\pi}{l_x},\\ \\frac{n_y\\pi}{l_y},\\ \\frac{n_z\\pi}{l_z}\\Big), \\qquad n_x, n_y, n_z = 1, 2, 3, \\dots', note: 'the wave vector', at: 3, box: true }
          ]
        },
        say: ['Model the metal as a box with sides l x, l y, and l z, and ignore everything inside it except the walls. Each electron is a particle in a three-dimensional infinite well.', 'The Laplacian is a sum of three second derivatives, so the equation separates into three one-dimensional wells. The wave function is a product of three sines.', 'The energies of the three directions add. Each is h-bar squared over two m times a squared wave number, so the total is h-bar squared k squared over two m.', 'Here k is the wave vector. Its components are whole numbers times pi over the matching side of the box.']
      },
      {
        show: {
          type: 'eq', title: 'One state per block of k-space', size: 'sm',
          lines: [
            { tex: '\\Delta k_x = \\frac{\\pi}{l_x}, \\qquad \\Delta k_y = \\frac{\\pi}{l_y}, \\qquad \\Delta k_z = \\frac{\\pi}{l_z}', note: 'the spacing of allowed values along each axis', at: 1 },
            { tex: '\\frac{\\pi}{l_x}\\cdot\\frac{\\pi}{l_y}\\cdot\\frac{\\pi}{l_z} = \\frac{\\pi^3}{V}', note: 'one state per block of this volume; $V = l_xl_yl_z$ is the volume of the box', at: 2, box: true },
            { tex: '\\text{states in a region} \\approx \\frac{\\text{volume of the region}}{\\pi^3/V}', note: 'accurate when the region holds very many blocks', at: 3 }
          ]
        },
        say: ['Picture the allowed wave vectors as points in a space whose axes are k x, k y, and k z. It is called k-space.', 'Neighboring points are pi over l x apart along one axis, pi over l y along the next, and pi over l z along the third.', 'So each point owns a little block of volume pi cubed over V, where V is the volume of the box.', 'To count the points in a big region, divide its volume by the volume per point. For a real piece of metal the blocks are tiny, and the count is excellent.']
      },
      {
        show: {
          type: 'canvas', title: 'A lattice of allowed wave vectors',
          draw(g, s) {
            const c = g.c, U5 = X(), F = g.frame(150, 170, 430, 430, [0, 10], [0, 10]);
            kAxes(g, F);
            g.text('units of π/l₀', F.x + F.w, F.y - 20, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            const L = s.cue >= 2 ? g.lerp(1, 4, g.U.easeInOut((s.T - s.cues[2] - 0.4) / 3.2)) : 1;
            let R = 0;
            if (s.cue === 1) R = 8 * g.U.easeInOut((s.T - s.cues[1] - 0.3) / 4.2);
            if (s.cue >= 2) R = 8;
            const inside = U5.statesBelow(R * R * L * L);
            U5.drawSea(g.ctx, F, { N: 2 * inside, L: L, c: c, stage: true });
            if (R > 0) { const ctx = g.ctx; ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), R / 10 * F.w, -PI / 2, 0); ctx.stroke(); ctx.restore(); }
            const a0 = g.alpha(s, 0, 0.6) * (1 - g.alpha(s, 1, 0.6));
            if (a0 > 0) { g.rect(F.X(2.5), F.Y(3.5), F.X(1) - F.X(0), F.X(1) - F.X(0), { color: c.gold, width: 2.5, alpha: a0 }); g.tex('blk', '\\pi/l', F.X(3.5) + 12, F.Y(3), { size: 26, color: c.gold, anchor: 'w', alpha: a0 }); }
            g.md('t0', 'Each dot owns a square of side $\\pi/l$.', 880, 250, { size: 26, color: c.fg, alpha: g.alpha(s, 0) });
            g.md('t1', 'Equal energy means equal $|\\vb k|$: a circle here, a sphere in three dimensions.', 880, 340, { size: 26, color: c.fg, width: 520, alpha: g.alpha(s, 1) });
            if (s.cue >= 2) {
              const est = PI * R * R * L * L / 4;
              g.md('t2', 'A bigger box gives a finer lattice.', 880, 440, { size: 26, color: c.fg, alpha: g.alpha(s, 2) });
              g.md('t3', 'dots inside the circle $\\div$ area estimate $=$ **' + (inside / est).toFixed(3) + '**', 880, 500, { size: 26, color: c.gold, alpha: g.alpha(s, 2) });
            }
          }
        },
        say: ['Here is a slice of that lattice, drawn in two dimensions so we can see it. Every dot is one allowed state, and each owns a square of side pi over l.', 'The energy depends only on the length of k, so states of equal energy sit on a circle here, and on a sphere in three dimensions.', 'Make the box bigger, and the lattice gets finer. The number of dots inside the circle then matches the area estimate better and better.']
      },
      {
        show: { type: 'sim', title: 'Filling the Fermi sea', sim: 'fermiSea', config: { N: 0, L: 1, view: 16, anim: [{ at: 0, delay: 1.2, to: { N: 110 }, dur: 6, linear: true }, { at: 1, to: { N: 300 }, dur: 5, linear: true }, { at: 2, set: { L: 2 } }, { at: 2, delay: 6.6, to: { N: 1200 }, dur: 4.5, linear: true }] } },
        say: ['Now pour in electrons. Each takes the lowest empty state, and the exclusion principle allows two per dot, one of each spin.', 'The filled region grows as a quarter disk. Its edge is called the Fermi circle, and the energy of the last electron in is the Fermi energy.', 'Now double the side of the box. The lattice gets finer, and the same electrons fill a smaller disk. Pour in four times as many, and the edge returns to where it was.', 'So the Fermi energy depends only on the density: the number of electrons per unit area here, or per unit volume in three dimensions.']
      },
      {
        section: 'The Fermi sphere',
        show: {
          type: 'eq', title: 'Counting to the Fermi sphere', size: 'sm',
          lines: [
            { tex: '\\frac18\\cdot\\frac43\\pi k_F^3 = \\frac{\\pi k_F^3}{6}', note: 'the filled region: one octant of a ball, because every component of $\\vb k$ is positive', at: 1 },
            { tex: 'N = 2 \\times \\frac{\\pi k_F^3/6}{\\pi^3/V} = \\frac{V k_F^3}{3\\pi^2}', note: 'divide by the volume per state, then double for the two spins', at: 2 },
            { tex: 'k_F = (3\\pi^2 n)^{1/3}, \\qquad n = \\frac{N}{V}', note: 'solve for the radius', at: 3, box: true }
          ]
        },
        say: ['Now count in three dimensions.', 'All three components of k are positive, so the filled region is one eighth of a ball of radius k F. Its volume is pi k F cubed over six.', 'Divide by the volume per state, pi cubed over V, and double for the two spins. That gives N, the number of electrons.', 'Solve for the radius. The Fermi wave number depends only on n, the number of electrons per unit volume.']
      },
      {
        show: {
          type: 'eq', title: 'The Fermi energy',
          lines: [
            { tex: 'E_F = \\frac{\\hbar^2k_F^2}{2m} = \\frac{\\hbar^2}{2m}\\,(3\\pi^2 n)^{2/3}', at: 1, box: true },
            { tex: 'E_F \\propto n^{2/3}', note: 'denser electrons, higher Fermi energy', at: 2 }
          ]
        },
        say: ['The Fermi energy is the energy of a state on the surface of that ball.', 'It is h-bar squared over two m, times three pi squared n, to the two thirds.', 'In words: the more tightly the electrons are packed, the higher the last ones must climb. The Fermi energy depends only on the density.'],
        hold: 1,
        ask: { q: 'Compress a metal until its conduction-electron density doubles. By what factor does the Fermi energy change?', choices: ['$2$', '$2^{2/3} \\approx 1.59$', '$\\sqrt 2 \\approx 1.41$', '$4$'], answer: 1, explain: '$E_F \\propto k_F^2 \\propto n^{2/3}$. Doubling $n$ multiplies $k_F$ by $2^{1/3}$ and $E_F$ by $2^{2/3} \\approx 1.59$.' }
      },
      {
        show: {
          type: 'canvas', title: 'Copper: a sea seven electron volts deep',
          draw(g, s) {
            const c = g.c, EF = 7.04, kT = 0.02585;
            const rows = [['n = 8.5\\times10^{28}\\ \\text{m}^{-3}', 'conduction electrons, one per atom', 0], ['k_F = 1.36\\times10^{10}\\ \\text{m}^{-1}', 'Fermi wave number', 1], ['E_F = 7.04\\ \\text{eV}', 'Fermi energy', 1], ['T_F = E_F/k_B = 8.2\\times10^{4}\\ \\text{K}', 'Fermi temperature', 2]];
            rows.forEach(([tx, lab, at], i) => {
              const a = g.alpha(s, at, 0.6), y = 205 + i * 100;
              g.tex('row' + i, tx, 100, y, { size: 30, anchor: 'w', alpha: a, color: i === 2 ? c.gold : c.fg });
              g.text(lab, 102, y + 34, { font: 'mono', size: 15, color: c.fg3, alpha: a });
            });
            const G = g.frame(650, 200, 520, 350, [0, 9], [0, 1.6]);
            const a1 = g.alpha(s, 1, 0.8);
            g.grid(G, { yticks: [0], ylabels: false, xticks: [0, 2, 4, 6, 8], font: 18, alpha: a1 });
            g.text('E (eV)', G.x + G.w, G.y + G.h + 46, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a1 });
            const gE = E => Math.sqrt(Math.max(0, E) / EF), fF = E => 1 / (Math.exp((E - EF) / kT) + 1);
            g.fn(G, gE, { color: c.fg3, width: 1.6, alpha: a1 });
            g.fn(G, E => gE(E) * fF(E), { color: c.purple, width: 2.8, fill: true, fillAlpha: 0.32 * a1, alpha: a1, n: 900 });
            g.vline(G, EF, { color: c.gold, width: 1.6, alpha: a1, y0: 0, y1: 1.08 });
            g.tex('ef', 'E_F', G.X(EF), G.Y(1.08) - 16, { size: 24, color: c.gold, alpha: a1 });
            g.text('states per unit energy, filled and empty', G.x, G.y - 16, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            g.text('filled', G.X(4.6), G.Y(0.36), { font: 'heading', size: 22, color: c.purple, align: 'center', alpha: a1 });
            g.text('empty', G.X(8.05), G.Y(0.5), { font: 'heading', size: 20, color: c.fg3, align: 'center', alpha: a1 });
            const a3 = g.alpha(s, 3, 0.6);
            if (a3 > 0) {
              const I = g.frame(G.x + 24, G.y + 14, 280, 96, [6.8, 7.3], [0, 1.15]);
              g.rect(I.x - 8, I.y - 8, I.w + 16, I.h + 34, { fill: '#131315', color: c.axis, width: 1, alpha: a3 });
              g.ctx.save(); g.ctx.globalAlpha = a3;
              g.fn(I, E => (E < EF ? 1 : 0), { color: c.fg3, width: 1.4, n: 400 });
              g.fn(I, fF, { color: c.purple, width: 2.6, n: 400 });
              g.ctx.restore();
              g.text('300 K: the edge is about 0.1 eV wide', I.x, I.y + I.h + 16, { font: 'mono', size: 13, color: c.fg2, alpha: a3 });
              g.line(I.x + I.w + 8, I.y + I.h * 0.5, G.X(EF) - 4, G.Y(0.98), { color: c.axis, width: 1, alpha: a3 });
            }
          }
        },
        say: ['Put in numbers for copper. Each atom gives one conduction electron, so n is about eight and a half times ten to the twenty-eight per cubic meter.', 'Then k F is about one point four times ten to the ten per meter, and the Fermi energy is seven electron volts. Every state below it is full.', 'Divided by Boltzmann’s constant, seven electron volts is a temperature of about eighty thousand kelvin, called the Fermi temperature.', 'Room temperature supplies only about a fortieth of an electron volt. It blurs the edge of the sea slightly and leaves the rest untouched.']
      },
      {
        section: 'Energy and pressure',
        show: {
          type: 'eq', title: 'The total energy of the sea', size: 'sm',
          lines: [
            { tex: '\\dd N = 2 \\times \\frac{\\tfrac18\\,4\\pi k^2\\,\\dd k}{\\pi^3/V} = \\frac{V k^2\\,\\dd k}{\\pi^2}', note: 'electrons in a thin shell of radius $k$ and thickness $\\dd k$', at: 1 },
            { tex: 'E_{\\text{tot}} = \\int_0^{k_F}\\frac{\\hbar^2k^2}{2m}\\cdot\\frac{Vk^2\\,\\dd k}{\\pi^2} = \\frac{\\hbar^2V}{2\\pi^2 m}\\int_0^{k_F}k^4\\,\\dd k = \\frac{\\hbar^2Vk_F^5}{10\\pi^2m}', note: 'energy per electron, times the number in each shell', at: 2, size: 26 },
            { tex: '\\frac{E_{\\text{tot}}}{N} = \\frac{\\hbar^2Vk_F^5}{10\\pi^2m}\\cdot\\frac{3\\pi^2}{Vk_F^3} = \\frac35\\cdot\\frac{\\hbar^2k_F^2}{2m}', note: 'divide by $N = Vk_F^3/3\\pi^2$', at: 3 },
            { tex: 'E_{\\text{tot}} = \\frac35\\,NE_F', at: 4, box: true }
          ]
        },
        say: ['To find the total energy, add up every occupied state, one thin shell at a time.', 'A shell of radius k and thickness d k fills one eighth of four pi k squared d k of k-space. Divide by pi cubed over V, and double for spin.', 'Each electron in the shell has energy h-bar squared k squared over two m. Multiply and integrate. The integral is just k to the fourth, which gives k F to the fifth over five.', 'Divide by N, which is V k F cubed over three pi squared. The volumes and the factors of pi cancel.', 'So the average electron carries three fifths of the Fermi energy. In copper that is about four point two electron volts of kinetic energy per electron, at absolute zero.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Degeneracy pressure', size: 'sm',
          lines: [
            { tex: 'E_{\\text{tot}} = \\frac{\\hbar^2\\,(3\\pi^2N)^{5/3}}{10\\pi^2m}\\,V^{-2/3}', note: 'substitute $k_F = (3\\pi^2N/V)^{1/3}$: at fixed $N$, a smaller box means a higher energy', at: 1 },
            { tex: 'P = -\\pdv{E_{\\text{tot}}}{V} = \\frac23\\cdot\\frac{E_{\\text{tot}}}{V}', note: 'the work to shrink the box by $\\dd V$ is $P\\,\\dd V$; and $\\dv{}{V}V^{-2/3} = -\\tfrac23V^{-5/3}$', at: 2 },
            { tex: 'P = \\frac23\\cdot\\frac{\\tfrac35NE_F}{V} = \\frac25\\,nE_F', at: 3, box: true },
            { tex: 'P_{\\text{Cu}} \\approx 3.8\\times10^{10}\\ \\text{Pa} \\approx 3.8\\times10^{5}\\ \\text{atm}', at: 4 }
          ]
        },
        say: ['Now squeeze the box.', 'Write the total energy in terms of the volume. At fixed N it goes as V to the minus two thirds: squeeze the box, every allowed k grows, and the energy rises.', 'Anything whose energy rises when you compress it pushes back. Shrinking the box by d V takes work P d V, so the pressure is minus the derivative of the energy: two thirds of the energy per unit volume.', 'With the total energy from the last step, the pressure is two fifths of n times E F.', 'For copper that is nearly four hundred thousand atmospheres. It needs no heat and no repulsion between the electrons. It comes from the exclusion principle alone.']
      },
      {
        show: {
          type: 'canvas', title: 'Squeezing the sea',
          draw(g, s) {
            const c = g.c, U5 = X(), sc = 1 + 0.2 * Math.sin(0.8 * s.T);
            const cx = 250, cy = 400, side = 210 * sc;
            g.text('the box', cx, 205, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            g.rect(cx - side / 2, cy - side / 2, side, side, { color: c.fg2, width: 3 });
            for (let i = 0; i < 26; i++) {
              const u = 0.5 + 0.43 * Math.sin(1.7 * s.T * (0.6 + 0.37 * ((i * 7) % 5)) + i * 2.1), v = 0.5 + 0.43 * Math.sin(1.3 * s.T * (0.5 + 0.29 * ((i * 3) % 7)) + i * 1.3);
              g.dot(cx - side / 2 + u * side, cy - side / 2 + v * side, { r: 4, color: c.purple });
            }
            const F = g.frame(470, 250, 300, 300, [0, 8], [0, 8]);
            g.text('k-space (a slice)', F.x + F.w / 2, 205, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            kAxes(g, F);
            U5.drawSea(g.ctx, F, { N: 60, L: sc, c: c, stage: true, circle: true });
            const V = sc * sc * sc, G = g.frame(880, 250, 300, 300, [0.4, 1.9], [0, 1.9]);
            g.text('total energy against V', G.x + G.w / 2, 205, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            g.grid(G, { yticks: [0], ylabels: false, xticks: false, font: 16 });
            g.line(G.x, G.y, G.x, G.y + G.h, { color: c.axis, width: 1.5 });
            g.fn(G, v => Math.pow(v, -2 / 3), { from: 0.42, to: 1.9, color: c.purple, width: 3 });
            const E = Math.pow(V, -2 / 3), sl = -2 / 3 * E / V, dv = 0.3;
            const a1 = g.alpha(s, 1, 0.6);
            g.line(G.X(V - dv), G.Y(E - sl * dv), G.X(V + dv), G.Y(E + sl * dv), { color: c.gold, width: 2.5, alpha: a1 });
            g.dot(G.X(V), G.Y(E), { r: 8, color: c.gold });
            g.tex('slope', '\\text{slope} = -P', G.X(1.35), G.Y(1.45), { size: 24, color: c.gold, alpha: a1 });
            g.text('V', G.x + G.w, G.y + G.h + 22, { font: 'mono', size: 18, color: c.fg3, align: 'right' });
            g.text('E', G.x - 16, G.y + 8, { font: 'mono', size: 18, color: c.fg3, align: 'right' });
          }
        },
        say: ['Watch it happen. As the box shrinks, the lattice of allowed k spreads out, the Fermi circle grows, and the total energy climbs this curve.', 'The slope of the curve is minus the pressure. It never reaches zero at any finite volume, so a Fermi gas always pushes outward.']
      },
      {
        show: {
          type: 'canvas', title: 'What holds up a white dwarf',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            const ctx = g.ctx;
            ctx.save(); ctx.beginPath(); ctx.rect(72, 120, 1136, 540); ctx.clip();
            g.circle(170, 420, 330, { color: c.gold, width: 2.5, alpha: 0.85 * a0 });
            ctx.restore();
            g.text('the Sun, for scale', 170, 420, { font: 'mono', size: 17, color: c.gold, align: 'center', alpha: a0 });
            g.dot(560, 420, { r: 3.3, color: c.fg, alpha: a0 });
            g.text('to scale', 560, 452, { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: a0 });
            g.line(568, 418, 708, 404, { color: c.axis, width: 1.2, alpha: a0 });
            const coll = a2 > 0 ? g.U.easeInOut((s.T - s.cues[2] - 2.8) / 3.5) : 0;
            const R = 120 * (1 - 0.7 * coll), cx = 840, cy = 400;
            g.circle(cx, cy, R, { fill: '#1C1C21', color: c.fg2, width: 2.5, alpha: a0 });
            g.text('white dwarf, magnified', cx, cy - 196, { font: 'mono', size: 16, color: c.fg2, align: 'center', alpha: a0 });
            for (let k = 0; k < 8; k++) {
              const th = k * PI / 4 + PI / 8, ux = Math.cos(th), uy = Math.sin(th), lenG = 40 * (1 + 0.8 * coll), lenP = 40 * (1 - 0.75 * coll);
              g.arrow(cx + ux * (R + 52), cy + uy * (R + 52), cx + ux * (R + 52 - lenG), cy + uy * (R + 52 - lenG), { color: c.gold, width: 3, head: 11, alpha: a1 });
              if (lenP > 16 && R > 70) g.arrow(cx + ux * (R - 46), cy + uy * (R - 46), cx + ux * (R - 46 + lenP), cy + uy * (R - 46 + lenP), { color: c.purple, width: 3, head: 11, alpha: a1 * g.clamp((R - 70) / 20, 0, 1) });
            }
            g.text('gravity', cx + 150, cy - 140, { font: 'mono', size: 16, color: c.gold, alpha: a1 });
            g.text('degeneracy pressure', cx + 150, cy - 116, { font: 'mono', size: 16, color: c.purple, alpha: a1 });
            g.md('wd0', 'about $1$ solar mass, radius about $7000$ km', cx, 600, { size: 22, color: c.fg2, alpha: a0 * (1 - a1) });
            g.md('wd1', 'electron density $\\approx 4\\times10^{35}\\ \\text{m}^{-3}$, five million times copper’s', cx, 600, { size: 22, color: c.fg2, alpha: a1 * (1 - a2) });
            g.md('wd2', 'above about $1.4$ solar masses, gravity wins', cx, 600, { size: 24, color: c.coral, alpha: a2 });
          }
        },
        say: ['The same pressure holds up dead stars. A white dwarf packs about the mass of the Sun into a ball the size of the Earth.', 'Its electrons are a Fermi gas millions of times denser than copper’s, and their degeneracy pressure balances gravity.', 'Above about one point four solar masses, the Chandrasekhar limit, the fastest electrons approach the speed of light, the pressure cannot keep up, and the star collapses further.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The allowed wave vectors of a box form a lattice, one state per $\\pi^3/V$ of k-space: counting states means measuring volume.',
            'Filling two electrons per state builds the Fermi sphere: $k_F = (3\\pi^2 n)^{1/3}$ and $E_F = \\hbar^2k_F^2/2m$, set by the density alone.',
            'For copper $E_F = 7.0$ eV, far above room temperature’s $0.026$ eV: the sea sits almost exactly in its ground state.',
            'The total energy $\\tfrac35 NE_F$ grows as $V^{-2/3}$, so the gas pushes back with $P = \\tfrac25 nE_F$, even at absolute zero.'
          ]
        },
        say: ['To recap.', 'The allowed wave vectors of a box form a lattice, and for a big box, counting states means measuring a volume in k-space.', 'Filling the lattice two electrons at a time builds a Fermi sphere, whose radius and energy depend only on the density.', 'For a metal like copper the Fermi energy is several electron volts, so at room temperature the sea sits almost exactly in its ground state.', 'And because its energy rises as the box shrinks, the electron gas pushes back with an enormous degeneracy pressure. Next: what the ions of a crystal do to these electrons.']
      }
    ],
    explore: [
      {
        sim: 'fermiSea', title: 'Filling the Fermi sea',
        config: { N: 60 },
        intro: 'Electrons in a square box of side $L$, two per spatial state, filled in order of energy. Wave vectors are in units of $\\pi/L_0$ and energies in units of $\\varepsilon_0 = \\hbar^2\\pi^2/2mL_0^2$, so the state $(n_x, n_y)$ has $E = (n_x^2 + n_y^2)\\,\\varepsilon_0\\,(L_0/L)^2$. The right panel counts the electrons that fit below each energy, against the estimate from the area of the quarter disk.',
        tasks: [
          'Set $N = 6$: the first three dots are full. Predict the energy, in units of $\\varepsilon_0$, of the seventh electron and which dot it takes. Then set $N = 7$ and read $E_F$ (last one in).',
          'With $N = 300$, press **Pour from empty** and watch the filled region grow. Compare $E_F$ from the last electron with the area count. Which is larger, and why? Repeat at $N = 30$ and $N = 600$ and compare the relative gap.',
          'At large $N$, read $\\langle E\\rangle/E_F$. Explain why it tends to $\\tfrac12$ in two dimensions, using the straight-line shape of the count in the right panel. The cube readout heads for $\\tfrac35$ instead, as in the lecture. What changes in three dimensions?',
          'Set $N = 150$ and note $E_F$. Predict the factor by which it changes when the box side becomes $2L_0$, and check. Then find the $N$ that restores the original Fermi energy.'
        ]
      }
    ],
    examples: [
      {
        title: 'A Fermi sea in a harmonic trap',
        prompt: 'Cold-atom experiments hold fermions in harmonic traps rather than boxes. Take $N = 1.0\\times10^5$ potassium-40 atoms, all in the same spin state, in an isotropic trap with $f = \\omega/2\\pi = 100$ Hz, and ignore their interactions. Estimate the Fermi energy, measured from the bottom of the trap, as a temperature $T_F = E_F/k_B$, and estimate the radius of the cloud. Use $h = 6.626\\times10^{-34}$ J·s, $k_B = 1.381\\times10^{-23}$ J/K, and $m = 6.64\\times10^{-26}$ kg.',
        steps: [
          '**The levels.** The trap is a three-dimensional oscillator, with $E = (n_x + n_y + n_z + \\tfrac32)\\hbar\\omega$. The level with $n = n_x + n_y + n_z$ holds $(n + 1)(n + 2)/2$ states, and each takes one atom, because all the spins are the same.',
          '**Count to the top.** Levels $0$ through $n$ hold $\\tfrac{(n + 1)(n + 2)(n + 3)}{6} \\approx \\tfrac{n^3}{6}$ states in all. Filling them with $N$ atoms gives $n_F \\approx (6N)^{1/3} = (6.0\\times10^5)^{1/3} = 84$.',
          '**Fermi energy.** $E_F \\approx n_F\\hbar\\omega = 84\\,hf = 84(6.626\\times10^{-34}\\ \\text{J·s})(100\\ \\text{s}^{-1}) = 5.6\\times10^{-30}$ J.',
          '**As a temperature.** $T_F = E_F/k_B = 4.0\\times10^{-7}$ K, about 400 nK. Counting exactly puts the last atoms in level $n = 83$, at $84.5\\,\\hbar\\omega$ above the bottom of the trap, so the estimate is good to a fraction of a percent.',
          '**Size of the cloud.** The most energetic atoms reach the radius where $\\tfrac12m\\omega^2R_F^2 = E_F$, so $R_F = \\sqrt{2E_F/m\\omega^2} = \\sqrt{\\dfrac{2(5.6\\times10^{-30})}{(6.64\\times10^{-26})(628.3)^2}}$ m $= 21\\ \\mu$m.',
          '**Compare with the box.** In a box the Fermi energy is set by the density, $E_F \\propto n^{2/3}$. In the trap it is set by the number, $E_F \\approx \\hbar\\omega(6N)^{1/3}$, because the number of oscillator states below $E$ grows like $E^3$ rather than $E^{3/2}$. A thousand times more atoms raise $E_F$ only tenfold.'
        ],
        takeaway: 'To find a Fermi energy, count states up to the energy that holds all the particles. The count depends on the confinement: in a box the number of states below $E$ grows like $VE^{3/2}$, in a harmonic trap like $(E/\\hbar\\omega)^3/6$.'
      },
      {
        title: 'When does a metal particle stop acting like a metal?',
        prompt: 'A gold nanoparticle is a sphere $3.0$ nm across. Gold has one conduction electron per atom and $n = 5.9\\times10^{28}\\ \\text{m}^{-3}$. (a) How many conduction electrons does the particle hold, and what is its Fermi energy? (b) Estimate the spacing between neighboring single-electron levels near $E_F$, and compare it with $k_BT = 26$ meV at room temperature. Use $\\hbar^2/2m = 0.0381$ eV·nm².',
        steps: [
          '**Count the electrons.** $N = n\\cdot\\tfrac43\\pi r^3 = (5.9\\times10^{28})\\cdot\\tfrac43\\pi\\,(1.5\\times10^{-9})^3 \\approx 830$.',
          '**Fermi wave number.** It depends only on the density, so it is the bulk value: $k_F = (3\\pi^2 n)^{1/3} = 1.20\\times10^{10}\\ \\text{m}^{-1} = 12.0\\ \\text{nm}^{-1}$.',
          '**Fermi energy.** $E_F = \\tfrac{\\hbar^2}{2m}k_F^2 = (0.0381\\ \\text{eV·nm}^2)(12.0\\ \\text{nm}^{-1})^2 = 5.5$ eV.',
          '**How fast states pile up.** The number of electron places below $E$ grows like $E^{3/2}$: $N(E) = N\\,(E/E_F)^{3/2}$. Its derivative at the top is $\\dv{N}{E} = \\dfrac{3N}{2E_F}$.',
          '**Level spacing.** Each spatial level holds two electrons, so for an irregular particle with no repeated levels, neighboring levels are $\\delta = 2\\Big/\\dv{N}{E} = \\dfrac{4E_F}{3N} = \\dfrac{4(5.5\\ \\text{eV})}{3(830)} \\approx 9$ meV apart.',
          '**Compare.** Room temperature, $26$ meV, is only three times larger, so the levels are just beginning to matter. Halve the diameter and $N$ drops to about 100, giving $\\delta \\approx 70$ meV, well above $k_BT$: such a cluster behaves more like a molecule than a piece of metal.'
        ],
        takeaway: 'Near the Fermi energy the levels are about $4E_F/3N$ apart. Once that spacing exceeds $k_BT$, the discreteness of the box shows up in the physics.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Below half', prompt: 'In a three-dimensional free electron gas at absolute zero, what fraction of the electrons have kinetic energy below $\\tfrac12E_F$?', answer: 0.35355, tol: 0.01, hints: ['The number of electrons with wave number below $k$ grows like $k^3$, and $E \\propto k^2$. So the number below $E$ grows like $E^{3/2}$.'], solution: 'The electrons below energy $E$ fill a ball of radius $k \\propto E^{1/2}$, so their number is proportional to $k^3 \\propto E^{3/2}$. The fraction below $\\tfrac12E_F$ is $\\big(\\tfrac12\\big)^{3/2} = 0.354$. Almost two thirds of the electrons sit in the top half of the energy range, because the number of states grows with energy.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Density', prompt: 'A metal is squeezed until its conduction-electron density is eight times larger than before. By what factor does its Fermi energy grow?', answer: 4, tol: 0.001, hints: ['$E_F \\propto n^{2/3}$.'], solution: '$E_F \\propto n^{2/3}$, so the factor is $8^{2/3} = (8^{1/3})^2 = 2^2 = 4$. Squeezing to an eighth of the volume halves every side of the box, and confinement energies grow as one over the side squared.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Who can respond', prompt: 'At room temperature, a small electric field pushes on the conduction electrons of copper. Which electrons can actually change their state in response?', choices: ['All of them equally', 'Only those within a few $k_BT$ of the Fermi energy', 'Only those near the bottom of the sea, at the lowest energies', 'None, because every state is full'], answer: 1, why: ['An electron deep in the sea has every nearby state already occupied.', 'Correct: only near the top are there empty states close by in energy.', 'These are the most firmly blocked of all.', 'The states above $E_F$ are empty, so electrons near the top can move into them.'], hints: ['An electron can only move into an empty state. Where are the empty states?'], solution: 'By the exclusion principle an electron can change its state only by moving into an empty one. Deep in the sea, every nearby state is taken. Only electrons within about $k_BT$, a fortieth of an electron volt, of the top have empty states close by. This is why a metal’s electrons contribute so little to its heat capacity, and why its properties are set by the states near $E_F$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'Heading for a wall', prompt: 'At absolute zero the electron velocities fill a ball of radius $v_F$ uniformly. Consider only the electrons moving toward one face of the box, those with $v_x > 0$. What is their average $v_x$, as a fraction of $v_F$?', answer: 0.375, tol: 0.01, hints: ['These electrons fill half of the ball, a volume $\\tfrac23\\pi v_F^3$ of velocity space. Average $v_x$ over that half ball.', 'Use spherical coordinates in velocity space with the polar axis along $x$ (Lesson M6.2): $v_x = v\\cos\\theta$, the volume element is $v^2\\sin\\theta\\,\\dd v\\,\\dd\\theta\\,\\dd\\phi$, and the half ball has $0 \\le \\theta \\le \\pi/2$.'], solution: '$\\displaystyle\\int v_x\\,\\dd^3v = \\int_0^{v_F}v^3\\,\\dd v\\int_0^{\\pi/2}\\cos\\theta\\sin\\theta\\,\\dd\\theta\\int_0^{2\\pi}\\dd\\phi = \\frac{v_F^4}{4}\\cdot\\frac12\\cdot 2\\pi = \\frac{\\pi v_F^4}{4}$. Dividing by the half-ball volume $\\tfrac23\\pi v_F^3$ gives $\\langle v_x\\rangle = \\tfrac38v_F = 0.375\\,v_F$. Half the electrons head toward the face, so the number striking each unit area of it per second is $\\tfrac12 n\\cdot\\tfrac38v_F = \\tfrac{3}{16}nv_F$. For copper, with $v_F = 1.57\\times10^6$ m/s, that is about $2.5\\times10^{34}$ electrons per square meter per second. The surface turns nearly all of them back, because leaving the metal costs several more electron volts.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'Six spin states', prompt: 'Ytterbium-173 atoms are fermions with six internal spin states. In a cold gas of them that does not interact, with all six states equally populated, the total density is $n$ atoms per unit volume. Following the lecture’s count, find the Fermi energy. Enter it in terms of `hbar`, `n`, and `m`.', answer: 'hbar^2*(pi^2*n)^(2/3)/(2*m)', vars: { hbar: [0.5, 2], n: [0.5, 3], m: [0.5, 3] }, placeholder: 'hbar^2*...', hints: ['Each spatial state, one dot of the k-space lattice, can now hold six atoms, one per spin state.', 'Replace the factor 2 in $N = 2\\times\\dfrac{\\pi k_F^3/6}{\\pi^3/V}$ by 6, solve for $k_F$, then use $E_F = \\hbar^2k_F^2/2m$.'], solution: 'With six atoms per spatial state, $N = 6\\times\\dfrac{\\pi k_F^3/6}{\\pi^3/V} = \\dfrac{Vk_F^3}{\\pi^2}$, so $k_F = (\\pi^2 n)^{1/3}$ and $E_F = \\dfrac{\\hbar^2}{2m}(\\pi^2 n)^{2/3}$. Compared with spin one half at the same total density, $k_F$ is smaller by a factor $3^{1/3}$ and $E_F$ by $3^{2/3} = 2.08$: with more spin states, each spatial state holds more atoms, and the sea is shallower. In general, $g$ spin states give $k_F = (6\\pi^2 n/g)^{1/3}$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'One spin state', prompt: 'Suppose a strong magnetic field forced every conduction electron of a metal into the same spin state, with the density unchanged. By what factor would the Fermi energy change?', answer: 1.5874, tol: 0.01, hints: ['With one spin state per spatial state, $N = \\dfrac{\\pi k_F^3/6}{\\pi^3/V}$: no factor of 2.'], solution: 'Without the factor of 2, $N = Vk_F^3/6\\pi^2$, so $k_F = (6\\pi^2n)^{1/3}$, larger by $2^{1/3}$. The Fermi energy grows by $2^{2/3} = 1.59$: each spatial state now holds one electron instead of two, so the same electrons must fill twice as many states and reach higher $k$. This kinetic cost is one reason most metals do not magnetize on their own. In iron, cobalt, and nickel, electrons in narrow $d$ bands pay a much smaller kinetic cost, and the repulsion they save by aligning their spins, the same exchange effect as in Hund’s rule, outweighs it, so a fraction of their spins line up.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'States near the top', prompt: 'A cube of copper has a volume of $1.0$ mm³. Copper has $n = 8.5\\times10^{28}\\ \\text{m}^{-3}$ and $E_F = 7.04$ eV. How many electron states (counting both spins) lie within $1.0$ meV below the Fermi energy? Give the number.', answer: 1.81e16, tol: 0.02, hints: ['The number of electron places below $E$ is $N(E) = N\\,(E/E_F)^{3/2}$, where $N$ is the total number of electrons.', 'Near the top, the number in a small window $\\Delta E$ is $\\dv{N}{E}\\Delta E$, with $\\dv{N}{E} = \\dfrac{3N}{2E_F}$.'], solution: 'The cube holds $N = nV = (8.5\\times10^{28})(1.0\\times10^{-9}) = 8.5\\times10^{19}$ electrons. Differentiating $N(E) = N(E/E_F)^{3/2}$ gives $\\dv{N}{E} = \\dfrac{3N}{2E_F}$ at the top, so a window of $1.0$ meV holds $\\dfrac{3(8.5\\times10^{19})}{2(7.04\\ \\text{eV})}(0.0010\\ \\text{eV}) = 1.8\\times10^{16}$ states. Enormous, yet only one electron in five thousand: room temperature, at 26 meV, stirs only a thin skin of the sea.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'The top half', prompt: 'Sort the electrons of a three-dimensional Fermi sea by energy and split them into two equal halves. What fraction of the total kinetic energy does the more energetic half carry?', answer: 0.68502, tol: 0.01, hints: ['The lower half fills energies up to $E_{1/2}$, where $(E_{1/2}/E_F)^{3/2} = \\tfrac12$.', 'The energy of all electrons below $E$ grows like $E^{5/2}$, because $\\int_0^E E\'\\sqrt{E\'}\\,\\dd E\' \\propto E^{5/2}$.'], solution: 'The lower half fills energies up to $E_{1/2} = 2^{-2/3}E_F$. The number of states per unit energy grows like $\\sqrt E$, so the energy of all electrons below $E$ grows like $\\int_0^E E\'\\sqrt{E\'}\\,\\dd E\' \\propto E^{5/2}$. The lower half therefore carries $(E_{1/2}/E_F)^{5/2} = 2^{-5/3} = 0.315$ of the total, and the upper half carries $1 - 0.315 = 0.685$. Two thirds of the energy sits in the fastest half of the electrons.' }
    ],
    keyIdeas: [
      'The allowed wave vectors of a large box form a lattice with one state per $\\pi^3/V$ of k-space, so counting states amounts to measuring volume.',
      'Filling two electrons per state in order of energy fills an octant of a ball of radius $k_F = (3\\pi^2 n)^{1/3}$, and $E_F = \\hbar^2k_F^2/2m$ depends only on the density.',
      'For a metal, $E_F$ is several electron volts, so room temperature only blurs the edge of the sea: the electrons sit almost exactly in their many-particle ground state.',
      'The ground-state energy $\\tfrac35 NE_F$ grows as $V^{-2/3}$, giving a degeneracy pressure $\\tfrac25 nE_F$ that needs neither heat nor repulsion. The same pressure supports white dwarf stars, up to about $1.4$ solar masses.'
    ],
    equations: [
      { label: 'Volume per state', tex: '\\frac{\\pi^3}{V}\\quad\\text{in k-space}' },
      { label: 'Fermi wave number', tex: 'k_F = (3\\pi^2 n)^{1/3}' },
      { label: 'Fermi energy', tex: 'E_F = \\frac{\\hbar^2 k_F^2}{2m} = \\frac{\\hbar^2}{2m}\\,(3\\pi^2 n)^{2/3}' },
      { label: 'Total energy', tex: 'E_{\\text{tot}} = \\tfrac35\\,N E_F' },
      { label: 'Degeneracy pressure', tex: 'P = \\frac23\\,\\frac{E_{\\text{tot}}}{V} = \\frac25\\,n E_F' }
    ],
    terms: [
      { term: 'Free electron gas', def: 'A model of a metal’s conduction electrons as noninteracting fermions in a box, ignoring the ions except for the walls they create.' },
      { term: 'k-space', def: 'The space of wave vectors $\\vb k$. The allowed wave vectors of a box form a lattice in it, with one state per volume $\\pi^3/V$.' },
      { term: 'Fermi sphere', def: 'The ball of occupied wave vectors, of radius $k_F$, in the ground state of a free Fermi gas. Its surface is the Fermi surface.' },
      { term: 'Fermi energy', def: 'The energy $E_F = \\hbar^2k_F^2/2m$ of the highest occupied state at absolute zero; about $7$ eV for copper.' },
      { term: 'Fermi temperature', def: 'The temperature $T_F = E_F/k_B$ at which thermal energy would match the Fermi energy; about $8\\times10^4$ K for copper.' },
      { term: 'Degeneracy pressure', def: 'The pressure $P = \\tfrac25 nE_F$ of a Fermi gas at absolute zero, produced by the exclusion principle forcing particles into high-momentum states.' }
    ],
    further: [
      'N. W. Ashcroft and N. D. Mermin, *Solid State Physics*, chapters 1 and 2, compare the free-electron model with measured metals in detail.',
      'Lesson 5.6 adds what this model ignores, the periodic pull of the ions, starting from its symmetry.'
    ]
  });

  // =====================================================================================
  // 5.6  Bloch's theorem
  // =====================================================================================
  QM.lesson({
    id: 'q5l6',
    title: 'Bloch’s theorem',
    hook: 'In a periodic potential every state is a plane wave times a periodic function.',
    objectives: [
      'Show that a shift by one cell commutes with the Hamiltonian of a periodic potential, and use this to prove Bloch’s theorem, $\\psi(x + a) = e^{iKa}\\psi(x)$.',
      'Write a Bloch state as a plane wave times a periodic function, $\\psi = e^{iKx}u(x)$, and explain why $K$ is defined only up to multiples of $2\\pi/a$.',
      'Count the allowed values of $K$ for a ring of $N$ cells, and connect each one to a phase per cell.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.6', title: 'Bloch’s theorem', sub: 'Translation symmetry, Bloch waves, and counting the states of a crystal' },
        say: ['The free electron gas ignored the ions of the metal. Yet copper conducts electricity extremely well and diamond hardly at all, and the free gas cannot tell them apart.', 'The difference lies in the periodic pull of the ions. This lesson finds what a repeating potential does to every wave function, using symmetry alone.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A potential that repeats', 'An operator that shifts by one cell', 'Bloch’s theorem: one cell later, only a phase', 'A plane wave times a periodic function', 'Counting the states of a ring of $N$ cells'] },
        say: ['Here is the plan.', 'First, a potential that repeats from cell to cell, like the pull of the ions in a crystal.', 'Then an operator that shifts a function by one cell, and why it commutes with the Hamiltonian.', 'That leads to Bloch’s theorem: one cell later, a stationary state changes only by a phase.', 'We rewrite the theorem as a plane wave times a periodic function.', 'And we count how many distinct states a crystal of N cells allows.'],
        hold: 1
      },
      {
        section: 'A repeating potential',
        show: {
          type: 'canvas', title: 'A potential that repeats',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 240, 1020, 290, [-0.5, 6.5], [-0.15, 1.5]);
            const u = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1] - 0.4) / 2.4) : 0;
            const wd = g.lerp(0.2, 0.022, u), ht = 0.22 / wd;
            const xs = [], Vs = [];
            for (let i = 0; i <= 1400; i++) { const x = -0.5 + 7 * i / 1400; let v = 0; for (let j = 0; j <= 6; j++) v += ht * Math.exp(-(x - j) * (x - j) / (2 * wd * wd)); xs.push(x); Vs.push(v); }
            const a0 = g.alpha(s, 0, 0.6);
            g.ctx.save(); g.ctx.globalAlpha = a0; g.potential(F, xs, Vs, { alpha: 0.8 }); g.ctx.restore();
            for (let j = 0; j <= 6; j++) g.text(j === 0 ? '0' : j === 1 ? 'a' : j + 'a', F.X(j), F.y + F.h + 24, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a0 });
            if (a0 > 0) { g.arrow(F.X(2), F.y + F.h + 52, F.X(3), F.y + F.h + 52, { color: c.gold, width: 2.5, head: 12, alpha: a0 }); g.text('one cell, length a', F.X(2.5), F.y + F.h + 78, { font: 'mono', size: 16, color: c.gold, align: 'center', alpha: a0 }); }
            g.tex('per', 'V(x + a) = V(x)', 640, 180, { size: 34, alpha: a0 });
            g.md('cap', 'For pictures: the simplest repeating potential, a row of narrow spikes (solved in Lesson 5.7).', 640, 660, { size: 22, color: c.fg2, alpha: g.alpha(s, 1) });
          }
        },
        say: ['In a crystal, the ions sit in a regular row with spacing a. An electron feels a pull that repeats from cell to cell: V of x plus a equals V of x.', 'Whatever the shape within one cell, only the repetition matters in this lesson. For pictures we use the simplest repeating potential, a row of narrow spikes, which the next lesson solves exactly.']
      },
      {
        section: 'Shifting by one cell',
        show: {
          type: 'eq', title: 'An operator that shifts by one cell', size: 'sm',
          lines: [
            { tex: '\\op T\\,f(x) = f(x + a)', note: 'the shift operator: the same graph, slid one cell to the left', at: 1 },
            { tex: '\\op T\\big[\\Ham\\psi\\big](x) = -\\frac{\\hbar^2}{2m}\\,\\psi\'\'(x + a) + V(x + a)\\,\\psi(x + a)', note: 'apply $\\Ham$ first, then shift: everything is evaluated at $x + a$', at: 2 },
            { tex: '= -\\frac{\\hbar^2}{2m}\\,\\psi\'\'(x + a) + V(x)\\,\\psi(x + a) = \\Ham\\big[\\op T\\psi\\big](x)', note: 'use $V(x + a) = V(x)$; by the chain rule, the second derivative of $\\psi(x + a)$ is $\\psi\'\'(x + a)$', at: 3 },
            { tex: '\\op T\\Ham = \\Ham\\op T, \\qquad \\comm{\\Ham}{\\op T} = 0', at: 4, box: true }
          ]
        },
        say: ['The key tool is an operator, T, that shifts a function by one cell.', 'T takes any function f and returns f of x plus a: the same graph, slid one cell to the left.', 'Apply the Hamiltonian first, then shift. Every term is now evaluated at x plus a, including the potential.', 'But V of x plus a is V of x, and by the chain rule, the second derivative of psi of x plus a is psi double prime at x plus a. So the result is H acting on the shifted function.', 'Shifting then applying H gives the same as applying H then shifting. In words: T commutes with the Hamiltonian, because the potential repeats.'],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'Shared eigenstates',
          lines: [
            { tex: '\\Ham\\big(\\op T\\psi\\big) = \\op T\\big(\\Ham\\psi\\big) = E\\,\\op T\\psi', note: 'if $\\Ham\\psi = E\\psi$, the shifted state is a stationary state with the same energy', at: 0 },
            { tex: '\\comm{\\Ham}{\\op T} = 0 \\quad\\Rightarrow\\quad \\text{a shared set of eigenstates}', note: 'Lesson 3.12; $\\op T$ is not Hermitian, but it keeps every length fixed, and the argument still works', at: 1 },
            { tex: '\\Ham\\psi = E\\,\\psi, \\qquad \\op T\\psi = \\lambda\\,\\psi', at: 2 },
            { tex: '\\psi(x + a) = \\lambda\\,\\psi(x)', note: 'what $\\op T\\psi = \\lambda\\psi$ says', at: 3, box: true }
          ]
        },
        say: ['Take a stationary state psi, with energy E, and shift it. Because T and H commute, H acting on T psi gives E times T psi: the shifted state is a stationary state with the same energy.', 'That is the situation of Lesson 3.12, where operators that commute were shown to share a set of eigenstates. T is not Hermitian, but it keeps the length of every function fixed, and the same argument works.', 'So we can choose every stationary state to be an eigenstate of T as well, with some eigenvalue lambda.', 'Written out, that says psi of x plus a equals lambda times psi of x. One cell later, the state is the same function times a constant.']
      },
      {
        show: {
          type: 'canvas', title: 'How big can λ be?',
          draw(g, s) {
            const c = g.c;
            g.tex('rule', '\\psi(x + na) = \\lambda^n\\,\\psi(x)', 640, 172, { size: 32, alpha: g.alpha(s, 0) });
            const shape = x => 0.6 + 0.4 * Math.cos(2 * PI * x);
            const rows = [
              { lam: 1.25, col: c.coral, lab: '|λ| > 1', note: 'grows without limit to the right', at: 1, y: 250 },
              { lam: 0.8, col: c.sky, lab: '|λ| < 1', note: 'grows without limit to the left', at: 2, y: 385 },
              { lam: 1.0, col: c.teal, lab: '|λ| = 1', note: 'the same size in every cell', at: 3, y: 520 }];
            rows.forEach((r, i) => {
              const a = g.alpha(s, r.at, 0.6);
              if (a <= 0) return;
              const mx = Math.max(Math.pow(r.lam, 6), Math.pow(r.lam, -6));
              const F = g.frame(250, r.y - 40, 720, 100, [-6, 6], [0, 1.08]);
              g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.2, alpha: a });
              const up = g.U.easeInOut((s.T - (s.cues[r.at] || 0)) / 1.6);
              g.fn(F, x => Math.pow(r.lam, x) * shape(x) / mx, { color: r.col, width: 2.5, fill: true, fillAlpha: 0.25, upto: up, alpha: a, n: 700 });
              g.text(r.lab, F.x - 30, F.Y(0.45), { font: 'mono', size: 22, color: r.col, align: 'right', alpha: a });
              g.text(r.note, F.x + F.w + 20, F.Y(0.45), { font: 'body', size: 18, color: c.fg2, alpha: a });
            });
            g.md('only', 'Only $|\\lambda| = 1$ describes a state spread through a long crystal.', 640, 655, { size: 24, color: c.teal, alpha: g.alpha(s, 3) });
          }
        },
        say: ['How big can lambda be? Shift by n cells, and the state picks up lambda to the n.', 'If the size of lambda were bigger than one, psi would grow by that factor at every cell, without limit, toward one end of the crystal.', 'If it were smaller than one, psi would blow up toward the other end instead.', 'A crystal holds an astronomical number of cells, so neither can be a physical state. The size of lambda must be exactly one.']
      },
      {
        section: 'Bloch’s theorem',
        show: {
          type: 'eq', title: 'Bloch’s theorem',
          lines: [
            { tex: '|\\lambda| = 1 \\quad\\Rightarrow\\quad \\lambda = e^{iKa}, \\qquad K\\ \\text{real}', note: 'a complex number of size one is a pure phase (Lesson M1.3)', at: 0 },
            { tex: '\\psi(x + a) = e^{iKa}\\,\\psi(x)', at: 1, box: true, size: 44 },
            { tex: '|\\psi(x + a)|^2 = |\\psi(x)|^2', note: 'the phase drops out of the density', at: 2 }
          ]
        },
        say: ['A complex number of size one is a pure phase, e to the i theta, as in Lesson M1.3. Write the angle as K times a, with K a real number.', 'That is Bloch’s theorem: in a periodic potential, every stationary state can be chosen so that moving one cell multiplies it by the phase e to the i K a. K is called the Bloch wave number.', 'The phase drops out of the squared size. In words: the probability density repeats exactly from cell to cell, even though the wave function itself does not.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'A plane wave times a periodic function', size: 'sm',
          lines: [
            { tex: 'u(x) \\equiv e^{-iKx}\\,\\psi(x)', note: 'define $u$ by peeling a plane wave off $\\psi$', at: 1 },
            { tex: 'u(x + a) = e^{-iK(x + a)}\\,\\psi(x + a) = e^{-iKx}\\,e^{-iKa}\\,e^{iKa}\\,\\psi(x)', note: 'substitute $x + a$, then use Bloch’s theorem', at: 2 },
            { tex: '= e^{-iKx}\\,\\psi(x) = u(x)', note: 'the two phases cancel', at: 3 },
            { tex: '\\psi(x) = e^{iKx}\\,u(x), \\qquad u(x + a) = u(x)', at: 4, box: true }
          ]
        },
        say: ['Here is a second way to say the same thing.', 'Define u of x by peeling a plane wave off psi: u is e to the minus i K x, times psi.', 'Now shift by one cell. The exponential picks up e to the minus i K a, and Bloch’s theorem gives psi a factor e to the i K a.', 'The two phases cancel, so u of x plus a equals u of x: u repeats in every cell.', 'Every Bloch state is a plane wave, e to the i K x, times a function that repeats in every cell. In words: the electron travels through the crystal like a free wave, dressed in the shape of the cell.'],
        hold: 1.2
      },
      {
        show: { type: 'sim', title: 'A Bloch wave of the row of spikes', sim: 'q5Bloch', config: { beta: 1.5, band: 1, ka: 0.25, N: 8, anim: [{ at: 2, set: { ka: 0 } }, { at: 2, delay: 0.8, to: { ka: 1 }, dur: 6.5 }] } },
        say: ['Here is an actual Bloch state of the row of spikes. The top panel shows its density, colored by its phase, and the arrows above each cell show that phase.', 'The density repeats in every cell. The phase does not: from one cell to the next, the arrow turns by K a, the gold angle on the right.', 'Sweep K a from zero up to pi. At zero every cell has the same phase. At pi, neighboring cells have opposite signs.', 'The lower panel is u of x, with the plane wave peeled off. For every K, it is identical in every cell.']
      },
      {
        show: {
          type: 'eq', title: 'K is defined only up to 2π/a',
          lines: [
            { tex: 'e^{i(K + 2\\pi/a)\\,a} = e^{iKa}\\,e^{2\\pi i} = e^{iKa}', note: 'shifting $K$ by $2\\pi/a$ changes no phase', at: 1 },
            { tex: '-\\frac{\\pi}{a} < K \\le \\frac{\\pi}{a}', note: 'list each state once: the Brillouin zone', at: 2, box: true }
          ]
        },
        say: ['One subtlety.', 'Add two pi over a to K, and the phase per cell, e to the i K a, does not change, because e to the two pi i is one.', 'So K and K plus two pi over a label the same states. We list each one once by keeping K between minus pi over a and pi over a. This range is called the Brillouin zone.']
      },
      {
        section: 'Counting states',
        show: {
          type: 'canvas', title: 'A ring of N cells',
          draw(g, s) {
            const c = g.c, Nn = 8, cx = 330, cy = 410, R = 175, K1 = 2 * PI / Nn;
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.circle(cx, cy, R, { color: c.potentialLine, width: 2, alpha: 0.6 * a0 });
            for (let j = 0; j < Nn; j++) {
              const t = PI / 2 - 2 * PI * j / Nn, x = cx + R * Math.cos(t), y = cy - R * Math.sin(t);
              g.dot(x, y, { r: 11, color: c.fg2, alpha: a0 });
              if (a2 > 0) { const ph = K1 * j, L = 38; g.arrow(x, y, x + L * Math.cos(ph), y - L * Math.sin(ph), { color: g.P.phaseColor(ph, 'dark'), width: 3, head: 11, alpha: a2 }); }
            }
            g.text('N = 8 cells, joined into a ring', cx, cy + R + 50, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a0 });
            if (a1 > 0) {
              const t = PI / 2 - 2 * PI * g.clamp((s.T - (s.cues[1] || 0)) / 4, 0, 1);
              g.dot(cx + (R - 34) * Math.cos(t), cy - (R - 34) * Math.sin(t), { r: 8, color: c.gold, alpha: a1 });
              g.tex('once', '\\psi(x + Na) = \\psi(x)', cx, cy, { size: 26, color: c.gold, alpha: a1 });
            }
            // the unit circle of phases per cell
            const ux = 930, uy = 410, UR = 150;
            g.circle(ux, uy, UR, { color: c.axis, width: 1.5, alpha: a2 });
            g.line(ux - UR - 14, uy, ux + UR + 14, uy, { color: c.axis, width: 1, alpha: a2 });
            g.line(ux, uy - UR - 14, ux, uy + UR + 14, { color: c.axis, width: 1, alpha: a2 });
            g.tex('cond', 'e^{iNKa} = 1', ux, uy - UR - 50, { size: 28, color: c.fg, alpha: a2 });
            for (let j = 0; j < Nn; j++) {
              const aj = s.cue >= 3 ? g.U.ease((s.T - s.cues[3] - 0.3 - 0.35 * j) / 0.3) : 0;
              g.dot(ux + UR * Math.cos(K1 * j), uy - UR * Math.sin(K1 * j), { r: 9, color: j === 1 ? c.gold : c.purple, alpha: aj });
            }
            if (a2 > 0) g.arrow(ux, uy, ux + UR * Math.cos(K1), uy - UR * Math.sin(K1), { color: c.gold, width: 2.5, head: 12, alpha: a2 });
            g.text('allowed phases per cell', ux, uy + UR + 50, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a2 });
            g.tex('K', 'K = \\frac{2\\pi j}{Na}, \\quad j = 0, 1, \\dots, N - 1', 640, 165, { size: 28, color: c.gold, alpha: g.alpha(s, 4, 0.6) });
          }
        },
        say: ['How many values of K does a real crystal allow? To make the count easy, close a chain of N cells into a ring, so the last cell joins the first.', 'Going once around the ring must bring the wave function back to itself, just as going once around an axis did for angular momentum in Lesson 4.2.', 'Each step around the ring multiplies psi by e to the i K a, so the whole trip multiplies it by e to the i N K a, which must equal one.', 'So the phase per cell must be one of N points spaced evenly around the unit circle.', 'That means K is a whole number j times two pi over N a. With eight cells, there are eight allowed phases.']
      },
      {
        show: {
          type: 'eq', title: 'Exactly N values of K',
          lines: [
            { tex: 'e^{iNKa} = 1 \\quad\\Rightarrow\\quad NKa = 2\\pi j \\quad\\Rightarrow\\quad K = \\frac{2\\pi j}{Na}', at: 0 },
            { tex: '\\text{spacing}\\ \\frac{2\\pi}{Na}, \\qquad \\text{zone width}\\ \\frac{2\\pi}{a}', at: 1 },
            { tex: '\\frac{2\\pi/a}{2\\pi/Na} = N\\ \\text{values of}\\ K\\ \\text{in the zone}', at: 2, box: true }
          ]
        },
        say: ['In symbols: e to the i N K a equals one when N K a is a whole multiple of two pi. So K is j times two pi over N a.', 'Neighboring values are two pi over N a apart, and the Brillouin zone is two pi over a wide.', 'Divide the width by the spacing: exactly N values of K fit in the zone.', 'In words: a crystal of N cells allows exactly N Bloch wave numbers, one per cell. The next lesson shows that this count decides which solids conduct electricity.'],
        hold: 1,
        ask: { q: 'A Bloch state has $Ka = \\pi/2$. After how many cells does $\\psi$ itself first return exactly to its starting value?', choices: ['$2$', '$4$', '$8$', 'Never'], answer: 1, explain: 'Each cell multiplies $\\psi$ by $e^{i\\pi/2} = i$, and $i^4 = 1$, so $\\psi$ repeats after 4 cells. Its density, $|\\psi|^2$, repeats after every single cell.' }
      },
      {
        show: {
          type: 'canvas', title: 'A free electron, folded into the zone',
          draw(g, s) {
            const c = g.c, F = g.frame(230, 160, 820, 440, [-3, 3], [0, 9.6]);
            const a0 = g.alpha(s, 0, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.grid(F, { yticks: [0, 1, 4, 9], xticks: [-3, -2, -1, 0, 1, 2, 3], font: 17, fmtX: v => (v === 0 ? '0' : (v < 0 ? '−' : '') + (Math.abs(v) === 1 ? '' : Math.abs(v)) + 'π/a'), alpha: a0 });
            g.text('E / E₁', F.x - 40, F.y - 18, { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
            g.text('k or K', F.x + F.w, F.y + F.h + 46, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            const zone = s.cue >= 2 ? g.alpha(s, 2, 0.8) : 0;
            if (zone > 0) { g.rect(F.X(-1), F.y, F.X(1) - F.X(-1), F.h, { fill: c.purple, alpha: 0.07 * zone }); g.vline(F, -1, { color: c.purple, width: 1.5, alpha: zone }); g.vline(F, 1, { color: c.purple, width: 1.5, alpha: zone }); g.text('Brillouin zone', F.X(0), F.y + 20, { font: 'mono', size: 16, color: c.purple, align: 'center', alpha: zone }); }
            const fold = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 0.8) / 3.0) : 0;
            const cols = [c.purple, c.teal, c.coral];
            // pieces of the parabola E = k²: band n covers n − 1 ≤ |k| ≤ n, and slides by a multiple of 2 into the zone
            const pieces = [[0, 1, 0, 0], [-1, 0, 0, 0], [1, 2, -2, 1], [-2, -1, 2, 1], [2, 3, -2, 2], [-3, -2, 2, 2]];
            pieces.forEach(([k0, k1, sh, bi]) => {
              const d = sh * fold;
              g.fn(F, k => (k - d) * (k - d), { from: k0 + d, to: k1 + d, color: cols[bi], width: 3, alpha: a0, n: 160 });
            });
            if (a3 > 0) [[-1, 1], [1, 1], [0, 4]].forEach(([k, E]) => g.circle(F.X(k), F.Y(E), 14, { color: c.gold, width: 2.5, alpha: a3 }));
            g.md('gap', 'Where the branches cross (gold circles), a periodic potential opens gaps.', F.X(1.2), F.Y(5.6), { size: 22, color: c.gold, anchor: 'w', width: 300, alpha: a3 });
          }
        },
        say: ['Even a free electron fits this picture. Its plane wave e to the i k x has energy proportional to k squared: the familiar parabola.', 'But e to the i k x can also be written as e to the i K x times a function that repeats every cell, with K equal to k minus a whole multiple of two pi over a.', 'So slide each piece of the parabola by a multiple of two pi over a until it lands in the zone. The parabola folds into stacked branches: the free particle, drawn as bands.', 'With a real periodic potential, gaps open exactly where these branches cross. That is the subject of the next lesson.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'In a periodic potential, the shift $\\op T$ by one cell commutes with $\\Ham$, so stationary states can be chosen as eigenstates of $\\op T$.',
            'Bloch’s theorem: $\\psi(x + a) = e^{iKa}\\psi(x)$, or $\\psi = e^{iKx}u(x)$ with $u$ periodic. The density repeats in every cell.',
            '$K$ matters only up to $2\\pi/a$, so it is listed once, in the Brillouin zone $-\\pi/a < K \\le \\pi/a$.',
            'A ring of $N$ cells allows $K = 2\\pi j/Na$: exactly $N$ values in the zone.'
          ]
        },
        say: ['To recap.', 'In a periodic potential, shifting by one cell commutes with the Hamiltonian, so stationary states can be chosen to be shifted into themselves, times a constant.', 'That constant is a pure phase, e to the i K a: Bloch’s theorem. Equivalently, each state is a plane wave times a function that repeats in every cell.', 'K matters only up to two pi over a, so we list it once, in the Brillouin zone.', 'And a ring of N cells allows exactly N values of K. Next, the row of spikes solved exactly, and the bands and gaps that decide metals from insulators.']
      }
    ],
    explore: [
      {
        sim: 'q5Bloch', title: 'A Bloch wave of the row of spikes',
        config: { beta: 1.5, band: 1, ka: 0.25, N: 8, snap: true },
        intro: 'A stationary state of a row of narrow spikes of strength $\\beta = m\\alpha a/\\hbar^2$, shown over six cells. The top panel is $|\\psi|^2$ colored by the phase of $\\psi$, with the phase at each cell center as an arrow. The bottom panel is the periodic part $u(x) = e^{-iKx}\\psi(x)$. The unit circle shows the phase per cell, $e^{iKa}$, and the allowed phases of a ring of $N$ cells. Lengths are in units of the cell length $a$.',
        tasks: [
          'With $N = 8$ and **Only the allowed K of the ring** on, step $Ka$ through the allowed values. Before each step, predict how far the arrow turns from one cell to the next, then check.',
          'Watch the bottom panel while you change $K$. Does $u(x)$ ever differ from one cell to the next? Describe what does change in it as $K$ grows.',
          'Set $Ka = \\pi/2$ and count the cells until the arrows return to their starting direction. Predict the count for $Ka = 2\\pi/3$ (use $N = 6$), then check the readout.',
          'Set $Ka = \\pi$ in band 1 and raise $\\beta$ from 0 to 8. What happens to the density at the spikes, and why does the energy readout not change at all?',
          'Turn off **Only the allowed K** and set $\\beta = 0$, the free particle. Compare band 1 at $Ka = 0.5\\pi$ with band 2 at the same $Ka$. Which has the shorter wavelength, and how does that match the folded parabola of the lecture?'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading K off a Bloch function',
        prompt: 'In a potential of period $a$, a stationary state has the form $\\psi(x) = e^{i\\pi x/2a}\\big[1 + \\tfrac12\\cos\\tfrac{2\\pi x}{a}\\big]$. Find its Bloch wave number $K$ and its periodic part $u$, check Bloch’s theorem directly, and find the rings of $N$ cells in which this state is allowed.',
        steps: [
          '**Match the form.** Compare with $\\psi = e^{iKx}u(x)$: the plane wave is $e^{i\\pi x/2a}$, so $K = \\dfrac{\\pi}{2a}$, and $u(x) = 1 + \\tfrac12\\cos\\tfrac{2\\pi x}{a}$.',
          '**Is $u$ periodic?** $\\cos\\tfrac{2\\pi(x + a)}{a} = \\cos\\big(\\tfrac{2\\pi x}{a} + 2\\pi\\big) = \\cos\\tfrac{2\\pi x}{a}$, so $u(x + a) = u(x)$. Yes.',
          '**Check the theorem directly.** $\\psi(x + a) = e^{i\\pi(x + a)/2a}\\,u(x + a) = e^{i\\pi/2}\\,e^{i\\pi x/2a}\\,u(x) = i\\,\\psi(x)$. The phase per cell is $e^{iKa} = e^{i\\pi/2} = i$.',
          '**The density.** $|\\psi|^2 = |u|^2 = \\big(1 + \\tfrac12\\cos\\tfrac{2\\pi x}{a}\\big)^2$, the same in every cell, because $|e^{i\\pi x/2a}| = 1$.',
          '**When does $\\psi$ itself repeat?** After $n$ cells the factor is $i^n$, which first equals 1 at $n = 4$. So $\\psi$ repeats every four cells.',
          '**Allowed rings.** On a ring of $N$ cells we need $e^{iNKa} = i^N = 1$, so $N$ must be a multiple of 4: rings of 4, 8, 12, … cells allow this state, with $j = N/4$.'
        ],
        takeaway: 'To read a Bloch function, split off the plane wave $e^{iKx}$ and check that what remains repeats every cell. The phase per cell, $e^{iKa}$, then tells you how the state repeats and which rings allow it.'
      },
      {
        title: 'A ring of six identical atoms',
        prompt: 'Six identical atoms form a ring, one atom per cell. (a) List the allowed values of $Ka$ in the Brillouin zone and the matching phases per cell. (b) In a potential that is real, the states with $K$ and $-K$ have the same energy (a challenge problem asks you to show this). Use this to find how the six states of one band group into energy levels, and how many electrons fill the lowest levels if each atom gives one electron.',
        steps: [
          '**The condition.** On a ring of $N = 6$ cells, $K = \\dfrac{2\\pi j}{6a}$, so $Ka = \\dfrac{\\pi j}{3}$.',
          '**Keep the zone.** $-\\pi < Ka \\le \\pi$ allows $j = -2, -1, 0, 1, 2, 3$: $Ka = -\\tfrac{2\\pi}{3}, -\\tfrac{\\pi}{3}, 0, \\tfrac{\\pi}{3}, \\tfrac{2\\pi}{3}, \\pi$. Six values, one per cell.',
          '**The phases.** $e^{iKa}$ runs over the six points spaced evenly around the unit circle, at multiples of $60^\\circ$: the sixth roots of one.',
          '**Pair them.** $Ka = \\pm\\tfrac{\\pi}{3}$ share one energy, and so do $\\pm\\tfrac{2\\pi}{3}$. $K = 0$ and $Ka = \\pi$ have no partner, since $-\\pi$ is the same label as $\\pi$. So the band holds levels with $1, 2, 2, 1$ states.',
          '**Fill them.** In the lowest band the energy rises with $|K|$ (as in the simulation), so six electrons, two per state, fill $K = 0$ and the pair $\\pm\\tfrac{\\pi}{3}$: $2 + 4 = 6$. Those levels are exactly full.',
          '**A real ring.** Benzene, a ring of six carbon atoms, has exactly this $1, 2, 2, 1$ pattern of levels for the six electrons that spread around its ring, and its six electrons fill the lowest two levels completely, one reason the molecule is so stable.'
        ],
        takeaway: 'For a ring, the allowed phases per cell are the $N$th roots of one. Pairing $K$ with $-K$ shows how the states group into levels before solving any equation.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Phase per cell', prompt: 'A Bloch state has $K = 2\\pi/(5a)$. After how many cells does $\\psi$ itself first return exactly to its starting value?', answer: 5, tolAbs: 1e-6, hints: ['Each cell multiplies $\\psi$ by $e^{iKa} = e^{2\\pi i/5}$. When is $e^{2\\pi in/5} = 1$?'], solution: 'After $n$ cells, $\\psi$ is multiplied by $e^{2\\pi in/5}$, which first equals 1 at $n = 5$. The wave function repeats every five cells, while its density repeats every cell.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Spacing of K', prompt: 'A ring of $N = 2000$ identical atoms has spacing $a = 0.25$ nm. What is the spacing between neighboring allowed values of $K$, in nm$^{-1}$?', answer: 0.012566, tol: 0.01, units: 'nm⁻¹', hints: ['Allowed values are $K = 2\\pi j/Na$.'], solution: '$\\Delta K = \\dfrac{2\\pi}{Na} = \\dfrac{2\\pi}{2000 \\times 0.25\\ \\text{nm}} = \\dfrac{2\\pi}{500\\ \\text{nm}} = 0.0126\\ \\text{nm}^{-1}$. The zone is $2\\pi/a = 25.1\\ \\text{nm}^{-1}$ wide, so it holds $25.1/0.0126 = 2000$ values: one per atom.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'What repeats', prompt: 'In a Bloch state with $K \\ne 0$, which of these is the same in every cell?', choices: ['$\\psi$ itself', '$|\\psi|^2$', 'The real part of $\\psi$', 'The phase of $\\psi$'], answer: 1, why: ['$\\psi$ picks up a factor $e^{iKa} \\ne 1$ from cell to cell.', 'Correct: $|e^{iKa}| = 1$, so the density repeats.', 'Multiplying by a phase mixes the real and imaginary parts, so the real part changes.', 'The phase advances by $Ka$ from each cell to the next.'], hints: ['Bloch’s theorem says $\\psi(x + a) = e^{iKa}\\psi(x)$. Which quantities are unchanged by multiplying with $e^{iKa}$?'], solution: '$|\\psi(x + a)|^2 = |e^{iKa}|^2|\\psi(x)|^2 = |\\psi(x)|^2$, so the density repeats in every cell. $\\psi$, its real part, and its phase all change from cell to cell unless $K = 0$.' },
      { id: 'p4', level: 2, type: 'multi', tag: 'Bloch functions', prompt: 'Which of these functions satisfy $\\psi(x + a) = e^{iKa}\\psi(x)$ for some real $K$? Select all that apply.', choices: ['$e^{i\\pi x/2a}\\cos^2\\dfrac{\\pi x}{a}$', '$\\sin\\dfrac{\\pi x}{a}$', '$x\\,\\sin\\dfrac{2\\pi x}{a}$', '$e^{-x^2/a^2}$', '$e^{3\\pi ix/a}$', '$\\cos\\dfrac{\\pi x}{3a}$'], answer: [0, 1, 4], hints: ['Compute $\\psi(x + a)/\\psi(x)$ for each. It must be the same constant of size one at every $x$.'], solution: 'First: $\\cos^2$ of $\\pi x/a$ has period $a$, so the ratio is $e^{i\\pi/2}$: $K = \\pi/2a$. Second: $\\sin(\\pi x/a + \\pi) = -\\sin(\\pi x/a)$, a ratio of $-1 = e^{i\\pi}$: $K = \\pi/a$. Third: the factor $x$ grows, so the ratio $(x + a)/x$ depends on $x$. Fourth: a Gaussian is not repeated at all. Fifth: the ratio is $e^{3\\pi i} = e^{i\\pi}$, so $K = 3\\pi/a$, which is the same label as $\\pi/a$. Sixth: $\\cos(\\pi x/3a + \\pi/3)$ is not a constant multiple of $\\cos(\\pi x/3a)$; it is a sum of two Bloch waves with $Ka = \\pm\\pi/3$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Which j', prompt: 'On a ring of $N = 20$ cells, a Bloch state has $\\psi(x + a) = e^{0.4\\pi i}\\,\\psi(x)$. Which integer $j$ labels it, with $K = 2\\pi j/Na$?', answer: 4, tolAbs: 1e-6, hints: ['Match $Ka = 2\\pi j/N$ with $0.4\\pi$.'], solution: '$Ka = 0.4\\pi$ and $Ka = 2\\pi j/20 = \\pi j/10$, so $j = 4$. Going once around the ring multiplies $\\psi$ by $e^{20 \\times 0.4\\pi i} = e^{8\\pi i} = 1$, as it must.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Three cells', prompt: 'A Bloch state satisfies $\\psi(x + 3a) = -\\psi(x)$. Which values of $Ka$ in the zone $-\\pi < Ka \\le \\pi$ are possible? Select all that apply.', choices: ['$\\pi/3$', '$2\\pi/3$', '$\\pi$', '$-\\pi/3$', '$-2\\pi/3$', '$0$'], answer: [0, 2, 3], hints: ['Three cells multiply $\\psi$ by $e^{3iKa}$. When is that $-1$?'], solution: 'We need $e^{3iKa} = -1$, so $3Ka = \\pi + 2\\pi m$, that is, $Ka = \\tfrac\\pi3, \\pi, \\tfrac{5\\pi}{3}, \\dots$ The value $\\tfrac{5\\pi}{3}$ is the same label as $-\\tfrac\\pi3$. In the zone: $\\tfrac\\pi3$, $\\pi$, and $-\\tfrac\\pi3$. For $\\pm\\tfrac{2\\pi}{3}$ and $0$, three cells give a factor of $+1$ instead.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Smallest ring', prompt: 'What is the smallest number of cells $N$ for which a ring allows a Bloch state with $Ka = 3\\pi/4$?', answer: 8, tolAbs: 1e-6, hints: ['The ring requires $NKa = 2\\pi j$ for a whole number $j$.'], solution: '$N \\cdot \\tfrac{3\\pi}{4} = 2\\pi j$ means $3N = 8j$. Since 3 and 8 share no factor, $N$ must be a multiple of 8. The smallest ring has $N = 8$, with $j = 3$. Check: eight cells multiply $\\psi$ by $e^{8 \\cdot 3\\pi i/4} = e^{6\\pi i} = 1$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'K and −K', prompt: 'Let $V(x)$ be real and periodic. Show that if $\\psi$ is a Bloch state with wave number $K$ and energy $E$, then $\\psi^*$ is a Bloch state with wave number $-K$ and the same energy. Conclude that the energies of each band satisfy $E(-K) = E(K)$.', hints: ['Take the complex conjugate of $-\\tfrac{\\hbar^2}{2m}\\psi\'\' + V\\psi = E\\psi$. What changes, and what does not?', 'Then take the complex conjugate of $\\psi(x + a) = e^{iKa}\\psi(x)$.'], solution: 'Conjugating the equation $-\\tfrac{\\hbar^2}{2m}\\psi\'\' + V\\psi = E\\psi$ gives $-\\tfrac{\\hbar^2}{2m}(\\psi^*)\'\' + V\\psi^* = E\\psi^*$, because $V$ and $E$ are real and conjugation commutes with differentiation. So $\\psi^*$ is a stationary state with the same energy $E$. Conjugating Bloch’s theorem gives $\\psi^*(x + a) = e^{-iKa}\\psi^*(x)$, so $\\psi^*$ has wave number $-K$. Every state at $K$ therefore has a partner at $-K$ with the same energy, and $E(-K) = E(K)$ in every band. This is why the bands of the next lesson are mirror images about $K = 0$.' }
    ],
    keyIdeas: [
      'In a potential with $V(x + a) = V(x)$, the operator $\\op T$ that shifts by one cell commutes with $\\Ham$, so stationary states can be chosen as eigenstates of $\\op T$.',
      'Bloch’s theorem: $\\psi(x + a) = e^{iKa}\\psi(x)$ with real $K$, because any other size of eigenvalue would make $\\psi$ blow up at one end of the crystal. The density repeats in every cell.',
      'Equivalently $\\psi = e^{iKx}u(x)$ with $u(x + a) = u(x)$: a plane wave dressed in the shape of the cell.',
      '$K$ matters only up to $2\\pi/a$, so each state is listed once in the Brillouin zone $-\\pi/a < K \\le \\pi/a$. A ring of $N$ cells allows exactly $N$ values, $K = 2\\pi j/Na$.'
    ],
    equations: [
      { label: 'Bloch’s theorem', tex: '\\psi(x + a) = e^{iKa}\\,\\psi(x)' },
      { label: 'Bloch form', tex: '\\psi(x) = e^{iKx}\\,u(x), \\qquad u(x + a) = u(x)' },
      { label: 'Brillouin zone', tex: '-\\frac{\\pi}{a} < K \\le \\frac{\\pi}{a}' },
      { label: 'Allowed K, ring of N cells', tex: 'K = \\frac{2\\pi j}{Na}' }
    ],
    terms: [
      { term: 'Periodic potential', def: 'A potential that repeats with period $a$: $V(x + a) = V(x)$, as for an electron in a crystal.' },
      { term: 'Shift operator', def: 'The operator $\\op T$ with $\\op T f(x) = f(x + a)$. It commutes with the Hamiltonian of a periodic potential.' },
      { term: 'Bloch’s theorem', def: 'In a periodic potential, stationary states can be chosen so that $\\psi(x + a) = e^{iKa}\\psi(x)$: a shift by one cell changes only the phase.' },
      { term: 'Bloch wave number', def: 'The real number $K$ in Bloch’s theorem. It labels the states and is defined only up to multiples of $2\\pi/a$.' },
      { term: 'Brillouin zone', def: 'The range $-\\pi/a < K \\le \\pi/a$, which lists every distinct value of $K$ once.' }
    ],
    further: [
      'N. W. Ashcroft and N. D. Mermin, *Solid State Physics*, chapter 8, proves Bloch’s theorem in three dimensions, where $K$ becomes a vector and the zone a polyhedron.',
      'The bands of Lesson 5.7 are this lesson’s states, solved for a row of delta spikes.'
    ]
  });

  // =====================================================================================
  // 5.7  Bands and gaps
  // =====================================================================================
  QM.lesson({
    id: 'q5l7',
    title: 'Bands and gaps',
    hook: 'The Dirac comb splits energies into bands, which decides metals from insulators.',
    objectives: [
      'Derive the band condition of the Dirac comb, $\\cos Ka = \\cos ka + \\dfrac{m\\alpha}{\\hbar^2k}\\sin ka$, by matching across one spike with Bloch’s theorem.',
      'Read allowed bands and forbidden gaps off the graph of $f(z) = \\cos z + \\beta\\sin z/z$, and explain why the top of each band never moves.',
      'Use the count of $2N$ electrons per band to explain why a solid is a metal, an insulator, or a semiconductor.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 5 · Lesson 5.7', title: 'Bands and gaps', sub: 'The Dirac comb solved exactly, and why some solids conduct' },
        say: ['The last lesson used symmetry to find the form of every state in a crystal. Now we solve one crystal completely.', 'Its energies come out in bands separated by gaps, and counting electrons in those bands explains why copper conducts and diamond does not.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A row of spikes, with a free electron between them', 'Matching across one spike', 'The band condition, step by step', 'Bands and gaps as the spikes grow', 'Filling bands: metals, insulators, semiconductors'] },
        say: ['Here is the plan.', 'First, a crystal made of delta spikes, with a free electron between them.', 'Then we match the wave function across one spike, using the derivative jump from Unit 2.', 'With Bloch’s theorem, the matching becomes one equation, which we derive step by step.', 'Its graph shows the energies breaking into bands and gaps as the spikes grow.', 'Finally, we fill the bands with electrons, and the difference between metals and insulators falls out.'],
        hold: 1
      },
      {
        section: 'The Dirac comb',
        show: {
          type: 'eq', title: 'A row of spikes', size: 'sm',
          lines: [
            { tex: 'V(x) = \\alpha\\sum_{j} \\delta(x - ja), \\qquad \\alpha > 0', note: 'a spike of strength $\\alpha$ at every multiple of $a$: the Dirac comb', at: 0 },
            { tex: '0 < x < a: \\quad -\\frac{\\hbar^2}{2m}\\,\\psi\'\' = E\\,\\psi \\quad\\Rightarrow\\quad \\psi\'\' = -k^2\\psi, \\qquad k = \\frac{\\sqrt{2mE}}{\\hbar}', note: 'between the spikes the electron is free; the spikes only push, so $E > 0$', at: 1, size: 26 },
            { tex: '\\psi(x) = A\\sin kx + B\\cos kx \\qquad (0 < x < a)', note: 'the general solution (Lesson M4.2)', at: 2, box: true }
          ]
        },
        say: ['Here is our crystal: a spike of strength alpha at every multiple of a. Each spike is a delta function, from Lesson M5.4, and the row of them is called the Dirac comb.', 'Between the spikes the potential is zero, so the electron is free there. The spikes only push, so every energy E is positive, and the equation says psi double prime equals minus k squared psi.', 'Its solutions are sines and cosines, as in Lesson M4.2. In the first cell, psi is A sine k x plus B cosine k x.']
      },
      {
        show: {
          type: 'eq', title: 'The next cell comes free', size: 'sm',
          lines: [
            { tex: '\\psi(x) = e^{-iKa}\\,\\psi(x + a)', note: 'Bloch’s theorem, read backward (Lesson 5.6)', at: 1 },
            { tex: '-a < x < 0: \\quad \\psi(x) = e^{-iKa}\\Big[A\\sin k(x + a) + B\\cos k(x + a)\\Big]', note: 'for $-a < x < 0$, the point $x + a$ lies in the first cell', at: 2, box: true }
          ]
        },
        say: ['Now Bloch’s theorem does real work. We also need psi in the cell to the left of the origin.', 'Read the theorem backward: psi of x equals e to the minus i K a, times psi of x plus a.', 'For x between minus a and zero, the point x plus a lies in the first cell, where we know psi. So the left cell holds the same function, shifted, and multiplied by a phase.']
      },
      {
        section: 'Matching across a spike',
        show: {
          type: 'eq', title: 'Recall: crossing a delta spike', size: 'sm',
          lines: [
            { tex: '\\int_{-\\epsilon}^{\\epsilon}\\Big[-\\frac{\\hbar^2}{2m}\\,\\psi\'\' + \\alpha\\,\\delta(x)\\,\\psi\\Big]\\dd x = \\int_{-\\epsilon}^{\\epsilon}E\\,\\psi\\,\\dd x', note: 'integrate the equation across the spike at $x = 0$ (Lesson 2.14)', at: 0, size: 26 },
            { tex: '-\\frac{\\hbar^2}{2m}\\Big[\\psi\'(\\epsilon) - \\psi\'(-\\epsilon)\\Big] + \\alpha\\,\\psi(0) = E\\int_{-\\epsilon}^{\\epsilon}\\psi\\,\\dd x \\ \\to\\ 0', note: 'the integral of $\\psi\'\'$ is $\\psi\'$; the delta picks out $\\psi(0)$; the right side vanishes as $\\epsilon \\to 0$', at: 1, size: 26 },
            { tex: '\\psi(0^+) = \\psi(0^-), \\qquad \\psi\'(0^+) - \\psi\'(0^-) = \\frac{2m\\alpha}{\\hbar^2}\\,\\psi(0)', note: 'the value is continuous; the slope jumps', at: 2, box: true }
          ]
        },
        say: ['At each spike, psi must be stitched together. Recall from Lesson 2.14 how: integrate the equation across the spike, from minus epsilon to plus epsilon.', 'The integral of psi double prime is the change in psi prime. The delta function picks out psi at zero. And the right side shrinks to nothing as epsilon goes to zero.', 'So psi stays continuous, but its slope jumps by two m alpha over h-bar squared, times psi at the spike.']
      },
      {
        show: {
          type: 'eq', title: 'Two conditions at the spike', size: 'sm',
          lines: [
            { tex: '\\psi(0^+) = B, \\qquad \\psi(0^-) = e^{-iKa}\\big[A\\sin ka + B\\cos ka\\big]', at: 1 },
            { tex: 'A\\sin ka = \\big(e^{iKa} - \\cos ka\\big)\\,B', note: 'continuity: set them equal, multiply by $e^{iKa}$, rearrange', at: 2, box: true },
            { tex: '\\psi\'(0^+) = kA, \\qquad \\psi\'(0^-) = e^{-iKa}\\,k\\big[A\\cos ka - B\\sin ka\\big]', note: 'differentiate each side', at: 3 },
            { tex: 'kA - e^{-iKa}\\,k\\big[A\\cos ka - B\\sin ka\\big] = \\frac{2m\\alpha}{\\hbar^2}\\,B', note: 'the jump condition', at: 4, box: true }
          ]
        },
        say: ['Apply both conditions at the spike at x equals zero.', 'Just to the right, psi is B. Just to the left, it is the left-cell formula evaluated at x equals zero.', 'Continuity sets these equal. Multiply both sides by e to the i K a and rearrange: A sine k a equals e to the i K a minus cosine k a, times B.', 'For the jump, differentiate. On the right the slope is k A. On the left it is e to the minus i K a, times k, times A cosine k a minus B sine k a.', 'Their difference equals two m alpha over h-bar squared, times B. That gives two equations for the two unknowns, A and B.']
      },
      {
        show: {
          type: 'eq', title: 'Eliminating A and B', size: 'sm',
          lines: [
            { tex: 'kA\\sin ka - e^{-iKa}\\,k\\big[A\\sin ka\\cos ka - B\\sin^2 ka\\big] = \\frac{2m\\alpha}{\\hbar^2}\\,B\\sin ka', note: 'multiply the jump condition by $\\sin ka$', at: 0, size: 25 },
            { tex: 'k\\big(e^{iKa} - \\cos ka\\big)B - e^{-iKa}\\,k\\Big[\\big(e^{iKa} - \\cos ka\\big)B\\cos ka - B\\sin^2 ka\\Big] = \\frac{2m\\alpha}{\\hbar^2}\\,B\\sin ka', note: 'replace every $A\\sin ka$ using continuity', at: 1, size: 22 },
            { tex: 'e^{iKa} - 2\\cos ka + e^{-iKa}\\big(\\cos^2 ka + \\sin^2 ka\\big) = \\frac{2m\\alpha}{\\hbar^2 k}\\,\\sin ka', note: 'divide by $kB$ and expand', at: 2, size: 26 },
            { tex: '2\\cos Ka - 2\\cos ka = \\frac{2m\\alpha}{\\hbar^2 k}\\,\\sin ka', note: '$\\cos^2 + \\sin^2 = 1$, and $e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$ (Lesson M1.3)', at: 3, box: true }
          ]
        },
        say: ['Now eliminate A and B. Multiply the jump condition by sine k a, so that every A appears as A sine k a.', 'Then replace each A sine k a using the continuity condition. Now every term carries a factor of B.', 'Divide by k B and expand. The cosine terms collect into minus two cosine k a, and e to the minus i K a multiplies cosine squared plus sine squared.', 'Cosine squared plus sine squared is one, and e to the i K a plus e to the minus i K a is two cosine K a, by Euler’s formula. Half of this equation is the result.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The band condition',
          lines: [
            { tex: '\\cos Ka = \\cos ka + \\frac{m\\alpha}{\\hbar^2 k}\\,\\sin ka', at: 1, box: true, size: 40 },
            { tex: 'z \\equiv ka, \\qquad \\beta \\equiv \\frac{m\\alpha a}{\\hbar^2}', note: 'a dimensionless energy variable, and a dimensionless spike strength', at: 2 },
            { tex: '\\cos Ka = f(z) \\equiv \\cos z + \\beta\\,\\frac{\\sin z}{z}', at: 3, box: true }
          ]
        },
        say: ['Here is the result.', 'Cosine K a equals cosine k a, plus m alpha over h-bar squared k, times sine k a. It ties the energy, through k, to the Bloch wave number K.', 'Measure the energy by z, equal to k a, and the spike strength by the pure number beta, m alpha a over h-bar squared.', 'Then the condition reads: cosine K a equals f of z, where f is cosine z plus beta sine z over z.'],
        hold: 1.2
      },
      {
        section: 'Bands and gaps',
        show: {
          type: 'canvas', title: 'Which energies are allowed?',
          draw(g, s) {
            const c = g.c, U5 = X(), beta = 1.5, zmax = 4 * PI, F = g.frame(150, 170, 780, 380, [0, zmax], [-2.2, 3]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.rect(F.x, F.Y(1), F.w, F.Y(-1) - F.Y(1), { fill: '#2A2A30', alpha: a0 });
            g.grid(F, { yticks: [-2, -1, 0, 1, 2, 3], xticks: g.P.piTicks(0, zmax, 1), fmtX: g.P.fmtPi(1), font: 18, alpha: a0 });
            g.hline(F, 1, { color: c.fg3, width: 1.2, alpha: a0 }); g.hline(F, -1, { color: c.fg3, width: 1.2, alpha: a0 });
            // labels in a column to the right of the plot
            const rx = F.x + F.w + 40;
            g.text('the gray strip:', rx, F.Y(0.35), { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            g.text('−1 ≤ cos Ka ≤ 1', rx, F.Y(0.35) + 26, { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            g.text('z = ka', F.x + F.w, F.y + F.h + 48, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            const up = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 2.4) : 0;
            g.fn(F, z => g.clamp(Math.cos(z) + beta * (z < 1e-9 ? 1 : Math.sin(z) / z), -2.4, 3.2), { from: 1e-4, to: zmax, color: c.fg3, width: 2.2, upto: up, n: 800 });
            g.tex('fz1', 'f(z) = \\cos z', rx, F.Y(2.55), { size: 26, color: c.fg, anchor: 'w', alpha: a1 });
            g.tex('fz2', '\\quad + 1.5\\,\\frac{\\sin z}{z}', rx, F.Y(2.55) + 46, { size: 26, color: c.fg, anchor: 'w', alpha: a1 });
            const bands = U5.combBands(beta, 4), cols = [c.purple, c.teal, c.coral, c.sky];
            bands.forEach((bd, i) => {
              if (a2 <= 0) return;
              g.fn(F, z => Math.cos(z) + beta * Math.sin(z) / z, { from: bd.z0, to: bd.z1, color: cols[i], width: 3.4, alpha: a2, n: 200 });
              g.rect(F.X(bd.z0), F.y + F.h + 30, F.X(bd.z1) - F.X(bd.z0), 10, { fill: cols[i], alpha: a2 });
            });
            if (a2 > 0) g.text('bands', F.x - 10, F.y + F.h + 36, { font: 'mono', size: 15, color: c.fg2, align: 'right', alpha: a2 });
            if (a3 > 0) {
              const gaps = [[0, bands[0].z0]].concat(bands.slice(0, 3).map((bd, i) => [bd.z1, bands[i + 1].z0]));
              gaps.forEach(([z0, z1]) => {
                g.rect(F.X(z0), F.y, F.X(z1) - F.X(z0), F.h, { fill: c.coral, alpha: 0.13 * a3 });
                g.text('gap', F.X((z0 + z1) / 2), F.Y(-1.75), { font: 'mono', size: 15, color: c.coral, align: 'center', alpha: a3 });
              });
            }
          }
        },
        say: ['A cosine never leaves the range from minus one to one. So an energy can belong to a state only if f of z lies inside this strip.', 'Here is f of z for beta equal to one and a half. It starts above the strip, then wanders in and out as z grows.', 'Where the curve lies inside the strip, every energy has a real K, so a state exists. These allowed energies form bands, shown in color.', 'Where the curve pokes outside, no real K exists, and there is no state at all. These forbidden ranges of energy are the gaps.'],
        hold: 1
      },
      {
        show: { type: 'sim', title: 'Bands open as the spikes grow', sim: 'bands', config: { beta: 0, anim: [{ at: 1, delay: 0.5, to: { beta: 1.5 }, dur: 4 }, { at: 3, delay: 0.3, to: { beta: 6 }, dur: 3.8 }] } },
        say: ['Now vary the spike strength. With beta at zero, f is just cosine z, which never leaves the strip: every energy is allowed, as for a free particle.', 'Turn on the spikes. Near z equals pi, two pi, and three pi, f pokes out of the strip, and gaps open.', 'On the right are the same bands, as energy against K. Each follows the free parabola of the last lesson until it nears a crossing, then bends away. The gaps open exactly at the crossings.', 'Stronger spikes widen the gaps and squeeze the bands.'],
        ask: { q: 'Predict: as the spikes become very strong, $\\beta \\to \\infty$, what happens to the lowest band?', choices: ['It spreads until it covers every energy', 'It shrinks toward the single energy $\\pi^2\\hbar^2/2ma^2$', 'It slides down to zero energy', 'It splits into two separate bands'], answer: 1, explain: 'The band always ends at $z = \\pi$, where $\\sin z = 0$ and the spikes drop out of $f$. As $\\beta$ grows, the bottom edge climbs toward that top, because strong spikes isolate the cells: each becomes an infinite well of width $a$, with ground energy $\\pi^2\\hbar^2/2ma^2$.' }
      },
      {
        show: {
          type: 'eq', title: 'The top of each band never moves',
          lines: [
            { tex: 'z = n\\pi: \\quad \\sin z = 0 \\quad\\Rightarrow\\quad f = \\cos n\\pi = \\pm 1', note: 'the spikes drop out of the condition', at: 1 },
            { tex: 'E_n^{\\text{top}} = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}', note: 'the levels of an infinite well of width $a$ (Lesson 2.4)', at: 2, box: true },
            { tex: '\\psi \\propto \\sin\\frac{n\\pi x}{a}\\ \\text{in each cell: a node on every spike}', at: 3 }
          ]
        },
        say: ['One feature never moves as the spikes grow: the top of each band.', 'At z equals n pi, sine z is zero, so the spikes drop out and f is plus or minus one, at the edge of the strip.', 'Those energies are n squared pi squared h-bar squared over two m a squared: exactly the levels of an infinite well of width a.', 'The state there is a sine with a node on every spike, so it never feels them. Very strong spikes isolate the cells, and each band shrinks toward the level of a single cell.']
      },
      {
        section: 'Metals and insulators',
        show: {
          type: 'canvas', title: 'Filling the bands',
          draw(g, s) {
            const c = g.c, cols = [{ x: 270, head: '1 electron per atom', name: 'metal', col: c.good, at: 1 }, { x: 640, head: '2 electrons per atom', name: 'insulator', col: c.coral, at: 2 }, { x: 1010, head: '2 per atom, small gap', name: 'semiconductor', col: c.gold, at: 3 }];
            const W = 230, nl = 8;
            const bandsOf = k => (k === 0 ? [[380, 560], [170, 300]] : k === 1 ? [[430, 560], [170, 280]] : [[430, 560], [300, 400]]);
            const lv = (b, i) => b[1] - (b[1] - b[0]) * (i + 0.5) / nl;
            cols.forEach((C, k) => {
              const al = k === 0 ? g.alpha(s, 0, 0.6) : g.alpha(s, C.at, 0.6);
              if (al <= 0) return;
              const bs = bandsOf(k);
              g.text(C.head, C.x, 140, { font: 'heading', size: 22, color: c.fg2, align: 'center', alpha: al });
              bs.forEach(b => { g.rect(C.x - W / 2, b[0], W, b[1] - b[0], { fill: '#18181C', color: c.axis, width: 1.5, alpha: al }); for (let i = 0; i < nl; i++) g.line(C.x - W / 2 + 12, lv(b, i), C.x + W / 2 - 12, lv(b, i), { color: c.fg3, width: 1, alpha: 0.6 * al }); });
              if (k > 0) g.text('gap', C.x, (bs[0][0] + bs[1][1]) / 2, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: al });
              const filled = k === 0 ? 4 : nl;
              for (let i = 0; i < filled; i++) [-1, 1].forEach(sd => {
                let x = C.x + sd * 22, y = lv(bs[0], i), col = c.purple;
                if (k === 0 && i === filled - 1 && sd === 1 && s.cue >= 1) { const u = 0.5 - 0.5 * Math.cos(2 * PI * ((s.T - s.cues[1]) / 2.4)); y = g.lerp(lv(bs[0], i), lv(bs[0], i + 1), u); x += 40 * u; col = c.gold; }
                if (k === 2 && i === nl - 1 && s.cue >= 3) {
                  const ph = ((s.T - s.cues[3]) / (sd < 0 ? 3.1 : 2.3) + (sd < 0 ? 0.35 : 0)) % 1, upv = g.smooth(0.05, 0.25, ph) * (1 - g.smooth(0.75, 0.95, ph));
                  if (upv > 0) { g.circle(x, y, 7, { color: c.purple, width: 2, alpha: al * upv }); y = g.lerp(y, lv(bs[1], 0), upv); col = c.gold; }
                }
                g.dot(x, y, { r: 7, color: col, alpha: al });
              });
              g.text(C.name, C.x, 598, { font: 'heading', size: 26, color: C.col, align: 'center', alpha: g.alpha(s, C.at, 0.6) });
            });
            g.md('cap0', 'Each band: $N$ values of $K$, two electrons each, so $2N$ electrons.', 760, 470, { size: 24, color: c.fg2, alpha: g.alpha(s, 0, 0.6) * (1 - g.alpha(s, 1, 0.6)) });
            g.md('fld', 'a weak field finds empty states just above', cols[0].x, 636, { size: 18, color: c.fg2, alpha: g.alpha(s, 1) });
            g.md('nofld', 'nearest empty state: across the gap', cols[1].x, 636, { size: 18, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('therm', 'heat lifts a few electrons across', cols[2].x, 636, { size: 18, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Now fill the bands. From the last lesson, a crystal of N cells has N values of K in each band, and each state takes two electrons. So each band holds two N electrons.', 'With one electron per atom, the lowest band is half full. Empty states lie just above the filled ones, so a weak electric field can nudge electrons into them and drive a current. That is a metal.', 'With two electrons per atom, the band is exactly full, and the nearest empty state lies across the gap. No current flows. That is an insulator.', 'If the gap is small, about an electron volt, heat lifts a few electrons across at room temperature. They, and the vacancies they leave, can carry current. That is a semiconductor.'],
        ask: { q: 'In this one-dimensional model the bands do not overlap. Each atom of a long chain gives 3 electrons. Is the chain a metal or an insulator?', choices: ['An insulator: odd numbers of electrons fill bands exactly', 'A metal: two bands are full and the third is half full', 'A metal: the second band is half full', 'An insulator: three electrons fill one band and a half, which is full'], answer: 2, explain: 'Each band holds 2 electrons per atom. Three per atom fill the lowest band (2) and half of the second (1). A partly filled band has empty states just above the filled ones, so the chain is a metal.' }
      },
      {
        show: {
          type: 'table', title: 'Real gaps', size: 23,
          head: ['', 'Band gap', 'Behavior', 'Visible light, 1.6 to 3.1 eV'],
          rows: [
            ['**Copper**', 'none: band partly filled', 'metal', 'reflected: shiny'],
            ['**Germanium**', '$0.66$ eV', 'semiconductor', 'absorbed'],
            ['**Silicon**', '$1.12$ eV', 'semiconductor', 'absorbed: opaque'],
            ['**Diamond**', '$5.5$ eV', 'insulator', 'passes through: clear']
          ],
          at: [0, 0, 0, 0],
          note: 'Room temperature: $k_BT \\approx 0.026$ eV. In three dimensions bands can overlap, so some elements with two electrons per atom, such as magnesium, are metals.', noteAt: 3
        },
        say: ['Real materials make the point. Germanium’s gap is two thirds of an electron volt and silicon’s is one point one, so both are semiconductors. Diamond’s is five and a half: an insulator.', 'The gap also sets how a solid looks. A photon is absorbed only if it can lift an electron across the gap.', 'Visible photons carry about two to three electron volts. That is enough to cross silicon’s gap, so silicon is opaque. It is too little for diamond’s, so diamond is clear.', 'One caution. In three dimensions, bands can overlap in energy, so some elements with two electrons per atom, such as magnesium, are still metals.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Between spikes the electron is free; Bloch’s theorem gives the next cell, and the derivative jump stitches the cells together.',
            'The result is $\\cos Ka = \\cos z + \\beta\\sin z/z$: energies with $|f(z)| > 1$ have no state, so the spectrum breaks into bands and gaps.',
            'Band tops sit at the infinite-well energies $n^2\\pi^2\\hbar^2/2ma^2$; stronger spikes squeeze each band toward its top.',
            'Each band holds $2N$ electrons. A partly filled band makes a metal; full bands make an insulator, or a semiconductor when the gap is small.'
          ]
        },
        say: ['To recap.', 'Between the spikes the electron is free. Bloch’s theorem supplies the neighboring cell, and the derivative jump stitches the cells together.', 'The result ties the energy to K, and energies whose f of z leaves the strip have no state at all. The spectrum breaks into bands separated by gaps.', 'The top of each band sits at an infinite-well energy, and stronger spikes squeeze each band toward its top.', 'Each band holds two N electrons. A partly filled band makes a metal, and full bands make an insulator, or a semiconductor when the gap is small. That completes Unit 5.']
      }
    ],
    explore: [
      {
        sim: 'bands', title: 'Bands of the Dirac comb',
        config: { beta: 1.5 },
        intro: 'The Dirac comb $V = \\alpha\\sum_j \\delta(x - ja)$ with strength $\\beta = m\\alpha a/\\hbar^2$. Left: $f(z) = \\cos z + \\beta\\sin z/z$ against $z = ka$; energies are allowed where the curve stays in the gray strip. Right: the bands as energy, in units of $E_1 = \\pi^2\\hbar^2/2ma^2$ (so $E/E_1 = (z/\\pi)^2$), against $K$ in units of $\\pi/a$, beside the free-particle parabola. The readouts give band edges and gap widths in units of $E_1$.',
        tasks: [
          'Set $\\beta = 0$ and check that the colored bars under the left plot leave no gaps. Then raise $\\beta$ to 1. Before you read the gap widths, predict whether gap 2 will be narrower or wider than gap 1, then check.',
          'Move $\\beta$ between 0.5 and 10 while watching the top edge of each band. What never changes, and why does $\\sin z$ at $z = n\\pi$ explain it?',
          'Choose **1** electron per atom and find the Fermi level. Then try **2** and **3**. For each filling, decide whether the chain is a metal or an insulator, and point to the empty states an electron could reach with a small push.',
          'Set $\\beta = 5$, then 10, then 20, and read the width of band 1 each time. By roughly what factor does it shrink when $\\beta$ doubles? Connect this to electrons tunneling through the spikes from cell to cell.',
          'Switch to the **Reduced** zone scheme. Every band now lies over $-\\pi/a < K \\le \\pi/a$. Where do neighboring bands come closest, and how does the folded free parabola (gray) predict where the gaps open?'
        ]
      }
    ],
    examples: [
      {
        title: 'Is this energy allowed?',
        prompt: 'An electron moves in a Dirac comb with spacing $a = 0.50$ nm and strength $\\beta = 2$. Is the energy $E = 1.00$ eV allowed? If so, find its Bloch wave number $K$, and compare with a free electron of the same energy. Use $\\hbar^2/2m = 0.0381$ eV·nm².',
        steps: [
          '**Wave number.** Between spikes $E = \\tfrac{\\hbar^2}{2m}k^2$, so $k = \\sqrt{\\dfrac{1.00\\ \\text{eV}}{0.0381\\ \\text{eV·nm}^2}} = 5.12\\ \\text{nm}^{-1}$.',
          '**Dimensionless energy.** $z = ka = (5.12\\ \\text{nm}^{-1})(0.50\\ \\text{nm}) = 2.56$.',
          '**The band function.** $f(z) = \\cos 2.56 + 2\\,\\dfrac{\\sin 2.56}{2.56} = -0.836 + 2\\cdot\\dfrac{0.549}{2.56} = -0.836 + 0.429 = -0.41$.',
          '**Allowed?** $|f| = 0.41 \\le 1$, so a real $K$ exists: the energy is allowed. It lies in band 1, which for $\\beta = 2$ runs from $z = 1.72$ up to $z = \\pi$.',
          '**Bloch wave number.** $\\cos Ka = -0.41$ gives $Ka = 1.99 = 0.63\\pi$, so $K = 1.99/(0.50\\ \\text{nm}) = 3.98\\ \\text{nm}^{-1}$. (The state with $-K$ has the same energy.)',
          '**Compare.** A free electron at $1.00$ eV has $ka = 2.56 = 0.82\\pi$. The spikes change how the phase per cell depends on energy: at this energy the comb electron’s phase advances less from cell to cell.'
        ],
        takeaway: 'To test an energy: compute $z = ka$, evaluate $f(z)$, and check $|f| \\le 1$. Then $\\cos Ka = f(z)$ gives the Bloch wave number.'
      },
      {
        title: 'The Fermi level of a half-filled band',
        prompt: 'A long chain of atoms is modeled as a Dirac comb with $\\beta = 1.5$, and each atom gives one electron. At absolute zero, which states are filled, and where is the Fermi level, in units of $E_1 = \\pi^2\\hbar^2/2ma^2$?',
        steps: [
          '**Count.** $N$ cells give $N$ values of $K$ per band, two electrons each: $2N$ places. One electron per atom fills half of them, so band 1 is half full.',
          '**Which half.** In band 1, $E$ rises with $|K|$ from $K = 0$ to $|K| = \\pi/a$. The lowest half of the states are those with $|Ka| \\le \\pi/2$.',
          '**The condition at the top.** The last filled state has $Ka = \\pi/2$, so $\\cos Ka = 0$: we need $f(z) = \\cos z + 1.5\\,\\dfrac{\\sin z}{z} = 0$ in band 1.',
          '**Bisect.** $f(2.1) = +0.112$ and $f(2.2) = -0.037$, so the root lies between. Halving the interval a few more times gives $z_F = 2.175$.',
          '**Fermi level.** $E_F/E_1 = (z_F/\\pi)^2 = (0.692)^2 = 0.479$. Band 1 runs from $0.241$ to $1$ in these units.',
          '**Metal.** The states just above $E_F$, with $|Ka|$ a little more than $\\pi/2$, are empty and in the same band, so a small push can move electrons into them: the chain is a metal.'
        ],
        takeaway: 'Fill states by counting $K$ values, then turn the last $K$ into an energy with the band condition. With one electron per atom, the Fermi level sits where $\\cos Ka = 0$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Absorption edge', prompt: 'Silicon’s band gap is $1.12$ eV. What is the longest wavelength of light that can lift an electron across the gap? Use $hc = 1240$ eV·nm and answer in nm.', answer: 1107, tol: 0.01, units: 'nm', hints: ['A photon of energy $E$ has wavelength $\\lambda = hc/E$. The longest wavelength goes with the smallest energy that works.'], solution: '$\\lambda_{\\max} = hc/E_g = 1240/1.12 = 1107$ nm, in the near infrared. All visible light, $400$ to $700$ nm, is shorter and is absorbed, which is why silicon looks opaque and gray, and why silicon cameras also see near-infrared light that our eyes do not.' },
      { id: 'p2', level: 1, type: 'multi', tag: 'Filling', prompt: 'In the one-dimensional Dirac comb model, every atom gives $q$ electrons and the bands do not overlap. For which values of $q$ is the chain a metal? Select all that apply.', choices: ['$q = 1$', '$q = 2$', '$q = 3$', '$q = 4$'], answer: [0, 2], hints: ['Each band holds two electrons per atom. Which values of $q$ leave a band partly filled?'], solution: 'A band holds $2N$ electrons for $N$ atoms: two per atom. With $q = 1$ the lowest band is half full, and with $q = 3$ the second band is half full: both are metals. With $q = 2$ or $q = 4$ the electrons fill one or two bands exactly, and the next empty state lies across a gap: an insulator, or a semiconductor if the gap is small.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Band top', prompt: 'A Dirac comb has spacing $a = 0.40$ nm and some positive strength $\\alpha$. What is the energy at the top of its lowest band, in eV? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.', answer: 2.350, tol: 0.01, units: 'eV', hints: ['At the top of band 1, $ka = \\pi$, whatever $\\alpha$ is.'], solution: 'At $ka = \\pi$ the sine vanishes and the spikes drop out, so the top of band 1 is $E = \\dfrac{\\pi^2(\\hbar c)^2}{2\\,mc^2\\,a^2} = \\dfrac{9.870 \\times 38{,}927}{2 \\times 511{,}000 \\times 0.160}\\ \\text{eV} = 2.35$ eV, the ground energy of an infinite well $0.40$ nm wide. The state there has a node on every spike.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'Phase per cell', prompt: 'For a Dirac comb with $\\beta = 3$, the energy with $z = ka = 2.5$ is allowed. Find its Bloch phase per cell, $Ka$, in units of $\\pi$ (take the value between 0 and 1).', answer: 0.5264, tol: 0.01, hints: ['Evaluate $f(2.5) = \\cos 2.5 + 3\\,\\dfrac{\\sin 2.5}{2.5}$.', 'Then $Ka = \\arccos f$.'], solution: '$f(2.5) = \\cos 2.5 + 3\\cdot\\dfrac{\\sin 2.5}{2.5} = -0.801 + 3\\cdot\\dfrac{0.598}{2.5} = -0.801 + 0.718 = -0.083$. Since $|f| < 1$ the energy is allowed, and $Ka = \\arccos(-0.083) = 1.654 = 0.526\\pi$. The state with $Ka = -0.526\\pi$ has the same energy.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Swallowed by a gap', prompt: 'In a Dirac comb, the energy $E = 2.25\\,E_1$, which is $z = ka = 3\\pi/2$, lies inside the second band when the spikes are weak. As the spikes grow, the bottom of the second band climbs past it. What is the largest spike strength $\\beta$ for which this energy is still allowed?', answer: 4.7124, tol: 0.01, hints: ['At $z = 3\\pi/2$, $\\cos z = 0$ and $\\sin z = -1$. Evaluate $f(z) = \\cos z + \\beta\\sin z/z$ there.', 'The energy is allowed only while $|f| \\le 1$.'], solution: 'At $z = 3\\pi/2$, $f = 0 + \\beta\\cdot\\dfrac{-1}{3\\pi/2} = -\\dfrac{2\\beta}{3\\pi}$. The energy is allowed while $\\dfrac{2\\beta}{3\\pi} \\le 1$, that is, for $\\beta \\le \\dfrac{3\\pi}{2} = 4.71$. At $\\beta = 4.71$ the bottom of band 2 sits exactly at $2.25\\,E_1$, where $\\cos Ka = -1$, so $Ka = \\pi$. Stronger spikes squeeze band 2 toward its fixed top at $4E_1$ and leave this energy in the gap below it.' },
      { id: 'p6', level: 2, type: 'choice', tag: 'A full band', prompt: 'Why does a completely filled band carry no current, even when an electric field is applied?', choices: ['Electrons in a full band cannot move at all', 'For every filled state with $K$ there is a filled state with $-K$, and with no empty state nearby the field cannot change that balance', 'The field is screened out completely inside every solid', 'Full bands always lie below the bottom of the potential'], answer: 1, why: ['The electrons in a full band move; their states carry velocities in both directions.', 'Correct: the contributions cancel in pairs, and the exclusion principle blocks any rearrangement.', 'Fields act inside insulators; that is how capacitors work.', 'Band energies can lie anywhere relative to the potential.'], hints: ['Recall that $E(-K) = E(K)$. A current needs more electrons moving one way than the other.'], solution: 'In a full band every $K$ is occupied, and states at $K$ and $-K$ move in opposite directions with equal speed, so their currents cancel. To make a net current, the field would have to move electrons into states that favor one direction, but every state of the band is already full and the next empty state lies across the gap. So a full band carries no current; only a partly filled band, or electrons lifted across a small gap, can.' },
      { id: 'p7', level: 3, type: 'open', tag: 'Strong spikes', prompt: 'For strong spikes, $\\beta \\gg 1$, show that the lowest band of the Dirac comb has width $\\Delta E \\approx 4E_1/\\beta$, where $E_1 = \\pi^2\\hbar^2/2ma^2$. Interpret the result.', hints: ['The band ends at $z = \\pi$. Write its bottom as $z = \\pi - \\varepsilon$ and expand $f$ to first order in the small number $\\varepsilon$.', 'At the bottom of the band, $f = +1$. With $\\cos(\\pi - \\varepsilon) \\approx -1$ and $\\sin(\\pi - \\varepsilon) \\approx \\varepsilon$, you should find $\\varepsilon \\approx 2\\pi/\\beta$.'], solution: 'Let the band bottom be $z = \\pi - \\varepsilon$. Then $\\cos z = -\\cos\\varepsilon \\approx -1 + \\varepsilon^2/2$ and $\\sin z/z = \\sin\\varepsilon/(\\pi - \\varepsilon) \\approx \\varepsilon/\\pi$, so\n\n$$f \\approx -1 + \\frac{\\varepsilon^2}{2} + \\frac{\\beta\\varepsilon}{\\pi}.$$\n\nSetting $f = 1$ and dropping $\\varepsilon^2$ (small next to $\\beta\\varepsilon/\\pi$ when $\\beta \\gg 1$) gives $\\varepsilon \\approx 2\\pi/\\beta$. The band spans $E/E_1 = (z/\\pi)^2$ from $(1 - \\varepsilon/\\pi)^2 \\approx 1 - 2\\varepsilon/\\pi$ up to $1$, so\n\n$$\\Delta E \\approx \\frac{2\\varepsilon}{\\pi}\\,E_1 = \\frac{4E_1}{\\beta}.$$\n\nCheck: at $\\beta = 50$ the exact width is $0.0754\\,E_1$, against $4/\\beta = 0.080$. Interpretation: strong spikes nearly isolate the cells, each of which holds the level $E_1$ of an infinite well. Electrons can still tunnel through a spike, weakly, and that weak coupling between neighboring cells spreads the single level into a narrow band. Weaker coupling means a narrower band.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'High-energy gaps', prompt: 'Far up the spectrum, the gaps of the Dirac comb approach a fixed width. Expand $f(z)$ near $z = n\\pi$ to find that limiting width, and give it for $\\beta = 1.5$ in units of $E_1 = \\pi^2\\hbar^2/2ma^2$.', answer: 0.6079, tol: 0.01, hints: ['Near $z = n\\pi + \\varepsilon$, $\\cos z \\approx (-1)^n(1 - \\varepsilon^2/2)$ and $\\sin z/z \\approx (-1)^n\\varepsilon/n\\pi$.', 'The gap is where $|f| > 1$: $0 < \\varepsilon < 2\\beta/n\\pi$. Convert this range of $z$ to energy with $E = E_1(z/\\pi)^2$.'], solution: 'Near $z = n\\pi + \\varepsilon$, $f \\approx (-1)^n\\big[1 - \\tfrac{\\varepsilon^2}{2} + \\tfrac{\\beta\\varepsilon}{n\\pi}\\big]$, so $|f| > 1$ for $0 < \\varepsilon < 2\\beta/n\\pi$. The gap in $z$ shrinks like $1/n$, but energy grows like $z^2$: $\\Delta E \\approx E_1\\cdot\\dfrac{2z\\,\\Delta z}{\\pi^2} = E_1\\cdot\\dfrac{2n\\pi}{\\pi^2}\\cdot\\dfrac{2\\beta}{n\\pi} = \\dfrac{4\\beta}{\\pi^2}E_1$, the same for every $n$. For $\\beta = 1.5$: $4(1.5)/\\pi^2 = 0.608\\,E_1$. The exact gaps are $0.525$, $0.579$, $0.594$, and $0.600$ for $n = 1$ to $4$, closing in on this value. In units with $\\beta = m\\alpha a/\\hbar^2$, the limit is $2\\alpha/a$: a fixed energy set by the spike strength per unit length.' }
    ],
    keyIdeas: [
      'Between the spikes of a Dirac comb the electron is free. Bloch’s theorem supplies the neighboring cell, and the derivative jump at each spike stitches the cells together.',
      'Eliminating the amplitudes gives $\\cos Ka = \\cos z + \\beta\\sin z/z$ with $z = ka$ and $\\beta = m\\alpha a/\\hbar^2$. Energies with $|f(z)| > 1$ have no real $K$ and no state: the spectrum breaks into bands separated by gaps.',
      'Gaps open where the free parabola, folded into the zone, crosses itself. With repulsive spikes the band tops sit at the infinite-well energies $n^2E_1$, and stronger spikes squeeze each band toward its top.',
      'Each band holds $2N$ electrons. A partly filled band gives a metal; exactly filled bands give an insulator, or a semiconductor when the gap is about an electron volt.'
    ],
    equations: [
      { label: 'Derivative jump at a spike', tex: '\\psi\'(0^+) - \\psi\'(0^-) = \\frac{2m\\alpha}{\\hbar^2}\\,\\psi(0)' },
      { label: 'Dirac-comb band condition', tex: '\\cos Ka = \\cos z + \\beta\\,\\frac{\\sin z}{z}, \\quad z = ka,\\ \\ \\beta = \\frac{m\\alpha a}{\\hbar^2}' },
      { label: 'Band tops', tex: 'E_n^{\\text{top}} = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}' },
      { label: 'Capacity of a band', tex: 'N_{\\text{band}} = 2N\\ \\text{electrons for}\\ N\\ \\text{cells}' }
    ],
    terms: [
      { term: 'Dirac comb', def: 'A periodic row of delta spikes, $V = \\alpha\\sum_j\\delta(x - ja)$, the simplest solvable model of a crystal.' },
      { term: 'Energy band', def: 'A continuous range of allowed energies in a periodic potential, holding $2N$ electrons for $N$ cells.' },
      { term: 'Band gap', def: 'A range of energies between two bands where no states exist, because no real $K$ satisfies the band condition.' },
      { term: 'Metal', def: 'A solid whose highest occupied band is partly filled, so that a weak field can move electrons into empty states close by.' },
      { term: 'Insulator', def: 'A solid whose occupied bands are exactly full, with a wide gap to the next empty band.' },
      { term: 'Semiconductor', def: 'A solid whose bands are exactly filled at absolute zero but whose gap is small, about an electron volt, so that heat or light can lift electrons across it.' }
    ],
    further: [
      'N. W. Ashcroft and N. D. Mermin, *Solid State Physics*, chapters 8 and 9, develop band theory in three dimensions and the nearly free electron picture behind the gaps.',
      'C. Kittel, *Introduction to Solid State Physics*, chapter 7, treats the Kronig–Penney model, the comb’s finite-width cousin.'
    ]
  });
})();
