/* Part III · Unit 4 · Lessons 4.11 to 4.14 (edition 2).
   4.11 Spin one-half: Stern–Gerlach            4.12 Spin one-half: Pauli matrices and any direction
   4.13 Spin in a magnetic field                 4.14 Adding angular momenta
   Canvas scenes draw in the 1280 × 720 stage, and every animation is a pure function of the scene state s.
   The Stern–Gerlach beam, Bloch-sphere, precession, and state-counting scenes are adapted from the
   edition-1 unit 4 file (content/u4.js). */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------------------------------------------------------------- shared helpers
  // 3D projection with z up. Returns [screen x, screen y, depth toward the viewer]; D adds a mild perspective.
  function proj(yaw, pitch, cx, cy, S, D) {
    const a = Math.cos(yaw), b = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const X = x * a - y * b, Y = x * b + y * a, d = X * cp + z * sp, k = D ? D / (D - d) : 1; return [cx + Y * S * k, cy - (z * cp - X * sp) * S * k, d]; };
  }
  function line3(g, pr, p, q, o) { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); g.line(A[0], A[1], B[0], B[1], o); }
  function curve3(g, pr, f, n, o) { const pts = []; for (let i = 0; i <= n; i++) { const v = f(i / n), p = pr(v[0], v[1], v[2]); pts.push([p[0], p[1]]); } g.poly(pts, o); }
  function arrow3(g, pr, p, q, o) { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); g.arrow(A[0], A[1], B[0], B[1], o); }
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const ease = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return 1 - Math.pow(1 - t, 4); };
  // alpha for an element that is the newest at cue k and dims once later cues begin
  const dimAt = (g, s, k, last) => g.alpha(s, k) * (s.cue > (last === undefined ? k : last) ? 0.55 : 1);

  // =====================================================================================
  // 4.11  Spin one-half: Stern–Gerlach
  // =====================================================================================
  // One atom of the Stern–Gerlach beam, from a seeded generator, so every frame is a pure function of time.
  // mu: the classical moment component (uniform on [−1, 1] for random directions); up: the quantum outcome.
  function sgAtom(k) { const r = QM.u.rng(4211 + 7919 * k); return { y0: (r() - 0.5) * 8, mu: 2 * r() - 1, up: r() < 0.5, jit: (r() + r() + r() - 1.5) * 6 }; }
  // fraction of the final deflection reached at horizontal position x (magnet from 380 to 700, plate at 1000)
  const sgPath = x => (x < 380 ? 0 : x <= 700 ? (x - 380) * (x - 380) / 294400 : (102400 + 640 * (x - 700)) / 294400);

  QM.lesson({
    id: 'q4l11',
    title: 'Spin one-half: Stern–Gerlach',
    hook: 'Electrons carry an intrinsic angular momentum with only two outcomes along any axis.',
    objectives: [
      'Explain how a magnetic field that changes with height measures one component of a magnetic moment, $F_z = \\mu_z\\,\\partial B_z/\\partial z$.',
      'Explain why two spots in the Stern–Gerlach experiment mean an angular momentum with $s = \\tfrac12$, so that $S_z = \\pm\\tfrac12\\hbar$ and $S^2 = \\tfrac34\\hbar^2$, and why spin is not a spinning ball.',
      'Write a spin state as a normalized spinor $\\chi = a\\ket{\\uparrow} + b\\ket{\\downarrow}$ and read off the probabilities of the two outcomes along $z$.',
      'Build the matrix $S_z$ from its eigenvalues and eigenvectors, and compute $\\expval{S_z}$ for any spinor.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.11', title: 'Spin one-half: Stern–Gerlach', sub: 'An angular momentum with no orbit and only two answers' },
        say: [
          'In Lesson 4.10, the algebra of angular momentum allowed half-integer values, which no wave function of angle can have.',
          'This lesson meets the angular momentum that does: spin, which belongs to the electron itself.',
          'We start with the experiment that revealed it.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A small magnet in a field that changes from place to place', 'The Stern–Gerlach experiment: two spots instead of a smear', 'Spin one-half, and why it is not a spinning ball', 'Spinors: a spin state as two complex numbers', 'The matrix for $S_z$, and measuring twice in a row'] },
        say: [
          'Here is the plan.',
          'First, how a small magnet moves in a field that changes from place to place.',
          'Then the experiment, where atoms land in two spots and never in between.',
          'That forces a new angular momentum, spin one half, which cannot be a spinning ball.',
          'Next, a spin state written as two complex numbers, called a spinor.',
          'Finally, the matrix for the spin along z, and what happens when we measure it twice.'
        ],
        hold: 1
      },
      {
        section: 'A magnet in a field',
        show: {
          type: 'canvas', title: 'A magnet is pushed only where the field changes',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            const top = 205, bot = 585;
            // a magnet: its moment arrow centered at (x, y), turned by ang from straight up (clockwise)
            const magnet = (x, y, ang, al) => {
              const L = 116, dx = Math.sin(ang) * L / 2, dy = Math.cos(ang) * L / 2;
              g.arrow(x - dx, y + dy, x + dx, y - dy, { color: c.purple, width: 8, head: 26, alpha: al });
            };
            // left: a uniform field
            const lc = 330;
            for (let i = 0; i < 7; i++) {
              const x = lc - 210 + i * 70;
              g.line(x, bot, x, top + 8, { color: c.gold, width: 2, alpha: 0.5 * a1 });
              g.arrow(x, top + 44, x, top, { color: c.gold, width: 2, head: 13, alpha: 0.65 * a1 });
            }
            g.text('uniform field', lc, 178, { font: 'heading', size: 21, color: c.fg2, align: 'center', alpha: a1 });
            const t1 = since(s, 1), ang = t1 < 0 ? 0.7 : 0.7 * Math.cos(1.6 * t1);
            magnet(lc, 400, ang, a0);
            g.tex('muL', '\\boldsymbol{\\mu}', lc + Math.sin(ang) * 58 + 26, 400 - Math.cos(ang) * 58 - 8, { size: 30, color: c.purple, alpha: a0 });
            g.text('turns, but goes nowhere', lc, 628, { font: 'body', size: 21, color: c.fg2, align: 'center', alpha: a1 });
            // right: a field that grows toward the top (the lines crowd together)
            const rc = 935;
            for (let i = -4; i <= 4; i++) {
              const xb = rc + i * 60, xt = rc + i * 17, pts = [];
              for (let k = 0; k <= 24; k++) { const y = top + (bot - top) * k / 24, f = Math.pow((y - top) / (bot - top), 0.85); pts.push([xt + (xb - xt) * f, y]); }
              g.poly(pts, { color: c.gold, width: 2, alpha: 0.5 * a2 });
              const f1 = Math.pow(44 / (bot - top), 0.85);
              g.arrow(xt + (xb - xt) * f1, top + 44, xt, top, { color: c.gold, width: 2, head: 13, alpha: 0.65 * a2 });
            }
            g.text('field stronger toward the top', rc, 178, { font: 'heading', size: 21, color: c.fg2, align: 'center', alpha: a2 });
            const t2 = since(s, 2), t3 = since(s, 3);
            const yU = 425 - 46 * ease(t2 / 2.6), yD = 395 + 46 * ease(t3 / 2.6);
            magnet(rc - 105, yU, 0, a2);
            g.arrow(rc - 105, yU - 72, rc - 105, yU - 142, { color: c.coral, width: 5, head: 18, alpha: a2 });
            g.text('pushed up', rc - 120, yU - 108, { font: 'body', size: 20, color: c.coral, align: 'right', alpha: a2 });
            magnet(rc + 105, yD, PI, a3);
            g.arrow(rc + 105, yD + 72, rc + 105, yD + 142, { color: c.coral, width: 5, head: 18, alpha: a3 });
            g.text('pushed down', rc + 120, yD + 108, { font: 'body', size: 20, color: c.coral, alpha: a3 });
            g.text('the push follows the moment', rc, 628, { font: 'body', size: 21, color: c.fg2, align: 'center', alpha: a3 });
          }
        },
        say: [
          'Start with a small magnet, such as a compass needle or a single atom. An arrow called the magnetic moment, mu, gives its strength and direction.',
          'In a uniform field, the magnet swings toward the field, but the pulls on its two ends cancel. It turns, and goes nowhere.',
          'Now make the field stronger toward the top, where the lines crowd together. A magnet pointing up is pushed up, toward the stronger field.',
          'A magnet pointing down is pushed down. So the push reveals which way the moment points along the field.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The push, as a formula',
          lines: [
            { tex: 'U = -\\boldsymbol{\\mu}\\cdot\\vb B', note: 'energy of a magnet in a field: lowest when $\\boldsymbol{\\mu}$ points along $\\vb B$', at: 1 },
            { tex: 'F_z = -\\pdv{U}{z} = \\mu_x\\pdv{B_x}{z} + \\mu_y\\pdv{B_y}{z} + \\mu_z\\pdv{B_z}{z}', note: 'minus the slope of the energy (P.1); one term per component', at: 2 },
            { tex: 'F_z = \\mu_z\\,\\pdv{B_z}{z}', note: 'the field points almost along $z$, and the moment turns rapidly about it (Lesson 4.13), so the $x$ and $y$ terms average away', at: 3, box: true },
            { tex: '\\pdv{B_z}{z} = 0 \\quad\\Longrightarrow\\quad F_z = 0', note: 'a uniform field gives no push', at: 4 }
          ]
        },
        say: [
          'Here is the same idea as a formula.',
          'A magnet’s energy in a field B is minus mu dot B, lowest when the moment points along the field.',
          'Recall from Lesson P.1 that a force is minus the slope of the energy. Here the slope is along z, and the dot product gives one term for each component.',
          'The field points almost along z, and the other terms average away. The push is mu z, times the rate at which the field grows with height.',
          'A uniform field gives no push at all. In words: a field that changes with height measures one number, the moment’s component along the field.'
        ],
        hold: 1.2
      },
      {
        section: 'Two spots',
        show: {
          type: 'canvas', title: 'The Stern–Gerlach experiment',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, yb = 400, v = 320, land = (1000 - 150) / v, rate = 14;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4), a5 = g.alpha(s, 5);
            // oven, magnet, glass plate
            g.rect(70, yb - 30, 80, 60, { fill: c.panel, color: c.axis, width: 1.5, alpha: a0 });
            g.text('oven', 110, yb + 52, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            g.text('silver atoms', 165, yb - 46, { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            g.rect(380, yb - 94, 320, 56, { fill: c.potential, alpha: a0 });
            g.rect(380, yb + 38, 320, 56, { fill: c.potential, alpha: a0 });
            g.text('N', 396, yb - 66, { font: 'heading', size: 22, color: c.fg2, alpha: a0 });
            g.text('S', 396, yb + 66, { font: 'heading', size: 22, color: c.fg2, alpha: a0 });
            g.line(1000, yb - 180, 1000, yb + 170, { color: c.fg3, width: 2.5, alpha: a0 });
            g.text('glass plate', 988, yb + 160, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            // end view of the pole pieces: a sharp edge above a groove
            if (a1 > 0) {
              const ox = 540, oy = 150;
              g.poly([[ox - 40, oy], [ox + 40, oy], [ox, oy + 50]], { fill: c.potential, alpha: a1, close: true });
              g.poly([[ox - 46, oy + 112], [ox + 46, oy + 112], [ox + 46, oy + 82], [ox + 18, oy + 82], [ox, oy + 96], [ox - 18, oy + 82], [ox - 46, oy + 82]], { fill: c.potential, alpha: a1, close: true });
              [-26, -10, 10, 26].forEach(d => { ctx.save(); ctx.globalAlpha = 0.8 * a1; ctx.strokeStyle = c.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox + d * 0.15, oy + 52); ctx.quadraticCurveTo(ox + d * 0.9, oy + 66, ox + d * 1.5, oy + 84); ctx.stroke(); ctx.restore(); });
              g.md('xs', 'end view: the field is strongest at the sharp edge', ox + 72, oy + 56, { size: 19, color: c.fg3, anchor: 'w', width: 250, alpha: a1 });
              g.tex('force', 'F_z = \\mu_z\\,\\partial B_z/\\partial z', 540, yb + 140, { size: 28, color: c.gold, alpha: a1 });
            }
            // random moments, shown magnified near the oven
            if (a2 > 0) {
              const ix = 225, iy = 560, rr = 62;
              g.circle(ix, iy, rr, { color: c.axis, width: 1.5, alpha: a2 });
              g.line(150, yb + 6, ix - 30, iy - rr + 8, { color: c.axis, width: 1, alpha: 0.6 * a2 });
              [[-28, -22, 0.4], [18, -30, 2.3], [-30, 18, 4.1], [24, 14, 1.2], [0, 36, 5.3], [4, -2, 3.2]].forEach(([dx, dy, th], i) => {
                const x = ix + dx, y = iy + dy, ux = Math.sin(th) * 15, uy = -Math.cos(th) * 15;
                g.arrow(x - ux, y - uy, x + ux, y + uy, { color: c.purple, width: 2.5, head: 9, alpha: a2 });
              });
              g.text('moments point every way', ix + rr + 14, iy + 4, { font: 'mono', size: 16, color: c.fg2, alpha: a2 });
            }
            // atoms: before cue 3 they vanish inside the magnet; then the classical smear (coral), then two beams (purple)
            const mode = s.cue >= 4 ? 'q' : s.cue === 3 ? 'c' : 'pre';
            const warm = mode === 'pre' ? 0 : 4, t0 = mode === 'q' ? s.cues[4] : mode === 'c' ? s.cues[3] : 0, tau = s.T - t0 + warm;
            const D = 120, kmax = Math.floor(tau * rate);
            for (let k = Math.max(0, kmax - 40); k <= kmax; k++) {
              const at = sgAtom(k), age = tau - k / rate;
              if (age < 0 || age > land) continue;
              const x = 150 + v * age;
              if (mode === 'pre' && x > 430) continue;
              const Dz = mode === 'q' ? (at.up ? D : -D) : mode === 'c' ? D * at.mu : 0;
              const y = yb + at.y0 - Dz * sgPath(x);
              const fade = mode === 'pre' ? g.U.clamp((430 - x) / 50, 0, 1) : 1;
              g.dot(x, y, { r: 5, color: mode === 'q' ? c.purple : mode === 'c' ? c.coral : c.fg2, alpha: fade * a0, ring: false });
            }
            // landed atoms build up a histogram of positions on the plate
            const hist = (m, col, al) => {
              const t = 4 + (m === 'q' ? s.T - s.cues[4] : (s.cue >= 4 ? s.cues[4] : s.T) - s.cues[3]), n = Math.floor((t - land) * rate);
              const b = new Array(19).fill(0);
              for (let k = 0; k <= n; k++) { const at = sgAtom(k), Dz = m === 'q' ? (at.up ? D : -D) + at.jit : D * at.mu; const i = Math.round((at.y0 - Dz) / 16) + 9; if (i >= 0 && i < 19) b[i]++; }
              const mx = Math.max(4, ...b);
              b.forEach((cnt, i) => { if (cnt) g.rect(1006, yb + (i - 9) * 16 - 7, 160 * cnt / mx, 14, { fill: col, alpha: al }); });
            };
            if (s.cue >= 3) hist('c', c.coral, s.cue >= 4 ? 0.16 : 0.85);
            if (s.cue >= 4) hist('q', c.purple, 0.9);
            g.md('cl', 'if $\\mu_z$ took every value: a continuous band', 1080, 618, { size: 20, color: c.coral, alpha: a3 * (s.cue >= 4 ? 0.5 : 1), width: 250 });
            g.md('qm', 'observed: two spots', 1086, 190, { size: 22, color: c.purple, alpha: a4 });
            g.md('gap', 'none in between', 985, yb, { size: 20, color: c.fg, anchor: 'e', alpha: a5 });
          }
        },
        say: [
          'In 1922, Otto Stern and Walther Gerlach sent silver atoms from a hot oven, through such a magnet, and onto a glass plate.',
          'Seen end on, one pole is a sharp edge and the other a groove. The field is far stronger near the edge, so it changes rapidly with height.',
          'Each silver atom is a tiny magnet, and atoms from a hot oven have their moments pointing every way, at random.'
        ],
        ask: { q: 'Each atom is pushed in proportion to $\\mu_z$, and the moments point in random directions. If $\\mu_z$ could take any value between its largest and smallest, what would build up on the plate?', choices: ['Two separate spots', 'A continuous band, spread evenly up and down', 'One spot in the middle, since the pushes average to zero', 'Nothing: the atoms would stick to the magnet'], answer: 1, explain: 'Random directions give every value of $\\mu_z$ between $-\\mu$ and $+\\mu$, and the push is proportional to $\\mu_z$. So the atoms would spread into a continuous band. (For directions spread evenly over a sphere, $\\mu_z$ is spread evenly between $-\\mu$ and $+\\mu$, so the band is uniform.) Keep watching to see what happened.' }
      },
      {
        say: [
          'If mu z could take any value, the beam would spread into a continuous band, like this.',
          'That is not what they saw. The beam split cleanly in two.',
          'Every atom was pushed up or down by the same amount, and none landed in between.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'What the two spots mean',
          lines: [
            { tex: 'F_z = \\mu_z\\,\\pdv{B_z}{z}: \\quad \\mu_z \\ \\text{takes two values, equal and opposite}', at: 1 },
            { tex: '\\boldsymbol{\\mu} \\propto \\vb S \\quad\\Longrightarrow\\quad S_z \\ \\text{takes just two values}', note: 'a moment comes with an angular momentum (for the electron the constant is negative: Lesson 4.13)', at: 2 },
            { tex: '\\text{silver: 46 electrons paired to zero; the outer one has } l = 0', note: 'no orbital motion to blame', at: 3 },
            { tex: '\\vb S: \\ \\text{spin, the electron’s own angular momentum}', at: 4, box: true }
          ]
        },
        say: [
          'What do two spots mean?',
          'The push is proportional to mu z, so mu z had just two values, equal in size and opposite in sign.',
          'A magnetic moment comes with an angular momentum, in proportion: a circulating charge has both. So some angular momentum had a z component with just two values.',
          'In silver, forty-six of the forty-seven electrons pair off with zero total. The last one has l equal to zero, so there is no orbital motion to blame.',
          'This angular momentum belongs to the electron itself. It is called spin, and we write it as the vector S.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Two values means spin one-half',
          draw(g, s) {
            const c = g.c;
            const L = [
              'm = -s,\\ -s + 1,\\ \\dots,\\ s: \\quad 2s + 1 \\text{ values}',
              '2s + 1 = 2 \\quad\\Longrightarrow\\quad s = \\tfrac12',
              'S_z = m\\hbar = +\\tfrac12\\hbar \\ \\text{ or } \\ -\\tfrac12\\hbar',
              'S^2 = s(s + 1)\\,\\hbar^2 = \\tfrac12\\cdot\\tfrac32\\,\\hbar^2 = \\tfrac34\\,\\hbar^2',
              '|\\vb S| = \\tfrac{\\sqrt3}{2}\\,\\hbar \\approx 0.87\\,\\hbar'
            ];
            L.forEach((tx, k) => g.tex('l' + k, tx, 90, 222 + 92 * k, { size: 29, anchor: 'w', alpha: dimAt(g, s, k), color: k === 3 ? c.fg : undefined }));
            g.text('Lesson 4.10', 90, 186, { font: 'mono', size: 15, color: c.fg3, alpha: g.alpha(s, 0) });
            // the vector picture: z axis, the two allowed heights, the sphere of radius |S|, and the cones
            const cx = 915, cy = 405, S = 215, pr = proj(-0.55, 0.2, cx, cy, S, 8), Ls = Math.sqrt(0.75), rho = Math.sqrt(0.5);
            const a0 = g.alpha(s, 0), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            arrow3(g, pr, [0, 0, -0.98], [0, 0, 1.15], { color: c.fg3, width: 1.6, head: 11, alpha: a0 });
            const zt = pr(0, 0, 1.2); g.text('z', zt[0] + 12, zt[1], { font: 'mono', size: 19, color: c.fg2, alpha: a0 });
            [0.5, -0.5].forEach((m, i) => {
              const p = pr(0, 0, m), xl = cx - Ls * S - 28;
              g.line(p[0] - 9, p[1], p[0] + 9, p[1], { color: c.gold, width: 2.5, alpha: a2 });
              g.line(xl + 8, p[1], p[0] - 12, p[1], { color: c.gold, width: 1, alpha: 0.45 * a2 });
              g.text(m > 0 ? '+ħ/2' : '−ħ/2', xl, p[1], { font: 'mono', size: 18, color: c.gold, align: 'right', alpha: a2 });
            });
            if (a3 > 0) g.circle(cx, cy, Ls * S, { color: c.axis, width: 1.5, alpha: a3 });
            if (a4 > 0) {
              const ph = 0.5 * Math.max(0, since(s, 4));
              [[0.5, c.purple, 0], [-0.5, c.teal, PI]].forEach(([m, col, off]) => {
                curve3(g, pr, u => [rho * Math.cos(TAU * u), rho * Math.sin(TAU * u), m], 80, { color: col, width: 2.2, alpha: 0.75 * a4 });
                for (let k = 0; k < 12; k++) line3(g, pr, [0, 0, 0], [rho * Math.cos(k * PI / 6), rho * Math.sin(k * PI / 6), m], { color: col, width: 1, alpha: 0.18 * a4 });
                arrow3(g, pr, [0, 0, 0], [rho * Math.cos(ph + off), rho * Math.sin(ph + off), m], { color: col, width: 4.5, head: 16, alpha: a4 });
              });
              g.text('spin up', cx + rho * S + 14, cy - 0.5 * S * Math.cos(0.2) - 14, { font: 'mono', size: 18, color: c.purple, alpha: a4 });
              g.text('spin down', cx + rho * S + 14, cy + 0.5 * S * Math.cos(0.2) + 16, { font: 'mono', size: 18, color: c.teal, alpha: a4 });
              g.md('never', 'length $\\tfrac{\\sqrt3}{2}\\hbar$ exceeds $\\tfrac12\\hbar$: never exactly along $z$', cx, 652, { size: 21, color: c.fg2, alpha: a4 });
            }
          }
        },
        say: [
          'Lesson 4.10 proved from the algebra alone that a quantum number s allows two s plus one values of m, from minus s up to s.',
          'Two values means two s plus one equals two, so s is one half: the half-integer that orbits could not supply.',
          'The z component is m times h-bar: plus one half h-bar, called spin up, or minus one half h-bar, called spin down.',
          'And S squared is s times s plus one, h-bar squared: three quarters h-bar squared, for every electron.',
          'In the vector picture of Lesson 4.10, the spin’s length, root three over two h-bar, exceeds its largest z component. So it lies on a cone, never exactly along z.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'cards', title: 'Spin is not a spinning ball', cols: 3,
          cards: [
            { k: '01 · Half-integer', head: 'No wave function of angle', body: 'Going once around the axis must bring a wave function back to itself, which makes its $m$ a whole number (Lesson 4.2). Spin has $m = \\pm\\tfrac12$.', at: 1 },
            { k: '02 · Too small', head: 'No ball spins that fast', body: 'Every experiment so far finds the electron smaller than $10^{-18}$ m. A ball that small would need its surface to move far faster than light.', at: 2 },
            { k: '03 · Intrinsic', head: 'Like mass and charge', body: 'Spin obeys the commutators of Lesson 4.9 and carries a magnetic moment, but no motion through space produces it.', at: 3 }
          ]
        },
        say: [
          'It is tempting to picture the electron as a tiny spinning ball. Two facts rule that out.',
          'First, Lesson 4.2 showed that a wave function of angle must return to itself after one full turn, which forces a whole-number m. Spin has m equal to one half.',
          'Second, every experiment so far finds the electron smaller than ten to the minus eighteen meters. A ball that small would need its surface to move far faster than light.',
          'So spin is simply an angular momentum, obeying the commutators of Lesson 4.9, that belongs to the particle like its mass and its charge.'
        ]
      },
      {
        section: 'Spinors',
        show: {
          type: 'eq', title: 'A spin state is two complex numbers',
          lines: [
            { tex: '\\ket{\\uparrow} = \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}, \\qquad \\ket{\\downarrow} = \\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix}', note: 'spin up and spin down along $z$: orthonormal', at: 1 },
            { tex: '\\chi = a\\ket{\\uparrow} + b\\ket{\\downarrow} = \\begin{pmatrix} a \\\\ b \\end{pmatrix}', note: '$a$ and $b$ complex: a spinor', at: 2 },
            { tex: '\\braket{\\chi}{\\chi} = |a|^2 + |b|^2 = 1', note: 'normalized (M3.3)', at: 3 },
            { tex: 'P\\big(S_z = +\\tfrac{\\hbar}{2}\\big) = |a|^2, \\qquad P\\big(S_z = -\\tfrac{\\hbar}{2}\\big) = |b|^2', note: 'the measurement rule (3.6)', at: 4, box: true }
          ]
        },
        say: [
          'How do we write down the state of a spin?',
          'Spin up and spin down along z are eigenstates of one observable with different eigenvalues, so they are orthogonal: the columns one, zero and zero, one.',
          'Any spin state is a combination, a times spin up plus b times spin down, with complex numbers a and b. This column is called a spinor, often named chi.',
          'As in Lesson M3.3, a state must have length one: the squared sizes of its components add to one.',
          'The measurement rule of Lesson 3.6 then gives the odds along z: the size of a, squared, for up, and the size of b, squared, for down.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'What the phases do',
          draw(g, s) {
            const c = g.c;
            const u = 150, P1 = [250, 410], P2 = [600, 410];
            const plane = (P, key, lab) => {
              g.line(P[0] - 170, P[1], P[0] + 170, P[1], { color: c.axis, width: 1.5 });
              g.line(P[0], P[1] + 170, P[0], P[1] - 170, { color: c.axis, width: 1.5 });
              g.circle(P[0], P[1], u, { color: c.grid, width: 1.5 });
              g.text('Re', P[0] + 170, P[1] + 20, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
              g.text('Im', P[0] + 10, P[1] - 160, { font: 'mono', size: 15, color: c.fg3 });
              g.tex(key, lab, P[0], P[1] - 205, { size: 30 });
            };
            plane(P1, 'pa', a_lab()); plane(P2, 'pb', b_lab());
            function a_lab() { return '\\text{component } a'; }
            function b_lab() { return '\\text{component } b'; }
            const rot = (z, t) => [z[0] * Math.cos(t) - z[1] * Math.sin(t), z[0] * Math.sin(t) + z[1] * Math.cos(t)];
            const t1 = since(s, 1), t2 = since(s, 2);
            const w = 0.9, alEnd = s.cue >= 2 ? w * (s.cues[2] - s.cues[1]) : w * Math.max(0, t1);
            const phi = s.cue >= 2 ? w * (s.cue >= 3 ? s.cues[3] - s.cues[2] : t2) : 0;
            const A0 = [2 / 3, 0], B0 = [1 / 3, -2 / 3];
            const tip = (P, z) => [P[0] + u * z[0], P[1] - u * z[1]];
            const vec = (P, z, col, wd, al) => { const q = tip(P, z); g.arrow(P[0], P[1], q[0], q[1], { color: col, width: wd || 5, head: 18, alpha: al === undefined ? 1 : al }); };
            let PA, PB;
            if (s.cue < 3) {
              const a = rot(A0, alEnd), b = rot(B0, alEnd + phi);
              vec(P1, a, c.purple); vec(P2, b, c.purple);
              PA = a[0] * a[0] + a[1] * a[1]; PB = b[0] * b[0] + b[1] * b[1];
            } else {
              const a3 = g.alpha(s, 3), r = Math.SQRT1_2;
              vec(P1, [r, 0], c.teal, 5, a3); vec(P1, [r, 0], c.purple, 3, a3);
              vec(P2, [r, 0], c.purple, 5, a3); vec(P2, [-r, 0], c.teal, 5, a3);
              g.text('the same for both', P1[0] + 6, P1[1] + 34, { font: 'mono', size: 16, color: c.fg2, alpha: a3 });
              g.tex('c1', '\\chi_1', P2[0] + u * r + 16, P2[1] - 30, { size: 28, color: c.purple, alpha: a3 });
              g.tex('c2', '\\chi_2', P2[0] - u * r - 16, P2[1] - 30, { size: 28, color: c.teal, alpha: a3 });
              PA = 0.5; PB = 0.5;
            }
            // the odds along z
            const bx = 905, bw = 76, bh = 300, by = 570;
            [[PA, 'P(\\uparrow)', 'ba'], [PB, 'P(\\downarrow)', 'bb']].forEach(([p, lab, key], i) => {
              const x = bx + i * 140;
              g.rect(x, by - bh, bw, bh, { fill: c.grid });
              g.rect(x, by - bh * p, bw, bh * p, { fill: i ? c.sky : c.purple });
              g.text(p.toFixed(2), x + bw / 2, by - bh - 22, { font: 'mono', size: 20, color: c.fg, align: 'center' });
              g.tex(key, lab, x + bw / 2, by + 30, { size: 26, color: c.fg2 });
            });
            g.text('odds along z', bx + 108, 220, { font: 'heading', size: 19, color: c.fg2, align: 'center' });
            const cap = [
              ['k0', '\\chi = \\tfrac13\\begin{pmatrix} 2 \\\\ 1 - 2i \\end{pmatrix}', 0],
              ['k1', '\\chi \\to e^{i\\alpha}\\chi: \\ \\text{the same state}', 1],
              ['k2', 'b \\to e^{i\\phi}\\,b: \\ \\text{a different state, same odds along } z', 2],
              ['k3', '\\braket{\\chi_1}{\\chi_2} = \\tfrac12\\big(1\\cdot 1 + 1\\cdot(-1)\\big) = 0', 3]
            ];
            cap.forEach(([key, tx, k]) => g.tex(key, tx, 430, 650, { size: 26, alpha: s.cue === k ? g.alpha(s, k) : 0 }));
          }
        },
        say: [
          'Take the spinor one third times the column two, one minus two i, drawn as two arrows, one complex plane for each component. The bars are its odds along z: the squared sizes, four ninths and five ninths.',
          'Multiply the whole spinor by one phase: both arrows turn together, and the bars do not move. An overall phase changes no prediction at all, so it is the same state.',
          'Now turn only the second arrow. The bars still do not move, but this is a different state: the phase between the two components is physical.',
          'The starkest case is a pair: the column one, one, and the column one, minus one, each over root two. Along z they look identical, yet their inner product is zero.'
        ],
        ask: { q: 'The spinors $\\chi_1 = \\tfrac{1}{\\sqrt2}(1, 1)$ and $\\chi_2 = \\tfrac{1}{\\sqrt2}(1, -1)$ give the same odds for $S_z$. Are they the same physical state?', choices: ['Yes: their components have the same sizes', 'Yes: they differ only by an overall phase', 'No: they are orthogonal, so some measurement tells them apart with certainty', 'No: one of them is not normalized'], answer: 2, explain: 'They differ by a relative phase of $-1$ on the second component, not by an overall phase. Their inner product is $\\tfrac12(1 - 1) = 0$, so they are orthogonal, as different as two states can be: a measurement whose eigenstates they are separates them every time. The next lesson shows that this measurement is the spin along $x$.' }
      },
      {
        show: {
          type: 'eq', title: 'The matrix for $S_z$',
          lines: [
            { tex: 'S_z\\ket{\\uparrow} = +\\tfrac{\\hbar}{2}\\ket{\\uparrow}, \\qquad S_z\\ket{\\downarrow} = -\\tfrac{\\hbar}{2}\\ket{\\downarrow}', note: 'eigenvalues and eigenvectors', at: 0 },
            { tex: 'S_z = \\tfrac{\\hbar}{2}\\ket{\\uparrow}\\bra{\\uparrow} - \\tfrac{\\hbar}{2}\\ket{\\downarrow}\\bra{\\downarrow}', note: 'spectral decomposition (M3.6)', at: 1 },
            { tex: '\\ket{\\uparrow}\\bra{\\uparrow} = \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}\\begin{pmatrix} 1 & 0 \\end{pmatrix} = \\begin{pmatrix} 1 & 0 \\\\ 0 & 0 \\end{pmatrix}, \\quad \\ket{\\downarrow}\\bra{\\downarrow} = \\begin{pmatrix} 0 & 0 \\\\ 0 & 1 \\end{pmatrix}', note: 'column times row', at: 2, size: 30 },
            { tex: 'S_z = \\frac{\\hbar}{2}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}', at: 3, box: true }
          ]
        },
        say: [
          'Next, the operator. S z multiplies spin up by plus h-bar over two, and spin down by minus h-bar over two.',
          'Recall the spectral decomposition of Lesson M3.6: a Hermitian matrix is the sum of its eigenvalues, each times the projector onto its eigenvector.',
          'Each projector is a column times a row. Spin up puts a one in the top left corner, and spin down a one in the bottom right.',
          'Weight them by the eigenvalues and add: S z is h-bar over two times the diagonal matrix with entries one and minus one.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The average of $S_z$', size: 'sm',
          lines: [
            { tex: '\\expval{S_z} = \\chi^\\dagger S_z\\,\\chi = \\begin{pmatrix} a^* & b^* \\end{pmatrix}\\frac{\\hbar}{2}\\begin{pmatrix} a \\\\ -b \\end{pmatrix}', note: 'act with $S_z$ first', at: 0 },
            { tex: '= \\frac{\\hbar}{2}\\big(a^*a - b^*b\\big) = \\frac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)', note: 'row times column', at: 1 },
            { tex: '= \\big(+\\tfrac{\\hbar}{2}\\big)|a|^2 + \\big(-\\tfrac{\\hbar}{2}\\big)|b|^2', note: 'each outcome times its probability (M2.1)', at: 2 },
            { tex: '\\chi = \\tfrac13\\begin{pmatrix} 2 \\\\ 1 - 2i \\end{pmatrix}: \\quad \\expval{S_z} = \\frac{\\hbar}{2}\\Big(\\frac49 - \\frac59\\Big) = -\\frac{\\hbar}{18}', at: 3, box: true }
          ]
        },
        say: [
          'Now averages are mechanical. The average of S z is chi dagger, times S z, times chi. S z acting first gives h-bar over two times the column a, minus b.',
          'The row a star, b star then gives h-bar over two, times the size of a squared minus the size of b squared.',
          'That is the plain meaning of an average from Lesson M2.1: each outcome times its probability, added up.',
          'For our example, four ninths minus five ninths gives minus h-bar over eighteen. Yet every single atom gives plus or minus h-bar over two.'
        ],
        hold: 1
      },
      {
        section: 'Measuring twice',
        show: { type: 'sim', title: 'One analyzer, then two', sim: 'sternGerlach', config: { preset: 'single', rate: 12, warm: 60 }, cues: { 2: { preset: 'zz' } } },
        say: [
          'Here is the experiment as a simulation: one analyzer, a Stern-Gerlach magnet along z, fed by atoms with random spins.',
          'About half the atoms come out in the plus beam and half in the minus beam.',
          'Now block the minus beam, and send the plus beam into a second analyzer along z.',
          'Every atom comes out plus again. The first measurement left each atom spin up, so measuring again gives the same answer.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A field that grows with height pushes a magnet by $F_z = \\mu_z\\,\\partial B_z/\\partial z$. Silver atoms land in two spots, so $S_z$ has just two values.',
            'That makes $s = \\tfrac12$: $S_z = \\pm\\tfrac12\\hbar$ and $S^2 = \\tfrac34\\hbar^2$. Spin is intrinsic, not an orbit or a spinning ball.',
            'A spin state is a spinor $\\chi = a\\ket{\\uparrow} + b\\ket{\\downarrow}$ with $|a|^2 + |b|^2 = 1$. An overall phase is invisible; a relative phase is not.',
            '$S_z = \\tfrac{\\hbar}{2}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ and $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)$. A second $z$ measurement repeats the first.'
          ]
        },
        say: [
          'To recap.',
          'A field that grows with height pushes a magnet in proportion to mu z, and silver atoms land in just two spots.',
          'So s is one half: S z is plus or minus one half h-bar, and S squared is three quarters h-bar squared.',
          'A spin state is a spinor, two complex numbers whose squared sizes give the odds. An overall phase is invisible; a relative phase is not.',
          'S z is a diagonal matrix, whose average is h-bar over two times the difference of the odds. Next lesson: spin along any direction.'
        ]
      }
    ],
    explore: [
      {
        sim: 'sternGerlach', title: 'Stern–Gerlach analyzers',
        config: { preset: 'single' },
        intro: 'A source sends atoms with random spin directions into a chain of up to three analyzers. Each analyzer measures the spin component along its axis, drawn end on above it as an angle from $z$; an analyzer that is not the last sends one beam on and blocks the other. Every outcome is drawn at random with the quantum probabilities. In this lesson keep every axis at $0^\\circ$, along $z$.',
        tasks: [
          'With **One analyzer** selected, predict the fraction of atoms in each beam before you look. Then press **+1000 atoms** a few times and compare the counts with the **predicted P(+)** readout.',
          'Choose **z then z** and predict the two final counts. Then set **Analyzer 1 sends on** to the **− beam** and predict again before you look.',
          'Set **Analyzers in the chain** to **Three**, with every axis at $0^\\circ$ and the first two sending on the + beam. Predict what reaches the last detectors, and explain in one sentence why repeated $z$ measurements agree.',
          'With three analyzers along $z$, make the first send on the + beam and the second send on the − beam. Predict how many atoms reach the third analyzer, then check the **blocked** counts.',
          'A preview of the next lesson: choose **z then x**. Before you look, decide whether the second analyzer can predict each atom with certainty. Then watch the counts.'
        ]
      },
      {
        sim: 'q4cSpinor', title: 'A spinor as two complex numbers',
        config: { a: [0.6, 0], b: [0, 0.8], axes: 'z' },
        intro: 'A spin state is the column $\\chi = (a, b)$. Drag the tip of either arrow to set $a$ and $b$; the circle in each plane has radius 1. The bars give the odds of spin up, computed from the normalized state $\\chi/\\sqrt{|a|^2 + |b|^2}$. The sphere shows the direction the state points, which the next lesson explains.',
        tasks: [
          'Drag the tips to a new state whose $|a|^2 + |b|^2$ still reads 1. Before you look at the bar, predict P(up along z) from the length of $a$ alone.',
          'Press **Multiply by i** a few times. Which arrows, readouts, and bars change, and which do not? Explain why an overall phase is not physical.',
          'Choose **up along x** from the menu, then drag only the tip of $b$ once around its circle, keeping its length. Does the $z$ bar move? Does the arrow on the sphere? What does that say about the relative phase?',
          'Set $a = 0.6$ and $b = 0.8i$. Predict $\\expval{S_z}$ in units of $\\hbar$ before you read it. Then press **Flip the sign of b** and predict again.',
          'Turn on **Show the odds along x and y**, then compare **up along x** with **down along x**. Along $z$ they look identical. Which bar tells them apart?'
        ]
      }
    ],
    examples: [
      {
        title: 'Normalizing a spinor and reading its odds',
        prompt: 'A source prepares electrons in the spin state $\\chi = A\\begin{pmatrix} 1 + i \\\\ 2 - i \\end{pmatrix}$. (a) Find $A$. (b) Find the probabilities of spin up and spin down along $z$. (c) Of 14,000 electrons sent through a $z$ analyzer, about how many go each way? (d) Find $\\expval{S_z}$ and check it with the matrix.',
        steps: [
          '**Squared sizes.** $|1 + i|^2 = 1^2 + 1^2 = 2$ and $|2 - i|^2 = 2^2 + 1^2 = 5$.',
          '**Normalize.** $|A|^2(2 + 5) = 1$, so $|A|^2 = \\tfrac17$. Take $A = \\tfrac{1}{\\sqrt7}$; any phase on $A$ describes the same state.',
          '**Probabilities.** $P(\\uparrow) = \\tfrac27 \\approx 0.286$ and $P(\\downarrow) = \\tfrac57 \\approx 0.714$. They add to one.',
          '**Counts.** On average $14\\,000 \\times \\tfrac27 = 4000$ go up and $10\\,000$ go down. A real run scatters around these numbers, typically by about $\\sqrt{14\\,000 \\times \\tfrac27 \\times \\tfrac57} \\approx 53$: the standard deviation $\\sqrt{Np(1 - p)}$ of a count of $N$ independent trials, a result from statistics that we use without proof.',
          '**Average from the odds.** $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(\\tfrac27 - \\tfrac57\\big) = -\\tfrac{3}{14}\\hbar \\approx -0.214\\,\\hbar$.',
          '**Check with the matrix.** $S_z\\chi = \\tfrac{\\hbar}{2}\\tfrac{1}{\\sqrt7}\\begin{pmatrix} 1 + i \\\\ -(2 - i) \\end{pmatrix}$, so $\\chi^\\dagger S_z\\chi = \\tfrac{\\hbar}{2}\\cdot\\tfrac17\\big[(1 - i)(1 + i) - (2 + i)(2 - i)\\big] = \\tfrac{\\hbar}{2}\\cdot\\tfrac{2 - 5}{7} = -\\tfrac{3}{14}\\hbar$. It agrees.'
        ],
        takeaway: 'Normalize first, by dividing by the square root of the sum of squared sizes. Then the squared sizes are the probabilities, and an average is each outcome times its probability, added up.'
      },
      {
        title: 'What one analyzer can and cannot tell you',
        prompt: 'A source prepares every electron in the same unknown spin state. A $z$ analyzer sends 3,600 of 10,000 electrons up and 6,400 down. (a) What can you say about the spinor $\\chi = (a, b)$? (b) Find $\\expval{S_z}$. (c) Can the $z$ analyzer alone tell you the state?',
        steps: [
          '**Estimate the probabilities.** $P(\\uparrow) \\approx \\tfrac{3600}{10\\,000} = 0.36$ and $P(\\downarrow) \\approx 0.64$.',
          '**Sizes of the components.** $|a|^2 = 0.36$ and $|b|^2 = 0.64$, so $|a| = 0.6$ and $|b| = 0.8$.',
          '**The average.** $\\expval{S_z} = \\tfrac{\\hbar}{2}(0.36 - 0.64) = -0.14\\,\\hbar$.',
          '**Every spinor that fits.** Write $a = 0.6\\,e^{i\\alpha}$ and $b = 0.8\\,e^{i\\beta}$. Then $\\chi = e^{i\\alpha}\\begin{pmatrix} 0.6 \\\\ 0.8\\,e^{i(\\beta - \\alpha)} \\end{pmatrix}$.',
          '**Drop the overall phase.** It changes no prediction, so the data fit $\\chi = \\begin{pmatrix} 0.6 \\\\ 0.8\\,e^{i\\phi} \\end{pmatrix}$ with any relative phase $\\phi$: a whole circle of different states.',
          '**The answer to (c).** No. A $z$ analyzer measures only the sizes $|a|$ and $|b|$. The relative phase $\\phi$ is physical, but finding it takes measurements along other axes, which the next lesson supplies.'
        ],
        takeaway: 'Counts along one axis fix the sizes of the two components but never their relative phase. Pinning down a spin state takes measurements along more than one axis.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Counting spots', prompt: 'Each atom in a beam carries an angular momentum with quantum number $j = \\tfrac52$ (the number called $l$ in Lesson 4.10, which may be a half-integer), and a magnetic moment in proportion to it. Into how many spots does a Stern–Gerlach magnet split the beam?', answer: 6, tolAbs: 0.01, hints: ['Each allowed value of $m$ gives one spot. How many values run from $-j$ to $j$ in steps of one?'], solution: 'The allowed values are $m = -\\tfrac52, -\\tfrac32, -\\tfrac12, \\tfrac12, \\tfrac32, \\tfrac52$: that is $2j + 1 = 6$ spots. A half-integer $j$ always gives an even number of spots, an integer $j$ an odd number.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Odds from a spinor', prompt: 'An electron is in the spin state $\\chi = \\tfrac{1}{\\sqrt6}\\begin{pmatrix} 1 + i \\\\ 2 \\end{pmatrix}$. What is the probability that a measurement of $S_z$ gives $+\\hbar/2$?', answer: 0.3333, tol: 0.01, hints: ['$P(\\uparrow) = |a|^2$, and $|1 + i|^2 = 1^2 + 1^2$.'], solution: '$P(\\uparrow) = \\dfrac{|1 + i|^2}{6} = \\dfrac{2}{6} = \\dfrac13$. Check: $P(\\downarrow) = \\tfrac46$, and the two add to one.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Normalizing', prompt: 'Find the positive constant $A$ that normalizes $\\chi = A\\begin{pmatrix} 1 - i \\\\ 3 \\end{pmatrix}$.', answer: 0.30151, tol: 0.005, hints: ['You need $|A|^2\\big(|1 - i|^2 + |3|^2\\big) = 1$.'], solution: '$|1 - i|^2 = 2$ and $|3|^2 = 9$, so $|A|^2 \\cdot 11 = 1$ and $A = \\dfrac{1}{\\sqrt{11}} \\approx 0.302$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'The size of spin', prompt: 'Which statement about $S^2$ for a single electron is true?', choices: ['$S^2 = \\tfrac14\\hbar^2$, the square of $S_z$', '$S^2 = \\tfrac34\\hbar^2$ in every spin state', '$S^2$ depends on the spinor, like $\\expval{S_z}$', '$S^2 = \\hbar^2$, since $s(s + 1) = 1$'], answer: 1, why: ['That is $S_z^2$ alone. $S^2$ also includes $S_x^2$ and $S_y^2$.', 'Right: $s(s + 1)\\hbar^2 = \\tfrac12\\cdot\\tfrac32\\,\\hbar^2 = \\tfrac34\\hbar^2$, and every spinor has $s = \\tfrac12$.', 'Every electron has $s = \\tfrac12$, so $S^2$ has the same value in every spin state.', 'For $s = \\tfrac12$, $s(s + 1) = \\tfrac34$, not 1.'], hints: ['Use $S^2 = s(s + 1)\\hbar^2$ with $s = \\tfrac12$.'], solution: '$S^2 = s(s + 1)\\hbar^2 = \\tfrac34\\hbar^2$, the same for every electron in every spin state. The largest $z$ component, $\\tfrac12\\hbar$, is smaller than $|\\vb S| = \\tfrac{\\sqrt3}{2}\\hbar$, so the spin never points exactly along $z$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'An average', prompt: 'An electron is in the state $\\chi = \\tfrac{1}{\\sqrt{14}}\\begin{pmatrix} 3 \\\\ 2 - i \\end{pmatrix}$. What average value of $S_z$ would a long run of measurements give? Answer in units of $\\hbar$.', answer: 0.142857, tol: 0.01, units: '$\\hbar$', hints: ['First find $|a|^2$ and $|b|^2$.', 'Then $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)$.'], solution: '$|a|^2 = \\tfrac{9}{14}$ and $|b|^2 = \\tfrac{|2 - i|^2}{14} = \\tfrac{5}{14}$. So $\\expval{S_z} = \\tfrac{\\hbar}{2}\\cdot\\tfrac{9 - 5}{14} = \\tfrac{\\hbar}{7} \\approx 0.143\\,\\hbar$. Each measurement gives $\\pm\\tfrac12\\hbar$; only the average is this small.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'A family of states', prompt: 'A spin is in the state $\\chi = \\begin{pmatrix} \\cos\\beta \\\\ e^{i\\gamma}\\sin\\beta \\end{pmatrix}$, with $\\beta$ and $\\gamma$ real. Find $\\expval{S_z}$ in units of $\\hbar$. Enter it in terms of `beta` (and `gamma`, if it appears).', answer: 'cos(2*beta)/2', vars: { beta: [0.1, 1.5], gamma: [0.1, 3] }, placeholder: 'cos(...)/2', hints: ['$|e^{i\\gamma}\\sin\\beta|^2 = \\sin^2\\beta$, because $|e^{i\\gamma}| = 1$.', 'Then use $\\cos^2\\beta - \\sin^2\\beta = \\cos 2\\beta$.'], solution: '$|a|^2 = \\cos^2\\beta$ and $|b|^2 = |e^{i\\gamma}|^2\\sin^2\\beta = \\sin^2\\beta$. So $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(\\cos^2\\beta - \\sin^2\\beta\\big) = \\tfrac{\\hbar}{2}\\cos 2\\beta$. The phase $\\gamma$ drops out: no $z$ measurement can see it. Check: $\\beta = 0$ is spin up, with average $+\\tfrac{\\hbar}{2}$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Odds from an average', prompt: 'Many electrons are prepared in the same spin state, and a long run of $S_z$ measurements gives the average $\\expval{S_z} = 0.3\\,\\hbar$. What fraction of the measurements gave spin up?', answer: 0.8, tol: 0.01, hints: ['Write $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(P_\\uparrow - P_\\downarrow\\big)$ and use $P_\\uparrow + P_\\downarrow = 1$.'], solution: 'With $P_\\downarrow = 1 - P_\\uparrow$: $\\tfrac{\\hbar}{2}(2P_\\uparrow - 1) = 0.3\\,\\hbar$, so $2P_\\uparrow - 1 = 0.6$ and $P_\\uparrow = 0.8$. Check: $\\tfrac12(0.8 - 0.2) = 0.3$.' },
      { id: 'p8', level: 3, type: 'multi', tag: 'Same state?', prompt: 'Select every spinor that describes the same physical state as $\\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}$.', choices: ['$\\tfrac{1}{\\sqrt2}\\begin{pmatrix} i \\\\ -1 \\end{pmatrix}$', '$\\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}$', '$\\tfrac{1}{\\sqrt2}\\begin{pmatrix} -1 \\\\ -i \\end{pmatrix}$', '$\\tfrac{1}{\\sqrt2}\\begin{pmatrix} i \\\\ 1 \\end{pmatrix}$', '$\\tfrac12\\begin{pmatrix} 1 + i \\\\ -1 + i \\end{pmatrix}$'], answer: [0, 2, 4], hints: ['Two spinors describe the same state when one is the other times a single phase $e^{i\\alpha}$.', 'Divide the second component by the first in each case and compare with $i$.'], solution: 'The ratio of second component to first is $i$ for the original. (a) $-1/i = i$: same state; it is $i$ times the original. (b) Ratio $-i$: a different state, orthogonal to the original. (c) Ratio $(-i)/(-1) = i$: same state, $-1$ times the original. (d) Ratio $1/i = -i$: different; it is $i$ times option (b). (e) Ratio $\\tfrac{-1 + i}{1 + i} = \\tfrac{(-1 + i)(1 - i)}{2} = \\tfrac{2i}{2} = i$, and the sizes give $\\tfrac14(2 + 2) = 1$: same state, $\\tfrac{1 + i}{\\sqrt2} = e^{i\\pi/4}$ times the original. A spin state is fixed by the sizes of its components and their relative phase.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The spread of S_z', prompt: 'For a normalized spinor $\\chi = (a, b)$, show that the standard deviation of $S_z$ is $\\sigma_{S_z} = \\hbar\\,|a|\\,|b|$. Which states have no spread, and which have the largest?', hints: ['Recall from Lesson M2.2 that $\\sigma^2 = \\expval{S_z^2} - \\expval{S_z}^2$.', '$S_z^2 = \\tfrac{\\hbar^2}{4}I$, because each outcome squared is $\\tfrac{\\hbar^2}{4}$. Then use $|a|^2 + |b|^2 = 1$ and factor a difference of squares.'], solution: 'Squaring the diagonal matrix gives $S_z^2 = \\tfrac{\\hbar^2}{4}\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$, so $\\expval{S_z^2} = \\tfrac{\\hbar^2}{4}\\big(|a|^2 + |b|^2\\big) = \\tfrac{\\hbar^2}{4}$. With $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)$: $\\sigma^2 = \\tfrac{\\hbar^2}{4}\\Big[\\big(|a|^2 + |b|^2\\big)^2 - \\big(|a|^2 - |b|^2\\big)^2\\Big]$, where we replaced $1$ by $\\big(|a|^2 + |b|^2\\big)^2$. A difference of squares $X^2 - Y^2 = (X + Y)(X - Y)$ gives $\\big(2|a|^2\\big)\\big(2|b|^2\\big) = 4|a|^2|b|^2$. So $\\sigma^2 = \\hbar^2|a|^2|b|^2$ and $\\sigma = \\hbar|a||b|$. The spread is zero only when $a = 0$ or $b = 0$, that is for spin down or spin up, the eigenstates of $S_z$. Given $|a|^2 + |b|^2 = 1$, the product $|a||b|$ is largest when $|a| = |b| = \\tfrac{1}{\\sqrt2}$, giving $\\sigma = \\tfrac{\\hbar}{2}$: the results then split half and half between $\\pm\\tfrac{\\hbar}{2}$.' }
    ],
    keyIdeas: [
      'A magnetic field that changes with height pushes a small magnet with $F_z = \\mu_z\\,\\partial B_z/\\partial z$, so the deflection measures one component of the moment.',
      'Silver atoms in the Stern–Gerlach experiment land in two spots, never between: the $z$ component of the outer electron’s angular momentum has just two values. That angular momentum is spin, with $s = \\tfrac12$.',
      'For spin one-half, $S_z = \\pm\\tfrac12\\hbar$ and $S^2 = \\tfrac34\\hbar^2$ always. Spin is not an orbit or a spinning ball: no wave function of angle has half-integer $m$.',
      'A spin state is a spinor $\\chi = a\\ket{\\uparrow} + b\\ket{\\downarrow}$ with $|a|^2 + |b|^2 = 1$, and $P(\\uparrow) = |a|^2$. An overall phase changes nothing; a relative phase is physical.',
      'In the basis $\\ket{\\uparrow}, \\ket{\\downarrow}$, $S_z = \\tfrac{\\hbar}{2}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ and $\\expval{S_z} = \\tfrac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)$. A repeated $z$ measurement gives the same answer.'
    ],
    equations: [
      { label: 'Force on a magnetic moment', tex: 'F_z = \\mu_z\\,\\pdv{B_z}{z}' },
      { label: 'Spin one-half', tex: 'S_z = \\pm\\tfrac12\\hbar, \\qquad S^2 = \\tfrac34\\hbar^2' },
      { label: 'A spinor', tex: '\\chi = a\\ket{\\uparrow} + b\\ket{\\downarrow} = \\begin{pmatrix} a \\\\ b \\end{pmatrix}, \\quad |a|^2 + |b|^2 = 1' },
      { label: 'The z component', tex: 'S_z = \\frac{\\hbar}{2}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}, \\quad \\expval{S_z} = \\frac{\\hbar}{2}\\big(|a|^2 - |b|^2\\big)' }
    ],
    terms: [
      { term: 'Magnetic moment', def: 'The vector $\\boldsymbol{\\mu}$ that sums up the strength and direction of a small magnet. Its energy in a field is $-\\boldsymbol{\\mu}\\cdot\\vb B$.' },
      { term: 'Stern–Gerlach analyzer', def: 'A magnet whose field changes rapidly with height. It sends atoms up or down according to the component of their moment along its axis, and so measures that component.' },
      { term: 'Spin', def: 'Angular momentum that belongs to a particle itself, obeying the angular momentum commutators without any motion through space. Electrons, protons, and neutrons have $s = \\tfrac12$.' },
      { term: 'Spin up, spin down', def: 'The eigenstates $\\ket{\\uparrow}$ and $\\ket{\\downarrow}$ of $S_z$, with eigenvalues $+\\tfrac12\\hbar$ and $-\\tfrac12\\hbar$.' },
      { term: 'Spinor', def: 'A column $\\chi = (a, b)$ of two complex numbers describing a spin-one-half state, normalized so that $|a|^2 + |b|^2 = 1$.' },
      { term: 'Relative phase', def: 'The phase of one component of a state compared with another. Unlike an overall phase, it changes the state and the predictions of some measurements.' }
    ],
    further: [
      'B. Friedrich and D. Herschbach, “Stern and Gerlach: How a bad cigar helped reorient atomic physics,” *Physics Today*, December 2003, tells the story of the experiment.',
      'The next lesson, 4.12, builds $S_x$ and $S_y$ from the ladder operators and finds the spin along any direction.'
    ]
  });

  // =====================================================================================
  // 4.12  Spin one-half: Pauli matrices and any direction
  // =====================================================================================
  QM.lesson({
    id: 'q4l12',
    title: 'Spin one-half: Pauli matrices and any direction',
    hook: 'The spin along any axis, and what sequences of measurements do.',
    objectives: [
      'Build $S_x$ and $S_y$ for spin one-half from the ladder operators, and use the Pauli matrices and their products.',
      'Find the eigenvalues and eigenvectors of $S_x$, $S_y$, and the spin component $S_{\\vu n}$ along any direction.',
      'Use $P = \\cos^2(\\theta/2) = \\tfrac12(1 + \\vu m\\cdot\\vu n)$ to predict what analyzers in a row do, and explain why each analyzer erases what came before.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.12', title: 'Spin one-half: Pauli matrices and any direction', sub: 'Three matrices, every axis, and measurements in a row' },
        say: [
          'Last lesson gave us the spin along z: two outcomes, and a diagonal matrix.',
          'But an analyzer can point any way. This lesson finds the spin along every direction, and follows atoms through analyzers in a row.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The ladder operators $S_+$ and $S_-$ for spin one-half', '$S_x$, $S_y$, and the three Pauli matrices', 'Spin along $x$ and along $y$', 'Spin along any direction, and the half-angle rule', 'Analyzers in a row'] },
        say: [
          'Here is the plan.',
          'First, the ladder operators for spin one half.',
          'From them come S x and S y, and three matrices named after Pauli.',
          'Then the states with definite spin along x and along y.',
          'Next, the spin along any direction, and a rule with half the angle.',
          'Finally, atoms sent through analyzers in a row.'
        ],
        hold: 1
      },
      {
        section: 'The other components',
        show: {
          type: 'canvas', title: 'Recall: the ladder, with two rungs',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            const x0 = 150, x1 = 400, yU = 290, yD = 500, xm = (x0 + x1) / 2;
            g.line(x0, yU, x1, yU, { color: c.fg, width: 4, alpha: a0 });
            g.line(x0, yD, x1, yD, { color: c.fg, width: 4, alpha: a0 });
            g.line(x0, 185, x1, 185, { color: c.grid, width: 2, alpha: a0 });
            g.line(x0, 605, x1, 605, { color: c.grid, width: 2, alpha: a0 });
            g.text('no rung above', x0, 166, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            g.text('no rung below', x0, 628, { font: 'mono', size: 15, color: c.fg3, alpha: a0 });
            g.tex('ru', 'm = +\\tfrac12: \\ \\ket{\\uparrow}', x1 + 18, yU, { size: 25, anchor: 'w', alpha: a0 });
            g.tex('rd', 'm = -\\tfrac12: \\ \\ket{\\downarrow}', x1 + 18, yD, { size: 25, anchor: 'w', alpha: a0 });
            // the steps, each drawn as it is named
            const grow = (k, d) => ease(since(s, k) / (d || 1.1));
            const step = (x, ya, yb, col, f, al) => { if (f <= 0) return; g.arrow(x, ya, x, ya + (yb - ya) * f, { color: col, width: 4, head: 16, alpha: al }); };
            step(x0 + 45, yD - 10, yU + 12, c.purple, grow(3), a3);
            g.tex('sp', 'S_+:\\ \\times\\hbar', x0 + 35, (yU + yD) / 2, { size: 23, color: c.purple, anchor: 'e', alpha: a3 });
            step(x1 - 45, yU + 10, yD - 12, c.teal, grow(4), a4);
            g.tex('sm', 'S_-:\\ \\times\\hbar', x1 - 35, (yU + yD) / 2, { size: 23, color: c.teal, anchor: 'w', alpha: a4 });
            step(xm, yU - 10, 197, c.purple, grow(4, 0.8), 0.7 * a4);
            step(xm, yD + 10, 593, c.teal, grow(4, 0.8), 0.7 * a4);
            g.tex('z1', '0', xm + 22, 205, { size: 26, color: c.coral, alpha: a4 });
            g.tex('z2', '0', xm + 22, 585, { size: 26, color: c.coral, alpha: a4 });
            // the formulas
            const X = 640;
            g.tex('f1', 'S_\\pm = S_x \\pm iS_y', X, 215, { size: 28, anchor: 'w', alpha: dimAt(g, s, 1) });
            g.text('Lesson 4.9', X + 270, 215, { font: 'mono', size: 15, color: c.fg3, alpha: dimAt(g, s, 1) });
            g.tex('f2', 'S_\\pm\\ket{s\\,m} = \\hbar\\sqrt{s(s + 1) - m(m \\pm 1)}\\;\\ket{s,\\,m \\pm 1}', X, 310, { size: 25, anchor: 'w', alpha: dimAt(g, s, 2) });
            g.text('Lesson 4.10', X, 352, { font: 'mono', size: 15, color: c.fg3, alpha: dimAt(g, s, 2) });
            g.tex('f3', 'm = -\\tfrac12: \\ \\sqrt{\\tfrac34 + \\tfrac14} = 1 \\;\\Longrightarrow\\; S_+\\ket{\\downarrow} = \\hbar\\ket{\\uparrow}', X, 430, { size: 25, anchor: 'w', alpha: dimAt(g, s, 3) });
            g.tex('f4', 'S_-\\ket{\\uparrow} = \\hbar\\ket{\\downarrow}, \\qquad S_+\\ket{\\uparrow} = S_-\\ket{\\downarrow} = 0', X, 530, { size: 25, anchor: 'w', alpha: g.alpha(s, 4) });
          }
        },
        say: [
          'For spin one half, the ladder of Lesson 4.10 has just two rungs: spin up and spin down.',
          'Lesson 4.9 defined the raising and lowering operators, S x plus or minus i S y.',
          'Lesson 4.10 found the size of each step: h-bar times the square root of s times s plus one, minus m times m plus or minus one.',
          'Raising spin down has m equal to minus one half. Under the root: three quarters plus one quarter, which is one. So S plus lifts spin down to h-bar times spin up.',
          'S minus does the reverse. And there is no rung beyond either end: S plus sends spin up to zero, and S minus sends spin down to zero.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The ladders as matrices',
          lines: [
            { tex: 'S_+ = \\hbar\\begin{pmatrix} 0 & 1 \\\\ 0 & 0 \\end{pmatrix}', note: 'first column: what it does to $\\ket{\\uparrow}$; second: to $\\ket{\\downarrow}$', at: 1 },
            { tex: 'S_- = \\hbar\\begin{pmatrix} 0 & 0 \\\\ 1 & 0 \\end{pmatrix}', at: 2 },
            { tex: 'S_+\\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix} = \\hbar\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix} = \\hbar\\ket{\\uparrow}', note: 'a check', at: 3 }
          ]
        },
        say: [
          'Now write them as matrices. Recall from Lesson 3.3 that each column of a matrix is what it does to one basis state.',
          'S plus sends spin up to zero, and spin down to h-bar times spin up. So its first column is zero, and its second is h-bar, zero.',
          'S minus does the reverse: its first column is zero, h-bar, and its second column is zero.',
          'Check one: S plus times the column zero, one gives h-bar times the column one, zero, which is h-bar times spin up.'
        ]
      },
      {
        show: {
          type: 'eq', title: '$S_x$ and $S_y$ from the ladders',
          lines: [
            { tex: 'S_x = \\tfrac12\\big(S_+ + S_-\\big), \\qquad S_y = \\tfrac{1}{2i}\\big(S_+ - S_-\\big)', note: 'add, and subtract, the two definitions', at: 1 },
            { tex: 'S_x = \\frac{\\hbar}{2}\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}', at: 2 },
            { tex: 'S_y = \\frac{\\hbar}{2i}\\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix} = \\frac{\\hbar}{2}\\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}', note: '$\\tfrac1i = -i$', at: 3, box: true }
          ]
        },
        say: [
          'Now solve for S x and S y.',
          'Adding S plus and S minus cancels the i S y terms, leaving two S x. Subtracting leaves two i S y.',
          'So S x is half the sum: h-bar over two in both corners.',
          'And S y is the difference divided by two i. Dividing by i is multiplying by minus i, so S y has minus i above and plus i below, times h-bar over two.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The Pauli matrices',
          lines: [
            { tex: '\\vb S = \\frac{\\hbar}{2}\\,\\boldsymbol{\\sigma}', note: 'one factor for all three components', at: 0 },
            { tex: '\\sigma_x = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}, \\quad \\sigma_y = \\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}, \\quad \\sigma_z = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}', at: 1, box: true },
            { tex: '\\sigma_i^\\dagger = \\sigma_i, \\qquad \\Tr\\,\\sigma_i = 0', note: 'Hermitian, with trace zero', at: 2 }
          ]
        },
        say: [
          'Pull out the common factor, h-bar over two.',
          'What remains are the Pauli matrices: sigma sub x, sigma sub y, and sigma sub z. Lesson 3.11 used them as building blocks for any two by two Hermitian matrix. Here they are the spin itself.',
          'Each one is Hermitian, equal to its own conjugate transpose, as an observable must be. And each has trace zero: its diagonal entries add to zero.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Multiplying Pauli matrices',
          draw(g, s) {
            const c = g.c;
            g.tex('sq', '\\sigma_x^2 = \\sigma_y^2 = \\sigma_z^2 = I: \\qquad \\sigma_y^2 = \\begin{pmatrix} (-i)(i) & 0 \\\\ 0 & (i)(-i) \\end{pmatrix} = I', 640, 186, { size: 28, alpha: dimAt(g, s, 0) });
            const a1 = g.alpha(s, 1), cy = 330, d = 34;
            // progress through the product: staged by the narration of cue 1
            const p = s.cue > 1 ? 1 : s.cue === 1 ? s.cueP : 0;
            const bracket = (cx, al) => {
              const ctx = g.ctx;
              [-1, 1].forEach(side => {
                const x = cx + side * 62;
                ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = c.fg2; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(x, cy - 60); ctx.quadraticCurveTo(x + side * 16, cy, x, cy + 60); ctx.stroke(); ctx.restore();
              });
            };
            const mat = (key, cx, ent, al, show) => {
              bracket(cx, al);
              ent.forEach((row, r) => row.forEach((e, k) => { if (!show || show(r, k)) g.tex(key + r + k, e, cx + (k ? d : -d), cy + (r ? d : -d), { size: 28, alpha: al }); }));
            };
            const A = 250, B = 480, C = 760;
            const hi = (x, y, w, h) => g.rect(x, y, w, h, { fill: c.gold, alpha: 0.22 * a1 });
            const r0 = p >= 0.12 && p < 0.62, r1 = p >= 0.62 && p < 0.82;
            if (r0) { hi(A - 62, cy - d - 24, 124, 48); hi(B - d - 24, cy - 62, 48, 124); }
            if (r1) { hi(A - 62, cy + d - 24, 124, 48); hi(B + d - 24, cy - 62, 48, 124); }
            mat('A', A, [['0', '1'], ['1', '0']], a1);
            mat('B', B, [['0', '-i'], ['i', '0']], a1);
            g.tex('eq1', '=', 620, cy, { size: 30, alpha: a1 });
            mat('C', C, [['i', '0'], ['0', '-i']], a1, (r, k) => (r === 0 && k === 0 ? p >= 0.45 : r === 1 && k === 1 ? p >= 0.68 : p >= 0.82));
            g.tex('res', '= i\\,\\sigma_z', 850, cy, { size: 30, anchor: 'w', color: c.purple, alpha: p >= 0.82 ? a1 : 0 });
            g.tex('la', '\\sigma_x', A, cy + 92, { size: 26, color: c.fg2, alpha: a1 });
            g.tex('lb', '\\sigma_y', B, cy + 92, { size: 26, color: c.fg2, alpha: a1 });
            g.tex('w0', '\\text{top left: } 0\\cdot 0 + 1\\cdot i = i', 365, cy + 140, { size: 24, color: c.gold, alpha: r0 && p >= 0.3 ? a1 : 0 });
            g.tex('w1', '\\text{bottom right: } 1\\cdot(-i) + 0\\cdot 0 = -i', 365, cy + 140, { size: 24, color: c.gold, alpha: r1 ? a1 : 0 });
            g.tex('l2', '\\sigma_y\\sigma_x = -i\\,\\sigma_z \\quad\\Longrightarrow\\quad \\comm{\\sigma_x}{\\sigma_y} = 2i\\,\\sigma_z', 640, 520, { size: 28, alpha: dimAt(g, s, 2) });
            const a3 = g.alpha(s, 3);
            g.tex('l3', '\\comm{S_x}{S_y} = \\frac{\\hbar^2}{4}\\,2i\\,\\sigma_z = i\\hbar\\,S_z', 640, 612, { size: 28, alpha: a3 });
            g.rect(440, 578, 400, 68, { color: c.purple, width: 2, alpha: a3 });
            g.text('the commutator of Lesson 4.9', 860, 612, { font: 'body', size: 19, color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Now multiply them. Each Pauli matrix times itself is the identity. For sigma y, the diagonal entries are minus i times i and i times minus i, both equal to one.',
          'Sigma x times sigma y: the top left entry is zero times zero, plus one times i, which is i. The bottom right is minus i. So the product is i sigma z.',
          'In the other order, the product is minus i sigma z. So the commutator of sigma x and sigma y is two i sigma z.',
          'Multiply by h-bar over two, twice: the commutator of S x and S y is i h-bar S z, exactly the rule of Lesson 4.9. The matrices pass the test.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'Spin along $x$ and along $y$', size: 'sm',
          lines: [
            { tex: '\\sigma_x v = \\lambda v \\;\\Longrightarrow\\; v = \\sigma_x^2 v = \\lambda^2 v \\;\\Longrightarrow\\; \\lambda = \\pm 1', note: 'so $S_x = \\pm\\tfrac{\\hbar}{2}$, like $S_z$', at: 0 },
            { tex: '\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}\\begin{pmatrix} p \\\\ q \\end{pmatrix} = \\begin{pmatrix} q \\\\ p \\end{pmatrix} = \\pm\\begin{pmatrix} p \\\\ q \\end{pmatrix}', note: '$\\sigma_x$ swaps the entries', at: 1 },
            { tex: '\\ket{\\uparrow_x} = \\frac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ 1 \\end{pmatrix}, \\qquad \\ket{\\downarrow_x} = \\frac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -1 \\end{pmatrix}', at: 2, box: true },
            { tex: '\\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}\\begin{pmatrix} p \\\\ q \\end{pmatrix} = \\begin{pmatrix} -iq \\\\ ip \\end{pmatrix} = \\pm\\begin{pmatrix} p \\\\ q \\end{pmatrix} \\;\\Longrightarrow\\; q = \\pm ip', note: 'the same steps with $\\sigma_y$', at: 3 },
            { tex: '\\ket{\\uparrow_y} = \\frac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ i \\end{pmatrix}, \\qquad \\ket{\\downarrow_y} = \\frac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}', at: 4, box: true }
          ]
        },
        say: [
          'What can S x give? If sigma x times v is lambda v, applying sigma x again gives v equals lambda squared v. So lambda is plus or minus one.',
          'For the eigenvectors, notice that sigma x just swaps the two entries of a column. We need the swapped column to be plus or minus the original.',
          'Equal entries give plus one: spin up along x is one, one, over root two. Opposite entries give spin down along x. These are the two states from the end of last lesson.',
          'The same steps work for sigma y, which turns the column p, q into minus i q, i p. That is plus or minus the original only when q is plus or minus i p.',
          'So spin up along y is one, i, over root two, and spin down along y is one, minus i, over root two.'
        ],
        hold: 1,
        ask: { q: 'Spin up along $x$ and spin up along $y$ point along perpendicular axes. What is $\\big|\\braket{\\uparrow_x}{\\uparrow_y}\\big|^2$?', choices: ['$0$: perpendicular axes give orthogonal states', '$\\tfrac14$', '$\\tfrac12$', '$1$'], answer: 2, explain: '$\\braket{\\uparrow_x}{\\uparrow_y} = \\tfrac12\\big(1\\cdot 1 + 1\\cdot i\\big) = \\tfrac{1 + i}{2}$, whose squared size is $\\tfrac{1 + 1}{4} = \\tfrac12$. Perpendicular axes in space do not give orthogonal states. Orthogonal spin states, like $\\ket{\\uparrow_x}$ and $\\ket{\\downarrow_x}$, point in opposite directions.' }
      },
      {
        section: 'Any direction',
        show: {
          type: 'canvas', title: 'The spin along any direction',
          draw(g, s) {
            const c = g.c, cx = 300, cy = 420, S = 165;
            const pr = proj(-0.62 + 0.05 * Math.sin(0.25 * s.T), 0.32, cx, cy, S, 9);
            const a0 = g.alpha(s, 0);
            g.circle(cx, cy, S * 1.01, { color: c.axis, width: 1.5, alpha: a0 });
            curve3(g, pr, u => [Math.cos(TAU * u), Math.sin(TAU * u), 0], 90, { color: c.grid, width: 1.5, alpha: a0 });
            [[1.3, 0, 0, 'x'], [0, 1.3, 0, 'y'], [0, 0, 1.3, 'z']].forEach(([x, y, z, lab]) => {
              arrow3(g, pr, [0, 0, 0], [x, y, z], { color: c.fg3, width: 1.5, head: 10, alpha: a0 });
              const q = pr(1.1 * x, 1.1 * y, 1.1 * z); g.text(lab, q[0] + 8, q[1] - 6, { font: 'mono', size: 18, color: c.fg2, alpha: a0 });
            });
            const th = 1.0, ph = 1.9, n = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
            line3(g, pr, [n[0], n[1], n[2]], [n[0], n[1], 0], { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            line3(g, pr, [0, 0, 0], [n[0], n[1], 0], { color: c.fg3, width: 1.2, alpha: 0.7 * a0 });
            arrow3(g, pr, [0, 0, 0], n, { color: c.gold, width: 4.5, head: 17, alpha: a0 });
            const N = pr(n[0], n[1], n[2]); g.tex('n', '\\vu n', N[0] + 18, N[1] - 10, { size: 28, color: c.gold, alpha: a0 });
            curve3(g, pr, u => [0.42 * Math.sin(th * u) * Math.cos(ph), 0.42 * Math.sin(th * u) * Math.sin(ph), 0.42 * Math.cos(th * u)], 30, { color: c.gold, width: 2, alpha: a0 });
            const Lt = pr(0.55 * Math.sin(th / 2) * Math.cos(ph), 0.55 * Math.sin(th / 2) * Math.sin(ph), 0.55 * Math.cos(th / 2));
            g.tex('th', '\\theta', Lt[0] + 14, Lt[1] - 12, { size: 26, color: c.gold, alpha: a0 });
            curve3(g, pr, u => [0.5 * Math.cos(ph * u), 0.5 * Math.sin(ph * u), 0], 30, { color: c.sky, width: 2, alpha: a0 });
            const Lp = pr(0.66 * Math.cos(ph / 2), 0.66 * Math.sin(ph / 2), 0);
            g.tex('ph', '\\phi', Lp[0], Lp[1] + 16, { size: 26, color: c.sky, alpha: a0 });
            const X = 560;
            g.tex('d0', '\\vu n = \\big(\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta\\big)', X, 205, { size: 26, anchor: 'w', alpha: dimAt(g, s, 0) });
            g.text('Lesson M6.2', X, 243, { font: 'mono', size: 15, color: c.fg3, alpha: dimAt(g, s, 0) });
            g.tex('d1', 'S_{\\vu n} = \\vu n\\cdot\\vb S = \\tfrac{\\hbar}{2}\\big(n_x\\sigma_x + n_y\\sigma_y + n_z\\sigma_z\\big)', X, 300, { size: 26, anchor: 'w', alpha: dimAt(g, s, 1) });
            g.tex('d2', '= \\frac{\\hbar}{2}\\begin{pmatrix} n_z & n_x - in_y \\\\ n_x + in_y & -n_z \\end{pmatrix}', X, 405, { size: 26, anchor: 'w', alpha: dimAt(g, s, 2) });
            const a3 = g.alpha(s, 3);
            g.tex('d3', '= \\frac{\\hbar}{2}\\begin{pmatrix} \\cos\\theta & e^{-i\\phi}\\sin\\theta \\\\ e^{i\\phi}\\sin\\theta & -\\cos\\theta \\end{pmatrix}', X, 530, { size: 26, anchor: 'w', alpha: a3 });
            g.tex('d4', 'n_x \\pm in_y = \\sin\\theta\\,e^{\\pm i\\phi} \\quad (\\text{M1.3})', X + 10, 625, { size: 22, anchor: 'w', color: c.fg2, alpha: a3 });
          }
        },
        say: [
          'Now point an analyzer along any unit vector n, with polar angle theta from the z axis and azimuth phi, as in Lesson M6.2.',
          'The spin along n is n dot S: the three components, weighted by the components of n.',
          'Add the three Pauli matrices entry by entry: n z and minus n z on the diagonal, and n x minus or plus i n y in the corners.',
          'By Euler’s formula, n x plus or minus i n y is sine theta times e to the plus or minus i phi. That gives this matrix.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Its outcomes and its up state', size: 'sm',
          lines: [
            { tex: '\\begin{pmatrix} \\cos\\theta & e^{-i\\phi}\\sin\\theta \\\\ e^{i\\phi}\\sin\\theta & -\\cos\\theta \\end{pmatrix}: \\quad \\operatorname{tr} = 0, \\quad \\det = -\\cos^2\\theta - e^{-i\\phi}e^{i\\phi}\\sin^2\\theta = -1', note: 'the matrix in brackets', at: 0, size: 27 },
            { tex: '\\lambda^2 - 1 = 0 \\;\\Longrightarrow\\; \\lambda = \\pm 1: \\quad S_{\\vu n} = \\pm\\tfrac{\\hbar}{2} \\ \\text{ along every direction}', note: 'characteristic equation $\\lambda^2 - (\\operatorname{tr})\\,\\lambda + \\det = 0$ (M3.5)', at: 1 },
            { tex: '\\ket{\\uparrow_{\\vu n}} = \\begin{pmatrix} \\cos\\frac{\\theta}{2} \\\\ e^{i\\phi}\\sin\\frac{\\theta}{2} \\end{pmatrix}', note: 'half angles', at: 2, box: true },
            { tex: '\\text{row 1: } \\cos\\theta\\cos\\tfrac{\\theta}{2} + \\sin\\theta\\sin\\tfrac{\\theta}{2} = \\cos\\big(\\theta - \\tfrac{\\theta}{2}\\big) = \\cos\\tfrac{\\theta}{2}', note: 'difference formula; row 2 uses the one for sine', at: 3 },
            { tex: '\\theta = 0: \\ket{\\uparrow}; \\qquad \\big(\\tfrac{\\pi}{2}, 0\\big): \\tfrac{1}{\\sqrt2}(1, 1); \\qquad \\big(\\tfrac{\\pi}{2}, \\tfrac{\\pi}{2}\\big): \\tfrac{1}{\\sqrt2}(1, i)', note: 'the cases we know', at: 4 }
          ]
        },
        say: [
          'What can this measurement give? Take the matrix in brackets. Its trace is zero, and its determinant is minus cosine squared minus sine squared, which is minus one: the phases in the corners cancel.',
          'So the characteristic equation of Lesson M3.5 is lambda squared minus one equals zero, and lambda is plus or minus one. The outcomes are plus or minus h-bar over two, along every direction.',
          'The eigenvector for plus h-bar over two has components cosine of theta over two, and e to the i phi times sine of theta over two. Notice the half angles.',
          'Check the first row: cosine theta cosine half theta, plus sine theta sine half theta, is the cosine of half theta, by the difference formula. The second row works the same way, with the difference formula for sine.',
          'And it contains the cases we know: theta zero gives spin up along z, and right angles give spin up along x and along y.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The half-angle rule',
          lines: [
            { tex: 'P(\\uparrow_{\\vu n}) = \\big|\\braket{\\uparrow_{\\vu n}}{\\uparrow}\\big|^2 = \\Big|\\cos\\tfrac{\\theta}{2}\\cdot 1 + e^{-i\\phi}\\sin\\tfrac{\\theta}{2}\\cdot 0\\Big|^2', note: 'the bra conjugates its entries', at: 0, size: 30 },
            { tex: 'P(\\uparrow_{\\vu n}) = \\cos^2\\frac{\\theta}{2}', at: 1, box: true },
            { tex: '\\theta = 0^\\circ: 1, \\qquad \\theta = 90^\\circ: \\tfrac12, \\qquad \\theta = 180^\\circ: 0', note: 'up along $-z$ is down along $z$', at: 2 },
            { tex: '\\cos^2\\frac{\\theta}{2} = \\frac{1 + \\cos\\theta}{2} = \\frac{1 + \\vu z\\cdot\\vu n}{2}', note: 'half-angle identity', at: 3 }
          ]
        },
        say: [
          'Now the payoff. A spin is up along z, and the analyzer points along n. By the rule of Lesson 3.6, the chance of passing is the squared size of their inner product.',
          'Spin up keeps only the first entry, so the probability is cosine squared of half the angle between them.',
          'At zero degrees that is one, at ninety degrees one half, and at one hundred eighty degrees zero: up along minus z is down along z.',
          'By the half-angle identity, it equals one half times one plus cosine theta. In words: the odds depend only on the angle between the spin and the analyzer.'
        ],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Every spin state points somewhere',
          draw(g, s) {
            const c = g.c, cx = 350, cy = 410, S = 185;
            const pr = proj(-0.62 + 0.06 * Math.sin(0.3 * s.T), 0.3, cx, cy, S, 9);
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.circle(cx, cy, S * 1.01, { color: c.axis, width: 1.5, alpha: a0 });
            curve3(g, pr, u => [Math.cos(TAU * u), Math.sin(TAU * u), 0], 90, { color: c.grid, width: 1.5, alpha: a0 });
            curve3(g, pr, u => [Math.sin(TAU * u), 0, Math.cos(TAU * u)], 90, { color: c.grid, width: 1.5, alpha: a0 });
            [[0, 0, 1, '\\ket{\\uparrow}'], [0, 0, -1, '\\ket{\\downarrow}'], [1, 0, 0, '\\ket{\\uparrow_x}'], [-1, 0, 0, '\\ket{\\downarrow_x}'], [0, 1, 0, '\\ket{\\uparrow_y}'], [0, -1, 0, '\\ket{\\downarrow_y}']].forEach((p, i) => {
              const q = pr(p[0], p[1], p[2]), o = pr(1.27 * p[0], 1.27 * p[1], 1.27 * p[2]);
              line3(g, pr, [0, 0, 0], [p[0], p[1], p[2]], { color: c.axis, width: 1.2, alpha: a0 });
              g.dot(q[0], q[1], { r: 7, color: c.fg2, alpha: a0 });
              g.tex('st' + i, p[3], o[0], o[1], { size: 24, color: c.fg2, alpha: a0 });
            });
            const O = pr(0, 0, 0), Z = pr(0, 0, 1);
            g.arrow(O[0], O[1], Z[0], Z[1], { color: c.purple, width: 4, head: 16, alpha: a0 });
            // an analyzer turning away from the spin, in the x–z plane
            const th = s.cue >= 1 ? 0.5 * PI * (1 - Math.cos(0.5 * (s.T - s.cues[1]))) : 0;
            if (a1 > 0) {
              const N = pr(Math.sin(th), 0, Math.cos(th));
              g.arrow(O[0], O[1], N[0], N[1], { color: c.gold, width: 4, head: 16, alpha: a1 });
              curve3(g, pr, u => [0.34 * Math.sin(th * u), 0, 0.34 * Math.cos(th * u)], 30, { color: c.gold, width: 2, alpha: a1 });
              const L = pr(0.5 * Math.sin(th / 2), 0, 0.5 * Math.cos(th / 2));
              if (th > 0.25) g.tex('th', '\\theta', L[0] - 12, L[1] - 10, { size: 26, color: c.gold, alpha: a1 });
              g.tex('nlab', '\\vu n', N[0] - 20, N[1] + 4, { size: 26, color: c.gold, alpha: a1, anchor: 'e' });
              const F = g.frame(745, 225, 420, 290, [0, 180], [0, 1.05]);
              g.grid(F, { xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°', yticks: [0, 0.5, 1], font: 16, xlabel: 'analyzer angle θ from the spin', alpha: a1 });
              g.fn(F, x => Math.pow(Math.cos(x * PI / 360), 2), { color: c.purple, width: 3, alpha: a1 });
              const deg = th * 180 / PI, P = Math.pow(Math.cos(th / 2), 2);
              g.dot(F.X(deg), F.Y(P), { r: 8, color: c.gold, alpha: a1 });
              g.text('θ = ' + deg.toFixed(0) + '°    P(up along n) = ' + P.toFixed(2), F.x, F.y - 26, { font: 'mono', size: 18, color: c.fg, alpha: a1 });
              g.tex('rule', '\\cos^2\\frac{\\theta}{2}', F.X(118), F.Y(0.66), { size: 30, color: c.purple, anchor: 'w', alpha: a1 });
            }
            g.tex('avgf', '\\expval{S_{\\vu n}} = \\tfrac{\\hbar}{2}\\big(\\cos^2\\tfrac{\\theta}{2} - \\sin^2\\tfrac{\\theta}{2}\\big) = \\tfrac{\\hbar}{2}\\cos\\theta', 955, 598, { size: 25, color: c.fg, alpha: a2 });
            g.md('avg', 'average of many atoms; each atom gives $+\\tfrac{\\hbar}{2}$ or $-\\tfrac{\\hbar}{2}$', 955, 636, { size: 20, color: c.fg2, width: 540, alpha: a2 });
          }
        },
        say: [
          'Picture this on the Bloch sphere of Lesson 3.11. Our eigenvector has exactly its form, so every spin state is spin up along some direction: the poles for z, the equator for x and y.',
          'Now turn an analyzer, in gold, away from a spin that is up along z. The chance of passing falls from one, through one half at ninety degrees, to zero at one hundred eighty.',
          'The average over many atoms is h-bar over two times the difference of the two odds, which is cosine theta, like the shadow of a classical arrow. Each single atom still gives plus or minus h-bar over two.'
        ],
        ask: { q: 'A spin passes an analyzer, then meets a second analyzer turned $60^\\circ$ from the first. What fraction of such atoms pass the second?', choices: ['$\\cos^2 60^\\circ = \\tfrac14$', '$\\cos^2 30^\\circ = \\tfrac34$', '$\\cos 60^\\circ = \\tfrac12$', '$\\tfrac12$, as for any tilted analyzer'], answer: 1, explain: 'After the first analyzer the spin is up along its axis, and the second is $60^\\circ$ away. The half-angle rule gives $\\cos^2 30^\\circ = \\tfrac34$. Using the whole angle would wrongly let an analyzer at $180^\\circ$ pass everything.' }
      },
      {
        section: 'Analyzers in a row',
        show: { type: 'sim', title: 'Analyzers in a row', sim: 'sternGerlach', config: { preset: 'zz', rate: 12, warm: 80 }, cues: { 1: { preset: 'angle' }, 2: { preset: 'zx' }, 3: { preset: 'zxz' } } },
        say: [
          'Now chain analyzers together. With two along z, every atom that passes the first also passes the second.',
          'Tilt the second analyzer sixty degrees from z, and three quarters of the atoms come out plus: cosine squared of thirty degrees.',
          'Turn it to ninety degrees, along x, and the atoms split half and half.',
          'Finally, keep only the atoms that came out plus along x, and measure z again. Half are now spin down, although every one was spin up two analyzers earlier.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Why the last analyzer finds both',
          lines: [
            { tex: '\\ket{\\uparrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_x} + \\ket{\\downarrow_x}\\big)', note: 'up along $z$: an even mix along $x$', at: 0 },
            { tex: '\\ket{\\uparrow_x} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow} + \\ket{\\downarrow}\\big) \\;\\Longrightarrow\\; P(\\uparrow) = P(\\downarrow) = \\tfrac12', note: 'after the $x$ analyzer', at: 1 },
            { tex: '\\comm{S_x}{S_z} = -i\\hbar\\,S_y \\ne 0', note: 'no state has both sharp', at: 2, box: true }
          ]
        },
        say: [
          'In formulas: spin up along z is an even mix of up and down along x, so the x analyzer passes half.',
          'The atoms that pass are left spin up along x, which is itself an even mix of up and down along z. Nothing in that state remembers the first measurement.',
          'This is incompatibility at its purest. S x and S z do not commute, and no spin state has both sharp. In words: each analyzer resets the spin to its own axis.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The ladder operators give $\\vb S = \\tfrac{\\hbar}{2}\\boldsymbol{\\sigma}$. The Pauli matrices are Hermitian with trace zero, square to $I$, and give $\\comm{S_x}{S_y} = i\\hbar S_z$.',
            'Every component has outcomes $\\pm\\tfrac{\\hbar}{2}$. Up along $x$ is $\\tfrac{1}{\\sqrt2}(1, 1)$; up along $y$ is $\\tfrac{1}{\\sqrt2}(1, i)$.',
            'Up along $\\vu n$ is $\\big(\\cos\\tfrac{\\theta}{2},\\ e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\big)$, so an analyzer at angle $\\theta$ from the spin passes $\\cos^2\\tfrac{\\theta}{2}$.',
            'Each analyzer resets the spin to its own axis, so measurements of components that do not commute erase each other.'
          ]
        },
        say: [
          'To recap.',
          'The ladder operators give S as h-bar over two times the Pauli matrices, which reproduce the commutators of angular momentum.',
          'Every component has the same two outcomes. Up along x has equal components; up along y has a factor of i.',
          'Up along any direction has half angles in its components, so a tilted analyzer passes cosine squared of half the angle.',
          'And each analyzer resets the spin to its own axis. Next lesson: a spin in a magnetic field, which turns all by itself.'
        ]
      }
    ],
    explore: [
      {
        sim: 'sternGerlach', title: 'Stern–Gerlach analyzers in a row',
        config: { preset: 'angle' },
        intro: 'A source sends atoms with random spin directions through a chain of up to three analyzers. Each analyzer’s axis lies in the $x$–$z$ plane at the angle from $z$ that you set, drawn end on above it. An analyzer that is not the last sends one beam on and blocks the other. Outcomes are drawn at random with the quantum probabilities, and **predicted P(+)** gives the odds at the last analyzer.',
        tasks: [
          'Choose **z then 60°**. Predict P(+) at the second analyzer from $\\cos^2(\\theta/2)$. Then press **+1000 atoms** a few times and compare the counts with your prediction.',
          'Keep two analyzers, the first along $z$ sending on the + beam. Set the second to $120^\\circ$, then to $180^\\circ$, predicting P(+) before each change. Why does $180^\\circ$ pass nothing, although its axis lies along the same line as $0^\\circ$?',
          'Choose **z, x, z**. Predict what fraction of all atoms reaches the last analyzer, and how they split there. Then make the middle analyzer send on the − beam. Does the final split change?',
          'Choose **z then 60°**, then set **Analyzer 1 sends on** to the **− beam**. The spins entering the second analyzer now point along $-z$. Predict P(+) from the angle between the spin and the analyzer, then check it against the counts.',
          'Set three analyzers at $0^\\circ$, $60^\\circ$, and $120^\\circ$, the first two sending on the + beam. Predict the fraction of all atoms that reach the final + detector. Then remove the middle analyzer and compare.'
        ]
      },
      {
        sim: 'q4cSpinor', title: 'Where a spinor points',
        config: { a: [Math.SQRT1_2, 0], b: [0, Math.SQRT1_2], axes: 'xyz' },
        intro: 'Drag the tips of the two arrows to set the spinor $\\chi = (a, b)$. The purple arrow on the sphere is the direction along which the state is spin up; its polar angle $\\theta$ and azimuth $\\phi$ are in the readouts. The bars give the odds of spin up along $z$, $x$, and $y$, each equal to $\\tfrac12(1 + \\vu m\\cdot\\vu n)$ for the state direction $\\vu m$ and the axis $\\vu n$.',
        tasks: [
          'The simulation opens on up along $y$. Predict the three bars before you look. Then press **Flip the sign of b**: which state is that, and where does it point?',
          'Set $a = 0.9$ and $b = 0.45$, both real and positive. Predict $\\theta$ from $\\cos^2(\\theta/2) = |a|^2/(|a|^2 + |b|^2)$, then check the readout.',
          'Keep those sizes and drag $b$ around its circle. Predict how $\\theta$ and $\\phi$ change, then watch. Which bars stay fixed, and why?',
          'Find a spinor with P(up along z) close to 0.5 and P(up along x) close to 0.9. Where on the sphere does it point?',
          'For any spinor you make, check with the bars that $(2P_x - 1)^2 + (2P_y - 1)^2 + (2P_z - 1)^2 = 1$. Why must this hold for every spin state?'
        ]
      }
    ],
    examples: [
      {
        title: 'An analyzer in the y–z plane',
        prompt: 'An analyzer measures the spin along $\\vu n = \\big(0, \\tfrac35, \\tfrac45\\big)$. Find $S_{\\vu n}$ and its up state. Then find the probability of passing for an electron prepared up along $z$, and for one prepared up along $y$.',
        steps: [
          '**Angles.** $\\cos\\theta = n_z = \\tfrac45$ and $\\sin\\theta = \\tfrac35$. The vector lies in the $y$–$z$ plane on the $+y$ side, so $\\phi = 90^\\circ$ and $e^{i\\phi} = i$.',
          '**The matrix.** $S_{\\vu n} = \\tfrac{\\hbar}{2}\\big(\\tfrac35\\sigma_y + \\tfrac45\\sigma_z\\big) = \\dfrac{\\hbar}{2}\\cdot\\dfrac15\\begin{pmatrix} 4 & -3i \\\\ 3i & -4 \\end{pmatrix}$.',
          '**Half angles.** $\\cos\\tfrac{\\theta}{2} = \\sqrt{\\tfrac{1 + \\cos\\theta}{2}} = \\sqrt{\\tfrac{9}{10}} = \\tfrac{3}{\\sqrt{10}}$ and $\\sin\\tfrac{\\theta}{2} = \\sqrt{\\tfrac{1 - \\cos\\theta}{2}} = \\tfrac{1}{\\sqrt{10}}$.',
          '**Up state.** $\\ket{\\uparrow_{\\vu n}} = \\tfrac{1}{\\sqrt{10}}\\begin{pmatrix} 3 \\\\ i \\end{pmatrix}$. Check: $\\tfrac15\\begin{pmatrix} 4 & -3i \\\\ 3i & -4 \\end{pmatrix}\\begin{pmatrix} 3 \\\\ i \\end{pmatrix} = \\tfrac15\\begin{pmatrix} 12 + 3 \\\\ 9i - 4i \\end{pmatrix} = \\begin{pmatrix} 3 \\\\ i \\end{pmatrix}$, eigenvalue $+1$.',
          '**From up along $z$.** $P = \\big|\\tfrac{3}{\\sqrt{10}}\\big|^2 = \\tfrac{9}{10}$, which is $\\cos^2(\\theta/2)$.',
          '**From up along $y$.** $\\braket{\\uparrow_{\\vu n}}{\\uparrow_y} = \\tfrac{1}{\\sqrt{20}}\\big(3\\cdot 1 + (-i)(i)\\big) = \\tfrac{4}{\\sqrt{20}}$, so $P = \\tfrac{16}{20} = \\tfrac45$. The bra conjugated the $i$.',
          '**One rule for both.** For a spin prepared up along $\\vu m$, $P = \\tfrac12(1 + \\vu m\\cdot\\vu n)$: with $\\vu m = \\vu z$, $\\tfrac12\\big(1 + \\tfrac45\\big) = \\tfrac{9}{10}$; with $\\vu m = \\vu y$, $\\tfrac12\\big(1 + \\tfrac35\\big) = \\tfrac45$. Nothing singles out $z$: only the angle between the two axes matters.'
        ],
        takeaway: 'For spin one-half, the chance of passing depends only on the angle between the preparation axis and the analyzer axis: $\\tfrac12(1 + \\vu m\\cdot\\vu n) = \\cos^2(\\theta/2)$.'
      },
      {
        title: 'Reading an angle from counts',
        prompt: 'Atoms leave a $z$ analyzer in its up beam and enter a second analyzer whose axis lies in the $x$–$z$ plane at an unknown angle $\\theta$ from $z$, tilted toward $+x$. A final $z$ analyzer receives the atoms that pass the second one, and sends 30% of them up. (a) Find $\\cos\\theta$ and $\\theta$. (b) What fraction of the atoms entering the second analyzer passed it? (c) If the final analyzer pointed along $x$ instead, what fraction would go up?',
        steps: [
          '**The state after the second analyzer.** It is $\\ket{\\uparrow_{\\vu n}}$, with $\\vu n$ at angle $\\theta$ from $z$. The final $z$ analyzer finds up with probability $\\cos^2(\\theta/2)$, so $\\cos^2(\\theta/2) = 0.30$.',
          '**Use the half-angle identity.** $\\cos\\theta = 2\\cos^2(\\theta/2) - 1 = 0.60 - 1 = -0.40$, so $\\theta = 113.6^\\circ$.',
          '**Part (b).** The second analyzer received spins up along $z$, at the same angle $\\theta$ from its axis, so it passed $\\cos^2(\\theta/2) = 0.30$ of them too. The rule is symmetric in the two axes.',
          '**Part (c).** Prepared up along $\\vu n = (\\sin\\theta, 0, \\cos\\theta)$, measured along $\\vu x$: $P = \\tfrac12(1 + \\vu x\\cdot\\vu n) = \\tfrac12(1 + \\sin\\theta)$.',
          '**The sine.** $\\sin\\theta = \\sqrt{1 - 0.16} = \\sqrt{0.84} = 0.917$, positive because $\\theta$ is between $0^\\circ$ and $180^\\circ$. So $P = \\tfrac12(1.917) = 0.958$.',
          '**Check with components.** $\\ket{\\uparrow_{\\vu n}} = (\\sqrt{0.30}, \\sqrt{0.70})$ and $\\ket{\\uparrow_x} = \\tfrac{1}{\\sqrt2}(1, 1)$ give $P = \\tfrac12\\big(\\sqrt{0.30} + \\sqrt{0.70}\\big)^2 = \\tfrac12\\big(1 + 2\\sqrt{0.21}\\big) = 0.958$. It agrees.'
        ],
        takeaway: 'Every spin-one-half probability is a statement about an angle: $P = \\tfrac12(1 + \\cos\\theta)$. Counts give the angle back through $\\cos\\theta = 2P - 1$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'A product', prompt: 'What is $\\sigma_x\\sigma_z$?', choices: ['$i\\sigma_y$', '$-i\\sigma_y$', '$\\sigma_y$', '$I$'], answer: 1, why: ['That is $\\sigma_z\\sigma_x$, the product in the other order.', 'Right: $\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix} = -i\\sigma_y$.', 'Multiply out: the product has a real $-1$ above and $+1$ below, while $\\sigma_y$ has $-i$ and $i$.', 'Only a Pauli matrix times itself gives $I$.'], hints: ['Multiply the matrices, then compare with $\\sigma_y = \\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}$ times $i$ or $-i$.'], solution: '$\\sigma_x\\sigma_z = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$. Since $-i\\sigma_y = \\begin{pmatrix} 0 & -i\\cdot(-i) \\\\ -i\\cdot i & 0 \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$, the product is $-i\\sigma_y$. In the other order it is $+i\\sigma_y$, so $\\comm{\\sigma_z}{\\sigma_x} = 2i\\sigma_y$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'From y to x', prompt: 'An electron is spin up along $+y$. What is the probability that a measurement of $S_x$ gives $+\\hbar/2$?', answer: 0.5, tol: 0.01, hints: ['Compute $\\braket{\\uparrow_x}{\\uparrow_y}$ with $\\ket{\\uparrow_x} = \\tfrac{1}{\\sqrt2}(1, 1)$ and $\\ket{\\uparrow_y} = \\tfrac{1}{\\sqrt2}(1, i)$, then take its squared size.'], solution: '$\\braket{\\uparrow_x}{\\uparrow_y} = \\tfrac12(1 + i)$, whose squared size is $\\tfrac{1 + 1}{4} = \\tfrac12$. The $x$ and $y$ axes are $90^\\circ$ apart, and $\\cos^2 45^\\circ = \\tfrac12$ agrees.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'A wide tilt', prompt: 'A spin is up along some axis. An analyzer is turned $100^\\circ$ away from that axis. What is the probability that the spin passes?', answer: 0.41318, tol: 0.01, hints: ['Use $P = \\cos^2(\\theta/2)$ with $\\theta = 100^\\circ$.'], solution: '$P = \\cos^2 50^\\circ = (0.6428)^2 = 0.413$. Past $90^\\circ$ the odds drop below one half, reaching zero at $180^\\circ$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Orthogonal pairs', prompt: 'Select every pair of spin states that are orthogonal.', choices: ['$\\ket{\\uparrow_x}$ and $\\ket{\\downarrow_x}$', '$\\ket{\\uparrow_x}$ and $\\ket{\\uparrow_y}$', '$\\ket{\\uparrow}$ and $\\ket{\\uparrow_x}$', 'Up along $\\vu n$ and up along $-\\vu n$', '$\\ket{\\uparrow_y}$ and $\\ket{\\downarrow_y}$'], answer: [0, 3, 4], hints: ['Orthogonal means the chance of passing from one to the other is zero. Which angle between the axes gives $\\cos^2(\\theta/2) = 0$?'], solution: 'States are orthogonal exactly when $\\cos^2(\\theta/2) = 0$, that is, when their directions are $180^\\circ$ apart. So the true pairs are up and down along $x$, up along $\\vu n$ and up along $-\\vu n$ (which is down along $\\vu n$), and up and down along $y$. Perpendicular axes, as in the second and third pairs, are $90^\\circ$ apart and give $\\tfrac12$: for example $\\braket{\\uparrow}{\\uparrow_x} = \\tfrac{1}{\\sqrt2}$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'The y component', prompt: 'An electron is in the spin state $\\chi = \\tfrac{1}{\\sqrt6}\\begin{pmatrix} 1 \\\\ 1 + 2i \\end{pmatrix}$. Find $\\expval{S_y}$, in units of $\\hbar$.', answer: 0.33333, tol: 0.01, units: '$\\hbar$', hints: ['First compute $\\sigma_y\\chi$: for $\\chi = (a, b)$, $\\sigma_y\\chi = (-ib, ia)$.', 'Then $\\expval{\\sigma_y} = \\chi^\\dagger\\sigma_y\\chi$, and $\\expval{S_y} = \\tfrac{\\hbar}{2}\\expval{\\sigma_y}$.'], solution: '$\\sigma_y\\chi = \\tfrac{1}{\\sqrt6}\\begin{pmatrix} -i(1 + 2i) \\\\ i \\end{pmatrix} = \\tfrac{1}{\\sqrt6}\\begin{pmatrix} 2 - i \\\\ i \\end{pmatrix}$. Then $\\chi^\\dagger\\sigma_y\\chi = \\tfrac16\\big[1\\cdot(2 - i) + (1 - 2i)\\,i\\big] = \\tfrac16\\big[2 - i + i + 2\\big] = \\tfrac46 = \\tfrac23$. So $\\expval{S_y} = \\tfrac{\\hbar}{2}\\cdot\\tfrac23 = \\tfrac{\\hbar}{3}$. Check: the same way, $\\expval{\\sigma_x} = \\tfrac13$ and $\\expval{\\sigma_z} = \\tfrac{1 - 5}{6} = -\\tfrac23$, and $\\tfrac19 + \\tfrac49 + \\tfrac49 = 1$: the average spin has length $\\tfrac{\\hbar}{2}$, as it does for every spinor.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Three analyzers', prompt: 'Atoms that are spin up along $z$ pass an analyzer along $x$ (keeping its + beam), then an analyzer in the $x$–$z$ plane at $45^\\circ$ from $z$ (keeping its + beam), then a $z$ analyzer. What fraction of the atoms entering the $x$ analyzer reach the final + detector?', answer: 0.36428, tol: 0.01, hints: ['Each analyzer leaves the spin up along its own axis, so each stage passes $\\cos^2$ of half the angle between successive axes.', 'The angles between successive axes are $90^\\circ$, $45^\\circ$, and $45^\\circ$.'], solution: 'Stage by stage: $z$ to $x$ is $90^\\circ$, passing $\\cos^2 45^\\circ = 0.5$. Then $x$ to the $45^\\circ$ axis is $45^\\circ$, passing $\\cos^2 22.5^\\circ = 0.8536$. Then that axis to $z$ is $45^\\circ$, and up along $z$ has probability $\\cos^2 22.5^\\circ = 0.8536$. The product is $0.5 \\times 0.8536^2 = 0.364$. Probabilities multiply along the chain because each analyzer resets the state.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'In the x–y plane', prompt: 'An electron is spin up along $+x$. An analyzer lies in the $x$–$y$ plane, turned by an angle $\\phi$ from $+x$ toward $+y$. Find the probability that the electron passes. Enter it in terms of `phi`.', answer: '(1 + cos(phi))/2', vars: { phi: [0.1, 6] }, placeholder: '(1 + ...)/2', hints: ['The analyzer has $\\theta = 90^\\circ$, so $\\ket{\\uparrow_{\\vu n}} = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ e^{i\\phi} \\end{pmatrix}$.', 'The bra conjugates: $\\braket{\\uparrow_{\\vu n}}{\\uparrow_x} = \\tfrac12\\big(1 + e^{-i\\phi}\\big)$. Its squared size is $\\tfrac14(1 + e^{-i\\phi})(1 + e^{i\\phi})$.'], solution: '$\\braket{\\uparrow_{\\vu n}}{\\uparrow_x} = \\tfrac12(1 + e^{-i\\phi})$, so $P = \\tfrac14(1 + e^{-i\\phi})(1 + e^{i\\phi}) = \\tfrac14(2 + e^{i\\phi} + e^{-i\\phi}) = \\tfrac14(2 + 2\\cos\\phi) = \\tfrac12(1 + \\cos\\phi)$. This is $\\tfrac12(1 + \\vu x\\cdot\\vu n)$ with $\\vu x\\cdot\\vu n = \\cos\\phi$. Check: $\\phi = 0$ gives 1, and $\\phi = 180^\\circ$, along $-x$, gives 0.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'The angle between two states', prompt: 'Atoms prepared in the spin state $\\chi_1 = \\tfrac{1}{\\sqrt3}\\begin{pmatrix} 1 \\\\ 1 + i \\end{pmatrix}$ enter an analyzer whose + state is $\\chi_2 = \\tfrac{1}{\\sqrt2}\\begin{pmatrix} 1 \\\\ -i \\end{pmatrix}$. Find the angle, in degrees, between the direction along which $\\chi_1$ is spin up and the axis of the analyzer.', answer: 131.81, tol: 0.005, units: 'degrees', hints: ['The probability of passing is $\\big|\\braket{\\chi_2}{\\chi_1}\\big|^2$. The bra conjugates the entries of $\\chi_2$.', 'That probability equals $\\cos^2(\\Theta/2)$, where $\\Theta$ is the angle between the two directions. Solve for $\\Theta$ with $\\cos\\Theta = 2\\cos^2(\\Theta/2) - 1$.'], solution: 'The bra turns the $-i$ of $\\chi_2$ into $+i$, so $\\braket{\\chi_2}{\\chi_1} = \\tfrac{1}{\\sqrt6}\\big(1\\cdot 1 + i\\,(1 + i)\\big) = \\tfrac{1}{\\sqrt6}(1 + i + i^2) = \\tfrac{i}{\\sqrt6}$, and the probability of passing is $\\tfrac16$. The half-angle rule says $\\cos^2\\tfrac{\\Theta}{2} = \\tfrac16$, so $\\cos\\Theta = 2\\cdot\\tfrac16 - 1 = -\\tfrac23$ and $\\Theta = 131.8^\\circ$. Check with the directions themselves (Lesson 3.11): $\\chi_2$ is spin down along $y$, so it points along $(0, -1, 0)$. For $\\chi_1$, $a^*b = \\tfrac{1 + i}{3}$, so it points along $\\big(2\\Re(a^*b),\\ 2\\Im(a^*b),\\ |a|^2 - |b|^2\\big) = \\big(\\tfrac23, \\tfrac23, -\\tfrac13\\big)$, a unit vector. The dot product of the two directions is $-\\tfrac23 = \\cos\\Theta$. It agrees.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Every such matrix is a spin', prompt: 'A $2\\times2$ matrix $M$ is Hermitian, has trace zero, and has determinant $-1$. Show that $M = \\vu n\\cdot\\boldsymbol{\\sigma}$ for some unit vector $\\vu n$, so that $\\tfrac{\\hbar}{2}M$ is the spin along $\\vu n$. Then find $\\vu n$ for $M = \\tfrac15\\begin{pmatrix} 3 & 4i \\\\ -4i & -3 \\end{pmatrix}$.', hints: ['A Hermitian matrix equals its conjugate transpose, so its diagonal entries are real and its two corners are complex conjugates. With trace zero, write it as $\\begin{pmatrix} c & a - ib \\\\ a + ib & -c \\end{pmatrix}$ with $a$, $b$, $c$ real.', 'Add up $a\\sigma_x + b\\sigma_y + c\\sigma_z$ entry by entry and compare. Then compute the determinant of $M$ and set it to $-1$.'], solution: 'A Hermitian matrix equals its conjugate transpose, so its diagonal entries are real and its corners are conjugates of each other. With trace zero the diagonal is $c$ and $-c$, so $M = \\begin{pmatrix} c & a - ib \\\\ a + ib & -c \\end{pmatrix}$ with $a$, $b$, $c$ real. Entry by entry, $a\\sigma_x + b\\sigma_y + c\\sigma_z = \\begin{pmatrix} c & a - ib \\\\ a + ib & -c \\end{pmatrix}$, since $\\sigma_y$ puts $-i$ above the diagonal and $i$ below. So $M = \\vb v\\cdot\\boldsymbol{\\sigma}$ with $\\vb v = (a, b, c)$. Its determinant is $-c^2 - (a - ib)(a + ib) = -(a^2 + b^2 + c^2)$, and setting it to $-1$ gives $a^2 + b^2 + c^2 = 1$: $\\vb v$ is a unit vector $\\vu n$, and $\\tfrac{\\hbar}{2}M = \\vu n\\cdot\\tfrac{\\hbar}{2}\\boldsymbol{\\sigma} = S_{\\vu n}$. For the example, $c = \\tfrac35$ and $a - ib = \\tfrac{4i}{5}$, so $a = 0$ and $b = -\\tfrac45$: $\\vu n = \\big(0, -\\tfrac45, \\tfrac35\\big)$, of length $\\sqrt{\\tfrac{16}{25} + \\tfrac{9}{25}} = 1$. Check the corner below the diagonal: $a + ib = -\\tfrac{4i}{5}$, as given. Its eigenvalues are $\\pm1$, from $\\lambda^2 - 0\\cdot\\lambda - 1 = 0$, so this analyzer, like every other, gives $\\pm\\tfrac{\\hbar}{2}$.' }
    ],
    keyIdeas: [
      'For spin one-half, $S_+\\ket{\\downarrow} = \\hbar\\ket{\\uparrow}$ and $S_-\\ket{\\uparrow} = \\hbar\\ket{\\downarrow}$. From $S_x = \\tfrac12(S_+ + S_-)$ and $S_y = \\tfrac{1}{2i}(S_+ - S_-)$ comes $\\vb S = \\tfrac{\\hbar}{2}\\boldsymbol{\\sigma}$.',
      'The Pauli matrices are Hermitian with trace zero, each squares to $I$, and $\\sigma_x\\sigma_y = i\\sigma_z$ (and cyclic), which reproduces $\\comm{S_x}{S_y} = i\\hbar S_z$.',
      'Every component of spin has outcomes $\\pm\\tfrac{\\hbar}{2}$. Up along $\\vu n$ is $\\cos\\tfrac{\\theta}{2}\\ket{\\uparrow} + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\ket{\\downarrow}$; every spin state is up along exactly one direction.',
      'A spin up along $\\vu m$ passes an analyzer along $\\vu n$ with probability $\\tfrac12(1 + \\vu m\\cdot\\vu n) = \\cos^2(\\theta/2)$, where $\\theta$ is the angle between them.',
      'Each analyzer leaves the spin up or down along its own axis, so probabilities multiply along a chain, and measuring one component erases what was known about the others.'
    ],
    equations: [
      { label: 'Pauli matrices', tex: '\\sigma_x = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}, \\ \\sigma_y = \\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}, \\ \\sigma_z = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}' },
      { label: 'Spin operators', tex: '\\vb S = \\frac{\\hbar}{2}\\boldsymbol{\\sigma}, \\qquad \\sigma_x\\sigma_y = i\\sigma_z, \\qquad \\sigma_i^2 = I' },
      { label: 'Spin along n', tex: 'S_{\\vu n} = \\frac{\\hbar}{2}\\begin{pmatrix} \\cos\\theta & e^{-i\\phi}\\sin\\theta \\\\ e^{i\\phi}\\sin\\theta & -\\cos\\theta \\end{pmatrix}' },
      { label: 'Up along n', tex: '\\ket{\\uparrow_{\\vu n}} = \\cos\\tfrac{\\theta}{2}\\ket{\\uparrow} + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\ket{\\downarrow}' },
      { label: 'Half-angle rule', tex: 'P\\big(\\uparrow_{\\vu n} \\mid \\uparrow_{\\vu m}\\big) = \\frac{1 + \\vu m\\cdot\\vu n}{2} = \\cos^2\\frac{\\theta}{2}' }
    ],
    terms: [
      { term: 'Pauli matrices', def: 'The three $2\\times2$ Hermitian matrices $\\sigma_x$, $\\sigma_y$, $\\sigma_z$ with $\\vb S = \\tfrac{\\hbar}{2}\\boldsymbol{\\sigma}$. Each squares to the identity, and any two different ones anticommute.' },
      { term: 'Spin along a direction', def: 'The observable $S_{\\vu n} = \\vu n\\cdot\\vb S$ measured by an analyzer whose axis is the unit vector $\\vu n$. Its outcomes are $\\pm\\tfrac{\\hbar}{2}$ for every $\\vu n$.' },
      { term: 'Half-angle rule', def: 'For spin one-half, the probability of passing an analyzer at angle $\\theta$ from the spin direction is $\\cos^2(\\theta/2)$.' },
      { term: 'Anticommute', def: 'Two matrices anticommute when $AB = -BA$. Different Pauli matrices do.' },
      { term: 'Incompatible observables', def: 'Observables whose operators do not commute, such as $S_x$ and $S_z$. They share no complete set of eigenstates; for spin one-half, no state makes $S_x$ and $S_z$ both sharp, and measuring one scrambles the other.' }
    ],
    further: [
      'J. S. Townsend, *A Modern Approach to Quantum Mechanics*, chapters 1 and 2, builds quantum mechanics from sequences of Stern–Gerlach measurements.',
      'The next lesson, 4.13, puts a spin in a magnetic field and solves its motion.'
    ]
  });

  // =====================================================================================
  // 4.13  Spin in a magnetic field
  // =====================================================================================
  QM.lesson({
    id: 'q4l13',
    title: 'Spin in a magnetic field',
    hook: 'A magnetic field makes the spin precess at the Larmor frequency.',
    objectives: [
      'Write the Hamiltonian of a spin in a field, $\\Ham = -\\gamma\\,\\vb B\\cdot\\vb S$, and find its stationary states and energies for a uniform field, keeping track of the sign of $\\gamma$.',
      'Solve the time evolution in a field along $z$ step by step, and show that the spin keeps its tilt while its azimuth turns as $\\phi = -\\omega t$, with $\\omega = \\gamma B_0$.',
      'Say which way protons and electrons precess, compute measurement probabilities at any time, and evaluate Larmor frequencies in real fields.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.13', title: 'Spin in a magnetic field', sub: 'Larmor precession, the clock inside magnetic resonance' },
        say: [
          'Put a compass needle in a magnetic field and it swings until it lines up. A spin does something different: it turns around the field, like a top.',
          'In this lesson we solve that motion exactly, and find the frequency at which every magnetic resonance machine works.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The magnetic moment of a spin, and its energy in a field', 'Stationary states in a field along $z$', 'Solving the motion, one phase at a time', 'Precession, and which way it turns', 'What measurements find over time, and real frequencies'] },
        say: [
          'Here is the plan.',
          'First, the magnetic moment of a spin, and its energy in a field.',
          'Then the stationary states when the field points along z.',
          'Next we solve the motion of any spin state, one phase at a time.',
          'That motion is a precession about the field, and we will see which way it turns.',
          'Finally, what measurements find as time passes, and how fast real spins turn.'
        ],
        hold: 1
      },
      {
        section: 'The energy',
        show: {
          type: 'canvas', title: 'A spin is a small magnet',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.tex('mu', '\\boldsymbol{\\mu} = \\gamma\\,\\vb S', 640, 190, { size: 38, alpha: a0 });
            g.text('γ: the gyromagnetic ratio', 640, 238, { font: 'body', size: 20, color: c.fg2, align: 'center', alpha: a0 });
            const panel = (x, lab, sg, al, key) => {
              g.text(lab, x, 300, { font: 'heading', size: 23, color: c.fg, align: 'center', alpha: al });
              g.arrow(x - 48, 490, x - 48, 350, { color: c.purple, width: 7, head: 24, alpha: al });
              g.tex(key + 's', '\\vb S', x - 78, 420, { size: 30, color: c.purple, anchor: 'e', alpha: al });
              if (sg > 0) g.arrow(x + 48, 480, x + 48, 372, { color: c.teal, width: 7, head: 24, alpha: al });
              else g.arrow(x + 48, 372, x + 48, 480, { color: c.teal, width: 7, head: 24, alpha: al });
              g.tex(key + 'm', '\\boldsymbol{\\mu}', x + 78, 426, { size: 30, color: c.teal, anchor: 'w', alpha: al });
              g.text(sg > 0 ? 'moment along the spin' : 'moment opposite the spin', x, 535, { font: 'body', size: 20, color: c.fg2, align: 'center', alpha: al });
            };
            panel(380, 'proton: γ > 0', 1, a1, 'p');
            panel(900, 'electron: γ < 0', -1, a2, 'e');
            g.tex('gp', '\\gamma_p = +2.675\\times10^{8}\\ \\text{s}^{-1}\\,\\text{T}^{-1}', 380, 595, { size: 24, alpha: a1 });
            g.tex('ge', '\\gamma_e = -g\\,\\frac{e}{2m_e} \\approx -1.761\\times10^{11}\\ \\text{s}^{-1}\\,\\text{T}^{-1}, \\quad g = 2.0023', 900, 600, { size: 23, alpha: a3 });
          }
        },
        say: [
          'The silver atoms of Lesson 4.11 were pushed because a spin is a small magnet. Its magnetic moment is proportional to its spin: mu equals gamma S, where gamma is called the gyromagnetic ratio.',
          'For a proton, gamma is positive, so the moment points along the spin.',
          'For an electron, gamma is negative, because its charge is negative. Its moment points opposite to its spin. Keep this sign in mind: it decides which way the spin turns.',
          'For the electron, gamma is minus g e over two m, with g just above two. That is about minus one point seven six times ten to the eleven, per second per tesla.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The energy of a spin in a field', size: 'sm',
          lines: [
            { tex: '\\Ham = -\\boldsymbol{\\mu}\\cdot\\vb B = -\\gamma\\,\\vb B\\cdot\\vb S', note: 'energy of a magnet (4.11), with $\\boldsymbol{\\mu} = \\gamma\\vb S$', at: 1 },
            { tex: '\\vb B = B_0\\,\\vu z: \\quad \\Ham = -\\gamma B_0\\,S_z = -\\frac{\\gamma B_0\\hbar}{2}\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}', note: '$S_z$ from 4.11', at: 2 },
            { tex: '\\omega \\equiv \\gamma B_0: \\qquad \\Ham = \\frac{\\hbar\\omega}{2}\\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix}', note: '$\\omega$ carries the sign of $\\gamma$', at: 3 },
            { tex: 'E_\\uparrow = -\\tfrac12\\hbar\\omega, \\qquad E_\\downarrow = +\\tfrac12\\hbar\\omega, \\qquad \\Delta E = \\hbar|\\omega|', at: 4, box: true }
          ]
        },
        say: [
          'Now the Hamiltonian.',
          'Lesson 4.11 gave the energy of a magnet in a field: minus mu dot B. With mu equal to gamma S, the Hamiltonian is minus gamma B dot S.',
          'Point a uniform field of strength B zero along z. Only S z survives, with its diagonal matrix from Lesson 4.11.',
          'Call the product gamma B zero by the name omega; it carries the sign of gamma. Then the Hamiltonian is h-bar omega over two times this diagonal matrix.',
          'So spin up and spin down are the stationary states, with energies minus and plus one half h-bar omega. They differ by h-bar times the size of omega.'
        ],
        ask: { q: 'An electron sits in a field along $+z$. Which spin state has the lower energy?', choices: ['Spin up along $z$, lined up with the field', 'Spin down along $z$', 'Both have the same energy', 'Neither: the energies change with time'], answer: 1, explain: 'For the electron $\\gamma < 0$, so $\\omega = \\gamma B_0 < 0$, and $E_\\downarrow = +\\tfrac12\\hbar\\omega$ is the negative one. The moment points opposite the spin, so spin down has its moment along the field: the low-energy arrangement for any magnet.' }
      },
      {
        section: 'Solving the motion',
        show: {
          type: 'eq', title: 'Each part keeps its own clock', size: 'sm',
          lines: [
            { tex: '\\chi(0) = \\cos\\tfrac{\\alpha}{2}\\ket{\\uparrow} + \\sin\\tfrac{\\alpha}{2}\\ket{\\downarrow}', note: 'up along a direction tilted by $\\alpha$ toward $+x$ (4.12)', at: 1 },
            { tex: 'c_n(t) = c_n(0)\\,e^{-iE_nt/\\hbar}', note: 'each stationary state turns at its own rate (2.3)', at: 2 },
            { tex: 'e^{-iE_\\uparrow t/\\hbar} = e^{+i\\omega t/2}, \\qquad e^{-iE_\\downarrow t/\\hbar} = e^{-i\\omega t/2}', note: 'put in $E = \\mp\\tfrac12\\hbar\\omega$', at: 3 },
            { tex: '\\chi(t) = \\cos\\tfrac{\\alpha}{2}\\,e^{i\\omega t/2}\\ket{\\uparrow} + \\sin\\tfrac{\\alpha}{2}\\,e^{-i\\omega t/2}\\ket{\\downarrow}', at: 4, box: true }
          ]
        },
        say: [
          'Now let the spin move.',
          'Start it spin up along a direction tilted by an angle alpha from z, toward x. From Lesson 4.12, that is cosine of half alpha times up, plus sine of half alpha times down.',
          'Recall from Lesson 2.3: once a state is written in stationary states, each coefficient simply picks up its own phase, e to the minus i E t over h-bar.',
          'Put in the two energies. The up part turns as e to the plus i omega t over two, and the down part as e to the minus i omega t over two.',
          'That is the whole solution. The sizes of the two coefficients never change; only their phases turn, in opposite directions.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The state is up along a turning direction',
          lines: [
            { tex: '\\chi(t) = e^{i\\omega t/2}\\Big(\\cos\\tfrac{\\alpha}{2}\\ket{\\uparrow} + e^{-i\\omega t}\\sin\\tfrac{\\alpha}{2}\\ket{\\downarrow}\\Big)', note: 'factor out $e^{i\\omega t/2}$', at: 0, size: 32 },
            { tex: '\\ket{\\uparrow_{\\vu n}} = \\cos\\tfrac{\\theta}{2}\\ket{\\uparrow} + e^{i\\phi}\\sin\\tfrac{\\theta}{2}\\ket{\\downarrow}', note: 'up along $\\vu n$ (4.12)', at: 1, size: 32 },
            { tex: '\\theta = \\alpha, \\qquad \\phi(t) = -\\omega t', at: 2, box: true }
          ]
        },
        say: [
          'Factor e to the i omega t over two out of both terms. The down part is left with e to the minus i omega t.',
          'An overall phase changes nothing, so compare what is left with the up state along n from Lesson 4.12.',
          'It matches, with polar angle theta equal to alpha, and azimuth phi equal to minus omega t.',
          'In words: at every moment the spin is up along some direction. That direction keeps its tilt from the field, and turns steadily around it.'
        ],
        hold: 1.5,
        ask: { q: 'A spin starts along $+x$ ($\\alpha = 90^\\circ$) in a field along $z$. What happens to the probability of finding it up along $z$ as time passes?', choices: ['It stays $\\tfrac12$ forever', 'It swings between 0 and 1', 'It rises toward 1 as the spin lines up with the field', 'It falls toward 0'], answer: 0, explain: 'Only the phases of the two coefficients change, never their sizes, so $P(\\uparrow) = \\cos^2(\\alpha/2) = \\tfrac12$ at all times. Lining up with the field would mean giving up energy, and nothing in this Hamiltonian can carry energy away.' }
      },
      {
        section: 'Precession',
        show: {
          type: 'canvas', title: 'Larmor precession',
          draw(g, s) {
            const c = g.c, cx = 330, cy = 410, S = 165, al = 55 * PI / 180, w = TAU / 6, ph = w * s.T; // electron: the azimuth grows
            const pr = proj(-0.6, 0.32, cx, cy, S, 9);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const O = pr(0, 0, 0), Bt = pr(0, 0, 1.5);
            g.arrow(O[0], O[1], Bt[0], Bt[1], { color: c.gold, width: 3.5, head: 15 });
            g.tex('B', '\\vb B', Bt[0] + 16, Bt[1] + 6, { size: 28, color: c.gold, anchor: 'w' });
            curve3(g, pr, u => [Math.sin(al) * Math.cos(TAU * u), Math.sin(al) * Math.sin(TAU * u), Math.cos(al)], 90, { color: c.purple, width: 2, alpha: 0.6 });
            for (let k = 0; k < 12; k++) line3(g, pr, [0, 0, 0], [Math.sin(al) * Math.cos(k * PI / 6), Math.sin(al) * Math.sin(k * PI / 6), Math.cos(al)], { color: c.purple, width: 1, alpha: 0.18 });
            curve3(g, pr, u => [1.25 * Math.cos(TAU * u), 1.25 * Math.sin(TAU * u), 0], 90, { color: c.grid, width: 1.5 });
            [['x', 1.42, 0], ['y', 0, 1.42]].forEach(([lab, x, y]) => { const p = pr(x, y, 0); line3(g, pr, [0, 0, 0], [x * 0.92, y * 0.92, 0], { color: c.axis, width: 1.2 }); g.text(lab, p[0], p[1], { font: 'mono', size: 20, color: c.fg2, align: 'center' }); });
            const v = [Math.sin(al) * Math.cos(ph), Math.sin(al) * Math.sin(ph), Math.cos(al)], Pv = pr(v[0], v[1], v[2]), Fo = pr(v[0], v[1], 0);
            g.line(Pv[0], Pv[1], Fo[0], Fo[1], { color: c.fg3, width: 1.2, alpha: 0.5 });
            g.arrow(O[0], O[1], Pv[0], Pv[1], { color: c.purple, width: 4.5, head: 17 });
            g.tex('S', '\\expval{\\vb S}', Pv[0] + 14, Pv[1] - 14, { size: 26, color: c.purple, anchor: 'w' });
            g.md('cap', 'drawn for an electron: counterclockwise, seen from the tip of $\\vb B$', cx, 578, { size: 20, color: c.fg2, width: 420 });
            // the three components against time
            const F = g.frame(690, 205, 440, 300, [0, 4 * PI], [-1.15, 1.15]);
            g.grid(F, { yticks: [-1, 0, 1], xticks: [0, PI, 2 * PI, 3 * PI, 4 * PI], fmtX: QM.plot.fmtPi(1), xlabel: 'angle turned, |ω| t', font: 16, alpha: a1 });
            const x0 = ((w * s.T) % (4 * PI) + 4 * PI) % (4 * PI);
            if (a1 > 0) {
              g.fn(F, x => Math.sin(al) * Math.cos(x), { color: c.purple, width: 2.5, alpha: a1 });
              g.fn(F, x => Math.sin(al) * Math.sin(x), { color: c.teal, width: 2.5, alpha: a1 });
              g.line(F.X(x0), F.y, F.X(x0), F.y + F.h, { color: c.fg3, width: 1.2, alpha: a1 });
              g.dot(F.X(x0), F.Y(Math.sin(al) * Math.cos(x0)), { r: 7, color: c.purple, alpha: a1 });
              g.dot(F.X(x0), F.Y(Math.sin(al) * Math.sin(x0)), { r: 7, color: c.teal, alpha: a1 });
              g.tex('sx', '\\expval{S_x}', F.x + F.w + 12, F.Y(Math.sin(al)), { size: 22, color: c.purple, anchor: 'w', alpha: a1 });
              g.tex('sy', '\\expval{S_y}', F.x + F.w + 12, F.Y(0), { size: 22, color: c.teal, anchor: 'w', alpha: a1 });
              g.text('in units of ħ/2', F.x, F.y - 18, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            }
            if (a2 > 0) {
              g.line(F.x, F.Y(Math.cos(al)), F.x + F.w, F.Y(Math.cos(al)), { color: c.gold, width: 2.5, alpha: a2 });
              g.tex('sz', '\\expval{S_z}', F.x + F.w + 12, F.Y(Math.cos(al)) + 24, { size: 22, color: c.gold, anchor: 'w', alpha: a2 });
              g.md('cons', '$\\comm{\\Ham}{S_z} = 0$: the $z$ component never changes', F.x + F.w / 2, 590, { size: 22, color: c.gold, alpha: a2 });
            }
          }
        },
        say: [
          'Here is the motion, drawn for an electron. The average spin sweeps around a cone about the field, keeping its tilt, at an angular frequency equal to the size of omega. This is Larmor precession.',
          'The x and y components rise and fall a quarter cycle apart, like the shadows of a point on a turning wheel.',
          'The z component never changes. The Hamiltonian is a multiple of S z, so it commutes with S z. By Lesson 3.12, S z is conserved, and so is the energy.'
        ]
      },
      {
        show: { type: 'sim', title: 'Which way it turns', sim: 'q4cLarmor', config: { particle: 'proton', B: 1.5, alpha: 90, axis: 'y', rate: 0.25 }, cues: { 2: { particle: 'electron', reset: true } } },
        say: [
          'Which way does it turn? The azimuth is minus omega t, so the sign of omega decides.',
          'For a proton, omega is positive, and the spin turns clockwise, seen from the tip of the field. The odds of spin up along y dip first.',
          'For an electron, omega is negative. The spin turns counterclockwise, and in the same field about six hundred sixty times faster.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The average spin, component by component', size: 'sm',
          lines: [
            { tex: '\\expval{S_x} = \\begin{pmatrix} a^* & b^* \\end{pmatrix}\\frac{\\hbar}{2}\\begin{pmatrix} b \\\\ a \\end{pmatrix} = \\tfrac{\\hbar}{2}\\big(a^*b + b^*a\\big) = \\hbar\\,\\Re\\big(a^*b\\big)', note: '$z + z^* = 2\\Re z$, with $z = a^*b$ and $\\chi = (a, b)$', at: 1 },
            { tex: '\\expval{S_y} = \\begin{pmatrix} a^* & b^* \\end{pmatrix}\\frac{\\hbar}{2}\\begin{pmatrix} -ib \\\\ ia \\end{pmatrix} = -\\tfrac{i\\hbar}{2}\\big(a^*b - b^*a\\big) = \\hbar\\,\\Im\\big(a^*b\\big)', note: '$z - z^* = 2i\\Im z$', at: 2 },
            { tex: 'a^*b = \\cos\\tfrac{\\alpha}{2}\\sin\\tfrac{\\alpha}{2}\\,e^{-i\\omega t} = \\tfrac12\\sin\\alpha\\;e^{-i\\omega t}', note: '$2\\sin x\\cos x = \\sin 2x$', at: 3 },
            { tex: '\\expval{S_x} = \\tfrac{\\hbar}{2}\\sin\\alpha\\cos\\omega t, \\quad \\expval{S_y} = -\\tfrac{\\hbar}{2}\\sin\\alpha\\sin\\omega t, \\quad \\expval{S_z} = \\tfrac{\\hbar}{2}\\cos\\alpha', at: 4, box: true, size: 27 },
            { tex: '\\dv{\\expval{\\vb S}}{t} = \\gamma\\,\\expval{\\vb S}\\times\\vb B', note: 'the torque law of a classical spinning magnet', at: 5 }
          ]
        },
        say: [
          'The averages tell the same story, component by component.',
          'With chi equal to a, b, S x swaps the components, so its average is h-bar over two times a star b plus b star a. A number plus its conjugate is twice its real part.',
          'S y also swaps them, with factors minus i and i. That gives a number minus its conjugate, two i times its imaginary part: the average of S y is h-bar times the imaginary part of a star b.',
          'Here a star b combines the two phases into e to the minus i omega t, times cosine and sine of half alpha, which is half of sine alpha.',
          'Taking real and imaginary parts gives these components: x and y swing around at omega, and z stays fixed.',
          'They obey a classical law: the average spin changes at gamma times the average spin crossed with B, the torque law of a spinning magnet. A problem asks you to check it.'
        ],
        hold: 1
      },
      {
        section: 'Measurements over time',
        show: {
          type: 'canvas', title: 'What a measurement along $x$ finds',
          draw(g, s) {
            const c = g.c;
            g.tex('px', 'P(\\uparrow_x, t) = \\tfrac12\\big(1 + \\vu m\\cdot\\vu x\\big) = \\tfrac12\\big(1 + \\sin\\alpha\\cos\\omega t\\big)', 640, 172, { size: 30, alpha: g.alpha(s, 0) });
            const F = g.frame(150, 250, 830, 300, [0, 3], [0, 1.05]);
            g.grid(F, { yticks: [0, 0.5, 1], xticks: [0, 1, 2, 3], xlabel: 'time, in Larmor periods', font: 16, alpha: g.alpha(s, 0) });
            const sweep = k => (s.cue < k ? 0 : g.U.easeInOut((s.T - s.cues[k]) / 3.5));
            const u1 = sweep(1), u2 = sweep(2), u3 = sweep(3);
            if (u1 > 0) {
              g.fn(F, x => Math.pow(Math.cos(PI * x), 2), { color: c.purple, width: 3, upto: u1 });
              g.md('l90', '$\\alpha = 90^\\circ$', F.x + F.w + 14, F.Y(1.0), { size: 21, color: c.purple, anchor: 'w', alpha: g.alpha(s, 1) });
            }
            if (u2 > 0) {
              g.fn(F, x => 0.5 * (1 + Math.sin(PI / 4) * Math.cos(TAU * x)), { color: c.sky, width: 2.5, upto: u2 });
              g.md('l45', '$\\alpha = 45^\\circ$', F.x + F.w + 14, F.Y(0.854), { size: 21, color: c.sky, anchor: 'w', alpha: g.alpha(s, 2) });
            }
            if (u3 > 0) {
              g.fn(F, () => 0.5, { color: c.gold, width: 2.5, upto: u3 });
              g.md('lz', 'along $z$: always $\\tfrac12$', F.x + F.w + 14, F.Y(0.5), { size: 21, color: c.gold, anchor: 'w', alpha: g.alpha(s, 3) });
            }
          }
        },
        say: [
          'What does a measurement find as time passes? Lesson 4.12 says a spin pointing along m passes an analyzer along n with probability one half, times one plus m dot n.',
          'For an analyzer along x, m dot n is sine alpha cosine omega t. A spin that starts along x swings from certainly up to certainly down and back, once every period.',
          'A spin tilted only forty-five degrees from z swings less, between about fifteen and eighty-five percent.',
          'Along z, the odds never change. For the spin that started along x, they stay at one half.'
        ]
      },
      {
        show: { type: 'sim', title: 'Precession on the Bloch sphere', sim: 'twolevel', config: { field: { x: 0, y: 0, z: 1.6 }, theta: 1.5708, phi: 0, measureAxis: 'x', mode: 'static' }, cues: { 2: { field: { x: 1.3856, y: 0, z: 0.8 }, theta: 0, phi: 0, axis: 'z' } } },
        say: [
          'The simulation in Explore shows the same motion on the Bloch sphere of Lesson 3.11. The gold arrow is the precession axis, which for an electron points along the field.',
          'The bars give the odds for a measurement along x, rising and falling as the spin goes around.',
          'Now tilt the field sixty degrees from z, and start the spin straight up. It sweeps a cone around the tilted field, and on the far side it is one hundred twenty degrees from z.',
          'There the odds of spin up along z have dipped to cosine squared of sixty degrees, one quarter, before the spin comes back. Unit 6 builds magnetic resonance on this.'
        ],
        hold: 1
      },
      {
        section: 'Real spins',
        show: {
          type: 'table', title: 'Larmor frequencies in practice', size: 30,
          head: ['', 'per tesla', 'at 1.5 tesla', 'used in'],
          rows: [['electron', '28.0 GHz', '42.0 GHz, microwaves', 'electron spin resonance'], ['proton', '42.58 MHz', '63.9 MHz, radio', 'NMR and MRI scanners'], ['carbon-13 nucleus', '10.71 MHz', '16.1 MHz, radio', 'NMR of organic molecules']],
          at: [1, 2, 3]
        },
        say: [
          'How fast is this in practice? The frequency is the size of gamma, times B, over two pi.',
          'For an electron it is twenty-eight gigahertz per tesla, in the microwave range. Electron spin resonance uses it to find unpaired electrons in molecules and crystals.',
          'For a proton it is forty-two point six megahertz per tesla. A hospital scanner at one and a half tesla listens for hydrogen nuclei precessing at about sixty-four megahertz.',
          'Other nuclei have their own ratios. Carbon-13 turns about four times slower than a proton.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\boldsymbol{\\mu} = \\gamma\\vb S$ and $\\Ham = -\\gamma\\,\\vb B\\cdot\\vb S$. For the electron $\\gamma < 0$: its moment points opposite its spin.',
            'In a field along $z$, up and down are stationary, with $E = \\mp\\tfrac12\\hbar\\omega$ and $\\omega = \\gamma B_0$.',
            'Every other state precesses: $\\theta$ stays at $\\alpha$ while $\\phi = -\\omega t$. Protons turn clockwise seen from the tip of $\\vb B$, electrons counterclockwise.',
            'Along $x$, $P(\\uparrow_x) = \\tfrac12(1 + \\sin\\alpha\\cos\\omega t)$. Electrons precess at 28.0 GHz per tesla, protons at 42.6 MHz per tesla.'
          ]
        },
        say: [
          'To recap.',
          'A spin is a magnet with moment gamma S, and its energy in a field is minus gamma B dot S. For the electron, gamma is negative.',
          'In a field along z, spin up and spin down are the stationary states, split by h-bar times the size of omega.',
          'Every other state precesses: its tilt stays fixed while its azimuth turns at omega. Protons and electrons turn in opposite directions.',
          'Measurements along a perpendicular axis oscillate at that frequency, twenty-eight gigahertz per tesla for an electron. Next lesson: adding two angular momenta together.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4cLarmor', title: 'Larmor precession in real units',
        config: { particle: 'electron', B: 1, alpha: 90, axis: 'x' },
        intro: 'A spin sits in a uniform field $\\vb B$ along $+z$, or along $-z$ after you reverse it. The purple arrow is the spin direction $\\expval{\\vb S}$, and the teal arrow is the magnetic moment $\\boldsymbol{\\mu} = \\gamma\\vb S$. Time runs slowed down and is counted in Larmor periods; the readouts give the real frequency, period, and energy splitting for the particle and field you choose. The graph shows the odds for a measurement along the axis you pick.',
        tasks: [
          'With **Electron** selected, compare the teal and purple arrows. Then switch to **Proton**. Explain the difference using the sign of $\\gamma$.',
          'Predict the Larmor frequency of a proton at 1.50 T before you set the field, then check the readout. Then predict the electron’s frequency in the same field from the ratio of the two values of $\\gamma$, and check it.',
          'Measure along $y$, with the spin starting along $+x$. For a proton, predict whether P(up along y) rises or falls first. Check, then repeat for an electron.',
          'Set $\\alpha = 30^\\circ$ and measure along $z$. Predict P(up along z) and whether it changes in time. Then measure along $x$ and predict its largest and smallest values.',
          'Start a spin along $+x$, let it run for a quarter period (watch the **time (periods)** readout), and press **Reverse the field**. Predict where the spin points a quarter period later, and where it would have pointed without the reversal. Then watch.'
        ]
      },
      {
        sim: 'twolevel', title: 'Precession on the Bloch sphere',
        config: { field: { x: 0, y: 0, z: 1.6 }, theta: 1.5708, phi: 0, measureAxis: 'x', mode: 'static' },
        intro: 'The purple arrow is the spin direction on the Bloch sphere of Lesson 3.11. The gold arrow is the precession axis $\\boldsymbol{\\Omega} = -\\gamma\\vb B$, so that $\\Ham = \\tfrac{\\hbar}{2}\\boldsymbol{\\Omega}\\cdot\\boldsymbol{\\sigma}$; for an electron it points along $\\vb B$. The spin turns counterclockwise about $\\boldsymbol{\\Omega}$, seen from its tip, at angular frequency $|\\boldsymbol{\\Omega}|$ in the simulation’s time units. The bars give the odds for the chosen measurement axis. Keep **Static field** selected.',
        tasks: [
          'The field points along $z$ with $|\\Omega| = 1.6$. Predict the time for one full turn, $2\\pi/|\\Omega|$, then check it with the **time** readout.',
          'Switch **Measure along** to $z$. Predict how P(up along z) changes as the spin turns, then watch. Which commutator explains what you see?',
          'Tilt the field to $0.5\\pi$, so that it points along $x$. Measure along $z$ until the result is up, predict how P(up along z) evolves, and check that it swings all the way to 0.',
          'Tilt the field to $0.25\\pi$ and measure along $z$ until the result is up. Predict the smallest value P(up along z) reaches, using the cone: the farthest the spin gets from $z$ is twice the tilt.'
        ]
      }
    ],
    examples: [
      {
        title: 'Measuring Earth’s field with protons',
        prompt: 'A proton precession magnetometer polarizes the protons in a bottle of water, then lets them precess freely in Earth’s magnetic field, and counts the frequency of the signal they induce in a coil. At one site the signal is at 2.13 kHz. (a) Find the field. (b) Find the precession period and the energy splitting. (c) How fast would a free electron spin precess in the same field? Use $\\gamma_p/2\\pi = 42.58$ MHz/T, 28.0 GHz/T for the electron, and $h = 4.136\\times10^{-15}$ eV·s.',
        steps: [
          '**Frequency and field.** The Larmor frequency is $f = (\\gamma_p/2\\pi)B$, so $B = \\dfrac{f}{\\gamma_p/2\\pi} = \\dfrac{2130\\ \\text{Hz}}{42.58\\times10^{6}\\ \\text{Hz/T}} = 5.00\\times10^{-5}$ T $= 50.0\\ \\mu$T.',
          '**Period.** $T = 1/f = 1/2130\\ \\text{Hz} = 0.469$ ms.',
          '**Splitting.** $\\Delta E = hf = (4.136\\times10^{-15}\\ \\text{eV·s})(2130\\ \\text{Hz}) = 8.81\\times10^{-12}$ eV, far below the thermal energy $kT \\approx 0.025$ eV, which is why the protons must be polarized first.',
          '**The electron.** $f_e = (28.0\\ \\text{GHz/T})(50.0\\times10^{-6}\\ \\text{T}) = 1.40$ MHz, about 658 times faster than the proton, and turning the opposite way.',
          '**Why the method works.** The frequency depends only on $B$ and on $\\gamma_p$, a constant of nature, so counting cycles measures the field directly. No calibration of the coil is needed.'
        ],
        takeaway: 'Field, frequency, and splitting are locked together: $f = |\\gamma|B/2\\pi$ and $\\Delta E = hf$. Knowing $\\gamma$, a frequency is a field measurement.'
      },
      {
        title: 'An electron spin, fifty picoseconds later',
        prompt: 'An electron spin starts along $+x$ in a field of 0.200 T along $+z$. Use $\\gamma_e = -1.761\\times10^{11}\\ \\text{s}^{-1}\\text{T}^{-1}$. Find (a) $\\omega$ with its sign, the frequency, and the period; (b) $\\expval{\\vb S}$ and the probabilities of up along $x$ and up along $y$ at $t = 50$ ps; (c) the first time the spin points along $+y$.',
        steps: [
          '**$\\omega$ with its sign.** $\\omega = \\gamma_eB_0 = (-1.761\\times10^{11})(0.200)\\ \\text{s}^{-1} = -3.522\\times10^{10}\\ \\text{s}^{-1}$. The frequency is $|\\omega|/2\\pi = 5.605$ GHz, and the period is $178.4$ ps.',
          '**The direction.** With $\\alpha = 90^\\circ$ the spin stays in the $x$–$y$ plane with $\\phi = -\\omega t = +3.522\\times10^{10}\\ \\text{s}^{-1}\\,t$. The azimuth grows: counterclockwise seen from $+z$, from $+x$ toward $+y$.',
          '**At 50 ps.** $\\phi = (3.522\\times10^{10}\\ \\text{s}^{-1})(50\\times10^{-12}\\ \\text{s}) = 1.761$ rad $= 100.9^\\circ$.',
          '**The average spin.** $\\expval{\\vb S} = \\tfrac{\\hbar}{2}(\\cos\\phi, \\sin\\phi, 0) = \\tfrac{\\hbar}{2}(-0.189,\\ 0.982,\\ 0)$: just past $+y$.',
          '**The odds.** From $P = \\tfrac12(1 + \\vu m\\cdot\\vu n)$: $P(\\uparrow_x) = \\tfrac12(1 + \\cos\\phi) = 0.405$ and $P(\\uparrow_y) = \\tfrac12(1 + \\sin\\phi) = 0.991$.',
          '**First time along $+y$.** $\\phi = \\pi/2$ when $t = \\dfrac{\\pi/2}{|\\omega|} = \\dfrac{1.571}{3.522\\times10^{10}}$ s $= 44.6$ ps, a quarter period. A proton in the same field would reach $-y$ instead, and take 658 times as long.'
        ],
        takeaway: 'Keep the sign in $\\omega = \\gamma B_0$: it sets the direction of precession through $\\phi = -\\omega t$. Then every probability follows from $\\tfrac12(1 + \\vu m\\cdot\\vu n)$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'An MRI magnet', prompt: 'Find the Larmor frequency of a proton in a 3.0 T MRI magnet, in MHz. Use $\\gamma_p/2\\pi = 42.58$ MHz/T.', answer: 127.74, units: 'MHz', hints: ['The frequency is $(\\gamma_p/2\\pi)\\,B_0$.'], solution: '$f = (42.58\\ \\text{MHz/T})(3.0\\ \\text{T}) = 127.7$ MHz, twice the frequency of a 1.5 T scanner, since the frequency is proportional to the field.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'In Earth’s field', prompt: 'An electron spin precesses in Earth’s field, $B = 50\\ \\mu$T. How long does one turn take, in microseconds? Use 28.0 GHz/T for the electron.', answer: 0.71429, units: 'μs', hints: ['First find the frequency $f = (28.0\\ \\text{GHz/T})\\,B$, then the period $1/f$.'], solution: '$f = (28.0\\times10^{9}\\ \\text{Hz/T})(50\\times10^{-6}\\ \\text{T}) = 1.40\\times10^{6}$ Hz, so one turn takes $1/f = 0.714\\ \\mu$s.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'The splitting', prompt: 'Find the energy difference between the two spin states of a free electron in a 0.50 T field, in μeV. Use $\\Delta E = g\\mu_BB$ with $g = 2.0023$ and $\\mu_B = 5.788\\times10^{-5}$ eV/T.', answer: 57.95, units: 'μeV', hints: ['Multiply the three numbers, then convert eV to μeV.'], solution: '$\\Delta E = (2.0023)(5.788\\times10^{-5}\\ \\text{eV/T})(0.50\\ \\text{T}) = 5.795\\times10^{-5}$ eV $= 57.9\\ \\mu$eV. This is $\\hbar|\\omega|$, since $|\\gamma_e| = g\\mu_B/\\hbar$.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Doubling the field', prompt: 'A spin precesses in a uniform field. The field strength is suddenly doubled, with its direction unchanged. What happens to the precession?', choices: ['The period halves; the cone stays the same', 'The period doubles; the cone stays the same', 'The period halves, and the cone closes toward the field', 'The period stays the same; the cone opens wider'], answer: 0, why: ['Right: $|\\omega| = |\\gamma|B_0$ doubles, while the tilt $\\theta = \\alpha$ is untouched.', 'A stronger field turns the spin faster, not slower.', 'Nothing in the Hamiltonian can change the tilt, because $S_z$ is conserved.', 'The frequency is proportional to the field, so the period must change.'], hints: ['The angular frequency is $|\\gamma|B_0$. Which quantity is conserved?'], solution: 'Doubling $B_0$ doubles $|\\omega|$, so the period halves. The tilt stays the same because $\\comm{\\Ham}{S_z} = 0$: $\\expval{S_z}$, and with it the cone, cannot change.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Odds after a while', prompt: 'A spin starts along $+x$ in a field along $z$. What is the probability of finding it up along $x$ after 0.3 of a Larmor period?', answer: 0.34549, tol: 0.01, hints: ['With $\\alpha = 90^\\circ$, $P(\\uparrow_x) = \\tfrac12(1 + \\cos\\omega t)$, and $|\\omega| t = 2\\pi \\times 0.3$.'], solution: '$|\\omega| t = 0.6\\pi = 108^\\circ$, and the cosine is even, so the sign of $\\omega$ does not matter: $P = \\tfrac12(1 + \\cos 108^\\circ) = \\tfrac12(1 - 0.309) = 0.345$. The spin has turned past the $y$ axis, so it is now more likely down than up along $x$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Which way, in numbers', prompt: 'An electron spin starts along $+x$ in a field along $+z$. What is the probability of finding it up along $+y$ one eighth of a Larmor period later?', answer: 0.85355, tol: 0.01, hints: ['For the electron $\\omega < 0$, so $\\phi = -\\omega t$ grows: the spin turns from $+x$ toward $+y$.', 'After one eighth of a period, $\\phi = 45^\\circ$. Use $P = \\tfrac12(1 + \\sin\\phi)$.'], solution: 'The electron turns counterclockwise seen from $+z$, so after one eighth of a turn it points at $\\phi = +45^\\circ$, between $+x$ and $+y$. Then $P(\\uparrow_y) = \\tfrac12(1 + \\vu m\\cdot\\vu y) = \\tfrac12(1 + \\sin 45^\\circ) = 0.854$. A proton would point at $\\phi = -45^\\circ$, giving $\\tfrac12(1 - \\sin 45^\\circ) = 0.146$.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'Reversing the field', prompt: 'A spin starts along $+x$ in a uniform field $B_0$ along $+z$, with $\\omega = \\gamma B_0$ as in the lecture. At time $\\tau$ the field is suddenly reversed, to the same strength along $-z$. Find the probability of finding the spin up along $x$ at a later time $t > \\tau$. Enter it in terms of `omega`, `t`, and `tau`.', answer: '(1 + cos(omega*(t - 2*tau)))/2', vars: { omega: [0.2, 3], t: [3, 6], tau: [0.1, 2.5] }, placeholder: '(1 + ...)/2', hints: ['Before the reversal the azimuth is $\\phi = -\\omega t$, so it reaches $\\phi(\\tau) = -\\omega\\tau$. Reversing the field reverses the sign of $\\omega$, so from then on the azimuth runs the other way.', 'For a spin in the $x$–$y$ plane, $P(\\uparrow_x) = \\tfrac12(1 + \\cos\\phi)$.'], solution: 'Until $\\tau$ the spin stays in the $x$–$y$ plane ($\\alpha = 90^\\circ$) with $\\phi = -\\omega t$, so it reaches $\\phi(\\tau) = -\\omega\\tau$. After the reversal the field along $z$ is $-B_0$, so the angular frequency becomes $\\gamma(-B_0) = -\\omega$, and the azimuth grows at the rate $+\\omega$: $\\phi(t) = -\\omega\\tau + \\omega(t - \\tau) = \\omega(t - 2\\tau)$. Then $P(\\uparrow_x) = \\tfrac12\\big(1 + \\sin\\alpha\\cos\\phi\\big) = \\tfrac12\\big(1 + \\cos\\omega(t - 2\\tau)\\big)$. The cosine is even, so the answer is the same for protons and electrons. Check: at $t = 2\\tau$ the probability is 1. Reversing the field makes the spin retrace its path, so it is back along $+x$ once it has spent equal times in the two fields.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A tilted field', prompt: 'A uniform field points along a direction $35^\\circ$ from the $z$ axis. A spin starts up along $z$. As it precesses, what is the smallest value that the probability of finding it up along $z$ reaches?', answer: 0.67101, tol: 0.01, hints: ['The spin precesses on a cone about the field direction, keeping its angle to the field, which is $35^\\circ$ at the start.', 'On the far side of the cone the spin is $2 \\times 35^\\circ = 70^\\circ$ from $z$. Then use $P = \\cos^2(\\text{angle}/2)$.'], solution: 'The spin keeps its $35^\\circ$ angle to the field while it goes around, so its angle from $z$ runs from $0^\\circ$ up to $70^\\circ$ on the far side of the cone. There $P(\\uparrow_z) = \\cos^2(70^\\circ/2) = \\cos^2 35^\\circ = 0.671$. In general a field tilted by $\\beta$ (up to $90^\\circ$) brings the odds down to $\\cos^2\\beta$; a field at $90^\\circ$ flips the spin completely, which is the idea behind magnetic resonance.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The torque law', prompt: 'For $\\Ham = -\\omega S_z$, use $\\dv{\\expval{Q}}{t} = \\tfrac{i}{\\hbar}\\expval{\\comm{\\Ham}{Q}}$ (Lesson 3.12) and the spin commutators to show that $\\dv{\\expval{S_x}}{t} = \\omega\\expval{S_y}$, $\\dv{\\expval{S_y}}{t} = -\\omega\\expval{S_x}$, and $\\dv{\\expval{S_z}}{t} = 0$. Then show that these three equations are the components of $\\dv{\\expval{\\vb S}}{t} = \\gamma\\expval{\\vb S}\\times\\vb B$ with $\\vb B = B_0\\vu z$.', hints: ['You need $\\comm{S_z}{S_x} = i\\hbar S_y$ and $\\comm{S_z}{S_y} = -i\\hbar S_x$.', 'For the last part, $\\vb S\\times\\vu z = (S_y, -S_x, 0)$, and $\\gamma B_0 = \\omega$.'], solution: 'For $S_x$: $\\comm{\\Ham}{S_x} = -\\omega\\comm{S_z}{S_x} = -\\omega(i\\hbar S_y)$, so $\\dv{\\expval{S_x}}{t} = \\tfrac{i}{\\hbar}(-i\\hbar\\omega)\\expval{S_y} = \\omega\\expval{S_y}$. For $S_y$: $\\comm{\\Ham}{S_y} = -\\omega\\comm{S_z}{S_y} = -\\omega(-i\\hbar S_x) = i\\hbar\\omega S_x$, so $\\dv{\\expval{S_y}}{t} = \\tfrac{i}{\\hbar}(i\\hbar\\omega)\\expval{S_x} = -\\omega\\expval{S_x}$. For $S_z$ the commutator vanishes, so $\\expval{S_z}$ is constant. On the other side, $\\gamma\\expval{\\vb S}\\times B_0\\vu z = \\gamma B_0\\big(\\expval{S_y}, -\\expval{S_x}, 0\\big) = \\omega\\big(\\expval{S_y}, -\\expval{S_x}, 0\\big)$, the same three equations. Check with the lecture solution: $\\tfrac{\\dd}{\\dd t}\\big(\\tfrac{\\hbar}{2}\\sin\\alpha\\cos\\omega t\\big) = -\\tfrac{\\hbar}{2}\\omega\\sin\\alpha\\sin\\omega t = \\omega\\expval{S_y}$. Because $\\Ham$ is linear in $\\vb S$, the averages obey the classical torque law exactly.' }
    ],
    keyIdeas: [
      'A spin has magnetic moment $\\boldsymbol{\\mu} = \\gamma\\vb S$ and energy $\\Ham = -\\gamma\\,\\vb B\\cdot\\vb S$. For the electron $\\gamma = -g\\,e/2m_e < 0$, so its moment points opposite its spin.',
      'In a uniform field along $z$, spin up and spin down are the stationary states, with energies $\\mp\\tfrac12\\hbar\\omega$ where $\\omega = \\gamma B_0$, split by $\\hbar|\\omega|$.',
      'Any other state keeps its tilt and turns: $\\theta = \\alpha$ and $\\phi = -\\omega t$. This is Larmor precession, at angular frequency $|\\omega|$. Protons turn clockwise seen from the tip of $\\vb B$, electrons counterclockwise.',
      'The averages obey the classical torque law $\\dd\\expval{\\vb S}/\\dd t = \\gamma\\expval{\\vb S}\\times\\vb B$, and $\\expval{S_z}$ is conserved: a spin does not line up with a field on its own.',
      'Larmor frequencies are 28.0 GHz per tesla for electrons and 42.58 MHz per tesla for protons, the working frequencies of electron spin resonance and of NMR and MRI.'
    ],
    equations: [
      { label: 'Spin in a field', tex: '\\Ham = -\\gamma\\,\\vb B\\cdot\\vb S, \\qquad \\boldsymbol{\\mu} = \\gamma\\vb S' },
      { label: 'Energies, field along z', tex: 'E_\\uparrow = -\\tfrac12\\hbar\\omega, \\quad E_\\downarrow = +\\tfrac12\\hbar\\omega, \\quad \\omega = \\gamma B_0' },
      { label: 'Precession', tex: '\\theta = \\alpha, \\qquad \\phi(t) = -\\omega t' },
      { label: 'Torque law', tex: '\\dv{\\expval{\\vb S}}{t} = \\gamma\\,\\expval{\\vb S}\\times\\vb B' },
      { label: 'Measuring along x', tex: 'P(\\uparrow_x, t) = \\tfrac12\\big(1 + \\sin\\alpha\\cos\\omega t\\big)' }
    ],
    terms: [
      { term: 'Gyromagnetic ratio', def: 'The constant $\\gamma$ in $\\boldsymbol{\\mu} = \\gamma\\vb S$. Positive for the proton, negative for the electron.' },
      { term: 'Larmor precession', def: 'The steady turning of a spin direction about a uniform magnetic field, at a fixed angle to the field.' },
      { term: 'Larmor frequency', def: 'The precession rate $|\\gamma|B_0$ (angular) or $|\\gamma|B_0/2\\pi$ (in hertz), equal to the energy splitting divided by $\\hbar$ (or by $h$).' },
      { term: 'g factor', def: 'The dimensionless number in $\\gamma = -g\\,e/2m$ for an electron; $g = 2.0023$ for electron spin.' },
      { term: 'Magnetic resonance', def: 'Turning spins over with an oscillating field at their Larmor frequency; the principle of electron spin resonance, NMR, and MRI.' }
    ],
    further: [
      'C. P. Slichter, *Principles of Magnetic Resonance*, chapter 2, develops the rotating-frame picture behind NMR and MRI.',
      'The next lesson, 4.14, combines two spins into states of definite total spin.'
    ]
  });

  // =====================================================================================
  // 4.14  Adding angular momenta
  // =====================================================================================
  // ±1/2-style labels for quantum numbers
  const mStr = v => { const a = Math.abs(v), t = Math.abs(a - Math.round(a)) < 1e-9 ? String(Math.round(a)) : Math.round(a * 2) + '/2'; return (v < -1e-9 ? '−' : '') + t; };
  // Counting picture, adapted from edition 1: product states |m1 m2> on a grid (m1 decreasing to the right,
  // m2 decreasing downward, as in the cgTable simulation), with gold lines of constant total m, and beside it the
  // number of product states with each total m, arranged so that its columns are the ladders (multiplets).
  // o: { j1, j2, d (grid spacing), gx, gy (grid origin), r (dot radius), rx, ry (count origin), rd (row height),
  //      cw (column width), sym ('s' or 'j'), colorCues (cue at which each column is colored), labels }
  function addingPicture(g, s, o) {
    const c = g.c, j1 = o.j1, j2 = o.j2, d = o.d, Jmax = j1 + j2, Jmin = Math.abs(j1 - j2);
    const Pp = (m1, m2) => [o.gx + (j1 - m1) * d, o.gy + (j2 - m2) * d];
    const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
    const n1 = Math.round(2 * j1 + 1), n2 = Math.round(2 * j2 + 1);
    if (a1 > 0) for (let k = 0; k < n1 + n2 - 1; k++) {
      const M = Jmax - k, pts = [];
      for (let a = 0; a < n1; a++) { const m1 = j1 - a, m2 = M - m1; if (Math.abs(m2) <= j2 + 1e-9) pts.push(Pp(m1, m2)); }
      if (pts.length > 1) g.line(pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1], { color: c.gold, width: 2, alpha: 0.55 * a1 });
    }
    for (let a = 0; a < n1; a++) for (let b = 0; b < n2; b++) { const q = Pp(j1 - a, j2 - b); g.dot(q[0], q[1], { r: o.r || 10, color: c.fg2, alpha: a0 }); }
    for (let a = 0; a < n1; a++) g.text(mStr(j1 - a), Pp(j1 - a, j2)[0], o.gy - 36, { font: 'mono', size: 17, color: c.fg3, align: 'center', alpha: a0 });
    for (let b = 0; b < n2; b++) g.text(mStr(j2 - b), o.gx - 40, Pp(j1, j2 - b)[1], { font: 'mono', size: 17, color: c.fg3, align: 'right', alpha: a0 });
    g.tex('m1lab', 'm_1', Pp(-j1, j2)[0] + 34, o.gy - 36, { size: 22, color: c.fg3, anchor: 'w', alpha: a0 });
    g.tex('m2lab', 'm_2', o.gx - 40, Pp(j1, -j2)[1] + 34, { size: 22, color: c.fg3, anchor: 'e', alpha: a0 });
    if (o.labels) o.labels.forEach((L, i) => { const q = Pp(L[0], L[1]); g.tex('pl' + i, L[2], q[0], q[1] + 34, { size: 24, color: c.fg2, alpha: a0 }); });
    const cols = ['purple', 'teal', 'coral', 'sky'], cc = o.colorCues || [2, 3, 3, 3];
    const colorA = k => { const q = cc[Math.min(k, cc.length - 1)]; if (s.cue < q) return 0; const first = cc.indexOf(q); return g.U.ease((s.T - s.cues[q] - 0.9 * (k - first)) / 0.5); };
    for (let M = Jmax; M >= -Jmax - 1e-9; M -= 1) {
      const y = o.ry + (Jmax - M) * o.rd;
      let count = 0; for (let a = 0; a < n1; a++) { const m2 = M - (j1 - a); if (Math.abs(m2) <= j2 + 1e-9) count++; }
      g.text('m = ' + mStr(M), o.rx - 34, y, { font: 'mono', size: 17, color: c.fg3, align: 'right', alpha: a1 });
      for (let k = 0; k < count; k++) {
        const ak = a1 * g.U.ease((s.T - (s.cues[1] || 0) - 0.25 * (Jmax - M) - 0.1 * k) / 0.4);
        g.dot(o.rx + k * o.cw, y, { r: o.r || 10, color: colorA(k) > 0.5 ? c[cols[k]] : c.fg3, alpha: ak });
      }
    }
    let col = 0;
    for (let J = Jmax; J >= Jmin - 1e-9; J -= 1, col++) {
      const al = colorA(col);
      g.text((o.sym || 'j') + ' = ' + mStr(J), o.rx + col * o.cw, o.ry - 42, { font: 'mono', size: 18, color: c[cols[col]], align: 'center', alpha: al });
      g.text(Math.round(2 * J + 1) + (J === 0 ? ' state' : ' states'), o.rx + col * o.cw, o.ry + 2 * Jmax * o.rd + 40, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: al });
    }
  }

  QM.lesson({
    id: 'q4l14',
    title: 'Adding angular momenta',
    hook: 'Two spins make a triplet and a singlet, and the same bookkeeping works for any pair.',
    objectives: [
      'Describe two spins with the four product states, and explain why total $S_z$ is sharp in every product state while total $S^2$ is not.',
      'Build the triplet and the singlet from $\\ket{\\uparrow\\uparrow}$ with the total lowering operator and orthogonality, showing every step.',
      'State the rule $j = |j_1 - j_2|, \\dots, j_1 + j_2$, check it by counting states, and read Clebsch–Gordan coefficients as the numbers that change basis.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.14', title: 'Adding angular momenta', sub: 'Two spins make a triplet and a singlet' },
        say: [
          'An atom holds several angular momenta at once: the spins of its electrons, their orbital motion, and the spin of its nucleus.',
          'In this lesson we learn how two of them combine, starting with two spins one half and ending with a rule for any pair.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two spins: four product states', 'Total spin: what adds simply, and what does not', 'Down the ladder from the top: the triplet', 'The singlet, and swapping the particles', 'Any two angular momenta, and Clebsch–Gordan coefficients'] },
        say: [
          'Here is the plan.',
          'First, the four states of two spins.',
          'Then the total spin, and which parts of it add simply.',
          'Next, we walk down the ladder from the top to build three states called the triplet.',
          'Then the one state left over, the singlet, and what happens when we swap the particles.',
          'Finally, the rule for any two angular momenta, and the coefficients that translate between the two descriptions.'
        ],
        hold: 1
      },
      {
        section: 'Two spins',
        show: {
          type: 'eq', title: 'Two spins, four states', size: 'sm',
          lines: [
            { tex: '\\ket{\\uparrow\\uparrow}, \\quad \\ket{\\uparrow\\downarrow}, \\quad \\ket{\\downarrow\\uparrow}, \\quad \\ket{\\downarrow\\downarrow}', note: 'first arrow: particle 1; second arrow: particle 2', at: 1 },
            { tex: '\\Psi = c_1\\ket{\\uparrow\\uparrow} + c_2\\ket{\\uparrow\\downarrow} + c_3\\ket{\\downarrow\\uparrow} + c_4\\ket{\\downarrow\\downarrow}', note: 'four complex amplitudes', at: 2 },
            { tex: '|c_2|^2 = P(\\text{particle 1 up, particle 2 down})', note: 'the measurement rule (3.6)', at: 3 },
            { tex: 'S_z^{(1)}\\ket{\\uparrow\\downarrow} = +\\tfrac{\\hbar}{2}\\ket{\\uparrow\\downarrow}, \\qquad S_z^{(2)}\\ket{\\uparrow\\downarrow} = -\\tfrac{\\hbar}{2}\\ket{\\uparrow\\downarrow}', note: 'each operator acts on its own particle', at: 4 }
          ]
        },
        say: [
          'Take two spin one half particles, such as the electron and the proton in a hydrogen atom.',
          'Each is up or down along z, so together there are four possibilities. We write them as pairs of arrows: the first arrow for particle one, the second for particle two.',
          'A general state of the pair combines all four, with four complex amplitudes.',
          'By the measurement rule of Lesson 3.6, the squared size of each amplitude is the probability of finding that pair of results.',
          'An operator for particle one acts only on the first arrow, and an operator for particle two only on the second.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Total spin: what adds simply', size: 'sm',
          lines: [
            { tex: '\\vb S = \\vb S^{(1)} + \\vb S^{(2)}', note: 'operators of different particles commute, so $\\comm{S_x}{S_y} = i\\hbar S_z$ holds for the total too', at: 0 },
            { tex: 'S_z\\ket{\\uparrow\\downarrow} = \\Big(\\frac{\\hbar}{2} - \\frac{\\hbar}{2}\\Big)\\ket{\\uparrow\\downarrow} = 0', note: 'the $z$ components add', at: 1 },
            { tex: 'm = m_1 + m_2: \\quad \\ket{\\uparrow\\uparrow}: 1, \\quad \\ket{\\uparrow\\downarrow}: 0, \\quad \\ket{\\downarrow\\uparrow}: 0, \\quad \\ket{\\downarrow\\downarrow}: -1', at: 2, box: true },
            { tex: 'S^2 = \\big(\\vb S^{(1)} + \\vb S^{(2)}\\big)^2 = \\big(S^{(1)}\\big)^2 + \\big(S^{(2)}\\big)^2 + 2\\,\\vb S^{(1)}\\cdot\\vb S^{(2)}', note: 'a cross term appears', at: 3 }
          ]
        },
        say: [
          'The total spin is the sum of the two spins. Operators for different particles commute, so their order never matters, and the total obeys the same commutators as each spin: it is itself an angular momentum.',
          'The z components simply add. On up-down, S z gives plus h-bar over two from the first particle and minus h-bar over two from the second: zero.',
          'So every product state already has a definite total m: one, zero, zero, and minus one.',
          'The total spin squared is not so simple. Squaring the sum gives the two individual squares, plus a cross term: twice S one dot S two.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The cross term, in ladder operators', size: 'sm',
          lines: [
            { tex: '\\vb S^{(1)}\\cdot\\vb S^{(2)} = S_x^{(1)}S_x^{(2)} + S_y^{(1)}S_y^{(2)} + S_z^{(1)}S_z^{(2)}', at: 0 },
            { tex: 'S_x^{(1)}S_x^{(2)} = \\tfrac14\\big(S_+^{(1)} + S_-^{(1)}\\big)\\big(S_+^{(2)} + S_-^{(2)}\\big)', note: 'each $S_x = \\tfrac12(S_+ + S_-)$ (4.12)', at: 1 },
            { tex: 'S_y^{(1)}S_y^{(2)} = -\\tfrac14\\big(S_+^{(1)} - S_-^{(1)}\\big)\\big(S_+^{(2)} - S_-^{(2)}\\big)', note: 'each $S_y = \\tfrac{1}{2i}(S_+ - S_-)$, and $\\tfrac{1}{2i}\\cdot\\tfrac{1}{2i} = -\\tfrac14$', at: 2 },
            { tex: 'S_x^{(1)}S_x^{(2)} + S_y^{(1)}S_y^{(2)} = \\tfrac12\\big(S_+^{(1)}S_-^{(2)} + S_-^{(1)}S_+^{(2)}\\big)', note: 'the $S_+S_+$ and $S_-S_-$ terms cancel; the mixed terms add', at: 3, box: true }
          ]
        },
        say: [
          'Why does the cross term matter? Write the dot product out, component by component.',
          'Rewrite each x part with the ladder operators of Lesson 4.12: S x is one half of the sum of S plus and S minus.',
          'Each y part uses the difference of S plus and S minus, divided by two i. Two such factors bring one over two i, squared, which is minus one quarter.',
          'Expand both products and add. The terms that raise both spins, or lower both, cancel. The mixed terms add, leaving one half of S plus on one particle times S minus on the other, in both orders.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The cross term flips both spins', size: 'sm',
          lines: [
            { tex: 'S_-^{(1)}S_+^{(2)}\\ket{\\uparrow\\downarrow} = \\hbar^2\\ket{\\downarrow\\uparrow}, \\qquad S_+^{(1)}S_-^{(2)}\\ket{\\uparrow\\downarrow} = 0', note: 'a flip-flop', at: 0 },
            { tex: 'S^2\\ket{\\uparrow\\downarrow} = \\big(\\tfrac34 + \\tfrac34\\big)\\hbar^2\\ket{\\uparrow\\downarrow} - \\tfrac12\\hbar^2\\ket{\\uparrow\\downarrow} + \\hbar^2\\ket{\\downarrow\\uparrow}', note: 'the squares, then $2S_z^{(1)}S_z^{(2)}$, then twice the half flip-flop', at: 1 },
            { tex: '= \\hbar^2\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big)', note: 'not a multiple of $\\ket{\\uparrow\\downarrow}$', at: 2, box: true }
          ]
        },
        say: [
          'That piece raises one spin and lowers the other. On up-down, lowering the first spin and raising the second gives h-bar squared times down-up: a flip-flop. The other term gives zero, because the first spin is already up.',
          'Now add the pieces of S squared. The two squares give three halves h-bar squared, and twice the product of the z parts gives minus one half h-bar squared. The factor two also doubles the half flip-flop.',
          'So S squared turns up-down into h-bar squared times up-down plus down-up. In words: up-down is not a state of definite total spin.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Counting states by total $m$',
          draw(g, s) {
            addingPicture(g, s, { j1: 0.5, j2: 0.5, d: 220, gx: 250, gy: 270, r: 12, rx: 860, ry: 300, rd: 110, cw: 150, sym: 's', colorCues: [2, 3],
              labels: [[0.5, 0.5, '\\ket{\\uparrow\\uparrow}'], [-0.5, 0.5, '\\ket{\\downarrow\\uparrow}'], [0.5, -0.5, '\\ket{\\uparrow\\downarrow}'], [-0.5, -0.5, '\\ket{\\downarrow\\downarrow}']] });
            g.md('cap', 'A total spin $s$ needs a full ladder: one state for each $m$ from $-s$ to $s$.', 640, 640, { size: 23, color: g.c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: [
          'Here is a way to see which total spins can occur. Arrange the four product states in a grid by m one and m two.',
          'Gold lines join states with the same total m. Count them: one state with m equal to one, two with m equal to zero, and one with m equal to minus one.',
          'A total spin s needs a complete ladder, one state for each m from minus s to s. A ladder of three rungs, s equal to one, takes one state from each row.',
          'One state with m equal to zero is left over: a ladder with a single rung, s equal to zero. Three plus one is four, so every state is accounted for.'
        ],
        hold: 1
      },
      {
        section: 'The triplet',
        show: {
          type: 'eq', title: 'Down the ladder from the top', size: 'sm',
          lines: [
            { tex: '\\ket{1\\,1} = \\ket{\\uparrow\\uparrow}', note: 'total states $\\ket{s\\,m}$; this is the only state with $m = 1$', at: 0 },
            { tex: 'S_- = S_-^{(1)} + S_-^{(2)}', note: 'the total lowering operator', at: 1 },
            { tex: 'S_-\\ket{1\\,1} = \\hbar\\sqrt{1\\cdot 2 - 1\\cdot 0}\\;\\ket{1\\,0} = \\sqrt2\\,\\hbar\\ket{1\\,0}', note: 'step size of Lesson 4.10, $s = m = 1$', at: 2 },
            { tex: 'S_-\\ket{\\uparrow\\uparrow} = \\hbar\\ket{\\downarrow\\uparrow} + \\hbar\\ket{\\uparrow\\downarrow}', note: 'lower particle 1, then particle 2', at: 3 },
            { tex: '\\ket{1\\,0} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big)', note: 'set the two equal, divide by $\\sqrt2\\,\\hbar$', at: 4, box: true }
          ]
        },
        say: [
          'Now build the states, labeled by total s and m. Both spins up is the only state with m equal to one, so it must be the top rung of the s equals one ladder.',
          'To step down, use the total lowering operator: the lowering operator of particle one plus that of particle two.',
          'On the left, the step size from Lesson 4.10, with s and m both equal to one, gives root two h-bar times the next rung.',
          'On the right, each particle takes its turn. Lowering the first spin gives h-bar down-up; lowering the second gives h-bar up-down.',
          'Set the two sides equal and divide by root two h-bar: the middle rung is an even mix of up-down and down-up.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The bottom rung', size: 'sm',
          lines: [
            { tex: 'S_-\\ket{1\\,0} = \\hbar\\sqrt{1\\cdot 2 - 0\\cdot(-1)}\\;\\ket{1,-1} = \\sqrt2\\,\\hbar\\ket{1,-1}', at: 0 },
            { tex: 'S_-\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big) = \\tfrac{\\hbar}{\\sqrt2}\\big(\\ket{\\downarrow\\downarrow} + \\ket{\\downarrow\\downarrow}\\big) = \\sqrt2\\,\\hbar\\ket{\\downarrow\\downarrow}', note: 'each term has one up spin to lower', at: 1 },
            { tex: '\\ket{1,-1} = \\ket{\\downarrow\\downarrow}', note: 'the only state with $m = -1$: the triplet is complete', at: 2, box: true }
          ]
        },
        say: [
          'One more step down. On the left, the step from m equal to zero is again root two h-bar.',
          'On the right, each term has exactly one up spin to lower, and each gives h-bar down-down. Together that is root two h-bar down-down.',
          'So the bottom rung is both spins down, as it must be: it is the only state with m equal to minus one. These three states are called the triplet.'
        ]
      },
      {
        section: 'The singlet',
        show: {
          type: 'eq', title: 'The singlet', size: 'sm',
          lines: [
            { tex: '\\ket{0\\,0} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)', note: 'the other state with $m = 0$; a different eigenvalue of $S^2$ means an orthogonal state (M3.6)', at: 0, box: true },
            { tex: '\\braket{1\\,0}{0\\,0} = \\tfrac12\\big(1\\cdot 1 + 1\\cdot(-1)\\big) = 0', note: 'orthogonal to the triplet', at: 1 },
            { tex: 'S_-\\ket{0\\,0} = \\tfrac{\\hbar}{\\sqrt2}\\big(\\ket{\\downarrow\\downarrow} - \\ket{\\downarrow\\downarrow}\\big) = 0, \\qquad S_+\\ket{0\\,0} = 0', note: 'a single rung: $s = 0$', at: 2 },
            { tex: '\\text{swap } 1 \\leftrightarrow 2: \\quad \\text{each triplet state unchanged}, \\quad \\ket{0\\,0} \\to -\\ket{0\\,0}', note: 'symmetric and antisymmetric', at: 3 }
          ]
        },
        say: [
          'One state is left: the other combination with m equal to zero. It has a different total spin, so it must be orthogonal to the middle rung of the triplet, and its two terms get opposite signs.',
          'Check: the inner product with the triplet state is one half times one minus one, which is zero.',
          'Lowering it gives zero, because the two terms cancel, and so does raising it. It is a ladder with a single rung, total spin zero: the singlet.',
          'Swap the two particles, and every triplet state comes back unchanged, while the singlet changes sign. Unit 5 shows why that matters for electrons.'
        ],
        ask: { q: 'Two spin-$\\tfrac12$ particles are prepared in the product state $\\ket{\\uparrow\\downarrow}$. What does a measurement of the total $S^2$ give?', choices: ['$2\\hbar^2$ with certainty', '$0$ with certainty, since $m = 0$', '$2\\hbar^2$ or $0$, each with probability $\\tfrac12$', '$\\tfrac32\\hbar^2$, the sum of the two separate values'], answer: 2, explain: 'Adding the triplet and singlet states with $m = 0$ gives $\\ket{\\uparrow\\downarrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1\\,0} + \\ket{0\\,0}\\big)$, an even mix. So $S^2$ gives $s(s + 1)\\hbar^2 = 2\\hbar^2$ or $0$, each half the time. Total $m = 0$ does not mean $s = 0$, and squares of angular momenta do not simply add.' }
      },
      {
        show: { type: 'sim', title: 'The same states as coefficients', sim: 'cgTable', config: { j1: 0.5, j2: 0.5, J: 1, M: 1 }, cues: { 1: { J: 1, M: 0 }, 2: { J: 1, M: -1 }, 3: { J: 0, M: 0 } } },
        say: [
          'Here are the same four states as tables of coefficients. The grid holds the product states; the area of each dot is a probability, purple for a positive coefficient and teal for a negative one.',
          'The middle rung of the triplet: equal weights on up-down and down-up, both positive.',
          'The bottom rung: both spins down.',
          'And the singlet: the same two product states as the middle rung, with opposite signs.'
        ]
      },
      {
        section: 'Any two angular momenta',
        show: {
          type: 'canvas', title: 'Adding $j_1 = 2$ and $j_2 = 1$',
          draw(g, s) {
            addingPicture(g, s, { j1: 2, j2: 1, d: 74, gx: 190, gy: 290, r: 10, rx: 800, ry: 250, rd: 50, cw: 120, colorCues: [2, 3, 3] });
            g.md('cap', 'Each total state $\\ket{j\\,m}$ is a combination of the product states on its gold line.', 640, 648, { size: 22, color: g.c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'The same counting works for any two angular momenta. Take j one equal to two and j two equal to one: five times three, fifteen product states.',
          'Count them by total m along the gold lines. The numbers rise one, two, three, stay at three, then fall back.',
          'The largest m, three, occurs once, so the biggest ladder has j equal to three: seven states.',
          'What is left starts at m equal to two, so the next ladder has j equal to two, and the last one j equal to one. Seven plus five plus three is fifteen.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The rule for any pair', size: 'sm',
          lines: [
            { tex: 'j = |j_1 - j_2|,\\ \\ |j_1 - j_2| + 1,\\ \\ \\dots,\\ \\ j_1 + j_2', at: 0, box: true },
            { tex: '\\sum_{j = |j_1 - j_2|}^{j_1 + j_2} (2j + 1) = (2j_1 + 1)(2j_2 + 1)', note: 'every product state used once', at: 1 },
            { tex: '\\ket{j\\,m} = \\sum_{m_1 + m_2 = m} C^{\\,j_1 j_2 j}_{m_1 m_2 m}\\,\\ket{j_1 m_1}\\ket{j_2 m_2}', note: 'Clebsch–Gordan coefficients', at: 2 },
            { tex: 'C^{\\,j_1 j_2 j}_{m_1 m_2 m} = \\big(\\bra{j_1 m_1}\\bra{j_2 m_2}\\big)\\ket{j\\,m}', note: 'components, as in M3.2', at: 3 }
          ]
        },
        say: [
          'So the rule is: j runs from the difference of j one and j two up to their sum, in steps of one.',
          'The count always matches: adding two j plus one over the allowed values of j gives the number of product states.',
          'Each total state is a combination of the product states whose m one and m two add up to m. The coefficients are called Clebsch-Gordan coefficients.',
          'They are components in the sense of Lesson M3.2: inner products of a total state with the product states. Together they form the matrix that turns one orthonormal basis into the other.'
        ],
        hold: 1,
        ask: { q: 'Two angular momenta with $j_1 = 1$ and $j_2 = 1$ combine. Which values of the total $j$ occur?', choices: ['$2$ only', '$0$ and $2$', '$0$, $1$, and $2$', '$1$ and $2$'], answer: 2, explain: 'From $|j_1 - j_2| = 0$ up to $j_1 + j_2 = 2$ in steps of one: $j = 0, 1, 2$. The count checks: $1 + 3 + 5 = 9 = 3 \\times 3$.' }
      },
      {
        show: { type: 'sim', title: 'Orbit plus spin: a p electron', sim: 'cgTable', config: { j1: 1, j2: 0.5, J: 1.5, M: 0.5 }, cues: { 2: { J: 0.5, M: 0.5 } } },
        say: [
          'A case that matters in every atom: a p electron, with orbital angular momentum one and spin one half. Its total j is three halves or one half.',
          'The state with j equal to three halves and m equal to one half is two thirds of one product state and one third of the other, both coefficients positive.',
          'The state with j equal to one half uses the same two product states, with the weights swapped and one sign reversed, so that the two are orthogonal.',
          'In hydrogen these two values of j have slightly different energies, because of spin-orbit coupling: the fine structure of Unit 6.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Two spins have four product states. The $z$ components add, $m = m_1 + m_2$, but $S^2$ contains a flip-flop cross term.',
            'Triplet, $s = 1$: $\\ket{\\uparrow\\uparrow}$, $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big)$, $\\ket{\\downarrow\\downarrow}$, symmetric. Singlet, $s = 0$: $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)$, antisymmetric.',
            'Build from the top: lower with $S_- = S_-^{(1)} + S_-^{(2)}$, then use orthogonality to start each smaller ladder.',
            'For any pair, $j = |j_1 - j_2|, \\dots, j_1 + j_2$, and Clebsch–Gordan coefficients change basis between $\\ket{j_1 m_1}\\ket{j_2 m_2}$ and $\\ket{j\\,m}$.'
          ]
        },
        say: [
          'To recap.',
          'Two spins have four product states. Their z components simply add, but the total spin squared contains a flip-flop term.',
          'Two spins one half combine into a triplet with total spin one, symmetric under exchange, and a singlet with total spin zero, antisymmetric.',
          'We build the states from the top: lower with the total lowering operator, then use orthogonality to start each smaller ladder.',
          'For any pair, j runs from the difference to the sum, and Clebsch-Gordan coefficients translate between the two bases. That completes our study of angular momentum.'
        ]
      }
    ],
    explore: [
      {
        sim: 'cgTable', title: 'Clebsch–Gordan coefficients',
        config: { j1: 0.5, j2: 0.5, J: 1, M: 0 },
        intro: 'Choose two angular momenta $j_1$ and $j_2$. The grid on the left holds the product states $\\ket{m_1, m_2}$; the panel on the right lists the total states $\\ket{j, m}$, one column per value of $j$. Select a rung to see that total state written in the product basis: dot areas are the probabilities $|C|^2$, purple for positive coefficients and teal for negative ones. The signs follow the standard Condon–Shortley convention.',
        tasks: [
          'With $j_1 = j_2 = \\tfrac12$, predict the coefficients of $\\ket{1, 0}$ and $\\ket{0, 0}$ before you select them, then check. Which of the two changes sign when the particles are swapped?',
          'Set $j_1 = 1$ and $j_2 = 1$. Predict the allowed values of $j$ and the total number of states, then check the readouts.',
          'Set $j_1 = 2$ and $j_2 = 1$ and select a rung with $m = 0$. Count the product states on the gold line, and predict which values of $j$ have a state with $m = 0$. Then select those states in turn.',
          'With $j_1 = 1$ and $j_2 = \\tfrac12$, select $\\ket{\\tfrac32, \\tfrac12}$ and then $\\ket{\\tfrac12, \\tfrac12}$. Before you look, predict which product states each one uses. Then check that the two lists of coefficients are orthogonal.',
          'Pick any $j_1$ and $j_2$, and compare the top rung $\\ket{j, j}$ of a column with its bottom rung $\\ket{j, -j}$. How are their probabilities related?'
        ]
      }
    ],
    examples: [
      {
        title: 'Total spin of a pair prepared along different axes',
        prompt: 'Particle 1 is prepared spin up along $x$ and particle 2 spin down along $z$, so the pair is in $\\Psi = \\ket{\\uparrow_x}\\ket{\\downarrow}$. Find the probabilities of each value of the total $S^2$ and of the total $S_z$, and the average of $S^2$.',
        steps: [
          '**Write particle 1 along $z$.** From Lesson 4.12, $\\ket{\\uparrow_x} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow} + \\ket{\\downarrow}\\big)$, so $\\Psi = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\downarrow}\\big)$.',
          '**Turn the $m = 0$ states around.** Adding and subtracting $\\ket{1\\,0}$ and $\\ket{0\\,0}$ gives $\\ket{\\uparrow\\downarrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1\\,0} + \\ket{0\\,0}\\big)$ and $\\ket{\\downarrow\\uparrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1\\,0} - \\ket{0\\,0}\\big)$. Also $\\ket{\\downarrow\\downarrow} = \\ket{1,-1}$.',
          '**Substitute.** $\\Psi = \\tfrac12\\ket{1\\,0} + \\tfrac12\\ket{0\\,0} + \\tfrac{1}{\\sqrt2}\\ket{1,-1}$.',
          '**Check normalization.** $\\tfrac14 + \\tfrac14 + \\tfrac12 = 1$.',
          '**Total spin.** $s = 1$ (that is, $S^2 = 2\\hbar^2$) has probability $\\tfrac14 + \\tfrac12 = \\tfrac34$; $s = 0$ has probability $\\tfrac14$.',
          '**Total $S_z$.** $m = 0$ with probability $\\tfrac14 + \\tfrac14 = \\tfrac12$, and $m = -1$ with probability $\\tfrac12$. Check from the product form: particle 2 is surely down, and particle 1 is up or down along $z$ half the time.',
          '**The average.** $\\expval{S^2} = \\tfrac34(2\\hbar^2) + \\tfrac14(0) = \\tfrac32\\hbar^2$.'
        ],
        takeaway: 'To find total-spin probabilities, rewrite the state in the triplet and singlet basis, using $\\ket{\\uparrow\\downarrow} = \\tfrac{1}{\\sqrt2}(\\ket{1\\,0} + \\ket{0\\,0})$ and $\\ket{\\downarrow\\uparrow} = \\tfrac{1}{\\sqrt2}(\\ket{1\\,0} - \\ket{0\\,0})$, then square the coefficients.'
      },
      {
        title: 'The 21-centimeter line of hydrogen',
        prompt: 'In the ground state of hydrogen the electron and proton spins interact through $\\Ham = \\dfrac{A}{\\hbar^2}\\,\\vb S_e\\cdot\\vb S_p$ with $A > 0$. Find the energies of the triplet and the singlet, and the photon emitted when an atom drops from one to the other, given that the measured splitting is $5.874\\ \\mu$eV. Use $h = 4.1357\\times10^{-15}$ eV·s and $c = 2.998\\times10^8$ m/s.',
        steps: [
          '**Make the coupling diagonal.** Squaring $\\vb S = \\vb S_e + \\vb S_p$ gave $S^2 = S_e^2 + S_p^2 + 2\\,\\vb S_e\\cdot\\vb S_p$, so $\\vb S_e\\cdot\\vb S_p = \\tfrac12\\big(S^2 - S_e^2 - S_p^2\\big)$. Each spin has $S_e^2 = S_p^2 = \\tfrac34\\hbar^2$.',
          '**Triplet.** $S^2 = 2\\hbar^2$, so $\\vb S_e\\cdot\\vb S_p = \\tfrac12\\big(2 - \\tfrac34 - \\tfrac34\\big)\\hbar^2 = \\tfrac14\\hbar^2$ and $E = \\tfrac14 A$ for all three states.',
          '**Singlet.** $S^2 = 0$, so $\\vb S_e\\cdot\\vb S_p = \\tfrac12\\big(0 - \\tfrac32\\big)\\hbar^2 = -\\tfrac34\\hbar^2$ and $E = -\\tfrac34 A$. With $A > 0$ the singlet is lower.',
          '**The splitting.** $\\tfrac14 A - \\big(-\\tfrac34 A\\big) = A$, so $A = 5.874\\ \\mu$eV.',
          '**The photon.** $f = \\Delta E/h = \\dfrac{5.874\\times10^{-6}\\ \\text{eV}}{4.1357\\times10^{-15}\\ \\text{eV·s}} = 1.420\\times10^{9}$ Hz, and $\\lambda = c/f = 0.211$ m: the famous 21-centimeter line.',
          '**Why astronomers see it.** In the gas between the stars, even at 50 K, $kT \\approx 4\\times10^{-3}$ eV is several hundred times larger than $A$, so all four states are almost equally filled and about three quarters of the atoms sit in the triplet. Each one waits about eleven million years on average before emitting, but there are so many atoms that this radio line maps the hydrogen of the whole galaxy.'
        ],
        takeaway: 'A coupling $\\vb S_1\\cdot\\vb S_2$ is diagonal in the total-spin basis: $\\vb S_1\\cdot\\vb S_2 = \\tfrac12(S^2 - S_1^2 - S_2^2)$, which is $\\tfrac14\\hbar^2$ in the triplet and $-\\tfrac34\\hbar^2$ in the singlet.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Allowed totals', prompt: 'Angular momenta $j_1 = \\tfrac32$ and $j_2 = 2$ are combined. Which values of the total $j$ occur?', choices: ['$\\tfrac12, \\tfrac32, \\tfrac52, \\tfrac72$', '$\\tfrac12$ and $\\tfrac72$ only', '$0, 1, 2, 3$', '$\\tfrac72$ only'], answer: 0, why: ['Right: from $|j_1 - j_2| = \\tfrac12$ up to $j_1 + j_2 = \\tfrac72$ in steps of one. Check: $2 + 4 + 6 + 8 = 20 = 4 \\times 5$.', 'Every value in between occurs too, in steps of one.', 'Here $m = m_1 + m_2$ is always a half-integer, so integer values of $j$ cannot occur.', 'Only $\\tfrac72$ would leave 12 of the 20 states without a home.'], hints: ['$j$ runs from $|j_1 - j_2|$ to $j_1 + j_2$ in steps of one.'], solution: '$j = \\tfrac12, \\tfrac32, \\tfrac52, \\tfrac72$. The counting checks: $(2 \\cdot \\tfrac12 + 1) + (2 \\cdot \\tfrac32 + 1) + (2 \\cdot \\tfrac52 + 1) + (2 \\cdot \\tfrac72 + 1) = 2 + 4 + 6 + 8 = 20 = (2 \\cdot \\tfrac32 + 1)(2 \\cdot 2 + 1)$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'One gold line', prompt: 'Angular momenta $j_1 = 2$ and $j_2 = 1$ are combined. How many product states $\\ket{m_1}\\ket{m_2}$ have total $m = 1$?', answer: 3, tolAbs: 0.01, hints: ['List the values of $m_2$ and, for each, the $m_1 = 1 - m_2$ it needs. Is that $m_1$ allowed?'], solution: 'With $m_2 = 1, 0, -1$ we need $m_1 = 0, 1, 2$, and all three are allowed values for $j_1 = 2$. So three product states have $m = 1$. In the lecture picture this is the third gold line, and it matches the three ladders, $j = 3, 2, 1$, that each have a rung at $m = 1$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Parallel spins', prompt: 'Find $\\expval{\\vb S_1\\cdot\\vb S_2}$ in any triplet state of two spin-$\\tfrac12$ particles, in units of $\\hbar^2$.', answer: 0.25, tol: 0.01, units: '$\\hbar^2$', hints: ['$\\vb S_1\\cdot\\vb S_2 = \\tfrac12\\big(S^2 - S_1^2 - S_2^2\\big)$.'], solution: 'In the triplet $S^2 = 1\\cdot 2\\,\\hbar^2 = 2\\hbar^2$, and $S_1^2 = S_2^2 = \\tfrac34\\hbar^2$. So $\\vb S_1\\cdot\\vb S_2 = \\tfrac12\\big(2 - \\tfrac32\\big)\\hbar^2 = \\tfrac14\\hbar^2$, the same for all three states. It is positive, a sign that the two spins lean the same way, though they are never exactly parallel.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'A product state', prompt: 'Two spin-$\\tfrac12$ particles are in the state $\\ket{\\uparrow\\downarrow}$. Select every true statement.', choices: ['The total $S_z$ is certainly $0$', 'A measurement of the total $S^2$ gives $2\\hbar^2$ or $0$, each with probability $\\tfrac12$', 'It is one of the triplet states', 'Swapping the two particles turns it into a different, orthogonal state', 'Its total spin is $s = \\tfrac12 + \\tfrac12 = 1$'], answer: [0, 1, 3], hints: ['Write $\\ket{\\uparrow\\downarrow}$ in terms of $\\ket{1\\,0}$ and $\\ket{0\\,0}$.'], solution: 'True: the first ($m = \\tfrac12 - \\tfrac12 = 0$ for this product state); the second, because $\\ket{\\uparrow\\downarrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{1\\,0} + \\ket{0\\,0}\\big)$; the fourth, since the swap gives $\\ket{\\downarrow\\uparrow}$, which is orthogonal to $\\ket{\\uparrow\\downarrow}$. False: the third, because it is half triplet and half singlet; the fifth, because the total spin is not definite in this state.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Projecting onto the singlet', prompt: 'Two spins are in the state $\\Psi = \\tfrac{1}{\\sqrt5}\\big(2\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)$. What is the probability that a measurement of the total $S^2$ gives zero?', answer: 0.9, tol: 0.01, hints: ['$S^2 = 0$ only in the singlet, so the probability is $\\big|\\braket{0\\,0}{\\Psi}\\big|^2$.'], solution: '$\\braket{0\\,0}{\\Psi} = \\tfrac{1}{\\sqrt2}\\cdot\\tfrac{1}{\\sqrt5}\\big(1\\cdot 2 + (-1)(-1)\\big) = \\tfrac{3}{\\sqrt{10}}$, so $P = \\tfrac{9}{10}$. The rest, $\\big|\\braket{1\\,0}{\\Psi}\\big|^2 = \\big(\\tfrac{2 - 1}{\\sqrt{10}}\\big)^2 = \\tfrac{1}{10}$, is triplet: opposite signs on the two terms make the state mostly singlet.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Down one more rung', prompt: 'An electron has orbital angular momentum $l = 1$ and spin $\\tfrac12$. The lecture gave $\\ket{\\tfrac32, \\tfrac12} = \\sqrt{\\tfrac23}\\,\\ket{1\\,0}\\ket{\\uparrow} + \\sqrt{\\tfrac13}\\,\\ket{1\\,1}\\ket{\\downarrow}$. Lower it once to find $\\ket{\\tfrac32, -\\tfrac12}$, then give the probability that $S_z = -\\hbar/2$ in that state.', answer: 0.66667, tol: 0.01, hints: ['On the left, $J_-\\ket{\\tfrac32, \\tfrac12} = \\hbar\\sqrt{\\tfrac{15}{4} + \\tfrac14}\\,\\ket{\\tfrac32, -\\tfrac12} = 2\\hbar\\ket{\\tfrac32, -\\tfrac12}$.', 'On the right use $J_- = L_- + S_-$ with $L_-\\ket{1\\,1} = \\sqrt2\\,\\hbar\\ket{1\\,0}$, $L_-\\ket{1\\,0} = \\sqrt2\\,\\hbar\\ket{1,-1}$, and $S_-\\ket{\\uparrow} = \\hbar\\ket{\\downarrow}$.'], solution: 'Lowering the right side: $\\sqrt{\\tfrac23}\\big(\\sqrt2\\,\\hbar\\ket{1,-1}\\ket{\\uparrow} + \\hbar\\ket{1\\,0}\\ket{\\downarrow}\\big) + \\sqrt{\\tfrac13}\\,\\sqrt2\\,\\hbar\\ket{1\\,0}\\ket{\\downarrow} = \\tfrac{2}{\\sqrt3}\\hbar\\ket{1,-1}\\ket{\\uparrow} + 2\\sqrt{\\tfrac23}\\,\\hbar\\ket{1\\,0}\\ket{\\downarrow}$. Dividing by $2\\hbar$: $\\ket{\\tfrac32, -\\tfrac12} = \\sqrt{\\tfrac13}\\,\\ket{1,-1}\\ket{\\uparrow} + \\sqrt{\\tfrac23}\\,\\ket{1\\,0}\\ket{\\downarrow}$. So $P(S_z = -\\tfrac{\\hbar}{2}) = \\tfrac23$, the mirror image of $\\ket{\\tfrac32, \\tfrac12}$. Check: $\\tfrac13 + \\tfrac23 = 1$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Reading the ladders backward', prompt: 'In an atom, the electrons have total angular momentum $j_1 = \\tfrac12$, and the nucleus has a spin $j_2$ that is not known. Together they form exactly two ladders of total angular momentum, one with 3 states and one with 5. What is $j_2$?', answer: 1.5, tolAbs: 0.01, hints: ['A ladder with $2j + 1$ states has total $j$. Which two values of $j$ do these ladders have?', 'Combining $\\tfrac12$ with $j_2$ gives the totals $j_2 - \\tfrac12$ and $j_2 + \\tfrac12$ (for $j_2 \\ge \\tfrac12$).'], solution: 'Ladders of 3 and 5 states have $j = 1$ and $j = 2$. By the rule, combining $\\tfrac12$ with $j_2$ gives totals from $|j_2 - \\tfrac12|$ up to $j_2 + \\tfrac12$: two values, one apart. So $j_2 + \\tfrac12 = 2$, which gives $j_2 = \\tfrac32$, and then $j_2 - \\tfrac12 = 1$ agrees. Check the count: $(2\\cdot\\tfrac12 + 1)(2\\cdot\\tfrac32 + 1) = 2 \\times 4 = 8 = 3 + 5$. The nuclei of sodium-23 and rubidium-87 have this spin, which is why the ground states of those atoms split into two such levels.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'How much singlet?', prompt: 'Particle 1 is prepared spin up along $z$, and particle 2 spin up along a direction in the $x$–$z$ plane at $120^\\circ$ from $z$. What is the probability that a measurement of the total $S^2$ gives zero?', answer: 0.375, tol: 0.01, hints: ['From Lesson 4.12, up along a direction in the $x$–$z$ plane at angle $\\theta$ from $z$ is $\\cos\\tfrac{\\theta}{2}\\ket{\\uparrow} + \\sin\\tfrac{\\theta}{2}\\ket{\\downarrow}$.', 'Write the pair in the product basis, take its inner product with the singlet $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)$, and square it.'], solution: 'Particle 2 is $\\cos 60^\\circ\\ket{\\uparrow} + \\sin 60^\\circ\\ket{\\downarrow} = \\tfrac12\\ket{\\uparrow} + \\tfrac{\\sqrt3}{2}\\ket{\\downarrow}$, so the pair is $\\Psi = \\tfrac12\\ket{\\uparrow\\uparrow} + \\tfrac{\\sqrt3}{2}\\ket{\\uparrow\\downarrow}$. Of these two product states only $\\ket{\\uparrow\\downarrow}$ appears in the singlet, with coefficient $\\tfrac{1}{\\sqrt2}$, so $\\braket{0\\,0}{\\Psi} = \\tfrac{1}{\\sqrt2}\\cdot\\tfrac{\\sqrt3}{2}$ and $P(S^2 = 0) = \\tfrac12\\cdot\\tfrac34 = \\tfrac38 = 0.375$. The other $\\tfrac58$ is triplet. Even with the spins $120^\\circ$ apart, the pair is mostly triplet. Turning particle 2 all the way to $180^\\circ$ gives $\\ket{\\uparrow\\downarrow}$, which is half singlet, the most this arrangement can reach.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Why the triplet is symmetric', prompt: 'Let $P_{12}$ swap the two particles: $P_{12}\\ket{\\uparrow\\downarrow} = \\ket{\\downarrow\\uparrow}$, $P_{12}\\ket{\\downarrow\\uparrow} = \\ket{\\uparrow\\downarrow}$, and $P_{12}$ leaves $\\ket{\\uparrow\\uparrow}$ and $\\ket{\\downarrow\\downarrow}$ unchanged. (a) Check on each of the four product states that $P_{12}S_- = S_-P_{12}$, where $S_- = S_-^{(1)} + S_-^{(2)}$. (b) Use (a), without writing the states out, to show that all three triplet states are symmetric: $P_{12}\\Psi = \\Psi$. (c) Explain why the singlet must then be antisymmetric.', hints: ['For (a), on $\\ket{\\uparrow\\downarrow}$: $S_-\\ket{\\uparrow\\downarrow} = \\hbar\\ket{\\downarrow\\downarrow}$, which $P_{12}$ leaves alone. In the other order, $P_{12}\\ket{\\uparrow\\downarrow} = \\ket{\\downarrow\\uparrow}$, and $S_-\\ket{\\downarrow\\uparrow} = \\hbar\\ket{\\downarrow\\downarrow}$.', 'For (b), start from $\\ket{1\\,1} = \\ket{\\uparrow\\uparrow}$ and apply $P_{12}$ to $S_-\\ket{1\\,1}$. For (c), write the singlet as $a\\ket{\\uparrow\\downarrow} + b\\ket{\\downarrow\\uparrow}$ and use its orthogonality to $\\ket{1\\,0}$.'], solution: '(a) On $\\ket{\\uparrow\\uparrow}$: $S_-$ gives $\\hbar\\big(\\ket{\\downarrow\\uparrow} + \\ket{\\uparrow\\downarrow}\\big)$, which $P_{12}$ leaves unchanged, and $S_-P_{12}\\ket{\\uparrow\\uparrow} = S_-\\ket{\\uparrow\\uparrow}$ is the same. On $\\ket{\\uparrow\\downarrow}$: $P_{12}S_-\\ket{\\uparrow\\downarrow} = P_{12}\\,\\hbar\\ket{\\downarrow\\downarrow} = \\hbar\\ket{\\downarrow\\downarrow}$, and $S_-P_{12}\\ket{\\uparrow\\downarrow} = S_-\\ket{\\downarrow\\uparrow} = \\hbar\\ket{\\downarrow\\downarrow}$. On $\\ket{\\downarrow\\uparrow}$ the same steps with the arrows swapped give $\\hbar\\ket{\\downarrow\\downarrow}$ both ways, and on $\\ket{\\downarrow\\downarrow}$ both orders give zero. Both sides are linear and agree on a basis, so $P_{12}S_- = S_-P_{12}$ on every state. In words: lowering the total does not care which particle is called number one. (b) $\\ket{1\\,1} = \\ket{\\uparrow\\uparrow}$ is symmetric. If $P_{12}\\Psi = \\Psi$, then $P_{12}(S_-\\Psi) = S_-P_{12}\\Psi = S_-\\Psi$, so $S_-\\Psi$ is symmetric too. The middle rung is $S_-\\ket{1\\,1}$ divided by $\\sqrt2\\,\\hbar$, and the bottom rung is $S_-\\ket{1\\,0}$ divided by $\\sqrt2\\,\\hbar$, so both are symmetric. (c) The singlet has $m = 0$, so it is $a\\ket{\\uparrow\\downarrow} + b\\ket{\\downarrow\\uparrow}$. Orthogonality to $\\ket{1\\,0} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big)$ requires $a + b = 0$. With $b = -a$, $P_{12}$ turns the state into $a\\ket{\\downarrow\\uparrow} - a\\ket{\\uparrow\\downarrow}$, which is minus the original: antisymmetric. Unit 5 shows why this sign matters for two electrons.' }
    ],
    keyIdeas: [
      'Two spins one-half have four product states $\\ket{\\uparrow\\uparrow}, \\ket{\\uparrow\\downarrow}, \\ket{\\downarrow\\uparrow}, \\ket{\\downarrow\\downarrow}$. The total $z$ component is sharp in each, $m = m_1 + m_2$, but the total $S^2$ is not, because of the flip-flop term in $2\\,\\vb S^{(1)}\\cdot\\vb S^{(2)}$.',
      'They combine into a triplet with $s = 1$: $\\ket{\\uparrow\\uparrow}$, $\\tfrac{1}{\\sqrt2}(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow})$, $\\ket{\\downarrow\\downarrow}$, symmetric under exchange; and a singlet with $s = 0$: $\\tfrac{1}{\\sqrt2}(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow})$, antisymmetric.',
      'The construction: start at the top state, lower with the total lowering operator to fill the largest ladder, and use orthogonality to find the top of each smaller one.',
      'For any pair, $j = |j_1 - j_2|, \\dots, j_1 + j_2$ in steps of one, and the counts match: $\\sum(2j + 1) = (2j_1 + 1)(2j_2 + 1)$.',
      'Clebsch–Gordan coefficients are the components of each $\\ket{j\\,m}$ in the product basis, so their squares are measurement probabilities.'
    ],
    equations: [
      { label: 'Triplet', tex: '\\ket{1\\,1} = \\ket{\\uparrow\\uparrow}, \\ \\ket{1\\,0} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\uparrow}\\big), \\ \\ket{1,-1} = \\ket{\\downarrow\\downarrow}' },
      { label: 'Singlet', tex: '\\ket{0\\,0} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)' },
      { label: 'Allowed totals', tex: 'j = |j_1 - j_2|, \\dots, j_1 + j_2, \\qquad m = m_1 + m_2' },
      { label: 'Spin coupling', tex: '\\vb S_1\\cdot\\vb S_2 = \\tfrac12\\big(S^2 - S_1^2 - S_2^2\\big)' },
      { label: 'Clebsch–Gordan expansion', tex: '\\ket{j\\,m} = \\sum_{m_1 + m_2 = m} C^{\\,j_1 j_2 j}_{m_1 m_2 m}\\,\\ket{j_1 m_1}\\ket{j_2 m_2}' }
    ],
    terms: [
      { term: 'Product basis', def: 'The states $\\ket{j_1 m_1}\\ket{j_2 m_2}$, in which each angular momentum separately has a definite $z$ component.' },
      { term: 'Total angular momentum', def: 'The sum $\\vb J = \\vb J^{(1)} + \\vb J^{(2)}$, itself an angular momentum with eigenstates $\\ket{j\\,m}$.' },
      { term: 'Triplet', def: 'The three states with total spin $s = 1$ formed from two spins one-half; symmetric under exchange of the particles.' },
      { term: 'Singlet', def: 'The single state with total spin $s = 0$ formed from two spins one-half, $\\tfrac{1}{\\sqrt2}(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow})$; antisymmetric under exchange.' },
      { term: 'Flip-flop term', def: 'The part $\\tfrac12\\big(S_+^{(1)}S_-^{(2)} + S_-^{(1)}S_+^{(2)}\\big)$ of $\\vb S^{(1)}\\cdot\\vb S^{(2)}$, which raises one spin while lowering the other.' },
      { term: 'Clebsch–Gordan coefficients', def: 'The numbers $C^{\\,j_1 j_2 j}_{m_1 m_2 m}$ that express each total state $\\ket{j\\,m}$ in the product basis.' }
    ],
    further: [
      'The Particle Data Group’s *Review of Particle Physics*, free online, includes a compact table of Clebsch–Gordan coefficients with the standard signs.',
      'Unit 5 uses the triplet and singlet to explain why two electrons in helium behave so differently in the two spin states.'
    ]
  });
})();
