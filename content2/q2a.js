/* Part III · Unit 2 · Stationary states, lessons 2.1 to 2.6: separation of variables, stationary states,
   the general solution, the infinite square well (solving it, its states), and expanding a state in the well.
   The well runs from x = 0 to x = a. Canvas scenes draw in the 1280 × 720 stage and are pure functions of s. */
(function () {
  'use strict';
  const PI = Math.PI;

  // ---------------------------------------------------------------- shared helpers
  // Sampled function → linear interpolant.
  function interp(xs, ys) {
    const a = xs[0], h = xs[1] - xs[0], n = xs.length;
    return x => { const t = (x - a) / h, i = Math.floor(t); if (i < 0) return ys[0]; if (i >= n - 1) return ys[n - 1]; const f = t - i; return ys[i] * (1 - f) + ys[i + 1] * f; };
  }
  // A lopsided (Morse) well and its three lowest stationary states, ħ = m = 1. Computed once, shared.
  let MORSE = null;
  function morse(N) {
    if (MORSE) return MORSE;
    const D = 6, al = 0.7, V = x => D * Math.pow(1 - Math.exp(-al * x), 2);
    const r = N.boundStates({ V: V, xmin: -3, xmax: 12, n: 900, count: 3 });
    // fix the sign so each state starts positive on the left
    const psi = r.psi.map(p => { let k = 0; while (k < p.length - 1 && Math.abs(p[k]) < 1e-3) k++; const sg = p[k] < 0 ? -1 : 1; return interp(r.x, Array.from(p, v => v * sg)); });
    MORSE = { V: V, E: r.E, psi: psi };
    return MORSE;
  }
  // A clock face at (cx, cy) of radius R with arrows drawn head to tail; parts = [{re, im, color}] in units of R.
  function clock(g, cx, cy, R, parts, o) {
    o = o || {};
    const c = g.c, a = o.alpha === undefined ? 1 : o.alpha;
    g.circle(cx, cy, R, { color: c.axis, width: 1.2, alpha: 0.8 * a });
    let x = cx, y = cy;
    parts.forEach(p => {
      const x2 = x + p.re * R, y2 = y - p.im * R, len = Math.hypot(x2 - x, y2 - y);
      if (len > 2) g.arrow(x, y, x2, y2, { color: p.color, width: o.width || 2.5, head: Math.min(10, 0.5 * len), alpha: a });
      x = x2; y = y2;
    });
    if (o.sum && parts.length > 1) {
      const len = Math.hypot(x - cx, y - cy);
      if (len > 2) g.arrow(cx, cy, x, y, { color: c.fg, width: 2.5, head: Math.min(10, 0.5 * len), alpha: a });
    }
  }
  const cis = th => [Math.cos(th), Math.sin(th)];
  // The walls of the box [0, 1] in frame F, from the floor y = F.yr[0] (or `floor`) up to the top of the frame.
  function boxWalls(g, F, o) {
    o = o || {};
    const c = g.c, a = o.alpha === undefined ? 1 : o.alpha, floor = o.floor === undefined ? F.yr[0] : o.floor;
    const top = F.y - (o.over || 0), yb = F.Y(floor);
    g.rect(F.X(F.xr[0]), top, F.X(0) - F.X(F.xr[0]), yb - top, { fill: c.potential, alpha: 0.8 * a });
    g.rect(F.X(1), top, F.X(F.xr[1]) - F.X(1), yb - top, { fill: c.potential, alpha: 0.8 * a });
    g.line(F.X(0), top, F.X(0), yb, { color: c.potentialLine, width: 2, alpha: a });
    g.line(F.X(1), top, F.X(1), yb, { color: c.potentialLine, width: 2, alpha: a });
    if (o.labels !== false) {
      g.text('0', F.X(0), yb + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a });
      g.text('a', F.X(1), yb + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a });
    }
  }
  const wpsi = (n, x) => Math.SQRT2 * Math.sin(n * PI * x); // well states with a = 1

  // ======================================================================= 2.1
  QM.lesson({
    id: 'q2l1',
    title: 'Separation of variables',
    hook: 'Look for solutions with a single energy and the equation splits in two: a turning phase in time, and an eigenvalue equation in space.',
    objectives: [
      'Explain why, for a potential that does not change in time, it makes sense to try $\\Psi(x,t) = \\psi(x)\\,\\varphi(t)$.',
      'Separate the Schrödinger equation step by step into an equation for $\\varphi(t)$ and the time-independent Schrödinger equation.',
      'Solve the time equation, $\\varphi(t) = e^{-iEt/\\hbar}$, and read $\\hat H\\psi = E\\psi$ as an eigenvalue equation whose eigenvalues are the allowed energies.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.1', title: 'Separation of variables', sub: 'One hard equation becomes two easier ones' },
        say: ['Welcome to Unit 2.', 'In Unit 1 we met the Schrödinger equation and learned what its solutions mean. Now we start solving it.', 'This lesson finds the simplest kind of solution, and splits one hard equation into two easier ones.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The equation, and a guess: $\\Psi = \\psi(x)\\,\\varphi(t)$', 'Substitute, then separate the variables', 'Why both sides equal one constant, $E$', 'The time part: a turning phase', 'The space part: an eigenvalue equation'] },
        say: ['Here is the plan.', 'We write down the equation and guess a solution: a function of position times a function of time.', 'We substitute the guess and separate the variables.', 'We see why both sides must equal one constant, which turns out to be an energy.', 'We solve for the time part, a turning phase.', 'And we find that the space part is an eigenvalue equation.'],
        hold: 1
      },
      {
        section: 'The equation',
        show: {
          type: 'eq', title: 'The equation we want to solve',
          lines: [
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = -\\frac{\\hbar^2}{2m}\\,\\pdv{^2\\Psi}{x^2} + V(x)\\,\\Psi', note: 'the Schrödinger equation (Lesson 1.3)', at: 1 },
            { tex: '\\Psi(x,t): \\text{ the wave function}, \\qquad m: \\text{ the mass}, \\qquad \\hbar = \\frac{h}{2\\pi}', size: 30, at: 2 },
            { tex: 'V(x): \\text{ the potential energy, the same at every time}', size: 30, box: true, at: 3 }
          ]
        },
        say: ['Start with the equation we want to solve.', 'This is the Schrödinger equation of Lesson 1.3. On the left, i h bar times the time derivative of psi. On the right, the kinetic term with the second derivative in space, plus the potential energy times psi.', 'Capital psi is the wave function, m is the mass of the particle, and h bar is Planck’s constant divided by two pi.', 'One assumption runs through this whole unit: the potential energy V depends on position only. It does not change in time.']
      },
      {
        show: {
          type: 'canvas', title: 'Recall: separation of variables (Lesson M4.5)',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(180, 250, 780, 260, [-0.06, 1.06], [-1.3, 1.3]);
            const a0 = g.alpha(s, 0, 0.6);
            // posts and the resting line
            g.line(F.X(0), F.Y(-1.25), F.X(0), F.Y(1.25), { color: c.potentialLine, width: 3, alpha: a0 });
            g.line(F.X(1), F.Y(-1.25), F.X(1), F.Y(1.25), { color: c.potentialLine, width: 3, alpha: a0 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.2, alpha: a0 });
            // the fixed shape X(x) and the moving string X(x) T(t)
            const a1 = g.alpha(s, 1, 0.8), a2 = g.alpha(s, 2, 0.8);
            const om = 2.4, T = s.cue >= 2 ? Math.cos(om * (s.T - s.cues[2])) : 1;
            g.fn(F, x => Math.sin(PI * x), { from: 0, to: 1, color: c.fg3, width: 2, alpha: 0.8 * a1 });
            g.fn(F, x => -Math.sin(PI * x), { from: 0, to: 1, color: c.fg3, width: 2, alpha: 0.8 * a2 });
            g.fn(F, x => T * Math.sin(PI * x), { from: 0, to: 1, color: c.purple, width: 3.5, alpha: Math.max(a1, a2) });
            g.tex('sep', 'u(x,t) = X(x)\\,T(t)', 640, 190, { size: 40, alpha: a1 });
            g.tex('xl', 'X(x)', F.X(0.5), F.Y(1.0) - 26, { size: 28, color: c.fg2, alpha: a1 });
            // T(t) meter on the right
            if (a2 > 0) {
              const mx = 1070, my = F.Y(0);
              g.line(mx, F.Y(-1), mx, F.Y(1), { color: c.axis, width: 2, alpha: a2 });
              g.dot(mx, F.Y(T), { r: 9, color: c.gold, alpha: a2 });
              g.tex('tl', 'T(t)', mx + 22, my, { size: 28, color: c.gold, anchor: 'w', alpha: a2 });
            }
            g.md('cap', 'One partial differential equation became two ordinary ones, for $X(x)$ and for $T(t)$.', 640, 600, { size: 25, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Recall a method from Lesson M4.5, called separation of variables.', 'There we solved equations like the wave equation for a string by guessing a product: a function of position alone, X of x, times a function of time alone, T of t.', 'In such a solution the shape never changes. Time only scales it up and down, as on this string.', 'The guess turned one partial differential equation into two ordinary ones. We now make the same move on the Schrödinger equation.']
      },
      {
        section: 'Separating',
        show: {
          type: 'eq', title: 'The guess, and its derivatives',
          lines: [
            { tex: '\\Psi(x,t) = \\psi(x)\\,\\varphi(t)', note: 'lower-case $\\psi$: a shape in space; $\\varphi$: a function of time', at: 1 },
            { tex: '\\pdv{\\Psi}{t} = \\psi(x)\\,\\dv{\\varphi}{t}', note: '$\\psi$ does not depend on $t$, so it comes out of the time derivative', at: 2 },
            { tex: '\\pdv{^2\\Psi}{x^2} = \\dv{^2\\psi}{x^2}\\;\\varphi(t)', note: '$\\varphi$ does not depend on $x$, so it comes out of the space derivatives', at: 3 }
          ]
        },
        say: ['Here is the guess.', 'Suppose the wave function is a product: lower-case psi, a function of x alone, times phi, a function of t alone.', 'Take the time derivative. Lower-case psi does not depend on time, so it acts as a constant and comes straight out. Only phi gets differentiated.', 'The space derivatives work the other way around. Phi does not depend on x, so it comes out, and only psi gets differentiated, twice.']
      },
      {
        show: {
          type: 'eq', title: 'Substitute, then divide by $\\psi\\varphi$', size: 'sm',
          lines: [
            { tex: 'i\\hbar\\,\\psi\\,\\dv{\\varphi}{t} = -\\frac{\\hbar^2}{2m}\\,\\dv{^2\\psi}{x^2}\\,\\varphi + V\\psi\\,\\varphi', note: 'substitute both derivatives', at: 0 },
            { tex: '\\frac{1}{\\psi\\varphi}\\Big(i\\hbar\\,\\psi\\,\\dv{\\varphi}{t}\\Big) = \\frac{1}{\\psi\\varphi}\\Big(-\\frac{\\hbar^2}{2m}\\,\\dv{^2\\psi}{x^2}\\,\\varphi + V\\psi\\varphi\\Big)', note: 'divide both sides by $\\psi\\varphi$', at: 2 },
            { tex: '\\purple{i\\hbar\\,\\frac{1}{\\varphi}\\,\\dv{\\varphi}{t}} = \\teal{-\\frac{\\hbar^2}{2m}\\,\\frac{1}{\\psi}\\,\\dv{^2\\psi}{x^2} + V(x)}', box: true, note: 'left: only $t$. Right: only $x$.', at: 3 }
          ]
        },
        say: ['Put both derivatives into the Schrödinger equation.', 'Every term now contains both psi and phi.', 'So divide both sides by psi times phi. We can do this wherever that product is not zero.', 'On the left, psi cancels. In each term on the right, phi cancels. What remains has a striking form: the purple side depends only on t, and the teal side depends only on x.']
      },
      {
        show: {
          type: 'canvas', title: 'A function of $t$ equals a function of $x$',
          draw(g, s) {
            const c = g.c, E = 0.62;
            const L = g.frame(110, 210, 470, 300, [0, 6], [-0.2, 1.4]);
            const R = g.frame(700, 210, 470, 300, [0, 6], [-0.2, 1.4]);
            const a0 = g.alpha(s, 0, 0.6);
            [L, R].forEach((F, k) => {
              g.line(F.x, F.Y(-0.2), F.x + F.w, F.Y(-0.2), { color: c.axis, width: 1.5, alpha: a0 });
              g.text(k ? 'x →' : 't →', F.x + F.w, F.Y(-0.2) + 24, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a0 });
            });
            g.md('lt', 'Left side: a function of $t$ only', L.x, L.y - 40, { size: 24, color: c.purple, anchor: 'w', alpha: a0 });
            g.md('rt', 'Right side: a function of $x$ only', R.x, R.y - 40, { size: 24, color: c.teal, anchor: 'w', alpha: a0 });
            // before the argument: could either side vary?
            // before the argument: could either side vary? (each wiggle passes through the value E at the held point)
            const x0 = 2.1, t0 = 3.6;
            const wl = t => 0.38 * Math.sin(1.7 * t + 0.4) + 0.16 * Math.sin(3.9 * t), wr = x => 0.3 * Math.sin(2.2 * x + 2) - 0.2 * Math.cos(1.3 * x);
            const wigL = t => E + wl(t) - wl(t0), wigR = x => E + wr(x) - wr(x0);
            const fadeL = 1 - g.alpha(s, 1, 1.2), fadeR = 1 - g.alpha(s, 2, 1.2);
            g.fn(L, wigL, { color: c.fg3, width: 2, alpha: a0 * fadeL });
            g.fn(R, wigR, { color: c.fg3, width: 2, alpha: a0 * fadeR });
            if (s.cue < 1) { g.text('?', L.X(5.6), L.Y(1.25), { size: 34, color: c.fg3, alpha: a0 }); g.text('?', R.X(5.6), R.Y(1.25), { size: 34, color: c.fg3, alpha: a0 }); }
            const a3 = g.alpha(s, 3, 0.6);
            if (a3 > 0) {
              g.line(L.x - 10, L.Y(E), R.x + R.w + 10, R.Y(E), { color: c.gold, width: 2, alpha: 0.85 * a3 });
              g.tex('E', 'E', 640, L.Y(E) - 28, { size: 40, color: c.gold, alpha: a3 });
              g.md('cap', 'Both sides equal one and the same constant.', 640, 600, { size: 26, color: c.fg2, alpha: a3 });
            }
            // cue 1: hold x fixed at x0, let t run: the left side traces a flat line
            if (s.cue >= 1) {
              const a1 = g.alpha(s, 1, 0.5), pr = s.cue === 1 ? g.U.easeInOut((s.T - s.cues[1]) / 3.2) : 1;
              g.vline(R, x0, { color: c.teal, width: 1.5, y0: -0.2, y1: 1.35, alpha: a1 * (s.cue === 1 ? 1 : 0.4) });
              g.dot(R.X(x0), R.Y(E), { r: 8, color: c.teal, alpha: a1 });
              g.fn(L, () => E, { color: c.purple, width: 3.5, upto: pr, alpha: a1 });
              if (s.cue === 1) g.dot(L.X(6 * pr), L.Y(E), { r: 8, color: c.purple });
            }
            // cue 2: hold t fixed, move x: the right side traces a flat line
            if (s.cue >= 2) {
              const a2 = g.alpha(s, 2, 0.5), pr = s.cue === 2 ? g.U.easeInOut((s.T - s.cues[2]) / 3.0) : 1;
              g.vline(L, t0, { color: c.purple, width: 1.5, y0: -0.2, y1: 1.35, alpha: a2 * (s.cue === 2 ? 1 : 0.4) });
              g.fn(R, () => E, { color: c.teal, width: 3.5, upto: pr, alpha: a2 });
              if (s.cue === 2) g.dot(R.X(6 * pr), R.Y(E), { r: 8, color: c.teal });
            }
          }
        },
        say: ['The left side depends only on t. The right side depends only on x. Yet the two are equal for every x and every t.', 'Hold x fixed and let time run. The right side cannot change, because nothing in it depends on time. So the left side cannot change either: it traces a flat line.', 'Now hold t fixed and move x. The same argument says the right side cannot change.', 'So both sides equal one and the same constant. We call it E, for reasons we will see in a moment.'],
        hold: 1,
        ask: { q: 'Why must both sides of the separated equation equal a constant?', choices: ['Because energy is always conserved', 'Because a function of $t$ alone can equal a function of $x$ alone, for every $x$ and $t$, only if both are one constant', 'Because the potential is zero', 'Because $\\psi$ and $\\varphi$ are normalized'], answer: 1, explain: 'Changing $t$ cannot change the right side, and changing $x$ cannot change the left side. The only way the two stay equal everywhere is for both to be a single constant. Nothing about energy conservation or normalization was used.' }
      },
      {
        section: 'The time part',
        show: {
          type: 'eq', title: 'Solving the time equation',
          lines: [
            { tex: 'i\\hbar\\,\\frac{1}{\\varphi}\\,\\dv{\\varphi}{t} = E', at: 1 },
            { tex: '\\dv{\\varphi}{t} = \\frac{E}{i\\hbar}\\,\\varphi = -\\frac{iE}{\\hbar}\\,\\varphi', note: 'multiply by $\\varphi$, divide by $i\\hbar$, and use $1/i = i/i^2 = -i$', at: 2 },
            { tex: '\\varphi(t) = C\\,e^{-iEt/\\hbar}', note: 'recall Lesson M4.1: $\\dv{y}{t} = ky$ gives $y = Ce^{kt}$', at: 3 },
            { tex: '\\varphi(t) = e^{-iEt/\\hbar}', box: true, note: 'fold the constant $C$ into $\\psi$', at: 4 }
          ]
        },
        say: ['First, the time side.', 'Set it equal to E.', 'Multiply by phi and divide by i h bar. Since one over i is minus i, this says: d phi d t equals minus i E over h bar, times phi.', 'This is the equation of Lesson M4.1, a derivative proportional to the function itself. Its solution is an exponential, C times e to the minus i E t over h bar.', 'The constant C can be folded into psi, since only the product matters. So phi equals e to the minus i E t over h bar.']
      },
      {
        show: {
          type: 'canvas', title: 'The time part is a turning clock',
          draw(g, s) {
            const c = g.c, R = 92, w = 0.75;
            // cue 0: a still arrow at angle theta on the unit circle
            const a0 = g.alpha(s, 0, 0.6), still = 1 - g.alpha(s, 1, 0.6);
            if (a0 * still > 0) {
              const cx = 240, cy = 245, th = 0.75;
              g.ctx.globalAlpha = a0 * still;
              g.circle(cx, cy, R, { color: c.axis, width: 1.5 });
              g.line(cx - R - 14, cy, cx + R + 14, cy, { color: c.grid, width: 1 });
              g.arrow(cx, cy, cx + R * Math.cos(th), cy - R * Math.sin(th), { color: c.fg, width: 3.5, head: 14 });
              g.ctx.beginPath(); g.ctx.strokeStyle = c.gold; g.ctx.lineWidth = 2; g.ctx.arc(cx, cy, 34, -th, 0); g.ctx.stroke();
              g.ctx.globalAlpha = 1;
            }
            g.tex('th', '\\theta', 240 + 52, 245 - 20, { size: 26, color: c.gold, alpha: a0 * still });
            g.tex('pt', 'e^{i\\theta}', 240 + R * Math.cos(0.75) + 16, 245 - R * Math.sin(0.75) - 14, { size: 26, alpha: a0 * still, anchor: 'w' });
            [[1, 245, 'E', c.purple], [3, 495, '3E', c.teal]].forEach(([k, cy, lab, col], j) => {
              const a = g.alpha(s, j === 0 ? 1 : 3, 0.6);
              if (a <= 0) return;
              const cx = 240, t = s.T - (s.cues[j === 0 ? 1 : 3] || 0), th = -k * w * t;
              g.ctx.globalAlpha = a;
              g.circle(cx, cy, R, { color: c.axis, width: 1.5 });
              g.line(cx - R - 14, cy, cx + R + 14, cy, { color: c.grid, width: 1 });
              const tx = cx + R * Math.cos(th), ty = cy - R * Math.sin(th);
              g.arrow(cx, cy, tx, ty, { color: col, width: 3.5, head: 14 });
              // the vertical position of the tip, traced to the right as time runs
              const x0 = 410, len = 740, span = 8, pts = [];
              for (let i = 0; i <= 240; i++) { const tau = span * i / 240; if (tau > t) break; pts.push([x0 + len * i / 240, cy - R * Math.sin(-k * w * (t - tau))]); }
              if (pts.length > 1) g.poly(pts, { color: col, width: 2.5 });
              g.line(tx, ty, x0, ty, { color: c.fg3, width: 1 });
              g.dot(x0, ty, { r: 6, color: col });
              g.ctx.globalAlpha = 1;
              g.tex('lab' + j, lab, cx - R - 40, cy - R + 6, { size: 34, color: col, alpha: a, anchor: 'e' });
            });
            g.tex('eu', 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta', 780, 245, { size: 34, alpha: a0 * still });
            g.md('tr', 'Height of the arrow tip over the last few seconds', 780, 130, { size: 22, color: c.fg3, alpha: g.alpha(s, 1) });
            g.md('one', 'Length always $1$: only the phase changes.', 780, 660, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['What does this factor look like? Recall Euler’s formula from Lesson M1.3: e to the i theta is the point on the unit circle at angle theta.', 'Here the angle is minus E t over h bar. As time runs the angle grows more negative, so the arrow turns clockwise, at angular frequency E over h bar.', 'Its length is always one. The factor changes only the phase, never the size.', 'A larger E means a faster clock. The teal arrow has three times the energy, so it turns three times as fast.']
      },
      {
        show: {
          type: 'eq', title: 'Why the constant is called $E$',
          lines: [
            { tex: '\\frac{Et}{\\hbar} \\text{ is an angle} \\;\\;\\Longrightarrow\\;\\; [E] = \\frac{[\\hbar]}{[t]} = \\frac{\\text{J·s}}{\\text{s}} = \\text{J}', note: 'an exponent must be a pure number', at: 1 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\frac{1}{\\psi}\\,\\dv{^2\\psi}{x^2} + V(x) \\;\\text{ has the units of } V \\text{: energy}', size: 32, at: 2 },
            { tex: '\\omega = \\frac{E}{\\hbar} \\quad\\Longleftrightarrow\\quad E = \\hbar\\,\\omega', box: true, note: 'the relation found for a plane wave in Lesson 1.4', at: 3 }
          ]
        },
        say: ['Why call the constant E? Check its units.', 'An exponent must be a pure number, so E t over h bar is an angle. Then E has the units of h bar over time: joule seconds per second, or joules. E is an energy.', 'The right side agrees: every term there has the units of the potential energy V.', 'And the clock turns at omega equals E over h bar. That is the relation E equals h bar omega, found for a plane wave in Lesson 1.4.']
      },
      {
        section: 'The space part',
        show: {
          type: 'eq', title: 'The time-independent Schrödinger equation',
          lines: [
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\frac{1}{\\psi}\\,\\dv{^2\\psi}{x^2} + V(x) = E', at: 0 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\dv{^2\\psi}{x^2} + V(x)\\,\\psi = E\\,\\psi', box: true, note: 'multiply both sides by $\\psi$', at: 1 },
            { tex: '\\text{unknowns: the function } \\psi(x) \\text{ and the number } E', size: 30, at: 2 }
          ]
        },
        say: ['The space side also equals E.', 'Multiply both sides by psi to clear the fraction. The result is the time-independent Schrödinger equation: minus h bar squared over two m, times psi double prime, plus V psi, equals E psi.', 'It contains no time at all. But notice that it has two unknowns: the function psi, and the number E.', 'For most values of E it has no acceptable solution. Finding the values that work is the main job of this unit.']
      },
      {
        show: {
          type: 'eq', title: 'An eigenvalue equation',
          lines: [
            { tex: '\\hat H \\equiv -\\frac{\\hbar^2}{2m}\\,\\dv{^2}{x^2} + V(x)', note: 'an operator: a rule that turns one function into another (Lesson M5.5)', at: 1 },
            { tex: '\\hat H\\,\\psi = E\\,\\psi', box: true, at: 2 },
            { tex: 'A\\,\\vb{v} = \\lambda\\,\\vb{v}', note: 'the eigenvalue equation for a matrix (Lesson M3.5)', at: 3 }
          ]
        },
        say: ['Give the left side a name.', 'The operator H hat means: take the second derivative, multiply by minus h bar squared over two m, and add V times the function. It is called the Hamiltonian, the energy operator.', 'With it, the equation reads H psi equals E psi. The operator returns psi again, simply multiplied by the number E.', 'You have seen this shape before. In Lesson M3.5, a matrix times a vector v gave back lambda times v. Here the operator plays the matrix, psi the vector, and E the eigenvalue.', 'So the allowed energies are the eigenvalues of the Hamiltonian, and the matching psi are its eigenfunctions.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'What being an eigenfunction looks like',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 200, 980, 330, [-3.2, 3.2], [-2.4, 2.4]);
            g.grid(F, { yticks: [0], xticks: false, alpha: g.alpha(s, 0) });
            g.text('ħ = m = 1,  V = 0', F.x + F.w, F.y - 14, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: g.alpha(s, 0) });
            // sine (cues 0-1) crossfades to a bell curve (cue 2)
            const b = s.cue >= 2 ? g.ease((s.T - s.cues[2]) / 1.2) : 0, a = 1 - b;
            const sinF = x => Math.sin(2 * x), sinH = x => 2 * Math.sin(2 * x);
            const gF = x => 1.5 * Math.exp(-x * x), gH = x => 1.5 * (1 - 2 * x * x) * Math.exp(-x * x);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.8);
            g.fn(F, sinF, { color: c.purple, width: 3, alpha: a * a0 });
            g.fn(F, sinH, { color: c.gold, width: 3, alpha: a * a1 });
            g.fn(F, gF, { color: c.purple, width: 3, alpha: b });
            g.fn(F, gH, { color: c.gold, width: 3, alpha: b });
            g.tex('p1', '\\psi = \\sin 2x', 330, 150, { size: 30, color: c.purple, alpha: a * a0 });
            g.tex('h1', '\\hat H\\psi = -\\tfrac12\\psi\'\' = 2\\sin 2x = 2\\,\\psi', 830, 150, { size: 30, color: c.gold, alpha: a * a1 });
            g.tex('p2', '\\psi = 1.5\\,e^{-x^2}', 330, 150, { size: 30, color: c.purple, alpha: b });
            g.tex('h2', '\\hat H\\psi = 1.5\\,(1 - 2x^2)\\,e^{-x^2}', 830, 150, { size: 30, color: c.gold, alpha: b });
            g.md('v1', 'Same shape, stretched by $2$: an eigenfunction with $E = 2$.', 640, 600, { size: 26, color: c.good, alpha: a * a1 });
            g.md('v2', 'A different shape: no number $E$ works, so not an eigenfunction.', 640, 600, { size: 26, color: c.coral, alpha: b });
          }
        },
        say: ['Here is what that means in a picture. Take no potential, use units where h bar and m equal one, and try the purple function, psi equals the sine of two x.', 'Apply H hat: take minus one half of the second derivative. The gold result is the same sine, stretched by a factor of two. So the sine is an eigenfunction, with E equal to two.', 'Now try a bell-shaped curve. Its gold result has a different shape, and even turns negative at the sides. No single number turns psi into H psi, so this is not an eigenfunction.']
      },
      {
        show: {
          type: 'eq', title: 'Putting the pieces back together',
          lines: [
            { tex: '\\Psi(x,t) = \\psi(x)\\,e^{-iEt/\\hbar}, \\qquad \\hat H\\psi = E\\,\\psi', box: true, at: 0 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = i\\hbar\\Big(-\\frac{iE}{\\hbar}\\Big)\\,\\Psi = E\\,\\Psi', note: 'the derivative brings down $-iE/\\hbar$, and $i(-i) = 1$', at: 1 },
            { tex: '\\hat H\\,\\Psi = \\big(\\hat H\\psi\\big)\\,e^{-iEt/\\hbar} = E\\,\\Psi', note: '$\\hat H$ acts on $x$ only, so the clock passes through it', at: 2 }
          ]
        },
        say: ['Put the pieces back together: a function of x that solves H psi equals E psi, times the clock.', 'Check it in the original equation. On the left, the time derivative brings down minus i E over h bar, and i times minus i is one, leaving E times psi.', 'On the right, H hat acts only on x, so it passes the clock by and turns psi into E psi. Both sides equal E times psi.', 'Solutions of this kind are called stationary states. The next lesson shows why the name fits.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'For a potential that does not change in time, try $\\Psi = \\psi(x)\\,\\varphi(t)$ and divide by $\\psi\\varphi$.',
            'A function of $t$ can equal a function of $x$ everywhere only if both equal one constant, $E$, an energy.',
            'The time part is a clock: $\\varphi(t) = e^{-iEt/\\hbar}$, turning at $\\omega = E/\\hbar$.',
            'The space part is the eigenvalue equation $\\hat H\\psi = E\\psi$: the allowed energies are its eigenvalues.'
          ]
        },
        say: ['To recap.', 'For a potential that does not change in time, we try a function of x times a function of t, and divide by that product.', 'A function of t alone can equal a function of x alone everywhere only if both are one constant, E, an energy.', 'The time part is a clock, e to the minus i E t over h bar, turning at E over h bar.', 'And the space part is the eigenvalue equation H psi equals E psi. The next lesson shows what makes these solutions stationary.']
      }
    ],
    explore: [
      {
        sim: 'q2aEigenTest', title: 'Is it an eigenfunction?',
        config: { potential: 'free', trial: 'sine', p: 2 },
        intro: 'Units: $\\hbar = m = 1$, so $\\hat H = -\\tfrac12\\,\\dv{^2}{x^2} + V(x)$. The top panel shows a trial function $\\psi$ (purple) and the result $\\hat H\\psi$ (gold). The bottom panel shows their ratio $\\hat H\\psi/\\psi$ at each point, left blank near the zeros of $\\psi$. A function is an eigenfunction exactly when that ratio is the same number everywhere, and that number is the energy $E$.',
        tasks: [
          'With **No potential** and the trial $\\sin(px)$, predict the energy for $p = 2$ from $E = p^2/2$, then check the readout. Now move $p$. Is the sine an eigenfunction for every $p$?',
          'Switch the trial to the **bell** $e^{-px^2}$, still with no potential. Can any value of $p$ make the teal ratio flat? Use the formula $\\hat H\\psi/\\psi = p - 2p^2x^2$ to explain what you see.',
          'Switch the potential to **Harmonic** and keep the bell. Slide $p$ until the ratio is flat. Predict the value of $p$ and of $E$ before you find them.',
          'Still in the harmonic potential, choose $x$ · **bell**. Find the $p$ that makes it an eigenfunction and read off $E$. How does it compare with the energy of the bell?',
          'Choose $\\sin 2x + 0.7\\sin px$ with no potential. For which $p$ is the sum an eigenfunction? Explain why a sum of two sines with different wave numbers is not.'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading a clock with numbers',
        prompt: 'A stationary state of an electron has energy $E = 1.50$ eV. Write its time factor, find the angular frequency and the period of the clock, and find the first time $t > 0$ at which the factor equals $+i$. Use $\\hbar = 6.582\\times10^{-16}$ eV·s.',
        steps: [
          '**Write the factor.** $\\varphi(t) = e^{-iEt/\\hbar}$, an arrow of length 1 at angle $-Et/\\hbar$.',
          '**Angular frequency.** $\\omega = E/\\hbar = 1.50/(6.582\\times10^{-16})\\ \\text{s}^{-1} = 2.28\\times10^{15}\\ \\text{s}^{-1}$.',
          '**Period.** One full turn takes $T = 2\\pi/\\omega = 2\\pi\\hbar/E = 2.76\\times10^{-15}$ s, or $2.76$ fs.',
          '**Which way it turns.** The angle $-\\omega t$ decreases, so the arrow turns clockwise, starting from $1$ at $t = 0$.',
          '**Quarter turns.** A quarter turn clockwise from $1$ lands on $e^{-i\\pi/2} = -i$, at $t = T/4$. A half turn lands on $-1$. Three quarters lands on $e^{-3i\\pi/2}$.',
          '**Check the last one.** $e^{-3i\\pi/2} = \\cos\\tfrac{3\\pi}{2} - i\\sin\\tfrac{3\\pi}{2} = 0 - i(-1) = +i$. So the factor first equals $+i$ at $t = \\tfrac34T = 2.07$ fs.',
          '**Check with the formula.** We need $Et/\\hbar = 3\\pi/2$, so $t = 3\\pi\\hbar/(2E) = 3\\pi(6.582\\times10^{-16})/3.00\\ \\text{s} = 2.07\\times10^{-15}$ s. It agrees.'
        ],
        takeaway: 'The clock $e^{-iEt/\\hbar}$ turns clockwise once every $2\\pi\\hbar/E = h/E$. For electron-volt energies that is a few femtoseconds. Keep track of the direction: $-i$ comes before $+i$.'
      },
      {
        title: 'Two candidates for an eigenfunction',
        prompt: 'With no potential, $\\hat H = -\\dfrac{\\hbar^2}{2m}\\dv{^2}{x^2}$. Let $b$ be a fixed length. Decide whether each function is an eigenfunction of $\\hat H$, and if so find $E$: (a) $\\psi_a = \\cos(3x/b) + \\sin(3x/b)$; (b) $\\psi_b = \\cos(3x/b) + \\sin(2x/b)$.',
        steps: [
          '**The test.** $\\psi$ is an eigenfunction if $\\hat H\\psi$ equals one number times $\\psi$, at every $x$.',
          '**Differentiate (a) twice.** $\\psi_a\' = \\tfrac3b\\big[-\\sin(3x/b) + \\cos(3x/b)\\big]$ and $\\psi_a\'\' = -\\tfrac{9}{b^2}\\big[\\cos(3x/b) + \\sin(3x/b)\\big] = -\\tfrac{9}{b^2}\\,\\psi_a$.',
          '**Apply $\\hat H$ to (a).** $\\hat H\\psi_a = -\\dfrac{\\hbar^2}{2m}\\Big(-\\dfrac{9}{b^2}\\Big)\\psi_a = \\dfrac{9\\hbar^2}{2mb^2}\\,\\psi_a$. One number times $\\psi_a$: an eigenfunction, with $E = 9\\hbar^2/(2mb^2)$.',
          '**Differentiate (b) twice.** $\\psi_b\'\' = -\\tfrac{9}{b^2}\\cos(3x/b) - \\tfrac{4}{b^2}\\sin(2x/b)$.',
          '**Apply $\\hat H$ to (b).** $\\hat H\\psi_b = \\dfrac{\\hbar^2}{2mb^2}\\big[9\\cos(3x/b) + 4\\sin(2x/b)\\big]$. The two pieces are multiplied by different numbers, 9 and 4.',
          '**Conclude.** For $\\hat H\\psi_b = E\\psi_b$ we would need $9 = 4$ in units of $\\hbar^2/(2mb^2)$. No single $E$ works, so $\\psi_b$ is not an eigenfunction. At $x = 0$ the ratio $\\hat H\\psi_b/\\psi_b$ is $9$, while at $x = \\pi b/6$, where the cosine vanishes, it is $4$ in those units.'
        ],
        takeaway: 'Adding two eigenfunctions with the same eigenvalue gives another eigenfunction. Adding two with different eigenvalues does not. That second kind of sum will matter a great deal in Lesson 2.3.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Product form',
        prompt: 'Which of these functions of $x$ and $t$ has the separated form $f(x)\\,g(t)$?',
        choices: ['$e^{-x^2}\\cos t$', '$\\sin(x - t)$', '$x + t$', '$e^{-(x - t)^2}$'],
        answer: 0,
        why: ['A function of $x$ times a function of $t$.', '$\\sin(x - t) = \\sin x\\cos t - \\cos x\\sin t$ is a sum of two products, not a single product.', 'A sum, not a product.', 'This is a bump that moves; the $x$ and $t$ dependence cannot be pulled apart into one product.'],
        hints: ['Ask whether you can write the function as one factor that contains only $x$ times one factor that contains only $t$.'],
        solution: 'Only $e^{-x^2}\\cos t$ factors as $f(x)g(t)$, with $f = e^{-x^2}$ and $g = \\cos t$. Its shape never changes; time only scales it. The others mix $x$ and $t$: a moving wave or a moving bump cannot be written as one fixed shape times a function of time.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Clock period',
        prompt: 'A stationary state has energy $E = 2.50$ eV. How long does its time factor $e^{-iEt/\\hbar}$ take to make one full turn? Give the answer in femtoseconds ($1$ fs $= 10^{-15}$ s). Use $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 1.654, units: 'fs',
        hints: ['One full turn means $Et/\\hbar = 2\\pi$.', 'So $T = 2\\pi\\hbar/E = h/E$.'],
        solution: 'One turn needs $ET/\\hbar = 2\\pi$, so $T = 2\\pi\\hbar/E = h/E = (4.136\\times10^{-15}\\ \\text{eV·s})/(2.50\\ \\text{eV}) = 1.654\\times10^{-15}$ s $= 1.65$ fs. A higher energy turns the clock faster, so the period is shorter.'
      },
      {
        id: 'p3', level: 1, type: 'complex', tag: 'A quarter turn',
        prompt: 'Evaluate the time factor $e^{-iEt/\\hbar}$ at the time $t = \\pi\\hbar/(2E)$. Write the result as $a + bi$.',
        answer: '-i',
        hints: ['At that time the exponent is $-iE t/\\hbar = -i\\pi/2$.', 'Use Euler’s formula: $e^{-i\\theta} = \\cos\\theta - i\\sin\\theta$.'],
        solution: 'The exponent is $-iEt/\\hbar = -i\\pi/2$, so the factor is $e^{-i\\pi/2} = \\cos\\tfrac\\pi2 - i\\sin\\tfrac\\pi2 = 0 - i = -i$. The arrow has turned a quarter turn clockwise from $1$ to $-i$.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'Units',
        prompt: 'A student solves the time equation and writes $\\varphi(t) = e^{-iEt}$, leaving out the $\\hbar$. Which observation shows at once that this cannot be right?',
        choices: ['The exponent $Et$ has the units J·s, but an exponent must be a pure number', 'The function is not periodic in time', 'Its size is not 1', 'It does not depend on $x$'],
        answer: 0,
        why: ['Right. Dividing by $\\hbar$, which also has units J·s, makes the exponent $Et/\\hbar$ a pure number.', 'It is periodic, but its period, $2\\pi/E$, would have the units of an inverse energy, not of time.', 'For real $E$ and $t$, $|e^{-iEt}| = 1$; the size is not the problem.', 'The time factor is not supposed to depend on $x$.'],
        hints: ['Recall the power series $e^z = 1 + z + z^2/2 + \\cdots$. Can you add a quantity with units to its own square?'],
        solution: 'An exponential is defined by $e^z = 1 + z + \\tfrac12z^2 + \\cdots$, which adds $z$ to its own square, so $z$ must be a pure number. $Et$ has the units J·s, the units of $\\hbar$, so the exponent must be $-iEt/\\hbar$. This is the same check that identified the separation constant as an energy in the lecture.'
      },
      {
        id: 'p5', level: 2, type: 'choice', tag: 'When separation fails',
        prompt: 'An oscillating field makes the potential $V(x,t) = V_0(x)\\cos\\Omega t$. Why does the method of this lesson no longer give solutions of the form $\\psi(x)\\varphi(t)$?',
        choices: ['After dividing by $\\psi\\varphi$, the right side contains $V_0(x)\\cos\\Omega t$, which depends on both $x$ and $t$, so the two sides are no longer a function of $t$ alone and a function of $x$ alone', 'Because the energy would have to be negative', 'Because $\\psi$ could no longer be normalized', 'Because the time derivative of $\\psi\\varphi$ would no longer be $\\psi\\,\\varphi\'$'],
        answer: 0,
        why: ['Right. The whole argument rested on one side depending only on $t$ and the other only on $x$.', 'Nothing in the method says anything about the sign of $E$.', 'Normalization is not the issue; the separation step itself fails.', 'The product rule still gives $\\psi\\,\\varphi\'$ for the time derivative. The problem is the potential term.'],
        hints: ['Repeat the division by $\\psi\\varphi$ with this potential and look at the term that contains $V$.'],
        solution: 'Dividing by $\\psi\\varphi$ gives $i\\hbar\\,\\varphi\'/\\varphi = -\\tfrac{\\hbar^2}{2m}\\psi\'\'/\\psi + V_0(x)\\cos\\Omega t$. The right side now depends on $t$ through $\\cos\\Omega t$, so holding $x$ fixed and changing $t$ can change it. The argument that both sides equal one constant breaks down. Time-dependent potentials need other methods, which appear in Unit 6.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'A standing wave',
        prompt: 'With no potential, try $\\Psi(x,t) = \\sin(kx)\\,e^{-i\\omega t}$ in the Schrödinger equation. For which $\\omega$ is it a solution? Enter $\\omega$ in terms of `hbar`, `k`, and `m`.',
        answer: 'hbar*k^2/(2*m)', vars: { hbar: [0.5, 2], k: [0.5, 3], m: [0.5, 3] }, placeholder: 'hbar*k^2/(...)',
        hints: ['The left side is $i\\hbar\\,\\partial\\Psi/\\partial t = i\\hbar(-i\\omega)\\Psi = \\hbar\\omega\\Psi$.', 'The right side is $-\\tfrac{\\hbar^2}{2m}\\partial^2\\Psi/\\partial x^2 = \\tfrac{\\hbar^2k^2}{2m}\\Psi$.'],
        solution: 'Left: $i\\hbar\\,\\partial_t\\Psi = i\\hbar(-i\\omega)\\Psi = \\hbar\\omega\\,\\Psi$. Right: $\\partial_x^2\\Psi = -k^2\\Psi$, so $-\\tfrac{\\hbar^2}{2m}\\partial_x^2\\Psi = \\tfrac{\\hbar^2k^2}{2m}\\Psi$. They agree for every $x$ and $t$ exactly when $\\hbar\\omega = \\hbar^2k^2/2m$, that is $\\omega = \\hbar k^2/(2m)$. This is a separated solution with $E = \\hbar\\omega = \\hbar^2k^2/2m$, the kinetic energy of momentum $\\hbar k$.'
      },
      {
        id: 'p7', level: 2, type: 'multi', tag: 'Eigenfunctions',
        prompt: 'With no potential, $\\hat H = -\\dfrac{\\hbar^2}{2m}\\dv{^2}{x^2}$, and $b$ is a fixed length. Which of these are eigenfunctions of $\\hat H$? Select all that apply.',
        choices: ['$\\sin(2x/b) + \\cos(2x/b)$', '$\\sin(2x/b) + \\sin(5x/b)$', '$e^{3x/b}$', '$x^2$', '$4\\cos(x/b)$'],
        answer: [0, 2, 4],
        hints: ['Differentiate each twice and ask whether the result is one number times the original function.', 'An exponential $e^{\\kappa x}$ gives $\\kappa^2e^{\\kappa x}$ when differentiated twice.'],
        solution: '(1) Both terms give $-4/b^2$ times themselves: eigenfunction with $E = 2\\hbar^2/(mb^2)$. (2) The terms give $-4/b^2$ and $-25/b^2$: different numbers, so not an eigenfunction. (3) $\\dv{^2}{x^2}e^{3x/b} = \\tfrac{9}{b^2}e^{3x/b}$: an eigenfunction, with the negative eigenvalue $-9\\hbar^2/(2mb^2)$. It grows without bound, so it cannot describe a particle, but it does satisfy the equation. (4) $\\dv{^2}{x^2}x^2 = 2$, not a multiple of $x^2$. (5) A constant times an eigenfunction is still one: $E = \\hbar^2/(2mb^2)$.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'One energy on both sides',
        prompt: 'An electron meets a step in the potential: $V = 0$ for $x < 0$ and $V = V_0 = 2.00$ eV for $x > 0$. It is in a separated solution $\\psi(x)\\,e^{-iEt/\\hbar}$ whose spatial part oscillates on both sides of the step, with wavelength $0.600$ nm on the left. What is the wavelength on the right, in nm? Use $hc = 1239.8$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 0.8310, tol: 0.01, units: 'nm',
        hints: ['The separation argument gave one constant $E$ for every $x$ at once. So the same $E$ appears on both sides of the step.', 'On each side the time-independent equation reads $\\psi\'\' = -\\dfrac{2m(E - V)}{\\hbar^2}\\,\\psi$: a sine with $k = \\sqrt{2m(E - V)}/\\hbar$, so $\\lambda = \\dfrac{2\\pi}{k} = \\dfrac{hc}{\\sqrt{2mc^2(E - V)}}$.', 'On the left, where $V = 0$, solve for the energy: $E = \\dfrac{(hc)^2}{2mc^2\\lambda^2}$. Then use $E - V_0$ on the right.'],
        solution: '**One constant.** Dividing by $\\psi\\varphi$ left a function of $t$ equal to a function of $x$ at every point, so both equal a single number $E$, the same on both sides of the step. **The left side.** There $V = 0$ and $\\psi\'\' = -k^2\\psi$ with $\\hbar^2k^2/2m = E$ and $\\lambda = 2\\pi/k$, so $E = \\dfrac{h^2}{2m\\lambda^2} = \\dfrac{(hc)^2}{2mc^2\\lambda^2} = \\dfrac{(1239.8)^2}{2 \\times 0.511\\times10^6 \\times 0.600^2}$ eV $= \\dfrac{1.5371\\times10^6}{3.6792\\times10^5}$ eV $= 4.178$ eV. **The right side.** There $\\psi\'\' = -\\dfrac{2m(E - V_0)}{\\hbar^2}\\psi$ with $E - V_0 = 2.178$ eV, so $\\lambda = \\dfrac{hc}{\\sqrt{2mc^2(E - V_0)}} = \\dfrac{1239.8}{\\sqrt{2 \\times 0.511\\times10^6 \\times 2.178}}$ nm $= \\dfrac{1239.8}{1491.9}$ nm $= 0.831$ nm. **Check.** The ratio of the wavelengths is $\\sqrt{E/(E - V_0)} = \\sqrt{4.178/2.178} = 1.385$, and $0.600 \\times 1.385 = 0.831$. Where the potential is higher, less of the fixed energy $E$ is left for motion, so the wave stretches out, while the clock $e^{-iEt/\\hbar}$ turns at the same rate on both sides.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Sums are not separated',
        prompt: 'Let $\\Psi_1 = \\psi_1(x)e^{-iE_1t/\\hbar}$ and $\\Psi_2 = \\psi_2(x)e^{-iE_2t/\\hbar}$ be separated solutions with $E_1 \\ne E_2$, where $\\psi_1$ and $\\psi_2$ are not proportional to each other. Show that $\\Psi_1 + \\Psi_2$ also solves the Schrödinger equation, but cannot be written as $f(x)\\,g(t)$.',
        hints: ['For the first part, the equation is linear: the derivatives of a sum are sums of derivatives.', 'For the second part, suppose $\\Psi_1 + \\Psi_2 = f(x)g(t)$ and compare the values at two points $x_A$ and $x_B$. Their ratio would be independent of $t$.', 'Write the ratio out and multiply through by $e^{iE_1t/\\hbar}$.'],
        solution: '**It solves the equation.** Each piece satisfies $i\\hbar\\,\\partial_t\\Psi_k = \\hat H\\Psi_k$. Adding the two equations and using linearity of both sides gives $i\\hbar\\,\\partial_t(\\Psi_1 + \\Psi_2) = \\hat H(\\Psi_1 + \\Psi_2)$. **It is not a product.** Suppose $\\Psi_1 + \\Psi_2 = f(x)g(t)$. Then for any two points $x_A$, $x_B$ the ratio $\\Psi(x_A,t)/\\Psi(x_B,t) = f(x_A)/f(x_B)$ would not depend on $t$. Multiplying top and bottom by $e^{iE_1t/\\hbar}$, the ratio is $\\dfrac{\\psi_1(x_A) + \\psi_2(x_A)\\,e^{-i\\omega t}}{\\psi_1(x_B) + \\psi_2(x_B)\\,e^{-i\\omega t}}$ with $\\omega = (E_2 - E_1)/\\hbar \\ne 0$. A ratio $(\\alpha + \\beta z)/(\\gamma + \\delta z)$ is the same for all $z$ on the unit circle only if $\\alpha\\delta = \\beta\\gamma$, that is $\\psi_1(x_A)\\psi_2(x_B) = \\psi_2(x_A)\\psi_1(x_B)$. If that held for every pair of points, $\\psi_2/\\psi_1$ would be constant and the two functions would be proportional, which we excluded. So the sum is a solution of a new kind: not stationary. Lesson 2.3 builds every solution this way.'
      }
    ],
    keyIdeas: [
      'For a potential that does not depend on time, the guess $\\Psi = \\psi(x)\\varphi(t)$ splits the Schrödinger equation into two ordinary differential equations.',
      'After dividing by $\\psi\\varphi$, one side depends only on $t$ and the other only on $x$, so both equal one constant $E$, which has the units of energy.',
      'The time part is a clock: $\\varphi(t) = e^{-iEt/\\hbar}$, an arrow of length 1 turning at $\\omega = E/\\hbar$, clockwise when $E > 0$.',
      'The space part is the time-independent Schrödinger equation $\\hat H\\psi = E\\psi$, an eigenvalue equation: allowed energies are eigenvalues of the Hamiltonian.'
    ],
    equations: [
      { label: 'Separated solution', tex: '\\Psi(x,t) = \\psi(x)\\,e^{-iEt/\\hbar}' },
      { label: 'Time-independent Schrödinger equation', tex: '-\\frac{\\hbar^2}{2m}\\,\\psi\'\' + V(x)\\,\\psi = E\\,\\psi' },
      { label: 'Hamiltonian', tex: '\\hat H = -\\frac{\\hbar^2}{2m}\\frac{\\dd^2}{\\dd x^2} + V(x), \\qquad \\hat H\\psi = E\\psi' },
      { label: 'The clock', tex: '\\omega = \\frac{E}{\\hbar}, \\qquad T = \\frac{2\\pi\\hbar}{E} = \\frac{h}{E}' }
    ],
    terms: [
      { term: 'Separation of variables', def: 'Looking for solutions of a partial differential equation as a product of functions of one variable each, which turns it into ordinary differential equations.' },
      { term: 'Separation constant', def: 'The constant that both sides of a separated equation must equal. For the Schrödinger equation it is the energy $E$.' },
      { term: 'Time-independent Schrödinger equation', def: 'The equation $-\\frac{\\hbar^2}{2m}\\psi\'\' + V\\psi = E\\psi$ for the spatial part of a separated solution.' },
      { term: 'Hamiltonian', def: 'The energy operator $\\hat H = -\\frac{\\hbar^2}{2m}\\frac{\\dd^2}{\\dd x^2} + V(x)$.' },
      { term: 'Eigenfunction and eigenvalue', def: 'A function $\\psi$ with $\\hat H\\psi = E\\psi$, and the number $E$ that goes with it.' }
    ],
    further: [
      'Lesson M4.5 introduced separation of variables for the wave and heat equations; the steps here are the same.',
      'The next lesson, 2.2, shows that a separated solution has a density and averages that never change, and a perfectly definite energy.'
    ]
  });

  // ======================================================================= 2.2
  // Morse-well scenes: the lowest states of a lopsided well, drawn with ħ = m = 1 (k scales the clocks for display).
  const MF = { x0: -1.4, x1: 2.8 };
  function morseFrame(g, y, h, xr) { return g.frame(140, y, 1000, h, xr || [MF.x0, MF.x1], [0, 0.95]); }
  function morsePot(g, F, alpha) {
    const M = morse(g.N), xs = [], Vs = [], x0 = F.xr[0], x1 = F.xr[1];
    for (let i = 0; i <= 300; i++) { const x = x0 + (x1 - x0) * i / 300; xs.push(x); Vs.push(M.V(x) / 6 * 0.9); }
    g.ctx.globalAlpha = alpha; g.potential(F, xs, Vs, { alpha: 0.5 }); g.ctx.globalAlpha = 1;
    return xs;
  }

  QM.lesson({
    id: 'q2l2',
    title: 'Stationary states',
    hook: 'States of definite energy, whose densities and averages never change, although their phase keeps turning.',
    objectives: [
      'Show step by step that a stationary state $\\Psi = \\psi(x)e^{-iEt/\\hbar}$ has a probability density, and every expectation value, that does not change in time.',
      'Compute $\\langle H\\rangle = E$ and $\\sigma_H = 0$ for a stationary state, and say what a definite energy means for measurements.',
      'Explain what does change in a stationary state (the phase, and the real and imaginary parts) and why the particle is still not at rest.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.2', title: 'Stationary states', sub: 'States of definite energy, whose densities and averages never change' },
        say: ['In the last lesson, separating variables gave us special solutions: a function of x times a turning phase.', 'This lesson asks what those solutions look like, what stays fixed in them, and what is special about their energy.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The separated solution, recalled', 'Its density never changes: the phases cancel', 'Neither does any average', 'Its energy is definite: $\\langle H\\rangle = E$ and $\\sigma_H = 0$', 'Each energy runs its own clock'] },
        say: ['Here is the plan.', 'We recall the separated solution.', 'We show that its probability density never changes, because the phases cancel.', 'We show that every average is constant too.', 'We find that its energy is perfectly definite, with zero spread.', 'And we picture each such state as a clock that turns at a rate set by its energy.'],
        hold: 1
      },
      {
        section: 'The density',
        show: {
          type: 'eq', title: 'Where we left off',
          lines: [
            { tex: '\\Psi(x,t) = \\psi(x)\\,e^{-iEt/\\hbar}', note: 'a separated solution (Lesson 2.1)', at: 1 },
            { tex: '\\hat H\\psi = E\\,\\psi, \\qquad \\hat H = -\\frac{\\hbar^2}{2m}\\,\\dv{^2}{x^2} + V(x)', at: 2 },
            { tex: '\\int_{-\\infty}^{\\infty} |\\psi(x)|^2\\,\\dd x = 1', note: 'take $\\psi$ normalized (Lesson 1.5)', at: 3 }
          ]
        },
        say: ['Start from where the last lesson ended.', 'For a potential that does not change in time, a separated solution is a function psi of x times the clock, e to the minus i E t over h bar.', 'Here psi solves the time-independent equation, H psi equals E psi, where H hat is the Hamiltonian.', 'We take psi to be normalized: the integral of its squared size over all x is one, as in Lesson 1.5.']
      },
      {
        show: {
          type: 'eq', title: 'The density: the clock cancels',
          lines: [
            { tex: '|\\Psi|^2 = \\Psi^*\\,\\Psi', note: 'size squared is a number times its conjugate (Lesson M1.2)', at: 1 },
            { tex: '= \\big(\\psi^*\\,e^{+iEt/\\hbar}\\big)\\big(\\psi\\,e^{-iEt/\\hbar}\\big)', note: 'conjugating flips the sign of every $i$; $E$, $t$, $\\hbar$ are real', at: 2 },
            { tex: '= \\psi^*\\psi\\;e^{+iEt/\\hbar - iEt/\\hbar} = \\psi^*\\psi\\;e^{0}', note: 'multiply exponentials by adding exponents', at: 3 },
            { tex: '|\\Psi(x,t)|^2 = |\\psi(x)|^2', box: true, note: 'no $t$ left', at: 4 }
          ]
        },
        say: ['Now the key calculation.', 'The probability density is the squared size of psi, which is psi star times psi, as in Lesson M1.2.', 'To conjugate a product, conjugate each factor. Psi becomes psi star, and the clock becomes e to the plus i E t over h bar, because E, t, and h bar are real.', 'Multiply. The two exponents are equal and opposite, so the clocks combine into e to the zero, which is one.', 'What is left is the squared size of psi of x, with no t in it. The probability density of a stationary state does not change in time.'],
        hold: 1,
        ask: { q: 'A stationary state is multiplied by the constant phase $e^{i\\pi/2} = i$. What changes?', choices: ['The density doubles', 'Nothing measurable: the density and every average stay the same', 'The energy becomes imaginary', 'The density shifts a quarter of the way across'], answer: 1, explain: '$|i\\Psi|^2 = |i|^2\\,|\\Psi|^2 = |\\Psi|^2$, since $|i| = 1$. A constant phase on the whole wave function has no physical effect. That is also why folding the constant $C$ into $\\psi$ in Lesson 2.1 lost nothing: its size is fixed by normalization, and its phase is invisible.' }
      },
      {
        show: {
          type: 'canvas', title: 'Every point turns together',
          setup(g) { morse(g.N); },
          draw(g, s) {
            const c = g.c, M = morse(g.N), E = M.E[0], f = M.psi[0], k = 0.7;
            const F = morseFrame(g, 372, 240);
            const xs = morsePot(g, F, g.alpha(s, 0, 0.6));
            const th = -E * k * s.T, [cr, ci] = cis(th);
            const re = xs.map(x => f(x) * cr), im = xs.map(x => f(x) * ci);
            g.phaseArea(F, xs, re, im, { scale: 0.62, alpha: 0.9 * g.alpha(s, 0, 0.6), outlineColor: '#F8F8F8' });
            let mx = 0; for (let x = -2; x <= 5; x += 0.02) mx = Math.max(mx, Math.abs(f(x)));
            const ca = g.alpha(s, 1, 0.6);
            for (let i = 0; i <= 10; i++) {
              const x = -1.15 + 0.33 * i, v = f(x) / mx;
              clock(g, F.X(x), 236, 34, [{ re: v * cr, im: v * ci, color: c.purple }], { alpha: ca, width: 3 });
            }
            g.md('cap1', 'Arrow at each $x$: the complex number $\\Psi(x,t)$', 640, 162, { size: 22, color: c.fg2, alpha: ca });
            g.md('cap2', 'The arrows turn, but none changes length: $|\\Psi|^2$ stays put.', 640, 652, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is the picture. The gray shape is a lopsided potential well, and the shaded curve is the density of its lowest stationary state.', 'Above it, each arrow is the complex number psi at one point. Its length is the size of psi there, and its angle is the phase.', 'All the arrows turn at the same rate, in lockstep, so none of them ever changes length. The color, which shows the phase, cycles, but the shape of the density never moves.']
      },
      {
        show: {
          type: 'canvas', title: 'What does change: the real and imaginary parts',
          setup(g) { morse(g.N); },
          draw(g, s) {
            const c = g.c, M = morse(g.N), E = M.E[0], f = M.psi[0], k = 0.7;
            let mx = 0; for (let x = -2; x <= 5; x += 0.02) mx = Math.max(mx, Math.abs(f(x)));
            const F = g.frame(140, 170, 1000, 400, [MF.x0, MF.x1], [-1.25 * mx, 1.25 * mx]);
            g.grid(F, { yticks: [0], xticks: false, ylabels: false, alpha: g.alpha(s, 0) });
            const th = -E * k * s.T, [cr, ci] = cis(th);
            const a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            g.fn(F, x => f(x) * cr, { color: c.purple, width: 3, alpha: a1 });
            g.fn(F, x => f(x) * ci, { color: c.teal, width: 3, alpha: a1 });
            g.fn(F, x => f(x) * f(x) / mx, { color: c.fg, width: 2.5, fill: true, fillAlpha: 0.12, alpha: a2 });
            g.tex('re', '\\Re\\Psi', 1170, 250, { size: 26, color: c.purple, anchor: 'w', alpha: a1 });
            g.tex('im', '\\Im\\Psi', 1170, 300, { size: 26, color: c.teal, anchor: 'w', alpha: a1 });
            g.tex('de', '|\\Psi|^2', 1170, 350, { size: 26, color: c.fg, anchor: 'w', alpha: a2 });
            g.md('cap', 'The parts trade places a quarter turn apart; the sum of their squares never changes.', 640, 640, { size: 24, color: c.fg2, alpha: a2 });
          }
        },
        say: ['Something does change, though: the wave function itself.', 'Here are its real part in purple and its imaginary part in teal. They swell, shrink, and trade places, a quarter turn of the clock apart.', 'But the sum of their squares, the density in white, stays exactly the same.'],
        ask: { q: 'For a stationary state, which of these changes in time?', choices: ['The density $|\\Psi(x,t)|^2$', 'The average position $\\langle x\\rangle$', 'The real part of $\\Psi$ at a fixed point', 'The probability of finding the particle in the left half'], answer: 2, explain: 'At a fixed point, $\\Re\\Psi = |\\psi|\\cos(\\theta - Et/\\hbar)$, where $\\theta$ is the phase of $\\psi$ there, so it oscillates. Every measurable quantity is built from $\\Psi^*$ and $\\Psi$ together, and there the clock cancels.' }
      },
      {
        section: 'Averages',
        show: {
          type: 'eq', title: 'Every average is constant', size: 'sm',
          lines: [
            { tex: '\\langle Q\\rangle = \\int \\Psi^*\\,\\hat Q\\,\\Psi\\,\\dd x', note: 'Lessons 1.8 and 1.9: $\\hat Q$ is built from $x$ and $\\hat p = -i\\hbar\\,\\partial/\\partial x$', at: 1 },
            { tex: '= \\int \\psi^*e^{+iEt/\\hbar}\\;\\hat Q\\big(\\psi\\,e^{-iEt/\\hbar}\\big)\\,\\dd x', note: 'substitute the stationary state', at: 2 },
            { tex: '= \\int \\psi^*e^{+iEt/\\hbar}\\;e^{-iEt/\\hbar}\\;\\hat Q\\,\\psi\\,\\dd x', note: '$\\hat Q$ acts on $x$ only, so the clock passes through it', at: 3 },
            { tex: '= \\int \\psi^*\\,\\hat Q\\,\\psi\\,\\dd x', box: true, note: 'no $t$: constant in time', at: 4 }
          ]
        },
        say: ['The same cancellation happens inside every average.', 'Recall from Lessons 1.8 and 1.9 that the expectation value of a quantity Q is the integral of psi star times the operator Q hat acting on psi.', 'Substitute the stationary state. The conjugate carries the clock with a plus sign, and the state carries it with a minus sign.', 'The operator Q hat is built from x and from derivatives in x. A factor that depends only on t is a constant to it, so the clock slides out to the left.', 'Then the two clocks meet and multiply to one, leaving no t at all. Every expectation value of a stationary state is constant in time.']
      },
      {
        show: {
          type: 'eq', title: 'Consequences',
          lines: [
            { tex: '\\dv{\\langle x\\rangle}{t} = 0', at: 1 },
            { tex: '\\langle p\\rangle = m\\,\\dv{\\langle x\\rangle}{t} = 0', note: 'Lesson 1.9', at: 2 },
            { tex: 'P(a < x < b) = \\int_a^b |\\psi(x)|^2\\,\\dd x \\quad \\text{at every time}', at: 3 }
          ]
        },
        say: ['A few consequences follow.', 'The average position never changes, so its rate of change is zero.', 'In Lesson 1.9 we found that the average momentum is the mass times that rate of change. So a normalizable stationary state has zero average momentum.', 'And the probability of finding the particle in any region is fixed. In words: nothing you could measure about where the particle is, or how it moves on average, ever changes. That is why these states are called stationary.'],
        hold: 1
      },
      {
        section: 'Definite energy',
        show: {
          type: 'eq', title: 'The average energy is $E$',
          lines: [
            { tex: '\\langle H\\rangle = \\int \\psi^*\\,\\hat H\\psi\\,\\dd x', note: 'the clocks cancel, as for any $\\hat Q$', at: 1 },
            { tex: '= \\int \\psi^*\\,(E\\,\\psi)\\,\\dd x', note: 'use $\\hat H\\psi = E\\psi$', at: 2 },
            { tex: '= E\\int \\psi^*\\psi\\,\\dd x', note: '$E$ is a number: it comes outside', at: 3 },
            { tex: '= E', box: true, note: 'normalization', at: 4 }
          ]
        },
        say: ['Now the energy.', 'Start with the average of H. The clocks cancel, just as they did for every other quantity.', 'Inside the integral, H hat acting on psi is simply E times psi. That is the time-independent equation itself.', 'E is a number, not a function of x, so it comes outside the integral.', 'And the integral that remains is one, by normalization. So the average energy is exactly E.']
      },
      {
        show: {
          type: 'eq', title: 'The spread of energy is zero',
          lines: [
            { tex: '\\hat H^2\\psi = \\hat H\\big(\\hat H\\psi\\big) = \\hat H(E\\psi) = E\\,\\hat H\\psi = E^2\\,\\psi', note: 'apply $\\hat H$ twice; the constant $E$ passes through', at: 1 },
            { tex: '\\langle H^2\\rangle = \\int \\psi^*\\,E^2\\,\\psi\\,\\dd x = E^2', at: 2 },
            { tex: '\\sigma_H^2 = \\langle H^2\\rangle - \\langle H\\rangle^2 = E^2 - E^2 = 0', box: true, note: 'the shortcut for the variance (Lesson M2.2)', at: 3 }
          ]
        },
        say: ['To measure the spread of energies, we also need the average of H squared, which means applying H hat twice.', 'Apply it once and get E psi. Apply it again: the constant E passes through, and H hat turns psi into E psi once more. So H hat squared on psi is E squared psi.', 'The average of H squared is therefore E squared.', 'Now use the shortcut for the variance from Lesson M2.2: the average of the square minus the square of the average. That is E squared minus E squared, which is zero.']
      },
      {
        show: { type: 'big', kicker: 'DEFINITE ENERGY', text: 'Every energy measurement on a stationary state gives exactly $E$.', sub: 'Zero spread leaves no room for any other result. Lesson 3.6 states the rules of measurement in general.' },
        say: ['In words: the spread of energy measurements is zero.', 'Prepare many copies of the same stationary state and measure the energy of each one. Every single result is exactly E.', 'That is the deeper meaning of a stationary state. Its energy is definite.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Each energy runs its own clock',
          setup(g) { morse(g.N); },
          draw(g, s) {
            const c = g.c, M = morse(g.N), k = 0.7;
            [[0, 250, c.purple], [1, 470, c.teal]].forEach(([n, cy, col], j) => {
              const a = g.alpha(s, j, 0.6);
              if (a <= 0) return;
              const f = M.psi[n], th = -M.E[n] * k * s.T, [cr, ci] = cis(th);
              let mx = 0; for (let x = -2; x <= 5; x += 0.02) mx = Math.max(mx, Math.abs(f(x)));
              for (let i = 0; i <= 10; i++) {
                const x = -1.2 + 0.42 * i, v = f(x) / mx;
                clock(g, 250 + 82 * i, cy, 34, [{ re: v * cr, im: v * ci, color: col }], { alpha: a, width: 3 });
              }
              g.tex('E' + n, n === 0 ? 'E_1' : 'E_2', 160, cy, { size: 34, color: col, anchor: 'e', alpha: a });
            });
            g.md('cap', 'Alone, each clock is invisible. Added together, they fall out of step: Lesson 2.3.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Each stationary state carries its own clock, turning at angular frequency E over h bar. Here is the lowest state of the lopsided well again.', 'And here is the next one up. It has more energy, so its arrows turn faster. Notice that it is positive on the left and negative on the right.', 'Alone, a clock is invisible: no density and no average depends on it. But add two states together and their clocks fall out of step. That is where motion comes from, and it is the subject of the next lesson.']
      },
      {
        section: 'Not at rest',
        show: {
          type: 'eq', title: 'Stationary does not mean at rest', size: 'sm',
          lines: [
            { tex: '\\langle p^2\\rangle = \\int \\psi^*\\Big(-\\hbar^2\\,\\dv{^2\\psi}{x^2}\\Big)\\dd x = \\hbar^2\\int \\Big|\\dv{\\psi}{x}\\Big|^2\\dd x', note: 'apply $\\hat p = -i\\hbar\\,\\dd/\\dd x$ twice, then integrate by parts as in Lesson 1.9; the boundary terms vanish because $\\psi \\to 0$ far away', at: 1 },
            { tex: '\\langle p^2\\rangle > 0 \\quad \\text{for any } \\psi \\text{ that is not constant}', at: 2 },
            { tex: '\\sigma_p^2 = \\langle p^2\\rangle - \\langle p\\rangle^2 = \\langle p^2\\rangle > 0', box: true, note: 'for a real $\\psi$, momenta $p$ and $-p$ are equally likely', at: 3 }
          ]
        },
        say: ['One caution. Stationary does not mean that the particle is at rest.', 'The average of p squared is minus h bar squared times the integral of psi star times psi double prime. Integrating by parts turns this into h bar squared times the integral of the squared slope of psi.', 'That is positive for any wave function that is not constant. So momentum measurements give values spread out on both sides of zero.', 'The average momentum is zero because moving left and moving right are equally likely. The particle does move; what never changes is the pattern.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A stationary state $\\psi(x)e^{-iEt/\\hbar}$ has a density $|\\psi(x)|^2$ that never changes: the clock cancels against its conjugate.',
            'Every expectation value is constant, so $\\langle p\\rangle = 0$, although the particle is not at rest.',
            'The energy is definite: $\\langle H\\rangle = E$ and $\\sigma_H = 0$.',
            'Each state turns at its own rate, $E/\\hbar$. Motion needs two or more energies.'
          ]
        },
        say: ['To recap.', 'A stationary state has a probability density that never changes, because its clock cancels against its conjugate.', 'Every expectation value is constant, so the average momentum is zero, even though the particle is not at rest.', 'Its energy is definite: the average is E and the spread is zero.', 'And each stationary state turns at its own rate. In the next lesson we add them up, and things start to move.']
      }
    ],
    explore: [
      {
        sim: 'superposition', title: 'A single stationary state',
        config: { system: 'well', coeffs: [[1, 0], [0, 0], [0, 0]], nmax: 3 },
        intro: 'The sim builds wave functions from the stationary states of a box of width 1, which Lesson 2.4 derives. Units: $\\hbar = m = 1$, so the energies are $E_n = n^2\\pi^2/2$. The color of the shaded density shows the phase of $\\Psi$. To start, only $|c_1|$ is nonzero, so the state is a single stationary state.',
        tasks: [
          'The sim starts running. Watch it for a minute. What moves, and what does not? Read $\\langle x\\rangle$, $\\langle H\\rangle$, and $\\sigma_H$ at two different times.',
          'Switch **Show** to **Re and Im**. Describe what the real and imaginary parts do. Why does the density stay the same?',
          'Set $|c_1| = 0$ and $|c_2| = 1$, so the state is $\\psi_2$ alone. Before you look, predict how much faster its color cycles than the color of $\\psi_1$. Then compare.',
          'With $\\psi_2$ alone, press **Measure E** several times. Which results come up, and what does $\\sigma_H$ read?',
          'Change the phase slider of $c_2$ (still the only nonzero coefficient). Does anything measurable change? Explain with the first ask of the lecture.'
        ]
      }
    ],
    examples: [
      {
        title: 'Watching one point of a stationary state',
        prompt: 'In a stationary state with $E = 2.00$ eV, the wave function at one point has the value $\\psi(x_0) = 0.30 + 0.40i$ (in some units). Find $\\Psi(x_0, t)$ at $t = 0$, a quarter period, and half a period, and show that the density at $x_0$ never changes. Use $h = 4.136\\times10^{-15}$ eV·s.',
        steps: [
          '**The period.** The clock makes one turn in $T = h/E = (4.136\\times10^{-15})/2.00$ s $= 2.07$ fs.',
          '**At $t = 0$.** The clock reads $1$, so $\\Psi(x_0, 0) = 0.30 + 0.40i$.',
          '**At $t = T/4$.** The clock has turned a quarter turn clockwise: $e^{-i\\pi/2} = -i$. Then $\\Psi = -i(0.30 + 0.40i) = -0.30i - 0.40i^2 = 0.40 - 0.30i$.',
          '**At $t = T/2$.** The clock reads $e^{-i\\pi} = -1$, so $\\Psi = -0.30 - 0.40i$.',
          '**The density at each time.** $|0.30 + 0.40i|^2 = 0.09 + 0.16 = 0.25$, $|0.40 - 0.30i|^2 = 0.16 + 0.09 = 0.25$, and $|-0.30 - 0.40i|^2 = 0.25$.',
          '**Interpret.** The real part went from $0.30$ to $0.40$ to $-0.30$: the arrow turned. Its length, $0.5$, stayed fixed, so the density stayed at $0.25$. Multiplying by a number of size 1 can turn an arrow but never stretch it.'
        ],
        takeaway: 'At every point a stationary state is an arrow of fixed length turning at $E/\\hbar$. Real and imaginary parts change; the squared length, which is the density, does not.'
      },
      {
        title: 'Why the clock must be complex',
        prompt: 'A student proposes the real time factor $\\cos(Et/\\hbar)$ instead of $e^{-iEt/\\hbar}$: $\\Psi(x,t) = \\psi(x)\\cos(Et/\\hbar)$, where $\\hat H\\psi = E\\psi$ and $\\psi$ is normalized. Show that this does not solve the Schrödinger equation, and that it would make probability disappear.',
        steps: [
          '**Left side.** $i\\hbar\\,\\pdv{\\Psi}{t} = i\\hbar\\,\\psi\\cdot\\Big(-\\dfrac{E}{\\hbar}\\sin\\dfrac{Et}{\\hbar}\\Big) = -iE\\,\\psi\\,\\sin\\dfrac{Et}{\\hbar}$.',
          '**Right side.** $\\hat H$ acts only on $\\psi$: $\\hat H\\Psi = (\\hat H\\psi)\\cos\\dfrac{Et}{\\hbar} = E\\,\\psi\\,\\cos\\dfrac{Et}{\\hbar}$.',
          '**Compare.** For these to agree we would need $-i\\sin\\theta = \\cos\\theta$ for every $\\theta = Et/\\hbar$. At $\\theta = 0$ the left is $0$ and the right is $1$. So the proposal fails.',
          '**What went wrong.** Write $\\cos\\theta = \\tfrac12\\big(e^{i\\theta} + e^{-i\\theta}\\big)$. The piece $e^{-iEt/\\hbar}$ is fine, but the piece $e^{+iEt/\\hbar}$ would need the energy $-E$, and $\\psi$ does not have that energy.',
          '**The total probability.** $\\displaystyle\\int|\\Psi|^2\\,\\dd x = \\cos^2\\!\\Big(\\frac{Et}{\\hbar}\\Big)\\int|\\psi|^2\\,\\dd x = \\cos^2\\!\\Big(\\frac{Et}{\\hbar}\\Big)$, which falls to zero at $Et/\\hbar = \\pi/2$.',
          '**Conclude.** Lesson 1.6 proved that a true solution keeps its total probability at one. The real factor fails that test; the complex clock passes it, because $|e^{-iEt/\\hbar}|^2 = 1$ at every time.'
        ],
        takeaway: 'The first-order time derivative in the Schrödinger equation forces a complex time factor. A rotating arrow keeps its length; an oscillating real number does not.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'What stays fixed',
        prompt: 'For a stationary state $\\Psi(x,t) = \\psi(x)e^{-iEt/\\hbar}$, which of these is the same at every time?',
        choices: ['$\\Re\\Psi(x,t)$', '$|\\Psi(x,t)|^2$', '$\\Psi(x,t)$ itself', '$\\partial\\Psi/\\partial t$'],
        answer: 1,
        why: ['The real part oscillates as the arrow turns.', 'The clock cancels against its conjugate, so the density is $|\\psi(x)|^2$ at every time.', 'The wave function turns: it is multiplied by a different phase at each time.', '$\\partial\\Psi/\\partial t = -\\tfrac{iE}{\\hbar}\\Psi$ turns along with $\\Psi$.'],
        hints: ['Which of these combines $\\Psi$ with its conjugate?'],
        solution: 'Only the density: $|\\Psi|^2 = \\psi^*e^{+iEt/\\hbar}\\,\\psi e^{-iEt/\\hbar} = |\\psi|^2$. The wave function, its real part, and its time derivative all carry the turning factor $e^{-iEt/\\hbar}$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'A region',
        prompt: 'An electron is in a stationary state. At $t = 0$ the probability of finding it between $x = 0$ and $x = 1$ nm is $0.42$. What is that probability at $t = 3.0$ fs?',
        answer: 0.42, tol: 0.001,
        hints: ['The probability of a region is the integral of the density over the region.'],
        solution: 'The probability is $\\int_0^{1\\,\\text{nm}}|\\Psi|^2\\,\\dd x = \\int_0^{1\\,\\text{nm}}|\\psi|^2\\,\\dd x$, which has no $t$ in it. So it is still $0.42$, at $3.0$ fs and at every other time.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'The average of $H^2$',
        prompt: 'A stationary state has energy $E = -1.20$ eV. Find $\\langle H^2\\rangle$ in eV².',
        answer: 1.44, tol: 0.001, units: 'eV²',
        hints: ['$\\hat H^2\\psi = E^2\\psi$ for a stationary state.'],
        solution: 'Applying $\\hat H$ twice gives $E^2\\psi$, so $\\langle H^2\\rangle = E^2 = (-1.20\\ \\text{eV})^2 = 1.44\\ \\text{eV}^2$. Then $\\sigma_H^2 = 1.44 - (-1.20)^2 = 0$, as it must be.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Energy from the clock',
        prompt: 'The clock of a stationary state completes one turn every $0.80$ fs. What is its energy in eV? Use $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 5.17, tol: 0.01, units: 'eV',
        hints: ['One turn takes $T = 2\\pi\\hbar/E = h/E$.'],
        solution: '$E = h/T = (4.136\\times10^{-15}\\ \\text{eV·s})/(0.80\\times10^{-15}\\ \\text{s}) = 5.17$ eV. A faster clock means a larger energy.'
      },
      {
        id: 'p5', level: 2, type: 'complex', tag: 'Half a turn',
        prompt: 'In a stationary state of energy $E$, the wave function at a point has the value $\\psi(x_0) = 1 + i$ at $t = 0$. Find $\\Psi(x_0, t)$ at $t = \\pi\\hbar/E$. Write it as $a + bi$.',
        answer: '-1-i',
        hints: ['At that time the clock reads $e^{-iEt/\\hbar} = e^{-i\\pi}$.'],
        solution: 'The clock reads $e^{-i\\pi} = \\cos\\pi - i\\sin\\pi = -1$. So $\\Psi(x_0, t) = -(1 + i) = -1 - i$. The arrow has turned half way around; its squared length $|{-1 - i}|^2 = 2$ is the same as at $t = 0$.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'Stationary or not',
        prompt: 'Here $\\hat H\\psi_1 = E_1\\psi_1$ and $\\hat H\\psi_2 = E_2\\psi_2$ with $E_1 \\ne E_2$, while $\\psi_a$ and $\\psi_b$ are two different states that share the same energy $E$. Which of these are stationary states? Select all that apply.',
        choices: ['$e^{i\\pi/4}\\,\\psi_1(x)\\,e^{-iE_1t/\\hbar}$', '$\\psi_1(x)\\,e^{+iE_1t/\\hbar}$', '$\\big(\\psi_a(x) + 2\\psi_b(x)\\big)\\,e^{-iEt/\\hbar}$', '$\\psi_1e^{-iE_1t/\\hbar} + \\psi_2e^{-iE_2t/\\hbar}$', '$\\psi_1(x)\\sin(E_1t/\\hbar)$'],
        answer: [0, 2],
        hints: ['A stationary state has the form $\\psi(x)e^{-iEt/\\hbar}$, where $\\hat H\\psi = E\\psi$ with that same $E$.', 'Is $\\psi_a + 2\\psi_b$ an eigenfunction of $\\hat H$? Apply $\\hat H$ to it.'],
        solution: '(1) A constant phase changes nothing: stationary. (2) The clock turns the wrong way: $i\\hbar\\,\\partial_t$ gives $-E_1\\Psi$ while $\\hat H$ gives $+E_1\\Psi$, so it is not even a solution. (3) $\\hat H(\\psi_a + 2\\psi_b) = E\\psi_a + 2E\\psi_b = E(\\psi_a + 2\\psi_b)$, so the sum is an eigenfunction with energy $E$, and this is stationary. (4) Two different energies: the clocks fall out of step, so it is a solution but not stationary. (5) The sine contains $e^{+iE_1t/\\hbar}$, so it fails the equation, as in the second worked example.'
      },
      {
        id: 'p7', level: 2, type: 'open', tag: 'No current',
        prompt: 'Use the continuity equation $\\pdv{\\rho}{t} + \\pdv{J}{x} = 0$ from Lesson 1.7 to show that a normalizable stationary state carries zero probability current $J(x)$ at every point.',
        hints: ['For a stationary state, $\\rho = |\\Psi|^2$ does not depend on $t$.', 'Then $\\partial J/\\partial x = 0$: what does that say about $J$ as a function of $x$? What is $J$ far away, where $\\psi \\to 0$?'],
        solution: 'For a stationary state $\\rho = |\\psi(x)|^2$ has no $t$ in it, so $\\partial\\rho/\\partial t = 0$, and the continuity equation gives $\\partial J/\\partial x = 0$. So $J$ is the same at every point. Far away a normalizable $\\psi$ and its slope go to zero, and $J = \\tfrac{\\hbar}{m}\\Im(\\Psi^*\\partial_x\\Psi)$ goes to zero there. A constant that is zero somewhere is zero everywhere: $J(x) = 0$. Probability does not flow anywhere in a stationary state, which matches $\\langle p\\rangle = 0$.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Constant density is not enough',
        prompt: 'A particle can be in either of two separate boxes, far apart: a narrow box on the left and a wide box on the right. Let $\\psi_L$ and $\\psi_R$ be their normalized ground states, each zero outside its own box, with energies $E_L \\ne E_R$. Take $\\Psi = \\tfrac{1}{\\sqrt2}\\big(\\psi_Le^{-iE_Lt/\\hbar} + \\psi_Re^{-iE_Rt/\\hbar}\\big)$. Show that $|\\Psi|^2$ never changes, yet $\\Psi$ is not a stationary state: find $\\langle H\\rangle$ and $\\sigma_H$.',
        hints: ['Expand $|\\Psi|^2$. What is $\\psi_L(x)\\,\\psi_R(x)$ at any point $x$?', 'A stationary state has a definite energy. Apply $\\hat H$ once and twice to find $\\langle H\\rangle$ and $\\langle H^2\\rangle$, as in the lecture. Every integral that contains $\\psi_L\\psi_R$ is zero, because the boxes do not overlap.'],
        solution: '**The density.** $|\\Psi|^2 = \\tfrac12\\big(|\\psi_L|^2 + |\\psi_R|^2\\big) + \\Re\\big(\\psi_L^*\\psi_R\\,e^{-i(E_R - E_L)t/\\hbar}\\big)$. At every point at least one of $\\psi_L$, $\\psi_R$ is zero, because the boxes do not overlap, so the cross term vanishes everywhere and the density is $\\tfrac12(|\\psi_L|^2 + |\\psi_R|^2)$ at every time. Every probability of a region, and $\\langle x\\rangle$, is constant too. **Not stationary.** $\\hat H\\Psi$ contains $E_L$ times one piece and $E_R$ times the other, so it is not one number times $\\Psi$. Applying $\\hat H$ once and twice, and dropping every integral of $\\psi_L\\psi_R$: $\\langle H\\rangle = \\tfrac12(E_L + E_R)$ and $\\langle H^2\\rangle = \\tfrac12(E_L^2 + E_R^2)$. So $\\sigma_H^2 = \\tfrac12(E_L^2 + E_R^2) - \\tfrac14(E_L + E_R)^2 = \\tfrac14(E_R - E_L)^2$, and $\\sigma_H = \\tfrac12|E_R - E_L| \\ne 0$: the energy is not definite. (Lesson 2.3 shows that an energy measurement then gives $E_L$ or $E_R$, each half the time.) **The moral.** A stationary state always has a constant density, but a constant density does not prove that a state is stationary. What defines a stationary state is a definite energy. In a single connected well the cross terms do overlap, and a mixture of energies always shows up as motion.'
      },
      {
        id: 'p9', level: 3, type: 'numeric', tag: 'When the real part vanishes',
        prompt: 'In a stationary state with $E = 1.00$ eV, the wave function at a point has the value $\\psi(x_0) = 3 + 4i$ at $t = 0$. At what time does $\\Re\\Psi(x_0, t)$ first become zero? Give $t$ in femtoseconds. Use $\\hbar = 6.582\\times10^{-16}$ eV·s.',
        answer: 1.644, tol: 0.01, units: 'fs',
        hints: ['Write $3 + 4i = 5e^{i\\theta_0}$, with $\\theta_0 = \\arctan(4/3)$ (Lesson M1.2).', 'Then $\\Psi(x_0,t) = 5e^{i(\\theta_0 - \\omega t)}$ with $\\omega = E/\\hbar$, and $\\Re\\Psi = 5\\cos(\\theta_0 - \\omega t)$.', 'The angle decreases from $\\theta_0 = 0.927$ rad. The cosine first vanishes when the angle reaches $-\\pi/2$.'],
        solution: 'In polar form $3 + 4i = 5e^{i\\theta_0}$ with $\\theta_0 = \\arctan(4/3) = 0.9273$ rad. The clock turns the arrow clockwise, so $\\Psi(x_0,t) = 5e^{i(\\theta_0 - \\omega t)}$ and $\\Re\\Psi = 5\\cos(\\theta_0 - \\omega t)$, with $\\omega = E/\\hbar$. The angle starts below $\\pi/2$ and decreases, so the cosine first vanishes at $\\theta_0 - \\omega t = -\\pi/2$, that is $\\omega t = 0.9273 + 1.5708 = 2.4981$. Then $t = 2.4981\\,\\hbar/E = 2.4981 \\times 6.582\\times10^{-16}$ s $= 1.644\\times10^{-15}$ s $= 1.64$ fs, about four tenths of the $2\\pi\\hbar/E = 4.14$ fs period. Throughout, $|\\Psi(x_0,t)|^2 = 25$.'
      }
    ],
    keyIdeas: [
      'In a stationary state the clock $e^{-iEt/\\hbar}$ cancels against its conjugate, so the density $|\\Psi|^2 = |\\psi(x)|^2$ never changes.',
      'Every expectation value is constant in time; in particular $\\langle x\\rangle$ is fixed and $\\langle p\\rangle = 0$.',
      'The energy is definite: $\\langle H\\rangle = E$ and $\\sigma_H = 0$, so every energy measurement gives $E$.',
      'What changes is only the phase, so the real and imaginary parts oscillate. The particle is not at rest: $\\langle p^2\\rangle > 0$.'
    ],
    equations: [
      { label: 'Constant density', tex: '|\\Psi(x,t)|^2 = |\\psi(x)|^2' },
      { label: 'Constant averages', tex: '\\langle Q\\rangle = \\int \\psi^*\\,\\hat Q\\,\\psi\\,\\dd x' },
      { label: 'Definite energy', tex: '\\langle H\\rangle = E, \\qquad \\sigma_H = 0' }
    ],
    terms: [
      { term: 'Stationary state', def: 'A solution $\\psi(x)e^{-iEt/\\hbar}$ with a single energy. Its density and all its expectation values are independent of time.' },
      { term: 'Global phase', def: 'A constant factor $e^{i\\alpha}$ multiplying the whole wave function. It has no measurable effect.' },
      { term: 'Definite energy', def: 'A state in which every energy measurement gives the same value; equivalently $\\sigma_H = 0$.' }
    ],
    further: [
      'Lesson 3.6 states in general what a measurement can give and with what probabilities. Here we only needed the special case of zero spread.',
      'The next lesson, 2.3, adds stationary states with different energies and finds where motion comes from.'
    ]
  });

  // ======================================================================= 2.3
  // Matrix elements of x between the two lowest Morse states, computed once from the interpolants.
  let MX = null;
  function morseX(N) {
    if (MX) return MX;
    const M = morse(N), f0 = M.psi[0], f1 = M.psi[1];
    let x00 = 0, x11 = 0, x01 = 0, n0 = 0, n1 = 0;
    for (let x = -3; x <= 12; x += 0.004) { const a = f0(x), b = f1(x); n0 += a * a; n1 += b * b; x00 += a * a * x; x11 += b * b * x; x01 += a * b * x; }
    MX = { x00: x00 / n0, x11: x11 / n1, x01: x01 / Math.sqrt(n0 * n1) };
    return MX;
  }
  const MXR = [-1.5, 3.3]; // a wider window, so the second state fits

  QM.lesson({
    id: 'q2l3',
    title: 'Building every solution from stationary states',
    hook: 'Any solution is a sum of stationary states, each turning at its own rate, and all the motion comes from their clocks falling out of step.',
    objectives: [
      'Use linearity to build the general solution $\\Psi(x,t) = \\sum_n c_n\\psi_n(x)e^{-iE_nt/\\hbar}$, and find each $c_n$ from the starting state by Fourier’s trick.',
      'Show that $\\sum_n|c_n|^2 = 1$ and $\\langle H\\rangle = \\sum_n|c_n|^2E_n$, and use $P(E_n) = |c_n|^2$.',
      'Explain why a mixture of two energies changes in time, at the angular frequency $(E_2 - E_1)/\\hbar$, while its energy probabilities stay fixed.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.3', title: 'Building every solution from stationary states', sub: 'Linearity, one clock per energy, and the odds of each energy', size: 84 },
        say: ['A stationary state never changes in any way you can measure. Yet particles do move.', 'This lesson shows how. Every solution of the Schrödinger equation is a sum of stationary states, and motion comes from their clocks falling out of step.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Linearity: sums of solutions are solutions', 'The general solution: one clock per energy', 'Where motion comes from: the cross term', 'Finding the coefficients from the starting state', 'Probabilities of energies, and the average energy'] },
        say: ['Here is the plan.', 'We use linearity: a sum of solutions is again a solution.', 'That gives the general solution, with one clock for each energy.', 'We find where motion comes from: the cross terms between different energies.', 'We see how to find the coefficients from the starting state.', 'And we learn what the coefficients mean: the probabilities of the energies, and the average energy.'],
        hold: 1
      },
      {
        section: 'Linearity',
        show: {
          type: 'eq', title: 'Sums of solutions are solutions', size: 'sm',
          lines: [
            { tex: '\\Psi_1,\\ \\Psi_2 \\text{ solutions} \\;\\;\\Longrightarrow\\;\\; a\\,\\Psi_1 + b\\,\\Psi_2 \\text{ is a solution}', note: 'Lesson 1.3; $a$ and $b$ are any complex constants', at: 1 },
            { tex: 'i\\hbar\\,\\pdv{}{t}\\big(a\\Psi_1 + b\\Psi_2\\big) = a\\,i\\hbar\\,\\pdv{\\Psi_1}{t} + b\\,i\\hbar\\,\\pdv{\\Psi_2}{t}', note: 'the derivative of a sum is the sum of the derivatives', at: 2 },
            { tex: '= a\\,\\hat H\\Psi_1 + b\\,\\hat H\\Psi_2 = \\hat H\\big(a\\Psi_1 + b\\Psi_2\\big)', box: true, note: 'each piece solves the equation, and $\\hat H$ is linear too', at: 3 }
          ]
        },
        say: ['Start with a property from Lesson 1.3: the Schrödinger equation is linear.', 'That means: if psi one and psi two are solutions, so is a times psi one plus b times psi two, for any complex constants a and b.', 'To check, take the time derivative of the combination. The derivative of a sum is the sum of the derivatives, and the constants come out.', 'Each piece solves the equation, so each time derivative can be swapped for H hat acting on that piece. H hat is linear too, so the pieces recombine. The combination is a solution.']
      },
      {
        show: {
          type: 'eq', title: 'The general solution',
          lines: [
            { tex: '\\hat H\\psi_n = E_n\\,\\psi_n, \\qquad n = 1, 2, 3, \\dots', note: 'a list of stationary states, one for each allowed energy', at: 0 },
            { tex: '\\Psi(x,t) = \\sum_n c_n\\,\\psi_n(x)\\,e^{-iE_nt/\\hbar}', box: true, at: 1 },
            { tex: '\\Psi(x,0) = \\sum_n c_n\\,\\psi_n(x)', note: 'at $t = 0$ every clock reads $1$', at: 2 }
          ]
        },
        say: ['Suppose the time-independent equation has a whole list of solutions, psi sub n, with energies E sub n. Each one gives a stationary state with its own clock.', 'Linearity lets us add them, each with its own constant c sub n. This sum is the general solution: one clock for each energy.', 'At time zero every clock reads one, so the starting wave function is just the sum of c sub n times psi sub n.', 'That is the strategy of this whole unit. For the potentials we study, every acceptable starting state can be written this way. So we expand the starting state, then let each clock run.']
      },
      {
        show: {
          type: 'canvas', title: 'Two clocks at every point',
          setup(g) { morse(g.N); },
          draw(g, s) {
            const c = g.c, M = morse(g.N), k = 0.7, t = s.T * k;
            const F = morseFrame(g, 372, 240, MXR);
            const xs = morsePot(g, F, g.alpha(s, 0, 0.6));
            const a1 = Math.SQRT1_2, [c1, s1] = cis(-M.E[0] * t), [c2, s2] = cis(-M.E[1] * t);
            const re = xs.map(x => a1 * (M.psi[0](x) * c1 + M.psi[1](x) * c2)), im = xs.map(x => a1 * (M.psi[0](x) * s1 + M.psi[1](x) * s2));
            g.phaseArea(F, xs, re, im, { scale: 0.62, alpha: 0.9 * g.alpha(s, 0, 0.6), outlineColor: '#F8F8F8' });
            let mx = 0; for (let x = -2; x <= 5; x += 0.02) mx = Math.max(mx, a1 * (Math.abs(M.psi[0](x)) + Math.abs(M.psi[1](x))));
            const ca = g.alpha(s, 1, 0.6);
            for (let i = 0; i <= 10; i++) {
              const x = -1.2 + 0.42 * i, u = a1 * M.psi[0](x) / mx, v = a1 * M.psi[1](x) / mx;
              clock(g, F.X(x), 236, 36, [{ re: u * c1, im: u * s1, color: c.purple }, { re: v * c2, im: v * s2, color: c.teal }], { sum: true, width: 2.5, alpha: ca });
            }
            g.md('k1', '$\\textcolor{#A96BDB}{\\psi_1}$ turns at $E_1/\\hbar$, $\\textcolor{#00A991}{\\psi_2}$ at $E_2/\\hbar$; white is their sum', 640, 160, { size: 22, color: c.fg2, alpha: ca });
            g.md('k2', 'Arrows in step: high density. Opposed: low density. The density sloshes.', 640, 652, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is the simplest mixture: equal parts of the two lowest stationary states of the lopsided well from the last lesson.', 'At each point the wave function is now the sum of two arrows: a purple one for the lower state, and a teal one that turns faster. The white arrow is their sum.', 'Where the two arrows line up, the sum is long and the density is high. Later they point in opposite directions, and the density there drops. So the density sloshes back and forth.']
      },
      {
        section: 'Where motion comes from',
        show: {
          type: 'eq', title: 'All the motion is in the cross term', size: 'sm',
          lines: [
            { tex: '\\Psi = c_1\\psi_1\\,e^{-iE_1t/\\hbar} + c_2\\psi_2\\,e^{-iE_2t/\\hbar}', note: 'real $\\psi_n$ and real $c_n$ for now; complex $c_n$ only shift the timing', at: 1 },
            { tex: '|\\Psi|^2 = c_1^2\\psi_1^2 + c_2^2\\psi_2^2 + c_1c_2\\,\\psi_1\\psi_2\\Big(e^{i(E_2 - E_1)t/\\hbar} + e^{-i(E_2 - E_1)t/\\hbar}\\Big)', note: 'expand $\\Psi^*\\Psi$: two squares and two cross terms', at: 2 },
            { tex: '|\\Psi|^2 = c_1^2\\psi_1^2 + c_2^2\\psi_2^2 + 2c_1c_2\\,\\psi_1\\psi_2\\cos\\omega t, \\qquad \\omega = \\frac{E_2 - E_1}{\\hbar}', box: true, note: '$e^{i\\theta} + e^{-i\\theta} = 2\\cos\\theta$ (Lesson M1.3)', at: 3 }
          ]
        },
        say: ['Let us find exactly where the motion comes from.', 'Take a mixture of two stationary states, and to keep things simple, let the states and the coefficients be real.', 'Multiply psi star by psi. Each squared term pairs a clock with its own conjugate, so its phases cancel, as in the last lesson. The two cross terms pair different clocks, and their phases do not cancel.', 'Euler’s formula combines the two cross terms into a cosine. So the density is two frozen terms, plus a cross term that oscillates at omega equals E two minus E one, over h bar.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The cross term does all the moving',
          setup(g) { morse(g.N); morseX(g.N); },
          draw(g, s) {
            const c = g.c, M = morse(g.N), X = morseX(g.N), k = 0.7;
            const w = (M.E[1] - M.E[0]) * k, t = s.T, cw = Math.cos(w * t);
            const f0 = M.psi[0], f1 = M.psi[1];
            const F = g.frame(100, 190, 680, 360, MXR, [-0.75, 1.05]);
            g.grid(F, { yticks: [0], xticks: false, ylabels: false });
            const xs = []; for (let i = 0; i <= 300; i++) xs.push(MXR[0] + (MXR[1] - MXR[0]) * i / 300);
            g.ctx.globalAlpha = 0.6; g.potential(F, xs, xs.map(x => Math.min(1.05, M.V(x) / 6 * 0.9)), { alpha: 0.35, base: 0 }); g.ctx.globalAlpha = 1;
            const avg = x => 0.5 * (f0(x) * f0(x) + f1(x) * f1(x)), cross = x => f0(x) * f1(x) * cw;
            const aA = g.alpha(s, 0, 0.6), aD = g.alpha(s, 1, 0.6);
            g.fn(F, x => avg(x) + cross(x), { color: c.purple, width: 3, fill: true, fillAlpha: 0.28, alpha: aD });
            g.fn(F, avg, { color: c.sky, width: 2, alpha: 0.85 * aA });
            g.fn(F, cross, { color: c.gold, width: 2.5, alpha: aA });
            const ex = 0.5 * (X.x00 + X.x11) + X.x01 * cw;
            g.vline(F, ex, { color: c.fg, width: 1.5, y0: -0.75, y1: 1.0, alpha: aD });
            g.text('⟨x⟩', F.X(ex) + 8, F.y + 12, { font: 'mono', size: 18, color: c.fg2, alpha: aD });
            [[c.sky, 'frozen part', aA], [c.gold, 'cross term', aA], [c.purple, 'density |Ψ|²', aD]].forEach(([col, lab, a], i) => {
              const x = 130 + i * 210;
              g.rect(x, 142, 16, 16, { fill: col, alpha: a });
              g.text(lab, x + 26, 151, { size: 21, color: c.fg2, alpha: a });
            });
            // <x>(t) trace: time runs to the right
            const G = g.frame(860, 210, 340, 320, [0, 8], [X.x00 - 0.2 - Math.abs(X.x01) * 1.4, X.x11 + 0.2 + Math.abs(X.x01) * 1.4]);
            const aT = g.alpha(s, 1, 0.6);
            g.ctx.globalAlpha = aT;
            g.grid(G, { yticks: false, xticks: false });
            const span = Math.min(8, s.T), pts = [];
            for (let i = 0; i <= 200; i++) { const tt = s.T - span + span * i / 200; pts.push([G.X(span * i / 200), G.Y(0.5 * (X.x00 + X.x11) + X.x01 * Math.cos(w * tt))]); }
            g.poly(pts, { color: c.fg, width: 2.5 });
            g.dot(G.X(span), G.Y(ex), { r: 6, color: c.fg });
            g.ctx.globalAlpha = 1;
            g.text('⟨x⟩ over the last 8 s', G.x, G.y - 22, { font: 'heading', size: 19, color: c.fg2, alpha: aT });
            g.text('time →', G.x + G.w, G.y + G.h + 24, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: aT });
            g.md('per', 'Period $2\\pi/\\omega = 2\\pi\\hbar/(E_2 - E_1)$', 1030, 610, { size: 23, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here are the pieces for the lopsided well. The pale blue curve is the frozen part, the two squared terms. The gold curve is the cross term: positive on one side, negative on the other, and swinging back and forth.', 'Their sum, the purple density, sloshes from side to side, and its center, the average position, traces a cosine on the right.', 'The motion repeats after one period, two pi over omega, which is two pi h bar over the energy difference. A bigger gap between the energies means faster motion.'],
        ask: { q: 'Two stationary states with energies $E_1$ and $E_2$ are mixed. At what angular frequency does the density oscillate?', choices: ['$(E_1 + E_2)/\\hbar$', '$(E_2 - E_1)/\\hbar$', '$E_1/\\hbar$', 'It does not oscillate, because each piece is stationary'], answer: 1, explain: 'Only the cross term moves. It contains one clock times the conjugate of the other, $e^{+iE_1t/\\hbar}e^{-iE_2t/\\hbar}$, so only the difference of the energies survives.' }
      },
      {
        section: 'Finding the coefficients',
        show: {
          type: 'eq', title: 'Fourier’s trick, again', size: 'sm',
          lines: [
            { tex: '\\int \\psi_m^*\\,\\psi_n\\,\\dd x = \\delta_{mn} = \\begin{cases} 1, & m = n \\\\ 0, & m \\ne n \\end{cases}', note: 'orthonormal: shown for sines in Lesson M5.1, for stationary states in general in Lesson 3.5', at: 1 },
            { tex: '\\int \\psi_m^*\\,\\Psi(x,0)\\,\\dd x = \\sum_n c_n\\int \\psi_m^*\\,\\psi_n\\,\\dd x', note: 'multiply by $\\psi_m^*$ and integrate, term by term', at: 2 },
            { tex: '= \\sum_n c_n\\,\\delta_{mn} = c_m', note: 'only the term $n = m$ survives', at: 3 },
            { tex: 'c_n = \\int \\psi_n^*(x)\\,\\Psi(x,0)\\,\\dd x', box: true, at: 4 }
          ]
        },
        say: ['How do we find the coefficients from a given starting state? With Fourier’s trick from Lesson M5.2.', 'It rests on one fact: stationary states are orthonormal. The overlap integral of psi m star with psi n is one when m equals n, and zero otherwise. This symbol, delta m n, is called the Kronecker delta.', 'Multiply the starting state by psi m star and integrate. The integral passes through the sum, term by term.', 'Every overlap with n different from m is zero. Only the term with n equal to m survives, and it is c sub m.', 'So each coefficient is one integral: the overlap of psi sub n with the starting state. Lesson 2.6 carries this out for the square well.']
      },
      {
        section: 'Probabilities',
        show: {
          type: 'eq', title: 'Normalization and the coefficients', size: 'sm',
          lines: [
            { tex: '1 = \\int |\\Psi(x,0)|^2\\,\\dd x = \\int \\Big(\\sum_m c_m^*\\,\\psi_m^*\\Big)\\Big(\\sum_n c_n\\,\\psi_n\\Big)\\dd x', note: 'the conjugate of a sum is the sum of the conjugates', at: 0 },
            { tex: '= \\sum_m\\sum_n c_m^*\\,c_n\\int \\psi_m^*\\,\\psi_n\\,\\dd x = \\sum_m\\sum_n c_m^*\\,c_n\\,\\delta_{mn}', at: 1 },
            { tex: '\\sum_n |c_n|^2 = 1', box: true, at: 2 }
          ]
        },
        say: ['Normalization now says something about the coefficients. Write the total probability at time zero as the integral of psi star times psi, with both written as sums.', 'Multiply out the sums. Each term contains an overlap of two stationary states, which is a Kronecker delta.', 'The deltas remove every term with m different from n. What is left is the sum of the squared sizes of the coefficients, and it equals one.']
      },
      {
        show: {
          type: 'canvas', title: 'What an energy measurement gives',
          setup(g) {
            const rnd = g.U.rng(2301), p = [0.5, 0.3, 0.2], out = [];
            for (let i = 0; i < 600; i++) { const u = rnd(); out.push(u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2); }
            g.state.out = out; g.state.p = p;
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const B = g.frame(150, 200, 520, 370, [0.4, 3.6], [0, 0.62]);
            g.grid(B, { yticks: [0, 0.2, 0.4, 0.6], xticks: false, fmtY: v => v.toFixed(1), alpha: g.alpha(s, 0) });
            const t1 = s.cue >= 1 ? s.T - s.cues[1] : 0;
            const nShown = s.cue >= 1 ? Math.min(st.out.length, Math.floor(st.out.length * g.smooth(0, 9, t1))) : 0;
            const counts = [0, 0, 0];
            for (let i = 0; i < nShown; i++) counts[st.out[i]]++;
            for (let n = 0; n < 3; n++) {
              const x = n + 1, a = g.alpha(s, 0, 0.6);
              g.rect(B.X(x - 0.34), B.Y(st.p[n]), B.X(x - 0.02) - B.X(x - 0.34), B.Y(0) - B.Y(st.p[n]), { fill: c.purple, alpha: a });
              if (nShown > 0) { const fr = counts[n] / nShown; g.rect(B.X(x + 0.02), B.Y(fr), B.X(x + 0.34) - B.X(x + 0.02), B.Y(0) - B.Y(fr), { fill: c.teal, alpha: 0.9 }); }
              g.tex('en' + n, 'E_' + (n + 1), B.X(x), B.Y(0) + 28, { size: 28, color: c.fg2, alpha: a });
            }
            g.rect(B.x, B.y - 50, 16, 16, { fill: c.purple, alpha: g.alpha(s, 0) });
            g.tex('lc', '|c_n|^2', B.x + 26, B.y - 42, { size: 24, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 0) });
            g.rect(B.x + 130, B.y - 50, 16, 16, { fill: c.teal, alpha: g.alpha(s, 1) });
            g.md('lf', 'fraction measured', B.x + 156, B.y - 42, { size: 21, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 1) });
            if (s.cue >= 1) g.text(nShown + ' measurements', B.x + B.w, B.y - 14, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            g.tex('r0', '\\text{result: always one of the } E_n', 960, 250, { size: 30, alpha: g.alpha(s, 0) });
            g.tex('r1', 'P(E_n) = |c_n|^2', 960, 370, { size: 40, alpha: g.alpha(s, 1) });
            g.tex('r2', '\\sum_n |c_n|^2 = 1', 960, 490, { size: 40, alpha: g.alpha(s, 2) });
          }
        },
        say: ['These numbers have a meaning. Measure the energy of a particle in this kind of mixture, and the result is always one of the allowed energies, E sub n, never anything in between.', 'The probability of getting E sub n is the squared size of c sub n. Prepare many copies, measure each one, and the fractions approach these values: here one half, three tenths, and one fifth.', 'The probabilities add up to one, as we just showed, so some allowed energy is always found. Lesson 3.6 states this rule in general.']
      },
      {
        show: {
          type: 'eq', title: 'The average energy', size: 'sm',
          lines: [
            { tex: '\\langle H\\rangle = \\int \\Psi^*\\,\\hat H\\,\\Psi\\,\\dd x', at: 0 },
            { tex: '\\hat H\\Psi = \\sum_n c_n\\,E_n\\,\\psi_n\\,e^{-iE_nt/\\hbar}', note: '$\\hat H$ acts on each term, and $\\hat H\\psi_n = E_n\\psi_n$', at: 1 },
            { tex: '\\langle H\\rangle = \\sum_m\\sum_n c_m^*\\,c_n\\,E_n\\,e^{i(E_m - E_n)t/\\hbar}\\,\\delta_{mn}', note: 'multiply by $\\Psi^*$, integrate, use orthonormality', at: 2 },
            { tex: '\\langle H\\rangle = \\sum_n |c_n|^2\\,E_n', box: true, note: 'for $m = n$ the clocks cancel: constant in time', at: 3 }
          ]
        },
        say: ['The same steps give the average energy. Start from the average of H.', 'H hat acts on each stationary state in the sum, and multiplies it by its own energy.', 'Multiply by psi star and integrate. Orthonormality again leaves only the terms with m equal to n, and in those, each clock meets its own conjugate and cancels.', 'So the average energy is the sum of each allowed energy times its probability, the weighted average of Lesson M2.1. It never changes in time.']
      },
      {
        show: {
          type: 'eq', title: 'With numbers',
          lines: [
            { tex: 'P(E_1) = 0.5, \\qquad P(E_2) = 0.3, \\qquad P(E_3) = 0.2', at: 1 },
            { tex: '\\langle H\\rangle = 0.5\\,E_1 + 0.3\\,E_2 + 0.2\\,E_3', at: 2 },
            { tex: 'E_n = n^2E_1: \\quad \\langle H\\rangle = (0.5 + 1.2 + 1.8)\\,E_1 = 3.5\\,E_1', box: true, at: 3 }
          ]
        },
        say: ['Try it with the numbers from the measurement picture.', 'The probabilities are one half, three tenths, and one fifth.', 'The average energy weights each energy by its probability.', 'Suppose the energies are E one, four E one, and nine E one, as they will be in the square well. Then the average is three and a half E one, a value that no single measurement ever gives.'],
        hold: 1,
        ask: { q: 'In this state, what is the probability that one energy measurement gives $3.5\\,E_1$?', choices: ['$0$', '$0.5$', '$1$', 'It depends on when you measure'], answer: 0, explain: 'A single measurement gives one of the allowed energies, $E_1$, $4E_1$, or $9E_1$. The value $3.5\\,E_1$ is the average over many measurements, and it is not one of the possible results.' }
      },
      {
        show: {
          type: 'cards', title: 'What moves and what does not', cols: 3,
          cards: [
            { k: 'FROZEN', head: 'Everything about energy', body: 'The probabilities $|c_n|^2$ and the average $\\langle H\\rangle$ are the same at every moment.', at: 1 },
            { k: 'MOVING', head: 'Position and momentum', body: 'The density, $\\langle x\\rangle$, and $\\langle p\\rangle$ change through the cross terms.', at: 2 },
            { k: 'PACE', head: 'Set by energy gaps', body: 'Each pair of energies adds motion at the angular frequency $(E_m - E_n)/\\hbar$.', at: 3 }
          ]
        },
        say: ['Here is the picture so far.', 'Everything about energy is frozen: the probabilities and the average energy are the same at every moment.', 'Position and momentum can move, through the cross terms between different energies.', 'And the pace of the motion is set by the energy gaps, one angular frequency for each pair of energies. Lesson 2.7 follows this motion in the square well.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Linearity: $\\Psi(x,t) = \\sum_n c_n\\psi_n(x)\\,e^{-iE_nt/\\hbar}$, one clock per energy.',
            'Fourier’s trick gives $c_n = \\int\\psi_n^*\\,\\Psi(x,0)\\,\\dd x$.',
            '$P(E_n) = |c_n|^2$, $\\sum|c_n|^2 = 1$, and $\\langle H\\rangle = \\sum|c_n|^2E_n$, all constant in time.',
            'Motion lives in the cross terms, at the frequencies $(E_m - E_n)/\\hbar$.'
          ]
        },
        say: ['To recap.', 'Linearity lets us add stationary states. The general solution has one clock for each energy.', 'Fourier’s trick gives each coefficient as an overlap integral with the starting state.', 'The squared coefficients are the probabilities of the energies. They add to one, and they give the average energy. None of this changes in time.', 'And all motion lives in the cross terms, at the differences of the energies. Next, we solve our first potential: the infinite square well.']
      }
    ],
    explore: [
      {
        sim: 'superposition', title: 'Mixtures of stationary states',
        config: { system: 'well', coeffs: [[1, 0], [1, 0]], nmax: 4 },
        intro: 'The sim builds $\\Psi = \\sum c_n\\psi_ne^{-iE_nt/\\hbar}$ from the stationary states of a box of width 1, which Lesson 2.4 derives. Units: $\\hbar = m = 1$, so $E_n = n^2\\pi^2/2$. The sliders set the sizes and phases of the coefficients; the sim rescales them so that $\\sum|c_n|^2 = 1$. The bars show $P(E_n) = |c_n|^2$.',
        tasks: [
          'With $|c_1| = |c_2| = 1$, predict the period of the motion from $2\\pi\\hbar/(E_2 - E_1)$. Compare with the **period** readout, then check it against the time readout at two successive peaks of $\\langle x\\rangle$.',
          'Predict $\\langle H\\rangle$ for this state before reading it. Then change the phase of $c_2$. Which readouts change, and which do not?',
          'Lower $|c_2|$ to $0.5$. How do the bars, $\\langle H\\rangle$, and the size of the swing in $\\langle x\\rangle$ change?',
          'Add $|c_3| = 1$. The energy differences are now $3E_1$, $5E_1$, and $8E_1$. Predict the period of the full pattern, then compare with the readout.',
          'Set $|c_1| = |c_2| = 1$ and $c_3 = 0$, then press **Measure E**. A measurement leaves only the energy it found, so press **Reset** to restore the mixture after each try, and keep a tally over ten tries. How often does each energy come up?'
        ]
      }
    ],
    examples: [
      {
        title: 'A mixture with a complex coefficient',
        prompt: 'A particle starts in $\\Psi(x,0) = A\\big[2\\psi_1 + (1 - i)\\,\\psi_2\\big]$, where $\\psi_1$ and $\\psi_2$ are real, orthonormal stationary states with $E_1 = 0.10$ eV and $E_2 = 0.40$ eV. Find $A$, the energy probabilities, $\\langle H\\rangle$, $\\Psi(x,t)$, and the period of the motion, and say what the factor $1 - i$ does. Use $h = 4.136\\times10^{-15}$ eV·s.',
        steps: [
          '**Normalize.** $\\sum|c_n|^2 = |A|^2\\big(|2|^2 + |1 - i|^2\\big) = |A|^2(4 + 2) = 1$, so $A = 1/\\sqrt6$.',
          '**Probabilities.** $P(E_1) = |2/\\sqrt6|^2 = \\tfrac23$ and $P(E_2) = |(1 - i)/\\sqrt6|^2 = \\tfrac26 = \\tfrac13$. They add to one.',
          '**Average energy.** $\\langle H\\rangle = \\tfrac23(0.10) + \\tfrac13(0.40)$ eV $= 0.0667 + 0.1333$ eV $= 0.200$ eV.',
          '**Attach the clocks.** $\\Psi(x,t) = \\tfrac{1}{\\sqrt6}\\big[2\\psi_1e^{-iE_1t/\\hbar} + (1 - i)\\,\\psi_2e^{-iE_2t/\\hbar}\\big]$.',
          '**The cross term.** With real $\\psi_n$, $|\\Psi|^2$ contains $2\\Re\\big(c_1^*c_2\\,e^{-i\\omega t}\\big)\\psi_1\\psi_2$ with $\\omega = (E_2 - E_1)/\\hbar$. Here $c_1^*c_2 = \\tfrac{2(1 - i)}{6} = \\tfrac{\\sqrt2}{3}e^{-i\\pi/4}$, so the cross term is $\\tfrac{2\\sqrt2}{3}\\,\\psi_1\\psi_2\\cos(\\omega t + \\pi/4)$.',
          '**Period.** $T = 2\\pi/\\omega = h/(E_2 - E_1) = (4.136\\times10^{-15})/0.30$ s $= 1.38\\times10^{-14}$ s $= 13.8$ fs.',
          '**What $1 - i$ does.** Its size sets $P(E_2)$; its phase, $-\\pi/4$, shifts the timing. The cross term is at $\\cos(\\pi/4) = 0.71$ of its largest value at $t = 0$ and reaches its most negative value when $\\omega t = 3\\pi/4$, that is at $\\tfrac38T = 5.2$ fs.'
        ],
        takeaway: 'The sizes of the coefficients fix the odds of each energy and the average energy. Their relative phase fixes only the timing of the motion.'
      },
      {
        title: 'Reading a state from its measurement record',
        prompt: 'Many identically prepared particles are measured. Their energies come out $1.00$ eV in $36\\%$ of the trials and $2.20$ eV in $64\\%$, and nothing else ever appears. Find $|c_1|$, $|c_2|$, $\\langle H\\rangle$, and $\\sigma_H$, and say what the record cannot tell you. Use $h = 4.136\\times10^{-15}$ eV·s.',
        steps: [
          '**Sizes of the coefficients.** $|c_1|^2 = 0.36$ and $|c_2|^2 = 0.64$, so $|c_1| = 0.6$ and $|c_2| = 0.8$.',
          '**Average energy.** $\\langle H\\rangle = 0.36(1.00) + 0.64(2.20)$ eV $= 0.360 + 1.408$ eV $= 1.768$ eV.',
          '**Average of $H^2$.** $\\langle H^2\\rangle = 0.36(1.00)^2 + 0.64(2.20)^2$ eV² $= 0.360 + 3.098$ eV² $= 3.458$ eV².',
          '**Spread.** $\\sigma_H^2 = 3.458 - (1.768)^2 = 3.458 - 3.126 = 0.332$ eV², so $\\sigma_H = 0.576$ eV.',
          '**A check for two levels.** With $p_1 + p_2 = 1$, the variance simplifies to $p_1p_2(E_2 - E_1)^2$, so $\\sigma_H = |c_1||c_2|(E_2 - E_1) = 0.6 \\times 0.8 \\times 1.20$ eV $= 0.576$ eV. It agrees.',
          '**What is missing.** Energy measurements give only $|c_n|^2$. The relative phase of $c_1$ and $c_2$ never shows up in them; it shows up in other measurements, such as position, through the timing of the motion.',
          '**The motion.** Whatever the phase, the density oscillates with period $h/(E_2 - E_1) = (4.136\\times10^{-15})/1.20$ s $= 3.45$ fs.'
        ],
        takeaway: 'A record of energy measurements gives the probabilities $|c_n|^2$, the average energy, and the spread, but never the phases. The phases govern only how the state moves.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Probability',
        prompt: 'A particle starts in $\\Psi(x,0) = A\\big[\\psi_2 + (1 + i)\\,\\psi_5\\big]$, with orthonormal stationary states $\\psi_n$. What is the probability that an energy measurement gives $E_5$?',
        answer: 0.6667, tol: 0.005,
        hints: ['First normalize: $|A|^2\\big(|1|^2 + |1 + i|^2\\big) = 1$.', '$|1 + i|^2 = 1^2 + 1^2 = 2$.'],
        solution: 'Normalization: $|A|^2(1 + 2) = 1$, so $|A|^2 = \\tfrac13$. Then $P(E_5) = |A|^2|1 + i|^2 = \\tfrac23 \\approx 0.667$, and $P(E_2) = \\tfrac13$. Check: they add to one.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Average energy',
        prompt: 'A system has stationary states with energies $E_1 = -13.6$ eV and $E_2 = -3.40$ eV. A state has $P(E_1) = 0.6$ and $P(E_2) = 0.4$. Find $\\langle H\\rangle$ in eV.',
        answer: -9.52, tol: 0.005, units: 'eV',
        hints: ['$\\langle H\\rangle = \\sum_n P(E_n)\\,E_n$.'],
        solution: '$\\langle H\\rangle = 0.6(-13.6) + 0.4(-3.40)$ eV $= -8.16 - 1.36$ eV $= -9.52$ eV. It lies between the two energies, closer to the more likely one, as a weighted average must.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Period',
        prompt: 'A mixture of two stationary states has energies $1.20$ eV and $1.95$ eV. How long does its density take to return to its starting shape? Give the time in femtoseconds. Use $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 5.51, tol: 0.01, units: 'fs',
        hints: ['The cross term oscillates at $\\omega = (E_2 - E_1)/\\hbar$.', 'The period is $2\\pi/\\omega = h/(E_2 - E_1)$.'],
        solution: '$T = h/(E_2 - E_1) = (4.136\\times10^{-15}\\ \\text{eV·s})/(0.75\\ \\text{eV}) = 5.51\\times10^{-15}$ s $= 5.51$ fs. Only the difference of the energies matters.'
      },
      {
        id: 'p4', level: 1, type: 'expr', tag: 'The fastest beat',
        prompt: 'A state mixes three stationary states with energies $E_1 < E_2 < E_3$, all with nonzero coefficients. What is the highest angular frequency at which its density oscillates? Enter it in terms of `E1`, `E3`, and `hbar`.',
        answer: '(E3 - E1)/hbar', vars: { E1: [0.5, 1], E3: [2, 4], hbar: [0.5, 2] }, placeholder: '(E3 - E1)/hbar',
        hints: ['Each pair of states gives a cross term at the difference of its two energies.'],
        solution: 'The pairs give angular frequencies $(E_2 - E_1)/\\hbar$, $(E_3 - E_2)/\\hbar$, and $(E_3 - E_1)/\\hbar$. The largest difference is $E_3 - E_1$, so the fastest beat is $(E_3 - E_1)/\\hbar$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'From the average',
        prompt: 'A state contains only the energies $E_1$ and $E_2 = 4E_1$, and its average energy is $\\langle H\\rangle = 2E_1$. What is the probability of measuring $E_2$?',
        answer: 0.3333, tol: 0.005,
        hints: ['Call the probabilities $p_1$ and $p_2$. You have two equations: they add to one, and $p_1E_1 + p_2(4E_1) = 2E_1$.'],
        solution: 'From $p_1 + p_2 = 1$ and $p_1 + 4p_2 = 2$, subtract to get $3p_2 = 1$, so $p_2 = \\tfrac13$ and $p_1 = \\tfrac23$. Check: $\\tfrac23E_1 + \\tfrac13(4E_1) = 2E_1$.'
      },
      {
        id: 'p6', level: 2, type: 'multi', tag: 'Half a beat later',
        prompt: 'A particle is in $\\Psi = \\tfrac{1}{\\sqrt2}\\big(\\psi_1e^{-iE_1t/\\hbar} + \\psi_2e^{-iE_2t/\\hbar}\\big)$ with real $\\psi_n$. Which of these are the same at $t = 0$ and at $t = \\pi\\hbar/(E_2 - E_1)$? Select all that apply.',
        choices: ['$P(E_1)$', '$\\langle H\\rangle$', 'The density $|\\Psi|^2$ at every point', '$\\sigma_H$', 'The total probability $\\int|\\Psi|^2\\,\\dd x$'],
        answer: [0, 1, 3, 4],
        hints: ['At that time the cross term has $\\cos\\omega t = \\cos\\pi = -1$.'],
        solution: 'At $t = \\pi\\hbar/(E_2 - E_1)$ we have $\\omega t = \\pi$, so the cross term $\\psi_1\\psi_2\\cos\\omega t$ has flipped sign and the density has changed wherever $\\psi_1\\psi_2 \\ne 0$. Everything built from $|c_n|^2$ is unchanged: $P(E_1) = \\tfrac12$, $\\langle H\\rangle = \\tfrac12(E_1 + E_2)$, $\\sigma_H = \\tfrac12(E_2 - E_1)$, and the total probability, $1$.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Spread',
        prompt: 'A state has $P(E_1) = 0.5$, $P(E_2) = 0.3$, $P(E_3) = 0.2$, with $E_n = n^2E_1$. Find $\\sigma_H$ in units of $E_1$.',
        answer: 3.041, tol: 0.005,
        hints: ['You already know $\\langle H\\rangle = 3.5\\,E_1$ from the lecture.', '$\\langle H^2\\rangle = \\sum P(E_n)E_n^2$, with $E_n^2 = n^4E_1^2$.'],
        solution: '$\\langle H^2\\rangle = 0.5(1) + 0.3(16) + 0.2(81) = 0.5 + 4.8 + 16.2 = 21.5$ in units of $E_1^2$. Then $\\sigma_H^2 = 21.5 - 3.5^2 = 21.5 - 12.25 = 9.25$, so $\\sigma_H = 3.04\\,E_1$. The spread is large because $E_3$ sits far above the average.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'When the pattern repeats',
        prompt: 'A state mixes three stationary states with energies $1.00$ eV, $2.50$ eV, and $4.00$ eV, all with nonzero coefficients. After what shortest time does the density return to its starting shape? Give it in femtoseconds. Use $h = 4.136\\times10^{-15}$ eV·s.',
        answer: 2.757, tol: 0.01, units: 'fs',
        hints: ['The density contains cross terms at the three differences: $1.50$, $3.00$, and $1.50$ eV.', 'All cross terms are back in step when every difference has completed a whole number of turns. Every difference is a whole multiple of $1.50$ eV.'],
        solution: 'The differences are $1.50$, $1.50$, and $3.00$ eV, all whole multiples of $\\Delta = 1.50$ eV, and no larger number divides them all. Each cross term returns after $h/\\Delta$ or a fraction of it, so the whole density repeats at $T = h/\\Delta = (4.136\\times10^{-15})/1.50$ s $= 2.76\\times10^{-15}$ s $= 2.76$ fs. It cannot repeat sooner, because the two slowest cross terms need exactly this long. The wave function itself is then back too, up to the overall phase $e^{-iE_1T/\\hbar}$, which has no effect on anything measurable.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'A floor under the average',
        prompt: 'Let $E_1$ be the lowest allowed energy. Show that every state has $\\langle H\\rangle \\ge E_1$, and that equality holds only if the state is the ground state (times a phase).',
        hints: ['Write $\\langle H\\rangle = \\sum_n|c_n|^2E_n$ and use $E_n \\ge E_1$ in every term.', 'Then use $\\sum|c_n|^2 = 1$. For equality, ask which terms can be nonzero.'],
        solution: 'Since $E_n \\ge E_1$ for every $n$ and $|c_n|^2 \\ge 0$, $\\langle H\\rangle = \\sum_n|c_n|^2E_n \\ge \\sum_n|c_n|^2E_1 = E_1\\sum_n|c_n|^2 = E_1$. The difference is $\\langle H\\rangle - E_1 = \\sum_n|c_n|^2(E_n - E_1)$, a sum of terms that are each zero or positive. It vanishes only if $|c_n|^2 = 0$ for every $n$ with $E_n > E_1$, so the state is $c_1\\psi_1$ with $|c_1| = 1$. This simple inequality is the seed of the variational method of Lesson 6.7: any guess for a wave function gives an average energy at or above the ground-state energy.'
      }
    ],
    keyIdeas: [
      'The Schrödinger equation is linear, so $\\Psi(x,t) = \\sum_n c_n\\psi_n(x)e^{-iE_nt/\\hbar}$ is a solution, with one clock per energy.',
      'The coefficients come from the starting state by Fourier’s trick, $c_n = \\int\\psi_n^*\\Psi(x,0)\\,\\dd x$, which rests on orthonormality.',
      'An energy measurement gives one of the $E_n$, with probability $|c_n|^2$. The probabilities add to one, and $\\langle H\\rangle = \\sum|c_n|^2E_n$; none of this changes in time.',
      'Motion lives in the cross terms between different energies, which oscillate at the angular frequencies $(E_m - E_n)/\\hbar$.'
    ],
    equations: [
      { label: 'General solution', tex: '\\Psi(x,t) = \\sum_n c_n\\,\\psi_n(x)\\,e^{-iE_nt/\\hbar}' },
      { label: 'Fourier’s trick', tex: 'c_n = \\int \\psi_n^*(x)\\,\\Psi(x,0)\\,\\dd x' },
      { label: 'Energy probabilities', tex: 'P(E_n) = |c_n|^2, \\qquad \\sum_n |c_n|^2 = 1' },
      { label: 'Average energy', tex: '\\langle H\\rangle = \\sum_n |c_n|^2\\,E_n' },
      { label: 'Two-state beat', tex: '\\omega = \\frac{E_2 - E_1}{\\hbar}' }
    ],
    terms: [
      { term: 'Linear equation', def: 'An equation for which any combination $a\\Psi_1 + b\\Psi_2$ of solutions is again a solution.' },
      { term: 'General solution', def: 'The sum $\\sum c_n\\psi_ne^{-iE_nt/\\hbar}$ of stationary states, which can match any acceptable starting state.' },
      { term: 'Kronecker delta', def: 'The symbol $\\delta_{mn}$, equal to $1$ when $m = n$ and $0$ otherwise.' },
      { term: 'Cross term', def: 'The part of $|\\Psi|^2$ that pairs two different stationary states. It carries all the time dependence of the density.' },
      { term: 'Bohr frequency', def: 'The angular frequency $(E_m - E_n)/\\hbar$ at which a mixture of two stationary states oscillates.' }
    ],
    further: [
      'Lesson 2.6 computes the coefficients $c_n$ for real starting states in the infinite square well.',
      'Lesson 2.7 follows the motion of mixtures in the well, including a packet that falls apart and rebuilds itself.'
    ]
  });

  // ======================================================================= 2.4
  // The energy ladder of the box, wave functions drawn at the height of their energies (E in units of E1).
  function ladderScene(g, s, o) {
    const c = g.c, nmax = o.nmax || 4, top = nmax * nmax + 2.5;
    const F = g.frame(330, 140, 560, 500, [-0.18, 1.18], [-0.08 * top, top]);
    g.rect(F.X(-0.18), F.y, F.X(0) - F.X(-0.18), F.Y(0) - F.y, { fill: c.potential });
    g.rect(F.X(1), F.y, F.X(1.18) - F.X(1), F.Y(0) - F.y, { fill: c.potential });
    g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
    g.text('E = 0', F.X(-0.18) - 18, F.Y(0), { font: 'mono', size: 18, color: c.fg3, align: 'right' });
    const t0 = (s.cues[o.levelsAt || 0] || 0), amp = 0.055 * top;
    for (let n = 1; n <= nmax; n++) {
      const a = g.U.ease((s.T - t0 - 0.35 * (n - 1)) / 0.6) * (s.cue >= (o.levelsAt || 0) ? 1 : 0);
      if (a <= 0) continue;
      const E = n * n, hi = o.hiAt !== undefined && s.cue >= o.hiAt && n === 1;
      g.hline(F, E, { color: hi ? c.purple : c.fg3, width: hi ? 2.5 : 1.2, x0: 0, x1: 1, alpha: a });
      if (o.prob !== undefined && s.cue >= o.prob) {
        const ap = g.alpha(s, o.prob, 0.8);
        g.fn(F, x => E + 1.8 * amp * Math.sin(n * PI * x) ** 2, { from: 0, to: 1, color: hi ? c.purple : c.sky, width: 2.2, fill: true, fillAlpha: 0.25, base: E, alpha: a * ap });
        g.fn(F, x => E + amp * Math.sin(n * PI * x), { from: 0, to: 1, color: hi ? c.purple : c.sky, width: 2.2, alpha: a * (1 - ap) });
      } else g.fn(F, x => E + amp * Math.sin(n * PI * x), { from: 0, to: 1, color: hi ? c.purple : c.sky, width: hi ? 3 : 2.2, alpha: a, upto: a });
      g.tex('lab' + n, n === 1 ? 'E_1' : n * n + 'E_1', F.X(1.18) + 18, F.Y(E), { size: 26, anchor: 'w', alpha: a, color: hi ? c.purple : c.fg2 });
      g.text('n = ' + n, F.X(-0.18) - 18, F.Y(E), { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a });
    }
    if (o.gapsAt !== undefined) {
      const a1 = g.alpha(s, o.gapsAt);
      [[1, 4, '3E_1'], [4, 9, '5E_1'], [9, 16, '7E_1'], [16, 25, '9E_1']].slice(0, nmax - 1).forEach(([lo, hi_, lab], i) => {
        const x = F.X(1.18) + 120;
        g.arrow(x, F.Y(lo) - 4, x, F.Y(hi_) + 6, { color: c.gold, width: 2, head: 10, alpha: a1 });
        g.tex('gap' + i, lab, x + 14, F.Y((lo + hi_) / 2), { size: 22, anchor: 'w', color: c.gold, alpha: a1 });
      });
    }
    if (o.hiAt !== undefined) g.md('zp', 'No rung at $E = 0$: the lowest, $E_1$, lies above it.', 640, 655, { size: 24, color: c.purple, alpha: g.alpha(s, o.hiAt) });
    return F;
  }

  QM.lesson({
    id: 'q2l4',
    title: 'The infinite square well: solving it',
    hook: 'Walls on both sides force the energy into a discrete ladder, and the lowest rung is not zero.',
    objectives: [
      'Set up the infinite square well and explain why $\\psi = 0$ outside the box and at both walls.',
      'Solve $\\psi\'\' = -k^2\\psi$ inside the box and use the boundary conditions to show that only $k_n = n\\pi/a$, with $n = 1, 2, 3, \\dots$, works.',
      'Derive $E_n = n^2\\pi^2\\hbar^2/2ma^2$, explain why there is no state with $n = 0$ or with $E \\le 0$, and compute energies for real particles.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.4', title: 'The infinite square well: solving it', sub: 'Walls on both sides, and an energy that comes in steps', size: 88 },
        say: ['We now have a strategy: find the stationary states, then build everything else from them.', 'This lesson carries it out for the simplest confining potential, a particle trapped between two perfect walls. The walls will force the energy into a discrete ladder.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The potential: free inside, forbidden outside', 'Inside the box: the equation $\\psi\'\' = -k^2\\psi$', 'The walls: boundary conditions', 'Only certain $k$ fit, so only certain energies', 'No zero or negative energies, and some numbers'] },
        say: ['Here is the plan.', 'We set up the potential: free inside the box, forbidden outside.', 'Inside, the Schrödinger equation becomes the oscillation equation from Part I.', 'We apply the conditions at the walls.', 'We find that only certain wave numbers fit, and so only certain energies are allowed.', 'And we check that no zero or negative energy sneaks in, then put in numbers for real particles.'],
        hold: 1
      },
      {
        section: 'The setup',
        show: {
          type: 'canvas', title: 'A particle in a box',
          draw(g, s) {
            const c = g.c, F = g.frame(220, 200, 840, 330, [-0.28, 1.28], [-0.1, 1.5]);
            const a0 = g.alpha(s, 0, 0.6);
            boxWalls(g, F, { floor: 0, over: 10, alpha: a0 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5, alpha: a0 });
            const u = (s.T * 0.42) % 2, xb = 0.06 + 0.88 * (u < 1 ? u : 2 - u);
            g.dot(F.X(xb), F.Y(0.12), { r: 12, color: c.gold, alpha: a0 });
            g.tex('vin', 'V(x) = 0', F.X(0.5), F.Y(0.75), { size: 38, alpha: g.alpha(s, 1) });
            g.tex('vl', 'V = \\infty', F.X(-0.14), F.Y(1.25), { size: 32, alpha: g.alpha(s, 2), color: c.fg2 });
            g.tex('vr', 'V = \\infty', F.X(1.14), F.Y(1.25), { size: 32, alpha: g.alpha(s, 2), color: c.fg2 });
            g.md('cap', 'Classically: any energy at all. Quantum mechanically: only certain energies.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Picture a particle that moves freely along a line between x equals zero and x equals a. The number a is the width of the box.', 'Inside the box nothing pushes on the particle, so its potential energy is zero.', 'Outside, the potential energy is infinite. The walls are perfectly hard, and the particle can never be found beyond them.', 'A classical particle would bounce back and forth forever, with any energy at all. Quantum mechanics will allow only certain energies.']
      },
      {
        show: {
          type: 'eq', title: 'Outside and inside',
          lines: [
            { tex: 'V(x) = \\begin{cases} 0, & 0 < x < a \\\\ \\infty, & \\text{otherwise} \\end{cases}', at: 1 },
            { tex: '\\psi(x) = 0 \\quad \\text{for } x \\le 0 \\text{ and } x \\ge a', note: 'an infinite potential energy: no chance of being there (Lesson 2.16 shows this as the limit of a very deep well)', at: 2 },
            { tex: '-\\frac{\\hbar^2}{2m}\\,\\psi\'\'(x) = E\\,\\psi(x), \\qquad 0 < x < a', note: 'the time-independent equation of Lesson 2.1, with $V = 0$; $m$ is the mass of the particle', at: 3 }
          ]
        },
        say: ['Write the potential down.', 'It is zero between zero and a, and infinite everywhere else.', 'Where the potential is infinite, the wave function must be zero. A particle there would need infinite energy, so the probability of finding it there is zero.', 'Inside, V is zero, so the time-independent Schrödinger equation from Lesson 2.1 keeps only its kinetic term: minus h bar squared over two m, times psi double prime, equals E psi.']
      },
      {
        section: 'Inside the box',
        show: {
          type: 'eq', title: 'The oscillation equation',
          lines: [
            { tex: '\\psi\'\' = -\\frac{2mE}{\\hbar^2}\\,\\psi', note: 'multiply both sides by $-2m/\\hbar^2$', at: 0 },
            { tex: 'k \\equiv \\frac{\\sqrt{2mE}}{\\hbar} \\quad (E > 0), \\qquad k^2 = \\frac{2mE}{\\hbar^2}', note: 'a name for the constant: the wave number', at: 1 },
            { tex: '\\psi\'\' = -k^2\\,\\psi', box: true, note: 'the oscillation equation of Lesson M4.2', at: 2 }
          ]
        },
        say: ['Tidy this up by multiplying both sides by minus two m over h bar squared.', 'The constant two m E over h bar squared appears so often that it gets a name. If E is positive, call its square root k, the wave number. Then k squared is two m E over h bar squared.', 'The equation becomes psi double prime equals minus k squared psi. This is the oscillation equation of Lesson M4.2. We come back later to the cases where E is zero or negative.']
      },
      {
        show: {
          type: 'eq', title: 'Its general solution',
          lines: [
            { tex: '\\psi(x) = A\\sin kx + B\\cos kx', box: true, note: 'two constants, $A$ and $B$ (Lesson M4.2)', at: 0 },
            { tex: '\\psi\' = kA\\cos kx - kB\\sin kx', note: 'differentiate once', at: 1 },
            { tex: '\\psi\'\' = -k^2A\\sin kx - k^2B\\cos kx = -k^2\\,\\psi', note: 'differentiate again: it works for every $A$, $B$, and $k$', at: 2 }
          ]
        },
        say: ['Recall the general solution from Lesson M4.2: a sine plus a cosine, with two constants, A and B.', 'Check it. Differentiate once: the sine becomes k cosine, and the cosine becomes minus k sine.', 'Differentiate again, and every term picks up another factor of k and another sign change. The result is minus k squared times the original function, for any A, any B, and any k.']
      },
      {
        section: 'The walls',
        show: {
          type: 'eq', title: 'The left wall removes the cosine',
          lines: [
            { tex: '\\psi(0) = 0', note: '$\\psi$ is zero just outside, and it cannot jump (a jump would cost infinite energy: Lesson 2.6)', at: 0 },
            { tex: '\\psi(0) = A\\sin 0 + B\\cos 0 = A\\cdot 0 + B\\cdot 1 = B', at: 1 },
            { tex: 'B = 0 \\quad\\Longrightarrow\\quad \\psi(x) = A\\sin kx', box: true, at: 2 }
          ]
        },
        say: ['Now the walls. The wave function is zero just outside the box, and it cannot jump, so it must also be zero at each wall. These are the boundary conditions.', 'At the left wall, x equals zero. The sine of zero is zero and the cosine of zero is one, so psi of zero is just B.', 'For psi of zero to vanish, B must be zero. The cosine is gone, and only the sine is left.']
      },
      {
        show: {
          type: 'canvas', title: 'The right wall chooses the wavelength',
          draw(g, s) {
            const c = g.c, F = g.frame(200, 200, 880, 340, [-0.14, 1.14], [-1.35, 1.35]);
            boxWalls(g, F, { floor: -1.35 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
            g.tex('cond', '\\psi(a) = A\\sin ka = 0', 640, 156, { size: 32, alpha: g.alpha(s, 0) });
            if (s.cue <= 1) {
              let kk = 1.62;
              if (s.cue === 1) kk = 0.62 + 2.0 * g.U.easeInOut((s.T - s.cues[1]) / 9);
              const end = Math.sin(PI * kk), ok = Math.abs(end) < 0.03;
              g.fn(F, x => Math.sin(PI * kk * x), { from: 0, to: 1, color: c.purple, width: 3 });
              g.dot(F.X(0), F.Y(0), { r: 9, color: c.good });
              g.dot(F.X(1), F.Y(end), { r: 9, color: ok ? c.good : c.coral });
              if (s.cue === 1) g.md('ka', '$ka = ' + kk.toFixed(2) + '\\pi$: ' + (ok ? 'fits' : 'misses the wall'), 640, 600, { size: 26, color: ok ? c.good : c.coral });
            } else {
              const a2 = g.alpha(s, 2, 0.8);
              [1, 2, 3].forEach((n, i) => {
                g.fn(F, x => Math.sin(n * PI * x), { from: 0, to: 1, color: [c.purple, c.teal, c.gold][i], width: 3, alpha: a2 });
              });
              g.dot(F.X(0), F.Y(0), { r: 9, color: c.good }); g.dot(F.X(1), F.Y(0), { r: 9, color: c.good, alpha: a2 });
              g.md('ns', 'Whole numbers of half-wavelengths fit: $ka = \\pi,\\ 2\\pi,\\ 3\\pi,\\ \\dots$', 640, 600, { size: 26, color: c.good, alpha: a2 });
              g.md('a0', 'The other way out, $A = 0$, leaves $\\psi = 0$ everywhere: no particle.', 640, 648, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) });
            }
          }
        },
        say: ['At the right wall, x equals a, the sine must vanish too. So A times the sine of k a must be zero.', 'Watch what happens as k changes. For most values the sine misses: it ends above or below zero at the wall, marked by the red dot.', 'It lands exactly on zero only when k a is a whole multiple of pi: one half wavelength across the box, then two, then three.', 'Setting A to zero would also satisfy the condition, but then psi is zero everywhere and there is no particle at all. So the sine of k a must be zero.']
      },
      {
        show: {
          type: 'eq', title: 'Only certain wave numbers',
          lines: [
            { tex: '\\sin ka = 0 \\quad\\Longleftrightarrow\\quad ka = n\\pi', note: 'the zeros of the sine; the same step as in Lesson M4.4', at: 0 },
            { tex: 'k_n = \\frac{n\\pi}{a}, \\qquad n = 1, 2, 3, \\dots', box: true, at: 1 },
            { tex: 'n = 0:\\ \\psi = A\\sin 0 = 0 \\ \\text{(no state)}; \\qquad n < 0:\\ \\sin(-kx) = -\\sin kx \\ \\text{(the same state)}', size: 28, at: 2 }
          ]
        },
        say: ['The sine is zero exactly at whole multiples of pi. So k a must equal n pi, just as in the eigenvalue problem of Lesson M4.4.', 'The allowed wave numbers are k sub n equals n pi over a.', 'Which n count? n equal to zero gives a sine that is zero everywhere: no state. A negative n gives the same sine with a minus sign, the same physical state. So n runs over the positive whole numbers.']
      },
      {
        show: {
          type: 'eq', title: 'Only certain energies',
          lines: [
            { tex: 'k^2 = \\frac{2mE}{\\hbar^2} \\quad\\Longrightarrow\\quad E = \\frac{\\hbar^2k^2}{2m}', note: 'solve the definition of $k$ for $E$', at: 0 },
            { tex: 'E_n = \\frac{\\hbar^2}{2m}\\Big(\\frac{n\\pi}{a}\\Big)^2', note: 'substitute $k_n = n\\pi/a$', at: 1 },
            { tex: 'E_n = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}, \\qquad n = 1, 2, 3, \\dots', box: true, at: 2 }
          ]
        },
        say: ['Turn the allowed wave numbers into allowed energies by solving the definition of k for E: E equals h bar squared k squared over two m.', 'Substitute k sub n equals n pi over a.', 'Square it out, and you have the central result of this lesson: E sub n equals n squared pi squared h bar squared, over two m a squared.', 'In words: the energy of a particle in a box cannot take just any value. It comes in a ladder of steps, labeled by the whole number n.'],
        hold: 1.5
      },
      {
        show: { type: 'canvas', title: 'The energy ladder', draw(g, s) { ladderScene(g, s, { levelsAt: 0, gapsAt: 1, hiAt: 2, nmax: 4 }); } },
        say: ['Here is the ladder, with each allowed wave function drawn at the height of its energy.', 'The rungs spread apart as you climb, because the energy grows as n squared. The gaps go three, five, seven, and so on, in units of the lowest energy.', 'And there is no rung at zero. The lowest energy, E one, is called the ground state energy, and it is greater than zero.'],
        ask: { q: 'An electron and a proton are each trapped in boxes of the same width. Whose ground-state energy is larger?', choices: ['The electron’s', 'The proton’s', 'They are equal', 'It depends on $n$'], answer: 0, explain: '$E_1 = \\pi^2\\hbar^2/2ma^2$ is inversely proportional to the mass. The proton is about 1836 times heavier, so its ground-state energy is about 1836 times smaller.' }
      },
      {
        section: 'No other energies',
        show: {
          type: 'eq', title: 'What about zero or negative energy?', size: 'sm',
          lines: [
            { tex: 'E = 0:\\quad \\psi\'\' = 0 \\;\\Rightarrow\\; \\psi = A + Bx; \\qquad \\psi(0) = \\psi(a) = 0 \\;\\Rightarrow\\; A = B = 0', at: 1 },
            { tex: 'E < 0:\\quad \\psi\'\' = \\kappa^2\\psi, \\quad \\kappa = \\frac{\\sqrt{-2mE}}{\\hbar} \\;\\Rightarrow\\; \\psi = Ce^{\\kappa x} + De^{-\\kappa x}', note: 'growing and decaying exponentials (Lesson M4.3)', at: 2 },
            { tex: '\\psi(0) = 0 \\Rightarrow D = -C; \\qquad \\psi(a) = C\\big(e^{\\kappa a} - e^{-\\kappa a}\\big) = 0 \\Rightarrow C = 0', note: '$e^{\\kappa a} > e^{-\\kappa a}$ whenever $\\kappa a > 0$', at: 3 }
          ]
        },
        say: ['We assumed E was positive. What about zero or negative energies? Lesson M4.4 handled exactly these cases, and the same arguments apply.', 'If E is zero, psi double prime is zero, so psi is a straight line, A plus B x. A straight line that is zero at both walls is zero everywhere.', 'If E is negative, the equation has exponential solutions instead, as in Lesson M4.3, with kappa equal to the square root of minus two m E, over h bar.', 'Vanishing at the left wall makes D equal minus C. At the right wall the two exponentials are never equal, so C must be zero too. No state again.', 'So every allowed energy is positive. A particle in a box can never have zero energy, and the next lesson explains why that makes physical sense.']
      },
      {
        section: 'Numbers',
        show: {
          type: 'table', title: 'How big are the steps?', size: 26,
          head: ['Particle', 'Box width $a$', '$E_1 = \\pi^2\\hbar^2/2ma^2$', 'For scale'],
          rows: [
            ['electron', '0.1 nm, an atom', '37.6 eV', 'the energies of atoms'],
            ['electron', '1 nm', '0.376 eV', 'about a fifth of a visible photon’s energy'],
            ['electron', '10 nm', '3.76 meV', 'a hundred times smaller again'],
            ['proton', '10 fm, a nucleus', '2.05 MeV', 'the energies of nuclei']
          ],
          at: [1, 2, 2, 3]
        },
        say: ['How big are these energies? Here are some cases, using h bar c equals one hundred ninety seven electron volt nanometers, and the electron’s rest energy of half a million electron volts.', 'An electron in a box the size of an atom, a tenth of a nanometer wide, has a ground state energy of about thirty eight electron volts, the scale of atomic energies.', 'Make the box ten times wider and the energy falls a hundredfold, because it goes as one over a squared.', 'And a proton confined to a nucleus has a ground state energy of about two million electron volts, the scale of nuclear physics.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Inside the box $\\psi\'\' = -k^2\\psi$, so $\\psi = A\\sin kx + B\\cos kx$.',
            'The walls demand $\\psi(0) = \\psi(a) = 0$: the cosine goes, and $\\sin ka = 0$ forces $k_n = n\\pi/a$.',
            'So $E_n = n^2\\pi^2\\hbar^2/2ma^2$ with $n = 1, 2, 3, \\dots$: a ladder whose rungs spread as $n^2$.',
            'There is no state with $E \\le 0$: the lowest energy $E_1$ is positive.'
          ]
        },
        say: ['To recap.', 'Inside the box the Schrödinger equation is the oscillation equation, solved by a sine plus a cosine.', 'The walls demand that psi vanish at both ends. The cosine goes, and only wave numbers n pi over a fit.', 'So the energies are n squared pi squared h bar squared, over two m a squared: a ladder whose rungs spread out as n squared.', 'And there is no state with zero or negative energy. The next lesson normalizes these sines and studies their shapes.']
      }
    ],
    explore: [
      {
        sim: 'q2aWallFit', title: 'Which waves fit in the box?',
        config: { kfrac: 1.6, B: 0 },
        intro: 'Inside the box the trial wave function is $\\psi = \\sin kx + B\\cos kx$. The dots at the walls turn green when $\\psi$ vanishes there. On the right, the gold line marks the trial energy on the ladder of allowed energies, in units of $E_1 = \\pi^2\\hbar^2/2ma^2$, so that $E/E_1 = (ka/\\pi)^2$.',
        tasks: [
          'Start at $ka/\\pi = 1.60$ with $B = 0$. Which wall is satisfied, and which is not? Slide $k$ until both dots are green. What is $E/E_1$ there?',
          'Find the next two values of $k$ that fit. Before you look, predict the energies on the ladder and the number of nodes inside the box.',
          'Set $k$ to a fitting value, then raise $B$ from zero. What happens at each wall? Explain why no value of $B$ other than zero can satisfy the left wall.',
          'Set $ka/\\pi = 0.5$. Can any sine with a wavelength longer than twice the box fit? What does that say about energies below $E_1$?',
          'Turn on **Show the allowed sines**. How many half-wavelengths fit across the box in each? Relate that number to $n$.'
        ]
      }
    ],
    examples: [
      {
        title: 'One energy, computed two ways',
        prompt: 'An electron is confined to a region $0.60$ nm wide, modeled as an infinite square well. Find $E_1$ (a) in SI units, then in eV, and (b) with the shortcut constants $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV. Then give $E_2$ and $E_3$. Use $\\hbar = 1.0546\\times10^{-34}$ J·s, $m = 9.109\\times10^{-31}$ kg, and $1$ eV $= 1.602\\times10^{-19}$ J.',
        steps: [
          '**The formula.** $E_1 = \\dfrac{\\pi^2\\hbar^2}{2ma^2}$, with $a = 0.60\\times10^{-9}$ m.',
          '**Numerator.** $\\pi^2\\hbar^2 = 9.870 \\times (1.0546\\times10^{-34})^2 = 1.098\\times10^{-67}$ J²·s².',
          '**Denominator.** $2ma^2 = 2 \\times 9.109\\times10^{-31} \\times (0.60\\times10^{-9})^2 = 6.558\\times10^{-49}$ kg·m².',
          '**Divide, and check the units.** $E_1 = 1.674\\times10^{-19}$ J. The units are J²·s²/(kg·m²) $=$ J, because a joule is kg·m²/s².',
          '**Convert.** $E_1 = (1.674\\times10^{-19})/(1.602\\times10^{-19})$ eV $= 1.04$ eV.',
          '**The shortcut.** Multiply top and bottom by $c^2$: $E_1 = \\dfrac{\\pi^2(\\hbar c)^2}{2(mc^2)a^2} = \\dfrac{9.870 \\times (197.3)^2}{2 \\times 0.511\\times10^6 \\times 0.60^2}$ eV $= \\dfrac{3.842\\times10^5}{3.679\\times10^5}$ eV $= 1.04$ eV. It agrees, with no powers of ten to juggle.',
          '**The next rungs.** $E_2 = 4E_1 = 4.18$ eV and $E_3 = 9E_1 = 9.40$ eV.'
        ],
        takeaway: 'Writing $\\hbar^2/m$ as $(\\hbar c)^2/(mc^2)$ keeps every number in eV and nm. An electron in a box a few tenths of a nanometer wide has energies of a few eV, the scale of chemistry.'
      },
      {
        title: 'Which rungs are these?',
        prompt: 'A particle in an infinite well $2.00$ nm wide has two adjacent energy levels at $0.846$ eV and $1.504$ eV. Which levels are they, what is $E_1$, and what is the particle? Use $\\hbar c = 197.3$ eV·nm.',
        steps: [
          '**Set up the ratio.** Adjacent levels are $E_n = n^2E_1$ and $E_{n+1} = (n+1)^2E_1$, so $E_{n+1}/E_n = \\big((n+1)/n\\big)^2$. The unknown $E_1$ cancels.',
          '**Compute it.** $1.504/0.846 = 1.778$, so $(n+1)/n = \\sqrt{1.778} = 1.333 = \\tfrac43$.',
          '**Solve for $n$.** $3(n + 1) = 4n$ gives $n = 3$. The levels are $E_3$ and $E_4$.',
          '**Find $E_1$.** $E_1 = E_3/9 = 0.846/9$ eV $= 0.0940$ eV. Check: $16E_1 = 1.504$ eV.',
          '**Find the mass.** Solve $E_1 = \\pi^2(\\hbar c)^2/(2mc^2a^2)$ for $mc^2$: $mc^2 = \\dfrac{9.870 \\times (197.3)^2}{2 \\times 0.0940 \\times 2.00^2}$ eV $= \\dfrac{3.842\\times10^5}{0.752}$ eV $= 5.11\\times10^5$ eV.',
          '**Identify it.** $0.511$ MeV is the rest energy of the electron.'
        ],
        takeaway: 'Ratios of energies identify the quantum numbers without knowing the mass or the width. Then a single energy, together with the width, gives the mass.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Gaps',
        prompt: 'In units of $E_1$, how far apart are the fourth and fifth energy levels of an infinite square well?',
        answer: 9, tol: 0.001,
        hints: ['$E_n = n^2E_1$.'],
        solution: '$E_5 - E_4 = (25 - 16)E_1 = 9E_1$. The gaps grow with $n$: $3, 5, 7, 9, \\dots$ in units of $E_1$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'An electron',
        prompt: 'Find the ground-state energy of an electron in an infinite well $0.50$ nm wide, in eV. Use $\\hbar c = 197.3$ eV·nm and $mc^2 = 0.511$ MeV.',
        answer: 1.504, units: 'eV',
        hints: ['$E_1 = \\pi^2(\\hbar c)^2/\\big(2\\,mc^2\\,a^2\\big)$, with $a$ in nm and $mc^2$ in eV.'],
        solution: '$E_1 = \\dfrac{9.870 \\times (197.3)^2}{2 \\times 0.511\\times10^6 \\times 0.25}$ eV $= \\dfrac{3.842\\times10^5}{2.555\\times10^5}$ eV $= 1.50$ eV. It is four times the $0.376$ eV of a 1 nm box, because the width is halved.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Scaling',
        prompt: 'Which single change multiplies every energy of an infinite square well by $9$?',
        choices: ['Triple the width $a$', 'Divide the width $a$ by 3', 'Triple the mass $m$', 'Divide the mass $m$ by 3'],
        answer: 1,
        why: ['$E_n \\propto 1/a^2$, so tripling $a$ divides the energies by 9.', '$E_n \\propto 1/a^2$, so $a/3$ multiplies them by 9.', '$E_n \\propto 1/m$, so tripling $m$ divides them by 3.', 'This multiplies them by 3, not 9.'],
        hints: ['Write down how $E_n$ depends on $m$ and $a$.'],
        solution: '$E_n = n^2\\pi^2\\hbar^2/2ma^2$ scales as $1/(ma^2)$. Only dividing $a$ by 3 gives a factor of $9$. Squeezing the box is far more effective than lightening the particle.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'No n = 0',
        prompt: 'Why does the infinite square well have no state with $n = 0$?',
        choices: ['Because $\\sin(0 \\cdot \\pi x/a) = 0$ for every $x$, so $\\psi$ would vanish everywhere and describe no particle', 'Because $n = 0$ would give a negative energy', 'Because the cosine is not allowed at the left wall', 'Because the box would need zero width'],
        answer: 0,
        why: ['Right. A wave function that is zero everywhere has zero total probability.', '$n = 0$ would give $E = 0$, not a negative energy; and even that state does not exist.', 'True, but the cosine was removed by the left wall for every $n$; it is not why $n = 0$ fails.', 'The width $a$ is fixed; $n$ labels the states.'],
        hints: ['Write $\\psi_n = A\\sin(n\\pi x/a)$ with $n = 0$.'],
        solution: 'With $n = 0$, $\\psi = A\\sin 0 = 0$ at every point. Its integral of $|\\psi|^2$ is zero, so it cannot be normalized and describes no particle. The lowest state is $n = 1$, with $E_1 > 0$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A heavier cousin',
        prompt: 'A muon has the same charge as an electron but a rest energy of $105.7$ MeV. Find its ground-state energy in an infinite well $1.00$ nm wide, in meV ($1$ meV $= 10^{-3}$ eV). Use $\\hbar c = 197.3$ eV·nm.',
        answer: 1.817, units: 'meV',
        hints: ['$E_1 = \\pi^2(\\hbar c)^2/\\big(2\\,mc^2\\,a^2\\big)$ with $mc^2 = 105.7\\times10^6$ eV.'],
        solution: '$E_1 = \\dfrac{9.870 \\times (197.3)^2}{2 \\times 105.7\\times10^6 \\times 1.00^2}$ eV $= \\dfrac{3.842\\times10^5}{2.114\\times10^8}$ eV $= 1.82\\times10^{-3}$ eV $= 1.82$ meV. That is about 207 times smaller than for an electron, the ratio of the two masses.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Matching rungs',
        prompt: 'Two electrons are trapped in infinite wells of widths $a$ and $3a$. Which level $n$ of the wide well has the same energy as level $2$ of the narrow well?',
        answer: 6, tol: 0.001,
        hints: ['Write both energies in units of $\\pi^2\\hbar^2/2ma^2$: the narrow well gives $n^2$, the wide one $n^2/9$.'],
        solution: 'Narrow well: $E_2 = 4$ in units of $\\pi^2\\hbar^2/2ma^2$. Wide well: $E_n = n^2/9$ in the same units. Setting $n^2/9 = 4$ gives $n = 6$. In general level $n$ of the narrow well matches level $3n$ of the wide well: tripling the width packs three times as many rungs below any given energy.'
      },
      {
        id: 'p7', level: 2, type: 'expr', tag: 'A general gap',
        prompt: 'Find the gap $E_{n+1} - E_n$ between neighboring levels of the infinite well. Enter it in terms of `n` and `E1`.',
        answer: '(2*n+1)*E1', vars: { n: [1, 8], E1: [0.5, 2] }, placeholder: '(...)*E1',
        hints: ['$E_n = n^2E_1$, so the gap is $\\big((n+1)^2 - n^2\\big)E_1$.'],
        solution: '$E_{n+1} - E_n = \\big((n+1)^2 - n^2\\big)E_1 = (n^2 + 2n + 1 - n^2)E_1 = (2n + 1)E_1$. The gaps grow linearly with $n$, while the energies themselves grow as $n^2$. So the relative gap $(2n+1)/n^2$ shrinks at high $n$, and the ladder looks nearly continuous there.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Where the model breaks',
        prompt: 'How narrow would an infinite well have to be for an electron’s ground-state energy to equal its rest energy, $mc^2 = 0.511$ MeV? Give the width in picometers ($1$ pm $= 10^{-3}$ nm). Use $\\hbar c = 197.3$ eV·nm.',
        answer: 0.858, units: 'pm',
        hints: ['Set $\\pi^2(\\hbar c)^2/\\big(2\\,mc^2\\,a^2\\big) = mc^2$ and solve for $a$.', 'You should find $a = \\pi\\,\\hbar c/(\\sqrt2\\,mc^2)$.'],
        solution: 'Setting $E_1 = mc^2$ gives $a^2 = \\pi^2(\\hbar c)^2/\\big(2(mc^2)^2\\big)$, so $a = \\dfrac{\\pi\\,\\hbar c}{\\sqrt2\\,mc^2} = \\dfrac{3.1416 \\times 197.3}{1.4142 \\times 0.511\\times10^6}$ nm $= 8.58\\times10^{-4}$ nm $= 0.858$ pm. At that width the electron’s kinetic energy would equal its rest energy, so the nonrelativistic Schrödinger equation no longer applies; such energies could even create new particles. The well model is only trustworthy for boxes much wider than this, which includes everything in atoms and solids.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Dimensional analysis',
        prompt: 'Without solving anything, show that every energy of the infinite well must have the form (a pure number) $\\times\\ \\hbar^2/(ma^2)$. Then say which step of the lesson fixes the pure number $n^2\\pi^2/2$.',
        hints: ['The only quantities in the problem are $\\hbar$ (units J·s), $m$ (kg), and $a$ (m). Look for powers $\\hbar^\\alpha m^\\beta a^\\gamma$ with units of joules, kg·m²/s².', 'Match the powers of kg, m, and s separately.'],
        solution: 'An energy built from $\\hbar$, $m$, and $a$ must be $\\hbar^\\alpha m^\\beta a^\\gamma$ times a pure number. In base units, $\\hbar$ is kg·m²/s, so the product has units kg$^{\\alpha+\\beta}$ m$^{2\\alpha+\\gamma}$ s$^{-\\alpha}$. Matching kg·m²·s$^{-2}$ gives $\\alpha = 2$, then $\\beta = -1$, then $\\gamma = -2$. So $E = (\\text{number}) \\times \\hbar^2/(ma^2)$, and nothing else is possible. Dimensional analysis cannot give the number. In the lesson it comes from the boundary condition $\\sin ka = 0$, which forces $ka = n\\pi$, combined with $E = \\hbar^2k^2/2m$: the number is $n^2\\pi^2/2$.'
      }
    ],
    keyIdeas: [
      'Where the potential is infinite the wave function vanishes, so $\\psi(0) = \\psi(a) = 0$.',
      'Inside the box $\\psi\'\' = -k^2\\psi$ with $k = \\sqrt{2mE}/\\hbar$; the left wall removes the cosine and the right wall demands $\\sin ka = 0$.',
      'Only $k_n = n\\pi/a$ fits, so $E_n = n^2\\pi^2\\hbar^2/2ma^2$ with $n = 1, 2, 3, \\dots$: quantization comes from the boundary conditions.',
      'There is no state with $E \\le 0$, and energies scale as $1/(ma^2)$: an electron in an atom-sized box has energies of tens of eV.'
    ],
    equations: [
      { label: 'Wave number', tex: 'k = \\frac{\\sqrt{2mE}}{\\hbar}' },
      { label: 'Allowed wave numbers', tex: 'k_n = \\frac{n\\pi}{a}, \\quad n = 1, 2, 3, \\dots' },
      { label: 'Energies of the infinite well', tex: 'E_n = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}' }
    ],
    terms: [
      { term: 'Infinite square well', def: 'A potential that is zero on an interval $0 < x < a$ and infinite outside it, confining a particle to the interval.' },
      { term: 'Boundary condition', def: 'A requirement on a solution at the edge of a region, here $\\psi(0) = \\psi(a) = 0$.' },
      { term: 'Wave number', def: 'The constant $k$ in $\\sin kx$; the wavelength is $2\\pi/k$. Inside the box $k = \\sqrt{2mE}/\\hbar$.' },
      { term: 'Ground state', def: 'The stationary state of lowest energy. For the infinite well it is $n = 1$, with $E_1 = \\pi^2\\hbar^2/2ma^2 > 0$.' },
      { term: 'Quantization', def: 'The restriction of a quantity, here the energy, to a discrete set of values.' }
    ],
    further: [
      'Lesson M4.4 solved the same eigenvalue problem, $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$, without any physics.',
      'Lesson 2.16 replaces the infinite walls by finite ones; the wave function then leaks into the walls, and the energies drop a little.'
    ]
  });

  // ======================================================================= 2.5
  // Coefficients c_n = ∫ f ψ_n dx (a = 1, ψ_n = √2 sin nπx) of a sampled function, by the trapezoid rule.
  function sineCoeffs(f, N, M) {
    M = M || 1200;
    const out = [];
    for (let n = 1; n <= N; n++) {
      let s = 0;
      for (let i = 0; i <= M; i++) { const x = i / M, w = (i === 0 || i === M) ? 0.5 : 1; s += w * f(x) * wpsi(n, x); }
      out.push(s / M);
    }
    return out;
  }
  const lopsided = x => 6.75 * x * x * (1 - x); // a smooth hump that peaks at x = 2a/3

  QM.lesson({
    id: 'q2l5',
    title: 'The infinite square well: the states',
    hook: 'Normalized sines, their symmetry and nodes, the probabilities they give, and the properties that make them a complete toolkit.',
    objectives: [
      'Normalize the stationary states of the well, with the integral done step by step, to get $\\psi_n(x) = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$.',
      'Describe their symmetry about the center and their $n - 1$ nodes, and compute the probability of finding the particle in a region.',
      'Use orthonormality and completeness, and explain why the lowest energy cannot be zero.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.5', title: 'The infinite square well: the states', sub: 'Normalized sines, their shapes, and the properties we will lean on', size: 88 },
        say: ['In the last lesson the walls of the box picked out a ladder of energies, each with its own sine wave.', 'This lesson finishes the job. We normalize the sines, study their shapes, and collect the properties that make them so useful.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Normalizing: finding the constant $A$', 'The states on the energy ladder', 'Symmetry and nodes', 'Probabilities of regions', 'Orthonormality, completeness, and the zero-point energy'] },
        say: ['Here is the plan.', 'We fix the constant in front of each sine by normalizing.', 'We look at the states on the energy ladder.', 'We study their symmetry and count their nodes.', 'We compute the probability of finding the particle in part of the box.', 'And we collect three more properties: orthonormality, completeness, and the zero-point energy.'],
        hold: 1
      },
      {
        section: 'Normalizing',
        show: {
          type: 'eq', title: 'Fixing the constant',
          lines: [
            { tex: '\\psi_n(x) = A\\sin\\frac{n\\pi x}{a}, \\qquad E_n = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}', note: 'from Lesson 2.4: a box of width $a$, a particle of mass $m$; $A$ is still unknown', at: 0 },
            { tex: '\\int_0^a |\\psi_n|^2\\,\\dd x = |A|^2\\int_0^a \\sin^2\\frac{n\\pi x}{a}\\,\\dd x = 1', note: '$\\psi = 0$ outside, so the integral runs from $0$ to $a$', at: 1 },
            { tex: '\\sin^2\\theta = \\tfrac12\\big(1 - \\cos 2\\theta\\big)', note: 'the double-angle identity', at: 2 }
          ]
        },
        say: ['Here is where we left off: the allowed states are sines with an unknown constant A in front, and each has its energy E sub n.', 'To fix A, normalize: the total probability must be one. Since psi is zero outside the box, the integral runs only from zero to a.', 'To integrate the sine squared, use the double-angle identity: sine squared of theta equals one half of one minus cosine two theta.']
      },
      {
        show: {
          type: 'eq', title: 'Doing the integral', size: 'sm',
          lines: [
            { tex: '\\int_0^a \\sin^2\\frac{n\\pi x}{a}\\,\\dd x = \\frac12\\int_0^a \\dd x - \\frac12\\int_0^a \\cos\\frac{2n\\pi x}{a}\\,\\dd x', at: 0 },
            { tex: '= \\frac a2 - \\frac12\\Big[\\frac{a}{2n\\pi}\\,\\sin\\frac{2n\\pi x}{a}\\Big]_0^a', note: 'an antiderivative of $\\cos cx$ is $\\frac1c\\sin cx$', at: 1 },
            { tex: '= \\frac a2 - \\frac{a}{4n\\pi}\\big(\\sin 2n\\pi - \\sin 0\\big) = \\frac a2', note: 'both sines are zero', at: 2 },
            { tex: '|A|^2\\,\\frac a2 = 1 \\quad\\Longrightarrow\\quad A = \\sqrt{\\frac 2a}', box: true, note: 'take $A$ real and positive: a constant phase changes nothing (Lesson 2.2)', at: 3 }
          ]
        },
        say: ['Split the integral in two. The first piece is one half times the integral of one, which is a over two.', 'For the second piece, an antiderivative of the cosine of c x is the sine of c x over c. Here c is two n pi over a.', 'Evaluate at the limits. The sine of two n pi and the sine of zero are both zero, so the second piece vanishes, and the integral is a over two.', 'So A squared times a over two equals one, and A is the square root of two over a. A could carry a phase, but a constant phase changes nothing, so we take A real and positive.']
      },
      {
        show: {
          type: 'eq', title: 'The stationary states of the box',
          lines: [
            { tex: '\\psi_n(x) = \\sqrt{\\frac{2}{a}}\\,\\sin\\frac{n\\pi x}{a}, \\qquad 0 \\le x \\le a', box: true, at: 1 },
            { tex: '\\Psi_n(x,t) = \\psi_n(x)\\,e^{-iE_nt/\\hbar}', note: 'each a stationary state (Lesson 2.2)', at: 2 },
            { tex: '\\big[\\psi_n\\big] = \\frac{1}{\\sqrt{\\text{length}}}', note: 'so $|\\psi_n|^2\\,\\dd x$ is a pure number: a probability', at: 3 }
          ]
        },
        say: ['Here, then, are the stationary states of the infinite square well.', 'Each is the square root of two over a, times the sine of n pi x over a, inside the box, and zero outside.', 'Each one, multiplied by its clock, is a stationary state of the kind we met in Lesson 2.2: a definite energy, E sub n, and a density that never changes.', 'Notice the units. Psi has units of one over the square root of a length, so that psi squared times d x is a pure number, a probability.']
      },
      {
        show: { type: 'canvas', title: 'The states on the energy ladder', draw(g, s) { ladderScene(g, s, { levelsAt: 0, prob: 2, nmax: 4 }); g.md('lg', s.cue >= 2 ? 'Shaded: the densities $|\\psi_n|^2$' : 'Each $\\psi_n$ drawn at the height of $E_n$', 640, 655, { size: 23, color: g.c.fg2 }); } },
        say: ['Here they are on the energy ladder, each drawn at the height of its energy.', 'Each state is a whole number of half-waves: one for the ground state, two for the next, and so on. More wiggles mean more curvature, and more kinetic energy.', 'The shaded curves are the probability densities. In the ground state the particle is most likely found near the middle. In the second state, the middle is exactly where it is never found.']
      },
      {
        section: 'Symmetry and nodes',
        show: {
          type: 'eq', title: 'Symmetry about the center', size: 'sm',
          lines: [
            { tex: '\\psi_n(a - x) = \\sqrt{\\tfrac2a}\\,\\sin\\Big(n\\pi - \\frac{n\\pi x}{a}\\Big)', note: 'reflect about the center: $x \\to a - x$', at: 0 },
            { tex: '\\sin(n\\pi - \\theta) = \\sin n\\pi\\,\\cos\\theta - \\cos n\\pi\\,\\sin\\theta = -(-1)^n\\sin\\theta', note: 'the subtraction formula, with $\\sin n\\pi = 0$ and $\\cos n\\pi = (-1)^n$', at: 1 },
            { tex: '\\psi_n(a - x) = (-1)^{n+1}\\,\\psi_n(x)', box: true, note: 'odd $n$: even about the center. Even $n$: odd about the center.', at: 2 }
          ]
        },
        say: ['Look at the symmetry about the center of the box. Reflecting about the center sends x to a minus x.', 'Use the subtraction formula for sine, with the sine of n pi equal to zero and the cosine of n pi equal to minus one to the n.', 'So psi n at the mirror point is plus or minus psi n. For odd n the sign is plus: the state is even about the center. For even n it is minus: the state is odd.']
      },
      {
        show: {
          type: 'canvas', title: 'Reflected about the center',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0, 0.6);
            const p = g.U.easeInOut((s.T - (s.cues[0] || 0) - 1.2) / 2.4), m = 1 - 2 * p;
            [1, 2, 3].forEach((n, i) => {
              const F = g.frame(110 + i * 370, 250, 320, 250, [-0.07, 1.07], [-1.5, 1.5]);
              g.rect(F.X(-0.07), F.y, F.X(0) - F.X(-0.07), F.h, { fill: c.potential, alpha: 0.7 * a0 });
              g.rect(F.X(1), F.y, F.X(1.07) - F.X(1), F.h, { fill: c.potential, alpha: 0.7 * a0 });
              g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.2, alpha: a0 });
              g.vline(F, 0.5, { color: c.fg3, width: 1.2, alpha: a0 });
              const f = x => Math.sin(n * PI * x), xs = [], ys = [], ms = [];
              for (let k = 0; k <= 200; k++) { const x = k / 200; xs.push(0.5 + m * (x - 0.5)); ys.push(f(x)); ms.push(x); }
              g.fn(F, f, { from: 0, to: 1, color: c.purple, width: 3, alpha: a0 });
              g.path(F, xs, ys, { color: c.gold, width: 2.5, alpha: a0 * (p > 0 ? 1 : 0) });
              g.tex('n' + n, '\\psi_' + n, F.X(0.5), F.y - 22, { size: 28, alpha: a0 });
              const odd = n % 2 === 0, at = odd ? 2 : 1;
              g.md('sy' + n, odd ? 'odd: flipped over' : 'even: lands on itself', F.X(0.5), F.y + F.h + 40, { size: 23, color: odd ? c.coral : c.good, alpha: g.alpha(s, at) });
            });
          }
        },
        say: ['Here is the rule in pictures. In each panel, the gold curve is the purple state reflected about the center line.', 'For n equals one and three, the reflection lands right on top of the original: even states.', 'For n equals two, the reflection is the original turned upside down: an odd state. The pattern alternates as you climb: even, odd, even, odd.']
      },
      {
        show: {
          type: 'eq', title: 'Counting the nodes',
          lines: [
            { tex: '\\sin\\frac{n\\pi x}{a} = 0 \\;\\Longleftrightarrow\\; \\frac{n\\pi x}{a} = j\\pi \\;\\Longleftrightarrow\\; x = \\frac{j\\,a}{n}', at: 1 },
            { tex: '0 < x < a \\;\\Longrightarrow\\; j = 1, 2, \\dots, n - 1', at: 2 },
            { tex: '\\psi_n \\text{ has } n - 1 \\text{ nodes inside the box}', box: true, at: 3 }
          ]
        },
        say: ['Next, the nodes: the points inside the box where the wave function crosses zero.', 'The sine is zero when its argument is a whole multiple of pi, which happens at x equals j a over n.', 'For points strictly inside the box, j runs from one up to n minus one.', 'So psi sub n has n minus one nodes. The ground state has none, and each step up the ladder adds one. Lesson 2.18 shows that this counting rule holds for any well in one dimension.'],
        ask: { q: 'Where, inside the box, is a particle in the state $\\psi_4$ never found?', choices: ['At $x = a/4,\\ a/2,\\ 3a/4$', 'At $x = a/2$ only', 'At $x = a/5,\\ 2a/5,\\ 3a/5,\\ 4a/5$', 'Nowhere inside the box'], answer: 0, explain: '$\\psi_4$ has $4 - 1 = 3$ nodes, at $x = ja/4$ for $j = 1, 2, 3$. The density is zero at exactly those points.' }
      },
      {
        section: 'Probabilities of regions',
        show: {
          type: 'eq', title: 'The probability of the left third',
          lines: [
            { tex: 'P_n\\big(0 < x < \\tfrac a3\\big) = \\frac2a\\int_0^{a/3}\\sin^2\\frac{n\\pi x}{a}\\,\\dd x', at: 0 },
            { tex: '= \\frac2a\\Big[\\frac x2 - \\frac{a}{4n\\pi}\\,\\sin\\frac{2n\\pi x}{a}\\Big]_0^{a/3}', note: 'the same two pieces as in the normalization', at: 1 },
            { tex: '= \\frac13 - \\frac{1}{2n\\pi}\\,\\sin\\frac{2n\\pi}{3}', box: true, at: 2 }
          ]
        },
        say: ['Normalized states give real probabilities. What is the chance of finding the particle in the left third of the box?', 'Integrate the density from zero to a over three. The integral splits into the same two pieces as before, but now the sine term does not vanish at the upper limit.', 'The result is one third, minus a correction that depends on n and shrinks as n grows.']
      },
      {
        show: {
          type: 'canvas', title: 'Closing in on the classical answer',
          draw(g, s) {
            const c = g.c, F = g.frame(190, 180, 860, 380, [0.4, 12.6], [0.15, 0.45]);
            const a0 = g.alpha(s, 0, 0.6);
            g.grid(F, { yticks: [0.2, 0.25, 0.3, 0.35, 0.4], xticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], fmtY: v => v.toFixed(2), alpha: a0 });
            g.hline(F, 1 / 3, { color: c.gold, width: 2, alpha: a0 });
            g.md('cl', 'classical: $1/3$', F.X(12.6) + 12, F.Y(1 / 3), { size: 22, color: c.gold, anchor: 'w', alpha: a0 });
            g.text('n', F.X(12.6), F.y + F.h + 44, { font: 'mono', size: 18, color: c.fg3, align: 'right', alpha: a0 });
            g.md('yl', 'probability of the left third', F.x, F.y - 26, { size: 21, color: c.fg2, anchor: 'w', alpha: a0 });
            const t0 = (s.cues[0] || 0) + 1.0;
            for (let n = 1; n <= 12; n++) {
              const a = g.U.ease((s.T - t0 - 0.45 * (n - 1)) / 0.4);
              if (a <= 0) continue;
              const P = 1 / 3 - Math.sin(2 * n * PI / 3) / (2 * n * PI);
              g.vline(F, n, { color: c.fg3, width: 1, y0: 1 / 3, y1: P, alpha: 0.6 * a });
              g.dot(F.X(n), F.Y(P), { r: n === 1 && s.cue >= 1 ? 10 : 7, color: c.purple, alpha: a });
            }
            g.md('p1', '$P_1 = 0.196$: crowded toward the middle', F.X(1) + 22, F.Y(1 / 3 - Math.sin(2 * PI / 3) / (2 * PI)) + 4, { size: 22, color: c.purple, anchor: 'w', alpha: g.alpha(s, 1) });
            g.md('cap', 'At high energy, quantum predictions blend into classical ones.', 640, 650, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is that probability for the first twelve states. A classical particle bouncing at a steady speed would spend exactly one third of its time in the left third.', 'The ground state gives only about point two: it is crowded toward the middle. As n grows the correction shrinks like one over n, and the quantum answer closes in on one third.', 'This is a first glimpse of a general pattern: at high energies, quantum predictions blend into classical ones.']
      },
      {
        section: 'Orthonormality',
        show: {
          type: 'eq', title: 'Different states do not overlap', size: 'sm',
          lines: [
            { tex: '\\int_0^a \\psi_m\\,\\psi_n\\,\\dd x = \\frac2a\\int_0^a \\sin\\frac{m\\pi x}{a}\\,\\sin\\frac{n\\pi x}{a}\\,\\dd x', at: 0 },
            { tex: '\\sin A\\,\\sin B = \\tfrac12\\big[\\cos(A - B) - \\cos(A + B)\\big]', note: 'product to sum (Lesson M5.1)', at: 1 },
            { tex: '= \\frac1a\\int_0^a\\Big[\\cos\\frac{(m - n)\\pi x}{a} - \\cos\\frac{(m + n)\\pi x}{a}\\Big]\\dd x = 0 \\qquad (m \\ne n)', note: 'each cosine runs through whole half-periods', at: 2 },
            { tex: '\\int_0^a \\psi_m^*\\,\\psi_n\\,\\dd x = \\delta_{mn}', box: true, note: 'orthonormal', at: 3 }
          ]
        },
        say: ['The states also have a property we met in Lesson M5.1: different states are orthogonal. Take the overlap integral of two different states.', 'Turn the product of sines into a difference of cosines with the product-to-sum identity.', 'For m different from n, each cosine runs through a whole number of half periods across the box, so its integral is zero. Different states have zero overlap.', 'Together with normalization, this is orthonormality: the overlap of psi m with psi n is the Kronecker delta.']
      },
      {
        show: {
          type: 'canvas', title: 'Completeness: any shape from sines',
          setup(g) { g.state.cn = sineCoeffs(lopsided, 14); },
          draw(g, s) {
            const c = g.c, st = g.state;
            const F = g.frame(120, 180, 720, 360, [0, 1], [-0.2, 1.2]);
            g.grid(F, { yticks: [0, 1], xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2'), alpha: g.alpha(s, 0) });
            g.fn(F, lopsided, { color: c.fg3, width: 4, alpha: g.alpha(s, 0) });
            let N = 0;
            if (s.cue >= 1) N = Math.min(12, 1 + Math.floor(Math.max(0, s.T - s.cues[1]) / 0.85));
            if (N > 0) {
              g.fn(F, x => { let v = 0; for (let k = 1; k <= N; k++) v += st.cn[k - 1] * wpsi(k, x); return v; }, { color: c.purple, width: 3 });
              g.text(N + (N === 1 ? ' term' : ' terms'), F.x + F.w, F.y + 6, { font: 'mono', size: 20, color: c.purple, align: 'right' });
            }
            const B = g.frame(920, 210, 290, 300, [0.3, 10.7], [-0.3, 0.7]);
            g.text('coefficient of each ψₙ', B.x, B.y - 22, { font: 'heading', size: 20, color: c.fg2, alpha: g.alpha(s, 1) });
            g.hline(B, 0, { color: c.axis, alpha: g.alpha(s, 1) });
            for (let k = 1; k <= 10; k++) {
              const v = st.cn[k - 1], on = k <= N, y0 = B.Y(0), y1 = B.Y(v);
              g.rect(B.X(k) - 9, Math.min(y0, y1), 18, Math.max(1, Math.abs(y1 - y0)), { fill: on ? c.purple : c.fg3, alpha: (on ? 1 : 0.35) * g.alpha(s, 1) });
              g.text(String(k), B.X(k), B.Y(-0.3) + 14, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: g.alpha(s, 1) });
            }
            g.md('ft', 'Each coefficient is one overlap integral: Fourier’s trick (Lesson 2.6).', 640, 650, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['And they are complete, as Lesson M5.2 showed for sines: any reasonable function on the interval that vanishes at both walls is a sum of them.', 'Here is a lopsided hump in gray, and in purple the sum of its first few sine components, added one at a time. Each term brings the sum closer.', 'The size of each coefficient comes from one overlap integral, by Fourier’s trick. Lesson 2.6 uses exactly this to break any starting state into stationary states.']
      },
      {
        section: 'Zero-point energy',
        show: {
          type: 'eq', title: 'Why the lowest energy is not zero', size: 'sm',
          lines: [
            { tex: 'E_1 = \\frac{\\pi^2\\hbar^2}{2ma^2} > 0', box: true, note: 'the zero-point energy', at: 0 },
            { tex: '\\sigma_x^2 = \\langle x^2\\rangle - \\langle x\\rangle^2 \\le a\\langle x\\rangle - \\langle x\\rangle^2 \\le \\frac{a^2}{4}', note: 'inside the box $x^2 \\le ax$; the parabola $\\langle x\\rangle\\big(a - \\langle x\\rangle\\big)$ peaks at $a^2/4$', at: 1 },
            { tex: '\\sigma_x \\le \\frac a2 \\;\\;\\Longrightarrow\\;\\; \\sigma_p \\ge \\frac{\\hbar}{2\\sigma_x} \\ge \\frac{\\hbar}{a}', note: 'the uncertainty principle (Lesson 1.12)', at: 1 },
            { tex: '\\langle H\\rangle = \\frac{\\langle p^2\\rangle}{2m} \\ge \\frac{\\sigma_p^2}{2m} \\ge \\frac{\\hbar^2}{2ma^2}', note: 'inside the box $V = 0$, and $\\langle p^2\\rangle = \\sigma_p^2 + \\langle p\\rangle^2$', at: 2 }
          ]
        },
        say: ['Last, the lowest rung. The ground state energy E one is greater than zero. It is called the zero-point energy.', 'Why can a confined particle never be at rest? Its position spread is at most half the box. Then the uncertainty principle of Lesson 1.12 forces a momentum spread of at least h bar over a.', 'Inside the box all the energy is kinetic, and it is at least the momentum spread squared over two m. So every state in the box has an energy of at least h bar squared over two m a squared.', 'The true ground state, about four point nine times h bar squared over m a squared, sits comfortably above this floor. In words: squeezing a particle into a box always costs energy.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Normalized states: $\\psi_n = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$, with $E_n = n^2\\pi^2\\hbar^2/2ma^2$.',
            'Odd $n$ are even about the center and even $n$ are odd; $\\psi_n$ has $n - 1$ nodes.',
            'They are orthonormal, $\\int\\psi_m^*\\psi_n\\,\\dd x = \\delta_{mn}$, and complete.',
            'The lowest energy is not zero: confinement costs at least $\\hbar^2/2ma^2$.'
          ]
        },
        say: ['To recap.', 'The normalized states of the box are the square root of two over a times sines, with energies that grow as n squared.', 'They alternate between even and odd about the center, and psi sub n has n minus one nodes.', 'They are orthonormal and complete, so any acceptable state can be built from them.', 'And the lowest energy is not zero, because confinement always costs energy. In the next lesson we expand real starting states in these sines.']
      }
    ],
    explore: [
      {
        sim: 'eigenstates', title: 'The states of the box',
        config: { preset: 'infinite', presets: ['infinite', 'finite'], count: 6 },
        intro: 'Each level is drawn at its energy, with its wave function on top. Select a level on the plot to highlight it. Units: $\\hbar = m = 1$ and $a = 1$, so $E_1 = \\pi^2/2 \\approx 4.93$.',
        tasks: [
          'Select levels 1 to 3 and read $E_n/E_1$. Predict the ratio for $n = 4$, the highest level drawn, then check it.',
          'Switch **Draw** to $|\\psi_n|^2$. Where is the particle most likely in the ground state? In $n = 2$? In $n = 3$?',
          'For each level, count the nodes inside the box and compare with the **nodes** readout and with $n - 1$.',
          'Look at each state’s symmetry about the center. Which are even and which are odd? Predict the answer for $n = 4$ before you look at it.',
          'Switch to **Finite well**: in these units it is $2$ wide and $10$ deep, with its floor at $E = -10$ (leave the depth at 10). It holds three bound states, all below $E = 0$. Near the edges the wave functions now leak into the walls. An infinite well of the same width and floor would have its ground state at $-10 + \\pi^2/8 \\approx -8.77$. Select level 1 and read $E_n$: is the finite well’s ground state above or below that? Lesson 2.16 explains why.'
        ]
      }
    ],
    examples: [
      {
        title: 'Equal shares between the nodes',
        prompt: 'An electron in an infinite well $1.20$ nm wide is in the state $\\psi_3$. (a) Where are its nodes, and where are the peaks of its density? (b) Find the probability of finding it between its two nodes. (c) Find the probability of finding it between the left wall and $x = 0.50$ nm, and compare with what a uniform spread would give.',
        steps: [
          '**The density.** $|\\psi_3|^2 = \\dfrac2a\\sin^2\\dfrac{3\\pi x}{a}$, with $a = 1.20$ nm.',
          '**Nodes and peaks.** The nodes inside the box are where $3\\pi x/a = \\pi$ and $2\\pi$: $x = a/3 = 0.40$ nm and $x = 2a/3 = 0.80$ nm. The density peaks where $\\sin^2 = 1$, at $3\\pi x/a = \\pi/2,\\ 3\\pi/2,\\ 5\\pi/2$: $x = 0.20$, $0.60$, and $1.00$ nm.',
          '**One antiderivative for every region.** With $\\sin^2\\theta = \\tfrac12(1 - \\cos 2\\theta)$, as in the normalization: $\\displaystyle\\int_{x_1}^{x_2}|\\psi_3|^2\\,\\dd x = \\Big[\\frac xa - \\frac{1}{6\\pi}\\sin\\frac{6\\pi x}{a}\\Big]_{x_1}^{x_2}$.',
          '**(b) Between the nodes.** From $x_1 = a/3$ to $x_2 = 2a/3$ the sines are $\\sin 2\\pi = \\sin 4\\pi = 0$, so $P = \\tfrac23 - \\tfrac13 = \\tfrac13$.',
          '**Why exactly a third.** The density $\\sin^2(3\\pi x/a)$ repeats every $a/3$, so the three lobes are identical copies of one another, and each holds one third. In the same way, each of the $n$ lobes of $\\psi_n$ holds $1/n$.',
          '**(c) From the wall to $0.50$ nm.** Here $x_2 = 0.50$ nm $= 5a/12$, so $P = \\dfrac{5}{12} - \\dfrac{1}{6\\pi}\\sin\\dfrac{5\\pi}{2} = \\dfrac{5}{12} - \\dfrac{1}{6\\pi} = 0.417 - 0.053 = 0.364$.',
          '**Compare.** A uniform spread would give the region’s share of the width, $5/12 = 0.417$. The region is the whole first lobe, $\\tfrac13$, plus the first $0.10$ nm of the second lobe, which starts at a node and holds only $\\tfrac{1}{12} - \\tfrac{1}{6\\pi} = 0.030$. Check: $0.333 + 0.030 = 0.364$.'
        ],
        takeaway: 'Every region probability in the box comes from one antiderivative; only the limits change. Each lobe of $\\psi_n$ holds exactly $1/n$; a slice next to a node holds less than its width suggests, and a slice around a peak holds more.'
      },
      {
        title: 'Orthonormality at work',
        prompt: 'At $t = 0$ a particle in the well is in $\\Psi = A\\big(\\psi_1 + 2\\psi_2\\big)$. Find $A$ without doing any integral, then find the probability that the particle is in the left half of the box.',
        steps: [
          '**Normalize with orthonormality.** $\\int|\\Psi|^2\\,\\dd x = |A|^2\\Big(\\int\\psi_1^2 + 4\\int\\psi_1\\psi_2 + 4\\int\\psi_2^2\\Big) = |A|^2(1 + 0 + 4)$, so $A = 1/\\sqrt5$.',
          '**The left half.** $P_L = \\tfrac15\\displaystyle\\int_0^{a/2}\\big(\\psi_1^2 + 4\\psi_1\\psi_2 + 4\\psi_2^2\\big)\\,\\dd x$.',
          '**The squares, by symmetry.** Each $\\psi_n^2$ is even about the center, so each puts half its probability in the left half: $\\int_0^{a/2}\\psi_n^2\\,\\dd x = \\tfrac12$.',
          '**The cross term does not vanish here.** Over half the box, orthogonality does not apply. With $u = \\pi x/a$: $\\displaystyle\\int_0^{a/2}\\psi_1\\psi_2\\,\\dd x = \\frac2\\pi\\int_0^{\\pi/2}\\sin u\\,\\sin 2u\\,\\dd u = \\frac4\\pi\\int_0^{\\pi/2}\\sin^2u\\,\\cos u\\,\\dd u$.',
          '**Integrate.** The last integral is $\\big[\\tfrac13\\sin^3u\\big]_0^{\\pi/2} = \\tfrac13$, so the cross integral is $\\dfrac{4}{3\\pi} = 0.424$.',
          '**Assemble.** $P_L = \\tfrac15\\Big(\\tfrac12 + 4 \\cdot \\tfrac{4}{3\\pi} + 4\\cdot\\tfrac12\\Big) = \\tfrac12 + \\tfrac{16}{15\\pi} = 0.500 + 0.340 = 0.840$.',
          '**Interpret.** On the left both sines are positive and add; on the right $\\psi_2$ is negative and cancels part of $\\psi_1$. The particle is in the left half $84\\%$ of the time, at $t = 0$. The cross term will make this slosh, as Lesson 2.7 shows.'
        ],
        takeaway: 'Over the whole box, orthonormality removes every cross term, so normalizing a sum of states needs no integrals. Over part of the box the cross terms survive, and they are what make mixtures lopsided.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Nodes',
        prompt: 'How many nodes does $\\psi_7$ of the infinite well have inside the box?',
        answer: 6, tol: 0.001,
        hints: ['$\\psi_n$ has $n - 1$ nodes inside the box.'],
        solution: 'The zeros inside the box are at $x = ja/7$ for $j = 1, \\dots, 6$: six nodes.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Peak density',
        prompt: 'For an infinite well $2.0$ nm wide, what is the largest value of the ground-state density $|\\psi_1(x)|^2$? Give it in nm⁻¹.',
        answer: 1.0, tol: 0.01, units: 'nm⁻¹',
        hints: ['$|\\psi_1|^2 = \\tfrac2a\\sin^2(\\pi x/a)$, and the largest value of $\\sin^2$ is $1$.'],
        solution: 'The peak, at the center, is $2/a = 2/(2.0\\ \\text{nm}) = 1.0$ nm⁻¹. A density has units of inverse length; multiplied by a small width, it gives a probability. For example, a slice $0.01$ nm wide at the center holds a probability of about $0.01$.'
      },
      {
        id: 'p3', level: 1, type: 'multi', tag: 'The center',
        prompt: 'Which of these states have a node at the center of the box, $x = a/2$? Select all that apply.',
        choices: ['$\\psi_1$', '$\\psi_2$', '$\\psi_3$', '$\\psi_4$', '$\\psi_5$', '$\\psi_6$'],
        answer: [1, 3, 5],
        hints: ['$\\psi_n(a/2) = \\sqrt{2/a}\\,\\sin(n\\pi/2)$.'],
        solution: '$\\sin(n\\pi/2) = 0$ exactly when $n$ is even. The even-$n$ states are odd about the center, and an odd function must vanish at its center of symmetry. So $\\psi_2$, $\\psi_4$, and $\\psi_6$ have a node there.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Above the floor',
        prompt: 'The uncertainty argument of the lecture showed that every state in the box has $\\langle H\\rangle \\ge \\hbar^2/2ma^2$. By what factor does the true ground-state energy $E_1$ exceed this floor?',
        answer: 9.8696, tol: 0.005,
        hints: ['$E_1 = \\pi^2\\hbar^2/2ma^2$.'],
        solution: '$E_1 \\big/ \\big(\\hbar^2/2ma^2\\big) = \\pi^2 \\approx 9.87$. The uncertainty principle gives the right scale, $\\hbar^2/ma^2$, but not the exact number; the exact number needs the boundary conditions.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'The most lopsided third',
        prompt: 'The lecture found that a particle in $\\psi_n$ is in the left third of the box with probability $P_n = \\dfrac13 - \\dfrac{1}{2n\\pi}\\sin\\dfrac{2n\\pi}{3}$. Which $n$ makes this probability largest? Enter that largest probability.',
        answer: 0.4022, tol: 0.01,
        hints: ['As $n$ runs through $1, 2, 3, \\dots$, the sine $\\sin(2n\\pi/3)$ takes only three values: $\\tfrac{\\sqrt3}{2}$, $-\\tfrac{\\sqrt3}{2}$, and $0$. Which $n$ give which?', 'For a large $P_n$ the sine must be negative, and $n$ as small as possible.'],
        solution: 'The sine repeats every three steps of $n$: $\\sin\\tfrac{2\\pi}{3} = \\tfrac{\\sqrt3}{2}$, $\\sin\\tfrac{4\\pi}{3} = -\\tfrac{\\sqrt3}{2}$, $\\sin 2\\pi = 0$, and so on. For $n = 1, 4, 7, \\dots$ the correction is subtracted and $P_n < \\tfrac13$. For $n = 3, 6, 9, \\dots$, $P_n = \\tfrac13$ exactly. For $n = 2, 5, 8, \\dots$ the correction $\\tfrac{\\sqrt3}{4n\\pi}$ is added, and it is largest for the smallest such $n$. So the maximum is at $n = 2$: $P_2 = \\dfrac13 + \\dfrac{\\sqrt3}{8\\pi} = 0.333 + 0.069 = 0.402$, the highest dot in the lecture’s plot. In $\\psi_2$ the left third holds the whole left peak at $x = a/4$, while the low-density region around the node at $a/2$ lies outside it.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Half an overlap',
        prompt: 'Over the whole box $\\psi_2$ and $\\psi_3$ are orthogonal. Compute their overlap over the left half only, $\\displaystyle\\int_0^{a/2}\\psi_2\\,\\psi_3\\,\\dd x$.',
        answer: 0.25465, tol: 0.005,
        hints: ['With $u = \\pi x/a$, the integral is $\\dfrac2\\pi\\displaystyle\\int_0^{\\pi/2}\\sin 2u\\,\\sin 3u\\,\\dd u$.', 'Use $\\sin A\\sin B = \\tfrac12[\\cos(A - B) - \\cos(A + B)]$: the integrand becomes $\\tfrac12(\\cos u - \\cos 5u)$.'],
        solution: 'With $u = \\pi x/a$: $\\dfrac2\\pi\\displaystyle\\int_0^{\\pi/2}\\sin 2u\\sin 3u\\,\\dd u = \\frac1\\pi\\int_0^{\\pi/2}(\\cos u - \\cos 5u)\\,\\dd u = \\frac1\\pi\\Big[\\sin u - \\frac{\\sin 5u}{5}\\Big]_0^{\\pi/2} = \\frac1\\pi\\Big(1 - \\frac15\\Big) = \\frac{4}{5\\pi} = 0.255$. Over the right half the overlap is $-0.255$, since $\\psi_2\\psi_3$ is odd about the center, and the two halves cancel: orthogonality is a statement about the whole box.'
      },
      {
        id: 'p7', level: 2, type: 'open', tag: 'Orthogonal by symmetry',
        prompt: 'Without computing any integral, show that $\\displaystyle\\int_0^a \\psi_1\\,\\psi_2\\,\\dd x = 0$, using only the symmetry of the two states about the center.',
        hints: ['$\\psi_1$ is even about the center and $\\psi_2$ is odd. What is the product?', 'Substitute $x \\to a - x$ in the integral.'],
        solution: 'Let $I = \\int_0^a\\psi_1(x)\\psi_2(x)\\,\\dd x$. Substitute $x = a - y$: the limits swap and $\\dd x = -\\dd y$, so $I = \\int_0^a\\psi_1(a - y)\\psi_2(a - y)\\,\\dd y$. By symmetry $\\psi_1(a - y) = \\psi_1(y)$ and $\\psi_2(a - y) = -\\psi_2(y)$, so $I = -\\int_0^a\\psi_1\\psi_2\\,\\dd y = -I$. Hence $I = 0$. The same argument shows that any even-about-the-center state is orthogonal to any odd one, so every odd-$n$ state is orthogonal to every even-$n$ state. Orthogonality between two odd-$n$ states, such as $\\psi_1$ and $\\psi_3$, needs the product-to-sum calculation.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Avoiding the walls',
        prompt: 'A particle is in the ground state $\\psi_1$. What is the probability of finding it within $a/10$ of either wall, that is, in $0 < x < a/10$ or $9a/10 < x < a$?',
        answer: 0.01290, tol: 0.01,
        hints: ['By symmetry the two strips hold the same probability; compute one and double it.', '$\\displaystyle\\frac2a\\int_0^{a/10}\\sin^2\\frac{\\pi x}{a}\\,\\dd x = \\frac{1}{10} - \\frac{1}{2\\pi}\\sin\\frac{\\pi}{5}$.'],
        solution: 'One strip: $\\Big[\\dfrac xa - \\dfrac{1}{2\\pi}\\sin\\dfrac{2\\pi x}{a}\\Big]_0^{a/10} = 0.1 - \\dfrac{\\sin 36^\\circ}{2\\pi} = 0.1 - \\dfrac{0.5878}{6.2832} = 0.1 - 0.09355 = 0.00645$. Both strips: $0.0129$. A classical particle at steady speed would spend $20\\%$ of its time there; the ground state spends barely $1.3\\%$, because $\\psi_1$ rises from zero like $\\sin$ near each wall, and the density like $\\sin^2$. In $\\psi_n$ the same calculation gives $2\\big[\\tfrac1{10} - \\sin(n\\pi/5)/(2n\\pi)\\big]$, which approaches $0.2$ as $n$ grows, and equals it exactly when $n$ is a multiple of 5.'
      }
    ],
    keyIdeas: [
      'Normalizing gives $\\psi_n(x) = \\sqrt{2/a}\\,\\sin(n\\pi x/a)$: the average of $\\sin^2$ over whole half-periods is one half.',
      'About the center, odd-$n$ states are even and even-$n$ states are odd; $\\psi_n$ has $n - 1$ nodes.',
      'Probabilities of regions come from the same two-piece integral; at large $n$ they approach the classical uniform values.',
      'The states are orthonormal and complete, and the lowest energy $E_1$ is positive: confinement always costs energy.'
    ],
    equations: [
      { label: 'Stationary states of the well', tex: '\\psi_n(x) = \\sqrt{\\frac{2}{a}}\\,\\sin\\frac{n\\pi x}{a}' },
      { label: 'Symmetry about the center', tex: '\\psi_n(a - x) = (-1)^{n+1}\\,\\psi_n(x)' },
      { label: 'Orthonormality', tex: '\\int_0^a \\psi_m^*\\,\\psi_n\\,\\dd x = \\delta_{mn}' },
      { label: 'Energies', tex: 'E_n = \\frac{n^2\\pi^2\\hbar^2}{2ma^2}' }
    ],
    terms: [
      { term: 'Node', def: 'A point inside the region where a wave function crosses zero. $\\psi_n$ of the infinite well has $n - 1$ nodes.' },
      { term: 'Even and odd about the center', def: 'A function with $f(a - x) = f(x)$ is even about the center of $[0, a]$; one with $f(a - x) = -f(x)$ is odd.' },
      { term: 'Orthonormal set', def: 'A set of functions whose overlap integrals are $\\delta_{mn}$: each is normalized, and any two different ones are orthogonal.' },
      { term: 'Complete set', def: 'A set of functions from which any reasonable function in the space can be built as a sum.' },
      { term: 'Zero-point energy', def: 'The lowest energy of a confined particle, which is above the bottom of the potential. For the infinite well it is $E_1 = \\pi^2\\hbar^2/2ma^2$.' }
    ],
    further: [
      'Lesson M5.1 proved the orthogonality of sines on an interval, and Lesson M5.2 built functions out of them; this lesson gives those results their physical meaning.',
      'Lesson 2.18 shows why the ground state of any one-dimensional well has no nodes and each higher state adds one.'
    ]
  });

  // ======================================================================= 2.6
  // Exact coefficients (a = 1) of three starting states: a smooth hump, a corner, and a ramp that jumps at the wall.
  const HUMP_A = Math.sqrt(8 / 3);
  const humpF = x => HUMP_A * Math.sin(PI * x) * Math.sin(PI * x);
  const humpC = n => (n % 2 ? -16 / (Math.sqrt(3) * PI * n * (n * n - 4)) : 0);
  const cornerF = x => Math.SQRT2 * Math.abs(Math.sin(2 * PI * x));
  const cornerC = n => (n % 2 ? -8 * Math.sin(n * PI / 2) / (PI * (n * n - 4)) : 0);
  const rampF = x => Math.sqrt(3) * x;
  const rampC = n => Math.sqrt(6) * (n % 2 ? 1 : -1) / (n * PI);
  const partial = (cf, N) => x => { let v = 0; for (let n = 1; n <= N; n++) v += cf(n) * wpsi(n, x); return v; };

  QM.lesson({
    id: 'q2l6',
    title: 'Expanding a state in the well',
    hook: 'Fourier’s trick gives the amplitude of each energy in any starting state, and the way those amplitudes shrink tells you what the state costs.',
    objectives: [
      'Derive Fourier’s trick in the box, $c_n = \\int_0^a\\psi_n^*(x)\\,\\Psi(x,0)\\,\\dd x$, and use it to expand a starting state, with every integral done.',
      'Find the energy probabilities $|c_n|^2$ and the average energy two ways: from $\\sum|c_n|^2E_n$ and from $\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\int|\\Psi\'|^2\\,\\dd x$.',
      'Explain from how fast the $c_n$ shrink why a smooth state has a modest energy and a state with a jump would have an infinite one.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 2 · Lesson 2.6', title: 'Expanding a state in the well', sub: 'Fourier’s trick, energy probabilities, and the price of sharp edges' },
        say: ['We now have the stationary states of the box: normalized sines, each with its own energy.', 'This lesson breaks a starting state into those sines. That gives the odds of every energy, and with the clocks of Lesson 2.3, the whole future of the state.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The goal: write $\\Psi(x,0)$ as a sum of the $\\psi_n$', 'Fourier’s trick in the box', 'A worked expansion: a smooth hump', 'The average energy, two ways', 'Why jumps cost infinite energy'] },
        say: ['Here is the plan.', 'We state the goal: write the starting state as a sum of the stationary states of the box.', 'We derive Fourier’s trick once more, in this setting.', 'We expand one starting state completely, with every integral.', 'We compute its average energy in two independent ways.', 'And we see why a wave function that jumps would need an infinite energy.'],
        hold: 1
      },
      {
        section: 'Fourier’s trick',
        show: {
          type: 'eq', title: 'The goal',
          lines: [
            { tex: '\\Psi(x,0) = \\sum_{n=1}^{\\infty} c_n\\,\\psi_n(x)', note: 'possible for any reasonable state that vanishes at the walls: completeness (Lesson 2.5)', at: 1 },
            { tex: '\\psi_n(x) = \\sqrt{\\tfrac2a}\\,\\sin\\frac{n\\pi x}{a}, \\qquad E_n = n^2E_1', size: 32, note: 'a box of width $a$, with $E_1 = \\pi^2\\hbar^2/2ma^2$', at: 1 },
            { tex: '\\Psi(x,t) = \\sum_n c_n\\,\\psi_n(x)\\,e^{-iE_nt/\\hbar}', note: 'then each clock runs (Lesson 2.3)', at: 2 }
          ]
        },
        say: ['Here is the goal.', 'Given a starting wave function, we want to write it as a sum of the stationary states of the box, with coefficients c sub n. Completeness, from Lesson 2.5, says this can always be done.', 'Once we have the coefficients, the future comes for free: attach to each term its clock, which turns at a rate set by its energy, n squared times E one.']
      },
      {
        show: {
          type: 'eq', title: 'Fourier’s trick in the box', size: 'sm',
          lines: [
            { tex: '\\int_0^a \\psi_m^*\\,\\Psi(x,0)\\,\\dd x = \\int_0^a \\psi_m^*\\sum_n c_n\\,\\psi_n\\,\\dd x', note: 'multiply both sides by $\\psi_m^*$ and integrate across the box', at: 0 },
            { tex: '= \\sum_n c_n\\int_0^a \\psi_m^*\\,\\psi_n\\,\\dd x', note: 'integrate term by term', at: 1 },
            { tex: '= \\sum_n c_n\\,\\delta_{mn} = c_m', note: 'orthonormality (Lesson 2.5)', at: 2 },
            { tex: 'c_n = \\sqrt{\\frac2a}\\int_0^a \\sin\\frac{n\\pi x}{a}\\;\\Psi(x,0)\\,\\dd x', box: true, note: 'the sines are real, so $\\psi_n^* = \\psi_n$', at: 3 }
          ]
        },
        say: ['To find one coefficient, say c sub m, multiply both sides by psi m star and integrate across the box.', 'Bring the integral inside the sum, term by term. Each term now holds an overlap of two stationary states.', 'By orthonormality each overlap is a Kronecker delta, zero unless n equals m. The whole sum collapses to the single number c sub m.', 'Rename m as n. The sines are real, so the star does nothing, and each coefficient is one integral of a sine against the starting state. This is Fourier’s trick from Lesson M5.2, now with a physical meaning.']
      },
      {
        show: {
          type: 'cards', title: 'What the coefficients tell you', cols: 3,
          cards: [
            { k: 'AMPLITUDE', tex: 'c_n = \\int_0^a \\psi_n\\,\\Psi(x,0)\\,\\dd x', texSize: 26, body: 'How much of $\\psi_n$ the state contains.', at: 1 },
            { k: 'PROBABILITY', tex: 'P(E_n) = |c_n|^2', texSize: 26, body: 'The chance that an energy measurement gives $E_n$.', at: 2 },
            { k: 'AVERAGE', tex: '\\langle H\\rangle = \\sum_n |c_n|^2E_n', texSize: 26, body: 'The same at every time (Lesson 2.3).', at: 3 }
          ]
        },
        say: ['Recall what the coefficients mean, from Lesson 2.3.', 'Each c sub n is the amplitude of one stationary state in the mixture.', 'Its squared size is the probability that an energy measurement gives E sub n.', 'And the average energy is the sum of the energies, each weighted by its probability.']
      },
      {
        section: 'A smooth hump',
        show: {
          type: 'canvas', title: 'A starting state: a smooth hump',
          draw(g, s) {
            const c = g.c, F = g.frame(220, 190, 840, 360, [-0.08, 1.08], [-0.15, 1.85]);
            boxWalls(g, F, { floor: -0.15 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.5 });
            const a0 = g.alpha(s, 0, 0.8), a1 = g.alpha(s, 1, 0.8);
            g.fn(F, x => wpsi(1, x), { from: 0, to: 1, color: c.teal, width: 2.5, alpha: 0.85 * a1 });
            g.fn(F, humpF, { from: 0, to: 1, color: c.purple, width: 3.5, fill: true, fillAlpha: 0.2, alpha: a0 });
            g.tex('hl', '\\Psi(x,0) = A\\sin^2\\frac{\\pi x}{a}', 450, 165, { size: 30, color: c.purple, alpha: a0 });
            g.tex('pl', '\\psi_1', F.X(0.16), F.Y(wpsi(1, 0.16)) - 26, { size: 28, color: c.teal, alpha: a1 });
            g.md('cap', 'Narrower than $\\psi_1$, and flatter where it meets the walls. How much $\\psi_1$ does it contain?', 640, 640, { size: 23, color: c.fg2, alpha: a1 });
          }
        },
        say: ['Now an example. Suppose a particle starts in the shape of a smooth hump, the square of a sine: peaked at the center, and flat where it meets the walls.', 'It looks a lot like the ground state, drawn in teal behind it. But it is narrower, and it rises more gently from the walls. How much ground state does it contain?']
      },
      {
        show: {
          type: 'eq', title: 'First, normalize', size: 'sm',
          lines: [
            { tex: '\\Psi(x,0) = A\\,\\sin^2\\frac{\\pi x}{a}', at: 0 },
            { tex: '1 = |A|^2\\int_0^a \\sin^4\\frac{\\pi x}{a}\\,\\dd x = |A|^2\\,\\frac a\\pi\\int_0^\\pi \\sin^4u\\,\\dd u', note: 'substitute $u = \\pi x/a$, so $\\dd x = (a/\\pi)\\,\\dd u$', at: 1 },
            { tex: '\\sin^4u = \\Big(\\frac{1 - \\cos 2u}{2}\\Big)^2 = \\frac14\\big(1 - 2\\cos 2u + \\cos^2 2u\\big)', note: 'square the double-angle identity', at: 2 },
            { tex: '= \\frac14\\Big(1 - 2\\cos 2u + \\frac{1 + \\cos 4u}{2}\\Big) = \\frac38 - \\frac12\\cos 2u + \\frac18\\cos 4u', note: 'use it again: $\\cos^2 2u = \\tfrac12(1 + \\cos 4u)$', at: 2 },
            { tex: '\\int_0^\\pi \\sin^4u\\,\\dd u = \\frac{3\\pi}{8} \\quad\\Longrightarrow\\quad A = \\sqrt{\\frac{8}{3a}}', box: true, note: 'both cosines integrate to zero; then $\\tfrac{3a}{8}|A|^2 = 1$', at: 3 }
          ]
        },
        say: ['Write the hump as A times the sine squared of pi x over a, and normalize it first.', 'The normalization integral contains sine to the fourth. Substitute u equals pi x over a, which turns the box into the interval from zero to pi and brings out a factor of a over pi.', 'Square the double-angle identity. The cosine squared of two u that appears needs the identity once more. The result is three eighths, minus one half cosine two u, plus one eighth cosine four u.', 'Over zero to pi both cosines integrate to zero, leaving three pi over eight. So A is the square root of eight over three a.']
      },
      {
        show: {
          type: 'eq', title: 'Fourier’s trick for the hump', size: 'sm',
          lines: [
            { tex: 'c_n = \\sqrt{\\tfrac2a}\\,\\sqrt{\\tfrac{8}{3a}}\\;\\frac a\\pi\\int_0^\\pi \\sin nu\\,\\sin^2u\\,\\dd u = \\frac{4}{\\sqrt3\\,\\pi}\\,I_n', note: 'the same substitution; the constants combine to $4/(\\sqrt3\\,\\pi)$', at: 0 },
            { tex: 'I_n = \\frac12\\int_0^\\pi \\sin nu\\,\\dd u - \\frac12\\int_0^\\pi \\sin nu\\,\\cos 2u\\,\\dd u', note: 'write $\\sin^2u = \\tfrac12(1 - \\cos 2u)$', at: 1 },
            { tex: '\\int_0^\\pi \\sin nu\\,\\dd u = \\frac{1 - \\cos n\\pi}{n} = \\begin{cases} 2/n, & n \\text{ odd} \\\\ 0, & n \\text{ even} \\end{cases}', at: 2 }
          ]
        },
        say: ['Now Fourier’s trick. With the same substitution, the constants in front combine into four over root three pi, times an integral we call I sub n.', 'Write sine squared with the double-angle identity once more. The integral splits into two simpler ones.', 'The first is the integral of sine n u from zero to pi: one minus cosine n pi, over n. That is two over n for odd n, and zero for even n.']
      },
      {
        show: {
          type: 'eq', title: 'The coefficients', size: 'sm',
          lines: [
            { tex: '\\sin nu\\,\\cos 2u = \\tfrac12\\big[\\sin(n + 2)u + \\sin(n - 2)u\\big]', note: 'product to sum', at: 0 },
            { tex: '\\int_0^\\pi \\sin nu\\,\\cos 2u\\,\\dd u = \\frac{1}{n + 2} + \\frac{1}{n - 2} = \\frac{2n}{n^2 - 4} \\qquad (n \\text{ odd})', note: 'each sine integrates like the first one; even $n$ gives zero', at: 1 },
            { tex: 'I_n = \\frac1n - \\frac{n}{n^2 - 4} = \\frac{-4}{n\\,(n^2 - 4)}', note: 'a common denominator', at: 2 },
            { tex: 'c_n = -\\frac{16}{\\sqrt3\\,\\pi\\,n\\,(n^2 - 4)} \\quad (n \\text{ odd}), \\qquad c_n = 0 \\quad (n \\text{ even})', box: true, at: 3 }
          ]
        },
        say: ['For the second integral, turn the product into a sum of two sines, one with n plus two in place of n, and one with n minus two.', 'Each piece integrates just like the first integral. For odd n the result is one over n plus two, plus one over n minus two, which combines to two n over n squared minus four.', 'Put the pieces over a common denominator: I sub n is minus four, over n times n squared minus four.', 'So c sub n is minus sixteen, over root three pi times n times n squared minus four, for odd n, and zero for even n.'],
        ask: { q: 'Why are all the even-$n$ coefficients of the hump zero?', choices: ['The hump is even about the center, and the even-$n$ states are odd about it', 'The hump vanishes at both walls', 'Even-$n$ states have higher energies', 'The function $\\sin^2$ is never negative'], answer: 0, explain: 'An even function times an odd one is odd about the center, so its integral cancels between the two halves of the box (Lesson 2.5). Only the odd-$n$ states, which are even about the center, can appear.' }
      },
      {
        show: {
          type: 'canvas', title: 'Ninety-six percent ground state',
          draw(g, s) {
            const c = g.c, F = g.frame(110, 190, 600, 330, [-0.05, 1.05], [-0.2, 1.85]);
            g.rect(F.X(-0.05), F.y, F.X(0) - F.X(-0.05), F.h, { fill: c.potential, alpha: 0.8 });
            g.rect(F.X(1), F.y, F.X(1.05) - F.X(1), F.h, { fill: c.potential, alpha: 0.8 });
            g.line(F.X(0), F.Y(0), F.X(1), F.Y(0), { color: c.axis, width: 1.2 });
            g.fn(F, humpF, { from: 0, to: 1, color: c.fg3, width: 5 });
            let N = 0;
            if (s.cue >= 1) { const t1 = s.T - s.cues[1]; N = t1 < 2.6 ? 1 : t1 < 5.2 ? 3 : 5; }
            if (N) {
              g.fn(F, partial(humpC, N), { from: 0, to: 1, color: c.purple, width: 3 });
              g.text((N === 1 ? '1 term' : 'terms up to n = ' + N), F.x + F.w, F.y - 8, { font: 'mono', size: 19, color: c.purple, align: 'right' });
            }
            const B = g.frame(830, 210, 360, 290, [0.4, 7.6], [0, 1.15]);
            const ab = g.alpha(s, 0, 0.6);
            g.grid(B, { yticks: [0, 0.5, 1], xticks: [1, 2, 3, 4, 5, 6, 7], fmtY: v => v.toFixed(1), alpha: ab });
            g.text('P(Eₙ) = |cₙ|²', B.x, B.y - 24, { font: 'heading', size: 20, color: c.fg2, alpha: ab });
            for (let n = 1; n <= 7; n++) {
              const p = humpC(n) * humpC(n); if (p < 1e-9) continue;
              g.rect(B.X(n) - 14, B.Y(p), 28, Math.max(1.5, B.Y(0) - B.Y(p)), { fill: c.purple, alpha: ab });
            }
            g.text('0.961', B.X(1), B.Y(0.961) - 14, { font: 'mono', size: 17, color: c.fg, align: 'center', alpha: ab });
            g.text('0.038', B.X(3), B.Y(0.038) - 14, { font: 'mono', size: 17, color: c.fg, align: 'center', alpha: ab });
            g.text('0.0008', B.X(5), B.Y(0.0008) - 34, { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: ab });
            g.tex('sum', '0.961 + 0.038 + 0.0008 + \\cdots = 1', 640, 625, { size: 30, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here are the numbers. The ground state carries a probability of zero point nine six one. The next allowed state, n equals three, carries about four percent, and everything above it is tiny.', 'The purple curve adds up the first few terms. One term is already close, and by n equals three the sum sits right on the gray hump.', 'And the probabilities add up to one, as they must: point nine six one, plus point zero three eight, plus less than a thousandth from all the rest.']
      },
      {
        section: 'The average energy, two ways',
        show: {
          type: 'eq', title: 'First way: from the coefficients', size: 'sm',
          lines: [
            { tex: '\\langle H\\rangle = \\sum_n |c_n|^2\\,E_n = E_1\\sum_{n\\ \\text{odd}} n^2\\,|c_n|^2', note: '$E_n = n^2E_1$', at: 0 },
            { tex: '= E_1\\big(1 \\times 0.9607 + 9 \\times 0.0384 + 25 \\times 0.00078 + \\cdots\\big)', at: 1 },
            { tex: '= E_1\\big(0.961 + 0.346 + 0.020 + 0.004 + 0.001 + \\cdots\\big) \\approx 1.333\\,E_1', box: true, note: 'small probabilities count, because each is multiplied by $n^2$', at: 2 }
          ]
        },
        say: ['First way: from the coefficients. Each energy is n squared times E one, so the average energy is E one times the sum of n squared times the probability.', 'The ground state contributes point nine six, and the n equals three term contributes nine times point zero three eight.', 'Adding the terms, the sum settles at one point three three three times E one. Notice how much the small probabilities matter: each one is multiplied by n squared.']
      },
      {
        show: {
          type: 'eq', title: 'Second way: directly, from the slope',
          lines: [
            { tex: '\\langle H\\rangle = -\\frac{\\hbar^2}{2m}\\int_0^a \\Psi^*\\,\\Psi\'\'\\,\\dd x', note: 'inside the box $V = 0$', at: 0 },
            { tex: '= -\\frac{\\hbar^2}{2m}\\Big[\\Psi^*\\,\\Psi\'\\Big]_0^a + \\frac{\\hbar^2}{2m}\\int_0^a |\\Psi\'|^2\\,\\dd x', note: 'integrate by parts', at: 1 },
            { tex: '\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\int_0^a |\\Psi\'|^2\\,\\dd x', box: true, note: 'the boundary term vanishes, since $\\Psi = 0$ at both walls', at: 2 }
          ]
        },
        say: ['Second way: compute the average energy directly, with no coefficients at all. Inside the box V is zero, so H hat is just the kinetic term.', 'Integrate by parts, moving one derivative onto the conjugate. This produces a boundary term: psi star times psi prime, evaluated at the walls.', 'The boundary term vanishes, because psi is zero at both walls. What remains is a compact formula: the average energy is h bar squared over two m, times the integral of the squared slope. Steep wave functions cost energy.']
      },
      {
        show: {
          type: 'eq', title: 'The slope formula for the hump', size: 'sm',
          lines: [
            { tex: '\\Psi\' = A\\cdot 2\\sin\\frac{\\pi x}{a}\\cos\\frac{\\pi x}{a}\\cdot\\frac\\pi a = A\\,\\frac\\pi a\\,\\sin\\frac{2\\pi x}{a}', note: 'the chain rule, then $2\\sin\\theta\\cos\\theta = \\sin 2\\theta$', at: 0 },
            { tex: '\\int_0^a |\\Psi\'|^2\\,\\dd x = A^2\\,\\frac{\\pi^2}{a^2}\\cdot\\frac a2 = \\frac{8}{3a}\\cdot\\frac{\\pi^2}{2a} = \\frac{4\\pi^2}{3a^2}', note: '$\\int_0^a \\sin^2(2\\pi x/a)\\,\\dd x = a/2$ (Lesson 2.5)', at: 1 },
            { tex: '\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\cdot\\frac{4\\pi^2}{3a^2} = \\frac43\\cdot\\frac{\\pi^2\\hbar^2}{2ma^2} = \\frac43\\,E_1', box: true, at: 2 }
          ]
        },
        say: ['For the hump, differentiate with the chain rule. Two times sine times cosine combines into the sine of twice the angle.', 'The integral of that sine squared across the box is a over two, as in Lesson 2.5. With A squared equal to eight over three a, the integral of the squared slope is four pi squared over three a squared.', 'Multiply by h bar squared over two m. The average energy is exactly four thirds of E one, matching the sum.', 'In words: the hump is ninety six percent ground state, yet it carries a third more energy than the ground state, mostly from its small share of n equals three.'],
        hold: 1.2
      },
      {
        section: 'Why jumps cost infinite energy',
        show: {
          type: 'canvas', title: 'Smooth, cornered, and jumping',
          draw(g, s) {
            const c = g.c;
            const cols = [
              { f: humpF, cf: humpC, at: 0, head: 'Smooth hump', note: 'terms fall like $1/n^4$', sum: 'first 15 terms: $1.333$, exact $4/3$' },
              { f: cornerF, cf: cornerC, at: 1, head: 'A corner', note: 'terms fall like $1/n^2$', sum: 'first 15 terms: $3.80$, exact $4$' },
              { f: rampF, cf: rampC, at: 2, head: 'A jump at the wall', note: 'terms do not fall at all', sum: 'first 15 terms: $9.12$, and growing' }
            ];
            cols.forEach((col, i) => {
              const a = g.alpha(s, col.at, 0.6);
              if (a <= 0) return;
              const x0 = 92 + i * 384;
              const Fs = g.frame(x0, 175, 330, 125, [-0.05, 1.05], [-0.15, 1.9]);
              g.rect(Fs.X(-0.05), Fs.y, Fs.X(0) - Fs.X(-0.05), Fs.h, { fill: c.potential, alpha: 0.8 * a });
              g.rect(Fs.X(1), Fs.y, Fs.X(1.05) - Fs.X(1), Fs.h, { fill: c.potential, alpha: 0.8 * a });
              g.line(Fs.X(0), Fs.Y(0), Fs.X(1), Fs.Y(0), { color: c.axis, width: 1.2, alpha: a });
              g.fn(Fs, col.f, { from: 0, to: 1, color: c.purple, width: 3, alpha: a });
              if (i === 2) g.line(Fs.X(1), Fs.Y(col.f(1)), Fs.X(1), Fs.Y(0), { color: c.coral, width: 3, alpha: a });
              g.md('h' + i, '**' + col.head + '**', x0 + 165, 150, { size: 23, color: c.fg, alpha: a });
              const B = g.frame(x0, 355, 330, 190, [0.4, 15.6], [0, 2.5]);
              g.grid(B, { yticks: [0, 1, 2], xticks: [1, 5, 10, 15], alpha: a });
              for (let n = 1; n <= 15; n++) {
                const v = n * n * col.cf(n) * col.cf(n); if (v < 1e-6) continue;
                g.rect(B.X(n) - 7, B.Y(Math.min(v, 2.5)), 14, B.Y(0) - B.Y(Math.min(v, 2.5)), { fill: c.gold, alpha: a });
              }
              if (i === 0) g.md('bl', 'energy terms $n^2|c_n|^2$', x0, 335, { size: 20, color: c.fg2, anchor: 'w', alpha: a });
              g.md('nt' + i, col.note, x0 + 165, 590, { size: 21, color: i === 2 ? c.coral : c.fg2, alpha: a });
              g.md('sm' + i, col.sum, x0 + 165, 622, { size: 20, color: c.fg3, alpha: a });
            });
            g.md('cap', 'A jump would cost infinite energy: physical states are continuous and vanish at the walls.', 640, 665, { size: 22, color: c.fg, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Why did the sum converge so nicely? Because the hump is smooth. Its coefficients shrink like one over n cubed, so the energy terms, n squared times the probability, die off fast.', 'A state with a sharp corner does worse. Its coefficients shrink only like one over n squared, so its energy terms fall like one over n squared. The sum still converges, but slowly.', 'Now a state that jumps: a ramp that is not zero at the right wall. Its coefficients shrink only like one over n, so the energy terms stay the same size, and infinitely many add up to infinity.', 'In words: a wave function with a jump would have infinite average energy. That is why physical states must be continuous and must vanish at the walls, as we assumed in Lesson 2.4.'],
        hold: 1.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Fourier’s trick in the box: $c_n = \\sqrt{2/a}\\int_0^a\\sin(n\\pi x/a)\\,\\Psi(x,0)\\,\\dd x$.',
            'The smooth hump is $96\\%$ ground state, and has only odd $n$, by symmetry.',
            'Two routes to the average energy: $\\sum|c_n|^2E_n$, or $\\frac{\\hbar^2}{2m}\\int|\\Psi\'|^2\\,\\dd x$.',
            'Smoother states have faster-shrinking coefficients; a jump would cost infinite energy.'
          ]
        },
        say: ['To recap.', 'Fourier’s trick gives each coefficient as one integral of a sine against the starting state.', 'For the smooth hump, only odd n appear, by symmetry, and ninety six percent of the probability is in the ground state.', 'The average energy can be found from the coefficients, or directly from the squared slope, and the two agree.', 'And the smoother the state, the faster its coefficients shrink. A jump would cost infinite energy. Next, Lesson 2.7 sets these expansions in motion.']
      }
    ],
    explore: [
      {
        sim: 'q2aExpand', title: 'Expanding a state in the box',
        config: { target: 'hump', terms: 1, bars: 'prob' },
        intro: 'Choose a starting state $\\Psi(x,0)$, already normalized, and the number of terms $N$ to keep. The purple curve is the sum of the first $N$ terms $c_n\\psi_n$, with each $c_n$ from Fourier’s trick. The bars show either the probabilities $|c_n|^2$ or the energy shares $n^2|c_n|^2$; energies are in units of $E_1$, so $E_n = n^2$. Units: $a = 1$.',
        tasks: [
          'With the **Smooth hump** and $N = 1$, compare the $\\sum|c_n|^2$ readout with $0.961$ from the lecture. Then try $N = 3$ and $N = 5$. How fast does the energy readout approach the exact $4/3$?',
          'Choose the **S-curve**. Before you look, predict which bars are zero and explain with symmetry. Which $n$ carries most of the probability, and why is the exact energy above $4$?',
          'Choose the **Corner** and show the **energy share** bars. Increase $N$ to 10, 20, and 40. Does the energy readout approach its exact value faster or slower than for the hump?',
          'Choose **Jump at the wall**. Watch the purple sum near $x = a$, and read the energy at $N = 10$, $20$, and $40$. What do you predict for $N = 80$?',
          'Choose the **Narrow bump**. Roughly how many terms does the sum need before it looks like the bump? Read the exact energy and explain why squeezing a particle costs energy.'
        ]
      }
    ],
    examples: [
      {
        title: 'An S-shaped starting state',
        prompt: 'A particle in an infinite well starts in $\\Psi(x,0) = A\\sin(\\pi x/a)\\sin(2\\pi x/a)$, an S-shaped state that is positive in the left half and negative in the right. Find $A$, the coefficients $c_n$, the most likely energy and its probability, and $\\langle H\\rangle$ two ways.',
        steps: [
          '**Product to sum first.** With $u = \\pi x/a$: $\\sin u\\sin 2u = \\tfrac12(\\cos u - \\cos 3u)$.',
          '**Normalize.** $\\displaystyle\\int_0^a\\Psi^2\\,\\dd x = \\frac{A^2}{4}\\,\\frac a\\pi\\int_0^\\pi(\\cos u - \\cos 3u)^2\\,\\dd u = \\frac{A^2}{4}\\,\\frac a\\pi\\Big(\\frac\\pi2 - 0 + \\frac\\pi2\\Big) = \\frac{A^2a}{4}$, because $\\int_0^\\pi\\cos u\\cos 3u\\,\\dd u = 0$. So $A = 2/\\sqrt a$.',
          '**Symmetry.** $\\Psi$ is odd about the center, so only the even-$n$ states, which are odd about the center, can appear.',
          '**Fourier’s trick.** $c_n = \\sqrt{\\tfrac2a}\\cdot\\tfrac{2}{\\sqrt a}\\cdot\\tfrac a\\pi\\cdot\\tfrac12\\displaystyle\\int_0^\\pi\\sin nu\\,(\\cos u - \\cos 3u)\\,\\dd u$. For even $n$ and odd $m$, $\\int_0^\\pi\\sin nu\\cos mu\\,\\dd u = \\tfrac{2n}{n^2 - m^2}$, which gives $c_n = -\\dfrac{16\\sqrt2\\,n}{\\pi(n^2 - 1)(n^2 - 9)}$.',
          '**The most likely energy.** $c_2 = \\dfrac{32\\sqrt2}{15\\pi} = 0.960$, so $P(E_2) = 0.922$. Next, $c_4 = -0.274$ and $P(E_4) = 0.075$.',
          '**$\\langle H\\rangle$ from the slope.** $\\Psi\' = \\tfrac A2\\cdot\\tfrac\\pi a\\,(3\\sin 3u - \\sin u)$, and $\\int_0^\\pi(3\\sin 3u - \\sin u)^2\\,\\dd u = \\tfrac{9\\pi}{2} + \\tfrac\\pi2 = 5\\pi$. So $\\int_0^a|\\Psi\'|^2\\,\\dd x = \\tfrac{A^2}{4}\\cdot\\tfrac{\\pi}{a}\\cdot 5\\pi = \\tfrac{5\\pi^2}{a^2}$, and $\\langle H\\rangle = \\tfrac{\\hbar^2}{2m}\\cdot\\tfrac{5\\pi^2}{a^2} = 5E_1$.',
          '**$\\langle H\\rangle$ from the coefficients.** $4(0.922) + 16(0.075) + 36(0.0021) + 64(0.0003) + \\cdots = 3.69 + 1.20 + 0.08 + 0.02 + \\cdots$, which settles at $5.0$. The two ways agree.',
          '**Interpret.** The S is $92\\%$ $\\psi_2$, yet its average energy, $5E_1$, is above $E_2 = 4E_1$: the $7.5\\%$ share of $\\psi_4$ alone adds $1.2E_1$.'
        ],
        takeaway: 'Use symmetry first to see which coefficients vanish, and product-to-sum identities to make each integral a line. Then check $\\langle H\\rangle$ with the slope formula.'
      },
      {
        title: 'A state designed to avoid the center',
        prompt: 'Find the real, normalized mixture of $\\psi_1$ and $\\psi_3$ that has a node at the center of the box, so that at $t = 0$ the particle is never found exactly at $x = a/2$. Describe its shape, check its coefficients by Fourier’s trick, and find its energy probabilities and $\\langle H\\rangle$.',
        steps: [
          '**Set up.** Write $\\Psi = c_1\\psi_1 + c_3\\psi_3$ with real $c_1$, $c_3$. Orthonormality makes normalization simply $c_1^2 + c_3^2 = 1$.',
          '**The values at the center.** $\\psi_1(a/2) = \\sqrt{2/a}\\,\\sin\\tfrac\\pi2 = \\sqrt{2/a}$ and $\\psi_3(a/2) = \\sqrt{2/a}\\,\\sin\\tfrac{3\\pi}{2} = -\\sqrt{2/a}$.',
          '**The node condition.** $\\Psi(a/2) = \\sqrt{2/a}\\,(c_1 - c_3) = 0$ requires $c_1 = c_3$. With normalization, $c_1 = c_3 = 1/\\sqrt2$ (or both negative, the same state up to a sign).',
          '**Its shape.** With $u = \\pi x/a$: $\\Psi = \\tfrac{1}{\\sqrt a}(\\sin u + \\sin 3u)$. The sum-to-product identity gives $\\sin u + \\sin 3u = 2\\sin 2u\\cos u = 4\\sin u\\cos^2u$, so $\\Psi = \\tfrac{4}{\\sqrt a}\\sin u\\cos^2u$: two humps with a dip to zero at the center.',
          '**Check $c_1$ by Fourier’s trick.** $c_1 = \\sqrt{\\tfrac2a}\\cdot\\tfrac{4}{\\sqrt a}\\cdot\\tfrac a\\pi\\displaystyle\\int_0^\\pi\\sin^2u\\cos^2u\\,\\dd u = \\frac{4\\sqrt2}{\\pi}\\cdot\\frac\\pi8 = \\frac{1}{\\sqrt2}$, using $\\sin^2u\\cos^2u = \\tfrac14\\sin^22u$. And $c_2 = 0$, since $\\Psi$ is even about the center and $\\psi_2$ is odd.',
          '**Probabilities and energy.** $P(E_1) = P(E_3) = \\tfrac12$, so $\\langle H\\rangle = \\tfrac12E_1 + \\tfrac12(9E_1) = 5E_1$.',
          '**Check with the slope formula.** $\\Psi\' = \\tfrac{1}{\\sqrt a}\\cdot\\tfrac\\pi a(\\cos u + 3\\cos 3u)$, and $\\int_0^\\pi(\\cos u + 3\\cos 3u)^2\\,\\dd u = \\tfrac\\pi2 + \\tfrac{9\\pi}{2} = 5\\pi$. So $\\int_0^a|\\Psi\'|^2\\,\\dd x = 5\\pi^2/a^2$ and $\\langle H\\rangle = 5E_1$ again.',
          '**Compare.** The S-curve of the first example also has $\\langle H\\rangle = 5E_1$, yet it gives $E_2$ $92\\%$ of the time, while this state never gives $E_2$ at all. The average energy does not determine the odds.'
        ],
        takeaway: 'Conditions on a state, such as a node at a chosen point, become linear equations for its coefficients, because the $\\psi_n$ have known values there. Orthonormality then handles the normalization.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Average energy',
        prompt: 'A state in the well has $c_1 = 0.8$, $c_3 = 0.6i$, and all other $c_n = 0$. Find $\\langle H\\rangle$ in units of $E_1$.',
        answer: 3.88, tol: 0.005,
        hints: ['$\\langle H\\rangle = \\sum|c_n|^2E_n$ with $E_n = n^2E_1$.', '$|0.6i|^2 = 0.36$.'],
        solution: '$\\langle H\\rangle = |0.8|^2(1)E_1 + |0.6i|^2(9)E_1 = 0.64E_1 + 3.24E_1 = 3.88E_1$. The factor $i$ is a phase and does not change the probability. Check: $0.64 + 0.36 = 1$.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Symmetry',
        prompt: 'A starting state is odd about the center of the box: $\\Psi(a - x, 0) = -\\Psi(x, 0)$. Which coefficients must vanish?',
        choices: ['All $c_n$ with odd $n$', 'All $c_n$ with even $n$', 'None of them', 'All except $c_1$'],
        answer: 0,
        why: ['Right: odd-$n$ states are even about the center, and an even function times an odd one integrates to zero.', 'Even-$n$ states are odd about the center, like $\\Psi$, so they are exactly the ones that can appear.', 'Symmetry forces half of them to vanish.', '$c_1$ is one of the coefficients that must vanish.'],
        hints: ['Recall from Lesson 2.5: $\\psi_n$ is even about the center for odd $n$ and odd for even $n$.'],
        solution: 'For odd $n$, $\\psi_n$ is even about the center, so $\\psi_n\\Psi$ is odd and $c_n = \\int_0^a\\psi_n\\Psi\\,\\dd x = 0$. Only even $n$ survive, as for the S-curve of the first worked example.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Spot the state',
        prompt: 'A particle starts in $\\Psi(x,0) = A\\sin(\\pi x/a)\\cos(\\pi x/a)$. Every energy measurement gives the same result $E_n$. What is $n$?',
        answer: 2, tol: 0.001,
        hints: ['$2\\sin\\theta\\cos\\theta = \\sin 2\\theta$.'],
        solution: '$\\sin(\\pi x/a)\\cos(\\pi x/a) = \\tfrac12\\sin(2\\pi x/a)$, which is proportional to $\\psi_2$. So $\\Psi$ is the stationary state $\\psi_2$ (once normalized), and every measurement gives $E_2 = 4E_1$.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Where the energy sits',
        prompt: 'For the smooth hump of the lecture, $\\langle H\\rangle = \\tfrac43E_1$ and $|c_3|^2 = 0.0384$. What fraction of the average energy comes from the $n = 3$ term?',
        answer: 0.2594, tol: 0.01,
        hints: ['The $n = 3$ term contributes $|c_3|^2E_3 = 9|c_3|^2E_1$ to $\\langle H\\rangle$.'],
        solution: 'The $n = 3$ term contributes $9 \\times 0.0384\\,E_1 = 0.346E_1$. As a fraction of $\\tfrac43E_1$: $0.346/1.333 = 0.259$. Four percent of the probability carries about a quarter of the energy, because the energy weights each probability by $n^2$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'How many terms?',
        prompt: 'For the smooth hump of the lecture, $c_n = -16/\\big(\\sqrt3\\,\\pi\\,n(n^2 - 4)\\big)$ for odd $n$ and $c_n = 0$ for even $n$. If you keep the terms up to and including $n = N$, the probability left out is $1 - \\sum_{n \\le N}|c_n|^2$. What is the smallest $N$ for which the probability left out is below $10^{-4}$?',
        answer: 7, tol: 0.001,
        hints: ['Compute $|c_1|^2$, $|c_3|^2$, $|c_5|^2$, $|c_7|^2$ in turn, and keep a running total.', 'You should find $|c_1|^2 = 0.96067$, $|c_3|^2 = 0.03843$, and $|c_5|^2 = 0.00078$.'],
        solution: 'The probabilities are $|c_1|^2 = 0.960675$, $|c_3|^2 = 0.038427$, $|c_5|^2 = 0.000784$, and $|c_7|^2 = 0.0000871$. The amounts left out after $N = 1, 3, 5, 7$ are $3.9\\times10^{-2}$, $9.0\\times10^{-4}$, $1.14\\times10^{-4}$, and $2.7\\times10^{-5}$. So $N = 5$ falls just short, and $N = 7$ is the first to get below $10^{-4}$. Four nonzero terms describe the hump almost perfectly, because its coefficients shrink like $1/n^3$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'From energy to position',
        prompt: 'A state in the well contains only $\\psi_1$ and $\\psi_2$, with real positive coefficients, and its average energy is $\\langle H\\rangle = 3E_1$. What is the probability of finding the particle in the left half of the box at $t = 0$? Lesson 2.5 found $\\int_0^{a/2}\\psi_1\\psi_2\\,\\dd x = 4/(3\\pi)$.',
        answer: 0.9001, tol: 0.005,
        hints: ['First find the probabilities: $p_1 + p_2 = 1$ and $p_1 + 4p_2 = 3$.', 'Then $c_1 = \\sqrt{p_1}$, $c_2 = \\sqrt{p_2}$, and $P_L = \\tfrac12(c_1^2 + c_2^2) + 2c_1c_2\\cdot\\tfrac{4}{3\\pi}$, since each $\\psi_n^2$ puts half its probability in each half.'],
        solution: 'From $p_1 + p_2 = 1$ and $p_1 + 4p_2 = 3$: $p_2 = \\tfrac23$, $p_1 = \\tfrac13$, so $c_1 = 1/\\sqrt3$ and $c_2 = \\sqrt{2/3}$. The left half then holds $P_L = \\tfrac12 + 2c_1c_2\\cdot\\tfrac{4}{3\\pi} = \\tfrac12 + \\tfrac{2\\sqrt2}{3}\\cdot\\tfrac{4}{3\\pi} = \\tfrac12 + \\tfrac{8\\sqrt2}{9\\pi} = 0.500 + 0.400 = 0.900$. Energy measurements fix only the sizes of the coefficients; their positive relative sign put the particle on the left. With $c_2 < 0$ it would have been on the right, with $P_L = 0.100$.'
      },
      {
        id: 'p7', level: 2, type: 'open', tag: 'Zero odds, exact average',
        prompt: 'The corner state $\\Psi(x,0) = |\\psi_2(x)| = \\sqrt{2/a}\\,|\\sin(2\\pi x/a)|$ has a sharp corner at the center. Show that $P(E_2) = 0$, and yet $\\langle H\\rangle = E_2$ exactly.',
        hints: ['Is $|\\psi_2|$ even or odd about the center? What about $\\psi_2$?', 'For the energy, use the slope formula. How does $|\\Psi\'|$ compare with $|\\psi_2\'|$?'],
        solution: '**Zero odds.** $|\\psi_2(a - x)| = |-\\psi_2(x)| = |\\psi_2(x)|$, so $\\Psi$ is even about the center, while $\\psi_2$ is odd. Their product is odd, so $c_2 = 0$ and $P(E_2) = 0$. **Exact average.** Away from the corner, $\\Psi = \\pm\\psi_2$, so $|\\Psi\'| = |\\psi_2\'|$ everywhere except at one point, which does not affect an integral. The slope formula gives $\\langle H\\rangle = \\tfrac{\\hbar^2}{2m}\\int|\\psi_2\'|^2\\,\\dd x = E_2 = 4E_1$. The average is built from $P(E_1) = 64/9\\pi^2 \\approx 0.72$, $P(E_3) \\approx 0.26$, and smaller pieces, which together average to exactly $4E_1$, a value that a single measurement never gives. The corner costs no infinite energy: a kink is allowed, a jump is not.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Soft edges',
        prompt: 'A state is flat across most of the box and falls linearly to zero within a distance $w$ of each wall: $\\Psi = Ax/w$ for $0 \\le x \\le w$, $\\Psi = A$ in the middle, and $\\Psi = A(a - x)/w$ for $a - w \\le x \\le a$. Using the slope formula, find $\\langle H\\rangle/E_1$ for $w = a/100$.',
        answer: 20.54, tol: 0.01,
        hints: ['Normalize first: the flat middle contributes $A^2(a - 2w)$, and each sloping edge contributes $A^2w/3$.', 'The slope is $\\pm A/w$ on the edges and zero in the middle, so $\\int|\\Psi\'|^2\\,\\dd x = 2w(A/w)^2 = 2A^2/w$.', 'Then $\\langle H\\rangle/E_1 = \\dfrac{2a^2}{\\pi^2\\,w\\,(a - 4w/3)}$.'],
        solution: 'Normalization: $A^2\\big[(a - 2w) + 2\\cdot\\tfrac w3\\big] = A^2\\big(a - \\tfrac{4w}{3}\\big) = 1$. The slope formula: $\\langle H\\rangle = \\tfrac{\\hbar^2}{2m}\\cdot\\tfrac{2A^2}{w} = \\dfrac{\\hbar^2}{m\\,w\\,(a - 4w/3)}$. Dividing by $E_1 = \\pi^2\\hbar^2/2ma^2$: $\\dfrac{\\langle H\\rangle}{E_1} = \\dfrac{2a^2}{\\pi^2w(a - 4w/3)} = \\dfrac{2}{\\pi^2 \\times 0.01 \\times 0.98667} = 20.5$. The energy grows like $1/w$: making the edges ten times steeper costs ten times the energy, and in the limit $w \\to 0$, where the state jumps at the walls, it becomes infinite.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Why the two ways agree',
        prompt: 'Let $\\Psi = \\sum_n c_n\\psi_n$ be a smooth state in the box (one with a continuous second derivative) that vanishes at both walls. Show that the slope formula $\\tfrac{\\hbar^2}{2m}\\int_0^a|\\Psi\'|^2\\,\\dd x$ equals $\\sum_n|c_n|^2E_n$. Do it without differentiating the infinite sum: move the derivatives onto the sines instead.',
        hints: ['Integrate by parts once: $\\int_0^a|\\Psi\'|^2\\,\\dd x = -\\int_0^a\\Psi^*\\,\\Psi\'\'\\,\\dd x$. Why does the boundary term vanish?', 'Now write $\\Psi^* = \\sum_m c_m^*\\psi_m$ (the $\\psi_m$ are real) and integrate term by term, as in Fourier’s trick. Each term holds $\\int_0^a\\psi_m\\,(-\\Psi\'\')\\,\\dd x$.', 'Integrate that by parts twice, so that both derivatives land on $\\psi_m$, and use $-\\psi_m\'\' = k_m^2\\psi_m$ with $k_m = m\\pi/a$.'],
        solution: '**One integration by parts.** $\\int_0^a|\\Psi\'|^2\\,\\dd x = \\big[\\Psi^*\\Psi\'\\big]_0^a - \\int_0^a\\Psi^*\\,\\Psi\'\'\\,\\dd x = -\\int_0^a\\Psi^*\\,\\Psi\'\'\\,\\dd x$, because $\\Psi = 0$ at both walls. **Expand the conjugate.** The $\\psi_m$ are real, so $\\Psi^* = \\sum_m c_m^*\\psi_m$. Integrating term by term, as in Fourier’s trick: $-\\int_0^a\\Psi^*\\Psi\'\'\\,\\dd x = \\sum_m c_m^*\\int_0^a\\psi_m\\,(-\\Psi\'\')\\,\\dd x$. **Move the derivatives onto the sine.** Integrating by parts twice, $\\int_0^a\\psi_m\\,(-\\Psi\'\')\\,\\dd x = -\\big[\\psi_m\\Psi\'\\big]_0^a + \\big[\\psi_m\'\\,\\Psi\\big]_0^a + \\int_0^a(-\\psi_m\'\')\\,\\Psi\\,\\dd x$. The first boundary term vanishes because $\\psi_m = 0$ at the walls, and the second because $\\Psi = 0$ there. Since $-\\psi_m\'\' = k_m^2\\psi_m$ with $k_m = m\\pi/a$, what remains is $k_m^2\\int_0^a\\psi_m\\Psi\\,\\dd x = k_m^2\\,c_m$. **Assemble.** $\\int_0^a|\\Psi\'|^2\\,\\dd x = \\sum_m c_m^*\\,k_m^2\\,c_m = \\sum_m|c_m|^2k_m^2$. Multiplying by $\\hbar^2/2m$ and using $E_m = \\hbar^2k_m^2/2m$ gives $\\sum_m|c_m|^2E_m$. **Where the walls matter.** Every boundary term vanished because $\\Psi$ is zero at the walls. The ramp of the lecture is not zero at $x = a$, and there the two sides part company: the slope inside the box gives a finite number, $3E_1/\\pi^2 \\approx 0.30E_1$, while $\\sum_n|c_n|^2E_n$ diverges. The sum is the honest answer, because the jump at the wall is an infinitely steep slope that the integral over the inside of the box never sees.'
      }
    ],
    keyIdeas: [
      'Fourier’s trick in the box: $c_n = \\sqrt{2/a}\\int_0^a\\sin(n\\pi x/a)\\,\\Psi(x,0)\\,\\dd x$, from orthonormality. Symmetry about the center often makes half of them vanish.',
      'The squared coefficients are the energy probabilities; the smooth hump $A\\sin^2(\\pi x/a)$ is $96\\%$ ground state.',
      'The average energy follows from $\\sum|c_n|^2E_n$ or, independently, from $\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\int_0^a|\\Psi\'|^2\\,\\dd x$: steep wave functions cost energy.',
      'Coefficients shrink like $1/n^3$ for the smooth hump, $1/n^2$ for a corner, and $1/n$ for a jump; a jump would make $\\langle H\\rangle$ infinite.'
    ],
    equations: [
      { label: 'Fourier’s trick in the box', tex: 'c_n = \\sqrt{\\frac2a}\\int_0^a \\sin\\frac{n\\pi x}{a}\\,\\Psi(x,0)\\,\\dd x' },
      { label: 'Energy probabilities', tex: 'P(E_n) = |c_n|^2, \\qquad \\langle H\\rangle = \\sum_n |c_n|^2E_n' },
      { label: 'Average energy from the slope', tex: '\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\int_0^a |\\Psi\'(x)|^2\\,\\dd x' }
    ],
    terms: [
      { term: 'Expansion coefficient', def: 'The number $c_n = \\int\\psi_n^*\\Psi\\,\\dd x$, the amplitude of the stationary state $\\psi_n$ in $\\Psi$.' },
      { term: 'Fourier’s trick', def: 'Finding one coefficient of an expansion by taking the overlap with that basis function, so that orthonormality removes every other term.' },
      { term: 'Slope formula', def: 'In a region where $V = 0$, $\\langle H\\rangle = \\frac{\\hbar^2}{2m}\\int|\\Psi\'|^2\\,\\dd x$, valid when $\\Psi$ vanishes at the ends.' },
      { term: 'Rate of decay of coefficients', def: 'How fast $|c_n|$ shrinks with $n$; the smoother the state, the faster the decay and the smaller the share of high energies.' }
    ],
    further: [
      'Lesson M5.2 met the same coefficients, without physics, and the slow convergence of series for functions with jumps.',
      'Lesson 2.7 attaches the clocks to these expansions and follows the motion, including a packet that falls apart and rebuilds itself.'
    ]
  });
})();
