/* Part III · Unit 3 · The formalism, lessons 3.7 to 3.12 (edition 2).
   3.7 Position and momentum eigenstates      3.8 The general uncertainty principle
   3.9 Energy and time                        3.10 Two-state systems
   3.11 The Bloch sphere                      3.12 Commutators and conservation laws
   Canvas scenes adapt edition-1 unit 3 visuals (content/u3.js). Simulations: src/sims2/q3b.js. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers ----------
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const easeIO = t => QM.u.easeInOut(t);
  // a normal density
  const gpdf = (x, m, sd) => Math.exp(-(x - m) * (x - m) / (2 * sd * sd)) / (Math.sqrt(TAU) * sd);
  // |Φ_n(p)|² for the infinite well, a = ħ = 1
  function boxMomDens(n, p) {
    const den = n * n * PI * PI - p * p;
    if (Math.abs(den) < 1e-6) return 1 / (4 * PI);
    const sg = n % 2 ? -1 : 1;
    return n * n * PI * 2 * (1 - sg * Math.cos(p)) / (den * den);
  }
  // phase-colored density whose outline fades with it
  function phaseFill(g, F, xs, re, im, a, o) {
    if (a <= 0.003) return;
    g.phaseArea(F, xs, re, im, Object.assign({ alpha: 0.92 * a, outlineColor: 'rgba(248,248,248,' + a.toFixed(3) + ')' }, o || {}));
  }

  // =====================================================================================
  // 3.7  Position and momentum eigenstates
  // =====================================================================================
  QM.lesson({
    id: 'q3l7',
    title: 'Position and momentum eigenstates',
    hook: 'Continuous spectra, delta-function normalization, and the wave function in momentum space.',
    objectives: [
      'Solve the eigenvalue equations for $\\op p$ and $\\op x$, and explain why their eigenfunctions are delta normalized rather than normalized.',
      'Compute the momentum-space wave function $\\Phi(p) = \\braket{f_p}{\\Psi}$ as a Fourier transform, and use $\\abs{\\Phi(p)}^2\\,\\dd p$ for momentum probabilities.',
      'Translate the measurement rules for a discrete spectrum into integrals for a continuous one.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.7', title: 'Position and momentum eigenstates', sub: 'Continuous spectra, delta normalization, and the wave function in momentum space' },
        say: ['The last lesson gave the measurement rules for an observable with separate outcomes, like the energies of a well.', 'Position and momentum are different: their possible values fill the whole real line.', 'This lesson adapts the rules to that case, and meets the wave function in momentum space.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Momentum eigenfunctions: plane waves', 'Why they cannot be normalized, and what replaces normalization', 'Position eigenfunctions: delta functions', 'The momentum-space wave function $\\Phi(p)$', 'Predicting momentum measurements: a Gaussian and a particle in a box'] },
        say: ['Here is the plan.', 'First we solve the eigenvalue equation for momentum, and find plane waves.', 'Plane waves cannot be normalized, so we replace normalization with something weaker, built from the delta function.', 'Then we find the eigenfunctions of position. They turn out to be delta functions themselves.', 'Next, the components of a state along the momentum eigenfunctions form a new function, the momentum-space wave function.', 'Finally we use it to predict momentum measurements, for a Gaussian packet and for a particle in a box.'],
        hold: 1
      },
      {
        section: 'Momentum eigenfunctions',
        show: {
          type: 'eq', title: 'Solving the eigenvalue equation for momentum',
          lines: [
            { tex: '\\op p\\,f(x) = p\\,f(x), \\qquad \\op p = -i\\hbar\\,\\dv{}{x}', note: '$p$ is a number; $\\op p$ is the operator of Lesson 1.9', at: 0 },
            { tex: "-i\\hbar\\,f'(x) = p\\,f(x)", note: 'write the operator out', at: 1 },
            { tex: "f'(x) = \\frac{ip}{\\hbar}\\,f(x)", note: 'multiply both sides by $i/\\hbar$; note $i\\cdot(-i) = 1$', at: 2 },
            { tex: 'f_p(x) = A\\,e^{ipx/\\hbar}', note: 'derivative proportional to itself: an exponential (M4.1)', at: 3, box: true },
            { tex: 'p \\ \\text{any real number}', note: 'real $p$ keeps $f$ bounded: a continuous spectrum', at: 4 }
          ]
        },
        say: [
          'Start with momentum. An eigenfunction f, with eigenvalue p, satisfies this equation. Here p is an ordinary number, and p hat is the operator from Lesson 1.9.',
          'Write the operator out. Minus i h bar, times the derivative of f, equals p times f.',
          'Multiply both sides by i over h bar. Since i times minus i is one, the derivative of f is i p over h bar, times f.',
          'A function whose derivative is a constant times itself is an exponential, as in Lesson M4.1. So f is A e to the i p x over h bar.',
          'This works for every real p, and only real values keep f from blowing up. So the momentum spectrum is continuous: it fills the whole line.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A plane wave fills all of space',
          draw(g, s) {
            const c = g.c, kp = 1.25, ph = -1.1 * s.T;
            const F1 = g.frame(110, 175, 1060, 170, [-12, 12], [-1.25, 1.25]);
            const F2 = g.frame(110, 420, 1060, 120, [-12, 12], [0, 1.1]);
            g.line(F1.x, F1.Y(0), F1.x + F1.w, F1.Y(0), { color: c.axis, width: 1.5 });
            g.fn(F1, x => Math.cos(kp * x + ph), { color: c.purple, width: 2.5, n: 900 });
            g.fn(F1, x => Math.sin(kp * x + ph), { color: c.teal, width: 2.5, n: 900 });
            g.text('real part', F1.x, F1.y - 14, { size: 19, color: c.purple });
            g.text('imaginary part', F1.x + 120, F1.y - 14, { size: 19, color: c.teal });
            g.tex('fp', 'f_p(x) = A\\,e^{ipx/\\hbar}', F1.x + F1.w, F1.y - 16, { size: 26, anchor: 'e' });
            const a1 = g.alpha(s, 1, 0.6);
            if (a1 > 0) {
              const t1 = since(s, 1), wv = Math.min(12, 0.8 + 2.3 * Math.max(0, t1));
              g.rect(F2.X(-wv), F2.y - 8, F2.X(wv) - F2.X(-wv), F2.h + 8, { fill: c.gold, alpha: 0.16 * a1 });
              const n = 600, xs = [], re = [], im = [];
              for (let i = 0; i < n; i++) { const x = -12 + 24 * i / (n - 1), th = kp * x + ph; xs.push(x); re.push(Math.cos(th)); im.push(Math.sin(th)); }
              phaseFill(g, F2, xs, re, im, a1, { scale: 0.75 });
              g.line(F2.x, F2.Y(0), F2.x + F2.w, F2.Y(0), { color: c.axis, width: 1.5, alpha: a1 });
              g.tex('den', '\\abs{f_p}^2 = \\abs{A}^2', F2.x, F2.y - 24, { size: 24, anchor: 'w', alpha: a1 });
              g.text('area of the gold window: ' + (0.75 * 2 * wv).toFixed(1), F2.x + F2.w, F2.y - 24, { font: 'mono', size: 18, color: c.gold, align: 'right', alpha: a1 });
            }
            const a2 = g.alpha(s, 2);
            if (a2 > 0) g.tex('inf', '\\int_{-\\infty}^{\\infty} \\abs{f_p(x)}^2\\,\\dd x = \\infty', 640, 600, { size: 30, alpha: a2 * (1 - g.alpha(s, 3)) });
            g.md('words', 'A perfectly sharp momentum means no location at all.', 640, 600, { size: 25, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Here is one of these eigenfunctions. Its real part, in purple, and its imaginary part, in teal, oscillate forever in both directions.',
          'Its squared magnitude, the colored band, is the same constant everywhere. Integrate it over a wider and wider window, and the area just keeps growing.',
          'So the integral of the squared magnitude over all space is infinite, and no choice of A can make it one. A plane wave is not a possible state.',
          'In words: a particle with a perfectly sharp momentum would be equally likely to be anywhere at all. Real particles are packets, as Lesson 2.12 showed.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Recall the delta function (Lesson M5.4)',
          draw(g, s) {
            const c = g.c, a = 0.6;
            const F = g.frame(110, 190, 520, 380, [-3, 3], [0, 3.4]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: false });
            const t1 = since(s, 1);
            const eps = t1 < 0 ? 0.6 : Math.max(0.12, 0.6 * Math.exp(-0.5 * t1));
            const fsm = x => 1.25 + 0.55 * Math.sin(1.3 * x + 0.4) - 0.06 * x * x;
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.fn(F, fsm, { color: c.gold, width: 2.5, alpha: a2 });
              g.tex('fl', 'f(x)', F.X(-2.7), F.Y(fsm(-2.7)) - 24, { size: 24, color: c.gold, alpha: a2 });
            }
            g.fn(F, x => gpdf(x, a, eps), { color: c.purple, width: 3, fill: true, fillAlpha: 0.3, n: 800 });
            g.vline(F, a, { color: c.fg3, width: 1, y0: 0, y1: 0 });
            g.tex('al', 'a', F.X(a), F.Y(0) + 28, { size: 24, color: c.fg2 });
            g.text('area = 1', F.X(a) + 22 + 60 * eps, F.Y(Math.min(3.0, 0.75 * gpdf(a, a, eps))), { size: 19, color: c.purple });
            if (a2 > 0) {
              g.dot(F.X(a), F.Y(fsm(a)), { r: 9, color: c.gold, alpha: a2 });
              g.tex('fa', 'f(a)', F.X(a) - 26, F.Y(fsm(a)) - 4, { size: 24, color: c.gold, anchor: 'e', alpha: a2 });
            }
            const X = 920;
            g.tex('d1', '\\delta(x - a) = 0 \\ \\text{ for } x \\ne a', X, 225, { size: 27, alpha: g.alpha(s, 1) });
            g.tex('d2', '\\int \\delta(x - a)\\,\\dd x = 1', X, 280, { size: 27, alpha: g.alpha(s, 1) });
            g.tex('d3', '\\int f(x)\\,\\delta(x - a)\\,\\dd x = f(a)', X, 365, { size: 29, color: c.gold, alpha: a2 });
            g.tex('d4', '\\int_{-\\infty}^{\\infty} e^{iku}\\,\\dd u = 2\\pi\\,\\delta(k)', X, 465, { size: 32, alpha: g.alpha(s, 3) });
            g.md('d5', 'zero unless $k = 0$: the oscillations cancel', X, 540, { size: 22, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'To go further we need the delta function of Lesson M5.4.',
          'Picture a spike that grows narrower and taller while its area stays one. In the limit it vanishes everywhere except at a single point, a.',
          'Its defining job is sifting. Multiply a smooth function f by the spike and integrate, and only the value f of a survives.',
          'One more integral from that lesson matters here. A plane wave integrated over all space is two pi times a delta function of its wave number.',
          'The oscillations cancel unless the wave number is zero. At k equal to zero nothing cancels, and the integral is infinite.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Delta normalization', size: 'sm',
          lines: [
            { tex: "\\braket{f_p}{f_{p'}} = \\int f_p^*(x)\\,f_{p'}(x)\\,\\dd x = \\abs{A}^2\\int e^{i(p' - p)x/\\hbar}\\,\\dd x", note: 'the conjugate flips the sign of $p$', at: 0 },
            { tex: "= \\abs{A}^2\\,\\hbar\\int e^{i(p' - p)u}\\,\\dd u", note: 'substitute $x = \\hbar u$, so $\\dd x = \\hbar\\,\\dd u$', at: 1 },
            { tex: "= \\abs{A}^2\\;2\\pi\\hbar\\;\\delta(p' - p)", note: 'the plane-wave integral, with $k = p\' - p$', at: 2 },
            { tex: "A = \\frac{1}{\\sqrt{2\\pi\\hbar}} \\quad\\Longrightarrow\\quad \\braket{f_p}{f_{p'}} = \\delta(p - p')", at: 3, box: true },
            { tex: "\\braket{m}{n} = \\delta_{mn} \\quad\\longrightarrow\\quad \\braket{f_p}{f_{p'}} = \\delta(p - p')", note: 'discrete basis to continuous basis', at: 4 }
          ]
        },
        say: [
          'Compute the inner product of two momentum eigenfunctions, with momenta p and p prime. The conjugate flips the sign in the first exponent, and the exponentials combine.',
          'Substitute x equals h bar times u. Then d x is h bar d u, and the exponent becomes i times p prime minus p, times u.',
          'That is the plane-wave integral, with k equal to p prime minus p. It equals two pi h bar times a delta function.',
          'Choose A to be one over the square root of two pi h bar. Then the inner product is simply a delta function of p minus p prime.',
          'In words: eigenfunctions with different momenta are orthogonal, and a delta function takes the place of the Kronecker delta of a discrete basis. This is called delta normalization.'
        ],
        hold: 1.2,
        ask: { q: 'With this choice of $A$, what is $\\braket{f_p}{f_p}$, the squared length of a single momentum eigenfunction?', choices: ['$1$', '$0$', '$2\\pi\\hbar$', 'Infinite: it is $\\delta(0)$'], answer: 3, explain: 'Setting $p\' = p$ puts the delta function at its spike, which is infinite. That matches the picture: $\\abs{f_p}^2 = 1/(2\\pi\\hbar)$ everywhere, so its integral diverges. Delta normalization does not make $f_p$ normalized; it fixes how different eigenfunctions overlap.' }
      },
      {
        section: 'Position eigenfunctions',
        show: {
          type: 'eq', title: 'Solving the eigenvalue equation for position',
          lines: [
            { tex: 'x\\,g(x) = x_0\\,g(x) \\quad \\text{at every } x', note: '$\\op x$ multiplies by $x$; the eigenvalue is a number $x_0$', at: 0 },
            { tex: '(x - x_0)\\,g(x) = 0', note: 'so $g(x) = 0$ wherever $x \\ne x_0$', at: 1 },
            { tex: 'g_{x_0}(x) = \\delta(x - x_0)', note: 'everything concentrated at one point', at: 2, box: true },
            { tex: '\\braket{g_{x_0}}{g_{x_1}} = \\int \\delta(x - x_0)\\,\\delta(x - x_1)\\,\\dd x = \\delta(x_0 - x_1)', note: 'sifting', at: 3 }
          ]
        },
        say: [
          'Position next. The position operator multiplies by x, so an eigenfunction g with eigenvalue x nought must satisfy x g equals x nought g, at every point.',
          'Move everything to one side. Then x minus x nought, times g, is zero, so g must vanish wherever x differs from x nought.',
          'The delta function does exactly that while keeping an area of one, and x minus x nought, times it, is zero. So the eigenfunction is delta of x minus x nought: a particle exactly at x nought.',
          'These cannot be normalized either, but they are delta normalized: sifting one delta function against another gives a delta function.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The wave function is a list of components',
          lines: [
            { tex: '\\braket{g_{x_0}}{\\Psi} = \\int \\delta(x - x_0)\\,\\Psi(x)\\,\\dd x = \\Psi(x_0)', note: 'sifting', at: 0 },
            { tex: '\\ket{x_0} \\equiv g_{x_0}, \\qquad \\braket{x}{\\Psi} = \\Psi(x)', note: 'Dirac notation, as in Lesson 3.2', at: 1 },
            { tex: 'P\\big(\\text{position in } [x, x + \\dd x]\\big) = \\abs{\\braket{x}{\\Psi}}^2\\,\\dd x = \\abs{\\Psi(x)}^2\\,\\dd x', note: 'the Born rule, recovered', at: 2, box: true, size: 30 }
          ]
        },
        say: [
          'Take the component of a state Psi along the position eigenfunction at x nought. Sifting picks out the value Psi of x nought.',
          'In Dirac notation, call that eigenfunction the ket x nought. Then the bracket of x with Psi is the wave function Psi of x, as in Lesson 3.2.',
          'So the measurement rule, with a density in place of a list, gives back the Born rule: the chance of finding the particle near x is the absolute square of Psi, times d x.',
          'In words: the wave function you have used since Unit 1 is the list of components of the state along the position eigenstates, one for each point.'
        ],
        hold: 1.5
      },
      {
        section: 'Momentum space',
        show: {
          type: 'eq', title: 'Components along the momentum eigenfunctions', size: 'sm',
          lines: [
            { tex: '\\Phi(p) \\equiv \\braket{f_p}{\\Psi} = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int e^{-ipx/\\hbar}\\,\\Psi(x)\\,\\dd x', note: 'the conjugate of $f_p$ carries the minus sign', at: 0, box: true },
            { tex: '\\varphi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int e^{-ikx}\\,f(x)\\,\\dd x', note: 'the Fourier transform of Lesson M5.3, with $k = p/\\hbar$', at: 1 },
            { tex: '\\Psi(x) = \\int \\Phi(p)\\,f_p(x)\\,\\dd p = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int e^{ipx/\\hbar}\\,\\Phi(p)\\,\\dd p', note: 'the expansion: a sum over $n$ becomes an integral over $p$', at: 2 },
            { tex: '\\int \\abs{\\Phi(p)}^2\\,\\dd p = \\int \\abs{\\Psi(x)}^2\\,\\dd x = 1', note: 'Plancherel (M5.3)', at: 3 }
          ]
        },
        say: [
          'Now take components along the momentum eigenfunctions instead. Together they form a function of p, the momentum-space wave function, capital Phi.',
          'Look closely: it is the Fourier transform of Lesson M5.3, with k replaced by p over h bar, and an extra h bar inside the square root.',
          'The inverse transform rebuilds Psi from plane waves, with Phi of p as the weight of each. It is an expansion in an eigenbasis, with the sum turned into an integral.',
          'And Plancherel’s theorem, from the same lesson, says the areas under the absolute squares of Phi and Psi are equal. A normalized state has a normalized Phi.'
        ]
      },
      {
        show: {
          type: 'table', title: 'Discrete and continuous spectra, side by side', size: 24,
          head: ['', 'Discrete: energies $E_n$', 'Continuous: momentum $p$'],
          rows: [
            ['Eigenstates', '$\\braket{m}{n} = \\delta_{mn}$', "$\\braket{f_p}{f_{p'}} = \\delta(p - p')$"],
            ['Components', '$c_n = \\braket{n}{\\Psi}$', '$\\Phi(p) = \\braket{f_p}{\\Psi}$'],
            ['Probabilities', '$P(E_n) = \\abs{c_n}^2$', '$\\abs{\\Phi(p)}^2\\,\\dd p$ for $p$ in $[p, p + \\dd p]$'],
            ['Total', '$\\sum_n \\abs{c_n}^2 = 1$', '$\\int \\abs{\\Phi(p)}^2\\,\\dd p = 1$'],
            ['Average', '$\\expval{H} = \\sum_n E_n\\abs{c_n}^2$', '$\\expval{p} = \\int p\\,\\abs{\\Phi(p)}^2\\,\\dd p$']
          ],
          at: [1, 2, 3, 4, 4]
        },
        say: [
          'Put the two cases side by side: a discrete spectrum, like the energies of a well, and momentum.',
          'In the first row, orthonormality becomes delta normalization.',
          'The list of components c sub n becomes the function Phi of p.',
          'A probability for each outcome becomes a density. The chance of finding the momentum in a small range d p near p is the absolute square of Phi, times d p.',
          'And sums become integrals, in the total probability and in the average.'
        ],
        hold: 1,
        ask: { q: 'For a normalized state with a smooth $\\Phi(p)$, what is the probability that a momentum measurement gives exactly $p = p_0$?', choices: ['$\\abs{\\Phi(p_0)}^2$', 'A small but nonzero number', 'Zero: only ranges of momentum have nonzero probability', 'One, if $p_0 = \\expval{p}$'], answer: 2, explain: '$\\abs{\\Phi}^2$ is a density. A probability is an area under it, and a single point has zero width, so zero area. Real detectors measure momentum within some range, and that range gets a definite probability. Position works the same way.' }
      },
      {
        section: 'Two examples',
        show: {
          type: 'canvas', title: 'A Gaussian in both spaces',
          draw(g, s) {
            const c = g.c;
            const t2 = since(s, 2), t3 = since(s, 3);
            const sg = t2 < 0 ? 0.8 : 0.84 * Math.exp(0.5 * Math.sin(1.1 * t2));
            const p0 = t3 < 0 ? 0 : 1.2 * easeIO(t3 / 1.6);
            const FL = g.frame(110, 215, 470, 290, [-5, 5], [0, 0.95]);
            const FR = g.frame(700, 215, 470, 290, [-3.2, 3.2], [0, 1.3]);
            const aR = g.alpha(s, 1, 0.6);
            g.grid(FL, { yticks: [0], ylabels: false, xticks: [-4, -2, 0, 2, 4] });
            const n = 500, xs = [], re = [], im = [];
            for (let i = 0; i < n; i++) { const x = -5 + 10 * i / (n - 1), a = Math.pow(TAU * sg * sg, -0.25) * Math.exp(-x * x / (4 * sg * sg)); xs.push(x); re.push(a * Math.cos(p0 * x)); im.push(a * Math.sin(p0 * x)); }
            phaseFill(g, FL, xs, re, im, 1);
            g.md('ll', 'position: $\\abs{\\Psi(x)}^2$', FL.x, FL.y - 26, { size: 23, anchor: 'w', color: c.fg2 });
            g.text('x', FL.x + FL.w + 12, FL.Y(0), { font: 'mono', size: 18, color: c.fg3 });
            const hx = gpdf(sg, 0, sg);
            g.line(FL.X(-sg), FL.Y(hx), FL.X(sg), FL.Y(hx), { color: c.gold, width: 3 });
            g.text('σx = ' + sg.toFixed(2), FL.X(0), FL.Y(0) + 58, { font: 'mono', size: 20, color: c.gold, align: 'center' });
            if (aR > 0) {
              const sp = 1 / (2 * sg);
              g.ctx.save(); g.ctx.globalAlpha = aR;
              g.grid(FR, { yticks: [0], ylabels: false, xticks: [-3, -2, -1, 0, 1, 2, 3] });
              g.ctx.restore();
              g.fn(FR, p => Math.sqrt(2 / PI) * sg * Math.exp(-2 * sg * sg * (p - p0) * (p - p0)), { color: c.sky, width: 3, fill: true, fillAlpha: 0.28, alpha: aR, n: 600 });
              g.md('rl', 'momentum: $\\abs{\\Phi(p)}^2$', FR.x, FR.y - 26, { size: 23, anchor: 'w', color: c.sky, alpha: aR });
              g.text('p', FR.x + FR.w + 12, FR.Y(0), { font: 'mono', size: 18, color: c.fg3, alpha: aR });
              const hp = Math.sqrt(2 / PI) * sg * Math.exp(-0.5);
              g.line(FR.X(p0 - sp), FR.Y(hp), FR.X(p0 + sp), FR.Y(hp), { color: c.gold, width: 3, alpha: aR });
              g.text('σp = ' + sp.toFixed(2), FR.X(0), FR.Y(0) + 58, { font: 'mono', size: 20, color: c.gold, align: 'center', alpha: aR });
            }
            const a2 = g.alpha(s, 2);
            g.text('σx σp = ' + (sg * (1 / (2 * sg))).toFixed(2), 640, 562, { font: 'mono', size: 20, color: c.fg2, align: 'center', alpha: g.alpha(s, 2) });
            g.tex('prod', '\\sigma_p = \\dfrac{\\hbar}{2\\sigma_x}', 640, 625, { size: 30, color: c.fg, alpha: a2 });
            g.text('units with ħ = 1', 1170, 640, { size: 17, color: c.fg3, align: 'right', alpha: aR });
          }
        },
        say: [
          'The most important example is a Gaussian packet of width sigma x, centered at zero, on the left.',
          'Its momentum-space wave function, computed in Lesson M5.3 by completing the square, is again a Gaussian, on the right.',
          'Watch the widths as the packet breathes. When it narrows in x, it widens in p. Their product never changes: sigma p is h bar over two sigma x.',
          'That is the uncertainty relation of Lesson 1.12, read off the two curves. Give the packet a mean momentum p nought, and the right-hand curve slides over to center on it.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The momentum of a particle in a box',
          draw(g, s) {
            const c = g.c;
            let n = 1;
            const t4 = since(s, 4);
            if (t4 >= 0) n = Math.min(5, 2 + Math.floor(t4 / 2.2));
            const L = g.frame(90, 230, 330, 200, [-0.12, 1.12], [-1.8, 1.8]);
            g.rect(L.X(-0.12), L.y, L.X(0) - L.X(-0.12), L.h, { fill: c.potential, alpha: 0.6 });
            g.rect(L.X(1), L.y, L.X(1.12) - L.X(1), L.h, { fill: c.potential, alpha: 0.6 });
            g.line(L.X(0), L.Y(0), L.X(1), L.Y(0), { color: c.axis, width: 1.5 });
            g.fn(L, x => Math.SQRT2 * Math.sin(n * PI * x), { from: 0, to: 1, color: c.purple, width: 3 });
            g.tex('psin', '\\psi_' + n + '(x)', L.x + L.w / 2, L.y - 26, { size: 28, color: c.purple });
            g.text('0', L.X(0), L.Y(-1.8) + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center' });
            g.text('a', L.X(1), L.Y(-1.8) + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center' });
            const F = g.frame(520, 200, 680, 370, [-24, 24], [0, 0.145]);
            g.grid(F, { yticks: [0], xticks: [-6 * PI, -4 * PI, -2 * PI, 0, 2 * PI, 4 * PI, 6 * PI], fmtX: g.P.fmtPi(1), font: 16 });
            g.text('p, in units of ħ/a', F.x + F.w / 2, F.y + F.h + 44, { size: 19, color: c.fg2, align: 'center' });
            const aN = 1 - g.alpha(s, 2, 0.8);
            const naiveA = s.cue >= 1 ? 1 : 0.85;
            [-1, 1].forEach(sgn => g.vline(F, sgn * n * PI, { color: c.gold, width: s.cue === 1 ? 3 : 2, alpha: 0.85 * Math.max(0.35, aN) * naiveA }));
            g.tex('naive', '\\pm\\,n\\pi\\hbar/a', F.X(n * PI) + 12, F.y + 16, { size: 24, color: c.gold, anchor: 'w' });
            if (s.cue >= 2) {
              const up = s.cue === 2 ? easeIO(since(s, 2) / 1.6) : 1;
              g.fn(F, p => boxMomDens(n, p), { color: c.sky, width: 3, fill: true, fillAlpha: 0.28, n: 900, upto: up });
              g.tex('phil', '\\abs{\\Phi_' + n + '(p)}^2', F.x + 8, F.y + 18, { size: 28, color: c.sky, anchor: 'w' });
            }
            const a5 = g.alpha(s, 5);
            if (a5 > 0 && n >= 2) {
              const y = F.Y(0.5 * boxMomDens(n, n * PI + 1e-6)), x0 = F.X(n * PI - PI), x1 = F.X(n * PI + PI);
              g.arrow(F.X(n * PI), y, x1, y, { color: c.coral, width: 2.5, head: 11, alpha: a5 });
              g.arrow(F.X(n * PI), y, x0, y, { color: c.coral, width: 2.5, head: 11, alpha: a5 });
              g.md('wd', 'about $h/a$ wide', x0 - 12, y, { size: 21, color: c.coral, anchor: 'e', alpha: a5 });
            }
            const cap = s.cue >= 4 ? 'Higher states: humps near $\\pm n\\pi\\hbar/a$, with a width set by the box' : s.cue >= 3 ? 'Ground state: one broad hump, centered on zero' : s.cue >= 2 ? 'A wave cut off at the walls holds a band of momenta' : 'A guess: only $p = \\pm\\pi\\hbar/a$, each half the time';
            g.md('cap', cap, 640, 655, { size: 23, color: c.fg2 });
          }
        },
        say: [
          'Now a surprise. The ground state of the infinite well is a sine, and a sine is the sum of two plane waves, with momenta plus and minus pi h bar over a.',
          'So you might expect a momentum measurement to give just those two values, each half the time.'
        ],
        ask: {
          q: 'The ground state of the infinite well is $\\sqrt{2/a}\\,\\sin(\\pi x/a)$ inside the box and zero outside. Which momentum values are most likely?',
          choices: ['Exactly $\\pm\\pi\\hbar/a$, each half the time', 'Values near $\\pm\\pi\\hbar/a$, and never near zero', 'Values near zero, at the top of one broad distribution', 'Exactly $p = 0$'],
          answer: 2,
          explain: 'The sine is cut off at the walls. A wave that stops contains a broad band of momenta, and for $n = 1$ the bands around $+\\pi\\hbar/a$ and $-\\pi\\hbar/a$ overlap into one hump centered at $p = 0$. About 70 percent of measurements give $\\abs{p} < \\pi\\hbar/a$.'
        }
      },
      {
        say: [
          'But the sine lives only inside the box. A wave cut off at the walls is not a plane wave, and it contains a whole band of momenta.',
          'For the ground state, the bands around plus and minus pi h bar over a overlap and merge into one broad hump, peaked at zero.',
          'For higher states, two humps appear near plus and minus n pi h bar over a. Their width is set by the box, so as n grows they separate.',
          'In words: confining a particle to a box of width a spreads its momentum over a band about h over a wide.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Momentum eigenfunctions are plane waves $f_p = e^{ipx/\\hbar}/\\sqrt{2\\pi\\hbar}$; position eigenfunctions are $\\delta(x - x_0)$. Neither is normalizable; both are delta normalized.',
            'The wave function is the list of components along position eigenstates: $\\braket{x}{\\Psi} = \\Psi(x)$.',
            'The components along momentum eigenstates form $\\Phi(p)$, the Fourier transform of $\\Psi$. Momentum probabilities are areas under $\\abs{\\Phi(p)}^2$.',
            'Narrow in $x$ means broad in $p$: a Gaussian has $\\sigma_p = \\hbar/2\\sigma_x$, and a box of width $a$ spreads momenta over about $h/a$.'
          ]
        },
        say: [
          'To recap.',
          'Momentum eigenfunctions are plane waves, and position eigenfunctions are delta functions. Neither can be normalized; both are delta normalized.',
          'The familiar wave function is the list of components along the position eigenstates.',
          'The components along the momentum eigenstates form Phi, the Fourier transform of Psi, whose absolute square gives momentum probabilities.',
          'And narrow in one space means broad in the other. The next lesson turns that into an inequality for any two observables.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3bMomentum', title: 'Position space and momentum space',
        config: { state: 'gauss', sigma: 1, p0: 0, wc: 0, ww: 0.5 },
        intro: 'Choose a wave function and see its momentum-space partner $\\abs{\\Phi(p)}^2$ below it. Units: $\\hbar = 1$, so $\\sigma_x\\sigma_p \\ge 0.5$. The gold window shades a range of momenta, and its probability is the shaded area. The readouts give $\\sigma_x$, $\\sigma_p$, and their product.',
        tasks: [
          'With the **Gaussian packet** at width $\\sigma = 1$, predict $\\sigma_p$ and the window probability for $\\abs{p} < 0.5$, which is one standard deviation. Check both. Then change the width and confirm that $\\sigma_x\\sigma_p$ stays at $0.5$.',
          'Still with the Gaussian, set the mean momentum to $p_0 = 2$. Predict what changes in each panel. What happens to the phase colors in the top panel?',
          'Choose **Two humps** with $d = 2.5$. Predict where the momentum density vanishes, using $\\cos(pd) = 0$. Then move the humps apart and watch the stripes crowd together.',
          'Choose **Particle in a box** with $n = 1$. Set the window to $\\abs{p} < \\pi/4$, which is $\\abs{p} < \\pi\\hbar/a$ for this box of width $a = 4$, and read the probability. Then try $n = 4$: where are the humps, and roughly how wide is each?',
          'Choose **Released from a wall**. Set the window to $\\abs{p} < \\kappa$ and check that the probability is exactly $0.5$. Now widen it to $\\abs{p} < 10\\kappa$. Why does $\\sigma_p$ read $\\infty$?'
        ]
      },
      {
        sim: 'measure', title: 'Measuring momentum in a box',
        config: { state: 'ground', obs: 'p', states: ['ground', 'second', 'two'] },
        intro: 'Repeated momentum measurements, each on a freshly prepared particle in the infinite well. Units: $\\hbar = m = 1$ and width $a = 1$, so the naive momenta are $\\pm n\\pi$. The purple histogram of results grows toward the predicted density $\\abs{\\Phi(p)}^2$ in gold.',
        tasks: [
          'With $\\psi_1$ and **Momentum** selected, predict the shape of the histogram before it fills in: one hump or two? Let it run and compare.',
          'Switch to $\\psi_2$ and predict where the humps will be. Compare the sample spread with the predicted spread, $\\sigma_p = 2\\pi$.',
          'Choose $(\\psi_1 + \\psi_2)/\\sqrt2$ and move the measurement time $t$. Does the momentum distribution change with time? Compare with what happens to the energy distribution.'
        ]
      }
    ],
    examples: [
      {
        title: 'Two humps in position, stripes in momentum',
        prompt: 'An electron is prepared in an equal superposition of two Gaussian packets at rest, each of width $\\sigma = 0.10\\ \\text{nm}$, centered at $x = \\pm d$ with $d = 0.50\\ \\text{nm}$: $\\Psi(x) = N\\big[G(x - d) + G(x + d)\\big]$ with $G(x) = (2\\pi\\sigma^2)^{-1/4}e^{-x^2/4\\sigma^2}$. Find $\\abs{\\Phi(p)}^2$, the smallest momentum a measurement can never give, and the spacing of the stripes. Use $\\hbar c = 197.3\\ \\text{eV·nm}$.',
        steps: [
          '**Shift one packet.** For $G(x - d)$, substitute $u = x - d$: $\\dfrac{1}{\\sqrt{2\\pi\\hbar}}\\displaystyle\\int e^{-ipx/\\hbar}G(x - d)\\,\\dd x = e^{-ipd/\\hbar}\\,\\dfrac{1}{\\sqrt{2\\pi\\hbar}}\\displaystyle\\int e^{-ipu/\\hbar}G(u)\\,\\dd u = e^{-ipd/\\hbar}\\,\\Phi_G(p)$.',
          '**Shift the other.** In the same way, $G(x + d)$ has transform $e^{+ipd/\\hbar}\\,\\Phi_G(p)$. A shift in $x$ multiplies $\\Phi$ by a phase and leaves $\\abs{\\Phi}^2$ alone.',
          '**Add.** $\\Phi(p) = N\\,\\Phi_G(p)\\big(e^{-ipd/\\hbar} + e^{ipd/\\hbar}\\big) = 2N\\cos(pd/\\hbar)\\,\\Phi_G(p)$, using $e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$.',
          '**Square.** $\\abs{\\Phi(p)}^2 = 4N^2\\cos^2(pd/\\hbar)\\,\\abs{\\Phi_G(p)}^2$: the broad Gaussian envelope of one packet, with $\\sigma_p = \\hbar/2\\sigma$, cut into stripes by $\\cos^2$.',
          '**The first zero.** $\\cos(pd/\\hbar) = 0$ first when $pd/\\hbar = \\pi/2$, so $pc = \\dfrac{\\pi\\hbar c}{2d} = \\dfrac{\\pi(197.3\\ \\text{eV·nm})}{1.00\\ \\text{nm}} = 620\\ \\text{eV}$. No measurement ever gives $p = 620\\ \\text{eV}/c$.',
          '**The spacing.** Neighboring zeros are $\\pi\\hbar/d$ apart: $\\Delta p\\,c = \\pi(197.3)/(0.50)\\ \\text{eV} = 1240\\ \\text{eV}$. Since $\\pi\\hbar/d = h/2d$, the spacing is $h$ divided by the distance $2d$ between the humps.',
          '**The envelope and $N$.** $\\sigma_pc = \\hbar c/2\\sigma = 987\\ \\text{eV}$, so a few stripes fit under the envelope. The packets barely overlap, $\\braket{G_-}{G_+} = e^{-d^2/2\\sigma^2} = e^{-12.5} \\approx 4\\times10^{-6}$, so $N^2 = 1/\\big(2(1 + e^{-12.5})\\big)$ is $\\tfrac12$ to excellent accuracy.'
        ],
        takeaway: 'Two places in position make interference stripes in momentum, spaced by $h$ over the separation: the two-slit pattern of Lesson 1.1, seen from the other side of the Fourier transform. A shift in $x$ only multiplies $\\Phi(p)$ by a phase.'
      },
      {
        title: 'How often does a packet move backward?',
        prompt: 'An electron is in the Gaussian state $\\Psi(x) = (2\\pi\\sigma^2)^{-1/4}e^{-x^2/4\\sigma^2}e^{ip_0x/\\hbar}$ with $\\sigma = 0.50\\ \\text{nm}$ and $p_0 = \\hbar k_0$, $k_0 = 2.0\\ \\text{nm}^{-1}$. Find $\\Phi(p)$, the momentum spread $\\sigma_p$, the probability that a measurement finds $p < 0$, and the mean kinetic energy. Use $\\hbar c = 197.3\\ \\text{eV·nm}$ and $m_ec^2 = 0.511\\ \\text{MeV}$.',
        steps: [
          '**Write the transform.** $\\Phi(p) = \\dfrac{(2\\pi\\sigma^2)^{-1/4}}{\\sqrt{2\\pi\\hbar}}\\displaystyle\\int e^{-x^2/4\\sigma^2 - i(p - p_0)x/\\hbar}\\,\\dd x$: the two exponentials in $x$ combine.',
          '**Use the Gaussian integral (M5.4).** $\\int e^{-\\alpha x^2 - i\\beta x}\\,\\dd x = \\sqrt{\\pi/\\alpha}\\;e^{-\\beta^2/4\\alpha}$ with $\\alpha = 1/4\\sigma^2$ and $\\beta = (p - p_0)/\\hbar$ gives $\\sqrt{4\\pi\\sigma^2}\\;e^{-\\sigma^2(p - p_0)^2/\\hbar^2}$.',
          '**Collect the constants.** $\\Phi(p) = \\Big(\\dfrac{2\\sigma^2}{\\pi\\hbar^2}\\Big)^{1/4} e^{-\\sigma^2(p - p_0)^2/\\hbar^2}$.',
          '**Read off the spread.** $\\abs{\\Phi}^2 \\propto e^{-2\\sigma^2(p - p_0)^2/\\hbar^2} = e^{-(p - p_0)^2/2\\sigma_p^2}$ with $\\sigma_p = \\hbar/2\\sigma$. Here $\\sigma_pc = 197.3/1.0\\ \\text{eV} = 197.3\\ \\text{eV}$ and $p_0c = \\hbar c\\,k_0 = 394.6\\ \\text{eV}$, so $p_0 = 2.0\\,\\sigma_p$.',
          '**Probability of $p < 0$.** That is the area of a normal curve more than two standard deviations below its center: $P = 0.023$, about one electron in forty-four.',
          '**Mean kinetic energy.** $\\expval{p^2} = p_0^2 + \\sigma_p^2$, so $\\expval{K} = \\dfrac{(p_0c)^2 + (\\sigma_pc)^2}{2m_ec^2} = \\dfrac{(1.557 + 0.389)\\times 10^5\\ \\text{eV}^2}{1.022\\times10^6\\ \\text{eV}} = 0.19\\ \\text{eV}$.',
          '**Interpretation.** Although $\\expval{p} = p_0 > 0$, a few identically prepared electrons are found moving backward. The spread in momentum adds a quarter to the kinetic energy $p_0^2/2m$ of the central momentum.'
        ],
        takeaway: 'The momentum distribution is the squared Fourier transform of the wave function. For a Gaussian it is again Gaussian, with $\\sigma_p = \\hbar/2\\sigma_x$, so momentum probabilities become areas under a normal curve.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Eigenfunctions',
        prompt: 'Which function is an eigenfunction of $\\op p = -i\\hbar\\,\\dv{}{x}$ with eigenvalue $-3\\hbar/b$, where $b$ is a positive length?',
        choices: ['$e^{3ix/b}$', '$e^{-3ix/b}$', '$\\cos(3x/b)$', '$e^{-3x/b}$'],
        answer: 1,
        why: ['$-i\\hbar\\cdot(3i/b) = +3\\hbar/b$: the right kind of function, with the opposite sign.', 'Correct: $-i\\hbar\\cdot(-3i/b) = -3\\hbar/b$.', 'A cosine is half $e^{3ix/b}$ and half $e^{-3ix/b}$, two different eigenvalues, so the operator does not return a multiple of $\\cos(3x/b)$.', 'The operator gives $-i\\hbar(-3/b) = 3i\\hbar/b$, which is imaginary, and the function blows up as $x \\to -\\infty$.'],
        hints: ['Apply the operator to each choice and see what multiplies the original function.'],
        solution: '$\\op p\\,e^{-3ix/b} = -i\\hbar\\cdot\\big(-\\tfrac{3i}{b}\\big)e^{-3ix/b} = -\\tfrac{3\\hbar}{b}\\,e^{-3ix/b}$, since $(-i)(-3i) = 3i^2 = -3$. The eigenvalue is $-3\\hbar/b$: a plane wave moving to the left.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'A particle at one point',
        prompt: 'Imagine a particle prepared exactly at $x_0$, in the position eigenstate $\\delta(x - x_0)$. (This is an idealization: it cannot be normalized.) What would a momentum measurement give?',
        choices: ['$p = 0$, because the particle is not moving', 'Every momentum equally likely: $\\abs{\\Phi(p)}^2$ is the same for all $p$', 'Momenta near $h/x_0$', 'Only $p = \\pm\\hbar/x_0$'],
        answer: 1,
        why: ['Being at one point says nothing about motion. In fact it requires every momentum.', 'Correct. Sifting gives $\\Phi(p) = e^{-ipx_0/\\hbar}/\\sqrt{2\\pi\\hbar}$, with constant magnitude.', 'The position $x_0$ only sets a phase in $\\Phi(p)$; it cannot set a momentum scale.', 'There is no reason for two special values: compute $\\Phi(p)$ and look.'],
        hints: ['Compute $\\Phi(p) = \\int f_p^*(x)\\,\\delta(x - x_0)\\,\\dd x$ by sifting.'],
        solution: 'Sifting gives $\\Phi(p) = f_p^*(x_0) = e^{-ipx_0/\\hbar}/\\sqrt{2\\pi\\hbar}$, so $\\abs{\\Phi(p)}^2 = 1/(2\\pi\\hbar)$ for every $p$. A perfectly sharp position means a completely spread momentum, the opposite extreme from a plane wave. Both are limits of real states rather than states themselves.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Reading |Φ|²',
        prompt: 'A particle has the momentum-space wave function $\\Phi(p) = 1/\\sqrt{2P}$ for $-P < p < P$ and $\\Phi(p) = 0$ otherwise, where $P$ is a fixed momentum. What is the probability that a momentum measurement gives a value between $0$ and $P/2$?',
        answer: 0.25, tol: 0.01,
        hints: ['A probability is the area under $\\abs{\\Phi(p)}^2$ over the range.'],
        solution: 'Here $\\abs{\\Phi}^2 = 1/(2P)$ on the interval, so $P(0 < p < P/2) = \\int_0^{P/2}\\frac{\\dd p}{2P} = \\frac{P/2}{2P} = \\frac14$. Check: the total area is $2P\\cdot\\frac{1}{2P} = 1$, so $\\Phi$ is normalized.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Fast electrons in a packet',
        prompt: 'An electron is in a Gaussian packet with $\\expval{p} = 0$ and $\\sigma_x = 0.197\\ \\text{nm}$. What fraction of momentum measurements give $\\abs{p} > 1.00\\ \\text{keV}/c$? Use $\\hbar c = 197.3\\ \\text{eV·nm}$, and the 68, 95, 99.7 rule or a normal table.',
        answer: 0.0458, tolAbs: 0.006,
        hints: ['First find $\\sigma_pc = \\hbar c/2\\sigma_x$ in eV.', 'How many standard deviations from the center is $1.00$ keV?'],
        solution: '$\\sigma_pc = \\hbar c/2\\sigma_x = 197.3/0.394\\ \\text{eV} = 501\\ \\text{eV}$, so $1.00\\ \\text{keV}/c$ is $2.0\\,\\sigma_p$ from the center. A normal distribution puts about $4.6$ percent of its area more than two standard deviations out, on the two sides together (the 95 percent rule gives 5 percent). So roughly one measurement in twenty-two finds $\\abs{p} > 1$ keV$/c$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Released from a wall',
        prompt: 'A particle that has just been released from a wall at $x = 0$ has $\\Psi(x) = \\sqrt{2\\kappa}\\,e^{-\\kappa x}$ for $x > 0$ and $\\Psi(x) = 0$ for $x < 0$. Find $\\abs{\\Phi(p)}^2$, then the probability that a momentum measurement gives $\\abs{p} < \\hbar\\kappa$.',
        answer: 0.5, tol: 0.01,
        hints: ['$\\Phi(p) = \\dfrac{\\sqrt{2\\kappa}}{\\sqrt{2\\pi\\hbar}}\\displaystyle\\int_0^\\infty e^{-(\\kappa + ip/\\hbar)x}\\,\\dd x$, and $\\int_0^\\infty e^{-cx}\\,\\dd x = 1/c$ when the real part of $c$ is positive.', 'You should find $\\abs{\\Phi(p)}^2 = \\dfrac{\\kappa}{\\pi\\hbar\\,(\\kappa^2 + p^2/\\hbar^2)}$. Substitute $u = p/\\hbar\\kappa$ and use $\\int \\dd u/(1 + u^2) = \\arctan u$.'],
        solution: '$\\Phi(p) = \\dfrac{\\sqrt{2\\kappa}}{\\sqrt{2\\pi\\hbar}}\\cdot\\dfrac{1}{\\kappa + ip/\\hbar}$, so $\\abs{\\Phi(p)}^2 = \\dfrac{2\\kappa}{2\\pi\\hbar}\\cdot\\dfrac{1}{\\kappa^2 + p^2/\\hbar^2}$. With $u = p/\\hbar\\kappa$ and $\\dd p = \\hbar\\kappa\\,\\dd u$, the density becomes $\\frac{1}{\\pi}\\frac{\\dd u}{1 + u^2}$, and $P(\\abs{p} < \\hbar\\kappa) = \\frac{1}{\\pi}\\big[\\arctan u\\big]_{-1}^{1} = \\frac1\\pi\\cdot\\frac\\pi2 = \\frac12$. Check: over all $u$ the same integral gives $\\frac{1}{\\pi}\\cdot\\pi = 1$. This bell-shaped curve, a Lorentzian, has much heavier tails than a Gaussian.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'Plane waves',
        prompt: 'Which statements about $f_p(x) = e^{ipx/\\hbar}/\\sqrt{2\\pi\\hbar}$ are true? Select all that apply.',
        choices: ['$\\abs{f_p(x)}^2 = 1/(2\\pi\\hbar)$ at every $x$', "$\\braket{f_p}{f_{p'}} = 0$ when $p \\ne p'$", '$f_p$ becomes normalized if the constant is chosen differently', 'A particle can be prepared in exactly the state $f_p$', 'Any normalized $\\Psi(x)$ can be written as $\\int \\Phi(p)\\,f_p(x)\\,\\dd p$'],
        answer: [0, 1, 4],
        hints: ['Which of these depend on the integral of $\\abs{f_p}^2$ being finite?'],
        solution: 'The magnitude of $e^{ipx/\\hbar}$ is one, so $\\abs{f_p}^2 = 1/(2\\pi\\hbar)$ everywhere (true). Delta normalization gives $\\braket{f_p}{f_{p\'}} = \\delta(p - p\') = 0$ for $p \\ne p\'$ (true). No constant fixes an infinite integral (false), so $f_p$ is not a possible state and no particle is ever exactly in it (false). The inverse Fourier transform writes every normalized $\\Psi$ as a superposition of plane waves with weights $\\Phi(p)$ (true).'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Heavy tails',
        prompt: 'For the state released from a wall in Problem 5, what is the probability that a momentum measurement gives $\\abs{p} > 10\\,\\hbar\\kappa$? Then explain why $\\expval{p^2}$ is infinite for this state, and which feature of $\\Psi(x)$ causes it.',
        answer: 0.0635, tol: 0.02,
        hints: ['With the same substitution, $P = 1 - \\frac{2}{\\pi}\\arctan 10$.', 'For large $\\abs{p}$, what does $p^2\\abs{\\Phi(p)}^2$ tend to?'],
        solution: '$P(\\abs{p} > 10\\hbar\\kappa) = 1 - \\frac1\\pi\\big[\\arctan u\\big]_{-10}^{10} = 1 - \\frac2\\pi\\arctan 10 = 1 - 0.9365 = 0.0635$: about six percent of measurements land beyond ten times $\\hbar\\kappa$. For large $\\abs{p}$, $p^2\\abs{\\Phi}^2 = \\dfrac{\\kappa p^2}{\\pi\\hbar(\\kappa^2 + p^2/\\hbar^2)} \\to \\dfrac{\\hbar\\kappa}{\\pi}$, a constant, and a constant integrated over an infinite range diverges. So $\\expval{p^2} = \\infty$ and $\\sigma_p = \\infty$. The cause is the jump of $\\Psi$ at the wall: a sudden step needs plane waves of arbitrarily large momentum, just as a jump in the well needed arbitrarily high energies in Lesson 2.6.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Real wave functions',
        prompt: 'Show that when $\\Psi(x)$ is real, $\\Phi(-p) = \\Phi(p)^*$. Conclude that the momentum distribution is symmetric about $p = 0$, and that $\\expval{p} = 0$, as Lesson 1.9 found in position space.',
        hints: ['Write out $\\Phi(-p)$, then take the complex conjugate of $\\Phi(p)$. Where does $i$ appear?', 'If $\\abs{\\Phi}^2$ is even, what is the integral of $p\\abs{\\Phi}^2$?'],
        solution: 'Replacing $p$ by $-p$ gives $\\Phi(-p) = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int e^{+ipx/\\hbar}\\,\\Psi(x)\\,\\dd x$. Conjugating $\\Phi(p)$ conjugates both the exponential and $\\Psi$: $\\Phi(p)^* = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int e^{+ipx/\\hbar}\\,\\Psi^*(x)\\,\\dd x$. When $\\Psi^* = \\Psi$, the two expressions are the same. Then $\\abs{\\Phi(-p)}^2 = \\abs{\\Phi(p)}^2$, so the distribution is an even function of $p$, and $\\expval{p} = \\int p\\,\\abs{\\Phi(p)}^2\\,\\dd p$ is the integral of an odd function, zero whenever it converges. A real wave function is an equal mix of left-moving and right-moving parts. To make a packet move, $\\Psi$ must carry a phase such as $e^{ip_0x/\\hbar}$.'
      }
    ],
    keyIdeas: [
      'The momentum operator has eigenfunctions $f_p(x) = e^{ipx/\\hbar}/\\sqrt{2\\pi\\hbar}$ for every real $p$, a continuous spectrum. They cannot be normalized, but $\\braket{f_p}{f_{p\'}} = \\delta(p - p\')$.',
      'The position operator has eigenfunctions $\\delta(x - x_0)$. The component of a state along one of them is $\\braket{x_0}{\\Psi} = \\Psi(x_0)$: the wave function is the list of position components.',
      'The momentum-space wave function $\\Phi(p) = \\braket{f_p}{\\Psi}$ is the Fourier transform of $\\Psi$. Momentum probabilities are areas under $\\abs{\\Phi(p)}^2$, whose total area is one.',
      'Narrow in $x$ means broad in $p$: a Gaussian has $\\sigma_p = \\hbar/2\\sigma_x$, a box of width $a$ spreads momenta over about $h/a$, and a jump in $\\Psi$ makes $\\sigma_p$ infinite.'
    ],
    equations: [
      { label: 'Momentum eigenfunctions', tex: "f_p(x) = \\frac{e^{ipx/\\hbar}}{\\sqrt{2\\pi\\hbar}}, \\qquad \\braket{f_p}{f_{p'}} = \\delta(p - p')" },
      { label: 'Position eigenfunctions', tex: 'g_{x_0}(x) = \\delta(x - x_0), \\qquad \\braket{x}{\\Psi} = \\Psi(x)' },
      { label: 'Momentum-space wave function', tex: '\\Phi(p) = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int e^{-ipx/\\hbar}\\,\\Psi(x)\\,\\dd x' },
      { label: 'Momentum probability', tex: 'P\\big(p \\text{ in } [p, p + \\dd p]\\big) = \\abs{\\Phi(p)}^2\\,\\dd p' },
      { label: 'Gaussian widths', tex: '\\sigma_p = \\frac{\\hbar}{2\\sigma_x}' }
    ],
    terms: [
      { term: 'Continuous spectrum', def: 'A set of eigenvalues that fills an interval, such as every real momentum. Probabilities for it are densities, and sums over outcomes become integrals.' },
      { term: 'Delta normalization', def: 'Orthonormality for a continuous spectrum, $\\braket{f_p}{f_{p\'}} = \\delta(p - p\')$, used when eigenfunctions cannot be normalized.' },
      { term: 'Plane wave', def: 'The momentum eigenfunction $e^{ipx/\\hbar}/\\sqrt{2\\pi\\hbar}$: a wave of one momentum, spread evenly over all space.' },
      { term: 'Position eigenstate', def: 'The delta function $\\delta(x - x_0)$, describing a particle exactly at $x_0$. Like a plane wave, it is a limit of real states, not a state.' },
      { term: 'Momentum-space wave function', def: '$\\Phi(p) = \\braket{f_p}{\\Psi}$, the Fourier transform of $\\Psi(x)$. Its squared magnitude is the momentum probability density.' }
    ],
    further: [
      'Lesson 3.8 turns the trade-off between the widths in $x$ and $p$ into an inequality that holds for any pair of observables.',
      'Plane waves and delta functions lie outside the space of normalizable states. Mathematicians make them precise with rigged Hilbert spaces; this course treats them, as physicists usually do, as limits of normalizable states.'
    ]
  });

  // =====================================================================================
  // 3.8  The general uncertainty principle
  // =====================================================================================
  QM.lesson({
    id: 'q3l8',
    title: 'The general uncertainty principle',
    hook: 'Two observables that do not commute cannot both be sharp, and their commutator sets the bound.',
    objectives: [
      'Derive the Robertson relation $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}$ from the Schwarz inequality, naming each step.',
      'Use $\\comm{\\op x}{\\op p} = i\\hbar$ to recover $\\sigma_x\\sigma_p \\ge \\hbar/2$, and show that only Gaussians reach the bound.',
      'Explain why, for most pairs of observables, the bound depends on the state and can vanish.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.8', title: 'The general uncertainty principle', sub: 'From the Schwarz inequality to a bound for any two observables' },
        say: ['Lesson 1.12 met the uncertainty principle for position and momentum, as a fact about Fourier transforms.', 'This lesson proves a version for any two observables, using only the Schwarz inequality. It is the longest piece of algebra in this unit, so we take it in small steps.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Each spread is the length of a vector', 'The Schwarz inequality bounds the product of two lengths', 'A complex number is at least as big as its imaginary part', 'The commutator appears: the Robertson relation', 'Position and momentum, the states that reach the bound, and a bound that depends on the state'] },
        say: ['Here is the plan.', 'First we write each spread as the length of a vector built from the state.', 'The Schwarz inequality from Lesson 3.1 then bounds the product of the two lengths.', 'Next, a fact about complex numbers lets us keep just an imaginary part.', 'That imaginary part turns out to be a commutator, and we have the general uncertainty principle.', 'Finally we apply it to position and momentum, find the states that reach the bound, and meet a bound that changes from state to state.'],
        hold: 1
      },
      {
        section: 'The derivation',
        show: {
          type: 'eq', title: 'Step 1: a spread is a length', size: 'sm',
          lines: [
            { tex: '\\sigma_A^2 = \\expval{(\\op A - \\expval{A})^2} = \\braket{\\Psi}{(\\op A - \\expval{A})(\\op A - \\expval{A})\\,\\Psi}', note: 'the variance as an expectation value (Lesson 1.8)', at: 0 },
            { tex: '= \\braket{(\\op A - \\expval{A})\\Psi}{(\\op A - \\expval{A})\\Psi}', note: 'move one factor across: $\\op A - \\expval{A}$ is Hermitian (Lesson 3.4)', at: 1 },
            { tex: '\\ket{f} \\equiv (\\op A - \\expval{A})\\ket{\\Psi} \\quad\\Longrightarrow\\quad \\sigma_A^2 = \\braket{f}{f}', at: 2, box: true },
            { tex: '\\ket{g} \\equiv (\\op B - \\expval{B})\\ket{\\Psi} \\quad\\Longrightarrow\\quad \\sigma_B^2 = \\braket{g}{g}', at: 3 }
          ]
        },
        say: [
          'Pick two observables, A and B, and a state Psi. The variance of A is the expectation value of A minus its mean, squared. Written as a bracket, that operator appears twice.',
          'Move one of the two factors across to the left side of the bracket. That is allowed because A minus a real number is still Hermitian, as Lesson 3.4 showed.',
          'Now both sides of the bracket hold the same vector. Call it f: A minus its mean, acting on Psi. The variance of A is the squared length of f.',
          'Do the same for B, and call that vector g. The variance of B is the squared length of g.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Step 2: the Schwarz inequality',
          draw(g, s) {
            const c = g.c, O = [300, 500], Lf = 250, Lg = 185, af = 0.2;
            const wob = t => 1.05 + 0.45 * Math.sin(0.7 * t);
            const t1 = since(s, 1);
            const th = t1 < 0 ? wob(s.T) : wob(s.cues[1]) * (1 - easeIO(t1 / 2.2));
            const ag = af + th, ca = Math.cos(af), sa = Math.sin(af);
            const fx = O[0] + Lf * ca, fy = O[1] - Lf * sa, gx = O[0] + Lg * Math.cos(ag), gy = O[1] - Lg * Math.sin(ag);
            g.line(O[0] - 70 * ca, O[1] + 70 * sa, O[0] + 340 * ca, O[1] - 340 * sa, { color: c.grid, width: 1.5 });
            const pr = Lg * Math.cos(th), px = O[0] + pr * ca, py = O[1] - pr * sa;
            g.line(gx, gy, px, py, { color: c.fg3, width: 1.5 });
            g.arrow(O[0], O[1], fx, fy, { color: c.purple, width: 4, head: 16 });
            g.line(O[0], O[1], px, py, { color: c.gold, width: 9, alpha: 0.8 });
            g.arrow(O[0], O[1], gx, gy, { color: c.teal, width: 4, head: 16 });
            g.tex('fl', 'f', fx + 18, fy + 4, { size: 30, color: c.purple });
            g.tex('gl', 'g', gx - 6, gy - 24, { size: 30, color: c.teal });
            g.text('projection of g along f', O[0] + 40, O[1] + 48, { size: 18, color: c.gold });
            const X0 = 720, W = 420;
            g.text('length of f times length of g', X0, 215, { size: 20, color: c.fg2 });
            g.rect(X0, 235, W, 26, { fill: c.purple, alpha: 0.85 });
            g.text('size of the inner product of f and g', X0, 300, { size: 20, color: c.fg2 });
            g.rect(X0, 320, W * Math.abs(Math.cos(th)), 26, { fill: c.gold });
            g.tex('sch', '\\abs{\\braket{f}{g}} \\ \\le\\ \\norm{f}\\,\\norm{g}', X0 + W / 2, 405, { size: 32 });
            g.md('eqc', 'equal only when $g$ is a multiple of $f$', X0 + W / 2, 460, { size: 22, color: c.fg2, alpha: g.alpha(s, 1) });
            g.tex('res', '\\sigma_A^2\\,\\sigma_B^2 \\ \\ge\\ \\abs{z}^2, \\qquad z \\equiv \\braket{f}{g}', X0 + W / 2, 560, { size: 32, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: [
          'Recall the Schwarz inequality from Lesson 3.1. For real arrows, the size of the dot product is at most the product of the two lengths, because a cosine is never more than one.',
          'The same holds for complex vectors, with the inner product in place of the dot product. Equality needs the two vectors to be parallel: one a multiple of the other.',
          'Apply it to f and g. The product of the two variances is at least the squared magnitude of one complex number, z, the bracket of f with g.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 3: keep only the imaginary part',
          lines: [
            { tex: '\\abs{z}^2 = (\\operatorname{Re} z)^2 + (\\operatorname{Im} z)^2 \\ \\ge\\ (\\operatorname{Im} z)^2', note: 'Pythagoras in the complex plane (M1.2)', at: 0 },
            { tex: 'z = a + ib, \\quad z - z^* = 2ib \\quad\\Longrightarrow\\quad \\operatorname{Im} z = \\frac{z - z^*}{2i}', note: 'subtract the conjugate', at: 1 },
            { tex: '\\sigma_A^2\\,\\sigma_B^2 \\ \\ge\\ \\Big(\\frac{z - z^*}{2i}\\Big)^2', at: 2, box: true }
          ]
        },
        say: [
          'Next, a fact about complex numbers from Part One. The squared magnitude of z is its real part squared plus its imaginary part squared, so it is at least the imaginary part squared.',
          'The imaginary part can be written without taking parts at all. If z is a plus i b, then z minus its conjugate is two i b, so b is z minus z star, over two i.',
          'So the product of the variances is at least this square. Dropping the real part may lose a little, but what is left will turn out to be simple.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 4: work out z', size: 'sm',
          lines: [
            { tex: 'z = \\braket{f}{g} = \\braket{(\\op A - \\expval{A})\\Psi}{(\\op B - \\expval{B})\\Psi}', note: 'write out $f$ and $g$', at: 0 },
            { tex: '= \\braket{\\Psi}{(\\op A - \\expval{A})(\\op B - \\expval{B})\\,\\Psi}', note: 'move $\\op A - \\expval{A}$ back across', at: 1 },
            { tex: '= \\expval{\\op A\\op B} - \\expval{A}\\expval{B} - \\expval{A}\\expval{B} + \\expval{A}\\expval{B}', note: 'expand into four terms; means are numbers and come out', at: 2 },
            { tex: 'z = \\expval{\\op A\\op B} - \\expval{A}\\expval{B}', at: 3, box: true }
          ]
        },
        say: [
          'Now work out z itself. Write out f and g inside the bracket.',
          'Move the first operator back across to the right side. Now the two operators act one after the other on Psi.',
          'Expand the product into four terms. The means are ordinary numbers, so they come out of the brackets, and the last three terms are each plus or minus the product of the two means.',
          'Two of them cancel. What is left is the expectation value of A times B, minus the product of the means.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 5: the commutator appears', size: 'sm',
          lines: [
            { tex: 'z^* = \\braket{g}{f} = \\expval{\\op B\\op A} - \\expval{A}\\expval{B}', note: 'the same steps, with $f$ and $g$ swapped', at: 0 },
            { tex: 'z - z^* = \\expval{\\op A\\op B} - \\expval{\\op B\\op A} = \\expval{\\comm{\\op A}{\\op B}}', note: 'the means cancel; $\\comm{\\op A}{\\op B} = \\op A\\op B - \\op B\\op A$ (M5.5)', at: 1 },
            { tex: '\\sigma_A^2\\,\\sigma_B^2 \\ \\ge\\ \\Big(\\frac{1}{2i}\\,\\expval{\\comm{\\op A}{\\op B}}\\Big)^2', note: 'the bracket is $\\operatorname{Im} z$, a real number', at: 2 },
            { tex: '\\sigma_A\\,\\sigma_B \\ \\ge\\ \\frac12\\,\\abs{\\expval{\\comm{\\op A}{\\op B}}}', note: 'the Robertson uncertainty relation', at: 3, box: true, size: 38 }
          ]
        },
        say: [
          'The conjugate of z is the bracket in the other order, g with f. The same steps give the expectation value of B times A, minus the same product of means.',
          'Subtract. The means cancel, leaving the expectation value of A B minus B A. That is the commutator of A and B, from Lesson M5.5.',
          'Put it into the inequality from step three. The number being squared is the imaginary part of z, so it is real.',
          'Take the square root of both sides. Sigma A times sigma B is at least half the magnitude of the expected commutator. This is the Robertson uncertainty relation.',
          'In words: if two observables fail to commute, and that failure has a nonzero average in the state, then they cannot both be sharp in that state.'
        ],
        hold: 1.5
      },
      {
        section: 'Position and momentum',
        show: {
          type: 'eq', title: 'Position and momentum',
          lines: [
            { tex: "\\comm{\\op x}{\\op p}\\,\\psi = x\\,\\big(\\!-i\\hbar\\,\\psi'\\big) - \\big(\\!-i\\hbar\\big)\\,(x\\psi)'", note: 'act on a test function $\\psi$', at: 0 },
            { tex: "= -i\\hbar\\,x\\psi' + i\\hbar\\,\\big(\\psi + x\\psi'\\big)", note: "product rule: $(x\\psi)' = \\psi + x\\psi'$", at: 1 },
            { tex: '= i\\hbar\\,\\psi \\quad\\Longrightarrow\\quad \\comm{\\op x}{\\op p} = i\\hbar', note: 'the canonical commutation relation', at: 2, box: true },
            { tex: '\\sigma_x\\,\\sigma_p \\ \\ge\\ \\tfrac12\\abs{i\\hbar} = \\frac{\\hbar}{2}', note: 'in every state', at: 3, box: true }
          ]
        },
        say: [
          'Apply it to position and momentum, acting on a test function psi. The first term is x times minus i h bar psi prime, and the second is minus i h bar times the derivative of x psi.',
          'The product rule turns the derivative of x psi into psi plus x psi prime. The two x psi prime terms cancel.',
          'Only i h bar psi survives, whatever psi is. So the commutator of x and p is the constant i h bar, as Lessons M5.5 and 2.8 found.',
          'Its expectation value is i h bar in every normalized state, so sigma x sigma p is at least h bar over two, always. Lesson 1.12 reached this through Fourier transforms; here it comes from algebra alone.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The proof in one picture',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const O = [450, 590], S = 330;
            const X = r => O[0] + r * S, Y = i => O[1] - i * S;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a3 = g.alpha(s, 3);
            ctx.save(); ctx.beginPath(); ctx.rect(72, 150, 1136, 505); ctx.clip();
            g.line(X(-1.1), Y(0), X(1.15), Y(0), { color: c.axis, width: 1.5 });
            g.line(X(0), Y(-0.2), X(0), Y(1.2), { color: c.axis, width: 1.5 });
            g.line(X(-1.1), Y(0.5), X(1.15), Y(0.5), { color: c.gold, width: 3, alpha: a0 });
            // cue 1: a twisted Gaussian (σ = 1, twist β) sits on its circle; cue 2: the twist is removed
            const t2 = since(s, 2);
            const beta = t2 < 0 ? 0.36 : 0.36 * (1 - easeIO(t2 / 3.5));
            const aT = s.cue >= 1 ? a1 * (1 - a3) : 0;
            if (aT > 0) {
              const re = 2 * beta, r = 0.5 * Math.sqrt(1 + 16 * beta * beta);
              g.circle(X(0), Y(0), r * S, { color: c.purple, width: 2.5, alpha: aT });
              g.line(X(0), Y(0), X(re), Y(0.5), { color: c.purple, width: 1.5, alpha: 0.6 * aT });
              if (s.cue <= 2) {
                g.dot(X(re), Y(0.5), { r: 9, color: c.fg, alpha: aT });
                g.tex('z1', 'z', X(re) + 18, Y(0.5) - 24, { size: 30, color: c.fg, alpha: aT });
                g.tex('r1', '\\sigma_x\\sigma_p = ' + r.toFixed(2) + '\\,\\hbar', X(0) - r * S * 0.7 - 10, Y(0) - r * S * 0.72 - 10, { size: 24, color: c.purple, alpha: aT, anchor: 'e' });
              }
            }
            if (s.cue >= 3) {
              g.circle(X(0), Y(0), 0.5 * S, { color: c.teal, width: 2, alpha: 0.75 * a3 });
              g.circle(X(0), Y(0), 0.5679 * S, { color: c.purple, width: 2.5, alpha: a3 });
              g.dot(X(0), Y(0.5), { r: 9, color: c.fg, alpha: a3 });
              g.tex('z2', 'z', X(0) + 22, Y(0.5) + 26, { size: 30, color: c.fg, alpha: a3 });
              g.tex('r2', '\\text{square well: } 0.57\\,\\hbar', X(-0.5679 * 0.72) - 14, Y(0.5679 * 0.7) - 6, { size: 24, color: c.purple, anchor: 'e', alpha: a3 });
              g.tex('r3', '\\text{Gaussian: } 0.50\\,\\hbar', X(0), Y(0.22), { size: 24, color: c.teal, alpha: a3 });
            }
            ctx.restore();
            g.text('Re z', X(1.15) + 10, Y(0), { font: 'mono', size: 17, color: c.fg3 });
            g.text('Im z', X(0) + 10, Y(1.2) + 4, { font: 'mono', size: 17, color: c.fg3 });
            const Rx = 1010;
            g.tex('t0', 'z = \\braket{f}{g}', Rx, 215, { size: 30, alpha: a0 });
            g.md('t1', 'gold line: $\\operatorname{Im} z = \\tfrac{1}{2i}\\expval{\\comm{\\op x}{\\op p}} = \\tfrac{\\hbar}{2}$', Rx, 285, { size: 23, color: c.gold, alpha: a0 });
            g.md('t2', 'purple circle: $\\abs{z} \\le \\sigma_x\\sigma_p$', Rx, 345, { size: 23, color: c.purple, alpha: a1 });
            g.md('t3', 'The circle can never be smaller than the line allows.', Rx, 420, { size: 23, color: c.fg2, width: 340, alpha: g.alpha(s, 2, 1.5) });
            g.md('t4', 'Equality: $z$ on the circle **and** on the imaginary axis.', Rx, 530, { size: 23, color: c.fg, width: 340, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Here is the argument as a picture. The number z is a point in the complex plane, and for position and momentum its imaginary part is fixed: z sits on the gold line, h bar over two up.',
          'Schwarz keeps z inside a circle of radius sigma x sigma p. Give a Gaussian a twist, an extra phase that grows like x squared, and z sits right on its circle, off to one side.',
          'Now remove the twist. The point z slides back along the gold line, and the circle shrinks until it just touches that line.',
          'That smallest circle has radius h bar over two. For the ground state of the square well, z sits on the line but strictly inside its circle, so that state does not reach the bound.',
          'Equality needs two things at once: z on the circle, which makes g a multiple of f, and z on the imaginary axis, which makes that multiple purely imaginary.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Which states reach the bound?',
          lines: [
            { tex: '\\ket{g} = c\\,\\ket{f}, \\qquad c = i a, \\ \\ a \\ \\text{real}', note: 'parallel, with a purely imaginary ratio', at: 0 },
            { tex: '\\Big(\\!-i\\hbar\\,\\dv{}{x} - \\expval{p}\\Big)\\psi = i a\\,\\big(x - \\expval{x}\\big)\\,\\psi', note: 'for $x$ and $p$: a first-order equation', at: 1 },
            { tex: "\\frac{\\psi'}{\\psi} = \\frac{i\\expval{p}}{\\hbar} - \\frac{a}{\\hbar}\\,\\big(x - \\expval{x}\\big)", note: 'multiply by $i/\\hbar$, then divide by $\\psi$', at: 2 },
            { tex: '\\psi(x) = C\\,e^{-a(x - \\expval{x})^2/2\\hbar}\\;e^{i\\expval{p}x/\\hbar}, \\qquad a > 0', note: 'integrate (M4.1); $a > 0$ to normalize', at: 3, box: true, size: 32 }
          ]
        },
        say: [
          'Which states reach the bound exactly? Equality needs g to be a multiple of f, and the multiple must be purely imaginary: i times a real number a.',
          'For position and momentum, that condition is a first-order differential equation for psi.',
          'Multiply both sides by i over h bar, then divide by psi. The left side becomes psi prime over psi, the derivative of the logarithm of psi.',
          'Integrate and exponentiate. The solution is a Gaussian times a plane wave, and a must be positive for psi to be normalizable. In words: Gaussians, and only Gaussians, reach the bound.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'table', title: 'How close do familiar shapes come?', size: 25,
          head: ['Wave function', '$\\sigma_x\\sigma_p/\\hbar$'],
          rows: [
            ['Gaussian', '$0.500$'],
            ['Hyperbolic secant, $\\operatorname{sech}(x/b)$', '$\\pi/6 \\approx 0.524$'],
            ['Tent: a straight rise and fall', '$\\sqrt{3/10} \\approx 0.548$'],
            ['Ground state of the infinite well', '$\\sqrt{\\pi^2/12 - 1/2} \\approx 0.568$'],
            ['Two-sided exponential, $e^{-\\abs{x}/b}$', '$1/\\sqrt{2} \\approx 0.707$'],
            ['First excited state of the oscillator', '$3/2$']
          ],
          at: [0, 1, 1, 1, 2, 2]
        },
        say: [
          'How close do other shapes come? The Gaussian sits exactly on the bound.',
          'A hyperbolic secant, a tent, and the ground state of the square well all land within fifteen percent of it.',
          'A two-sided exponential, with its sharp cusp, does worse, and the oscillator’s first excited state, with its node, sits three times above the bound. Cusps and nodes cost momentum spread.'
        ],
        ask: { q: 'A colleague reports a state with $\\sigma_x\\sigma_p = 0.45\\,\\hbar$. What do you conclude?', choices: ['It must be a squeezed Gaussian', 'It is possible for a state with a node', 'There is a mistake: no state goes below $\\hbar/2$', 'It is possible if $\\expval{p} \\ne 0$'], answer: 2, explain: 'The bound holds in every state, because $\\expval{\\comm{\\op x}{\\op p}} = i\\hbar$ whatever the state is. Squeezing trades $\\sigma_x$ against $\\sigma_p$ but never pushes the product below $\\hbar/2$, and a mean momentum only shifts $\\Phi(p)$.' }
      },
      {
        section: 'A bound that depends on the state',
        show: {
          type: 'eq', title: 'A bound that depends on the state', size: 'sm',
          lines: [
            { tex: 'A = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}, \\qquad B = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}', note: 'two Hermitian matrices (M3.6)', at: 0 },
            { tex: 'AB = \\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix}, \\quad BA = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}, \\quad \\comm{A}{B} = \\begin{pmatrix} 0 & 2 \\\\ -2 & 0 \\end{pmatrix}', at: 1 },
            { tex: '\\ket{\\psi} = \\begin{pmatrix} \\cos\\alpha \\\\ e^{i\\varphi}\\sin\\alpha \\end{pmatrix}: \\quad \\expval{\\comm{A}{B}} = 2\\cos\\alpha\\,\\sin\\alpha\\,\\big(e^{i\\varphi} - e^{-i\\varphi}\\big)', note: 'two terms, one from each off-diagonal entry', at: 2 },
            { tex: '= 2i\\,\\sin 2\\alpha\\,\\sin\\varphi \\quad\\Longrightarrow\\quad \\tfrac12\\abs{\\expval{\\comm{A}{B}}} = \\abs{\\sin 2\\alpha\\,\\sin\\varphi}', at: 3, box: true }
          ]
        },
        say: [
          'For position and momentum the commutator is a constant, so the bound is the same in every state. Most pairs are not like that. Take these two Hermitian matrices, of the kind met in Lesson M3.6.',
          'Multiply them in both orders. The two products differ by a sign, so the commutator has two and minus two off the diagonal.',
          'Take a state with components cos alpha and e to the i phi times sin alpha. The two off-diagonal entries give two terms that differ only in the sign of the phase.',
          'Use two sine alpha cosine alpha equals sine two alpha, and e to the i phi minus its conjugate equals two i sine phi. So the bound is the magnitude of sine two alpha times sine phi.'
        ]
      },
      {
        show: {
          type: 'cards', title: 'Two lessons from the example', cols: 2,
          cards: [
            { k: 'No relative phase', head: 'A bound of zero', tex: '\\varphi = 0: \\quad \\tfrac12\\abs{\\expval{\\comm{A}{B}}} = 0', body: 'Yet $\\sigma_A = \\abs{\\sin 2\\alpha}$ and $\\sigma_B = \\abs{\\cos 2\\alpha}$, so $\\sigma_A\\sigma_B = \\tfrac12\\abs{\\sin 4\\alpha}$. The relation can be far from tight.', at: 1 },
            { k: 'An eigenvector of A', head: 'One observable perfectly sharp', tex: '\\alpha = 0: \\quad \\ket{\\psi} = \\ket{1}, \\quad \\sigma_A = 0', body: 'The bound is zero too, so $A$ can be sharp although $A$ and $B$ do not commute.', at: 2, accent: true }
          ]
        },
        say: [
          'Two lessons come out of this example.',
          'With no relative phase, the bound is zero, yet the spreads are not: their product is half the size of sine four alpha. The Robertson relation can be far from tight.',
          'And at alpha equal to zero, the state is an eigenvector of A. Then A is perfectly sharp even though A and B do not commute, and the bound, zero, allows it.',
          'In words: noncommuting observables are forced to be uncertain only where the expected commutator is nonzero. Position and momentum are special because theirs never is.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A spread is a length: $\\sigma_A^2 = \\braket{f}{f}$ with $\\ket{f} = (\\op A - \\expval{A})\\ket{\\Psi}$. Schwarz gives $\\sigma_A^2\\sigma_B^2 \\ge \\abs{\\braket{f}{g}}^2$.',
            'Keeping the imaginary part brings in the commutator: $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}$.',
            '$\\comm{\\op x}{\\op p} = i\\hbar$ gives $\\sigma_x\\sigma_p \\ge \\hbar/2$ in every state, and only Gaussians reach it.',
            'For most pairs the bound depends on the state, and it can be zero.'
          ]
        },
        say: [
          'To recap.',
          'Each spread is the length of a vector built from the state, and the Schwarz inequality bounds the product of two lengths.',
          'Keeping only the imaginary part brings in the commutator. That is the Robertson relation.',
          'For position and momentum the commutator is i h bar, so the bound is h bar over two in every state, and only Gaussians reach it.',
          'For most other pairs the bound depends on the state. Next lesson, the same idea meets energy and time, where time is not an observable at all.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3bRobertson', title: 'The uncertainty bound as a picture',
        config: { shape: 'gauss', sigma: 1, beta: 0 },
        intro: 'The left panel shows a wave function; the right panel shows the complex number $z = \\braket{f}{g}$ from the proof, with $f = (x - \\expval{x})\\psi$ and $g = (\\op p - \\expval{p})\\psi$. Units: $\\hbar = 1$. The purple circle has radius $\\sigma_x\\sigma_p$, the teal circle has the smallest allowed radius $\\tfrac12$, and $z$ always sits on the gold line $\\operatorname{Im} z = \\tfrac12$.',
        tasks: [
          'With the **Gaussian** and twist $\\beta = 0$, read $\\sigma_x\\sigma_p$ and the position of $z$. Change the width $\\sigma$. Which numbers change, and which stay fixed?',
          'Now turn up the twist $\\beta$. Predict which way $z$ moves along the gold line, then check that $\\sigma_x\\sigma_p = \\tfrac12\\sqrt{1 + 16\\beta^2\\sigma^4}$ (try $\\sigma = 1$, $\\beta = 0.25$).',
          'Choose the **Square-well state** with $n = 1$, then $n = 2$ and $3$. Predict $\\sigma_x\\sigma_p = \\sqrt{n^2\\pi^2/12 - 1/2}$ for each and check. Where is $z$ relative to its circle?',
          'Choose **Two humps** and slide the centers apart. Explain why the product grows even though each hump is a Gaussian.',
          'For any shape, move the mean momentum $p_0$. Predict what happens to $\\sigma_p$ and to $z$ before you look.'
        ]
      },
      {
        sim: 'tdse', title: 'Uncertainty in motion',
        config: { preset: 'free', presets: ['free', 'harmonic'], k0: 2.5, sigma: 1.6 },
        intro: 'A Gaussian packet evolving under the Schrödinger equation, in units with $\\hbar = m = 1$ (and $\\omega = 1$ for the oscillator). The readouts give $\\sigma_x$ and $\\sigma_p$ at every moment; multiply them to track how close the state is to the bound $\\sigma_x\\sigma_p = 0.5$.',
        tasks: [
          'With **Free** and the default packet, read $\\sigma_x$ and $\\sigma_p$ at $t = 0$ and multiply. Predict how the product changes as the packet travels, then watch. Which factor changes, and why does the other stay fixed?',
          'Switch to **Harmonic** and set the packet width to $0.70$, close to $1/\\sqrt2$. Watch $\\sigma_x$ and $\\sigma_p$ through several oscillations. What is special about this width?',
          'Now set the width to $0.40$. Check that $\\sigma_x\\sigma_p$ oscillates but never falls below $0.5$. At which moments does it return to $0.5$?'
        ]
      }
    ],
    examples: [
      {
        title: 'The Gaussian meets both conditions',
        prompt: 'For the Gaussian $\\psi(x) = (2\\pi s^2)^{-1/4}e^{-x^2/4s^2}$, build $f$ and $g$ for $A = x$ and $B = p$, show that both equality conditions hold, and find $\\sigma_p$ for an electron with $s = 0.10\\ \\text{nm}$. Use $\\hbar c = 197.3\\ \\text{eV·nm}$.',
        steps: [
          '**The means.** $\\abs{\\psi}^2$ is even, so $\\expval{x} = 0$; $\\psi$ is real, so $\\expval{p} = 0$ (Lesson 1.9).',
          '**Build $f$.** $f = (x - \\expval{x})\\psi = x\\psi$, and $\\braket{f}{f} = \\expval{x^2} = s^2$, because $\\abs{\\psi}^2$ is a normal density with variance $s^2$.',
          "**Build $g$.** $g = \\op p\\psi = -i\\hbar\\,\\psi' = -i\\hbar\\cdot\\big(-\\tfrac{x}{2s^2}\\big)\\psi = \\dfrac{i\\hbar}{2s^2}\\,x\\psi$, using the chain rule on the exponent $-x^2/4s^2$.",
          '**Compare.** $g = c\\,f$ with $c = i\\hbar/2s^2$: a multiple of $f$, so Schwarz is an equality, and the multiple is purely imaginary, so $z = c\\,s^2 = i\\hbar/2$ lies on the imaginary axis.',
          '**The spread.** $\\sigma_p^2 = \\braket{g}{g} = \\abs{c}^2\\braket{f}{f} = \\dfrac{\\hbar^2}{4s^4}\\,s^2 = \\dfrac{\\hbar^2}{4s^2}$, so $\\sigma_p = \\hbar/2s$ and $\\sigma_x\\sigma_p = \\hbar/2$ exactly.',
          '**Numbers.** $\\sigma_pc = \\hbar c/2s = 197.3/0.20\\ \\text{eV} = 987\\ \\text{eV}$, so $\\sigma_p \\approx 0.99\\ \\text{keV}/c$.',
          '**A twist breaks it.** Multiplying $\\psi$ by $e^{i\\beta x^2}$ leaves $\\abs{\\psi}^2$ alone but adds a real part $2\\hbar\\beta$ to $c$. Then $g$ is still parallel to $f$, but $z$ moves off the imaginary axis and the product rises above $\\hbar/2$ (Problem 7 finds by how much).'
        ],
        takeaway: 'To test a state against the bound, build $f$ and $g$ and ask two questions: is $g$ a multiple of $f$, and is that multiple purely imaginary? Only the Gaussian, with no twist, says yes to both.'
      },
      {
        title: 'A rotated pair of observables',
        prompt: 'Measure position in units of a length $\\ell$ and momentum in units of $\\hbar/\\ell$, so $X = x/\\ell$ and $P = \\ell p/\\hbar$. Find the Robertson bound for $A = X + P$ and $B = X - P$. Then compute $\\sigma_A\\sigma_B$ for the real Gaussian of width $s$ and find the width that reaches the bound.',
        steps: [
          '**The basic commutator.** $\\comm{X}{P} = \\dfrac{\\ell}{\\ell\\hbar}\\comm{x}{p} = \\dfrac{1}{\\hbar}\\,i\\hbar = i$.',
          '**Expand the commutator.** $\\comm{X + P}{X - P} = \\comm{X}{X} - \\comm{X}{P} + \\comm{P}{X} - \\comm{P}{P} = 0 - i - i - 0 = -2i$, since $\\comm{P}{X} = -\\comm{X}{P}$.',
          '**The bound.** $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{-2i} = 1$, in every state, because this commutator is a constant too.',
          '**Means and squares.** For the real Gaussian, $\\expval{X} = \\expval{P} = 0$, so $\\sigma_A^2 = \\expval{(X + P)^2} = \\expval{X^2} + \\expval{P^2} + \\expval{XP + PX}$.',
          '**The cross term.** For a real $\\psi$, $\\expval{XP} = i/2$ (integrate by parts) and $\\expval{PX} = \\expval{XP}^* = -i/2$, so $\\expval{XP + PX} = 0$. The same holds for $B$, so $\\sigma_A^2 = \\sigma_B^2 = \\expval{X^2} + \\expval{P^2}$.',
          '**Insert the Gaussian.** $\\expval{X^2} = s^2/\\ell^2$ and $\\expval{P^2} = \\ell^2/4s^2$ (from $\\sigma_p = \\hbar/2s$), so $\\sigma_A\\sigma_B = \\dfrac{s^2}{\\ell^2} + \\dfrac{\\ell^2}{4s^2}$.',
          '**Minimize.** With $u = s^2/\\ell^2$, the sum $u + 1/4u$ has derivative $1 - 1/4u^2$, which vanishes at $u = \\tfrac12$. There $\\sigma_A\\sigma_B = \\tfrac12 + \\tfrac12 = 1$: the bound is reached when $s = \\ell/\\sqrt2$, and only then.'
        ],
        takeaway: 'Any pair built from $x$ and $p$ with a constant commutator has a state-independent bound. A Gaussian reaches the bound for $x$ and $p$ at every width, but for a rotated pair only at one width, $s = \\ell/\\sqrt2$: with $\\ell = \\sqrt{\\hbar/m\\omega}$, the ground state of the oscillator.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Confinement',
        prompt: 'An electron is confined so that $\\sigma_x = 0.050\\ \\text{nm}$. What is the smallest possible $\\sigma_p$? Give $\\sigma_pc$ in keV, using $\\hbar c = 197.3\\ \\text{eV·nm}$.',
        answer: 1.973, units: 'keV',
        hints: ['$\\sigma_p \\ge \\hbar/2\\sigma_x$, so $\\sigma_pc \\ge \\hbar c/2\\sigma_x$.'],
        solution: '$\\sigma_pc \\ge \\dfrac{\\hbar c}{2\\sigma_x} = \\dfrac{197.3\\ \\text{eV·nm}}{0.100\\ \\text{nm}} = 1973\\ \\text{eV} = 1.97\\ \\text{keV}$. Halving the confinement length doubles the least possible momentum spread.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Order matters',
        prompt: 'What is $\\comm{\\op p}{\\op x}$?',
        choices: ['$i\\hbar$', '$-i\\hbar$', '$0$', '$\\hbar$'],
        answer: 1,
        why: ['That is $\\comm{\\op x}{\\op p}$. Swapping the order flips the sign.', 'Correct: $\\comm{\\op p}{\\op x} = -\\comm{\\op x}{\\op p} = -i\\hbar$.', 'Position and momentum do not commute.', 'The commutator of two Hermitian operators is $i$ times a Hermitian one, never a real nonzero number.'],
        hints: ['Write out both commutators: $\\comm{A}{B} = AB - BA$ and $\\comm{B}{A} = BA - AB$.'],
        solution: '$\\comm{\\op p}{\\op x} = \\op p\\op x - \\op x\\op p = -(\\op x\\op p - \\op p\\op x) = -i\\hbar$. The Robertson bound uses the magnitude, so the order does not matter there.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Reading the relation',
        prompt: 'In some state, $\\sigma_A = 0.20$ and $\\expval{\\comm{\\op A}{\\op B}} = 0.30\\,i$. What is the smallest $\\sigma_B$ the Robertson relation allows?',
        answer: 0.75, tol: 0.01,
        hints: ['$\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}$; divide by $\\sigma_A$.'],
        solution: '$\\sigma_B \\ge \\dfrac{\\tfrac12\\abs{0.30\\,i}}{\\sigma_A} = \\dfrac{0.15}{0.20} = 0.75$. The sharper $A$ is in this state, the broader $B$ must be.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'A two-state check',
        prompt: 'Let $A = \\begin{pmatrix} 2 & 0 \\\\ 0 & 0 \\end{pmatrix}$, $B = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}$, and $\\ket{\\psi} = \\tfrac{1}{\\sqrt3}\\begin{pmatrix} 1 \\\\ 1 + i \\end{pmatrix}$. Compute $\\sigma_A\\sigma_B$. Then compare it with the Robertson bound.',
        answer: 0.7027, tol: 0.01,
        hints: ['$\\expval{A} = 2\\abs{\\psi_1}^2$ and $\\expval{A^2} = 4\\abs{\\psi_1}^2$. $B^2$ is the identity, and $\\expval{B} = 2\\operatorname{Re}(\\psi_1^*\\psi_2)$.', 'For the bound: $\\comm{A}{B} = \\begin{pmatrix} 0 & 2 \\\\ -2 & 0 \\end{pmatrix}$, so $\\expval{\\comm{A}{B}} = 4i\\operatorname{Im}(\\psi_1^*\\psi_2)$.'],
        solution: 'Here $\\abs{\\psi_1}^2 = \\tfrac13$ and $\\psi_1^*\\psi_2 = \\tfrac{1 + i}{3}$. Then $\\expval{A} = \\tfrac23$, $\\expval{A^2} = \\tfrac43$, so $\\sigma_A^2 = \\tfrac43 - \\tfrac49 = \\tfrac89$. Next $\\expval{B} = \\tfrac23$ and $\\expval{B^2} = 1$, so $\\sigma_B^2 = \\tfrac59$. The product is $\\sigma_A\\sigma_B = \\sqrt{40}/9 = 0.703$. The bound is $\\tfrac12\\abs{4i\\cdot\\tfrac13} = \\tfrac23 = 0.667$, so the relation holds with a little room. The gap comes from the real part of $z$, which the proof threw away.'
      },
      {
        id: 'p5', level: 2, type: 'choice', tag: 'Sharp and noncommuting',
        prompt: 'Observables $A$ and $B$ do not commute. Can a state have $\\sigma_A = 0$?',
        choices: ['Never: noncommuting observables can never be sharp', 'Yes, but only if $\\sigma_B = 0$ as well', 'Yes, when $\\expval{\\comm{A}{B}} = 0$ in that state, as happens for an eigenvector of $A$', 'Only for position and momentum'],
        answer: 2,
        why: ['The Robertson bound depends on the state. In an eigenvector of $A$ it is zero.', 'Then both would be sharp, which the bound forbids whenever the expected commutator is nonzero. $\\sigma_B$ need not vanish.', 'Correct. In an eigenvector $\\ket{a}$, $\\expval{\\comm{A}{B}} = a\\expval{B} - a\\expval{B} = 0$.', 'For $x$ and $p$ the expected commutator is $i\\hbar$ in every state, so neither can ever be perfectly sharp.'],
        hints: ['Look at the right side of the Robertson relation in an eigenvector of $A$.'],
        solution: 'In an eigenvector $\\ket{a}$ of $A$, $\\braket{a}{AB\\,a} = a\\braket{a}{B\\,a}$ (move the Hermitian $A$ to the left) and $\\braket{a}{BA\\,a} = a\\braket{a}{B\\,a}$, so $\\expval{\\comm{A}{B}} = 0$. The bound is zero, and $\\sigma_A = 0$ is allowed. Position and momentum are the exception: their commutator is a nonzero constant, so neither can ever be sharp.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A smooth bump',
        prompt: 'A particle has $\\psi(x) = C\\cos^2\\!\\big(\\tfrac{\\pi x}{2a}\\big)$ for $\\abs{x} < a$ and $\\psi = 0$ outside: a bump whose slope, as well as its height, falls to zero at the edges. Find $\\sigma_x\\sigma_p$ in units of $\\hbar$.',
        answer: 0.5131, tol: 0.01,
        hints: ['$\\psi$ is real and even, so $\\expval{x} = \\expval{p} = 0$. You need $\\int_{-a}^{a}\\cos^4\\tfrac{\\pi x}{2a}\\,\\dd x = \\tfrac{3a}{4}$ and $\\int_{-a}^{a}x^2\\cos^4\\tfrac{\\pi x}{2a}\\,\\dd x = a^3\\Big(\\tfrac14 - \\tfrac{15}{8\\pi^2}\\Big)$.', "The double-angle formula gives $\\psi' = -C\\,\\tfrac{\\pi}{2a}\\sin\\tfrac{\\pi x}{a}$. Then $\\expval{p^2} = \\hbar^2\\int \\abs{\\psi'}^2\\,\\dd x \\big/ \\int \\abs{\\psi}^2\\,\\dd x$, after one integration by parts with vanishing boundary terms."],
        solution: 'Divide the two integrals in the hint: $\\expval{x^2} = a^2\\,\\dfrac{1/4 - 15/8\\pi^2}{3/4} = a^2\\Big(\\dfrac13 - \\dfrac{5}{2\\pi^2}\\Big) = 0.0800\\,a^2$. For the momentum, $\\psi\' = -2C\\cos\\tfrac{\\pi x}{2a}\\sin\\tfrac{\\pi x}{2a}\\cdot\\tfrac{\\pi}{2a} = -C\\,\\tfrac{\\pi}{2a}\\sin\\tfrac{\\pi x}{a}$, so $\\int \\abs{\\psi\'}^2\\,\\dd x = C^2\\,\\dfrac{\\pi^2}{4a^2}\\cdot a = \\dfrac{\\pi^2C^2}{4a}$, because $\\sin^2$ averages to $\\tfrac12$ over the width $2a$. With $\\int\\abs{\\psi}^2\\,\\dd x = \\dfrac{3aC^2}{4}$, dividing gives $\\expval{p^2} = \\dfrac{\\pi^2\\hbar^2}{3a^2}$. So $\\sigma_x\\sigma_p = \\hbar\\sqrt{\\dfrac{\\pi^2}{3}\\Big(\\dfrac13 - \\dfrac{5}{2\\pi^2}\\Big)} = \\hbar\\sqrt{\\dfrac{\\pi^2}{9} - \\dfrac56} = 0.513\\,\\hbar$: within 3 percent of the bound, closer than the hyperbolic secant of the lecture table. With no kink at its edges, a bump of finite width can come very close to a Gaussian.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A twisted Gaussian',
        prompt: 'The twisted Gaussian $\\psi(x) = (2\\pi\\sigma^2)^{-1/4}e^{-x^2/4\\sigma^2}e^{i\\beta x^2}$ has the same probability density as the plain one. For $\\sigma = 1.0\\ \\text{nm}$ and $\\beta = 0.25\\ \\text{nm}^{-2}$, find $\\sigma_x\\sigma_p$ in units of $\\hbar$.',
        answer: 0.7071, tol: 0.01,
        hints: ["Compute $\\op p\\psi = -i\\hbar\\psi'$. The exponent is $-x^2/4\\sigma^2 + i\\beta x^2$, so $\\psi' = \\big(-\\tfrac{x}{2\\sigma^2} + 2i\\beta x\\big)\\psi$.", '$\\op p\\psi = \\hbar\\big(\\tfrac{i}{2\\sigma^2} + 2\\beta\\big)x\\psi$, so $\\expval{p^2} = \\hbar^2\\big(\\tfrac{1}{4\\sigma^4} + 4\\beta^2\\big)\\expval{x^2}$.'],
        solution: 'Since $\\abs{\\psi}^2$ is unchanged, $\\sigma_x = \\sigma$ and $\\expval{x} = 0$. The derivative gives $\\op p\\psi = c\\,x\\psi$ with $c = \\hbar\\big(\\tfrac{i}{2\\sigma^2} + 2\\beta\\big)$, so $\\expval{p} = c\\expval{x} = 0$ and $\\sigma_p^2 = \\abs{c}^2\\sigma^2 = \\hbar^2\\big(\\tfrac{1}{4\\sigma^4} + 4\\beta^2\\big)\\sigma^2$. Then $\\sigma_x\\sigma_p = \\tfrac{\\hbar}{2}\\sqrt{1 + 16\\beta^2\\sigma^4} = \\tfrac{\\hbar}{2}\\sqrt{1 + 16(0.0625)(1.0)} = \\tfrac{\\hbar}{2}\\sqrt2 = 0.707\\,\\hbar$. Here $g$ is still a multiple of $f$, but the multiple $c$ has a real part, so $z$ sits off the imaginary axis: the twist links position and momentum, like a packet that is spreading, and that link costs uncertainty.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Two states are always parallel',
        prompt: 'Show that for any state of a two-state system and any observables $A$ and $B$, the vectors $f = (A - \\expval{A})\\psi$ and $g = (B - \\expval{B})\\psi$ are parallel, so the Schwarz step is always an equality and $\\sigma_A\\sigma_B = \\abs{\\braket{f}{g}}$ exactly.',
        hints: ['Compute $\\braket{\\psi}{f}$ and $\\braket{\\psi}{g}$.', 'In two dimensions, how many independent directions are perpendicular to a given nonzero vector?'],
        solution: '$\\braket{\\psi}{f} = \\expval{A} - \\expval{A}\\braket{\\psi}{\\psi} = 0$, and likewise $\\braket{\\psi}{g} = 0$: both vectors are orthogonal to $\\psi$. In a two-dimensional space the vectors orthogonal to a nonzero $\\psi$ form a single line (all multiples of one vector), so $f$ and $g$ are multiples of the same vector and therefore of each other (or one of them is zero). Schwarz is then an equality: $\\sigma_A^2\\sigma_B^2 = \\abs{\\braket{f}{g}}^2$. The only slack left in the Robertson relation for two-state systems is the real part of $z$. In Problem 4 that real part was $\\tfrac29$, and indeed $\\abs{z}^2 = (\\tfrac29)^2 + (\\tfrac23)^2 = \\tfrac{40}{81} = \\sigma_A^2\\sigma_B^2$.'
      }
    ],
    keyIdeas: [
      'Each spread is a length: $\\sigma_A^2 = \\braket{f}{f}$ with $\\ket{f} = (\\op A - \\expval{A})\\ket{\\Psi}$, and the Schwarz inequality bounds the product of two such lengths.',
      'Keeping only the imaginary part of $\\braket{f}{g}$ gives the Robertson relation $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}$ for any two observables in any state.',
      'Because $\\comm{\\op x}{\\op p} = i\\hbar$ is a constant, $\\sigma_x\\sigma_p \\ge \\hbar/2$ in every state. Equality needs $g$ to be an imaginary multiple of $f$, which forces a Gaussian.',
      'For most pairs the bound depends on the state and can vanish, so noncommuting observables can still have one sharp value in particular states.'
    ],
    equations: [
      { label: 'Spreads as lengths', tex: '\\sigma_A^2 = \\braket{f}{f}, \\qquad \\ket{f} = (\\op A - \\expval{A})\\ket{\\Psi}' },
      { label: 'Robertson relation', tex: '\\sigma_A\\,\\sigma_B \\ge \\frac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}' },
      { label: 'Canonical commutator', tex: '\\comm{\\op x}{\\op p} = i\\hbar' },
      { label: 'Position and momentum', tex: '\\sigma_x\\,\\sigma_p \\ge \\frac{\\hbar}{2}' }
    ],
    terms: [
      { term: 'Commutator', def: '$\\comm{\\op A}{\\op B} = \\op A\\op B - \\op B\\op A$. It vanishes when the order of the two operations does not matter.' },
      { term: 'Robertson relation', def: 'The general uncertainty principle, $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{\\expval{\\comm{\\op A}{\\op B}}}$, valid for any two observables in any state.' },
      { term: 'Canonical commutation relation', def: '$\\comm{\\op x}{\\op p} = i\\hbar$, the algebraic root of position–momentum uncertainty.' },
      { term: 'Minimum-uncertainty state', def: 'A state with $\\sigma_x\\sigma_p = \\hbar/2$ exactly. It must be a Gaussian times a plane wave.' }
    ],
    further: [
      'The relation is due to H. P. Robertson (1929). Keeping the real part of $z$ as well gives a slightly stronger inequality, found by Schrödinger in 1930.',
      'Lesson 3.9 applies the same inequality to the Hamiltonian, which leads to the energy–time relation.'
    ]
  });

  // =====================================================================================
  // 3.9  Energy and time
  // =====================================================================================
  // Equal mixture of the two lowest oscillator states, ħ = m = ω = 1 (so ℓ = 1): exact mean, spread, and speed.
  const OSC = {
    mean: t => Math.cos(t) / Math.SQRT2,
    sig: t => Math.sqrt(0.5 * (1 + Math.sin(t) * Math.sin(t))),
    rate: t => -Math.sin(t) / Math.SQRT2
  };
  QM.lesson({
    id: 'q3l9',
    title: 'Energy and time',
    hook: 'How fast a state can change, given the spread of energies it contains, and what the energy–time relation does not say.',
    objectives: [
      'Explain why time is a parameter rather than an observable, and define $\\Delta t_Q = \\sigma_Q/\\abs{\\dd\\expval{Q}/\\dd t}$.',
      'Derive $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$ from the Robertson relation, and test it on a sloshing state.',
      'Use the speed limit $t_\\perp \\ge \\pi\\hbar/2\\sigma_H$ and the lifetime–linewidth relation $\\Gamma = \\hbar/\\tau$, and say what each one means.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.9', title: 'Energy and time', sub: 'How fast a state can change, given its spread of energies' },
        say: ['A famous relation between energy and time is often written next to the one for position and momentum.', 'It is also one of the most misread statements in physics. This lesson derives it with every symbol defined, and then says carefully what it does and does not mean.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why time is not like position', 'Borrowing one result: how fast an expectation value changes', 'The energy–time relation, with $\\Delta t$ defined', 'A sloshing state in the oscillator, and a speed limit', 'Three cautions, and lifetimes and linewidths'] },
        say: ['Here is the plan.', 'First, why time cannot simply be put into the Robertson relation.', 'Then we borrow one result from Lesson 3.12: how fast an expectation value changes.', 'Combining the two gives an energy time relation, with delta t defined precisely.', 'We test it on a state sloshing in the oscillator, and meet a speed limit for change.', 'Finally, three cautions, including how the lifetime of an excited atom relates to the width of its spectral line.'],
        hold: 1
      },
      {
        section: 'Time is a parameter',
        show: {
          type: 'cards', title: 'Time is not like position', cols: 3,
          cards: [
            { k: 'Position', head: 'An observable', body: 'Measured on the particle by a detector. It has an operator $\\op x$, eigenstates, and a spread $\\sigma_x$ in every state.', at: 1 },
            { k: 'Time', head: 'A parameter', body: 'Read off a clock in the laboratory. In $i\\hbar\\,\\partial_t\\Psi = \\op H\\Psi$ it labels the states, one for each moment.', at: 2 },
            { k: 'So', head: 'No $\\sigma_t$ to plug in', body: 'There is no Hermitian time operator, so the $\\Delta t$ in an energy–time relation must be defined some other way.', at: 3, accent: true }
          ]
        },
        say: [
          'Start with what makes time different.',
          'Position is an observable. It has an operator, eigenstates, and in any state a spread of possible results.',
          'Time is a parameter. It is read off a laboratory clock, and in the Schrödinger equation it labels the states, one for each moment. Nobody measures it on the particle.',
          'So quantum mechanics has no Hermitian operator for time, and there is no sigma t to put into the Robertson relation.',
          'Pauli showed why: a time operator paired with the Hamiltonian, the way x is paired with p, would force the energies to fill the whole real line, with no lowest energy. Real systems have one.'
        ]
      },
      {
        section: 'How fast things change',
        show: {
          type: 'eq', title: 'Borrowed from Lesson 3.12, then tested', size: 'sm',
          lines: [
            { tex: '\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\,\\expval{\\comm{\\op H}{\\op Q}}', note: 'for $\\op Q$ with no explicit time dependence; proved in Lesson 3.12', at: 1, box: true },
            { tex: "\\comm{\\op H}{\\op x}\\,\\psi = \\frac{1}{2m}\\big(\\op p^2(x\\psi) - x\\,\\op p^2\\psi\\big) = -\\frac{\\hbar^2}{2m}\\big((x\\psi)'' - x\\psi''\\big)", note: '$V(x)$ commutes with $x$; only the kinetic part is left', at: 2 },
            { tex: "= -\\frac{\\hbar^2}{2m}\\,2\\psi' = -\\frac{i\\hbar}{m}\\,\\op p\\,\\psi", note: "$(x\\psi)'' = 2\\psi' + x\\psi''$, and $\\psi' = \\tfrac{i}{\\hbar}\\op p\\psi$", at: 3 },
            { tex: '\\dv{}{t}\\expval{x} = \\frac{i}{\\hbar}\\Big(\\!-\\frac{i\\hbar}{m}\\Big)\\expval{p} = \\frac{\\expval{p}}{m}', note: 'the result of Lesson 1.9', at: 4, box: true }
          ]
        },
        say: [
          'To define delta t, we need to know how fast things change.',
          'Lesson 3.12 will prove this formula: the rate of change of the mean of Q is i over h bar times the mean of the commutator of H with Q. For now we borrow it.',
          'Before trusting it, test it once, with Q equal to x. The potential is a function of x, so it commutes with x, and only the kinetic part survives.',
          'Differentiating x psi twice gives two psi prime plus x psi double prime, so the commutator leaves minus h bar squared over m, times psi prime. That is minus i h bar over m, times p hat psi.',
          'Put it into the formula. The two factors of i multiply to plus one, and the mean position changes at the mean momentum over m. That is exactly what Lesson 1.9 found by a longer road.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The energy–time relation', size: 'sm',
          lines: [
            { tex: '\\sigma_H\\,\\sigma_Q \\ \\ge\\ \\frac12\\,\\abs{\\expval{\\comm{\\op H}{\\op Q}}}', note: 'Robertson, with $A = H$ and $B = Q$', at: 0 },
            { tex: '\\expval{\\comm{\\op H}{\\op Q}} = \\frac{\\hbar}{i}\\,\\dv{\\expval{Q}}{t}', note: 'the borrowed result, multiplied by $\\hbar/i$', at: 1 },
            { tex: '\\sigma_H\\,\\sigma_Q \\ \\ge\\ \\frac{\\hbar}{2}\\,\\abs{\\dv{\\expval{Q}}{t}}', note: '$\\abs{\\hbar/i} = \\hbar$', at: 2 },
            { tex: '\\Delta t_Q \\equiv \\frac{\\sigma_Q}{\\abs{\\dd\\expval{Q}/\\dd t}}', note: 'the time for $\\expval{Q}$ to move by one $\\sigma_Q$ at its present speed', at: 3 },
            { tex: '\\sigma_H\\,\\Delta t_Q \\ \\ge\\ \\frac{\\hbar}{2}', note: 'divide both sides by the speed', at: 4, box: true, size: 38 }
          ]
        },
        say: [
          'Apply the Robertson relation with the Hamiltonian as one observable and any Q as the other.',
          'Multiply the borrowed formula by h bar over i. The expected commutator is h bar over i times the rate of change of the mean of Q.',
          'Its magnitude is h bar times the magnitude of that rate. So sigma H times sigma Q is at least h bar over two, times how fast the mean of Q is moving.',
          'Now define delta t sub Q as sigma Q divided by that speed: the time the mean of Q would take to move by one standard deviation, at its present rate.',
          'Divide both sides by the speed, and the energy time relation appears: sigma H times delta t sub Q is at least h bar over two.',
          'In words: a state can change noticeably, by one standard deviation in some observable, only as fast as its spread of energies allows.'
        ],
        hold: 1.5,
        ask: { q: 'A system is in a stationary state, so $\\sigma_H = 0$. What does the energy–time relation say?', choices: ['Its energy can fluctuate briefly by about $\\hbar/\\Delta t$', 'No expectation value changes at all, so every $\\Delta t_Q$ is infinite', 'It must decay within a time of order $\\hbar/E$', 'Energy is not conserved over short times'], answer: 1, explain: 'With $\\sigma_H = 0$ the inequality forces $\\Delta t_Q = \\infty$ for every observable: nothing changes, which is what stationary means (Lesson 2.2). The relation never says that energy fails to be conserved.' }
      },
      {
        section: 'A sloshing state',
        show: {
          type: 'eq', title: 'A two-level mixture in the oscillator', size: 'sm',
          lines: [
            { tex: '\\Psi = \\tfrac{1}{\\sqrt2}\\big(\\psi_0\\,e^{-i\\omega t/2} + \\psi_1\\,e^{-3i\\omega t/2}\\big)', note: '$E_0 = \\tfrac12\\hbar\\omega$, $E_1 = \\tfrac32\\hbar\\omega$ (Lesson 2.9)', at: 0 },
            { tex: '\\sigma_H = \\tfrac12\\,(E_1 - E_0) = \\tfrac12\\,\\hbar\\omega', note: 'two equal weights: the spread is half the gap', at: 1 },
            { tex: '\\expval{x} = \\frac{\\ell}{\\sqrt2}\\,\\cos\\omega t, \\qquad \\ell = \\sqrt{\\hbar/m\\omega}', note: 'the cross term, with $\\mel{0}{x}{1} = \\ell/\\sqrt2$ (Lesson 2.10)', at: 2 },
            { tex: '\\expval{x^2} = \\tfrac12\\big(\\tfrac12\\ell^2 + \\tfrac32\\ell^2\\big) = \\ell^2', note: 'diagonal values $(n + \\tfrac12)\\ell^2$ (Lesson 2.10); $\\mel{0}{x^2}{1} = 0$ by parity', at: 3 },
            { tex: '\\sigma_x^2 = \\ell^2 - \\tfrac12\\,\\ell^2\\cos^2\\omega t = \\tfrac12\\,\\ell^2\\,(1 + \\sin^2\\omega t)', note: 'subtract $\\expval{x}^2$; then $\\cos^2 = 1 - \\sin^2$', at: 4 }
          ]
        },
        say: [
          'Now a concrete test. Mix the two lowest states of the harmonic oscillator equally. Each stationary state turns at its own rate, set by its energy.',
          'With two equal weights, the energy spread is half the gap between the levels: one half h bar omega.',
          'The mean position comes from the cross term between the two states. With the matrix element from Lesson 2.10, it swings as a cosine with amplitude ell over root two, where ell is the oscillator length.',
          'The mean of x squared is the average of the two diagonal values, one half and three halves ell squared, which is just ell squared.',
          'Subtract the square of the mean, and write cosine squared as one minus sine squared. The variance swings too, between one half and one times ell squared.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Testing the relation',
          lines: [
            { tex: '\\abs{\\dv{\\expval{x}}{t}} = \\frac{\\ell\\omega}{\\sqrt2}\\,\\abs{\\sin\\omega t}', note: 'differentiate the cosine', at: 0 },
            { tex: '\\Delta t_x = \\frac{\\sigma_x}{\\abs{\\dd\\expval{x}/\\dd t}} = \\frac{\\sqrt{1 + \\sin^2\\omega t}}{\\omega\\,\\abs{\\sin\\omega t}}', note: 'the factors $\\ell/\\sqrt2$ cancel', at: 1 },
            { tex: '\\sigma_H\\,\\Delta t_x = \\frac{\\hbar}{2}\\,\\frac{\\sqrt{1 + \\sin^2\\omega t}}{\\abs{\\sin\\omega t}} \\ \\ge\\ \\frac{\\hbar}{2}\\,\\sqrt2', note: 'smallest when $\\abs{\\sin\\omega t} = 1$', at: 2, box: true }
          ]
        },
        say: [
          'Differentiate the mean position. Its speed is ell omega over root two, times the magnitude of sine omega t.',
          'Divide the spread by the speed. The factors of ell over root two cancel, leaving a ratio of trigonometric functions over omega.',
          'Multiply by sigma H, which is h bar omega over two, and the omegas cancel too. The product is never smaller than h bar over two times root two, reached when the mean moves fastest.',
          'So the relation holds with room to spare: at its quickest, this state changes about forty percent more slowly than the bound would allow.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'What Δt measures',
          draw(g, s) {
            const c = g.c, t = 0.9 * s.T, TW = 4 * PI;
            const F = g.frame(110, 170, 650, 180, [-4.2, 4.2], [0, 0.72]);
            const xs = [], Vs = [], re = [], im = [];
            for (let i = 0; i <= 320; i++) {
              const x = -4.2 + 8.4 * i / 320, a0 = QM.num.hoPsi(0, x) / Math.SQRT2, a1 = QM.num.hoPsi(1, x) / Math.SQRT2;
              xs.push(x); Vs.push(0.065 * x * x);
              re.push(a0 * Math.cos(0.5 * t) + a1 * Math.cos(1.5 * t)); im.push(-a0 * Math.sin(0.5 * t) - a1 * Math.sin(1.5 * t));
            }
            g.potential(F, xs, Vs, { alpha: 0.45 });
            phaseFill(g, F, xs, re, im, 1);
            g.vline(F, OSC.mean(t), { color: c.gold, width: 2, y0: 0, y1: 0.68 });
            g.text('⟨x⟩', F.X(OSC.mean(t)) + 8, F.y + 10, { font: 'mono', size: 17, color: c.gold });
            const G = g.frame(110, 420, 650, 200, [0, TW], [-1.6, 1.6]);
            g.grid(G, { yticks: [-1, 0, 1], xticks: [0, PI, 2 * PI, 3 * PI, 4 * PI], fmtX: v => ['0', 'T/2', 'T', '3T/2', '2T'][Math.round(v / PI)] || '', font: 16 });
            g.text('mean position, with one standard deviation shaded (units of ℓ)', G.x, G.y - 16, { size: 18, color: c.fg2 });
            const top = [], bot = [];
            for (let i = 0; i <= 300; i++) { const tt = TW * i / 300; top.push([G.X(tt), G.Y(OSC.mean(tt) + OSC.sig(tt))]); bot.push([G.X(tt), G.Y(OSC.mean(tt) - OSC.sig(tt))]); }
            g.poly(top.concat(bot.reverse()), { fill: c.gold, alpha: 0.16, close: true });
            g.fn(G, OSC.mean, { color: c.gold, width: 3 });
            const tl = t % TW, m = OSC.mean(tl), sl = OSC.rate(tl), dtx = OSC.sig(tl) / Math.max(1e-6, Math.abs(sl));
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const ctx = g.ctx; ctx.save(); ctx.beginPath(); ctx.rect(G.x, G.y, G.w, G.h); ctx.clip();
              const t2 = tl + dtx, y2 = m + Math.sign(sl) * OSC.sig(tl);
              g.line(G.X(tl), G.Y(m), G.X(t2), G.Y(m), { color: c.sky, width: 3.5, alpha: a1 });
              g.line(G.X(tl), G.Y(m), G.X(t2), G.Y(y2), { color: c.fg2, width: 1.5, alpha: a1 });
              ctx.restore();
            }
            g.dot(G.X(tl), G.Y(m), { r: 8, color: c.gold });
            const prod = 0.5 * Math.sqrt(1 + Math.sin(tl) * Math.sin(tl)) / Math.max(1e-6, Math.abs(Math.sin(tl)));
            const Rx = 1010;
            g.tex('sh', '\\sigma_H = \\tfrac12\\hbar\\omega', Rx, 220, { size: 28 });
            g.tex('dt', '\\Delta t_x = \\dfrac{\\sigma_x}{\\abs{\\dd\\expval{x}/\\dd t}}', Rx, 300, { size: 28, color: c.sky, alpha: a1 });
            const a2 = g.alpha(s, 2);
            g.tex('pr', '\\sigma_H\\,\\Delta t_x = ' + (prod > 9.99 ? '\\gg 1' : prod.toFixed(2)) + '\\,\\hbar', Rx, 395, { size: 32, alpha: a2 });
            g.tex('bd', '\\text{bound: } 0.50\\,\\hbar, \\ \\ \\text{best here: } 0.71\\,\\hbar', Rx, 455, { size: 22, color: c.fg2, alpha: a2 });
            g.md('cap', 'Sharp energy, slow change. Fast change needs a broad energy spread.', Rx, 560, { size: 23, color: c.soft, width: 330, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Here it is in motion. The packet sloshes back and forth in the well. Below, the gold curve is its mean position, with one standard deviation shaded on each side.',
          'At each moment, delta t is how long the mean would take, at its present speed, to move by one standard deviation. That is the blue segment.',
          'The product with sigma H never drops below the bound. It comes closest, at about point seven one h bar, where the slosh is fastest.',
          'Near the turning points the mean almost stops, and delta t grows without limit. In words: sharp energy means slow change, and fast change needs a broad spread of energies.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'How long until the state is unrecognizable?', size: 'sm',
          lines: [
            { tex: 'S(t) = \\abs{\\braket{\\Psi(0)}{\\Psi(t)}}^2', note: 'survival probability: the chance a test for the starting state still succeeds', at: 0 },
            { tex: 'S(t) \\ \\ge\\ \\cos^2\\!\\big(\\sigma_H\\,t/\\hbar\\big) \\qquad \\text{while } \\sigma_Ht/\\hbar \\le \\pi/2', note: 'the same relation, applied to a projector (Worked example 1)', at: 1 },
            { tex: 't_\\perp \\ \\ge\\ \\frac{\\pi\\hbar}{2\\sigma_H}', note: 'the shortest time to become orthogonal to the start', at: 2, box: true },
            { tex: '\\text{oscillator mixture:} \\quad S(t) = \\cos^2\\!\\big(\\tfrac12\\omega t\\big), \\qquad t_\\perp = \\frac{\\pi}{\\omega}', note: 'half a period: the bound is reached exactly', at: 3 }
          ]
        },
        say: [
          'A second form answers a sharper question: how long until the state is completely different from where it started? Measure that with the survival probability, the chance that a test for the starting state still succeeds.',
          'Applying the same relation to the right observable, a projector onto the starting state, gives this lower limit. The first worked example does it step by step.',
          'So no state can become orthogonal to its starting point faster than pi h bar over two sigma H. That is a genuine speed limit.',
          'Our oscillator mixture reaches it exactly. Its survival probability is cosine squared of half omega t, so it becomes orthogonal to its start after half a period, pi over omega.'
        ]
      },
      {
        section: 'Reading it correctly',
        show: {
          type: 'cards', title: 'Three cautions', cols: 3,
          cards: [
            { k: '01 · No time operator', head: '$\\Delta t$ depends on what you watch', body: 'It is defined by how fast some $\\expval{Q}$ changes, so different observables give different $\\Delta t$ in the same state.', at: 1 },
            { k: '02 · Nothing borrowed', head: '$\\sigma_H$ is a spread', body: 'It is the spread of energies already present in the state. Energy is conserved exactly; nothing is borrowed and paid back.', at: 2 },
            { k: '03 · A cousin', head: 'Lifetimes and linewidths', body: 'A state that decays with lifetime $\\tau$ gives a spectral line of full width $\\Gamma = \\hbar/\\tau$ at half maximum: a width, not a standard deviation.', at: 3 }
          ]
        },
        say: [
          'Three cautions keep this relation honest.',
          'First, there is no time operator here. Delta t depends on which observable you watch, and one state gives different values for different observables.',
          'Second, sigma H is the spread of energies already present in the state. Energy is conserved exactly, and nothing is borrowed for a moment and paid back.',
          'Third, the link between the lifetime of an excited atom and the width of its spectral line is a close cousin, but a different statement.'
        ],
        ask: { q: 'A popular article says the energy–time relation lets a particle borrow energy $\\Delta E$ for a time $\\hbar/\\Delta E$. What does the relation derived here actually say?', choices: ['The same thing, in different words', 'Nothing about borrowing: $\\sigma_H$ is the energy spread of the state, and $\\Delta t_Q$ is how fast some $\\expval{Q}$ changes', 'That energy is conserved only on average', 'That every measurement of time has an uncertainty of $\\hbar/2\\sigma_H$'], answer: 1, explain: 'Every symbol in $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$ was defined in the derivation. $\\sigma_H$ does not change in time when $\\op H$ does not depend on time, so energy is conserved exactly, in every state, at every moment.' }
      },
      {
        show: {
          type: 'canvas', title: 'Lifetime and linewidth',
          draw(g, s) {
            const c = g.c;
            const L = g.frame(110, 210, 470, 290, [0, 4.2], [0, 1.1]);
            g.grid(L, { yticks: [0, 0.5, 1], xticks: [0, 1, 2, 3, 4], fmtX: v => (v ? v + 'τ' : '0'), font: 16 });
            g.fn(L, t => Math.exp(-t), { color: c.purple, width: 3, upto: easeIO(s.T / 1.6) });
            g.dot(L.X(1), L.Y(Math.exp(-1)), { r: 7, color: c.purple });
            g.tex('e1', 'e^{-1}\\ \\text{at}\\ t = \\tau', L.X(1) + 16, L.Y(Math.exp(-1)) - 24, { size: 22, color: c.purple, anchor: 'w' });
            g.md('lt', 'chance it has not yet decayed: $e^{-t/\\tau}$', L.x, L.y - 28, { size: 22, color: c.fg2, anchor: 'w' });
            g.text('time', L.x + L.w, L.y + L.h + 40, { size: 17, color: c.fg3, align: 'right' });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const R = g.frame(700, 210, 470, 290, [-4, 4], [0, 0.72]);
              g.ctx.save(); g.ctx.globalAlpha = a1; g.grid(R, { yticks: [0], ylabels: false, xticks: [-4, -2, -1, 0, 1, 2, 4], font: 16 }); g.ctx.restore();
              const lor = E => (0.5 / PI) / (E * E + 0.25);
              g.fn(R, lor, { color: c.sky, width: 3, fill: true, fillAlpha: 0.25, alpha: a1, n: 600 });
              const yh = R.Y(0.5 * lor(0));
              g.arrow(R.X(0), yh, R.X(0.5), yh, { color: c.coral, width: 2.5, head: 10, alpha: a1 });
              g.arrow(R.X(0), yh, R.X(-0.5), yh, { color: c.coral, width: 2.5, head: 10, alpha: a1 });
              g.tex('gw', '\\Gamma = \\hbar/\\tau', R.X(0.75), yh, { size: 24, color: c.coral, anchor: 'w', alpha: a1 });
              g.md('rl', 'energy of the emitted light', R.x, R.y - 28, { size: 22, color: c.sky, anchor: 'w', alpha: a1 });
              g.text('E − E₀, in units of ħ/τ', R.x + R.w, R.y + R.h + 40, { size: 17, color: c.fg3, align: 'right', alpha: a1 });
            }
            g.md('ft', 'The Lorentzian is the squared Fourier transform of a decaying amplitude.', 640, 590, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) * (1 - g.alpha(s, 3)) });
            g.md('na', 'No finite standard deviation: a width, not $\\sigma_H$. Sodium: $\\tau = 16\\ \\text{ns}$, $\\Gamma \\approx 4\\times10^{-8}\\ \\text{eV}$.', 640, 590, { size: 22, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'An excited atom decays at a random moment. The chance that it has not yet decayed falls as e to the minus t over tau, where tau is the lifetime.',
          'The light it emits is not perfectly sharp. Its energies spread over this bell-like curve, a Lorentzian, whose full width at half its maximum is h bar over tau.',
          'Unit 6 shows where the shape comes from. The decaying amplitude, Fourier transformed and squared, gives a Lorentzian, just as the particle released from a wall did in the practice of Lesson 3.7.',
          'A Lorentzian has no finite standard deviation, so this is a statement about a width, not about sigma H. For the yellow line of sodium, tau is sixteen nanoseconds, and the width is about four hundred-millionths of an electron volt.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Time is a parameter, not an observable, so $\\Delta t$ must be defined through something that changes.',
            'With $\\Delta t_Q = \\sigma_Q/\\abs{\\dd\\expval{Q}/\\dd t}$, Robertson gives $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$: sharp energy means slow change.',
            'No state becomes orthogonal to its start faster than $t_\\perp = \\pi\\hbar/2\\sigma_H$.',
            'A lifetime $\\tau$ gives a line of full width $\\Gamma = \\hbar/\\tau$ at half maximum: a related statement about widths.'
          ]
        },
        say: [
          'To recap.',
          'Time is a parameter, so delta t has to be defined through something that changes.',
          'With delta t as the time for a mean to move one standard deviation, the Robertson relation gives sigma H times delta t at least h bar over two.',
          'A sharper form says no state can become orthogonal to its start faster than pi h bar over two sigma H.',
          'And a lifetime tau gives a spectral line of width h bar over tau. Next comes the simplest system in which all of this can be solved exactly: one with just two states.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3bClock', title: 'How fast can a state change?',
        config: { preset: 'two', obs: 'x' },
        intro: 'A superposition of the four lowest oscillator states, in units with $\\hbar = m = \\omega = 1$. The middle panel tracks $\\expval{Q} \\pm \\sigma_Q$ for $Q = x$ or $x^2$, with the time $\\Delta t_Q$ drawn in blue. The bottom panel shows the survival probability $S(t)$ and the lower limit $\\cos^2(\\sigma_H t)$ from the speed limit. The readouts give $\\sigma_H\\Delta t_Q$ and its smallest value so far, which can never fall below $0.5$.',
        tasks: [
          'With the equal mixture of $\\psi_0$ and $\\psi_1$, let it run for a period and read the smallest $\\sigma_H\\Delta t_x$. Compare with the lecture value $\\sqrt2/2 \\approx 0.707$. When does $S(t)$ first touch zero?',
          'Choose **Mostly ψ₀, a little ψ₁**. Predict whether the smallest $\\sigma_H\\Delta t_x$ will move toward the bound or away from it, then check. Why might a ground state with a small admixture of $\\psi_1$ slide almost as fast as the bound allows?',
          'Choose **ψ₀ + ψ₂** while watching $x$. Why is $\\Delta t_x$ infinite all the time? Now switch to $x^2$. Does the state change after all? This is the first caution of the lecture.',
          'Choose **ψ₀ + ψ₁ + ψ₂ + ψ₃**. Predict whether $S(t)$ will fall faster or slower than for two levels, then compare its first zero with the coral limit.',
          'Make your own state with the weight and phase sliders. Can you make the purple $S(t)$ curve cross below the coral one? Explain your result.'
        ]
      }
    ],
    examples: [
      {
        title: 'A speed limit for change',
        prompt: 'Apply the energy–time relation to the projector $\\op Q = \\ket{\\Psi_0}\\bra{\\Psi_0}$ onto the initial state, whose expectation value is the survival probability $S(t) = \\abs{\\braket{\\Psi_0}{\\Psi(t)}}^2$. Show that $S(t) \\ge \\cos^2(\\sigma_Ht/\\hbar)$, so that becoming orthogonal to the start takes at least $\\pi\\hbar/2\\sigma_H$. Then compare the limit with the actual time for an equal mixture of three equally spaced levels, $0$, $\\varepsilon$, and $2\\varepsilon$, like the lowest rungs of a molecule’s vibrational ladder with $\\varepsilon = 0.10\\ \\text{eV}$. Use $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$.',
        steps: [
          '**The observable.** $\\expval{Q} = \\braket{\\Psi(t)}{\\Psi_0}\\braket{\\Psi_0}{\\Psi(t)} = \\abs{\\braket{\\Psi_0}{\\Psi(t)}}^2 = S(t)$, and $\\op Q$ does not depend on time, so the borrowed formula applies.',
          '**Its spread.** A projector satisfies $\\op Q^2 = \\op Q$, so $\\expval{Q^2} = \\expval{Q} = S$ and $\\sigma_Q^2 = S - S^2 = S(1 - S)$.',
          '**Apply the relation.** $\\sigma_H\\,\\sigma_Q \\ge \\tfrac{\\hbar}{2}\\abs{\\dot S}$ becomes $\\abs{\\dot S} \\le \\dfrac{2\\sigma_H}{\\hbar}\\sqrt{S(1 - S)}$.',
          '**Change variables.** Write $S = \\cos^2\\theta$ with $\\theta(0) = 0$. Then $\\abs{\\dot S} = 2\\cos\\theta\\sin\\theta\\,\\abs{\\dot\\theta}$ and $\\sqrt{S(1 - S)} = \\cos\\theta\\sin\\theta$, so the inequality says $\\abs{\\dot\\theta} \\le \\sigma_H/\\hbar$.',
          '**Integrate.** $\\theta(t) \\le \\sigma_Ht/\\hbar$, so $S(t) = \\cos^2\\theta \\ge \\cos^2(\\sigma_Ht/\\hbar)$ as long as $\\sigma_Ht/\\hbar \\le \\pi/2$.',
          '**The speed limit.** Orthogonality means $S = 0$, so $\\theta = \\pi/2$, which takes at least $t_\\perp = \\pi\\hbar/2\\sigma_H$.',
          '**Three levels: the limit.** The energies $0$, $\\varepsilon$, $2\\varepsilon$ have mean $\\varepsilon$ and deviations $-\\varepsilon$, $0$, $\\varepsilon$, so $\\sigma_H^2 = \\tfrac13(\\varepsilon^2 + 0 + \\varepsilon^2) = \\tfrac23\\varepsilon^2$. The limit is $t_\\perp \\ge \\dfrac{\\pi\\hbar}{2\\varepsilon\\sqrt{2/3}} = 1.92\\,\\dfrac{\\hbar}{\\varepsilon}$.',
          '**Three levels: the actual time.** With $u = \\varepsilon t/\\hbar$, $\\braket{\\Psi_0}{\\Psi(t)} = \\tfrac13\\big(1 + e^{-iu} + e^{-2iu}\\big)$. Three unit arrows cancel when they point $120^\\circ$ apart, first at $u = 2\\pi/3$, so $t_\\perp = 2.09\\,\\hbar/\\varepsilon$: about 9 percent above the limit. With $\\hbar/\\varepsilon = 6.58$ fs, that is $13.8$ fs against a limit of $12.7$ fs.'
        ],
        takeaway: 'Pick the observable to suit the question. With the projector onto the initial state, the energy–time relation becomes a speed limit, $t_\\perp \\ge \\pi\\hbar/2\\sigma_H$. An equal mix of two levels meets it exactly, as the lecture’s oscillator showed; an equal mix of three equally spaced levels comes within 9 percent.'
      },
      {
        title: 'How sharp is the yellow light of sodium?',
        prompt: 'The excited state that emits sodium’s yellow light, at $589.0\\ \\text{nm}$, has a lifetime $\\tau = 16.2\\ \\text{ns}$. Find the natural linewidth $\\Gamma$ in eV and in hertz, compare it with the frequency of the light, and say why this is not a $\\sigma_H\\Delta t$ statement. Use $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$, $h = 4.136\\times10^{-15}\\ \\text{eV·s}$, and $hc = 1239.8\\ \\text{eV·nm}$.',
        steps: [
          '**Width in energy.** $\\Gamma = \\hbar/\\tau = \\dfrac{6.582\\times10^{-16}\\ \\text{eV·s}}{16.2\\times10^{-9}\\ \\text{s}} = 4.06\\times10^{-8}\\ \\text{eV}$.',
          '**Width in frequency.** Dividing by $h$: $\\Delta\\nu = \\Gamma/h = 1/(2\\pi\\tau) = 1/(2\\pi\\times 16.2\\ \\text{ns}) = 9.82\\ \\text{MHz}$.',
          '**The light itself.** $E = hc/\\lambda = 1239.8/589.0\\ \\text{eV} = 2.105\\ \\text{eV}$, so $\\nu = E/h = 5.09\\times10^{14}\\ \\text{Hz}$.',
          '**How sharp.** $\\Delta\\nu/\\nu = 9.82\\times10^{6}/5.09\\times10^{14} = 1.9\\times10^{-8}$: the line is sharp to about two parts in a hundred million.',
          '**Not a standard deviation.** The line shape is a Lorentzian, $\\propto 1/\\big((E - E_0)^2 + (\\Gamma/2)^2\\big)$, which falls only as $1/E^2$. Then $(E - E_0)^2$ times the density tends to a constant, its integral diverges, and $\\sigma_H$ is infinite. The inequality $\\sigma_H\\Delta t \\ge \\hbar/2$ holds trivially and says nothing here; the useful statement is $\\Gamma\\tau = \\hbar$.',
          '**What limits real lines.** In a vapor the atoms move, and the Doppler effect broadens the line to about $1.3\\ \\text{GHz}$ at room temperature, more than a hundred times the natural width. Laser-cooled atoms reveal the natural width.'
        ],
        takeaway: 'A lifetime $\\tau$ fixes a full width at half maximum $\\Gamma = \\hbar/\\tau$, or $\\Delta\\nu = 1/2\\pi\\tau$ in frequency. It is a statement about the width of a Lorentzian, related to the energy–time relation in spirit but not derived from it.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'A shortest time',
        prompt: 'A state has an energy spread $\\sigma_H = 0.10\\ \\text{eV}$. What is the smallest value $\\Delta t_Q$ can have, for any observable $Q$? (Recall that $\\Delta t_Q$ is the time $\\expval{Q}$ would take to move by one standard deviation at its present rate.) Give it in femtoseconds, using $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$.',
        answer: 3.291, units: 'fs',
        hints: ['$\\Delta t_Q \\ge \\hbar/2\\sigma_H$ for every observable.'],
        solution: '$\\Delta t_Q \\ge \\dfrac{\\hbar}{2\\sigma_H} = \\dfrac{6.582\\times10^{-16}\\ \\text{eV·s}}{0.20\\ \\text{eV}} = 3.29\\times10^{-15}\\ \\text{s} = 3.29\\ \\text{fs}$. A spread of a tenth of an electron volt, typical of molecular vibrations, allows change on the scale of femtoseconds, the time scale of chemistry.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'What Δt means',
        prompt: 'In $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$, what is $\\Delta t_Q$?',
        choices: ['The uncertainty in a measurement of the time', 'The time $\\expval{Q}$ would take to change by $\\sigma_Q$ at its present rate', 'The lifetime of the state', 'How long energy conservation may be violated'],
        answer: 1,
        why: ['Time is not an observable here, so it has no spread to measure.', 'Correct: $\\Delta t_Q = \\sigma_Q/\\abs{\\dd\\expval{Q}/\\dd t}$.', 'A lifetime belongs to a decaying state and is a different quantity, linked to a linewidth.', 'Energy is conserved exactly; the relation never says otherwise.'],
        hints: ['Look at how $\\Delta t_Q$ was defined in the derivation.'],
        solution: '$\\Delta t_Q = \\sigma_Q/\\abs{\\dd\\expval{Q}/\\dd t}$: the time the mean of $Q$ would need, at its present speed, to move by one standard deviation. It depends on which observable you choose, which is why it carries the label $Q$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Linewidth',
        prompt: 'An excited state decays with lifetime $\\tau = 25\\ \\text{ns}$. What is the natural linewidth of its spectral line, expressed in frequency (full width at half maximum)? Give it in MHz.',
        answer: 6.366, units: 'MHz',
        hints: ['$\\Gamma = \\hbar/\\tau$ in energy, so $\\Delta\\nu = \\Gamma/h = 1/(2\\pi\\tau)$ in frequency.'],
        solution: '$\\Delta\\nu = \\dfrac{1}{2\\pi\\tau} = \\dfrac{1}{2\\pi\\times 25\\times10^{-9}\\ \\text{s}} = 6.37\\times10^{6}\\ \\text{Hz} = 6.37\\ \\text{MHz}$. Longer-lived states give sharper lines.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'A limit from three levels',
        prompt: 'A state is a mixture of three energy eigenstates with energies $0$, $1.0$, and $3.0\\ \\text{meV}$ and probabilities $0.5$, $0.3$, and $0.2$. What is the shortest time in which it could possibly become orthogonal to its starting state? Give it in picoseconds, using $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$.',
        answer: 0.9103, tol: 0.01, units: 'ps',
        hints: ['First find $\\sigma_H$ from the probabilities: $\\sigma_H^2 = \\expval{E^2} - \\expval{E}^2$.', 'Then use the speed limit $t_\\perp \\ge \\pi\\hbar/2\\sigma_H$.'],
        solution: '$\\expval{E} = 0.3(1.0) + 0.2(3.0) = 0.9$ meV and $\\expval{E^2} = 0.3(1.0)^2 + 0.2(3.0)^2 = 2.1\\ \\text{meV}^2$, so $\\sigma_H^2 = 2.1 - 0.81 = 1.29\\ \\text{meV}^2$ and $\\sigma_H = 1.136$ meV. The speed limit gives $t_\\perp \\ge \\dfrac{\\pi\\hbar}{2\\sigma_H} = \\dfrac{\\pi(6.582\\times10^{-16}\\ \\text{eV·s})}{2(1.136\\times10^{-3}\\ \\text{eV})} = 9.10\\times10^{-13}\\ \\text{s} = 0.910\\ \\text{ps}$. The limit uses only $\\sigma_H$; the actual time depends on the details. With real positive amplitudes, $\\braket{\\Psi_0}{\\Psi(t)} = 0.5 + 0.3e^{-iu} + 0.2e^{-3iu}$ with $u = (1.0\\ \\text{meV})\\,t/\\hbar$, which first vanishes at $u = \\pi$, where it is $0.5 - 0.3 - 0.2$. That is $t = 2.07$ ps, more than twice the limit.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'An unequal mixture',
        prompt: 'A state is $\\sqrt{0.8}\\,\\ket{E_1} + \\sqrt{0.2}\\,\\ket{E_2}$, with $E_2 - E_1 = \\varepsilon$. What is the smallest value its survival probability $S(t)$ ever reaches?',
        answer: 0.36, tol: 0.01,
        hints: ['$\\braket{\\Psi_0}{\\Psi(t)} = e^{-iE_1t/\\hbar}\\big(0.8 + 0.2\\,e^{-i\\varepsilon t/\\hbar}\\big)$.', 'Use $\\abs{a + b\\,e^{i\\theta}}^2 = a^2 + b^2 + 2ab\\cos\\theta$ for real $a, b$.'],
        solution: '$S(t) = \\abs{0.8 + 0.2\\,e^{-i\\varepsilon t/\\hbar}}^2 = 0.64 + 0.04 + 0.32\\cos(\\varepsilon t/\\hbar) = 0.68 + 0.32\\cos(\\varepsilon t/\\hbar)$, which is smallest, $0.36$, at $t = \\pi\\hbar/\\varepsilon$. The state never becomes orthogonal to its start: an unequal mixture always keeps some overlap. Compare the speed limit: $\\sigma_H = \\varepsilon\\sqrt{0.8\\times0.2} = 0.4\\,\\varepsilon$, so at that moment the bound is only $\\cos^2(0.4\\pi) = 0.095$, far below the actual $0.36$.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'What follows',
        prompt: 'Which statements follow from $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$? Select all that apply.',
        choices: ['In a stationary state, no expectation value changes', 'In a state with $\\sigma_H = 1.0$ meV, every $\\Delta t_Q$ is at least about $0.33$ ps', 'Energy conservation can be violated for times shorter than $\\hbar/\\sigma_H$', 'Every measurement of a time has an uncertainty of at least $\\hbar/2\\sigma_H$', 'Two observables can have different $\\Delta t_Q$ in the same state'],
        answer: [0, 1, 4],
        hints: ['Go back to what each symbol means. Which choices use them that way?', 'For the second choice, compute $\\hbar/2\\sigma_H$ with $\\hbar = 6.582\\times10^{-16}$ eV·s.'],
        solution: 'With $\\sigma_H = 0$, every $\\Delta t_Q$ must be infinite, so nothing changes (true). $\\hbar/2\\sigma_H = 6.582\\times10^{-16}/(2\\times10^{-3})\\ \\text{s} = 0.33$ ps (true). Energy is conserved exactly, and $\\sigma_H$ is a spread, not a violation (false). Time is a parameter here, and the relation says nothing about measuring it (false). $\\Delta t_Q$ is defined by how fast $\\expval{Q}$ moves, so it depends on $Q$; in the explore lab, $\\psi_0 + \\psi_2$ has $\\Delta t_x = \\infty$ but a finite $\\Delta t_{x^2}$ (true).'
      },
      {
        id: 'p7', level: 3, type: 'expr', tag: 'A relation that is tight',
        prompt: 'A two-state system has $H = \\begin{pmatrix} \\varepsilon/2 & 0 \\\\ 0 & -\\varepsilon/2 \\end{pmatrix}$ and starts in $\\cos\\tfrac\\theta2\\ket1 + \\sin\\tfrac\\theta2\\ket2$, with $0 < \\theta < \\pi$. Watch the observable $B = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}$ from Lesson 3.8. Find $\\sigma_H\\,\\Delta t_B$ at time $t$, in units of $\\hbar$, for $0 < \\varepsilon t/\\hbar < \\pi$. Enter it in terms of `theta` and `u`, where $u = \\varepsilon t/\\hbar$.',
        answer: 'sqrt(1 - sin(theta)^2*cos(u)^2)/(2*sin(u))', vars: { theta: [0.2, 2.9], u: [0.2, 2.9] }, placeholder: 'sqrt(...)/(2*sin(u))',
        hints: ['At time $t$ the components are $\\cos\\tfrac\\theta2\\,e^{-iu/2}$ and $\\sin\\tfrac\\theta2\\,e^{iu/2}$. Then $\\expval{B} = c_1^*c_2 + c_2^*c_1 = \\sin\\theta\\cos u$, and $B^2$ is the identity.', '$\\sigma_H = \\tfrac{\\varepsilon}{2}\\sin\\theta$, $\\ \\sigma_B^2 = 1 - \\sin^2\\theta\\cos^2u$, and $\\abs{\\dd\\expval{B}/\\dd t} = \\tfrac{\\varepsilon}{\\hbar}\\sin\\theta\\,\\sin u$.'],
        solution: 'Each component turns at its own rate: $c_1 = \\cos\\tfrac\\theta2\\,e^{-iu/2}$ and $c_2 = \\sin\\tfrac\\theta2\\,e^{iu/2}$. So $\\expval{B} = c_1^*c_2 + c_2^*c_1 = 2\\cos\\tfrac\\theta2\\sin\\tfrac\\theta2\\cos u = \\sin\\theta\\cos u$, and since $B^2 = \\mathbf 1$, $\\sigma_B^2 = 1 - \\sin^2\\theta\\cos^2u$. The energies $\\pm\\varepsilon/2$ have probabilities $\\cos^2\\tfrac\\theta2$ and $\\sin^2\\tfrac\\theta2$, so $\\expval{H} = \\tfrac\\varepsilon2\\cos\\theta$, $\\expval{H^2} = \\tfrac{\\varepsilon^2}{4}$, and $\\sigma_H = \\tfrac\\varepsilon2\\sin\\theta$. The speed is $\\abs{\\dd\\expval{B}/\\dd t} = \\tfrac\\varepsilon\\hbar\\sin\\theta\\sin u$. Then $\\sigma_H\\Delta t_B = \\dfrac{\\varepsilon\\sin\\theta}{2}\\cdot\\dfrac{\\hbar\\sqrt{1 - \\sin^2\\theta\\cos^2u}}{\\varepsilon\\sin\\theta\\sin u} = \\dfrac{\\hbar}{2}\\,\\dfrac{\\sqrt{1 - \\sin^2\\theta\\cos^2u}}{\\sin u}$. Whenever $\\expval{B} = 0$, that is $\\cos u = 0$, this is exactly $\\hbar/2$, for every $\\theta$; for the equal mixture, $\\theta = \\pi/2$, it is $\\hbar/2$ at every moment. Unlike the oscillator example of the lecture, this state changes as fast as the relation allows: in a two-state system $f$ and $g$ are always parallel (Lesson 3.8, Problem 8), so only the real part of $z$ can keep the bound from being reached.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Inside the line',
        prompt: 'A spectral line has the Lorentzian shape $\\rho(E) = \\dfrac{\\Gamma/2\\pi}{(E - E_0)^2 + (\\Gamma/2)^2}$. What fraction of the emitted photons have energies within $\\Gamma$ of the center, $\\abs{E - E_0} < \\Gamma$? Then explain why $\\rho$ has no finite standard deviation.',
        answer: 0.7048, tol: 0.01,
        hints: ['Substitute $u = 2(E - E_0)/\\Gamma$. The density becomes $\\frac{1}{\\pi}\\frac{\\dd u}{1 + u^2}$.', '$\\abs{E - E_0} < \\Gamma$ means $\\abs{u} < 2$.'],
        solution: 'With $u = 2(E - E_0)/\\Gamma$, $\\rho\\,\\dd E = \\frac1\\pi\\frac{\\dd u}{1 + u^2}$, so the fraction is $\\frac1\\pi\\big[\\arctan u\\big]_{-2}^{2} = \\frac2\\pi\\arctan 2 = 0.705$. (Within $\\pm\\Gamma/2$, the half maximum points, it is exactly one half.) Far from the center, $(E - E_0)^2\\rho(E) \\to \\Gamma/2\\pi$, a constant, so $\\int (E - E_0)^2\\rho\\,\\dd E$ diverges and the standard deviation is infinite. That is why linewidths are quoted as full widths at half maximum.'
      }
    ],
    keyIdeas: [
      'Time is a parameter in quantum mechanics, not an observable, so there is no $\\sigma_t$; $\\Delta t$ must be defined through something that changes.',
      'Combining Robertson with $\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}}$ gives $\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$, with $\\Delta t_Q = \\sigma_Q/\\abs{\\dd\\expval{Q}/\\dd t}$: sharp energy means slow change.',
      'Applied to the projector onto the initial state, the relation becomes a speed limit: no state becomes orthogonal to its start faster than $\\pi\\hbar/2\\sigma_H$, and equal two-level mixtures reach it.',
      'The relation does not allow energy to be borrowed, and $\\Delta t$ depends on the observable watched. The lifetime–linewidth link $\\Gamma = \\hbar/\\tau$ is a related statement about the width of a Lorentzian.'
    ],
    equations: [
      { label: 'Rate of change (Lesson 3.12)', tex: '\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}}' },
      { label: 'Energy–time relation', tex: '\\sigma_H\\,\\Delta t_Q \\ge \\frac{\\hbar}{2}, \\qquad \\Delta t_Q = \\frac{\\sigma_Q}{\\abs{\\dd\\expval{Q}/\\dd t}}' },
      { label: 'Speed limit', tex: 't_\\perp \\ge \\frac{\\pi\\hbar}{2\\sigma_H}' },
      { label: 'Lifetime and linewidth', tex: '\\Gamma = \\frac{\\hbar}{\\tau}, \\qquad \\Delta\\nu = \\frac{1}{2\\pi\\tau}' }
    ],
    terms: [
      { term: 'Energy–time relation', def: '$\\sigma_H\\,\\Delta t_Q \\ge \\hbar/2$, where $\\Delta t_Q$ is the time for $\\expval{Q}$ to change by $\\sigma_Q$ at its present rate. It limits how fast a state can change.' },
      { term: 'Survival probability', def: '$S(t) = \\abs{\\braket{\\Psi(0)}{\\Psi(t)}}^2$, the chance that a test for the starting state still succeeds at time $t$.' },
      { term: 'Quantum speed limit', def: 'The bound $t_\\perp \\ge \\pi\\hbar/2\\sigma_H$ on the time a state needs to become orthogonal to where it started.' },
      { term: 'Lifetime', def: 'The time $\\tau$ in the decay law $e^{-t/\\tau}$ for the probability that an unstable state has not yet decayed.' },
      { term: 'Natural linewidth', def: 'The full width at half maximum $\\Gamma = \\hbar/\\tau$ of the Lorentzian line emitted by a state of lifetime $\\tau$.' }
    ],
    further: [
      'The relation in this form, and the speed limit of the first worked example, are due to L. Mandelstam and I. Tamm (1945). The argument that no Hermitian time operator can satisfy $\\comm{\\op T}{\\op H} = i\\hbar$ when the energy has a lowest value is due to W. Pauli (1933).',
      'Lesson 3.12 proves the rate-of-change formula borrowed here, and Unit 6 derives decay rates and line shapes from time-dependent perturbation theory.'
    ]
  });

  // =====================================================================================
  // 3.10  Two-state systems
  // =====================================================================================
  // The two lowest states of the symmetric double well V = 2.5 (x²/4 − 1)², ħ = m = 1, computed on first use.
  // L and R are the left- and right-localized combinations (even ± odd)/√2 (adapted from edition 1).
  let DWC = null;
  function dwStates() {
    if (DWC) return DWC;
    const V = x => 2.5 * Math.pow(x * x / 4 - 1, 2);
    const r = QM.num.boundStates({ V: V, xmin: -4.6, xmax: 4.6, n: 520, count: 2 });
    const xs = Array.from(r.x), ev = Array.from(r.psi[0]), od = Array.from(r.psi[1]);
    let sl = 0; for (let i = 0; i < xs.length; i++) if (xs[i] < 0) sl += od[i];
    if (sl < 0) for (let i = 0; i < od.length; i++) od[i] = -od[i];
    let se = 0; for (let i = 0; i < xs.length; i++) se += ev[i];
    if (se < 0) for (let i = 0; i < ev.length; i++) ev[i] = -ev[i];
    DWC = { x: xs, V: xs.map(V), ev: ev, od: od, L: ev.map((v, i) => (v + od[i]) * Math.SQRT1_2), R: ev.map((v, i) => (v - od[i]) * Math.SQRT1_2), E0: 0.5 * (r.E[0] + r.E[1]) };
    return DWC;
  }
  function densityOn(g, F, xs, amp, base, sc, color, a) {
    const ys = amp.map(v => base + sc * v * v);
    g.area(F, xs, ys, { base: base, color: color, alpha: 0.3 * a });
    g.path(F, xs, ys, { color: color, width: 2.5, alpha: a });
  }

  QM.lesson({
    id: 'q3l10',
    title: 'Two-state systems',
    hook: 'Two-by-two matrices show superposition, interference, and oscillation completely.',
    objectives: [
      'Write the Hamiltonian of a two-state system as a $2\\times2$ Hermitian matrix, and find its energies and stationary states.',
      'Evolve a state by expanding it in the energy basis, and derive $P_2(t) = \\sin^2(At/\\hbar)$ for two coupled identical states.',
      'State Rabi’s formula for unequal energies, check it in limiting cases, and use it to predict how much probability can move.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.10', title: 'Two-state systems', sub: 'Two-by-two matrices with superposition, interference, and oscillation built in' },
        say: ['The smallest space of states that can hold a superposition has just two dimensions.', 'Everything in this lesson is a two by two matrix, yet it contains stationary states, interference, and oscillation, all solved exactly.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['An electron with two places to be', 'The Schrödinger equation as a $2\\times2$ matrix equation', 'Energies and stationary states: coupling splits the level', 'Time evolution: the electron tunnels back and forth', 'Unequal energies and Rabi’s formula'] },
        say: ['Here is the plan.', 'We start with a physical picture: an electron that can sit in one of two places.', 'Then we write its Schrödinger equation as a two by two matrix equation.', 'The eigenvalues and eigenvectors of that matrix give the energies and the stationary states.', 'Expanding in those states, we watch the electron tunnel back and forth.', 'Finally, we let the two places differ in energy, which leads to Rabi’s formula.'],
        hold: 1
      },
      {
        section: 'Two places to be',
        show: {
          type: 'canvas', title: 'An electron with two places to be',
          setup(g) { g.state.dw = dwStates(); },
          draw(g, s) {
            const c = g.c, D = g.state.dw, a0 = g.alpha(s, 0, 0.6);
            const F = g.frame(100, 190, 640, 380, [-4.2, 4.2], [-0.1, 3.1]);
            g.ctx.globalAlpha = a0; g.potential(F, D.x, D.V, { alpha: 0.5 }); g.ctx.globalAlpha = 1;
            g.hline(F, D.E0, { color: c.fg3, width: 1, alpha: 0.7 * a0, x0: -3.7, x1: 3.7 });
            densityOn(g, F, D.x, D.L, D.E0, 1.15, c.purple, a0);
            densityOn(g, F, D.x, D.R, D.E0, 1.15, c.teal, a0);
            g.tex('k1', '\\ket{1}', F.X(-2), F.Y(D.E0 + 1.3), { size: 34, color: c.purple, alpha: a0 });
            g.tex('k2', '\\ket{2}', F.X(2), F.Y(D.E0 + 1.3), { size: 34, color: c.teal, alpha: a0 });
            g.text('left dot', F.X(-2), F.Y(0) + 30, { size: 19, color: c.fg2, align: 'center', alpha: a0 });
            g.text('right dot', F.X(2), F.Y(0) + 30, { size: 19, color: c.fg2, align: 'center', alpha: a0 });
            g.text('barrier', F.X(0), F.Y(2.5) - 18, { size: 17, color: c.fg3, align: 'center', alpha: a0 });
            const a1 = g.alpha(s, 1, 0.5);
            g.text('THE SAME MATHEMATICS', 776, 222, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            ['**Spin one-half**: up or down along an axis', '**A molecule** with two mirror-image shapes', '**A photon**: horizontal or vertical polarization', '**An atom** with two levels tuned to a laser'].forEach((t, i) => {
              const a = s.cue >= 1 ? g.ease((s.T - s.cues[1] - 0.45 * i) / 0.5) : 0;
              g.md('o' + i, t, 776, 276 + 84 * i, { size: 22, color: c.fg2, anchor: 'w', width: 430, alpha: a });
            });
            g.tex('st', '\\ket{\\Psi} = c_1\\ket{1} + c_2\\ket{2} = \\begin{pmatrix} c_1 \\\\ c_2 \\end{pmatrix}, \\qquad \\abs{c_1}^2 + \\abs{c_2}^2 = 1', 640, 632, { size: 28, alpha: g.alpha(s, 2) });
          }
        },
        say: [
          'Picture an electron in two neighboring quantum dots: tiny islands in a semiconductor, separated by a thin barrier. It can sit in the left dot, which we call state one, or in the right dot, state two.',
          'The same mathematics describes a spin one-half, a molecule with two mirror-image shapes, the polarization of a photon, and an atom with two levels tuned to a laser.',
          'Any state is a combination of the two, with squared magnitudes that add to one. In components it is a column vector with two complex entries, as in Lesson M3.3.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The Schrödinger equation as a matrix equation', size: 'sm',
          lines: [
            { tex: 'i\\hbar\\,\\dv{}{t}\\big(c_1\\ket1 + c_2\\ket2\\big) = \\op H\\,\\big(c_1\\ket1 + c_2\\ket2\\big)', note: 'put the state into the equation', at: 0 },
            { tex: 'i\\hbar\\,\\dot c_1 = H_{11}c_1 + H_{12}c_2, \\qquad i\\hbar\\,\\dot c_2 = H_{21}c_1 + H_{22}c_2', note: 'bracket with $\\bra1$, then $\\bra2$; $H_{mn} = \\mel{m}{\\op H}{n}$ (Lesson 3.3)', at: 1 },
            { tex: 'i\\hbar\\,\\dv{}{t}\\begin{pmatrix} c_1 \\\\ c_2 \\end{pmatrix} = \\begin{pmatrix} H_{11} & H_{12} \\\\ H_{21} & H_{22} \\end{pmatrix}\\begin{pmatrix} c_1 \\\\ c_2 \\end{pmatrix}', at: 2, box: true },
            { tex: 'H_{11},\\ H_{22} \\ \\text{real}, \\qquad H_{21} = H_{12}^*', note: 'Hermitian (Lesson 3.4)', at: 3 }
          ]
        },
        say: [
          'Put this state into the Schrödinger equation. The time derivative acts only on the coefficients, since the basis states do not change.',
          'Take the bracket of both sides with bra one, and then with bra two. Each gives one equation, and the numbers H m n are the matrix elements of the Hamiltonian, from Lesson 3.3.',
          'Together they form a matrix equation: i h bar times the rate of change of the column of coefficients equals the Hamiltonian matrix times that column.',
          'The Hamiltonian is Hermitian, so its diagonal entries are real, and its two off-diagonal entries are complex conjugates of each other.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Two identical dots', size: 'sm',
          lines: [
            { tex: 'H = \\begin{pmatrix} E_0 & -A \\\\ -A & E_0 \\end{pmatrix}, \\qquad A > 0', note: 'equal energies on the diagonal; coupling $-A$ off it', at: 0, box: true },
            { tex: '\\det(H - \\lambda\\mathbf 1) = (E_0 - \\lambda)^2 - A^2 = 0', note: 'the characteristic equation (Lesson M3.5)', at: 1 },
            { tex: 'E_0 - \\lambda = \\pm A \\quad\\Longrightarrow\\quad \\lambda = E_0 \\mp A', note: 'take square roots', at: 2 },
            { tex: '\\lambda = E_0 - A: \\quad A\\,c_1 - A\\,c_2 = 0 \\ \\Longrightarrow\\ \\ket{+} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 + \\ket2\\big)', note: 'first row of $(H - \\lambda\\mathbf 1)\\,c = 0$', at: 3 },
            { tex: '\\lambda = E_0 + A: \\quad -A\\,c_1 - A\\,c_2 = 0 \\ \\Longrightarrow\\ \\ket{-} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 - \\ket2\\big)', at: 4 }
          ]
        },
        say: [
          'For two identical dots, both diagonal entries equal E nought, the energy of a dot on its own. The off-diagonal entry, minus A, lets the electron leak through the barrier. We take A positive.',
          'Find the energies as in Lesson M3.5. The determinant of H minus lambda times the identity is E nought minus lambda, squared, minus A squared. Set it to zero.',
          'So E nought minus lambda is plus or minus A, and the two energies are E nought minus A and E nought plus A.',
          'For the lower energy, the first row of the eigenvector equation reads A c one minus A c two equals zero. The two components are equal: the symmetric state, called plus.',
          'For the upper energy, the components are opposite: the antisymmetric state, called minus. Both carry the factor one over root two, which normalizes them.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Coupling splits the level',
          setup(g) { g.state.dw = dwStates(); },
          draw(g, s) {
            const c = g.c, D = g.state.dw, yE = 400, Am = 92;
            const a0 = g.alpha(s, 0, 0.6), u = s.cue >= 1 ? easeIO((s.T - s.cues[1]) / 2.2) : 0, a1 = g.alpha(s, 1, 0.5);
            const yU = yE - Am * u, yL = yE + Am * u;
            g.line(110, yE, 200, yE, { color: c.purple, width: 4, alpha: a0 });
            g.line(460, yE, 550, yE, { color: c.teal, width: 4, alpha: a0 });
            g.tex('l1', '\\ket{1}', 155, yE + 34, { size: 28, color: c.purple, alpha: a0 });
            g.tex('l2', '\\ket{2}', 505, yE + 34, { size: 28, color: c.teal, alpha: a0 });
            g.tex('e0', 'E_0', 96, yE, { size: 26, color: c.fg2, anchor: 'e', alpha: a0 });
            g.md('deg', 'degenerate without coupling', 330, 230, { size: 21, color: c.fg2, alpha: a0 * (1 - a1) });
            if (a1 > 0) {
              [yU, yL].forEach(y => { g.line(200, yE, 265, y, { color: c.fg3, width: 1.2, alpha: a1 }); g.line(460, yE, 395, y, { color: c.fg3, width: 1.2, alpha: a1 }); });
              g.line(265, yU, 395, yU, { color: c.coral, width: 4, alpha: a1 });
              g.line(265, yL, 395, yL, { color: c.sky, width: 4, alpha: a1 });
              g.tex('eu', 'E_0 + A', 330, yU - 30, { size: 26, color: c.coral, alpha: a1 * u });
              g.tex('el', 'E_0 - A', 330, yL + 32, { size: 26, color: c.sky, alpha: a1 * u });
            }
            const a2 = g.alpha(s, 2, 0.6);
            if (a2 > 0) {
              g.arrow(318, yE, 318, yU + 5, { color: c.gold, width: 2, head: 10, alpha: a2 });
              g.arrow(318, yE, 318, yL - 5, { color: c.gold, width: 2, head: 10, alpha: a2 });
              g.tex('sp', '2A', 330, yE, { size: 24, color: c.gold, anchor: 'w', alpha: a2 });
              [[D.od, c.coral, 210, 'up', '\\ket{-} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 - \\ket2\\big)'], [D.ev, c.sky, 440, 'lo', '\\ket{+} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 + \\ket2\\big)']].forEach(([psi, col, y, key, lab]) => {
                const F = g.frame(640, y, 540, 150, [-4.2, 4.2], [-0.95, 0.95]);
                g.path(F, D.x, D.V.map(v => -0.9 + 0.55 * Math.min(v, 3.3)), { color: c.potentialLine, width: 1.2, alpha: 0.6 * a2 });
                g.hline(F, 0, { color: c.axis, alpha: a2 });
                g.path(F, D.x, psi, { color: col, width: 3, alpha: a2 });
                g.tex('w' + key, lab, F.x + F.w / 2, F.y - 14, { size: 25, color: col, alpha: a2 });
              });
              g.md('node', 'Even, no node: lower energy. Odd, a node at the barrier: higher energy.', 910, 632, { size: 21, color: c.fg2, width: 540, alpha: a2 });
            }
          }
        },
        say: [
          'Without coupling, the two dots have the same energy, so the level is degenerate: two states, one energy.',
          'Switch on the coupling and the level splits in two, A below and A above E nought.',
          'In a real double well these are the two lowest stationary states: an even one with no node, and an odd one with a node at the barrier. Their gap, two A, is called the tunneling splitting.'
        ],
        ask: { q: 'The electron is in the lower stationary state $\\ket{+} = \\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)$. What happens to the probability of finding it in the left dot as time passes?', choices: ['It stays at $\\tfrac12$ forever', 'It swings between $0$ and $1$', 'It starts at $\\tfrac12$ and decays to $0$', 'It is undefined until it is measured'], answer: 0, explain: '$\\ket{+}$ is an energy eigenstate, so it only picks up the overall phase $e^{-i(E_0 - A)t/\\hbar}$, and no probability changes (Lesson 2.2). The electron is shared equally between the dots, permanently. Motion needs a mixture of the two energies.' }
      },
      {
        section: 'Time evolution',
        show: {
          type: 'eq', title: 'The recipe: expand in the energy basis',
          lines: [
            { tex: '\\ket{\\Psi(0)} = \\sum_n c_n\\ket{E_n}, \\qquad c_n = \\braket{E_n}{\\Psi(0)}', note: 'expand the starting state (Lesson 3.6)', at: 0 },
            { tex: '\\ket{\\Psi(t)} = \\sum_n c_n\\,e^{-iE_nt/\\hbar}\\ket{E_n}', note: 'each stationary state turns at its own rate (Lesson 2.3)', at: 1, box: true },
            { tex: '\\text{diagonalize} \\ \\to\\ \\text{expand} \\ \\to\\ \\text{attach phases} \\ \\to\\ \\text{change back}', at: 2 }
          ]
        },
        say: [
          'To evolve any state, use the method of Lesson 2.3, which works in any number of dimensions. Expand the starting state in the energy eigenstates; each coefficient is a bracket.',
          'Each stationary state then turns in the complex plane at its own rate, E n over h bar. So attach the phase e to the minus i E n t over h bar to each term.',
          'That is the whole recipe: diagonalize, expand, attach the phases, and change back to the basis you care about.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Starting in the left dot', size: 'sm',
          lines: [
            { tex: '\\ket1 = \\tfrac{1}{\\sqrt2}\\big(\\ket{+} + \\ket{-}\\big)', note: 'add the two eigenvectors and divide by $\\sqrt2$', at: 0 },
            { tex: '\\ket{\\Psi(t)} = \\tfrac{1}{\\sqrt2}\\Big(e^{-i(E_0 - A)t/\\hbar}\\ket{+} + e^{-i(E_0 + A)t/\\hbar}\\ket{-}\\Big)', note: 'attach the phases', at: 1 },
            { tex: '= \\tfrac{1}{\\sqrt2}\\,e^{-iE_0t/\\hbar}\\Big(e^{iAt/\\hbar}\\ket{+} + e^{-iAt/\\hbar}\\ket{-}\\Big)', note: 'factor out the common phase', at: 2 },
            { tex: '= e^{-iE_0t/\\hbar}\\Big(\\frac{e^{iAt/\\hbar} + e^{-iAt/\\hbar}}{2}\\,\\ket1 + \\frac{e^{iAt/\\hbar} - e^{-iAt/\\hbar}}{2}\\,\\ket2\\Big)', note: 'substitute $\\ket{\\pm} = (\\ket1 \\pm \\ket2)/\\sqrt2$ and collect', at: 3 }
          ]
        },
        say: [
          'Now start the electron in the left dot. Adding the two eigenvectors and dividing by root two gives exactly state one.',
          'Attach the phases. The two components turn at slightly different rates, because their energies differ by two A.',
          'Factor out the common phase, e to the minus i E nought t over h bar. It is the same for both terms, so it can never affect a probability.',
          'Change back to the dot basis: substitute the two eigenvectors, and collect the coefficients of state one and of state two.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The electron tunnels back and forth',
          lines: [
            { tex: '\\ket{\\Psi(t)} = e^{-iE_0t/\\hbar}\\Big(\\cos\\frac{At}{\\hbar}\\,\\ket1 + i\\sin\\frac{At}{\\hbar}\\,\\ket2\\Big)', note: 'Euler: $\\tfrac12(e^{i\\theta} + e^{-i\\theta}) = \\cos\\theta$, $\\ \\tfrac12(e^{i\\theta} - e^{-i\\theta}) = i\\sin\\theta$', at: 0, box: true },
            { tex: 'P_1(t) = \\cos^2\\frac{At}{\\hbar}, \\qquad P_2(t) = \\sin^2\\frac{At}{\\hbar}', at: 1 },
            { tex: 't = \\frac{\\pi\\hbar}{2A}: \\quad P_2 = 1', note: 'complete transfer to the right dot', at: 2, box: true }
          ]
        },
        say: [
          'Euler’s formula, from Lesson M1.3, turns the two brackets into a cosine and i times a sine.',
          'So the probability of the left dot is cosine squared of A t over h bar, and of the right dot, sine squared. They add to one at every moment.',
          'At t equal to pi h bar over two A, the electron is certainly in the right dot. Then it comes back, and the cycle repeats.',
          'In words: the coupling sets the pace. A thicker barrier means a weaker coupling, slower tunneling, and a longer transfer time, pi h bar over two A.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Tunneling back and forth',
          setup(g) { g.state.dw = dwStates(); },
          draw(g, s) {
            const c = g.c, D = g.state.dw, n = D.x.length;
            const F = g.frame(110, 160, 1060, 270, [-4.2, 4.2], [-0.1, 2.9]);
            g.potential(F, D.x, D.V, { alpha: 0.5 });
            const tau = (PI / 8) * s.T, gph = 0.9 * s.T, cg = Math.cos(gph), sg = Math.sin(gph);
            const re = new Array(n), im = new Array(n);
            for (let i = 0; i < n; i++) { const ar = Math.cos(tau) * D.L[i], ai = Math.sin(tau) * D.R[i]; re[i] = ar * cg + ai * sg; im[i] = ai * cg - ar * sg; }
            g.phaseArea(F, D.x, re, im, { base: D.E0, scale: 1.15, alpha: 0.95, outlineColor: '#F8F8F8' });
            g.text('left dot', F.X(-2), F.Y(0) + 26, { size: 18, color: c.fg2, align: 'center' });
            g.text('right dot', F.X(2), F.Y(0) + 26, { size: 18, color: c.fg2, align: 'center' });
            const a1 = g.alpha(s, 1, 0.6), T3 = 3 * PI;
            const G = g.frame(180, 488, 920, 128, [0, T3], [0, 1]);
            g.ctx.save(); g.ctx.globalAlpha = a1;
            g.grid(G, { yticks: [0, 0.5, 1], xticks: [0.5, 1, 1.5, 2, 2.5, 3].map(k => k * PI), fmtX: v => ['πħ/2A', 'πħ/A', '3πħ/2A', '2πħ/A', '5πħ/2A', '3πħ/A'][Math.round(2 * v / PI) - 1] || '' });
            g.ctx.restore();
            const tm = Math.min(tau, T3);
            if (a1 > 0) {
              g.fn(G, t => Math.pow(Math.cos(t), 2), { color: c.purple, width: 2.5, from: 0, to: Math.max(1e-3, tm), alpha: a1 });
              g.fn(G, t => Math.pow(Math.sin(t), 2), { color: c.teal, width: 2.5, from: 0, to: Math.max(1e-3, tm), alpha: a1 });
              g.dot(G.X(tm), G.Y(Math.pow(Math.cos(tm), 2)), { r: 6, color: c.purple, alpha: a1 });
              g.dot(G.X(tm), G.Y(Math.pow(Math.sin(tm), 2)), { r: 6, color: c.teal, alpha: a1 });
              g.tex('p1', 'P_1', G.x - 52, G.Y(0.85), { size: 24, color: c.purple, alpha: a1 });
              g.tex('p2', 'P_2', G.x - 52, G.Y(0.2), { size: 24, color: c.teal, alpha: a1 });
            }
            const a2 = g.alpha(s, 2, 0.6);
            if (a2 > 0) {
              g.vline(G, PI / 4, { color: c.gold, width: 2, alpha: a2 });
              g.md('half', '$P_1 = P_2$: which state?', G.X(PI / 4) + 12, G.y - 16, { size: 21, color: c.gold, anchor: 'w', alpha: a2 });
            }
          }
        },
        say: [
          'Here it is in a real double well. The probability drains through the barrier into the right dot, then flows back, again and again.',
          'Below, purple is the left dot and teal the right. They trade places smoothly, at a pace set by the splitting.',
          'At the moment the two probabilities are equal, which state is the electron in?'
        ],
        ask: {
          q: 'At $t = \\pi\\hbar/4A$ the electron is equally likely to be in either dot. Which state is it in, up to an overall phase?',
          choices: ['The lower stationary state $\\ket{+} = \\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)$', 'The upper stationary state $\\ket{-} = \\tfrac{1}{\\sqrt2}(\\ket1 - \\ket2)$', '$\\tfrac{1}{\\sqrt2}(\\ket1 + i\\ket2)$', 'No single state: half the electrons are on the left and half on the right'],
          answer: 2,
          explain: 'Put $At/\\hbar = \\pi/4$ into $\\cos\\frac{At}{\\hbar}\\ket1 + i\\sin\\frac{At}{\\hbar}\\ket2$. The probabilities match those of $\\ket{\\pm}$, but the relative phase $i$ makes it a different state, an equal mix of both energies. That is why it keeps moving, while $\\ket{+}$ or $\\ket{-}$ would sit still.'
        }
      },
      {
        section: 'Unequal energies',
        show: {
          type: 'eq', title: 'The general two-state Hamiltonian', size: 'sm',
          lines: [
            { tex: 'H = \\begin{pmatrix} E_0 + \\delta/2 & W \\\\ W^* & E_0 - \\delta/2 \\end{pmatrix}', note: '$\\delta$: the energy mismatch; $W$: the coupling, any complex number', at: 0 },
            { tex: '(E_0 - \\lambda)^2 - \\tfrac14\\delta^2 - \\abs{W}^2 = 0', note: 'the characteristic equation; $(a + b)(a - b) = a^2 - b^2$ and $WW^* = \\abs{W}^2$', at: 1 },
            { tex: 'E_\\pm = E_0 \\pm \\tfrac12\\,\\Delta E, \\qquad \\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}', note: 'take square roots, as before', at: 2, box: true }
          ]
        },
        say: [
          'Now let the dots differ. Write the diagonal entries as E nought plus and minus half a mismatch delta, and let the coupling W be any complex number.',
          'The determinant of H minus lambda is a product of a sum and a difference, minus W times its conjugate. That gives E nought minus lambda, squared, minus a quarter delta squared, minus the squared magnitude of W.',
          'Setting it to zero and taking square roots gives two energies, E nought plus and minus half the splitting delta E, the square root of delta squared plus four times the squared magnitude of W.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Rabi’s formula, and three checks', size: 'sm',
          lines: [
            { tex: 'P_{1\\to2}(t) = \\frac{4\\abs{W}^2}{\\delta^2 + 4\\abs{W}^2}\\,\\sin^2\\frac{\\Delta E\\,t}{2\\hbar}', note: 'Rabi’s formula, derived from a picture in Lesson 3.11', at: 0, box: true },
            { tex: '\\delta = 0,\\ W = -A: \\quad \\Delta E = 2A, \\quad P_{1\\to2} = \\sin^2\\frac{At}{\\hbar}', note: 'the identical dots again', at: 1 },
            { tex: 't = 0: \\quad P_{1\\to2} = 0', note: 'the electron starts in dot 1', at: 2 },
            { tex: '\\delta \\gg \\abs{W}: \\quad P_{1\\to2} \\le \\frac{4\\abs{W}^2}{\\delta^2} \\ll 1', note: 'a large mismatch blocks the transfer', at: 3 }
          ]
        },
        say: [
          'Starting in state one, the probability of state two is given by Rabi’s formula. It oscillates at a rate set by the splitting, with an amplitude set by coupling against mismatch. Next lesson derives it; here we check it.',
          'With no mismatch and W equal to minus A, the splitting is two A and the amplitude is one, so we recover sine squared of A t over h bar.',
          'At t equal to zero it gives zero, as it must, since the electron starts in dot one.',
          'And when the mismatch is much larger than the coupling, the amplitude is tiny: the electron barely leaves home. In words: the transfer is complete only when the two energies match.'
        ],
        hold: 1.2
      },
      {
        show: { type: 'sim', title: 'Mismatch against coupling', sim: 'q3bTwoState', config: { delta: 0, W: 0.8, start: '1' }, cues: { 2: { tween: { delta: 2.4 }, at: 2, dur: 4 } }, rect: { x: 40, y: 125, w: 1200, h: 545 } },
        say: [
          'Here is the formula at work. The upper left panel shows the two energies as the mismatch changes. The lower panel shows the probabilities over time, starting in state one.',
          'With equal energies, the gold line marks an amplitude of one, and the probability of state two rises all the way to it.',
          'Now raise the mismatch. The energies push apart, the oscillation speeds up, and the largest probability shrinks.',
          'Notice that the two levels never cross. They come closest at zero mismatch, separated by twice the magnitude of W. This avoided crossing appears throughout physics and chemistry.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A two-state Hamiltonian is a $2\\times2$ Hermitian matrix: energies on the diagonal, coupling off it.',
            'Coupling splits a degenerate level into $E_0 \\mp A$, with symmetric and antisymmetric stationary states.',
            'Expand in the energy basis and attach phases: two coupled identical states trade probability as $\\sin^2(At/\\hbar)$.',
            'With a mismatch, $\\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}$, and only the fraction $4\\abs{W}^2/\\Delta E^2$ can move: Rabi’s formula.'
          ]
        },
        say: [
          'To recap.',
          'A two-state Hamiltonian is a two by two Hermitian matrix, with energies on the diagonal and coupling off it.',
          'Coupling splits a degenerate level into two, with symmetric and antisymmetric stationary states.',
          'Expanding in those states and attaching phases, two coupled identical states trade probability back and forth, completely.',
          'With a mismatch, the transfer is incomplete, as Rabi’s formula says. The next lesson turns every one of these results into a picture on a sphere.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3bTwoState', title: 'Two coupled states',
        config: { delta: 0, W: 1, start: '1' },
        intro: 'A two-state system with $H = \\begin{pmatrix} \\delta/2 & W \\\\ W^* & -\\delta/2 \\end{pmatrix}$, measured from the average energy $E_0$, in units with $\\hbar = 1$. The upper left panel shows the two energies against the mismatch $\\delta$, with the current value marked. The arrows show the complex amplitudes $c_1$ and $c_2$, and the lower panel shows $P_1(t)$ and $P_2(t)$.',
        tasks: [
          'With $\\delta = 0$ and $\\abs{W} = 1$, predict the time of the first complete transfer from $\\pi\\hbar/2\\abs{W}$, then check it against the lower panel. Watch the arrows: $c_2$ grows along the imaginary axis. Why there, and not along the real axis?',
          'Set $\\delta = 2$ with $\\abs{W} = 1$. Predict $\\Delta E$ and the largest $P_2$ from Rabi’s formula, then compare with the readouts and the gold line.',
          'Double both $\\delta$ and $\\abs{W}$, to $4$ and $2$. Predict what happens to the amplitude and the period before you look.',
          'Turn the coupling phase $\\chi$ through a full circle with $\\delta = 0$. Which panels change, and which do not? Explain with the second worked example.',
          'Choose the starting state $(\\ket1 + i\\ket2)/\\sqrt2$ with $\\delta = 0$ and $\\chi = \\pi$, so $W = -\\abs{W}$. Predict when the electron first reaches state 2 with certainty, then check. (Problem 7 does the algebra.)'
        ]
      },
      {
        sim: 'tdse', title: 'Tunneling in a real double well',
        config: { preset: 'doublewell', presets: ['doublewell'], speed: 2, k0: 0, sigma: 0.5 },
        intro: 'The full Schrödinger equation for the double well $V(x) = V_0\\,(x^2/4 - 1)^2$, solved on a grid with $\\hbar = m = 1$. The packet starts as a Gaussian in the left well, close to the left-localized combination of the two lowest stationary states. Watch the readouts **P(left of 0)** and **P(right of 0)** together with the time $t$.',
        tasks: [
          'With the default barrier, $V_0 = 1.2$, the two lowest energies are $E_1 = 0.648$ and $E_2 = 0.745$. Predict the time of the first complete transfer, $\\pi\\hbar/(E_2 - E_1)$, then watch **P(right of 0)** and note when it peaks.',
          'Raise $V_0$ to $2.0$ and press **Reset**. The splitting is now $0.048$. Predict the new transfer time, then measure it. How strongly does the barrier height control the tunneling time?',
          'Lower $V_0$ to $0.6$ and press **Reset**. Now only about 84 percent of the starting packet is in the two lowest states. Predict whether P(right of 0) still follows a clean $\\sin^2$ curve, then watch.'
        ]
      }
    ],
    examples: [
      {
        title: 'An electron in a double quantum dot',
        prompt: 'Two identical quantum dots are coupled with tunneling amplitude $A = 20\\ \\mu\\text{eV}$. (a) Find the splitting, the frequency of the probability oscillation, and the time for a complete transfer from the left dot to the right. (b) A gate voltage now raises the left dot by $\\delta = 30\\ \\mu\\text{eV}$ relative to the right. Find the largest probability of reaching the right dot and the time it first occurs. Use $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$ and $h = 4.136\\times10^{-15}\\ \\text{eV·s}$.',
        steps: [
          '**Splitting.** The energies are $E_0 \\mp A$, so $\\Delta E = 2A = 40\\ \\mu\\text{eV}$.',
          '**Oscillation frequency.** $P_2 = \\sin^2(At/\\hbar) = \\tfrac12\\big(1 - \\cos(2At/\\hbar)\\big)$ oscillates at angular frequency $2A/\\hbar = \\Delta E/\\hbar$, so $f = \\Delta E/h = 40\\times10^{-6}/4.136\\times10^{-15}\\ \\text{Hz} = 9.67\\ \\text{GHz}$, a microwave frequency.',
          '**Transfer time.** $P_2 = 1$ first when $At/\\hbar = \\pi/2$: $t = \\dfrac{\\pi\\hbar}{2A} = \\dfrac{\\pi(6.582\\times10^{-16})}{4.0\\times10^{-5}}\\ \\text{s} = 51.7\\ \\text{ps}$.',
          '**(b) The new splitting.** Now $\\abs{W} = 20\\ \\mu\\text{eV}$ and $\\delta = 30\\ \\mu\\text{eV}$, so $\\Delta E = \\sqrt{30^2 + 4(20)^2}\\ \\mu\\text{eV} = \\sqrt{900 + 1600}\\ \\mu\\text{eV} = 50\\ \\mu\\text{eV}$.',
          '**Largest transfer.** $\\dfrac{4\\abs{W}^2}{\\Delta E^2} = \\dfrac{1600}{2500} = 0.64$.',
          '**When.** $\\sin^2(\\Delta E\\,t/2\\hbar) = 1$ first at $t = \\pi\\hbar/\\Delta E = \\pi(6.582\\times10^{-16})/(5.0\\times10^{-5})\\ \\text{s} = 41.4\\ \\text{ps}$: sooner than before, but less complete.'
        ],
        takeaway: 'Compute the splitting $\\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}$ first. It sets the time scale, and the ratio $4\\abs{W}^2/\\Delta E^2$ sets how much probability can move.'
      },
      {
        title: 'Does the phase of the coupling matter?',
        prompt: 'Two identical states are coupled by a complex amplitude: $H = \\begin{pmatrix} E_0 & W \\\\ W^* & E_0 \\end{pmatrix}$ with $W = \\abs{W}e^{i\\chi}$. The system starts in $\\ket1$. Find $\\ket{\\Psi(t)}$ and $P_2(t)$, and decide whether $\\chi$ affects the transfer.',
        steps: [
          '**Energies.** $\\det(H - \\lambda\\mathbf 1) = (E_0 - \\lambda)^2 - WW^* = (E_0 - \\lambda)^2 - \\abs{W}^2 = 0$, so $\\lambda = E_0 \\pm \\abs{W}$.',
          '**Upper eigenvector.** For $\\lambda = E_0 + \\abs{W}$ the first row reads $-\\abs{W}c_1 + Wc_2 = 0$, so $c_2 = \\frac{\\abs{W}}{W}c_1 = e^{-i\\chi}c_1$: $\\ket{u} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 + e^{-i\\chi}\\ket2\\big)$.',
          '**Lower eigenvector.** For $\\lambda = E_0 - \\abs{W}$: $\\abs{W}c_1 + Wc_2 = 0$, so $c_2 = -e^{-i\\chi}c_1$: $\\ket{d} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 - e^{-i\\chi}\\ket2\\big)$.',
          '**Expand the start.** Adding the two, $\\ket{u} + \\ket{d} = \\sqrt2\\,\\ket1$, so $\\ket1 = \\tfrac{1}{\\sqrt2}\\big(\\ket{u} + \\ket{d}\\big)$.',
          '**Attach phases.** With $\\theta = \\abs{W}t/\\hbar$: $\\ket{\\Psi(t)} = \\tfrac{1}{\\sqrt2}e^{-iE_0t/\\hbar}\\big(e^{-i\\theta}\\ket{u} + e^{i\\theta}\\ket{d}\\big)$.',
          '**Change back.** Collecting terms, $\\ket{\\Psi(t)} = e^{-iE_0t/\\hbar}\\big(\\cos\\theta\\,\\ket1 - i\\,e^{-i\\chi}\\sin\\theta\\,\\ket2\\big)$, using $\\tfrac12(e^{-i\\theta} + e^{i\\theta}) = \\cos\\theta$ and $\\tfrac12(e^{-i\\theta} - e^{i\\theta}) = -i\\sin\\theta$.',
          '**The phase drops out.** $P_2 = \\abs{-i\\,e^{-i\\chi}\\sin\\theta}^2 = \\sin^2(\\abs{W}t/\\hbar)$ for every $\\chi$. Check: $\\chi = \\pi$ gives $W = -\\abs{W}$ and the amplitude $+i\\sin\\theta$, the lecture’s result.'
        ],
        takeaway: 'The phase of the coupling changes only the phase of the amplitude that arrives in $\\ket2$, never the probability. For transfer from $\\ket1$, only $\\abs{W}$ and $\\delta$ matter.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Splitting',
        prompt: 'An electron shared by two identical sites has $H = \\begin{pmatrix} 1.20 & -0.30 \\\\ -0.30 & 1.20 \\end{pmatrix}$ in eV. What is the splitting between its two energies, in eV?',
        answer: 0.6, units: 'eV',
        hints: ['The energies are $E_0 \\mp A$ with $E_0 = 1.20$ eV and $A = 0.30$ eV.'],
        solution: 'The energies are $1.20 - 0.30 = 0.90$ eV and $1.20 + 0.30 = 1.50$ eV, so the splitting is $2A = 0.60$ eV. Check: the trace, $2.40$ eV, equals the sum of the energies, and the determinant, $1.44 - 0.09 = 1.35\\ \\text{eV}^2$, equals their product.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Transfer time',
        prompt: 'Two identical coupled states have energies $50\\ \\mu\\text{eV}$ apart. The system starts in $\\ket1$. How long until it is certainly in $\\ket2$? Give the time in picoseconds, using $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$.',
        answer: 41.36, units: 'ps',
        hints: ['The splitting is $2A$, and $P_2 = \\sin^2(At/\\hbar)$ first reaches one when $At/\\hbar = \\pi/2$.'],
        solution: 'With $2A = 50\\ \\mu\\text{eV}$, the transfer time is $t = \\dfrac{\\pi\\hbar}{2A} = \\dfrac{\\pi(6.582\\times10^{-16})}{5.0\\times10^{-5}}\\ \\text{s} = 4.14\\times10^{-11}\\ \\text{s} = 41.4\\ \\text{ps}$, half a period of the probability oscillation.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Complete transfer',
        prompt: 'A system starts in $\\ket1$. For which Hamiltonian (in units of meV) does it reach $\\ket2$ with certainty at some later time?',
        choices: ['$\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 1 \\\\ 1 & 1 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 1 \\\\ 1 & -1 \\end{pmatrix}$'],
        answer: 0,
        why: ['Correct: equal diagonal entries mean no mismatch, so the Rabi amplitude is one.', 'The diagonal entries differ by $1$ meV, so the amplitude is $4/(1 + 4) = 0.8$.', 'With no coupling, $\\ket1$ is a stationary state and nothing moves.', 'The mismatch is $2$ meV and $\\abs{W} = 1$ meV, so the amplitude is $4/(4 + 4) = 0.5$.'],
        hints: ['Look for equal diagonal entries and a nonzero off-diagonal entry.'],
        solution: 'Rabi’s amplitude $4\\abs{W}^2/(\\delta^2 + 4\\abs{W}^2)$ equals one only when $\\delta = 0$ and $W \\ne 0$. Only the first matrix has equal diagonal entries and a nonzero coupling.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Detuned transfer',
        prompt: 'Two states have diagonal energies that differ by $\\delta = 0.50\\ \\text{meV}$, and the coupling between them has magnitude $\\abs{W} = 0.60\\ \\text{meV}$. The system starts in $\\ket1$. What is the largest probability of ever finding it in $\\ket2$?',
        answer: 0.8521, tol: 0.01,
        hints: ['First find $\\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}$.'],
        solution: '$\\Delta E = \\sqrt{0.25 + 4(0.36)}\\ \\text{meV} = \\sqrt{1.69}\\ \\text{meV} = 1.30\\ \\text{meV}$. The largest probability is $4\\abs{W}^2/\\Delta E^2 = 1.44/1.69 = 0.852$, reached first at $t = \\pi\\hbar/\\Delta E = 1.59\\ \\text{ps}$. A coupling comparable to the mismatch still moves most of the probability.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A snapshot',
        prompt: 'Two identical dots are coupled with $A = 10\\ \\mu\\text{eV}$, and the electron starts in the left dot. What is the probability of finding it in the right dot $20\\ \\text{ps}$ later? Use $\\hbar = 6.582\\times10^{-16}\\ \\text{eV·s}$.',
        answer: 0.0895, tol: 0.02,
        hints: ['$P_2 = \\sin^2(At/\\hbar)$. Compute $At/\\hbar$ first; it is a pure number, in radians.'],
        solution: '$At/\\hbar = \\dfrac{(1.0\\times10^{-5}\\ \\text{eV})(2.0\\times10^{-11}\\ \\text{s})}{6.582\\times10^{-16}\\ \\text{eV·s}} = 0.304$, so $P_2 = \\sin^2(0.304) = 0.0895$. The transfer time here is $\\pi\\hbar/2A = 103$ ps, so after a fifth of it only about nine percent has moved: the probability starts out growing like $(At/\\hbar)^2$.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'Eigenvalues',
        prompt: 'Find the larger eigenvalue of $\\begin{pmatrix} a & b - ic \\\\ b + ic & -a \\end{pmatrix}$, where $a$, $b$, and $c$ are real. Enter it in terms of `a`, `b`, and `c`.',
        answer: 'sqrt(a^2 + b^2 + c^2)', vars: { a: [0.2, 3], b: [0.2, 3], c: [0.2, 3] }, placeholder: 'sqrt(...)',
        hints: ['$\\det\\begin{pmatrix} a - \\lambda & b - ic \\\\ b + ic & -a - \\lambda\\end{pmatrix} = -(a - \\lambda)(a + \\lambda) - (b - ic)(b + ic)$.', '$(b - ic)(b + ic) = b^2 + c^2$, a real number, as it must be for a Hermitian matrix.'],
        solution: 'The determinant is $-(a - \\lambda)(a + \\lambda) - (b - ic)(b + ic) = \\lambda^2 - a^2 - b^2 - c^2$, which vanishes at $\\lambda = \\pm\\sqrt{a^2 + b^2 + c^2}$. The larger is $\\sqrt{a^2 + b^2 + c^2}$. In the lesson’s notation, $a = \\delta/2$ and $W = b - ic$, so $b^2 + c^2 = \\abs{W}^2$ and the splitting is $2\\sqrt{\\delta^2/4 + \\abs{W}^2} = \\sqrt{\\delta^2 + 4\\abs{W}^2}$, as it should be. The answer is the length of the vector $(b, c, a)$, a first sign of the picture in the next lesson.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A head start',
        prompt: 'Two identical dots have $H = \\begin{pmatrix} E_0 & -A \\\\ -A & E_0 \\end{pmatrix}$, and the electron starts in $\\tfrac{1}{\\sqrt2}\\big(\\ket1 + i\\ket2\\big)$. At what time does it first reach the right dot with certainty? Give $t$ in units of $\\hbar/A$.',
        answer: 0.7854, tol: 0.01,
        hints: ['Expand in $\\ket{\\pm}$: $\\tfrac{1}{\\sqrt2}(\\ket1 + i\\ket2) = \\tfrac12\\big[(1 + i)\\ket{+} + (1 - i)\\ket{-}\\big]$.', 'Attach $e^{iAt/\\hbar}$ to $\\ket{+}$ and $e^{-iAt/\\hbar}$ to $\\ket{-}$ (after removing $e^{-iE_0t/\\hbar}$), then take the component along $\\ket2$.'],
        solution: 'With $\\theta = At/\\hbar$, the component along $\\ket2$ is $c_2 = \\tfrac{1}{2\\sqrt2}\\big[(1 + i)e^{i\\theta} - (1 - i)e^{-i\\theta}\\big] = \\tfrac{1}{2\\sqrt2}\\big[2i\\sin\\theta + 2i\\cos\\theta\\big] = \\tfrac{i}{\\sqrt2}(\\sin\\theta + \\cos\\theta)$. So $P_2 = \\tfrac12(\\sin\\theta + \\cos\\theta)^2 = \\tfrac12(1 + \\sin2\\theta)$, which first reaches one at $2\\theta = \\pi/2$, that is $t = \\pi\\hbar/4A = 0.785\\,\\hbar/A$. This starting state is the lecture’s state at $t = \\pi\\hbar/4A$, so it simply arrives a quarter period early.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'A watched electron',
        prompt: 'An electron tunnels between two identical dots, starting in the left one. During the time $\\pi\\hbar/2A$ that would complete the transfer, you check which dot it is in $10$ times at equal intervals, the last check at the end. Each check is a measurement and collapses the state. What is the probability that every check finds the electron in the left dot?',
        answer: 0.7805, tol: 0.01,
        hints: ['Between checks the electron starts afresh in $\\ket1$ and evolves for $\\tau = \\pi\\hbar/(20A)$.', 'Each check finds $\\ket1$ with probability $\\cos^2(A\\tau/\\hbar) = \\cos^2(\\pi/20)$, independently of the others.'],
        solution: 'After each check that finds $\\ket1$, the state is $\\ket1$ again, so each of the ten intervals contributes $\\cos^2(\\pi/20)$. The total is $\\big[\\cos^2(\\pi/20)\\big]^{10} = (0.97553)^{10} = 0.781$. Without the checks the electron would certainly be in the right dot at the end. As the number of checks $N$ grows, $\\cos^{2N}(\\pi/2N) \\approx 1 - \\pi^2/4N \\to 1$: frequent measurement freezes the transfer, the quantum Zeno effect. It works because $P_2$ starts out growing only quadratically, so short intervals leak almost nothing.'
      }
    ],
    keyIdeas: [
      'A two-state system has a $2\\times2$ Hermitian Hamiltonian. The diagonal entries are the energies of the basis states, and the off-diagonal entry couples them.',
      'Coupling splits a degenerate level: two identical states with coupling $-A$ have energies $E_0 \\mp A$ and stationary states $\\tfrac{1}{\\sqrt2}(\\ket1 \\pm \\ket2)$.',
      'To evolve, expand in the energy basis and attach $e^{-iE_nt/\\hbar}$ to each term. Starting in $\\ket1$, two identical coupled states trade probability completely: $P_2 = \\sin^2(At/\\hbar)$.',
      'With a mismatch $\\delta$, the splitting is $\\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}$ and only the fraction $4\\abs{W}^2/\\Delta E^2$ of the probability can move: Rabi’s formula.'
    ],
    equations: [
      { label: 'Matrix Schrödinger equation', tex: 'i\\hbar\\,\\dv{}{t}\\begin{pmatrix} c_1 \\\\ c_2 \\end{pmatrix} = \\begin{pmatrix} H_{11} & H_{12} \\\\ H_{21} & H_{22} \\end{pmatrix}\\begin{pmatrix} c_1 \\\\ c_2 \\end{pmatrix}' },
      { label: 'Evolution in the energy basis', tex: '\\ket{\\Psi(t)} = \\sum_n c_n\\,e^{-iE_nt/\\hbar}\\ket{E_n}' },
      { label: 'Two-state energies', tex: 'E_\\pm = E_0 \\pm \\tfrac12\\Delta E, \\qquad \\Delta E = \\sqrt{\\delta^2 + 4\\abs{W}^2}' },
      { label: 'Rabi’s formula', tex: 'P_{1\\to2}(t) = \\frac{4\\abs{W}^2}{\\Delta E^2}\\,\\sin^2\\frac{\\Delta E\\,t}{2\\hbar}' }
    ],
    terms: [
      { term: 'Two-state system', def: 'A system whose states are combinations of just two orthonormal basis states, such as a spin one-half or an electron shared by two quantum dots.' },
      { term: 'Tunneling splitting', def: 'The energy gap $2A$ between the symmetric and antisymmetric states of a double well, produced by the coupling $-A$ through the barrier.' },
      { term: 'Detuning', def: 'The difference $\\delta$ between the diagonal energies of a two-state Hamiltonian. A large detuning suppresses the transfer.' },
      { term: 'Rabi oscillation', def: 'The periodic exchange of probability between two coupled states, with amplitude $4\\abs{W}^2/\\Delta E^2$ and angular frequency $\\Delta E/\\hbar$.' },
      { term: 'Avoided crossing', def: 'Two energy levels that would cross as a parameter changes, but repel each other because of a coupling; their closest approach is $2\\abs{W}$.' }
    ],
    further: [
      'R. P. Feynman, R. B. Leighton, and M. Sands, *The Feynman Lectures on Physics*, Vol. III, builds much of quantum mechanics out of two-state systems, the ammonia molecule among them.',
      'Lesson 3.11 turns every result here into a picture on the Bloch sphere, and Lesson 6.11 drives a two-level atom with an oscillating field.'
    ]
  });

  // =====================================================================================
  // 3.11  The Bloch sphere
  // =====================================================================================
  // Bloch sphere drawn with the shared helpers in QM.u8 (edition-1 src/sims/u8.js), resolved at draw time.
  function blochSphere(g, cx, cy, R, o) {
    o = o || {};
    const U8 = QM.u8;
    const S = U8.projector(U8.view(o.yaw === undefined ? -0.55 : o.yaw, o.pitch === undefined ? 0.36 : o.pitch), cx, cy, R);
    U8.sphere(g.ctx, S, cx, cy, R, g.c, { fs: 16, labels: false });
    return S;
  }
  const bdir = (th, ph) => ({ x: Math.sin(th) * Math.cos(ph), y: Math.sin(th) * Math.sin(ph), z: Math.cos(th) });
  const vscale = (v, k) => ({ x: v.x * k, y: v.y * k, z: v.z * k });
  // right-handed rotation of v about the unit axis n by angle a (Rodrigues)
  function rotAbout(v, n, a) {
    const ca = Math.cos(a), sa = Math.sin(a), d = v.x * n.x + v.y * n.y + v.z * n.z;
    return { x: v.x * ca + (n.y * v.z - n.z * v.y) * sa + n.x * d * (1 - ca), y: v.y * ca + (n.z * v.x - n.x * v.z) * sa + n.y * d * (1 - ca), z: v.z * ca + (n.x * v.y - n.y * v.x) * sa + n.z * d * (1 - ca) };
  }

  QM.lesson({
    id: 'q3l11',
    title: 'The Bloch sphere',
    hook: 'Every two-state system is a point on a sphere, and time evolution is a rotation.',
    objectives: [
      'Write any state of a two-state system as $\\cos\\tfrac\\theta2\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\ket2$ and locate it on the Bloch sphere.',
      'Write any $2\\times2$ Hamiltonian as $E_0\\mathbf 1 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma$ with the Pauli matrices, and find its energy eigenstates on the sphere.',
      'Describe time evolution as precession about $\\vb\\Omega$ at angular frequency $\\Delta E/\\hbar$, and derive Rabi’s formula from the geometry.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.11', title: 'The Bloch sphere', sub: 'Every two-state system is a point on a sphere, and time evolution turns it' },
        say: ['The last lesson solved two-state systems with algebra.', 'This lesson finds a picture that holds all of that algebra at once: every state is a point on a sphere, and every Hamiltonian makes the point turn.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two complex numbers, two angles', 'The Bloch sphere: poles, equator, and opposite points', 'The Pauli matrices: the Bloch vector, and a basis for Hermitian matrices', 'A Hamiltonian is an axis', 'Time evolution is precession, and Rabi’s formula is geometry'] },
        say: ['Here is the plan.', 'First we count: a state of a two-state system needs only two real numbers, which we write as two angles.', 'Those angles place the state on a sphere, the Bloch sphere.', 'Three matrices, the Pauli matrices, turn the point into a vector, and build every two by two Hermitian matrix.', 'Any two-state Hamiltonian then becomes an arrow, an axis through the sphere.', 'And time evolution turns the state about that axis, which explains Rabi’s formula with one picture.'],
        hold: 1
      },
      {
        section: 'Two angles',
        show: {
          type: 'eq', title: 'Two complex numbers, two angles', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi} = c_1\\ket1 + c_2\\ket2: \\quad 4 \\ \\text{real numbers}', note: 'two complex numbers', at: 0 },
            { tex: '\\abs{c_1}^2 + \\abs{c_2}^2 = 1: \\quad 3 \\ \\text{left}', note: 'normalization', at: 1 },
            { tex: 'e^{i\\gamma}\\ket{\\psi} \\ \\text{and}\\ \\ket{\\psi} \\ \\text{agree on every prediction}: \\quad 2 \\ \\text{left}', note: 'use the overall phase to make $c_1$ real and not negative (Lesson 1.2)', at: 2 },
            { tex: '\\ket{\\psi} = \\cos\\tfrac{\\theta}{2}\\,\\ket1 + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\,\\ket2, \\qquad 0 \\le \\theta \\le \\pi, \\ \\ 0 \\le \\phi < 2\\pi', at: 3, box: true }
          ]
        },
        say: [
          'Start by counting. A state is two complex numbers, so four real numbers.',
          'Normalization ties them together, which leaves three.',
          'And an overall phase changes no prediction, as Lesson 1.2 showed. Use it to make c one real and not negative, which leaves just two.',
          'Two numbers whose squares add to one are the cosine and sine of one angle. Call that angle theta over two, and call the phase of c two phi.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Every state is a point on a sphere',
          draw(g, s) {
            const c = g.c, U8 = QM.u8, cx = 370, cy = 405, R = 205, D2 = PI / 180;
            const S = blochSphere(g, cx, cy, R);
            let th = 60 * D2, ph = 110 * D2;
            if (s.cue === 1) th = PI * easeIO((s.T - s.cues[1]) / 4.5);
            if (s.cue === 2) { th = PI / 2; ph = 2 * PI * easeIO((s.T - s.cues[2]) / 4); }
            if (s.cue === 1 || s.cue === 2) {
              const pts = [];
              for (let k = 0; k <= 60; k++) pts.push(s.cue === 1 ? bdir(th * k / 60, ph) : bdir(PI / 2, ph * k / 60));
              U8.trail(g.ctx, S, pts, { color: c.teal, width: 2.5, fade: false });
            }
            const v = bdir(th, ph), pv = S(v);
            U8.arrow(g.ctx, cx, cy, pv, { color: c.purple, width: 4, head: 16 });
            g.dot(pv.x, pv.y, { r: 7, color: c.purple });
            const pN = S({ x: 0, y: 0, z: 1.13 }), pS = S({ x: 0, y: 0, z: -1.13 });
            g.tex('n', '\\ket{1}', pN.x + 26, pN.y - 6, { size: 28, color: c.fg });
            g.tex('s', '\\ket{2}', pS.x + 26, pS.y + 8, { size: 28, color: c.fg });
            const a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6), aq = a2 * (1 - a3);
            const px = S({ x: 1.08, y: 0, z: 0 }), py = S({ x: 0, y: 1.08, z: 0 });
            g.dot(S({ x: 1, y: 0, z: 0 }).x, S({ x: 1, y: 0, z: 0 }).y, { r: 5, color: c.gold, alpha: aq });
            g.dot(S({ x: 0, y: 1, z: 0 }).x, S({ x: 0, y: 1, z: 0 }).y, { r: 5, color: c.gold, alpha: aq });
            g.tex('ex', '\\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)', px.x - 18, px.y + 26, { size: 22, color: c.gold, anchor: 'e', alpha: aq });
            g.tex('ey', '\\tfrac{1}{\\sqrt2}(\\ket1 + i\\ket2)', py.x + 14, py.y + 30, { size: 22, color: c.gold, anchor: 'w', alpha: aq });
            if (a3 > 0) {
              const w = vscale(v, -1), pw = S(w);
              g.line(pv.x, pv.y, pw.x, pw.y, { color: c.fg3, width: 1.5, alpha: a3 });
              g.dot(pw.x, pw.y, { r: 7, color: c.coral, alpha: a3 });
              g.md('orth', 'orthogonal: the opposite point', pw.x + 14, pw.y + 24, { size: 21, color: c.coral, anchor: 'w', alpha: a3 });
            }
            const X = 935, a0 = g.alpha(s, 0, 0.6);
            g.tex('form', '\\ket{\\psi} = \\cos\\tfrac{\\theta}{2}\\,\\ket{1} + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\,\\ket{2}', X, 215, { size: 30, alpha: a0 });
            g.text('θ = ' + Math.round(th / D2) + '°     φ = ' + Math.round(((ph / D2) % 360 + 360) % 360) + '°', X, 280, { font: 'mono', size: 20, color: c.purple, align: 'center', alpha: a0 });
            const p1 = Math.pow(Math.cos(th / 2), 2);
            [[p1, c.purple, 'P_1'], [1 - p1, c.teal, 'P_2']].forEach(([p, col, lab], i) => {
              const y = 340 + 52 * i;
              g.rect(820, y - 13, 300, 26, { fill: c.grid, alpha: a0 });
              g.rect(820, y - 13, 300 * p, 26, { fill: col, alpha: a0 });
              g.tex('pl' + i, lab, 800, y, { size: 24, color: col, anchor: 'e', alpha: a0 });
              g.text(p.toFixed(2), 1136, y, { font: 'mono', size: 18, color: c.fg2, alpha: a0 });
            });
            g.md('h', 'height of the point: $z = P_1 - P_2 = \\cos\\theta$', X, 470, { size: 22, color: c.fg2, alpha: g.alpha(s, 1, 0.6) });
            g.md('lon', 'longitude: the relative phase $\\phi$', X, 520, { size: 22, color: c.fg2, alpha: a2 });
          }
        },
        say: [
          'Now read theta and phi as the polar angle and the longitude of a point on a sphere. This is the Bloch sphere.',
          'State one is the north pole and state two the south pole. As theta grows from zero to pi, the point slides from one pole to the other, and its height is P one minus P two.',
          'Equal mixtures of the two states lie on the equator, where the longitude is the relative phase phi.',
          'And orthogonal states sit at opposite ends of a diameter.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Why the half angle?', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi} = \\cos\\tfrac{\\theta}{2}\\ket1 + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\ket2, \\qquad \\ket{\\chi} = \\sin\\tfrac{\\theta}{2}\\ket1 - e^{i\\phi}\\cos\\tfrac{\\theta}{2}\\ket2', note: 'a second state: swap cosine and sine, flip a sign', at: 0 },
            { tex: '\\braket{\\chi}{\\psi} = \\sin\\tfrac\\theta2\\cos\\tfrac\\theta2 - e^{-i\\phi}e^{i\\phi}\\cos\\tfrac\\theta2\\sin\\tfrac\\theta2 = 0', note: 'the conjugate flips the phase; the terms cancel', at: 1 },
            { tex: '\\ket{\\chi} = \\cos\\tfrac{\\pi - \\theta}{2}\\ket1 + e^{i(\\phi + \\pi)}\\sin\\tfrac{\\pi - \\theta}{2}\\ket2', note: '$\\sin\\tfrac\\theta2 = \\cos\\tfrac{\\pi - \\theta}{2}$, and $-1 = e^{i\\pi}$', at: 2 },
            { tex: '(\\theta,\\ \\phi) \\ \\longrightarrow\\ (\\pi - \\theta,\\ \\phi + \\pi): \\ \\text{the opposite point}', at: 3, box: true }
          ]
        },
        say: [
          'Why the half angle? Because of what it does to orthogonal states. Take a state, and build a second one by swapping the cosine and sine and flipping a sign.',
          'In their bracket, the conjugate flips the sign of the phase, and the two terms cancel. The states are orthogonal.',
          'Rewrite the second state in standard form. The sine of theta over two is the cosine of pi minus theta, over two, and the minus sign is a phase of pi.',
          'So the second state sits at polar angle pi minus theta and longitude phi plus pi: the opposite point. In words: perpendicular states, ninety degrees apart in the space of states, are a hundred and eighty degrees apart on the sphere.'
        ],
        hold: 1.2,
        ask: { q: 'Which state is orthogonal to $\\tfrac{1}{\\sqrt2}(\\ket1 + i\\ket2)$?', choices: ['$\\tfrac{1}{\\sqrt2}(\\ket1 - i\\ket2)$', '$\\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)$', '$\\ket2$', '$\\tfrac{1}{\\sqrt2}(\\ket1 - \\ket2)$'], answer: 0, explain: 'The given state is on the equator at $\\phi = 90^\\circ$. Its opposite point is $\\phi = 270^\\circ$, the state $\\tfrac{1}{\\sqrt2}(\\ket1 - i\\ket2)$. Directly, the bracket is $\\tfrac12\\big(1 + (-i)^*\\,i\\big) = \\tfrac12(1 + i^2) = 0$. The other three are $90^\\circ$ away on the sphere, with squared overlap $\\tfrac12$.' }
      },
      {
        section: 'The Bloch vector',
        show: {
          type: 'eq', title: 'Three matrices, three coordinates', size: 'sm',
          lines: [
            { tex: '\\sigma_x = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}, \\quad \\sigma_y = \\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}, \\quad \\sigma_z = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}', note: 'the Pauli matrices: Hermitian, and each squares to $\\mathbf 1$', at: 0 },
            { tex: '\\expval{\\sigma_z} = \\abs{c_1}^2 - \\abs{c_2}^2 = \\cos^2\\tfrac\\theta2 - \\sin^2\\tfrac\\theta2 = \\cos\\theta', note: 'the height', at: 1 },
            { tex: '\\expval{\\sigma_x} = c_1^*c_2 + c_2^*c_1 = 2\\operatorname{Re}(c_1^*c_2) = 2\\cos\\tfrac\\theta2\\sin\\tfrac\\theta2\\cos\\phi = \\sin\\theta\\cos\\phi', note: 'double-angle formula', at: 2 },
            { tex: '\\expval{\\sigma_y} = -i\\,c_1^*c_2 + i\\,c_2^*c_1 = 2\\operatorname{Im}(c_1^*c_2) = \\sin\\theta\\sin\\phi', at: 3 },
            { tex: '\\vb r = \\big(\\expval{\\sigma_x},\\ \\expval{\\sigma_y},\\ \\expval{\\sigma_z}\\big) = (\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta)', note: 'the Bloch vector', at: 4, box: true }
          ]
        },
        say: [
          'To turn the point into a vector, meet three Hermitian matrices, the Pauli matrices. Each one squares to the identity.',
          'The expectation value of sigma z is the first probability minus the second. With our angles, cosine squared minus sine squared of theta over two is cosine theta: the height of the point.',
          'The expectation value of sigma x picks up the cross terms: twice the real part of c one star c two. The double-angle formula turns it into sine theta cosine phi.',
          'Sigma y gives twice the imaginary part instead: sine theta sine phi.',
          'So the three expectation values are exactly the Cartesian coordinates of the point. This arrow is called the Bloch vector.'
        ]
      },
      {
        section: 'The Pauli basis',
        show: {
          type: 'eq', title: 'The Pauli matrices are a basis', size: 'sm',
          lines: [
            { tex: 'a_0\\,\\mathbf 1 + a_x\\sigma_x + a_y\\sigma_y + a_z\\sigma_z = \\begin{pmatrix} a_0 + a_z & a_x - i\\,a_y \\\\ a_x + i\\,a_y & a_0 - a_z \\end{pmatrix}', note: 'four real numbers, added entry by entry', at: 1 },
            { tex: '\\begin{pmatrix} p & w \\\\ w^* & q \\end{pmatrix}: \\quad a_0 = \\frac{p + q}{2}, \\quad a_z = \\frac{p - q}{2}, \\quad a_x = \\operatorname{Re} w, \\quad a_y = -\\operatorname{Im} w', note: 'Hermitian, so $p$, $q$ real: match entries', at: 2 },
            { tex: 'M = M^\\dagger \\iff M = a_0\\,\\mathbf 1 + a_x\\sigma_x + a_y\\sigma_y + a_z\\sigma_z, \\quad \\text{all four } a \\text{ real}', note: 'in exactly one way: a basis', at: 3, box: true }
          ]
        },
        say: [
          'Next, a fact about every two by two Hermitian matrix, which Unit 4 will use again for spin.',
          'Take four real numbers, a nought, a sub x, a sub y, and a sub z. Multiply the identity by the first and the three Pauli matrices by the others, then add entry by entry.',
          'A Hermitian matrix has real entries p and q on its diagonal, and w and its conjugate off it. Matching the entries fixes all four numbers, each real, in exactly one way.',
          'In words: the identity and the three Pauli matrices form a basis for the two by two Hermitian matrices. Every such matrix is a real combination of these four.'
        ],
        hold: 1.2
      },
      {
        section: 'A Hamiltonian is an axis',
        show: {
          type: 'eq', title: 'Any Hamiltonian, in Pauli matrices', size: 'sm',
          lines: [
            { tex: '\\begin{pmatrix} E_0 + \\delta/2 & W \\\\ W^* & E_0 - \\delta/2 \\end{pmatrix} = E_0\\,\\mathbf 1 + \\operatorname{Re}W\\,\\sigma_x - \\operatorname{Im}W\\,\\sigma_y + \\tfrac{\\delta}{2}\\,\\sigma_z', note: 'the recipe with $p = E_0 + \\delta/2$, $q = E_0 - \\delta/2$, and $w = W$', at: 0 },
            { tex: 'H = E_0\\,\\mathbf 1 + \\tfrac{\\hbar}{2}\\,\\vb\\Omega\\cdot\\boldsymbol\\sigma, \\qquad \\vb\\Omega = \\tfrac{1}{\\hbar}\\big(2\\operatorname{Re}W,\\ -2\\operatorname{Im}W,\\ \\delta\\big)', at: 1, box: true },
            { tex: '\\abs{\\vb\\Omega} = \\tfrac{1}{\\hbar}\\sqrt{4\\abs{W}^2 + \\delta^2} = \\frac{\\Delta E}{\\hbar}', note: 'the splitting of Lesson 3.10', at: 2 },
            { tex: '\\text{energy eigenstates: where the axis of } \\vb\\Omega \\text{ meets the sphere}', note: 'higher energy where $\\vb\\Omega$ points (Worked example 2)', at: 3 }
          ]
        },
        say: [
          'Now apply it to the Hamiltonian of Lesson 3.10. Half the sum of the diagonal entries is E nought, half their difference is half delta, and W gives the sigma x and sigma y parts.',
          'Collect the three Pauli coefficients into one vector, Omega, scaled by two over h bar. Then H is E nought plus h bar over two, times Omega dotted into the Pauli matrices.',
          'The length of Omega is the splitting delta E of Lesson 3.10, divided by h bar.',
          'And the two energy eigenstates sit where the axis of Omega pierces the sphere: the higher energy where Omega points out, the lower energy opposite. The second worked example proves it.'
        ]
      },
      {
        section: 'Time evolution is precession',
        show: {
          type: 'eq', title: 'With the axis along z, only the phase moves', size: 'sm',
          lines: [
            { tex: 'H = \\begin{pmatrix} E_0 + \\tfrac12\\Delta E & 0 \\\\ 0 & E_0 - \\tfrac12\\Delta E \\end{pmatrix}', note: '$\\vb\\Omega$ along $z$: the energy eigenstates are the poles', at: 0 },
            { tex: '\\ket{\\psi(t)} = \\cos\\tfrac\\theta2\\,e^{-i(E_0 + \\Delta E/2)t/\\hbar}\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\,e^{-i(E_0 - \\Delta E/2)t/\\hbar}\\ket2', note: 'each component turns at its own rate', at: 1 },
            { tex: '= e^{-i(E_0 + \\Delta E/2)t/\\hbar}\\Big(\\cos\\tfrac\\theta2\\,\\ket1 + e^{i(\\phi + \\Delta E\\,t/\\hbar)}\\sin\\tfrac\\theta2\\,\\ket2\\Big)', note: 'factor out the phase of the first component', at: 2 },
            { tex: '\\theta(t) = \\theta, \\qquad \\phi(t) = \\phi + \\frac{\\Delta E}{\\hbar}\\,t', note: 'the point circles the axis at angular frequency $\\Delta E/\\hbar$', at: 3, box: true }
          ]
        },
        say: [
          'Now let time run. The simplest case is a diagonal Hamiltonian: Omega points straight up along z, and the energy eigenstates are the two poles.',
          'Each component turns at its own rate, set by its energy.',
          'Factor out the phase of the first component. It is an overall phase, so it changes nothing, and what is left has the standard form.',
          'Theta never changes, while phi grows steadily, at the rate delta E over h bar. The point circles the axis at a fixed height. This steady turning about an axis is called precession.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Precession explains Rabi’s formula',
          draw(g, s) {
            const c = g.c, U8 = QM.u8, cx = 360, cy = 405, R = 195, D2 = PI / 180;
            const S = blochSphere(g, cx, cy, R);
            const phO = 100 * D2, w90 = 2 * PI / 4.2;
            let beta = PI / 2, t0 = 0;
            if (s.cue >= 2) { beta = PI / 2 - (50 * D2) * easeIO((s.T - s.cues[2]) / 2.5); t0 = s.cues[2] + 2.5; }
            const w = w90 / Math.sin(beta), nA = bdir(beta, phO), z = { x: 0, y: 0, z: 1 };
            const t = Math.max(0, s.T - t0);
            U8.ring(g.ctx, S, a => rotAbout(z, nA, a), { color: c.gold, width: 1.5, front: 0.55, back: 0.2 });
            const pts = [], tt = Math.min(t, 2 * PI / w);
            for (let k = 0; k <= 90; k++) pts.push(rotAbout(z, nA, w * (t - tt + tt * k / 90)));
            if (t > 0.05) U8.trail(g.ctx, S, pts, { color: c.teal, width: 2.5 });
            const pa = S(vscale(nA, 1.28)), pb = S(vscale(nA, -1));
            g.line(pb.x, pb.y, cx, cy, { color: c.gold, width: 2, alpha: 0.6 });
            U8.arrow(g.ctx, cx, cy, pa, { color: c.gold, width: 3, head: 14 });
            g.tex('om', '\\vb\\Omega', pa.x + 14, pa.y - 14, { size: 28, color: c.gold });
            [1, -1].forEach(k => { const p = S(vscale(nA, k)); g.dot(p.x, p.y, { r: 6, color: c.gold }); });
            const arcPts = [];
            for (let k = 0; k <= 30; k++) arcPts.push(S(vscale(bdir(beta * k / 30, phO), 0.42)));
            g.poly(arcPts.map(p => [p.x, p.y]), { color: c.fg2, width: 1.5 });
            const pm = S(vscale(bdir(beta / 2, phO), 0.55));
            g.tex('be', '\\beta', pm.x + 4, pm.y - 10, { size: 24, color: c.fg2 });
            const v = rotAbout(z, nA, w * t), pv = S(v);
            U8.arrow(g.ctx, cx, cy, pv, { color: c.purple, width: 4, head: 16 });
            g.dot(pv.x, pv.y, { r: 7, color: c.purple });
            const pN = S({ x: 0, y: 0, z: 1.13 }), pS = S({ x: 0, y: 0, z: -1.13 });
            g.tex('n', '\\ket{1}', pN.x - 26, pN.y - 6, { size: 26, color: c.fg2 });
            g.tex('s', '\\ket{2}', pS.x + 26, pS.y + 8, { size: 26, color: c.fg2 });
            const sb2 = Math.pow(Math.sin(beta), 2);
            const G = g.frame(710, 215, 420, 190, [0, 9], [0, 1.05]);
            g.grid(G, { yticks: [0, 0.5, 1], xticks: false });
            g.hline(G, sb2, { color: c.gold, width: 1.5 });
            g.tex('mx', '\\sin^2\\beta', G.x + G.w + 10, G.Y(sb2), { size: 22, color: c.gold, anchor: 'w' });
            if (t > 0.02) g.fn(G, x => sb2 * Math.pow(Math.sin(w * x / 2), 2), { color: c.teal, width: 2.5, from: 0, to: Math.min(t, 9) });
            g.tex('pt', 'P_2(t)', G.x, G.y - 22, { size: 24, color: c.teal, anchor: 'w' });
            g.text('time', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            const X = 920;
            g.text('β = ' + Math.round(beta / D2) + '°', X, 452, { font: 'mono', size: 19, color: c.fg2, align: 'center' });
            g.tex('tb', '\\tan\\beta = \\dfrac{2\\abs{W}}{\\delta}', X, 515, { size: 28, alpha: g.alpha(s, 2) });
            g.tex('pmx', 'P_2^{\\max} = \\sin^2\\beta', X, 600, { size: 28, color: c.soft, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'For an axis pointing anywhere, the same thing happens: the state precesses about Omega, at angular frequency delta E over h bar. Lesson 3.12 proves this in general.',
          'Start at the north pole, state one. With equal energies the axis lies in the equator, so the circle passes through the south pole, and the transfer is complete.',
          'A mismatch tilts the axis up, to an angle beta from the vertical, with tangent beta equal to two times the magnitude of W, over delta. Now the state circles on a cone.',
          'The farthest it gets from the north pole is a polar angle of two beta, so the largest probability of state two is sine squared beta.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Rabi’s formula from the picture', size: 'sm',
          lines: [
            { tex: '\\hat z = \\cos\\beta\\;\\hat n + \\sin\\beta\\;\\hat e_1', note: 'split the starting arrow along the axis, $\\hat n = \\vb\\Omega/\\abs{\\vb\\Omega}$, and across it, along the unit vector $\\hat e_1$', at: 0 },
            { tex: '\\vb r(t) = \\cos\\beta\\;\\hat n + \\sin\\beta\\,\\big(\\cos\\Omega t\\;\\hat e_1 + \\sin\\Omega t\\;\\hat e_2\\big)', note: 'only the part across the axis turns; $\\hat e_2 = \\hat n\\times\\hat e_1$', at: 1 },
            { tex: 'z(t) = \\cos^2\\beta + \\sin^2\\beta\\,\\cos\\Omega t', note: '$\\hat n\\cdot\\hat z = \\cos\\beta$, $\\ \\hat e_1\\cdot\\hat z = \\sin\\beta$, $\\ \\hat e_2\\cdot\\hat z = 0$', at: 2 },
            { tex: 'P_2 = \\tfrac12(1 - z) = \\sin^2\\beta\\cdot\\tfrac12(1 - \\cos\\Omega t) = \\sin^2\\beta\\,\\sin^2\\tfrac{\\Omega t}{2}', note: 'from $z = P_1 - P_2$; half-angle formula', at: 3 },
            { tex: 'P_2 = \\frac{4\\abs{W}^2}{\\delta^2 + 4\\abs{W}^2}\\,\\sin^2\\frac{\\Delta E\\,t}{2\\hbar}', note: '$\\sin^2\\beta = \\tan^2\\beta/(1 + \\tan^2\\beta)$; $\\ \\Omega = \\abs{\\vb\\Omega} = \\Delta E/\\hbar$', at: 4, box: true }
          ]
        },
        say: [
          'The picture becomes Rabi’s formula in a few lines. Split the starting arrow, which points straight up, into a part along the axis and a part across it.',
          'As the state precesses, the part along the axis stays fixed, and the part across it turns around the axis at angular frequency Omega.',
          'Take the height of the arrow. The fixed part contributes cosine squared beta, and the turning part contributes sine squared beta times cosine Omega t.',
          'Height and probability are linked: P two is one half of one minus z. With the half-angle formula, P two is sine squared beta times sine squared of Omega t over two.',
          'Finally, write sine squared beta through tangent beta, which is two times the magnitude of W over delta, and recall that Omega is delta E over h bar. That is Rabi’s formula, from geometry alone.'
        ],
        hold: 1.5,
        ask: { q: 'Double both the mismatch $\\delta$ and the coupling $\\abs{W}$. What happens to the oscillation of $P_2(t)$?', choices: ['Twice the maximum transfer, same period', 'Same maximum transfer, half the period', 'Same maximum transfer, same period', 'Half the maximum transfer, half the period'], answer: 1, explain: 'The tilt $\\tan\\beta = 2\\abs{W}/\\delta$ is unchanged, so the cone and $P_2^{\\max} = \\sin^2\\beta$ stay the same. The length $\\abs{\\vb\\Omega} = \\Delta E/\\hbar$ doubles, so the state goes around twice as fast.' }
      },
      {
        show: {
          type: 'cards', title: 'The whole dictionary', cols: 3,
          cards: [
            { k: 'State', head: 'A point', body: 'Polar angle $\\theta$ and longitude $\\phi$, with $\\ket1$ and $\\ket2$ at the poles.', at: 1 },
            { k: 'Orthogonal states', head: 'Opposite points', body: 'Perpendicular in the space of states, opposite on the sphere.', at: 1 },
            { k: 'Expectation values', head: 'Coordinates', tex: '\\vb r = \\expval{\\boldsymbol\\sigma}', body: 'The height is $P_1 - P_2$.', at: 2 },
            { k: 'Hamiltonian', head: 'An axis', tex: 'E_0\\mathbf 1 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma', body: 'Energy eigenstates where the axis meets the sphere.', at: 3 },
            { k: 'Time evolution', head: 'Precession', body: 'About $\\vb\\Omega$, at angular frequency $\\Delta E/\\hbar$.', at: 4 },
            { k: 'Rabi amplitude', head: 'The tilt of the axis', tex: 'P_2^{\\max} = \\sin^2\\beta', body: 'Complete transfer needs an axis in the equator.', at: 5, accent: true }
          ]
        },
        say: [
          'Here is the whole dictionary in one place.',
          'A state is a point, and orthogonal states are opposite points.',
          'The three Pauli expectation values are the coordinates of the point, and its height is P one minus P two.',
          'A Hamiltonian is an axis, and its energy eigenstates are where that axis meets the sphere.',
          'Time evolution is precession about the axis, at a rate set by the splitting.',
          'And the most probability that can move is fixed by the tilt of the axis: sine squared beta.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Up to an overall phase, every state is $\\cos\\tfrac\\theta2\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\ket2$: a point on the Bloch sphere, with orthogonal states opposite.',
            'The Bloch vector is $\\vb r = \\expval{\\boldsymbol\\sigma}$. With the identity, the Pauli matrices are a basis for $2\\times2$ Hermitian matrices, so any Hamiltonian is $E_0\\mathbf 1 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma$, with $\\abs{\\vb\\Omega} = \\Delta E/\\hbar$.',
            'Time evolution is precession about $\\vb\\Omega$, and the tilt of the axis gives Rabi’s amplitude $\\sin^2\\beta$.'
          ]
        },
        say: [
          'To recap.',
          'Up to an overall phase, every state of a two-state system is a point on the Bloch sphere, and orthogonal states are opposite points.',
          'The Pauli matrices turn the point into a vector. With the identity they form a basis for two by two Hermitian matrices, so any Hamiltonian becomes an axis whose length is the splitting over h bar.',
          'Time evolution is precession about that axis. The next lesson shows where precession comes from, using the commutator, and what it says about quantities that never change.'
        ]
      }
    ],
    explore: [
      {
        sim: 'twolevel', title: 'Precession on the Bloch sphere',
        config: { field: { x: 1.5, y: 0, z: 0 }, theta: 0, phi: 0, mode: 'static', measureAxis: 'z' },
        intro: 'The Bloch sphere of a two-state system, in units with $\\hbar = 1$. The north pole $\\ket{\\uparrow}$ plays the part of $\\ket1$ and the south pole $\\ket{\\downarrow}$ the part of $\\ket2$. The gold arrow is $\\vb\\Omega$: its tilt from the $z$ axis is the angle $\\beta$, with $\\tan\\beta = 2\\abs{W}/\\delta$, and its length is $\\abs{\\vb\\Omega} = \\Delta E/\\hbar$. The state starts at the north pole, so **P(up along z)** is the probability of $\\ket1$. Keep the **Static field** Hamiltonian throughout.',
        tasks: [
          'The field starts in the equator, tilt $0.50\\pi$, which means equal energies. Predict the smallest value P(up along z) will reach. Then follow one full circle and use the time readout to check that the period is $2\\pi/\\abs{\\vb\\Omega} = 4.19$.',
          'Set the tilt to $0.25\\pi$ and press **Reset**. Predict the lowest P(up along z) from $P_2^{\\max} = \\sin^2\\beta$, then check. Which tilt gives a largest transfer of exactly $0.25$?',
          'Double the field strength to $3.0$. Predict the new period and the new lowest P(up along z), then check. Which entries of the Hamiltonian matrix did you just change, and by what factor?',
          'Return the tilt to $0.50\\pi$ and set **Measure along** to $x$. Predict how P(up along axis) behaves while the state circles, then watch. Why can it not change? Lesson 3.12 gives the general reason.',
          'Pause when P(up along z) is near $0.5$, set **Measure along** to $z$, and press **Measure**. Where does the state jump, and what does it do when you press Play again?'
        ]
      }
    ],
    examples: [
      {
        title: 'Placing a state and its partner',
        prompt: 'Locate $\\ket{\\psi} = \\tfrac12\\ket1 + \\tfrac{\\sqrt3}{2}e^{i\\pi/3}\\ket2$ on the Bloch sphere: find $\\theta$, $\\phi$, the Bloch vector, and the probabilities. Then find the state orthogonal to it and check the orthogonality directly.',
        steps: [
          '**Polar angle.** $\\cos\\tfrac\\theta2 = \\tfrac12$, so $\\tfrac\\theta2 = 60^\\circ$ and $\\theta = 120^\\circ$. The point is below the equator.',
          '**Longitude.** The phase of the second component is $\\pi/3$, so $\\phi = 60^\\circ$.',
          '**Bloch vector.** $\\vb r = (\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta) = (0.433,\\ 0.750,\\ -0.500)$.',
          '**Probabilities.** $P_1 = \\cos^2 60^\\circ = 0.25$ and $P_2 = 0.75$, and indeed $z = P_1 - P_2 = -0.5$.',
          '**A check on $x$.** $2\\operatorname{Re}(c_1^*c_2) = 2\\cdot\\tfrac12\\cdot\\tfrac{\\sqrt3}{2}\\cos 60^\\circ = 0.433$, the $x$ coordinate found above.',
          '**The partner.** The opposite point has $\\theta\' = 60^\\circ$ and $\\phi\' = 240^\\circ$: $\\ket{\\chi} = \\tfrac{\\sqrt3}{2}\\ket1 + \\tfrac12 e^{4\\pi i/3}\\ket2$.',
          '**Orthogonality.** $\\braket{\\chi}{\\psi} = \\tfrac{\\sqrt3}{2}\\cdot\\tfrac12 + \\tfrac12 e^{-4\\pi i/3}\\cdot\\tfrac{\\sqrt3}{2}e^{i\\pi/3} = \\tfrac{\\sqrt3}{4}\\big(1 + e^{-i\\pi}\\big) = 0$.'
        ],
        takeaway: 'Read $\\theta$ from the size of the first component and $\\phi$ from the relative phase. The orthogonal partner is always the antipode, $(\\pi - \\theta,\\ \\phi + \\pi)$.'
      },
      {
        title: 'The axis points at the energy eigenstates',
        prompt: 'Prove that the energy eigenstates of $H = E_0\\mathbf 1 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma$ sit at the two ends of its axis, with energies $E_0 \\pm \\tfrac12\\Delta E$, using only the Bloch vector and the zero-spread test of Lesson 3.4. Then find the upper eigenstate for the tilted double dot of Lesson 3.10: $\\delta = 30\\ \\mu\\text{eV}$, $W = -20\\ \\mu\\text{eV}$.',
        steps: [
          '**Name the axis.** Write $\\vb\\Omega = \\abs{\\vb\\Omega}\\,\\hat n$ with a unit vector $\\hat n$. Then $H = E_0\\mathbf 1 + \\tfrac12\\hbar\\abs{\\vb\\Omega}\\,N$ with $N = \\hat n\\cdot\\boldsymbol\\sigma$, so it is enough to find the eigenstates of $N$.',
          '**Its square is the identity.** $N = \\begin{pmatrix} n_z & n_x - in_y \\\\ n_x + in_y & -n_z \\end{pmatrix}$. Multiplying it by itself gives $n_z^2 + (n_x - in_y)(n_x + in_y) = n_x^2 + n_y^2 + n_z^2 = 1$ on the diagonal and $n_z(n_x - in_y) - (n_x - in_y)n_z = 0$ off it, so $N^2 = \\mathbf 1$.',
          '**The average at the point $\\hat n$.** Take the state whose Bloch vector is $\\vb r = \\hat n$. Expectation values add, so $\\expval{N} = n_x\\expval{\\sigma_x} + n_y\\expval{\\sigma_y} + n_z\\expval{\\sigma_z} = \\hat n\\cdot\\vb r = \\hat n\\cdot\\hat n = 1$.',
          '**Its spread.** $\\sigma_N^2 = \\expval{N^2} - \\expval{N}^2 = \\expval{\\mathbf 1} - 1 = 1 - 1 = 0$.',
          '**Zero spread means an eigenstate.** By Lesson 3.4, a state with no spread in $N$ is an eigenstate of $N$, with eigenvalue $\\expval{N} = +1$. At the antipode, $\\vb r = -\\hat n$, the same steps give $\\expval{N} = -1$ and zero spread: the eigenstate with eigenvalue $-1$.',
          '**Energies.** $H$ has eigenvalues $E_0 \\pm \\tfrac12\\hbar\\abs{\\vb\\Omega} = E_0 \\pm \\tfrac12\\Delta E$: the higher one at $\\hat n$, where $\\vb\\Omega$ points, and the lower at $-\\hat n$.',
          '**The double dot.** $\\hbar\\vb\\Omega = (2\\operatorname{Re}W,\\ -2\\operatorname{Im}W,\\ \\delta) = (-40,\\ 0,\\ 30)\\ \\mu\\text{eV}$, of length $50\\ \\mu\\text{eV}$, so $\\hat n = (-0.8,\\ 0,\\ 0.6)$: polar angle $53.1^\\circ$ and longitude $180^\\circ$. The upper state is $\\cos 26.6^\\circ\\ket1 + e^{i\\pi}\\sin 26.6^\\circ\\ket2 = 0.894\\ket1 - 0.447\\ket2$, with energy $E_0 + 25\\ \\mu\\text{eV}$.',
          '**Check.** With $E_0$ set to zero, $\\begin{pmatrix} 15 & -20 \\\\ -20 & -15 \\end{pmatrix}\\begin{pmatrix} 0.894 \\\\ -0.447 \\end{pmatrix} = \\begin{pmatrix} 22.4 \\\\ -11.2 \\end{pmatrix}$, which is $25$ times the state.'
        ],
        takeaway: 'An eigenstate is a state with zero spread. Since $\\expval{\\hat n\\cdot\\boldsymbol\\sigma} = \\hat n\\cdot\\vb r$, the two ends of the axis are where that average reaches $\\pm1$ with no spread, so a two-state Hamiltonian’s energy eigenstates can be read straight off its arrow $\\vb\\Omega$.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Polar angle',
        prompt: 'Where is $\\ket{\\psi} = \\tfrac{\\sqrt3}{2}\\ket1 + \\tfrac{i}{2}\\ket2$ on the Bloch sphere? Give its polar angle $\\theta$ in degrees.',
        answer: 60, units: '°',
        hints: ['$\\cos\\tfrac\\theta2 = \\abs{c_1}$.'],
        solution: '$\\cos\\tfrac\\theta2 = \\tfrac{\\sqrt3}{2}$, so $\\tfrac\\theta2 = 30^\\circ$ and $\\theta = 60^\\circ$. The phase of $c_2$ is $i = e^{i\\pi/2}$, so $\\phi = 90^\\circ$: the point is above the equator, toward the $+y$ axis, with Bloch vector $(0,\\ 0.866,\\ 0.5)$.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'On the equator',
        prompt: 'Where is $\\tfrac{1}{\\sqrt2}\\big(\\ket1 - \\ket2\\big)$ on the Bloch sphere?',
        choices: ['The north pole', 'On the equator, on the $+x$ axis', 'On the equator, on the $-x$ axis', 'On the equator, on the $+y$ axis'],
        answer: 2,
        why: ['The north pole is $\\ket1$ alone.', 'That is $\\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)$, with $\\phi = 0$.', 'Correct: equal weights put it on the equator, and $-1 = e^{i\\pi}$ gives $\\phi = 180^\\circ$.', 'That is $\\tfrac{1}{\\sqrt2}(\\ket1 + i\\ket2)$, with $\\phi = 90^\\circ$.'],
        hints: ['Equal weights mean $\\theta = 90^\\circ$. Then write the minus sign as a phase.'],
        solution: 'Equal magnitudes give $\\cos\\tfrac\\theta2 = \\tfrac{1}{\\sqrt2}$, so $\\theta = 90^\\circ$: the equator. The relative factor $-1 = e^{i\\pi}$ gives $\\phi = 180^\\circ$, the $-x$ direction. Its Bloch vector is $(-1, 0, 0)$, opposite to $\\tfrac{1}{\\sqrt2}(\\ket1 + \\ket2)$, as an orthogonal state must be.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Precession period',
        prompt: 'A two-state system has energies $4.0\\ \\mu\\text{eV}$ apart. How long does its Bloch vector take to precess once around its axis? Give the time in nanoseconds, using $h = 4.136\\times10^{-15}\\ \\text{eV·s}$.',
        answer: 1.034, units: 'ns',
        hints: ['The angular frequency is $\\Delta E/\\hbar$, so the period is $2\\pi\\hbar/\\Delta E = h/\\Delta E$.'],
        solution: '$T = \\dfrac{2\\pi\\hbar}{\\Delta E} = \\dfrac{h}{\\Delta E} = \\dfrac{4.136\\times10^{-15}\\ \\text{eV·s}}{4.0\\times10^{-6}\\ \\text{eV}} = 1.03\\times10^{-9}\\ \\text{s}$, about one nanosecond: the precession frequency is $\\Delta E/h = 0.97$ GHz.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'The tilt sets the transfer',
        prompt: 'A two-state system starts in $\\ket1$. Its Hamiltonian has mismatch $\\delta = 1.0\\ \\text{meV}$ and coupling $\\abs{W} = 0.25\\ \\text{meV}$. Find the tilt $\\beta$ of $\\vb\\Omega$ from the $z$ axis, then the largest probability of ever finding $\\ket2$.',
        answer: 0.2, tol: 0.01,
        hints: ['$\\tan\\beta = 2\\abs{W}/\\delta$.', '$P_2^{\\max} = \\sin^2\\beta = \\tan^2\\beta/(1 + \\tan^2\\beta)$.'],
        solution: '$\\tan\\beta = 2(0.25)/1.0 = 0.5$, so $\\beta = 26.6^\\circ$, and $P_2^{\\max} = \\sin^2\\beta = 0.25/1.25 = 0.20$. On the sphere, the state circles a cone of half-angle $26.6^\\circ$ around the axis, reaching at most $53^\\circ$ from the north pole. Rabi’s formula gives the same: $4\\abs{W}^2/(\\delta^2 + 4\\abs{W}^2) = 0.25/1.25$.'
      },
      {
        id: 'p5', level: 2, type: 'expr', tag: 'Measuring along y',
        prompt: 'The state $\\cos\\tfrac\\theta2\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\ket2$ is measured in the basis $\\ket{\\pm y} = \\tfrac{1}{\\sqrt2}\\big(\\ket1 \\pm i\\ket2\\big)$. Find the probability of the result $\\ket{+y}$. Enter it in terms of `theta` and `phi`.',
        answer: '(1 + sin(theta)*sin(phi))/2', vars: { theta: [0.1, 3], phi: [0.1, 6.2] }, placeholder: '(1 + ...)/2',
        hints: ['$\\bra{+y} = \\tfrac{1}{\\sqrt2}\\big(\\bra1 - i\\bra2\\big)$, because the bra conjugates the coefficients.', 'Write $-i\\,e^{i\\phi} = e^{i(\\phi - \\pi/2)}$ and use $\\abs{a + b\\,e^{i\\gamma}}^2 = a^2 + b^2 + 2ab\\cos\\gamma$ for real $a, b$.'],
        solution: '$\\braket{+y}{\\psi} = \\tfrac{1}{\\sqrt2}\\big(\\cos\\tfrac\\theta2 - i\\,e^{i\\phi}\\sin\\tfrac\\theta2\\big) = \\tfrac{1}{\\sqrt2}\\big(\\cos\\tfrac\\theta2 + e^{i(\\phi - \\pi/2)}\\sin\\tfrac\\theta2\\big)$. Its squared magnitude is $\\tfrac12\\big(1 + 2\\cos\\tfrac\\theta2\\sin\\tfrac\\theta2\\cos(\\phi - \\tfrac\\pi2)\\big) = \\tfrac12(1 + \\sin\\theta\\sin\\phi)$. Since $\\sin\\theta\\sin\\phi$ is the $y$ coordinate of the Bloch vector, the rule is $P(+y) = \\tfrac12(1 + y)$, matching $P_1 = \\tfrac12(1 + z)$ for the poles.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'A pole that stays put',
        prompt: 'For which Hamiltonians (in units of meV) does a system that starts in $\\ket1$ stay there forever? Select all that apply.',
        choices: ['$\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$', '$\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix}$'],
        answer: [0, 1],
        hints: ['A point stays put only if it lies on the axis of $\\vb\\Omega$, or if $\\vb\\Omega = 0$.'],
        solution: 'The first has $\\vb\\Omega$ along $z$, so the north pole lies on the axis and is an energy eigenstate. The second is a multiple of the identity, so $\\vb\\Omega = 0$ and every state is stationary. The third has $\\vb\\Omega$ along $x$, and the fourth has $W = i$, so $\\vb\\Omega$ along $-y$; in both, the axis lies in the equator and the north pole circles all the way to the south pole.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Three turns',
        prompt: 'A qubit starts in $\\ket1$, the north pole. A first pulse makes its Bloch vector precess a quarter turn ($90^\\circ$) about the $+x$ axis. Then the qubit waits while it precesses $60^\\circ$ about the $+z$ axis. Then the same first pulse is applied again. What is the probability of finding $\\ket2$ at the end?',
        answer: 0.75, tol: 0.01,
        hints: ['Precession is a right-handed rotation about $\\vb\\Omega$. A quarter turn about $+x$ takes $\\hat z$ to $-\\hat y$.', 'Then a turn by $60^\\circ$ about $z$ takes $-\\hat y$ to $(\\sin 60^\\circ, -\\cos 60^\\circ, 0)$; the last quarter turn about $x$ sends $(x, y, 0)$ to $(x, 0, y)$.'],
        solution: 'A right-handed quarter turn about $+x$ maps $(x, y, z) \\to (x, -z, y)$, so $\\hat z \\to (0, -1, 0)$. A $60^\\circ$ turn about $z$ gives $(\\sin 60^\\circ, -\\cos 60^\\circ, 0) = (0.866, -0.5, 0)$. The second quarter turn about $x$ gives $(0.866, 0, -0.5)$. So $z = -0.5$ and $P_2 = \\tfrac12(1 - z) = 0.75$. In general the wait angle $b$ gives $P_2 = \\cos^2(b/2)$: with no wait the two pulses add to a half turn and send the qubit to $\\ket2$, while a $180^\\circ$ wait makes the second pulse undo the first. Sequences like this are how quantum computers measure a precession frequency.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Two axes, one bound',
        prompt: 'Let $A = \\hat a\\cdot\\boldsymbol\\sigma$ and $B = \\hat b\\cdot\\boldsymbol\\sigma$ for two unit vectors $\\hat a$ and $\\hat b$. Using $\\comm{\\sigma_x}{\\sigma_y} = 2i\\sigma_z$, $\\comm{\\sigma_y}{\\sigma_z} = 2i\\sigma_x$, and $\\comm{\\sigma_z}{\\sigma_x} = 2i\\sigma_y$, show that $\\comm{A}{B} = 2i\\,(\\hat a\\times\\hat b)\\cdot\\boldsymbol\\sigma$. Then show that in a state with Bloch vector $\\vb r$ the Robertson relation of Lesson 3.8 reads $\\sigma_A\\sigma_B \\ge \\abs{\\vb r\\cdot(\\hat a\\times\\hat b)}$, and say when this bound is zero.',
        hints: ['Expand $\\comm{A}{B} = \\sum_{j,k} a_jb_k\\comm{\\sigma_j}{\\sigma_k}$. Terms with $j = k$ vanish, and each pair of different labels appears twice with opposite signs: $a_xb_y\\comm{\\sigma_x}{\\sigma_y} + a_yb_x\\comm{\\sigma_y}{\\sigma_x} = 2i(a_xb_y - a_yb_x)\\,\\sigma_z$.', 'The coefficient $a_xb_y - a_yb_x$ is the $z$ component of $\\hat a\\times\\hat b$. For the bound, use $\\expval{\\boldsymbol\\sigma} = \\vb r$.'],
        solution: 'Expanding, $\\comm{A}{B} = \\sum_{j,k}a_jb_k\\comm{\\sigma_j}{\\sigma_k}$. Terms with $j = k$ vanish because every matrix commutes with itself. Collect the rest in pairs, using $\\comm{\\sigma_k}{\\sigma_j} = -\\comm{\\sigma_j}{\\sigma_k}$: $a_xb_y\\comm{\\sigma_x}{\\sigma_y} + a_yb_x\\comm{\\sigma_y}{\\sigma_x} = 2i(a_xb_y - a_yb_x)\\,\\sigma_z$, and likewise $2i(a_yb_z - a_zb_y)\\,\\sigma_x$ and $2i(a_zb_x - a_xb_z)\\,\\sigma_y$. The three brackets are the components of $\\hat a\\times\\hat b$, so $\\comm{A}{B} = 2i\\,(\\hat a\\times\\hat b)\\cdot\\boldsymbol\\sigma$. Its expectation value is $2i\\,(\\hat a\\times\\hat b)\\cdot\\vb r$, so Robertson gives $\\sigma_A\\sigma_B \\ge \\tfrac12\\abs{2i\\,(\\hat a\\times\\hat b)\\cdot\\vb r} = \\abs{\\vb r\\cdot(\\hat a\\times\\hat b)}$. The bound is zero when the axes are parallel or opposite, so that $\\hat a\\times\\hat b = 0$ and $A$ and $B$ commute, and also whenever $\\vb r$ lies in the plane of $\\hat a$ and $\\hat b$. It is largest, $1$, for perpendicular axes with $\\vb r$ along $\\hat a\\times\\hat b$: for $A = \\sigma_x$ and $B = \\sigma_y$ at the north pole, $\\sigma_A = \\sigma_B = 1$, and the relation holds with equality. Check against Lesson 3.8, where $A = \\sigma_z$ and $B = \\sigma_x$ gave the bound $\\abs{\\sin 2\\alpha\\,\\sin\\varphi}$: that is $\\abs{r_y}$, the component of $\\vb r$ along $\\hat z\\times\\hat x = \\hat y$, for the state with Bloch angles $\\theta = 2\\alpha$ and $\\phi = \\varphi$.'
      }
    ],
    keyIdeas: [
      'Up to an overall phase, every state of a two-state system is $\\cos\\tfrac\\theta2\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\ket2$: a point on the Bloch sphere, with $\\ket1$ and $\\ket2$ at the poles. Orthogonal states are opposite points.',
      'The Bloch vector $\\vb r = (\\expval{\\sigma_x}, \\expval{\\sigma_y}, \\expval{\\sigma_z})$ gives the point’s coordinates; its height is $P_1 - P_2$.',
      'The identity and the three Pauli matrices form a basis for $2\\times2$ Hermitian matrices: each one is $a_0\\mathbf 1 + \\vb a\\cdot\\boldsymbol\\sigma$ with real coefficients, in exactly one way. So any two-state Hamiltonian is $E_0\\mathbf 1 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma$, with $\\abs{\\vb\\Omega} = \\Delta E/\\hbar$, and its energy eigenstates sit where the axis of $\\vb\\Omega$ meets the sphere.',
      'Time evolution is precession about $\\vb\\Omega$ at angular frequency $\\Delta E/\\hbar$. A state starting at a pole circles a cone whose tilt $\\beta$ sets Rabi’s amplitude $\\sin^2\\beta$.'
    ],
    equations: [
      { label: 'Bloch parametrization', tex: '\\ket{\\psi} = \\cos\\tfrac{\\theta}{2}\\ket1 + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\ket2' },
      { label: 'Bloch vector', tex: '\\vb r = \\expval{\\boldsymbol\\sigma} = (\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta)' },
      { label: 'Pauli matrices', tex: '\\sigma_x = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix},\\ \\sigma_y = \\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix},\\ \\sigma_z = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}' },
      { label: 'Pauli basis', tex: 'M = M^\\dagger \\iff M = a_0\\,\\mathbf 1 + \\vb a\\cdot\\boldsymbol\\sigma, \\qquad a_0,\\ a_x,\\ a_y,\\ a_z \\ \\text{real}' },
      { label: 'Hamiltonian as a vector', tex: 'H = E_0\\,\\mathbf 1 + \\tfrac{\\hbar}{2}\\,\\vb\\Omega\\cdot\\boldsymbol\\sigma, \\qquad \\abs{\\vb\\Omega} = \\Delta E/\\hbar' }
    ],
    terms: [
      { term: 'Bloch sphere', def: 'The sphere of states of a two-state system, with $\\theta$ and $\\phi$ in $\\cos\\tfrac\\theta2\\ket1 + e^{i\\phi}\\sin\\tfrac\\theta2\\ket2$ as polar angle and longitude.' },
      { term: 'Bloch vector', def: 'The unit vector $\\vb r = (\\expval{\\sigma_x}, \\expval{\\sigma_y}, \\expval{\\sigma_z})$ that points from the center of the sphere to the state.' },
      { term: 'Pauli matrices', def: 'The Hermitian matrices $\\sigma_x$, $\\sigma_y$, $\\sigma_z$. With the identity they form a basis for the $2\\times2$ Hermitian matrices: each one is a real combination of the four, in exactly one way.' },
      { term: 'Precession', def: 'Steady rotation of the Bloch vector about the axis $\\vb\\Omega$ of the Hamiltonian, at angular frequency $\\Delta E/\\hbar$.' }
    ],
    further: [
      'Lesson 3.12 derives precession for any axis from the rate of change of $\\expval{\\boldsymbol\\sigma}$, and Unit 4 meets the same sphere for the spin of the electron.',
      'Felix Bloch introduced this picture for nuclear spins in 1946, which is why the sphere carries his name.'
    ]
  });

  // =====================================================================================
  // 3.12  Commutators and conservation laws
  // =====================================================================================
  // A coherent state in the oscillator (ħ = m = ω = 1) released at x = 1; at scene time ts a uniform force moves the
  // center of the well to xc. Means, energy, and parity about x = 0 are exact: ⟨Π⟩ = exp(−(x̄² + p̄²)). (Edition 1.)
  function cohAt(tau, tauS, xc) {
    const x0 = 1;
    if (tau <= tauS) { const xb = x0 * Math.cos(tau), pb = -x0 * Math.sin(tau); return { x: xb, p: pb, H: 0.5 * (xb * xb + pb * pb) + 0.5, P: Math.exp(-(xb * xb + pb * pb)) }; }
    const xs = x0 * Math.cos(tauS), ps = -x0 * Math.sin(tauS), d = xs - xc, u = tau - tauS;
    const xb = xc + d * Math.cos(u) + ps * Math.sin(u), pb = -d * Math.sin(u) + ps * Math.cos(u);
    return { x: xb, p: pb, H: 0.5 * ((xb - xc) * (xb - xc) + pb * pb) + 0.5, P: Math.exp(-(xb * xb + pb * pb)) };
  }
  // a segment between two points of a 2D diagram centered at O (unit = px per unit length)
  function seg2(g, O, unit, a, b, o) { o = o || {}; g.line(O[0] + a[0] * unit, O[1] - a[1] * unit, O[0] + b[0] * unit, O[1] - b[1] * unit, o); }

  QM.lesson({
    id: 'q3l12',
    title: 'Commutators and conservation laws',
    hook: 'How averages change, what stays fixed, and which observables can be sharp together.',
    objectives: [
      'Derive $\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}} + \\expval{\\partial\\op Q/\\partial t}$ step by step, and use it to recover Ehrenfest’s theorem and the conservation of energy.',
      'Identify conserved quantities from their commutators with $\\op H$, and connect them with symmetries of the Hamiltonian.',
      'Show that commuting observables share an eigenbasis, and use a second observable to label the states of a degenerate level.',
      'Describe the Heisenberg picture, in which the operators carry the time dependence.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.12', title: 'Commutators and conservation laws', sub: 'How averages change, what stays fixed, and which observables can be sharp together', size: 104 },
        say: ['One commutator answers three questions at once.', 'How fast does an expectation value change? Which quantities never change at all? And which pairs of observables can have definite values together?']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The rate of change of any expectation value', 'Ehrenfest’s theorem and energy conservation, one line each', 'Conserved quantities, and the symmetries behind them', 'Commuting observables share eigenstates', 'The Heisenberg picture'] },
        say: ['Here is the plan.', 'First we derive the rate of change of any expectation value, the result that Lesson 3.9 borrowed.', 'It gives Ehrenfest’s theorem and the conservation of energy in one line each.', 'Then we see which quantities are conserved, and how each one comes from a symmetry.', 'Next, commuting observables turn out to share eigenstates, so they can be sharp together.', 'Finally, a change of viewpoint, in which the operators move and the states stand still.'],
        hold: 1
      },
      {
        section: 'How averages change',
        show: {
          type: 'eq', title: 'Step 1: differentiate the bracket', size: 'sm',
          lines: [
            { tex: '\\expval{Q} = \\braket{\\Psi}{\\op Q\\,\\Psi}', at: 0 },
            { tex: '\\dv{}{t}\\expval{Q} = \\braket{\\partial_t\\Psi}{\\op Q\\,\\Psi} + \\Big\\langle\\Psi\\,\\Big|\\,\\pdv{\\op Q}{t}\\,\\Psi\\Big\\rangle + \\braket{\\Psi}{\\op Q\\,\\partial_t\\Psi}', note: 'product rule: one term for each thing that can change', at: 1 },
            { tex: '\\partial_t\\Psi = \\frac{1}{i\\hbar}\\,\\op H\\Psi = -\\frac{i}{\\hbar}\\,\\op H\\Psi', note: 'the Schrödinger equation, divided by $i\\hbar$; $\\ 1/i = -i$', at: 2, box: true }
          ]
        },
        say: [
          'Start with the expectation value of an observable Q, written as a bracket.',
          'Differentiate it with respect to time. The product rule gives three terms: the state changes on each side of the bracket, and the operator itself may change, if it depends on time explicitly.',
          'The Schrödinger equation says how the state changes. Divide it by i h bar, and use one over i equals minus i: the time derivative of Psi is minus i over h bar, times H Psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 2: substitute, and move H across', size: 'sm',
          lines: [
            { tex: '\\braket{\\Psi}{\\op Q\\,\\partial_t\\Psi} = -\\frac{i}{\\hbar}\\,\\braket{\\Psi}{\\op Q\\op H\\,\\Psi}', note: 'a number on the right side of a bracket comes out unchanged', at: 0 },
            { tex: '\\braket{\\partial_t\\Psi}{\\op Q\\,\\Psi} = \\Big(\\!-\\frac{i}{\\hbar}\\Big)^{\\!*}\\braket{\\op H\\Psi}{\\op Q\\,\\Psi} = \\frac{i}{\\hbar}\\,\\braket{\\op H\\Psi}{\\op Q\\,\\Psi}', note: 'a number on the left side comes out conjugated', at: 1 },
            { tex: '\\braket{\\op H\\Psi}{\\op Q\\,\\Psi} = \\braket{\\Psi}{\\op H\\op Q\\,\\Psi}', note: '$\\op H$ is Hermitian, so it moves across (Lesson 3.4)', at: 2 }
          ]
        },
        say: [
          'Substitute into the third term first. The number minus i over h bar sits on the right side of the bracket, so it comes out unchanged.',
          'In the first term the changing state sits on the left side, and a number there comes out as its complex conjugate. Minus i over h bar becomes plus i over h bar.',
          'And because H is Hermitian, it can move across to the right side of the bracket, where it acts on Q Psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Step 3: the commutator appears', size: 'sm',
          lines: [
            { tex: '\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\braket{\\Psi}{\\op H\\op Q\\,\\Psi} - \\frac{i}{\\hbar}\\braket{\\Psi}{\\op Q\\op H\\,\\Psi} + \\Big\\langle\\pdv{\\op Q}{t}\\Big\\rangle', note: 'collect the three terms', at: 0 },
            { tex: '\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\,\\expval{\\comm{\\op H}{\\op Q}} + \\Big\\langle\\pdv{\\op Q}{t}\\Big\\rangle', at: 1, box: true, size: 38 }
          ]
        },
        say: [
          'Collect the three terms. The two that came from the Schrödinger equation have opposite signs.',
          'Together they form the commutator of H and Q. So the rate of change of any expectation value is i over h bar times the expected commutator with the Hamiltonian, plus the expected rate of change of the operator itself.',
          'In words: an observable changes on average only because it fails to commute with the Hamiltonian, or because it depends on time explicitly. This is the formula Lesson 3.9 borrowed.'
        ],
        hold: 1.5
      },
      {
        section: 'Familiar results',
        show: {
          type: 'eq', title: 'Ehrenfest’s theorem, one line each', size: 'sm',
          lines: [
            { tex: '\\comm{\\op H}{\\op x} = -\\frac{i\\hbar}{m}\\,\\op p \\quad\\Longrightarrow\\quad \\dv{\\expval{x}}{t} = \\frac{\\expval{p}}{m}', note: 'the commutator was computed on a test function in Lesson 3.9', at: 0 },
            { tex: "\\comm{\\op H}{\\op p}\\,\\psi = V\\,(-i\\hbar\\,\\psi') - (-i\\hbar)\\,(V\\psi)' = i\\hbar\\,V'\\psi", note: 'only $V(x)$ fails to commute with $\\op p$; product rule', at: 1 },
            { tex: "\\dv{\\expval{p}}{t} = \\frac{i}{\\hbar}\\,\\big(i\\hbar\\,\\expval{V'}\\big) = -\\expval{V'(x)}", note: 'Ehrenfest’s theorem (Lesson 1.10)', at: 2, box: true }
          ]
        },
        say: [
          'Now the payoff. Put in position. Lesson 3.9 found the commutator of H with x, and the formula gives the mean position changing at the mean momentum over m.',
          'Put in momentum. The kinetic energy commutes with p, so only the potential is left. On a test function, the product rule leaves i h bar times the slope of the potential.',
          'So the mean momentum changes at minus the mean slope of the potential. That is Ehrenfest’s theorem from Lesson 1.10, in one line.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Energy is conserved',
          lines: [
            { tex: '\\comm{\\op H}{\\op H} = \\op H\\op H - \\op H\\op H = 0', note: 'every operator commutes with itself', at: 0 },
            { tex: '\\dv{\\expval{H}}{t} = \\Big\\langle\\pdv{\\op H}{t}\\Big\\rangle', at: 1, box: true },
            { tex: '\\pdv{\\op H}{t} = 0 \\quad\\Longrightarrow\\quad \\expval{H} \\ \\text{is constant}', note: 'the conservation of energy', at: 2 }
          ]
        },
        say: [
          'Put in the Hamiltonian itself. Every operator commutes with itself, so the commutator term vanishes.',
          'The mean energy can change only if the Hamiltonian depends explicitly on time, for example when a field is switched on or a wall is moved.',
          'When nothing in the Hamiltonian depends on time, the mean energy is constant. That is the conservation of energy, in its quantum form.'
        ]
      },
      {
        section: 'Conserved quantities',
        show: {
          type: 'cards', title: 'Conserved quantities come from symmetries', cols: 2,
          cards: [
            { k: 'Conserved', head: 'Commutes with $\\op H$', tex: '\\comm{\\op H}{\\op Q} = 0, \\qquad \\pdv{\\op Q}{t} = 0', texSize: 28, body: 'Then $\\expval{Q}$, and the probability of every outcome of $Q$, stay constant in every state.', at: 0, accent: true },
            { k: 'Energy', head: 'The laws do not change in time', body: '$\\op H$ commutes with itself. Conserved whenever $\\op H$ has no explicit time dependence.', at: 2 },
            { k: 'Momentum', head: 'Space looks the same everywhere', body: '$\\comm{\\op H}{\\op p} = i\\hbar V\'$ vanishes when $V$ is constant.', at: 2 },
            { k: 'Parity', head: 'A mirror at the origin', body: 'The reflection $\\op\\Pi\\,\\psi(x) = \\psi(-x)$ commutes with $\\op H$ when $V(-x) = V(x)$.', at: 3 }
          ]
        },
        say: [
          'Suppose Q commutes with H and has no explicit time dependence. Then its expectation value never changes, in any state.',
          'Neither does the probability of any of its outcomes. Those probabilities are expectation values of functions of Q, and functions of Q commute with H too. Such a Q is called a conserved quantity.',
          'Energy is conserved when the Hamiltonian does not change in time. Momentum is conserved when the potential is flat, so that space looks the same everywhere.',
          'And parity, which reflects a wave function through the origin, is conserved when the potential is symmetric. In words: each symmetry of the Hamiltonian brings a conserved quantity.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'What changes and what does not',
          draw(g, s) {
            const c = g.c, rate = 0.8, xc = 0.8, tw = 10 * PI;
            const ts = s.cues[3] !== undefined && s.cue >= 3 ? s.cues[3] : Infinity;
            const tau = rate * s.T, tauS = rate * ts, on = tau > tauS;
            const now = cohAt(tau, tauS, xc);
            const F = g.frame(110, 150, 1060, 235, [-4, 4], [-0.05, 0.82]);
            const n = 260, xs = [], Vs = [], re = [], im = [];
            for (let i = 0; i <= n; i++) {
              const x = -4 + 8 * i / n, a = Math.exp(-(x - now.x) * (x - now.x) / 2) / Math.pow(PI, 0.25), ph = now.p * (x - now.x / 2) - tau / 2;
              xs.push(x); Vs.push(0.11 * 0.5 * Math.pow(x - (on ? xc : 0), 2)); re.push(a * Math.cos(ph)); im.push(a * Math.sin(ph));
            }
            g.potential(F, xs, Vs, { alpha: 0.45 });
            g.vline(F, 0, { color: c.fg3, width: 1.2 });
            g.text('x = 0', F.X(0) + 8, F.y + 12, { font: 'mono', size: 15, color: c.fg3 });
            g.phaseArea(F, xs, re, im, { alpha: 0.95, outlineColor: '#F8F8F8' });
            if (on) { const ap = g.alpha(s, 3, 0.4); g.arrow(F.X(-3.4), F.Y(0.62), F.X(-2.3), F.Y(0.62), { color: c.coral, width: 3, head: 13, alpha: ap }); g.text('uniform push', F.X(-3.4), F.Y(0.72), { size: 18, color: c.coral, alpha: ap }); }
            const Q = [['x', '\\expval{x}', c.purple, [-1.2, 2.8], [0, 2], 110, 452], ['p', '\\expval{p}', c.teal, [-2, 2], [-2, 0, 2], 680, 452], ['H', '\\expval{H}', c.gold, [0, 2.3], [0, 1, 2], 110, 580], ['P', '\\expval{\\Pi}', c.sky, [-0.05, 1.05], [0, 1], 680, 580]];
            Q.forEach(([k, lab, col, yr, yt, x0, y0], i) => {
              const a = k === 'H' || k === 'P' ? g.alpha(s, 2, 0.5) : g.alpha(s, 1, 0.5);
              if (a <= 0) return;
              const G = g.frame(x0, y0, 490, 66, [0, tw], yr);
              g.ctx.save(); g.ctx.globalAlpha = a; g.grid(G, { yticks: yt, xticks: false }); g.ctx.restore();
              const m = Math.max(2, Math.min(400, Math.ceil(Math.min(tau, tw) * 14)));
              const xx = [], yy = [];
              for (let j = 0; j <= m; j++) { const tt = Math.min(tau, tw) * j / m; xx.push(tt); yy.push(cohAt(tt, tauS, xc)[k]); }
              g.path(G, xx, yy, { color: col, width: 2.5, alpha: a });
              if (on && tauS < tw) g.vline(G, tauS, { color: c.coral, width: 1.5, alpha: a });
              g.tex('ql' + i, lab + ' = ' + now[k].toFixed(2).replace('-', '−'), x0, y0 - 18, { size: 22, color: col, anchor: 'w', alpha: a });
            });
          }
        },
        say: [
          'Here is a wave packet swinging in a harmonic well, a potential that is symmetric about the origin.',
          'The mean position and the mean momentum oscillate, as the commutator formula says they must.',
          'Two quantities stay perfectly flat. One is the energy. The other is the parity, which measures how much the state overlaps its own mirror image.'
        ],
        ask: {
          q: 'Now a uniform force is switched on, pushing the particle to the right: $V$ becomes $\\tfrac12 m\\omega^2x^2 - Fx$. Once the force is on, which of the two flat traces keeps changing?',
          choices: ['$\\expval{H}$ only', '$\\expval{\\Pi}$ only', 'Both', 'Neither'],
          answer: 1,
          explain: 'After the switch, $\\op H$ is again independent of time, so $\\expval{H}$ is constant at its new value. But $V(-x) \\ne V(x)$ now, so $\\op\\Pi$ no longer commutes with $\\op H$, and $\\expval{\\Pi}$ varies.'
        }
      },
      {
        say: [
          'Here is the push. The energy jumps once, at the instant the Hamiltonian itself changes, and stays constant afterward.',
          'But the potential is no longer symmetric about the origin, so parity no longer commutes with H, and its trace begins to swing.'
        ]
      },
      {
        section: 'Compatible observables',
        show: {
          type: 'eq', title: 'Commuting observables share eigenvectors', size: 'sm',
          lines: [
            { tex: '\\comm{\\op A}{\\op B} = 0, \\qquad \\op A\\ket{a} = a\\ket{a}', at: 0 },
            { tex: '\\op A\\,\\big(\\op B\\ket{a}\\big) = \\op B\\op A\\ket{a} = a\\,\\big(\\op B\\ket{a}\\big)', note: '$\\op B\\ket a$ is again an eigenvector of $\\op A$, with eigenvalue $a$', at: 1 },
            { tex: '\\text{nondegenerate } a: \\quad \\op B\\ket{a} = b\\,\\ket{a}', note: 'a one-dimensional eigenspace holds only multiples of $\\ket a$', at: 2 },
            { tex: '\\text{degenerate } a: \\quad \\text{diagonalize } \\op B \\text{ inside the eigenspace}', note: 'as in Lesson 3.5', at: 3 },
            { tex: '\\comm{\\op A}{\\op B} = 0 \\iff \\text{a common orthonormal eigenbasis } \\ket{a, b}', at: 4, box: true }
          ]
        },
        say: [
          'Now the third question. Let A and B commute, and take an eigenvector of A, with eigenvalue a.',
          'Apply A to B times that vector, and swap the order, which is allowed because they commute. So B times the eigenvector is again an eigenvector of A, with the same eigenvalue.',
          'If that eigenspace is one-dimensional, B can only multiply the vector by a number, so it is an eigenvector of B as well.',
          'If the eigenspace is larger, B acts as a Hermitian operator inside it, so diagonalize B there, as in Lesson 3.5.',
          'Either way, commuting observables share an eigenbasis, and conversely, operators that are diagonal in the same basis commute. In words: compatible observables can be sharp together.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Aligned axes, zero commutator',
          draw(g, s) {
            const c = g.c, D2 = PI / 180, O = [330, 410], R = 175, thA = 20 * D2;
            let dl = 55 * D2;
            if (s.cue >= 1) dl = 55 * D2 + 24 * D2 * (s.T - s.cues[1]);
            dl = ((dl % PI) + PI) % PI;
            g.circle(O[0], O[1], R, { color: c.grid, width: 1 });
            const axis = (ang, col, lab, key, w, r) => {
              const v = [Math.cos(ang), Math.sin(ang)];
              seg2(g, O, R * 1.12, [-v[0], -v[1]], [v[0], v[1]], { color: col, width: w });
              const off = r < 1 ? 22 : 0;
              g.tex(key, lab, O[0] + r * R * v[0] - off * v[1], O[1] - r * R * v[1] - off * v[0], { size: 24, color: col });
            };
            axis(thA, c.purple, '\\ket{a_1}', 'a1', 3.5, 1.27);
            axis(thA + PI / 2, c.teal, '\\ket{a_2}', 'a2', 3.5, 1.27);
            axis(thA + dl, c.coral, '\\ket{b_1}', 'b1', 2.5, 0.7);
            axis(thA + dl + PI / 2, c.sky, '\\ket{b_2}', 'b2', 2.5, 0.7);
            g.dot(O[0], O[1], { r: 4, color: c.fg2 });
            g.text('angle between the bases: ' + Math.round(dl / D2) + '°', O[0], 660, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
            const F = g.frame(700, 215, 470, 300, [0, 180], [0, 1.12]);
            g.grid(F, { yticks: [0, 0.5, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
            const a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), dd = dl / D2;
            g.fn(F, d => Math.abs(Math.sin(2 * d * D2)), { color: c.gold, width: 3, alpha: a1 });
            g.fn(F, d => Math.pow(Math.cos(d * D2), 4) + Math.pow(Math.sin(d * D2), 4), { color: c.purple, width: 3, alpha: a2 });
            g.vline(F, dd, { color: c.fg3, width: 1, alpha: a1 });
            g.dot(F.X(dd), F.Y(Math.abs(Math.sin(2 * dl))), { r: 7, color: c.gold, alpha: a1 });
            g.dot(F.X(dd), F.Y(Math.pow(Math.cos(dl), 4) + Math.pow(Math.sin(dl), 4)), { r: 7, color: c.purple, alpha: a2 });
            g.md('cl', 'size of $\\comm{A}{B}$, relative to its largest value', 935, 170, { size: 21, color: c.gold, alpha: a1 });
            g.md('rl', 'chance that $A$, then $B$, then $A$ again repeats the first result', 935, 590, { size: 21, color: c.purple, width: 470, alpha: a2 });
          }
        },
        say: [
          'Here is the picture for two by two matrices. A has the purple and teal eigenvector axes, and B has the coral and blue ones.',
          'As B turns, the size of the commutator, in gold, rises and falls. It vanishes only when the two sets of axes line up.',
          'Purple is the chance that measuring A, then B, then A again repeats the first result. It reaches one exactly where the commutator vanishes: compatible observables never disturb each other.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Two ways to label one energy',
          draw(g, s) {
            const c = g.c, w = 1.5 * s.T, A = 0.62;
            const panels = [
              { at: 0, x: 110, y: 230, f: x => [A * Math.cos(x - w), A * Math.sin(x - w)], lab: 'e^{ikx}: \\quad p = +\\hbar k', col: c.purple },
              { at: 0, x: 680, y: 230, f: x => [A * Math.cos(-x - w), A * Math.sin(-x - w)], lab: 'e^{-ikx}: \\quad p = -\\hbar k', col: c.purple },
              { at: 2, x: 110, y: 440, f: x => [Math.SQRT2 * A * Math.cos(x) * Math.cos(w), -Math.SQRT2 * A * Math.cos(x) * Math.sin(w)], lab: '\\cos kx: \\quad \\Pi = +1', col: c.teal },
              { at: 2, x: 680, y: 440, f: x => [Math.SQRT2 * A * Math.sin(x) * Math.cos(w), -Math.SQRT2 * A * Math.sin(x) * Math.sin(w)], lab: '\\sin kx: \\quad \\Pi = -1', col: c.teal }
            ];
            panels.forEach((Pn, i) => {
              const a = g.alpha(s, Pn.at, 0.6);
              if (a <= 0) return;
              const F = g.frame(Pn.x, Pn.y, 490, 120, [-2 * PI, 2 * PI], [-0.05, 0.85]);
              const xs = [], re = [], im = [];
              for (let j = 0; j <= 240; j++) { const x = -2 * PI + 4 * PI * j / 240, v = Pn.f(x); xs.push(x); re.push(v[0]); im.push(v[1]); }
              g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.2, alpha: a });
              g.phaseArea(F, xs, re, im, { alpha: 0.9 * a, outlineColor: '#F8F8F8' });
              g.vline(F, 0, { color: c.fg3, width: 1, alpha: a });
              g.tex('pl' + i, Pn.lab, Pn.x + 245, Pn.y - 22, { size: 25, color: Pn.col, alpha: a });
            });
            g.tex('en', 'E = \\frac{\\hbar^2k^2}{2m} \\ \\text{ for all four states}', 640, 158, { size: 26, color: c.fg2, alpha: g.alpha(s, 0) });
            g.tex('cs', '\\cos kx = \\tfrac12\\big(e^{ikx} + e^{-ikx}\\big)', 355, 600, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) * (1 - g.alpha(s, 4)) });
            g.tex('ac', '\\op\\Pi\\,\\op p\\,\\op\\Pi^{-1} = -\\op p', 925, 600, { size: 26, color: c.coral, alpha: g.alpha(s, 3) * (1 - g.alpha(s, 4)) });
            g.md('cs2', 'Complete sets for the free particle: $\\{\\op p\\}$, or $\\{\\op H, \\op\\Pi\\}$', 640, 605, { size: 24, color: c.fg, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Degeneracy is where a second observable earns its keep. A free particle with momentum h bar k and one with minus h bar k have the same energy.',
          'Momentum commutes with H, so it can label the two states: a wave moving right and a wave moving left.',
          'Parity commutes with H too, and it labels them differently: an even cosine and an odd sine, standing waves built from the same pair.',
          'Both labelings are legitimate, but they cannot be combined, because momentum and parity do not commute with each other. A reflection reverses momentum.',
          'A set of commuting observables whose eigenvalues together pick out a single state is called complete. For the free particle, momentum alone will do; so will energy together with parity.'
        ],
        ask: {
          q: '$\\op A$ commutes with $\\op H$, and $\\op B$ commutes with $\\op H$. Must $\\op A$ commute with $\\op B$?',
          choices: ['Yes, always', 'Yes, if both are Hermitian', 'No: inside a degenerate level of $\\op H$ they can pick different eigenvectors', 'No: commuting with $\\op H$ says nothing about eigenvectors'],
          answer: 2,
          explain: 'Momentum and parity both commute with the free-particle Hamiltonian, yet $\\op\\Pi\\op p = -\\op p\\op\\Pi$. Each shares eigenvectors with $\\op H$, but inside a degenerate level they choose different ones. If every level of $\\op H$ were nondegenerate, both would be diagonal in the energy basis and would commute.'
        }
      },
      {
        section: 'The Heisenberg picture',
        show: {
          type: 'eq', title: 'Moving the time dependence onto the operators', size: 'sm',
          lines: [
            { tex: 'e^{-i\\op Ht/\\hbar} = \\sum_n e^{-iE_nt/\\hbar}\\ket{E_n}\\bra{E_n}, \\qquad \\ket{\\Psi(t)} = e^{-i\\op Ht/\\hbar}\\ket{\\Psi(0)}', note: 'time evolution as a function of $\\op H$ (Lesson 3.5)', at: 0 },
            { tex: '\\expval{Q}(t) = \\braket{\\Psi(0)}{\\,e^{i\\op Ht/\\hbar}\\,\\op Q\\,e^{-i\\op Ht/\\hbar}\\,\\Psi(0)}', note: 'move the left factor across: its adjoint is $e^{+i\\op Ht/\\hbar}$', at: 1 },
            { tex: '\\op Q_H(t) \\equiv e^{i\\op Ht/\\hbar}\\,\\op Q\\,e^{-i\\op Ht/\\hbar}', note: 'the state stays fixed; the operator moves', at: 2, box: true },
            { tex: '\\dv{\\op Q_H}{t} = \\frac{i}{\\hbar}\\op H\\op Q_H - \\frac{i}{\\hbar}\\op Q_H\\op H = \\frac{i}{\\hbar}\\comm{\\op H}{\\op Q_H}', note: 'differentiate each exponential; $\\op H$ commutes with both', at: 3 },
            { tex: '\\text{free particle:} \\quad \\op p_H(t) = \\op p, \\qquad \\op x_H(t) = \\op x + \\frac{\\op p}{m}\\,t', note: 'the classical motion, as an identity between operators', at: 4 }
          ]
        },
        say: [
          'Finally, a change of viewpoint. Lesson 3.5 wrote time evolution as a single operator, the exponential of minus i H t over h bar: the recipe of Lesson 3.10 in one symbol.',
          'Write the expectation value with it, and move the left factor across the bracket. Its adjoint flips the sign of i.',
          'Now group the operators. Sandwiching Q between the two exponentials defines the Heisenberg operator, Q of t. The state stays fixed, and the operator moves.',
          'Differentiate the sandwich, one exponential at a time. The operator obeys the commutator equation itself, with no brackets around it.',
          'For a free particle, momentum stays constant and position grows linearly in time: the classical motion, now as an identity between operators. Every prediction agrees with the usual picture.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Every expectation value obeys $\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}} + \\expval{\\partial_t\\op Q}$, which contains Ehrenfest’s theorem and energy conservation.',
            'An observable that commutes with a time-independent $\\op H$ is conserved. Symmetries supply them: uniform space gives momentum, a mirror gives parity.',
            'Commuting observables share an eigenbasis and can be sharp together. A second observable labels the states of a degenerate level.',
            'In the Heisenberg picture the operators move: $\\op Q_H(t) = e^{i\\op Ht/\\hbar}\\op Q\\,e^{-i\\op Ht/\\hbar}$.'
          ]
        },
        say: [
          'To recap.',
          'Every expectation value changes at a rate set by its commutator with the Hamiltonian, which contains Ehrenfest’s theorem and the conservation of energy.',
          'An observable that commutes with a time-independent Hamiltonian is conserved, and symmetries supply them: momentum from uniform space, parity from a mirror.',
          'Commuting observables share an eigenbasis, so they can be sharp together. That is how the states of hydrogen will be labeled in Unit 4.',
          'And in the Heisenberg picture the operators carry the time dependence, with exactly the same predictions. That completes the formalism.'
        ]
      }
    ],
    explore: [
      {
        sim: 'conserved', title: 'Conservation lab',
        config: { pot: 'harmonic', start: 'packet' },
        intro: 'A wave packet in a potential of your choice, solved on a grid with $\\hbar = m = 1$. The four traces record $\\expval{x}$, $\\expval{p}$, $\\expval{H}$, and the parity $\\expval{\\Pi} = \\int\\psi^*(x)\\,\\psi(-x)\\,\\dd x$, which measures how much the state overlaps its mirror image through $x = 0$. **Even part** and **Odd part** replace the packet by $\\psi(x) \\pm \\psi(-x)$, normalized. Turn on the commutators to check your predictions.',
        tasks: [
          'Start with **Harmonic well** and the default packet. Before the run, predict which traces will be flat. Then check, and confirm that $\\expval{\\Pi} = e^{-(x_0^2 + p_0^2)} = 0.237$ for this packet, which starts at $x_0 = -1.2$ with $p_0 = 0$.',
          'Switch to **Lopsided well**, which is stiffer on the right. Predict which of the flat traces from the first task now moves. Is energy still conserved?',
          'Choose **Free particle** and predict the slope of the $\\expval{x}$ trace from $\\dv{\\expval{x}}{t} = \\expval{p}/m$, then check it with the readouts. Then choose **Even part**: two packets approach each other and interfere. Predict $\\expval{x}$, $\\expval{p}$, and $\\expval{\\Pi}$ throughout, then watch the collision.',
          'Choose **Double well**, with the packet in the left well. The probability tunnels across, so $\\expval{x}$ goes from $-2$ to nearly $+2$. Predict $\\expval{\\Pi}$ during the transfer, then explain the result with the even and odd stationary states of Lesson 3.10.',
          'Choose **Shaken well**, whose center swings back and forth at the oscillator’s own frequency. Predict what happens to $\\expval{H}$, and explain it with $\\dv{\\expval{H}}{t} = \\expval{\\partial H/\\partial t}$. Does any conservation law still hold?'
        ]
      }
    ],
    examples: [
      {
        title: 'Precession from a commutator',
        prompt: 'For the two-state Hamiltonian $H = E_0\\,\\mathbf 1 + \\tfrac{\\hbar}{2}\\,\\vb\\Omega\\cdot\\boldsymbol\\sigma$ of Lesson 3.11, find how the Bloch vector $\\vb r = \\expval{\\boldsymbol\\sigma}$ changes in time, and identify two conserved quantities. Use $\\comm{\\sigma_x}{\\sigma_y} = 2i\\sigma_z$ and its cyclic partners $\\comm{\\sigma_y}{\\sigma_z} = 2i\\sigma_x$, $\\comm{\\sigma_z}{\\sigma_x} = 2i\\sigma_y$.',
        steps: [
          '**The rate equation.** No $\\sigma_k$ depends on time, and $E_0\\mathbf 1$ commutes with everything, so $\\dot r_z = \\frac{i}{\\hbar}\\expval{\\comm{\\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma}{\\sigma_z}}$.',
          '**The commutators needed.** $\\comm{\\sigma_x}{\\sigma_z} = -2i\\sigma_y$ (swap the order in $\\comm{\\sigma_z}{\\sigma_x}$), $\\comm{\\sigma_y}{\\sigma_z} = 2i\\sigma_x$, and $\\comm{\\sigma_z}{\\sigma_z} = 0$.',
          '**Commute.** $\\comm{\\tfrac\\hbar2\\vb\\Omega\\cdot\\boldsymbol\\sigma}{\\sigma_z} = \\tfrac\\hbar2\\big(\\Omega_x(-2i\\sigma_y) + \\Omega_y(2i\\sigma_x)\\big) = i\\hbar\\,(\\Omega_y\\sigma_x - \\Omega_x\\sigma_y)$.',
          '**Take the expectation value.** $\\dot r_z = \\frac{i}{\\hbar}\\cdot i\\hbar\\,(\\Omega_yr_x - \\Omega_xr_y) = \\Omega_xr_y - \\Omega_yr_x$, which is the $z$ component of $\\vb\\Omega\\times\\vb r$.',
          '**All three components.** Cycling the labels $x \\to y \\to z \\to x$ gives the other two the same way, so $\\dot{\\vb r} = \\vb\\Omega\\times\\vb r$: precession about $\\vb\\Omega$ at angular frequency $\\abs{\\vb\\Omega} = \\Delta E/\\hbar$, for an axis in any direction. Lesson 3.11 needed exactly this.',
          '**Two conserved quantities.** $\\dv{}{t}(\\vb\\Omega\\cdot\\vb r) = \\vb\\Omega\\cdot(\\vb\\Omega\\times\\vb r) = 0$; since $\\expval{H} = E_0 + \\tfrac\\hbar2\\vb\\Omega\\cdot\\vb r$, this is energy conservation. And $\\dv{}{t}\\abs{\\vb r}^2 = 2\\,\\vb r\\cdot(\\vb\\Omega\\times\\vb r) = 0$: the point stays on the sphere.'
        ],
        takeaway: 'For a finite system, the commutator formula turns into ordinary differential equations for expectation values. For a two-state system it is the equation of a precessing top, with energy conservation built in.'
      },
      {
        title: 'An electron on a ring: one energy, two labels',
        prompt: 'An electron moves freely around a ring of circumference $L = 10.0\\ \\text{nm}$. Its stationary states are $e^{2\\pi inx/L}$ for every integer $n$, with momentum $p_n = nh/L$ and energy $E_n = p_n^2/2m$, so each level with $n \\ne 0$ holds two states. (a) Show that momentum and parity about $x = 0$ both commute with $\\op H = \\op p^2/2m$. (b) The electron is in $\\psi \\propto \\cos(2\\pi x/L)$. What can a momentum measurement give, and what is the state afterward? (c) What would a parity measurement give next, and what energy does each of these states have? Use $hc = 1239.8\\ \\text{eV·nm}$ and $m_ec^2 = 0.511\\ \\text{MeV}$.',
        steps: [
          '**Momentum commutes.** $\\op p$ commutes with $\\op p^2 = \\op p\\op p$, because $\\op p\\,\\op p^2 = \\op p^3 = \\op p^2\\,\\op p$.',
          '**Parity commutes.** Reflect, then differentiate: $\\op p\\,\\op\\Pi\\,\\psi = -i\\hbar\\,\\dv{}{x}\\psi(-x) = +i\\hbar\\,\\psi\'(-x)$, while $\\op\\Pi\\,\\op p\\,\\psi = -i\\hbar\\,\\psi\'(-x)$. So $\\op\\Pi\\op p = -\\op p\\op\\Pi$, and moving $\\op\\Pi$ past two factors of $\\op p$ flips the sign twice: $\\op\\Pi\\op p^2 = \\op p^2\\op\\Pi$.',
          '**Two labels for one level.** Momentum labels the $n = \\pm1$ level with $e^{\\pm2\\pi ix/L}$, moving left or right. Parity labels it with $\\cos(2\\pi x/L)$, even, and $\\sin(2\\pi x/L)$, odd. Both pairs are bases for the same two-state level.',
          '**Measuring $p$.** $\\cos(2\\pi x/L) = \\tfrac12\\big(e^{2\\pi ix/L} + e^{-2\\pi ix/L}\\big)$, so $p = +h/L$ and $p = -h/L$ each occur with probability $\\tfrac12$; $h/L = 6.63\\times10^{-26}\\ \\text{kg·m/s}$. The result $+h/L$ leaves $e^{2\\pi ix/L}$.',
          '**Then measuring parity.** $e^{2\\pi ix/L} = \\cos(2\\pi x/L) + i\\sin(2\\pi x/L)$, an equal mix of even and odd, so parity now gives $+1$ or $-1$ with probability $\\tfrac12$ each, although before the momentum measurement it was certainly $+1$.',
          '**The energy never changes.** All of these states have $E_1 = \\dfrac{(hc)^2}{2\\,m_ec^2\\,L^2} = \\dfrac{(1239.8)^2}{2(0.511\\times10^6)(10.0)^2}\\ \\text{eV} = 15.0\\ \\text{meV}$. Energy is compatible with momentum and with parity, but momentum and parity are not compatible with each other: inside the degenerate level, the last of them you measure decides which basis the state lands in.'
        ],
        takeaway: 'To label a degenerate level, pick an observable that commutes with $\\op H$. Two such observables need not commute with each other, so the labels, and the basis, depend on the choice.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'multi', tag: 'Conserved quantities',
        prompt: 'A free particle moves in one dimension, with $V = 0$. Which observables are conserved? Select all that apply.',
        choices: ['$\\op H$', '$\\op p$', 'The parity $\\op\\Pi$', '$\\op p^2$', '$\\op x$'],
        answer: [0, 1, 2, 3],
        hints: ['Check each commutator with $\\op H = \\op p^2/2m$.', '$\\comm{\\op H}{\\op x} = -\\frac{i\\hbar}{m}\\op p$.'],
        solution: '$\\op H$, $\\op p$, and $\\op p^2$ all commute with $\\op p^2$. Parity commutes with $\\op H$ because $\\op\\Pi\\op p^2\\op\\Pi^{-1} = \\op p^2$. Only $\\op x$ fails: $\\dv{\\expval{x}}{t} = \\expval{p}/m$, which is not zero for a moving particle. Notice that $\\op p$ and $\\op\\Pi$ are both conserved although they do not commute with each other, which forces every level with $p \\ne 0$ to be degenerate.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Ehrenfest, exactly',
        prompt: 'A slow neutron moves in Earth’s gravity, $V = mgx$ with $x$ measured upward. By how much does its mean velocity $\\expval{p}/m$ change in $0.10\\ \\text{s}$? Give the magnitude in m/s, with $g = 9.81\\ \\text{m/s}^2$.',
        answer: 0.981, units: 'm/s',
        hints: ['$\\dv{\\expval{p}}{t} = -\\expval{V\'(x)}$, and here $V\' = mg$ is the same everywhere.'],
        solution: 'With $V\' = mg$ constant, $\\dv{\\expval{p}}{t} = -mg$ exactly, whatever the shape of the wave packet. The mean velocity changes by $gt = 9.81 \\times 0.10\\ \\text{m/s} = 0.981\\ \\text{m/s}$, downward. For a linear potential the mean follows the classical motion exactly, because the average of a constant slope is that slope.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'A commutator',
        prompt: 'For the oscillator, $\\op H = \\op p^2/2m + \\tfrac12 kx^2$. What is $\\comm{\\op H}{\\op p}$?',
        choices: ['$0$', '$i\\hbar k\\,\\op x$', '$-i\\hbar k\\,\\op x$', '$i\\hbar\\,\\op p/m$'],
        answer: 1,
        why: ['The potential does not commute with $\\op p$, so momentum is not conserved in the well.', 'Correct: $\\comm{\\op H}{\\op p} = i\\hbar V\'$ with $V\' = kx$.', 'Check the sign with the lecture: $\\comm{\\op H}{\\op p}\\psi = i\\hbar V\'\\psi$.', 'That is the form of $\\comm{\\op H}{\\op x}$, up to sign; the kinetic term commutes with $\\op p$.'],
        hints: ['Only the potential term fails to commute with $\\op p$. The lecture found $\\comm{\\op H}{\\op p} = i\\hbar V\'(x)$.'],
        solution: '$\\comm{\\op H}{\\op p} = i\\hbar V\'(x) = i\\hbar k\\,\\op x$. Then $\\dv{\\expval{p}}{t} = \\frac{i}{\\hbar}(i\\hbar k\\expval{x}) = -k\\expval{x}$: Hooke’s law for the means, so the mean position oscillates exactly like a classical mass on a spring.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'A spreading packet',
        prompt: 'For a free particle, $\\dv{}{t}\\expval{x^2} = \\expval{\\op x\\op p + \\op p\\op x}/m$. An electron is in the twisted Gaussian $\\psi \\propto e^{-x^2/4\\sigma^2}e^{i\\beta x^2}$ with $\\sigma = 1.0\\ \\text{nm}$ and $\\beta = 0.50\\ \\text{nm}^{-2}$, for which $\\expval{\\op x\\op p + \\op p\\op x} = 4\\hbar\\beta\\sigma^2$. How fast is $\\sigma_x^2$ growing at this moment? Give the rate in $\\text{nm}^2/\\text{fs}$, using $\\hbar/m_e = 0.1158\\ \\text{nm}^2/\\text{fs}$.',
        answer: 0.2316, units: 'nm²/fs',
        hints: ['$\\expval{x} = 0$ and $\\dv{\\expval{x}}{t} = \\expval{p}/m = 0$ here, so $\\dv{}{t}\\sigma_x^2 = \\dv{}{t}\\expval{x^2}$.', 'Substitute: $\\dv{}{t}\\expval{x^2} = 4\\,(\\hbar/m)\\,\\beta\\sigma^2$.'],
        solution: 'The packet is centered and at rest on average, so $\\sigma_x^2 = \\expval{x^2}$ changes at $\\dfrac{4\\hbar\\beta\\sigma^2}{m} = 4(0.1158\\ \\text{nm}^2/\\text{fs})(0.50\\ \\text{nm}^{-2})(1.0\\ \\text{nm}^2) = 0.23\\ \\text{nm}^2/\\text{fs}$. The formula comes from $\\comm{\\op H}{\\op x^2} = -\\frac{i\\hbar}{m}(\\op x\\op p + \\op p\\op x)$. A positive twist means the faster parts are on the outside, so the packet is spreading; a negative twist would focus it for a while.'
      },
      {
        id: 'p5', level: 2, type: 'multi', tag: 'Sharp together',
        prompt: 'Which pairs of observables can have definite values at the same time, in a whole basis of shared eigenstates? Select all that apply.',
        choices: ['$\\op x$ and $\\op p_y$ for a particle in three dimensions', '$\\op x$ and $\\op p_x$', '$\\op p_x$ and $\\op p_y$', '$\\op H$ and $\\op\\Pi$ for $V(x) = \\lambda x^4$', 'Momentum $\\op p$ and parity $\\op\\Pi$ in one dimension'],
        answer: [0, 2, 3],
        hints: ['A common eigenbasis exists exactly when the operators commute.', 'Operators acting on different coordinates commute. Reflecting and then differentiating differs from differentiating and then reflecting.'],
        solution: '$\\op x$ and $\\op p_y = -i\\hbar\\,\\partial/\\partial y$ act on different variables, so they commute, and so do $\\op p_x$ and $\\op p_y$, since mixed partial derivatives are equal. $\\op H$ and $\\op\\Pi$ commute for any even potential, such as $\\lambda x^4$. But $\\comm{\\op x}{\\op p_x} = i\\hbar$, and $\\op\\Pi\\op p = -\\op p\\op\\Pi$, so those pairs share no complete set of eigenstates.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A precessing spin',
        prompt: 'A spin in a magnetic field along $x$ has $H = \\tfrac{\\hbar\\Omega}{2}\\sigma_x$ with $\\Omega = 2.0\\times10^7\\ \\text{s}^{-1}$. At one moment its Bloch vector is $\\vb r = (0.36,\\ 0.48,\\ 0.80)$. Find $\\dv{}{t}\\expval{\\sigma_z}$ at that moment, in units of $10^6\\ \\text{s}^{-1}$.',
        answer: 9.6, tol: 0.01,
        hints: ['Use $\\dot{\\vb r} = \\vb\\Omega\\times\\vb r$ from the first worked example, with $\\vb\\Omega = (\\Omega, 0, 0)$.'],
        solution: 'With $\\vb\\Omega = (\\Omega, 0, 0)$, the $z$ component of $\\vb\\Omega\\times\\vb r$ is $\\Omega_xr_y - \\Omega_yr_x = \\Omega r_y = (2.0\\times10^7)(0.48)\\ \\text{s}^{-1} = 9.6\\times10^6\\ \\text{s}^{-1}$. The $x$ component, $\\expval{\\sigma_x}$, is conserved here because $\\sigma_x$ commutes with $H$: it stays at $0.36$ while $y$ and $z$ rotate.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Symmetry does the work',
        prompt: 'An electron hops among three identical sites at the corners of a triangle, with $H = \\begin{pmatrix} 0 & -A & -A \\\\ -A & 0 & -A \\\\ -A & -A & 0\\end{pmatrix}$ in the site basis. The rotation $R$ that takes site 1 to 2, 2 to 3, and 3 to 1 commutes with $H$. The electron starts on site 1. What is the largest probability of ever finding it on site 2?',
        answer: 0.4444, tol: 0.01,
        hints: ['$R$ has the distinct eigenvalues $1, \\omega, \\omega^2$ with $\\omega = e^{2\\pi i/3}$, and eigenvectors $\\tfrac{1}{\\sqrt3}(1, \\omega^k, \\omega^{2k})$. Distinct eigenvalues and $\\comm{R}{H} = 0$ make these eigenvectors of $H$ too.', 'The energies are $-2A$ for $k = 0$ and $+A$ for $k = 1, 2$, so $\\mel{2}{U(t)}{1} = \\tfrac13\\big(e^{2iAt/\\hbar} + (\\omega + \\omega^2)\\,e^{-iAt/\\hbar}\\big)$.'],
        solution: 'Since $H = -A(R + R^{-1})$, and $R$ has eigenvalue $\\omega^{-k}$ on $v_k = \\tfrac{1}{\\sqrt3}(1, \\omega^k, \\omega^{2k})$, the energies are $-2A\\cos(2\\pi k/3)$: $-2A$ once and $+A$ twice. Expanding site 1 in the $v_k$ and attaching phases, with $\\omega + \\omega^2 = -1$, gives $\\mel{2}{U(t)}{1} = \\tfrac13\\big(e^{2iAt/\\hbar} - e^{-iAt/\\hbar}\\big)$, so $P_{1\\to2}(t) = \\tfrac19\\abs{e^{3iAt/\\hbar} - 1}^2 = \\tfrac49\\sin^2\\dfrac{3At}{2\\hbar}$. The largest value is $\\tfrac49 = 0.444$, first reached at $t = \\pi\\hbar/3A$, when site 3 has the same probability and site 1 keeps $\\tfrac19$. Symmetry diagonalized $H$ without solving a cubic.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Forced degeneracy',
        prompt: 'Suppose $\\op A$ and $\\op B$ both commute with $\\op H$ but not with each other. Show that $\\op H$ must have at least one degenerate energy level. Then use $\\op p$ and $\\op\\Pi$ to show that every free-particle level with $p \\ne 0$ is degenerate.',
        hints: ['Suppose instead that every level of $\\op H$ were nondegenerate. What does the theorem of the lecture say about the eigenvectors of $\\op H$?', 'For the free particle, apply $\\op\\Pi$ to a momentum eigenstate $\\ket{p}$ and ask for its energy and its momentum.'],
        solution: 'If every level of $\\op H$ were nondegenerate, the lecture’s theorem would make each $\\ket{E_n}$ an eigenvector of $\\op A$ and of $\\op B$. Both would then be diagonal in the energy basis, and diagonal matrices commute, contradicting $\\comm{\\op A}{\\op B} \\ne 0$. So some level must be degenerate. For a free particle, let $\\ket{p}$ have $p \\ne 0$ and energy $p^2/2m$. Because $\\op\\Pi$ commutes with $\\op H$, the state $\\op\\Pi\\ket{p}$ has the same energy; because $\\op p\\op\\Pi = -\\op\\Pi\\op p$, it has momentum $-p$. Since $-p \\ne p$, it is a different state, so the level holds at least two. Only $p = 0$ escapes, where the plane wave is its own mirror image. The argument does not apply to bound states in one dimension: there $\\op\\Pi$ may commute with $\\op H$ but $\\op p$ does not, and those levels are in fact nondegenerate.'
      }
    ],
    keyIdeas: [
      'Every expectation value obeys $\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}} + \\expval{\\partial\\op Q/\\partial t}$. With $Q = x$, $p$, and $H$ it gives $\\dv{\\expval{x}}{t} = \\expval{p}/m$, Ehrenfest’s theorem, and the conservation of energy.',
      'An observable that commutes with a time-independent Hamiltonian is conserved: its expectation value and the probability of each of its outcomes stay constant in every state.',
      'Conserved quantities come from symmetries: a Hamiltonian that does not change in time conserves energy, a uniform potential conserves momentum, and a mirror-symmetric one conserves parity.',
      'Commuting observables have a common orthonormal eigenbasis, so both can be sharp at once. A degenerate level can be labeled by any compatible observable, and different choices give different bases.',
      'In the Heisenberg picture the states stay fixed and the operators evolve, $\\op Q_H(t) = e^{i\\op Ht/\\hbar}\\op Q\\,e^{-i\\op Ht/\\hbar}$, with exactly the same predictions.'
    ],
    equations: [
      { label: 'Rate of change of an expectation value', tex: '\\dv{}{t}\\expval{Q} = \\frac{i}{\\hbar}\\expval{\\comm{\\op H}{\\op Q}} + \\Big\\langle\\pdv{\\op Q}{t}\\Big\\rangle' },
      { label: 'Ehrenfest’s theorem', tex: "\\dv{\\expval{x}}{t} = \\frac{\\expval{p}}{m}, \\qquad \\dv{\\expval{p}}{t} = -\\expval{V'(x)}" },
      { label: 'Conserved quantity', tex: '\\comm{\\op H}{\\op Q} = 0,\\ \\ \\pdv{\\op Q}{t} = 0 \\quad\\Longrightarrow\\quad \\dv{}{t}\\expval{Q} = 0' },
      { label: 'Compatible observables', tex: '\\comm{\\op A}{\\op B} = 0 \\iff \\text{a common eigenbasis}' },
      { label: 'Heisenberg picture', tex: '\\op Q_H(t) = e^{i\\op Ht/\\hbar}\\,\\op Q\\,e^{-i\\op Ht/\\hbar}, \\qquad \\dv{\\op Q_H}{t} = \\frac{i}{\\hbar}\\comm{\\op H}{\\op Q_H}' }
    ],
    terms: [
      { term: 'Conserved quantity', def: 'An observable whose expectation value, and every outcome probability, stays constant in every state. For a time-independent $\\op Q$ this means $\\comm{\\op H}{\\op Q} = 0$.' },
      { term: 'Parity', def: 'The operator $\\op\\Pi$ with $\\op\\Pi\\psi(x) = \\psi(-x)$. Its eigenvalues are $+1$ for even and $-1$ for odd functions, and it commutes with $\\op H$ when $V(-x) = V(x)$.' },
      { term: 'Compatible observables', def: 'Observables that commute. They share a complete set of eigenvectors, can have definite values together, and do not disturb each other when measured.' },
      { term: 'Complete set of commuting observables', def: 'A set of mutually commuting observables whose eigenvalues, taken together, pick out a single state.' },
      { term: 'Heisenberg picture', def: 'The description in which states are fixed and operators carry the time dependence, $\\op Q_H(t) = e^{i\\op Ht/\\hbar}\\op Q\\,e^{-i\\op Ht/\\hbar}$.' }
    ],
    further: [
      'In classical mechanics the link between symmetries and conservation laws is Noether’s theorem. Its quantum form is the statement of this lesson: a symmetry operator that commutes with $\\op H$ is conserved.',
      'Unit 4 uses a complete set of commuting observables, $\\op H$, $\\op L^2$, and $\\op L_z$, to label the states of hydrogen.'
    ]
  });
})();
