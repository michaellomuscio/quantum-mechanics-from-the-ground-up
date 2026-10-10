/* Part III · Unit 6 · Approximation methods, lessons 6.1 to 6.5 (edition 2).
   6.1 Perturbation theory: first-order energies     6.2 Perturbation theory: first-order states
   6.3 Second-order energies                          6.4 Degenerate perturbation theory
   6.5 Fine structure of hydrogen
   Canvas scenes use the edition-1 physics helpers in QM.u6 (src/sims/u6.js, loaded in edition 2) and the
   local helpers below. Every animation is a pure function of the scene state s. Inside the pictures the
   well runs from 0 to a = 1 with ħ = m = 1, so E₁ = π²/2, and a perturbation of strength λ is λE₁ f(x).
   Color code for the orders of perturbation theory, used in every lesson: zeroth order white,
   first order teal, second order coral, exact answers purple. */
(function () {
  'use strict';
  const PI = Math.PI;
  const u6 = () => QM.u6;

  // ---------- shared helpers ----------
  // memoize an expensive computation inside a scene
  function memo(g, key, fn) { g.state.memo = g.state.memo || {}; if (!(key in g.state.memo)) g.state.memo[key] = fn(); return g.state.memo[key]; }
  // infinite-well walls for the interval [0, 1] in frame F
  function walls(g, F, o) {
    o = o || {};
    const c = g.c, al = o.alpha === undefined ? 1 : o.alpha, y0 = F.y - 6, y1 = F.Y(o.floor === undefined ? 0 : o.floor);
    g.rect(F.X(F.xr[0]), y0, F.X(0) - F.X(F.xr[0]), y1 - y0, { fill: c.potential, alpha: al });
    g.rect(F.X(1), y0, F.X(F.xr[1]) - F.X(1), y1 - y0, { fill: c.potential, alpha: al });
    g.line(F.X(0), y0, F.X(0), y1, { color: c.potentialLine, width: 2, alpha: al });
    g.line(F.X(1), y0, F.X(1), y1, { color: c.potentialLine, width: 2, alpha: al });
    if (o.labels !== false) {
      g.text('0', F.X(0), y1 + 24, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: al });
      g.text('a', F.X(1), y1 + 24, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: al });
    }
  }
  const psiW = (n, x) => Math.SQRT2 * Math.sin(n * PI * x);
  // probability that well state n lies in [u1, u2] (units of a)
  const probIn = (n, u1, u2) => (u2 - u1) - (Math.sin(2 * n * PI * u2) - Math.sin(2 * n * PI * u1)) / (2 * n * PI);
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);

  // =====================================================================================
  // 6.1  Perturbation theory: first-order energies
  // =====================================================================================
  QM.lesson({
    id: 'q6l1',
    title: 'Perturbation theory: first-order energies',
    hook: 'Add a small change to a problem you have solved, and each energy shifts by the average of the change over the old state.',
    objectives: [
      'Split a Hamiltonian into a solved part $H^0$ and a small perturbation $\\lambda H\'$, and expand the energies and states in powers of $\\lambda$.',
      'Collect the terms with each power of $\\lambda$ separately, and derive the first-order energy $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$.',
      'Compute first-order shifts as averages of the perturbation over the unperturbed density, using symmetry where it helps.',
      'Check a first-order result against an exact answer, and recognize that its error grows like $\\lambda^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.1', title: 'Perturbation theory', sub: 'First-order energies: what a small change does to the levels of a problem you have already solved' },
        say: [
          'Welcome to Unit Six, on approximation methods.',
          'Only a handful of quantum problems can be solved exactly: the square well, the oscillator, hydrogen, and a few more.',
          'Real systems are usually one of those problems plus a small extra piece. This lesson shows how that piece moves the energy levels.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A solved problem with a small change', 'Recall: power series in a small number $\\lambda$', 'Splitting $H = H^0 + \\lambda H\'$ and expanding', 'Collecting the terms with one power of $\\lambda$', 'The first-order energy, checked against exact numbers'] },
        say: [
          'Here is the plan.',
          'We start with a problem we have solved, and make a small change to it.',
          'Then we recall power series, the tool that organizes the whole method.',
          'We split the Hamiltonian into a solved part and a small part, and expand the unknown energies and states.',
          'Collecting terms one power at a time gives a simple formula for the first correction to each energy.',
          'Finally, we test that formula against exact numbers from a computer.'
        ],
        hold: 1
      },
      {
        section: 'A small change',
        show: {
          type: 'canvas', title: 'A small bump in a solved problem',
          draw(g, s) {
            const c = g.c, X = u6();
            const F = g.frame(330, 150, 620, 450, [-0.16, 1.16], [-0.4, 11.4]);
            walls(g, F);
            const lam = s.cue >= 1 ? 1.0 * g.U.easeInOut((s.T - s.cues[1]) / 3.2) : 0;
            const key = Math.round(lam * 40);
            const st = memo(g, 'b' + key, () => X.wellStates('bump', key / 40, 0.5, 3));
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
            if (key > 0) {
              g.rect(F.X(0.4), F.Y(key / 40), F.X(0.6) - F.X(0.4), F.Y(0) - F.Y(key / 40), { fill: c.potential });
              g.line(F.X(0.4), F.Y(key / 40), F.X(0.6), F.Y(key / 40), { color: c.potentialLine, width: 1.5 });
            }
            [1, 4, 9].forEach(E => g.hline(F, E, { color: c.fg3, width: 1, x0: 0, x1: 1, alpha: 0.55 }));
            const amps = [0.95, 1.4, 1.3], cols = [c.purple, c.teal, c.sky];
            st.E.forEach((E, k) => {
              const psi = st.psi[k]; let mx = 1e-9; for (let i = 0; i < psi.length; i++) mx = Math.max(mx, Math.abs(psi[i]));
              const ys = new Float64Array(psi.length); for (let i = 0; i < psi.length; i++) ys[i] = E + amps[k] * psi[i] / mx;
              g.hline(F, E, { color: cols[k], width: 2, x0: 0, x1: 1, alpha: g.alpha(s, 0) });
              g.path(F, st.x, ys, { color: cols[k], width: 2.6, alpha: g.alpha(s, 0) });
              g.text('n = ' + (k + 1), F.X(1.16) + 20, F.Y(E), { font: 'mono', size: 18, color: cols[k], alpha: g.alpha(s, 0) });
            });
            if (s.cue >= 1) g.tex('vb', 'V_0', F.X(0.6) + 14, F.Y(key / 80), { size: 24, color: c.fg2, alpha: g.alpha(s, 1), anchor: 'w' });
            g.md('cap', 'Thin gray lines: the old levels. Colored: the exact levels with the bump, computed numerically.', 640, 650, { size: 22, color: c.fg2, alpha: g.alpha(s, 2), width: 1000 });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const E0 = st.E[0], x = F.X(-0.16) - 26;
              g.line(x, F.Y(1), x, F.Y(E0), { color: c.gold, width: 3, alpha: a3 });
              g.line(x - 8, F.Y(1), x + 8, F.Y(1), { color: c.gold, width: 2, alpha: a3 });
              g.line(x - 8, F.Y(E0), x + 8, F.Y(E0), { color: c.gold, width: 2, alpha: a3 });
              g.md('sh', 'a small shift', x - 16, F.Y((1 + E0) / 2), { size: 21, color: c.gold, anchor: 'e', alpha: a3 });
            }
          }
        },
        say: [
          'Here is a problem you solved in Unit Two: the infinite square well, with its ladder of levels and their states.',
          'Now raise a small bump in the middle of the floor, one fifth of the well wide.',
          'With the bump, the Schrödinger equation has no simple formula for its solutions. A computer can still find them, and they are drawn here in color.',
          'Look at the ground level. It moves up only a little. Perturbation theory turns that observation into a calculation.'
        ]
      },
      {
        section: 'Power series',
        show: {
          type: 'eq', title: 'Recall: a power series in a small number',
          lines: [
            { tex: 'f(\\lambda) = f(0) + \\lambda\\,f\'(0) + \\tfrac12\\lambda^2 f\'\'(0) + \\cdots', note: 'Taylor series (calculus)', at: 1 },
            { tex: 'c_0 + c_1\\lambda + c_2\\lambda^2 + \\cdots = 0 \\quad \\text{for every small } \\lambda', at: 2 },
            { tex: '\\Longrightarrow\\quad c_0 = 0, \\quad c_1 = 0, \\quad c_2 = 0, \\ \\dots', note: 'one power of $\\lambda$ at a time', at: 3, box: true }
          ]
        },
        say: [
          'First, a tool from calculus.',
          'A smooth function of a small number lambda can be written as a power series: its value at zero, plus lambda times its slope there, plus a lambda squared term, and so on.',
          'Now suppose a power series in lambda equals zero for every small lambda.',
          'Then every coefficient is zero. Setting lambda to zero shows that the first coefficient vanishes. Then divide by lambda and repeat for the next one.',
          'This one idea runs the whole method: collect the terms with the same power of lambda, and set each collection to zero.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'A warm-up: the square root of $4 + \\lambda$', size: 'sm',
          lines: [
            { tex: 'x^2 = 4 + \\lambda, \\qquad x = x_0 + \\teal{\\lambda x_1} + \\coral{\\lambda^2 x_2} + \\cdots', note: 'unknown coefficients', at: 1 },
            { tex: 'x^2 = x_0^2 + \\teal{2\\lambda x_0x_1} + \\coral{\\lambda^2\\big(x_1^2 + 2x_0x_2\\big)} + \\cdots', note: 'square, then group by powers', at: 2 },
            { tex: '\\lambda^0:\\quad x_0^2 = 4 \\;\\Rightarrow\\; x_0 = 2', at: 3 },
            { tex: '\\teal{\\lambda^1:\\quad 2x_0x_1 = 1 \\;\\Rightarrow\\; x_1 = \\tfrac14}', at: 4 },
            { tex: '\\coral{\\lambda^2:\\quad x_1^2 + 2x_0x_2 = 0 \\;\\Rightarrow\\; x_2 = -\\tfrac{1}{64}}', at: 4 },
            { tex: '\\sqrt{4 + \\lambda} = 2 + \\teal{\\tfrac{\\lambda}{4}} - \\coral{\\tfrac{\\lambda^2}{64}} + \\cdots', note: 'the Taylor series agrees', at: 5, box: true }
          ]
        },
        say: [
          'Here is the method on a problem whose answer we know: the root of x squared equals four plus lambda that starts at two.',
          'Write the root as a power series in lambda with unknown coefficients x zero, x one, and x two. The colors mark the orders: white for zeroth order, teal for first, coral for second.',
          'Square the series, keep every term up to lambda squared, and group the terms by their power of lambda.',
          'Now match powers on the two sides. With no lambda at all, x zero squared equals four, so x zero is two.',
          'With one power of lambda, two x zero x one equals one, so x one is a quarter. With two powers, the coral terms must add to zero, so x two is minus one sixty-fourth.',
          'The result agrees with the Taylor series of the square root. Each order took one simple equation, solved using the orders before it.'
        ],
        hold: 1
      },
      {
        section: 'Splitting the Hamiltonian',
        show: {
          type: 'eq', title: 'A solved part plus a small part',
          lines: [
            { tex: 'H = H^0 + \\lambda H\'', note: '$H^0$: solved. $H\'$: the perturbation', at: 1, box: true },
            { tex: 'H^0\\ket{\\psi_n^0} = E_n^0\\ket{\\psi_n^0}, \\qquad \\braket{\\psi_m^0}{\\psi_n^0} = \\delta_{mn}', note: 'known energies and orthonormal states (Lesson 3.5)', at: 2 },
            { tex: '\\lambda = 0:\\ H^0, \\qquad \\lambda = 1:\\ H^0 + H\'', note: '$\\lambda$ is a dial for bookkeeping', at: 3 }
          ]
        },
        say: [
          'Now the quantum problem.',
          'Write the Hamiltonian as H zero, a part we have solved, plus lambda times H prime, the small extra piece. H prime is called the perturbation.',
          'We know H zero completely: its energies E n zero, and its states psi n zero, which form an orthonormal basis, as in Lesson 3.5. A superscript zero always means the unperturbed problem.',
          'Lambda is a dial. At zero we have the old problem, and at one the real one. Each power of lambda counts how many times the small piece appears.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Expand the unknowns in powers of $\\lambda$',
          lines: [
            { tex: 'E_n = E_n^0 + \\teal{\\lambda E_n^1} + \\coral{\\lambda^2 E_n^2} + \\cdots', at: 1 },
            { tex: '\\ket{\\psi_n} = \\ket{\\psi_n^0} + \\teal{\\lambda\\ket{\\psi_n^1}} + \\coral{\\lambda^2\\ket{\\psi_n^2}} + \\cdots', at: 2 },
            { tex: 'H\\ket{\\psi_n} = E_n\\ket{\\psi_n}', note: 'must hold for every $\\lambda$', at: 3, box: true }
          ]
        },
        say: [
          'The exact energy and state of level n depend on lambda. Expand both, just as we expanded the root.',
          'The energy is the old energy, plus lambda times a first-order correction, written E n with a superscript one, plus lambda squared times a second-order correction, and so on.',
          'The state is expanded the same way. In every symbol, the superscript counts the order.',
          'These series must satisfy the Schrödinger equation, H psi equals E psi, for every lambda. For now we assume no other state shares the energy of level n. Lesson 6.4 treats that case.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Substitute, and collect powers of $\\lambda$', size: 'sm',
          lines: [
            { tex: 'H\\ket{\\psi_n} = \\big(H^0 + \\teal{\\lambda H\'}\\big)\\big(\\ket{\\psi_n^0} + \\teal{\\lambda\\ket{\\psi_n^1}} + \\cdots\\big)', at: 1 },
            { tex: '= H^0\\ket{\\psi_n^0} + \\teal{\\lambda\\big(H^0\\ket{\\psi_n^1} + H\'\\ket{\\psi_n^0}\\big)} + \\coral{\\lambda^2(\\dots)}', at: 1 },
            { tex: 'E_n\\ket{\\psi_n} = E_n^0\\ket{\\psi_n^0} + \\teal{\\lambda\\big(E_n^0\\ket{\\psi_n^1} + E_n^1\\ket{\\psi_n^0}\\big)} + \\coral{\\lambda^2(\\dots)}', at: 2 },
            { tex: '\\lambda^0:\\quad H^0\\ket{\\psi_n^0} = E_n^0\\ket{\\psi_n^0}', note: 'the old equation', at: 3 },
            { tex: '\\teal{\\lambda^1:\\quad H^0\\ket{\\psi_n^1} + H\'\\ket{\\psi_n^0} = E_n^0\\ket{\\psi_n^1} + E_n^1\\ket{\\psi_n^0}}', note: 'the first-order equation', at: 4, box: true }
          ]
        },
        say: [
          'Substitute the two series into the equation and multiply out, keeping track of the powers of lambda.',
          'On the left, H zero times psi n zero has no lambda. One power of lambda appears in two products: H zero times psi n one, and H prime times psi n zero.',
          'On the right, the energy series times the state series gives E n zero psi n zero, and then one power of lambda, again from two products.',
          'Now match powers, as in the warm-up. The terms with no lambda repeat the unperturbed equation, which we already know is true.',
          'The terms with one power of lambda give the first-order equation, boxed in teal. It links the two unknowns, E n one and psi n one.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Take the inner product with $\\ket{\\psi_n^0}$', size: 'sm',
          lines: [
            { tex: '\\mel{\\psi_n^0}{H^0}{\\psi_n^1} + \\mel{\\psi_n^0}{H\'}{\\psi_n^0} = E_n^0\\braket{\\psi_n^0}{\\psi_n^1} + E_n^1\\braket{\\psi_n^0}{\\psi_n^0}', at: 1 },
            { tex: '\\mel{\\psi_n^0}{H^0}{\\psi_n^1} = E_n^0\\braket{\\psi_n^0}{\\psi_n^1}', note: '$H^0$ is Hermitian: let it act to the left (Lesson 3.4)', at: 2 },
            { tex: '\\braket{\\psi_n^0}{\\psi_n^0} = 1', note: 'normalized', at: 3 },
            { tex: '\\teal{E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}}', at: 4, box: true, size: 44 }
          ]
        },
        say: [
          'We want E n one, but the equation also contains the unknown state psi n one. One move removes it.',
          'Take the inner product of both sides with psi n zero. Every term becomes a number.',
          'H zero is Hermitian, so it can act to the left, on psi n zero, where it gives E n zero, as in Lesson 3.4. The first terms on the two sides then match, and cancel.',
          'The state psi n zero is normalized, so its inner product with itself is one.',
          'What survives is the central result of this lesson. The first-order shift is the expectation value of H prime in the unperturbed state.'
        ],
        hold: 1.2,
        ask: { q: 'Which fact made the two terms containing the unknown $\\ket{\\psi_n^1}$ cancel?', choices: ['$H^0$ is Hermitian, so it can act to the left on $\\bra{\\psi_n^0}$', '$H\'$ is small', '$\\ket{\\psi_n^1}$ is normalized', 'The dial is set to $\\lambda = 1$'], answer: 0, explain: 'Acting to the left, $H^0$ turns $\\mel{\\psi_n^0}{H^0}{\\psi_n^1}$ into $E_n^0\\braket{\\psi_n^0}{\\psi_n^1}$, which is exactly the term on the right. That uses only $H^{0\\dagger} = H^0$ and a real $E_n^0$. The size of $H\'$ and the normalization of $\\ket{\\psi_n^1}$ played no part, and $\\lambda$ had already been factored out.' }
      },
      {
        show: {
          type: 'eq', title: 'In words: an average over the old density',
          lines: [
            { tex: 'E_n^1 = \\int \\psi_n^{0*}(x)\\,V\'(x)\\,\\psi_n^0(x)\\,\\dd x', note: 'when $H\' = V\'(x)$ (Lesson 3.2)', at: 1 },
            { tex: '= \\int V\'(x)\\,\\abs{\\psi_n^0(x)}^2\\,\\dd x', note: 'the change, weighted by the old density', at: 2 },
            { tex: 'E_n \\approx E_n^0 + \\teal{E_n^1}', note: 'with the dial at $\\lambda = 1$', at: 3, box: true }
          ]
        },
        say: [
          'Translate the bracket into an integral.',
          'When the perturbation is an extra potential energy, V prime of x, the bracket is the integral of psi n zero star, times V prime, times psi n zero, as in Lesson 3.2.',
          'The two copies of psi combine into the probability density. So the shift is the extra potential, averaged over where the particle was likely to be before the change.',
          'In words: to first order, a small change moves each level by the average of the change over the old state. With the dial set to one, the energy is E n zero plus E n one.'
        ],
        hold: 1.5
      },
      {
        section: 'Pictures and checks',
        show: {
          type: 'canvas', title: 'The shift is the height times the probability under the bump',
          draw(g, s) {
            const c = g.c, cols = [c.purple, c.teal, c.coral];
            const a0 = g.alpha(s, 0);
            [1, 2, 3].forEach((n, i) => {
              const on = g.alpha(s, i + 1), a = a0 * (0.35 + 0.65 * on);
              const F = g.frame(110 + i * 370, 210, 320, 300, [-0.08, 1.08], [-0.1, 2.3]);
              g.rect(F.X(0.4), F.Y(2.3), F.X(0.6) - F.X(0.4), F.Y(-0.1) - F.Y(2.3), { fill: c.potential, alpha: 0.75 * a0 });
              g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
              g.line(F.X(0), F.Y(2.3), F.X(0), F.Y(0), { color: c.potentialLine, width: 2, alpha: a0 });
              g.line(F.X(1), F.Y(2.3), F.X(1), F.Y(0), { color: c.potentialLine, width: 2, alpha: a0 });
              const xs = [], ys = [], xi = [], yi = [];
              for (let k = 0; k <= 300; k++) { const x = k / 300, d = 2 * Math.pow(Math.sin(n * PI * x), 2); xs.push(x); ys.push(d); if (x >= 0.4 && x <= 0.6) { xi.push(x); yi.push(d); } }
              g.area(F, xs, ys, { color: cols[i], alpha: 0.16 * a });
              g.area(F, xi, yi, { color: cols[i], alpha: 0.8 * on });
              g.path(F, xs, ys, { color: cols[i], width: 2.6, alpha: a });
              g.tex('h' + i, '|\\psi_' + n + '^0|^2', F.X(0.5), F.y - 36, { size: 26, color: cols[i], alpha: a });
              g.tex('v' + i, 'E_' + n + '^1 = ' + probIn(n, 0.4, 0.6).toFixed(3) + '\\,V_0', F.X(0.5), F.Y(-0.1) + 40, { size: 26, alpha: on });
            });
            g.md('cap', 'Gray band: a bump of height $V_0$ over the middle fifth of the well. Bright fill: the old probability under it.', 640, 640, { size: 22, color: c.fg2, width: 1060, alpha: a0 });
          }
        },
        say: [
          'Back to the bump. Its height is V zero over the middle fifth of the well, and it is zero everywhere else.',
          'So the average is V zero times the probability of being under the bump. The ground state piles up in the middle, and it shifts by almost four tenths of V zero.',
          'The second state has a node at the center. Little of its probability lies under the bump, so it shifts by only five hundredths of V zero.',
          'The third state peaks in the middle again, and shifts by about three tenths.'
        ],
        ask: { q: 'The same bump is moved off center, to cover $0.15a < x < 0.35a$. Which of the first three levels now shifts the most at first order?', choices: ['$n = 1$', '$n = 2$', '$n = 3$', 'All three shift equally'], answer: 1, explain: 'The shift is $V_0$ times the old probability under the bump. $\\psi_2^0$ has a peak at $x = a/4$, right inside the new position, so $E_2^1 = 0.351\\,V_0$. Levels 1 and 3 have only $0.200$ of their probability there, so each shifts by $0.200\\,V_0$.' }
      },
      {
        show: {
          type: 'sim', title: 'Exact versus first order as the bump grows', sim: 'perturbation',
          config: { kind: 'bump', kinds: ['bump', 'tilt'], lambda: 0.3, level: 1, orders: [1], anim: [{ at: 1, to: { lambda: 1.2 }, dur: 2.6, delay: 1.2 }, { at: 2, to: { lambda: 4.4 }, dur: 3.6 }] }
        },
        say: [
          'How good is first order? This simulation solves the bumped well exactly, for comparison.',
          'On the left are the exact levels and states. At the upper right, bars compare the exact shift of each of the first four levels, in purple, with first order, in teal.',
          'For a small bump the bars agree. As the bump grows they drift apart, and first order comes out too high for the ground state.',
          'The lower panel plots the error against lambda on logarithmic axes. Its slope is two: the error grows like lambda squared, the size of the first term we dropped.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Shifts you can find without an integral', cols: 3,
          cards: [
            { k: '01 · A constant', head: '$V_0$ added everywhere', body: 'The average of a constant is the constant, so every level rises by $V_0$. Here first order is the whole answer.', at: 1 },
            { k: '02 · A tilt', head: '$H\' = \\varepsilon x$ across the well', body: 'Every density of the well is symmetric about the center, so $\\langle x\\rangle = a/2$ and every level rises by $\\varepsilon a/2$.', at: 2 },
            { k: '03 · An odd change', head: '$V\'(a - x) = -V\'(x)$', body: 'Averaged over a density that is symmetric about the center, it gives zero. No level moves at first order.', at: 3 }
          ]
        },
        say: [
          'Symmetry often gives a first-order shift with no integral at all.',
          'Add a constant everywhere, and every level rises by that constant, exactly.',
          'Tilt the floor by adding epsilon x. Every density of the well is symmetric about the center, so the average position is a over two, and every level rises by epsilon a over two.',
          'And a change that is odd about the center averages to zero over every symmetric density, so no level moves at first order. Lesson 6.3 finds what happens at the next order.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Split $H = H^0 + \\lambda H\'$ and expand $E_n$ and $\\ket{\\psi_n}$ in powers of $\\lambda$.',
            'Collect one power of $\\lambda$ at a time: order zero repeats the old problem, order one gives the first-order equation.',
            'Projecting onto $\\ket{\\psi_n^0}$ gives $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$: the perturbation averaged over the old density.',
            'The error of $E_n^0 + E_n^1$ grows like $\\lambda^2$. Next: how the state changes.'
          ]
        },
        say: [
          'To recap.',
          'We split the Hamiltonian into a solved part and a small perturbation, and expanded the energy and state in powers of lambda.',
          'Collecting one power at a time, order zero gave back the old problem, and order one gave the first-order equation.',
          'Projecting onto the old state removed the unknown correction to the state. What remained is the first-order shift: the perturbation averaged over the old density.',
          'Its error grows like lambda squared. In the next lesson, the same equation tells us how the state itself changes.'
        ]
      }
    ],
    explore: [
      {
        sim: 'perturbation', title: 'Exact levels versus first-order theory',
        config: { mode: 'levels', kind: 'bump', kinds: ['bump', 'tilt'], lambda: 1, level: 1, orders: [1], lockMode: true },
        intro: 'An infinite well with $\\hbar = m = a = 1$, so energies are in units of $E_1 = \\pi^2/2$. The perturbation is $H\' = \\lambda E_1 f(x)$, where $f$ is a bump of height 1 over a fifth of the well (centered at $x_0$), or the tilt $f = x/a$. The exact energies come from a fine finite-difference solution of the full problem; the first-order energies are $E_n^0 + \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$.',
        tasks: [
          'With the **Bump** at $\\lambda = 1$, predict which of the four levels shifts the least, then check the bars. Move the bump to $x_0/a = 0.25$ and explain the new ranking from the shapes of $|\\psi_n^0|^2$.',
          'Keep the bump centered and raise $\\lambda$ slowly from 0. For level 1, is the exact energy above or below the first-order value? Check levels 2 and 3 as well. (Problem 8 proves which way the ground state must go.)',
          'Read the slope of the error line on the log-log plot for level 1. Predict what happens to the error when you halve $\\lambda$, then try it with the readouts.',
          'Choose the **Tilt**. Before you look, predict the four first-order bars. Then set $\\lambda = 3$ and find which exact level departs most from its first-order value.'
        ]
      }
    ],
    examples: [
      {
        title: 'A thin layer off center',
        prompt: 'An electron is confined to an infinite well of width $a = 6.00$ nm, so $E_1 = 10.45$ meV and $E_2 = 41.8$ meV. A thin layer of a different material adds $V_0 = 6.00$ meV to the potential energy between $x = 0.60a$ and $x = 0.75a$. Find the first-order shifts of the two lowest levels, and compare them with an exact solution.',
        steps: [
          '**The formula.** The perturbation is $V_0$ inside the layer and zero outside, so $E_n^1 = \\int V\'|\\psi_n^0|^2\\,\\dd x = V_0P_n$, where $P_n$ is the probability of finding the electron in the layer before the layer was added.',
          '**Change variables.** With $u = x/a$, the density is $|\\psi_n^0|^2\\,\\dd x = 2\\sin^2(n\\pi u)\\,\\dd u$, so $P_n = \\displaystyle\\int_{0.60}^{0.75} 2\\sin^2(n\\pi u)\\,\\dd u$.',
          '**Half-angle identity.** Write $2\\sin^2\\theta = 1 - \\cos 2\\theta$ and integrate: $P_n = 0.15 - \\dfrac{\\sin(1.5n\\pi) - \\sin(1.2n\\pi)}{2n\\pi}$.',
          '**Ground state.** For $n = 1$: $\\sin(1.5\\pi) = -1$ and $\\sin(1.2\\pi) = -0.5878$, so $P_1 = 0.15 + \\dfrac{0.4122}{2\\pi} = 0.2156$ and $E_1^1 = 6.00 \\times 0.2156 = 1.29$ meV.',
          '**First excited state.** For $n = 2$: $\\sin(3\\pi) = 0$ and $\\sin(2.4\\pi) = 0.9511$, so $P_2 = 0.15 + \\dfrac{0.9511}{4\\pi} = 0.2257$ and $E_2^1 = 1.35$ meV.',
          '**Is the change small?** Both shifts are about 4 percent of the spacing $E_2 - E_1 = 31.3$ meV, so the old states should still describe the electron well.',
          '**Check.** A finite-difference solution of the full problem gives shifts of 1.23 meV and 1.39 meV. First order is 5 percent high for level 1 and 2.5 percent low for level 2. The off-center layer couples the two levels, and Lesson 6.3 shows that such a coupling pushes them apart at second order.'
        ],
        takeaway: 'For a perturbation that is constant on a region, the first-order shift is a height times an old probability. Comparing the shifts with the level spacing tells you whether to trust the result.'
      },
      {
        title: 'A dimple in an atom trap',
        prompt: 'A rubidium atom sits in the ground state of a harmonic trap with $\\omega/2\\pi = 1.00$ kHz, so its oscillator length is $x_0 = \\sqrt{\\hbar/m\\omega} = 0.341\\ \\mu$m. A second, tightly focused laser beam adds a dimple $V\'(x) = -V_0\\,e^{-x^2/b^2}$ with $V_0/h = 200$ Hz and $b = 0.500\\ \\mu$m. Find the first-order shift of the ground-state energy, as a frequency.',
        steps: [
          '**The old state.** The oscillator ground state is $\\psi_0 = (\\pi x_0^2)^{-1/4}e^{-x^2/2x_0^2}$ (Lesson 2.10), so its density is $|\\psi_0|^2 = \\dfrac{1}{\\sqrt\\pi\\,x_0}\\,e^{-x^2/x_0^2}$.',
          '**The average.** $E_0^1 = \\displaystyle\\int V\'|\\psi_0|^2\\,\\dd x = -\\frac{V_0}{\\sqrt\\pi\\,x_0}\\int_{-\\infty}^{\\infty} e^{-cx^2}\\,\\dd x$, where the two exponents combine into $c = \\dfrac{1}{x_0^2} + \\dfrac{1}{b^2}$.',
          '**Gaussian integral.** From Lesson M2.4, $\\displaystyle\\int_{-\\infty}^{\\infty} e^{-cx^2}\\,\\dd x = \\sqrt{\\pi/c}$.',
          '**Simplify.** $E_0^1 = -\\dfrac{V_0}{\\sqrt\\pi\\,x_0}\\sqrt{\\dfrac{\\pi}{c}} = -\\dfrac{V_0}{x_0\\sqrt{c}} = -\\dfrac{V_0}{\\sqrt{1 + x_0^2/b^2}}$.',
          '**Numbers.** $x_0/b = 0.682$, so $1 + x_0^2/b^2 = 1.465$ and its square root is $1.210$. Then $E_0^1/h = -200/1.210 = -165$ Hz.',
          '**Limits.** For a wide dimple, $b \\gg x_0$, the shift tends to $-V_0$: the atom sits at the bottom of the dimple. For a narrow one it tends to $-V_0b/x_0$, which goes to zero: the dimple covers too little of the cloud.',
          '**Check.** The spacing of the trap levels is $h \\times 1000$ Hz, six times the shift. Solving the full problem numerically gives $-166$ Hz.'
        ],
        takeaway: 'With a Gaussian state and a Gaussian perturbation, the first-order shift is a single Gaussian integral. Checking the limits, wide and narrow, is a fast way to catch algebra mistakes.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Height times probability', prompt: 'A thin barrier layer adds 15.0 meV to the potential energy over a small region. Before the layer was added, an electron in the ground state had probability 0.180 of being found in that region. What is the first-order shift of the ground-state energy, in meV?', answer: 2.70, units: 'meV', hints: ['The first-order shift is the extra potential energy, averaged over the old density.', 'The extra potential is 15.0 meV inside the region and zero outside.'], solution: '$E^1 = \\int V\'|\\psi^0|^2\\,\\dd x = (15.0\\ \\text{meV})\\int_{\\text{region}}|\\psi^0|^2\\,\\dd x = 15.0 \\times 0.180 = 2.70$ meV. The level rises, as any added positive potential must make it do at first order.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'What you need', prompt: 'To compute the first-order shift of level 3, which information is required?', choices: ['The perturbation $H\'$ and the unperturbed state $\\psi_3^0$ only', 'The exact perturbed state $\\psi_3$', 'All the unperturbed states and all their energies', 'The exact energy $E_3$'], answer: 0, why: ['Right: $E_3^1 = \\mel{\\psi_3^0}{H\'}{\\psi_3^0}$ uses nothing else.', 'If we knew the exact state we would not need perturbation theory. The first-order shift uses only the old state.', 'The other levels enter at second order (Lesson 6.3), not at first.', 'The exact energy is what we are trying to approximate.'], hints: ['Look at the boxed formula from the lecture. Which state appears in it?'], solution: '$E_3^1 = \\mel{\\psi_3^0}{H\'}{\\psi_3^0}$ needs only $H\'$ and the unperturbed state of level 3. That is what makes first order so cheap: one average over one known state.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'A tilt and a spectrum', prompt: 'An electron in an infinite well is placed in a weak uniform electric field along the well, which adds $H\' = eFx$. To first order, how does the frequency of the photon emitted when the electron drops from level 3 to level 1 change?', choices: ['It does not change', 'It rises by $eFa/2h$', 'It falls by $eFa/2h$', 'It rises by $eFa/h$'], answer: 0, why: ['Right. Every level shifts by the same $eFa/2$, so every energy difference stays the same.', 'Both levels move, by the same amount.', 'The levels move up together, not apart.', 'The shift of each level is $eFa/2$, and the difference between two equal shifts is zero.'], hints: ['First find the first-order shift of each level. What is $\\langle x\\rangle$ in any state of the well?'], solution: 'Each density $|\\psi_n^0|^2$ is symmetric about the center, so $\\langle x\\rangle = a/2$ and $E_n^1 = eFa/2$ for every $n$. The photon energy $E_3 - E_1$ is unchanged at first order. A uniform field changes this spectrum only at second order, where the levels move by different amounts.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Order by order', prompt: 'The equation $x^2 + \\lambda x = 9$ has a root near $x = 3$. Write $x = x_0 + \\lambda x_1 + \\cdots$, substitute, and collect powers of $\\lambda$. What is $x_1$?', answer: -0.5, tolAbs: 1e-6, hints: ['Order $\\lambda^0$: $x_0^2 = 9$, so $x_0 = 3$.', 'Order $\\lambda^1$: $x^2$ contributes $2x_0x_1$ and $\\lambda x$ contributes $x_0$.'], solution: 'Substituting, $x_0^2 + \\lambda(2x_0x_1 + x_0) + \\cdots = 9$. Order zero: $x_0 = 3$. Order one: $2x_0x_1 + x_0 = 0$, so $x_1 = -\\tfrac12$. Check with the quadratic formula: $x = \\tfrac12\\big(-\\lambda + \\sqrt{\\lambda^2 + 36}\\big) = 3 - \\tfrac{\\lambda}{2} + \\tfrac{\\lambda^2}{24} - \\cdots$, whose first-order coefficient is $-\\tfrac12$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A smooth hump', prompt: 'A gate electrode above an infinite well of width $a$ raises the potential energy by $H\' = V_0\\sin^2(\\pi x/a)$, which is $V_0$ at the center and zero at the walls. With $V_0 = 8.00$ meV, find the first-order shift of the ground-state energy, in meV.', answer: 6.00, units: 'meV', hints: ['$E_1^1 = \\dfrac{2V_0}{a}\\displaystyle\\int_0^a \\sin^2\\frac{\\pi x}{a}\\,\\sin^2\\frac{\\pi x}{a}\\,\\dd x$.', 'With $u = \\pi x/a$, you need $\\displaystyle\\int_0^\\pi \\sin^4 u\\,\\dd u = \\frac{3\\pi}{8}$. One route: $\\sin^4 u = \\tfrac14(1 - \\cos 2u)^2$, and expand.'], solution: 'With $u = \\pi x/a$: $E_1^1 = \\dfrac{2V_0}{\\pi}\\displaystyle\\int_0^\\pi\\sin^4u\\,\\dd u$. Expanding $\\sin^4u = \\tfrac14(1 - 2\\cos 2u + \\cos^2 2u)$, the middle term integrates to zero and $\\cos^2 2u$ averages to $\\tfrac12$, so the integral is $\\tfrac14(\\pi + \\tfrac{\\pi}{2}) = \\tfrac{3\\pi}{8}$. Then $E_1^1 = \\tfrac34V_0 = 6.00$ meV. The ground state crowds into the middle, where the hump is highest. For every $n \\ge 2$ the same calculation gives exactly $V_0/2 = 4.00$ meV, the average of the hump over the whole well.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'The first excited state in a dimple', prompt: 'In the atom trap of Worked example 2, take a dimple with $V_0/h = 400$ Hz and width $b = 2x_0$. Find the first-order shift of the first excited state, $E_1^1/h$, in Hz. The first excited density is $|\\psi_1|^2 = \\dfrac{2}{\\sqrt\\pi\\,x_0^3}\\,x^2e^{-x^2/x_0^2}$.', answer: -286.2, tol: 0.01, units: 'Hz', hints: ['$E_1^1 = -\\dfrac{2V_0}{\\sqrt\\pi\\,x_0^3}\\displaystyle\\int x^2e^{-cx^2}\\,\\dd x$ with $c = 1/x_0^2 + 1/b^2$.', 'From Lesson M2.4, $\\displaystyle\\int_{-\\infty}^\\infty x^2e^{-cx^2}\\,\\dd x = \\frac{\\sqrt\\pi}{2c^{3/2}}$.'], solution: 'Using the Gaussian moment, $E_1^1 = -\\dfrac{2V_0}{\\sqrt\\pi\\,x_0^3}\\cdot\\dfrac{\\sqrt\\pi}{2c^{3/2}} = -\\dfrac{V_0}{(x_0^2c)^{3/2}} = -\\dfrac{V_0}{(1 + x_0^2/b^2)^{3/2}}$. With $b = 2x_0$, $1 + \\tfrac14 = 1.25$ and $1.25^{3/2} = 1.398$, so $E_1^1/h = -400/1.398 = -286$ Hz. The excited state shifts less than the ground state would ($-400/\\sqrt{1.25} = -358$ Hz), because its density has a node exactly at the center of the dimple. A numerical solution of the full problem gives $-289$ Hz.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Reading the formula', prompt: 'Which statements about the first-order shift $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$ are true? Select all that apply.', choices: ['If $H\' \\ge 0$ everywhere, no level moves down at first order.', 'The first-order shift of level $n$ depends on the energies of the other levels.', 'If $H\'$ is zero wherever $|\\psi_n^0|^2$ is appreciable, the first-order shift of level $n$ is small.', 'Multiplying $H\'$ by 3 multiplies every first-order shift by 3.', 'Computing $E_n^1$ requires the first-order correction to the state.'], answer: [0, 2, 3], hints: ['Write $E_n^1$ as an integral of $V\'$ against $|\\psi_n^0|^2$ and ask what each statement says about that integral.'], solution: 'True: an average of a nonnegative function over a probability density is nonnegative. False: only $\\psi_n^0$ appears; the other levels enter at second order. True: the integrand $V\'|\\psi_n^0|^2$ is then small everywhere. True: the formula is linear in $H\'$. False: the inner product with $\\psi_n^0$ removed $\\psi_n^1$ from the equation, which is why first order is so easy.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Always too high', prompt: 'Let $E_0$ be the exact ground-state energy of $H = H^0 + H\'$, and let $\\ket{\\psi_0^0}$ be the ground state of $H^0$. Show that $E_0 \\le E_0^0 + E_0^1$ for any perturbation, not only small ones. So first order can never put the ground state too low.', hints: ['Show first that $E_0^0 + E_0^1 = \\mel{\\psi_0^0}{H}{\\psi_0^0}$.', 'Expand $\\ket{\\psi_0^0} = \\sum_k c_k\\ket{\\phi_k}$ in the exact eigenstates of $H$, with energies $E_k \\ge E_0$ (Lesson 3.5).'], solution: 'First, $\\mel{\\psi_0^0}{H}{\\psi_0^0} = \\mel{\\psi_0^0}{H^0}{\\psi_0^0} + \\mel{\\psi_0^0}{H\'}{\\psi_0^0} = E_0^0 + E_0^1$. Next, expand the old ground state in the exact eigenstates of $H$, which form an orthonormal basis: $\\ket{\\psi_0^0} = \\sum_k c_k\\ket{\\phi_k}$ with $\\sum_k|c_k|^2 = 1$. Then $\\mel{\\psi_0^0}{H}{\\psi_0^0} = \\sum_k|c_k|^2E_k \\ge E_0\\sum_k|c_k|^2 = E_0$, because every $E_k \\ge E_0$. Combining, $E_0^0 + E_0^1 \\ge E_0$. Equality needs $\\ket{\\psi_0^0}$ to be an exact eigenstate of $H$. This is why the exact ground level always lies at or below the first-order line, and it previews two later results: the second-order shift of a ground state is never positive (Lesson 6.3), and any trial state gives an upper bound (Lesson 6.7).' },
      { id: 'p9', level: 3, type: 'expr', tag: 'Two levels in one dimple', prompt: 'For the dimple $V\' = -V_0e^{-x^2/b^2}$ at the center of a harmonic trap, find the ratio $E_1^1/E_0^1$ of the first-order shifts of the first excited state and the ground state. Enter it in terms of `b` and `x0` (the oscillator length).', answer: 'b^2/(b^2 + x0^2)', vars: { b: [0.3, 3], x0: [0.3, 3] }, placeholder: 'b^2/(...)', hints: ['Worked example 2 gives $E_0^1 = -V_0/\\sqrt{1 + x_0^2/b^2}$.', 'Problem 6 gives $E_1^1 = -V_0/(1 + x_0^2/b^2)^{3/2}$. Divide, and clear the fraction inside.'], solution: 'Dividing, $\\dfrac{E_1^1}{E_0^1} = \\dfrac{(1 + x_0^2/b^2)^{-3/2}}{(1 + x_0^2/b^2)^{-1/2}} = \\dfrac{1}{1 + x_0^2/b^2} = \\dfrac{b^2}{b^2 + x_0^2}$. For a wide dimple the ratio tends to 1: both states sit on the flat bottom and shift by $-V_0$. For a narrow dimple it tends to $b^2/x_0^2$, which goes to zero faster than either shift, because the excited state has a node right where the dimple is. At $b = x_0$ the excited state shifts exactly half as much as the ground state.' }
    ],
    keyIdeas: [
      'Perturbation theory treats a Hamiltonian as a solved part plus a small piece, $H = H^0 + \\lambda H\'$, and expands each energy and state in powers of $\\lambda$.',
      'Because the expansion must hold for every small $\\lambda$, the terms with each power of $\\lambda$ can be collected and set equal separately.',
      'The first-order energy shift is $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$: the perturbation averaged over the unperturbed probability density. Symmetry often gives it without an integral.',
      'The first-order result has an error that grows like $\\lambda^2$, and for the ground state the exact energy never lies above $E_0^0 + E_0^1$.'
    ],
    equations: [
      { label: 'Splitting', tex: 'H = H^0 + \\lambda H\'' },
      { label: 'The expansions', tex: 'E_n = E_n^0 + \\lambda E_n^1 + \\lambda^2E_n^2 + \\cdots, \\quad \\ket{\\psi_n} = \\ket{\\psi_n^0} + \\lambda\\ket{\\psi_n^1} + \\cdots' },
      { label: 'First-order equation', tex: 'H^0\\ket{\\psi_n^1} + H\'\\ket{\\psi_n^0} = E_n^0\\ket{\\psi_n^1} + E_n^1\\ket{\\psi_n^0}' },
      { label: 'First-order energy', tex: 'E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0} = \\int V\'(x)\\,\\abs{\\psi_n^0(x)}^2\\,\\dd x' }
    ],
    terms: [
      { term: 'Perturbation', def: 'A small term $\\lambda H\'$ added to a Hamiltonian $H^0$ whose energies and eigenstates are already known.' },
      { term: 'Unperturbed problem', def: 'The solved Hamiltonian $H^0$, with energies $E_n^0$ and orthonormal eigenstates $\\ket{\\psi_n^0}$.' },
      { term: 'Order (of perturbation theory)', def: 'The power of $\\lambda$ that multiplies a correction: $E_n^1$ is first order, $E_n^2$ second order.' },
      { term: 'First-order energy shift', def: 'The correction $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$, the expectation value of the perturbation in the unperturbed state.' },
      { term: 'Bookkeeping parameter', def: 'The dial $\\lambda$, which runs from 0 (the solved problem) to 1 (the real one) and labels each term by how many times $H\'$ appears in it.' }
    ],
    further: [
      'Perturbation theory of this kind is often called Rayleigh–Schrödinger perturbation theory, after its use for vibrating strings by Lord Rayleigh and its adaptation to quantum mechanics by Schrödinger in 1926.',
      'The next lesson, 6.2, uses the same first-order equation to find how the state itself changes.'
    ]
  });
  // =====================================================================================
  // 6.2  Perturbation theory: first-order states
  // =====================================================================================
  QM.lesson({
    id: 'q6l2',
    title: 'Perturbation theory: first-order states',
    hook: 'A small change reshapes each state by mixing in a little of every other level, weighted by a matrix element over an energy gap.',
    objectives: [
      'Expand the first-order correction $\\ket{\\psi_n^1}$ in the unperturbed basis, and explain why its component along $\\ket{\\psi_n^0}$ can be set to zero.',
      'Derive the mixing amplitudes $c_m = H\'_{mn}/(E_n^0 - E_m^0)$ by projecting the first-order equation onto $\\ket{\\psi_m^0}$.',
      'Use symmetry to decide which matrix elements vanish, and find the first-order change of an average such as $\\langle x\\rangle$.',
      'Judge whether perturbation theory can be trusted from the size of every mixing amplitude.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.2', title: 'First-order states', sub: 'How a small change reshapes a state, by mixing in a little of every other level' },
        say: [
          'In the last lesson, a small perturbation moved each energy level by an average.',
          'The states change too. A tilted floor pushes a particle downhill, and a bump pushes it aside.',
          'This lesson finds the first-order change in the state, and with it a test of when perturbation theory can be trusted.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Recall the first-order equation', 'Write the unknown change as a sum of old states', 'Project onto each old state: the mixing amplitudes', 'A tilted well: which states mix, and how much', 'When to trust the expansion, and how averages change'] },
        say: [
          'Here is the plan.',
          'First we recall the first-order equation from Lesson 6.1.',
          'We write the unknown change in the state as a sum of the old states, which form a basis.',
          'Projecting onto each old state gives its mixing amplitude: a matrix element divided by an energy gap.',
          'Then we watch the formula at work in a tilted well, where symmetry decides which states can mix.',
          'Finally, the amplitudes tell us when to trust the expansion, and how averages such as the position change.'
        ],
        hold: 1
      },
      {
        section: 'The unknown state',
        show: {
          type: 'eq', title: 'Recall: the first-order equation',
          lines: [
            { tex: '\\teal{H^0\\ket{\\psi_n^1} + H\'\\ket{\\psi_n^0} = E_n^0\\ket{\\psi_n^1} + E_n^1\\ket{\\psi_n^0}}', note: 'the $\\lambda^1$ terms (Lesson 6.1)', at: 0 },
            { tex: '\\teal{\\big(H^0 - E_n^0\\big)\\ket{\\psi_n^1} = -\\big(H\' - E_n^1\\big)\\ket{\\psi_n^0}}', note: 'the unknown state on the left', at: 1 },
            { tex: 'E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}', note: 'already found', at: 2 }
          ]
        },
        say: [
          'Last time, collecting the terms with one power of lambda gave the first-order equation, shown in teal.',
          'Move every term that contains the unknown state, psi n one, to the left, and everything else to the right.',
          'Its inner product with psi n zero gave the first-order energy, E n one. So everything on the right side is now known.',
          'The equation still has more to say. It fixes psi n one, once we have a way to describe an unknown state by numbers.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Write the unknown as a sum of old states',
          lines: [
            { tex: '\\ket{\\psi_n^1} = \\sum_m c_m\\ket{\\psi_m^0}', note: 'the old states are an orthonormal basis (Lesson 3.5)', at: 1, box: true },
            { tex: 'c_m = \\braket{\\psi_m^0}{\\psi_n^1}', note: 'each component is an inner product (M3.2)', at: 2 },
            { tex: 'c_n = \\braket{\\psi_n^0}{\\psi_n^1} = \\ ?', note: 'the part along the old state itself', at: 3 }
          ]
        },
        say: [
          'Recall from Part One that any vector is a sum of basis vectors, each multiplied by a component.',
          'The old states psi m zero form such a basis: they are the eigenstates of the Hermitian operator H zero, as in Lesson 3.5. So psi n one is a sum of old states, with unknown coefficients c m.',
          'Each coefficient is an inner product: the component of psi n one along one old state.',
          'One coefficient is special: c n, the part of the correction that lies along the old state itself. Next we show that we may set it to zero.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Why the part along $\\ket{\\psi_n^0}$ can be dropped', size: 'sm',
          lines: [
            { tex: '\\braket{\\psi_n}{\\psi_n} = 1 + \\teal{\\lambda\\big(\\braket{\\psi_n^0}{\\psi_n^1} + \\braket{\\psi_n^1}{\\psi_n^0}\\big)} + \\coral{\\lambda^2(\\dots)}', note: 'normalize the series', at: 1 },
            { tex: '\\teal{c_n + c_n^* = 2\\operatorname{Re} c_n = 0}', note: 'the $\\lambda^1$ term must vanish', at: 2 },
            { tex: '\\big(1 + i\\lambda\\operatorname{Im} c_n\\big)\\ket{\\psi_n^0} \\approx e^{\\,i\\lambda\\operatorname{Im} c_n}\\ket{\\psi_n^0}', note: 'to this order, a phase on the whole state (Lesson 1.2)', at: 3 },
            { tex: 'c_n = 0', note: 'our choice: the correction is perpendicular to the old state', at: 4, box: true }
          ]
        },
        say: [
          'Why can c n be dropped? Ask that the new state stay normalized for every lambda.',
          'Expand the inner product of the series with itself. The term with one power of lambda is c n plus its complex conjugate.',
          'For the total to stay equal to one, that term must vanish. So the real part of c n is zero.',
          'An imaginary c n just multiplies psi n zero by one plus i times a small number. To this order, that is the same as multiplying the whole state by a phase, which changes nothing we can measure.',
          'So we choose c n equal to zero. The correction to the state is perpendicular to the old state.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Take the inner product with $\\ket{\\psi_m^0}$, for $m \\ne n$', size: 'sm',
          lines: [
            { tex: '\\mel{\\psi_m^0}{H^0 - E_n^0}{\\psi_n^1} = -\\mel{\\psi_m^0}{H\' - E_n^1}{\\psi_n^0}', note: 'inner product with $\\ket{\\psi_m^0}$', at: 1 },
            { tex: '\\text{left:}\\quad (E_m^0 - E_n^0)\\braket{\\psi_m^0}{\\psi_n^1} = (E_m^0 - E_n^0)\\,c_m', note: '$H^0$ acts to the left', at: 2 },
            { tex: '\\text{right:}\\quad -\\mel{\\psi_m^0}{H\'}{\\psi_n^0} + E_n^1\\braket{\\psi_m^0}{\\psi_n^0} = -H\'_{mn}', note: 'orthogonality removes the second term', at: 3 },
            { tex: '\\teal{c_m = \\frac{H\'_{mn}}{E_n^0 - E_m^0}}, \\qquad H\'_{mn} \\equiv \\mel{\\psi_m^0}{H\'}{\\psi_n^0}', at: 4, box: true }
          ]
        },
        say: [
          'Now find each of the other coefficients.',
          'Take the inner product of the first-order equation with a different old state, psi m zero, where m is not n.',
          'On the left, H zero acts to the left on psi m zero and gives E m zero. What remains is an energy difference times c m.',
          'On the right, the E n one term vanishes, because different old states are orthogonal. What remains is minus the matrix element of H prime between the two states, written H prime m n.',
          'Divide both sides by the energy difference, and absorb the minus sign by reversing it to E n minus E m. The mixing amplitude of level m is a matrix element over an energy gap.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The first-order state',
          lines: [
            { tex: '\\ket{\\psi_n} \\approx \\ket{\\psi_n^0} + \\teal{\\sum_{m\\ne n}\\frac{H\'_{mn}}{E_n^0 - E_m^0}\\ket{\\psi_m^0}}', at: 1, box: true },
            { tex: 'H\'_{mn} = \\int \\psi_m^{0*}(x)\\,V\'(x)\\,\\psi_n^0(x)\\,\\dd x', note: 'for a potential: an overlap integral', at: 2 },
            { tex: '\\abs{\\braket{\\psi_m^0}{\\psi_n}}^2 \\approx \\abs{c_m}^2', note: 'second-order small', at: 3 }
          ]
        },
        say: [
          'Put the pieces together, with the dial set to one.',
          'The new state is the old state, plus a little of every other level. The amount of level m is the matrix element of H prime between the two states, divided by their energy gap.',
          'For a perturbing potential, the matrix element is an overlap integral: psi m zero, times V prime, times psi n zero.',
          'In words: the perturbation mixes the old states together, and it mixes in a nearby level more readily than a distant one. The chance of finding a mixed-in level is the square of a small amplitude.'
        ],
        hold: 1.5
      },
      {
        section: 'A tilted well',
        show: {
          type: 'canvas', title: 'A tilt pushes the ground state downhill',
          draw(g, s) {
            const c = g.c, X = u6();
            const F = g.frame(110, 160, 640, 430, [-0.12, 1.12], [-0.3, 4.9]);
            const lam = s.cue >= 1 ? 3 * g.U.easeInOut((s.T - s.cues[1]) / 2.4) : 0;
            const key = Math.round(lam * 20), L = key / 20;
            g.rect(F.X(-0.12), F.y - 6, F.X(0) - F.X(-0.12), F.Y(-0.3) - F.y + 6, { fill: c.potential });
            g.rect(F.X(1), F.y - 6, F.X(1.12) - F.X(1), F.Y(-0.3) - F.y + 6, { fill: c.potential });
            g.poly([[F.X(0), F.Y(-0.3)], [F.X(0), F.Y(0)], [F.X(1), F.Y(L)], [F.X(1), F.Y(-0.3)]], { fill: c.potential, close: true });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(L), { color: c.potentialLine, width: 2 });
            const st = memo(g, 't' + key, () => X.wellStates('tilt', L, 0, 1));
            const xs = st.x, p = st.psi[0], E = st.E[0], amp = 0.95 / Math.SQRT2;
            const cm = [2, 4, 6].map(m => [m, L * X.E1 * X.wellMel('tilt', m, 1, 0) / (X.E1 - m * m * X.E1)]);
            const nf = Math.sqrt(1 + cm.reduce((a, q) => a + q[1] * q[1], 0));
            const fo = Array.from(xs).map(x => (psiW(1, x) + cm.reduce((a, q) => a + q[1] * psiW(q[0], x), 0)) / nf);
            g.hline(F, E, { color: c.fg3, width: 1.2, x0: 0, x1: 1 });
            g.path(F, xs, Array.from(xs).map(x => E + amp * psiW(1, x)), { color: c.fg3, width: 2.2, alpha: g.alpha(s, 0) });
            g.path(F, xs, Array.from(p).map(v => E + amp * v), { color: c.purple, width: 3.4, alpha: g.alpha(s, 1) });
            g.path(F, xs, fo.map(v => E + amp * v), { color: c.teal, width: 2.2, alpha: g.alpha(s, 2) });
            g.md('l0', 'old state $\\psi_1^0$', F.X(1.12) + 18, F.Y(4.5), { size: 22, color: c.fg3, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('lx', 'exact', F.X(1.12) + 18, F.Y(4.5) + 32, { size: 22, color: c.purple, anchor: 'w', alpha: g.alpha(s, 1) });
            g.md('lf', 'first order', F.X(1.12) + 18, F.Y(4.5) + 64, { size: 22, color: c.teal, anchor: 'w', alpha: g.alpha(s, 2) });
            g.md('lv', 'floor rises by $' + L.toFixed(1) + '\\,E_1$', F.X(0.97), F.Y(0.38 * L), { size: 20, color: c.fg2, anchor: 'e', alpha: g.alpha(s, 1) * Math.min(1, L) });
            // mixing amplitudes
            const B = g.frame(930, 330, 260, 230, [1.4, 6.6], [0, 0.2]);
            const ab = g.alpha(s, 2);
            g.md('bt', 'mixing amplitude $c_m$', B.x, B.y - 30, { size: 22, color: c.fg2, alpha: ab, anchor: 'w' });
            g.line(B.x, B.Y(0), B.x + B.w, B.Y(0), { color: c.axis, width: 1.5, alpha: ab });
            [2, 3, 4, 5, 6].forEach(m => {
              const v = Math.abs(L * X.E1 * X.wellMel('tilt', m, 1, 0) / (X.E1 - m * m * X.E1));
              if (v > 1e-5) g.rect(B.X(m) - 16, B.Y(v), 32, B.Y(0) - B.Y(v), { fill: c.teal, alpha: ab });
              g.text(String(m), B.X(m), B.Y(0) + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: ab });
            });
            g.md('bv', '$c_2 = ' + (L * X.E1 * X.wellMel('tilt', 2, 1, 0) / (X.E1 - 4 * X.E1)).toFixed(3) + '$', B.X(2) + 26, B.Y(0.17), { size: 22, color: c.teal, alpha: ab, anchor: 'w' });
            g.md('cap', 'Levels 3 and 5 never appear: their bars stay empty.', 640, 650, { size: 22, color: c.fg2, width: 1060, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Here is the ground state of the well before any change, in gray.',
          'Now raise the right side of the floor with a tilt. The exact ground state, in purple, leans to the left, toward lower potential energy.',
          'The first-order state, in teal, captures the lean almost perfectly. The bars show where the change comes from: mostly a little of psi two, the nearest level the tilt connects.',
          'Psi four and psi six add far less. And the odd-numbered states, psi three and psi five, add nothing at all.'
        ],
        ask: { q: 'The tilt mixes $\\psi_2^0$, $\\psi_4^0$, and $\\psi_6^0$ into the ground state, but never $\\psi_3^0$ or $\\psi_5^0$. Why does $H\'_{31}$ vanish?', choices: ['$\\psi_1^0$ and $\\psi_3^0$ are both symmetric about the center, while the tilt, apart from a constant, is antisymmetric', 'The gap $E_3^0 - E_1^0$ is too large', '$\\psi_3^0$ has more nodes than $\\psi_1^0$', 'The tilt is too weak to reach level 3'], answer: 0, explain: 'Write $x = a/2 + (x - a/2)$. The constant $a/2$ gives $\\tfrac a2\\braket{\\psi_3^0}{\\psi_1^0} = 0$. The rest is odd about the center, while $\\psi_3^0\\psi_1^0$ is even, so the integral of their product is zero. A large gap only makes an amplitude small; it never makes it exactly zero.' }
      },
      {
        show: {
          type: 'eq', title: 'Symmetry decides which states can mix', size: 'sm',
          lines: [
            { tex: 'x = \\tfrac a2 + \\big(x - \\tfrac a2\\big)', note: 'the center, plus an odd part', at: 0 },
            { tex: '\\mel{\\psi_m^0}{\\tfrac a2}{\\psi_1^0} = \\tfrac a2\\braket{\\psi_m^0}{\\psi_1^0} = 0', note: 'orthogonality, for $m \\ne 1$', at: 1 },
            { tex: 'm \\text{ odd}:\\ \\ \\psi_m^0\\psi_1^0 \\text{ is even about } \\tfrac a2 \\;\\Rightarrow\\; \\mel{\\psi_m^0}{x - \\tfrac a2}{\\psi_1^0} = 0', note: 'odd times even integrates to zero', at: 2 },
            { tex: 'x_{21} = \\mel{\\psi_2^0}{x}{\\psi_1^0} = -\\frac{16a}{9\\pi^2}, \\qquad \\teal{c_2 = \\frac{\\varepsilon\\,x_{21}}{E_1^0 - E_2^0}}', note: 'Worked example 1 does the integral', at: 3, box: true }
          ]
        },
        say: [
          'Here is why. Write the tilt as epsilon x, and split the position x into two parts.',
          'The first part is the center of the well, a over two. For any other state it gives a over two times an overlap, and the overlap is zero, because old states are orthogonal.',
          'The second part, the distance from the center, is odd about the middle. For odd m, the product of psi m zero and psi one zero is even, and odd times even integrates to zero.',
          'For m equals two the integral survives. It equals minus sixteen a over nine pi squared, as Worked example one shows step by step. It sets the largest amplitude, c two.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'First order works while the amplitude is small',
          setup(g) {
            const X = u6(); g.state.ls = []; g.state.ex = [];
            for (let i = 0; i <= 60; i++) {
              const l = 15 * i / 60, st = X.wellStates('tilt', l, 0, 1), x = st.x, p = st.psi[0], dx = x[1] - x[0];
              let o1 = 0, o2 = 0; for (let k = 0; k < x.length; k++) { o1 += p[k] * psiW(1, x[k]); o2 += p[k] * psiW(2, x[k]); }
              g.state.ls.push(l); g.state.ex.push(Math.abs(o2 / o1));
              void dx;
            }
          },
          draw(g, s) {
            const c = g.c, st = g.state, k2 = 16 / (27 * PI * PI);
            const G = g.frame(190, 180, 740, 390, [0, 15], [0, 1.0]);
            g.grid(G, { yticks: [0, 0.2, 0.4, 0.6, 0.8, 1.0], xticks: [0, 3, 6, 9, 12, 15], fmtY: v => v.toFixed(1), alpha: g.alpha(s, 0) });
            g.md('yl', 'amount of $\\psi_2^0$ in the ground state', G.x, G.y - 32, { size: 21, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('xl', 'tilt across the well, in units of $E_1$', G.x + G.w / 2, G.y + G.h + 50, { size: 21, color: c.fg3, alpha: g.alpha(s, 0) });
            const up0 = s.cue >= 0 ? g.U.easeInOut((s.T - 0.4) / 1.6) : 0;
            g.fn(G, l => k2 * l, { color: c.teal, width: 3, upto: up0 });
            g.md('lt', 'first order, $c_2$', G.X(15) + 14, G.Y(k2 * 15), { size: 21, color: c.teal, anchor: 'w', alpha: g.alpha(s, 0) });
            const up1 = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 1.8) : 0;
            g.path(G, st.ls, st.ex, { color: c.purple, width: 3.6, upto: up1 });
            g.md('lx', 'exact', G.X(15) + 14, G.Y(st.ex[60]), { size: 21, color: c.purple, anchor: 'w', alpha: g.alpha(s, 1) });
            const marks = [[3, 2, 'tilt equal to the gap $E_2 - E_1$:', 1], [8, 3, '10% apart, where $c_2 \\approx 0.5$', 0]];
            marks.forEach(([l, k, txt, wd], j) => {
              const a = g.alpha(s, k); if (a <= 0) return;
              const ix = Math.round(l * 4);
              g.vline(G, l, { color: c.gold, width: 1.5, alpha: a, y0: 0, y1: k2 * l });
              g.dot(G.X(l), G.Y(k2 * l), { r: 7, color: c.teal, alpha: a });
              g.dot(G.X(l), G.Y(st.ex[ix]), { r: 7, color: c.purple, alpha: a });
              if (wd) { g.md('mk' + j, txt, G.X(0.3), G.Y(0.66), { size: 20, color: c.gold, anchor: 'w', alpha: a }); g.md('mk' + j + 'b', 'under 2% apart', G.X(0.3), G.Y(0.59), { size: 20, color: c.gold, anchor: 'w', alpha: a }); g.line(G.X(1.6), G.Y(0.53), G.X(l) - 6, G.Y(st.ex[ix]) - 10, { color: c.gold, width: 1.2, alpha: a }); }
              else g.md('mk' + j, txt, G.X(l) + 16, G.Y(st.ex[ix]) + 34, { size: 20, color: c.gold, anchor: 'w', alpha: a });
            });
          }
        },
        say: [
          'How far can we push this? Here is the amount of psi two in the ground state as the tilt grows. The teal line is first order: it grows in proportion to the tilt.',
          'The purple curve is exact. For a gentle tilt the two agree, and then the exact amount falls below the line.',
          'When the tilt across the well equals the gap between the first two levels, three times E one, they differ by less than two percent.',
          'They are ten percent apart near a tilt of eight E one, where the first-order amplitude has grown to about one half. Beyond that, the terms we dropped matter.'
        ]
      },
      {
        section: 'When to trust it',
        show: { type: 'big', text: 'Trust first order when every $\\abs{c_m} = \\left|\\dfrac{H\'_{mn}}{E_n^0 - E_m^0}\\right| \\ll 1$', sub: 'Small means weak compared with the spacing of the levels, not compared with the energies themselves. Equal levels make the formula divide by zero.' },
        say: [
          'So what does small mean? Every mixing amplitude must be much less than one.',
          'That compares each matrix element with the energy gap between the two levels it connects. A perturbation is small when it is weak compared with the spacing of the levels, not compared with the energies themselves.',
          'Close levels mix most easily. And if two levels have exactly the same energy, the denominator is zero and the formula fails. That case gets its own lesson, 6.4.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Averages change too', size: 'sm',
          lines: [
            { tex: '\\langle x\\rangle = \\mel{\\psi_n}{x}{\\psi_n}, \\qquad \\ket{\\psi_n} \\approx \\ket{\\psi_n^0} + \\teal{\\sum_{m\\ne n} c_m\\ket{\\psi_m^0}}', at: 0 },
            { tex: '\\langle x\\rangle \\approx \\langle x\\rangle^0 + \\teal{\\sum_{m\\ne n}\\big(c_m\\,x_{nm} + c_m^*\\,x_{mn}\\big)}', note: 'multiply out; keep first order', at: 1 },
            { tex: '= \\langle x\\rangle^0 + \\teal{2\\operatorname{Re}\\sum_{m\\ne n} c_m\\,x_{nm}}', note: '$x_{mn} = x_{nm}^*$, since $x$ is Hermitian', at: 2, box: true },
            { tex: '\\text{tilt:}\\quad \\langle x\\rangle - \\tfrac a2 \\approx 2c_2\\,x_{12} < 0', note: 'the particle leans downhill', at: 3 }
          ]
        },
        say: [
          'A changed state means changed averages. Take the average position in the new state.',
          'Insert the first-order state and multiply out. The old average appears, plus cross terms between the old state and the correction, each with one small amplitude.',
          'Each cross term comes with its complex conjugate, because x is Hermitian, so each pair adds up to twice a real part.',
          'For the tilted well, the psi two term dominates, and the average position moves toward the low side. A field that shifts the charge in this way is what polarizes an atom or a molecule.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Write $\\ket{\\psi_n^1} = \\sum_m c_m\\ket{\\psi_m^0}$ and choose $c_n = 0$: the correction is perpendicular to the old state.',
            'Projecting the first-order equation onto $\\ket{\\psi_m^0}$ gives $c_m = H\'_{mn}/(E_n^0 - E_m^0)$.',
            'Symmetry decides which matrix elements vanish; the nearest connected level usually dominates.',
            'Trust the expansion when every $|c_m| \\ll 1$. Averages shift by $2\\operatorname{Re}\\sum_m c_m x_{nm}$.'
          ]
        },
        say: [
          'To recap.',
          'We wrote the correction to the state as a sum of old states, and chose it perpendicular to the old state.',
          'Projecting the first-order equation onto each old state gave its mixing amplitude: a matrix element over an energy gap.',
          'Symmetry decides which amplitudes vanish, and the nearest connected level usually dominates.',
          'Trust the expansion when every amplitude is small. In the next lesson, these amplitudes give the second-order energy, and explain why levels repel.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q6aStates', title: 'First-order states versus exact',
        config: { kind: 'tilt', kinds: ['tilt', 'bump', 'hump'], lambda: 3, level: 1 },
        intro: 'An infinite well with $\\hbar = m = a = 1$, so energies are in units of $E_1 = \\pi^2/2$. The perturbation is $H\' = \\lambda E_1 f(x)$: a tilt $f = x/a$, a bump of height 1 over a fifth of the well, or a smooth hump $f = \\sin^2(\\pi x/a)$. The left panel compares the exact state of level $n$ with the first-order state. The bars compare each first-order amplitude $c_m$ with the exact ratio $\\braket{\\psi_m^0}{\\psi_n}/\\braket{\\psi_n^0}{\\psi_n}$, and the lower panel follows the largest one as $\\lambda$ grows.',
        tasks: [
          'With the **Tilt** at $\\lambda = 3$ and level 1, check the readout for $c_2$ against $c_2 = 16\\lambda/27\\pi^2$. Predict $c_2$ at $\\lambda = 6$, then check. Is the exact ratio above or below the first-order value?',
          'Switch to level 2 with the tilt. Predict from symmetry which old states can mix into $\\psi_2$, and which two dominate. What are the signs of $c_1$ and $c_3$, and why are they opposite?',
          'Choose the **Bump** centered at $x_0/a = 0.5$, level 1. Predict which bars must be empty, then check. Move the bump to $x_0/a = 0.3$ and explain why the even levels now appear.',
          'Choose the **Smooth hump** with level 1. Only one bar appears. Which one? (Problem 6 explains why.) Raise $\\lambda$ until the overlap readout falls to 0.999, and read the amplitude there.'
        ]
      }
    ],
    examples: [
      {
        title: 'The tilt matrix element, in full',
        prompt: 'An electron in an infinite well of width $a = 12.0$ nm, where $E_1 = 2.61$ meV, feels a uniform electric field that adds $H\' = eFx$ with $F = 5.00\\times10^5$ V/m. Compute $x_{21} = \\mel{\\psi_2^0}{x}{\\psi_1^0}$ from the integral, then the first-order amplitude $c_2$ and the shift of $\\langle x\\rangle$.',
        steps: [
          '**Set up the integral.** With $\\psi_n^0 = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$: $x_{21} = \\dfrac2a\\displaystyle\\int_0^a x\\,\\sin\\frac{2\\pi x}{a}\\,\\sin\\frac{\\pi x}{a}\\,\\dd x$.',
          '**Product to sum.** $\\sin A\\sin B = \\tfrac12[\\cos(A - B) - \\cos(A + B)]$, so $x_{21} = \\dfrac1a\\displaystyle\\int_0^a x\\Big[\\cos\\frac{\\pi x}{a} - \\cos\\frac{3\\pi x}{a}\\Big]\\dd x$.',
          '**Integrate by parts.** $\\displaystyle\\int_0^a x\\cos\\frac{k\\pi x}{a}\\,\\dd x = \\Big[\\frac{xa}{k\\pi}\\sin\\frac{k\\pi x}{a}\\Big]_0^a - \\frac{a}{k\\pi}\\int_0^a\\sin\\frac{k\\pi x}{a}\\,\\dd x = 0 + \\frac{a^2}{k^2\\pi^2}(\\cos k\\pi - 1)$. The boundary term vanishes because $\\sin k\\pi = 0$.',
          '**Odd k.** For $k = 1$ and $k = 3$, $\\cos k\\pi = -1$, so the integrals are $-\\dfrac{2a^2}{\\pi^2}$ and $-\\dfrac{2a^2}{9\\pi^2}$.',
          '**Combine.** $x_{21} = \\dfrac1a\\Big(-\\dfrac{2a^2}{\\pi^2} + \\dfrac{2a^2}{9\\pi^2}\\Big) = -\\dfrac{16a}{9\\pi^2} = -0.180\\,a$.',
          '**The amplitude.** $c_2 = \\dfrac{eF\\,x_{21}}{E_1 - E_2} = \\dfrac{16\\,eFa}{27\\pi^2E_1}$. Here $eFa = (5.00\\times10^5\\ \\text{V/m})(12.0\\times10^{-9}\\ \\text{m})\\,e = 6.00$ meV, so $c_2 = \\dfrac{96.0}{27\\times 9.870\\times 2.61} = 0.138$.',
          '**The lean.** $\\langle x\\rangle - \\tfrac a2 \\approx 2c_2\\,x_{12} = 2(0.138)(-0.180\\,a) = -0.0497\\,a = -0.60$ nm, toward the low side of the tilt.',
          '**Check.** A numerical solution gives an amplitude ratio of 0.137 and a shift of $-0.59$ nm, both within 2 percent.'
        ],
        takeaway: 'Matrix elements of $x$ between sine states come from one product-to-sum identity and one integration by parts. Symmetry tells you which ones vanish before you start.'
      },
      {
        title: 'A spin in a slightly tilted field',
        prompt: 'An electron spin sits in a field with $B_z = B_0$ and a small transverse part $B_x = 0.300\\,B_0$. Its Hamiltonian is $H = \\mu_B(B_0\\sigma_z + B_x\\sigma_x)$. Treat $H\' = \\mu_BB_x\\sigma_x$ as the perturbation. Find the first-order amplitude of $\\ket{\\uparrow}$ in the ground state and compare with the exact ground state.',
        steps: [
          '**The solved part.** $H^0 = \\mu_BB_0\\sigma_z$ has $\\ket{\\downarrow}$ at $-\\mu_BB_0$ (the ground state) and $\\ket{\\uparrow}$ at $+\\mu_BB_0$ (Lesson 4.13).',
          '**Matrix elements.** $\\sigma_x$ swaps up and down, so $H\'$ has no diagonal elements and $H\'_{\\uparrow\\downarrow} = \\mu_BB_x$. The first-order energy shift is zero.',
          '**First-order amplitude.** $c_\\uparrow = \\dfrac{\\mu_BB_x}{(-\\mu_BB_0) - (+\\mu_BB_0)} = -\\dfrac{B_x}{2B_0} = -0.150$.',
          '**Exact state.** The total field is tilted from $z$ by $\\theta$ with $\\tan\\theta = B_x/B_0 = 0.300$, so $\\theta = 16.70°$. The ground state is the spin pointing against that field, with components $-\\sin(\\theta/2)$ along $\\ket{\\uparrow}$ and $\\cos(\\theta/2)$ along $\\ket{\\downarrow}$ (Lesson 4.12).',
          '**Exact ratio.** $-\\tan(\\theta/2) = -\\tan 8.35° = -0.147$, against $-0.150$ from first order: 2 percent apart.',
          '**What first order did.** For small angles, $\\tan(\\theta/2) \\approx \\theta/2 \\approx B_x/2B_0$. The mixing amplitude is half the angle through which the field turned, and the approximation is a small-angle approximation.'
        ],
        takeaway: 'For a two-level system the exact answer is always available, so use it to check. Mixing a little of one state into another is a small rotation of the state, and first order is accurate while that rotation is small.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'One amplitude', prompt: 'A perturbation connects the ground level, $E_1^0 = 5.0$ meV, to level 3, $E_3^0 = 45.0$ meV, with matrix element $H\'_{31} = 2.0$ meV. What is the first-order amplitude $c_3$ of $\\psi_3^0$ in the perturbed ground state?', answer: -0.05, tolAbs: 0.001, hints: ['$c_m = H\'_{mn}/(E_n^0 - E_m^0)$ with $n = 1$, $m = 3$.'], solution: '$c_3 = \\dfrac{H\'_{31}}{E_1^0 - E_3^0} = \\dfrac{2.0}{5.0 - 45.0} = -0.050$. The amplitude is small, so this admixture is well described by first order. The probability of finding the old level 3 in the new state is about $0.050^2 = 0.0025$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Nearest is not always largest', prompt: 'The ground level sits at 0 and the next three at 10, 12, and 30 meV. A perturbation couples the ground state to them with $H\'_{21} = 0.50$, $H\'_{31} = 1.50$, and $H\'_{41} = 4.00$ meV. Which level is mixed into the ground state with the largest amplitude?', choices: ['Level 2', 'Level 3', 'Level 4', 'All three are equal'], answer: 2, why: ['$|c_2| = 0.50/10 = 0.050$, the smallest of the three despite the smallest gap.', '$|c_3| = 1.50/12 = 0.125$, close but not the largest.', 'Right: $|c_4| = 4.00/30 = 0.133$. Its large matrix element beats its large gap.', 'Compute each ratio of matrix element to gap; they differ.'], hints: ['Compare the ratios $|H\'_{m1}|/(E_m^0 - E_1^0)$, not the gaps alone.'], solution: '$|c_2| = 0.050$, $|c_3| = 0.125$, $|c_4| = 0.133$. Level 4 wins: the nearest level usually dominates, but only when the matrix elements are comparable.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Dropping one coefficient', prompt: 'Why can the coefficient $c_n$ of $\\ket{\\psi_n^0}$ in the first-order correction $\\ket{\\psi_n^1}$ be set to zero?', choices: ['Normalization forces its real part to vanish, and its imaginary part only changes an overall phase', 'The first-order equation forces it to vanish', 'Otherwise the energy would be complex', 'It would count the first-order energy twice'], answer: 0, why: ['Right. To first order, normalization requires $c_n + c_n^* = 0$, and $1 + i\\lambda\\operatorname{Im}c_n$ is a phase factor to this order.', 'The projection onto $\\ket{\\psi_n^0}$ gave $E_n^1$ and said nothing about $c_n$: its two terms cancelled.', 'The energy is fixed by $E_n^1 = \\mel{\\psi_n^0}{H\'}{\\psi_n^0}$, which does not involve $c_n$.', '$c_n$ does not appear in the formula for $E_n^1$ at all.'], hints: ['Normalize $\\ket{\\psi_n^0} + \\lambda\\ket{\\psi_n^1}$ to first order and see what is required of $c_n$.'], solution: 'Normalizing the series gives $\\braket{\\psi_n}{\\psi_n} = 1 + \\lambda(c_n + c_n^*) + O(\\lambda^2)$, so $\\operatorname{Re}c_n = 0$. An imaginary $c_n$ multiplies $\\ket{\\psi_n^0}$ by $1 + i\\lambda\\operatorname{Im}c_n \\approx e^{i\\lambda\\operatorname{Im}c_n}$, an overall phase, which has no physical effect. Choosing $c_n = 0$ is the simplest consistent choice.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Symmetry', prompt: 'A bump centered in the middle of the well, symmetric about $x = a/2$, perturbs the ground state $\\psi_1^0$. Which old states can appear in the first-order correction $\\psi_1^1$? Select all that apply.', choices: ['$\\psi_2^0$', '$\\psi_3^0$', '$\\psi_4^0$', '$\\psi_5^0$'], answer: [1, 3], hints: ['$\\psi_m^0$ is symmetric about the center for odd $m$ and antisymmetric for even $m$.', 'The integrand of $H\'_{m1}$ is $\\psi_m^0\\,V\'\\,\\psi_1^0$. When is it odd about the center?'], solution: 'Both $V\'$ and $\\psi_1^0$ are even about the center. For even $m$, $\\psi_m^0$ is odd, so the integrand is odd and $H\'_{m1} = 0$. For odd $m$, the integrand is even and the matrix element is generally nonzero. So only $\\psi_3^0$ and $\\psi_5^0$ (and higher odd levels) mix in: a symmetric change keeps the ground state symmetric.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Exact versus first order', prompt: 'Two levels 12.0 meV apart are coupled by a perturbation with no diagonal elements and a real off-diagonal element $H\'_{12} = 3.00$ meV. First order says the lower state contains the upper one with amplitude of size $0.250$. Diagonalize $H = \\begin{pmatrix} 0 & 3 \\\\ 3 & 12\\end{pmatrix}$ meV exactly (Lesson M3.5) and find the exact ratio $|v_2/v_1|$ of the components of the lower eigenvector.', answer: 0.2361, tol: 0.01, hints: ['The characteristic equation $\\lambda^2 - 12\\lambda - 9 = 0$ gives the lower eigenvalue $6 - \\sqrt{45}$ meV.', 'The first row of $(H - E)v = 0$ reads $-Ev_1 + 3v_2 = 0$.'], solution: 'The eigenvalues solve $\\det(H - E) = E^2 - 12E - 9 = 0$, so $E_- = 6 - \\sqrt{45} = -0.708$ meV. The first row of $(H - E_-)v = 0$ gives $(0 - E_-)v_1 + 3v_2 = 0$, so $v_2/v_1 = E_-/3 = -0.236$. First order gave $-0.250$, about 6 percent too large. The ratio of coupling to gap is $0.25$, which is not very small, so a 6 percent error is reasonable.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'A hump mixes one state', prompt: 'For the smooth hump $H\' = V_0\\sin^2(\\pi x/a)$ of Lesson 6.1, Problem 5, show that at first order the only old state mixed into the ground state is $\\psi_3^0$, and find its amplitude $c_3$. Enter $c_3$ in terms of `V0` and `E1`, the ground energy of the well.', answer: 'V0/(32*E1)', vars: { V0: [0.2, 3], E1: [0.5, 3] }, placeholder: 'V0/(...)', hints: ['Write $\\sin^2(\\pi x/a) = \\tfrac12\\big(1 - \\cos(2\\pi x/a)\\big)$. The constant part never connects different states.', 'With $u = \\pi x/a$, use $2\\sin(mu)\\sin u = \\cos((m - 1)u) - \\cos((m + 1)u)$. Over $0 < u < \\pi$, $\\cos(ku)\\cos(2u)$ integrates to zero unless $k = 2$.'], solution: 'The constant part of $\\sin^2 = \\tfrac12(1 - \\cos 2u)$ gives zero for $m \\ne 1$ by orthogonality, so $H\'_{m1} = -\\tfrac{V_0}{2}\\cdot\\tfrac{2}{\\pi}\\displaystyle\\int_0^\\pi \\sin(mu)\\sin u\\cos 2u\\,\\dd u = -\\frac{V_0}{2\\pi}\\int_0^\\pi\\big[\\cos((m - 1)u) - \\cos((m + 1)u)\\big]\\cos 2u\\,\\dd u$. For $m \\ge 2$, only $m - 1 = 2$ survives, with $\\int_0^\\pi\\cos^2 2u\\,\\dd u = \\pi/2$. So $H\'_{m1} = 0$ unless $m = 3$, and $H\'_{31} = -V_0/4$. Then $c_3 = \\dfrac{-V_0/4}{E_1 - 9E_1} = \\dfrac{V_0}{32E_1}$. The sign makes sense: $\\psi_3^0$ is negative at the center, so adding a little of it lowers the ground state where the hump is highest.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'How far it leans', prompt: 'In a well with a weak uniform field, the first-order ground state is $\\psi_1^0 + 0.080\\,\\psi_2^0$, and other admixtures are negligible. Using $x_{12} = -16a/9\\pi^2$, find the shift of $\\langle x\\rangle$ in units of $a$.', answer: -0.02882, tol: 0.01, units: '$a$', hints: ['$\\langle x\\rangle - \\langle x\\rangle^0 \\approx 2\\operatorname{Re}(c_2 x_{12})$.'], solution: '$\\langle x\\rangle - \\tfrac a2 \\approx 2c_2x_{12} = 2(0.080)\\Big(-\\dfrac{16}{9\\pi^2}\\Big)a = 2(0.080)(-0.1801)\\,a = -0.0288\\,a$. The particle leans toward the low side by about 3 percent of the width.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'One percent', prompt: 'For the spin of Worked example 2, the exact amplitude ratio is $-\\tan(\\theta/2)$ with $\\tan\\theta = B_x/B_0$, while first order gives $-B_x/2B_0$. For what ratio $B_x/B_0$ is the exact amplitude exactly 99 percent of the first-order value?', answer: 0.2020, tol: 0.01, hints: ['With $u = B_x/B_0$, the half-angle identity gives $\\tan(\\theta/2) = \\dfrac{\\sqrt{1 + u^2} - 1}{u}$.', 'Set $\\dfrac{\\sqrt{1 + u^2} - 1}{u} = 0.99\\cdot\\dfrac u2$, isolate the square root, and square.'], solution: 'Using $\\tan(\\theta/2) = \\dfrac{\\sin\\theta}{1 + \\cos\\theta} = \\dfrac{\\sqrt{1 + u^2} - 1}{u}$ with $u = \\tan\\theta$, the condition is $\\sqrt{1 + u^2} - 1 = 0.495u^2$. Square $\\sqrt{1 + u^2} = 1 + 0.495u^2$: $1 + u^2 = 1 + 0.99u^2 + 0.245u^4$, so $0.01 = 0.245u^2$ and $u = 0.202$. First order is good to 1 percent for a field tilted by up to $\\arctan 0.202 = 11.4°$. The error grows like $u^2$: it is the first neglected term, $-u^3/8$, divided by $u/2$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Still orthogonal', prompt: 'Two levels $n \\ne k$ are nondegenerate. Show that their first-order states remain orthogonal to first order: $\\braket{\\psi_k}{\\psi_n} = O(\\lambda^2)$.', hints: ['Expand $\\braket{\\psi_k^0 + \\lambda\\psi_k^1}{\\psi_n^0 + \\lambda\\psi_n^1}$ and keep the terms with one power of $\\lambda$.', 'You need $\\braket{\\psi_k^0}{\\psi_n^1} = c_k^{(n)}$ and $\\braket{\\psi_k^1}{\\psi_n^0} = \\big(c_n^{(k)}\\big)^*$, together with $H\'_{nk} = H\'^{\\,*}_{kn}$.'], solution: 'To first order, $\\braket{\\psi_k}{\\psi_n} = \\braket{\\psi_k^0}{\\psi_n^0} + \\lambda\\big(\\braket{\\psi_k^0}{\\psi_n^1} + \\braket{\\psi_k^1}{\\psi_n^0}\\big)$. The first term is zero. The amplitude of $\\psi_k^0$ in $\\psi_n^1$ is $\\dfrac{H\'_{kn}}{E_n^0 - E_k^0}$, and the amplitude of $\\psi_n^0$ in $\\psi_k^1$ is $\\dfrac{H\'_{nk}}{E_k^0 - E_n^0}$, whose complex conjugate is $\\dfrac{H\'^{\\,*}_{nk}}{E_k^0 - E_n^0} = -\\dfrac{H\'_{kn}}{E_n^0 - E_k^0}$, because $H\'$ is Hermitian. The two terms cancel, so the overlap vanishes at first order. This had to happen: the exact states of a Hermitian $H$ with different energies are orthogonal (Lesson 3.5), and first order inherits the property.' }
    ],
    keyIdeas: [
      'The first-order correction to a state is a sum of the other unperturbed states, $\\ket{\\psi_n^1} = \\sum_{m \\ne n}c_m\\ket{\\psi_m^0}$, chosen perpendicular to $\\ket{\\psi_n^0}$.',
      'Each mixing amplitude is a matrix element over an energy gap, $c_m = H\'_{mn}/(E_n^0 - E_m^0)$, found by projecting the first-order equation onto $\\ket{\\psi_m^0}$.',
      'Symmetry decides which matrix elements vanish. A perturbation mixes in nearby levels most readily, and the nearest connected level usually dominates.',
      'Perturbation theory can be trusted when every $|c_m| \\ll 1$: the perturbation must be weak compared with the level spacing. Degenerate levels break the formula.'
    ],
    equations: [
      { label: 'Mixing amplitude', tex: 'c_m = \\frac{H\'_{mn}}{E_n^0 - E_m^0}, \\qquad H\'_{mn} = \\mel{\\psi_m^0}{H\'}{\\psi_n^0}' },
      { label: 'First-order state', tex: '\\ket{\\psi_n} \\approx \\ket{\\psi_n^0} + \\sum_{m\\ne n}\\frac{H\'_{mn}}{E_n^0 - E_m^0}\\ket{\\psi_m^0}' },
      { label: 'Change of an average', tex: '\\langle x\\rangle \\approx \\langle x\\rangle^0 + 2\\operatorname{Re}\\sum_{m\\ne n}c_m\\,x_{nm}' },
      { label: 'Validity', tex: '\\abs{H\'_{mn}} \\ll \\abs{E_n^0 - E_m^0}' }
    ],
    terms: [
      { term: 'Matrix element', def: 'The number $H\'_{mn} = \\mel{\\psi_m^0}{H\'}{\\psi_n^0}$, which measures how strongly the perturbation connects two unperturbed states.' },
      { term: 'Mixing amplitude', def: 'The coefficient $c_m = H\'_{mn}/(E_n^0 - E_m^0)$ of $\\ket{\\psi_m^0}$ in the first-order state of level $n$.' },
      { term: 'First-order state', def: 'The approximation $\\ket{\\psi_n^0} + \\sum_{m \\ne n}c_m\\ket{\\psi_m^0}$ to the perturbed eigenstate.' },
      { term: 'Selection by symmetry', def: 'The vanishing of a matrix element because its integrand is odd, as when an odd perturbation connects two states of the same parity.' },
      { term: 'Polarization', def: 'The shift of a charge distribution, such as $\\langle x\\rangle$, produced by a field. At first order it comes from the mixing amplitudes.' }
    ],
    further: [
      'The mixing amplitudes also give the second-order energy, the subject of Lesson 6.3.',
      'For an atom in an electric field, the induced shift of the electron cloud gives the atomic polarizability, the property behind the refractive index of a gas.'
    ]
  });
  // =====================================================================================
  // 6.3  Second-order energies
  // =====================================================================================
  QM.lesson({
    id: 'q6l3',
    title: 'Second-order energies',
    hook: 'The second-order shift pushes levels apart, and it can never raise a ground state.',
    objectives: [
      'Collect the $\\lambda^2$ terms and derive $E_n^2 = \\sum_{m\\ne n}|H\'_{mn}|^2/(E_n^0 - E_m^0)$, one step at a time.',
      'Predict the sign of each term: levels repel, and a ground state is never raised at second order.',
      'Evaluate second-order shifts from matrix elements and check them against exact answers.',
      'Show that a two-level system reproduces the second-order formula when the coupling is small compared with the gap.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.3', title: 'Second-order energies', sub: 'When the first-order shift vanishes, the next order explains why levels repel' },
        say: [
          'First-order perturbation theory has a blind spot.',
          'When the average of the perturbation is zero, it predicts no shift at all. Yet the levels still move.',
          'This lesson carries the bookkeeping one order further, and finds a rule with a simple picture: levels push each other apart.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['When first order says nothing', 'Collect the terms with $\\lambda^2$', 'The second-order formula, step by step', 'Reading it: level repulsion and the ground state', 'Checks against exact answers'] },
        say: [
          'Here is the plan.',
          'We start with a case where the first-order shift is zero, but the level still moves.',
          'Then we collect the terms with two powers of lambda.',
          'Two inner products, and the first-order state from the last lesson, give the second-order formula.',
          'Reading it term by term gives level repulsion, and a firm rule for ground states.',
          'Finally, we check it against exact answers, including a two-level system solved by hand.'
        ],
        hold: 1
      },
      {
        section: 'When first order says nothing',
        show: {
          type: 'canvas', title: 'When the first-order shift vanishes',
          setup(g) {
            const X = u6(); g.state.ls = []; g.state.ex = [];
            for (let i = 0; i <= 30; i++) { const l = 6 * i / 30; g.state.ls.push(l); g.state.ex.push(X.wellExact('ctilt', l, 0, 1)[0] - 1); }
          },
          draw(g, s) {
            const c = g.c, X = u6(), st = g.state;
            // the floor starts to tilt while segment 0 describes it, then keeps tilting as the plot traces the shift
            const lam0 = 1.5;
            const lam = s.cue >= 1 ? lam0 + (6 - lam0) * g.U.easeInOut((s.T - s.cues[1]) / 3.0) : lam0 * g.U.easeInOut((s.T - 1.2) / 2.0);
            const key = Math.round(lam * 10), L = key / 10;
            const F = g.frame(110, 170, 520, 420, [-0.14, 1.14], [-3.4, 3.8]);
            g.rect(F.X(-0.14), F.y - 6, F.X(0) - F.X(-0.14), F.h + 6, { fill: c.potential });
            g.rect(F.X(1), F.y - 6, F.X(1.14) - F.X(1), F.h + 6, { fill: c.potential });
            g.poly([[F.X(0), F.Y(-3.4)], [F.X(0), F.Y(-L / 2)], [F.X(1), F.Y(L / 2)], [F.X(1), F.Y(-3.4)]], { fill: c.potential, close: true });
            g.line(F.X(0), F.Y(-L / 2), F.X(1), F.Y(L / 2), { color: c.potentialLine, width: 2 });
            g.dot(F.X(0.5), F.Y(0), { r: 6, color: c.fg2 });
            const sw = memo(g, 'c' + key, () => X.wellStates('ctilt', L, 0, 1));
            const E = sw.E[0];
            g.hline(F, 1, { color: c.fg3, width: 1.2, x0: 0, x1: 1 });
            g.hline(F, E, { color: c.purple, width: 2, x0: 0, x1: 1 });
            g.path(F, sw.x, Array.from(sw.psi[0]).map(v => E + 0.75 * v), { color: c.purple, width: 3 });
            g.text('old level', F.X(1.14) + 14, F.Y(1) - 14, { font: 'mono', size: 16, color: c.fg3 });
            const G = g.frame(800, 220, 380, 320, [0, 6], [-0.42, 0.04]);
            const a = g.alpha(s, 1);
            g.grid(G, { yticks: [-0.4, -0.3, -0.2, -0.1, 0], xticks: [0, 2, 4, 6], fmtY: v => v.toFixed(1), alpha: a });
            const nn = Math.max(1, Math.round(lam / 6 * 30));
            g.path(G, st.ls.slice(0, nn + 1), st.ex.slice(0, nn + 1), { color: c.purple, width: 3, alpha: a });
            if (s.cue >= 1) g.dot(G.X(L), G.Y(X.wellExact('ctilt', L, 0, 1)[0] - 1), { r: 7, color: c.purple });
            g.md('gt', 'exact ground-state shift $\\Delta E_1/E_1$', G.x, G.y - 34, { size: 21, color: c.fg2, anchor: 'w', alpha: a });
            g.md('gx', 'tilt across the well, in units of $E_1$', G.x + G.w / 2, G.y + G.h + 48, { size: 20, color: c.fg3, alpha: a });
            g.md('sq', 'falls like the square of the tilt', G.X(0.2), G.Y(-0.33), { size: 21, color: c.purple, anchor: 'w', alpha: g.alpha(s, 2) });
            g.md('cap', 'First order predicts no shift at all: $\\langle x - a/2\\rangle = 0$ in every state.', 640, 650, { size: 22, color: c.fg2, width: 1060, alpha: g.alpha(s, 0) });
          }
        },
        say: [
          'Tilt the floor of the well about its center. The centered tilt averages to zero in every state of the well, so the first-order shift vanishes for every level.',
          'Yet the exact ground-state energy, plotted on the right, goes down as the tilt grows.',
          'It goes down like the square of the tilt. That is a second-order effect, and we can compute it.'
        ]
      },
      {
        section: 'The second-order formula',
        show: {
          type: 'eq', title: 'Collect the terms with $\\lambda^2$', size: 'sm',
          lines: [
            { tex: 'H\\ket{\\psi_n}:\\quad \\coral{\\lambda^2\\big(H^0\\ket{\\psi_n^2} + H\'\\ket{\\psi_n^1}\\big)}', note: 'two products', at: 1 },
            { tex: 'E_n\\ket{\\psi_n}:\\quad \\coral{\\lambda^2\\big(E_n^0\\ket{\\psi_n^2} + E_n^1\\ket{\\psi_n^1} + E_n^2\\ket{\\psi_n^0}\\big)}', note: 'three products', at: 2 },
            { tex: '\\coral{H^0\\ket{\\psi_n^2} + H\'\\ket{\\psi_n^1} = E_n^0\\ket{\\psi_n^2} + E_n^1\\ket{\\psi_n^1} + E_n^2\\ket{\\psi_n^0}}', note: 'the second-order equation', at: 3, box: true }
          ]
        },
        say: [
          'Go back to the substituted series of Lesson 6.1, and this time keep the terms with two powers of lambda, colored coral.',
          'On the left, two products carry lambda squared: H zero times psi n two, and H prime times psi n one.',
          'On the right there are three: E n zero times psi n two, E n one times psi n one, and E n two times psi n zero.',
          'Setting the two sides equal gives the second-order equation. Its new unknowns are E n two and psi n two.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Take the inner product with $\\ket{\\psi_n^0}$', size: 'sm',
          lines: [
            { tex: '\\mel{\\psi_n^0}{H^0}{\\psi_n^2} = E_n^0\\braket{\\psi_n^0}{\\psi_n^2}', note: 'cancels the same term on the right', at: 1 },
            { tex: 'E_n^1\\braket{\\psi_n^0}{\\psi_n^1} = 0', note: '$\\ket{\\psi_n^1}$ is perpendicular to $\\ket{\\psi_n^0}$ (Lesson 6.2)', at: 2 },
            { tex: 'E_n^2\\braket{\\psi_n^0}{\\psi_n^0} = E_n^2', note: 'normalized', at: 3 },
            { tex: '\\coral{E_n^2 = \\mel{\\psi_n^0}{H\'}{\\psi_n^1}}', at: 4, box: true, size: 42 }
          ]
        },
        say: [
          'Take the inner product of this equation with psi n zero, exactly as we did at first order.',
          'H zero acts to the left and gives E n zero, so the two terms containing psi n two cancel. The unknown second-order state drops out.',
          'The term with E n one contains the overlap of psi n zero with psi n one. That overlap is zero, by the choice we made in the last lesson.',
          'Psi n zero is normalized, so the last term on the right is just E n two.',
          'What remains is short: the second-order energy is the matrix element of H prime between the old state and its first-order correction.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Insert the first-order state', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi_n^1} = \\sum_{m\\ne n}\\frac{H\'_{mn}}{E_n^0 - E_m^0}\\ket{\\psi_m^0}', note: 'from Lesson 6.2', at: 1 },
            { tex: 'E_n^2 = \\sum_{m\\ne n}\\frac{H\'_{mn}}{E_n^0 - E_m^0}\\mel{\\psi_n^0}{H\'}{\\psi_m^0} = \\sum_{m\\ne n}\\frac{H\'_{mn}\\,H\'_{nm}}{E_n^0 - E_m^0}', note: 'the amplitudes are numbers', at: 2 },
            { tex: 'H\'_{nm} = H\'^{\\,*}_{mn} \\;\\Rightarrow\\; H\'_{mn}H\'_{nm} = \\abs{H\'_{mn}}^2', note: '$H\'$ is Hermitian', at: 3 },
            { tex: '\\coral{E_n^2 = \\sum_{m\\ne n}\\frac{\\abs{H\'_{mn}}^2}{E_n^0 - E_m^0}}', at: 4, box: true, size: 40 }
          ]
        },
        say: [
          'Two steps remain.',
          'First, insert the first-order state from Lesson 6.2: a sum over the other levels, each with its mixing amplitude.',
          'The amplitudes are numbers, so they come out of the matrix element. Each term then holds two matrix elements, H prime m n and H prime n m.',
          'Second, H prime is Hermitian, so H prime n m is the complex conjugate of H prime m n. Their product is the squared size of one matrix element.',
          'So the second-order shift is a sum over all the other levels: a squared matrix element divided by an energy gap.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'cards', title: 'Reading the formula', cols: 3,
          cards: [
            { k: '01 · Signs', head: 'Levels repel', body: 'Every numerator is positive, so the sign comes from the gap. A level below $n$ pushes it up; a level above pushes it down.', at: 1 },
            { k: '02 · Ground state', head: 'Never raised', body: 'Every other level lies above the ground state, so every term is negative: $E_{\\text{gs}}^2 \\le 0$ for any perturbation.', at: 2 },
            { k: '03 · Neighbors', head: 'Close levels push hardest', body: 'A small gap means a large term, so nearby levels dominate, unless a distant level has a much larger matrix element.', at: 3 }
          ]
        },
        say: [
          'Read the formula term by term.',
          'Every numerator is positive, so each sign comes from its gap. A level below n pushes level n up, and a level above pushes it down. Levels repel.',
          'For the ground state every other level lies above, so every term is negative. At second order, no perturbation can raise a ground state.',
          'And the smaller the gap, the larger the term, so close neighbors push hardest.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Who pushes whom: the terms for the centered tilt',
          draw(g, s) {
            const c = g.c;
            const groups = [
              { at: 0, title: 'level 2', items: [['m = 1', 10.82], ['m = 3', -7.57], ['m = 5', -0.02]], total: 3.23, x: 150 },
              { at: 2, title: 'level 1, the ground state', items: [['m = 2', -10.82], ['m = 4', -0.01], ['m = 6', 0.0]], total: -10.83, x: 700 }
            ];
            groups.forEach((gr, gi) => {
              const a = g.alpha(s, gr.at);
              const B = g.frame(gr.x, 200, 430, 360, [0.4, 4.6], [-12.5, 12.5]);
              g.grid(B, { yticks: [-10, -5, 0, 5, 10], xticks: false, alpha: a });
              g.md('gt' + gi, gr.title, B.x, B.y - 30, { size: 23, color: c.fg2, anchor: 'w', alpha: a });
              gr.items.concat([['total', gr.total]]).forEach((it, k) => {
                const v = it[1], x = B.X(k + 1), col = k === 3 ? c.gold : v >= 0 ? c.coral : c.teal;
                if (Math.abs(v) > 0.05) g.rect(x - 34, Math.min(B.Y(0), B.Y(v)), 68, Math.abs(B.Y(v) - B.Y(0)), { fill: col, alpha: a });
                g.text(it[0], x, B.Y(-12.5) + 24, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a });
                g.text((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1), x, v >= 0 ? B.Y(v) - 16 : B.Y(v) + 18, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a * (Math.abs(v) > 0.05 ? 1 : 0.6) });
              });
            });
            g.md('cap', 'Each bar is one term $|H\'_{mn}|^2/(E_n^0 - E_m^0)$, in units of $10^{-3}\\lambda^2E_1$ for a tilt of size $\\lambda E_1$ across the well. Bars above zero push up; bars below push down.', 640, 650, { size: 21, color: c.fg2, width: 1100, alpha: g.alpha(s, 0) });
          }
        },
        say: [
          'Here are the separate terms for the second level under the centered tilt. Each bar is one term of the sum.',
          'The ground state below pushes level two up. Level three above pushes it down, but less, because it is farther away. The net shift is small and upward.',
          'For the ground state there is no competition. Every level above pushes it down, and level two, the nearest, does almost all the pushing.'
        ],
        ask: { q: 'Reverse the tilt, so that the left side of the floor is raised instead. What happens to the second-order shift of the ground state?', choices: ['It reverses sign', 'It stays exactly the same', 'It vanishes', 'It doubles'], answer: 1, explain: 'Reversing the tilt flips the sign of every matrix element $H\'_{mn}$, but the second-order shift contains only $|H\'_{mn}|^2$. The ground state drops by the same amount whichever way the floor tilts, as symmetry demands: the reversed well is the mirror image of the original.' }
      },
      {
        show: {
          type: 'canvas', title: 'Second order against the exact answer',
          setup(g) {
            const X = u6(); g.state.ls = []; g.state.ex = [];
            for (let i = 0; i <= 36; i++) { const l = 6 * i / 36; g.state.ls.push(l); g.state.ex.push(X.wellExact('ctilt', l, 0, 1)[0] - 1); }
            g.state.k2 = X.wellPT('ctilt', 1, 0, 1).e2[0];
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const G = g.frame(200, 180, 760, 400, [0, 6], [-0.42, 0.05]);
            g.grid(G, { yticks: [-0.4, -0.3, -0.2, -0.1, 0], xticks: [0, 1, 2, 3, 4, 5, 6], fmtY: v => v.toFixed(1) });
            g.fn(G, () => 0, { color: c.teal, width: 2.4, alpha: g.alpha(s, 0) });
            g.path(G, st.ls, st.ex, { color: c.purple, width: 3.4, alpha: g.alpha(s, 0) });
            const up = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 1.6) : 0;
            g.fn(G, l => st.k2 * l * l, { color: c.coral, width: 2.6, upto: up });
            g.md('l1', 'first order: zero', G.X(6) + 16, G.Y(0), { size: 21, color: c.teal, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('l2', 'exact', G.X(6) + 16, G.Y(st.ex[36]) - 4, { size: 21, color: c.purple, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('l3', 'second order: $-0.0108\\,\\lambda^2E_1$', G.X(6) + 16, G.Y(st.k2 * 36) + 26, { size: 21, color: c.coral, anchor: 'w', alpha: g.alpha(s, 1) });
            g.md('yl', 'ground-state shift $\\Delta E_1/E_1$', G.x, G.y - 34, { size: 21, color: c.fg2, anchor: 'w' });
            g.md('xl', 'tilt across the well, $\\lambda$ (units of $E_1$)', G.x + G.w / 2, G.y + G.h + 50, { size: 21, color: c.fg3 });
          }
        },
        say: [
          'Does the formula work? Here again is the exact ground-state shift under the centered tilt, in purple, with first order, zero, in teal.',
          'And here is the second-order prediction in coral: the sum over levels gives about minus one hundredth of lambda squared, times E one.',
          'The two agree closely until the tilt across the well is several times the ground energy. An atom in an electric field behaves the same way: its ground level drops in proportion to the square of the field.'
        ]
      },
      {
        section: 'A two-level check',
        show: {
          type: 'eq', title: 'Two levels, solved exactly', size: 'sm',
          lines: [
            { tex: 'H = \\begin{pmatrix} E_1^0 & g \\\\ g^* & E_2^0\\end{pmatrix}, \\qquad \\Delta = E_2^0 - E_1^0 > 0', note: 'two coupled levels', at: 1 },
            { tex: 'E_\\pm = \\frac{E_1^0 + E_2^0}{2} \\pm \\sqrt{\\Big(\\frac{\\Delta}{2}\\Big)^2 + \\abs{g}^2}', note: 'characteristic equation (M3.5)', at: 2 },
            { tex: '\\sqrt{\\tfrac{\\Delta^2}{4} + \\abs{g}^2} = \\tfrac{\\Delta}{2}\\sqrt{1 + \\tfrac{4\\abs{g}^2}{\\Delta^2}} \\approx \\tfrac{\\Delta}{2} + \\frac{\\abs{g}^2}{\\Delta}', note: '$\\sqrt{1 + u} \\approx 1 + \\tfrac u2$', at: 3 },
            { tex: 'E_- \\approx E_1^0 \\coral{\\;-\\;\\frac{\\abs{g}^2}{\\Delta}}, \\qquad E_+ \\approx E_2^0 \\coral{\\;+\\;\\frac{\\abs{g}^2}{\\Delta}}', note: 'the second-order formula', at: 4, box: true }
          ]
        },
        say: [
          'Here is a check you can do by hand.',
          'Take two levels a gap delta apart, coupled by a matrix element g. The perturbation has no diagonal elements, so first order gives nothing.',
          'The exact energies come from the characteristic equation of this two by two matrix, as in Lesson M3.5: the average of the two levels, plus or minus a square root.',
          'When g is small compared with delta, factor out delta over two and expand the square root with the first two terms of its Taylor series.',
          'The lower level moves down by g squared over delta, and the upper level up by the same amount. That is the second-order formula, and it shows the repulsion directly.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Two levels push apart',
          draw(g, s) {
            const c = g.c;
            const G = g.frame(200, 160, 720, 420, [0, 1], [-1.15, 2.15]);
            g.grid(G, { yticks: [-1, 0, 1, 2], xticks: [0, 0.25, 0.5, 0.75, 1], fmtY: v => String(v) });
            g.md('yl', 'energy, in units of the gap $\\Delta$', G.x, G.y - 30, { size: 21, color: c.fg2, anchor: 'w' });
            g.md('xl', 'coupling $|g|/\\Delta$', G.x + G.w / 2, G.y + G.h + 50, { size: 21, color: c.fg3 });
            g.hline(G, 0, { color: c.fg3, width: 1.2, alpha: 0.7 }); g.hline(G, 1, { color: c.fg3, width: 1.2, alpha: 0.7 });
            const lo = u => 0.5 - Math.sqrt(0.25 + u * u), hi = u => 0.5 + Math.sqrt(0.25 + u * u);
            const up0 = g.U.easeInOut((s.T - 0.3) / 2.2);
            g.fn(G, lo, { color: c.purple, width: 3.4, upto: up0 }); g.fn(G, hi, { color: c.purple, width: 3.4, upto: up0 });
            g.md('lx', 'exact', G.X(1) + 14, G.Y(hi(1)), { size: 21, color: c.purple, anchor: 'w', alpha: g.alpha(s, 0, 1.6) });
            const up1 = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 1.8) : 0;
            g.fn(G, u => -u * u, { color: c.coral, width: 2.4, upto: up1 }); g.fn(G, u => 1 + u * u, { color: c.coral, width: 2.4, upto: up1 });
            g.md('l2', 'second order', G.X(1) + 14, G.Y(2) + 2, { size: 21, color: c.coral, anchor: 'w', alpha: g.alpha(s, 1) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.vline(G, 0.5, { color: c.gold, width: 1.5, alpha: a2 });
              g.dot(G.X(0.5), G.Y(lo(0.5)), { r: 7, color: c.purple, alpha: a2 }); g.dot(G.X(0.5), G.Y(-0.25), { r: 7, color: c.coral, alpha: a2 });
              g.md('m2', 'at $|g| = \\Delta/2$: second order overshoots by a fifth', G.X(0.52), G.Y(0.5), { size: 20, color: c.gold, anchor: 'w', alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) { g.rect(G.X(0), G.y, G.X(0.25) - G.X(0), G.h, { fill: c.teal, alpha: 0.09 * a3 }); g.md('m3', 'agree: $|g| \\ll \\Delta$', G.X(0.02), G.Y(1.7), { size: 20, color: c.teal, anchor: 'w', alpha: a3 }); }
          }
        },
        say: [
          'Here are the two exact levels as the coupling grows, with the gap held fixed. They push apart: the lower level falls and the upper level rises.',
          'The coral curves are second order: g squared over delta, down for the lower level and up for the upper one.',
          'At a coupling of half the gap, second order already overshoots the exact shift by about a fifth.',
          'So the rule from the last lesson still decides validity. The coupling must be small compared with the gap it bridges.'
        ]
      },
      {
        show: {
          type: 'sim', title: 'Second order, level by level', sim: 'perturbation',
          config: { kind: 'bump', kinds: ['bump', 'tilt', 'ctilt'], lambda: 0.6, level: 1, orders: [1, 2], anim: [{ at: 1, to: { lambda: 3.0 }, dur: 3.2, delay: 0.6 }] }
        },
        say: [
          'Here is the bump in the well once more, now with second order included, in coral.',
          'As the bump grows, the coral bars stay almost on top of the exact purple ones, while first order drifts away.',
          'On the error plot, the first-order error rises with slope two, and the second-order error with a slope close to three. Each order removes one more power of lambda from the error.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Collect the $\\lambda^2$ terms and project onto $\\ket{\\psi_n^0}$: $E_n^2 = \\mel{\\psi_n^0}{H\'}{\\psi_n^1}$.',
            'With the first-order state inserted: $E_n^2 = \\sum_{m\\ne n}|H\'_{mn}|^2/(E_n^0 - E_m^0)$.',
            'Levels repel. Close neighbors push hardest, and a ground state is never raised at second order.',
            'The two-level formula reproduces it when $|g| \\ll \\Delta$, and each added order reduces the error by one power of $\\lambda$.'
          ]
        },
        say: [
          'To recap.',
          'Collecting the terms with lambda squared, and projecting onto the old state, gave the second-order energy as one matrix element.',
          'Inserting the first-order state turned it into a sum: squared matrix elements over energy gaps.',
          'Levels repel. Close neighbors push hardest, and a ground state is never raised at second order.',
          'An exact two-level solution reproduces the formula when the coupling is small. Next lesson: what to do when two levels share an energy, and the gap is zero.'
        ]
      }
    ],
    explore: [
      {
        sim: 'perturbation', title: 'Second order at work',
        config: { mode: 'levels', kind: 'ctilt', kinds: ['ctilt', 'bump', 'tilt'], lambda: 2, level: 1, orders: [1, 2], lockMode: true },
        intro: 'The same well as in the last two lessons, $\\hbar = m = a = 1$ with energies in units of $E_1 = \\pi^2/2$, now with second order switched on. The perturbation is $H\' = \\lambda E_1 f(x)$; the centered tilt is $f = x/a - \\tfrac12$. Teal bars are first order, coral bars first plus second order, and purple bars the exact shifts.',
        tasks: [
          'With the **Centered tilt**, the teal bars are all zero. Predict the sign of the exact shift of each of the four levels before you look. Which way must $n = 1$ go, and why can it go only one way?',
          'Still with the centered tilt, set $\\lambda = 2.5$ and read the exact and second-order energies of $n = 1$. Double $\\lambda$ to 5. By what factor does the error of second order grow? Compare with the slope on the error plot.',
          'Choose the **Bump** at $\\lambda = 3$. First order puts $n = 1$ too high and $n = 3$ too low. Explain both with level repulsion: which neighbors push each level, and which wins?',
          'Choose the **Tilt** (not centered) at $\\lambda = 2$. The first-order bars are equal, but the exact shifts are not. Use the bars to estimate the second-order shift of each level, and check which level moves most.'
        ]
      }
    ],
    examples: [
      {
        title: 'A ladder of three levels',
        prompt: 'Three levels sit at $E_1^0 = 0$, $E_2^0 = 20.0$ meV, and $E_3^0 = 50.0$ meV. A static field couples neighbors only: $H\'_{12} = 2.00$ meV and $H\'_{23} = 3.00$ meV, both real, with $H\'_{13} = 0$ and no diagonal elements. Find the second-order shift of each level and compare with the exact eigenvalues.',
        steps: [
          '**First order.** The diagonal elements vanish, so every first-order shift is zero. Everything happens at second order.',
          '**Level 1.** Only level 2 couples to it, and it lies above: $E_1^2 = \\dfrac{(2.00)^2}{0 - 20.0} = -0.200$ meV.',
          '**Level 2.** Level 1 below pushes it up and level 3 above pushes it down: $E_2^2 = \\dfrac{(2.00)^2}{20.0 - 0} + \\dfrac{(3.00)^2}{20.0 - 50.0} = +0.200 - 0.300 = -0.100$ meV.',
          '**Who wins.** Level 3 is farther away, but its matrix element is larger, and the numerator is squared: 9 over 30 beats 4 over 20.',
          '**Level 3.** Only level 2 couples to it, from below: $E_3^2 = \\dfrac{(3.00)^2}{50.0 - 20.0} = +0.300$ meV.',
          '**A check.** The shifts add to zero: $-0.200 - 0.100 + 0.300 = 0$. Each pair of levels pushes apart by equal and opposite amounts.',
          '**Exact.** Diagonalizing the $3\\times3$ matrix gives shifts of $-0.1998$, $-0.0980$, and $+0.2978$ meV. Second order is within $0.003$ meV for every level.'
        ],
        takeaway: 'List the couplings, then let each connected pair push apart by $|H\'_{mn}|^2/|E_n^0 - E_m^0|$. A level in the middle moves toward whichever neighbor pushes it less.'
      },
      {
        title: 'The smooth hump, to second order',
        prompt: 'An electron in an infinite well of width $a = 10.0$ nm ($E_1 = 3.76$ meV) feels a gate potential $H\' = V_0\\sin^2(\\pi x/a)$ with $V_0 = 3.00$ meV. Earlier lessons found $E_1^1 = \\tfrac34V_0$ and that $H\'$ connects the ground state only to $\\psi_3^0$, with $H\'_{31} = -V_0/4$. Find the ground-state energy through second order and compare with an exact solution.',
        steps: [
          '**First order (Lesson 6.1).** $E_1^1 = \\tfrac34V_0 = 2.250$ meV.',
          '**Which levels push (Lesson 6.2).** Only $\\psi_3^0$ connects to the ground state, so the second-order sum has a single term.',
          '**That term.** $E_1^2 = \\dfrac{|H\'_{31}|^2}{E_1^0 - E_3^0} = \\dfrac{V_0^2/16}{E_1 - 9E_1} = -\\dfrac{V_0^2}{128\\,E_1}$.',
          '**Numbers.** $E_1^2 = -\\dfrac{(3.00)^2}{128 \\times 3.76}$ meV $= -0.0187$ meV.',
          '**Total shift.** $E_1^1 + E_1^2 = 2.250 - 0.019 = 2.231$ meV.',
          '**Check.** A finite-difference solution of the full problem gives a shift of $2.2308$ meV. Through second order we are within $0.001$ meV.',
          '**Why so good.** The only mixing amplitude is $c_3 = V_0/32E_1 = 0.025$, very small, so the next term, third order, is tiny.'
        ],
        takeaway: 'When symmetry leaves only a few nonzero matrix elements, second order is a short sum. The size of the mixing amplitudes predicts how good the result will be.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'One push', prompt: 'A level at 3.00 eV is coupled only to a level at 3.80 eV, by a perturbation with $|H\'_{12}| = 0.040$ eV and no diagonal elements. What is the second-order shift of the lower level, in meV?', answer: -2.00, units: 'meV', hints: ['$E_1^2 = |H\'_{12}|^2/(E_1^0 - E_2^0)$.'], solution: '$E_1^2 = \\dfrac{(0.040)^2}{3.00 - 3.80}\\ \\text{eV} = \\dfrac{0.0016}{-0.80}\\ \\text{eV} = -0.0020$ eV $= -2.00$ meV. The upper level rises by the same 2.00 meV, so the gap widens from 0.800 to 0.804 eV.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Ground states', prompt: 'A perturbation acts on a system in its nondegenerate ground state. Which statement about the second-order shift $E_0^2$ is always true?', choices: ['It is zero or negative', 'It is zero or positive', 'Its sign follows the sign of $H\'$', 'It is zero whenever the first-order shift is zero'], answer: 0, why: ['Right. Every term $|H\'_{m0}|^2/(E_0^0 - E_m^0)$ has a positive numerator and a negative denominator.', 'That would need some level below the ground state.', '$H\'$ appears only through $|H\'_{m0}|^2$.', 'The centered tilt has zero first-order shift and a negative second-order shift.'], hints: ['Look at the sign of each denominator $E_0^0 - E_m^0$ for the ground state.'], solution: 'For the ground state, $E_0^0 - E_m^0 < 0$ for every $m$, while each numerator $|H\'_{m0}|^2 \\ge 0$. So every term is negative or zero, and $E_0^2 \\le 0$. It is zero only if $H\'$ connects the ground state to no other state.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Caught in the middle', prompt: 'Level 2 is coupled to level 1, 12.0 meV below it, and to level 3, 4.0 meV above it, with $|H\'_{21}| = |H\'_{23}| = 1.0$ meV. Which way does level 2 move at second order?', choices: ['Down', 'Up', 'Not at all', 'It depends on the signs of $H\'_{21}$ and $H\'_{23}$'], answer: 0, why: ['Right: $1.0/12 - 1.0/4.0 = 0.083 - 0.250 = -0.167$ meV. The closer neighbor, above, pushes harder.', 'Level 1 pushes up, but from three times farther away.', 'The two pushes have equal numerators but different gaps, so they do not cancel.', 'Only the squared sizes enter.'], hints: ['Write the two terms with their signs: the level below pushes up, the level above pushes down.'], solution: '$E_2^2 = \\dfrac{1.0^2}{12.0} + \\dfrac{1.0^2}{-4.0} = 0.083 - 0.250 = -0.167$ meV. With equal matrix elements, the nearer neighbor wins, and it is above, so level 2 moves down.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Two pushes', prompt: 'A ground level at $E_1^0 = 0$ is coupled to levels at $E_2^0 = 6.0$ meV and $E_3^0 = 8.0$ meV, with $|H\'_{21}| = 0.30$ meV and $|H\'_{31}| = 0.40$ meV. Find the second-order shift of the ground level, in μeV.', answer: -35, units: 'μeV', hints: ['Add one term for each connected level: $|H\'_{m1}|^2/(E_1^0 - E_m^0)$.'], solution: '$E_1^2 = \\dfrac{0.30^2}{0 - 6.0} + \\dfrac{0.40^2}{0 - 8.0} = -0.015 - 0.020 = -0.035$ meV $= -35$ μeV. The farther level pushes harder here, because its squared matrix element is almost twice as large.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A tilted spin', prompt: 'For the spin of Lesson 6.2, Worked example 2, with $H^0 = \\mu_BB_0\\sigma_z$ and $H\' = \\mu_BB_x\\sigma_x$ at $B_x = 0.300\\,B_0$, find the second-order shift of the ground-state energy in units of $\\mu_BB_0$.', answer: -0.045, tolAbs: 0.0005, units: '$\\mu_BB_0$', hints: ['The only nonzero matrix element is $H\'_{\\uparrow\\downarrow} = \\mu_BB_x$, and the gap is $2\\mu_BB_0$.'], solution: '$E^2 = \\dfrac{(\\mu_BB_x)^2}{-\\mu_BB_0 - \\mu_BB_0} = -\\dfrac{\\mu_BB_x^2}{2B_0} = -\\dfrac{0.0900}{2}\\,\\mu_BB_0 = -0.0450\\,\\mu_BB_0$. The exact ground energy is $-\\mu_B\\sqrt{B_0^2 + B_x^2} = -1.0440\\,\\mu_BB_0$, a shift of $-0.0440\\,\\mu_BB_0$. Second order is 2 percent too large, as the two-level picture predicts for $|g|/\\Delta = 0.15$.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'The hump and level 2', prompt: 'For the smooth hump $H\' = V_0\\sin^2(\\pi x/a)$, the only old state connected to $\\psi_2^0$ is $\\psi_4^0$, with $H\'_{42} = -V_0/4$. Find the second-order shift $E_2^2$. Enter it in terms of `V0` and `E1`.', answer: '-V0^2/(192*E1)', vars: { V0: [0.2, 3], E1: [0.5, 3] }, placeholder: '-V0^2/(...)', hints: ['$E_2^2 = |H\'_{42}|^2/(E_2^0 - E_4^0)$, with $E_n^0 = n^2E_1$.'], solution: '$E_2^2 = \\dfrac{V_0^2/16}{4E_1 - 16E_1} = -\\dfrac{V_0^2}{192\\,E_1}$. For the numbers of Worked example 2, that is $-0.0125$ meV, and first plus second order, $1.500 - 0.0125 = 1.4875$ meV, agrees with an exact solution to better than $0.0001$ meV.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Reading second order', prompt: 'Which statements about the second-order shift $E_n^2 = \\sum_{m\\ne n}|H\'_{mn}|^2/(E_n^0 - E_m^0)$ are true? Select all that apply.', choices: ['Doubling $H\'$ multiplies every second-order shift by four.', 'The highest level of a system with finitely many levels can only move up at second order.', 'Replacing $H\'$ by $-H\'$ reverses every second-order shift.', 'A level that $H\'$ does not connect to any other level has $E_n^2 = 0$.', 'Second order needs the energies of all the levels that $H\'$ connects to level $n$.'], answer: [0, 1, 3, 4], hints: ['Look at how $H\'$ and the energies enter each term.'], solution: 'True: each term is quadratic in $H\'$. True: for the top level every other level is below, so every term is positive. False: $|H\'_{mn}|^2$ does not change when $H\'$ changes sign. True: every term then has a zero numerator. True: each connected level contributes through its own gap.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Pushes cancel in pairs', prompt: 'A system has a finite number of nondegenerate levels. Show that the second-order shifts of all the levels add to zero, $\\sum_n E_n^2 = 0$, and explain why this fits the picture of levels pushing each other apart.', hints: ['Write the double sum $\\sum_n\\sum_{m\\ne n}|H\'_{mn}|^2/(E_n^0 - E_m^0)$ and pair the term $(n, m)$ with the term $(m, n)$.', 'For a second argument, compare the sum of the exact eigenvalues with the trace of $H^0 + \\lambda H\'$ (Lesson M3.5 and the trace of a matrix).'], solution: 'In $\\sum_n E_n^2 = \\sum_n\\sum_{m\\ne n}\\dfrac{|H\'_{mn}|^2}{E_n^0 - E_m^0}$, the terms $(n, m)$ and $(m, n)$ have equal numerators, since $|H\'_{nm}| = |H\'_{mn}|$, and opposite denominators. Every pair cancels, so the total is zero. A second argument: the sum of the exact eigenvalues equals the trace, $\\Tr H^0 + \\lambda\\Tr H\'$, which is linear in $\\lambda$, so the $\\lambda^2$ part of the sum must vanish. In the picture of repulsion, each pair of levels is pushed apart symmetrically: one rises exactly as much as the other falls, so the spectrum spreads without its center moving. Worked example 1 shows this with three levels.' },
      { id: 'p9', level: 3, type: 'expr', tag: 'Pushed up from below', prompt: 'For the smooth hump $H\' = V_0\\sin^2(\\pi x/a)$, a level $n \\ge 3$ is connected to exactly two old states, $\\psi_{n-2}^0$ and $\\psi_{n+2}^0$, each with matrix element $-V_0/4$. Find $E_n^2$ and show that it is positive. Enter it in terms of `V0`, `E1`, and `n`.', answer: 'V0^2/(32*E1*(n^2 - 1))', vars: { V0: [0.2, 3], E1: [0.5, 3], n: [3, 8] }, placeholder: 'V0^2/(...)', hints: ['$E_n^2 = \\dfrac{V_0^2}{16}\\Big[\\dfrac{1}{E_n^0 - E_{n+2}^0} + \\dfrac{1}{E_n^0 - E_{n-2}^0}\\Big]$, with $E_k^0 = k^2E_1$.', '$n^2 - (n + 2)^2 = -4(n + 1)$ and $n^2 - (n - 2)^2 = 4(n - 1)$.'], solution: 'Using the hints, $E_n^2 = \\dfrac{V_0^2}{16E_1}\\Big[\\dfrac{1}{4(n - 1)} - \\dfrac{1}{4(n + 1)}\\Big] = \\dfrac{V_0^2}{64E_1}\\cdot\\dfrac{2}{n^2 - 1} = \\dfrac{V_0^2}{32E_1(n^2 - 1)}$, which is positive. The two neighbors push with equal matrix elements, but the level below is closer, because the well spectrum spreads out as $n^2$. So it wins, and the level is pushed up. For $n = 3$ and the numbers of Worked example 2 this is $+0.0093$ meV; an exact solution agrees to within $0.001$ meV.' }
    ],
    keyIdeas: [
      'Collecting the $\\lambda^2$ terms and projecting onto $\\ket{\\psi_n^0}$ gives $E_n^2 = \\mel{\\psi_n^0}{H\'}{\\psi_n^1}$; inserting the first-order state gives $E_n^2 = \\sum_{m\\ne n}|H\'_{mn}|^2/(E_n^0 - E_m^0)$.',
      'Levels repel: a level below pushes level $n$ up and a level above pushes it down, hardest when the gap is small or the matrix element large.',
      'A nondegenerate ground state is never raised at second order. Shifts that vanish at first order by symmetry usually appear here, growing as the square of the perturbation.',
      'For two levels the exact result $\\tfrac12(E_1^0 + E_2^0) \\pm \\sqrt{\\Delta^2/4 + |g|^2}$ reduces to the second-order formula when $|g| \\ll \\Delta$.'
    ],
    equations: [
      { label: 'Second-order equation', tex: 'H^0\\ket{\\psi_n^2} + H\'\\ket{\\psi_n^1} = E_n^0\\ket{\\psi_n^2} + E_n^1\\ket{\\psi_n^1} + E_n^2\\ket{\\psi_n^0}' },
      { label: 'Second-order energy', tex: 'E_n^2 = \\sum_{m\\ne n}\\frac{\\abs{\\mel{\\psi_m^0}{H\'}{\\psi_n^0}}^2}{E_n^0 - E_m^0}' },
      { label: 'Two coupled levels', tex: 'E_\\pm = \\frac{E_1^0 + E_2^0}{2} \\pm \\sqrt{\\Big(\\frac{E_2^0 - E_1^0}{2}\\Big)^2 + \\abs{g}^2}' }
    ],
    terms: [
      { term: 'Second-order shift', def: 'The correction $E_n^2$, quadratic in the perturbation, built from the matrix elements of $H\'$ between level $n$ and every other level.' },
      { term: 'Level repulsion', def: 'The tendency of coupled levels to push apart: at second order the lower of two coupled levels moves down and the upper moves up by the same amount.' },
      { term: 'Second-order equation', def: 'The equation from the $\\lambda^2$ terms of $H\\ket{\\psi} = E\\ket{\\psi}$, which fixes $E_n^2$ and $\\ket{\\psi_n^2}$.' },
      { term: 'Quadratic Stark shift', def: 'The lowering of an atomic level in proportion to the square of an applied electric field, a second-order effect.' }
    ],
    further: [
      'Third order involves products of three matrix elements, such as $H\'_{nm}H\'_{mk}H\'_{kn}$. It vanishes for the ladder of Worked example 1, which is why second order did so well there.',
      'The next lesson, 6.4, treats levels with exactly the same energy, where the second-order denominators vanish.'
    ]
  });
  // ---------- 6.4 helpers: densities of the square box, drawn into small offscreen images ----------
  // box states ψ_nm = 2 sin(nπx) sin(mπy) on the unit square; the degenerate pair is (1,2) and (2,1)
  const BOX_N = 96;
  const boxRamp = v => { // dark stage ramp: background → brand purple → pale lavender
    const A = [10, 10, 11], B = [123, 47, 190], C = [236, 226, 248];
    const [u, w, f] = v < 0.5 ? [A, B, v / 0.5] : [B, C, (v - 0.5) / 0.5];
    return [u[0] + (w[0] - u[0]) * f, u[1] + (w[1] - u[1]) * f, u[2] + (w[2] - u[2]) * f];
  };
  // density of α ψ12 + β ψ21 (α² + β² = 1) into canvas cv, scaled to its own maximum
  function boxImage(cv, al, be) {
    const n = BOX_N, ctx = cv.getContext('2d'), id = ctx.createImageData(n, n), vals = new Float32Array(n * n);
    let mx = 1e-12;
    for (let j = 0; j < n; j++) {
      const y = (n - 1 - j + 0.5) / n, sy1 = Math.sin(PI * y), sy2 = Math.sin(2 * PI * y);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n, v = 2 * (al * Math.sin(PI * x) * sy2 + be * Math.sin(2 * PI * x) * sy1), d = v * v;
        vals[j * n + i] = d; if (d > mx) mx = d;
      }
    }
    for (let k = 0; k < n * n; k++) { const col = boxRamp(Math.pow(vals[k] / mx, 0.8)); id.data[4 * k] = col[0]; id.data[4 * k + 1] = col[1]; id.data[4 * k + 2] = col[2]; id.data[4 * k + 3] = 255; }
    ctx.putImageData(id, 0, 0);
  }
  function boxCanvas() { const cv = document.createElement('canvas'); cv.width = BOX_N; cv.height = BOX_N; return cv; }
  // draw a density image in the square (x, y, size) with a frame; marks the impurity at r0 = [x0, y0]
  function drawBox(g, cv, x, y, size, a, r0, ra) {
    const c = g.c, ctx = g.ctx;
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x, y, size, size); ctx.restore();
    g.rect(x, y, size, size, { color: c.axis, width: 1.5, alpha: a });
    if (r0 && ra > 0) g.dot(x + r0[0] * size, y + (1 - r0[1]) * size, { r: 7, color: c.gold, alpha: a * ra });
  }
  // =====================================================================================
  // 6.4  Degenerate perturbation theory
  // =====================================================================================
  QM.lesson({
    id: 'q6l4',
    title: 'Degenerate perturbation theory',
    hook: 'When two states share an energy, the perturbation first chooses the right combinations, and then splits them.',
    objectives: [
      'Explain why the nondegenerate formulas fail when two states share an energy, and why the exact states do not approach a unique old state as $\\lambda \\to 0$.',
      'Build the matrix $W$ of the perturbation inside a degenerate level, and find its eigenvalues (the first-order energies) and eigenvectors (the good states).',
      'Use a symmetry, or an operator that commutes with the perturbation, to find good states without computing.',
      'Describe an avoided crossing with the two-level formula and find its minimum gap.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.4', title: 'Degenerate perturbation theory', size: 100, sub: 'When two states share an energy, the perturbation decides which combinations survive' },
        say: [
          'So far, every level had an energy of its own.',
          'Many systems have degenerate levels: different states with exactly the same energy. Then the formulas of the last two lessons divide by zero.',
          'This lesson shows what goes wrong, and how a small matrix problem from Part One fixes it.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why the formulas fail at a degeneracy', 'The perturbation chooses the starting states', 'Diagonalize $H\'$ inside the degenerate level', 'Good states from symmetry: a square box with an impurity', 'Nearly degenerate levels: avoided crossings'] },
        say: [
          'Here is the plan.',
          'First, we see exactly why the old formulas fail when two states share an energy.',
          'The cure is to let the perturbation choose which combinations of the degenerate states to start from.',
          'That choice comes from diagonalizing the perturbation inside the degenerate level, a two by two problem.',
          'Then a square box with a small impurity shows good states that can be found by symmetry.',
          'Finally, we look at levels that are only nearly degenerate, which meet in an avoided crossing.'
        ],
        hold: 1
      },
      {
        section: 'What goes wrong',
        show: {
          type: 'eq', title: 'The trouble with a shared energy',
          lines: [
            { tex: 'E_a^0 = E_b^0 \\quad\\Rightarrow\\quad c_b = \\frac{H\'_{ba}}{E_a^0 - E_b^0} = \\frac{H\'_{ba}}{0}', note: 'unless $H\'_{ba} = 0$', at: 1 },
            { tex: 'H^0\\big(\\alpha\\ket{\\psi_a^0} + \\beta\\ket{\\psi_b^0}\\big) = E^0\\big(\\alpha\\ket{\\psi_a^0} + \\beta\\ket{\\psi_b^0}\\big)', note: 'every combination has the same energy', at: 2 },
            { tex: '\\text{Which } \\alpha \\text{ and } \\beta\\,?', note: 'the perturbation decides', at: 3, box: true }
          ]
        },
        say: [
          'Suppose two states, psi a zero and psi b zero, share the same unperturbed energy.',
          'The mixing amplitude between them has their energy difference in its denominator, and that is now zero. Unless H prime b a happens to vanish, the formula blows up.',
          'The deeper reason is this. Any combination, alpha times psi a zero plus beta times psi b zero, is an eigenstate of H zero with the same energy. So we do not know which state to start from.',
          'The perturbation decides. However small it is, it picks out particular combinations, and an expansion around any other combination fails.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'A small perturbation chooses the states',
          draw(g, s) {
            const c = g.c, mu = [0.8211, -0.6211], th = 0.49139;
            const F = g.frame(130, 190, 500, 380, [0, 1], [-1, 1]);
            g.grid(F, { yticks: [-1, -0.5, 0, 0.5, 1], xticks: [0, 0.25, 0.5, 0.75, 1], fmtY: v => String(v) });
            g.md('fy', 'energy $E - E^0$ (arbitrary units)', F.x, F.y - 30, { size: 21, color: c.fg2, anchor: 'w' });
            g.md('fx', 'strength $\\lambda$', F.x + F.w / 2, F.y + F.h + 48, { size: 21, color: c.fg3 });
            const lam = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 3.0) : 0;
            g.dot(F.X(0), F.Y(0), { r: 8, color: c.fg });
            g.md('deg', 'one level, two states', F.X(0.03), F.Y(0) - 26, { size: 20, color: c.fg2, anchor: 'w', alpha: 1 - g.alpha(s, 1) });
            if (lam > 0) {
              g.line(F.X(0), F.Y(0), F.X(lam), F.Y(mu[0] * lam), { color: c.purple, width: 3.4 });
              g.line(F.X(0), F.Y(0), F.X(lam), F.Y(mu[1] * lam), { color: c.teal, width: 3.4 });
              g.dot(F.X(lam), F.Y(mu[0] * lam), { r: 7, color: c.purple }); g.dot(F.X(lam), F.Y(mu[1] * lam), { r: 7, color: c.teal });
            }
            // the plane of the two old states, with the exact eigenvectors
            const cx = 960, cy = 390, R = 150;
            g.circle(cx, cy, R, { color: c.grid, width: 1.5 });
            g.line(cx - R - 20, cy, cx + R + 30, cy, { color: c.axis, width: 1.5 });
            g.line(cx, cy + R + 20, cx, cy - R - 30, { color: c.axis, width: 1.5 });
            g.tex('ea', '\\psi_a^0', cx + R + 40, cy, { size: 24, color: c.fg2, anchor: 'w' });
            g.tex('eb', '\\psi_b^0', cx, cy - R - 44, { size: 24, color: c.fg2 });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.arrow(cx, cy, cx + R * Math.cos(th), cy - R * Math.sin(th), { color: c.purple, width: 4, head: 16, alpha: a2 });
              g.arrow(cx, cy, cx - R * Math.sin(th), cy - R * Math.cos(th), { color: c.teal, width: 4, head: 16, alpha: a2 });
              g.md('fixed', 'the same directions for every $\\lambda > 0$', cx, cy + R + 56, { size: 20, color: c.fg2, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            g.md('good', 'good states', cx + R * Math.cos(th) + 14, cy - R * Math.sin(th) - 18, { size: 21, color: c.gold, anchor: 'w', alpha: a3 });
          }
        },
        say: [
          'Here is the smallest example: two states with the same energy, and a perturbation, W, that couples them.',
          'Turn the perturbation on. The exact levels split, and each one moves along a straight line, because no other level is nearby.',
          'On the right, the two exact eigenstates are drawn as arrows in the plane of the two old states. They point along fixed directions, set by W, however small lambda is.',
          'So as lambda shrinks to zero, the exact states do not approach psi a zero or psi b zero. They approach these particular combinations, called good states. Perturbation theory must start from them.'
        ]
      },
      {
        section: 'The fix',
        show: {
          type: 'eq', title: 'Start from an unknown combination', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi^0} = \\alpha\\ket{\\psi_a^0} + \\beta\\ket{\\psi_b^0}', note: 'to be determined', at: 1 },
            { tex: '\\teal{\\big(H^0 - E^0\\big)\\ket{\\psi^1} = \\big(E^1 - H\'\\big)\\ket{\\psi^0}}', note: 'the first-order equation (Lesson 6.1)', at: 2 },
            { tex: '\\bra{\\psi_a^0}:\\quad 0 = \\teal{E^1}\\alpha - \\big(W_{aa}\\alpha + W_{ab}\\beta\\big)', note: '$H^0$ acts to the left: $E^0 - E^0 = 0$; and $\\braket{\\psi_a^0}{\\psi^0} = \\alpha$', at: 3 },
            { tex: '\\bra{\\psi_b^0}:\\quad 0 = \\teal{E^1}\\beta - \\big(W_{ba}\\alpha + W_{bb}\\beta\\big)', note: '$W_{ij} \\equiv \\mel{\\psi_i^0}{H\'}{\\psi_j^0}$', at: 4 }
          ]
        },
        say: [
          'The fix uses the same first-order equation, with one change.',
          'Let the starting state be an unknown combination, alpha psi a zero plus beta psi b zero.',
          'The first-order equation is the one from Lesson 6.1, written with this starting state.',
          'Take its inner product with psi a zero. H zero acts to the left and gives E zero, so the left side vanishes. On the right, H prime contributes its matrix elements inside the level, which we call W.',
          'The inner product with psi b zero gives a second equation of the same kind.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A two-by-two eigenvalue problem',
          lines: [
            { tex: '\\begin{pmatrix} W_{aa} & W_{ab} \\\\ W_{ba} & W_{bb}\\end{pmatrix}\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix} = \\teal{E^1}\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix}', note: '$H\'$ inside the degenerate level', at: 1, box: true },
            { tex: '\\teal{E^1_\\pm} = \\frac{W_{aa} + W_{bb}}{2} \\pm \\sqrt{\\Big(\\frac{W_{aa} - W_{bb}}{2}\\Big)^2 + \\abs{W_{ab}}^2}', note: 'characteristic equation (M3.5)', at: 2 },
            { tex: '\\text{eigenvectors } (\\alpha, \\beta) = \\text{the good states}', note: 'start the expansion from these', at: 3 }
          ]
        },
        say: [
          'Rearranged, the two equations say one thing.',
          'The matrix W, the perturbation restricted to the degenerate level, times the column alpha, beta, equals E one times the same column. It is an eigenvalue problem.',
          'Its two eigenvalues, from the characteristic equation of Lesson M3.5, are the two first-order energies. The degenerate level splits in two.',
          'Its eigenvectors are the good states: the combinations the perturbation chooses, and the right place to start the expansion.',
          'In words: inside a degenerate level, first-order perturbation theory means diagonalizing the perturbation. With more than two states, W is simply a larger matrix.'
        ],
        hold: 1.5,
        ask: { q: 'A doubly degenerate level has $W = \\begin{pmatrix} 2 & 0 \\\\ 0 & 5\\end{pmatrix}$ meV in the basis $\\psi_a^0, \\psi_b^0$. What are the good states and their first-order shifts?', choices: ['$\\psi_a^0$ shifts by 2 meV and $\\psi_b^0$ by 5 meV', '$(\\psi_a^0 \\pm \\psi_b^0)/\\sqrt2$ shift by $\\pm 1.5$ meV', 'Both shift by 3.5 meV', 'None: the method fails because $W_{ab} = 0$'], answer: 0, explain: 'This $W$ is already diagonal, so its eigenvectors are $\\psi_a^0$ and $\\psi_b^0$ themselves, with eigenvalues 2 and 5 meV. When the perturbation does not connect the degenerate states, the original basis is already good, and the dangerous term $H\'_{ba}/0$ never appears.' }
      },
      {
        section: 'Good states from symmetry',
        show: {
          type: 'canvas', title: 'A square box with a small impurity',
          setup(g) { g.state.cv = [boxCanvas(), boxCanvas(), boxCanvas(), boxCanvas()]; boxImage(g.state.cv[0], 1, 0); boxImage(g.state.cv[1], 0, 1); g.state.key = ''; },
          draw(g, s) {
            const c = g.c, st = g.state;
            const t5 = since(s, 5);
            const ang = t5 > 0 ? 0.42 * t5 : 0;
            const r0 = [0.5 + 0.21 * Math.cos(2.32 + ang), 0.5 + 0.17 * Math.sin(2.32 + ang)];
            const p = Math.sin(PI * r0[0]) * Math.sin(2 * PI * r0[1]), q = Math.sin(2 * PI * r0[0]) * Math.sin(PI * r0[1]), nn = Math.hypot(p, q) || 1;
            const key = r0[0].toFixed(3) + ',' + r0[1].toFixed(3);
            if (key !== st.key) { st.key = key; boxImage(st.cv[2], -q / nn, p / nn); boxImage(st.cv[3], p / nn, q / nn); }
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            // cue 0: box states are products of well states; the formula moves below the pictures when they appear
            g.tex('prod', '\\psi_{nm} = \\tfrac{2}{a}\\sin\\tfrac{n\\pi x}{a}\\,\\sin\\tfrac{m\\pi y}{a}, \\qquad E_{nm} = (n^2 + m^2)\\,E_1', 640 - 335 * a1, 330 + 140 * a1, { size: 22, alpha: a0 });
            drawBox(g, st.cv[0], 100, 205, 190, a1, r0, a2); drawBox(g, st.cv[1], 320, 205, 190, a1, r0, a2);
            g.tex('o1', '\\psi_{12}', 195, 178, { size: 24, alpha: a1 }); g.tex('o2', '\\psi_{21}', 415, 178, { size: 24, alpha: a1 });
            g.md('same', 'the same energy, $5E_1$', 305, 425, { size: 21, color: c.fg2, alpha: a1 });
            g.tex('w', 'W_{ij} \\approx V_0A\\,\\psi_i(\\vb r_0)\\,\\psi_j(\\vb r_0)', 305, 532, { size: 26, alpha: a2 });
            g.md('imp', 'gold dot: a small bump of height $V_0$ and area $A$ at $\\vb r_0$', 305, 580, { size: 19, color: c.gold, alpha: a2 });
            drawBox(g, st.cv[2], 640, 205, 240, a3, r0, a3); drawBox(g, st.cv[3], 930, 205, 240, a4, r0, a4);
            g.md('g1', 'good state $\\ket{-}$', 760, 178, { size: 22, color: c.teal, alpha: a3 });
            g.md('g2', 'good state $\\ket{+}$', 1050, 178, { size: 22, color: c.purple, alpha: a4 });
            g.md('s1', 'zero at the impurity: no shift', 760, 474, { size: 21, color: c.teal, alpha: a3 });
            g.md('s2b', 'largest at the impurity:', 1050, 470, { size: 21, color: c.purple, alpha: a4 });
            g.tex('s2', 'E^1 = V_0A\\big(\\psi_{12}^2 + \\psi_{21}^2\\big)_{\\vb r_0}', 1050, 506, { size: 22, color: c.purple, alpha: a4 });
            g.md('mv', 'the good states turn as the impurity moves', 905, 580, { size: 21, color: c.gold, alpha: g.alpha(s, 5) });
          }
        },
        say: [
          'Here is an example where a picture finds the answer. In a square box, a state is a product of two well states, as in Lesson 5.5, and its energy is the sum of theirs.',
          'With E one the ground energy of one well, two humps in one direction and one in the other give one plus four, or five E one. That happens in two ways: two humps along y, or along x.',
          'Place a tiny impurity in the box, the gold dot: a small bump of height V zero and area A. Each matrix element of W then involves only the values of the two states at that point.',
          'One good state is easy to guess: the combination that vanishes right at the impurity. It never feels the bump, so its energy does not move.',
          'The other good state is as large as possible at the impurity, and it takes the whole shift.',
          'Move the impurity, and the good states turn to follow it. The unshifted one always keeps a node on the impurity.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The algebra behind the picture', size: 'sm',
          lines: [
            { tex: 'W_{ij} = \\int\\psi_i\\,V\'\\,\\psi_j\\,\\dd^2r \\approx V_0A\\,\\psi_i(\\vb r_0)\\,\\psi_j(\\vb r_0)', note: 'states nearly constant across the bump', at: 1 },
            { tex: 'W = V_0A\\begin{pmatrix} p^2 & pq \\\\ pq & q^2\\end{pmatrix}, \\qquad p = \\psi_{12}(\\vb r_0), \\ q = \\psi_{21}(\\vb r_0)', at: 2 },
            { tex: '\\teal{E^1 = 0}: \\quad \\ket{-} \\propto -q\\ket{\\psi_{12}} + p\\ket{\\psi_{21}}', note: '$W$ times $(-q, p)$ is zero; its value at $\\vb r_0$ is $-qp + pq = 0$', at: 3 },
            { tex: '\\teal{E^1 = V_0A\\,(p^2 + q^2)}: \\quad \\ket{+} \\propto p\\ket{\\psi_{12}} + q\\ket{\\psi_{21}}', note: 'eigenvalues add up to the trace', at: 4, box: true }
          ]
        },
        say: [
          'Here is the algebra behind the picture.',
          'If the impurity is small, each state is nearly constant across it. Each matrix element is then the bump height times its area, times the two states evaluated at the impurity.',
          'Call those two values p and q. The matrix W has p squared and q squared on its diagonal, and p q off it.',
          'Multiply W by the column minus q, p, and both entries cancel. So minus q times the first state plus p times the second has eigenvalue zero, and it vanishes at the impurity, as the picture showed.',
          'The two eigenvalues add up to the trace of W, so the other one is V zero A times p squared plus q squared. It belongs to the combination that is largest at the impurity.'
        ]
      },
      {
        show: {
          type: 'cards', title: 'Finding good states without computing', cols: 3,
          cards: [
            { k: '01 · Commuting operators', head: 'Look for $A$ with $[A, H^0] = [A, H\'] = 0$', body: 'If its eigenvalues differ inside the level, its eigenstates are good states (Lesson 3.12; Problem 8).', at: 1 },
            { k: '02 · A mirror symmetry', head: 'Swap $x$ and $y$ in the box', body: 'For a perturbation unchanged by the swap, the good states are $(\\psi_{12} \\pm \\psi_{21})/\\sqrt2$.', at: 2 },
            { k: '03 · Hydrogen', head: 'Every level is degenerate', body: 'Lesson 6.5 picks states of definite $j$ and $m_j$, because the fine-structure terms commute with $J^2$ and $J_z$.', at: 3 }
          ]
        },
        say: [
          'Often the good states can be found without computing anything.',
          'Look for an operator that commutes with both H zero and the perturbation. If its eigenvalues differ inside the degenerate level, its eigenstates are good states, by the result on commuting operators in Lesson 3.12.',
          'For example, a perturbation that is unchanged when x and y are swapped has the symmetric and antisymmetric combinations of the two box states as its good states.',
          'And in hydrogen, where every level is degenerate, this is how the next lesson will choose its states.'
        ]
      },
      {
        section: 'Avoided crossings',
        show: {
          type: 'canvas', title: 'Nearly degenerate levels: an avoided crossing',
          setup(g) {
            const X = u6(); const S = X.dwSetup(40); g.state.S = S; g.state.es = []; g.state.lo = []; g.state.hi = [];
            for (let i = 0; i <= 48; i++) { const e = -1.2 + 2.4 * i / 48; const r = X.dwExact(40, e, 2); g.state.es.push(e); g.state.lo.push(r.E[0]); g.state.hi.push(r.E[1]); }
          },
          draw(g, s) {
            const c = g.c, X = u6(), st = g.state, S = st.S;
            const F = g.frame(620, 175, 560, 420, [-1.2, 1.2], [S.Ebar - 1.3, S.Ebar + 1.3]);
            g.grid(F, { yticks: false, xticks: [-1, -0.5, 0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v.toFixed(1)) });
            g.md('xl', 'bias $\\varepsilon$ on the right half (units of $E_1$)', F.x + F.w / 2, F.y + F.h + 50, { size: 20, color: c.fg3 });
            g.md('yl', 'energy', F.x, F.y - 26, { size: 21, color: c.fg2, anchor: 'w' });
            let eps = -1.1;
            if (s.cue >= 2 && s.cue < 3) eps = -1.1 + 2.2 * g.U.easeInOut((s.T - s.cues[2]) / 6.5);
            else if (s.cue >= 3) eps = 1.1 - 0.95 * g.U.easeInOut((s.T - s.cues[3]) / 3.5);
            const es = g.N.linspace(-1.2, 1.2, 200), mod = Array.from(es).map(e => X.dwModel(S, e));
            const a1 = g.alpha(s, 1);
            g.path(F, es, mod.map(m => m.dL), { color: c.fg3, width: 1.8, alpha: a1 });
            g.path(F, es, mod.map(m => m.dR), { color: c.fg3, width: 1.8, alpha: a1 });
            const a2 = g.alpha(s, 2);
            g.path(F, st.es, st.lo, { color: c.purple, width: 4.5, alpha: a2 });
            g.path(F, st.es, st.hi, { color: c.purple, width: 4.5, alpha: a2 });
            const a4 = g.alpha(s, 4), a5 = g.alpha(s, 5);
            g.path(F, es, mod.map(m => m.two[0]), { color: c.teal, width: 2, alpha: a4 });
            g.path(F, es, mod.map(m => m.two[1]), { color: c.teal, width: 2, alpha: a4 });
            g.path(F, es, mod.map(m => m.nd[0]), { color: c.coral, width: 2, alpha: a5 });
            g.path(F, es, mod.map(m => m.nd[1]), { color: c.coral, width: 2, alpha: a5 });
            if (a4 > 0) { const t0 = X.dwModel(S, 0).two; g.arrow(F.X(0.07), F.Y(t0[1]) + 3, F.X(0.07), F.Y(t0[0]) - 3, { color: c.gold, width: 2, head: 10, alpha: a4 }); g.arrow(F.X(0.07), F.Y(t0[0]) - 3, F.X(0.07), F.Y(t0[1]) + 3, { color: c.gold, width: 2, head: 10, alpha: a4 }); g.tex('gap', '2g', F.X(0.07) + 12, F.Y(S.Ebar), { size: 24, color: c.gold, anchor: 'w', alpha: a4 }); }
            g.md('lL', 'left well', F.X(1.18), F.Y(X.dwModel(S, 1.18).dL) + 22, { size: 19, color: c.fg3, anchor: 'e', alpha: a1 });
            g.md('lR', 'right well', F.X(0.98), F.Y(X.dwModel(S, 0.98).dR) - 26, { size: 19, color: c.fg3, anchor: 'e', alpha: a1 });
            const sw = memo(g, 'd' + Math.round(eps * 50), () => X.dwExact(40, Math.round(eps * 50) / 50, 2));
            if (s.cue >= 2) { g.vline(F, eps, { color: c.fg3, width: 1 }); g.dot(F.X(eps), F.Y(sw.E[0]), { r: 7, color: c.purple }); g.dot(F.X(eps), F.Y(sw.E[1]), { r: 7, color: c.sky }); }
            const fade = 1 - g.alpha(s, 3);
            [[0, 190, c.purple, 'lower state'], [1, 400, c.sky, 'upper state']].forEach(([k, y0, col, name]) => {
              if (fade <= 0.01) return;
              const D = g.frame(90, y0, 400, 150, [-0.04, 1.04], [0, 1]);
              const psi = sw.psi[k]; let mx = 1e-9; const d = Array.from(psi).map(v => { const q = v * v; mx = Math.max(mx, q); return q; });
              g.rect(D.X(0.45), D.y, D.X(0.55) - D.X(0.45), D.h, { fill: c.potential, alpha: fade });
              g.rect(D.X(0.5), D.y + D.h * (1 - 0.9 * Math.max(0, eps + 1.2) / 2.4), D.X(1) - D.X(0.5), D.h * 0.9 * Math.max(0, eps + 1.2) / 2.4, { fill: c.potential, alpha: 0.35 * fade });
              g.line(D.X(0), D.y + D.h, D.X(1), D.y + D.h, { color: c.axis, width: 1.5, alpha: fade });
              g.area(D, sw.x, d.map(v => 0.92 * v / mx), { color: col, alpha: 0.3 * fade });
              g.path(D, sw.x, d.map(v => 0.92 * v / mx), { color: col, width: 2.6, alpha: fade });
              g.md('dn' + k, name, D.x, D.y - 20, { size: 20, color: col, anchor: 'w', alpha: fade });
            });
            const af = g.alpha(s, 3);
            g.tex('f1', 'H = \\begin{pmatrix} E_L & g \\\\ g & E_R\\end{pmatrix}', 300, 250, { size: 32, alpha: af });
            g.tex('f2', 'E_\\pm = \\tfrac{1}{2}(E_L + E_R) \\pm \\sqrt{\\tfrac14(E_L - E_R)^2 + g^2}', 300, 360, { size: 27, alpha: af });
            g.tex('f3', '\\text{far away: } E \\approx E_L + \\frac{g^2}{E_L - E_R}', 300, 470, { size: 26, color: c.coral, alpha: g.alpha(s, 5) });
          }
        },
        say: [
          'Degeneracy matters even when it is not exact. Here is a box split by a thin barrier into two halves, with the right half raised by a bias, epsilon.',
          'With no tunneling, each state would live in one half, and its energy would follow one of these straight gray lines. The lines cross at zero bias.',
          'But the exact levels, in purple, never meet. Tunneling through the barrier couples the halves, and near the crossing the levels repel. Watch the lower state move from one side to the other.'
        ]
      },
      {
        say: [
          'In the basis of states confined to one side, this is a two by two problem: the uncoupled energies on the diagonal, and a tunneling coupling g off the diagonal.',
          'Its eigenvalues, the teal curves, lie right on the exact levels. At the crossing the gap is two g: degenerate perturbation theory, done exactly.',
          'Ordinary second order, in coral, works far from the crossing and blows up near it, as its vanishing denominator warns. When two levels come close, diagonalize them together.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'At a degeneracy every combination of the degenerate states is an eigenstate of $H^0$, and the nondegenerate formulas divide by zero.',
            'Diagonalize $W_{ij} = \\mel{\\psi_i^0}{H\'}{\\psi_j^0}$ inside the level: its eigenvalues are the first-order energies, and its eigenvectors are the good states.',
            'Symmetry, or an operator that commutes with $H^0$ and $H\'$, often gives the good states directly.',
            'Two nearly degenerate levels coupled by $g$ avoid each other with a minimum gap $2|g|$.'
          ]
        },
        say: [
          'To recap.',
          'At a degeneracy, every combination of the degenerate states is an eigenstate of H zero, and the formulas of the last two lessons divide by zero.',
          'The cure is to diagonalize the perturbation inside the level. The eigenvalues are the first-order energies, and the eigenvectors are the good states.',
          'Symmetry, or an operator that commutes with both parts of the Hamiltonian, often hands us the good states directly.',
          'And two nearly degenerate levels coupled by g avoid each other, with a minimum gap of two g. Next, all of this comes together in the fine structure of hydrogen.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q6aBox', title: 'Good states in a square box',
        config: { x0: 0.333, y0: 0.25, strength: 0.15 },
        intro: 'A particle in a square box of side $a$, with $\\hbar = m = a = 1$ and $E_1 = \\pi^2/2$. The states $\\psi_{12}$ and $\\psi_{21}$ share the energy $5E_1$. A small impurity, a Gaussian bump of width $0.05a$ and total strength $S = \\int V\'\\,\\dd^2r$, sits at $\\vb r_0$. The maps show the two good states from first-order degenerate perturbation theory. The level diagram compares their first-order energies with a numerical diagonalization in 100 box states.',
        tasks: [
          'With the impurity at $(a/3, a/4)$, read $p$ and $q$ from the readouts. Predict the weights of the shifted good state from the ratio $p^2 : q^2$, then compare with the weights readout.',
          'Predict the good states with the impurity on the line $x = a/2$, then move it there. Why is the original pair already good? Which state moves?',
          'Put the impurity on the diagonal $x = y$. Predict the good states from the mirror symmetry, then check the maps and the mixing angle.',
          'Raise the strength until the numerical levels differ from first order by about 10 percent. How large is the first-order splitting then, compared with the gap $3E_1$ to the nearest other levels?'
        ]
      },
      {
        sim: 'perturbation', title: 'An avoided crossing in a double well',
        config: { mode: 'crossing', bias: 0.3, barrier: 40, kinds: ['bump', 'tilt', 'ctilt'], kind: 'bump' },
        intro: 'A box of width $a = 1$ with a barrier of width $0.1\\,a$ in the middle and a bias $\\varepsilon$ added to the right half. Purple: exact levels from a finite-difference solution. Teal: the two-by-two model built from the symmetric double well. Coral: ordinary second order in the tunneling coupling, starting from states confined to one side.',
        tasks: [
          'Set the bias to zero and read the splitting $\\Delta$. Predict what happens to $\\Delta$ if you raise the barrier, then check with the barrier slider.',
          'Sweep the bias from $-1.5$ to $1.5$ and watch the densities. Where does each state live at large negative bias, near zero, and at large positive bias?',
          'Find roughly how far from zero bias the coral curves come within $0.01\\,E_1$ of the exact levels, and express that bias in units of $\\Delta$. Explain the answer with the ratio $g/|E_L - E_R|$, where $g = \\Delta/2$.'
        ]
      }
    ],
    examples: [
      {
        title: 'A strained defect in diamond',
        prompt: 'The nitrogen-vacancy defect in diamond has spin 1. Its Hamiltonian $H^0 = DS_z^2/\\hbar^2$, with $D/h = 2.870$ GHz, puts $\\ket{+1}$ and $\\ket{-1}$ at the same energy $D$ above $\\ket{0}$. Two small effects act on this pair: a magnetic field along the defect axis adds $\\gamma BS_z/\\hbar$ with $\\gamma B/h = 8.00$ MHz, and strain in the crystal adds $\\varepsilon(S_x^2 - S_y^2)/\\hbar^2$ with $\\varepsilon/h = 6.00$ MHz. Find the first-order energies of the pair and its good states.',
        steps: [
          '**The degenerate pair.** Only $\\ket{+1}$ and $\\ket{-1}$ share an energy, so $W$ is a $2\\times2$ matrix in the basis $\\ket{+1}$, $\\ket{-1}$.',
          '**The field.** $S_z\\ket{\\pm1} = \\pm\\hbar\\ket{\\pm1}$, so the field puts $+\\gamma B$ and $-\\gamma B$ on the diagonal of $W$, and nothing off it.',
          '**The strain, rewritten.** Squaring $S_\\pm = S_x \\pm iS_y$ gives $S_\\pm^2 = S_x^2 - S_y^2 \\pm i(S_xS_y + S_yS_x)$, so $S_x^2 - S_y^2 = \\tfrac12\\big(S_+^2 + S_-^2\\big)$. Each $S_\\pm^2$ changes $m$ by two, so the strain has no diagonal elements, and inside the pair it connects only $-1$ and $+1$.',
          '**The strain element.** The ladder steps of Lesson 4.10, with spin 1, give $S_+\\ket{-1} = \\sqrt2\\,\\hbar\\ket{0}$ and $S_+\\ket{0} = \\sqrt2\\,\\hbar\\ket{+1}$. So $S_+^2\\ket{-1} = 2\\hbar^2\\ket{+1}$ and $W_{+1,-1} = \\varepsilon\\cdot\\tfrac12\\cdot 2 = \\varepsilon$. It is real, so $W_{-1,+1} = \\varepsilon$ as well.',
          '**Eigenvalues.** With energies divided by $h$ and written in MHz, $W = \\begin{pmatrix} 8.00 & 6.00 \\\\ 6.00 & -8.00\\end{pmatrix}$. Its trace is zero, so the two-state formula gives $E^1_\\pm = \\pm\\sqrt{8.00^2 + 6.00^2} = \\pm 10.0$ MHz. The pair splits by $20.0$ MHz.',
          '**Good states.** For $E^1_+ = 10.0$ MHz, the first row of $(W - E^1_+)\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix} = 0$ reads $(8.00 - 10.0)\\alpha + 6.00\\beta = 0$, so $\\beta = \\alpha/3$ and $\\ket{+} = (3\\ket{+1} + \\ket{-1})/\\sqrt{10}$, which is 90 percent $\\ket{+1}$. The other good state is $\\ket{-} = (\\ket{+1} - 3\\ket{-1})/\\sqrt{10}$.',
          '**What chose them.** With no field the good states would be $(\\ket{+1} \\pm \\ket{-1})/\\sqrt2$, split by $2\\varepsilon$; with no strain they would be $\\ket{+1}$ and $\\ket{-1}$, split by $2\\gamma B$. The good states depend on the ratio $\\gamma B/\\varepsilon$, not on how small the two effects are.',
          '**Is it small?** Both effects are about 10 MHz, nearly 300 times smaller than $D$. In fact neither one connects the pair to $\\ket{0}$, so in this model the $2\\times2$ answer is exact: the two levels sit $2.860$ and $2.880$ GHz above $\\ket{0}$.'
        ],
        takeaway: 'Put every small effect inside the degenerate level into $W$ at once, then diagonalize. When two perturbations compete, their ratio picks the good states, so even a weak field can reshape the states of a strained defect.'
      },
      {
        title: 'Two spins, weakly coupled',
        prompt: 'Two electrons sit in two neighboring quantum dots, one each, in fixed orbital states. Their four spin states have the same energy until a weak exchange coupling $H\' = J\\,\\vb S_1\\cdot\\vb S_2/\\hbar^2$ is included, with $J = 0.200$ meV. Use degenerate perturbation theory to find the new levels and the good states.',
        steps: [
          '**The degenerate space.** The four product states $\\ket{\\uparrow\\uparrow}, \\ket{\\uparrow\\downarrow}, \\ket{\\downarrow\\uparrow}, \\ket{\\downarrow\\downarrow}$ share one energy, so $W$ is a $4\\times4$ matrix.',
          '**Ladder form.** Using $S_x = \\tfrac12(S_+ + S_-)$ and $S_y = \\tfrac{1}{2i}(S_+ - S_-)$ for each spin, $\\vb S_1\\cdot\\vb S_2 = S_{1z}S_{2z} + \\tfrac12\\big(S_{1+}S_{2-} + S_{1-}S_{2+}\\big)$ (Lessons 4.9 and 4.14).',
          '**Diagonal elements.** $S_{1z}S_{2z}$ gives $+\\tfrac{\\hbar^2}{4}$ for $\\ket{\\uparrow\\uparrow}$ and $\\ket{\\downarrow\\downarrow}$, and $-\\tfrac{\\hbar^2}{4}$ for $\\ket{\\uparrow\\downarrow}$ and $\\ket{\\downarrow\\uparrow}$.',
          '**Off-diagonal elements.** $S_{1-}S_{2+}$ turns $\\ket{\\uparrow\\downarrow}$ into $\\hbar^2\\ket{\\downarrow\\uparrow}$, so $W$ connects only that pair, with $W_{\\uparrow\\downarrow,\\downarrow\\uparrow} = \\tfrac12\\cdot J = 0.100$ meV.',
          '**Diagonalize the block.** $\\begin{pmatrix} -J/4 & J/2 \\\\ J/2 & -J/4\\end{pmatrix}$ has eigenvalues $-\\tfrac J4 \\pm \\tfrac J2$, that is $+\\tfrac J4$ for $(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow})/\\sqrt2$ and $-\\tfrac{3J}{4}$ for $(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow})/\\sqrt2$.',
          '**The good states.** Together with $\\ket{\\uparrow\\uparrow}$ and $\\ket{\\downarrow\\downarrow}$ at $+J/4$, these are exactly the triplet (three states at $+J/4 = 0.050$ meV) and the singlet (at $-3J/4 = -0.150$ meV) of Lesson 4.14.',
          '**Splitting.** The triplet lies $J = 0.200$ meV above the singlet, which corresponds to a frequency $J/h = 48.4$ GHz.'
        ],
        takeaway: 'The good states are the states of definite total spin, because $\\vb S_1\\cdot\\vb S_2 = \\tfrac12(S^2 - S_1^2 - S_2^2)$ commutes with $S^2$ and $S_z$. Diagonalizing $W$ found them without that hint.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A splitting', prompt: 'Inside a doubly degenerate level, the perturbation has $W = \\begin{pmatrix} 2.0 & 1.5 \\\\ 1.5 & 0.0\\end{pmatrix}$ meV. By how much are the two first-order levels split, in meV?', answer: 3.606, tol: 0.01, units: 'meV', hints: ['$E^1_\\pm = \\dfrac{W_{aa} + W_{bb}}{2} \\pm \\sqrt{\\Big(\\dfrac{W_{aa} - W_{bb}}{2}\\Big)^2 + |W_{ab}|^2}$.', 'The splitting is twice the square root.'], solution: 'The square root is $\\sqrt{1.0^2 + 1.5^2} = \\sqrt{3.25} = 1.803$ meV, so $E^1_\\pm = 1.0 \\pm 1.803$ meV: $2.803$ and $-0.803$ meV. The splitting is $3.61$ meV. Without the off-diagonal element it would have been $2.0$ meV; the coupling pushes the two levels farther apart.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'What goes wrong', prompt: 'Why does the nondegenerate first-order state fail when two states $\\psi_a^0$ and $\\psi_b^0$ share an energy and $H\'_{ba} \\ne 0$?', choices: ['The amplitude $H\'_{ba}/(E_a^0 - E_b^0)$ has a zero denominator, because the starting state was not one of the good combinations', 'The first-order energy becomes complex', 'The perturbation is too strong', 'Degenerate states are not orthogonal'], answer: 0, why: ['Right. Starting from the right combinations makes $W$ diagonal, so the dangerous term has a zero numerator as well.', 'The first-order energies are eigenvalues of the Hermitian matrix $W$, so they are real.', 'The failure happens however small $H\'$ is.', 'Degenerate eigenstates of a Hermitian operator can always be chosen orthonormal.'], hints: ['Look at the mixing amplitude between the two degenerate states.'], solution: 'The amplitude $H\'_{ba}/(E_a^0 - E_b^0)$ divides by zero. The deeper reason is that the expansion started from an arbitrary combination of the degenerate states. In the good basis, which diagonalizes $W$, the matrix element between the two degenerate states is zero, and the expansion works again.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'A mirror symmetry', prompt: 'A perturbation of the square box is unchanged when $x$ and $y$ are swapped. Which pair of states are good states for the degenerate level $\\psi_{12}$, $\\psi_{21}$?', choices: ['$(\\psi_{12} + \\psi_{21})/\\sqrt2$ and $(\\psi_{12} - \\psi_{21})/\\sqrt2$', '$\\psi_{12}$ and $\\psi_{21}$', '$\\psi_{11}$ and $\\psi_{22}$', 'Any pair: symmetry gives no information'], answer: 0, why: ['Right. The swap turns $\\psi_{12}$ into $\\psi_{21}$, so these combinations have swap eigenvalues $+1$ and $-1$, and $W$ cannot connect them.', 'The swap turns $\\psi_{12}$ into $\\psi_{21}$, so neither is unchanged by it; $W_{12,21}$ is generally not zero.', 'These states have different energies and do not belong to the level.', 'The swap operator commutes with $H^0$ and $H\'$ and has different eigenvalues on the two combinations, which fixes the good states.'], hints: ['What does swapping $x$ and $y$ do to $\\psi_{12}$?'], solution: 'Swapping $x$ and $y$ turns $\\psi_{12}$ into $\\psi_{21}$ and back. The symmetric and antisymmetric combinations are eigenstates of the swap with eigenvalues $+1$ and $-1$. The swap commutes with $H^0$ and with this $H\'$, so $W$ has no element between states with different swap eigenvalues, and these two combinations are the good states.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'A ring with four hills', prompt: 'A particle moves on a ring, with degenerate pairs $e^{\\pm im\\phi}$ for each $m \\ge 1$. A perturbation $V_0\\cos 4\\phi$ is added. Which degenerate pair is split at first order?', choices: ['$m = \\pm 1$', '$m = \\pm 2$', '$m = \\pm 4$', 'Every pair'], answer: 1, why: ['Inside the pair $\\pm1$ the perturbation would have to change $m$ by 2, but $\\cos 4\\phi$ changes it by 4.', 'Right. $\\cos 4\\phi$ connects $m$ to $m \\pm 4$, and only the pair $m = \\pm 2$ is 4 apart.', 'The states $e^{\\pm 4i\\phi}$ are 8 apart in $m$.', 'Only one pair has its two members exactly 4 apart.'], hints: ['Write $\\cos 4\\phi = \\tfrac12(e^{4i\\phi} + e^{-4i\\phi})$ and ask which matrix elements $\\mel{m}{\\cos 4\\phi}{-m}$ are nonzero.'], solution: 'Since $\\cos 4\\phi = \\tfrac12(e^{4i\\phi} + e^{-4i\\phi})$, the matrix element between $e^{im\\phi}$ and $e^{-im\\phi}$ is nonzero only when $2m = 4$, so $m = 2$. Then $W = \\tfrac{V_0}{2}\\begin{pmatrix} 0 & 1 \\\\ 1 & 0\\end{pmatrix}$, with good states $\\cos 2\\phi$ and $\\sin 2\\phi$ and a splitting of $V_0$. The diagonal elements vanish because $\\cos 4\\phi$ averages to zero around the ring.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Tuning the good states', prompt: 'In the defect of Worked example 1, the strain stays at $\\varepsilon/h = 6.00$ MHz while the field is lowered. For what value of $\\gamma B/h$ is the upper good state exactly 80 percent $\\ket{+1}$? Give it in MHz.', answer: 4.5, units: 'MHz', hints: ['With $b = \\gamma B$, $W = \\begin{pmatrix} b & \\varepsilon \\\\ \\varepsilon & -b\\end{pmatrix}$ and $E^1_+ = \\sqrt{b^2 + \\varepsilon^2}$. The first row of $(W - E^1_+)\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix} = 0$ gives $\\beta/\\alpha = (E^1_+ - b)/\\varepsilon$.', 'Weights of 80 and 20 percent mean $\\alpha^2 = 0.8$ and $\\beta^2 = 0.2$, so $\\beta/\\alpha = \\tfrac12$.'], solution: 'Write $b = \\gamma B$. The upper eigenvalue of $W$ is $E^1_+ = \\sqrt{b^2 + \\varepsilon^2}$, and the first row of $(W - E^1_+)\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix} = 0$ gives $\\beta/\\alpha = (E^1_+ - b)/\\varepsilon$. Weights of 0.8 and 0.2 need $\\beta/\\alpha = \\tfrac12$, so $\\sqrt{b^2 + \\varepsilon^2} = b + \\tfrac12\\varepsilon$. Squaring, $b^2 + \\varepsilon^2 = b^2 + b\\varepsilon + \\tfrac14\\varepsilon^2$, so $b = \\tfrac34\\varepsilon$ and $\\gamma B/h = 4.50$ MHz. Check: $\\sqrt{4.50^2 + 6.00^2} = 7.50$ MHz, and $(7.50 - 4.50)/6.00 = \\tfrac12$. The worked example had $b = \\tfrac43\\varepsilon$ and 90 percent; with no field the good states are 50–50 mixtures. The field and the strain compete, and their ratio sets the good states.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'An avoided crossing', prompt: 'Two levels coupled by $|g| = 0.150$ meV are tuned through each other by a gate voltage. When the uncoupled energies differ by $0.400$ meV, how far apart are the two actual levels, in meV?', answer: 0.5, tol: 0.01, units: 'meV', hints: ['The separation is $2\\sqrt{\\big(\\tfrac{E_a - E_b}{2}\\big)^2 + |g|^2}$.'], solution: 'The separation is $2\\sqrt{0.200^2 + 0.150^2}$ meV $= 2\\sqrt{0.0625}$ meV $= 0.500$ meV. At the crossing itself it would be $2|g| = 0.300$ meV; far from it, the separation approaches the uncoupled difference plus $2|g|^2/|E_a - E_b|$.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Degenerate levels', prompt: 'Which statements about first-order degenerate perturbation theory are true? Select all that apply.', choices: ['The first-order energies are the eigenvalues of $H\'$ restricted to the degenerate level.', 'The good states depend on how strong the perturbation is, as long as it is small.', 'If $W$ is diagonal in the original basis, the original states are already good.', 'The first-order shifts of a degenerate level add up to the trace of $W$.', 'A perturbation that is a constant times the identity splits the level.'], answer: [0, 2, 3], hints: ['Think of $W$ as a Hermitian matrix and $E^1$ as its eigenvalues.'], solution: 'True: that is the method. False: multiplying $W$ by a number does not change its eigenvectors, so the good states are the same for every small strength (the picture of fixed arrows in the lecture). True: a diagonal matrix has the basis vectors as eigenvectors. True: the sum of the eigenvalues of a matrix equals its trace. False: a constant times the identity shifts every state equally and splits nothing.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Good states from a commuting operator', prompt: 'Let $\\ket{a}$ and $\\ket{b}$ be degenerate eigenstates of $H^0$ that are also eigenstates of a Hermitian operator $A$, with different eigenvalues $\\alpha \\ne \\beta$. Show that if $[A, H\'] = 0$, then $W_{ab} = \\mel{a}{H\'}{b} = 0$, so $\\ket{a}$ and $\\ket{b}$ are good states.', hints: ['Sandwich the commutator between $\\bra{a}$ and $\\ket{b}$: $\\mel{a}{AH\' - H\'A}{b} = 0$.', 'Let $A$ act to the left on $\\bra{a}$ (it is Hermitian, with real eigenvalue $\\alpha$) and to the right on $\\ket{b}$.'], solution: 'Since $[A, H\'] = 0$, $0 = \\mel{a}{AH\' - H\'A}{b}$. Acting with the Hermitian $A$ to the left gives $\\bra{a}A = \\alpha\\bra{a}$, and acting to the right gives $A\\ket{b} = \\beta\\ket{b}$. So $0 = \\alpha\\mel{a}{H\'}{b} - \\beta\\mel{a}{H\'}{b} = (\\alpha - \\beta)W_{ab}$. Because $\\alpha \\ne \\beta$, $W_{ab} = 0$, and $W$ is diagonal in this basis: $\\ket{a}$ and $\\ket{b}$ are good states. This is the same argument that showed compatible observables share eigenstates (Lesson 3.12). In the box, $A$ is the swap of $x$ and $y$; in hydrogen, it will be $J^2$ and $J_z$.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'How far is far enough', prompt: 'Two levels whose uncoupled energies differ by $d > 0$ are coupled by $g$. Ordinary (nondegenerate) second order moves each of them by $|g|^2/d$. Using the exact two-level energies, find how large $d/|g|$ must be for this second-order shift to exceed the exact shift by only 1 percent.', answer: 9.95, tol: 0.01, hints: ['From $E_\\pm = \\tfrac12(E_a + E_b) \\pm \\sqrt{d^2/4 + |g|^2}$, each level moves by $\\sqrt{d^2/4 + |g|^2} - d/2$.', 'Multiply that shift by $\\big(\\sqrt{d^2/4 + |g|^2} + d/2\\big)$ above and below: it equals $|g|^2\\big/\\big(\\sqrt{d^2/4 + |g|^2} + d/2\\big)$.', 'The ratio of the second-order shift to the exact one is then $\\tfrac12 + \\sqrt{\\tfrac14 + |g|^2/d^2}$. Set it equal to $1.01$.'], solution: 'Each exact level moves away from its uncoupled value by $\\sqrt{d^2/4 + |g|^2} - \\dfrac d2 = \\dfrac{|g|^2}{\\sqrt{d^2/4 + |g|^2} + d/2}$, after multiplying above and below by $\\sqrt{d^2/4 + |g|^2} + d/2$. Dividing the second-order shift $|g|^2/d$ by this gives the ratio $R = \\dfrac{\\sqrt{d^2/4 + |g|^2} + d/2}{d} = \\dfrac12 + \\sqrt{\\dfrac14 + \\dfrac{|g|^2}{d^2}}$, which is always above 1: second order overshoots. Setting $R = 1.01$ gives $\\sqrt{\\tfrac14 + |g|^2/d^2} = 0.51$, so $|g|^2/d^2 = 0.2601 - 0.25 = 0.0101$ and $d/|g| = 1/\\sqrt{0.0101} = 9.95$. Ordinary second order is good to 1 percent only when the uncoupled levels are about ten couplings apart. Closer than that, treat the two levels together, as the teal curves in the lecture do; at the crossing itself $R$ grows without limit.' }
    ],
    keyIdeas: [
      'When states share an energy, any combination of them is an eigenstate of $H^0$, so the expansion has no unique starting point and the nondegenerate formulas divide by zero.',
      'First-order degenerate perturbation theory diagonalizes $W_{ij} = \\mel{\\psi_i^0}{H\'}{\\psi_j^0}$ inside the level: the eigenvalues are the first-order energies, and the eigenvectors are the good states.',
      'The good states do not depend on the strength of a small perturbation. Symmetries, or operators that commute with $H^0$ and $H\'$, often identify them directly.',
      'Nearly degenerate levels should be treated together. Two levels coupled by $g$ form an avoided crossing with minimum gap $2|g|$, and ordinary second order is recovered far from the crossing.'
    ],
    equations: [
      { label: 'The degenerate eigenvalue problem', tex: 'W\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix} = E^1\\begin{pmatrix}\\alpha \\\\ \\beta\\end{pmatrix}, \\qquad W_{ij} = \\mel{\\psi_i^0}{H\'}{\\psi_j^0}' },
      { label: 'First-order energies (two states)', tex: 'E^1_\\pm = \\frac{W_{aa} + W_{bb}}{2} \\pm \\sqrt{\\Big(\\frac{W_{aa} - W_{bb}}{2}\\Big)^2 + \\abs{W_{ab}}^2}' },
      { label: 'Avoided crossing', tex: 'E_\\pm = \\frac{E_a + E_b}{2} \\pm \\sqrt{\\Big(\\frac{E_a - E_b}{2}\\Big)^2 + \\abs{g}^2}' }
    ],
    terms: [
      { term: 'Degenerate level', def: 'A set of two or more independent states with the same energy.' },
      { term: 'Degenerate perturbation theory', def: 'The treatment of a degenerate level: diagonalize the perturbation inside the level before expanding.' },
      { term: 'Good states', def: 'The combinations of degenerate states that diagonalize the perturbation inside the level; the exact states approach them as $\\lambda \\to 0$.' },
      { term: 'Avoided crossing', def: 'Two levels whose energies would cross as a parameter varies, but which repel because of a coupling, leaving a minimum gap of $2|g|$.' },
      { term: 'Exchange coupling', def: 'An interaction $J\\,\\vb S_1\\cdot\\vb S_2/\\hbar^2$ between two spins, whose good states are the triplet and the singlet.' }
    ],
    further: [
      'Avoided crossings are everywhere: in the energy curves of molecules, in the bands of crystals, and in the adiabatic theorem of Lesson 6.13.',
      'The next lesson applies degenerate perturbation theory to hydrogen, where every Bohr level with $n \\ge 2$ is degenerate.'
    ]
  });

  // ---------- 6.5 helpers: small 3D vector drawing (orthographic view, z up) ----------
  const mnus = v => String(v).replace(/-/g, '−');
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  function perp3(n) { const a = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; let e1 = cross3(n, a); e1 = mul3(e1, 1 / Math.hypot(e1[0], e1[1], e1[2])); return [e1, cross3(n, e1)]; }
  // yaw turns about z, pitch tilts the view down from above; returns v -> [px, py]
  function view3(cx, cy, sc, yaw, pitch) {
    const cw = Math.cos(yaw), sw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return v => { const x = v[0] * cw - v[1] * sw, d = v[0] * sw + v[1] * cw; return [cx + sc * x, cy - sc * (v[2] * cp + d * sp)]; };
  }
  function ring3(V, c0, n, r) {
    const [e1, e2] = perp3(n), pts = [];
    for (let i = 0; i <= 90; i++) { const t = 2 * PI * i / 90; pts.push(V(add3(c0, add3(mul3(e1, r * Math.cos(t)), mul3(e2, r * Math.sin(t)))))); }
    return pts;
  }
  function arrow3(g, V, a, b, col, w, al) { const p = V(a), q = V(b); g.arrow(p[0], p[1], q[0], q[1], { color: col, width: w || 3.2, head: 15, alpha: al === undefined ? 1 : al }); return q; }

  // =====================================================================================
  // 6.5  Fine structure of hydrogen
  // =====================================================================================
  QM.lesson({
    id: 'q6l5',
    title: 'Fine structure of hydrogen',
    hook: 'Relativity and spin–orbit coupling split each Bohr level of hydrogen by about α² of its energy, into levels labeled by j.',
    objectives: [
      'Explain why hydrogen’s fine structure is of order $\\alpha^2$ times the Bohr energy, using the electron’s speed $v/c \\approx \\alpha/n$.',
      'Derive the relativistic correction $-p^4/8m^3c^2$ from the relativistic kinetic energy, and find its first-order shift.',
      'Describe spin–orbit coupling, rewrite $\\vb L\\cdot\\vb S$ with $\\vb J = \\vb L + \\vb S$, and identify $j$ and $m_j$ as the good quantum numbers.',
      'Use the fine-structure formula $E_{nj}$ to find level shifts, count levels, and convert splittings to frequencies; compare with Dirac’s exact energies.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.5', title: 'Fine structure of hydrogen', size: 110, sub: 'Relativity and the electron’s spin split each Bohr level by about $\\alpha^2$ of its energy' },
        say: [
          'In Unit Four we solved hydrogen exactly, and found the Bohr energies, which depend only on n.',
          'Look closely at its spectrum, though, and each Bohr level turns out to be a small cluster of levels.',
          'This lesson explains that fine structure with the perturbation theory of this unit, degenerate levels included.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Zooming in on one Bohr level', 'The yardstick: the fine-structure constant $\\alpha$', 'Correction one: the relativistic kinetic energy', 'Correction two: spin–orbit coupling, and $\\vb J = \\vb L + \\vb S$', 'The fine-structure formula, checked against Dirac'] },
        say: [
          'Here is the plan.',
          'We zoom in on one Bohr level, and see the splitting we must explain.',
          'One number, the fine-structure constant, sets its expected size.',
          'The first correction is the relativistic increase of the kinetic energy.',
          'The second is spin-orbit coupling, which needs the addition of angular momenta from Lesson 4.14.',
          'Together they give the fine-structure formula, which we compare with the exact answer of the Dirac equation.'
        ],
        hold: 1
      },
      {
        section: 'The splitting to explain',
        show: {
          type: 'canvas', title: 'Zooming in on one Bohr level',
          draw(g, s) {
            const c = g.c, H = u6().hyd;
            const F = g.frame(250, 175, 250, 430, [0, 1], [-14.6, 0.4]);
            g.text('Bohr levels', F.X(0.5), F.y - 16, { font: 'heading', size: 21, color: c.fg2, align: 'center' });
            for (let n = 1; n <= 7; n++) {
              const E = H.En(n), hi = n === 2;
              g.hline(F, E, { color: hi ? c.purple : c.fg2, width: hi ? 2.6 : 1.6, x0: 0.06, x1: 0.94, alpha: n > 3 ? 0.5 : 1 });
              if (n <= 3) {
                g.text('n = ' + n, F.X(0.06) - 14, F.Y(E), { font: 'mono', size: 16, color: hi ? c.purple : c.fg3, align: 'right' });
                g.text(mnus(E.toFixed(2)) + ' eV', F.X(0.06) - 14, F.Y(E) + 21, { font: 'mono', size: 14, color: c.fg3, align: 'right' });
              }
            }
            const Z = g.frame(640, 180, 380, 420, [0, 1], [-68, 10]);
            const a1 = g.alpha(s, 1, 0.7);
            const by = F.Y(H.En(2));
            g.rect(F.X(0.03), by - 9, F.X(0.97) - F.X(0.03), 18, { color: c.gold, width: 1.5, alpha: a1 });
            g.line(F.X(0.97), by - 9, Z.x, Z.y, { color: c.fg3, width: 1, alpha: 0.6 * a1 });
            g.line(F.X(0.97), by + 9, Z.x, Z.y + Z.h, { color: c.fg3, width: 1, alpha: 0.6 * a1 });
            g.rect(Z.x, Z.y, Z.w, Z.h, { color: c.axis, width: 1.2, alpha: a1 });
            const mag = (Z.h / 78e-6) / (F.h / 15);
            g.md('mag', 'magnified $' + (mag / 1e5).toFixed(1) + '\\times 10^5$ times', Z.x + Z.w, Z.y - 22, { size: 20, color: c.gold, alpha: a1, anchor: 'e' });
            [-60, -40, -20, 0].forEach(v => { g.line(Z.x, Z.Y(v), Z.x + 10, Z.Y(v), { color: c.axis, width: 1, alpha: a1 }); g.text(mnus(v), Z.x + 16, Z.Y(v), { font: 'mono', size: 14, color: c.fg3, alpha: a1 }); });
            g.text('μeV from E₂', Z.x + Z.w - 8, Z.y + Z.h - 16, { font: 'mono', size: 14, color: c.fg3, align: 'right', alpha: a1 });
            const u = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1] - 0.9) / 1.8) : 0;
            const top = H.Efs(2, 1.5) * 1e6, bot = H.Efs(2, 0.5) * 1e6;
            if (u > 0) {
              g.hline(Z, 0, { color: c.fg3, width: 1.2, x0: 0.18, x1: 0.82 });
              g.hline(Z, bot * u, { color: c.teal, width: 3, x0: 0.18, x1: 0.82 });
            }
            g.hline(Z, top * u, { color: c.purple, width: 3, x0: 0.18, x1: 0.82, alpha: a1 });
            g.tex('lb0', 'E_2', Z.X(0.82) + 12, Z.Y(0) - (u > 0 ? 12 : 0), { size: 22, color: u > 0 ? c.fg3 : c.purple, anchor: 'w', alpha: a1 });
            g.tex('lbt', '2P_{3/2}', Z.X(0.82) + 12, Z.Y(top * u) + 10, { size: 23, color: c.purple, anchor: 'w', alpha: u });
            g.tex('lbb', '2S_{1/2},\\ 2P_{1/2}', Z.X(0.82) + 12, Z.Y(bot * u), { size: 23, color: c.teal, anchor: 'w', alpha: u });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const x = Z.X(0.5);
              g.arrow(x, Z.Y(top) + 4, x, Z.Y(bot) - 4, { color: c.gold, width: 2, head: 10, alpha: a2 });
              g.arrow(x, Z.Y(bot) - 4, x, Z.Y(top) + 4, { color: c.gold, width: 2, head: 10, alpha: a2 });
              g.md('gap', '$' + (top - bot).toFixed(1) + '\\ \\mu\\text{eV}$, or 10.9 GHz', x + 14, Z.Y((top + bot) / 2), { size: 22, color: c.gold, anchor: 'w', alpha: a2 });
            }
          }
        },
        say: [
          'Here is hydrogen’s ladder of Bohr levels, from Lesson 4.7. The level n equals two holds eight states, counting spin, all at one energy.',
          'Magnify that level about two hundred thousand times. It is really two levels, forty-five micro electron volts apart.',
          'As a frequency, the gap is ten point nine gigahertz.'
        ]
      },
      {
        show: {
          type: 'cards', title: 'The yardstick: the fine-structure constant', cols: 2,
          cards: [
            { k: '01 · A pure number', head: 'Charge, $\\hbar$, and $c$ combined', tex: '\\alpha = \\frac{e^2}{4\\pi\\varepsilon_0\\hbar c} \\approx \\frac{1}{137.036}', texSize: 30, at: 1 },
            { k: '02 · Bohr energies', head: 'Set by $\\alpha^2mc^2$', tex: 'E_n = -\\frac{\\alpha^2mc^2}{2n^2}', texSize: 30, at: 2 },
            { k: '03 · Electron speed', head: 'From $\\tfrac12mv^2 = |E_n|$', tex: '\\frac{v}{c} \\approx \\frac{\\alpha}{n}', texSize: 30, body: 'The average kinetic energy is $E_n - \\langle V\\rangle = |E_n|$, because $\\langle V\\rangle = 2E_n$, as this lesson shows shortly.', at: 3 },
            { k: '04 · Expected size', head: 'A few parts in $10^5$', tex: '\\Delta E \\sim \\Big(\\frac{v}{c}\\Big)^2|E_n| \\sim \\alpha^2|E_n|', texSize: 30, at: 4 }
          ]
        },
        say: [
          'What sets the size of this splitting?',
          'The yardstick is the fine-structure constant, alpha, built from the electron’s charge, h-bar, and the speed of light. It is a pure number, close to one over one hundred thirty-seven.',
          'With alpha, the Bohr energies take a compact form: minus alpha squared m c squared, over two n squared.',
          'In hydrogen the average kinetic energy equals the size of E n. Setting one half m v squared equal to it gives the speed: alpha over n, times c. Slow, but not negligible.',
          'Relativistic corrections are of order v over c, squared, so we expect shifts of about alpha squared times the Bohr energy: a few parts in a hundred thousand.'
        ]
      },
      {
        section: 'Correction one: relativity',
        show: {
          type: 'eq', title: 'The kinetic energy of a fast electron', size: 'sm',
          lines: [
            { tex: 'T = \\sqrt{p^2c^2 + m^2c^4} - mc^2 = mc^2\\Big[\\sqrt{1 + u} - 1\\Big], \\qquad u = \\frac{p^2}{m^2c^2}', note: 'relativistic kinetic energy', at: 1 },
            { tex: '\\sqrt{1 + u} = 1 + \\tfrac12u - \\tfrac18u^2 + \\cdots', note: 'Taylor series', at: 2 },
            { tex: 'T = \\frac{p^2}{2m} - \\frac{p^4}{8m^3c^2} + \\cdots', note: 'multiply back by $mc^2$', at: 3 },
            { tex: '\\teal{H\'_r = -\\frac{p^4}{8m^3c^2}}', note: 'about $(v/c)^2$ times the kinetic energy', at: 4, box: true }
          ]
        },
        say: [
          'The first correction comes from relativity.',
          'The kinetic energy of a moving electron is the square root of p squared c squared plus m squared c to the fourth, minus its rest energy. Factor out m c squared, and call the small ratio inside u.',
          'Expand the square root with its Taylor series in u: one, plus one half u, minus one eighth u squared.',
          'Multiply back by m c squared. The first term is the familiar p squared over two m. The next one is negative, with p to the fourth.',
          'That term is the perturbation, H prime r. Compared with the kinetic energy, it is smaller by about v over c, squared.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Averaging $p^4$ with the Hamiltonian itself', size: 'sm',
          lines: [
            { tex: 'H^0 = \\frac{p^2}{2m} + V \\quad\\Rightarrow\\quad p^2 = 2m\\big(H^0 - V\\big)', at: 0 },
            { tex: '\\langle p^4\\rangle = 4m^2\\big\\langle (H^0 - V)(H^0 - V)\\big\\rangle = 4m^2\\big\\langle (E_n - V)^2\\big\\rangle', note: '$H^0$ gives $E_n$, acting left or right', at: 1 },
            { tex: '\\teal{E_r^1 = -\\frac{1}{2mc^2}\\Big[E_n^2 - 2E_n\\langle V\\rangle + \\langle V^2\\rangle\\Big]}', note: 'expand the square; here $E_n^2$ is the Bohr energy squared', at: 2 },
            { tex: '[H\'_r, L^2] = [H\'_r, L_z] = 0 \\quad\\Rightarrow\\quad \\ket{nlm} \\text{ are good states}', note: 'Lesson 6.4', at: 3 }
          ]
        },
        say: [
          'To average p to the fourth, use the unperturbed Hamiltonian itself. Since H zero is p squared over two m plus V, p squared is two m times H zero minus V.',
          'So p to the fourth is four m squared times H zero minus V, twice. In a Bohr state, the first H zero acts to the left and the second to the right, and each one gives E n.',
          'Expanding the square, the relativistic shift needs just two averages: of the potential, and of its square.',
          'One check from the last lesson. This correction has no preferred direction, so it commutes with L squared and L z. The usual hydrogen states, with definite l and m, are already good states.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Two radial averages finish the job', size: 'sm',
          lines: [
            { tex: 'V = -\\frac{e^2}{4\\pi\\varepsilon_0\\,r}: \\qquad \\Big\\langle\\frac1r\\Big\\rangle = \\frac{1}{n^2a}, \\qquad \\Big\\langle\\frac{1}{r^2}\\Big\\rangle = \\frac{1}{(l + \\frac12)\\,n^3a^2}', note: 'radial integrals (Lesson 4.8)', at: 0 },
            { tex: '\\langle V\\rangle = 2E_n, \\qquad \\langle V^2\\rangle = \\frac{4n}{l + \\frac12}\\,E_n^2', note: 'using $\\frac{e^2}{4\\pi\\varepsilon_0 a} = 2n^2\\abs{E_n}$', at: 1 },
            { tex: '\\teal{E_r^1 = -\\frac{E_n^2}{2mc^2}\\Big[\\frac{4n}{l + \\frac12} - 3\\Big]}', note: 'the bracket was $1 - 4 + \\frac{4n}{l + 1/2}$', at: 2, box: true }
          ]
        },
        say: [
          'The potential goes as one over r, so we need the averages of one over r and of one over r squared. Both come from integrals over the radial functions of Lesson 4.8, which we take as given.',
          'Written with the Bohr energy, the average potential is two E n, and the average of its square is four n over l plus one half, times E n squared.',
          'Substitute them. The bracket becomes E n squared, times four n over l plus one half, minus three. The shift is negative, and largest for small l, where the electron comes closest to the nucleus.'
        ],
        ask: { q: 'Using the boxed result, which $n = 2$ states are lowered most by the relativistic correction alone?', choices: ['The $2S$ states ($l = 0$)', 'The $2P$ states ($l = 1$)', 'Both equally: the shift depends only on $n$', 'Neither: the correction raises the energy'], answer: 0, explain: 'For $n = 2$ the bracket is $\\frac{8}{1/2} - 3 = 13$ for $l = 0$ and $\\frac{8}{3/2} - 3 = 2.33$ for $l = 1$, so the $2S$ states drop more than five times as far. The relativistic piece alone depends on $l$; only the sum with spin–orbit coupling depends on $j$ alone.' }
      },
      {
        section: 'Correction two: spin–orbit coupling',
        show: {
          type: 'canvas', title: 'Spin–orbit coupling: a magnet in the electron’s frame',
          draw(g, s) {
            const c = g.c, ph = s.T * 1.25, cy = 400, R = 165, r = 50;
            const panels = [{ cx: 330, head: 'Lab frame: the electron orbits', mid: 'p', run: 'e' }, { cx: 950, head: 'Electron’s frame: the proton orbits', mid: 'e', run: 'p' }];
            const dotOf = k => (k === 'p' ? { color: c.coral, r: 13, t: 'p⁺' } : { color: c.sky, r: 9, t: 'e⁻' });
            panels.forEach((P_, i) => {
              const a = g.alpha(s, 0, 0.6);
              g.text(P_.head, P_.cx, 185, { font: 'heading', size: 22, color: c.fg2, align: 'center', alpha: a });
              const pts = []; for (let k = 0; k <= 90; k++) { const t = 2 * PI * k / 90; pts.push([P_.cx + R * Math.cos(t), cy - r * Math.sin(t)]); }
              g.poly(pts, { color: c.axis, width: 1.4, alpha: a });
              const sg = i === 0 ? 1 : -1, mx = P_.cx + sg * R * Math.cos(ph), my = cy - sg * r * Math.sin(ph);
              const behind = sg * Math.sin(ph) > 0, m = dotOf(P_.run), ce = dotOf(P_.mid);
              const drawRun = () => { g.dot(mx, my, { r: m.r, color: m.color, alpha: a }); g.text(m.t, mx, my + m.r + 15, { font: 'mono', size: 16, color: m.color, align: 'center', alpha: a }); };
              if (behind) drawRun();
              const av = g.alpha(s, 1);
              if (av > 0) {
                g.arrow(P_.cx, cy - 4, P_.cx, cy - 150, { color: i === 0 ? c.purple : c.gold, width: 3.2, head: 15, alpha: av });
                g.tex('ar' + i, i === 0 ? '\\vb L' : '\\vb B', P_.cx + 14, cy - 150, { size: 28, color: i === 0 ? c.purple : c.gold, anchor: 'w', alpha: av });
              }
              g.dot(P_.cx, cy, { r: ce.r, color: ce.color, alpha: a });
              g.text(ce.t, P_.cx - ce.r - 8, cy + ce.r + 12, { font: 'mono', size: 16, color: ce.color, align: 'right', alpha: a });
              if (!behind) drawRun();
              if (i === 1) {
                const as = g.alpha(s, 2);
                if (as > 0) {
                  const ps = s.T * 2.4, th = 0.55, L_ = 105;
                  const tx = P_.cx + L_ * Math.sin(th) * Math.cos(ps), ty = cy - L_ * (Math.cos(th) * 0.95 + Math.sin(th) * Math.sin(ps) * 0.3);
                  g.arrow(P_.cx + 4, cy - 4, tx, ty, { color: c.teal, width: 3, head: 13, alpha: as });
                  g.tex('sv', '\\vb S', tx + 10, ty - 6, { size: 26, color: c.teal, anchor: 'w', alpha: as });
                }
              }
            });
            g.tex('hso', 'H\'_{so} = \\frac{e^2}{8\\pi\\varepsilon_0}\\,\\frac{1}{m^2c^2r^3}\\,\\vb S\\cdot\\vb L', 640, 590, { size: 32, alpha: g.alpha(s, 2) });
            g.md('thom', 'includes the factor $\\tfrac12$ from Thomas precession', 640, 642, { size: 20, color: c.fg3, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'The second correction involves the electron’s spin. Ride along with the electron, and the proton circles around you.',
          'A circling charge is a current loop, so in the electron’s frame there is a magnetic field, pointing along the orbital angular momentum, L.',
          'The spin’s magnetic moment has an energy in that field, proportional to S dot L over r cubed.',
          'A relativistic effect called Thomas precession, which comes from the electron’s frame turning as it orbits, halves that energy. We take this factor from the full theory.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Only the total angular momentum is fixed',
          draw(g, s) {
            const c = g.c, cx = 360, V = view3(cx, 585, 150, -0.35, 0.36);
            const Jm = Math.sqrt(15) / 2, Lz = 2.5 / Jm, Lp = Math.sqrt(2 - Lz * Lz), ph = s.T * 1.1;
            const L = [Lp * Math.cos(ph), Lp * Math.sin(ph), Lz], J = [0, 0, Jm];
            const a0 = g.alpha(s, 0, 0.6);
            const ax0 = V([0, 0, -0.12]), ax1 = V([0, 0, 2.3]);
            g.line(ax0[0], ax0[1], ax1[0], ax1[1], { color: c.axis, width: 1, alpha: a0 });
            g.poly(ring3(V, [0, 0, Lz], [0, 0, 1], Lp), { color: c.fg3, width: 1.2, close: true, alpha: a0 });
            const jt = arrow3(g, V, [0, 0, 0], J, c.gold, 3.4, a0), lt = arrow3(g, V, [0, 0, 0], L, c.purple, 3.4, a0);
            arrow3(g, V, L, J, c.teal, 3.2, a0);
            const side = lt[0] >= cx ? 1 : -1, anc = side > 0 ? 'w' : 'e';
            g.tex('J', '\\vb J', jt[0] - 16 * side, jt[1] - 4, { size: 28, color: c.gold, anchor: side > 0 ? 'e' : 'w', alpha: a0 });
            g.tex('L', '\\vb L', lt[0] + 14 * side, lt[1] + 8, { size: 28, color: c.purple, anchor: anc, alpha: a0 });
            const sm = V(add3(mul3(L, 0.5), mul3(J, 0.5)));
            g.tex('S', '\\vb S', sm[0] + 14 * side, sm[1] - 8, { size: 28, color: c.teal, anchor: anc, alpha: a0 });
            g.md('cap0', '$l = 1$, $j = \\tfrac32$: $\\vb L$ and $\\vb S$ turn about $\\vb J$', cx, 640, { size: 21, color: c.fg2, alpha: a0 });
            g.tex('f1', '\\vb J = \\vb L + \\vb S', 870, 205, { size: 32, alpha: g.alpha(s, 1) });
            g.tex('f2', 'J^2 = L^2 + S^2 + 2\\,\\vb L\\cdot\\vb S', 870, 285, { size: 30, alpha: g.alpha(s, 2) });
            g.tex('f3', '\\vb L\\cdot\\vb S = \\tfrac12\\big(J^2 - L^2 - S^2\\big)', 870, 370, { size: 30, alpha: g.alpha(s, 3) });
            g.tex('f4', '\\langle\\vb L\\cdot\\vb S\\rangle = \\tfrac{\\hbar^2}{2}\\big[\\,j(j+1) - l(l+1) - \\tfrac34\\,\\big]', 870, 465, { size: 28, color: c.teal, alpha: g.alpha(s, 4) });
            g.tex('f5', 'j = l \\pm \\tfrac12', 870, 550, { size: 30, color: c.purple, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Now the lesson on degenerate levels matters. Spin-orbit coupling does not commute with L z or S z, so m l and m s are not good labels. In the picture, L and S keep turning.',
          'What stays fixed is their sum, the total angular momentum J, as in Lesson 4.14.',
          'Square it. L and S act on different variables, so they commute, and the two cross terms combine into two L dot S.',
          'Solve for L dot S. It is built from J squared, L squared, and S squared, so it commutes with J squared and J z, and states of definite j and m j are good states.',
          'In such a state, L dot S is just a number: h-bar squared over two, times j j plus one, minus l l plus one, minus three quarters. For each l above zero, j is l plus or minus one half.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The spin–orbit shift', size: 'sm',
          lines: [
            { tex: 'H\'_{so} = \\frac{e^2}{8\\pi\\varepsilon_0}\\,\\frac{1}{m^2c^2r^3}\\,\\vb S\\cdot\\vb L', note: 'with the Thomas factor $\\tfrac12$', at: 1 },
            { tex: '\\Big\\langle\\frac{1}{r^3}\\Big\\rangle = \\frac{1}{l\\,(l + \\frac12)(l + 1)\\,n^3a^3}', note: '$l \\ge 1$ (a radial integral)', at: 2 },
            { tex: '\\teal{E_{so}^1 = \\frac{E_n^2}{mc^2}\\,\\frac{n\\big[j(j+1) - l(l+1) - \\frac34\\big]}{l\\,(l + \\frac12)(l + 1)}}', note: 'constants collected into $E_n^2/mc^2$', at: 3, box: true }
          ]
        },
        say: [
          'Now average the spin-orbit term in a good state.',
          'The operator is this constant, times one over r cubed, times S dot L.',
          'One over r cubed has this average when l is at least one. It comes from the same kind of radial integral.',
          'Multiply the averages, and collect the constants into E n squared over m c squared. The spin-orbit shift depends on j and on l.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Add the two corrections: $l$ drops out', size: 'sm',
          lines: [
            { tex: 'j = l + \\tfrac12:\\quad j(j+1) - l(l+1) - \\tfrac34 = l', note: 'expand: $l^2 + 2l + \\tfrac34 - l^2 - l - \\tfrac34$', at: 1 },
            { tex: 'E_{so}^1 + E_r^1 = \\frac{E_n^2}{2mc^2}\\Big[\\frac{2n}{(l + \\frac12)(l + 1)} - \\frac{4n}{l + \\frac12} + 3\\Big]', note: 'common factor', at: 2 },
            { tex: '\\frac{2n - 4n(l + 1)}{(l + \\frac12)(l + 1)} = \\frac{-4n\\,(l + \\frac12)}{(l + \\frac12)(l + 1)} = -\\frac{4n}{l + 1}', note: 'combine the two fractions', at: 3 },
            { tex: '\\teal{E_{fs}^1 = \\frac{E_n^2}{2mc^2}\\Big[3 - \\frac{4n}{j + \\frac12}\\Big]}', note: '$l + 1 = j + \\tfrac12$', at: 4, box: true }
          ]
        },
        say: [
          'Now add the two corrections, taking j equal to l plus one half first.',
          'The bracket in the spin-orbit shift simplifies: j times j plus one, minus l times l plus one, minus three quarters, is just l, which cancels the l in the denominator.',
          'Write both shifts with the common factor E n squared over two m c squared.',
          'Combine the two fractions that contain n. The numerator is minus four n times l plus one half, which cancels the same factor below, leaving minus four n over l plus one.',
          'And l plus one is j plus one half. So the total depends only on n and j: the orbital number l has dropped out. The case j equal to l minus one half gives the same result, as Problem 8 shows.'
        ],
        hold: 1.2
      },
      {
        section: 'The fine-structure formula',
        show: {
          type: 'eq', title: 'The fine-structure formula',
          lines: [
            { tex: 'E_n + E^1_{fs} = E_n\\Big[1 - \\frac{\\alpha^2}{4n^2}\\Big(3 - \\frac{4n}{j + \\frac12}\\Big)\\Big]', note: 'since $E_n/2mc^2 = -\\alpha^2/4n^2$', at: 0, size: 28 },
            { tex: 'E_{nj} = -\\frac{13.6\\ \\text{eV}}{n^2}\\Big[1 + \\frac{\\alpha^2}{n^2}\\Big(\\frac{n}{j + \\frac12} - \\frac34\\Big)\\Big]', note: 'Bohr energy plus fine structure', at: 1, box: true },
            { tex: '\\text{for } l = 0\\text{, the Darwin term gives the same formula}', note: 'a third relativistic effect, acting only at the nucleus; stated', at: 2, size: 26 },
            { tex: 'E^{\\text{Dirac}}_{nj} = mc^2\\Bigg[1 + \\bigg(\\frac{\\alpha}{n - (j + \\frac12) + \\sqrt{(j + \\frac12)^2 - \\alpha^2}}\\bigg)^2\\Bigg]^{-1/2}', note: 'expanded in $\\alpha$: $mc^2 + E_{nj} + \\cdots$', at: 4, size: 28 }
          ]
        },
        say: [
          'Write E n squared over m c squared with alpha, and the result is the fine-structure formula.',
          'The Bohr energy is multiplied by one plus alpha squared over n squared, times n over j plus one half, minus three quarters.',
          'For l equal to zero there is no spin-orbit term. Instead, a third relativistic correction, the Darwin term, acts only at the nucleus, which only l equal zero states reach.',
          'With it, the same formula holds. We state this without derivation.',
          'Dirac’s relativistic equation for the electron can be solved exactly for hydrogen. Expanded in powers of alpha, his energy gives the rest energy, the Bohr energy, and this formula.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Fine structure of n = 2 and n = 3',
          draw(g, s) {
            const c = g.c, H = u6().hyd;
            const F = g.frame(150, 190, 960, 400, [0, 10], [-63, 6]);
            const u = g.U.easeInOut((s.T - 0.2) / 1.6), lamb = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 1.0) / 1.2) : 0;
            const cols = [
              { n: 2, x0: 0.5, x1: 3.3, lv: [{ j: 0.5, t: '2S_{1/2},\\ 2P_{1/2}', col: c.teal }, { j: 1.5, t: '2P_{3/2}', col: c.purple }] },
              { n: 3, x0: 6.0, x1: 8.4, lv: [{ j: 0.5, t: '3S_{1/2},\\ 3P_{1/2}', col: c.teal }, { j: 1.5, t: '3P_{3/2},\\ 3D_{3/2}', col: c.purple }, { j: 2.5, t: '3D_{5/2}', col: c.coral }] }
            ];
            cols.forEach(cl => {
              g.hline(F, 0, { color: c.fg3, width: 1.2, x0: cl.x0, x1: cl.x1 });
              g.md('bohr' + cl.n, 'Bohr $E_' + cl.n + '$', F.X(cl.x0), F.Y(0) - 18, { size: 19, color: c.fg3, anchor: 'w' });
              cl.lv.forEach((L, k) => {
                const E = H.Efs(cl.n, L.j) * 1e6 * u, key = cl.n + '_' + k;
                const split = cl.n === 2 && k === 0 && lamb > 0;
                g.hline(F, E, { color: L.col, width: 3, x0: cl.x0, x1: cl.x1 });
                g.tex('t' + key, split ? '2P_{1/2}' : L.t, F.X(cl.x1) + 12, F.Y(E) + (split ? 8 : 0), { size: 22, color: L.col, anchor: 'w', alpha: u });
                g.text(mnus(E.toFixed(1)), F.X(cl.x0) - 10, F.Y(E), { font: 'mono', size: 15, color: c.fg2, align: 'right', alpha: u });
                if (split) {
                  const El = E + H.lamb2S * 1e6 * lamb;
                  g.hline(F, El, { color: c.gold, width: 2.6, x0: cl.x0, x1: cl.x1 });
                  g.tex('lamb', '2S_{1/2}', F.X(cl.x1) + 12, F.Y(El) - 10, { size: 22, color: c.gold, anchor: 'w', alpha: lamb });
                }
              });
            });
            g.text('μeV from the Bohr energy', F.X(0.5) - 60, F.y - 24, { font: 'mono', size: 15, color: c.fg3 });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const t2 = H.Efs(2, 1.5) * 1e6, b2 = H.Efs(2, 0.5) * 1e6, x = F.X(1.9);
              g.arrow(x, F.Y(t2) + 4, x, F.Y(b2) - 4, { color: c.gold, width: 2, head: 10, alpha: a1 });
              g.arrow(x, F.Y(b2) - 4, x, F.Y(t2) + 4, { color: c.gold, width: 2, head: 10, alpha: a1 });
              g.md('g2', '$45.3\\ \\mu\\text{eV}$ = 10.9 GHz', x + 14, F.Y((t2 + b2) / 2), { size: 21, color: c.gold, anchor: 'w', alpha: a1 });
            }
            const capA = s.cue >= 2 ? 0 : a1, capB = g.alpha(s, 2);
            g.md('c1', 'First order: 10.9493 GHz. Dirac equation, solved exactly: 10.9497 GHz.', 640, 648, { size: 21, color: c.fg2, alpha: capA });
            g.md('c2', 'Lamb shift (quantum electrodynamics): $2S_{1/2}$ rises $4.4\\ \\mu\\text{eV}$, or 1.06 GHz.', 640, 648, { size: 21, color: c.gold, alpha: capB });
          }
        },
        say: [
          'Here are the shifts for n equals two and three, in micro electron volts. Every level moves down, and terms with the same j stay together.',
          'In n equals two the gap is ten point nine gigahertz. Dirac’s exact value agrees to better than one part in ten thousand.',
          'One degeneracy survives: two S one half and two P one half. Quantum electrodynamics separates them slightly, by the Lamb shift, about a tenth of the fine structure.'
        ],
        ask: { q: 'The fine-structure energy depends only on $n$ and $j$. Into how many distinct levels does the $n = 3$ shell of hydrogen split?', choices: ['2', '3', '5', '9'], answer: 1, explain: 'The shell has $l = 0, 1, 2$, which give $j = \\tfrac12$ (from $3S$ and $3P$), $j = \\tfrac32$ (from $3P$ and $3D$), and $j = \\tfrac52$ (from $3D$). That is five terms but only three values of $j$, so three levels.' }
      },
      {
        show: {
          type: 'sim', title: 'Heavier nuclei: the same formula with $Z\\alpha$', sim: 'q6aFine',
          config: { n: 2, Z: 1, dirac: true, anim: [{ at: 1, to: { Z: 30 }, dur: 4.0, delay: 0.3 }, { at: 2, to: { Z: 80 }, dur: 3.5, delay: 0.3 }] }
        },
        say: [
          'The same calculation works for any hydrogen-like ion: one electron bound to a nucleus of charge Z. Here is the n equals two shell, starting from hydrogen.',
          'Raise Z. The Bohr energy grows like Z squared and the fine structure like Z to the fourth, so relative to the Bohr energy it grows like Z alpha, squared. At Z equal to thirty it is about one percent.',
          'The purple levels are Dirac’s exact energies. For heavy ions they pull away from first order, because Z alpha is no longer small, and the higher powers of it that we dropped begin to matter.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The yardstick is $\\alpha \\approx 1/137$: fine-structure shifts are of order $\\alpha^2|E_n|$.',
            'Relativity adds $H\'_r = -p^4/8m^3c^2$, averaged with the help of $p^2 = 2m(H^0 - V)$.',
            'Spin–orbit coupling makes $j$ and $m_j$ the good labels, through $\\vb L\\cdot\\vb S = \\tfrac12(J^2 - L^2 - S^2)$.',
            'Together: $E_{nj} = E_n\\big[1 + \\tfrac{\\alpha^2}{n^2}\\big(\\tfrac{n}{j + 1/2} - \\tfrac34\\big)\\big]$, which agrees with Dirac to this order.'
          ]
        },
        say: [
          'To recap.',
          'The fine-structure constant sets the scale: fine-structure shifts are about alpha squared times the Bohr energy.',
          'The relativistic correction is minus p to the fourth over eight m cubed c squared, and the unperturbed Hamiltonian makes its average easy.',
          'Spin-orbit coupling makes j and m j the good labels, through the identity for L dot S.',
          'Together they give a formula that depends only on n and j, and agrees with Dirac’s exact result. In the next lesson, a magnetic field splits these levels further.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q6aFine', title: 'Fine structure of hydrogen-like ions',
        config: { n: 2, Z: 1, dirac: true },
        intro: 'One electron bound to a nucleus of charge $Z$, so hydrogen is $Z = 1$ and ionized helium is $Z = 2$. The nucleus is treated as infinitely heavy. Levels are measured from the Bohr energy of the shell. Teal: the first-order formula $E_{nj}$ with $\\alpha$ replaced by $Z\\alpha$. Purple: the exact energies of the Dirac equation. The lower panel follows the largest gap in the shell, divided by the Bohr energy, as $Z$ changes.',
        tasks: [
          'With $n = 2$ and $Z = 1$, read the Dirac gap as a frequency and compare it with the 10.95 GHz of the lecture. Turn on the **Lamb shift**: which level moves, and by what fraction of the gap?',
          'Switch to $n = 3$, then $n = 4$. Before looking, predict how many levels each shell has and which terms share each level. Then check the labels.',
          'Predict the $n = 2$ gap of ionized helium from the $Z^4$ rule, then set $Z = 2$ and check the **first-order gap** readout.',
          'Raise $Z$ until the **Dirac / first order** readout reaches 1.10. What is $Z\\alpha$ there, and what fraction of the Bohr energy is the gap?'
        ]
      }
    ],
    examples: [
      {
        title: 'The n = 2 shell, piece by piece',
        prompt: 'Compute each fine-structure contribution for the $n = 2$ shell of hydrogen, using $E_2 = -3.4014$ eV and $mc^2 = 0.511$ MeV, and show that $2S_{1/2}$ and $2P_{1/2}$ end at the same energy. For an $l = 0$ state, take the Darwin term as $E_D^1 = 2nE_n^2/mc^2$.',
        steps: [
          '**The common factor.** $\\dfrac{E_2^2}{2mc^2} = \\dfrac{(3.4014)^2}{1.022\\times10^6}$ eV $= 11.32\\ \\mu$eV. Every contribution below is a multiple of it.',
          '**Relativity, 2S.** With $l = 0$: $E_r^1 = -11.32\\Big[\\dfrac{8}{1/2} - 3\\Big] = -11.32\\times 13 = -147.2\\ \\mu$eV.',
          '**Darwin, 2S.** $E_D^1 = \\dfrac{2nE_2^2}{mc^2} = 8 \\times 11.32 = +90.6\\ \\mu$eV, so $2S_{1/2}$ ends at $-147.2 + 90.6 = -56.6\\ \\mu$eV.',
          '**Relativity, 2P.** With $l = 1$: $E_r^1 = -11.32\\Big[\\dfrac{8}{3/2} - 3\\Big] = -11.32\\times 2.333 = -26.4\\ \\mu$eV, the same for both values of $j$.',
          '**Spin–orbit, 2P.** The bracket $j(j+1) - 2 - \\tfrac34$ is $+1$ for $j = \\tfrac32$ and $-2$ for $j = \\tfrac12$. The prefactor is $\\dfrac{E_2^2}{mc^2}\\cdot\\dfrac{n}{l(l + \\frac12)(l + 1)} = 22.64\\times\\dfrac{2}{3} = 15.09\\ \\mu$eV. So $E_{so}^1 = +15.1\\ \\mu$eV for $2P_{3/2}$ and $-30.2\\ \\mu$eV for $2P_{1/2}$.',
          '**Totals.** $2P_{3/2}$: $-26.4 + 15.1 = -11.3\\ \\mu$eV. $2P_{1/2}$: $-26.4 - 30.2 = -56.6\\ \\mu$eV, the same as $2S_{1/2}$, although every piece was different.',
          '**Check with the formula.** $\\dfrac{E_2^2}{2mc^2}\\Big[3 - \\dfrac{4n}{j + \\frac12}\\Big]$ gives $11.32\\times(-5) = -56.6\\ \\mu$eV for $j = \\tfrac12$ and $11.32\\times(-1) = -11.3\\ \\mu$eV for $j = \\tfrac32$. The gap is $45.3\\ \\mu$eV, and $45.3\\times10^{-6}\\ \\text{eV}/4.136\\times10^{-15}$ eV·s $= 10.95$ GHz.'
        ],
        takeaway: 'Separately, relativity and spin–orbit coupling depend on $l$; their sum does not. Working the pieces once makes the cancellation concrete, and from then on $E_{nj}$ does the bookkeeping.'
      },
      {
        title: 'Hydrogen-like iron',
        prompt: 'In very hot gas, iron atoms can lose all but one electron, leaving hydrogen-like iron with $Z = 26$. Estimate the fine-structure gap of its $n = 2$ level with the first-order formula, compare it with hydrogen, and compare with Dirac’s exact energies. Use $\\alpha = 1/137.036$.',
        steps: [
          '**Charge Z.** Replacing $e^2$ by $Ze^2$ in the potential multiplies every Bohr energy by $Z^2$ (Lesson 5.3): $E_2 = -26^2 \\times 3.4014$ eV $= -2299$ eV.',
          '**Charge Z in the corrections.** The relativistic and spin–orbit terms both grow as $Z^4$ while $E_n$ grows as $Z^2$, so in $E_{nj}$ the factor $\\alpha^2$ becomes $(Z\\alpha)^2$.',
          '**The gap.** For $n = 2$, $E_{2,3/2} - E_{2,1/2} = E_2\\dfrac{(Z\\alpha)^2}{4}\\big[(1 - \\tfrac34) - (2 - \\tfrac34)\\big] = |E_2|\\dfrac{(Z\\alpha)^2}{4}$.',
          '**Numbers.** $Z\\alpha = 26/137.036 = 0.1897$, so $(Z\\alpha)^2/4 = 0.00900$ and the gap is $0.00900 \\times 2299$ eV $= 20.7$ eV.',
          '**Against hydrogen.** The hydrogen gap is $45.3\\ \\mu$eV, and $Z^4 = 456\\,976$, so $456\\,976 \\times 45.3\\ \\mu$eV $= 20.7$ eV. The gap grows as $Z^4$; relative to the Bohr energy, as $Z^2$.',
          '**Dirac.** Dirac’s exact energies give a gap of 21.2 eV, 2.3 percent larger. The difference is of relative order $(Z\\alpha)^2 = 0.036$, the size of the next term in the expansion.',
          '**Where it shows.** The jump from $n = 2$ to $n = 1$ in this ion emits X-rays near 6.97 keV, and the fine structure splits that line into two about 21 eV apart. High-resolution X-ray spectra of very hot astrophysical gas, such as the plasma of solar flares, show this pair.'
        ],
        takeaway: 'Fine structure scales as $Z^4$, and relative to the Bohr energy as $(Z\\alpha)^2$. For light atoms first order is superb; for heavy ions $Z\\alpha$ is no longer small and the exact Dirac result is needed.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Counting levels', prompt: 'Into how many distinct energy levels does the $n = 4$ shell of hydrogen split, according to the fine-structure formula?', choices: ['3', '4', '7', '16'], answer: 1, why: ['That is the count for $n = 3$.', 'Right: $j = \\tfrac12, \\tfrac32, \\tfrac52, \\tfrac72$, one level for each.', 'That counts the terms $4S_{1/2}, 4P_{1/2}, 4P_{3/2}, 4D_{3/2}, 4D_{5/2}, 4F_{5/2}, 4F_{7/2}$. Terms with the same $j$ share an energy.', 'That is $n^2$, the number of orbital states.'], hints: ['$E_{nj}$ depends only on $n$ and $j$. List the possible $j$ values for $l = 0, 1, 2, 3$.'], solution: 'With $l = 0, 1, 2, 3$ and $j = l \\pm \\tfrac12$, the possible values are $j = \\tfrac12, \\tfrac32, \\tfrac52, \\tfrac72$. The energy depends only on $j$ within the shell, so there are 4 levels. In general a shell $n$ splits into $n$ levels.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'One shift', prompt: 'Use $E_{nj}$ to find the fine-structure shift of the $3D_{5/2}$ level from its Bohr energy $E_3 = -1.5117$ eV, in μeV. Take $\\alpha^2 = 5.325\\times10^{-5}$.', answer: -2.236, tol: 0.01, units: 'μeV', hints: ['The shift is $E_3\\dfrac{\\alpha^2}{9}\\Big(\\dfrac{3}{j + \\frac12} - \\dfrac34\\Big)$ with $j = \\tfrac52$.'], solution: 'With $n = 3$ and $j = \\tfrac52$, the bracket is $\\tfrac33 - \\tfrac34 = \\tfrac14$, so the shift is $E_3\\cdot\\dfrac{\\alpha^2}{9}\\cdot\\dfrac14 = -1.5117 \\times \\dfrac{5.325\\times10^{-5}}{36}$ eV $= -2.24\\times10^{-6}$ eV $= -2.24\\ \\mu$eV. The highest-$j$ level of a shell moves least, because the electron in a high-$l$ orbit stays far from the nucleus.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Same energy', prompt: 'Which two terms of the $n = 4$ shell have the same energy according to the fine-structure formula?', choices: ['$4S_{1/2}$ and $4P_{1/2}$', '$4P_{3/2}$ and $4D_{5/2}$', '$4D_{5/2}$ and $4F_{7/2}$', '$4P_{1/2}$ and $4P_{3/2}$'], answer: 0, why: ['Right: the same $n$ and the same $j = \\tfrac12$.', 'Different $j$: $\\tfrac32$ and $\\tfrac52$.', 'Different $j$: $\\tfrac52$ and $\\tfrac72$.', 'Same $l$, but spin–orbit coupling separates $j = \\tfrac12$ from $j = \\tfrac32$.'], hints: ['Look for the pair with equal $n$ and equal $j$.'], solution: '$E_{nj}$ depends only on $n$ and $j$, so $4S_{1/2}$ and $4P_{1/2}$ share an energy even though their orbital angular momenta differ. The Lamb shift separates them very slightly.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'How fast', prompt: 'Estimate the typical speed of the electron in the $n = 3$ shell of hydrogen, as a fraction of the speed of light.', answer: 0.002432, tol: 0.02, hints: ['$v/c \\approx \\alpha/n$ with $\\alpha = 1/137.036$.'], solution: '$v/c \\approx \\alpha/3 = 1/(3 \\times 137.036) = 0.00243$. Then $(v/c)^2 \\approx 5.9\\times10^{-6}$, the expected relative size of the relativistic corrections in this shell; the formula gives $\\tfrac{\\alpha^2}{9}\\big(\\tfrac{3}{j + 1/2} - \\tfrac34\\big)$, between $1.5$ and $13\\times10^{-6}$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A gap in GHz', prompt: 'Find the frequency gap, in GHz, between the lowest and highest fine-structure levels of the $n = 3$ shell of hydrogen ($j = \\tfrac12$ and $j = \\tfrac52$). Use $E_3 = -1.5117$ eV, $\\alpha^2 = 5.325\\times10^{-5}$, and $h = 4.136\\times10^{-15}$ eV·s.', answer: 4.33, tol: 0.01, units: 'GHz', hints: ['The difference of two levels is $E_3\\dfrac{\\alpha^2}{9}\\cdot 3\\Big(\\dfrac{1}{j + \\frac12} - \\dfrac{1}{j\' + \\frac12}\\Big)$; the $-\\tfrac34$ cancels.', 'With $j = \\tfrac12$ and $j\' = \\tfrac52$ the bracket is $1 - \\tfrac13 = \\tfrac23$.'], solution: 'The gap is $|E_3|\\dfrac{\\alpha^2}{9}\\cdot 3\\cdot\\dfrac23 = \\dfrac{2}{9}\\alpha^2|E_3| = \\dfrac29 \\times 5.325\\times10^{-5} \\times 1.5117$ eV $= 1.789\\times10^{-5}$ eV. Dividing by $h$: $1.789\\times10^{-5}/4.136\\times10^{-15}$ Hz $= 4.33$ GHz, smaller than the 10.95 GHz of $n = 2$ because the shifts fall roughly as $1/n^3$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A microwave gap', prompt: 'Radiation whose photons carry exactly the $n = 2$ fine-structure gap of hydrogen ($45.28\\ \\mu$eV) has what wavelength, in cm? Use $hc = 1.2398\\times10^{-4}$ eV·cm.', answer: 2.738, tol: 0.01, units: 'cm', hints: ['$\\lambda = hc/E$.'], solution: '$\\lambda = \\dfrac{hc}{E} = \\dfrac{1.2398\\times10^{-4}\\ \\text{eV·cm}}{45.28\\times10^{-6}\\ \\text{eV}} = 2.74$ cm, in the microwave range, like the 10.95 GHz frequency found in the lecture: $c/\\lambda = (3.00\\times10^{10}\\ \\text{cm/s})/(2.74\\ \\text{cm}) = 10.9$ GHz.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Good labels', prompt: 'For hydrogen with the fine structure included (Bohr Hamiltonian plus the relativistic and spin–orbit terms), which operators commute with the Hamiltonian? Select all that apply.', choices: ['$J^2$', '$J_z$', '$L_z$', '$L^2$', '$S_z$'], answer: [0, 1, 3], hints: ['$\\vb L\\cdot\\vb S = \\tfrac12(J^2 - L^2 - S^2)$. Which of these operators commute with that combination?', 'The relativistic term $-p^4/8m^3c^2$ is unchanged by any rotation of the orbit.'], solution: '$J^2$ and $J_z$ commute with $\\vb L\\cdot\\vb S$, because it is built from $J^2$, $L^2$, and $S^2$, which all commute with them; they also commute with the rotation-invariant Bohr and relativistic terms. $L^2$ commutes with every term as well. $L_z$ and $S_z$ do not commute with $\\vb L\\cdot\\vb S$: spin–orbit coupling transfers angular momentum between orbit and spin, keeping only the total. So the good labels are $n$, $l$, $j$, and $m_j$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Why terms pair up', prompt: 'On the level diagram of the lecture, terms with the same $j$ but different $l$ share an energy, such as $3P_{3/2}$ and $3D_{3/2}$. The lecture showed that a term with $j = l + \\tfrac12$ has $E_{so}^1 + E_r^1 = \\dfrac{E_n^2}{2mc^2}\\Big[3 - \\dfrac{4n}{j + \\frac12}\\Big]$. (a) Show that a term with $j = l - \\tfrac12$, for $l \\ge 1$, gives the same expression. (b) Use this to explain why, for $l \\ge 2$, the term with orbital number $l$ and $j = l - \\tfrac12$ always shares its energy with the term that has orbital number $l - 1$ and the same $j$.', hints: ['First show that $j(j+1) - l(l+1) - \\tfrac34 = -(l + 1)$ when $j = l - \\tfrac12$.', 'Then $E_{so}^1 = -\\dfrac{E_n^2}{mc^2}\\,\\dfrac{n}{l(l + \\frac12)}$. Combine $-\\dfrac{4n}{l + \\frac12} - \\dfrac{2n}{l(l + \\frac12)}$ over a common denominator.', 'For (b), write the partner term as $l\' = l - 1$ with $j = l\' + \\tfrac12$. Which result applies to it?'], solution: '(a) With $j = l - \\tfrac12$: $j(j+1) = (l - \\tfrac12)(l + \\tfrac12) = l^2 - \\tfrac14$, so $j(j+1) - l(l+1) - \\tfrac34 = l^2 - \\tfrac14 - l^2 - l - \\tfrac34 = -(l + 1)$. Then $E_{so}^1 = \\dfrac{E_n^2}{mc^2}\\cdot\\dfrac{-n(l + 1)}{l(l + \\frac12)(l + 1)} = \\dfrac{E_n^2}{2mc^2}\\Big[-\\dfrac{2n}{l(l + \\frac12)}\\Big]$. Adding $E_r^1 = \\dfrac{E_n^2}{2mc^2}\\Big[3 - \\dfrac{4n}{l + \\frac12}\\Big]$, the terms with $n$ combine to $-\\dfrac{4nl + 2n}{l(l + \\frac12)} = -\\dfrac{4n(l + \\frac12)}{l(l + \\frac12)} = -\\dfrac{4n}{l}$. Since $j + \\tfrac12 = l$ here, the total is $\\dfrac{E_n^2}{2mc^2}\\Big[3 - \\dfrac{4n}{j + \\frac12}\\Big]$, the same formula. (b) The partner has $l\' = l - 1 \\ge 1$ and $j = l - \\tfrac12 = l\' + \\tfrac12$, so it is a $j = l\' + \\tfrac12$ term, and the lecture gives it the same expression with the same $j$. Same $n$ and same $j$ means the same energy, even though the relativistic and spin–orbit pieces of the two terms differ. For $3P_{3/2}$ and $3D_{3/2}$, part (a) covers $3D_{3/2}$ and the lecture covers $3P_{3/2}$. For $l = 1$ the partner is an $S_{1/2}$ term, where the Darwin term takes the place of spin–orbit coupling and gives the same result, as Worked example 1 shows for $2S_{1/2}$ and $2P_{1/2}$.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'When first order is not enough', prompt: 'For the ground state ($n = 1$, $j = \\tfrac12$), Dirac’s formula reduces to $E = mc^2\\sqrt{1 - (Z\\alpha)^2}$. Find the exact binding energy $mc^2 - E$ of hydrogen-like mercury, $Z = 80$, in keV. Use $mc^2 = 511.0$ keV and $\\alpha = 1/137.036$, and compare with the Bohr value and with first order.', answer: 96.12, tol: 0.005, units: 'keV', hints: ['$Z\\alpha = 80/137.036 = 0.5838$.', 'Binding energy $= mc^2\\big(1 - \\sqrt{1 - (Z\\alpha)^2}\\big)$.'], solution: 'With $Z\\alpha = 0.5838$, $(Z\\alpha)^2 = 0.3408$ and $\\sqrt{1 - 0.3408} = 0.8119$, so the binding energy is $511.0 \\times (1 - 0.8119) = 96.1$ keV. The Bohr value is $Z^2 \\times 13.606$ eV $= 87.1$ keV, and first order adds $(Z\\alpha)^2/4 = 8.5$ percent of it, giving $94.5$ keV. First order captures most of the relativistic increase, but misses 1.6 keV: at $Z\\alpha \\approx 0.6$ the neglected higher powers of $Z\\alpha$ are no longer small.' }
    ],
    keyIdeas: [
      'The fine-structure constant $\\alpha = e^2/4\\pi\\varepsilon_0\\hbar c \\approx 1/137$ sets the scale: the electron moves at $v/c \\approx \\alpha/n$, so relativistic shifts are of order $\\alpha^2|E_n|$.',
      'The relativistic correction $-p^4/8m^3c^2$ is averaged using $p^2 = 2m(H^0 - V)$ and the radial averages of $1/r$ and $1/r^2$; it lowers every level, most for small $l$.',
      'Spin–orbit coupling, proportional to $\\vb S\\cdot\\vb L/r^3$, keeps only $\\vb J = \\vb L + \\vb S$ fixed. Writing $\\vb L\\cdot\\vb S = \\tfrac12(J^2 - L^2 - S^2)$ shows that states of definite $j$ and $m_j$ are the good states.',
      'The two corrections combine into $E_{nj} = E_n\\big[1 + \\tfrac{\\alpha^2}{n^2}\\big(\\tfrac{n}{j + 1/2} - \\tfrac34\\big)\\big]$, independent of $l$, in agreement with Dirac’s exact result to this order. In $n = 2$ the gap is 45.3 μeV, or 10.95 GHz.'
    ],
    equations: [
      { label: 'Fine-structure constant', tex: '\\alpha = \\frac{e^2}{4\\pi\\varepsilon_0\\hbar c} \\approx \\frac{1}{137.036}' },
      { label: 'Relativistic correction', tex: 'H\'_r = -\\frac{p^4}{8m^3c^2}, \\qquad E_r^1 = -\\frac{E_n^2}{2mc^2}\\Big[\\frac{4n}{l + \\frac12} - 3\\Big]' },
      { label: 'Spin–orbit identity', tex: '\\vb L\\cdot\\vb S = \\tfrac12\\big(J^2 - L^2 - S^2\\big)' },
      { label: 'Fine-structure energies', tex: 'E_{nj} = -\\frac{13.6\\ \\text{eV}}{n^2}\\Big[1 + \\frac{\\alpha^2}{n^2}\\Big(\\frac{n}{j + \\frac12} - \\frac34\\Big)\\Big]' }
    ],
    terms: [
      { term: 'Fine-structure constant', def: 'The dimensionless number $\\alpha = e^2/4\\pi\\varepsilon_0\\hbar c \\approx 1/137.036$ that sets the strength of electromagnetic effects in atoms.' },
      { term: 'Fine structure', def: 'The splitting of hydrogen’s Bohr levels, of order $\\alpha^2|E_n|$, caused by the relativistic kinetic energy, spin–orbit coupling, and the Darwin term.' },
      { term: 'Spin–orbit coupling', def: 'The energy of the electron’s spin magnetic moment in the magnetic field it feels in its own frame, proportional to $\\vb S\\cdot\\vb L/r^3$.' },
      { term: 'Thomas precession', def: 'A relativistic kinematic effect that reduces the naive spin–orbit energy by a factor of one half. It arises because the rest frame of an electron that accelerates around its orbit keeps turning relative to the lab.' },
      { term: 'Darwin term', def: 'A third relativistic correction, proportional to a delta function at the nucleus, so it acts only on $l = 0$ states and makes the fine-structure formula hold for them too. It reflects the electron feeling the potential smeared over about its Compton wavelength, $\\hbar/mc$.' },
      { term: 'Lamb shift', def: 'A quantum-electrodynamic effect that lifts $2S_{1/2}$ about $4.4\\ \\mu$eV (1.06 GHz) above $2P_{1/2}$, breaking a degeneracy the fine-structure formula leaves.' }
    ],
    further: [
      'The radial averages $\\langle r^{-1}\\rangle$, $\\langle r^{-2}\\rangle$, and $\\langle r^{-3}\\rangle$ used here follow from the radial functions of Lesson 4.8; most advanced textbooks tabulate them.',
      'The next lesson, 6.6, adds a magnetic field to these levels: the Zeeman effect.'
    ]
  });
})();
