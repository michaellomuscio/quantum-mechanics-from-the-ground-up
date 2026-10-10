/* Part III · Unit 2 (stationary states), lessons 2.13 to 2.18: how packets move and spread, the delta well
   and its scattering, the finite well, tunneling, and the shooting method.
   Canvas scenes draw in the 1280 × 720 stage, and every animation is a pure function of the scene state s.
   Inside the pictures we use natural units, ħ = m = 1. */
(function () {
  'use strict';
  const PI = Math.PI;
  const GOLD = '#b78c1f', CORAL = '#e05c48', TEAL = '#00a991', PURPLE = '#a96bdb';

  // ---------------------------------------------------------------- 2.13 helpers
  // A free Gaussian packet (ħ = m = 1), started at x0 with width s0 and wave number k0:
  // Ψ = (1 + it/2a)^(-1/2) exp[−(x − x0 − k0 t)² / 4a(1 + it/2a)] e^{i(k0 x − k0² t/2)}, a = s0². Peak 1 at t = 0.
  function freeGauss(x, t, o) {
    const a = o.s0 * o.s0, k0 = o.k0, bi = t / (2 * a), bb = 1 + bi * bi, y = x - o.x0 - k0 * t;
    const mod = Math.pow(bb, -0.25) * Math.exp(-y * y / (4 * a * bb));
    const ph = y * y * bi / (4 * a * bb) - 0.5 * Math.atan(bi) + k0 * x - 0.5 * k0 * k0 * t;
    return [mod * Math.cos(ph), mod * Math.sin(ph), mod, ph];
  }
  // x where the total phase of freeGauss equals 2πn (a crest of Re Ψ), by Newton's method from a guess.
  function crestAt(n, t, o, guess) {
    const a = o.s0 * o.s0, bi = t / (2 * a), bb = 1 + bi * bi;
    let x = guess;
    for (let it = 0; it < 12; it++) {
      const y = x - o.x0 - o.k0 * t;
      const f = freeGauss(x, t, o)[3] - 2 * PI * n, df = o.k0 + 2 * y * bi / (4 * a * bb);
      x -= f / df;
    }
    return x;
  }
  // The arrows of a packet at one point x: plane waves k = k0 ± 2.6 σk, weights φ(k), phases relative to the center.
  // One fixed rotation (chosen so the sum at the center points right) is applied to every arrow at every x.
  const SP = { k0: 2, sk: 0.32, t: 1.5, x0: 5, n: 41 };
  SP.xc = SP.x0 + SP.k0 * SP.t;
  const sumOf = arr => arr.reduce((p, q) => [p[0] + q[0], p[1] + q[1]], [0, 0]);
  function spArrows(x, rot) {
    const out = [], th0 = SP.k0 * (x - SP.x0) - 0.5 * SP.k0 * SP.k0 * SP.t;
    for (let j = 0; j < SP.n; j++) {
      const k = SP.k0 + 2.6 * SP.sk * (2 * j / (SP.n - 1) - 1);
      const w = Math.exp(-(k - SP.k0) * (k - SP.k0) / (4 * SP.sk * SP.sk)), th = k * (x - SP.x0) - 0.5 * k * k * SP.t - th0 + (rot || 0);
      out.push([w * Math.cos(th), w * Math.sin(th)]);
    }
    return out;
  }
  SP.rot = -Math.atan2(sumOf(spArrows(SP.xc))[1], sumOf(spArrows(SP.xc))[0]);

  // ======================================================================= 2.13
  QM.lesson({
    id: 'q2l13',
    title: 'The free particle: group velocity and spreading',
    hook: 'The envelope of a packet moves at the particle’s speed while its crests lag behind, and the packet spreads as it goes.',
    objectives: [
      'Find the phase velocity $\\omega/k$ of a plane wave and explain why it is not the speed of the particle.',
      'Derive the group velocity $v_g = \\dd\\omega/\\dd k$ from the condition that the plane waves of a packet agree in phase, and show that for a free particle it equals the classical velocity $\\hbar k_0/m$.',
      'Use $\\sigma(t) = \\sigma_0\\sqrt{1 + (t/\\tau)^2}$ with $\\tau = 2m\\sigma_0^2/\\hbar$ to estimate how fast a packet spreads, and read it as a spread of positions plus a spread of velocities.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.13', title: 'Group velocity and spreading', sub: 'How fast a free packet moves, why its crests lag behind, and why it cannot stay narrow' },
        say: ['In the last lesson we built a free particle out of plane waves, as a wave packet. Now we set that packet moving.', 'We ask two questions. How fast does it go? And what happens to its shape?']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Crests and the phase velocity $\\omega/k$', 'Adding the plane waves as arrows', 'The group velocity $\\dd\\omega/\\dd k$: the speed of the packet', 'How a Gaussian packet spreads', 'How fast real packets spread'] },
        say: ['Here is the plan.', 'First, how fast the crests of one plane wave move.', 'Then we add up the plane waves of a packet like arrows, to see where they reinforce.', 'That gives the speed of the packet itself, the group velocity.', 'Next, how a packet spreads as it moves.', 'And finally, numbers for an electron, a molecule, and a grain of dust.'],
        hold: 1
      },
      {
        section: 'Two speeds',
        show: {
          type: 'eq', title: 'A packet is a sum of plane waves',
          lines: [
            { tex: '\\Psi(x,t) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{\\infty}\\phi(k)\\,e^{i(kx - \\omega t)}\\,\\dd k', note: 'recall Lesson 2.12', at: 0 },
            { tex: 'E = \\hbar\\omega, \\qquad p = \\hbar k, \\qquad E = \\frac{p^2}{2m}', note: 'Lesson 1.4', at: 2 },
            { tex: '\\hbar\\omega = \\frac{\\hbar^2k^2}{2m} \\quad\\Longrightarrow\\quad \\omega(k) = \\frac{\\hbar k^2}{2m}', note: 'substitute, then divide by $\\hbar$', at: 3, box: true }
          ]
        },
        say: ['Recall from Lesson 2.12 that a free particle is a wave packet: an integral of plane waves, e to the i, k x minus omega t, each weighted by phi of k.', 'Here k is the wave number, and omega is the angular frequency, the rate at which the phase turns.', 'Each wave carries energy h-bar omega and momentum h-bar k, and for a free particle the energy is p squared over two m.', 'Substitute, and divide by h-bar: omega equals h-bar k squared over two m. This rule, omega as a function of k, is called the dispersion relation.']
      },
      {
        show: {
          type: 'eq', title: 'How fast does a crest move?',
          lines: [
            { tex: 'kx - \\omega t = \\text{constant}', note: 'a crest is a point of fixed phase', at: 1 },
            { tex: 'x = \\frac{\\omega}{k}\\,t + \\text{constant}', note: 'solve for $x$', at: 2 },
            { tex: 'v_{\\text{phase}} = \\frac{\\omega}{k} = \\frac{\\hbar k^2/2m}{k} = \\frac{\\hbar k}{2m}', note: 'the phase velocity', at: 3, box: true }
          ]
        },
        say: ['Start with one plane wave. How fast does one of its crests move?', 'A crest sits where the phase, k x minus omega t, has a fixed value. As time passes, x must change to keep it fixed.', 'Solving for x gives omega over k, times t, plus a constant. So the crest moves at the speed omega over k.', 'This is the phase velocity. With the dispersion relation it is h-bar k squared over two m, divided by k: h-bar k over two m.']
      },
      {
        show: {
          type: 'canvas', title: 'The crests lag behind the particle',
          draw(g, s) {
            const c = g.c, k = 2, w = 2, vp = w / k, vc = 2 * vp, L = 30, t = s.T * 1.2;
            const F = g.frame(110, 250, 1060, 240, [0, L], [-1.5, 1.5]);
            g.grid(F, { yticks: [0], xticks: false });
            g.fn(F, x => Math.cos(k * x - w * t), { color: c.purple, width: 3, n: 900 });
            const xc = ((4 * PI / k + vp * t) % L + L) % L;          // one crest, followed as it moves
            g.dot(F.X(xc), F.Y(1), { r: 9, color: c.gold });
            const a1 = g.alpha(s, 1);
            const xp = ((3 + vc * t) % L + L) % L;                   // a classical particle with p = ħk
            g.dot(F.X(xp), F.Y(-1.32), { r: 9, color: c.coral, alpha: a1 });
            g.md('l1', '$\\textcolor{' + GOLD + '}{\\bullet}$ one crest moves at $v_{\\text{phase}} = \\hbar k/2m$', 110, 190, { size: 25, color: c.fg2, anchor: 'w' });
            g.md('l2', '$\\textcolor{' + CORAL + '}{\\bullet}$ a classical particle with $p = \\hbar k$ moves at $p/m = \\hbar k/m$', 110, 560, { size: 25, color: c.fg2, anchor: 'w', alpha: a1 });
            g.md('l3', '$\\operatorname{Re}\\,e^{i(kx - \\omega t)}$', 1170, 225, { size: 24, color: c.purple, anchor: 'e' });
            g.md('cap', 'The crests cannot be what carries the particle.', 640, 630, { size: 24, color: c.fg, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is the real part of a plane wave. The gold dot rides on one crest, moving at the phase velocity.', 'A classical particle with the same momentum moves at p over m, which is h-bar k over m. That is the coral dot, and it moves twice as fast.', 'So the crests cannot be what carries the particle. To find out what does, we need the whole packet.']
      },
      {
        section: 'The group velocity',
        show: {
          type: 'canvas', title: 'Adding the plane waves as arrows',
          setup(g) {
            const xs = [], ds = [];
            let mx = 0;
            for (let i = 0; i <= 320; i++) { const x = 16 * i / 320, S = sumOf(spArrows(x)), d = S[0] * S[0] + S[1] * S[1]; xs.push(x); ds.push(d); mx = Math.max(mx, d); }
            g.state.xs = xs; g.state.ds = ds.map(d => d / mx); g.state.mx = mx;
          },
          draw(g, s) {
            const c = g.c, st = g.state, XC = SP.xc;
            let x = XC;
            if (s.cue >= 2) x = XC + 5 * g.U.easeInOut((s.T - s.cues[2]) / 3);
            if (s.cue >= 3) x = XC + 5 - 11 * g.U.easeInOut((s.T - s.cues[3]) / 8);
            // left: the packet at one moment, with the point x marked
            const F = g.frame(90, 210, 500, 300, [0, 16], [0, 1.18]);
            g.grid(F, { yticks: [0], xticks: [0, 4, 8, 12, 16] });
            g.path(F, st.xs, st.ds, { color: c.purple, width: 2.5 });
            g.area(F, st.xs, st.ds, { color: c.purple, alpha: 0.16 });
            const arr = spArrows(x, SP.rot), S = sumOf(arr), d = (S[0] * S[0] + S[1] * S[1]) / st.mx;
            g.vline(F, x, { color: c.gold, width: 2, y0: 0, y1: 1.15 });
            g.dot(F.X(x), F.Y(d), { r: 8, color: c.gold });
            g.md('pl', '$|\\Psi(x,t)|^2$ at one moment', F.x, F.y - 26, { size: 22, color: c.fg2, anchor: 'w' });
            g.text('x', F.x + F.w, F.y + F.h + 44, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            // right: one arrow per plane wave, tip to tail, and their sum
            const ox = 700, oy = 440, sc = 17;
            let px = ox, py = oy;
            arr.forEach(a => {
              const qx = px + a[0] * sc, qy = py - a[1] * sc, len = Math.hypot(qx - px, qy - py);
              if (len > 1.5) g.arrow(px, py, qx, qy, { color: c.purple, width: 2, head: Math.min(7, 0.6 * len) });
              px = qx; py = qy;
            });
            const len = Math.hypot(px - ox, py - oy);
            if (len > 3) g.arrow(ox, oy, px, py, { color: c.gold, width: 3, head: Math.min(14, 0.5 * len) });
            g.dot(ox, oy, { r: 5, color: c.fg2 });
            g.md('ar', 'one arrow per plane wave, $\\phi(k)\\,e^{i\\theta(k)}$', 690, 210, { size: 22, color: c.fg2, anchor: 'w' });
            g.text('x = ' + x.toFixed(1), 1180, 250, { font: 'mono', size: 19, color: c.gold, align: 'right' });
            const cap = s.cue >= 3 ? 'The length of the gold sum traces out the packet.' : s.cue >= 2 ? 'Away from the center the phases drift, and the arrows curl up.' : 'At the center the phases agree, and the arrows line up.';
            g.md('cap', cap, 640, 625, { size: 24, color: c.fg, alpha: g.alpha(s, 1) });
          }
        },
        say: ['At one point x, the packet is a sum of complex numbers, one from each plane wave. As in Lesson M1.4, adding them means placing arrows tip to tail.', 'Each arrow has a length set by phi of k and a direction set by its phase. At the center of the packet the phases agree, the arrows line up, and their gold sum is long.', 'Away from the center, the phase changes steadily from one wave number to the next. The arrows curl around, and their sum nearly cancels.', 'Sweep across, and the length of the gold arrow traces out the packet. The packet sits where its waves agree in phase.']
      },
      {
        show: {
          type: 'eq', title: 'Where the phases agree', size: 'sm',
          lines: [
            { tex: '\\theta(k) = kx - \\omega(k)\\,t', note: 'the phase of the wave with wave number $k$', at: 0 },
            { tex: '\\dv{\\theta}{k}\\Big|_{k_0} = 0', note: 'the phase barely changes near the center $k_0$', at: 1 },
            { tex: '\\dv{\\theta}{k} = x - \\omega\'(k)\\,t', note: 'differentiate with respect to $k$, term by term', at: 2 },
            { tex: 'x = \\omega\'(k_0)\\,t', note: 'set it to zero at $k_0$ and solve for $x$', at: 3 },
            { tex: 'v_g = \\dv{\\omega}{k}\\Big|_{k_0}', note: 'the group velocity', at: 4, box: true }
          ]
        },
        say: ['Now in algebra. The wave with wave number k has phase theta of k, equal to k x minus omega of k, times t.', 'The arrows line up where theta hardly changes across the packet: its derivative with respect to k is zero at the center, k zero.', 'Differentiate term by term. The derivative of k x is x, and the derivative of omega times t is omega prime times t.', 'Setting this to zero at k zero gives x equals omega prime of k zero, times t. The center moves at a steady speed.', 'That speed, d omega d k at the center, is the group velocity. Finding it where the phase stops changing is called the method of stationary phase.']
      },
      {
        show: {
          type: 'eq', title: 'The group velocity of a free particle',
          lines: [
            { tex: 'v_g = \\dv{}{k}\\Big(\\frac{\\hbar k^2}{2m}\\Big)\\Big|_{k_0} = \\frac{\\hbar k_0}{m}', note: 'the power rule', at: 1 },
            { tex: '\\frac{\\hbar k_0}{m} = \\frac{p_0}{m}', note: 'the classical velocity, with $p_0 = \\hbar k_0$', at: 2 },
            { tex: 'v_g = 2\\,v_{\\text{phase}}', at: 3, box: true }
          ]
        },
        say: ['Now put in the free-particle dispersion relation.', 'By the power rule, the derivative of h-bar k squared over two m is h-bar k over m. At the center of the packet, that is h-bar k zero over m.', 'That is the momentum, h-bar k zero, divided by the mass: exactly the velocity of a classical particle with that momentum.', 'In words: the packet, which carries the probability, moves at the classical speed. Its crests move at half that speed.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The crests slide backward through the packet',
          draw(g, s) {
            const c = g.c, o = { s0: 1.6, k0: 3, x0: -16 }, t = 0.32 * s.T;
            const F = g.frame(90, 200, 1100, 330, [-20, 30], [-1.2, 1.2]);
            g.grid(F, { yticks: [0], xticks: false });
            const xs = [], re = [], en = [], ne = [];
            for (let i = 0; i <= 1000; i++) { const x = -20 + 50 * i / 1000, p = freeGauss(x, t, o); xs.push(x); re.push(p[0]); en.push(p[2]); ne.push(-p[2]); }
            g.path(F, xs, en, { color: c.fg3, width: 1.5 }); g.path(F, xs, ne, { color: c.fg3, width: 1.5 });
            g.path(F, xs, re, { color: c.purple, width: 2.5 });
            const a = o.s0 * o.s0, sig = tt => o.s0 * Math.sqrt(1 + tt * tt / (4 * a * a));
            const xc = o.x0 + o.k0 * t;
            if (xc < 30) g.dot(F.X(xc), F.Y(freeGauss(xc, t, o)[2]) - 2, { r: 9, color: c.coral });
            // follow one crest per cycle: born near the front, carried backward, faded out at the rear
            const P = 4, j = Math.floor(t / P), tc = j * P, xf = o.x0 + o.k0 * tc + 1.4 * sig(tc);
            const n = Math.round(freeGauss(xf, tc, o)[3] / (2 * PI));
            const x0g = crestAt(n, tc, o, xf), xcr = crestAt(n, t, o, x0g + 0.5 * o.k0 * (t - tc));
            const rel = (xcr - xc) / sig(t), ac = g.clamp((t - tc) / 0.4, 0, 1) * g.clamp((rel + 2.1) / 0.5, 0, 1);
            if (ac > 0 && xcr > -20 && xcr < 30) g.dot(F.X(xcr), F.Y(freeGauss(xcr, t, o)[0]), { r: 9, color: c.gold, alpha: ac });
            g.md('l1', '$\\textcolor{' + CORAL + '}{\\bullet}$ peak of the packet, moving at $v_g = \\hbar k_0/m$', 90, 150, { size: 24, color: c.fg2, anchor: 'w' });
            g.md('l2', '$\\textcolor{' + GOLD + '}{\\bullet}$ one crest, moving at $v_{\\text{phase}} = \\hbar k_0/2m$', 90, 580, { size: 24, color: c.fg2, anchor: 'w' });
            g.md('cap', 'When $\\omega$ is not simply proportional to $k$, crests and packet travel at different speeds.', 640, 634, { size: 23, color: c.fg, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is a packet built this way. The coral dot marks the peak of the packet, and the gold dot rides on one crest.', 'Follow the gold dot. It appears near the front of the packet, slides back through it, and fades out at the rear, because the packet outruns its own crests.', 'This is a general rule. Whenever omega is not simply proportional to k, the crests and the packet travel at different speeds.'],
        ask: { q: 'The crests of an electron’s wave packet travel at $1.5\\times10^6$ m/s. How fast does the electron move?', choices: ['$0.75\\times10^6$ m/s', '$1.5\\times10^6$ m/s', '$3.0\\times10^6$ m/s', 'It has no definite speed, so there is no answer'], answer: 2, explain: 'The electron goes where its packet goes, at the group velocity $\\hbar k_0/m$. The crests move at the phase velocity $\\hbar k_0/2m$, half as fast, so the electron moves at $2 \\times 1.5\\times10^6 = 3.0\\times10^6$ m/s.' }
      },
      {
        section: 'Spreading',
        show: {
          type: 'eq', title: 'A Gaussian packet spreads',
          lines: [
            { tex: '\\Psi(x,0) = \\big(2\\pi\\sigma_0^2\\big)^{-1/4}\\,e^{-x^2/4\\sigma_0^2}\\,e^{ik_0x}', note: 'starting width $\\sigma_0$, momentum $\\hbar k_0$', at: 1 },
            { tex: '\\sigma(t) = \\sigma_0\\sqrt{1 + \\Big(\\frac{t}{\\tau}\\Big)^2}, \\qquad \\tau = \\frac{2m\\sigma_0^2}{\\hbar}', note: '$\\sigma(t)$ is the standard deviation of position at time $t$', at: 2, box: true }
          ]
        },
        say: ['Now the second question: what happens to the shape?', 'Take a Gaussian packet with starting width sigma zero, the standard deviation of its position, and momentum h-bar k zero.', 'Its width at time t is sigma zero times the square root of one plus t over tau, squared. The constant tau, two m sigma zero squared over h-bar, is the spreading time.', 'Deriving this takes one more Gaussian integral like those in Lesson M5.4, with a complex coefficient. It is long but has no new idea, so we state the result and read it.']
      },
      {
        show: {
          type: 'eq', title: 'Reading the spreading law', size: 'sm',
          lines: [
            { tex: '\\sigma(t)^2 = \\sigma_0^2 + \\sigma_0^2\\,\\frac{t^2}{\\tau^2}', note: 'square both sides', at: 1 },
            { tex: '\\sigma_0\\,\\frac{t}{\\tau} = \\sigma_0\\,\\frac{\\hbar t}{2m\\sigma_0^2} = \\frac{\\hbar}{2\\sigma_0}\\cdot\\frac{t}{m}', note: 'put in $\\tau$ and cancel one $\\sigma_0$', at: 2 },
            { tex: '\\frac{\\hbar}{2\\sigma_0} = \\sigma_p', note: 'a Gaussian has $\\sigma_x\\sigma_p = \\hbar/2$ (Lesson 1.12)', at: 3 },
            { tex: '\\sigma(t)^2 = \\sigma_0^2 + \\Big(\\frac{\\sigma_p}{m}\\,t\\Big)^2', at: 4, box: true }
          ]
        },
        say: ['The formula reads more simply once we square it.', 'Square both sides: sigma zero squared, plus sigma zero squared times t squared over tau squared.', 'Take the square root of the second term, put in tau, and cancel one sigma zero. It becomes h-bar over two sigma zero, times t over m.', 'Recall from Lesson 1.12 that a Gaussian has the smallest spreads allowed, so its momentum spread, sigma p, is exactly h-bar over two sigma zero.', 'So the width squared is sigma zero squared, plus sigma p over m times t, all squared.', 'In words: the starting width, and the distance the spread of velocities carries the particle, add like the two sides of a right triangle.'],
        hold: 1.5
      },
      {
        show: {
          type: 'plot', title: 'Slow at first, then steady',
          x: [0, 4.2], y: [0, 4.6], xticks: [0, 1, 2, 3, 4], yticks: [0, 1, 2, 3, 4], xlabel: 'time  t / τ', ylabel: 'width  σ / σ₀',
          frame: { x: 150, y: 170, w: 820, h: 420 },
          curves: [
            { f: u => Math.sqrt(1 + u * u), color: 'purple', width: 3, at: 0, label: '\\sigma(t)/\\sigma_0' },
            { f: u => u, color: 'fg3', width: 2, at: 2, label: '\\sigma_p t/m\\sigma_0', labelX: 3.3, dy: 24 }
          ],
          points: [{ x: 1, y: Math.SQRT2, at: 2, color: 'gold', label: '\\sqrt{2}', dx: -20, dy: -12 }],
          marks: [{ text: 'starts flat', x: 0.36, y: 0.8, at: 1, color: 'fg2', size: 22 }]
        },
        say: ['Here is the width against time, measured in units of sigma zero and tau.', 'At first it barely changes. While t is much smaller than tau, the starting width dominates, and the curve starts out flat.', 'At t equals tau the width is root two times sigma zero. Later it grows almost in a straight line, the gray line, at the rate sigma p over m.']
      },
      {
        show: {
          type: 'sim', title: 'Moving and spreading', sim: 'u2stage', rect: { x: 40, y: 118, w: 1200, h: 482 },
          note: '$\\big|\\phi(k)\\,e^{-i\\omega(k)t}\\big|^2 = |\\phi(k)|^2$: each wave only turns its phase.', noteAt: 2,
          config: { base: 'tdse', cfg: { preset: 'free', presets: ['free'], x0: -16, k0: 1.2, sigma: 1, showP: true, speed: 0.22 }, chips: [['t', 'TIME'], ['x', '⟨x⟩'], ['sx', 'WIDTH σx'], ['sp', 'σp']] }
        },
        say: ['Here is a Gaussian packet in the simulation. The lower panel shows the absolute square of phi of k: how much of each wave number the packet contains.', 'As the packet moves, it spreads, and the width readout climbs. But the lower panel does not change at all.', 'The reason is simple. With no force, each plane wave only turns its phase: phi of k gains a factor e to the minus i omega t, whose size is one.'],
        ask: { q: 'Two electron packets start with widths $\\sigma_0$ and $\\sigma_0/2$. Which is wider after a very long time?', choices: ['The one that started wider', 'The one that started narrower', 'They end up equally wide', 'Neither keeps spreading, so they stay as they started'], answer: 1, explain: 'At late times $\\sigma \\approx (\\sigma_p/m)\\,t$, with $\\sigma_p = \\hbar/2\\sigma_0$. Halving $\\sigma_0$ doubles the spread of velocities, so the packet that started narrower ends up about twice as wide.' }
      },
      {
        show: {
          type: 'table', title: 'How long until a packet spreads', size: 27,
          head: ['Particle', 'Starting width $\\sigma_0$', 'Spreading time $\\tau = 2m\\sigma_0^2/\\hbar$'],
          rows: [['Electron', '0.1 nm, the size of an atom', '$1.7\\times10^{-16}$ s'], ['Electron', '1 μm', '17 ns'], ['Buckyball, $\\text{C}_{60}$', '1 μm', '23 ms'], ['Dust grain, 1 μg', '1 μm', '$6\\times10^{5}$ years']],
          at: [1, 1, 2, 3]
        },
        say: ['Finally, some numbers. The spreading time grows with the mass, and with the square of the starting width.', 'An electron squeezed to the size of an atom spreads in under a femtosecond. One micrometer wide, it lasts about seventeen nanoseconds.', 'A buckyball, a molecule of sixty carbon atoms, lasts a few hundredths of a second.', 'A microgram grain of dust would take over half a million years. For anything you can see, spreading never matters.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Crests move at the phase velocity $\\omega/k = \\hbar k/2m$.',
            'The packet sits where its plane waves agree in phase, and moves at the group velocity $\\dd\\omega/\\dd k = \\hbar k_0/m$, the classical speed.',
            '$|\\phi(k)|^2$ never changes, but the width grows: $\\sigma(t)^2 = \\sigma_0^2 + (\\sigma_p t/m)^2$, with $\\tau = 2m\\sigma_0^2/\\hbar$.',
            'Narrow packets of light particles spread fastest.'
          ]
        },
        say: ['To recap.', 'Crests move at the phase velocity, omega over k, which for a free particle is h-bar k over two m.', 'The packet sits where its plane waves agree in phase, and moves at the group velocity, d omega d k, equal to h-bar k zero over m, the classical speed.', 'The weights phi of k never change in size, but the width grows, as the starting width and the spread of velocities combine.', 'Narrow packets of light particles spread fastest. Next, we meet potentials that can trap a particle or scatter it.']
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'A free packet moving and spreading',
        config: { preset: 'free', presets: ['free'], x0: -15, k0: 2, sigma: 1, showP: true },
        intro: 'A Gaussian packet with no potential, in units with $\\hbar = m = 1$, so $\\omega = k^2/2$, $v_g = k_0$, and the spreading time is $\\tau = 2\\sigma_0^2$. The lower panel shows $|\\phi(k)|^2$. The packet width $\\sigma$ slider sets $\\sigma_0$.',
        tasks: [
          'With $\\sigma_0 = 1$, so $\\tau = 2$, predict the width $\\sigma_x$ at $t = 4$ from $\\sigma_0\\sqrt{1 + (t/\\tau)^2}$. Pause near $t = 4$ and compare with the readout.',
          'Before you watch, predict whether $\\langle p\\rangle$ and $\\sigma_p$ will change as the packet moves. Then watch their readouts and the lower panel.',
          'Set the width to $\\sigma_0 = 0.5$. Predict $\\tau$, and predict whether this packet will be wider or narrower than the $\\sigma_0 = 1$ packet at $t = 8$. Check both.',
          'Set $k_0 = 0$. Predict what $\\langle x\\rangle$ does, and whether the packet still spreads. Then explain the result with the formula for $\\sigma(t)$.'
        ]
      },
      {
        sim: 'q2cDispersion', title: 'Phase velocity and group velocity',
        config: { disp: 'free', mode: 'packet', k0: 2, sk: 0.35 },
        intro: 'The sim adds up 81 plane waves with Gaussian weights around $k_0$ (or just two waves), each turning at the rate $\\omega(k)$ set by the dispersion relation you choose. For the free particle, $\\hbar = m = 1$. Top: the curve $\\omega(k)$; the gold line from the origin has slope $\\omega/k$, the phase velocity, and the coral tangent has slope $\\dd\\omega/\\dd k$, the group velocity. Bottom: the wave, with one crest in gold and the peak of the envelope in coral.',
        tasks: [
          'With **Free particle** and $k_0 = 2$, compare the two slopes and predict whether the gold crest moves forward or backward through the envelope. Watch, then check the readouts against $k_0/2$ and $k_0$.',
          'Switch to **Light in vacuum**. Predict what the crest does now, and whether the packet spreads. Check with the width readout $\\sigma_x$, and explain the result with the shape of the curve.',
          'Switch to **Deep water**, where the gold line is steeper than the tangent. Predict which way crests move through the group, then watch where they appear and where they fade.',
          'Choose **Two waves** with the free particle. Use the time and position readouts to measure the speed of the coral beat maximum, and compare it with $(\\omega_2 - \\omega_1)/(k_2 - k_1)$.',
          'Choose **Chain of atoms** and raise $k_0$ toward $\\pi$. Predict what happens to the group velocity from the tangent, then check. Problem 6 explains the formula.'
        ]
      }
    ],
    examples: [
      {
        title: 'Two electron waves and their beat',
        prompt: 'Two plane waves for an electron have equal amplitudes and wave numbers $k_1 = 9.0\\ \\text{nm}^{-1}$ and $k_2 = 11.0\\ \\text{nm}^{-1}$. Show that their sum is a fast carrier wave inside a slow envelope, and find how fast each moves. Use $\\hbar/m = 1.158\\times10^{-4}\\ \\text{m}^2/\\text{s}$ for an electron.',
        steps: [
          '**Name the averages.** Let $\\bar k = \\tfrac12(k_1 + k_2) = 10.0\\ \\text{nm}^{-1}$ and $\\Delta k = k_2 - k_1 = 2.0\\ \\text{nm}^{-1}$, and likewise $\\bar\\omega = \\tfrac12(\\omega_1 + \\omega_2)$ and $\\Delta\\omega = \\omega_2 - \\omega_1$. Then $k_{1,2} = \\bar k \\mp \\tfrac12\\Delta k$ and $\\omega_{1,2} = \\bar\\omega \\mp \\tfrac12\\Delta\\omega$.',
          '**Factor out the average wave.** $e^{i(k_1x - \\omega_1t)} + e^{i(k_2x - \\omega_2t)} = e^{i(\\bar kx - \\bar\\omega t)}\\big(e^{-iu} + e^{iu}\\big)$, where $u = \\tfrac12(\\Delta k\\,x - \\Delta\\omega\\,t)$.',
          '**Use Euler’s formula.** $e^{iu} + e^{-iu} = 2\\cos u$, so the sum is $2\\cos\\big[\\tfrac12(\\Delta k\\,x - \\Delta\\omega\\,t)\\big]\\,e^{i(\\bar kx - \\bar\\omega t)}$: a slow cosine envelope times a fast carrier.',
          '**Envelope speed.** The envelope keeps its shape where $\\Delta k\\,x - \\Delta\\omega\\,t$ is constant, so it moves at $\\Delta\\omega/\\Delta k$.',
          '**Use the dispersion relation.** $\\Delta\\omega = \\tfrac{\\hbar}{2m}(k_2^2 - k_1^2) = \\tfrac{\\hbar}{2m}(k_2 - k_1)(k_2 + k_1)$, so $\\Delta\\omega/\\Delta k = \\tfrac{\\hbar}{2m}(k_1 + k_2) = \\hbar\\bar k/m$.',
          '**Numbers.** $\\hbar\\bar k/m = (1.158\\times10^{-4})(1.00\\times10^{10})\\ \\text{m/s} = 1.16\\times10^6\\ \\text{m/s}$, the classical speed for the average momentum $\\hbar\\bar k$.',
          '**Carrier speed.** $\\bar\\omega = \\tfrac{\\hbar}{4m}(k_1^2 + k_2^2)$, so $\\bar\\omega/\\bar k = \\tfrac{\\hbar}{m}\\cdot\\tfrac{k_1^2 + k_2^2}{4\\bar k} = (1.158\\times10^{-4})(5.05\\times10^{9})\\ \\text{m/s} = 5.85\\times10^5\\ \\text{m/s}$, almost exactly half.',
          '**Interpret.** As the two wave numbers move together, $\\Delta\\omega/\\Delta k$ becomes the derivative $\\dd\\omega/\\dd k$. Two waves already show the group velocity, and the carrier crests already lag at half speed.'
        ],
        takeaway: 'Factoring out the average wave turns a sum of two waves into an envelope times a carrier. The envelope moves at $\\Delta\\omega/\\Delta k$, which becomes the group velocity $\\dd\\omega/\\dd k$ when the waves crowd together.'
      },
      {
        title: 'An atom released from a trap',
        prompt: 'A rubidium atom (mass $1.443\\times10^{-25}$ kg) is released from an optical trap in a Gaussian packet of width $\\sigma_0 = 0.50\\ \\mu\\text{m}$ with the smallest momentum spread the uncertainty principle allows. It is photographed $10.0$ ms later. Counting only quantum spreading, how wide is its packet then? Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        steps: [
          '**Set up the spreading time.** $\\tau = \\dfrac{2m\\sigma_0^2}{\\hbar} = \\dfrac{2(1.443\\times10^{-25})(5.0\\times10^{-7})^2}{1.055\\times10^{-34}}\\ \\text{s}$.',
          '**Do the arithmetic.** The numerator is $2(1.443\\times10^{-25})(2.5\\times10^{-13}) = 7.215\\times10^{-38}$, so $\\tau = 6.84\\times10^{-4}$ s, or $0.684$ ms.',
          '**Compare the times.** $t/\\tau = 10.0/0.684 = 14.6$, so the atom is far into the late, nearly linear stage of spreading.',
          '**Find the width.** $\\sigma = \\sigma_0\\sqrt{1 + 14.6^2} = (0.50\\ \\mu\\text{m})(14.65) = 7.3\\ \\mu\\text{m}$.',
          '**Check with the velocity spread.** $\\sigma_p/m = \\hbar/2m\\sigma_0 = (1.055\\times10^{-34})/(1.443\\times10^{-31})\\ \\text{m/s} = 0.73\\ \\text{mm/s}$, and $(0.73\\ \\text{mm/s})(10.0\\ \\text{ms}) = 7.3\\ \\mu\\text{m}$. The two routes agree.',
          '**Interpret.** Gravity carries the center of the packet down about half a millimeter in that time, but a uniform force pushes every part of the packet equally and leaves the width alone. The fifteenfold growth comes from the uncertainty principle alone.'
        ],
        takeaway: 'Compute $\\tau$ first and compare it with the time you care about. Well past $\\tau$, the width is simply the velocity spread $\\hbar/2m\\sigma_0$ times the elapsed time.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Crests and particle',
        prompt: 'The crests of a proton’s de Broglie wave travel at $2.5\\ \\text{km/s}$. How fast is the proton moving, in km/s?',
        answer: 5.0, tol: 0.01, units: 'km/s',
        hints: ['For a free particle, the phase velocity $\\hbar k/2m$ is half the particle’s speed $\\hbar k/m$.'],
        solution: 'The proton moves with its packet, at $v = \\hbar k/m$, while its crests move at $\\hbar k/2m = v/2$. So $v = 2 \\times 2.5\\ \\text{km/s} = 5.0\\ \\text{km/s}$. Measuring the crests alone would underestimate the speed by half.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Spreading time',
        prompt: 'A neutron (mass $1.675\\times10^{-27}$ kg) is prepared in a Gaussian packet of width $\\sigma_0 = 10$ nm. Find its spreading time $\\tau$ in nanoseconds. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        answer: 3.175, tol: 0.01, units: 'ns',
        hints: ['$\\tau = 2m\\sigma_0^2/\\hbar$, with $\\sigma_0 = 1.0\\times10^{-8}$ m.'],
        solution: '$\\tau = 2(1.675\\times10^{-27})(1.0\\times10^{-8})^2/(1.055\\times10^{-34})\\ \\text{s} = (3.35\\times10^{-43})/(1.055\\times10^{-34})\\ \\text{s} = 3.18\\times10^{-9}$ s, or $3.18$ ns. A neutron confined to ten nanometers starts spreading noticeably within a few nanoseconds.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'What stays fixed',
        prompt: 'A free Gaussian packet moves and spreads. Which of these never changes?',
        choices: ['Its width $\\sigma_x$', 'The height of the peak of $|\\Psi|^2$', 'Its momentum distribution $|\\phi(k)|^2$', 'The position of any one crest'],
        answer: 2,
        why: ['The width grows as $\\sigma_0\\sqrt{1 + (t/\\tau)^2}$.', 'The total probability stays one while the width grows, so the peak must drop.', 'Each plane wave only gains a phase $e^{-i\\omega t}$, so $|\\phi(k)|^2$ is fixed.', 'Crests move at the phase velocity.'],
        hints: ['What does time evolution do to each plane wave in the packet?'],
        solution: 'With no potential, each plane wave keeps its weight and only turns its phase: $\\phi(k) \\to \\phi(k)e^{-i\\omega(k)t}$. The absolute value of that phase factor is one, so $|\\phi(k)|^2$ never changes. The width grows, so the peak of $|\\Psi|^2$ falls, and the crests move. With no force, nothing can change the momenta.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Width later',
        prompt: 'An electron starts in a Gaussian packet of width $\\sigma_0 = 2.0$ nm. What is its width $1.0$ ps later, in nm? Use $m = 9.11\\times10^{-31}$ kg and $\\hbar = 1.055\\times10^{-34}$ J·s.',
        answer: 29.02, tol: 0.01, units: 'nm',
        hints: ['First find $\\tau = 2m\\sigma_0^2/\\hbar$. You should get about $0.069$ ps.', 'Then use $\\sigma(t) = \\sigma_0\\sqrt{1 + (t/\\tau)^2}$.'],
        solution: '$\\tau = 2(9.11\\times10^{-31})(2.0\\times10^{-9})^2/(1.055\\times10^{-34})\\ \\text{s} = 6.91\\times10^{-14}$ s. Then $t/\\tau = 14.48$, and $\\sigma = 2.0\\ \\text{nm}\\times\\sqrt{1 + 14.48^2} = 2.0 \\times 14.51\\ \\text{nm} = 29.0$ nm. In one picosecond the packet has grown almost fifteenfold.'
      },
      {
        id: 'p5', level: 2, type: 'multi', tag: 'Free packets',
        prompt: 'Which statements are true for a free particle’s Gaussian packet? Select all that apply.',
        choices: ['Its crests travel at half the speed of its envelope.', 'A packet that starts narrower ends up spreading faster.', 'Its momentum spread $\\sigma_p$ grows as it spreads.', 'Doubling the mass, at the same starting width, doubles the spreading time.', 'It spreads because a force pushes its parts apart.'],
        answer: [0, 1, 3],
        hints: ['Look at $\\tau = 2m\\sigma_0^2/\\hbar$ and at the late-time rate $\\sigma_p/m = \\hbar/2m\\sigma_0$.', 'What happens to $|\\phi(k)|^2$ over time?'],
        solution: 'True: $v_{\\text{phase}} = \\hbar k/2m$ and $v_g = \\hbar k/m$. True: the late-time rate $\\hbar/2m\\sigma_0$ grows as $\\sigma_0$ shrinks. False: $|\\phi(k)|^2$ is fixed, so $\\sigma_p$ is too. True: $\\tau \\propto m$. False: there is no force at all; the packet spreads because it contains a range of velocities.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'A different dispersion',
        prompt: 'An electron hopping along a chain of atoms spaced $a$ apart has energy $E(k) = 2A(1 - \\cos ka)$, where the energy $A$ measures how easily it hops. Find the group velocity $v_g = \\dd\\omega/\\dd k$, with $\\omega = E/\\hbar$. Enter it in terms of `A`, `a`, `k`, and `hbar`.',
        answer: '2*A*a*sin(k*a)/hbar', vars: { A: [0.5, 2], a: [0.5, 2], k: [0.1, 1.4], hbar: [0.5, 2] }, placeholder: '2*A*a*.../hbar',
        hints: ['Write $\\omega(k) = \\tfrac{2A}{\\hbar}(1 - \\cos ka)$ and differentiate with respect to $k$.', 'By the chain rule, the derivative of $\\cos ka$ with respect to $k$ is $-a\\sin ka$.'],
        solution: '$v_g = \\dv{\\omega}{k} = \\tfrac{2A}{\\hbar}\\cdot a\\sin ka = \\tfrac{2Aa}{\\hbar}\\sin ka$. Unlike a free particle’s, this speed does not grow without limit: it peaks at $ka = \\pi/2$ and falls back to zero at $ka = \\pi$. For small $k$, $\\sin ka \\approx ka$ gives $v_g \\approx 2Aa^2k/\\hbar$, the free-particle result $\\hbar k/m^*$ with an effective mass $m^* = \\hbar^2/2Aa^2$. Lesson 5.7 returns to bands like this one.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A width budget',
        prompt: 'Electrons travel $1.0$ m from a source to a detector at $2.0\\times10^6$ m/s. Each starts as a Gaussian packet with the smallest momentum spread allowed, $\\sigma_p = \\hbar/2\\sigma_0$, and its width at the detector must be at most $40\\ \\mu\\text{m}$. What is the smallest starting width $\\sigma_0$ that works, in micrometers? Use $m = 9.11\\times10^{-31}$ kg and $\\hbar = 1.055\\times10^{-34}$ J·s.',
        answer: 0.7239, tol: 0.01, units: 'μm',
        hints: ['The flight takes $t = 0.50\\ \\mu\\text{s}$. Write the width at the detector as $\\sigma^2 = \\sigma_0^2 + (b/\\sigma_0)^2$ with $b = \\hbar t/2m$.', 'Setting $\\sigma = S = 40\\ \\mu\\text{m}$ gives a quadratic in $u = \\sigma_0^2$: $u^2 - S^2u + b^2 = 0$. The smaller root is the answer.'],
        solution: 'With $t = 0.50\\ \\mu\\text{s}$, $b = \\hbar t/2m = (1.055\\times10^{-34})(5.0\\times10^{-7})/(1.822\\times10^{-30})\\ \\text{m}^2 = 2.895\\times10^{-11}\\ \\text{m}^2$. The condition $\\sigma_0^2 + b^2/\\sigma_0^2 \\le S^2$ with $u = \\sigma_0^2$ becomes $u^2 - S^2u + b^2 \\le 0$, so $u$ must lie between the roots $\\tfrac12\\big(S^2 \\pm \\sqrt{S^4 - 4b^2}\\big)$. With $S^2 = 1.6\\times10^{-9}\\ \\text{m}^2$, the smaller root is $u = 5.24\\times10^{-13}\\ \\text{m}^2$, so $\\sigma_0 \\ge 0.724\\ \\mu\\text{m}$. (The larger root, about $40\\ \\mu\\text{m}$, is the trivial upper limit.) Starting narrower than $0.72\\ \\mu\\text{m}$ backfires: the larger momentum spread carries the packet past $40\\ \\mu\\text{m}$ before it arrives.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'The average moves exactly',
        prompt: 'The group velocity came from looking near the center $k_0$ of a packet. Show that for any free packet, whatever its shape, the average position moves at a constant speed: $\\langle x\\rangle(t) = \\langle x\\rangle(0) + \\langle p\\rangle\\,t/m$.',
        hints: ['Lesson 1.9 showed that $\\langle p\\rangle = m\\,\\dd\\langle x\\rangle/\\dd t$, and Lesson 1.10 that $\\dd\\langle p\\rangle/\\dd t = \\langle -\\partial V/\\partial x\\rangle$.', 'With $V = 0$, what does that say about $\\langle p\\rangle$? Then integrate $\\dd\\langle x\\rangle/\\dd t$.'],
        solution: 'By Ehrenfest’s theorem (Lesson 1.10), $\\dd\\langle p\\rangle/\\dd t = \\langle -\\partial V/\\partial x\\rangle$, which is zero when $V = 0$. So $\\langle p\\rangle$ is a constant. By Lesson 1.9, $\\dd\\langle x\\rangle/\\dd t = \\langle p\\rangle/m$, now a constant, and integrating from $0$ to $t$ gives $\\langle x\\rangle(t) = \\langle x\\rangle(0) + \\langle p\\rangle t/m$. The result is exact and needs no Taylor expansion. In terms of the weights, $\\langle p\\rangle/m$ is the average of $\\hbar k/m$ over $|\\phi(k)|^2$: each plane wave contributes its own group velocity. For a packet narrow in $k$ this is $\\hbar k_0/m$, the group velocity at the center. The shape still changes, since the packet spreads, but its center of probability coasts like a free classical particle.'
      }
    ],
    keyIdeas: [
      'A crest of a plane wave moves at the phase velocity $\\omega/k$, which for a free particle is $\\hbar k/2m$, half the classical speed.',
      'A packet sits where its plane waves agree in phase. Setting $\\dd\\theta/\\dd k = 0$ for $\\theta = kx - \\omega(k)t$ shows that it moves at the group velocity $v_g = \\dd\\omega/\\dd k$.',
      'For a free particle $v_g = \\hbar k_0/m$, exactly the classical velocity, so the crests slide backward through the packet.',
      'The weights $|\\phi(k)|^2$ never change, but a Gaussian packet spreads: $\\sigma(t)^2 = \\sigma_0^2 + (\\sigma_p t/m)^2$, with spreading time $\\tau = 2m\\sigma_0^2/\\hbar$. Narrow packets of light particles spread fastest.'
    ],
    equations: [
      { label: 'Dispersion relation', tex: '\\omega(k) = \\frac{\\hbar k^2}{2m}' },
      { label: 'Phase velocity', tex: 'v_{\\text{phase}} = \\frac{\\omega}{k} = \\frac{\\hbar k}{2m}' },
      { label: 'Group velocity', tex: 'v_g = \\dv{\\omega}{k}\\Big|_{k_0} = \\frac{\\hbar k_0}{m}' },
      { label: 'Gaussian spreading', tex: '\\sigma(t) = \\sigma_0\\sqrt{1 + (t/\\tau)^2}, \\quad \\tau = \\frac{2m\\sigma_0^2}{\\hbar}' }
    ],
    terms: [
      { term: 'Dispersion relation', def: 'The rule $\\omega(k)$ that sets how fast the phase of each plane wave turns. For a free particle, $\\omega = \\hbar k^2/2m$.' },
      { term: 'Phase velocity', def: 'The speed $\\omega/k$ of the crests of a single plane wave. For a free particle it is half the classical velocity.' },
      { term: 'Group velocity', def: 'The speed $\\dd\\omega/\\dd k$ of the envelope of a packet, which carries the probability. For a free particle it equals the classical velocity.' },
      { term: 'Stationary phase', def: 'The idea that a sum of waves is large only where their phases agree, that is, where the phase does not change with $k$ to first order.' },
      { term: 'Spreading time', def: 'The time $\\tau = 2m\\sigma_0^2/\\hbar$ over which a Gaussian packet of starting width $\\sigma_0$ grows noticeably; at $t = \\tau$ its width is $\\sqrt2\\,\\sigma_0$.' }
    ],
    further: ['The next lesson, 2.14, turns from free particles to potentials, starting with the simplest well of all: an infinitely narrow spike that holds exactly one bound state.']
  });
  // ---------------------------------------------------------------- 2.14 helpers
  // A smooth well V = −sech²(x/1.6) (ħ = m = 1) for the bound-versus-scattering picture; its two levels are about −0.645 and −0.130.
  const SW = { b: 1.6, Eb: -0.45, Es: 0.35 };
  SW.V = x => -1 / Math.pow(Math.cosh(x / SW.b), 2);
  SW.xt = SW.b * Math.acosh(1 / Math.sqrt(-SW.Eb));
  let SWD = null;
  function swData() {
    if (SWD) return SWD;
    const f = x => (SW.V(x - 1e-4) - SW.V(x + 1e-4)) / 2e-4, dt = 0.005;
    let x = -SW.xt, v = 0, t = 0, prev = 0;
    const bx = [x];
    while (t < 80) { v += 0.5 * dt * f(x); x += dt * v; v += 0.5 * dt * f(x); t += dt; bx.push(x); if (prev < 0 && v >= 0) break; prev = v; }
    const bound = { dt: dt, x: bx, period: t };
    x = -7.2; v = Math.sqrt(2 * (SW.Es - SW.V(x))); t = 0;
    const fx = [x];
    while (x < 7.2 && t < 80) { v += 0.5 * dt * f(x); x += dt * v; v += 0.5 * dt * f(x); t += dt; fx.push(x); }
    const free = { dt: dt, x: fx, period: t + 1.2 };
    const xs = [], Vs = [];
    for (let i = 0; i <= 400; i++) { const xx = -6.5 + 13 * i / 400; xs.push(xx); Vs.push(SW.V(xx)); }
    const r = QM.num.boundStates({ V: SW.V, xmin: -16, xmax: 16, n: 1600, count: 3 });
    SWD = { bound: bound, free: free, xs: xs, Vs: Vs, levels: r.E.filter(E => E < -0.01) };
    return SWD;
  }
  const orbitAt = (o, t) => o.x[Math.min(o.x.length - 1, Math.floor((((t % o.period) + o.period) % o.period) / o.dt))];
  // Even ground state of a square well of width w and depth V0 (ħ = m = 1): z = ℓw/2 solves tan z = √(z0²/z² − 1).
  function sqGround(w, V0) {
    const z0 = 0.5 * w * Math.sqrt(2 * V0), f = z => Math.tan(z) - Math.sqrt(Math.max(0, z0 * z0 / (z * z) - 1));
    let a = 1e-9, b = Math.min(z0, PI / 2) - 1e-12;
    for (let it = 0; it < 80; it++) { const m = 0.5 * (a + b); if (f(m) < 0) a = m; else b = m; }
    const z = 0.5 * (a + b), q = Math.sqrt(Math.max(0, z0 * z0 - z * z));
    return { z0: z0, z: z, kappa: 2 * q / w, E: -V0 * (1 - z * z / (z0 * z0)), psi: x => (Math.abs(x) <= w / 2 ? Math.cos(2 * z * x / w) : Math.cos(z) * Math.exp(-(2 * q / w) * (Math.abs(x) - w / 2))) };
  }

  // ======================================================================= 2.14
  QM.lesson({
    id: 'q2l14',
    title: 'Bound states, scattering states, and the delta well',
    hook: 'Below the potential far away, energies are special; above it, they form a continuum. And a spike of zero width holds exactly one state.',
    objectives: [
      'Classify a stationary state as bound or scattering by comparing $E$ with $V(-\\infty)$ and $V(+\\infty)$, and explain why only bound energies are restricted.',
      'Integrate the time-independent equation across a delta well to derive the jump condition $\\psi\'(0^+) - \\psi\'(0^-) = -\\tfrac{2m\\alpha}{\\hbar^2}\\psi(0)$.',
      'Find the single bound state of the delta well, $\\psi = \\sqrt{\\kappa}\\,e^{-\\kappa|x|}$ with $\\kappa = m\\alpha/\\hbar^2$ and $E = -m\\alpha^2/2\\hbar^2$, and compute probabilities from it.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.14', title: 'Bound states, scattering states, and the delta well', size: 96, sub: 'Trapped or free, and a spike that holds exactly one state' },
        say: ['So far, each potential has trapped its particle, or there has been no potential at all.', 'Now we sort states into two kinds, bound and scattering. Then we solve the simplest potential that has both: an infinitely narrow spike called a delta well.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Trapped or free: two kinds of motion', 'The test: compare $E$ with $V$ far away', 'The delta function, and the delta well $-\\alpha\\,\\delta(x)$', 'Integrating across the spike: the slope jumps', 'The one bound state'] },
        say: ['Here is the plan.', 'First, the two kinds of motion a particle can have: trapped, or free to come and go.', 'Then a simple test that tells them apart, by comparing the energy with the potential far away.', 'Next we meet the delta function, and a well made from it.', 'We integrate the Schrödinger equation across the spike, and find that the slope of psi must jump.', 'And that jump hands us the one and only bound state.'],
        hold: 1
      },
      {
        section: 'Bound or scattering',
        show: {
          type: 'canvas', title: 'Two kinds of motion',
          setup() { swData(); },
          draw(g, s) {
            const c = g.c, D = swData();
            const F = g.frame(120, 175, 960, 390, [-6.5, 6.5], [-1.12, 0.8]);
            g.potential(F, D.xs, D.Vs, { alpha: 0.55 });
            g.hline(F, 0, { color: c.axis, width: 1 });
            const tau = 2.4 * s.T, aq = g.alpha(s, 2, 0.8), keep = 1 - aq;
            const a0 = g.alpha(s, 0) * keep;
            if (a0 > 0) {
              g.hline(F, SW.Eb, { color: c.gold, width: 2, x0: -SW.xt, x1: SW.xt, alpha: a0 });
              [-SW.xt, SW.xt].forEach(x => g.dot(F.X(x), F.Y(SW.Eb), { r: 5, color: c.fg2, alpha: a0 }));
              g.dot(F.X(orbitAt(D.bound, tau)), F.Y(SW.Eb), { r: 10, color: c.gold, alpha: a0 });
              g.tex('eb', 'E < 0', F.X(0), F.Y(SW.Eb) + 40, { size: 24, color: c.gold, alpha: a0 });
            }
            const a1 = g.alpha(s, 1) * keep;
            if (a1 > 0) {
              g.hline(F, SW.Es, { color: c.teal, width: 2, alpha: a1 });
              const xf = orbitAt(D.free, Math.max(0, tau - 2.4 * (s.cues[1] || 0)));
              if (Math.abs(xf) < 6.5) g.dot(F.X(xf), F.Y(SW.Es), { r: 10, color: c.teal, alpha: a1 });
              g.tex('es', 'E > 0', F.X(6.5) + 16, F.Y(SW.Es), { size: 24, color: c.teal, anchor: 'w', alpha: a1 });
            }
            if (aq > 0) {
              g.rect(F.x, F.Y(0.8), F.w, F.Y(0) - F.Y(0.8), { fill: c.purple, alpha: 0.16 * aq });
              D.levels.forEach((E, i) => {
                const xt = SW.b * Math.acosh(1 / Math.sqrt(-E));
                g.hline(F, E, { color: c.purple, width: 3, x0: -xt, x1: xt, alpha: aq });
                g.tex('lv' + i, 'E_' + (i + 1), F.X(xt) + 14, F.Y(E), { size: 24, color: c.purple, anchor: 'w', alpha: aq });
              });
              g.md('cont', 'a continuum: every $E > 0$ is allowed', F.X(0), F.Y(0.5), { size: 24, color: c.fg, alpha: aq });
            }
            const cap = s.cue >= 2 ? 'Bound energies are special. Scattering energies fill a continuum.' : s.cue >= 1 ? '$E > 0$: it arrives from far away, crosses the well, and leaves.' : '$E < 0$: it turns around at two points and stays trapped.';
            g.md('cap', cap, 640, 636, { size: 24, color: c.fg2, alpha: g.alpha(s, 0) });
          }
        },
        say: ['Picture a smooth well that levels off to zero on both sides. A classical particle with negative energy turns around at two points, and stays trapped.', 'Give it positive energy, and the motion changes character. It arrives from far away, speeds across the well, and leaves again.', 'Quantum mechanics keeps this division. Trapped states come only at special energies, like the two levels of this well. Above zero, every energy is allowed: a continuum.']
      },
      {
        show: {
          type: 'cards', title: 'Compare the energy with the potential far away', cols: 2,
          cards: [
            { k: 'BOUND STATE', head: '$E < V(-\\infty)$ and $E < V(+\\infty)$', body: '$\\psi$ must die away on both sides. It can be normalized, and only special energies work.', at: 1 },
            { k: 'SCATTERING STATE', head: '$E > V(-\\infty)$ or $E > V(+\\infty)$', body: '$\\psi$ oscillates out to infinity on at least one side. Every such energy works, and a real particle is a packet of these states.', at: 2 }
          ]
        },
        say: ['The test compares the energy with the potential far away, written V of minus infinity and V of plus infinity.', 'If the energy is below the potential at both ends, the state is bound. Its wave function must die away on both sides.', 'Above the potential at either end, it is a scattering state. Like a plane wave, it cannot be normalized, so a real particle is a packet of such states.']
      },
      {
        show: {
          type: 'eq', title: 'Why bound energies are special', size: 'sm',
          lines: [
            { tex: 'E < V: \\quad \\psi\'\' = \\kappa^2\\psi, \\qquad \\kappa = \\frac{\\sqrt{2m(V - E)}}{\\hbar}', note: 'recall Lesson M4.3', at: 1 },
            { tex: 'x \\to +\\infty: \\quad \\psi \\approx C_+e^{\\kappa x} + D_+e^{-\\kappa x}, \\qquad C_+ = 0', note: 'no growing piece on the right', at: 2 },
            { tex: 'x \\to -\\infty: \\quad \\psi \\approx C_-e^{\\kappa x} + D_-e^{-\\kappa x}, \\qquad D_- = 0', note: 'and none on the left', at: 3 },
            { tex: '\\text{two demands, one free ratio} \\;\\Longrightarrow\\; \\text{only special } E', at: 4, box: true },
            { tex: 'E > V: \\quad e^{\\pm ikx} \\text{ stay bounded} \\;\\Longrightarrow\\; \\text{every } E', at: 5 }
          ]
        },
        say: ['Why are bound energies special? Look far away, where the energy is below the potential.', 'There psi double prime equals kappa squared psi, with kappa built from V minus E. Recall from Lesson M4.3 that the solutions are a growing and a decaying exponential.', 'On the right, the growing piece, e to the kappa x, would blow up, so its coefficient must be zero.', 'On the left the roles swap, and the coefficient of e to the minus kappa x must be zero.', 'A second-order equation has two free constants, and one of them only sets the overall size. One remaining ratio cannot meet two demands, except at special energies.', 'Above the potential, the solutions oscillate instead and stay bounded. Nothing has to vanish, so every energy is allowed.'],
        hold: 1
      },
      {
        section: 'The delta well',
        show: {
          type: 'canvas', title: 'A spike with unit area',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(120, 190, 560, 370, [-1.4, 1.4], [0, 5]);
            g.grid(F, { yticks: [0], xticks: [-1, 0, 1], ylabels: false });
            const u = g.U.easeInOut((s.T - 0.6) / 4.2), w = Math.pow(0.05, u), h = 1 / w, top = Math.min(h, 4.75);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const f = x => 2.3 + 0.9 * Math.cos(1.7 * x + 0.5);
            if (a1 > 0) {
              g.fn(F, f, { color: c.teal, width: 2.5, alpha: a1 });
              g.tex('fx', 'f(x)', F.X(-1.15), F.Y(f(-1.15)) - 26, { size: 24, color: c.teal, alpha: a1 });
            }
            g.rect(F.X(-w / 2), F.Y(top), F.X(w / 2) - F.X(-w / 2), F.Y(0) - F.Y(top), { fill: c.purple, alpha: 0.3 });
            g.poly([[F.X(-w / 2), F.Y(0)], [F.X(-w / 2), F.Y(top)], [F.X(w / 2), F.Y(top)], [F.X(w / 2), F.Y(0)]], { color: c.purple, width: 2.5 });
            if (h > 4.75) g.arrow(F.X(0), F.Y(top) - 6, F.X(0), F.Y(top) - 40, { color: c.purple, width: 2.5, head: 12 });
            if (a1 > 0) {
              g.dot(F.X(0), F.Y(f(0)), { r: 7, color: c.gold, alpha: a1 });
              g.tex('f0', 'f(0)', F.X(0) + 18, F.Y(f(0)) - 30, { size: 24, color: c.gold, anchor: 'w', alpha: a1 });
            }
            g.text('width ' + w.toFixed(2) + '    height ' + h.toFixed(1) + '    area 1', F.x + F.w / 2, F.y + F.h + 50, { font: 'mono', size: 19, color: c.fg2, align: 'center' });
            g.tex('sift', '\\int_{-\\infty}^{\\infty} f(x)\\,\\delta(x)\\,\\dd x = f(0)', 970, 240, { size: 34, alpha: a1 });
            const W = g.frame(830, 400, 280, 170, [-1.5, 1.5], [-3, 0.35]);
            g.line(W.x, W.Y(0), W.x + W.w, W.Y(0), { color: c.axis, width: 1.5, alpha: a2 });
            g.line(W.X(0), W.Y(0), W.X(0), W.Y(-2.5), { color: c.potentialLine, width: 4, alpha: a2 });
            g.arrow(W.X(0), W.Y(-2.3), W.X(0), W.Y(-3), { color: c.potentialLine, width: 4, head: 14, alpha: a2 });
            g.tex('vd', 'V(x) = -\\alpha\\,\\delta(x)', 970, 360, { size: 32, alpha: a2 });
            g.md('un', 'strength $\\alpha > 0$, in units of energy × length', 970, 612, { size: 22, color: c.fg2, alpha: a2 });
          }
        },
        say: ['Now the potential. Recall from Lesson M5.4 the delta function: the limit of a spike that grows taller and narrower while its area stays equal to one.', 'Inside an integral it picks out a single value. The integral of f of x times delta of x is f of zero.', 'Our potential is minus alpha times delta of x: an infinitely deep, infinitely narrow well. Its strength, alpha, is positive, with units of energy times length.']
      },
      {
        show: {
          type: 'eq', title: 'The equation with a spike',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\psi\'\'(x) - \\alpha\\,\\delta(x)\\,\\psi(x) = E\\,\\psi(x)', note: 'the time-independent equation with $V = -\\alpha\\,\\delta(x)$', at: 0 },
            { tex: 'x \\ne 0: \\quad -\\frac{\\hbar^2}{2m}\\,\\psi\'\' = E\\,\\psi', note: 'away from the spike, the particle is free', at: 1 },
            { tex: 'x = 0: \\quad ?', note: 'the delta term is infinite there', at: 2 }
          ]
        },
        say: ['Put this potential into the time-independent Schrödinger equation. Here psi of x is a stationary state and E its energy.', 'Away from the spike, delta of x is zero, and the equation is the free one. We know its solutions.', 'The only question is what happens at x equals zero, where the delta term is infinite. To find out, we integrate across it.']
      },
      {
        section: 'The jump condition',
        show: {
          type: 'eq', title: 'Integrate across the spike', size: 'sm',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\int_{-\\epsilon}^{\\epsilon}\\psi\'\'\\,\\dd x \\;-\\; \\alpha\\int_{-\\epsilon}^{\\epsilon}\\delta(x)\\,\\psi\\,\\dd x \\;=\\; E\\int_{-\\epsilon}^{\\epsilon}\\psi\\,\\dd x', note: 'integrate every term from $-\\epsilon$ to $\\epsilon$', at: 0 },
            { tex: '\\int_{-\\epsilon}^{\\epsilon}\\psi\'\'\\,\\dd x = \\psi\'(\\epsilon) - \\psi\'(-\\epsilon)', note: 'the fundamental theorem of calculus', at: 1 },
            { tex: '\\int_{-\\epsilon}^{\\epsilon}\\delta(x)\\,\\psi(x)\\,\\dd x = \\psi(0)', note: 'the sifting property', at: 2 }
          ]
        },
        say: ['Pick a small number epsilon, and integrate every term of the equation from minus epsilon to plus epsilon.', 'The first integral is easy. The integral of a second derivative is the first derivative, evaluated at the two ends: the fundamental theorem of calculus.', 'The second uses the sifting property. The delta function picks out the value of psi at zero.']
      },
      {
        show: {
          type: 'eq', title: 'Let the interval shrink', size: 'sm',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\big[\\psi\'(\\epsilon) - \\psi\'(-\\epsilon)\\big] - \\alpha\\,\\psi(0) = E\\int_{-\\epsilon}^{\\epsilon}\\psi\\,\\dd x', note: 'substitute both results', at: 0 },
            { tex: 'E\\int_{-\\epsilon}^{\\epsilon}\\psi\\,\\dd x \\;\\longrightarrow\\; 0 \\quad \\text{as } \\epsilon \\to 0', note: 'a finite function over a vanishing interval', at: 1 },
            { tex: '\\Delta\\psi\' \\equiv \\psi\'(0^+) - \\psi\'(0^-) = -\\frac{2m\\alpha}{\\hbar^2}\\,\\psi(0)', note: 'multiply through by $-2m/\\hbar^2$; $0^+$ and $0^-$ mean just right and just left of the spike', at: 2, box: true }
          ]
        },
        say: ['Substitute both results into the integrated equation.', 'Now let epsilon shrink to zero. The right side is a finite function integrated over a vanishing interval, so it goes to zero.', 'Move the alpha term across, and multiply through by minus two m over h-bar squared. The slope of psi jumps across the spike, by minus two m alpha over h-bar squared, times psi of zero.', 'In words: psi stays continuous, because a jump in psi itself would make psi double prime too wild for anything in the equation to balance. But the spike puts a sharp corner in it.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Where the corner comes from',
          draw(g, s) {
            const c = g.c, al = 1;
            let w = 1.2;
            if (s.cue >= 2) w = 1.2 * Math.pow(0.025, g.U.easeInOut((s.T - s.cues[2]) / 7));
            const V0 = al / w, sg = sqGround(w, V0);
            const F = g.frame(140, 170, 1000, 330, [-3.5, 3.5], [-0.85, 1.2]);
            g.hline(F, 0, { color: c.axis, width: 1.2 });
            // the square well, drawn below the axis with its depth compressed so it fits
            const dep = Math.min(0.8, 0.3 * V0), a0 = g.alpha(s, 0);
            g.rect(F.X(-w / 2), F.Y(1.2), F.X(w / 2) - F.X(-w / 2), F.Y(0) - F.Y(1.2), { fill: c.purple, alpha: 0.1 * a0 });
            g.rect(F.X(-w / 2), F.Y(0), F.X(w / 2) - F.X(-w / 2), F.Y(-dep) - F.Y(0), { fill: c.potential, alpha: 0.9 * a0 });
            g.poly([[F.X(-w / 2), F.Y(0)], [F.X(-w / 2), F.Y(-dep)], [F.X(w / 2), F.Y(-dep)], [F.X(w / 2), F.Y(0)]], { color: c.potentialLine, width: 2, alpha: a0 });
            g.fn(F, sg.psi, { color: c.purple, width: 3, n: 1400, alpha: a0 });
            // tangent lines at the two edges show the change of slope
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const pe = Math.cos(sg.z), sl = sg.kappa * pe, L = 0.9;
              g.line(F.X(-w / 2 - L), F.Y(pe - sl * L), F.X(-w / 2 + 0.25), F.Y(pe + sl * 0.25), { color: c.teal, width: 2.5, alpha: a1 });
              g.line(F.X(w / 2 - 0.25), F.Y(pe + sl * 0.25), F.X(w / 2 + L), F.Y(pe - sl * L), { color: c.gold, width: 2.5, alpha: a1 });
            }
            g.md('lab', 'width $w$, depth $\\alpha/w$: area $\\alpha$', F.X(0), F.Y(-dep) + 26, { size: 22, color: c.fg2, alpha: a0 });
            const dpsi = -2 * sg.kappa * Math.cos(sg.z);
            g.text('w = ' + w.toFixed(3) + '      change of slope across the well = ' + dpsi.toFixed(2) + ' ψ(0)', 640, 590, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: a1 });
            g.md('cap', 'Units with $\\hbar = m = \\alpha = 1$: the delta-well value is $-2\\,\\psi(0)$.', 640, 634, { size: 22, color: c.fg3, alpha: a1 });
          }
        },
        say: ['Here is where the corner comes from. Replace the spike by a square well with the same area: width w and depth alpha over w. Inside, psi bends sharply; outside, it decays.', 'What matters is the total change of slope across the well, from the teal tangent on the left to the gold one on the right.', 'Now squeeze the well while keeping its area fixed. The bend crowds into a smaller and smaller region, and the change of slope settles to the value the jump condition predicts.', 'In the limit the bend becomes a corner. A delta well is simply a well too narrow to resolve.']
      },
      {
        section: 'The bound state',
        show: {
          type: 'canvas', title: 'Decay on both sides, with a corner',
          draw(g, s) {
            const c = g.c, F = g.frame(170, 165, 940, 410, [-3.2, 3.2], [-0.5, 1.35]);
            g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.5 });
            g.line(F.X(0), F.Y(0), F.X(0), F.Y(-0.48), { color: c.potentialLine, width: 4 });
            g.tex('sp', '-\\alpha\\,\\delta(x)', F.X(0) + 16, F.Y(-0.4), { size: 22, color: c.fg2, anchor: 'w' });
            const a0 = g.alpha(s, 0, 0.6), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            // cue 1 names the growing solutions, then (its first sentence ends) normalizability discards them
            const an = g.alpha(s, 1, 0.6), a1 = s.cue > 1 ? 1 : s.cue === 1 ? g.clamp((s.cueP - 0.5) / 0.15, 0, 1) : 0;
            const fade = 1 - a1;
            g.fn(F, x => 0.07 * Math.exp(-x), { from: -3.2, to: 0, color: c.coral, width: 2.5, alpha: a0 * fade });
            g.fn(F, x => 0.07 * Math.exp(x), { from: 0, to: 3.2, color: c.coral, width: 2.5, alpha: a0 * fade });
            g.md('g1', 'growing: not normalizable', F.X(-1.65), F.Y(1.22), { size: 22, color: c.coral, alpha: an * fade });
            g.md('g2', 'growing: not normalizable', F.X(1.65), F.Y(1.22), { size: 22, color: c.coral, alpha: an * fade });
            g.fn(F, x => Math.exp(-Math.abs(x)), { color: c.purple, width: 2.5 + a1, alpha: Math.max(0.75 * a0, a1), fill: a1 > 0, fillAlpha: 0.18 * a1 });
            g.tex('psi', '\\psi = \\psi(0)\\,e^{-\\kappa|x|}', F.X(2.0), F.Y(0.55), { size: 28, color: c.purple, alpha: a1 });
            g.fn(F, x => 1 + x, { from: -0.95, to: 0.3, color: c.teal, width: 2.5, alpha: a2 });
            g.fn(F, x => 1 - x, { from: -0.3, to: 0.95, color: c.gold, width: 2.5, alpha: a2 });
            g.md('sl', 'slope $+\\kappa\\,\\psi(0)$', F.X(-1.05), F.Y(-0.2), { size: 22, color: c.teal, anchor: 'e', alpha: a2 });
            g.md('sr', 'slope $-\\kappa\\,\\psi(0)$', F.X(1.05), F.Y(-0.2), { size: 22, color: c.gold, anchor: 'w', alpha: a2 });
            g.md('cond', 'The drop $2\\kappa\\,\\psi(0)$ must equal $\\tfrac{2m\\alpha}{\\hbar^2}\\,\\psi(0)$.', 640, 636, { size: 25, color: c.fg, alpha: a3 });
          }
        },
        say: ['Now look for a bound state, with E below zero. Away from the spike, psi double prime equals kappa squared psi, where kappa is root minus two m E, over h-bar.', 'On each side, one solution grows and one decays, and normalizability throws out the growing ones. What is left falls away from the spike in both directions.', 'Continuity makes the two sides meet at the same height, psi of zero. Their slopes there are plus kappa psi of zero on the left, and minus kappa psi of zero on the right.', 'So the slope drops by two kappa times psi of zero. The jump condition says it must drop by two m alpha over h-bar squared, times psi of zero.']
      },
      {
        show: {
          type: 'eq', title: 'The energy of the bound state',
          lines: [
            { tex: '2\\kappa\\,\\psi(0) = \\frac{2m\\alpha}{\\hbar^2}\\,\\psi(0) \\quad\\Longrightarrow\\quad \\kappa = \\frac{m\\alpha}{\\hbar^2}', note: 'divide both sides by $2\\psi(0)$', at: 0 },
            { tex: 'E = -\\frac{\\hbar^2\\kappa^2}{2m}', note: 'from the definition of $\\kappa$', at: 1 },
            { tex: 'E = -\\frac{\\hbar^2}{2m}\\cdot\\frac{m^2\\alpha^2}{\\hbar^4} = -\\frac{m\\alpha^2}{2\\hbar^2}', note: 'substitute and cancel', at: 2, box: true }
          ]
        },
        say: ['Set the two drops equal, and divide both sides by two psi of zero. Kappa equals m alpha over h-bar squared.', 'The energy follows from the definition of kappa: E equals minus h-bar squared kappa squared, over two m.', 'Substitute kappa and cancel. E equals minus m alpha squared over two h-bar squared.', 'In words: every bound state must have this shape, and only one value of kappa fits the corner. So the delta well holds exactly one bound state.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'Normalizing it',
          lines: [
            { tex: '\\psi(x) = A\\,e^{-\\kappa|x|}', note: '$A > 0$', at: 1 },
            { tex: '\\int_{-\\infty}^{\\infty}A^2e^{-2\\kappa|x|}\\,\\dd x = 2A^2\\int_0^{\\infty}e^{-2\\kappa x}\\,\\dd x', note: 'the two halves are mirror images', at: 2 },
            { tex: '= 2A^2\\cdot\\frac{1}{2\\kappa} = \\frac{A^2}{\\kappa} = 1', note: 'integrate the exponential', at: 3 },
            { tex: '\\psi_b(x) = \\sqrt{\\kappa}\\,e^{-\\kappa|x|}, \\qquad \\text{size about } \\frac{1}{\\kappa} = \\frac{\\hbar^2}{m\\alpha}', at: 4, box: true }
          ]
        },
        say: ['Now normalize it.', 'Write the state as A times e to the minus kappa times the absolute value of x, with A a positive constant.', 'The integral of its square over all x is twice the integral from zero to infinity, because the two halves are mirror images.', 'The exponential integrates to one over two kappa. The total is A squared over kappa, and setting it equal to one gives A equals the square root of kappa.', 'So the bound state is root kappa, e to the minus kappa absolute x. Its size is about one over kappa: a stronger spike holds the particle more tightly.']
      },
      {
        show: {
          type: 'canvas', title: 'Where the particle is found',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 160, 980, 250, [-3, 3], [0, 1.15]);
            g.grid(F, { yticks: [0], xticks: [-3, -2, -1, 0, 1, 2, 3], fmtX: v => (v === 0 ? '0' : v + '/κ') });
            const d = x => Math.exp(-2 * Math.abs(x));
            g.fn(F, d, { color: c.purple, width: 3, n: 900 });
            g.fn(F, d, { from: -1, to: 1, color: c.purple, width: 0.1, fill: true, fillAlpha: 0.32 });
            g.md('in', 'within $1/\\kappa$: $1 - e^{-2} \\approx 86\\%$', F.X(1.1), F.Y(0.62), { size: 24, color: c.fg, anchor: 'w' });
            g.md('dl', '$|\\psi_b|^2 = \\kappa\\,e^{-2\\kappa|x|}$', F.X(-1.2), F.Y(0.62), { size: 24, color: c.purple, anchor: 'e' });
            const a1 = g.alpha(s, 1);
            const G = g.frame(150, 470, 980, 110, [-3, 3], [-1, 0.5]);
            g.line(G.x, G.Y(0), G.x + G.w, G.Y(0), { color: c.potentialLine, width: 2.5, alpha: a1 });
            g.line(G.X(0), G.Y(0), G.X(0), G.Y(-1), { color: c.potentialLine, width: 4, alpha: a1 });
            g.hline(G, -0.5, { color: c.gold, width: 2.5, alpha: a1 });
            g.md('v0', '$V = 0$', G.X(3) + 12, G.Y(0), { size: 22, color: c.fg2, anchor: 'w', alpha: a1 });
            g.md('e0', '$E < 0$', G.X(3) + 12, G.Y(-0.5), { size: 22, color: c.gold, anchor: 'w', alpha: a1 });
            g.md('cap', 'Everywhere except the spike, $V > E$: the classically forbidden region.', 640, 632, { size: 24, color: c.fg, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is the probability density. Within one size, one over kappa, of the spike lies one minus e to the minus two of the probability, about eighty six percent.', 'Now compare with classical physics. Away from the spike, the potential is zero and the energy is negative, so a classical particle could never be there.', 'Yet that is where all of the probability lies. The bound state lives entirely in the classically forbidden region.'],
        ask: { q: 'An electron and a muon, about 207 times heavier, are each bound by the same delta well. Compared with the electron’s bound state, the muon’s is…', choices: ['207 times deeper and 207 times smaller', '$207^2$ times deeper and 207 times smaller', 'the same, because the well is the same', '207 times deeper and the same size'], answer: 0, explain: '$E = -m\\alpha^2/2\\hbar^2$ grows in proportion to the mass, and the size $1/\\kappa = \\hbar^2/m\\alpha$ shrinks in proportion to it. A heavier particle sits deeper and closer to the spike.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Compare $E$ with $V(\\pm\\infty)$. Below both ends: bound, at special energies. Above either end: scattering, at every energy.',
            'The delta well $-\\alpha\\,\\delta(x)$ keeps $\\psi$ continuous but makes $\\psi\'$ jump by $-\\tfrac{2m\\alpha}{\\hbar^2}\\psi(0)$.',
            'It holds exactly one bound state, $\\sqrt\\kappa\\,e^{-\\kappa|x|}$, with $\\kappa = m\\alpha/\\hbar^2$ and $E = -m\\alpha^2/2\\hbar^2$.',
            'That state lives entirely where a classical particle could not be.'
          ]
        },
        say: ['To recap.', 'Compare the energy with the potential far away. Below it at both ends, the state is bound, at a special energy. Above it at either end, every energy is allowed.', 'A delta well keeps psi continuous, but makes its slope jump by minus two m alpha over h-bar squared, times psi of zero.', 'So it holds exactly one bound state, with kappa equal to m alpha over h-bar squared, and energy minus m alpha squared over two h-bar squared.', 'And that state lives entirely in the classically forbidden region. In the next lesson, we send a wave at the same spike from outside.']
      }
    ],
    explore: [
      {
        sim: 'q2cDeltaWell', title: 'The delta well and its bound state',
        config: { alpha: 1, d: 1, square: false, w: 1 },
        intro: 'Units with $\\hbar = m = 1$, so the delta well $-\\alpha\\,\\delta(x)$ has $\\kappa = \\alpha$ and $E = -\\alpha^2/2$. Top: the probability density $|\\psi|^2$, with the window $|x| < d$ shaded and its probability shown. Bottom: the potential and the bound-state energy. The toggle spreads the spike into a square well of width $w$ and depth $\\alpha/w$, which has the same area.',
        tasks: [
          'Set $\\alpha = 1$ and read $E$ and the size $1/\\kappa$. Predict both for $\\alpha = 2$, then check with the slider.',
          'With $\\alpha = 1$, move the window until $P(|x| < d) = 0.90$. Compare your $d$ with $\\ln 10/2\\kappa$, and explain where that formula comes from.',
          'Turn on the square well with $w = 1$ at $\\alpha = 1$. Before you look, predict whether its bound state is more or less tightly bound than the delta well’s. Then compare the two energies.',
          'Shrink $w$ toward zero at fixed $\\alpha = 1$ and watch the rounded top sharpen into a corner. About how small must $w$ be, compared with $1/\\kappa$, before the two energies agree to within 5 percent?',
          'Now widen the square well at $\\alpha = 1$ until the count reads 2 bound states. Lesson 2.16 shows that this happens when $\\sqrt{\\alpha w/2} = \\pi/2$; check that prediction.'
        ]
      }
    ],
    examples: [
      {
        title: 'A thin layer that binds an electron',
        prompt: 'A single atomic layer $0.20$ nm thick sits inside a solid, and within it an electron’s potential energy is $0.25$ eV lower than elsewhere. Treating the electron as free apart from the layer, model the layer as a delta well. Find its strength $\\alpha$, the binding energy, and the size of the bound state, and check that the model is reasonable. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        steps: [
          '**Match the area.** Integrating the equation across the layer gives a change of slope $\\Delta\\psi\' = \\tfrac{2m}{\\hbar^2}\\int(V - E)\\,\\psi\\,\\dd x$. If $\\psi$ barely changes across the layer, the potential term is $-V_0 w\\,\\psi(0)$, so the spike should have the same area: $\\alpha = V_0w$.',
          '**Strength.** $\\alpha = (0.25\\ \\text{eV})(0.20\\ \\text{nm}) = 0.050$ eV·nm.',
          '**Decay constant.** $\\kappa = \\dfrac{m\\alpha}{\\hbar^2} = \\dfrac{mc^2\\,\\alpha}{(\\hbar c)^2} = \\dfrac{(511{,}000)(0.050)}{(197.3)^2}\\ \\text{nm}^{-1} = 0.656\\ \\text{nm}^{-1}$.',
          '**Binding energy.** $|E| = \\dfrac{(\\hbar c)^2\\kappa^2}{2mc^2} = \\dfrac{(197.3)^2(0.656)^2}{2(511{,}000)}\\ \\text{eV} = 0.0164$ eV, about $16$ meV.',
          '**Size.** $1/\\kappa = 1.52$ nm, more than seven times the thickness of the layer.',
          '**Check the assumption.** At the edges of the layer, $\\psi$ has fallen only to $e^{-\\kappa w/2} = e^{-0.066} = 0.94$ of its central value, so treating it as constant across the layer was fair.',
          '**Compare.** Solving the square well exactly, by the method of Lesson 2.16, gives $15$ meV. The delta model is within about 9 percent, and it improves as the layer gets thinner compared with $1/\\kappa$.'
        ],
        takeaway: 'A well much narrower than the state it holds acts like a delta well with $\\alpha$ equal to its area, depth times width. Check afterward that $1/\\kappa$ is much larger than the width.'
      },
      {
        title: 'Bound or scattering? Three energies',
        prompt: 'A potential levels off at $V(-\\infty) = 4$ eV on the left and $V(+\\infty) = 1$ eV on the right, with a dip to $-2$ eV in between. Classify the stationary states at $E = -1$ eV, $2$ eV, and $5$ eV, and say what each allows.',
        steps: [
          '**$E = -1$ eV: compare with both ends.** $E$ is below $4$ eV and below $1$ eV, so $\\psi$ must decay on both sides. The state is bound, and only special energies in the dip, between $-2$ and $1$ eV, have one.',
          '**The decay rates differ.** On the left $\\kappa = \\sqrt{2m(5\\ \\text{eV})}/\\hbar$; on the right $\\kappa = \\sqrt{2m(2\\ \\text{eV})}/\\hbar$. The state leaks farther to the right, where the wall above it is lower.',
          '**$E = 2$ eV: one end only.** $E$ is above $V(+\\infty) = 1$ eV but below $V(-\\infty) = 4$ eV. The state oscillates on the right and decays on the left, so it is a scattering state, and every energy between $1$ and $4$ eV has one.',
          '**What it describes.** A particle sent in from the right is turned back, always: nothing can escape to the left, where $\\psi$ decays. Reflection is certain, yet the energy is not restricted.',
          '**$E = 5$ eV: both ends.** $E$ is above the potential at both ends, so $\\psi$ oscillates on both sides. A particle can come in from either side and be partly transmitted.',
          '**Count the solutions.** At $5$ eV there are two independent stationary states, one for each side the particle can come from. At $2$ eV there is only one, because decay on the left fixes the ratio of the two solutions. At $-1$ eV there is generally none.'
        ],
        takeaway: 'Compare $E$ with each end separately. Below both: bound and special. Above one: a continuum with total reflection. Above both: a continuum with two independent states at each energy.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Binding energy',
        prompt: 'An electron is bound by a delta well, and its bound state decays with $\\kappa = 2.0\\ \\text{nm}^{-1}$. What is its binding energy $|E|$, in eV? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.1524, tol: 0.01, units: 'eV',
        hints: ['$|E| = \\dfrac{\\hbar^2\\kappa^2}{2m} = \\dfrac{(\\hbar c)^2\\kappa^2}{2mc^2}$.'],
        solution: '$|E| = (197.3\\ \\text{eV·nm})^2(2.0\\ \\text{nm}^{-1})^2/(2 \\times 511{,}000\\ \\text{eV}) = 155{,}700/1{,}022{,}000\\ \\text{eV} = 0.152$ eV. The state reaches out about $1/\\kappa = 0.5$ nm from the spike.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Which energies',
        prompt: 'A potential is zero far away on both sides and dips to $-3$ eV in the middle. Which energies can its stationary states have?',
        choices: ['Any energy above $-3$ eV', 'A discrete set between $-3$ eV and $0$, and every energy above $0$', 'Only a discrete set of energies', 'Only energies above $0$'],
        answer: 1,
        why: ['Between $-3$ and $0$ eV, $\\psi$ must decay on both sides, which only special energies allow.', 'Right. Below zero, bound states come at special energies; above zero, scattering states exist at every energy.', 'Above zero, $\\psi$ oscillates far away, and nothing restricts the energy.', 'The dip can trap the particle, which gives bound states below zero.'],
        hints: ['Compare a trial energy with the potential far away: $V(\\pm\\infty) = 0$.'],
        solution: 'For $-3\\ \\text{eV} < E < 0$, the energy is below the potential at both ends, so $\\psi$ must decay on both sides, and only special energies work: a discrete set. For $E > 0$, $\\psi$ oscillates far away, nothing has to vanish, and every energy is allowed. (No state has $E$ below the bottom of the dip.)'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'The jump',
        prompt: 'In units with $\\hbar = m = 1$, a delta well has strength $\\alpha = 3$. A solution of the time-independent equation has $\\psi(0) = 0.40$. What is the change of slope across the spike, $\\psi\'(0^+) - \\psi\'(0^-)$?',
        answer: -2.4, tolAbs: 0.01,
        hints: ['$\\Delta\\psi\' = -\\tfrac{2m\\alpha}{\\hbar^2}\\,\\psi(0)$.'],
        solution: '$\\Delta\\psi\' = -2(1)(3)(0.40)/1^2 = -2.4$. The slope drops by $2.4$ as $x$ crosses the spike. The jump depends only on $\\alpha$ and $\\psi(0)$, not on the energy of the solution.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Close to the spike',
        prompt: 'An electron sits in the bound state of a delta well with binding energy $0.10$ eV. What is the probability of finding it within $0.50$ nm of the spike, that is, with $|x| < 0.50$ nm? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.8022, tol: 0.01,
        hints: ['Find $\\kappa = \\sqrt{2mc^2|E|}/\\hbar c$.', 'With $|\\psi|^2 = \\kappa e^{-2\\kappa|x|}$, the probability within $d$ is $2\\int_0^d\\kappa e^{-2\\kappa x}\\,\\dd x = 1 - e^{-2\\kappa d}$.'],
        solution: '$\\kappa = \\sqrt{2(511{,}000)(0.10)}/197.3\\ \\text{nm}^{-1} = 319.7/197.3 = 1.620\\ \\text{nm}^{-1}$. Then $P = 2\\int_0^{0.50}\\kappa e^{-2\\kappa x}\\,\\dd x = 1 - e^{-2\\kappa(0.50)} = 1 - e^{-1.620} = 1 - 0.198 = 0.802$. Eight times in ten the electron is found within half a nanometer, in a region where a classical particle with this energy could never be.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Reading the decay',
        prompt: 'A scanning probe maps the density of an electron bound to a single adsorbed atom, which we model as a delta well. The density falls by a factor of $100$ over $0.40$ nm from the atom. Estimate the binding energy, in eV. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 1.262, tol: 0.01, units: 'eV',
        hints: ['$|\\psi|^2 \\propto e^{-2\\kappa|x|}$, so $e^{-2\\kappa(0.40\\ \\text{nm})} = 1/100$.', 'Then $|E| = (\\hbar c)^2\\kappa^2/2mc^2$.'],
        solution: '$2\\kappa(0.40\\ \\text{nm}) = \\ln 100 = 4.605$, so $\\kappa = 5.76\\ \\text{nm}^{-1}$. Then $|E| = (197.3)^2(5.76)^2/(2 \\times 511{,}000)$ eV $= 1.26$ eV. A density that dies quickly means a tightly bound state: doubling the decay rate would quadruple the binding energy.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'Delta-well facts',
        prompt: 'Which statements are true for the bound state of the delta well $-\\alpha\\,\\delta(x)$? Select all that apply.',
        choices: ['$\\psi$ is continuous at the spike.', '$\\psi\'$ is continuous at the spike.', 'The bound state is an even function of $x$.', 'A stronger well holds a smaller, more tightly bound state.', 'A strong enough well also holds a state with one node.', 'The particle is found where $V(x) = 0$ with probability 1.'],
        answer: [0, 2, 3, 5],
        hints: ['What does the jump condition say about $\\psi\'$?', 'How many values of $\\kappa$ satisfy the jump condition?'],
        solution: 'True: integrating across the spike requires $\\psi$ to be continuous. False: $\\psi\'$ jumps by $-2\\kappa\\,\\psi(0)$, the corner of the cusp. True: $\\sqrt\\kappa\\,e^{-\\kappa|x|}$ is even. True: $E \\propto -\\alpha^2$ and the size $1/\\kappa \\propto 1/\\alpha$. False: only one $\\kappa$ fits, so there is one bound state for every $\\alpha$, with no nodes. True: $V = 0$ everywhere except the single point $x = 0$, so all of the probability lies there, in the classically forbidden region.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Shooting at the wrong energy',
        prompt: 'In units with $\\hbar = m = 1$, the delta well with $\\alpha = 2$ has its bound state at $\\kappa = 2$. Try the wrong energy $E = -\\tfrac12$ instead, where $\\kappa\' = \\sqrt{-2E} = 1$. Start on the left with $\\psi = e^{x}$, which decays as $x \\to -\\infty$. Use continuity and the jump condition at $x = 0$ to continue the solution to the right as $\\psi = Ce^{x} + De^{-x}$. What is $C$, the coefficient of the growing exponential?',
        answer: -1, tolAbs: 0.01,
        hints: ['At $0^-$, $\\psi = 1$ and $\\psi\' = 1$. The jump condition, with $2m\\alpha/\\hbar^2 = 4$, gives $\\psi\'(0^+) = 1 - 4 = -3$.', 'On the right, $\\psi(0) = C + D$ and $\\psi\'(0) = C - D$.'],
        solution: 'Continuity gives $\\psi(0^+) = 1$, and the jump condition gives $\\psi\'(0^+) = \\psi\'(0^-) - 4\\psi(0) = 1 - 4 = -3$. On the right, $C + D = 1$ and $C - D = -3$, so $C = -1$ and $D = 2$. The growing piece survives with a minus sign, and $\\psi \\to -\\infty$: at this energy the spike turns the slope down by more than a decaying solution needs, and the tail runs away. Only at $\\kappa\' = 2$ does $C$ vanish. Lesson 2.18 turns this behavior into a method for finding energies.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Odd states ignore the spike',
        prompt: 'Show that an odd function, $\\psi(-x) = -\\psi(x)$, that solves the free equation on each side of $x = 0$ and is continuous there satisfies the jump condition for every $\\alpha$. Conclude that (a) $\\sin kx$ is an exact stationary state of the delta potential, and (b) the delta well has no odd bound state.',
        hints: ['A continuous odd function has $\\psi(0) = -\\psi(0)$. What does that make $\\psi(0)$, and what does the jump condition then require?', 'The derivative of an odd function is even. Compare $\\psi\'(0^+)$ with $\\psi\'(0^-)$.', 'For (b), an odd decaying solution would be $Ae^{-\\kappa x}$ for $x > 0$ and $-Ae^{\\kappa x}$ for $x < 0$. Is it continuous at $0$?'],
        solution: 'If $\\psi$ is odd and continuous, then $\\psi(0) = -\\psi(0)$, so $\\psi(0) = 0$, and the jump condition demands $\\psi\'(0^+) - \\psi\'(0^-) = 0$. The derivative of an odd function is even, so $\\psi\'(0^+) = \\psi\'(0^-)$ automatically, and the condition holds for every $\\alpha$. (a) For $E = \\hbar^2k^2/2m > 0$, $\\sin kx$ solves the free equation, is smooth through $x = 0$, and vanishes there, so the term $-\\alpha\\,\\delta(x)\\psi$ is zero: it is an exact stationary state that never feels the spike. (b) For $E < 0$, an odd solution decaying on both sides must be $Ae^{-\\kappa x}$ for $x > 0$ and $-Ae^{\\kappa x}$ for $x < 0$. Continuity at $0$ requires $A = -A$, so $A = 0$. The single bound state is therefore even, as the lecture found.'
      }
    ],
    keyIdeas: [
      'Compare $E$ with the potential at both ends. Below both, $\\psi$ must decay on both sides, and only special energies work. Above either, $\\psi$ oscillates far away, and every energy is allowed.',
      'Integrating the equation across $-\\alpha\\,\\delta(x)$ shows that $\\psi$ is continuous while $\\psi\'$ jumps by $-\\tfrac{2m\\alpha}{\\hbar^2}\\psi(0)$: the spike puts a corner in $\\psi$.',
      'The delta well holds exactly one bound state, $\\sqrt\\kappa\\,e^{-\\kappa|x|}$ with $\\kappa = m\\alpha/\\hbar^2$ and $E = -m\\alpha^2/2\\hbar^2$; its size is $1/\\kappa$.',
      'A real well much narrower than $1/\\kappa$ behaves like a delta well whose strength is its area. The bound state lives entirely in the classically forbidden region.'
    ],
    equations: [
      { label: 'Jump condition', tex: '\\psi\'(0^+) - \\psi\'(0^-) = -\\frac{2m\\alpha}{\\hbar^2}\\,\\psi(0)' },
      { label: 'Delta-well bound state', tex: '\\psi_b = \\sqrt{\\kappa}\\,e^{-\\kappa|x|}, \\quad \\kappa = \\frac{m\\alpha}{\\hbar^2}' },
      { label: 'Delta-well energy', tex: 'E = -\\frac{m\\alpha^2}{2\\hbar^2}' }
    ],
    terms: [
      { term: 'Bound state', def: 'A stationary state with $E$ below the potential at both $x \\to \\pm\\infty$. It is normalizable, and only special energies have one.' },
      { term: 'Scattering state', def: 'A stationary state with $E$ above the potential at one or both ends. It oscillates out to infinity, cannot be normalized, and exists at every energy in a continuum.' },
      { term: 'Delta well', def: 'The potential $-\\alpha\\,\\delta(x)$ with $\\alpha > 0$: an infinitely deep, infinitely narrow well of strength $\\alpha$ (energy times length).' },
      { term: 'Jump condition', def: 'At a delta potential $g\\,\\delta(x)$, $\\psi$ is continuous while $\\psi\'$ jumps by $\\tfrac{2mg}{\\hbar^2}\\psi(0)$; for the well, $g = -\\alpha$.' },
      { term: 'Classically forbidden region', def: 'Where $V(x) > E$, so a classical particle with energy $E$ could never be. Quantum bound states extend into it.' }
    ],
    further: ['The next lesson, 2.15, sends a wave at the same spike and asks how much of it gets through.', 'Lesson 2.16 solves a well of finite width and depth, and recovers the delta well as its narrow, shallow limit.']
  });

  // ======================================================================= 2.15
  QM.lesson({
    id: 'q2l15',
    title: 'Scattering from a delta function',
    hook: 'Send a wave at a spike and part of it bounces back. Two matching conditions decide exactly how much.',
    objectives: [
      'Set up a scattering state with incident, reflected, and transmitted waves, and read reflection and transmission probabilities from probability currents.',
      'Apply continuity and the jump condition at a delta potential and solve for the reflected and transmitted amplitudes, step by step.',
      'Use $T = 1/(1 + \\beta^2) = E/(E + |E_b|)$, explain why a well and a barrier transmit alike, and predict how a wave packet splits.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.15', title: 'Scattering from a delta function', sub: 'How much of an incoming wave bounces back, and how much gets through' },
        say: ['In the last lesson, a delta well held a particle in its single bound state.', 'Now the particle has positive energy, and arrives from far away. The question becomes how likely it is to bounce back, and how likely to get through.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Incident, reflected, and transmitted waves', 'Probabilities from probability currents', 'Two conditions at the spike, solved for the amplitudes', 'Reflection and transmission, and why a well acts like a barrier', 'What a real wave packet does'] },
        say: ['Here is the plan.', 'First we write the scattering state as three plane waves: one coming in, one bouncing back, and one passing through.', 'Then we see how their amplitudes turn into probabilities.', 'Next we apply the two conditions at the spike and solve for the amplitudes, one step at a time.', 'That gives the reflection and transmission probabilities, and a surprise: a well and a barrier transmit exactly alike.', 'Finally we send in a wave packet, the way a real particle arrives.'],
        hold: 1
      },
      {
        section: 'Setting up',
        show: {
          type: 'canvas', title: 'In, back, and through',
          draw(g, s) {
            const c = g.c, k = 2, w = 2, t = 1.1 * s.T, be = 1, den = 1 + be * be;
            const Fr = 1 / den, Fi = be / den, Br = -be * be / den, Bi = be / den;
            const F1 = g.frame(110, 175, 1060, 120, [-12, 8], [-1.3, 1.3]), F2 = g.frame(110, 325, 1060, 120, [-12, 8], [-1.3, 1.3]), F3 = g.frame(110, 480, 1060, 110, [-12, 8], [0, 3.1]);
            [F1, F2].forEach(F => g.hline(F, 0, { color: c.grid, width: 1 }));
            g.line(F1.X(0), F1.y - 6, F1.X(0), F3.y + F3.h, { color: c.potentialLine, width: 4 });
            g.md('sp', 'the spike', F1.X(0) + 12, F1.y - 14, { size: 20, color: c.fg3, anchor: 'w' });
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            if (a1 > 0) {
              g.fn(F1, x => Math.cos(k * x - w * t), { from: -12, to: 0, color: c.purple, width: 2.5, alpha: a1, n: 600 });
              g.fn(F2, x => Br * Math.cos(k * x + w * t) + Bi * Math.sin(k * x + w * t), { from: -12, to: 0, color: c.coral, width: 2.5, alpha: a1, n: 600 });
              g.arrow(F1.X(-11.6), F1.y - 4, F1.X(-9.6), F1.y - 4, { color: c.purple, width: 2.5, head: 11, alpha: a1 });
              g.arrow(F2.X(-9.6), F2.y - 4, F2.X(-11.6), F2.y - 4, { color: c.coral, width: 2.5, head: 11, alpha: a1 });
              g.tex('inc', '\\text{incident } A\\,e^{ikx}', F1.X(-9.3), F1.y - 4, { size: 22, color: c.purple, anchor: 'w', alpha: a1 });
              g.tex('ref', '\\text{reflected } B\\,e^{-ikx}', F2.X(-9.3), F2.y - 4, { size: 22, color: c.coral, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              g.fn(F1, x => Fr * Math.cos(k * x - w * t) - Fi * Math.sin(k * x - w * t), { from: 0, to: 8, color: c.teal, width: 2.5, alpha: a2, n: 400 });
              g.arrow(F1.X(1.2), F1.y - 4, F1.X(3.2), F1.y - 4, { color: c.teal, width: 2.5, head: 11, alpha: a2 });
              g.tex('tra', '\\text{transmitted } F\\,e^{ikx}', F1.X(3.5), F1.y - 4, { size: 22, color: c.teal, anchor: 'w', alpha: a2 });
            }
            if (a3 > 0) {
              const bb = Br * Br + Bi * Bi;
              g.fn(F3, x => (x < 0 ? 1 + bb + 2 * (Br * Math.cos(2 * k * x) + Bi * Math.sin(2 * k * x)) : Fr * Fr + Fi * Fi), { color: c.fg, width: 2.5, fill: true, fillAlpha: 0.14, alpha: a3, n: 800 });
              g.tex('den', '|\\psi|^2', F3.X(-12) - 12, F3.Y(1.2), { size: 22, color: c.fg2, anchor: 'e', alpha: a3 });
            }
          }
        },
        say: ['Send a particle at the spike from the left, with energy E above zero. Away from the spike it is free, so its stationary state is built from plane waves.', 'On the left there are two: the incident wave, moving right, and a reflected wave, moving left.', 'On the right there is only the transmitted wave, moving away. Nothing comes in from the right.', 'Together they make one stationary state. On the left the incident and reflected waves interfere, so the density ripples. On the right it is flat.']
      },
      {
        show: {
          type: 'eq', title: 'The scattering state',
          lines: [
            { tex: '\\psi\'\' = -k^2\\psi, \\qquad k = \\frac{\\sqrt{2mE}}{\\hbar}', note: 'away from the spike (recall Lesson M4.2)', at: 1 },
            { tex: '\\psi(x) = \\begin{cases} A\\,e^{ikx} + B\\,e^{-ikx}, & x < 0 \\\\ F\\,e^{ikx}, & x > 0 \\end{cases}', at: 2, box: true },
            { tex: 'e^{ikx}e^{-iEt/\\hbar} \\to \\text{ right}, \\qquad e^{-ikx}e^{-iEt/\\hbar} \\to \\text{ left}', note: 'attach the time factor', at: 3 }
          ]
        },
        say: ['Here is the algebra of that picture.', 'Away from the spike, psi double prime equals minus k squared psi, with k equal to root two m E, over h-bar. Recall from Lesson M4.2 that its solutions are e to the plus or minus i k x.', 'So psi is A e to the i k x plus B e to the minus i k x on the left, and F e to the i k x on the right.', 'Attach the time factor, e to the minus i E t over h-bar. Then e to the i k x moves right, and e to the minus i k x moves left.', 'So A is the incident amplitude, B the reflected one, and F the transmitted one.']
      },
      {
        show: {
          type: 'eq', title: 'Probabilities from currents',
          lines: [
            { tex: 'C\\,e^{ikx}: \\quad J = \\frac{\\hbar k}{m}\\,|C|^2', note: 'speed times density (recall Lesson 1.7)', at: 1 },
            { tex: 'R = \\frac{J_{\\text{reflected}}}{J_{\\text{incident}}} = \\frac{|B|^2}{|A|^2}', note: 'the reflection probability', at: 2 },
            { tex: 'T = \\frac{J_{\\text{transmitted}}}{J_{\\text{incident}}} = \\frac{|F|^2}{|A|^2}', note: 'the transmission probability; $k$ is the same on both sides', at: 3, box: true }
          ]
        },
        say: ['How do these amplitudes become probabilities?', 'Recall from Lesson 1.7 that a plane wave C e to the i k x carries a probability current J: h-bar k over m, times the absolute square of C. That is a speed times a density.', 'The reflection probability R is the reflected current divided by the incident one. The speeds are equal, so R is the absolute square of B over the absolute square of A.', 'Likewise the transmission probability T is the absolute square of F over that of A. The speeds cancel here too, because the potential is zero on both sides, so k is the same.']
      },
      {
        section: 'Matching at the spike',
        show: {
          type: 'eq', title: 'Two conditions at the spike',
          lines: [
            { tex: '\\psi(0^-) = A + B, \\quad \\psi(0^+) = F \\quad\\Longrightarrow\\quad A + B = F', note: 'continuity', at: 1 },
            { tex: '\\psi\'(0^-) = ik(A - B), \\qquad \\psi\'(0^+) = ikF', note: 'differentiate each piece, then set $x = 0$', at: 2 },
            { tex: 'ik\\,(F - A + B) = -\\frac{2m\\alpha}{\\hbar^2}\\,F', note: 'the jump condition, with $\\psi(0) = F$', at: 3, box: true }
          ]
        },
        say: ['Now use what we learned about the spike in Lesson 2.14.', 'First, psi is continuous. Just left of zero it equals A plus B, and just right of zero it equals F. So A plus B equals F.', 'Second, the slopes. Differentiating, psi prime is i k times A minus B on the left, and i k F on the right.', 'The jump condition says the right slope minus the left slope equals minus two m alpha over h-bar squared, times psi of zero, which is F.']
      },
      {
        show: {
          type: 'eq', title: 'Solving for $F$ and $B$', size: 'sm',
          lines: [
            { tex: 'B = F - A', note: 'from continuity', at: 1 },
            { tex: 'ik\\,(2F - 2A) = -\\frac{2m\\alpha}{\\hbar^2}\\,F', note: 'substitute into the jump condition', at: 2 },
            { tex: 'F - A = i\\beta\\,F, \\qquad \\beta \\equiv \\frac{m\\alpha}{\\hbar^2k}', note: 'divide by $2ik$, using $1/i = -i$', at: 3 },
            { tex: 'F = \\frac{A}{1 - i\\beta}, \\qquad B = F - A = \\frac{i\\beta\\,A}{1 - i\\beta}', note: 'collect the $F$ terms', at: 4, box: true }
          ]
        },
        say: ['Now solve. That is two equations for the two unknowns, B and F.', 'Continuity gives B equals F minus A.', 'Substitute that into the jump condition. The bracket becomes two F minus two A.', 'Divide both sides by two i k. Since one over i is minus i, the right side becomes i beta F, where beta is the single number m alpha over h-bar squared k.', 'Collect the F terms: F times one minus i beta equals A. So F is A over one minus i beta, and B, which is F minus A, is i beta A over the same denominator.']
      },
      {
        section: 'Reflection and transmission',
        show: {
          type: 'eq', title: 'How much reflects, how much passes',
          lines: [
            { tex: '|1 - i\\beta|^2 = 1 + \\beta^2', note: 'size squared: real part squared plus imaginary part squared (Lesson M1.2)', at: 1 },
            { tex: 'T = \\frac{|F|^2}{|A|^2} = \\frac{1}{1 + \\beta^2}', at: 2 },
            { tex: 'R = \\frac{|B|^2}{|A|^2} = \\frac{\\beta^2}{1 + \\beta^2}', at: 3 },
            { tex: 'R + T = 1', at: 4, box: true }
          ]
        },
        say: ['Now the probabilities.', 'Recall from Lesson M1.2 that the size squared of a complex number is its real part squared plus its imaginary part squared. So one minus i beta has size squared one plus beta squared.', 'So T, the absolute square of F over A, is one over one plus beta squared.', 'And R is beta squared over one plus beta squared, because the absolute square of i beta is beta squared.', 'They add to one. In words: the particle is certainly reflected or transmitted, and the spike neither stores nor destroys probability.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'One energy scale', size: 'sm',
          lines: [
            { tex: '\\beta^2 = \\frac{m^2\\alpha^2}{\\hbar^4k^2}', note: 'square $\\beta$', at: 1 },
            { tex: '\\beta^2 = \\frac{m^2\\alpha^2}{\\hbar^4}\\cdot\\frac{\\hbar^2}{2mE} = \\frac{m\\alpha^2}{2\\hbar^2E}', note: 'substitute $k^2 = 2mE/\\hbar^2$ and cancel', at: 2 },
            { tex: '\\beta^2 = \\frac{|E_b|}{E}, \\qquad |E_b| = \\frac{m\\alpha^2}{2\\hbar^2}', note: 'the binding energy of the delta well, Lesson 2.14', at: 3 },
            { tex: 'T = \\frac{1}{1 + |E_b|/E} = \\frac{E}{E + |E_b|}', note: 'multiply top and bottom by $E$', at: 4, box: true }
          ]
        },
        say: ['Beta depends on the energy through k. Let us make that explicit.', 'Square beta: m squared alpha squared, over h-bar to the fourth times k squared.', 'Substitute k squared equals two m E over h-bar squared, and cancel. Beta squared is m alpha squared over two h-bar squared E.', 'The numerator is the binding energy of the delta well, from Lesson 2.14. So beta squared is just that energy divided by E.', 'Multiply top and bottom by E: T equals E over E plus the binding energy. In words: slow particles mostly bounce back, fast ones mostly pass, and at an energy equal to the binding energy, exactly half get through.'],
        hold: 1.5,
        ask: { q: 'At an energy three times the binding energy, $E = 3|E_b|$, what is $T$?', choices: ['$1/4$', '$1/3$', '$3/4$', '$1$'], answer: 2, explain: '$T = E/(E + |E_b|) = 3|E_b|/(4|E_b|) = 3/4$, so a quarter of the particles still bounce back, even with three times the scale energy.' }
      },
      {
        show: {
          type: 'canvas', title: 'A well and a barrier transmit alike',
          draw(g, s) {
            const c = g.c;
            let e = 1;
            if (s.cue >= 2) { const u = g.U.easeInOut((s.T - s.cues[2]) / 7); e = Math.exp(Math.log(0.08) + u * (Math.log(14) - Math.log(0.08))); }
            const be = 1 / Math.sqrt(e), den = 1 + be * be, zr = 1 / den, zi = be / den;
            const ox = 170, oy = 395, S = 340, a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.line(ox - 50, oy, ox + S + 70, oy, { color: c.axis, width: 1.5, alpha: a1 });
            g.line(ox, oy - 0.62 * S, ox, oy + 0.62 * S, { color: c.axis, width: 1.5, alpha: a1 });
            g.line(ox + S, oy - 8, ox + S, oy + 8, { color: c.fg3, width: 2, alpha: a1 });
            g.text('1', ox + S, oy + 26, { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: a1 });
            g.text('real', ox + S + 70, oy - 14, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a1 });
            g.text('imaginary', ox + 10, oy - 0.62 * S + 6, { font: 'mono', size: 16, color: c.fg3, alpha: a1 });
            g.circle(ox + S / 2, oy, S / 2, { color: c.fg3, width: 1.5, alpha: 0.7 * a2 });
            if (a1 > 0) {
              g.arrow(ox, oy, ox + S * zr, oy - S * zi, { color: c.teal, width: 3, head: 14, alpha: a1 });
              g.arrow(ox, oy, ox + S * zr, oy + S * zi, { color: c.coral, width: 3, head: 14, alpha: a1 });
              g.md('wl', 'well', ox + S * zr + 12, oy - S * zi - 12, { size: 22, color: c.teal, anchor: 'sw', alpha: a1 });
              g.md('br', 'barrier', ox + S * zr + 12, oy + S * zi + 12, { size: 22, color: c.coral, anchor: 'nw', alpha: a1 });
            }
            g.tex('fw', '\\text{well } -\\alpha\\,\\delta(x): \\quad \\dfrac{F}{A} = \\dfrac{1}{1 - i\\beta}', 920, 210, { size: 26, color: c.teal });
            g.tex('fb', '\\text{barrier } +\\alpha\\,\\delta(x): \\quad \\dfrac{F}{A} = \\dfrac{1}{1 + i\\beta}', 920, 290, { size: 26, color: c.coral });
            g.text('E = ' + e.toFixed(2) + ' |Eb|', 920, 400, { font: 'mono', size: 21, color: c.fg2, align: 'center', alpha: a1 });
            g.text('T = |F/A|² = ' + (1 / den).toFixed(3) + ' for both', 920, 440, { font: 'mono', size: 21, color: c.fg, align: 'center', alpha: a1 });
            g.md('cap', 'Equal lengths, opposite phases.', 920, 540, { size: 26, color: c.fg, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Now flip the spike over, into a barrier, plus alpha delta of x. Every step repeats with alpha replaced by minus alpha, so beta simply changes sign.', 'Here are the two transmitted amplitudes, F over A, drawn as arrows in the complex plane: teal for the well, coral for the barrier. They are mirror images.', 'As the energy rises, both arrows swing around this circle toward one. Their lengths always agree, so T is identical for a well and a barrier.', 'Only the phase differs, and a single probability cannot see a phase. Phases matter when waves recombine and interfere.']
      },
      {
        show: {
          type: 'sim', title: 'Transmission rises with energy', sim: 'u2stage',
          config: { base: 'transmission', cfg: { preset: 'delta', presets: ['delta'], V0: 1, E: 0.15, Emax: 4 }, drive: (T, s) => { const c1 = s.cues[1] || 13; return { E: 0.15 + 2.85 * QM.u.smooth(c1, c1 + 13, T) }; } }
        },
        say: ['Here is the transmission simulation for a delta barrier, with h-bar and m equal to one. On top, T in teal and R in coral, against the energy. Below, the stationary state at the marked energy.', 'As the energy rises, T climbs toward one. It crosses R at E equals one half, the binding-energy scale for alpha equals one.', 'On the left, the incident and reflected waves interfere, so the density ripples. On the right only the transmitted wave remains, and the density is flat.']
      },
      {
        section: 'Wave packets',
        show: {
          type: 'sim', title: 'A packet splits in two', sim: 'deltaPacket',
          config: { g: 2, k0: 2, sigma: 2.5, x0: -15, rate: 0.7, delay: 0.8, at: { 3: { g: -2, x0: -11, restart: true } } }
        },
        say: ['A real particle is a wave packet, so send one in, aimed at a delta barrier. Its central energy is where T equals one half.', 'It splits into a reflected packet and a transmitted one. Neither is half a particle: a detector finds the whole particle on one side or the other, with the probabilities shown at the top.', 'The lower panel shows where those numbers come from. Each momentum in the packet has its own T, so the split is the average of T over the packet.']
      },
      {
        say: ['Now flip the spike into a well of the same strength, and send the same packet again.', 'The final split is the same, as the formula promised. A well and a barrier differ only in the phase they give the transmitted wave.'],
        hold: 1,
        ask: { q: 'After the split, a detector on the right finds nothing. What can you say about the particle?', choices: ['The spike absorbed it', 'It will be found on the left, in the reflected packet', 'Half of it is on each side', 'It is still inside the spike'], answer: 1, explain: 'The packet describes the chances of finding the whole particle on each side, not a particle broken in two. Once the right side is found empty, a search on the left is certain to find it.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A scattering state is $Ae^{ikx} + Be^{-ikx}$ on the left and $Fe^{ikx}$ on the right; currents give $R = |B|^2/|A|^2$ and $T = |F|^2/|A|^2$.',
            'Continuity and the jump condition give $F = A/(1 - i\\beta)$, with $\\beta = m\\alpha/\\hbar^2k$.',
            '$T = 1/(1 + \\beta^2) = E/(E + |E_b|)$ and $R + T = 1$: the same for a well and a barrier.',
            'A packet splits by the average of $T$ over its momenta.'
          ]
        },
        say: ['To recap.', 'A scattering state has incident and reflected waves on one side and a transmitted wave on the other, and probability currents turn their amplitudes into R and T.', 'Continuity and the jump condition give F equals A over one minus i beta, with beta equal to m alpha over h-bar squared k.', 'So T is one over one plus beta squared, which is E over E plus the binding energy, and R plus T is one, for a well and a barrier alike.', 'A real packet splits by the average of T over its momenta. Next, we give the well a finite width and depth.']
      }
    ],
    explore: [
      {
        sim: 'transmission', title: 'Transmission through a delta barrier',
        config: { preset: 'delta', presets: ['delta'], V0: 1, E: 0.5, Emax: 4 },
        intro: 'A wave of energy $E$ arrives from the left at the barrier $V = \\alpha\\,\\delta(x)$. The strength slider sets $\\alpha$; the width slider does not apply to a spike. Units: $\\hbar = m = 1$, so $k = \\sqrt{2E}$, $\\beta = \\alpha/k$, and $T = E/(E + \\alpha^2/2)$. A well of the same strength gives the same $T$ and $R$.',
        tasks: [
          'With $\\alpha = 1$, predict the energy at which the teal and coral curves cross. Then find it with the energy slider.',
          'Set $\\alpha = 2$. Predict $T$ at $E = 1$ and at $E = 4$ from $T = E/(E + \\alpha^2/2)$, then check both with the readout.',
          'Lower the energy toward zero and watch the stationary state on the left. Why do the ripples in the density get deeper as $T$ falls? Think about the size of $B$ compared with $A$.',
          'Move every slider while you watch the $T + R$ readout. Which principle keeps it fixed?'
        ]
      },
      {
        sim: 'deltaPacket', title: 'A packet meets a delta potential',
        config: { g: 2, k0: 2, sigma: 2.5 },
        intro: 'The packet is computed exactly, by adding up the stationary scattering states of $V = g\\,\\delta(x)$, each with its own clock. Units: $\\hbar = m = 1$, so $T(k) = 1/(1 + g^2/k^2)$. Positive $g$ is a barrier and negative $g$ a well. The lower panel splits the packet’s momenta into the share each one transmits (teal) and reflects (coral).',
        tasks: [
          'Press **Reset**. While the packet approaches, read $\\langle T\\rangle$ in the lower panel and predict P(right) after the split. Then compare.',
          'Set $g = -2$, a well. Predict the final P(right) before the packet reaches the spike.',
          'Set $g = 2.5$, $k_0 = 1.0$, and $\\sigma = 1.5$. Is $\\langle T\\rangle$ larger or smaller than $T(k_0)$? Explain it with the way the $T(k)$ curve bends near $k_0$.',
          'Make the packet narrower in space by lowering $\\sigma$. What happens to the spread of momenta in the lower panel, and to the gap between $\\langle T\\rangle$ and $T(k_0)$?'
        ]
      }
    ],
    examples: [
      {
        title: 'A thin barrier at two energies',
        prompt: 'Electrons meet a very thin insulating layer, modeled as a delta barrier of strength $\\alpha = 0.15$ eV·nm. What fractions pass through at kinetic energies $0.10$ eV and $1.0$ eV? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        steps: [
          '**Find the energy scale.** $|E_b| = \\dfrac{m\\alpha^2}{2\\hbar^2} = \\dfrac{mc^2\\,\\alpha^2}{2(\\hbar c)^2} = \\dfrac{(511{,}000)(0.15)^2}{2(197.3)^2}\\ \\text{eV} = 0.148$ eV.',
          '**Slow electrons.** At $E = 0.10$ eV, $T = \\dfrac{E}{E + |E_b|} = \\dfrac{0.10}{0.248} = 0.40$.',
          '**Fast electrons.** At $E = 1.0$ eV, $T = \\dfrac{1.0}{1.148} = 0.87$.',
          '**Reflections.** $R = 1 - T$: $0.60$ at the lower energy and $0.13$ at the higher one.',
          '**Check with $\\beta$ at 1.0 eV.** $k = \\sqrt{2mc^2E}/\\hbar c = 1011/197.3\\ \\text{nm}^{-1} = 5.12\\ \\text{nm}^{-1}$ and $m\\alpha/\\hbar^2 = mc^2\\alpha/(\\hbar c)^2 = 1.97\\ \\text{nm}^{-1}$, so $\\beta = 0.384$ and $1/(1 + \\beta^2) = 0.87$. The routes agree.',
          '**Interpret.** Ten times the energy turns a layer that blocks most electrons into one that passes most of them. Only the ratio $E/|E_b|$ matters.'
        ],
        takeaway: 'Compute the single energy scale $m\\alpha^2/2\\hbar^2$ once; then $T = E/(E + |E_b|)$ at every energy.'
      },
      {
        title: 'Why $R + T = 1$: the currents',
        prompt: 'For $\\psi = Ae^{ikx} + Be^{-ikx}$ on the left and $Fe^{ikx}$ on the right, compute the probability current $J = \\tfrac{\\hbar}{m}\\operatorname{Im}(\\psi^*\\psi\')$ on each side, and show that a steady state requires $R + T = 1$.',
        steps: [
          '**Left side: multiply.** $\\psi^*\\psi\' = (A^*e^{-ikx} + B^*e^{ikx})(ikAe^{ikx} - ikBe^{-ikx}) = ik\\big(|A|^2 - |B|^2 - A^*Be^{-2ikx} + AB^*e^{2ikx}\\big)$.',
          '**Name the cross terms.** Let $w = AB^*e^{2ikx}$. Then $A^*Be^{-2ikx} = w^*$, and $w - w^* = 2i\\operatorname{Im}w$.',
          '**Take the imaginary part.** $\\psi^*\\psi\' = ik(|A|^2 - |B|^2) - 2k\\operatorname{Im}w$. The second term is real, so $\\operatorname{Im}(\\psi^*\\psi\') = k(|A|^2 - |B|^2)$.',
          '**Left current.** $J_{\\text{left}} = \\tfrac{\\hbar k}{m}\\big(|A|^2 - |B|^2\\big)$: incoming minus reflected. The interference terms carry no current.',
          '**Right current.** $\\psi^*\\psi\' = ik|F|^2$, so $J_{\\text{right}} = \\tfrac{\\hbar k}{m}|F|^2$.',
          '**Steady state.** In a stationary state the density never changes, so by the continuity equation $J$ cannot depend on $x$: $J_{\\text{left}} = J_{\\text{right}}$. Dividing by $\\tfrac{\\hbar k}{m}|A|^2$ gives $1 - R = T$.',
          '**Check.** $\\beta^2/(1 + \\beta^2) + 1/(1 + \\beta^2) = 1$, as the lecture found.'
        ],
        takeaway: 'Probability current is conserved in any stationary state, so the flow in equals the flow reflected plus the flow transmitted. That is why $R + T = 1$ for every one-dimensional scatterer.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'From beta to T',
        prompt: 'At some energy a delta potential has $\\beta = m\\alpha/\\hbar^2k = 0.50$. What fraction of the incident particles is transmitted?',
        answer: 0.8, tol: 0.01,
        hints: ['$T = 1/(1 + \\beta^2)$.'],
        solution: '$T = 1/(1 + 0.25) = 0.80$, and $R = 0.20$. Small $\\beta$ means high energy compared with the spike’s strength, so most particles pass.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Half and half',
        prompt: 'A delta well binds an electron with energy $-0.20$ eV. At what kinetic energy, in eV, does the same spike transmit exactly half of the electrons sent at it?',
        answer: 0.2, tol: 0.01, units: 'eV',
        hints: ['$T = E/(E + |E_b|)$. When is that one half?'],
        solution: '$T = \\tfrac12$ when $E = |E_b|$, so at $0.20$ eV. The bound-state energy and the half-transmission energy are the same number, because both come from the single scale $m\\alpha^2/2\\hbar^2$.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Well or barrier',
        prompt: 'An electron of energy $E$ meets a delta barrier $+\\alpha\\,\\delta(x)$. Another, with the same energy, meets a delta well $-\\alpha\\,\\delta(x)$ of the same strength. Which is more likely to get through?',
        choices: ['The one meeting the well', 'The one meeting the barrier', 'They are equally likely', 'Neither can get through the barrier, since it is infinitely tall'],
        answer: 2,
        why: ['It seems natural, but $T$ depends only on $\\beta^2$.', 'The barrier reflects exactly as much as the well.', 'Right: flipping the sign of $\\alpha$ flips the sign of $\\beta$, and $T = 1/(1 + \\beta^2)$.', 'The spike is infinitely tall but has finite area, and particles do get through it.'],
        hints: ['How does $\\beta$ change when $\\alpha$ changes sign? How does $T$ depend on $\\beta$?'],
        solution: 'Replacing $\\alpha$ by $-\\alpha$ changes $\\beta$ to $-\\beta$, and $T = 1/(1 + \\beta^2)$ is unchanged. Only the phase of the transmitted wave differs. The infinitely tall but infinitely thin barrier has finite strength, so it passes particles just as the well does.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Through a thin barrier',
        prompt: 'Electrons with kinetic energy $0.50$ eV meet a delta barrier of strength $\\alpha = 0.40$ eV·nm. What fraction gets through? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.3225, tol: 0.01,
        hints: ['First find the scale $|E_b| = mc^2\\alpha^2/2(\\hbar c)^2$. You should get about $1.05$ eV.', 'Then $T = E/(E + |E_b|)$.'],
        solution: '$|E_b| = (511{,}000)(0.40)^2/(2 \\times 197.3^2)$ eV $= 81{,}760/77{,}855$ eV $= 1.050$ eV. Then $T = 0.50/(0.50 + 1.050) = 0.323$. About a third get through; the electrons have less than half the scale energy, so reflection wins.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'From one energy to another',
        prompt: 'A thin barrier, well described as a delta function, transmits 40 percent of electrons at $0.30$ eV. What fraction does it transmit at $1.2$ eV?',
        answer: 0.7273, tol: 0.01,
        hints: ['Use $T = E/(E + |E_b|)$ at $0.30$ eV to find $|E_b|$.', 'From $0.40 = 0.30/(0.30 + |E_b|)$, $|E_b| = 0.45$ eV.'],
        solution: 'From $0.40 = 0.30/(0.30 + |E_b|)$, $0.30 + |E_b| = 0.75$, so $|E_b| = 0.45$ eV. At $1.2$ eV, $T = 1.2/(1.2 + 0.45) = 0.727$. One measurement fixes the strength of the spike, and with it the transmission at every energy.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'The phase of the transmitted wave',
        prompt: 'For the delta well, $F/A = 1/(1 - i\\beta)$. Write $F/A = |F/A|\\,e^{i\\delta}$. Find the phase $\\delta$. Enter it in terms of `beta`.',
        answer: 'atan(beta)', vars: { beta: [0.1, 3] }, placeholder: 'atan(...)',
        hints: ['Multiply the top and bottom by the conjugate $1 + i\\beta$.', 'You should get $F/A = (1 + i\\beta)/(1 + \\beta^2)$. Its real part is positive, so the angle is the arctangent of imaginary over real.'],
        solution: '$\\dfrac{1}{1 - i\\beta} = \\dfrac{1 + i\\beta}{(1 - i\\beta)(1 + i\\beta)} = \\dfrac{1 + i\\beta}{1 + \\beta^2}$. The real part $1/(1 + \\beta^2)$ is positive and the imaginary part is $\\beta/(1 + \\beta^2)$, so $\\delta = \\arctan\\beta$. For the barrier, $\\beta \\to -\\beta$ gives $\\delta = -\\arctan\\beta$: equal and opposite phases, with the same $|F/A|$.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Averaging over a packet',
        prompt: 'Write $\\kappa_0 = m\\alpha/\\hbar^2$ for a delta barrier. A beam contains equal numbers of particles with $k = \\kappa_0$ and with $k = 3\\kappa_0$. What fraction of the whole beam is transmitted?',
        answer: 0.7, tol: 0.01,
        hints: ['$\\beta = \\kappa_0/k$, so $\\beta = 1$ for the first group and $\\beta = 1/3$ for the second.', 'Average the two values of $T = 1/(1 + \\beta^2)$ with equal weights.'],
        solution: 'For $k = \\kappa_0$, $\\beta = 1$ and $T = 1/2$. For $k = 3\\kappa_0$, $\\beta = 1/3$ and $T = 1/(1 + 1/9) = 0.9$. With equal weights the beam transmits $(0.5 + 0.9)/2 = 0.70$. Particles all at the average wave number $2\\kappa_0$ would transmit $1/(1 + 1/4) = 0.80$ instead: the transmitted fraction is the average of $T$, not $T$ at the average.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Moving the spike',
        prompt: 'Move the delta well to $x = a$, so $V = -\\alpha\\,\\delta(x - a)$. Repeat the matching at $x = a$ and show that $|F/A|$ and $|B/A|$ are unchanged, while $B/A$ picks up the factor $e^{2ika}$. Explain the factor physically.',
        hints: ['Continuity at $a$: $Ae^{ika} + Be^{-ika} = Fe^{ika}$. Define $\\tilde B = Be^{-2ika}$ and compare with the original equations.', 'The jump condition at $a$ involves $\\psi(a) = Fe^{ika}$. Divide both conditions by $e^{ika}$.'],
        solution: 'At $x = a$, continuity gives $Ae^{ika} + Be^{-ika} = Fe^{ika}$, and the jump condition gives $ik(Fe^{ika} - Ae^{ika} + Be^{-ika}) = -\\tfrac{2m\\alpha}{\\hbar^2}Fe^{ika}$. Divide both by $e^{ika}$ and write $\\tilde B = Be^{-2ika}$: the equations become $A + \\tilde B = F$ and $ik(F - A + \\tilde B) = -\\tfrac{2m\\alpha}{\\hbar^2}F$, exactly those for a spike at the origin. So $F = A/(1 - i\\beta)$ as before, and $\\tilde B = i\\beta A/(1 - i\\beta)$, which means $B = e^{2ika}\\,i\\beta A/(1 - i\\beta)$. The sizes, and so $R$ and $T$, are unchanged, since $|e^{2ika}| = 1$. The factor is the extra phase $2ka$ of the round trip: the reflected wave travels the distance $a$ out to the spike and $a$ back.'
      }
    ],
    keyIdeas: [
      'A scattering state is built from plane waves: incident and reflected on one side, transmitted on the other. Probability currents give $R = |B|^2/|A|^2$ and $T = |F|^2/|A|^2$ when $k$ is the same on both sides.',
      'At a delta potential, continuity and the jump condition give two linear equations, solved by $F = A/(1 - i\\beta)$ and $B = i\\beta A/(1 - i\\beta)$ with $\\beta = m\\alpha/\\hbar^2k$.',
      '$T = 1/(1 + \\beta^2) = E/(E + |E_b|)$ and $R + T = 1$. A well and a barrier of equal strength transmit identically; only the phase of $F$ differs.',
      'A wave packet splits into reflected and transmitted packets, with probabilities equal to $T$ averaged over its momenta.'
    ],
    equations: [
      { label: 'Reflection and transmission', tex: 'R = \\frac{|B|^2}{|A|^2}, \\quad T = \\frac{|F|^2}{|A|^2}' },
      { label: 'Delta amplitudes', tex: 'F = \\frac{A}{1 - i\\beta}, \\quad \\beta = \\frac{m\\alpha}{\\hbar^2k}' },
      { label: 'Delta transmission', tex: 'T = \\frac{1}{1 + \\beta^2} = \\frac{E}{E + |E_b|}' },
      { label: 'Conservation of probability', tex: 'R + T = 1' }
    ],
    terms: [
      { term: 'Incident, reflected, and transmitted waves', def: 'The plane waves of a scattering state: $Ae^{ikx}$ arriving, $Be^{-ikx}$ bouncing back, and $Fe^{ikx}$ passing through.' },
      { term: 'Reflection coefficient', def: 'The probability $R$ that an incident particle is turned back: the reflected current divided by the incident current.' },
      { term: 'Transmission coefficient', def: 'The probability $T$ that an incident particle continues past the potential: the transmitted current divided by the incident current.' },
      { term: 'Probability current', def: 'The flow of probability, $J = \\tfrac{\\hbar}{m}\\operatorname{Im}(\\psi^*\\psi\')$; for a plane wave $Ce^{ikx}$ it is $\\tfrac{\\hbar k}{m}|C|^2$.' }
    ],
    further: ['The next lesson, 2.16, solves the finite square well, whose walls let the wave function leak out.', 'Lesson 7.1 generalizes reflection and transmission to scattering in three dimensions, where they become cross sections.']
  });

  // ---------------------------------------------------------------- 2.16 helpers
  // Bound states of a finite well from the graphical equations, with x in units of the width a (well at |x| < 1/2)
  // and energies in units of the depth V0: z = ℓa/2, q = κa/2, E/V0 = −(1 − z²/z0²).
  function fwLevels(z0) {
    const out = [], f = z => Math.sqrt(Math.max(0, (z0 / z) * (z0 / z) - 1));
    for (let k = 0; k * PI / 2 < z0; k++) {
      const even = k % 2 === 0, g = z => (even ? Math.tan(z) : -1 / Math.tan(z)) - f(z);
      let a = k * PI / 2 + 1e-12, b = Math.min(z0, (k + 1) * PI / 2) - 1e-12;
      for (let it = 0; it < 90; it++) { const m = 0.5 * (a + b); if (g(m) < 0) a = m; else b = m; }
      const z = 0.5 * (a + b);
      out.push({ n: k + 1, z: z, even: even, q: Math.sqrt(Math.max(0, z0 * z0 - z * z)), E: -(1 - (z * z) / (z0 * z0)) });
    }
    return out;
  }
  function fwPsi(lv, X) {
    const ax = Math.abs(X);
    if (ax <= 0.5) return lv.even ? Math.cos(2 * lv.z * X) : Math.sin(2 * lv.z * X);
    const edge = lv.even ? Math.cos(lv.z) : Math.sin(lv.z) * Math.sign(X);
    return edge * Math.exp(-2 * lv.q * (ax - 0.5));
  }

  // ======================================================================= 2.16
  QM.lesson({
    id: 'q2l16',
    title: 'The finite square well',
    hook: 'A finite well always holds at least one bound state, its walls leak, and a picture solves an equation that has no formula.',
    objectives: [
      'Write the even and odd bound states of a finite square well, oscillating inside and decaying outside, and match $\\psi$ and $\\psi\'$ at the wall.',
      'Reduce the matching to $\\tan z = \\sqrt{z_0^2/z^2 - 1}$ (even) or $-\\cot z = \\sqrt{z_0^2/z^2 - 1}$ (odd), solve it graphically, and count the states, $N = \\lceil 2z_0/\\pi\\rceil$.',
      'Recover the infinite well as the deep limit and the delta well as the shallow, narrow limit.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.16', title: 'The finite square well', sub: 'Leaky walls, a guaranteed bound state, and a picture that solves an equation' },
        say: ['Real walls are never infinitely high. In this lesson the square well gets a finite depth.', 'Two things change. The wave function leaks into the walls, and the energies come from an equation with no formula for its solutions, so we solve it with a picture.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The finite well: allowed inside, forbidden outside', 'The solutions in each region', 'Matching at the wall, for the even states', 'A graphical solution, and counting the states', 'Odd states, and the deep and shallow limits'] },
        say: ['Here is the plan.', 'First, the well, and where a bound particle could be classically.', 'Then the solutions inside and outside the well, from Part One.', 'Next we join them at the wall, slowly, for the even states.', 'The result is an equation that a picture solves, and the same picture counts the states.', 'Finally, the odd states, and what happens when the well is very deep or very shallow.'],
        hold: 1
      },
      {
        section: 'The well',
        show: {
          type: 'canvas', title: 'A wave inside, a decay outside',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 165, 980, 400, [-1.6, 1.6], [-1.12, 0.32]);
            const z0 = s.cue >= 2 ? 5 - 3.3 * g.U.easeInOut((s.T - s.cues[2]) / 5.5) : 5;
            const lv = fwLevels(z0)[0];
            const xs = [], Vs = [];
            for (let i = 0; i <= 400; i++) { const X = -1.6 + 3.2 * i / 400; xs.push(X); Vs.push(Math.abs(X) < 0.5 ? -1 : 0); }
            g.potential(F, xs, Vs, { alpha: 0.55 });
            // cue 0: the well and the energy level; cue 1: the inside (first sentence), then the outside (second sentence)
            const aE = g.alpha(s, 0, 0.6), a0 = g.alpha(s, 1, 0.6), A = 0.3;
            const a1 = s.cue > 1 ? 1 : s.cue === 1 ? g.clamp((s.cueP - 0.55) / 0.12, 0, 1) : 0;
            g.hline(F, lv.E, { color: c.purple, width: 1.5, x0: -0.5, x1: 0.5, alpha: 0.6 * aE });
            g.fn(F, X => lv.E + A * fwPsi(lv, X), { from: -0.5, to: 0.5, color: c.purple, width: 3, alpha: a0 });
            [[-1.6, -0.5], [0.5, 1.6]].forEach(([u, v]) => g.fn(F, X => lv.E + A * fwPsi(lv, X), { from: u, to: v, color: c.teal, width: 3, alpha: a1 }));
            g.tex('in', '\\text{allowed: oscillates}', F.X(0), F.Y(-0.2), { size: 24, color: c.purple, alpha: a0 });
            g.tex('outL', '\\text{forbidden: decays}', F.X(-1.05), F.Y(0.16), { size: 24, color: c.teal, alpha: a1 });
            g.tex('outR', '\\text{forbidden: decays}', F.X(1.05), F.Y(0.16), { size: 24, color: c.teal, alpha: a1 });
            g.text('−a/2', F.X(-0.5), F.y + F.h + 24, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
            g.text('a/2', F.X(0.5), F.y + F.h + 24, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
            g.tex('dep', '-V_0', F.x - 14, F.Y(-1), { size: 22, color: c.fg2, anchor: 'e' });
            g.tex('top', '0', F.x - 14, F.Y(0), { size: 22, color: c.fg2, anchor: 'e' });
            if (s.cue >= 2) g.text('z₀ = ' + z0.toFixed(2) + '     E = ' + lv.E.toFixed(2) + ' V₀     decay length 1/κ = ' + (1 / (2 * lv.q)).toFixed(2) + ' a', 640, 636, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: g.alpha(s, 2) });
          }
        },
        say: ['Take a well of width a and depth V zero, centered on the origin: V is minus V zero inside, and zero outside. Look for a bound state, with energy between minus V zero and zero.', 'Inside, the energy is above the potential, so a classical particle is allowed there, and psi oscillates. Outside, the energy is below the potential, a forbidden region, so psi decays.', 'Make the well shallower or narrower, and the decay slows. The wave function reaches farther into the walls, and the energy creeps up toward the top.']
      },
      {
        section: 'Solving each region',
        show: {
          type: 'eq', title: 'Two regions, two kinds of solution', size: 'sm',
          lines: [
            { tex: '\\psi\'\' = -\\ell^2\\psi, \\qquad \\ell = \\frac{\\sqrt{2m(E + V_0)}}{\\hbar}', note: 'inside, $|x| < a/2$ (recall Lesson M4.2)', at: 1 },
            { tex: '\\psi = \\cos\\ell x \\quad \\text{or} \\quad \\psi = \\sin\\ell x', note: 'even or odd', at: 2 },
            { tex: '\\psi\'\' = \\kappa^2\\psi, \\qquad \\kappa = \\frac{\\sqrt{-2mE}}{\\hbar}', note: 'outside (recall Lesson M4.3)', at: 3 },
            { tex: '\\psi = A\\,e^{-\\kappa|x|}', note: 'keep only the decaying solution', at: 4 }
          ]
        },
        say: ['Now the algebra, one region at a time.', 'Inside the well, E plus V zero is positive, and the equation is psi double prime equals minus ell squared psi, with ell built from E plus V zero. Recall from Lesson M4.2 that its solutions are cosines and sines.', 'The well is symmetric about its middle, so its states can be chosen even or odd. Even states use the cosine, and odd states the sine.', 'Outside, E is negative, and psi double prime equals kappa squared psi. Recall from Lesson M4.3 that its solutions are a growing and a decaying exponential.', 'Normalizability throws out the growing ones. So outside, psi is A e to the minus kappa times the absolute value of x.']
      },
      {
        show: {
          type: 'eq', title: 'A fixed budget',
          lines: [
            { tex: '\\ell^2 = \\frac{2m(E + V_0)}{\\hbar^2}, \\qquad \\kappa^2 = \\frac{-2mE}{\\hbar^2}', note: 'square the two definitions', at: 1 },
            { tex: '\\ell^2 + \\kappa^2 = \\frac{2mV_0}{\\hbar^2}', note: 'add them: the energy cancels', at: 2, box: true }
          ]
        },
        say: ['The two wave numbers are not independent.', 'Square their definitions. Ell squared is two m times E plus V zero, over h-bar squared, and kappa squared is minus two m E, over h-bar squared.', 'Add them, and the energy cancels. Ell squared plus kappa squared is two m V zero over h-bar squared, fixed by the well alone.', 'In words: a state that wiggles faster inside must decay more slowly outside. Raising the energy trades decay for wiggle.'],
        hold: 1
      },
      {
        section: 'Matching at the wall',
        show: {
          type: 'eq', title: 'Joining the pieces at the wall',
          lines: [
            { tex: '\\cos\\frac{\\ell a}{2} = A\\,e^{-\\kappa a/2}', note: '$\\psi$ continuous at $x = a/2$', at: 1 },
            { tex: '-\\ell\\sin\\frac{\\ell a}{2} = -\\kappa A\\,e^{-\\kappa a/2}', note: '$\\psi\'$ continuous at $x = a/2$', at: 2 },
            { tex: '\\ell\\tan\\frac{\\ell a}{2} = \\kappa', note: 'divide the second by the first: $A$ cancels', at: 3, box: true }
          ]
        },
        say: ['Now join the pieces at the right wall, x equals a over two, for an even state. The left wall gives the same conditions, by symmetry.', 'Psi must be continuous there: the cosine inside equals A e to the minus kappa a over two outside.', 'Psi prime must be continuous too, because the potential jumps by a finite amount, not by a delta function. So minus ell sine equals minus kappa times A e to the minus kappa a over two.', 'Divide the second equation by the first. The unknown A cancels, and what remains is ell times the tangent of ell a over two, equals kappa.', 'In words: the slope of psi divided by its value must agree on the two sides of the wall. That single condition picks out the energies.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'One number for the well', size: 'sm',
          lines: [
            { tex: 'z \\equiv \\frac{\\ell a}{2}, \\qquad z_0 \\equiv \\frac{a}{2\\hbar}\\sqrt{2mV_0}', note: '$z$ measures the energy; $z_0$ measures the well', at: 1 },
            { tex: '\\frac{\\kappa a}{2} = \\sqrt{z_0^2 - z^2}', note: 'multiply $\\ell^2 + \\kappa^2 = 2mV_0/\\hbar^2$ by $a^2/4$', at: 2 },
            { tex: 'z\\tan z = \\sqrt{z_0^2 - z^2}', note: 'multiply the matching condition by $a/2$', at: 3 },
            { tex: '\\tan z = \\sqrt{\\frac{z_0^2}{z^2} - 1}', note: 'divide by $z$: the even states', at: 4, box: true },
            { tex: 'E = -V_0\\Big(1 - \\frac{z^2}{z_0^2}\\Big)', note: 'the energy, once $z$ is known', at: 5 }
          ]
        },
        say: ['Now clean this up with dimensionless numbers.', 'Call z equal to ell a over two; it measures the energy. And define z zero as a over two h-bar, times the square root of two m V zero. It measures the well, combining its depth and its width.', 'Multiply the budget, ell squared plus kappa squared, by a squared over four. It says kappa a over two is the square root of z zero squared minus z squared.', 'Multiply the matching condition by a over two. It becomes z tan z equals that same square root.', 'Divide by z. The even states are the solutions of tan z equals the square root of z zero squared over z squared, minus one.', 'Once z is known, the energy follows: E equals minus V zero, times one minus z squared over z zero squared.']
      },
      {
        section: 'The graphical solution',
        show: {
          type: 'sim', title: 'The graphical solution', sim: 'finiteWell',
          // the well starts deepening on "Now let the well get deeper", the last sentence of cue 1
          config: { z0: 1.2, drive: (T, s) => { const c1 = s.cues[1] || 9, c2 = s.cues[2] || 18; return { z0: 1.2 + 5.8 * QM.u.smooth(c1 + 0.75 * (c2 - c1), c2 + 6, T) }; } }
        },
        say: ['No formula solves this equation, but a picture does. The purple branches are tan z. The gold curve is the right side: it starts high and falls to zero at z equals z zero.', 'Each crossing is a bound state, drawn on the right at its energy. The teal branches belong to the odd states, which we meet shortly. Now let the well get deeper.', 'Each time z zero passes a multiple of pi over two, the gold curve reaches one more branch, and a new bound state appears at the top of the well.'],
        ask: { q: 'Make a well very shallow and narrow, so that $z_0$ is tiny. How many bound states does it hold?', choices: ['None', 'Exactly one', 'One even and one odd', 'It depends on the mass of the particle'], answer: 1, explain: 'The first purple branch, $\\tan z$, starts at zero and rises, while the gold curve starts infinitely high and falls to zero at $z_0$. They must cross once, however small $z_0$ is. A one-dimensional well of any depth binds at least one state.' }
      },
      {
        show: {
          type: 'eq', title: 'Counting the states',
          lines: [
            { tex: 'N = \\Big\\lceil\\frac{2z_0}{\\pi}\\Big\\rceil', note: 'two $z_0$ over $\\pi$, rounded up', at: 1, box: true },
            { tex: 'z_0 = 3.0: \\quad \\frac{2z_0}{\\pi} = 1.91 \\quad\\Longrightarrow\\quad N = 2', note: 'one even state and one odd state', at: 2 }
          ]
        },
        say: ['So counting the states is easy.', 'Branches begin at every multiple of pi over two, alternating even and odd, and the gold curve meets every branch that begins below z zero. So the number of bound states is two z zero over pi, rounded up.', 'For example, a well with z zero equal to three has two z zero over pi equal to one point nine one. It holds two bound states, one even and one odd.']
      },
      {
        section: 'Odd states and limits',
        show: {
          type: 'eq', title: 'The odd states', size: 'sm',
          lines: [
            { tex: '\\psi = \\sin\\ell x \\;\\;\\text{inside}, \\qquad \\psi = \\pm A\\,e^{-\\kappa|x|} \\;\\;\\text{outside}', note: 'opposite signs on the two sides', at: 1 },
            { tex: '\\ell\\cot\\frac{\\ell a}{2} = -\\kappa', note: 'slope divided by value at $x = a/2$', at: 2 },
            { tex: '-\\cot z = \\sqrt{\\frac{z_0^2}{z^2} - 1}', note: 'the teal branches', at: 3, box: true },
            { tex: 'z_0 > \\frac{\\pi}{2}', note: 'needed for the first odd state', at: 4 }
          ]
        },
        say: ['The odd states work the same way.', 'Inside, psi is a sine. Outside, it decays, with opposite signs on the two sides.', 'At the wall the value is the sine of ell a over two, and the slope is ell times the cosine. Dividing slope by value and matching to minus kappa gives ell cotangent of ell a over two equals minus kappa.', 'In the dimensionless numbers, minus the cotangent of z equals the same square root. These are the teal branches.', 'The first teal branch starts at pi over two, so an odd state needs z zero greater than pi over two. A shallower well holds only its even ground state.']
      },
      {
        show: {
          type: 'canvas', title: 'A deep well approaches the infinite well',
          draw(g, s) {
            const c = g.c;
            let z0 = 3;
            if (s.cue >= 1) z0 = 3 + 11 * g.U.easeInOut((s.T - s.cues[1]) / 9);
            const lv = fwLevels(z0), top = (2 * z0 / PI) * (2 * z0 / PI);
            const F = g.frame(330, 160, 620, 390, [0, 1], [0, 27]);
            g.grid(F, { yticks: [0, 1, 4, 9, 16, 25], xticks: false });
            g.md('ax', '$(E + V_0)/E_1^{\\infty}$', F.x - 12, F.y - 26, { size: 22, color: c.fg2, anchor: 'w' });
            for (let n = 1; n <= 5; n++) g.hline(F, n * n, { color: c.fg3, width: 2, x0: 0.58, x1: 0.95 });
            lv.forEach(L => { const y = (2 * L.z / PI) * (2 * L.z / PI); if (y < 27) g.hline(F, y, { color: L.even ? c.purple : c.teal, width: 3, x0: 0.05, x1: 0.42 }); });
            // the top of the well is drawn in coral, not gold: the narration's "gold curve" is the graph of beat 7
            if (top < 27) g.hline(F, top, { color: c.coral, width: 1.5, x0: 0.02, x1: 0.45 });
            g.md('lf', 'finite well', F.X(0.235), F.y + F.h + 26, { size: 22, color: c.fg });
            g.md('li', 'infinite well, $n^2$', F.X(0.765), F.y + F.h + 26, { size: 22, color: c.fg3 });
            g.text('z₀ = ' + z0.toFixed(1) + (top < 27 ? '     coral: top of the well' : ''), F.x + F.w, F.y - 26, { font: 'mono', size: 19, color: c.fg2, align: 'right' });
            g.tex('lim', 'z_n \\to \\dfrac{n\\pi}{2} \\quad\\Longrightarrow\\quad E_n + V_0 \\to \\dfrac{n^2\\pi^2\\hbar^2}{2ma^2} = n^2E_1^{\\infty}', 640, 628, { size: 26, color: c.fg, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Now the limits. Make the well very deep, so that z zero is large. The gold curve then sits high above the axis and crosses each branch near its top, close to z equals n pi over two.', 'Then ell is n pi over a, and the energy measured from the bottom is n squared pi squared h-bar squared over two m a squared: the infinite well of Lesson 2.4.', 'The finite levels approach those values from below, as the ladder shows. Leaky walls give the particle a little more room, and more room means lower energy.']
      },
      {
        show: {
          type: 'eq', title: 'A shallow, narrow well becomes a delta well', size: 'sm',
          lines: [
            { tex: 'z_0 \\ll 1', note: 'one even state, with $z < z_0$', at: 0 },
            { tex: '\\tan z \\approx z \\quad\\Longrightarrow\\quad z^2 \\approx \\sqrt{z_0^2 - z^2} = \\frac{\\kappa a}{2}', note: 'small angles, in $z\\tan z = \\sqrt{z_0^2 - z^2}$', at: 1 },
            { tex: '\\frac{\\kappa a}{2} \\approx z_0^2 \\quad\\Longrightarrow\\quad \\kappa \\approx \\frac{2z_0^2}{a} = \\frac{m\\,(V_0a)}{\\hbar^2}', note: 'the root is tiny, so $z \\approx z_0$', at: 2 },
            { tex: 'E \\approx -\\frac{m\\,(V_0a)^2}{2\\hbar^2}', note: 'the delta well of Lesson 2.14, with $\\alpha = V_0a$', at: 3, box: true }
          ]
        },
        say: ['Now the opposite limit: a well so shallow and narrow that z zero is much less than one. It holds a single even state, with z smaller still.', 'For small angles the tangent of z is about z. So the matching condition, z tan z equals the square root, becomes z squared equals kappa a over two.', 'That square root is then tiny, so z is very nearly z zero. Replacing z squared by z zero squared, kappa comes out as m times V zero a, over h-bar squared.', 'That is the delta well of Lesson 2.14, with strength alpha equal to the area of the well, V zero times a. In words: a well too narrow to resolve acts like a spike.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Inside, $\\psi$ oscillates with $\\ell$; outside, it decays with $\\kappa$; and $\\ell^2 + \\kappa^2 = 2mV_0/\\hbar^2$.',
            'Matching $\\psi\'/\\psi$ at the wall gives $\\tan z = \\sqrt{z_0^2/z^2 - 1}$ for even states and $-\\cot z$ for odd ones.',
            'There are $\\lceil 2z_0/\\pi\\rceil$ bound states, never fewer than one.',
            'Deep wells approach the infinite well from below; shallow, narrow ones become delta wells with $\\alpha = V_0a$.'
          ]
        },
        say: ['To recap.', 'Inside the well psi oscillates, outside it decays, and the squares of the two wave numbers add up to a constant set by the well.', 'Matching the ratio of slope to value at the wall gives an equation solved by a picture: tangent for even states, minus cotangent for odd ones.', 'The number of bound states is two z zero over pi, rounded up, and never fewer than one.', 'Deep wells approach the infinite well from below, and shallow, narrow ones become delta wells. Next, we turn the well upside down, and let particles tunnel through.']
      }
    ],
    explore: [
      {
        sim: 'finiteWell', title: 'Finite well: the graphical solution',
        config: { z0: 4 },
        intro: 'The left panel solves the matching conditions graphically: purple branches are $\\tan z$ (even states), teal branches $-\\cot z$ (odd states), and the gold curve is $\\sqrt{z_0^2/z^2 - 1}$. The right panel draws each bound state at its energy, with $x$ in units of the width $a$ and energies in units of the depth $V_0$. One number controls everything: $z_0 = \\tfrac{a}{2\\hbar}\\sqrt{2mV_0}$.',
        tasks: [
          'Predict the number of bound states at $z_0 = 1.2$, $2.5$, and $5.0$ from $\\lceil 2z_0/\\pi\\rceil$. Then check each one with the slider.',
          'Find the value of $z_0$ at which a third state first appears. How deep is the well then, in units of $E_1^{\\infty} = \\pi^2\\hbar^2/2ma^2$? Read $V_0/E_1^{\\infty}$ and compare with the rule $(N - 1)^2$.',
          'Turn on the infinite-well levels and raise $z_0$ to 10. Is every finite-well level lower than its partner? Which levels sit closest to their partners, and why?',
          'Lower $z_0$ to $0.3$. Compare the readout $E_1/V_0$ with the delta-well estimate $-z_0^2$, and explain where that estimate comes from.'
        ]
      }
    ],
    examples: [
      {
        title: 'Three states in a 3 nm well',
        prompt: 'An electron is held in a finite well $3.0$ nm wide and $0.30$ eV deep. How many bound states are there, and what is the ground-state energy? Compare it with an infinite well of the same width, and find how far the ground state reaches into the walls. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        steps: [
          '**Strength of the well.** $z_0 = \\dfrac{a}{2\\hbar c}\\sqrt{2mc^2V_0} = \\dfrac{1.5}{197.3}\\sqrt{2(511{,}000)(0.30)} = 4.21$.',
          '**Count.** $2z_0/\\pi = 2.68$, so $N = 3$: two even states and one odd state.',
          '**Bracket the ground state.** It is the crossing on the first branch, $0 < z < \\pi/2$. Let $g(z) = \\tan z - \\sqrt{z_0^2/z^2 - 1}$; it is negative near $z = 0$ and positive just below $\\pi/2$.',
          '**Bisect.** $g(0.785) = -4.3$, $g(1.178) = -1.0$, $g(1.374) = +2.1$, $g(1.276) = +0.15$, $g(1.227) = -0.49$. Each value halves the bracket, and a few more halvings give $z_1 = 1.265$.',
          '**Energy.** $z_1^2/z_0^2 = 1.601/17.72 = 0.0904$, so $E_1 = -0.30\\,(1 - 0.0904)$ eV $= -0.273$ eV, or $0.027$ eV above the bottom of the well.',
          '**Compare.** A $3.0$ nm infinite well has $E_1^{\\infty} = \\pi^2(\\hbar c)^2/2mc^2a^2 = 0.042$ eV above its bottom. The finite well’s ground state is lower, because the wave function spreads into the walls.',
          '**Leakage.** Outside, $\\kappa a/2 = \\sqrt{z_0^2 - z_1^2} = 4.01$, so $1/\\kappa = a/(2 \\times 4.01) = 0.37$ nm: the state reaches about a third of a nanometer into each wall.'
        ],
        takeaway: 'Compute $z_0$ first. It fixes the number of states, and each energy then comes from one root of the matching equation, found by bisection or from the graph.'
      },
      {
        title: 'Designing a well with exactly three states',
        prompt: 'An engineer wants a well $4.0$ nm wide that holds exactly three bound states for an electron. What range of depths $V_0$ works? Describe the third state when the depth is just above the bottom of that range. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        steps: [
          '**Read the count off the graph.** Branches begin at $z = 0, \\tfrac{\\pi}{2}, \\pi, \\tfrac{3\\pi}{2}, \\ldots$, and the gold curve crosses every branch that begins below $z_0$. Exactly three crossings means the branch that begins at $\\pi$ is reached and the one at $\\tfrac{3\\pi}{2}$ is not: $\\pi < z_0 \\le \\tfrac{3\\pi}{2}$.',
          '**Turn $z_0$ into a depth.** Squaring $z_0 = \\tfrac{a}{2\\hbar}\\sqrt{2mV_0}$ gives $z_0^2 = \\dfrac{ma^2V_0}{2\\hbar^2}$, so $V_0 = \\dfrac{2\\hbar^2z_0^2}{ma^2} = \\Big(\\dfrac{2z_0}{\\pi}\\Big)^2\\dfrac{\\pi^2\\hbar^2}{2ma^2} = \\Big(\\dfrac{2z_0}{\\pi}\\Big)^2E_1^{\\infty}$, where $E_1^{\\infty}$ is the ground energy of an infinite well of the same width.',
          '**The range in units of $E_1^{\\infty}$.** $\\pi < z_0 \\le \\tfrac{3\\pi}{2}$ means $2 < \\tfrac{2z_0}{\\pi} \\le 3$, so $4E_1^{\\infty} < V_0 \\le 9E_1^{\\infty}$.',
          '**Numbers.** $E_1^{\\infty} = \\dfrac{\\pi^2(\\hbar c)^2}{2mc^2a^2} = \\dfrac{\\pi^2(197.3)^2}{2(511{,}000)(4.0)^2}$ eV $= 0.0235$ eV, so the depth must lie between $0.094$ eV and $0.211$ eV.',
          '**The third state at threshold.** Just above $V_0 = 4E_1^{\\infty}$, $z_0$ is just above $\\pi$, and the third crossing is squeezed between $z = \\pi$, where its branch begins, and $z = z_0$. So $z \\approx z_0$, and $E = -V_0(1 - z^2/z_0^2)$ is barely below zero.',
          '**How barely.** At $V_0 = 0.095$ eV, $z_0 = 3.1586$ and the crossing is at $z = 3.1581$. Then $E = -0.026$ meV, and $\\kappa a/2 = \\sqrt{z_0^2 - z^2} = 0.052$ gives $1/\\kappa = 38$ nm: the new state reaches about ten well widths into each wall. Its branch is a purple $\\tan z$ branch, so it is an even state.',
          '**The general rule.** The $N$th state appears when $z_0$ passes $(N - 1)\\tfrac{\\pi}{2}$, that is, when $V_0$ passes $(N - 1)^2E_1^{\\infty}$.'
        ],
        takeaway: 'New bound states are born at the top of the well, barely bound and spread far into the walls, each time the depth passes $(N - 1)^2E_1^{\\infty}$. A well with exactly $N$ states has a depth between $(N - 1)^2E_1^{\\infty}$ and $N^2E_1^{\\infty}$.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Counting states',
        prompt: 'An electron is held in a finite well $1.5$ nm wide and $0.40$ eV deep. How many bound states does the well have? Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 2, tolAbs: 0.01,
        hints: ['Compute $z_0 = \\dfrac{a}{2\\hbar c}\\sqrt{2mc^2V_0}$, then $N = \\lceil 2z_0/\\pi\\rceil$.'],
        solution: '$z_0 = \\dfrac{0.75}{197.3}\\sqrt{2(511{,}000)(0.40)} = \\dfrac{0.75 \\times 639.4}{197.3} = 2.43$. Then $2z_0/\\pi = 1.55$, which rounds up to $N = 2$: one even state and one odd state.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'From the strength',
        prompt: 'A finite well has $z_0 = 5.5$. How many bound states does it hold?',
        answer: 4, tolAbs: 0.01,
        hints: ['$N = \\lceil 2z_0/\\pi\\rceil$.'],
        solution: '$2z_0/\\pi = 11/\\pi = 3.50$, which rounds up to $4$: two even and two odd states. A fifth would need $z_0 > 2\\pi = 6.28$.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'What helps most',
        prompt: 'You want a finite well to hold more bound states. Which single change raises $z_0 = \\tfrac{a}{2\\hbar}\\sqrt{2mV_0}$ the most?',
        choices: ['Double the width $a$', 'Double the depth $V_0$', 'Halve the mass of the particle', 'Double the energy of the particle'],
        answer: 0,
        why: ['Right: $z_0$ is proportional to $a$, so it doubles.', '$z_0 \\propto \\sqrt{V_0}$, so it grows by only $\\sqrt2$.', '$z_0 \\propto \\sqrt m$, so halving the mass lowers $z_0$.', 'The energy is what we solve for; it is not a property of the well.'],
        hints: ['Look at how $z_0$ depends on each quantity.'],
        solution: '$z_0 \\propto a\\sqrt{mV_0}$. Doubling $a$ doubles $z_0$; doubling $V_0$ multiplies it by $\\sqrt2 \\approx 1.41$; halving $m$ divides it by $\\sqrt2$. The width wins because it enters to the first power.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'Reading the graph',
        prompt: 'For a well with $z_0 = 3.0$, the graphical solution shows the first crossing at $z = 1.170$. What is the ground-state energy as a fraction of the depth, $E_1/V_0$?',
        answer: -0.8479, tol: 0.01,
        hints: ['$E = -V_0\\big(1 - z^2/z_0^2\\big)$.'],
        solution: '$z^2/z_0^2 = 1.369/9.0 = 0.152$, so $E_1/V_0 = -(1 - 0.152) = -0.848$. The ground state sits $15$ percent of the depth above the bottom.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A shallow, narrow well',
        prompt: 'An electron is bound in a well $0.10$ nm wide and $1.0$ eV deep. Use the shallow-well limit to estimate its binding energy $|E_1|$, in eV. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.06564, tol: 0.02, units: 'eV',
        hints: ['In the shallow limit the well acts like a delta well with $\\alpha = V_0a$.', '$|E| = m\\alpha^2/2\\hbar^2 = mc^2\\alpha^2/2(\\hbar c)^2$.'],
        solution: '$\\alpha = V_0a = 0.10$ eV·nm, so $|E_1| = (511{,}000)(0.10)^2/(2 \\times 197.3^2)$ eV $= 0.066$ eV. Check: $z_0 = \\tfrac{0.05}{197.3}\\sqrt{2(511{,}000)(1.0)} = 0.26$, much less than one, so the limit applies. The exact value, from the graph, is $0.060$ eV, within about 9 percent.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Into the wall',
        prompt: 'For the ground state of the $z_0 = 3.0$ well of Problem 4, with $z_1 = 1.170$, find the penetration depth $1/\\kappa$ in units of the width $a$.',
        answer: 0.181, tol: 0.02,
        hints: ['$\\kappa a/2 = \\sqrt{z_0^2 - z_1^2}$.'],
        solution: '$\\kappa a/2 = \\sqrt{9.0 - 1.369} = 2.762$, so $1/\\kappa = a/(2 \\times 2.762) = 0.181\\,a$. The amplitude falls by a factor of $e$ within a fifth of the width outside each wall.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A neutron in a nucleus',
        prompt: 'As a one-dimensional model of a neutron in a nucleus, take a square well $6.0$ fm wide and $40$ MeV deep. Find the ground-state energy, in MeV. Use $\\hbar c = 197.3$ MeV·fm and $m_nc^2 = 939.6$ MeV.',
        answer: -36.33, tol: 0.01, units: 'MeV',
        hints: ['$z_0 = \\dfrac{a}{2\\hbar c}\\sqrt{2m_nc^2V_0}$; you should get $z_0 = 4.17$.', 'Bisect $g(z) = \\tan z - \\sqrt{z_0^2/z^2 - 1}$ on $0 < z < \\pi/2$. You should find $z_1 = 1.263$. Then $E_1 = -V_0(1 - z_1^2/z_0^2)$.'],
        solution: '$z_0 = \\tfrac{3.0}{197.3}\\sqrt{2(939.6)(40)} = 0.01521 \\times 274.2 = 4.17$, so the well holds three states. Bisection on the first branch gives $z_1 = 1.263$. Then $E_1 = -40\\big(1 - 1.595/17.38\\big)$ MeV $= -40(0.908)$ MeV $= -36.3$ MeV. The neutron sits only about $3.7$ MeV above the bottom, lower than the $5.7$ MeV an infinite well of the same width would give, because it leaks into the walls.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Walls a little farther apart',
        prompt: 'For a deep well ($z_0 \\gg 1$) and its lowest levels ($z \\ll z_0$), show that $z_n \\approx \\dfrac{n\\pi}{2}\\cdot\\dfrac{z_0}{z_0 + 1}$. Interpret the result as an infinite well of a slightly larger width.',
        hints: ['Near the top of a branch, write $z = \\tfrac{n\\pi}{2} - \\epsilon$. Then $\\tan z$ (or $-\\cot z$) is about $1/\\epsilon$.', 'For $z \\ll z_0$, $\\sqrt{z_0^2/z^2 - 1} \\approx z_0/z$. Set $1/\\epsilon = z_0/z$ and solve for $z$.', 'For the interpretation, compare $a(1 + 1/z_0)$ with $a + 2/\\kappa$, using $\\kappa a/2 \\approx z_0$.'],
        solution: 'Near the top of branch $n$, $z = n\\pi/2 - \\epsilon$ with $\\epsilon$ small, and both $\\tan z$ (odd $n$) and $-\\cot z$ (even $n$) are about $1/\\epsilon$. For $z \\ll z_0$ the right side is about $z_0/z$. So $\\epsilon = z/z_0$, and $z = n\\pi/2 - z/z_0$, which gives $z(1 + 1/z_0) = n\\pi/2$, or $z_n = \\tfrac{n\\pi}{2}\\cdot\\tfrac{z_0}{z_0 + 1}$. Since $E_n + V_0 = (2z_n/\\pi)^2E_1^{\\infty}$, the levels are those of an infinite well of width $a(1 + 1/z_0)$. With $\\kappa a/2 = \\sqrt{z_0^2 - z^2} \\approx z_0$, that width is $a + 2/\\kappa$: the walls act as if each had moved out by one penetration depth. For $z_0 = 10$ the formula gives a ratio $(E_n + V_0)/n^2E_1^{\\infty} = (10/11)^2 = 0.826$, against the exact $0.826$ for the ground state.'
      }
    ],
    keyIdeas: [
      'In a finite well, $\\psi$ oscillates inside with $\\ell = \\sqrt{2m(E + V_0)}/\\hbar$ and decays outside with $\\kappa = \\sqrt{-2mE}/\\hbar$, and $\\ell^2 + \\kappa^2 = 2mV_0/\\hbar^2$.',
      'Because $V$ jumps only by a finite amount, $\\psi$ and $\\psi\'$ are both continuous at the wall. Matching their ratio gives $\\tan z = \\sqrt{z_0^2/z^2 - 1}$ for even states and $-\\cot z = \\sqrt{z_0^2/z^2 - 1}$ for odd states.',
      'A graph solves the equations, and counts the states: $N = \\lceil 2z_0/\\pi\\rceil$, never fewer than one. Each new state is born at the top of the well.',
      'Deep wells approach the infinite well from below; shallow, narrow wells approach the delta well with $\\alpha = V_0a$.'
    ],
    equations: [
      { label: 'Even states', tex: '\\tan z = \\sqrt{\\frac{z_0^2}{z^2} - 1}, \\quad z = \\frac{\\ell a}{2}, \\quad z_0 = \\frac{a}{2\\hbar}\\sqrt{2mV_0}' },
      { label: 'Odd states', tex: '-\\cot z = \\sqrt{\\frac{z_0^2}{z^2} - 1}' },
      { label: 'Energy from z', tex: 'E = -V_0\\Big(1 - \\frac{z^2}{z_0^2}\\Big)' },
      { label: 'Number of bound states', tex: 'N = \\Big\\lceil\\frac{2z_0}{\\pi}\\Big\\rceil' }
    ],
    terms: [
      { term: 'Finite square well', def: 'The potential $-V_0$ for $|x| < a/2$ and $0$ outside. It has finitely many bound states and a continuum above zero.' },
      { term: 'Transcendental equation', def: 'An equation such as $\\tan z = \\sqrt{z_0^2/z^2 - 1}$ that mixes algebraic and trigonometric functions and has no solution in closed form; it is solved graphically or numerically.' },
      { term: 'Well strength $z_0$', def: 'The dimensionless number $\\tfrac{a}{2\\hbar}\\sqrt{2mV_0}$ that combines a finite well’s width and depth and decides how many bound states it holds.' },
      { term: 'Penetration depth', def: 'The distance $1/\\kappa$ over which a bound state’s amplitude falls by a factor of $e$ inside a classically forbidden region.' }
    ],
    further: ['The next lesson, 2.17, turns the well into a barrier and asks how much of a wave gets through.', 'Lesson 2.18 finds bound states for any potential by integrating the equation numerically, the same matching idea done step by step.']
  });

  // ---------------------------------------------------------------- 2.17 helpers
  const STM = { kappa: 10.87, gap: 0.55, amp: 0.02, spacing: 0.25 };   // nm; a gap barrier 4.5 eV above the electrons
  STM.h = x => STM.amp * Math.cos(2 * PI * x / STM.spacing);           // the surface bumps over the atoms

  // ======================================================================= 2.17
  QM.lesson({
    id: 'q2l17',
    title: 'Tunneling',
    hook: 'A particle can cross a barrier that classical mechanics says it cannot climb, with a probability that is exquisitely sensitive to the barrier’s width.',
    objectives: [
      'Set up the scattering state for a rectangular barrier with $E < V_0$, and explain why both exponentials survive inside it.',
      'Use $T = \\big[1 + V_0^2\\sinh^2(\\kappa a)/4E(V_0 - E)\\big]^{-1}$ and derive its thick-barrier form $T \\approx 16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)e^{-2\\kappa a}$.',
      'Estimate tunneling probabilities and their sensitivity to width, mass, and energy, and find the energies above a barrier at which $T = 1$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.17', title: 'Tunneling', sub: 'Crossing a barrier that classical mechanics says cannot be crossed' },
        say: ['Turn the finite well upside down, and it becomes a barrier.', 'A classical particle without the energy to climb it always bounces back. A quantum particle sometimes appears on the far side. That is tunneling, behind radioactive decay and a microscope that sees single atoms.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A barrier taller than the energy', 'Three regions, and matching at both faces', 'The transmission probability, and its thick-barrier form', 'Numbers: electrons, and the tunneling microscope', 'Energy to spare: perfect transmission'] },
        say: ['Here is the plan.', 'First, a barrier taller than the particle’s energy, and what the wave does inside it.', 'Then the stationary state in three regions, matched at the two faces of the barrier.', 'That gives the transmission probability, and a simple form for thick barriers.', 'We put in numbers for electrons, and see how a tunneling microscope uses them.', 'Finally, a particle with energy to spare, which can still bounce back, except at special energies.'],
        hold: 1
      },
      {
        section: 'Through a wall',
        show: {
          type: 'canvas', title: 'Through a wall',
          draw(g, s) {
            const c = g.c, F = g.frame(120, 165, 1040, 400, [-9, 7], [-0.3, 1.55]);
            const V0 = 1, E = 0.5, a = s.cue >= 2 ? 1 + 1.5 * g.U.easeInOut((s.T - s.cues[2]) / 5) : 1;
            const xs = [], Vs = [];
            for (let i = 0; i <= 640; i++) { const x = -9 + 16 * i / 640; xs.push(x); Vs.push(x > 0 && x < a ? V0 : 0); }
            g.potential(F, xs, Vs, { alpha: 0.55 });
            g.hline(F, E, { color: c.gold, width: 1.5, alpha: 0.75 });
            g.tex('E', 'E', F.x - 14, F.Y(E), { size: 24, color: c.gold, anchor: 'e' });
            g.tex('V0', 'V_0', F.X(a / 2), F.Y(V0) - 24, { size: 24, color: c.fg2 });
            const ac = g.alpha(s, 0) * (1 - g.alpha(s, 1));
            if (ac > 0) { const u = (2.2 * s.T) % 9, xc = -9 + 2 * (4.5 - Math.abs(u - 4.5)); g.dot(F.X(Math.min(-0.15, xc)), F.Y(E), { r: 10, color: c.gold, alpha: ac }); }
            const a1 = g.alpha(s, 1, 0.6);
            if (a1 > 0) {
              const r = g.N.scatter({ Vleft: 0, steps: [{ x: 0, V: V0 }, { x: a, V: 0 }] }, E);
              const th = -E * 2.4 * s.T, cr = Math.cos(th), ci = Math.sin(th), A = 0.3, re = [], en = [];
              xs.forEach(x => { const z = r.psi(x); re.push(E + A * (z.re * cr - z.im * ci)); en.push(E + A * Math.hypot(z.re, z.im)); });
              const up = g.U.easeInOut((s.T - s.cues[1]) / 1.6);
              g.path(F, xs, en, { color: c.fg3, width: 1.5, alpha: a1, upto: up });
              g.path(F, xs, re, { color: c.purple, width: 2.5, alpha: a1, upto: up });
              g.text('κa = ' + (Math.sqrt(2 * (V0 - E)) * a).toFixed(2) + '      T = ' + r.T.toFixed(3), 640, 636, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: a1 });
            }
          }
        },
        say: ['Here is a barrier of height V zero and width a, and a particle with energy E below V zero. A classical particle reaching it would bounce straight back, every time.', 'The quantum wave does something else. Inside the barrier it decays, but it has not died out at the far side, and what survives continues as a transmitted wave.', 'Widen the barrier, and the transmitted wave shrinks quickly. Passing through a region where the particle could never be classically is called tunneling.']
      },
      {
        show: {
          type: 'eq', title: 'Three regions', size: 'sm',
          lines: [
            { tex: 'x < 0: \\quad \\psi = A\\,e^{ikx} + B\\,e^{-ikx}, \\qquad k = \\frac{\\sqrt{2mE}}{\\hbar}', note: 'incident and reflected', at: 1 },
            { tex: '0 < x < a: \\quad \\psi = C\\,e^{\\kappa x} + D\\,e^{-\\kappa x}, \\qquad \\kappa = \\frac{\\sqrt{2m(V_0 - E)}}{\\hbar}', note: 'both exponentials allowed', at: 2 },
            { tex: 'x > a: \\quad \\psi = F\\,e^{ikx}', note: 'transmitted only', at: 3 }
          ]
        },
        say: ['Here is the stationary state, region by region.', 'On the left, as for the delta function, an incident wave and a reflected wave, with k equal to root two m E, over h-bar.', 'Inside the barrier E is below V zero, so psi double prime equals kappa squared psi, with kappa built from V zero minus E. This time we keep both exponentials: the region is finite, so neither can blow up.', 'On the right, only the transmitted wave, F e to the i k x.']
      },
      {
        show: {
          type: 'eq', title: 'Four conditions, one result', size: 'sm',
          lines: [
            { tex: '\\psi \\text{ and } \\psi\' \\text{ continuous at } x = 0 \\text{ and at } x = a', note: 'four equations', at: 1 },
            { tex: 'A, B, C, D, F: \\quad \\text{solve for } B, C, D, F \\text{ in terms of } A', note: 'eliminate $C$ and $D$ first', at: 2 },
            { tex: 'T = \\frac{|F|^2}{|A|^2} = \\Big[1 + \\frac{V_0^2\\,\\sinh^2(\\kappa a)}{4E\\,(V_0 - E)}\\Big]^{-1}', note: 'for $E < V_0$', at: 3, box: true }
          ]
        },
        say: ['Now the matching: the same idea as for the delta function, with more of it.', 'Psi and psi prime must both be continuous at each face of the barrier, x equals zero and x equals a. That makes four equations.', 'They tie the five amplitudes together, so they fix B, C, D, and F in terms of A. Eliminating C and D takes a page of algebra but brings no new idea, so we go straight to the result.', 'T is one over one plus V zero squared, times the hyperbolic sine of kappa a, squared, all divided by four E times V zero minus E.']
      },
      {
        show: {
          type: 'eq', title: 'Reading the formula', size: 'sm',
          lines: [
            { tex: '\\sinh u = \\frac{e^{u} - e^{-u}}{2}', note: 'the hyperbolic sine (Lesson M4.3)', at: 1 },
            { tex: 'a \\to 0: \\quad \\sinh(\\kappa a) \\to 0, \\quad T \\to 1', note: 'no barrier, no reflection', at: 2 },
            { tex: 'a \\text{ larger}: \\quad \\sinh(\\kappa a) \\text{ grows exponentially}, \\quad T \\text{ falls}', at: 3 },
            { tex: 'T > 0 \\text{ for every finite width}', at: 4, box: true }
          ]
        },
        say: ['Read the formula piece by piece.', 'The hyperbolic sine of u is e to the u, minus e to the minus u, over two. It is zero when u is zero, and grows like half of e to the u when u is large.', 'For a barrier of zero width the hyperbolic sine vanishes, and T is one: nothing is in the way.', 'As the width grows, the hyperbolic sine grows exponentially, so T falls fast. The energy enters through kappa, and through the factor in front.', 'But T is never zero for a barrier of finite width. In words: a particle can be found beyond a wall it does not have the energy to climb.'],
        hold: 1
      },
      {
        section: 'Thick barriers',
        show: {
          type: 'eq', title: 'Thick barriers', size: 'sm',
          lines: [
            { tex: '\\kappa a \\gg 1: \\quad \\sinh(\\kappa a) \\approx \\tfrac12\\,e^{\\kappa a}', note: 'the decaying term is negligible', at: 1 },
            { tex: '\\frac{V_0^2\\sinh^2(\\kappa a)}{4E(V_0 - E)} \\approx \\frac{V_0^2\\,e^{2\\kappa a}}{16E(V_0 - E)} \\gg 1', note: 'square it', at: 2 },
            { tex: 'T \\approx \\frac{16E(V_0 - E)}{V_0^2}\\,e^{-2\\kappa a}', note: 'drop the 1, then invert', at: 3 },
            { tex: 'T \\approx 16\\,\\frac{E}{V_0}\\Big(1 - \\frac{E}{V_0}\\Big)\\,e^{-2\\kappa a}', note: 'split the prefactor', at: 4, box: true }
          ]
        },
        say: ['Most barriers that matter are thick, with kappa a much larger than one.', 'Then e to the minus kappa a is negligible beside e to the kappa a, so the hyperbolic sine is about half of e to the kappa a.', 'Square it. The second term in the bracket becomes V zero squared e to the two kappa a, over sixteen E times V zero minus E, which is huge.', 'So the one in the bracket hardly matters. Drop it, and invert: T is about sixteen E times V zero minus E, over V zero squared, times e to the minus two kappa a.', 'Splitting the prefactor, T is about sixteen, times E over V zero, times one minus E over V zero, times e to the minus two kappa a.']
      },
      {
        show: {
          type: 'eq', title: 'Everything is in the exponent',
          lines: [
            { tex: '2\\kappa a = \\frac{2a}{\\hbar}\\sqrt{2m\\,(V_0 - E)}', note: 'width, mass, and energy deficit', at: 1 },
            { tex: '16\\,\\frac{E}{V_0}\\Big(1 - \\frac{E}{V_0}\\Big) \\le 4', note: 'the prefactor is of order one', at: 2 },
            { tex: 'a \\to 2a: \\quad e^{-2\\kappa a} \\to \\big(e^{-2\\kappa a}\\big)^2', note: 'doubling the width squares the suppression', at: 3, box: true }
          ]
        },
        say: ['Now look at what controls the answer.', 'The exponent, two kappa a, contains the width, the square root of the mass, and the square root of the energy deficit, V zero minus E.', 'The prefactor never exceeds four, because E over V zero, times one minus E over V zero, is at most one quarter. It hardly matters.', 'The exponent is everything. In words: doubling the width squares the tiny factor e to the minus two kappa a.'],
        hold: 1,
        ask: { q: 'A thick barrier transmits $T \\approx 10^{-4}$. Its width is doubled, with nothing else changed. About what is $T$ now?', choices: ['$5\\times10^{-5}$, half as much', '$10^{-8}$', '$10^{-16}$', 'Exactly zero'], answer: 1, explain: 'Doubling $a$ doubles the exponent: $e^{-2\\kappa(2a)} = \\big(e^{-2\\kappa a}\\big)^2$. Up to the prefactor of order one, $T$ goes from about $10^{-4}$ to about $(10^{-4})^2 = 10^{-8}$. It never reaches zero.' }
      },
      {
        show: {
          type: 'table', title: 'An electron of 1 eV meets a barrier 3 eV high', size: 27,
          head: ['Barrier width', '$\\kappa a$', 'Exact $T$', 'Thick-barrier estimate'],
          rows: [['0.2 nm', '1.45', '0.18', '0.20'], ['0.5 nm', '3.62', '$2.5\\times10^{-3}$', '$2.5\\times10^{-3}$'], ['1.0 nm', '7.25', '$1.8\\times10^{-6}$', '$1.8\\times10^{-6}$'], ['2.0 nm', '14.5', '$9.2\\times10^{-13}$', '$9.2\\times10^{-13}$']],
          at: [1, 2, 2, 3]
        },
        say: ['Some numbers. An electron with one electron volt meets a barrier three electron volts high, so kappa is about seven point two per nanometer.', 'For a barrier two tenths of a nanometer wide, kappa a is under one and a half, and the estimate is about ten percent high.', 'By half a nanometer the estimate is essentially exact, and each extra half nanometer cuts T by a factor of about fourteen hundred.', 'At two nanometers, T is about one in a trillion. A few atomic spacings of barrier stop an electron almost completely.']
      },
      {
        show: {
          type: 'canvas', title: 'A microscope built on tunneling',
          draw(g, s) {
            // a schematic cross-section: 400 px per nm across; heights 200 px per nm, with the bumps drawn 5 times taller
            const c = g.c, x0 = 0, x1 = 2.6, X = x => 120 + (x - x0) * 400, yC = 420, Yh = h => yC - 200 * 5 * h;
            const tx = s.cue >= 2 ? 0.12 + 2.36 * g.U.clamp((s.T - s.cues[2]) / 14, 0, 1) : 1.25;
            for (let k = 0; k * STM.spacing <= x1 + 0.01; k++) g.circle(X(k * STM.spacing), yC + 38, 30, { fill: c.potential, color: c.potentialLine, width: 1.5 });
            const pts = [];
            for (let i = 0; i <= 520; i++) { const x = x0 + (x1 - x0) * i / 520; pts.push([X(x), Yh(STM.h(x))]); }
            g.poly(pts, { color: c.fg2, width: 2 });
            g.md('sf', 'surface atoms', X(0) - 30, yC + 92, { size: 20, color: c.fg3, anchor: 'w' });
            // the tip, at a fixed height 0.55 nm above the mean surface
            const ty = yC - 200 * STM.gap;
            g.poly([[X(tx), ty], [X(tx) - 30, ty - 96], [X(tx) + 30, ty - 96]], { fill: c.slate, close: true });
            const gap = STM.gap - STM.h(tx), I = Math.exp(2 * STM.kappa * STM.h(tx));
            g.line(X(tx), ty + 2, X(tx), Yh(STM.h(tx)) - 2, { color: c.gold, width: 2.5 });
            g.text('gap ' + gap.toFixed(3) + ' nm', tx > 1.9 ? X(tx) - 40 : X(tx) + 40, ty + 34, { font: 'mono', size: 18, color: c.gold, align: tx > 1.9 ? 'right' : 'left' });
            const a1 = g.alpha(s, 1);
            g.tex('law', 'I \\propto e^{-2\\kappa d}, \\quad \\kappa \\approx 11\\ \\text{nm}^{-1}: \\qquad d \\to d - 0.1\\ \\text{nm} \\quad\\Rightarrow\\quad I \\times 8.8', 640, 158, { size: 25, color: c.fg, alpha: a1 });
            // the current recorded so far, at a fixed tip height
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const F = g.frame(120, 556, 1040, 66, [x0, x1], [0.5, 1.75]);
              g.grid(F, { yticks: [1], xticks: false, alpha: a2 });
              g.fn(F, x => Math.exp(2 * STM.kappa * STM.h(x)), { from: 0.12, to: tx, color: c.teal, width: 2.5, alpha: a2 });
              g.text('current at fixed height: ' + I.toFixed(2) + ' × its value at the mean gap', F.x, F.y - 12, { font: 'mono', size: 17, color: c.teal, alpha: a2 });
            }
            g.text('bump heights drawn 5 times taller', 1160, yC + 92, { font: 'mono', size: 14, color: c.fg3, align: 'right' });
            g.md('cap', 'A feedback loop that holds the current fixed records the tip’s height: a map of the atoms.', 640, 652, { size: 22, color: c.fg, alpha: g.alpha(s, 3) });
          }
        },
        say: ['A scanning tunneling microscope uses this sensitivity. A sharp metal tip hovers a fraction of a nanometer above a surface, and electrons tunnel across the vacuum gap.', 'For a gap whose barrier is four and a half electron volts above the electrons, kappa is about eleven per nanometer. Narrowing the gap by a tenth of a nanometer multiplies the current by about nine.', 'So as the tip passes over each atom, the current swells and falls, here by a factor of more than two as the gap changes by just four hundredths of a nanometer.', 'In practice, a feedback loop raises and lowers the tip to hold the current fixed, and the record of the tip’s height is a map of the atoms.']
      },
      {
        show: {
          type: 'sim', title: 'A packet tunnels', sim: 'u2stage',
          config: { base: 'tdse', cfg: { preset: 'barrier', presets: ['barrier'], V0: 2, width: 1, k0: 1.5, sigma: 3, x0: -14, speed: 0.34, ymax: 0.2 }, chips: [['L', 'P(LEFT)', 3], ['R', 'P(RIGHT)', 3]] }
        },
        say: ['Here is a packet aimed at a barrier, in the wave-packet simulation. Its average energy, the gold line, lies below the top of the barrier.', 'Most of it reflects. But a smaller packet emerges on the far side and keeps going, although nearly all of its energies are below the barrier top.', 'The readouts settle at about one quarter transmitted, which is T from the formula, averaged over the energies in the packet.']
      },
      {
        section: 'Energy to spare',
        show: {
          type: 'eq', title: 'Above the barrier', size: 'sm',
          lines: [
            { tex: 'E > V_0: \\quad \\kappa = i\\ell, \\qquad \\ell = \\frac{\\sqrt{2m(E - V_0)}}{\\hbar}', note: 'the square root of a negative number', at: 1 },
            { tex: '\\sinh(i\\ell a) = i\\sin(\\ell a), \\qquad V_0 - E = -(E - V_0)', note: 'the two minus signs cancel in $T$', at: 2 },
            { tex: 'T = \\Big[1 + \\frac{V_0^2\\,\\sin^2(\\ell a)}{4E\\,(E - V_0)}\\Big]^{-1}', note: 'the same four matching conditions, with $e^{\\pm\\kappa x}$ replaced by $e^{\\pm i\\ell x}$', at: 3 },
            { tex: '\\ell a = n\\pi \\quad\\Longrightarrow\\quad T = 1', note: 'a whole number of half wavelengths fits across', at: 4, box: true }
          ]
        },
        say: ['Finally, give the particle more energy than the barrier is tall.', 'Now V zero minus E is negative, and kappa becomes imaginary: i times ell, with ell built from E minus V zero. Inside, psi oscillates instead of decaying.', 'Writing the hyperbolic sine with exponentials, as in Lesson M1.3, the hyperbolic sine of i ell a is i times the ordinary sine. Squaring brings a minus sign, which cancels the one in V zero minus E.', 'So T is one over one plus V zero squared sine squared ell a, over four E times E minus V zero. Even with energy to spare, the particle can reflect.', 'But whenever ell a is a whole multiple of pi, the sine vanishes and T is exactly one. A whole number of half wavelengths fits across, and the reflections from the two faces cancel.']
      },
      {
        show: {
          type: 'sim', title: 'Resonances above a barrier', sim: 'u2stage',
          config: {
            base: 'transmission', cfg: { preset: 'barrier', presets: ['barrier'], V0: 2, a: 3, E: 1.6, Emax: 5 },
            drive: (T, s) => {
              const c1 = s.cues[1] || 10, c2 = s.cues[2] || 16, sm = QM.u.smooth;
              let E = 1.6 + 0.6 * sm(0.5, c1 - 0.5, T);
              if (T > c1) E = 2.2 + (2.5483 - 2.2) * sm(c1, c1 + 2, T);
              if (T > c2) E = 2.5483 + (4.1932 - 2.5483) * sm(c2, c2 + 3, T);
              return { E: E };
            }
          }
        },
        say: ['Here is T for a barrier two units high and three wide, with h-bar and m equal to one. Just above the top, part of the wave still reflects, and the density on the left ripples.', 'At the first resonance T reaches one, and the ripples on the left vanish. Nothing comes back.', 'Between resonances T dips again, and returns to one at the next, where two half wavelengths fit across. A particle passing over a well shows the same resonances.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Inside a barrier with $E < V_0$, $\\psi$ mixes $e^{\\kappa x}$ and $e^{-\\kappa x}$, and part of the wave gets through.',
            '$T = \\big[1 + V_0^2\\sinh^2(\\kappa a)/4E(V_0 - E)\\big]^{-1}$ is never zero.',
            'Thick barriers: $T \\approx 16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)e^{-2\\kappa a}$, exponentially sensitive to width, mass, and energy deficit.',
            'Above the top, $T$ oscillates and reaches 1 when $\\ell a = n\\pi$.'
          ]
        },
        say: ['To recap.', 'Inside a barrier taller than the energy, the wave decays but is not zero at the far side, so part of it gets through.', 'The transmission probability involves the hyperbolic sine of kappa a, and it is never zero.', 'For thick barriers it falls as e to the minus two kappa a: exponentially sensitive to the width, the mass, and the energy deficit.', 'With energy to spare, T oscillates, reaching one whenever a whole number of half wavelengths fits across. Next, we see how quantization happens for any potential at all.']
      }
    ],
    explore: [
      {
        sim: 'transmission', title: 'Barriers and wells',
        config: { preset: 'barrier', presets: ['barrier', 'well'], V0: 2, a: 1, E: 1 },
        intro: 'A wave of energy $E$ arrives from the left. **Barrier** is $V = V_0$ for $0 < x < a$; **Well** is $V = -V_0$ there. Units: $\\hbar = m = 1$, so $\\kappa = \\sqrt{2(V_0 - E)}$ under the barrier and $\\ell = \\sqrt{2(E \\mp V_0)}$ above it or over the well.',
        tasks: [
          'With $V_0 = 2$, $a = 1$, and $E = 1$, read $T$. Predict $T$ at $a = 2$ with the thick-barrier formula, then check. At which width is the formula more accurate, and why?',
          'Set $a = 3$ and raise $E$ above $V_0$. Predict the first energy above the barrier where $T = 1$ from $\\ell a = \\pi$, then find it on the curve.',
          'Switch to **Well** with $V_0 = 2$ and $a = 6$. Predict the resonances from $E = n^2\\pi^2/2a^2 - V_0$ (only $E > 0$ counts) and find them.',
          'Sit on a resonance and look at the stationary state to the left of the barrier or well. What is missing, and why?'
        ]
      },
      {
        sim: 'tdse', title: 'A packet tunnels',
        config: { preset: 'barrier', presets: ['barrier'], V0: 2, width: 1, k0: 1.5, sigma: 3, x0: -14 },
        intro: 'A Gaussian packet meets a rectangular barrier, in units with $\\hbar = m = 1$. The gold line is the packet’s average energy. The readouts P(left of 0) and P(right of 0) give the split once the packets have separated.',
        tasks: [
          'Run the packet and note P(right of 0) after the split. Predict how it changes if you widen the barrier from $1$ to $1.5$, then check.',
          'Return to width $1$ and raise the height $V_0$ from $2$ to $3$. Predict the change in P(right of 0) from the thick-barrier formula, then check.',
          'Raise the packet momentum $k_0$ until the gold line is above the top of the barrier. Does the packet now get through completely? Explain what you see with the formula for $E > V_0$.'
        ]
      }
    ],
    examples: [
      {
        title: 'Through an oxide layer',
        prompt: 'Electrons with kinetic energy $0.20$ eV meet an insulating layer that acts as a barrier $0.60$ eV high and $2.0$ nm thick. Estimate the fraction that tunnels through, check it with the exact formula, and find how much the fraction changes if the layer is $10$ percent thinner. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        steps: [
          '**Decay constant.** $\\kappa = \\dfrac{\\sqrt{2mc^2(V_0 - E)}}{\\hbar c} = \\dfrac{\\sqrt{2(511{,}000)(0.40)}}{197.3}\\ \\text{nm}^{-1} = 3.24\\ \\text{nm}^{-1}$.',
          '**Thick or thin?** $\\kappa a = 6.48$, much larger than one, so the thick-barrier form applies.',
          '**Prefactor.** $16\\,\\dfrac{E}{V_0}\\Big(1 - \\dfrac{E}{V_0}\\Big) = 16\\cdot\\tfrac13\\cdot\\tfrac23 = 3.56$.',
          '**Exponential.** $e^{-2\\kappa a} = e^{-12.96} = 2.35\\times10^{-6}$.',
          '**Estimate.** $T \\approx 3.56 \\times 2.35\\times10^{-6} = 8.3\\times10^{-6}$.',
          '**Exact check.** $\\sinh(6.48) = 326$ and $V_0^2/4E(V_0 - E) = 0.36/0.32 = 1.125$, so $T = 1/(1 + 1.125 \\times 326^2) = 8.3\\times10^{-6}$. The estimate is essentially exact.',
          '**A thinner layer.** Removing $0.20$ nm multiplies $T$ by $e^{2\\kappa(0.20\\ \\text{nm})} = e^{1.30} = 3.7$. A layer 10 percent thinner passes almost four times as many electrons.'
        ],
        takeaway: 'For a thick barrier, find $\\kappa a$, then $T \\approx (\\text{prefactor})\\,e^{-2\\kappa a}$. A change $\\Delta a$ in thickness multiplies $T$ by $e^{-2\\kappa\\Delta a}$, whatever the prefactor.'
      },
      {
        title: 'How heavy can a tunneling particle be?',
        prompt: 'A barrier $1.0$ eV high and $0.10$ nm wide stands in front of particles with kinetic energy $0.50$ eV. An electron gets through most of the time. How heavy can a particle be, in electron masses, and still get through 1 percent of the time? Use $\\hbar c = 197.3$ eV·nm and $m_ec^2 = 0.511$ MeV.',
        steps: [
          '**Electron first.** $\\kappa_e = \\sqrt{2(511{,}000)(0.50)}/197.3\\ \\text{nm}^{-1} = 3.62\\ \\text{nm}^{-1}$, so $\\kappa_ea = 0.362$: a thin barrier, so use the exact formula. With $V_0^2/4E(V_0 - E) = 1.0/1.0 = 1$, $T_e = 1/(1 + \\sinh^2 0.362) = 1/1.137 = 0.88$.',
          '**How mass enters.** $\\kappa = \\sqrt{2m(V_0 - E)}/\\hbar$, so with the same energy and the same barrier, $\\kappa a$ grows as $\\sqrt m$: $\\kappa a = 0.362\\sqrt{m/m_e}$.',
          '**Set the target.** One percent is small, so expect a thick barrier and use $T \\approx 16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)e^{-2\\kappa a} = 4e^{-2\\kappa a}$. Setting $4e^{-2\\kappa a} = 0.01$ gives $e^{2\\kappa a} = 400$, so $\\kappa a = \\tfrac12\\ln 400 = 3.00$.',
          '**Solve for the mass.** $\\sqrt{m/m_e} = 3.00/0.362 = 8.27$, so $m = 68\\,m_e$.',
          '**Check with the exact formula.** At $\\kappa a = 3.00$, $\\sinh(3.00) = 10.02$, so $T = 1/(1 + 100.4) = 0.0099$, within 1 percent of the target. At $\\kappa a = 3$ the thick-barrier form is already accurate.',
          '**Heavier still.** A muon, at $207\\,m_e$, has $\\kappa a = 0.362\\sqrt{207} = 5.21$ and $T \\approx 4e^{-10.4} = 1.2\\times10^{-4}$. A proton, at $1836\\,m_e$, has $\\kappa a = 15.5$ and $T \\approx 1.3\\times10^{-13}$.',
          '**Interpret.** Mass sits under a square root inside the exponent. A factor of 68 in mass costs a factor of about 90 in $T$; a factor of 1836 costs nearly thirteen powers of ten.'
        ],
        takeaway: 'Mass enters $T$ through $\\kappa \\propto \\sqrt m$, inside the exponent. To find the mass, width, or energy that gives a target $T$, set the thick-barrier form equal to the target, solve for $\\kappa a$, and check with the exact formula.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Decay constant',
        prompt: 'An electron is $0.80$ eV below the top of a barrier. Find the decay constant $\\kappa$ inside the barrier, in $\\text{nm}^{-1}$. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 4.583, tol: 0.01, units: 'nm⁻¹',
        hints: ['$\\kappa = \\sqrt{2mc^2(V_0 - E)}/\\hbar c$.'],
        solution: '$\\kappa = \\sqrt{2(511{,}000)(0.80)}/197.3\\ \\text{nm}^{-1} = 904.2/197.3 = 4.58\\ \\text{nm}^{-1}$. Inside the barrier the amplitude falls by a factor of $e$ every $1/\\kappa = 0.22$ nm.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'The prefactor',
        prompt: 'A particle has a quarter of the barrier height, $E = V_0/4$. What is the prefactor $16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)$ in the thick-barrier formula?',
        answer: 3, tol: 0.01,
        hints: ['Substitute $E/V_0 = 1/4$.'],
        solution: '$16 \\times \\tfrac14 \\times \\tfrac34 = 3$. The prefactor is largest, $4$, at $E = V_0/2$, and it never matters as much as the exponential.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Who tunnels best',
        prompt: 'An electron, a muon, a proton, and an alpha particle each arrive with the same kinetic energy at the same thick barrier, taller than that energy. Which is most likely to get through?',
        choices: ['The electron', 'The muon', 'The proton', 'The alpha particle'],
        answer: 0,
        why: ['Right: the lightest particle has the smallest $\\kappa$, and so the smallest exponent $2\\kappa a$.', 'A muon is about 207 times heavier than an electron, so its $\\kappa$ is about 14 times larger.', 'A proton is about 1836 times heavier than an electron.', 'The alpha particle is the heaviest of the four.'],
        hints: ['$\\kappa = \\sqrt{2m(V_0 - E)}/\\hbar$. Which particle has the smallest $\\kappa$?'],
        solution: 'With the same $E$, $V_0$, and $a$, the exponent $2\\kappa a$ grows as $\\sqrt m$. The electron is the lightest, so it has the smallest exponent and by far the largest $T$.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'A thick barrier',
        prompt: 'An electron with $E = 2.0$ eV meets a barrier $5.0$ eV high and $0.80$ nm wide. Estimate the transmission probability with the thick-barrier formula. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 2.615e-6, tol: 0.02,
        hints: ['$\\kappa = \\sqrt{2mc^2(3.0\\ \\text{eV})}/\\hbar c$. You should get $\\kappa a \\approx 7.1$.', 'The prefactor is $16(0.4)(0.6)$.'],
        solution: '$\\kappa = \\sqrt{2(511{,}000)(3.0)}/197.3\\ \\text{nm}^{-1} = 8.87\\ \\text{nm}^{-1}$, so $2\\kappa a = 14.2$. The prefactor is $16(0.4)(0.6) = 3.84$, so $T \\approx 3.84\\,e^{-14.2} = 2.6\\times10^{-6}$. The exact formula agrees to three digits, since $\\kappa a \\approx 7$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Twice as much',
        prompt: 'A thick barrier has $\\kappa = 7.0\\ \\text{nm}^{-1}$. By how much must it be thinned, in nm, to double the transmission probability?',
        answer: 0.04951, tol: 0.01, units: 'nm',
        hints: ['Thinning by $\\Delta a$ multiplies $T$ by $e^{2\\kappa\\Delta a}$.', 'Solve $e^{2\\kappa\\Delta a} = 2$.'],
        solution: '$e^{2\\kappa\\Delta a} = 2$ gives $\\Delta a = \\ln 2/2\\kappa = 0.693/14.0\\ \\text{nm} = 0.050$ nm, about a fifth of an atomic diameter. That is why tunneling currents are such sensitive rulers.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'When the estimate fails',
        prompt: 'An electron with $E = 1.0$ eV meets a barrier $2.0$ eV high and only $0.20$ nm wide. Find $T$ from the exact formula. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.4043, tol: 0.01,
        hints: ['$\\kappa = \\sqrt{2mc^2(1.0\\ \\text{eV})}/\\hbar c = 5.12\\ \\text{nm}^{-1}$, so $\\kappa a = 1.02$.', '$T = \\Big[1 + \\dfrac{V_0^2\\sinh^2(\\kappa a)}{4E(V_0 - E)}\\Big]^{-1}$, and here $V_0^2/4E(V_0 - E) = 1$.'],
        solution: '$\\kappa a = 1.025$, $\\sinh(1.025) = 1.214$, and $\\sinh^2 = 1.474$. With $V_0^2/4E(V_0 - E) = 4/4 = 1$, $T = 1/(1 + 1.474) = 0.404$. The thick-barrier estimate would give $4e^{-2.05} = 0.52$, about 27 percent too high: with $\\kappa a$ near one, the dropped terms matter.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Reading a microscope',
        prompt: 'In a tunneling microscope, the current grows by a factor of $10$ when the tip moves $0.10$ nm closer to the surface. Estimate the height of the gap barrier above the electrons’ energy, $V_0 - E$, in eV. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 5.049, tol: 0.02, units: 'eV',
        hints: ['For a thick barrier, $I \\propto T \\propto e^{-2\\kappa d}$, so moving closer by $\\Delta d$ multiplies the current by $e^{2\\kappa\\Delta d}$.', 'Solve $e^{2\\kappa(0.10\\ \\text{nm})} = 10$ for $\\kappa$, then use $V_0 - E = (\\hbar c\\,\\kappa)^2/2mc^2$.'],
        solution: '$2\\kappa(0.10\\ \\text{nm}) = \\ln 10 = 2.303$, so $\\kappa = 11.5\\ \\text{nm}^{-1}$. Then $V_0 - E = (197.3 \\times 11.5)^2/(2 \\times 511{,}000)$ eV $= 5.0$ eV. The prefactor drops out of the ratio, which is why the microscope measures $\\kappa$ so cleanly. Five electron volts is typical of the energy needed to pull an electron out of a metal.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'One face at a time',
        prompt: 'The lecture took the thick-barrier formula from the exact result. Derive it straight from the matching conditions instead. Inside the barrier $\\psi = Ce^{\\kappa x} + De^{-\\kappa x}$; outside, $Ae^{ikx} + Be^{-ikx}$ on the left and $Fe^{ikx}$ on the right. (a) Match at the right face, $x = a$, and show that $|C|e^{\\kappa a} = |D|e^{-\\kappa a}$, so that for $\\kappa a \\gg 1$ the growing piece is negligible at the left face. (b) Setting $C = 0$, match at $x = 0$ and find $D/A$. (c) Combine the two to show $T = |F/A|^2 \\approx \\dfrac{16k^2\\kappa^2}{(k^2 + \\kappa^2)^2}e^{-2\\kappa a}$, and check that this is $16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)e^{-2\\kappa a}$.',
        hints: ['At $x = a$, write $u = Ce^{\\kappa a}$, $v = De^{-\\kappa a}$, and $w = Fe^{ika}$. Continuity gives $u + v = w$, and continuity of $\\psi\'$ gives $\\kappa(u - v) = ikw$. Solve for $w$ and $u$ in terms of $v$.', 'You should find $w = \\dfrac{2\\kappa}{\\kappa - ik}\\,v$ and $u = \\dfrac{\\kappa + ik}{\\kappa - ik}\\,v$. A complex number divided by its conjugate has size one.', 'At $x = 0$ with $C = 0$: $A + B = D$ and $ik(A - B) = -\\kappa D$. Multiply the first equation by $ik$ and add, to eliminate $B$.'],
        solution: '(a) With $u = Ce^{\\kappa a}$, $v = De^{-\\kappa a}$, $w = Fe^{ika}$, continuity at $x = a$ gives $u + v = w$, and continuity of $\\psi\'$ gives $\\kappa(u - v) = ikw$, so $u - v = \\tfrac{ik}{\\kappa}w$. Subtracting this from the first equation, $2v = w\\big(1 - \\tfrac{ik}{\\kappa}\\big)$, so $w = \\dfrac{2\\kappa}{\\kappa - ik}\\,v$, and then $u = w - v = \\dfrac{\\kappa + ik}{\\kappa - ik}\\,v$. The fraction is a number divided by its conjugate, so it has size one: $|u| = |v|$, that is, $|C|e^{\\kappa a} = |D|e^{-\\kappa a}$. The two pieces are equal in size at the right face, but at the left face the growing piece is smaller than the decaying one by $|C|/|D| = e^{-2\\kappa a}$, which is negligible when $\\kappa a \\gg 1$. (b) At $x = 0$ with $C = 0$: $A + B = D$ and $ik(A - B) = -\\kappa D$. Multiplying the first by $ik$ and adding gives $2ikA = (ik - \\kappa)D$, so $D = \\dfrac{2ikA}{ik - \\kappa} = \\dfrac{2kA}{k + i\\kappa}$ (multiply the top and the bottom by $-i$). (c) From (a), $|F| = \\dfrac{2\\kappa}{\\sqrt{k^2 + \\kappa^2}}\\,|D|\\,e^{-\\kappa a}$, and from (b), $|D| = \\dfrac{2k}{\\sqrt{k^2 + \\kappa^2}}\\,|A|$. Multiplying, $T = \\dfrac{|F|^2}{|A|^2} = \\dfrac{16k^2\\kappa^2}{(k^2 + \\kappa^2)^2}\\,e^{-2\\kappa a}$. With $k^2 = 2mE/\\hbar^2$, $\\kappa^2 = 2m(V_0 - E)/\\hbar^2$, and so $k^2 + \\kappa^2 = 2mV_0/\\hbar^2$, the prefactor is $\\dfrac{16E(V_0 - E)}{V_0^2} = 16\\tfrac{E}{V_0}\\big(1 - \\tfrac{E}{V_0}\\big)$, the thick-barrier formula. The picture: the left face lets in an amplitude $2k/\\sqrt{k^2 + \\kappa^2}$, the wave decays by $e^{-\\kappa a}$ across the barrier, and the right face lets out a factor $2\\kappa/\\sqrt{k^2 + \\kappa^2}$. For a thick barrier the two faces act independently.'
      }
    ],
    keyIdeas: [
      'Inside a barrier with $E < V_0$, $\\psi$ is a combination of $e^{\\kappa x}$ and $e^{-\\kappa x}$, $\\kappa = \\sqrt{2m(V_0 - E)}/\\hbar$; both survive because the region is finite, and part of the wave emerges on the far side.',
      'Matching $\\psi$ and $\\psi\'$ at both faces gives $T = \\big[1 + V_0^2\\sinh^2(\\kappa a)/4E(V_0 - E)\\big]^{-1}$, which is never zero.',
      'For thick barriers, $T \\approx 16\\frac{E}{V_0}\\big(1 - \\frac{E}{V_0}\\big)e^{-2\\kappa a}$: exponentially sensitive to width, mass, and energy deficit. A tunneling microscope uses this sensitivity to image atoms.',
      'Above the barrier, $T = \\big[1 + V_0^2\\sin^2(\\ell a)/4E(E - V_0)\\big]^{-1}$ oscillates and reaches 1 when $\\ell a = n\\pi$.'
    ],
    equations: [
      { label: 'Barrier transmission', tex: 'T = \\Big[1 + \\frac{V_0^2\\sinh^2(\\kappa a)}{4E(V_0 - E)}\\Big]^{-1}, \\quad \\kappa = \\frac{\\sqrt{2m(V_0 - E)}}{\\hbar}' },
      { label: 'Thick barrier', tex: 'T \\approx 16\\,\\frac{E}{V_0}\\Big(1 - \\frac{E}{V_0}\\Big)e^{-2\\kappa a}' },
      { label: 'Above the barrier', tex: 'T = \\Big[1 + \\frac{V_0^2\\sin^2(\\ell a)}{4E(E - V_0)}\\Big]^{-1}' },
      { label: 'Resonance', tex: '\\ell a = n\\pi \\;\\Longrightarrow\\; T = 1' }
    ],
    terms: [
      { term: 'Tunneling', def: 'Transmission through a region where $V > E$, impossible for a classical particle. Its probability falls roughly as $e^{-2\\kappa a}$.' },
      { term: 'Hyperbolic sine', def: '$\\sinh u = (e^u - e^{-u})/2$, which grows like $\\tfrac12e^{u}$ for large $u$.' },
      { term: 'Thick barrier', def: 'A barrier with $\\kappa a \\gg 1$, for which $T \\approx 16\\frac{E}{V_0}(1 - \\frac{E}{V_0})e^{-2\\kappa a}$.' },
      { term: 'Resonant transmission', def: 'Perfect transmission, $T = 1$, at energies where a whole number of half wavelengths spans the barrier or well, so the reflections from its two faces cancel.' },
      { term: 'Scanning tunneling microscope', def: 'An instrument that images surfaces atom by atom by measuring the tunneling current between a sharp tip and the surface, which depends exponentially on the gap.' }
    ],
    further: ['The next lesson, 2.18, shows how quantized energies emerge for any potential, by integrating the equation step by step.', 'Lesson 6.10 extends $e^{-2\\kappa a}$ to barriers of any shape and uses it to explain alpha decay.']
  });

  // ---------------------------------------------------------------- 2.18 helpers
  // Sampled function → linear interpolant.
  function interp(xs, ys) {
    const a = xs[0], h = xs[1] - xs[0], n = xs.length;
    return x => { const t = (x - a) / h, i = Math.floor(t); if (i < 0) return ys[0]; if (i >= n - 1) return ys[n - 1]; const f = t - i; return ys[i] * (1 - f) + ys[i + 1] * f; };
  }
  // A lopsided (Morse) well and its three lowest stationary states, ħ = m = 1, computed once.
  let MORSE = null;
  function morseData(N) {
    if (MORSE) return MORSE;
    const D = 6, al = 0.7, V = x => D * Math.pow(1 - Math.exp(-al * x), 2);
    const r = N.boundStates({ V: V, xmin: -3, xmax: 12, n: 900, count: 3 });
    MORSE = { V: V, E: r.E, psi: r.psi.map(p => interp(r.x, p)) };
    return MORSE;
  }
  // A trial (shooting) solution drawn about its energy, scaled by its largest value in the allowed region and clamped,
  // so a runaway tail shows as a curve leaving the frame.
  function trialPath(g, F, V, xmin, xmax, E, o) {
    const r = g.N.shoot({ V: V, xmin: xmin, xmax: xmax, E: E, n: 1400 });
    let mx = 1e-30;
    for (let i = 0; i < r.x.length; i++) if (V(r.x[i]) <= E) mx = Math.max(mx, Math.abs(r.psi[i]));
    const A = o.amp / mx, ys = new Float64Array(r.x.length);
    for (let i = 0; i < r.x.length; i++) ys[i] = E + Math.max(-o.clamp, Math.min(o.clamp, r.psi[i] * A));
    g.path(F, r.x, ys, { color: o.color, width: o.width || 2.5, alpha: o.alpha });
    return r;
  }
  const QUARTIC = x => x * x * x * x / 4, HARM = x => 0.5 * x * x;

  // ======================================================================= 2.18
  QM.lesson({
    id: 'q2l18',
    title: 'How quantization happens: the shooting method',
    hook: 'Integrate the equation at a trial energy, and only special energies keep the tail from blowing up. The number of wiggles tells you which level you found.',
    objectives: [
      'Read the time-independent equation as a recipe that builds $\\psi$ from two starting numbers at any energy, and explain why only special energies give bound states.',
      'Predict how $\\psi$ bends in classically allowed and forbidden regions, and which way the tail of a trial solution runs.',
      'Use the node count to identify a level, and find an energy by bisection on the sign of the tail.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.18', title: 'How quantization happens', size: 112, sub: 'The shooting method: integrate at a trial energy, watch the tail, and let the far end choose' },
        say: ['Every bound state so far came with a trick: a box, a ladder of operators, a graphical solution. Most potentials have no trick at all.', 'This lesson reads the time-independent equation as what it is, a recipe for psi, and shows how special energies appear when you simply follow the recipe.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The equation as a recipe for $\\psi$', 'Allowed and forbidden: bending toward or away from the axis', 'Shooting across a box, and at the oscillator', 'Counting nodes', 'Bisection, and the step a computer takes'] },
        say: ['Here is the plan.', 'First we read the equation as a recipe that builds psi step by step, at any energy.', 'Then we see how psi bends where a classical particle is allowed, and where it is forbidden.', 'Next we shoot: integrate across a box, then at the harmonic oscillator, and watch the tail.', 'We count the nodes of each trial solution, and find a staircase.', 'Finally we pin down an energy by repeated halving, and look at the step a computer actually takes.'],
        hold: 1
      },
      {
        section: 'A recipe',
        show: {
          type: 'eq', title: 'The equation as a recipe', size: 'sm',
          lines: [
            { tex: '\\psi\'\'(x) = \\frac{2m}{\\hbar^2}\\,\\big[V(x) - E\\big]\\,\\psi(x)', note: 'the time-independent equation, rearranged', at: 1, box: true },
            { tex: '\\psi\'(x + h) \\approx \\psi\'(x) + h\\,\\psi\'\'(x)', note: 'the slope changes by curvature times step', at: 2 },
            { tex: '\\psi(x + h) \\approx \\psi(x) + h\\,\\psi\'(x)', note: 'the value changes by slope times step', at: 3 },
            { tex: '\\psi(x_0),\\ \\psi\'(x_0) \\quad\\Longrightarrow\\quad \\psi(x) \\text{ for every } x, \\text{ at any } E', note: 'two starting numbers fix the solution', at: 4 }
          ]
        },
        say: ['Recall from Lesson M4.1 that a differential equation is a recipe. Given a starting value, it tells you how the solution changes, step by step.', 'Rearrange the time-independent equation. The curvature of psi at each point, psi double prime, equals two m over h-bar squared, times V minus E, times psi.', 'So if we know psi and its slope at one point, we know its curvature there. Take a small step h: the slope changes by the curvature times h.', 'And the value changes by the slope times h. Repeat, and the recipe builds psi across the whole line.', 'Two starting numbers, psi and psi prime at one point, fix the solution everywhere. And the recipe works at any energy E at all.']
      },
      {
        show: { type: 'big', kicker: 'THE KEY IDEA', text: 'Every $E$ gives a solution. Only special values of $E$ give one that dies away at both ends.', sub: 'Quantization comes from the demand far away, not from the equation itself.', subAt: 1 },
        say: ['So where do special energies come from? Not from the equation: it has a solution at every energy.', 'They come from the demand at the far end. A bound state must die away at both ends, and most trial solutions fail that test.'],
        hold: 1
      },
      {
        section: 'Allowed and forbidden',
        show: {
          type: 'canvas', title: 'Bending toward the axis, or away from it',
          setup(g) { morseData(g.N); },
          draw(g, s) {
            const c = g.c, M = morseData(g.N), E = M.E[2], f = M.psi[2], r = Math.sqrt(E / 6);
            const xL = -Math.log(1 + r) / 0.7, xR = -Math.log(1 - r) / 0.7;
            const F = g.frame(130, 160, 1020, 420, [-1.5, 4.5], [-0.2, 6.6]);
            const xs = [], Vs = [];
            for (let i = 0; i <= 400; i++) { const x = -1.5 + 6 * i / 400; xs.push(x); Vs.push(M.V(x)); }
            g.potential(F, xs, Vs, { alpha: 0.5 });
            g.hline(F, E, { color: c.gold, width: 1.5, alpha: 0.8 });
            [xL, xR].forEach(x => g.dot(F.X(x), F.Y(E), { r: 5, color: c.fg2 }));
            let mx = 0;
            for (let x = -1.5; x <= 4.5; x += 0.01) mx = Math.max(mx, Math.abs(f(x)));
            const A = 0.85 / mx, a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6);
            g.fn(F, x => E + A * f(x), { from: xL, to: xR, color: c.purple, width: 3, alpha: a0 });
            g.fn(F, x => E + A * f(x), { from: -1.5, to: xL, color: c.teal, width: 3, alpha: a1 });
            g.fn(F, x => E + A * f(x), { from: xR, to: 4.5, color: c.teal, width: 3, alpha: a1 });
            g.md('al', '**allowed**, $E > V$', F.X(1.0), F.Y(6.25), { size: 22, color: c.purple, alpha: a0 });
            g.tex('al2', '\\psi\'\' \\text{ opposite in sign to } \\psi: \\text{ bends toward the axis}', F.X(1.0), F.Y(5.85), { size: 22, color: c.purple, alpha: a0 });
            g.md('fb', '**forbidden**, $V > E$', F.X(3.75), F.Y(2.4), { size: 22, color: c.teal, alpha: a1 });
            g.tex('fb2', '\\psi\'\' \\text{ same sign as } \\psi', F.X(3.75), F.Y(2.0), { size: 22, color: c.teal, alpha: a1 });
            g.md('cap', 'Beyond each turning point only the decaying exponential survives, so $\\psi$ fades smoothly instead of stopping.', 640, 636, { size: 23, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Look at the signs in the recipe. Where E is above V, a classically allowed region, psi double prime has the opposite sign to psi. The curve keeps bending back toward the axis, so psi oscillates.', 'Where V is above E, a forbidden region, psi double prime has the same sign as psi. The curve bends away from the axis, and psi is a mix of a growing and a decaying exponential.', 'A bound state needs the decaying piece alone, beyond both turning points. That is why a wave function fades smoothly into the forbidden regions instead of stopping at their edges.']
      },
      {
        section: 'Shooting',
        show: {
          type: 'canvas', title: 'In a box, the far wall does the choosing',
          draw(g, s) {
            const c = g.c, E = 1 + 23 * g.U.easeInOut(g.clamp((s.T - 0.6) / 30, 0, 1)), k = Math.sqrt(2 * E), end = Math.sin(k);
            const B = g.frame(110, 215, 470, 320, [-0.14, 1.14], [-1.25, 1.25]);
            g.rect(B.X(-0.14), B.y, B.X(0) - B.X(-0.14), B.h, { fill: c.potential, alpha: 0.7 });
            g.rect(B.X(1), B.y, B.X(1.14) - B.X(1), B.h, { fill: c.potential, alpha: 0.7 });
            g.line(B.X(0), B.Y(0), B.X(1), B.Y(0), { color: c.axis, width: 1.5 });
            g.fn(B, x => Math.sin(k * x), { from: 0, to: 1, color: c.gold, width: 3 });
            g.dot(B.X(0), B.Y(0), { r: 8, color: c.good });
            g.dot(B.X(1), B.Y(end), { r: 9, color: Math.abs(end) < 0.04 ? c.good : c.coral });
            g.text('0', B.X(0), B.y + B.h + 24, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
            g.text('a', B.X(1), B.y + B.h + 24, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
            g.text('trial E = ' + E.toFixed(2), B.x, B.y - 30, { font: 'mono', size: 19, color: c.gold });
            const a1 = g.alpha(s, 1);
            const R = g.frame(720, 215, 450, 320, [0, 25], [-1.25, 1.25]);
            g.grid(R, { yticks: [0], xticks: [0, 10, 20], alpha: a1 });
            g.fn(R, e => Math.sin(Math.sqrt(2 * e)), { from: 0, to: 25, color: c.purple, width: 2.5, alpha: a1 });
            [PI * PI / 2, 2 * PI * PI].forEach((e, i) => { g.dot(R.X(e), R.Y(0), { r: 7, color: c.good, alpha: a1 }); g.tex('z' + i, 'E_' + (i + 1), R.X(e) - 18, R.Y(0) + (i ? -26 : 26), { size: 22, color: c.good, alpha: a1 }); });
            g.dot(R.X(E), R.Y(end), { r: 8, color: c.gold, alpha: a1 });
            g.md('ry', 'value at the far wall, $\\psi(a)$', R.x, R.y - 30, { size: 22, color: c.fg2, anchor: 'w', alpha: a1 });
            g.text('E', R.x + R.w, R.y + R.h + 42, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a1 });
            g.md('cap', 'Without walls, the far-end demand becomes decay at infinity, and the thing to watch is the tail.', 640, 636, { size: 23, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Start with the infinite well of Lesson 2.4, with h-bar, m, and the width set to one. Begin at the left wall with psi zero and a positive slope, pick a trial energy, and follow the recipe.', 'At most energies, psi misses zero at the right wall. Plot its value there against the trial energy: the allowed energies are exactly where this curve crosses zero.', 'This is the eigenvalue problem of Lesson M4.4, solved by shooting. Without walls, the far-end demand becomes decay at infinity, so the thing to watch is the tail.']
      },
      {
        show: {
          type: 'sim', title: 'Shooting at the harmonic oscillator', sim: 'u2stage',
          config: {
            base: 'eigenstates', cfg: { preset: 'harmonic', presets: ['harmonic'], mode: 'shoot', E: 0.3, count: 6 }, chips: [['E', 'TRIAL ENERGY'], ['n', 'LEVEL']], chipsAt: { x: 470, y: 22 },
            drive: (T, s) => {
              const c1 = s.cues[1] || 10, c2 = s.cues[2] || 20, sm = QM.u.smooth;
              let E = 0.3 + 0.15 * sm(c1, c1 + 6, T);
              if (T > c2) E = 0.45 + 0.05 * sm(c2 + 1, c2 + 4, T) + 0.1 * sm(c2 + 5.5, c2 + 8, T);
              return { E: E };
            }
          }
        },
        say: ['Now the harmonic oscillator, with h-bar, m, and omega set to one, so the allowed energies are one half, three halves, five halves, and so on. Start far to the left, where psi is essentially zero, and integrate to the right.', 'Below the ground-state energy, psi bends back too slowly. In the forbidden region on the right the growing exponential takes over, and the tail flies off toward plus infinity.', 'Raise the energy and watch the tail. At exactly one half it turns over and settles to zero, and just above, it flies off toward minus infinity.']
      },
      {
        section: 'Counting nodes',
        show: {
          type: 'canvas', title: 'The node count is a staircase',
          setup(g) {
            const Es = [], Ns = [];
            for (let i = 0; i <= 400; i++) {
              const E = 0.15 + 4.0 * i / 400, r = g.N.shoot({ V: HARM, xmin: -8, xmax: 8, E: E, n: 1400 });
              let n = 0;
              for (let j = 2; j < r.psi.length - 1; j++) if (r.psi[j] * r.psi[j + 1] < 0) n++;
              Es.push(E); Ns.push(n);
            }
            g.state.Es = Es; g.state.Ns = Ns;
          },
          draw(g, s) {
            const c = g.c, st = g.state, E = 0.2 + 3.75 * g.clamp((s.T - 1) / 30, 0, 1);
            const F = g.frame(150, 145, 980, 260, [-5.5, 5.5], [0, 4.6]);
            const xs = [], Vs = [];
            for (let i = 0; i <= 300; i++) { const x = -5.5 + 11 * i / 300; xs.push(x); Vs.push(HARM(x)); }
            g.potential(F, xs, Vs, { alpha: 0.5 });
            [0.5, 1.5, 2.5, 3.5].forEach(e => g.hline(F, e, { color: c.fg3, width: 1, alpha: 0.4 }));
            g.hline(F, E, { color: c.gold, width: 1, alpha: 0.6 });
            const r = trialPath(g, F, HARM, -8, 8, E, { amp: 0.4, clamp: 1.1, color: c.gold });
            for (let j = 2; j < r.psi.length - 1; j++) {
              if (r.psi[j] * r.psi[j + 1] < 0 && Math.abs(r.x[j]) < 5.4) g.dot(F.X(r.x[j]), F.Y(E), { r: 5.5, color: c.purple });
            }
            const S = g.frame(150, 455, 980, 160, [0.15, 4.15], [-0.4, 4.6]);
            g.grid(S, { yticks: [0, 1, 2, 3, 4], xticks: [0.5, 1.5, 2.5, 3.5] });
            const pts = [];
            for (let i = 0; i < st.Es.length; i++) { if (i && st.Ns[i] !== st.Ns[i - 1]) pts.push([S.X(st.Es[i]), S.Y(st.Ns[i - 1])]); pts.push([S.X(st.Es[i]), S.Y(st.Ns[i])]); }
            g.poly(pts, { color: c.purple, width: 2.5 });
            let nNow = 0;
            for (let i = 0; i < st.Es.length; i++) if (st.Es[i] <= E) nNow = st.Ns[i];
            g.dot(S.X(E), S.Y(nNow), { r: 8, color: c.gold });
            g.text('nodes', S.x, S.y - 18, { font: 'mono', size: 17, color: c.fg2 });
            g.text('trial E', S.x + S.w, S.y + S.h + 44, { font: 'mono', size: 17, color: c.fg2, align: 'right' });
            g.text('trial E = ' + E.toFixed(2) + '    nodes = ' + nNow, F.x + F.w, F.y - 20, { font: 'mono', size: 19, color: c.gold, align: 'right' });
            g.tex('rule', '\\psi_n \\text{ has } n - 1 \\text{ nodes}', F.x + 10, F.y - 20, { size: 24, color: c.purple, anchor: 'w', alpha: g.alpha(s, 2) });
          }
        },
        say: ['Count the nodes of the trial solution, the places where it crosses zero, as the energy rises. The count is a staircase, and it steps up by one exactly at each allowed energy.', 'Raising E makes psi bend more sharply in the allowed region, so its zeros crowd inward. A new one enters from the far side each time the tail passes through zero.', 'At an allowed energy the tail vanishes instead. So the ground state has no nodes, the next state has one, and the n th state has n minus one. Counting nodes tells you which level you have found.'],
        ask: { q: 'A trial solution at energy $E$ has 3 nodes, and its tail runs off to infinity. How many allowed energies lie below $E$?', choices: ['2', '3', '4', 'It cannot be told without solving the equation'], answer: 1, explain: 'The node count of a trial solution equals the number of allowed energies below its energy. With 3 nodes, $E$ lies between the third and fourth levels: $E_3 < E < E_4$.' }
      },
      {
        section: 'Finding the energy',
        show: {
          type: 'canvas', title: 'Bisection on the sign of the tail',
          setup(g) {
            const tail = E => { const r = g.N.shoot({ V: QUARTIC, xmin: -6, xmax: 6, E: E, n: 1400 }); return r.psi[r.psi.length - 1]; };
            let lo = 0.2, hi = 0.8;
            const sLo = Math.sign(tail(lo)), steps = [];
            for (let k = 1; k <= 20; k++) { const m = 0.5 * (lo + hi), sg = Math.sign(tail(m)); if (sg === sLo) lo = m; else hi = m; steps.push({ m: m, sg: sg, lo: lo, hi: hi }); }
            g.state.steps = steps;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            let k = 0;
            if (s.cue >= 1) k = Math.min(12, 1 + Math.floor((s.T - s.cues[1]) / 0.85));
            if (s.cue >= 2) k = Math.min(20, 12 + Math.floor((s.T - s.cues[2]) / 0.35));
            const cur = k ? st.steps[k - 1] : { lo: 0.2, hi: 0.8, m: 0.5, sg: 0 };
            const L = g.frame(150, 175, 560, 40, [0.2, 0.8], [0, 1]);
            g.line(L.x, L.Y(0.5), L.x + L.w, L.Y(0.5), { color: c.axis, width: 1.5 });
            [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].forEach(v => { g.line(L.X(v), L.Y(0.5) - 6, L.X(v), L.Y(0.5) + 6, { color: c.fg3, width: 1.5 }); g.text(v.toFixed(1), L.X(v), L.Y(0.5) + 26, { font: 'mono', size: 16, color: c.fg3, align: 'center' }); });
            g.line(L.X(cur.lo), L.Y(0.5), L.X(cur.hi) + 1, L.Y(0.5), { color: c.purple, width: 8 });
            g.text('tail +', L.X(cur.lo) - 10, L.Y(0.5) - 22, { font: 'mono', size: 16, color: c.coral, align: 'right' });
            g.text('tail −', L.X(cur.hi) + 10, L.Y(0.5) - 22, { font: 'mono', size: 16, color: c.teal });
            g.text('bracket on E', L.x, L.y - 26, { font: 'heading', size: 19, color: c.fg2 });
            const F = g.frame(150, 300, 560, 300, [-2.6, 2.6], [0, 2.4]);
            const xs = [], Vs = [];
            for (let i = 0; i <= 300; i++) { const x = -2.6 + 5.2 * i / 300; xs.push(x); Vs.push(QUARTIC(x)); }
            g.potential(F, xs, Vs, { alpha: 0.5 });
            const Em = k ? cur.m : 0.5;
            g.hline(F, Em, { color: c.gold, width: 1, alpha: 0.6 });
            trialPath(g, F, QUARTIC, -6, 6, Em, { amp: 0.32, clamp: 1.0, color: c.gold });
            g.tex('vq', 'V = \\tfrac14 x^4', F.X(0), F.Y(2.15), { size: 22, color: c.fg2 });
            g.text('step     trial E      tail', 850, 178, { font: 'mono', size: 18, color: c.fg3 });
            const first = Math.max(1, k - 9);
            for (let j = first; j <= k; j++) {
              const p = st.steps[j - 1], y = 214 + (j - first) * 34, on = j === k;
              g.text(String(j).padStart(2, ' ') + '     ' + p.m.toFixed(6) + '      ' + (p.sg > 0 ? '+' : '−'), 850, y, { font: 'mono', size: 19, color: on ? c.gold : c.fg2 });
            }
            if (k === 20) g.tex('res', 'E_1 = 0.420805', 1005, 590, { size: 30, color: c.gold });
          }
        },
        say: ['Now turn this into an algorithm, on the quartic well, V equals x to the fourth over four, which has no exact solution. Pick two energies whose tails run off in opposite directions: an allowed energy lies between them.', 'Try the midpoint. Whichever half still has tails of opposite sign contains the allowed energy, so keep that half and throw the other away.', 'Each step halves the bracket. Twenty steps pin down the ground-state energy of this well to six digits, a number no formula gives.']
      },
      {
        show: {
          type: 'eq', title: 'How fast bisection closes in',
          lines: [
            { tex: 'w_n = \\frac{w_0}{2^n}', note: 'the bracket width after $n$ halvings', at: 1 },
            { tex: 'w_0 = 0.6, \\quad w_n < 10^{-6} \\quad\\Longrightarrow\\quad 2^n > 6\\times10^{5}', at: 2 },
            { tex: 'n > \\log_2(6\\times10^{5}) = 19.2 \\quad\\Longrightarrow\\quad n = 20', note: 'take the logarithm, base two', at: 3, box: true },
            { tex: '\\log_{10}2 \\approx 0.3', note: 'decimal digits gained per step', at: 4 }
          ]
        },
        say: ['How many steps does bisection need?', 'Each step halves the bracket, so after n steps its width is the starting width divided by two to the n.', 'Starting from a bracket six tenths wide, a width below one millionth needs two to the n to exceed six hundred thousand.', 'Take the logarithm, base two. N must exceed nineteen point two, so twenty steps suffice.', 'In words: each halving gains about three tenths of a decimal digit. It is slow but certain, and it cannot fail once two tails disagree.'],
        hold: 1
      },
      {
        section: 'One step of the recipe',
        show: {
          type: 'eq', title: 'The step a computer takes', size: 'sm',
          lines: [
            { tex: '\\psi(x \\pm h) = \\psi \\pm h\\psi\' + \\frac{h^2}{2}\\psi\'\' \\pm \\frac{h^3}{6}\\psi\'\'\' + \\frac{h^4}{24}\\psi\'\'\'\' \\pm \\cdots', note: 'Taylor series about $x$', at: 1 },
            { tex: '\\psi(x + h) + \\psi(x - h) = 2\\psi(x) + h^2\\psi\'\'(x) + O(h^4)', note: 'add: the odd powers cancel', at: 2 },
            { tex: '\\psi_{j+1} = 2\\psi_j - \\psi_{j-1} + h^2f_j\\,\\psi_j, \\qquad f = \\frac{2m}{\\hbar^2}(V - E)', note: 'substitute $\\psi\'\' = f\\psi$', at: 3, box: true },
            { tex: '\\text{Numerov: also cancel the } h^4 \\text{ term}', note: 'what the simulations here use', at: 4 }
          ]
        },
        say: ['Finally, the step a computer actually takes. It works on a grid of points, a distance h apart.', 'Write the Taylor series of psi at x plus h and at x minus h. They share the even powers of h, and have opposite signs on the odd powers.', 'Add them, and the odd powers cancel: psi at x plus h, plus psi at x minus h, is two psi of x plus h squared psi double prime, up to terms of order h to the fourth.', 'Put in the equation, psi double prime equals f psi, where f is two m over h-bar squared, times V minus E. Each new value then follows from the two before it: the recipe in working form.', 'A refinement called Numerov’s method also cancels the h to the fourth term, at no extra cost. It is what the simulations in this lesson use.']
      },
      {
        show: {
          type: 'cards', title: 'Shooting in practice', cols: 3,
          cards: [
            { k: '01 · START', head: 'Begin where $\\psi$ is tiny', body: 'Start deep in a forbidden region with $\\psi = 0$. Any wrong mixture there decays as you integrate toward the well.', at: 1 },
            { k: '02 · CAUTION', head: 'The tail is a magnifier', body: 'The growing exponential magnifies the smallest error in the energy. Energies are easy to locate, but no trial solution can be trusted far past the last turning point.', at: 2 },
            { k: '03 · MATCHING', head: 'Shoot from both ends', body: 'Careful codes integrate from each side to a meeting point and adjust $E$ until $\\psi\'/\\psi$ agrees there: the matching of Lesson 2.16, done numerically.', at: 3 }
          ]
        },
        say: ['Three practical notes.', 'Start deep in a forbidden region. Any wrong mixture there dies away as you integrate toward the well.', 'The growing exponential is a magnifier. It makes energies easy to locate, but no trial solution can be trusted far past the last turning point.', 'So careful codes shoot from both ends toward a meeting point, and adjust E until the ratio of slope to value agrees there. That is the matching of Lesson 2.16, done numerically.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The time-independent equation is a recipe: $\\psi$ and $\\psi\'$ at one point fix $\\psi$ everywhere, at any $E$.',
            'In allowed regions $\\psi$ bends toward the axis; in forbidden ones it bends away, and only decay is acceptable.',
            'At a wrong energy the tail runs away. It changes sign at each allowed energy, where the node count steps up, so $\\psi_n$ has $n - 1$ nodes.',
            'Bisection on the sign of the tail finds each energy to any accuracy.'
          ]
        },
        say: ['To recap.', 'The time-independent equation is a recipe: two starting numbers fix psi everywhere, at any energy.', 'In allowed regions psi bends toward the axis and oscillates. In forbidden regions it bends away, and only the decaying exponential is acceptable.', 'At a wrong energy the tail runs away. It changes sign at each allowed energy, where the node count steps up, so the n th state has n minus one nodes.', 'And bisection on the sign of the tail finds each energy as accurately as you like. Next, Unit 3 steps back to the structure under all of this: states as vectors, and observables as operators.']
      }
    ],
    explore: [
      {
        sim: 'eigenstates', title: 'Shooting for bound states',
        config: { preset: 'harmonic', presets: ['harmonic', 'finite', 'quartic', 'linear'], mode: 'shoot', count: 6 },
        intro: 'In **Shooting** mode the sim integrates $\\psi\'\' = 2(V - E)\\psi$ with Numerov’s method, in units with $\\hbar = m = 1$, starting from $\\psi = 0$ at the left edge, at the trial energy set by the slider. Faint lines mark the true levels, and the message at the top right reports what the tail does. Switch to **Energy levels** mode to check your answers.',
        tasks: [
          '**Harmonic.** Set the trial energy near $0.3$ and raise it slowly. Record each energy at which the tail changes sign, and compare your list with $\\tfrac12, \\tfrac32, \\tfrac52, \\ldots$',
          '**Quartic.** Bisect by hand: start from the bracket $0.2$ to $0.8$ and use only the direction of the tail. How many trials do you need to find the ground-state energy to two decimal places? Predict the number first.',
          '**Finite well.** Sit just below an allowed energy, then just above it. Where does the new node appear, and where does it move as $E$ keeps rising?',
          '**Bouncing ball,** a wall at $x = 0$ with $V = x$ beyond it. Predict the number of nodes of the third state, then find its energy by shooting and check it in **Energy levels** mode.'
        ]
      }
    ],
    examples: [
      {
        title: 'Shooting on a grid, exactly',
        prompt: 'Shoot across an infinite well of width $a$ on a grid of $N$ steps, $h = a/N$, using the recipe $\\psi_{j+1} = 2\\psi_j - \\psi_{j-1} + h^2f\\psi_j$ with $\\psi_0 = 0$. Work in units $\\hbar = m = a = 1$, where inside the well $f = -2E$. Find every energy for which $\\psi_N = 0$, and compare with the exact $n^2\\pi^2/2$.',
        steps: [
          '**Simplify the recipe.** With $f = -2E$ constant, $\\psi_{j+1} = c\\,\\psi_j - \\psi_{j-1}$, where $c = 2 - 2Eh^2$.',
          '**Guess a sine.** Try $\\psi_j = \\sin(j\\theta)$. The identity $\\sin\\big((j + 1)\\theta\\big) + \\sin\\big((j - 1)\\theta\\big) = 2\\cos\\theta\\,\\sin(j\\theta)$ shows that it obeys the recipe when $c = 2\\cos\\theta$.',
          '**Left wall.** $\\psi_0 = \\sin 0 = 0$, as required.',
          '**Right wall.** $\\psi_N = \\sin(N\\theta) = 0$ requires $\\theta = n\\pi/N$ for a whole number $n$.',
          '**Energies.** $2 - 2Eh^2 = 2\\cos(n\\pi/N)$ gives $E_n = \\dfrac{1 - \\cos(n\\pi/N)}{h^2} = 2N^2\\sin^2\\dfrac{n\\pi}{2N}$.',
          '**Numbers.** For $N = 5$, $E_1 = 50\\sin^2(\\pi/10) = 4.775$, 3 percent below $\\pi^2/2 = 4.935$. For $N = 20$, $E_1 = 4.925$, only 0.2 percent below.',
          '**The limit.** For small angles $\\sin u \\approx u$, so $E_n \\approx 2N^2(n\\pi/2N)^2 = n^2\\pi^2/2$: the grid recovers the exact energies as $h \\to 0$, fastest for the lowest levels.'
        ],
        takeaway: 'On a grid the shooting condition picks out exact grid energies, $2N^2\\sin^2(n\\pi/2N)$. They match the true ones only while a wavelength spans many grid points.'
      },
      {
        title: 'Reading a shooting run',
        prompt: 'A shooting code, started with $\\psi = 0$ and a positive slope far to the left, reports for an unknown well: at $E = 1.0$, tail $+$ and 0 nodes; at $2.0$, tail $-$ and 1 node; at $3.0$, tail $-$ and 1 node; at $4.0$, tail $+$ and 2 nodes. Locate the levels, then refine the lowest one.',
        steps: [
          '**Use the node count.** At $E = 1.0$ there are no nodes, so no level lies below $1.0$. At $2.0$ there is one, so exactly one level lies below $2.0$: $1.0 < E_1 < 2.0$.',
          '**Again.** The count stays at 1 at $3.0$, so no level lies between $2.0$ and $3.0$. It reaches 2 at $4.0$, so $3.0 < E_2 < 4.0$.',
          '**Check with the tails.** The tail changes sign between $1.0$ and $2.0$ and between $3.0$ and $4.0$, exactly where the count steps up.',
          '**Bisect.** Suppose the code reports tail $-$ at $1.5$ and tail $+$ at $1.25$. Then $1.25 < E_1 < 1.5$, a bracket $0.25$ wide.',
          '**How many more steps?** To pin $E_1$ within $\\pm 0.001$, the width must fall below $0.002$: $0.25/2^n < 0.002$ needs $2^n > 125$, so $n = 7$ more halvings.',
          '**Interpret.** Node counts tell you which level you are near; tail signs bracket it; bisection finishes the job. No formula for the potential was needed at any step.'
        ],
        takeaway: 'The node count identifies the level, the sign of the tail brackets its energy, and each halving of the bracket gains about a third of a digit.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Which way it bends',
        prompt: 'At a point where $V(x) > E$ and $\\psi(x) < 0$, which statement is true?',
        choices: ['$\\psi\'\' < 0$: the graph curves downward, away from the axis', '$\\psi\'\' > 0$: the graph curves back toward the axis', '$\\psi\'\' = 0$ there', '$\\psi$ must be increasing there'],
        answer: 0,
        why: ['Right: $\\psi\'\' = \\tfrac{2m}{\\hbar^2}(V - E)\\psi$ is a positive number times a negative one.', 'That happens where $E > V$, in an allowed region.', 'Only at a turning point, where $V = E$, or where $\\psi = 0$.', 'The sign of $\\psi\'\'$ says nothing about the sign of $\\psi\'$.'],
        hints: ['Look at the sign of each factor in $\\psi\'\' = \\tfrac{2m}{\\hbar^2}(V - E)\\psi$.'],
        solution: 'With $V > E$ the factor $V - E$ is positive, and $\\psi < 0$, so $\\psi\'\' < 0$. Below the axis, a negative curvature bends the graph further downward, away from the axis. In a forbidden region the solution always bends away from the axis, on either side of it.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Counting nodes',
        prompt: 'How many nodes does the fifth bound state of a one-dimensional well have?',
        answer: 4, tolAbs: 0.01,
        hints: ['The $n$th state has $n - 1$ nodes.'],
        solution: 'The ground state has none, and each level up adds one, so the fifth state has $5 - 1 = 4$ nodes.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Halvings',
        prompt: 'A bracket $0.50$ wide contains one allowed energy. How many bisection steps make it narrower than $0.001$?',
        answer: 9, tolAbs: 0.01,
        hints: ['After $n$ steps the width is $0.50/2^n$.'],
        solution: 'We need $0.50/2^n < 0.001$, so $2^n > 500$. Since $2^8 = 256$ and $2^9 = 512$, nine steps suffice.'
      },
      {
        id: 'p4', level: 2, type: 'choice', tag: 'Which way the tail runs',
        prompt: 'A code starts with $\\psi = 0$ and a positive slope far to the left. Just below the ground-state energy, its tail runs off to $+\\infty$. Where does the tail run just below the third allowed energy, $E_3$?',
        choices: ['To $+\\infty$', 'To $-\\infty$', 'To zero', 'It oscillates without growing'],
        answer: 0,
        why: ['Right: the tail changes sign at $E_1$ and again at $E_2$, so just below $E_3$ it is back to $+\\infty$.', 'That is the behavior between $E_1$ and $E_2$, or between $E_3$ and $E_4$.', 'Only at an allowed energy does the tail go to zero.', 'Beyond the last turning point the growing exponential always takes over at a wrong energy.'],
        hints: ['The tail changes sign each time $E$ crosses an allowed energy. How many have been crossed on the way from below $E_1$ to just below $E_3$?'],
        solution: 'Below $E_1$ the tail runs to $+\\infty$. Crossing $E_1$ flips it to $-\\infty$, and crossing $E_2$ flips it back to $+\\infty$. Just below $E_3$ it therefore runs to $+\\infty$, and the trial solution has two nodes.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'How fine a grid',
        prompt: 'Using the first worked example, the grid energies of the infinite well are $E_1 = 2N^2\\sin^2(\\pi/2N)$ for $N$ steps, in units with $\\hbar = m = a = 1$. What is the smallest $N$ for which $E_1$ is within 1 percent of $\\pi^2/2$?',
        answer: 10, tolAbs: 0.01,
        hints: ['Write $E_1/(\\pi^2/2) = \\big(\\sin u/u\\big)^2$ with $u = \\pi/2N$.', 'You need $(\\sin u/u)^2 \\ge 0.99$. Try $N = 9$ and $N = 10$.'],
        solution: '$E_1/(\\pi^2/2) = (\\sin u/u)^2$ with $u = \\pi/2N$. For $N = 9$, $u = 0.1745$ and the ratio is $0.9899$, just over 1 percent low. For $N = 10$, $u = 0.1571$ and the ratio is $0.9918$. So $N = 10$ grid steps across the well are enough for the ground state.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'Trial solutions',
        prompt: 'A trial energy $E$ is not one of the allowed energies. Which statements about the shooting solution at that energy are true? Select all that apply.',
        choices: ['It solves the time-independent equation at every point.', 'It can be normalized if you integrate over a large enough region.', 'Its number of nodes equals the number of allowed energies below $E$.', 'It is a stationary state the particle could occupy.', 'Its tail runs off to $+\\infty$ or $-\\infty$.'],
        answer: [0, 2, 4],
        hints: ['Every trial solution follows the recipe. What does it fail to do?'],
        solution: 'True: the recipe builds a solution of the equation at any energy. False: its tail grows exponentially, so its norm diverges however large the region. True: the node count is the number of allowed energies below $E$. False: without a normalizable wave function it is not a physical state at all. True: away from an allowed energy the growing exponential takes over, in one direction or the other.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Points per wavelength',
        prompt: 'With the grid formula $E_n = 2N^2\\sin^2(n\\pi/2N)$ for an infinite well ($\\hbar = m = a = 1$) and $N = 50$ steps, what is the highest level $n$ whose grid energy is within 10 percent of the exact $n^2\\pi^2/2$?',
        answer: 17, tolAbs: 0.01,
        hints: ['The ratio $E_n/(n^2\\pi^2/2)$ is $(\\sin u/u)^2$ with $u = n\\pi/2N = n\\pi/100$.', 'Find where $(\\sin u/u)^2$ drops below $0.90$; it happens near $u = 0.55$.'],
        solution: 'The ratio is $(\\sin u/u)^2$ with $u = n\\pi/100$. For $n = 17$, $u = 0.534$ and the ratio is $0.908$; for $n = 18$, $u = 0.565$ and it is $0.898$. So levels up to $n = 17$ are within 10 percent. Level 17 has wavelength $2a/17$, which spans $100/17 \\approx 6$ grid steps: a useful rule of thumb is that a grid needs about six points per wavelength for 10 percent accuracy, and many more for precision.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Two facts that make shooting work',
        prompt: '(a) Show that if a solution of the time-independent equation has $\\psi = 0$ and $\\psi\' = 0$ at the same point, it is zero everywhere. Conclude that at every node the solution really changes sign, so counting nodes is well defined. (b) For an even potential, $V(-x) = V(x)$, explain why shooting outward from $x = 0$ with $\\psi(0) = 1, \\psi\'(0) = 0$ finds exactly the even states, and with $\\psi(0) = 0, \\psi\'(0) = 1$ the odd ones.',
        hints: ['For (a), use the recipe: two starting numbers fix the solution, and $\\psi = 0$ everywhere is one solution with these starting numbers.', 'For (b), show that if $\\psi(x)$ solves the equation, so does $\\psi(-x)$. Compare the starting numbers of $\\psi(x)$ and $\\pm\\psi(-x)$ at $x = 0$.'],
        solution: '(a) The equation is second order, so $\\psi$ and $\\psi\'$ at one point fix the solution everywhere. The function $\\psi = 0$ solves the equation and has both starting numbers zero, so any solution with $\\psi(x_0) = \\psi\'(x_0) = 0$ is that function. Hence at a node of a nonzero solution $\\psi\' \\ne 0$, the graph crosses the axis with nonzero slope, and $\\psi$ changes sign: nodes are clean crossings, never touches. (b) If $V$ is even and $\\psi(x)$ solves $\\psi\'\' = \\tfrac{2m}{\\hbar^2}(V - E)\\psi$, then $\\chi(x) = \\psi(-x)$ has $\\chi\'\'(x) = \\psi\'\'(-x) = \\tfrac{2m}{\\hbar^2}(V(-x) - E)\\psi(-x) = \\tfrac{2m}{\\hbar^2}(V(x) - E)\\chi(x)$, so it solves the same equation. With $\\psi(0) = 1$, $\\psi\'(0) = 0$, the function $\\psi(-x)$ has the same starting numbers, so by (a) applied to the difference, $\\psi(-x) = \\psi(x)$: the solution is even. With $\\psi(0) = 0$, $\\psi\'(0) = 1$, the function $-\\psi(-x)$ has the same starting numbers, so $\\psi$ is odd. Shooting outward from the center with each start and demanding decay at one end therefore finds the even and the odd states separately, and the symmetry takes care of the other end.'
      }
    ],
    keyIdeas: [
      'The time-independent equation, $\\psi\'\' = \\tfrac{2m}{\\hbar^2}(V - E)\\psi$, is a recipe: two starting numbers fix $\\psi$ everywhere, at any energy. Special energies come from demanding that $\\psi$ die away at both ends.',
      'Where $E > V$ the solution bends toward the axis and oscillates; where $V > E$ it bends away, and only the decaying exponential is acceptable.',
      'The far tail of a trial solution changes sign at each allowed energy, where the node count steps up by one; so $\\psi_n$ has $n - 1$ nodes.',
      'Bisection on the sign of the tail closes in on an energy at about 0.3 decimal digits per step. On a grid, $\\psi_{j+1} = 2\\psi_j - \\psi_{j-1} + h^2f_j\\psi_j$ takes each step, and Numerov’s method refines it.'
    ],
    equations: [
      { label: 'The equation as a recipe', tex: '\\psi\'\' = \\frac{2m}{\\hbar^2}\\,\\big[V(x) - E\\big]\\,\\psi' },
      { label: 'Node theorem', tex: '\\psi_n \\text{ has } n - 1 \\text{ nodes}' },
      { label: 'Grid step', tex: '\\psi_{j+1} = 2\\psi_j - \\psi_{j-1} + h^2f_j\\,\\psi_j, \\quad f = \\frac{2m}{\\hbar^2}(V - E)' },
      { label: 'Bisection', tex: 'w_n = \\frac{w_0}{2^n}' }
    ],
    terms: [
      { term: 'Shooting method', def: 'Finding allowed energies by integrating the equation from one end at a trial energy, and adjusting the energy until the solution meets the condition at the other end.' },
      { term: 'Trial solution', def: 'The solution of the time-independent equation built by the recipe at a chosen energy. At a wrong energy its tail runs off to plus or minus infinity.' },
      { term: 'Node theorem', def: 'In one dimension the $n$th bound state, counting from the ground state, has exactly $n - 1$ nodes; the node count of a trial solution equals the number of allowed energies below its energy.' },
      { term: 'Bisection', def: 'Repeatedly halving an interval on which a quantity changes sign, keeping the half that still contains the change.' },
      { term: 'Numerov’s method', def: 'A three-term grid recipe for $\\psi\'\' = f\\psi$ that cancels the leading error of the simple centered step, at no extra cost.' }
    ],
    further: ['Unit 3 steps back to the structure under all of Unit 2: states as vectors, observables as Hermitian operators, and stationary states as their eigenvectors.', 'Any introduction to numerical methods for differential equations treats shooting, bisection, and Numerov’s method in more depth, including error estimates.']
  });
})();
