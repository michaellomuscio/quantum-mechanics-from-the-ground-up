/* Part III · Unit 3 · The formalism, lessons 3.1 to 3.6 (edition 2).
   3.1 States as vectors                    3.2 Dirac notation
   3.3 Operators as matrices                3.4 Observables are Hermitian
   3.5 Eigenstates and the spectral theorem 3.6 Measurement
   Several canvas scenes are adapted from the edition-1 unit 3 file (content/u3.js).
   Every picture is a pure function of the scene state s, so seeking backward looks right. */
(function () {
  'use strict';
  const PI = Math.PI;

  // ---------- shared helpers ----------
  const deg = d => d * PI / 180;
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const easeIO = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  // piecewise keyframes [[time, value], ...], eased between neighbors
  function keyed(K, T) {
    if (T <= K[0][0]) return K[0][1];
    for (let i = 0; i + 1 < K.length; i++) if (T < K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * easeIO((T - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0]));
    return K[K.length - 1][1];
  }
  // an arrow from the origin O of a 2D diagram, in diagram units (unit = px per unit length)
  function vec2(g, O, unit, v, o) {
    o = o || {};
    const x = O[0] + v[0] * unit, y = O[1] - v[1] * unit;
    if (Math.hypot(v[0], v[1]) * unit > 4) g.arrow(O[0], O[1], x, y, { color: o.color, width: o.width || 3, head: o.head || 14, alpha: o.alpha });
    return [x, y];
  }
  function seg2(g, O, unit, a, b, o) { o = o || {}; g.line(O[0] + a[0] * unit, O[1] - a[1] * unit, O[0] + b[0] * unit, O[1] - b[1] * unit, o); }
  // a right-angle mark at corner p (px), with legs along unit directions u and v (diagram orientation, y up)
  function rightMark(g, p, u, v, size, o) {
    const s = size || 14;
    g.poly([[p[0] + u[0] * s, p[1] - u[1] * s], [p[0] + (u[0] + v[0]) * s, p[1] - (u[1] + v[1]) * s], [p[0] + v[0] * s, p[1] - v[1] * s]], Object.assign({ width: 1.5 }, o || {}));
  }
  // colored square plus a markdown label, for small legends at the top of canvas scenes
  function chip(g, key, x, y, color, md, a) {
    g.rect(x, y - 8, 16, 16, { fill: color, alpha: a });
    g.md(key, md, x + 26, y, { size: 22, color: g.c.fg2, anchor: 'w', alpha: a });
  }
  // the infinite well with width a = 1: psi_n(x) = sqrt(2) sin(n pi x) on [0, 1]
  const wpsi = (n, x) => (x < 0 || x > 1 ? 0 : Math.SQRT2 * Math.sin(n * PI * x));
  // overlap of the box ground state with a copy shifted by d (box widths)
  const boxOverlap = d => { d = Math.abs(d); return d >= 1 ? 0 : (1 - d) * Math.cos(PI * d) + Math.sin(PI * d) / PI; };
  // well components c_n = ∫ψ_n f dx of a real function f on [0, 1] (midpoint rule), and normalization
  function wellCoeffs(f, nmax, m) {
    m = m || 240;
    const out = [];
    for (let n = 1; n <= nmax; n++) { let s = 0; for (let i = 0; i < m; i++) { const x = (i + 0.5) / m; s += f(x) * wpsi(n, x); } out.push(s / m); }
    return out;
  }
  function normalizeFn(f, m) {
    m = m || 400;
    let s = 0; for (let i = 0; i < m; i++) { const x = (i + 0.5) / m; s += f(x) * f(x); }
    const k = 1 / Math.sqrt(s / m);
    return x => k * f(x);
  }
  // signed bars: values[] drawn in frame F at x = 1..n
  function bars(g, F, values, o) {
    o = o || {};
    values.forEach((v, i) => {
      const x = i + 1, y0 = F.Y(0), y1 = F.Y(v), w = (F.X(1) - F.X(0)) * (o.frac || 0.55);
      if (Math.abs(v) < 1e-4) return;
      g.rect(F.X(x) - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0), { fill: typeof o.color === 'function' ? o.color(i, v) : (o.color || g.c.purple), alpha: o.alpha === undefined ? 1 : o.alpha });
    });
  }

  // =====================================================================================
  // 3.1  States as vectors
  // =====================================================================================
  QM.lesson({
    id: 'q3l1',
    title: 'States as vectors',
    hook: 'Wave functions add and scale like arrows, and an inner product gives them lengths, angles, and components.',
    objectives: [
      'Explain why wave functions form a complex vector space, and why physical states are square-integrable functions of length one.',
      'Compute inner products $\\braket{f}{g} = \\int f^* g\\,\\dd x$ and use their three properties: linearity, conjugate symmetry, and positivity.',
      'Prove the Schwarz inequality $\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\braket{g}{g}$ and use it to bound the overlap of two states.',
      'Find the components of a state in an orthonormal basis, and check that their absolute squares add to the squared length.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.1', title: 'States as vectors', sub: 'Adding wave functions, the inner product, and the Schwarz inequality' },
        say: [
          'Welcome to Unit Three, the formalism.',
          'In Units One and Two you worked with wave functions directly: normalizing them, computing averages, and expanding them in stationary states.',
          'This unit shows the structure underneath. A wave function is a vector, and much of quantum mechanics is linear algebra done with these vectors.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Wave functions add and scale: a vector space', 'The inner product of two wave functions, recalled from Part I', 'Lengths, and the space where physical states live', 'The Schwarz inequality: no overlap beats the lengths', 'Components in a basis, and a length every basis agrees on'] },
        say: [
          'Here is the plan.',
          'First, wave functions can be added and scaled, which makes them vectors.',
          'Then we recall the inner product, which turns two functions into one number.',
          'It gives each wave function a length, and picks out the space of physical states.',
          'Next comes one new result, the Schwarz inequality, which this unit uses again and again.',
          'Finally, we describe a state by its components in a basis, and find a length that every basis agrees on.'
        ],
        hold: 1
      },
      {
        section: 'Wave functions are vectors',
        show: {
          type: 'canvas', title: 'Adding arrows, adding functions',
          draw(g, s) {
            const c = g.c;
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            // right: two well states and their sum, point by point
            const F = g.frame(600, 200, 590, 320, [0, 1], [-1.45, 2.45]);
            const f = x => wpsi(1, x), h = x => 0.8 * wpsi(2, x), fh = x => f(x) + h(x);
            if (a1 > 0) {
              g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5, alpha: a1 });
              g.text('0', F.X(0), F.Y(-1.45) + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a1 });
              g.text('a', F.X(1), F.Y(-1.45) + 22, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a1 });
              g.text('x', F.X(1) + 18, F.Y(0), { font: 'mono', size: 17, color: c.fg3, alpha: a1 });
              g.fn(F, f, { color: c.purple, width: 2.5, alpha: a1 });
              g.fn(F, h, { color: c.teal, width: 2.5, alpha: a1 });
              const up = easeIO((since(s, 1) - 0.8) / 1.8);
              g.fn(F, fh, { color: c.gold, width: 3.5, upto: up, alpha: a1 });
              g.tex('lf', '\\psi_1', F.X(0.86) + 4, F.Y(f(0.86)) - 20, { size: 26, color: c.purple, alpha: a1 });
              g.tex('lh', '0.8\\,\\psi_2', F.X(0.75), F.Y(-1.13) + 26, { size: 24, color: c.teal, alpha: a1 });
              g.tex('ls', '\\psi_1 + 0.8\\,\\psi_2', F.X(0.33), F.Y(2.18) - 24, { size: 26, color: c.gold, alpha: a1 * up });
            }
            if (a2 > 0) {
              const t = Math.max(0, since(s, 2));
              const xm = 0.1 + 0.8 * (0.5 - 0.5 * Math.cos(0.55 * t));
              const yf = f(xm), yh = h(xm);
              g.line(F.X(xm), F.Y(0), F.X(xm), F.Y(yf), { color: c.purple, width: 7, alpha: 0.8 * a2 });
              g.line(F.X(xm), F.Y(yf), F.X(xm), F.Y(yf + yh), { color: c.teal, width: 7, alpha: 0.8 * a2 });
              g.dot(F.X(xm), F.Y(yf + yh), { r: 7, color: c.gold, alpha: a2 });
              // left: two arrows tip to tail
              const O = [140, 520], u = 88, A = [2.3, 0.75], B = [0.55, 1.75];
              g.line(O[0] - 20, O[1], O[0] + 3.4 * u, O[1], { color: c.axis, width: 1.5, alpha: a2 });
              g.line(O[0], O[1] + 20, O[0], O[1] - 3.1 * u, { color: c.axis, width: 1.5, alpha: a2 });
              const tipA = vec2(g, O, u, A, { color: c.purple, width: 4, head: 16, alpha: a2 });
              const sum = [A[0] + B[0], A[1] + B[1]];
              g.arrow(tipA[0], tipA[1], O[0] + sum[0] * u, O[1] - sum[1] * u, { color: c.teal, width: 4, head: 16, alpha: a2 });
              vec2(g, O, u, sum, { color: c.gold, width: 4.5, head: 18, alpha: a2 });
              g.tex('ua', '\\vb{u}', O[0] + A[0] * u * 0.55 + 6, O[1] - A[1] * u * 0.55 + 26, { size: 28, color: c.purple, alpha: a2 });
              g.tex('ub', '\\vb{v}', tipA[0] + B[0] * u * 0.5 + 24, tipA[1] - B[1] * u * 0.5 + 6, { size: 28, color: c.teal, alpha: a2 });
              g.tex('us', '\\vb{u} + \\vb{v}', O[0] + sum[0] * u * 0.5 - 52, O[1] - sum[1] * u * 0.5 - 14, { size: 28, color: c.gold, alpha: a2 });
              g.tex('rule1', '(f + g)(x) = f(x) + g(x)', 895, 590, { size: 28, alpha: a2 });
            }
            if (a3 > 0) {
              g.tex('rule2', '(c\\,f)(x) = c\\,f(x)', 895, 640, { size: 28, alpha: a3 });
              g.tex('rule3', 'c\\,\\vb{u}: \\text{ stretched by } c', 300, 610, { size: 26, color: c.fg2, alpha: a3 });
            }
          }
        },
        say: [
          'Start with something familiar.',
          'In Unit Two you added stationary states of the square well. Here is psi one plus zero point eight psi two. The gold sum is again an allowed wave function.',
          'Arrows add tip to tail, on the left. Functions add point by point, on the right: at each x, the height of the sum is the sum of the two heights.',
          'Scaling works the same way: multiplying a function by a number multiplies its value at every point.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'What makes a set of things vectors',
          lines: [
            { tex: 'f,\\ g \\ \\text{allowed} \\;\\Longrightarrow\\; f + g \\ \\text{allowed}', note: 'closed under adding', at: 1 },
            { tex: 'f \\ \\text{allowed} \\;\\Longrightarrow\\; c\\,f \\ \\text{allowed, for every complex } c', note: 'closed under scaling', at: 2 },
            { tex: 'c_1\\psi_1 + c_2\\psi_2 + c_3\\psi_3 + \\cdots \\ \\ \\text{allowed}', note: 'every linear combination: the superposition principle', at: 3, box: true }
          ]
        },
        say: [
          'What makes objects vectors? The usual rules of algebra hold, and two operations never take you out of the set.',
          'Adding two members gives another member.',
          'So does multiplying a member by any number. Our numbers are complex, so this is a complex vector space.',
          'Together they allow every linear combination: the superposition principle. The Schrödinger equation respects it, because it is linear, so a sum of solutions is again a solution.'
        ],
        hold: 1
      },
      {
        section: 'The inner product',
        show: {
          type: 'eq', title: 'Recall: the inner product', size: 'sm',
          lines: [
            { tex: '\\braket{u}{v} = \\sum_i u_i^*\\,v_i', note: 'complex vectors (Lesson M3.3)', at: 1 },
            { tex: 'u = (1,\\ i): \\quad \\braket{u}{u} = 1 + (-i)(i) = 2, \\quad \\text{not } 1 + i^2 = 0', note: 'the conjugate keeps lengths positive', at: 2 },
            { tex: '\\braket{f}{g} = \\int f^*(x)\\,g(x)\\,\\dd x', note: 'functions: the sum over samples becomes an integral (Lesson M5.1)', at: 3, box: true },
            { tex: '\\braket{f}{f} = \\int \\abs{f(x)}^2\\,\\dd x = \\norm{f}^2', note: 'the squared length, or squared norm, of $f$', at: 4 }
          ]
        },
        say: [
          'Vectors also need lengths and angles, and the inner product supplies them.',
          'Recall from Part One the inner product of two complex vectors: multiply each component of v by the conjugate of the matching component of u, and add.',
          'The conjugate keeps lengths positive. For the vector one, i, it gives one plus one, which is two. Without it you would get one plus i squared, which is zero.',
          'For functions, the sum over closely spaced samples becomes an integral: the integral of f star times g. This is the inner product of two wave functions.',
          'The inner product of a function with itself is the integral of its absolute square: its squared length, also called its squared norm.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Three properties, and one consequence', size: 'sm',
          lines: [
            { tex: '\\braket{f}{c\\,g} = c\\,\\braket{f}{g}, \\qquad \\braket{f}{g_1 + g_2} = \\braket{f}{g_1} + \\braket{f}{g_2}', note: 'linear in the second slot', at: 1 },
            { tex: '\\braket{g}{f} = \\braket{f}{g}^*', note: 'swapping the slots conjugates the result', at: 2 },
            { tex: '\\braket{f}{f} \\ge 0, \\quad \\text{and } \\braket{f}{f} = 0 \\ \\text{only for } f = 0', note: 'positive', at: 3 },
            { tex: '\\braket{c\\,f}{g} = \\int (c\\,f)^*\\,g\\,\\dd x = c^*\\braket{f}{g}', note: 'a number leaves the first slot conjugated', at: 4, box: true }
          ]
        },
        say: [
          'Three properties do almost all the work.',
          'The inner product is linear in its second slot: a constant multiplying g comes straight out, and a sum splits in two.',
          'Swapping the slots conjugates the result, since the integral of g star times f is the conjugate of the integral of f star times g.',
          'And it is positive: a squared length is never negative, and it is zero only for the zero function.',
          'One consequence needs care. A number pulled out of the first slot comes out conjugated, because the first function carries the star.'
        ],
        hold: 1
      },
      {
        section: 'The space of states',
        show: {
          type: 'eq', title: 'Physical states have length one', size: 'sm',
          lines: [
            { tex: '\\int \\abs{\\psi(x)}^2\\,\\dd x = 1 \\quad\\Longleftrightarrow\\quad \\norm{\\psi} = 1', note: 'normalization (Lesson 1.5) in the new language', at: 0 },
            { tex: 'L^2 = \\Big\\{\\, f \\;:\\; \\int \\abs{f(x)}^2\\,\\dd x < \\infty \\,\\Big\\}', note: 'the square-integrable functions', at: 1, box: true },
            { tex: '\\int_{-\\infty}^{\\infty} \\abs{e^{ikx}}^2\\,\\dd x = \\int_{-\\infty}^{\\infty} 1\\,\\dd x = \\infty', note: 'a plane wave has infinite length', at: 2 },
            { tex: '\\abs{f + g}^2 \\le \\abs{f + g}^2 + \\abs{f - g}^2 = 2\\abs{f}^2 + 2\\abs{g}^2', note: 'expand both squares: the cross terms cancel', at: 3 }
          ]
        },
        say: [
          'Normalization now has a picture: a physical state is a vector of length one.',
          'Only a vector of finite length can be scaled to length one. Functions of finite length form the space L two, the square-integrable functions: the states of a particle on a line.',
          'A plane wave fails. Its absolute square is one everywhere, so its length is infinite, which is why Lesson one point five could not normalize it.',
          'And L two is a vector space: the absolute square of a sum is at most twice the sum of the absolute squares, so two finite lengths never add up to an infinite one.'
        ]
      },
      {
        section: 'The Schwarz inequality',
        show: {
          type: 'canvas', title: 'The Schwarz inequality',
          draw(g, s) {
            const c = g.c;
            const O = [110, 575], unit = 380;
            const ga = deg(10), f0 = deg(54);
            let fa = f0;
            if (s.cue >= 4) { const t = since(s, 4); fa = ga + (f0 - ga) * (1 - easeIO(t / 2.6) + easeIO((t - 4.8) / 2.6)); }
            const gv = [Math.cos(ga), Math.sin(ga)], fv = [0.9 * Math.cos(fa), 0.9 * Math.sin(fa)];
            const pr = fv[0] * gv[0] + fv[1] * gv[1], pv = [pr * gv[0], pr * gv[1]];
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            vec2(g, O, unit, [1.3 * gv[0], 1.3 * gv[1]], { color: c.teal, width: 3.5, head: 16, alpha: a1 });
            g.tex('gl', 'g', O[0] + 1.3 * unit * gv[0] + 24, O[1] - 1.3 * unit * gv[1], { size: 32, color: c.teal, alpha: a1 });
            if (a1 > 0 && a3 < 1) {
              // the angle between the arrows
              const ctx = g.ctx; ctx.save(); ctx.globalAlpha = a1 * (1 - a3); ctx.strokeStyle = c.fg2; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(O[0], O[1], 70, -fa, -ga); ctx.stroke(); ctx.restore();
              g.tex('th', '\\theta', O[0] + 88 * Math.cos((fa + ga) / 2), O[1] - 88 * Math.sin((fa + ga) / 2), { size: 26, color: c.fg2, alpha: a1 * (1 - a3) });
            }
            if (a3 > 0) {
              const pp = [O[0] + pv[0] * unit, O[1] - pv[1] * unit], fp = [O[0] + fv[0] * unit, O[1] - fv[1] * unit];
              g.line(O[0], O[1], pp[0], pp[1], { color: c.purple, width: 10, alpha: 0.45 * a3 });
              const hl = Math.hypot(fp[0] - pp[0], fp[1] - pp[1]);
              if (hl > 3) g.line(pp[0], pp[1], fp[0], fp[1], { color: c.gold, width: 4, alpha: a3 });
              if (hl > 22) rightMark(g, pp, [-gv[0], -gv[1]], [-gv[1], gv[0]], 15, { color: c.fg2, alpha: a3 });
              g.tex('hl', 'h', (pp[0] + fp[0]) / 2 + 24, (pp[1] + fp[1]) / 2, { size: 30, color: c.gold, alpha: a3 * g.clamp((hl - 20) / 30, 0, 1) });
              g.tex('pl', '\\alpha\\,g', O[0] + pv[0] * unit * 0.6 + 6, O[1] - pv[1] * unit * 0.6 + 34, { size: 28, color: c.soft, alpha: a3 });
            }
            vec2(g, O, unit, fv, { color: c.purple, width: 3.5, head: 16, alpha: a1 });
            g.tex('fl', 'f', O[0] + fv[0] * unit - 14, O[1] - fv[1] * unit - 24, { size: 32, color: c.purple, alpha: a1 });
            const X = 905;
            g.tex('s0', '\\vb{u}\\cdot\\vb{v} = \\abs{\\vb{u}}\\,\\abs{\\vb{v}}\\cos\\theta', X, 205, { size: 30, alpha: a1 });
            g.tex('s1', '\\abs{\\vb{u}\\cdot\\vb{v}} \\le \\abs{\\vb{u}}\\,\\abs{\\vb{v}}', X, 268, { size: 30, alpha: a1 });
            g.tex('s2', '\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\,\\braket{g}{g}', X, 380, { size: 38, color: c.soft, alpha: a2 });
            g.md('s2c', 'the Schwarz inequality, for any inner product', X, 432, { size: 21, color: c.fg2, alpha: a2 });
            g.tex('s3', 'f = \\alpha\\,g + h, \\qquad h \\perp g', X, 520, { size: 30, alpha: a3 });
            g.tex('s4', 'h = 0 \\iff f = \\alpha\\,g: \\ \\text{equality}', X, 600, { size: 28, color: c.fg2, alpha: a4 });
          }
        },
        say: [
          'Here is the one new result of this lesson.',
          'For arrows, the dot product is the product of the lengths times the cosine of the angle between them. A cosine never exceeds one, so the dot product never exceeds the product of the lengths.',
          'The Schwarz inequality says the same for any inner product, wave functions included: the absolute square of the inner product of f and g is at most the product of their squared lengths.',
          'The proof splits f into its shadow along g and a leftover piece h, perpendicular to g.',
          'As f swings toward g, the leftover shrinks, and when f lies along g it vanishes. Then the inequality is an equality.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Proof, part one: split $f$',
          lines: [
            { tex: 'f = \\alpha\\,g + h, \\qquad \\alpha = \\frac{\\braket{g}{f}}{\\braket{g}{g}}', note: 'the shadow of $f$ on $g$, plus what is left over (take $g \\ne 0$; if $g = 0$, both sides of the inequality are zero)', at: 1 },
            { tex: '\\braket{g}{h} = \\braket{g}{f - \\alpha\\,g} = \\braket{g}{f} - \\alpha\\,\\braket{g}{g}', note: 'write $h = f - \\alpha g$; the second slot is linear', at: 2 },
            { tex: '\\braket{g}{h} = \\braket{g}{f} - \\braket{g}{f} = 0', note: 'substitute $\\alpha$: so $h$ is perpendicular to $g$', at: 3, box: true }
          ]
        },
        say: [
          'Now the algebra, step by step.',
          'Write f as alpha times g, plus h, where alpha is the inner product of g with f over the squared length of g. For arrows, alpha times g is exactly the shadow.',
          'Is h perpendicular to g? Write h as f minus alpha g, and take its inner product with g. The second slot is linear, so this splits into two terms.',
          'Substitute alpha, and the squared length of g cancels. The two terms are equal, so h is perpendicular to g, as the picture promised.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Proof, part two: Pythagoras', size: 'sm',
          lines: [
            { tex: '\\braket{f}{f} = \\braket{\\alpha\\,g + h}{\\alpha\\,g + h}', note: 'the squared length of $f$', at: 0 },
            { tex: '= \\abs{\\alpha}^2\\braket{g}{g} + \\alpha^*\\braket{g}{h} + \\alpha\\,\\braket{h}{g} + \\braket{h}{h}', note: 'expand; $\\alpha$ leaves the first slot as $\\alpha^*$', at: 1 },
            { tex: '= \\abs{\\alpha}^2\\braket{g}{g} + \\braket{h}{h}', note: 'the cross terms vanish: this is Pythagoras', at: 2 },
            { tex: '\\ge \\abs{\\alpha}^2\\braket{g}{g} = \\frac{\\abs{\\braket{g}{f}}^2}{\\braket{g}{g}}', note: 'drop $\\braket{h}{h} \\ge 0$, then substitute $\\alpha$', at: 3 },
            { tex: '\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\,\\braket{g}{g}', note: 'multiply by $\\braket{g}{g}$, and use $\\abs{\\braket{g}{f}} = \\abs{\\braket{f}{g}}$', at: 4, box: true }
          ]
        },
        say: [
          'Next, the squared length of f, computed from this split.',
          'Expand into four terms. Alpha leaves the first slot conjugated, and leaves the second slot as it is.',
          'The middle terms contain the inner product of g and h, which is zero. What remains is Pythagoras: the shadow squared plus the leftover squared.',
          'The squared length of h is never negative, so dropping it can only make the right side smaller. Then substitute alpha.',
          'Multiply by the squared length of g, and that is the Schwarz inequality. Equality needs h to be zero, so f must be a multiple of g.'
        ],
        hold: 1.5
      },
      {
        section: 'Overlap',
        show: {
          type: 'canvas', title: 'How much can two states overlap?',
          draw(g, s) {
            const c = g.c;
            // the shift: fixed, then a slide out and back, then home to zero
            const D2 = [[0, 0.35], [3.6, 1.08], [5.2, 1.08], [8.4, 0.35]];
            let d = 0.35;
            if (s.cue >= 2) d = keyed(D2, since(s, 2));
            if (s.cue >= 3) { const d0 = keyed(D2, s.cues[3] - s.cues[2]); d = d0 * (1 - easeIO(since(s, 3) / 1.8)); }
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const F = g.frame(100, 215, 660, 300, [-0.15, 2.25], [-0.1, 1.62]);
            g.line(F.X(-0.15), F.Y(0), F.X(2.25), F.Y(0), { color: c.axis, width: 1.5 });
            if (a1 > 0 && d < 0.999) g.fn(F, x => wpsi(1, x) * wpsi(1, x - d), { from: d, to: 1, color: c.gold, width: 2, fill: true, fillAlpha: 0.5, alpha: a1 });
            g.fn(F, x => wpsi(1, x), { from: 0, to: 1, color: c.purple, width: 3 });
            g.fn(F, x => wpsi(1, x - d), { from: d, to: d + 1, color: c.teal, width: 3 });
            g.line(F.X(0), F.Y(0) - 8, F.X(0), F.Y(0) + 8, { color: c.fg3, width: 1.5 });
            g.line(F.X(d), F.Y(0) - 8, F.X(d), F.Y(0) + 8, { color: c.teal, width: 1.5 });
            g.text('0', F.X(0), F.Y(0) + 28, { font: 'mono', size: 17, color: c.fg3, align: 'center' });
            g.text('a', F.X(1), F.Y(0) + 28, { font: 'mono', size: 17, color: c.fg3, align: 'center' });
            if (d > 0.08) g.text('d', F.X(d), F.Y(0) + 28, { font: 'mono', size: 17, color: c.teal, align: 'center' });
            chip(g, 'k1', 110, 172, c.purple, '$\\psi_1(x)$', 1);
            chip(g, 'k2', 290, 172, c.teal, '$\\psi_1(x - d)$', 1);
            chip(g, 'k3', 510, 172, c.gold, 'their product', a1);
            // right: the overlap against the shift
            const G = g.frame(880, 225, 300, 255, [0, 1.2], [0, 1.15]);
            g.grid(G, { yticks: [0, 0.5, 1], xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2'), alpha: a1 });
            g.text('shift d', G.x + G.w, G.y + G.h + 48, { font: 'heading', size: 18, color: c.fg2, align: 'right', alpha: a1 });
            g.md('ovl', 'overlap $\\braket{\\psi_1(x)}{\\psi_1(x - d)}$', G.x - 30, G.y - 34, { size: 20, color: c.fg2, anchor: 'w', alpha: a1 });
            if (a2 > 0) g.fn(G, boxOverlap, { from: 0, to: 1.2, color: c.gold, width: 3, alpha: a2 });
            if (a3 > 0) {
              g.hline(G, 1, { color: c.fg, width: 2, alpha: a3 });
              g.text('Schwarz bound', G.X(1.2), G.Y(1) - 16, { font: 'heading', size: 17, color: c.fg, align: 'right', alpha: a3 });
            }
            const ov = boxOverlap(d);
            g.dot(G.X(Math.min(1.2, d)), G.Y(ov), { r: 8, color: c.gold, alpha: a1 });
            g.text('overlap = ' + ov.toFixed(2), 880, 590, { font: 'mono', size: 24, color: c.gold, alpha: a1 });
            g.text('shift d = ' + d.toFixed(2) + ' a', 880, 630, { font: 'mono', size: 20, color: c.fg2, alpha: a1 });
          }
        },
        say: [
          'Here is the inequality at work. Purple is the ground state of a box of width a, and teal is the same state in a box shifted over by a distance d.',
          'Their inner product is the area under the product of the two curves, shaded gold. Here it is about zero point five eight.',
          'Slide the teal box. As the boxes separate the overlap falls, and once they share no ground it is exactly zero.',
          'Both states have length one, so the Schwarz bound is one, and the overlap reaches it only when the two states coincide.',
          'In Lesson three point six the squared overlap becomes a probability, and this bound is why it never exceeds one.'
        ],
        ask: {
          q: 'Someone reports that two normalized states $\\phi$ and $\\psi$ have $\\braket{\\phi}{\\psi} = 0.8 + 0.7i$. What do you conclude?',
          choices: ['Nothing is wrong: the real part and the imaginary part are both below one', 'The report is wrong: $\\abs{0.8 + 0.7i}^2 = 1.13$, which breaks the Schwarz bound of one', 'The two states must be orthogonal', 'Only the imaginary part is suspicious, because an overlap must be real'],
          answer: 1,
          explain: 'For normalized states the Schwarz inequality says $\\abs{\\braket{\\phi}{\\psi}}^2 \\le 1 \\cdot 1 = 1$. Here $\\abs{0.8 + 0.7i}^2 = 0.64 + 0.49 = 1.13$, so no two normalized states can have this inner product. Inner products may be complex; the bound limits their size.'
        }
      },
      {
        section: 'Components',
        show: {
          type: 'canvas', title: 'Components are shadows on basis vectors',
          draw(g, s) {
            const c = g.c;
            const O = [400, 410], R = 190;
            const psiA = deg(52);
            let th = 0;
            if (s.cue >= 2) { const t = since(s, 2); th = deg(62) * Math.sin(Math.min(t, 40) * 0.42) * easeIO(t / 1.5); }
            if (s.cue >= 3) th = deg(62) * Math.sin((s.cues[3] - s.cues[2]) * 0.42) * easeIO((s.cues[3] - s.cues[2]) / 1.5);
            const e1 = [Math.cos(th), Math.sin(th)], e2 = [-Math.sin(th), Math.cos(th)];
            const p = [Math.cos(psiA), Math.sin(psiA)];
            const c1 = p[0] * e1[0] + p[1] * e1[1], c2 = p[0] * e2[0] + p[1] * e2[1];
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            seg2(g, O, R, [-1.25 * e1[0], -1.25 * e1[1]], [1.25 * e1[0], 1.25 * e1[1]], { color: c.purple, width: 1.2, alpha: 0.35 });
            seg2(g, O, R, [-1.25 * e2[0], -1.25 * e2[1]], [1.25 * e2[0], 1.25 * e2[1]], { color: c.teal, width: 1.2, alpha: 0.35 });
            g.circle(O[0], O[1], R, { color: c.grid, width: 1 });
            if (a1 > 0) {
              const f1 = [O[0] + c1 * e1[0] * R, O[1] - c1 * e1[1] * R], f2 = [O[0] + c2 * e2[0] * R, O[1] - c2 * e2[1] * R];
              const tip = [O[0] + p[0] * R, O[1] - p[1] * R];
              g.line(tip[0], tip[1], f1[0], f1[1], { color: c.fg3, width: 1.5, alpha: a1 });
              g.line(tip[0], tip[1], f2[0], f2[1], { color: c.fg3, width: 1.5, alpha: a1 });
              g.line(O[0], O[1], f1[0], f1[1], { color: c.purple, width: 9, alpha: 0.55 * a1 });
              g.line(O[0], O[1], f2[0], f2[1], { color: c.teal, width: 9, alpha: 0.55 * a1 });
              rightMark(g, f1, [-e1[0] * Math.sign(c1 || 1), -e1[1] * Math.sign(c1 || 1)], [e2[0] * Math.sign(c2 || 1), e2[1] * Math.sign(c2 || 1)], 13, { color: c.fg3, alpha: a1 });
            }
            vec2(g, O, R, e1, { color: c.purple, width: 3.5 });
            vec2(g, O, R, e2, { color: c.teal, width: 3.5 });
            // labels sit just beyond each tip, nudged sideways (basis labels one way, the state the other) so they never collide
            const tag = (key, tx, v, side, col, size) => g.tex(key, tx, O[0] + 1.16 * R * v[0] - side * 20 * v[1], O[1] - 1.16 * R * v[1] - side * 20 * v[0], { size: size, color: col });
            tag('e1', 'e_1', e1, 1, c.purple, 30);
            tag('e2', 'e_2', e2, 1, c.teal, 30);
            vec2(g, O, R, p, { color: c.gold, width: 4.5, head: 18 });
            tag('psi', '\\psi', p, -1, c.gold, 32);
            g.dot(O[0], O[1], { r: 4, color: c.fg2 });
            const bx0 = 1000, bs = 150;
            g.line(bx0, 280, bx0, 500, { color: c.axis, width: 1.5, alpha: a1 });
            [[c1, c.purple, 'c_1 = \\braket{e_1}{\\psi} = ', 330], [c2, c.teal, 'c_2 = \\braket{e_2}{\\psi} = ', 460]].forEach(([v, col, lb, y], i) => {
              g.rect(Math.min(bx0, bx0 + v * bs), y - 16, Math.abs(v) * bs, 32, { fill: col, alpha: 0.9 * a1 });
              g.tex('cl' + i, lb + (v < 0 ? '-' : '') + Math.abs(v).toFixed(2), bx0, y - 46, { size: 26, color: col, alpha: a1 });
            });
            g.tex('sum', 'c_1^2 + c_2^2 = ' + (c1 * c1 + c2 * c2).toFixed(3), bx0, 575, { size: 28, color: c.fg, alpha: a2 });
          }
        },
        say: [
          'Now components. Pick an orthonormal basis: unit vectors, perpendicular to each other. Here are two, in purple and teal, with a state psi in gold.',
          'The component of psi along a basis vector is its inner product with that vector: the length of its shadow on that axis.',
          'Rotate the basis. The components change, and one can even turn negative, but the gold arrow stays put, and the squared components always add to one.',
          'The state is the arrow itself. Its list of components depends on the basis you choose.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Components of a wave function', size: 'sm',
          lines: [
            { tex: '\\braket{\\psi_m}{\\psi_n} = \\int_0^a \\psi_m^*(x)\\,\\psi_n(x)\\,\\dd x = \\delta_{mn}', note: 'the well states are orthonormal (Lessons M5.1 and 2.5)', at: 1 },
            { tex: '\\psi(x) = \\sum_n c_n\\,\\psi_n(x)', note: 'expand any state in them', at: 2 },
            { tex: '\\braket{\\psi_m}{\\psi} = \\sum_n c_n\\,\\braket{\\psi_m}{\\psi_n} = \\sum_n c_n\\,\\delta_{mn} = c_m', note: 'the second slot is linear; only $n = m$ survives', at: 3 },
            { tex: 'c_n = \\braket{\\psi_n}{\\psi} = \\int_0^a \\psi_n^*(x)\\,\\psi(x)\\,\\dd x', note: 'Fourier’s trick from Lesson 2.6', at: 4, box: true }
          ]
        },
        say: [
          'The same works for wave functions.',
          'The square-well states are orthonormal: the inner product of psi m and psi n is one when m equals n and zero otherwise. That is the Kronecker delta.',
          'Expand any state psi in them, with components c n.',
          'Take the inner product with psi m. Linearity carries it through the sum, and orthonormality kills every term except n equals m.',
          'So the n-th component is the inner product of psi n with psi: Fourier’s trick from Lesson two point six, seen as a shadow on a basis vector.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'One length, two descriptions', size: 'sm',
          lines: [
            { tex: '\\braket{\\psi}{\\psi} = \\Big\\langle\\, \\textstyle\\sum_m c_m\\psi_m \\,\\Big|\\, \\textstyle\\sum_n c_n\\psi_n \\,\\Big\\rangle', note: 'the squared length, from the expansion', at: 0 },
            { tex: '= \\sum_m\\sum_n c_m^*\\,c_n\\,\\braket{\\psi_m}{\\psi_n}', note: 'numbers leave the first slot conjugated', at: 1 },
            { tex: '= \\sum_m\\sum_n c_m^*\\,c_n\\,\\delta_{mn} = \\sum_n \\abs{c_n}^2', note: 'only $m = n$ survives', at: 2 },
            { tex: '\\int \\abs{\\psi(x)}^2\\,\\dd x = \\sum_n \\abs{c_n}^2', note: 'the same squared length in both descriptions', at: 3, box: true }
          ]
        },
        say: [
          'One more step ties the two descriptions together: compute the squared length of psi from its expansion.',
          'Pull out the components. Those from the first slot come out conjugated, and those from the second come out as they are.',
          'Orthonormality again keeps only m equal to n, and c n star times c n is the absolute square of c n.',
          'So the integral of the absolute square of psi equals the sum of the absolute squares of its components. For a normalized state both are one: the rule from Unit Two that the energy probabilities add to one.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Wave functions add and scale like arrows, so they form a complex vector space. Physical states have length one, in $L^2$.',
            'The inner product $\\braket{f}{g} = \\int f^* g\\,\\dd x$ is linear in $g$, conjugates when the slots swap, and gives squared lengths $\\braket{f}{f}$.',
            'Schwarz: $\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\braket{g}{g}$, so two normalized states overlap by at most one.',
            'In an orthonormal basis, $c_n = \\braket{\\psi_n}{\\psi}$ and $\\sum_n \\abs{c_n}^2 = \\braket{\\psi}{\\psi}$.'
          ]
        },
        say: [
          'To recap.',
          'Wave functions add and scale like arrows: they form a complex vector space, whose vectors of length one are the physical states.',
          'The inner product is an integral with a conjugate on the first function. It is linear in the second slot, conjugates when the slots swap, and gives squared lengths.',
          'The Schwarz inequality bounds every inner product by the product of the lengths, so two normalized states overlap by at most one.',
          'And components are inner products with basis vectors, whose absolute squares add to the squared length. Next comes a notation that makes all of this almost automatic: Dirac’s kets and bras.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3aOverlap', title: 'How much do two states overlap?',
        config: { pair: 'shift' },
        intro: 'Two normalized states on a line, with the box width $a = 1$. The top panel shows them; solid lines are real parts, and lighter lines are imaginary parts when a state is complex. The middle panel shows the integrand $f^*(x)\\,g(x)$, whose area is the inner product. On the right, $\\braket{f}{g}$ is an arrow in the complex plane. The gray circle is the Schwarz bound $\\norm{f}\\norm{g} = 1$, and the faint curve is the path the arrow follows as the slider runs through its whole range.',
        tasks: [
          'With **A box state and a shifted copy**, predict the overlap at $d = 0.5a$ from the formula in Problem 8, then check it. Then find the shift that makes the overlap one half. Why does nothing change between $d = 1.0a$ and $d = 1.2a$?',
          'Choose **A packet and the same packet times a phase** and turn $\\alpha$. Before you look, predict the size of $\\braket{f}{g}$ and the path its arrow follows. Which case of the Schwarz inequality is this?',
          'Choose **A packet and the same packet with a kick**. Predict what happens to $\\abs{\\braket{f}{g}}$ as $k$ grows, then raise $k$ slowly and watch the arrow spiral inward. This packet has $\\sigma = 0.15$, so the size should be $e^{-k^2\\sigma^2/2}$. Check it at $k = 8$.',
          'Choose **Two packets of different widths**. Use Problem 7 to predict the overlap when $g$ is twice as wide as $f$, at $t = 0.4$, then check. Does any width other than $t = 0.2$ give an overlap of exactly one?',
          'Choose **A moving packet and itself**, then switch off **Conjugate the first function**. The coral arrow is $\\int f\\,g\\,\\dd x$ without the star. Raise $k_0$ and watch this would-be squared length of a perfectly good state shrink toward zero. Switch the conjugate back on. Why must the first slot carry the star?'
        ]
      }
    ],
    examples: [
      {
        title: 'A kick lowers the overlap',
        prompt: 'Let $f(x) = \\sqrt{b}\\,e^{-b\\abs{x}}$ on the whole line, with $b > 0$, and let $g(x) = f(x)\\,e^{ikx}$ be the same state given a kick of wave number $k$. Show that both are normalized, compute $\\braket{f}{g}$, check the Schwarz inequality, and compare with a constant phase, $g = e^{i\\alpha}f$.',
        steps: [
          '**Normalize $f$.** $\\braket{f}{f} = b\\displaystyle\\int_{-\\infty}^{\\infty} e^{-2b\\abs{x}}\\,\\dd x = 2b\\int_0^{\\infty} e^{-2bx}\\,\\dd x = 2b\\cdot\\frac{1}{2b} = 1$. The integrand is even, so the whole integral is twice the integral over $x > 0$.',
          '**Normalize $g$.** $\\abs{e^{ikx}} = 1$, so $\\abs{g}^2 = \\abs{f}^2$ at every point, and $\\braket{g}{g} = \\braket{f}{f} = 1$.',
          '**Set up the overlap.** $f$ is real, so $f^* = f$ and $\\braket{f}{g} = \\displaystyle\\int f\\,f\\,e^{ikx}\\,\\dd x = b\\int_{-\\infty}^{\\infty} e^{-2b\\abs{x}}\\,e^{ikx}\\,\\dd x$.',
          '**Split at zero.** For $x > 0$: $\\displaystyle\\int_0^{\\infty} e^{-(2b - ik)x}\\,\\dd x = \\frac{1}{2b - ik}$. For $x < 0$: $\\displaystyle\\int_{-\\infty}^{0} e^{(2b + ik)x}\\,\\dd x = \\frac{1}{2b + ik}$. Both converge because the real part $2b$ is positive.',
          '**Add the halves.** $\\dfrac{1}{2b - ik} + \\dfrac{1}{2b + ik} = \\dfrac{(2b + ik) + (2b - ik)}{(2b)^2 + k^2} = \\dfrac{4b}{4b^2 + k^2}$. Multiply by $b$: $\\braket{f}{g} = \\dfrac{4b^2}{4b^2 + k^2}$.',
          '**Check Schwarz.** $\\abs{\\braket{f}{g}}^2 \\le 1$ because $4b^2 \\le 4b^2 + k^2$, with equality only at $k = 0$. A kick of $k = 2b$ halves the overlap.',
          '**Compare a constant phase.** For $g = e^{i\\alpha}f$, $\\braket{f}{g} = e^{i\\alpha}\\braket{f}{f} = e^{i\\alpha}$, whose size is exactly $1$: equality in Schwarz. These two functions describe the same physical state.'
        ],
        takeaway: 'A phase that is the same everywhere leaves the overlap at full size, while a phase that varies with $x$ makes the integrand rotate and partly cancel. Splitting the integral at the kink of $\\abs{x}$ is the standard move for $e^{-b\\abs{x}}$.'
      },
      {
        title: 'The Schwarz proof with numbers',
        prompt: 'Take the complex vectors $f = (2,\\ i,\\ 1 - i)$ and $g = (1,\\ 0,\\ i)$, with three components each in an orthonormal basis. Follow the proof of the Schwarz inequality with these numbers: find $\\alpha$ and the leftover $h$, check that $h$ is perpendicular to $g$, check Pythagoras, and compare the two sides of the inequality.',
        steps: [
          '**Inner products.** $\\braket{g}{f} = 1^*\\cdot 2 + 0 + i^*\\,(1 - i) = 2 + (-i)(1 - i) = 2 - i + i^2 = 1 - i$. Also $\\braket{g}{g} = 1 + 0 + 1 = 2$ and $\\braket{f}{f} = 4 + 1 + 2 = 7$.',
          '**The shadow.** $\\alpha = \\dfrac{\\braket{g}{f}}{\\braket{g}{g}} = \\dfrac{1 - i}{2}$, so $\\alpha g = \\Big(\\dfrac{1 - i}{2},\\ 0,\\ \\dfrac{(1 - i)\\,i}{2}\\Big) = \\Big(\\dfrac{1 - i}{2},\\ 0,\\ \\dfrac{1 + i}{2}\\Big)$.',
          '**The leftover.** Subtract component by component: $h = f - \\alpha g = \\Big(\\dfrac{3 + i}{2},\\ i,\\ \\dfrac{1 - 3i}{2}\\Big)$.',
          '**Perpendicular?** $\\braket{g}{h} = 1\\cdot\\dfrac{3 + i}{2} + 0 + (-i)\\,\\dfrac{1 - 3i}{2} = \\dfrac{3 + i - i + 3i^2}{2} = \\dfrac{3 - 3}{2} = 0$. The conjugate on the components of $g$ is what makes this work.',
          '**Pythagoras.** $\\abs{\\alpha}^2\\braket{g}{g} = \\dfrac{2}{4}\\cdot 2 = 1$ and $\\braket{h}{h} = \\dfrac{10}{4} + 1 + \\dfrac{10}{4} = 6$. Their sum is $7 = \\braket{f}{f}$, as it must be.',
          '**The inequality.** $\\braket{f}{g} = \\braket{g}{f}^* = 1 + i$, so $\\abs{\\braket{f}{g}}^2 = 2$, while $\\braket{f}{f}\\braket{g}{g} = 7\\cdot 2 = 14$. Schwarz holds with plenty of room, because $h$ is long: most of $f$ points away from $g$.'
        ],
        takeaway: 'The proof is a recipe: subtract the shadow, check that the leftover is perpendicular, and add squared lengths. The length of the leftover measures how far the inequality is from being an equality.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'complex', tag: 'Inner product', prompt: 'Two complex vectors with two components each are $u = (1 + i,\\ 2)$ and $v = (3,\\ -i)$. Compute $\\braket{u}{v}$. Write your answer as $a + bi$.', answer: '3-5i', hints: ['Conjugate the components of $u$ first: $(1 - i,\\ 2)$.', 'Then $\\braket{u}{v} = (1 - i)\\cdot 3 + 2\\cdot(-i)$.'], solution: '$\\braket{u}{v} = u_1^*v_1 + u_2^*v_2 = (1 - i)(3) + (2)(-i) = 3 - 3i - 2i = 3 - 5i$. Check: swapping the slots should conjugate the result, and indeed $\\braket{v}{u} = 3^*(1 + i) + (-i)^*(2) = 3 + 3i + 2i = 3 + 5i$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'The first slot', prompt: 'For any two wave functions $f$ and $g$, which expression equals $\\braket{2i\\,f}{g}$?', choices: ['$2i\\,\\braket{f}{g}$', '$-2i\\,\\braket{f}{g}$', '$2\\,\\braket{f}{g}$', '$-2i\\,\\braket{g}{f}$'], answer: 1, why: ['That would be right for the second slot. In the first slot the number comes out conjugated.', 'The first function carries the star: $\\int (2i f)^* g\\,\\dd x = (2i)^*\\int f^* g\\,\\dd x = -2i\\braket{f}{g}$.', 'Conjugating $2i$ gives $-2i$: only the sign of the imaginary part flips.', 'Swapping the slots conjugates the bracket too, so this is $-2i\\braket{f}{g}^*$, which differs in general.'], hints: ['Write the inner product as an integral. The first function appears with a star.'], solution: '$\\braket{2i f}{g} = \\int (2i\\,f)^*\\,g\\,\\dd x = (2i)^*\\int f^*g\\,\\dd x = -2i\\,\\braket{f}{g}$. A number pulled out of the first slot is conjugated.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Schwarz bound', prompt: 'Two functions have $\\braket{f}{f} = 4$ and $\\braket{g}{g} = 9$. What is the largest value that $\\abs{\\braket{f}{g}}$ could possibly have?', answer: 6, hints: ['Use $\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\braket{g}{g}$.'], solution: '$\\abs{\\braket{f}{g}}^2 \\le 4 \\cdot 9 = 36$, so $\\abs{\\braket{f}{g}} \\le 6$. The value $6$ is reached only when $g$ is a multiple of $f$. For example $g = \\tfrac32 f$ has squared length $\\tfrac94 \\cdot 4 = 9$ and gives $\\braket{f}{g} = \\tfrac32\\cdot 4 = 6$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Components', prompt: 'A state of the square well has components $c_1 = 0.6$, $c_2 = 0.48i$, and $c_3$, and all other components are zero. The state is normalized, and $c_3$ is real and positive. Find $c_3$.', answer: 0.64, hints: ['For a normalized state, $\\sum_n \\abs{c_n}^2 = 1$.', '$\\abs{0.48i}^2 = 0.2304$.'], solution: '$\\abs{c_3}^2 = 1 - \\abs{0.6}^2 - \\abs{0.48i}^2 = 1 - 0.36 - 0.2304 = 0.4096$, so $c_3 = 0.64$. The factor $i$ in $c_2$ does not change its size.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'Square-integrable', prompt: 'Which of these functions on the whole real line are square-integrable, that is, belong to $L^2$? Select all that apply.', choices: ['$e^{-x^2}\\cos 5x$', '$\\dfrac{1}{\\sqrt{1 + x^2}}$', '$e^{3ix}$', '$\\ln\\abs{x}$ for $\\abs{x} < 1$, and $0$ elsewhere', '$\\abs{x}^{-1/2}$ for $\\abs{x} < 1$, and $0$ elsewhere', '$\\dfrac{x}{1 + x^2}$'], answer: [0, 1, 3, 5], hints: ['Square each function first, then ask whether the area under the square is finite. Check large $\\abs{x}$ and any point where the function blows up.', 'Near zero, $\\int_0^1 x^{-p}\\,\\dd x$ is finite only for $p < 1$. Far out, $\\int_1^{\\infty} x^{-p}\\,\\dd x$ is finite only for $p > 1$. A logarithm blows up more slowly than any power of $1/x$.'], solution: '(a) $\\abs{f}^2 \\le e^{-2x^2}$, whose integral is finite: yes. (b) $\\abs{f}^2 = 1/(1 + x^2)$, and $\\int_{-\\infty}^{\\infty}\\dd x/(1 + x^2) = \\pi$: yes, even though $\\int\\abs{f}\\,\\dd x$ itself diverges. (c) $\\abs{e^{3ix}}^2 = 1$ everywhere, so the area is infinite: no. (d) $\\abs{f}^2 = (\\ln\\abs{x})^2$. With $x = e^{-t}$, $\\int_0^1 (\\ln x)^2\\,\\dd x = \\int_0^{\\infty} t^2 e^{-t}\\,\\dd t = 2$ (by parts, twice), so the whole area is $4$: yes, although the function blows up at $0$. (e) $\\abs{f}^2 = \\abs{x}^{-1}$, whose integral diverges at $0$: no. (f) $\\abs{f}^2 = x^2/(1 + x^2)^2$ falls off like $1/x^2$, so the area is finite (it is $\\pi/2$): yes.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'An integral by parts', prompt: 'On the interval $0 \\le x \\le 1$, compute the inner product $\\braket{f}{g}$ of $f(x) = e^{i\\pi x}$ and $g(x) = x$. Give the real and imaginary parts to three decimal places, as $a + bi$.', answer: '-0.2026-0.3183i', tol: 0.002, hints: ['The first function is conjugated: $\\braket{f}{g} = \\int_0^1 e^{-i\\pi x}\\,x\\,\\dd x$.', 'Integrate by parts with $u = x$ and $v = \\dfrac{i}{\\pi}e^{-i\\pi x}$; check that $v\' = e^{-i\\pi x}$.'], solution: 'With the conjugate, $\\braket{f}{g} = \\int_0^1 x\\,e^{-i\\pi x}\\,\\dd x$. Take $u = x$ and $v = \\dfrac{i}{\\pi}e^{-i\\pi x}$, since $v\' = \\dfrac{i}{\\pi}(-i\\pi)e^{-i\\pi x} = e^{-i\\pi x}$. Then $\\int_0^1 x\\,e^{-i\\pi x}\\dd x = \\Big[\\dfrac{i x}{\\pi}e^{-i\\pi x}\\Big]_0^1 - \\dfrac{i}{\\pi}\\int_0^1 e^{-i\\pi x}\\,\\dd x$. The boundary term is $\\dfrac{i}{\\pi}e^{-i\\pi} = -\\dfrac{i}{\\pi}$. The remaining integral is $\\Big[\\dfrac{e^{-i\\pi x}}{-i\\pi}\\Big]_0^1 = \\dfrac{-1 - 1}{-i\\pi} = -\\dfrac{2i}{\\pi}$, so the second term is $-\\dfrac{i}{\\pi}\\Big(-\\dfrac{2i}{\\pi}\\Big) = \\dfrac{2i^2}{\\pi^2} = -\\dfrac{2}{\\pi^2}$. Altogether $\\braket{f}{g} = -\\dfrac{2}{\\pi^2} - \\dfrac{i}{\\pi} \\approx -0.203 - 0.318i$. Forgetting the conjugate gives $-0.203 + 0.318i$ instead, so the sign of the imaginary part is the test.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'Two widths', prompt: 'Two normalized Gaussian states centered at the same point have different widths: $\\psi_s(x) = (2\\pi s^2)^{-1/4}e^{-x^2/4s^2}$, and $\\psi_t(x)$, the same with $t$ in place of $s$. Find their overlap $\\braket{\\psi_s}{\\psi_t}$. Enter it in terms of `s` and `t`.', answer: 'sqrt(2*s*t/(s^2+t^2))', vars: { s: [0.3, 3], t: [0.3, 3] }, placeholder: 'sqrt(...)', hints: ['Multiply the exponentials: $e^{-x^2/4s^2}e^{-x^2/4t^2} = e^{-\\beta x^2}$ with $\\beta = \\dfrac{1}{4s^2} + \\dfrac{1}{4t^2} = \\dfrac{s^2 + t^2}{4s^2t^2}$.', 'Use $\\int e^{-\\beta x^2}\\dd x = \\sqrt{\\pi/\\beta}$ from Lesson M2.4.'], solution: 'Both functions are real, so $\\braket{\\psi_s}{\\psi_t} = (2\\pi s^2)^{-1/4}(2\\pi t^2)^{-1/4}\\int e^{-\\beta x^2}\\dd x$ with $\\beta = \\dfrac{s^2 + t^2}{4s^2t^2}$. The prefactor is $(2\\pi s t)^{-1/2}$ and the integral is $\\sqrt{\\pi/\\beta} = \\sqrt{\\dfrac{4\\pi s^2t^2}{s^2 + t^2}}$. Multiplying, $\\braket{\\psi_s}{\\psi_t} = \\sqrt{\\dfrac{4\\pi s^2 t^2}{2\\pi s t\\,(s^2 + t^2)}} = \\sqrt{\\dfrac{2st}{s^2 + t^2}}$. Because $s^2 + t^2 - 2st = (s - t)^2 \\ge 0$, this is at most one, as Schwarz requires, with equality only when $s = t$. Widths that differ by a factor of two give $\\sqrt{4/5} \\approx 0.894$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Sliding boxes', prompt: 'The ground state of a box on $0 \\le x \\le a$ is $\\psi_1(x) = \\sqrt{2/a}\\,\\sin(\\pi x/a)$. Its overlap with the same state in a box shifted to $d \\le x \\le a + d$, for $0 \\le d \\le a$, is $O = \\int_d^a \\psi_1(x)\\,\\psi_1(x - d)\\,\\dd x$. Show that $O = (1 - \\delta)\\cos\\pi\\delta + \\dfrac{\\sin\\pi\\delta}{\\pi}$ with $\\delta = d/a$, then find the shift that makes the overlap one half. Give $d/a$ to three decimal places.', answer: 0.3934, tol: 0.005, hints: ['Substitute $u = x/a$, then use $2\\sin A\\sin B = \\cos(A - B) - \\cos(A + B)$ with $A = \\pi u$ and $B = \\pi(u - \\delta)$.', 'The integral becomes $\\int_\\delta^1 \\big[\\cos\\pi\\delta - \\cos\\pi(2u - \\delta)\\big]\\dd u$. Then solve $O = \\tfrac12$ numerically: $O = 0.579$ at $\\delta = 0.35$ and $0.400$ at $\\delta = 0.45$.'], solution: 'With $u = x/a$, $\\dd x = a\\,\\dd u$, and the factor $2/a$ from the two normalizations, $O = 2\\int_\\delta^1 \\sin(\\pi u)\\sin\\big(\\pi(u - \\delta)\\big)\\,\\dd u$. The product-to-sum identity turns the integrand into $\\cos\\pi\\delta - \\cos\\pi(2u - \\delta)$. The first term integrates to $(1 - \\delta)\\cos\\pi\\delta$. The second gives $-\\Big[\\dfrac{\\sin\\pi(2u - \\delta)}{2\\pi}\\Big]_\\delta^1 = -\\dfrac{\\sin\\pi(2 - \\delta) - \\sin\\pi\\delta}{2\\pi} = \\dfrac{\\sin\\pi\\delta}{\\pi}$, because $\\sin\\pi(2 - \\delta) = -\\sin\\pi\\delta$. So $O = (1 - \\delta)\\cos\\pi\\delta + \\dfrac{\\sin\\pi\\delta}{\\pi}$. Checks: $O = 1$ at $\\delta = 0$ (identical states, equality in Schwarz) and $O = 0$ at $\\delta = 1$ (no shared ground). Bisection: $O = 0.506$ at $\\delta = 0.39$ and $0.488$ at $\\delta = 0.40$, so $\\delta \\approx 0.393$. A shift of about four tenths of the box width halves the overlap.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The best approximation', prompt: 'Keep only the first $N$ well states. Show that among all combinations $\\phi = \\sum_{n=1}^{N} a_n\\psi_n$, the one closest to a given state $\\psi$, meaning the one with the smallest $\\norm{\\psi - \\phi}$, has $a_n = c_n = \\braket{\\psi_n}{\\psi}$. Show that the smallest squared distance is $\\braket{\\psi}{\\psi} - \\sum_{n=1}^{N}\\abs{c_n}^2$, and deduce that $\\sum_{n=1}^{N}\\abs{c_n}^2 \\le \\braket{\\psi}{\\psi}$ for every $N$.', hints: ['Expand $D = \\braket{\\psi - \\phi}{\\psi - \\phi}$ into four terms, and use orthonormality on each.', 'Aim for $D = \\braket{\\psi}{\\psi} - \\sum_n\\abs{c_n}^2 + \\sum_n\\abs{a_n - c_n}^2$.'], solution: 'Expand: $D = \\braket{\\psi}{\\psi} - \\braket{\\psi}{\\phi} - \\braket{\\phi}{\\psi} + \\braket{\\phi}{\\phi}$. By linearity and orthonormality, $\\braket{\\phi}{\\psi} = \\sum_n a_n^*c_n$, $\\braket{\\psi}{\\phi} = \\sum_n a_n c_n^*$, and $\\braket{\\phi}{\\phi} = \\sum_n\\abs{a_n}^2$. Since $\\abs{a_n - c_n}^2 = \\abs{a_n}^2 - a_n c_n^* - a_n^* c_n + \\abs{c_n}^2$, this rearranges to $D = \\braket{\\psi}{\\psi} - \\sum_n\\abs{c_n}^2 + \\sum_n\\abs{a_n - c_n}^2$. Only the last sum depends on the $a_n$. It is never negative, and it is zero exactly when every $a_n = c_n$, so that is the best choice, and the smallest squared distance is $\\braket{\\psi}{\\psi} - \\sum_{n \\le N}\\abs{c_n}^2$. A squared distance cannot be negative, which gives $\\sum_{n \\le N}\\abs{c_n}^2 \\le \\braket{\\psi}{\\psi}$, known as Bessel’s inequality. For the well states the distance shrinks to zero as $N$ grows, and the inequality becomes the equality of the lecture.' }
    ],
    keyIdeas: [
      'Wave functions can be added and multiplied by complex numbers without leaving the set of allowed states, so they form a complex vector space. Superposition is vector addition.',
      'The inner product $\\braket{f}{g} = \\int f^* g\\,\\dd x$ is linear in its second slot, conjugate-symmetric, and positive. A number leaves the first slot conjugated.',
      'Physical states are vectors of length one in $L^2$, the space of square-integrable functions. A plane wave has infinite length and is not one of them.',
      'The Schwarz inequality $\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\braket{g}{g}$ holds with equality only when one vector is a multiple of the other, so two normalized states overlap by at most one.',
      'In an orthonormal basis the components are inner products, $c_n = \\braket{\\psi_n}{\\psi}$, and their absolute squares add to the squared length in every basis.'
    ],
    equations: [
      { label: 'Inner product of functions', tex: '\\braket{f}{g} = \\int f^*(x)\\,g(x)\\,\\dd x' },
      { label: 'Conjugate symmetry', tex: '\\braket{g}{f} = \\braket{f}{g}^*, \\qquad \\braket{c\\,f}{g} = c^*\\braket{f}{g}' },
      { label: 'Schwarz inequality', tex: '\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\,\\braket{g}{g}' },
      { label: 'Components and length', tex: 'c_n = \\braket{\\psi_n}{\\psi}, \\qquad \\sum_n \\abs{c_n}^2 = \\braket{\\psi}{\\psi}' }
    ],
    terms: [
      { term: 'Vector space', def: 'A set whose members can be added and multiplied by numbers without leaving the set. Wave functions form one over the complex numbers.' },
      { term: 'Inner product', def: 'The number $\\braket{f}{g} = \\int f^* g\\,\\dd x$. It is linear in $g$, satisfies $\\braket{g}{f} = \\braket{f}{g}^*$, and gives squared lengths $\\braket{f}{f} \\ge 0$.' },
      { term: 'Norm', def: 'The length $\\norm{f} = \\sqrt{\\braket{f}{f}}$ of a vector. A normalized state has $\\norm{\\psi} = 1$.' },
      { term: 'Square-integrable function', def: 'A function with $\\int \\abs{f}^2\\,\\dd x < \\infty$. Together they form $L^2$, the state space of a particle on a line.' },
      { term: 'Schwarz inequality', def: '$\\abs{\\braket{f}{g}}^2 \\le \\braket{f}{f}\\braket{g}{g}$, with equality only when one vector is a multiple of the other.' },
      { term: 'Orthonormal basis', def: 'Vectors of length one, perpendicular in pairs, $\\braket{\\psi_m}{\\psi_n} = \\delta_{mn}$, from which every vector of the space can be built.' },
      { term: 'Kronecker delta', def: '$\\delta_{mn} = 1$ when $m = n$ and $0$ otherwise.' }
    ],
    further: [
      'A fine point: two functions that differ only at isolated points have the same inner product with everything, so strictly an element of $L^2$ is a class of such functions. Physics never needs to worry about this.',
      'The Schwarz inequality is also called the Cauchy–Schwarz inequality. Cauchy proved the version for sums, and the version for integrals followed later in the nineteenth century.'
    ]
  });

  // =====================================================================================
  // 3.2  Dirac notation
  // =====================================================================================
  QM.lesson({
    id: 'q3l2',
    title: 'Dirac notation',
    hook: 'Kets, bras, and brackets: a compact way to write everything you already know about states and inner products.',
    objectives: [
      'Read and write kets, bras, and brackets, and turn a ket into its bra by conjugating the coefficients.',
      'Translate any bracket into a sum over components and into an integral over $x$, and compute brackets of small vectors.',
      'Expand a ket as $\\ket{\\psi} = \\sum_n \\ket{n}\\braket{n}{\\psi}$ and use the completeness relation $\\sum_n \\ket{n}\\bra{n} = 1$.',
      'Explain why $\\psi(x) = \\braket{x}{\\psi}$ and the components $c_n = \\braket{n}{\\psi}$ describe the same ket.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.2', title: 'Dirac notation', sub: 'Kets, bras, and brackets: new names for things you already know' },
        say: [
          'In the last lesson, wave functions became vectors.',
          'This lesson introduces the notation physicists use for those vectors, invented by Paul Dirac. It looks unusual at first, but every symbol stands for something you already know.',
          'We will go slowly, and translate each new symbol back into sums and integrals.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why a new notation: a state is not its list of components', 'Kets: a symbol for the state itself', 'Bras and brackets: the inner product in two halves', 'Expanding a ket, and the number one in disguise', 'One ket, two descriptions: $\\psi(x)$ and $c_n$'] },
        say: [
          'Here is the plan.',
          'First, why a new notation is worth learning.',
          'Then kets, the symbol for a state itself.',
          'Then bras, which split the inner product into two halves.',
          'Next, we expand a ket in a basis, and find the number one in disguise.',
          'Finally, we see the wave function and the energy components as two descriptions of one ket.'
        ],
        hold: 1
      },
      {
        section: 'Why a new notation',
        show: {
          type: 'canvas', title: 'Which list is the state?',
          draw(g, s) {
            const c = g.c;
            const O = [330, 420], R = 205;
            const pa = deg(50), tb = deg(35);
            const p = [Math.cos(pa), Math.sin(pa)];
            const eA = [[1, 0], [0, 1]], eB = [[Math.cos(tb), Math.sin(tb)], [-Math.sin(tb), Math.cos(tb)]];
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const axis = (v, col, k, lab) => {
              seg2(g, O, R, [-1.2 * v[0], -1.2 * v[1]], [1.2 * v[0], 1.2 * v[1]], { color: col, width: 1.6, alpha: 0.6 });
              g.tex(k, lab, O[0] + 1.3 * R * v[0], O[1] - 1.3 * R * v[1], { size: 22, color: col });
            };
            axis(eA[0], c.purple, 'ax1', '\\text{A}_1'); axis(eA[1], c.teal, 'ax2', '\\text{A}_2');
            axis(eB[0], c.coral, 'bx1', '\\text{B}_1'); axis(eB[1], c.sky, 'bx2', '\\text{B}_2');
            const pulse = s.cue >= 1 ? 1 + 0.5 * Math.max(0, 1 - since(s, 1) / 1.2) : 1;
            vec2(g, O, R, p, { color: c.gold, width: 4.5 * pulse, head: 18 });
            g.dot(O[0], O[1], { r: 4, color: c.fg2 });
            const pA = [p[0], p[1]], pB = [p[0] * eB[0][0] + p[1] * eB[0][1], p[0] * eB[1][0] + p[1] * eB[1][1]];
            g.md('la', 'in basis A: $(' + pA[0].toFixed(2) + ',\\ ' + pA[1].toFixed(2) + ')$', 760, 250, { size: 26, color: c.fg, anchor: 'w' });
            g.md('lb', 'in basis B: $(' + pB[0].toFixed(2) + ',\\ ' + pB[1].toFixed(2) + ')$', 760, 310, { size: 26, color: c.fg, anchor: 'w' });
            g.md('one', 'two lists, one arrow', 760, 370, { size: 22, color: c.gold, anchor: 'w', alpha: a1 });
            g.md('wf', 'For a wave function: $\\psi(x)$ and the list $c_n$ describe one state.', 760, 465, { size: 24, color: c.fg2, anchor: 'w', width: 430, alpha: a2 });
            g.tex('ket', '\\ket{\\psi}', O[0] + 1.12 * R * p[0] - 34, O[1] - 1.12 * R * p[1] - 20, { size: 40, color: c.gold, alpha: a3 });
            g.md('ketc', 'Dirac’s symbol for the state itself', 760, 570, { size: 24, color: c.gold, anchor: 'w', alpha: a3 });
          }
        },
        say: [
          'Start with a question. In the last lesson one state had different components in different bases. So which list of components is the state?',
          'Neither. The state is the arrow itself. Each basis gives a different list, and each list is a description of the same arrow.',
          'Wave functions are the same: psi of x and the list of components c n are two descriptions of one state.',
          'Dirac gave the state its own symbol, one that commits to no basis at all.'
        ]
      },
      {
        section: 'Kets',
        show: {
          type: 'eq', title: 'Kets',
          lines: [
            { tex: '\\ket{\\psi}', note: 'read “ket psi”: the state itself, before any basis is chosen', at: 1, size: 50 },
            { tex: '\\ket{\\psi} \\;\\to\\; \\begin{pmatrix} c_1 \\\\ c_2 \\\\ c_3 \\\\ \\vdots \\end{pmatrix}', note: 'choose a basis: a column of components', at: 2 },
            { tex: '\\ket{n} \\ \\text{has the wave function } \\psi_n(x), \\qquad \\ket{\\psi} = \\sum_n c_n\\ket{n}', note: 'basis kets get short labels', at: 3 },
            { tex: '\\ket{\\psi} + \\ket{\\phi}, \\qquad c\\,\\ket{\\psi}', note: 'kets add and scale like any vectors', at: 4 }
          ]
        },
        say: [
          'Here is Dirac’s symbol.',
          'A vertical bar, the name of the state, and an angle bracket. It is read ket psi, and it means the state itself, before any basis is chosen.',
          'Choose a basis, and the ket becomes a column of components, like a vector in Part One.',
          'Basis kets get the shortest labels. The ket n is the n-th stationary state of the well, whose wave function is psi n of x. Any state is a sum of components times these kets.',
          'And kets are vectors, so they add and scale like vectors.'
        ]
      },
      {
        section: 'Bras and brackets',
        show: {
          type: 'canvas', title: 'Bras: rows of conjugates',
          draw(g, s) {
            const c = g.c;
            const col = [[260, 300], [260, 370], [260, 440]];
            const row = [[600, 370], [690, 370], [780, 370]];
            g.tex('ketl', '\\ket{\\psi}', 260, 205, { size: 40, color: c.purple });
            g.poly([[228, 260], [218, 260], [218, 480], [228, 480]], { color: c.fg2, width: 2 });
            g.poly([[292, 260], [302, 260], [302, 480], [292, 480]], { color: c.fg2, width: 2 });
            col.forEach((p, k) => g.tex('ck' + k, 'c_' + (k + 1), p[0], p[1], { size: 30 }));
            g.md('ketcap', 'ket: a column', 260, 535, { size: 22, color: c.fg2 });
            const u = s.cue >= 1 ? g.U.easeInOut(since(s, 1) / 1.4) : 0;
            const aB = g.alpha(s, 1, 0.3);
            row.forEach((p, k) => {
              const x = g.lerp(col[k][0], p[0], u), y = g.lerp(col[k][1], p[1], u);
              g.tex('cb' + k, u > 0.6 ? 'c_' + (k + 1) + '^{*}' : 'c_' + (k + 1), x, y, { size: 30, color: u > 0.6 ? c.teal : c.fg, alpha: aB });
            });
            const aR = g.ease((u - 0.7) / 0.3);
            g.poly([[570, 340], [560, 340], [560, 400], [570, 400]], { color: c.fg2, width: 2, alpha: aR });
            g.poly([[810, 340], [820, 340], [820, 400], [810, 400]], { color: c.fg2, width: 2, alpha: aR });
            g.tex('bral', '\\bra{\\psi}', 690, 278, { size: 40, color: c.teal, alpha: aR });
            g.md('bracap', 'bra: a row of conjugates', 690, 450, { size: 22, color: c.fg2, alpha: aR });
            g.tex('brk', '\\braket{\\psi}{\\psi} = c_1^*c_1 + c_2^*c_2 + c_3^*c_3 = \\abs{c_1}^2 + \\abs{c_2}^2 + \\abs{c_3}^2', 690, 560, { size: 28, alpha: g.alpha(s, 2) });
            g.md('brkcap', 'bra times ket: a single number', 690, 612, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
            const a3 = g.alpha(s, 3);
            g.md('bk', '$\\langle\\,$ **bra** $\\,|\\,$ **ket** $\\,\\rangle$', 1060, 330, { size: 34, alpha: a3 });
            g.md('bk2', 'together: a **bracket**', 1060, 395, { size: 26, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Every ket has a partner, called a bra, written with the bracket facing the other way. This is the bra psi.',
          'In a basis, the bra is a row instead of a column, and every entry is conjugated. Watch the components move into a row and pick up stars.',
          'A bra followed by a ket closes into a bracket: a row times a column, which is a single number. For a normalized state, the bracket of psi with itself is one.',
          'So the inner product from the last lesson has been split into two halves, a bra and a ket. Together they make a bracket.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'One bracket, three notations',
          lines: [
            { tex: '\\braket{\\phi}{\\psi}', note: 'Dirac: the bra phi meets the ket psi', at: 1 },
            { tex: '= \\begin{pmatrix} d_1^* & d_2^* & \\cdots \\end{pmatrix}\\begin{pmatrix} c_1 \\\\ c_2 \\\\ \\vdots \\end{pmatrix} = \\sum_n d_n^*\\,c_n', note: '$d_n$ from $\\phi$, $c_n$ from $\\psi$: row times column', at: 2 },
            { tex: '= \\int \\phi^*(x)\\,\\psi(x)\\,\\dd x', note: 'functions: the integral of Lesson 3.1', at: 3, box: true }
          ]
        },
        say: [
          'Here is one bracket in three notations. They always agree.',
          'In Dirac notation, the bra phi meets the ket psi.',
          'In components, call those of phi d n and those of psi c n. The row of conjugated d n multiplies the column of c n: the sum of d n star times c n.',
          'As functions, it is the integral of phi star times psi, the inner product of the last lesson. One number, three ways of writing it.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'A bracket with numbers',
          lines: [
            { tex: '\\ket{\\phi} = \\begin{pmatrix} 2 \\\\ i \\end{pmatrix}, \\qquad \\ket{\\psi} = \\begin{pmatrix} 1 + i \\\\ 3 \\end{pmatrix}', at: 1 },
            { tex: '\\bra{\\phi} = \\begin{pmatrix} 2 & -i \\end{pmatrix}', note: 'turn the column on its side, and conjugate each entry', at: 2 },
            { tex: '\\braket{\\phi}{\\psi} = 2\\,(1 + i) + (-i)(3) = 2 + 2i - 3i = 2 - i', note: 'row times column', at: 3, box: true },
            { tex: '\\braket{\\psi}{\\phi} = (1 - i)(2) + (3)(i) = 2 + i = \\braket{\\phi}{\\psi}^*', note: 'the other order gives the conjugate', at: 4 }
          ]
        },
        say: [
          'Let us compute one.',
          'Take the ket phi with components two and i, and the ket psi with components one plus i, and three.',
          'The bra phi is the row two, minus i: the column turned on its side, with each entry conjugated.',
          'Row times column: two times one plus i, plus minus i times three. That is two minus i.',
          'In the other order, the bra psi meets the ket phi, and the answer is two plus i: the conjugate, just as the swap rule says.'
        ],
        ask: { q: 'If $\\ket{\\chi} = 3i\\ket{\\psi}$, which is the bra $\\bra{\\chi}$?', choices: ['$3i\\bra{\\psi}$', '$-3i\\bra{\\psi}$', '$3\\bra{\\psi}$', '$\\bra{\\psi}$, because a bra ignores numbers'], answer: 1, explain: 'Turning a ket into a bra conjugates every number in front of it, and $(3i)^* = -3i$. This is the rule from Lesson 3.1 that a number leaves the first slot of an inner product conjugated: $\\braket{\\chi}{\\phi} = -3i\\braket{\\psi}{\\phi}$.' }
      },
      {
        section: 'Expanding a ket',
        show: {
          type: 'eq', title: 'Components are brackets', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi} = \\sum_n c_n\\ket{n}', note: 'expand in the well basis', at: 1 },
            { tex: '\\braket{m}{n} = \\int \\psi_m^*(x)\\,\\psi_n(x)\\,\\dd x = \\delta_{mn}', note: 'orthonormality, in both notations', at: 2 },
            { tex: '\\braket{m}{\\psi} = \\sum_n c_n\\braket{m}{n} = \\sum_n c_n\\,\\delta_{mn} = c_m', note: 'the bra $m$ picks out one component', at: 3 },
            { tex: 'c_n = \\braket{n}{\\psi} = \\int \\psi_n^*(x)\\,\\psi(x)\\,\\dd x', note: 'Fourier’s trick (Lesson 2.6), as a bracket', at: 4, box: true }
          ]
        },
        say: [
          'Now the payoff.',
          'Expand the ket psi in the well basis, with components c n.',
          'Orthonormality, the integral of psi m star times psi n, now reads: the bracket of m and n is the Kronecker delta.',
          'Let the bra m act on the expansion. Each term becomes c n times the bracket of m and n, and only n equal to m survives.',
          'So every component is a bracket: c n is the bra n meeting the ket psi. Translated into functions, it is the integral of psi n star times psi, which is Fourier’s trick again.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Putting the components back',
          draw(g, s) {
            const c = g.c;
            const O = [200, 540], R = 300;
            const pa = deg(55), p = [Math.cos(pa), Math.sin(pa)];
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            seg2(g, O, R, [-0.15, 0], [1.15, 0], { color: c.purple, width: 1.6, alpha: 0.7 });
            seg2(g, O, R, [0, -0.15], [0, 1.15], { color: c.teal, width: 1.6, alpha: 0.7 });
            g.tex('k1', '\\ket{1}', O[0] + 1.22 * R, O[1], { size: 28, color: c.purple });
            g.tex('k2', '\\ket{2}', O[0], O[1] - 1.22 * R, { size: 28, color: c.teal });
            const tip = [O[0] + p[0] * R, O[1] - p[1] * R];
            if (a2 > 0) {
              g.line(tip[0], tip[1], O[0] + p[0] * R, O[1], { color: c.fg3, width: 1.5, alpha: a2 });
              g.line(tip[0], tip[1], O[0], O[1] - p[1] * R, { color: c.fg3, width: 1.5, alpha: a2 });
              g.line(O[0], O[1], O[0] + p[0] * R, O[1], { color: c.purple, width: 10, alpha: 0.6 * a2 });
              g.line(O[0], O[1], O[0], O[1] - p[1] * R, { color: c.teal, width: 10, alpha: 0.6 * a2 });
              g.tex('sh1', '\\ket{1}\\braket{1}{\\psi}', O[0] + p[0] * R * 0.5, O[1] + 34, { size: 24, color: c.purple, alpha: a2 });
              g.tex('sh2', '\\ket{2}\\braket{2}{\\psi}', O[0] - 70, O[1] - p[1] * R * 0.5, { size: 24, color: c.teal, alpha: a2 });
            }
            vec2(g, O, R, p, { color: c.gold, width: 4.5, head: 18 });
            g.tex('psi', '\\ket{\\psi}', tip[0] + 36, tip[1] - 14, { size: 30, color: c.gold });
            const X = 870;
            g.tex('e1', '\\ket{\\psi} = \\sum_n \\ket{n}\\,\\braket{n}{\\psi}', X, 220, { size: 34, alpha: a1 });
            g.md('e1c', 'each number $\\braket{n}{\\psi}$ sits beside its basis ket', X, 275, { size: 21, color: c.fg2, alpha: a1 });
            g.tex('e2', '\\big(\\ket{n}\\bra{n}\\big)\\ket{\\psi} = \\ket{n}\\,\\braket{n}{\\psi}', X, 365, { size: 32, alpha: a2 });
            g.md('e2c', 'a ket-bra returns a shadow: a **projector**', X, 420, { size: 21, color: c.fg2, alpha: a2 });
            g.tex('e3', '\\ket{1}\\bra{1} = \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}\\begin{pmatrix} 1 & 0 \\end{pmatrix} = \\begin{pmatrix} 1 & 0 \\\\ 0 & 0 \\end{pmatrix}', X, 525, { size: 30, alpha: a3 });
            g.md('e3c', 'column times row: a matrix, not a number', X, 600, { size: 21, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Put each component back into the expansion.',
          'Now the number, the bracket of n with psi, sits right beside its basis ket.',
          'Read the ket n followed by the bra n as one object. Fed a ket, it returns the ket n times a number: the shadow of psi along n. It is called a projector.',
          'In components, a column times a row is not a number but a matrix. For the first basis ket of the plane, it is the matrix with a single one in its top-left corner.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The number one in disguise',
          lines: [
            { tex: '\\ket{\\psi} = \\sum_n \\ket{n}\\braket{n}{\\psi} = \\Big(\\sum_n \\ket{n}\\bra{n}\\Big)\\ket{\\psi}', note: 'move the ket psi out to the right', at: 0 },
            { tex: '\\sum_n \\ket{n}\\bra{n} = 1', note: 'it changes no ket at all: completeness', at: 1, box: true },
            { tex: '\\begin{pmatrix} 1 & 0 \\\\ 0 & 0 \\end{pmatrix} + \\begin{pmatrix} 0 & 0 \\\\ 0 & 1 \\end{pmatrix} = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}', note: 'in the plane, two projectors make the identity', at: 2 }
          ]
        },
        say: [
          'Move the ket psi out to the right of the whole sum. That is allowed, because every term ends with the same ket.',
          'This holds for every ket, so the sum of the projectors onto all the basis kets must be the identity, the operator that changes nothing. This is called completeness.',
          'In the plane you can check it directly: the two projectors add up to the identity matrix.',
          'Writing this sum in place of the number one, in the middle of an expression, is one of the most useful moves in quantum mechanics.'
        ],
        hold: 1
      },
      {
        section: 'One ket, two descriptions',
        show: {
          type: 'canvas', title: 'One ket in two bases',
          draw(g, s) {
            const c = g.c;
            let x0 = 0.3;
            if (s.cue >= 2) { const t = since(s, 2); x0 = 0.5 - 0.2 * Math.cos(Math.min(t, 60) * 0.55); }
            const raw = x => Math.exp(-(x - x0) * (x - x0) / (2 * 0.085 * 0.085)) * Math.sin(PI * x);
            const f = normalizeFn(raw, 300);
            const cn = wellCoeffs(f, 10, 300);
            const F = g.frame(100, 220, 520, 300, [-0.08, 1.08], [-0.4, 3.4]);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.rect(F.X(-0.08), F.y, F.X(0) - F.X(-0.08), F.Y(0) - F.y, { fill: c.potential, alpha: 0.6 });
            g.rect(F.X(1), F.y, F.X(1.08) - F.X(1), F.Y(0) - F.y, { fill: c.potential, alpha: 0.6 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
            g.fn(F, f, { from: 0, to: 1, color: c.purple, width: 3, fill: true, fillAlpha: 0.18 });
            g.text('0', F.X(0), F.Y(0) + 24, { font: 'mono', size: 18, color: c.fg3, align: 'center' });
            g.text('a', F.X(1), F.Y(0) + 24, { font: 'mono', size: 18, color: c.fg3, align: 'center' });
            // a single ket x: a spike at one point
            const xs = 0.72;
            g.line(F.X(xs), F.Y(0), F.X(xs), F.Y(f(xs)), { color: c.gold, width: 3, alpha: a1 });
            g.dot(F.X(xs), F.Y(f(xs)), { r: 7, color: c.gold, alpha: a1 });
            g.tex('lx', '\\braket{x}{\\psi} = \\psi(x)', F.x + F.w / 2, F.y - 34, { size: 30, color: c.purple, alpha: a1 });
            const B = g.frame(720, 220, 470, 300, [0.3, 10.7], [-0.85, 0.85]);
            g.hline(B, 0, { color: c.axis, width: 1.5, alpha: a2 });
            bars(g, B, cn, { color: c.sky, alpha: a2, frac: 0.6 });
            for (let n = 1; n <= 10; n++) g.text(String(n), B.X(n), B.Y(-0.85) + 20, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a2 });
            g.text('n', B.x + B.w + 14, B.Y(-0.85) + 20, { font: 'mono', size: 17, color: c.fg3, alpha: a2 });
            g.tex('ln', '\\braket{n}{\\psi} = c_n', B.x + B.w / 2, B.y - 34, { size: 30, color: c.sky, alpha: a2 });
            g.md('cont', 'The position basis is continuous: one ket $\\ket{x}$ for every point, so sums become integrals (Lesson 3.7).', 640, 615, { size: 22, color: c.fg2, width: 1060, alpha: a3 });
          }
        },
        say: [
          'There is one more basis you have used all along without naming it. Imagine a ket x for each point x: an idealized state sitting at that single point.',
          'The component of psi along the ket x is the value of the wave function there: the bracket of x with psi is psi of x. The wave function is the list of components in the position basis.',
          'On the right are the components of the same ket in the energy basis. As the state moves, both lists change together, because they describe one ket.',
          'The position basis is continuous, with one ket for every point, so its sums become integrals. Lesson three point seven makes that precise.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'From one description to the other',
          lines: [
            { tex: '\\psi(x) = \\braket{x}{\\psi}', note: 'the wave function: components in the position basis', at: 1 },
            { tex: '= \\bra{x}\\Big(\\sum_n \\ket{n}\\bra{n}\\Big)\\ket{\\psi} = \\sum_n \\braket{x}{n}\\,\\braket{n}{\\psi}', note: 'insert completeness, then split each term into two brackets', at: 2 },
            { tex: '= \\sum_n c_n\\,\\psi_n(x)', note: 'because $\\braket{x}{n} = \\psi_n(x)$ and $\\braket{n}{\\psi} = c_n$', at: 3, box: true }
          ]
        },
        say: [
          'Watch completeness connect the two descriptions.',
          'Start from psi of x, the bracket of x with psi.',
          'Insert the sum of ket n bra n, which is one, between the bra and the ket. Each term splits into two brackets.',
          'The bracket of x with n is psi n of x, and the bracket of n with psi is c n.',
          'So psi of x is the sum of c n times psi n of x: the expansion from Unit Two, now one line long.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'Why the sum and the integral agree',
          lines: [
            { tex: '\\braket{\\phi}{\\psi} = \\bra{\\phi}\\Big(\\sum_n \\ket{n}\\bra{n}\\Big)\\ket{\\psi} = \\sum_n \\braket{\\phi}{n}\\,\\braket{n}{\\psi}', note: 'insert completeness', at: 1 },
            { tex: '\\braket{\\phi}{n} = \\braket{n}{\\phi}^* = d_n^*', note: 'swap and conjugate', at: 2 },
            { tex: '\\int \\phi^*(x)\\,\\psi(x)\\,\\dd x = \\sum_n d_n^*\\,c_n', note: 'the integral and the sum always agree', at: 3, box: true }
          ]
        },
        say: [
          'The same move explains why a bracket gives the same number as a sum and as an integral.',
          'Insert completeness between the bra phi and the ket psi.',
          'The bracket of phi with n is the conjugate of the bracket of n with phi, which is d n star.',
          'So the integral of phi star times psi equals the sum of d n star times c n. The simulation for this lesson lets you watch the two land on the same point.'
        ]
      },
      {
        show: {
          type: 'table', title: 'A dictionary', offset: 1, size: 23,
          head: ['Dirac', 'In components', 'As functions', 'Read aloud'],
          rows: [
            ['$\\ket{\\psi}$', 'column $(c_1, c_2, \\dots)$', '$\\psi(x)$', 'ket psi'],
            ['$\\bra{\\phi}$', 'row $(d_1^*, d_2^*, \\dots)$', '$\\phi^*(x)$, ready to integrate', 'bra phi'],
            ['$\\braket{\\phi}{\\psi}$', '$\\sum_n d_n^*\\,c_n$', '$\\int \\phi^*\\psi\\,\\dd x$', 'bracket of phi and psi'],
            ['$\\ket{n}\\bra{n}$', 'a matrix: column times row', 'turns $\\psi$ into $c_n\\,\\psi_n(x)$, with $c_n = \\int \\psi_n^*\\psi\\,\\dd x$', 'ket n, bra n']
          ]
        },
        say: [
          'Here is the whole dictionary in one place.',
          'A ket is the state. In components it is a column, and as a function it is psi of x.',
          'A bra is a row of conjugated components. As a function it is phi star, waiting to be integrated.',
          'A bracket is a number: a sum over components, or an integral over x.',
          'And a ket followed by a bra is an operator. As functions, it turns psi into c n times psi n of x, where c n is the integral of psi n star times psi.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A ket $\\ket{\\psi}$ is the state itself; a basis turns it into a column of components.',
            'A bra $\\bra{\\phi}$ is the conjugated row. A bra meeting a ket is a number: $\\braket{\\phi}{\\psi} = \\sum_n d_n^* c_n = \\int \\phi^*\\psi\\,\\dd x$.',
            'Components are brackets, $c_n = \\braket{n}{\\psi}$, and completeness says $\\sum_n \\ket{n}\\bra{n} = 1$.',
            'The wave function $\\psi(x) = \\braket{x}{\\psi}$ and the components $c_n$ describe the same ket in two bases.'
          ]
        },
        say: [
          'To recap.',
          'A ket is the state itself, and a basis turns it into a column of components.',
          'A bra is the row of conjugates, and a bra meeting a ket makes a bracket: a sum over components, or an integral over x.',
          'Every component is a bracket, and the projectors onto a full basis add up to one.',
          'The wave function and the energy components are two descriptions of one ket. Next, operators get the same treatment, and become matrices.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3aBracket', title: 'One bracket, two ways',
        config: { preset: 'complex' },
        intro: 'Two kets, $\\ket{\\psi}$ and $\\ket{\\phi}$, each built from the first three states of a well of width $a = 1$, with components $c_n = \\braket{n}{\\psi}$ and $d_n = \\braket{n}{\\phi}$. The top panel shows their wave functions $\\braket{x}{\\psi}$ and $\\braket{x}{\\phi}$, and the middle panel the integrand $\\phi^*(x)\\,\\psi(x)$. On the right, the three numbers $d_n^*c_n$ are added tip to tail. The gold arrow is their sum, and the ring marks the integral $\\int \\phi^*\\psi\\,\\dd x$.',
        tasks: [
          'Start from **Two complex kets**, the states of the first worked example. Predict $\\braket{\\phi}{\\psi}$ from the example, then compare with both readouts. Does the ring sit on the tip of the gold arrow?',
          'Choose **Two different stationary states**. Predict the bracket before you look. The integrand is not zero everywhere, so why is its area zero?',
          'Choose **Left-heavy and right-heavy** and compare the top panel with the second worked example. Then edit $\\ket{\\phi}$: change the phase of its component 2 from $\\pi$ to $\\pi/2$. Predict $\\abs{\\braket{\\phi}{\\psi}}^2$ first, then check.',
          'Choose **One ket times a phase**. Each component of $\\ket{\\phi}$ has the phase of the matching component of $\\ket{\\psi}$ plus $0.9$. Predict $\\braket{\\phi}{\\psi}$ exactly, then check. Why do the three small arrows all point the same way?',
          'Edit $\\ket{\\psi}$ freely and watch the gold arrow. Can you make it leave the unit circle? Which inequality from Lesson 3.1 is at work?'
        ]
      }
    ],
    examples: [
      {
        title: 'A bracket of two well states',
        prompt: 'Two states of the square well are $\\ket{\\psi} = \\tfrac{1}{\\sqrt6}\\big(\\ket{1} + i\\ket{2} + 2\\ket{3}\\big)$ and $\\ket{\\phi} = \\tfrac{1}{\\sqrt3}\\big(\\ket{1} - \\ket{2} + i\\ket{3}\\big)$. Find $\\braket{\\phi}{\\psi}$ and $\\abs{\\braket{\\phi}{\\psi}}^2$, and write the same bracket as an integral.',
        steps: [
          '**Write the bra.** Conjugate every coefficient: $\\bra{\\phi} = \\tfrac{1}{\\sqrt3}\\big(\\bra{1} - \\bra{2} - i\\bra{3}\\big)$. The $i$ in front of $\\ket{3}$ becomes $-i$.',
          '**Expand the bracket.** $\\braket{\\phi}{\\psi} = \\tfrac{1}{\\sqrt{18}}\\big(\\bra{1} - \\bra{2} - i\\bra{3}\\big)\\big(\\ket{1} + i\\ket{2} + 2\\ket{3}\\big)$ has nine terms, one for each pairing of a bra with a ket. Here $\\sqrt3\\,\\sqrt6 = \\sqrt{18}$.',
          '**Use orthonormality.** $\\braket{m}{n} = \\delta_{mn}$ keeps only the three matching pairs: $\\braket{\\phi}{\\psi} = \\tfrac{1}{\\sqrt{18}}\\big(1\\cdot 1 + (-1)(i) + (-i)(2)\\big)$.',
          '**Arithmetic.** $\\braket{\\phi}{\\psi} = \\tfrac{1}{\\sqrt{18}}\\big(1 - i - 2i\\big) = \\dfrac{1 - 3i}{\\sqrt{18}}$.',
          '**Size.** $\\abs{\\braket{\\phi}{\\psi}}^2 = \\dfrac{1^2 + 3^2}{18} = \\dfrac{10}{18} = \\dfrac59 \\approx 0.556$, below one, as Schwarz requires.',
          '**As an integral.** The wave functions are $\\psi(x) = \\tfrac{1}{\\sqrt6}\\big(\\psi_1 + i\\psi_2 + 2\\psi_3\\big)$ and $\\phi(x) = \\tfrac{1}{\\sqrt3}\\big(\\psi_1 - \\psi_2 + i\\psi_3\\big)$, so the bracket is $\\int_0^a \\phi^*(x)\\,\\psi(x)\\,\\dd x$. Expanding the product and using $\\int_0^a \\psi_m\\psi_n\\,\\dd x = \\delta_{mn}$ leaves the same three terms.',
          '**As components.** The row is $\\tfrac{1}{\\sqrt3}(1,\\ -1,\\ -i)$ and the column is $\\tfrac{1}{\\sqrt6}(1,\\ i,\\ 2)$; row times column is the same sum. All three notations do the same arithmetic.'
        ],
        takeaway: 'Conjugate the coefficients when you turn a ket into a bra, then let orthonormality collapse the double sum to a single sum over matching labels. The integral form does exactly the same arithmetic.'
      },
      {
        title: 'Left and right in the well',
        prompt: 'In the well, define $\\ket{L} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$ and $\\ket{R} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} - \\ket{2}\\big)$. Show that they are orthonormal and that their wave functions lean left and right. Show that $\\ket{L}\\bra{L} + \\ket{R}\\bra{R} = \\ket{1}\\bra{1} + \\ket{2}\\bra{2}$, and use it to write $\\ket{1}$ in terms of $\\ket{L}$ and $\\ket{R}$.',
        steps: [
          '**Lengths.** $\\braket{L}{L} = \\tfrac12\\big(\\braket{1}{1} + \\braket{1}{2} + \\braket{2}{1} + \\braket{2}{2}\\big) = \\tfrac12(1 + 0 + 0 + 1) = 1$, and the same for $\\ket{R}$.',
          '**Orthogonal.** $\\braket{L}{R} = \\tfrac12\\big(\\braket{1}{1} - \\braket{1}{2} + \\braket{2}{1} - \\braket{2}{2}\\big) = \\tfrac12(1 - 1) = 0$.',
          '**Why left and right.** $\\psi_L(x) = \\tfrac{1}{\\sqrt2}\\big(\\psi_1(x) + \\psi_2(x)\\big)$. For $x < a/2$ both sines are positive and add; for $x > a/2$, $\\psi_2$ is negative and they partly cancel. So $\\psi_L$ piles up on the left, and $\\psi_R$, with the minus sign, on the right.',
          '**The projectors as matrices.** In the basis $\\ket{1}, \\ket{2}$, each is a column times a row: $\\ket{L}\\bra{L} = \\tfrac12\\begin{pmatrix}1 & 1\\\\1 & 1\\end{pmatrix}$ and $\\ket{R}\\bra{R} = \\tfrac12\\begin{pmatrix}1 & -1\\\\-1 & 1\\end{pmatrix}$.',
          '**Their sum.** $\\tfrac12\\begin{pmatrix}2 & 0\\\\0 & 2\\end{pmatrix} = \\begin{pmatrix}1 & 0\\\\0 & 1\\end{pmatrix}$, which is $\\ket{1}\\bra{1} + \\ket{2}\\bra{2}$. Both pairs are complete for the same two-dimensional space.',
          '**Insert it.** $\\ket{1} = \\big(\\ket{L}\\bra{L} + \\ket{R}\\bra{R}\\big)\\ket{1} = \\ket{L}\\braket{L}{1} + \\ket{R}\\braket{R}{1}$, with $\\braket{L}{1} = \\braket{R}{1} = \\tfrac{1}{\\sqrt2}$.',
          '**Result.** $\\ket{1} = \\tfrac{1}{\\sqrt2}\\big(\\ket{L} + \\ket{R}\\big)$: the ground state is an equal mix of a left-leaning and a right-leaning state, which matches its symmetric hump.'
        ],
        takeaway: 'Any orthonormal basis of a space gives the same identity, so you can insert whichever basis makes a calculation easy. Changing basis is just inserting completeness and reading off brackets.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Bras', prompt: 'Which is the bra of $\\ket{\\chi} = 2\\ket{1} - 3i\\ket{2}$?', choices: ['$2\\bra{1} - 3i\\bra{2}$', '$2\\bra{1} + 3i\\bra{2}$', '$2\\ket{1} + 3i\\ket{2}$', '$-2\\bra{1} + 3i\\bra{2}$'], answer: 1, why: ['This keeps the coefficients unchanged. Turning a ket into a bra conjugates them.', 'Each coefficient is conjugated: $2^* = 2$ and $(-3i)^* = 3i$.', 'This is another ket, not a bra.', 'Conjugation leaves the real number $2$ unchanged.'], hints: ['Conjugate each coefficient, and turn each ket into the matching bra.'], solution: '$\\bra{\\chi} = 2^*\\bra{1} + (-3i)^*\\bra{2} = 2\\bra{1} + 3i\\bra{2}$. Check: $\\braket{\\chi}{\\chi} = (2)(2) + (3i)(-3i) = 4 + 9 = 13$, a positive squared length.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'A bracket', prompt: 'With $\\ket{\\phi} = \\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}$ and $\\ket{\\psi} = \\begin{pmatrix} 2 + i \\\\ 4 \\end{pmatrix}$, compute $\\braket{\\phi}{\\psi}$.', answer: '2+5i', hints: ['The bra is the conjugated row: $\\bra{\\phi} = (1,\\ i)$.'], solution: '$\\braket{\\phi}{\\psi} = 1\\cdot(2 + i) + (i)(4) = 2 + i + 4i = 2 + 5i$. In the other order, $\\braket{\\psi}{\\phi} = (2 - i)(1) + (4)(-i) = 2 - 5i$, the conjugate, as it must be.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Normalizing a ket', prompt: 'Find the positive constant $A$ that normalizes $\\ket{\\psi} = A\\big(3\\ket{1} + 4i\\ket{2} - \\ket{3}\\big)$, where the kets $\\ket{n}$ are orthonormal.', answer: 0.19612, hints: ['$\\braket{\\psi}{\\psi} = A^2\\big(\\abs{3}^2 + \\abs{4i}^2 + \\abs{-1}^2\\big)$.'], solution: 'The bra is $A\\big(3\\bra{1} - 4i\\bra{2} - \\bra{3}\\big)$, and orthonormality gives $\\braket{\\psi}{\\psi} = A^2(9 + 16 + 1) = 26A^2$. Setting this to one gives $A = 1/\\sqrt{26} \\approx 0.196$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Numbers, kets, operators', prompt: 'Which of these expressions are ordinary numbers, rather than kets, bras, or operators? Select all that apply.', choices: ['$\\braket{\\phi}{\\psi}$', '$\\ket{\\psi}\\bra{\\phi}$', '$\\braket{n}{\\psi}$', '$\\braket{x}{\\psi}$, for one fixed $x$', '$\\ket{n}\\braket{n}{\\psi}$', '$\\braket{\\phi}{\\psi}\\braket{\\psi}{\\phi}$'], answer: [0, 2, 3, 5], hints: ['A bra on the left and a ket on the right close into a number. Look at what is left over at each end of the expression.'], solution: '(a) A bra meets a ket: a number. (b) A ket followed by a bra is an operator, a matrix in components. (c) The component $c_n$: a number. (d) The value $\\psi(x)$: a number for each $x$. (e) A number times the ket $\\ket{n}$: a ket. (f) A product of two numbers, equal to $\\abs{\\braket{\\phi}{\\psi}}^2$: a number.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'From a function to components', prompt: 'In a well of width $a$, a state has the wave function $\\psi(x) = \\dfrac{2}{\\sqrt a}\\,\\sin\\dfrac{2\\pi x}{a}\\,\\cos\\dfrac{\\pi x}{a}$ inside the well. Find the component $\\braket{3}{\\psi}$.', answer: 0.70711, hints: ['Use $2\\sin A\\cos B = \\sin(A + B) + \\sin(A - B)$ to write $\\psi$ as a sum of sines.', 'Then compare with $\\psi_n(x) = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$.'], solution: 'With $A = 2\\pi x/a$ and $B = \\pi x/a$, $\\psi(x) = \\dfrac{1}{\\sqrt a}\\Big(\\sin\\dfrac{3\\pi x}{a} + \\sin\\dfrac{\\pi x}{a}\\Big)$. Since $\\dfrac{1}{\\sqrt a} = \\dfrac{1}{\\sqrt2}\\sqrt{\\dfrac2a}$, this is $\\tfrac{1}{\\sqrt2}\\big(\\psi_3(x) + \\psi_1(x)\\big)$. So $\\ket{\\psi} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{3}\\big)$ and $\\braket{3}{\\psi} = \\tfrac{1}{\\sqrt2} \\approx 0.707$. The integral $\\int_0^a \\psi_3^*\\,\\psi\\,\\dd x$ gives the same number; recognizing the sines saves the work.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'A projector at work', prompt: 'Let $\\ket{\\chi} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + i\\ket{2}\\big)$ and $P = \\ket{\\chi}\\bra{\\chi}$. Compute $P\\ket{1}$, and give its component along $\\ket{2}$.', answer: '0.5i', hints: ['$P\\ket{1} = \\ket{\\chi}\\braket{\\chi}{1}$: first find the number $\\braket{\\chi}{1}$.', '$\\bra{\\chi} = \\tfrac{1}{\\sqrt2}\\big(\\bra{1} - i\\bra{2}\\big)$, so $\\braket{\\chi}{1} = \\tfrac{1}{\\sqrt2}$.'], solution: '$\\braket{\\chi}{1} = \\tfrac{1}{\\sqrt2}\\big(\\braket{1}{1} - i\\braket{2}{1}\\big) = \\tfrac{1}{\\sqrt2}$. So $P\\ket{1} = \\tfrac{1}{\\sqrt2}\\ket{\\chi} = \\tfrac12\\ket{1} + \\tfrac{i}{2}\\ket{2}$, and the component along $\\ket{2}$ is $\\tfrac{i}{2} = 0.5i$. The projector keeps only the shadow of $\\ket{1}$ along $\\ket{\\chi}$, whose squared length is $\\tfrac14 + \\tfrac14 = \\tfrac12$.' },
      { id: 'p7', level: 2, type: 'complex', tag: 'A ket-bra as a matrix', prompt: 'Write $\\ket{\\phi}\\bra{\\phi}$ as a $2 \\times 2$ matrix for $\\ket{\\phi} = \\tfrac{1}{\\sqrt5}\\big(\\ket{1} + 2i\\ket{2}\\big)$. What is the entry in row 1, column 2?', answer: '-0.4i', hints: ['Column times row: the entry in row $m$, column $n$ is $\\phi_m\\,\\phi_n^*$.'], solution: 'The column is $\\tfrac{1}{\\sqrt5}(1,\\ 2i)$ and the row is $\\tfrac{1}{\\sqrt5}(1,\\ -2i)$, so $\\ket{\\phi}\\bra{\\phi} = \\tfrac15\\begin{pmatrix} 1 & -2i \\\\ 2i & 4 \\end{pmatrix}$. The entry in row 1, column 2 is $-\\tfrac{2i}{5} = -0.4i$. The diagonal entries, $\\tfrac15$ and $\\tfrac45$, are the absolute squares of the components and add to one.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Infinitely many components', prompt: 'A state of the well has real components $\\braket{n}{\\psi} = c/2^n$ for $n = 1, 2, 3, \\dots$, with $c > 0$. Normalize it, then find $\\braket{\\phi}{\\psi}$ for $\\ket{\\phi} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$.', answer: 0.91856, hints: ['Normalization: $\\sum_{n=1}^{\\infty} c^2/4^n = 1$. Sum the geometric series.', 'Only $n = 1$ and $n = 2$ contribute to the bracket with $\\ket{\\phi}$.'], solution: '$\\sum_{n=1}^{\\infty} \\dfrac{c^2}{4^n} = c^2\\cdot\\dfrac{1/4}{1 - 1/4} = \\dfrac{c^2}{3} = 1$, so $c = \\sqrt3$. Then $\\braket{\\phi}{\\psi} = \\tfrac{1}{\\sqrt2}\\big(\\braket{1}{\\psi} + \\braket{2}{\\psi}\\big) = \\tfrac{1}{\\sqrt2}\\Big(\\dfrac{\\sqrt3}{2} + \\dfrac{\\sqrt3}{4}\\Big) = \\dfrac{3\\sqrt3}{4\\sqrt2} \\approx 0.919$. Most of the length of $\\ket{\\psi}$ sits in its first two components: $\\tfrac34 + \\tfrac{3}{16} = \\tfrac{15}{16}$ of its squared length.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Ket-bras and completeness', prompt: 'Let $\\{\\ket{n}\\}$ be an orthonormal basis. (a) Show that $\\big(\\ket{a}\\bra{b}\\big)\\big(\\ket{c}\\bra{d}\\big) = \\braket{b}{c}\\,\\ket{a}\\bra{d}$ for any kets. Use it to find $X^2$ for $X = \\ket{1}\\bra{2} + \\ket{2}\\bra{1}$, and explain the result from what $X$ does to each basis ket. (b) Insert completeness to show that $\\braket{\\phi}{\\psi} = \\sum_n d_n^* c_n$, where $c_n = \\braket{n}{\\psi}$ and $d_n = \\braket{n}{\\phi}$. (c) Use (b) to find $\\int_0^a \\phi^*\\psi\\,\\dd x$ for $\\phi = \\tfrac{1}{\\sqrt2}(\\psi_1 + i\\psi_2)$ and $\\psi = \\psi_2$, without doing an integral.', hints: ['(a) In $\\ket{a}\\bra{b}\\,\\ket{c}\\bra{d}$ the middle is the bracket $\\braket{b}{c}$, a number. Expand $X^2$ into four products and use $\\braket{m}{n} = \\delta_{mn}$ in each.', '(b) $\\braket{\\phi}{\\psi} = \\bra{\\phi}\\big(\\sum_n \\ket{n}\\bra{n}\\big)\\ket{\\psi}$, and $\\braket{\\phi}{n} = \\braket{n}{\\phi}^*$.'], solution: '(a) $\\ket{a}\\bra{b}\\,\\ket{c}\\bra{d} = \\ket{a}\\,\\braket{b}{c}\\,\\bra{d}$, and the number $\\braket{b}{c}$ can be moved to the front. Expanding, $X^2 = \\ket{1}\\braket{2}{1}\\bra{2} + \\ket{1}\\braket{2}{2}\\bra{1} + \\ket{2}\\braket{1}{1}\\bra{2} + \\ket{2}\\braket{1}{2}\\bra{1} = \\ket{1}\\bra{1} + \\ket{2}\\bra{2}$, since $\\braket{1}{2} = \\braket{2}{1} = 0$. The reason: $X\\ket{1} = \\ket{2}\\braket{1}{1} = \\ket{2}$ and $X\\ket{2} = \\ket{1}$, so $X$ swaps the two kets, and swapping twice puts both back. Every other basis ket is sent to zero by $X$, and so by $X^2$ too. So $X^2$ is the projector onto the plane of $\\ket{1}$ and $\\ket{2}$. (b) $\\braket{\\phi}{\\psi} = \\sum_n \\braket{\\phi}{n}\\braket{n}{\\psi}$, and $\\braket{\\phi}{n} = \\braket{n}{\\phi}^* = d_n^*$, so $\\braket{\\phi}{\\psi} = \\sum_n d_n^* c_n$. (c) The components are $d = \\tfrac{1}{\\sqrt2}(1,\\ i,\\ 0, \\dots)$ and $c = (0,\\ 1,\\ 0, \\dots)$, so $\\int_0^a \\phi^*\\psi\\,\\dd x = \\tfrac{1}{\\sqrt2}\\,(i)^*\\cdot 1 = -\\tfrac{i}{\\sqrt2}$. The star on $\\phi$ turned its $i$ into $-i$.' }
    ],
    keyIdeas: [
      'A ket $\\ket{\\psi}$ stands for the state itself, independent of any basis. In a basis it becomes a column of components.',
      'Each ket has a bra $\\bra{\\psi}$, the row of conjugated components. The bra of $a\\ket{\\psi}$ is $a^*\\bra{\\psi}$.',
      'A bra meeting a ket is a bracket, a single number: $\\braket{\\phi}{\\psi} = \\sum_n d_n^*c_n = \\int\\phi^*\\psi\\,\\dd x$, with $\\braket{\\psi}{\\phi} = \\braket{\\phi}{\\psi}^*$.',
      'Components are brackets, $c_n = \\braket{n}{\\psi}$, and the projectors onto a complete orthonormal basis add up to the identity: $\\sum_n\\ket{n}\\bra{n} = 1$.',
      'The wave function is the ket described in the position basis, $\\psi(x) = \\braket{x}{\\psi}$; the $c_n$ describe the same ket in the energy basis.'
    ],
    equations: [
      { label: 'Bracket', tex: '\\braket{\\phi}{\\psi} = \\sum_n d_n^*\\,c_n = \\int \\phi^*(x)\\,\\psi(x)\\,\\dd x' },
      { label: 'Bra of a ket', tex: '\\ket{\\chi} = a\\ket{\\psi} + b\\ket{\\phi} \\;\\Rightarrow\\; \\bra{\\chi} = a^*\\bra{\\psi} + b^*\\bra{\\phi}' },
      { label: 'Components', tex: 'c_n = \\braket{n}{\\psi}, \\qquad \\ket{\\psi} = \\sum_n \\ket{n}\\braket{n}{\\psi}' },
      { label: 'Completeness', tex: '\\sum_n \\ket{n}\\bra{n} = 1' },
      { label: 'Wave functions as brackets', tex: '\\psi(x) = \\braket{x}{\\psi}, \\qquad \\psi_n(x) = \\braket{x}{n}' }
    ],
    terms: [
      { term: 'Ket', def: 'A state vector $\\ket{\\psi}$: the state itself. In a basis it is a column of components.' },
      { term: 'Bra', def: 'The partner $\\bra{\\psi}$ of a ket: the row of its conjugated components.' },
      { term: 'Bracket', def: 'A bra followed by a ket, $\\braket{\\phi}{\\psi}$: the inner product, a single complex number.' },
      { term: 'Projector', def: 'An operator such as $\\ket{n}\\bra{n}$ that returns the shadow of a ket along one direction.' },
      { term: 'Completeness relation', def: '$\\sum_n \\ket{n}\\bra{n} = 1$, for an orthonormal basis of the whole space.' },
      { term: 'Position basis', def: 'The idealized kets $\\ket{x}$, one for each point. The components of a state along them are the values of its wave function, $\\braket{x}{\\psi} = \\psi(x)$.' }
    ],
    further: [
      'P. A. M. Dirac introduced the notation in a short paper in 1939, and it runs through the later editions of his book *The Principles of Quantum Mechanics*.'
    ]
  });

  // =====================================================================================
  // 3.3  Operators as matrices
  // =====================================================================================
  // position matrix elements of the well, in units of a
  const xWell = (m, n) => (m === n ? 0.5 : (m + n) % 2 ? -8 * m * n / (PI * PI * Math.pow(m * m - n * n, 2)) : 0);
  QM.lesson({
    id: 'q3l3',
    title: 'Operators as matrices',
    hook: 'In a basis, an operator becomes a table of numbers, and acting with it becomes matrix multiplication.',
    objectives: [
      'Compute matrix elements $Q_{mn} = \\mel{m}{\\op{Q}}{n}$, as brackets and as integrals.',
      'Act with an operator on a ket in components, and compute an expectation value as row times matrix times column.',
      'Write down the energy and position matrices of the square well, and use them.',
      'Find the Hermitian conjugate of an operator from its definition and as a conjugate transpose.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.3', title: 'Operators as matrices', sub: 'Pick a basis, and an operator becomes a table of numbers' },
        say: [
          'In the last lesson, a ket became a column of numbers as soon as we chose a basis.',
          'This lesson does the same for operators. Position, momentum, and energy each become a table of numbers: a matrix.',
          'Once that happens, everything you learned about matrices in Part One applies.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Operators on kets, recalled from Part I', 'Matrix elements $\\mel{m}{\\op{Q}}{n}$: the table of numbers', 'Acting with an operator: matrix times column', 'Two examples in the well: energy and position', 'The Hermitian conjugate $\\op{Q}^\\dagger$'] },
        say: [
          'Here is the plan.',
          'First, we recall what operators do.',
          'Then we find the table of numbers, the matrix elements, that describes an operator completely.',
          'Acting with the operator becomes a matrix times a column.',
          'We work out two examples in the square well: energy and position.',
          'Finally, we meet the Hermitian conjugate, which the next lesson needs.'
        ],
        hold: 1
      },
      {
        section: 'Operators',
        show: {
          type: 'eq', title: 'Recall: operators turn functions into functions', size: 'sm',
          lines: [
            { tex: '\\op{x}\\,\\psi(x) = x\\,\\psi(x)', note: 'position: multiply by $x$', at: 1 },
            { tex: '\\op{p}\\,\\psi(x) = -i\\hbar\\,\\dv{\\psi}{x}', note: 'momentum (Lesson 1.9)', at: 2 },
            { tex: '\\Ham\\,\\psi(x) = -\\frac{\\hbar^2}{2m}\\,\\frac{\\dd^2\\psi}{\\dd x^2} + V(x)\\,\\psi(x)', note: 'energy: the Hamiltonian', at: 3 },
            { tex: '\\op{Q}\\big(a\\ket{\\psi} + b\\ket{\\phi}\\big) = a\\,\\op{Q}\\ket{\\psi} + b\\,\\op{Q}\\ket{\\phi}', note: 'every one of them is linear (Lesson M5.5)', at: 4, box: true }
          ]
        },
        say: [
          'Start with what you know from Part One and Unit One.',
          'An operator turns one function into another. The position operator multiplies by x.',
          'The momentum operator takes a derivative and multiplies by minus i h-bar.',
          'The Hamiltonian, the energy operator, combines a second derivative with the potential.',
          'All three are linear: acting on a combination gives the same combination of results. In Dirac notation, an operator Q turns the ket psi into a new ket, Q psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A few numbers describe an operator completely', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi} = \\sum_n c_n\\ket{n}', note: 'expand the input in a basis', at: 1 },
            { tex: '\\op{Q}\\ket{\\psi} = \\sum_n c_n\\,\\op{Q}\\ket{n}', note: 'linearity: $\\op{Q}$ acts on each basis ket', at: 2 },
            { tex: '\\op{Q}\\ket{n} = \\sum_m \\ket{m}\\,\\mel{m}{\\op{Q}}{n}', note: 'insert completeness; $\\mel{m}{\\op{Q}}{n}$ is the bra $\\bra{m}$ meeting the ket $\\op{Q}\\ket{n}$', at: 3 },
            { tex: 'Q_{mn} \\equiv \\mel{m}{\\op{Q}}{n} = \\int \\psi_m^*(x)\\,\\op{Q}\\,\\psi_n(x)\\,\\dd x', note: 'the matrix elements of $\\op{Q}$', at: 4, box: true }
          ]
        },
        say: [
          'Here is the key idea.',
          'Expand the input ket in a basis, with components c n.',
          'By linearity, Q acting on psi is the same combination of Q acting on each basis ket. So all we need to know is what Q does to the basis kets.',
          'Each output is again a ket, so expand it in the basis too, by inserting completeness. Its components are brackets: the bra m meeting the ket Q n, written with Q in the middle.',
          'These numbers are the matrix elements of Q, written Q m n. As an integral, Q m n is the integral of psi m star times Q acting on psi n.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Acting with an operator: matrix times column', size: 'sm',
          lines: [
            { tex: '\\braket{m}{\\op{Q}\\psi} = \\sum_n \\mel{m}{\\op{Q}}{n}\\,\\braket{n}{\\psi}', note: 'component $m$ of the output: insert completeness before $\\psi$', at: 1 },
            { tex: "c'_m = \\sum_n Q_{mn}\\,c_n", note: 'new components from old', at: 2 },
            { tex: "\\begin{pmatrix} c'_1 \\\\ c'_2 \\\\ \\vdots \\end{pmatrix} = \\begin{pmatrix} Q_{11} & Q_{12} & \\cdots \\\\ Q_{21} & Q_{22} & \\cdots \\\\ \\vdots & \\vdots & \\ddots \\end{pmatrix} \\begin{pmatrix} c_1 \\\\ c_2 \\\\ \\vdots \\end{pmatrix}", note: 'a matrix times a column (Lesson M3.4)', at: 3, box: true }
          ]
        },
        say: [
          'Now take components of the output.',
          'Component m of Q psi is the bracket of m with Q psi. Insert completeness just before psi, and it becomes a sum over n of Q m n times c n.',
          'Call the new components c prime. Each one is a sum of matrix elements times old components.',
          'That is a matrix times a column, from Part One: row m of the matrix, times the column, gives new component m. And column n of the matrix holds the components of Q acting on ket n.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'One product, row by row',
          draw(g, s) {
            const c = g.c;
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const yr = [330, 420];
            if (s.cue === 1 || s.cue === 2) {
              const r = s.cue - 1, col = r === 0 ? c.purple : c.teal, a = r === 0 ? a1 : a2;
              g.rect(300, yr[r] - 32, 160, 64, { fill: col, alpha: 0.24 * a });
              g.rect(531, 298, 58, 154, { fill: c.gold, alpha: 0.16 });
            }
            const br = (x0, x1, y0, y1) => { g.poly([[x0 + 10, y0], [x0, y0], [x0, y1], [x0 + 10, y1]], { color: c.fg2, width: 2 }); g.poly([[x1 - 10, y0], [x1, y0], [x1, y1], [x1 - 10, y1]], { color: c.fg2, width: 2 }); };
            br(290, 470, 285, 465); br(525, 595, 285, 465); br(705, 875, 285, 465);
            [['1', 335, 0], ['2', 425, 0], ['i', 335, 1], ['3', 425, 1]].forEach(([t, x, r], k) => g.tex('a' + k, t, x, yr[r], { size: 34 }));
            g.tex('c1', '2', 560, yr[0], { size: 34, color: c.gold });
            g.tex('c2', 'i', 560, yr[1], { size: 34, color: c.gold });
            g.tex('eqs', '=', 650, 375, { size: 34 });
            g.tex('o1', '2 + 2i', 790, yr[0], { size: 34, color: c.purple, alpha: g.ease((since(s, 1) - 2.6) / 0.6) });
            g.tex('o2', '5i', 790, yr[1], { size: 34, color: c.teal, alpha: g.ease((since(s, 2) - 2.6) / 0.6) });
            g.tex('lA', 'A', 380, 245, { size: 30, color: c.fg2 });
            g.tex('lc', '\\ket{\\psi}', 560, 245, { size: 30, color: c.gold });
            g.tex('lo', 'A\\ket{\\psi}', 790, 245, { size: 30, color: c.fg2 });
            g.tex('r1', '\\text{row 1:}\\quad 1\\cdot 2 + 2\\cdot i = 2 + 2i', 640, 548, { size: 30, color: c.purple, alpha: a1 });
            g.tex('r2', '\\text{row 2:}\\quad i\\cdot 2 + 3\\cdot i = 5i', 640, 608, { size: 30, color: c.teal, alpha: a2 });
            g.rect(719, 297, 142, 156, { color: c.gold, width: 2, alpha: a3 });
          }
        },
        say: [
          'Here is one product worked out, for a two by two matrix A with a complex entry, acting on the ket with components two and i.',
          'Row one times the column: one times two, plus two times i. The first new component is two plus two i.',
          'Row two times the column: i times two, plus three times i. The second new component is five i.',
          'So A turns the ket with components two and i into the ket with components two plus two i, and five i.'
        ]
      },
      {
        section: 'Two examples',
        show: {
          type: 'eq', title: 'Example 1: the energy in its own basis', size: 'sm',
          lines: [
            { tex: '\\Ham\\ket{n} = E_n\\ket{n}, \\qquad E_n = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}', note: 'the stationary states of the well (Lesson 2.4)', at: 1 },
            { tex: 'H_{mn} = \\mel{m}{\\Ham}{n} = E_n\\braket{m}{n} = E_n\\,\\delta_{mn}', note: 'only the diagonal survives', at: 2 },
            { tex: 'H = \\begin{pmatrix} E_1 & 0 & 0 & \\cdots \\\\ 0 & E_2 & 0 & \\cdots \\\\ 0 & 0 & E_3 & \\cdots \\\\ \\vdots & \\vdots & \\vdots & \\ddots \\end{pmatrix}', note: 'diagonal: an operator in a basis of its own eigenvectors', at: 3, box: true }
          ]
        },
        say: [
          'Now two examples in the square well of width a, starting with the easiest.',
          'Use the stationary states as the basis. The Hamiltonian acting on ket n just gives E n times ket n.',
          'So the matrix element m, H, n is E n times the bracket of m and n, which vanishes unless m equals n.',
          'The energy matrix is diagonal, with the energies of the well down the diagonal. Any operator is diagonal in a basis made of its own eigenvectors.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Example 2: position in the well basis', size: 'sm',
          lines: [
            { tex: 'x_{mn} = \\mel{m}{\\op{x}}{n} = \\frac{2}{a}\\int_0^a \\sin\\frac{m\\pi x}{a}\\; x\\;\\sin\\frac{n\\pi x}{a}\\;\\dd x', note: 'the matrix element as an integral', at: 1 },
            { tex: 'x_{nn} = \\int_0^a x\\,\\abs{\\psi_n(x)}^2\\,\\dd x = \\frac{a}{2}', note: 'each density is symmetric about the center', at: 2 },
            { tex: 'x_{12} = -\\frac{16\\,a}{9\\pi^2} \\approx -0.180\\,a, \\qquad x_{13} = 0', note: 'both worked out in Lesson 2.7', at: 3 },
            { tex: 'x_{mn} = -\\frac{8\\,a\\,mn}{\\pi^2\\,(m^2 - n^2)^2} \\quad \\text{for } m + n \\text{ odd}', note: 'and zero when $m + n$ is even and $m \\ne n$ (Problem 9 derives both)', at: 4, box: true }
          ]
        },
        say: [
          'The position operator is more interesting.',
          'In the well basis, its matrix elements are integrals of a sine, times x, times another sine.',
          'On the diagonal, x n n is the average position in stationary state n. Each density is symmetric about the center of the well, so every diagonal entry is a over two.',
          'You computed two off-diagonal entries in Lesson two point seven, when the state sloshed: x one two is minus sixteen a over nine pi squared, and x one three is zero.',
          'The same steps work for any m and n. Problem nine walks through them, and this is the result.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The position matrix, in units of $a$',
          draw(g, s) {
            const c = g.c, N = 5;
            const x0 = 170, y0 = 185, cw = 116, ch = 72;
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.tex('hdr', 'x_{mn}/a', x0 - 50, y0 - 34, { size: 24, color: c.fg2 });
            for (let m = 1; m <= N; m++) {
              g.text(String(m), x0 - 26, y0 + ch * (m - 0.5), { font: 'mono', size: 18, color: c.fg3, align: 'center' });
              g.text(String(m), x0 + cw * (m - 0.5), y0 - 20, { font: 'mono', size: 18, color: c.fg3, align: 'center' });
              for (let n = 1; n <= N; n++) {
                const v = xWell(m, n), zero = Math.abs(v) < 1e-12, diag = m === n;
                const X = x0 + cw * (n - 1), Y = y0 + ch * (m - 1);
                let fill = c.purple, al = 0.1 + 0.55 * Math.abs(v) / 0.2;
                if (diag) { fill = c.gold; al = 0.18 + 0.32 * a1; }
                else if (zero) { fill = c.grid; al = 0.6 + 0.4 * a2; }
                else al *= 0.55 + 0.45 * a2;
                g.rect(X + 3, Y + 3, cw - 6, ch - 6, { fill: fill, alpha: al });
                const txt = zero ? '0' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(3);
                g.text(txt, X + cw / 2, Y + ch / 2, { font: 'mono', size: 21, color: zero ? c.fg3 : c.fg, align: 'center' });
              }
            }
            if (a3 > 0) {
              // mirror pairs across the diagonal
              [[1, 2], [2, 1], [3, 4], [4, 3]].forEach(([m, n]) => g.rect(x0 + cw * (n - 1) + 2, y0 + ch * (m - 1) + 2, cw - 4, ch - 4, { color: c.gold, width: 3, alpha: a3 }));
            }
            g.md('n1', 'Diagonal: every entry is $a/2$, the average position in each stationary state.', 800, 250, { size: 23, width: 400, anchor: 'w', color: c.fg2, alpha: a1 });
            g.md('n2', 'When $m + n$ is even (and $m \\ne n$), the entry is zero, by symmetry about the center.', 800, 385, { size: 23, width: 400, anchor: 'w', color: c.fg2, alpha: a2 });
            g.md('n3', 'Mirror entries match: $x_{mn} = x_{nm}$.', 800, 505, { size: 23, width: 400, anchor: 'w', color: c.gold, alpha: a3 });
          }
        },
        say: [
          'Here are the first twenty-five entries of the position matrix, in units of a.',
          'Down the diagonal, every entry is one half: in every stationary state, the average position is the middle of the well.',
          'Off the diagonal, entries whose two labels add to an even number are zero, by the symmetry of the sines about the center. The others are largest beside the diagonal, and fade farther away.',
          'And the table is symmetric across its diagonal: x m n equals x n m. The next lesson shows that this is no accident.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Expectation values: row, matrix, column', size: 'sm',
          lines: [
            { tex: '\\expval{Q} = \\mel{\\psi}{\\op{Q}}{\\psi} = \\sum_m\\sum_n c_m^*\\,Q_{mn}\\,c_n', note: 'insert completeness on both sides of $\\op{Q}$', at: 1 },
            { tex: '\\ket{\\psi} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big): \\quad \\expval{x} = \\tfrac12\\big(x_{11} + x_{12} + x_{21} + x_{22}\\big)', note: 'only the top-left block of four entries contributes', at: 2 },
            { tex: '\\expval{x} = \\tfrac12\\Big(\\frac a2 + \\frac a2 - \\frac{32\\,a}{9\\pi^2}\\Big) = \\frac a2 - \\frac{16\\,a}{9\\pi^2} \\approx 0.32\\,a', note: 'left of center, as the left-leaning state of Lesson 3.2 should be', at: 3, box: true }
          ]
        },
        say: [
          'Matrix elements also give expectation values.',
          'The expectation value of Q is the bra psi, Q, ket psi. Insert completeness on both sides of Q, and it becomes a double sum: the row of conjugated components, times the matrix, times the column.',
          'Take the left-leaning state from the last lesson, one over root two times ket one plus ket two. Only the top-left block of four entries contributes.',
          'The diagonal entries give a over two, and the two equal off-diagonal entries pull the average left, to about zero point three two a: the starting point of the sloshing in Lesson two point seven.'
        ]
      },
      {
        section: 'The Hermitian conjugate',
        show: {
          type: 'eq', title: 'The Hermitian conjugate', size: 'sm',
          lines: [
            { tex: '\\braket{\\phi}{\\op{Q}^\\dagger\\psi} = \\braket{\\op{Q}\\phi}{\\psi} \\qquad \\text{for all } \\ket{\\phi},\\ \\ket{\\psi}', note: 'the definition: $\\op{Q}$ crosses the bracket and becomes $\\op{Q}^\\dagger$', at: 1, box: true },
            { tex: '(Q^\\dagger)_{mn} = \\braket{m}{\\op{Q}^\\dagger n} = \\braket{\\op{Q}m}{n} = \\braket{n}{\\op{Q}m}^* = Q_{nm}^*', note: 'apply the definition, then swap the bracket', at: 2 },
            { tex: 'Q^\\dagger: \\ \\text{transpose the matrix, then conjugate every entry}', note: 'the conjugate transpose of Lesson M3.6', at: 3 }
          ]
        },
        say: [
          'One more construction, which the next lesson needs. Every operator Q has a partner, Q dagger, called its Hermitian conjugate.',
          'It is defined by moving Q across a bracket: Q dagger acting on psi, bracketed with phi, equals Q acting on phi, bracketed with psi, for every pair of states.',
          'Its matrix elements follow in three moves: apply the definition, swap the bracket, which conjugates it, and recognize Q n m. So entry m n of Q dagger is the conjugate of entry n m of Q.',
          'In words: transpose the matrix, then conjugate every entry. It is the conjugate transpose from Part One.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The recipe on a two by two matrix',
          lines: [
            { tex: 'A = \\begin{pmatrix} 1 & 2 \\\\ i & 3 \\end{pmatrix}', note: 'the matrix from earlier', at: 0 },
            { tex: 'A^{\\mathsf T} = \\begin{pmatrix} 1 & i \\\\ 2 & 3 \\end{pmatrix}', note: 'transpose: rows become columns', at: 1 },
            { tex: 'A^\\dagger = \\begin{pmatrix} 1 & -i \\\\ 2 & 3 \\end{pmatrix} \\ne A', note: 'conjugate every entry', at: 2, box: true },
            { tex: '\\text{the bra of } A\\ket{\\psi} \\text{ is } \\bra{\\psi}A^\\dagger', note: 'because $\\braket{A\\psi}{\\phi} = \\braket{\\psi}{A^\\dagger\\phi}$ for every $\\ket{\\phi}$', at: 3 }
          ]
        },
        say: [
          'Here is the recipe at work on the matrix A from earlier.',
          'Transpose it: rows become columns, so the i moves from the bottom left corner to the top right.',
          'Then conjugate every entry, so i becomes minus i. The result is not A itself, so this operator is not its own conjugate.',
          'The dagger also turns the ket A psi into a bra: the bra psi, followed by A dagger. That is the definition again: A in the first slot becomes A dagger in the second.'
        ],
        ask: { q: 'For $Q = \\begin{pmatrix} 2 & 1 + i \\\\ 3 & 0 \\end{pmatrix}$, what is the entry in row 1, column 2 of $Q^\\dagger$?', choices: ['$1 + i$', '$1 - i$', '$3$', '$-3$'], answer: 2, explain: '$(Q^\\dagger)_{12} = Q_{21}^* = 3^* = 3$. Conjugating the entry that already sits in that place, $1 + i \\to 1 - i$, forgets the transpose: that number belongs in row 2, column 1 of $Q^\\dagger$.' }
      },
      {
        show: {
          type: 'eq', title: 'Three rules for daggers', size: 'sm',
          lines: [
            { tex: '(c\\,\\op{Q})^\\dagger = c^*\\,\\op{Q}^\\dagger', note: 'a number comes out conjugated: $\\braket{c\\,\\op{Q}\\phi}{\\psi} = c^*\\braket{\\op{Q}\\phi}{\\psi}$', at: 1 },
            { tex: '\\braket{\\op{A}\\op{B}\\phi}{\\psi} = \\braket{\\op{B}\\phi}{\\op{A}^\\dagger\\psi} = \\braket{\\phi}{\\op{B}^\\dagger\\op{A}^\\dagger\\psi}', note: 'move $\\op{A}$ across, then $\\op{B}$', at: 2 },
            { tex: '(\\op{A}\\op{B})^\\dagger = \\op{B}^\\dagger\\op{A}^\\dagger', note: 'so the order reverses', at: 3, box: true },
            { tex: '\\op{x}^\\dagger = \\op{x}', note: 'multiplying by a real $x$ works on either function in the integral', at: 4 }
          ]
        },
        say: [
          'Three rules for daggers will come up again and again.',
          'A number in front of an operator comes out conjugated, because moving the operator across a bracket puts the number in the first slot.',
          'For a product, move A across the bracket first, then B. Each one turns into its dagger on the way.',
          'So the dagger of a product is the product of the daggers in reverse order, as with transposes of matrices.',
          'And the position operator is its own conjugate: multiplying by a real number x can be done to either function in the integral. Operators like that are the subject of the next lesson.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'In a basis, an operator is its table of matrix elements $Q_{mn} = \\mel{m}{\\op{Q}}{n}$, each one a bracket or an integral.',
            'Acting with $\\op{Q}$ is matrix times column, and $\\expval{Q} = \\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n$.',
            'In the well, $\\Ham$ is diagonal; $\\op{x}$ has $a/2$ on its diagonal and $x_{12} = -16a/(9\\pi^2)$.',
            'The Hermitian conjugate has $(Q^\\dagger)_{mn} = Q_{nm}^*$, and $(\\op{A}\\op{B})^\\dagger = \\op{B}^\\dagger\\op{A}^\\dagger$.'
          ]
        },
        say: [
          'To recap.',
          'In a basis, an operator becomes a table of matrix elements: brackets, or integrals of psi m star times Q acting on psi n.',
          'Acting with the operator is a matrix times a column, and an expectation value is a row, times the matrix, times a column.',
          'In the well, the energy matrix is diagonal, while position has a over two on its diagonal and a pattern of entries off it.',
          'And the Hermitian conjugate is the conjugate transpose, with products in reverse order. Next: operators that equal their own conjugate, and why every observable is one of them.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3aMatrix', title: 'Operators as matrices in the well',
        config: { op: 'x', state: 'left' },
        intro: 'The first four stationary states of a well of width $a$ form the basis, with $\\hbar = m = a = 1$. The grid shows $Q_{mn} = \\mel{m}{\\hat Q}{n}$ for the chosen operator, shaded by size, with the diagonal in gold. Beside it are the components $c_n$ of the chosen state and the first four components of $\\hat Q\\ket{\\psi}$. Below are the expectation value $\\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n$ and a check of whether the block equals its conjugate transpose.',
        tasks: [
          'Choose **Energy**. Before you look, predict the whole grid in units of $E_1$. Then choose the state $(\\ket{1} + \\ket{2})/\\sqrt2$ and predict $\\expval{H}$.',
          'Choose **Position** and the state $\\ket{1}$. The output column is column 1 of the grid. Which of its entries are zero, and why?',
          'Still with **Position**, choose $(\\ket{1} + \\ket{2})/\\sqrt2$ and check that $\\expval{x} = 0.32$. Now predict $\\expval{x}$ for $(\\ket{1} + i\\ket{2})/\\sqrt2$, where the second component carries a factor $i$, then check. What happened to the off-diagonal terms?',
          'Choose **Momentum**. Predict the diagonal and the entry $p_{12}$ from the first worked example, then compare $\\expval{p}$ for the two states of the previous task. Turn on **Show the conjugate transpose**: does the grid change?',
          'Choose **The product x̂p̂** and switch the conjugate transpose on and off. Read the diagonal entries, then $\\expval{\\hat x\\hat p}$ in the state $\\ket{1}$. Can the average of measured values be imaginary? The next lesson takes up this question.'
        ]
      }
    ],
    examples: [
      {
        title: 'The momentum matrix in the well',
        prompt: 'Find the momentum matrix element $p_{12} = \\mel{1}{\\op{p}}{2}$ in a well of width $a$, then $p_{21}$. Use the $2 \\times 2$ block to find $\\expval{p}$ in the states $\\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$ and $\\tfrac{1}{\\sqrt2}\\big(\\ket{1} + i\\ket{2}\\big)$.',
        steps: [
          '**Set up.** $p_{12} = \\displaystyle\\int_0^a \\psi_1\\,\\Big(-i\\hbar\\,\\dv{\\psi_2}{x}\\Big)\\dd x$, with $\\psi_n = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$. The $\\psi_n$ are real, so the conjugate on $\\psi_1$ changes nothing.',
          '**Differentiate.** $\\dv{\\psi_2}{x} = \\sqrt{\\tfrac2a}\\,\\dfrac{2\\pi}{a}\\cos\\dfrac{2\\pi x}{a}$, so $p_{12} = -i\\hbar\\,\\dfrac2a\\,\\dfrac{2\\pi}{a}\\displaystyle\\int_0^a \\sin\\frac{\\pi x}{a}\\cos\\frac{2\\pi x}{a}\\,\\dd x$.',
          '**Substitute, then product to sum.** With $u = \\pi x/a$ and $\\sin u\\cos 2u = \\tfrac12(\\sin 3u - \\sin u)$, the integral is $\\dfrac{a}{\\pi}\\cdot\\dfrac12\\displaystyle\\int_0^\\pi (\\sin 3u - \\sin u)\\,\\dd u = \\frac{a}{2\\pi}\\Big(\\frac23 - 2\\Big) = -\\frac{2a}{3\\pi}$.',
          '**Assemble.** $p_{12} = -i\\hbar\\,\\dfrac{4\\pi}{a^2}\\Big(-\\dfrac{2a}{3\\pi}\\Big) = \\dfrac{8i\\hbar}{3a}$.',
          '**The mirror entry.** $p_{21} = -i\\hbar\\int_0^a \\psi_2\\,\\psi_1\'\\,\\dd x$. Integrating by parts, with a boundary term that vanishes because both states are zero at the walls, gives $\\int_0^a \\psi_2\\psi_1\'\\,\\dd x = -\\int_0^a \\psi_1\\psi_2\'\\,\\dd x$, so $p_{21} = -\\dfrac{8i\\hbar}{3a} = p_{12}^*$. The diagonal entries vanish, since $\\int_0^a \\psi_n\\psi_n\'\\,\\dd x = \\tfrac12\\big[\\psi_n^2\\big]_0^a = 0$.',
          '**Two expectation values.** For $c = \\tfrac{1}{\\sqrt2}(1,\\ 1)$: $\\expval{p} = \\tfrac12(p_{12} + p_{21}) = 0$. For $c = \\tfrac{1}{\\sqrt2}(1,\\ i)$: $\\expval{p} = \\tfrac12\\big(p_{12}\\,i + (-i)\\,p_{21}\\big) = \\tfrac12\\Big(-\\dfrac{8\\hbar}{3a} - \\dfrac{8\\hbar}{3a}\\Big) = -\\dfrac{8\\hbar}{3a}$.',
          '**Interpretation.** A real state has zero average momentum, as Lesson 1.9 found. The factor $i$ on $\\ket{2}$ sets the state moving, here toward the left wall, and the momentum matrix, though purely imaginary off the diagonal, still gives a real average.'
        ],
        takeaway: 'Matrix elements of derivative operators come from one product-to-sum identity and the values of sines at the walls. An imaginary entry above the diagonal, mirrored by its conjugate below, still gives real averages.'
      },
      {
        title: 'An operator built from a ket and a bra',
        prompt: 'On a two-state system with orthonormal basis $\\ket{1}, \\ket{2}$, let $\\op{L} = i\\ket{1}\\bra{2}$. Find its matrix, what it does to each basis ket, its Hermitian conjugate, and the matrices of $\\op{L}^\\dagger\\op{L}$ and $\\op{L} + \\op{L}^\\dagger$.',
        steps: [
          '**Matrix elements.** $L_{mn} = \\mel{m}{\\op{L}}{n} = i\\braket{m}{1}\\braket{2}{n} = i\\,\\delta_{m1}\\,\\delta_{2n}$. Only $L_{12} = i$ survives, so $L = \\begin{pmatrix} 0 & i \\\\ 0 & 0 \\end{pmatrix}$.',
          '**Action.** $\\op{L}\\ket{2} = i\\ket{1}\\braket{2}{2} = i\\ket{1}$ and $\\op{L}\\ket{1} = i\\ket{1}\\braket{2}{1} = 0$. Column 2 of the matrix is the column of $i\\ket{1}$, and column 1 is zero.',
          '**Hermitian conjugate.** Transpose and conjugate: $L^\\dagger = \\begin{pmatrix} 0 & 0 \\\\ -i & 0 \\end{pmatrix}$, the matrix of $-i\\ket{2}\\bra{1}$. In general $\\big(c\\ket{a}\\bra{b}\\big)^\\dagger = c^*\\ket{b}\\bra{a}$.',
          '**A product.** $\\op{L}^\\dagger\\op{L} = (-i)(i)\\ket{2}\\braket{1}{1}\\bra{2} = \\ket{2}\\bra{2}$, the projector onto $\\ket{2}$. As matrices, $\\begin{pmatrix} 0 & 0 \\\\ -i & 0 \\end{pmatrix}\\begin{pmatrix} 0 & i \\\\ 0 & 0 \\end{pmatrix} = \\begin{pmatrix} 0 & 0 \\\\ 0 & 1 \\end{pmatrix}$.',
          '**A sum.** $L + L^\\dagger = \\begin{pmatrix} 0 & i \\\\ -i & 0 \\end{pmatrix}$. Its transpose is $\\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}$, and conjugating that gives back $\\begin{pmatrix} 0 & i \\\\ -i & 0 \\end{pmatrix}$: this combination equals its own conjugate.',
          '**Two expectation values.** In $\\ket{\\psi} = \\tfrac{1}{\\sqrt2}(\\ket{1} + \\ket{2})$: $\\expval{L} = \\tfrac12(1,\\ 1)\\,(i,\\ 0) = \\tfrac{i}{2}$, imaginary, while $\\expval{L + L^\\dagger} = \\tfrac12\\big(i + (-i)\\big) = 0$, real. Only the self-conjugate combination behaves like a measured average, which is the theme of the next lesson.'
        ],
        takeaway: 'A ket followed by a bra is an operator whose matrix has a single nonzero entry. Taking the dagger swaps the ket and the bra and conjugates the number in front.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Columns are outputs', prompt: 'An operator acts on two basis kets as $\\op{Q}\\ket{1} = 2\\ket{1} + 3\\ket{2}$ and $\\op{Q}\\ket{2} = -\\ket{1} + 4\\ket{2}$. What is the matrix element $Q_{21} = \\mel{2}{\\op{Q}}{1}$?', answer: 3, hints: ['$Q_{21}$ is the component along $\\ket{2}$ of the ket $\\op{Q}\\ket{1}$.'], solution: '$Q_{21} = \\bra{2}\\big(2\\ket{1} + 3\\ket{2}\\big) = 2\\braket{2}{1} + 3\\braket{2}{2} = 3$. The full matrix is $\\begin{pmatrix} 2 & -1 \\\\ 3 & 4 \\end{pmatrix}$: column $n$ holds the components of $\\op{Q}\\ket{n}$.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'Matrix times column', prompt: 'Let $Q = \\begin{pmatrix} 2 & -i \\\\ i & 1 \\end{pmatrix}$ act on $\\ket{\\psi} = \\begin{pmatrix} 1 \\\\ 1 \\end{pmatrix}$. What is the second component of $Q\\ket{\\psi}$?', answer: '1+i', hints: ['Row 2 of the matrix times the column.'], solution: 'Row 2 times the column: $i\\cdot 1 + 1\\cdot 1 = 1 + i$. The first component is $2\\cdot 1 + (-i)\\cdot 1 = 2 - i$, so $Q\\ket{\\psi} = \\begin{pmatrix} 2 - i \\\\ 1 + i \\end{pmatrix}$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Conjugate transpose', prompt: 'What is $Q^\\dagger$ for $Q = \\begin{pmatrix} 1 & 2 + i \\\\ 0 & 3i \\end{pmatrix}$?', choices: ['$\\begin{pmatrix} 1 & 0 \\\\ 2 + i & 3i \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 2 - i \\\\ 0 & -3i \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 0 \\\\ 2 - i & -3i \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 0 \\\\ -2 - i & -3i \\end{pmatrix}$'], answer: 2, why: ['This is only the transpose. The entries must also be conjugated.', 'This conjugates the entries but leaves them in place: the transpose is missing.', 'Transpose, then conjugate: $(Q^\\dagger)_{21} = Q_{12}^* = 2 - i$ and $(Q^\\dagger)_{22} = (3i)^* = -3i$.', 'Conjugation flips the sign of the imaginary part only: $(2 + i)^* = 2 - i$, not $-2 - i$.'], hints: ['Move each entry $Q_{mn}$ to position $(n, m)$, then conjugate it.'], solution: 'Transposing gives $\\begin{pmatrix} 1 & 0 \\\\ 2 + i & 3i \\end{pmatrix}$, and conjugating every entry gives $Q^\\dagger = \\begin{pmatrix} 1 & 0 \\\\ 2 - i & -3i \\end{pmatrix}$. This differs from $Q$, so $Q$ is not its own conjugate.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'An expectation value', prompt: 'An observable has the matrix $Q = \\begin{pmatrix} 3 & 1 \\\\ 1 & -1 \\end{pmatrix}$ in the basis $\\ket{1}, \\ket{2}$. Find $\\expval{Q}$ in the state $\\ket{\\psi} = 0.6\\ket{1} + 0.8\\ket{2}$.', answer: 1.4, hints: ['$\\expval{Q} = \\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n$ has four terms.'], solution: '$\\expval{Q} = (0.6)^2(3) + (0.6)(1)(0.8) + (0.8)(1)(0.6) + (0.8)^2(-1) = 1.08 + 0.48 + 0.48 - 0.64 = 1.40$. The two off-diagonal terms together contribute $0.96$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Position from the table', prompt: 'A particle in a well of width $a$ is in the state $0.6\\ket{2} + 0.8\\ket{3}$. Use the position matrix of the lecture to find $\\expval{x}$, in units of $a$.', answer: 0.31324, hints: ['Only $x_{22}$, $x_{33}$, $x_{23}$, and $x_{32}$ contribute.', 'From the general formula, $x_{23} = -\\dfrac{8a\\cdot 6}{\\pi^2\\,(4 - 9)^2} = -\\dfrac{48a}{25\\pi^2}$.'], solution: '$\\expval{x} = (0.6)^2 x_{22} + (0.8)^2 x_{33} + 2(0.6)(0.8)\\,x_{23} = 0.36\\cdot\\tfrac a2 + 0.64\\cdot\\tfrac a2 + 0.96\\Big(-\\dfrac{48a}{25\\pi^2}\\Big) = 0.5a - 0.187a = 0.313a$. Here $m + n = 5$ is odd, so the cross term pulls the average off center.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Momentum from the table', prompt: 'Using $p_{12} = 8i\\hbar/(3a)$ and $p_{21} = -8i\\hbar/(3a)$ from the first worked example, find $\\expval{p}$ in units of $\\hbar/a$ for the state $0.6\\ket{1} + 0.8i\\ket{2}$.', answer: -2.56, hints: ['$\\expval{p} = c_1^*\\,p_{12}\\,c_2 + c_2^*\\,p_{21}\\,c_1$, since the diagonal entries vanish.', 'Remember $c_2^* = -0.8i$.'], solution: '$\\expval{p} = (0.6)\\Big(\\dfrac{8i\\hbar}{3a}\\Big)(0.8i) + (-0.8i)\\Big(-\\dfrac{8i\\hbar}{3a}\\Big)(0.6)$. Each term is $0.48\\cdot\\dfrac{8\\hbar}{3a}\\,i^2 = -1.28\\,\\dfrac{\\hbar}{a}$, so $\\expval{p} = -2.56\\,\\hbar/a$. It is real, and negative: this state starts out moving toward the left wall.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Reading a matrix', prompt: 'Which statements about the matrix $Q_{mn} = \\mel{m}{\\op{Q}}{n}$ of an operator are true? Select all that apply.', choices: ['Column $n$ holds the components of $\\op{Q}\\ket{n}$.', '$Q_{mn} = \\int \\psi_m^*(x)\\,\\op{Q}\\,\\psi_n(x)\\,\\dd x$ when the basis kets have wave functions $\\psi_n$.', 'The same operator has different matrices in different bases.', 'Every operator has $Q_{mn} = Q_{nm}$.', 'An operator is diagonal in a basis made of its own eigenvectors.', 'The matrix of $\\op{Q}^\\dagger$ is the transpose of the matrix of $\\op{Q}$.'], answer: [0, 1, 2, 4], hints: ['Go back to $\\op{Q}\\ket{n} = \\sum_m \\ket{m}\\,Q_{mn}$ for the first and last statements.'], solution: '(a) True: $Q_{mn}$ is component $m$ of $\\op{Q}\\ket{n}$. (b) True: this is the bracket written as an integral. (c) True: the numbers depend on the basis, just as the components of a vector do. (d) False: the matrix $A = \\begin{pmatrix} 1 & 2 \\\\ i & 3 \\end{pmatrix}$ of the lecture is a counterexample. (e) True: if $\\op{Q}\\ket{n} = q_n\\ket{n}$, then $Q_{mn} = q_n\\,\\delta_{mn}$. (f) False: it is the conjugate transpose, $(Q^\\dagger)_{mn} = Q_{nm}^*$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Products and daggers', prompt: '(a) Insert completeness between $\\op{A}$ and $\\op{B}$ to show that the matrix of a product is the product of the matrices, $(AB)_{mn} = \\sum_k A_{mk}B_{kn}$. (b) Use $(A^\\dagger)_{mn} = A_{nm}^*$ to show that the diagonal entries of $A^\\dagger A$ are real and never negative, for any operator $\\op{A}$. (c) Interpret $(A^\\dagger A)_{nn}$ as the squared length of a ket.', hints: ['(a) $(AB)_{mn} = \\mel{m}{\\op{A}\\op{B}}{n} = \\bra{m}\\op{A}\\Big(\\sum_k \\ket{k}\\bra{k}\\Big)\\op{B}\\ket{n}$.', '(b) $(A^\\dagger A)_{nn} = \\sum_k (A^\\dagger)_{nk}A_{kn} = \\sum_k A_{kn}^*A_{kn}$.'], solution: '(a) $(AB)_{mn} = \\mel{m}{\\op{A}\\op{B}}{n} = \\sum_k \\mel{m}{\\op{A}}{k}\\mel{k}{\\op{B}}{n} = \\sum_k A_{mk}B_{kn}$, the row-times-column rule for multiplying matrices. (b) By (a), $(A^\\dagger A)_{nn} = \\sum_k (A^\\dagger)_{nk}A_{kn} = \\sum_k A_{kn}^*A_{kn} = \\sum_k \\abs{A_{kn}}^2$, a sum of absolute squares: real and never negative. (c) The numbers $A_{kn}$ are the components of $\\op{A}\\ket{n}$, so $(A^\\dagger A)_{nn} = \\braket{\\op{A}n}{\\op{A}n}$, the squared length of the ket $\\op{A}\\ket{n}$. It is zero only when $\\op{A}$ destroys $\\ket{n}$, as $\\op{L}$ destroys $\\ket{1}$ in the second worked example.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The position matrix', prompt: 'Derive the position matrix elements of the well for $m \\ne n$: show that $x_{mn} = -\\dfrac{8amn}{\\pi^2(m^2 - n^2)^2}$ when $m + n$ is odd, and $x_{mn} = 0$ when $m + n$ is even. Check your formula against $x_{12} = -16a/(9\\pi^2)$.', hints: ['Substitute $u = \\pi x/a$ and use $2\\sin mu\\,\\sin nu = \\cos(m - n)u - \\cos(m + n)u$.', 'For any nonzero integer $k$, $\\int_0^\\pi u\\cos ku\\,\\dd u = \\dfrac{(-1)^k - 1}{k^2}$, by parts.'], solution: 'With $u = \\pi x/a$, $x_{mn} = \\dfrac{2a}{\\pi^2}\\displaystyle\\int_0^\\pi u\\sin mu\\,\\sin nu\\,\\dd u = \\frac{a}{\\pi^2}\\int_0^\\pi u\\big[\\cos(m - n)u - \\cos(m + n)u\\big]\\dd u$. Apply the hint with $k = m - n$ and $k = m + n$, which have the same parity as $m + n$: $x_{mn} = \\dfrac{a}{\\pi^2}\\Big[\\dfrac{(-1)^{m+n} - 1}{(m - n)^2} - \\dfrac{(-1)^{m+n} - 1}{(m + n)^2}\\Big]$. If $m + n$ is even, both numerators vanish and $x_{mn} = 0$. If $m + n$ is odd, both numerators are $-2$, so $x_{mn} = -\\dfrac{2a}{\\pi^2}\\Big[\\dfrac{1}{(m - n)^2} - \\dfrac{1}{(m + n)^2}\\Big] = -\\dfrac{2a}{\\pi^2}\\cdot\\dfrac{(m + n)^2 - (m - n)^2}{(m^2 - n^2)^2} = -\\dfrac{8amn}{\\pi^2(m^2 - n^2)^2}$, because $(m + n)^2 - (m - n)^2 = 4mn$. For $m = 1$, $n = 2$ this is $-\\dfrac{16a}{9\\pi^2}$, as in Lesson 2.7.' }
    ],
    keyIdeas: [
      'In a basis, an operator is fully described by its matrix elements $Q_{mn} = \\mel{m}{\\op{Q}}{n} = \\int \\psi_m^*\\,\\op{Q}\\,\\psi_n\\,\\dd x$; column $n$ holds the components of $\\op{Q}\\ket{n}$.',
      'Acting with an operator is a matrix times a column, $c\'_m = \\sum_n Q_{mn}c_n$, and expectation values are $\\expval{Q} = \\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n$.',
      'An operator is diagonal in a basis of its own eigenvectors, as the Hamiltonian is in the energy basis.',
      'In the well basis, position has $a/2$ on its diagonal and $x_{mn} = -8amn/\\big[\\pi^2(m^2 - n^2)^2\\big]$ for $m + n$ odd. These entries are what make mixtures slosh.',
      'The Hermitian conjugate is defined by $\\braket{\\phi}{\\op{Q}^\\dagger\\psi} = \\braket{\\op{Q}\\phi}{\\psi}$. Its matrix is the conjugate transpose, and $(\\op{A}\\op{B})^\\dagger = \\op{B}^\\dagger\\op{A}^\\dagger$.'
    ],
    equations: [
      { label: 'Matrix elements', tex: 'Q_{mn} = \\mel{m}{\\op{Q}}{n} = \\int \\psi_m^*(x)\\,\\op{Q}\\,\\psi_n(x)\\,\\dd x' },
      { label: 'Acting with an operator', tex: '\\braket{m}{\\op{Q}\\psi} = \\sum_n Q_{mn}\\,c_n' },
      { label: 'Expectation value', tex: '\\expval{Q} = \\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n' },
      { label: 'Hermitian conjugate', tex: '\\braket{\\phi}{\\op{Q}^\\dagger\\psi} = \\braket{\\op{Q}\\phi}{\\psi}, \\qquad (Q^\\dagger)_{mn} = Q_{nm}^*' },
      { label: 'Dagger of a product', tex: '(\\op{A}\\op{B})^\\dagger = \\op{B}^\\dagger\\op{A}^\\dagger' }
    ],
    terms: [
      { term: 'Matrix element', def: 'The number $Q_{mn} = \\mel{m}{\\op{Q}}{n}$: component $m$ of the operator acting on basis ket $n$.' },
      { term: 'Matrix of an operator', def: 'The table of all its matrix elements in a chosen basis. It turns the column of a ket’s components into the column of the output’s components.' },
      { term: 'Hermitian conjugate', def: 'The operator $\\op{Q}^\\dagger$ defined by $\\braket{\\phi}{\\op{Q}^\\dagger\\psi} = \\braket{\\op{Q}\\phi}{\\psi}$. Its matrix is the conjugate transpose of the matrix of $\\op{Q}$.' },
      { term: 'Conjugate transpose', def: 'A matrix with rows and columns swapped and every entry conjugated: $(Q^\\dagger)_{mn} = Q_{nm}^*$.' },
      { term: 'Diagonal matrix', def: 'A matrix whose only nonzero entries lie on the diagonal. An operator has one in a basis of its own eigenvectors.' }
    ],
    further: [
      'Matrix elements are where Heisenberg’s matrix mechanics began in 1925: he arranged the frequencies and strengths of spectral lines in tables indexed by two states, and Born recognized the tables as matrices.'
    ]
  });

  // =====================================================================================
  // 3.4  Observables are Hermitian
  // =====================================================================================
  QM.lesson({
    id: 'q3l4',
    title: 'Observables are Hermitian',
    hook: 'Measured values are real numbers, and that one fact forces every observable to equal its own Hermitian conjugate.',
    objectives: [
      'Explain why real expectation values force an observable to satisfy $\\op{Q}^\\dagger = \\op{Q}$, and check the condition for a matrix.',
      'Show that position, momentum, and energy are Hermitian, using integration by parts for momentum.',
      'Recognize operators that are not Hermitian, such as $\\dd/\\dd x$ and $\\op{x}\\op{p}$.',
      'Prove that a state has zero spread in $Q$ exactly when it is an eigenstate of $\\op{Q}$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.4', title: 'Observables are Hermitian', sub: 'Real results force a symmetry on every measurable quantity' },
        say: [
          'Every quantity you can measure, position, momentum, energy, is represented by an operator.',
          'But not every operator can stand for a measurement. This lesson finds the condition, and it follows from one plain fact: measurements give real numbers.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Real results demand real averages', 'What that forces: $\\op{Q}^\\dagger = \\op{Q}$', 'Checking position, momentum, and energy', 'States with no spread', 'Zero spread means an eigenstate'] },
        say: [
          'Here is the plan.',
          'We start from the fact that averages of measured numbers are real.',
          'We show that this forces an observable to equal its own Hermitian conjugate.',
          'Then we check the operators we already use: position, momentum, and energy.',
          'Next we ask which states give the same result every time.',
          'And we find that they are exactly the eigenstates of the observable.'
        ],
        hold: 1
      },
      {
        section: 'Real averages',
        show: {
          type: 'eq', title: 'Real results demand real averages', size: 'sm',
          lines: [
            { tex: '\\expval{Q} = \\int \\psi^*(x)\\,\\op{Q}\\,\\psi(x)\\,\\dd x = \\mel{\\psi}{\\op{Q}}{\\psi}', note: 'the expectation value (Lessons 1.8 and 3.3)', at: 1 },
            { tex: '\\expval{Q}^* = \\expval{Q} \\quad \\text{in every state}', note: 'an average of real numbers is real', at: 2, box: true },
            { tex: '\\expval{Q}^* = \\braket{\\psi}{\\op{Q}\\psi}^* = \\braket{\\op{Q}\\psi}{\\psi} = \\braket{\\psi}{\\op{Q}^\\dagger\\psi}', note: 'swap the bracket, then use the definition of the dagger', at: 3 },
            { tex: '\\mel{\\psi}{\\op{Q}}{\\psi} = \\mel{\\psi}{\\op{Q}^\\dagger}{\\psi} \\quad \\text{for every } \\ket{\\psi}', note: 'what reality demands', at: 4 }
          ]
        },
        say: [
          'Start with a fact about the laboratory.',
          'The expectation value of Q, from Lessons one point eight and three point three, is the bracket of psi with Q psi.',
          'It is an average of measured values, which are real numbers. So it must be real, in every state the system could be in.',
          'Take its conjugate. Swapping the two sides of a bracket conjugates it, and the definition of the dagger then moves Q back to the right as Q dagger.',
          'So a real average means the bracket of psi with Q psi equals the bracket of psi with Q dagger psi, for every state psi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Testing a matrix with four states', size: 'sm',
          lines: [
            { tex: 'Q = \\begin{pmatrix} Q_{11} & Q_{12} \\\\ Q_{21} & Q_{22} \\end{pmatrix}', note: 'any two-by-two observable', at: 0 },
            { tex: '\\ket{1}: \\ \\expval{Q} = Q_{11}, \\qquad \\ket{2}: \\ \\expval{Q} = Q_{22}', note: 'so both diagonal entries are real', at: 1 },
            { tex: '\\ket{1} + \\ket{2}: \\quad Q_{11} + Q_{12} + Q_{21} + Q_{22} \\ \\text{real}', note: 'so $Q_{12} + Q_{21}$ is real: opposite imaginary parts', at: 2 },
            { tex: '\\ket{1} + i\\ket{2}: \\quad Q_{11} + i\\,Q_{12} - i\\,Q_{21} + Q_{22} \\ \\text{real}', note: 'so $i(Q_{12} - Q_{21})$ is real: equal real parts', at: 3 },
            { tex: 'Q_{21} = Q_{12}^*', note: 'the matrix equals its conjugate transpose', at: 4, box: true }
          ]
        },
        say: [
          'Does that really force anything? Test it on a two by two matrix, using four simple states.',
          'In the state ket one, the average is Q one one, and in ket two it is Q two two. So both diagonal entries must be real.',
          'In ket one plus ket two, the average is the sum of all four entries, up to a positive factor. So Q one two plus Q two one is real: their imaginary parts are opposite.',
          'In ket one plus i ket two, the bra carries minus i. The average contains i times the difference of Q one two and Q two one, which must be real, so their real parts are equal.',
          'Equal real parts and opposite imaginary parts: Q two one is the conjugate of Q one two. The matrix equals its own conjugate transpose.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Observables are Hermitian', size: 'sm',
          lines: [
            { tex: '\\ket{m},\\quad \\ket{n},\\quad \\ket{m} + \\ket{n},\\quad \\ket{m} + i\\ket{n}', note: 'the same four tests, for every pair $m$, $n$, reach every entry in any number of dimensions', at: 0 },
            { tex: '\\op{Q}^\\dagger = \\op{Q}', note: 'Hermitian: equal to its own conjugate', at: 1, box: true },
            { tex: '\\braket{\\phi}{\\op{Q}\\psi} = \\braket{\\op{Q}\\phi}{\\psi} \\quad \\text{for all } \\ket{\\phi},\\ \\ket{\\psi}', note: 'it can act on either side of a bracket', at: 2 },
            { tex: '\\int \\phi^*\\,\\big(\\op{Q}\\psi\\big)\\,\\dd x = \\int \\big(\\op{Q}\\phi\\big)^*\\,\\psi\\,\\dd x', note: 'the same statement as integrals', at: 3 },
            { tex: 'Q_{mn} = Q_{nm}^*', note: 'as a matrix: a real diagonal, and conjugate mirror entries', at: 4 }
          ]
        },
        say: [
          'For a bigger matrix, run the same four tests on every pair of basis kets. Together they reach every entry, so the conclusion holds in any number of dimensions.',
          'An observable must equal its own Hermitian conjugate. Such an operator is called Hermitian.',
          'In Dirac notation, a Hermitian operator can act on either side of a bracket, with the same result.',
          'As integrals: Q can act on psi, or on phi, before you integrate.',
          'And as a matrix, the diagonal is real and mirror entries are conjugates. In words: every measurable quantity is a Hermitian operator, and that is exactly what keeps its averages real.'
        ],
        hold: 1.5
      },
      {
        section: 'Checking the operators we use',
        show: {
          type: 'eq', title: 'Position: multiplying by a real number',
          lines: [
            { tex: '\\braket{\\phi}{\\op{x}\\psi} = \\int \\phi^*(x)\\;x\\;\\psi(x)\\,\\dd x', note: 'the bracket as an integral', at: 1 },
            { tex: '= \\int \\big(x\\,\\phi(x)\\big)^*\\,\\psi(x)\\,\\dd x = \\braket{\\op{x}\\phi}{\\psi}', note: '$x$ is real, so $x = x^*$', at: 2, box: true },
            { tex: 'V(x) \\ \\text{real} \\;\\Rightarrow\\; V \\ \\text{Hermitian}', note: 'any real function of $x$ works the same way', at: 3 }
          ]
        },
        say: [
          'Now check the operators we already use. Position first.',
          'The bracket of phi with x psi is the integral of phi star, times x, times psi.',
          'Because x is real, it equals its own conjugate, so it can be moved under the star with phi. That is the bracket of x phi with psi. Position is Hermitian.',
          'The same holds for any real function of position, such as a potential energy.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Momentum: integrate by parts', size: 'sm',
          lines: [
            { tex: '\\braket{\\phi}{\\op{p}\\psi} = \\int_{-\\infty}^{\\infty} \\phi^*\\Big(-i\\hbar\\,\\dv{\\psi}{x}\\Big)\\dd x', note: 'the definition of momentum', at: 1 },
            { tex: '= \\Big[-i\\hbar\\,\\phi^*\\psi\\Big]_{-\\infty}^{\\infty} + i\\hbar\\int_{-\\infty}^{\\infty} \\dv{\\phi^*}{x}\\,\\psi\\,\\dd x', note: 'integrate by parts (Lesson M5.5)', at: 2 },
            { tex: '= 0 + \\int_{-\\infty}^{\\infty} \\Big(-i\\hbar\\,\\dv{\\phi}{x}\\Big)^{\\!*}\\psi\\,\\dd x', note: 'normalizable states vanish far away; and $i\\hbar\\,(\\phi^*)\' = (-i\\hbar\\,\\phi\')^*$', at: 3 },
            { tex: '\\braket{\\phi}{\\op{p}\\psi} = \\braket{\\op{p}\\phi}{\\psi}', note: 'momentum is Hermitian', at: 4, box: true }
          ]
        },
        say: [
          'Momentum takes one integration by parts, as in Part One.',
          'Write the bracket of phi with p psi as an integral, with minus i h-bar times the derivative of psi.',
          'Integrate by parts. The derivative moves from psi to phi star, picking up a minus sign, and a boundary term appears.',
          'Normalizable states vanish far away, so the boundary term is zero. And i h-bar times the derivative of phi star is exactly the conjugate of minus i h-bar times the derivative of phi.',
          'So the bracket of phi with p psi equals the bracket of p phi with psi. Momentum is Hermitian.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Why momentum needs its $i$', size: 'sm',
          lines: [
            { tex: '\\Big\\langle \\phi \\,\\Big|\\, \\dv{\\psi}{x} \\Big\\rangle = -\\Big\\langle \\dv{\\phi}{x} \\,\\Big|\\, \\psi \\Big\\rangle', note: 'by parts, with no $i$: one minus sign', at: 1 },
            { tex: '\\Big(\\dv{}{x}\\Big)^\\dagger = -\\dv{}{x}', note: 'anti-Hermitian: its averages are imaginary', at: 2 },
            { tex: '(-i\\hbar)^* = i\\hbar', note: 'conjugating the factor $-i\\hbar$ gives a second minus sign', at: 3 },
            { tex: '\\op{p}^\\dagger = (-i\\hbar)^*\\Big(\\dv{}{x}\\Big)^\\dagger = (i\\hbar)\\Big(-\\dv{}{x}\\Big) = \\op{p}', note: 'the two signs cancel', at: 4, box: true }
          ]
        },
        say: [
          'Notice the role of the i.',
          'A plain derivative is not Hermitian. Integrating by parts moves it across the bracket with a minus sign.',
          'Its conjugate is minus itself. Such an operator is called anti-Hermitian, and its averages come out imaginary.',
          'Now include the factor minus i h-bar. Conjugating it supplies a second minus sign.',
          'The two signs cancel, and momentum equals its own conjugate. The i is there so that momentum can be measured.'
        ],
        ask: { q: 'Is the operator $\\dfrac{\\dd^2}{\\dd x^2}$ Hermitian, acting on normalizable functions?', choices: ['No: every derivative brings a minus sign across the bracket', 'Yes: it crosses the bracket twice, and the two minus signs cancel', 'Only after multiplying it by $i$', 'Only when it acts on real functions'], answer: 1, explain: 'Each $\\dd/\\dd x$ moves across with a minus sign, so $(\\dd^2/\\dd x^2)^\\dagger = (-1)^2\\,\\dd^2/\\dd x^2$. Indeed $\\dd^2/\\dd x^2 = -\\op{p}^2/\\hbar^2$. Multiplying it by $i$ would make it anti-Hermitian instead.' }
      },
      {
        show: {
          type: 'eq', title: 'Energy, and a product that fails', size: 'sm',
          lines: [
            { tex: '\\braket{\\phi}{\\op{p}^2\\psi} = \\braket{\\op{p}\\phi}{\\op{p}\\psi} = \\braket{\\op{p}^2\\phi}{\\psi}', note: 'move one $\\op{p}$ across, then the other', at: 1 },
            { tex: '\\Ham = \\frac{\\op{p}^2}{2m} + V(x) \\;\\Rightarrow\\; \\Ham^\\dagger = \\Ham', note: 'Hermitian pieces with real coefficients', at: 2, box: true },
            { tex: '(\\op{x}\\op{p})^\\dagger = \\op{p}^\\dagger\\op{x}^\\dagger = \\op{p}\\op{x} = \\op{x}\\op{p} - i\\hbar', note: 'daggers reverse the order (Lesson 3.3); the commutator from Lesson 2.8', at: 3 },
            { tex: '\\op{x}\\op{p} \\ \\text{is not Hermitian; } \\ \\tfrac12\\big(\\op{x}\\op{p} + \\op{p}\\op{x}\\big) \\ \\text{is}', note: 'the first worked example shows what goes wrong', at: 4 }
          ]
        },
        say: [
          'The Hamiltonian follows quickly.',
          'Momentum squared is Hermitian: move one factor of p across the bracket, then the other.',
          'The Hamiltonian is momentum squared over two m, plus a real potential: Hermitian pieces with real coefficients. So every energy average is real.',
          'Not every combination passes. The dagger of x times p is p times x, because daggers reverse the order, and p times x differs from x times p by minus i h-bar, the commutator from Lesson two point eight.',
          'So x p is not Hermitian and cannot be an observable, while the symmetric average of x p and p x is Hermitian.'
        ]
      },
      {
        section: 'States with no spread',
        show: {
          type: 'eq', title: 'When is a result certain?',
          lines: [
            { tex: '\\sigma_Q = 0', note: 'every measurement gives the same value: a determinate state', at: 1 },
            { tex: '\\sigma_Q^2 = \\expval{(Q - q)^2}, \\qquad q = \\expval{Q}', note: 'the average squared distance from the mean (Lesson M2.2)', at: 2 },
            { tex: '\\sigma_Q^2 = \\mel{\\psi}{(\\op{Q} - q)^2}{\\psi}', note: 'as an operator expectation value', at: 3 }
          ]
        },
        say: [
          'Now a second question. When does measuring Q give the same result every time?',
          'Then every result equals the average, and the spread sigma is zero. Such a state is called determinate for Q.',
          'Recall from Part One that the variance is the average squared distance from the mean, here called q.',
          'For an observable, that is the expectation value of the operator Q minus q, squared.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Zero spread means an eigenstate',
          lines: [
            { tex: '\\sigma_Q^2 = \\braket{\\psi}{(\\op{Q} - q)(\\op{Q} - q)\\psi} = \\braket{(\\op{Q} - q)\\psi}{(\\op{Q} - q)\\psi}', note: '$\\op{Q} - q$ is Hermitian because $q$ is real: move one factor across', at: 0, size: 32 },
            { tex: '\\sigma_Q^2 = \\norm{(\\op{Q} - q)\\,\\psi}^2', note: 'a squared length: $\\int \\abs{(\\op{Q} - q)\\,\\psi}^2\\,\\dd x$', at: 1 },
            { tex: '\\sigma_Q = 0 \\iff (\\op{Q} - q)\\,\\psi = 0 \\iff \\op{Q}\\psi = q\\,\\psi', note: 'only the zero vector has zero length', at: 2, box: true }
          ]
        },
        say: [
          'Write the square as two factors. Q minus q is Hermitian, because q is a real number, so one factor can move across the bracket.',
          'What remains is the bracket of a ket with itself: the squared length of Q minus q, acting on psi.',
          'A length is zero only for the zero vector. So the spread vanishes exactly when Q psi equals q times psi.',
          'In words: the states with a definite value of an observable are its eigenstates, and the definite value is the eigenvalue.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The spread, as a picture',
          draw(g, s) {
            const c = g.c;
            const Q = [[2, Math.sqrt(3) / 2], [Math.sqrt(3) / 2, 1]];
            let al = deg(80);
            if (s.cue >= 3) al = deg(80) + (deg(30) - deg(80)) * easeIO(since(s, 3) / 4.5);
            const p = [Math.cos(al), Math.sin(al)];
            const Qp = [Q[0][0] * p[0] + Q[0][1] * p[1], Q[1][0] * p[0] + Q[1][1] * p[1]];
            const q = p[0] * Qp[0] + p[1] * Qp[1];
            const along = [q * p[0], q * p[1]], perp = [Qp[0] - along[0], Qp[1] - along[1]], sig = Math.hypot(perp[0], perp[1]);
            const O = [330, 470], u = 115;
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            // eigenvector lines; the label for λ1 sits at the far end from where Qψ will point
            [[deg(30), c.purple, '\\lambda_1 = 2.5', -1.8, 0], [deg(120), c.teal, '\\lambda_2 = 0.5', 2.85, -22]].forEach(([t, col, lb, r, dx], k) => {
              seg2(g, O, u, [-1.6 * Math.cos(t), -1.6 * Math.sin(t)], [2.7 * Math.cos(t), 2.7 * Math.sin(t)], { color: col, width: 1.5, alpha: 0.5 });
              g.tex('ev' + k, lb, O[0] + r * u * Math.cos(t) + dx, O[1] - r * u * Math.sin(t) + (k ? 0 : 14), { size: 22, color: col });
            });
            g.circle(O[0], O[1], u, { color: c.grid, width: 1 });
            const P0 = [O[0] + along[0] * u, O[1] - along[1] * u], PQ = [O[0] + Qp[0] * u, O[1] - Qp[1] * u];
            if (a1 > 0) g.line(O[0], O[1], P0[0], P0[1], { color: c.gold, width: 13, alpha: 0.35 * a1 });
            if (a2 > 0 && sig * u > 3) {
              g.arrow(P0[0], P0[1], PQ[0], PQ[1], { color: c.sky, width: 3.5, head: 14, alpha: a2 });
              if (sig * u > 24) rightMark(g, P0, [-p[0], -p[1]], [perp[0] / sig, perp[1] / sig], 13, { color: c.fg3, alpha: a2 });
            }
            vec2(g, O, u, Qp, { color: c.coral, width: 3.5, head: 16 });
            vec2(g, O, u, p, { color: c.gold, width: 4, head: 16 });
            // the ψ label sits beside the tip, off the gold band (which can run past the tip)
            g.tex('lp', '\\psi', O[0] + p[0] * (u + 6) - p[1] * 26, O[1] - p[1] * (u + 6) - p[0] * 26, { size: 28, color: c.gold });
            const nQ = Math.hypot(Qp[0], Qp[1]);
            g.tex('lq', '\\op{Q}\\psi', PQ[0] + Qp[0] / nQ * 34, PQ[1] - Qp[1] / nQ * 30, { size: 28, color: c.coral });
            const G = g.frame(790, 225, 390, 220, [0, 180], [0, 1.15]);
            g.grid(G, { yticks: [0, 0.5, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°', alpha: a2 });
            g.md('gt', 'spread $\\sigma_Q$ against the angle of $\\psi$', G.x - 30, G.y - 34, { size: 20, color: c.fg2, anchor: 'w', alpha: a2 });
            if (a2 > 0) g.fn(G, a => Math.abs(Math.sin(2 * (a - 30) * PI / 180)), { color: c.sky, width: 3, alpha: a2 });
            g.vline(G, 30, { color: c.purple, width: 2, alpha: a3 });
            g.vline(G, 120, { color: c.teal, width: 2, alpha: a3 });
            g.dot(G.X(al * 180 / PI), G.Y(sig), { r: 8, color: c.gold, alpha: a2 });
            g.text('along ψ:   ⟨Q⟩ = ' + q.toFixed(2), 790, 530, { font: 'mono', size: 22, color: c.gold, alpha: a1 });
            g.text('across ψ:  σ = ' + sig.toFixed(2), 790, 572, { font: 'mono', size: 22, color: c.sky, alpha: a2 });
          }
        },
        say: [
          'Here is that result as a picture, for a two by two observable. The gold arrow is the state psi, and the coral arrow is Q acting on psi.',
          'Split the coral arrow into a piece along psi and a piece across it. The piece along psi, shaded gold, has length equal to the bracket of psi with Q psi: the expectation value q.',
          'What is left, the blue piece, is Q psi minus q psi, the vector from the last step. So its length is sigma: the spread is how far Q psi leans away from psi.',
          'Now turn psi toward one of the faint lines, the eigenvectors of Q. The blue piece shrinks to nothing: Q psi points along psi, and the spread is zero.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Determinate states you already know', size: 'sm',
          lines: [
            { tex: '\\Ham\\,\\psi_n = E_n\\,\\psi_n \\;\\Rightarrow\\; \\sigma_H = 0', note: 'stationary states have definite energy (Lesson 2.2)', at: 1 },
            { tex: '\\op{p}\\,e^{ikx} = \\hbar k\\,e^{ikx}', note: 'a plane wave would have definite momentum, but it cannot be normalized (Lesson 3.7)', at: 2 },
            { tex: '\\op{p}\\,\\sin\\frac{\\pi x}{a} = -\\frac{i\\hbar\\pi}{a}\\cos\\frac{\\pi x}{a}', note: 'not a multiple of the sine: the ground state has a momentum spread', at: 3 }
          ]
        },
        say: [
          'You have met determinate states before.',
          'A stationary state is an eigenstate of the Hamiltonian, so its energy has zero spread, as Lesson two point two found by direct calculation.',
          'A plane wave is an eigenfunction of momentum, so it would have a definite momentum. But it cannot be normalized, a problem Lesson three point seven resolves.',
          'And the ground state of the well is not an eigenstate of momentum: the derivative of a sine is a cosine, not a multiple of the sine. Its momentum has a spread.'
        ],
        ask: { q: 'A particle is in the ground state $\\psi_1$ of the infinite well. For which observables is this state determinate?', choices: ['Energy only', 'Energy and momentum', 'Energy and position', 'None of them'], answer: 0, explain: '$\\Ham\\psi_1 = E_1\\psi_1$, so the energy has zero spread. But $\\op{p}\\psi_1$ is a cosine, not a multiple of $\\psi_1$, and $\\op{x}\\psi_1 = x\\,\\psi_1(x)$ is not a constant times $\\psi_1$ either, so momentum and position both have a spread.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Measured values are real, so every expectation value is real, and that forces $\\op{Q}^\\dagger = \\op{Q}$.',
            'Hermitian means $\\braket{\\phi}{\\op{Q}\\psi} = \\braket{\\op{Q}\\phi}{\\psi}$; as a matrix, $Q_{mn} = Q_{nm}^*$.',
            'Position, momentum, and energy are Hermitian; $\\dd/\\dd x$ and $\\op{x}\\op{p}$ are not.',
            'Zero spread, $\\sigma_Q = 0$, happens exactly for eigenstates: $\\op{Q}\\psi = q\\,\\psi$.'
          ]
        },
        say: [
          'To recap.',
          'Measured values are real, so every expectation value must be real, and that forces an observable to equal its own Hermitian conjugate.',
          'A Hermitian operator can act on either side of a bracket. As a matrix, its diagonal is real and its mirror entries are conjugates.',
          'Position, momentum, and energy all pass the test. A plain derivative fails, and so does the product x p.',
          'And a state has zero spread in an observable exactly when it is an eigenstate. Next lesson: what Hermitian operators guarantee about their eigenvalues and eigenstates.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q3aSpread', title: 'Which states have no spread?',
        config: { alpha: 80 },
        intro: 'A real two-by-two observable $Q$ acts on the state $\\ket{\\psi} = \\cos\\alpha\\ket{1} + \\sin\\alpha\\ket{2}$. The coral arrow $Q\\ket{\\psi}$ splits into a piece along $\\ket{\\psi}$, the gold band, whose length is $\\expval{Q}$, and a blue piece across $\\ket{\\psi}$, whose length is $\\sigma_Q$. The faint lines are the eigenvectors of $Q$. On the right, $\\sigma_Q$ is plotted against the state angle.',
        tasks: [
          'With the starting matrix, turn $\\alpha$ slowly from $0^\\circ$ to $180^\\circ$. At which angles does the blue arrow vanish? Compare them with the faint lines, then press **ψ → eigenvector 1** to check.',
          'At an angle where $\\sigma_Q = 0$, compare $\\expval{Q}$ with $\\lambda_1$ or $\\lambda_2$. Why must they agree?',
          'Predict the angle where $\\sigma_Q$ is largest: it lies halfway between the two eigenvectors. Check it, and compare $\\expval{Q}$ there with $\\tfrac12(\\lambda_1 + \\lambda_2)$ and $\\sigma_Q$ with $\\tfrac12(\\lambda_1 - \\lambda_2)$.',
          'Choose **A multiple of the identity**. Predict $\\sigma_Q$ before you look, then turn $\\alpha$. Why is every state determinate for this observable?',
          'Choose **Diagonal**. Where are the eigenvectors now, and which basis states are determinate?'
        ]
      },
      {
        sim: 'q3aMatrix', title: 'Hermitian or not?',
        config: { op: 'xp', state: 'one' },
        intro: 'The matrix sim from Lesson 3.3: the first four well states form the basis, with $\\hbar = m = a = 1$. The line under the grid says whether the block equals its conjugate transpose.',
        tasks: [
          'Choose **Position**, **Momentum**, and **Energy** in turn and read the check under the grid. Which of them equal their conjugate transpose? How does momentum manage it with purely imaginary entries?',
          'Choose **The product x̂p̂** and read its diagonal. Predict $\\expval{\\hat x\\hat p}$ in the state $\\ket{1}$ from the first worked example, then check.',
          'With **The product x̂p̂**, turn on the conjugate transpose. The grid now shows the matrix of $\\hat p\\hat x$. By how much do the two diagonals differ, and which commutator explains it?'
        ]
      }
    ],
    examples: [
      {
        title: 'Is $\\op{x}\\op{p}$ an observable?',
        prompt: 'Position $\\op{x}$ and momentum $\\op{p}$ are both Hermitian. Is their product $\\op{x}\\op{p}$? Find its Hermitian conjugate, compute $\\expval{\\op{x}\\op{p}}$ in a real, normalized state, and find a Hermitian combination.',
        steps: [
          '**Conjugate of a product.** By the rule from Lesson 3.3, $(\\op{x}\\op{p})^\\dagger = \\op{p}^\\dagger\\op{x}^\\dagger = \\op{p}\\op{x}$: the order reverses.',
          '**Compare the two orders.** On any function, the product rule gives $\\op{p}\\op{x}f = -i\\hbar\\,(xf)\' = -i\\hbar f - i\\hbar\\,x f\' = \\op{x}\\op{p}f - i\\hbar f$. So $\\op{p}\\op{x} = \\op{x}\\op{p} - i\\hbar \\ne \\op{x}\\op{p}$, and $\\op{x}\\op{p}$ is not Hermitian.',
          '**An average in a real state.** For a real, normalized $\\psi$ that vanishes far away, $\\expval{\\op{x}\\op{p}} = -i\\hbar\\displaystyle\\int x\\,\\psi\\,\\psi\'\\,\\dd x$. Since $\\psi\\psi\' = \\tfrac12(\\psi^2)\'$, this is $-\\dfrac{i\\hbar}{2}\\displaystyle\\int x\\,(\\psi^2)\'\\,\\dd x$.',
          '**Integrate by parts.** $\\displaystyle\\int x\\,(\\psi^2)\'\\,\\dd x = \\big[x\\,\\psi^2\\big]_{-\\infty}^{\\infty} - \\int \\psi^2\\,\\dd x = 0 - 1 = -1$, so $\\expval{\\op{x}\\op{p}} = +\\dfrac{i\\hbar}{2}$.',
          '**Interpret.** A purely imaginary average cannot be the mean of any list of measured numbers. So $\\op{x}\\op{p}$ is not an observable, exactly as its failure to be Hermitian predicts.',
          '**Repair it.** $S = \\tfrac12(\\op{x}\\op{p} + \\op{p}\\op{x})$ has $S^\\dagger = \\tfrac12(\\op{p}\\op{x} + \\op{x}\\op{p}) = S$: Hermitian. In the same state $\\expval{\\op{p}\\op{x}} = \\expval{\\op{x}\\op{p}} - i\\hbar = -\\dfrac{i\\hbar}{2}$, so $\\expval{S} = \\tfrac12\\Big(\\dfrac{i\\hbar}{2} - \\dfrac{i\\hbar}{2}\\Big) = 0$, a real number.'
        ],
        takeaway: 'A product of two Hermitian operators is Hermitian only if they commute. Symmetrizing, $\\tfrac12(\\op{A}\\op{B} + \\op{B}\\op{A})$, always gives a Hermitian operator.'
      },
      {
        title: 'Symmetric is not the same as Hermitian',
        prompt: 'Compare $Q = \\begin{pmatrix} 3 & 2 - i \\\\ 2 + i & -1 \\end{pmatrix}$ and $B = \\begin{pmatrix} 3 & 2 - i \\\\ 2 - i & -1 \\end{pmatrix}$ using the four test states of the lecture: $\\ket{1}$, $\\ket{2}$, $\\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$, and $\\tfrac{1}{\\sqrt2}\\big(\\ket{1} + i\\ket{2}\\big)$. Which matrix could represent an observable?',
        steps: [
          '**Basis states.** In $\\ket{1}$ and $\\ket{2}$ the averages are the diagonal entries, $3$ and $-1$, for both matrices. Both pass.',
          '**The state $\\tfrac{1}{\\sqrt2}(\\ket{1} + \\ket{2})$.** The average is half the sum of all four entries. For $Q$: $\\tfrac12\\big(3 + (2 - i) + (2 + i) - 1\\big) = 3$, real. For $B$: $\\tfrac12\\big(3 + (2 - i) + (2 - i) - 1\\big) = 3 - i$, not real.',
          '**So $B$ fails.** One state with a non-real average is enough: $B$ cannot represent a measurable quantity, even though it is symmetric.',
          '**The state $\\tfrac{1}{\\sqrt2}(\\ket{1} + i\\ket{2})$, for $Q$.** The bra carries $-i$, so $\\expval{Q} = \\tfrac12\\big(Q_{11} + i\\,Q_{12} - i\\,Q_{21} + Q_{22}\\big) = \\tfrac12\\big(3 + (2i + 1) + (-2i + 1) - 1\\big) = 2$, real again.',
          '**Check the entries.** $Q_{21} = 2 + i = (2 - i)^* = Q_{12}^*$, and the diagonal is real, so $Q^\\dagger = Q$. For $B$, $B_{21} = 2 - i \\ne B_{12}^*$.',
          '**Interpretation.** For real matrices, Hermitian means symmetric. With complex entries, mirror entries must be conjugates, not equals. Only $Q$ can be an observable.'
        ],
        takeaway: 'Testing a few well-chosen states quickly catches a matrix that cannot be an observable. For a two-by-two matrix, the four states of the lecture test every entry.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Hermitian matrices', prompt: 'Which matrix is Hermitian?', choices: ['$\\begin{pmatrix} 2 & 3i \\\\ 3i & 1 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 3i \\\\ -3i & 1 \\end{pmatrix}$', '$\\begin{pmatrix} 2i & 0 \\\\ 0 & 1 \\end{pmatrix}$', '$\\begin{pmatrix} 0 & 2 \\\\ -2 & 0 \\end{pmatrix}$'], answer: 1, why: ['Symmetric, but $Q_{21}$ must be $Q_{12}^* = -3i$.', 'The diagonal is real and $Q_{21} = -3i = (3i)^*$.', 'A Hermitian matrix needs a real diagonal, since $Q_{11} = Q_{11}^*$.', 'Here $Q^\\dagger = -Q$: this matrix is anti-Hermitian.'], hints: ['Transpose, conjugate every entry, and compare with the original.'], solution: 'Transposing and conjugating $\\begin{pmatrix} 2 & 3i \\\\ -3i & 1 \\end{pmatrix}$ gives $\\begin{pmatrix} 2 & (-3i)^* \\\\ (3i)^* & 1 \\end{pmatrix} = \\begin{pmatrix} 2 & 3i \\\\ -3i & 1 \\end{pmatrix}$, the same matrix. The first fails because its mirror entries are equal rather than conjugate, the third because of its imaginary diagonal, and the fourth changes sign.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Making it Hermitian', prompt: 'For which real number $c$ is $\\begin{pmatrix} 1 & c + 2i \\\\ 3 - 2i & 4 \\end{pmatrix}$ Hermitian?', answer: 3, hints: ['Hermitian needs $Q_{21} = Q_{12}^*$.'], solution: 'We need $3 - 2i = (c + 2i)^* = c - 2i$, so $c = 3$. The diagonal entries $1$ and $4$ are already real, so nothing else is needed.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A real average', prompt: 'The observable $Q = \\begin{pmatrix} 1 & 2i \\\\ -2i & 4 \\end{pmatrix}$ is measured in the state $0.6\\ket{1} + 0.8\\ket{2}$. Find $\\expval{Q}$.', answer: 2.92, hints: ['$\\expval{Q} = \\sum_{m,n} c_m^*\\,Q_{mn}\\,c_n$, four terms.'], solution: '$\\expval{Q} = (0.6)^2(1) + (0.6)(2i)(0.8) + (0.8)(-2i)(0.6) + (0.8)^2(4) = 0.36 + 0.96i - 0.96i + 2.56 = 2.92$. The imaginary parts of the two cross terms cancel, as they must for a Hermitian matrix.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Determinate states', prompt: 'Every measurement of an observable $Q$, on many copies of the state $\\ket{\\psi}$, gives the value $5$. Which statement must be true?', choices: ['$\\op{Q}\\ket{\\psi} = 5\\ket{\\psi}$', '$\\expval{Q} = 5$, but $\\sigma_Q$ could still be positive', '$\\ket{\\psi}$ is an eigenstate of every observable', '$5$ must be the largest eigenvalue of $\\op{Q}$'], answer: 0, why: ['Zero spread forces $(\\op{Q} - 5)\\ket{\\psi} = 0$: an eigenstate with eigenvalue $5$.', 'If every result is $5$, every deviation from the mean is zero, so $\\sigma_Q = 0$.', 'It is an eigenstate of $\\op{Q}$; other observables need not share it.', 'Any eigenvalue can be the definite value of a determinate state.'], hints: ['If every result is the same, what is the spread? Then use the result of the lecture.'], solution: 'Every result equals $5$, so $\\expval{Q} = 5$ and $\\sigma_Q = 0$. The lecture showed $\\sigma_Q^2 = \\norm{(\\op{Q} - 5)\\psi}^2$, so $(\\op{Q} - 5)\\ket{\\psi} = 0$, that is, $\\op{Q}\\ket{\\psi} = 5\\ket{\\psi}$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Spread as a length', prompt: 'For $Q = \\begin{pmatrix} 1 & 2 + 2i \\\\ 2 - 2i & 4 \\end{pmatrix}$ in the state $\\ket{1}$, find $\\sigma_Q$ from $\\sigma_Q = \\norm{(\\op{Q} - \\expval{Q})\\ket{1}}$.', answer: 2.82843, hints: ['In the state $\\ket{1}$, $\\expval{Q} = Q_{11}$.', '$(\\op{Q} - \\expval{Q})\\ket{1}$ is column 1 of the matrix $Q - \\expval{Q}$.'], solution: '$\\expval{Q} = Q_{11} = 1$. Column 1 of $Q - 1$ is $(0,\\ 2 - 2i)$, whose length is $\\abs{2 - 2i} = \\sqrt{8} = 2\\sqrt2 \\approx 2.828$. Check with $\\expval{Q^2}$: $(Q^2)_{11} = 1\\cdot 1 + (2 + 2i)(2 - 2i) = 1 + 8 = 9$, so $\\sigma_Q = \\sqrt{9 - 1^2} = \\sqrt8$. In a basis state, the spread is the length of the off-diagonal part of that column.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'Checking momentum', prompt: 'Take $f(x) = e^{-x^2/2}$ and $g(x) = x\\,e^{-x^2/2}$ on the whole line. Compute $\\braket{f}{\\op{p}g}$ in units of $\\hbar$, and check that $\\braket{\\op{p}f}{g}$ gives the same number. Write the answer as $a + bi$, to three decimal places.', answer: '-0.8862i', tol: 0.002, hints: ['$\\op{p}g = -i\\hbar\\,(1 - x^2)\\,e^{-x^2/2}$.', 'Use $\\int e^{-x^2}\\dd x = \\sqrt\\pi$ and $\\int x^2e^{-x^2}\\dd x = \\sqrt\\pi/2$.'], solution: '$\\braket{f}{\\op{p}g} = -i\\hbar\\int (1 - x^2)\\,e^{-x^2}\\dd x = -i\\hbar\\big(\\sqrt\\pi - \\tfrac{\\sqrt\\pi}{2}\\big) = -\\tfrac{\\sqrt\\pi}{2}\\,i\\hbar \\approx -0.886i\\,\\hbar$. On the other side, $\\op{p}f = i\\hbar\\,x\\,e^{-x^2/2}$, so $(\\op{p}f)^* = -i\\hbar\\,x\\,e^{-x^2/2}$ and $\\braket{\\op{p}f}{g} = -i\\hbar\\int x^2e^{-x^2}\\dd x = -\\tfrac{\\sqrt\\pi}{2}\\,i\\hbar$. The two agree, as Hermiticity requires.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Which are Hermitian?', prompt: 'Acting on normalizable functions on the whole line, which of these operators are Hermitian? Select all that apply.', choices: ['$\\op{x}^2$', '$i\\,\\op{x}$', '$\\dfrac{\\dd}{\\dd x}$', '$\\dfrac{\\dd^2}{\\dd x^2}$', '$\\op{x} + \\op{p}$', '$\\op{p}^3$'], answer: [0, 3, 4, 5], hints: ['A real multiple of a Hermitian operator is Hermitian; an imaginary multiple is not.', 'Each $\\dd/\\dd x$ crosses a bracket with one minus sign. Count the signs.'], solution: '(a) $\\op{x}^2$ multiplies by the real function $x^2$: Hermitian. (b) $(i\\op{x})^\\dagger = -i\\,\\op{x}$: anti-Hermitian. (c) $(\\dd/\\dd x)^\\dagger = -\\dd/\\dd x$: anti-Hermitian. (d) Two minus signs cancel: Hermitian, and it equals $-\\op{p}^2/\\hbar^2$. (e) A sum of Hermitian operators: Hermitian. (f) $(\\op{p}^3)^\\dagger = (\\op{p}^\\dagger)^3 = \\op{p}^3$: reversing the order of three identical factors changes nothing, so it is Hermitian.' },
      { id: 'p8', level: 3, type: 'open', tag: 'A Hermitian combination', prompt: 'Let $\\op{K} = x\\,\\dfrac{\\dd}{\\dd x}$ act on normalizable functions on the whole line that fall off quickly far away. (a) Integrate by parts to show that $\\braket{\\phi}{\\op{K}\\psi} = -\\braket{\\op{K}\\phi}{\\psi} - \\braket{\\phi}{\\psi}$, so that $\\op{K}^\\dagger = -\\op{K} - 1$. (b) Deduce that $\\op{S} = -i\\hbar\\big(\\op{K} + \\tfrac12\\big)$ is Hermitian, and show that $\\op{S} = \\tfrac12(\\op{x}\\op{p} + \\op{p}\\op{x})$. (c) For $\\psi(x) = \\phi(x)\\,e^{ikx}$ with $\\phi$ real and normalized, show that $\\expval{S} = \\hbar k\\,\\expval{x}$.', hints: ['(a) In $\\int \\phi^*\\,x\\,\\psi\'\\,\\dd x$, move the derivative onto $x\\,\\phi^*$, and use the product rule $(x\\phi^*)\' = \\phi^* + x\\,(\\phi^*)\'$.', '(b) Use $(c\\,\\op{Q})^\\dagger = c^*\\op{Q}^\\dagger$ from Lesson 3.3, and $\\op{p}\\op{x}f = -i\\hbar\\,(xf)\'$. (c) $\\int x\\,\\phi\\,\\phi\'\\,\\dd x = \\tfrac12\\int x\\,(\\phi^2)\'\\,\\dd x = -\\tfrac12$, as in the first worked example.'], solution: '(a) $\\braket{\\phi}{\\op{K}\\psi} = \\int \\phi^*\\,x\\,\\psi\'\\,\\dd x = \\big[x\\,\\phi^*\\psi\\big]_{-\\infty}^{\\infty} - \\int (x\\phi^*)\'\\,\\psi\\,\\dd x$, and the boundary term vanishes because the functions fall off quickly. The product rule gives $(x\\phi^*)\' = \\phi^* + (x\\phi\')^*$, since $x$ is real, so $\\braket{\\phi}{\\op{K}\\psi} = -\\braket{\\phi}{\\psi} - \\braket{\\op{K}\\phi}{\\psi}$. By the definition of the dagger, $\\braket{\\phi}{\\op{K}^\\dagger\\psi} = \\braket{\\op{K}\\phi}{\\psi} = \\braket{\\phi}{(-\\op{K} - 1)\\psi}$ for all $\\phi$ and $\\psi$, so $\\op{K}^\\dagger = -\\op{K} - 1$. (b) $\\op{S}^\\dagger = (-i\\hbar)^*\\big(\\op{K}^\\dagger + \\tfrac12\\big) = i\\hbar\\big(-\\op{K} - 1 + \\tfrac12\\big) = -i\\hbar\\big(\\op{K} + \\tfrac12\\big) = \\op{S}$: Hermitian. On any $f$, $\\op{x}\\op{p}f = -i\\hbar\\,x f\' = -i\\hbar\\,\\op{K}f$ and $\\op{p}\\op{x}f = -i\\hbar\\,(xf)\' = -i\\hbar\\,(1 + \\op{K})f$, and half their sum is $-i\\hbar\\big(\\op{K} + \\tfrac12\\big)f = \\op{S}f$. (c) $\\psi\' = (\\phi\' + ik\\phi)\\,e^{ikx}$, so $\\op{S}\\psi = -i\\hbar\\big(x\\phi\' + ikx\\phi + \\tfrac12\\phi\\big)e^{ikx}$. Multiplying by $\\psi^* = \\phi\\,e^{-ikx}$ cancels the exponentials: $\\expval{S} = -i\\hbar\\int x\\,\\phi\\,\\phi\'\\,\\dd x + \\hbar k\\int x\\,\\phi^2\\,\\dd x - \\tfrac{i\\hbar}{2}\\int \\phi^2\\,\\dd x = -i\\hbar\\big(-\\tfrac12\\big) + \\hbar k\\,\\expval{x} - \\tfrac{i\\hbar}{2} = \\hbar k\\,\\expval{x}$. The imaginary parts cancel, as they must for a Hermitian operator, and $k = 0$ gives $\\expval{S} = 0$, as in the first worked example.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Momentum on a half-line', prompt: 'A particle lives on $x \\ge 0$, and suppose its wave functions were allowed to be nonzero at $x = 0$ (they still vanish far away). (a) Show that $\\braket{f}{\\op{p}g} - \\braket{\\op{p}f}{g} = i\\hbar\\,f^*(0)\\,g(0)$. (b) Deduce that $\\expval{p}$ need not be real, and find its imaginary part. (c) What condition at $x = 0$ restores the Hermitian property? Explain why boundary conditions are part of an operator’s definition.', hints: ['(a) Integrate by parts on $[0, \\infty)$. This time the boundary term at $0$ survives.', '(b) Put $f = g = \\psi$, and note that $\\braket{\\op{p}\\psi}{\\psi} = \\expval{p}^*$.'], solution: '(a) $\\braket{f}{\\op{p}g} = \\int_0^\\infty f^*(-i\\hbar\\,g\')\\,\\dd x = \\big[-i\\hbar\\,f^*g\\big]_0^\\infty + i\\hbar\\int_0^\\infty (f^*)\'\\,g\\,\\dd x = i\\hbar\\,f^*(0)\\,g(0) + \\braket{\\op{p}f}{g}$, because the term at infinity vanishes and the term at $0$ enters with a minus sign. (b) With $f = g = \\psi$: $\\expval{p} - \\expval{p}^* = i\\hbar\\abs{\\psi(0)}^2$, so $\\Im\\expval{p} = \\tfrac{\\hbar}{2}\\abs{\\psi(0)}^2$, nonzero whenever $\\psi(0) \\ne 0$. For a real $\\psi$ the whole average is imaginary: $\\expval{p} = -i\\hbar\\int_0^\\infty \\psi\\psi\'\\,\\dd x = -\\tfrac{i\\hbar}{2}\\big[\\psi^2\\big]_0^\\infty = \\tfrac{i\\hbar}{2}\\,\\psi(0)^2$. (c) Requiring $\\psi(0) = 0$ for every allowed state removes the boundary term and restores $\\braket{f}{\\op{p}g} = \\braket{\\op{p}f}{g}$. The same rule, $-i\\hbar\\,\\dd/\\dd x$, is Hermitian on one set of functions and not on another, so the boundary conditions belong to the definition of an operator. In the infinite well, the walls force every state to vanish at both ends, and that is what removes the boundary terms in the Hermiticity checks there. A fine point: even with $\\psi(0) = 0$, momentum on a half-line has no eigenstates at all, because $e^{ipx/\\hbar}$ never vanishes at $x = 0$. It is Hermitian but not self-adjoint (see Going further in the summary of this lesson), and it does not represent an observable.' }
    ],
    keyIdeas: [
      'Measured values are real, so every expectation value must be real. That forces every observable to satisfy $\\op{Q}^\\dagger = \\op{Q}$.',
      'A Hermitian operator can act on either side of a bracket, $\\braket{\\phi}{\\op{Q}\\psi} = \\braket{\\op{Q}\\phi}{\\psi}$. As a matrix it has a real diagonal and conjugate mirror entries, $Q_{mn} = Q_{nm}^*$.',
      'Position and potential energy are Hermitian because they multiply by real functions; momentum is Hermitian after one integration by parts, thanks to its factor $-i$; the Hamiltonian follows.',
      'A plain derivative is anti-Hermitian, and a product such as $\\op{x}\\op{p}$ of non-commuting Hermitian operators is not Hermitian.',
      'Since $\\sigma_Q^2 = \\norm{(\\op{Q} - \\expval{Q})\\psi}^2$, a state has zero spread exactly when it is an eigenstate, and the definite value is its eigenvalue.'
    ],
    equations: [
      { label: 'Hermitian operator', tex: '\\op{Q}^\\dagger = \\op{Q}: \\qquad \\braket{\\phi}{\\op{Q}\\psi} = \\braket{\\op{Q}\\phi}{\\psi}' },
      { label: 'Hermitian matrix', tex: 'Q_{mn} = Q_{nm}^*' },
      { label: 'Momentum is Hermitian', tex: '\\int \\phi^*\\Big(-i\\hbar\\,\\dv{\\psi}{x}\\Big)\\dd x = \\int \\Big(-i\\hbar\\,\\dv{\\phi}{x}\\Big)^{\\!*}\\psi\\,\\dd x' },
      { label: 'Spread as a length', tex: '\\sigma_Q^2 = \\norm{(\\op{Q} - \\expval{Q})\\,\\psi}^2' },
      { label: 'Determinate states', tex: '\\sigma_Q = 0 \\iff \\op{Q}\\psi = q\\,\\psi' }
    ],
    terms: [
      { term: 'Hermitian operator', def: 'An operator equal to its own conjugate, $\\op{Q}^\\dagger = \\op{Q}$. It can act on either side of a bracket, and every observable is one.' },
      { term: 'Anti-Hermitian operator', def: 'An operator with $\\op{A}^\\dagger = -\\op{A}$, such as $\\dd/\\dd x$. Its expectation values are purely imaginary.' },
      { term: 'Observable', def: 'A measurable quantity, represented by a Hermitian operator.' },
      { term: 'Determinate state', def: 'A state in which every measurement of $Q$ gives the same value, so $\\sigma_Q = 0$. It is an eigenstate of $\\op{Q}$.' },
      { term: 'Boundary term', def: 'The bracket $[\\,\\cdot\\,]$ left over from an integration by parts. It must vanish for an operator such as $\\op{p}$ to be Hermitian.' }
    ],
    further: [
      'In infinite dimensions mathematicians distinguish Hermitian (or symmetric) operators from self-adjoint ones, which also have matching domains: the operator and its conjugate act on exactly the same functions. Momentum on a half-line with $\\psi(0) = 0$ (Problem 9) is Hermitian but not self-adjoint. Every observable in this course is self-adjoint; Lesson 3.5 says a little more.'
    ]
  });

  // =====================================================================================
  // 3.5  Eigenstates and the spectral theorem
  // =====================================================================================
  QM.lesson({
    id: 'q3l5',
    title: 'Eigenstates and the spectral theorem',
    hook: 'A Hermitian operator has real eigenvalues and orthogonal eigenstates, and it can be rebuilt from them.',
    objectives: [
      'Prove, in Dirac notation, that a Hermitian operator has real eigenvalues and orthogonal eigenkets for different eigenvalues.',
      'Write the spectral decomposition $\\op{Q} = \\sum_n q_n\\ket{n}\\bra{n}$ of a small Hermitian matrix and check it.',
      'Compute functions of an operator, $f(\\op{Q}) = \\sum_n f(q_n)\\ket{n}\\bra{n}$, and recognize time evolution as one.',
      'Tell discrete, continuous, and mixed spectra apart.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.5', title: 'Eigenstates and the spectral theorem', sub: 'Real eigenvalues, perpendicular eigenstates, and an operator rebuilt from them' },
        say: [
          'The last lesson showed that observables are Hermitian, and that states with a definite value are eigenstates.',
          'This lesson finds out what being Hermitian guarantees about those eigenstates and their eigenvalues. The answer holds up much of quantum mechanics.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Eigenvalue problems you have already solved', 'The eigenvalues of a Hermitian operator are real', 'Eigenkets with different eigenvalues are orthogonal', 'The spectral theorem: $\\op{Q} = \\sum_n q_n\\ket{n}\\bra{n}$', 'Functions of an operator, and kinds of spectrum'] },
        say: [
          'Here is the plan.',
          'First, a look back at eigenvalue problems you have already solved.',
          'Then two short proofs. The eigenvalues of a Hermitian operator are real.',
          'And eigenkets with different eigenvalues are orthogonal.',
          'Together they give the spectral theorem, which rebuilds an operator from its eigenvalues and eigenkets.',
          'Finally, functions of an operator, and the different kinds of spectrum.'
        ],
        hold: 1
      },
      {
        section: 'Eigenvalue problems',
        show: {
          type: 'canvas', title: 'Directions that do not turn',
          draw(g, s) {
            const c = g.c;
            const O = [430, 410], R = 92;
            const l1 = 2.5, l2 = 0.8, th = deg(30);
            const e1 = [Math.cos(th), Math.sin(th)], e2 = [-Math.sin(th), Math.cos(th)];
            const A = [[l1 * e1[0] * e1[0] + l2 * e2[0] * e2[0], l1 * e1[0] * e1[1] + l2 * e2[0] * e2[1]], [l1 * e1[0] * e1[1] + l2 * e2[0] * e2[1], l1 * e1[1] * e1[1] + l2 * e2[1] * e2[1]]];
            const u = s.cue >= 1 ? g.U.easeInOut(since(s, 1) / 2.6) : 0;
            const M = v => [(1 - u) * v[0] + u * (A[0][0] * v[0] + A[0][1] * v[1]), (1 - u) * v[1] + u * (A[1][0] * v[0] + A[1][1] * v[1])];
            const a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.circle(O[0], O[1], R, { color: c.fg3, width: 1.2, alpha: 0.6 });
            const ring = [];
            for (let k = 0; k <= 120; k++) { const t = 2 * PI * k / 120, w = M([Math.cos(t), Math.sin(t)]); ring.push([O[0] + w[0] * R, O[1] - w[1] * R]); }
            g.poly(ring, { color: c.fg2, width: 1.5 });
            for (let k = 0; k < 24; k++) {
              const ang = deg(15 * k), v = [Math.cos(ang), Math.sin(ang)], w = M(v);
              const eig = k % 12 === 2 ? 1 : k % 12 === 8 ? 2 : 0, gen = k === 5;
              const col = eig === 1 ? c.purple : eig === 2 ? c.teal : c.sky;
              vec2(g, O, R, w, { color: gen ? c.gold : col, width: eig ? 3.5 : gen ? 3 : 1.6, head: eig || gen ? 13 : 8, alpha: eig || gen ? 1 : 0.55 });
              if (gen && u > 0) vec2(g, O, R, v, { color: c.gold, width: 2, head: 10, alpha: 0.35 });
            }
            if (a2 > 0) {
              seg2(g, O, R, [-2.8 * e1[0], -2.8 * e1[1]], [2.8 * e1[0], 2.8 * e1[1]], { color: c.purple, width: 1.2, alpha: 0.45 * a2 });
              seg2(g, O, R, [-1.6 * e2[0], -1.6 * e2[1]], [1.6 * e2[0], 1.6 * e2[1]], { color: c.teal, width: 1.2, alpha: 0.45 * a2 });
            }
            if (a3 > 0) rightMark(g, O, e1, e2, 18, { color: c.fg, alpha: a3 });
            g.tex('A', 'A = \\begin{pmatrix} 2.08 & 0.74 \\\\ 0.74 & 1.23 \\end{pmatrix}', 1000, 245, { size: 32 });
            g.md('turn', 'Most arrows turn, like the gold one.', 1000, 340, { size: 23, color: c.fg2, alpha: g.alpha(s, 1) });
            g.md('l1', '$\\lambda = 2.5$ along the purple line', 1000, 430, { size: 24, color: c.purple, alpha: a2 });
            g.md('l2', '$\\lambda = 0.8$ along the teal line', 1000, 478, { size: 24, color: c.teal, alpha: a2 });
            g.md('perp', 'and the two lines are perpendicular', 1000, 560, { size: 24, color: c.fg, alpha: a3 });
          }
        },
        say: [
          'Recall from Part One what an eigenvector is. Here a two by two matrix acts on a whole ring of arrows at once.',
          'As the matrix switches on, the ring stretches into an ellipse, and almost every arrow turns.',
          'Two directions do not turn. Along them the matrix only stretches, by two and a half and by zero point eight. These are the eigenvectors, and the stretch factors are the eigenvalues.',
          'Notice that the two special directions are perpendicular. This matrix is symmetric, and this lesson explains why that matters.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Eigenvalue problems you have already solved', size: 'sm',
          lines: [
            { tex: '\\op{Q}\\ket{q} = q\\,\\ket{q}', note: 'an eigenket $\\ket{q}$, with eigenvalue $q$', at: 0 },
            { tex: '\\Ham\\,\\psi_n = E_n\\,\\psi_n', note: 'the time-independent Schrödinger equation (Unit 2)', at: 1 },
            { tex: '\\op{p}\\,e^{ikx} = \\hbar k\\,e^{ikx}', note: 'momentum (Lesson 1.9)', at: 2 },
            { tex: '\\text{well: } E_n = n^2E_1, \\qquad \\text{oscillator: } E_n = \\big(n + \\tfrac12\\big)\\hbar\\omega', note: 'real energies, every time', at: 3 }
          ]
        },
        say: [
          'In Dirac notation, an eigenket of Q is a ket that Q only multiplies by a number, its eigenvalue.',
          'You have solved many of these. The time-independent Schrödinger equation is the eigenvalue problem of the Hamiltonian.',
          'Plane waves are eigenfunctions of momentum, as Lesson one point nine showed.',
          'And every energy you found, in the well or in the oscillator, was a real number. That was not luck.'
        ]
      },
      {
        section: 'Two theorems',
        show: {
          type: 'eq', title: 'Theorem 1: the eigenvalues are real', size: 'sm',
          lines: [
            { tex: '\\op{Q}\\ket{q} = q\\ket{q}, \\qquad \\op{Q}^\\dagger = \\op{Q}', note: 'an eigenket of a Hermitian operator', at: 0 },
            { tex: '\\braket{q}{\\op{Q}q} = q\\,\\braket{q}{q}', note: 'let $\\op{Q}$ act to the right', at: 1 },
            { tex: '\\braket{q}{\\op{Q}q} = \\braket{\\op{Q}q}{q} = q^*\\,\\braket{q}{q}', note: 'move $\\op{Q}$ to the left; $q$ leaves the first slot conjugated', at: 2 },
            { tex: '(q - q^*)\\,\\braket{q}{q} = 0 \\;\\Rightarrow\\; q = q^*', note: 'since $\\braket{q}{q} > 0$: the eigenvalue is real', at: 3, box: true }
          ]
        },
        say: [
          'Here is the first theorem, proved in Dirac notation, as you proved it for matrices in Part One. Take an eigenket of a Hermitian operator Q.',
          'Compute the bracket of q with Q q in two ways. First let Q act to the right: it gives q times the squared length of the ket.',
          'Second, move Q to the left, which a Hermitian operator may do. Now Q q sits in the first slot, so the number q comes out conjugated.',
          'Subtract the two results. The squared length of a nonzero ket is positive, so q equals its own conjugate. Every eigenvalue is real.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Theorem 2: different eigenvalues, orthogonal eigenkets', size: 'sm',
          lines: [
            { tex: '\\op{Q}\\ket{q_1} = q_1\\ket{q_1}, \\qquad \\op{Q}\\ket{q_2} = q_2\\ket{q_2}, \\qquad q_1 \\ne q_2', note: 'two eigenkets', at: 0 },
            { tex: '\\braket{q_1}{\\op{Q}q_2} = q_2\\,\\braket{q_1}{q_2}', note: 'act to the right', at: 1 },
            { tex: '\\braket{q_1}{\\op{Q}q_2} = \\braket{\\op{Q}q_1}{q_2} = q_1^*\\,\\braket{q_1}{q_2} = q_1\\,\\braket{q_1}{q_2}', note: 'act to the left; $q_1$ is real by theorem 1', at: 2 },
            { tex: '(q_2 - q_1)\\,\\braket{q_1}{q_2} = 0 \\;\\Rightarrow\\; \\braket{q_1}{q_2} = 0', note: 'the eigenvalues differ, so the bracket vanishes', at: 3, box: true }
          ]
        },
        say: [
          'The second theorem uses the same move. Take two eigenkets with different eigenvalues, q one and q two.',
          'Let Q act to the right in the bracket of q one with Q q two. It gives q two times the bracket.',
          'Now let Q act to the left. It gives q one star times the bracket, and q one star is just q one, by the first theorem.',
          'Subtract. Since q two minus q one is not zero, the bracket itself must be zero: the eigenkets are orthogonal.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Both theorems, already at work', size: 'sm',
          lines: [
            { tex: '\\int_0^a \\psi_m^*\\,\\psi_n\\,\\dd x = 0 \\quad (m \\ne n)', note: 'the well states are orthogonal because their energies differ', at: 1 },
            { tex: 'E_n = E_n^*', note: 'every Hamiltonian is Hermitian, so every energy is real', at: 2 },
            { tex: '\\text{a shared eigenvalue } q \\text{: theorem 2 says nothing}', note: 'two independent eigenkets $\\ket{u}$ and $\\ket{v}$ with the same $q$ need not be orthogonal', at: 3 },
            { tex: '\\ket{v} - \\frac{\\braket{u}{v}}{\\braket{u}{u}}\\,\\ket{u} \\;\\perp\\; \\ket{u}', note: 'still an eigenket with eigenvalue $q$: subtract the shadow, as in Lesson 3.1', at: 4 }
          ]
        },
        say: [
          'You have seen both theorems at work.',
          'In Lesson two point five you checked by integration that the well states are orthogonal. Now you know why: they are eigenstates of a Hermitian operator, with different energies.',
          'And every energy you ever found was real, because every Hamiltonian is Hermitian.',
          'One caution. When two independent eigenkets share an eigenvalue, the second theorem says nothing about them, and they need not be orthogonal.',
          'But any combination of them is again an eigenket with that eigenvalue. So subtract from one its shadow on the other, as in Lesson three point one, and the two become orthogonal.'
        ],
        ask: { q: 'Someone finds two eigenkets of a Hermitian operator, with eigenvalues $2$ and $5$, and reports that their bracket is $0.3$. What do you conclude?', choices: ['Nothing is wrong: the two eigenkets are simply close to orthogonal', 'There is a mistake: different eigenvalues force the bracket to be zero', 'The eigenvalues must really be complex', 'The operator must have a shared eigenvalue'], answer: 1, explain: 'Theorem 2 leaves no room: $(5 - 2)\\braket{q_1}{q_2} = 0$, so the bracket must be exactly zero. A bracket of $0.3$ means one of the kets, or the operator, was computed wrongly.' }
      },
      {
        section: 'The spectral theorem',
        show: {
          type: 'eq', title: 'Rebuilding an operator from its eigenkets', size: 'sm',
          lines: [
            { tex: '\\op{Q}\\ket{n} = q_n\\ket{n}, \\qquad \\braket{m}{n} = \\delta_{mn}, \\qquad \\sum_n \\ket{n}\\bra{n} = 1', note: 'an orthonormal basis of eigenkets', at: 0 },
            { tex: '\\op{Q} = \\op{Q}\\cdot 1 = \\op{Q}\\sum_n \\ket{n}\\bra{n} = \\sum_n \\big(\\op{Q}\\ket{n}\\big)\\bra{n}', note: 'insert completeness', at: 1 },
            { tex: '\\op{Q} = \\sum_n q_n\\,\\ket{n}\\bra{n}', note: 'the spectral decomposition', at: 2, box: true }
          ]
        },
        say: [
          'The central result comes next. Suppose the eigenkets of Q form an orthonormal basis, so they are complete.',
          'Multiply Q by one, written as the completeness sum. Q then acts on each basis ket separately.',
          'Each basis ket is an eigenket, so Q acting on ket n is q n times ket n. The operator is a sum of eigenvalues times projectors.',
          'This is the spectral theorem: every Hermitian matrix has an orthonormal basis of eigenvectors, so every one can be written this way. Part One proved it when the eigenvalues all differ, and took the general case on trust.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'sim', title: 'The spectral theorem at work', sim: 'hermitian',
          config: { alpha: 0.2 },
          cues: { 1: { showH: true }, 2: { tween: { alpha: 2.45 }, at: 2, dur: 7 }, 3: { tween: { alpha: 0.4636 }, at: 3, dur: 2.4 } }
        },
        say: [
          'Here is the theorem at work on a real two by two Hermitian matrix, with eigenvalues two and minus one. Its eigenvectors are the purple and teal axes, and the gold arrow is a state.',
          'The coral arrow is H acting on psi, built as the theorem says: project psi onto each eigenvector, stretch each projection by its eigenvalue, and add.',
          'As psi turns, the squared components on the right trade off, and the gold wedge, the expectation value, slides between the eigenvalues like a balance point.',
          'Line psi up with an eigenvector, and one component takes everything. H psi then points along psi itself.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Checking it on a matrix with complex entries', size: 'sm',
          lines: [
            { tex: 'Q = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix}, \\qquad q^2 - 6q + 8 = 0 \\;\\Rightarrow\\; q = 4,\\ 2', note: 'trace $6$, determinant $9 - (-i)(i) = 8$ (Lesson M3.5)', at: 1 },
            { tex: '\\ket{4} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}, \\qquad \\ket{2} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}', note: 'their bracket is $\\tfrac12\\big(1 + (-i)(-i)\\big) = 0$', at: 2 },
            { tex: '\\ket{4}\\bra{4} = \\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix}, \\qquad \\ket{2}\\bra{2} = \\tfrac12\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix}', note: 'column times conjugated row', at: 3 },
            { tex: '4\\cdot\\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix} + 2\\cdot\\tfrac12\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix} = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix}', note: 'the decomposition gives back $Q$', at: 4, box: true }
          ]
        },
        say: [
          'Check it on a matrix with complex entries.',
          'Its trace is six and its determinant is eight, so the eigenvalues are four and two. Both are real, as promised.',
          'The eigenvectors are one over root two times one, i, and one over root two times one, minus i. Their bracket is zero: orthogonal, as promised.',
          'Each projector is a column times its conjugated row.',
          'Four times the first projector plus two times the second gives back the original matrix.'
        ]
      },
      {
        section: 'Functions of an operator',
        show: {
          type: 'eq', title: 'Functions of an operator', size: 'sm',
          lines: [
            { tex: '\\op{Q}^2 = \\sum_m\\sum_n q_m\\,q_n\\,\\ket{m}\\braket{m}{n}\\bra{n} = \\sum_n q_n^2\\,\\ket{n}\\bra{n}', note: 'the bracket in the middle is $\\delta_{mn}$', at: 1 },
            { tex: '\\op{Q}^k = \\sum_n q_n^k\\,\\ket{n}\\bra{n}', note: 'the same for every power', at: 2 },
            { tex: 'f(\\op{Q}) = \\sum_n f(q_n)\\,\\ket{n}\\bra{n}', note: 'any function given by a power series; for others, such as $\\sqrt{q}$ or $1/q$, this is the definition', at: 3, box: true }
          ]
        },
        say: [
          'The decomposition makes functions of an operator easy.',
          'Square Q by multiplying two copies of the sum. The bracket of m and n in the middle kills every term with m different from n, leaving q n squared times each projector.',
          'Repeating the step gives every power: Q to the k is the sum of q n to the k, times the projectors.',
          'So any function built from powers, like the exponential, acts on each eigenvalue separately: f of Q is the sum of f of q n, times the projectors. For other functions, such as a square root, this is the definition.'
        ],
        ask: { q: 'An observable $\\op{Q}$ has eigenvalues $1$ and $4$. What are the eigenvalues of $\\sqrt{\\op{Q}}$, and what are its eigenkets?', choices: ['$1$ and $2$, with the same eigenkets as $\\op{Q}$', '$1$ and $16$, with the same eigenkets', '$1$ and $2$, with new eigenkets', 'There is no way to take the square root of an operator'], answer: 0, explain: '$\\sqrt{\\op{Q}} = \\sqrt{1}\\,\\ket{1}\\bra{1} + \\sqrt{4}\\,\\ket{4}\\bra{4}$: each eigenvalue is replaced by its square root, $1$ and $2$, and the projectors, so the eigenkets, stay the same. Squaring it gives back $\\op{Q}$.' }
      },
      {
        show: {
          type: 'eq', title: 'The most important function: time evolution', size: 'sm',
          lines: [
            { tex: 'e^{-i\\Ham t/\\hbar} = \\sum_n e^{-iE_nt/\\hbar}\\,\\ket{n}\\bra{n}', note: 'the exponential of the Hamiltonian', at: 1 },
            { tex: 'e^{-i\\Ham t/\\hbar}\\ket{\\Psi(0)} = \\sum_n e^{-iE_nt/\\hbar}\\,\\ket{n}\\braket{n}{\\Psi(0)} = \\sum_n c_n\\,e^{-iE_nt/\\hbar}\\,\\ket{n}', note: 'act on the starting state', at: 2 },
            { tex: '\\ket{\\Psi(t)} = e^{-i\\Ham t/\\hbar}\\ket{\\Psi(0)}', note: 'the solution $\\Psi(x, t) = \\sum_n c_n e^{-iE_nt/\\hbar}\\psi_n(x)$ of Lesson 2.3, as one operator', at: 3, box: true }
          ]
        },
        say: [
          'Here is the most important function of all.',
          'The exponential of minus i H t over h-bar puts the phase factor e to the minus i E n t over h-bar on each projector.',
          'Let it act on a starting state. Each component c n picks up its own phase, turning at its own rate.',
          'That is exactly the general solution from Lesson two point three. Time evolution is a function of the Hamiltonian.'
        ],
        hold: 1
      },
      {
        section: 'Kinds of spectrum',
        show: {
          type: 'canvas', title: 'Discrete, continuous, or both',
          draw(g, s) {
            const c = g.c;
            const rows = [
              { y: 250, z: 180, name: '**Infinite well**: discrete', cap: 'separate eigenvalues, normalizable eigenstates, sums over $n$', at: 0 },
              { y: 400, z: 180, name: '**Free particle**: continuous', cap: 'every $E \\ge 0$; plane waves cannot be normalized, so sums become integrals', at: 1 },
              { y: 550, z: 470, name: '**Finite well**: both', cap: 'bound states below zero, a continuum of scattering states above', at: 2 }
            ];
            const x1 = 820, sc = 17;
            rows.forEach((r, i) => {
              const a = g.alpha(s, r.at);
              if (a <= 0) return;
              g.md('rn' + i, r.name, 110, r.y - 52, { size: 24, anchor: 'w', alpha: a });
              g.line(110, r.y, x1, r.y, { color: c.axis, width: 1.5, alpha: a });
              g.line(r.z, r.y - 8, r.z, r.y + 8, { color: c.fg3, width: 1.5, alpha: a });
              g.text('0', r.z, r.y + 26, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a });
              g.text('E', x1 + 16, r.y, { font: 'mono', size: 18, color: c.fg3, alpha: a });
              g.md('rc' + i, r.cap, 1040, r.y - 14, { size: 21, color: c.fg2, width: 330, alpha: a });
              const t = s.T - (s.cues[r.at] || 0);
              if (i === 0) for (let n = 1; n <= 6; n++) { const b = g.ease((t - 0.35 * n) / 0.4); if (b > 0) { const x = r.z + n * n * sc; g.line(x, r.y - 22, x, r.y + 2, { color: c.purple, width: 3, alpha: b }); g.dot(x, r.y - 22, { r: 5, color: c.purple, alpha: b }); } }
              if (i === 1) { const w = (x1 - r.z) * g.ease(t / 2.2); g.rect(r.z, r.y - 18, w, 18, { fill: c.teal, alpha: 0.45 }); }
              if (i === 2) {
                [-0.86, -0.5, -0.12].forEach((E, k) => { const b = g.ease((t - 0.35 * (k + 1)) / 0.4); if (b > 0) { const x = r.z + E * 300; g.line(x, r.y - 22, x, r.y + 2, { color: c.purple, width: 3, alpha: b }); g.dot(x, r.y - 22, { r: 5, color: c.purple, alpha: b }); } });
                const w = (x1 - r.z) * g.ease((t - 1.3) / 2.0); if (w > 0) g.rect(r.z, r.y - 18, w, 18, { fill: c.teal, alpha: 0.45 });
              }
            });
            g.md('sa', 'In infinite dimensions the spectral theorem needs **self-adjointness**, a condition slightly stronger than being Hermitian. Every observable in this course has it.', 640, 640, { size: 21, color: c.fg2, width: 1080, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'One more distinction. The infinite well has a discrete spectrum: separate eigenvalues, normalizable eigenstates, and sums over n.',
          'A free particle has a continuous spectrum. Every energy from zero up is allowed, and the eigenfunctions, plane waves, cannot be normalized, so sums become integrals.',
          'A finite well has both: a few bound states below zero, and a continuum of scattering states above.',
          'In infinite dimensions the spectral theorem needs a little more than being Hermitian, a property called self-adjointness, which every observable in this course has. Lesson three point seven treats continuous spectra.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A Hermitian operator has real eigenvalues, and eigenkets with different eigenvalues are orthogonal.',
            'Spectral theorem: $\\op{Q} = \\sum_n q_n\\ket{n}\\bra{n}$, eigenvalues times projectors.',
            'Functions act eigenvalue by eigenvalue, $f(\\op{Q}) = \\sum_n f(q_n)\\ket{n}\\bra{n}$; time evolution is $e^{-i\\Ham t/\\hbar}$.',
            'Spectra can be discrete, continuous, or both.'
          ]
        },
        say: [
          'To recap.',
          'A Hermitian operator has real eigenvalues, and its eigenkets with different eigenvalues are orthogonal. Both proofs are one line of Dirac notation.',
          'The spectral theorem writes the operator as a sum of eigenvalues times projectors onto its eigenkets.',
          'Any function of the operator acts on each eigenvalue separately, and time evolution is the exponential of the Hamiltonian.',
          'Spectra can be discrete, continuous, or both. Next lesson, the eigenvalues and projectors get their physical meaning: the results of a measurement and their probabilities.'
        ]
      }
    ],
    explore: [
      {
        sim: 'hermitian', title: 'Hermitian matrix explorer',
        config: { alpha: 0.94 },
        intro: 'A Hermitian matrix $H$ acting on a two- or three-state system. In the real $2 \\times 2$ case, the left panel shows the standard basis in gray, the eigenvectors of $H$ in purple and teal, and the state $\\ket{\\psi}$ in gold with its projections onto the eigenvectors. With complex entries, or in $3 \\times 3$, it shows the components of $\\ket{\\psi}$ as arrows in the complex plane instead. On the right, each squared component $p_i = \\abs{\\braket{e_i}{\\psi}}^2$ stands at its eigenvalue, and the gold wedge marks $\\expval{H} = \\sum_i \\lambda_i p_i$. Below are the matrix, its eigenvectors, and its spectral decomposition.',
        tasks: [
          'With the starting matrix, read the eigenvalues and eigenvectors in the panel below. Press **ψ → e₁** and check that $\\sigma_H = 0$. Then turn the state angle $\\alpha$ by a few degrees: does $\\sigma_H$ stay zero?',
          'Turn on **Show $H\\ket{\\psi}$**. The coral arrow is built from the spectral decomposition: each projection stretched by its eigenvalue. Find every state for which $H\\ket{\\psi}$ is parallel to $\\ket{\\psi}$.',
          'Set $\\operatorname{Re} H_{12} = 0$ and predict the eigenvectors. Then, with $H_{11} = 1$ and $H_{22} = -1$, predict the value of $H_{12}$ that tilts them by $22.5^\\circ$, using $\\tan 2\\theta = 2H_{12}/(H_{11} - H_{22})$, and check it.',
          'Choose **Pauli y**. Its eigenvalues match those of **Pauli x**, but the left panel switches to arrows in the complex plane. Why can its eigenvectors not be drawn as real arrows?',
          'Switch to **3 × 3** and choose **Degenerate pair**. Two eigenvalues coincide and their bars stack. Check in the panel that the two eigenvectors shown are orthogonal, then explain why any orthonormal pair in that plane would do as well.'
        ]
      }
    ],
    examples: [
      {
        title: 'A spectral decomposition, start to finish',
        prompt: 'Find the spectral decomposition of $Q = \\begin{pmatrix} 5 & 2i \\\\ -2i & 2 \\end{pmatrix}$ and use it to find $Q^{-1}$.',
        steps: [
          '**Hermitian?** The diagonal is real, and $Q_{21} = -2i = (2i)^* = Q_{12}^*$. So the theorems apply.',
          '**Eigenvalues.** The trace is $7$ and the determinant is $5\\cdot 2 - (2i)(-2i) = 10 - 4 = 6$, so $q^2 - 7q + 6 = 0$ and $q = 6$ or $q = 1$. Both real.',
          '**Eigenvectors.** For $q = 6$, the first row gives $-x + 2iy = 0$, so $x = 2iy$; taking $y = -i$ gives $\\ket{6} = \\tfrac{1}{\\sqrt5}(2,\\ -i)$. For $q = 1$, $4x + 2iy = 0$ gives $y = 2ix$, so $\\ket{1} = \\tfrac{1}{\\sqrt5}(1,\\ 2i)$.',
          '**Orthogonal?** $\\braket{6}{1} = \\tfrac15\\big(2\\cdot 1 + (i)(2i)\\big) = \\tfrac15(2 - 2) = 0$, with the conjugate taken on the components of $\\ket{6}$.',
          '**Projectors.** Column times conjugated row: $\\ket{6}\\bra{6} = \\tfrac15\\begin{pmatrix} 4 & 2i \\\\ -2i & 1 \\end{pmatrix}$ and $\\ket{1}\\bra{1} = \\tfrac15\\begin{pmatrix} 1 & -2i \\\\ 2i & 4 \\end{pmatrix}$. They add to the identity, as completeness says.',
          '**Rebuild $Q$.** $6\\cdot\\tfrac15\\begin{pmatrix} 4 & 2i \\\\ -2i & 1 \\end{pmatrix} + 1\\cdot\\tfrac15\\begin{pmatrix} 1 & -2i \\\\ 2i & 4 \\end{pmatrix} = \\tfrac15\\begin{pmatrix} 25 & 10i \\\\ -10i & 10 \\end{pmatrix} = \\begin{pmatrix} 5 & 2i \\\\ -2i & 2 \\end{pmatrix}$.',
          '**The inverse.** With $f(q) = 1/q$: $Q^{-1} = \\tfrac16\\ket{6}\\bra{6} + \\ket{1}\\bra{1} = \\begin{pmatrix} \\tfrac13 & -\\tfrac{i}{3} \\\\ \\tfrac{i}{3} & \\tfrac56 \\end{pmatrix}$. Check one entry of $QQ^{-1}$: $5\\cdot\\tfrac13 + 2i\\cdot\\tfrac{i}{3} = \\tfrac53 - \\tfrac23 = 1$.'
        ],
        takeaway: 'Once you have the eigenvalues and the projectors, any function of the matrix, including its inverse, costs one line: replace each eigenvalue by its function value.'
      },
      {
        title: 'A spectral decomposition with a shared eigenvalue',
        prompt: 'Decompose $Q = \\begin{pmatrix} 2 & 1 & 1 \\\\ 1 & 2 & 1 \\\\ 1 & 1 & 2 \\end{pmatrix}$, whose eigenvalue $1$ is shared by two eigenvectors, and use the result to find $Q^{-1}$.',
        steps: [
          '**A useful split.** $Q = I + J$, where $I$ is the identity and $J$ is the matrix of all ones.',
          '**Eigenvectors of $J$.** $J$ sends $(1, 1, 1)$ to $(3, 3, 3)$, so that direction has eigenvalue $3$. Any vector whose components add to zero is sent to $0$. So $Q$ has eigenvalue $4$ along $\\ket{e} = \\tfrac{1}{\\sqrt3}(1, 1, 1)$ and eigenvalue $1$ on the whole plane perpendicular to it.',
          '**The projector for $4$.** $\\ket{e}\\bra{e} = \\tfrac13 J$, since every entry of the column times the row is $\\tfrac13$.',
          '**The projector for $1$.** By completeness, the projector onto the perpendicular plane is $I - \\tfrac13 J$. Any orthonormal pair in that plane, such as $\\tfrac{1}{\\sqrt2}(1, -1, 0)$ and $\\tfrac{1}{\\sqrt6}(1, 1, -2)$, has projectors that add up to this.',
          '**Rebuild $Q$.** $4\\cdot\\tfrac13J + 1\\cdot\\big(I - \\tfrac13J\\big) = I + J = Q$.',
          '**The inverse.** $Q^{-1} = \\tfrac14\\cdot\\tfrac13 J + 1\\cdot\\big(I - \\tfrac13 J\\big) = I - \\tfrac14 J$. Check, using $J^2 = 3J$: $(I + J)\\big(I - \\tfrac14 J\\big) = I + J - \\tfrac14 J - \\tfrac34 J = I$.'
        ],
        takeaway: 'For a shared eigenvalue, use the projector onto its whole eigenspace. Completeness often hands it to you as the identity minus the other projectors.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Possible eigenvalues', prompt: 'Which of these numbers could be eigenvalues of a Hermitian operator? Select all that apply.', choices: ['$2$', '$-3.5$', '$1 + i$', '$0$', '$\\pi$', '$i$'], answer: [0, 1, 3, 4], hints: ['Theorem 1: every eigenvalue equals its own conjugate.'], solution: 'The eigenvalues of a Hermitian operator are real, so $2$, $-3.5$, $0$, and $\\pi$ are possible, and $1 + i$ and $i$ are not. Zero and negative values are allowed: being Hermitian only forbids imaginary parts.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Eigenvalues', prompt: 'Find the positive eigenvalue of the Hermitian matrix $\\begin{pmatrix} 1 & 2 - 2i \\\\ 2 + 2i & -1 \\end{pmatrix}$.', answer: 3, hints: ['The eigenvalues satisfy $q^2 - (\\text{trace})\\,q + \\text{determinant} = 0$.', 'The determinant is $-1 - (2 - 2i)(2 + 2i) = -1 - 8$.'], solution: 'The trace is $0$ and the determinant is $(1)(-1) - (2 - 2i)(2 + 2i) = -1 - 8 = -9$, so $q^2 - 9 = 0$ and $q = \\pm 3$. The positive eigenvalue is $3$. Both are real, as the theorem promises.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Using a decomposition', prompt: 'An observable is $\\op{Q} = 2\\ket{a}\\bra{a} + 5\\ket{b}\\bra{b}$, with $\\ket{a}$ and $\\ket{b}$ orthonormal. Find $\\expval{Q}$ in the state $0.6\\ket{a} + 0.8i\\ket{b}$.', answer: 3.92, hints: ['$\\op{Q}$ multiplies the $\\ket{a}$ part by $2$ and the $\\ket{b}$ part by $5$.'], solution: '$\\op{Q}\\ket{\\psi} = 1.2\\ket{a} + 4i\\ket{b}$, and the bra is $0.6\\bra{a} - 0.8i\\bra{b}$, so $\\expval{Q} = 0.6\\cdot 1.2 + (-0.8i)(4i) = 0.72 + 3.2 = 3.92$. Equivalently, $2\\abs{0.6}^2 + 5\\abs{0.8i}^2 = 0.72 + 3.20$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Functions of an operator', prompt: 'A Hermitian operator $\\op{Q}$ has eigenvalues $-1$ and $2$. What are the eigenvalues of $\\op{Q}^2 + \\op{Q}$?', choices: ['$0$ and $6$', '$2$ and $6$', '$-1$ and $2$', '$1$ and $4$'], answer: 0, why: ['$(-1)^2 + (-1) = 0$ and $2^2 + 2 = 6$.', 'Check $q = -1$: $(-1)^2 + (-1) = 0$, not $2$.', 'These are the eigenvalues of $\\op{Q}$ itself.', 'These are the eigenvalues of $\\op{Q}^2$ alone.'], hints: ['Apply $f(q) = q^2 + q$ to each eigenvalue.'], solution: 'By the spectral theorem, $f(\\op{Q}) = \\sum_n f(q_n)\\ket{n}\\bra{n}$ with $f(q) = q^2 + q$. So the eigenvalues are $f(-1) = 0$ and $f(2) = 6$, with the same eigenkets as $\\op{Q}$.' },
      { id: 'p5', level: 2, type: 'complex', tag: 'Building a matrix', prompt: 'Let $\\op{Q} = 3\\ket{u}\\bra{u} + \\ket{v}\\bra{v}$ with $\\ket{u} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}$ and $\\ket{v} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}$. Find the matrix entry $Q_{12}$.', answer: '-i', hints: ['Entry $(1, 2)$ of $\\ket{u}\\bra{u}$ is $u_1u_2^*$.'], solution: 'Entry $(1, 2)$ of $\\ket{u}\\bra{u}$ is $u_1u_2^* = \\tfrac{1}{\\sqrt2}\\cdot\\tfrac{-i}{\\sqrt2} = -\\tfrac{i}{2}$, and of $\\ket{v}\\bra{v}$ it is $\\tfrac{1}{\\sqrt2}\\cdot\\tfrac{i}{\\sqrt2} = \\tfrac{i}{2}$. So $Q_{12} = 3\\big(-\\tfrac{i}{2}\\big) + \\tfrac{i}{2} = -i$. The full matrix is $\\begin{pmatrix} 2 & -i \\\\ i & 2 \\end{pmatrix}$, Hermitian, with trace $4 = 3 + 1$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'From spectrum to matrix', prompt: 'A real symmetric $2 \\times 2$ matrix has eigenvalue $3$ with eigenvector $(\\cos 30^\\circ,\\ \\sin 30^\\circ)$, and eigenvalue $1$. Find its off-diagonal entry $Q_{12}$.', answer: 0.86603, hints: ['The other eigenvector is perpendicular: $(-\\sin 30^\\circ,\\ \\cos 30^\\circ)$.', 'Write $Q = 1\\cdot I + (3 - 1)\\ket{e}\\bra{e}$, using completeness.'], solution: 'By completeness, $\\op{Q} = 3\\ket{e}\\bra{e} + 1\\cdot\\big(I - \\ket{e}\\bra{e}\\big) = I + 2\\ket{e}\\bra{e}$. The off-diagonal entry of $\\ket{e}\\bra{e}$ is $\\cos 30^\\circ\\sin 30^\\circ = 0.433$, so $Q_{12} = 2(0.433) = 0.866$. The full matrix is $\\begin{pmatrix} 2.5 & 0.866 \\\\ 0.866 & 1.5 \\end{pmatrix}$, with trace $4 = 3 + 1$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A square root', prompt: 'Use the spectral decomposition from the lecture, $Q = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix} = 4\\ket{4}\\bra{4} + 2\\ket{2}\\bra{2}$, to find the entry $(\\sqrt{Q})_{11}$.', answer: 1.70711, hints: ['$\\sqrt{Q} = 2\\ket{4}\\bra{4} + \\sqrt2\\,\\ket{2}\\bra{2}$.', 'Both projectors have $\\tfrac12$ in position $(1, 1)$.'], solution: '$\\sqrt{Q} = \\sqrt4\\,\\ket{4}\\bra{4} + \\sqrt2\\,\\ket{2}\\bra{2}$. Both projectors have $\\tfrac12$ in position $(1, 1)$, so $(\\sqrt{Q})_{11} = \\tfrac12(2 + \\sqrt2) \\approx 1.707$. The off-diagonal entry is $\\tfrac12(-2i + \\sqrt2\\,i) \\approx -0.293i$. Check: $1.707^2 + (-0.293i)(0.293i) = 2.914 + 0.086 = 3 = Q_{11}$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Two eigenvalues, two projectors', prompt: 'A Hermitian operator $\\op{Q}$ has exactly two different eigenvalues, $q_1 \\ne q_2$, each possibly shared by several eigenkets. Let $\\op{P}_1$ be the sum of the projectors onto the orthonormal eigenkets with eigenvalue $q_1$, and $\\op{P}_2$ the same for $q_2$, so that $\\op{Q} = q_1\\op{P}_1 + q_2\\op{P}_2$ and, by completeness, $\\op{P}_1 + \\op{P}_2 = 1$. (a) Show that $\\op{P}_1 = \\dfrac{\\op{Q} - q_2}{q_1 - q_2}$ and $\\op{P}_2 = \\dfrac{\\op{Q} - q_1}{q_2 - q_1}$. (b) Deduce that every function of $\\op{Q}$ is a straight line in $\\op{Q}$: $f(\\op{Q}) = \\dfrac{f(q_1)\\,(\\op{Q} - q_2) - f(q_2)\\,(\\op{Q} - q_1)}{q_1 - q_2}$. (c) Use (b) to find $\\sqrt{Q}$ for $Q = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix}$ without finding any eigenvectors, and compare with Problem 7.', hints: ['(a) Subtract $q_2$ times $\\op{P}_1 + \\op{P}_2 = 1$ from $\\op{Q} = q_1\\op{P}_1 + q_2\\op{P}_2$.', '(b) By the lecture, $f(\\op{Q}) = f(q_1)\\op{P}_1 + f(q_2)\\op{P}_2$. (c) The eigenvalues are $4$ and $2$, from the trace and the determinant.'], solution: '(a) $\\op{Q} - q_2 = q_1\\op{P}_1 + q_2\\op{P}_2 - q_2(\\op{P}_1 + \\op{P}_2) = (q_1 - q_2)\\op{P}_1$. Divide by the nonzero number $q_1 - q_2$. Swapping the labels gives $\\op{P}_2$. (b) A function of $\\op{Q}$ replaces each eigenvalue by its value under $f$, so $f(\\op{Q}) = f(q_1)\\op{P}_1 + f(q_2)\\op{P}_2$; substitute (a) and put both terms over $q_1 - q_2$. (c) With $q_1 = 4$, $q_2 = 2$, and $f(q) = \\sqrt q$: $\\sqrt{Q} = \\tfrac12\\big[2\\,(Q - 2) - \\sqrt2\\,(Q - 4)\\big]$. The $(1, 1)$ entry is $\\tfrac12\\big[2(1) - \\sqrt2\\,(-1)\\big] = \\tfrac12(2 + \\sqrt2) \\approx 1.707$, and the $(1, 2)$ entry is $\\tfrac12\\big[2(-i) - \\sqrt2\\,(-i)\\big] = -\\tfrac12(2 - \\sqrt2)\\,i \\approx -0.293i$, both as in Problem 7. Each $\\op{P}_k$ projects onto all the eigenkets of one eigenvalue; in the next lesson, its average becomes the probability of the result $q_k$.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'An exponential', prompt: 'For the matrix $Q = \\begin{pmatrix} 2 & 1 & 1 \\\\ 1 & 2 & 1 \\\\ 1 & 1 & 2 \\end{pmatrix}$ of the second worked example, use its spectral decomposition to find the entry $(e^{Q})_{11}$.', answer: 20.0116, hints: ['$Q = 4\\cdot\\tfrac13 J + 1\\cdot\\big(I - \\tfrac13 J\\big)$, where $J$ is the matrix of all ones.', 'So $e^Q = e^4\\cdot\\tfrac13 J + e\\,\\big(I - \\tfrac13 J\\big)$.'], solution: 'Replace each eigenvalue by its exponential: $e^{Q} = e^4\\cdot\\tfrac13 J + e^1\\big(I - \\tfrac13 J\\big)$. Entry $(1, 1)$ of $\\tfrac13 J$ is $\\tfrac13$, and of $I - \\tfrac13 J$ it is $\\tfrac23$. So $(e^{Q})_{11} = \\dfrac{e^4}{3} + \\dfrac{2e}{3} = \\dfrac{54.598 + 5.437}{3} \\approx 20.01$. Summing the power series $\\sum_k Q^k/k!$ term by term would converge to the same number, but far more slowly.' }
    ],
    keyIdeas: [
      'A Hermitian operator has real eigenvalues: $q\\braket{q}{q} = \\braket{q}{\\op{Q}q} = \\braket{\\op{Q}q}{q} = q^*\\braket{q}{q}$.',
      'Eigenkets of a Hermitian operator with different eigenvalues are orthogonal. Within a shared eigenvalue, orthogonal eigenkets can always be chosen.',
      'The spectral theorem writes a Hermitian operator as eigenvalues times projectors, $\\op{Q} = \\sum_n q_n\\ket{n}\\bra{n}$; it follows from completeness of the eigenkets.',
      'Functions of an operator act eigenvalue by eigenvalue, $f(\\op{Q}) = \\sum_n f(q_n)\\ket{n}\\bra{n}$, and time evolution is the function $e^{-i\\Ham t/\\hbar}$.',
      'Spectra can be discrete (the well), continuous (the free particle), or both (the finite well). In infinite dimensions the theorem needs self-adjointness.'
    ],
    equations: [
      { label: 'Eigenvalue equation', tex: '\\op{Q}\\ket{q} = q\\,\\ket{q}' },
      { label: 'Real eigenvalues, orthogonal eigenkets', tex: 'q = q^*, \\qquad \\braket{q_1}{q_2} = 0 \\ \\ (q_1 \\ne q_2)' },
      { label: 'Spectral decomposition', tex: '\\op{Q} = \\sum_n q_n\\,\\ket{n}\\bra{n}' },
      { label: 'Functions of an operator', tex: 'f(\\op{Q}) = \\sum_n f(q_n)\\,\\ket{n}\\bra{n}' },
      { label: 'Time evolution', tex: '\\ket{\\Psi(t)} = e^{-i\\Ham t/\\hbar}\\ket{\\Psi(0)} = \\sum_n c_n e^{-iE_nt/\\hbar}\\ket{n}' }
    ],
    terms: [
      { term: 'Eigenket', def: 'A ket that an operator only multiplies by a number: $\\op{Q}\\ket{q} = q\\ket{q}$. The number is the eigenvalue.' },
      { term: 'Spectral theorem', def: 'Every Hermitian matrix has an orthonormal basis of eigenvectors, so $\\op{Q} = \\sum_n q_n\\ket{n}\\bra{n}$.' },
      { term: 'Spectral decomposition', def: 'The sum $\\sum_n q_n\\ket{n}\\bra{n}$: eigenvalues times projectors onto the eigenkets.' },
      { term: 'Spectrum', def: 'The set of eigenvalues of an operator. It can be discrete, continuous, or both.' },
      { term: 'Degenerate eigenvalue', def: 'An eigenvalue shared by more than one independent eigenket. Its projector is the projector onto the whole eigenspace.' },
      { term: 'Self-adjoint', def: 'Hermitian, with matching domains for the operator and its conjugate. In infinite dimensions, the condition the spectral theorem needs.' }
    ],
    further: [
      'Functional analysis texts state the spectral theorem for self-adjoint operators on infinite-dimensional spaces, where sums over projectors become integrals over a continuous spectrum. Lesson 3.7 shows the physicist’s version of that integral.'
    ]
  });

  // =====================================================================================
  // 3.6  Measurement
  // =====================================================================================
  // a state arrow that turns from one angle to another, starting when cue k begins
  function turnAngle(s, from, to, k, dur) {
    if (s.cue < k) return from;
    return from + (to - from) * easeIO((s.T - s.cues[k]) / (dur || 0.8));
  }
  QM.lesson({
    id: 'q3l6',
    title: 'Measurement',
    hook: 'Outcomes are eigenvalues, probabilities are squared components, and the state jumps to the result.',
    objectives: [
      'State the three measurement rules: outcomes are eigenvalues, probabilities are $\\abs{\\braket{q_n}{\\psi}}^2$, and the state collapses to the eigenket found.',
      'Show that the rules give probabilities that add to one and an average equal to $\\expval{Q} = \\mel{\\psi}{\\op{Q}}{\\psi}$.',
      'Compute outcome probabilities and post-measurement states for small systems, including a shared eigenvalue.',
      'Predict the results of repeated measurements, and of measurements of observables without shared eigenkets.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 3 · Lesson 3.6', title: 'Measurement', sub: 'Outcomes, probabilities, and what a measurement does to the state' },
        say: [
          'Quantum mechanics predicts the results of measurements, and this lesson states exactly how.',
          'Three rules connect the formalism to the laboratory: which results can occur, how likely each one is, and what happens to the state afterward.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['What you already know: energy in the well', 'Three rules for any observable', 'The rules agree with everything so far', 'Measuring twice in a row', 'Observables without shared eigenkets'] },
        say: [
          'Here is the plan.',
          'We start from a case you already know: measuring the energy of a particle in the well.',
          'Then we state three rules that work for any observable.',
          'We check that they agree with normalization and with expectation values.',
          'Then we see what happens when you measure twice in a row.',
          'And finally, what happens when two observables do not share eigenkets.'
        ],
        hold: 1
      },
      {
        section: 'What you already know',
        show: {
          type: 'eq', title: 'Recall: energy measurements in the well',
          lines: [
            { tex: '\\Psi(x, 0) = \\sum_n c_n\\,\\psi_n(x)', note: 'expand in stationary states (Lesson 2.3)', at: 1 },
            { tex: 'P(E_n) = \\abs{c_n}^2, \\qquad c_n = \\int \\psi_n^*\\,\\Psi\\,\\dd x', note: 'Lessons 2.3 and 2.6', at: 2 },
            { tex: 'c_n = \\braket{n}{\\Psi}', note: 'in Dirac notation: the component along an eigenket of $\\Ham$', at: 3, box: true }
          ]
        },
        say: [
          'Start with what you already know.',
          'In Unit Two you expanded a state of the well in stationary states, with components c n.',
          'A measurement of the energy gives one of the energies E n, with probability equal to the absolute square of c n.',
          'In Dirac notation, c n is the bracket of n with psi: the component of the state along an eigenket of the Hamiltonian. The general rules replace the Hamiltonian by any observable.'
        ]
      },
      {
        section: 'Three rules',
        show: {
          type: 'cards', title: 'The generalized statistical interpretation', cols: 3,
          cards: [
            { k: '01 · Outcomes', head: 'Only eigenvalues', body: 'A measurement of $Q$ returns one of the eigenvalues $q_n$ of $\\op{Q}$, and nothing else.', at: 1 },
            { k: '02 · Probabilities', head: 'Squared components', tex: 'P(q_n) = \\abs{\\braket{q_n}{\\psi}}^2', texSize: 30, body: 'For an eigenvalue shared by several eigenkets, add this over an orthonormal set of them.', at: 2, accent: true },
            { k: '03 · Afterward', head: 'The state jumps', body: 'Right after the result $q_n$, the state is the eigenket $\\ket{q_n}$. For a shared eigenvalue, it is the normalized projection of $\\ket{\\psi}$ onto that eigenvalue’s eigenkets.', at: 3 }
          ]
        },
        say: [
          'Here are the three rules, together called the generalized statistical interpretation.',
          'First: the only possible results of measuring an observable Q are the eigenvalues of its operator.',
          'Second: the probability of the result q n is the absolute square of the component of the state along the eigenket q n. When several eigenkets share an eigenvalue, add these up over all of them.',
          'Third: immediately after the measurement, the state is the eigenket that goes with the result. This jump is called the collapse of the state.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Measurement is projection',
          draw(g, s) {
            const c = g.c;
            const O = [400, 440], R = 205;
            const f1a = deg(15), f2a = deg(105), psi0 = deg(15 + 36.87);
            const pa = turnAngle(s, psi0, f1a, 1, 0.7);
            const f1 = [Math.cos(f1a), Math.sin(f1a)], f2 = [Math.cos(f2a), Math.sin(f2a)], p = [Math.cos(pa), Math.sin(pa)];
            const c1 = p[0] * f1[0] + p[1] * f1[1], c2 = p[0] * f2[0] + p[1] * f2[1];
            seg2(g, O, R, [-1.25 * f1[0], -1.25 * f1[1]], [1.25 * f1[0], 1.25 * f1[1]], { color: c.purple, width: 1.3, alpha: 0.5 });
            seg2(g, O, R, [-0.6 * f2[0], -0.6 * f2[1]], [1.25 * f2[0], 1.25 * f2[1]], { color: c.teal, width: 1.3, alpha: 0.5 });
            g.tex('f1', '\\ket{q_1}', O[0] + 1.33 * R * f1[0] + 24, O[1] - 1.33 * R * f1[1], { size: 30, color: c.purple });
            g.tex('f2', '\\ket{q_2}', O[0] + 1.33 * R * f2[0], O[1] - 1.33 * R * f2[1] - 8, { size: 30, color: c.teal });
            const tip = [O[0] + p[0] * R, O[1] - p[1] * R];
            const ft1 = [O[0] + c1 * f1[0] * R, O[1] - c1 * f1[1] * R], ft2 = [O[0] + c2 * f2[0] * R, O[1] - c2 * f2[1] * R];
            g.line(tip[0], tip[1], ft1[0], ft1[1], { color: c.fg3, width: 1.5 });
            g.line(tip[0], tip[1], ft2[0], ft2[1], { color: c.fg3, width: 1.5 });
            g.line(O[0], O[1], ft1[0], ft1[1], { color: c.purple, width: 10, alpha: 0.6 });
            if (Math.abs(c2) > 0.01) g.line(O[0], O[1], ft2[0], ft2[1], { color: c.teal, width: 10, alpha: 0.6 });
            if (s.cue >= 1) vec2(g, O, R, [Math.cos(psi0), Math.sin(psi0)], { color: c.gold, width: 2.5, alpha: 0.25 });
            vec2(g, O, R, p, { color: c.gold, width: 4.5, head: 18 });
            g.tex('psi', '\\ket{\\psi}', tip[0] - 8, tip[1] - 34, { size: 30, color: c.gold, alpha: s.cue >= 1 ? 1 - g.alpha(s, 1, 0.5) : 1 });
            if (s.cue >= 2) { const t = since(s, 2) % 2.2; g.circle(tip[0], tip[1], 8 + 46 * g.ease(t / 1.4), { color: c.gold, width: 2, alpha: Math.max(0, 1 - t / 1.4) }); }
            const B = g.frame(870, 230, 320, 290, [0.3, 2.7], [0, 1.1]);
            g.grid(B, { yticks: [0, 0.5, 1], xticks: false });
            [[c1 * c1, c.purple, 'q_1'], [c2 * c2, c.teal, 'q_2']].forEach(([v, col, lb], i) => {
              const x = B.X(i + 1);
              if (v > 0.002) g.rect(x - 32, B.Y(v), 64, B.Y(0) - B.Y(v), { fill: col });
              g.text(v.toFixed(2), x, B.Y(v) - 18, { font: 'mono', size: 20, color: c.fg, align: 'center' });
              g.tex('ql' + i, lb, x, B.Y(0) + 30, { size: 28, color: col });
            });
            g.md('cap', s.cue >= 2 ? 'Measured again: $q_1$, with certainty' : s.cue >= 1 ? 'Result $q_1$: the state is now $\\ket{q_1}$' : 'Probabilities are squared shadows', 1030, 610, { size: 23, color: c.fg2 });
          }
        },
        say: [
          'Picture the state as an arrow, and the eigenkets of Q as perpendicular axes. The probabilities are the squared lengths of the shadows: here sixty-four and thirty-six percent.',
          'Suppose the measurement returns q one. Right afterward, the state is no longer the gold arrow. It is the purple eigenket itself.',
          'Measure Q again immediately, and the shadow on the purple axis now has length one. The same result comes back, with certainty.'
        ]
      },
      {
        section: 'The rules agree',
        show: {
          type: 'eq', title: 'The rules fit together', size: 'sm',
          lines: [
            { tex: '\\ket{\\psi} = \\sum_n c_n\\ket{q_n}, \\qquad c_n = \\braket{q_n}{\\psi}', note: 'expand in the eigenkets of $\\op{Q}$', at: 0 },
            { tex: '\\sum_n P(q_n) = \\sum_n \\abs{c_n}^2 = \\braket{\\psi}{\\psi} = 1', note: 'the probabilities add to one (Lesson 3.1)', at: 1 },
            { tex: '\\sum_n q_n\\,P(q_n) = \\sum_n q_n\\,\\braket{\\psi}{q_n}\\braket{q_n}{\\psi} = \\bra{\\psi}\\Big(\\sum_n q_n\\ket{q_n}\\bra{q_n}\\Big)\\ket{\\psi}', note: 'write $\\abs{c_n}^2$ as two brackets', at: 2 },
            { tex: '\\sum_n q_n\\,P(q_n) = \\mel{\\psi}{\\op{Q}}{\\psi} = \\expval{Q}', note: 'the spectral theorem (Lesson 3.5)', at: 3, box: true }
          ]
        },
        say: [
          'These rules agree with everything so far. Expand the state in the eigenkets of Q, with components c n.',
          'The probabilities add to one, because the sum of the absolute squares of the components is the squared length of a normalized state, from Lesson three point one.',
          'Now the average result: each eigenvalue times its probability. Write each absolute square as two brackets, and move the bra psi and the ket psi outside the sum.',
          'What is left inside is the spectral decomposition of Q. So the average result is the bracket of psi with Q psi: the expectation value formula you have used since Unit One.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'A measurement, worked out', size: 'sm',
          lines: [
            { tex: 'Q = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix}: \\quad \\ket{4} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}, \\quad \\ket{2} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}', note: 'eigenvalues $4$ and $2$ (Lesson 3.5)', at: 0 },
            { tex: '\\ket{\\psi} = \\begin{pmatrix} 0.6 \\\\ 0.8i \\end{pmatrix}: \\quad \\braket{4}{\\psi} = \\tfrac{1}{\\sqrt2}\\big(0.6 + (-i)(0.8i)\\big) = \\tfrac{1.4}{\\sqrt2}', note: 'the bra conjugates the components of $\\ket{4}$', at: 1 },
            { tex: 'P(4) = \\frac{1.96}{2} = 0.98, \\qquad P(2) = 1 - 0.98 = 0.02', note: 'squared components', at: 2 },
            { tex: '\\expval{Q} = 4\\,(0.98) + 2\\,(0.02) = 3.96 = \\mel{\\psi}{\\op{Q}}{\\psi}', note: 'the two routes agree', at: 3, box: true }
          ]
        },
        say: [
          'Here is one measurement worked out, using the matrix from the last lesson. Its eigenvalues are four and two, with these eigenkets.',
          'The state has components zero point six and zero point eight i. Its component along ket four is one over root two, times zero point six plus minus i times zero point eight i: one point four over root two.',
          'Squaring gives a probability of zero point nine eight for the result four, and so zero point zero two for the result two.',
          'The average result is three point nine six, and the bracket of psi with Q psi gives the same number.'
        ],
        ask: { q: 'The measurement above gives the result $4$. Immediately afterward, $Q$ is measured again. What is the probability of getting $2$ this time?', choices: ['$0.02$, the same as before', '$0$', '$0.98$', '$0.5$'], answer: 1, explain: 'After the result $4$, the state is the eigenket $\\ket{4}$, whose component along $\\ket{2}$ is $\\braket{2}{4} = 0$. An immediate repeat gives $4$ with certainty, and $2$ with probability zero.' }
      },
      {
        section: 'Many copies',
        show: {
          type: 'sim', title: 'Identically prepared systems, measured once each', sim: 'measure',
          config: { mode: 'ensemble', state: 'two', obs: 'x' },
          cues: { 0: { run: true, at: 0, max: 2500 }, 3: { obs: 'E', run: true, at: 3, rate: 3, accel: 30, max: 1500 } }
        },
        say: [
          'The rules are statements about many copies of a system, all prepared in the same state.',
          'Here each copy is the well state with equal parts of psi one and psi two, and we measure position once on each copy. Each purple bar counts results.',
          'One measurement tells you almost nothing. As the counts pile up, the histogram settles onto the gold curve, the predicted density.',
          'Now measure energy on fresh copies instead. Only two results ever appear, E one and E two, each about half the time, exactly as the squared components predict.'
        ]
      },
      {
        section: 'Measuring twice',
        show: {
          type: 'sim', title: 'One system, measured again and again', sim: 'measure',
          config: { mode: 'sequence', state: 'two' },
          cues: { 1: { measureE: true, force: 2, at: 1 }, 2: { measureE: true, force: 2, at: 2 }, 3: { measureX: true, force: 0.62, at: 3 }, 4: { measureE: true, force: 4, at: 4 } }
        },
        say: [
          'Now follow one system through a sequence of measurements, each made immediately after the last. It starts in the same equal mixture.',
          'Measure the energy. This time the result is E two, and the state jumps to psi two. The energy bars show a single spike.',
          'Measure the energy again right away. The same result comes back, with certainty, because the state is now an eigenstate.',
          'Now measure position. The result is close to zero point six two, and the state becomes a narrow spike there. A narrow spike takes many sines to build, so its energy bars spread over many levels.',
          'Measure the energy once more, and any level on that list can appear. This time it is E four, and the state keeps no memory of having been psi two.'
        ]
      },
      {
        section: 'Observables without shared eigenkets',
        show: {
          type: 'canvas', title: 'When eigenkets differ',
          draw(g, s) {
            const c = g.c;
            const O = [380, 440], R = 200;
            const a1 = g.alpha(s, 1);
            const ax = (a, col, lab, key, al) => {
              const v = [Math.cos(deg(a)), Math.sin(deg(a))];
              seg2(g, O, R, [-0.4 * v[0], -0.4 * v[1]], [1.22 * v[0], 1.22 * v[1]], { color: col, width: 2, alpha: 0.75 * al });
              g.tex(key, lab, O[0] + 1.34 * R * v[0] + 6, O[1] - 1.34 * R * v[1], { size: 27, color: col, alpha: al });
            };
            ax(0, c.purple, '\\ket{q_1}', 'q1', 1); ax(90, c.teal, '\\ket{q_2}', 'q2', 1);
            ax(30, c.coral, '\\ket{r_1}', 'r1', a1); ax(120, c.sky, '\\ket{r_2}', 'r2', a1);
            let a = 0;
            if (s.cue >= 2) a = turnAngle(s, 0, 30, 2, 0.8);
            if (s.cue >= 3) a = turnAngle(s, 30, 90, 3, 0.8);
            vec2(g, O, R, [Math.cos(deg(a)), Math.sin(deg(a))], { color: c.gold, width: 5, head: 18 });
            g.dot(O[0], O[1], { r: 4, color: c.fg2 });
            const X = 820;
            g.md('st0', '**1.** Start in $\\ket{q_1}$: a measurement of $Q$ would surely give $q_1$.', X, 230, { size: 23, width: 400, anchor: 'w', alpha: a1 });
            g.md('st1', '**2.** Measure $R$: the state jumps to $\\ket{r_1}$, with probability $\\cos^2 30^\\circ = 0.75$.', X, 340, { size: 23, width: 400, anchor: 'w', alpha: g.alpha(s, 2) });
            g.md('st2', '**3.** Measure $Q$ again: now $q_2$ appears, with probability $\\sin^2 30^\\circ = 0.25$.', X, 450, { size: 23, width: 400, anchor: 'w', alpha: g.alpha(s, 3) });
            g.md('st3', 'No shared eigenkets: **incompatible** observables.', X, 560, { size: 23, width: 400, anchor: 'w', color: c.soft, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Collapse has a striking consequence when two observables do not share eigenkets.',
          'Here Q has the purple and teal axes, and a second observable R has the coral and blue axes, tilted thirty degrees away. The state starts on the purple axis.',
          'Measure R. The state must jump onto one of the axes of R. With probability three quarters, it lands on the nearby coral axis.',
          'Now measure Q again. Before the R measurement this would have given q one with certainty. Now the result is uncertain, and here it gives q two. Measuring R disturbed the value of Q.',
          'Observables like these are called incompatible. Lesson three point eight turns this into a precise inequality.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The odds, route by route', size: 'sm',
          lines: [
            { tex: 'P(r_1) = \\abs{\\braket{r_1}{q_1}}^2 = \\cos^2 30^\\circ = \\tfrac34, \\qquad P(r_2) = \\sin^2 30^\\circ = \\tfrac14', note: 'the first measurement, starting from $\\ket{q_1}$', at: 1 },
            { tex: 'P(q_2 \\text{ after } r_1) = \\sin^2 30^\\circ = \\tfrac14, \\qquad P(q_2 \\text{ after } r_2) = \\cos^2 30^\\circ = \\tfrac34', note: 'the second measurement starts from the state the first one left', at: 2 },
            { tex: 'P(q_2) = \\tfrac34\\cdot\\tfrac14 + \\tfrac14\\cdot\\tfrac34 = \\tfrac38', note: 'add the two routes', at: 3, box: true },
            { tex: '\\text{without the } R \\text{ measurement:}\\quad P(q_2) = \\abs{\\braket{q_2}{q_1}}^2 = 0', note: 'the measurement in between changed the odds', at: 4 }
          ]
        },
        say: [
          'Put numbers on it.',
          'Starting from q one, the result r one has probability cosine squared of thirty degrees, three quarters, and r two has one quarter.',
          'From r one, the chance of then finding q two is sine squared of thirty degrees, one quarter. From r two, it is three quarters.',
          'Add the two routes: three eighths in all.',
          'Without the measurement of R in between, the chance of q two would be zero. The measurement in the middle changed the odds, even if nobody ever reads its result.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Results are eigenvalues, with $P(q_n) = \\abs{\\braket{q_n}{\\psi}}^2$; for a shared eigenvalue, add over its eigenkets.',
            'Right after a result, the state is its eigenket, so an immediate repeat gives the same result.',
            'The probabilities add to one, and their average is $\\expval{Q} = \\mel{\\psi}{\\op{Q}}{\\psi}$.',
            'Measuring an observable without shared eigenkets scrambles earlier certainty: incompatible observables.'
          ]
        },
        say: [
          'To recap.',
          'The results of a measurement are eigenvalues, and each one has probability equal to the squared component of the state along its eigenket.',
          'Right after a measurement, the state is the eigenket of the result, so an immediate repeat gives the same answer.',
          'The probabilities add to one, and the average result is the expectation value, thanks to completeness and the spectral theorem.',
          'And when two observables do not share eigenkets, measuring one scrambles the other. Next lesson: observables with continuous spectra, position and momentum.'
        ]
      }
    ],
    explore: [
      {
        sim: 'measure', title: 'Measurement lab',
        config: { state: 'two', obs: 'x', states: ['ground', 'second', 'two', 'three', 'packet'] },
        intro: 'Units: $\\hbar = m = 1$ and a well of width $a = 1$, so $E_n = n^2\\pi^2/2$. In **Many copies** mode, every measurement is made on a freshly prepared system at time $t$, and the histogram of results grows against the predicted distribution in gold. In **One system, in sequence** mode, each measurement acts on the same system, immediately after the previous one. (The momentum option is the subject of Lesson 3.7.)',
        tasks: [
          'With $(\\psi_1 + \\psi_2)/\\sqrt2$ and **Position** selected, predict whether the sample mean will land left or right of $x = 0.5$. Let it run, then compare the sample mean with the predicted $0.320$ from Lesson 3.3.',
          'Switch the observable to **Energy** and predict the fraction of results at $n = 1$. Then move the measurement time $t$. Which predictions change with $t$, the energy ones or the position ones? Explain why.',
          'Choose $0.6\\psi_1 + 0.64i\\psi_2 + 0.48\\psi_3$ with **Energy**. Predict the three fractions from the squared components before you run it, then compare.',
          'Choose **Moving packet** and **Energy**. The packet was built with wave number $30$. Predict which levels are most likely from $n\\pi \\approx 30$, then check.',
          'Switch to **One system, in sequence**. Measure $E$ twice, then $x$, then $E$. Explain why the second energy result always matches the first, while the last one usually does not.'
        ]
      }
    ],
    examples: [
      {
        title: 'A shared eigenvalue',
        prompt: 'An observable $\\op{Q}$ on a three-state system has $\\op{Q}\\ket{1} = -\\ket{1}$, $\\op{Q}\\ket{2} = 2\\ket{2}$, and $\\op{Q}\\ket{3} = 2\\ket{3}$, so the eigenvalue $2$ is shared. The state is $\\ket{\\psi} = \\tfrac13\\big(2\\ket{1} + 2i\\ket{2} - \\ket{3}\\big)$. Find the probabilities of the results, check the average, and find the state right after the result $2$.',
        steps: [
          '**Normalized?** $\\braket{\\psi}{\\psi} = \\tfrac19\\big(\\abs{2}^2 + \\abs{2i}^2 + \\abs{-1}^2\\big) = \\tfrac19(4 + 4 + 1) = 1$.',
          '**The result $-1$.** Only $\\ket{1}$ has this eigenvalue, so $P(-1) = \\abs{\\braket{1}{\\psi}}^2 = \\abs{\\tfrac23}^2 = \\tfrac49$.',
          '**The result $2$.** Two eigenkets share it, so add over both: $P(2) = \\abs{\\tfrac{2i}{3}}^2 + \\abs{-\\tfrac13}^2 = \\tfrac49 + \\tfrac19 = \\tfrac59$.',
          '**Checks.** $\\tfrac49 + \\tfrac59 = 1$, and the average is $(-1)\\cdot\\tfrac49 + 2\\cdot\\tfrac59 = \\tfrac69 = \\tfrac23$. Directly, $\\mel{\\psi}{\\op{Q}}{\\psi} = \\tfrac19\\big(4(-1) + 4(2) + 1(2)\\big) = \\tfrac69$: the same.',
          '**The state after the result $2$.** Project onto the eigenkets of $2$, keeping their components as they were: $2i\\ket{2} - \\ket{3}$, up to the factor $\\tfrac13$. Normalize: $\\ket{\\psi\'} = \\tfrac{1}{\\sqrt5}\\big(2i\\ket{2} - \\ket{3}\\big)$.',
          '**An immediate repeat.** $\\op{Q}\\ket{\\psi\'} = \\tfrac{1}{\\sqrt5}\\big(2i\\cdot 2\\ket{2} - 2\\ket{3}\\big) = 2\\ket{\\psi\'}$, so the new state is an eigenket with eigenvalue $2$, and a repeat gives $2$ with certainty. The relative weight of $\\ket{2}$ and $\\ket{3}$ inside it is unchanged.'
        ],
        takeaway: 'For a shared eigenvalue, add the squared components over all of its eigenkets, and keep the state’s own mixture of them when you collapse. The measurement erases only the components that disagree with the result.'
      },
      {
        title: 'Measuring which side, then the energy',
        prompt: 'Use the left- and right-leaning kets of Lesson 3.2, $\\ket{L} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$ and $\\ket{R} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} - \\ket{2}\\big)$, to build an observable $\\op{D} = \\ket{L}\\bra{L} - \\ket{R}\\bra{R}$ on the two lowest states of the well. A particle starts in the ground state $\\ket{1}$. Measure $D$, then the energy. What happens to the energy, which was certain?',
        steps: [
          '**The observable.** As a matrix in the basis $\\ket{1}, \\ket{2}$: $\\op{D} = \\tfrac12\\begin{pmatrix} 1 & 1 \\\\ 1 & 1 \\end{pmatrix} - \\tfrac12\\begin{pmatrix} 1 & -1 \\\\ -1 & 1 \\end{pmatrix} = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}$. It is Hermitian, with eigenvalue $+1$ on $\\ket{L}$ and $-1$ on $\\ket{R}$.',
          '**Before.** $\\ket{1}$ is an eigenket of $\\Ham$, so a measurement of the energy would give $E_1$ with certainty.',
          '**Measure $D$.** $P(+1) = \\abs{\\braket{L}{1}}^2 = \\tfrac12$ and $P(-1) = \\abs{\\braket{R}{1}}^2 = \\tfrac12$. Suppose the result is $+1$: the state jumps to $\\ket{L}$.',
          '**Now measure the energy.** $P(E_1) = \\abs{\\braket{1}{L}}^2 = \\tfrac12$ and $P(E_2) = \\abs{\\braket{2}{L}}^2 = \\tfrac12$. The result $-1$ would leave $\\ket{R}$, with the same two probabilities.',
          '**The average energy.** Before: $E_1$. After either result: $\\tfrac12 E_1 + \\tfrac12\\cdot 4E_1 = 2.5\\,E_1$.',
          '**Interpretation.** $\\op{D}$ and $\\Ham$ share no eigenkets, so measuring $D$ scrambled a certain energy into a fifty-fifty mixture, and raised its average. The extra energy comes from whatever apparatus measured $D$.'
        ],
        takeaway: 'A measurement leaves the state in an eigenket of what was measured. If that ket is not an eigenket of a second observable, the second observable becomes uncertain, however certain it was before.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A probability', prompt: 'An observable has eigenkets $\\ket{a}$ and $\\ket{b}$, with eigenvalues $1$ and $6$. The state is $\\ket{\\psi} = \\tfrac{1}{\\sqrt{10}}\\big(3\\ket{a} - i\\ket{b}\\big)$. What is the probability of the result $6$?', answer: 0.1, hints: ['$P(6) = \\abs{\\braket{b}{\\psi}}^2$.'], solution: '$\\braket{b}{\\psi} = -\\tfrac{i}{\\sqrt{10}}$, so $P(6) = \\tfrac{1}{10} = 0.1$. The other result has $P(1) = \\tfrac{9}{10}$, and the two add to one.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'The average', prompt: 'For the same state and observable as in the previous problem, find $\\expval{Q}$.', answer: 1.5, hints: ['Weight each eigenvalue by its probability.'], solution: '$\\expval{Q} = 1\\cdot 0.9 + 6\\cdot 0.1 = 1.5$. No single measurement can give $1.5$: it is the average of many results, each of which is $1$ or $6$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Measuring twice', prompt: 'A measurement of a nondegenerate observable $Q$ gives the result $q_3$, and $Q$ is measured again immediately. What can the second measurement give?', choices: ['Only $q_3$', 'Any eigenvalue, with the original probabilities', '$q_3$, but only with probability $\\abs{c_3}^2$', 'Any eigenvalue except $q_3$'], answer: 0, why: ['After the first result the state is $\\ket{q_3}$, which gives $q_3$ with probability one.', 'The first measurement changed the state, so the original probabilities no longer apply.', 'That was the probability of the first result, before the state jumped.', 'The new state is $\\ket{q_3}$ itself, so $q_3$ is the only possible result.'], hints: ['What is the state right after the first measurement?'], solution: 'Right after the result $q_3$, the state is $\\ket{q_3}$, and $\\abs{\\braket{q_3}{q_3}}^2 = 1$. So an immediate repeat gives $q_3$ with certainty, which is what laboratory measurements show.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Possible results', prompt: 'An observable $Q$ has eigenvalues $-2$, $0$, and $3$, and a system is in a state with nonzero components along all three eigenkets, with $\\expval{Q} = 0.5$. Which values can a single measurement of $Q$ return? Select all that apply.', choices: ['$-2$', '$0$', '$0.5$', '$3$', '$1$'], answer: [0, 1, 3], hints: ['Rule one: only eigenvalues can come out.'], solution: 'Only the eigenvalues $-2$, $0$, and $3$ can be returned. The value $0.5$ is the average of many results, not a possible single result, and $1$ is not an eigenvalue at all.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A non-diagonal observable', prompt: 'The matrix $Q = \\begin{pmatrix} 3 & 2 - i \\\\ 2 + i & -1 \\end{pmatrix}$ passed every test in the second worked example of Lesson 3.4. Measure this observable in the state $\\ket{2} = \\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix}$. What is the probability of the larger eigenvalue?', answer: 0.16667, hints: ['The eigenvalues follow from the trace, $2$, and the determinant, $-3 - (2 - i)(2 + i) = -8$.', 'A shortcut: $\\expval{Q} = Q_{22}$ in this state, and it must equal $\\lambda_+ p + \\lambda_-(1 - p)$.'], solution: 'The characteristic equation is $q^2 - 2q - 8 = 0$, so the eigenvalues are $4$ and $-2$. For $4$: $(3 - 4)x + (2 - i)y = 0$ gives $x = (2 - i)y$, so $\\ket{q{=}4} = \\tfrac{1}{\\sqrt6}(2 - i,\\ 1)$, since $\\abs{2 - i}^2 + 1 = 6$. Then $P(4) = \\abs{\\braket{q{=}4}{2}}^2 = \\abs{\\tfrac{1}{\\sqrt6}}^2 = \\tfrac16 \\approx 0.167$. The shortcut agrees: $\\expval{Q} = Q_{22} = -1 = 4p - 2(1 - p)$ gives $p = \\tfrac16$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'After a shared result', prompt: 'An observable has eigenvalue $5$ on both $\\ket{1}$ and $\\ket{2}$, and eigenvalue $-1$ on $\\ket{3}$. The state is $\\tfrac13\\big(\\ket{1} + 2\\ket{2} + 2i\\ket{3}\\big)$, and a measurement gives $5$. What is the component of the new state along $\\ket{2}$?', answer: 0.89443, hints: ['Keep the components along $\\ket{1}$ and $\\ket{2}$, drop the one along $\\ket{3}$, then normalize.'], solution: 'The result $5$ projects the state onto the span of $\\ket{1}$ and $\\ket{2}$, leaving $\\tfrac13\\big(\\ket{1} + 2\\ket{2}\\big)$, whose squared length $\\tfrac59$ is $P(5)$. Normalizing gives $\\tfrac{1}{\\sqrt5}\\big(\\ket{1} + 2\\ket{2}\\big)$, so the component along $\\ket{2}$ is $\\tfrac{2}{\\sqrt5} \\approx 0.894$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Order matters', prompt: 'An observable $Q$ has eigenkets $\\ket{q_1}$ and $\\ket{q_2}$, and a second observable $R$ has eigenkets $\\ket{r_1} = \\tfrac{1}{\\sqrt5}\\big(2\\ket{q_1} + i\\ket{q_2}\\big)$ and $\\ket{r_2} = \\tfrac{1}{\\sqrt5}\\big(\\ket{q_1} - 2i\\ket{q_2}\\big)$. A system is prepared in $\\ket{\\psi} = 0.6\\ket{q_1} + 0.8\\ket{q_2}$. First $R$ is measured, then $Q$ immediately after. What is the probability that the two results are $r_1$ and then $q_1$?', answer: 0.3328, hints: ['First find $P(r_1) = \\abs{\\braket{r_1}{\\psi}}^2$. The bra $\\bra{r_1}$ carries $-i$ in front of $\\bra{q_2}$.', 'After the result $r_1$, the state is $\\ket{r_1}$, so the second factor is $\\abs{\\braket{q_1}{r_1}}^2$.'], solution: '$\\braket{r_1}{\\psi} = \\tfrac{1}{\\sqrt5}\\big(2(0.6) + (-i)(0.8)\\big) = \\tfrac{1}{\\sqrt5}(1.2 - 0.8i)$, so $P(r_1) = \\tfrac{1.44 + 0.64}{5} = 0.416$. The state is then $\\ket{r_1}$, and $\\abs{\\braket{q_1}{r_1}}^2 = \\tfrac45$. The sequence $r_1$, then $q_1$, has probability $0.416 \\times 0.8 = 0.3328$. In the other order, $Q$ gives $q_1$ with probability $0.6^2 = 0.36$ and leaves $\\ket{q_1}$, and then $R$ gives $r_1$ with probability $\\abs{\\braket{r_1}{q_1}}^2 = \\tfrac45$: the sequence $q_1$, then $r_1$, has probability $0.288$. For observables without shared eigenkets, the order of the measurements changes the odds.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Timing a measurement', prompt: 'A particle in the well starts in $\\ket{\\Psi(0)} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1} + \\ket{2}\\big)$ and evolves freely. At time $t$ the observable $\\op{D}$ of the second worked example is measured. Find the earliest time at which the result $+1$ has probability $\\tfrac14$. Give $t$ in units of $\\hbar/E_1$.', answer: 0.69813, hints: ['$\\ket{\\Psi(t)} = \\tfrac{1}{\\sqrt2}\\big(e^{-iE_1t/\\hbar}\\ket{1} + e^{-iE_2t/\\hbar}\\ket{2}\\big)$, with $E_2 = 4E_1$ (Lesson 2.4).', 'Show that $P(+1) = \\abs{\\braket{L}{\\Psi(t)}}^2 = \\tfrac12\\big(1 + \\cos(3E_1t/\\hbar)\\big)$.'], solution: '$\\braket{L}{\\Psi(t)} = \\tfrac12\\big(e^{-iE_1t/\\hbar} + e^{-iE_2t/\\hbar}\\big)$, so $P(+1) = \\tfrac14\\big(2 + 2\\cos\\omega t\\big) = \\tfrac12(1 + \\cos\\omega t)$ with $\\omega = (E_2 - E_1)/\\hbar = 3E_1/\\hbar$. Setting $P = \\tfrac14$ gives $\\cos\\omega t = -\\tfrac12$, whose smallest positive solution is $\\omega t = \\tfrac{2\\pi}{3}$. So $t = \\dfrac{2\\pi}{3}\\cdot\\dfrac{\\hbar}{3E_1} = \\dfrac{2\\pi}{9}\\,\\dfrac{\\hbar}{E_1} \\approx 0.698\\,\\hbar/E_1$. The state starts fully left-leaning, $P(+1) = 1$, and its sloshing toward the right lowers the odds of the result $+1$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Spread from the rules', prompt: 'Using only the measurement rules and the spectral theorem: (a) show that the average of the squared results is $\\sum_n q_n^2 P(q_n) = \\mel{\\psi}{\\op{Q}^2}{\\psi}$; (b) deduce that $\\sigma_Q^2 = \\sum_n (q_n - \\expval{Q})^2 P(q_n)$; (c) explain why $\\sigma_Q = 0$ forces the state to lie entirely among the eigenkets of a single eigenvalue, in agreement with Lesson 3.4.', hints: ['(a) Repeat the lecture’s argument with $\\op{Q}^2 = \\sum_n q_n^2\\ket{q_n}\\bra{q_n}$ from Lesson 3.5.', '(b) Expand $(q_n - \\expval{Q})^2$ and use $\\sum_n P(q_n) = 1$.'], solution: '(a) $\\sum_n q_n^2\\,\\abs{\\braket{q_n}{\\psi}}^2 = \\bra{\\psi}\\Big(\\sum_n q_n^2\\ket{q_n}\\bra{q_n}\\Big)\\ket{\\psi} = \\mel{\\psi}{\\op{Q}^2}{\\psi}$, because a function of $\\op{Q}$ acts eigenvalue by eigenvalue. (b) $\\sum_n (q_n - \\expval{Q})^2 P(q_n) = \\sum_n q_n^2P(q_n) - 2\\expval{Q}\\sum_n q_nP(q_n) + \\expval{Q}^2\\sum_n P(q_n) = \\expval{Q^2} - 2\\expval{Q}^2 + \\expval{Q}^2 = \\expval{Q^2} - \\expval{Q}^2 = \\sigma_Q^2$. (c) Every term of this sum is non-negative, so $\\sigma_Q = 0$ requires $P(q_n) = 0$ for every $q_n \\ne \\expval{Q}$. All of the state then lies among the eigenkets of the single eigenvalue $\\expval{Q}$, which makes it an eigenstate: the conclusion of Lesson 3.4, reached through the statistics of results.' }
    ],
    keyIdeas: [
      'A measurement of $Q$ returns an eigenvalue $q_n$ of $\\op{Q}$, with probability $\\abs{\\braket{q_n}{\\psi}}^2$; for an eigenvalue with several eigenkets, add over all of them.',
      'Right after the result $q_n$, the state is the eigenket $\\ket{q_n}$ (or the normalized projection onto the eigenkets of a shared eigenvalue), so an immediate repeat gives the same result.',
      'Completeness makes the probabilities add to one, and the spectral theorem makes their average equal $\\expval{Q} = \\mel{\\psi}{\\op{Q}}{\\psi}$.',
      'The rules describe many identically prepared systems; one measurement gives one eigenvalue at random.',
      'Measuring an observable that shares no eigenkets with $Q$ destroys the certainty of $Q$: such observables are incompatible, and the order of measurements matters.'
    ],
    equations: [
      { label: 'Probability of a result', tex: 'P(q_n) = \\abs{\\braket{q_n}{\\psi}}^2' },
      { label: 'After the result', tex: '\\ket{\\psi} \\;\\longrightarrow\\; \\ket{q_n}' },
      { label: 'Probabilities add to one', tex: '\\sum_n \\abs{\\braket{q_n}{\\psi}}^2 = \\braket{\\psi}{\\psi} = 1' },
      { label: 'Average result', tex: '\\sum_n q_n\\,\\abs{\\braket{q_n}{\\psi}}^2 = \\mel{\\psi}{\\op{Q}}{\\psi}' }
    ],
    terms: [
      { term: 'Generalized statistical interpretation', def: 'The rules connecting the formalism to experiment: results are eigenvalues, probabilities are squared components, and the state collapses to the eigenket found.' },
      { term: 'Collapse', def: 'The replacement of the state, right after a measurement, by the eigenket of the result (or by the normalized projection onto the eigenkets of a shared eigenvalue).' },
      { term: 'Ensemble', def: 'A large collection of systems prepared in the same state. Probabilities and expectation values describe measurements on an ensemble.' },
      { term: 'Incompatible observables', def: 'Observables without a complete set of shared eigenkets. Measuring one disturbs the statistics of the other.' }
    ],
    further: [
      'What collapse is, physically, is still debated; the rules above are not. Unit 8 takes up the measurement problem and decoherence.'
    ]
  });
})();
