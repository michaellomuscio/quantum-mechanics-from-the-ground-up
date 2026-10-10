/* Part I · Unit M3 · Linear algebra. Lessons M3.1 to M3.6, paced to the edition-2 pilot (M1.1). */
(function () {
  'use strict';
  const PI = Math.PI, DEG = PI / 180;

  // ---------- drawing helpers for this unit's canvas scenes ----------
  // A faint unit grid across the frame, axes through the origin, optional integer labels.
  function vgrid(g, F, o) {
    o = o || {};
    const c = g.c, al = o.alpha === undefined ? 1 : o.alpha;
    if (al <= 0) return;
    const x0 = F.xr[0], x1 = F.xr[1], y0 = F.yr[0], y1 = F.yr[1];
    for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) g.line(F.X(k), F.Y(y0), F.X(k), F.Y(y1), { color: k === 0 ? c.axis : c.grid, width: k === 0 ? 1.6 : 1, alpha: al });
    for (let k = Math.ceil(y0); k <= Math.floor(y1); k++) g.line(F.X(x0), F.Y(k), F.X(x1), F.Y(k), { color: k === 0 ? c.axis : c.grid, width: k === 0 ? 1.6 : 1, alpha: al });
    if (o.labels === false) return;
    for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) if (k) g.text(String(k).replace('-', '−'), F.X(k), F.Y(0) + 17, { font: 'mono', size: 14, color: c.fg3, align: 'center', alpha: al });
    for (let k = Math.ceil(y0); k <= Math.floor(y1); k++) if (k) g.text(String(k).replace('-', '−'), F.X(0) - 10, F.Y(k), { font: 'mono', size: 14, color: c.fg3, align: 'right', alpha: al });
  }
  // an arrow between two points given in frame units
  function arw(g, F, p, q, col, o) {
    o = o || {};
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6) return;
    g.arrow(F.X(p[0]), F.Y(p[1]), F.X(q[0]), F.Y(q[1]), { color: col, width: o.width || 4, head: o.head || 17, alpha: o.alpha });
  }
  // a right-angle mark at p (frame units) with legs along the unit directions u and v (size in px)
  function rightMark(g, F, p, u, v, size, o) {
    o = o || {};
    const x = F.X(p[0]), y = F.Y(p[1]), q = size || 16;
    g.poly([[x + u[0] * q, y - u[1] * q], [x + (u[0] + v[0]) * q, y - (u[1] + v[1]) * q], [x + v[0] * q, y - v[1] * q]], { color: o.color || g.c.fg2, width: o.width || 1.8, alpha: o.alpha });
  }
  // an arc about p (frame units) of radius r px, from angle a0 to a1 (radians, counterclockwise from the x axis)
  function arc(g, F, p, r, a0, a1, o) {
    o = o || {};
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.strokeStyle = o.color || g.c.fg2; ctx.lineWidth = o.width || 2;
    ctx.beginPath(); ctx.arc(F.X(p[0]), F.Y(p[1]), r, -a0, -a1, a1 > a0); ctx.stroke(); ctx.restore();
  }
  // seconds since cue k began (−1 before it), and an eased 0..1 ramp that starts `delay` seconds into cue k
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);
  const ramp = (s, k, dur, delay) => { const t = since(s, k); return t < 0 ? 0 : QM.u.easeInOut((t - (delay || 0)) / (dur || 1)); };
  // a value that eases through a list of targets, one per cue: steps = [[cue, target], ...]
  function stepped(s, v0, steps, dur, delay) {
    let v = v0;
    steps.forEach(([k, to]) => { const e = ramp(s, k, dur, delay); if (s.cue >= k) v = v + (to - v) * e; });
    return v;
  }
  // reveal for line i of a canvas derivation whose lines appear at cues at[]: earlier lines dim once a later one shows
  function lineA(g, s, at, i) {
    const a = g.alpha(s, at[i]);
    if (a <= 0) return 0;
    return at.some((k, j) => j > i && k <= s.cue) ? Math.min(a, 0.45) : a;
  }
  const fmt2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');
  const texN = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);

  // =====================================================================================
  // M3.1  Vectors and the dot product
  // =====================================================================================
  QM.lesson({
    id: 'm3l1',
    title: 'Vectors and the dot product',
    hook: 'A vector is an arrow and a list of numbers at the same time. We add and scale vectors, measure their lengths, and multiply two of them to measure the angle between them.',
    objectives: [
      'Read a vector as an arrow and as a list of components, and add and scale vectors both ways.',
      'Find the length of a vector from its components.',
      'Compute a dot product, use it to find the angle between two vectors, and test whether two vectors are perpendicular.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.1', title: 'Vectors and the dot product', sub: 'Arrows, lists of numbers, lengths, and angles' },
        say: ['Welcome to the unit on linear algebra.', 'In quantum mechanics the state of a system is a vector, so this toolkit will serve us for the rest of the course.', 'We start with the simplest kind: an arrow on a flat sheet of paper.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A vector as an arrow, and as a list of numbers', 'Adding vectors and scaling them', 'Length, from Pythagoras', 'The dot product, and why its two formulas agree', 'Perpendicular vectors and unit vectors'] },
        say: ['Here is the plan.', 'First, a vector as an arrow and as a list of numbers.', 'Then we add vectors together and stretch them.', 'Then we measure length, using Pythagoras.', 'Then the dot product, which combines two vectors into one number, and why its two formulas agree.', 'Finally, we use it to spot perpendicular vectors, and we meet vectors of length one.'],
        hold: 1
      },
      {
        section: 'Arrows and lists',
        show: {
          type: 'canvas', title: 'A vector is an arrow and a list of numbers',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 150, 560, 480, [-1, 6], [-1, 5]);
            vgrid(g, F, { labels: false, alpha: g.alpha(s, 0, 0.6) });
            const k = ramp(s, 0, 0.9, 0.3);
            if (k > 0.02) arw(g, F, [0, 0], [3 * k, 2 * k], c.purple, { width: 5 });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.line(F.X(0), F.Y(0), F.X(3), F.Y(0), { color: c.sky, width: 3.5, alpha: a1 });
              g.line(F.X(3), F.Y(0), F.X(3), F.Y(2), { color: c.teal, width: 3.5, alpha: a1 });
              g.tex('l3', '3', F.X(1.5), F.Y(0) + 44, { size: 30, color: c.sky, alpha: a1 });
              g.tex('l2', '2', F.X(3) + 26, F.Y(1), { size: 30, color: c.teal, alpha: a1 });
            }
            if (k > 0.5) g.tex('va', '\\mathbf a', F.X(3) + 20, F.Y(2) - 22, { size: 32, color: c.purple, alpha: g.alpha(s, 0, 0.8) });
            const a2 = g.alpha(s, 2);
            g.tex('col', '\\mathbf a = \\begin{pmatrix} 3 \\\\ 2 \\end{pmatrix}', 935, 290, { size: 46, alpha: a2 });
            g.tex('cmp', 'a_1 = 3, \\qquad a_2 = 2', 935, 400, { size: 30, color: c.fg2, alpha: a2 });
            const t3 = ramp(s, 3, 1.3, 0.3);
            if (t3 > 0) {
              [[0.5, 2.6], [2.5, -0.6]].forEach(([x, y], i) => {
                const e = g.clamp(t3 * 1.15 - i * 0.15, 0, 1), p = [x * e, y * e];
                arw(g, F, p, [p[0] + 3, p[1] + 2], c.purple, { width: 3.5, alpha: 0.55 });
              });
              g.md('same', 'Same length, same direction: **the same vector**.', 935, 500, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
            }
          }
        },
        say: ['A vector is a quantity with a size and a direction, and the simplest picture of one is an arrow.', 'Put the tail of the arrow at the origin of a grid. This arrow ends three steps to the right and two steps up.', 'These two numbers are the components of the vector. We stack them in a column and call the vector bold a. Its first component, a sub one, is three, and its second, a sub two, is two.', 'Slide the arrow anywhere without turning it, and it is still the same vector, with the same components, three and two.']
      },
      {
        section: 'Adding and scaling',
        show: {
          type: 'canvas', title: 'Adding: tip to tail',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 150, 560, 480, [-1, 6], [-1, 5]);
            vgrid(g, F, { alpha: g.alpha(s, 0, 0.6) });
            const a = [3, 1], b = [1, 2];
            const m = ramp(s, 1, 1.4, 0.3), tail = [a[0] * m, a[1] * m];
            if (m > 0) arw(g, F, [0, 0], b, c.teal, { width: 3, alpha: 0.25 });
            arw(g, F, [0, 0], a, c.purple, { width: 5 });
            arw(g, F, tail, [tail[0] + b[0], tail[1] + b[1]], c.teal, { width: 5 });
            g.tex('ta', '\\mathbf a', F.X(2.1), F.Y(0.7) + 30, { size: 30, color: c.purple });
            g.tex('tb', '\\mathbf b', F.X(tail[0] + 0.5) - 26, F.Y(tail[1] + 1), { size: 30, color: c.teal });
            const k = ramp(s, 2, 0.9, 0.2);
            if (k > 0.02) arw(g, F, [0, 0], [4 * k, 3 * k], c.gold, { width: 5 });
            if (k > 0.6) g.tex('ts', '\\mathbf a + \\mathbf b', F.X(2.25), F.Y(2.5), { size: 30, color: c.gold, alpha: g.alpha(s, 2, 0.6) });
            const a3 = g.alpha(s, 3);
            g.tex('e1', '\\mathbf a + \\mathbf b = \\begin{pmatrix} 3 \\\\ 1 \\end{pmatrix} + \\begin{pmatrix} 1 \\\\ 2 \\end{pmatrix}', 940, 290, { size: 36, alpha: a3 });
            g.tex('e2', '= \\begin{pmatrix} 3 + 1 \\\\ 1 + 2 \\end{pmatrix} = \\begin{pmatrix} 4 \\\\ 3 \\end{pmatrix}', 960, 410, { size: 36, alpha: a3 });
            const a4 = g.alpha(s, 4);
            if (a4 > 0) g.circle(F.X(4), F.Y(3), 16, { color: c.gold, width: 2.5, alpha: a4 });
            g.md('m11', 'Complex numbers add the same way (Lesson M1.1).', 950, 525, { size: 23, color: c.fg2, alpha: a4 });
          }
        },
        say: ['To add two arrows, place them tip to tail. The purple arrow a is three across and one up. The teal arrow b is one across and two up.', 'Slide b, without turning it, until its tail sits on the tip of a.', 'The sum, a plus b, is the gold arrow, from the tail of the first arrow to the tip of the second.', 'In components, adding is even simpler: add the first components, and add the second components. Three plus one is four, and one plus two is three.', 'So a plus b is four, three, exactly where the gold arrow ends, just as complex numbers added in Lesson M1.1.']
      },
      {
        show: {
          type: 'canvas', title: 'Scaling: multiplying by a number',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 165, 560, 420, [-3, 5], [-2, 4]);
            vgrid(g, F, { alpha: g.alpha(s, 0, 0.6) });
            const a = [2, 1], cv = stepped(s, 1, [[1, 2], [2, 0.5], [3, -1]], 1.3, 0.3);
            const u = [a[0] / Math.hypot(2, 1), a[1] / Math.hypot(2, 1)];
            g.line(F.X(-3), F.Y(-1.5), F.X(5), F.Y(2.5), { color: c.purple, width: 1.5, alpha: 0.28 });
            arw(g, F, [0, 0], a, c.purple, { width: 9, head: 22, alpha: 0.55 });
            arw(g, F, [0, 0], [cv * a[0], cv * a[1]], c.gold, { width: 4 });
            g.tex('ta', '\\mathbf a', F.X(0.8) - 12, F.Y(0.4) - 30, { size: 30, color: c.purple });
            if (Math.abs(cv - 1) > 0.05) g.tex('tc', 'c\\,\\mathbf a', F.X(cv * a[0]) + (cv > 0 ? 22 : -28), F.Y(cv * a[1]) - 22, { size: 30, color: c.gold });
            g.tex('def', 'c\\,\\mathbf a = \\begin{pmatrix} c\\,a_1 \\\\ c\\,a_2 \\end{pmatrix}', 945, 275, { size: 42 });
            const a1 = g.alpha(s, 1);
            g.text('c = ' + fmt2(cv), 945, 390, { font: 'mono', size: 28, color: c.fg, align: 'center', alpha: a1 });
            g.text('c a = (' + fmt2(cv * 2) + ', ' + fmt2(cv) + ')', 945, 440, { font: 'mono', size: 28, color: c.gold, align: 'center', alpha: a1 });
            g.md('scalar', 'A number used this way is a **scalar**.', 945, 540, { size: 24, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['The second operation is scaling: multiplying a vector by an ordinary number, which we will call c.', 'Multiplying by two doubles each component. Two, one becomes four, two. The arrow doubles in length and keeps its direction.', 'Multiplying by one half halves each component, and the arrow shrinks to half its length.', 'Multiplying by minus one changes the sign of each component, and the arrow flips to point the opposite way.', 'In words: scaling stretches, shrinks, or flips an arrow along its own line. A number used this way is called a scalar.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'More components, same rules', size: 'sm',
          lines: [
            { tex: '\\mathbf a = \\begin{pmatrix} a_1 \\\\ a_2 \\\\ a_3 \\end{pmatrix}', note: 'three components: an arrow in space', at: 0 },
            { tex: '\\mathbf a + \\mathbf b = \\begin{pmatrix} a_1 + b_1 \\\\ a_2 + b_2 \\\\ a_3 + b_3 \\end{pmatrix}, \\qquad c\\,\\mathbf a = \\begin{pmatrix} c\\,a_1 \\\\ c\\,a_2 \\\\ c\\,a_3 \\end{pmatrix}', note: 'the same rules, one more row', at: 1 },
            { tex: '\\mathbf a = (a_1,\\ a_2,\\ \\dots,\\ a_n)', note: '$n$ components, even when no picture is possible', at: 2 },
            { tex: '(3, 2) \\;\\text{ means }\\; \\begin{pmatrix} 3 \\\\ 2 \\end{pmatrix}', note: 'a column written on its side, to save space', at: 3 }
          ]
        },
        say: ['Nothing stops us at two components. Three components describe an arrow in space: across, up, and out of the page.', 'The rules do not change. Add matching components, and scale every component by the same number.', 'A list can be as long as we like. Vectors with n components follow the same rules even with no picture, and quantum mechanics uses them constantly.', 'To save space, we often write a column on its side, in round brackets: three, two means three above two.']
      },
      {
        section: 'Length',
        show: {
          type: 'canvas', title: 'Length comes from Pythagoras',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(110, 175, 480, 360, [-0.6, 5.4], [-0.6, 3.9]);
            vgrid(g, F, { alpha: g.alpha(s, 0, 0.6) });
            const a0 = g.alpha(s, 0);
            g.line(F.X(0), F.Y(0), F.X(4), F.Y(0), { color: c.sky, width: 3.5, alpha: a0 });
            g.line(F.X(4), F.Y(0), F.X(4), F.Y(3), { color: c.teal, width: 3.5, alpha: a0 });
            rightMark(g, F, [4, 0], [-1, 0], [0, 1], 16, { alpha: a0 });
            arw(g, F, [0, 0], [4, 3], c.purple, { width: 5, alpha: a0 });
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.tex('l4', '4', F.X(2), F.Y(0) + 46, { size: 32, color: c.sky, alpha: a1 });
            g.tex('l3', '3', F.X(4) + 26, F.Y(1.5), { size: 32, color: c.teal, alpha: a1 });
            g.tex('l5', '5', F.X(2) - 22, F.Y(1.5) - 24, { size: 32, color: c.purple, alpha: a2 });
            g.tex('p1', '|\\mathbf a|^2 = 4^2 + 3^2 = 16 + 9 = 25', 925, 245, { size: 32, alpha: lineA(g, s, [1, 2, 3, 4], 0) });
            g.tex('p2', '|\\mathbf a| = \\sqrt{25} = 5', 925, 330, { size: 32, alpha: lineA(g, s, [1, 2, 3, 4], 1) });
            g.tex('p3', '\\boxed{\\;|\\mathbf a| = \\sqrt{a_1^2 + a_2^2}\\;}', 925, 435, { size: 34, alpha: g.alpha(s, 3) });
            g.tex('p4', '|\\mathbf a| = \\sqrt{a_1^2 + a_2^2 + a_3^2}', 925, 545, { size: 32, alpha: lineA(g, s, [1, 2, 3, 4], 3) });
            g.md('p4n', 'three components: Pythagoras used twice', 925, 600, { size: 21, color: c.fg3, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Next, length. The arrow four, three is the long side of a right triangle drawn on the grid.', 'The legs are four across and three up. By Pythagoras, the squared length is four squared plus three squared: sixteen plus nine, which is twenty five.', 'So the length of the arrow is the square root of twenty five, which is five.', 'For any vector in the plane, the length is the square root of a sub one squared plus a sub two squared, written with a bar on each side of the vector.', 'With three components, use Pythagoras twice, and a third square appears under the root. In words: square every component, add the squares, and take the square root.'],
        hold: 1,
        ask: { q: 'What is the length of the vector $(1, -2, 2)$?', choices: ['$1$', '$3$', '$5$', '$9$'], answer: 1, explain: 'Square each component: $1$, $4$, $4$. They add to $9$, and $\\sqrt 9 = 3$. The minus sign disappears when you square, so it cannot shorten the vector. The answer $9$ forgets the square root, and $1$ adds the components without squaring them.' }
      },
      {
        section: 'The dot product',
        show: {
          type: 'eq', title: 'The dot product: two vectors in, one number out',
          lines: [
            { tex: '\\mathbf a\\cdot\\mathbf b = a_1 b_1 + a_2 b_2', box: true, note: 'first times first, plus second times second, and so on', at: 1 },
            { tex: '(3, 1)\\cdot(1, 2) = 3\\cdot 1 + 1\\cdot 2 = 5', at: 2 },
            { tex: '\\mathbf a\\cdot\\mathbf a = a_1^2 + a_2^2 = |\\mathbf a|^2', note: 'a vector dotted with itself gives its squared length', at: 3 }
          ]
        },
        say: ['Now a new way to combine two vectors. The dot product takes two vectors and returns a single number.', 'Multiply the first components, multiply the second components, and add. We write a dot between the two vectors. With more components, keep going.', 'For a equals three, one and b equals one, two, the dot product is three times one plus one times two, which is five.', 'Dot a vector with itself and you get a sub one squared plus a sub two squared, its squared length. So the length is the square root of a dot a.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'What the dot product measures',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(90, 140, 500, 500, [-3.5, 3.5], [-3.5, 3.5]);
            vgrid(g, F, { labels: false, alpha: g.alpha(s, 0, 0.6) });
            const a = [3, 1], la = Math.hypot(3, 1), lb = 2.5, al = Math.atan2(1, 3);
            const th = stepped(s, 20, [[1, 30], [2, 90], [3, 150], [4, 60]], 2.2, 0.4) * DEG;
            const b = [lb * Math.cos(al + th), lb * Math.sin(al + th)];
            arc(g, F, [0, 0], 62, al, al + th, { color: c.fg2, width: 2 });
            g.tex('th', '\\theta', F.X(0) + Math.cos(al + th / 2) * 88, F.Y(0) - Math.sin(al + th / 2) * 88, { size: 28, color: c.fg2 });
            arw(g, F, [0, 0], a, c.purple, { width: 5 });
            arw(g, F, [0, 0], b, c.teal, { width: 5 });
            g.tex('ta', '\\mathbf a', F.X(a[0]) + 22, F.Y(a[1]) - 16, { size: 30, color: c.purple });
            g.tex('tb', '\\mathbf b', F.X(b[0] * 1.13), F.Y(b[1] * 1.13), { size: 30, color: c.teal });
            const d = a[0] * b[0] + a[1] * b[1];
            g.text('θ = ' + (th / DEG).toFixed(0) + '°', 660, 215, { font: 'mono', size: 26, color: c.fg2 });
            g.tex('f1', '\\mathbf a\\cdot\\mathbf b = a_1 b_1 + a_2 b_2', 660, 290, { size: 30, anchor: 'w' });
            g.text('= ' + fmt2(d), 700, 345, { font: 'mono', size: 28, color: c.purple });
            const a4 = g.alpha(s, 4);
            g.tex('f2', '|\\mathbf a|\\,|\\mathbf b|\\cos\\theta', 660, 425, { size: 30, anchor: 'w', alpha: a4 });
            g.text('= ' + fmt2(la * lb * Math.cos(th)), 700, 480, { font: 'mono', size: 28, color: c.gold, alpha: a4 });
            // a gauge from −|a||b| to +|a||b|
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const x0 = 660, x1 = 1160, y = 590, M = la * lb, X = v => x0 + (v + M) / (2 * M) * (x1 - x0);
              g.line(x0, y, x1, y, { color: c.axis, width: 3, alpha: a1 });
              g.line(X(0), y - 12, X(0), y + 12, { color: c.fg3, width: 2, alpha: a1 });
              g.text('0', X(0), y + 28, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a1 });
              g.text('negative', x0, y + 28, { size: 17, color: c.fg3, alpha: a1 });
              g.text('positive', x1, y + 28, { size: 17, color: c.fg3, align: 'right', alpha: a1 });
              g.dot(X(d), y, { r: 10, color: d >= 0 ? c.purple : c.coral, alpha: a1 });
            }
          }
        },
        say: ['The dot product also has a geometric meaning. Keep a fixed, and turn b around the origin without changing its length.', 'When b points roughly the same way as a, the dot product is large and positive.', 'As the angle between them opens up to ninety degrees, the dot product shrinks to zero.', 'Past ninety degrees, when b points away from a, the dot product is negative.', 'The claim is that the dot product equals the length of a times the length of b times the cosine of the angle between them. The two readouts agree at every moment.']
      },
      {
        show: {
          type: 'canvas', title: 'Why the two formulas agree',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(70, 205, 380, 380, [-0.4, 3.4], [-0.4, 3.4]);
            const al = 18 * DEG, be = 62 * DEG, A = 3, B = 2.7;
            const a = [A * Math.cos(al), A * Math.sin(al)], b = [B * Math.cos(be), B * Math.sin(be)];
            g.line(F.X(-0.3), F.Y(0), F.X(3.4), F.Y(0), { color: c.axis, width: 1.6 });
            g.line(F.X(0), F.Y(-0.3), F.X(0), F.Y(3.4), { color: c.axis, width: 1.6 });
            arw(g, F, [0, 0], a, c.purple, { width: 4.5 });
            arw(g, F, [0, 0], b, c.teal, { width: 4.5 });
            g.tex('ta', '\\mathbf a', F.X(a[0]) + 20, F.Y(a[1]) - 8, { size: 28, color: c.purple });
            g.tex('tb', '\\mathbf b', F.X(b[0]) + 6, F.Y(b[1]) - 24, { size: 28, color: c.teal });
            const a1 = g.alpha(s, 1);
            arc(g, F, [0, 0], 120, 0, al, { color: c.purple, width: 2, alpha: a1 });
            g.tex('al', '\\alpha', F.X(0) + 140, F.Y(0) - 20, { size: 24, color: c.purple, alpha: a1 });
            arc(g, F, [0, 0], 72, 0, be, { color: c.teal, width: 2, alpha: a1 });
            g.tex('be', '\\beta', F.X(0) + 52, F.Y(0) - 50, { size: 24, color: c.teal, alpha: a1 });
            const a5 = g.alpha(s, 5);
            arc(g, F, [0, 0], 200, al, be, { color: c.gold, width: 2.5, alpha: a5 });
            g.tex('tt', '\\theta', F.X(0) + Math.cos(40 * DEG) * 222, F.Y(0) - Math.sin(40 * DEG) * 222, { size: 26, color: c.gold, alpha: a5 });
            const at = [1, 2, 3, 4, 5], X0 = 500;
            const L = [
              ['\\mathbf a = |\\mathbf a|\\,(\\cos\\alpha,\\ \\sin\\alpha), \\qquad \\mathbf b = |\\mathbf b|\\,(\\cos\\beta,\\ \\sin\\beta)', 'each component: a length times a cosine or a sine'],
              ['\\mathbf a\\cdot\\mathbf b = |\\mathbf a|\\cos\\alpha\\;|\\mathbf b|\\cos\\beta \\;+\\; |\\mathbf a|\\sin\\alpha\\;|\\mathbf b|\\sin\\beta', 'first times first, plus second times second'],
              ['= |\\mathbf a|\\,|\\mathbf b|\\,\\big(\\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta\\big)', 'factor out the two lengths'],
              ['= |\\mathbf a|\\,|\\mathbf b|\\,\\cos(\\beta - \\alpha)', 'the angle-difference formula'],
              ['\\boxed{\\;\\mathbf a\\cdot\\mathbf b = |\\mathbf a|\\,|\\mathbf b|\\cos\\theta\\;}', '$\\theta = \\beta - \\alpha$ is the angle between the arrows']
            ];
            L.forEach(([t, n], i) => {
              const y = 175 + i * 92 + (i === 4 ? 12 : 0), A_ = lineA(g, s, at, i);
              g.tex('d' + i, t, X0 + (i === 2 || i === 3 ? 60 : 0), y, { size: i === 4 ? 32 : 27, anchor: 'w', alpha: A_ });
              g.md('n' + i, n, X0 + (i === 2 || i === 3 ? 60 : 0), y + 38, { size: 19, color: c.fg3, anchor: 'w', alpha: A_ });
            });
          }
        },
        say: ['Here is why the two formulas agree.', 'Describe each arrow by its length and its angle from the horizontal axis: alpha for a, beta for b. Each component is then a length times a cosine or a sine, as in the polar form of Lesson M1.2.', 'Now compute the dot product from components: first times first, plus second times second.']
      },
      {
        say: ['Both terms contain the two lengths, so factor them out.', 'The bracket that is left is the angle-difference formula from trigonometry. Cosine alpha cosine beta, plus sine alpha sine beta, is the cosine of beta minus alpha.', 'And beta minus alpha is the angle between the arrows. So the dot product is the two lengths times the cosine of that angle.', 'In words: the dot product measures how much two arrows point the same way, weighted by their lengths. The same holds with three or more components, as problem 8 shows.'],
        hold: 1.5
      },
      {
        section: 'Perpendicular and unit vectors',
        show: {
          type: 'canvas', title: 'Perpendicular means a dot product of zero',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(110, 165, 440, 440, [-2.2, 2.8], [-1.5, 3.5]);
            vgrid(g, F, { alpha: g.alpha(s, 0, 0.6) });
            const a = [2, 1], b = [-1, 2], la = Math.hypot(2, 1);
            rightMark(g, F, [0, 0], [a[0] / la, a[1] / la], [b[0] / la, b[1] / la], 22, { color: c.fg, width: 2 });
            arw(g, F, [0, 0], a, c.purple, { width: 5 });
            arw(g, F, [0, 0], b, c.teal, { width: 5 });
            g.tex('ta', '(2, 1)', F.X(2) + 44, F.Y(1) - 14, { size: 26, color: c.purple });
            g.tex('tb', '(-1, 2)', F.X(-1) - 10, F.Y(2) - 26, { size: 26, color: c.teal });
            const k = ramp(s, 3, 1.4, 0.4);
            if (k > 0) arc(g, F, [0, 0], 120, Math.atan2(1, 2), Math.atan2(1, 2) + k * PI / 2, { color: c.gold, width: 3 });
            g.tex('r0', '\\cos 90^\\circ = 0 \\;\\Rightarrow\\; \\mathbf a\\cdot\\mathbf b = 0', 900, 235, { size: 31, alpha: lineA(g, s, [0, 1, 2, 3], 0) });
            g.md('r1', 'and back again: $\\mathbf a\\cdot\\mathbf b = 0$ means perpendicular, also called **orthogonal**', 900, 320, { size: 23, color: c.fg2, width: 470, alpha: lineA(g, s, [0, 1, 2, 3], 1) });
            g.tex('r2', '(2, 1)\\cdot(-1, 2) = 2(-1) + 1\\cdot 2 = 0', 900, 420, { size: 30, alpha: lineA(g, s, [0, 1, 2, 3], 2) });
            g.tex('r3', '(a_1,\\ a_2) \\;\\longrightarrow\\; (-a_2,\\ a_1)', 900, 520, { size: 32, color: c.gold, alpha: g.alpha(s, 3) });
            g.md('r3n', 'swap the components, then change one sign', 900, 575, { size: 21, color: c.fg3, alpha: g.alpha(s, 3) });
          }
        },
        say: ['The most useful angle is a right angle. The cosine of ninety degrees is zero, so perpendicular arrows have dot product zero.', 'It works backward too: if two nonzero vectors have dot product zero, the cosine of their angle is zero, so they are perpendicular. Another word for this is orthogonal.', 'For example, two, one and minus one, two: two times minus one, plus one times two, is zero. They meet at a right angle.', 'To build a perpendicular vector in the plane, swap the two components and change the sign of one. This is the quarter turn you met in Lesson M1.1, when multiplying by i.'],
        ask: { q: 'Which vector is perpendicular to $(3, -2)$?', choices: ['$(2, 3)$', '$(3, 2)$', '$(-3, 2)$', '$(2, -3)$'], answer: 0, explain: 'Test each one with the dot product: $(3, -2)\\cdot(2, 3) = 6 - 6 = 0$. The others give $9 - 4 = 5$, then $-9 - 4 = -13$, then $6 + 6 = 12$. Swapping the components of $(3, -2)$ and changing one sign gives $(2, 3)$, or its opposite $(-2, -3)$.' }
      },
      {
        show: {
          type: 'eq', title: 'Finding an angle from components',
          lines: [
            { tex: '\\cos\\theta = \\dfrac{\\mathbf a\\cdot\\mathbf b}{|\\mathbf a|\\,|\\mathbf b|}', box: true, at: 0 },
            { tex: '\\mathbf a = (3, 1),\\ \\ \\mathbf b = (1, 2): \\qquad \\mathbf a\\cdot\\mathbf b = 5', at: 1 },
            { tex: '|\\mathbf a| = \\sqrt{10}, \\quad |\\mathbf b| = \\sqrt 5, \\quad |\\mathbf a|\\,|\\mathbf b| = \\sqrt{50} = 5\\sqrt 2', at: 2 },
            { tex: '\\cos\\theta = \\dfrac{5}{5\\sqrt 2} = \\dfrac{1}{\\sqrt 2} \\quad\\Rightarrow\\quad \\theta = 45^\\circ', at: 3 }
          ]
        },
        say: ['The geometric formula also finds angles. Divide both sides by the two lengths: the cosine of the angle is the dot product divided by the product of the lengths.', 'Try it on a equals three, one and b equals one, two, whose dot product we found to be five.', 'The length of a is root ten, and the length of b is root five. Their product is root fifty, which is five root two.', 'So the cosine of the angle is five over five root two, which is one over root two. The angle is forty five degrees.', 'In words: from the components alone, without a protractor, we found the angle between two arrows.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Unit vectors',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(100, 170, 522, 405, [-1.2, 4.6], [-0.9, 3.6]);
            vgrid(g, F, { alpha: g.alpha(s, 0, 0.6) });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg3, width: 1.6, alpha: 0.7 });
            arw(g, F, [0, 0], [4, 3], c.purple, { width: 5 });
            g.tex('ta', '\\mathbf a', F.X(4) + 16, F.Y(3) - 16, { size: 30, color: c.purple });
            const k = ramp(s, 1, 1.6, 0.5);
            if (k > 0) {
              const p = [4 + (0.8 - 4) * k, 3 + (0.6 - 3) * k];
              arw(g, F, [0, 0], p, c.gold, { width: 4 });
              if (k > 0.95) g.tex('th', '\\hat{\\mathbf a}', F.X(0.8) - 4, F.Y(0.6) - 30, { size: 28, color: c.gold });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              arw(g, F, [0, 0], [1, 0], c.sky, { width: 4, alpha: a3 });
              arw(g, F, [0, 0], [0, 1], c.teal, { width: 4, alpha: a3 });
              g.tex('e1', '\\mathbf e_1', F.X(1) + 26, F.Y(0) - 18, { size: 24, color: c.sky, alpha: a3 });
              g.tex('e2', '\\mathbf e_2', F.X(0) + 4, F.Y(1) - 30, { size: 24, color: c.teal, alpha: a3 });
            }
            g.md('u0', 'A **unit vector** has length 1.', 925, 230, { size: 26, alpha: lineA(g, s, [0, 1, 2, 3], 0) });
            g.tex('u1', '\\hat{\\mathbf a} = \\dfrac{\\mathbf a}{|\\mathbf a|} = \\tfrac15\\,(4, 3) = (0.8,\\ 0.6)', 925, 315, { size: 30, alpha: lineA(g, s, [0, 1, 2, 3], 1) });
            g.tex('u2', '0.8^2 + 0.6^2 = 0.64 + 0.36 = 1', 925, 405, { size: 29, alpha: lineA(g, s, [0, 1, 2, 3], 2) });
            g.md('u2n', 'scaling to length one is called **normalizing**', 925, 452, { size: 21, color: c.fg3, alpha: lineA(g, s, [0, 1, 2, 3], 2) });
            g.tex('u3', '\\mathbf e_1 = (1, 0), \\quad \\mathbf e_2 = (0, 1)', 925, 525, { size: 29, alpha: a3 });
            g.tex('u4', '\\mathbf a = a_1\\,\\mathbf e_1 + a_2\\,\\mathbf e_2', 925, 590, { size: 29, color: c.gold, alpha: a3 });
          }
        },
        say: ['Last, unit vectors. A unit vector has length one, so it records only a direction. We mark one with a small hat.', 'To make a unit vector, divide any nonzero vector by its own length. Four, three has length five, so a hat is zero point eight, zero point six.', 'Check: zero point six four plus zero point three six is one. Scaling a vector to length one like this is called normalizing it.', 'Two unit vectors are special: e sub one along the first axis and e sub two along the second. Every vector in the plane is a sub one e sub one plus a sub two e sub two.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A vector is an arrow and a list of components. Add and scale it one component at a time.',
            'Length: $|\\mathbf a| = \\sqrt{a_1^2 + a_2^2}$, from Pythagoras.',
            'Dot product: $\\mathbf a\\cdot\\mathbf b = a_1b_1 + a_2b_2 = |\\mathbf a|\\,|\\mathbf b|\\cos\\theta$.',
            'Perpendicular means $\\mathbf a\\cdot\\mathbf b = 0$. A unit vector has length one: $\\hat{\\mathbf a} = \\mathbf a/|\\mathbf a|$.'
          ]
        },
        say: ['To recap.', 'A vector is an arrow and a list of components, added and scaled one component at a time.', 'Its length comes from Pythagoras: square the components, add, and take the square root.', 'The dot product multiplies matching components and adds. It also equals the two lengths times the cosine of the angle between the arrows.', 'Perpendicular vectors have dot product zero, and dividing a vector by its length makes a unit vector. In Lesson M3.2 we describe one arrow in several different coordinate systems.']
      }
    ],
    explore: [
      {
        sim: 'm3Vectors', title: 'Two arrows',
        config: { mode: 'sum', a: [3, 1], b: [1, 2] },
        intro: 'Drag the tips of the purple arrow $\\mathbf a$ and the teal arrow $\\mathbf b$. They snap to whole steps until you change **Snap the tips to**. The buttons choose what the gold result shows, and the panel beside the grid writes out each calculation.',
        tasks: [
          'With **Sum a + b**, set $\\mathbf a = (2, -1)$ and $\\mathbf b = (-1, 3)$. Predict $\\mathbf a + \\mathbf b$ before you look at the panel, then check. Now move $\\mathbf b$ to $(-2, 1)$, the exact opposite of $\\mathbf a$. Where does the gold arrow go, and why?',
          'Choose **Scale c a** and set $\\mathbf a = (2, 1)$. Predict where $c\\,\\mathbf a$ lands for $c = -1.5$, then move the slider and check. For which values of $c$ is $c\\,\\mathbf a$ longer than $\\mathbf a$?',
          'Choose **Dot product a · b** and set $\\mathbf a = (3, 0)$. Before you move $\\mathbf b$, predict the sign of $\\mathbf a\\cdot\\mathbf b$ when $\\mathbf b$ is in each of the four quarters of the plane. Then check, and find every position of $\\mathbf b$ that gives zero.',
          'Still with the dot product, set $\\mathbf a = (4, 3)$. Find a whole-step $\\mathbf b$ that is perpendicular to $\\mathbf a$ and has length 5. There are two. Confirm that the panel shows $\\mathbf a\\cdot\\mathbf b = 0$.',
          'Set $\\mathbf a = (2, 2)$ and $\\mathbf b = (3, 0)$. Use $\\cos\\theta = \\mathbf a\\cdot\\mathbf b/(|\\mathbf a|\\,|\\mathbf b|)$ to predict the angle between them, then read it from the readouts. Watch the gold shadow of $\\mathbf b$ on the line of $\\mathbf a$ as you move $\\mathbf b$: when is it longest?'
        ]
      }
    ],
    examples: [
      {
        title: 'The angle between two arrows in space',
        prompt: 'Find the angle between $\\mathbf a = (1, 2, 2)$ and $\\mathbf b = (0, 3, 4)$.',
        steps: [
          '**Length of a.** Square, add, take the root: $|\\mathbf a| = \\sqrt{1^2 + 2^2 + 2^2} = \\sqrt{1 + 4 + 4} = \\sqrt 9 = 3$.',
          '**Length of b.** $|\\mathbf b| = \\sqrt{0^2 + 3^2 + 4^2} = \\sqrt{0 + 9 + 16} = \\sqrt{25} = 5$.',
          '**Dot product.** Multiply matching components and add: $\\mathbf a\\cdot\\mathbf b = 1\\cdot 0 + 2\\cdot 3 + 2\\cdot 4 = 0 + 6 + 8 = 14$.',
          '**Cosine of the angle.** $\\cos\\theta = \\dfrac{\\mathbf a\\cdot\\mathbf b}{|\\mathbf a|\\,|\\mathbf b|} = \\dfrac{14}{3\\cdot 5} = \\dfrac{14}{15} \\approx 0.933$. (The formula holds with three components too; problem 8 shows why.)',
          '**The angle.** $\\theta = \\cos^{-1}(14/15) \\approx 21.0^\\circ$.',
          '**Sanity check.** The dot product is positive, so the angle must be less than $90^\\circ$. It is also close to its largest possible value, $|\\mathbf a|\\,|\\mathbf b| = 15$, so the arrows point in nearly the same direction. A small angle fits.'
        ],
        takeaway: 'An angle needs two lengths, one dot product, one division, and one inverse cosine. The sign of the dot product tells you at once whether the angle is acute or obtuse.'
      },
      {
        title: 'A turn to the left',
        prompt: 'A robot vacuum leaves its dock at the origin and drives 10 meters in the direction of $(4, 3)$. It then turns left through a right angle and drives 2 meters more. Use unit vectors and the quarter-turn rule to find where it stops and how far it is from the dock.',
        steps: [
          '**Unit vector for the first leg.** $|(4, 3)| = \\sqrt{16 + 9} = 5$, so $\\hat{\\mathbf a} = \\tfrac15(4, 3) = (0.8,\\ 0.6)$.',
          '**First leg.** Scale the unit vector by the distance: $10\\,(0.8,\\ 0.6) = (8, 6)$.',
          '**Turn left.** A left turn is a quarter turn counterclockwise (heading along $(1, 0)$, a left turn heads along $(0, 1)$). Swap the components and change the sign of the new first one: $(0.8,\\ 0.6) \\to (-0.6,\\ 0.8)$.',
          '**Check the turn.** $(0.8, 0.6)\\cdot(-0.6, 0.8) = -0.48 + 0.48 = 0$, so the new direction is perpendicular, and $0.36 + 0.64 = 1$, so it is still a unit vector.',
          '**Second leg.** $2\\,(-0.6,\\ 0.8) = (-1.2,\\ 1.6)$.',
          '**Add the legs, tip to tail.** $(8, 6) + (-1.2,\\ 1.6) = (6.8,\\ 7.6)$. The robot stops at $(6.8, 7.6)$.',
          '**Distance from the dock.** $\\sqrt{6.8^2 + 7.6^2} = \\sqrt{46.24 + 57.76} = \\sqrt{104} \\approx 10.2$ meters.',
          '**Check with Pythagoras.** The two legs are perpendicular, with lengths 10 and 2, so the straight-line distance is $\\sqrt{10^2 + 2^2} = \\sqrt{104}$. The two methods agree.'
        ],
        takeaway: 'A unit vector carries a direction and nothing else, so multiplying it by a distance gives a displacement. Swapping the components and changing one sign turns a direction through a right angle, and the dot product confirms it.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Length', prompt: 'Find the length of $\\mathbf v = (5, -12)$.', answer: 13, tolAbs: 1e-6, hints: ['Square each component, add, and take the square root.'], solution: '$|\\mathbf v| = \\sqrt{5^2 + (-12)^2} = \\sqrt{25 + 144} = \\sqrt{169} = 13$. The negative component counts just as much as a positive one once it is squared.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Dot product', prompt: 'Compute $(-2, 5)\\cdot(3, 4)$.', answer: 14, tolAbs: 1e-6, hints: ['First times first, plus second times second.'], solution: '$(-2)(3) + (5)(4) = -6 + 20 = 14$. The result is positive, so the angle between the two arrows is less than $90^\\circ$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Adding and scaling', prompt: 'What is $(2, -1) + 3\\,(1, 2)$?', choices: ['$(5, 5)$', '$(9, 3)$', '$(5, 1)$', '$(3, 5)$'], answer: 0, why: ['Correct: $3\\,(1, 2) = (3, 6)$, and $(2, -1) + (3, 6) = (5, 5)$.', 'That multiplies the whole sum $(3, 1)$ by 3. The 3 multiplies only $(1, 2)$.', 'That scales only the first component of $(1, 2)$, giving $(3, 2)$.', 'That scales only the second component of $(1, 2)$, giving $(1, 6)$.'], hints: ['Scale first: $3\\,(1, 2)$ multiplies both components by 3. Then add component by component.'], solution: 'Scaling first, $3\\,(1, 2) = (3, 6)$. Then add matching components: $(2 + 3,\\ -1 + 6) = (5, 5)$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Length in space', prompt: 'Find the length of $(2, -3, 6)$.', answer: 7, tolAbs: 1e-6, hints: ['Three components: $\\sqrt{a_1^2 + a_2^2 + a_3^2}$.'], solution: '$\\sqrt{4 + 9 + 36} = \\sqrt{49} = 7$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'An angle', prompt: 'Find the angle between $(3, 4)$ and $(5, 12)$, in degrees, to the nearest tenth of a degree.', answer: 14.25, tolAbs: 0.06, units: 'degrees', hints: ['You need $\\mathbf a\\cdot\\mathbf b$, $|\\mathbf a|$, and $|\\mathbf b|$.', 'The lengths are $5$ and $13$. Then $\\cos\\theta = \\mathbf a\\cdot\\mathbf b/65$.'], solution: '$\\mathbf a\\cdot\\mathbf b = 15 + 48 = 63$, $|\\mathbf a| = 5$, $|\\mathbf b| = 13$. So $\\cos\\theta = 63/65 \\approx 0.9692$ and $\\theta \\approx 14.25^\\circ$. The arrows point in nearly the same direction, as the large positive dot product suggests.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Perpendicular', prompt: 'For which number $k$ is $(k, 3)$ perpendicular to $(2, -4)$?', answer: 6, tolAbs: 1e-6, hints: ['Perpendicular means the dot product is zero. Write it out in terms of $k$.'], solution: '$(k, 3)\\cdot(2, -4) = 2k - 12$. Setting this to zero gives $k = 6$. Check: $(6, 3)\\cdot(2, -4) = 12 - 12 = 0$.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Unit vectors', prompt: 'Which of these are unit vectors? Select all that apply.', choices: ['$(0.6, 0.8)$', '$(1, 1)$', '$\\tfrac{1}{\\sqrt 2}\\,(1, -1)$', '$(0.5, 0.5, 0.5, 0.5)$', '$(\\tfrac13, \\tfrac23, \\tfrac23)$', '$(0.5, 0.5)$'], answer: [0, 2, 3, 4], hints: ['A unit vector has squared length 1. Add the squares of the components.'], solution: 'Squared lengths: $0.36 + 0.64 = 1$; $1 + 1 = 2$; $\\tfrac12 + \\tfrac12 = 1$; $4 \\times 0.25 = 1$; $\\tfrac19 + \\tfrac49 + \\tfrac49 = 1$; $0.25 + 0.25 = 0.5$. So the first, third, fourth, and fifth are unit vectors. The four-component one shows that the rule does not care how many components there are.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Any number of dimensions', prompt: 'The lecture derived $\\mathbf a\\cdot\\mathbf b = |\\mathbf a|\\,|\\mathbf b|\\cos\\theta$ for arrows in the plane. Show that it holds for any number of components. Expand $|\\mathbf a - \\mathbf b|^2 = (\\mathbf a - \\mathbf b)\\cdot(\\mathbf a - \\mathbf b)$, and compare with the law of cosines for the triangle with sides $\\mathbf a$, $\\mathbf b$, and $\\mathbf a - \\mathbf b$.', hints: ['Write the dot product in components: $(\\mathbf a - \\mathbf b)\\cdot(\\mathbf a - \\mathbf b) = \\sum_i (a_i - b_i)^2$. Expand each square.', 'The law of cosines says that a triangle with sides of lengths $p$ and $q$ meeting at angle $\\theta$ has third side $r$ with $r^2 = p^2 + q^2 - 2pq\\cos\\theta$.'], solution: 'In components, $|\\mathbf a - \\mathbf b|^2 = \\sum_i (a_i - b_i)^2 = \\sum_i a_i^2 - 2\\sum_i a_ib_i + \\sum_i b_i^2 = |\\mathbf a|^2 - 2\\,\\mathbf a\\cdot\\mathbf b + |\\mathbf b|^2$. Any two arrows from a common point lie in a flat plane, and with the third side $\\mathbf a - \\mathbf b$ they form a triangle in that plane, so the law of cosines applies: $|\\mathbf a - \\mathbf b|^2 = |\\mathbf a|^2 + |\\mathbf b|^2 - 2|\\mathbf a|\\,|\\mathbf b|\\cos\\theta$. Comparing the two expressions, $-2\\,\\mathbf a\\cdot\\mathbf b = -2|\\mathbf a|\\,|\\mathbf b|\\cos\\theta$, so $\\mathbf a\\cdot\\mathbf b = |\\mathbf a|\\,|\\mathbf b|\\cos\\theta$ with any number of components. As a check, $\\theta = 90^\\circ$ turns the law of cosines into Pythagoras and the dot product into zero.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'A chosen angle', prompt: 'Find the positive number $x$ for which the angle between $(1, 2)$ and $(x, 1)$ is exactly $45^\\circ$.', answer: 3, tolAbs: 1e-4, hints: ['Write $\\cos 45^\\circ = \\dfrac{1}{\\sqrt 2} = \\dfrac{x + 2}{\\sqrt 5\\,\\sqrt{x^2 + 1}}$.', 'Square both sides and clear the fractions: $5(x^2 + 1) = 2(x + 2)^2$. This is a quadratic in $x$.'], solution: 'The dot product is $x + 2$, and the lengths are $\\sqrt 5$ and $\\sqrt{x^2 + 1}$. Setting $\\dfrac{x + 2}{\\sqrt 5\\sqrt{x^2 + 1}} = \\dfrac{1}{\\sqrt 2}$ and squaring gives $2(x + 2)^2 = 5(x^2 + 1)$, so $2x^2 + 8x + 8 = 5x^2 + 5$, or $3x^2 - 8x - 3 = 0$. The quadratic formula gives $x = \\dfrac{8 \\pm \\sqrt{64 + 36}}{6} = \\dfrac{8 \\pm 10}{6}$, so $x = 3$ or $x = -\\tfrac13$. Squaring can introduce false roots, but both work here because $x + 2 > 0$ in each case. The positive one is $x = 3$. Check: $(1, 2)\\cdot(3, 1) = 5$ and $\\sqrt 5\\,\\sqrt{10} = 5\\sqrt 2$, so $\\cos\\theta = 1/\\sqrt 2$.' }
    ],
    keyIdeas: [
      'A vector is both an arrow and a list of components. Vectors add and scale one component at a time, and adding means placing arrows tip to tail.',
      'The length of a vector is $\\sqrt{a_1^2 + a_2^2 + \\cdots}$, from Pythagoras.',
      'The dot product $\\mathbf a\\cdot\\mathbf b = a_1b_1 + a_2b_2 + \\cdots$ equals $|\\mathbf a|\\,|\\mathbf b|\\cos\\theta$, so it measures how much two arrows point the same way.',
      'Two nonzero vectors are perpendicular, or orthogonal, exactly when their dot product is zero. Dividing a vector by its length gives a unit vector.'
    ],
    equations: [
      { label: 'Length', tex: '|\\mathbf a| = \\sqrt{a_1^2 + a_2^2} = \\sqrt{\\mathbf a\\cdot\\mathbf a}' },
      { label: 'Dot product', tex: '\\mathbf a\\cdot\\mathbf b = a_1 b_1 + a_2 b_2 = |\\mathbf a|\\,|\\mathbf b|\\cos\\theta' },
      { label: 'Angle between two vectors', tex: '\\cos\\theta = \\dfrac{\\mathbf a\\cdot\\mathbf b}{|\\mathbf a|\\,|\\mathbf b|}' },
      { label: 'Unit vector', tex: '\\hat{\\mathbf a} = \\dfrac{\\mathbf a}{|\\mathbf a|}' }
    ],
    terms: [
      { term: 'Vector', def: 'A quantity with a size and a direction, drawn as an arrow and written as a list of components.' },
      { term: 'Component', def: 'One entry of the list that describes a vector, such as $a_1$ in $\\mathbf a = (a_1, a_2)$.' },
      { term: 'Scalar', def: 'An ordinary number, used to scale a vector.' },
      { term: 'Dot product', def: 'The number $\\mathbf a\\cdot\\mathbf b = a_1b_1 + a_2b_2 + \\cdots$, which equals $|\\mathbf a|\\,|\\mathbf b|\\cos\\theta$.' },
      { term: 'Orthogonal', def: 'Perpendicular. Two nonzero vectors are orthogonal when their dot product is zero.' },
      { term: 'Unit vector', def: 'A vector of length one. Dividing a nonzero vector by its length, called normalizing it, gives one.' }
    ],
    further: ['The next lesson, M3.2, describes one arrow in many coordinate systems, with each component found from a dot product.']
  });

  // =====================================================================================
  // M3.2  Bases and components
  // =====================================================================================
  const R45 = Math.SQRT1_2;
  QM.lesson({
    id: 'm3l2',
    title: 'Bases and components',
    hook: 'Choose a set of building blocks and every vector becomes a list of numbers. Choose different blocks and the numbers change, while the arrow and its length stay the same.',
    objectives: [
      'Say what a basis is, and test whether a set of vectors is an orthonormal basis.',
      'Find the components of a vector in an orthonormal basis with dot products, and rebuild the vector from them.',
      'Explain why the length of a vector is the same in every orthonormal basis, and why the shortcuts fail in other bases.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.2', title: 'Bases and components', sub: 'One arrow, many descriptions' },
        say: ['In the last lesson, a vector was an arrow and a list of numbers at the same time.', 'But the list depends on a choice we made without noticing: which directions count as across and up.', 'This lesson makes that choice visible, and then changes it. The arrow stays the same while its list of numbers changes.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Building a vector from $\\mathbf e_1$ and $\\mathbf e_2$', 'Other building blocks, and what makes a basis', 'Orthonormal bases', 'Components as dot products, and rebuilding the vector', 'A turning basis: new components, same length'] },
        say: ['Here is the plan.', 'We start by building a vector out of the two unit vectors from last time.', 'Then we try other building blocks, and ask what makes a set of them a basis.', 'Then we single out the best kind of basis, called orthonormal.', 'In an orthonormal basis, each component is a single dot product, and we can rebuild the vector from its components.', 'Finally, we turn the basis and watch the components change while the length stays fixed.'],
        hold: 1
      },
      {
        section: 'Building blocks',
        show: {
          type: 'canvas', title: 'A vector built from $\\mathbf e_1$ and $\\mathbf e_2$',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 150, 560, 480, [-1, 6], [-1, 5]);
            vgrid(g, F, { labels: false, alpha: g.alpha(s, 0, 0.6) });
            const t1 = since(s, 1), base = t1 < 0 ? 1 : 0.35;
            arw(g, F, [0, 0], [1, 0], c.sky, { width: 5, alpha: base });
            arw(g, F, [0, 0], [0, 1], c.teal, { width: 5, alpha: base });
            g.tex('e1', '\\mathbf e_1', F.X(0.5), F.Y(0) + 30, { size: 28, color: c.sky, alpha: base });
            g.tex('e2', '\\mathbf e_2', F.X(0) - 30, F.Y(0.5), { size: 28, color: c.teal, alpha: base });
            if (t1 >= 0) {
              const steps = [[[0, 0], [1, 0], c.sky], [[1, 0], [2, 0], c.sky], [[2, 0], [3, 0], c.sky], [[3, 0], [3, 1], c.teal], [[3, 1], [3, 2], c.teal]];
              steps.forEach(([p, q, col], k) => { const a = g.ease((t1 - 0.4 - 0.5 * k) / 0.35); if (a > 0) arw(g, F, p, q, col, { width: 5, alpha: a }); });
              const af = g.ease((t1 - 3.1) / 0.6);
              if (af > 0) { arw(g, F, [0, 0], [3, 2], c.purple, { width: 5, alpha: af }); g.tex('ta', '\\mathbf a', F.X(1.5) - 22, F.Y(1) - 24, { size: 30, color: c.purple, alpha: af }); }
            }
            g.tex('eq', '\\mathbf a = 3\\,\\mathbf e_1 + 2\\,\\mathbf e_2', 930, 290, { size: 42, alpha: g.alpha(s, 2) });
            g.md('cap', 'the components **3** and **2** are the amounts of each block', 930, 370, { size: 23, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('basis', 'A set of building blocks like this is a **basis**.', 930, 480, { size: 26, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Recall from Lesson M3.1 the two unit vectors along the axes. e sub one points one step right, and e sub two points one step up.', 'The vector three, two is three copies of e sub one followed by two copies of e sub two, placed tip to tail.', 'So a equals three e sub one plus two e sub two. The components, three and two, are the amounts of each building block we need.', 'A set of building blocks like this is called a basis, and the amounts are the components of the vector in that basis.']
      },
      {
        show: {
          type: 'canvas', title: 'A different basis gives different components',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 150, 560, 480, [-1, 6], [-1, 5]);
            vgrid(g, F, { labels: false, alpha: g.alpha(s, 0, 0.6) });
            const dim = 1 - 0.8 * g.alpha(s, 3, 0.8);
            const t1 = since(s, 1), base = (t1 < 0 ? 1 : 0.35) * dim;
            arw(g, F, [0, 0], [1, 0], c.sky, { width: 5, alpha: base });
            arw(g, F, [0, 0], [1, 1], c.teal, { width: 5, alpha: base });
            g.tex('f1', '\\mathbf f_1', F.X(0.5), F.Y(0) + 30, { size: 28, color: c.sky, alpha: base });
            g.tex('f2', '\\mathbf f_2', F.X(0.5) - 26, F.Y(0.5) - 14, { size: 28, color: c.teal, alpha: base });
            if (t1 >= 0) {
              const steps = [[[0, 0], [1, 0], c.sky], [[1, 0], [2, 1], c.teal], [[2, 1], [3, 2], c.teal]];
              steps.forEach(([p, q, col], k) => { const a = g.ease((t1 - 0.4 - 0.55 * k) / 0.35); if (a > 0) arw(g, F, p, q, col, { width: 5, alpha: a * dim }); });
              const af = g.ease((t1 - 2.2) / 0.6);
              if (af > 0) { arw(g, F, [0, 0], [3, 2], c.purple, { width: 5, alpha: af * dim }); g.tex('ta', '\\mathbf a', F.X(1.5) - 22, F.Y(1) - 24, { size: 30, color: c.purple, alpha: af * dim }); }
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.line(F.X(-1), F.Y(-0.5), F.X(6), F.Y(3), { color: c.coral, width: 2, alpha: 0.45 * a3 });
              arw(g, F, [0, 0], [2, 1], c.coral, { width: 5, alpha: a3 });
              arw(g, F, [0, 0], [-0.9, -0.45], c.coral, { width: 5, alpha: a3 });
              g.circle(F.X(3), F.Y(2), 12, { color: c.coral, width: 2.5, alpha: a3 });
            }
            g.tex('eq', '\\mathbf a = 1\\,\\mathbf f_1 + 2\\,\\mathbf f_2', 930, 250, { size: 40, alpha: lineA(g, s, [1, 2, 3, 4], 0) });
            g.md('cap', 'components in this basis: **1** and **2**', 930, 318, { size: 23, color: c.fg2, alpha: lineA(g, s, [1, 2, 3, 4], 0) });
            g.md('any', 'Any two arrows that are not on one line make a basis of the plane.', 930, 410, { size: 23, color: c.fg2, width: 470, alpha: lineA(g, s, [1, 2, 3, 4], 1) });
            g.md('par', 'Two arrows on one line: every combination stays on that line, so the circled tip is out of reach.', 930, 505, { size: 23, color: c.coral, width: 470, alpha: lineA(g, s, [1, 2, 3, 4], 2) });
            g.md('def', 'A **basis** builds every vector, each in exactly one way.', 930, 605, { size: 25, width: 470, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Nothing forces us to use e sub one and e sub two. Here is another pair: f sub one points one step right, and f sub two points one step right and one step up.', 'The same vector a is one copy of f sub one plus two copies of f sub two. In this basis its components are one and two, not three and two.', 'Any two arrows in the plane make a basis, as long as they do not lie along the same line.', 'If they did, every combination of them would stay on that line, and most vectors could never be reached.', 'In words: a basis is a set of building blocks that makes every vector, and makes each one in exactly one way.'],
        hold: 1,
        ask: { q: 'In the basis $\\mathbf f_1 = (1, 0)$, $\\mathbf f_2 = (1, 1)$, what are the components of the vector $(0, 3)$?', choices: ['$0$ and $3$', '$3$ and $3$', '$-3$ and $3$', '$3$ and $-3$'], answer: 2, explain: 'Write $(0, 3) = c_1(1, 0) + c_2(1, 1) = (c_1 + c_2,\\ c_2)$. The second entry gives $c_2 = 3$, and the first gives $c_1 + 3 = 0$, so $c_1 = -3$. In a slanted basis the components are not the old coordinates.' }
      },
      {
        section: 'Orthonormal bases',
        show: {
          type: 'eq', title: 'The best kind of basis: orthonormal',
          lines: [
            { tex: '\\mathbf u_1\\cdot\\mathbf u_1 = 1, \\qquad \\mathbf u_2\\cdot\\mathbf u_2 = 1', note: 'every basis vector has length one', at: 1 },
            { tex: '\\mathbf u_1\\cdot\\mathbf u_2 = 0', note: 'different basis vectors are perpendicular', at: 2 },
            { tex: '\\mathbf u_i\\cdot\\mathbf u_j = \\delta_{ij} = \\begin{cases} 1 & i = j \\\\ 0 & i \\ne j \\end{cases}', box: true, note: 'the Kronecker delta', at: 3 }
          ]
        },
        say: ['Some bases are much easier to work with than others. The best ones have two properties.', 'Call the basis vectors u sub one and u sub two. First, each has length one, so its dot product with itself is one.', 'Second, different basis vectors are perpendicular, so their dot product is zero. A basis like this is called orthonormal: ortho for perpendicular, normal for length one.', 'Both conditions fit in one line using the Kronecker delta, delta sub i j, which equals one when i equals j and zero otherwise.']
      },
      {
        show: {
          type: 'canvas', title: 'An orthonormal basis turned by $45^\\circ$',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(100, 160, 440, 440, [-1.6, 1.6], [-1.6, 1.6]);
            g.line(F.X(-1.6), F.Y(0), F.X(1.6), F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.Y(-1.6), F.X(0), F.Y(1.6), { color: c.axis, width: 1.5 });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg3, width: 1.5, alpha: 0.6 });
            const ph = 45 * DEG * ramp(s, 0, 1.8, 1.2);
            const u1 = [Math.cos(ph), Math.sin(ph)], u2 = [-Math.sin(ph), Math.cos(ph)];
            rightMark(g, F, [0, 0], u1, u2, 22, { color: c.fg2 });
            arw(g, F, [0, 0], u1, c.sky, { width: 5 });
            arw(g, F, [0, 0], u2, c.teal, { width: 5 });
            const done = ph > 44 * DEG;
            g.tex('n1', done ? '\\mathbf u_1' : '\\mathbf e_1', F.X(1.22 * u1[0]), F.Y(1.22 * u1[1]), { size: 28, color: c.sky });
            g.tex('n2', done ? '\\mathbf u_2' : '\\mathbf e_2', F.X(1.22 * u2[0]), F.Y(1.22 * u2[1]), { size: 28, color: c.teal });
            const at = [1, 2, 3];
            g.tex('l0', '\\mathbf u_1 = \\tfrac{1}{\\sqrt 2}\\,(1, 1): \\quad \\mathbf u_1\\cdot\\mathbf u_1 = \\tfrac12\\,(1 + 1) = 1', 600, 270, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 0) });
            g.tex('l1', '\\mathbf u_2 = \\tfrac{1}{\\sqrt 2}\\,(-1, 1): \\quad \\mathbf u_2\\cdot\\mathbf u_2 = \\tfrac12\\,(1 + 1) = 1', 600, 370, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 1) });
            g.tex('l2', '\\mathbf u_1\\cdot\\mathbf u_2 = \\tfrac12\\,\\big(1\\cdot(-1) + 1\\cdot 1\\big) = 0', 600, 470, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 2) });
            g.md('l3', 'orthonormal', 600, 545, { size: 24, color: c.gold, anchor: 'w', alpha: g.alpha(s, 3) });
          }
        },
        say: ['Here is an orthonormal basis that is not the usual one: the usual pair, turned by forty five degrees.', 'u sub one is one over root two times one, one. Its dot product with itself is one half times one plus one, which is one.', 'u sub two is one over root two times minus one, one. Its dot product with itself is also one half times one plus one, which is one.', 'And u sub one dot u sub two is one half times minus one plus one, which is zero. Both conditions hold, so this basis is orthonormal.']
      },
      {
        section: 'Components are dot products',
        show: {
          type: 'eq', title: 'Finding components with one dot product each',
          lines: [
            { tex: '\\mathbf a = c_1\\,\\mathbf u_1 + c_2\\,\\mathbf u_2', note: 'unknown amounts $c_1$ and $c_2$', at: 1 },
            { tex: '\\mathbf u_1\\cdot\\mathbf a = c_1\\,(\\mathbf u_1\\cdot\\mathbf u_1) + c_2\\,(\\mathbf u_1\\cdot\\mathbf u_2)', note: 'dot both sides with $\\mathbf u_1$', at: 2 },
            { tex: '\\mathbf u_1\\cdot\\mathbf a = c_1\\cdot 1 + c_2\\cdot 0 = c_1', note: 'orthonormality', at: 3 },
            { tex: 'c_1 = \\mathbf u_1\\cdot\\mathbf a, \\qquad c_2 = \\mathbf u_2\\cdot\\mathbf a', box: true, at: 4 }
          ]
        },
        say: ['Here is why orthonormal bases are so convenient.', 'Suppose we want the components of a vector a in an orthonormal basis. Call the unknown amounts c sub one and c sub two.', 'Take the dot product of both sides with u sub one. The dot product is built from sums and products of components, so it splits across a sum, and the numbers c come out in front.', 'Now use orthonormality. u sub one dot u sub one is one, and u sub one dot u sub two is zero. Only c sub one survives.', 'So c sub one is simply u sub one dot a. In the same way, dotting with u sub two gives c sub two.', 'In words: in an orthonormal basis, each component is one dot product, with no equations to solve.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'A component is the length of a shadow',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(96, 150, 560, 480, [-2, 5], [-1, 5]);
            vgrid(g, F, { labels: false, alpha: 0.6 });
            const a = [3, 2], u1 = [R45, R45], u2 = [-R45, R45];
            const c1 = 5 * R45, c2 = -R45, p1 = [c1 * u1[0], c1 * u1[1]], p2 = [c2 * u2[0], c2 * u2[1]];
            g.line(F.X(-1), F.Y(-1), F.X(5), F.Y(5), { color: c.sky, width: 1.5, alpha: 0.4 });
            g.tex('u1', '\\mathbf u_1', F.X(0.71) - 30, F.Y(0.71) - 24, { size: 26, color: c.sky });
            const th0 = Math.atan2(2, 3);
            arc(g, F, [0, 0], 70, th0, PI / 4, { color: c.fg2, width: 2, alpha: g.alpha(s, 0) });
            g.tex('th', '\\theta', F.X(0) + 92, F.Y(0) - 48, { size: 24, color: c.fg2, alpha: g.alpha(s, 0) });
            const k1 = ramp(s, 1, 1.2, 0.4);
            if (k1 > 0) {
              g.line(F.X(a[0]), F.Y(a[1]), F.X(p1[0]), F.Y(p1[1]), { color: c.fg3, width: 1.5, alpha: g.alpha(s, 1) });
              rightMark(g, F, p1, [-R45, -R45], [R45, -R45], 14, { alpha: g.alpha(s, 1) });
              g.line(F.X(0), F.Y(0), F.X(p1[0] * k1), F.Y(p1[1] * k1), { color: c.sky, width: 10, alpha: 0.7 });
            }
            arw(g, F, [0, 0], u1, c.sky, { width: 4 });
            g.tex('c1', 'c_1 = \\tfrac{5}{\\sqrt 2} \\approx 3.54', 398, 335, { size: 26, color: c.sky, anchor: 'e', alpha: g.alpha(s, 2) });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.line(F.X(1), F.Y(-1), F.X(-2), F.Y(2), { color: c.teal, width: 1.5, alpha: 0.4 * a3 });
              arw(g, F, [0, 0], u2, c.teal, { width: 4, alpha: a3 });
              g.tex('u2', '\\mathbf u_2', F.X(-0.71) - 26, F.Y(0.71) - 6, { size: 26, color: c.teal, alpha: a3 });
              const k3 = ramp(s, 3, 1.0, 0.5);
              g.line(F.X(a[0]), F.Y(a[1]), F.X(p2[0]), F.Y(p2[1]), { color: c.fg3, width: 1.5, alpha: a3 });
              g.line(F.X(0), F.Y(0), F.X(p2[0] * k3), F.Y(p2[1] * k3), { color: c.teal, width: 10, alpha: 0.75 });
              g.tex('c2', 'c_2 \\approx -0.71', F.X(0.5) + 64, F.Y(-0.5) + 10, { size: 26, color: c.teal, alpha: g.alpha(s, 3) });
            }
            arw(g, F, [0, 0], a, c.purple, { width: 5 });
            g.tex('ta', '\\mathbf a = (3, 2)', F.X(3) + 58, F.Y(2) + 2, { size: 26, color: c.purple });
            g.tex('r0', '\\mathbf u_1\\cdot\\mathbf a = |\\mathbf u_1|\\,|\\mathbf a|\\cos\\theta = |\\mathbf a|\\cos\\theta', 940, 250, { size: 28, alpha: lineA(g, s, [0, 1, 2, 3], 0) });
            g.md('r1', 'the length of the shadow of $\\mathbf a$ on the line of $\\mathbf u_1$', 940, 340, { size: 23, color: c.fg2, width: 440, alpha: lineA(g, s, [0, 1, 2, 3], 1) });
            g.md('r2', 'the shadow is the **projection** of $\\mathbf a$ onto $\\mathbf u_1$, and $c_1$ is its signed length', 940, 435, { size: 23, color: c.fg2, width: 440, alpha: lineA(g, s, [0, 1, 2, 3], 2) });
            g.md('r3', '$c_2 < 0$: this shadow points backward along $\\mathbf u_2$', 940, 535, { size: 23, color: c.teal, width: 440, alpha: g.alpha(s, 3) });
          }
        },
        say: ['There is a picture behind this formula. Because u sub one has length one, u sub one dot a is the length of a times the cosine of the angle between them.', 'That is the length of the shadow a casts on the line of u sub one, when light falls perpendicular to that line.', 'The shadow is called the projection of a onto u sub one, and the component c sub one is its length, counted negative if it points backward.', 'The same is true for u sub two. Here the shadow points backward along u sub two, so c sub two is negative.']
      },
      {
        show: {
          type: 'eq', title: 'The components of $(3, 2)$ in the turned basis', size: 'sm',
          lines: [
            { tex: 'c_1 = \\mathbf u_1\\cdot\\mathbf a = \\tfrac{1}{\\sqrt 2}\\,(1\\cdot 3 + 1\\cdot 2) = \\tfrac{5}{\\sqrt 2} \\approx 3.54', at: 1 },
            { tex: 'c_2 = \\mathbf u_2\\cdot\\mathbf a = \\tfrac{1}{\\sqrt 2}\\,\\big((-1)\\cdot 3 + 1\\cdot 2\\big) = -\\tfrac{1}{\\sqrt 2} \\approx -0.71', at: 2 },
            { tex: 'c_1\\,\\mathbf u_1 + c_2\\,\\mathbf u_2 = \\tfrac52\\,(1, 1) - \\tfrac12\\,(-1, 1)', note: 'rebuild the vector', at: 3 },
            { tex: '= \\big(\\tfrac52 + \\tfrac12,\\ \\tfrac52 - \\tfrac12\\big) = (3, 2)', box: true, at: 4 }
          ]
        },
        say: ['Let us compute the components of three, two in the turned basis.', 'c sub one is u sub one dot a: one over root two, times three plus two. That is five over root two, about three point five four.', 'c sub two is u sub two dot a: one over root two, times minus three plus two. That is minus one over root two, about minus zero point seven one.', 'To check, rebuild the vector. Five over root two times u sub one is five halves times one, one. Minus one over root two times u sub two is minus one half times minus one, one.', 'Add them: five halves plus one half is three, and five halves minus one half is two. We are back to three, two.'],
        ask: { q: 'In the same turned basis, what is the component $c_2$ of the vector $(1, 1)$?', choices: ['$0$', '$1$', '$\\sqrt 2$', '$\\tfrac{1}{\\sqrt 2}$'], answer: 0, explain: '$c_2 = \\mathbf u_2\\cdot(1, 1) = \\tfrac{1}{\\sqrt 2}(-1 + 1) = 0$. The vector $(1, 1)$ points straight along $\\mathbf u_1$, so its shadow on the line of $\\mathbf u_2$ has zero length. Its other component is $c_1 = \\tfrac{1}{\\sqrt 2}(1 + 1) = \\sqrt 2$, its whole length.' }
      },
      {
        section: 'Turning the basis',
        show: {
          type: 'canvas', title: 'One arrow, a turning basis',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(90, 140, 500, 500, [-3.8, 3.8], [-3.8, 3.8]);
            vgrid(g, F, { labels: false, alpha: 0.55 });
            const t = since(s, 0), ph = t < 1 ? 0 : 0.3 * (t - 1);
            const u1 = [Math.cos(ph), Math.sin(ph)], u2 = [-Math.sin(ph), Math.cos(ph)], a = [3, 2];
            const c1 = a[0] * u1[0] + a[1] * u1[1], c2 = a[0] * u2[0] + a[1] * u2[1];
            const E = 6;
            g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(F.X(-3.8), F.Y(3.8), F.X(3.8) - F.X(-3.8), F.Y(-3.8) - F.Y(3.8)); g.ctx.clip();
            g.line(F.X(-E * u1[0]), F.Y(-E * u1[1]), F.X(E * u1[0]), F.Y(E * u1[1]), { color: c.sky, width: 1.5, alpha: 0.4 });
            g.line(F.X(-E * u2[0]), F.Y(-E * u2[1]), F.X(E * u2[0]), F.Y(E * u2[1]), { color: c.teal, width: 1.5, alpha: 0.4 });
            g.ctx.restore();
            const p1 = [c1 * u1[0], c1 * u1[1]], p2 = [c2 * u2[0], c2 * u2[1]];
            g.line(F.X(a[0]), F.Y(a[1]), F.X(p1[0]), F.Y(p1[1]), { color: c.fg3, width: 1.4 });
            g.line(F.X(a[0]), F.Y(a[1]), F.X(p2[0]), F.Y(p2[1]), { color: c.fg3, width: 1.4 });
            g.line(F.X(0), F.Y(0), F.X(p1[0]), F.Y(p1[1]), { color: c.sky, width: 10, alpha: 0.7 });
            g.line(F.X(0), F.Y(0), F.X(p2[0]), F.Y(p2[1]), { color: c.teal, width: 10, alpha: 0.7 });
            arw(g, F, [0, 0], u1, c.sky, { width: 4.5 });
            arw(g, F, [0, 0], u2, c.teal, { width: 4.5 });
            arw(g, F, [0, 0], a, c.purple, { width: 5 });
            g.tex('ta', '\\mathbf a', F.X(3) + 18, F.Y(2) - 18, { size: 30, color: c.purple });
            g.text('basis angle ' + (((ph / DEG) % 360)).toFixed(0) + '°', 660, 215, { font: 'mono', size: 22, color: c.fg3 });
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.tex('c1v', 'c_1 = ' + texN(c1), 660, 290, { size: 32, anchor: 'w', color: c.sky, alpha: a1 });
            g.tex('c2v', 'c_2 = ' + texN(c2), 660, 350, { size: 32, anchor: 'w', color: c.teal, alpha: a1 });
            g.tex('ccv', 'c_1^2 + c_2^2 = ' + texN(c1 * c1 + c2 * c2), 660, 440, { size: 32, anchor: 'w', color: c.gold, alpha: a2 });
            g.tex('len', '|\\mathbf a|^2 = 3^2 + 2^2 = 13', 660, 530, { size: 32, anchor: 'w', alpha: g.alpha(s, 3) });
          }
        },
        say: ['Now let the basis turn. The two basis vectors rotate together, staying perpendicular and of length one, while a stays fixed.', 'Watch the two shadows. As the basis turns, the components change smoothly, trading size between them.', 'But one number never changes: c sub one squared plus c sub two squared. It stays at thirteen, which is three squared plus two squared.', 'That number is the squared length of a, and the length of an arrow does not depend on the basis we use to describe it.']
      },
      {
        show: {
          type: 'eq', title: 'Why the length never changes', size: 'sm',
          lines: [
            { tex: '|\\mathbf a|^2 = \\mathbf a\\cdot\\mathbf a = (c_1\\mathbf u_1 + c_2\\mathbf u_2)\\cdot(c_1\\mathbf u_1 + c_2\\mathbf u_2)', at: 1 },
            { tex: '= c_1^2\\;\\mathbf u_1\\cdot\\mathbf u_1 + c_1c_2\\;\\mathbf u_1\\cdot\\mathbf u_2 + c_2c_1\\;\\mathbf u_2\\cdot\\mathbf u_1 + c_2^2\\;\\mathbf u_2\\cdot\\mathbf u_2', at: 2 },
            { tex: '= c_1^2\\cdot 1 + 0 + 0 + c_2^2\\cdot 1', note: 'orthonormality', at: 3 },
            { tex: '|\\mathbf a|^2 = c_1^2 + c_2^2', box: true, at: 4 }
          ]
        },
        say: ['Here is the algebra behind that.', 'Start from the squared length, a dot a, and write a in the orthonormal basis.', 'Expand the dot product of the two sums, just as you would multiply two binomials. That gives four terms.', 'The two middle terms contain u sub one dot u sub two, which is zero. The outer terms contain a basis vector dotted with itself, which is one.', 'What is left is c sub one squared plus c sub two squared. In words: in any orthonormal basis, the squared length is the sum of the squared components.'],
        hold: 1.5
      },
      {
        section: 'When the basis is not orthonormal',
        show: {
          type: 'eq', title: 'In a slanted basis, both shortcuts fail',
          lines: [
            { tex: '\\mathbf a = 1\\,\\mathbf f_1 + 2\\,\\mathbf f_2, \\qquad \\mathbf f_1 = (1, 0),\\ \\ \\mathbf f_2 = (1, 1)', at: 1 },
            { tex: '\\mathbf f_1\\cdot\\mathbf a = 1\\cdot 3 + 0\\cdot 2 = 3 \\;\\ne\\; c_1 = 1', note: 'no shortcut for components', at: 2 },
            { tex: 'c_1^2 + c_2^2 = 1 + 4 = 5 \\;\\ne\\; |\\mathbf a|^2 = 13', note: 'no shortcut for length', at: 3 }
          ]
        },
        say: ['Both shortcuts need an orthonormal basis.', 'Go back to the slanted basis, f sub one and f sub two, where a had components one and two.', 'The dot product f sub one dot a is one times three plus zero times two, which is three, not the component one. The shortcut for components fails.', 'And one squared plus two squared is five, not thirteen. The length formula fails too.', 'This is why quantum mechanics works almost entirely in orthonormal bases.']
      },
      {
        show: {
          type: 'cards', title: 'Where this is going', cols: 3,
          cards: [
            { k: 'STATES', head: 'One state, many bases', body: 'A quantum state is a vector. Each measurable quantity comes with its own orthonormal basis.', at: 1 },
            { k: 'COMPONENTS', head: 'Found by dot products', body: 'The components of the state in that basis carry the probabilities of the possible results.', at: 2 },
            { k: 'LENGTH', head: 'The same in every basis', body: 'For a unit vector, the squared components add to one in every orthonormal basis.', at: 3 }
          ]
        },
        say: ['Here is where this is going.', 'In quantum mechanics, a state is a vector, and each measurable quantity comes with its own orthonormal basis.', 'The components of the state in that basis carry the probabilities of the possible results, as later lessons will show.', 'And because the squared components add to the same total in every basis, a unit vector has squared components adding to one, whichever orthonormal basis we choose.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A **basis** builds every vector in exactly one way; the amounts needed are the **components**.',
            '**Orthonormal:** $\\mathbf u_i\\cdot\\mathbf u_j = \\delta_{ij}$, vectors of length one, mutually perpendicular.',
            'In an orthonormal basis, $c_i = \\mathbf u_i\\cdot\\mathbf a$: each component is the signed length of a shadow.',
            '$|\\mathbf a|^2 = c_1^2 + c_2^2$ in every orthonormal basis, but not in a slanted one.'
          ]
        },
        say: ['To recap.', 'A basis is a set of building blocks that makes every vector in exactly one way, and the amounts are the components.', 'An orthonormal basis has vectors of length one that are perpendicular to each other.', 'In an orthonormal basis, each component is the dot product with a basis vector: the length of a shadow, with a sign.', 'And the squared length is the sum of the squared components in every orthonormal basis. In Lesson M3.3, the components become complex numbers.']
      }
    ],
    explore: [
      {
        sim: 'm3Basis', title: 'One vector, many bases',
        config: { kind: 'orthonormal', v: [3, 2], phi: 0 },
        intro: 'The purple arrow $\\mathbf v$ stays put until you drag its tip. The sky and teal arrows are the basis, and the bars of the same colors are the components $c_1$ and $c_2$. In **Orthonormal**, turn the basis with the slider or let it turn by itself. In **Slanted**, drag the tips of $\\mathbf f_1$ and $\\mathbf f_2$ anywhere. The panel beside the grid compares the components with dot products and lengths.',
        tasks: [
          'In **Orthonormal**, set the basis angle to $0^\\circ$ and read $c_1$ and $c_2$. Predict both at $90^\\circ$ before you move the slider, then check. Where does $\\mathbf u_1$ point at $90^\\circ$?',
          'Turn on **Turn the basis slowly** and watch $c_1^2 + c_2^2$. Then drag $\\mathbf v$ to $(4, -1)$ and predict the value it will now hold steady at.',
          'With $\\mathbf v = (3, 2)$, find the basis angle at which $c_2 = 0$, as nearly as the slider allows. Predict $c_1$ there before you read it, and explain why.',
          'Switch to **Slanted** with $\\mathbf f_1 = (1, 0)$ and $\\mathbf f_2 = (1, 1)$. Predict the components of $\\mathbf v = (1, 3)$, then check. Compare $c_1$ with the dot product $\\mathbf f_1\\cdot\\mathbf v$ in the panel.',
          'Still in **Slanted**, drag $\\mathbf f_2$ slowly toward the line of $\\mathbf f_1$. What happens to the components as the two basis vectors become parallel, and what does the panel say when they are?'
        ]
      }
    ],
    examples: [
      {
        title: 'Components in a basis of space',
        prompt: 'The vectors $\\mathbf u_1 = \\tfrac17(2, 3, 6)$, $\\mathbf u_2 = \\tfrac17(3, -6, 2)$, and $\\mathbf u_3 = \\tfrac17(6, 2, -3)$ form a basis of space. Check that it is orthonormal, then find the components of $\\mathbf a = (7, 0, 7)$ in it.',
        steps: [
          '**Lengths.** $\\mathbf u_1\\cdot\\mathbf u_1 = \\tfrac{1}{49}(4 + 9 + 36) = 1$. The same three squares, in another order, appear for $\\mathbf u_2$ and $\\mathbf u_3$, so all three have length one.',
          '**Perpendicular pairs.** $\\mathbf u_1\\cdot\\mathbf u_2 = \\tfrac{1}{49}(6 - 18 + 12) = 0$, $\\;\\mathbf u_1\\cdot\\mathbf u_3 = \\tfrac{1}{49}(12 + 6 - 18) = 0$, $\\;\\mathbf u_2\\cdot\\mathbf u_3 = \\tfrac{1}{49}(18 - 12 - 6) = 0$. The basis is orthonormal.',
          '**First component.** $c_1 = \\mathbf u_1\\cdot\\mathbf a = \\tfrac17(2\\cdot 7 + 3\\cdot 0 + 6\\cdot 7) = \\tfrac17(14 + 42) = 8$.',
          '**Second component.** $c_2 = \\mathbf u_2\\cdot\\mathbf a = \\tfrac17(3\\cdot 7 - 6\\cdot 0 + 2\\cdot 7) = \\tfrac17(21 + 14) = 5$.',
          '**Third component.** $c_3 = \\mathbf u_3\\cdot\\mathbf a = \\tfrac17(6\\cdot 7 + 2\\cdot 0 - 3\\cdot 7) = \\tfrac17(42 - 21) = 3$.',
          '**Check the length.** $|\\mathbf a|^2 = 49 + 0 + 49 = 98$, and $c_1^2 + c_2^2 + c_3^2 = 64 + 25 + 9 = 98$. They agree, as they must in an orthonormal basis.',
          '**Rebuild.** $8\\mathbf u_1 + 5\\mathbf u_2 + 3\\mathbf u_3 = \\tfrac17(16 + 15 + 18,\\ 24 - 30 + 6,\\ 48 + 10 - 9) = \\tfrac17(49, 0, 49) = (7, 0, 7)$.'
        ],
        takeaway: 'In an orthonormal basis every component is one dot product, in any number of dimensions. The sum of squared components gives a free check on the arithmetic.'
      },
      {
        title: 'A basis turned by any angle',
        prompt: 'Turn the usual basis counterclockwise by an angle $\\varphi$, so that $\\mathbf u_1 = (\\cos\\varphi, \\sin\\varphi)$ and $\\mathbf u_2 = (-\\sin\\varphi, \\cos\\varphi)$. Find the components of $\\mathbf a = (a_1, a_2)$, show that the length is unchanged, and evaluate for $\\mathbf a = (4, 2)$ and $\\varphi = 30^\\circ$.',
        steps: [
          '**Orthonormal?** $\\mathbf u_1\\cdot\\mathbf u_1 = \\cos^2\\varphi + \\sin^2\\varphi = 1$, the same holds for $\\mathbf u_2$, and $\\mathbf u_1\\cdot\\mathbf u_2 = -\\cos\\varphi\\sin\\varphi + \\sin\\varphi\\cos\\varphi = 0$.',
          '**Components.** $c_1 = \\mathbf u_1\\cdot\\mathbf a = a_1\\cos\\varphi + a_2\\sin\\varphi$, and $c_2 = \\mathbf u_2\\cdot\\mathbf a = -a_1\\sin\\varphi + a_2\\cos\\varphi$.',
          '**Square each.** $c_1^2 = a_1^2\\cos^2\\varphi + 2a_1a_2\\cos\\varphi\\sin\\varphi + a_2^2\\sin^2\\varphi$, and $c_2^2 = a_1^2\\sin^2\\varphi - 2a_1a_2\\sin\\varphi\\cos\\varphi + a_2^2\\cos^2\\varphi$.',
          '**Add.** The cross terms $\\pm 2a_1a_2\\cos\\varphi\\sin\\varphi$ cancel, and $\\cos^2\\varphi + \\sin^2\\varphi = 1$ collapses the rest: $c_1^2 + c_2^2 = a_1^2 + a_2^2$.',
          '**Numbers.** With $\\cos 30^\\circ = \\tfrac{\\sqrt 3}{2}$ and $\\sin 30^\\circ = \\tfrac12$: $c_1 = 4\\cdot\\tfrac{\\sqrt 3}{2} + 2\\cdot\\tfrac12 = 2\\sqrt 3 + 1 \\approx 4.46$ and $c_2 = -4\\cdot\\tfrac12 + 2\\cdot\\tfrac{\\sqrt 3}{2} = \\sqrt 3 - 2 \\approx -0.27$.',
          '**Check.** $c_1^2 + c_2^2 = (13 + 4\\sqrt 3) + (7 - 4\\sqrt 3) = 20$, which is $4^2 + 2^2$.'
        ],
        takeaway: 'Turning the basis mixes the two components, but the mixture always preserves the sum of their squares. That is why length belongs to the arrow and not to the basis.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Orthonormal or not', prompt: 'Which of these pairs are orthonormal bases of the plane? Select all that apply.', choices: ['$(1, 0)$ and $(0, -1)$', '$(0.6, 0.8)$ and $(-0.8, 0.6)$', '$(1, 1)$ and $(1, -1)$', '$(0.6, 0.8)$ and $(0.8, 0.6)$', '$\\tfrac{1}{\\sqrt 2}(1, 1)$ and $\\tfrac{1}{\\sqrt 2}(1, -1)$'], answer: [0, 1, 4], hints: ['Check two things for each pair: both lengths are one, and the dot product of the pair is zero.'], solution: 'First pair: lengths 1 and 1, dot product 0, so orthonormal. Second: $0.36 + 0.64 = 1$ for each, and $-0.48 + 0.48 = 0$, so orthonormal. Third: perpendicular, but each has length $\\sqrt 2$, so it is orthogonal and not normalized. Fourth: both have length one, but the dot product is $0.48 + 0.48 = 0.96$. Fifth: lengths 1 and dot product $\\tfrac12(1 - 1) = 0$, so orthonormal.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A component', prompt: 'In the orthonormal basis $\\mathbf u_1 = (0.6, 0.8)$, $\\mathbf u_2 = (-0.8, 0.6)$, find the component $c_1$ of $\\mathbf a = (5, -1)$.', answer: 2.2, tolAbs: 1e-6, hints: ['$c_1 = \\mathbf u_1\\cdot\\mathbf a$.'], solution: '$c_1 = 0.6\\cdot 5 + 0.8\\cdot(-1) = 3 - 0.8 = 2.2$. For completeness, $c_2 = -0.8\\cdot 5 + 0.6\\cdot(-1) = -4.6$, and $2.2^2 + 4.6^2 = 4.84 + 21.16 = 26 = 5^2 + 1^2$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Length from components', prompt: 'A vector has components $c_1 = 2$ and $c_2 = -3$ in some orthonormal basis. What is its length?', answer: 3.60555, tol: 0.002, hints: ['In an orthonormal basis, $|\\mathbf a|^2 = c_1^2 + c_2^2$.'], solution: '$|\\mathbf a| = \\sqrt{4 + 9} = \\sqrt{13} \\approx 3.606$. You do not need to know which orthonormal basis it was.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Rebuilding', prompt: 'A vector has components $c_1 = 2$ and $c_2 = 1$ in the basis $\\mathbf u_1 = (0.6, 0.8)$, $\\mathbf u_2 = (-0.8, 0.6)$. What is its ordinary first component, the amount of $\\mathbf e_1$?', answer: 0.4, tolAbs: 1e-6, hints: ['Rebuild the vector: $2\\,\\mathbf u_1 + 1\\,\\mathbf u_2$.'], solution: '$2\\,(0.6, 0.8) + 1\\,(-0.8, 0.6) = (1.2 - 0.8,\\ 1.6 + 0.6) = (0.4, 2.2)$. Its first component is $0.4$. Check: $0.4^2 + 2.2^2 = 5 = 2^2 + 1^2$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A turned basis', prompt: 'Turn the usual basis by $60^\\circ$: $\\mathbf u_1 = (\\tfrac12, \\tfrac{\\sqrt 3}{2})$ and $\\mathbf u_2 = (-\\tfrac{\\sqrt 3}{2}, \\tfrac12)$. Find the component $c_2$ of $\\mathbf a = (2, 0)$.', answer: -1.73205, tol: 0.002, hints: ['$c_2 = \\mathbf u_2\\cdot\\mathbf a$.', 'Only the first component of $\\mathbf a$ is nonzero.'], solution: '$c_2 = -\\tfrac{\\sqrt 3}{2}\\cdot 2 + \\tfrac12\\cdot 0 = -\\sqrt 3 \\approx -1.732$. Also $c_1 = \\tfrac12\\cdot 2 = 1$, and $1 + 3 = 4 = |\\mathbf a|^2$. The negative sign says the shadow on the line of $\\mathbf u_2$ points backward: $\\mathbf u_2$ points at $150^\\circ$, more than a right angle away from $\\mathbf a$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A slanted basis', prompt: 'In the basis $\\mathbf f_1 = (1, 0)$, $\\mathbf f_2 = (1, 2)$, find the component $c_1$ of $\\mathbf a = (5, 4)$.', answer: 3, tolAbs: 1e-6, hints: ['Write $(5, 4) = c_1(1, 0) + c_2(1, 2) = (c_1 + c_2,\\ 2c_2)$ and match the entries.'], solution: 'Matching the second entries, $2c_2 = 4$, so $c_2 = 2$. Then $c_1 + 2 = 5$, so $c_1 = 3$. The dot product $\\mathbf f_1\\cdot\\mathbf a = 5$ is not $c_1$, because this basis is not orthonormal.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Completing a basis', prompt: 'In space, $\\mathbf u_1 = \\tfrac{1}{\\sqrt 2}(1, 1, 0)$ and $\\mathbf u_2 = (0, 0, 1)$ are orthonormal. Find a third vector $\\mathbf u_3 = (x, y, 0)$ that has length one, is perpendicular to both, and has $x > 0$. Enter $x$.', answer: 0.707107, tol: 0.005, hints: ['$\\mathbf u_3\\cdot\\mathbf u_2 = 0$ holds automatically. What does $\\mathbf u_3\\cdot\\mathbf u_1 = 0$ say about $y$?', 'Then use $x^2 + y^2 = 1$.'], solution: '$\\mathbf u_3\\cdot\\mathbf u_1 = \\tfrac{1}{\\sqrt 2}(x + y) = 0$ gives $y = -x$. Length one gives $2x^2 = 1$, so $x = \\tfrac{1}{\\sqrt 2} \\approx 0.707$ and $\\mathbf u_3 = \\tfrac{1}{\\sqrt 2}(1, -1, 0)$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Dot products in any orthonormal basis', prompt: 'Let $\\mathbf a$ and $\\mathbf b$ have components $c_1, c_2$ and $d_1, d_2$ in an orthonormal basis $\\mathbf u_1, \\mathbf u_2$. Show that $\\mathbf a\\cdot\\mathbf b = c_1d_1 + c_2d_2$. Why does this mean the angle between two arrows can be computed in any orthonormal basis?', hints: ['Write $\\mathbf a = c_1\\mathbf u_1 + c_2\\mathbf u_2$ and $\\mathbf b = d_1\\mathbf u_1 + d_2\\mathbf u_2$, and expand the dot product into four terms, as in the lecture.'], solution: 'Expanding, $\\mathbf a\\cdot\\mathbf b = c_1d_1\\,\\mathbf u_1\\cdot\\mathbf u_1 + c_1d_2\\,\\mathbf u_1\\cdot\\mathbf u_2 + c_2d_1\\,\\mathbf u_2\\cdot\\mathbf u_1 + c_2d_2\\,\\mathbf u_2\\cdot\\mathbf u_2$. Orthonormality makes the middle two terms zero and the outer two factors one, so $\\mathbf a\\cdot\\mathbf b = c_1d_1 + c_2d_2$. The lengths come out the same way (take $\\mathbf b = \\mathbf a$). Since $\\cos\\theta = \\mathbf a\\cdot\\mathbf b/(|\\mathbf a|\\,|\\mathbf b|)$ uses only dot products, the same angle comes out of the components in every orthonormal basis, as it must, since the angle belongs to the arrows. In a slanted basis the cross terms survive and the formula fails.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'Lining up the basis', prompt: 'For which angle $\\varphi$ between $0^\\circ$ and $180^\\circ$ does the turned basis $\\mathbf u_1 = (\\cos\\varphi, \\sin\\varphi)$, $\\mathbf u_2 = (-\\sin\\varphi, \\cos\\varphi)$ give $\\mathbf a = (3, 4)$ the components $c_1 = 5$ and $c_2 = 0$? Answer in degrees, to the nearest tenth of a degree.', answer: 53.1301, tolAbs: 0.06, units: 'degrees', hints: ['$c_2 = -3\\sin\\varphi + 4\\cos\\varphi$ must vanish.', 'That gives $\\tan\\varphi = 4/3$. Then check that $c_1$ comes out as $+5$, not $-5$.'], solution: '$c_2 = 0$ gives $4\\cos\\varphi = 3\\sin\\varphi$, so $\\tan\\varphi = \\tfrac43$ and $\\varphi \\approx 53.13^\\circ$ in the range given. Then $\\cos\\varphi = 0.6$ and $\\sin\\varphi = 0.8$, so $c_1 = 3(0.6) + 4(0.8) = 5$. The basis vector $\\mathbf u_1$ now points straight along $\\mathbf a$, so the whole length, 5, sits in one component.' }
    ],
    keyIdeas: [
      'A basis is a set of vectors that builds every vector in exactly one way. The amounts needed are the components in that basis, and they change when the basis changes.',
      'An orthonormal basis has vectors of length one that are mutually perpendicular: $\\mathbf u_i\\cdot\\mathbf u_j = \\delta_{ij}$.',
      'In an orthonormal basis each component is a dot product, $c_i = \\mathbf u_i\\cdot\\mathbf a$: the signed length of the shadow of $\\mathbf a$ on the line of $\\mathbf u_i$.',
      'The squared length $c_1^2 + c_2^2 + \\cdots$ is the same in every orthonormal basis. In a basis that is not orthonormal, neither shortcut works.'
    ],
    equations: [
      { label: 'Expansion in a basis', tex: '\\mathbf a = c_1\\,\\mathbf u_1 + c_2\\,\\mathbf u_2' },
      { label: 'Orthonormal basis', tex: '\\mathbf u_i\\cdot\\mathbf u_j = \\delta_{ij}' },
      { label: 'Components', tex: 'c_i = \\mathbf u_i\\cdot\\mathbf a' },
      { label: 'Length in any orthonormal basis', tex: '|\\mathbf a|^2 = c_1^2 + c_2^2' }
    ],
    terms: [
      { term: 'Basis', def: 'A set of vectors from which every vector can be built in exactly one way. In the plane: any two vectors that do not lie on one line.' },
      { term: 'Components in a basis', def: 'The amounts $c_i$ of each basis vector needed to build a vector: $\\mathbf a = c_1\\mathbf u_1 + c_2\\mathbf u_2$.' },
      { term: 'Orthonormal basis', def: 'A basis of unit vectors that are perpendicular to one another.' },
      { term: 'Kronecker delta', def: 'The symbol $\\delta_{ij}$, equal to 1 when $i = j$ and to 0 otherwise.' },
      { term: 'Projection', def: 'The shadow of a vector on a line through the origin. Onto a unit vector $\\mathbf u$, its signed length is $\\mathbf u\\cdot\\mathbf a$.' }
    ],
    further: ['The next lesson, M3.3, allows complex components and adjusts the dot product so that lengths stay real and positive.']
  });

  // =====================================================================================
  // M3.3  Complex vectors and the inner product
  // =====================================================================================
  // a small complex plane for one component: axes, faint grid, unit ticks
  function cplane(g, F, o) {
    o = o || {};
    const c = g.c, al = o.alpha === undefined ? 1 : o.alpha;
    vgrid(g, F, { labels: false, alpha: 0.6 * al });
    g.text('Re', F.X(F.xr[1]) - 4, F.Y(0) - 12, { font: 'mono', size: 14, color: c.fg3, align: 'right', alpha: al });
    g.text('Im', F.X(0) + 8, F.Y(F.yr[1]) + 12, { font: 'mono', size: 14, color: c.fg3, alpha: al });
  }
  QM.lesson({
    id: 'm3l3',
    title: 'Complex vectors and the inner product',
    hook: 'Quantum states are vectors with complex components. Measuring their lengths takes one change to the dot product, a complex conjugate, and that change gives the inner product.',
    objectives: [
      'Compute the inner product $\\braket{u}{v} = \\sum_i u_i^*v_i$ of two complex vectors, and explain why the conjugate is needed.',
      'Use $\\braket{v}{u} = \\braket{u}{v}^*$, and test complex vectors for orthogonality.',
      'Normalize a complex vector, and find its components in an orthonormal basis as inner products.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.3', title: 'Complex vectors and the inner product', sub: 'Why lengths need a conjugate' },
        say: ['So far every component has been a real number.', 'Quantum mechanics needs vectors whose components are complex numbers, the numbers from Unit M1.', 'This lesson extends lengths and dot products to such vectors. One small change, a complex conjugate, makes everything work.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Vectors with complex components', 'Why the old length formula fails', 'The inner product $\\braket{u}{v}$, with a conjugate', 'Swapping the order, orthogonality, and normalizing', 'Components as inner products'] },
        say: ['Here is the plan.', 'First, vectors whose components are complex numbers.', 'Then we watch the old recipe for length break down.', 'Then we repair it with a conjugate, which gives the inner product, written with angle brackets.', 'Then we see what happens when we swap the two vectors, what orthogonal means now, and how to normalize.', 'Finally, components in a basis become inner products, just as before.'],
        hold: 1
      },
      {
        section: 'Complex components',
        show: {
          type: 'canvas', title: 'A vector with complex components',
          draw(g, s) {
            const c = g.c;
            const F1 = g.frame(90, 205, 300, 300, [-3, 3], [-3, 3]), F2 = g.frame(430, 205, 300, 300, [-3, 3], [-3, 3]);
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              cplane(g, F1, { alpha: a1 }); cplane(g, F2, { alpha: a1 });
              const k = ramp(s, 3, 1.6, 0.6), th = k * PI / 2;
              const rot = z => [z[0] * Math.cos(th) - z[1] * Math.sin(th), z[0] * Math.sin(th) + z[1] * Math.cos(th)];
              [[F1, [1, 1], 'v_1 = 1 + i'], [F2, [2, -1], 'v_2 = 2 - i']].forEach(([F, z, t], i) => {
                arw(g, F, [0, 0], z, c.purple, { width: 4, alpha: k > 0 ? 0.35 * a1 : a1 });
                if (k > 0) arw(g, F, [0, 0], rot(z), c.gold, { width: 4 });
                g.tex('cap' + i, t, F.X(0), F.Y(-3) + 32, { size: 26, color: c.purple, alpha: a1 });
              });
              if (k > 0.95) { g.tex('r1', '-1 + i', F1.X(-1) - 34, F1.Y(1) - 14, { size: 22, color: c.gold }); g.tex('r2', '1 + 2i', F2.X(1) + 36, F2.Y(2), { size: 22, color: c.gold }); }
            }
            g.tex('col', '\\mathbf v = \\begin{pmatrix} 1 + i \\\\ 2 - i \\end{pmatrix}', 1000, 280, { size: 40, alpha: g.alpha(s, 0) });
            g.tex('rules', '\\mathbf u + \\mathbf v = \\begin{pmatrix} u_1 + v_1 \\\\ u_2 + v_2 \\end{pmatrix}, \\quad c\\,\\mathbf v = \\begin{pmatrix} c\\,v_1 \\\\ c\\,v_2 \\end{pmatrix}', 1000, 420, { size: 28, color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('iv', 'i\\,\\mathbf v = \\begin{pmatrix} -1 + i \\\\ 1 + 2i \\end{pmatrix}', 1000, 560, { size: 36, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['A complex vector is a list of complex numbers. This vector v has two components: one plus i, and two minus i.', 'We cannot draw it as one arrow anymore. Instead, picture each component as an arrow in its own complex plane.', 'Adding and scaling work as before, one component at a time, except that the scaling number may now be complex.', 'For example, multiply v by i. One plus i becomes minus one plus i, and two minus i becomes one plus two i: each arrow turns a quarter turn, as in Lesson M1.1.']
      },
      {
        section: 'Length',
        show: {
          type: 'eq', title: 'The old length recipe fails', size: 'sm',
          lines: [
            { tex: 'v_1^2 + v_2^2 = (1 + i)^2 + (2 - i)^2', note: 'square and add, as for real vectors', at: 0 },
            { tex: '(1 + i)^2 = 1 + 2i + i^2 = 2i, \\qquad (2 - i)^2 = 4 - 4i + i^2 = 3 - 4i', at: 1 },
            { tex: 'v_1^2 + v_2^2 = 2i + 3 - 4i = 3 - 2i', note: 'not even a real number', at: 2 },
            { tex: '\\mathbf w = (1,\\ i): \\qquad w_1^2 + w_2^2 = 1 + i^2 = 0', note: 'a nonzero vector would have length zero', at: 3 }
          ]
        },
        say: ['Start with length, and try the old recipe on v: square each component and add.', 'Expand each square. One plus i squared is one plus two i plus i squared, which is two i. Two minus i squared is four minus four i plus i squared, which is three minus four i.', 'The sum is three minus two i, which is not even a real number. It cannot be a squared length.', 'Worse, the vector one, i would get one squared plus i squared, which is zero: a vector that is clearly not zero, with length zero.']
      },
      {
        show: {
          type: 'eq', title: 'The repair: multiply each component by its conjugate', size: 'sm',
          lines: [
            { tex: 'z = a + bi, \\quad z^* = a - bi, \\quad z^*z = a^2 + b^2 = |z|^2', note: 'recall from Lesson M1.2', at: 0 },
            { tex: '|\\mathbf v|^2 = v_1^*v_1 + v_2^*v_2 = |v_1|^2 + |v_2|^2', box: true, at: 1 },
            { tex: '|1 + i|^2 + |2 - i|^2 = (1 + 1) + (4 + 1) = 7', note: 'for $\\mathbf v$', at: 2 },
            { tex: '|1|^2 + |i|^2 = 1 + 1 = 2', note: 'for $\\mathbf w = (1, i)$', at: 3 }
          ]
        },
        say: ['The fix comes from Lesson M1.2. The conjugate of z equals a plus b i is z star, a minus b i, and z star times z is a squared plus b squared: real, and never negative.', 'So define the squared length of a complex vector by multiplying each component by its own conjugate, and adding. Each term is the squared size of one component.', 'For v, the squared sizes are two and five, so the squared length is seven.', 'For the vector one, i, we get one plus one, which is two: real, positive, and zero only for the zero vector.'],
        hold: 1
      },
      {
        section: 'The inner product',
        show: {
          type: 'eq', title: 'The inner product',
          lines: [
            { tex: '\\braket{u}{v} = u_1^*v_1 + u_2^*v_2 + \\cdots = \\sum_i u_i^*\\,v_i', box: true, note: 'conjugate the first vector; $\\sum_i$ adds over every component', at: 1 },
            { tex: '\\braket{v}{v} = \\sum_i |v_i|^2 = |\\mathbf v|^2', note: 'a vector with itself: its squared length', at: 3 },
            { tex: '\\mathbf u, \\mathbf v \\text{ real}: \\quad \\braket{u}{v} = \\mathbf u\\cdot\\mathbf v', note: 'nothing to conjugate', at: 4 }
          ]
        },
        say: ['The same repair turns the dot product into the inner product.', 'To combine two complex vectors u and v, conjugate each component of the first, multiply by the matching component of the second, and add.', 'We write it with angle brackets and a bar between the letters, and read it as the inner product of u with v. The bracket notation is due to Paul Dirac.', 'A vector with itself gives the sum of the squared sizes of its components: the squared length we just defined.', 'For real vectors, conjugating changes nothing, so the inner product is the dot product from Lesson M3.1.']
      },
      {
        show: {
          type: 'canvas', title: 'Why the conjugate works',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(90, 150, 480, 480, [-1, 8], [-4.5, 4.5]);
            vgrid(g, F, { labels: false, alpha: 0.55 });
            g.text('Re', F.X(8) - 4, F.Y(0) - 14, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            g.text('Im', F.X(0) + 8, F.Y(4.5) + 14, { font: 'mono', size: 15, color: c.fg3 });
            const nc = 1 - 0.75 * g.alpha(s, 3, 0.8);
            const t2 = since(s, 2);
            if (t2 >= 0) {
              const k1 = g.ease((t2 - 0.3) / 0.6), k2 = g.ease((t2 - 1.1) / 0.6), k3 = g.ease((t2 - 1.9) / 0.6);
              if (k1 > 0) arw(g, F, [0, 0], [0, 2 * k1], c.sky, { width: 4.5, alpha: nc });
              if (k2 > 0) arw(g, F, [0, 2], [3 * k2, 2 - 4 * k2], c.coral, { width: 4.5, alpha: nc });
              if (k3 > 0) arw(g, F, [0, 0], [3 * k3, -2 * k3], c.gold, { width: 5, alpha: nc });
              g.tex('n1', '2i', F.X(0) - 26, F.Y(1), { size: 26, color: c.sky, alpha: k1 * nc });
              g.tex('n2', '3 - 4i', F.X(0.75) + 52, F.Y(1), { size: 26, color: c.coral, alpha: k2 * nc });
              g.tex('n3', '3 - 2i', F.X(3) + 46, F.Y(-2) + 8, { size: 26, color: c.gold, alpha: k3 * nc });
            }
            const t3 = since(s, 3);
            if (t3 >= 0) {
              const k1 = g.ease((t3 - 0.6) / 0.6), k2 = g.ease((t3 - 1.4) / 0.6), k3 = g.ease((t3 - 2.2) / 0.6);
              if (k1 > 0) arw(g, F, [0, 0], [2 * k1, 0], c.sky, { width: 4.5 });
              if (k2 > 0) arw(g, F, [2, 0], [2 + 5 * k2, 0], c.coral, { width: 4.5 });
              if (k3 > 0) arw(g, F, [0, -0.45], [7 * k3, -0.45], c.gold, { width: 5 });
              g.tex('c1', '2', F.X(1), F.Y(0) - 22, { size: 26, color: c.sky, alpha: k1 });
              g.tex('c2', '5', F.X(4.5), F.Y(0) - 22, { size: 26, color: c.coral, alpha: k2 });
              g.tex('c3', '7', F.X(7) + 4, F.Y(-0.45) + 28, { size: 26, color: c.gold, alpha: k3 });
            }
            const at = [0, 1, 2, 3];
            g.md('w0', 'Each product of components is an arrow. The inner product adds the arrows tip to tail.', 640, 205, { size: 23, color: c.fg2, width: 560, anchor: 'w', alpha: lineA(g, s, at, 0) });
            g.md('w1', 'Multiplying adds angles (Lesson M1.3), so squaring **doubles** each angle: $(1 + i)^2 = 2i$ points straight up.', 640, 295, { size: 23, color: c.fg2, width: 560, anchor: 'w', alpha: lineA(g, s, at, 1) });
            g.tex('w2', 'v_1v_1 + v_2v_2 = 2i + (3 - 4i) = 3 - 2i', 640, 390, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 2) });
            g.md('w3', 'The conjugate has the **opposite** angle, so $z^*z$ has angle zero.', 640, 470, { size: 23, color: c.fg2, width: 560, anchor: 'w', alpha: g.alpha(s, 3) });
            g.tex('w4', 'v_1^*v_1 + v_2^*v_2 = 2 + 5 = 7', 640, 545, { size: 30, color: c.gold, anchor: 'w', alpha: g.alpha(s, 3) });
          }
        },
        say: ['Here is a picture of what the conjugate does. Each product of components is a complex number, an arrow, and the inner product adds those arrows tip to tail.', 'Without the conjugate, each component is squared. Multiplying complex numbers adds their angles, as in Lesson M1.3, so squaring doubles each angle.', 'The arrows two i and three minus four i point different ways, and their sum, three minus two i, lands off the real axis.', 'With the conjugate, each component is multiplied by its mirror image, whose angle is opposite. The angles cancel, so every arrow lies along the positive real axis and they can only add.', 'In words: the conjugate cancels the angle of each component, so the inner product of a vector with itself is real and never negative.'],
        hold: 1.5
      },
      {
        section: 'Order matters',
        show: {
          type: 'eq', title: 'Computing an inner product',
          lines: [
            { tex: '\\mathbf u = (1,\\ i), \\qquad \\mathbf v = (2,\\ 1 + i)', at: 0 },
            { tex: '\\braket{u}{v} = (1)^*(2) + (i)^*(1 + i)', note: 'conjugate the components of $\\mathbf u$', at: 1 },
            { tex: '= 2 + (-i)(1 + i) = 2 - i - i^2', at: 2 },
            { tex: '= 3 - i', box: true, note: 'because $-i^2 = +1$', at: 3 }
          ]
        },
        say: ['Let us compute one. Take u equals one, i, and v equals two, one plus i.', 'Conjugate the components of u: the conjugate of one is one, and the conjugate of i is minus i. Then multiply by the matching components of v, and add.', 'The first term is two. The second is minus i times one plus i, which is minus i minus i squared.', 'Since i squared is minus one, minus i squared is plus one. Altogether the inner product is three minus i.']
      },
      {
        show: {
          type: 'eq', title: 'Swapping the order conjugates the result', size: 'sm',
          lines: [
            { tex: '\\braket{v}{u} = (2)^*(1) + (1 + i)^*(i) = 2 + (1 - i)\\,i', note: 'now conjugate the components of $\\mathbf v$', at: 1 },
            { tex: '= 2 + i - i^2 = 3 + i', at: 2 },
            { tex: '(zw)^* = z^*w^*, \\qquad (z^*)^* = z', note: 'conjugating flips angles; multiplying adds them', at: 3 },
            { tex: '\\braket{v}{u} = \\sum_i v_i^*u_i = \\sum_i \\big(u_i^*v_i\\big)^* = \\braket{u}{v}^*', box: true, note: 'and the conjugate of a sum is the sum of the conjugates', at: 4 }
          ]
        },
        say: ['Now swap the order, so that v comes first and its components get conjugated.', 'The first term is two times one. The second is one minus i, times i.', 'Expand: i minus i squared is i plus one, so the total is three plus i, the complex conjugate of the first answer. This always happens.', 'Conjugating flips angles and multiplying adds them, so the conjugate of a product is the product of the conjugates. And conjugating twice changes nothing.', 'So each term of one bracket is the conjugate of the matching term of the other, and adding up the terms carries this over to the whole bracket.', 'In words: for complex vectors the order inside the bracket matters, but only up to a conjugate.'],
        hold: 1,
        ask: { q: 'If $\\braket{u}{v} = 2 - 3i$, what is $\\braket{v}{u}$?', choices: ['$2 - 3i$', '$2 + 3i$', '$-2 + 3i$', '$3 - 2i$'], answer: 1, explain: 'Swapping the vectors conjugates the inner product: $\\braket{v}{u} = \\braket{u}{v}^* = 2 + 3i$. Only the sign of the imaginary part changes. When an inner product is real, the order does not matter at all.' }
      },
      {
        section: 'Orthogonal and normalized',
        show: {
          type: 'eq', title: 'Orthogonal complex vectors', size: 'sm',
          lines: [
            { tex: '\\braket{u}{w} = 0', box: true, note: 'the definition of orthogonal', at: 0 },
            { tex: '\\mathbf u = (1,\\ i),\\ \\mathbf w = (1,\\ -i): \\quad \\braket{u}{w} = 1\\cdot 1 + (-i)(-i) = 1 + i^2 = 0', at: 1 },
            { tex: '\\text{without the conjugate:} \\quad 1\\cdot 1 + i\\,(-i) = 1 - i^2 = 2', note: 'the wrong answer', at: 2 }
          ]
        },
        say: ['Two complex vectors are orthogonal when their inner product is zero. We can no longer picture a right angle, but the algebra carries over.', 'Take u equals one, i, and w equals one, minus i. Conjugate u to get one and minus i. Then one times one, plus minus i times minus i, is one plus i squared, which is zero.', 'So u and w are orthogonal. Without the conjugate we would get one plus one, which is two, and we would wrongly conclude that they are not.']
      },
      {
        show: {
          type: 'eq', title: 'Normalizing a complex vector', size: 'sm',
          lines: [
            { tex: '|\\mathbf v| = \\sqrt{\\braket{v}{v}} = \\sqrt 7, \\qquad \\hat{\\mathbf v} = \\tfrac{1}{\\sqrt 7}\\,(1 + i,\\ 2 - i)', box: true, note: 'divide every component by the length', at: 1 },
            { tex: '\\braket{\\hat v}{\\hat v} = \\tfrac{2}{7} + \\tfrac{5}{7} = 1', at: 2 },
            { tex: '\\braket{cv}{cv} = \\sum_i (c\\,v_i)^*(c\\,v_i) = c^*c\\,\\braket{v}{v} = |c|^2\\,\\braket{v}{v}', at: 3 },
            { tex: '|i|^2 = 1: \\quad i\\,\\hat{\\mathbf v} \\text{ is normalized too}', note: 'any number of size one keeps the length', at: 4 }
          ]
        },
        say: ['A vector of length one is called normalized. In quantum mechanics, every state vector is normalized.', 'To normalize v, divide every component by its length, the square root of seven.', 'Check: the squared sizes are now two sevenths and five sevenths, which add to one.', 'One more fact. Scaling a vector by a complex number c multiplies its squared length by the squared size of c: c star comes out of the first slot, and c out of the second.', 'So multiplying by i, or by any number of size one, keeps a normalized vector normalized.'],
        hold: 1,
        ask: { q: 'Which number $N$ makes $N\\,(3,\\ 4i)$ a normalized vector?', choices: ['$\\tfrac15$', '$\\tfrac17$', '$\\tfrac{1}{\\sqrt 7}$', '$\\tfrac{1}{25}$'], answer: 0, explain: 'The squared length of $(3, 4i)$ is $|3|^2 + |4i|^2 = 9 + 16 = 25$, so the length is $5$ and $N = \\tfrac15$. The choice $\\tfrac{1}{\\sqrt 7}$ comes from the naive recipe, $3^2 + (4i)^2 = 9 - 16 = -7$, with the sign ignored, and $\\tfrac{1}{25}$ forgets the square root.' }
      },
      {
        section: 'Components as inner products',
        show: {
          type: 'eq', title: 'Components are inner products', size: 'sm',
          lines: [
            { tex: '\\mathbf v = c_1\\mathbf e_1 + c_2\\mathbf e_2, \\qquad \\braket{e_m}{e_n} = \\delta_{mn}', note: 'an orthonormal basis of complex vectors', at: 1 },
            { tex: '\\braket{e_1}{v} = c_1\\braket{e_1}{e_1} + c_2\\braket{e_1}{e_2} = c_1', note: 'numbers in the second slot come out unchanged', at: 2 },
            { tex: 'c_n = \\braket{e_n}{v}', box: true, note: 'the basis vector goes on the left', at: 3 },
            { tex: '\\braket{v}{v} = c_1^*c_1\\cdot 1 + c_1^*c_2\\cdot 0 + c_2^*c_1\\cdot 0 + c_2^*c_2\\cdot 1 = |c_1|^2 + |c_2|^2', note: 'first-slot numbers get conjugated', at: 4 }
          ]
        },
        say: ['Everything from Lesson M3.2 carries over, with brackets in place of dots.', 'An orthonormal basis of complex vectors obeys the same conditions: inner product one with itself, and zero with the others.', 'Take the inner product of e sub one with both sides of the expansion. Numbers in the second slot come out unchanged, and orthonormality leaves only c sub one.', 'So each component is an inner product, with the basis vector on the left, where its components get conjugated.', 'Finally, expand the bracket of v with itself into four terms, as in Lesson M3.2, conjugating the numbers that come out of the first slot. Orthonormality leaves the sum of the squared sizes of the components.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Components with numbers', size: 'sm',
          lines: [
            { tex: '\\mathbf e_1 = \\tfrac{1}{\\sqrt 2}(1,\\ i), \\quad \\mathbf e_2 = \\tfrac{1}{\\sqrt 2}(1,\\ -i), \\quad \\mathbf v = \\tfrac{1}{\\sqrt 5}(2,\\ i)', note: 'the orthogonal pair from before, scaled to length one', at: 0 },
            { tex: 'c_1 = \\braket{e_1}{v} = \\tfrac{1}{\\sqrt{10}}\\big(1\\cdot 2 + (-i)(i)\\big) = \\tfrac{3}{\\sqrt{10}}', note: '$\\tfrac{1}{\\sqrt 2}\\cdot\\tfrac{1}{\\sqrt 5} = \\tfrac{1}{\\sqrt{10}}$ comes out in front', at: 1 },
            { tex: 'c_2 = \\braket{e_2}{v} = \\tfrac{1}{\\sqrt{10}}\\big(1\\cdot 2 + (i)(i)\\big) = \\tfrac{1}{\\sqrt{10}}', at: 2 },
            { tex: '|c_1|^2 + |c_2|^2 = \\tfrac{9}{10} + \\tfrac{1}{10} = 1', box: true, at: 3 }
          ]
        },
        say: ['Here is an example. The basis is the orthogonal pair from before, each divided by root two, and the vector v is one over root five times two, i.', 'For c sub one, conjugate the components of e sub one, to one and minus i. The two scale factors make one over root ten, times two plus minus i times i: three over root ten.', 'For c sub two the conjugated components are one and i, which gives one over root ten, times two plus i times i: one over root ten.', 'The squared sizes are nine tenths and one tenth. They add to one, as they must for a normalized vector.']
      },
      {
        show: {
          type: 'cards', title: 'The shape of a quantum state', cols: 3,
          cards: [
            { k: 'STATE', head: 'A normalized complex vector', body: 'Usually called $\\psi$. Its inner product with itself is one.', at: 1 },
            { k: 'COMPONENTS', head: 'Inner products with a basis', body: '$c_n = \\braket{e_n}{\\psi}$ for each basis vector $\\mathbf e_n$.', at: 2 },
            { k: 'PROBABILITIES', head: 'Squared sizes that add to one', body: 'Like the nine tenths and one tenth you just found.', at: 3, accent: true }
          ]
        },
        say: ['This is the mathematical form of a quantum state.', 'A state is a normalized complex vector, usually named with the Greek letter psi.', 'Its components in an orthonormal basis are inner products with the basis vectors.', 'And the squared sizes of those components, which always add to one, will turn out to be the probabilities of measurement results, like the nine tenths and one tenth you just computed.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A complex vector is a list of complex numbers, added and scaled one component at a time.',
            'Inner product: $\\braket{u}{v} = \\sum_i u_i^*v_i$, so that $\\braket{v}{v} = \\sum_i |v_i|^2 \\ge 0$.',
            'Swapping conjugates: $\\braket{v}{u} = \\braket{u}{v}^*$. Orthogonal means $\\braket{u}{v} = 0$.',
            'Normalize by dividing by $\\sqrt{\\braket{v}{v}}$. In an orthonormal basis, $c_n = \\braket{e_n}{v}$.'
          ]
        },
        say: ['To recap.', 'A complex vector is a list of complex numbers, added and scaled one component at a time.', 'The inner product conjugates the components of the first vector, so that a vector with itself gives a real squared length that is never negative.', 'Swapping the two vectors conjugates the inner product, and orthogonal means an inner product of zero.', 'We normalize by dividing by the length, and components in an orthonormal basis are inner products. In Lesson M3.4, matrices start turning vectors into other vectors.']
      }
    ],
    explore: [
      {
        sim: 'm3Inner', title: 'The inner product, arrow by arrow',
        config: { u: [[1, 0], [0, 1]], v: [[2, 0], [1, 1]] },
        intro: 'Each small plane holds one component of $\\mathbf u$ (purple) or $\\mathbf v$ (teal), a complex number drawn as an arrow. Drag the tips to change them; they snap to half steps. The large plane builds the inner product: the sky arrow is the first product of matching components, the coral arrow is the second, placed tip to tail, and the gold arrow is their sum.',
        tasks: [
          'Start from $\\mathbf u = (1, i)$ and $\\mathbf v = (2, 1 + i)$. Predict $\\braket{u}{v}$ before you look, then check. Now switch **Order** to $\\braket{v}{u}$: predict where the gold arrow will move.',
          'Press **Set v = u**. With the conjugate on, both product arrows lie along the positive real axis. Drag a component of $\\mathbf u$ somewhere new and press **Set v = u** again: the arrows still lie along the real axis. Then turn **Conjugate the first vector** off and watch them swing away.',
          'With the conjugate off, look for a nonzero $\\mathbf u$ that makes the gold arrow vanish when $\\mathbf v = \\mathbf u$. Press **Set v = u** after each change, and try the vector $\\mathbf w$ from the lecture if you get stuck. Then turn the conjugate back on. What is $\\braket{u}{u}$ now?',
          'Turn the conjugate on and set $\\mathbf u = (1, i)$. Find a $\\mathbf v$ with $v_1 = 1$ that is orthogonal to $\\mathbf u$, so the gold arrow vanishes. Is there more than one such $\\mathbf v$?',
          'Set $\\mathbf u = (2, 1)$ and read $\\braket{u}{u}$. Drag $u_2$ a quarter turn around its small circle, from $1$ to $i$. Does $\\braket{u}{u}$ change? Explain with the size of a complex number. Then predict the components of $\\mathbf u$ after **Normalize u**, and press it to check.'
        ]
      }
    ],
    examples: [
      {
        title: 'Two complex vectors, start to finish',
        prompt: 'For $\\mathbf u = (2i,\\ 1 - i)$ and $\\mathbf v = (1 + i,\\ 3)$, find $\\braket{u}{v}$ and $\\braket{v}{u}$, then normalize both vectors.',
        steps: [
          '**Conjugate the first vector.** The components of $\\mathbf u$ have conjugates $(2i)^* = -2i$ and $(1 - i)^* = 1 + i$.',
          '**Multiply matching components and add.** $\\braket{u}{v} = (-2i)(1 + i) + (1 + i)(3) = (-2i - 2i^2) + (3 + 3i)$.',
          '**Simplify with $i^2 = -1$.** $-2i^2 = 2$, so $\\braket{u}{v} = -2i + 2 + 3 + 3i = 5 + i$.',
          '**Swap the order.** $\\braket{v}{u} = \\braket{u}{v}^* = 5 - i$. Directly: $(1 - i)(2i) + (3)(1 - i) = 2i - 2i^2 + 3 - 3i = 5 - i$.',
          '**Squared lengths.** $\\braket{u}{u} = |2i|^2 + |1 - i|^2 = 4 + 2 = 6$, and $\\braket{v}{v} = |1 + i|^2 + |3|^2 = 2 + 9 = 11$.',
          '**Normalize.** Divide each vector by its length: $\\hat{\\mathbf u} = \\tfrac{1}{\\sqrt 6}(2i,\\ 1 - i)$ and $\\hat{\\mathbf v} = \\tfrac{1}{\\sqrt{11}}(1 + i,\\ 3)$.',
          '**Check.** $\\braket{\\hat u}{\\hat u} = \\tfrac16(4 + 2) = 1$ and $\\braket{\\hat v}{\\hat v} = \\tfrac{1}{11}(2 + 9) = 1$.'
        ],
        takeaway: 'Conjugate the first vector, multiply matching components, add, and simplify with $i^2 = -1$. The reversed order is just the conjugate, and every squared length is a sum of squared sizes.'
      },
      {
        title: 'Removing a shadow',
        prompt: 'Let $\\mathbf u = \\tfrac{1}{\\sqrt 2}(1,\\ i)$ and $\\mathbf w = (2,\\ 0)$. Find the part of $\\mathbf w$ that is orthogonal to $\\mathbf u$, and normalize it.',
        steps: [
          '**The component along u.** With $\\mathbf u$ on the left: $\\braket{u}{w} = \\tfrac{1}{\\sqrt 2}\\big(1\\cdot 2 + (-i)\\cdot 0\\big) = \\tfrac{2}{\\sqrt 2} = \\sqrt 2$.',
          '**The shadow of w on u.** Multiply the component by the unit vector: $\\braket{u}{w}\\,\\mathbf u = \\sqrt 2\\cdot\\tfrac{1}{\\sqrt 2}(1,\\ i) = (1,\\ i)$.',
          '**Subtract the shadow.** $\\mathbf w_\\perp = \\mathbf w - \\braket{u}{w}\\,\\mathbf u = (2, 0) - (1, i) = (1,\\ -i)$.',
          '**Check orthogonality.** $\\braket{u}{w_\\perp} = \\tfrac{1}{\\sqrt 2}\\big(1\\cdot 1 + (-i)(-i)\\big) = \\tfrac{1}{\\sqrt 2}(1 + i^2) = 0$.',
          '**Normalize.** $\\braket{w_\\perp}{w_\\perp} = |1|^2 + |-i|^2 = 2$, so the unit vector is $\\tfrac{1}{\\sqrt 2}(1,\\ -i)$.',
          '**Interpret.** Together with $\\mathbf u$, this is the orthonormal basis used in the lecture. Subtracting the shadow on a unit vector leaves a vector orthogonal to it, with complex components just as with arrows.'
        ],
        takeaway: 'To make a vector orthogonal to a unit vector $\\mathbf u$, subtract $\\braket{u}{w}\\,\\mathbf u$, keeping $\\mathbf u$ on the left of the bracket. Repeating the step builds an orthonormal basis of any size.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Squared length', prompt: 'Find $\\braket{v}{v}$ for $\\mathbf v = (2 - i,\\ 3i)$.', answer: 14, tolAbs: 1e-6, hints: ['$\\braket{v}{v} = |v_1|^2 + |v_2|^2$, and $|a + bi|^2 = a^2 + b^2$.'], solution: '$|2 - i|^2 = 4 + 1 = 5$ and $|3i|^2 = 9$, so $\\braket{v}{v} = 14$. The naive recipe would give $(2 - i)^2 + (3i)^2 = (3 - 4i) - 9 = -6 - 4i$, which is not a length at all.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'An inner product', prompt: 'For $\\mathbf u = (i,\\ 1)$ and $\\mathbf v = (2,\\ 1 + i)$, compute $\\braket{u}{v}$. Write it as $a + bi$.', answer: '1-i', hints: ['Conjugate the components of $\\mathbf u$ first: $i^* = -i$, and $1^* = 1$.'], solution: '$\\braket{u}{v} = (-i)(2) + (1)(1 + i) = -2i + 1 + i = 1 - i$.' },
      { id: 'p3', level: 1, type: 'complex', tag: 'Swapping the order', prompt: 'Two vectors have $\\braket{u}{v} = 4 + 3i$. What is $\\braket{v}{u}$?', answer: '4-3i', hints: ['Swapping the vectors conjugates the inner product.'], solution: '$\\braket{v}{u} = \\braket{u}{v}^* = 4 - 3i$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Normalized or not', prompt: 'Which of these vectors are normalized? Select all that apply.', choices: ['$\\tfrac12\\,(1,\\ i)$', '$\\tfrac{1}{\\sqrt 2}\\,(1,\\ i)$', '$(0.6,\\ 0.8i)$', '$\\tfrac{1}{\\sqrt 2}\\,(1 + i,\\ 1)$', '$\\tfrac{1}{\\sqrt 3}\\,(1 + i,\\ i)$'], answer: [1, 2, 4], hints: ['Add the squared sizes of the components. Normalized means the total is exactly 1.'], solution: 'Squared lengths: $\\tfrac14(1 + 1) = \\tfrac12$; $\\tfrac12(1 + 1) = 1$; $0.36 + 0.64 = 1$; $\\tfrac12(2 + 1) = \\tfrac32$; $\\tfrac13(2 + 1) = 1$. So the second, third, and fifth are normalized.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A normalization constant', prompt: 'Find the positive number $N$ that normalizes $\\mathbf v = N\\,(1 + i,\\ 1 - 2i,\\ 2)$.', answer: 0.301511, tol: 0.006, hints: ['First find the squared length of $(1 + i,\\ 1 - 2i,\\ 2)$.', 'Then $N^2$ times that squared length must be 1.'], solution: 'The squared sizes are $|1 + i|^2 = 2$, $|1 - 2i|^2 = 5$, and $|2|^2 = 4$, so the squared length is $11$. Normalizing needs $N^2\\cdot 11 = 1$, so $N = 1/\\sqrt{11} \\approx 0.3015$.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'Making a vector orthogonal', prompt: 'Find the number $z$ for which $(1,\\ z)$ is orthogonal to $(2,\\ 1 + i)$. Write it as $a + bi$.', answer: '-1-i', hints: ['Set $\\braket{(2,\\ 1 + i)}{(1,\\ z)} = 2 + (1 - i)\\,z = 0$.', 'Divide by $1 - i$: multiply top and bottom by the conjugate $1 + i$.'], solution: 'With $(2,\\ 1 + i)$ first, the inner product is $2\\cdot 1 + (1 - i)z$. Setting it to zero gives $z = \\dfrac{-2}{1 - i} = \\dfrac{-2(1 + i)}{(1 - i)(1 + i)} = \\dfrac{-2 - 2i}{2} = -1 - i$. Check: $2 + (1 - i)(-1 - i) = 2 + (-1 - i + i + i^2) = 2 - 2 = 0$. The other order gives the conjugate of zero, which is also zero, so orthogonality does not depend on the order.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A squared component', prompt: 'In the orthonormal basis $\\mathbf e_1 = \\tfrac{1}{\\sqrt 2}(1,\\ i)$, $\\mathbf e_2 = \\tfrac{1}{\\sqrt 2}(1,\\ -i)$, find $|c_1|^2$ for the normalized vector $\\mathbf v = (0.8,\\ 0.6i)$.', answer: 0.98, tol: 0.001, hints: ['$c_1 = \\braket{e_1}{v}$, so conjugate the components of $\\mathbf e_1$.', '$(-i)(0.6i) = -0.6i^2 = 0.6$.'], solution: '$c_1 = \\tfrac{1}{\\sqrt 2}\\big(1\\cdot 0.8 + (-i)(0.6i)\\big) = \\tfrac{1}{\\sqrt 2}(0.8 + 0.6) = \\tfrac{1.4}{\\sqrt 2}$, so $|c_1|^2 = \\tfrac{1.96}{2} = 0.98$. Then $|c_2|^2$ must be $0.02$: indeed $c_2 = \\tfrac{1}{\\sqrt 2}(0.8 - 0.6)$ and $|c_2|^2 = \\tfrac{0.04}{2} = 0.02$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Pythagoras without orthogonality', prompt: 'For complex vectors, show that $\\braket{u + v}{u + v} = \\braket{u}{u} + \\braket{v}{v} + 2\\operatorname{Re}\\braket{u}{v}$. Then find two vectors that are not orthogonal but still satisfy $|\\mathbf u + \\mathbf v|^2 = |\\mathbf u|^2 + |\\mathbf v|^2$.', hints: ['Expand the bracket into four terms, as in Lesson M3.2. The two cross terms are $\\braket{u}{v}$ and $\\braket{v}{u}$.', 'A complex number plus its conjugate is twice its real part. Then look for $\\braket{u}{v}$ that is purely imaginary.'], solution: 'Expanding, $\\braket{u + v}{u + v} = \\braket{u}{u} + \\braket{u}{v} + \\braket{v}{u} + \\braket{v}{v}$. Since $\\braket{v}{u} = \\braket{u}{v}^*$, the two cross terms add to $z + z^* = 2\\operatorname{Re} z$ with $z = \\braket{u}{v}$. So Pythagoras holds exactly when $\\operatorname{Re}\\braket{u}{v} = 0$, which is weaker than orthogonality. Example: $\\mathbf u = (1, 0)$ and $\\mathbf v = (i, 0)$ have $\\braket{u}{v} = i \\ne 0$, yet $|\\mathbf u + \\mathbf v|^2 = |1 + i|^2 = 2 = 1 + 1$. With complex vectors, the right test for orthogonality is the inner product itself, not Pythagoras.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'An orthogonal phase', prompt: 'For which $t$ in $[0, 2\\pi)$ is $(1,\\ e^{it})$ orthogonal to $(1,\\ i)$? Recall Euler’s formula from Lesson M1.3: $e^{it} = \\cos t + i\\sin t$.', answer: 4.712389, tol: 0.001, hints: ['$\\braket{(1,\\ i)}{(1,\\ e^{it})} = 1 + (-i)\\,e^{it}$.', 'Setting this to zero gives $e^{it} = 1/i$. What is $1/i$, and where is it on the unit circle?'], solution: 'The inner product is $1 - i\\,e^{it}$, which vanishes when $e^{it} = \\dfrac{1}{i} = \\dfrac{i}{i^2} = -i$. On the unit circle $-i$ sits at angle $\\tfrac{3\\pi}{2}$: $\\cos\\tfrac{3\\pi}{2} = 0$ and $\\sin\\tfrac{3\\pi}{2} = -1$. So $t = \\tfrac{3\\pi}{2} \\approx 4.712$, and the vector is $(1,\\ -i)$, the partner of $(1,\\ i)$ from the lecture.' }
    ],
    keyIdeas: [
      'A complex vector is a list of complex numbers. It adds and scales one component at a time, now with complex scalars.',
      'The inner product conjugates the first vector: $\\braket{u}{v} = \\sum_i u_i^*v_i$. Then $\\braket{v}{v} = \\sum_i |v_i|^2$ is real and positive for every nonzero vector.',
      'Swapping the order conjugates the result, $\\braket{v}{u} = \\braket{u}{v}^*$. Orthogonal means $\\braket{u}{v} = 0$.',
      'A normalized vector has $\\braket{v}{v} = 1$. In an orthonormal basis, $c_n = \\braket{e_n}{v}$ and $\\sum_n |c_n|^2 = \\braket{v}{v}$.'
    ],
    equations: [
      { label: 'Inner product', tex: '\\braket{u}{v} = \\sum_i u_i^*\\,v_i' },
      { label: 'Squared length', tex: '\\braket{v}{v} = \\sum_i |v_i|^2' },
      { label: 'Swapping the order', tex: '\\braket{v}{u} = \\braket{u}{v}^*' },
      { label: 'Components in an orthonormal basis', tex: 'c_n = \\braket{e_n}{v}, \\qquad \\braket{v}{v} = \\sum_n |c_n|^2' }
    ],
    terms: [
      { term: 'Complex vector', def: 'A list of complex numbers, such as $(1 + i,\\ 2 - i)$.' },
      { term: 'Inner product', def: 'The complex number $\\braket{u}{v} = \\sum_i u_i^*v_i$. For real vectors it is the dot product.' },
      { term: 'Bracket notation', def: 'Writing the inner product as $\\braket{u}{v}$, due to Paul Dirac. The vector on the left is the one whose components are conjugated.' },
      { term: 'Normalized vector', def: 'A vector with $\\braket{v}{v} = 1$.' },
      { term: 'Orthogonal complex vectors', def: 'Vectors with inner product zero, $\\braket{u}{v} = 0$.' }
    ],
    further: ['Lesson M3.4 introduces matrices, which turn vectors into other vectors. Lesson M5.1 extends the inner product from lists of numbers to functions.']
  });

  // =====================================================================================
  // M3.4  Matrices as machines
  // =====================================================================================
  // A matrix drawn entry by entry (TeX strings), so that a row or a column can be highlighted.
  function matDraw(g, key, M, x, y, o) {
    o = o || {};
    const cw = o.cw || 68, rh = o.rh || 58, n = M.length, m = M[0].length, al = o.alpha === undefined ? 1 : o.alpha;
    const w = m * cw, h = n * rh, top = y - h / 2;
    const cell = (i, j) => [x + (j + 0.5) * cw, top + (i + 0.5) * rh];
    if (al <= 0) return { cell: cell, w: w, h: h };
    if (o.row !== undefined && o.row !== null) g.rect(x - 2, top + o.row * rh + 5, w + 4, rh - 10, { fill: o.hl || g.c.purple, alpha: 0.24 * al });
    if (o.col !== undefined && o.col !== null) g.rect(x + o.col * cw + 8, top, cw - 16, h, { fill: o.hl || g.c.purple, alpha: 0.24 * al });
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = o.color || g.c.fg; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x + 6, top); ctx.quadraticCurveTo(x - 12, y, x + 6, top + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 6, top); ctx.quadraticCurveTo(x + w + 12, y, x + w - 6, top + h); ctx.stroke();
    ctx.restore();
    M.forEach((row, i) => row.forEach((t, j) => {
      if (t === null || t === '') return;
      const p = cell(i, j), ea = o.show ? o.show(i, j) : 1;
      if (ea > 0) g.tex(key + i + j, t, p[0], p[1], { size: o.size || 34, color: (o.colors && o.colors(i, j)) || o.color || g.c.fg, alpha: al * ea });
    }));
    return { cell: cell, w: w, h: h };
  }
  const LETTER_F = [[[0.18, 0.18], [0.18, 1.1]], [[0.18, 1.1], [0.75, 1.1]], [[0.18, 0.66], [0.56, 0.66]]];
  const ap = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
  const mm = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  const I2 = [[1, 0], [0, 1]];
  // from the identity (t = 0) to M (t = 1): rotations turn through their angle, other maps slide entry by entry
  function morph(M, t) {
    const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    const rot = Math.abs(a * a + c * c - 1) < 1e-9 && Math.abs(b * b + d * d - 1) < 1e-9 && Math.abs(a * b + c * d) < 1e-9 && a * d - b * c > 0;
    if (rot) { const th = Math.atan2(c, a) * t; return [[Math.cos(th), -Math.sin(th)], [Math.sin(th), Math.cos(th)]]; }
    return [[1 + (a - 1) * t, b * t], [c * t, 1 + (d - 1) * t]];
  }
  // a square panel showing where M sends the grid, the unit square, the letter F, and the two basis vectors
  function mapPanel(g, F, M, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, R = F.xr[1], X = p => F.X(p[0]), Y = p => F.Y(p[1]);
    ctx.save(); F.clip(ctx);
    for (let k = Math.ceil(-R); k <= Math.floor(R); k++) {
      g.line(F.X(k), F.Y(-R), F.X(k), F.Y(R), { color: k ? c.grid : c.axis, width: k ? 1 : 1.5 });
      g.line(F.X(-R), F.Y(k), F.X(R), F.Y(k), { color: k ? c.grid : c.axis, width: k ? 1 : 1.5 });
    }
    const E = 3 * R;
    for (let k = Math.ceil(-R); k <= Math.floor(R); k++) {
      let p = ap(M, [-E, k]), q = ap(M, [E, k]); g.line(X(p), Y(p), X(q), Y(q), { color: c.purple, width: 1.2, alpha: 0.3 });
      p = ap(M, [k, -E]); q = ap(M, [k, E]); g.line(X(p), Y(p), X(q), Y(q), { color: c.purple, width: 1.2, alpha: 0.3 });
    }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => { const q = ap(M, p); return [X(q), Y(q)]; });
    g.poly(sq, { fill: c.purple, close: true, alpha: 0.16 });
    g.poly(sq, { color: c.purple, close: true, width: 1.8, alpha: 0.9 });
    const letter = (N, w, alpha) => LETTER_F.forEach(([p, q]) => { const a = ap(N, p), b = ap(N, q); g.line(X(a), Y(a), X(b), Y(b), { color: c.gold, width: w, alpha: alpha }); });
    letter(I2, 3.5, 0.22);
    (o.middle || []).forEach(N => letter(N, 3.5, 0.45));
    letter(M, 5, 1);
    ctx.restore();
    const e1 = ap(M, [1, 0]), e2 = ap(M, [0, 1]);
    if (Math.hypot(e1[0], e1[1]) > 0.03) g.arrow(F.X(0), F.Y(0), X(e1), Y(e1), { color: c.sky, width: 3.5, head: 14 });
    if (Math.hypot(e2[0], e2[1]) > 0.03) g.arrow(F.X(0), F.Y(0), X(e2), Y(e2), { color: c.teal, width: 3.5, head: 14 });
  }
  const RQ = [[0, -1], [1, 0]], SH = [[1, 1], [0, 1]];

  QM.lesson({
    id: 'm3l4',
    title: 'Matrices as machines',
    hook: 'A matrix turns vectors into vectors. Its columns say where the basis vectors go, and multiplying two matrices means doing one map after another, in an order that matters.',
    objectives: [
      'Multiply a matrix by a vector, and read the columns of a matrix as the images of the basis vectors.',
      'Recognize stretches, rotations, reflections, and shears, and multiply two matrices as one map after another.',
      'Show that matrix multiplication depends on order, find the inverse of a 2 × 2 matrix, and take a transpose.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.4', title: 'Matrices as machines', sub: 'Maps that turn vectors into vectors' },
        say: ['So far we have combined vectors with each other.', 'Now we transform them. A matrix is a machine: a vector goes in, and a new vector comes out.', 'In quantum mechanics, every measurable quantity, and every change over time, is described by a machine like this.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A matrix times a vector, step by step', 'The columns tell you everything', 'Stretch, rotate, reflect, shear', 'One map after another: multiplying matrices', 'Order matters; undoing a map; the transpose'] },
        say: ['Here is the plan.', 'First, how to multiply a matrix by a vector, one step at a time.', 'Then a second way to read the same product, through the columns of the matrix.', 'Then the four basic moves a matrix can make: stretch, rotate, reflect, and shear.', 'Then we chain two matrices together, which is what multiplying matrices means.', 'Finally, we see that order matters, learn to undo a map, and meet the transpose.'],
        hold: 1
      },
      {
        section: 'Matrix times vector',
        show: {
          type: 'eq', title: 'A matrix times a vector',
          lines: [
            { tex: 'A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = \\begin{pmatrix} A_{11} & A_{12} \\\\ A_{21} & A_{22} \\end{pmatrix}', note: '$A_{ij}$: row $i$, column $j$', at: 0 },
            { tex: 'A\\mathbf v = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\\begin{pmatrix} v_1 \\\\ v_2 \\end{pmatrix} = \\begin{pmatrix} a\\,v_1 + b\\,v_2 \\\\ c\\,v_1 + d\\,v_2 \\end{pmatrix}', box: true, note: 'each row dotted with $\\mathbf v$', at: 1 }
          ]
        },
        say: ['A two by two matrix is a square array of four numbers, in two rows and two columns. Call the entries a, b, c, and d, or A sub i j for the entry in row i and column j.', 'To multiply a matrix by a vector, take each row of the matrix and form its dot product with the vector. The first row gives the first component of the result, and the second row gives the second.', 'So the machine takes in a vector with two components and returns another vector with two components.']
      },
      {
        show: {
          type: 'canvas', title: 'Row times column, with numbers',
          draw(g, s) {
            const c = g.c, y = 330;
            const r1 = s.cue === 1 ? 0 : (s.cue === 2 ? 1 : null);
            const a0 = g.alpha(s, 0);
            matDraw(g, 'A', [['2', '1'], ['-1', '3']], 120, y, { alpha: a0, row: r1, hl: c.purple });
            matDraw(g, 'v', [['1'], ['2']], 310, y, { alpha: a0, col: r1 !== null ? 0 : null, hl: c.teal });
            g.tex('eqs', '=', 430, y, { size: 38, alpha: a0 });
            matDraw(g, 'r', [['4'], ['5']], 470, y, { alpha: a0, color: c.gold, show: (i) => g.alpha(s, i + 1) });
            g.tex('lA', 'A', 188, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            g.tex('lv', '\\mathbf v', 344, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            g.tex('lr', 'A\\mathbf v', 504, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            g.tex('c1', '\\text{row 1: } \\; 2\\cdot 1 + 1\\cdot 2 = 4', 900, 270, { size: 32, alpha: lineA(g, s, [1, 2, 3], 0) });
            g.tex('c2', '\\text{row 2: } \\; (-1)\\cdot 1 + 3\\cdot 2 = 5', 900, 370, { size: 32, alpha: lineA(g, s, [1, 2, 3], 1) });
            g.tex('c3', '\\boxed{\\;A\\mathbf v = (4,\\ 5)\\;}', 900, 480, { size: 36, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Let us do one with numbers: this matrix times the vector one, two.', 'The first row is two, one. Its dot product with one, two is two times one plus one times two, which is four. That is the first component of the answer.', 'The second row is minus one, three. Its dot product with one, two is minus one times one plus three times two, which is five.', 'So A times one, two is the vector four, five.']
      },
      {
        section: 'The columns tell you everything',
        show: {
          type: 'canvas', title: 'The columns are where the basis vectors land',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(90, 150, 455, 490, [-1.5, 5], [-1.5, 5.5]);
            vgrid(g, F, { labels: false, alpha: 0.6 });
            const col1 = [2, -1], col2 = [1, 3];
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            arw(g, F, [0, 0], [1, 0], c.sky, { width: 3, alpha: 0.45 * a0 });
            arw(g, F, [0, 0], col1, c.sky, { width: 5, alpha: a0 });
            g.tex('l1', 'A\\mathbf e_1', F.X(2) + 30, F.Y(-1) + 8, { size: 26, color: c.sky, alpha: a0 });
            g.tex('le1', '\\mathbf e_1', F.X(0.5), F.Y(0) - 22, { size: 22, color: c.sky, alpha: 0.7 * a0 });
            arw(g, F, [0, 0], [0, 1], c.teal, { width: 3, alpha: 0.45 * a1 });
            arw(g, F, [0, 0], col2, c.teal, { width: 5, alpha: a1 });
            g.tex('l2', 'A\\mathbf e_2', F.X(1) - 40, F.Y(3) - 8, { size: 26, color: c.teal, alpha: a1 });
            g.tex('le2', '\\mathbf e_2', F.X(0) - 24, F.Y(0.5), { size: 22, color: c.teal, alpha: 0.7 * a1 });
            const t2 = since(s, 2);
            if (t2 >= 0) {
              const k1 = g.ease((t2 - 0.6) / 0.5), k2 = g.ease((t2 - 1.3) / 0.5), k3 = g.ease((t2 - 2.2) / 0.6);
              if (k1 > 0) arw(g, F, col1, [2 + k1, -1 + 3 * k1], c.teal, { width: 4, alpha: 0.8 });
              if (k2 > 0) arw(g, F, [3, 2], [3 + k2, 2 + 3 * k2], c.teal, { width: 4, alpha: 0.8 });
              if (k3 > 0) { arw(g, F, [0, 0], [4 * k3, 5 * k3], c.gold, { width: 5 }); g.tex('lav', 'A\\mathbf v', F.X(4) + 34, F.Y(5) + 8, { size: 28, color: c.gold, alpha: k3 }); }
            }
            g.tex('r1', 'A\\mathbf e_1 = A\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix} = \\begin{pmatrix} 2 \\\\ -1 \\end{pmatrix}', 900, 230, { size: 30, color: c.sky, alpha: lineA(g, s, [0, 1, 2], 0) });
            g.tex('r2', 'A\\mathbf e_2 = A\\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix} = \\begin{pmatrix} 1 \\\\ 3 \\end{pmatrix}', 900, 345, { size: 30, color: c.teal, alpha: lineA(g, s, [0, 1, 2], 1) });
            g.tex('r3', 'A\\mathbf v = 1\\begin{pmatrix} 2 \\\\ -1 \\end{pmatrix} + 2\\begin{pmatrix} 1 \\\\ 3 \\end{pmatrix} = \\begin{pmatrix} 4 \\\\ 5 \\end{pmatrix}', 900, 460, { size: 30, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('r4', 'linear: $A(c\\,\\mathbf u + d\\,\\mathbf w) = c\\,A\\mathbf u + d\\,A\\mathbf w$', 900, 575, { size: 23, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['There is a second way to read the same product. Feed in e sub one, the vector one, zero. Out comes two, minus one: the first column of the matrix.', 'Feed in e sub two, the vector zero, one, and out comes one, three: the second column.', 'Now v is one e sub one plus two e sub two. So A v is the first column plus twice the second: two, minus one plus two, six, which is four, five again.', 'In words: the columns of a matrix are where the basis vectors land, and they decide where every other vector lands.', 'This works because a matrix is linear. Each component of A v is a plain sum of products, so it splits over sums of vectors and lets numbers out in front.'],
        hold: 1
      },
      {
        section: 'Four kinds of map',
        show: {
          type: 'canvas', title: 'Four basic moves',
          draw(g, s) {
            const c = g.c;
            const maps = [
              { M: [[2, 0], [0, 0.5]], tex: '\\begin{pmatrix} 2 & 0 \\\\ 0 & \\tfrac12 \\end{pmatrix}', name: 'stretch' },
              { M: RQ, tex: '\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}', name: 'rotation' },
              { M: [[1, 0], [0, -1]], tex: '\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}', name: 'reflection' },
              { M: SH, tex: '\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}', name: 'shear' }
            ];
            maps.forEach((m, k) => {
              const x0 = 72 + k * 290, F = g.frame(x0, 170, 266, 266, [-2.2, 2.2], [-2.2, 2.2]);
              const t = ramp(s, k + 1, 1.7, 0.4);
              mapPanel(g, F, morph(m.M, t));
              const a = g.alpha(s, k + 1);
              g.tex('m' + k, m.tex, x0 + 133, 500, { size: 28, alpha: a });
              g.md('n' + k, '**' + m.name + '**', x0 + 133, 572, { size: 24, color: c.fg2, alpha: a });
            });
          }
        },
        say: ['Every two by two matrix moves the whole plane at once. In each panel, the grid, the purple square, and the gold letter show where every point goes.', 'This diagonal matrix, with two and one half on the diagonal, stretches across by two and squeezes up and down by half. A stretch.', 'This one turns every vector a quarter turn counterclockwise: a rotation, the same quarter turn as multiplying by i.', 'This one flips the sign of the second component. It reflects the plane in the horizontal axis, and the letter comes out mirrored.', 'And this one adds the second component to the first. Horizontal lines slide sideways by amounts that grow with height, like a deck of cards pushed over. A shear.', 'In each case, the sky and teal arrows are the images of e sub one and e sub two: the columns of the matrix.'],
        ask: { q: 'Which matrix turns every vector half a turn, through $180^\\circ$?', choices: ['$\\begin{pmatrix} -1 & 0 \\\\ 0 & -1 \\end{pmatrix}$', '$\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$', '$\\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix}$'], answer: 0, explain: 'A half turn sends $\\mathbf e_1$ to $(-1, 0)$ and $\\mathbf e_2$ to $(0, -1)$, so those are the columns. The second matrix is a quarter turn, and the last two are reflections: each flips only one component.' }
      },
      {
        section: 'One map after another',
        show: {
          type: 'eq', title: 'Multiplying matrices: one map after another', size: 'sm',
          lines: [
            { tex: '\\mathbf v \\;\\xrightarrow{\\;\\;B\\;\\;}\\; B\\mathbf v \\;\\xrightarrow{\\;\\;A\\;\\;}\\; A(B\\mathbf v)', note: 'first $B$, then $A$', at: 1 },
            { tex: 'A(B\\mathbf v) = (AB)\\,\\mathbf v', note: 'one matrix that does both', at: 2 },
            { tex: '(AB)\\,\\mathbf e_j = A\\,(B\\,\\mathbf e_j) = A\\,(\\text{column } j \\text{ of } B)', note: 'the column rule', at: 3 },
            { tex: '(AB)_{ij} = (\\text{row } i \\text{ of } A)\\cdot(\\text{column } j \\text{ of } B)', box: true, note: 'the row rule', at: 4 }
          ]
        },
        say: ['Now chain two machines.', 'Feed v into B, and then feed the result into A.', 'The combined effect is again a linear map, so it has its own matrix, written A B. By definition, A B times v means A times B v.', 'Its columns come from the column rule: A B sends e sub j to A times B e sub j, which is A times column j of B.', 'And by the row rule, component i of A times column j of B is row i of A dotted with column j of B. That is the entry of A B in row i and column j.', 'Notice the order. In A B the matrix on the right acts first, just as g acts first in f of g of x.']
      },
      {
        show: {
          type: 'canvas', title: 'Multiplying two matrices: $R\\,S$',
          draw(g, s) {
            const c = g.c, y = 330;
            const row = s.cue >= 1 && s.cue <= 2 ? 0 : (s.cue === 3 ? 1 : null), col = s.cue === 1 ? 0 : (s.cue === 2 ? 1 : null);
            const a0 = g.alpha(s, 0);
            matDraw(g, 'R', [['0', '-1'], ['1', '0']], 110, y, { alpha: a0, row: row });
            matDraw(g, 'S', [['1', '1'], ['0', '1']], 310, y, { alpha: a0, col: col, hl: c.teal });
            g.tex('eqs', '=', 500, y, { size: 38, alpha: a0 });
            const show = (i, j) => (i === 0 ? g.alpha(s, j + 1) : g.alpha(s, 3));
            matDraw(g, 'P', [['0', '-1'], ['1', '1']], 540, y, { alpha: a0, color: c.gold, show: show });
            g.tex('lR', 'R', 178, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            g.tex('lS', 'S', 378, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            g.tex('lP', 'RS', 608, y + 92, { size: 26, color: c.fg3, alpha: a0 });
            const at = [1, 2, 3, 4];
            g.tex('k1', '(0, -1)\\cdot(1, 0) = 0', 960, 240, { size: 30, alpha: lineA(g, s, at, 0) });
            g.tex('k2', '(0, -1)\\cdot(1, 1) = -1', 960, 320, { size: 30, alpha: lineA(g, s, at, 1) });
            g.tex('k3', '(1, 0)\\cdot(1, 0) = 1, \\quad (1, 0)\\cdot(1, 1) = 1', 960, 400, { size: 30, alpha: lineA(g, s, at, 2) });
            g.tex('k4', '\\boxed{\\;RS = \\begin{pmatrix} 0 & -1 \\\\ 1 & 1 \\end{pmatrix}\\;}', 960, 520, { size: 32, color: c.gold, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Let us multiply two matrices: the quarter-turn rotation R, and the shear S.', 'Row one of R is zero, minus one. Dotted with column one of S, which is one, zero, it gives zero.', 'Dotted with column two of S, which is one, one, it gives minus one.', 'Row two of R is one, zero. With the two columns of S it gives one, and one.', 'So R S is the matrix with rows zero, minus one, and one, one.']
      },
      {
        show: {
          type: 'canvas', title: 'The other order: $S\\,R$',
          draw(g, s) {
            const c = g.c, y = 300;
            const row = s.cue === 0 ? 0 : (s.cue === 1 ? 1 : null);
            matDraw(g, 'S', [['1', '1'], ['0', '1']], 110, y, { row: row });
            matDraw(g, 'R', [['0', '-1'], ['1', '0']], 310, y, { col: null, hl: c.teal });
            g.tex('eqs', '=', 500, y, { size: 38 });
            const show = (i) => g.alpha(s, i);
            matDraw(g, 'P', [['1', '-1'], ['1', '0']], 540, y, { color: c.gold, show: show });
            g.tex('lS', 'S', 178, y + 92, { size: 26, color: c.fg3 });
            g.tex('lR', 'R', 378, y + 92, { size: 26, color: c.fg3 });
            g.tex('lP', 'SR', 608, y + 92, { size: 26, color: c.fg3 });
            g.tex('k1', '\\text{row 1: } (1, 1)\\cdot(0, 1) = 1, \\quad (1, 1)\\cdot(-1, 0) = -1', 962, 255, { size: 24, alpha: lineA(g, s, [0, 1, 2], 0) });
            g.tex('k2', '\\text{row 2: } (0, 1)\\cdot(0, 1) = 1, \\quad (0, 1)\\cdot(-1, 0) = 0', 962, 345, { size: 24, alpha: lineA(g, s, [0, 1, 2], 1) });
            g.tex('k3', 'SR = \\begin{pmatrix} 1 & -1 \\\\ 1 & 0 \\end{pmatrix} \\;\\ne\\; RS = \\begin{pmatrix} 0 & -1 \\\\ 1 & 1 \\end{pmatrix}', 640, 545, { size: 34, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Now the other order, S R. Row one of S is one, one. With the columns of R, zero, one and minus one, zero, it gives one and minus one.', 'Row two of S is zero, one. With the same columns it gives one and zero.', 'So S R has rows one, minus one, and one, zero. That is not R S: the two products are different.']
      },
      {
        show: {
          type: 'canvas', title: 'The same two moves in a different order',
          draw(g, s) {
            const c = g.c;
            [[0, SH, RQ, 'S \\text{ first, then } R: \\quad RS'], [1, RQ, SH, 'R \\text{ first, then } S: \\quad SR']].forEach(([k, first, second, lab]) => {
              const x0 = k ? 720 : 160, F = g.frame(x0, 145, 400, 380, [-2.6, 2.6], [-2.47, 2.47]);
              const t = 2 * ramp(s, k, 3.2, 0.5);
              const M1 = morph(first, Math.min(1, t)), M = t <= 1 ? M1 : mm(morph(second, t - 1), first);
              mapPanel(g, F, M, { middle: t > 1 ? [first] : [] });
              g.tex('lab' + k, lab, x0 + 200, 560, { size: 26, alpha: g.alpha(s, k) });
            });
            g.tex('com', '[A, B] = AB - BA', 640, 625, { size: 30, color: c.gold, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Here is the same fact as a picture. On the left, shear first and then rotate: that is R S, because S acts first.', 'On the right, rotate first and then shear: S R.', 'The letter ends up in different places. The same two moves, made in a different order, give a different result.', 'In words: matrix multiplication depends on order. In general, A B is not equal to B A.', 'The difference A B minus B A is called the commutator of A and B. In quantum mechanics, commutators that are not zero lie behind the uncertainty principle.'],
        hold: 1.5,
        ask: { q: 'Do the stretches $\\begin{pmatrix} 2 & 0 \\\\ 0 & 3 \\end{pmatrix}$ and $\\begin{pmatrix} 5 & 0 \\\\ 0 & 1 \\end{pmatrix}$ commute?', choices: ['Yes: both products are $\\begin{pmatrix} 10 & 0 \\\\ 0 & 3 \\end{pmatrix}$', 'No: matrix products never commute', 'Only if the two matrices are equal', 'No: one of the products contains a 15'], answer: 0, explain: 'For diagonal matrices, row times column just multiplies the matching diagonal entries, in either order: $2\\cdot 5 = 10$ and $3\\cdot 1 = 3$. Order matters in general, but some pairs do commute: stretching along the axes in either order gives the same result.' }
      },
      {
        section: 'Undoing a map',
        show: {
          type: 'eq', title: 'The identity and the inverse', size: 'sm',
          lines: [
            { tex: 'I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}, \\qquad I\\mathbf v = \\mathbf v', note: 'the machine that does nothing', at: 1 },
            { tex: 'A^{-1}A = I = A\\,A^{-1}', box: true, note: 'the inverse undoes $A$', at: 2 },
            { tex: 'S^{-1} = \\begin{pmatrix} 1 & -1 \\\\ 0 & 1 \\end{pmatrix}', note: 'slide back', at: 3 },
            { tex: '\\begin{pmatrix} 1 & -1 \\\\ 0 & 1 \\end{pmatrix}\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix} = \\begin{pmatrix} 1 + 0 & 1 - 1 \\\\ 0 + 0 & 0 + 1 \\end{pmatrix} = I', at: 4 }
          ]
        },
        say: ['Some machines can be run backward.', 'First, the machine that does nothing: the identity matrix, written I, with ones on the diagonal and zeros elsewhere. It sends every vector to itself.', 'The inverse of A, written A to the minus one, undoes A: applying A and then its inverse returns every vector to where it started.', 'The shear S slides the first component by the second. Its inverse slides it back: one, minus one, zero, one.', 'Check by multiplying, row times column: the product is the identity.']
      },
      {
        show: {
          type: 'eq', title: 'The inverse of any 2 × 2 matrix', size: 'sm',
          lines: [
            { tex: '\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = \\begin{pmatrix} da - bc & db - bd \\\\ -ca + ac & -cb + ad \\end{pmatrix}', note: 'swap the diagonal, negate the rest, multiply', at: 1 },
            { tex: '= (ad - bc)\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}', at: 3 },
            { tex: 'A^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}', box: true, note: 'only when $ad - bc \\ne 0$', at: 4 }
          ]
        },
        say: ['For any two by two matrix there is a formula.', 'Swap the two diagonal entries, change the sign of the other two, and multiply this new matrix by A, row times column.', 'Both diagonal entries come out as a d minus b c.', 'Off the diagonal, the terms cancel in pairs: d b minus b d is zero, and so is minus c a plus a c. So the product is a d minus b c times the identity.', 'Divide by that number, and you have the inverse.', 'This works only when a d minus b c is not zero. That number is called the determinant, and Lesson M3.5 shows what it measures.'],
        hold: 1
      },
      {
        section: 'The transpose',
        show: {
          type: 'eq', title: 'The transpose: rows become columns', size: 'sm',
          lines: [
            { tex: 'A = \\begin{pmatrix} 2 & 1 \\\\ -1 & 3 \\end{pmatrix} \\quad\\Rightarrow\\quad A^{T} = \\begin{pmatrix} 2 & -1 \\\\ 1 & 3 \\end{pmatrix}', at: 0 },
            { tex: '(A^T)_{ij} = A_{ji}', box: true, note: 'a flip across the main diagonal', at: 1 },
            { tex: 'A^T = A: \\quad \\begin{pmatrix} 1 & 4 \\\\ 4 & 2 \\end{pmatrix}', note: 'symmetric', at: 2 },
            { tex: '\\mathbf a^T\\mathbf b = \\begin{pmatrix} a_1 & a_2 \\end{pmatrix}\\begin{pmatrix} b_1 \\\\ b_2 \\end{pmatrix} = a_1b_1 + a_2b_2 = \\mathbf a\\cdot\\mathbf b', note: 'a row times a column', at: 3 }
          ]
        },
        say: ['One last operation. The transpose of a matrix, written with a small T, swaps its rows and columns: the first row becomes the first column.', 'Entry by entry, the transpose has A sub j i where A has A sub i j. It flips the matrix across its main diagonal, the line from top left to bottom right.', 'A matrix equal to its own transpose is called symmetric. Its entries mirror each other across the diagonal.', 'Transposing a column vector gives a row, and a row times a column is exactly the dot product from Lesson M3.1. This idea returns in Lesson M3.6, with complex numbers.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1, size: 26,
          items: [
            '$A\\mathbf v$: each row of $A$ dotted with $\\mathbf v$. The columns of $A$ are $A\\mathbf e_1$ and $A\\mathbf e_2$.',
            'Matrices stretch, rotate, reflect, and shear the whole plane at once.',
            '$AB$ means $B$ first, then $A$; $(AB)_{ij}$ is row $i$ of $A$ dotted with column $j$ of $B$. Usually $AB \\ne BA$.',
            '$A^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$ when $ad - bc \\ne 0$. The transpose $A^T$ swaps rows and columns.'
          ]
        },
        say: ['To recap.', 'A matrix times a vector takes the dot product of each row with the vector, and the columns of the matrix are the images of the basis vectors.', 'Matrices move the whole plane at once: they stretch, rotate, reflect, and shear.', 'The product A B means B first and then A, each entry is a row times a column, and the order usually matters.', 'A two by two matrix can be undone when a d minus b c is not zero, and the transpose swaps rows and columns. In Lesson M3.5 we look for the directions a matrix does not turn.']
      }
    ],
    explore: [
      {
        sim: 'm3Map', title: 'A matrix moves the whole plane',
        config: { mode: 'single', preset: 'shear' },
        intro: 'Choose a matrix $A$ from the list, or set its entries with the sliders, then press **Play the map** to watch the plane move from where it started. The sky and teal arrows are the images of $\\mathbf e_1$ and $\\mathbf e_2$, which are the columns of $A$. The purple square is the image of the unit square. **Two maps, both orders** applies $A$ and $B$ one after the other, in both orders.',
        tasks: [
          'With **Shear**, predict where the top of the letter goes before you press **Play the map**. Which points of the plane do not move at all?',
          'Choose **Rotate 90°** and read the columns. Now use the sliders to make a half turn instead. Which entries did you change, and to what?',
          'Set the entries so that $\\mathbf e_1$ lands on $(1, 1)$ and $\\mathbf e_2$ lands on $(-1, 1)$. Predict what the map does to the letter, then play it. How big is the purple square now?',
          'Switch to **Two maps, both orders** with $A$ = **Rotate 90°** and $B$ = **Shear**. Compare the panels and the products $AB$ and $BA$. Then find a choice of $B$ from the list that commutes with $A$.',
          'Back in **One map**, choose **Squash (det 0)**. What happens to the purple square? Explain why no matrix can undo this map.'
        ]
      }
    ],
    examples: [
      {
        title: 'Running a machine backward',
        prompt: 'A matrix machine sends $\\mathbf e_1$ to $(2, 1)$ and $\\mathbf e_2$ to $(5, 3)$. A vector came out of it as $(3, 2)$. Which vector went in?',
        steps: [
          '**Build the matrix from its columns.** The columns are the images of $\\mathbf e_1$ and $\\mathbf e_2$, so $M = \\begin{pmatrix} 2 & 5 \\\\ 1 & 3 \\end{pmatrix}$. We need the $\\mathbf v$ with $M\\mathbf v = (3, 2)$.',
          '**Can it be undone?** $ad - bc = 2\\cdot 3 - 5\\cdot 1 = 6 - 5 = 1$, which is not zero, so $M$ has an inverse.',
          '**Swap, negate, divide.** Swap the diagonal entries and change the signs of the other two: $\\begin{pmatrix} 3 & -5 \\\\ -1 & 2 \\end{pmatrix}$. Dividing by $ad - bc = 1$ changes nothing, so this is $M^{-1}$.',
          '**Check the inverse.** $MM^{-1} = \\begin{pmatrix} 2\\cdot 3 + 5\\cdot(-1) & 2\\cdot(-5) + 5\\cdot 2 \\\\ 1\\cdot 3 + 3\\cdot(-1) & 1\\cdot(-5) + 3\\cdot 2 \\end{pmatrix} = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$.',
          '**Run the machine backward.** Multiply both sides of $M\\mathbf v = (3, 2)$ on the left by $M^{-1}$. Since $M^{-1}M = I$ and $I\\mathbf v = \\mathbf v$, this leaves $\\mathbf v = M^{-1}(3, 2)$.',
          '**Row times column.** $\\mathbf v = \\big(3\\cdot 3 + (-5)\\cdot 2,\\ (-1)\\cdot 3 + 2\\cdot 2\\big) = (9 - 10,\\ -3 + 4) = (-1, 1)$.',
          '**Check with the columns.** $M(-1, 1) = -1\\,(2, 1) + 1\\,(5, 3) = (3, 2)$. The vector that went in was $(-1, 1)$.'
        ],
        takeaway: 'To find what went into a machine, build its matrix from the columns, check that $ad - bc \\ne 0$, and apply the inverse to what came out. Two equations in two unknowns are one equation $M\\mathbf v = \\mathbf w$, solved the same way.'
      },
      {
        title: 'Reflect, then rotate',
        prompt: 'Let $F = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ reflect the plane in the horizontal axis, and let $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ be the quarter turn. Compute $RF$ and $FR$, and describe each as a map.',
        steps: [
          '**Read the order.** $RF$ means $F$ first, then $R$. $FR$ means $R$ first, then $F$.',
          '**Compute RF.** Rows of $R$ times columns of $F$: $RF = \\begin{pmatrix} 0\\cdot 1 + (-1)\\cdot 0 & 0\\cdot 0 + (-1)(-1) \\\\ 1\\cdot 1 + 0\\cdot 0 & 1\\cdot 0 + 0\\cdot(-1) \\end{pmatrix} = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}$.',
          '**Describe RF.** It sends $(x, y)$ to $(y, x)$: it swaps the two components, which reflects the plane in the diagonal line $y = x$.',
          '**Check with a basis vector.** $F\\mathbf e_1 = \\mathbf e_1$, and then $R\\mathbf e_1 = \\mathbf e_2 = (0, 1)$, which is the first column of $RF$.',
          '**Compute FR.** $FR = \\begin{pmatrix} 1\\cdot 0 + 0\\cdot 1 & 1\\cdot(-1) + 0\\cdot 0 \\\\ 0\\cdot 0 + (-1)\\cdot 1 & 0\\cdot(-1) + (-1)\\cdot 0 \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ -1 & 0 \\end{pmatrix}$.',
          '**Describe FR.** It sends $(x, y)$ to $(-y, -x)$, a reflection in the other diagonal, the line $y = -x$.',
          '**Compare.** Both products are reflections, but in different mirrors. The order decided which mirror.'
        ],
        takeaway: 'To describe a product, compute it row by column, then read off what it does to $(x, y)$ or to the basis vectors. Different orders can give genuinely different maps.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Matrix times vector', prompt: 'Compute $\\begin{pmatrix} 1 & 4 \\\\ 2 & -3 \\end{pmatrix}\\begin{pmatrix} 2 \\\\ 1 \\end{pmatrix}$.', choices: ['$(6,\\ 1)$', '$(4,\\ 5)$', '$(6,\\ 7)$', '$(5,\\ -1)$'], answer: 0, why: ['Correct: row one gives $1\\cdot 2 + 4\\cdot 1 = 6$, and row two gives $2\\cdot 2 + (-3)\\cdot 1 = 1$.', 'That uses the columns as rows: it is the transpose times the vector.', 'Check the sign in row two: $2\\cdot 2 + (-3)\\cdot 1 = 4 - 3 = 1$.', 'That adds the entries of each row, ignoring the vector.'], hints: ['Dot each row of the matrix with $(2, 1)$.'], solution: 'Row one: $(1, 4)\\cdot(2, 1) = 2 + 4 = 6$. Row two: $(2, -3)\\cdot(2, 1) = 4 - 3 = 1$. So the result is $(6, 1)$. As a check with columns: $2\\,(1, 2) + 1\\,(4, -3) = (6, 1)$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Columns', prompt: 'Which matrix sends $\\mathbf e_1$ to $(3, 1)$ and $\\mathbf e_2$ to $(-2, 5)$?', choices: ['$\\begin{pmatrix} 3 & -2 \\\\ 1 & 5 \\end{pmatrix}$', '$\\begin{pmatrix} 3 & 1 \\\\ -2 & 5 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 3 \\\\ 5 & -2 \\end{pmatrix}$', '$\\begin{pmatrix} -2 & 3 \\\\ 5 & 1 \\end{pmatrix}$'], answer: 0, why: ['Correct: the images of $\\mathbf e_1$ and $\\mathbf e_2$ are the first and second columns.', 'Those are the images written as rows. This matrix sends $\\mathbf e_1$ to $(3, -2)$.', 'This sends $\\mathbf e_1$ to $(1, 5)$.', 'This has the columns in the wrong order: it sends $\\mathbf e_1$ to $(-2, 5)$.'], hints: ['The first column of a matrix is where it sends $\\mathbf e_1$.'], solution: 'The columns of a matrix are the images of the basis vectors, so the first column is $(3, 1)$ and the second is $(-2, 5)$. Check: $\\begin{pmatrix} 3 & -2 \\\\ 1 & 5 \\end{pmatrix}\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix} = \\begin{pmatrix} 3 \\\\ 1 \\end{pmatrix}$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Transpose', prompt: 'For $A = \\begin{pmatrix} 4 & 7 \\\\ -2 & 0 \\end{pmatrix}$, what is the entry $(A^T)_{12}$, in row 1 and column 2 of the transpose?', answer: -2, tolAbs: 1e-9, hints: ['$(A^T)_{12} = A_{21}$.'], solution: 'The transpose swaps rows and columns, so $(A^T)_{12} = A_{21} = -2$. In full, $A^T = \\begin{pmatrix} 4 & -2 \\\\ 7 & 0 \\end{pmatrix}$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Which move?', prompt: 'What does $\\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix}$ do to the plane?', choices: ['It reflects the plane in the vertical axis', 'It turns the plane a quarter turn', 'It reflects the plane in the horizontal axis', 'It shrinks the plane to half size'], answer: 0, why: ['Correct: it flips the sign of the first component and keeps the second, so left and right swap.', 'A quarter turn has columns $(0, 1)$ and $(-1, 0)$.', 'That would flip the second component, which this matrix leaves alone.', 'Both columns, $(-1, 0)$ and $(0, 1)$, have length one, so $\\mathbf e_1$ and $\\mathbf e_2$ keep their lengths: nothing shrinks.'], hints: ['Look at the columns: where do $\\mathbf e_1$ and $\\mathbf e_2$ go?'], solution: 'The matrix sends $(x, y)$ to $(-x, y)$. The vertical axis stays put and every point jumps to its mirror image across it, so this is the reflection in the vertical axis.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A product', prompt: 'For $A = \\begin{pmatrix} 2 & -1 \\\\ 0 & 3 \\end{pmatrix}$ and $B = \\begin{pmatrix} 1 & 4 \\\\ 2 & 1 \\end{pmatrix}$, find the entry $(AB)_{12}$.', answer: 7, tolAbs: 1e-9, hints: ['$(AB)_{12}$ is row 1 of $A$ dotted with column 2 of $B$.'], solution: 'Row 1 of $A$ is $(2, -1)$ and column 2 of $B$ is $(4, 1)$, so $(AB)_{12} = 8 - 1 = 7$. In full, $AB = \\begin{pmatrix} 0 & 7 \\\\ 6 & 3 \\end{pmatrix}$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'An inverse', prompt: 'Find the entry in row 1, column 1 of the inverse of $A = \\begin{pmatrix} 2 & 1 \\\\ 4 & 3 \\end{pmatrix}$.', answer: 1.5, tolAbs: 1e-9, hints: ['$ad - bc = 6 - 4 = 2$.', '$A^{-1} = \\tfrac12\\begin{pmatrix} 3 & -1 \\\\ -4 & 2 \\end{pmatrix}$.'], solution: 'Here $ad - bc = 2\\cdot 3 - 1\\cdot 4 = 2$, so $A^{-1} = \\tfrac12\\begin{pmatrix} 3 & -1 \\\\ -4 & 2 \\end{pmatrix} = \\begin{pmatrix} 1.5 & -0.5 \\\\ -2 & 1 \\end{pmatrix}$. The requested entry is $1.5$. Check the first column of $AA^{-1}$: $(2\\cdot 1.5 + 1\\cdot(-2),\\ 4\\cdot 1.5 + 3\\cdot(-2)) = (1, 0)$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A commutator', prompt: 'For $A = \\begin{pmatrix} 0 & 1 \\\\ 0 & 0 \\end{pmatrix}$ and $B = \\begin{pmatrix} 0 & 0 \\\\ 1 & 0 \\end{pmatrix}$, compute the commutator $AB - BA$ and enter its entry in row 2, column 2.', answer: -1, tolAbs: 1e-9, hints: ['Compute $AB$ and $BA$ separately, row times column.'], solution: '$AB = \\begin{pmatrix} 1 & 0 \\\\ 0 & 0 \\end{pmatrix}$ and $BA = \\begin{pmatrix} 0 & 0 \\\\ 0 & 1 \\end{pmatrix}$, so $AB - BA = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$. The entry is $-1$. Neither matrix has a nonzero diagonal entry, yet the commutator does: the two orders give genuinely different maps.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Undoing two moves', prompt: 'A drawing app first stretches a picture with $T = \\begin{pmatrix} 2 & 0 \\\\ 0 & 1 \\end{pmatrix}$ and then turns it with the quarter turn $R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$, so each point $\\mathbf v$ moves to $RT\\mathbf v$. Find the single matrix that undoes both moves. Then show that undoing the turn first and the stretch second gives this matrix, while undoing them in the other order does not, and explain why.', hints: ['$RT$ means $T$ first, then $R$. Compute it row by column, then use the inverse formula.', '$R^{-1} = \\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix}$ turns back a quarter turn, and $T^{-1} = \\begin{pmatrix} \\tfrac12 & 0 \\\\ 0 & 1 \\end{pmatrix}$ halves the first component. In a product, the matrix on the right acts first.', 'Follow $\\mathbf e_1$ through the two moves, and then through each way of undoing them.'], solution: 'Row times column, $RT = \\begin{pmatrix} 0\\cdot 2 + (-1)\\cdot 0 & 0\\cdot 0 + (-1)\\cdot 1 \\\\ 1\\cdot 2 + 0\\cdot 0 & 1\\cdot 0 + 0\\cdot 1 \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ 2 & 0 \\end{pmatrix}$, with $ad - bc = 0\\cdot 0 - (-1)\\cdot 2 = 2$. So $(RT)^{-1} = \\tfrac12\\begin{pmatrix} 0 & 1 \\\\ -2 & 0 \\end{pmatrix} = \\begin{pmatrix} 0 & \\tfrac12 \\\\ -1 & 0 \\end{pmatrix}$.\n\nUndoing the turn first and then the stretch is $T^{-1}R^{-1}$, with $R^{-1}$ on the right because it acts first: $T^{-1}R^{-1} = \\begin{pmatrix} \\tfrac12 & 0 \\\\ 0 & 1 \\end{pmatrix}\\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix} = \\begin{pmatrix} 0 & \\tfrac12 \\\\ -1 & 0 \\end{pmatrix}$, which matches. The other order is $R^{-1}T^{-1} = \\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix}\\begin{pmatrix} \\tfrac12 & 0 \\\\ 0 & 1 \\end{pmatrix} = \\begin{pmatrix} 0 & 1 \\\\ -\\tfrac12 & 0 \\end{pmatrix}$, which does not.\n\nFollow $\\mathbf e_1$ to see why. The stretch sends it to $(2, 0)$, and the turn sends that to $(0, 2)$. Turning back gives $(2, 0)$, and halving the first component gives $(1, 0)$, as it should. Halving first does nothing to $(0, 2)$, and turning back then gives $(2, 0)$, which is wrong. The move made last must be undone first, so $(RT)^{-1} = T^{-1}R^{-1}$.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'Back where you started', prompt: 'Let $M = RS = \\begin{pmatrix} 0 & -1 \\\\ 1 & 1 \\end{pmatrix}$, the product from the lecture. Compute $M^3 = M\\,M\\,M$ and enter the entry in row 1, column 1.', answer: -1, tolAbs: 1e-9, hints: ['First find $M^2 = MM$, row times column.', '$M^2 = \\begin{pmatrix} -1 & -1 \\\\ 1 & 0 \\end{pmatrix}$. Now multiply by $M$ once more.'], solution: '$M^2 = \\begin{pmatrix} 0\\cdot 0 + (-1)\\cdot 1 & 0\\cdot(-1) + (-1)\\cdot 1 \\\\ 1\\cdot 0 + 1\\cdot 1 & 1\\cdot(-1) + 1\\cdot 1 \\end{pmatrix} = \\begin{pmatrix} -1 & -1 \\\\ 1 & 0 \\end{pmatrix}$. Then $M^3 = M^2M = \\begin{pmatrix} -1\\cdot 0 + (-1)\\cdot 1 & (-1)(-1) + (-1)\\cdot 1 \\\\ 1\\cdot 0 + 0\\cdot 1 & 1\\cdot(-1) + 0\\cdot 1 \\end{pmatrix} = \\begin{pmatrix} -1 & 0 \\\\ 0 & -1 \\end{pmatrix}$. The entry is $-1$. So three applications of $M$ give the half turn $-I$, and six bring every vector back to where it started.' }
    ],
    keyIdeas: [
      'A matrix times a vector: each component of the result is a row of the matrix dotted with the vector.',
      'The columns of a matrix are the images of the basis vectors, and they determine where every vector goes, because matrices are linear.',
      'The product $AB$ is the single matrix for "$B$ first, then $A$". Its entries are rows of $A$ dotted with columns of $B$, and usually $AB \\ne BA$.',
      'A $2\\times 2$ matrix has an inverse exactly when $ad - bc \\ne 0$. The transpose swaps rows and columns, and turns a column vector into a row.'
    ],
    equations: [
      { label: 'Matrix times vector', tex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\\begin{pmatrix} v_1 \\\\ v_2 \\end{pmatrix} = \\begin{pmatrix} a v_1 + b v_2 \\\\ c v_1 + d v_2 \\end{pmatrix}' },
      { label: 'Matrix product', tex: '(AB)_{ij} = \\sum_k A_{ik}B_{kj}' },
      { label: 'Inverse of a 2 × 2 matrix', tex: 'A^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}' },
      { label: 'Transpose', tex: '(A^T)_{ij} = A_{ji}' }
    ],
    terms: [
      { term: 'Matrix', def: 'A rectangular array of numbers. A square matrix acts on vectors as a linear map.' },
      { term: 'Linear map', def: 'A map with $A(c\\mathbf u + d\\mathbf w) = cA\\mathbf u + dA\\mathbf w$. Every matrix is one.' },
      { term: 'Matrix product', def: 'The matrix $AB$ of the map "$B$ first, then $A$", with entries $(AB)_{ij} = \\sum_k A_{ik}B_{kj}$.' },
      { term: 'Commutator', def: 'The matrix $[A, B] = AB - BA$. It is zero exactly when $A$ and $B$ commute.' },
      { term: 'Identity matrix', def: 'The matrix $I$ with ones on the diagonal and zeros elsewhere: $I\\mathbf v = \\mathbf v$.' },
      { term: 'Inverse', def: 'The matrix $A^{-1}$ with $A^{-1}A = AA^{-1} = I$, which undoes $A$.' },
      { term: 'Transpose', def: 'The matrix $A^T$ with rows and columns swapped, $(A^T)_{ij} = A_{ji}$. A matrix with $A^T = A$ is symmetric.' }
    ],
    further: ['The next lesson, M3.5, looks for the special directions a matrix only stretches: its eigenvectors.']
  });

  // =====================================================================================
  // M3.5  Eigenvectors and eigenvalues
  // =====================================================================================
  // the image of the unit circle under M, as a closed list of stage points
  const ellipse = (F, M) => { const pts = []; for (let k = 0; k <= 120; k++) { const t = 2 * PI * k / 120, p = ap(M, [Math.cos(t), Math.sin(t)]); pts.push([F.X(p[0]), F.Y(p[1])]); } return pts; };
  QM.lesson({
    id: 'm3l5',
    title: 'Eigenvectors and eigenvalues',
    hook: 'Most vectors are turned by a matrix, but a few special directions are only stretched. Finding them takes one determinant and one quadratic equation.',
    objectives: [
      'Say what an eigenvector and an eigenvalue are, and recognize them in a picture.',
      'Compute a 2 × 2 determinant and explain it as the factor by which a matrix scales areas.',
      'Find the eigenvalues of a 2 × 2 matrix from its characteristic equation, and the eigenvectors that go with them.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.5', title: 'Eigenvectors and eigenvalues', sub: 'The directions a matrix does not turn' },
        say: ['A matrix moves almost every vector to a new direction.', 'But most matrices have a few special directions that they leave alone, apart from stretching.', 'Those directions and their stretch factors are the subject of this lesson. In quantum mechanics, the stretch factors are the possible results of measurements.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Directions that do not turn', 'The eigenvalue equation $A\\mathbf v = \\lambda\\mathbf v$', 'The determinant, as a scale factor for areas', 'The characteristic equation, worked in full', 'Finding eigenvectors, and a matrix with none that are real'] },
        say: ['Here is the plan.', 'First, a picture of the special directions a matrix does not turn.', 'Then the equation that defines them.', 'Then a tool we need: the determinant, which measures how a matrix scales areas.', 'With it, we turn the search into a quadratic equation, and solve one in full.', 'Finally, we find the eigenvectors themselves, and meet a matrix with no real ones.'],
        hold: 1
      },
      {
        section: 'Directions that do not turn',
        show: {
          type: 'canvas', title: 'Most directions turn. A few do not.',
          draw(g, s) {
            const c = g.c, A = [[2, 1], [1, 2]];
            const F = g.frame(100, 140, 500, 500, [-3.4, 3.4], [-3.4, 3.4]);
            g.line(F.X(-3.4), F.Y(0), F.X(3.4), F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.Y(-3.4), F.X(0), F.Y(3.4), { color: c.axis, width: 1.5 });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg3, width: 1.5 });
            const el = ellipse(F, A);
            g.poly(el, { fill: c.purple, close: true, alpha: 0.08 });
            g.poly(el, { color: c.purple, close: true, width: 2.5 });
            const a4 = g.alpha(s, 4);
            if (a4 > 0) {
              g.line(F.X(-3.4), F.Y(-3.4), F.X(3.4), F.Y(3.4), { color: c.teal, width: 2, alpha: 0.8 * a4 });
              g.line(F.X(-3.4), F.Y(3.4), F.X(3.4), F.Y(-3.4), { color: c.coral, width: 2, alpha: 0.8 * a4 });
            }
            const rot = T => 0.17 + 0.42 * T;
            let ph;
            if (s.cue < 2) ph = rot(s.T);
            else if (s.cue < 3) { const p0 = rot(s.cues[2]); const tg = PI / 4 + 2 * PI * Math.round((p0 - PI / 4) / (2 * PI)); ph = p0 + (tg - p0) * g.U.easeInOut((s.T - s.cues[2]) / 1.4); }
            else ph = PI / 4 - (PI / 2) * g.U.easeInOut((s.T - s.cues[3]) / 1.4);
            const v = [Math.cos(ph), Math.sin(ph)], Av = ap(A, v);
            arw(g, F, [0, 0], Av, c.gold, { width: 7, head: 22 });
            arw(g, F, [0, 0], v, c.fg, { width: 3.5, head: 15 });
            // labels on opposite sides of the arrows, so they never collide when v and Av line up
            const nv = [-v[1], v[0]], la = Math.hypot(Av[0], Av[1]) || 1, ua = [Av[0] / la, Av[1] / la], na = [ua[1], -ua[0]];
            g.tex('tv', '\\mathbf v', F.X(v[0] * 0.6) + nv[0] * 24, F.Y(v[1] * 0.6) - nv[1] * 24, { size: 26 });
            g.tex('tav', 'A\\mathbf v', F.X(Av[0]) + ua[0] * 26 + na[0] * 30, F.Y(Av[1]) - ua[1] * 26 - na[1] * 30, { size: 26, color: c.gold });
            const cr = v[0] * Av[1] - v[1] * Av[0], dt = v[0] * Av[0] + v[1] * Av[1], turn = Math.abs(Math.atan2(cr, dt)) * 180 / PI;
            if (turn < 1.5) g.circle(F.X(Av[0]), F.Y(Av[1]), 15, { color: c.gold, width: 2.5 });
            g.tex('mA', 'A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}', 900, 215, { size: 34 });
            g.text('A v turned by ' + turn.toFixed(0) + '° from v', 900, 305, { font: 'mono', size: 22, color: c.fg2, align: 'center' });
            const k2 = s.cue >= 2 ? g.ease((s.T - s.cues[2] - 1.2) / 0.4) : 0, k3 = s.cue >= 3 ? g.ease((s.T - s.cues[3] - 1.2) / 0.4) : 0;
            g.tex('r2', '\\mathbf v = \\tfrac{1}{\\sqrt 2}(1, 1): \\quad A\\mathbf v = 3\\,\\mathbf v', 900, 385, { size: 28, color: c.teal, alpha: k2 * (s.cue >= 3 ? 0.55 : 1) });
            g.tex('r3', '\\mathbf v = \\tfrac{1}{\\sqrt 2}(1, -1): \\quad A\\mathbf v = 1\\,\\mathbf v', 900, 460, { size: 28, color: c.coral, alpha: k3 });
            g.tex('r4', '\\boxed{\\;A\\mathbf v = \\lambda\\,\\mathbf v\\;}', 900, 565, { size: 36, alpha: a4 });
          }
        },
        say: ['Here a matrix acts on a unit vector v, the white arrow, which turns slowly around the circle. The gold arrow is A times v, and the purple curve is where the whole circle lands.', 'For most directions, the gold arrow points somewhere else: the matrix turns the vector as well as stretching it.', 'But when v points along the diagonal, A v points the same way as v, and is three times as long.', 'And along the other diagonal, A v is v itself: stretched by a factor of one.', 'These special directions are the eigenvectors of the matrix, and the stretch factors, three and one, are its eigenvalues.']
      },
      {
        show: {
          type: 'eq', title: 'The eigenvalue equation', size: 'sm',
          lines: [
            { tex: 'A\\mathbf v = \\lambda\\,\\mathbf v, \\qquad \\mathbf v \\ne \\mathbf 0', box: true, note: '$\\mathbf v$: an eigenvector; $\\lambda$: its eigenvalue', at: 0 },
            { tex: '\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}\\begin{pmatrix} 1 \\\\ 1 \\end{pmatrix} = \\begin{pmatrix} 3 \\\\ 3 \\end{pmatrix} = 3\\begin{pmatrix} 1 \\\\ 1 \\end{pmatrix}', at: 1 },
            { tex: '\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}\\begin{pmatrix} 1 \\\\ -1 \\end{pmatrix} = \\begin{pmatrix} 1 \\\\ -1 \\end{pmatrix} = 1\\begin{pmatrix} 1 \\\\ -1 \\end{pmatrix}', at: 2 },
            { tex: 'A\\,(c\\,\\mathbf v) = c\\,A\\mathbf v = \\lambda\\,(c\\,\\mathbf v)', note: 'every nonzero multiple works too: a whole line', at: 3 }
          ]
        },
        say: ['In symbols: a nonzero vector v is an eigenvector of A if A v equals lambda times v for some number lambda. That number, the Greek letter lambda, is its eigenvalue. The word eigen is German for own.', 'Check the first direction. A times one, one is two plus one, and one plus two, which is three, three, or three times one, one. The eigenvalue is three.', 'For one, minus one: two minus one is one, and one minus two is minus one. So A times one, minus one is one, minus one itself. The eigenvalue is one.', 'Any nonzero multiple of an eigenvector is also an eigenvector, with the same eigenvalue, because numbers pass straight through a matrix. So an eigenvector really names a whole line through the origin.']
      },
      {
        section: 'The determinant',
        show: {
          type: 'canvas', title: 'The determinant: how a matrix scales areas',
          draw(g, s) {
            const c = g.c, A = [[2, 1], [1, 2]], Z = [[2, 1], [2, 1]];
            const F = g.frame(100, 150, 480, 480, [-0.8, 3.6], [-0.8, 3.6]);
            vgrid(g, F, { labels: false, alpha: 0.5 });
            const k0 = ramp(s, 0, 1.8, 0.8), k4 = ramp(s, 4, 1.6, 0.4);
            let M = morph(A, k0);
            if (k4 > 0) M = [[A[0][0] + (Z[0][0] - A[0][0]) * k4, A[0][1] + (Z[0][1] - A[0][1]) * k4], [A[1][0] + (Z[1][0] - A[1][0]) * k4, A[1][1] + (Z[1][1] - A[1][1]) * k4]];
            g.poly([[F.X(0), F.Y(0)], [F.X(1), F.Y(0)], [F.X(1), F.Y(1)], [F.X(0), F.Y(1)]], { color: c.fg3, close: true, width: 1.5 });
            const P4 = p => { const q = ap(M, p); return [F.X(q[0]), F.Y(q[1])]; };
            const a1 = g.alpha(s, 1);
            if (a1 > 0) for (let k = 1; k < 4; k++) {
              const a = P4([k / 4, 0]), b = P4([k / 4, 1]), p = P4([0, k / 4]), q = P4([1, k / 4]);
              g.line(a[0], a[1], b[0], b[1], { color: c.purple, width: 1.2, alpha: 0.7 * a1 });
              g.line(p[0], p[1], q[0], q[1], { color: c.purple, width: 1.2, alpha: 0.7 * a1 });
            }
            const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(P4);
            g.poly(sq, { fill: c.purple, close: true, alpha: 0.2 });
            g.poly(sq, { color: c.purple, close: true, width: 2.2 });
            const e1 = ap(M, [1, 0]), e2 = ap(M, [0, 1]);
            arw(g, F, [0, 0], e1, c.sky, { width: 4 });
            arw(g, F, [0, 0], e2, c.teal, { width: 4 });
            if (k4 > 0.5) { arw(g, F, [0, 0], [-0.5, 1], c.coral, { width: 4, alpha: g.ease((k4 - 0.5) * 2) }); g.tex('cr', '(-0.5,\\ 1) \\mapsto \\mathbf 0', F.X(-0.5) + 6, F.Y(1) - 26, { size: 22, color: c.coral, alpha: g.ease((k4 - 0.5) * 2) }); }
            const at = [0, 1, 2, 3, 4];
            g.md('d0', 'The unit square has area 1. Its image is the parallelogram with the two **columns** as sides.', 920, 215, { size: 23, color: c.fg2, width: 470, alpha: lineA(g, s, at, 0) });
            g.md('d1', 'Each small square becomes a copy of the same small parallelogram, so **every** area is multiplied by the same number.', 920, 315, { size: 23, color: c.fg2, width: 470, alpha: lineA(g, s, at, 1) });
            g.tex('d2', '\\boxed{\\;\\det A = ad - bc\\;}', 920, 410, { size: 34, alpha: g.alpha(s, 2) });
            g.tex('d3', '\\det\\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix} = 4 - 1 = 3', 920, 495, { size: 30, alpha: lineA(g, s, at, 3) });
            g.md('d4', '$\\det = 0$: the square is flattened onto a line, and a whole direction is crushed to zero.', 920, 595, { size: 23, color: c.coral, width: 470, alpha: g.alpha(s, 4) });
          }
        },
        say: ['First, a tool. Apply a matrix to the unit square, the square with sides e sub one and e sub two. Its image is a parallelogram whose sides are the two columns of the matrix.', 'Because the map is linear, each small grid square becomes a copy of the same small parallelogram. So the matrix multiplies every area by one fixed number.', 'That number, up to a sign we explain shortly, is called the determinant. For a two by two matrix it is a d minus b c, the number that appeared in the inverse.', 'For two, one, one, two, the determinant is four minus one, which is three. Every area triples.', 'When the determinant is zero, the parallelogram is flattened onto a line. Here the second column is half the first, so the coral vector, minus one half, one, is crushed to zero, and the map cannot be undone.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Why the area is $ad - bc$',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(70, 190, 400, 400, [-1, 3], [-0.6, 3.4]);
            const u = [2, 0.5], w = [0.7, 2], up = [-0.5, 2];
            g.line(F.X(-1), F.Y(0), F.X(3), F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.Y(-0.6), F.X(0), F.Y(3.4), { color: c.axis, width: 1.5 });
            g.poly([[F.X(0), F.Y(0)], [F.X(u[0]), F.Y(u[1])], [F.X(u[0] + w[0]), F.Y(u[1] + w[1])], [F.X(w[0]), F.Y(w[1])]], { fill: c.purple, close: true, alpha: 0.14 });
            arw(g, F, [0, 0], u, c.purple, { width: 4.5 });
            arw(g, F, [0, 0], w, c.teal, { width: 4.5 });
            g.tex('tu', '\\mathbf u = (a, c)', F.X(u[0]) + 16, F.Y(u[1]) + 28, { size: 22, color: c.purple });
            g.tex('tw', '\\mathbf w = (b, d)', F.X(w[0]) + 64, F.Y(w[1]) - 4, { size: 22, color: c.teal });
            const au = Math.atan2(u[1], u[0]), aw = Math.atan2(w[1], w[0]), ap_ = Math.atan2(up[1], up[0]);
            const a1 = g.alpha(s, 1);
            arc(g, F, [0, 0], 56, au, aw, { color: c.fg2, width: 2, alpha: a1 });
            g.tex('th', '\\theta', F.X(0) + Math.cos((au + aw) / 2) * 78, F.Y(0) - Math.sin((au + aw) / 2) * 78, { size: 22, color: c.fg2, alpha: a1 });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) { arw(g, F, [0, 0], up, c.gold, { width: 4.5, alpha: a2 }); g.tex('tp', '\\mathbf u_\\perp', F.X(up[0]) - 30, F.Y(up[1]) - 10, { size: 24, color: c.gold, alpha: a2 }); rightMark(g, F, [0, 0], [u[0] / Math.hypot(2, 0.5), u[1] / Math.hypot(2, 0.5)], [up[0] / Math.hypot(2, 0.5), up[1] / Math.hypot(2, 0.5)], 18, { color: c.gold, alpha: a2 }); }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) { arc(g, F, [0, 0], 120, aw, ap_, { color: c.gold, width: 2.5, alpha: a3 }); g.tex('t9', '90^\\circ - \\theta', F.X(0) + Math.cos((aw + ap_) / 2) * 152, F.Y(0) - Math.sin((aw + ap_) / 2) * 152 - 6, { size: 20, color: c.gold, alpha: a3 }); }
            const at = [1, 2, 3, 4, 5], X0 = 520;
            const L = [
              ['\\text{area} = |\\mathbf u|\\,|\\mathbf w|\\sin\\theta', 'base times height'],
              ['\\mathbf u_\\perp = (-c,\\ a), \\qquad |\\mathbf u_\\perp| = |\\mathbf u|', 'a quarter turn, as in Lesson M3.1'],
              ['\\mathbf u_\\perp\\cdot\\mathbf w = |\\mathbf u|\\,|\\mathbf w|\\cos(90^\\circ - \\theta) = |\\mathbf u|\\,|\\mathbf w|\\sin\\theta', 'the dot product is the area'],
              ['\\boxed{\\;\\mathbf u_\\perp\\cdot\\mathbf w = (-c)\\,b + a\\,d = ad - bc\\;}', 'the same dot product, from components'],
              ['', '']
            ];
            L.forEach(([t, n], i) => {
              if (!t) return;
              const y = 200 + i * 98, A_ = i === 3 ? g.alpha(s, at[i]) : lineA(g, s, at, i);
              g.tex('e' + i, t, X0, y, { size: 26, anchor: 'w', alpha: A_ });
              g.md('m' + i, n, X0, y + 36, { size: 19, color: c.fg3, anchor: 'w', alpha: A_ });
            });
            g.md('neg', 'If $\\mathbf w$ lies clockwise from $\\mathbf u$, the result is negative: the map flips the plane over.', X0, 600, { size: 21, color: c.fg2, anchor: 'w', width: 640, alpha: g.alpha(s, 5) });
          }
        },
        say: ['Here is why the area is a d minus b c.', 'Call the columns u, which is a, c, and w, which is b, d. The area of the parallelogram is base times height: the two lengths times the sine of the angle between them.', 'Turn u a quarter turn with the trick from Lesson M3.1: swap its components and change one sign, to get minus c, a. Its length does not change.', 'The turned vector makes an angle of ninety degrees minus theta with w, and the cosine of that angle is the sine of theta. So its dot product with w is exactly the area.', 'In components, that dot product is minus c times b plus a times d, which is a d minus b c.', 'If w lies clockwise from u, the same steps give a negative number. The sign records whether the map flips the plane over, as a reflection does.']
      },
      {
        section: 'Finding eigenvalues',
        show: {
          type: 'eq', title: 'From $A\\mathbf v = \\lambda\\mathbf v$ to a determinant', size: 'sm',
          lines: [
            { tex: 'A\\mathbf v - \\lambda\\,\\mathbf v = \\mathbf 0', note: 'bring everything to one side', at: 1 },
            { tex: 'A\\mathbf v - \\lambda I\\,\\mathbf v = \\mathbf 0', note: '$\\lambda\\mathbf v = \\lambda I\\mathbf v$: the identity changes nothing', at: 2 },
            { tex: '(A - \\lambda I)\\,\\mathbf v = \\mathbf 0, \\qquad \\mathbf v \\ne \\mathbf 0', note: 'factor out $\\mathbf v$', at: 3 },
            { tex: '\\det(A - \\lambda I) = 0', box: true, note: 'a nonzero vector is crushed exactly when the area factor is zero', at: 4 }
          ]
        },
        say: ['Now, how do we find eigenvectors without a picture?', 'Start from A v equals lambda v, and bring everything to one side: A v minus lambda v is zero.', 'To factor out v, both terms need a matrix. Write lambda v as lambda times the identity times v, since the identity changes nothing.', 'Now factor out v. The matrix A minus lambda I sends the nonzero vector v to zero.', 'A matrix that crushes a nonzero vector flattens the plane, so its determinant is zero. Conversely, a zero determinant puts the columns on one line, and then, as with the flattened square, some nonzero vector is crushed.', 'In words: lambda is an eigenvalue exactly when the determinant of A minus lambda I is zero.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'The characteristic equation', size: 'sm',
          lines: [
            { tex: 'A - \\lambda I = \\begin{pmatrix} a - \\lambda & b \\\\ c & d - \\lambda \\end{pmatrix}', note: 'subtract $\\lambda$ from each diagonal entry', at: 1 },
            { tex: '\\det(A - \\lambda I) = (a - \\lambda)(d - \\lambda) - bc', at: 2 },
            { tex: '= \\lambda^2 - (a + d)\\,\\lambda + (ad - bc)', note: 'expand and collect', at: 3 },
            { tex: '\\lambda^2 - (\\operatorname{tr} A)\\,\\lambda + \\det A = 0', box: true, note: '$\\operatorname{tr} A = a + d$, the trace', at: 4 }
          ]
        },
        say: ['For a two by two matrix, this condition becomes a quadratic equation.', 'A minus lambda I is A with lambda subtracted from each diagonal entry.', 'Its determinant is a minus lambda times d minus lambda, minus b c.', 'Expand the product: lambda squared, minus a lambda, minus d lambda, plus a d. Collect the lambda terms, and keep the minus b c.', 'The coefficients have names. a plus d, the sum of the diagonal entries, is the trace of A, and a d minus b c is the determinant. This quadratic is the characteristic equation, and its roots are the eigenvalues.']
      },
      {
        show: {
          type: 'eq', title: 'Eigenvalues of a matrix, in full', size: 'sm',
          lines: [
            { tex: 'A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}', at: 0 },
            { tex: '\\det(A - \\lambda I) = (4 - \\lambda)(3 - \\lambda) - 1\\cdot 2', at: 1 },
            { tex: '= 12 - 7\\lambda + \\lambda^2 - 2 = \\lambda^2 - 7\\lambda + 10', at: 2 },
            { tex: '= (\\lambda - 5)(\\lambda - 2) \\;\\Rightarrow\\; \\lambda = 5 \\ \\text{ or } \\ \\lambda = 2', box: true, at: 3 },
            { tex: '5 + 2 = 7 = \\operatorname{tr} A, \\qquad 5\\cdot 2 = 10 = \\det A', note: 'a built-in check', at: 4 }
          ]
        },
        say: ['Let us find the eigenvalues of this matrix: four, one in the first row, and two, three in the second.', 'Subtract lambda from the diagonal and take the determinant: four minus lambda times three minus lambda, minus one times two.', 'Expand: twelve minus seven lambda plus lambda squared, minus two. That is lambda squared minus seven lambda plus ten.', 'This factors as lambda minus five, times lambda minus two. So the eigenvalues are five and two.', 'A check: a quadratic with roots five and two is lambda squared minus their sum times lambda, plus their product. So the eigenvalues must add to the trace, seven, and multiply to the determinant, ten. They do.'],
        ask: { q: 'A $2\\times 2$ matrix has trace $6$ and determinant $8$. What are its eigenvalues?', choices: ['$2$ and $4$', '$6$ and $8$', '$-2$ and $-4$', '$1$ and $8$'], answer: 0, explain: 'The eigenvalues add to the trace and multiply to the determinant: $2 + 4 = 6$ and $2\\cdot 4 = 8$. Equivalently, they solve $\\lambda^2 - 6\\lambda + 8 = (\\lambda - 2)(\\lambda - 4) = 0$. The pair $1$ and $8$ has the right product but adds to $9$.' }
      },
      {
        section: 'Finding eigenvectors',
        show: {
          type: 'eq', title: 'Eigenvectors, one eigenvalue at a time', size: 'sm',
          lines: [
            { tex: '\\lambda = 5: \\quad A - 5I = \\begin{pmatrix} -1 & 1 \\\\ 2 & -2 \\end{pmatrix}', at: 1 },
            { tex: '-v_1 + v_2 = 0 \\;\\Rightarrow\\; \\mathbf v = (1,\\ 1)', note: 'the first row', at: 2 },
            { tex: '2v_1 - 2v_2 = 0', note: 'the second row says the same thing', at: 3 },
            { tex: '\\lambda = 2: \\quad A - 2I = \\begin{pmatrix} 2 & 1 \\\\ 2 & 1 \\end{pmatrix}, \\quad 2v_1 + v_2 = 0 \\;\\Rightarrow\\; \\mathbf v = (1,\\ -2)', at: 4 },
            { tex: 'A\\begin{pmatrix} 1 \\\\ -2 \\end{pmatrix} = \\begin{pmatrix} 4 - 2 \\\\ 2 - 6 \\end{pmatrix} = \\begin{pmatrix} 2 \\\\ -4 \\end{pmatrix} = 2\\begin{pmatrix} 1 \\\\ -2 \\end{pmatrix}', box: true, note: 'check', at: 5 }
          ]
        },
        say: ['Now the eigenvectors, one eigenvalue at a time.', 'For lambda equals five, subtract five from each diagonal entry: minus one, one in the first row, and two, minus two in the second.', 'We need this matrix times v to be zero. The first row says minus v sub one plus v sub two is zero, so v sub two equals v sub one: the eigenvector one, one.', 'The second row says two v sub one minus two v sub two is zero, the same condition. That is no accident: the determinant is zero, so the two rows carry the same information.']
      },
      {
        say: ['For lambda equals two, subtract two: two, one in both rows. The condition is two v sub one plus v sub two equals zero, so one eigenvector is one, minus two.', 'Check it: A times one, minus two is four minus two, and two minus six, which is two, minus four. That is two times one, minus two.', 'In words: each eigenvalue gives a line of eigenvectors, found by solving one equation. For this matrix, the two lines are not perpendicular.'],
        hold: 1
      },
      {
        section: 'When there are no real eigenvectors',
        show: {
          type: 'eq', title: 'A rotation has no real eigenvectors', size: 'sm',
          lines: [
            { tex: 'R = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}', note: 'the quarter turn', at: 0 },
            { tex: '\\det(R - \\lambda I) = (-\\lambda)(-\\lambda) - (-1)(1) = \\lambda^2 + 1', at: 1 },
            { tex: '\\lambda^2 + 1 = 0 \\;\\Rightarrow\\; \\lambda = i \\ \\text{ or } \\ \\lambda = -i', note: 'no real roots', at: 2 },
            { tex: 'R\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix} = \\begin{pmatrix} i \\\\ 1 \\end{pmatrix} = i\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}', box: true, note: 'a complex eigenvector', at: 3 }
          ]
        },
        say: ['Not every matrix has real eigenvectors. The quarter turn from Lesson M3.4 turns every real vector through ninety degrees, so no real direction stays on its own line.', 'The algebra agrees. The determinant of R minus lambda I is minus lambda times minus lambda, minus minus one times one, which is lambda squared plus one.', 'Lambda squared plus one equals zero has no real roots. It has two complex ones, i and minus i, the numbers from Unit M1.', 'Allow complex components, and eigenvectors appear: R times one, minus i is i, one, which is exactly i times one, minus i. Quantum mechanics always allows complex components, so this causes no trouble.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'An **eigenvector** is a nonzero $\\mathbf v$ with $A\\mathbf v = \\lambda\\mathbf v$. The number $\\lambda$ is its **eigenvalue**.',
            'The **determinant** $ad - bc$ is the factor by which $A$ multiplies areas, negative when $A$ flips the plane.',
            'Eigenvalues solve $\\det(A - \\lambda I) = \\lambda^2 - (\\operatorname{tr} A)\\lambda + \\det A = 0$.',
            'Each eigenvalue gives a line of eigenvectors, from $(A - \\lambda I)\\mathbf v = \\mathbf 0$. A real matrix can have complex eigenvalues.'
          ]
        },
        say: ['To recap.', 'An eigenvector is a nonzero vector that a matrix only stretches, and the stretch factor is its eigenvalue.', 'The determinant, a d minus b c, is the factor by which the matrix multiplies every area, with a minus sign when it flips the plane over.', 'The eigenvalues are the roots of the characteristic equation: lambda squared, minus the trace times lambda, plus the determinant.', 'Each eigenvalue gives a line of eigenvectors, and a real matrix can have complex eigenvalues. In Lesson M3.6 we meet the matrices whose eigenvalues are always real.']
      }
    ],
    explore: [
      {
        sim: 'matrix2', title: 'Hunting for eigenvectors',
        config: { kind: 'symmetric', a: 2, b: 1, d: 2, showEig: false },
        intro: 'The matrix $A$ acts on a unit vector $\\mathbf v$, the probe, which turns on its own until you drag it. The purple curve is the image of the unit circle, and the gold arrow is $A\\mathbf v$. When **Show eigenvectors** is on, the eigenvector directions appear as teal and coral lines, with dots where $A$ sends their unit vectors. The entry sliders run from $-2$ to $2$.',
        tasks: [
          'Cover the eigenvalue readouts with your hand, leave **Show eigenvectors** off, and watch the probe turn. Note the directions where the gold arrow lines up with $\\mathbf v$, and estimate the stretch factors there. Then switch the eigenvectors on and compare with $\\lambda_1$ and $\\lambda_2$.',
          'Switch to **General** and set $A_{11} = 2$, $A_{12} = 0.5$, $A_{21} = 1$, $A_{22} = 1.5$: half of the lecture matrix. Predict the eigenvalues and the eigenvector directions before you look, then check.',
          'Choose the example **One negative eigenvalue**. Predict what $A$ does to a vector along the matching eigenvector line, then aim the probe along it and look at the gold arrow.',
          'Choose **General: shear**. How many eigenvector directions can you find? Compare the trace and determinant readouts with the eigenvalue shown.',
          'Choose **General: rotation by 90°** and read the eigenvalues. Then slowly raise $A_{12}$ from $-1$ toward $1$. At what value do real eigenvectors appear, and how does the determinant readout explain it?'
        ]
      },
      {
        sim: 'm3Map', title: 'The determinant as an area',
        config: { mode: 'single', preset: 'general' },
        intro: 'The purple square is the image of the unit square, so its area is $|\\det A|$. Set the entries with the sliders or choose a matrix from the list, and press **Play the map** to watch the area change.',
        tasks: [
          'Predict $\\det A$ for **Stretch** from the picture alone, then read it from the panel.',
          'Choose **Reflect**. The area does not change, but the determinant is $-1$. What does the letter tell you about the sign?',
          'Use the sliders to make the two columns point along the same line. Read the determinant, and find a nonzero vector that this matrix sends to zero.'
        ]
      }
    ],
    examples: [
      {
        title: 'A full eigen-analysis',
        prompt: 'Find the eigenvalues and eigenvectors of $A = \\begin{pmatrix} 3 & 5 \\\\ 1 & -1 \\end{pmatrix}$, and check each pair.',
        steps: [
          '**Trace and determinant.** $\\operatorname{tr} A = 3 + (-1) = 2$ and $\\det A = 3\\cdot(-1) - 5\\cdot 1 = -8$.',
          '**Characteristic equation.** $\\lambda^2 - 2\\lambda - 8 = 0$, which factors as $(\\lambda - 4)(\\lambda + 2) = 0$. So $\\lambda = 4$ or $\\lambda = -2$.',
          '**Eigenvector for 4.** $A - 4I = \\begin{pmatrix} -1 & 5 \\\\ 1 & -5 \\end{pmatrix}$. The first row gives $-v_1 + 5v_2 = 0$, so $v_1 = 5v_2$. Taking $v_2 = 1$ gives $\\mathbf v = (5, 1)$.',
          '**Check it.** $A(5, 1) = (15 + 5,\\ 5 - 1) = (20, 4) = 4\\,(5, 1)$.',
          '**Eigenvector for −2.** $A + 2I = \\begin{pmatrix} 5 & 5 \\\\ 1 & 1 \\end{pmatrix}$. The first row gives $5v_1 + 5v_2 = 0$, so $v_2 = -v_1$, and $\\mathbf v = (1, -1)$.',
          '**Check it.** $A(1, -1) = (3 - 5,\\ 1 + 1) = (-2, 2) = -2\\,(1, -1)$. A negative eigenvalue flips vectors on its line, and here it also doubles them.',
          '**Check the eigenvalues.** $4 + (-2) = 2$, the trace, and $4\\cdot(-2) = -8$, the determinant.'
        ],
        takeaway: 'Trace and determinant give the characteristic equation at once. For each eigenvalue, one row of $A - \\lambda I$ is enough to find the eigenvector line, because the other row repeats it.'
      },
      {
        title: 'Eigenvectors make powers easy',
        prompt: 'Using the lecture matrix $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$, with eigenvectors $(1, 1)$ for $5$ and $(1, -2)$ for $2$, compute $A^5\\mathbf w$ for $\\mathbf w = (1, 4)$ without multiplying five matrices.',
        steps: [
          '**Write w in the eigenvectors.** Look for $c_1, c_2$ with $c_1(1, 1) + c_2(1, -2) = (1, 4)$, that is $c_1 + c_2 = 1$ and $c_1 - 2c_2 = 4$.',
          '**Solve.** Subtracting the second equation from the first gives $3c_2 = -3$, so $c_2 = -1$ and $c_1 = 2$. Check: $2(1, 1) - (1, -2) = (1, 4)$.',
          '**Apply A once.** Each eigenvector is only stretched: $A\\mathbf w = 2\\cdot 5\\,(1, 1) - 1\\cdot 2\\,(1, -2)$.',
          '**Apply A five times.** Each application multiplies again: $A^5\\mathbf w = 2\\cdot 5^5\\,(1, 1) - 2^5\\,(1, -2) = 6250\\,(1, 1) - 32\\,(1, -2)$.',
          '**Add.** $A^5\\mathbf w = (6250 - 32,\\ 6250 + 64) = (6218,\\ 6314)$.',
          '**Interpret.** The eigenvalue 5 dominates: after a few steps, $A^n\\mathbf w$ points almost exactly along $(1, 1)$.'
        ],
        takeaway: 'In a basis of eigenvectors, a matrix acts on each component by multiplication. Powers of the matrix become powers of numbers. Quantum mechanics uses exactly this idea for time evolution.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Spot the eigenvectors', prompt: 'Which of these are eigenvectors of $A = \\begin{pmatrix} 3 & 0 \\\\ 0 & -2 \\end{pmatrix}$? Select all that apply.', choices: ['$(1, 0)$', '$(0, 5)$', '$(1, 1)$', '$(-2, 0)$', '$(0, 0)$'], answer: [0, 1, 3], hints: ['Apply $A$ and see whether the result is a multiple of the vector you started with. Remember the definition requires a nonzero vector.'], solution: '$A(1, 0) = (3, 0) = 3\\,(1, 0)$; $A(0, 5) = (0, -10) = -2\\,(0, 5)$; $A(-2, 0) = (-6, 0) = 3\\,(-2, 0)$. But $A(1, 1) = (3, -2)$ is not a multiple of $(1, 1)$. The zero vector satisfies $A\\mathbf 0 = \\lambda\\mathbf 0$ for every $\\lambda$, which is why it is excluded by definition.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A determinant', prompt: 'Compute $\\det\\begin{pmatrix} 5 & 2 \\\\ 3 & 4 \\end{pmatrix}$.', answer: 14, tolAbs: 1e-9, hints: ['$\\det = ad - bc$.'], solution: '$5\\cdot 4 - 2\\cdot 3 = 20 - 6 = 14$. This matrix multiplies every area by 14.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'An eigenvalue from a vector', prompt: 'The vector $(1, 2)$ is an eigenvector of $A = \\begin{pmatrix} 1 & 2 \\\\ 4 & 3 \\end{pmatrix}$. What is its eigenvalue?', answer: 5, tolAbs: 1e-9, hints: ['Compute $A(1, 2)$ and compare it with $(1, 2)$.'], solution: '$A(1, 2) = (1 + 4,\\ 4 + 6) = (5, 10) = 5\\,(1, 2)$, so the eigenvalue is $5$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'Eigenvalues', prompt: 'Find the larger eigenvalue of $\\begin{pmatrix} 2 & 3 \\\\ 3 & 2 \\end{pmatrix}$.', answer: 5, tolAbs: 1e-9, hints: ['Trace $4$, determinant $4 - 9 = -5$.', 'Solve $\\lambda^2 - 4\\lambda - 5 = 0$.'], solution: 'The characteristic equation is $\\lambda^2 - 4\\lambda - 5 = (\\lambda - 5)(\\lambda + 1) = 0$, so the eigenvalues are $5$ and $-1$. Check: they add to the trace $4$ and multiply to the determinant $-5$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'An eigenvector', prompt: 'The matrix $A = \\begin{pmatrix} 5 & -2 \\\\ 1 & 2 \\end{pmatrix}$ has eigenvalues $3$ and $4$. Write the eigenvector for $\\lambda = 4$ in the form $(1, y)$ and enter $y$.', answer: 0.5, tolAbs: 1e-9, hints: ['$A - 4I = \\begin{pmatrix} 1 & -2 \\\\ 1 & -2 \\end{pmatrix}$.', 'The rows say $v_1 - 2v_2 = 0$.'], solution: 'From $A - 4I$, the condition is $v_1 - 2v_2 = 0$, so $v_2 = v_1/2$ and the eigenvector is $(1, 0.5)$, or equally $(2, 1)$. Check: $A(2, 1) = (10 - 2,\\ 2 + 2) = (8, 4) = 4\\,(2, 1)$.' },
      { id: 'p6', level: 2, type: 'choice', tag: 'Trace and determinant', prompt: 'A $2\\times 2$ matrix has eigenvalues $3$ and $-2$. What are its trace and determinant?', choices: ['trace $1$, determinant $-6$', 'trace $5$, determinant $6$', 'trace $-1$, determinant $-6$', 'trace $1$, determinant $6$'], answer: 0, why: ['Correct: $3 + (-2) = 1$ and $3\\cdot(-2) = -6$.', 'That uses the sizes of the eigenvalues and ignores the sign of $-2$.', 'Check the sum: $3 + (-2) = 1$.', 'Check the product: $3\\cdot(-2) = -6$.'], hints: ['The eigenvalues add to the trace and multiply to the determinant.'], solution: 'The characteristic polynomial is $(\\lambda - 3)(\\lambda + 2) = \\lambda^2 - \\lambda - 6$. Matching it with $\\lambda^2 - (\\operatorname{tr}A)\\lambda + \\det A$ gives trace $1$ and determinant $-6$.' },
      { id: 'p7', level: 2, type: 'complex', tag: 'Complex eigenvalues', prompt: 'Find the eigenvalues of $\\begin{pmatrix} 1 & -2 \\\\ 2 & 1 \\end{pmatrix}$. Enter the one with positive imaginary part as $a + bi$.', answer: '1+2i', hints: ['Trace $2$, determinant $1 + 4 = 5$.', 'Solve $\\lambda^2 - 2\\lambda + 5 = 0$ with the quadratic formula; the square root of a negative number needs $i$.'], solution: '$\\lambda = \\dfrac{2 \\pm \\sqrt{4 - 20}}{2} = \\dfrac{2 \\pm 4i}{2} = 1 \\pm 2i$. The matrix turns every vector and stretches it by $\\sqrt 5 = |1 + 2i|$, so no real direction keeps its line.' },
      { id: 'p8', level: 3, type: 'open', tag: 'A flattening matrix', prompt: 'The matrix $A = \\begin{pmatrix} 3 & -6 \\\\ 1 & -2 \\end{pmatrix}$ has determinant zero. Find a nonzero vector that $A$ sends to zero. Then find both eigenvalues of $A$ and an eigenvector for each, and describe in words what $A$ does to the plane.', hints: ['Compare the two columns: the second is a multiple of the first. Which combination of the columns is zero?', 'The trace is $1$ and the determinant is $0$, so the characteristic equation is $\\lambda^2 - \\lambda = 0$.', 'The two eigenvector lines form a basis. Write any vector as a combination of the two eigenvectors and apply $A$ to each piece.'], solution: 'The columns are $(3, 1)$ and $(-6, -2) = -2\\,(3, 1)$, so $A(2, 1) = 2\\,(3, 1) + (-6, -2) = (0, 0)$: the vector $(2, 1)$ is crushed.\n\nThe trace is $3 + (-2) = 1$ and the determinant is $3\\cdot(-2) - (-6)\\cdot 1 = 0$, so the characteristic equation is $\\lambda^2 - \\lambda = \\lambda(\\lambda - 1) = 0$, and the eigenvalues are $0$ and $1$. For $\\lambda = 0$ the eigenvectors satisfy $A\\mathbf v = 0\\,\\mathbf v = \\mathbf 0$: they are the crushed vectors, the multiples of $(2, 1)$. For $\\lambda = 1$, the first row of $A - I = \\begin{pmatrix} 2 & -6 \\\\ 1 & -3 \\end{pmatrix}$ gives $2v_1 - 6v_2 = 0$, so $v_1 = 3v_2$ and $\\mathbf v = (3, 1)$. Check: $A(3, 1) = (9 - 6,\\ 3 - 2) = (3, 1)$.\n\nIn words: the two eigenvector lines form a basis, so any vector splits as $a\\,(3, 1) + b\\,(2, 1)$, and $A$ keeps the first piece and crushes the second. The whole plane lands on the line through $(3, 1)$, each point sliding along the direction $(2, 1)$, like a shadow cast at a slant. The pattern is general: a zero determinant turns the characteristic equation into $\\lambda^2 - (\\operatorname{tr}A)\\,\\lambda = 0$, so $0$ is always an eigenvalue, and its eigenvectors are the vectors the matrix crushes.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'A fifth power', prompt: 'The matrix $A = \\begin{pmatrix} 3 & 1 \\\\ 1 & 3 \\end{pmatrix}$ has eigenvectors $(1, 1)$ and $(1, -1)$. Find the entry in row 1, column 1 of $A^5$.', answer: 528, tolAbs: 1e-6, hints: ['Find the two eigenvalues by applying $A$ to each eigenvector.', 'Write $\\mathbf e_1 = (1, 0) = \\tfrac12(1, 1) + \\tfrac12(1, -1)$. The first column of $A^5$ is $A^5\\mathbf e_1$.'], solution: '$A(1, 1) = (4, 4)$ and $A(1, -1) = (2, -2)$, so the eigenvalues are $4$ and $2$. Since $\\mathbf e_1 = \\tfrac12(1, 1) + \\tfrac12(1, -1)$, the first column of $A^5$ is $A^5\\mathbf e_1 = \\tfrac12\\cdot 4^5(1, 1) + \\tfrac12\\cdot 2^5(1, -1) = (512 + 16,\\ 512 - 16) = (528, 496)$. The requested entry is $528$. Multiplying five matrices directly gives the same, with far more arithmetic.' }
    ],
    keyIdeas: [
      'An eigenvector of $A$ is a nonzero vector that $A$ only stretches: $A\\mathbf v = \\lambda\\mathbf v$. The stretch factor $\\lambda$ is its eigenvalue, and every nonzero multiple of an eigenvector is one too.',
      'The determinant $ad - bc$ is the factor by which a $2\\times 2$ matrix multiplies areas, with a minus sign when the matrix flips the plane over. It is zero exactly when the matrix flattens the plane and crushes some nonzero vector.',
      'The eigenvalues solve the characteristic equation $\\det(A - \\lambda I) = \\lambda^2 - (\\operatorname{tr}A)\\lambda + \\det A = 0$. They add to the trace and multiply to the determinant.',
      'For each eigenvalue, $(A - \\lambda I)\\mathbf v = \\mathbf 0$ gives a line of eigenvectors. A real matrix such as a rotation can have complex eigenvalues and eigenvectors.'
    ],
    equations: [
      { label: 'Eigenvalue equation', tex: 'A\\mathbf v = \\lambda\\mathbf v, \\qquad \\mathbf v \\ne \\mathbf 0' },
      { label: 'Determinant', tex: '\\det\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc' },
      { label: 'Characteristic equation', tex: '\\det(A - \\lambda I) = \\lambda^2 - (\\operatorname{tr}A)\\,\\lambda + \\det A = 0' },
      { label: 'Checks', tex: '\\lambda_1 + \\lambda_2 = \\operatorname{tr}A, \\qquad \\lambda_1\\lambda_2 = \\det A' }
    ],
    terms: [
      { term: 'Eigenvector', def: 'A nonzero vector $\\mathbf v$ with $A\\mathbf v = \\lambda\\mathbf v$: the matrix only stretches it.' },
      { term: 'Eigenvalue', def: 'The stretch factor $\\lambda$ that goes with an eigenvector. It can be negative, zero, or complex.' },
      { term: 'Determinant', def: 'The number $ad - bc$ for a $2\\times 2$ matrix: the factor by which it multiplies areas, negative if it flips the plane.' },
      { term: 'Trace', def: 'The sum of the diagonal entries, $\\operatorname{tr}A = a + d$. It equals the sum of the eigenvalues.' },
      { term: 'Characteristic equation', def: 'The equation $\\det(A - \\lambda I) = 0$, whose roots are the eigenvalues.' }
    ],
    further: ['Lesson M3.6 shows that Hermitian matrices always have real eigenvalues and perpendicular eigenvectors. Lesson M4.4 meets an eigenvalue problem for functions instead of vectors.']
  });

  // =====================================================================================
  // M3.6  Hermitian matrices
  // =====================================================================================
  QM.lesson({
    id: 'm3l6',
    title: 'Hermitian matrices',
    hook: 'The matrices that describe measurable quantities. Their eigenvalues are always real, their eigenvectors are perpendicular, and each one can be rebuilt from its eigenvalues and eigenvectors.',
    objectives: [
      'Compute the conjugate transpose $A^\\dagger$ of a matrix, and decide whether a matrix is Hermitian.',
      'Prove that a Hermitian matrix has real eigenvalues, and that its eigenvectors for different eigenvalues are orthogonal.',
      'Diagonalize a $2\\times 2$ Hermitian matrix and write it as $\\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M3.6', title: 'Hermitian matrices', sub: 'Real eigenvalues and perpendicular eigenvectors' },
        say: ['This lesson completes the unit, and it is the one quantum mechanics leans on most.', 'Measurable quantities, such as energy, are described by a special kind of matrix, called Hermitian, after the mathematician Charles Hermite.', 'We will see what makes a matrix Hermitian, and prove the two facts that make such matrices right for the job.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The conjugate transpose, $A^\\dagger$', 'Hermitian matrices: $H = H^\\dagger$', 'Proof 1: the eigenvalues are real', 'Proof 2: eigenvectors with different eigenvalues are orthogonal', 'Rebuilding a matrix from its eigenvectors'] },
        say: ['Here is the plan.', 'First, the conjugate transpose, called the dagger.', 'Then Hermitian matrices, which equal their own dagger.', 'Then the first proof: their eigenvalues are real.', 'Then the second: their eigenvectors for different eigenvalues are orthogonal.', 'Finally, we rebuild a Hermitian matrix from its eigenvalues and eigenvectors.'],
        hold: 1
      },
      {
        section: 'The dagger',
        show: {
          type: 'eq', title: 'The conjugate transpose', size: 'sm',
          lines: [
            { tex: 'A = \\begin{pmatrix} 1 & 2 + i \\\\ 3i & 4 \\end{pmatrix}', at: 0 },
            { tex: '\\text{conjugate every entry:} \\quad \\begin{pmatrix} 1 & 2 - i \\\\ -3i & 4 \\end{pmatrix}', at: 1 },
            { tex: '\\text{then transpose:} \\quad A^\\dagger = \\begin{pmatrix} 1 & -3i \\\\ 2 - i & 4 \\end{pmatrix}', box: true, at: 2 },
            { tex: '(A^\\dagger)_{ij} = (A_{ji})^*', note: 'read: A dagger', at: 3 }
          ]
        },
        say: ['Take this matrix. Lesson M3.4 swapped rows and columns to form the transpose. For complex matrices we also conjugate.', 'First conjugate every entry: two plus i becomes two minus i, and three i becomes minus three i.', 'Then transpose, so the first row becomes the first column. The result is the conjugate transpose, written with a small dagger, and read A dagger.', 'Entry by entry, A dagger holds the conjugate of A sub j i where A holds A sub i j.']
      },
      {
        show: {
          type: 'eq', title: 'Kets, bras, and brackets', size: 'sm',
          lines: [
            { tex: '\\mathbf v = \\begin{pmatrix} 1 + i \\\\ 2 \\end{pmatrix} \\quad\\Rightarrow\\quad \\mathbf v^\\dagger = \\begin{pmatrix} 1 - i & 2 \\end{pmatrix}', note: 'a column becomes a conjugated row', at: 0 },
            { tex: '\\mathbf u^\\dagger\\mathbf v = \\begin{pmatrix} u_1^* & u_2^* \\end{pmatrix}\\begin{pmatrix} v_1 \\\\ v_2 \\end{pmatrix} = u_1^*v_1 + u_2^*v_2 = \\braket{u}{v}', box: true, note: 'row times column', at: 1 },
            { tex: '\\ket{v} = \\mathbf v, \\qquad \\bra{v} = \\mathbf v^\\dagger', note: 'a ket is a column; a bra is its dagger', at: 2 },
            { tex: '\\bra{u}\\,\\ket{v} = \\braket{u}{v}', note: 'bra and ket make a bracket', at: 3 }
          ]
        },
        say: ['The dagger works on vectors too: a column becomes a row, with every entry conjugated.', 'Multiply the row u dagger by the column v, row times column. The result is u sub one star v sub one, plus u sub two star v sub two: the inner product from Lesson M3.3.', 'Dirac named the two halves. A column vector, written between a bar and an angle bracket, is a ket. Its dagger, the row, is a bra.', 'A bra next to a ket makes a bracket, the inner product. The names are a pun, and they stuck.']
      },
      {
        section: 'Hermitian matrices',
        show: {
          type: 'eq', title: 'Hermitian matrices', size: 'sm',
          lines: [
            { tex: 'H = H^\\dagger', box: true, note: 'equal to its own conjugate transpose', at: 0 },
            { tex: 'H = \\begin{pmatrix} a & b \\\\ b^* & d \\end{pmatrix}, \\qquad a,\\ d \\text{ real}', note: 'real diagonal; mirror entries are conjugates', at: 1 },
            { tex: '\\begin{pmatrix} 2 & 1 - i \\\\ 1 + i & 3 \\end{pmatrix}, \\qquad \\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix}', note: 'two examples', at: 2 },
            { tex: '\\begin{pmatrix} 1 & 4 \\\\ 4 & 2 \\end{pmatrix}', note: 'real and symmetric: Hermitian too', at: 3 }
          ]
        },
        say: ['A matrix that equals its own conjugate transpose is called Hermitian. We will usually call it H.', 'In a two by two Hermitian matrix, each diagonal entry equals its own conjugate, so it is real, and the two off-diagonal entries are conjugates of each other.', 'Here are two examples. In each, the diagonal is real, and the entry below the diagonal is the conjugate of the one above.', 'A real symmetric matrix is Hermitian too, since conjugating a real number changes nothing.'],
        ask: { q: 'Which matrix is Hermitian?', choices: ['$\\begin{pmatrix} 0 & 1 + i \\\\ 1 + i & 5 \\end{pmatrix}$', '$\\begin{pmatrix} 0 & 1 + i \\\\ 1 - i & 5 \\end{pmatrix}$', '$\\begin{pmatrix} 2i & 1 \\\\ 1 & 5 \\end{pmatrix}$', '$\\begin{pmatrix} 0 & 1 - i \\\\ -1 - i & 5 \\end{pmatrix}$'], answer: 1, explain: 'The diagonal must be real and the entry below the diagonal must be the conjugate of the one above. The first matrix is symmetric, but $1 + i$ is not the conjugate of $1 + i$. The third has an imaginary diagonal entry. In the fourth, the conjugate of $1 - i$ is $1 + i$, not $-1 - i$.' }
      },
      {
        section: 'Moving H across the bracket',
        show: {
          type: 'eq', title: 'A Hermitian matrix can switch sides', size: 'xs',
          lines: [
            { tex: 'H\\mathbf v = \\begin{pmatrix} a\\,v_1 + b\\,v_2 \\\\ b^*v_1 + d\\,v_2 \\end{pmatrix}', at: 1 },
            { tex: '\\braket{u}{Hv} = a\\,u_1^*v_1 + b\\,u_1^*v_2 + b^*\\,u_2^*v_1 + d\\,u_2^*v_2', note: 'one term per entry of $H$', at: 2 },
            { tex: '\\braket{Hu}{v} = (a\\,u_1 + b\\,u_2)^*\\,v_1 + (b^*u_1 + d\\,u_2)^*\\,v_2', note: 'conjugate the components of $H\\mathbf u$', at: 3 },
            { tex: '= a\\,u_1^*v_1 + b^*\\,u_2^*v_1 + b\\,u_1^*v_2 + d\\,u_2^*v_2', note: '$a$ and $d$ are real; $(b^*)^* = b$', at: 3 },
            { tex: '\\braket{u}{Hv} = \\braket{Hu}{v}', box: true, at: 4 }
          ]
        },
        say: ['Everything that follows rests on one property: a Hermitian matrix can move from one side of the inner product to the other.', 'Write H with real diagonal entries a and d, and the conjugate pair b and b star, and apply it to v.', 'The inner product of u with H v has four terms, one for each entry of H.', 'Now put H on the left. Conjugating H u uses two facts: a and d are real, and the conjugate of b star is b. The same four terms appear, in a different order.', 'So the bracket of u with H v equals the bracket of H u with v. The same bookkeeping works for Hermitian matrices of any size.'],
        hold: 1
      },
      {
        section: 'Proof 1: real eigenvalues',
        show: {
          type: 'eq', title: 'The eigenvalues are real', size: 'sm',
          lines: [
            { tex: 'H\\mathbf v = \\lambda\\mathbf v, \\qquad \\mathbf v \\ne \\mathbf 0', at: 1 },
            { tex: '\\braket{v}{Hv} = \\braket{v}{\\lambda v} = \\lambda\\,\\braket{v}{v}', note: 'out of the second slot, unchanged', at: 2 },
            { tex: '\\braket{Hv}{v} = \\braket{\\lambda v}{v} = \\lambda^*\\braket{v}{v}', note: 'out of the first slot, conjugated', at: 3 },
            { tex: '\\lambda\\,\\braket{v}{v} = \\lambda^*\\braket{v}{v}', note: '$H$ is Hermitian, so the brackets are equal', at: 4 },
            { tex: '\\braket{v}{v} > 0 \\;\\Rightarrow\\; \\lambda = \\lambda^* \\;\\Rightarrow\\; \\lambda \\text{ is real}', box: true, at: 5 }
          ]
        },
        say: ['Now the first proof: every eigenvalue of a Hermitian matrix is real.', 'Let v be an eigenvector, so H v equals lambda v, with v not zero.', 'In the bracket of v with H v, lambda sits in the second slot, so it comes out unchanged: lambda times the bracket of v with itself.', 'In the bracket of H v with v, lambda sits in the first slot, so it comes out conjugated, as in Lesson M3.3: lambda star times the same bracket.', 'Because H is Hermitian, the two brackets are equal. So lambda times the squared length of v equals lambda star times it.', 'The squared length is positive, so divide by it: lambda equals its own conjugate. In words: the eigenvalue is a real number.'],
        hold: 1.5
      },
      {
        section: 'Proof 2: orthogonal eigenvectors',
        show: {
          type: 'eq', title: 'Different eigenvalues, orthogonal eigenvectors', size: 'sm',
          lines: [
            { tex: 'H\\mathbf u = \\mu\\,\\mathbf u, \\qquad H\\mathbf v = \\lambda\\,\\mathbf v, \\qquad \\mu \\ne \\lambda', note: 'both real, by proof 1', at: 1 },
            { tex: '\\braket{u}{Hv} = \\lambda\\,\\braket{u}{v}', at: 2 },
            { tex: '\\braket{Hu}{v} = \\mu^*\\braket{u}{v} = \\mu\\,\\braket{u}{v}', note: '$\\mu$ is real', at: 3 },
            { tex: '(\\lambda - \\mu)\\,\\braket{u}{v} = 0 \\;\\Rightarrow\\; \\braket{u}{v} = 0', box: true, note: 'subtract; then divide by $\\lambda - \\mu \\ne 0$', at: 4 }
          ]
        },
        say: ['The second proof: eigenvectors with different eigenvalues are orthogonal.', 'Take u with eigenvalue mu, the Greek letter m, and v with eigenvalue lambda, where mu and lambda differ. By the first proof, both are real.', 'The bracket of u with H v is lambda times the bracket of u with v.', 'The bracket of H u with v is mu star times the same bracket, which is mu times it, since mu is real.', 'H is Hermitian, so the two are equal: lambda minus mu, times the bracket of u with v, is zero.', 'Lambda minus mu is not zero, so the bracket is. In words: the eigenvectors are orthogonal.'],
        hold: 1.5
      },
      {
        section: 'An example',
        show: {
          type: 'eq', title: 'A Hermitian matrix with complex entries', size: 'sm',
          lines: [
            { tex: 'H = \\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix}', at: 0 },
            { tex: '\\det(H - \\lambda I) = (1 - \\lambda)^2 - (2i)(-2i) = (1 - \\lambda)^2 - 4', note: '$(2i)(-2i) = -4i^2 = 4$', at: 1 },
            { tex: '(1 - \\lambda)^2 = 4 \\;\\Rightarrow\\; \\lambda = 3 \\ \\text{ or } \\ \\lambda = -1', box: true, note: 'real, as promised', at: 2 }
          ]
        },
        say: ['Here is an example with complex entries.', 'Its characteristic polynomial is one minus lambda, squared, minus two i times minus two i. That product is minus four i squared, which is plus four.', 'So one minus lambda, squared, equals four, and one minus lambda is two or minus two. The eigenvalues are minus one and three: real, as promised.']
      },
      {
        show: {
          type: 'eq', title: 'Its eigenvectors are orthogonal', size: 'sm',
          lines: [
            { tex: '\\lambda = 3: \\quad -2v_1 + 2i\\,v_2 = 0', note: 'first row of $H - 3I$', at: 0 },
            { tex: 'v_1 = i\\,v_2 \\;\\Rightarrow\\; \\mathbf e_1 = \\tfrac{1}{\\sqrt 2}\\,(i,\\ 1)', at: 1 },
            { tex: '\\lambda = -1: \\quad 2v_1 + 2i\\,v_2 = 0 \\;\\Rightarrow\\; v_1 = -i\\,v_2', note: 'first row of $H + I$', at: 2 },
            { tex: '\\mathbf e_2 = \\tfrac{1}{\\sqrt 2}\\,(-i,\\ 1)', at: 3 },
            { tex: '\\braket{e_1}{e_2} = \\tfrac12\\big((-i)(-i) + 1\\cdot 1\\big) = \\tfrac12\\,(i^2 + 1) = 0', box: true, note: 'conjugate the components of $\\mathbf e_1$', at: 4 }
          ]
        },
        say: ['For lambda equals three, the first row of H minus three I says minus two v sub one plus two i v sub two is zero.', 'So v sub one is i times v sub two. Normalized, e sub one is one over root two times i, one.', 'For lambda equals minus one, the first row says two v sub one plus two i v sub two is zero, so v sub one is minus i times v sub two.', 'Normalized, e sub two is one over root two times minus i, one.', 'Check orthogonality, conjugating e sub one: one half times minus i times minus i, plus one. That is one half times i squared plus one, which is zero.']
      },
      {
        section: 'Rebuilding H',
        show: {
          type: 'canvas', title: 'Split, stretch, add',
          draw(g, s) {
            const c = g.c, H = [[2, 1], [1, 2]];
            const F = g.frame(80, 145, 500, 500, [-1, 5], [-1.2, 4.8]);
            vgrid(g, F, { labels: false, alpha: 0.5 });
            g.ctx.save(); F.clip(g.ctx);
            g.line(F.X(-1), F.Y(-1), F.X(5), F.Y(5), { color: c.teal, width: 2, alpha: 0.55 });
            g.line(F.X(-1), F.Y(1), F.X(4.8), F.Y(-4.8), { color: c.coral, width: 2, alpha: 0.55 });
            g.ctx.restore();
            g.tex('ae1', '\\mathbf e_1:\\ \\lambda = 3', F.X(4.3) - 70, F.Y(4.3) - 6, { size: 22, color: c.teal });
            g.tex('ae2', '\\mathbf e_2:\\ \\lambda = 1', F.X(1.2) + 66, F.Y(-1.0), { size: 22, color: c.coral });
            const v = [2, 0.5], p1 = [1.25, 1.25], p2 = [0.75, -0.75], q1 = [3.75, 3.75], Hv = ap(H, v);
            const a1 = g.alpha(s, 1), k2 = ramp(s, 2, 1.6, 0.3), k3 = ramp(s, 3, 1.4, 0.3);
            if (a1 > 0) {
              g.line(F.X(v[0]), F.Y(v[1]), F.X(p1[0]), F.Y(p1[1]), { color: c.fg3, width: 1.4, alpha: a1 });
              g.line(F.X(v[0]), F.Y(v[1]), F.X(p2[0]), F.Y(p2[1]), { color: c.fg3, width: 1.4, alpha: a1 });
              const t = 1 + 2 * k2;
              g.line(F.X(0), F.Y(0), F.X(p1[0] * t), F.Y(p1[1] * t), { color: c.teal, width: 10, alpha: 0.75 * a1 });
              g.line(F.X(0), F.Y(0), F.X(p2[0]), F.Y(p2[1]), { color: c.coral, width: 10, alpha: 0.75 * a1 });
            }
            if (k3 > 0) {
              const o = [q1[0] * k3, q1[1] * k3];
              g.line(F.X(o[0]), F.Y(o[1]), F.X(o[0] + p2[0]), F.Y(o[1] + p2[1]), { color: c.coral, width: 10, alpha: 0.75 });
              const kg = g.ease((k3 - 0.8) * 5);
              if (kg > 0) { arw(g, F, [0, 0], Hv, c.gold, { width: 5, alpha: kg }); g.tex('thv', 'H\\mathbf v', F.X(Hv[0]) + 34, F.Y(Hv[1]) + 4, { size: 28, color: c.gold, alpha: kg }); }
            }
            arw(g, F, [0, 0], v, c.purple, { width: 5 });
            g.tex('tv', '\\mathbf v', F.X(v[0]) + 22, F.Y(v[1]) + 14, { size: 28, color: c.purple });
            const at = [0, 1, 2, 3, 4], X0 = 640;
            g.tex('r0', 'H = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}, \\quad \\lambda_1 = 3,\\ \\lambda_2 = 1', X0, 210, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 0) });
            g.tex('r1', '\\text{split:} \\quad \\mathbf v = c_1\\mathbf e_1 + c_2\\mathbf e_2, \\quad c_n = \\braket{e_n}{v}', X0, 305, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 1) });
            g.tex('r2', '\\text{stretch:} \\quad \\lambda_1 c_1\\mathbf e_1 \\ \\text{ and } \\ \\lambda_2 c_2\\mathbf e_2', X0, 390, { size: 28, anchor: 'w', alpha: lineA(g, s, at, 2) });
            g.tex('r3', '\\text{add:} \\quad H\\mathbf v = \\lambda_1 c_1\\mathbf e_1 + \\lambda_2 c_2\\mathbf e_2 = (4.5,\\ 3)', X0, 475, { size: 28, anchor: 'w', color: c.gold, alpha: lineA(g, s, at, 3) });
            g.tex('r4', '\\text{in the basis } \\mathbf e_1, \\mathbf e_2: \\quad \\begin{pmatrix} 3 & 0 \\\\ 0 & 1 \\end{pmatrix}', X0, 580, { size: 28, anchor: 'w', alpha: g.alpha(s, 4) });
          }
        },
        say: ['Together, the two proofs say that when the eigenvalues are all different, the normalized eigenvectors form an orthonormal basis. Here is a real example we can draw, with eigenvalues three and one.', 'To apply H to a vector v, first split v along the eigenvectors. The components are inner products, as in Lesson M3.3.', 'Then stretch each piece by its own eigenvalue. The teal piece triples, and the coral piece stays the same.', 'Then add the stretched pieces. The gold result is H v, the same vector that direct multiplication gives: four and a half, three.', 'In words: in the basis of its eigenvectors, a Hermitian matrix only stretches. Written in that basis, it is diagonal, with its eigenvalues on the diagonal.'],
        hold: 1
      },
      {
        section: 'The spectral decomposition',
        show: {
          type: 'eq', title: 'The spectral decomposition', size: 'sm',
          lines: [
            { tex: '\\ket{e}\\bra{e} = \\mathbf e\\,\\mathbf e^\\dagger', note: 'a column times a row: a matrix, the outer product', at: 1 },
            { tex: '\\ket{e}\\bra{e}\\,\\ket{v} = \\ket{e}\\,\\braket{e}{v}', note: 'it keeps only the piece of $\\mathbf v$ along $\\mathbf e$', at: 2 },
            { tex: 'H\\ket{v} = \\lambda_1\\ket{e_1}\\braket{e_1}{v} + \\lambda_2\\ket{e_2}\\braket{e_2}{v}', note: 'split, stretch, add', at: 3 },
            { tex: 'H = \\lambda_1\\ket{e_1}\\bra{e_1} + \\lambda_2\\ket{e_2}\\bra{e_2} = \\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}', box: true, at: 4 },
            { tex: '\\text{repeated eigenvalues: orthonormal eigenvectors still exist}', note: 'the spectral theorem, taken on trust here', at: 5 }
          ]
        },
        say: ['The recipe of split, stretch, and add fits in one formula, using one new product.', 'A ket times a bra, a column times a row, is a matrix, called an outer product.', 'Applied to v, the outer product of e with itself gives e times the bracket of e with v: it keeps only the piece of v along e.', 'So H v is lambda one times e one times its component, plus lambda two times e two times its component.', 'That holds for every v, so H itself is the sum of each eigenvalue times its outer product: the spectral decomposition.', 'When eigenvalues repeat, the second proof says nothing, yet orthonormal eigenvectors can still be chosen, for Hermitian matrices of any size. This is the spectral theorem, and we take that general case on trust.']
      },
      {
        show: {
          type: 'eq', title: 'Rebuilding the complex example', size: 'sm',
          lines: [
            { tex: '\\ket{e_1}\\bra{e_1} = \\tfrac12\\begin{pmatrix} i \\\\ 1 \\end{pmatrix}\\begin{pmatrix} -i & 1 \\end{pmatrix} = \\tfrac12\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix}', note: 'entry $(j, k)$: entry $j$ of the column times entry $k$ of the row', at: 1 },
            { tex: '\\ket{e_2}\\bra{e_2} = \\tfrac12\\begin{pmatrix} -i \\\\ 1 \\end{pmatrix}\\begin{pmatrix} i & 1 \\end{pmatrix} = \\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix}', at: 2 },
            { tex: '3\\cdot\\tfrac12\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix} - 1\\cdot\\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix} = \\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix} = H', box: true, at: 3 }
          ]
        },
        say: ['Check it on the complex example.', 'The outer product for e sub one is one half, times the column i, one, times the row minus i, one. Each column entry times each row entry gives one half times one, i, minus i, one.', 'For e sub two, the same steps give one half times one, minus i, i, one.', 'Three times the first, minus the second, is one, two i, minus two i, one: H itself, rebuilt from its eigenvalues and eigenvectors.']
      },
      {
        show: {
          type: 'cards', title: 'Why quantum mechanics uses Hermitian matrices', cols: 3,
          cards: [
            { k: 'OBSERVABLES', head: 'Hermitian matrices', body: 'Every measurable quantity is described by a Hermitian matrix, or by its cousin for functions.', at: 1 },
            { k: 'RESULTS', head: 'Real eigenvalues', body: 'The possible results of a measurement are the eigenvalues, so they had better be real.', at: 2 },
            { k: 'STATES', head: 'Orthogonal eigenvectors', body: 'States with definite results are the eigenvectors. They form an orthonormal basis.', at: 3, accent: true }
          ]
        },
        say: ['Here is why this matters.', 'In quantum mechanics, every measurable quantity, such as energy or spin, is described by a Hermitian matrix, or by its cousin for functions.', 'The possible results of a measurement are its eigenvalues, and measured results are real numbers. The first proof guarantees that.', 'The eigenvectors are the states with definite results. They are orthogonal and form a basis, so any state can be expanded in them.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$A^\\dagger$: transpose and conjugate. For vectors, $\\mathbf u^\\dagger\\mathbf v = \\braket{u}{v}$, a bra times a ket.',
            'Hermitian: $H = H^\\dagger$, so that $\\braket{u}{Hv} = \\braket{Hu}{v}$.',
            'A Hermitian matrix has real eigenvalues, and its eigenvectors for different eigenvalues are orthogonal.',
            '$H = \\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}$: split, stretch, add.'
          ]
        },
        say: ['To recap.', 'The dagger transposes and conjugates. It turns a ket into a bra, and a bra times a ket is the inner product.', 'A Hermitian matrix equals its own dagger, so it can move across the inner product.', 'That one property makes its eigenvalues real, and its eigenvectors for different eigenvalues orthogonal.', 'And it is rebuilt from its eigenvalues and outer products: split, stretch, and add. That completes the linear algebra of this unit. Unit M4 turns to differential equations.']
      }
    ],
    explore: [
      {
        sim: 'hermitian', title: 'Hermitian matrix explorer',
        config: { alpha: 0.94 },
        intro: 'A Hermitian matrix $H$ acts on two-component vectors. With real entries, the left panel draws the standard basis in gray, the eigenvectors of $H$ as purple and teal axes, and a unit vector $\\psi$ in gold with its projections onto the eigenvectors. With complex entries, it shows each component as an arrow in a small circle instead. On the right, a bar of height $|\\braket{e_i}{\\psi}|^2$ stands at each eigenvalue; quantum mechanics will read these as probabilities. The gold triangle marks the average of the eigenvalues weighted by the bars, $\\langle H\\rangle = \\sum_i \\lambda_i |\\braket{e_i}{\\psi}|^2$ (Lesson M2.1), and the gold bar around it spans one standard deviation each way (Lesson M2.2). Below are the matrix, its eigenvectors, and its spectral decomposition.',
        tasks: [
          'With **Real entries only** on, move $H_{11}$, $H_{22}$, and $\\operatorname{Re} H_{12}$ wherever you like. Do the purple and teal eigenvector axes ever stop being perpendicular? Do the eigenvalues in the readouts ever become complex?',
          'Set $\\operatorname{Re} H_{12} = 0$. Predict the eigenvectors and eigenvalues before you look. Then raise $\\operatorname{Re} H_{12}$ slowly and watch the axes tilt while staying perpendicular.',
          'Turn on **Show $H|\\psi\\rangle$**. The coral arrow is built by splitting $\\psi$ along the eigenvectors, stretching each piece by its eigenvalue, and adding. Find every direction of $\\psi$ for which the coral arrow is parallel to the gold one. What are those directions called?',
          'Turn off **Real entries only** and give $H_{12}$ an imaginary part. Before you look, decide whether the eigenvalues can become complex. Then check the readouts.',
          'Choose the **Pauli y** preset, $\\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}$. Find its eigenvalues by hand from the trace and determinant, then compare with the readouts and the spectral decomposition below the panels.'
        ]
      }
    ],
    examples: [
      {
        title: 'Split, stretch, add with complex entries',
        prompt: 'Show that $H = \\begin{pmatrix} 2 & 2 + 2i \\\\ 2 - 2i & 0 \\end{pmatrix}$ is Hermitian, and find its eigenvalues and normalized eigenvectors. Then compute $H\\mathbf v$ for $\\mathbf v = (1, 0)$ by splitting $\\mathbf v$ along the eigenvectors, stretching, and adding, and compare with direct multiplication.',
        steps: [
          '**Hermitian?** The diagonal entries $2$ and $0$ are real, and $H_{21} = 2 - 2i = (2 + 2i)^* = H_{12}^*$. So $H = H^\\dagger$.',
          '**Eigenvalues.** $\\operatorname{tr} H = 2$ and $\\det H = 2\\cdot 0 - (2 + 2i)(2 - 2i) = -|2 + 2i|^2 = -8$, so $\\lambda^2 - 2\\lambda - 8 = (\\lambda - 4)(\\lambda + 2) = 0$. The eigenvalues are $4$ and $-2$, both real.',
          '**Eigenvector for 4.** The first row of $H - 4I$ gives $-2v_1 + (2 + 2i)v_2 = 0$, so $v_1 = (1 + i)v_2$. Taking $v_2 = 1$: $(1 + i,\\ 1)$, with squared length $2 + 1 = 3$. So $\\mathbf e_1 = \\tfrac{1}{\\sqrt 3}(1 + i,\\ 1)$.',
          '**Eigenvector for −2.** The second row of $H + 2I$ gives $(2 - 2i)v_1 + 2v_2 = 0$, so $v_2 = -(1 - i)v_1$. Taking $v_1 = 1$: $(1,\\ -1 + i)$, with squared length $1 + 2 = 3$. So $\\mathbf e_2 = \\tfrac{1}{\\sqrt 3}(1,\\ -1 + i)$.',
          '**Orthogonal?** Conjugate the first vector: $\\braket{e_1}{e_2} = \\tfrac13\\big((1 - i)\\cdot 1 + 1\\cdot(-1 + i)\\big) = \\tfrac13(1 - i - 1 + i) = 0$.',
          '**Split.** $c_1 = \\braket{e_1}{v} = \\tfrac{1}{\\sqrt 3}(1 - i)$ and $c_2 = \\braket{e_2}{v} = \\tfrac{1}{\\sqrt 3}$. As a check, $|c_1|^2 + |c_2|^2 = \\tfrac23 + \\tfrac13 = 1$, the squared length of $\\mathbf v$.',
          '**Stretch and add.** $4c_1\\mathbf e_1 - 2c_2\\mathbf e_2 = \\tfrac43(1 - i)(1 + i,\\ 1) - \\tfrac23(1,\\ -1 + i) = \\tfrac43(2,\\ 1 - i) - \\tfrac23(1,\\ -1 + i) = (2,\\ 2 - 2i)$.',
          '**Compare.** Directly, $H(1, 0)$ is the first column of $H$, which is $(2,\\ 2 - 2i)$. The two routes agree.'
        ],
        takeaway: 'With complex entries the recipe is unchanged: real eigenvalues from the trace and determinant, one row of $H - \\lambda I$ for each eigenvector, and components $c_n = \\braket{e_n}{v}$ with $\\mathbf e_n$ conjugated. Splitting, stretching, and adding rebuilds $H\\mathbf v$.'
      },
      {
        title: 'An outer product is a projector',
        prompt: 'Let $\\mathbf e = \\tfrac{1}{\\sqrt 2}(1,\\ i)$. Build $P = \\ket{e}\\bra{e}$, show that it is Hermitian and that $P^2 = P$, apply it to $(1, 0)$, and find its eigenvalues.',
        steps: [
          '**Build P.** Column times conjugated row: $P = \\tfrac12\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}\\begin{pmatrix} 1 & -i \\end{pmatrix} = \\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix}$, since $i\\cdot(-i) = -i^2 = 1$.',
          '**Hermitian.** The diagonal is real, and the entry below the diagonal, $i/2$, is the conjugate of the entry above it, $-i/2$.',
          '**Square it.** $P^2 = \\tfrac14\\begin{pmatrix} 1 + (-i)(i) & -i - i \\\\ i + i & (i)(-i) + 1 \\end{pmatrix} = \\tfrac14\\begin{pmatrix} 2 & -2i \\\\ 2i & 2 \\end{pmatrix} = P$.',
          '**Why P² = P.** $P^2 = \\ket{e}\\braket{e}{e}\\bra{e} = \\ket{e}\\bra{e}$, because $\\braket{e}{e} = 1$. Keeping the piece along $\\mathbf e$ twice is the same as keeping it once.',
          '**Apply it.** $P\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix} = \\tfrac12\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}$, which is $\\braket{e}{(1, 0)}\\,\\mathbf e = \\tfrac{1}{\\sqrt 2}\\,\\mathbf e$: the shadow of $(1, 0)$ on $\\mathbf e$.',
          '**Eigenvalues.** $\\operatorname{tr} P = 1$ and $\\det P = \\tfrac14\\big(1 - (-i)(i)\\big) = \\tfrac14(1 - 1) = 0$, so $\\lambda^2 - \\lambda = 0$ and $\\lambda = 1$ or $0$. Vectors along $\\mathbf e$ are kept whole; vectors orthogonal to it, such as $(1, -i)$, are sent to zero.'
        ],
        takeaway: 'Each term $\\ket{e_n}\\bra{e_n}$ of a spectral decomposition is a projector: Hermitian, equal to its own square, with eigenvalues 1 and 0. The decomposition adds these projectors, each weighted by its eigenvalue.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'The dagger', prompt: 'What is $A^\\dagger$ for $A = \\begin{pmatrix} 2 & i \\\\ 3 & 1 - i \\end{pmatrix}$?', choices: ['$\\begin{pmatrix} 2 & 3 \\\\ -i & 1 + i \\end{pmatrix}$', '$\\begin{pmatrix} 2 & -i \\\\ 3 & 1 + i \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 3 \\\\ i & 1 - i \\end{pmatrix}$', '$\\begin{pmatrix} 2 & -3 \\\\ -i & 1 + i \\end{pmatrix}$'], answer: 0, why: ['Correct: conjugate every entry, then swap rows and columns.', 'That conjugates the entries but forgets to transpose.', 'That transposes but forgets to conjugate.', 'Conjugating does not change the sign of a real entry such as 3.'], hints: ['Two moves: conjugate each entry, then turn rows into columns.'], solution: 'Conjugating gives $\\begin{pmatrix} 2 & -i \\\\ 3 & 1 + i \\end{pmatrix}$, and transposing gives $A^\\dagger = \\begin{pmatrix} 2 & 3 \\\\ -i & 1 + i \\end{pmatrix}$. Check one entry with the rule: $(A^\\dagger)_{21} = (A_{12})^* = i^* = -i$.' },
      { id: 'p2', level: 1, type: 'multi', tag: 'Hermitian or not', prompt: 'Which of these matrices are Hermitian? Select all that apply.', choices: ['$\\begin{pmatrix} 3 & 2 - i \\\\ 2 + i & -1 \\end{pmatrix}$', '$\\begin{pmatrix} i & 1 \\\\ 1 & i \\end{pmatrix}$', '$\\begin{pmatrix} 0 & 4 \\\\ 4 & 0 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 1 + i \\\\ 1 + i & 2 \\end{pmatrix}$', '$\\begin{pmatrix} 5 & -3i \\\\ 3i & 5 \\end{pmatrix}$'], answer: [0, 2, 4], hints: ['Check the diagonal first: it must be real. Then check that each entry below the diagonal is the conjugate of the one above.'], solution: 'The first works: $(2 - i)^* = 2 + i$. The second has $i$ on the diagonal. The third is real and symmetric, so it is Hermitian. The fourth is symmetric, but $(1 + i)^* = 1 - i$, not $1 + i$. The fifth works: $(-3i)^* = 3i$.' },
      { id: 'p3', level: 1, type: 'complex', tag: 'The mirror entry', prompt: 'A $2\\times 2$ Hermitian matrix has $H_{12} = 3 - 4i$. What is $H_{21}$?', answer: '3+4i', hints: ['Hermitian means $H_{21} = (H_{12})^*$.'], solution: '$H_{21} = (3 - 4i)^* = 3 + 4i$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Always true', prompt: 'Which statement holds for every Hermitian matrix?', choices: ['Its diagonal entries are real.', 'All of its entries are real.', 'All of its eigenvalues are positive.', 'It equals its own transpose.'], answer: 0, why: ['Correct: $H_{ii} = (H_{ii})^*$, so each diagonal entry equals its own conjugate.', 'Off-diagonal entries can be complex, as in $\\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix}$.', 'They are real, but they can be negative: that same matrix has eigenvalue $-1$.', 'It equals its conjugate transpose. Its plain transpose differs whenever an off-diagonal entry is not real.'], hints: ['Apply $H = H^\\dagger$ to a diagonal entry, where the transpose does nothing.'], solution: 'For a diagonal entry the transpose changes nothing, so $H = H^\\dagger$ says $H_{ii} = (H_{ii})^*$: the entry is real. The other statements fail for $\\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix}$, which is Hermitian, has complex entries and the eigenvalue $-1$, and differs from its transpose.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Eigenvalues', prompt: 'Find the smaller eigenvalue of $\\begin{pmatrix} 2 & 3i \\\\ -3i & 2 \\end{pmatrix}$.', answer: -1, tolAbs: 1e-9, hints: ['The trace is $4$. For the determinant, $(3i)(-3i) = -9i^2 = 9$.', 'Solve $\\lambda^2 - 4\\lambda - 5 = 0$.'], solution: '$\\det = 2\\cdot 2 - (3i)(-3i) = 4 - 9 = -5$, so $\\lambda^2 - 4\\lambda - 5 = (\\lambda - 5)(\\lambda + 1) = 0$. The eigenvalues are $5$ and $-1$, both real, as they must be.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A squared component', prompt: 'The Hermitian matrix $H = \\begin{pmatrix} 2 & 2 + i \\\\ 2 - i & -2 \\end{pmatrix}$ has eigenvalues $3$ and $-3$. Find the normalized eigenvector $\\mathbf e_3$ for $\\lambda = 3$ and compute $|\\braket{e_3}{v}|^2$ for $\\mathbf v = (1, 0)$.', answer: 0.833333, tol: 0.01, hints: ['The first row of $H - 3I$ gives $-v_1 + (2 + i)v_2 = 0$. Try $v_2 = 1$.', 'Normalize $(2 + i,\\ 1)$, then remember to conjugate it inside the bracket.'], solution: 'With $v_2 = 1$, the first row gives $v_1 = 2 + i$, so the eigenvector is $(2 + i,\\ 1)$, with squared length $5 + 1 = 6$, and $\\mathbf e_3 = \\tfrac{1}{\\sqrt 6}(2 + i,\\ 1)$. Check: $H(2 + i,\\ 1) = \\big(2(2 + i) + (2 + i),\\ (2 - i)(2 + i) - 2\\big) = (6 + 3i,\\ 3) = 3\\,(2 + i,\\ 1)$. Then $\\braket{e_3}{v} = \\tfrac{1}{\\sqrt 6}(2 + i)^*\\cdot 1 = \\tfrac{2 - i}{\\sqrt 6}$, and $|\\braket{e_3}{v}|^2 = \\tfrac{5}{6} \\approx 0.833$. The other eigenvector carries the remaining $\\tfrac16$.' },
      { id: 'p7', level: 2, type: 'complex', tag: 'Building a matrix', prompt: 'A Hermitian matrix has eigenvalue $4$ with eigenvector $\\mathbf e_1 = \\tfrac{1}{\\sqrt 2}(1,\\ i)$ and eigenvalue $2$ with eigenvector $\\mathbf e_2 = \\tfrac{1}{\\sqrt 2}(1,\\ -i)$. Use $H = 4\\ket{e_1}\\bra{e_1} + 2\\ket{e_2}\\bra{e_2}$ to find the entry $H_{12}$.', answer: '-i', hints: ['$\\ket{e_1}\\bra{e_1} = \\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix}$. Build $\\ket{e_2}\\bra{e_2}$ the same way.'], solution: '$\\ket{e_1}\\bra{e_1} = \\tfrac12\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix}$ and $\\ket{e_2}\\bra{e_2} = \\tfrac12\\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix}$. So $H = 2\\begin{pmatrix} 1 & -i \\\\ i & 1 \\end{pmatrix} + \\begin{pmatrix} 1 & i \\\\ -i & 1 \\end{pmatrix} = \\begin{pmatrix} 3 & -i \\\\ i & 3 \\end{pmatrix}$, and $H_{12} = -i$. Check: the trace $6$ and determinant $9 - 1 = 8$ give eigenvalues $4$ and $2$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Averages are real', prompt: 'Show that $\\braket{v}{Hv}$ is a real number for every vector $\\mathbf v$ when $H$ is Hermitian. Explain why this suggests Hermitian matrices for quantities whose measured values are real.', hints: ['Use $\\braket{a}{b}^* = \\braket{b}{a}$ from Lesson M3.3, with $\\mathbf a = \\mathbf v$ and $\\mathbf b = H\\mathbf v$.', 'Then move $H$ across the bracket.'], solution: 'Conjugating swaps the slots: $\\braket{v}{Hv}^* = \\braket{Hv}{v}$. Because $H$ is Hermitian, it can move across: $\\braket{Hv}{v} = \\braket{v}{Hv}$. So $\\braket{v}{Hv}$ equals its own conjugate, which means it is real. In the eigenvector basis, with $\\mathbf v = \\sum_n c_n\\mathbf e_n$, the same number is $\\sum_n \\lambda_n|c_n|^2$: a weighted average of the real eigenvalues. Quantum mechanics will use exactly this as the average of many measurements, and an average of measured real numbers must be real.' },
      { id: 'p9', level: 3, type: 'complex', tag: 'A fifth power', prompt: 'For the lecture example $H = \\begin{pmatrix} 1 & 2i \\\\ -2i & 1 \\end{pmatrix} = 3\\ket{e_1}\\bra{e_1} - \\ket{e_2}\\bra{e_2}$, find the entry $(H^5)_{12}$.', answer: '122i', hints: ['Each outer product is a projector: $P^2 = P$, and $P_1P_2 = 0$ because the eigenvectors are orthogonal. So $H^5 = 3^5P_1 + (-1)^5P_2$.', '$(P_1)_{12} = \\tfrac{i}{2}$ and $(P_2)_{12} = -\\tfrac{i}{2}$.'], solution: 'Since $P_1^2 = P_1$, $P_2^2 = P_2$, and $P_1P_2 = P_2P_1 = 0$, every power keeps the same form: $H^5 = 3^5P_1 + (-1)^5P_2 = 243\\,P_1 - P_2$. With $(P_1)_{12} = \\tfrac{i}{2}$ and $(P_2)_{12} = -\\tfrac{i}{2}$, the entry is $243\\cdot\\tfrac{i}{2} + \\tfrac{i}{2} = 122i$. Direct multiplication confirms $H^5 = \\begin{pmatrix} 121 & 122i \\\\ -122i & 121 \\end{pmatrix}$, which is Hermitian, as every power of a Hermitian matrix is.' }
    ],
    keyIdeas: [
      'The conjugate transpose $A^\\dagger$ transposes and conjugates. For vectors it turns the ket $\\ket{v}$ into the bra $\\bra{v}$, and $\\bra{u}\\,\\ket{v} = \\braket{u}{v}$.',
      'A Hermitian matrix satisfies $H = H^\\dagger$: real diagonal, conjugate mirror entries. It can move across the inner product, $\\braket{u}{Hv} = \\braket{Hu}{v}$.',
      'The eigenvalues of a Hermitian matrix are real, and eigenvectors with different eigenvalues are orthogonal, so the normalized eigenvectors form an orthonormal basis. When eigenvalues repeat, an orthonormal basis of eigenvectors can still be chosen (the spectral theorem).',
      'A Hermitian matrix is diagonal in its eigenbasis and equals $\\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}$: split along the eigenvectors, stretch, and add.'
    ],
    equations: [
      { label: 'Conjugate transpose', tex: '(A^\\dagger)_{ij} = (A_{ji})^*' },
      { label: 'Hermitian', tex: 'H = H^\\dagger \\quad\\Longrightarrow\\quad \\braket{u}{Hv} = \\braket{Hu}{v}' },
      { label: 'Real eigenvalues, orthogonal eigenvectors', tex: '\\lambda = \\lambda^*, \\qquad \\lambda \\ne \\mu \\;\\Rightarrow\\; \\braket{u}{v} = 0' },
      { label: 'Spectral decomposition', tex: 'H = \\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}' }
    ],
    terms: [
      { term: 'Conjugate transpose', def: 'The matrix $A^\\dagger$, read A dagger, with $(A^\\dagger)_{ij} = (A_{ji})^*$.' },
      { term: 'Ket and bra', def: 'A ket $\\ket{v}$ is a column vector; the bra $\\bra{v}$ is its conjugate transpose, a row. A bra times a ket is the inner product $\\braket{u}{v}$.' },
      { term: 'Hermitian matrix', def: 'A matrix equal to its own conjugate transpose, $H = H^\\dagger$. Its eigenvalues are real and its eigenvectors can be chosen orthonormal.' },
      { term: 'Outer product', def: 'A ket times a bra, $\\ket{e}\\bra{e}$: a matrix. For a unit vector $\\mathbf e$ it keeps the piece of a vector along $\\mathbf e$.' },
      { term: 'Spectral decomposition', def: 'Writing a Hermitian matrix as $\\sum_n \\lambda_n\\ket{e_n}\\bra{e_n}$, eigenvalues times outer products of orthonormal eigenvectors.' },
      { term: 'Diagonalize', def: 'Describe a matrix in the basis of its eigenvectors, where it becomes diagonal with the eigenvalues on the diagonal.' }
    ],
    further: ['Lesson 3.4 shows why every observable must be Hermitian, and Lesson 3.5 revisits these proofs in Dirac notation. Lesson M5.5 extends the idea of a Hermitian matrix to operators on functions.']
  });
})();
