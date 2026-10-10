/* Part I · Unit M6 (calculus in three dimensions) and Part II · Unit P (the physics background).
   Lessons M6.1, M6.2, P.1, P.2, P.3. Canvas scenes draw in the 1280 × 720 stage; motion is a pure function of s. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers ----------
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const RAMP = ['#0A0A0B', '#2B1544', '#61309A', '#A96BDB', '#E9DAF8']; // single-hue purple ramp for densities
  function ramp(t) {
    const s = RAMP.map(hex), x = Math.max(0, Math.min(1, t)) * (s.length - 1), k = Math.min(s.length - 2, Math.floor(x)), f = x - k;
    return 'rgb(' + [0, 1, 2].map(i => Math.round(s[k][i] + (s[k + 1][i] - s[k][i]) * f)).join(',') + ')';
  }
  // the hill e^(-r^2) on the slice z = 0, as filled contour bands at f = 0.1, 0.2, ..., 0.9
  function hillBands(g, F, a) {
    const u = F.X(1) - F.X(0);
    for (let k = 1; k <= 9; k++) g.circle(F.X(0), F.Y(0), Math.sqrt(-Math.log(k / 10)) * u, { fill: ramp(0.12 + 0.82 * (k - 0.5) / 9), alpha: a });
    for (let k = 1; k <= 9; k++) g.circle(F.X(0), F.Y(0), Math.sqrt(-Math.log(k / 10)) * u, { color: '#8B8B93', width: 1, alpha: 0.45 * a });
  }
  // 3D projection (z up), as in the edition-1 unit 4 scenes. Returns screen [x, y, depth toward the viewer].
  function proj(yaw, pitch, cx, cy, S) {
    const a = Math.cos(yaw), b = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const X = x * a - y * b, Y = x * b + y * a; return [cx + Y * S, cy - (z * cp - X * sp) * S, X * cp + z * sp]; };
  }
  const seg3 = (g, pr, p, q, o) => { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); g.line(A[0], A[1], B[0], B[1], o); };
  const quad3 = (g, pr, pts, o) => g.poly(pts.map(p => { const v = pr(p[0], p[1], p[2]); return [v[0], v[1]]; }), Object.assign({ close: true }, o));
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);

  // ======================================================================
  // M6.1 Fields, gradients, and the Laplacian
  // ======================================================================
  QM.lesson({
    id: 'm6l1',
    title: 'Fields, gradients, and the Laplacian',
    hook: 'Functions of three variables, how they change, and the operator at the heart of the three-dimensional Schrödinger equation.',
    objectives: [
      'Compute the partial derivatives and the gradient $\\nabla f$ of a function of $x$, $y$, and $z$, and use $\\nabla f \\cdot \\vu u$ for the rate of change in any direction.',
      'Compute the Laplacian $\\nabla^2 f$ and explain it as a comparison between a point and the average of its neighbors.',
      'Set up a triple integral over space, use it to normalize a three-dimensional wave function, and turn $|\\psi|^2\\,\\dd^3 r$ into a probability.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M6.1', title: 'Fields, gradients, and the Laplacian', sub: 'How functions of three variables change, and how to integrate them over space' },
        say: ['Atoms are three-dimensional, so their wave functions depend on three coordinates at once.', 'This lesson builds the calculus for that: derivatives in three directions, and integrals over all of space.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Functions of three variables, called fields', 'Partial derivatives, one direction at a time', 'The gradient, an arrow that points the steepest way uphill', 'The Laplacian, a sum of three second derivatives', 'Integrals over space, and probability in a small box'] },
        say: ['Here is the plan.', 'First, functions that give a number at every point in space.', 'Then their derivatives, one direction at a time.', 'Those derivatives combine into an arrow called the gradient.', 'Second derivatives combine into the Laplacian.', 'And integrals over space give probabilities in three dimensions.'],
        hold: 1
      },
      {
        section: 'Fields',
        show: {
          type: 'canvas', title: 'A number at every point in space',
          draw(g, s) {
            const c = g.c, F = g.frame(180, 160, 430, 430, [-2, 2], [-2, 2]);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 2, 0.8);
            if (a1 > 0) hillBands(g, F, a1);
            g.rect(F.x, F.y, F.w, F.h, { color: c.axis, width: 1.5, alpha: a0 });
            g.line(F.X(0), F.y, F.X(0), F.y + F.h, { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            g.text('x', F.x + F.w - 14, F.Y(0) - 16, { font: 'mono', size: 20, color: c.fg2, alpha: a0 });
            g.text('y', F.X(0) + 14, F.y + 18, { font: 'mono', size: 20, color: c.fg2, alpha: a0 });
            [-2, 2].forEach(v => g.text(String(v).replace('-', '−'), F.X(v), F.y + F.h + 20, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 }));
            g.dot(F.X(0.9), F.Y(0.5), { r: 9, color: c.gold, alpha: a0 });
            g.tex('map', '(x,\\, y,\\, z) \\;\\longmapsto\\; f(x,\\, y,\\, z)', 935, 240, { size: 34, alpha: a0 });
            const a2 = g.alpha(s, 2);
            g.md('slice', 'The slice $z = 0$, shaded by the value of $f$', F.X(0), 648, { size: 22, color: c.fg2, alpha: a2 });
            if (a2 > 0) {
              for (let k = 0; k < 10; k++) g.rect(735 + k * 40, 560, 38, 22, { fill: k === 0 ? '#0A0A0B' : ramp(0.12 + 0.82 * (k - 0.5) / 9), alpha: a2 });
              g.rect(735, 560, 398, 22, { color: c.axis, width: 1, alpha: a2 });
              g.text('f = 0', 735, 600, { font: 'mono', size: 16, color: c.fg3, alpha: a2 });
              g.text('f = 1', 1133, 600, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            g.tex('fdef', 'f(x, y, z) = e^{-(x^2 + y^2 + z^2)} = e^{-r^2}', 935, 345, { size: 32, alpha: a3 });
            g.md('rdef', '$r$ is the distance from the origin: $\\;r^2 = x^2 + y^2 + z^2$', 935, 405, { size: 23, color: c.fg2, alpha: a3 });
            g.tex('pv', 'f(0.9,\\, 0.5,\\, 0) = e^{-1.06} \\approx 0.35', 935, 480, { size: 28, color: c.gold, alpha: g.alpha(s, 4) });
          }
        },
        say: ['A function of three variables takes a point in space, with coordinates x, y, and z, and returns one number.', 'The temperature in a room is an example. A quantity with a value at every point is called a field.', 'We draw it in slices. Here is the plane z equals zero, shaded by the value of f.', 'Our running example is f equals e to the minus r squared, where r is the distance from the origin.', 'It is one at the origin and fades in every direction. At the gold point it is about zero point three five.'],
        hold: 0.5
      },
      {
        section: 'Partial derivatives',
        show: {
          type: 'eq', title: 'Partial derivatives: one direction at a time',
          lines: [
            { tex: '\\pdv{f}{x} = \\lim_{h \\to 0}\\frac{f(x + h,\\, y,\\, z) - f(x,\\, y,\\, z)}{h}', at: 1, note: 'only $x$ moves; $y$ and $z$ stay fixed' },
            { tex: '\\pdv{}{x}\\,e^{-(x^2 + y^2 + z^2)} = e^{-(x^2 + y^2 + z^2)}\\cdot\\pdv{}{x}\\Big[-(x^2 + y^2 + z^2)\\Big]', at: 2, note: 'chain rule' },
            { tex: '= e^{-(x^2 + y^2 + z^2)}\\cdot(-2x)', at: 3, note: '$y^2$ and $z^2$ are constants here' },
            { tex: '\\pdv{f}{x} = -2x\\,f, \\qquad \\pdv{f}{y} = -2y\\,f, \\qquad \\pdv{f}{z} = -2z\\,f', at: 4, box: true }
          ]
        },
        say: ['Recall partial derivatives from Lesson M4.5.', 'The partial derivative with respect to x, written with a curly d, asks how f changes when only x moves. The other coordinates stay fixed.', 'For our Gaussian, use the chain rule: the same exponential, times the derivative of its exponent.', 'Only x moves, so y squared and z squared act as constants. The derivative of the exponent is just minus two x.', 'So the x derivative is minus two x times f. The same steps give minus two y f, and minus two z f.'],
        hold: 0.5,
        ask: { q: 'For $f = e^{-(x^2+y^2+z^2)}$, what is $\\partial f/\\partial y$ at the point $(1, 0, 0)$?', choices: ['$-2/e$', '$0$', '$2/e$', '$-2e$'], answer: 1, explain: 'There $y = 0$, so $\\partial f/\\partial y = -2y\\,f = 0$. A small step in the $y$ direction from $(1, 0, 0)$ runs along the contour circle around the hill, not down it, so to first order $f$ does not change. Only $\\partial f/\\partial x = -2/e$ is nonzero there.' }
      },
      {
        section: 'The gradient',
        show: {
          type: 'eq', title: 'The gradient collects the three slopes',
          lines: [
            { tex: '\\nabla f = \\Big(\\pdv{f}{x},\\; \\pdv{f}{y},\\; \\pdv{f}{z}\\Big)', at: 1, box: true, note: '$\\nabla$ is read del' },
            { tex: '\\nabla e^{-r^2} = (-2x\\,f,\\; -2y\\,f,\\; -2z\\,f)', at: 2 },
            { tex: '= -2f\\,(x,\\, y,\\, z) = -2f\\,\\vb r', at: 3, note: '$\\vb r = (x, y, z)$ is the arrow from the origin to the point' }
          ]
        },
        say: ['At each point we now have three partial derivatives, so make them the components of one vector.', 'This vector is the gradient, written with an upside-down triangle read del: del f.', 'For the Gaussian, the components are minus two x f, minus two y f, and minus two z f.', 'That is minus two f times the position vector r, the arrow from the origin to the point. So the gradient points straight back toward the origin.'],
        hold: 0.5
      },
      {
        show: { type: 'sim', title: 'Gradient arrows on the slice', sim: 'm6pField', config: { fn: 'gauss', arrows: true, cuts: false, tour: true }, cues: { 3: { ring: Math.SQRT1_2 } }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Here are gradient arrows on the slice, in blue. The gold probe slides through the center, carrying its own arrow.', 'Every arrow points uphill, toward the top of the hill.', 'The length of an arrow is the steepness. The hill is flat at the top and nearly flat far out, so the arrows are short there.', 'The steepest ground is the gold circle in between, at one over root two from the center.', 'And the arrows cross the contour circles at right angles, because f does not change along a contour.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Why the gradient points the steepest way',
          lines: [
            { tex: 'f(x + s\\,u_x,\\; y + s\\,u_y,\\; z + s\\,u_z)', at: 0, note: 'walk a distance $s$ along a unit vector $\\vu u$' },
            { tex: '\\dv{f}{s}\\Big|_{s=0} = \\pdv{f}{x}\\,u_x + \\pdv{f}{y}\\,u_y + \\pdv{f}{z}\\,u_z', at: 1, note: 'chain rule: one term for each coordinate that changes' },
            { tex: '= \\nabla f\\cdot\\vu u = |\\nabla f|\\,\\cos\\theta', at: 2, note: 'the dot product of Lesson M3.1; $\\theta$ is the angle between $\\vu u$ and $\\nabla f$' },
            { tex: '\\text{largest when } \\theta = 0, \\qquad \\text{zero when } \\theta = 90^\\circ', at: 3, box: true }
          ]
        },
        say: ['Why steepest? Walk a distance s along a unit vector u, so that all three coordinates change at once.', 'By the chain rule, the rate of change of f has three terms: each partial derivative times the matching component of u.', 'That sum is the dot product of the gradient with u. By Lesson M3.1, it is the length of the gradient times the cosine of the angle between them.', 'The cosine is largest along the gradient and zero along a contour. In words: the gradient points the steepest way uphill, and its length is that slope.'],
        hold: 1.2
      },
      {
        section: 'The Laplacian',
        show: {
          type: 'eq', title: 'The Laplacian: three second derivatives, added',
          lines: [
            { tex: '\\nabla^2 f = \\pdv{^2 f}{x^2} + \\pdv{^2 f}{y^2} + \\pdv{^2 f}{z^2}', at: 1, box: true, note: 'read del squared $f$' },
            { tex: 'f(x \\pm h) = f(x) \\pm h\\,f\'(x) + \\tfrac12 h^2 f\'\'(x) + \\cdots', at: 2, note: 'Taylor series, one small step to each side' },
            { tex: 'f(x + h) + f(x - h) - 2f(x) = h^2 f\'\'(x) + \\cdots', at: 3, note: 'add the two: the first-derivative terms cancel' },
            { tex: '\\tfrac12\\big[f(x + h) + f(x - h)\\big] - f(x) \\approx \\tfrac12 h^2 f\'\'(x)', at: 4, note: 'average of the two neighbors, minus the center' }
          ]
        },
        say: ['Now second derivatives.', 'The Laplacian adds the second derivatives in x, y, and z. It is written del squared f.', 'What does a second derivative measure? In one dimension, expand f one small step h to each side.', 'Add the two expansions. The first-derivative terms cancel, leaving h squared times f double prime.', 'Halve it. In words: the second derivative compares a point with the average of its two neighbors.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Above or below the neighbors',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 180, 640, 350, [-2.6, 2.6], [-0.12, 1.12]), f = x => Math.exp(-x * x), h = 0.55;
            g.grid(F, { yticks: [0, 1], xticks: [-2, -1, 0, 1, 2] });
            g.fn(F, f, { color: c.purple, width: 3 });
            g.tex('fl', 'f(x) = e^{-x^2}', F.X(-1.4), F.Y(0.62), { size: 26, color: c.purple, anchor: 'e' });
            let xc = 0;
            if (s.cue === 2) xc = 1.55 * g.U.easeInOut((s.T - s.cues[2] - 0.3) / 2.2);
            if (s.cue >= 3) xc = 1.55;
            const yl = f(xc - h), yr = f(xc + h), avg = 0.5 * (yl + yr), yc = f(xc), above = yc > avg;
            g.line(F.X(xc - h), F.Y(yl), F.X(xc + h), F.Y(yr), { color: c.fg2, width: 2 });
            g.line(F.X(xc), F.Y(yc), F.X(xc), F.Y(avg), { color: above ? c.coral : c.teal, width: 4 });
            g.dot(F.X(xc - h), F.Y(yl), { r: 8, color: c.fg });
            g.dot(F.X(xc + h), F.Y(yr), { r: 8, color: c.fg });
            g.dot(F.X(xc), F.Y(avg), { r: 7, color: c.gold });
            g.dot(F.X(xc), F.Y(yc), { r: 9, color: c.purple });
            const done = s.cue !== 2 || s.T - s.cues[2] > 2.6;
            if (s.cue >= 1 && done) g.md('st', above ? 'center **above** the neighbors’ average: $f\'\' < 0$' : 'center **below** the neighbors’ average: $f\'\' > 0$', F.X(0), 600, { size: 25, color: above ? c.coral : c.teal });
            g.md('cap', 'white: two neighbors; gold: their average; purple: the center', F.X(0), 640, { size: 20, color: c.fg3, alpha: g.alpha(s, 0) });
            // six neighbors in three dimensions
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const cx = 1010, cy = 300, ax = [[-64, 37, 'x'], [64, 37, 'y'], [0, -74, 'z']];
              ax.forEach(([dx, dy, nm]) => {
                g.line(cx - dx, cy - dy, cx + dx, cy + dy, { color: c.fg3, width: 1.5, alpha: a3 });
                g.dot(cx + dx, cy + dy, { r: 7, color: c.fg, alpha: a3 }); g.dot(cx - dx, cy - dy, { r: 7, color: c.fg, alpha: a3 });
                g.text(nm, cx + 1.3 * dx + (nm === 'z' ? 14 : 0), cy + 1.3 * dy, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a3 });
              });
              g.dot(cx, cy, { r: 9, color: c.purple, alpha: a3 });
              g.tex('six', '\\nabla^2 f \\approx \\frac{6}{h^2}\\Big[\\,\\bar f_{\\text{six neighbors}} - f\\,\\Big]', 1010, 470, { size: 30, alpha: a3 });
            }
            g.md('iw', 'Negative where $f$ rises above its surroundings, positive where it dips below them.', 1010, 565, { size: 22, color: c.fg2, width: 380, alpha: g.alpha(s, 4) });
          }
        },
        say: ['On the hill: the white points are two neighbors, gold marks their average, and purple is the center.', 'At the top, the center sits above the average, so the second derivative is negative.', 'Out on the tail, the curve bends the other way. The center sits below the average, and the second derivative is positive.', 'In three dimensions a point has six neighbors, two along each axis, and the same algebra gives this formula.', 'In words: the Laplacian is negative where f rises above its surroundings, and positive where it dips below.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The Laplacian of the Gaussian, one term at a time',
          lines: [
            { tex: '\\pdv{f}{x} = -2x\\,f', at: 0, note: 'from before' },
            { tex: '\\pdv{^2 f}{x^2} = \\pdv{}{x}\\big(-2x\\,f\\big) = -2f + (-2x)\\,\\pdv{f}{x}', at: 1, note: 'product rule on $-2x$ times $f$' },
            { tex: '= -2f + (-2x)(-2x\\,f) = (4x^2 - 2)\\,f', at: 2, note: 'substitute $\\partial f/\\partial x = -2xf$' },
            { tex: '\\pdv{^2 f}{y^2} = (4y^2 - 2)\\,f, \\qquad \\pdv{^2 f}{z^2} = (4z^2 - 2)\\,f', at: 3, note: 'the same steps' },
            { tex: '\\nabla^2 f = (4x^2 + 4y^2 + 4z^2 - 6)\\,f = (4r^2 - 6)\\,f', at: 4, box: true }
          ]
        },
        say: ['Now compute it for the Gaussian, starting from the first derivative, minus two x f.', 'Differentiate again. Minus two x times f is a product, so the product rule gives two terms.', 'Substitute minus two x f for the derivative of f. The result is four x squared minus two, times f.', 'The y and z terms come out the same way.', 'Adding the three gives four r squared minus six, times f.'],
        hold: 1
      },
      {
        show: {
          type: 'plot', title: 'Where the Laplacian changes sign', x: [0, 3], y: [-7.6, 1.6], frame: { x: 150, y: 175, w: 900, h: 420 },
          xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3], yticks: [-6, -4, -2, 0, 1], xlabel: 'distance from the origin, r',
          curves: [
            { f: r => Math.exp(-r * r), color: 'purple', width: 3, at: 0, label: 'f = e^{-r^2}', labelX: 0.55, dy: -34, anchor: 'w' },
            { f: r => (4 * r * r - 6) * Math.exp(-r * r), color: 'gold', width: 3, at: 0, label: '\\nabla^2 f = (4r^2 - 6)\\,f', labelX: 0.42, labelY: -5.6, anchor: 'w', dx: 20 }
          ],
          points: [{ x: 0, y: -6, at: 1, color: 'gold' }, { x: Math.sqrt(1.5), y: 0, at: 2, color: 'fg' }],
          vlines: [{ x: Math.sqrt(1.5), at: 2, color: 'fg3', label: 'r = \\sqrt{3/2} \\approx 1.22' }],
          draw(g, s, F) {
            const c = g.c, x0 = Math.sqrt(1.5), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.rect(F.X(0), F.y, F.X(x0) - F.X(0), F.h, { fill: c.coral, alpha: 0.07 * a1 });
            g.rect(F.X(x0), F.y, F.X(3) - F.X(x0), F.h, { fill: c.teal, alpha: 0.07 * a2 });
            g.md('neg', 'negative: $f$ is above its neighbors', F.X(x0 / 2), F.Y(-7.05), { size: 21, color: c.coral, alpha: a1 });
            g.md('pos', 'positive: $f$ is below its neighbors', F.X((x0 + 3) / 2), F.Y(-7.05), { size: 21, color: c.teal, alpha: a2 });
          }
        },
        say: ['Here are both against r: f in purple, its Laplacian in gold.', 'Near the center the Laplacian is negative, because the hilltop rises above its surroundings. At the origin it is minus six.', 'It changes sign at r equals the square root of three halves, about one point two two. Beyond that it is small and positive.', 'In Lesson 4.1, this operator carries kinetic energy: the more a wave function bends, the more kinetic energy it has.'],
        hold: 0.5,
        ask: { q: 'For $f = x^2 - y^2$, what is $\\nabla^2 f$?', choices: ['$2$', '$0$', '$-2$', '$4x - 4y$'], answer: 1, explain: '$\\partial^2 f/\\partial x^2 = 2$, $\\partial^2 f/\\partial y^2 = -2$, and $\\partial^2 f/\\partial z^2 = 0$, so they add to zero. This saddle bends up along $x$ exactly as much as it bends down along $y$, so every point equals the average of its six neighbors, even though $f$ is far from constant.' }
      },
      {
        section: 'Integrals over space',
        show: {
          type: 'canvas', title: 'Adding up space, one small box at a time',
          draw(g, s) {
            const c = g.c, pr = proj(-0.66, 0.42, 380, 395, 62), a0 = g.alpha(s, 0, 0.7), a1 = g.alpha(s, 1);
            // grid on the three visible faces of the cube [-2, 2]^3
            for (let k = -2; k <= 2; k++) {
              const o = { color: k === -2 || k === 2 ? c.fg2 : c.axis, width: k === -2 || k === 2 ? 2 : 1.2, alpha: a0 };
              seg3(g, pr, [2, k, -2], [2, k, 2], o); seg3(g, pr, [2, -2, k], [2, 2, k], o);
              seg3(g, pr, [k, 2, -2], [k, 2, 2], o); seg3(g, pr, [-2, 2, k], [2, 2, k], o);
              seg3(g, pr, [k, -2, 2], [k, 2, 2], o); seg3(g, pr, [-2, k, 2], [2, k, 2], o);
            }
            // one small box at the near top corner, and the same box enlarged
            if (a1 > 0) {
              const box = (P, x0, x1, y0, y1, z0, z1, a) => {
                quad3(g, P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], { fill: c.purple, alpha: 0.55 * a });
                quad3(g, P, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], { fill: c.purple, alpha: 0.38 * a });
                quad3(g, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], { fill: c.purple, alpha: 0.75 * a });
                const E = [[[x1, y0, z0], [x1, y1, z0]], [[x1, y1, z0], [x1, y1, z1]], [[x1, y0, z0], [x1, y0, z1]], [[x0, y1, z0], [x1, y1, z0]], [[x0, y1, z0], [x0, y1, z1]], [[x0, y0, z1], [x1, y0, z1]], [[x0, y0, z1], [x0, y1, z1]], [[x1, y0, z1], [x1, y1, z1]], [[x0, y1, z1], [x1, y1, z1]]];
                E.forEach(e => seg3(g, P, e[0], e[1], { color: c.gold, width: 2.5, alpha: a }));
              };
              box(pr, 1, 2, 1, 2, 1, 2, a1);
              const pb = proj(-0.66, 0.42, 975, 300, 150);
              box(pb, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, a1);
              const from = pr(1.5, 1.5, 2), to = pb(-0.5, -0.2, 0.5);
              g.arrow(from[0] + 16, from[1] - 10, to[0] - 26, to[1] - 4, { color: c.fg3, width: 2, alpha: a1 });
              const lx = pb(0, 0.5, -0.5), ly = pb(0.5, 0, -0.5), lz = pb(-0.5, 0.5, 0);
              g.tex('dx', '\\dd x', lx[0] - 10, lx[1] + 34, { size: 28, color: c.gold, alpha: a1 });
              g.tex('dy', '\\dd y', ly[0] + 10, ly[1] + 34, { size: 28, color: c.gold, alpha: a1 });
              g.tex('dz', '\\dd z', lz[0] + 34, lz[1], { size: 28, color: c.gold, alpha: a1 });
              g.tex('vol', '\\dd^3 r = \\dd x\\,\\dd y\\,\\dd z', 975, 480, { size: 30, alpha: a1 });
            }
            g.tex('sum', '\\displaystyle\\iiint f\\,\\dd^3 r = \\lim_{\\text{tiny boxes}}\\;\\sum_{\\text{boxes}} f\\,\\Delta V', 975, 560, { size: 28, alpha: g.alpha(s, 2) });
            g.tex('prob', '\\dd P = |\\psi(\\vb r)|^2\\,\\dd^3 r', 975, 635, { size: 30, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['To add up a quantity over space, chop space into small boxes.', 'A box with edges d x, d y, and d z has volume d x d y d z, written d cubed r.', 'Add f times the volume over all the boxes. As the boxes shrink, the sum becomes a triple integral.', 'In quantum mechanics, the squared size of the wave function, psi, is a probability per volume. So the probability in a tiny box is that, times d cubed r.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'A triple integral that splits into three',
          lines: [
            { tex: '\\iiint e^{-(x^2 + y^2 + z^2)}\\,\\dd x\\,\\dd y\\,\\dd z', at: 0, note: 'each variable runs over the whole line' },
            { tex: 'e^{-(x^2 + y^2 + z^2)} = e^{-x^2}\\,e^{-y^2}\\,e^{-z^2}', at: 1, note: 'the exponential of a sum is a product' },
            { tex: '= \\int e^{-x^2}\\dd x \\int e^{-y^2}\\dd y \\int e^{-z^2}\\dd z', at: 2, note: 'each factor depends on one variable, so the integral splits' },
            { tex: '= \\sqrt\\pi\\cdot\\sqrt\\pi\\cdot\\sqrt\\pi = \\pi^{3/2}', at: 3, box: true, note: 'the Gaussian integral of Lesson M2.4' }
          ]
        },
        say: ['Here is a triple integral we will need: the Gaussian over all of space.', 'The exponential of a sum is a product of exponentials, one per coordinate.', 'Each factor depends on one variable, so the integral splits into three ordinary integrals.', 'Each is the Gaussian integral of Lesson M2.4, the square root of pi. Together they give pi to the three halves.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Normalizing a wave function in three dimensions',
          lines: [
            { tex: '\\iiint |\\psi|^2\\,\\dd^3 r = 1', at: 0, box: true, note: 'the particle is somewhere, with certainty' },
            { tex: '\\psi = A\\,e^{-(x^2 + y^2 + z^2)/2} \\quad\\Longrightarrow\\quad |\\psi|^2 = A^2\\,e^{-(x^2 + y^2 + z^2)}', at: 1, note: 'take $A$ real and positive' },
            { tex: 'A^2\\,\\pi^{3/2} = 1 \\quad\\Longrightarrow\\quad A = \\pi^{-3/4} \\approx 0.42', at: 2 },
            { tex: 'P(\\text{tiny box at the origin}) \\approx |\\psi(0)|^2\\,\\Delta V = \\pi^{-3/2}\\,\\Delta V', at: 3 }
          ]
        },
        say: ['A wave function is normalized when the integral of its squared size over all of space is one: the particle is somewhere.', 'Try psi equals A times e to the minus r squared over two. Squaring doubles the exponent and gives our Gaussian, times A squared.', 'So A squared times pi to the three halves equals one, and A is pi to the minus three quarters, about zero point four two.', 'Then the probability for a tiny box at the origin is about pi to the minus three halves, times its volume. In words: density times volume.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A partial derivative changes one coordinate and holds the others fixed.',
            'The gradient $\\nabla f$ collects the three partial derivatives. It points the steepest way uphill, and its length is that slope.',
            'The Laplacian $\\nabla^2 f$ adds the three second derivatives and compares $f$ with the average of its neighbors. For $e^{-r^2}$ it is $(4r^2 - 6)f$.',
            'Integrals over space add up small boxes $\\dd^3 r$. $|\\psi|^2\\,\\dd^3 r$ is the probability in a box, and normalization makes the total one.'
          ]
        },
        say: ['To recap.', 'A partial derivative changes one coordinate and holds the others fixed.', 'The gradient collects them into an arrow that points the steepest way uphill.', 'The Laplacian adds the three second derivatives and compares a point with its neighbors.', 'And integrals over small boxes turn a probability density into probabilities. Next lesson: describing space by a distance and two angles.']
      }
    ],
    explore: [
      {
        sim: 'm6pField', title: 'A field and its derivatives',
        config: { fn: 'gauss', probe: [0.6, 0.3] },
        intro: 'The square shows one slice, $z = \\text{const}$, of a function $f(x, y, z)$, shaded by its value, with contour lines between the bands. The gold probe carries the gradient arrow (its $x$ and $y$ parts; the $z$ part is in the readouts). On the right, the cuts show $f$ along the $x$ and $y$ directions through the probe, with a gold tangent line whose slope is the partial derivative. With **Neighbor check** on, $\\bar f_6$ is the average of $f$ at the six points a distance $h = 0.25$ away along $\\pm x$, $\\pm y$, and $\\pm z$; the readouts compare $\\bar f_6 - f$ with $h^2\\nabla^2 f/6$.',
        tasks: [
          'With the **Gaussian** and the slice at $z = 0$, drag the probe to $(0.5, 0)$. Predict $\\partial f/\\partial x$ and $\\partial f/\\partial y$ from $\\partial f/\\partial x = -2xf$ before you look. Then check the readouts and the slopes of the two tangent lines.',
          'Turn on **Gradient arrows on a grid**. Predict the distance from the center where the arrows are longest, then read $|\\nabla f|$ at $(0.5, 0)$, $(0.7, 0)$, and $(1, 0)$ to check.',
          'Still on the Gaussian, move the slice to $z = 1$. Predict how $\\partial f/\\partial z$ changes compared with $z = 0$ at the same $(x, y)$, then check it at the probe.',
          'Choose **Saddle**. Predict $\\nabla^2 f$ at any point, then check it. Turn on **Neighbor check** and explain why the average of the six neighbors equals the center value.',
          'Choose **Egg crate**. Compare $\\nabla^2 f$ with $f$ at three different probe positions. What number multiplies $f$ every time? Explain it from the second derivative of a cosine.'
        ]
      }
    ],
    examples: [
      {
        title: 'Warming up in a heated room',
        prompt: 'Near a heater, the temperature in a room is $T(x, y, z) = 20 + 3x - 2y + 0.5z^2$ degrees Celsius, with lengths in meters. At the point $(1, 2, 2)$, find the gradient, the fastest rate of warming and its direction, the rate of change if you walk along $\\vu u = (0.6, 0.8, 0)$, and the Laplacian.',
        steps: [
          '**Partial derivatives.** $\\partial T/\\partial x = 3$, $\\;\\partial T/\\partial y = -2$, $\\;\\partial T/\\partial z = z$. Each derivative treats the other two coordinates as constants.',
          '**Gradient at the point.** With $z = 2$: $\\nabla T = (3, -2, 2)$ degrees per meter.',
          '**Fastest rate.** $|\\nabla T| = \\sqrt{3^2 + 2^2 + 2^2} = \\sqrt{17} \\approx 4.12$ degrees per meter, the slope along the gradient itself.',
          '**Its direction.** Divide by the length: $\\nabla T/|\\nabla T| = (0.728, -0.485, 0.485)$, a unit vector.',
          '**Along $\\vu u$.** $\\nabla T\\cdot\\vu u = 3(0.6) + (-2)(0.8) + 2(0) = 1.8 - 1.6 = 0.2$ degrees per meter.',
          '**Check.** $0.2 \\le 4.12$, as it must be. The angle is $\\cos^{-1}(0.2/4.12) \\approx 87^\\circ$: this walk runs nearly along a surface of constant temperature.',
          '**Laplacian.** $\\partial^2 T/\\partial x^2 = 0$, $\\partial^2 T/\\partial y^2 = 0$, $\\partial^2 T/\\partial z^2 = 1$, so $\\nabla^2 T = 1$ degree per square meter: each point is slightly cooler than the average of its neighbors.'
        ],
        takeaway: 'The rate of change along any unit vector is $\\nabla f\\cdot\\vu u$. It can never exceed $|\\nabla f|$, and it vanishes for directions along a contour.'
      },
      {
        title: 'A squeezed cloud',
        prompt: 'A wave function is squeezed along $z$: $\\psi = A\\,e^{-(x^2 + y^2 + 4z^2)/2}$, in units where lengths are pure numbers. Find $A > 0$, the probability of finding the particle in a cube of side 0.1 centered at the origin, and $\\nabla^2\\psi$ at the origin.',
        steps: [
          '**Square it.** $|\\psi|^2 = A^2\\,e^{-x^2}\\,e^{-y^2}\\,e^{-4z^2}$, a product of one factor per coordinate.',
          '**Split the integral.** $\\iiint|\\psi|^2\\,\\dd^3 r = A^2\\int e^{-x^2}\\dd x\\int e^{-y^2}\\dd y\\int e^{-4z^2}\\dd z$.',
          '**Use Lesson M2.4.** $\\int e^{-ax^2}\\dd x = \\sqrt{\\pi/a}$, so the three factors are $\\sqrt\\pi$, $\\sqrt\\pi$, and $\\sqrt{\\pi/4} = \\sqrt\\pi/2$.',
          '**Normalize.** $A^2\\,\\pi^{3/2}/2 = 1$, so $A^2 = 2\\pi^{-3/2} \\approx 0.359$ and $A = \\sqrt2\\,\\pi^{-3/4} \\approx 0.599$.',
          '**Small box.** The cube is tiny compared with the cloud, so $P \\approx |\\psi(0)|^2\\,\\Delta V = 0.359 \\times (0.1)^3 = 3.6\\times10^{-4}$.',
          '**Laplacian, term by term.** $\\psi = A\\,e^{-x^2/2}e^{-y^2/2}e^{-2z^2}$. At the origin $\\partial^2\\psi/\\partial x^2 = -A$, $\\partial^2\\psi/\\partial y^2 = -A$, and $\\partial^2\\psi/\\partial z^2 = -4A$, because $\\dfrac{\\dd^2}{\\dd z^2}e^{-2z^2} = (16z^2 - 4)\\,e^{-2z^2}$.',
          '**Add.** $\\nabla^2\\psi(0) = -6A \\approx -3.6$. The squeezed direction bends four times as sharply and supplies two thirds of the total.'
        ],
        takeaway: 'When $|\\psi|^2$ is a product of one factor per coordinate, the triple integral is a product of three ordinary integrals.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'expr', tag: 'Partial derivative', prompt: 'For $f(x, y, z) = x^3 y - 2yz^2$, find $\\partial f/\\partial y$. Enter it in terms of `x` and `z`.', answer: 'x^3 - 2*z^2', vars: { x: [0.3, 2], z: [0.3, 2] }, placeholder: 'x^3 - ...', hints: ['Treat $x$ and $z$ as constants. Each term is a constant times $y$.'], solution: 'Both terms are linear in $y$: $\\partial(x^3y)/\\partial y = x^3$ and $\\partial(-2yz^2)/\\partial y = -2z^2$. So $\\partial f/\\partial y = x^3 - 2z^2$. Check at $(1, 5, 1)$: changing $y$ by a small $\\delta$ changes $f$ by $(1 - 2)\\delta = -\\delta$, and the formula gives $-1$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Gradient', prompt: 'For $f = x^2 + 3y^2 + z$, find the length $|\\nabla f|$ at the point $(1, -1, 4)$.', answer: 6.4031, tol: 0.005, hints: ['$\\nabla f = (2x, 6y, 1)$.'], solution: '$\\nabla f = (2x, 6y, 1) = (2, -6, 1)$ at the point, so $|\\nabla f| = \\sqrt{4 + 36 + 1} = \\sqrt{41} \\approx 6.40$. This is the steepest rate of increase of $f$ at that point.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Laplacian', prompt: 'Compute $\\nabla^2(x^2 y + z^4)$ at the point $(2, 3, 1)$.', answer: 18, tol: 0.001, hints: ['$\\partial^2(x^2y)/\\partial x^2 = 2y$, and nothing else in the first term survives two derivatives in one variable.', 'For $z^4$, the second derivative is $12z^2$.'], solution: 'Second derivatives: in $x$, $2y$; in $y$, $0$ (the first term is linear in $y$); in $z$, $12z^2$. So $\\nabla^2 f = 2y + 12z^2 = 6 + 12 = 18$ at $(2, 3, 1)$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Downhill', prompt: 'For $f = e^{-(x^2+y^2+z^2)}$, in which direction does $f$ decrease fastest at the point $(0, 2, 0)$?', choices: ['$+y$, away from the origin', '$-y$, toward the origin', '$+x$', 'None: the gradient is zero there'], answer: 0, why: ['Right. $\\nabla f = -2f\\,\\vb r$ points toward the origin, so the steepest decrease, along $-\\nabla f$, points away from it.', 'That is the direction of the gradient, the steepest increase.', 'Along $x$ the rate of change is $\\partial f/\\partial x = -2xf = 0$ at this point.', 'The gradient is $(0, -4e^{-4}, 0)$, small but not zero.'], hints: ['The fastest decrease is along $-\\nabla f$.'], solution: 'At $(0, 2, 0)$, $\\nabla f = -2f\\,(0, 2, 0) = (0, -4e^{-4}, 0)$, which points toward the origin, uphill. The fastest decrease is the opposite direction, $-\\nabla f$, along $+y$: straight away from the top of the hill.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Directional derivative', prompt: 'For $f = xyz$, find the rate of change of $f$ at $(1, 2, 3)$ in the direction of the vector $(2, 1, 2)$. (First make it a unit vector.)', answer: 6.3333, tol: 0.005, hints: ['$\\nabla f = (yz, xz, xy)$.', 'The vector $(2, 1, 2)$ has length 3, so $\\vu u = (2, 1, 2)/3$.'], solution: '$\\nabla f = (yz, xz, xy) = (6, 3, 2)$ at the point. The unit vector is $\\vu u = (2, 1, 2)/3$. So $\\nabla f\\cdot\\vu u = (12 + 3 + 4)/3 = 19/3 \\approx 6.33$. Check: $|\\nabla f| = 7$, and $6.33 < 7$, as it must be.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'A wider hill', prompt: 'For $g = e^{-a(x^2 + y^2 + z^2)}$ with $a > 0$, compute $\\nabla^2 g$ and enter the ratio $\\nabla^2 g / g$ in terms of `a` and `r`, where $r^2 = x^2 + y^2 + z^2$.', answer: '4*a^2*r^2 - 6*a', vars: { a: [0.3, 3], r: [0.2, 2.5] }, placeholder: '4*a^2*r^2 - ...', hints: ['First, $\\partial g/\\partial x = -2ax\\,g$.', 'Product rule: $\\partial^2 g/\\partial x^2 = -2a\\,g + (-2ax)^2 g = (4a^2x^2 - 2a)\\,g$.'], solution: '$\\partial g/\\partial x = -2ax\\,g$, and by the product rule $\\partial^2 g/\\partial x^2 = -2ag + (-2ax)(-2ax\\,g) = (4a^2x^2 - 2a)\\,g$. The $y$ and $z$ terms are the same with $y$ and $z$. Adding, $\\nabla^2 g = (4a^2r^2 - 6a)\\,g$. With $a = 1$ this is the lecture result $(4r^2 - 6)f$. The sign changes at $r = \\sqrt{3/(2a)}$, so a narrower hill (larger $a$) changes sign closer in.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Normalization', prompt: 'Find the positive constant $A$ that normalizes $\\psi = A\\,e^{-(x^2 + y^2 + z^2)}$ over all of space.', answer: 0.71271, tol: 0.005, hints: ['$|\\psi|^2 = A^2 e^{-2x^2}e^{-2y^2}e^{-2z^2}$.', 'Each factor integrates to $\\sqrt{\\pi/2}$.'], solution: '$\\iiint|\\psi|^2\\,\\dd^3 r = A^2\\big(\\sqrt{\\pi/2}\\big)^3 = A^2(\\pi/2)^{3/2} = 1$, so $A = (2/\\pi)^{3/4} \\approx 0.713$. It is larger than the lecture value $0.424$ because this $\\psi$ is narrower, so it needs more height to hold the same total probability.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Probability in a cube', prompt: 'A particle has the normalized wave function $\\psi = \\pi^{-3/4}e^{-(x^2 + y^2 + z^2)/2}$ from the lecture. Find the probability that it lies inside the cube $-1 \\le x, y, z \\le 1$. Use $\\int_{-1}^{1} e^{-x^2}\\dd x = 1.4936$.', answer: 0.59844, tol: 0.005, hints: ['$|\\psi|^2 = \\pi^{-3/2}e^{-x^2}e^{-y^2}e^{-z^2}$, and the limits of the cube are constants, so the integral splits.', 'Each factor is $1.4936/\\sqrt\\pi$.'], solution: 'Because $|\\psi|^2$ is a product and the cube has constant limits, $P = \\pi^{-3/2}\\Big(\\int_{-1}^{1}e^{-x^2}\\dd x\\Big)^3 = \\Big(\\dfrac{1.4936}{\\sqrt\\pi}\\Big)^3 = (0.8427)^3 = 0.598$. Each coordinate separately lies in $[-1, 1]$ with probability 0.84, and the three are independent, so the probabilities multiply. A sphere of the same width would hold less, since the cube includes its corners.' },
      { id: 'p9', level: 3, type: 'open', tag: 'A product rule', prompt: 'Show that $\\nabla^2(fg) = g\\,\\nabla^2 f + f\\,\\nabla^2 g + 2\\,\\nabla f\\cdot\\nabla g$. Then use it to find $\\nabla^2\\big(x\\,e^{-r^2}\\big)$.', hints: ['Apply the one-variable product rule twice: $(fg)\'\' = f\'\'g + 2f\'g\' + fg\'\'$ for each of $x$, $y$, $z$, then add.', 'Take $f = x$ and $g = e^{-r^2}$: $\\nabla^2 x = 0$, $\\nabla x = (1, 0, 0)$, and the lecture gives $\\nabla g$ and $\\nabla^2 g$.'], solution: 'For one variable, $\\dfrac{\\partial^2(fg)}{\\partial x^2} = f_{xx}g + 2f_xg_x + fg_{xx}$. Adding the same expressions for $y$ and $z$ gives $\\nabla^2(fg) = g\\nabla^2 f + 2(f_xg_x + f_yg_y + f_zg_z) + f\\nabla^2 g = g\\nabla^2 f + f\\nabla^2 g + 2\\nabla f\\cdot\\nabla g$. Now take $f = x$ and $g = e^{-r^2}$. Then $\\nabla^2 x = 0$, $\\nabla^2 g = (4r^2 - 6)g$, and $\\nabla x\\cdot\\nabla g = (1, 0, 0)\\cdot(-2xg, -2yg, -2zg) = -2xg$. So $\\nabla^2(xe^{-r^2}) = x(4r^2 - 6)g - 4xg = x\\,(4r^2 - 10)\\,e^{-r^2}$. Check at $(0.3, 0.4, 0.5)$ with neighbors a thousandth apart: the six-neighbor formula and this result both give $-1.456$.' }
    ],
    keyIdeas: [
      'A field $f(x, y, z)$ assigns a number to every point; the partial derivative $\\partial f/\\partial x$ changes $x$ alone, holding $y$ and $z$ fixed.',
      'The gradient $\\nabla f = (\\partial_x f, \\partial_y f, \\partial_z f)$ points the steepest way uphill. The rate of change along a unit vector $\\vu u$ is $\\nabla f\\cdot\\vu u$, which is zero along contours.',
      'The Laplacian $\\nabla^2 f = \\partial_x^2 f + \\partial_y^2 f + \\partial_z^2 f$ measures how a point compares with the average of its neighbors: negative at peaks, positive in dips.',
      'Integrals over space add up small boxes of volume $\\dd^3 r = \\dd x\\,\\dd y\\,\\dd z$. A normalized wave function has $\\iiint|\\psi|^2\\,\\dd^3 r = 1$, and $|\\psi|^2\\,\\dd^3 r$ is the probability in a small box.'
    ],
    equations: [
      { label: 'Gradient', tex: '\\nabla f = \\Big(\\pdv{f}{x},\\; \\pdv{f}{y},\\; \\pdv{f}{z}\\Big)' },
      { label: 'Rate of change along a unit vector', tex: '\\dv{f}{s} = \\nabla f\\cdot\\vu u = |\\nabla f|\\cos\\theta' },
      { label: 'Laplacian', tex: '\\nabla^2 f = \\pdv{^2 f}{x^2} + \\pdv{^2 f}{y^2} + \\pdv{^2 f}{z^2}' },
      { label: 'The Gaussian hill', tex: '\\nabla e^{-r^2} = -2\\vb r\\,e^{-r^2}, \\qquad \\nabla^2 e^{-r^2} = (4r^2 - 6)\\,e^{-r^2}' },
      { label: 'Normalization in 3D', tex: '\\iiint |\\psi|^2\\,\\dd^3 r = 1, \\qquad \\dd^3 r = \\dd x\\,\\dd y\\,\\dd z' }
    ],
    terms: [
      { term: 'Field', def: 'A function that assigns a number (or a vector) to every point in space, such as a temperature $T(x, y, z)$.' },
      { term: 'Partial derivative', def: 'The rate of change of a function of several variables when only one variable changes and the others are held fixed.' },
      { term: 'Gradient', def: 'The vector $\\nabla f$ of the three partial derivatives. It points the steepest way uphill, and its length is that slope.' },
      { term: 'Directional derivative', def: 'The rate of change of $f$ along a unit vector $\\vu u$, equal to $\\nabla f\\cdot\\vu u$.' },
      { term: 'Laplacian', def: 'The operator $\\nabla^2 = \\partial_x^2 + \\partial_y^2 + \\partial_z^2$, read del squared. It compares a point with the average of its neighbors.' },
      { term: 'Volume element', def: 'The volume $\\dd^3 r$ of a small box, equal to $\\dd x\\,\\dd y\\,\\dd z$ in Cartesian coordinates.' }
    ],
    further: ['The next lesson, M6.2, rewrites the volume element and the Laplacian in spherical coordinates, the form used for atoms in Lesson 4.1.']
  });

  // ======================================================================
  // M6.2 Spherical coordinates
  // ======================================================================
  const SPH = { r: 1.55, theta: 50, phi: 70 };
  QM.lesson({
    id: 'm6l2',
    title: 'Spherical coordinates',
    hook: 'Describing space by a distance and two angles, the natural language of atoms.',
    objectives: [
      'Convert between Cartesian coordinates $(x, y, z)$ and spherical coordinates $(r, \\theta, \\phi)$, choosing the right quadrant for $\\phi$.',
      'Explain the volume element $\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$ from the edges of a small box, and use it to integrate over balls, shells, and cones.',
      'Read the Laplacian in spherical coordinates as a radial part plus an angular part, and use $\\nabla^2 f = f\'\' + \\frac{2}{r}f\'$ for a function of $r$ alone.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M6.2', title: 'Spherical coordinates', sub: 'Distance and two angles: the natural language of atoms' },
        say: ['An atom looks the same in every direction around its nucleus.', 'So instead of x, y, and z, we describe each point by its distance from the center and two angles. This lesson builds that description and the calculus that goes with it.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Polar coordinates in a plane, as a warm-up', 'Spherical coordinates $r$, $\\theta$, and $\\phi$', 'Converting to and from $x$, $y$, and $z$', 'The volume of a small box: $r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$', 'Integrals over spheres, and the Laplacian'] },
        say: ['Here is the plan.', 'We warm up with polar coordinates in a plane.', 'Then a second angle takes us to three dimensions.', 'We convert between the two kinds of coordinates.', 'We find the volume of a small box, the one genuinely new ingredient.', 'And we use it to integrate over spheres, and meet the Laplacian in these coordinates.'],
        hold: 1
      },
      {
        section: 'Polar coordinates',
        show: {
          type: 'canvas', title: 'Warm-up: a distance and an angle in the plane',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 165, 470, 470, [-2.2, 2.2], [-2.2, 2.2]), u = F.X(1) - F.X(0);
            const r = 1.7, ph = 35 * PI / 180, P0 = [r * Math.cos(ph), r * Math.sin(ph)];
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              [0.5, 1, 1.5, 2].forEach(rr => g.circle(F.X(0), F.Y(0), rr * u, { color: c.grid, width: 1.5, alpha: a3 }));
              for (let k = 0; k < 12; k++) { const a = k * PI / 6; g.line(F.X(0), F.Y(0), F.X(2.1 * Math.cos(a)), F.Y(2.1 * Math.sin(a)), { color: c.grid, width: 1.5, alpha: a3 }); }
            }
            g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.y, F.X(0), F.y + F.h, { color: c.axis, width: 1.5 });
            g.text('x', F.x + F.w - 6, F.Y(0) - 16, { font: 'mono', size: 20, color: c.fg2, align: 'right' });
            g.text('y', F.X(0) + 14, F.y + 14, { font: 'mono', size: 20, color: c.fg2 });
            const a2 = g.alpha(s, 2);
            g.line(F.X(P0[0]), F.Y(P0[1]), F.X(P0[0]), F.Y(0), { color: c.fg3, width: 1.5, alpha: a2 });
            g.line(F.X(P0[0]), F.Y(P0[1]), F.X(0), F.Y(P0[1]), { color: c.fg3, width: 1.5, alpha: a2 });
            g.line(F.X(0), F.Y(0), F.X(P0[0]), F.Y(P0[1]), { color: c.purple, width: 3.5 });
            g.dot(F.X(P0[0]), F.Y(P0[1]), { r: 9, color: c.purple });
            g.tex('r', 'r', F.X(P0[0] * 0.5) - 8, F.Y(P0[1] * 0.5) - 26, { size: 30, color: c.purple });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const ctx = g.ctx; ctx.save(); ctx.globalAlpha = a1; ctx.strokeStyle = c.teal; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), 0.62 * u, -ph, 0); ctx.stroke(); ctx.restore();
              g.tex('ph', '\\phi', F.X(0.82 * Math.cos(ph / 2)), F.Y(0.82 * Math.sin(ph / 2)), { size: 30, color: c.teal, alpha: a1 });
            }
            g.tex('xl', 'r\\cos\\phi', F.X(P0[0] / 2), F.Y(0) + 26, { size: 24, color: c.fg2, alpha: a2 });
            g.tex('yl', 'r\\sin\\phi', F.X(0) - 52, F.Y(P0[1]), { size: 24, color: c.fg2, alpha: a2 });
            g.tex('conv', 'x = r\\cos\\phi, \\qquad y = r\\sin\\phi', 940, 330, { size: 34, alpha: a2 });
            g.md('grid', 'Circles: $r$ fixed. Rays: $\\phi$ fixed.', 940, 430, { size: 26, color: c.fg2, alpha: a3 });
            g.md('m12', 'the polar form $r(\\cos\\phi + i\\sin\\phi)$ of Lesson M1.2', 940, 250, { size: 23, color: c.fg3, alpha: g.alpha(s, 0) });
          }
        },
        say: ['Start in a flat plane. Recall from Lesson M1.2 that a point can be given by its distance r from the origin, and an angle.', 'Call that angle phi. It is measured counterclockwise from the x axis.', 'Right-triangle trigonometry converts back: x equals r cosine phi, and y equals r sine phi.', 'Circles of constant r and rays of constant phi form the grid of this coordinate system.'],
        hold: 0.5
      },
      {
        section: 'Spherical coordinates',
        show: { type: 'sim', title: 'Three numbers for a point in space', sim: 'm6pSphere', config: Object.assign({ layers: ['axes', 'point'] }, SPH), cues: { 1: { add: 'r' }, 2: { add: 'theta' }, 3: { add: ['shadow', 'phi'] } }, rect: { x: 140, y: 120, w: 1000, h: 560 } },
        say: ['In space we need a third number. Here are the x, y, and z axes, and a point.', 'The first coordinate is r, the distance from the origin to the point.', 'The second is theta, the polar angle, measured down from the positive z axis. It runs from zero at the north pole to pi at the south pole.', 'The third is phi, the azimuthal angle. Drop the point straight down to the x y plane, and measure the angle of that shadow from the x axis.', 'So theta works like latitude, counted from the north pole, and phi works like longitude, running from zero to two pi.'],
        hold: 0.5
      },
      {
        show: {
          type: 'split', title: 'From $r$, $\\theta$, $\\phi$ to $x$, $y$, $z$', ratio: 0.5,
          left: { type: 'sim', sim: 'm6pSphere', config: Object.assign({ layers: ['axes', 'point', 'r', 'theta', 'phi', 'shadow', 'lengths'], zoom: 1.1 }, SPH), rect: { x: 10, y: 30, w: 640, h: 540 } },
          right: {
            type: 'eq', align: 'left', dim: false,
            lines: [
              { tex: 'z = r\\cos\\theta', at: 0, note: 'next to $\\theta$' },
              { tex: '\\text{shadow} = r\\sin\\theta', at: 1, note: 'across from $\\theta$' },
              { tex: 'x = r\\sin\\theta\\,\\cos\\phi', at: 2 },
              { tex: 'y = r\\sin\\theta\\,\\sin\\phi', at: 3 }
            ]
          }
        },
        say: ['The radius, the z axis, and the drop from the point form a right triangle with hypotenuse r. The side next to theta is the height: z equals r cosine theta.', 'The side across from theta is the shadow on the x y plane, with length r sine theta.', 'Now treat the shadow as a point in the plane, at distance r sine theta and angle phi. Its x coordinate is r sine theta cosine phi,', 'and its y coordinate is r sine theta sine phi.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Converting back',
          lines: [
            { tex: 'r = \\sqrt{x^2 + y^2 + z^2}', at: 0, note: 'Pythagoras in three dimensions' },
            { tex: '\\cos\\theta = \\frac{z}{r}, \\qquad 0 \\le \\theta \\le \\pi', at: 1, note: 'one answer, with no ambiguity' },
            { tex: '\\tan\\phi = \\frac{y}{x}', at: 2, note: 'pick the quadrant from the signs of $x$ and $y$' },
            { tex: '(1,\\, 1,\\, \\sqrt2): \\quad r = 2, \\quad \\theta = \\tfrac{\\pi}{4}, \\quad \\phi = \\tfrac{\\pi}{4}', at: 3, box: true }
          ]
        },
        say: ['Going back, r is the square root of x squared plus y squared plus z squared: Pythagoras in three dimensions.', 'Theta follows from cosine theta equals z over r. Since theta runs only from zero to pi, there is exactly one answer.', 'Phi follows from tangent phi equals y over x, but choose the quadrant from the signs of x and y, as for the angle of a complex number.', 'For the point one, one, root two: r is two, cosine theta is root two over two, so theta is pi over four, and phi is also pi over four.'],
        hold: 0.5,
        ask: { q: 'A point lies on the negative $z$ axis, 3 units from the origin. What are its spherical coordinates?', choices: ['$r = 3$, $\\theta = 0$, $\\phi = 0$', '$r = 3$, $\\theta = \\pi/2$, $\\phi = 0$', '$r = 3$, $\\theta = \\pi$, and any $\\phi$', '$r = -3$, $\\theta = 0$, $\\phi = 0$'], answer: 2, explain: 'Distances are never negative, so $r = 3$. The point is straight below the origin, so $\\cos\\theta = z/r = -1$ and $\\theta = \\pi$. Its shadow on the $xy$ plane is the origin itself, so every $\\phi$ describes the same point. The same happens everywhere on the $z$ axis.' }
      },
      {
        section: 'The volume element',
        show: { type: 'sim', title: 'A small box in spherical coordinates', sim: 'm6pSphere', config: { r: 1.5, theta: 58, phi: 62, layers: ['axes', 'point', 'r'], box: 0.34, zoom: 1.2 }, cues: { 1: { highlight: 'dr' }, 2: { highlight: 'dth', add: 'meridian' }, 3: { highlight: 'dph', add: 'latitude' } }, rect: { x: 140, y: 120, w: 1000, h: 560 } },
        say: ['To integrate in these coordinates we need the volume of a small box: change r by d r, theta by d theta, and phi by d phi.', 'Changing r moves the point straight out from the origin, so the first edge has length d r.', 'Changing theta swings the point along a circle of radius r through the poles. An arc is radius times angle, so this edge is r d theta.', 'Changing phi swings the point around the z axis, on a circle whose radius is its distance from that axis, r sine theta. So this edge is r sine theta d phi.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'The volume element',
          lines: [
            { tex: '\\dd^3 r = (\\dd r)\\,(r\\,\\dd\\theta)\\,(r\\sin\\theta\\,\\dd\\phi)', at: 0, note: 'the three edges meet at right angles' },
            { tex: '\\dd^3 r = r^2\\sin\\theta\\;\\dd r\\,\\dd\\theta\\,\\dd\\phi', at: 1, box: true },
            { tex: 'r^2: \\text{ boxes grow with distance} \\qquad \\sin\\theta: \\text{ boxes thin out near the poles}', at: 2, size: 28 }
          ]
        },
        say: ['The three edges meet at right angles, so for a tiny box the volume is their product.', 'Collect the factors: d cubed r equals r squared sine theta, d r d theta d phi.', 'In words: boxes farther from the origin are bigger, by the factor r squared, and boxes near the poles are thinner, by the factor sine theta.'],
        hold: 1.5
      },
      {
        section: 'Integrals over spheres',
        show: {
          type: 'eq', title: 'First test: the volume of a ball',
          lines: [
            { tex: 'V = \\int_0^R\\!\\int_0^\\pi\\!\\int_0^{2\\pi} r^2\\sin\\theta\\,\\dd\\phi\\,\\dd\\theta\\,\\dd r', at: 0, note: 'a ball of radius $R$' },
            { tex: '= \\int_0^R r^2\\,\\dd r\\;\\cdot\\;\\int_0^\\pi \\sin\\theta\\,\\dd\\theta\\;\\cdot\\;\\int_0^{2\\pi}\\dd\\phi', at: 1, note: 'a product integrand with constant limits splits' },
            { tex: '= \\frac{R^3}{3}\\cdot\\Big[-\\cos\\theta\\Big]_0^\\pi\\cdot 2\\pi = \\frac{R^3}{3}\\cdot 2\\cdot 2\\pi', at: 2, note: '$-\\cos\\pi + \\cos 0 = 2$' },
            { tex: 'V = \\tfrac43\\pi R^3', at: 3, box: true }
          ]
        },
        say: ['As a first test, find the volume of a ball of radius R. Integrate the volume element over r from zero to R, theta from zero to pi, and phi from zero to two pi.', 'The integrand is a product of one factor per variable, and the limits are constants, so the integral splits into three.', 'The r integral gives R cubed over three. The theta integral of sine theta gives two. The phi integral gives two pi.', 'Multiply: four thirds pi R cubed, the familiar volume of a ball. The volume element passes its first test.'],
        hold: 0.5
      },
      {
        show: {
          type: 'canvas', title: 'Solid angle, and space as thin shells',
          draw(g, s) {
            const c = g.c, pr = proj(-0.6, 0.32, 320, 390, 175), a0 = g.alpha(s, 0), a3 = g.alpha(s, 3);
            const sph = (r, t, p) => [r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p), r * Math.cos(t)];
            const curve = (f, n, o) => { const pts = []; for (let i = 0; i <= n; i++) { const q = f(i / n), p = pr(q[0], q[1], q[2]); pts.push([p[0], p[1]]); } g.poly(pts, o); };
            const fadeSphere = a0 * (1 - a3);
            if (fadeSphere > 0) {
              g.circle(320, 390, 175, { color: c.fg3, width: 2, alpha: fadeSphere });
              [PI / 3, PI / 2, 2 * PI / 3].forEach(t => curve(u => sph(1, t, TAU * u), 90, { color: c.grid, width: 1.5, alpha: fadeSphere }));
              const t0 = 0.8, dt = 0.4, p0 = 0.2, dp = 0.6, pts = [];
              for (let i = 0; i <= 10; i++) pts.push(sph(1, t0 + dt * i / 10, p0));
              for (let i = 0; i <= 10; i++) pts.push(sph(1, t0 + dt, p0 + dp * i / 10));
              for (let i = 10; i >= 0; i--) pts.push(sph(1, t0 + dt * i / 10, p0 + dp));
              for (let i = 10; i >= 0; i--) pts.push(sph(1, t0, p0 + dp * i / 10));
              g.poly(pts.map(q => { const p = pr(q[0], q[1], q[2]); return [p[0], p[1]]; }), { fill: c.purple, color: c.gold, width: 2.5, close: true, alpha: fadeSphere });
              const m = pr(...sph(1.12, t0 + dt / 2, p0 + dp / 2));
              g.tex('dO', '\\dd\\Omega', m[0] + 70, m[1] - 20, { size: 30, color: c.gold, alpha: fadeSphere });
              g.text('radius 1', 320, 600, { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: fadeSphere });
            }
            if (a3 > 0) {
              g.circle(320, 390, 160, { fill: c.purple, alpha: 0.32 * a3 });
              g.circle(320, 390, 132, { fill: '#0A0A0B', alpha: a3 });
              g.circle(320, 390, 160, { color: c.purple, width: 2, alpha: a3 });
              g.circle(320, 390, 132, { color: c.purple, width: 2, alpha: a3 });
              g.dot(320, 390, { r: 5, color: c.fg, alpha: a3 });
              g.line(320, 390, 320 + 132 * Math.cos(-0.6), 390 + 132 * Math.sin(-0.6), { color: c.fg3, width: 1.5, alpha: a3 });
              g.tex('rr', 'r', 320 + 70 * Math.cos(-0.6) - 6, 390 + 70 * Math.sin(-0.6) - 18, { size: 26, color: c.fg2, alpha: a3 });
              g.tex('dr', '\\dd r', 320 + 186, 390 + 4, { size: 26, color: c.purple, alpha: a3 });
              g.md('area', 'area $4\\pi r^2$, thickness $\\dd r$', 320, 600, { size: 24, color: c.fg2, alpha: a3 });
            }
            g.tex('dOm', '\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi', 900, 215, { size: 32, alpha: a0 });
            g.tex('fourpi', '\\int \\dd\\Omega = \\int_0^\\pi\\!\\!\\int_0^{2\\pi}\\sin\\theta\\,\\dd\\phi\\,\\dd\\theta = 4\\pi', 900, 315, { size: 30, alpha: g.alpha(s, 1) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) g.rect(640, 385, 520, 112, { color: c.purple, width: 2, alpha: a2 });
            g.tex('shell', '\\displaystyle\\iiint f(r)\\,\\dd^3 r = 4\\pi\\int_0^\\infty f(r)\\,r^2\\,\\dd r', 900, 441, { size: 30, alpha: a2 });
            g.md('iw', 'In words: add up thin shells, each of volume $4\\pi r^2\\,\\dd r$.', 900, 560, { size: 24, color: c.fg2, width: 470, alpha: a3 });
          }
        },
        say: ['The angular part, sine theta d theta d phi, is the area of a small patch on a sphere of radius one. It is called the element of solid angle, d omega.', 'Integrating it over all directions gives the area of that unit sphere: four pi.', 'So for a function that depends only on r, the angles contribute four pi, and the integral becomes four pi times the integral of f times r squared d r.', 'In words: space is a stack of thin spherical shells, each with area four pi r squared and thickness d r.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Second test: the Gaussian, shell by shell',
          lines: [
            { tex: '\\iiint e^{-r^2}\\,\\dd^3 r = 4\\pi\\int_0^\\infty r^2 e^{-r^2}\\,\\dd r', at: 0, note: 'the function depends only on $r$' },
            { tex: '\\int_0^\\infty r^2 e^{-r^2}\\,\\dd r = \\tfrac12\\int_{-\\infty}^{\\infty} r^2 e^{-r^2}\\,\\dd r', at: 1, note: 'the integrand is even' },
            { tex: '= \\tfrac12\\cdot\\tfrac{\\sqrt\\pi}{2} = \\tfrac{\\sqrt\\pi}{4}', at: 2, note: 'the second moment from Lesson M2.4' },
            { tex: '4\\pi\\cdot\\tfrac{\\sqrt\\pi}{4} = \\pi^{3/2}', at: 3, box: true, note: 'the Cartesian answer of Lesson M6.1' }
          ]
        },
        say: ['Now redo a triple integral from the last lesson: e to the minus r squared, over all of space. It depends only on r, so use the shell formula.', 'The integrand r squared e to the minus r squared is even, so its integral from zero to infinity is half the integral over the whole line.', 'Lesson M2.4 gave that whole-line integral: root pi over two. Half of it is root pi over four.', 'Times four pi, the answer is pi to the three halves, exactly what we found in Cartesian coordinates. Two routes, one answer.'],
        hold: 0.5
      },
      {
        section: 'The Laplacian',
        show: {
          type: 'eq', title: 'The Laplacian in spherical coordinates', dim: false, note: 'Lesson 4.1 solves the two parts separately for atoms.', noteAt: 3,
          lines: [
            { tex: '\\nabla^2 f = \\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{f}{r}\\Big)', at: 1, note: 'radial part: derivatives in $r$', color: 'fg' },
            { tex: '+\\;\\frac{1}{r^2\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\,\\pdv{f}{\\theta}\\Big) + \\frac{1}{r^2\\sin^2\\theta}\\pdv{^2 f}{\\phi^2}', at: 2, note: 'angular part: derivatives in $\\theta$ and $\\phi$ only' }
          ]
        },
        say: ['Finally, the Laplacian. Rewriting it in spherical coordinates takes a page of chain rules, so we state the result and read it.', 'The first term holds every derivative with respect to r. We call it the radial part.', 'The other two terms hold only derivatives with respect to the angles, each divided by r squared. Together they form the angular part.', 'That split is what makes atoms solvable: in Lesson 4.1, the radial part and the angular part are handled separately.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'When $f$ depends only on $r$',
          lines: [
            { tex: 'f = f(r): \\quad \\nabla^2 f = \\frac{1}{r^2}\\dv{}{r}\\Big(r^2\\dv{f}{r}\\Big)', at: 0, note: 'every angular derivative is zero' },
            { tex: '= \\frac{1}{r^2}\\Big(2r\\,f\' + r^2 f\'\'\\Big)', at: 1, note: 'product rule' },
            { tex: '\\nabla^2 f = f\'\' + \\frac{2}{r}\\,f\'', at: 2, box: true },
            { tex: 'e^{-r^2}: \\quad (4r^2 - 2)\\,e^{-r^2} + \\frac{2}{r}\\big(-2r\\,e^{-r^2}\\big) = (4r^2 - 6)\\,e^{-r^2}', at: 3, note: 'the result of Lesson M6.1' }
          ]
        },
        say: ['When f depends only on r, every angular derivative is zero, and only the radial part survives.', 'Expand it with the product rule. The derivative of r squared times f prime is two r f prime, plus r squared f double prime.', 'Divide by r squared. For a function of r alone, the Laplacian is f double prime, plus two over r times f prime.', 'Test it on the Gaussian. Its second derivative is four r squared minus two, times f, and two over r times its first derivative is minus four f. The sum is four r squared minus six, times f, as before.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Spherical coordinates: distance $r$, polar angle $\\theta$ from the $z$ axis, and azimuthal angle $\\phi$ around it.',
            '$x = r\\sin\\theta\\cos\\phi$, $\\;y = r\\sin\\theta\\sin\\phi$, $\\;z = r\\cos\\theta$.',
            '$\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$. For $f(r)$: $\\iiint f\\,\\dd^3 r = 4\\pi\\int_0^\\infty f\\,r^2\\,\\dd r$.',
            'The Laplacian is a radial part plus an angular part. For $f(r)$ it is $f\'\' + \\frac{2}{r}f\'$.'
          ]
        },
        say: ['To recap.', 'Spherical coordinates describe a point by its distance r, the polar angle theta from the z axis, and the azimuthal angle phi around it.', 'The conversion to x, y, and z comes from one right triangle and polar coordinates in the plane.', 'The volume element is r squared sine theta d r d theta d phi, and for a function of r alone, the angles give a factor of four pi.', 'And the Laplacian splits into a radial part and an angular part. That completes Part I. Part II turns to the physics.']
      }
    ],
    explore: [
      {
        sim: 'm6pSphere', title: 'Spherical coordinates',
        config: { r: 1.5, theta: 50, phi: 70 },
        intro: 'The purple point has spherical coordinates $(r, \\theta, \\phi)$, set by the sliders. Its shadow on the $xy$ plane is drawn in teal, $\\theta$ is the gold arc from the $z$ axis, and $\\phi$ is the teal arc from the $x$ axis. Drag the picture to turn it. Turn on the volume element to see the small box whose volume the lecture computed; the readouts compare its exact volume with $r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$ (here $\\dd\\phi$ is 1.25 times the box size).',
        tasks: [
          'Set $r = 2$, $\\theta = 90^\\circ$, and $\\phi = 90^\\circ$. Predict $x$, $y$, and $z$ before you read them. Which axis is the point on?',
          'Set $r = 1$ and $\\theta = 30^\\circ$. Predict the point’s distance from the $z$ axis, then compare with the $r\\sin\\theta$ readout. Now sweep $\\phi$ all the way around: which readouts change, and which stay fixed?',
          'Turn on **Volume element** with a box size of 0.1, and set $r = 1$, $\\theta = 90^\\circ$. Note the box volume. Predict it at $\\theta = 30^\\circ$ from the factor $\\sin\\theta$, then check. The box reaches from $\\theta$ to $\\theta + \\dd\\theta$, so expect a difference of several percent. Does it shrink when you set the box size to 0.04?',
          'Keep the volume element on and change $r$ from 0.8 to 1.6. By what factor should the box volume grow? Check with the readout, and explain any small difference.',
          'Choose **Surface: $\\theta$ fixed** and move $\\theta$. For which $\\theta$ is the cone a flat plane, and which plane is it? What is the surface for $\\theta$ near $0$?'
        ]
      }
    ],
    examples: [
      {
        title: 'There and back again',
        prompt: 'A point has spherical coordinates $r = 6$, $\\theta = 2\\pi/3$, $\\phi = 5\\pi/4$. Find its Cartesian coordinates, then convert back to check.',
        steps: [
          '**Height.** $z = r\\cos\\theta = 6\\cos(2\\pi/3) = 6\\big(-\\tfrac12\\big) = -3$. The point is below the $xy$ plane, as $\\theta > \\pi/2$ says.',
          '**Shadow length.** $r\\sin\\theta = 6\\sin(2\\pi/3) = 6\\cdot\\tfrac{\\sqrt3}{2} = 3\\sqrt3 \\approx 5.196$.',
          '**$x$.** $x = 3\\sqrt3\\cos(5\\pi/4) = 3\\sqrt3\\big(-\\tfrac{\\sqrt2}{2}\\big) = -\\tfrac{3\\sqrt6}{2} \\approx -3.674$.',
          '**$y$.** $y = 3\\sqrt3\\sin(5\\pi/4) = -\\tfrac{3\\sqrt6}{2} \\approx -3.674$ as well.',
          '**Check $r$.** $x^2 + y^2 + z^2 = 13.5 + 13.5 + 9 = 36$, so $r = 6$.',
          '**Check $\\theta$.** $\\cos\\theta = z/r = -\\tfrac12$, and the only angle in $[0, \\pi]$ with that cosine is $2\\pi/3$.',
          '**Check $\\phi$, carefully.** $\\tan\\phi = y/x = 1$, and a calculator returns $\\pi/4$. But $x$ and $y$ are both negative, so the shadow is in the third quadrant: $\\phi = \\pi + \\pi/4 = 5\\pi/4$.'
        ],
        takeaway: 'Theta is always safe from $\\cos\\theta = z/r$. Phi needs the signs of $x$ and $y$, because $\\tan\\phi$ repeats every half turn.'
      },
      {
        title: 'Dye in a gel bead',
        prompt: 'A spherical gel bead of radius $R$ has soaked up dye from its center outward, and the dye concentration (mass per volume) is $c(r) = c_0\\,(1 - r^2/R^2)$: largest at the center and zero at the surface. Find the total mass of dye, the average concentration, and the radius inside which half of the dye lies.',
        steps: [
          '**Shells.** The concentration depends only on $r$, so the total is $M = \\iiint c\\,\\dd^3 r = 4\\pi\\displaystyle\\int_0^R c(r)\\,r^2\\,\\dd r$.',
          '**Expand.** $M = 4\\pi c_0\\displaystyle\\int_0^R\\Big(r^2 - \\frac{r^4}{R^2}\\Big)\\dd r$.',
          '**Integrate.** $\\displaystyle\\int_0^R\\Big(r^2 - \\frac{r^4}{R^2}\\Big)\\dd r = \\frac{R^3}{3} - \\frac{R^5}{5R^2} = \\frac{2R^3}{15}$, so $M = \\dfrac{8\\pi c_0R^3}{15}$.',
          '**Average concentration.** Divide by the volume $\\tfrac43\\pi R^3$: $\\bar c = \\dfrac{8/15}{4/3}\\,c_0 = \\tfrac25\\,c_0$.',
          '**Dye inside radius $r$.** The same integral with upper limit $r$ gives $4\\pi c_0\\big(\\tfrac{r^3}{3} - \\tfrac{r^5}{5R^2}\\big)$. Dividing by $M$, with $u = r/R$: $M(r)/M = \\tfrac{15}{2}\\big(\\tfrac{u^3}{3} - \\tfrac{u^5}{5}\\big) = \\tfrac12\\big(5u^3 - 3u^5\\big)$.',
          '**Half the dye.** Solve $5u^3 - 3u^5 = 1$ numerically: $u \\approx 0.643$. Check: $5(0.643)^3 - 3(0.643)^5 \\approx 1.329 - 0.330 = 0.999$, as close to 1 as three digits allow.',
          '**Interpretation.** Although the dye is most concentrated at the center, half of it lies outside $0.64R$, where the concentration has already fallen below $0.59\\,c_0$. The factor $r^2$ makes outer shells large, and they hold a lot of dye even where the concentration is low.'
        ],
        takeaway: 'For anything that depends only on $r$, integrate shells: $4\\pi\\int f\\,r^2\\,\\dd r$. The factor $r^2$ weights the outside heavily, a fact that matters for every atomic wave function.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'To Cartesian', prompt: 'A point has $r = 4$, $\\theta = 60^\\circ$, $\\phi = 210^\\circ$. Find its $x$ coordinate.', answer: -3, tolAbs: 0.01, hints: ['$x = r\\sin\\theta\\cos\\phi$.', '$\\sin 60^\\circ = \\sqrt3/2$ and $\\cos 210^\\circ = -\\sqrt3/2$.'], solution: '$x = 4\\sin 60^\\circ\\cos 210^\\circ = 4\\cdot\\tfrac{\\sqrt3}{2}\\cdot\\big(-\\tfrac{\\sqrt3}{2}\\big) = -3$. The shadow, of length $4\\sin 60^\\circ = 3.46$, points into the third quadrant, so $x$ is negative.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Polar angle', prompt: 'Find the polar angle $\\theta$, in degrees, of the point $(x, y, z) = (-3, 0, 4)$.', answer: 36.87, tol: 0.003, units: '°', hints: ['First find $r$. Then $\\cos\\theta = z/r$.'], solution: '$r = \\sqrt{9 + 0 + 16} = 5$, so $\\cos\\theta = 4/5$ and $\\theta = \\cos^{-1}(0.8) = 36.87^\\circ$. The point is above the $xy$ plane, closer to the $z$ axis than to the plane, as the small $\\theta$ says. Its azimuthal angle is $\\phi = 180^\\circ$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Surfaces', prompt: 'What shape is the set of all points with $\\theta = \\pi/4$?', choices: ['A sphere of radius $\\pi/4$', 'A cone around the $z$ axis, opening upward', 'A half-plane containing the $z$ axis', 'A circle in the $xy$ plane'], answer: 1, why: ['A sphere is the set with $r$ fixed.', 'Right. Every point is at $45^\\circ$ from the positive $z$ axis, at any distance and in any direction around the axis: a cone.', 'A half-plane is the set with $\\phi$ fixed.', 'That would fix $r$ and require $\\theta = \\pi/2$.'], hints: ['Fix $\\theta$, and let $r$ and $\\phi$ take every value.'], solution: 'With $\\theta = \\pi/4$ fixed, $r$ can be anything from 0 up and $\\phi$ anything around the axis. The points at $45^\\circ$ from the $+z$ axis form a cone with its tip at the origin, opening upward. ($\\theta = 3\\pi/4$ would open downward, and $\\theta = \\pi/2$ is the flat $xy$ plane.)' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Azimuthal angle', prompt: 'Find $\\phi$, in degrees between 0 and 360, for the point $(x, y, z) = (-1, -\\sqrt3, 2)$.', answer: 240, tol: 0.002, units: '°', hints: ['$\\tan\\phi = y/x = \\sqrt3$, so a calculator says $60^\\circ$. Where is the shadow $(-1, -\\sqrt3)$?'], solution: '$\\tan\\phi = (-\\sqrt3)/(-1) = \\sqrt3$, whose principal value is $60^\\circ$. But $x$ and $y$ are both negative, so the shadow is in the third quadrant, and $\\phi = 180^\\circ + 60^\\circ = 240^\\circ$. Check: $\\cos 240^\\circ = -\\tfrac12$ and $\\sin 240^\\circ = -\\tfrac{\\sqrt3}{2}$, matching $(-1, -\\sqrt3)/2$.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'An exponential cloud', prompt: 'Normalize $\\psi(r) = A\\,e^{-r/b}$ over all of space, with $b > 0$. Enter $A$ (taken positive) in terms of `b`. You may use $\\int_0^\\infty r^2 e^{-kr}\\,\\dd r = 2/k^3$.', answer: '1/sqrt(pi*b^3)', vars: { b: [0.3, 3] }, placeholder: '1/sqrt(...)', hints: ['$|\\psi|^2 = A^2e^{-2r/b}$ depends only on $r$, so use $4\\pi\\int_0^\\infty |\\psi|^2 r^2\\,\\dd r$.', 'Use the given integral with $k = 2/b$.'], solution: '$\\iiint|\\psi|^2\\,\\dd^3 r = 4\\pi A^2\\displaystyle\\int_0^\\infty r^2e^{-2r/b}\\,\\dd r = 4\\pi A^2\\cdot\\frac{2}{(2/b)^3} = 4\\pi A^2\\cdot\\frac{b^3}{4} = \\pi b^3A^2$. Setting this to 1 gives $A = 1/\\sqrt{\\pi b^3}$. Units check: $A$ has units of length$^{-3/2}$, as a three-dimensional wave function must, so that $|\\psi|^2\\,\\dd^3 r$ is a pure number.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Sparks in a cone', prompt: 'A firework shell bursts and throws sparks equally in all directions. What fraction of the sparks fly within $60^\\circ$ of straight up, that is, with $0 \\le \\theta \\le 60^\\circ$?', answer: 0.25, tol: 0.002, hints: ['Equally in all directions means evenly per unit of solid angle, so the fraction is $\\int\\dd\\Omega$ over the cone, divided by $4\\pi$.', 'Over the cone, $\\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\sin\\theta\\,\\dd\\theta\\,\\dd\\phi = 2\\pi\\,\\big[-\\cos\\theta\\big]_0^{\\pi/3}$.'], solution: 'The sparks are spread evenly over the $4\\pi$ of solid angle around the burst. The cone covers $\\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\sin\\theta\\,\\dd\\theta\\,\\dd\\phi = 2\\pi\\big[-\\cos\\theta\\big]_0^{\\pi/3} = 2\\pi\\big(1 - \\tfrac12\\big) = \\pi$, so the fraction is $\\pi/4\\pi = \\tfrac14$. A cone that reaches two thirds of the way from straight up to the horizon holds only a quarter of the directions, because the factor $\\sin\\theta$ makes directions near the pole scarce. The same fraction of a ball’s volume lies inside this cone, since the $r$ integral cancels from the ratio.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'Powers of r', prompt: 'For $f = r^n$, use $\\nabla^2 f = f\'\' + \\frac{2}{r}f\'$ to compute $\\nabla^2 f$. Enter the ratio $\\nabla^2(r^n)/r^{n-2}$ in terms of `n`.', answer: 'n*(n+1)', vars: { n: [0.5, 4] }, placeholder: 'n*(...)', hints: ['$f\' = nr^{n-1}$ and $f\'\' = n(n-1)r^{n-2}$.'], solution: '$f\'\' + \\frac2r f\' = n(n-1)r^{n-2} + 2nr^{n-2} = n(n+1)\\,r^{n-2}$. Checks: $n = 2$ gives $\\nabla^2 r^2 = 6$, the Cartesian $\\nabla^2(x^2 + y^2 + z^2) = 2 + 2 + 2$. And $n = -1$ gives zero: $1/r$ has zero Laplacian everywhere except at the origin, a fact that matters for the Coulomb potential.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Average distance', prompt: 'A particle has the normalized wave function $\\psi = \\pi^{-3/4}e^{-r^2/2}$ of Lesson M6.1. Find its average distance from the origin, $\\langle r\\rangle = \\iiint r\\,|\\psi|^2\\,\\dd^3 r$.', answer: 1.12838, tol: 0.005, hints: ['$|\\psi|^2 = \\pi^{-3/2}e^{-r^2}$ depends only on $r$: $\\langle r\\rangle = 4\\pi\\cdot\\pi^{-3/2}\\int_0^\\infty r^3e^{-r^2}\\,\\dd r$.', 'Substitute $u = r^2$, so $r^3\\,\\dd r = \\tfrac12 u\\,\\dd u$.'], solution: 'With $u = r^2$: $\\displaystyle\\int_0^\\infty r^3e^{-r^2}\\,\\dd r = \\tfrac12\\int_0^\\infty ue^{-u}\\,\\dd u = \\tfrac12$. So $\\langle r\\rangle = 4\\pi\\cdot\\pi^{-3/2}\\cdot\\tfrac12 = \\dfrac{2}{\\sqrt\\pi} \\approx 1.128$. The density is largest at the origin, yet the average distance is more than 1, because the shells grow like $r^2$: the most probable distance, where $r^2e^{-r^2}$ peaks, is $r = 1$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Every term at work', prompt: 'Use the full spherical Laplacian to compute $\\nabla^2(r\\cos\\theta)$. Explain why the answer had to come out this way.', hints: ['Do the radial part and the $\\theta$ part separately; there is no $\\phi$ dependence.', 'What is $r\\cos\\theta$ in Cartesian coordinates?'], solution: 'Radial part: $\\dfrac{1}{r^2}\\dfrac{\\partial}{\\partial r}\\Big(r^2\\cos\\theta\\Big) = \\dfrac{2\\cos\\theta}{r}$. Polar part: $\\dfrac{\\partial}{\\partial\\theta}(r\\cos\\theta) = -r\\sin\\theta$, so $\\dfrac{1}{r^2\\sin\\theta}\\dfrac{\\partial}{\\partial\\theta}\\big(-r\\sin^2\\theta\\big) = \\dfrac{-2r\\sin\\theta\\cos\\theta}{r^2\\sin\\theta} = -\\dfrac{2\\cos\\theta}{r}$. The $\\phi$ part is zero. The sum is $0$. It had to be: $r\\cos\\theta$ is just $z$, and in Cartesian coordinates $\\nabla^2 z = 0$ at once. The Laplacian is the same operator in any coordinates; only its formula changes. Notice that neither part vanishes alone: the radial and angular pieces cancel.' }
    ],
    keyIdeas: [
      'Spherical coordinates give a point by its distance $r \\ge 0$, its polar angle $0 \\le \\theta \\le \\pi$ from the $z$ axis, and its azimuthal angle $0 \\le \\phi < 2\\pi$ around that axis.',
      'One right triangle gives $z = r\\cos\\theta$ and the shadow length $r\\sin\\theta$; polar coordinates of the shadow give $x$ and $y$. Going back, $\\phi$ needs the signs of $x$ and $y$.',
      'A small box has edges $\\dd r$, $r\\,\\dd\\theta$, and $r\\sin\\theta\\,\\dd\\phi$, so $\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$. For a function of $r$ alone, the angles give $4\\pi$ and space is a stack of shells of volume $4\\pi r^2\\,\\dd r$.',
      'The Laplacian splits into a radial part and an angular part. For $f(r)$ it reduces to $f\'\' + \\frac2r f\'$.'
    ],
    equations: [
      { label: 'Spherical to Cartesian', tex: 'x = r\\sin\\theta\\cos\\phi, \\quad y = r\\sin\\theta\\sin\\phi, \\quad z = r\\cos\\theta' },
      { label: 'Volume element', tex: '\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi = r^2\\,\\dd r\\,\\dd\\Omega' },
      { label: 'Functions of r alone', tex: '\\iiint f(r)\\,\\dd^3 r = 4\\pi\\int_0^\\infty f(r)\\,r^2\\,\\dd r' },
      { label: 'Laplacian', tex: '\\nabla^2 f = \\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{f}{r}\\Big) + \\frac{1}{r^2\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\,\\pdv{f}{\\theta}\\Big) + \\frac{1}{r^2\\sin^2\\theta}\\pdv{^2 f}{\\phi^2}' },
      { label: 'Radial Laplacian', tex: '\\nabla^2 f(r) = f\'\' + \\frac{2}{r}\\,f\'' }
    ],
    terms: [
      { term: 'Spherical coordinates', def: 'The coordinates $(r, \\theta, \\phi)$: distance from the origin, polar angle from the $+z$ axis, and azimuthal angle around it from the $+x$ axis.' },
      { term: 'Polar angle', def: 'The angle $\\theta$ between the $+z$ axis and the line to the point, from 0 (north pole) to $\\pi$ (south pole).' },
      { term: 'Azimuthal angle', def: 'The angle $\\phi$ of the point’s shadow in the $xy$ plane, measured counterclockwise from the $+x$ axis.' },
      { term: 'Volume element', def: 'The volume of a small box in given coordinates; in spherical coordinates $r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$.' },
      { term: 'Solid angle', def: 'The area of a patch on the unit sphere, $\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$. All directions together make $4\\pi$.' },
      { term: 'Radial and angular parts', def: 'The two pieces of the spherical Laplacian: one with derivatives in $r$ only, one with derivatives in $\\theta$ and $\\phi$ only.' }
    ],
    further: ['Lesson 4.1 uses the split of the Laplacian into radial and angular parts to separate the three-dimensional Schrödinger equation for atoms.']
  });

  // ======================================================================
  // P.1 Energy, momentum, and force
  // ======================================================================
  const morse = x => 3 * Math.pow(1 - Math.exp(-0.9 * (x + 0.6)), 2);
  const morseD = x => { const e = Math.exp(-0.9 * (x + 0.6)); return 5.4 * (1 - e) * e; };
  QM.lesson({
    id: 'p1l1',
    title: 'Energy, momentum, and force',
    hook: 'The classical toolkit: kinetic and potential energy, conservation, turning points, and the Hamiltonian.',
    objectives: [
      'Compute momentum $p = mv$ and kinetic energy $K = p^2/2m$, and use Newton’s law in the form $F = \\dd p/\\dd t$.',
      'Find the force from a potential energy, $F = -\\dd V/\\dd x$, and use energy conservation to find speeds and turning points.',
      'Write the Hamiltonian $H = p^2/2m + V(x)$, explain why an oscillator’s period does not depend on its amplitude, and convert between joules and electron volts.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part II · Lesson P.1', title: 'Energy, momentum, and force', sub: 'The classical toolkit that quantum mechanics is built on' },
        say: ['Part Two gathers the physics that quantum mechanics builds on, starting from ideas you may remember from school.', 'This lesson covers motion along a line: momentum, force, and energy, and one compact formula for the energy, called the Hamiltonian.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Position, velocity, and momentum', 'Force and Newton’s second law', 'Potential energy, and force as a downhill slope', 'Energy conservation and turning points', 'The Hamiltonian, the oscillator, and the electron volt'] },
        say: ['Here is the plan.', 'We describe motion with position, velocity, and momentum.', 'Then force, and Newton’s second law.', 'Then potential energy, which turns a force into a slope.', 'Energy conservation then tells us where a particle can go.', 'Finally, the energy written as the Hamiltonian, the oscillator, and a convenient unit of energy, the electron volt.'],
        hold: 1
      },
      {
        section: 'Motion',
        show: {
          type: 'eq', title: 'Describing motion along a line',
          lines: [
            { tex: 'v = \\dv{x}{t}', at: 1, note: 'velocity, in meters per second' },
            { tex: 'a = \\dv{v}{t} = \\dv{^2 x}{t^2}', at: 2, note: 'acceleration, in meters per second squared' },
            { tex: 'p = m\\,v', at: 3, box: true, note: 'momentum; the mass $m$ is in kilograms' },
            { tex: '1500\\ \\text{kg at } 20\\ \\text{m/s}: \\quad p = 3.0\\times10^4\\ \\text{kg·m/s}', at: 4 }
          ]
        },
        say: ['We describe motion along a line by the position x, which changes with time t.', 'Its rate of change is the velocity v, in meters per second.', 'The rate of change of the velocity is the acceleration a, the second derivative of position.', 'Multiply the velocity by the mass m, in kilograms, and you get the momentum p. It measures how much motion an object carries.', 'For example, a fifteen hundred kilogram car at twenty meters per second carries a momentum of thirty thousand kilogram meters per second.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Force changes momentum',
          lines: [
            { tex: 'F = m\\,a', at: 0, note: 'Newton’s second law; force in newtons' },
            { tex: 'F = m\\,\\dv{v}{t} = \\dv{(mv)}{t} = \\dv{p}{t}', at: 1, note: 'the mass is constant, so it moves inside the derivative' },
            { tex: '1\\ \\text{N} = 1\\ \\text{kg·m/s}^2', at: 2 }
          ]
        },
        say: ['Newton’s second law says that a force F causes an acceleration: F equals m a. Force is measured in newtons.', 'Since the mass does not change, it can move inside the derivative. So force is the rate of change of momentum.', 'One newton is one kilogram meter per second squared. In words: a force is what changes momentum, and a bigger force changes it faster.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Kinetic energy, written with momentum',
          lines: [
            { tex: 'K = \\tfrac12\\,m v^2', at: 0, note: 'the energy of motion, in joules' },
            { tex: 'v = \\frac{p}{m} \\quad\\Longrightarrow\\quad K = \\tfrac12\\,m\\Big(\\frac{p}{m}\\Big)^2', at: 1, note: 'substitute $v = p/m$' },
            { tex: 'K = \\frac{p^2}{2m}', at: 2, box: true, note: 'one factor of $m$ cancels' },
            { tex: '1\\ \\text{J} = 1\\ \\text{kg·m}^2/\\text{s}^2', at: 3 }
          ]
        },
        say: ['The energy of motion is the kinetic energy: K equals one half m v squared, measured in joules.', 'Quantum mechanics prefers momentum to velocity, so rewrite it. Substitute v equals p over m.', 'The square gives p squared over m squared, and one m cancels. So K equals p squared over two m.', 'One joule is one kilogram meter squared per second squared. The car from before has three hundred thousand joules of kinetic energy.'],
        hold: 0.5
      },
      {
        section: 'Potential energy',
        show: {
          type: 'canvas', title: 'Force points downhill on the potential',
          draw(g, s) {
            const c = g.c, F = g.frame(120, 175, 660, 420, [-2.3, 5], [-0.9, 4.1]);
            g.grid(F, { yticks: [0, 1, 2, 3, 4], xticks: [-2, 0, 2, 4], xlabel: 'position x', fmtX: v => String(v).replace('-', '−') });
            const xs = [], Vs = [];
            for (let i = 0; i <= 300; i++) { const x = -2.3 + 7.3 * i / 300; xs.push(x); Vs.push(Math.min(9, morse(x))); }
            g.potential(F, xs, Vs, { base: 0, alpha: 0.5 });
            g.path(F, xs, Vs, { color: c.fg2, width: 3 });
            g.tex('vl', 'V(x)', F.X(4.4), F.Y(3.0) - 26, { size: 28, color: c.fg2, alpha: g.alpha(s, 0) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              [-1.3, 0.25, 1.2, 2.4].forEach(x => {
                const Fx = -morseD(x), L = Math.max(-150, Math.min(150, 34 * Fx));
                g.arrow(F.X(x), F.Y(morse(x)), F.X(x) + L, F.Y(morse(x)), { color: c.coral, width: 3, alpha: a2 });
                g.dot(F.X(x), F.Y(morse(x)), { r: 5, color: c.fg, alpha: a2 });
              });
              g.dot(F.X(-0.6), F.Y(0), { r: 7, color: c.gold, alpha: a2 });
              g.md('f0', 'bottom: $F = 0$', F.X(-0.6), F.Y(-0.5), { size: 22, color: c.gold, alpha: a2 });
            }
            g.tex('fdv', 'F = -\\dv{V}{x}', 1010, 250, { size: 40, alpha: g.alpha(s, 1) });
            const a3 = g.alpha(s, 3);
            g.tex('ex1', '\\text{spring: } V = \\tfrac12 kx^2 \\;\\Rightarrow\\; F = -kx', 1010, 390, { size: 26, alpha: a3 });
            g.tex('ex2', '\\text{gravity: } V = mgy \\;\\Rightarrow\\; F = -mg', 1010, 460, { size: 26, alpha: a3 });
            g.md('ex3', '$k$: the spring’s stiffness. $g = 9.8$ m/s$^2$.', 1010, 530, { size: 21, color: c.fg3, alpha: a3 });
          }
        },
        say: ['Some forces come from a potential energy, an energy stored by position, written V of x.', 'For these forces, F equals minus the slope of V. The minus sign makes the force point downhill on the graph.', 'The coral arrows show the force. It is strong where the curve is steep, and zero at the bottom, where the slope is zero.', 'Two examples. A spring with potential one half k x squared pushes back with force minus k x. Gravity near the ground, with V equals m g y, gives a constant downward force.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Energy conservation, derived',
          lines: [
            { tex: 'E = \\tfrac12\\,m v^2 + V(x)', at: 0, note: 'the total energy' },
            { tex: '\\dv{E}{t} = m v\\,\\dv{v}{t} + \\dv{V}{x}\\,\\dv{x}{t}', at: 1, note: 'chain rule on each term' },
            { tex: '= v\\,(m a) + v\\,\\dv{V}{x}', at: 2, note: '$\\dd v/\\dd t = a$ and $\\dd x/\\dd t = v$' },
            { tex: '= v\\,\\big(m a - F\\big) = 0', at: 3, box: true, note: 'because $\\dd V/\\dd x = -F$, and Newton says $ma = F$' }
          ]
        },
        say: ['Add the two energies. The total energy E is one half m v squared, plus V of x. Watch what happens to it as the particle moves.', 'Differentiate with respect to time, using the chain rule on each term.', 'The rate of change of v is the acceleration, and the rate of change of x is the velocity. Factor out v.', 'The slope of V is minus F, so the bracket is m a minus F, which Newton’s law makes zero. In words: energy moves between kinetic and potential, but the total never changes.'],
        hold: 1.2
      },
      {
        section: 'Turning points',
        show: { type: 'sim', title: 'A ball in a well', sim: 'm6pWell', config: { V: 'lopsided', E: 1.6, energyLine: false, bars: false, turning: false }, cues: { 1: { energyLine: true }, 2: { bars: true }, 3: { turning: true }, 4: { E: 2.5, t0cue: 4 } }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Here is a ball moving in a lopsided well. Its height on the curve shows its potential energy, and it rolls back and forth.', 'The gold line is its total energy, which stays fixed.', 'At each moment, the gap between the gold line and the curve is the kinetic energy, shown by the teal bar. It is largest at the bottom, where the ball moves fastest.', 'Where the curve meets the gold line, the kinetic energy is zero. The ball stops and turns back. These are the turning points.', 'Give the ball more energy, and the turning points move outward. It ranges farther before turning.'],
        hold: 0.5,
        ask: { q: 'In a potential well, where is the ball moving fastest?', choices: ['At the turning points', 'At the bottom of the well, where $V$ is lowest', 'Where the curve is steepest', 'It moves at the same speed everywhere'], answer: 1, explain: 'The kinetic energy is $E - V(x)$, so it is largest where $V$ is smallest. The steepest point is where the force, and so the acceleration, is largest, which is a different thing from the speed. At the turning points the ball is momentarily at rest.' }
      },
      {
        show: {
          type: 'eq', title: 'Where a particle can go',
          lines: [
            { tex: 'K = E - V(x) \\;\\ge\\; 0', at: 0, note: 'kinetic energy can never be negative' },
            { tex: 'V(x_{\\text{turn}}) = E', at: 1, box: true, note: 'the turning points' },
            { tex: 'v = \\sqrt{\\frac{2\\,\\big(E - V(x)\\big)}{m}}', at: 2, note: 'the speed anywhere in the allowed region' }
          ]
        },
        say: ['Kinetic energy can never be negative, so a classical particle can only be where V of x is at most E. That is the allowed region.', 'Its edges, where V equals E, are the turning points.', 'Inside, the speed follows from the energy alone: solve one half m v squared equals E minus V for v. In words: the energy line tells you where the particle can go, and how fast it moves there.'],
        hold: 1.2
      },
      {
        section: 'The Hamiltonian',
        show: {
          type: 'canvas', title: 'The Hamiltonian',
          draw(g, s) {
            const c = g.c, G = g.frame(760, 170, 430, 430, [-2.2, 2.2], [-2.2, 2.2]), k = 2.25, m = 1, w0 = Math.sqrt(k / m);
            g.tex('e1', 'E = \\frac{p^2}{2m} + V(x)', 360, 250, { size: 38, alpha: g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) g.rect(150, 320, 420, 100, { color: c.purple, width: 2, alpha: a1 });
            g.tex('h1', 'H(x, p) = \\frac{p^2}{2m} + V(x)', 360, 370, { size: 38, alpha: a1 });
            g.md('h2', 'the energy as a function of position and momentum', 360, 455, { size: 22, color: c.fg2, alpha: a1 });
            g.md('h3', 'In quantum mechanics, $p$ becomes an operator, and $H$ becomes the energy operator of the Schrödinger equation.', 360, 560, { size: 22, color: c.fg2, width: 480, alpha: g.alpha(s, 3) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.line(G.x, G.Y(0), G.x + G.w, G.Y(0), { color: c.axis, width: 1.5, alpha: a2 });
              g.line(G.X(0), G.y, G.X(0), G.y + G.h, { color: c.axis, width: 1.5, alpha: a2 });
              g.text('x', G.x + G.w - 8, G.Y(0) - 16, { font: 'mono', size: 20, color: c.fg2, alpha: a2 });
              g.text('p', G.X(0) + 12, G.y + 12, { font: 'mono', size: 20, color: c.fg2, alpha: a2 });
              [0.5, 1, 2].forEach((E, i) => {
                const A = Math.sqrt(2 * E / k), B = Math.sqrt(2 * m * E), pts = [];
                for (let j = 0; j <= 120; j++) { const t = TAU * j / 120; pts.push([G.X(A * Math.cos(t)), G.Y(B * Math.sin(t))]); }
                g.poly(pts, { color: i === 2 ? c.gold : c.fg3, width: i === 2 ? 3 : 1.5, alpha: a2 });
              });
              const E = 2, A = Math.sqrt(2 * E / k), t = since(s, 2);
              const xq = A * Math.cos(w0 * t), pq = -m * w0 * A * Math.sin(w0 * t);
              g.dot(G.X(xq), G.Y(pq), { r: 9, color: c.purple, alpha: a2 });
              g.md('he', '$H = E$: one closed curve for each energy', G.X(0), G.y + G.h + 34, { size: 21, color: c.gold, alpha: a2 });
            }
          }
        },
        say: ['Write the total energy with momentum in place of velocity: p squared over two m, plus V of x.', 'Written this way, as a function of position and momentum, the energy is called the Hamiltonian, H, after the mathematician William Rowan Hamilton.', 'Energy conservation says H stays equal to E. For a spring, that is an oval in the plane of x and p, and the particle’s state travels around it. Each energy has its own curve.', 'In quantum mechanics, this same expression, with momentum turned into an operator, becomes the energy operator at the heart of the Schrödinger equation.'],
        hold: 0.5
      },
      {
        section: 'The oscillator',
        show: {
          type: 'eq', title: 'The harmonic oscillator',
          lines: [
            { tex: 'V = \\tfrac12\\,k x^2, \\qquad F = -kx', at: 0, note: '$k$: stiffness, in newtons per meter' },
            { tex: 'm\\,\\dv{^2 x}{t^2} = -kx \\;\\;\\Longrightarrow\\;\\; \\dv{^2 x}{t^2} = -\\omega^2 x, \\quad \\omega = \\sqrt{k/m}', at: 1, note: 'divide by $m$' },
            { tex: 'x(t) = A\\cos\\omega t', at: 2, note: 'two derivatives give $-\\omega^2 A\\cos\\omega t$ (Lesson M4.2)' },
            { tex: 'T = \\frac{2\\pi}{\\omega} = 2\\pi\\sqrt{\\frac{m}{k}}', at: 3, box: true, note: 'no $A$ anywhere' }
          ]
        },
        say: ['The most important potential is the parabola of a spring: V equals one half k x squared, with force minus k x. Here k is the stiffness of the spring.', 'Newton’s law, divided by m, says x double prime equals minus omega squared x, where omega is the square root of k over m.', 'Lesson M4.2 solved this: x equals A cosine omega t, where the amplitude A is the largest distance from the center.', 'The motion repeats when omega t grows by two pi, so the period is two pi times the square root of m over k. The amplitude does not appear.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Big swing or small, the same period',
          draw(g, s) {
            const c = g.c, F = g.frame(160, 165, 960, 290, [-2.6, 2.6], [-0.15, 3.6]), Tp = 4.5, w0 = TAU / Tp, V = x => 0.5 * x * x;
            const xs = [], Vs = [];
            for (let i = 0; i <= 200; i++) { const x = -2.6 + 5.2 * i / 200; xs.push(x); Vs.push(V(x)); }
            g.potential(F, xs, Vs, { base: -0.15, alpha: 0.45 });
            g.path(F, xs, Vs, { color: c.fg2, width: 2.5 });
            const t = s.T, A1 = 0.8, A2 = 2.3, x1 = A1 * Math.cos(w0 * t), x2 = A2 * Math.cos(w0 * t);
            g.dot(F.X(x2), F.Y(V(x2)), { r: 13, color: c.purple });
            g.dot(F.X(x1), F.Y(V(x1)), { r: 13, color: c.teal });
            // traces of x(t) for both
            const G = g.frame(160, 500, 960, 120, [Math.max(0, t - 13.5), Math.max(13.5, t)], [-2.6, 2.6]);
            g.grid(G, { yticks: [0], ylabels: false, xticks: false });
            const n = 300, ts = [], y1 = [], y2 = [];
            for (let i = 0; i <= n; i++) { const tt = G.xr[0] + (Math.min(t, G.xr[1]) - G.xr[0]) * i / n; ts.push(tt); y1.push(A1 * Math.cos(w0 * tt)); y2.push(A2 * Math.cos(w0 * tt)); }
            g.path(G, ts, y2, { color: c.purple, width: 2.5 });
            g.path(G, ts, y1, { color: c.teal, width: 2.5 });
            g.text('x(t) for both balls', G.x, G.y - 14, { font: 'mono', size: 16, color: c.fg3 });
            g.text('time →', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 16, color: c.fg3, align: 'right' });
            g.md('per', 'both periods: $4.5$ s', F.x + F.w, F.y - 4, { size: 22, color: c.gold, anchor: 'e', alpha: g.alpha(s, 1) });
          }
        },
        say: ['Watch two balls in the same parabola, one with a small swing and one with a large swing.', 'They pass the bottom together, every time. The larger swing covers more distance, but it also moves faster, and the two effects cancel exactly.', 'This is why a pendulum clock keeps time as its swing slowly dies down, at least for small swings. In the lopsided well from earlier, the period would change with the energy.'],
        hold: 0.5,
        ask: { q: 'A mass on a spring has a period of 2.0 s when it swings 5 cm to each side. What is its period when it swings 10 cm to each side?', choices: ['1.0 s', '2.0 s', '2.8 s', '4.0 s'], answer: 1, explain: 'The period $2\\pi\\sqrt{m/k}$ contains only the mass and the stiffness, not the amplitude. Doubling the swing doubles the distance and the top speed together, so each trip takes the same time.' }
      },
      {
        section: 'Units',
        show: {
          type: 'table', title: 'The electron volt', note: '$1\\ \\text{eV} = 1.602\\times10^{-19}\\ \\text{J}$', noteAt: 1,
          head: ['', 'in joules', 'in electron volts'],
          rows: [
            ['the car from before', '$3.0\\times10^{5}$ J', '$1.9\\times10^{24}$ eV'],
            ['an electron through a 1.5 V battery', '$2.4\\times10^{-19}$ J', '$1.5$ eV'],
            ['a typical chemical bond', 'about $5\\times10^{-19}$ J', 'a few eV'],
            ['removing the electron from hydrogen', '$2.18\\times10^{-18}$ J', '$13.6$ eV']
          ],
          at: [1, 2, 3, 3]
        },
        say: ['Joules are far too big for atoms, so atomic physics uses the electron volt: the energy an electron gains when it crosses a potential difference of one volt.', 'One electron volt is one point six oh two times ten to the minus nineteen joules. The car carries about two times ten to the twenty-four of them.', 'An electron pushed through a one and a half volt battery gains one and a half electron volts.', 'Chemical bonds are a few electron volts, and pulling the electron out of a hydrogen atom takes thirteen point six. These are the energies of the rest of this course.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Joules to electron volts',
          lines: [
            { tex: 'K = \\tfrac12\\,(9.11\\times10^{-31}\\ \\text{kg})\\,(1.0\\times10^{6}\\ \\text{m/s})^2', at: 0, note: 'an electron at a million meters per second' },
            { tex: '= 4.56\\times10^{-19}\\ \\text{J}', at: 1 },
            { tex: '= \\frac{4.56\\times10^{-19}}{1.602\\times10^{-19}}\\ \\text{eV} \\approx 2.8\\ \\text{eV}', at: 2, box: true, note: 'divide by the joules in one electron volt' }
          ]
        },
        say: ['As an example, take an electron, whose mass is nine point one one times ten to the minus thirty-one kilograms, moving at a million meters per second.', 'Its kinetic energy is four point five six times ten to the minus nineteen joules.', 'Divide by the joules in one electron volt: about two point eight electron volts, a typical atomic energy.'],
        hold: 0.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Momentum $p = mv$; Newton’s law $F = \\dd p/\\dd t$; kinetic energy $K = p^2/2m$.',
            'A potential energy gives the force $F = -\\dd V/\\dd x$, which points downhill.',
            'The total energy $E = K + V$ is conserved. The particle stays where $V \\le E$, and turns back where $V = E$.',
            'The Hamiltonian $H = p^2/2m + V(x)$ is the energy in terms of $x$ and $p$. An oscillator’s period $2\\pi\\sqrt{m/k}$ does not depend on its amplitude.'
          ]
        },
        say: ['To recap.', 'Momentum is mass times velocity, force is its rate of change, and kinetic energy is p squared over two m.', 'A potential energy gives a force equal to minus its slope, pointing downhill.', 'Total energy is conserved, so a particle stays where V is at most E, and turns back where V equals E.', 'And the energy written in terms of position and momentum is the Hamiltonian. Quantum mechanics starts from it, and its particles will even be found beyond the turning points.']
      }
    ],
    explore: [
      {
        sim: 'm6pWell', title: 'A ball in a potential well',
        config: { V: 'harmonic', E: 2, m: 1, k: 1 },
        intro: 'Units are kilograms, meters, seconds, and joules. The ball starts at rest at the left turning point and moves by Newton’s law, with its height on the curve showing $V(x)$. The teal bar is the kinetic energy $K = E - V$, the gold line is the total energy $E$, and the readouts show the turning points and the period. In the lopsided well the energy is capped at 2.9 J, since above 3 J the ball would escape to the right.',
        tasks: [
          'With the **Harmonic** well ($k = 1$ N/m, $m = 1$ kg), set $E = 2$ J. Predict the turning points from $\\tfrac12 kx^2 = E$ before you read them.',
          'Still in the harmonic well, predict the period for $m = 1$ kg and then for $m = 4$ kg, using $2\\pi\\sqrt{m/k}$. Check the readout. Then change $E$: does the period change?',
          'Choose **Lopsided**. Compare the period at $E = 1$ J and at $E = 2.5$ J. Which way does it change, and where does the ball spend most of its time at the higher energy?',
          'Choose **Double well**. Read the barrier height from the graph. Set $E$ a little below it, then a little above it, and describe the motion in each case. What happens to the period just above the barrier?',
          'Turn on **Phase space**. Predict the shape of the curve $H(x, p) = E$ in the harmonic well. Then choose **Box** and explain why its curve is nearly a rectangle.'
        ]
      }
    ],
    examples: [
      {
        title: 'A cart in a quartic well',
        prompt: 'A 2.0 kg cart moves without friction in the potential $V(x) = (0.50\\ \\text{J/m}^4)\\,x^4$, with total energy $E = 8.0$ J. Find the turning points, the fastest speed, the speed at $x = 1.0$ m, the force at $x = 1.5$ m, and the momentum at the bottom.',
        steps: [
          '**Turning points.** Set $V = E$: $0.50\\,x^4 = 8.0$, so $x^4 = 16$ and $x = \\pm 2.0$ m.',
          '**Fastest point.** $K = E - V$ is largest where $V$ is smallest, at $x = 0$, where $K = 8.0$ J.',
          '**Fastest speed.** $v = \\sqrt{2K/m} = \\sqrt{2(8.0)/2.0} = \\sqrt{8} \\approx 2.83$ m/s.',
          '**At $x = 1.0$ m.** $V = 0.50$ J, so $K = 7.5$ J and $v = \\sqrt{2(7.5)/2.0} \\approx 2.74$ m/s. The quartic well is very flat near the bottom, so the cart has barely slowed.',
          '**Force at $x = 1.5$ m.** $F = -\\dd V/\\dd x = -4(0.50)x^3 = -2.0\\,x^3 = -6.75$ N, pointing back toward the center.',
          '**Momentum at the bottom.** $p = mv = 2.0 \\times 2.83 = 5.66$ kg·m/s.',
          '**Check.** $p^2/2m = 32/4.0 = 8.0$ J, the full energy, as it must be at the bottom.'
        ],
        takeaway: 'Turning points come from $V = E$, speeds from $K = E - V$, and forces from the slope of $V$. No equation of motion needs to be solved.'
      },
      {
        title: 'An electron from a 150-volt gun',
        prompt: 'An electron starts at rest and is accelerated through a potential difference of 150 V. Find its kinetic energy in eV and in joules, its speed, and its momentum. Use $m_e = 9.11\\times10^{-31}$ kg and $1\\ \\text{eV} = 1.602\\times10^{-19}$ J.',
        steps: [
          '**Energy in eV.** Crossing 150 V gives the electron $K = 150$ eV, by the definition of the electron volt.',
          '**In joules.** $K = 150 \\times 1.602\\times10^{-19}\\ \\text{J} = 2.40\\times10^{-17}$ J.',
          '**Speed.** $v = \\sqrt{2K/m_e} = \\sqrt{2(2.40\\times10^{-17})/(9.11\\times10^{-31})}\\ \\text{m/s} = 7.26\\times10^{6}$ m/s.',
          '**Is it slow enough?** Light travels at $3.00\\times10^{8}$ m/s, so $v/c = 0.024$. The formulas $p = mv$ and $K = \\tfrac12 mv^2$ are fine at this speed.',
          '**Momentum.** $p = m_e v = (9.11\\times10^{-31})(7.26\\times10^{6}) = 6.62\\times10^{-24}$ kg·m/s.',
          '**Check.** $p^2/2m_e = (6.62\\times10^{-24})^2/(1.822\\times10^{-30}) = 2.40\\times10^{-17}$ J, the energy we started from.'
        ],
        takeaway: 'Electron volts and joules differ by the factor $1.602\\times10^{-19}$. Lesson P.3 turns this momentum into a wavelength, about the size of an atom.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Momentum', prompt: 'A 57 g tennis ball leaves a racket at 50 m/s. Find its momentum in kg·m/s.', answer: 2.85, units: 'kg·m/s', hints: ['Convert the mass to kilograms first: 57 g = 0.057 kg.'], solution: '$p = mv = (0.057\\ \\text{kg})(50\\ \\text{m/s}) = 2.85$ kg·m/s.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Kinetic energy', prompt: 'An object of mass 2.0 kg has momentum 6.0 kg·m/s. Find its kinetic energy in joules, using $K = p^2/2m$.', answer: 9, units: 'J', hints: ['$p^2 = 36$ and $2m = 4.0$.'], solution: '$K = p^2/2m = 36/4.0 = 9.0$ J. Check with velocity: $v = p/m = 3.0$ m/s, and $\\tfrac12(2.0)(3.0)^2 = 9.0$ J.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Electron volts', prompt: 'Convert $3.2\\times10^{-19}$ J to electron volts. Use $1\\ \\text{eV} = 1.602\\times10^{-19}$ J.', answer: 1.9975, units: 'eV', hints: ['Divide by the joules in one electron volt.'], solution: '$3.2\\times10^{-19}/1.602\\times10^{-19} = 2.0$ eV, the energy of a photon of red-orange light, as Lesson P.3 will show.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Turning points', prompt: 'A mass on a spring with stiffness $k = 50$ N/m has total energy 0.25 J. How far from the center are its turning points, in meters?', answer: 0.1, units: 'm', hints: ['At a turning point all the energy is potential: $\\tfrac12 kx^2 = E$.'], solution: '$x = \\sqrt{2E/k} = \\sqrt{2(0.25)/50} = \\sqrt{0.010} = 0.10$ m, so the mass swings between $-10$ cm and $+10$ cm.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Speed from energy', prompt: 'A 0.50 kg ball moves in the potential $V(x) = (4.0\\ \\text{J/m}^2)\\,x^2$ with total energy 2.0 J. How fast is it moving at $x = 0.50$ m, in m/s?', answer: 2, units: 'm/s', hints: ['$V(0.50) = 4.0 \\times 0.25 = 1.0$ J, so $K = E - V$.'], solution: '$V = 1.0$ J, so $K = 2.0 - 1.0 = 1.0$ J and $v = \\sqrt{2K/m} = \\sqrt{2(1.0)/0.50} = 2.0$ m/s. Check: the turning points are at $x = \\pm\\sqrt{2.0/4.0} = \\pm 0.71$ m, so $x = 0.50$ m is inside the allowed region.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'Force from a potential', prompt: 'A particle moves in $V(x) = Ax^2 - Bx^4$, with $A$ and $B$ positive constants. Find the force $F(x)$. Enter it using `A`, `B`, and `x`.', answer: '-2*A*x + 4*B*x^3', vars: { A: [0.5, 3], B: [0.1, 2], x: [-2, 2] }, placeholder: '-2*A*x + ...', hints: ['$F = -\\dd V/\\dd x$. Differentiate each term, then flip the sign.'], solution: '$\\dd V/\\dd x = 2Ax - 4Bx^3$, so $F = -2Ax + 4Bx^3$. Near $x = 0$ the force is about $-2Ax$, a restoring force like a spring. Far out the $x^3$ term wins and pushes outward: the hill of $-Bx^4$ lets the particle escape if its energy exceeds the top, $V = A^2/4B$ at $x^2 = A/2B$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Period', prompt: 'A 0.20 kg mass hangs on a spring with $k = 80$ N/m. Find the period of its oscillation in seconds.', answer: 0.31416, units: 's', hints: ['$T = 2\\pi\\sqrt{m/k}$.'], solution: '$T = 2\\pi\\sqrt{0.20/80} = 2\\pi\\sqrt{0.0025} = 2\\pi(0.050) = 0.314$ s, about three swings per second, whatever the amplitude.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'An atom-sized oscillator', prompt: 'A simple model treats an electron in an atom as a mass on a spring. If it oscillates with angular frequency $\\omega = 2.0\\times10^{16}$ rad/s and amplitude 0.10 nm, what is its energy in eV? Use $m_e = 9.11\\times10^{-31}$ kg and $1\\ \\text{eV} = 1.602\\times10^{-19}$ J.', answer: 11.373, units: 'eV', hints: ['At a turning point all the energy is potential: $E = \\tfrac12 kA^2$ with $k = m\\omega^2$.', 'So $E = \\tfrac12 m\\omega^2A^2$. Convert 0.10 nm to $1.0\\times10^{-10}$ m.'], solution: '$E = \\tfrac12 m_e\\omega^2A^2 = \\tfrac12(9.11\\times10^{-31})(2.0\\times10^{16})^2(1.0\\times10^{-10})^2\\ \\text{J} = 1.82\\times10^{-18}$ J, which is $1.82\\times10^{-18}/1.602\\times10^{-19} = 11.4$ eV. That is the scale of atomic energies, a sign that this crude classical model has the right sizes, even though Unit 4 replaces it.' },
      { id: 'p9', level: 3, type: 'open', tag: 'A V-shaped well', prompt: 'A particle of mass $m$ moves in $V(x) = F_0|x|$, a V-shaped well with constant force of size $F_0$ pushing toward $x = 0$. Show that its period is $T = 4\\sqrt{2mE}/F_0$, so that, unlike the oscillator, the period grows with the energy.', hints: ['Find the turning point $x_t$ from $F_0x_t = E$.', 'From the turning point the particle starts at rest and falls toward the center with constant acceleration $F_0/m$. How long does it take to cover $x_t$?'], solution: 'The turning points are at $x_t = \\pm E/F_0$. Starting from rest at $x_t$, the particle has constant acceleration $F_0/m$ toward the center, so it covers the distance $x_t$ in a time $t_1$ with $x_t = \\tfrac12(F_0/m)t_1^2$, that is, $t_1 = \\sqrt{2mx_t/F_0} = \\sqrt{2mE}/F_0$. A full period is four such legs (center to each turning point and back), so $T = 4\\sqrt{2mE}/F_0$. Doubling the energy multiplies the period by $\\sqrt2$. In the parabola the force grows with distance, which exactly compensates for the longer trip; here it does not.' }
    ],
    keyIdeas: [
      'Momentum is $p = mv$, Newton’s second law is $F = \\dd p/\\dd t$, and kinetic energy is $K = \\tfrac12 mv^2 = p^2/2m$.',
      'A potential energy $V(x)$ gives the force $F = -\\dd V/\\dd x$, which points downhill and vanishes at the bottom of a well.',
      'The total energy $E = K + V$ is conserved. A classical particle stays where $V(x) \\le E$, moves fastest where $V$ is lowest, and turns back where $V = E$.',
      'The Hamiltonian $H(x, p) = p^2/2m + V(x)$ is the energy written in terms of position and momentum. A harmonic oscillator has period $2\\pi\\sqrt{m/k}$, independent of amplitude.',
      'Atomic energies are measured in electron volts: $1\\ \\text{eV} = 1.602\\times10^{-19}$ J.'
    ],
    equations: [
      { label: 'Momentum and Newton’s law', tex: 'p = mv, \\qquad F = \\dv{p}{t}' },
      { label: 'Kinetic energy', tex: 'K = \\tfrac12 mv^2 = \\frac{p^2}{2m}' },
      { label: 'Force from a potential', tex: 'F = -\\dv{V}{x}' },
      { label: 'The Hamiltonian', tex: 'H(x, p) = \\frac{p^2}{2m} + V(x) = E' },
      { label: 'Oscillator period', tex: 'T = 2\\pi\\sqrt{m/k}, \\qquad \\omega = \\sqrt{k/m}' },
      { label: 'Electron volt', tex: '1\\ \\text{eV} = 1.602\\times10^{-19}\\ \\text{J}' }
    ],
    terms: [
      { term: 'Momentum', def: 'Mass times velocity, $p = mv$. Force is its rate of change.' },
      { term: 'Kinetic energy', def: 'The energy of motion, $K = \\tfrac12 mv^2 = p^2/2m$.' },
      { term: 'Potential energy', def: 'Energy stored by position, $V(x)$. Its negative slope is the force.' },
      { term: 'Turning point', def: 'A position where $V(x) = E$: the kinetic energy is zero and the particle reverses.' },
      { term: 'Hamiltonian', def: 'The total energy written as a function of position and momentum, $H = p^2/2m + V(x)$.' },
      { term: 'Harmonic oscillator', def: 'A particle in the potential $\\tfrac12 kx^2$. It oscillates with angular frequency $\\omega = \\sqrt{k/m}$ at any amplitude.' },
      { term: 'Electron volt', def: 'The energy an electron gains crossing one volt, $1.602\\times10^{-19}$ J.' }
    ],
    further: ['Lesson P.2 turns from particles to waves: wavelength, frequency, and interference.']
  });

  // ======================================================================
  // P.2 Waves
  // ======================================================================
  // the wave clock for the "describing a wave" scene: it pauses between cues 1 and 3, so the snapshot can be measured
  const waveClock = s => { const c1 = s.cues[1] === undefined ? 1e9 : s.cues[1], c3 = s.cues[3] === undefined ? 1e9 : s.cues[3]; if (s.cue < 1) return s.T; if (s.cue < 3) return c1; return c1 + (s.T - c3); };
  QM.lesson({
    id: 'p1l2',
    title: 'Waves',
    hook: 'Wavelength, frequency, speed, the wave equation, standing waves, and interference.',
    objectives: [
      'Use $v = f\\lambda$, $k = 2\\pi/\\lambda$, and $\\omega = 2\\pi f$ to move between the numbers that describe a wave, and show that $A\\sin(kx - \\omega t)$ solves the wave equation when $\\omega = vk$.',
      'Explain how fixed ends allow only the wavelengths $2L/n$, and find the frequencies of a string’s standing waves.',
      'Predict bright and dark fringes from path differences, and use the two-slit spacing $\\lambda L/d$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part II · Lesson P.2', title: 'Waves', sub: 'Wavelength, frequency, the wave equation, and interference' },
        say: ['Light, sound, and, as this course will show, matter itself behave as waves.', 'This lesson sets out the language of waves: how to describe one, the equation waves obey, the standing waves that fit between fixed ends, and how two waves interfere.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Describing a wave: amplitude, wavelength, frequency', 'Speed, wave number, and angular frequency', 'The wave equation, and why a sine wave solves it', 'Standing waves on a string with fixed ends', 'Interference, two slits, and diffraction'] },
        say: ['Here is the plan.', 'First, the numbers that describe a wave.', 'Then its speed, and two more convenient numbers.', 'Then the equation waves obey, with a check that a sine wave solves it.', 'Then standing waves, which fit only at special wavelengths.', 'And finally interference, where two waves add, and diffraction, briefly.'],
        hold: 1
      },
      {
        section: 'Describing a wave',
        show: {
          type: 'canvas', title: 'A wave on a string',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 200, 1020, 300, [0, 9], [-1.25, 1.25]), A = 0.85, lam = 3, Tp = 2.6, k = TAU / lam, om = TAU / Tp;
            const t = waveClock(s), y = x => A * Math.sin(k * x - om * t);
            g.hline(F, 0, { color: c.axis, width: 1.2 });
            g.fn(F, y, { color: c.purple, width: 3.5, n: 600 });
            g.text('x', F.x + F.w + 10, F.Y(0), { font: 'mono', size: 20, color: c.fg2 });
            // a crest near x = 3.4 in the frozen snapshot
            const xc0 = (PI / 2 + om * t) / k, nC = Math.round((3.4 - xc0) / lam), xc = xc0 + nC * lam;
            const a1 = s.cue === 1 || s.cue === 2 ? g.alpha(s, 1) : 0, a2 = s.cue === 2 ? g.alpha(s, 2) : 0;
            if (a1 > 0) {
              g.line(F.X(xc), F.Y(0), F.X(xc), F.Y(A), { color: c.gold, width: 3, alpha: a1 });
              g.tex('A', 'A', F.X(xc) + 22, F.Y(A / 2), { size: 30, color: c.gold, alpha: a1 });
            }
            if (a2 > 0) {
              const yb = F.Y(A) - 34;
              g.line(F.X(xc), yb, F.X(xc + lam), yb, { color: c.teal, width: 3, alpha: a2 });
              g.line(F.X(xc), yb - 10, F.X(xc), yb + 10, { color: c.teal, width: 3, alpha: a2 });
              g.line(F.X(xc + lam), yb - 10, F.X(xc + lam), yb + 10, { color: c.teal, width: 3, alpha: a2 });
              g.tex('lam', '\\lambda', F.X(xc + lam / 2), yb - 26, { size: 32, color: c.teal, alpha: a2 });
            }
            const a3 = g.alpha(s, 3), xb = 6.6;
            if (a3 > 0) {
              g.vline(F, xb, { color: c.gold, width: 1.2, alpha: 0.5 * a3 });
              g.dot(F.X(xb), F.Y(y(xb)), { r: 11, color: c.gold, alpha: a3 });
              g.md('per', 'one full bob takes the period $T$; the frequency is $f = 1/T$', 640, 580, { size: 25, color: c.gold, alpha: a3 });
            }
            g.md('stay', 'Each bit of string only bobs. The **pattern** travels.', 640, 630, { size: 25, color: c.fg2, alpha: g.alpha(s, 4) });
            if (s.cue === 1 || s.cue === 2) g.text('paused', F.x + F.w, F.y - 18, { font: 'mono', size: 16, color: c.fg3, align: 'right' });
          }
        },
        say: ['A wave is a disturbance that travels. Here, a wave runs to the right along a string.', 'Freeze it for a moment. The amplitude, A, is the height of a crest above the middle.', 'The wavelength, lambda, is the distance from one crest to the next.', 'Now let it run, and watch the gold bead. It only moves up and down, and one full cycle takes a time called the period, T. The frequency, f, is the number of cycles per second, one over T.', 'Each bit of string just bobs in place. What travels is the pattern.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'How fast a wave travels',
          lines: [
            { tex: 'f = \\frac{1}{T}', at: 0, note: 'frequency, in hertz: cycles per second' },
            { tex: 'v = \\frac{\\lambda}{T} = f\\lambda', at: 1, box: true, note: 'in one period, the pattern moves one wavelength' },
            { tex: '\\text{sound: } \\lambda = \\frac{v}{f} = \\frac{343\\ \\text{m/s}}{440\\ \\text{Hz}} = 0.78\\ \\text{m}', at: 2 }
          ]
        },
        say: ['The frequency is one over the period, measured in hertz, cycles per second.', 'In one period, each crest moves forward by exactly one wavelength. So the speed is lambda over T, which is f times lambda.', 'For example, sound travels through air at about three hundred forty-three meters per second, so the note at four hundred forty hertz has a wavelength of seventy-eight centimeters.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Wave number and angular frequency',
          lines: [
            { tex: 'y(x, t) = A\\sin(kx - \\omega t)', at: 0, box: true },
            { tex: 'k = \\frac{2\\pi}{\\lambda}, \\qquad \\omega = 2\\pi f = \\frac{2\\pi}{T}', at: 1, note: 'radians of phase per meter, and per second' },
            { tex: 'kx - \\omega t = \\text{const} \\;\\Longrightarrow\\; k\\,\\dd x = \\omega\\,\\dd t \\;\\Longrightarrow\\; \\dv{x}{t} = \\frac{\\omega}{k}', at: 2, note: 'follow one crest' },
            { tex: '\\frac{\\omega}{k} = \\frac{2\\pi f}{2\\pi/\\lambda} = f\\lambda = v', at: 3 }
          ]
        },
        say: ['As a formula, the wave is y equals A sine of k x minus omega t, the traveling wave of Lesson M1.4.', 'The wave number k is two pi over lambda, and the angular frequency omega is two pi f. They count radians of phase per meter and per second.', 'A crest is a place where the phase stays fixed. Keeping k x minus omega t fixed means k d x equals omega d t, so the crest moves at omega over k.', 'And omega over k is f times lambda, the same speed as before.'],
        hold: 0.5
      },
      {
        section: 'The wave equation',
        show: {
          type: 'eq', title: 'The wave equation',
          lines: [
            { tex: '\\pdv{^2 y}{t^2} = v^2\\,\\pdv{^2 y}{x^2}', at: 1, box: true },
            { tex: '\\text{acceleration of each bit} \\;\\propto\\; \\text{bending of the string there}', at: 2, size: 28 },
            { tex: 'v = \\sqrt{F_T/\\mu}', at: 3, note: 'on a string: tension $F_T$ and mass per length $\\mu$' }
          ]
        },
        say: ['Many waves obey one equation, met in Lesson M4.5: the wave equation.', 'The second time derivative of the displacement y equals v squared times its second derivative in x.', 'In words: each bit of string accelerates in proportion to how sharply the string bends there, toward the inside of the bend.', 'On a string the speed is the square root of the tension over the mass per unit length. A tighter or lighter string carries faster waves.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'A sine wave solves it, if its speed is right', size: 'sm',
          lines: [
            { tex: 'y = A\\sin(kx - \\omega t)', at: 0 },
            { tex: '\\pdv{y}{t} = -\\omega A\\cos(kx - \\omega t), \\qquad \\pdv{^2 y}{t^2} = -\\omega^2 A\\sin(kx - \\omega t) = -\\omega^2 y', at: 1, note: 'chain rule, twice' },
            { tex: '\\pdv{y}{x} = kA\\cos(kx - \\omega t), \\qquad \\pdv{^2 y}{x^2} = -k^2 A\\sin(kx - \\omega t) = -k^2 y', at: 2 },
            { tex: '-\\omega^2 y = v^2\\,(-k^2 y) \\quad\\Longrightarrow\\quad \\omega = vk', at: 3, box: true }
          ]
        },
        say: ['Now check that a sine wave solves it.', 'Differentiate twice with respect to time. By the chain rule, each derivative brings out a factor of omega, and the result is minus omega squared times y.', 'Differentiating twice with respect to x gives minus k squared times y.', 'Substitute both into the wave equation. It holds exactly when omega equals v times k. In words: any sine wave works, provided omega over k is the wave speed.'],
        hold: 1.2
      },
      {
        section: 'Standing waves',
        show: {
          type: 'eq', title: 'Two opposite waves make a standing wave',
          lines: [
            { tex: 'A\\sin(kx - \\omega t) + A\\sin(kx + \\omega t)', at: 0, note: 'equal waves, moving in opposite directions' },
            { tex: '\\sin a + \\sin b = 2\\sin\\tfrac{a + b}{2}\\,\\cos\\tfrac{a - b}{2}', at: 1, note: 'a trigonometric identity' },
            { tex: '= 2A\\,\\sin(kx)\\,\\cos(\\omega t)', at: 2, box: true, note: '$\\tfrac{a+b}{2} = kx$ and $\\tfrac{a-b}{2} = -\\omega t$; cosine is even' },
            { tex: '\\text{nodes where } \\sin kx = 0: \\quad x = 0,\\ \\tfrac{\\lambda}{2},\\ \\lambda,\\ \\dots', at: 3 }
          ]
        },
        say: ['A string fixed at both ends reflects waves back and forth, so it carries two equal waves moving in opposite directions. Add them.', 'Use the identity for a sum of sines: twice the sine of the average, times the cosine of half the difference.', 'The average of the phases is k x, and half their difference is minus omega t. So the sum is two A sine k x, times cosine omega t.', 'The shape stays put, and only its height oscillates: a standing wave. Where sine k x is zero, the string never moves. These are the nodes, half a wavelength apart.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Fixed ends choose the wavelengths',
          lines: [
            { tex: 'y(0, t) = 0', at: 0, note: '$\\sin 0 = 0$, so this end is fine already' },
            { tex: 'y(L, t) = 0 \\;\\Longrightarrow\\; \\sin kL = 0 \\;\\Longrightarrow\\; kL = n\\pi', at: 1, note: '$n = 1, 2, 3, \\dots$' },
            { tex: '\\lambda_n = \\frac{2L}{n}, \\qquad f_n = \\frac{v}{\\lambda_n} = n\\,\\frac{v}{2L}', at: 2, box: true }
          ]
        },
        say: ['Now fix the string at x equals zero and at x equals L. The first condition already holds, since sine of zero is zero.', 'The second needs sine k L equal to zero, so k L must be a whole number times pi. This is the boundary-value problem of Lesson M4.4.', 'So the wavelengths are two L over n, and the frequencies are whole-number multiples of v over two L. In words: only whole numbers of half wavelengths fit between the ends.'],
        hold: 1.2,
        ask: { q: 'A guitar string’s lowest frequency is 110 Hz. What is the frequency of its third standing wave, $n = 3$?', choices: ['36.7 Hz', '110 Hz', '330 Hz', '990 Hz'], answer: 2, explain: 'The frequencies are $f_n = n\\,v/2L = n f_1$, so $f_3 = 3 \\times 110 = 330$ Hz. Its wavelength is a third of the fundamental’s, and the wave speed on the string is the same.' }
      },
      {
        show: { type: 'sim', title: 'Standing waves on a string', sim: 'm6pString', config: { mode: 'standing', free: true, freeLambda: 2.7 }, cues: { 1: { n: 1 }, 2: { n: 2 }, 3: { n: 3 } }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Here is a string two meters long. A wavelength that does not fit would force the far end to move, which a fixed end cannot do.', 'With exactly half a wavelength between the ends, the string swings in one piece: the fundamental, n equals one.', 'Two halves, with a node in the middle, vibrate at twice the frequency.', 'And three halves vibrate at three times the frequency. A guitar string sounds several of these at once, and their mixture gives the instrument its tone.'],
        hold: 0.5
      },
      {
        section: 'Interference',
        show: {
          type: 'eq', title: 'Waves add',
          lines: [
            { tex: 'y = y_1 + y_2', at: 0, note: 'superposition' },
            { tex: '\\Delta\\phi = \\frac{2\\pi}{\\lambda}\\,\\Delta r', at: 1, note: 'the phase shift from a path difference $\\Delta r$' },
            { tex: 'I \\propto \\big|A e^{i\\phi_1} + A e^{i\\phi_2}\\big|^2 = 2A^2\\,(1 + \\cos\\Delta\\phi)', at: 2, note: 'adding arrows, Lesson M1.4' },
            { tex: '\\Delta r = n\\lambda: \\text{ bright}, \\qquad \\Delta r = (n + \\tfrac12)\\lambda: \\text{ dark}', at: 3, box: true }
          ]
        },
        say: ['When two waves meet, their displacements add. This is called superposition.', 'Waves that traveled different distances arrive out of step. A path difference delta r shifts the phase by two pi delta r over lambda.', 'Lesson M1.4 added such waves as arrows. The intensity, the brightness or loudness a detector measures, is two A squared times one plus the cosine of the phase difference.', 'So where the path difference is a whole number of wavelengths, the waves reinforce. Where it is a whole number plus a half, they cancel.'],
        hold: 0.5
      },
      {
        show: { type: 'sim', title: 'Two sources, one screen', sim: 'phasor', config: { mode: 'interference', lambda: 1.5, d: 5, sweep: true }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Here are two sources sending out waves of the same wavelength. Purple marks crests, and teal marks troughs.', 'Along some directions crests meet crests, and the screen on the right is bright. Along others crests meet troughs, and it is dark.', 'The inset adds the two arrows that arrive at the gold probe as it sweeps along the screen.'],
        hold: 0.5
      },
      {
        show: {
          type: 'canvas', title: 'Two slits, and the fringe spacing',
          draw(g, s) {
            const c = g.c, sx = 250, cy = 400, d = 110, th = 0.23, Lx = 720;
            const y1 = cy - d / 2, y2 = cy + d / 2, ux = Math.cos(th), uy = -Math.sin(th), yP = cy - Lx * Math.tan(th);
            // the barrier with two slits, and the far screen
            g.rect(sx - 6, 170, 12, y1 - 10 - 170, { fill: c.potentialLine });
            g.rect(sx - 6, y1 + 10, 12, y2 - 10 - (y1 + 10), { fill: c.potentialLine });
            g.rect(sx - 6, y2 + 10, 12, 610 - (y2 + 10), { fill: c.potentialLine });
            g.line(sx + Lx, 170, sx + Lx, 610, { color: c.fg2, width: 3 });
            g.text('screen', sx + Lx, 630, { font: 'mono', size: 16, color: c.fg3, align: 'center' });
            const a0 = g.alpha(s, 0);
            g.line(sx - 40, y1, sx - 40, y2, { color: c.fg2, width: 2, alpha: a0 });
            g.tex('d', 'd', sx - 60, cy, { size: 28, color: c.fg2, alpha: a0 });
            g.line(sx, 655, sx + Lx, 655, { color: c.fg3, width: 1.5, alpha: a0 });
            g.line(sx, 647, sx, 663, { color: c.fg3, width: 1.5, alpha: a0 }); g.line(sx + Lx, 647, sx + Lx, 663, { color: c.fg3, width: 1.5, alpha: a0 });
            g.tex('L', 'L', sx + Lx / 2, 640, { size: 24, color: c.fg2, alpha: a0 });
            // two nearly parallel rays to one point on the screen
            g.arrow(sx, y1, sx + Lx - 4, yP, { color: c.sky, width: 2.5, alpha: a0 });
            g.arrow(sx, y2, sx + Lx - 4, yP + 3, { color: c.coral, width: 2.5, alpha: a0 });
            g.line(sx, cy, sx + Lx, cy, { color: c.axis, width: 1.2, alpha: a0 });
            g.line(sx, cy, sx + Lx, yP, { color: c.fg3, width: 1.2, alpha: 0.8 * a0 });
            const ctx = g.ctx; ctx.save(); ctx.globalAlpha = a0; ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, cy, 120, -th, 0); ctx.stroke(); ctx.restore();
            g.tex('th', '\\theta', sx + 140, cy - 16, { size: 26, color: c.fg2, alpha: a0 });
            // the extra path: foot of the perpendicular from slit 1 onto ray 2
            const a1 = g.alpha(s, 1), pj = (y1 - y2) * uy, fx = sx + pj * ux, fy = y2 + pj * uy;
            if (a1 > 0) {
              g.line(sx, y1, fx, fy, { color: c.fg2, width: 1.5, alpha: a1 });
              g.line(sx, y2, fx, fy, { color: c.gold, width: 5, alpha: a1 });
              g.md('dsin', 'extra path $d\\sin\\theta$', fx + 22, fy + 30, { size: 22, color: c.gold, anchor: 'w', alpha: a1 });
            }
            const a2 = g.alpha(s, 2);
            g.dot(sx + Lx, yP, { r: 8, color: c.purple, alpha: a2 });
            g.line(sx + Lx + 26, cy, sx + Lx + 26, yP, { color: c.purple, width: 2, alpha: a2 });
            g.tex('y', 'y', sx + Lx + 44, (cy + yP) / 2, { size: 28, color: c.purple, alpha: a2 });
            g.tex('f1', '\\sin\\theta \\approx \\dfrac{y}{L}', 1115, 290, { size: 30, alpha: a2 });
            g.tex('f2', '\\dfrac{d\\,y}{L} = n\\lambda', 1115, 385, { size: 30, alpha: g.alpha(s, 3) });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) g.rect(1025, 440, 180, 84, { color: c.purple, width: 2, alpha: a3 });
            g.tex('f3', '\\Delta y = \\dfrac{\\lambda L}{d}', 1115, 482, { size: 30, alpha: a3 });
            g.md('young', 'Thomas Young, early 1800s: light is a wave', 1115, 585, { size: 20, color: c.fg3, width: 220, alpha: g.alpha(s, 4) });
          }
        },
        say: ['For two narrow slits a distance d apart and a screen far away, at distance L, the two paths to a point on the screen are nearly parallel.', 'Their lengths differ by d sine theta, the gold side of this small triangle.', 'For small angles, sine theta is about y over L, where y is the height on the screen.', 'Bright fringes need d y over L to be a whole number of wavelengths, so neighboring bright fringes are lambda L over d apart.', 'In the early eighteen hundreds, Thomas Young used fringes like these to show that light is a wave, and to measure its wavelength.'],
        hold: 0.5
      },
      {
        show: {
          type: 'cards', title: 'Diffraction, in brief', cols: 3,
          cards: [
            { k: 'DIFFRACTION', head: 'Waves spread out past an opening', body: 'After a gap of width $a$, a wave spreads into an angle of about $\\lambda/a$.', at: 1 },
            { k: 'WHEN IT MATTERS', head: 'Openings near a wavelength', body: 'Sound, with $\\lambda \\approx 1$ m, bends around a doorway. Light, with $\\lambda \\approx 500$ nm, seems to travel in straight lines.', at: 2 },
            { k: 'WHY IT MATTERS HERE', head: 'Electrons diffract too', body: 'Lesson P.3 shows that electrons have wavelengths near the spacing of atoms, so crystals diffract them.', at: 3 }
          ]
        },
        say: ['One more wave effect is diffraction.', 'A wave that passes through an opening spreads out, into an angle of about the wavelength divided by the width of the opening.', 'So diffraction is strong only when the opening is not much bigger than the wavelength. Sound bends around a doorway, but light, with its tiny wavelength, seems to travel in straight lines.', 'Next lesson, electrons turn out to have wavelengths close to the spacing of atoms, so crystals diffract them the way slits diffract light.'],
        hold: 0.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A wave has amplitude $A$, wavelength $\\lambda$, period $T$, and frequency $f = 1/T$. It moves at $v = f\\lambda = \\omega/k$.',
            'The wave equation $\\partial_t^2 y = v^2\\,\\partial_x^2 y$ is solved by $A\\sin(kx - \\omega t)$ whenever $\\omega = vk$.',
            'Fixed ends allow only $\\lambda_n = 2L/n$: standing waves with frequencies $f_n = nv/2L$.',
            'Waves add. A path difference $\\Delta r$ shifts the phase by $2\\pi\\Delta r/\\lambda$, and two slits give fringes $\\lambda L/d$ apart.'
          ]
        },
        say: ['To recap.', 'A wave has an amplitude, a wavelength, and a frequency, and it travels at f times lambda.', 'The wave equation is solved by any sine wave whose omega over k equals the wave speed.', 'Fixed ends allow only whole numbers of half wavelengths, so a string has a ladder of frequencies.', 'And waves add, so path differences make bright and dark fringes. Next lesson, light and electrons turn out to be both waves and particles.']
      }
    ],
    explore: [
      {
        sim: 'm6pString', title: 'Waves on a string',
        config: { mode: 'travel', A: 0.6, lambda: 2, f: 0.5 },
        intro: 'In **Traveling wave**, the string shows $y = A\\sin(kx - \\omega t)$. The gold bead sits at $x = 1.5$ m, and its height over time is plotted below; the purple dots ride on the crests. In **Standing wave**, a string 2 m long is fixed at both ends, and waves on it travel at 2 m/s. Everything runs in real time.',
        tasks: [
          'In **Traveling wave**, predict the speed for $\\lambda = 2$ m and $f = 0.5$ Hz. Check the $v$ readout, then time one crest (purple dot) across 2 m of string.',
          'Double the frequency, keeping $\\lambda$ fixed. Predict what happens to the period of the bead and to the wave speed, then check both.',
          'Switch to **Standing wave**. Predict the frequency of mode $n = 4$ from $f_n = nv/2L$, then check the readout. How many nodes lie between the ends?',
          'Turn on **Try any wavelength**. Find, by sliding, every wavelength between 0.5 m and 5 m that fits. Compare your list with $2L/n$.',
          'With mode $n = 2$, turn on **Show the two traveling waves**. Find a moment when the string is perfectly flat. What are the two traveling waves doing then?'
        ]
      },
      {
        sim: 'phasor', title: 'Two-source interference',
        config: { mode: 'interference', lambda: 1.5, d: 5 },
        intro: 'Two sources on the left send out waves of wavelength $\\lambda$, and the screen is 30 cm away. Purple marks crests and teal marks troughs. The inset adds the two arrows that reach the gold probe.',
        tasks: [
          'Read the fringe spacing $\\lambda L/d$. Predict the new spacing if you halve the source separation $d$, then try it.',
          'Move the probe to the first dark fringe above the center. Predict the path difference in wavelengths before you read it.',
          'Set the phase of source 2 to $\\pi$. Predict what happens at the center of the screen, and explain it with the arrows in the inset.'
        ]
      }
    ],
    examples: [
      {
        title: 'A wire that weighs a load',
        prompt: 'Engineers watch the loads on bridges with vibrating-wire sensors: a steel wire clamped at both ends is plucked by a small electromagnet, and its lowest frequency reveals its tension. One sensor’s wire is 0.150 m long with mass per length $\\mu = 3.90\\times10^{-4}$ kg/m, and it sings at 800 Hz. Find the wave speed, the tension, and the frequency of its second standing wave. Then, when a truck crosses, the reading rises to 820 Hz: by what factor has the tension grown?',
        steps: [
          '**Lowest mode.** For $n = 1$, half a wavelength fits between the clamps: $\\lambda_1 = 2L = 0.300$ m.',
          '**Wave speed.** $v = f_1\\lambda_1 = (800\\ \\text{Hz})(0.300\\ \\text{m}) = 240$ m/s.',
          '**Tension.** From $v = \\sqrt{F_T/\\mu}$, square both sides: $F_T = \\mu v^2$.',
          '**Numbers.** $F_T = (3.90\\times10^{-4}\\ \\text{kg/m})(240\\ \\text{m/s})^2 = 22.5$ N.',
          '**Second mode.** $\\lambda_2 = 2L/2 = 0.150$ m, and $f_2 = v/\\lambda_2 = 1600$ Hz, twice the fundamental, as $f_n = nf_1$ requires.',
          '**Reading a load.** With $L$ and $\\mu$ fixed, $f_1 = \\dfrac{1}{2L}\\sqrt{F_T/\\mu}$, so the tension grows as $f_1^2$. The new tension is $(820/800)^2 = 1.051$ times the old one, about 23.6 N: a 2.5 percent rise in pitch means a 5 percent rise in tension.'
        ],
        takeaway: 'Fixed ends set the wavelengths, $\\lambda_n = 2L/n$; the tension and mass set the speed; frequency follows from $f = v/\\lambda$. Because $f \\propto \\sqrt{F_T}$, measuring a frequency measures a tension.'
      },
      {
        title: 'Fringes from green light',
        prompt: 'Green light of wavelength 520 nm passes two narrow slits 0.25 mm apart and lands on a wall 1.8 m away. Find the spacing of the bright fringes, and decide whether a point 2.8 mm from the center is bright, dark, or in between.',
        steps: [
          '**Spacing.** $\\Delta y = \\lambda L/d = (520\\times10^{-9}\\ \\text{m})(1.8\\ \\text{m})/(0.25\\times10^{-3}\\ \\text{m}) = 3.74\\times10^{-3}$ m $= 3.74$ mm.',
          '**Small angles?** $y/L = 2.8\\ \\text{mm}/1.8\\ \\text{m} = 1.6\\times10^{-3}$, tiny, so $\\sin\\theta \\approx y/L$ is excellent.',
          '**Path difference at 2.8 mm.** $\\Delta r = d\\,y/L = (0.25\\times10^{-3})(1.6\\times10^{-3})$ m $= 3.9\\times10^{-7}$ m.',
          '**In wavelengths.** $\\Delta r/\\lambda = 3.9\\times10^{-7}/5.2\\times10^{-7} = 0.75$.',
          '**Phase difference.** $\\Delta\\phi = 2\\pi(0.75) = 1.5\\pi$, so $1 + \\cos\\Delta\\phi = 1 + 0 = 1$.',
          '**Verdict.** The intensity is half the brightest value: in between. Indeed $2.8$ mm is $0.75$ of a fringe spacing from the center, midway between the first dark fringe (0.5) and the next bright one (1).'
        ],
        takeaway: 'Turn positions into path differences, path differences into wavelengths, and only the fraction left over decides how bright the point is.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Speed', prompt: 'A water wave has wavelength 2.4 m and period 1.6 s. Find its speed in m/s.', answer: 1.5, units: 'm/s', hints: ['$v = \\lambda/T$.'], solution: '$v = \\lambda/T = 2.4/1.6 = 1.5$ m/s. Equivalently $f = 1/T = 0.625$ Hz and $v = f\\lambda = 1.5$ m/s.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Radio', prompt: 'An FM station broadcasts at 100 MHz. Radio waves travel at $3.00\\times10^8$ m/s. Find the wavelength in meters.', answer: 3, units: 'm', hints: ['$\\lambda = v/f$, with $f = 1.00\\times10^8$ Hz.'], solution: '$\\lambda = (3.00\\times10^8)/(1.00\\times10^8) = 3.0$ m, which is why FM antennas are about a meter long, a fraction of a wavelength.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'From k and ω', prompt: 'A wave is $y = (0.02\\ \\text{m})\\sin(4.0x - 10t)$, with $x$ in meters and $t$ in seconds. Find its speed in m/s.', answer: 2.5, units: 'm/s', hints: ['Read off $k = 4.0$ rad/m and $\\omega = 10$ rad/s; the speed is $\\omega/k$.'], solution: '$v = \\omega/k = 10/4.0 = 2.5$ m/s. Its wavelength is $2\\pi/k = 1.57$ m and its period $2\\pi/\\omega = 0.63$ s, and $1.57/0.63 = 2.5$ m/s agrees.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Standing waves', prompt: 'A string fixed at both ends vibrates in its $n = 4$ mode. How many nodes are there, not counting the two fixed ends?', choices: ['2', '3', '4', '5'], answer: 1, why: ['That is the count for $n = 3$.', 'Right: four half wavelengths fit, separated by three interior nodes.', 'That counts the half wavelengths (the loops), not the nodes between them.', 'That counts both ends as well as the three interior nodes.'], hints: ['Sketch four loops in a row. Where do neighbors meet?'], solution: 'Mode $n$ has $n$ loops, each half a wavelength long. Between $n$ loops there are $n - 1$ meeting points, so $n = 4$ has 3 interior nodes, plus the two fixed ends.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Slit separation', prompt: 'Light of wavelength 540 nm passes two narrow slits, and bright fringes appear 2.7 mm apart on a screen 1.5 m away. How far apart are the slits, in millimeters?', answer: 0.3, units: 'mm', hints: ['Solve $\\Delta y = \\lambda L/d$ for $d$.', 'Keep everything in meters until the end.'], solution: '$d = \\lambda L/\\Delta y = (540\\times10^{-9})(1.5)/(2.7\\times10^{-3})$ m $= 3.0\\times10^{-4}$ m $= 0.30$ mm. Closer slits would spread the fringes farther apart.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Harmonics', prompt: 'A rope 3.0 m long, fixed at both ends, carries waves at 12 m/s. Find the frequency of its third standing wave, $n = 3$, in hertz.', answer: 6, units: 'Hz', hints: ['$f_n = n\\,v/2L$.'], solution: '$f_3 = 3 \\times 12/(2 \\times 3.0) = 6.0$ Hz. Its wavelength is $2L/3 = 2.0$ m, and $f\\lambda = 6.0 \\times 2.0 = 12$ m/s, the rope’s wave speed.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'Another solution', prompt: 'Show that $y = A\\cos(kx)\\sin(\\omega t)$ solves the wave equation when $\\omega = vk$. Then, for a string fixed only at $x = L$ but free to slide up and down at $x = 0$ (so $y$ need not vanish there), find the allowed values of $k$. Enter $k$ for the lowest mode in terms of `L`.', answer: 'pi/(2*L)', vars: { L: [0.3, 3] }, placeholder: 'pi/(...)', hints: ['Two derivatives in $t$ give $-\\omega^2 y$; two in $x$ give $-k^2 y$.', 'At $x = L$ you need $\\cos kL = 0$.'], solution: '$\\partial_t^2 y = -\\omega^2 y$ and $\\partial_x^2 y = -k^2 y$, so the wave equation needs $\\omega^2 = v^2k^2$. The fixed end at $x = L$ requires $\\cos kL = 0$, so $kL = \\pi/2, 3\\pi/2, \\dots$. The lowest is $k = \\pi/(2L)$: a quarter wavelength fits, half as many as with two fixed ends. (A free end needs zero slope there, and $\\partial_x y \\propto \\sin kx$ vanishes at $x = 0$, so the cosine is the right choice.)' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Microwaves through two slits', prompt: 'In a teaching lab, microwaves of wavelength 2.85 cm pass through two narrow slits 9.0 cm apart in a metal sheet. A detector slides along a track parallel to the sheet, 1.20 m beyond it, starting from the central maximum. Using the small-angle fringe formula, how far must the detector move to reach the first minimum, in centimeters?', answer: 19, tol: 0.03, units: 'cm', hints: ['The fringe spacing is $\\lambda L/d$. Keep every length in centimeters.', 'The first minimum is half a fringe spacing from the central maximum.'], solution: 'The fringe spacing is $\\lambda L/d = (2.85)(120)/9.0 = 38.0$ cm, and the first minimum is half of that from the center: 19.0 cm. The angle is about $19/120 = 0.16$ rad, small enough for a fair estimate. The exact condition $d\\sin\\theta = \\lambda/2$ gives $\\sin\\theta = 2.85/18 = 0.158$ and $y = 120\\tan\\theta = 19.2$ cm. Microwaves, light, and sound all follow the same geometry; only the wavelength sets the scale.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Any shape travels', prompt: 'Let $g$ be any twice-differentiable function. Show that $y(x, t) = g(x - vt)$ solves the wave equation $\\partial_t^2 y = v^2\\partial_x^2 y$, and explain what this solution looks like.', hints: ['Write $u = x - vt$ and use the chain rule: $\\partial_x u = 1$ and $\\partial_t u = -v$.'], solution: 'With $u = x - vt$: $\\partial_x y = g\'(u)$ and $\\partial_x^2 y = g\'\'(u)$; $\\partial_t y = -v\\,g\'(u)$ and $\\partial_t^2 y = v^2 g\'\'(u)$. So $\\partial_t^2 y = v^2\\partial_x^2 y$ for every $g$. The shape $g$ simply slides to the right at speed $v$ without changing, because $y$ depends on $x$ and $t$ only through $x - vt$: the point where $x - vt$ has a given value moves at $\\dd x/\\dd t = v$. The sine wave is the special case $g(u) = A\\sin(ku)$; by superposition, any sum of such shapes also solves the equation.' }
    ],
    keyIdeas: [
      'A traveling wave $A\\sin(kx - \\omega t)$ has wavelength $\\lambda = 2\\pi/k$, period $T = 2\\pi/\\omega$, frequency $f = 1/T$, and speed $v = f\\lambda = \\omega/k$.',
      'The wave equation $\\partial_t^2 y = v^2\\,\\partial_x^2 y$ says each bit of the medium accelerates in proportion to the bending there. A sine wave solves it whenever $\\omega = vk$.',
      'Two equal waves moving in opposite directions make a standing wave $2A\\sin kx\\cos\\omega t$. Fixed ends allow only $\\lambda_n = 2L/n$ and $f_n = nv/2L$.',
      'Waves add. A path difference $\\Delta r$ gives a phase difference $2\\pi\\Delta r/\\lambda$: whole wavelengths are bright, half-odd ones dark. Two slits give fringes $\\lambda L/d$ apart.',
      'Diffraction spreads a wave by an angle of about $\\lambda/a$ after an opening of width $a$.'
    ],
    equations: [
      { label: 'Wave speed', tex: 'v = f\\lambda = \\frac{\\omega}{k}' },
      { label: 'Wave number and angular frequency', tex: 'k = \\frac{2\\pi}{\\lambda}, \\qquad \\omega = 2\\pi f' },
      { label: 'Wave equation', tex: '\\pdv{^2 y}{t^2} = v^2\\,\\pdv{^2 y}{x^2}' },
      { label: 'Standing waves, fixed ends', tex: '\\lambda_n = \\frac{2L}{n}, \\qquad f_n = n\\,\\frac{v}{2L}' },
      { label: 'Two-slit fringe spacing', tex: '\\Delta y = \\frac{\\lambda L}{d}' }
    ],
    terms: [
      { term: 'Wavelength', def: 'The distance $\\lambda$ from one crest to the next.' },
      { term: 'Frequency', def: 'The number of cycles per second, $f = 1/T$, in hertz.' },
      { term: 'Wave number', def: '$k = 2\\pi/\\lambda$, the phase advance per meter.' },
      { term: 'Standing wave', def: 'A wave whose shape stays fixed while its height oscillates, $2A\\sin kx\\cos\\omega t$; it has fixed nodes.' },
      { term: 'Node', def: 'A point of a standing wave that never moves.' },
      { term: 'Superposition', def: 'The rule that overlapping waves add their displacements.' },
      { term: 'Interference', def: 'Reinforcement or cancellation of waves that arrive with different phases.' },
      { term: 'Diffraction', def: 'The spreading of a wave after it passes an opening or an edge, by an angle of about $\\lambda/a$.' }
    ],
    further: ['Lesson P.3 applies these ideas to light and electrons, and Lesson 1.1 sends single electrons through two slits.']
  });

  // ======================================================================
  // P.3 Light, electrons, and the trouble with classical physics
  // ======================================================================
  function nmRGB(nm) { // approximate color of light as the eye sees it
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    const f = nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.35 + 0.65 * (780 - nm) / 80 : 1;
    const gm = x => Math.round(255 * Math.pow(Math.max(0, x * f), 0.8));
    return 'rgb(' + gm(r) + ',' + gm(g) + ',' + gm(b) + ')';
  }
  // a horizontal spectrum strip from 380 to 750 nm; lines = null draws every color, otherwise only the given lines
  function spectrum(g, x, y, w, h, lines, a) {
    const X = nm => x + (nm - 380) / (750 - 380) * w;
    g.rect(x, y, w, h, { fill: '#050506', alpha: a });
    if (!lines) for (let nm = 380; nm < 750; nm += 1.5) g.rect(X(nm), y, w / (370 / 1.5) + 0.8, h, { fill: nmRGB(nm), alpha: a });
    else lines.forEach(nm => g.rect(X(nm) - 2.5, y, 5, h, { fill: nmRGB(nm), alpha: a }));
    g.rect(x, y, w, h, { color: '#3B3B42', width: 1, alpha: a });
    return X;
  }
  const BALMER = [656.3, 486.1, 434.0, 410.2]; // nm, measured in air
  QM.lesson({
    id: 'p1l3',
    title: 'Light, electrons, and the trouble with classical physics',
    hook: 'Photons, atomic spectra, and matter waves: the evidence that forced quantum mechanics.',
    objectives: [
      'Use $E = hf = hc/\\lambda$ to find photon energies in electron volts, and $K_{\\max} = hf - W$ to analyze the photoelectric effect.',
      'Explain why the photoelectric effect and the sharp spectral lines of hydrogen could not be explained by classical physics.',
      'Compute de Broglie wavelengths $\\lambda = h/p$ for electrons and everyday objects, using the handy constants $hc$, $\\hbar c$, and $m_ec^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part II · Lesson P.3', title: 'Light, electrons, and the trouble with classical physics', sub: 'Photons, sharp spectral lines, and matter waves', size: 104 },
        say: ['Around nineteen hundred, light was understood as a wave, and the newly discovered electron as a tiny charged particle.', 'This lesson tells how a handful of experiments broke that picture, and it introduces the constants that quantum mechanics is written in.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Light as a wave, and its colors', 'The photoelectric effect: light as particles', 'Photon energy $E = hf$, and $\\hbar$', 'The sharp colors of hydrogen', 'Electrons as waves: $\\lambda = h/p$'] },
        say: ['Here is the plan.', 'First, the evidence that light is a wave.', 'Then an experiment where light behaves like a stream of particles.', 'That gives the energy of one particle of light, and two constants we will use constantly.', 'Next, the puzzle of the sharp colors that hydrogen gives off.', 'And finally, the discovery that electrons behave as waves too.'],
        hold: 1
      },
      {
        section: 'Light as a wave',
        show: {
          type: 'canvas', title: 'Light is a wave, and color is wavelength',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0);
            // two-slit fringes, as in Lesson P.2
            for (let i = 0; i < 260; i++) { const x = 140 + i * 4, v = Math.pow(Math.cos((i - 130) * 0.13), 2) * Math.exp(-Math.pow((i - 130) / 120, 2)); g.rect(x, 180, 4.2, 54, { fill: '#C49AE8', alpha: a0 * v }); }
            g.md('fr', 'two-slit fringes: light interferes', 660, 256, { size: 21, color: c.fg3, alpha: a0 });
            g.md('em', 'a wave of electric and magnetic fields, traveling at $c = 3.00\\times10^8$ m/s', 640, 318, { size: 25, color: c.fg2, alpha: g.alpha(s, 1) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const X = spectrum(g, 180, 380, 920, 70, null, a2);
              [400, 500, 600, 700].forEach(nm => { g.line(X(nm), 450, X(nm), 460, { color: c.fg3, width: 1.5, alpha: a2 }); g.text(nm + ' nm', X(nm), 476, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a2 }); });
              g.text('violet', X(400), 366, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a2 });
              g.text('red', X(700), 366, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a2 });
            }
            g.tex('cfl', 'c = f\\lambda: \\qquad 530\\ \\text{nm} \\;\\to\\; f = \\dfrac{3.00\\times10^8\\ \\text{m/s}}{530\\times10^{-9}\\ \\text{m}} = 5.7\\times10^{14}\\ \\text{Hz}', 640, 585, { size: 28, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Interference experiments, like the two slits of the last lesson, showed that light is a wave.', 'In the eighteen sixties, Maxwell explained it as a wave of electric and magnetic fields, traveling at the speed of light, c, three times ten to the eight meters per second.', 'Different colors are different wavelengths: about four hundred nanometers for violet, up to seven hundred for red.', 'Wavelength and frequency are tied by c equals f lambda. Green light at five hundred thirty nanometers has a frequency of about five point seven times ten to the fourteen hertz.'],
        hold: 0.5
      },
      {
        section: 'The photoelectric effect',
        show: { type: 'sim', title: 'Light knocks electrons out of a metal', sim: 'm6pPhoto', config: { metal: 'sodium', lambda: 400, bright: 0.55, V: 0, graph: false }, cues: { 2: { V: 0.45 }, 3: { V: 0.9 } }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Shine light on a clean metal surface in a vacuum, and electrons fly off it. Heinrich Hertz first noticed this, the photoelectric effect, in eighteen eighty-seven.', 'A second plate, the collector, catches the electrons, and they flow back through a meter as a current.', 'Now make the collector negative, so it pushes the electrons back. Electrons that leave too slowly are turned around, shown in coral.', 'At one particular voltage, the stopping voltage, even the fastest electrons are turned back. So the stopping voltage measures their largest kinetic energy: in electron volts, it is the same number.'],
        hold: 0.5
      },
      {
        show: {
          type: 'cards', title: 'Three facts a wave could not explain', cols: 3,
          cards: [
            { k: '01 · THRESHOLD', head: 'Below a frequency, nothing', body: 'For sodium, dim violet light frees electrons, while red light frees none, however bright.', at: 1 },
            { k: '02 · BRIGHTNESS', head: 'More electrons, not faster ones', body: 'Brighter light raises the current but leaves the stopping voltage unchanged.', at: 2 },
            { k: '03 · NO DELAY', head: 'Electrons appear at once', body: 'Even in very dim light, electrons leave immediately, with no wait while energy builds up.', at: 3 }
          ]
        },
        say: ['The measurements held three surprises.', 'There is a threshold frequency. Below it no electrons come out, however bright the light.', 'Brighter light gives more electrons, but not faster ones: the stopping voltage stays the same.', 'And electrons come out at once, even in very dim light. A spread-out wave should need time to pour enough energy into one electron.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Einstein’s explanation: photons',
          lines: [
            { tex: 'E_{\\text{photon}} = hf', at: 1, box: true, note: '$h = 6.626\\times10^{-34}$ J·s, Planck’s constant' },
            { tex: 'K_{\\max} = hf - W', at: 2, note: '$W$: the work function, the least energy needed to leave the metal' },
            { tex: 'f_0 = \\frac{W}{h}', at: 3, note: 'the threshold: below it, no photon has enough energy' }
          ]
        },
        say: ['In nineteen oh five, Albert Einstein proposed that light comes in packets of energy, now called photons.', 'Each photon carries energy h times f. Here h is the constant that Max Planck had introduced in nineteen hundred, to explain the light given off by hot objects.', 'A photon gives all its energy to one electron. The electron must spend at least an amount W, the work function, to escape the metal, and keeps the rest as kinetic energy.', 'So electrons escape only when h f exceeds W, which sets the threshold. Brighter light means more photons, so more electrons, each with the same energy.'],
        hold: 1
      },
      {
        show: { type: 'sim', title: 'The photoelectric effect, measured', sim: 'm6pPhoto', config: { metal: 'sodium', lambda: 620, bright: 0.45, V: 0 }, cues: { 1: { lambda: 400 }, 2: { bright: 1 } }, rect: { x: 40, y: 130, w: 1200, h: 540 } },
        say: ['Here is sodium again, now lit with orange light, below the threshold. The photons arrive, but no electrons leave.', 'Switch to violet light, above the threshold, and electrons stream out.', 'Make the light brighter. More photons arrive, so more electrons leave, but the largest kinetic energy, the gold point on the graph, does not move.', 'The graph of largest kinetic energy against frequency is a straight line with slope h. Robert Millikan measured such lines carefully, publishing in nineteen sixteen, and found Planck’s constant from the slope.'],
        hold: 0.5,
        ask: { q: 'Light above the threshold frequency shines on a metal. If you double its brightness and keep its color, what happens to the largest kinetic energy of the electrons?', choices: ['It doubles', 'It stays the same', 'It halves', 'It rises by a factor of $\\sqrt2$'], answer: 1, explain: 'Each electron is freed by one photon, and the energy of a photon is $hf$, fixed by the color. Doubling the brightness doubles the number of photons, so it doubles the current, but each electron still gets at most $hf - W$.' }
      },
      {
        show: {
          type: 'eq', title: 'Photon energies, and two handy constants',
          lines: [
            { tex: 'E = hf = \\frac{hc}{\\lambda}, \\qquad hc = 1240\\ \\text{eV·nm}', at: 0, note: 'using $c = f\\lambda$' },
            { tex: '530\\ \\text{nm}: \\quad E = \\frac{1240\\ \\text{eV·nm}}{530\\ \\text{nm}} = 2.34\\ \\text{eV}', at: 1 },
            { tex: '\\hbar = \\frac{h}{2\\pi} = 1.055\\times10^{-34}\\ \\text{J·s}, \\qquad E = \\hbar\\omega', at: 2, box: true, note: 'read h bar' },
            { tex: '\\hbar c = 197\\ \\text{eV·nm}, \\qquad m_e c^2 = 0.511\\ \\text{MeV}', at: 3, note: 'handy for atoms and electrons' }
          ]
        },
        say: ['Using c equals f lambda, the photon energy is h c over lambda, and h c is about twelve hundred forty electron volt nanometers.', 'So a green photon at five hundred thirty nanometers carries about two point three four electron volts, a typical atomic energy again.', 'Quantum mechanics usually writes h over two pi, called h bar. With the angular frequency omega, the photon energy is h bar omega.', 'Two more combinations save arithmetic: h bar c is about one hundred ninety-seven electron volt nanometers, and the electron’s mass times c squared is zero point five one one million electron volts.'],
        hold: 0.5,
        ask: { q: 'Which carries more energy: one photon of red light at 700 nm, or one photon of violet light at 400 nm?', choices: ['The red photon', 'The violet photon', 'They carry the same energy, since both travel at $c$', 'It depends on how bright the light is'], answer: 1, explain: '$E = hc/\\lambda$, so the shorter wavelength carries more: $1240/400 = 3.1$ eV for violet against $1240/700 = 1.8$ eV for red. Brightness sets how many photons arrive, not the energy of each one.' }
      },
      {
        section: 'Sharp lines',
        show: {
          type: 'canvas', title: 'Hydrogen glows in only a few colors',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            g.text('a hot solid', 150, 225, { font: 'mono', size: 17, color: c.fg3, alpha: a0 });
            const X = spectrum(g, 150, 240, 980, 64, null, a0);
            if (a1 > 0) {
              g.text('hydrogen gas', 150, 375, { font: 'mono', size: 17, color: c.fg3, alpha: a1 });
              spectrum(g, 150, 390, 980, 64, BALMER, a1);
              BALMER.forEach(nm => g.text(nm.toFixed(0), X(nm), 476, { font: 'mono', size: 16, color: c.fg2, align: 'center', alpha: a1 }));
              g.text('nm', X(745), 476, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a1 });
            }
            g.md('balm', 'Balmer, 1885: a formula that fit the four wavelengths, with no explanation', 640, 545, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('spiral', 'Classically, an orbiting electron should radiate and spiral into the nucleus in about $10^{-11}$ s.', 640, 615, { size: 24, color: c.coral, width: 1000, alpha: g.alpha(s, 3) });
          }
        },
        say: ['A hot solid, like a lamp filament, gives off every color: a continuous spectrum.', 'Hydrogen gas, made to glow by an electric discharge, gives off only a few sharp colors. In the visible, there are four lines.', 'In eighteen eighty-five, Johann Balmer found a simple formula that fit their wavelengths, without any idea of why it worked.', 'Classical physics could not explain the lines at all. Worse, an electron circling a nucleus should radiate continuously and spiral inward, in about a hundred-billionth of a second.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'The lines are steps between energy levels',
          lines: [
            { tex: '656\\ \\text{nm} \\to 1.89\\ \\text{eV}, \\quad 486 \\to 2.55, \\quad 434 \\to 2.86, \\quad 410 \\to 3.02', at: 0 },
            { tex: '13.6\\ \\text{eV}\\,\\Big(\\frac{1}{2^2} - \\frac{1}{n^2}\\Big), \\qquad n = 3, 4, 5, 6', at: 1, box: true, note: 'Balmer’s pattern, in energy units' },
            { tex: 'n = 3: \\quad 13.6\\,\\Big(\\frac14 - \\frac19\\Big) = 13.6\\cdot\\frac{5}{36} = 1.89\\ \\text{eV}', at: 2 },
            { tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}', at: 3, note: 'a ladder of levels; Lesson 4.7 derives it' }
          ]
        },
        say: ['Turn each line into a photon energy with h c over lambda: one point eight nine, two point five five, two point eight six, and three point oh two electron volts.', 'In energy form, Balmer’s pattern says each one is thirteen point six electron volts, times one quarter minus one over n squared, for n from three to six.', 'For n equals three, one quarter minus one ninth is five thirty-sixths, which gives one point eight nine. The other three match just as well.', 'So each energy is a difference between two rungs of one ladder, minus thirteen point six over n squared. Light comes out when the atom steps down a rung, as Bohr proposed in nineteen thirteen.'],
        hold: 1
      },
      {
        section: 'Matter waves',
        show: {
          type: 'eq', title: 'Particles have wavelengths',
          lines: [
            { tex: 'p_{\\text{photon}} = \\frac{E}{c} = \\frac{h}{\\lambda}', at: 0, note: 'light carries momentum too' },
            { tex: '\\lambda = \\frac{h}{p}', at: 1, box: true, note: 'de Broglie, 1924: for any particle' },
            { tex: '\\lambda = \\frac{hc}{pc} = \\frac{hc}{\\sqrt{2\\,m_ec^2\\,K}}', at: 2, note: 'slow electrons: $p = \\sqrt{2mK}$, from Lesson P.1' },
            { tex: 'K = 100\\ \\text{eV}: \\quad \\lambda = \\frac{1240\\ \\text{eV·nm}}{\\sqrt{2\\,(511{,}000\\ \\text{eV})(100\\ \\text{eV})}} = 0.123\\ \\text{nm}', at: 3 }
          ]
        },
        say: ['A photon also carries momentum: its energy divided by c, which is h over lambda.', 'In nineteen twenty-four, Louis de Broglie turned this around. He proposed that every particle has a wavelength: h over its momentum.', 'For a slow electron, the momentum comes from the kinetic energy: p is the square root of two m K. Multiplying top and bottom by c puts it in energy units.', 'An electron with one hundred electron volts has a wavelength of about zero point one two three nanometers, close to the spacing of atoms in a crystal.'],
        hold: 0.5
      },
      {
        show: {
          type: 'canvas', title: 'Electrons diffract',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0), a2 = g.alpha(s, 2), y0 = 400;
            g.rect(130, y0 - 22, 70, 44, { fill: c.potentialLine, alpha: a0 });
            g.text('electron beam', 165, y0 + 48, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            for (let k = 0; k < 9; k++) { const x = 230 + ((g.U.clamp(s.T, 0, 1e9) * 140 + k * 46) % 400); g.dot(x, y0 + ((k * 37) % 9 - 4), { r: 4, color: c.teal, alpha: a0 }); }
            g.rect(640, y0 - 120, 12, 240, { fill: c.fg3, alpha: a0 });
            g.text('crystal or thin film', 646, y0 + 150, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            g.md('dg', 'Davisson and Germer, 1927: electrons reflected from a nickel crystal', 420, 210, { size: 22, color: c.fg2, width: 520, alpha: g.alpha(s, 1) });
            if (a2 > 0) {
              const cx = 980, cy = y0;
              g.circle(cx, cy, 190, { fill: '#050506', color: '#3B3B42', width: 1.5, alpha: a2 });
              [40, 78, 112, 140, 168].forEach((r, i) => g.circle(cx, cy, r, { color: '#C49AE8', width: 6 - i, alpha: a2 * (0.9 - 0.12 * i) }));
              g.dot(cx, cy, { r: 9, color: '#C49AE8', alpha: a2 });
              g.text('rings on the screen', cx, cy + 218, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a2 });
              g.md('th', 'G. P. Thomson, 1927: rings from electrons through thin films', 980, 150, { size: 22, color: c.fg2, width: 380, alpha: a2 });
            }
          }
        },
        say: ['If electrons are waves, a crystal should diffract them, the way the rows of a grating diffract light.', 'In nineteen twenty-seven, Clinton Davisson and Lester Germer saw this with electrons bouncing off a nickel crystal, at just the angles that de Broglie’s wavelength predicted.', 'In the same year, George Thomson, the son of the physicist who discovered the electron, sent electrons through thin films and recorded rings, the signature of a wave.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Why a speck of dust does not diffract',
          lines: [
            { tex: 'm = 1\\ \\mu\\text{g} = 10^{-9}\\ \\text{kg}, \\qquad v = 1\\ \\text{mm/s}', at: 0, note: 'a speck of dust, drifting' },
            { tex: 'p = mv = 10^{-12}\\ \\text{kg·m/s}', at: 1 },
            { tex: '\\lambda = \\frac{h}{p} = \\frac{6.6\\times10^{-34}\\ \\text{J·s}}{10^{-12}\\ \\text{kg·m/s}} = 6.6\\times10^{-22}\\ \\text{m}', at: 2, box: true }
          ]
        },
        say: ['Why don’t everyday objects diffract? Take a speck of dust, one microgram, drifting at one millimeter per second.', 'Its momentum is ten to the minus twelve kilogram meters per second.', 'Its wavelength, h over p, is about six times ten to the minus twenty-two meters, millions of times smaller than an atomic nucleus. In words: everyday objects have wavelengths far too small to notice, so they move like classical particles.'],
        hold: 1
      },
      {
        show: { type: 'sim', title: 'Electrons through two slits, one at a time', sim: 'doubleSlit', rect: { x: 50, y: 140, w: 1180, h: 530 }, config: { rate0: 0.8, growth: 2.6, maxN: 5000 } },
        say: ['One more experiment points the way forward. Send electrons through two slits, one at a time.', 'Each electron lands as a single dot, like a particle.', 'Yet as the dots pile up, they build the stripes of a wave. Part Three starts quantum mechanics from exactly this, in Lesson 1.1.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Light is a wave, $c = f\\lambda$, but it delivers energy in photons of $E = hf = hc/\\lambda$.',
            'Photoelectric effect: $K_{\\max} = hf - W$. Brightness sets the number of electrons, frequency their energy.',
            'Hydrogen emits only sharp colors, whose energies are differences of $-13.6\\ \\text{eV}/n^2$: evidence of energy levels.',
            'Particles have wavelengths $\\lambda = h/p$, confirmed by electron diffraction. Handy: $hc = 1240$ eV·nm, $\\hbar c = 197$ eV·nm, $m_ec^2 = 0.511$ MeV.'
          ]
        },
        say: ['To recap.', 'Light travels as a wave, but it delivers its energy in photons, each with energy h f.', 'In the photoelectric effect, the brightness sets how many electrons leave, and the frequency sets their energy.', 'Hydrogen gives off only sharp colors, whose energies point to fixed energy levels.', 'And particles have wavelengths, h over p, as electron diffraction confirmed. Waves and particles are both needed, and Part Three builds the theory that unites them.']
      }
    ],
    explore: [
      {
        sim: 'm6pPhoto', title: 'The photoelectric effect',
        config: { metal: 'sodium', lambda: 450, bright: 0.5, V: 0 },
        intro: 'Photons, drawn as short wiggles in the color of the light, strike the metal plate on the left. Each photon with $hf > W$ frees one electron, with a kinetic energy between 0 and $K_{\\max} = hf - W$. The collector on the right is held at $-V$; electrons that reach it are teal, and those turned back are coral. The graph shows $K_{\\max}$ against frequency for the chosen metal, with the gold point at the current light.',
        tasks: [
          'With **Sodium**, find the longest wavelength that still frees electrons. Predict it first from $\\lambda_0 = hc/W$ with $W = 2.28$ eV.',
          'Set $\\lambda = 400$ nm. Predict $K_{\\max}$, then raise the retarding voltage until no electrons reach the collector. Compare that voltage with your prediction.',
          'Keep $\\lambda = 400$ nm and change the brightness from 20% to 100%. Which readouts change, and which do not? Explain with photons.',
          'Switch to **Zinc** and repeat the first task. Why does zinc need ultraviolet light? Compare the two lines on the graph: what do they share, and what differs?'
        ]
      },
      {
        sim: 'doubleSlit', title: 'Electrons through two slits',
        config: { rate: 3, theory: true },
        intro: 'A preview of Lesson 1.1. Electrons leave the source one at a time and pass two slits; the middle panel shows the screen face on, and the right panel counts arrivals by height, with the wave prediction in purple.',
        tasks: [
          'At about 3 electrons per second, watch single arrivals. Does any one dot look like a wave?',
          'Raise the rate to 500 per second and compare the counts with the purple curve. What has the pile of dots become?',
          'The fringe spacing readout should equal $\\lambda L/d$ from Lesson P.2, with $L = 1$ m. Predict the spacing for $d = 0.80\\ \\mu$m, then set it and check.'
        ]
      }
    ],
    examples: [
      {
        title: 'Ultraviolet light on copper',
        prompt: 'Ultraviolet light of wavelength 220 nm falls on a copper surface, whose work function is about 4.7 eV. Find the photon energy, the largest kinetic energy of the electrons, the stopping voltage, the fastest electron speed, the threshold wavelength, and the number of photons per second in a 1.0 mW beam.',
        steps: [
          '**Photon energy.** $E = hc/\\lambda = 1240\\ \\text{eV·nm}/220\\ \\text{nm} = 5.64$ eV.',
          '**Largest kinetic energy.** $K_{\\max} = E - W = 5.64 - 4.7 = 0.94$ eV.',
          '**Stopping voltage.** An electron with 0.94 eV is stopped by 0.94 V, so $V_{\\text{stop}} = 0.94$ V.',
          '**Fastest speed.** $K = 0.94 \\times 1.602\\times10^{-19}\\ \\text{J} = 1.50\\times10^{-19}$ J, so $v = \\sqrt{2K/m_e} = \\sqrt{2(1.50\\times10^{-19})/(9.11\\times10^{-31})} = 5.7\\times10^{5}$ m/s.',
          '**Threshold.** $\\lambda_0 = hc/W = 1240/4.7 = 264$ nm. Light longer than this, including all visible light, frees nothing.',
          '**Photons per second.** Each photon carries $5.64 \\times 1.602\\times10^{-19} = 9.03\\times10^{-19}$ J, so $1.0\\times10^{-3}\\ \\text{W}$ delivers $(1.0\\times10^{-3})/(9.03\\times10^{-19}) = 1.1\\times10^{15}$ photons per second.',
          '**Interpretation.** Even a faint beam is an enormous number of photons, which is why light seems smooth. The energy of each one, not their number, decides whether electrons escape.'
        ],
        takeaway: 'Work in electron volts: $E = 1240/\\lambda$ with $\\lambda$ in nanometers, and the stopping voltage in volts equals $K_{\\max}$ in eV.'
      },
      {
        title: 'Two probes of a crystal',
        prompt: 'Find the de Broglie wavelength of an electron with kinetic energy 5.0 keV, as in an electron microscope, and of a helium atom with kinetic energy 0.020 eV, as in the slow atomic beams used to map crystal surfaces. Use $m_ec^2 = 0.511$ MeV and $m_{\\text{He}}c^2 = 3728$ MeV, and compare both with the spacing of atoms, about 0.2 nm.',
        steps: [
          '**Electron momentum.** $pc = \\sqrt{2\\,m_ec^2\\,K} = \\sqrt{2(511{,}000)(5000)}\\ \\text{eV} = 7.15\\times10^{4}$ eV.',
          '**Electron wavelength.** $\\lambda = hc/pc = 1240\\ \\text{eV·nm}/71{,}500\\ \\text{eV} = 0.0173$ nm $= 17.3$ pm.',
          '**Is it slow enough?** $K/m_ec^2 = 5000/511{,}000 \\approx 0.01$, so the formula $p = \\sqrt{2mK}$ is off by only about 0.2 percent.',
          '**Helium momentum.** $pc = \\sqrt{2(3728\\times10^{6})(0.020)}\\ \\text{eV} = 1.22\\times10^{4}$ eV.',
          '**Helium wavelength.** $\\lambda = 1240/12{,}200\\ \\text{nm} = 0.102$ nm.',
          '**Compare.** The electron’s wavelength is about 12 times smaller than the atomic spacing, and nearly 30,000 times smaller than visible light, which is why electron microscopes see fine detail. The helium atom’s is about half the spacing, close enough for strong diffraction. And an atom this slow cannot get inside the solid: it bounces off the outermost layer, so helium beams map surfaces alone.'
        ],
        takeaway: 'Use $\\lambda = hc/\\sqrt{2\\,mc^2\\,K}$ with energies in eV and $hc = 1240$ eV·nm. A heavier particle needs far less kinetic energy for the same wavelength.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Photon energy', prompt: 'A violet laser pointer emits light of wavelength 405 nm. Find the energy of one photon in eV. Use $hc = 1240$ eV·nm.', answer: 3.0617, units: 'eV', hints: ['$E = hc/\\lambda$.'], solution: '$E = 1240/405 = 3.06$ eV, enough to free electrons from sodium ($W \\approx 2.3$ eV) but not from zinc ($W \\approx 4.3$ eV).' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Frequency', prompt: 'What is the frequency of a photon with energy 1.00 eV? Give the answer in units of $10^{14}$ Hz. Use $h = 4.136\\times10^{-15}$ eV·s.', answer: 2.4178, units: '× 10¹⁴ Hz', hints: ['$f = E/h$.'], solution: '$f = 1.00/(4.136\\times10^{-15})\\ \\text{Hz} = 2.42\\times10^{14}$ Hz, in the infrared. Its wavelength is $1240/1.00 = 1240$ nm.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Stopping voltage', prompt: 'Ultraviolet light of wavelength 250 nm falls on zinc, with work function 4.3 eV. Find the stopping voltage in volts.', answer: 0.6594, tol: 0.03, units: 'V', hints: ['First $E = 1240/250$ eV; then $K_{\\max} = E - W$.'], solution: '$E = 1240/250 = 4.96$ eV, so $K_{\\max} = 4.96 - 4.3 = 0.66$ eV and the stopping voltage is 0.66 V.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Threshold', prompt: 'Red light frees no electrons from a sodium surface. Which change will free some?', choices: ['Make the red light ten times brighter', 'Shine the red light for much longer', 'Switch to blue light of the same brightness', 'Lower the voltage on the collector'], answer: 2, why: ['More photons, but each still has too little energy.', 'Energy does not accumulate in one electron from many weak photons.', 'Right. Each blue photon carries more energy than the work function of sodium.', 'No electrons leave the surface in the first place, so the collector cannot help.'], hints: ['Each electron is freed by one photon. What decides the energy of one photon?'], solution: 'One photon frees one electron, and a photon’s energy is $hf$, set by the color. Red photons (about 1.9 eV) have less than sodium’s work function (about 2.3 eV), so no amount of red light frees electrons. Blue photons (about 2.7 eV) do.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Finding the threshold', prompt: 'Light of wavelength 300 nm produces photoelectrons from a metal with a stopping voltage of 1.20 V. Find the metal’s threshold wavelength, in nanometers.', answer: 422.75, units: 'nm', hints: ['$W = hc/\\lambda - K_{\\max}$, with $K_{\\max} = 1.20$ eV.', 'Then $\\lambda_0 = hc/W$.'], solution: '$E = 1240/300 = 4.13$ eV, so $W = 4.13 - 1.20 = 2.93$ eV and $\\lambda_0 = 1240/2.93 = 423$ nm: violet light just above 423 nm frees nothing, and anything shorter does.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A very slow baseball', prompt: 'How slowly would a 0.145 kg baseball have to move for its de Broglie wavelength to equal the width of a proton, about $1.7\\times10^{-15}$ m? Give the speed in units of $10^{-18}$ m/s. Use $h = 6.626\\times10^{-34}$ J·s.', answer: 2.688, units: '× 10⁻¹⁸ m/s', hints: ['Solve $\\lambda = h/(mv)$ for $v$.', '$v = h/(m\\lambda)$, with $m = 0.145$ kg and $\\lambda = 1.7\\times10^{-15}$ m.'], solution: '$v = \\dfrac{h}{m\\lambda} = \\dfrac{6.626\\times10^{-34}}{(0.145)(1.7\\times10^{-15})}$ m/s $= 2.7\\times10^{-18}$ m/s. At that speed the ball would need $(0.01\\ \\text{m})/(2.7\\times10^{-18}\\ \\text{m/s}) = 3.7\\times10^{15}$ s, over a hundred million years, to move one centimeter. Any speed a real ball can have gives a wavelength far smaller than a proton, which is why no one has ever seen a baseball diffract.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A slow electron', prompt: 'Find the de Broglie wavelength of an electron with kinetic energy 25 eV, in nanometers. Use $hc = 1240$ eV·nm and $m_ec^2 = 511{,}000$ eV.', answer: 0.24531, units: 'nm', hints: ['$pc = \\sqrt{2\\,m_ec^2\\,K}$, then $\\lambda = hc/pc$.'], solution: '$pc = \\sqrt{2(511{,}000)(25)} = 5055$ eV, so $\\lambda = 1240/5055 = 0.245$ nm, about the size of an atom. Slow electrons are ideal for probing the surface layers of crystals.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'The metal drops out', prompt: 'A photocell is lit with 500 nm light, and its stopping voltage is measured. To what wavelength must the light be changed to raise the stopping voltage by exactly 0.50 V? You are not told the metal. Give the new wavelength in nanometers, using $hc = 1240$ eV·nm.', answer: 416.1, tol: 0.005, units: 'nm', hints: ['Write $eV_{\\text{stop}} = hc/\\lambda - W$ for each wavelength and subtract the two equations. What happens to $W$?', 'The photon energy must rise by exactly 0.50 eV, from $1240/500 = 2.48$ eV to 2.98 eV.'], solution: 'For each wavelength, $eV_{\\text{stop}} = hc/\\lambda - W$. Subtracting the two equations removes $W$: the photon energy must rise by exactly 0.50 eV, whatever the metal. At 500 nm the photon energy is $1240/500 = 2.48$ eV, so the new photon energy is 2.98 eV and the new wavelength is $1240/2.98 = 416$ nm, in the violet. This is why Millikan could measure $h$ from the slope of the stopping voltage against frequency without knowing the work function: a change in photon energy shows up one for one in the stopping voltage.' },
      { id: 'p9', level: 3, type: 'open', tag: 'More photons, no electrons', prompt: 'A red laser pointer (650 nm) and a violet one (405 nm) each put out 5.0 mW, and both shine on sodium, with work function $W = 2.28$ eV. (a) Show that the red pointer delivers more photons per second, and find by what factor. (b) Show that only the violet one frees electrons, and explain why the extra red photons do not help. (c) If every violet photon freed one electron, what current would flow?', hints: ['The number of photons per second is the power divided by the energy of one photon, $hc/\\lambda$.', 'Compare each photon energy, $1240/\\lambda$ in eV with $\\lambda$ in nanometers, with the work function. For (c), each electron carries charge $1.602\\times10^{-19}$ C.'], solution: '(a) A beam of power $P$ made of photons of energy $hc/\\lambda$ delivers $N = P\\lambda/hc$ photons per second, so at equal power $N$ is proportional to $\\lambda$. The ratio is $650/405 = 1.60$: the red pointer sends 60 percent more photons. In numbers, a red photon carries $1240/650 = 1.91$ eV $= 3.06\\times10^{-19}$ J, so $N_{\\text{red}} = (5.0\\times10^{-3})/(3.06\\times10^{-19}) = 1.6\\times10^{16}$ per second, while a violet photon carries $1240/405 = 3.06$ eV $= 4.91\\times10^{-19}$ J, so $N_{\\text{violet}} = 1.0\\times10^{16}$ per second. (b) A red photon’s 1.91 eV is less than sodium’s 2.28 eV, and one photon frees at most one electron, so red light frees nothing at any power. A violet photon’s 3.06 eV is enough, leaving the electron up to $3.06 - 2.28 = 0.78$ eV. The energy of each photon decides whether electrons leave at all; only then does the number of photons matter. (c) $I = N_{\\text{violet}}\\,e = (1.0\\times10^{16})(1.602\\times10^{-19})$ A $= 1.6\\times10^{-3}$ A, or 1.6 mA. Real surfaces free far fewer electrons than they receive photons, so actual currents are smaller, but the photon count sets the ceiling.' }
    ],
    keyIdeas: [
      'Light is a wave, with $c = f\\lambda$, but it delivers its energy in photons, each with $E = hf = hc/\\lambda = \\hbar\\omega$.',
      'In the photoelectric effect one photon frees one electron with $K_{\\max} = hf - W$: frequency sets the energy, brightness sets the number, and there is a threshold $f_0 = W/h$.',
      'Hydrogen emits only sharp colors whose photon energies are differences of $-13.6\\ \\text{eV}/n^2$, a sign that atoms have discrete energy levels; classical physics could explain neither the lines nor the atom’s stability.',
      'Every particle has a de Broglie wavelength $\\lambda = h/p$. Electrons of tens to hundreds of eV have wavelengths near the spacing of atoms and diffract from crystals; everyday objects have hopelessly small wavelengths.'
    ],
    equations: [
      { label: 'Photon energy', tex: 'E = hf = \\frac{hc}{\\lambda} = \\hbar\\omega' },
      { label: 'Photoelectric effect', tex: 'K_{\\max} = hf - W' },
      { label: 'de Broglie wavelength', tex: '\\lambda = \\frac{h}{p}' },
      { label: 'Slow electron', tex: '\\lambda = \\frac{hc}{\\sqrt{2\\,m_ec^2\\,K}}' },
      { label: 'Handy constants', tex: 'hc = 1240\\ \\text{eV·nm}, \\quad \\hbar c = 197\\ \\text{eV·nm}, \\quad m_ec^2 = 0.511\\ \\text{MeV}' }
    ],
    terms: [
      { term: 'Photon', def: 'A packet of light energy, $E = hf$. Light is absorbed and emitted one photon at a time.' },
      { term: 'Planck’s constant', def: '$h = 6.626\\times10^{-34}$ J·s $= 4.136\\times10^{-15}$ eV·s. Its reduced form is $\\hbar = h/2\\pi$.' },
      { term: 'Photoelectric effect', def: 'The ejection of electrons from a surface by light, with energies set by the light’s frequency.' },
      { term: 'Work function', def: 'The least energy $W$ needed to remove an electron from a particular surface.' },
      { term: 'Stopping voltage', def: 'The retarding voltage that turns back even the fastest photoelectrons; in volts it equals $K_{\\max}$ in eV.' },
      { term: 'Spectral line', def: 'A single sharp wavelength emitted or absorbed by atoms of one element.' },
      { term: 'de Broglie wavelength', def: 'The wavelength $\\lambda = h/p$ of a particle with momentum $p$.' }
    ],
    further: ['Lesson 1.1 begins quantum mechanics with single electrons in a two-slit experiment, and Lesson 4.7 derives the hydrogen levels $-13.6\\ \\text{eV}/n^2$.']
  });
})();
