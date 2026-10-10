/* Part III · Unit 6 · Approximation methods, lessons 6.6 to 6.10 (edition 2).
   6.6 The Zeeman effect            6.7 The variational principle      6.8 Variational helium
   6.9 The WKB approximation        6.10 WKB tunneling and alpha decay
   Lecture scenes reuse the physics helpers in QM.u6 (src/sims/u6.js) and the sims in src/sims2/q6b.js.
   Canvas helpers below are adapted from the edition-1 unit 6 file (content/u6.js). */
(function () {
  'use strict';
  const PI = Math.PI;
  const u6 = () => QM.u6;

  // ---------- shared helpers ----------
  const mnus = s => String(s).replace(/-/g, '−');
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  // two unit vectors perpendicular to the unit vector n
  function perp3(n) { const a = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; let e1 = cross3(n, a); e1 = mul3(e1, 1 / Math.hypot(e1[0], e1[1], e1[2])); return [e1, cross3(n, e1)]; }
  // orthographic view, z up: yaw turns about z, pitch tilts the view down from above. Returns v -> [px, py].
  function view3(cx, cy, sc, yaw, pitch) {
    const cw = Math.cos(yaw), sw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return v => { const x = v[0] * cw - v[1] * sw, d = v[0] * sw + v[1] * cw; return [cx + sc * x, cy - sc * (v[2] * cp + d * sp)]; };
  }
  // projected circle of radius r about unit axis n through the 3D point c0
  function ring3(V, c0, n, r) {
    const [e1, e2] = perp3(n), pts = [];
    for (let i = 0; i <= 90; i++) { const t = 2 * PI * i / 90; pts.push(V(add3(c0, add3(mul3(e1, r * Math.cos(t)), mul3(e2, r * Math.sin(t)))))); }
    return pts;
  }
  function arrow3(g, V, a, b, col, w, al) { const p = V(a), q = V(b); g.arrow(p[0], p[1], q[0], q[1], { color: col, width: w || 3.2, head: 15, alpha: al === undefined ? 1 : al }); return q; }

  // ======================================================================
  // 6.6 The Zeeman effect
  // ======================================================================
  QM.lesson({
    id: 'q6l6',
    title: 'The Zeeman effect',
    hook: 'A magnetic field splits each level of hydrogen, in one pattern when the field is weak and in another when it is strong.',
    objectives: [
      'Write the Zeeman Hamiltonian $\\Ham_Z = \\mu_B B(L_z + 2S_z)/\\hbar$, and explain where the factor 2 for spin comes from.',
      'Decide whether a field is weak or strong by comparing $\\mu_B B$ with the fine-structure splitting.',
      'Use the Landé factor $g_J$ to find weak-field sublevels $E_{nj} + g_J\\mu_B B\\,m_j$, and the strong-field energies $E_n + \\mu_B B(m_l + 2m_s)$.',
      'Explain why only states with the same $l$ and $m_j$ mix, so that the exact problem breaks into small matrices.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.6', title: 'The Zeeman effect', sub: 'Hydrogen in a magnet: weak fields, strong fields, and the road between them' },
        say: ['Put an atom in a magnetic field, and its spectral lines split. Pieter Zeeman first saw the effect in eighteen ninety six.', 'Here we work out the splitting for hydrogen, using the perturbation theory and fine structure of the last five lessons.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The magnetic energy of an orbit and a spin', 'Two energy scales: the field and the fine structure', 'Weak fields: the Landé factor', 'Strong fields: orbit and spin go their own ways', 'Every field at once, checked against both limits'] },
        say: ['Here is the plan.', 'First, the magnetic energy of an orbiting, spinning electron.', 'Then we compare it with the fine structure, because the answer depends on which is larger.', 'In a weak field, each level splits evenly, by an amount set by the Landé factor.', 'In a strong field, the orbit and the spin respond separately.', 'Finally, we solve the problem at every field and check both limits.'],
        hold: 1
      },
      {
        section: 'Magnetic energy',
        show: {
          type: 'canvas', title: 'An orbit is a current loop',
          draw(g, s) {
            const c = g.c, cx = 340, cy = 430, R = 175, r = 62, ph = 1.1 * s.T;
            const a0 = g.alpha(s, 0, 0.6);
            // the orbit, seen from slightly above
            const pts = []; for (let k = 0; k <= 90; k++) { const t = 2 * PI * k / 90; pts.push([cx + R * Math.cos(t), cy - r * Math.sin(t)]); }
            const aA = g.alpha(s, 2);
            if (aA > 0) g.poly(pts, { fill: 'rgba(169,107,219,0.16)', alpha: aA });
            g.poly(pts, { color: c.axis, width: 1.6, alpha: a0 });
            const ex = cx + R * Math.cos(ph), ey = cy - r * Math.sin(ph), behind = Math.sin(ph) > 0;
            const drawE = () => {
              g.line(cx, cy, ex, ey, { color: c.fg3, width: 1.4, alpha: a0 });
              const tx = -R * Math.sin(ph), ty = -r * Math.cos(ph), tl = Math.hypot(tx, ty);
              g.arrow(ex, ey, ex + 58 * tx / tl, ey + 58 * ty / tl, { color: c.sky, width: 2.6, head: 11, alpha: a0 });
              g.dot(ex, ey, { r: 9, color: c.sky, alpha: a0 });
              g.text('e⁻', ex, ey + 26, { font: 'mono', size: 16, color: c.sky, align: 'center', alpha: a0 });
            };
            if (behind) drawE();
            // L up (purple); the moment points down (gold) because the charge is negative
            const aL = g.alpha(s, 3);
            if (aL > 0) {
              g.arrow(cx, cy - 4, cx, cy - 175, { color: c.purple, width: 3.4, head: 15, alpha: aL });
              g.tex('Lv', '\\vb L', cx + 14, cy - 172, { size: 28, color: c.purple, anchor: 'w', alpha: aL });
              g.arrow(cx, cy + 4, cx, cy + 130, { color: c.gold, width: 3.4, head: 15, alpha: aL });
              g.tex('mv', '\\boldsymbol\\mu_L', cx + 14, cy + 124, { size: 28, color: c.gold, anchor: 'w', alpha: aL });
            }
            g.dot(cx, cy, { r: 12, color: c.coral, alpha: a0 });
            g.text('p⁺', cx - 24, cy + 22, { font: 'mono', size: 16, color: c.coral, align: 'right', alpha: a0 });
            if (!behind) drawE();
            g.tex('rl', 'r', cx + 0.5 * (ex - cx) + 4, cy + 0.5 * (ey - cy) - 18, { size: 24, color: c.fg2, alpha: a0 });
            g.md('area', 'area $\\pi r^2$', cx + R - 6, cy - r - 24, { size: 21, color: c.purple, anchor: 'w', alpha: aA });
            // the formulas
            const X0 = 760;
            g.tex('f1', 'I = \\frac{e}{2\\pi r/v} = \\frac{ev}{2\\pi r}', X0, 215, { size: 30, anchor: 'w', alpha: g.alpha(s, 1) });
            g.md('f1n', 'charge $e$ passes once per trip', X0, 262, { size: 19, color: c.fg3, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('f2', '\\mu = I\\,\\pi r^2 = \\frac{evr}{2}', X0, 330, { size: 30, anchor: 'w', alpha: g.alpha(s, 2) });
            g.tex('f3', '\\boldsymbol\\mu_L = -\\frac{e}{2m}\\,\\vb L', X0, 445, { size: 34, anchor: 'w', color: c.gold, alpha: g.alpha(s, 3) });
            g.md('f3n', 'using $L = mvr$; the minus sign is the negative charge', X0, 494, { size: 19, color: c.fg3, anchor: 'w', alpha: g.alpha(s, 3) });
            g.tex('f4', 'U = -\\boldsymbol\\mu\\cdot\\vb B', X0, 575, { size: 32, anchor: 'w', alpha: g.alpha(s, 4) });
            g.md('f4n', 'a magnet in a field (Lesson 4.13)', X0, 620, { size: 19, color: c.fg3, anchor: 'w', alpha: g.alpha(s, 4) });
          }
        },
        say: ['Start with the orbit. Picture the electron as a charge circling at radius r and speed v.', 'Charge e passes each point once per trip, and a trip takes two pi r over v. So the orbit is a current loop, with current e v over two pi r.', 'A current loop is a magnet. Its moment is the current times the area, pi r squared, which gives e v r over two.', 'Since L is m v r, the moment is e over two m, times L. It points opposite to L, because the electron is negative.', 'And recall from Lesson 4.13 that a moment mu in a field B has energy minus mu dot B.']
      },
      {
        show: {
          type: 'eq', title: 'The Zeeman Hamiltonian', size: 'sm',
          lines: [
            { tex: '\\boldsymbol\\mu_S = -g_s\\,\\frac{e}{2m}\\,\\vb S, \\qquad g_s = 2', note: 'spin: the same form with an extra factor (measured: 2.0023)', at: 1 },
            { tex: '\\Ham_Z = -\\big(\\boldsymbol\\mu_L + \\boldsymbol\\mu_S\\big)\\cdot\\vb B = \\frac{e}{2m}\\,\\big(\\vb L + 2\\vb S\\big)\\cdot\\vb B', note: 'add the two moments', at: 2 },
            { tex: '\\Ham_Z = \\frac{\\mu_B B}{\\hbar}\\,\\big(L_z + 2S_z\\big), \\qquad \\mu_B = \\frac{e\\hbar}{2m}', note: 'point the $z$ axis along $\\vb B$', at: 3, box: true },
            { tex: '\\mu_B = 5.788\\times10^{-5}\\ \\text{eV/T}', note: 'the Bohr magneton', at: 4 }
          ]
        },
        say: ['Now the spin.', 'Lesson 4.13 gave its moment: the same form, with an extra factor g sub s equal to two. Per unit of angular momentum, spin is twice as magnetic as an orbit.', 'Add the two moments and take minus their dot product with B. That gives e over two m, times L plus two S, dotted into B.', 'Point the z axis along B, and pull out the Bohr magneton, mu sub B, equal to e h-bar over two m.', 'The Bohr magneton is about five point eight times ten to the minus five electron volts per tesla.']
      },
      {
        show: {
          type: 'canvas', title: 'Two energy scales',
          draw(g, s) {
            const c = g.c, H = u6().hyd, y0 = 430, xl = 130, xr = 1150, d0 = -8, d1 = 1;
            const X = e => xl + (xr - xl) * (Math.log10(e) - d0) / (d1 - d0);
            const a0 = g.alpha(s, 0, 0.6);
            g.line(xl, y0, xr, y0, { color: c.axis, width: 2, alpha: a0 });
            for (let k = d0; k <= d1; k++) {
              g.line(X(Math.pow(10, k)), y0 - 7, X(Math.pow(10, k)), y0 + 7, { color: c.axis, width: 1.5, alpha: a0 });
              g.text(u6().pow10(k), X(Math.pow(10, k)), y0 + 30, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a0 });
            }
            g.text('energy (eV), each step a factor of ten', (xl + xr) / 2, y0 + 66, { font: 'heading', size: 19, color: c.fg2, align: 'center', alpha: a0 });
            // Bohr gap n = 1 to 2
            const eB = 10.2, xB = X(eB);
            g.line(xB, y0, xB, 250, { color: c.fg2, width: 3, alpha: a0 });
            g.md('bohr', 'Bohr levels $1 \\to 2$: $10.2$ eV', xB - 10, 232, { size: 21, color: c.fg2, anchor: 'e', alpha: a0 });
            // fine structure of n = 2
            const a1 = g.alpha(s, 1), eF = H.Efs(2, 1.5) - H.Efs(2, 0.5), xF = X(eF);
            g.line(xF, y0, xF, 250, { color: c.purple, width: 3, alpha: a1 });
            g.md('fs', 'fine structure, $n = 2$: $45\\ \\mu$eV', xF, 232, { size: 21, color: c.purple, alpha: a1 });
            // the magnetic energy, sweeping as B rises from 0.001 T to 10 T
            const t2 = since(s, 2);
            if (t2 >= 0) {
              const u = g.U.easeInOut((t2 - 0.3) / 6.5), lb = -3 + 4 * u, B = Math.pow(10, lb), eZ = H.muB * B, xZ = X(eZ);
              g.line(xZ, y0 + 2, xZ, y0 - 46, { color: c.gold, width: 3.2 });
              g.dot(xZ, y0, { r: 8, color: c.gold });
              g.text('μB·B', xZ, y0 - 60, { font: 'mono', size: 16, color: c.gold, align: 'center' });
              const lab = 'B = ' + (B < 0.1 ? B.toFixed(3) : B.toFixed(2)) + ' T      μB·B = ' + (eZ < 1e-6 ? (eZ * 1e9).toFixed(0) + ' neV' : (eZ * 1e6).toFixed(eZ < 1e-5 ? 1 : 0) + ' μeV');
              g.text(lab, 640, 165, { font: 'mono', size: 21, color: c.gold, align: 'center' });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.text('← weak field', xF - 18, 548, { font: 'heading', size: 22, color: c.fg2, align: 'right', alpha: a3 });
              g.text('strong field →', xF + 18, 548, { font: 'heading', size: 22, color: c.fg2, alpha: a3 });
              g.md('cross', 'equal near $B = 0.78$ T', xF, 596, { size: 22, color: c.purple, alpha: a3 });
            }
            g.md('n2', 'Both stay far below the Bohr gaps: $n$ never changes, and only the 8 states of $n = 2$ rearrange.', 640, 652, { size: 21, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['First compare sizes, on a scale where each step is a factor of ten. The first Bohr gap is about ten electron volts.', 'The fine-structure splitting of n equals two is about forty five micro electron volts, two hundred thousand times smaller.', 'Now raise a field from a thousandth of a tesla to ten tesla. The magnetic energy, mu sub B times B, sweeps across the scale.', 'It crosses the fine structure near zero point eight tesla. Below that, the field is the smaller effect; above it, the larger.', 'Both stay far below the Bohr gaps, so n never changes. Only the eight states of n equals two rearrange.'],
        hold: 0.6,
        ask: { q: 'A hydrogen atom in its $n = 2$ level sits in a $0.05$ T field. Which description fits?', choices: ['Weak field: $\\mu_B B$ is well below the fine-structure splitting', 'Strong field: $\\mu_B B$ is well above it', 'In between: the two are about equal', 'No splitting at all: the field is too small to matter'], answer: 0, explain: '$\\mu_B B = (5.79\\times10^{-5}\\ \\text{eV/T})(0.05\\ \\text{T}) = 2.9\\ \\mu\\text{eV}$, about sixteen times smaller than the $45.3\\ \\mu\\text{eV}$ fine-structure splitting. The field is weak, but it still splits each level, by a few micro electron volts.' }
      },
      {
        section: 'Weak fields',
        show: {
          type: 'eq', title: 'Weak field: the field is the perturbation', size: 'sm',
          lines: [
            { tex: '\\Ham^0 = \\Ham_{\\text{Bohr}} + \\Ham_{\\text{fs}}, \\qquad \\text{perturbation: } \\Ham_Z', at: 1 },
            { tex: '|n\\,l\\,j\\,m_j\\rangle: \\quad \\text{each level } n\\,l\\,j \\text{ holds } 2j + 1 \\text{ states of energy } E_{nj}', note: 'Lesson 6.5; degenerate, so Lesson 6.4 applies', at: 2 },
            { tex: '\\Ham_Z = \\frac{\\mu_B B}{\\hbar}\\,\\big(J_z + S_z\\big), \\qquad J_z\\,|j\\,m_j\\rangle = m_j\\hbar\\,|j\\,m_j\\rangle', note: 'since $J_z = L_z + S_z$', at: 3 },
            { tex: 'S_z \\text{ commutes with } J_z \\text{ and with } L^2', note: 'so the matrix is diagonal, even where $2S_{1/2}$ and $2P_{1/2}$ share an energy', size: 26, at: 4 },
            { tex: 'E^1_Z = \\mu_B B\\,\\Big(m_j + \\frac{\\langle S_z\\rangle}{\\hbar}\\Big)', at: 5, box: true }
          ]
        },
        say: ['Take the weak field first.', 'Now the field is the perturbation, and the unperturbed problem includes the fine structure.', 'From Lesson 6.5, its states have definite j and m sub j, and each level holds two j plus one states of equal energy. Lesson 6.4 says: diagonalize the perturbation inside each level.', 'Write L z plus two S z as J z plus S z. Each state is an eigenstate of J z, with eigenvalue m sub j h-bar.', 'S z commutes with J z and with L squared, so it changes neither m sub j nor l. The matrix is already diagonal.', 'So each shift is an average: mu sub B times B, times m sub j plus the average of S z over h-bar.']
      },
      {
        show: {
          type: 'canvas', title: 'The spin follows J',
          draw(g, s) {
            const c = g.c, cx = 360, V = view3(cx, 590, 165, -0.35, 0.36);
            const Jm = Math.sqrt(15) / 2, Lpar = 2.5 / Jm, Spar = Jm - Lpar, Lp = Math.sqrt(2 - Lpar * Lpar), ph = 1.2 * s.T;
            const th = 0.42, nJ = [Math.sin(th), 0, Math.cos(th)], [e1, e2] = perp3(nJ), J = mul3(nJ, Jm);
            const L = add3(mul3(nJ, Lpar), add3(mul3(e1, Lp * Math.cos(ph)), mul3(e2, Lp * Math.sin(ph))));
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1);
            const ring = ring3(V, mul3(nJ, Lpar), nJ, Lp);
            g.poly(ring, { color: c.fg3, width: 1.2, close: true, alpha: a0 });
            const jt = arrow3(g, V, [0, 0, 0], J, c.gold, 3.4, a0), lt = arrow3(g, V, [0, 0, 0], L, c.purple, 3.4, a0);
            arrow3(g, V, L, J, c.teal, 3.2, a0);
            // the surviving part of S: its projection along J, from the ring's center to the tip of J
            if (a1 > 0) {
              const p0 = V(mul3(nJ, Lpar)), p1 = V(J);
              g.line(p0[0], p0[1], p1[0], p1[1], { color: c.teal, width: 9, alpha: 0.55 * a1 });
              g.dot(p0[0], p0[1], { r: 6, color: c.teal, alpha: a1 });
              g.md('sbar', 'average of $\\vb S$', 0.5 * (p0[0] + p1[0]) - 22, 0.5 * (p0[1] + p1[1]) - 4, { size: 20, color: c.teal, anchor: 'e', alpha: a1 });
            }
            const side = lt[0] >= cx ? 1 : -1;
            g.tex('J', '\\vb J', jt[0] + 12, jt[1] - 12, { size: 28, color: c.gold, anchor: 'w', alpha: a0 });
            g.tex('L', '\\vb L', lt[0] + 14 * side, lt[1] + 8, { size: 28, color: c.purple, anchor: side > 0 ? 'w' : 'e', alpha: a0 });
            g.md('cap0', '$l = 1$, $j = \\tfrac32$: $\\vb L$ and $\\vb S$ swing around $\\vb J$', cx, 650, { size: 21, color: c.fg2, alpha: a0 });
            // label S beside the middle of the teal arrow, on the side away from J
            const ms = V(mul3(add3(L, J), 0.5)), jm = V(mul3(J, 0.5)), dx = ms[0] - jm[0], dy = ms[1] - jm[1], dl = Math.hypot(dx, dy) || 1;
            g.tex('sl', '\\vb S', ms[0] + 24 * dx / dl, ms[1] + 24 * dy / dl, { size: 26, color: c.teal, alpha: a0 });
            g.tex('f1', '\\overline{\\vb S} = \\frac{\\vb S\\cdot\\vb J}{J^2}\\;\\vb J', 920, 300, { size: 36, alpha: g.alpha(s, 2) });
            g.md('f1n', 'only the part along $\\vb J$ survives the average', 920, 365, { size: 20, color: c.fg3, alpha: g.alpha(s, 2) });
            g.md('f2', 'Exact for averages inside one level:', 920, 470, { size: 22, color: c.fg2, alpha: g.alpha(s, 3) });
            g.md('f2b', 'the *projection theorem*, proved with tools beyond this course.', 920, 505, { size: 20, color: c.fg3, alpha: g.alpha(s, 3) });
          }
        },
        say: ['To find that average, picture the vectors. Spin-orbit coupling locks L and S together, so they swing around their sum, J, which stays fixed.', 'As S swings around J, its sideways part averages to zero. Only its part along J survives: the thick teal segment.', 'So on average, S acts like J times the fraction S dot J over J squared.', 'This rule is exact for averages inside one level, but its proof needs a theorem beyond this course. So we will check it in a case we can do by hand.']
      },
      {
        show: {
          type: 'eq', title: 'The Landé factor', size: 'sm',
          lines: [
            { tex: '\\vb L = \\vb J - \\vb S \\;\\Rightarrow\\; L^2 = J^2 - 2\\,\\vb S\\cdot\\vb J + S^2', note: 'square both sides', at: 0 },
            { tex: '\\vb S\\cdot\\vb J = \\tfrac12\\big(J^2 + S^2 - L^2\\big) = \\tfrac{\\hbar^2}{2}\\Big[\\,j(j+1) + \\tfrac34 - l(l+1)\\,\\Big]', note: 'in a state of definite $j$, $l$, and $s = \\tfrac12$', at: 1 },
            { tex: '\\langle S_z\\rangle = \\frac{\\langle \\vb S\\cdot\\vb J\\rangle}{\\langle J^2\\rangle}\\,m_j\\hbar = m_j\\hbar\\;\\frac{j(j+1) + \\frac34 - l(l+1)}{2j(j+1)}', note: '$J^2 = j(j+1)\\hbar^2$ and $J_z = m_j\\hbar$', at: 2 },
            { tex: 'E^1_Z = g_J\\,\\mu_B B\\,m_j, \\qquad g_J = 1 + \\frac{j(j+1) - l(l+1) + \\frac34}{2j(j+1)}', note: 'the Landé factor', at: 3, box: true }
          ]
        },
        say: ['Since J is L plus S, L is J minus S. Square both sides.', 'Solve for S dot J. In a state of definite j and l, each squared length is a number, like j times j plus one, times h-bar squared, with three quarters for the spin.', 'Divide by J squared and multiply by m sub j h-bar, the z part of J. That is the average of S z.', 'Put it into the shift. It becomes g sub J times mu sub B times B times m sub j, where g sub J is the Landé factor.', 'In words: a weak field splits each level into two j plus one evenly spaced sublevels, one for each m sub j, spaced by g sub J times mu sub B times B.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'A check by hand, and the n = 2 values', size: 'sm',
          lines: [
            { tex: '2P_{3/2},\\ m_j = \\tfrac32: \\qquad |\\,m_l = 1,\\ m_s = +\\tfrac12\\,\\rangle', note: 'the only way to reach $m_j = \\tfrac32$ with $l = 1$', at: 0 },
            { tex: '\\Ham_Z = \\mu_B B\\,\\big(m_l + 2m_s\\big) = \\mu_B B\\,(1 + 1) = 2\\,\\mu_B B', note: 'exact, because this state has definite $L_z$ and $S_z$', at: 1 },
            { tex: 'g_J\\,m_j = \\Big(1 + \\frac{\\frac{15}{4} - 2 + \\frac34}{2\\cdot\\frac{15}{4}}\\Big)\\cdot\\frac32 = \\frac43\\cdot\\frac32 = 2', note: 'the formula agrees', at: 2, box: true },
            { tex: 'g(2S_{1/2}) = 2, \\qquad g(2P_{1/2}) = \\tfrac23, \\qquad g(2P_{3/2}) = \\tfrac43', at: 3 }
          ]
        },
        say: ['Here is the check. The top state of two P three halves has m sub j equal to three halves. With l equal to one, that needs m sub l equal to one and spin up.', 'That state has definite L z and S z, so its shift is exact: mu sub B times B, times one plus one, or twice mu sub B times B.', 'The Landé formula gives four thirds for this level, and four thirds times three halves is two. They agree.', 'For the other n equals two levels, it gives two for two S one half and two thirds for two P one half.'],
        ask: { q: 'In a $0.10$ T field, into how many sublevels does $2P_{3/2}$ split, and how far apart are neighbors? ($\\mu_B B = 5.79\\ \\mu$eV.)', choices: ['4 sublevels, $7.7\\ \\mu$eV apart', '4 sublevels, $5.8\\ \\mu$eV apart', '3 sublevels, $7.7\\ \\mu$eV apart', '2 sublevels, $11.6\\ \\mu$eV apart'], answer: 0, explain: 'There are $2j + 1 = 4$ values of $m_j$: $\\pm\\tfrac32$ and $\\pm\\tfrac12$. Neighbors differ by one unit of $m_j$, so they are $g_J\\mu_B B = \\tfrac43(5.79\\ \\mu\\text{eV}) = 7.7\\ \\mu$eV apart.' }
      },
      {
        show: {
          type: 'sim', title: 'The n = 2 level in a weak field', sim: 'zeeman',
          config: { n: 2, B: 0, bmax: 0.2, weak: true, reveal: true, anim: [{ at: 1, to: { B: 0.2 }, dur: 6, delay: 0.3 }] }
        },
        say: ['Here are the eight states of n equals two, computed exactly, in micro electron volts from the Bohr energy. The thin lines are the weak-field formula.', 'As the field rises to a fifth of a tesla, each level fans out into evenly spaced sublevels. Two S has the widest spacing, because its g is two.', 'A few curves bend slightly away from their lines, where two states with the same m sub j approach. That is second order: the level repulsion of Lesson 6.3.']
      },
      {
        section: 'Strong fields',
        show: {
          type: 'eq', title: 'Strong field: the fine structure is the perturbation', size: 'sm',
          lines: [
            { tex: '\\Ham^0 = \\Ham_{\\text{Bohr}} + \\Ham_Z, \\qquad \\text{perturbation: } \\Ham_{\\text{fs}}', at: 1 },
            { tex: '|n\\,l\\,m_l\\,m_s\\rangle: \\qquad \\Ham_Z = \\mu_B B\\,\\big(m_l + 2m_s\\big)', note: 'definite $L_z$ and $S_z$, so this is exact', at: 2 },
            { tex: 'E \\approx E_n + \\mu_B B\\,\\big(m_l + 2m_s\\big) + \\langle\\Ham_{\\text{fs}}\\rangle', note: 'in these states $\\langle\\vb L\\cdot\\vb S\\rangle = \\hbar^2 m_lm_s$', at: 3, box: true },
            { tex: 'n = 2: \\qquad m_l + 2m_s = 2,\\ 1,\\ 0,\\ -1,\\ -2', note: 'eight states in five bundles', at: 4 }
          ]
        },
        say: ['Now the opposite limit.', 'In a strong field, the field wins. The unperturbed problem is the Bohr atom plus the field, and the fine structure is the small perturbation.', 'The natural states have definite m sub l and m sub s, so their magnetic energy is exact: mu sub B times B, times m sub l plus two m sub s.', 'The fine structure adds a small first-order average. In the spin-orbit term, only the z parts of L and S survive it.', 'For n equals two, m sub l plus two m sub s runs from two down to minus two, so the eight states gather into five bundles.'],
        hold: 1
      },
      {
        show: {
          type: 'sim', title: 'The same level, up to four tesla', sim: 'zeeman',
          config: { n: 2, B: 0, bmax: 4, strong: true, reveal: true, anim: [{ at: 1, to: { B: 4 }, dur: 6, delay: 0.3 }] }
        },
        say: ['Here is the same atom up to four tesla, with thin lines for the strong-field formula.', 'Past about a tesla the levels reorganize. By four tesla they form five bundles along the thin lines, labeled on the right by m sub l plus two m sub s.', 'Near one tesla, the exact curves bend smoothly from one pattern to the other.']
      },
      {
        show: {
          type: 'eq', title: 'Every field at once: small matrices', size: 'sm',
          lines: [
            { tex: '\\big[J_z,\\, \\Ham_{\\text{fs}}\\big] = 0, \\qquad \\big[J_z,\\, \\Ham_Z\\big] = 0', note: 'both terms keep $m_j$', at: 1 },
            { tex: '\\big[L^2,\\, \\Ham_{\\text{fs}}\\big] = 0, \\qquad \\big[L^2,\\, \\Ham_Z\\big] = 0', note: 'both terms keep $l$', at: 2 },
            { tex: 'n = 2: \\quad \\text{eight states} \\;\\to\\; \\text{blocks of size 1 or 2}', note: 'only $2P$ states with the same $m_j = \\pm\\tfrac12$ mix', at: 3, box: true }
          ]
        },
        say: ['The exact curves come from diagonalizing the fine structure and the field together.', 'Both terms commute with J z, so both keep m sub j.', 'Both commute with L squared, so both keep l.', 'So only states with the same l and m sub j mix. In n equals two that leaves a few two by two matrices, the ones the simulation diagonalized. Worked example two does one by hand.']
      },
      {
        show: {
          type: 'table', title: 'Checking both limits against the exact energies',
          head: ['Field $B$', 'Exact', 'Weak-field formula', 'Strong-field formula'],
          rows: [['0.05 T', '−9.35', '−9.39', '−23.52'], ['0.2 T', '−3.00', '−3.60', '−14.84'], ['1 T', '+37.25', '+27.27', '+31.47'], ['4 T', '+206.95', '+143.04', '+205.12']],
          at: [1, 1, 3, 2],
          note: 'Energy in $\\mu$eV, measured from $E_2$, of the state that starts as $2P_{3/2}$ with $m_j = +\\tfrac12$.', noteAt: 0
        },
        say: ['How good are the limits? Follow the state that starts as two P three halves, with m sub j equal to one half.', 'At a twentieth of a tesla, the weak-field formula is within a twentieth of a micro electron volt. The strong-field formula is far off.', 'At four tesla the roles reverse: the strong-field formula is within two micro electron volts, and the weak-field one is off by about sixty.', 'Near one tesla, both formulas miss, by about six and ten micro electron volts.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A field adds $\\Ham_Z = \\mu_B B\\,(L_z + 2S_z)/\\hbar$, with $\\mu_B = 5.79\\times10^{-5}$ eV/T. The spin counts twice.',
            'Weak or strong means $\\mu_B B$ below or above the fine-structure splitting: the crossover for $n = 2$ is near $0.8$ T.',
            'Weak field: $E = E_{nj} + g_J\\,\\mu_B B\\,m_j$, with the Landé factor $g_J$.',
            'Strong field: $E \\approx E_n + \\mu_B B\\,(m_l + 2m_s)$. In between, diagonalize the fine structure and the field together.'
          ]
        },
        say: ['To recap.', 'A magnetic field adds an energy proportional to L z plus two S z, in units of mu sub B times B. The spin counts twice.', 'Weak or strong means mu sub B times B below or above the fine-structure splitting. For n equals two, the crossover is near zero point eight tesla.', 'In a weak field, each level splits into evenly spaced sublevels, g sub J times mu sub B times B apart.', 'In a strong field, the energies follow m sub l plus two m sub s, and in between we diagonalize the two together. Next, a method that needs no solvable starting point: the variational principle.']
      }
    ],
    explore: [
      {
        sim: 'zeeman', title: 'Hydrogen in a magnetic field',
        config: { n: 2, B: 0.1, bmax: 1, weak: true },
        intro: 'Hydrogen’s $n = 2$ or $n = 3$ level in a field $B$, computed exactly inside the level: the fine structure and the Zeeman term $\\mu_B B(L_z + 2S_z)/\\hbar$ are diagonalized together in all $2n^2$ states. Energies are measured from the Bohr energy $E_n$, in micro electron volts. The thin lines are the weak-field (Landé) and strong-field ($m_l + 2m_s$) formulas.',
        tasks: [
          'With $n = 2$, the range 0 to 0.2 T, and the weak-field lines on, predict which sublevels follow their thin lines exactly at every field. (Which states have no partner with the same $l$ and the same $m_j$?) Then switch to the range 0 to 4 T and check.',
          'Predict the field at which $\\mu_B B$ equals the $n = 2$ fine-structure splitting of $45.3\\ \\mu$eV. Find it with the **ratio** readout, and watch the **regime** readout change on either side.',
          'Turn on the strong-field lines with the range 0 to 4 T. Label the five bundles at 4 T by $m_l + 2m_s$. Two bundles each hold one $2S$ and one $2P$ state. Which two, and why are their members still apart?',
          'Turn on the **Lamb shift**. Which level moves at $B = 0$, and by how much compared with the fine structure? Does it still matter at 4 T?',
          'Switch to $n = 3$, whose fine structure is smaller. Predict whether the ratio readout reaches 1 at a lower or a higher field than the 0.78 T of $n = 2$, then check.'
        ]
      }
    ],
    examples: [
      {
        title: 'The n = 2 sublevels in a 0.10 T field',
        prompt: 'A hydrogen atom in its $n = 2$ level sits in a field $B = 0.100$ T. (a) Is this a weak field? (b) Use the weak-field formula to find the energies of the four $2P_{3/2}$ sublevels, measured from $E_2$. (c) The exact energy of the $m_j = +\\tfrac12$ sublevel is $-7.30\\ \\mu$eV. Explain the difference. Use $\\mu_B = 5.788\\times10^{-5}$ eV/T; the $2P_{3/2}$ fine-structure shift is $-11.32\\ \\mu$eV, and the $2P$ fine-structure splitting is $45.28\\ \\mu$eV.',
        steps: [
          '**Compare the scales.** $\\mu_B B = (5.788\\times10^{-5}\\ \\text{eV/T})(0.100\\ \\text{T}) = 5.79\\ \\mu$eV. That is about an eighth of the $45.28\\ \\mu$eV splitting, so the field is weak, though not by a huge margin.',
          '**Landé factor.** For $2P_{3/2}$, $l = 1$ and $j = \\tfrac32$: $g_J = 1 + \\dfrac{\\tfrac{15}{4} - 2 + \\tfrac34}{2\\cdot\\tfrac{15}{4}} = 1 + \\dfrac{2.5}{7.5} = \\tfrac43$.',
          '**Spacing.** Neighboring sublevels differ by one unit of $m_j$, so they are $g_J\\mu_B B = \\tfrac43(5.79\\ \\mu\\text{eV}) = 7.72\\ \\mu$eV apart.',
          '**The four energies.** $E - E_2 = -11.32 + 7.72\\,m_j\\ \\mu$eV gives $+0.26$, $-7.46$, $-15.18$, and $-22.90\\ \\mu$eV for $m_j = \\tfrac32, \\tfrac12, -\\tfrac12, -\\tfrac32$.',
          '**Compare with the exact value.** For $m_j = +\\tfrac12$ the exact energy, $-7.30\\ \\mu$eV, lies $0.16\\ \\mu$eV above the weak-field value of $-7.46\\ \\mu$eV.',
          '**Why.** The field also connects $2P_{3/2}$ and $2P_{1/2}$ states with the same $m_j = \\tfrac12$, through a matrix element of size $\\tfrac{\\sqrt2}{3}\\mu_B B$. Second-order theory (Lesson 6.3) pushes the upper state up by $\\dfrac{\\tfrac29(\\mu_B B)^2}{45.28\\ \\mu\\text{eV}} = \\dfrac{\\tfrac29(5.79)^2}{45.28}\\ \\mu\\text{eV} = 0.16\\ \\mu$eV. That is the whole difference.',
          '**Exact lines.** The $m_j = \\pm\\tfrac32$ sublevels have no partner with the same $l$ and $m_j$, so for them the weak-field formula is exact at every field.'
        ],
        takeaway: 'Compare $\\mu_B B$ with the fine-structure splitting before choosing a formula. The leading error of the weak-field result is a second-order repulsion between sublevels with the same $m_j$.'
      },
      {
        title: 'One small matrix, both limits',
        prompt: 'Inside $2P$, the two states with $m_j = +\\tfrac12$ are $|m_l = 1, m_s = -\\tfrac12\\rangle$ and $|m_l = 0, m_s = +\\tfrac12\\rangle$. Measure energies from $E_2 + E_r^1$, the relativistic shift shared by all of $2P$, and write the spin–orbit term as $\\xi\\,\\vb L\\cdot\\vb S/\\hbar^2$, where $\\tfrac32\\xi = 45.28\\ \\mu$eV is the $2P$ splitting. Build the $2\\times2$ matrix of the spin–orbit term plus the Zeeman term, find its eigenvalues, and check the weak-field and strong-field limits.',
        steps: [
          '**Split the dot product.** $\\vb L\\cdot\\vb S = L_zS_z + \\tfrac12\\big(L_+S_- + L_-S_+\\big)$, with the ladder operators of Unit 4.',
          '**Diagonal entries.** $L_zS_z$ gives $\\hbar^2(1)(-\\tfrac12) = -\\tfrac12\\hbar^2$ for $|1, -\\tfrac12\\rangle$, and $0$ for $|0, +\\tfrac12\\rangle$. The Zeeman term adds $\\mu_B B(m_l + 2m_s)$, which is $0$ and $\\mu_B B$.',
          '**Off-diagonal entry.** Only $\\tfrac12L_+S_-$ turns $|0, +\\tfrac12\\rangle$ into $|1, -\\tfrac12\\rangle$: $L_+|m_l = 0\\rangle = \\sqrt2\\,\\hbar\\,|m_l = 1\\rangle$ and $S_-|{+\\tfrac12}\\rangle = \\hbar\\,|{-\\tfrac12}\\rangle$. So the entry is $\\tfrac12\\sqrt2\\,\\hbar^2 = \\hbar^2/\\sqrt2$, times $\\xi/\\hbar^2$.',
          '**The matrix.** With $x = \\mu_B B$: $\\;H = \\begin{pmatrix} -\\xi/2 & \\xi/\\sqrt2 \\\\ \\xi/\\sqrt2 & x \\end{pmatrix}$.',
          '**Eigenvalues.** For a symmetric $2\\times2$ matrix they are the average of the diagonal, plus or minus the square root of (half the difference of the diagonal)$^2$ + (off-diagonal)$^2$: $\\;E_\\pm = \\dfrac{x - \\xi/2}{2} \\pm \\sqrt{\\Big(\\dfrac{x + \\xi/2}{2}\\Big)^2 + \\dfrac{\\xi^2}{2}}$.',
          '**No field.** At $x = 0$: $E_\\pm = -\\tfrac{\\xi}{4} \\pm \\tfrac{3\\xi}{4}$, so $E_+ = \\tfrac{\\xi}{2}$ (this is $j = \\tfrac32$) and $E_- = -\\xi$ ($j = \\tfrac12$). They are split by $\\tfrac32\\xi$, the fine structure.',
          '**Weak field.** For small $x$ the square root is $\\tfrac{3\\xi}{4} + \\tfrac{x}{6}$, so $E_+ \\approx \\tfrac{\\xi}{2} + \\tfrac23x$ and $E_- \\approx -\\xi + \\tfrac13x$. The slopes are $\\tfrac23 = \\tfrac43\\cdot\\tfrac12$ and $\\tfrac13 = \\tfrac23\\cdot\\tfrac12$: exactly $g_Jm_j$ for the two levels.',
          '**Strong field.** For large $x$ the square root is $\\tfrac{x}{2} + \\tfrac{\\xi}{4}$, so $E_+ \\to x$ and $E_- \\to -\\tfrac{\\xi}{2}$. These are $\\mu_B B(m_l + 2m_s)$ with $m_l + 2m_s = 1$ and $0$, plus the spin–orbit average $\\xi m_lm_s$, which is $0$ and $-\\tfrac{\\xi}{2}$.'
        ],
        takeaway: 'Because the fine structure and the field both keep $m_j$ and $l$, the exact problem breaks into $2\\times2$ blocks. One block holds the Landé slopes, the strong-field bundles, and everything in between.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Landé factor',
        prompt: 'Find the Landé factor $g_J$ of the $3D_{5/2}$ level of hydrogen ($l = 2$, $j = \\tfrac52$).',
        answer: 1.2, tol: 0.005,
        hints: ['Use $g_J = 1 + \\dfrac{j(j+1) - l(l+1) + \\frac34}{2j(j+1)}$, with $j(j+1) = \\tfrac{35}{4}$ and $l(l+1) = 6$.'],
        solution: '$j(j+1) = \\tfrac52\\cdot\\tfrac72 = \\tfrac{35}{4}$ and $l(l+1) = 6$. The numerator is $\\tfrac{35}{4} - 6 + \\tfrac34 = \\tfrac{35 - 24 + 3}{4} = \\tfrac72$, and the denominator is $2\\cdot\\tfrac{35}{4} = \\tfrac{35}{2}$. So $g_J = 1 + \\tfrac72\\cdot\\tfrac{2}{35} = 1 + \\tfrac15 = 1.2$. The spin points along the orbit here ($j = l + \\tfrac12$), so $g_J > 1$; with $l = 2$ the orbit dominates and $g_J$ stays close to 1.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Counting sublevels',
        prompt: 'In a weak field, into how many sublevels does the $3P_{3/2}$ level of hydrogen split, and how are they spaced?',
        choices: ['4 sublevels, evenly spaced by $\\tfrac43\\mu_B B$', '3 sublevels, evenly spaced by $\\mu_B B$', '4 sublevels, evenly spaced by $\\mu_B B$', '6 sublevels, unevenly spaced'],
        answer: 0,
        why: ['Right: $2j + 1 = 4$ values of $m_j$, and $g_J = \\tfrac43$ for $l = 1$, $j = \\tfrac32$, whatever $n$ is.', 'Three sublevels would need $j = 1$, which an electron with spin one half cannot have.', 'The count is right, but the spacing is $g_J\\mu_B B$, and $g_J \\ne 1$ here.', 'In the weak-field limit each level splits into $2j + 1$ evenly spaced sublevels.'],
        hints: ['The number of sublevels is the number of $m_j$ values. The spacing is $g_J\\mu_B B$, and $g_J$ depends on $l$ and $j$ only.'],
        solution: 'With $j = \\tfrac32$ there are $2j + 1 = 4$ values of $m_j$. The Landé factor depends only on $l$ and $j$, so it is $\\tfrac43$, the same as for $2P_{3/2}$. The four sublevels are evenly spaced by $\\tfrac43\\mu_B B$. Only their common center, $E_{3,3/2}$, differs from the $n = 2$ case.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Spin flip',
        prompt: 'Hydrogen atoms in the ground state $1S_{1/2}$ sit in a field of $0.350$ T. What photon frequency matches the energy difference between the two sublevels ($m_j = +\\tfrac12$ and $-\\tfrac12$)? Give the answer in GHz. Use $\\mu_B = 5.788\\times10^{-5}$ eV/T and $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 9.80, tol: 0.01, units: 'GHz',
        hints: ['For an $S_{1/2}$ level, $l = 0$ and $g_J = 2$.', 'The sublevels differ by one unit of $m_j$: $\\Delta E = g_J\\mu_B B$. Then $f = \\Delta E/h$.'],
        solution: 'For $l = 0$, $j = \\tfrac12$: $g_J = 1 + \\dfrac{\\frac34 + \\frac34}{\\frac32} = 2$. So $\\Delta E = 2\\mu_B B = 2(5.788\\times10^{-5})(0.350)\\ \\text{eV} = 4.05\\times10^{-5}$ eV, and $f = \\dfrac{4.05\\times10^{-5}}{4.136\\times10^{-15}}\\ \\text{Hz} = 9.80\\times10^9$ Hz $= 9.80$ GHz. This is the microwave band used in electron spin resonance. In real hydrogen, the proton’s magnetic moment splits this line into two, about 1.4 GHz apart.'
      },
      {
        id: 'p4', level: 2, type: 'multi', tag: 'Straight lines',
        prompt: 'Which of these $n = 2$ sublevels have energies that are exactly straight lines in $B$, at every field strength? Select all that apply.',
        choices: ['$2S_{1/2}$, $m_j = +\\tfrac12$', '$2S_{1/2}$, $m_j = -\\tfrac12$', '$2P_{3/2}$, $m_j = +\\tfrac32$', '$2P_{3/2}$, $m_j = +\\tfrac12$', '$2P_{1/2}$, $m_j = -\\tfrac12$'],
        answer: [0, 1, 2],
        hints: ['A state can bend only if the field mixes it with another state. Only states with the same $l$ and the same $m_j$ mix.', 'How many $l = 0$ states have $m_j = +\\tfrac12$? How many $l = 1$ states have $m_j = +\\tfrac32$?'],
        solution: 'The fine structure and the field both keep $l$ and $m_j$, so a state can bend only if another state shares both. For $l = 0$ there is just one state for each $m_j = \\pm\\tfrac12$, so both $2S_{1/2}$ sublevels are straight lines, $E_{2,1/2} \\pm \\mu_B B$, at every field. For $l = 1$, $m_j = +\\tfrac32$ can be made only as $m_l = 1$ with spin up, so that state is alone too and stays straight. The $2P$ states with $m_j = \\pm\\tfrac12$ come in pairs ($2P_{3/2}$ with $2P_{1/2}$), which repel and bend.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Crossover field',
        prompt: 'At what field does $\\mu_B B$ equal the splitting between $3P_{3/2}$ and $3P_{1/2}$ in hydrogen? Use the fine-structure shift $E^1_{\\text{fs}} = \\dfrac{E_n^2}{2mc^2}\\Big(3 - \\dfrac{4n}{j + \\frac12}\\Big)$ with $E_3 = -1.5117$ eV, $mc^2 = 0.511$ MeV, and $\\mu_B = 5.788\\times10^{-5}$ eV/T. Give the answer in tesla.',
        answer: 0.232, tol: 0.01, units: 'T',
        hints: ['For $n = 3$, the bracket is $3 - 12 = -9$ for $j = \\tfrac12$ and $3 - 6 = -3$ for $j = \\tfrac32$.', 'The splitting is $6\\,E_3^2/2mc^2$. Divide it by $\\mu_B$.'],
        solution: '$\\dfrac{E_3^2}{2mc^2} = \\dfrac{(1.5117)^2}{1.022\\times10^6}$ eV $= 2.236\\times10^{-6}$ eV. The brackets are $-9$ for $j = \\tfrac12$ and $-3$ for $j = \\tfrac32$, so the splitting is $6(2.236\\ \\mu\\text{eV}) = 13.42\\ \\mu$eV. Then $B = \\dfrac{13.42\\times10^{-6}\\ \\text{eV}}{5.788\\times10^{-5}\\ \\text{eV/T}} = 0.232$ T. The fine structure shrinks as $1/n^3$, so the higher level reaches the strong-field regime at a smaller field than the $0.78$ T of $n = 2$.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'Landé factor for j = l − ½',
        prompt: 'Find the Landé factor for a level with $j = l - \\tfrac12$ (and $l \\ge 1$), simplified as far as possible. Enter $g_J$ in terms of `l`.',
        answer: '2*l/(2*l + 1)', vars: { l: [1, 6] }, placeholder: '(...)/(2*l + 1)',
        hints: ['Substitute $j = l - \\tfrac12$: then $j(j+1) = (l - \\tfrac12)(l + \\tfrac12) = l^2 - \\tfrac14$.', 'The numerator $j(j+1) - l(l+1) + \\tfrac34$ becomes $-l + \\tfrac12$.'],
        solution: 'With $j = l - \\tfrac12$, $j(j+1) = l^2 - \\tfrac14$. The numerator is $l^2 - \\tfrac14 - l^2 - l + \\tfrac34 = \\tfrac12 - l = -\\tfrac12(2l - 1)$, and the denominator is $2(l^2 - \\tfrac14) = \\tfrac12(2l - 1)(2l + 1)$. Their ratio is $-\\dfrac{1}{2l + 1}$, so $g_J = 1 - \\dfrac{1}{2l + 1} = \\dfrac{2l}{2l + 1}$. For $l = 1$ this is $\\tfrac23$, the $2P_{1/2}$ value. The partner level $j = l + \\tfrac12$ has $g_J = \\dfrac{2l + 2}{2l + 1}$: the spin adds to one and subtracts from the other, and the two factors average to exactly 1.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A true crossing',
        prompt: 'As the field rises, the $2S_{1/2}$, $m_j = +\\tfrac12$ sublevel climbs, and the $2P_{3/2}$, $m_j = -\\tfrac32$ sublevel falls. At what field do their energies become equal? At $B = 0$, $2S_{1/2}$ sits $45.28\\ \\mu$eV below $2P_{3/2}$; use $\\mu_B = 5.788\\times10^{-5}$ eV/T. Give the answer in tesla.',
        answer: 0.261, tol: 0.01, units: 'T',
        hints: ['Both of these sublevels are exact straight lines at every field (see the multiple-select problem). Find their slopes $g_Jm_j\\mu_B$.', '$2S_{1/2}$, $m_j = +\\tfrac12$ rises at $2\\cdot\\tfrac12 = 1$ times $\\mu_B B$; $2P_{3/2}$, $m_j = -\\tfrac32$ falls at $\\tfrac43\\cdot\\tfrac32 = 2$ times $\\mu_B B$.'],
        solution: 'Neither state has a partner with the same $l$ and $m_j$, so both energies are exact straight lines. Measured from $2P_{3/2}$ at zero field, $E_S = -45.28\\ \\mu\\text{eV} + \\mu_B B$ and $E_P = -2\\mu_B B$. They are equal when $3\\mu_B B = 45.28\\ \\mu$eV, so $\\mu_B B = 15.09\\ \\mu$eV and $B = \\dfrac{15.09\\times10^{-6}}{5.788\\times10^{-5}}$ T $= 0.261$ T. This is a true crossing, not an avoided one: the two states differ in both $l$ and $m_j$, so nothing couples them.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Between the limits',
        prompt: 'Use the matrix of worked example 2, with $\\xi = 30.19\\ \\mu$eV. At $B = 0.5215$ T the Zeeman energy $x = \\mu_B B$ equals $\\xi$. Find the energy difference $E_+ - E_-$ between the two $m_j = +\\tfrac12$ states of $2P$, in $\\mu$eV, and compare it with the weak-field and strong-field predictions.',
        answer: 62.24, tol: 0.005, units: 'μeV',
        hints: ['$E_+ - E_- = 2\\sqrt{\\Big(\\dfrac{x + \\xi/2}{2}\\Big)^2 + \\dfrac{\\xi^2}{2}}$.', 'With $x = \\xi$ this is $2\\xi\\sqrt{\\tfrac{9}{16} + \\tfrac12} = \\tfrac{\\sqrt{17}}{2}\\,\\xi$.'],
        solution: 'With $x = \\xi$: $\\Big(\\dfrac{x + \\xi/2}{2}\\Big)^2 = \\dfrac{9\\xi^2}{16}$, and adding $\\dfrac{\\xi^2}{2} = \\dfrac{8\\xi^2}{16}$ gives $\\dfrac{17\\xi^2}{16}$. So $E_+ - E_- = 2\\cdot\\dfrac{\\sqrt{17}}{4}\\,\\xi = 2.062\\,\\xi = 62.24\\ \\mu$eV. The weak-field formula predicts $\\tfrac32\\xi + (\\tfrac23 - \\tfrac13)x = 1.83\\,\\xi = 55.3\\ \\mu$eV, and the strong-field formula $x + \\tfrac{\\xi}{2} = 1.5\\,\\xi = 45.3\\ \\mu$eV. Both miss: at this field neither limit holds, and the levels repel more than either formula allows.'
      }
    ],
    keyIdeas: [
      'An orbit is a current loop with moment $-(e/2m)\\vb L$; the spin’s moment is $-g_s(e/2m)\\vb S$ with $g_s = 2$. Together they give $\\Ham_Z = \\mu_B B(L_z + 2S_z)/\\hbar$, with the Bohr magneton $\\mu_B = e\\hbar/2m = 5.79\\times10^{-5}$ eV/T.',
      'Weak or strong is decided by $\\mu_B B$ against the fine-structure splitting. For hydrogen’s $n = 2$ level the crossover is near $0.8$ T; the Bohr gaps are far larger, so $n$ never changes.',
      'In a weak field the good labels are $j$ and $m_j$, and each level splits into $2j + 1$ sublevels $E_{nj} + g_J\\mu_B B\\,m_j$. The Landé factor $g_J$ comes from the spin’s average along $\\vb J$.',
      'In a strong field the good labels are $m_l$ and $m_s$, and $E \\approx E_n + \\mu_B B(m_l + 2m_s)$. At any field, only states with the same $l$ and $m_j$ mix, so the exact problem reduces to small matrices.'
    ],
    equations: [
      { label: 'Zeeman Hamiltonian', tex: '\\Ham_Z = \\frac{\\mu_B B}{\\hbar}\\,(L_z + 2S_z), \\qquad \\mu_B = \\frac{e\\hbar}{2m}' },
      { label: 'Weak-field shift', tex: 'E^1_Z = g_J\\,\\mu_B B\\,m_j' },
      { label: 'Landé factor', tex: 'g_J = 1 + \\frac{j(j+1) - l(l+1) + \\frac34}{2j(j+1)}' },
      { label: 'Strong-field energies', tex: 'E \\approx E_n + \\mu_B B\\,(m_l + 2m_s)' }
    ],
    terms: [
      { term: 'Zeeman effect', def: 'The splitting of atomic energy levels, and so of spectral lines, by an external magnetic field.' },
      { term: 'Bohr magneton', def: 'The unit of atomic magnetic moment, $\\mu_B = e\\hbar/2m = 5.788\\times10^{-5}$ eV/T.' },
      { term: 'Spin g factor', def: 'The number $g_s \\approx 2$ in the spin magnetic moment $-g_s(e/2m)\\vb S$: per unit of angular momentum, spin is twice as magnetic as an orbit.' },
      { term: 'Landé factor', def: 'The number $g_J$ in the weak-field shift $g_J\\mu_B B\\,m_j$, fixed by $l$, $s$, and $j$.' },
      { term: 'Projection theorem', def: 'Inside one level of definite $j$, the average of a vector such as $\\vb S$ equals its projection on $\\vb J$: $(\\langle\\vb S\\cdot\\vb J\\rangle/\\langle J^2\\rangle)\\,\\langle\\vb J\\rangle$.' },
      { term: 'Paschen–Back regime', def: 'The strong-field limit, where $\\mu_B B$ exceeds the fine structure and $m_l$ and $m_s$ replace $j$ and $m_j$ as the good labels.' }
    ],
    further: [
      'Astronomers use the same splitting to measure magnetic fields far away. In 1908 George Ellery Hale found split lines in the light of sunspots, the first detection of a magnetic field outside the Earth.',
      'The proton’s own magnetic moment adds a much smaller hyperfine splitting. In the ground state it is $5.9\\ \\mu$eV, the 21-centimeter line of radio astronomy.'
    ]
  });

  // ======================================================================
  // 6.7 The variational principle
  // ======================================================================
  QM.lesson({
    id: 'q6l7',
    title: 'The variational principle',
    hook: 'Any trial wave function gives an upper bound on the ground-state energy, and tuning the guess tightens the bound.',
    objectives: [
      'Prove that $\\langle H\\rangle \\ge E_{\\text{gs}}$ for every normalized trial state, and say when equality holds.',
      'Compute $E(b) = \\mel{\\psi_b}{\\Ham}{\\psi_b}$ for a Gaussian family with the Gaussian integrals of Part I, and minimize it.',
      'Explain why a Gaussian is exact for the oscillator, close for the quartic well, and poor for the delta well.',
      'Judge a trial function by the features it shares with the true state, and use the fact that energy errors are second order.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.7', title: 'The variational principle', sub: 'Guess a wave function, and get a guaranteed upper bound' },
        say: ['Perturbation theory needs a solvable problem nearby. Often there is none.', 'The variational principle needs only a guess. Pick any wave function, compute one number, and you have an upper bound on the ground-state energy.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The principle', 'Why it holds, in three short steps', 'Tuning a guess: minimize over a family', 'Gaussians in the oscillator and in a quartic well', 'A guess that misses a feature: the delta well'] },
        say: ['Here is the plan.', 'First, the principle itself.', 'Then a proof that uses nothing but the expansion in eigenstates.', 'Next, how to tune a guess: give it a parameter and minimize.', 'We try Gaussians in the oscillator, where the method is exact, and in a quartic well, where no exact formula exists.', 'Finally, a well where a smooth guess misses a sharp feature, and pays for it.'],
        hold: 1
      },
      {
        section: 'The principle',
        show: { type: 'big', kicker: 'THE VARIATIONAL PRINCIPLE', text: 'Any normalized $\\psi$ gives $\\;\\langle H\\rangle \\ge E_{\\text{gs}}$', sub: 'Here $\\langle H\\rangle = \\mel{\\psi}{\\Ham}{\\psi}$. Equality holds only when $\\psi$ is the ground state itself.', subAt: 1 },
        say: ['Here is the principle. Take any normalized wave function, and compute the expectation value of the Hamiltonian in it.', 'The result can never be below the true ground-state energy, E sub g s. It equals it only when the guess is exactly the ground state.', 'So every guess gives an upper bound, and a better guess gives a lower, tighter one.'],
        hold: 1
      },
      {
        section: 'Why it holds',
        show: {
          type: 'eq', title: 'What we use: the expansion in eigenstates', size: 'sm',
          lines: [
            { tex: '\\Ham\\,\\psi_n = E_n\\,\\psi_n, \\qquad E_0 \\le E_1 \\le E_2 \\le \\cdots', note: 'eigenstates we never need to know; $E_0 = E_{\\text{gs}}$', at: 1 },
            { tex: '\\psi = \\sum_n c_n\\,\\psi_n, \\qquad c_n = \\braket{\\psi_n}{\\psi}', note: 'expand in the orthonormal eigenstates (Lesson 3.5)', at: 2 },
            { tex: '\\braket{\\psi}{\\psi} = \\sum_n |c_n|^2 = 1', note: 'for a normalized $\\psi$', at: 3 }
          ]
        },
        say: ['The proof needs one tool from earlier units.', 'The Hamiltonian has eigenstates psi sub n, with energies E sub n listed from the lowest, E sub zero, upward. We never need to know what they are.', 'Any wave function can be expanded in them, as in Lesson 3.5. The coefficient c sub n is the inner product of psi sub n with psi.', 'If psi is normalized, the squared sizes of the coefficients add to one.']
      },
      {
        show: {
          type: 'eq', title: 'Step one: the energy is an average', size: 'sm',
          lines: [
            { tex: '\\langle H\\rangle = \\Big\\langle \\sum_m c_m\\psi_m \\,\\Big|\\, \\Ham \\,\\Big|\\, \\sum_n c_n\\psi_n \\Big\\rangle', note: 'insert the expansion on both sides', at: 0 },
            { tex: '= \\sum_m\\sum_n c_m^*\\,c_n\\,E_n\\,\\braket{\\psi_m}{\\psi_n}', note: '$\\Ham\\psi_n = E_n\\psi_n$; the left side brings conjugates', at: 1 },
            { tex: '= \\sum_n |c_n|^2\\,E_n', note: '$\\braket{\\psi_m}{\\psi_n} = \\delta_{mn}$ keeps only $m = n$', at: 2, box: true }
          ]
        },
        say: ['Step one. Insert the expansion on both sides of the expectation value.', 'Let H act to the right, turning each psi sub n into E sub n times psi sub n. The coefficients on the left come out as complex conjugates.', 'Orthonormality removes every term with m different from n. What remains is a sum of the energies, each weighted by the squared size of its coefficient.', 'In words: the expectation value of the energy is a weighted average of the true energies.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Steps two and three: an average sits above the floor', size: 'sm',
          lines: [
            { tex: 'E_n \\ge E_0 \\quad \\text{for every } n', at: 0 },
            { tex: '\\sum_n |c_n|^2\\,E_n \\;\\ge\\; \\sum_n |c_n|^2\\,E_0', note: 'each weight $|c_n|^2$ is zero or positive', at: 1 },
            { tex: '= E_0\\sum_n |c_n|^2 = E_0', note: 'the weights add to one', at: 2 },
            { tex: '\\langle H\\rangle \\;\\ge\\; E_0 = E_{\\text{gs}}', note: 'equality only if all the weight sits on $\\psi_0$', at: 3, box: true }
          ]
        },
        say: ['Step two. Every energy is at least the lowest one, E sub zero.', 'Replace each E sub n in the sum by E sub zero. Since every weight is zero or positive, the sum can only get smaller.', 'Step three. Pull E sub zero out of the sum. The weights add to one, so what remains is just E sub zero.', 'So the expectation value of H is at least the ground-state energy. Equality needs every weight but the first to vanish, which makes psi the ground state.', 'In words: an average can never be smaller than the smallest thing being averaged.'],
        hold: 1.5,
        ask: { q: 'A trial function is not normalized: $\\braket{\\psi}{\\psi} = 2$. Which number is an upper bound on $E_{\\text{gs}}$?', choices: ['$\\mel{\\psi}{\\Ham}{\\psi}$', '$\\mel{\\psi}{\\Ham}{\\psi}/2$', '$2\\,\\mel{\\psi}{\\Ham}{\\psi}$', '$\\mel{\\psi}{\\Ham}{\\psi}/4$'], answer: 1, explain: 'The proof needs a normalized state. The normalized version of $\\psi$ is $\\psi/\\sqrt2$, and $\\mel{\\psi/\\sqrt2}{\\Ham}{\\psi/\\sqrt2} = \\tfrac12\\mel{\\psi}{\\Ham}{\\psi}$. In general the bound is $\\mel{\\psi}{\\Ham}{\\psi}/\\braket{\\psi}{\\psi}$.' }
      },
      {
        show: {
          type: 'canvas', title: 'Weights on the levels, and their average',
          setup(g) {
            // weights |c_n|^2 of the normalized Gaussian e^{-b x^2} on oscillator states (hbar = m = omega = 1)
            const N = g.N, bs = [], ws = [], M = 900, h = 16 / M;
            for (let k = 0; k <= 40; k++) {
              const b = 6 * Math.pow(0.5 / 6, k / 40), nb = Math.pow(2 * b / PI, 0.25), w = [];
              for (let n = 0; n <= 10; n++) { let sm = 0; for (let i = 0; i <= M; i++) { const x = -8 + i * h; sm += (i === 0 || i === M ? 0.5 : 1) * N.hoPsi(n, x) * nb * Math.exp(-b * x * x); } w.push(Math.pow(sm * h, 2)); }
              bs.push(b); ws.push(w);
            }
            g.state.bs = bs; g.state.ws = ws;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const u = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 0.4) / 4.5) : 0, k = Math.round(40 * u);
            const b = st.bs[k], w = st.ws[k], Hb = b / 2 + 1 / (8 * b);
            const F = g.frame(130, 175, 540, 430, [-3.2, 3.2], [0, 3.7]);
            const xs = g.N.linspace(-3.2, 3.2, 300);
            g.potential(F, xs, Array.from(xs).map(x => x * x / 2), { alpha: 0.5 });
            for (let n = 0; n <= 3; n++) { const E = n + 0.5, xt = Math.sqrt(2 * E); g.hline(F, E, { color: n === 0 ? c.teal : c.fg3, width: n === 0 ? 2 : 1.2, x0: -xt, x1: xt }); g.tex('lv' + n, n === 0 ? 'E_0 = \\tfrac12\\hbar\\omega' : 'E_' + n, F.x + F.w + 12, F.Y(E), { size: 21, color: n === 0 ? c.teal : c.fg3, anchor: 'w' }); }
            const nb = Math.pow(2 * b / PI, 0.25), ys = Array.from(xs).map(x => Hb + 0.42 * nb * Math.exp(-b * x * x));
            const aH = g.alpha(s, 1);
            g.hline(F, Hb, { color: c.gold, width: 2.4, alpha: aH });
            g.path(F, xs, ys, { color: c.purple, width: 3 });
            g.md('hv', '$\\langle H\\rangle = ' + Hb.toFixed(3) + '\\,\\hbar\\omega$', F.X(-3.1), F.Y(Hb) - 22, { size: 22, color: c.gold, anchor: 'w', alpha: aH });
            g.md('tb', 'guess $e^{-bx^2}$ with $b = ' + b.toFixed(2) + '\\,m\\omega/\\hbar$', F.X(0), F.y - 18, { size: 21, color: c.purple });
            // weights
            const B = g.frame(840, 240, 340, 300, [-0.7, 10.7], [0, 1.05]);
            g.text('weights |cₙ|² on each level', B.x, B.y - 30, { font: 'heading', size: 21, color: c.fg2 });
            g.line(B.x, B.Y(0), B.x + B.w, B.Y(0), { color: c.axis, width: 1.5 });
            for (let n = 0; n <= 10; n++) {
              const v = w[n];
              if (v > 2e-4) g.rect(B.X(n) - 12, B.Y(v), 24, B.Y(0) - B.Y(v), { fill: n === 0 ? c.teal : c.purple });
              g.text(String(n), B.X(n), B.Y(0) + 18, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
              if (n % 2 === 0 && n <= 4 && v > 0.005) g.text(v.toFixed(2), B.X(n), B.Y(v) - 14, { font: 'mono', size: 14, color: c.fg2, align: 'center' });
            }
            g.text('level n', B.x + B.w / 2, B.Y(0) + 44, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            g.md('odd', 'Odd levels get nothing: the guess is even.', B.x + B.w / 2, B.Y(0) + 84, { size: 19, color: c.fg3, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Watch the weights in the oscillator. The purple curve is a Gaussian guess that is too narrow, and the bars show its weights on the energy levels.', 'The weighted average, the gold line, sits well above the ground level.', 'Now widen the guess. Weight drains into the ground state, and the average sinks toward the floor. It touches the floor only when the guess becomes the ground state.']
      },
      {
        section: 'Tuning a guess',
        show: {
          type: 'eq', title: 'The method: a family of guesses', size: 'sm',
          lines: [
            { tex: '\\psi_b(x): \\quad \\text{a family of guesses, labeled by a parameter } b', at: 1 },
            { tex: 'E(b) = \\mel{\\psi_b}{\\Ham}{\\psi_b} \\;\\ge\\; E_{\\text{gs}} \\quad \\text{for every } b', note: 'each member gives its own bound', at: 2 },
            { tex: '\\frac{\\dd E}{\\dd b} = 0 \\;\\Rightarrow\\; b_\\star, \\qquad E(b_\\star) = \\text{the best bound in the family}', note: 'minimize, as in calculus', at: 3, box: true }
          ]
        },
        say: ['Now put the principle to work.', 'Choose a whole family of guesses, labeled by a parameter b. A Gaussian of adjustable width is the classic choice.', 'Every member of the family gives an upper bound, so compute the energy as a function of b.', 'Then minimize it, by setting the derivative to zero, exactly as in calculus. The minimum is the best bound this family can give.']
      },
      {
        section: 'Gaussians',
        show: {
          type: 'eq', title: 'A Gaussian in the oscillator: the averages', size: 'sm',
          lines: [
            { tex: '\\psi_b(x) = \\Big(\\frac{2b}{\\pi}\\Big)^{1/4} e^{-bx^2}', note: 'normalized, since $\\int e^{-2bx^2}\\,\\dd x = \\sqrt{\\pi/2b}$ (Lesson M2.4)', at: 0 },
            { tex: '\\langle x^2\\rangle = \\frac{1}{4b}', note: 'the second moment of this Gaussian (Lesson M2.4)', at: 1 },
            { tex: '\\langle V\\rangle = \\tfrac12 m\\omega^2\\,\\langle x^2\\rangle = \\frac{m\\omega^2}{8b}', at: 2 },
            { tex: '\\langle T\\rangle = \\frac{\\hbar^2}{2m}\\int |\\psi_b\'|^2\\,\\dd x = \\frac{\\hbar^2}{2m}\\,4b^2\\langle x^2\\rangle = \\frac{\\hbar^2 b}{2m}', note: 'integrate by parts once; $\\psi_b\' = -2bx\\,\\psi_b$', at: 3, box: true }
          ]
        },
        say: ['Try it first on the oscillator, where we know the answer. The guess is a normalized Gaussian, e to the minus b x squared, normalized with the Gaussian integral of Lesson M2.4.', 'The same lesson gives the second moment: the average of x squared is one over four b.', 'So the average potential energy is one half m omega squared, times one over four b.', 'For the kinetic energy, integrate by parts once to get h-bar squared over two m, times the integral of the slope squared. The slope is minus two b x times psi, so the result is h-bar squared b over two m.']
      },
      {
        show: {
          type: 'canvas', title: 'Minimize: kinetic against potential',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 175, 560, 400, [0, 1.6], [0, 1.6]);
            g.grid(F, { yticks: [0, 0.5, 1, 1.5], xticks: [0, 0.5, 1, 1.5] });
            g.text('b  (units of mω/ħ)', F.x + F.w, F.y + F.h + 44, { font: 'heading', size: 18, color: c.fg2, align: 'right' });
            g.text('energy (units of ħω)', F.x, F.y - 24, { font: 'heading', size: 18, color: c.fg2 });
            const sw = k => (s.cue < k ? 0 : g.U.easeInOut((s.T - s.cues[k]) / 1.4));
            const T = b => b / 2, V = b => 1 / (8 * b), E = b => T(b) + V(b);
            g.fn(F, T, { color: c.teal, width: 2.6, upto: sw(0), from: 0.02 });
            g.fn(F, V, { color: c.coral, width: 2.6, upto: sw(0), from: 0.079 });
            g.tex('lT', '\\langle T\\rangle', F.X(1.45), F.Y(T(1.45)) + 28, { size: 24, color: c.teal, alpha: g.alpha(s, 0, 1.2) });
            g.tex('lV', '\\langle V\\rangle', F.X(0.14) + 18, F.Y(V(0.14)), { size: 24, color: c.coral, anchor: 'w', alpha: g.alpha(s, 0, 1.2) });
            g.fn(F, E, { color: c.purple, width: 3.2, upto: sw(1), from: 0.084 });
            g.tex('lE', 'E(b)', F.X(1.2), F.Y(E(1.2)) - 28, { size: 26, color: c.purple, alpha: g.alpha(s, 1, 1.2) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.vline(F, 0.5, { color: c.fg3, width: 1.4, y0: 0, y1: 0.5, alpha: a2 });
              g.dot(F.X(0.5), F.Y(0.5), { r: 9, color: c.gold, alpha: a2 });
              g.dot(F.X(0.5), F.Y(0.25), { r: 6, color: c.teal, alpha: a2 });
            }
            const X0 = 800;
            g.tex('m1', 'E(b) = \\frac{\\hbar^2 b}{2m} + \\frac{m\\omega^2}{8b}', X0, 215, { size: 30, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('m2', '\\frac{\\dd E}{\\dd b} = \\frac{\\hbar^2}{2m} - \\frac{m\\omega^2}{8b^2} = 0', X0, 315, { size: 30, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('m3', 'b_\\star = \\frac{m\\omega}{2\\hbar}: \\quad \\langle T\\rangle = \\langle V\\rangle = \\tfrac14\\hbar\\omega', X0, 415, { size: 28, anchor: 'w', alpha: g.alpha(s, 2) });
            g.tex('m4', 'E_{\\min} = \\tfrac12\\hbar\\omega', X0, 510, { size: 36, anchor: 'w', color: c.gold, alpha: g.alpha(s, 3) });
            g.md('m4n', 'exact: the family contains the true ground state', X0, 562, { size: 20, color: c.fg3, anchor: 'w', alpha: g.alpha(s, 3) });
          }
        },
        say: ['Add the two. The kinetic energy, in teal, grows with b, because a narrower Gaussian has steeper sides. The potential energy, in coral, falls, because the particle stays nearer the bottom.', 'Their sum, in purple, has a minimum where the derivative vanishes: h-bar squared over two m equals m omega squared over eight b squared.', 'Solving gives b equals m omega over two h-bar. At that width, each part is a quarter of h-bar omega.', 'So the best bound is one half h-bar omega: the exact ground-state energy. It is exact because this family happens to contain the true ground state.'],
        hold: 1,
        ask: { q: 'You use the Gaussian family for the oscillator, and after some algebra your minimum comes out $0.47\\,\\hbar\\omega$. What should you conclude?', choices: ['The Gaussian works even better than expected', 'There is a mistake in the calculation', 'The oscillator’s ground energy is below $\\tfrac12\\hbar\\omega$', 'Variational estimates can dip slightly below the truth'], answer: 1, explain: 'No normalized trial function can give $\\langle H\\rangle < E_{\\text{gs}} = \\tfrac12\\hbar\\omega$. A value below the true ground energy always signals a mistake: a missing normalization, a dropped factor, or a sign error.' }
      },
      {
        show: {
          type: 'eq', title: 'A quartic well: no formula, but a bound', size: 'sm',
          lines: [
            { tex: '\\Ham = \\frac{p^2}{2m} + k\\,x^4', note: 'no closed-form ground state', at: 0 },
            { tex: '\\langle x^4\\rangle = 3\\,\\langle x^2\\rangle^2 = \\frac{3}{16b^2}', note: 'the fourth moment of a Gaussian (Lesson M5.4)', at: 1 },
            { tex: 'E(b) = \\frac{\\hbar^2 b}{2m} + \\frac{3k}{16b^2}', note: 'same kinetic energy as before', at: 2 },
            { tex: 'b_\\star^3 = \\frac{3mk}{4\\hbar^2}, \\qquad E_{\\min} = 0.6814\\,\\Big(\\frac{\\hbar^4 k}{m^2}\\Big)^{1/3}', note: 'set $\\dd E/\\dd b = 0$', at: 3, box: true }
          ]
        },
        say: ['Now a well with no exact formula: a quartic potential, k times x to the fourth.', 'We need the average of x to the fourth for a Gaussian. Lesson M5.4 listed it: three times the square of the average of x squared, which is three over sixteen b squared.', 'The kinetic energy is the same as before, so the energy as a function of b has just one new term.', 'Setting the derivative to zero gives b cubed equal to three m k over four h-bar squared. The best bound is zero point six eight one four, in the natural energy unit of this well.']
      },
      {
        show: {
          type: 'sim', title: 'The quartic well, live', sim: 'variational',
          config: { potential: 'quartic', trial: 'gauss', potentials: ['quartic'], trials: ['gauss'], b: 0.4, trace: true, anim: [{ at: 1, to: { b: 3.0 }, dur: 4.2, delay: 0.3 }, { at: 2, to: { b: 0.9086 }, dur: 2.6, delay: 0.2 }] }
        },
        say: ['Here is that calculation live, with h-bar, m, and k set to one. The purple curve is the energy as a function of b, and the teal line is the exact ground energy, found numerically.', 'As b sweeps, the dot rides the curve, and it never crosses the teal line.', 'At the minimum the bound is zero point six eight one, two percent above the true zero point six six eight. On the right, the best Gaussian is hard to tell from the exact state.']
      },
      {
        section: 'A missing feature',
        show: {
          type: 'eq', title: 'A Gaussian in the delta well', size: 'sm',
          lines: [
            { tex: 'V(x) = -\\alpha\\,\\delta(x), \\qquad E_{\\text{gs}} = -\\frac{m\\alpha^2}{2\\hbar^2}', note: 'the delta well of Lesson 2.14', at: 0 },
            { tex: '\\langle V\\rangle = -\\alpha\\,|\\psi_b(0)|^2 = -\\alpha\\sqrt{\\frac{2b}{\\pi}}', note: 'the delta function picks out the value at $x = 0$ (Lesson M5.4)', at: 1 },
            { tex: 'E(b) = \\frac{\\hbar^2 b}{2m} - \\alpha\\sqrt{\\frac{2b}{\\pi}}', note: 'same kinetic energy', at: 2 },
            { tex: 'b_\\star = \\frac{2m^2\\alpha^2}{\\pi\\hbar^4}, \\qquad E_{\\min} = -\\frac{m\\alpha^2}{\\pi\\hbar^2}', note: 'still a bound, but $36\\%$ above the truth', at: 3, box: true }
          ]
        },
        say: ['Finally, a well where a smooth guess struggles: the delta-function well of Lesson 2.14. Its exact ground-state energy is minus m alpha squared over two h-bar squared.', 'The delta function picks out the density at the origin, so the average potential energy is minus alpha times the Gaussian’s peak density.', 'The kinetic energy is the same as before.', 'Minimizing gives minus m alpha squared over pi h-bar squared. That is still an upper bound, but it sits thirty six percent above the truth.']
      },
      {
        show: {
          type: 'canvas', title: 'A cusp the Gaussian cannot make',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 190, 620, 400, [-3, 3], [-0.06, 1.12]);
            g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.Y(0), F.X(0), F.Y(-0.06) + 4, { color: c.potentialLine, width: 4 });
            g.tex('dl', 'V = -\\alpha\\,\\delta(x)', F.X(0) + 12, F.Y(-0.06) - 6, { size: 21, color: c.fg3, anchor: 'w' });
            [-3, -2, -1, 0, 1, 2, 3].forEach(v => g.text(mnus(v), F.X(v), F.Y(-0.06) + 20, { font: 'mono', size: 14, color: c.fg3, align: 'center' }));
            g.text('x  (units of ħ²/mα)', F.X(0), F.Y(-0.06) + 46, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            g.fn(F, x => Math.exp(-Math.abs(x)), { color: c.teal, width: 3.2, alpha: g.alpha(s, 0) });
            g.md('le', 'exact $e^{-|x|}$', F.X(1.25), F.Y(Math.exp(-1.25)) - 30, { size: 22, color: c.teal, anchor: 'w', alpha: g.alpha(s, 0) });
            const ag = g.alpha(s, 1);
            const bg = 2.6 + (2 / PI - 2.6) * (s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1] - 0.3) / 2.6) : 0);
            if (ag > 0) {
              const nb = Math.pow(2 * bg / PI, 0.25);
              g.fn(F, x => nb * Math.exp(-bg * x * x), { color: c.purple, width: 3, alpha: ag });
              g.md('lg', 'Gaussian, $b = ' + bg.toFixed(2) + '$', F.X(-1.1), F.Y(nb * Math.exp(-bg * 1.21)) - 34, { size: 22, color: c.purple, anchor: 'e', alpha: ag });
            }
            const ax = g.alpha(s, 2);
            if (ax > 0) [-2.6, -1.8, -1.1, -0.5, 0, 0.5, 1.1, 1.8, 2.6].forEach(x => g.dot(F.X(x), F.Y(Math.exp(-Math.abs(x))), { r: 6, color: c.coral, alpha: ax }));
            // energies
            const hx = 820;
            g.text('ground-state energy (units of mα²/ħ²)', hx, 230, { font: 'heading', size: 19, color: c.fg2 });
            g.md('e0', 'exact: $E_{\\text{gs}} = -0.500$', hx, 285, { size: 24, color: c.teal, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('e1', 'Gaussian: $E(b) = ' + mnus((bg / 2 - Math.sqrt(2 * bg / PI)).toFixed(3)) + '$', hx, 340, { size: 24, color: c.purple, anchor: 'w', alpha: ag });
            g.md('e1b', 'best: $-1/\\pi = -0.318$, 36 percent high', hx, 380, { size: 20, color: c.fg2, anchor: 'w', alpha: s.cue >= 1 ? g.U.ease((s.T - s.cues[1] - 3.0) / 0.6) : 0 });
            g.md('e2', 'exponential $e^{-b|x|}$ (dots): best $b = 1$', hx, 440, { size: 24, color: c.coral, anchor: 'w', alpha: ax });
            g.md('e2b', '$E = -0.500$: exact', hx, 480, { size: 20, color: c.fg2, anchor: 'w', alpha: ax });
          }
        },
        say: ['Why so poor? The true ground state, in teal, has a sharp cusp at the origin, exactly where the delta function acts.', 'The best Gaussian is smooth there. To keep a high density at the origin without a cusp, it must stay narrow, and narrowness costs kinetic energy.', 'A guess with the cusp built in, e to the minus b times the absolute value of x, lands exactly on the true state.']
      },
      {
        show: {
          type: 'cards', title: 'Three lessons about guessing', cols: 3,
          cards: [
            { k: '01 · Copy the features', head: 'Symmetry, cusps, tails', body: 'A guess that shares the true state’s features gives a tight bound. One that misses a feature, like the cusp, pays for it.', at: 1 },
            { k: '02 · Forgiving', head: 'Errors are second order', body: 'A wave-function error of size $\\epsilon$ raises the energy only at order $\\epsilon^2$. Worked example 2 measures it.', at: 2 },
            { k: '03 · One floor', head: 'The ground state', body: 'The guarantee is about the lowest energy. A guess bounds an excited level when it is orthogonal to every state below.', at: 3 }
          ]
        },
        say: ['Three lessons about guessing.', 'First, copy what you know about the true state: its symmetry, its cusps, how fast its tails fall off.', 'Second, the method is forgiving. A wave-function error of size epsilon raises the energy only at order epsilon squared, because the true state sits at the minimum.', 'Third, the guarantee is about the ground state. A guess bounds an excited level when it is orthogonal to every state below, for example by having a different symmetry.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'For any normalized $\\psi$, $\\langle H\\rangle = \\sum_n|c_n|^2E_n \\ge E_{\\text{gs}}$: a weighted average cannot fall below the lowest energy.',
            'Give a guess a parameter, compute $E(b)$, and minimize: the result is the best bound in that family.',
            'Gaussians are exact for the oscillator, 2 percent high for $x^4$, and 36 percent high for the delta well.',
            'Good guesses copy the true state’s features, and energy errors are only second order.'
          ]
        },
        say: ['To recap.', 'For any normalized trial function, the expectation value of H is a weighted average of the energies, so it never falls below the ground-state energy.', 'Give a guess a parameter, compute the energy as a function of it, and minimize. The result is the best bound in that family.', 'Gaussians are exact for the oscillator, two percent high for the quartic well, and thirty six percent high for the delta well.', 'Good guesses copy the true state’s features, and energy errors are only second order. Next, the method meets a real atom: helium.']
      }
    ],
    explore: [
      {
        sim: 'variational', title: 'Upper bounds from trial functions',
        config: { potential: 'quartic', trial: 'gauss', b: 0.5 },
        intro: 'Pick a potential and a family of trial functions, then move $b$. The left panel shows $E(b) = \\langle H\\rangle$ against the exact ground energy (teal line); the right panel shows the trial function (purple) and the exact ground state (teal). Units $\\hbar = m = 1$. The delta well is $V = -\\delta(x)$, with exact $E_0 = -\\tfrac12$. Exact energies come from a fine finite-difference solution.',
        tasks: [
          'Choose **Harmonic** with the **Gaussian**. Before you move $b$, predict the best $b$ and the lowest $E(b)$ (here $m = \\omega = \\hbar = 1$). Then press **Jump to the minimum** and check the energy and the **overlap** readout.',
          'Stay with the oscillator and switch to the **Exponential** family. Predict whether its best bound is higher or lower than the Gaussian’s, and say which feature of the true state it gets wrong. Then check.',
          'Choose **Quartic** and rank the three families before you look. Then check, and explain why $E(b)$ is infinite for the Lorentzian at every $b$.',
          'Choose **Delta well** and compare the Gaussian with the exponential near $x = 0$. What does the Gaussian give up to keep its density at the origin high?',
          'In the **Quartic** with the Gaussian, jump to the minimum and note $E$. Then move $b$ about 10 percent away from the best value, to 1.0 or to 0.82. Predict whether $E$ rises by roughly 10 percent or by much less, then check.'
        ]
      }
    ],
    examples: [
      {
        title: 'A smooth dip',
        prompt: 'A particle of mass $m$ moves in the smooth dip $V(x) = -V_0\\,e^{-x^2/w^2}$. Measure energies in the unit $\\varepsilon = \\hbar^2/mw^2$, and take $V_0 = \\sqrt2\\,\\varepsilon$, a depth chosen so the numbers come out round. Use the Gaussian family $\\psi_b = (2b/\\pi)^{1/4}e^{-bx^2}$ to bound the ground-state energy. Compare with the harmonic approximation near the bottom, and with the exact value $-0.760\\,\\varepsilon$ from a numerical solution.',
        steps: [
          '**Kinetic energy.** It does not depend on the potential, so it is the same as in the oscillator: $\\langle T\\rangle = \\dfrac{\\hbar^2b}{2m}$.',
          '**Potential energy: combine the exponents.** $\\langle V\\rangle = -V_0\\sqrt{\\dfrac{2b}{\\pi}}\\displaystyle\\int e^{-2bx^2}e^{-x^2/w^2}\\,\\dd x = -V_0\\sqrt{\\dfrac{2b}{\\pi}}\\int e^{-(2b + 1/w^2)x^2}\\,\\dd x$.',
          '**Do the Gaussian integral.** $\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$ with $a = 2b + 1/w^2$ gives $\\langle V\\rangle = -V_0\\sqrt{\\dfrac{2b}{2b + 1/w^2}}$.',
          '**One dimensionless parameter.** Let $u = 2bw^2$. Then $\\langle T\\rangle = \\dfrac{\\hbar^2u}{4mw^2} = \\dfrac u4\\,\\varepsilon$ and $\\langle V\\rangle = -V_0\\sqrt{\\dfrac{u}{1 + u}}$, so $\\dfrac{E(u)}{\\varepsilon} = \\dfrac u4 - \\sqrt2\\,\\sqrt{\\dfrac{u}{1 + u}}$.',
          '**Minimize.** $\\dfrac{\\dd}{\\dd u}\\sqrt{\\dfrac{u}{1 + u}} = \\dfrac{1}{2\\sqrt u\\,(1 + u)^{3/2}}$, so the condition $\\dd E/\\dd u = 0$ reads $\\dfrac14 = \\dfrac{\\sqrt2}{2\\sqrt u\\,(1 + u)^{3/2}}$, or $\\sqrt u\\,(1 + u)^{3/2} = 2\\sqrt2$. The root is $u = 1$, since $1\\cdot 2^{3/2} = 2\\sqrt2$.',
          '**The bound.** $E(1) = \\tfrac14 - \\sqrt2\\cdot\\sqrt{\\tfrac12} = \\tfrac14 - 1 = -0.750\\,\\varepsilon$, about 1.3 percent above the exact $-0.760\\,\\varepsilon$. At the optimum the density $e^{-2bx^2} = e^{-x^2/w^2}$ has exactly the shape of the dip.',
          '**Harmonic approximation.** Near the bottom, $V \\approx -V_0 + V_0x^2/w^2 = -V_0 + \\tfrac12m\\omega^2x^2$, with $\\hbar\\omega = \\sqrt{2V_0\\,\\varepsilon} = 1.68\\,\\varepsilon$. That predicts $-V_0 + \\tfrac12\\hbar\\omega = -1.414 + 0.841 = -0.573\\,\\varepsilon$, far worse: the true state spreads into the soft sides, where the parabola is much too steep.'
        ],
        takeaway: 'A Gaussian guess turns many smooth potentials into ordinary integrals and a one-variable minimum. It beats the harmonic approximation because its width adjusts to the real shape of the well.'
      },
      {
        title: 'How forgiving is the minimum?',
        prompt: 'In the oscillator, take a Gaussian guess that is too narrow: $b = 1.2\\,b_0$, where $b_0 = m\\omega/2\\hbar$ gives the exact ground state. Find its energy and its probability of being found in the ground state, and show that the energy error is what the missing probability predicts.',
        steps: [
          '**Energy.** From the lecture, $E(b) = \\dfrac{\\hbar^2b}{2m} + \\dfrac{m\\omega^2}{8b}$. With $b = \\beta b_0$ the two terms are $\\dfrac{\\beta}{4}\\hbar\\omega$ and $\\dfrac{1}{4\\beta}\\hbar\\omega$, so $E = \\dfrac{\\hbar\\omega}{4}\\Big(\\beta + \\dfrac1\\beta\\Big)$.',
          '**Numbers.** For $\\beta = 1.2$: $E = \\tfrac14(1.2 + 0.8333)\\,\\hbar\\omega = 0.5083\\,\\hbar\\omega$, only 1.7 percent above $\\tfrac12\\hbar\\omega$.',
          '**Overlap with the ground state.** One Gaussian integral gives $\\braket{\\psi_{b_0}}{\\psi_b} = \\Big(\\dfrac{2\\sqrt{bb_0}}{b + b_0}\\Big)^{1/2}$, so $|c_0|^2 = \\dfrac{2\\sqrt\\beta}{1 + \\beta} = \\dfrac{2(1.0954)}{2.2} = 0.99586$.',
          '**The missing weight.** The remaining $0.414$ percent sits on even excited states, because the guess is even. Nearly all of it is on $\\psi_2$, which lies $2\\hbar\\omega$ above the ground state.',
          '**Predict the error.** $\\langle H\\rangle - E_0 = \\sum_n|c_n|^2(E_n - E_0) \\approx (0.00414)(2\\hbar\\omega) = 0.0083\\,\\hbar\\omega$, which matches $0.5083 - 0.5000$.',
          '**Second order.** The amplitude on $\\psi_2$ is about $\\sqrt{0.0041} = 0.064$: the wave function is off by 6 percent. The energy error is that amplitude squared, times $2\\hbar\\omega$, which is only 1.7 percent of the energy.'
        ],
        takeaway: 'Energy errors are squares of wave-function errors, weighted by excitation energies. That is why a rough guess can still give a good energy, and also why a good energy does not prove that the wave function is good.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Reading bounds',
        prompt: 'Three members of a trial family give $E(b) = -1.32$ eV at $b = 0.5$, $-1.47$ eV at $b = 1.0$, and $-1.41$ eV at $b = 2.0$. What is the best upper bound on the ground-state energy that you can state from these three numbers, in eV?',
        answer: -1.47, tolAbs: 0.005, units: 'eV',
        hints: ['Each of the three numbers is an upper bound on $E_{\\text{gs}}$ by itself.'],
        solution: 'Each value of $E(b)$ is an upper bound, so the best one you can claim is the lowest: $E_{\\text{gs}} \\le -1.47$ eV. The true minimum of the family probably lies a little lower, somewhere between $b = 0.5$ and $b = 2.0$, and a finer scan would tighten the bound, but you cannot claim more without computing it.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Divide by the norm',
        prompt: 'An unnormalized trial function has $\\braket{\\psi}{\\psi} = 2.50$ and $\\mel{\\psi}{\\Ham}{\\psi} = -8.40$ eV. What upper bound on $E_{\\text{gs}}$ does it give, in eV?',
        answer: -3.36, tol: 0.005, units: 'eV',
        hints: ['Normalize first: the bound is $\\mel{\\psi}{\\Ham}{\\psi}/\\braket{\\psi}{\\psi}$.'],
        solution: 'The normalized state is $\\psi/\\sqrt{2.50}$, so $\\langle H\\rangle = \\dfrac{\\mel{\\psi}{\\Ham}{\\psi}}{\\braket{\\psi}{\\psi}} = \\dfrac{-8.40}{2.50}\\ \\text{eV} = -3.36$ eV. Forgetting to divide would have claimed $-8.40$ eV, a "bound" that could lie below the true ground-state energy.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'A stiffer trap',
        prompt: 'An atom is in the ground state of a harmonic trap of angular frequency $\\omega$. Use that state as a trial function for a trap of frequency $2\\omega$. What upper bound does it give on the new ground-state energy, in units of $\\hbar\\omega$? (The old state is the Gaussian with $b = m\\omega/2\\hbar$.)',
        answer: 1.25, tol: 0.005, units: 'ħω',
        hints: ['Use $E(b) = \\dfrac{\\hbar^2b}{2m} + \\dfrac{m\\omega\'^2}{8b}$ with the new frequency $\\omega\' = 2\\omega$ and the old $b = m\\omega/2\\hbar$.'],
        solution: 'The kinetic term is $\\dfrac{\\hbar^2}{2m}\\cdot\\dfrac{m\\omega}{2\\hbar} = \\tfrac14\\hbar\\omega$, unchanged. The potential term is $\\dfrac{m(2\\omega)^2}{8b} = \\dfrac{4m\\omega^2\\cdot 2\\hbar}{8m\\omega} = \\hbar\\omega$. So $E \\le 1.25\\,\\hbar\\omega$. The true ground energy of the stiffer trap is $\\tfrac12\\hbar(2\\omega) = \\hbar\\omega$, so the old state overshoots by 25 percent: it is too wide for the new trap.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'Below the floor',
        prompt: 'A variational calculation comes out below the known exact ground-state energy of the same Hamiltonian. What does that tell you?',
        choices: ['The trial function is better than the exact ground state', 'There is a mistake, such as a missing normalization or a sign error', 'The variational principle fails for this potential', 'The ground state must be degenerate'],
        answer: 1,
        why: ['Nothing can beat the exact ground state: it is the minimum of $\\langle H\\rangle$.', 'Right. $\\langle H\\rangle \\ge E_{\\text{gs}}$ holds for every normalized state, so a lower value means an error somewhere.', 'The proof uses only the expansion in eigenstates, which works for every Hamiltonian in this course.', 'Degeneracy does not let $\\langle H\\rangle$ fall below the lowest energy.'],
        hints: ['Recall the proof: $\\langle H\\rangle$ is a weighted average of the energies.'],
        solution: 'For a normalized state, $\\langle H\\rangle = \\sum_n|c_n|^2E_n$ is a weighted average of the energies, which cannot fall below the lowest one. A result below $E_{\\text{gs}}$ means the calculation is wrong, most often a missing normalization, a dropped factor, or a sign error.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A deeper dip',
        prompt: 'Return to the smooth dip of worked example 1, now deeper: $V_0 = 4\\sqrt3\\,\\varepsilon \\approx 6.928\\,\\varepsilon$. The minimum condition becomes $\\sqrt u\\,(1 + u)^{3/2} = 2V_0/\\varepsilon$. Check that $u = 3$ satisfies it, and find the bound on the ground-state energy, in units of $\\varepsilon$.',
        answer: -5.25, tol: 0.005, units: 'ε',
        hints: ['$\\sqrt3\\,(4)^{3/2} = 8\\sqrt3$, and $2V_0/\\varepsilon = 8\\sqrt3$.', 'Then $E/\\varepsilon = \\dfrac u4 - \\dfrac{V_0}{\\varepsilon}\\sqrt{\\dfrac{u}{1 + u}}$.'],
        solution: 'With $u = 3$: $\\sqrt3\\cdot 4^{3/2} = 8\\sqrt3 = 2V_0/\\varepsilon$, so the condition holds. Then $\\dfrac{E}{\\varepsilon} = \\dfrac34 - 4\\sqrt3\\cdot\\sqrt{\\dfrac34} = \\dfrac34 - 4\\sqrt3\\cdot\\dfrac{\\sqrt3}{2} = \\dfrac34 - 6 = -5.25$. A numerical solution gives $-5.256\\,\\varepsilon$, so the bound is now only about 0.1 percent high. The harmonic approximation gives $-V_0 + \\tfrac12\\sqrt{2V_0\\varepsilon} = -5.07\\,\\varepsilon$. A deep dip holds its ground state near the bottom, where it looks like a parabola, so a Gaussian fits it almost perfectly.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'Stretching a guess',
        prompt: 'Take any trial shape $f$ and stretch it: $\\psi_L(x) = L^{-1/2}f(x/L)$. In the potential $V = c|x|^k$ its energies scale as $\\langle T\\rangle = A/L^2$ and $\\langle V\\rangle = BL^k$, with constants $A, B > 0$ fixed by the shape. Find the smallest $\\langle H\\rangle$ over $L$. Enter it in terms of `A`, `B`, and `k`.',
        answer: '(1 + 2/k)*A*(k*B/(2*A))^(2/(k+2))', vars: { A: [0.5, 2], B: [0.5, 2], k: [1, 4] }, placeholder: '(1 + 2/k)*A*(...)',
        hints: ['Setting $\\dfrac{\\dd}{\\dd L}\\big(AL^{-2} + BL^k\\big) = 0$ gives $L^{k+2} = 2A/kB$.', 'At that $L$, $BL^k = \\tfrac2k\\,AL^{-2}$, so $\\langle H\\rangle_{\\min} = \\big(1 + \\tfrac2k\\big)AL^{-2}$.'],
        solution: 'The minimum of $AL^{-2} + BL^k$ is where $-2AL^{-3} + kBL^{k-1} = 0$, so $L^{k+2} = 2A/kB$. There $BL^k = \\tfrac2kAL^{-2}$, and $\\langle H\\rangle_{\\min} = \\big(1 + \\tfrac2k\\big)A\\Big(\\dfrac{kB}{2A}\\Big)^{2/(k+2)}$. Two lessons follow. At the optimum $\\langle T\\rangle/\\langle V\\rangle = k/2$, the virial theorem; the exact ground state obeys it too, because stretching is one of the changes it cannot improve on. And since $B \\propto c$, the bound scales as $c^{2/(k+2)}$, exactly as the true energy must by dimensional analysis.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'An exponential well',
        prompt: 'A particle of mass $m$ moves in $V(x) = -V_0\\,e^{-|x|/L}$ with $V_0 = \\hbar^2/mL^2$. Use the trial function $\\psi = \\sqrt b\\,e^{-b|x|}$ and find the best bound on the ground-state energy, in units of $\\hbar^2/mL^2$.',
        answer: -0.375, tol: 0.01, units: 'ħ²/mL²',
        hints: ['$\\langle T\\rangle = \\hbar^2b^2/2m$, because $|\\psi\'|^2 = b^2|\\psi|^2$. And $\\langle V\\rangle = -V_0\\displaystyle\\int b\\,e^{-(2b + 1/L)|x|}\\,\\dd x = -V_0\\,\\frac{2bL}{2bL + 1}$.', 'With $u = 2bL$ and energies in units of $\\hbar^2/mL^2$, $\\langle H\\rangle = \\tfrac18u^2 - \\dfrac{u}{u + 1}$. Setting its derivative to zero gives a cubic with a simple root.'],
        solution: 'In units of $\\hbar^2/mL^2$ and with $u = 2bL$: $\\langle T\\rangle = \\tfrac12b^2L^2 = \\tfrac18u^2$ and $\\langle V\\rangle = -\\dfrac{u}{u + 1}$. The derivative $\\tfrac14u - \\dfrac{1}{(u + 1)^2}$ vanishes when $u(u + 1)^2 = 4$, at $u = 1$, so $b = 1/2L$ and $\\langle H\\rangle_{\\min} = \\tfrac18 - \\tfrac12 = -0.375$. A numerical solution gives $-0.409$, so the bound is about 8 percent above the true energy. The trial has an exponential tail, as the true state does where $V \\to 0$, but its cusp at the origin, where the true state is smooth, costs extra kinetic energy.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'No term linear in ε',
        prompt: 'Let $\\psi_0$ be the normalized ground state, with energy $E_0$, and take the trial state $\\psi = \\psi_0 + \\epsilon\\chi$, where $\\chi$ is orthogonal to $\\psi_0$ and $\\epsilon$ is real. Show that $\\langle H\\rangle - E_0 = \\epsilon^2\\,\\dfrac{\\mel{\\chi}{\\Ham}{\\chi} - E_0\\braket{\\chi}{\\chi}}{1 + \\epsilon^2\\braket{\\chi}{\\chi}}$, and explain why this makes variational energies accurate even for mediocre trial functions.',
        hints: ['$\\langle H\\rangle = \\mel{\\psi}{\\Ham}{\\psi}/\\braket{\\psi}{\\psi}$. Expand the numerator and the denominator.', 'The cross terms contain $\\mel{\\psi_0}{\\Ham}{\\chi} = E_0\\braket{\\psi_0}{\\chi} = 0$.'],
        solution: 'The norm is $\\braket{\\psi}{\\psi} = 1 + \\epsilon^2\\braket{\\chi}{\\chi}$, since the cross terms vanish by orthogonality. In the numerator, $\\mel{\\psi_0}{\\Ham}{\\chi} = E_0\\braket{\\psi_0}{\\chi} = 0$, because $\\Ham$ is Hermitian and $\\Ham\\psi_0 = E_0\\psi_0$; the same holds for $\\mel{\\chi}{\\Ham}{\\psi_0}$. So $\\mel{\\psi}{\\Ham}{\\psi} = E_0 + \\epsilon^2\\mel{\\chi}{\\Ham}{\\chi}$. Then $$\\langle H\\rangle - E_0 = \\frac{E_0 + \\epsilon^2\\mel{\\chi}{\\Ham}{\\chi}}{1 + \\epsilon^2\\braket{\\chi}{\\chi}} - E_0 = \\epsilon^2\\,\\frac{\\mel{\\chi}{\\Ham}{\\chi} - E_0\\braket{\\chi}{\\chi}}{1 + \\epsilon^2\\braket{\\chi}{\\chi}}.$$ There is no term linear in $\\epsilon$: the energy is stationary at the true ground state. The numerator is zero or positive, because $\\chi$ has components only on states with energy at least $E_0$, which is the variational principle again. A trial state that is 10 percent wrong in amplitude typically gives an energy error of order 1 percent of the excitation energies involved.'
      },
      {
        id: 'p9', level: 3, type: 'numeric', tag: 'A hindered rotor',
        prompt: 'A molecule turns about a fixed axis with $\\Ham = -\\dfrac{\\hbar^2}{2I}\\dfrac{\\dd^2}{\\dd\\phi^2} - V_0\\cos\\phi$, where $V_0 = \\hbar^2/2I \\equiv E_r$. Use the trial function $\\psi = c_0u_0 + c_1u_1$, built from the two lowest even states of the free rotor, $u_0 = 1/\\sqrt{2\\pi}$ and $u_1 = \\cos\\phi/\\sqrt\\pi$. Minimizing $\\langle H\\rangle$ over $c_0$ and $c_1$ gives the lower eigenvalue of the $2\\times2$ matrix $\\mel{u_i}{\\Ham}{u_j}$. Find that bound, in units of $E_r$.',
        answer: -0.3660, tol: 0.01, units: 'E_r',
        hints: ['In this basis $\\mel{u_0}{\\Ham}{u_0} = 0$ and $\\mel{u_1}{\\Ham}{u_1} = E_r$, because $\\langle\\cos\\phi\\rangle$ vanishes in both states. Only the off-diagonal element involves $V_0$.', 'You should find $\\mel{u_0}{\\Ham}{u_1} = -V_0/\\sqrt2$. For a symmetric $2\\times2$ matrix, the lower eigenvalue is the average of the diagonal minus $\\sqrt{(\\text{half-difference})^2 + (\\text{off-diagonal})^2}$.'],
        solution: 'The diagonal elements are $0$ and $E_r$. Off the diagonal, $\\mel{u_0}{\\Ham}{u_1} = -\\dfrac{V_0}{\\sqrt{2\\pi}\\sqrt\\pi}\\displaystyle\\int_0^{2\\pi}\\cos^2\\phi\\,\\dd\\phi = -\\frac{V_0}{\\sqrt2}$. The lower eigenvalue of $\\begin{pmatrix} 0 & -V_0/\\sqrt2 \\\\ -V_0/\\sqrt2 & E_r\\end{pmatrix}$ is $\\tfrac12E_r - \\sqrt{\\tfrac14E_r^2 + \\tfrac12V_0^2}$, which for $V_0 = E_r$ is $(0.500 - 0.866)\\,E_r = -0.366\\,E_r$. A numerical solution gives $-0.378\\,E_r$, so two basis functions already come within about 3 percent, and from above, as the principle promises.'
      }
    ],
    keyIdeas: [
      'For every normalized trial state, $\\langle H\\rangle = \\sum_n|c_n|^2E_n \\ge E_{\\text{gs}}$: the energy of a guess is a weighted average of the true energies. The bound needs no knowledge of the true eigenstates.',
      'Minimizing $E(b)$ over a family of guesses gives the best bound in that family. If the family contains the true ground state, the bound is exact, as for a Gaussian in the oscillator.',
      'A Gaussian gives $0.6814$ for the quartic well (2 percent high) and $-1/\\pi$ for the delta well (36 percent high): guesses that miss a feature of the true state, such as a cusp, pay for it.',
      'Energy errors are second order in wave-function errors, so rough guesses still give good energies, and a guess orthogonal to the lower states bounds an excited level instead.'
    ],
    equations: [
      { label: 'Variational principle', tex: '\\langle H\\rangle = \\frac{\\mel{\\psi}{\\Ham}{\\psi}}{\\braket{\\psi}{\\psi}} \\ge E_{\\text{gs}}' },
      { label: 'The energy as an average', tex: '\\langle H\\rangle = \\sum_n |c_n|^2 E_n' },
      { label: 'Gaussian kinetic energy', tex: '\\psi_b \\propto e^{-bx^2}: \\quad \\langle T\\rangle = \\frac{\\hbar^2 b}{2m}, \\quad \\langle x^2\\rangle = \\frac{1}{4b}' }
    ],
    terms: [
      { term: 'Variational principle', def: 'The theorem that $\\langle H\\rangle \\ge E_{\\text{gs}}$ for every normalized state, with equality only for the ground state.' },
      { term: 'Trial function', def: 'A guessed wave function, usually with adjustable parameters, used to compute a variational bound.' },
      { term: 'Variational parameter', def: 'An adjustable constant in a trial function, chosen to minimize $\\langle H\\rangle$.' },
      { term: 'Upper bound', def: 'A number guaranteed to be at least as large as the quantity it bounds; every variational energy is an upper bound on $E_{\\text{gs}}$.' },
      { term: 'Rayleigh–Ritz method', def: 'The variational method with a trial function that is a linear combination of basis states; the minimization becomes a matrix eigenvalue problem.' }
    ],
    further: [
      'The same idea, with a trial function built from many basis states, is how quantum chemistry computes molecular energies: the bound can only improve as the basis grows.'
    ]
  });

  // ======================================================================
  // 6.8 Variational helium
  // ======================================================================
  const RY = 13.605693; // eV
  const heE = z => RY * (2 * z * z - 6.75 * z); // helium trial energy for trial charge z, in eV
  QM.lesson({
    id: 'q6l8',
    title: 'Variational helium',
    hook: 'Let the nuclear charge in the trial function float, and helium’s energy comes within 2 percent of experiment.',
    objectives: [
      'Build the screened-charge trial function for helium and compute its kinetic, attraction, and repulsion energies as functions of the trial charge $\\zeta$.',
      'Evaluate the repulsion integral with the angle average $1/r_>$, and show that $\\langle V_{ee}\\rangle = \\tfrac54\\zeta$ Ry.',
      'Minimize $\\langle H\\rangle = (2\\zeta^2 - \\tfrac{27}{4}\\zeta)$ Ry to get $\\zeta = 27/16$ and $-77.5$ eV, and place it on a scorecard of estimates.',
      'Interpret the best charge as screening, and extend the result to other two-electron ions.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.8', title: 'Variational helium', sub: 'Letting the nuclear charge float' },
        say: ['Helium is the simplest atom we cannot solve exactly: two electrons, one nucleus, and a repulsion that spoils every separation of variables.', 'The variational principle handles it with one well-chosen parameter, and comes within two percent of experiment.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Helium so far: two estimates that miss', 'A guess with a floating charge', 'The kinetic and attraction energies', 'The repulsion: a six-dimensional integral', 'The best charge, and a scorecard'] },
        say: ['Here is the plan.', 'First, where Lesson 5.3 left helium: two estimates, both off.', 'Then a trial function with a charge we are free to tune.', 'Its kinetic and attraction energies follow from hydrogen by scaling.', 'The repulsion needs a real integral, done step by step.', 'Finally, we minimize, interpret the best charge, and score the result.'],
        hold: 1
      },
      {
        section: 'Helium so far',
        show: {
          type: 'eq', title: 'Where Lesson 5.3 left helium', size: 'sm',
          lines: [
            { tex: '\\Ham = \\sum_{i = 1}^{2}\\Big(-\\frac{\\hbar^2}{2m}\\nabla_i^2 - \\frac{2e^2}{4\\pi\\varepsilon_0\\,r_i}\\Big) + \\frac{e^2}{4\\pi\\varepsilon_0\\,|\\vb r_1 - \\vb r_2|}', note: 'two hydrogen-like pieces with charge 2, plus the repulsion', size: 28, at: 1 },
            { tex: '\\text{no repulsion: } \\quad E = 2\\,(-4\\times13.6\\ \\text{eV}) = -108.8\\ \\text{eV}', at: 2 },
            { tex: '\\text{plus the average repulsion: } \\quad -108.8 + 34.0 = -74.8\\ \\text{eV}', note: 'first order', at: 3 },
            { tex: '\\text{measured: } \\quad -79.0\\ \\text{eV}', color: 'teal', at: 4 }
          ]
        },
        say: ['First, where Lesson 5.3 left helium.', 'The Hamiltonian is two hydrogen-like pieces, each with a nucleus of charge two, plus the repulsion between the electrons.', 'Ignore the repulsion, and each electron has minus fifty four point four electron volts, for a total of minus one hundred eight point eight.', 'Add the average repulsion in that state, thirty four electron volts, and the estimate rises to minus seventy four point eight.', 'The measured value is minus seventy nine point zero. The first estimate is too low, and the second is too high.']
      },
      {
        show: {
          type: 'eq', title: 'A guess with a floating charge', size: 'sm',
          lines: [
            { tex: '\\phi_\\zeta(r) = \\sqrt{\\frac{\\zeta^3}{\\pi a^3}}\\;e^{-\\zeta r/a}', note: 'a hydrogen-like $1s$ orbital for charge $\\zeta$; $a$ is the Bohr radius', at: 1 },
            { tex: '\\psi_\\zeta(\\vb r_1, \\vb r_2) = \\phi_\\zeta(r_1)\\,\\phi_\\zeta(r_2)', note: 'both electrons in it, spins paired in a singlet', at: 2 },
            { tex: '\\zeta = 2: \\text{ the state of Lesson 5.3}; \\qquad \\zeta < 2: \\text{ a screened, larger cloud}', size: 26, at: 3 }
          ]
        },
        say: ['Lesson 5.3 also named the missing physics: screening. Each electron partly hides the nucleus from the other, so neither should hug the nucleus as tightly as a lone electron would.', 'Build that into the guess. Use a hydrogen-like orbital, but let its charge be a free parameter, called zeta.', 'Put both electrons in it, with their spins paired in a singlet.', 'At zeta equal to two this is the unscreened state of Lesson 5.3. A smaller zeta makes a larger cloud, and the variational principle will choose the best zeta for us.']
      },
      {
        section: 'Kinetic and attraction',
        show: {
          type: 'eq', title: 'Two pieces borrowed from hydrogen', size: 'sm',
          lines: [
            { tex: '\\text{hydrogen, } 1s: \\quad \\Big\\langle\\frac1r\\Big\\rangle = \\frac{4}{a^3}\\int_0^\\infty r\\,e^{-2r/a}\\,\\dd r = \\frac1a', note: 'the radial density $4\\pi r^2|\\psi|^2$ from Unit 4', at: 1 },
            { tex: '\\langle V\\rangle = -\\frac{e^2}{4\\pi\\varepsilon_0 a} = -27.2\\ \\text{eV}, \\qquad \\langle T\\rangle = E - \\langle V\\rangle = +13.6\\ \\text{eV}', note: 'so $e^2/4\\pi\\varepsilon_0a = 2$ Ry, where $1\\ \\text{Ry} = 13.6$ eV', at: 2 },
            { tex: '\\text{charge } \\zeta: \\quad \\langle T\\rangle = \\zeta^2\\ \\text{Ry}, \\qquad \\Big\\langle\\frac1r\\Big\\rangle = \\frac{\\zeta}{a}', note: 'every length shrinks by $\\zeta$', at: 3 },
            { tex: '\\langle V_{\\text{nuc}}\\rangle = -\\frac{2e^2}{4\\pi\\varepsilon_0}\\,\\frac{\\zeta}{a} = -4\\zeta\\ \\text{Ry} \\quad\\text{per electron}', note: 'the real nucleus still has charge 2', at: 4, box: true }
          ]
        },
        say: ['First, the two easy pieces, borrowed from hydrogen.', 'In hydrogen’s ground state, the average of one over r is one over the Bohr radius, a. The integral uses the radial density from Unit 4.', 'So the average potential energy is minus twenty seven point two electron volts. The total is minus thirteen point six, so the kinetic energy is plus thirteen point six: one Rydberg.', 'An orbital built for charge zeta is hydrogen’s, shrunk by a factor of zeta. One over r grows by zeta, and the kinetic energy, which goes as one over length squared, grows by zeta squared.', 'The attraction is to the real nucleus, of charge two. With one over r equal to zeta over a, it is minus four zeta Rydbergs for each electron.']
      },
      {
        section: 'The repulsion',
        show: {
          type: 'eq', title: 'The repulsion: first, average over directions', size: 'sm',
          lines: [
            { tex: '\\langle V_{ee}\\rangle = \\frac{e^2}{4\\pi\\varepsilon_0}\\int\\!\\!\\int \\frac{|\\phi_\\zeta(r_1)|^2\\,|\\phi_\\zeta(r_2)|^2}{|\\vb r_1 - \\vb r_2|}\\,\\dd^3r_1\\,\\dd^3r_2', note: 'six dimensions: three for each electron', at: 0 },
            { tex: '|\\vb r_1 - \\vb r_2|^2 = r_1^2 + r_2^2 - 2r_1r_2\\cos\\theta', note: '$\\theta$ is the angle between $\\vb r_1$ and $\\vb r_2$ (law of cosines)', at: 1 },
            { tex: '\\int_{-1}^{1}\\frac{\\dd u}{\\sqrt{r_1^2 + r_2^2 - 2r_1r_2u}} = \\Big[-\\frac{\\sqrt{r_1^2 + r_2^2 - 2r_1r_2u}}{r_1r_2}\\Big]_{-1}^{1}', note: '$u = \\cos\\theta$, with $r_1$ and $r_2$ held fixed', at: 2 },
            { tex: '= \\frac{(r_1 + r_2) - |r_1 - r_2|}{r_1r_2} = \\frac{2}{r_>}', note: '$r_>$ is the larger of $r_1$ and $r_2$', at: 3 },
            { tex: '\\text{average over directions:} \\quad \\frac12\\int_{-1}^{1}\\frac{\\dd u}{|\\vb r_1 - \\vb r_2|} = \\frac{1}{r_>}', note: 'on a sphere, equal steps in $u$ cover equal areas', at: 4, box: true },
            { tex: '\\text{seen from farther out, the inner electron acts as if it sat at the nucleus}', size: 24, color: 'fg2', at: 5 }
          ]
        },
        say: ['Now the hard part. The average repulsion is a six-dimensional integral: both densities, divided by the distance between the electrons.', 'Both clouds are round, so only theta, the angle between the two position vectors, matters. By the law of cosines, the squared distance is r one squared plus r two squared, minus two r one r two cosine theta.', 'Fix r one and r two, and integrate over u, equal to cosine theta, from minus one to one. One over a square root integrates to the square root itself, times minus one over r one r two.', 'At u equal to plus one, the square root is the size of the difference of the radii, and at minus one, their sum. Subtract, divide by r one r two, and the result is two over the larger radius.', 'Now average. On a sphere, the strip between u and u plus d u has an area proportional to d u, so every value of u is equally likely. The average is half the integral: one over the larger radius.', 'In words: averaged over directions, one over the distance becomes one over the larger of the two radii. Seen from farther out, the inner electron acts as if it sat at the nucleus.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Then, the two radial integrals', size: 'sm',
          lines: [
            { tex: '4\\pi r^2|\\phi_\\zeta|^2\\,\\dd r = \\tfrac12x^2e^{-x}\\,\\dd x, \\qquad x = \\frac{2\\zeta r}{a}', note: 'each radial density, in a scaled variable', at: 0 },
            { tex: '\\Big\\langle\\frac{1}{r_{12}}\\Big\\rangle = \\frac{2\\zeta}{a}\\int_0^\\infty\\!\\!\\int_0^\\infty \\frac{\\tfrac12x_1^2e^{-x_1}\\cdot\\tfrac12x_2^2e^{-x_2}}{x_>}\\,\\dd x_1\\,\\dd x_2', note: '$1/r_> = (2\\zeta/a)/x_>$', at: 1 },
            { tex: '= \\frac{2\\zeta}{a}\\cdot 2\\int_0^\\infty \\tfrac12x_1e^{-x_1}\\Big[\\int_0^{x_1}\\tfrac12x_2^2e^{-x_2}\\,\\dd x_2\\Big]\\dd x_1', note: 'the halves $x_2 < x_1$ and $x_2 > x_1$ are equal', at: 2 },
            { tex: '\\int_0^{x}\\tfrac12y^2e^{-y}\\,\\dd y = 1 - e^{-x}\\Big(1 + x + \\frac{x^2}{2}\\Big)', note: 'integrate by parts twice', at: 3 }
          ]
        },
        say: ['The angles are done, leaving two radial integrals. In the scaled variable x, two zeta r over a, each electron’s radial density is one half x squared e to the minus x.', 'One over the larger radius becomes two zeta over a, divided by the larger x. That factor carries all the dependence on zeta.', 'The square of integration splits into two equal halves: x two below x one, and x two above. Keep the first half, twice. In it, the larger value is x one.', 'The inner integral is the probability that electron two lies inside radius x one. Integrating by parts twice gives one minus e to the minus x, times one plus x plus x squared over two.']
      },
      {
        show: {
          type: 'eq', title: 'Five sixteenths', size: 'sm',
          lines: [
            { tex: '\\int_0^\\infty xe^{-x}\\Big[1 - e^{-x}\\big(1 + x + \\tfrac{x^2}{2}\\big)\\Big]\\dd x = \\int_0^\\infty xe^{-x}\\,\\dd x - \\int_0^\\infty \\big(x + x^2 + \\tfrac{x^3}{2}\\big)\\,e^{-2x}\\,\\dd x', note: '$2\\cdot\\tfrac12 = 1$; multiply out', size: 26, at: 0 },
            { tex: '= 1 - \\Big(\\frac14 + \\frac14 + \\frac{3}{16}\\Big) = \\frac{5}{16}', note: '$\\int_0^\\infty x^ne^{-kx}\\,\\dd x = n!/k^{n+1}$', at: 1 },
            { tex: '\\Big\\langle\\frac{1}{r_{12}}\\Big\\rangle = \\frac{2\\zeta}{a}\\cdot\\frac{5}{16} = \\frac{5\\zeta}{8a}, \\qquad \\langle V_{ee}\\rangle = \\frac58\\,\\zeta\\,\\frac{e^2}{4\\pi\\varepsilon_0a} = \\frac54\\,\\zeta\\ \\text{Ry}', at: 2, box: true },
            { tex: '\\zeta = 2: \\quad \\langle V_{ee}\\rangle = \\tfrac52\\,(13.6\\ \\text{eV}) = 34.0\\ \\text{eV}', note: 'the value Lesson 5.3 used', at: 3 }
          ]
        },
        say: ['Put in the inner result. The factor two cancels the one half. Multiplying out, the one gives the integral of x e to the minus x, and the other terms all carry e to the minus two x.', 'Each piece is a standard integral, n factorial over k to the n plus one. The first gives one. The others give a quarter, a quarter, and three sixteenths, which we subtract, leaving five sixteenths.', 'So the average of one over the distance is two zeta over a, times five sixteenths: five zeta over eight a. In Rydbergs, the repulsion is five fourths zeta.', 'At zeta equal to two this is thirty four electron volts, the value Lesson 5.3 used. In words: shrink both clouds, and the electrons crowd closer, so the repulsion grows in proportion to zeta.'],
        hold: 1
      },
      {
        section: 'The best charge',
        show: {
          type: 'eq', title: 'Add the pieces, then minimize', size: 'sm',
          lines: [
            { tex: '\\langle H\\rangle(\\zeta) = \\underbrace{2\\zeta^2}_{\\text{kinetic}} \\;\\underbrace{-\\,8\\zeta}_{\\text{nucleus}} \\;\\underbrace{+\\,\\tfrac54\\zeta}_{\\text{repulsion}} \\;=\\; \\Big(2\\zeta^2 - \\frac{27}{4}\\zeta\\Big)\\ \\text{Ry}', at: 1, box: true },
            { tex: '\\zeta = 2: \\quad (8 - 13.5)\\ \\text{Ry} = -5.5\\ \\text{Ry} = -74.8\\ \\text{eV}', note: 'the first-order estimate, as it must be', at: 2 },
            { tex: '\\frac{\\dd\\langle H\\rangle}{\\dd\\zeta} = 4\\zeta - \\frac{27}{4} = 0 \\;\\Rightarrow\\; \\zeta = \\frac{27}{16} = 1.6875', note: 'the effective charge $Z_{\\text{eff}}$ quoted in Lesson 5.3', at: 3 },
            { tex: '\\langle H\\rangle_{\\min} = 2\\Big(\\frac{27}{16}\\Big)^2 - \\frac{27}{4}\\cdot\\frac{27}{16} = -\\frac{729}{128}\\ \\text{Ry} = -77.5\\ \\text{eV}', at: 4, box: true }
          ]
        },
        say: ['Now add everything up.', 'Two electrons, each with kinetic energy zeta squared and attraction minus four zeta, plus the repulsion, five fourths zeta. The total is two zeta squared minus twenty seven fourths zeta, in Rydbergs.', 'At zeta equal to two, the unscreened state, this gives minus seventy four point eight electron volts: the first-order estimate, as it must be.', 'Now minimize. The derivative is four zeta minus twenty seven fourths, which vanishes at zeta equal to twenty seven sixteenths.', 'The minimum is minus seven hundred twenty nine over one hundred twenty eight Rydbergs: minus seventy seven point five electron volts.']
      },
      {
        show: {
          type: 'canvas', title: 'Let the charge float',
          draw(g, s) {
            const c = g.c, Zs = 27 / 16;
            const Z = s.cue >= 1 ? 2 + (Zs - 2) * g.U.easeInOut((s.T - s.cues[1] - 0.3) / 3.2) : 2;
            // radial density of one electron
            const D = g.frame(120, 250, 400, 300, [0, 2.6], [0, 1.25]);
            g.text('one electron’s radial density', D.x, D.y - 34, { font: 'heading', size: 20, color: c.fg2 });
            g.line(D.x, D.Y(0), D.x + D.w, D.Y(0), { color: c.axis, width: 1.5 });
            [0, 1, 2].forEach(v => g.text(String(v), D.X(v), D.Y(0) + 18, { font: 'mono', size: 14, color: c.fg3, align: 'center' }));
            g.text('r / a', D.X(1.3), D.Y(0) + 44, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            const Pd = (r, z) => 4 * z * z * z * r * r * Math.exp(-2 * z * r);
            g.fn(D, r => Pd(r, 2), { color: c.fg3, width: 1.6, alpha: s.cue >= 1 ? 1 : 0 });
            g.fn(D, r => Pd(r, Z), { color: c.purple, width: 3 });
            g.md('zl', '$\\zeta = ' + Z.toFixed(4) + '$', D.X(1.15), D.Y(0.95), { size: 24, color: c.purple, anchor: 'w' });
            g.md('z2', 'gray: $\\zeta = 2$', D.X(1.15), D.Y(0.78), { size: 19, color: c.fg3, anchor: 'w', alpha: s.cue >= 1 ? 1 : 0 });
            // <H>(zeta)
            const G = g.frame(680, 200, 500, 380, [1.4, 2.15], [-80, -71]);
            g.grid(G, { yticks: [-80, -78, -76, -74, -72], xticks: [1.4, 1.6, 1.8, 2.0], fmtY: v => mnus(v), fmtX: v => v.toFixed(1) });
            g.text('⟨H⟩ (eV)', G.x, G.y - 22, { font: 'mono', size: 15, color: c.fg3 });
            g.text('trial charge ζ', G.x + G.w / 2, G.y + G.h + 44, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            g.hline(G, -79.0, { color: c.teal, width: 2.4 });
            g.text('measured −79.0', G.x + G.w - 6, G.Y(-79.0) - 14, { font: 'mono', size: 15, color: c.teal, align: 'right' });
            g.fn(G, heE, { color: c.purple, width: 3 });
            g.dot(G.X(2), G.Y(heE(2)), { r: 6, color: c.fg2 });
            g.md('pt', 'unscreened: $' + mnus(heE(2).toFixed(1)) + '$', G.X(2) - 16, G.Y(heE(2)) - 24, { size: 19, color: c.fg2, anchor: 'e' });
            g.dot(G.X(Z), G.Y(heE(Z)), { r: 9, color: c.gold });
            const am = g.alpha(s, 2, 0.6);
            g.md('mn', '$\\zeta = \\tfrac{27}{16}$: $' + mnus(heE(Zs).toFixed(1)) + '$ eV', G.X(Zs), G.Y(heE(Zs)) + 34, { size: 21, color: c.gold, alpha: am });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const xg = G.X(2.11);
              g.line(xg, G.Y(heE(2)), xg, G.Y(heE(Zs)), { color: c.gold, width: 2, alpha: a3 });
              g.line(xg - 8, G.Y(heE(2)), xg + 8, G.Y(heE(2)), { color: c.gold, width: 2, alpha: a3 });
              g.line(xg - 8, G.Y(heE(Zs)), xg + 8, G.Y(heE(Zs)), { color: c.gold, width: 2, alpha: a3 });
              g.md('gain', '$2.66$ eV lower', xg - 12, G.Y(-77.0), { size: 20, color: c.gold, anchor: 'e', alpha: a3 });
            }
          }
        },
        say: ['Here is the picture. On the right, the energy is a parabola in zeta, and the teal line is the measured energy. On the left is one electron’s radial density.', 'Start at zeta equal to two, the unscreened guess, and lower zeta. The energy drops, while each electron’s cloud spreads out.', 'The minimum sits at twenty seven sixteenths: minus seventy seven point five electron volts, within two percent of the measured minus seventy nine.', 'In words: letting each electron see a smaller charge, and so spread out, lowers the energy by about two point seven electron volts.'],
        hold: 1,
        ask: { q: 'Someone reports a better helium trial function with $\\langle H\\rangle = -80.2$ eV for this same Hamiltonian. What should you conclude?', choices: ['A real improvement: more parameters always lower the bound', 'There is an error: no normalized state can go below the true ground-state energy, about $-79.0$ eV', 'Helium’s true ground-state energy must be near $-80.2$ eV', 'The screened charge must have been above 2'], answer: 1, explain: 'More parameters can lower a bound only down to the true ground-state energy of the Hamiltonian, which careful calculations put at $-79.0$ eV. A value of $-80.2$ eV means a mistake, such as a lost normalization or a sign error in the repulsion.' }
      },
      {
        show: {
          type: 'cards', title: 'What the best charge means', cols: 3,
          cards: [
            { k: '01 · Screening', head: '$\\zeta = 2 - \\tfrac{5}{16}$', body: 'Each electron sees the nucleus partly hidden by the other’s cloud: by 5/16 of a charge, in the energy-optimal compromise.', at: 1 },
            { k: '02 · A larger atom', head: 'Clouds 19 percent wider', body: 'Every length scales as $1/\\zeta$, so each cloud is $2 \\div \\tfrac{27}{16} = 1.19$ times wider than the unscreened guess.', at: 2 },
            { k: '03 · A guaranteed bound', head: '$-74.8 > -77.5 > -79.0$', body: 'Better than first order, and certain to stay above the true energy.', at: 3 }
          ]
        },
        say: ['What does the best charge mean?', 'It is two minus five sixteenths. Each electron sees the nucleus partly hidden by the other electron’s cloud, by five sixteenths of a charge, in the compromise that gives the lowest energy.', 'Every length scales as one over zeta, so each cloud is about nineteen percent wider than in the unscreened guess.', 'And the result is a guaranteed bound. It improves on first-order theory, and it can never pass the true energy.']
      },
      {
        show: {
          type: 'table', title: 'A scorecard for helium', size: 24,
          head: ['Method', 'Energy', 'Above measured by'],
          rows: [
            ['No repulsion (Lesson 5.3)', '−108.8 eV', '−29.8 eV (not a bound)'],
            ['First order: the unscreened guess', '−74.8 eV', '4.2 eV'],
            ['One floating charge, $\\zeta = 27/16$', '−77.5 eV', '1.5 eV'],
            ['Many terms, including the distance $r_{12}$', '−79.01 eV', '−0.01 eV'],
            ['Measured', '−79.005 eV', '']
          ],
          at: [1, 2, 2, 3, 0],
          note: 'The many-term value is, in effect, the exact ground energy of this Hamiltonian. It sits 0.01 eV below the measured energy because of effects the Hamiltonian leaves out: nuclear motion, relativity, and quantum electrodynamics.', noteAt: 3
        },
        say: ['Here is the scorecard, against the measured energy.', 'Ignoring the repulsion lands thirty electron volts too low. That number is not a bound at all: it belongs to a different Hamiltonian.', 'The first-order estimate is four point two electron volts high, and the floating charge cuts the error to one point five.', 'Trial functions with many terms, including the distance between the electrons, close the gap to about a hundredth of an electron volt. What remains comes from physics this Hamiltonian leaves out.']
      },
      {
        show: {
          type: 'sim', title: 'Other two-electron ions', sim: 'q6bHelium',
          config: { Z: 2, best: true, ions: [1, 2, 3, 4], script: [{ at: 1, Z: 3, zeta: 'best' }, { at: 1, delay: 5, Z: 4, zeta: 'best' }, { at: 2, Z: 1, zeta: 'best' }] }
        },
        say: ['The same guess works for any two-electron ion with nuclear charge Z. The algebra is unchanged, and the best charge is always Z minus five sixteenths.', 'For lithium plus and beryllium two plus, the bound again sits about one and a half electron volts above the measured energy, so the percentage error shrinks as Z grows.', 'For the hydrogen ion, H minus, it fails. The bound lies above a hydrogen atom plus a free electron, so it cannot show that H minus is bound. It is, by three quarters of an electron volt.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A trial with a floating charge $\\zeta$ gives $\\langle H\\rangle = (2\\zeta^2 - \\tfrac{27}{4}\\zeta)$ Ry: kinetic $2\\zeta^2$, attraction $-8\\zeta$, repulsion $\\tfrac54\\zeta$.',
            'The repulsion integral follows from the angle average $1/r_>$ and two radial integrals: $\\tfrac{5}{16}$ of $2\\zeta/a$.',
            'The minimum, at $\\zeta = 27/16$, is $-77.5$ eV: within 2 percent of the measured $-79.0$ eV, and a guaranteed bound.',
            'The best charge is screening made quantitative, and it works for every two-electron ion except H$^-$.'
          ]
        },
        say: ['To recap.', 'A trial function with a floating charge, zeta, gives an energy of two zeta squared minus twenty seven fourths zeta Rydbergs, from kinetic, attraction, and repulsion terms.', 'The repulsion follows from averaging over directions, which leaves one over the larger radius, and then two radial integrals.', 'The minimum, at twenty seven sixteenths, is minus seventy seven point five electron volts: within two percent of experiment, and a guaranteed upper bound.', 'The best charge is screening made quantitative. Next, a third approximation, built for wave functions that oscillate: the WKB approximation.']
      }
    ],
    explore: [
      {
        sim: 'q6bHelium', title: 'The screened-charge trial',
        config: { Z: 2, zeta: 2 },
        intro: 'Both electrons occupy the orbital $\\phi_\\zeta \\propto e^{-\\zeta r/a}$, while the nucleus keeps its true charge $Z$. The left panel shows $\\langle H\\rangle(\\zeta) = (2\\zeta^2 - 4Z\\zeta + \\tfrac54\\zeta)$ Ry against the measured energy (teal). The right panels show one electron’s radial density and the three pieces of the energy. Energies in eV.',
        tasks: [
          'With helium and $\\zeta = 2$, read the three pieces of the energy. Before you move the slider, predict which pieces fall and which rise as $\\zeta$ drops. Then lower $\\zeta$ to the minimum and check.',
          'At the minimum, compare the kinetic energy with $\\langle H\\rangle$, and the nucleus plus repulsion bars with $2\\langle H\\rangle$. What relation do you find? Move $\\zeta$ away from the minimum and check whether it still holds.',
          'Switch to Li$^+$ and Be$^{2+}$. Predict the best $\\zeta$ for each before you press **Jump to the minimum**, then compare the error readout with helium’s.',
          'Switch to H$^-$. Find the coral line for a hydrogen atom plus a free electron, and the **shows binding?** readout. Can any $\\zeta$ bring $\\langle H\\rangle$ below the line? What does that say, and not say, about whether H$^-$ exists?'
        ]
      }
    ],
    examples: [
      {
        title: 'The energy budget at the best charge',
        prompt: 'For helium’s screened trial at the best charge $\\zeta = 27/16$, find each piece of the energy in eV, check that they add to the minimum, and compare them with the unscreened guess $\\zeta = 2$. Use $1\\ \\text{Ry} = 13.6057$ eV.',
        steps: [
          '**Kinetic.** $\\langle T\\rangle = 2\\zeta^2\\ \\text{Ry} = 2(1.6875)^2(13.6057)\\ \\text{eV} = 77.49$ eV. At $\\zeta = 2$ it is $8$ Ry $= 108.85$ eV.',
          '**Attraction.** $\\langle V_{\\text{nuc}}\\rangle = -8\\zeta\\ \\text{Ry} = -8(1.6875)(13.6057)\\ \\text{eV} = -183.68$ eV. At $\\zeta = 2$ it is $-217.69$ eV.',
          '**Repulsion.** $\\langle V_{ee}\\rangle = \\tfrac54\\zeta\\ \\text{Ry} = 1.25(1.6875)(13.6057)\\ \\text{eV} = 28.70$ eV. At $\\zeta = 2$ it is $34.01$ eV.',
          '**Add.** $77.49 - 183.68 + 28.70 = -77.49$ eV, the minimum found in the lecture.',
          '**The budget.** Compared with $\\zeta = 2$, spreading the clouds saves $31.36$ eV of kinetic energy and $5.31$ eV of repulsion, and gives up $34.01$ eV of attraction. The net gain is $31.36 + 5.31 - 34.01 = 2.66$ eV.',
          '**A virial check.** At the minimum, $\\langle T\\rangle = 77.49$ eV $= -\\langle H\\rangle$, and the potential energy, $-183.68 + 28.70 = -154.98$ eV, is $2\\langle H\\rangle$. The exact ground state of any system held together by $1/r$ forces obeys these same relations, the virial theorem, and tuning one length scale is enough to impose them.'
        ],
        takeaway: 'Screening buys less kinetic energy and less repulsion, paid for with a weaker attraction. At the optimum, a guess with one adjustable length satisfies the virial theorem automatically.'
      },
      {
        title: 'How forgiving is the best charge?',
        prompt: 'Rewrite helium’s trial energy $\\langle H\\rangle = (2\\zeta^2 - \\tfrac{27}{4}\\zeta)$ Ry by completing the square, read off the minimum without calculus, and find how much a 5 percent error in $\\zeta$ costs.',
        steps: [
          '**Factor out 2.** $2\\zeta^2 - \\tfrac{27}{4}\\zeta = 2\\Big(\\zeta^2 - \\tfrac{27}{8}\\zeta\\Big)$.',
          '**Complete the square.** $\\zeta^2 - \\tfrac{27}{8}\\zeta = \\Big(\\zeta - \\tfrac{27}{16}\\Big)^2 - \\Big(\\tfrac{27}{16}\\Big)^2$. Expanding the square gives back $-2\\cdot\\tfrac{27}{16}\\,\\zeta = -\\tfrac{27}{8}\\zeta$.',
          '**Read off the minimum.** $\\langle H\\rangle = 2\\Big(\\zeta - \\tfrac{27}{16}\\Big)^2 - 2\\Big(\\tfrac{27}{16}\\Big)^2$ Ry. A square is never negative, so the minimum is at $\\zeta = \\tfrac{27}{16}$, where $\\langle H\\rangle = -\\tfrac{729}{128}$ Ry $= -77.49$ eV.',
          '**A 5 percent error.** Take $\\zeta = 1.05\\times\\tfrac{27}{16} = 1.772$. The square term adds $2(0.0844)^2 = 0.0142$ Ry $= 0.19$ eV.',
          '**Compare.** A 5 percent error in the charge raises the energy by $0.19$ eV, a quarter of a percent of $77.5$ eV: the second-order forgiveness of Lesson 6.7.',
          '**What tuning cannot fix.** The floor of this parabola, $-77.49$ eV, is still $1.5$ eV above the measured $-79.0$ eV. Tuning $\\zeta$ more finely cannot help; only a richer trial function can.'
        ],
        takeaway: 'Completing the square finds the minimum of a quadratic bound without calculus, and the curvature shows how forgiving the minimum is. A flat minimum also says the remaining error belongs to the family, not to the parameter.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Off the minimum',
        prompt: 'Evaluate helium’s trial energy $\\langle H\\rangle = (2\\zeta^2 - \\tfrac{27}{4}\\zeta)$ Ry at $\\zeta = 1.80$, in eV. Use $1\\ \\text{Ry} = 13.606$ eV.',
        answer: -77.15, tolAbs: 0.05, units: 'eV',
        hints: ['$2(1.80)^2 = 6.48$ and $\\tfrac{27}{4}(1.80) = 12.15$.'],
        solution: '$\\langle H\\rangle = (6.48 - 12.15)$ Ry $= -5.67$ Ry $= -77.15$ eV. That is $0.34$ eV above the minimum of $-77.49$ eV, as it must be: every $\\zeta$ gives a bound, and $\\zeta = 27/16$ gives the best one.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Size of the cloud',
        prompt: 'In hydrogen’s ground state the mean distance of the electron from the nucleus is $\\langle r\\rangle = \\tfrac32a$, with $a = 52.92$ pm. What is $\\langle r\\rangle$ for one electron in helium’s best screened trial, $\\zeta = 27/16$, in pm?',
        answer: 47.04, tol: 0.005, units: 'pm',
        hints: ['An orbital for charge $\\zeta$ is hydrogen’s, shrunk by a factor of $\\zeta$.'],
        solution: 'Every length scales as $1/\\zeta$, so $\\langle r\\rangle = \\dfrac{3a}{2\\zeta} = \\dfrac{3(52.92\\ \\text{pm})}{2(1.6875)} = 47.04$ pm. The unscreened guess, $\\zeta = 2$, gives $39.69$ pm: screening makes each cloud about 19 percent larger.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Why less than 2',
        prompt: 'The best trial charge for helium, $27/16$, is less than the nuclear charge, 2. Which statement explains why?',
        choices: ['Each electron is partly shielded by the other’s cloud, so a looser orbital lowers the total energy', 'Part of the nuclear charge disappears when a second electron arrives', 'Minimizing always lowers every parameter of a trial function', 'The exclusion principle forbids both electrons from seeing the full charge'],
        answer: 0,
        why: ['Right. A looser orbital saves kinetic energy and repulsion, and the partial shielding means little attraction is lost.', 'The nucleus keeps its full charge, 2; that is why the attraction term is $-8\\zeta$ Ry and not $-4\\zeta^2$ Ry.', 'Minimizing moves a parameter wherever the energy is lowest. For hydrogen the same family gives $\\zeta = 1$ exactly.', 'Both electrons share one orbital with opposite spins, which the exclusion principle allows.'],
        hints: ['Look at which energy terms depend on $\\zeta$, and how.'],
        solution: 'The trial charge sets the size of each orbital. A smaller $\\zeta$ means a larger cloud: less kinetic energy and less repulsion, at the cost of some attraction. Because each electron is partly shielded from the nucleus by the other, the balance tips toward a looser orbital, $\\zeta = 2 - \\tfrac{5}{16}$. The nucleus itself still has charge 2.'
      },
      {
        id: 'p4', level: 1, type: 'multi', tag: 'Which are bounds?',
        prompt: 'Which of these numbers are guaranteed upper bounds on the ground-state energy of helium’s Hamiltonian? Select all that apply.',
        choices: ['$-108.8$ eV, from ignoring the repulsion', '$-74.8$ eV, the first-order estimate', '$-77.5$ eV, from the floating charge', '$-79.01$ eV, from a trial function with many terms'],
        answer: [1, 2, 3],
        hints: ['A number is a variational bound if it is $\\langle H\\rangle$ for some normalized state, with the full Hamiltonian.'],
        solution: 'The first-order estimate is $\\langle H\\rangle$ in the normalized state $\\phi_2(r_1)\\phi_2(r_2)$, with the full Hamiltonian, so it is a bound; so are the floating-charge and many-term results. The value $-108.8$ eV is the exact ground energy of a different Hamiltonian, one with no repulsion, and it lies below the true energy. It bounds nothing.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Where binding begins',
        prompt: 'Treat the nuclear charge $Z$ of a two-electron ion as a number you can vary smoothly. The screened trial shows that the ion is bound only if its best energy, $-2\\big(Z - \\tfrac{5}{16}\\big)^2$ Ry, lies below $-Z^2$ Ry, the energy of the one-electron ion with the second electron at rest far away. Above what value of $Z$ does the trial show binding? Give $Z$ to three decimal places.',
        answer: 1.067, tolAbs: 0.002,
        hints: ['You need $2\\big(Z - \\tfrac{5}{16}\\big)^2 > Z^2$. For $Z > \\tfrac{5}{16}$ both sides are squares of positive numbers, so you can take square roots.', 'The square roots give $\\sqrt2\\,\\big(Z - \\tfrac{5}{16}\\big) > Z$. Collect the terms that contain $Z$.'],
        solution: 'Binding needs $-2\\big(Z - \\tfrac{5}{16}\\big)^2 < -Z^2$, that is, $2\\big(Z - \\tfrac{5}{16}\\big)^2 > Z^2$. Taking positive square roots, $\\sqrt2\\,\\big(Z - \\tfrac{5}{16}\\big) > Z$, so $(\\sqrt2 - 1)\\,Z > \\tfrac{5\\sqrt2}{16}$ and $Z > \\dfrac{5\\sqrt2/16}{\\sqrt2 - 1} = \\dfrac{0.4419}{0.4142} = 1.067$. Hydrogen, with $Z = 1$, falls short by about 7 percent, which is why this trial cannot show that H$^-$ exists. The failure belongs to the trial, not to nature: calculations with flexible trial functions find that two electrons stay bound for any $Z$ above about $0.91$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Every ion gains the same',
        prompt: 'For a two-electron ion of nuclear charge $Z$, the trial energy is $\\langle H\\rangle = (2\\zeta^2 - 4Z\\zeta + \\tfrac54\\zeta)$ Ry. Show that the minimum lies below the unscreened value, at $\\zeta = Z$, by the same amount for every $Z$, and give that amount in eV.',
        answer: 2.657, tol: 0.005, units: 'eV',
        hints: ['The minimum is at $\\zeta = Z - \\tfrac{5}{16}$, where $\\langle H\\rangle = -2\\big(Z - \\tfrac{5}{16}\\big)^2$ Ry.', 'At $\\zeta = Z$: $\\langle H\\rangle = (-2Z^2 + \\tfrac54Z)$ Ry. Expand the square in the minimum and subtract.'],
        solution: 'At $\\zeta = Z$: $\\langle H\\rangle = 2Z^2 - 4Z^2 + \\tfrac54Z = -2Z^2 + \\tfrac54Z$ Ry. The minimum, at $\\zeta = Z - \\tfrac{5}{16}$, is $-2\\big(Z - \\tfrac{5}{16}\\big)^2 = -2Z^2 + \\tfrac54Z - \\tfrac{25}{128}$ Ry. The difference is $\\tfrac{25}{128}$ Ry $= 0.1953 \\times 13.606$ eV $= 2.657$ eV, with no $Z$ left in it. Screening improves every two-electron ion by the same $2.66$ eV, which matters less and less as the total energy grows like $Z^2$.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'How much is inside',
        prompt: 'In the best helium trial, what fraction of the other electron’s cloud lies inside a sphere whose radius is one electron’s mean distance, $\\langle r\\rangle = 3a/2\\zeta$? Use the inner integral from the lecture: the fraction inside radius $r$ is $1 - e^{-x}(1 + x + x^2/2)$, with $x = 2\\zeta r/a$.',
        answer: 0.577, tol: 0.005,
        hints: ['At $r = 3a/2\\zeta$, $x = 2\\zeta r/a = 3$, whatever $\\zeta$ is.'],
        solution: 'With $x = 3$: $1 - e^{-3}(1 + 3 + 4.5) = 1 - 8.5(0.04979) = 1 - 0.423 = 0.577$. At its typical distance, an electron has about 58 percent of the other cloud inside it, screening the nucleus. Screening depends on where the electron is: near the nucleus almost none of the other cloud is inside, far out almost all of it. The single number $5/16$ is the compromise that minimizes the energy for this family.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'The virial theorem',
        prompt: 'For a two-electron ion of nuclear charge $Z$, show that at the best trial charge the kinetic and potential energies satisfy $\\langle T\\rangle = -\\langle H\\rangle$ and $\\langle V\\rangle = 2\\langle H\\rangle$, for every $Z$. Then explain why any trial function with a single adjustable length must satisfy these relations at its optimum when all the forces go as $1/r$.',
        hints: ['$\\langle T\\rangle = 2\\zeta^2$ Ry and $\\langle V\\rangle = \\langle V_{\\text{nuc}}\\rangle + \\langle V_{ee}\\rangle = (-4Z + \\tfrac54)\\zeta$ Ry. Use the minimum condition to rewrite $-4Z + \\tfrac54$.', 'For the general argument, stretch any trial by a length factor $L$: kinetic energy goes as $1/L^2$, Coulomb energy as $1/L$.'],
        solution: 'With $\\langle T\\rangle = 2\\zeta^2$ Ry and $\\langle V\\rangle = (-4Z + \\tfrac54)\\zeta$ Ry, the minimum condition $4\\zeta - 4Z + \\tfrac54 = 0$ says $-4Z + \\tfrac54 = -4\\zeta$. So at the minimum $\\langle V\\rangle = -4\\zeta^2$ Ry $= -2\\langle T\\rangle$, and $\\langle H\\rangle = \\langle T\\rangle + \\langle V\\rangle = -\\langle T\\rangle$. Then $\\langle V\\rangle = 2\\langle H\\rangle$. For the general argument, write any trial as $\\psi_L$, a fixed shape stretched by $L$. Then $\\langle T\\rangle = A/L^2$ and, with only $1/r$ forces, $\\langle V\\rangle = -B/L$, with $A$ and $B$ fixed by the shape. The minimum of $A/L^2 - B/L$ is at $L = 2A/B$, where $\\langle T\\rangle = B^2/4A$ and $\\langle V\\rangle = -B^2/2A = -2\\langle T\\rangle$. The exact ground state obeys the same relations, because it too cannot be improved by stretching.'
      }
    ],
    keyIdeas: [
      'Helium’s screened trial puts both electrons in a hydrogen-like orbital of adjustable charge $\\zeta$. Scaling hydrogen gives $\\langle T\\rangle = 2\\zeta^2$ Ry and $\\langle V_{\\text{nuc}}\\rangle = -8\\zeta$ Ry for the pair.',
      'The repulsion integral reduces, by averaging over directions to $1/r_>$, to two radial integrals: $\\langle V_{ee}\\rangle = \\tfrac58\\zeta\\,e^2/4\\pi\\varepsilon_0a = \\tfrac54\\zeta$ Ry.',
      'Minimizing $\\langle H\\rangle = (2\\zeta^2 - \\tfrac{27}{4}\\zeta)$ Ry gives $\\zeta = 27/16$ and $-77.5$ eV: within 2 percent of the measured $-79.0$ eV, better than first order, and a guaranteed bound.',
      'The best charge, $2 - \\tfrac{5}{16}$, is screening made quantitative. The same trial works for Li$^+$ and Be$^{2+}$, but cannot show that H$^-$ is bound.'
    ],
    equations: [
      { label: 'Screened trial', tex: '\\psi_\\zeta = \\frac{\\zeta^3}{\\pi a^3}\\,e^{-\\zeta(r_1 + r_2)/a}' },
      { label: 'Angle average', tex: '\\Big\\langle\\frac{1}{|\\vb r_1 - \\vb r_2|}\\Big\\rangle_{\\text{angles}} = \\frac{1}{r_>}' },
      { label: 'Repulsion', tex: '\\langle V_{ee}\\rangle = \\frac58\\,\\zeta\\,\\frac{e^2}{4\\pi\\varepsilon_0 a} = \\frac54\\,\\zeta\\ \\text{Ry}' },
      { label: 'Helium trial energy', tex: '\\langle H\\rangle(\\zeta) = \\Big(2\\zeta^2 - \\frac{27}{4}\\zeta\\Big)\\ \\text{Ry}, \\qquad \\zeta_{\\text{best}} = \\frac{27}{16}' }
    ],
    terms: [
      { term: 'Screening', def: 'The partial cancellation of the nuclear attraction on one electron by the charge of the others.' },
      { term: 'Effective nuclear charge', def: 'The reduced charge an electron appears to see; for helium’s simplest trial function, $Z_{\\text{eff}} = 27/16$.' },
      { term: 'Rydberg energy', def: 'The hydrogen binding energy, $1\\ \\text{Ry} = 13.606$ eV, a convenient unit for atomic energies; $e^2/4\\pi\\varepsilon_0a = 2$ Ry.' },
      { term: 'Two-electron (helium-like) ion', def: 'A nucleus of charge $Z$ with two electrons: H$^-$, He, Li$^+$, Be$^{2+}$, and so on.' },
      { term: 'Virial theorem', def: 'For a bound state held together by $1/r$ forces, $\\langle T\\rangle = -E$ and $\\langle V\\rangle = 2E$.' }
    ],
    further: [
      'Better helium trial functions include the distance between the electrons, $r_{12}$, explicitly, an idea due to Egil Hylleraas in 1929. With enough terms they fix the energy of this Hamiltonian to many decimal places, so that the remaining difference from experiment measures nuclear motion, relativity, and quantum electrodynamics.',
      'H$^-$ is bound by $0.754$ eV, and it matters in the Sun: it supplies most of the continuum opacity of the Sun’s visible surface. A trial function that lets the two electrons have different orbitals, one tight and one loose, does show that it is bound.'
    ]
  });

  // ======================================================================
  // 6.9 The WKB approximation
  // ======================================================================
  QM.lesson({
    id: 'q6l9',
    title: 'The WKB approximation',
    hook: 'Where a potential changes slowly, the wave function is a wave with a local wavelength, and one integral gives the energy levels.',
    objectives: [
      'Derive the WKB wave function $(C/\\sqrt{p})\\,e^{\\pm\\frac{i}{\\hbar}\\int p\\,\\dd x}$, naming the one approximation it makes.',
      'State when WKB is valid, $|\\dd\\lambda/\\dd x| \\ll 1$, and explain why it fails at turning points.',
      'Use the connection formula to derive the quantization rule $\\int_{x_1}^{x_2} p\\,\\dd x = (n - \\tfrac12)\\pi\\hbar$, with its hard-wall versions.',
      'Find WKB energies and count bound states for smooth wells, and judge their accuracy.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.9', title: 'The WKB approximation', sub: 'Waves with a local wavelength' },
        say: ['When a potential changes slowly, a quantum particle behaves almost classically: its wavelength shrinks where it speeds up, and stretches where it slows down.', 'The WKB approximation, named for Wentzel, Kramers, and Brillouin, turns that picture into wave functions and energy levels.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Constant potential: the solutions you know', 'A slowly varying potential: a local wavelength', 'Deriving the WKB wave function', 'Where it works, and where it fails', 'Turning points and the quantization rule'] },
        say: ['Here is the plan.', 'First, recall the exact solutions when the potential is constant.', 'Then let the potential vary slowly, and give the wave a local wavelength.', 'Next, derive the WKB wave function, one step at a time.', 'Then find where it works, and where it fails: at the turning points.', 'Finally, matching across the turning points gives a rule for the energy levels.'],
        hold: 1
      },
      {
        section: 'A local wavelength',
        show: {
          type: 'eq', title: 'What we know: a constant potential', size: 'sm',
          lines: [
            { tex: '\\psi\'\' = -\\frac{p^2}{\\hbar^2}\\,\\psi, \\qquad p = \\sqrt{2m\\,(E - V)}', note: 'the time-independent equation, rewritten with the classical momentum', at: 1 },
            { tex: 'E > V: \\quad \\psi = A\\,e^{ipx/\\hbar} + B\\,e^{-ipx/\\hbar}', note: 'oscillating (Lesson M4.2)', at: 2 },
            { tex: 'E < V: \\quad \\psi = C\\,e^{\\kappa x} + D\\,e^{-\\kappa x}, \\qquad \\kappa = \\frac{\\sqrt{2m\\,(V - E)}}{\\hbar}', note: 'growing and decaying (Lesson M4.3)', at: 3 },
            { tex: '\\lambda = \\frac{h}{p} = \\frac{2\\pi\\hbar}{p}', note: 'the de Broglie wavelength', at: 4 }
          ]
        },
        say: ['Start with what we know.', 'Write the time-independent Schrödinger equation with the classical momentum p, the square root of two m times E minus V. Then psi double prime is minus p squared over h-bar squared, times psi.', 'If V is constant and E is above it, p is constant, and the solutions oscillate: e to the plus or minus i p x over h-bar, as in Lesson M4.2.', 'If E is below V, the solutions grow and decay exponentially instead, as in Lesson M4.3.', 'In the oscillating case, the wavelength is h over p: the de Broglie wavelength.']
      },
      {
        show: {
          type: 'canvas', title: 'A wave whose wavelength follows the potential',
          setup(g) {
            const r = g.N.boundStates({ V: x => x * x * x * x, xmin: -2.7, xmax: 2.7, n: 1600, count: 7 });
            const k = 6, E = r.E[k], xt = Math.pow(E, 0.25);
            // classical normalization of the WKB envelope, (C^2/2) * integral of dx/p = 1, with x = xt sin(theta)
            let per = 0; const M = 400;
            for (let i = 0; i < M; i++) { const th = -PI / 2 + PI * (i + 0.5) / M; per += xt / (Math.sqrt(2 * E) * Math.sqrt(1 + Math.pow(Math.sin(th), 2))) * (PI / M); }
            g.state.L = { x: r.x, psi: r.psi[k], E: E, xt: xt, C: Math.sqrt(2 / per) };
          },
          draw(g, s) {
            const c = g.c, L = g.state.L, E = L.E, amp = 4.2;
            const F = g.frame(130, 175, 1020, 430, [-2.3, 2.3], [E - 6.5, E + 6.3]);
            const xs = g.N.linspace(-2.3, 2.3, 400);
            g.potential(F, xs, Array.from(xs).map(x => x * x * x * x), { alpha: 0.5, base: F.yr[0] });
            g.hline(F, E, { color: c.fg3, width: 1.2, x0: -L.xt, x1: L.xt });
            const xx = [], yy = [];
            for (let i = 0; i < L.x.length; i++) { const x = L.x[i]; if (x < -2.3 || x > 2.3) continue; xx.push(x); yy.push(E + amp * L.psi[i]); }
            g.path(F, xx, yy, { color: c.purple, width: 2.8 });
            g.md('vl', '$V = x^4$, state $n = 7$', F.X(-1.6), F.Y(E - 5.4), { size: 21, color: c.fg2, anchor: 'w' });
            const ae = g.alpha(s, 2);
            if (ae > 0) {
              const xe = [], up = [], dn = [];
              for (let i = 0; i <= 300; i++) { const x = -0.99 * L.xt + 1.98 * L.xt * i / 300, p = Math.sqrt(2 * (E - x * x * x * x)); xe.push(x); up.push(E + amp * L.C / Math.sqrt(p)); dn.push(E - amp * L.C / Math.sqrt(p)); }
              g.path(F, xe, up, { color: c.teal, width: 2.2, alpha: ae }); g.path(F, xe, dn, { color: c.teal, width: 2.2, alpha: ae });
              g.md('env', 'WKB envelope $\\pm C/\\sqrt{p(x)}$', F.X(1.6), F.Y(E - 5.4), { size: 21, color: c.teal, anchor: 'e', alpha: ae });
            }
            // a caliper showing the local wavelength h/p
            const xc = 0.7 * L.xt * Math.sin(0.42 * s.T), p = Math.sqrt(2 * (E - Math.pow(xc, 4))), lam = 2 * PI / p, yc = F.Y(E + 4.4);
            const xa = F.X(xc - lam / 2), xb = F.X(xc + lam / 2);
            g.line(xa, yc, xb, yc, { color: c.gold, width: 2.4 });
            g.line(xa, yc - 9, xa, yc + 9, { color: c.gold, width: 2.4 }); g.line(xb, yc - 9, xb, yc + 9, { color: c.gold, width: 2.4 });
            g.md('lam', '$\\lambda = h/p = ' + lam.toFixed(2) + '$', (xa + xb) / 2, yc - 24, { size: 21, color: c.gold });
            g.md('cap', 'Short wavelength where the particle is fast, long where it is slow. Units $\\hbar = m = 1$.', 640, 648, { size: 21, color: c.fg2, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Now let V change slowly. Here is a high state of a smooth well, computed exactly. Near the middle the particle moves fast and its wavelength, measured by the gold caliper, is short. Near the edges it slows, and the wavelength stretches.', 'The amplitude grows there too. A slow particle lingers, so it is more likely to be found where it moves slowly.', 'The teal envelope is what we are about to derive. It hugs the exact state everywhere except right at the turning points, where the particle stops.']
      },
      {
        section: 'The WKB wave function',
        show: {
          type: 'eq', title: 'An amplitude and a phase', size: 'sm',
          lines: [
            { tex: '\\psi(x) = A(x)\\,e^{i\\phi(x)}', note: 'a real amplitude $A$ and a real phase $\\phi$', at: 0 },
            { tex: '\\psi\' = \\big(A\' + iA\\phi\'\\big)\\,e^{i\\phi}', note: 'product rule', at: 1 },
            { tex: '\\psi\'\' = \\big(A\'\' + 2iA\'\\phi\' + iA\\phi\'\' - A\\phi\'^2\\big)\\,e^{i\\phi}', note: 'differentiate again', at: 2 },
            { tex: 'A\'\' - A\\phi\'^2 + i\\big(2A\'\\phi\' + A\\phi\'\'\\big) = -\\frac{p^2}{\\hbar^2}\\,A', note: 'substitute, and cancel $e^{i\\phi}$', at: 3, box: true }
          ]
        },
        say: ['Look for a solution in the form of an amplitude A times a phase factor, e to the i phi, with A and phi both real functions of x.', 'Differentiate once with the product rule: A prime, plus i A phi prime, all times the phase factor.', 'Differentiate again. Four terms appear: A double prime, two i A prime phi prime, i A phi double prime, and minus A phi prime squared.', 'Substitute into the Schrödinger equation, and cancel the common phase factor. Both sides are now complex numbers, so the real parts must match, and so must the imaginary parts.']
      },
      {
        show: {
          type: 'eq', title: 'Two equations, one approximation', size: 'sm',
          lines: [
            { tex: '\\text{imaginary: } \\; 2A\'\\phi\' + A\\phi\'\' = 0 \\;\\Rightarrow\\; \\big(A^2\\phi\'\\big)\' = 0', note: 'multiply by $A$: the left side is an exact derivative', at: 0 },
            { tex: 'A^2\\,\\phi\' = \\text{constant}', note: 'no approximation yet', at: 1 },
            { tex: '\\text{real: } \\; \\phi\'^2 = \\frac{p^2}{\\hbar^2} + \\frac{A\'\'}{A}', note: 'still exact', at: 2 },
            { tex: '\\frac{A\'\'}{A} \\ll \\frac{p^2}{\\hbar^2}: \\qquad \\phi\' = \\pm\\frac{p}{\\hbar}', note: 'the one approximation: the amplitude varies slowly', at: 3, box: true }
          ]
        },
        say: ['The imaginary part says two A prime phi prime plus A phi double prime is zero. Multiply by A, and the left side is exactly the derivative of A squared phi prime.', 'So A squared times phi prime is a constant. So far, nothing is approximate.', 'The real part says phi prime squared equals p squared over h-bar squared, plus A double prime over A. That is still exact.', 'Here is the one approximation. If the amplitude changes slowly, A double prime over A is tiny next to p squared over h-bar squared. Drop it, and phi prime is plus or minus p over h-bar.']
      },
      {
        show: {
          type: 'eq', title: 'The WKB wave function', size: 'sm',
          lines: [
            { tex: '\\phi(x) = \\pm\\frac{1}{\\hbar}\\int p(x)\\,\\dd x', note: 'integrate $\\phi\'$', at: 0 },
            { tex: 'A^2\\,\\frac{p}{\\hbar} = \\text{constant} \\;\\Rightarrow\\; A = \\frac{C}{\\sqrt{p}}', note: 'from the imaginary part', at: 1 },
            { tex: '\\psi(x) \\approx \\frac{C}{\\sqrt{p(x)}}\\;e^{\\pm\\frac{i}{\\hbar}\\int p(x)\\,\\dd x}', size: 40, at: 2, box: true },
            { tex: '|\\psi|^2 \\propto \\frac{1}{p} \\propto \\frac{1}{v}', note: 'like the time a classical particle spends near $x$', at: 3 }
          ]
        },
        say: ['Integrate phi prime: the phase is plus or minus one over h-bar, times the integral of p d x.', 'Then the imaginary part fixes the amplitude. A squared times p is constant, so A is a constant C over the square root of p.', 'Together, this is the WKB wave function: C over the square root of p, times e to the plus or minus i over h-bar times the integral of p d x. Real solutions combine the two signs into a cosine.', 'In words: the phase advances at the local wave number, and the probability density goes as one over the speed, just like the time a classical particle spends near each point.'],
        hold: 1.5
      },
      {
        section: 'Where it fails',
        show: {
          type: 'cards', title: 'Where it works, and where it fails', cols: 3,
          cards: [
            { k: '01 · Valid when', head: 'The wavelength changes slowly', tex: '\\frac{\\hbar\\,|p\'|}{p^2} = \\frac{1}{2\\pi}\\Big|\\frac{\\dd\\lambda}{\\dd x}\\Big| \\ll 1', texSize: 26, at: 0 },
            { k: '02 · Forbidden region', head: 'Real exponentials', tex: '\\psi \\approx \\frac{C}{\\sqrt{|p|}}\\,e^{\\pm\\frac{1}{\\hbar}\\int |p|\\,\\dd x}', texSize: 26, at: 2 },
            { k: '03 · Breakdown', head: 'At turning points', body: 'Where $E = V$, $p = 0$: the wavelength is infinite and $1/\\sqrt{p}$ blows up, while the true wave function stays finite.', at: 3 }
          ]
        },
        say: ['When is dropping A double prime safe? Since A goes as one over the square root of p, the neglected term is small when h-bar times the slope of p, over p squared, is small.', 'Since the wavelength is two pi h-bar over p, that says the wavelength changes by only a small fraction of itself over one wavelength.', 'Where E is below V, the same steps give real exponentials, built from the integral of the absolute value of p.', 'Both forms fail at a turning point, where E equals V. There p is zero, the wavelength is infinite, and one over the square root of p blows up, while the true wave function stays finite.'],
        ask: { q: 'In some region, the local wavelength of a particle grows from $2.00$ nm to $2.10$ nm over a distance of $2.0$ nm. Is the WKB form trustworthy there?', choices: ['Yes: $|\\dd\\lambda/\\dd x| \\approx 0.05$, well below 1', 'No: the wavelength changes by 0.1 nm, which is not zero', 'No: WKB needs a constant potential', 'Only if the particle is classically forbidden there'], answer: 0, explain: 'The slope of the wavelength is $0.10\\ \\text{nm}/2.0\\ \\text{nm} = 0.05$. The wavelength changes by about 5 percent over a whole wavelength, which is slow: WKB applies. It needs a slowly varying potential, not a constant one.' }
      },
      {
        show: {
          type: 'canvas', title: 'Up close at a turning point',
          setup(g) {
            // the exact solution for a straight-line potential, Ai(z), by its power series (accurate on [-9, 3])
            const ai = z => { const c1 = 0.355028053887817, c2 = 0.258819403792807, z3 = z * z * z; let f = 1, gg = z, tf = 1, tg = z; for (let k = 1; k < 120; k++) { tf *= z3 / ((3 * k - 1) * (3 * k)); tg *= z3 / ((3 * k) * (3 * k + 1)); f += tf; gg += tg; } return c1 * f - c2 * gg; };
            const zs = [], ys = []; for (let i = 0; i <= 700; i++) { const z = -9 + 12.2 * i / 700; zs.push(z); ys.push(ai(z)); }
            g.state.zs = zs; g.state.ys = ys;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const F = g.frame(110, 200, 1060, 370, [-9, 3.2], [-0.62, 0.78]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.rect(F.X(0), F.y, F.X(3.2) - F.X(0), F.h, { fill: c.potential, alpha: 0.5 * a0 });
            if (a2 > 0) g.rect(F.X(-2), F.y, F.X(1.2) - F.X(-2), F.h, { fill: 'rgba(183,140,31,0.16)', alpha: a2 });
            g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
            g.line(F.X(0), F.y, F.X(0), F.y + F.h, { color: c.fg3, width: 1.5, alpha: a0 });
            g.text('allowed: E > V', F.X(-6.5), F.y - 18, { font: 'heading', size: 20, color: c.fg2, align: 'center', alpha: a0 });
            g.text('forbidden: E < V', F.X(1.6), F.y - 18, { font: 'heading', size: 20, color: c.fg2, align: 'center', alpha: a0 });
            [-8, -6, -4, -2, 0, 2].forEach(v => g.text(mnus(v), F.X(v), F.y + F.h + 20, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a0 }));
            g.md('xl', 'distance from the turning point, in units of $\\ell = (\\hbar^2/2mF)^{1/3}$, where $F$ is the slope of $V$', F.X(-2.9), F.y + F.h + 52, { size: 19, color: c.fg3, alpha: a0 });
            g.path(F, st.zs, st.ys, { color: c.purple, width: 6, alpha: a0 });
            g.md('lex', 'exact (Airy function)', F.X(-8.8), F.Y(0.66), { size: 21, color: c.purple, anchor: 'w', alpha: a0 });
            if (a1 > 0) {
              const xa = [], ya = [], xb = [], yb = [];
              for (let i = 0; i <= 500; i++) { const z = -9 + 8.97 * i / 500, t = -z; xa.push(z); ya.push(Math.pow(t, -0.25) / Math.sqrt(PI) * Math.cos((2 / 3) * Math.pow(t, 1.5) - PI / 4)); }
              for (let i = 0; i <= 300; i++) { const z = 0.03 + 3.17 * i / 300; xb.push(z); yb.push(Math.pow(z, -0.25) / (2 * Math.sqrt(PI)) * Math.exp(-(2 / 3) * Math.pow(z, 1.5))); }
              g.path(F, xa, ya, { color: c.teal, width: 2.2, alpha: a1 });
              g.path(F, xb, yb, { color: c.teal, width: 2.2, alpha: a1 });
              g.md('lwk', 'WKB, both sides', F.X(-8.8), F.Y(0.54), { size: 21, color: c.teal, anchor: 'w', alpha: a1 });
            }
            g.md('zone', 'WKB fails within a few $\\ell$', F.X(-0.4), F.Y(-0.5), { size: 21, color: c.gold, alpha: a2 });
          }
        },
        say: ['Here is a close look at a turning point. Near it, any smooth potential is nearly a straight line, and for a straight line the equation has an exact solution, the Airy function, in purple.', 'The teal curves are the WKB forms: an oscillation on the allowed side, and a decaying exponential on the forbidden side.', 'Far from the turning point they lie right on the exact curve. Within a few natural lengths of it they blow up, while the exact curve passes smoothly through.']
      },
      {
        show: {
          type: 'eq', title: 'Connection formulas', size: 'sm',
          lines: [
            { tex: '\\text{near a turning point } a: \\quad V(x) \\approx E + V\'(a)\\,(x - a) \\;\\Rightarrow\\; \\text{Airy functions, exactly}', size: 24, color: 'fg2', at: 0 },
            { tex: '\\frac{2C}{\\sqrt{p}}\\cos\\!\\Big[\\frac{1}{\\hbar}\\int_x^{a} p\\,\\dd x\' - \\frac{\\pi}{4}\\Big] \\;\\longleftrightarrow\\; \\frac{C}{\\sqrt{|p|}}\\exp\\!\\Big[-\\frac{1}{\\hbar}\\int_a^{x} |p|\\,\\dd x\'\\Big]', box: true, size: 30, note: 'allowed for $x < a$, forbidden for $x > a$', at: 1 },
            { tex: '\\text{the } \\tfrac{\\pi}{4}: \\text{ the wave leaks a little past a soft wall before turning}', size: 24, color: 'fg2', at: 2 }
          ]
        },
        say: ['To cross a turning point, match the WKB forms to the exact straight-line solution on each side. The matching uses the far-away forms of the Airy function, which we state rather than derive.', 'The result is a connection formula. A solution that decays into the forbidden region must be, on the allowed side, a cosine with twice the amplitude and a phase shifted by pi over four.', 'That quarter-pi lag is the mark of a soft wall: the wave leaks a little way past the turning point before it turns around.']
      },
      {
        section: 'The quantization rule',
        show: {
          type: 'eq', title: 'Two walls must agree', size: 'sm',
          lines: [
            { tex: '\\text{from the left: } \\; \\psi \\propto \\cos\\Big[\\theta(x) - \\frac{\\pi}{4}\\Big], \\qquad \\theta(x) = \\frac{1}{\\hbar}\\int_{x_1}^{x} p\\,\\dd x\'', at: 1 },
            { tex: '\\text{from the right: } \\; \\psi \\propto \\cos\\Big[\\Theta - \\theta(x) - \\frac{\\pi}{4}\\Big], \\qquad \\Theta = \\theta(x_2)', note: 'the phase measured back from $x_2$', at: 2 },
            { tex: '\\cos\\Big[\\Theta - \\theta - \\frac{\\pi}{4}\\Big] = \\cos\\Big[\\theta - \\frac{\\pi}{4} - \\Big(\\Theta - \\frac{\\pi}{2}\\Big)\\Big]', note: 'cosine is even: flip the sign of the angle', at: 3 },
            { tex: '\\Theta - \\frac{\\pi}{2} = (n - 1)\\,\\pi \\;\\Rightarrow\\; \\int_{x_1}^{x_2} p\\,\\dd x = \\Big(n - \\frac12\\Big)\\pi\\hbar', at: 4, box: true }
          ]
        },
        say: ['Now put soft walls on both sides, at turning points x one and x two.', 'Connecting from the left wall gives a cosine of theta minus pi over four, where theta is the phase built up from x one.', 'Connecting from the right wall gives the same kind of cosine, but with the phase measured back from x two: capital theta minus theta, minus pi over four.', 'Cosine is even, so flip the sign of its angle. The second form is then the first, shifted by capital theta minus pi over two.', 'Two cosines agree everywhere only if that shift is a whole number of pi. So the total phase is n minus one half, times pi.']
      },
      {
        show: {
          type: 'eq', title: 'The quantization rule', size: 'sm',
          lines: [
            { tex: '\\int_{x_1}^{x_2} p(x)\\,\\dd x = \\Big(n - \\frac12\\Big)\\pi\\hbar, \\qquad n = 1, 2, 3, \\dots', size: 38, at: 0, box: true },
            { tex: '\\oint p\\,\\dd x = \\Big(n - \\frac12\\Big)\\,h', note: 'a full orbit encloses this area in the plane of $x$ and $p$', at: 1 },
            { tex: '\\text{one hard wall: } \\; n - \\tfrac14, \\qquad \\text{two hard walls: } \\; n', note: 'a hard wall forces a node, with no leaking', at: 2 }
          ]
        },
        say: ['Between the turning points, the integral of p d x is n minus one half, times pi h-bar. That is the WKB quantization rule.', 'Around a full classical orbit, there and back, the integral doubles. It is the area the orbit encloses in the plane of position and momentum, so each new state claims one more cell of area h.', 'A hard wall, where the wave function must vanish, changes the one half to one quarter, and two hard walls remove it.', 'In words: between hard walls a whole number of half cycles fits. Each soft wall lets the wave spill past it by an eighth of a cycle, so two soft walls leave n minus one half.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Test: the harmonic oscillator', size: 'sm',
          lines: [
            { tex: 'V = \\tfrac12 m\\omega^2x^2: \\qquad x_{1,2} = \\mp\\sqrt{\\frac{2E}{m\\omega^2}}', note: 'the turning points, where $V = E$', at: 0 },
            { tex: '\\int_{x_1}^{x_2}\\sqrt{2mE - m^2\\omega^2x^2}\\,\\dd x = \\frac{\\pi E}{\\omega}', note: 'half the area of an ellipse with semi-axes $\\sqrt{2mE}$ and $\\sqrt{2E/m\\omega^2}$', at: 1 },
            { tex: '\\frac{\\pi E}{\\omega} = \\Big(n - \\frac12\\Big)\\pi\\hbar \\;\\Rightarrow\\; E_n = \\Big(n - \\frac12\\Big)\\hbar\\omega', at: 2, box: true }
          ]
        },
        say: ['Test the rule on the oscillator. The turning points are where the potential energy equals E.', 'The integral of p d x between them is half the area of an ellipse, with semi-axes the square root of two m E and the square root of two E over m omega squared. That gives pi E over omega.', 'Set it equal to n minus one half, times pi h-bar. Then E is n minus one half, times h-bar omega. With n starting at one, that is exactly the oscillator spectrum of Lesson 2.9, ground state included.'],
        ask: { q: 'For the infinite square well of width $a$, the rule with two hard walls says $\\int_0^a p\\,\\dd x = pa = n\\pi\\hbar$. How do the WKB energies compare with the exact ones?', choices: ['They are exact', 'They are too low by a constant', 'They are too high for small $n$', 'The rule cannot be used, because $V$ is not smooth'], answer: 0, explain: 'Inside the well $p$ is constant, so $pa = n\\pi\\hbar$ gives $p = n\\pi\\hbar/a$ and $E = p^2/2m = n^2\\pi^2\\hbar^2/2ma^2$, the exact energies of Lesson 2.4. With hard walls and a flat floor, the wave really is a sine with a fixed wavelength.' }
      },
      {
        show: {
          type: 'sim', title: 'WKB levels against exact levels for x⁴', sim: 'wkb',
          config: { mode: 'levels', modes: ['levels'], potential: 'quartic', level: 1, anim: [{ at: 1, to: { level: 6 }, dur: 4.5, delay: 0.6 }] }
        },
        say: ['How well does the rule do for a potential with no exact formula? Here are the levels of an x to the fourth well: exact in purple, WKB in teal, and the errors on the right.', 'The ground state is eighteen percent low, because it is never far from its turning points. By the second level the error is about one percent, and by the sixth, about a tenth of a percent.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Where $V$ varies slowly, $\\psi \\approx (C/\\sqrt{p})\\,e^{\\pm\\frac{i}{\\hbar}\\int p\\,\\dd x}$: a local wavelength $h/p$ and an amplitude $\\propto 1/\\sqrt{p}$.',
            'The one approximation drops $A\'\'/A$; it holds when $|\\dd\\lambda/\\dd x| \\ll 1$, and fails at turning points.',
            'Connection formulas across soft walls give $\\int p\\,\\dd x = (n - \\tfrac12)\\pi\\hbar$; hard walls change the $\\tfrac12$.',
            'The rule is exact for the oscillator and the box, and good to a percent from the second level up in smooth wells.'
          ]
        },
        say: ['To recap.', 'Where the potential varies slowly, the wave function is a wave with a local wavelength h over p, and an amplitude proportional to one over the square root of p.', 'Its one approximation holds when the wavelength changes slowly, and it fails at the turning points.', 'Connecting the solutions across soft walls gives the quantization rule: the integral of p d x equals n minus one half, times pi h-bar.', 'The rule is exact for the oscillator and the box, and accurate above the lowest level in smooth wells. Next, the same integral, under a barrier, gives tunneling.']
      }
    ],
    explore: [
      {
        sim: 'wkb', title: 'WKB levels against exact levels',
        config: { mode: 'levels', modes: ['levels'], potential: 'quartic', level: 1 },
        intro: 'Exact energy levels and wave functions (purple, from a fine finite-difference solution) against the WKB rule $\\int p\\,\\dd x = (n - \\tfrac12)\\pi\\hbar$ (teal), in units $\\hbar = m = 1$. The bars on the right show each level’s error on a log scale.',
        tasks: [
          'Choose **Harmonic** and read the errors. Explain the result with the ellipse area from the lecture.',
          'Choose **Quartic** and step through **Show the state** $n = 1$ to $6$. Where along $x$ does the teal WKB wave function depart most from the purple one? Relate it to the turning-point picture.',
          'Choose **V-shaped**. Near each turning point its potential is exactly a straight line, the shape behind the connection formulas, but it has a sharp corner at the center. Predict whether its errors are larger or smaller than the quartic’s, level by level, then check. Is its ground state too high or too low?',
          'For the **V-shaped** well, show level 6 and read its turning points. Estimate $|\\dd\\lambda/\\dd x|$ halfway between the center and a turning point, and again a tenth of the way in from a turning point. Where do the teal and purple wave functions visibly part?'
        ]
      }
    ],
    examples: [
      {
        title: 'WKB levels of an exponential well',
        prompt: 'An electron is bound by $V(x) = -V_0\\,e^{-|x|/L}$, with $V_0 = 1.00$ eV and $L = 0.500$ nm, a smooth model of a short-range attraction. Use WKB to count its bound states and find their energies. A numerical solution gives $-0.557$, $-0.151$, and $-0.028$ eV. For an electron, $\\sqrt{2m}/\\hbar = 5.123\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$.',
        steps: [
          '**Set up the integral.** Write a bound energy as $E = -\\kappa^2$, with energies in eV. On the right half, from $x = 0$ to the turning point $x_t$ where $V_0e^{-x_t/L} = \\kappa^2$, the momentum is $\\sqrt{2m}\\,\\sqrt{V_0e^{-x/L} - \\kappa^2}$. The left half contributes the same.',
          '**Substitute.** Let $y = \\sqrt{V_0e^{-x/L} - \\kappa^2}$, which runs from $y_0 = \\sqrt{V_0 - \\kappa^2}$ at $x = 0$ down to $0$ at $x_t$. Differentiating $y^2$ gives $2y\\,\\dd y = -\\dfrac{y^2 + \\kappa^2}{L}\\,\\dd x$.',
          '**Integrate.** $\\displaystyle\\int_0^{x_t} y\\,\\dd x = 2L\\int_0^{y_0}\\frac{y^2}{y^2 + \\kappa^2}\\,\\dd y = 2L\\Big[y_0 - \\kappa\\arctan\\frac{y_0}{\\kappa}\\Big]$, after writing $\\dfrac{y^2}{y^2 + \\kappa^2} = 1 - \\dfrac{\\kappa^2}{y^2 + \\kappa^2}$.',
          '**The rule.** Both turning points are soft, so $\\dfrac{\\sqrt{2m}}{\\hbar}\\cdot 4L\\Big[y_0 - \\kappa\\arctan\\dfrac{y_0}{\\kappa}\\Big] = \\Big(n - \\dfrac12\\Big)\\pi$.',
          '**How many levels.** The left side grows as $E$ rises toward 0, where it reaches $\\dfrac{\\sqrt{2m}}{\\hbar}\\,4L\\sqrt{V_0} = 5.123(4)(0.500)(1.00) = 10.25$. Since $(n - \\tfrac12)\\pi$ is $7.85$ for $n = 3$ and $11.0$ for $n = 4$, there are three bound states, as the exact solution finds.',
          '**The energies.** Solving the rule for $\\kappa$ by bisection gives $E_1 = -0.497$ eV, $E_2 = -0.155$ eV, and $E_3 = -0.024$ eV.',
          '**Compare.** The ground state comes out 11 percent too shallow and the second level within 3 percent. The barely bound third level is off by 12 percent: near its outer turning points the potential is so flat that the natural length of the turning point, worked example 2, exceeds $L$, and the straight-line picture behind the connection formulas breaks down.'
        ],
        takeaway: 'WKB turns a smooth well into one integral and a root. It works best for levels well above the bottom and well below the top; the ground state and a barely bound last level carry the largest errors.'
      },
      {
        title: 'How close to a turning point can you trust WKB?',
        prompt: 'Near a turning point $x_t$, a smooth potential is nearly a straight line, $V \\approx E + F\\,(x - x_t)$, with slope $F > 0$. (a) At a distance $d$ into the allowed region, show that $|\\dd\\lambda/\\dd x| = \\pi(\\ell/d)^{3/2}$, where $\\ell = (\\hbar^2/2mF)^{1/3}$. (b) How far from the turning point must you be for $|\\dd\\lambda/\\dd x| < 0.1$? (c) Evaluate $\\ell$ and that distance for an electron where the potential rises at $F = 0.050$ eV/nm. Use $\\hbar^2/2m = 0.0381$ eV·nm² for an electron.',
        steps: [
          '**Momentum near the turning point.** A distance $d$ into the allowed side, $E - V = Fd$, so $p = \\sqrt{2mFd}$.',
          '**Local wavelength.** $\\lambda = \\dfrac{h}{p} = \\dfrac{2\\pi\\hbar}{\\sqrt{2mF}}\\,d^{-1/2}$.',
          '**Its slope.** Differentiate with respect to $d$: $\\Big|\\dfrac{\\dd\\lambda}{\\dd x}\\Big| = \\dfrac{\\pi\\hbar}{\\sqrt{2mF}}\\,d^{-3/2}$.',
          '**The natural length.** With $\\ell^3 = \\hbar^2/2mF$, the factor $\\hbar/\\sqrt{2mF}$ equals $\\ell^{3/2}$, so $|\\dd\\lambda/\\dd x| = \\pi(\\ell/d)^{3/2}$. At $d = \\ell$ it is $\\pi$: WKB is useless there.',
          '**The condition.** Read "much less than 1" strictly, as below $0.1$. Then $\\pi(\\ell/d)^{3/2} < 0.1$ means $(\\ell/d)^{3/2} < 0.0318$, so $\\ell/d < 0.100$: you need $d > 10\\,\\ell$.',
          '**Numbers.** $\\ell = \\Big(\\dfrac{0.0381\\ \\text{eV nm}^2}{0.050\\ \\text{eV/nm}}\\Big)^{1/3} = (0.762\\ \\text{nm}^3)^{1/3} = 0.91$ nm. So by this strict standard WKB is reliable from about $9$ nm into the allowed region, where the kinetic energy is $Fd \\approx 0.45$ eV.',
          '**Interpretation.** Within a few $\\ell$ of each turning point the WKB form fails outright, and by about $10\\,\\ell$ it is very accurate; in between it improves steadily. The connection formulas bridge that zone with the exact straight-line solution. A steeper slope makes $\\ell$, and the zone, smaller.'
        ],
        takeaway: 'Every turning point carries a natural length $\\ell = (\\hbar^2/2mF)^{1/3}$. WKB needs the region of interest to reach many $\\ell$ beyond the turning points, which is why it works best for high levels in wide, smooth wells.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Validity',
        prompt: 'Where is the WKB wave function $(C/\\sqrt{p})\\,e^{\\pm\\frac{i}{\\hbar}\\int p\\,\\dd x}$ least reliable?',
        choices: ['Deep inside the classically allowed region', 'Near the classical turning points', 'Far out in the forbidden region, where $\\psi$ is tiny', 'Wherever the potential energy is large'],
        answer: 1,
        why: ['There $p$ is large and the wavelength changes slowly: the best case.', 'Right. At a turning point $p \\to 0$, the local wavelength diverges, and $1/\\sqrt{p}$ blows up.', 'Far from the turning point the decaying exponential is accurate; it is small, not wrong.', 'A large $V$ is fine as long as it varies slowly compared with the local wavelength.'],
        hints: ['WKB needs the wavelength to change little over one wavelength. Where does the wavelength itself become infinite?'],
        solution: 'WKB needs $|\\dd\\lambda/\\dd x| \\ll 1$ with $\\lambda = h/p$. At a turning point $p = 0$, so $\\lambda$ diverges and the condition fails; the WKB amplitude $1/\\sqrt{p}$ even blows up there, while the true wave function stays finite. The connection formulas exist to carry the solution across these points.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Local wavelength',
        prompt: 'At some point in a smooth well, an electron’s kinetic energy $E - V$ is $3.00$ eV. What is its local wavelength $\\lambda = h/p$, in nm? Use $hc = 1239.8$ eV·nm and $m_ec^2 = 0.511$ MeV.',
        answer: 0.708, tol: 0.005, units: 'nm',
        hints: ['In energy units, $pc = \\sqrt{2(m_ec^2)(E - V)}$. Then $\\lambda = hc/pc$.'],
        solution: '$pc = \\sqrt{2(0.511\\times10^6\\ \\text{eV})(3.00\\ \\text{eV})} = 1751$ eV, so $\\lambda = \\dfrac{1239.8\\ \\text{eV nm}}{1751\\ \\text{eV}} = 0.708$ nm. Where the kinetic energy is four times smaller, the local wavelength is twice as long.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Where it lingers',
        prompt: 'In a WKB state, point A has kinetic energy $E - V = 4.0$ eV and point B has $1.0$ eV. By what factor is the probability density at B larger than at A (averaged over a wavelength)?',
        answer: 2, tol: 0.005,
        hints: ['$|\\psi|^2 \\propto 1/p$, and $p \\propto \\sqrt{E - V}$.'],
        solution: 'The WKB amplitude is $C/\\sqrt{p}$, so the density averaged over the oscillation goes as $1/p \\propto 1/\\sqrt{E - V}$. The ratio is $\\sqrt{4.0/1.0} = 2$. The particle moves half as fast at B, so it spends twice as much time there, as a classical particle would.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Counting cells',
        prompt: 'The classical orbit at energy $E$ in a smooth well encloses an area $\\oint p\\,\\dd x = 7.8\\,h$ in the plane of $x$ and $p$. According to the WKB rule, how many bound states lie below $E$?',
        answer: 8, tolAbs: 0.01,
        hints: ['State $n$ has $\\oint p\\,\\dd x = (n - \\tfrac12)h$, and the area grows with energy.'],
        solution: 'States below $E$ are those with $(n - \\tfrac12)h < 7.8\\,h$, that is $n < 8.3$: $n = 1$ through $8$. So eight states lie below $E$. Each state takes up one cell of area $h$ in the plane of position and momentum, with half a cell to spare at the bottom.'
      },
      {
        id: 'p5', level: 2, type: 'expr', tag: 'States in a Gaussian well',
        prompt: 'For a smooth well with $V < 0$ everywhere and $V \\to 0$ far away, the WKB rule predicts about $N = \\dfrac{1}{\\pi\\hbar}\\displaystyle\\int\\sqrt{-2mV}\\,\\dd x + \\dfrac12$ bound states (round down). Evaluate $N$ for the Gaussian well $V = -V_0\\,e^{-x^2/w^2}$. Enter it in terms of `V0`, `w`, `m`, and `hbar`.',
        answer: '2*w*sqrt(m*V0/pi)/hbar + 1/2', vars: { V0: [0.5, 3], w: [0.5, 3], m: [0.5, 2], hbar: [0.5, 2] }, placeholder: '2*w*sqrt(...)/hbar + 1/2',
        hints: ['$\\sqrt{-2mV} = \\sqrt{2mV_0}\\,e^{-x^2/2w^2}$: taking the square root halves the exponent.', '$\\int e^{-x^2/2w^2}\\,\\dd x = \\sqrt{2\\pi}\\,w$.'],
        solution: '$\\sqrt{-2mV} = \\sqrt{2mV_0}\\,e^{-x^2/2w^2}$, and $\\int e^{-x^2/2w^2}\\,\\dd x = \\sqrt{2\\pi}\\,w$, so $N = \\dfrac{\\sqrt{2mV_0}\\sqrt{2\\pi}\\,w}{\\pi\\hbar} + \\dfrac12 = \\dfrac{2w}{\\hbar}\\sqrt{\\dfrac{mV_0}{\\pi}} + \\dfrac12$. The count grows in proportion to the width and to the square root of the depth. The reason: the rule is satisfied at $E \\to 0$ by the largest $n$ with $(n - \\tfrac12)\\pi\\hbar$ below $\\int\\sqrt{-2mV}\\,\\dd x$, the phase integral at zero energy.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Count them',
        prompt: 'Use the result of the previous problem for an electron in a Gaussian well with $V_0 = 1.00$ eV and $w = 1.00$ nm. How many bound states does WKB predict? Use $\\sqrt{2m}/\\hbar = 5.123\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$, so $\\sqrt{m}/\\hbar = 3.623\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$.',
        answer: 4, tolAbs: 0.01,
        hints: ['$N = \\dfrac{2w}{\\hbar}\\sqrt{\\dfrac{mV_0}{\\pi}} + \\dfrac12 = 2w\\,\\dfrac{\\sqrt m}{\\hbar}\\sqrt{\\dfrac{V_0}{\\pi}} + \\dfrac12$. Round down.'],
        solution: '$N = 2(1.00)(3.623)\\sqrt{1.00/\\pi} + \\tfrac12 = 7.246(0.5642) + 0.5 = 4.09 + 0.5 = 4.59$. Rounding down, WKB predicts 4 bound states, and a numerical solution finds exactly four, at $-0.819$, $-0.489$, $-0.228$, and $-0.051$ eV.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'A second state appears',
        prompt: 'An exponential well $V = -V_0\\,e^{-|x|/L}$ of range $L = 0.500$ nm holds one bound state when it is shallow. Using the counting idea of worked example 1, at what depth $V_0$ does WKB predict that a second bound state appears, for an electron? Give $V_0$ in eV. Use $\\sqrt{2m}/\\hbar = 5.123\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$.',
        answer: 0.2115, tol: 0.01, units: 'eV',
        hints: ['At $E \\to 0$ the phase integral reaches $\\dfrac{\\sqrt{2m}}{\\hbar}\\,4L\\sqrt{V_0}$.', 'The second state appears when that maximum reaches $(2 - \\tfrac12)\\pi = 1.5\\pi$.'],
        solution: 'The second state exists when the largest phase integral reaches $\\tfrac32\\pi$: $5.123(4)(0.500)\\sqrt{V_0} = 1.5\\pi$, so $\\sqrt{V_0} = \\dfrac{4.712}{10.25} = 0.460$ and $V_0 = 0.2115$ eV. The exact threshold, from a numerical solution, is $0.220$ eV, so WKB is 4 percent low, a fair result for a state that appears just at the edge of binding, where the approximation is weakest.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'A flat-bottomed well',
        prompt: 'An electron moves in a well with a flat floor and parabolic sides: $V = 0$ for $|x| < a$, and $V = \\tfrac12 m\\omega^2(|x| - a)^2$ for $|x| > a$, with $a = 1.00$ nm and $\\hbar\\omega = 0.100$ eV. Use the WKB rule to find the energy of the second level, $n = 2$, in meV. Use $\\sqrt{2m}/\\hbar = 5.123\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$.',
        answer: 66.13, tol: 0.01, units: 'meV',
        hints: ['Split $\\int p\\,\\dd x$ into the floor, which gives $2a\\sqrt{2mE}$, and the two sides. Each side is a quarter of the ellipse from the lecture’s oscillator test, so together they give $\\pi E/\\omega$.', 'Divide the rule by $\\pi\\hbar$ and write $E = q^2\\hbar\\omega$. It becomes the quadratic $q^2 + \\beta q = n - \\tfrac12$, with $\\beta = \\dfrac{2a\\sqrt{2m\\hbar\\omega}}{\\pi\\hbar}$.'],
        solution: 'Between the turning points, $\\int p\\,\\dd x = 2a\\sqrt{2mE} + 2\\cdot\\dfrac{\\pi E}{2\\omega}$. The floor has constant momentum over a length $2a$, and each side is a quarter of the ellipse with semi-axes $\\sqrt{2mE}$ and $\\sqrt{2E/m\\omega^2}$, of area $\\tfrac{\\pi}{4}\\cdot\\dfrac{2E}{\\omega}$. Set this equal to $(n - \\tfrac12)\\pi\\hbar$, divide by $\\pi\\hbar$, and write $E = q^2\\hbar\\omega$: $\\;q^2 + \\beta q = n - \\tfrac12$, with $\\beta = \\dfrac{2a}{\\pi}\\cdot\\dfrac{\\sqrt{2m}}{\\hbar}\\cdot\\sqrt{\\hbar\\omega} = \\dfrac{2(1.00)(5.123)(0.3162)}{\\pi} = 1.031$. For $n = 2$, the positive root is $q = \\dfrac{-1.031 + \\sqrt{1.031^2 + 6}}{2} = \\dfrac{-1.031 + 2.658}{2} = 0.813$, so $E_2 = q^2\\hbar\\omega = 0.661(0.100\\ \\text{eV}) = 66.1$ meV. A numerical solution gives $65.3$ meV, so WKB is about 1 percent high. Two checks. With $a = 0$ the quadratic gives $q^2 = n - \\tfrac12$, the oscillator exactly. For $n = 1$ it gives $12.9$ meV against the exact $17.5$ meV, 26 percent low: the ground state’s wavelength, about 9 nm, is far longer than the 2 nm floor, so the potential is not slowly varying on that state’s scale.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Why the levels crowd together',
        prompt: 'The four bound states of the Gaussian well in the counting problem above lie at $-0.819$, $-0.489$, $-0.228$, and $-0.051$ eV: their spacings shrink as they near $E = 0$. Explain this with the WKB rule. First show that neighboring levels near energy $E$ are spaced by $\\Delta E \\approx 2\\pi\\hbar/T(E)$, where $T(E)$ is the period of the classical motion at that energy. Then explain what happens to $T(E)$ in this well as $E \\to 0$, and check that the same formula gives equal spacings for the oscillator.',
        hints: ['Write $S(E) = \\oint p\\,\\dd x$, so that $S(E_n) = (n - \\tfrac12)h$. Neighbors differ by one unit of $n$, so $S(E_{n+1}) - S(E_n) = h \\approx \\Delta E\\,\\dfrac{\\dd S}{\\dd E}$.', '$p = \\sqrt{2m(E - V)}$ gives $\\dfrac{\\partial p}{\\partial E} = \\dfrac{m}{p} = \\dfrac1v$. What is $\\oint \\dd x/v$?', 'Near $E = 0$ the turning points sit far out on the gentle tail of the well, where $E - V$ is tiny. How fast does the particle move there?'],
        solution: 'Write $S(E) = \\oint p\\,\\dd x$, so that level $n$ satisfies $S(E_n) = (n - \\tfrac12)h$. Neighboring levels differ by one unit of $n$, so $S(E_{n+1}) - S(E_n) = h$, and for closely spaced levels $S(E_{n+1}) - S(E_n) \\approx \\Delta E\\,\\dfrac{\\dd S}{\\dd E}$. Since $p = \\sqrt{2m(E - V)}$, $\\dfrac{\\partial p}{\\partial E} = \\dfrac{m}{p} = \\dfrac{1}{v}$. (The turning points move with $E$, but $p = 0$ there, so moving them adds nothing to first order.) So $\\dfrac{\\dd S}{\\dd E} = \\oint\\dfrac{\\dd x}{v} = T(E)$, the time for one round trip, and $\\Delta E \\approx \\dfrac{h}{T(E)} = \\dfrac{2\\pi\\hbar}{T(E)}$. In the Gaussian well, a particle with $E$ just below $0$ climbs far out along the tail, where $V$ is nearly flat and only slightly below $E$, so it crawls there and takes longer and longer to turn around. As $E \\to 0$, $T(E)$ grows without limit and the spacing shrinks toward zero: the gaps $0.330$, $0.261$, and $0.177$ eV between the four levels show the start of this crowding. For the oscillator, $T = 2\\pi/\\omega$ at every energy, so $\\Delta E = \\hbar\\omega$ everywhere, the exact spacing. In general, the level spacing near $E$ is $\\hbar$ times the classical angular frequency at that energy: the correspondence principle in WKB form.'
      }
    ],
    keyIdeas: [
      'Where the potential varies slowly, $\\psi \\approx (C/\\sqrt{p})\\,e^{\\pm\\frac{i}{\\hbar}\\int p\\,\\dd x}$: a wave with local wavelength $h/p$ and an amplitude that grows where the particle is slow. The only approximation is dropping $A\'\'/A$.',
      'WKB is valid when $|\\dd\\lambda/\\dd x| \\ll 1$ and fails within a few natural lengths $\\ell = (\\hbar^2/2mF)^{1/3}$ of a turning point. The connection formulas, from the exact straight-line (Airy) solution, carry a decaying exponential into a cosine with a $\\pi/4$ lag.',
      'The quantization rule is $\\int_{x_1}^{x_2}p\\,\\dd x = (n - \\tfrac12)\\pi\\hbar$ for two soft walls, $(n - \\tfrac14)\\pi\\hbar$ with one hard wall, and $n\\pi\\hbar$ with two: each state claims one cell of area $h$ in phase space.',
      'The rule is exact for the oscillator and the box. In other smooth wells it is accurate to about a percent from the second level up, and least accurate for the ground state and for barely bound levels.'
    ],
    equations: [
      { label: 'WKB wave function', tex: '\\psi(x) \\approx \\frac{C}{\\sqrt{p(x)}}\\,e^{\\pm\\frac{i}{\\hbar}\\int p(x)\\,\\dd x}, \\quad p = \\sqrt{2m(E - V)}' },
      { label: 'Validity', tex: '\\Big|\\frac{\\dd\\lambda}{\\dd x}\\Big| \\ll 1, \\qquad \\lambda = \\frac{h}{p}' },
      { label: 'Connection formula', tex: '\\frac{2C}{\\sqrt{p}}\\cos\\!\\Big[\\frac{1}{\\hbar}\\int_x^{a} p\\,\\dd x\' - \\frac{\\pi}{4}\\Big] \\leftrightarrow \\frac{C}{\\sqrt{|p|}}e^{-\\frac{1}{\\hbar}\\int_a^{x}|p|\\,\\dd x\'}' },
      { label: 'Quantization rule', tex: '\\int_{x_1}^{x_2} p\\,\\dd x = \\Big(n - \\frac12\\Big)\\pi\\hbar' }
    ],
    terms: [
      { term: 'WKB approximation', def: 'The semiclassical approximation, after Wentzel, Kramers, and Brillouin, in which the wave function is built from the local classical momentum $p(x)$.' },
      { term: 'Local wavelength', def: 'The de Broglie wavelength $h/p(x)$ evaluated with the classical momentum at each point.' },
      { term: 'Turning point', def: 'A point where $E = V(x)$ and the classical momentum vanishes; the boundary between allowed and forbidden regions.' },
      { term: 'Airy function', def: 'The exact solution of the Schrödinger equation for a straight-line potential, used to match WKB solutions across a turning point.' },
      { term: 'Connection formulas', def: 'The rules, derived from the Airy function, that join WKB solutions on the two sides of a turning point.' },
      { term: 'Phase space', def: 'The plane of position and momentum. In the WKB picture each bound state occupies one cell of area $h$.' }
    ],
    further: [
      'The same idea in three dimensions, applied to circular and elliptical orbits, was the old quantum theory of Bohr and Sommerfeld: WKB explains why it worked as well as it did, and where its half-integers come from.'
    ]
  });

  // ======================================================================
  // 6.10 WKB tunneling and alpha decay
  // ======================================================================
  QM.lesson({
    id: 'q6l10',
    title: 'WKB tunneling and alpha decay',
    hook: 'Under a barrier the WKB exponent becomes an integral, and that integral explains why nuclear lifetimes span many powers of ten.',
    objectives: [
      'Derive $T \\approx e^{-2\\gamma}$ with $\\gamma = \\frac{1}{\\hbar}\\int\\sqrt{2m(V - E)}\\,\\dd x$, and connect it to the flat-barrier result of Lesson 2.17.',
      'Compute $\\gamma$ for barriers of simple shapes, and judge when the estimate is reliable.',
      'Describe Gamow’s model of alpha decay, $\\tau = (2R/v)\\,e^{2\\gamma}$, and evaluate $\\gamma$ for a Coulomb barrier.',
      'Explain why $\\log t_{1/2}$ is nearly linear in $1/\\sqrt{Q}$, and estimate how strongly half-lives depend on $Q$ and on the nuclear radius.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.10', title: 'WKB tunneling and alpha decay', sub: 'One exponential integral, and nuclear lifetimes across powers of ten' },
        say: ['Lesson 2.17 showed that a particle can tunnel through a flat barrier, with a probability that falls exponentially with the barrier’s width.', 'Real barriers are not flat. WKB turns the exponent into an integral, and that integral explains why some radioactive nuclei live for a microsecond and others for billions of years.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Recall: tunneling through a flat barrier', 'Any shape: slice the barrier into thin slabs', 'The WKB result, and how good it is', 'Alpha decay: an escape attempt $10^{21}$ times a second', 'Polonium: lifetimes across nearly fifteen powers of ten'] },
        say: ['Here is the plan.', 'First, recall the flat barrier of Lesson 2.17.', 'Then slice any barrier into thin, nearly flat slabs, and combine their effects.', 'WKB makes that idea precise, and we test it against exact transmission.', 'Then we model alpha decay as a particle rattling inside a nucleus.', 'Finally, the model meets the measured lifetimes of polonium.'],
        hold: 1
      },
      {
        section: 'A flat barrier',
        show: {
          type: 'eq', title: 'Recall: a thick flat barrier', size: 'sm',
          lines: [
            { tex: 'T \\approx 16\\,\\frac{E}{V_0}\\Big(1 - \\frac{E}{V_0}\\Big)\\,e^{-2\\kappa a}, \\qquad \\kappa = \\frac{\\sqrt{2m\\,(V_0 - E)}}{\\hbar}', note: 'height $V_0$, width $a$, energy $E < V_0$ (Lesson 2.17)', at: 1 },
            { tex: '\\psi \\propto e^{-\\kappa x} \\text{ inside, so the amplitude falls by } e^{-\\kappa a}', note: 'the decaying solution (Lesson M4.3)', at: 2 },
            { tex: '\\big(e^{-\\kappa a}\\big)^2 = e^{-2\\kappa a}: \\text{ the exponential carries almost everything}', at: 3 }
          ]
        },
        say: ['Recall the flat barrier of Lesson 2.17: height V zero, width a, and a particle with energy E below the top.', 'For a thick barrier, the transmission probability is a modest prefactor times e to the minus two kappa a, where kappa is the decay constant inside the barrier.', 'Inside, the wave function decays as e to the minus kappa x, as in Lesson M4.3. So across the barrier, its amplitude falls by e to the minus kappa a.', 'Probability goes as the square of the amplitude, which gives e to the minus two kappa a. For thick barriers, this exponential carries almost all of the answer.']
      },
      {
        section: 'Any shape',
        show: {
          type: 'canvas', title: 'Slice the barrier into thin slabs',
          draw(g, s) {
            const c = g.c, V0 = 2, w = 1.6, E = 0.8, n = 10;
            const Vf = x => (Math.abs(x) < w ? V0 * (1 - x * x / (w * w)) : 0);
            const kap = x => Math.sqrt(Math.max(0, 2 * (Vf(x) - E)));
            const xt = w * Math.sqrt(1 - E / V0), gam = PI * w * (V0 - E) / Math.sqrt(2 * V0);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const F = g.frame(110, 185, 640, 300, [-2.6, 2.6], [-0.15, 2.3]);
            const xs = g.N.linspace(-2.6, 2.6, 400);
            g.potential(F, xs, Array.from(xs).map(Vf), { alpha: 0.55 * a0, base: -0.15 });
            // the forbidden region, between E and V
            const ctx = g.ctx; ctx.save(); F.clip(ctx); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.26 * a0;
            for (let i = 0; i < xs.length - 1; i++) { const v = Vf(xs[i]); if (v > E) { const x0 = F.X(xs[i]), x1 = F.X(xs[i + 1]); ctx.fillRect(x0, F.Y(v), x1 - x0 + 0.6, F.Y(E) - F.Y(v)); } }
            ctx.restore();
            g.hline(F, E, { color: c.gold, width: 2.2, alpha: a0 });
            g.text('E', F.x + F.w + 10, F.Y(E), { font: 'mono', size: 18, color: c.gold, alpha: a0 });
            g.text('V(x)', F.X(0), F.Y(V0) - 18, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a0 });
            if (a1 > 0) {
              for (let i = 0; i < n; i++) {
                const x0 = -xt + 2 * xt * i / n, x1 = x0 + 2 * xt / n, xm = 0.5 * (x0 + x1);
                g.rect(F.X(x0), F.Y(Vf(xm)), F.X(x1) - F.X(x0), F.Y(E) - F.Y(Vf(xm)), { color: c.purple, width: 1.6, alpha: a1 });
              }
            }
            // the amplitude: 1 before the barrier, falling by e^{-int kappa dx} inside, e^{-gamma} after
            const G = g.frame(110, 535, 640, 100, [-2.6, 2.6], [0, 1.1]);
            if (a2 > 0) {
              g.line(G.x, G.Y(0), G.x + G.w, G.Y(0), { color: c.axis, width: 1.2, alpha: a2 });
              const ax = [], ay = []; let acc = 0, prev = -2.6;
              for (let i = 0; i <= 400; i++) { const x = -2.6 + 5.2 * i / 400; if (x > -xt) acc += 0.5 * (kap(prev) + kap(x)) * (x - Math.max(prev, -xt)); prev = x; ax.push(x); ay.push(Math.exp(-acc)); }
              g.path(G, ax, ay, { color: c.teal, width: 2.8, alpha: a2 });
              g.text('amplitude', G.x + 6, G.Y(1.0) - 16, { font: 'mono', size: 15, color: c.teal, alpha: a2 });
              g.md('aend', '$e^{-\\gamma} = ' + Math.exp(-gam).toFixed(3) + '$', G.X(2.0), G.Y(0.35), { size: 20, color: c.teal, alpha: a2 });
            }
            const X0 = 820;
            g.tex('k0', '\\kappa(x) = \\frac{\\sqrt{2m\\,[V(x) - E]}}{\\hbar}', X0, 230, { size: 28, anchor: 'w', alpha: a0 });
            g.tex('k1', '\\text{one slab: } \\; \\psi \\to \\psi\\,e^{-\\kappa(x)\\,\\Delta x}', X0, 320, { size: 26, anchor: 'w', alpha: a1 });
            g.tex('k2', 'e^{-\\sum\\kappa\\,\\Delta x} \\;\\to\\; e^{-\\int\\kappa\\,\\dd x}', X0, 405, { size: 28, anchor: 'w', alpha: a2 });
            g.tex('k3', 'T \\approx e^{-2\\gamma}, \\quad \\gamma = \\int_{x_1}^{x_2}\\kappa(x)\\,\\dd x', X0, 500, { size: 28, anchor: 'w', color: c.gold, alpha: a3 });
            g.md('k3n', 'from turning point $x_1$ to turning point $x_2$', X0, 548, { size: 19, color: c.fg3, anchor: 'w', alpha: a3 });
          }
        },
        say: ['Now a barrier of any shape. Where E is below V, the particle is forbidden, and the decay constant kappa changes from point to point.', 'Slice the forbidden region into thin slabs. Each slab is nearly flat, so roughly, it multiplies the amplitude by e to the minus kappa of x times its thickness.', 'The factors multiply, so their exponents add. As the slabs get thinner, the sum becomes an integral: across the barrier, the amplitude falls by e to the minus the integral of kappa d x.', 'Square it for the probability. The transmission is about e to the minus two gamma, where gamma is the integral of kappa across the forbidden region.']
      },
      {
        show: {
          type: 'eq', title: 'The WKB result', size: 'sm',
          lines: [
            { tex: '\\psi \\approx \\frac{C}{\\sqrt{|p|}}\\;e^{-\\frac{1}{\\hbar}\\int_{x_1}^{x}|p|\\,\\dd x\'}', note: 'the decaying WKB form in a forbidden region (Lesson 6.9)', at: 0 },
            { tex: '\\gamma = \\frac{1}{\\hbar}\\int_{x_1}^{x_2}\\sqrt{2m\\,[V(x) - E]}\\;\\dd x', note: '$|p|/\\hbar$ is the local $\\kappa(x)$', at: 1 },
            { tex: 'T \\approx e^{-2\\gamma}', size: 42, at: 2, box: true },
            { tex: '\\text{flat barrier: } \\gamma = \\kappa a, \\text{ so } T \\approx e^{-2\\kappa a}', note: 'the exponent of Lesson 2.17; its prefactor comes from matching at the sharp walls', at: 3 }
          ]
        },
        say: ['The WKB form of the last lesson makes this precise. In a forbidden region, the decaying solution falls as e to the minus one over h-bar times the integral of the size of p, with a slowly varying prefactor.', 'From one turning point to the other, that exponent adds up to gamma: one over h-bar times the integral of the square root of two m times V minus E.', 'So the transmission probability is approximately e to the minus two gamma. The estimate is good when two gamma is large: a thick, smooth barrier.', 'For a flat barrier, gamma is kappa times a, which reproduces the exponent of Lesson 2.17. The prefactor there comes from matching at the sharp walls, which this estimate leaves out.'],
        hold: 1,
        ask: { q: 'A barrier has $2\\gamma = 10$, so $T \\approx e^{-10} \\approx 4.5\\times10^{-5}$. Its width is doubled while its height stays the same. What happens to $T$?', choices: ['It halves', 'It falls by a factor of 4', 'It is squared, to about $2\\times10^{-9}$', 'It stays the same: only the height matters'], answer: 2, explain: 'Doubling the width doubles the integral $\\gamma$, so $2\\gamma = 20$ and $T \\approx e^{-20} = (e^{-10})^2 \\approx 2\\times10^{-9}$. Width and height both sit in the exponent, which is why tunneling rates are so sensitive to them.' }
      },
      {
        show: {
          type: 'sim', title: 'WKB tunneling against the exact transmission', sim: 'wkb',
          config: { mode: 'tunnel', modes: ['tunnel'], barrier: 'gauss', V0: 2, width: 1, E: 0.1, anim: [{ at: 2, to: { E: 2.3 }, dur: 7.5, delay: 0.3 }] }
        },
        say: ['Here is a smooth barrier, a Gaussian hill, in units where h-bar and m are one.', 'Purple is the exact transmission, computed by slicing the barrier into hundreds of thin flat steps and matching at every edge. Teal is e to the minus two gamma.', 'As the energy rises, both climb through about four powers of ten, never more than a factor of two apart. Only near the top, where the two turning points merge and gamma is small, does the estimate fail.']
      },
      {
        section: 'Alpha decay',
        show: {
          type: 'canvas', title: 'Alpha decay: an escape attempt 10²¹ times a second',
          draw(g, s) {
            const c = g.c, R = 8.27, Q = 5.407, kc = 2 * 82 * 1.44, b = kc / Q;
            const F = g.frame(110, 190, 660, 400, [-62, 62], [-12, 32]);
            const xs = g.N.linspace(-62, 62, 700), Vs = Array.from(xs).map(r => (Math.abs(r) < R ? -8 : kc / Math.abs(r)));
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.potential(F, xs, Vs, { alpha: 0.55, base: -12 });
            const ctx = g.ctx; ctx.save(); F.clip(ctx); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.28 * a1;
            for (let i = 0; i < xs.length - 1; i++) { const r = Math.abs(xs[i]); if (r > R && r < b) { const x0 = F.X(xs[i]), x1 = F.X(xs[i + 1]); ctx.fillRect(x0, F.Y(Vs[i]), x1 - x0 + 0.6, F.Y(Q) - F.Y(Vs[i])); } }
            ctx.restore();
            g.hline(F, Q, { color: c.gold, width: 2.2 });
            g.text('Q', F.x + F.w - 6, F.Y(Q) - 14, { font: 'mono', size: 16, color: c.gold, align: 'right' });
            g.text('Coulomb barrier', F.X(24), F.Y(17), { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: a1 });
            g.text('nucleus', F.X(0), F.Y(-8) + 20, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            g.text('R', F.X(R), F.Y(-12) + 18, { font: 'mono', size: 14, color: c.fg3, align: 'center' });
            g.text('b', F.X(b), F.Y(-12) + 18, { font: 'mono', size: 14, color: c.fg3, align: 'center', alpha: a1 });
            // the alpha particle rattling inside
            const ph = (s.T * 1.6) % 2, xa = -0.82 * R + 1.64 * R * (ph < 1 ? ph : 2 - ph);
            g.dot(F.X(xa), F.Y(Q), { r: 10, color: c.gold });
            g.text('α', F.X(xa), F.Y(Q) - 24, { font: 'heading', size: 20, color: c.gold, align: 'center' });
            g.text('r (fm), polonium-210', F.X(0), F.Y(-12) + 44, { font: 'mono', size: 15, color: c.fg3, align: 'center' });
            const hx = 830;
            g.tex('t1', '\\tau = \\frac{2R}{v}\\,e^{2\\gamma}', hx, 270, { size: 36, anchor: 'w', alpha: a2 });
            g.md('t1n', 'time between hits, times the number of tries', hx, 330, { size: 19, color: c.fg3, anchor: 'w', alpha: a2 });
            g.md('t1v', '$v$: the alpha particle’s speed inside', hx, 358, { size: 19, color: c.fg3, anchor: 'w', alpha: a2 });
            const a4 = g.alpha(s, 4);
            g.md('t2', 'hits per second: $\\;v/2R \\approx 10^{21}$', hx, 410, { size: 22, color: c.fg, anchor: 'w', alpha: a3 });
            g.md('t3', 'escape chance per hit: $\\;e^{-2\\gamma} \\approx 10^{-28}$', hx, 455, { size: 22, color: c.fg, anchor: 'w', alpha: a3 });
            g.md('t4', 'so about $10^{7}$ s, a few months', hx, 500, { size: 22, color: c.gold, anchor: 'w', alpha: a4 });
            g.md('t5', 'measured half-life: 138 days', hx, 545, { size: 22, color: c.teal, anchor: 'w', alpha: a4 });
          }
        },
        say: ['A heavy nucleus can emit an alpha particle: two protons and two neutrons. In George Gamow’s 1928 model, the alpha particle already exists inside the nucleus, rattling back and forth in a deep well.', 'Outside the nucleus, the electric repulsion of the remaining charge makes a barrier far higher than the alpha particle’s energy, Q. Classically, it could never leave.', 'Each time it hits the wall, it escapes with probability e to the minus two gamma. So the lifetime is the time between hits, times e to the two gamma.', 'For polonium two ten, the escape chance per hit is about ten to the minus twenty eight, and the hits come ten to the twenty one times a second.', 'That makes the lifetime about ten to the seven seconds, a few months. The measured half-life is one hundred thirty eight days.']
      },
      {
        show: {
          type: 'eq', title: 'The Coulomb barrier, integrated', size: 'sm',
          lines: [
            { tex: 'V(r) = \\frac{2Ze^2}{4\\pi\\varepsilon_0\\,r} \\quad (r > R)', note: '$Z$: charge of the daughter nucleus; the alpha particle has charge 2', at: 0 },
            { tex: 'b = \\frac{2Ze^2}{4\\pi\\varepsilon_0\\,Q}', note: 'the outer turning point, where $V = Q$', at: 1 },
            { tex: '\\gamma = \\frac{\\sqrt{2mQ}}{\\hbar}\\int_R^b\\sqrt{\\frac{b}{r} - 1}\\;\\dd r', note: 'since $V - Q = Q\\,(b/r - 1)$', at: 2 },
            { tex: 'r = b\\sin^2u: \\quad \\int\\sqrt{\\frac{b}{r} - 1}\\;\\dd r = 2b\\int\\cos^2u\\;\\dd u = b\\,\\big(u + \\sin u\\cos u\\big)', size: 26, note: 'with $\\sqrt{b/r - 1} = \\cos u/\\sin u$', at: 3 },
            { tex: '\\gamma = \\frac{\\sqrt{2mQ}}{\\hbar}\\;b\\,\\Big[\\arccos\\sqrt{\\tfrac{R}{b}} - \\sqrt{\\tfrac{R}{b}\\big(1 - \\tfrac{R}{b}\\big)}\\,\\Big]', note: 'at $r = R$, $\\sin u = \\sqrt{R/b}$; and $\\tfrac{\\pi}{2} - \\arcsin = \\arccos$', at: 4, box: true }
          ]
        },
        say: ['Now the integral. Beyond the nuclear radius R, the barrier is the Coulomb repulsion between the alpha particle, of charge two, and the daughter nucleus, of charge Z.', 'The outer turning point b is where the barrier comes back down to the energy Q.', 'Pull Q out of V minus Q. Gamma becomes the square root of two m Q, over h-bar, times the integral of the square root of b over r minus one, from R to b.', 'Substitute r equals b sine squared u. The square root becomes cosine over sine, d r becomes two b sine cosine d u, and the integrand becomes two b cosine squared, which integrates to b times u plus sine cosine.', 'Put in the limits, u from the arcsine of the square root of R over b up to pi over two. The result is this closed form.']
      },
      {
        show: {
          type: 'eq', title: 'A thick barrier, and the Geiger–Nuttall law', size: 'sm',
          lines: [
            { tex: 'R \\ll b: \\quad \\gamma \\approx \\frac{\\sqrt{2mQ}}{\\hbar}\\Big[\\frac{\\pi}{2}\\,b - 2\\sqrt{Rb}\\,\\Big]', note: 'expand the bracket for small $R/b$', at: 0 },
            { tex: '\\frac{\\sqrt{2mQ}}{\\hbar}\\cdot\\frac{\\pi b}{2} = \\pi Z\\alpha\\,\\sqrt{\\frac{2mc^2}{Q}} \\;\\propto\\; \\frac{Z}{\\sqrt Q}', note: '$\\alpha = e^2/4\\pi\\varepsilon_0\\hbar c$, the fine-structure constant; the second term does not depend on $Q$', at: 1 },
            { tex: '\\ln\\tau = \\ln\\frac{2R}{v} + 2\\gamma \\;\\approx\\; \\text{const} + 2\\pi Z\\alpha\\,\\sqrt{\\frac{2mc^2}{Q}}', at: 3 },
            { tex: '\\log t_{1/2} \\text{ is nearly linear in } \\frac{1}{\\sqrt{Q}}', note: 'the Geiger–Nuttall law, found by experiment in 1911', at: 4, box: true }
          ]
        },
        say: ['For a heavy nucleus, R is much smaller than b, so expand the bracket. Gamma is then the square root of two m Q over h-bar, times pi b over two, minus two times the square root of R b.', 'The first term works out to pi Z alpha, times the square root of two m c squared over Q, with alpha the fine-structure constant of Lesson 6.5.', 'So it goes as Z over the square root of Q. The second term does not depend on Q at all.', 'The lifetime’s logarithm is the log of the time between hits, plus two gamma. The time between hits changes little, so all the strong dependence on Q sits in that first term.', 'So for one element, the logarithm of the half-life should fall on a straight line against one over the square root of Q. This is the Geiger–Nuttall law, found by experiment in nineteen eleven, before anyone could explain it.'],
        hold: 1,
        ask: { q: 'Two alpha emitters decay to the same daughter nucleus. One has $Q = 6$ MeV and the other $Q = 7$ MeV. How do their half-lives compare?', choices: ['The 7 MeV emitter lives about 15 percent shorter', 'The 7 MeV emitter lives a few times shorter', 'The 7 MeV emitter lives about twenty thousand times shorter', 'They are about equal, since both cross the same barrier'], answer: 2, explain: 'With $2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{2mc^2/Q}$ and $Z = 82$, $2\\gamma$ drops by about 9.8 between 6 and 7 MeV, so the half-life drops by $e^{9.8} \\approx 2\\times10^4$. One MeV of decay energy changes the half-life by four powers of ten.' }
      },
      {
        show: {
          type: 'sim', title: 'Six polonium isotopes', sim: 'wkb',
          config: { mode: 'gamow', modes: ['gamow'], isotope: 0, r0: 1.4 },
          cues: { 1: { isotope: 4 } }
        },
        say: ['Here are six isotopes of polonium, each decaying to lead, with Z equal to eighty two. Their decay energies differ by less than a factor of two, yet their half-lives run from a third of a microsecond to nearly three years.', 'Plotted against one over the square root of Q, the measured half-lives, in gold, follow the straight line of the Gamow model across nearly fifteen powers of ten.', 'With the nuclear radius as its only adjustable input, the model lands within a factor of seven of every measured half-life.']
      },
      {
        show: {
          type: 'cards', title: 'The same exponent elsewhere', cols: 3,
          cards: [
            { k: '01 · Microscopes', head: 'Scanning tunneling', body: 'The current across a vacuum gap goes as $e^{-2\\gamma}$: a tenth of a nanometer changes it about tenfold.', at: 1 },
            { k: '02 · Field emission', head: 'Electrons pulled from metal', body: 'A strong field tilts the barrier at a metal surface into a triangle, and electrons tunnel out.', at: 2 },
            { k: '03 · Stars', head: 'Fusion in the Sun', body: 'Protons tunnel through their Coulomb repulsion with the same $Z/\\sqrt{E}$ exponent, so fusion rates rise steeply with temperature.', at: 3 }
          ]
        },
        say: ['The same exponent appears far from nuclei.', 'In a scanning tunneling microscope, the current across a vacuum gap goes as e to the minus two gamma, so a change of a tenth of a nanometer in the gap changes the current about tenfold.', 'In field emission, a strong electric field tilts the barrier at a metal surface into a triangle, and electrons tunnel out of the metal.', 'And in the Sun, protons tunnel through their mutual repulsion, with the same Z over square root of E exponent. That makes fusion rates rise steeply with temperature.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Under a barrier the WKB amplitude falls by $e^{-\\gamma}$, with $\\gamma = \\frac{1}{\\hbar}\\int\\sqrt{2m(V - E)}\\,\\dd x$, so $T \\approx e^{-2\\gamma}$.',
            'For a flat barrier this is the exponent of Lesson 2.17; for smooth barriers it tracks the exact $T$ within a small factor, until $E$ nears the top.',
            'Gamow’s model: $\\tau = (2R/v)\\,e^{2\\gamma}$, with $2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{2mc^2/Q}$ minus a term independent of $Q$.',
            'So $\\log t_{1/2}$ is nearly linear in $1/\\sqrt{Q}$, and polonium’s half-lives span nearly fifteen powers of ten.'
          ]
        },
        say: ['To recap.', 'Under a barrier, the WKB amplitude falls by e to the minus gamma, with gamma the integral of the square root of two m times V minus E, over h-bar. So the transmission is about e to the minus two gamma.', 'For a flat barrier, this is the exponent of Lesson 2.17. For smooth barriers, it tracks the exact transmission within a small factor, until the energy nears the top.', 'In Gamow’s model, the lifetime is the time between hits, times e to the two gamma, and for a Coulomb barrier two gamma goes as Z over the square root of Q.', 'That is why alpha-decay half-lives span so many powers of ten. Next, we let the Hamiltonian itself change in time.']
      }
    ],
    explore: [
      {
        sim: 'wkb', title: 'WKB tunneling and alpha decay',
        config: { mode: 'tunnel', modes: ['tunnel', 'gamow'], barrier: 'gauss', V0: 2, width: 1, E: 1 },
        intro: 'Two views of the WKB exponent, in units $\\hbar = m = 1$ for the barriers. **Tunneling** compares $e^{-2\\gamma}$ with the exact transmission through a barrier of height $V_0$ and width $w$, computed by slicing it into 400 thin flat steps. **Alpha decay** applies Gamow’s model to six isotopes of polonium, with the nuclear radius $R = r_0A^{1/3}$ as the one adjustable input.',
        tasks: [
          'In **Tunneling**, choose the **Rectangle** and set $E/V_0 = 0.5$. Read the ratio of exact to WKB. Predict whether the ratio moves closer to 1 for the **Gaussian** barrier, which has no sharp edges, then check.',
          'With the **Gaussian** barrier, double the width $w$. Predict what happens to $2\\gamma$ and to $T$ before you look, then check how well $e^{-2\\gamma}$ still tracks the exact value.',
          'Choose the **Parabola** and raise $E/V_0$ toward 1 while watching $2\\gamma$ and the ratio. Below what value of $2\\gamma$ does the estimate stop being useful?',
          'In **Alpha decay**, change $r_0$ from 1.4 to 1.3 fm. Predict the direction and rough size of the change in every half-life, then compare with the measured points. Which $r_0$ gives the best overall agreement?'
        ]
      }
    ],
    examples: [
      {
        title: 'A tilted barrier in a tunneling microscope',
        prompt: 'In a scanning tunneling microscope, an electron at the top of the filled states of the tip faces a vacuum gap of width $d = 0.600$ nm. With no bias the barrier is flat, $4.50$ eV above its energy (the work function $\\phi$ of both metals). A bias of $V_b = 2.00$ V tilts the barrier, so that it falls linearly to $\\phi - eV_b$ at the far side. Estimate $T$ with and without the bias. Ignore the image-charge rounding of the barrier, and use $\\sqrt{2m}/\\hbar = 5.123\\ \\text{nm}^{-1}\\,\\text{eV}^{-1/2}$.',
        steps: [
          '**The barrier.** Across the gap, the height above the electron’s energy is $V - E = \\phi - eV_bx/d$, falling from $4.50$ eV at $x = 0$ to $2.50$ eV at $x = d$. It never reaches zero, so the whole gap is forbidden.',
          '**Set up γ.** $\\gamma = \\dfrac{\\sqrt{2m}}{\\hbar}\\displaystyle\\int_0^d\\sqrt{\\phi - \\frac{eV_b}{d}x}\\;\\dd x$.',
          '**Substitute.** With $s = \\phi - eV_bx/d$, $\\dd x = -\\dfrac{d}{eV_b}\\,\\dd s$, so the integral is $\\dfrac{d}{eV_b}\\displaystyle\\int_{\\phi - eV_b}^{\\phi}\\sqrt s\\;\\dd s = \\dfrac{2d}{3eV_b}\\Big[\\phi^{3/2} - (\\phi - eV_b)^{3/2}\\Big]$.',
          '**Numbers.** $\\phi^{3/2} = 9.546$ and $2.50^{3/2} = 3.953$, so the bracket is $5.593\\ \\text{eV}^{3/2}$; and $\\dfrac{2d}{3eV_b} = \\dfrac{2(0.600)}{3(2.00)} = 0.200$ nm/eV. Then $\\gamma = 5.123\\times0.200\\times5.593 = 5.73$.',
          '**With bias.** $T \\approx e^{-2\\gamma} = e^{-11.46} = 1.1\\times10^{-5}$.',
          '**Without bias.** A flat barrier gives $\\gamma_0 = 5.123\\sqrt{4.50}\\,(0.600) = 6.52$ and $T_0 \\approx e^{-13.04} = 2.2\\times10^{-6}$.',
          '**Compare.** The tilt raises $T$ about fivefold. That is close to a flat barrier at the average height, $3.50$ eV, which gives $2\\gamma = 11.50$: for a gentle tilt, the average height is what matters.'
        ],
        takeaway: 'For a tilted barrier the WKB integral is a $\\tfrac32$ power. Because $T$ depends exponentially on $\\gamma$, a modest change in the barrier shape changes the current several times over.'
      },
      {
        title: 'The slope of the Geiger–Nuttall line',
        prompt: 'Polonium-216 ($Q = 6.906$ MeV, $t_{1/2} = 0.145$ s) and polonium-218 ($Q = 6.115$ MeV, $t_{1/2} = 186$ s) both decay to lead, with $Z = 82$. Use the leading term $2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{2m_\\alpha c^2/Q}$ to predict how many powers of ten the half-life changes per MeV of decay energy near $Q = 6.5$ MeV, and compare with these two isotopes. Use $\\alpha = 1/137.04$ and $m_\\alpha c^2 = 3727$ MeV.',
        steps: [
          '**The constant.** Write $2\\gamma \\approx K/\\sqrt Q$ with $K = 2\\pi Z\\alpha\\sqrt{2m_\\alpha c^2} = 2\\pi(82)\\Big(\\dfrac{1}{137.04}\\Big)(86.34)\\ \\text{MeV}^{1/2} = 324.6\\ \\text{MeV}^{1/2}$.',
          '**Differentiate.** $\\dfrac{\\dd(2\\gamma)}{\\dd Q} = -\\dfrac{K}{2Q^{3/2}}$. At $Q = 6.5$ MeV, $Q^{3/2} = 16.57\\ \\text{MeV}^{3/2}$, so the slope is $-\\dfrac{324.6}{33.14} = -9.79$ per MeV.',
          '**Only this term matters.** $\\ln t_{1/2}$ is $2\\gamma$ plus terms that barely change with $Q$: the second term of $\\gamma$ does not depend on $Q$, and the prefactor $2R/v$ changes only as $Q^{-1/2}$.',
          '**Powers of ten.** Divide by $\\ln 10 = 2.303$: $\\log_{10}t_{1/2}$ falls by $9.79/2.303 = 4.25$ per MeV.',
          '**The data.** $\\log_{10}(186/0.145) = \\log_{10}1283 = 3.11$, across $\\Delta Q = 6.906 - 6.115 = 0.791$ MeV: a slope of $3.93$ powers of ten per MeV.',
          '**Compare.** The leading term predicts $4.25$ and the measurements give $3.93$, within 8 percent. The full formula, with the nuclear radius, gives $3.98$.'
        ],
        takeaway: 'Differentiating the exponent tells you how sensitive a tunneling rate is. Near 6 MeV, one MeV of decay energy changes an alpha emitter’s half-life by about four powers of ten.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'A flat barrier',
        prompt: 'An electron with kinetic energy $1.00$ eV meets a rectangular barrier $3.00$ eV high and $0.500$ nm wide. Estimate the transmission probability with $T \\approx e^{-2\\gamma}$. Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511$ MeV.',
        answer: 7.13e-4, tol: 0.03,
        hints: ['Under a flat barrier $|p|$ is constant, so $\\gamma = |p|a/\\hbar$.', '$|p|c = \\sqrt{2m_ec^2(V_0 - E)}$.'],
        solution: 'Under the barrier $|p|c = \\sqrt{2(0.511\\times10^{6})(2.00)}$ eV $= 1430$ eV, so $2\\gamma = 2\\Big(\\dfrac{1430}{197.3}\\Big)(0.500) = 7.25$ and $T \\approx e^{-7.25} = 7.1\\times10^{-4}$. The exact formula for a rectangular barrier gives $2.5\\times10^{-3}$, larger by the factor $16E(V_0 - E)/V_0^2 = 3.6$. The sharp edges break the slow-variation condition, so WKB gets the exponent right but not the prefactor.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Tries and escapes',
        prompt: 'In a Gamow-model nucleus, the alpha particle hits the barrier $1.0\\times10^{21}$ times per second, and each hit escapes with probability $e^{-2\\gamma} = 1.0\\times10^{-25}$. What is the half-life, in seconds?',
        answer: 6930, tol: 0.01, units: 's',
        hints: ['The mean lifetime is the number of tries needed, $1/e^{-2\\gamma}$, divided by the tries per second. The half-life is $\\ln 2$ times the mean lifetime.'],
        solution: 'On average it takes $10^{25}$ tries to escape, at $10^{21}$ tries per second, so $\\tau = 10^4$ s. The half-life is $t_{1/2} = \\tau\\ln2 = 6930$ s, about two hours. Changing the escape chance by a factor of ten changes this by a factor of ten; changing $2\\gamma$ by $2.3$ does the same.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'What matters most',
        prompt: 'A thick barrier has $2\\gamma = 30$. Which single change lowers its transmission the most?',
        choices: ['Double the width, keeping the shape', 'Double $V - E$ everywhere under the barrier', 'Halve the mass of the tunneling particle', 'Double the energy $E$ while keeping it far below the top'],
        answer: 0,
        why: ['Right: $\\gamma$ is proportional to the width, so $2\\gamma$ goes from 30 to 60 and $T$ falls by $e^{30}$.', '$\\gamma$ grows only as $\\sqrt{V - E}$: by a factor $\\sqrt2$, to $2\\gamma = 42$.', 'A lighter particle tunnels more easily: $\\gamma \\propto \\sqrt m$ falls, and $T$ rises.', 'Raising $E$ lowers $V - E$ and narrows the forbidden region: $T$ rises.'],
        hints: ['$\\gamma = \\frac1\\hbar\\int\\sqrt{2m(V - E)}\\,\\dd x$: see how each change enters.'],
        solution: 'Doubling the width doubles $\\gamma$, from $15$ to $30$, so $T$ falls by $e^{30} \\approx 10^{13}$. Doubling $V - E$ multiplies $\\gamma$ only by $\\sqrt2$, a factor $e^{12}$ in $T$. Halving the mass or raising $E$ makes tunneling easier. The width enters linearly, while the height and the mass enter only through a square root.'
      },
      {
        id: 'p4', level: 2, type: 'expr', tag: 'A triangular hill',
        prompt: 'A barrier rises linearly to a peak and falls back: $V(x) = V_0\\,(1 - |x|/w)$ for $|x| < w$, and $V = 0$ outside. For $0 < E < V_0$, find the WKB exponent $\\gamma$. Enter it in terms of `V0`, `E`, `w`, `m`, and `hbar`.',
        answer: '4*sqrt(2*m)*w*(V0 - E)^(3/2)/(3*hbar*V0)', vars: { V0: [2, 4], E: [0.2, 1.5], w: [0.5, 3], m: [0.5, 2], hbar: [0.5, 2] }, placeholder: '4*sqrt(2*m)*w*(...)/(3*hbar*V0)',
        hints: ['The barrier is symmetric: take twice the integral from $x = 0$ to the turning point $x_t = w(1 - E/V_0)$.', 'On that half, $V - E = (V_0 - E) - V_0x/w$. Substitute $s = V - E$.'],
        solution: 'By symmetry, $\\gamma = \\dfrac{2\\sqrt{2m}}{\\hbar}\\displaystyle\\int_0^{x_t}\\sqrt{(V_0 - E) - \\frac{V_0}{w}x}\\;\\dd x$. With $s = (V_0 - E) - V_0x/w$ and $\\dd x = -\\dfrac{w}{V_0}\\dd s$, the integral is $\\dfrac{w}{V_0}\\displaystyle\\int_0^{V_0 - E}\\sqrt s\\,\\dd s = \\dfrac{w}{V_0}\\cdot\\dfrac23(V_0 - E)^{3/2}$. So $\\gamma = \\dfrac{4\\sqrt{2m}\\,w\\,(V_0 - E)^{3/2}}{3\\hbar V_0}$. The exponent vanishes as $(V_0 - E)^{3/2}$ near the top, more steeply than the linear vanishing of a parabolic hill.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A narrower gap',
        prompt: 'In the tunneling microscope of worked example 1 (work function $4.50$ eV, bias $2.00$ V, gap $0.600$ nm), the tip moves $0.050$ nm closer to the surface while the bias stays the same, so the same $2.00$ V now falls across a narrower gap. By what factor does $T \\approx e^{-2\\gamma}$ grow? (Give new divided by old.)',
        answer: 2.60, tol: 0.02,
        hints: ['Worked example 1 found $\\gamma = \\dfrac{\\sqrt{2m}}{\\hbar}\\cdot\\dfrac{2d}{3eV_b}\\Big[\\phi^{3/2} - (\\phi - eV_b)^{3/2}\\Big] = 5.73$. At a fixed bias, which factor changes when the gap $d$ does?', 'Only the factor $d$ changes, so $\\gamma$ is proportional to $d$: $\\gamma_{\\text{new}} = \\tfrac{0.550}{0.600}\\,\\gamma_{\\text{old}}$.'],
        solution: 'At a fixed bias the barrier still falls from $\\phi$ to $\\phi - eV_b$, only over a shorter distance, so the bracket is unchanged and $\\gamma$ is proportional to $d$. Then $\\gamma_{\\text{new}} = 5.731 \\times \\dfrac{0.550}{0.600} = 5.253$, so $2\\gamma$ falls by $2(5.731 - 5.253) = 0.955$, and $T$ grows by $e^{0.955} = 2.60$. Moving the tip a twentieth of a nanometer changes the current by more than a factor of two, which is how the microscope follows single atoms: it holds the current fixed and records how far the tip has to move.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'One percent more energy',
        prompt: 'Polonium-210 decays to lead ($Z = 82$) with $Q = 5.41$ MeV. All of the strong $Q$-dependence of $2\\gamma$ sits in the leading term $K/\\sqrt Q$, with $K = 2\\pi Z\\alpha\\sqrt{2m_\\alpha c^2} = 324.6\\ \\text{MeV}^{1/2}$. If $Q$ were 1.00 percent larger, by what factor would the half-life change? (Give new divided by old.)',
        answer: 0.498, tol: 0.02,
        hints: ['$\\dd(2\\gamma) = -\\dfrac{K}{2Q^{3/2}}\\,\\dd Q$, with $\\dd Q = 0.0541$ MeV.', 'The half-life changes by the factor $e^{\\dd(2\\gamma)}$.'],
        solution: '$Q^{3/2} = 5.41^{1.5} = 12.58\\ \\text{MeV}^{3/2}$, so $\\dfrac{\\dd(2\\gamma)}{\\dd Q} = -\\dfrac{324.6}{2(12.58)} = -12.9$ per MeV. With $\\dd Q = 0.0541$ MeV, $2\\gamma$ falls by $0.698$, and the half-life changes by $e^{-0.698} = 0.498$: it halves. Note the trap: the full $2\\gamma$ for this nucleus is only about 64, because the second, $Q$-independent term cancels about half of the leading term, which is near 140. Only the leading term moves with $Q$. The full Gamow formula, with the exact $\\gamma$ and the faster alpha particle’s more frequent hits, gives $0.51$: the terms dropped here barely matter.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A smaller nucleus',
        prompt: 'For polonium-210, take $\\sqrt{2mQ}/\\hbar = 1.008\\ \\text{fm}^{-1}$ and $b = 43.68$ fm, and use $\\gamma = \\dfrac{\\sqrt{2mQ}}{\\hbar}\\,b\\Big[\\arccos\\sqrt{R/b} - \\sqrt{(R/b)(1 - R/b)}\\Big]$. If the nuclear radius were $R = 7.68$ fm instead of $8.27$ fm, by what factor would the half-life $t_{1/2} \\propto (2R/v)\\,e^{2\\gamma}$ change? (Give new divided by old.)',
        answer: 11.5, tol: 0.04,
        hints: ['Compute $\\gamma$ for both radii. For $R = 8.27$ fm, $R/b = 0.1893$; for $R = 7.68$ fm, $R/b = 0.1758$.', 'The ratio is $\\dfrac{7.68}{8.27}\\,e^{2(\\gamma_{\\text{new}} - \\gamma_{\\text{old}})}$.'],
        solution: 'For $R = 8.27$ fm: $\\sqrt{R/b} = 0.4351$, $\\arccos(0.4351) = 1.1207$, and $\\sqrt{0.1893(0.8107)} = 0.3918$, so the bracket is $0.7289$ and $\\gamma = 1.008(43.68)(0.7289) = 32.09$. For $R = 7.68$ fm: $\\sqrt{R/b} = 0.4193$, $\\arccos(0.4193) = 1.1381$, $\\sqrt{0.1758(0.8242)} = 0.3807$, the bracket is $0.7574$, and $\\gamma = 33.35$. So $2\\gamma$ grows by $2.52$, a factor $e^{2.52} = 12.4$, and the shorter time between hits multiplies this by $7.68/8.27 = 0.929$: the half-life grows about $11.5$-fold. Shrinking the nucleus adds only $0.59$ fm to the barrier, but it adds that slice at the barrier’s tallest point, where $V - Q$ is about 24 MeV. That is why the model’s one adjustable input matters so much.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'The thick-barrier expansion',
        prompt: 'Starting from $\\gamma = \\dfrac{\\sqrt{2mQ}}{\\hbar}\\,b\\Big[\\arccos\\sqrt{R/b} - \\sqrt{(R/b)(1 - R/b)}\\Big]$, show that for $R \\ll b$, $\\gamma \\approx \\dfrac{\\sqrt{2mQ}}{\\hbar}\\Big[\\dfrac{\\pi}{2}b - 2\\sqrt{Rb}\\Big]$. Then show that the second term does not depend on $Q$, and explain what that means for the Geiger–Nuttall law.',
        hints: ['Let $\\epsilon = \\sqrt{R/b}$, small. Then $\\arccos\\epsilon \\approx \\dfrac{\\pi}{2} - \\epsilon$ and $\\sqrt{\\epsilon^2(1 - \\epsilon^2)} \\approx \\epsilon$.', 'Use $b = 2Ze^2/4\\pi\\varepsilon_0Q$ in $\\sqrt{2mQ}\\,\\sqrt{Rb}$.'],
        solution: 'With $\\epsilon = \\sqrt{R/b}$: $\\arccos\\epsilon = \\dfrac{\\pi}{2} - \\arcsin\\epsilon \\approx \\dfrac{\\pi}{2} - \\epsilon$, and $\\sqrt{\\epsilon^2(1 - \\epsilon^2)} \\approx \\epsilon$, both with errors of order $\\epsilon^3$. The bracket is $\\dfrac{\\pi}{2} - 2\\epsilon$, so $\\gamma \\approx \\dfrac{\\sqrt{2mQ}}{\\hbar}\\Big[\\dfrac{\\pi}{2}b - 2b\\sqrt{R/b}\\Big] = \\dfrac{\\sqrt{2mQ}}{\\hbar}\\Big[\\dfrac{\\pi}{2}b - 2\\sqrt{Rb}\\Big]$. In the second term, $\\sqrt{2mQ}\\sqrt{Rb} = \\sqrt{2mQR\\cdot 2Ze^2/4\\pi\\varepsilon_0Q} = \\sqrt{4mRZe^2/4\\pi\\varepsilon_0}$: $Q$ cancels. So $2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{\\dfrac{2mc^2}{Q}} - \\dfrac{4}{\\hbar}\\sqrt{\\dfrac{mRZe^2}{\\pi\\varepsilon_0}}$, a term linear in $1/\\sqrt{Q}$ plus a constant for nuclei with nearly the same $R$ and $Z$. Since $\\ln t_{1/2} = 2\\gamma + \\ln(2R\\ln 2/v)$ and the last piece varies only slowly, $\\log t_{1/2}$ is nearly linear in $1/\\sqrt Q$ along the isotopes of one element: the Geiger–Nuttall law. The constant term also shows why the nuclear radius matters: for polonium-210 it lowers $2\\gamma$ by about 77, a factor of about $10^{33}$ in the lifetime.'
      }
    ],
    keyIdeas: [
      'Under a barrier the WKB amplitude falls by $e^{-\\gamma}$, with $\\gamma = \\frac{1}{\\hbar}\\int_{x_1}^{x_2}\\sqrt{2m(V - E)}\\,\\dd x$, so $T \\approx e^{-2\\gamma}$. For a flat barrier this is the exponent of Lesson 2.17.',
      'The estimate is good for thick, smooth barriers ($2\\gamma \\gg 1$). Sharp edges change only the prefactor; near the top of the barrier the estimate fails.',
      'In Gamow’s model, an alpha particle hits the nuclear wall about $10^{21}$ times a second and escapes each time with probability $e^{-2\\gamma}$, so $\\tau = (2R/v)\\,e^{2\\gamma}$.',
      'For a Coulomb barrier, $2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{2mc^2/Q}$ minus a term independent of $Q$. Hence $\\log t_{1/2}$ is nearly linear in $1/\\sqrt{Q}$, the Geiger–Nuttall law, and a 1 MeV change in $Q$ moves a half-life by about four powers of ten.'
    ],
    equations: [
      { label: 'Tunneling', tex: 'T \\approx e^{-2\\gamma}, \\quad \\gamma = \\frac{1}{\\hbar}\\int_{x_1}^{x_2}\\sqrt{2m(V - E)}\\,\\dd x' },
      { label: 'Gamow lifetime', tex: '\\tau = \\frac{2R}{v}\\,e^{2\\gamma}' },
      { label: 'Coulomb barrier', tex: '\\gamma = \\frac{\\sqrt{2mQ}}{\\hbar}\\,b\\Big[\\arccos\\sqrt{\\tfrac{R}{b}} - \\sqrt{\\tfrac{R}{b}\\big(1 - \\tfrac{R}{b}\\big)}\\Big]' },
      { label: 'Thick-barrier limit', tex: '2\\gamma \\approx 2\\pi Z\\alpha\\sqrt{\\frac{2mc^2}{Q}} - \\frac{4}{\\hbar}\\sqrt{\\frac{mRZe^2}{\\pi\\varepsilon_0}}' }
    ],
    terms: [
      { term: 'Tunneling exponent', def: 'The quantity $\\gamma = \\frac1\\hbar\\int\\sqrt{2m(V - E)}\\,\\dd x$ across the forbidden region; the transmission is about $e^{-2\\gamma}$.' },
      { term: 'Gamow factor', def: 'The tunneling probability $e^{-2\\gamma}$ through a Coulomb barrier, which controls alpha-decay and fusion rates.' },
      { term: 'Alpha decay', def: 'The emission of a helium-4 nucleus (two protons and two neutrons) by a heavy nucleus, with energy release $Q$.' },
      { term: 'Geiger–Nuttall law', def: 'The empirical rule that the logarithm of an alpha emitter’s half-life is nearly linear in $1/\\sqrt{Q}$.' },
      { term: 'Field emission', def: 'Tunneling of electrons out of a metal through the triangular barrier made by a strong electric field.' }
    ],
    further: [
      'Gamow’s explanation of alpha decay, published in 1928 and found independently by Ronald Gurney and Edward Condon, was one of the first triumphs of quantum mechanics outside the atom.',
      'Run the same argument for two protons in the Sun’s core and it sets the fusion rate. Because the exponent depends on $E^{-1/2}$, fusion happens mostly in a narrow band of unusually energetic collisions, the Gamow peak.'
    ]
  });
})();
