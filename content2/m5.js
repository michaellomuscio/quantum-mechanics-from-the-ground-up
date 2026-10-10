/* Part I · Unit M5 · Functions as vectors: inner products, Fourier series, the Fourier transform,
   the delta function and Gaussian integrals, and operators on functions. Lessons M5.1 to M5.5. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers for this unit's canvas scenes ----------
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);
  // a row of label/value chips, right-aligned at xr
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
  // x axis of a frame with labeled ticks: [[value, 'label'], ...]
  function axisX(g, F, ticks, a, o) {
    o = o || {};
    const c = g.c;
    g.line(F.X(F.xr[0]), F.Y(o.y || 0), F.X(F.xr[1]), F.Y(o.y || 0), { color: c.axis, width: 1.5, alpha: a });
    (ticks || []).forEach(([v, lab]) => g.text(lab, F.X(v), F.Y(o.y || 0) + (o.dy || 24), { font: 'mono', size: o.size || 17, color: c.fg3, align: 'center', alpha: a }));
  }

  // =====================================================================================
  // M5.1  Functions are vectors too
  // =====================================================================================
  const SAMPLE_F = x => 0.15 + 0.95 * Math.sin(PI * x) + 0.4 * Math.sin(TAU * x) - 0.18 * Math.sin(5 * PI * x);
  const ADD_F = x => 0.2 + 0.85 * Math.sin(PI * x) + 0.3 * Math.sin(TAU * x);
  const ADD_G = x => 0.5 * Math.sin(PI * x) - 0.45 * Math.sin(3 * PI * x);
  // running integral of sin(πx) sin(2πx) from 0 to x (interval length 1)
  const RUN12 = x => 0.5 * (Math.sin(PI * x) / PI - Math.sin(3 * PI * x) / (3 * PI));

  QM.lesson({
    id: 'm5l1',
    title: 'Functions are vectors too',
    hook: 'A function is a list of infinitely many numbers, and integrals play the role of dot products.',
    objectives: [
      'Treat a function as a vector with one component for each point $x$, and add and scale functions point by point.',
      'Compute the inner product $\\braket{f}{g} = \\int_a^b f^*(x)\\,g(x)\\,\\dd x$ of two functions, real or complex, and use it to find lengths and to normalize.',
      'Prove that the sines $\\sin(n\\pi x/L)$ are orthogonal on $[0, L]$, and normalize them into an orthonormal set.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M5.1', title: 'Functions are vectors too', sub: 'Sampling, the inner product of functions, and perpendicular sines' },
        say: ['This unit is about a surprising idea: a function is a kind of vector.', 'Quantum mechanics describes a particle by a function, its wave function, so everything you learned about vectors in unit M3 will carry over.', 'In this first lesson we learn to measure lengths and angles for functions.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A function as a long list of numbers', 'Adding and scaling functions, point by point', 'The inner product: an integral in place of a dot product', 'Length and normalization', 'Orthogonal functions: the sines $\\sin(n\\pi x/L)$'] },
        say: ['Here is the plan.', 'First, a function as a list of numbers.', 'Then adding and scaling functions, the way we add and scale arrows.', 'Next, the dot product turned into an integral, called the inner product.', 'With it, the length of a function, and normalization.', 'Finally, a family of sines that are all perpendicular to one another.'],
        hold: 1
      },
      {
        section: 'A function as a list',
        show: {
          type: 'canvas', title: 'A function is a list of numbers',
          draw(g, s) {
            const c = g.c, f = SAMPLE_F;
            const F = g.frame(110, 185, 760, 395, [0, 1], [-0.2, 1.6]);
            const a0 = g.alpha(s, 0);
            axisX(g, F, [[0, '0'], [1, '1']], a0);
            g.text('x', F.X(1) + 22, F.Y(0), { font: 'mono', size: 18, color: c.fg3, alpha: a0 });
            let N = 6;
            if (s.cue === 2) { const t = s.cueT; N = t < 0.8 ? 6 : t < 2.4 ? 12 : t < 3.8 ? 24 : t < 4.8 ? 48 : 96; }
            if (s.cue >= 3) N = 96;
            const stemA = s.cue >= 3 ? 1 - g.ease(since(s, 3) / 1.0) : g.alpha(s, 1);
            const curveA = s.cue === 0 ? 1 : s.cue >= 3 ? Math.max(0.35, g.alpha(s, 3, 1.0)) : 0.35;
            g.fn(F, f, { color: c.purple, width: 3, alpha: a0 * curveA, upto: g.U.easeInOut(s.T / 1.5) });
            g.tex('fl', 'f(x)', F.X(0.06), F.Y(1.15), { size: 28, color: c.purple, alpha: a0 * g.alpha(s, 0, 1.4) });
            if (stemA > 0) {
              for (let i = 1; i <= N; i++) {
                const x = (i - 0.5) / N, y = f(x);
                g.line(F.X(x), F.Y(0), F.X(x), F.Y(y), { color: c.gold, width: N > 40 ? 1.2 : N > 20 ? 2 : 2.5, alpha: 0.75 * stemA });
                g.dot(F.X(x), F.Y(y), { r: N > 40 ? 2.5 : N > 20 ? 4 : 6.5, color: c.gold, alpha: stemA });
              }
            }
            const R = 1065;
            if (s.cue === 1) {
              const a1 = g.alpha(s, 1), vals = [];
              for (let i = 1; i <= 6; i++) { const x = (i - 0.5) / 6; vals.push(f(x).toFixed(2)); g.tex('lab' + i, 'f_' + i, F.X(x), F.Y(f(x)) - 28, { size: 22, color: c.gold, alpha: a1 }); }
              g.tex('col6', '\\begin{pmatrix}' + vals.join('\\\\') + '\\end{pmatrix}', R, 370, { size: 30, alpha: a1 });
              g.md('cap6', 'six samples: a vector with six components', R, 575, { size: 22, color: c.fg2, width: 300, alpha: a1 });
            } else if (s.cue === 2) {
              g.tex('colN', '\\begin{pmatrix} f_1 \\\\ f_2 \\\\ \\vdots \\\\ f_N \\end{pmatrix}', R, 370, { size: 34 });
              g.md('capN', '$N = ' + N + '$ components', R, 560, { size: 24, color: c.fg2 });
            } else if (s.cue >= 3) {
              const a3 = g.alpha(s, 3);
              g.tex('lim', 'f_i \\;\\longrightarrow\\; f(x)', R, 330, { size: 36, alpha: a3 });
              g.md('capL', 'one component for every point $x$: the point $x$ is the index', R, 440, { size: 22, color: c.fg2, width: 300, alpha: a3 });
            }
          }
        },
        say: [
          'Start with a function f on the interval from zero to one, drawn in purple.',
          'Sample it at six evenly spaced points. That gives six numbers, f one through f six. Stack them in a column, and you have a vector with six components.',
          'Sample more finely and the list grows: twelve numbers, then twenty four, then ninety six.',
          'In the limit there is one component for every point x. The function itself is the vector, and x plays the role of the index that numbers its components.'
        ],
        hold: 0.8
      },
      {
        show: {
          type: 'canvas', title: 'Adding and scaling, point by point',
          draw(g, s) {
            const c = g.c, f = ADD_F, h = ADD_G;
            const F = g.frame(110, 175, 760, 420, [0, 1], [-0.7, 2.1]);
            const a0 = g.alpha(s, 0);
            axisX(g, F, [[0, '0'], [1, '1']], a0);
            const dim = s.cue === 2 ? 1 - 0.7 * g.alpha(s, 2) : s.cue >= 3 ? 0.3 + 0.7 * g.alpha(s, 3, 0.8) : 1;
            g.fn(F, f, { color: c.purple, width: 2.5, alpha: a0 });
            g.fn(F, h, { color: c.teal, width: 2.5, alpha: a0 * dim });
            g.tex('lf', 'f', F.X(0.9), F.Y(f(0.9)) - 26, { size: 28, color: c.purple, alpha: a0 });
            g.tex('lg', 'g', F.X(0.12), F.Y(h(0.12)) + 30, { size: 28, color: c.teal, alpha: a0 * dim });
            if (s.cue >= 1) {
              const u = g.U.easeInOut(since(s, 1) / 3.6), xm = Math.max(0.002, u), aS = g.alpha(s, 1) * dim;
              g.fn(F, x => f(x) + h(x), { color: c.gold, width: 3, to: xm, alpha: aS });
              if (u < 0.999) {
                const yf = f(xm), yh = h(xm);
                g.line(F.X(xm), F.Y(0), F.X(xm), F.Y(yf), { color: c.purple, width: 7, alpha: 0.85 * aS });
                g.line(F.X(xm), F.Y(yf), F.X(xm), F.Y(yf + yh), { color: c.teal, width: 7, alpha: 0.85 * aS });
                g.dot(F.X(xm), F.Y(yf + yh), { r: 7, color: c.gold, alpha: aS });
              }
              g.tex('lfg', 'f + g', F.X(0.5) + 70, F.Y(f(0.5) + h(0.5)) - 18, { size: 28, color: c.gold, alpha: aS * g.ease((u - 0.6) / 0.3) });
            }
            if (s.cue >= 2) {
              const t = since(s, 2), cc = 1 + 0.55 * Math.sin(1.1 * t), a2 = g.alpha(s, 2);
              g.fn(F, x => cc * f(x), { color: c.sky, width: 3, alpha: a2 });
              g.tex('lcf', 'c\\,f', F.X(0.06), F.Y(cc * f(0.06)) - 26, { size: 26, color: c.sky, alpha: a2 });
              g.text('c = ' + cc.toFixed(2), F.X(0.02), F.Y(2.0), { font: 'mono', size: 20, color: c.sky, alpha: a2 });
            }
            g.tex('sum', '(f + g)(x) = f(x) + g(x)', 1060, 300, { size: 28, alpha: g.alpha(s, 1) });
            g.tex('scl', '(c\\,f)(x) = c\\,f(x)', 1060, 390, { size: 28, color: c.sky, alpha: g.alpha(s, 2) });
            g.md('vs', 'the same rules as for the components of a vector', 1060, 500, { size: 22, color: c.fg2, width: 300, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Vectors can be added and scaled, and so can functions.',
          'To add f and g, add their values point by point. At every x, the height of the gold curve is the purple height plus the teal height.',
          'To scale a function by a number c, multiply every one of its values by c.',
          'These are the rules for adding and scaling lists of numbers, component by component. That is the precise sense in which functions are vectors.'
        ]
      },
      {
        section: 'The inner product',
        show: {
          type: 'eq', title: 'From a dot product to an integral', size: 'md',
          lines: [
            { tex: 'u \\cdot v = u_1 v_1 + u_2 v_2 + \\cdots + u_N v_N = \\sum_{i=1}^{N} u_i\\,v_i', note: 'the dot product of Lesson M3.1', at: 1 },
            { tex: '\\sum_{i=1}^{N} f(x_i)\\,g(x_i)\\,\\Delta x', note: 'samples of $f$ and $g$, weighted by the spacing $\\Delta x$', at: 2 },
            { tex: '\\longrightarrow\\ \\int_a^b f(x)\\,g(x)\\,\\dd x \\qquad (N \\to \\infty)', note: 'a Riemann sum becomes an integral', at: 3, box: true }
          ]
        },
        say: [
          'Now the most useful tool from linear algebra: the dot product.',
          'Recall from Lesson M3.1 that the dot product of two lists multiplies matching components and adds the results.',
          'For two sampled functions, multiply the samples point by point and add, then multiply by the spacing, delta x. Without it, doubling the samples would roughly double the sum.',
          'With the spacing included, the sum is a Riemann sum. As the samples crowd together, it becomes an integral: the integral of f times g.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The sum closes in on the integral',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            const T = g.frame(120, 170, 640, 170, [0, 1], [-0.08, 1.12]);
            g.line(T.X(0), T.Y(0), T.X(1), T.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
            g.fn(T, x => x, { color: c.purple, width: 2.5, alpha: a0 });
            g.fn(T, x => 1 - x, { color: c.teal, width: 2.5, alpha: a0 });
            g.tex('tf', 'f(x) = x', T.X(1) + 14, T.Y(1), { size: 24, color: c.purple, anchor: 'w', alpha: a0 });
            g.tex('tg', 'g(x) = 1 - x', T.X(1) + 14, T.Y(0.08), { size: 24, color: c.teal, anchor: 'w', alpha: a0 });
            let N = 4;
            if (s.cue >= 2) { const t = since(s, 2); N = t < 2.6 ? 4 : t < 3.6 ? 8 : t < 4.6 ? 16 : t < 5.6 ? 32 : 64; }
            const B = g.frame(120, 410, 640, 210, [0, 1], [0, 0.32]);
            axisX(g, B, [[0, '0'], [1, '1']], a1);
            let sum = 0;
            for (let i = 0; i < N; i++) {
              const x = (i + 0.5) / N, p = x * (1 - x);
              sum += p / N;
              const x0 = B.X(i / N), x1 = B.X((i + 1) / N), gap = N > 40 ? 0 : 1;
              g.rect(x0 + gap, B.Y(p), x1 - x0 - 2 * gap, B.Y(0) - B.Y(p), { fill: c.gold, alpha: 0.72 * a1 });
            }
            g.fn(B, x => x * (1 - x), { color: c.fg2, width: 1.5, alpha: a1 });
            g.tex('bl', 'f(x_i)\\,g(x_i)\\,\\Delta x', B.X(1) + 14, B.Y(0.16), { size: 24, color: c.gold, anchor: 'w', alpha: a1 });
            const X0 = 940;
            g.text('SAMPLES N', X0, 205, { font: 'mono', size: 14, color: c.fg3, alpha: a1 });
            g.text(String(N), X0, 238, { font: 'mono', size: 30, color: c.fg, alpha: a1 });
            g.text('SUM OF THE BARS', X0, 305, { font: 'mono', size: 14, color: c.fg3, alpha: a1 });
            g.text(sum.toFixed(4), X0, 338, { font: 'mono', size: 30, color: c.gold, alpha: a1 });
            const a2 = g.alpha(s, 2);
            g.tex('il', '\\int_0^1 x\\,(1 - x)\\,\\dd x = \\tfrac16', X0, 440, { size: 28, anchor: 'w', alpha: a2 });
            g.text('= 0.1667', X0, 500, { font: 'mono', size: 30, color: c.fg, alpha: a2 });
          }
        },
        say: [
          'Here is that limit at work. The purple line is f of x equals x, and the teal line is g of x equals one minus x.',
          'Each gold bar has the height of f times g at one sample point, and the width delta x. The total area of the bars is the sum.',
          'With four samples the sum is about zero point one seven two. As the samples multiply, it settles on the exact integral, one sixth.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'Complex functions need a conjugate',
          lines: [
            { tex: '\\braket{u}{v} = \\sum_i u_i^*\\,v_i', note: 'complex vectors, Lesson M3.3', at: 1 },
            { tex: '\\braket{f}{g} = \\int_a^b f^*(x)\\,g(x)\\,\\dd x', note: 'the inner product of two functions on $[a, b]$', at: 2, box: true },
            { tex: '\\braket{g}{f} = \\braket{f}{g}^*', note: 'swapping the order conjugates the result', at: 3 }
          ]
        },
        say: [
          'Wave functions take complex values, so we need one more ingredient.',
          'Recall from Lesson M3.3 that for complex vectors, the inner product conjugates the components of the first vector. Without that star, a nonzero vector could have zero length.',
          'So for two functions on an interval from a to b, the inner product is the integral of f star times g, written with angle brackets as f, bar, g.',
          'As with vectors, swapping the two functions conjugates the result. For real functions the star changes nothing.'
        ],
        hold: 1.2
      },
      {
        section: 'Length and normalization',
        show: {
          type: 'eq', title: 'The length of a function', size: 'md',
          lines: [
            { tex: '\\norm{f}^2 = \\braket{f}{f} = \\int_a^b f^*f\\,\\dd x = \\int_a^b \\abs{f(x)}^2\\,\\dd x', note: 'because $z^*z = \\abs{z}^2$ (Lesson M1.2)', at: 0 },
            { tex: '\\norm{f}^2 \\ge 0, \\quad \\text{and } \\norm{f} = 0 \\text{ only if } f = 0', at: 1 },
            { tex: '\\braket{f}{f} = 1', note: 'a normalized function', at: 2, box: true },
            { tex: 'f \\;\\longrightarrow\\; \\frac{f}{\\norm{f}}', note: 'divide by the length to normalize', at: 3 }
          ]
        },
        say: [
          'The inner product of a function with itself is its squared length. Since z star times z is the squared modulus of z, this is the integral of the squared modulus of f.',
          'The integrand is never negative, so neither is the squared length. For the smooth functions in this course, it is zero only when f is zero everywhere.',
          'A function whose length is one is called normalized.',
          'Any other nonzero function can be normalized by dividing it by its length.'
        ],
        ask: { q: 'On $[0, 2\\pi]$, what is $\\braket{f}{f}$ for $f(x) = e^{ix}$?', choices: ['$0$', '$1$', '$2\\pi$', '$4\\pi$'], answer: 2, explain: '$f^*f = e^{-ix}e^{ix} = 1$ at every point, so $\\braket{f}{f} = \\int_0^{2\\pi} 1\\,\\dd x = 2\\pi$. Forgetting the star gives $\\int_0^{2\\pi} e^{2ix}\\,\\dd x = 0$, a nonzero function with zero length. That is exactly what the star prevents.' }
      },
      {
        show: {
          type: 'eq', title: 'Normalizing a function by hand', size: 'sm',
          lines: [
            { tex: 'f(x) = A\\,(1 + x), \\qquad 0 \\le x \\le 1, \\quad A > 0', at: 0 },
            { tex: '\\braket{f}{f} = A^2\\int_0^1 (1 + x)^2\\,\\dd x = A^2\\int_0^1 \\big(1 + 2x + x^2\\big)\\,\\dd x', note: 'pull out $A^2$; expand the square', at: 1 },
            { tex: '= A^2\\Big[\\,x + x^2 + \\frac{x^3}{3}\\,\\Big]_0^1 = A^2\\Big(1 + 1 + \\frac13\\Big) = \\frac73\\,A^2', note: 'integrate term by term', at: 2 },
            { tex: '\\frac73\\,A^2 = 1 \\quad\\Longrightarrow\\quad A = \\sqrt{\\frac37} \\approx 0.655', at: 3, box: true }
          ]
        },
        say: [
          'Let us normalize one function by hand: A times one plus x, on the interval from zero to one, with A a positive number.',
          'Its squared length is the integral of A squared times one plus x, squared. Pull A squared outside, and expand the square: one plus two x plus x squared.',
          'Integrate term by term: x plus x squared plus x cubed over three. Between zero and one, that gives seven thirds.',
          'Setting seven thirds times A squared equal to one gives A equals the square root of three sevenths, about zero point six five five.'
        ],
        hold: 0.8
      },
      {
        section: 'Orthogonal functions',
        show: {
          type: 'canvas', title: 'Perpendicular functions',
          draw(g, s) {
            const c = g.c;
            g.tex('def', 'u \\cdot v = 0 \\qquad\\longleftrightarrow\\qquad \\braket{f}{g} = 0', 640, 148, { size: 30, alpha: g.alpha(s, 0) });
            const A = g.frame(140, 215, 960, 150, [0, 1], [-1.15, 1.15]);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            axisX(g, A, [[0, '0'], [1, 'L']], a1, { dy: 22, size: 16 });
            g.fn(A, x => Math.sin(PI * x), { color: c.purple, width: 2.5, alpha: a1 });
            g.fn(A, x => Math.sin(TAU * x), { color: c.teal, width: 2.5, alpha: a1 });
            g.tex('l1', '\\sin\\frac{\\pi x}{L}', A.X(1) + 18, A.Y(0.62), { size: 26, color: c.purple, anchor: 'w', alpha: a1 });
            g.tex('l2', '\\sin\\frac{2\\pi x}{L}', A.X(1) + 18, A.Y(-0.62), { size: 26, color: c.teal, anchor: 'w', alpha: a1 });
            const B = g.frame(140, 445, 960, 170, [0, 1], [-0.85, 0.85]);
            if (a2 > 0) {
              const n = 320, xs = [], pos = [], neg = [];
              for (let i = 0; i <= n; i++) { const x = i / n, p = Math.sin(PI * x) * Math.sin(TAU * x); xs.push(x); pos.push(Math.max(0, p)); neg.push(Math.min(0, p)); }
              g.area(B, xs, pos, { color: c.purple, alpha: 0.42 * a2 });
              g.area(B, xs, neg, { color: c.coral, alpha: 0.42 * a2 });
              g.line(B.X(0), B.Y(0), B.X(1), B.Y(0), { color: c.axis, width: 1.5, alpha: a2 });
              g.fn(B, x => Math.sin(PI * x) * Math.sin(TAU * x), { color: c.fg2, width: 1.5, alpha: a2 });
              g.text('positive', B.X(0.27), B.Y(0.22), { size: 20, color: c.purple, align: 'center', alpha: a2 });
              g.text('negative', B.X(0.73), B.Y(-0.22), { size: 20, color: c.coral, align: 'center', alpha: a2 });
              g.text('their product', B.X(1) + 18, B.Y(0.5), { size: 20, color: c.fg2, alpha: a2 });
            }
            if (s.cue >= 3) {
              const u = g.U.easeInOut(since(s, 3) / 3.6), xm = Math.max(0.002, u), a3 = g.alpha(s, 3);
              g.fn(B, RUN12, { color: c.gold, width: 3.5, to: xm, alpha: a3 });
              g.dot(B.X(xm), B.Y(RUN12(xm)), { r: 7, color: c.gold, alpha: a3 });
              g.text('running total', B.X(1) + 18, B.Y(-0.2), { size: 20, color: c.gold, alpha: a3 });
              g.text((Math.abs(RUN12(xm)) < 5e-4 ? '0.000' : RUN12(xm).toFixed(3)), B.X(1) + 18, B.Y(-0.5), { font: 'mono', size: 22, color: c.gold, alpha: a3 });
            }
          }
        },
        say: [
          'Two arrows are perpendicular, or orthogonal, when their dot product is zero. Two functions are orthogonal when their inner product is zero.',
          'Here are two sines on an interval of length L: sine of pi x over L in purple, and sine of two pi x over L in teal, from Lesson M4.4.',
          'Their product is shaded below. It is positive on the left half and negative on the right half, by exactly the same amount.',
          'So the integral of the product is zero. The gold trace keeps a running total: it climbs, then falls back to zero at the far end.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'One identity: products of sines',
          lines: [
            { tex: '\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B', at: 1 },
            { tex: '\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B', at: 2 },
            { tex: '\\cos(A - B) - \\cos(A + B) = 2\\sin A\\sin B', note: 'subtract: the cosine products cancel', at: 3 },
            { tex: '\\sin A\\,\\sin B = \\tfrac12\\big[\\cos(A - B) - \\cos(A + B)\\big]', at: 4, box: true }
          ]
        },
        say: [
          'To prove this for every pair of different sines, we need one trigonometric identity.',
          'Start from the addition formula. Cosine of A minus B is cosine A cosine B, plus sine A sine B.',
          'Similarly, cosine of A plus B is cosine A cosine B, minus sine A sine B.',
          'Subtract the second line from the first. The cosine products cancel, and the sine products add, leaving two sine A sine B.',
          'Divide by two. A product of two sines is half the difference of two cosines.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Different sines are orthogonal', size: 'sm',
          lines: [
            { tex: '\\int_0^L \\sin\\frac{m\\pi x}{L}\\,\\sin\\frac{n\\pi x}{L}\\,\\dd x, \\qquad m \\ne n', at: 0 },
            { tex: '= \\frac12\\int_0^L \\Big[\\cos\\frac{(m - n)\\pi x}{L} - \\cos\\frac{(m + n)\\pi x}{L}\\Big]\\,\\dd x', note: 'the identity, with $A = m\\pi x/L$ and $B = n\\pi x/L$', at: 1 },
            { tex: '\\int_0^L \\cos\\frac{j\\pi x}{L}\\,\\dd x = \\frac{L}{j\\pi}\\,\\sin\\frac{j\\pi x}{L}\\,\\Big|_0^L = \\frac{L}{j\\pi}\\,\\sin(j\\pi) = 0', note: 'for any nonzero integer $j$', at: 2 },
            { tex: '\\int_0^L \\sin\\frac{m\\pi x}{L}\\,\\sin\\frac{n\\pi x}{L}\\,\\dd x = 0 \\qquad (m \\ne n)', at: 3, box: true }
          ]
        },
        say: [
          'Take two sines with different whole numbers m and n, and integrate their product from zero to L.',
          'The identity turns the product into half the difference of two cosines, one with m minus n, and one with m plus n.',
          'Each has the form cosine of j pi x over L, with j a nonzero integer. Its antiderivative is a sine that vanishes at both ends, because the sine of j pi is zero.',
          'So whenever m and n differ, the integral of the product is zero.',
          'In words: on this interval, any two different sines of the family are perpendicular.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'An orthonormal set', size: 'sm',
          lines: [
            { tex: '\\int_0^L \\sin^2\\frac{n\\pi x}{L}\\,\\dd x = \\frac12\\int_0^L \\Big[1 - \\cos\\frac{2n\\pi x}{L}\\Big]\\,\\dd x = \\frac{L}{2}', note: 'with $m = n$, the first cosine is $\\cos 0 = 1$', at: 0 },
            { tex: '\\phi_n(x) = \\sqrt{\\frac{2}{L}}\\,\\sin\\frac{n\\pi x}{L}, \\qquad n = 1, 2, 3, \\dots', note: 'normalized sines', at: 1, box: true },
            { tex: '\\braket{\\phi_m}{\\phi_n} = \\delta_{mn} = \\begin{cases} 1, & m = n \\\\ 0, & m \\ne n \\end{cases}', note: 'the Kronecker delta', at: 2 }
          ]
        },
        say: [
          'When m equals n, the first cosine is cosine of zero, which is one. It integrates to L, the second cosine still gives zero, and the integral is L over two.',
          'So each sine has squared length L over two. Multiplying by the square root of two over L makes its length one. Call these normalized sines phi n.',
          'Together they form an orthonormal set: the inner product of phi m with phi n is one when m equals n, and zero otherwise. The Kronecker delta, delta m n, says exactly that.',
          'In words: the phi n behave like the perpendicular unit arrows of a coordinate system. The next lesson uses them as one.'
        ],
        hold: 1.2,
        ask: { q: 'On the half interval $[0, L/2]$, are $\\sin(\\pi x/L)$ and $\\sin(2\\pi x/L)$ still orthogonal?', choices: ['Yes: different sines are always orthogonal', 'No: on that half both are positive, so the integral of their product is positive', 'Only when $L = 1$'], answer: 1, explain: 'Orthogonality depends on the interval. On $[0, L/2]$ both sines are positive, so their product is positive and its integral is $2L/(3\\pi)$, not zero. The proof used $\\sin(j\\pi) = 0$ at the endpoint $x = L$, and that step fails at $x = L/2$.' }
      },
      {
        show: {
          type: 'cards', title: 'Why a physics course needs this', cols: 3,
          cards: [
            { k: 'STATES', head: 'Wave functions are vectors', body: 'Adding wave functions, called superposition, is adding vectors.', at: 1 },
            { k: 'PROBABILITY', head: 'Normalization', body: 'For a wave function, $\\braket{\\psi}{\\psi} = 1$ says the total probability is one.', at: 2 },
            { k: 'A PARTICLE IN A BOX', head: 'The sines return', body: 'The states of definite energy in a box are the normalized sines $\\phi_n$.', at: 3 }
          ]
        },
        say: [
          'Why does a physics course need all this?',
          'A wave function is a vector in exactly this sense, and adding wave functions, called superposition, is adding vectors.',
          'Normalization will mean that the total probability of finding the particle somewhere is one.',
          'And the sines phi n will reappear as the states of a particle in a box.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A function is a vector with one component for each $x$. Functions add and scale point by point.',
            'The inner product $\\braket{f}{g} = \\int_a^b f^*g\\,\\dd x$ is the dot product with the sum turned into an integral.',
            'The squared length is $\\braket{f}{f} = \\int \\abs{f}^2\\,\\dd x$. Dividing by the length normalizes.',
            'The sines $\\phi_n = \\sqrt{2/L}\\,\\sin(n\\pi x/L)$ are orthonormal on $[0, L]$: $\\braket{\\phi_m}{\\phi_n} = \\delta_{mn}$.'
          ]
        },
        say: [
          'To recap.',
          'A function is a vector with one component for each point, and functions add and scale point by point.',
          'The inner product of two functions is the integral of f star times g, the dot product with the sum turned into an integral.',
          'The inner product of a function with itself is its squared length, and dividing by the length normalizes it.',
          'And the sines phi n are orthonormal on the interval from zero to L. Next, we use them to build other functions.'
        ]
      }
    ],
    explore: [
      {
        sim: 'm5Sampling', title: 'Inner products by sampling',
        config: { pair: 'line', n: 4 },
        intro: 'Two functions $f$ and $g$ are sampled at $N$ evenly spaced points, the midpoints of $N$ equal pieces of the interval. The bottom panel draws each product $f^*(x_i)\\,g(x_i)$ as a bar of width $\\Delta x$, and the readout adds the bars up. As $N$ grows, the sum approaches the inner product $\\braket{f}{g}$.',
        tasks: [
          'With **x and 1 − x**, set $N = 4$ and read the sum. Predict whether it rises or falls when you double $N$, then check. What is the smallest $N$ for which the sum is within $0.001$ of $1/6$?',
          'Choose **sin πx and sin 2πx**. Before you move the slider, predict the sum for $N = 2$, $N = 3$, and $N = 10$. Why can a sum of nonzero bars come out to exactly zero?',
          'Choose **sin πx with itself**. The exact answer is $1/2$, the squared length. Read $\\norm{f}$ from the samples for several values of $N$ and compare it with $1/\\sqrt2 = 0.7071$.',
          'Choose the half interval **[0, 1/2]**. The same two sines are no longer orthogonal. Predict the sign of the inner product from the picture, then compare the readout with $2/(3\\pi) = 0.2122$.',
          'Choose **e^(2πix) with itself** and turn off the conjugate. The sum drops to zero although $f$ is never zero. Turn the conjugate back on and explain the difference using $e^{-2\\pi ix}e^{2\\pi ix} = 1$.'
        ]
      }
    ],
    examples: [
      {
        title: 'The angle between two functions',
        prompt: 'On $[0, 1]$, find the angle between $f(x) = 1$ and $g(x) = x$, using $\\cos\\theta = \\braket{f}{g}/(\\norm{f}\\,\\norm{g})$ as for arrows in Lesson M3.1. Then split $g$ into a piece along $f$ and a piece orthogonal to $f$.',
        steps: [
          '**Inner product.** Both functions are real, so the star changes nothing: $\\braket{f}{g} = \\int_0^1 1\\cdot x\\,\\dd x = \\big[\\tfrac{x^2}{2}\\big]_0^1 = \\tfrac12$.',
          '**Length of $f$.** $\\norm{f}^2 = \\int_0^1 1^2\\,\\dd x = 1$, so $\\norm{f} = 1$.',
          '**Length of $g$.** $\\norm{g}^2 = \\int_0^1 x^2\\,\\dd x = \\big[\\tfrac{x^3}{3}\\big]_0^1 = \\tfrac13$, so $\\norm{g} = \\tfrac{1}{\\sqrt3}$.',
          '**The angle.** $\\cos\\theta = \\dfrac{1/2}{1\\cdot 1/\\sqrt3} = \\dfrac{\\sqrt3}{2}$, so $\\theta = 30^\\circ$. The two functions are far from perpendicular, which makes sense: both are positive on the whole interval.',
          '**Projection.** As with arrows (Lesson M3.2), the piece of $g$ along $f$ is $\\dfrac{\\braket{f}{g}}{\\braket{f}{f}}\\,f = \\tfrac12$. Subtract it: $h(x) = x - \\tfrac12$.',
          '**Check.** $\\braket{f}{h} = \\int_0^1 \\big(x - \\tfrac12\\big)\\,\\dd x = \\tfrac12 - \\tfrac12 = 0$, so $h$ is orthogonal to $f$, and $g = \\tfrac12 f + h$.'
        ],
        takeaway: 'Lengths, angles, and projections carry over from arrows to functions unchanged once the dot product becomes an integral.'
      },
      {
        title: 'Normalizing a complex function',
        prompt: 'Find the positive constant $A$ that normalizes $f(x) = A\\,(1 + ix)$ on $[0, 1]$.',
        steps: [
          '**Conjugate first.** With $A$ real, $f^*(x) = A\\,(1 - ix)$: the star flips the sign of every $i$.',
          '**Multiply.** $f^*f = A^2(1 - ix)(1 + ix) = A^2\\big(1 + ix - ix - i^2x^2\\big) = A^2(1 + x^2)$, using $i^2 = -1$. The result is real and positive, as a squared modulus must be.',
          '**Integrate.** $\\braket{f}{f} = A^2\\int_0^1 (1 + x^2)\\,\\dd x = A^2\\big[x + \\tfrac{x^3}{3}\\big]_0^1 = \\tfrac43\\,A^2$.',
          '**Solve.** $\\tfrac43\\,A^2 = 1$ gives $A = \\tfrac{\\sqrt3}{2} \\approx 0.866$.',
          '**The trap.** Without the star you would integrate $f\\,f = A^2(1 + ix)^2 = A^2(1 - x^2 + 2ix)$ and get $A^2\\big(\\tfrac23 + i\\big)$, a complex number. A length cannot be complex, so the star is not optional.'
        ],
        takeaway: 'Conjugate before you multiply. The squared modulus $\\abs{f}^2 = f^*f$ is always real and never negative, which is what makes it usable as a length, and later as a probability.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Inner product', prompt: 'On $[0, 3]$, compute $\\braket{f}{g}$ for $f(x) = 2$ and $g(x) = x^2$.', answer: 18, hints: ['Both functions are real, so $\\braket{f}{g} = \\int_0^3 2x^2\\,\\dd x$.'], solution: '$\\braket{f}{g} = \\int_0^3 2x^2\\,\\dd x = 2\\big[\\tfrac{x^3}{3}\\big]_0^3 = 2\\cdot 9 = 18$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Squared length', prompt: 'On $[-1, 2]$, find the squared length $\\norm{f}^2$ of $f(x) = x$.', answer: 3, hints: ['$\\norm{f}^2 = \\int_{-1}^{2} x^2\\,\\dd x$.'], solution: '$\\norm{f}^2 = \\int_{-1}^{2} x^2\\,\\dd x = \\big[\\tfrac{x^3}{3}\\big]_{-1}^{2} = \\tfrac83 - \\big(-\\tfrac13\\big) = 3$. The part of the interval where $x$ is negative still adds to the length, because $x^2 \\ge 0$ there too.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Orthogonal or not', prompt: 'Which pair of functions is orthogonal on $[-1, 1]$?', choices: ['$1$ and $x$', '$x$ and $x^3$', '$1$ and $x^2$', '$x$ and $x + 1$'], answer: 0, why: ['Right. $\\int_{-1}^{1} x\\,\\dd x = 0$: the integrand is odd, so the left and right halves cancel.', '$\\int_{-1}^{1} x\\cdot x^3\\,\\dd x = \\int_{-1}^1 x^4\\,\\dd x = \\tfrac25$. The product is positive everywhere except at $0$.', '$\\int_{-1}^{1} x^2\\,\\dd x = \\tfrac23$.', '$\\int_{-1}^{1} (x^2 + x)\\,\\dd x = \\tfrac23$: the $x$ part cancels, but the $x^2$ part does not.'], hints: ['A function that is odd, $h(-x) = -h(x)$, integrates to zero over an interval symmetric about $0$.'], solution: 'Compute the integral of each product over $[-1, 1]$. Only $1\\cdot x = x$ is odd, so only that pair gives $0$. The others give $\\tfrac25$, $\\tfrac23$, and $\\tfrac23$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Rules of the inner product', prompt: 'For functions on an interval and a complex number $c$, which statements are true? Select all that apply.', choices: ['$\\braket{g}{f} = \\braket{f}{g}^*$', '$\\braket{f}{f}$ is real and never negative', '$\\braket{f}{c\\,g} = c\\,\\braket{f}{g}$', '$\\braket{c\\,f}{g} = c\\,\\braket{f}{g}$', '$\\norm{2f} = 2\\,\\norm{f}$'], answer: [0, 1, 2, 4], hints: ['Write each bracket as an integral and see where the star lands.', 'In $\\braket{c\\,f}{g}$, the number $c$ sits inside the starred function.'], solution: 'Swapping the functions conjugates the integrand, so $\\braket{g}{f} = \\braket{f}{g}^*$. The integrand of $\\braket{f}{f}$ is $\\abs{f}^2 \\ge 0$. A number in the second slot comes straight out: $\\int f^*(cg)\\,\\dd x = c\\int f^*g\\,\\dd x$. A number in the first slot is conjugated on the way out: $\\int (cf)^*g\\,\\dd x = c^*\\braket{f}{g}$, so the fourth statement is false unless $c$ is real. Finally $\\norm{2f}^2 = 4\\norm{f}^2$, so $\\norm{2f} = 2\\norm{f}$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Normalization', prompt: 'Find the positive constant $A$ that normalizes $f(x) = A\\,(2 - x)$ on $[0, 2]$.', answer: 0.612372, hints: ['You need $A^2\\int_0^2 (2 - x)^2\\,\\dd x = 1$.', 'Expand $(2 - x)^2 = 4 - 4x + x^2$, or substitute $u = 2 - x$.'], solution: '$\\int_0^2 (4 - 4x + x^2)\\,\\dd x = 8 - 8 + \\tfrac83 = \\tfrac83$, so $\\tfrac83A^2 = 1$ and $A = \\sqrt{3/8} \\approx 0.612$. Check with $u = 2 - x$: $\\int_0^2 u^2\\,\\dd u = \\tfrac83$ as well.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'A complex inner product', prompt: 'On $[0, \\pi/2]$, compute $\\braket{f}{g}$ for $f(x) = e^{ix}$ and $g(x) = 1$. Write the answer as $a + bi$.', answer: '1-i', hints: ['The star turns $e^{ix}$ into $e^{-ix}$, so you need $\\int_0^{\\pi/2} e^{-ix}\\,\\dd x$.', 'The antiderivative of $e^{-ix}$ is $\\dfrac{e^{-ix}}{-i} = i\\,e^{-ix}$, and $e^{-i\\pi/2} = -i$.'], solution: '$\\braket{f}{g} = \\int_0^{\\pi/2} e^{-ix}\\,\\dd x = \\big[\\,i\\,e^{-ix}\\,\\big]_0^{\\pi/2} = i\\,\\big(e^{-i\\pi/2} - 1\\big) = i\\,(-i - 1) = 1 - i$. Check with Euler’s formula: $\\int_0^{\\pi/2}(\\cos x - i\\sin x)\\,\\dd x = 1 - i$. The other order gives the conjugate, $\\braket{g}{f} = 1 + i$.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'Making functions orthogonal', prompt: 'On $[0, L]$, find the constant $c$ for which $g(x) = x - c$ is orthogonal to $f(x) = x$. Enter $c$ in terms of `L`.', answer: '2*L/3', vars: { L: [0.5, 4] }, placeholder: '...', hints: ['Set $\\int_0^L x\\,(x - c)\\,\\dd x = 0$ and solve for $c$.'], solution: '$\\int_0^L (x^2 - cx)\\,\\dd x = \\tfrac{L^3}{3} - c\\,\\tfrac{L^2}{2} = 0$, so $c = \\tfrac{2L}{3}$. The constant is not the average of $x$, which is $L/2$: weighting by $f(x) = x$ favors the right end of the interval, where $x$ is large.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'The closest constant', prompt: 'On $[0, 1]$, which constant function $c$ is closest to $s(x) = \\sin\\pi x$, in the sense of the smallest squared distance $\\norm{s - c}^2$? Find that smallest squared distance.', answer: 0.0947153, tol: 0.01, hints: ['Expand $\\norm{s - c}^2 = \\norm{s}^2 - 2c\\,\\braket{1}{s} + c^2\\norm{1}^2$, then minimize over $c$.', 'You need $\\braket{1}{s} = \\int_0^1 \\sin\\pi x\\,\\dd x = 2/\\pi$ and $\\norm{s}^2 = 1/2$.'], solution: 'With $\\norm{s}^2 = \\tfrac12$, $\\braket{1}{s} = \\tfrac2\\pi$, and $\\norm{1}^2 = 1$, the squared distance is $\\tfrac12 - \\tfrac{4c}{\\pi} + c^2$. Its derivative with respect to $c$, $-\\tfrac4\\pi + 2c$, vanishes at $c = \\tfrac2\\pi \\approx 0.637$, the average value of $s$. The smallest squared distance is $\\tfrac12 - \\tfrac{8}{\\pi^2} + \\tfrac{4}{\\pi^2} = \\tfrac12 - \\tfrac{4}{\\pi^2} \\approx 0.0947$. This is projection again: $c$ is the component of $s$ along the unit-length function $1$, and the leftover $s - c$ is orthogonal to every constant.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Orthogonal cosines', prompt: 'Show that the cosines $\\cos(n\\pi x/L)$, $n = 0, 1, 2, \\dots$, are orthogonal on $[0, L]$, and find the constant that normalizes each one. Treat $n = 0$ separately.', hints: ['Add the two addition formulas instead of subtracting them: $\\cos A\\cos B = \\tfrac12\\big[\\cos(A - B) + \\cos(A + B)\\big]$.', 'For $m \\ne n$, both cosines that remain have a nonzero integer $j$ and integrate to zero over $[0, L]$. For $m = n \\ge 1$, the first becomes $\\cos 0 = 1$.'], solution: 'Adding $\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B$ and $\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B$ gives $\\cos A\\cos B = \\tfrac12\\big[\\cos(A - B) + \\cos(A + B)\\big]$. For $m \\ne n$, $\\int_0^L \\cos\\tfrac{m\\pi x}{L}\\cos\\tfrac{n\\pi x}{L}\\,\\dd x = \\tfrac12\\int_0^L\\big[\\cos\\tfrac{(m - n)\\pi x}{L} + \\cos\\tfrac{(m + n)\\pi x}{L}\\big]\\dd x = 0$, because each cosine with a nonzero integer $j$ integrates to $\\tfrac{L}{j\\pi}\\sin(j\\pi) = 0$. This includes pairs where one of the two is $n = 0$. For $m = n \\ge 1$ the integral is $\\tfrac12\\int_0^L\\big[1 + \\cos\\tfrac{2n\\pi x}{L}\\big]\\dd x = \\tfrac{L}{2}$, so the normalized cosines are $\\sqrt{2/L}\\,\\cos(n\\pi x/L)$. For $n = 0$ the function is the constant $1$, with $\\int_0^L 1\\,\\dd x = L$, so its normalized version is $1/\\sqrt L$, a different constant from the others.' }
    ],
    keyIdeas: [
      'Sampling a function at $N$ points gives a vector with $N$ components. In the limit, a function is a vector with one component for each $x$, and functions add and scale point by point.',
      'The inner product $\\braket{f}{g} = \\int_a^b f^*(x)\\,g(x)\\,\\dd x$ is the dot product with the sum turned into an integral. The star makes $\\braket{f}{f}$ real and never negative.',
      'The length of a function is $\\norm{f} = \\sqrt{\\braket{f}{f}}$, and dividing a nonzero function by its length normalizes it.',
      'Two functions are orthogonal when $\\braket{f}{g} = 0$. Orthogonality depends on the interval as well as the functions.',
      'The normalized sines $\\phi_n = \\sqrt{2/L}\\,\\sin(n\\pi x/L)$ are orthonormal on $[0, L]$: $\\braket{\\phi_m}{\\phi_n} = \\delta_{mn}$.'
    ],
    equations: [
      { label: 'Inner product of functions', tex: '\\braket{f}{g} = \\int_a^b f^*(x)\\,g(x)\\,\\dd x' },
      { label: 'Squared length', tex: '\\norm{f}^2 = \\braket{f}{f} = \\int_a^b \\abs{f(x)}^2\\,\\dd x' },
      { label: 'Product of sines', tex: '\\sin A\\,\\sin B = \\tfrac12\\big[\\cos(A - B) - \\cos(A + B)\\big]' },
      { label: 'Orthonormal sines on $[0, L]$', tex: '\\phi_n(x) = \\sqrt{\\tfrac{2}{L}}\\,\\sin\\frac{n\\pi x}{L}, \\qquad \\braket{\\phi_m}{\\phi_n} = \\delta_{mn}' }
    ],
    terms: [
      { term: 'Inner product of functions', def: 'The number $\\braket{f}{g} = \\int_a^b f^*(x)\\,g(x)\\,\\dd x$, the analog of the dot product. Swapping $f$ and $g$ conjugates it.' },
      { term: 'Norm', def: 'The length of a function, $\\norm{f} = \\sqrt{\\braket{f}{f}} = \\big(\\int\\abs{f}^2\\,\\dd x\\big)^{1/2}$.' },
      { term: 'Normalized function', def: 'A function with $\\norm{f} = 1$. Any nonzero function becomes normalized when divided by its norm.' },
      { term: 'Orthogonal functions', def: 'Two functions whose inner product on a given interval is zero.' },
      { term: 'Orthonormal set', def: 'A set of functions that are each normalized and mutually orthogonal: $\\braket{\\phi_m}{\\phi_n} = \\delta_{mn}$.' },
      { term: 'Kronecker delta', def: 'The symbol $\\delta_{mn}$, equal to $1$ when $m = n$ and $0$ otherwise.' }
    ],
    further: [
      'Lesson M5.2 uses the orthonormal sines as a basis and builds other functions from them: Fourier series.',
      'Lesson 3.1 returns to these ideas for wave functions and proves the Schwarz inequality, $\\abs{\\braket{f}{g}} \\le \\norm{f}\\,\\norm{g}$, which guarantees that the angle in the first worked example always exists.'
    ]
  });

  // =====================================================================================
  // M5.2  Fourier series (worked on [0, 1], where φn = √2 sin nπx)
  // =====================================================================================
  const S2 = Math.SQRT2;
  const PLAT_C = [];
  for (let n = 1; n <= 160; n++) PLAT_C.push(S2 / (n * PI) * (Math.cos(n * PI / 4) - Math.cos(3 * n * PI / 4)));
  // partial sum through n = N of the plateau's series (even terms are zero)
  const platSum = (x, N) => { let v = 0; for (let n = 1; n <= N; n += 2) v += PLAT_C[n - 1] * S2 * Math.sin(n * PI * x); return v; };
  const BUMP_C = n => (n % 2 ? S2 * -4 / (PI * n * (n * n - 4)) : 0);
  const PLAT_F = x => (x > 0.25 && x < 0.75 ? 1 : 0);
  // the plateau's outline, clipped to the frame's x range
  function platPath(g, F, o) {
    const a = F.xr[0], b = F.xr[1], pts = [[a, PLAT_F(a)]];
    [0.25, 0.75].forEach(e => { if (e > a && e < b) { pts.push([e, PLAT_F(e - 1e-9)]); pts.push([e, PLAT_F(e + 1e-9)]); } });
    pts.push([b, PLAT_F(b)]);
    g.poly(pts.map(p => [F.X(p[0]), F.Y(p[1])]), o);
  }
  // signed coefficient bars c_1..c_n in frame B (x from 0.3 to n + 0.7)
  function coefBars(g, B, cs, o) {
    o = o || {};
    cs.forEach((v, i) => {
      const n = i + 1; if (Math.abs(v) < 1e-9) return;
      const on = o.upto === undefined || n <= o.upto, y0 = B.Y(0), y1 = B.Y(v), w = (B.X(1) - B.X(0)) * 0.55;
      g.rect(B.X(n) - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0), { fill: on ? (o.color || g.c.purple) : g.c.fg3, alpha: (o.alpha === undefined ? 1 : o.alpha) * (on ? 1 : 0.35) });
    });
  }

  QM.lesson({
    id: 'm5l2',
    title: 'Fourier series',
    hook: 'Building a function out of sines, with each coefficient found by one inner product.',
    objectives: [
      'Expand a function on $[0, L]$ in the orthonormal sines $\\phi_n$, and find each coefficient with Fourier’s trick, $c_n = \\braket{\\phi_n}{f}$.',
      'Use symmetry about the middle of the interval to tell which coefficients vanish before computing anything.',
      'Explain why smooth functions need few terms while functions with jumps need many, and recognize the Gibbs overshoot.',
      'Use Pythagoras for functions, $\\int\\abs{f}^2\\,\\dd x = \\sum_n \\abs{c_n}^2$, to check an expansion.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M5.2', title: 'Fourier series', sub: 'Building functions from sines, one inner product per coefficient' },
        say: ['In the last lesson, the sines on an interval turned out to be perpendicular unit vectors.', 'In this lesson we use them as a coordinate system for functions. We build functions out of sines, and find exactly how much of each sine a function contains.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Components of an arrow, recalled', 'A function as a sum of sines', 'Fourier’s trick: each coefficient from one inner product', 'A worked expansion, every integral shown', 'What to expect: symmetry, smoothness, and jumps'] },
        say: ['Here is the plan.', 'We recall how an arrow is rebuilt from its components.', 'We write a function as a sum of sines.', 'We find each coefficient with a single inner product, a move called Fourier’s trick.', 'We expand one function completely, showing every integral.', 'And we learn what to expect from symmetry, smoothness, and jumps.'],
        hold: 1
      },
      {
        section: 'Components, recalled',
        show: {
          type: 'canvas', title: 'An arrow rebuilt from its components',
          draw(g, s) {
            const c = g.c, O = [300, 520], R = 105, th = 25 * PI / 180;
            const e1 = [Math.cos(th), Math.sin(th)], e2 = [-Math.sin(th), Math.cos(th)], v = [2.2, 1.9];
            const c1 = v[0] * e1[0] + v[1] * e1[1], c2 = v[0] * e2[0] + v[1] * e2[1];
            const Q = p => [O[0] + p[0] * R, O[1] - p[1] * R];
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const axis = (e, l1, l2, col) => { const p = Q([-l1 * e[0], -l1 * e[1]]), q = Q([l2 * e[0], l2 * e[1]]); g.line(p[0], p[1], q[0], q[1], { color: col, width: 1.2, alpha: 0.4 * a0 }); };
            axis(e1, 0.6, 3.4, c.purple); axis(e2, 0.6, 2.5, c.teal);
            if (a1 > 0) {
              const f1 = Q([c1 * e1[0], c1 * e1[1]]), f2 = Q([c2 * e2[0], c2 * e2[1]]), tip = Q(v);
              g.line(tip[0], tip[1], f1[0], f1[1], { color: c.fg3, width: 1.5, alpha: a1 });
              g.line(tip[0], tip[1], f2[0], f2[1], { color: c.fg3, width: 1.5, alpha: a1 });
              g.line(O[0], O[1], f1[0], f1[1], { color: c.purple, width: 9, alpha: 0.45 * a1 });
              g.line(O[0], O[1], f2[0], f2[1], { color: c.teal, width: 9, alpha: 0.45 * a1 });
            }
            if (s.cue >= 2) {
              const u = g.U.easeInOut(since(s, 2) / 2.4), k1 = Math.min(1, 2 * u), k2 = Math.max(0, 2 * u - 1);
              const q1 = Q([k1 * c1 * e1[0], k1 * c1 * e1[1]]);
              if (k1 > 0.05) g.arrow(O[0], O[1], q1[0], q1[1], { color: c.purple, width: 4, head: 14, alpha: a2 });
              if (k2 > 0.05) { const b = Q([c1 * e1[0], c1 * e1[1]]), q2 = Q([c1 * e1[0] + k2 * c2 * e2[0], c1 * e1[1] + k2 * c2 * e2[1]]); g.arrow(b[0], b[1], q2[0], q2[1], { color: c.teal, width: 4, head: 14, alpha: a2 }); }
            }
            const tip = Q(v);
            g.arrow(O[0], O[1], tip[0], tip[1], { color: c.gold, width: 4.5, head: 18, alpha: a0 });
            const t1 = Q(e1), t2 = Q(e2);
            g.arrow(O[0], O[1], t1[0], t1[1], { color: c.purple, width: 3.5, head: 14, alpha: a0 });
            g.arrow(O[0], O[1], t2[0], t2[1], { color: c.teal, width: 3.5, head: 14, alpha: a0 });
            g.tex('lv', 'v', tip[0] + 18, tip[1] - 16, { size: 30, color: c.gold, alpha: a0 });
            g.tex('le1', 'e_1', t1[0] + 6, t1[1] + 26, { size: 26, color: c.purple, alpha: a0 });
            g.tex('le2', 'e_2', t2[0] - 26, t2[1] - 4, { size: 26, color: c.teal, alpha: a0 });
            g.dot(O[0], O[1], { r: 4, color: c.fg2, alpha: a0 });
            g.tex('c1', 'c_1 = e_1 \\cdot v = ' + c1.toFixed(2), 930, 250, { size: 28, color: c.purple, alpha: a1 });
            g.tex('c2', 'c_2 = e_2 \\cdot v = ' + c2.toFixed(2), 930, 310, { size: 28, color: c.teal, alpha: a1 });
            g.tex('rb', 'v = c_1\\,e_1 + c_2\\,e_2', 930, 400, { size: 30, alpha: a2 });
            g.tex('fs', 'f = \\sum_n c_n\\,\\phi_n, \\qquad c_n = \\braket{\\phi_n}{f}', 930, 520, { size: 30, color: c.gold, alpha: a3 });
            g.md('fsc', 'the same recipe, for functions', 930, 585, { size: 22, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Recall from Lesson M3.2 how components work. Here is an arrow v, with two perpendicular unit vectors, e one and e two.',
          'The component of v along e one is the dot product of e one with v, the length of its shadow on that direction. The same goes for e two.',
          'Multiply each unit vector by its component, add the results, and you get v back exactly.',
          'A Fourier series is the same idea, with a function in place of the arrow and sines in place of the unit vectors.'
        ]
      },
      {
        section: 'Sums of sines',
        show: {
          type: 'eq', title: 'A function as a sum of sines',
          lines: [
            { tex: 'f(x) = \\sum_{n=1}^{\\infty} c_n\\,\\phi_n(x), \\qquad \\phi_n(x) = \\sqrt{\\frac{2}{L}}\\,\\sin\\frac{n\\pi x}{L}', note: 'on $0 \\le x \\le L$', at: 1, box: true },
            { tex: 'f(x) = c_1\\,\\phi_1(x) + c_2\\,\\phi_2(x) + c_3\\,\\phi_3(x) + \\cdots', note: 'each $c_n$ is a number: how much of $\\phi_n$ the function contains', at: 2 },
            { tex: '\\phi_n(0) = \\phi_n(L) = 0 \\quad \\text{for every } n', note: 'every sine vanishes at both ends', at: 3 }
          ]
        },
        say: [
          'Here is the claim.',
          'A function f on the interval from zero to L can be written as a sum of the normalized sines phi n from Lesson M5.1, each multiplied by a number, c n.',
          'Written out, it is c one phi one, plus c two phi two, plus c three phi three, and so on without end. Each coefficient says how much of one sine the function contains.',
          'Every one of these sines vanishes at both ends of the interval. Keep that in mind; it matters for functions that do not.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Fourier’s trick', size: 'sm',
          lines: [
            { tex: 'f(x) = \\sum_{n=1}^{\\infty} c_n\\,\\phi_n(x)', at: 1 },
            { tex: '\\braket{\\phi_m}{f} = \\int_0^L \\phi_m^*\\,f\\,\\dd x = \\sum_n c_n \\int_0^L \\phi_m^*\\,\\phi_n\\,\\dd x', note: 'take the inner product with $\\phi_m$; integrate term by term', at: 2 },
            { tex: '= \\sum_n c_n\\,\\delta_{mn} = c_m', note: 'orthonormality keeps one term', at: 3 },
            { tex: 'c_n = \\braket{\\phi_n}{f} = \\sqrt{\\frac{2}{L}}\\int_0^L \\sin\\frac{n\\pi x}{L}\\;f(x)\\,\\dd x', note: 'the sines are real, so the star does nothing', at: 4, box: true }
          ]
        },
        say: [
          'How do we find the coefficients? With one move, called Fourier’s trick.',
          'Start from the expansion: f equals the sum of c n times phi n.',
          'Take the inner product of both sides with one particular sine, phi m. The integral of a sum is the sum of the integrals, so each term becomes c n times the inner product of phi m with phi n.',
          'By orthonormality, that inner product is one when n equals m and zero otherwise. Every term but one vanishes, and what remains is c m.',
          'So each coefficient is a single inner product: root two over L, times the integral of the n-th sine times f.',
          'In words: to find how much of a sine is in f, project f onto that sine, exactly as you project an arrow onto an axis.'
        ],
        hold: 1.5
      },
      {
        section: 'A worked expansion',
        show: {
          type: 'canvas', title: 'A plateau and its first two coefficients',
          draw(g, s) {
            const c = g.c, F = g.frame(120, 180, 860, 400, [0, 1], [-1.6, 1.6]);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
            [[0, '0'], [0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4'], [1, '1']].forEach(([v, l]) => g.text(l, F.X(v), F.y + F.h + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a0 }));
            const phi = n => x => S2 * Math.sin(n * PI * x);
            const dim1 = s.cue >= 2 ? 1 - 0.8 * a2 : 1;
            const shade = (n, a, cp, cn) => { const m = 200, xs = [], pos = [], neg = []; for (let i = 0; i <= m; i++) { const x = 0.25 + 0.5 * i / m, p = phi(n)(x); xs.push(x); pos.push(Math.max(0, p)); neg.push(Math.min(0, p)); } g.area(F, xs, pos, { color: cp, alpha: 0.38 * a }); g.area(F, xs, neg, { color: cn, alpha: 0.38 * a }); };
            if (a1 > 0) {
              shade(1, a1 * dim1, c.purple, c.coral);
              g.fn(F, phi(1), { color: c.purple, width: 2.5, alpha: a1 * dim1 });
              g.tex('p1', '\\phi_1', F.X(0.9) + 12, F.Y(phi(1)(0.9)) - 20, { size: 26, color: c.purple, alpha: a1 * dim1 });
            }
            if (a2 > 0) {
              shade(2, a2, c.teal, c.coral);
              g.fn(F, phi(2), { color: c.teal, width: 2.5, alpha: a2 });
              g.tex('p2', '\\phi_2', F.X(0.9) + 14, F.Y(phi(2)(0.9)) + 22, { size: 26, color: c.teal, alpha: a2 });
            }
            platPath(g, F, { color: c.fg, width: 3, alpha: a0 });
            g.tex('fl', 'f', F.X(0.25) - 16, F.Y(0.45), { size: 28, anchor: 'e', alpha: a0 });
            if (a3 > 0) {
              g.line(F.X(0.5), F.y, F.X(0.5), F.y + F.h, { color: c.gold, width: 2, alpha: a3 });
              g.md('sym', 'mirror at $x = \\tfrac12$: $f$ is symmetric, $\\phi_2$ is antisymmetric', 640, 645, { size: 23, color: c.gold, alpha: a3 });
            }
            g.tex('r1', 'c_1 = \\braket{\\phi_1}{f} \\approx 0.637', 1112, 300, { size: 26, color: c.purple, alpha: a1 });
            g.tex('r2', 'c_2 = \\braket{\\phi_2}{f} = 0', 1112, 380, { size: 26, color: c.teal, alpha: a2 });
          }
        },
        say: [
          'Now an example. Let f be a plateau: one between a quarter and three quarters, and zero elsewhere. We take L equal to one, so phi n is root two times sine of n pi x.',
          'The first coefficient is the area under f times phi one, shaded in purple. It is clearly positive.',
          'For phi two, the product is positive on one side of the middle and negative on the other, with equal areas. So c two is zero.',
          'The reason is symmetry. The plateau is symmetric about the middle of the interval, while phi two is antisymmetric. The same happens for every even n.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The coefficients, every step', size: 'sm',
          lines: [
            { tex: 'c_n = \\sqrt{2}\\int_{1/4}^{3/4} \\sin(n\\pi x)\\,\\dd x', note: '$f = 1$ on the plateau and $0$ elsewhere, with $L = 1$', at: 0 },
            { tex: '= \\sqrt{2}\\,\\Big[-\\frac{\\cos(n\\pi x)}{n\\pi}\\Big]_{1/4}^{3/4}', note: 'the antiderivative of $\\sin(n\\pi x)$', at: 1 },
            { tex: '= \\frac{\\sqrt{2}}{n\\pi}\\Big[\\cos\\frac{n\\pi}{4} - \\cos\\frac{3n\\pi}{4}\\Big]', note: 'the minus sign puts the lower limit first', at: 2 },
            { tex: 'n = 1: \\quad \\cos\\tfrac{\\pi}{4} - \\cos\\tfrac{3\\pi}{4} = \\tfrac{\\sqrt2}{2} + \\tfrac{\\sqrt2}{2} = \\sqrt{2} \\quad\\Longrightarrow\\quad c_1 = \\frac{2}{\\pi} \\approx 0.637', at: 3 },
            { tex: 'n = 2: \\quad \\cos\\tfrac{\\pi}{2} - \\cos\\tfrac{3\\pi}{2} = 0 - 0 = 0 \\quad\\Longrightarrow\\quad c_2 = 0', at: 4 }
          ]
        },
        say: [
          'Here is the integral. On the plateau f is one, and elsewhere it is zero, so c n is root two times the integral of sine of n pi x from one quarter to three quarters.',
          'The antiderivative of sine of n pi x is minus cosine of n pi x, over n pi.',
          'Evaluate at the limits. Because of the minus sign, we get the cosine at the lower limit minus the cosine at the upper limit.',
          'For n equals one, the two cosines are plus and minus root two over two, so their difference is root two. Then c one is two over pi, about zero point six four.',
          'For n equals two, both cosines are zero, so c two is zero, as the picture promised.'
        ]
      },
      {
        show: {
          type: 'table', title: 'The coefficients of the plateau', size: 28,
          note: 'bracket $= \\cos\\frac{n\\pi}{4} - \\cos\\frac{3n\\pi}{4}$, and $c_n = \\frac{\\sqrt2}{n\\pi}$ times the bracket', noteAt: 0,
          rows: [['$n$', '$1$', '$2$', '$3$', '$4$', '$5$', '$6$', '$7$'], ['bracket', '$\\sqrt2$', '$0$', '$-\\sqrt2$', '$0$', '$-\\sqrt2$', '$0$', '$\\sqrt2$'], ['$c_n$', '$\\tfrac{2}{\\pi}$', '$0$', '$-\\tfrac{2}{3\\pi}$', '$0$', '$-\\tfrac{2}{5\\pi}$', '$0$', '$\\tfrac{2}{7\\pi}$'], ['decimal', '$0.637$', '$0.000$', '$-0.212$', '$0.000$', '$-0.127$', '$0.000$', '$0.091$']],
          at: [0, 0, 1, 2]
        },
        say: [
          'Repeating this for more values of n fills in the table.',
          'Every even coefficient is zero. The odd ones all have size two over n pi, with signs that run plus, minus, minus, plus, and then repeat.',
          'They shrink only like one over n, which is slow. That slowness comes from the jumps at the edges of the plateau, as we will see.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Partial sums close in on the plateau',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 170, 720, 390, [0, 1], [-0.25, 1.3]);
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
            [[0, '0'], [0.5, '1/2'], [1, '1']].forEach(([v, l]) => g.text(l, F.X(v), F.Y(0) + 24, { font: 'mono', size: 17, color: c.fg3, align: 'center' }));
            let N = 1;
            if (s.cue === 1) N = s.cueT < 1.2 ? 1 : s.cueT < 2.8 ? 3 : 5;
            if (s.cue === 2) N = [7, 9, 13, 19, 27, 41][Math.min(5, Math.floor(s.cueT / 1.1))];
            if (s.cue >= 3) N = 61;
            platPath(g, F, { color: c.fg3, width: 3 });
            g.fn(F, x => platSum(x, N), { color: c.purple, width: 3, n: 900 });
            g.text('sum through n = ' + N, F.x + F.w, F.y + 6, { font: 'mono', size: 20, color: c.purple, align: 'right' });
            const B = g.frame(890, 220, 320, 300, [0.3, 15.7], [-0.32, 0.75]);
            g.text('coefficients cₙ', B.x, B.y - 26, { font: 'heading', size: 20, color: c.fg2 });
            g.hline(B, 0, { color: c.axis });
            coefBars(g, B, PLAT_C.slice(0, 15), { upto: N });
            for (let n = 1; n <= 15; n += 2) g.text(String(n), B.X(n), B.Y(-0.32) + 14, { font: 'mono', size: 14, color: c.fg3, align: 'center' });
            g.md('cmp', 'Every reasonable function can be built this way: **completeness**.', 640, 640, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Now watch the partial sums. The first term alone is a single sine bump, already roughly the right shape.',
          'Adding the third and fifth terms steepens the sides and flattens the top.',
          'With more terms, the sum hugs the plateau more and more closely, everywhere except right at the jumps.',
          'That every reasonable function can be built this way is a theorem called completeness. Its proof needs more analysis than this course develops, but you are watching it at work.'
        ]
      },
      {
        section: 'What to expect',
        show: {
          type: 'canvas', title: 'At a jump: the Gibbs overshoot',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 175, 780, 410, [0.12, 0.42], [-0.15, 1.22]);
            g.grid(F, { yticks: [0, 0.5, 1], xticks: [0.15, 0.2, 0.25, 0.3, 0.35, 0.4] });
            platPath(g, F, { color: c.fg3, width: 3 });
            const curves = [[9, c.teal, 0, 0], [27, c.sky, 2, 0], [81, c.purple, 2, 1.8]];
            curves.forEach(([N, col, cue, delay], i) => {
              if (s.cue < cue) return;
              const a = g.ease((s.T - (s.cues[cue] || 0) - delay) / 0.6);
              if (a <= 0) return;
              g.fn(F, x => platSum(x, N), { color: col, width: 2.8, alpha: a, n: 700 });
              g.text('through n = ' + N, 1000, 300 + 44 * i, { font: 'mono', size: 20, color: col, alpha: a });
            });
            const a1 = g.alpha(s, 1);
            g.hline(F, 1.09, { color: c.gold, width: 1.5, alpha: a1 });
            g.text('about 9% above the top', F.X(0.42) + 14, F.Y(1.09), { size: 20, color: c.gold, alpha: a1 });
            const a3 = g.alpha(s, 3);
            g.dot(F.X(0.25), F.Y(0.5), { r: 8, color: c.gold, alpha: a3 });
            g.md('mid', 'at the jump: the midpoint, $\\tfrac12$', F.X(0.25) + 20, F.Y(0.5), { size: 22, color: c.gold, anchor: 'w', alpha: a3 });
          }
        },
        say: [
          'Look closely at a jump. This is the region around the left edge of the plateau, magnified.',
          'Just past the edge, the sum overshoots the top, by about nine percent of the height of the jump.',
          'Adding more terms squeezes the overshoot toward the jump, but it never shrinks. This stubborn overshoot is called the Gibbs phenomenon.',
          'Away from the jump the error does shrink, and right at the jump the sum settles on the midpoint, one half.',
          'In words: smooth sines struggle to build a sudden jump, so functions with jumps need many terms.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Two rules of thumb',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const panel = (x0, f, cs, title, rule, a, key, col) => {
              const Fx = g.frame(x0, 200, 470, 110, [0, 1], [-0.1, 1.15]);
              g.line(Fx.X(0), Fx.Y(0), Fx.X(1), Fx.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
              g.fn(Fx, f, { color: c.fg, width: 2.5, alpha: a0, n: 600 });
              g.md(key + 't', title, x0, 172, { size: 22, color: c.fg, anchor: 'w', alpha: a0 });
              const B = g.frame(x0, 380, 470, 200, [0.3, 15.7], [-0.25, 0.7]);
              g.hline(B, 0, { color: c.axis, alpha: a0 });
              coefBars(g, B, cs, { color: col, alpha: a });
              for (let n = 1; n <= 15; n++) g.text(String(n), B.X(n), B.Y(-0.25) + 14, { font: 'mono', size: 13, color: n % 2 ? c.fg3 : c.gold, align: 'center', alpha: n % 2 ? a0 : Math.max(0.35 * a0, a1) });
              g.md(key, rule, x0 + 235, 625, { size: 22, color: col, alpha: a });
            };
            panel(110, PLAT_F, PLAT_C.slice(0, 15), '**plateau**: two jumps', 'falls like $1/n$', a2, 'r1', c.purple);
            const bc = []; for (let n = 1; n <= 15; n++) bc.push(BUMP_C(n));
            panel(700, x => Math.pow(Math.sin(PI * x), 2), bc, '**bump**: $\\sin^2 \\pi x$, smooth', 'falls like $1/n^3$', a3, 'r2', c.teal);
            g.md('even', 'even $n$ (gold): zero for both, since both are symmetric', 640, 345, { size: 22, color: c.gold, alpha: a1 });
          }
        },
        say: [
          'Two rules of thumb save a lot of work.',
          'First, symmetry. Odd-numbered sines are symmetric about the middle and even-numbered ones are antisymmetric. Both functions here are symmetric, so their even coefficients vanish. An antisymmetric function would have only even ones.',
          'Second, smoothness. The smoother the function, the faster its coefficients shrink. The plateau has jumps, and its coefficients fall like one over n.',
          'The smooth bump, sine squared of pi x, has coefficients that fall like one over n cubed. Its first two terms already capture almost all of it.'
        ],
        ask: { q: 'A function on $[0, L]$ is antisymmetric about the middle: $f(L - x) = -f(x)$. Which coefficients can be nonzero?', choices: ['Only odd $n$', 'Only even $n$', 'All of them', 'None of them'], answer: 1, explain: 'Even-numbered sines are antisymmetric about the middle, and odd-numbered ones are symmetric. An antisymmetric $f$ times a symmetric sine is antisymmetric, so its integral over $[0, L]$ cancels. Only the even-numbered sines can overlap with $f$.' }
      },
      {
        show: {
          type: 'eq', title: 'Pythagoras for functions', size: 'sm',
          lines: [
            { tex: '\\braket{f}{f} = \\Big\\langle \\sum_m c_m\\phi_m \\,\\Big|\\, \\sum_n c_n\\phi_n \\Big\\rangle = \\sum_m\\sum_n c_m^*\\,c_n\\,\\braket{\\phi_m}{\\phi_n}', note: 'expand both sides; numbers in the first slot pick up a star', at: 1 },
            { tex: '= \\sum_m\\sum_n c_m^*\\,c_n\\,\\delta_{mn} = \\sum_n \\abs{c_n}^2', note: 'orthonormality keeps only $m = n$', at: 2 },
            { tex: '\\int_0^L \\abs{f(x)}^2\\,\\dd x = \\sum_{n=1}^{\\infty} \\abs{c_n}^2', note: 'often called Parseval’s identity', at: 3, box: true },
            { tex: '\\text{plateau:}\\quad \\frac12 = \\frac{4}{\\pi^2}\\Big(1 + \\frac19 + \\frac{1}{25} + \\frac{1}{49} + \\cdots\\Big)', note: 'the sum in brackets is $\\pi^2/8$', at: 4 }
          ]
        },
        say: [
          'One more fact ties the coefficients to the length of the function.',
          'Write the squared length of f as the inner product of its series with itself. Expanding both sides gives a double sum of c m star times c n, times the inner product of phi m with phi n.',
          'Orthonormality keeps only the terms with m equal to n, leaving the sum of the squared moduli of the coefficients.',
          'So the squared length of f is the sum of the squares of its components. This is Pythagoras for functions.',
          'For the plateau the left side is one half. On the right, four over pi squared times one plus a ninth plus a twenty fifth, and so on, adds up to exactly one half.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A function on $[0, L]$ is a sum of orthonormal sines: $f = \\sum_n c_n\\phi_n$.',
            'Fourier’s trick: $c_n = \\braket{\\phi_n}{f}$, one inner product per coefficient.',
            'Symmetry decides which coefficients vanish. Smooth functions need few terms; jumps need many, with a Gibbs overshoot of about 9%.',
            'Pythagoras for functions: $\\int_0^L \\abs{f}^2\\,\\dd x = \\sum_n \\abs{c_n}^2$.'
          ]
        },
        say: [
          'To recap.',
          'A function on an interval can be written as a sum of orthonormal sines, each with its own coefficient.',
          'Fourier’s trick finds each coefficient with one inner product, by projecting f onto that sine.',
          'Symmetry tells you which coefficients vanish. Smooth functions need few terms, and jumps need many, with an overshoot of about nine percent that never goes away.',
          'And the squared length of f is the sum of its squared coefficients. In the next lesson the interval grows to the whole line, and the sum becomes an integral.'
        ]
      }
    ],
    explore: [
      {
        sim: 'm5Series', title: 'Fourier series on an interval',
        config: { target: 'plateau', terms: 5 },
        intro: 'Choose a function $f$ on $[0, 1]$ and the number of terms $N$. The purple curve is the partial sum $\\sum_{n \\le N} c_n\\phi_n$, with $\\phi_n = \\sqrt2\\sin(n\\pi x)$ and the exact coefficients $c_n = \\braket{\\phi_n}{f}$ shown as bars. The readouts give the newest coefficient, the sum of the squared coefficients so far, the share of $\\norm{f}^2$ it captures, and the highest point of the partial sum.',
        tasks: [
          'With the **plateau**, step $N$ from 1 to 7. Predict which steps leave the curve unchanged, then check. Explain them with the table from the lecture.',
          'Still on the plateau, read the highest point of the sum at $N = 25$, $N = 50$, and $N = 100$. Predict whether it approaches 1 as $N$ grows, then check against the Gibbs overshoot.',
          'Switch to the **smooth bump**. Predict the share of $\\norm{f}^2$ captured with $N = 1$ and with $N = 3$, using $c_1 = 4\\sqrt2/(3\\pi)$ and $\\norm{f}^2 = 3/8$. Then compare with the plateau at the same $N$.',
          'Choose the **tilted line** $1 - 2x$. Before looking at the bars, predict which coefficients vanish, using its symmetry about $x = \\tfrac12$. Then look at the ends of the interval: why does the sum always miss $f$ there?',
          'Choose the **off-center plateau**, from 0.1 to 0.4. It has no symmetry about $x = \\tfrac12$, so odd and even terms both appear, yet $c_4$, $c_8$, and $c_{12}$ vanish. Find the hidden symmetry: compare the plateau’s own center, $x = \\tfrac14$, with the nodes of $\\sin(4\\pi x)$.'
        ]
      }
    ],
    examples: [
      {
        title: 'A series that stops',
        prompt: 'Find the sine-series coefficients of $f(x) = \\sin(\\pi x)\\cos(2\\pi x)$ on $[0, 1]$, where $\\phi_n = \\sqrt2\\sin(n\\pi x)$.',
        steps: [
          '**A product-to-sum identity.** Add the addition formulas $\\sin(A + B) = \\sin A\\cos B + \\cos A\\sin B$ and $\\sin(A - B) = \\sin A\\cos B - \\cos A\\sin B$. The $\\cos A\\sin B$ terms cancel, so $\\sin A\\cos B = \\tfrac12\\big[\\sin(A + B) + \\sin(A - B)\\big]$.',
          '**Apply it.** With $A = \\pi x$ and $B = 2\\pi x$: $f(x) = \\tfrac12\\big[\\sin 3\\pi x + \\sin(-\\pi x)\\big] = \\tfrac12\\sin 3\\pi x - \\tfrac12\\sin\\pi x$, because sine is odd. Only two sines appear.',
          '**Convert to the normalized sines.** Since $\\sin(n\\pi x) = \\phi_n/\\sqrt2$, the coefficients are $c_1 = -\\tfrac{1}{2\\sqrt2} \\approx -0.354$ and $c_3 = \\tfrac{1}{2\\sqrt2} \\approx 0.354$, and every other $c_n$ is zero.',
          '**Check $c_1$ with Fourier’s trick.** $c_1 = \\sqrt2\\int_0^1 \\sin^2(\\pi x)\\cos(2\\pi x)\\,\\dd x$. With $\\sin^2(\\pi x) = \\tfrac12(1 - \\cos 2\\pi x)$, the integrand is $\\tfrac12\\cos 2\\pi x - \\tfrac12\\cos^2 2\\pi x$. The first term integrates to $0$ and $\\int_0^1\\cos^2 2\\pi x\\,\\dd x = \\tfrac12$, so $c_1 = \\sqrt2\\,\\big(0 - \\tfrac14\\big) = -\\tfrac{1}{2\\sqrt2}$.',
          '**Check with symmetry.** $f(1 - x) = \\sin(\\pi - \\pi x)\\cos(2\\pi - 2\\pi x) = \\sin(\\pi x)\\cos(2\\pi x) = f(x)$. The function is symmetric about the middle, so every even coefficient must vanish, as found.',
          '**Check with Pythagoras.** $c_1^2 + c_3^2 = \\tfrac18 + \\tfrac18 = \\tfrac14$. Directly, $\\int_0^1 f^2\\,\\dd x = \\tfrac14\\int_0^1(\\sin 3\\pi x - \\sin\\pi x)^2\\,\\dd x = \\tfrac14\\big(\\tfrac12 + \\tfrac12 - 0\\big) = \\tfrac14$, since the cross term is an orthogonality integral from Lesson M5.1.'
        ],
        takeaway: 'When a function is a combination of sines in disguise, an identity gives the coefficients without integrals, and the series stops after finitely many terms. Fourier’s trick, symmetry, and Pythagoras all confirm the answer.'
      },
      {
        title: 'How many terms does a jump cost?',
        prompt: 'Use Pythagoras for functions to compare how fast two series converge on $[0, 1]$: the plateau of the lecture, and the smooth bump $\\sin^2(\\pi x)$, whose coefficients are $c_n = -\\dfrac{4\\sqrt2}{\\pi\\,n\\,(n^2 - 4)}$ for odd $n$ and zero for even $n$. Measure progress by the share of $\\norm{f}^2$ captured by the first few terms.',
        steps: [
          '**The yardstick.** The squared length missed by a partial sum is $\\norm{f}^2 - \\sum_{n \\le N}\\abs{c_n}^2$, so the share captured is $\\sum_{n \\le N}\\abs{c_n}^2/\\norm{f}^2$.',
          '**Plateau, one term.** $\\norm{f}^2 = \\int_{1/4}^{3/4} 1\\,\\dd x = \\tfrac12$ and $c_1^2 = \\tfrac{4}{\\pi^2}$, so one term captures $\\tfrac{8}{\\pi^2} \\approx 81.1\\%$.',
          '**Plateau, more terms.** Each odd $n$ adds $\\tfrac{8}{\\pi^2 n^2}$ to the share: through $n = 9$ it is $96.0\\%$, and it first passes $99\\%$ at $n = 41$, after 21 nonzero terms.',
          '**Bump, one term.** $\\norm{f}^2 = \\int_0^1 \\sin^4(\\pi x)\\,\\dd x = \\tfrac38$ and $c_1 = \\tfrac{4\\sqrt2}{3\\pi}$, so $c_1^2 = \\tfrac{32}{9\\pi^2} \\approx 0.3603$: a share of $96.1\\%$.',
          '**Bump, two terms.** $c_3 = -\\tfrac{4\\sqrt2}{15\\pi}$ adds $\\tfrac{32}{225\\pi^2} \\approx 0.0144$, bringing the share to $99.9\\%$.',
          '**Interpretation.** The bump’s coefficients fall like $1/n^3$, so their squares fall like $1/n^6$ and the missing share vanishes almost at once. The plateau’s fall like $1/n$, and the missing share shrinks only like $1/N$.'
        ],
        takeaway: 'Pythagoras for functions turns convergence into bookkeeping: add up $\\abs{c_n}^2$ and compare with $\\norm{f}^2$. Jumps make the coefficients fall like $1/n$, which costs many terms.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Reading coefficients', prompt: 'On $[0, L]$, a function is $f = 2\\phi_1 - 3\\phi_4 + \\phi_7$, where the $\\phi_n$ are the orthonormal sines. What is $\\braket{\\phi_4}{f}$?', answer: -3, tolAbs: 1e-6, hints: ['Fourier’s trick: the inner product with $\\phi_4$ picks out the coefficient of $\\phi_4$.'], solution: '$\\braket{\\phi_4}{f} = 2\\braket{\\phi_4}{\\phi_1} - 3\\braket{\\phi_4}{\\phi_4} + \\braket{\\phi_4}{\\phi_7} = 0 - 3 + 0 = -3$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Pythagoras', prompt: 'For the same $f = 2\\phi_1 - 3\\phi_4 + \\phi_7$, what is $\\norm{f}^2 = \\int_0^L \\abs{f}^2\\,\\dd x$?', answer: 14, hints: ['Pythagoras for functions: add the squares of the coefficients.'], solution: '$\\norm{f}^2 = 2^2 + (-3)^2 + 1^2 = 4 + 9 + 1 = 14$. Every cross term such as $\\braket{\\phi_1}{\\phi_4}$ is zero, which is why no integral is needed.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Disguised sines', prompt: 'On $[0, L]$, which coefficients of $g(x) = \\sin\\frac{\\pi x}{L}\\,\\cos\\frac{\\pi x}{L}$ are nonzero?', choices: ['Only $c_1$', 'Only $c_2$', 'Only the odd ones', 'All of them'], answer: 1, why: ['$\\phi_1$ is not one of the sines in $g$, once you simplify it.', 'Right. $\\sin\\theta\\cos\\theta = \\tfrac12\\sin 2\\theta$, so $g$ is a multiple of $\\phi_2$ alone.', 'The odd-numbered sines are symmetric about the middle, while $g$ is antisymmetric there.', '$g$ is already a single sine, so all the other coefficients vanish.'], hints: ['Use the double-angle formula $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$.'], solution: '$g(x) = \\tfrac12\\sin\\tfrac{2\\pi x}{L} = \\tfrac12\\sqrt{\\tfrac{L}{2}}\\,\\phi_2(x)$, so $c_2 = \\tfrac12\\sqrt{L/2}$ and every other coefficient is zero. On $[0, 1]$ that is $c_2 = 0.354$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'A sloped plateau', prompt: 'On $[0, 1]$, let $f(x) = x$ for $\\tfrac14 < x < \\tfrac34$ and $f(x) = 0$ elsewhere: the plateau of the lecture with a sloped top. With $\\phi_n = \\sqrt2\\sin(n\\pi x)$, find $c_2$.', answer: -0.0716449, hints: ['$c_2 = \\sqrt2\\int_{1/4}^{3/4} x\\sin(2\\pi x)\\,\\dd x$. Integrate by parts with $u = x$ and $\\dd v = \\sin(2\\pi x)\\,\\dd x$.', 'An antiderivative of $x\\sin(2\\pi x)$ is $-\\dfrac{x\\cos 2\\pi x}{2\\pi} + \\dfrac{\\sin 2\\pi x}{4\\pi^2}$. At both limits the cosine is zero.'], solution: 'By parts, $\\int x\\sin(2\\pi x)\\,\\dd x = -\\dfrac{x\\cos 2\\pi x}{2\\pi} + \\dfrac{1}{2\\pi}\\int\\cos(2\\pi x)\\,\\dd x = -\\dfrac{x\\cos 2\\pi x}{2\\pi} + \\dfrac{\\sin 2\\pi x}{4\\pi^2}$. At $x = \\tfrac34$ the cosine is $0$ and the sine is $-1$; at $x = \\tfrac14$ the cosine is $0$ and the sine is $1$. So the integral is $-\\tfrac{1}{4\\pi^2} - \\tfrac{1}{4\\pi^2} = -\\tfrac{1}{2\\pi^2}$, and $c_2 = -\\dfrac{\\sqrt2}{2\\pi^2} \\approx -0.0716$. The flat plateau has $c_2 = 0$. The slope breaks its symmetry: on the plateau $x = \\tfrac12 + (x - \\tfrac12)$, and the antisymmetric piece $x - \\tfrac12$ is exactly what $\\phi_2$ picks up.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'Symmetry at work', prompt: 'On $[0, 1]$, which of these functions have $c_2 = 0$? Select all that apply.', choices: ['the plateau, equal to 1 between $\\tfrac14$ and $\\tfrac34$', '$\\sin^3(\\pi x)$', '$x$', '$\\sin^2(2\\pi x)$', '$\\cos(\\pi x)$'], answer: [0, 1, 3], hints: ['$c_2$ vanishes for every function symmetric about $x = \\tfrac12$, since $\\phi_2$ is antisymmetric there.', 'Test each function with $x \\to 1 - x$.'], solution: 'The plateau and $\\sin^2(2\\pi x)$ are symmetric about $x = \\tfrac12$ (for the second, $\\sin^2(2\\pi - 2\\pi x) = \\sin^2 2\\pi x$), so all their even coefficients vanish. $\\sin^3(\\pi x)$ is symmetric too, because $\\sin(\\pi - \\pi x) = \\sin\\pi x$. The ramp $x$ has no symmetry about the middle, and $c_2 = -\\sqrt2/(2\\pi)$. $\\cos(\\pi x)$ is antisymmetric, $\\cos(\\pi - \\pi x) = -\\cos\\pi x$, so it has only even terms, and in fact $c_2 = 4\\sqrt2/(3\\pi) \\ne 0$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Symmetry, then integration by parts', prompt: 'On $[0, 1]$, find $c_4$ for $f(x) = 1 - 2x$, with $\\phi_n = \\sqrt2\\sin(n\\pi x)$.', answer: 0.225079, hints: ['$f(1 - x) = -f(x)$, so only even $n$ survive. Now compute $c_4 = \\sqrt2\\int_0^1 (1 - 2x)\\sin(4\\pi x)\\,\\dd x$.', 'Integrate by parts with $u = 1 - 2x$: $\\int_0^1 (1 - 2x)\\sin(4\\pi x)\\,\\dd x = \\Big[-(1 - 2x)\\dfrac{\\cos 4\\pi x}{4\\pi}\\Big]_0^1 - \\dfrac{2}{4\\pi}\\int_0^1\\cos(4\\pi x)\\,\\dd x$.'], solution: 'Integrating by parts, the boundary term is $-(1 - 2)\\tfrac{\\cos 4\\pi}{4\\pi} + (1)\\tfrac{\\cos 0}{4\\pi} = \\tfrac{1}{4\\pi} + \\tfrac{1}{4\\pi} = \\tfrac{1}{2\\pi}$, and $\\int_0^1\\cos(4\\pi x)\\,\\dd x = 0$. So $c_4 = \\sqrt2\\cdot\\tfrac{1}{2\\pi} = \\tfrac{\\sqrt2}{2\\pi} \\approx 0.225$. In general $c_n = \\tfrac{2\\sqrt2}{n\\pi}$ for even $n$ and $0$ for odd $n$, as the symmetry predicted.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'A famous sum', prompt: 'The plateau of the lecture has $\\norm{f}^2 = \\tfrac12$ and $c_n^2 = \\dfrac{4}{\\pi^2 n^2}$ for odd $n$ (and $0$ for even $n$). Use Pythagoras for functions to find the exact value of $1 + \\tfrac19 + \\tfrac{1}{25} + \\tfrac{1}{49} + \\cdots$, the sum of $1/n^2$ over odd $n$.', answer: 1.2337005, tol: 0.005, hints: ['Pythagoras gives $\\tfrac12 = \\sum_{n\\ \\text{odd}} \\dfrac{4}{\\pi^2 n^2}$.'], solution: '$\\tfrac12 = \\tfrac{4}{\\pi^2}\\sum_{n\\ \\text{odd}} \\tfrac{1}{n^2}$, so $\\sum_{n\\ \\text{odd}} \\tfrac{1}{n^2} = \\tfrac{\\pi^2}{8} \\approx 1.2337$. A numerical check: the first five terms already give $1.1838$, and the remainder after the term $1/N^2$ is about $1/2N$. A geometric fact about functions has summed a series that has nothing visibly to do with geometry.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Why symmetry works', prompt: 'Show that if $f$ is symmetric about the middle of $[0, L]$, that is $f(L - x) = f(x)$, then every even coefficient $c_n$ of its sine series is zero.', hints: ['First show $\\sin\\frac{n\\pi(L - x)}{L} = (-1)^{n+1}\\sin\\frac{n\\pi x}{L}$, using $\\sin(n\\pi - \\theta) = \\sin n\\pi\\cos\\theta - \\cos n\\pi\\sin\\theta$.', 'In $c_n = \\sqrt{2/L}\\int_0^L \\sin\\frac{n\\pi x}{L} f(x)\\,\\dd x$, substitute $u = L - x$ and compare the result with the original integral.'], solution: 'Since $\\sin n\\pi = 0$ and $\\cos n\\pi = (-1)^n$, $\\sin\\frac{n\\pi(L - x)}{L} = \\sin\\big(n\\pi - \\frac{n\\pi x}{L}\\big) = -(-1)^n\\sin\\frac{n\\pi x}{L} = (-1)^{n+1}\\sin\\frac{n\\pi x}{L}$. Now substitute $u = L - x$, $\\dd x = -\\dd u$, in $c_n$: the limits swap, which cancels the minus sign, and $c_n = \\sqrt{\\tfrac2L}\\int_0^L \\sin\\frac{n\\pi(L - u)}{L}\\,f(L - u)\\,\\dd u = (-1)^{n+1}\\sqrt{\\tfrac2L}\\int_0^L \\sin\\frac{n\\pi u}{L}\\,f(u)\\,\\dd u = (-1)^{n+1}c_n$, using the symmetry $f(L - u) = f(u)$. For even $n$ this says $c_n = -c_n$, so $c_n = 0$. For odd $n$ it says nothing. The same argument with $f(L - x) = -f(x)$ kills every odd coefficient.' }
    ],
    keyIdeas: [
      'A function on $[0, L]$ can be expanded in the orthonormal sines: $f = \\sum_n c_n\\phi_n$ with $\\phi_n = \\sqrt{2/L}\\,\\sin(n\\pi x/L)$. That every reasonable function can be built this way is called completeness.',
      'Fourier’s trick finds each coefficient with one inner product, $c_n = \\braket{\\phi_n}{f}$, because orthonormality removes every other term.',
      'Odd-numbered sines are symmetric about the middle of the interval and even-numbered ones antisymmetric, so symmetric functions have only odd terms and antisymmetric ones only even terms.',
      'Smooth functions have rapidly shrinking coefficients and converge fast. A jump makes the coefficients fall like $1/n$, and the partial sums overshoot by about 9% near the jump (the Gibbs phenomenon).',
      'Pythagoras for functions, $\\int_0^L\\abs{f}^2\\,\\dd x = \\sum_n\\abs{c_n}^2$, measures how much of $f$ a partial sum has captured.'
    ],
    equations: [
      { label: 'Sine series', tex: 'f(x) = \\sum_{n=1}^{\\infty} c_n\\,\\phi_n(x), \\qquad \\phi_n(x) = \\sqrt{\\tfrac{2}{L}}\\,\\sin\\frac{n\\pi x}{L}' },
      { label: 'Fourier’s trick', tex: 'c_n = \\braket{\\phi_n}{f} = \\sqrt{\\frac{2}{L}}\\int_0^L \\sin\\frac{n\\pi x}{L}\\,f(x)\\,\\dd x' },
      { label: 'Pythagoras for functions', tex: '\\int_0^L \\abs{f(x)}^2\\,\\dd x = \\sum_{n=1}^{\\infty}\\abs{c_n}^2' }
    ],
    terms: [
      { term: 'Fourier series', def: 'An expansion of a function in sines (or cosines, or complex exponentials) with one coefficient per term, here $f = \\sum_n c_n\\phi_n$ on $[0, L]$.' },
      { term: 'Fourier’s trick', def: 'Finding the coefficient of one basis function by taking the inner product with it; orthonormality removes all the other terms.' },
      { term: 'Partial sum', def: 'The sum of the first $N$ terms of a series. Its convergence to $f$ shows completeness at work.' },
      { term: 'Completeness', def: 'The property of a set of functions that every reasonable function in the space can be built from them.' },
      { term: 'Gibbs phenomenon', def: 'The overshoot of about 9% of the jump that partial Fourier sums make next to a jump, however many terms are kept.' },
      { term: 'Parseval’s identity', def: 'Pythagoras for functions: $\\int\\abs{f}^2\\,\\dd x = \\sum_n\\abs{c_n}^2$ for an expansion in an orthonormal set.' }
    ],
    further: [
      'Lesson M5.3 lets the interval grow to the whole real line, where the sum over $n$ becomes an integral over wave numbers: the Fourier transform.',
      'Lesson 2.6 uses Fourier’s trick in a box, where $\\abs{c_n}^2$ becomes the probability of each allowed energy and Pythagoras says those probabilities add to one.'
    ]
  });

  // =====================================================================================
  // M5.3  The Fourier transform. Convention (course-wide, also the fourier sim, 1.11, 2.12):
  //   φ(k) = (1/√2π) ∫ f(x) e^{−ikx} dx,   f(x) = (1/√2π) ∫ φ(k) e^{ikx} dk
  // =====================================================================================
  const R2PI = Math.sqrt(TAU);
  const boxPhi = (k, a) => (Math.abs(k) < 1e-9 ? 2 * a / R2PI : 2 * Math.sin(k * a) / (k * R2PI));

  QM.lesson({
    id: 'm5l3',
    title: 'The Fourier transform',
    hook: 'From sums of discrete sines to an integral over all wave numbers.',
    objectives: [
      'Explain how a Fourier series on a growing interval becomes an integral over all wave numbers.',
      'State the transform pair $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,e^{-ikx}\\,\\dd x$ and $f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int \\phi(k)\\,e^{ikx}\\,\\dd k$, and say what $\\phi(k)$ measures.',
      'Compute the transforms of a box and of a Gaussian by hand, and show that $\\sigma_x\\sigma_k = \\tfrac12$ for every Gaussian.',
      'Use Plancherel’s theorem, $\\int\\abs{f}^2\\,\\dd x = \\int\\abs{\\phi}^2\\,\\dd k$, as a check and as a tool.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M5.3', title: 'The Fourier transform', sub: 'From a sum over sines to an integral over all wave numbers' },
        say: ['On an interval, a function is a sum of sines. On the whole real line, with no walls, the sum turns into an integral.', 'That integral, the Fourier transform, connects a particle’s position and its momentum.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Waves on the whole line: $e^{ikx}$', 'From a sum over $n$ to an integral over $k$', 'The transform pair, and what $\\phi(k)$ means', 'A box and its transform', 'A Gaussian and its transform: a trade-off between widths'] },
        say: ['Here is the plan.', 'We meet the waves that build functions on the whole line.', 'We let an interval grow until a sum becomes an integral.', 'That gives the transform pair, and its meaning.', 'Then we transform two functions by hand, first a box,', 'and then a Gaussian, which reveals a trade-off between widths.'],
        hold: 1
      },
      {
        section: 'Waves on the whole line',
        show: {
          type: 'canvas', title: 'The building blocks: $e^{ikx}$',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 225, 1000, 300, [-10, 10], [-1.4, 1.4]);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            let k = 1;
            if (s.cue >= 2) k = 1 + g.U.easeInOut(since(s, 2) / 2.5);
            g.line(F.X(-10), F.Y(0), F.X(10), F.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
            g.fn(F, x => Math.cos(k * x), { color: c.purple, width: 2.8, alpha: a0, n: 900 });
            g.fn(F, x => Math.sin(k * x), { color: c.teal, width: 2.8, alpha: a0, n: 900 });
            g.tex('def', 'e^{ikx} = \\cos kx + i\\,\\sin kx', 640, 160, { size: 34, alpha: a1 });
            g.tex('re', '\\operatorname{Re}: \\cos kx', F.X(10) + 14, F.Y(0.75), { size: 24, color: c.purple, anchor: 'w', alpha: a1 });
            g.tex('im', '\\operatorname{Im}: \\sin kx', F.X(10) + 14, F.Y(-0.75), { size: 24, color: c.teal, anchor: 'w', alpha: a1 });
            if (a2 > 0) {
              const lam = TAU / k, y = F.Y(1.22);
              g.line(F.X(0), y, F.X(lam), y, { color: c.gold, width: 2.5, alpha: a2 });
              g.line(F.X(0), y - 8, F.X(0), y + 8, { color: c.gold, width: 2.5, alpha: a2 });
              g.line(F.X(lam), y - 8, F.X(lam), y + 8, { color: c.gold, width: 2.5, alpha: a2 });
              g.tex('lam', '2\\pi/k', F.X(lam / 2), y - 22, { size: 24, color: c.gold, alpha: a2 });
              g.text('k = ' + k.toFixed(2), F.x, F.y + F.h + 40, { font: 'mono', size: 22, color: c.gold, alpha: a2 });
            }
            g.md('size', '$\\abs{e^{ikx}} = 1$ at every $x$: one wave has no location', 640, 640, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'On the whole line, the building blocks are complex waves, e to the i k x. The real number k is called the wave number.',
          'By Euler’s formula, from Lesson M1.3, it equals cosine k x plus i sine k x: the purple real part and the teal imaginary part.',
          'Both repeat every two pi over k, so larger k means shorter waves. Watch k double.',
          'Its size is one at every x: a single wave spreads evenly over the whole line, with no location at all.'
        ]
      },
      {
        section: 'From a sum to an integral',
        show: {
          type: 'eq', title: 'Waves on a long interval', size: 'sm',
          lines: [
            { tex: 'e^{ik_nx}, \\qquad k_n = \\frac{2\\pi n}{L}, \\quad n = 0, \\pm1, \\pm2, \\dots', note: 'a whole number of wavelengths fits across the interval', at: 1 },
            { tex: '\\int_{-L/2}^{L/2} \\big(e^{ik_mx}\\big)^*\\,e^{ik_nx}\\,\\dd x = L\\,\\delta_{mn}', note: 'orthogonal, like the sines of Lesson M5.1: for $m \\ne n$ the integrand $e^{2\\pi i(n - m)x/L}$ makes whole turns and integrates to zero', at: 2 },
            { tex: 'f(x) = \\sum_n c_n\\,e^{ik_nx}, \\qquad c_n = \\frac{1}{L}\\int_{-L/2}^{L/2} f(x)\\,e^{-ik_nx}\\,\\dd x', note: 'Fourier’s trick; the star puts a minus sign in the exponent', at: 3, box: true }
          ]
        },
        say: [
          'To combine these waves, start on a long interval of length L, centered on zero.',
          'The waves that fit a whole number of wavelengths into it have wave numbers k n equal to two pi n over L, for every integer n.',
          'Like the sines of Lesson M5.1, they are orthogonal: the integral of one, starred, times another is L when they match, and zero otherwise.',
          'So Fourier’s trick works again: f is a sum of c n times these waves, with c n equal to one over L times the integral of f times e to the minus i k n x.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Let the interval grow',
          draw(g, s) {
            const c = g.c, K = g.frame(100, 195, 560, 320, [-4.5, 4.5], [0, 0.47]);
            g.grid(K, { yticks: [0], ylabels: false, xticks: [-4, -2, 0, 2, 4] });
            let L = 8;
            if (s.cue === 0) { const t = s.cueT; L = t < 2.2 ? 8 : t < 3.6 ? 16 : t < 5.0 ? 32 : 64; } else L = 64;
            const dk = TAU / L, h = k => Math.exp(-k * k / 2) / R2PI;
            for (let n = -80; n <= 80; n++) {
              const k = n * dk; if (k < -4.5 || k > 4.5) continue;
              g.line(K.X(k), K.Y(0), K.X(k), K.Y(h(k)), { color: c.sky, width: L > 40 ? 1.5 : 2.5 });
              g.dot(K.X(k), K.Y(h(k)), { r: L > 40 ? 2.5 : 5, color: c.sky });
            }
            const a3 = g.alpha(s, 3, 0.8);
            g.fn(K, h, { color: c.purple, width: 3, alpha: a3 });
            g.text('L = ' + L + ',  Δk = 2π/L = ' + dk.toFixed(3), K.x, K.y - 18, { font: 'mono', size: 18, color: c.sky });
            g.text('k', K.x + K.w + 16, K.Y(0), { font: 'mono', size: 18, color: c.fg3 });
            g.md('cap', 'bar heights $c_n/\\Delta k$, for $f(x) = e^{-x^2/2}$', K.x + K.w / 2, K.y + K.h + 58, { size: 20, color: c.fg2 });
            g.tex('l1', 'f(x) = \\sum_n \\frac{c_n}{\\Delta k}\\,e^{ik_nx}\\,\\Delta k', 950, 255, { size: 28, alpha: g.alpha(s, 1) });
            g.tex('l2', '\\frac{c_n}{\\Delta k} = \\frac{1}{2\\pi}\\int f(x)\\,e^{-ik_nx}\\,\\dd x', 950, 370, { size: 26, alpha: g.alpha(s, 2) });
            g.tex('l3', 'f(x) = \\frac{1}{2\\pi}\\int \\Big[\\int f(u)\\,e^{-iku}\\,\\dd u\\Big]\\,e^{ikx}\\,\\dd k', 950, 490, { size: 24, color: c.purple, alpha: a3 });
          }
        },
        say: [
          'Now let L grow without limit. The spacing of the wave numbers, delta k equals two pi over L, shrinks toward zero.',
          'Multiply and divide each term by delta k. Nothing changes, but the sum now has the shape of a Riemann sum in k.',
          'Since L times delta k is two pi, c n over delta k is one over two pi times the integral of f times e to the minus i k n x.',
          'As delta k shrinks, the bar tops trace a smooth curve, and the sum becomes an integral over every wave number. This is a sketch, not a proof, but the result is exactly right.'
        ],
        hold: 0.8
      },
      {
        show: {
          type: 'eq', title: 'The Fourier transform pair',
          lines: [
            { tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty} f(x)\\,e^{-ikx}\\,\\dd x', note: 'the transform: how much of the wave $e^{ikx}$ is in $f$', at: 1, box: true },
            { tex: 'f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty} \\phi(k)\\,e^{ikx}\\,\\dd k', note: 'the inverse transform: $f$ rebuilt from its waves', at: 2, box: true },
            { tex: '\\frac{1}{2\\pi} = \\frac{1}{\\sqrt{2\\pi}}\\cdot\\frac{1}{\\sqrt{2\\pi}}', note: '**This course’s convention**, used by the fourier simulation and Lessons 1.11 and 2.12', at: 3 }
          ]
        },
        say: [
          'Here is the result, the Fourier transform pair.',
          'The transform, phi of k, is one over root two pi times the integral of f times e to the minus i k x. It measures how much of the wave e to the i k x is in f.',
          'The inverse transform rebuilds f from its waves: one over root two pi, times the integral of phi of k times e to the plus i k x.',
          'The one over two pi from the sketch is split evenly between the two formulas. Books differ on this choice; this course, and its simulations, always use this one.',
          'In words: phi of k is the recipe of waves, and adding them back up gives the function.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'sim', title: 'Waves adding up to a packet', sim: 'u2stage',
          config: { base: 'fourier', cfg: { mode: 'packet', k0: 3, sigmaK: 0.5, count: 9, animate: false }, at: { 2: { count: 13 }, 3: { count: 121 } } }
        },
        say: [
          'Here is the inverse transform at work: on top, amplitudes of waves bunched around one wave number; below, their sum.',
          'With only nine waves, spaced well apart in k, the sum repeats along x: it is still a Fourier series, with copies one interval length apart.',
          'Fill in the gaps with more waves, and the copies move farther apart.',
          'Packed densely, they leave only one packet: the waves agree in phase near its center and cancel everywhere else.'
        ]
      },
      {
        section: 'A box',
        show: {
          type: 'eq', title: 'Transforming a box', size: 'sm',
          lines: [
            { tex: 'f(x) = \\begin{cases} 1, & \\abs{x} < a \\\\ 0, & \\abs{x} > a \\end{cases}', note: 'a box of width $2a$', at: 0 },
            { tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-a}^{a} e^{-ikx}\\,\\dd x = \\frac{1}{\\sqrt{2\\pi}}\\Big[\\frac{e^{-ikx}}{-ik}\\Big]_{-a}^{a}', note: 'the integrand is zero outside the box', at: 1 },
            { tex: '= \\frac{1}{\\sqrt{2\\pi}}\\cdot\\frac{e^{ika} - e^{-ika}}{ik}', note: 'the minus sign in $-ik$ swaps the two terms', at: 2 },
            { tex: '= \\frac{1}{\\sqrt{2\\pi}}\\cdot\\frac{2i\\sin ka}{ik} = \\sqrt{\\frac{2}{\\pi}}\\;\\frac{\\sin ka}{k}', note: 'Euler: $e^{i\\theta} - e^{-i\\theta} = 2i\\sin\\theta$', at: 3, box: true }
          ]
        },
        say: [
          'Now compute a transform by hand. Take a box: f equals one between minus a and a, and zero outside.',
          'Outside the box the integrand is zero, so we integrate e to the minus i k x from minus a to a. Its antiderivative is e to the minus i k x, over minus i k.',
          'At the limits, moving the minus sign in the denominator swaps the order: e to the i k a, minus e to the minus i k a, over i k.',
          'By Euler’s formula that difference is two i times sine k a. The i’s cancel, leaving root two over pi, times sine k a over k.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Narrow box, wide transform',
          draw(g, s) {
            const c = g.c;
            let a = 1;
            if (s.cue === 1) a = 1 - 0.5 * g.U.easeInOut(s.cueT / 2.6);
            if (s.cue >= 2) a = 0.5 + 1.5 * g.U.easeInOut(since(s, 2) / 3.0);
            const X = g.frame(110, 210, 400, 300, [-3, 3], [-0.25, 1.3]);
            const K = g.frame(620, 210, 560, 300, [-12, 12], [-0.6, 1.75]);
            g.grid(X, { yticks: [0, 1], xticks: [-3, -2, -1, 0, 1, 2, 3] });
            g.grid(K, { yticks: [0, 1], xticks: [-12, -8, -4, 0, 4, 8, 12] });
            g.poly([[X.X(-3), X.Y(0)], [X.X(-a), X.Y(0)], [X.X(-a), X.Y(1)], [X.X(a), X.Y(1)], [X.X(a), X.Y(0)], [X.X(3), X.Y(0)]], { color: c.purple, width: 3 });
            g.fn(K, k => boxPhi(k, a), { color: c.sky, width: 3, n: 900 });
            g.text('f(x)', X.x, X.y - 16, { font: 'mono', size: 18, color: c.purple });
            g.text('φ(k)', K.x, K.y - 16, { font: 'mono', size: 18, color: c.sky });
            g.text('a = ' + a.toFixed(2), X.x + X.w, X.y - 16, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            const z = PI / a;
            [-z, z].forEach(k => { if (Math.abs(k) <= 12) g.dot(K.X(k), K.Y(0), { r: 7, color: c.gold }); });
            // label kept clear of the curve: the side lobes stay below 0.25 for |k| > 3.5
            if (z <= 12) g.tex('zl', '\\text{first zeros: } k = \\pm\\pi/a', K.X(3.5), K.Y(1.35), { size: 22, color: c.gold, anchor: 'w' });
            g.md('w', 'a narrow function needs a wide range of wave numbers', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Here are the box and its transform, which peaks at k equals zero and ripples, crossing zero wherever k a is a nonzero multiple of pi.',
          'Narrow the box, and its transform spreads out. The first zeros, at plus and minus pi over a, move outward.',
          'Widen the box, and the transform squeezes in toward zero.',
          'In words: a narrow function needs a wide range of wave numbers, and a wide function needs only a narrow range.'
        ],
        hold: 1.2,
        ask: { q: 'A box of half-width $a$ has its first zeros at $k = \\pm\\pi/a$. Make the box three times wider. Where are the first zeros now?', choices: ['$\\pm 3\\pi/a$', '$\\pm\\pi/(3a)$', '$\\pm\\pi/a$, unchanged', '$\\pm 9\\pi/a$'], answer: 1, explain: 'The new half-width is $3a$, so the zeros sit at $k = \\pm\\pi/(3a)$: the transform is three times narrower. Widths in $x$ and in $k$ move in opposite directions.' }
      },
      {
        section: 'A Gaussian',
        show: {
          type: 'eq', title: 'Transforming a Gaussian: the setup', size: 'sm',
          lines: [
            { tex: 'f(x) = e^{-x^2/4\\sigma^2}, \\qquad \\abs{f(x)}^2 = e^{-x^2/2\\sigma^2}', note: '$\\abs{f}^2$ is a bell curve with standard deviation $\\sigma$ (Lesson M2.4)', at: 0 },
            { tex: 'I(k) = \\int_{-\\infty}^{\\infty} e^{-x^2/4\\sigma^2}\\,e^{-ikx}\\,\\dd x, \\qquad \\phi(k) = \\frac{I(k)}{\\sqrt{2\\pi}}', at: 1 },
            { tex: 'I(0) = \\int_{-\\infty}^{\\infty} e^{-x^2/4\\sigma^2}\\,\\dd x = \\sqrt{4\\pi\\sigma^2} = 2\\sigma\\sqrt{\\pi}', note: 'using $\\int e^{-\\alpha x^2}\\dd x = \\sqrt{\\pi/\\alpha}$ with $\\alpha = 1/4\\sigma^2$', at: 2 },
            { tex: "I'(k) = \\int_{-\\infty}^{\\infty} (-ix)\\,e^{-x^2/4\\sigma^2}\\,e^{-ikx}\\,\\dd x", note: 'differentiate under the integral with respect to $k$', at: 3 }
          ]
        },
        say: [
          'The most important transform in this course is the Gaussian’s. Let f be e to the minus x squared over four sigma squared; its square is the bell curve of Lesson M2.4, with standard deviation sigma.',
          'Call the integral I of k, so that phi of k is I of k over root two pi.',
          'At k equals zero it is a plain Gaussian integral, the square root of pi over alpha, with alpha equal to one over four sigma squared. So I of zero is two sigma root pi.',
          'For other k, a calculus trick: differentiate I with respect to k, under the integral sign, which brings down a factor of minus i x.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Transforming a Gaussian: an equation for $I(k)$', size: 'sm',
          lines: [
            { tex: 'x\\,e^{-x^2/4\\sigma^2} = -2\\sigma^2\\,\\dv{}{x}e^{-x^2/4\\sigma^2}', note: 'the chain rule, read backward', at: 0 },
            { tex: "I'(k) = 2i\\sigma^2\\int \\Big(\\dv{}{x}e^{-x^2/4\\sigma^2}\\Big)\\,e^{-ikx}\\,\\dd x = 2i\\sigma^2\\,(ik)\\,I(k)", note: 'integrate by parts: its minus sign turns $-ik$ into $+ik$; the boundary terms vanish', at: 1 },
            { tex: "I'(k) = -2\\sigma^2k\\,I(k)", note: 'since $i \\cdot i = -1$', at: 2 },
            { tex: 'I(k) = I(0)\\,e^{-\\sigma^2k^2}', note: 'the first-order equation of Lesson M4.1', at: 3 },
            { tex: '\\phi(k) = \\frac{2\\sigma\\sqrt{\\pi}}{\\sqrt{2\\pi}}\\,e^{-\\sigma^2k^2} = \\sqrt{2}\\,\\sigma\\,e^{-\\sigma^2k^2}', at: 4, box: true }
          ]
        },
        say: [
          'By the chain rule, x times the Gaussian is minus two sigma squared times the derivative of the Gaussian.',
          'Integrate by parts, moving the derivative onto e to the minus i k x. That brings down minus i k, and the parts formula flips its sign. The boundary terms vanish, since the Gaussian dies away.',
          'Collecting the factors, I prime equals minus two sigma squared k, times I.',
          'This first-order equation, like those of Lesson M4.1, has the solution I of zero times e to the minus sigma squared k squared.',
          'Divide by root two pi. The transform of a Gaussian is another Gaussian: root two sigma, times e to the minus sigma squared k squared.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A Gaussian and its transform',
          draw(g, s) {
            const c = g.c, a1 = g.alpha(s, 1);
            let sg = 1;
            if (s.cue >= 1) { const t = since(s, 1); sg = 1 + 0.55 * Math.sin(0.9 * t) * g.ease(t / 1.2); }
            const sk = 1 / (2 * sg);
            const X = g.frame(110, 200, 1060, 150, [-6, 6], [0, 1.12]);
            const K = g.frame(110, 445, 1060, 150, [-4, 4], [0, 1.12]);
            g.grid(X, { yticks: [0], ylabels: false, xticks: [-6, -4, -2, 0, 2, 4, 6] });
            g.grid(K, { yticks: [0], ylabels: false, xticks: [-4, -2, 0, 2, 4] });
            g.fn(X, x => Math.exp(-x * x / (2 * sg * sg)), { color: c.purple, width: 3, fill: true, fillAlpha: 0.22, n: 700 });
            g.fn(K, k => Math.exp(-2 * sg * sg * k * k), { color: c.sky, width: 3, fill: true, fillAlpha: 0.22, n: 700 });
            const yb = X.Y(Math.exp(-0.5)), yk = K.Y(Math.exp(-0.5));
            g.line(X.X(-sg), yb, X.X(sg), yb, { color: c.fg, width: 2.5 });
            g.line(K.X(-sk), yk, K.X(sk), yk, { color: c.fg, width: 2.5 });
            g.text('|f(x)|²   width σx = σ', X.x, X.y - 16, { font: 'mono', size: 17, color: c.purple });
            g.text('|φ(k)|²   width σk = 1/(2σ)', K.x, K.y - 16, { font: 'mono', size: 17, color: c.sky });
            g.text('heights scaled to the same peak', K.x, K.y + K.h + 44, { font: 'mono', size: 15, color: c.fg3 });
            chips(g, [['σx', sg.toFixed(2), c.purple], ['σk', sk.toFixed(2), c.sky], ['σx · σk', (sg * sk).toFixed(3), c.gold]], 1170, 112, g.alpha(s, 2));
          }
        },
        say: [
          'Here is the pair. The square of f has standard deviation sigma, and the square of phi, a bell curve in k, has standard deviation one over two sigma.',
          'As sigma changes, one width grows exactly as the other shrinks.',
          'So their product never changes. Sigma x times sigma k equals one half, for every Gaussian.',
          'Every other shape does worse, as Lesson 1.11 shows, and Lesson 1.12 turns this into the uncertainty principle.'
        ],
        hold: 1.5
      },
      {
        section: 'Plancherel’s theorem',
        show: {
          type: 'eq', title: 'The transform preserves length', size: 'sm',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} \\abs{f(x)}^2\\,\\dd x = \\int_{-\\infty}^{\\infty} \\abs{\\phi(k)}^2\\,\\dd k', note: 'Plancherel’s theorem', at: 1, box: true, size: 36 },
            { tex: '\\int e^{-x^2/2\\sigma^2}\\,\\dd x = \\sigma\\sqrt{2\\pi} \\quad\\text{and}\\quad \\int 2\\sigma^2\\,e^{-2\\sigma^2k^2}\\,\\dd k = \\sigma\\sqrt{2\\pi}', note: 'a check with the Gaussian pair', at: 2 },
            { tex: 'f \\text{ normalized} \\quad\\Longleftrightarrow\\quad \\phi \\text{ normalized}', at: 3 },
            { tex: '\\int_{-\\infty}^{\\infty} f^*(x)\\,g(x)\\,\\dd x = \\int_{-\\infty}^{\\infty} \\phi_f^*(k)\\,\\phi_g(k)\\,\\dd k', note: 'for two functions: inner products are preserved too', at: 4 }
          ]
        },
        say: [
          'One last fact, stated here and proved in a problem of the next lesson.',
          'Plancherel’s theorem says the transform preserves length: the integral of the squared size of f over x equals that of phi over k. It is Pythagoras again.',
          'Our Gaussian obeys it. Both integrals come out to sigma times root two pi.',
          'So if f is normalized, so is phi, and a particle can be described as well by phi of k as by f of x.',
          'The same holds for two functions f and g. The integral of f star times g equals the integral of their transforms, phi f star times phi g. Lesson 1.12 uses this form.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'On the whole line, functions are built from the waves $e^{ikx}$, one for every real $k$.',
            'The transform pair: $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f\\,e^{-ikx}\\,\\dd x$ and $f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int \\phi\\,e^{ikx}\\,\\dd k$.',
            'A box of half-width $a$ has $\\phi = \\sqrt{2/\\pi}\\,\\sin(ka)/k$. A Gaussian has a Gaussian transform, with $\\sigma_x\\sigma_k = \\tfrac12$.',
            'Plancherel: $\\int\\abs{f}^2\\,\\dd x = \\int\\abs{\\phi}^2\\,\\dd k$.'
          ]
        },
        say: [
          'To recap.',
          'On the whole line, functions are built from the waves e to the i k x, one for each wave number.',
          'The transform says how much of each wave a function contains, and the inverse adds them back up, with one over root two pi each way.',
          'A narrow box has a wide transform, and a Gaussian transforms into a Gaussian, with sigma x times sigma k equal to one half.',
          'And the transform preserves length. Next comes the extreme case: a spike of zero width, the delta function.'
        ]
      }
    ],
    explore: [
      {
        sim: 'm5Transform', title: 'A function and its Fourier transform',
        config: { shape: 'box', w: 1 },
        intro: 'Choose a shape $s(x)$ and its width $w$. The top panel shows $f(x) = e^{ik_0x}\\,s(x - x_0)$, and the bottom panel its transform $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,e^{-ikx}\\,\\dd x$, computed from exact formulas. Real parts are purple, imaginary parts teal, and sizes gray. The readouts give the widths $\\sigma_x$ and $\\sigma_k$ of $\\abs{f}^2$ and $\\abs{\\phi}^2$, and both sides of Plancherel’s theorem.',
        tasks: [
          'With the **box**, set $w = 1.5$. Predict where $\\phi$ first crosses zero, then read it off the plot. Check that the two Plancherel readouts agree. Why does the box report $\\sigma_k = \\infty$? (Look at how slowly the ripples of $\\abs{\\phi}^2$ die away.)',
          'Choose the **Gaussian**. Predict $\\sigma_k$ for $w = 0.5$ and for $w = 2$, then check, and confirm that $\\sigma_x\\sigma_k$ never changes. Try the **tent**: can it beat $0.5$?',
          'With the Gaussian, set the shift $x_0 = 3$. Predict what happens to the gray curve $\\abs{\\phi}$, and to the real and imaginary parts of $\\phi$. Then check.',
          'Set $x_0 = 0$ and raise $k_0$ to $4$. Predict where $\\phi$ is now centered, and whether $\\sigma_k$ changes.',
          'Choose **two Gaussians** with $w = 0.5$ and raise the separation $d$. Predict where the first zero of $\\phi$ lands for $d = 2$, using $\\phi \\propto \\cos(kd)$, then check.'
        ]
      },
      {
        sim: 'fourier', title: 'A packet from a finite set of waves',
        config: { mode: 'packet', k0: 4, sigmaK: 1, count: 15 },
        intro: 'Waves with wave numbers near $k_0$ are added with Gaussian amplitudes of spread $\\sigma_k$ (top), and their sum is drawn below. With only a few waves the sum is a Fourier series and repeats; with many it becomes a single packet. Ignore the motion toggle for now; it belongs to Lesson 2.13.',
        tasks: [
          'With 15 waves, read the repeat distance in the message on the plot. The 15 waves span $9\\sigma_k$, so their spacing is $\\Delta k = 9\\sigma_k/14$. Predict the repeat distance $2\\pi/\\Delta k$ for $\\sigma_k = 1$, then compare.',
          'Raise the number of waves until the repeats leave the window. Has the packet itself changed shape?',
          'Set $\\sigma_k = 0.5$ and then $\\sigma_k = 2$. Predict $\\sigma_x$ each time from $\\sigma_x\\sigma_k = \\tfrac12$, then read it.'
        ]
      }
    ],
    examples: [
      {
        title: 'Shifting and modulating a Gaussian',
        prompt: 'Let $f(x) = e^{-x^2/4}$, whose transform is $\\phi(k) = \\sqrt2\\,e^{-k^2}$ (the lecture’s result with $\\sigma = 1$). Find the transform of $g(x) = e^{ik_0x}\\,f(x - x_0)$, and compare $\\abs{\\phi_g}$ with $\\abs{\\phi}$.',
        steps: [
          '**Write the definition.** $\\phi_g(k) = \\dfrac{1}{\\sqrt{2\\pi}}\\displaystyle\\int e^{ik_0x}\\,f(x - x_0)\\,e^{-ikx}\\,\\dd x = \\dfrac{1}{\\sqrt{2\\pi}}\\int f(x - x_0)\\,e^{-i(k - k_0)x}\\,\\dd x$, combining the two exponentials.',
          '**Substitute $u = x - x_0$.** Then $x = u + x_0$ and $\\dd x = \\dd u$, and the limits stay $\\pm\\infty$: $\\phi_g(k) = \\dfrac{1}{\\sqrt{2\\pi}}\\displaystyle\\int f(u)\\,e^{-i(k - k_0)(u + x_0)}\\,\\dd u$.',
          '**Pull out the constant phase.** The factor $e^{-i(k - k_0)x_0}$ does not depend on $u$, so $\\phi_g(k) = e^{-i(k - k_0)x_0}\\,\\phi(k - k_0)$.',
          '**Insert the Gaussian.** $\\phi_g(k) = \\sqrt2\\,e^{-(k - k_0)^2}\\,e^{-i(k - k_0)x_0}$.',
          '**Read off the size.** The phase factor has size one, so $\\abs{\\phi_g(k)} = \\sqrt2\\,e^{-(k - k_0)^2}$: the same bell curve, now centered on $k_0$. The shift $x_0$ changes only the phase of $\\phi_g$, which winds faster as $\\abs{x_0}$ grows.',
          '**Check.** With $x_0 = 0$ and $k_0 = 0$ the formula returns $\\phi_g = \\phi$, as it must.'
        ],
        takeaway: 'Multiplying by $e^{ik_0x}$ slides the transform to $k_0$. Sliding $f$ by $x_0$ multiplies the transform by a phase. Neither changes the widths.'
      },
      {
        title: 'A square doublet',
        prompt: 'Find the transform of the doublet $f(x) = 1$ for $0 < x < a$, $f(x) = -1$ for $-a < x < 0$, and $f(x) = 0$ elsewhere. Check its value at $k = 0$.',
        steps: [
          '**Split the integral.** $\\phi(k) = \\dfrac{1}{\\sqrt{2\\pi}}\\Big[\\displaystyle\\int_0^a e^{-ikx}\\,\\dd x - \\int_{-a}^0 e^{-ikx}\\,\\dd x\\Big]$.',
          '**First piece.** $\\displaystyle\\int_0^a e^{-ikx}\\,\\dd x = \\Big[\\frac{e^{-ikx}}{-ik}\\Big]_0^a = \\frac{1 - e^{-ika}}{ik}$.',
          '**Second piece.** $\\displaystyle\\int_{-a}^0 e^{-ikx}\\,\\dd x = \\Big[\\frac{e^{-ikx}}{-ik}\\Big]_{-a}^0 = \\frac{e^{ika} - 1}{ik}$.',
          '**Subtract.** $\\phi(k) = \\dfrac{1}{\\sqrt{2\\pi}}\\cdot\\dfrac{2 - e^{ika} - e^{-ika}}{ik} = \\dfrac{1}{\\sqrt{2\\pi}}\\cdot\\dfrac{2 - 2\\cos ka}{ik}$, using $e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$.',
          '**Tidy.** With $1/i = -i$ and $1 - \\cos\\theta = 2\\sin^2(\\theta/2)$, $\\phi(k) = -i\\,\\dfrac{4}{\\sqrt{2\\pi}}\\,\\dfrac{\\sin^2(ka/2)}{k}$: purely imaginary.',
          '**Check at $k = 0$.** For small $k$, $\\sin^2(ka/2)/k \\approx (ka/2)^2/k \\to 0$, so $\\phi(0) = 0$. That agrees with $\\phi(0) = \\frac{1}{\\sqrt{2\\pi}}\\int f\\,\\dd x$, because the doublet’s total area is zero.'
        ],
        takeaway: 'A real, odd function has a purely imaginary transform, and $\\phi(0)$ is always the total area of $f$ divided by $\\sqrt{2\\pi}$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'The value at zero', prompt: 'A function $f$ is a triangle: zero outside $[-1, 3]$, rising to a peak of height $2$ and falling back. What is $\\phi(0)$?', answer: 1.595769, hints: ['Set $k = 0$ in the transform: $\\phi(0) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,\\dd x$.', 'The area of a triangle is half its base times its height.'], solution: 'At $k = 0$, $e^{-ikx} = 1$, so $\\phi(0) = \\frac{1}{\\sqrt{2\\pi}}\\int f\\,\\dd x$. The triangle has base $4$ and height $2$, so its area is $4$, and $\\phi(0) = 4/\\sqrt{2\\pi} \\approx 1.596$. Where the peak sits does not matter.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Gaussian widths', prompt: 'For the Gaussian $f(x) = e^{-x^2/4\\sigma^2}$ with $\\sigma = 0.4$, what is the width $\\sigma_k$ of $\\abs{\\phi(k)}^2$?', answer: 1.25, hints: ['For every Gaussian, $\\sigma_x\\sigma_k = \\tfrac12$ with $\\sigma_x = \\sigma$.'], solution: '$\\sigma_k = \\dfrac{1}{2\\sigma} = \\dfrac{1}{0.8} = 1.25$. The narrower the Gaussian in $x$, the wider its transform.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Zeros of a box', prompt: 'A box equals $1$ for $\\abs{x} < 0.25$ and $0$ elsewhere. What is the smallest positive $k$ at which $\\phi(k) = 0$?', answer: 12.56637, hints: ['$\\phi(k) = \\sqrt{2/\\pi}\\,\\sin(ka)/k$ with half-width $a$. It vanishes where $\\sin(ka) = 0$ with $k \\ne 0$.'], solution: 'The half-width is $a = 0.25$, so the first zero is at $ka = \\pi$, that is $k = \\pi/0.25 = 4\\pi \\approx 12.57$. At $k = 0$ itself, $\\sin(ka)/k \\to a$, so $\\phi(0) = a\\sqrt{2/\\pi}$ is not zero.' },
      { id: 'p4', level: 1, type: 'expr', tag: 'Its own transform', prompt: 'Find the transform of $f(x) = e^{-x^2/2}$. Enter $\\phi(k)$ in terms of `k`.', answer: 'exp(-k^2/2)', vars: { k: [0.1, 3] }, placeholder: 'exp(...)', hints: ['Match $e^{-x^2/2}$ to $e^{-x^2/4\\sigma^2}$: you need $4\\sigma^2 = 2$.', 'Then use $\\phi(k) = \\sqrt2\\,\\sigma\\,e^{-\\sigma^2k^2}$.'], solution: '$4\\sigma^2 = 2$ gives $\\sigma = 1/\\sqrt2$. Then $\\sqrt2\\,\\sigma = 1$ and $\\sigma^2 = \\tfrac12$, so $\\phi(k) = e^{-k^2/2}$. This Gaussian is its own transform, with $\\sigma_x = \\sigma_k = 1/\\sqrt2$.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'Properties', prompt: 'Which statements about the Fourier transform are true? Select all that apply.', choices: ['If $f$ is real and even, then $\\phi$ is real and even.', 'Shifting $f$ to $f(x - x_0)$ changes $\\abs{\\phi(k)}$.', 'Multiplying $f$ by $e^{ik_0x}$ shifts the transform to $\\phi(k - k_0)$.', 'Making a Gaussian twice as wide makes its transform twice as wide.', '$\\phi(0)$ is the total area under $f$, divided by $\\sqrt{2\\pi}$.'], answer: [0, 2, 4], hints: ['For an even $f$, pair $e^{-ikx}$ with $e^{ikx}$: the sine parts cancel.', 'Use the shift and modulation rules from the first worked example.'], solution: 'For real, even $f$, $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)(\\cos kx - i\\sin kx)\\,\\dd x$ and the odd sine part integrates to zero, leaving a real, even function of $k$. A shift multiplies $\\phi$ by $e^{-ikx_0}$, a phase of size one, so $\\abs{\\phi}$ is unchanged. Multiplying by $e^{ik_0x}$ gives $\\phi(k - k_0)$. A Gaussian twice as wide has a transform half as wide. And $\\phi(0) = \\frac{1}{\\sqrt{2\\pi}}\\int f\\,\\dd x$.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'A one-sided box', prompt: 'Let $f(x) = 1$ for $0 < x < \\pi$ and $0$ elsewhere. Compute $\\phi(1)$. Give it as $a + bi$, to three decimal places.', answer: '-0.797885i', form: 'any', tol: 0.002, hints: ['$\\phi(1) = \\frac{1}{\\sqrt{2\\pi}}\\int_0^\\pi e^{-ix}\\,\\dd x$.', 'The antiderivative of $e^{-ix}$ is $i\\,e^{-ix}$, and $e^{-i\\pi} = -1$.'], solution: '$\\phi(1) = \\frac{1}{\\sqrt{2\\pi}}\\big[i\\,e^{-ix}\\big]_0^\\pi = \\frac{1}{\\sqrt{2\\pi}}\\,i\\,(e^{-i\\pi} - 1) = \\frac{-2i}{\\sqrt{2\\pi}} \\approx -0.798i$. Check with the shift rule: this box is the box of half-width $\\pi/2$ moved to the right by $\\pi/2$, so $\\phi(k) = e^{-ik\\pi/2}\\sqrt{2/\\pi}\\,\\sin(k\\pi/2)/k$, and at $k = 1$ that is $(-i)\\sqrt{2/\\pi} = -0.798i$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Plancherel at work', prompt: 'Use Plancherel’s theorem for two functions, with $f$ the box of half-width $a = 1$ and $g(x) = e^{-x^2/2}$ (whose transform is $e^{-k^2/2}$), to evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} \\frac{\\sin k}{k}\\,e^{-k^2/2}\\,\\dd k$. You may use the fact from Lesson M2.4 that a bell curve holds $68.27\\%$ of its area within one standard deviation of its center.', answer: 2.144732, tol: 0.005, hints: ['In $x$, $\\int f^*g\\,\\dd x = \\int_{-1}^{1} e^{-x^2/2}\\,\\dd x$: the area of a bell curve with $\\sigma = 1$, within one standard deviation of its center.', 'That bell curve has total area $\\sqrt{2\\pi}$, so the $x$ integral is $0.6827\\sqrt{2\\pi}$. In $k$, $\\int \\phi_f^*\\phi_g\\,\\dd k = \\sqrt{2/\\pi}\\int \\frac{\\sin k}{k}\\,e^{-k^2/2}\\,\\dd k$.'], solution: 'Both transforms are real: $\\phi_f = \\sqrt{2/\\pi}\\,\\sin k/k$ and $\\phi_g = e^{-k^2/2}$. In $x$, $\\int f^*g\\,\\dd x = \\int_{-1}^{1} e^{-x^2/2}\\,\\dd x = 0.6827\\sqrt{2\\pi} = 1.711$, because $e^{-x^2/2}$ is a bell curve with $\\sigma = 1$ and total area $\\sqrt{2\\pi}$. Plancherel says this equals $\\sqrt{2/\\pi}\\int \\frac{\\sin k}{k}\\,e^{-k^2/2}\\,\\dd k$, so the integral is $1.711\\big/\\sqrt{2/\\pi} = 0.6827\\,\\pi \\approx 2.145$. A direct attack in $k$ is hard; in $x$ it is a familiar area.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Fringes in k', prompt: 'Two Gaussian lumps sit at $\\pm d$: $f(x) = e^{-(x - d)^2/2} + e^{-(x + d)^2/2}$, with $d = 2$. What is the smallest positive $k$ at which $\\phi(k) = 0$?', answer: 0.785398, hints: ['Each lump is the self-transforming Gaussian $e^{-x^2/2}$ shifted by $\\pm d$.', 'A shift by $x_0$ multiplies the transform by $e^{-ikx_0}$, and $e^{-ikd} + e^{ikd} = 2\\cos kd$.'], solution: 'The transform of $e^{-x^2/2}$ is $e^{-k^2/2}$. Shifting by $+d$ and $-d$ multiplies it by $e^{-ikd}$ and $e^{ikd}$, so $\\phi(k) = 2\\cos(kd)\\,e^{-k^2/2}$. The Gaussian factor never vanishes, so the zeros are those of $\\cos(kd)$, the first at $kd = \\pi/2$: $k = \\pi/4 \\approx 0.785$. Two lumps a distance $2d$ apart produce fringes in $k$ spaced by $\\pi/d$, the same arithmetic as a two-slit interference pattern.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The derivative rule', prompt: 'Show that if $f$ and $f\'$ vanish at $\\pm\\infty$ and $f$ has transform $\\phi(k)$, then $f\'$ has transform $ik\\,\\phi(k)$. Then find the transform of $f\'\'$.', hints: ['Write the transform of $f\'$ and integrate by parts, moving the derivative onto $e^{-ikx}$.', 'The boundary term is $\\big[f\\,e^{-ikx}\\big]_{-\\infty}^{\\infty}$.'], solution: 'The transform of $f\'$ is $\\frac{1}{\\sqrt{2\\pi}}\\int f\'(x)\\,e^{-ikx}\\,\\dd x = \\frac{1}{\\sqrt{2\\pi}}\\Big(\\big[f\\,e^{-ikx}\\big]_{-\\infty}^{\\infty} - \\int f(x)\\,(-ik)\\,e^{-ikx}\\,\\dd x\\Big)$. The boundary term vanishes because $f \\to 0$, leaving $ik\\cdot\\frac{1}{\\sqrt{2\\pi}}\\int f\\,e^{-ikx}\\,\\dd x = ik\\,\\phi(k)$. Applying the rule to $f\'$ (which vanishes at infinity too) gives the transform of $f\'\'$: $(ik)^2\\phi(k) = -k^2\\phi(k)$. So differentiating in $x$ is multiplying by $ik$ in $k$, which is why the operator $-i\\,\\dd/\\dd x$ acts as multiplication by $k$, a fact Lesson 1.12 uses for momentum.' }
    ],
    keyIdeas: [
      'On the whole real line there are no allowed wave numbers to pick from: every real $k$ appears, and Fourier sums become integrals over $k$.',
      'The transform pair, in this course’s convention: $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,e^{-ikx}\\,\\dd x$ and $f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int \\phi(k)\\,e^{ikx}\\,\\dd k$. $\\phi(k)$ measures how much of the wave $e^{ikx}$ is in $f$.',
      'A box of half-width $a$ transforms into $\\sqrt{2/\\pi}\\,\\sin(ka)/k$: narrowing the box widens the transform.',
      'A Gaussian transforms into a Gaussian: $e^{-x^2/4\\sigma^2} \\to \\sqrt2\\,\\sigma\\,e^{-\\sigma^2k^2}$, so $\\sigma_x\\sigma_k = \\tfrac12$ for every Gaussian.',
      'Plancherel’s theorem, $\\int\\abs{f}^2\\,\\dd x = \\int\\abs{\\phi}^2\\,\\dd k$, says the transform preserves length. More generally it preserves inner products: $\\int f^*g\\,\\dd x = \\int\\phi_f^*\\phi_g\\,\\dd k$.'
    ],
    equations: [
      { label: 'Fourier transform', tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty} f(x)\\,e^{-ikx}\\,\\dd x' },
      { label: 'Inverse transform', tex: 'f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty} \\phi(k)\\,e^{ikx}\\,\\dd k' },
      { label: 'Box', tex: '\\abs{x} < a: \\ f = 1 \\quad\\longrightarrow\\quad \\phi(k) = \\sqrt{\\frac{2}{\\pi}}\\,\\frac{\\sin ka}{k}' },
      { label: 'Gaussian', tex: 'e^{-x^2/4\\sigma^2} \\quad\\longrightarrow\\quad \\sqrt{2}\\,\\sigma\\,e^{-\\sigma^2k^2}, \\qquad \\sigma_x\\sigma_k = \\tfrac12' },
      { label: 'Plancherel', tex: '\\int\\abs{f(x)}^2\\,\\dd x = \\int\\abs{\\phi(k)}^2\\,\\dd k' },
      { label: 'Plancherel, for two functions', tex: '\\int f^*(x)\\,g(x)\\,\\dd x = \\int \\phi_f^*(k)\\,\\phi_g(k)\\,\\dd k' }
    ],
    terms: [
      { term: 'Wave number', def: 'The number $k$ in $e^{ikx}$: the wave repeats every $2\\pi/k$, so larger $k$ means shorter waves.' },
      { term: 'Fourier transform', def: 'The function $\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f(x)\\,e^{-ikx}\\,\\dd x$, giving the amount of each wave number in $f$.' },
      { term: 'Inverse Fourier transform', def: 'The rebuilding formula $f(x) = \\frac{1}{\\sqrt{2\\pi}}\\int\\phi(k)\\,e^{ikx}\\,\\dd k$.' },
      { term: 'Wave packet', def: 'A localized function built from waves with a spread of wave numbers.' },
      { term: 'Plancherel’s theorem', def: 'The statement $\\int\\abs{f}^2\\,\\dd x = \\int\\abs{\\phi}^2\\,\\dd k$: the Fourier transform preserves length. For two functions it reads $\\int f^*g\\,\\dd x = \\int\\phi_f^*\\phi_g\\,\\dd k$.' }
    ],
    further: [
      'Lesson M5.4 meets the most extreme transform pair, a spike and a constant, and uses it to prove Plancherel’s theorem.',
      'Lessons 1.11 and 2.12 build wave packets for a free particle with exactly this transform pair, and Lesson 3.7 reads $\\abs{\\phi}^2$ as a probability density for momentum.'
    ]
  });

  // =====================================================================================
  // M5.4  The delta function and Gaussian integrals
  // =====================================================================================
  const SIFT_F = x => 1.2 + 0.7 * Math.sin(1.4 * x + 0.3) - 0.15 * x;
  const SIFT_FI = x => 1.2 * x - 0.5 * Math.cos(1.4 * x + 0.3) - 0.075 * x * x; // an antiderivative of SIFT_F
  const CORNER = x => 0.6 + 0.4 * Math.sin(x) + 0.5 * Math.abs(x - 1.5);       // y'' = −0.4 sin x + δ(x − 1.5)

  QM.lesson({
    id: 'm5l4',
    title: 'The delta function and Gaussian integrals',
    hook: 'An infinitely narrow spike with unit area, and the integrals that keep appearing.',
    objectives: [
      'Describe the delta function as a limit of ever narrower spikes of unit area, and evaluate integrals with the sifting property $\\int f(x)\\,\\delta(x - a)\\,\\dd x = f(a)$.',
      'Explain why $\\delta(x) = \\frac{1}{2\\pi}\\int e^{ikx}\\,\\dd k$: a spike contains every wave number equally.',
      'Integrate a differential equation across a spike to find the jump in the slope.',
      'Complete the square to evaluate $\\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x$, and use a table of Gaussian integrals.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M5.4', title: 'The delta function and Gaussian integrals', sub: 'A spike with zero width and unit area, and the integrals that keep appearing', size: 112 },
        say: ['This lesson builds two tools that the rest of the course uses constantly.', 'The first is the delta function, a spike so narrow it lives at a single point. The second is a family of Gaussian integrals.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Spikes that narrow but keep unit area', 'The sifting property: a spike picks out one value', 'A spike built from every wave', 'Integrating across a spike', 'Gaussian integrals: completing the square, and a table'] },
        say: ['Here is the plan.', 'We squeeze a spike while keeping its area fixed.', 'We see how such a spike picks out a single value of a function.', 'We build the same spike by adding up every wave.', 'We learn the one move for a spike inside a differential equation.', 'Then we turn to Gaussian integrals: completing the square, and a table for later.'],
        hold: 1
      },
      {
        section: 'Narrow spikes',
        show: {
          type: 'canvas', title: 'A spike that narrows, with area one',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 180, 700, 400, [-1.5, 1.5], [0, 6.2]);
            g.grid(F, { yticks: [0, 2, 4, 6], xticks: [-1, -0.5, 0, 0.5, 1] });
            let e = 0.5;
            if (s.cue === 1) e = 0.5 * Math.pow(0.1, g.U.easeInOut(s.cueT / 4.0));
            if (s.cue >= 2) e = 0.05;
            const hgt = 1 / e, top = Math.min(hgt, 6.0), boxA = s.cue >= 3 ? 1 - 0.6 * g.alpha(s, 3) : 1;
            g.rect(F.X(-e / 2), F.Y(top), F.X(e / 2) - F.X(-e / 2), F.Y(0) - F.Y(top), { fill: c.purple, alpha: 0.3 * boxA });
            g.poly([[F.X(-e / 2), F.Y(0)], [F.X(-e / 2), F.Y(top)], [F.X(e / 2), F.Y(top)], [F.X(e / 2), F.Y(0)]], { color: c.purple, width: 2.5, alpha: boxA });
            if (hgt > 6) g.arrow(F.X(0), F.Y(5.6), F.X(0), F.Y(6.15), { color: c.purple, width: 3, head: 14, alpha: boxA });
            g.tex('dl', '\\delta(x)', F.X(0) + 30, F.Y(5.7), { size: 30, color: c.purple, anchor: 'w', alpha: g.alpha(s, 2) });
            if (s.cue >= 3) {
              const u = g.U.easeInOut(since(s, 3) / 3.5), sg = 0.3 * Math.pow(0.04 / 0.3, u), a3 = g.alpha(s, 3);
              g.fn(F, x => Math.min(6.15, Math.exp(-x * x / (2 * sg * sg)) / (sg * Math.sqrt(TAU))), { color: c.gold, width: 3, n: 1600, alpha: a3 });
            }
            const X0 = 930, rows = [['WIDTH  ε', e.toFixed(3)], ['HEIGHT  1/ε', hgt.toFixed(1)], ['AREA', '1.000']];
            rows.forEach(([l, v], i) => { g.text(l, X0, 230 + 90 * i, { font: 'mono', size: 15, color: c.fg3 }); g.text(v, X0, 262 + 90 * i, { font: 'mono', size: 30, color: i === 2 ? c.gold : c.purple }); });
          }
        },
        say: [
          'Picture a tall, narrow box centered on zero, with width epsilon and height one over epsilon. Its area, width times height, is one.',
          'Now shrink epsilon. The box gets narrower and taller, but its area stays exactly one.',
          'In the limit no ordinary function is left: zero everywhere except at one point, where it is infinite, yet with area one. This limiting object is the Dirac delta function, delta of x.',
          'The shape does not matter. Narrowing Gaussians of unit area, in gold, lead to the same delta function.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Defined by what it does in an integral',
          lines: [
            { tex: '\\delta(x) = 0 \\ \\text{ for } x \\ne 0, \\qquad \\int_{-\\infty}^{\\infty} \\delta(x)\\,\\dd x = 1', note: 'the limit of spikes with unit area', at: 1 },
            { tex: '\\int_{-\\infty}^{\\infty} f(x)\\,\\delta(x)\\,\\dd x = f(0)', at: 2 },
            { tex: '\\int_{-\\infty}^{\\infty} f(x)\\,\\delta(x - a)\\,\\dd x = f(a)', note: 'the sifting property: a spike at $a$ picks out $f(a)$', at: 3, box: true }
          ]
        },
        say: [
          'The delta function is defined by what it does inside an integral.',
          'It is zero away from the origin, and its total integral is one.',
          'Multiply a smooth function f by delta of x and integrate. Only the value at zero survives, so the result is f of zero.',
          'Move the spike to the point a, and the integral picks out f of a. This is called the sifting property, and it is the delta function’s whole job.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Why the spike picks out one value',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 180, 760, 400, [-0.5, 3.5], [0, 2.6]), a = 1.8;
            let e = 1.2;
            if (s.cue === 1) e = 1.2 - 0.5 * g.U.easeInOut(s.cueT / 2.5);
            if (s.cue >= 2) e = 0.7 * Math.pow(0.03 / 0.7, g.U.easeInOut(since(s, 2) / 4.5));
            g.grid(F, { yticks: [0, 1, 2], xticks: [0, 1, 2, 3] });
            g.rect(F.X(a - e / 2), F.y, F.X(a + e / 2) - F.X(a - e / 2), F.h, { fill: c.purple, alpha: 0.22 });
            g.line(F.X(a - e / 2), F.y, F.X(a - e / 2), F.y + F.h, { color: c.purple, width: 2 });
            g.line(F.X(a + e / 2), F.y, F.X(a + e / 2), F.y + F.h, { color: c.purple, width: 2 });
            g.fn(F, SIFT_F, { color: c.teal, width: 3 });
            const avg = (SIFT_FI(a + e / 2) - SIFT_FI(a - e / 2)) / e, fa = SIFT_F(a), a1 = g.alpha(s, 1);
            g.line(F.X(a - e / 2), F.Y(avg), F.X(a + e / 2), F.Y(avg), { color: c.gold, width: 4, alpha: a1 });
            g.dot(F.X(a), F.Y(fa), { r: 7, color: c.gold });
            g.tex('fl', 'f(x)', F.X(0.1), F.Y(SIFT_F(0.1)) - 26, { size: 26, color: c.teal });
            g.text('a', F.X(a), F.y + F.h + 46, { font: 'mono', size: 20, color: c.gold, align: 'center' });
            g.md('sp', 'spike: width $\\varepsilon$, height $1/\\varepsilon$, off the top', F.X(a), F.y - 14, { size: 20, color: c.purple, anchor: 's' });
            const X0 = 950;
            g.text('WIDTH  ε', X0, 230, { font: 'mono', size: 15, color: c.fg3 });
            g.text(e.toFixed(3), X0, 262, { font: 'mono', size: 30, color: c.purple });
            g.text('AVERAGE OF f OVER THE SPIKE', X0, 330, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            g.text(avg.toFixed(4), X0, 362, { font: 'mono', size: 30, color: c.gold, alpha: a1 });
            g.text('f(a)', X0, 430, { font: 'mono', size: 15, color: c.fg3 });
            g.text(fa.toFixed(4), X0, 462, { font: 'mono', size: 30, color: c.fg });
          }
        },
        say: [
          'Here is why it works. The teal curve is a smooth function f, and the purple band is a spike of width epsilon centered at the point a.',
          'Because the spike has height one over epsilon, the integral of f times the spike is the average of f over the band, marked in gold.',
          'As the band narrows, f barely changes across it, so the average closes in on f of a, as the readouts show.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Sifting, four times', size: 'sm',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} (5 - x^2)\\,\\delta(x - 2)\\,\\dd x = 5 - 2^2 = 1', at: 0 },
            { tex: '\\int_{-\\infty}^{\\infty} \\cos 2x\\;\\delta\\big(x - \\tfrac{\\pi}{3}\\big)\\,\\dd x = \\cos\\tfrac{2\\pi}{3} = -\\tfrac12', at: 1 },
            { tex: '\\int_{-1}^{1} e^{x}\\,\\delta(x + 3)\\,\\dd x = 0', note: 'the spike sits at $x = -3$, outside the range of integration', at: 2 },
            { tex: '\\int_{-\\infty}^{\\infty} \\delta(2x)\\,\\dd x = \\int_{-\\infty}^{\\infty} \\delta(u)\\,\\frac{\\dd u}{2} = \\frac12', note: 'substitute $u = 2x$: squeezing the argument halves the area', at: 3 }
          ]
        },
        say: [
          'Four quick examples. The integral of five minus x squared, times delta of x minus two, picks out the value at two: five minus four, which is one.',
          'The integral of cosine two x, times delta of x minus pi over three, gives cosine of two pi over three, which is minus one half.',
          'Watch the limits. Delta of x plus three is a spike at minus three. Integrating from minus one to one misses it entirely, so the integral is zero.',
          'And delta of two x is not delta of x. Substitute u equals two x, so d x is d u over two, and the integral is one half.'
        ],
        ask: { q: 'What is $\\int_{-\\infty}^{\\infty} (x^2 + 4x)\\,\\delta(x + 1)\\,\\dd x$?', choices: ['$5$', '$-3$', '$0$', '$3$'], answer: 1, explain: '$\\delta(x + 1) = \\delta\\big(x - (-1)\\big)$ is a spike at $x = -1$, so the integral picks out $(-1)^2 + 4(-1) = 1 - 4 = -3$. Evaluating at $x = +1$ instead gives $5$, the most common slip. The sign inside tells you where the spike sits: $\\delta(x - a)$ sits at $x = a$.' }
      },
      {
        section: 'A spike built from waves',
        show: {
          type: 'canvas', title: 'Adding up waves makes a spike',
          draw(g, s) {
            // y reaches down to −2.4: the deepest dip of sin(Kx)/πx is about −0.22 K/π, which is −2.1 at K = 30
            const c = g.c, F = g.frame(110, 210, 1060, 370, [-4, 4], [-2.4, 10.3]);
            g.grid(F, { yticks: [0, 5, 10], xticks: [-4, -3, -2, -1, 0, 1, 2, 3, 4] });
            let K = 2;
            if (s.cue === 1) K = 2 + 3 * g.U.easeInOut(s.cueT / 3);
            if (s.cue === 2) K = 5 + 25 * g.U.easeInOut(s.cueT / 5);
            if (s.cue >= 3) K = 30;
            g.fn(F, x => (Math.abs(x) < 1e-9 ? K / PI : Math.sin(K * x) / (PI * x)), { color: c.purple, width: 2.5, n: 2400 });
            g.tex('form', '\\frac{1}{2\\pi}\\int_{-K}^{K} e^{ikx}\\,\\dd k = \\frac{1}{2\\pi}\\cdot\\dfrac{e^{iKx} - e^{-iKx}}{ix} = \\dfrac{\\sin Kx}{\\pi x}', 880, 158, { size: 26, alpha: g.alpha(s, 1) });
            g.text('K = ' + K.toFixed(1) + '     peak K/π = ' + (K / PI).toFixed(2) + '     area 1', F.x, F.y - 14, { font: 'mono', size: 18, color: c.fg2 });
            g.tex('lim', 'K \\to \\infty: \\quad \\delta(x)', F.X(2.4), F.Y(7.5), { size: 32, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'The delta function also appears when you add up waves.',
          'Add the waves e to the i k x for every wave number from minus K to K, with equal weights, and divide by two pi. The result is sine K x over pi x.',
          'As K grows, the waves still agree at x equals zero, where the sum climbs to K over pi. Elsewhere it oscillates faster and faster, so against any smooth function those wiggles average away.',
          'In the limit of all wave numbers, this sum becomes the delta function.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A spike contains every wave equally', size: 'sm',
          lines: [
            { tex: '\\phi(k) = \\frac{1}{\\sqrt{2\\pi}}\\int \\delta(x)\\,e^{-ikx}\\,\\dd x = \\frac{1}{\\sqrt{2\\pi}}', note: 'sifting, with $e^{-ikx}$ evaluated at $x = 0$', at: 0 },
            { tex: '\\delta(x) = \\frac{1}{\\sqrt{2\\pi}}\\int \\frac{1}{\\sqrt{2\\pi}}\\,e^{ikx}\\,\\dd k = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} e^{ikx}\\,\\dd k', note: 'the inverse transform of a constant', at: 1, box: true },
            { tex: '\\text{zero width in } x \\quad\\longleftrightarrow\\quad \\text{every } k \\text{ in equal amounts}', note: 'the width trade-off of Lesson M5.3, at its extreme', at: 2 }
          ]
        },
        say: [
          'Transform the delta function itself. Sifting with e to the minus i k x gives one over root two pi, the same for every k. A perfect spike contains every wave number equally.',
          'Running the inverse transform on that constant gives back the delta function: one over two pi times the integral of e to the i k x over all k. That is the limit we just watched.',
          'It is the width trade-off of Lesson M5.3 at its extreme. Zero width in x needs infinite width in k.',
          'Its careful proof needs more analysis than this course develops, so we take it as given. It is the key step in proving Plancherel’s theorem, in the last problem.'
        ],
        hold: 1
      },
      {
        section: 'Integrating across a spike',
        show: {
          type: 'eq', title: 'A spike in a differential equation', size: 'sm',
          lines: [
            { tex: "y''(x) = g(x) + A\\,\\delta(x - a)", note: '$g$ an ordinary, finite function; $A$ a constant', at: 1 },
            { tex: "\\int_{a - \\epsilon}^{a + \\epsilon} y''\\,\\dd x = y'(a + \\epsilon) - y'(a - \\epsilon)", note: 'the fundamental theorem of calculus', at: 2 },
            { tex: "= \\int_{a - \\epsilon}^{a + \\epsilon} g\\,\\dd x + A \\;\\longrightarrow\\; A \\quad (\\epsilon \\to 0)", note: 'a finite function contributes nothing over a vanishing interval', at: 3 },
            { tex: "y'(a^+) - y'(a^-) = A", note: 'the slope jumps by $A$; $y$ itself stays continuous', at: 4, box: true }
          ]
        },
        say: [
          'Delta functions also appear inside differential equations, and one move handles them.',
          'Suppose y double prime equals an ordinary function g, plus A times a spike at a.',
          'Integrate both sides across the spike, from a minus epsilon to a plus epsilon. On the left, the fundamental theorem of calculus gives the change in slope across that interval.',
          'On the right, g is finite, so its integral over a vanishing interval vanishes, while the delta function contributes exactly A, whatever epsilon is.',
          'So the slope of y jumps by A at the spike, while y itself stays continuous.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A corner where the spike sits',
          draw(g, s) {
            const c = g.c, F = g.frame(140, 215, 1000, 345, [0, 3], [0.85, 1.6]);
            g.grid(F, { yticks: [1, 1.25, 1.5], xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3] });
            g.fn(F, CORNER, { color: c.purple, width: 3 });
            const a = 1.5, ya = CORNER(a), sl = 0.4 * Math.cos(a) - 0.5, sr = 0.4 * Math.cos(a) + 0.5, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            g.line(F.X(a - 1.05), F.Y(ya - 1.05 * sl), F.X(a), F.Y(ya), { color: c.teal, width: 3, alpha: a0 });
            g.line(F.X(a), F.Y(ya), F.X(a + 1.05), F.Y(ya + 1.05 * sr), { color: c.gold, width: 3, alpha: a0 });
            g.dot(F.X(a), F.Y(ya), { r: 7, color: c.fg });
            g.text('slope ' + sl.toFixed(2).replace('-', '−'), F.X(a - 1.05), F.Y(ya - 1.05 * sl) - 22, { font: 'mono', size: 18, color: c.teal, alpha: a0 });
            g.text('slope +' + sr.toFixed(2), F.X(a + 1.05), F.Y(ya + 1.05 * sr) - 22, { font: 'mono', size: 18, color: c.gold, align: 'right', alpha: a0 });
            g.tex('eqn', "y'' = -0.4\\sin x + \\delta(x - 1.5)", 640, 162, { size: 30, alpha: a0 });
            g.md('jmp', 'jump in slope: $0.53 - (-0.47) = 1$, the strength of the spike', 640, 640, { size: 23, color: c.fg2, alpha: a1 });
          }
        },
        say: [
          'Here is such a corner. This function obeys an equation with a spike of strength one at x equals one and a half. It is continuous there, but its slope jumps from teal to gold.',
          'The two slopes differ by exactly one, the strength of the spike. Lesson 2.14 uses this move to find the bound state of a delta-function well.'
        ]
      },
      {
        section: 'Gaussian integrals',
        show: {
          type: 'eq', title: 'Gaussian integrals',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} e^{-\\alpha x^2}\\,\\dd x = \\sqrt{\\frac{\\pi}{\\alpha}}, \\qquad \\alpha > 0', note: 'Lesson M2.4', at: 1 },
            { tex: '\\int_{-\\infty}^{\\infty} e^{-\\alpha x^2 + \\beta x}\\,\\dd x = \\ ?', note: 'with a linear term in the exponent', at: 2 }
          ]
        },
        say: [
          'Now the second tool: Gaussian integrals.',
          'Recall from Lesson M2.4 that the integral of e to the minus alpha x squared over the whole line is the square root of pi over alpha, for positive alpha.',
          'Very often the exponent also has a linear term, beta x. The way to handle it is called completing the square.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Completing the square', size: 'sm',
          lines: [
            { tex: '-\\alpha x^2 + \\beta x = -\\alpha\\Big(x^2 - \\frac{\\beta}{\\alpha}\\,x\\Big)', note: 'factor out $-\\alpha$', at: 0 },
            { tex: '= -\\alpha\\Big(x^2 - \\frac{\\beta}{\\alpha}\\,x + \\frac{\\beta^2}{4\\alpha^2}\\Big) + \\frac{\\beta^2}{4\\alpha}', note: 'add and subtract the square of half the coefficient of $x$', at: 1 },
            { tex: '= -\\alpha\\Big(x - \\frac{\\beta}{2\\alpha}\\Big)^2 + \\frac{\\beta^2}{4\\alpha}', note: 'a perfect square', at: 2 },
            { tex: '\\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x = e^{\\beta^2/4\\alpha}\\int e^{-\\alpha u^2}\\,\\dd u = \\sqrt{\\frac{\\pi}{\\alpha}}\\;e^{\\beta^2/4\\alpha}', note: 'substitute $u = x - \\beta/2\\alpha$; the limits stay $\\pm\\infty$', at: 3, box: true }
          ]
        },
        say: [
          'Factor minus alpha out of the two terms in the exponent.',
          'Inside the bracket, add and subtract the square of half the coefficient of x, which is beta squared over four alpha squared. Multiplied by minus alpha, the subtracted piece moves outside as plus beta squared over four alpha.',
          'The first three terms in the bracket now form a perfect square: x minus beta over two alpha, squared.',
          'Substitute u equals x minus beta over two alpha. A shift does not change the limits, so what remains is the plain Gaussian integral, times e to the beta squared over four alpha.',
          'In words: a linear term only slides the bell curve sideways, and the area picks up that one factor.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'A linear term slides the bell',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 200, 1060, 360, [-3, 4.5], [0, 10.5]);
            g.grid(F, { yticks: [0, 5, 10], xticks: [-3, -2, -1, 0, 1, 2, 3, 4] });
            const b = s.cue === 0 ? 3 * g.U.easeInOut((s.cueT - 0.5) / 4.5) : 3;
            g.fn(F, x => Math.exp(-x * x), { color: c.fg3, width: 1.5, n: 900 });
            g.fn(F, x => Math.exp(-x * x + b * x), { color: c.purple, width: 3, fill: true, fillAlpha: 0.22, n: 900 });
            g.vline(F, b / 2, { color: c.gold, width: 1.5 });
            g.text('β = 0', F.X(-0.75), F.Y(1.0) - 14, { font: 'mono', size: 16, color: c.fg3, align: 'right' });
            chips(g, [['α', '1'], ['β', b.toFixed(2), c.purple], ['center β/2α', (b / 2).toFixed(2), c.gold], ['peak e^(β²/4α)', Math.exp(b * b / 4).toFixed(2)], ['area', (Math.sqrt(PI) * Math.exp(b * b / 4)).toFixed(2)]], 1170, 112, 1);
            g.md('imag', 'imaginary $\\beta = -ik$ gives the Gaussian transform of Lesson M5.3', 640, 640, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: [
          'Here is the slide, with alpha equal to one. As beta grows, the bell moves right to beta over two alpha, and its peak rises to e to the beta squared over four alpha.',
          'Its width never changes, so its area grows by exactly that peak factor, as the formula says.',
          'The formula also holds when beta is imaginary. With beta equal to minus i k it reproduces the Gaussian transform of Lesson M5.3, although proving that step needs complex analysis.'
        ]
      },
      {
        show: {
          type: 'table', title: 'Gaussian integrals to keep', size: 24,
          note: 'All integrals run over the whole line unless marked, with $\\alpha > 0$.', noteAt: 0,
          head: ['integral', 'value'],
          rows: [
            ['$\\int e^{-\\alpha x^2}\\,\\dd x$', '$\\sqrt{\\pi/\\alpha}$'],
            ['$\\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x$', '$\\sqrt{\\pi/\\alpha}\\;e^{\\beta^2/4\\alpha}$'],
            ['$\\int x\\,e^{-\\alpha x^2}\\,\\dd x$, and every odd power', '$0$'],
            ['$\\int x^2\\,e^{-\\alpha x^2}\\,\\dd x$', '$\\tfrac{1}{2\\alpha}\\sqrt{\\pi/\\alpha}$'],
            ['$\\int x^4\\,e^{-\\alpha x^2}\\,\\dd x$', '$\\tfrac{3}{4\\alpha^2}\\sqrt{\\pi/\\alpha}$'],
            ['$\\int_0^\\infty x\\,e^{-\\alpha x^2}\\,\\dd x$', '$\\tfrac{1}{2\\alpha}$']
          ],
          at: [0, 0, 1, 2, 2, 3]
        },
        say: [
          'Here is a table to keep, with alpha positive and every integral over the whole line unless marked.',
          'Odd powers of x times a Gaussian integrate to zero, because the integrand is odd: the left half cancels the right.',
          'Even powers come from the first line by differentiating with respect to alpha, as in Lesson M2.4. Each derivative brings down a factor of minus x squared.',
          'And over the half line, x times the Gaussian integrates to one over two alpha, by substituting u equals x squared.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\delta(x)$ is zero except at $0$ and has unit area. Sifting: $\\int f(x)\\,\\delta(x - a)\\,\\dd x = f(a)$.',
            'A spike contains every wave equally: $\\delta(x) = \\frac{1}{2\\pi}\\int e^{ikx}\\,\\dd k$.',
            'Across a term $A\\,\\delta(x - a)$ in $y\'\'$, the slope $y\'$ jumps by $A$.',
            'Completing the square: $\\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x = \\sqrt{\\pi/\\alpha}\\;e^{\\beta^2/4\\alpha}$.'
          ]
        },
        say: [
          'To recap.',
          'The delta function is a spike of zero width and unit area, and inside an integral it picks out the value of a function at one point.',
          'It contains every wave number equally: one over two pi times the integral of e to the i k x over all k.',
          'A spike inside a second-order equation makes the slope jump by its strength.',
          'And completing the square turns a Gaussian with a linear term into a plain one. Next come operators, rules that turn functions into functions.'
        ]
      }
    ],
    explore: [
      {
        sim: 'm5Delta', title: 'Spikes that sift',
        config: { shape: 'box', eps: 1, a: 1, fn: 'cos' },
        intro: 'Choose a spike shape $\\delta_\\varepsilon$ of width $\\varepsilon$ (each has area one), a position $a$, and a test function $f$. The readouts give the spike’s area, its height, the integral $\\int f(x)\\,\\delta_\\varepsilon(x - a)\\,\\dd x$, and $f(a)$. The width slider is logarithmic, from $0.01$ to $1$.',
        tasks: [
          'With the **box** and $f = \\cos x$ at $a = 1$, read the integral for $\\varepsilon = 1$, $0.5$, and $0.1$, and compare with $\\cos 1 = 0.5403$. Predict how small $\\varepsilon$ must be for the difference to fall below $0.001$, then check.',
          'Switch to the **Gaussian** spike at the same settings. Predict which spike, box or Gaussian, gives the smaller difference at $\\varepsilon = 0.5$. Explain the answer with the spread of each spike: the box of width $\\varepsilon$ has standard deviation $\\varepsilon/\\sqrt{12}$, the Gaussian $\\varepsilon$.',
          'Try the **Lorentzian**. Its integral with $\\cos x$ is exactly $e^{-\\varepsilon}\\cos a$. Why does it converge so much more slowly than the others? Look at its tails.',
          'Choose the **step** test function and put the spike at $a = 0$, right on the jump. Predict the integral for a symmetric spike, then check. What does a delta function pick out at a jump?',
          'Choose the **sum of waves** with $f = \\cos x$ at $a = 0$. Set $\\varepsilon = 2$, then $\\varepsilon = 0.5$. In exact arithmetic the integral is $0$ for every $\\varepsilon > 1$ and $1$ for every $\\varepsilon < 1$; the readout differs only in the fourth decimal, because the simulation must cut off the slowly fading tails. Why the sudden switch? Ask which waves, with wave numbers from $-1/\\varepsilon$ to $1/\\varepsilon$, can match $\\cos x$.'
        ]
      }
    ],
    examples: [
      {
        title: 'Completing the square with numbers',
        prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} e^{-2x^2 + 4x}\\,\\dd x$.',
        steps: [
          '**Factor out $-2$.** $-2x^2 + 4x = -2\\,(x^2 - 2x)$.',
          '**Add and subtract.** Half the coefficient of $x$ is $-1$, and its square is $1$: $-2\\,(x^2 - 2x + 1 - 1) = -2\\,(x - 1)^2 + 2$.',
          '**Split the exponential.** $e^{-2x^2 + 4x} = e^{2}\\,e^{-2(x - 1)^2}$.',
          '**Substitute $u = x - 1$.** The limits stay $\\pm\\infty$ and $\\dd x = \\dd u$, so the integral is $e^2\\int e^{-2u^2}\\,\\dd u = e^2\\sqrt{\\pi/2}$.',
          '**Numbers.** $\\sqrt{\\pi/2} = 1.2533$ and $e^2 = 7.3891$, so the integral is $9.2608$.',
          '**Check with the formula.** With $\\alpha = 2$ and $\\beta = 4$, $\\beta^2/4\\alpha = 16/8 = 2$, so $\\sqrt{\\pi/\\alpha}\\,e^{\\beta^2/4\\alpha} = \\sqrt{\\pi/2}\\,e^2$. It agrees.'
        ],
        takeaway: 'Completing the square moves the peak of the bell to $x = \\beta/2\\alpha$ without changing its width; the only cost is the constant factor $e^{\\beta^2/4\\alpha}$.'
      },
      {
        title: 'Averages by differentiating with respect to $\\beta$',
        prompt: 'Find the mean and the variance of the probability density $\\rho(x) \\propto e^{-\\alpha x^2 + \\beta x}$ without computing any new integrals, by differentiating $J(\\beta) = \\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x = \\sqrt{\\pi/\\alpha}\\;e^{\\beta^2/4\\alpha}$. Then use $\\alpha = 3$ and $\\beta = 2$.',
        steps: [
          '**Differentiate under the integral.** The derivative of $e^{\\beta x}$ with respect to $\\beta$ is $x\\,e^{\\beta x}$, so $J\'(\\beta) = \\int x\\,e^{-\\alpha x^2 + \\beta x}\\,\\dd x$.',
          '**Differentiate the closed form.** $J\'(\\beta) = \\sqrt{\\pi/\\alpha}\\;\\dfrac{\\beta}{2\\alpha}\\,e^{\\beta^2/4\\alpha} = \\dfrac{\\beta}{2\\alpha}\\,J(\\beta)$.',
          '**The mean.** Normalizing $\\rho$ means dividing by $J$, so $\\expval{x} = J\'/J = \\dfrac{\\beta}{2\\alpha}$: the center of the slid bell.',
          '**Once more.** $J\'\'(\\beta) = \\int x^2\\,e^{-\\alpha x^2 + \\beta x}\\,\\dd x$, and differentiating $\\frac{\\beta}{2\\alpha}J$ by the product rule gives $J\'\' = \\Big(\\dfrac{1}{2\\alpha} + \\dfrac{\\beta^2}{4\\alpha^2}\\Big)J$.',
          '**The variance.** $\\expval{x^2} - \\expval{x}^2 = \\dfrac{1}{2\\alpha} + \\dfrac{\\beta^2}{4\\alpha^2} - \\dfrac{\\beta^2}{4\\alpha^2} = \\dfrac{1}{2\\alpha}$, independent of $\\beta$.',
          '**Numbers.** With $\\alpha = 3$ and $\\beta = 2$: $\\expval{x} = \\tfrac13$ and the variance is $\\tfrac16$, so the standard deviation is $0.408$.'
        ],
        takeaway: 'Differentiating a known integral with respect to a parameter produces new integrals for free. Here it shows that a linear term moves a Gaussian without changing its spread.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Sifting', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} e^{2x}\\,\\delta(x - \\ln 3)\\,\\dd x$.', answer: 9, hints: ['The spike sits at $x = \\ln 3$, so the integral picks out the value of $e^{2x}$ there.'], solution: 'The sifting property gives $e^{2\\ln 3} = \\big(e^{\\ln 3}\\big)^2 = 3^2 = 9$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Watch the limits', prompt: 'What is $\\displaystyle\\int_{1}^{4} x^2\\,\\delta(x - 5)\\,\\dd x$?', choices: ['$25$', '$0$', '$16$', '$1$'], answer: 1, why: ['That would be right if $x = 5$ were inside the range of integration.', 'Right. The spike sits at $x = 5$, outside $[1, 4]$, so the integrand is zero everywhere in the range.', '$16$ is the value at the upper limit, but the spike is not at $x = 4$.', '$1$ is the value at the lower limit, which has nothing to do with the spike.'], hints: ['Where is the spike, and is that point between $1$ and $4$?'], solution: 'The delta function is zero except at $x = 5$, which lies outside $[1, 4]$. The integrand vanishes throughout the range, so the integral is $0$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A squeezed argument', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} (x + 1)^2\\,\\delta(4 - 2x)\\,\\dd x$.', answer: 4.5, hints: ['Substitute $u = 4 - 2x$, so $x = (4 - u)/2$ and $\\dd x = -\\dd u/2$.', 'As $x$ runs from $-\\infty$ to $\\infty$, $u$ runs from $\\infty$ to $-\\infty$. Flipping the limits back cancels the minus sign.'], solution: 'With $u = 4 - 2x$, the integral becomes $\\int_{\\infty}^{-\\infty}\\Big(\\frac{4 - u}{2} + 1\\Big)^2\\,\\delta(u)\\,\\Big(-\\frac{\\dd u}{2}\\Big) = \\frac12\\int_{-\\infty}^{\\infty}\\Big(\\frac{4 - u}{2} + 1\\Big)^2\\,\\delta(u)\\,\\dd u = \\frac12\\,(2 + 1)^2 = \\frac92$. The spike sits at $x = 2$, and the value there, $9$, is halved. In general $\\delta(cx - b)$ sits at $x = b/c$ and carries area $1/\\abs{c}$; the absolute value is why the sign of $c$ does not matter.' },
      { id: 'p4', level: 2, type: 'expr', tag: 'Completing the square', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} e^{-ax^2 - 2ax}\\,\\dd x$ for $a > 0$. Enter it in terms of `a`.', answer: 'sqrt(pi/a)*exp(a)', vars: { a: [0.3, 3] }, placeholder: 'sqrt(pi/a)*...', hints: ['Here $\\alpha = a$ and $\\beta = -2a$.', '$\\beta^2/4\\alpha = 4a^2/4a = a$.'], solution: '$-ax^2 - 2ax = -a(x^2 + 2x) = -a(x + 1)^2 + a$. Substituting $u = x + 1$ gives $e^{a}\\int e^{-au^2}\\,\\dd u = \\sqrt{\\pi/a}\\;e^{a}$. The bell has slid to $x = -1$, and its peak has risen by $e^a$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A Gaussian moment', prompt: 'A probability density is $\\rho(x) = N\\,e^{-x^2 + 2x}$. Find $\\expval{x^2}$.', answer: 1.5, hints: ['Complete the square: $\\rho$ is a bell centered at $x = 1$.', 'Use $\\expval{x^2} = \\sigma^2 + \\expval{x}^2$ with the variance $1/(2\\alpha)$ from the second worked example.'], solution: '$-x^2 + 2x = -(x - 1)^2 + 1$, so $\\rho$ is a bell centered at $\\expval{x} = 1$ with $\\alpha = 1$ and variance $\\tfrac{1}{2\\alpha} = \\tfrac12$. Then $\\expval{x^2} = \\sigma^2 + \\expval{x}^2 = \\tfrac12 + 1 = 1.5$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A kink in a string', prompt: 'On $0 < x < 3$, a function obeys $y\'\' = 6\\,\\delta(x - 1)$ with $y(0) = 0$ and $y(3) = 0$. Away from $x = 1$ it is a straight line on each side. Find the slope $y\'$ just to the left of $x = 1$.', answer: -4, tolAbs: 1e-6, hints: ['Write $y = mx$ on the left and $y = m\'(x - 3)$ on the right. Continuity at $x = 1$ gives one equation.', 'The jump condition gives the other: $m\' - m = 6$.'], solution: 'Continuity at $x = 1$: $m\\cdot 1 = m\'(1 - 3)$, so $m\' = -m/2$. The jump: $m\' - m = 6$, so $-\\tfrac{m}{2} - m = 6$ and $m = -4$, with $m\' = 2$. The slope jumps from $-4$ to $2$, a change of $6$, and the corner sits at $y(1) = -4$. A string pushed at one point takes exactly this shape.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'A spike inside a function', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} x^2\\,\\delta(x^2 - x - 6)\\,\\dd x$.', answer: 2.6, hints: ['$x^2 - x - 6 = (x - 3)(x + 2)$ vanishes at $x = 3$ and at $x = -2$, so there are two spikes.', 'Near $x = 3$, $x^2 - x - 6 \\approx 5(x - 3)$, and $\\delta\\big(5(x - 3)\\big)$ has area $\\tfrac15$. Near $x = -2$, $x^2 - x - 6 \\approx -5(x + 2)$.'], solution: 'Write $g(x) = x^2 - x - 6$, so $g\'(x) = 2x - 1$, with $g\'(3) = 5$ and $g\'(-2) = -5$. Near each root $x_i$, $g(x) \\approx g\'(x_i)(x - x_i)$, and a substitution as in the third problem shows that the spike there has area $1/\\abs{g\'(x_i)} = \\tfrac15$. So $\\delta(x^2 - x - 6) = \\tfrac15\\delta(x - 3) + \\tfrac15\\delta(x + 2)$, and the integral is $\\tfrac15\\big(3^2 + (-2)^2\\big) = \\tfrac{13}{5} = 2.6$. The absolute value matters: without it the second spike would count with a minus sign.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Proving Plancherel', prompt: 'Use $\\delta(x - x\') = \\frac{1}{2\\pi}\\int e^{ik(x - x\')}\\,\\dd k$ to prove Plancherel’s theorem from Lesson M5.3 for two functions: $\\int\\phi_f^*(k)\\,\\phi_g(k)\\,\\dd k = \\int f^*(x)\\,g(x)\\,\\dd x$, where $\\phi_f$ and $\\phi_g$ are the transforms of $f$ and $g$. Then set $g = f$.', hints: ['Insert both transforms, with two different integration variables: $\\phi_f^*(k) = \\frac{1}{\\sqrt{2\\pi}}\\int f^*(x)\\,e^{ikx}\\,\\dd x$ (the star turns $e^{-ikx}$ into $e^{ikx}$) and $\\phi_g(k) = \\frac{1}{\\sqrt{2\\pi}}\\int g(x\')\\,e^{-ikx\'}\\,\\dd x\'$.', 'Do the $k$ integral first; it produces a delta function. Then sift.'], solution: 'With those two expressions, $\\int\\phi_f^*\\phi_g\\,\\dd k = \\int\\!\\!\\int f^*(x)\\,g(x\')\\Big[\\frac{1}{2\\pi}\\int e^{ik(x - x\')}\\,\\dd k\\Big]\\dd x\\,\\dd x\' = \\int\\!\\!\\int f^*(x)\\,g(x\')\\,\\delta(x - x\')\\,\\dd x\\,\\dd x\'$, after swapping the order of integration. Sifting in $x\'$ sets $x\' = x$, leaving $\\int f^*(x)\\,g(x)\\,\\dd x$. With $g = f$ this becomes the length form, $\\int\\abs{\\phi}^2\\,\\dd k = \\int\\abs{f}^2\\,\\dd x$. Swapping the integrals and using the delta formula both need justification for a rigorous proof, but the calculation shows why the symmetric factors $1/\\sqrt{2\\pi}$ make the transform preserve inner products, and with them lengths.' }
    ],
    keyIdeas: [
      'The delta function $\\delta(x)$ is the limit of ever narrower spikes of unit area. It is zero away from $0$ and is defined by what it does inside an integral.',
      'Sifting: $\\int f(x)\\,\\delta(x - a)\\,\\dd x = f(a)$, provided $a$ lies inside the range of integration. Squeezing the argument rescales the area: $\\delta(cx)$ has area $1/\\abs{c}$.',
      'A spike contains every wave number equally: its transform is the constant $1/\\sqrt{2\\pi}$, and $\\delta(x) = \\frac{1}{2\\pi}\\int e^{ikx}\\,\\dd k$.',
      'Integrating $y\'\' = g + A\\,\\delta(x - a)$ across the spike shows that $y$ stays continuous while $y\'$ jumps by $A$.',
      'Completing the square gives $\\int e^{-\\alpha x^2 + \\beta x}\\,\\dd x = \\sqrt{\\pi/\\alpha}\\;e^{\\beta^2/4\\alpha}$; differentiating with respect to $\\alpha$ or $\\beta$ gives the moments.'
    ],
    equations: [
      { label: 'Sifting property', tex: '\\int_{-\\infty}^{\\infty} f(x)\\,\\delta(x - a)\\,\\dd x = f(a)' },
      { label: 'Delta from waves', tex: '\\delta(x) = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} e^{ikx}\\,\\dd k' },
      { label: 'Jump across a spike', tex: "y'' = g + A\\,\\delta(x - a) \\quad\\Longrightarrow\\quad y'(a^+) - y'(a^-) = A" },
      { label: 'Completing the square', tex: '\\int_{-\\infty}^{\\infty} e^{-\\alpha x^2 + \\beta x}\\,\\dd x = \\sqrt{\\frac{\\pi}{\\alpha}}\\;e^{\\beta^2/4\\alpha}' },
      { label: 'Gaussian moments', tex: '\\int x^2 e^{-\\alpha x^2}\\,\\dd x = \\frac{1}{2\\alpha}\\sqrt{\\frac{\\pi}{\\alpha}}, \\qquad \\int x^4 e^{-\\alpha x^2}\\,\\dd x = \\frac{3}{4\\alpha^2}\\sqrt{\\frac{\\pi}{\\alpha}}' }
    ],
    terms: [
      { term: 'Dirac delta function', def: 'The limit $\\delta(x)$ of ever narrower spikes of unit area, defined by $\\int f(x)\\,\\delta(x - a)\\,\\dd x = f(a)$.' },
      { term: 'Sifting property', def: 'The rule that integrating $f(x)\\,\\delta(x - a)$ picks out the single value $f(a)$.' },
      { term: 'Jump condition', def: 'The statement that a term $A\\,\\delta(x - a)$ in $y\'\'$ makes the slope $y\'$ jump by $A$ at $x = a$, while $y$ stays continuous.' },
      { term: 'Completing the square', def: 'Rewriting $-\\alpha x^2 + \\beta x$ as $-\\alpha(x - \\beta/2\\alpha)^2 + \\beta^2/4\\alpha$, which turns a Gaussian with a linear term into a shifted plain Gaussian.' },
      { term: 'Gaussian integral', def: 'An integral of $e^{-\\alpha x^2}$, possibly with a linear term or a power of $x$ in front; the basic one is $\\sqrt{\\pi/\\alpha}$.' }
    ],
    further: [
      'Lesson 2.14 integrates the Schrödinger equation across a delta-function well with exactly the jump condition of this lesson.',
      'Lesson 3.7 uses $\\frac{1}{2\\pi}\\int e^{ik(x - x\')}\\,\\dd k = \\delta(x - x\')$ to normalize momentum eigenstates, which cannot be normalized in the ordinary way.'
    ]
  });

  // =====================================================================================
  // M5.5  Operators on functions
  // =====================================================================================
  const OP_F = x => Math.exp(-(x - 0.8) * (x - 0.8));
  const OP_DF = x => -2 * (x - 0.8) * Math.exp(-(x - 0.8) * (x - 0.8));
  const EIG_FNS = [
    { f: x => Math.exp(0.5 * x), df: x => 0.5 * Math.exp(0.5 * x), lab: 'f = e^{x/2}', lam: '\\lambda = \\tfrac12' },
    { f: x => x * x + 0.5, df: x => 2 * x, lab: 'f = x^2 + \\tfrac12', lam: '\\text{not constant}' },
    { f: x => Math.exp(-0.8 * x), df: x => -0.8 * Math.exp(-0.8 * x), lab: 'f = e^{-0.8x}', lam: '\\lambda = -0.8' }
  ];
  const COMM_FNS = [
    { f: x => 0.8 + 0.6 * Math.sin(1.8 * x), df: x => 1.08 * Math.cos(1.8 * x) },
    { f: x => 1.2 * Math.exp(-(x - 0.4) * (x - 0.4)), df: x => -2.4 * (x - 0.4) * Math.exp(-(x - 0.4) * (x - 0.4)) }
  ];

  QM.lesson({
    id: 'm5l5',
    title: 'Operators on functions',
    hook: 'Rules that turn functions into functions, eigenfunctions, and the commutator.',
    objectives: [
      'Apply operators such as $\\hat x$, $\\dd/\\dd x$, and their products to functions, reading products from right to left, and test whether an operator is linear.',
      'Recognize eigenfunctions and find their eigenvalues: exponentials for $\\dd/\\dd x$, sines, cosines, and exponentials for $\\dd^2/\\dd x^2$.',
      'Compute commutators on a test function, and show that $\\comm{\\hat x}{\\dd/\\dd x} = -1$.',
      'Use integration by parts to show that $\\dd/\\dd x$ is not Hermitian while $-i\\,\\dd/\\dd x$ is.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M5.5', title: 'Operators on functions', sub: 'Machines that turn functions into functions, and why their order matters' },
        say: ['A matrix turns vectors into vectors. In this lesson, operators do the same for functions.', 'They are how quantum mechanics represents every measurable quantity, from position to momentum to energy.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Operators: machines for functions', 'Linearity', 'Eigenfunctions', 'Products of operators and the commutator', 'Hermitian operators, and a first look at momentum'] },
        say: ['Here is the plan.', 'We meet operators as machines that turn one function into another.', 'We ask which of them are linear.', 'We find the functions they only stretch, called eigenfunctions.', 'We apply two operators in a row, and measure the effect of their order with the commutator.', 'And we find which operators can move across an inner product, a first look at momentum.'],
        hold: 1
      },
      {
        section: 'Machines for functions',
        show: {
          type: 'canvas', title: 'An operator is a machine for functions',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const row = (yc, key, label, out, outLab, aIn, aOut) => {
              const In = g.frame(100, yc - 62, 300, 124, [-1.5, 3], [-1.1, 1.3]), Out = g.frame(880, yc - 62, 300, 124, [-1.5, 3], [-1.1, 1.3]);
              g.line(In.X(-1.5), In.Y(0), In.X(3), In.Y(0), { color: c.axis, width: 1.2, alpha: aIn });
              g.fn(In, OP_F, { color: c.purple, width: 2.5, alpha: aIn });
              g.tex('in' + key, 'f(x)', In.x + 6, In.y - 6, { size: 22, color: c.purple, anchor: 'sw', alpha: aIn });
              g.rect(520, yc - 48, 240, 96, { fill: '#131315', color: c.purple, width: 2, alpha: aIn });
              g.tex('m' + key, label, 640, yc, { size: 36, alpha: aIn });
              g.arrow(415, yc, 505, yc, { color: c.fg3, width: 2.5, head: 12, alpha: aIn });
              g.arrow(775, yc, 865, yc, { color: c.fg3, width: 2.5, head: 12, alpha: aOut });
              g.line(Out.X(-1.5), Out.Y(0), Out.X(3), Out.Y(0), { color: c.axis, width: 1.2, alpha: aOut });
              g.fn(Out, out, { color: c.gold, width: 2.5, alpha: aOut });
              g.tex('out' + key, outLab, Out.x + 6, Out.y - 6, { size: 22, color: c.gold, anchor: 'sw', alpha: aOut });
            };
            row(285, 'x', s.cue >= 1 ? '\\hat{x}' : '\\hat{A}', x => x * OP_F(x), s.cue >= 1 ? 'x\\,f(x)' : '\\hat{A}f', a0, s.cue >= 1 ? g.alpha(s, 1) : 0);
            row(490, 'd', '\\dfrac{\\dd}{\\dd x}', OP_DF, "f'(x)", a2, a2);
            g.md('cap', 'what comes out is a whole function, not a number', 640, 640, { size: 23, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Recall from Lesson M3.4 that a matrix is a machine: a vector goes in, and another vector comes out. An operator does the same for functions.',
          'Here is one. Feed in a function f and multiply it by x. Out comes x times f of x. We write this operator as x with a hat.',
          'Here is another: differentiation, written d by d x. Feed in f, and out comes its derivative, f prime.',
          'In both cases what comes out is a whole new function, not a single number. That is what makes these operators.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Linear operators',
          lines: [
            { tex: '\\hat{A}\\big(a\\,f + b\\,g\\big) = a\\,\\hat{A}f + b\\,\\hat{A}g', note: 'for all functions $f, g$ and numbers $a, b$', at: 1, box: true },
            { tex: "\\frac{\\dd}{\\dd x}\\big(a f + b g\\big) = a f' + b g'", note: 'the derivative of a sum is the sum of the derivatives', at: 2 },
            { tex: '\\hat{x}\\big(a f + b g\\big) = a\\,x f + b\\,x g', note: 'multiplying by $x$ distributes', at: 3 },
            { tex: '\\hat{S}f = f^2: \\qquad \\hat{S}(2f) = 4f^2 \\ne 2\\,\\hat{S}f', note: 'squaring is not linear', at: 4 }
          ]
        },
        say: [
          'The operators we need are linear, just like matrices.',
          'Linear means that applying the operator to a combination, a f plus b g, gives the same combination of the outputs.',
          'Differentiation is linear: the derivative of a sum is the sum of the derivatives, and constants pull out.',
          'Multiplying by x is linear too.',
          'Squaring is not. Doubling f quadruples its square. Quantum mechanics uses only linear operators, so that adding states and applying operators work together.'
        ]
      },
      {
        section: 'Eigenfunctions',
        show: {
          type: 'eq', title: 'Eigenfunctions',
          lines: [
            { tex: '\\hat{A}f = \\lambda\\,f', note: 'an eigenfunction $f$, with eigenvalue $\\lambda$', at: 1, box: true },
            { tex: '\\frac{\\dd}{\\dd x}\\,e^{kx} = k\\,e^{kx}', note: 'every exponential is an eigenfunction of $\\dd/\\dd x$', at: 2 },
            { tex: '\\frac{\\dd}{\\dd x}\\,e^{ikx} = ik\\,e^{ikx}', note: 'a wave, with the imaginary eigenvalue $ik$', at: 3 }
          ]
        },
        say: [
          'Recall from Lesson M3.5 that an eigenvector is a vector that a matrix only stretches.',
          'For an operator, an eigenfunction is a function that comes back as a multiple of itself. The multiple, lambda, is the eigenvalue.',
          'The derivative of e to the k x is k times e to the k x. So every exponential is an eigenfunction of d by d x, with eigenvalue k.',
          'With i k in place of k, the wave e to the i k x is an eigenfunction too, with the imaginary eigenvalue i k. Keep that i in mind; it returns at the end of the lesson.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'An eigenfunction test you can see',
          draw(g, s) {
            const c = g.c, idx = s.cue <= 1 ? 0 : s.cue === 2 ? 1 : 2, fn = EIG_FNS[idx];
            const fadeIn = idx === 0 ? g.alpha(s, 0) : g.ease((s.T - s.cues[idx + 1]) / 0.6);
            const F = g.frame(110, 185, 1000, 255, [-2, 2], [-4.6, 5.2]), R = g.frame(110, 505, 1000, 105, [-2, 2], [-2, 2]);
            g.grid(F, { yticks: [-4, 0, 4], xticks: [-2, -1, 0, 1, 2] });
            g.grid(R, { yticks: [-1, 0, 1], xticks: false });
            g.fn(F, fn.f, { color: c.purple, width: 3, alpha: fadeIn });
            g.fn(F, fn.df, { color: c.gold, width: 3, alpha: fadeIn });
            g.fn(R, x => Math.max(-2.2, Math.min(2.2, fn.df(x) / fn.f(x))), { color: c.teal, width: 3, alpha: fadeIn });
            g.tex('fl', fn.lab, F.x + 8, F.y - 10, { size: 24, color: c.purple, anchor: 'sw', alpha: fadeIn });
            g.tex('dl', '\\tfrac{\\dd f}{\\dd x}', F.x + 260, F.y - 10, { size: 24, color: c.gold, anchor: 'sw', alpha: fadeIn });
            g.text('ratio  (df/dx) / f', R.x, R.y - 14, { font: 'mono', size: 16, color: c.teal, alpha: fadeIn });
            const showLam = idx === 0 ? g.alpha(s, 1) : fadeIn;
            g.tex('lam', fn.lam, 1150, R.y + R.h / 2, { size: 26, color: c.teal, anchor: 'w', alpha: showLam });
          }
        },
        say: [
          'Here is a test you can see. The purple curve is f, the gold curve is its derivative, and the teal curve below is their ratio.',
          'For e to the half x, the gold curve is the purple one scaled by one half, and the ratio is the same number everywhere. That constant is the eigenvalue.',
          'For x squared plus one half, the output is two x, a different shape, and the ratio changes from place to place. This function is not an eigenfunction.',
          'Try e to the minus zero point eight x. The ratio is flat again, at minus zero point eight.'
        ]
      },
      {
        show: {
          type: 'cards', title: 'Eigenfunctions of the second derivative', cols: 3,
          cards: [
            { k: 'OSCILLATING', head: '$\\sin kx$ and $\\cos kx$', tex: '\\frac{\\dd^2}{\\dd x^2}\\sin kx = -k^2\\sin kx', texSize: 25, body: 'eigenvalue $-k^2$, the same for both', at: 1 },
            { k: 'GROWING OR DECAYING', head: '$e^{kx}$ and $e^{-kx}$', tex: '\\frac{\\dd^2}{\\dd x^2}e^{\\pm kx} = k^2\\,e^{\\pm kx}', texSize: 25, body: 'eigenvalue $+k^2$', at: 2 },
            { k: 'ON AN INTERVAL', head: 'the sines $\\phi_n$ of Lesson M5.1', tex: '\\frac{\\dd^2\\phi_n}{\\dd x^2} = -\\Big(\\frac{n\\pi}{L}\\Big)^2\\phi_n', texSize: 25, body: 'the eigenvalue problem of Lesson M4.4', at: 3 }
          ]
        },
        say: [
          'The second derivative has more eigenfunctions.',
          'Sine k x and cosine k x each come back multiplied by minus k squared.',
          'The exponentials e to the plus or minus k x come back multiplied by plus k squared.',
          'And the sines of Lesson M5.1 are eigenfunctions with eigenvalues minus n pi over L, squared. This is the eigenvalue problem of Lesson M4.4, written as an operator equation.'
        ],
        ask: { q: 'Is $f(x) = \\sin 3x + \\cos 3x$ an eigenfunction of $\\dd^2/\\dd x^2$?', choices: ['Yes, with eigenvalue $-9$', 'No: a sum of two functions is never an eigenfunction', 'Yes, with eigenvalue $9$', 'Only at $x = 0$'], answer: 0, explain: 'Both terms have the same eigenvalue, $-9$. By linearity, $\\frac{\\dd^2}{\\dd x^2}(\\sin 3x + \\cos 3x) = -9\\sin 3x - 9\\cos 3x = -9f$. A sum of eigenfunctions is an eigenfunction exactly when they share an eigenvalue.' }
      },
      {
        section: 'Products of operators',
        show: {
          type: 'eq', title: 'Two operators in a row',
          lines: [
            { tex: '\\hat{A}\\hat{B}\\,f = \\hat{A}\\big(\\hat{B}f\\big)', note: 'apply $\\hat{B}$ first, then $\\hat{A}$: right to left, as for matrices', at: 1 },
            { tex: "\\hat{x}\\,\\frac{\\dd}{\\dd x}\\,f = x\\,f'", note: 'differentiate, then multiply by $x$', at: 2 },
            { tex: "\\frac{\\dd}{\\dd x}\\,\\hat{x}\\,f = \\frac{\\dd}{\\dd x}\\big(x f\\big) = f + x\\,f'", note: 'multiply by $x$, then differentiate: the product rule', at: 3 },
            { tex: '\\frac{\\dd}{\\dd x}\\,\\hat{x}\\,f - \\hat{x}\\,\\frac{\\dd}{\\dd x}\\,f = f', note: 'the two orders differ by $f$ itself', at: 4, box: true }
          ]
        },
        say: [
          'Operators can be applied one after another.',
          'The product A B acting on f means: apply B first, then apply A to the result. It reads right to left, exactly as for matrices in Lesson M3.4.',
          'Take x times d by d x. First differentiate f, then multiply by x. The result is x f prime.',
          'Now reverse the order. First multiply by x, then differentiate. By the product rule, the derivative of x f is f plus x f prime.',
          'Subtract: the two orders differ by f itself. For operators, order matters.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Both orders on a test function',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 190, 940, 400, [-2.5, 2.5], [-3, 3.6]);
            g.grid(F, { yticks: [-2, 0, 2], xticks: [-2, -1, 0, 1, 2] });
            const T = s.cue >= 2 ? COMM_FNS[1] : COMM_FNS[0], fade = s.cue >= 2 ? g.ease((s.T - s.cues[2]) / 0.7) : g.alpha(s, 0);
            const xf = x => x * T.df(x), dxf = x => T.f(x) + x * T.df(x);
            g.fn(F, T.f, { color: c.fg3, width: 7, alpha: 0.55 * fade });
            g.fn(F, xf, { color: c.purple, width: 2.5, alpha: fade });
            g.fn(F, dxf, { color: c.teal, width: 2.5, alpha: fade });
            const up = s.cue === 1 ? g.U.easeInOut(s.cueT / 2.5) : s.cue >= 2 ? 1 : 0;
            if (up > 0) g.fn(F, x => dxf(x) - xf(x), { color: c.gold, width: 2.5, upto: up, alpha: fade });
            g.tex('l1', "x\\,f'", 1075, 260, { size: 26, color: c.purple, anchor: 'w' });
            g.tex('l2', "(x f)'", 1075, 320, { size: 26, color: c.teal, anchor: 'w' });
            g.tex('l3', 'f', 1075, 380, { size: 26, color: c.fg2, anchor: 'w' });
            g.tex('l4', "(xf)' - xf'", 1075, 440, { size: 26, color: c.gold, anchor: 'w', alpha: g.alpha(s, 1) });
          }
        },
        say: [
          'Here are both orders applied to one test function, the thick gray curve. Purple is x times f prime, and teal is the derivative of x times f.',
          'Their difference, teal minus purple, is drawn in gold. It lands exactly on the gray curve: it is f itself.',
          'Change the test function, and both orders change, but their difference is still exactly f.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The commutator',
          lines: [
            { tex: '\\comm{\\hat{A}}{\\hat{B}} = \\hat{A}\\hat{B} - \\hat{B}\\hat{A}', note: 'zero exactly when the order does not matter', at: 1, box: true },
            { tex: "\\comm{\\hat{x}}{\\tfrac{\\dd}{\\dd x}}\\,f = x\\,f' - \\big(f + x\\,f'\\big)", note: 'always act on a test function $f$', at: 2 },
            { tex: '= -f', note: "the $x f'$ terms cancel", at: 3 },
            { tex: '\\comm{\\hat{x}}{\\tfrac{\\dd}{\\dd x}} = -1', note: 'true for every $f$, so it holds as an identity between operators', at: 4, box: true }
          ]
        },
        say: [
          'This difference has a name.',
          'The commutator of A and B is A B minus B A. It is zero exactly when the order makes no difference.',
          'For x and d by d x, always work on a test function f. The first order gives x f prime, and the second gives f plus x f prime.',
          'Subtract, and the x f prime terms cancel, leaving minus f.',
          'Since this holds for every f, the commutator of x and d by d x is minus one. In words: the two orders always differ by exactly the function you started with.'
        ],
        hold: 1.5
      },
      {
        section: 'Hermitian operators',
        show: {
          type: 'eq', title: 'Moving an operator across the inner product', size: 'sm',
          lines: [
            { tex: '\\braket{f}{\\hat{A}g} = \\braket{\\hat{A}f}{g} \\quad \\text{for all } f, g', note: 'Hermitian (Lesson M3.6), with the inner product of Lesson M5.1', at: 1, box: true },
            { tex: "\\Big\\langle f \\,\\Big|\\, \\frac{\\dd g}{\\dd x}\\Big\\rangle = \\int f^*\\,g'\\,\\dd x = \\Big[f^*g\\Big]_{-\\infty}^{\\infty} - \\int (f^*)'\\,g\\,\\dd x", note: 'integrate by parts', at: 2 },
            { tex: "= -\\int (f')^*\\,g\\,\\dd x = -\\Big\\langle \\frac{\\dd f}{\\dd x}\\,\\Big|\\, g\\Big\\rangle", note: 'the boundary term vanishes when $f$ and $g$ die away at $\\pm\\infty$', at: 3 }
          ]
        },
        say: [
          'Finally, which operators are Hermitian? For a matrix, in Lesson M3.6, it meant the matrix could move from one side of the inner product to the other.',
          'For functions the definition is the same, using the integral inner product of Lesson M5.1: the inner product of f with A g equals that of A f with g, for every pair.',
          'Test the derivative. The inner product of f with g prime is the integral of f star times g prime. Integrating by parts gives a boundary term, minus the integral of the derivative of f star, times g.',
          'For functions that die away far out, the boundary term is zero, leaving minus the inner product of f prime with g. Moving the derivative across costs a minus sign, so d by d x is not Hermitian.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The factor $-i$ repairs the sign', size: 'sm',
          lines: [
            { tex: "\\Big\\langle f \\,\\Big|\\, -i\\,\\frac{\\dd g}{\\dd x}\\Big\\rangle = -i\\,\\Big\\langle f \\,\\Big|\\, \\frac{\\dd g}{\\dd x}\\Big\\rangle = +i\\,\\Big\\langle \\frac{\\dd f}{\\dd x}\\,\\Big|\\, g\\Big\\rangle", note: 'pull $-i$ out of the second slot; then use the previous result', at: 0 },
            { tex: "= \\Big\\langle -i\\,\\frac{\\dd f}{\\dd x}\\,\\Big|\\, g\\Big\\rangle", note: 'a number moved into the first slot is conjugated: $(-i)^* = +i$', at: 1 },
            { tex: '-i\\,\\frac{\\dd}{\\dd x} \\ \\text{ is Hermitian}', at: 2, box: true },
            { tex: '\\hat{p} = -i\\hbar\\,\\frac{\\dd}{\\dd x}, \\qquad \\hat{p}\\,e^{ikx} = \\hbar k\\,e^{ikx}', note: 'preview: the momentum operator of Lesson 1.9, with the real eigenvalue $\\hbar k$', at: 3 }
          ]
        },
        say: [
          'Now multiply the derivative by minus i. Pull the minus i out of the second slot and use what we just found: the derivative moves across with a minus sign, giving plus i times the inner product of f prime with g.',
          'Move that plus i into the first slot. The first slot carries the star, so a number moved there gets conjugated, and minus i is the number whose conjugate is plus i.',
          'So minus i d by d x moves across the inner product unchanged. It is Hermitian, and the minus i is exactly what repaired the sign.',
          'Multiply by h-bar and you have the momentum operator, which Lesson 1.9 derives from physics. Its eigenfunctions are the waves e to the i k x, with the real eigenvalues h-bar k.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Where this is going', cols: 3,
          cards: [
            { k: 'POSITION', head: '$\\hat x$: multiply by $x$', body: 'Hermitian, because $x$ is real.', at: 1 },
            { k: 'MOMENTUM', head: '$\\hat p = -i\\hbar\\,\\dd/\\dd x$', body: 'Hermitian thanks to the $-i$ (Lessons 1.9 and 3.4).', at: 2 },
            { k: 'THEIR COMMUTATOR', head: '$\\comm{\\hat x}{\\hat p} = i\\hbar$', body: 'Multiply $\\comm{\\hat x}{\\dd/\\dd x} = -1$ by $-i\\hbar$ (Lesson 2.8).', at: 3, accent: true }
          ]
        },
        say: [
          'Here is where this is going.',
          'Position becomes the operator that multiplies by x. It is Hermitian because x is real.',
          'Momentum becomes minus i h-bar d by d x, Hermitian thanks to that minus i.',
          'And the commutator of x and d by d x, minus one, becomes the commutator of position and momentum: i h-bar. Lesson 2.8 builds the harmonic oscillator on it.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Operators turn functions into functions; the ones we use are linear.',
            'An eigenfunction comes back as a multiple of itself, $\\hat A f = \\lambda f$: exponentials for $\\dd/\\dd x$; sines, cosines, and exponentials for $\\dd^2/\\dd x^2$.',
            'Products act right to left, and order matters: $\\comm{\\hat x}{\\dd/\\dd x} = -1$, found with a test function.',
            'Hermitian means $\\braket{f}{\\hat A g} = \\braket{\\hat A f}{g}$. $\\dd/\\dd x$ is not Hermitian; $-i\\,\\dd/\\dd x$ is.'
          ]
        },
        say: [
          'To recap.',
          'Operators turn functions into functions, and the ones we need are linear.',
          'An eigenfunction comes back as a multiple of itself. Exponentials are eigenfunctions of the first derivative, and sines, cosines, and exponentials of the second.',
          'Products of operators act right to left, and their order matters. The commutator of x and d by d x, worked out on a test function, is minus one.',
          'And minus i d by d x is Hermitian, while d by d x alone is not. That completes this unit on functions as vectors.'
        ]
      }
    ],
    explore: [
      {
        sim: 'm5Operators', title: 'Operators and eigenfunctions',
        config: { op: 'D', fn: 'exp', k: 0.5 },
        intro: 'Choose an operator $\\hat A$ and a test function $f$. The top panel shows $f$ in purple and $\\hat A f$ in gold, computed from exact derivatives. The bottom panel shows the ratio $(\\hat A f)/f$ wherever $f$ is not close to zero. When the ratio is flat, $f$ is an eigenfunction and the readout gives the eigenvalue.',
        tasks: [
          'With $\\dd/\\dd x$ and $e^{kx}$, predict the eigenvalue for $k = -1.5$, then check. Switch the function to $\\sin kx$: why is the ratio no longer flat?',
          'Choose $\\dd^2/\\dd x^2$. Predict the eigenvalue of $\\sin kx$ and of $\\cos kx$ for $k = 1.5$, then check both. Does $e^{kx}$ work too, and with what eigenvalue?',
          'Choose $x\\,\\dd/\\dd x$ and the powers $x^n$. Predict the eigenvalue for each $n$ from $0$ to $4$, then check. Is $e^{kx}$ an eigenfunction of this operator?',
          'Choose the commutator $x\\,\\dd/\\dd x - \\dd/\\dd x\\,x$ and try every test function. Predict the readout before each one. What does the operator do to any function?',
          'Choose $-\\dd^2/\\dd x^2 + x^2$ and try $e^{-x^2/2}$, then $x\\,e^{-x^2/2}$. Both are eigenfunctions. Read their eigenvalues: Lesson 2.10 meets these two functions again as the lowest states of the harmonic oscillator.'
        ]
      }
    ],
    examples: [
      {
        title: 'The commutator of $x^2$ and $\\dd/\\dd x$',
        prompt: 'Find $\\comm{\\hat{x}^2}{\\dd/\\dd x}$, where $\\hat{x}^2$ multiplies by $x^2$. Then generalize to $\\comm{g(x)}{\\dd/\\dd x}$ for any smooth function $g$.',
        steps: [
          '**Use a test function.** Let $f$ be any smooth function. The commutator acting on it is $\\comm{\\hat{x}^2}{\\tfrac{\\dd}{\\dd x}}f = x^2\\,\\dfrac{\\dd f}{\\dd x} - \\dfrac{\\dd}{\\dd x}\\big(x^2 f\\big)$.',
          '**Product rule on the second term.** $\\dfrac{\\dd}{\\dd x}\\big(x^2 f\\big) = 2x\\,f + x^2 f\'$.',
          '**Subtract.** $x^2 f\' - 2x\\,f - x^2 f\' = -2x\\,f$.',
          '**Drop the test function.** Since this holds for every $f$, $\\comm{\\hat{x}^2}{\\tfrac{\\dd}{\\dd x}} = -2x$: the commutator is the operator that multiplies by $-2x$.',
          '**Any multiplying function.** For $g(x)$ in place of $x^2$, the same steps give $g f\' - (g\' f + g f\') = -g\'f$, so $\\comm{g(x)}{\\tfrac{\\dd}{\\dd x}} = -g\'(x)$.',
          '**Check.** With $g = x$ the rule gives $-1$, the lecture’s result. With $g = x^2$ it gives $-2x$, as above.'
        ],
        takeaway: 'Commutators are always computed on a test function, and the product rule does the work. Commuting $\\dd/\\dd x$ past a function $g$ costs $-g\'$.'
      },
      {
        title: 'Is $\\dd^2/\\dd x^2$ Hermitian?',
        prompt: 'For smooth functions that vanish, along with their derivatives, as $x \\to \\pm\\infty$, decide whether $\\dd^2/\\dd x^2$ is Hermitian. Then show that $\\braket{f}{-f\'\'} \\ge 0$ for every such $f$.',
        steps: [
          '**Write the inner product.** $\\braket{f}{g\'\'} = \\int f^*\\,g\'\'\\,\\dd x$.',
          '**Integrate by parts once.** $= \\big[f^*g\'\\big]_{-\\infty}^{\\infty} - \\int (f^*)\'\\,g\'\\,\\dd x = -\\int (f\')^*\\,g\'\\,\\dd x$, since the boundary term vanishes.',
          '**Integrate by parts again.** $-\\int (f\')^*\\,g\'\\,\\dd x = -\\big[(f\')^*g\\big]_{-\\infty}^{\\infty} + \\int (f\'\')^*\\,g\\,\\dd x = \\braket{f\'\'}{g}$.',
          '**Conclusion.** $\\braket{f}{g\'\'} = \\braket{f\'\'}{g}$, so $\\dd^2/\\dd x^2$ is Hermitian. Each derivative that moves across brings a minus sign, and two minus signs cancel.',
          '**A sign.** Take $g = f$ in the middle line: $\\braket{f}{-f\'\'} = \\int (f\')^*f\'\\,\\dd x = \\int\\abs{f\'}^2\\,\\dd x \\ge 0$.',
          '**Interpretation.** So $-\\dd^2/\\dd x^2$ never gives a negative average. Multiplied by $\\hbar^2/2m$ it becomes the kinetic-energy operator, and this is why kinetic energy is never negative on average.'
        ],
        takeaway: 'Each derivative moved across an inner product costs a minus sign. An even number of derivatives is Hermitian on its own; an odd number needs a factor of $i$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'expr', tag: 'Apply a product', prompt: 'Compute $\\hat{x}\\,\\dfrac{\\dd}{\\dd x}$ acting on $f(x) = x^3$. Enter the result in terms of `x`.', answer: '3*x^3', vars: { x: [0.5, 3] }, placeholder: '...', hints: ['Right to left: differentiate first, then multiply by $x$.'], solution: 'Differentiate: $\\dfrac{\\dd}{\\dd x}x^3 = 3x^2$. Then multiply by $x$: $3x^3$. So $x^3$ is an eigenfunction of $\\hat{x}\\,\\dd/\\dd x$ with eigenvalue $3$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'An eigenvalue', prompt: 'What is the eigenvalue of $\\dd^2/\\dd x^2$ for the eigenfunction $\\cos 4x$?', answer: -16, hints: ['Differentiate twice: each derivative of $\\cos 4x$ or $\\sin 4x$ brings down a factor of $4$, with signs.'], solution: '$\\frac{\\dd}{\\dd x}\\cos 4x = -4\\sin 4x$, and $\\frac{\\dd}{\\dd x}(-4\\sin 4x) = -16\\cos 4x$. The eigenvalue is $-16$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Spot the eigenfunction', prompt: 'Which function is an eigenfunction of $\\dd/\\dd x$?', choices: ['$e^{-3x}$', '$x\\,e^{x}$', '$\\sin x$', '$x^2$'], answer: 0, why: ['Right. $\\frac{\\dd}{\\dd x}e^{-3x} = -3\\,e^{-3x}$, eigenvalue $-3$.', 'The derivative is $(1 + x)\\,e^x$, which is not a constant times $x\\,e^x$.', 'The derivative is $\\cos x$, a different function.', 'The derivative is $2x$, which is not a constant times $x^2$.'], hints: ['Differentiate each and ask whether you get a constant times the original.'], solution: 'Only $e^{-3x}$ comes back as a multiple of itself: its derivative is $-3e^{-3x}$, so it is an eigenfunction with eigenvalue $-3$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Linear or not', prompt: 'Which of these operators are linear? Select all that apply.', choices: ['$f \\mapsto x^2 f$', '$f \\mapsto f + 1$', "$f \\mapsto f'' - 3f'$", "$f \\mapsto (f')^2$", '$f \\mapsto f(x + 1)$, a shift', '$f \\mapsto \\int_0^x f(t)\\,\\dd t$'], answer: [0, 2, 4, 5], hints: ['Test each with $a\\,f + b\\,g$. A linear operator must also send the zero function to zero.'], solution: 'Multiplying by $x^2$, combining derivatives with constant coefficients, shifting the argument, and integrating from $0$ to $x$ all respect $a\\,f + b\\,g$, so they are linear. Adding $1$ is not linear: the zero function goes to $1$, not $0$. Squaring the derivative is not linear: doubling $f$ multiplies the output by four.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'Another commutator', prompt: 'Compute $\\Big(\\comm{\\tfrac{\\dd^2}{\\dd x^2}}{\\hat{x}}\\,f\\Big)(x)$ for the test function $f(x) = \\sin x$. Enter the result in terms of `x`.', answer: '2*cos(x)', vars: { x: [0.2, 3] }, placeholder: '...', hints: ['The commutator is $\\frac{\\dd^2}{\\dd x^2}(x f) - x\\,f\'\'$.', 'Differentiate $x\\sin x$ twice with the product rule.'], solution: '$(x\\sin x)\' = \\sin x + x\\cos x$ and $(x\\sin x)\'\' = 2\\cos x - x\\sin x$, while $x\\,(\\sin x)\'\' = -x\\sin x$. The difference is $2\\cos x$. In general $\\frac{\\dd^2}{\\dd x^2}(xf) - xf\'\' = 2f\'$, so $\\comm{\\tfrac{\\dd^2}{\\dd x^2}}{\\hat{x}} = 2\\,\\tfrac{\\dd}{\\dd x}$, and for $f = \\sin x$ that gives $2\\cos x$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Powers as eigenfunctions', prompt: 'The operator $x^2\\,\\dfrac{\\dd^2}{\\dd x^2}$ sends $x^\\lambda$ to a multiple of $x^\\lambda$. For which positive $\\lambda$ is that multiple equal to $6$?', answer: 3, hints: ['$\\frac{\\dd^2}{\\dd x^2}x^\\lambda = \\lambda(\\lambda - 1)\\,x^{\\lambda - 2}$.', 'You need $\\lambda(\\lambda - 1) = 6$.'], solution: '$x^2\\cdot\\lambda(\\lambda - 1)\\,x^{\\lambda - 2} = \\lambda(\\lambda - 1)\\,x^\\lambda$, so $x^\\lambda$ is an eigenfunction with eigenvalue $\\lambda(\\lambda - 1)$. Setting $\\lambda^2 - \\lambda - 6 = (\\lambda - 3)(\\lambda + 2) = 0$ gives $\\lambda = 3$ or $\\lambda = -2$; the positive one is $3$. Check: $x^2\\cdot 6x = 6x^3$.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Hermitian or not', prompt: 'On smooth functions that vanish, with all their derivatives, as $x \\to \\pm\\infty$, which operators are Hermitian? Select all that apply.', choices: ['$\\hat{x}^2$', '$i\\,\\dfrac{\\dd}{\\dd x}$', '$\\hat{x} + \\dfrac{\\dd}{\\dd x}$', '$\\dfrac{\\dd^2}{\\dd x^2}$', '$\\dfrac{\\dd^3}{\\dd x^3}$', '$i\\,\\dfrac{\\dd^3}{\\dd x^3}$'], answer: [0, 1, 3, 5], hints: ['Each derivative that moves across the inner product costs a minus sign. A factor of $i$ moved across picks up a conjugate.'], solution: 'Multiplying by the real function $x^2$ is Hermitian. Moving $\\dd/\\dd x$ across costs a minus sign, and moving $i$ across conjugates it to $-i$, so the two signs cancel and $i\\,\\dd/\\dd x$ is Hermitian (it is $-\\hat p/\\hbar$). $\\hat x + \\dd/\\dd x$ moves across as $\\hat x - \\dd/\\dd x$, so it is not Hermitian. Two derivatives cost two minus signs, which cancel: $\\dd^2/\\dd x^2$ is Hermitian. Three cost three, so $\\dd^3/\\dd x^3$ changes sign, and the factor $i$ repairs it.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A ladder preview', prompt: 'Let $\\hat{A} = \\dfrac{\\dd}{\\dd x} + \\hat{x}$ and $\\hat{B} = -\\dfrac{\\dd}{\\dd x} + \\hat{x}$. Their commutator $\\comm{\\hat A}{\\hat B}$ is a constant. Find it.', answer: 2, tolAbs: 1e-6, hints: ['Expand: $\\comm{\\hat A}{\\hat B} = \\comm{\\tfrac{\\dd}{\\dd x}}{-\\tfrac{\\dd}{\\dd x}} + \\comm{\\tfrac{\\dd}{\\dd x}}{\\hat x} + \\comm{\\hat x}{-\\tfrac{\\dd}{\\dd x}} + \\comm{\\hat x}{\\hat x}$.', 'Any operator commutes with itself, and $\\comm{\\hat x}{\\tfrac{\\dd}{\\dd x}} = -1$, so $\\comm{\\tfrac{\\dd}{\\dd x}}{\\hat x} = +1$.'], solution: 'The commutator is linear in each slot, so it splits into four pieces. The first and last vanish, because each operator commutes with itself. The middle two are $\\comm{\\tfrac{\\dd}{\\dd x}}{\\hat x} = +1$ and $\\comm{\\hat x}{-\\tfrac{\\dd}{\\dd x}} = -\\comm{\\hat x}{\\tfrac{\\dd}{\\dd x}} = +1$. The total is $2$. Check on a test function: $\\hat A\\hat B f = -f\'\' + f + x^2 f$ and $\\hat B\\hat A f = -f\'\' - f + x^2 f$, which differ by $2f$. Up to constants, these are the ladder operators that Lesson 2.9 uses to solve the harmonic oscillator.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Repairing x d/dx', prompt: 'Let $\\hat D = x\\,\\dfrac{\\dd}{\\dd x}$ act on smooth functions that vanish quickly as $x \\to \\pm\\infty$. (a) Integrate by parts to show that $\\braket{f}{\\hat D g} = -\\braket{\\hat D f}{g} - \\braket{f}{g}$. (b) Conclude that $\\hat D$ is not Hermitian, but that $\\hat Q = -i\\big(\\hat D + \\tfrac12\\big)$ is. (c) Check part (a) with $f = g = e^{-x^2}$.', hints: ['In $\\int f^*\\,x\\,g\'\\,\\dd x$, move the derivative off $g$. It then lands on the product $x f^*$, so use the product rule.', 'For (b), write $\\braket{f}{\\hat Q g} = -i\\braket{f}{\\hat D g} - \\tfrac{i}{2}\\braket{f}{g}$, substitute (a), and move the factor $i$ into the first slot, where it is conjugated.'], solution: '(a) $\\braket{f}{\\hat D g} = \\int f^*\\,x\\,g\'\\,\\dd x = \\big[x f^* g\\big]_{-\\infty}^{\\infty} - \\int (x f^*)\'\\,g\\,\\dd x$, and the boundary term vanishes. By the product rule $(x f^*)\' = f^* + x\\,(f\')^*$, so $\\braket{f}{\\hat D g} = -\\int f^* g\\,\\dd x - \\int (x f\')^* g\\,\\dd x = -\\braket{f}{g} - \\braket{\\hat D f}{g}$, using that $x$ is real. (b) A Hermitian operator would give $\\braket{f}{\\hat D g} = \\braket{\\hat D f}{g}$; instead $\\hat D$ moves across with a minus sign and an extra $-\\braket{f}{g}$. For $\\hat Q$: $\\braket{f}{\\hat Q g} = -i\\braket{f}{\\hat D g} - \\tfrac{i}{2}\\braket{f}{g} = i\\braket{\\hat D f}{g} + i\\braket{f}{g} - \\tfrac{i}{2}\\braket{f}{g} = i\\,\\big\\langle(\\hat D + \\tfrac12)f\\,\\big|\\,g\\big\\rangle$. A number moved into the first slot is conjugated, and $(-i)^* = i$, so this is $\\big\\langle -i(\\hat D + \\tfrac12)f\\,\\big|\\,g\\big\\rangle = \\braket{\\hat Q f}{g}$: $\\hat Q$ is Hermitian. (c) With $f = e^{-x^2}$, $\\hat D f = -2x^2e^{-x^2}$, so $\\braket{f}{\\hat D f} = -2\\int x^2e^{-2x^2}\\,\\dd x = -2\\cdot\\tfrac14\\sqrt{\\pi/2} = -\\tfrac12\\sqrt{\\pi/2}$, from the Gaussian table of Lesson M5.4 with $\\alpha = 2$. Since $f$ is real, $\\braket{\\hat D f}{f}$ is the same number, and $\\braket{f}{f} = \\int e^{-2x^2}\\,\\dd x = \\sqrt{\\pi/2}$. The right side of (a) is $\\tfrac12\\sqrt{\\pi/2} - \\sqrt{\\pi/2} = -\\tfrac12\\sqrt{\\pi/2}$, which matches. In quantum mechanics, $\\hbar\\hat Q$ is $\\tfrac12(\\hat x\\hat p + \\hat p\\hat x)$: the product $\\hat x\\hat p$ alone is not Hermitian, but the average of the two orders is.' }
    ],
    keyIdeas: [
      'An operator turns a function into another function. The ones quantum mechanics uses are linear: $\\hat A(af + bg) = a\\hat A f + b\\hat A g$.',
      'An eigenfunction comes back as a multiple of itself, $\\hat A f = \\lambda f$. Exponentials $e^{kx}$ are eigenfunctions of $\\dd/\\dd x$; sines, cosines, and exponentials are eigenfunctions of $\\dd^2/\\dd x^2$.',
      'Products of operators act right to left, and the order matters. The commutator $\\comm{\\hat A}{\\hat B} = \\hat A\\hat B - \\hat B\\hat A$ measures by how much.',
      'Computed on a test function, $\\comm{\\hat x}{\\dd/\\dd x} = -1$, and more generally $\\comm{g(x)}{\\dd/\\dd x} = -g\'(x)$.',
      'Hermitian means $\\braket{f}{\\hat A g} = \\braket{\\hat A f}{g}$. Integration by parts shows that $\\dd/\\dd x$ changes sign when moved across, while $-i\\,\\dd/\\dd x$, the momentum operator up to $\\hbar$, is Hermitian.'
    ],
    equations: [
      { label: 'Eigenfunction', tex: '\\hat A f = \\lambda f' },
      { label: 'Commutator', tex: '\\comm{\\hat A}{\\hat B} = \\hat A\\hat B - \\hat B\\hat A' },
      { label: 'The basic commutator', tex: '\\comm{\\hat x}{\\tfrac{\\dd}{\\dd x}} = -1' },
      { label: 'Hermitian operator', tex: '\\braket{f}{\\hat A g} = \\braket{\\hat A f}{g}' },
      { label: 'Momentum (preview)', tex: '\\hat p = -i\\hbar\\,\\frac{\\dd}{\\dd x}, \\qquad \\comm{\\hat x}{\\hat p} = i\\hbar' }
    ],
    terms: [
      { term: 'Operator', def: 'A rule that turns one function into another, such as multiplying by $x$ or taking a derivative.' },
      { term: 'Linear operator', def: 'An operator with $\\hat A(af + bg) = a\\hat A f + b\\hat A g$ for all functions $f, g$ and numbers $a, b$.' },
      { term: 'Eigenfunction', def: 'A nonzero function $f$ with $\\hat A f = \\lambda f$; the number $\\lambda$ is its eigenvalue.' },
      { term: 'Commutator', def: 'The operator $\\comm{\\hat A}{\\hat B} = \\hat A\\hat B - \\hat B\\hat A$, zero exactly when the order of $\\hat A$ and $\\hat B$ does not matter.' },
      { term: 'Test function', def: 'An arbitrary smooth function on which an operator identity is checked, so that the product rule is applied correctly.' },
      { term: 'Hermitian operator', def: 'An operator that can move across the inner product unchanged: $\\braket{f}{\\hat A g} = \\braket{\\hat A f}{g}$ for every pair of functions.' }
    ],
    further: [
      'Lesson 1.9 derives the momentum operator $-i\\hbar\\,\\dd/\\dd x$ from the motion of a wave packet, and Lesson 2.8 computes $\\comm{\\hat x}{\\hat p} = i\\hbar$ on a test function exactly as here.',
      'Lesson 3.4 proves that every observable must be Hermitian, using the integration by parts of this lesson.'
    ]
  });
})();
