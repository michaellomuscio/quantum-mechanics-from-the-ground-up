/* Part III · Unit 4 (three dimensions), lessons 4.1 to 4.5, edition 2.
   4.1 the Schrödinger equation in three dimensions · 4.2 the azimuthal part · 4.3 spherical harmonics
   4.4 the radial equation · 4.5 the infinite spherical well.
   Canvas scenes draw in the 1280 × 720 stage, and every picture is a pure function of the scene state s.
   The 3D helpers and several scenes are adapted from the edition-1 unit 4 file (content/u4.js). */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers ----------
  // 3D projection (z up): yaw about z, then pitch toward the viewer. Returns screen [x, y, depth toward the viewer].
  function proj(yaw, pitch, cx, cy, S) {
    const a = Math.cos(yaw), b = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const X = x * a - y * b, Y = x * b + y * a; return [cx + Y * S, cy - (z * cp - X * sp) * S, X * cp + z * sp]; };
  }
  function line3(g, pr, p, q, o) { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); g.line(A[0], A[1], B[0], B[1], o); }
  function curve3(g, pr, f, n, o) { const pts = []; for (let i = 0; i <= n; i++) { const v = f(i / n), p = pr(v[0], v[1], v[2]); pts.push([p[0], p[1]]); } g.poly(pts, o); }
  function axes3(g, pr, L, o) {
    o = o || {};
    const c = g.c, al = o.alpha === undefined ? 1 : o.alpha;
    if (al <= 0) return;
    [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']].forEach(a => {
      const p0 = pr(-a[0] * L, -a[1] * L, -a[2] * L), p1 = pr(a[0] * L, a[1] * L, a[2] * L);
      g.arrow(p0[0], p0[1], p1[0], p1[1], { color: c.fg3, width: 1.6, head: 10, alpha: al });
      const q = pr(a[0] * L * 1.1, a[1] * L * 1.1, a[2] * L * 1.1);
      g.text(a[3], q[0], q[1], { font: 'mono', size: 20, color: c.fg2, align: 'center', alpha: al });
    });
  }
  const sph = (r, th, ph) => [r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th)];
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const phaseCol = ph => QM.plot.phaseColor(ph, 'dark');

  // =====================================================================================
  // 4.1  The Schrödinger equation in three dimensions
  // =====================================================================================
  QM.lesson({
    id: 'q4l1',
    title: 'The Schrödinger equation in three dimensions',
    hook: 'One more dimension, and spherical symmetry splits the problem.',
    objectives: [
      'Write the time-independent Schrödinger equation in three dimensions with the Laplacian, and use $|\\psi|^2\\,\\dd^3 r$ for probabilities.',
      'Recognize a central potential, and write the equation in spherical coordinates with the volume element $r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$.',
      'Separate $\\psi = R(r)\\,Y(\\theta, \\phi)$ step by step into a radial equation and an angular equation, and explain why the angular equation contains neither $V$ nor $E$.',
      'Normalize a separated wave function by normalizing its radial and angular parts separately.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.1', title: 'The Schrödinger equation in three dimensions', sub: 'One more dimension, and spherical symmetry splits the problem in two' },
        say: ['Welcome to Unit Four. Atoms, nuclei, and molecules are three-dimensional, so their wave functions depend on three coordinates.', 'In this lesson we write the Schrödinger equation in three dimensions, and find that a potential depending only on distance splits it into two simpler equations.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The Schrödinger equation with three coordinates', 'Probability per unit volume', 'Central potentials and spherical coordinates', 'Separating distance from direction, step by step', 'An angular equation shared by every central potential'] },
        say: ['Here is the plan.', 'First we write the Schrödinger equation with three coordinates in place of one.', 'Then we recall how probability works in three dimensions.', 'Next we meet central potentials, and the coordinates that suit them.', 'Then we split the wave function into a part that depends on distance and a part that depends on direction, one step at a time.', 'And we find that the equation for the direction never mentions the potential.'],
        hold: 1
      },
      {
        section: 'Three dimensions',
        show: {
          type: 'eq', title: 'Kinetic energy with three components of momentum',
          lines: [
            { tex: '\\hat p_x = -i\\hbar\\,\\pdv{}{x}, \\qquad \\hat p_y = -i\\hbar\\,\\pdv{}{y}, \\qquad \\hat p_z = -i\\hbar\\,\\pdv{}{z}', note: 'the operator of Lesson 1.9, once per direction', at: 1 },
            { tex: '\\hat p_x^{\\,2} = (-i\\hbar)^2\\,\\pdv{^2}{x^2} = -\\hbar^2\\,\\pdv{^2}{x^2}', note: '$(-i)^2 = -1$', at: 2 },
            { tex: '\\frac{\\hat p^{\\,2}}{2m} = \\frac{\\hat p_x^{\\,2} + \\hat p_y^{\\,2} + \\hat p_z^{\\,2}}{2m} = -\\frac{\\hbar^2}{2m}\\Big(\\pdv{^2}{x^2} + \\pdv{^2}{y^2} + \\pdv{^2}{z^2}\\Big)', at: 3, size: 32 },
            { tex: '\\frac{\\hat p^{\\,2}}{2m} = -\\frac{\\hbar^2}{2m}\\,\\nabla^2', note: '$\\nabla^2$ is the Laplacian of Lesson M6.1', at: 4, box: true }
          ]
        },
        say: [
          'Start with the kinetic energy, p squared over two m. In one dimension, the momentum operator is minus i h-bar times the derivative.',
          'In three dimensions the momentum has three components, and each gets its own operator, with a partial derivative.',
          'Square one of them. Minus i, squared, is minus one, so p x squared is minus h-bar squared times the second partial derivative in x.',
          'The kinetic energy adds the three squared components and divides by two m.',
          'The three second derivatives add up to the Laplacian of Lesson M6.1. So the kinetic energy operator is minus h-bar squared over two m, times the Laplacian.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The Schrödinger equation in three dimensions',
          lines: [
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = -\\frac{\\hbar^2}{2m}\\,\\nabla^2\\Psi + V(\\vb r)\\,\\Psi', note: '$\\vb r = (x, y, z)$, the position vector', at: 0 },
            { tex: '\\Psi(\\vb r, t) = \\psi(\\vb r)\\,e^{-iEt/\\hbar}', note: 'a state of definite energy, separated exactly as in Lesson 2.1', at: 1 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\nabla^2\\psi + V(\\vb r)\\,\\psi = E\\,\\psi', note: 'the time-independent equation', at: 2, box: true }
          ]
        },
        say: [
          'Put the kinetic and potential energies together, and you have the Schrödinger equation in three dimensions. The potential V can now depend on all three coordinates, collected in the position vector r.',
          'Separating off time works exactly as in Lesson 2.1. A state of definite energy E is psi of r, times the same turning phase as before.',
          'What remains is the time-independent equation, the one we solve for the rest of the unit.',
          'In words: the only change from one dimension is that the second derivative becomes a sum of three.'
        ],
        hold: 1
      },
      {
        section: 'Probability in three dimensions',
        show: {
          type: 'canvas', title: 'Probability per unit volume',
          setup(g) {
            // detections drawn from |ψ|² ∝ z² e^{−r²}: x, y normal with variance 1/2; z² = (n1² + n2² + n3²)/2 with a random sign
            const rnd = QM.u.rng(4107), nrm = () => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
            const pts = [];
            for (let i = 0; i < 900; i++) {
              const x = nrm() / Math.SQRT2, y = nrm() / Math.SQRT2, a = nrm(), b = nrm(), cc = nrm(), z = (rnd() < 0.5 ? -1 : 1) * Math.sqrt((a * a + b * b + cc * cc) / 2);
              pts.push([x, y, z, rnd()]);
            }
            g.state.pts = pts;
          },
          draw(g, s) {
            const c = g.c;
            const yaw = 0.55 + 0.16 * s.T, pr = proj(yaw, 0.3, 380, 420, 80);
            axes3(g, pr, 2.4, { alpha: 0.75 * g.alpha(s, 0) });
            const t1 = since(s, 1), shown = t1 < 0 ? 0 : Math.min(1, t1 / 4.5);
            const B = [0.25, 0.2, 0.85], hs = 0.32, a2 = g.alpha(s, 2);
            const inBox = p => Math.abs(p[0] - B[0]) < hs && Math.abs(p[1] - B[1]) < hs && Math.abs(p[2] - B[2]) < hs;
            let nin = 0, nshown = 0;
            g.state.pts.forEach(p => {
              if (p[3] > shown || Math.abs(p[2]) > 2.45) return;
              nshown++;
              const q = pr(p[0], p[1], p[2]), hit = a2 > 0 && inBox(p);
              if (hit) nin++;
              g.dot(q[0], q[1], { r: hit ? 4.2 : 3.1, color: hit ? c.gold : c.purple, ring: false, alpha: hit ? 1 : 0.5 + 0.25 * Math.tanh(q[2]) });
            });
            if (a2 > 0) {
              const V = [];
              for (let k = 0; k < 8; k++) V.push([B[0] + (k & 1 ? hs : -hs), B[1] + (k & 2 ? hs : -hs), B[2] + (k & 4 ? hs : -hs)]);
              [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(e => line3(g, pr, V[e[0]], V[e[1]], { color: c.gold, width: 2.2, alpha: a2 }));
              g.text('dots in the small box: ' + nin + ' of ' + nshown, 380, 650, { font: 'mono', size: 18, color: c.gold, align: 'center', alpha: a2 });
            }
            g.md('cap', 'Each dot: where one of many identical experiments found the particle.', 380, 168, { size: 21, color: c.fg2, alpha: g.alpha(s, 1) });
            g.tex('dP', 'P(\\text{small box}) = |\\psi(\\vb r)|^2\\,\\dd^3 r', 960, 300, { size: 32, color: c.gold, alpha: a2 });
            g.tex('nrm', '\\iiint |\\psi(\\vb r)|^2\\,\\dd^3 r = 1', 960, 410, { size: 32, alpha: g.alpha(s, 3) });
            g.md('nrm2', 'over all of space: the particle is somewhere', 960, 466, { size: 21, color: c.fg2, alpha: g.alpha(s, 3) });
            g.tex('un', '[\\,|\\psi|^2\\,] = \\text{m}^{-3}, \\qquad [\\,\\psi\\,] = \\text{m}^{-3/2}', 960, 560, { size: 30, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Recall from Lesson M6.1 how probability works in three dimensions.',
          'Imagine many identical experiments, each recording where the particle was found. The dots pile up where the squared size of psi is large.',
          'The chance of finding it in a small box of volume d cubed r is the squared size of psi there, times the volume. So the squared size of psi is a probability per unit volume.',
          'Add up all the small boxes, and the total over all of space must be one. That is normalization in three dimensions.',
          'A probability has no units, so psi squared has units of one over volume, and psi itself has units of meters to the minus three halves.'
        ]
      },
      {
        section: 'Central potentials',
        show: {
          type: 'canvas', title: 'Central potentials and spherical coordinates',
          draw(g, s) {
            const c = g.c;
            const turn = s.cue >= 3 ? 0.9 * g.U.easeInOut(since(s, 3) / 7) : 0;
            const pr = proj(-0.62 + 0.08 * Math.sin(s.T * 0.25) + turn, 0.32, 420, 425, 165);
            const a0 = g.alpha(s, 0, 0.8);
            [0.5, 0.85, 1.2].forEach(r => g.circle(420, 425, r * 165, { color: c.grid, width: 2, alpha: a0 }));
            g.md('shell', 'spheres of constant $V$', 420 + 0.9 * 165, 425 - 0.95 * 165, { size: 21, color: c.fg3, alpha: a0, anchor: 'w' });
            axes3(g, pr, 1.45, { alpha: a0 });
            g.dot(420, 425, { r: 7, color: c.fg2, alpha: a0 });
            const a1 = g.alpha(s, 1);
            g.md('ex', 'Example: the electron–proton attraction depends only on their distance apart.', 960, 205, { size: 22, color: c.fg2, width: 420, alpha: a1 });
            const a2 = g.alpha(s, 2);
            g.tex('cart', 'V\\Big(\\sqrt{x^2 + y^2 + z^2}\\,\\Big)', 960, 300, { size: 32, color: c.coral, alpha: a2 });
            g.md('cart2', 'in $x, y, z$: all three coordinates mixed', 960, 350, { size: 21, color: c.coral, alpha: a2 });
            const a3 = g.alpha(s, 3, 0.8);
            if (a3 > 0) {
              const th = 0.95 + 0.18 * Math.sin(0.45 * s.T), ph = 1.0 + 0.42 * Math.sin(0.33 * s.T), r = 1.05;
              const P_ = sph(r, th, ph), Q = [P_[0], P_[1], 0];
              line3(g, pr, [0, 0, 0], Q, { color: c.fg3, width: 1.5, alpha: a3 });
              line3(g, pr, Q, P_, { color: c.fg3, width: 1.5, alpha: a3 });
              curve3(g, pr, u => sph(0.42, th * u, ph), 30, { color: c.gold, width: 3, alpha: a3 });
              curve3(g, pr, u => [0.36 * Math.cos(ph * u), 0.36 * Math.sin(ph * u), 0], 30, { color: c.teal, width: 3, alpha: a3 });
              const O = pr(0, 0, 0), Pp = pr(P_[0], P_[1], P_[2]);
              g.line(O[0], O[1], Pp[0], Pp[1], { color: c.purple, width: 3.5, alpha: a3 });
              g.dot(Pp[0], Pp[1], { r: 9, color: c.purple, alpha: a3 });
              const mid = pr(P_[0] * 0.55, P_[1] * 0.55, P_[2] * 0.55 + 0.08);
              g.tex('r', 'r', mid[0] + 14, mid[1] - 10, { size: 30, color: c.purple, alpha: a3 });
              const tl = pr(0.5 * Math.sin(th / 2) * Math.cos(ph), 0.5 * Math.sin(th / 2) * Math.sin(ph), 0.5 * Math.cos(th / 2) + 0.06);
              g.tex('th', '\\theta', tl[0] + 6, tl[1] - 14, { size: 30, color: c.gold, alpha: a3 });
              const pl = pr(0.48 * Math.cos(ph / 2), 0.48 * Math.sin(ph / 2), 0);
              g.tex('ph', '\\phi', pl[0], pl[1] + 22, { size: 30, color: c.teal, alpha: a3 });
            }
            const a4 = g.alpha(s, 4);
            g.tex('xyz', '\\begin{aligned} x &= r\\sin\\theta\\cos\\phi \\\\ y &= r\\sin\\theta\\sin\\phi \\\\ z &= r\\cos\\theta \\end{aligned}', 960, 480, { size: 30, alpha: a4 });
            g.tex('rng', '0 \\le \\theta \\le \\pi, \\qquad 0 \\le \\phi < 2\\pi', 960, 582, { size: 26, color: c.fg2, alpha: a4 });
            g.md('vr', 'in $r, \\theta, \\phi$: the potential is just $V(r)$', 960, 636, { size: 22, color: c.purple, alpha: a4 });
          }
        },
        say: [
          'The most important potentials in atoms and nuclei depend only on the distance r from a center. They are called central potentials, and their surfaces of constant V are spheres.',
          'The attraction between an electron and a proton is one: it depends on their distance apart, not on direction.',
          'In x, y, and z, a central potential mixes all three coordinates, through the square root of x squared plus y squared plus z squared.',
          'So we use the spherical coordinates of Lesson M6.2: the distance r, the polar angle theta down from the z axis, and the azimuthal angle phi around it, starting from the x axis.',
          'These formulas convert back to x, y, and z. Theta runs from zero to pi, and phi from zero to two pi. The potential now depends on r alone.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The volume element, recalled',
          draw(g, s) {
            const c = g.c, pr = proj(-0.55, 0.36, 330, 455, 150);
            const a0 = g.alpha(s, 0, 0.7);
            const r0 = 1.2, dr = 0.4, t0 = 1.05, dt = 0.4, p0 = 1.25, dp = 0.5;
            axes3(g, pr, 1.62, { alpha: 0.8 * a0 });
            // the sphere of radius r0, and the circle around the z axis through the patch (radius r0 sin θ0)
            g.circle(330, 455, r0 * 150, { color: c.grid, width: 1.5, alpha: a0 });
            curve3(g, pr, u => sph(r0, t0, TAU * u), 120, { color: c.axis, width: 1.5, alpha: g.alpha(s, 1, 0.6) });
            const Cz = pr(0, 0, r0 * Math.cos(t0)), Cr = pr(...sph(r0, t0, p0)), a2 = g.alpha(s, 2);
            g.line(Cz[0], Cz[1], Cr[0], Cr[1], { color: c.sky, width: 2.5, alpha: a2 });
            g.md('rs', '$r\\sin\\theta$', (Cz[0] + Cr[0]) / 2 - 4, (Cz[1] + Cr[1]) / 2 - 10, { size: 22, color: c.sky, alpha: a2, anchor: 's' });
            const t1 = since(s, 1), e1 = t1 < 0 ? 0 : g.U.easeInOut(t1 / 1.2), e2 = t1 < 0 ? 0 : g.U.easeInOut((t1 - 1.7) / 1.2), e3 = t1 < 0 ? 0 : g.U.easeInOut((t1 - 3.4) / 1.2);
            const a1 = g.alpha(s, 1, 0.6);
            if (a1 > 0) {
              // the patch on the sphere
              const outer = [];
              for (let i = 0; i <= 10; i++) outer.push(sph(r0, t0, p0 + dp * i / 10));
              for (let i = 0; i <= 10; i++) outer.push(sph(r0, t0 + dt * i / 10, p0 + dp));
              for (let i = 10; i >= 0; i--) outer.push(sph(r0, t0 + dt, p0 + dp * i / 10));
              for (let i = 10; i >= 0; i--) outer.push(sph(r0, t0 + dt * i / 10, p0));
              g.poly(outer.map(p => { const q = pr(p[0], p[1], p[2]); return [q[0], q[1]]; }), { fill: c.purple, color: c.gold, width: 1.5, alpha: 0.9 * a1, close: true });
              const ctr = pr(...sph(r0, t0 + dt / 2, p0 + dp / 2));
              g.arrow(ctr[0] + 14, ctr[1] - 10, 735, 330, { color: c.fg3, width: 2, alpha: a1 });
              // a magnified copy of the small curved box, turned for a clear view; it grows along r, then θ, then φ
              const pcen = sph(r0 + dr / 2, t0 + dt / 2, p0 + dp / 2), B0 = proj(-2.34, 0.22, 0, 0, 330), q0 = B0(pcen[0], pcen[1], pcen[2]);
              const pb = (x, y, z) => { const q = B0(x, y, z); return [q[0] - q0[0] + 935, q[1] - q0[1] + 300, q[2]]; };
              const R1 = r0 + dr * Math.max(0.02, e1), T1 = t0 + dt * Math.max(0.02, e2), P1 = p0 + dp * Math.max(0.02, e3);
              const path = (f, n) => { const pts = []; for (let i = 0; i <= n; i++) { const p = f(i / n), q = pb(p[0], p[1], p[2]); pts.push([q[0], q[1]]); } return pts; };
              const depth = v => B0(v[0], v[1], v[2])[2] - B0(0, 0, 0)[2];
              const tc = t0 + dt / 2, pcn = p0 + dp / 2;
              const er = sph(1, tc, pcn), et = [Math.cos(tc) * Math.cos(pcn), Math.cos(tc) * Math.sin(pcn), -Math.sin(tc)], ep = [-Math.sin(pcn), Math.cos(pcn), 0];
              const faces = [
                [er, () => [...path(u => sph(R1, t0, p0 + (P1 - p0) * u), 10), ...path(u => sph(R1, t0 + (T1 - t0) * u, P1), 10), ...path(u => sph(R1, T1, P1 - (P1 - p0) * u), 10), ...path(u => sph(R1, T1 - (T1 - t0) * u, p0), 10)], 0.5],
                [et.map(v => -v), () => [...path(u => sph(r0 + (R1 - r0) * u, t0, p0), 4), ...path(u => sph(R1, t0, p0 + (P1 - p0) * u), 10), ...path(u => sph(R1 - (R1 - r0) * u, t0, P1), 4), ...path(u => sph(r0, t0, P1 - (P1 - p0) * u), 10)], 0.34],
                [et, () => [...path(u => sph(r0 + (R1 - r0) * u, T1, p0), 4), ...path(u => sph(R1, T1, p0 + (P1 - p0) * u), 10), ...path(u => sph(R1 - (R1 - r0) * u, T1, P1), 4), ...path(u => sph(r0, T1, P1 - (P1 - p0) * u), 10)], 0.34],
                [ep, () => [...path(u => sph(r0 + (R1 - r0) * u, t0, P1), 4), ...path(u => sph(R1, t0 + (T1 - t0) * u, P1), 10), ...path(u => sph(R1 - (R1 - r0) * u, T1, P1), 4), ...path(u => sph(r0, T1 - (T1 - t0) * u, P1), 10)], 0.24],
                [ep.map(v => -v), () => [...path(u => sph(r0 + (R1 - r0) * u, t0, p0), 4), ...path(u => sph(R1, t0 + (T1 - t0) * u, p0), 10), ...path(u => sph(R1 - (R1 - r0) * u, T1, p0), 4), ...path(u => sph(r0, T1 - (T1 - t0) * u, p0), 10)], 0.24]
              ];
              faces.forEach(([nrm, pts, al]) => { if (depth(nrm) > 0.02) g.poly(pts(), { fill: c.purple, alpha: al * a1, close: true }); });
              const edge = (f, col, w) => g.poly(path(f, 16), { color: col, width: w, alpha: a1 });
              edge(u => sph(r0 + (R1 - r0) * u, t0, P1), c.gold, 4);
              edge(u => sph(r0 + (R1 - r0) * u, t0, p0), c.gold, 2);
              edge(u => sph(r0 + (R1 - r0) * u, T1, P1), c.gold, 2);
              edge(u => sph(r0 + (R1 - r0) * u, T1, p0), c.gold, 2);
              if (e2 > 0) { edge(u => sph(R1, t0 + (T1 - t0) * u, P1), c.coral, 4); edge(u => sph(R1, t0 + (T1 - t0) * u, p0), c.coral, 2); edge(u => sph(r0, t0 + (T1 - t0) * u, P1), c.coral, 2); edge(u => sph(r0, t0 + (T1 - t0) * u, p0), c.coral, 2); }
              if (e3 > 0) { edge(u => sph(R1, t0, p0 + (P1 - p0) * u), c.teal, 4); edge(u => sph(R1, T1, p0 + (P1 - p0) * u), c.teal, 2); edge(u => sph(r0, t0, p0 + (P1 - p0) * u), c.teal, 2); edge(u => sph(r0, T1, p0 + (P1 - p0) * u), c.teal, 2); }
              const L1 = pb(...sph(r0 + dr / 2, t0, P1)), L2 = pb(...sph(R1, t0 + dt / 2, P1)), L3 = pb(...sph(R1, t0, p0 + dp / 2));
              g.tex('ldr', '\\dd r', L1[0], L1[1] - 16, { size: 28, color: c.gold, anchor: 's', alpha: a1 * g.clamp(e1 * 2, 0, 1) });
              g.tex('ldt', 'r\\,\\dd\\theta', L2[0] + 16, L2[1], { size: 28, color: c.coral, anchor: 'w', alpha: a1 * g.clamp(e2 * 2, 0, 1) });
              g.tex('ldp', 'r\\sin\\theta\\,\\dd\\phi', L3[0], L3[1] - 16, { size: 28, color: c.teal, anchor: 's', alpha: a1 * g.clamp(e3 * 2, 0, 1) });
              g.text('magnified', 935, 482, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a1 });
            }
            g.tex('vol', '\\dd^3 r = (\\dd r)(r\\,\\dd\\theta)(r\\sin\\theta\\,\\dd\\phi) = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi', 905, 536, { size: 25, alpha: g.alpha(s, 2) });
            g.tex('dO', '\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi, \\qquad \\int \\dd\\Omega = 4\\pi', 905, 596, { size: 27, color: c.gold, alpha: g.alpha(s, 3) });
            g.md('dO2', '$\\dd\\Omega$ is the element of solid angle: a patch of directions', 905, 640, { size: 20, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Recall the volume element from Lesson M6.2.',
          'Step out by d r, turn the polar angle by d theta, and turn the azimuthal angle by d phi. The small box you sweep out has edges d r, r d theta, and r sine theta d phi.',
          'The last edge carries r sine theta, the radius of the circle around the z axis. The volume is the product of the edges: r squared sine theta, d r, d theta, d phi.',
          'The angular part, sine theta d theta d phi, is the element of solid angle, d omega. Over every direction it adds up to four pi.'
        ]
      },
      {
        section: 'Separation',
        show: {
          type: 'eq', title: 'The Laplacian in spherical coordinates',
          lines: [
            { tex: '\\nabla^2 = \\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{}{r}\\Big) + \\frac{1}{r^2\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\pdv{}{\\theta}\\Big) + \\frac{1}{r^2\\sin^2\\theta}\\pdv{^2}{\\phi^2}', note: 'Lesson M6.2', at: 1, size: 30 },
            { tex: '\\nabla^2 = \\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{}{r}\\Big) + \\frac{1}{r^2}\\,\\Lambda', note: 'factor $1/r^2$ out of the two angle terms', at: 2 },
            { tex: '\\Lambda = \\frac{1}{\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\,\\pdv{}{\\theta}\\Big) + \\frac{1}{\\sin^2\\theta}\\,\\pdv{^2}{\\phi^2}', note: 'every angle derivative; no $r$', at: 3, box: true }
          ]
        },
        say: [
          'Lesson M6.2 also gave the Laplacian in spherical coordinates.',
          'Here it is. The first term holds the derivatives with respect to r. The next two hold the derivatives with respect to the angles, and both are divided by r squared.',
          'Factor one over r squared out of the two angle terms.',
          'We give what remains a name, capital lambda. Lambda contains every derivative with respect to theta and phi, and no r at all. That fact drives everything that follows.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Try a product: distance times direction',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\Big[\\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{\\psi}{r}\\Big) + \\frac{1}{r^2}\\,\\Lambda\\psi\\Big] + V(r)\\,\\psi = E\\,\\psi', note: 'a central potential', at: 0 },
            { tex: '\\psi(r, \\theta, \\phi) = R(r)\\,Y(\\theta, \\phi)', note: 'the move of Lesson M4.5: guess a product', at: 1, box: true },
            { tex: '\\pdv{\\psi}{r} = \\dv{R}{r}\\,Y, \\qquad \\Lambda\\psi = R\\,\\Lambda Y', note: '$Y$ has no $r$; $R$ has no angles', at: 2 },
            { tex: '-\\frac{\\hbar^2}{2m}\\Big[\\frac{Y}{r^2}\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) + \\frac{R}{r^2}\\,\\Lambda Y\\Big] + V(r)\\,R\\,Y = E\\,R\\,Y', note: 'substitute', at: 3 }
          ]
        },
        say: [
          'Put this Laplacian into the time-independent equation, with a central potential V of r.',
          'Recall the move from Lesson M4.5: guess that the solution is a product. Here the guess is a function of distance alone, R of r, times a function of direction alone, Y of theta and phi.',
          'Now take the derivatives. Y does not depend on r, so it passes straight through the r derivatives. And R does not depend on the angles, so it passes straight through lambda.',
          'Substituting gives this equation. Each term still contains both R and Y, so the next job is to pull them apart.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Pull the variables apart', size: 'sm',
          lines: [
            { tex: '\\frac{Y}{r^2}\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) + \\frac{R}{r^2}\\,\\Lambda Y - \\frac{2m}{\\hbar^2}\\big(V - E\\big)\\,R\\,Y = 0', note: 'multiply by $-2m/\\hbar^2$; move the $E$ term to the left', at: 1 },
            { tex: 'Y\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) + R\\,\\Lambda Y - \\frac{2mr^2}{\\hbar^2}\\big(V - E\\big)\\,R\\,Y = 0', note: 'multiply by $r^2$', at: 2 },
            { tex: '\\frac{1}{R}\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) + \\frac{1}{Y}\\,\\Lambda Y - \\frac{2mr^2}{\\hbar^2}\\big(V - E\\big) = 0', note: 'divide by $R\\,Y$', at: 3 },
            { tex: '\\underbrace{\\teal{\\frac{1}{R}\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) - \\frac{2mr^2}{\\hbar^2}\\big(V(r) - E\\big)}}_{\\text{only } r} = \\underbrace{\\coral{-\\frac{1}{Y}\\,\\Lambda Y}}_{\\text{only } \\theta,\\ \\phi}', note: 'move the angle term to the right', at: 4, box: true }
          ]
        },
        say: [
          'Now we pull the variables apart, one operation at a time.',
          'Multiply every term by minus two m over h-bar squared, and move the energy term to the left. The right side is now zero.',
          'Multiply by r squared, to clear the r squared under the first two terms.',
          'Divide every term by R times Y. Watch what happens: R now appears only with R, and Y only with Y.',
          'Move the angle term to the right side. The left side, in teal, depends only on r. The right side, in coral, depends only on theta and phi.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Two sides that depend on different variables',
          draw(g, s) {
            const c = g.c;
            g.tex('eqn', '\\teal{f(r)} = \\coral{g(\\theta, \\phi)}', 640, 175, { size: 44, alpha: g.alpha(s, 0) });
            g.md('eqn2', 'for every $r$, $\\theta$, and $\\phi$', 640, 228, { size: 22, color: c.fg2, alpha: g.alpha(s, 0) });
            // the point: moves radially (cue 1), then around at fixed r (cue 2)
            const cx = 330, cy = 465, S = 150, a0 = g.alpha(s, 0);
            g.circle(cx, cy, S, { color: c.grid, width: 1.5, alpha: a0 });
            g.dot(cx, cy, { r: 6, color: c.fg2, alpha: a0 });
            let rr = 1, ang = 0.75;
            const t1 = since(s, 1), t2 = since(s, 2);
            if (s.cue === 1 && t1 >= 0) rr = 1 + 0.42 * Math.sin(1.4 * t1);
            if (s.cue >= 2 && t2 >= 0) ang = 0.75 + (s.cue === 2 ? 1.2 * Math.sin(1.1 * t2) : 0);
            const px = cx + S * rr * Math.sin(ang), py = cy - S * rr * Math.cos(ang);
            if (s.cue === 1) g.line(cx + 0.5 * S * Math.sin(ang), cy - 0.5 * S * Math.cos(ang), cx + 1.5 * S * Math.sin(ang), cy - 1.5 * S * Math.cos(ang), { color: c.gold, width: 1.5, alpha: 0.35 * g.alpha(s, 1) });
            if (s.cue === 2) { const pts = []; for (let i = 0; i <= 40; i++) { const aa = 0.75 - 1.2 + 2.4 * i / 40; pts.push([cx + S * Math.sin(aa), cy - S * Math.cos(aa)]); } g.poly(pts, { color: c.gold, width: 1.5, alpha: 0.35 * g.alpha(s, 2) }); }
            g.line(cx, cy, px, py, { color: c.fg3, width: 1.5, alpha: a0 });
            g.dot(px, py, { r: 9, color: c.gold, alpha: a0 });
            g.text(s.cue === 1 ? 'r changes, direction fixed' : s.cue === 2 ? 'direction changes, r fixed' : 'a point (r, θ, φ)', cx, 660, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a0 });
            // two equal gauges
            const gx1 = 770, gx2 = 980, base = 600, top = 360, wB = 90;
            const lock1 = s.cue === 1, lock2 = s.cue === 2;
            g.rect(gx1 - wB / 2, top, wB, base - top, { fill: c.teal, alpha: 0.75 * a0 });
            g.rect(gx2 - wB / 2, top, wB, base - top, { fill: c.coral, alpha: 0.75 * a0 });
            g.rect(gx1 - wB / 2, top, wB, base - top, { color: lock2 ? c.fg : c.teal, width: lock2 ? 3 : 1.5, alpha: a0 });
            g.rect(gx2 - wB / 2, top, wB, base - top, { color: lock1 ? c.fg : c.coral, width: lock1 ? 3 : 1.5, alpha: a0 });
            g.tex('f', 'f(r)', gx1, base + 30, { size: 28, color: c.teal, alpha: a0 });
            g.tex('gg', 'g(\\theta, \\phi)', gx2, base + 30, { size: 28, color: c.coral, alpha: a0 });
            g.md('w1', 'no $r$ inside, so $g$ cannot change; then $f$ cannot either', 875, 300, { size: 21, color: c.fg, width: 420, alpha: lock1 ? g.alpha(s, 1) : 0 });
            g.md('w2', 'no angles inside, so $f$ cannot change; then $g$ cannot either', 875, 300, { size: 21, color: c.fg, width: 420, alpha: lock2 ? g.alpha(s, 2) : 0 });
            const a3 = g.alpha(s, 3);
            g.line(gx1 - wB / 2 - 30, top, gx2 + wB / 2 + 30, top, { color: c.gold, width: 3, alpha: a3 });
            g.md('cst', 'both equal one constant', 875, 318, { size: 24, color: c.gold, alpha: s.cue >= 3 ? a3 : 0 });
            g.tex('ll', '= l(l+1)', gx2 + wB / 2 + 40, top, { size: 30, color: c.gold, anchor: 'w', alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Here is the key argument, as in Lesson M4.5. Call the left side f of r, and the right side g of theta and phi.',
          'Hold the direction fixed and change only the distance r. The right side cannot change, because it does not depend on r. So the left side cannot change either, even though r is changing.',
          'Now hold r fixed and change the direction. The left side stays put, so the right side must stay put too.',
          'So neither side changes at all. Both equal one and the same constant.',
          'We name the constant l times l plus one. For now that is just a name, and Lesson 4.3 shows why it is a good one.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Two equations from one',
          lines: [
            { tex: '\\Lambda Y = -l(l+1)\\,Y', note: 'the angular equation', at: 1, box: true },
            { tex: '\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) - \\frac{2mr^2}{\\hbar^2}\\big(V(r) - E\\big)\\,R = l(l+1)\\,R', note: 'the radial equation', at: 2, box: true }
          ]
        },
        say: [
          'Set each side equal to the constant, and one equation in three variables becomes two equations.',
          'From the right side, after multiplying by minus Y: lambda Y equals minus l times l plus one, times Y. This is the angular equation.',
          'From the left side, after multiplying by R: the radial equation. It holds the potential, the energy, and the same number l.',
          'In words: the dependence on direction and the dependence on distance can now be found separately. The only link between them is the number l.'
        ],
        hold: 1.5
      },
      {
        show: { type: 'big', kicker: 'THE KEY FACT', text: 'The angular equation is the same for *every* central potential.', sub: 'It contains neither $V$ nor $E$. Solve it once, in Lessons 4.2 and 4.3, and its solutions serve hydrogen, a nucleus, or a quantum dot.' },
        say: [
          'Look closely at the angular equation. The potential is not in it, and neither is the energy.',
          'So it is the same equation for every central potential. Solve it once, and the solutions describe the directions of an electron in hydrogen, a neutron in a nucleus, or an electron in a tiny crystal.',
          'That is the work of the next two lessons. The radial equation, which does depend on the potential, follows in Lesson 4.4.'
        ],
        ask: { q: 'A particle moves in the central potential $V(r) = -V_0\\,e^{-r/b}$. If you change the range $b$, which equation changes?', choices: ['Only the angular equation', 'Only the radial equation', 'Both equations', 'Neither equation'], answer: 1, explain: 'The potential appears only in the radial equation, so changing $b$ changes the radial equation and nothing else. The angular equation $\\Lambda Y = -l(l+1)Y$ never mentions $V$, so its solutions are the same for every central potential.' }
      },
      {
        section: 'Normalization',
        show: {
          type: 'eq', title: 'Normalization separates too',
          lines: [
            { tex: '\\iiint |\\psi|^2\\,\\dd^3 r = \\int_0^\\infty\\!\\!\\int_0^\\pi\\!\\!\\int_0^{2\\pi} |R(r)|^2\\,|Y(\\theta, \\phi)|^2\\; r^2\\sin\\theta\\;\\dd\\phi\\,\\dd\\theta\\,\\dd r', note: 'the volume element', at: 1, size: 30 },
            { tex: '= \\int_0^\\infty |R|^2\\,r^2\\,\\dd r \\;\\times\\; \\int |Y|^2\\,\\dd\\Omega', note: 'each factor depends on one group of variables', at: 2 },
            { tex: '\\int_0^\\infty |R|^2\\,r^2\\,\\dd r = 1, \\qquad \\int |Y|^2\\,\\dd\\Omega = 1', note: 'normalize each part separately', at: 3, box: true }
          ]
        },
        say: [
          'Normalization separates in the same way.',
          'For a product, the squared size of psi is R squared times Y squared. Integrate over all of space with the volume element, r squared sine theta.',
          'The radial factors depend only on r, and the angular factors only on the angles. So the triple integral splits into a radial integral times an integral over solid angle.',
          'We normalize each part separately, so each integral equals one. Notice the r squared that stays with the radial part. It will matter in Lesson 4.4.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'In three dimensions, $-\\frac{\\hbar^2}{2m}\\nabla^2\\psi + V\\psi = E\\psi$, and $|\\psi|^2\\,\\dd^3 r$ is the probability in a small box.',
            'A central potential depends only on $r$. Spherical coordinates suit it, with $\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$.',
            'Guessing $\\psi = R(r)\\,Y(\\theta,\\phi)$ splits the equation, because two sides that depend on different variables must equal one constant, $l(l+1)$.',
            'The angular equation $\\Lambda Y = -l(l+1)Y$ contains no $V$ and no $E$, so it is solved once for every central potential.'
          ]
        },
        say: [
          'To recap.',
          'In three dimensions the second derivative becomes the Laplacian, and the squared size of psi is a probability per unit volume.',
          'A central potential depends only on distance, and spherical coordinates suit it.',
          'Guessing a product of a radial function and an angular function splits the equation, because two sides that depend on different variables must both equal one constant.',
          'The angular equation contains neither the potential nor the energy. Next lesson, we separate it once more, and find out why angular momentum comes in whole steps.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4aSeparated', title: 'Distance and direction',
        config: { R: 'decay', Y: 'tilt', r0: 1, th0: 90 },
        intro: 'The square shows a slice through the $z$ axis, shaded by $|\\psi|^2$, for a wave function you build from a radial part $R(r)$ and an angular part $Y(\\theta, \\phi)$. Lengths are in units of a length $b$. The two plots on the right give the probability per unit distance and per unit polar angle. The gold sector marks the ball $r < r_0$ inside the cone $\\theta < \\theta_0$, and the line underneath compares the probability of both with the product of the two separate probabilities.',
        tasks: [
          'Choose $R = e^{-r/b}$ and the **uniform** angular part. Before you move anything, predict $P(\\theta < \\theta_0)$ for $\\theta_0 = 90^\\circ$, the upper half of space. Then set $\\theta_0 = 60^\\circ$ and predict again, using the solid angle of a cap, $2\\pi(1 - \\cos\\theta_0)$, out of $4\\pi$.',
          'Switch the angular part to $1 + \\cos\\theta$ with $\\theta_0 = 90^\\circ$ and $r_0 = b$. Compare the readouts with the worked example of this lesson: $\\tfrac78$, $1 - 5e^{-2} \\approx 0.323$, and their product.',
          'Keep the angular part fixed and step through the four radial parts. Before each step, predict which plot will change and which will not. Explain your prediction from the way the normalization integral splits.',
          'Choose $\\cos\\theta$ for the angular part. Predict $P(\\theta < 90^\\circ)$ before you look, then explain the shape of the angular plot: why is it zero at $90^\\circ$, and why is it zero at the poles too?',
          'Switch to **Sum of two products**. Move $r_0$ and $\\theta_0$ and watch the comparison line. Find settings where $P(\\text{both})$ differs from the product, and explain in a sentence why a sum of two separated solutions is not itself separated.'
        ]
      }
    ],
    examples: [
      {
        title: 'Distance and direction, separately',
        prompt: 'A particle is prepared in the state $\\psi = A\\,e^{-r/b}\\,(1 + \\cos\\theta)$, where $b$ is a fixed length. Find $A > 0$. Then find the probability that the particle is in the upper half of space ($z > 0$), the probability that it is within a distance $b$ of the origin, and the probability that both are true.',
        steps: [
          '**Split the square.** $|\\psi|^2 = A^2\\,e^{-2r/b}\\,(1 + \\cos\\theta)^2$: a function of $r$ times a function of $\\theta$, so every integral splits.',
          '**Radial integral.** With $x = 2r/b$, $\\displaystyle\\int_0^\\infty e^{-2r/b}\\,r^2\\,\\dd r = \\Big(\\frac b2\\Big)^3\\int_0^\\infty x^2 e^{-x}\\,\\dd x = \\frac{b^3}{8}\\cdot 2 = \\frac{b^3}{4}$, using $\\int_0^\\infty x^n e^{-x}\\dd x = n!$.',
          '**Angular integral.** With $u = \\cos\\theta$ and $\\dd u = -\\sin\\theta\\,\\dd\\theta$: $\\displaystyle\\int (1 + \\cos\\theta)^2\\,\\dd\\Omega = 2\\pi\\int_{-1}^{1}(1 + u)^2\\,\\dd u = 2\\pi\\Big[\\frac{(1 + u)^3}{3}\\Big]_{-1}^{1} = \\frac{16\\pi}{3}$.',
          '**Normalize.** $A^2\\cdot\\dfrac{b^3}{4}\\cdot\\dfrac{16\\pi}{3} = 1$, so $A^2 = \\dfrac{3}{4\\pi b^3}$ and $A = \\sqrt{\\dfrac{3}{4\\pi b^3}}$. (Curiously, $A^2$ is one over the volume of a ball of radius $b$.)',
          '**Direction alone.** The upper half is $0 \\le u \\le 1$: $P(z > 0) = \\dfrac{\\int_0^1 (1 + u)^2\\dd u}{\\int_{-1}^1 (1 + u)^2\\dd u} = \\dfrac{7/3}{8/3} = \\dfrac78$.',
          '**Distance alone.** $P(r < b) = \\dfrac{4}{b^3}\\displaystyle\\int_0^b e^{-2r/b}r^2\\,\\dd r = \\frac12\\int_0^2 x^2e^{-x}\\,\\dd x = \\frac12\\big[2 - 10e^{-2}\\big] = 1 - 5e^{-2} \\approx 0.323$.',
          '**Both at once.** The density is a product, so the joint integral is a product of the two separate fractions: $P = \\tfrac78 \\times 0.323 \\approx 0.283$. Check: each factor is between 0 and 1, and so is the product.'
        ],
        takeaway: 'For a separated state $R(r)\\,Y(\\theta,\\phi)$, every probability for a ball-and-cone region factors into a radial fraction times an angular fraction. Use $u = \\cos\\theta$ for the angular integrals and $\\int_0^\\infty x^n e^{-x}\\dd x = n!$ for the radial ones.'
      },
      {
        title: 'Testing an angular function',
        prompt: 'Show that $Y = \\sin\\theta\\,e^{i\\phi}$ solves the angular equation $\\Lambda Y = -l(l+1)\\,Y$, and find $l$. Then test $Y = \\cos^2\\theta$.',
        steps: [
          '**The $\\theta$ derivative.** $\\pdv{Y}{\\theta} = \\cos\\theta\\,e^{i\\phi}$, so $\\sin\\theta\\,\\pdv{Y}{\\theta} = \\sin\\theta\\cos\\theta\\,e^{i\\phi}$.',
          '**Differentiate again.** $\\pdv{}{\\theta}\\big(\\sin\\theta\\cos\\theta\\big) = \\cos^2\\theta - \\sin^2\\theta$ (product rule). Divide by $\\sin\\theta$: the first part of $\\Lambda Y$ is $\\dfrac{\\cos^2\\theta - \\sin^2\\theta}{\\sin\\theta}\\,e^{i\\phi}$.',
          '**The $\\phi$ part.** $\\pdv{^2Y}{\\phi^2} = (i)^2\\sin\\theta\\,e^{i\\phi} = -\\sin\\theta\\,e^{i\\phi}$. Divide by $\\sin^2\\theta$: $-\\dfrac{e^{i\\phi}}{\\sin\\theta}$.',
          '**Add.** $\\Lambda Y = \\dfrac{\\cos^2\\theta - \\sin^2\\theta - 1}{\\sin\\theta}\\,e^{i\\phi}$. Write $1 = \\sin^2\\theta + \\cos^2\\theta$: the top becomes $-2\\sin^2\\theta$, so $\\Lambda Y = -2\\sin\\theta\\,e^{i\\phi} = -2\\,Y$.',
          '**Read off $l$.** $l(l+1) = 2$ gives $l = 1$. (The other root, $l = -2$, gives the same product; by convention we take $l \\ge 0$.)',
          '**A function that fails.** For $Y = \\cos^2\\theta$: $\\sin\\theta\\,\\pdv{Y}{\\theta} = -2\\cos\\theta\\sin^2\\theta$; differentiating and dividing by $\\sin\\theta$ gives $\\Lambda Y = 2\\sin^2\\theta - 4\\cos^2\\theta = 2 - 6\\cos^2\\theta$.',
          '**Conclusion.** $2 - 6\\cos^2\\theta$ is not a constant times $\\cos^2\\theta$, so $\\cos^2\\theta$ is not a solution by itself. Lesson 4.3 shows it is a mixture of $l = 0$ and $l = 2$.'
        ],
        takeaway: 'To test an angular function, apply $\\Lambda$ term by term. A solution comes back as a constant times itself, and the constant is $-l(l+1)$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Central or not', prompt: 'Which of these potentials are central, meaning they depend only on the distance $r$ from the origin? Select all that apply.', choices: ['$V = k\\,(x^2 + y^2 + z^2)$', '$V = -\\dfrac{\\alpha}{\\sqrt{x^2 + y^2 + z^2}}$', '$V = k\\,z$', '$V = k\\,(x^2 + y^2)$', '$V = V_0\\,e^{-r/b}\\cos\\theta$', '$V = V_0\\,e^{-(x^2 + y^2 + z^2)/b^2}$'], answer: [0, 1, 5], hints: ['Rewrite each one using $r^2 = x^2 + y^2 + z^2$, and ask whether anything is left over.'], solution: 'The first is $kr^2$, the second is $-\\alpha/r$, and the last is $V_0e^{-r^2/b^2}$: all depend on $r$ alone, so they are central. $kz = kr\\cos\\theta$ depends on direction (a uniform force along $z$). $k(x^2 + y^2) = kr^2\\sin^2\\theta$ depends on the distance from the $z$ axis, not from the origin. $V_0e^{-r/b}\\cos\\theta$ depends on $\\theta$ explicitly.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Units', prompt: 'A wave function in three dimensions is normalized so that $\\iiint |\\psi|^2\\,\\dd^3 r = 1$. What are the SI units of $\\psi$?', choices: ['$\\text{m}^{-1/2}$', '$\\text{m}^{-1}$', '$\\text{m}^{-3/2}$', '$\\text{m}^{-3}$'], answer: 2, why: ['That is the unit of a one-dimensional wave function.', 'Then $|\\psi|^2\\,\\dd^3 r$ would have units of meters.', 'Right: $|\\psi|^2$ must be a probability per unit volume, $\\text{m}^{-3}$, so $\\psi$ has units $\\text{m}^{-3/2}$.', 'That is the unit of $|\\psi|^2$, not of $\\psi$.'], hints: ['$|\\psi|^2\\,\\dd^3 r$ is a probability, which has no units, and $\\dd^3 r$ is a volume.'], solution: '$|\\psi|^2\\,\\dd^3 r$ is a pure number and $\\dd^3 r$ has units $\\text{m}^3$, so $|\\psi|^2$ has units $\\text{m}^{-3}$. Taking the square root, $\\psi$ has units $\\text{m}^{-3/2}$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A small box', prompt: 'At the center of an atom-sized cloud, a normalized wave function has $|\\psi|^2 = 3.0\\ \\text{nm}^{-3}$. Estimate the probability of finding the particle in a tiny cube of side $0.050$ nm centered there.', answer: 3.75e-4, tol: 0.02, hints: ['For a box small enough that $|\\psi|^2$ hardly changes across it, $P \\approx |\\psi|^2\\,\\Delta V$.'], solution: '$\\Delta V = (0.050\\ \\text{nm})^3 = 1.25\\times10^{-4}\\ \\text{nm}^3$, so $P \\approx 3.0\\ \\text{nm}^{-3}\\times1.25\\times10^{-4}\\ \\text{nm}^3 = 3.75\\times10^{-4}$. The units cancel, as they must for a probability.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'The separation argument', prompt: 'After dividing by $R\\,Y$, the equation has the form $f(r) = g(\\theta, \\phi)$, true for every $r$, $\\theta$, and $\\phi$. What follows?', choices: ['$f$ and $g$ must both be zero', '$f$ and $g$ must both equal the same constant', 'The equation can hold only at special points', '$f$ must be constant, but $g$ may still vary with direction'], answer: 1, why: ['Zero is one possible constant, but nothing forces it to be zero.', 'Right: changing $r$ alone cannot change $g$, so $f$ is constant; changing direction alone cannot change $f$, so $g$ is the same constant.', 'It holds everywhere, because $\\psi = RY$ solves the equation everywhere.', 'If $g$ varied with direction while $f$ stayed fixed, the two sides could not stay equal.'], hints: ['Change $r$ with the angles held fixed. What happens to the right side?'], solution: 'Hold the angles fixed and vary $r$: $g$ cannot change, so $f(r)$ is constant. Hold $r$ fixed and vary the angles: $f$ cannot change, so $g$ is constant too, and equal to $f$. In this lesson the constant is named $l(l+1)$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Normalizing a cloud', prompt: 'A particle is described by $\\psi = A\\,(1 - r^2/b^2)$ for $r < b$ and $\\psi = 0$ outside. Find the normalization constant, and enter the dimensionless number $A^2 b^3$.', answer: 1.04445, tol: 0.005, hints: ['There is no angular dependence, so the angular integral is $\\int\\dd\\Omega = 4\\pi$.', 'With $x = r/b$: $\\int_0^b (1 - r^2/b^2)^2\\,r^2\\,\\dd r = b^3\\int_0^1 (x^2 - 2x^4 + x^6)\\,\\dd x$.'], solution: '$\\iiint|\\psi|^2\\dd^3 r = 4\\pi A^2 b^3\\displaystyle\\int_0^1 (x^2 - 2x^4 + x^6)\\,\\dd x = 4\\pi A^2b^3\\Big(\\frac13 - \\frac25 + \\frac17\\Big) = 4\\pi A^2 b^3\\cdot\\frac{8}{105} = 1$. So $A^2b^3 = \\dfrac{105}{32\\pi} \\approx 1.044$. Check the units: $A$ has units $\\text{m}^{-3/2}$, so $A^2b^3$ is a pure number.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'The inner half', prompt: 'For the same state, $\\psi = A\\,(1 - r^2/b^2)$ inside $r < b$, find the probability that the particle is within $r < b/2$.', answer: 0.39746, tol: 0.005, hints: ['$P = 4\\pi A^2 b^3\\int_0^{1/2}(x^2 - 2x^4 + x^6)\\,\\dd x$ with $4\\pi A^2b^3 = 105/8$.'], solution: '$P = \\dfrac{105}{8}\\Big[\\dfrac{x^3}{3} - \\dfrac{2x^5}{5} + \\dfrac{x^7}{7}\\Big]_0^{1/2} = \\dfrac{105}{8}\\Big(\\dfrac{1}{24} - \\dfrac{1}{80} + \\dfrac{1}{896}\\Big) = \\dfrac{105}{8}(0.030283) \\approx 0.397$. The inner ball has only $\\tfrac18$ of the volume, yet holds about 40 percent of the probability, because the cloud is densest at the center.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Separated or not', prompt: 'Which of these functions can be written as a product $R(r)\\,Y(\\theta, \\phi)$? Select all that apply.', choices: ['$z\\,e^{-r}$', '$(x + iy)\\,e^{-r^2}$', '$e^{-r} + z$', '$x^2 + y^2 + z^2$', '$e^{-|\\vb r - \\vb a|}$ for a fixed vector $\\vb a \\ne 0$', '$\\dfrac{xy}{r^2}\\,e^{-r}$'], answer: [0, 1, 3, 5], hints: ['Convert with $x = r\\sin\\theta\\cos\\phi$, $y = r\\sin\\theta\\sin\\phi$, $z = r\\cos\\theta$, and see whether the result factors.'], solution: '$z\\,e^{-r} = (re^{-r})(\\cos\\theta)$. $(x + iy)e^{-r^2} = (re^{-r^2})(\\sin\\theta\\,e^{i\\phi})$. $x^2 + y^2 + z^2 = r^2\\cdot 1$. $\\dfrac{xy}{r^2}e^{-r} = (e^{-r})(\\sin^2\\theta\\cos\\phi\\sin\\phi)$. The sum $e^{-r} + r\\cos\\theta$ does not factor: its dependence on $\\theta$ changes shape with $r$. And a cloud centered at $\\vb a$ has a distance $|\\vb r - \\vb a|$ that mixes $r$ with the angle between $\\vb r$ and $\\vb a$.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'A separated solution', prompt: 'For the three-dimensional oscillator $V = \\tfrac12 m\\omega^2 r^2$, try $\\psi = e^{-r^2/2b^2}$ with $b^2 = \\hbar/m\\omega$. It has no angular dependence, so only the radial part of the Laplacian acts: $\\nabla^2\\psi = \\frac{1}{r^2}\\frac{\\dd}{\\dd r}\\big(r^2\\frac{\\dd\\psi}{\\dd r}\\big)$. Show that it solves the time-independent equation and find $E$. Enter $E$ in terms of `hbar` and `omega`.', answer: '3*hbar*omega/2', vars: { hbar: [0.5, 2], omega: [0.5, 3] }, placeholder: '...*hbar*omega', hints: ['$\\dd\\psi/\\dd r = -(r/b^2)\\,\\psi$, so $r^2\\,\\dd\\psi/\\dd r = -(r^3/b^2)\\,\\psi$.', 'Differentiate again and divide by $r^2$: $\\nabla^2\\psi = \\big(-3/b^2 + r^2/b^4\\big)\\psi$. Then use $\\hbar^2/(mb^4) = m\\omega^2$.'], solution: '$r^2\\psi\' = -(r^3/b^2)\\psi$, and $\\dfrac{\\dd}{\\dd r}\\big(-r^3\\psi/b^2\\big) = -\\dfrac{3r^2}{b^2}\\psi + \\dfrac{r^4}{b^4}\\psi$. Dividing by $r^2$: $\\nabla^2\\psi = \\Big(-\\dfrac{3}{b^2} + \\dfrac{r^2}{b^4}\\Big)\\psi$. Then $-\\dfrac{\\hbar^2}{2m}\\nabla^2\\psi = \\dfrac{3\\hbar^2}{2mb^2}\\psi - \\dfrac{\\hbar^2 r^2}{2mb^4}\\psi$. With $b^2 = \\hbar/m\\omega$, the second term is $-\\tfrac12 m\\omega^2 r^2\\psi$, which cancels $V\\psi$ exactly, and the first is $\\tfrac32\\hbar\\omega\\,\\psi$. So $E = \\tfrac32\\hbar\\omega$: one half $\\hbar\\omega$ for each of the three directions.' },
      { id: 'p9', level: 3, type: 'open', tag: 'A potential that still separates', prompt: 'Suppose $V(r, \\theta) = U(r) + \\dfrac{W(\\theta)}{r^2}$, which is not central. Show that $\\psi = R(r)\\,Y(\\theta, \\phi)$ still separates the equation. Which equation contains $W$, and which contains $U$ and $E$?', hints: ['Follow the lecture steps. After multiplying by $r^2$, look at what $r^2 V$ becomes.', 'The term $-(2m/\\hbar^2)\\,W(\\theta)$ depends only on $\\theta$, so it can move to the angle side.'], solution: 'Following the lecture, after multiplying by $-2mr^2/\\hbar^2$ and dividing by $RY$ we get $\\dfrac1R\\dfrac{\\dd}{\\dd r}\\Big(r^2\\dfrac{\\dd R}{\\dd r}\\Big) - \\dfrac{2mr^2}{\\hbar^2}\\big(V - E\\big) + \\dfrac1Y\\Lambda Y = 0$. Now $r^2V = r^2U(r) + W(\\theta)$, so the middle term splits into $-\\dfrac{2mr^2}{\\hbar^2}\\big(U - E\\big)$, which depends only on $r$, and $-\\dfrac{2m}{\\hbar^2}W(\\theta)$, which depends only on $\\theta$. Grouping by variable, $\\dfrac1R\\dfrac{\\dd}{\\dd r}\\Big(r^2\\dfrac{\\dd R}{\\dd r}\\Big) - \\dfrac{2mr^2}{\\hbar^2}(U - E) = -\\dfrac1Y\\Lambda Y + \\dfrac{2m}{\\hbar^2}W(\\theta)$, and both sides equal a constant $\\lambda$. The angular equation $\\Lambda Y - \\dfrac{2m}{\\hbar^2}W\\,Y = -\\lambda Y$ contains $W$ but neither $U$ nor $E$; the radial equation contains $U$ and $E$ but not $W$. The separation works because the $1/r^2$ in front of $W$ is exactly cancelled by the $r^2$ we multiply by, just as it is for the angular part of the Laplacian.' }
    ],
    keyIdeas: [
      'In three dimensions the kinetic energy operator is $-\\frac{\\hbar^2}{2m}\\nabla^2$, and the time-independent equation is $-\\frac{\\hbar^2}{2m}\\nabla^2\\psi + V\\psi = E\\psi$.',
      '$|\\psi|^2$ is a probability per unit volume: $|\\psi|^2\\,\\dd^3 r$ is the probability in a small box, and $\\iiint|\\psi|^2\\,\\dd^3 r = 1$.',
      'A central potential depends only on $r$. In spherical coordinates the Laplacian is a radial part plus $\\Lambda/r^2$, where $\\Lambda$ holds every angle derivative.',
      'The product $\\psi = R(r)\\,Y(\\theta, \\phi)$ splits the equation into a radial equation and the angular equation $\\Lambda Y = -l(l+1)Y$, which contains neither $V$ nor $E$.',
      'A separated state is normalized by normalizing its parts: $\\int_0^\\infty |R|^2 r^2\\,\\dd r = 1$ and $\\int |Y|^2\\,\\dd\\Omega = 1$.'
    ],
    equations: [
      { label: 'The Schrödinger equation in 3D', tex: '-\\frac{\\hbar^2}{2m}\\nabla^2\\psi + V(\\vb r)\\,\\psi = E\\,\\psi' },
      { label: 'Laplacian, spherical coordinates', tex: '\\nabla^2 = \\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{}{r}\\Big) + \\frac{1}{r^2}\\Lambda' },
      { label: 'The angular operator', tex: '\\Lambda = \\frac{1}{\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\pdv{}{\\theta}\\Big) + \\frac{1}{\\sin^2\\theta}\\pdv{^2}{\\phi^2}' },
      { label: 'Angular equation', tex: '\\Lambda Y = -l(l+1)\\,Y' },
      { label: 'Radial equation', tex: '\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) - \\frac{2mr^2}{\\hbar^2}\\big(V - E\\big)R = l(l+1)\\,R' },
      { label: 'Volume element', tex: '\\dd^3 r = r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi = r^2\\,\\dd r\\,\\dd\\Omega' }
    ],
    terms: [
      { term: 'Central potential', def: 'A potential $V(r)$ that depends only on the distance from a fixed center, so it is unchanged by any rotation about that center.' },
      { term: 'Probability density (3D)', def: '$|\\psi(\\vb r)|^2$, the probability per unit volume; $|\\psi|^2\\,\\dd^3 r$ is the probability of finding the particle in a small box.' },
      { term: 'Angular operator $\\Lambda$', def: 'The part of $r^2\\nabla^2$ that holds every derivative with respect to $\\theta$ and $\\phi$. It contains no $r$.' },
      { term: 'Separation constant', def: 'The constant that two sides depending on different variables must both equal after separating. For the angular equation it is written $l(l+1)$.' },
      { term: 'Solid angle', def: 'A patch of directions, measured by $\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$. All directions together make $4\\pi$.' },
      { term: 'Radial equation', def: 'The equation for $R(r)$ left after separation. It holds the potential, the energy, and the number $l$.' }
    ],
    further: ['Lesson 4.2 separates the angular equation once more and finds why $m$ is an integer; Lesson 4.4 returns to the radial equation.']
  });

  // =====================================================================================
  // 4.2  The azimuthal part: why m is an integer
  // =====================================================================================
  QM.lesson({
    id: 'q4l2',
    title: 'The azimuthal part: why m is an integer',
    hook: 'Going once around the axis must bring the wave function back to itself.',
    objectives: [
      'Separate the angular equation into an equation for $\\Theta(\\theta)$ and an equation for $\\Phi(\\phi)$, showing each step.',
      'Solve $\\Phi\'\' = -m^2\\Phi$ and use single-valuedness to show that $m$ must be an integer.',
      'Derive $\\hat L_z = -i\\hbar\\,\\partial/\\partial\\phi$ from $L_z = xp_y - yp_x$, and show that $e^{im\\phi}$ has $L_z = m\\hbar$.',
      'Find the probabilities of each $L_z$ for an azimuthal function written with sines and cosines.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.2', title: 'The azimuthal part: why m is an integer', sub: 'Going once around the axis must bring the wave function back to itself' },
        say: ['Last lesson, the Schrödinger equation for a central potential split into a radial equation and an angular equation.', 'Now we split the angular equation once more, and a simple requirement about going around the z axis forces a whole number to appear.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Separate the two angles, $\\theta$ and $\\phi$', 'Solve the equation for $\\phi$', 'Once around the axis: why $m$ is an integer', 'Angular momentum about the $z$ axis', 'Measuring it on sines and cosines'] },
        say: ['Here is the plan.', 'First we separate the two angles, theta and phi.', 'Then we solve the simpler of the two equations, the one for phi.', 'Next, the requirement that brings in whole numbers.', 'Then we find the operator for angular momentum about the z axis, and see that m measures it.', 'Finally, what a measurement gives for sines and cosines.'],
        hold: 1
      },
      {
        section: 'Two angles',
        show: {
          type: 'eq', title: 'Recall the angular equation',
          lines: [
            { tex: '\\Lambda Y = -l(l+1)\\,Y', note: 'from Lesson 4.1', at: 1, box: true },
            { tex: '\\frac{1}{\\sin\\theta}\\pdv{}{\\theta}\\Big(\\sin\\theta\\,\\pdv{Y}{\\theta}\\Big) + \\frac{1}{\\sin^2\\theta}\\,\\pdv{^2 Y}{\\phi^2} = -l(l+1)\\,Y', note: 'with $\\Lambda$ written out', at: 2 },
            { tex: 'Y(\\theta, \\phi) = \\Theta(\\theta)\\,\\Phi(\\phi)', note: 'guess a product again: capital theta times capital phi', at: 3, box: true }
          ]
        },
        say: [
          'Recall where we are.',
          'From Lesson 4.1, the angular part of the wave function, Y, obeys the angular equation: lambda Y equals minus l times l plus one, times Y.',
          'Written out, lambda has a theta part and a phi part, and the phi part carries one over sine squared theta in front.',
          'We separate again. Guess that Y is a function of theta alone, called capital theta, times a function of phi alone, called capital phi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Substitute and sort', size: 'sm',
          lines: [
            { tex: '\\frac{\\Phi}{\\sin\\theta}\\dv{}{\\theta}\\Big(\\sin\\theta\\,\\dv{\\Theta}{\\theta}\\Big) + \\frac{\\Theta}{\\sin^2\\theta}\\,\\dv{^2\\Phi}{\\phi^2} = -l(l+1)\\,\\Theta\\,\\Phi', note: '$\\Phi$ passes through the $\\theta$ derivatives; $\\Theta$ through the $\\phi$ ones', at: 0 },
            { tex: '\\frac{\\sin\\theta}{\\Theta}\\dv{}{\\theta}\\Big(\\sin\\theta\\,\\dv{\\Theta}{\\theta}\\Big) + \\frac{1}{\\Phi}\\,\\dv{^2\\Phi}{\\phi^2} = -l(l+1)\\sin^2\\theta', note: 'multiply by $\\sin^2\\theta$, divide by $\\Theta\\,\\Phi$', at: 1 },
            { tex: '\\underbrace{\\teal{\\frac{\\sin\\theta}{\\Theta}\\dv{}{\\theta}\\Big(\\sin\\theta\\,\\dv{\\Theta}{\\theta}\\Big) + l(l+1)\\sin^2\\theta}}_{\\text{only } \\theta} = \\underbrace{\\coral{-\\frac{1}{\\Phi}\\,\\dv{^2\\Phi}{\\phi^2}}}_{\\text{only } \\phi}', note: 'regroup', at: 2 },
            { tex: '-\\frac{1}{\\Phi}\\,\\dv{^2\\Phi}{\\phi^2} = m^2 \\quad\\Longrightarrow\\quad \\dv{^2\\Phi}{\\phi^2} = -m^2\\,\\Phi', note: 'both sides equal one constant, named $m^2$', at: 3, box: true }
          ]
        },
        say: [
          'Substitute the product. Capital phi passes straight through the theta derivatives, and capital theta through the phi derivative.',
          'Multiply every term by sine squared theta, then divide by capital theta times capital phi. Each function now appears only divided into its own derivatives.',
          'Move the l term to the left and the phi term to the right. The left side, in teal, depends only on theta. The right side, in coral, depends only on phi.',
          'By the argument of Lesson 4.1, both sides equal one constant, which we call m squared. The right side gives the equation for phi.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Solving the equation for $\\phi$',
          lines: [
            { tex: '\\dv{^2\\Phi}{\\phi^2} = -m^2\\,\\Phi', note: 'the oscillation equation of Lesson M4.2, with the angle $\\phi$ in place of time', at: 1 },
            { tex: '\\dv{^2}{\\phi^2}\\,e^{im\\phi} = (im)^2\\,e^{im\\phi} = -m^2\\,e^{im\\phi}', note: 'each derivative brings down $im$', at: 2 },
            { tex: '\\Phi_m(\\phi) = e^{im\\phi}, \\qquad m \\text{ positive, negative, or zero}', note: '$e^{-im\\phi}$ is the same form with $m \\to -m$', at: 3, box: true },
          ]
        },
        say: [
          'This is an equation we know well.',
          'It is the oscillation equation of Lesson M4.2, with the angle phi playing the role of time.',
          'Try e to the i m phi. Each derivative brings down a factor of i m, so two derivatives give i m, squared, which is minus m squared. It works.',
          'The other solution, e to the minus i m phi, is the same form with m replaced by minus m. So we keep one form and let m be positive, negative, or zero.'
        ]
      },
      {
        section: 'Once around the axis',
        show: {
          type: 'canvas', title: 'Once around the axis',
          draw(g, s) {
            const c = g.c, pr = proj(-0.6, 0.45, 420, 440, 205), a0 = g.alpha(s, 0, 0.7);
            const rho = 1.15, z0 = 0.3;
            const zb = pr(0, 0, -1.05), zt = pr(0, 0, 1.45);
            g.arrow(zb[0], zb[1], zt[0], zt[1], { color: c.fg3, width: 1.8, head: 11, alpha: a0 });
            g.text('z', zt[0] + 14, zt[1] + 4, { font: 'mono', size: 20, color: c.fg2, alpha: a0 });
            curve3(g, pr, u => [rho * Math.cos(TAU * u), rho * Math.sin(TAU * u), z0], 140, { color: c.axis, width: 2, alpha: a0 });
            line3(g, pr, [0, 0, z0], [rho, 0, z0], { color: c.fg3, width: 1.5, alpha: a0 });
            const s0 = pr(rho, 0, z0);
            g.text('φ = 0', s0[0] + 18, s0[1] + 30, { font: 'mono', size: 18, color: c.fg3, alpha: a0 });
            const t1 = since(s, 1), f = s.cue >= 2 ? 1 : t1 < 0 ? 0 : g.U.easeInOut((t1 - 0.4) / 5.2), ph = TAU * f;
            if (ph > 0.01) curve3(g, pr, u => [rho * Math.cos(ph * u), rho * Math.sin(ph * u), z0], Math.max(4, Math.round(120 * f)), { color: c.teal, width: 4, alpha: a0 });
            const q = pr(rho * Math.cos(ph), rho * Math.sin(ph), z0), cz = pr(0, 0, z0);
            g.line(cz[0], cz[1], q[0], q[1], { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            g.dot(q[0], q[1], { r: 10, color: c.purple, alpha: a0 });
            const k = Math.round(ph / PI * 100) / 100;
            g.text('φ = ' + (k === 0 ? '0' : k === 1 ? 'π' : k === 2 ? '2π' : k.toFixed(2) + 'π'), q[0] + 18, q[1] - 28, { font: 'mono', size: 20, color: c.teal, alpha: s.cue >= 1 ? a0 : 0 });
            const done = g.clamp((f - 0.98) / 0.02, 0, 1);
            if (done > 0) {
              g.circle(s0[0], s0[1], 18, { color: c.gold, width: 3, alpha: done });
              g.md('same', 'back at the starting point', 420, 660, { size: 22, color: c.gold, alpha: done });
            }
            g.tex('sv', '\\Phi(\\phi + 2\\pi) = \\Phi(\\phi)', 960, 330, { size: 40, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('sv2', 'the same point must get the same value', 960, 392, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('sv3', '**single-valued**: one value at each point in space', 960, 480, { size: 24, color: c.fg, width: 420, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Now the physical requirement. Fix the distance and the polar angle, and walk once around the z axis.',
          'As you go, phi climbs from zero to two pi. But when it reaches two pi, you are back at exactly the point where you started.',
          'A wave function has one value at each point in space. So capital phi must take the same value at phi and at phi plus two pi.',
          'This requirement is called single-valuedness. Like the walls of the square well in Lesson 2.4, it decides which solutions are allowed.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The condition forces whole numbers',
          lines: [
            { tex: 'e^{im(\\phi + 2\\pi)} = e^{im\\phi}', note: 'single-valuedness', at: 1 },
            { tex: 'e^{im\\phi}\\,e^{2\\pi i m} = e^{im\\phi} \\quad\\Longrightarrow\\quad e^{2\\pi i m} = 1', note: 'split the exponential; divide by $e^{im\\phi}$, which is never zero', at: 2 },
            { tex: 'm = a + ib: \\quad |e^{2\\pi i m}| = e^{-2\\pi b} = 1 \\;\\Longrightarrow\\; b = 0', note: 'so $m$ is real, and $m^2 \\ge 0$', at: 3 },
            { tex: '\\cos 2\\pi m + i\\sin 2\\pi m = 1', note: 'Euler’s formula: cosine 1 and sine 0', at: 4 },
            { tex: 'm = 0,\\ \\pm 1,\\ \\pm 2,\\ \\dots', note: 'only whole multiples of $2\\pi$ do that', at: 5, box: true }
          ]
        },
        say: [
          'Apply the condition to e to the i m phi.',
          'Replacing phi by phi plus two pi must give back the same value.',
          'The exponential of a sum is a product. Divide both sides by e to the i m phi, which is never zero, and we need e to the two pi i m to equal one.',
          'First, m must be real, so the constant m squared is never negative. If m had an imaginary part, the size of e to the two pi i m would not be one.',
          'For real m, Euler’s formula says that the cosine of two pi m must equal one, and the sine of two pi m must equal zero.',
          'Both happen only when two pi m is a whole multiple of two pi. So m must be an integer: zero, plus or minus one, plus or minus two, and so on.'
        ],
        hold: 1
      },
      {
        show: { type: 'sim', title: 'Only whole numbers close up', sim: 'q4aRing', config: { mode: 'single', m: 2 }, cues: { 2: { mTo: 1.5, dur: 2.6, cue: 2 }, 3: { mTo: 1, dur: 2.6, cue: 3 } }, rect: { x: 40, y: 125, w: 1200, h: 545 } },
        say: [
          'Here is e to the i m phi wrapped around the axis, seen from above, with m equal to two. The distance from the gray circle shows its real part, cosine m phi, and the color shows its phase.',
          'Follow the traveler around. Its arrow, on the right, turns twice in one trip, and the wave joins itself smoothly. The plot below shows the trip ending at the value where it began.',
          'Now let m slide to one and a half. The wave comes back out of step with itself, and leaves a jump at the starting line. It would have two values at one point.',
          'Slide on to m equal to one, and the wave closes again. In words: a whole number of wavelengths must fit around the circle.'
        ],
        hold: 1.2,
        ask: { q: 'Which azimuthal function is allowed for a particle moving in three dimensions?', choices: ['$e^{i\\phi/2}$', '$e^{-3i\\phi}$', '$e^{0.4\\,i\\phi}$', '$\\cos(1.5\\,\\phi)$'], answer: 1, explain: 'Only whole-number $m$ returns the same value after $\\phi \\to \\phi + 2\\pi$. $e^{-3i\\phi}$ has $m = -3$, and negative integers are fine. $e^{i\\phi/2}$ comes back as $-e^{i\\phi/2}$, and $e^{0.4i\\phi}$ and $\\cos(1.5\\phi)$ also fail to match after one turn.' }
      },
      {
        section: 'Angular momentum about the z axis',
        show: {
          type: 'canvas', title: 'Angular momentum about the $z$ axis',
          draw(g, s) {
            const c = g.c, ox = 360, oy = 430, R = 170, a0 = g.alpha(s, 0, 0.7);
            g.line(ox - 230, oy, ox + 240, oy, { color: c.axis, width: 1.5, alpha: a0 });
            g.line(ox, oy + 225, ox, oy - 240, { color: c.axis, width: 1.5, alpha: a0 });
            g.text('x', ox + 252, oy + 4, { font: 'mono', size: 20, color: c.fg2, alpha: a0 });
            g.text('y', ox + 12, oy - 238, { font: 'mono', size: 20, color: c.fg2, alpha: a0 });
            g.circle(ox, oy, R, { color: c.grid, width: 1.5, alpha: a0 });
            const al = 0.75 + 0.45 * s.T, px = ox + R * Math.cos(al), py = oy - R * Math.sin(al);
            g.arrow(ox, oy, px, py, { color: c.purple, width: 3.5, head: 14, alpha: a0 });
            g.arrow(px, py, px - 105 * Math.sin(al), py - 105 * Math.cos(al), { color: c.teal, width: 3.5, head: 14, alpha: a0 });
            g.dot(px, py, { r: 9, color: c.fg, alpha: a0 });
            g.tex('rl', '\\vb r', ox + 0.5 * R * Math.cos(al) + 18 * Math.sin(al), oy - 0.5 * R * Math.sin(al) + 18 * Math.cos(al), { size: 28, color: c.purple, alpha: a0 });
            g.tex('pl', '\\vb p', px - 120 * Math.sin(al), py - 120 * Math.cos(al) - 16, { size: 28, color: c.teal, alpha: a0 });
            g.text('seen from above: z points toward you', ox, 665, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a0 });
            g.tex('lz', 'L_z = x\\,p_y - y\\,p_x', 930, 250, { size: 40, alpha: g.alpha(s, 1) });
            g.md('lz2', 'the $z$ component of $\\vb L = \\vb r \\times \\vb p$: positive for counterclockwise motion', 930, 315, { size: 21, color: c.fg2, width: 470, alpha: g.alpha(s, 1) });
            g.tex('lzq', '\\hat L_z = -i\\hbar\\Big(x\\,\\pdv{}{y} - y\\,\\pdv{}{x}\\Big)', 930, 425, { size: 36, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('lzq2', 'with the momentum operators of Lesson 1.9', 930, 488, { size: 21, color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('q', '\\pdv{}{\\phi} = \\;?', 930, 585, { size: 34, color: c.fg, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'What does m mean physically? It has to do with motion around the z axis.',
          'In classical mechanics, the angular momentum is r cross p. Its z component is x times p y, minus y times p x. It is positive when the particle circles counterclockwise seen from above, as this one does.',
          'In quantum mechanics, replace each momentum by its operator from Lesson 1.9: minus i h-bar times a partial derivative.',
          'This looks nothing like phi. So let us work out what a derivative with respect to phi is, in terms of x and y.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A derivative with respect to $\\phi$',
          lines: [
            { tex: '\\pdv{}{\\phi} = \\pdv{x}{\\phi}\\,\\pdv{}{x} + \\pdv{y}{\\phi}\\,\\pdv{}{y} + \\pdv{z}{\\phi}\\,\\pdv{}{z}', note: 'chain rule, with $r$ and $\\theta$ held fixed', at: 0 },
            { tex: '\\pdv{x}{\\phi} = -r\\sin\\theta\\sin\\phi = -y, \\qquad \\pdv{y}{\\phi} = r\\sin\\theta\\cos\\phi = x, \\qquad \\pdv{z}{\\phi} = 0', note: 'differentiate $x$, $y$, $z$ in $\\phi$', at: 1, size: 30 },
            { tex: '\\pdv{}{\\phi} = x\\,\\pdv{}{y} - y\\,\\pdv{}{x}', note: 'exactly the combination inside $\\hat L_z$', at: 2 },
            { tex: '\\hat L_z = -i\\hbar\\,\\pdv{}{\\phi}', at: 3, box: true }
          ]
        },
        say: [
          'Change phi while holding r and theta fixed, so the point moves around the z axis. By the chain rule, a phi derivative is a sum of x, y, and z derivatives, each weighted by how fast that coordinate changes.',
          'From x equals r sine theta cosine phi, the rate of change of x is minus r sine theta sine phi, which is minus y. Likewise the rate for y is x, and z does not change.',
          'So the derivative with respect to phi is x times the y derivative, minus y times the x derivative: exactly the combination inside L z.',
          'Therefore L z is minus i h-bar times the derivative with respect to phi. In words: L z measures how the wave function changes as you turn around the z axis.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: '$e^{im\\phi}$ has a definite $L_z$',
          lines: [
            { tex: '\\hat L_z\\,e^{im\\phi} = -i\\hbar\\,\\pdv{}{\\phi}\\,e^{im\\phi} = -i\\hbar\\,(im)\\,e^{im\\phi}', at: 1 },
            { tex: '= -i^2\\,m\\hbar\\,e^{im\\phi} = m\\hbar\\,e^{im\\phi}', note: '$-i^2 = 1$', at: 2 },
            { tex: 'L_z = m\\hbar, \\qquad m = 0,\\ \\pm 1,\\ \\pm 2,\\ \\dots', at: 3, box: true }
          ]
        },
        say: [
          'Now let L z act on our solutions.',
          'The phi derivative of e to the i m phi brings down i m. Multiply by minus i h-bar.',
          'Minus i times i is plus one, so the result is m h-bar times the same function. Each e to the i m phi is an eigenfunction of L z, with eigenvalue m h-bar.',
          'In words: angular momentum about the z axis comes only in whole multiples of h-bar. A measurement of L z can give zero, plus or minus h-bar, plus or minus two h-bar, and nothing in between.'
        ],
        hold: 1.5
      },
      {
        show: { type: 'sim', title: 'The sign of $m$ is the direction of flow', sim: 'q4aRing', config: { mode: 'mix', amps: { 2: 1 } }, cues: { 1: { amps: { '-2': 1 } }, 2: { amps: { '-2': 1, 2: 1 } } }, rect: { x: 40, y: 125, w: 1200, h: 545 } },
        say: [
          'What does the sign of m mean? Recall the probability current of Lesson 1.7, the flow of probability. For m equal to plus two, the gold arrows show it flowing counterclockwise around the ring.',
          'For m equal to minus two, it flows clockwise instead. In both cases the density, the purple bulge, is the same all the way around.',
          'Add equal amounts of the two, and you get cosine of two phi. The flows cancel and nothing circulates. The density now has four bright lobes and four dark gaps.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Measuring $L_z$ when $\\Phi$ is a cosine', size: 'sm',
          lines: [
            { tex: '\\Phi(\\phi) = \\frac{1}{\\sqrt\\pi}\\,\\cos 2\\phi', note: 'normalized: $\\int_0^{2\\pi}\\cos^2 2\\phi\\,\\dd\\phi = \\pi$', at: 1 },
            { tex: '= \\frac{1}{\\sqrt\\pi}\\cdot\\frac{e^{2i\\phi} + e^{-2i\\phi}}{2} = \\frac{1}{\\sqrt2}\\,\\frac{e^{2i\\phi}}{\\sqrt{2\\pi}} + \\frac{1}{\\sqrt2}\\,\\frac{e^{-2i\\phi}}{\\sqrt{2\\pi}}', note: 'each $e^{im\\phi}/\\sqrt{2\\pi}$ is normalized', at: 2 },
            { tex: 'P(L_z = +2\\hbar) = \\Big|\\tfrac{1}{\\sqrt2}\\Big|^2 = \\tfrac12, \\qquad P(L_z = -2\\hbar) = \\tfrac12', note: 'the rule of Lesson 3.6', at: 3, box: true },
            { tex: '\\expval{L_z} = \\tfrac12\\,(+2\\hbar) + \\tfrac12\\,(-2\\hbar) = 0', at: 4 }
          ]
        },
        say: [
          'Real functions like this cosine are not eigenfunctions of L z. So what does a measurement give?',
          'Start with cosine two phi, scaled so that its squared size integrates to one around the circle. That takes a factor of one over root pi.',
          'Rewrite the cosine with Euler’s formula, Lesson M1.3. Each exponential divided by root two pi is normalized, so the cosine holds equal parts of m equals two and m equals minus two.',
          'Different values of m are orthogonal, so by the rule of Lesson 3.6 the probabilities are the squared sizes of the coefficients: one half for plus two h-bar, and one half for minus two h-bar.',
          'The average is zero, matching the absence of flow. But each single measurement gives plus or minus two h-bar, never zero.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Separating $Y = \\Theta(\\theta)\\,\\Phi(\\phi)$ gives $\\Phi\'\' = -m^2\\Phi$, solved by $e^{im\\phi}$.',
            '$\\phi$ and $\\phi + 2\\pi$ are the same point, so $e^{2\\pi i m} = 1$ and $m$ is an integer.',
            '$\\hat L_z = -i\\hbar\\,\\partial/\\partial\\phi$, and $e^{im\\phi}$ has $L_z = m\\hbar$. The sign of $m$ is the direction of flow.',
            'A cosine or sine of $m\\phi$ mixes $+m$ and $-m$: a measurement gives $\\pm m\\hbar$, with the squared coefficients as probabilities.'
          ]
        },
        say: [
          'To recap.',
          'Separating the two angles gives an equation for phi, whose solutions are e to the i m phi.',
          'Going once around the axis must bring the wave function back to itself, so m is an integer.',
          'The operator for angular momentum about the z axis is minus i h-bar times the phi derivative, and e to the i m phi has the definite value m h-bar.',
          'Sines and cosines mix plus m and minus m. Next lesson, the equation for theta, where a second whole number, l, appears, and with it the spherical harmonics.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4aRing', title: 'Once around the axis',
        config: { mode: 'single', m: 1.5 },
        intro: 'The ring is a circle around the $z$ axis, seen from above. With **One value of $m$**, the wave $e^{im\\phi}$ is wrapped around it: the distance from the gray circle is $\\cos m\\phi$ and the color is the phase. With **A mixture**, you choose how much of each $m$ from $-2$ to $2$ to include; the bulge is $|\\Phi|^2$, the gold arrows are the probability current, and the bars give the probability of each $L_z = m\\hbar$.',
        tasks: [
          'With one value of $m$, start at $m = 1.5$. Predict the size of the jump, $|e^{2\\pi i m} - 1| = 2|\\sin \\pi m|$, before you read it. Then slide $m$ slowly from 1.5 to 2 and watch the jump close.',
          'Set $m = 0.5$. How many times does the traveler’s arrow turn in one trip, and why does the wave come back with the opposite sign? Compare with $m = -0.5$.',
          'Switch to **A mixture** and press **cos 2φ**. Predict the bars and the average $\\langle L_z\\rangle$ before you look. Then lower the amount of $m = -2$ to 0.5, keeping $m = 2$ at 1, and predict which way the net flow goes.',
          'Press **1 + 2cos φ**. Predict the three probabilities from the worked example of this lesson, then check them. Where around the ring is the density zero?',
          'Press **cos φ**, then turn up the extra phase on the $m > 0$ terms. Watch the two lobes. By how much do they turn when the extra phase is $90^\\circ$? Explain with $e^{-i\\phi} + e^{i\\alpha}e^{i\\phi} = 2e^{i\\alpha/2}\\cos(\\phi + \\alpha/2)$.'
        ]
      }
    ],
    examples: [
      {
        title: 'A three-lobed ring',
        prompt: 'A particle has azimuthal wave function $\\Phi(\\phi) = A\\,(1 + 2\\cos\\phi)$. Normalize it, find the probabilities of each value of $L_z$, the average $\\langle L_z\\rangle$, and the spread $\\sigma_{L_z}$.',
        steps: [
          '**Rewrite with Euler.** $2\\cos\\phi = e^{i\\phi} + e^{-i\\phi}$, so $\\Phi = A\\big(1 + e^{i\\phi} + e^{-i\\phi}\\big)$: three values of $m$, namely $0$, $1$, and $-1$.',
          '**Normalize.** In $|\\Phi|^2$ the cross terms are $e^{ik\\phi}$ with $k \\ne 0$, and $\\int_0^{2\\pi}e^{ik\\phi}\\dd\\phi = 0$. Only the three squared terms survive: $\\int_0^{2\\pi}|\\Phi|^2\\dd\\phi = A^2(2\\pi + 2\\pi + 2\\pi) = 6\\pi A^2 = 1$, so $A = 1/\\sqrt{6\\pi}$.',
          '**In normalized pieces.** $\\Phi = \\dfrac{1}{\\sqrt3}\\Big(\\dfrac{e^{0}}{\\sqrt{2\\pi}} + \\dfrac{e^{i\\phi}}{\\sqrt{2\\pi}} + \\dfrac{e^{-i\\phi}}{\\sqrt{2\\pi}}\\Big)$, since $A\\sqrt{2\\pi} = \\sqrt{2\\pi/6\\pi} = 1/\\sqrt3$.',
          '**Probabilities.** Each coefficient is $1/\\sqrt3$, so $P(L_z = -\\hbar) = P(0) = P(+\\hbar) = \\tfrac13$.',
          '**Average.** $\\langle L_z\\rangle = \\tfrac13(-\\hbar) + \\tfrac13(0) + \\tfrac13(\\hbar) = 0$.',
          '**Spread.** $\\langle L_z^2\\rangle = \\tfrac13\\hbar^2 + 0 + \\tfrac13\\hbar^2 = \\tfrac23\\hbar^2$, so $\\sigma_{L_z} = \\sqrt{\\tfrac23}\\,\\hbar \\approx 0.82\\hbar$.',
          '**Check the shape.** $|\\Phi|^2 = (1 + 2\\cos\\phi)^2/6\\pi$ vanishes where $\\cos\\phi = -\\tfrac12$, at $\\phi = 120^\\circ$ and $240^\\circ$. The particle avoids two directions entirely, yet it has no definite $L_z$.'
        ],
        takeaway: 'Rewrite sines and cosines as exponentials. The coefficients of the normalized pieces $e^{im\\phi}/\\sqrt{2\\pi}$ give the $L_z$ probabilities, because different $m$ are orthogonal around the circle.'
      },
      {
        title: 'Two ways to find $L_z$',
        prompt: 'Show that $\\psi = (x + iy)\\,e^{-r^2/b^2}$ has a definite $L_z$, first in spherical coordinates and then directly from $\\hat L_z = -i\\hbar\\,(x\\,\\partial_y - y\\,\\partial_x)$.',
        steps: [
          '**Convert.** $x + iy = r\\sin\\theta\\,(\\cos\\phi + i\\sin\\phi) = r\\sin\\theta\\,e^{i\\phi}$ by Euler’s formula, and $r^2 = x^2 + y^2 + z^2$ does not involve $\\phi$.',
          '**Spherical route.** $\\psi = r\\sin\\theta\\,e^{-r^2/b^2}\\,e^{i\\phi}$. Only $e^{i\\phi}$ depends on $\\phi$, so $-i\\hbar\\,\\partial\\psi/\\partial\\phi = -i\\hbar\\,(i)\\,\\psi = \\hbar\\,\\psi$.',
          '**Cartesian route: the $y$ derivative.** With $\\partial(r^2)/\\partial y = 2y$: $\\partial_y\\psi = \\big[\\,i - (2y/b^2)(x + iy)\\big]e^{-r^2/b^2}$.',
          '**The $x$ derivative.** $\\partial_x\\psi = \\big[\\,1 - (2x/b^2)(x + iy)\\big]e^{-r^2/b^2}$.',
          '**Combine.** $x\\,\\partial_y\\psi - y\\,\\partial_x\\psi = \\big[\\,ix - y - (2xy/b^2)(x + iy) + (2xy/b^2)(x + iy)\\big]e^{-r^2/b^2} = (ix - y)\\,e^{-r^2/b^2}$.',
          '**Factor.** $ix - y = i(x + iy)$, so $x\\,\\partial_y\\psi - y\\,\\partial_x\\psi = i\\,\\psi$, and $\\hat L_z\\psi = -i\\hbar\\,(i\\psi) = \\hbar\\,\\psi$. Both routes give $m = 1$.',
          '**The pattern.** $(x + iy)^k$ carries $e^{ik\\phi}$ and has $L_z = k\\hbar$; $(x - iy)^k$ gives $-k\\hbar$; anything built from $r$ and $z$ alone has $L_z = 0$.'
        ],
        takeaway: 'A factor $(x \\pm iy)^k$ is the same as $e^{\\pm ik\\phi}$ times a function of $r$ and $\\theta$. The Gaussian factor drops out of $L_z$ because it does not change as you turn about the $z$ axis.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'multi', tag: 'Single-valued?', prompt: 'Which of these functions of $\\phi$ return to the same value after one full turn, $\\phi \\to \\phi + 2\\pi$, and so are allowed? Select all that apply.', choices: ['$e^{3i\\phi}$', '$e^{i\\phi/3}$', '$\\cos 2\\phi$', '$\\sin(\\phi/2)$', '$e^{-i\\phi} + 2e^{4i\\phi}$', '$\\phi$ itself'], answer: [0, 2, 4], hints: ['Write each one with $\\phi + 2\\pi$ in place of $\\phi$, and compare.'], solution: '$e^{3i(\\phi + 2\\pi)} = e^{3i\\phi}e^{6\\pi i} = e^{3i\\phi}$, so it is allowed; so are $\\cos 2\\phi$ and any sum of integer-$m$ exponentials. $e^{i\\phi/3}$ picks up $e^{2\\pi i/3} \\ne 1$, and $\\sin(\\phi/2)$ changes sign. The function $\\phi$ itself would jump from $2\\pi$ back to $0$ at the starting line.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'An eigenvalue', prompt: 'Apply $\\hat L_z = -i\\hbar\\,\\partial/\\partial\\phi$ to $e^{-3i\\phi}$. The result is a number times $\\hbar\\,e^{-3i\\phi}$. Enter that number.', answer: -3, tolAbs: 1e-9, hints: ['The derivative brings down $-3i$.'], solution: '$-i\\hbar\\,\\dfrac{\\dd}{\\dd\\phi}e^{-3i\\phi} = -i\\hbar(-3i)\\,e^{-3i\\phi} = 3i^2\\hbar\\,e^{-3i\\phi} = -3\\hbar\\,e^{-3i\\phi}$. So $L_z = -3\\hbar$: three units, circulating clockwise seen from above.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Normalizing', prompt: 'Find the positive constant $A$ that normalizes $\\Phi(\\phi) = A\\,e^{5i\\phi}$ on $0 \\le \\phi < 2\\pi$, so that $\\int_0^{2\\pi}|\\Phi|^2\\dd\\phi = 1$.', answer: 0.398942, tol: 0.005, hints: ['$|e^{5i\\phi}|^2 = 1$ for every $\\phi$.'], solution: '$\\int_0^{2\\pi}A^2\\,|e^{5i\\phi}|^2\\dd\\phi = 2\\pi A^2 = 1$, so $A = 1/\\sqrt{2\\pi} \\approx 0.399$. The same constant works for every $m$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Which way it flows', prompt: 'Seen from above (from the $+z$ axis), in which state does the probability current flow clockwise around the axis?', choices: ['$e^{-i\\phi}$', '$e^{i\\phi}$', '$\\cos\\phi$', '$\\sin\\phi$'], answer: 0, why: ['Right: $m = -1$, so $L_z = -\\hbar$, and the current flows toward decreasing $\\phi$, which is clockwise seen from above.', 'That is $m = +1$: counterclockwise.', '$\\cos\\phi$ holds equal parts of $m = 1$ and $m = -1$, so the flows cancel.', '$\\sin\\phi$ also holds equal parts of $m = \\pm1$, so nothing circulates.'], hints: ['The sign of $m$ is the direction of flow. Increasing $\\phi$ is counterclockwise seen from above.'], solution: '$e^{-i\\phi}$ has $m = -1$ and $L_z = -\\hbar$. Its current points toward decreasing $\\phi$, clockwise when you look down from $+z$. The real functions $\\cos\\phi$ and $\\sin\\phi$ are standing waves with no net flow.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Probabilities from a sum', prompt: 'A particle has $\\Phi(\\phi) \\propto 3e^{i\\phi} + 4e^{-2i\\phi}$. What is the probability that a measurement of $L_z$ gives $-2\\hbar$?', answer: 0.64, tol: 0.005, hints: ['The two exponentials are orthogonal and have the same normalization, so the probabilities are proportional to $3^2$ and $4^2$.'], solution: 'Normalized, $\\Phi = \\tfrac35\\,\\dfrac{e^{i\\phi}}{\\sqrt{2\\pi}} + \\tfrac45\\,\\dfrac{e^{-2i\\phi}}{\\sqrt{2\\pi}}$, since $3^2 + 4^2 = 25$. So $P(-2\\hbar) = \\tfrac{16}{25} = 0.64$ and $P(+\\hbar) = \\tfrac{9}{25} = 0.36$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'An average', prompt: 'For the same state, $\\Phi \\propto 3e^{i\\phi} + 4e^{-2i\\phi}$, find $\\langle L_z\\rangle$ in units of $\\hbar$.', answer: -0.92, tol: 0.005, hints: ['$\\langle L_z\\rangle = \\sum_m P(m)\\,m\\hbar$.'], solution: '$\\langle L_z\\rangle = \\tfrac{9}{25}(1) + \\tfrac{16}{25}(-2) = \\dfrac{9 - 32}{25} = -0.92$, in units of $\\hbar$. The average is not one of the allowed values: each measurement gives $\\hbar$ or $-2\\hbar$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A product of sines and cosines', prompt: 'A particle has $\\Phi(\\phi) \\propto \\sin\\phi\\,(1 + \\cos\\phi)$. What is the probability that a measurement of $L_z$ gives $+\\hbar$?', answer: 0.4, tol: 0.005, hints: ['Multiply out, and use $\\sin\\phi\\cos\\phi = \\tfrac12\\sin 2\\phi$.', 'Write $\\sin k\\phi = \\dfrac{e^{ik\\phi} - e^{-ik\\phi}}{2i}$. The coefficients have size $\\tfrac12$ for $m = \\pm1$ and $\\tfrac14$ for $m = \\pm2$.'], solution: '$\\sin\\phi\\,(1 + \\cos\\phi) = \\sin\\phi + \\tfrac12\\sin 2\\phi = \\dfrac{e^{i\\phi} - e^{-i\\phi}}{2i} + \\dfrac{e^{2i\\phi} - e^{-2i\\phi}}{4i}$. The coefficients have size $\\tfrac12$ for $m = \\pm1$ and $\\tfrac14$ for $m = \\pm2$, so the probabilities are proportional to $\\tfrac14$, $\\tfrac14$, $\\tfrac{1}{16}$, and $\\tfrac{1}{16}$, which add to $\\tfrac58$. So $P(+\\hbar) = \\dfrac{1/4}{5/8} = \\tfrac25 = 0.4$; likewise $P(-\\hbar) = \\tfrac25$, and $P(\\pm2\\hbar) = \\tfrac{1}{10}$ each. Check: $\\tfrac25 + \\tfrac25 + \\tfrac1{10} + \\tfrac1{10} = 1$. There is no $m = 0$ term, so no measurement gives zero, even though $\\langle L_z\\rangle = 0$ for this real function.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A relative phase', prompt: 'A particle has $\\Phi(\\phi) \\propto e^{i\\phi} + e^{i\\pi/3}\\,e^{-i\\phi}$. At what angle $\\phi$ between $0^\\circ$ and $180^\\circ$ is $|\\Phi|^2$ largest? Enter degrees.', answer: 30, tol: 0.01, hints: ['Factor out $e^{i\\phi}$, whose size is one: $|\\Phi|^2 \\propto |1 + e^{i(\\pi/3 - 2\\phi)}|^2$.', '$|1 + e^{i\\alpha}|^2 = 2 + 2\\cos\\alpha$ is largest when $\\alpha$ is a multiple of $2\\pi$.'], solution: '$|\\Phi|^2 \\propto |e^{i\\phi}|^2\\,|1 + e^{i(\\pi/3 - 2\\phi)}|^2 = 2 + 2\\cos(\\pi/3 - 2\\phi)$. This is largest when $2\\phi = \\pi/3$, so $\\phi = \\pi/6 = 30^\\circ$ (and again at $210^\\circ$). The probabilities of $L_z = \\pm\\hbar$ are $\\tfrac12$ each, exactly as for $\\cos\\phi$; the relative phase only turns the two lobes, by $30^\\circ$ here.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Integer and half-integer m together', prompt: 'Show by integrating by parts that $\\int_0^{2\\pi} f^*\\,(\\hat L_z g)\\,\\dd\\phi = \\int_0^{2\\pi}(\\hat L_z f)^*\\,g\\,\\dd\\phi - i\\hbar\\big[f^*g\\big]_0^{2\\pi}$. Explain why the last term vanishes for single-valued $f$ and $g$. Then compute it for $f = e^{i\\phi/2}$ and $g = e^{i\\phi}$, and say what goes wrong if half-integer $m$ were allowed alongside integer $m$.', hints: ['$\\int f^*(-i\\hbar g\')\\dd\\phi = -i\\hbar[f^*g] + i\\hbar\\int (f^*)\'g\\,\\dd\\phi$.', 'Note that $(\\hat L_z f)^* = (-i\\hbar f\')^* = i\\hbar\\,(f^*)\'$.'], solution: 'Integrate by parts: $\\displaystyle\\int_0^{2\\pi} f^*(-i\\hbar\\,g\')\\,\\dd\\phi = -i\\hbar\\big[f^*g\\big]_0^{2\\pi} + i\\hbar\\int_0^{2\\pi}(f^*)\'\\,g\\,\\dd\\phi$, and $i\\hbar(f^*)\' = (-i\\hbar f\')^* = (\\hat L_z f)^*$. That is the stated identity. If $f$ and $g$ are single-valued, $f^*(2\\pi)g(2\\pi) = f^*(0)g(0)$ and the boundary term is zero, so $\\hat L_z$ is Hermitian (Lesson 3.4) and its eigenvalues are real. For $f = e^{i\\phi/2}$ and $g = e^{i\\phi}$: $f^*(2\\pi)g(2\\pi) - f^*(0)g(0) = e^{-i\\pi}e^{2\\pi i} - 1 = -2$, so the boundary term is $-i\\hbar(-2) = 2i\\hbar \\neq 0$. So if the allowed wave functions included both integer and half-integer $m$, $\\hat L_z$ would not be Hermitian on them, and it could not be an observable. That is all this calculation shows. If every allowed function had half-integer $m$, each would change sign after a full turn, the two signs would cancel in $f^*g$, and the boundary term would vanish again. Hermiticity rules out mixing the two kinds; it is single-valuedness that picks the integers.' }
    ],
    keyIdeas: [
      'Separating $Y(\\theta, \\phi) = \\Theta(\\theta)\\,\\Phi(\\phi)$ splits the angular equation, with a new constant $m^2$; the azimuthal equation is $\\Phi\'\' = -m^2\\Phi$.',
      'Its solutions are $e^{im\\phi}$. Since $\\phi$ and $\\phi + 2\\pi$ are the same point, single-valuedness requires $e^{2\\pi i m} = 1$, so $m$ is an integer.',
      'The chain rule gives $\\partial/\\partial\\phi = x\\,\\partial_y - y\\,\\partial_x$, so $\\hat L_z = -i\\hbar\\,\\partial/\\partial\\phi$, and $e^{im\\phi}$ has the definite value $L_z = m\\hbar$.',
      'The sign of $m$ is the direction of the probability current around the $z$ axis. Real functions $\\cos m\\phi$ and $\\sin m\\phi$ hold equal parts of $\\pm m$ and do not circulate.',
      'For any $\\Phi$, write it in the orthonormal pieces $e^{im\\phi}/\\sqrt{2\\pi}$; the squared coefficients are the probabilities of $L_z = m\\hbar$.'
    ],
    equations: [
      { label: 'Azimuthal equation', tex: '\\dv{^2\\Phi}{\\phi^2} = -m^2\\,\\Phi, \\qquad \\Phi_m = \\frac{e^{im\\phi}}{\\sqrt{2\\pi}}' },
      { label: 'Single-valuedness', tex: '\\Phi(\\phi + 2\\pi) = \\Phi(\\phi) \\;\\Longrightarrow\\; m = 0, \\pm1, \\pm2, \\dots' },
      { label: 'Angular momentum about z', tex: '\\hat L_z = -i\\hbar\\,\\pdv{}{\\phi} = -i\\hbar\\Big(x\\pdv{}{y} - y\\pdv{}{x}\\Big)' },
      { label: 'Eigenvalues', tex: '\\hat L_z\\,e^{im\\phi} = m\\hbar\\,e^{im\\phi}' }
    ],
    terms: [
      { term: 'Azimuthal angle', def: 'The angle $\\phi$ measured around the $z$ axis, from the $x$ axis; it runs from $0$ to $2\\pi$.' },
      { term: 'Azimuthal equation', def: 'The equation $\\Phi\'\' = -m^2\\Phi$ for the $\\phi$ part of a separated angular function.' },
      { term: 'Single-valuedness', def: 'The requirement that a wave function has one value at each point. Around the $z$ axis it means $\\Phi(\\phi + 2\\pi) = \\Phi(\\phi)$.' },
      { term: 'Magnetic quantum number', def: 'The integer $m$ in $e^{im\\phi}$, the $z$ component of angular momentum in units of $\\hbar$. The name comes from its role in magnetic fields (Lesson 6.6).' },
      { term: '$L_z$', def: 'The $z$ component of angular momentum, $xp_y - yp_x$; as an operator, $-i\\hbar\\,\\partial/\\partial\\phi$.' }
    ],
    further: ['Lesson 4.3 solves the equation for $\\Theta(\\theta)$, where the second whole number $l$ appears. Lessons 4.9 and 4.10 study angular momentum from its algebra alone.']
  });

  // =====================================================================================
  // 4.3  Spherical harmonics
  // =====================================================================================
  const legP = (l, x) => { if (l === 0) return 1; let p0 = 1, p1 = x; for (let k = 1; k < l; k++) { const p2 = ((2 * k + 1) * x * p1 - k * p0) / (k + 1); p0 = p1; p1 = p2; } return p1; };
  QM.lesson({
    id: 'q4l3',
    title: 'Spherical harmonics',
    hook: 'The angular shapes shared by every central potential.',
    objectives: [
      'Rewrite the polar equation with $x = \\cos\\theta$, solve Legendre’s equation by power series, and explain why the series must stop, which forces $l = 0, 1, 2, \\dots$',
      'Build $P_l^m$ from $P_l$ and explain why $|m| \\le l$.',
      'Write the first spherical harmonics, check a normalization on the sphere, and use their orthonormality.',
      'Read $l$ and $m$ as the labels of $L^2 = l(l+1)\\hbar^2$ and $L_z = m\\hbar$, and count the $2l + 1$ states for each $l$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.3', title: 'Spherical harmonics', sub: 'The angular shapes shared by every central potential' },
        say: ['Lesson 4.2 solved the phi part of the angular equation and found a whole number, m.', 'Now we solve the theta part. A second whole number, l, appears, and the two parts together make the spherical harmonics.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The polar equation, with $x = \\cos\\theta$', 'A power series that must stop: why $l$ is a whole number', 'Legendre functions, and why $|m| \\le l$', 'Spherical harmonics: formulas, normalization, and shapes', 'What $l$ and $m$ measure, and how many states each $l$ has'] },
        say: ['Here is the plan.', 'First we rewrite the theta equation using x equals cosine theta.', 'Then we solve it with a power series that must stop, which is why l is a whole number.', 'Next come the Legendre functions, and the reason the size of m can never exceed l.', 'Then we assemble the spherical harmonics, check one normalization, and look at their shapes.', 'Finally we see what l and m measure, and count the states for each l.'],
        hold: 1
      },
      {
        section: 'The polar equation',
        show: {
          type: 'eq', title: 'The polar equation',
          lines: [
            { tex: '\\frac{\\sin\\theta}{\\Theta}\\dv{}{\\theta}\\Big(\\sin\\theta\\,\\dv{\\Theta}{\\theta}\\Big) + l(l+1)\\sin^2\\theta = m^2', note: 'the $\\theta$ side of Lesson 4.2', at: 1 },
            { tex: '\\frac{1}{\\sin\\theta}\\dv{}{\\theta}\\Big(\\sin\\theta\\,\\dv{\\Theta}{\\theta}\\Big) + \\Big[l(l+1) - \\frac{m^2}{\\sin^2\\theta}\\Big]\\Theta = 0', note: 'multiply by $\\Theta/\\sin^2\\theta$; collect', at: 2, box: true }
          ]
        },
        say: [
          'Recall where Lesson 4.2 left the theta equation.',
          'The theta side of the separation equals m squared, where m is the integer we found there.',
          'Multiply through by capital theta over sine squared theta, and collect everything on one side. This is the polar equation.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A better variable: $x = \\cos\\theta$', size: 'sm',
          lines: [
            { tex: 'x = \\cos\\theta, \\qquad \\dv{}{\\theta} = \\dv{x}{\\theta}\\,\\dv{}{x} = -\\sin\\theta\\,\\dv{}{x}', note: 'chain rule; here $x$ is $\\cos\\theta$, not the coordinate $x$', at: 1 },
            { tex: '\\sin\\theta\\,\\dv{\\Theta}{\\theta} = -\\sin^2\\theta\\,\\dv{\\Theta}{x} = -(1 - x^2)\\,\\dv{\\Theta}{x}', note: '$\\sin^2\\theta = 1 - \\cos^2\\theta$', at: 2 },
            { tex: '\\frac{1}{\\sin\\theta}\\dv{}{\\theta}\\Big[-(1 - x^2)\\dv{\\Theta}{x}\\Big] = \\dv{}{x}\\Big[(1 - x^2)\\dv{\\Theta}{x}\\Big]', note: 'use $\\frac{1}{\\sin\\theta}\\dv{}{\\theta} = -\\dv{}{x}$ again', at: 3 },
            { tex: '\\dv{}{x}\\Big[(1 - x^2)\\dv{\\Theta}{x}\\Big] + \\Big[l(l+1) - \\frac{m^2}{1 - x^2}\\Big]\\Theta = 0', note: 'the poles are $x = \\pm 1$', at: 4, box: true }
          ]
        },
        say: [
          'The sines simplify if we measure the angle by its cosine.',
          'Let x equal cosine theta. By the chain rule, a theta derivative is minus sine theta times an x derivative.',
          'So sine theta times the theta derivative becomes minus one minus x squared, times the x derivative.',
          'Dividing a theta derivative by sine theta leaves minus an x derivative. The two minus signs cancel.',
          'The sine squared under m squared becomes one minus x squared too. This is the associated Legendre equation, with the poles at x equals plus and minus one.'
        ]
      },
      {
        section: 'A series that must stop',
        show: {
          type: 'eq', title: 'Legendre’s equation, by power series', size: 'xs',
          lines: [
            { tex: '(1 - x^2)\\,\\Theta\'\' - 2x\\,\\Theta\' + l(l+1)\\,\\Theta = 0', note: '$m = 0$; product rule on $\\big[(1 - x^2)\\Theta\'\\big]\'$', at: 0 },
            { tex: '\\Theta = \\textstyle\\sum_k a_k\\,x^k, \\qquad \\Theta\' = \\textstyle\\sum_k k\\,a_k\\,x^{k-1}, \\qquad \\Theta\'\' = \\textstyle\\sum_k k(k-1)\\,a_k\\,x^{k-2}', note: 'the method of Lesson M4.6', at: 1 },
            { tex: '\\textstyle\\sum_k k(k-1)\\,a_k\\,x^{k-2} \\;-\\; \\textstyle\\sum_k \\big[k(k-1) + 2k - l(l+1)\\big]\\,a_k\\,x^{k} = 0', note: 'substitute; $x^2$ and $x$ raise those powers to $x^k$', at: 2 },
            { tex: '\\textstyle\\sum_k \\Big[(k+2)(k+1)\\,a_{k+2} - \\big(k(k+1) - l(l+1)\\big)\\,a_k\\Big]\\,x^k = 0', note: 'shift $k \\to k + 2$ in the first sum; $k(k-1) + 2k = k(k+1)$', at: 3 },
            { tex: 'a_{k+2} = \\frac{k(k+1) - l(l+1)}{(k+1)(k+2)}\\;a_k', note: 'each power of $x$ cancels on its own', at: 4, box: true },
            { tex: '\\Theta = \\underbrace{a_0 + a_2x^2 + a_4x^4 + \\cdots}_{\\text{even series}} \\;+\\; \\underbrace{a_1x + a_3x^3 + \\cdots}_{\\text{odd series}}', note: 'the recursion steps by two', at: 5 }
          ]
        },
        say: [
          'Take m equal to zero first. Expanding the first term by the product rule gives Legendre’s equation.',
          'Recall the method of Lesson M4.6: assume a power series with unknown coefficients, a sub k, and differentiate it term by term.',
          'Substitute. Multiplying by x squared, or by x, raises the powers, so three of the four sums carry x to the k, and they combine into one.',
          'The first sum still carries x to the k minus two. Shift its counting index by two so that it matches, then collect each power of x.',
          'A power series is zero for every x only if each coefficient is zero. That gives the recursion: each coefficient fixes the one two steps up.',
          'So a sub zero starts an even series and a sub one an odd series, and the two never mix.'
        ]
      },
      {
        show: { type: 'sim', title: 'A series that must stop', sim: 'q4aLegendre', config: { l: 2.3, parity: 'even' }, cues: { 2: { lTo: 3.6, dur: 6, cue: 2 }, 4: { lTo: 4, dur: 2.5, cue: 4 } }, rect: { x: 40, y: 125, w: 1200, h: 545 } },
        say: [
          'What does the recursion do when k is large? The fraction approaches one, so the coefficients shrink only about as fast as one over k. Here are the even coefficients for l equal to two point three.',
          'At the north pole x is one, so the series there is the sum of its coefficients. Terms shrinking like one over k add up like one plus a half plus a third, without limit, as the lower plot shows.',
          'Let l slide upward. As long as the series never stops, the sum at the poles never settles: the wave function would be infinite along the z axis.'
        ]
      },
      {
        say: [
          'The only escape is for the series to stop. If l is a whole number, then when k reaches l the top of the fraction is zero, and every coefficient after that vanishes.',
          'Here l reaches four. The even series stops at x to the fourth, the sum at the pole settles, and the solution is a polynomial, finite at both poles.',
          'For odd l, the odd series stops instead. Either way, the other series never stops, so we leave it out by setting its first coefficient to zero.',
          'In words: the wave function must be finite at the poles, and that forces l to be zero or a positive whole number.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'plot', title: 'The Legendre polynomials', x: [-1, 1], y: [-1.15, 1.15], frame: { x: 150, y: 165, w: 760, h: 430 },
          xticks: [-1, -0.5, 0, 0.5, 1], yticks: [-1, 0, 1], xlabel: 'x = cos θ   (south pole at −1, north pole at +1)',
          curves: [
            { f: x => 1, color: 'purple', at: 1, label: 'P_0', labelX: -0.62, dx: 0, dy: -24, anchor: 'c' },
            { f: x => x, color: 'teal', at: 1, label: 'P_1', labelX: 0.55, dx: 16, dy: 18, anchor: 'w' },
            { f: x => legP(2, x), color: 'coral', at: 2, label: 'P_2', labelX: 0, dx: 14, dy: 28, anchor: 'w' },
            { f: x => legP(3, x), color: 'sky', at: 3, label: 'P_3', labelX: -0.5, dx: 0, dy: -30, anchor: 'c' }
          ],
          points: [{ x: -Math.sqrt(0.6), y: 0, at: 3, color: 'sky' }, { x: 0, y: 0, at: 3, color: 'sky' }, { x: Math.sqrt(0.6), y: 0, at: 3, color: 'sky' }],
          marks: [
            { tex: 'P_2 = \\tfrac12\\,(3x^2 - 1)', x: 1.12, y: 0.62, at: 2, anchor: 'w', size: 28, color: 'coral' },
            { tex: 'P_3 = \\tfrac12\\,(5x^3 - 3x)', x: 1.12, y: 0.02, at: 3, anchor: 'w', size: 28, color: 'sky' },
            { text: '$l$ zeros between the poles', x: 1.12, y: -0.6, at: 3, anchor: 'w', size: 22, color: 'fg2' }
          ]
        },
        say: [
          'The polynomials that survive are the Legendre polynomials, written P sub l. Each is scaled so that it equals one at the north pole.',
          'P zero is one, and P one is x itself, which is cosine theta.',
          'P two is three x squared minus one, over two: the recursion’s one minus three x squared, times minus one half.',
          'P three is five x cubed minus three x, over two. Each P sub l has exactly l zeros between the poles, and on the sphere each zero is a cone where the wave function vanishes.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'When $m$ is not zero',
          lines: [
            { tex: 'P_l^{m}(x) = (-1)^m\\,(1 - x^2)^{m/2}\\,\\dv{^m}{x^m}P_l(x), \\qquad m \\ge 0', note: 'for negative $m$ use $|m|$; the sign is a standard convention', at: 0, box: true },
            { tex: '\\dv{^m}{x^m}P_l = 0 \\quad \\text{when } m > l', note: 'a polynomial of degree $l$ has nothing left after $l$ derivatives', at: 1 },
            { tex: 'l = 0, 1, 2, \\dots, \\qquad m = -l, \\dots, -1, 0, 1, \\dots, l', at: 2, box: true },
            { tex: 'P_1^1 = -\\sin\\theta, \\qquad P_2^1 = -3\\sin\\theta\\cos\\theta, \\qquad P_2^2 = 3\\sin^2\\theta', note: '$(1 - x^2)^{1/2} = \\sin\\theta$', at: 3 }
          ]
        },
        say: [
          'When m is not zero, the finite solutions are built from the Legendre polynomials by differentiating m times. We state this without the derivation, which comes from differentiating Legendre’s equation m times.',
          'Here is the key point. P sub l is a polynomial of degree l. Differentiate it more than l times, and nothing is left. So the size of m can be at most l.',
          'So l is zero or a positive whole number, and for each l, m runs from minus l to plus l in steps of one.',
          'The first few are simple in theta, because the square root of one minus x squared is sine theta.'
        ]
      },
      {
        section: 'Spherical harmonics',
        show: {
          type: 'eq', title: 'The spherical harmonics', size: 'sm',
          lines: [
            { tex: 'Y_l^m(\\theta, \\phi) = N_{lm}\\,P_l^{m}(\\cos\\theta)\\,e^{im\\phi}', note: '$N_{lm}$ makes $\\int |Y_l^m|^2\\,\\dd\\Omega = 1$; for $m < 0$, $Y_l^{m} = (-1)^m\\big(Y_l^{-m}\\big)^*$', at: 0, box: true },
            { tex: 'Y_0^0 = \\frac{1}{\\sqrt{4\\pi}}, \\qquad Y_1^0 = \\sqrt{\\frac{3}{4\\pi}}\\,\\cos\\theta, \\qquad Y_1^{\\pm1} = \\mp\\sqrt{\\frac{3}{8\\pi}}\\,\\sin\\theta\\,e^{\\pm i\\phi}', at: 1 },
            { tex: 'Y_2^0 = \\sqrt{\\frac{5}{16\\pi}}\\big(3\\cos^2\\theta - 1\\big), \\quad Y_2^{\\pm1} = \\mp\\sqrt{\\frac{15}{8\\pi}}\\sin\\theta\\cos\\theta\\,e^{\\pm i\\phi}, \\quad Y_2^{\\pm2} = \\sqrt{\\frac{15}{32\\pi}}\\sin^2\\theta\\,e^{\\pm 2i\\phi}', at: 2, size: 26 }
          ]
        },
        say: [
          'Now put the two angles back together. A spherical harmonic, Y sub l m, is a Legendre function of cosine theta, times e to the i m phi, times a normalizing constant.',
          'For l equal to zero there is one, a constant: the same in every direction. For l equal to one there are three: one with cosine theta, and two with sine theta times e to the plus or minus i phi.',
          'For l equal to two there are five. Their theta parts are the Legendre functions we just met.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Checking one normalization, and orthogonality',
          lines: [
            { tex: '\\int |Y_1^0|^2\\,\\dd\\Omega = \\frac{3}{4\\pi}\\int_0^{2\\pi}\\!\\dd\\phi\\int_0^{\\pi}\\cos^2\\theta\\,\\sin\\theta\\,\\dd\\theta', note: '$\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$', at: 1 },
            { tex: '= \\frac{3}{4\\pi}\\cdot 2\\pi\\int_{-1}^{1} u^2\\,\\dd u', note: '$u = \\cos\\theta$; the minus sign in $\\dd u = -\\sin\\theta\\,\\dd\\theta$ flips the limits', at: 2 },
            { tex: '= \\frac{3}{2}\\cdot\\frac{2}{3} = 1', at: 3 },
            { tex: '\\int Y_l^{m\\,*}\\,Y_{l\'}^{m\'}\\,\\dd\\Omega = \\delta_{ll\'}\\,\\delta_{mm\'}', note: 'different labels integrate to zero', at: 4, box: true }
          ]
        },
        say: [
          'Let us check one normalization by hand: Y one zero.',
          'Its squared size is three over four pi times cosine squared theta. Integrate over the sphere with the solid-angle element, sine theta d theta d phi.',
          'The phi integral gives two pi. For theta, substitute u equals cosine theta; the minus sign in d u flips the limits, so we integrate u squared from minus one to one.',
          'That integral is two thirds, and three halves times two thirds is one. The constant is right.',
          'The spherical harmonics are also orthogonal: two different ones integrate to zero against each other, like the sines of the square well. The Kronecker delta is one when the labels match, and zero otherwise.'
        ]
      },
      {
        section: 'Shapes',
        show: { type: 'sim', title: 'The shapes of the spherical harmonics', sim: 'sphericalHarmonics', config: { l: 1, m: 0, kind: 'real', view: 'surface', yaw: -0.9, rate: 0.28 }, cues: { 1: { l: 2, m: 0 }, 2: { l: 2, m: 1 }, 3: { l: 3, m: 1 } } },
        say: [
          'Here is Y one zero drawn as a surface. In each direction, the distance from the center is the size of Y, and the color is its sign: purple where it is positive, teal where it is negative.',
          'With l equal to two and m equal to zero, the theta part is three cosine squared theta minus one: two lobes along the axis, and a ring of opposite sign around the middle.',
          'With m equal to one we draw the real combination of plus one and minus one, which carries cosine phi. The lobes tilt off the axis, and a vertical plane appears where the function vanishes.',
          'With l equal to three and m equal to one, there are two nodal cones around the z axis and one plane through it. In general: l minus the size of m cones, and the size of m planes.'
        ],
        ask: { q: 'For the real harmonic with $l = 4$ and $m = 2$, how many nodal cones around the $z$ axis and how many nodal planes through it?', choices: ['4 cones, 0 planes', '2 cones, 2 planes', '3 cones, 1 plane', '0 cones, 4 planes'], answer: 1, explain: 'There are $l - |m| = 2$ cones, the zeros of $P_4^2(\\cos\\theta)$ between the poles (at $\\cos\\theta = \\pm 1/\\sqrt7$), and $|m| = 2$ planes from the factor $\\cos 2\\phi$: four nodal surfaces in all, equal to $l$.' }
      },
      {
        section: 'What l and m measure',
        show: {
          type: 'eq', title: 'What the labels measure', size: 'sm',
          lines: [
            { tex: '\\frac{p^2}{2m} = \\frac{p_r^{\\,2}}{2m} + \\frac{L^2}{2mr^2}', note: 'classical: in and out, plus around ($m$ is the mass here)', at: 1 },
            { tex: '-\\frac{\\hbar^2}{2m}\\nabla^2 = -\\frac{\\hbar^2}{2m}\\,\\frac{1}{r^2}\\pdv{}{r}\\Big(r^2\\pdv{}{r}\\Big) + \\frac{-\\hbar^2\\Lambda}{2mr^2}', note: 'quantum: the Laplacian of Lesson 4.1', at: 2 },
            { tex: '\\hat L^2 = -\\hbar^2\\Lambda, \\qquad \\hat L^2\\,Y_l^m = l(l+1)\\,\\hbar^2\\,Y_l^m', note: 'match the two; then use $\\Lambda Y = -l(l+1)Y$', at: 3, box: true },
            { tex: '\\hat L_z\\,Y_l^m = m\\hbar\\,Y_l^m', note: 'Lesson 4.2', at: 4, box: true }
          ]
        },
        say: [
          'What do l and m mean physically? Compare the kinetic energy in classical and in quantum mechanics.',
          'Classically it splits into motion in and out, plus motion around: the squared angular momentum over two m r squared.',
          'In quantum mechanics the Laplacian splits the same way, and minus h-bar squared lambda sits exactly where L squared sits.',
          'So L squared should be minus h-bar squared lambda; a direct calculation from r cross p, which we skip here, confirms it. Then Y sub l m has L squared equal to l times l plus one, h-bar squared.',
          'And from Lesson 4.2, its z component is m h-bar. In words: l fixes the size of the angular momentum, and m fixes its z component.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'How many states for each $l$',
          draw(g, s) {
            const c = g.c, x0 = 660, dx = 66, names = ['s', 'p', 'd', 'f'];
            g.tex('rule', 'm = -l,\\ -l + 1,\\ \\dots,\\ l \\quad\\Longrightarrow\\quad 2l + 1 \\text{ values}', 640, 175, { size: 32, alpha: g.alpha(s, 0) });
            const a0 = g.alpha(s, 0);
            for (let m = -3; m <= 3; m++) g.text(String(m).replace('-', '−'), x0 + m * dx, 610, { font: 'mono', size: 20, color: c.fg3, align: 'center', alpha: a0 });
            g.text('m', x0 + 3 * dx + 56, 610, { font: 'mono', size: 20, color: c.fg3, alpha: a0 });
            for (let l = 0; l <= 3; l++) {
              const y = 290 + l * 82, t1 = since(s, 1), al = s.cue >= 2 ? 1 : t1 < 0 ? 0 : g.ease((t1 - 0.3 - 1.1 * l) / 0.5);
              if (al <= 0) continue;
              g.text('l = ' + l, 240, y, { font: 'mono', size: 22, color: c.fg2, alpha: al });
              for (let m = -l; m <= l; m++) g.dot(x0 + m * dx, y, { r: 11, color: c.purple, alpha: al });
              g.text((2 * l + 1) + (l ? ' states' : ' state'), 980, y, { font: 'mono', size: 22, color: c.fg, alpha: al });
              g.text(names[l], 370, y, { font: 'heading', size: 30, color: c.gold, align: 'center', alpha: al * g.alpha(s, 2) });
            }
          }
        },
        say: [
          'For each l, m takes two l plus one values, from minus l to plus l.',
          'So there is one state with l equal to zero, three with l equal to one, five with l equal to two, and seven with l equal to three.',
          'They are named by letters, s, p, d, and f, for l from zero to three: the orbital letters of chemistry.'
        ],
        ask: { q: 'How many independent angular states have $L^2 = 12\\hbar^2$?', choices: ['$3$', '$4$', '$7$', '$12$'], answer: 2, explain: '$l(l+1) = 12$ gives $l = 3$, and $m$ runs from $-3$ to $3$: seven states. The number 12 is $l(l+1)$, not a count of states.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'With $x = \\cos\\theta$ the polar equation becomes Legendre’s equation. Its power series must stop to stay finite at the poles, which forces $l = 0, 1, 2, \\dots$',
            'The finite solutions are $P_l^m(\\cos\\theta)$, built by differentiating $P_l$, and they exist only for $|m| \\le l$.',
            '$Y_l^m = N_{lm}\\,P_l^m(\\cos\\theta)\\,e^{im\\phi}$ are orthonormal on the sphere.',
            '$L^2 = l(l+1)\\hbar^2$ and $L_z = m\\hbar$. Each $l$ has $2l + 1$ states.'
          ]
        },
        say: [
          'To recap.',
          'The polar equation becomes Legendre’s equation, whose power series must stop to stay finite at the poles. That forces l to be a whole number.',
          'The finite solutions are the Legendre functions, and they exist only when the size of m is at most l.',
          'Together with e to the i m phi they make the spherical harmonics, which are orthonormal on the sphere.',
          'l fixes the squared angular momentum, and m its z component. Next lesson, the radial equation, where l returns as a barrier.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4aLegendre', title: 'A series that must stop',
        config: { l: 2.3, parity: 'even' },
        intro: 'This is Legendre’s equation ($m = 0$) solved by the power series of the lesson, for any value of $l$ you choose. The bars are the coefficients $a_k$ from the recursion. The lower plot adds up the first $N$ coefficients, which is the value of the series at the north pole, $x = 1$; its horizontal axis is logarithmic. On the right is the solution $\\Theta(\\theta)$ from pole to pole.',
        tasks: [
          'With the even series, set $l = 2$. Before you look, use the recursion to predict $a_2$ and $a_4$. Then check the bars, and read the value at the pole. Compare it with $1 - 3x^2$ at $x = 1$.',
          'Slide $l$ from 2 up to 2.2. Predict what happens to the sum at the pole as $N$ grows, then watch the lower plot. Read $k\\,a_k$ in the readouts: what does a constant value of $k\\,a_k$ tell you about how fast the coefficients shrink?',
          'Switch to the odd series. Which values of $l$ between 0 and 5 give a finite solution? Predict them first, then test each with the slider.',
          'Set $l = 4$ with the even series and count the zeros of the solution between the poles. How many nodal cones will $Y_4^0$ have?'
        ]
      },
      {
        sim: 'sphericalHarmonics', title: 'The spherical harmonics in three dimensions',
        config: { l: 2, m: 1, kind: 'real', view: 'surface' },
        intro: 'The surface is drawn at distance $|Y_l^m(\\theta, \\phi)|$ from the center in each direction, scaled to fit. In the real form the color is the sign; in the complex form it is the phase. Drag to turn the figure.',
        tasks: [
          'With the real form and $l = 2$, step $m$ through $0$, $1$, $2$. Before each step, predict the number of nodal cones and nodal planes, then check the readouts.',
          'Switch to the complex form with $l = 3$, $m = 2$. Predict how many times the color runs through the whole phase wheel on one trip around the $z$ axis, then turn the figure and count.',
          'Choose **$|Y|^2$ on a sphere**. Compare the complex and real forms of $l = 1$, $m = 1$. Which density looks the same after any turn about the $z$ axis? Explain with $|e^{i\\phi}| = 1$.',
          'Set $l = 4$, $m = 0$ in the real form. Predict the number of bands of alternating sign from pole to pole, then check.'
        ]
      }
    ],
    examples: [
      {
        title: 'From the recursion to $Y_2^0$',
        prompt: 'Use the recursion to build the $l = 2$ solution of Legendre’s equation. Then normalize $Y_2^0$ on the sphere, find its nodal cones, and check it against the angular equation.',
        steps: [
          '**Start the even series.** For $l = 2$, $l(l+1) = 6$. With $a_0 = 1$ and $a_1 = 0$: $a_2 = \\dfrac{0\\cdot 1 - 6}{1\\cdot 2}\\,a_0 = -3$.',
          '**It stops.** $a_4 = \\dfrac{2\\cdot 3 - 6}{3\\cdot 4}\\,a_2 = 0$, so every later even coefficient is zero, and $\\Theta = 1 - 3x^2$.',
          '**Scale to $P_2$.** At the north pole, $x = 1$, $\\Theta = -2$. Dividing by $-2$ gives $P_2 = \\tfrac12(3x^2 - 1)$, which equals 1 at the pole.',
          '**Build $Y_2^0$.** With $m = 0$ there is no $\\phi$ dependence: $Y_2^0 = N\\,(3\\cos^2\\theta - 1)$.',
          '**Normalize.** With $u = \\cos\\theta$: $N^2\\cdot 2\\pi\\displaystyle\\int_{-1}^{1}(9u^4 - 6u^2 + 1)\\,\\dd u = N^2\\cdot 2\\pi\\Big(\\frac{18}{5} - 4 + 2\\Big) = N^2\\,\\frac{16\\pi}{5} = 1$, so $N = \\sqrt{5/16\\pi} \\approx 0.315$.',
          '**Nodal cones.** $3\\cos^2\\theta - 1 = 0$ at $\\cos\\theta = \\pm 1/\\sqrt3$, so $\\theta \\approx 54.7^\\circ$ and $125.3^\\circ$: two cones, as $l - |m| = 2$ predicts.',
          '**Check with $\\Lambda$.** From Lesson 4.1, $\\Lambda\\cos^2\\theta = 2 - 6\\cos^2\\theta$, and $\\Lambda 1 = 0$. So $\\Lambda(3\\cos^2\\theta - 1) = 6 - 18\\cos^2\\theta = -6\\,(3\\cos^2\\theta - 1)$: the constant is $l(l+1) = 6$.'
        ],
        takeaway: 'The recursion builds $P_l$ for any $l$. Normalize on the sphere with $u = \\cos\\theta$, and check any candidate with $\\Lambda Y = -l(l+1)\\,Y$.'
      },
      {
        title: 'Where a $Y_2^1$ particle points',
        prompt: 'A particle has angular state $Y_2^1$. In which directions is it most likely to be found? What is the probability that its direction lies between $30^\\circ$ and $60^\\circ$ from the $z$ axis, or the mirror band between $120^\\circ$ and $150^\\circ$? Compare with a direction chosen uniformly at random.',
        steps: [
          '**Density.** $|Y_2^1|^2 = \\dfrac{15}{8\\pi}\\sin^2\\theta\\cos^2\\theta$. The factor $|e^{i\\phi}|^2 = 1$, so it does not depend on $\\phi$.',
          '**Where it peaks.** $\\sin^2\\theta\\cos^2\\theta = \\tfrac14\\sin^2 2\\theta$ is largest when $2\\theta = 90^\\circ$, at $\\theta = 45^\\circ$ and $135^\\circ$. It vanishes along the axis and on the equator.',
          '**Set up.** The two bands are mirror images, so take twice the first: $P = 2\\cdot\\dfrac{15}{8\\pi}\\cdot 2\\pi\\displaystyle\\int_{30^\\circ}^{60^\\circ}\\sin^2\\theta\\cos^2\\theta\\,\\sin\\theta\\,\\dd\\theta$.',
          '**Substitute** $u = \\cos\\theta$: $P = \\dfrac{15}{2}\\displaystyle\\int_{1/2}^{\\sqrt3/2}(1 - u^2)\\,u^2\\,\\dd u$.',
          '**Integrate.** $\\displaystyle\\int (u^2 - u^4)\\,\\dd u = \\frac{u^3}{3} - \\frac{u^5}{5}$, which is $0.11908$ at $u = \\sqrt3/2$ and $0.03542$ at $u = 1/2$. The difference is $0.08366$.',
          '**Result.** $P = 7.5 \\times 0.08366 \\approx 0.627$.',
          '**Compare.** A uniform direction lands in the bands with probability equal to their share of the sphere: $2\\cdot\\dfrac{2\\pi(\\cos 30^\\circ - \\cos 60^\\circ)}{4\\pi} = 0.866 - 0.5 = 0.366$. So $Y_2^1$ puts 63 percent of its probability into 37 percent of the directions.'
        ],
        takeaway: 'For $|Y_l^m|^2$ the $\\phi$ integral always gives $2\\pi$. Substitute $u = \\cos\\theta$, and every remaining integral is a polynomial.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A normalization constant', prompt: 'The real $p$ orbital that points along the $x$ axis has angular part $Y = A\\sin\\theta\\cos\\phi$. Find the positive constant $A$ that normalizes it on the sphere.', answer: 0.488603, tol: 0.005, hints: ['$|Y|^2 = A^2\\sin^2\\theta\\cos^2\\phi$, and $\\int_0^{2\\pi}\\cos^2\\phi\\,\\dd\\phi = \\pi$.', 'With $u = \\cos\\theta$: $\\int_0^\\pi \\sin^2\\theta\\,\\sin\\theta\\,\\dd\\theta = \\int_{-1}^{1}(1 - u^2)\\,\\dd u = \\tfrac43$.'], solution: '$A^2\\displaystyle\\int_0^{2\\pi}\\cos^2\\phi\\,\\dd\\phi\\int_0^{\\pi}\\sin^3\\theta\\,\\dd\\theta = A^2\\cdot\\pi\\cdot\\frac43 = 1$, so $A = \\sqrt{3/4\\pi} \\approx 0.489$. This is the same constant as in $Y_1^0 = \\sqrt{3/4\\pi}\\,\\cos\\theta$, as it must be: $\\sin\\theta\\cos\\phi = x/r$ and $\\cos\\theta = z/r$, so the two orbitals have the same shape, pointing along different axes.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Counting', prompt: 'How many independent spherical harmonics have $l = 4$?', answer: 9, tolAbs: 1e-9, hints: ['$m$ runs from $-l$ to $l$ in steps of one.'], solution: '$m = -4, -3, \\dots, 4$: that is $2l + 1 = 9$ functions.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Allowed labels', prompt: 'Which pair $(l, m)$ cannot label a spherical harmonic?', choices: ['$(2, -2)$', '$(3, 0)$', '$(1, 2)$', '$(0, 0)$'], answer: 2, why: ['Allowed: $|m| = 2 \\le l = 2$.', 'Allowed: $m = 0$ works for every $l$.', 'Right: $|m| = 2$ exceeds $l = 1$, and $P_1$ has no second derivative left.', 'Allowed: the constant $Y_0^0$.'], hints: ['$P_l^m$ needs $|m|$ derivatives of a polynomial of degree $l$.'], solution: '$(1, 2)$ is impossible: $P_1(x) = x$, and its second derivative is zero, so there is no $P_1^2$. Every allowed pair has $|m| \\le l$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'The size of L', prompt: 'A particle has $l = 2$. What is the size of its angular momentum, $\\sqrt{\\langle L^2\\rangle}$, in units of $\\hbar$?', answer: 2.44949, tol: 0.005, hints: ['$L^2 = l(l+1)\\hbar^2$.'], solution: '$L^2 = 2\\cdot 3\\,\\hbar^2 = 6\\hbar^2$, so $|L| = \\sqrt6\\,\\hbar \\approx 2.45\\hbar$. This is larger than the largest possible $L_z$, which is $2\\hbar$: the angular momentum can never point exactly along the $z$ axis.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'Building P_4', prompt: 'Use the recursion $a_{k+2} = \\dfrac{k(k+1) - l(l+1)}{(k+1)(k+2)}\\,a_k$ with $l = 4$ and $a_0 = 1$, $a_1 = 0$. Then scale the polynomial so that it equals 1 at $x = 1$. Enter $P_4(x)$ in terms of `x`.', answer: '(35*x^4 - 30*x^2 + 3)/8', vars: { x: [0.05, 0.95] }, placeholder: '(35*x^4 - ...)/8', hints: ['$l(l+1) = 20$, so $a_2 = -10$ and $a_4 = \\tfrac{6 - 20}{12}\\,a_2 = \\tfrac{35}{3}$.', 'The series stops: $a_6 = \\tfrac{20 - 20}{30}\\,a_4 = 0$. At $x = 1$ the polynomial is $1 - 10 + \\tfrac{35}{3} = \\tfrac83$.'], solution: '$a_2 = \\dfrac{0 - 20}{2} = -10$, $a_4 = \\dfrac{6 - 20}{12}(-10) = \\dfrac{35}{3}$, and $a_6 = 0$, so $\\Theta = 1 - 10x^2 + \\tfrac{35}{3}x^4$. At $x = 1$ this is $\\tfrac83$, so $P_4 = \\tfrac38\\Theta = \\dfrac{35x^4 - 30x^2 + 3}{8}$. Check: $P_4(1) = (35 - 30 + 3)/8 = 1$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'An equatorial belt', prompt: 'A particle has angular state $Y_1^1$, with $|Y_1^1|^2 = \\dfrac{3}{8\\pi}\\sin^2\\theta$. Find the probability that its direction lies within $30^\\circ$ of the equator, $60^\\circ \\le \\theta \\le 120^\\circ$.', answer: 0.6875, tol: 0.005, hints: ['With $u = \\cos\\theta$, the belt is $-\\tfrac12 \\le u \\le \\tfrac12$, and $\\sin^2\\theta = 1 - u^2$.'], solution: '$P = \\dfrac{3}{8\\pi}\\cdot 2\\pi\\displaystyle\\int_{-1/2}^{1/2}(1 - u^2)\\,\\dd u = \\frac34\\Big[u - \\frac{u^3}{3}\\Big]_{-1/2}^{1/2} = \\frac34\\Big(1 - \\frac{1}{12}\\Big) = \\frac{11}{16} = 0.6875$. A uniform direction would land in this belt with probability $\\tfrac12$, so $Y_1^1$ crowds toward the equator.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Properties', prompt: 'Which statements about the spherical harmonics are true? Select all that apply.', choices: ['$|Y_l^m|^2$ does not depend on $\\phi$', '$Y_3^1$ vanishes on two cones of constant $\\theta$ between the poles', 'The polar equation depends on the potential $V(r)$', '$Y_2^1$ and $Y_2^{-1}$ are orthogonal', '$|Y_1^{-1}|^2 + |Y_1^0|^2 + |Y_1^1|^2$ is the same in every direction', '$P_l$ has $l + 1$ zeros between the poles'], answer: [0, 1, 3, 4], hints: ['Write each harmonic in the form $N\\,P_l^m(\\cos\\theta)\\,e^{im\\phi}$ and check each statement.'], solution: 'True: the first, since $|e^{im\\phi}| = 1$; the second, since $P_3^1 \\propto \\sin\\theta\\,(5\\cos^2\\theta - 1)$ vanishes at $\\cos\\theta = \\pm1/\\sqrt5$; the fourth, since their $\\phi$ integral is $\\int e^{-i\\phi}e^{-i\\phi}\\dd\\phi$, which is zero over a full turn; and the fifth, since $\\tfrac{3}{8\\pi}\\sin^2\\theta\\cdot 2 + \\tfrac{3}{4\\pi}\\cos^2\\theta = \\tfrac{3}{4\\pi}$. False: the polar equation contains neither $V$ nor $E$, and $P_l$ has exactly $l$ zeros between the poles.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A mixture of l', prompt: 'A particle has angular wave function proportional to $1 + \\sqrt3\\,\\cos\\theta$. Find $\\langle L^2\\rangle$ in units of $\\hbar^2$.', answer: 1, tol: 0.005, hints: ['Write $1 = \\sqrt{4\\pi}\\,Y_0^0$ and $\\cos\\theta = \\sqrt{4\\pi/3}\\,Y_1^0$.', 'The two coefficients turn out equal, so each value of $l$ has probability $\\tfrac12$.'], solution: '$1 + \\sqrt3\\cos\\theta = \\sqrt{4\\pi}\\,Y_0^0 + \\sqrt3\\sqrt{4\\pi/3}\\,Y_1^0 = \\sqrt{4\\pi}\\big(Y_0^0 + Y_1^0\\big)$. The two orthonormal pieces have equal coefficients, so $P(l = 0) = P(l = 1) = \\tfrac12$, and $\\langle L^2\\rangle = \\tfrac12(0) + \\tfrac12(1\\cdot 2)\\hbar^2 = \\hbar^2$. A measurement never gives $\\hbar^2$ itself: it gives $0$ or $2\\hbar^2$.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'Measuring L squared', prompt: 'A particle has angular wave function proportional to $\\cos^2\\theta$. What is the probability that a measurement of $L^2$ gives $6\\hbar^2$?', answer: 0.444444, tol: 0.005, hints: ['Write $\\cos^2\\theta = \\tfrac13 + \\tfrac23 P_2(\\cos\\theta)$, which mixes $l = 0$ and $l = 2$.', 'Use $1 = \\sqrt{4\\pi}\\,Y_0^0$ and $P_2(\\cos\\theta) = \\sqrt{4\\pi/5}\\,Y_2^0$, then square the coefficients.'], solution: '$\\cos^2\\theta = \\tfrac13 + \\tfrac23 P_2 = \\tfrac13\\sqrt{4\\pi}\\,Y_0^0 + \\tfrac23\\sqrt{4\\pi/5}\\,Y_2^0$. The squared coefficients are $\\tfrac{4\\pi}{9}$ and $\\tfrac{16\\pi}{45}$, which add to $\\tfrac{4\\pi}{5}$ (check: $\\int\\cos^4\\theta\\,\\dd\\Omega = \\tfrac{4\\pi}{5}$). So $P(L^2 = 6\\hbar^2) = \\dfrac{16\\pi/45}{4\\pi/5} = \\dfrac49 \\approx 0.444$, and $P(L^2 = 0) = \\tfrac59$. This matches Lesson 4.1, where $\\Lambda\\cos^2\\theta$ was not a multiple of $\\cos^2\\theta$.' }
    ],
    keyIdeas: [
      'With $x = \\cos\\theta$ the polar equation becomes the associated Legendre equation, with the poles at $x = \\pm1$.',
      'For $m = 0$, the power series gives $a_{k+2} = \\frac{k(k+1) - l(l+1)}{(k+1)(k+2)}a_k$. Unless it stops, the coefficients fall only like $1/k$ and the series is infinite at the poles; it stops only for $l = 0, 1, 2, \\dots$, leaving the Legendre polynomial $P_l$.',
      'For $m \\neq 0$, $P_l^m \\propto (1 - x^2)^{|m|/2}\\,\\dd^{|m|}P_l/\\dd x^{|m|}$, which vanishes unless $|m| \\le l$.',
      'The spherical harmonics $Y_l^m = N_{lm}P_l^m(\\cos\\theta)\\,e^{im\\phi}$ are orthonormal on the sphere; real combinations of $\\pm m$ have $l - |m|$ nodal cones and $|m|$ nodal planes.',
      '$\\hat L^2 = -\\hbar^2\\Lambda$, so $Y_l^m$ has $L^2 = l(l+1)\\hbar^2$ and $L_z = m\\hbar$, with $2l + 1$ states for each $l$.'
    ],
    equations: [
      { label: 'Legendre recursion', tex: 'a_{k+2} = \\frac{k(k+1) - l(l+1)}{(k+1)(k+2)}\\,a_k' },
      { label: 'Associated Legendre functions', tex: 'P_l^m(x) = (-1)^m(1 - x^2)^{m/2}\\,\\dv{^m}{x^m}P_l(x)' },
      { label: 'Spherical harmonics', tex: 'Y_l^m = N_{lm}\\,P_l^m(\\cos\\theta)\\,e^{im\\phi}, \\quad |m| \\le l' },
      { label: 'Orthonormality', tex: '\\int Y_l^{m\\,*}\\,Y_{l\'}^{m\'}\\,\\dd\\Omega = \\delta_{ll\'}\\,\\delta_{mm\'}' },
      { label: 'What the labels measure', tex: '\\hat L^2 Y_l^m = l(l+1)\\hbar^2\\,Y_l^m, \\qquad \\hat L_z Y_l^m = m\\hbar\\,Y_l^m' }
    ],
    terms: [
      { term: 'Legendre polynomial', def: 'The polynomial $P_l(x)$ of degree $l$ that solves Legendre’s equation and equals 1 at $x = 1$; $P_0 = 1$, $P_1 = x$, $P_2 = \\tfrac12(3x^2 - 1)$.' },
      { term: 'Associated Legendre function', def: '$P_l^m(\\cos\\theta)$, the $\\theta$ part of a spherical harmonic, built from $P_l$ by $|m|$ derivatives. It has $l - |m|$ zeros between the poles.' },
      { term: 'Spherical harmonic', def: 'A normalized solution $Y_l^m(\\theta, \\phi)$ of the angular equation. Together they form an orthonormal basis for functions on the sphere.' },
      { term: 'Nodal surface', def: 'A surface where a wave function vanishes. A real spherical harmonic has $l - |m|$ nodal cones and $|m|$ nodal planes through the $z$ axis.' },
      { term: 'Orbital letters', def: 'The names s, p, d, f for $l = 0, 1, 2, 3$.' },
      { term: 'Kronecker delta', def: '$\\delta_{ll\'}$ equals 1 when $l = l\'$ and 0 otherwise.' }
    ],
    further: ['Lesson 4.4 turns to the radial equation, where $l$ reappears as a centrifugal barrier. Lessons 4.9 and 4.10 derive $l(l+1)\\hbar^2$ and $m\\hbar$ again from the algebra of angular momentum alone.']
  });

  // =====================================================================================
  // 4.4  The radial equation
  // =====================================================================================
  QM.lesson({
    id: 'q4l4',
    title: 'The radial equation',
    hook: 'u = rR turns the radial problem into a one-dimensional one with a centrifugal barrier.',
    objectives: [
      'Substitute $u = rR$ into the radial equation, showing every derivative, and obtain a one-dimensional Schrödinger equation with $V_{\\text{eff}} = V + \\hbar^2 l(l+1)/2mr^2$.',
      'Explain the centrifugal term as the kinetic energy of motion around the center, using $L^2 = l(l+1)\\hbar^2$.',
      'Show that $u \\propto r^{l+1}$ near the origin, justify $u(0) = 0$, and estimate how the probability near the center scales with $l$.',
      'Use $\\int_0^\\infty |u|^2\\,\\dd r = 1$, and read $|u|^2$ as the probability per unit radius.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.4', title: 'The radial equation', sub: 'One substitution, $u = rR$, turns the radial problem into a one-dimensional one, with a centrifugal barrier' },
        say: ['The angular part of every central-force problem is now solved: the spherical harmonics.', 'Everything that depends on the potential lives in the radial equation. In this lesson one substitution turns it into a one-dimensional problem of the kind you solved in Unit Two.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The radial equation, and a new radial function $u = rR$', 'The substitution, one derivative at a time', 'The effective potential and its centrifugal barrier', 'Where the barrier comes from', 'How every radial function starts at the origin'] },
        say: ['Here is the plan.', 'We start from the radial equation of Lesson 4.1, and define a new radial function, u.', 'Then we substitute it, showing every derivative.', 'The result is a one-dimensional Schrödinger equation with an extra term added to the potential.', 'We see where that term comes from, using classical motion around a center.', 'And we find how every radial function must start out at the origin.'],
        hold: 1
      },
      {
        section: 'From R to u',
        show: {
          type: 'eq', title: 'The radial equation, and a new function',
          lines: [
            { tex: '\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) - \\frac{2mr^2}{\\hbar^2}\\big(V(r) - E\\big)\\,R = l(l+1)\\,R', note: 'Lesson 4.1, with $l$ from Lesson 4.3', at: 1 },
            { tex: '\\int_0^\\infty |R|^2\\,r^2\\,\\dd r = 1', note: 'the $r^2$ comes from the volume element', at: 2 },
            { tex: 'u(r) = r\\,R(r) \\quad\\Longrightarrow\\quad \\int_0^\\infty |u|^2\\,\\dd r = 1', note: '$|u|^2 = r^2\\,|R|^2$', at: 3, box: true }
          ]
        },
        say: [
          'Recall the radial equation from Lesson 4.1.',
          'It holds the potential, the energy, and the number l, which we now know is a whole number. Its first term, with r squared inside a derivative, is awkward.',
          'The radial normalization also carries an r squared, from the volume element.',
          'Both suggest the same move: define u of r equals r times R of r. Then u squared equals r squared R squared, and the normalization becomes the plain integral of u squared from zero to infinity.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Substituting, one derivative at a time',
          lines: [
            { tex: 'R = \\frac{u}{r}, \\qquad \\dv{R}{r} = \\frac{u\'}{r} - \\frac{u}{r^2}', note: 'quotient rule; $u\' = \\dv{u}{r}$', at: 0 },
            { tex: 'r^2\\,\\dv{R}{r} = r\\,u\' - u', note: 'multiply by $r^2$', at: 1 },
            { tex: '\\dv{}{r}\\big(r\\,u\' - u\\big) = \\big(u\' + r\\,u\'\'\\big) - u\'', note: 'product rule on $r\\,u\'$', at: 2 },
            { tex: '\\dv{}{r}\\Big(r^2\\dv{R}{r}\\Big) = r\\,u\'\'', note: 'the $u\'$ terms cancel', at: 3, box: true }
          ]
        },
        say: [
          'Now substitute. Write R as u over r, and differentiate with the quotient rule: u prime over r, minus u over r squared.',
          'Multiply by r squared. The result is r u prime, minus u.',
          'Differentiate once more. The product rule on r u prime gives u prime plus r u double prime, and the derivative of minus u is minus u prime.',
          'The two u prime terms cancel. The awkward first term of the radial equation is simply r times u double prime.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The radial equation for $u$', size: 'sm',
          lines: [
            { tex: 'r\\,u\'\' - \\frac{2mr^2}{\\hbar^2}\\big(V - E\\big)\\,\\frac{u}{r} = l(l+1)\\,\\frac{u}{r}', note: 'substitute $r\\,u\'\'$ and $R = u/r$', at: 0 },
            { tex: 'u\'\' - \\frac{2m}{\\hbar^2}\\big(V - E\\big)\\,u = \\frac{l(l+1)}{r^2}\\,u', note: 'divide every term by $r$', at: 1 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,u\'\' + \\big(V - E\\big)\\,u = -\\frac{\\hbar^2}{2m}\\,\\frac{l(l+1)}{r^2}\\,u', note: 'multiply by $-\\hbar^2/2m$', at: 2 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\dv{^2u}{r^2} + \\Big[V(r) + \\frac{\\hbar^2}{2m}\\,\\frac{l(l+1)}{r^2}\\Big]u = E\\,u', note: 'collect: the radial equation for $u$', at: 3, box: true }
          ]
        },
        say: [
          'Put r u double prime, and R equals u over r, into the radial equation.',
          'Divide every term by r. In the middle term, the r squared cancels both factors of one over r, leaving two m over h-bar squared, times V minus E, times u.',
          'Multiply through by minus h-bar squared over two m, which turns the first term into the familiar kinetic energy form.',
          'Finally, move the l term to the left and the energy term to the right. This is the radial equation for u.'
        ]
      },
      {
        show: { type: 'big', kicker: 'THE KEY RESULT', text: 'The radial equation is a one-dimensional Schrödinger equation.', sub: 'For $u(r)$ on $r > 0$, with the effective potential $\\;V_{\\text{eff}}(r) = V(r) + \\dfrac{\\hbar^2\\,l(l+1)}{2mr^2}$.' },
        say: [
          'Look at what we have. It is exactly the one-dimensional Schrödinger equation of Unit Two, for the function u, with r in place of x.',
          'There are two differences. The coordinate r runs only from zero to infinity, and the potential has an extra term added to it. Together they make the effective potential.',
          'In words: radial motion is a one-dimensional problem, and angular momentum enters only through that extra term.'
        ],
        hold: 1.5
      },
      {
        section: 'The centrifugal barrier',
        show: {
          type: 'plot', title: 'The effective potential for the electron in hydrogen',
          x: [0, 24], y: [-1.1, 0.6], xlabel: 'r, in Bohr radii', ylabel: 'energy, in units of 13.6 eV', xticks: [0, 4, 8, 12, 16, 20, 24], yticks: [-1, -0.5, 0, 0.5],
          frame: { x: 150, y: 175, w: 990, h: 405 },
          curves: [
            { f: x => -2 / x, color: 'purple', at: 1, label: 'l = 0', labelX: 3.4, dy: 16 },
            { f: x => -2 / x + 2 / (x * x), color: 'teal', at: 2, label: 'l = 1', labelX: 2.0, dx: -6, dy: 30, anchor: 'n' },
            { f: x => -2 / x + 6 / (x * x), color: 'coral', at: 2, label: 'l = 2', labelX: 4.3, labelY: 0.02, dx: 0, dy: 0, anchor: 'c' },
            { f: x => -2 / x + 12 / (x * x), color: 'sky', at: 2, label: 'l = 3', labelX: 12, dx: 0, dy: 24, anchor: 'n' }
          ],
          points: [{ x: 2, y: -0.5, at: 3, color: 'gold' }, { x: 6, y: -1 / 6, at: 3, color: 'gold' }, { x: 12, y: -1 / 12, at: 3, color: 'gold' }],
          marks: [{ text: 'bottom of the well at $r = l(l+1)$ Bohr radii', x: 17.2, y: -0.45, at: 3, color: 'gold', size: 22 }, { text: 'centrifugal barrier', x: 6.8, y: 0.42, at: 2, color: 'fg2', size: 22, anchor: 'w' }]
        },
        say: [
          'Here is the effective potential for an electron attracted by a proton, which Lesson 4.6 solves. Energies are in units of thirteen point six electron volts, and distances in Bohr radii, about a twentieth of a nanometer.',
          'For l equal to zero it is just the attraction, falling without limit toward the center.',
          'For l of one or more, the extra term grows like one over r squared and wins near the center. It raises a wall that keeps the particle out. This wall is the centrifugal barrier.',
          'The more angular momentum, the higher the wall, and the farther out and shallower the bottom of the well.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Where the barrier comes from',
          draw(g, s) {
            const c = g.c, A = 235, e = 0.45, B = A * Math.sqrt(1 - e * e), fx = 330 + A * e, fy = 405, ecx = fx - A * e, a0 = g.alpha(s, 0, 0.7);
            const pts = [];
            for (let i = 0; i <= 200; i++) { const t = TAU * i / 200; pts.push([ecx + A * Math.cos(t), fy - B * Math.sin(t)]); }
            g.poly(pts, { color: c.grid, width: 2, close: true, alpha: a0 });
            g.dot(fx, fy, { r: 8, color: c.fg2, alpha: a0 });
            // Kepler motion about the focus: E − e sin E = M, with M growing steadily
            const n = 0.5, M = n * s.T + 1.0;
            let E = M;
            for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
            const px = ecx + A * Math.cos(E), py = fy - B * Math.sin(E), dE = n / (1 - e * Math.cos(E));
            const vx = -A * Math.sin(E) * dE, vy = -B * Math.cos(E) * dE;
            const rx = px - fx, ry = py - fy, rl = Math.hypot(rx, ry), ux = rx / rl, uy = ry / rl;
            const vr = vx * ux + vy * uy, tx = vx - vr * ux, ty = vy - vr * uy, sc = 0.78;
            g.line(fx, fy, px, py, { color: c.fg3, width: 1.5, alpha: a0 });
            if (Math.abs(vr) * sc > 4) g.arrow(px, py, px + vr * ux * sc, py + vr * uy * sc, { color: c.teal, width: 3.5, head: 13, alpha: a0 });
            g.arrow(px, py, px + tx * sc, py + ty * sc, { color: c.coral, width: 3.5, head: 13, alpha: a0 });
            g.dot(px, py, { r: 11, color: c.purple, alpha: a0 });
            g.md('leg', 'teal: along the line to the center · coral: across it', 380, 655, { size: 21, color: c.fg2, alpha: a0 });
            g.tex('k1', 'K = \\tfrac12 m\\,v_r^{\\,2} + \\tfrac12 m\\,v_\\perp^{\\,2}, \\qquad L = m\\,r\\,v_\\perp', 950, 215, { size: 30, alpha: g.alpha(s, 1) });
            g.tex('k2', '\\tfrac12 m\\,v_\\perp^{\\,2} = \\frac{L^2}{2mr^2}', 950, 330, { size: 38, color: c.coral, alpha: g.alpha(s, 2) });
            g.md('k2b', 'fixed $L$: closer means faster around', 950, 400, { size: 21, color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('k3', 'L^2 \\;\\longrightarrow\\; l(l+1)\\,\\hbar^2', 950, 490, { size: 36, color: c.gold, alpha: g.alpha(s, 3) });
            g.md('k4', 'the centrifugal term is the kinetic energy of going around', 950, 575, { size: 23, color: c.fg, width: 420, alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'Classical mechanics makes the same split. Follow an orbit around a center. Its velocity has a part along the line to the center, in teal, and a part across it, in coral.',
          'The kinetic energy is one half m times the sum of their squares. The angular momentum about the center uses only the coral part: L equals m r times it.',
          'So the coral kinetic energy is L squared over two m r squared. With L fixed, coming closer means whirling faster, so this energy climbs steeply near the center.',
          'In quantum mechanics, L squared becomes l times l plus one, times h-bar squared, from Lesson 4.3. That is exactly the centrifugal term.',
          'In words: the centrifugal barrier is the kinetic energy of going around, which grows as the particle comes closer to the center.'
        ],
        hold: 1.2
      },
      {
        section: 'Near the origin',
        show: {
          type: 'eq', title: 'How $u$ starts out',
          lines: [
            { tex: 'r \\to 0: \\qquad u\'\' \\approx \\frac{l(l+1)}{r^2}\\,u', note: 'for $l \\ge 1$ the $1/r^2$ term beats $V$ and $E$, for any $V$ no worse than $1/r$', at: 1 },
            { tex: 'u = r^s: \\qquad s(s - 1)\\,r^{s-2} = l(l+1)\\,r^{s-2}', note: 'try a power of $r$', at: 2 },
            { tex: 's^2 - s - l(l+1) = (s - l - 1)(s + l) = 0', note: 'cancel $r^{s-2}$ and factor', at: 3 },
            { tex: 'u \\propto r^{\\,l+1} \\qquad\\text{or}\\qquad u \\propto r^{-l}', note: 'for $l = 0$: $r$, or a constant', at: 4, box: true }
          ]
        },
        say: [
          'What does u look like very close to the center?',
          'There the centrifugal term, if l is not zero, beats the potential and energy terms, for any potential no worse than one over r. So u double prime is about l times l plus one, times u over r squared.',
          'Try a power of r, r to the s. Two derivatives give s times s minus one, times r to the s minus two.',
          'Cancel the common power. The exponent must solve s squared minus s minus l times l plus one equals zero, which factors neatly.',
          'So u starts either like r to the l plus one, or like r to the minus l. For l equal to zero a closer look, which we skip, gives the same two starts: r, or a constant.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Only one start is allowed',
          lines: [
            { tex: 'l \\ge 1: \\qquad \\int_0 \\big|r^{-l}\\big|^2\\,\\dd r = \\int_0 r^{-2l}\\,\\dd r = \\infty', note: 'cannot be normalized near the origin', at: 0 },
            { tex: 'l = 0: \\qquad u \\to c, \\qquad R = \\frac{u}{r} \\approx \\frac{c}{r}', note: 'this one can be normalized', at: 1 },
            { tex: '\\nabla^2\\,\\frac{1}{r} = -4\\pi\\,\\delta^3(\\vb r)', note: 'zero for $r > 0$; the spike at the origin is quoted from electrostatics', at: 2 },
            { tex: 'u(0) = 0, \\qquad u \\approx C\\,r^{\\,l+1}, \\qquad R \\approx C\\,r^{\\,l}', at: 3, box: true }
          ]
        },
        say: [
          'Which start is allowed? For l of one or more, r to the minus l is so large near the center that the integral of its square diverges. It cannot be normalized.',
          'For l equal to zero, the second start is a constant, so R would behave like one over r near the center. That one can be normalized.',
          'But the Laplacian of one over r, though zero everywhere else, is a three-dimensional delta function at the origin, a fact we quote from electrostatics. Nothing in the equation can cancel that spike, so one over r fails there.',
          'Either way, the boundary condition is u of zero equals zero, and u starts like r to the l plus one.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'plot', title: 'Angular momentum keeps the particle away from the center',
          x: [0, 1], y: [0, 1.05], xlabel: 'r, near the origin', ylabel: 'u(r), scaled', xticks: false, yticks: false,
          frame: { x: 160, y: 175, w: 620, h: 410 },
          curves: [
            { f: x => x, color: 'purple', at: 0, label: 'l = 0', to: 0.85 },
            { f: x => x * x, color: 'teal', at: 0, label: 'l = 1', to: 0.85 },
            { f: x => x * x * x, color: 'coral', at: 0, label: 'l = 2', to: 0.85 },
            { f: x => x * x * x * x, color: 'sky', at: 0, label: 'l = 3', to: 0.85 }
          ],
          marks: [
            { tex: 'u \\propto r^{\\,l+1}', x: 1.2, y: 0.88, at: 0, size: 34, anchor: 'w' },
            { tex: 'P(r < b) \\propto b^{\\,2l+3}', x: 1.2, y: 0.56, at: 1, size: 34, anchor: 'w', color: 'gold' },
            { text: 'an s state can be found at the center; a high-$l$ state almost never', x: 1.2, y: 0.3, at: 2, size: 23, anchor: 'w', width: 340, color: 'fg2' }
          ]
        },
        say: [
          'Here are the first four starts: r, r squared, r cubed, and r to the fourth, for l from zero to three. The higher the angular momentum, the flatter the start.',
          'The probability of being inside a small radius b is the integral of u squared, so it grows like b to the power two l plus three.',
          'In words: angular momentum keeps the particle away from the center. An s state has a real chance of being found right at the center, while a state with large l almost never is.'
        ],
        hold: 1,
        ask: { q: 'In a state with $l = 1$, the probability of finding the particle within a small radius $b$ is $10^{-4}$. Roughly what is it within $b/2$?', choices: ['$5\\times10^{-5}$', '$2.5\\times10^{-5}$', '$3\\times10^{-6}$', '$1.25\\times10^{-5}$'], answer: 2, explain: 'For $l = 1$, $P(r < b) \\propto b^{2l+3} = b^5$. Halving $b$ multiplies the probability by $(1/2)^5 = 1/32$, so it drops to about $3\\times10^{-6}$. The answers $5\\times10^{-5}$ and $1.25\\times10^{-5}$ would be right for $b^1$ and $b^3$.' }
      },
      {
        section: 'Seeing it',
        show: { type: 'sim', title: 'Radial states of a three-dimensional oscillator', sim: 'radial', config: { potential: 'ho', l: 0, count: 4 }, cues: { 1: { l: 1 }, 2: { l: 2 } } },
        say: [
          'Here is the radial equation solved numerically for a three-dimensional oscillator, with u drawn on each level and the effective potential shaded. For l equal to zero the lowest level is one and a half, in units of h-bar omega.',
          'Raise l to one. The centrifugal term, in coral, pushes the wall near the center outward. Every level moves up, the lowest to two and a half, and each u starts more gently.',
          'At l equal to two the lowest level reaches three and a half. More angular momentum means more kinetic energy tied up in going around, at every radius.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'With $u = rR$, the radial equation is $-\\frac{\\hbar^2}{2m}u\'\' + V_{\\text{eff}}\\,u = Eu$ on $r > 0$, normalized by $\\int_0^\\infty |u|^2\\,\\dd r = 1$.',
            '$V_{\\text{eff}} = V + \\hbar^2 l(l+1)/2mr^2$. The centrifugal term is the kinetic energy of going around, $L^2/2mr^2$.',
            'Near the origin $u \\propto r^{l+1}$, so $u(0) = 0$.',
            'The probability inside a small radius $b$ scales as $b^{2l+3}$: angular momentum keeps the particle out of the center.'
          ]
        },
        say: [
          'To recap.',
          'With u equal to r R, the radial equation is a one-dimensional Schrödinger equation on the half-line, and the integral of u squared is one.',
          'The effective potential adds the centrifugal term, the kinetic energy of going around the center.',
          'Near the origin, u vanishes and rises like r to the power l plus one.',
          'So angular momentum keeps the particle away from the center. Next lesson, we put a particle in a ball with hard walls, and solve the radial equation exactly.'
        ]
      }
    ],
    explore: [
      {
        sim: 'radial', title: 'The radial equation',
        config: { potential: 'ho', potentials: ['ho', 'coulomb', 'well'], l: 0, count: 4 },
        intro: 'The radial equation for $u(r)$, solved on a grid with $u(0) = 0$, in natural units $\\hbar = m = 1$. For the **3D oscillator**, energies are in units of $\\hbar\\omega$. For **Coulomb**, distances are in Bohr radii and energies in units of 13.6 eV. For the **spherical well**, the radius is $a = 1$ and energies are in units of $\\hbar^2/2ma^2$. The shaded region is the effective potential, the gold curve is $V(r)$ alone, and the coral curve is the centrifugal term. Select a level to read its numbers.',
        tasks: [
          'With the **3D oscillator** and $l = 0$, the lowest level is $\\tfrac32\\hbar\\omega$. Predict the next three before you look, then check. Repeat for $l = 1$ and $l = 2$, and write one rule that gives every level.',
          'For each $l$ from 0 to 3, predict the near-origin power $p$ in $u \\propto r^p$, then read it from the readouts.',
          'Switch the drawing to $|u|^2$, the probability per unit radius. Compare how close to the center the lowest $l = 0$ and lowest $l = 3$ states reach, and connect it to $b^{2l+3}$.',
          'Switch to **Coulomb**. Watch the coral centrifugal term as you raise $l$ from 0 to 2, and predict where the bottom of the effective well moves. Then compare the lowest energies for $l = 0$ and $l = 1$ with the second energy for $l = 0$. Something surprising happens; Lesson 4.7 explains it.'
        ]
      }
    ],
    examples: [
      {
        title: 'Turning points with angular momentum',
        prompt: 'For the three-dimensional oscillator $V = \\tfrac12 m\\omega^2 r^2$, find the bottom of the effective potential for $l = 1$, and the classical turning points at the energy of the lowest $l = 1$ level, $E = \\tfrac52\\hbar\\omega$. Use the length $b = \\sqrt{\\hbar/m\\omega}$.',
        steps: [
          '**Natural units.** With $x = r/b$: $\\tfrac12 m\\omega^2 r^2 = \\tfrac12\\hbar\\omega\\,x^2$, and $\\dfrac{\\hbar^2 l(l+1)}{2mr^2} = \\tfrac12\\hbar\\omega\\,\\dfrac{l(l+1)}{x^2}$, because $\\hbar^2/(mb^2) = \\hbar\\omega$.',
          '**For $l = 1$.** $V_{\\text{eff}} = \\tfrac12\\hbar\\omega\\,\\big(x^2 + 2/x^2\\big)$.',
          '**The bottom.** $\\dfrac{\\dd}{\\dd x}\\big(x^2 + 2x^{-2}\\big) = 2x - 4x^{-3} = 0$ gives $x^4 = 2$, so $x = 2^{1/4} \\approx 1.19$. There $V_{\\text{eff}} = \\tfrac12\\hbar\\omega\\,(\\sqrt2 + \\sqrt2) = \\sqrt2\\,\\hbar\\omega \\approx 1.41\\,\\hbar\\omega$.',
          '**The level.** $E = \\tfrac52\\hbar\\omega$ (the simulation shows it, and problem 8 derives it) lies $1.09\\,\\hbar\\omega$ above the bottom: the zero-point energy of the radial motion.',
          '**Turning points.** Set $\\tfrac12(x^2 + 2/x^2) = \\tfrac52$ and multiply by $2x^2$: $x^4 - 5x^2 + 2 = 0$. So $x^2 = \\tfrac12\\big(5 \\pm \\sqrt{17}\\big)$, which is $4.56$ or $0.438$, and $x = 2.14$ or $0.662$.',
          '**Interpret.** A classical particle with this energy and this angular momentum would stay between $0.66\\,b$ and $2.14\\,b$: the barrier keeps it from the center, and the spring keeps it from going far. The quantum $u$ leaks a little past both turning points, and vanishes at the center like $r^2$.'
        ],
        takeaway: 'For any $l$, draw $V_{\\text{eff}}$ and treat it as a one-dimensional potential on $r > 0$. Its minimum, its turning points, and its forbidden regions work exactly as in Unit 2.'
      },
      {
        title: 'Reading $l$ from the start of $u$',
        prompt: 'A computer solves the radial equation for some state and prints $u(0.010) = 3.0\\times10^{-7}$, $u(0.020) = 4.8\\times10^{-6}$, and $u(0.040) = 7.6\\times10^{-5}$, with $r$ in nanometers and $u$ normalized. Which $l$ does the state have, and how likely is the particle to be within $0.010$ nm of the center?',
        steps: [
          '**Assume a power.** Near the origin $u \\approx C\\,r^{p}$, with $p = l + 1$.',
          '**Take a ratio.** Doubling $r$ multiplies $u$ by $2^p$: $\\dfrac{u(0.020)}{u(0.010)} = \\dfrac{4.8\\times10^{-6}}{3.0\\times10^{-7}} = 16 = 2^4$.',
          '**Read off $l$.** $p = 4$, so $l = 3$: an f state.',
          '**Check with the third value.** $\\dfrac{u(0.040)}{u(0.020)} = \\dfrac{7.6\\times10^{-5}}{4.8\\times10^{-6}} = 15.8$, close to 16. The small shortfall shows the next term of the series beginning to matter as $r$ grows.',
          '**The constant.** $C = u/r^4 = \\dfrac{3.0\\times10^{-7}}{(0.010)^4} = 30$ in these units.',
          '**Probability near the center.** $P(r < 0.010) \\approx \\displaystyle\\int_0^{0.010} C^2 r^8\\,\\dd r = \\frac{C^2\\,(0.010)^9}{9} = 1.0\\times10^{-16}$. An f state is essentially never found that close to the center.'
        ],
        takeaway: 'Near the origin the ratio of $u$ at radii in the ratio 2 is $2^{l+1}$, so a ratio of two values reads off $l$. Probabilities inside a small radius then follow from $\\int C^2 r^{2l+2}\\,\\dd r$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'The centrifugal energy', prompt: 'Evaluate the centrifugal term $\\hbar^2 l(l+1)/2mr^2$ for an electron with $l = 2$ at $r = 0.10$ nm, in eV. Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511\\times10^6$ eV.', answer: 22.85, units: 'eV', tol: 0.01, hints: ['Write $\\dfrac{\\hbar^2}{2mr^2} = \\dfrac{(\\hbar c)^2}{2\\,(mc^2)\\,r^2}$.'], solution: '$\\dfrac{(\\hbar c)^2}{2\\,(m_ec^2)\\,r^2} = \\dfrac{(197.3)^2}{2\\,(0.511\\times10^6)(0.10)^2}$ eV $= 3.81$ eV, and $l(l+1) = 6$, so the centrifugal term is $22.9$ eV. That is larger than the binding energy of hydrogen, which is why a d electron rarely comes this close to a nucleus.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'The starting power', prompt: 'Near the origin, how do $u(r)$ and $R(r)$ behave for a state with $l = 3$?', choices: ['$u \\propto r^3$ and $R \\propto r^2$', '$u \\propto r^4$ and $R \\propto r^3$', '$u \\propto r^{-3}$ and $R \\propto r^{-4}$', '$u \\propto r$ and $R$ tends to a constant'], answer: 1, why: ['That would be $l = 2$.', 'Right: $u \\propto r^{l+1} = r^4$, and $R = u/r \\propto r^3$.', 'That is the start $r^{-l}$, which cannot be normalized for $l \\ge 1$.', 'That is the $l = 0$ behavior.'], hints: ['$u \\propto r^{l+1}$ and $R = u/r$.'], solution: '$u \\propto r^{l+1} = r^4$ and $R = u/r \\propto r^3$. The wave function vanishes at the center like $r^3$, so an f particle is almost never found near it.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'At the origin', prompt: 'Which statement about the radial functions at the origin is correct?', choices: ['$u(0) = 0$ for every $l$', '$R(0) = 0$ for every $l$', '$u(0) = 0$ only when $V$ is infinite at the origin', '$u(0)$ can take any value, provided $u$ is normalized'], answer: 0, why: ['Right: for $l \\ge 1$ the other start cannot be normalized, and for $l = 0$ it fails the Schrödinger equation at the origin.', 'For $l = 0$, $R(0)$ is finite and usually not zero: s states reach the center.', 'The argument holds for any potential no worse than $1/r$, finite or not.', 'For $l = 0$ a constant $u$ near the origin is normalizable, yet it is still ruled out, because $R \\approx c/r$ does not solve the equation at the origin.'], hints: ['Recall the two possible starts, $r^{l+1}$ and $r^{-l}$, and why the second is rejected.'], solution: 'Near the origin $u$ starts like $r^{l+1}$ or like $r^{-l}$. The second cannot be normalized for $l \\ge 1$; for $l = 0$ it gives $R \\approx c/r$, whose Laplacian is a delta function at the origin, so it does not solve the Schrödinger equation there. Only $r^{l+1}$ survives, and it vanishes at $r = 0$. Note that $R = u/r$ does not have to vanish: for $l = 0$ it tends to a constant.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Normalizing u', prompt: 'A radial function is $u(r) = A\\,r\\,e^{-r^2/2b^2}$. Find the normalization constant from $\\int_0^\\infty |u|^2\\,\\dd r = 1$, and enter the dimensionless number $A^2 b^3$. Use $\\int_0^\\infty x^2 e^{-x^2}\\,\\dd x = \\sqrt\\pi/4$.', answer: 2.25676, tol: 0.005, hints: ['Substitute $x = r/b$: $\\int_0^\\infty r^2 e^{-r^2/b^2}\\,\\dd r = b^3\\int_0^\\infty x^2 e^{-x^2}\\,\\dd x$.'], solution: '$\\int_0^\\infty A^2 r^2 e^{-r^2/b^2}\\,\\dd r = A^2 b^3\\,\\dfrac{\\sqrt\\pi}{4} = 1$, so $A^2b^3 = \\dfrac{4}{\\sqrt\\pi} \\approx 2.257$. This $u$ starts like $r$, as an $l = 0$ state must; it is the ground state of the three-dimensional oscillator.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'The bottom of the well', prompt: 'For the three-dimensional oscillator, $V_{\\text{eff}} = \\tfrac12 m\\omega^2 r^2 + \\dfrac{\\hbar^2 l(l+1)}{2mr^2}$. Find the minimum value of $V_{\\text{eff}}$ for $l \\ge 1$, and enter it in units of $\\hbar\\omega$ in terms of `l`.', answer: 'sqrt(l*(l+1))', vars: { l: [1, 6] }, placeholder: 'sqrt(...)', hints: ['Set the derivative to zero: $m\\omega^2 r = \\hbar^2 l(l+1)/(mr^3)$.', 'At the minimum $r^2 = \\sqrt{l(l+1)}\\,\\hbar/m\\omega$, and the two terms of $V_{\\text{eff}}$ are equal.'], solution: '$\\dv{V_{\\text{eff}}}{r} = m\\omega^2 r - \\dfrac{\\hbar^2 l(l+1)}{mr^3} = 0$ gives $r^4 = \\dfrac{\\hbar^2 l(l+1)}{m^2\\omega^2}$, so $r^2 = \\sqrt{l(l+1)}\\,\\dfrac{\\hbar}{m\\omega}$. Then $\\tfrac12 m\\omega^2 r^2 = \\tfrac12\\hbar\\omega\\sqrt{l(l+1)}$, and the centrifugal term equals the same amount. So $V_{\\text{min}} = \\sqrt{l(l+1)}\\,\\hbar\\omega$. For $l = 1$ this is $\\sqrt2\\,\\hbar\\omega$, as in the worked example.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Scaling near the center', prompt: 'For a state with $l = 2$, the probability of finding the particle within a small radius $b$ is $2.0\\times10^{-6}$. Estimate the probability within $3b$, still small compared with the size of the state.', answer: 0.004374, tol: 0.01, hints: ['$P(r < b) \\propto b^{2l+3}$.'], solution: 'With $l = 2$, $P \\propto b^7$. Tripling the radius multiplies the probability by $3^7 = 2187$, so $P(r < 3b) \\approx 2.0\\times10^{-6}\\times2187 = 4.4\\times10^{-3}$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'A barrier in a nucleus', prompt: 'A neutron with $l = 3$ moves inside a nucleus. How high is the centrifugal barrier at $r = 6.0$ fm, in MeV? Use $\\hbar c = 197.3$ MeV·fm and $m_nc^2 = 939.6$ MeV.', answer: 6.905, units: 'MeV', tol: 0.01, hints: ['$\\dfrac{\\hbar^2 l(l+1)}{2mr^2} = l(l+1)\\,\\dfrac{(\\hbar c)^2}{2\\,(mc^2)\\,r^2}$ with $l(l+1) = 12$.'], solution: '$\\dfrac{(\\hbar c)^2}{2\\,(m_nc^2)\\,r^2} = \\dfrac{(197.3)^2}{2\\,(939.6)(6.0)^2}$ MeV $= 0.575$ MeV, and $l(l+1) = 12$, so the barrier is $6.9$ MeV at that radius. Nuclear energies are millions of times atomic ones because the distances are a hundred thousand times smaller.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'An oscillator state for every l', prompt: 'Show that $u = r^{l+1}e^{-r^2/2b^2}$, with $b^2 = \\hbar/m\\omega$, solves the radial equation for $V = \\tfrac12 m\\omega^2 r^2$, and find its energy. Enter $E/\\hbar\\omega$ in terms of `l`.', answer: 'l + 3/2', vars: { l: [1, 6] }, placeholder: 'l + ...', hints: ['Differentiate twice: $u\'\' = \\Big[\\dfrac{l(l+1)}{r^2} - \\dfrac{2l+3}{b^2} + \\dfrac{r^2}{b^4}\\Big]u$.', 'Use $\\hbar^2/(mb^4) = m\\omega^2$ and $\\hbar^2/(mb^2) = \\hbar\\omega$.'], solution: '$u\' = \\big[(l+1)r^l - r^{l+2}/b^2\\big]e^{-r^2/2b^2}$ and, differentiating again, $u\'\' = \\Big[\\dfrac{l(l+1)}{r^2} - \\dfrac{2l+3}{b^2} + \\dfrac{r^2}{b^4}\\Big]u$. So $-\\dfrac{\\hbar^2}{2m}u\'\' = \\Big[-\\dfrac{\\hbar^2 l(l+1)}{2mr^2} + \\dfrac{(2l+3)\\hbar^2}{2mb^2} - \\tfrac12 m\\omega^2 r^2\\Big]u$. Adding $V_{\\text{eff}}\\,u$ cancels the first and last terms, leaving $\\dfrac{(2l+3)\\hbar^2}{2mb^2}u = \\big(l + \\tfrac32\\big)\\hbar\\omega\\,u$. So $E = \\big(l + \\tfrac32\\big)\\hbar\\omega$: $\\tfrac32$, $\\tfrac52$, $\\tfrac72$ for $l = 0, 1, 2$, matching the simulation. The function has no radial nodes, so it is the lowest state of each $l$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Kinetic energy in two parts', prompt: 'For $\\psi = \\dfrac{u(r)}{r}\\,Y_l^m(\\theta, \\phi)$ with $u$ real, $u(0) = 0$, and $u \\to 0$ at infinity, show that $\\langle T\\rangle = \\dfrac{\\hbar^2}{2m}\\displaystyle\\int_0^\\infty (u\')^2\\,\\dd r + \\int_0^\\infty \\frac{\\hbar^2 l(l+1)}{2mr^2}\\,u^2\\,\\dd r$. Explain why both parts are positive, and what this says about states with larger $l$.', hints: ['The radial equation shows that the kinetic energy acting on $u$ is $-\\frac{\\hbar^2}{2m}u\'\' + \\frac{\\hbar^2 l(l+1)}{2mr^2}u$. So $\\langle T\\rangle = \\int_0^\\infty u\\big[-\\frac{\\hbar^2}{2m}u\'\' + \\frac{\\hbar^2 l(l+1)}{2mr^2}u\\big]\\dd r$.', 'Integrate $-\\int u\\,u\'\'\\,\\dd r$ by parts; the boundary term vanishes at both ends.'], solution: 'With the angular part normalized and $\\int_0^\\infty u^2\\,\\dd r = 1$, the kinetic energy operator acting on $\\psi$ gives, through the radial equation, $\\langle T\\rangle = \\displaystyle\\int_0^\\infty u\\Big[-\\frac{\\hbar^2}{2m}u\'\' + \\frac{\\hbar^2 l(l+1)}{2mr^2}u\\Big]\\dd r$. Integrate the first piece by parts: $-\\displaystyle\\int_0^\\infty u\\,u\'\'\\,\\dd r = -\\big[u\\,u\'\\big]_0^\\infty + \\int_0^\\infty (u\')^2\\,\\dd r$. The boundary term is zero because $u(0) = 0$ and $u \\to 0$ at infinity. This gives the stated result. The first part, the radial kinetic energy, is an integral of a square; the second, the energy of going around, is a positive constant times $u^2/r^2$. So both are positive, and for the same radial shape, raising $l$ raises the kinetic energy by the second term alone. That is why, in any central potential, the lowest level with larger $l$ lies higher.' }
    ],
    keyIdeas: [
      'The substitution $u = rR$ turns the radial equation into $-\\frac{\\hbar^2}{2m}u\'\' + V_{\\text{eff}}\\,u = Eu$ on $r > 0$, normalized by $\\int_0^\\infty|u|^2\\,\\dd r = 1$.',
      '$V_{\\text{eff}} = V + \\hbar^2 l(l+1)/2mr^2$. The added centrifugal term is the quantum version of the classical $L^2/2mr^2$, the kinetic energy of going around.',
      'Near the origin $u \\propto r^{l+1}$: the other start, $r^{-l}$, is either not normalizable ($l \\ge 1$) or fails the equation at the origin ($l = 0$). So $u(0) = 0$.',
      '$|u|^2$ is the probability per unit radius. The probability inside a small radius $b$ scales as $b^{2l+3}$, so higher $l$ keeps the particle away from the center.'
    ],
    equations: [
      { label: 'Radial function', tex: 'u(r) = r\\,R(r), \\qquad \\int_0^\\infty |u|^2\\,\\dd r = 1' },
      { label: 'Radial equation', tex: '-\\frac{\\hbar^2}{2m}\\,u\'\' + \\Big[V + \\frac{\\hbar^2 l(l+1)}{2mr^2}\\Big]u = E\\,u' },
      { label: 'Centrifugal term', tex: '\\frac{L^2}{2mr^2} \\;\\longrightarrow\\; \\frac{\\hbar^2\\,l(l+1)}{2mr^2}' },
      { label: 'Near the origin', tex: 'u \\propto r^{\\,l+1}, \\qquad u(0) = 0' }
    ],
    terms: [
      { term: 'Radial function $u$', def: 'The function $u(r) = rR(r)$. It obeys a one-dimensional Schrödinger equation, and $|u|^2$ is the probability per unit radius.' },
      { term: 'Effective potential', def: '$V_{\\text{eff}}(r) = V(r) + \\hbar^2 l(l+1)/2mr^2$, the potential that $u(r)$ sees.' },
      { term: 'Centrifugal barrier', def: 'The repulsive term $\\hbar^2 l(l+1)/2mr^2$: the kinetic energy of motion around the center at fixed angular momentum.' },
      { term: 'Probability per unit radius', def: '$|u(r)|^2 = r^2|R(r)|^2$: the probability of finding the particle between $r$ and $r + \\dd r$, in any direction, divided by $\\dd r$.' }
    ],
    further: ['Lesson 4.5 solves the radial equation exactly for a particle in a ball with hard walls. Lesson 4.6 solves it for hydrogen.']
  });

  // =====================================================================================
  // 4.5  The infinite spherical well
  // =====================================================================================
  const j0 = x => (Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x);
  const j1 = x => (Math.abs(x) < 1e-4 ? x / 3 : Math.sin(x) / (x * x) - Math.cos(x) / x);
  const j2 = x => (Math.abs(x) < 1e-3 ? x * x / 15 : (3 / (x * x) - 1) * Math.sin(x) / x - 3 * Math.cos(x) / (x * x));
  // the lowest levels of the ball: [zero z_nl of j_l, l, name] (zeros computed by bisection and checked)
  const BALL = [[Math.PI, 0, '1s'], [4.4934, 1, '1p'], [5.7635, 2, '1d'], [2 * Math.PI, 0, '2s'], [6.9879, 3, '1f'], [7.7253, 1, '2p'], [8.1826, 4, '1g']];
  QM.lesson({
    id: 'q4l5',
    title: 'The infinite spherical well',
    hook: 'A particle in a ball: sines for l = 0 and spherical Bessel functions in general.',
    objectives: [
      'Solve the infinite spherical well completely for $l = 0$: the energies $n^2\\pi^2\\hbar^2/2ma^2$ and the normalized wave functions.',
      'Write the solutions for $l > 0$ as spherical Bessel functions $j_l(kr)$, and find the energies from their zeros.',
      'Build and read the level diagram of a ball, including the $2l + 1$ states per level and the interleaving of different $l$.',
      'Fill the levels with particles, and say what this shell model does and does not explain.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.5', title: 'The infinite spherical well', sub: 'A particle in a ball: sines for $l = 0$, and spherical Bessel functions in general' },
        say: ['Now we put the radial equation to work on the simplest central potential of all: a particle trapped inside a ball with hard walls.', 'It is the three-dimensional cousin of the square well of Unit Two, and it is a first model of a neutron in a nucleus and of an electron in a tiny crystal.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The well, and the conditions at the center and at the wall', '$l = 0$, solved completely', 'Any $l$: spherical Bessel functions', 'Energies from zeros, and the level diagram', 'Filling the levels: shells, and their limits'] },
        say: ['Here is the plan.', 'First, the potential, and the two conditions that u must meet.', 'Then we solve the case l equal to zero completely.', 'For other values of l, we meet the spherical Bessel functions.', 'The energies come from their zeros, and we arrange them in a level diagram.', 'Finally we fill the levels with particles, and see what this shell picture does and does not explain.'],
        hold: 1
      },
      {
        section: 'The well',
        show: {
          type: 'canvas', title: 'A particle in a ball',
          draw(g, s) {
            const c = g.c, cx = 330, cy = 420, Rb = 190, a0 = g.alpha(s, 0, 0.7);
            g.circle(cx, cy, Rb, { fill: c.purple, alpha: 0.1 * a0 });
            g.circle(cx, cy, Rb, { color: c.potentialLine, width: 6, alpha: a0 });
            const t = s.T, px = cx + 0.66 * Rb * Math.cos(1.3 * t), py = cy - 0.66 * Rb * Math.sin(1.7 * t + 0.4);
            g.dot(px, py, { r: 9, color: c.purple, alpha: a0 });
            g.dot(cx, cy, { r: 5, color: c.fg2, alpha: a0 });
            g.line(cx, cy, cx + Rb * Math.cos(-0.5), cy - Rb * Math.sin(-0.5), { color: c.fg3, width: 1.5, alpha: a0 });
            g.tex('ra', 'a', cx + 0.55 * Rb * Math.cos(-0.5) + 10, cy - 0.55 * Rb * Math.sin(-0.5) - 18, { size: 28, color: c.fg2, alpha: a0 });
            g.md('in', 'inside: $V = 0$', cx, cy - Rb - 28, { size: 22, color: c.fg2, alpha: a0 });
            // the potential against r
            const F = g.frame(740, 220, 420, 300, [0, 1.35], [-0.2, 1.2]);
            g.text('0', F.X(0), F.Y(0) + 26, { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: a0 });
            g.text('a', F.X(1), F.Y(0) + 26, { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: a0 });
            g.rect(F.X(1), F.y, F.X(1.35) - F.X(1), F.Y(0) - F.y, { fill: c.potential, alpha: 0.85 * a0 });
            g.line(F.X(1), F.y, F.X(1), F.Y(0), { color: c.potentialLine, width: 3, alpha: a0 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.potentialLine, width: 3, alpha: a0 });
            g.md('vin', '$V = 0$', F.X(0.5), F.Y(0) - 22, { size: 22, color: c.fg2, alpha: a0 });
            g.md('vout', '$V = \\infty$', F.X(1.17), F.Y(0.6), { size: 22, color: c.fg, alpha: a0 });
            g.text('r', F.x + F.w, F.Y(0) + 46, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a0 });
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.dot(F.X(1), F.Y(0), { r: 8, color: c.gold, alpha: a1 });
            g.tex('ua', 'u(a) = 0', F.X(1), F.Y(0) + 78, { size: 28, color: c.gold, alpha: a1 });
            g.dot(F.X(0), F.Y(0), { r: 8, color: c.teal, alpha: a2 });
            g.tex('u0', 'u(0) = 0', F.X(0) + 30, F.Y(0) + 78, { size: 28, color: c.teal, alpha: a2 });
          }
        },
        say: [
          'The potential is zero inside a sphere of radius a, and infinite outside. Inside, the particle moves freely, and it can never be outside.',
          'As at the walls of the square well in Lesson 2.4, the wave function must vanish at the wall. So u of a equals zero.',
          'And from Lesson 4.4, u of zero equals zero at the center. Between these two conditions, the radial equation has V equal to zero.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Inside the ball',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\,u\'\' + \\frac{\\hbar^2}{2m}\\,\\frac{l(l+1)}{r^2}\\,u = E\\,u, \\qquad 0 < r < a', note: 'the radial equation with $V = 0$', at: 0 },
            { tex: 'u\'\' = \\Big[\\frac{l(l+1)}{r^2} - k^2\\Big]\\,u, \\qquad k = \\frac{\\sqrt{2mE}}{\\hbar}', note: 'multiply by $-2m/\\hbar^2$; the wave number of Lesson 2.4', at: 1 },
            { tex: 'l = 0: \\qquad u\'\' = -k^2\\,u', note: 'exactly the equation inside the square well', at: 2, box: true }
          ]
        },
        say: [
          'Here is the radial equation inside, with V set to zero.',
          'Multiply by minus two m over h-bar squared, and use the wave number k of Lesson 2.4: the square root of two m E, over h-bar.',
          'For l equal to zero the centrifugal term is gone, and the equation is u double prime equals minus k squared u: exactly the equation inside the square well.'
        ]
      },
      {
        section: 'l = 0, completely',
        show: {
          type: 'eq', title: 'Solving for $l = 0$',
          lines: [
            { tex: 'u(r) = A\\sin kr + B\\cos kr', note: 'the general solution (Lesson M4.2)', at: 0 },
            { tex: 'u(0) = A\\cdot 0 + B\\cdot 1 = B = 0', note: 'the center rules out the cosine', at: 1 },
            { tex: 'u(a) = A\\sin ka = 0 \\quad\\Longrightarrow\\quad ka = n\\pi, \\quad n = 1, 2, 3, \\dots', note: '$A = 0$ or $n = 0$ would leave no particle', at: 2 },
            { tex: 'E_{n0} = \\frac{\\hbar^2 k^2}{2m} = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}', note: 'the square-well ladder, with width $a$', at: 3, box: true }
          ]
        },
        say: [
          'The general solution is a sine plus a cosine, as in Lesson M4.2.',
          'At the center, sine is zero and cosine is one, so u of zero is B. It must vanish, so B is zero.',
          'At the wall, A sine k a must vanish. A cannot be zero, or there would be no particle, so k a must be a whole multiple of pi.',
          'So the energies are n squared pi squared h-bar squared, over two m a squared. In words: the s states of a ball have exactly the energies of a square well whose width is the radius.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'Normalizing, and back to $\\psi$',
          lines: [
            { tex: '\\int_0^a A^2\\sin^2\\frac{n\\pi r}{a}\\,\\dd r = A^2\\,\\frac{a}{2} = 1 \\quad\\Longrightarrow\\quad A = \\sqrt{\\frac{2}{a}}', note: 'the integral of Lesson 2.5', at: 0 },
            { tex: 'R_{n0}(r) = \\frac{u}{r} = \\sqrt{\\frac{2}{a}}\\;\\frac{\\sin(n\\pi r/a)}{r}', at: 1 },
            { tex: '\\psi_{n00} = R_{n0}\\,Y_0^0 = \\frac{1}{\\sqrt{2\\pi a}}\\;\\frac{\\sin(n\\pi r/a)}{r}', note: '$Y_0^0 = 1/\\sqrt{4\\pi}$', at: 2, box: true },
            { tex: '\\frac{\\sin(n\\pi r/a)}{r} \\;\\longrightarrow\\; \\frac{n\\pi}{a} \\quad \\text{as } r \\to 0', note: 'finite at the center', at: 3 }
          ]
        },
        say: [
          'Normalize u with the integral of Lesson 2.5. Sine squared averages to one half over whole half-waves, so the integral is A squared times a over two, and A is the square root of two over a.',
          'Divide by r to get the radial function R.',
          'Multiply by Y zero zero, one over root four pi, to get the full wave function. The constants combine into one over the square root of two pi a.',
          'Is it finite at the center, where we divide by r? Yes. For small r the sine is about n pi r over a, so the ratio approaches n pi over a.'
        ]
      },
      {
        show: {
          type: 'plot', title: 'The first three s states', x: [0, 1], y: [-0.32, 1.08], frame: { x: 150, y: 175, w: 760, h: 410 },
          xticks: [0, 1 / 3, 0.5, 2 / 3, 1], fmtX: v => (v === 0 ? '0' : Math.abs(v - 0.5) < 1e-6 ? 'a/2' : Math.abs(v - 1 / 3) < 1e-6 ? 'a/3' : Math.abs(v - 2 / 3) < 1e-6 ? '2a/3' : 'a'), yticks: [0, 1], xlabel: 'r', ylabel: 'R(r), scaled to 1 at the center',
          curves: [
            { f: x => j0(PI * x), color: 'purple', at: 0, label: 'n = 1', labelX: 0.62, dy: -22, anchor: 'w' },
            { f: x => j0(2 * PI * x), color: 'teal', at: 1, label: 'n = 2', labelX: 0.3, dx: 14, dy: 0, anchor: 'w' },
            { f: x => j0(3 * PI * x), color: 'coral', at: 1, label: 'n = 3', labelX: 0.22, dx: -14, dy: 0, anchor: 'e' }
          ],
          points: [{ x: 0.5, y: 0, at: 1, color: 'teal' }, { x: 1 / 3, y: 0, at: 1, color: 'coral' }, { x: 2 / 3, y: 0, at: 1, color: 'coral' }],
          marks: [{ tex: 'R_{n0} \\propto \\frac{\\sin kr}{kr}, \\quad k = \\frac{n\\pi}{a}', x: 1.06, y: 0.7, at: 0, size: 30, anchor: 'w' }, { text: 'tallest at the center: the division by $r$', x: 1.06, y: 0.3, at: 2, size: 22, anchor: 'w', width: 250, color: 'fg2' }]
        },
        say: [
          'Here are the radial functions of the first three s states, each scaled to one at the center. Each is sine k r over k r.',
          'The lowest has no nodes. The next crosses zero once, at half the radius, and the third twice, at one third and two thirds.',
          'Unlike the sines of the square well, they are tallest at the center and shrink outward, because of the division by r.'
        ]
      },
      {
        section: 'Any l: spherical Bessel functions',
        show: {
          type: 'eq', title: 'For any $l$', size: 'sm',
          lines: [
            { tex: 'u\'\' + \\Big[k^2 - \\frac{l(l+1)}{r^2}\\Big]u = 0 \\quad\\xrightarrow{\\;x\\, =\\, kr\\;}\\quad \\dv{^2u}{x^2} + \\Big[1 - \\frac{l(l+1)}{x^2}\\Big]u = 0', note: 'each $\\dd/\\dd r$ is $k\\,\\dd/\\dd x$; divide by $k^2$', at: 1 },
            { tex: 'u = x\\,j_l(x), \\qquad R(r) \\propto j_l(kr)', note: 'the solution that vanishes at the center', at: 2, box: true },
            { tex: 'j_0(x) = \\frac{\\sin x}{x}, \\quad j_1(x) = \\frac{\\sin x}{x^2} - \\frac{\\cos x}{x}, \\quad j_2(x) = \\Big(\\frac{3}{x^2} - 1\\Big)\\frac{\\sin x}{x} - \\frac{3\\cos x}{x^2}', at: 3 },
            { tex: 'j_l(x) \\approx \\frac{x^l}{1\\cdot 3\\cdot 5\\cdots(2l+1)} \\quad (x \\to 0)', note: 'so $u \\propto r^{l+1}$, as Lesson 4.4 requires', at: 4 }
          ]
        },
        say: [
          'For l greater than zero, we keep the centrifugal term.',
          'Measure distance in units of one over k, with x equal to k r. Each r derivative becomes k times an x derivative, and k squared divides out of the equation.',
          'The solution that vanishes at the center is x times j sub l of x, where j sub l is called the spherical Bessel function of order l. So R is proportional to j sub l of k r.',
          'The first few are combinations of sines, cosines, and powers, which we quote rather than derive; substituting one into the equation checks it. For l equal to zero we get back sine x over x, our s states.',
          'Near the center, j sub l starts like x to the l, so u starts like r to the l plus one, as Lesson 4.4 requires. A second family of solutions blows up at the center, and we discard it.'
        ]
      },
      {
        show: {
          type: 'plot', title: 'Zeros of the spherical Bessel functions',
          x: [0, 13], y: [-0.35, 1.05], xlabel: 'x = kr', yticks: [0, 0.5, 1], xticks: [0, 2, 4, 6, 8, 10, 12],
          frame: { x: 140, y: 175, w: 1000, h: 380 },
          curves: [
            { f: j0, color: 'purple', at: 0, label: 'j_0', labelX: 0.9, dy: -20 },
            { f: j1, color: 'teal', at: 0, label: 'j_1', labelX: 2.15, dy: -26 },
            { f: j2, color: 'coral', at: 0, label: 'j_2', labelX: 3.4, dy: -24 }
          ],
          points: [
            { x: PI, y: 0, at: 2, color: 'purple', label: '\\pi', dy: 52, anchor: 'n', labelColor: 'purple' }, { x: 2 * PI, y: 0, at: 2, color: 'purple' }, { x: 3 * PI, y: 0, at: 2, color: 'purple' }, { x: 4 * PI, y: 0, at: 2, color: 'purple' },
            { x: 4.4934, y: 0, at: 2, color: 'teal', label: '4.49', dy: 52, anchor: 'n', labelColor: 'teal' }, { x: 7.7253, y: 0, at: 2, color: 'teal' }, { x: 10.9041, y: 0, at: 2, color: 'teal' },
            { x: 5.7635, y: 0, at: 2, color: 'coral', label: '5.76', dy: 52, anchor: 'n', labelColor: 'coral' }, { x: 9.0950, y: 0, at: 2, color: 'coral' }, { x: 12.3229, y: 0, at: 2, color: 'coral' }
          ],
          marks: [
            { tex: 'j_l(ka) = 0 \\;\\Longrightarrow\\; ka = z_{nl}, \\qquad E_{nl} = \\frac{\\hbar^2\\,z_{nl}^2}{2ma^2}', x: 7.2, y: 0.82, at: 1, size: 30 },
            { text: '$z_{nl}$: the $n$th zero of $j_l$', x: 7.2, y: 0.6, at: 3, size: 22, color: 'fg2' }
          ]
        },
        say: [
          'Here are j zero, j one, and j two. Each starts like x to the power l, then oscillates with slowly shrinking swings.',
          'The wall requires j sub l of k a to be zero, so k a must sit at a zero of j sub l. The energy is then h-bar squared times that zero squared, over two m a squared.',
          'The zeros of j zero are pi, two pi, and three pi. Those of j one are four point four nine and seven point seven three, and those of j two are five point seven six and nine point one zero.',
          'Apart from l equal to zero, these zeros are not simple multiples of pi. We call the n-th zero of j sub l, z sub n l.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The wall chooses $k$',
          draw(g, s) {
            const c = g.c;
            const kaOf = T => (s.cue < 2 ? 2.6 + 5.6 * g.U.easeInOut((T - 0.6) / 15) : 8.2 + (4.4934 - 8.2) * g.U.easeInOut((T - s.cues[2]) / 2.5));
            const ka = kaOf(s.T), uf = x => (x < 1e-6 ? 0 : Math.sin(x) / x - Math.cos(x));
            // left: u(r) = kr j1(kr) inside the ball, wall at r = a
            const F = g.frame(120, 205, 520, 330, [0, 1.25], [-1.5, 1.5]);
            g.grid(F, { yticks: [0], xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2') });
            g.rect(F.X(1), F.y, F.X(1.25) - F.X(1), F.h, { fill: c.potential, alpha: 0.75 });
            g.line(F.X(1), F.y, F.X(1), F.y + F.h, { color: c.potentialLine, width: 2.5 });
            g.fn(F, r => uf(ka * r), { from: 0, to: 1, color: c.purple, width: 3 });
            const end = uf(ka), fits = Math.abs(end) < 0.05;
            g.dot(F.X(1), F.Y(end), { r: 9, color: fits ? c.good : c.gold });
            g.text('ka = ' + ka.toFixed(2), F.x, F.y - 24, { font: 'mono', size: 22, color: c.fg });
            g.text(fits ? 'u(a) = 0: allowed' : 'u(a) ≠ 0', F.x + 200, F.y - 24, { font: 'mono', size: 22, color: fits ? c.good : c.gold });
            g.md('ul', '$u = kr\\,j_1(kr)$, with $l = 1$', F.X(0.5), F.y + F.h + 48, { size: 22, color: c.fg2 });
            // right: tan x and x; their crossings are the zeros of j1
            const G = g.frame(760, 205, 420, 330, [0, 10], [-2, 12]);
            const a2 = g.alpha(s, 2);
            g.grid(G, { yticks: [0, 5, 10], xticks: [0, 2, 4, 6, 8, 10], alpha: a2 });
            [[0, PI / 2 - 0.08], [PI / 2 + 0.06, 3 * PI / 2 - 0.08], [3 * PI / 2 + 0.06, 5 * PI / 2 - 0.08], [5 * PI / 2 + 0.06, 10]].forEach(([p, q]) => g.fn(G, Math.tan, { from: p, to: q, color: c.sky, width: 2.5, alpha: a2 }));
            g.fn(G, x => x, { color: c.purple, width: 2.5, alpha: a2 });
            g.tex('tl', '\\tan x', G.X(2.2), G.Y(9.5), { size: 26, color: c.sky, alpha: a2 });
            g.tex('xl', 'x', G.X(9.4), G.Y(8.2), { size: 26, color: c.purple, alpha: a2 });
            [4.4934, 7.7253].forEach(z => g.dot(G.X(z), G.Y(z), { r: 8, color: c.gold, alpha: a2 }));
            g.vline(G, ka, { color: c.gold, width: 1.5, alpha: 0.8 * a2 });
            g.tex('cond', 'j_1(x) = 0 \\iff \\tan x = x', G.X(5), G.y - 30, { size: 26, alpha: a2 });
          }
        },
        say: [
          'Here is the wall condition at work for l equal to one. As k grows, more of the wave fits inside the ball, and its value at the wall, the gold dot, swings up and down.',
          'Only where the gold dot passes through zero does the wave vanish at the wall. Those special values of k are the allowed ones.',
          'For l equal to one, j one is zero when sine x over x squared equals cosine x over x: the condition tangent x equals x. On the right, its solutions are where the tangent curve crosses the straight line.'
        ]
      },
      {
        section: 'Levels',
        show: {
          type: 'canvas', title: 'The levels of a ball',
          draw(g, s) {
            const c = g.c, cols = [300, 470, 640, 810, 980], Y = E => 640 - E * 6.6, a0 = g.alpha(s, 0);
            'spdfg'.split('').forEach((nm, l) => g.text(nm, cols[l], 160, { font: 'heading', size: 28, color: c.fg2, align: 'center', alpha: a0 }));
            g.text('energy, in units of ħ²/2ma²', 72, 122, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            [0, 20, 40, 60].forEach(E => { g.line(150, Y(E), 1060, Y(E), { color: c.grid, width: 1, alpha: a0 }); g.text(String(E), 135, Y(E), { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a0 }); });
            const t0 = since(s, 0), shown = s.cue === 0 ? Math.floor(Math.max(0, t0 - 0.4) / 0.7) + 1 : 7;
            let total = 0;
            BALL.forEach(([z, l, name], i) => {
              total += 2 * (2 * l + 1);
              if (i >= shown) return;
              const a = s.cue === 0 ? g.ease((t0 - 0.4 - 0.7 * i) / 0.5) : 1, x = cols[l], y = Y(z * z), w = 110;
              g.line(x - w / 2, y, x + w / 2, y, { color: c.purple, width: 4, alpha: a });
              for (let k = 0; k < 2 * l + 1; k++) g.dot(x - 2 * l * 6 + k * 12, y - 13, { r: 4, color: c.purple, ring: false, alpha: a });
              g.text(name, x - w / 2 - 12, y, { font: 'mono', size: 19, color: c.fg, align: 'right', alpha: a });
              g.text(String(total), 1120, y, { font: 'mono', size: 21, color: c.gold, align: 'right', alpha: a * g.alpha(s, 3) });
            });
            g.text('total, 2 per state', 1150, 122, { font: 'mono', size: 15, color: c.gold, align: 'right', alpha: g.alpha(s, 3) });
            // the energy order, as a gold path through the levels
            const t1 = since(s, 1);
            if (t1 >= 0 && s.cue < 3) {
              const f = s.cue >= 2 ? 1 : g.U.easeInOut(t1 / 4), pts = BALL.map(([z, l]) => [cols[l], Y(z * z)]), nseg = (pts.length - 1) * f;
              const path = [pts[0]];
              for (let i = 1; i < pts.length; i++) { if (i <= nseg) path.push(pts[i]); else { const u = nseg - (i - 1); if (u > 0) path.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]); break; } }
              g.poly(path, { color: c.gold, width: 2.5, alpha: 0.85 });
            }
            const notes = [[4, 'nuclei: extra stable at 2, 8, and 20, which the ball gets right', c.good], [5, 'nuclei: also 28, 50, 82, which need spin–orbit coupling', c.coral], [6, 'sodium clusters: extra stable at 8, 20, 40, and 58 electrons', c.gold]];
            notes.forEach(([k, txt, col]) => { if (s.cue === k || (k === 6 && s.cue > 6)) g.md('nt' + k, txt, 640, 664, { size: 22, color: col, alpha: g.alpha(s, k) }); });
          }
        },
        say: [
          'Here are the lowest levels, in columns by l. Each is named by n and the letter for l, and its dots count its two l plus one states, because the energy does not depend on m.',
          'Read them in order of energy: one s, one p, one d, then two s, then one f, two p, and one g. Levels of different l interleave, so the two s level lies above the one d level.',
          'This order belongs to this potential. In hydrogen, as Lesson 4.7 shows, levels with different l can have exactly the same energy.'
        ],
        ask: { q: 'In the ball, which level lies lower, $2s$ or $1d$, and does the answer depend on the radius $a$?', choices: ['$2s$, because it has the smaller $l$', '$1d$, and the order is the same for every radius', '$1d$ for small balls and $2s$ for large ones', 'They have exactly the same energy'], answer: 1, explain: 'Energies go as $z_{nl}^2$, and $z_{12} = 5.76$ is less than $z_{20} = 2\\pi = 6.28$, so $1d$ lies lower. Changing $a$ multiplies every level by the same factor $1/a^2$, so the order never depends on the radius.' }
      },
      {
        say: [
          'Now fill the levels with neutrons, two per state, a rule that Lessons 4.11 and 5.2 explain with spin and the exclusion principle. The totals run two, eight, eighteen, twenty, thirty-four, forty, and fifty-eight.',
          'A filled level followed by a large gap in energy makes an especially stable number of particles. Nuclei are especially stable with two, eight, and twenty neutrons or protons, and the ball gets those right.',
          'But nuclei are also especially stable at twenty-eight, fifty, and eighty-two, which the ball misses. A real nucleus has softer walls and a strong spin-dependent force, spin-orbit coupling, which reshuffles the higher levels.',
          'Clusters of sodium atoms, whose outer electrons roam the whole cluster, do show extra stability at eight, twenty, forty, and fifty-eight electrons. A ball with hard walls is a cartoon, but a useful one.'
        ],
        hold: 1
      },
      {
        section: 'Seeing it',
        show: { type: 'sim', title: 'Radial states of the ball', sim: 'radial', config: { potential: 'well', l: 0, count: 4 }, cues: { 1: { l: 1 }, 2: { l: 2 } } },
        say: [
          'Here is the radial equation solved numerically in the ball, with u drawn on each level. For l equal to zero the states are pure sines, and the energies read pi squared, four pi squared, and so on.',
          'Raise l to one. The effective potential now rises steeply near the center, every level moves up, and each u starts more gently, like r squared.',
          'At l equal to two the levels rise again. The lowest reads about thirty-three, the square of five point seven six.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Inside the ball $V = 0$, with $u(0) = 0$ at the center and $u(a) = 0$ at the wall.',
            'For $l = 0$: $u = \\sqrt{2/a}\\,\\sin(n\\pi r/a)$ and $E_{n0} = n^2\\pi^2\\hbar^2/2ma^2$, the square-well ladder.',
            'For any $l$: $R \\propto j_l(kr)$, and $E_{nl} = \\hbar^2 z_{nl}^2/2ma^2$, with $z_{nl}$ the zeros of $j_l$.',
            'Levels of different $l$ interleave, $1s, 1p, 1d, 2s, 1f, 2p, 1g, \\dots$, each with $2l + 1$ states.'
          ]
        },
        say: [
          'To recap.',
          'Inside the ball the potential is zero, and u must vanish at the center and at the wall.',
          'For l equal to zero, the states are sines and the energies are the square-well ladder.',
          'For any l, the radial functions are spherical Bessel functions, and the energies come from their zeros.',
          'The levels of different l interleave, each with two l plus one states. Next, the same radial equation with the attraction of a proton: the hydrogen atom.'
        ]
      }
    ],
    explore: [
      {
        sim: 'radial', title: 'The radial equation in a ball',
        config: { potential: 'well', potentials: ['well', 'ho', 'coulomb'], l: 0, count: 4 },
        intro: 'The radial equation for $u(r)$ in an infinite spherical well, solved on a grid with $u(0) = 0$ and $u(a) = 0$. The radius is $a = 1$, and energies are in units of $\\hbar^2/2ma^2$, so each energy equals $(ka)^2$. The shaded region is the effective potential and the coral curve is the centrifugal term. Select a level to read its numbers; the other potentials are there for comparison.',
        tasks: [
          'With $l = 0$, predict $ka$ for the four levels shown before you look, then select each level and compare the readout with $n\\pi$.',
          'Raise $l$ to 1, then 2. Predict whether the lowest energy rises or falls each time. Then compare $E_{1p}/E_{1s}$ with $(4.4934/\\pi)^2 = 2.046$.',
          'For the lowest $l = 0$ level, read $\\langle r\\rangle$ and compare it with the value $a/2$ found in the worked example. Then predict how $\\langle r\\rangle$ of the lowest level changes as $l$ grows, and check.',
          'Count the radial nodes of each level for $l = 1$. How is the number of nodes related to the label $n$ in $1p$, $2p$, $3p$?',
          'Using the energies in the list, write the first seven levels of the ball in order of energy for $l = 0$ to $4$, and add up two times $(2l + 1)$ as you go. Which totals do you get?'
        ]
      }
    ],
    examples: [
      {
        title: 'Levels of a nanocrystal',
        prompt: 'Model an electron in a spherical semiconductor crystal of radius $a = 2.5$ nm as an infinite spherical well, using the free electron mass. Find the energies of the $1s$, $1p$, and $1d$ levels in meV, and compare the $1s$ to $1p$ gap with the thermal energy at room temperature, $26$ meV. Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511\\times10^6$ eV.',
        steps: [
          '**Energy scale.** $\\varepsilon = \\dfrac{\\hbar^2}{2ma^2} = \\dfrac{(\\hbar c)^2}{2\\,(m_ec^2)\\,a^2} = \\dfrac{(197.3)^2}{2\\,(0.511\\times10^6)(2.5)^2}$ eV $= 6.09$ meV. Each level is $E_{nl} = \\varepsilon\\,z_{nl}^2$.',
          '**1s.** $E_{1s} = \\varepsilon\\,\\pi^2 = 6.094\\times 9.870 = 60.1$ meV.',
          '**1p.** $E_{1p} = \\varepsilon\\,(4.4934)^2 = 6.094\\times 20.19 = 123.0$ meV.',
          '**1d.** $E_{1d} = \\varepsilon\\,(5.7635)^2 = 6.094\\times 33.22 = 202.4$ meV.',
          '**The first gap.** $E_{1p} - E_{1s} = 62.9$ meV, about two and a half times the thermal energy at room temperature.',
          '**How the size matters.** Every level scales as $1/a^2$: halving the radius quadruples the energies. That is why smaller crystals of the same material absorb and glow at bluer colors. (Inside a real semiconductor the electron behaves as if lighter than a free electron, which raises these energies further.)'
        ],
        takeaway: 'Write each level as $\\varepsilon\\,z_{nl}^2$ with $\\varepsilon = (\\hbar c)^2/(2\\,mc^2\\,a^2)$. The zeros $z_{nl}$ carry all of the $l$ dependence, and $a$ only sets the scale.'
      },
      {
        title: 'Where is a 1s particle?',
        prompt: 'For the ground state of the ball, $\\psi_{100} = \\dfrac{1}{\\sqrt{2\\pi a}}\\,\\dfrac{\\sin(\\pi r/a)}{r}$, find where the probability density $|\\psi|^2$ is largest, where the probability per unit radius $|u|^2$ is largest, the average distance $\\langle r\\rangle$, and the probability of being in the inner half, $r < a/2$.',
        steps: [
          '**Density per unit volume.** $|\\psi|^2 = \\dfrac{1}{2\\pi a}\\,\\dfrac{\\sin^2(\\pi r/a)}{r^2}$. The function $\\sin x/x$ falls steadily from 1 at $x = 0$ to 0 at $x = \\pi$, so $|\\psi|^2$ is largest at the center, where it equals $\\dfrac{1}{2\\pi a}\\cdot\\dfrac{\\pi^2}{a^2} = \\dfrac{\\pi}{2a^3}$.',
          '**Probability per unit radius.** $|u|^2 = \\dfrac2a\\sin^2\\dfrac{\\pi r}{a}$, which is largest at $r = a/2$.',
          '**Why they differ.** The shell between $r$ and $r + \\dd r$ has volume $4\\pi r^2\\,\\dd r$, which shrinks to nothing at the center. The density is highest at the center, but there is very little room there.',
          '**Average distance.** $\\langle r\\rangle = \\displaystyle\\int_0^a r\\,|u|^2\\,\\dd r$. The weight $|u|^2$ is symmetric about $a/2$ (replace $r$ by $a - r$ and $\\sin^2$ does not change), so the average is $a/2$.',
          '**The inner half.** The same symmetry splits the area under $|u|^2$ equally at $a/2$, so $P(r < a/2) = \\tfrac12$.',
          '**Compare with volume.** The inner half-radius ball holds only $(1/2)^3 = \\tfrac18$ of the volume, yet half of the probability: the particle crowds toward the center, away from the wall.'
        ],
        takeaway: 'Keep the two densities apart. $|\\psi|^2$ is probability per unit volume; $|u|^2 = r^2|R|^2$ is probability per unit radius, and it includes the growing volume of each shell.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A neutron in a ball', prompt: 'Model a neutron in a nucleus as a particle in an infinite spherical well of radius $5.0$ fm. Find the energy of the $1s$ level in MeV. Use $\\hbar c = 197.3$ MeV·fm and $m_nc^2 = 939.6$ MeV.', answer: 8.178, units: 'MeV', tol: 0.01, hints: ['$E_{1s} = \\pi^2\\,\\dfrac{(\\hbar c)^2}{2\\,(mc^2)\\,a^2}$.'], solution: '$E_{1s} = \\dfrac{\\pi^2(197.3)^2}{2\\,(939.6)(5.0)^2}$ MeV $= \\dfrac{384\\,200}{46\\,980}$ MeV $= 8.18$ MeV. Nuclear levels are spaced by MeV, about a million times atomic spacings.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'The s ladder', prompt: 'In an infinite spherical well, what is the ratio $E_{30}/E_{10}$ of the third $l = 0$ level to the first?', answer: 9, tol: 0.001, hints: ['For $l = 0$, $E_{n0} \\propto n^2$.'], solution: '$E_{n0} = n^2\\pi^2\\hbar^2/2ma^2$, so $E_{30}/E_{10} = 3^2/1^2 = 9$, exactly as in the square well of width $a$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Which is lowest?', prompt: 'Which of these levels of an infinite spherical well has the lowest energy?', choices: ['$2s$', '$1d$', '$1f$', '$2p$'], answer: 1, why: ['$z_{20} = 2\\pi = 6.28$, above $1d$.', 'Right: $z_{12} = 5.76$ is the smallest zero of the four.', '$z_{13} = 6.99$.', '$z_{21} = 7.73$.'], hints: ['Compare the zeros: $z_{20} = 6.28$, $z_{12} = 5.76$, $z_{13} = 6.99$, $z_{21} = 7.73$.'], solution: 'Energies are proportional to $z_{nl}^2$. The smallest zero among the four is $z_{12} = 5.76$, so $1d$ is lowest, then $2s$, $1f$, and $2p$.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'A p level', prompt: 'An electron is confined to a ball of radius $1.0$ nm. Find the energy of its $1p$ level in eV, using the free electron mass, $z_{11} = 4.4934$, $\\hbar c = 197.3$ eV·nm, and $m_ec^2 = 0.511\\times10^6$ eV.', answer: 0.7691, units: 'eV', tol: 0.01, hints: ['$E_{1p} = z_{11}^2\\,\\dfrac{(\\hbar c)^2}{2\\,(m_ec^2)\\,a^2}$.'], solution: '$\\dfrac{(197.3)^2}{2\\,(0.511\\times10^6)(1.0)^2}$ eV $= 0.0381$ eV, and $z_{11}^2 = 20.19$, so $E_{1p} = 0.769$ eV.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'From a zero to a ratio', prompt: 'Find the ratio $E_{1p}/E_{1s}$ for an infinite spherical well.', answer: 2.0457, tol: 0.005, hints: ['$E_{nl} \\propto z_{nl}^2$, with $z_{10} = \\pi$ and $z_{11} = 4.4934$.'], solution: '$E_{1p}/E_{1s} = (4.4934/\\pi)^2 = (1.4303)^2 = 2.046$. One unit of angular momentum roughly doubles the lowest energy, because the centrifugal term pushes the wave away from the center and squeezes it into a thinner shell.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'The inner quarter', prompt: 'A particle is in the $1s$ state of a ball of radius $a$. What is the probability that it is within $r < a/4$?', answer: 0.090845, tol: 0.005, hints: ['$P = \\int_0^{a/4}|u|^2\\,\\dd r$ with $|u|^2 = \\frac2a\\sin^2(\\pi r/a)$.', 'With $x = r/a$: $2\\int_0^{1/4}\\sin^2(\\pi x)\\,\\dd x = \\big[x - \\sin(2\\pi x)/2\\pi\\big]_0^{1/4}$.'], solution: '$P = 2\\displaystyle\\int_0^{1/4}\\sin^2(\\pi x)\\,\\dd x = \\Big[x - \\frac{\\sin 2\\pi x}{2\\pi}\\Big]_0^{1/4} = \\frac14 - \\frac{1}{2\\pi} = 0.0908$. The inner quarter-radius ball holds only $1/64 \\approx 0.016$ of the volume, so the particle is nearly six times more likely to be there than a uniform spread would suggest.' },
      { id: 'p7', level: 2, type: 'choice', tag: 'Filling a crystal', prompt: 'Electrons fill the levels of a spherical crystal two per state, starting from the bottom, and nothing else matters. Which level receives the 21st electron?', choices: ['$2s$', '$1d$', '$1f$', '$2p$'], answer: 2, why: ['$2s$ is already full after 20 electrons.', '$1d$ fills with electrons 9 to 18.', 'Right: $1s$, $1p$, $1d$, $2s$ hold $2 + 6 + 10 + 2 = 20$, and the next level is $1f$.', '$2p$ lies above $1f$.'], hints: ['The order is $1s, 1p, 1d, 2s, 1f, 2p$, and a level with angular momentum $l$ holds $2(2l + 1)$ electrons.'], solution: 'Running totals: $1s$ holds 2, $1p$ brings the total to 8, $1d$ to 18, $2s$ to 20. The 21st electron goes into the next level, $1f$, which can hold 14 and fills at 34.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Half a ball', prompt: 'A particle is confined to the upper half of a ball of radius $a$: hard walls on the sphere and on the flat disk $z = 0$. Find its ground-state energy in units of $\\hbar^2/2ma^2$.', answer: 20.19, tol: 0.005, hints: ['The full-ball states that vanish on the plane $z = 0$ also solve the half-ball problem.', 'A state $R(r)\\,Y_l^m$ vanishes on the plane $\\theta = 90^\\circ$ when $P_l^m(0) = 0$, which happens when $l - |m|$ is odd. The lowest such state has $l = 1$, $m = 0$.'], solution: 'Any full-ball state that vanishes on the disk $z = 0$ also satisfies the half-ball walls, and every half-ball state extends this way by reflecting it with a sign change. So the half-ball levels are the full-ball levels whose angular part vanishes on the equatorial plane: $P_l^m(\\cos 90^\\circ) = P_l^m(0) = 0$, which needs $l - |m|$ odd. The $l = 0$ states fail, since $Y_0^0$ is constant. The lowest that works is $1p$ with $m = 0$, $Y_1^0 \\propto \\cos\\theta$, so $E = z_{11}^2 = (4.4934)^2 = 20.19$ in units of $\\hbar^2/2ma^2$, about twice the full-ball ground state.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'Pressure from confinement', prompt: 'An electron in the $1s$ state of a ball of radius $a = 0.50$ nm pushes on the wall. When the radius grows slowly by $\\dd a$, the electron stays in $1s$ and its energy drops, so the outward force on the wall is $-\\dd E/\\dd a$. Find the pressure on the wall in megapascals. Use $\\hbar c = 197.3$ eV·nm, $m_ec^2 = 0.511\\times10^6$ eV, and $1$ eV $= 1.602\\times10^{-19}$ J.', answer: 306.7, units: 'MPa', tol: 0.01, hints: ['$E_{1s} \\propto 1/a^2$, so $-\\dd E/\\dd a = 2E/a$.', 'Pressure is force over area: $p = \\dfrac{2E/a}{4\\pi a^2} = \\dfrac{E}{2\\pi a^3}$.'], solution: '$E_{1s} = \\dfrac{\\pi^2(197.3)^2}{2\\,(0.511\\times10^6)(0.50)^2}$ eV $= 1.504$ eV. Since $E \\propto a^{-2}$, the force is $-\\dd E/\\dd a = 2E/a$, and the pressure is $p = \\dfrac{2E/a}{4\\pi a^2} = \\dfrac{E}{2\\pi a^3} = \\dfrac{1.504\\ \\text{eV}}{2\\pi(0.125\\ \\text{nm}^3)} = 1.915\\ \\text{eV/nm}^3$. Converting, $1.915\\times1.602\\times10^{-19}\\ \\text{J}/10^{-27}\\ \\text{m}^3 = 3.07\\times10^8$ Pa $\\approx 307$ MPa, about 3000 atmospheres, from confinement alone.' }
    ],
    keyIdeas: [
      'In an infinite spherical well, $V = 0$ inside a sphere of radius $a$, with $u(0) = 0$ at the center and $u(a) = 0$ at the wall.',
      'For $l = 0$ the radial equation is the square-well equation: $u = \\sqrt{2/a}\\,\\sin(n\\pi r/a)$ and $E_{n0} = n^2\\pi^2\\hbar^2/2ma^2$; the full wave function $\\sin(n\\pi r/a)/(r\\sqrt{2\\pi a})$ is finite at the center.',
      'For any $l$ the regular solution is $R \\propto j_l(kr)$, a spherical Bessel function, and the wall condition $j_l(ka) = 0$ gives $E_{nl} = \\hbar^2 z_{nl}^2/2ma^2$.',
      'Each level holds $2l + 1$ states, because the energy does not depend on $m$. Levels of different $l$ interleave: $1s, 1p, 1d, 2s, 1f, 2p, 1g, \\dots$',
      'Filling the levels two per state gives totals $2, 8, 18, 20, 34, 40, 58$: a first step toward nuclear and metal-cluster shells, though real nuclei also need spin–orbit coupling.'
    ],
    equations: [
      { label: 'The s states', tex: 'u_{n0} = \\sqrt{\\frac{2}{a}}\\,\\sin\\frac{n\\pi r}{a}, \\qquad E_{n0} = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}' },
      { label: 'Any l', tex: 'R_{nl}(r) \\propto j_l(kr), \\qquad j_l(ka) = 0' },
      { label: 'Energies', tex: 'E_{nl} = \\frac{\\hbar^2\\,z_{nl}^2}{2ma^2}, \\qquad z_{nl} = n\\text{th zero of } j_l' },
      { label: 'First zeros', tex: 'z_{10} = \\pi, \\quad z_{11} = 4.493, \\quad z_{12} = 5.763, \\quad z_{20} = 2\\pi' }
    ],
    terms: [
      { term: 'Infinite spherical well', def: 'The potential that is zero inside a sphere of radius $a$ and infinite outside: a particle in a ball with hard walls.' },
      { term: 'Spherical Bessel function', def: 'The function $j_l(x)$; $x\\,j_l(x)$ solves the free radial equation for angular momentum $l$ and vanishes at the center. $j_0(x) = \\sin x/x$.' },
      { term: 'Zero $z_{nl}$', def: 'The $n$th positive zero of $j_l$. In a ball of radius $a$, $ka = z_{nl}$ sets the energy of the level $nl$.' },
      { term: 'Level label $nl$', def: 'In the ball, $n$ counts the levels of a given $l$ (the zeros of $j_l$), and $l$ is written as a letter: $1s$, $1p$, $2s$, and so on. Hydrogen counts $n$ differently (Lesson 4.6).' },
      { term: 'Shell closure', def: 'A total number of particles that exactly fills the levels up to a large energy gap, which makes the system especially stable.' }
    ],
    further: ['Lesson 4.6 solves the radial equation for the Coulomb potential of hydrogen. For the nuclear shell model and spin–orbit coupling, see K. S. Krane, *Introductory Nuclear Physics*, chapter 5.', 'For the shell structure of sodium clusters, see W. D. Knight and coauthors, *Physical Review Letters* 52, 2141 (1984).']
  });
})();
