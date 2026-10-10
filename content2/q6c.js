/* Part III · Unit 6 · Approximation methods, lessons 6.11 to 6.14 (edition 2).
   6.11 Time-dependent perturbations and Rabi oscillations     6.12 Emission, absorption, and the golden rule
   6.13 The adiabatic theorem                                    6.14 Berry’s phase
   Lecture scenes reuse the edition-1 sim `twolevel` (`goldenRule` and `adiabatic` appear in Explore), the Bloch-sphere helpers in
   QM.u8 (src/sims/u8.js, resolved at draw time), and the sims in src/sims2/q6c.js. Every animation is a pure
   function of the scene state s. Color code: exact answers purple, first order teal, Rabi's formula gold. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, D2R = PI / 180;

  // ---------- shared helpers ----------
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const mnus = v => String(v).replace(/-/g, '−');
  // error function for x ≥ 0 (Abramowitz and Stegun 7.1.26, error below 2e-7)
  const erf = x => { const k = 1 / (1 + 0.3275911 * x); return 1 - k * (0.254829592 + k * (-0.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429)))) * Math.exp(-x * x); };
  // total first-order probability into a Gaussian band of final states, g(Δ) = exp(−Δ²/2σ²)/(√(2π)σ), against time:
  // P(t) = ∫ g(Δ) sin²(Δt/2)/(Δ/2)² dΔ = (√(2π)/σ) t erf(σt/√2) − (2/σ²)(1 − exp(−σ²t²/2)); like t² early, a straight line late
  const bandP = (t, sig) => (sig * t < 1e-4 ? t * t : Math.sqrt(TAU) / sig * t * erf(sig * t / Math.SQRT2) - 2 / (sig * sig) * (1 - Math.exp(-sig * sig * t * t / 2)));

  // =====================================================================================
  // 6.11  Time-dependent perturbations and Rabi oscillations
  // =====================================================================================
  QM.lesson({
    id: 'q6l11',
    title: 'Time-dependent perturbations and Rabi oscillations',
    hook: 'Drive a two-level system near resonance and the population flips back and forth. Far from resonance it barely moves.',
    objectives: [
      'Derive the coupled equations for the amplitudes $c_a(t)$ and $c_b(t)$ of a two-level system under a time-dependent perturbation, one step at a time.',
      'Solve them to first order for a sinusoidal drive, and say when the first-order answer fails.',
      'Explain the rotating-wave approximation, solve the resonant case exactly, and use Rabi’s formula with detuning.',
      'Picture Rabi oscillations on the Bloch sphere, and design π and π/2 pulses.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.11', title: 'Time-dependent perturbations and Rabi oscillations', sub: 'Driving a two-level system with an oscillating push' },
        say: ['Every perturbation in this unit so far has been static.', 'Now let one oscillate, the way the electric field of a light wave shakes an atom.', 'Tuned to the right frequency, even a weak push can move a system completely from one level to another, and back.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two levels, an oscillating push, and two amplitudes', 'The equations the amplitudes obey', 'First order: a small, growing probability', 'Resonance, and the rotating-wave approximation', 'The exact answer: Rabi oscillations, on the Bloch sphere'] },
        say: ['Here is the plan.', 'Two levels, an oscillating push, and two amplitudes.', 'The equations that move those amplitudes.', 'A first-order solution, which works while little has happened.', 'Resonance, and the rotating-wave approximation.', 'Then the exact answer, Rabi oscillations, pictured on the Bloch sphere.'],
        hold: 1
      },
      {
        section: 'Two levels and a push',
        show: {
          type: 'canvas', title: 'Two levels and an oscillating push',
          draw(g, s) {
            const c = g.c, ya = 540, yb = 330, x0 = 200, x1 = 470;
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            // the two levels and the gap
            g.line(x0, ya, x1, ya, { color: c.fg, width: 3, alpha: a0 });
            g.line(x0, yb, x1, yb, { color: c.fg, width: 3, alpha: a0 });
            g.tex('la', '\\psi_a,\\ E_a', x0 - 16, ya, { size: 26, color: c.fg2, anchor: 'e', alpha: a0 });
            g.tex('lb', '\\psi_b,\\ E_b', x0 - 16, yb, { size: 26, color: c.fg2, anchor: 'e', alpha: a0 });
            g.arrow(520, ya - 4, 520, yb + 4, { color: c.fg3, width: 1.8, head: 11, alpha: a0 });
            g.arrow(520, yb + 4, 520, ya - 4, { color: c.fg3, width: 1.8, head: 11, alpha: a0 });
            g.tex('w0', '\\hbar\\omega_0', 536, (ya + yb) / 2, { size: 28, color: c.fg2, anchor: 'w', alpha: a0 });
            // the drive: a wave arriving from the left
            if (a1 > 0) {
              const pts = [];
              for (let i = 0; i <= 140; i++) { const x = 110 + 330 * i / 140; pts.push([x, 205 + 16 * Math.sin(0.085 * x - 5 * s.T)]); }
              g.poly(pts, { color: c.gold, width: 2.6, alpha: a1 });
              g.tex('dr', 'H\'(t) = V\\cos\\omega t', 455, 205, { size: 26, color: c.gold, anchor: 'w', alpha: a1 });
            }
            // populations and the probability of b, from the moment the drive is tuned (cue 2)
            const t = Math.min(19.5, 0.9 * Math.max(0, since(s, 2) - 0.3)), Pb = Math.pow(Math.sin(t / 2), 2);
            if (a2 > 0) {
              g.circle(330, ya - 34, 24, { fill: c.purple, alpha: a2 * (1 - Pb) });
              g.circle(330, yb - 34, 24, { fill: c.purple, alpha: a2 * Pb });
              g.circle(330, ya - 34, 24, { color: c.purple, width: 1.6, alpha: a2 });
              g.circle(330, yb - 34, 24, { color: c.purple, width: 1.6, alpha: a2 });
              g.text('P(a) = ' + (1 - Pb).toFixed(2), 370, ya - 34, { font: 'mono', size: 18, color: c.fg2, alpha: a2 });
              g.text('P(b) = ' + Pb.toFixed(2), 370, yb - 34, { font: 'mono', size: 18, color: c.fg2, alpha: a2 });
              const F = g.frame(740, 250, 440, 290, [0, 20], [0, 1.08]);
              g.grid(F, { yticks: [0, 0.5, 1], xticks: false, alpha: a2 });
              g.text('probability of b', F.x, F.y - 28, { font: 'heading', size: 21, color: c.fg2, alpha: a2 });
              g.text('time →', F.x + F.w, F.y + F.h + 26, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a2 });
              if (t > 0.02) g.fn(F, x => Math.pow(Math.sin(x / 2), 2), { color: c.purple, width: 3, to: t, alpha: a2 });
              g.dot(F.X(t), F.Y(Pb), { r: 7, color: c.purple, alpha: a2 });
            }
            g.md('cap', 'Rabi oscillations: the population swings fully between $a$ and $b$.', 900, 622, { size: 22, color: c.fg2, alpha: a3 });
          }
        },
        say: ['Two states, a and b, have energies E sub a and E sub b. Their gap, h-bar omega naught, defines the natural frequency, omega naught.', 'A perturbation oscillates at a frequency omega that we choose: H prime equals V cosine omega t, where the operator V sets its strength.', 'Start in a, and tune the drive to the gap. The probability drains completely into b, then flows back, over and over.', 'These are Rabi oscillations, named for the physicist whose resonance method of the late nineteen thirties measured the magnetism of nuclei.'],
        hold: 0.5
      },
      {
        section: 'The equations for the amplitudes',
        show: {
          type: 'eq', title: 'Two amplitudes in the Schrödinger equation', size: 'sm',
          lines: [
            { tex: '\\Psi(t) = c_a(t)\\,\\psi_a\\,e^{-iE_at/\\hbar} + c_b(t)\\,\\psi_b\\,e^{-iE_bt/\\hbar}', note: 'states of $H^0$ with their clocks (Lesson 2.3)', at: 0, box: true },
            { tex: '|c_a(t)|^2 + |c_b(t)|^2 = 1', note: 'constant $c$’s when $H\' = 0$; changing ones when $H\' \\ne 0$', at: 1 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = \\big(H^0 + H\'\\big)\\Psi', at: 2 },
            { tex: 'i\\hbar\\,\\pdv{}{t}\\big(c_a\\psi_ae^{-iE_at/\\hbar}\\big) = i\\hbar\\,\\dot c_a\\,\\psi_ae^{-iE_at/\\hbar} + E_a\\,c_a\\psi_ae^{-iE_at/\\hbar}', note: 'product rule; a dot means $\\dd/\\dd t$', at: 3 },
            { tex: 'H^0\\big(c_a\\psi_ae^{-iE_at/\\hbar}\\big) = E_a\\,c_a\\psi_ae^{-iE_at/\\hbar}', note: 'the same term: it cancels the clock part', at: 4 },
            { tex: 'i\\hbar\\,\\dot c_a\\,\\psi_ae^{-iE_at/\\hbar} + i\\hbar\\,\\dot c_b\\,\\psi_be^{-iE_bt/\\hbar} = c_a\\,H\'\\psi_a\\,e^{-iE_at/\\hbar} + c_b\\,H\'\\psi_b\\,e^{-iE_bt/\\hbar}', at: 5, box: true, size: 25 }
          ]
        },
        say: ['Split the Hamiltonian into H zero, already solved, and the perturbation H prime. Expand the state in the stationary states of H zero, each with its own clock, as in Lesson 2.3.', 'Without the perturbation, the coefficients c sub a and c sub b would stay constant. With it, they change. Their squared sizes are the probabilities.', 'Put the expansion into the Schrödinger equation.', 'Differentiate the a term by the product rule. One part has c dot sub a, the coefficient’s rate of change. The clock part brings down minus i E sub a over h-bar; times i h-bar, that is E sub a.', 'H zero acting on the same term gives E sub a times it, cancelling the clock part, and likewise for b.', 'What survives: the rates of change of the coefficients on the left, the perturbation on the right. In words: H zero only turns the clocks, so only the perturbation changes the coefficients.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Take the inner product with each state', size: 'sm',
          lines: [
            { tex: '\\braket{\\psi_a}{\\psi_a} = 1, \\qquad \\braket{\\psi_a}{\\psi_b} = 0', note: 'orthonormal states (Lesson 3.5)', at: 0 },
            { tex: 'i\\hbar\\,\\dot c_a\\,e^{-iE_at/\\hbar} = c_a\\,H\'_{aa}\\,e^{-iE_at/\\hbar} + c_b\\,H\'_{ab}\\,e^{-iE_bt/\\hbar}', note: '$H\'_{ab} = \\mel{\\psi_a}{H\'}{\\psi_b}$', at: 1 },
            { tex: 'i\\hbar\\,\\dot c_a = H\'_{aa}\\,c_a + H\'_{ab}\\,e^{-i\\omega_0t}\\,c_b', note: 'multiply by $e^{iE_at/\\hbar}$; $\\omega_0 = (E_b - E_a)/\\hbar$', at: 2 },
            { tex: 'i\\hbar\\,\\dot c_a = H\'_{ab}\\,e^{-i\\omega_0t}\\,c_b', note: 'when $H\'_{aa} = H\'_{bb} = 0$', at: 3, box: true },
            { tex: 'i\\hbar\\,\\dot c_b = H\'_{ba}\\,e^{+i\\omega_0t}\\,c_a', note: 'the same steps with $\\psi_b$', at: 4, box: true }
          ]
        },
        say: ['Take the inner product with psi sub a. The states are orthonormal, so only c dot sub a survives on the left.', 'On the right appear matrix elements of the perturbation: H prime a a, and H prime a b, which connects b to a.', 'Multiply by e to the i E sub a t over h-bar. The clock factors combine into e to the minus i omega naught t.', 'For many perturbations, including light on an atom, the diagonal elements vanish, and each coefficient is driven only by the other.', 'The same steps with psi sub b give the partner equation.', 'In words: each amplitude is pushed by the other, through their coupling and a phase that turns at the natural frequency.'],
        hold: 1.5
      },
      {
        section: 'First order',
        show: {
          type: 'eq', title: 'First order: start in $a$, and integrate once',
          lines: [
            { tex: 'c_a(0) = 1, \\qquad c_b(0) = 0', note: 'start in $a$', at: 1 },
            { tex: 'i\\hbar\\,\\dot c_b \\approx H\'_{ba}(t)\\,e^{i\\omega_0t}\\cdot 1', note: 'a weak push: $c_a$ stays close to $1$ for a while', at: 2 },
            { tex: 'c_b(t) \\approx -\\frac{i}{\\hbar}\\int_0^t H\'_{ba}(t\')\\,e^{i\\omega_0t\'}\\,\\dd t\'', note: 'divide by $i\\hbar$; integrate from $0$ to $t$', at: 3, box: true },
            { tex: 'P_{a\\to b}(t) = |c_b(t)|^2', note: 'the transition probability', at: 4 }
          ]
        },
        say: ['These two equations are exact, but coupled. For a weak push there is a shortcut.', 'Start in a: at time zero, c sub a is one and c sub b is zero.', 'If the push is weak, c sub a stays near one for a while, so replace it by one in the b equation.', 'Now the right side is a known function of time. Divide by i h-bar and integrate from zero to t; the starting value fixes the constant, as in Lesson M4.1.', 'Its squared size is the transition probability. This is first-order time-dependent perturbation theory.'],
        ask: { q: 'The first-order formula puts $c_a = 1$ on the right side. When does that stop being a good approximation?', choices: ['When $|c_b|^2$ is no longer small', 'At very early times', 'Only exactly on resonance', 'Never, as long as $H\'$ is weak'], answer: 0, explain: 'Setting $c_a = 1$ assumes that almost nothing has left $a$. Since $|c_a|^2 = 1 - |c_b|^2$, the approximation fails once $|c_b|^2$ is no longer small. A weak push only delays that moment; near resonance it always comes.' }
      },
      {
        show: {
          type: 'eq', title: 'A push that oscillates', size: 'sm',
          lines: [
            { tex: 'H\'_{ba}(t) = V_{ba}\\cos\\omega t, \\qquad V_{ba} = \\mel{\\psi_b}{V}{\\psi_a}', at: 0 },
            { tex: '\\cos\\omega t = \\tfrac12\\big(e^{i\\omega t} + e^{-i\\omega t}\\big)', note: 'Lesson M1.3', at: 1 },
            { tex: 'c_b(t) \\approx -\\frac{iV_{ba}}{2\\hbar}\\int_0^t \\Big(e^{i(\\omega_0 + \\omega)t\'} + e^{i(\\omega_0 - \\omega)t\'}\\Big)\\,\\dd t\'', note: 'times $e^{i\\omega_0t\'}$: exponents add', at: 2 },
            { tex: '\\int_0^t e^{i\\nu t\'}\\,\\dd t\' = \\frac{e^{i\\nu t} - 1}{i\\nu}', note: 'for any constant $\\nu$', at: 3 },
            { tex: 'c_b(t) \\approx -\\frac{V_{ba}}{2\\hbar}\\bigg[\\frac{e^{i(\\omega_0 + \\omega)t} - 1}{\\omega_0 + \\omega} + \\frac{e^{i(\\omega_0 - \\omega)t} - 1}{\\omega_0 - \\omega}\\bigg]', note: 'the $i$ in front cancels each $i$ below', at: 4, box: true }
          ]
        },
        say: ['Choose the push: V cosine omega t, with V sub b a its matrix element between the two states.', 'Write the cosine as two exponentials, using Euler’s formula from Lesson M1.3.', 'Each multiplies the clock factor, e to the i omega naught t. Exponents add: one term turns at omega naught plus omega, the other at omega naught minus omega.', 'Each integrates the same way: from zero to t, e to the i nu t integrates to e to the i nu t minus one, over i nu.', 'Assemble the pieces. Near resonance, omega is close to omega naught, so the second denominator is tiny, and that term is large.'],
        hold: 1
      },
      {
        section: 'The rotating-wave approximation',
        show: {
          type: 'canvas', title: 'Near resonance, one term wins',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 150, 470, 488, [-11.5, 11.5], [-1.5, 22.5]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.line(F.X(-11.5), F.Y(0), F.X(11.5), F.Y(0), { color: c.axis, width: 1.3, alpha: a0 });
            g.line(F.X(0), F.Y(-1.5), F.X(0), F.Y(22.5), { color: c.axis, width: 1.3, alpha: a0 });
            g.text('real', F.X(11.5) - 4, F.Y(0) + 22, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            g.text('imaginary', F.X(0) + 10, F.Y(22.2), { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
            // running integral of e^{i nu t'} from 0 to t: (sin νt / ν, (1 − cos νt) / ν)
            const I = (nu, t) => [Math.sin(nu * t) / nu, (1 - Math.cos(nu * t)) / nu];
            const run = (nu, col, w, al, t0c) => {
              if (al <= 0) return;
              const tau = 7.5 * Math.max(0, s.T - t0c), per = TAU / nu, ta = Math.max(0, tau - per), xs = [], ys = [];
              for (let i = 0; i <= 200; i++) { const q = I(nu, ta + (tau - ta) * i / 200); xs.push(q[0]); ys.push(q[1]); }
              g.path(F, xs, ys, { color: col, width: w, alpha: al });
              const q = I(nu, tau); g.dot(F.X(q[0]), F.Y(q[1]), { r: 8, color: col, alpha: al });
            };
            run(1.9, c.fg2, 2.2, a2, s.cues[2] || 0);
            run(0.1, c.purple, 3.2, a1, s.cues[1] || 0);
            g.md('h0', 'Each term’s integral $\\int_0^t e^{i\\nu t\'}\\,\\dd t\'$, as a point in the complex plane. The drive is at $\\omega = 0.9\\,\\omega_0$.', 690, 230, { size: 22, color: c.fg2, anchor: 'w', width: 500, alpha: a0 });
            g.md('h1', 'Purple: $\\nu = \\omega_0 - \\omega = 0.1\\,\\omega_0$, a circle of diameter $2/\\nu$', 690, 330, { size: 22, color: c.purple, anchor: 'w', width: 500, alpha: a1 });
            g.md('h2', 'Gray: $\\nu = \\omega_0 + \\omega = 1.9\\,\\omega_0$, nineteen times faster and tiny', 690, 400, { size: 22, color: c.fg2, anchor: 'w', width: 500, alpha: a2 });
            g.md('h3', 'The rotating-wave approximation: keep the slow term, drop the fast one.', 690, 500, { size: 24, color: c.gold, anchor: 'w', width: 500, alpha: a3 });
          }
        },
        say: ['Here are the two integrals as moving points in the complex plane, for a drive at ninety percent of omega naught.', 'The slow term, in purple, swings out on a large circle, whose size grows like one over its small frequency.', 'The fast term, in gray, turns nineteen times faster and never strays far from the origin.', 'So near resonance, keep the slow term and drop the fast one: the rotating-wave approximation.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'The first-order probability near resonance',
          lines: [
            { tex: '\\Delta = \\omega - \\omega_0, \\qquad \\Omega = \\frac{|V_{ba}|}{\\hbar}', note: 'the detuning, and the Rabi frequency', at: 0 },
            { tex: 'c_b(t) \\approx -\\frac{V_{ba}}{2\\hbar}\\,\\frac{e^{-i\\Delta t} - 1}{-\\Delta}', note: 'the slow term: $\\omega_0 - \\omega = -\\Delta$', at: 1 },
            { tex: '\\big|e^{-i\\Delta t} - 1\\big|^2 = (\\cos\\Delta t - 1)^2 + \\sin^2\\Delta t', note: 'real part squared plus imaginary part squared', at: 2 },
            { tex: '= 2 - 2\\cos\\Delta t = 4\\sin^2\\tfrac{\\Delta t}{2}', note: '$\\cos^2 + \\sin^2 = 1$; then $1 - \\cos x = 2\\sin^2\\tfrac{x}{2}$', at: 3 },
            { tex: 'P_b(t) \\approx \\Omega^2\\,\\frac{\\sin^2(\\Delta t/2)}{\\Delta^2}', at: 4, box: true },
            { tex: '\\Delta \\to 0: \\quad P_b \\approx \\big(\\tfrac12\\Omega t\\big)^2', note: 'use $\\sin x \\approx x$ for small $x$', at: 5 }
          ]
        },
        say: ['Name two frequencies. The detuning, capital delta, is omega minus omega naught. The Rabi frequency, capital omega, is the size of the matrix element over h-bar.', 'Keep only the slow term. Its frequency, omega naught minus omega, is minus the detuning.', 'The squared size of e to the minus i delta t, minus one, is its real part squared plus its imaginary part squared.', 'Cosine squared plus sine squared is one, leaving two minus two cosine delta t, and a double angle identity turns that into four sine squared of half of delta t.', 'So the probability of b is capital omega squared, times sine squared of half of delta t, over delta squared.', 'On resonance, sine x is close to x, and the probability grows like a quarter of capital omega squared t squared, without limit.'],
        hold: 1,
        ask: { q: 'On resonance, first order gives $P_b \\approx (\\Omega t/2)^2$. At what time does this formula reach 1, which no probability can exceed?', choices: ['$\\Omega t = 2$', '$\\Omega t = \\pi$', '$\\Omega t = 1$', 'It never does'], answer: 0, explain: '$(\\Omega t/2)^2 = 1$ when $\\Omega t = 2$. Long before then, $c_a$ has fallen well below 1, so the assumption behind first order has already failed. The exact answer, coming next, turns over at $\\Omega t = \\pi$.' }
      },
      {
        section: 'The exact answer',
        show: {
          type: 'eq', title: 'The exact answer on resonance', size: 'sm',
          lines: [
            { tex: '\\dot c_a = -\\tfrac{i\\Omega}{2}\\,e^{i\\Delta t}\\,c_b, \\qquad \\dot c_b = -\\tfrac{i\\Omega}{2}\\,e^{-i\\Delta t}\\,c_a', note: 'slow terms only, in both equations; $V_{ba}$ real and positive', at: 1 },
            { tex: '\\Delta = 0: \\quad \\ddot c_b = -\\tfrac{i\\Omega}{2}\\,\\dot c_a = \\Big(-\\tfrac{i\\Omega}{2}\\Big)^{\\!2} c_b = -\\tfrac{\\Omega^2}{4}\\,c_b', note: 'differentiate the $b$ equation; use the $a$ equation', at: 2 },
            { tex: 'c_b(t) = A\\sin\\tfrac{\\Omega t}{2} + B\\cos\\tfrac{\\Omega t}{2}', note: 'Lesson M4.2: $y\'\' = -k^2 y$ with $k = \\Omega/2$', at: 3 },
            { tex: 'c_b(0) = 0 \\;\\Rightarrow\\; B = 0, \\qquad \\dot c_b(0) = -\\tfrac{i\\Omega}{2} \\;\\Rightarrow\\; A = -i', note: 'the slope of $A\\sin\\tfrac{\\Omega t}{2}$ at $t = 0$ is $A\\Omega/2$', at: 4 },
            { tex: 'P_b(t) = |c_b(t)|^2 = \\sin^2\\tfrac{\\Omega t}{2}', at: 5, box: true }
          ]
        },
        say: ['Now drop the assumption that c sub a stays near one, and solve exactly.', 'Keep only the slow term in both equations, with the matrix element real and positive.', 'On resonance, differentiate the b equation and use the a equation for c dot sub a. This gives c double dot sub b equals minus capital omega squared over four, times c sub b.', 'That is the oscillator equation of Lesson M4.2, solved by sines and cosines of capital omega t over two.', 'c sub b starts at zero, which removes the cosine. With c sub a equal to one at the start, the b equation gives a starting slope of minus i capital omega over two, so A is minus i.', 'So the probability of b is sine squared of capital omega t over two. In words: the push carries the system fully into b and back, over and over.'],
        hold: 1.5
      },
      {
        show: {
          type: 'sim', title: 'Rabi’s formula, first order, and the full equations', sim: 'q6cDrive',
          config: { Omega: 0.02, detuning: 0, span: 4 * PI, first: true, diff: false, reveal: true, t: 0, anim: [{ at: 0, to: { t: 4 * PI }, dur: 15, delay: 1.0 }, { at: 2, set: { Omega: 0.25, diff: true, first: false, t: 0 }, to: { t: 4 * PI }, dur: 8, delay: 0.4 }] },
          rect: { x: 110, y: 125, w: 1060, h: 545 }
        },
        say: ['Here is the probability of b on resonance. Gold is the formula just found. Purple is a computer solving the full equations, with no approximation.', 'With a Rabi frequency of two percent of omega naught, the two lie on top of each other. Teal, first order, agrees early, then climbs past one.', 'Raise the Rabi frequency to a quarter of omega naught: the full answer gains fast wiggles, and the lower panel shows Rabi’s formula off by several percent.', 'So the rotating-wave approximation needs a drive weak compared with the gap. For light on an atom the ratio is a millionth or less.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'With detuning: Rabi’s formula',
          lines: [
            { tex: 'P_b(t) = \\frac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\,\\sin^2\\!\\Big(\\frac{\\sqrt{\\Omega^2 + \\Delta^2}}{2}\\,t\\Big)', at: 1, box: true, size: 40 },
            { tex: '\\text{ceiling } \\frac{\\Omega^2}{\\Omega^2 + \\Delta^2} < 1, \\qquad \\text{rate } \\sqrt{\\Omega^2 + \\Delta^2} > \\Omega', note: 'detuning lowers the swing and speeds it up', at: 2 },
            { tex: '\\Delta = 0: \\quad P_b = \\sin^2\\tfrac{\\Omega t}{2}', note: 'the resonant result', at: 3 },
            { tex: '\\Omega \\ll |\\Delta|: \\quad P_b \\approx \\Omega^2\\,\\frac{\\sin^2(\\Delta t/2)}{\\Delta^2}', note: 'first order again', at: 4 }
          ]
        },
        say: ['With detuning, the same method works, using the characteristic equation of Lesson M4.3. Worked example two carries out every step.', 'The result is Rabi’s formula. The probability oscillates at the generalized Rabi frequency, the square root of capital omega squared plus delta squared.', 'Detuning does two things: it lowers the ceiling below one, and it speeds up the oscillation.', 'With zero detuning, the formula becomes sine squared of capital omega t over two, as before.', 'Far from resonance the square root is nearly the size of delta, and the formula becomes the first-order result, reliable there since little happens.'],
        hold: 1
      },
      {
        section: 'The Bloch sphere',
        show: {
          type: 'sim', title: 'Rabi oscillations on the Bloch sphere: $a$ is up, $b$ is down', sim: 'twolevel',
          config: { mode: 'rabi', theta: 0, phi: 0, rabi: 1, detuning: 0, trail: true, yaw: -0.6, pitch: 0.3 },
          cues: { 5: { theta: 0, phi: 0, detuning: 1.5 } }
        },
        say: ['On the Bloch sphere of Lesson 3.11, the north pole is a, the south pole is b, and the arrow’s height sets the probabilities.', 'In a frame turning with the drive, the rotating-wave equations become those of a spin in a fixed field, as in Lesson 4.13. Problem nine shows how.', 'That effective field, in gold, has components capital omega across and delta up.', 'On resonance the field lies in the equator, and the state swings from pole to pole. A pi pulse, lasting pi over capital omega, ends at the south pole.', 'Half as long, a pi over two pulse ends at the equator: an equal mix of a and b.', 'Now detune by one and a half times capital omega, and start again. The field tilts up, and the state circles a cone that never reaches b.'],
        ask: { q: 'You detune the drive by exactly the Rabi frequency, $\\Delta = \\Omega$. What is the largest probability of finding the system in $b$?', choices: ['$1$', '$\\tfrac12$', '$\\tfrac14$', '$1/\\sqrt2$'], answer: 1, explain: '$P_{\\max} = \\Omega^2/(\\Omega^2 + \\Delta^2) = \\tfrac12$. On the Bloch sphere the effective field points $45^\\circ$ above the equator, so the state circles from the north pole down to the equator and back, never past it.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The amplitudes obey $i\\hbar\\,\\dot c_b = H\'_{ba}\\,e^{i\\omega_0t}c_a$ and its partner. First order puts $c_a = 1$ and integrates once.',
            'Near resonance one term dominates. Keeping only it, the rotating-wave approximation, makes the problem exactly solvable.',
            'Rabi’s formula: $P_b = \\frac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\sin^2\\big(\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t\\big)$. On resonance a π pulse swaps $a$ and $b$; on the Bloch sphere the state precesses about an effective field.',
            'Each approximation has a limit: first order needs $P_b \\ll 1$, the rotating-wave approximation needs $\\Omega \\ll \\omega_0$, and both ignore other levels and decay.'
          ]
        },
        say: ['To recap.', 'Each amplitude is driven by the other. First order puts c sub a equal to one and integrates once.', 'Near resonance one term dominates, and keeping only it makes the problem exactly solvable.', 'That gives Rabi’s formula. On resonance a pi pulse swaps the two states; on the Bloch sphere the state precesses about an effective field.', 'Each approximation has a limit, and both ignore decay. Next, a continuum of final states turns oscillation into a steady rate.']
      }
    ],
    explore: [
      {
        sim: 'twolevel', title: 'Rabi oscillations on the Bloch sphere',
        config: { mode: 'rabi', theta: 0, rabi: 0.6, detuning: 0, trail: true },
        intro: 'Choose **Driven (rotating frame)**. The Hamiltonian is then $\\tfrac{\\hbar}{2}(\\Omega_R\\sigma_x + \\Delta\\sigma_z)$, the rotating-wave equations seen from a frame that turns with the drive (Problem 9). The state starts at the north pole, which plays the role of $a$; the south pole is $b$. The gold arrow is the effective field. Time is in units in which the slider values are angular frequencies. Drag the sphere to turn the view.',
        tasks: [
          'With $\\Delta = 0$ and $\\Omega_R = 0.6$, predict when the state first reaches the south pole. Press **Reset** to start again from the north pole with the clock at zero, then check with the **time** readout.',
          'Set $\\Delta = \\Omega_R$ and replay from the pole. Predict the lowest point the state reaches and the largest value of $1 - P(\\text{up along } z)$. Check with the probability bars.',
          'Return to $\\Delta = 0$ and pause the state at the equator, where $P(\\text{up along } z) = 0.5$. Switch **Measure along** to $y$ and read $P(\\text{up along axis})$. Why is it close to 0 or 1 when the $z$ probabilities are equal?',
          'Set $\\Delta = 3$ with $\\Omega_R = 0.6$. Before playing, predict the size of the circle and how fast the state goes around. What does this say about driving far from resonance?'
        ]
      },
      {
        sim: 'q6cDrive', title: 'The full equations against the approximations',
        config: { Omega: 0.02, detuning: 0, span: 4 * PI, t: 2 },
        intro: 'The drive is $V\\cos\\omega t$, with Rabi frequency $\\Omega = |V_{ba}|/\\hbar$ and detuning $\\Delta = \\omega - \\omega_0$. **Purple:** the full equations for $c_a$ and $c_b$, solved numerically with no approximation. **Gold:** Rabi’s formula. **Teal:** first order. Time is shown as $\\Omega t$. The lower panel shows how far Rabi’s formula is from the full answer.',
        tasks: [
          'With $\\Omega/\\omega_0 = 0.02$ and $\\Delta = 0$, predict the value of $\\Omega t$ at which first order reaches 1, and where the purple curve first peaks. Run the clock and check with the readouts.',
          'Set $\\Delta/\\Omega = 1$. From Rabi’s formula, predict the largest $P_b$ and the time $\\Omega t$ of the first peak. Check with **largest $P_b$** and by moving the time slider.',
          'Set $\\Delta/\\Omega = 3$. Compare first order with the full equations over the whole window. Why does first order do so much better here than on resonance?',
          'Return to $\\Delta = 0$ and raise $\\Omega/\\omega_0$ in steps from 0.01 to 0.3. Before each step, predict the readout **largest error** (the biggest gap between the full equations and Rabi’s formula) from $\\Omega/4\\omega_0$, then check.',
          'Set $\\Omega/\\omega_0 = 0.25$ and $\\Delta = 0$. The dropped term turns at about $2\\omega_0$. Predict how many wiggles the lower panel shows between $\\Omega t = 0$ and $\\Omega t = \\pi$, then count them.'
        ]
      }
    ],
    examples: [
      {
        title: 'A π pulse that drifts',
        prompt: 'A laser drives a trapped ion’s two-level transition with Rabi frequency $\\Omega = 2\\pi\\times50.0$ kHz. (a) How long is a π pulse? (b) The laser frequency then drifts by $\\Delta = 2\\pi\\times20.0$ kHz, but the pulse length stays the same. What is the probability of ending in $b$? (c) At this detuning, what pulse length gives the most transfer, and how much?',
        steps: [
          '**(a) The π pulse.** On resonance $P_b = \\sin^2(\\Omega t/2)$ first reaches 1 when $\\Omega t = \\pi$. So $t_\\pi = \\dfrac{\\pi}{\\Omega} = \\dfrac{\\pi}{2\\pi\\times5.00\\times10^{4}\\ \\text{s}^{-1}} = 1.00\\times10^{-5}\\ \\text{s} = 10.0\\ \\mu\\text{s}$.',
          '**(b) The generalized frequency.** $\\sqrt{\\Omega^2 + \\Delta^2} = 2\\pi\\sqrt{50.0^2 + 20.0^2}\\ \\text{kHz} = 2\\pi\\times53.85\\ \\text{kHz}$.',
          '**The ceiling.** $\\dfrac{\\Omega^2}{\\Omega^2 + \\Delta^2} = \\dfrac{50.0^2}{50.0^2 + 20.0^2} = \\dfrac{2500}{2900} = 0.862$. The factors of $2\\pi$ cancel in the ratio.',
          '**The angle after 10.0 μs.** $\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t = \\pi\\times5.385\\times10^{4}\\ \\text{s}^{-1}\\times1.00\\times10^{-5}\\ \\text{s} = 1.692$ rad, and $\\sin^2(1.692) = 0.985$.',
          '**The result.** $P_b = 0.862\\times0.985 = 0.850$. A drift of 40 percent of the Rabi frequency costs 15 percent of the transfer.',
          '**(c) The best pulse length.** The sine first reaches 1 when $\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t = \\tfrac{\\pi}{2}$, so $t = \\dfrac{\\pi}{2\\pi\\times5.385\\times10^{4}\\ \\text{s}^{-1}} = 9.28\\ \\mu\\text{s}$.',
          '**The best transfer.** At that moment $\\sin^2 = 1$, so $P_b = 0.862$, the ceiling. No pulse length does better, because the detuning caps the swing.'
        ],
        takeaway: 'Detuning lowers the ceiling $\\Omega^2/(\\Omega^2 + \\Delta^2)$ and speeds up the oscillation. To move population reliably, keep $|\\Delta| \\ll \\Omega$.'
      },
      {
        title: 'Rabi’s formula with detuning, every step',
        prompt: 'Start from the rotating-wave equations $\\dot c_a = -\\tfrac{i\\Omega}{2}e^{i\\Delta t}c_b$ and $\\dot c_b = -\\tfrac{i\\Omega}{2}e^{-i\\Delta t}c_a$, with $c_a(0) = 1$ and $c_b(0) = 0$. Derive Rabi’s formula for $|c_b(t)|^2$.',
        steps: [
          '**Write $c_a$ in terms of $c_b$.** Solve the second equation for $c_a$: $c_a = \\dfrac{\\dot c_b}{-\\tfrac{i\\Omega}{2}e^{-i\\Delta t}} = \\dfrac{2i}{\\Omega}\\,e^{i\\Delta t}\\,\\dot c_b$, using $-1/i = i$.',
          '**Differentiate the second equation.** By the product rule, $\\ddot c_b = -\\tfrac{i\\Omega}{2}\\big(-i\\Delta\\,e^{-i\\Delta t}c_a + e^{-i\\Delta t}\\dot c_a\\big)$.',
          '**Replace $c_a$ and $\\dot c_a$.** In the first term, $e^{-i\\Delta t}c_a = \\tfrac{2i}{\\Omega}\\dot c_b$, which gives $-\\tfrac{i\\Omega}{2}(-i\\Delta)\\tfrac{2i}{\\Omega}\\dot c_b = -i\\Delta\\,\\dot c_b$. In the second, the first equation gives $e^{-i\\Delta t}\\dot c_a = -\\tfrac{i\\Omega}{2}c_b$, which gives $\\big(-\\tfrac{i\\Omega}{2}\\big)^2c_b = -\\tfrac{\\Omega^2}{4}c_b$.',
          '**One equation for $c_b$.** $\\ddot c_b + i\\Delta\\,\\dot c_b + \\tfrac{\\Omega^2}{4}c_b = 0$. Its coefficients are constants, so try $c_b = e^{\\lambda t}$, as in Lesson M4.3.',
          '**The characteristic equation.** $\\lambda^2 + i\\Delta\\lambda + \\tfrac{\\Omega^2}{4} = 0$. The quadratic formula gives $\\lambda = \\dfrac{-i\\Delta \\pm \\sqrt{-\\Delta^2 - \\Omega^2}}{2} = -\\dfrac{i\\Delta}{2} \\pm \\dfrac{iW}{2}$, with $W = \\sqrt{\\Omega^2 + \\Delta^2}$.',
          '**Use the starting value.** $c_b = e^{-i\\Delta t/2}\\big(Ae^{iWt/2} + Be^{-iWt/2}\\big)$, and $c_b(0) = A + B = 0$ gives $B = -A$. Then $c_b = A\\,e^{-i\\Delta t/2}\\big(e^{iWt/2} - e^{-iWt/2}\\big) = 2iA\\,e^{-i\\Delta t/2}\\sin\\tfrac{Wt}{2}$.',
          '**Use the starting slope.** The second equation at $t = 0$ gives $\\dot c_b(0) = -\\tfrac{i\\Omega}{2}$. Differentiating our $c_b$ at $t = 0$ gives $2iA\\cdot\\tfrac{W}{2} = iAW$. So $A = -\\dfrac{\\Omega}{2W}$.',
          '**The result.** $c_b = -\\dfrac{i\\Omega}{W}\\,e^{-i\\Delta t/2}\\sin\\tfrac{Wt}{2}$, so $|c_b|^2 = \\dfrac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\sin^2\\!\\Big(\\dfrac{\\sqrt{\\Omega^2 + \\Delta^2}}{2}\\,t\\Big)$. **Check:** for small $t$ this is $\\Omega^2t^2/4$, the first-order result on resonance.'
        ],
        takeaway: 'Eliminate one amplitude to get a single second-order equation with constant coefficients, solve it with $e^{\\lambda t}$, and fix the two constants with a starting value and a starting slope.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A π pulse', prompt: 'A resonant drive has Rabi frequency $\\Omega = 2\\pi\\times2.00$ MHz. How long is a π pulse, in nanoseconds?', answer: 250, tol: 0.01, units: 'ns', hints: ['On resonance $P_b = \\sin^2(\\Omega t/2)$. When does it first equal 1?'], solution: 'On resonance $P_b = \\sin^2(\\Omega t/2)$ first reaches 1 at $\\Omega t = \\pi$, so $t_\\pi = \\dfrac{\\pi}{\\Omega} = \\dfrac{\\pi}{2\\pi\\times2.00\\times10^{6}\\ \\text{s}^{-1}} = 2.50\\times10^{-7}\\ \\text{s} = 250$ ns. A π/2 pulse would take 125 ns.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'The ceiling', prompt: 'A microwave drive has Rabi frequency $\\Omega = 2\\pi\\times40$ kHz and is detuned by $\\Delta = 2\\pi\\times30$ kHz. What is the largest probability of finding the system in $b$, starting from $a$?', answer: 0.64, tolAbs: 0.005, hints: ['The ceiling of Rabi’s formula is $\\Omega^2/(\\Omega^2 + \\Delta^2)$.', 'The factors of $2\\pi$ cancel in the ratio.'], solution: '$P_{\\max} = \\dfrac{\\Omega^2}{\\Omega^2 + \\Delta^2} = \\dfrac{40^2}{40^2 + 30^2} = \\dfrac{1600}{2500} = 0.64$. The oscillation also runs faster than on resonance, at $\\sqrt{\\Omega^2 + \\Delta^2} = 2\\pi\\times50$ kHz.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Detuning', prompt: 'A two-level system is driven with detuning $\\Delta = 2\\Omega$. What is the largest probability of finding it in the upper state?', choices: ['$1$', '$\\tfrac12$', '$\\tfrac15$', '$\\tfrac14$'], answer: 2, why: ['Complete transfer needs $\\Delta = 0$.', 'That is the ceiling for $\\Delta = \\Omega$.', 'Right: $\\Omega^2/(\\Omega^2 + 4\\Omega^2) = \\tfrac15$.', 'That is $\\Omega^2/\\Delta^2$, the estimate for detuning far larger than $\\Omega$. Here the detuning is only twice $\\Omega$, so keep the $\\Omega^2$ in the denominator.'], hints: ['The ceiling of the oscillation is $\\Omega^2/(\\Omega^2 + \\Delta^2)$.'], solution: '$P_{\\max} = \\dfrac{\\Omega^2}{\\Omega^2 + \\Delta^2} = \\dfrac{\\Omega^2}{\\Omega^2 + 4\\Omega^2} = \\dfrac15$. The oscillation also runs faster than on resonance, at $\\sqrt{\\Omega^2 + \\Delta^2} = \\sqrt5\\,\\Omega \\approx 2.24\\,\\Omega$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'From a field to a pulse', prompt: 'Two levels of an atom have the matrix element $\\mel{\\psi_b}{z}{\\psi_a} = 0.100$ nm. A resonant light wave has electric field $E_0\\cos\\omega t$ along $z$, with $E_0 = 1.00\\times10^{3}$ V/m, so the electron (charge $-e$) feels $H\' = eE_0\\,z\\cos\\omega t$. How long is a π pulse, in nanoseconds? Use $e = 1.602\\times10^{-19}$ C and $\\hbar = 1.055\\times10^{-34}$ J·s.', answer: 20.69, tol: 0.01, units: 'ns', hints: ['Here $V = eE_0z$, so $V_{ba} = eE_0\\mel{\\psi_b}{z}{\\psi_a}$ and $\\Omega = |V_{ba}|/\\hbar$.', 'Then $t_\\pi = \\pi/\\Omega$.'], solution: 'The matrix element of the push is $V_{ba} = eE_0\\mel{\\psi_b}{z}{\\psi_a} = (1.602\\times10^{-19}\\ \\text{C})(1.00\\times10^{3}\\ \\text{V/m})(1.00\\times10^{-10}\\ \\text{m}) = 1.602\\times10^{-26}$ J. So $\\Omega = V_{ba}/\\hbar = 1.519\\times10^{8}\\ \\text{s}^{-1}$, and $t_\\pi = \\pi/\\Omega = 2.07\\times10^{-8}$ s $= 20.7$ ns. Check the rotating-wave approximation: optical frequencies are near $\\omega_0 \\sim 3\\times10^{15}\\ \\text{s}^{-1}$, so $\\Omega/\\omega_0 \\sim 5\\times10^{-8}$, and the approximation is excellent.' },
      { id: 'p5', level: 2, type: 'expr', tag: 'Timing', prompt: 'Starting in $a$ with detuning $\\Delta$, at what time is the probability of $b$ first at its largest? Enter it in terms of `Omega` and `Delta`.', answer: 'pi/sqrt(Omega^2 + Delta^2)', vars: { Omega: [0.2, 3], Delta: [0, 3] }, placeholder: 'pi/...', hints: ['$P_b \\propto \\sin^2\\big(\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t\\big)$. When does the sine first reach 1?'], solution: 'The sine first reaches 1 when $\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t = \\pi/2$, so $t = \\dfrac{\\pi}{\\sqrt{\\Omega^2 + \\Delta^2}}$. On resonance this is the π-pulse time $\\pi/\\Omega$. Detuning makes the peak come sooner, and lower.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'First order', prompt: 'On resonance, first order gives $P_b \\approx (\\Omega t/2)^2$, while the exact answer is $\\sin^2(\\Omega t/2)$. At what value of $\\Omega t$ does first order overestimate the exact probability by 10 percent?', answer: 1.064, tol: 0.01, hints: ['Solve $\\dfrac{(x/2)^2}{\\sin^2(x/2)} = 1.1$ for $x = \\Omega t$.', 'With $y = x/2$, you need $y/\\sin y = \\sqrt{1.1}$. For small $y$, $y/\\sin y \\approx 1 + y^2/6$: use that for a first guess, then refine.'], solution: 'Let $y = \\Omega t/2$. The ratio is $(y/\\sin y)^2 = 1.1$, so $y/\\sin y = \\sqrt{1.1} = 1.0488$. The approximation $1 + y^2/6 = 1.0488$ gives $y \\approx 0.541$. Refining numerically gives $y = 0.532$, so $\\Omega t = 1.064$. At that moment $P_b = \\sin^2(0.532) = 0.26$. First order is good to 10 percent only while the transition probability is below about a quarter.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Two approximations', prompt: 'Which statements are true for a two-level system driven by $V\\cos\\omega t$? Select all that apply.', choices: ['The rotating-wave approximation requires $P_b \\ll 1$.', 'The rotating-wave approximation requires $\\Omega \\ll \\omega_0$ and $|\\Delta| \\ll \\omega_0$.', 'First order gives a probability that can exceed 1 if it is used too long on resonance.', 'Far from resonance, the population of $b$ oscillates with a small amplitude, about $\\Omega^2/\\Delta^2$.'], answer: [1, 2, 3], hints: ['Separate the two approximations: one drops a term, the other assumes $c_a \\approx 1$.'], solution: '(1) False: the rotating-wave approximation drops the rapidly rotating term and then solves the two-level problem exactly, at any $P_b$. (2) True: the dropped term is small when the drive is near resonance and weak compared with $\\omega_0$. (3) True: on resonance first order gives $(\\Omega t/2)^2$, which grows without limit. (4) True: $\\Omega^2/(\\Omega^2 + \\Delta^2) \\approx \\Omega^2/\\Delta^2$ when $|\\Delta| \\gg \\Omega$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A π pulse off resonance', prompt: 'A pulse of fixed length $\\pi/\\Omega$, a π pulse on resonance, is applied with the drive detuned by $\\Delta$. As $|\\Delta|$ grows from zero, the transfer to $b$ falls. At what smallest value of $|\\Delta|/\\Omega$ does the pulse transfer nothing at all?', answer: 1.732, tol: 0.01, hints: ['In Rabi’s formula the ceiling $\\Omega^2/(\\Omega^2 + \\Delta^2)$ is never zero, so the sine must be.', 'With $t = \\pi/\\Omega$, the sine is zero when $\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\cdot\\dfrac{\\pi}{\\Omega}$ is a whole multiple of $\\pi$. On resonance this angle is $\\pi/2$, and it grows with $|\\Delta|$.'], solution: 'At $t = \\pi/\\Omega$, Rabi’s formula gives $P_b = \\dfrac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\sin^2\\!\\Big(\\dfrac{\\pi}{2}\\,\\dfrac{\\sqrt{\\Omega^2 + \\Delta^2}}{\\Omega}\\Big)$. The ceiling is never zero, so $P_b = 0$ needs the sine to vanish. The angle starts at $\\pi/2$ on resonance and grows with $|\\Delta|$, so the first zero comes when it reaches $\\pi$: $\\sqrt{\\Omega^2 + \\Delta^2} = 2\\Omega$. Then $\\Delta^2 = 3\\Omega^2$, and $|\\Delta| = \\sqrt3\\,\\Omega = 1.732\\,\\Omega$. On the Bloch sphere the state goes exactly once around its tilted cone and is back at the north pole when the pulse ends. So a π pulse excites a band of drive frequencies $2\\sqrt3\\,\\Omega$ wide between its first zeros: a stronger, shorter pulse reaches a wider band.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The rotating frame', prompt: 'Define new amplitudes $\\tilde c_a = e^{-i\\Delta t/2}c_a$ and $\\tilde c_b = e^{i\\Delta t/2}c_b$. (a) Show that the rotating-wave equations $\\dot c_a = -\\tfrac{i\\Omega}{2}e^{i\\Delta t}c_b$ and $\\dot c_b = -\\tfrac{i\\Omega}{2}e^{-i\\Delta t}c_a$ become $i\\dot{\\tilde c}_a = \\tfrac{\\Delta}{2}\\tilde c_a + \\tfrac{\\Omega}{2}\\tilde c_b$ and $i\\dot{\\tilde c}_b = \\tfrac{\\Omega}{2}\\tilde c_a - \\tfrac{\\Delta}{2}\\tilde c_b$. (b) Explain why $|\\tilde c_b|^2 = |c_b|^2$. (c) These are the equations of a spin in a fixed field. Which field, and at what rate does the state precess?', hints: ['Write $c_a = e^{i\\Delta t/2}\\tilde c_a$ and use the product rule on $\\dot c_a$.', 'After substituting, divide by the common factor $e^{i\\Delta t/2}$. Treat $c_b$ the same way.', 'Compare with the spin Hamiltonian $\\tfrac{\\hbar}{2}\\vb\\Omega\\cdot\\boldsymbol\\sigma$ of Lesson 4.13.'], solution: '(a) Write $c_a = e^{i\\Delta t/2}\\tilde c_a$ and $c_b = e^{-i\\Delta t/2}\\tilde c_b$. The product rule gives $\\dot c_a = e^{i\\Delta t/2}\\big(\\tfrac{i\\Delta}{2}\\tilde c_a + \\dot{\\tilde c}_a\\big)$. The right side of the first equation is $-\\tfrac{i\\Omega}{2}e^{i\\Delta t}e^{-i\\Delta t/2}\\tilde c_b = -\\tfrac{i\\Omega}{2}e^{i\\Delta t/2}\\tilde c_b$. Divide both sides by $e^{i\\Delta t/2}$: $\\tfrac{i\\Delta}{2}\\tilde c_a + \\dot{\\tilde c}_a = -\\tfrac{i\\Omega}{2}\\tilde c_b$. Multiply by $i$ and rearrange: $i\\dot{\\tilde c}_a = \\tfrac{\\Delta}{2}\\tilde c_a + \\tfrac{\\Omega}{2}\\tilde c_b$. In the same way, $\\dot c_b = e^{-i\\Delta t/2}\\big(-\\tfrac{i\\Delta}{2}\\tilde c_b + \\dot{\\tilde c}_b\\big)$ and the right side is $-\\tfrac{i\\Omega}{2}e^{-i\\Delta t/2}\\tilde c_a$, so $-\\tfrac{i\\Delta}{2}\\tilde c_b + \\dot{\\tilde c}_b = -\\tfrac{i\\Omega}{2}\\tilde c_a$, and multiplying by $i$ gives $i\\dot{\\tilde c}_b = \\tfrac{\\Omega}{2}\\tilde c_a - \\tfrac{\\Delta}{2}\\tilde c_b$.\n\n(b) $|\\tilde c_b| = |e^{i\\Delta t/2}|\\,|c_b| = |c_b|$, because a phase factor has size 1. The new amplitudes carry the same probabilities.\n\n(c) Multiplying by $\\hbar$, the equations read $i\\hbar\\,\\dot{\\tilde{\\vb c}} = H_{\\text{eff}}\\tilde{\\vb c}$ with $H_{\\text{eff}} = \\tfrac{\\hbar}{2}\\begin{pmatrix}\\Delta & \\Omega\\\\ \\Omega & -\\Delta\\end{pmatrix} = \\tfrac{\\hbar}{2}(\\Omega\\sigma_x + \\Delta\\sigma_z)$, which does not depend on time. That is a spin in a fixed field $\\vb\\Omega = (\\Omega, 0, \\Delta)$: $\\Omega$ across and $\\Delta$ up, with $a$ at the north pole. Its eigenvalues are $\\pm\\tfrac{\\hbar}{2}W$ with $W = \\sqrt{\\Omega^2 + \\Delta^2}$, so the state precesses about this field at the angular frequency $W$, which is why Rabi’s formula oscillates at $W$.' }
    ],
    keyIdeas: [
      'Expanding $\\Psi = c_a\\psi_ae^{-iE_at/\\hbar} + c_b\\psi_be^{-iE_bt/\\hbar}$ leaves the coefficients to record only the perturbation: $i\\hbar\\,\\dot c_a = H\'_{ab}e^{-i\\omega_0t}c_b$ and $i\\hbar\\,\\dot c_b = H\'_{ba}e^{i\\omega_0t}c_a$, when the diagonal elements vanish.',
      'First order puts $c_a = 1$ and integrates once: $c_b \\approx -\\frac{i}{\\hbar}\\int_0^t H\'_{ba}e^{i\\omega_0t\'}\\dd t\'$. It is valid only while $P_b \\ll 1$.',
      'For a drive $V\\cos\\omega t$ near resonance, one term dominates. Keeping only it, the rotating-wave approximation, needs $\\Omega$ and $|\\Delta|$ much less than $\\omega_0$, and makes the problem exactly solvable.',
      'Rabi’s formula: $P_b = \\frac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\sin^2\\big(\\tfrac12\\sqrt{\\Omega^2 + \\Delta^2}\\,t\\big)$. On resonance a pulse of length $\\pi/\\Omega$ swaps the states, and one of length $\\pi/2\\Omega$ makes an equal mix.',
      'On the Bloch sphere, in a frame turning with the drive, the state precesses about a fixed effective field with components $\\Omega$ across and $\\Delta$ up.'
    ],
    equations: [
      { label: 'Coupled amplitudes', tex: 'i\\hbar\\,\\dot c_a = H\'_{ab}(t)\\,e^{-i\\omega_0t}\\,c_b, \\qquad i\\hbar\\,\\dot c_b = H\'_{ba}(t)\\,e^{i\\omega_0t}\\,c_a' },
      { label: 'First order', tex: 'c_b(t) \\approx -\\frac{i}{\\hbar}\\int_0^t H\'_{ba}(t\')\\,e^{i\\omega_0t\'}\\,\\dd t\'' },
      { label: 'First order, sinusoidal drive', tex: 'P_b(t) \\approx \\Omega^2\\,\\frac{\\sin^2(\\Delta t/2)}{\\Delta^2}, \\qquad \\Omega = \\frac{|V_{ba}|}{\\hbar}, \\quad \\Delta = \\omega - \\omega_0' },
      { label: 'Rabi’s formula', tex: 'P_b(t) = \\frac{\\Omega^2}{\\Omega^2 + \\Delta^2}\\,\\sin^2\\!\\Big(\\frac{\\sqrt{\\Omega^2 + \\Delta^2}}{2}\\,t\\Big)' },
      { label: 'π pulse', tex: 't_\\pi = \\pi/\\Omega' }
    ],
    terms: [
      { term: 'Time-dependent perturbation theory', def: 'A method that finds how a perturbation $H\'(t)$ changes the coefficients $c_n(t)$ of a state expanded in known stationary states, starting from a known initial state.' },
      { term: 'Transition probability', def: 'The probability $|c_b(t)|^2$ that a system which started in $a$ is found in $b$ at time $t$.' },
      { term: 'Rabi frequency', def: 'The coupling $\\Omega = |V_{ba}|/\\hbar$ of a drive $V\\cos\\omega t$ between two levels. On resonance the population oscillates as $\\sin^2(\\Omega t/2)$.' },
      { term: 'Detuning', def: 'The difference $\\Delta = \\omega - \\omega_0$ between the drive frequency and the natural frequency of the transition.' },
      { term: 'Rotating-wave approximation', def: 'Keeping only the slowly turning term, at $\\omega_0 - \\omega$, in the equations of a driven two-level system. Accurate when $\\Omega$ and $|\\Delta|$ are much less than $\\omega_0$.' },
      { term: 'Rabi oscillation', def: 'The periodic exchange of population between two driven levels, at the generalized frequency $\\sqrt{\\Omega^2 + \\Delta^2}$.' },
      { term: 'π pulse', def: 'A resonant drive of duration $\\pi/\\Omega$ that carries a two-level system completely from one state to the other: half a turn on the Bloch sphere.' }
    ],
    further: [
      'Rabi’s formula first appeared in his 1937 paper on spins in a rotating magnetic field. For a spin, a field that truly rotates contains only the slowly turning term, so there the formula is exact with no rotating-wave approximation.',
      'The fast term, dropped here, also shifts the resonance slightly upward, to about $\\omega_0 + \\Omega^2/4\\omega_0$. This is the Bloch–Siegert shift, important only when the drive is strong.',
      'The next lesson, 6.12, replaces the single upper state by a continuum, and the oscillation becomes a steady decay.'
    ]
  });
  // =====================================================================================
  // 6.12  Emission, absorption, and the golden rule
  // =====================================================================================
  QM.lesson({
    id: 'q6l12',
    title: 'Emission, absorption, and the golden rule',
    hook: 'Transitions into a continuum happen at a steady rate, set by a matrix element and a count of final states.',
    objectives: [
      'Explain why the first-order line shape $\\sin^2(\\Delta t/2)/(\\Delta/2)^2$ grows taller and narrower, and why its area grows in proportion to $t$.',
      'Derive Fermi’s golden rule $\\Gamma = \\frac{2\\pi}{\\hbar}|V_{fi}|^2\\rho(E_f)$ for transitions into a continuum, and state what it assumes.',
      'Describe absorption, stimulated emission, and spontaneous emission, and compute a lifetime and a natural linewidth.',
      'Derive the rule for $m$ from the $\\phi$ integral, and use $\\Delta l = \\pm1$, $\\Delta m = 0, \\pm1$ to decide which transitions are allowed.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.12', title: 'Emission, absorption, and the golden rule', sub: 'How a continuum of final states turns oscillation into a steady rate' },
        say: ['A driven two-level system oscillates, as the last lesson showed. A real excited atom behaves differently: it decays, and stays decayed.', 'The difference is the light. The atom has one lower state, but its photon can leave in a whole continuum of directions and frequencies.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One final state: a peak that grows and narrows', 'The peak becomes a delta function', 'Many final states: Fermi’s golden rule, and a test', 'Atoms and light: absorption and two kinds of emission', 'Which transitions are allowed: selection rules'] },
        say: ['Here is the plan.', 'First, one final state, whose probability forms a peak in the energy mismatch.', 'At long times that peak becomes a delta function.', 'Summing over many final states then gives a steady rate, Fermi’s golden rule, which we test exactly.', 'Then atoms and light: absorption, stimulated emission, and spontaneous emission.', 'Finally, which transitions can happen at all.'],
        hold: 1
      },
      {
        section: 'One final state',
        show: {
          type: 'eq', title: 'One final state, to first order', size: 'sm',
          lines: [
            { tex: 'c_f(t) \\approx -\\frac{i}{\\hbar}\\int_0^t H\'_{fi}(t\')\\,e^{i\\omega_{fi}t\'}\\,\\dd t\', \\qquad \\omega_{fi} = \\frac{E_f - E_i}{\\hbar}', note: 'first order, from Lesson 6.11', at: 0 },
            { tex: 'H\' = V \\text{ for } t > 0: \\quad c_f(t) \\approx -\\frac{V_{fi}}{\\hbar}\\,\\frac{e^{i\\omega_{fi}t} - 1}{\\omega_{fi}}', note: 'a constant push from $t = 0$; $V_{fi} = \\mel{f}{V}{i}$', at: 1 },
            { tex: 'P_f(t) = \\frac{|V_{fi}|^2}{\\hbar^2}\\,\\frac{\\sin^2(\\omega_{fi}t/2)}{(\\omega_{fi}/2)^2}', note: '$|e^{ix} - 1|^2 = 4\\sin^2\\tfrac{x}{2}$, as before', at: 2, box: true },
            { tex: 'f(\\Delta, t) = \\frac{\\sin^2(\\Delta t/2)}{(\\Delta/2)^2}', note: 'the line shape; $\\Delta$ is the energy mismatch over $\\hbar$', at: 3 },
            { tex: 'H\' = V\\cos\\omega t: \\quad P_f = \\frac{|V_{fi}|^2}{4\\hbar^2}\\,f(\\omega_{fi} - \\omega,\\, t)', note: 'the oscillating push of Lesson 6.11', at: 4 }
          ]
        },
        say: ['Recall first order from the last lesson, for a system that starts in state i and may end in state f. Omega f i is their energy difference over h-bar.', 'Take the simplest push: a constant V, switched on at time zero. The integral is the one done before.', 'Its squared size follows as before: the squared size of e to the i x, minus one, is four sine squared of x over two.', 'Everything depends on the energy mismatch through one function, f of delta and t, the line shape. Delta is the mismatch divided by h-bar.', 'An oscillating push gives the same shape, with the mismatch measured from the photon energy, and V replaced by V over two.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'The line shape as time runs',
          draw(g, s) {
            const c = g.c, SIG = 0.8;
            // the clock: t = 3 during cue 0; it runs to 8 during cue 1; at cue 2 it restarts from 0 and runs to 8 again
            let t = 3;
            if (s.cue >= 2) t = Math.max(0.3, 8 * g.U.easeInOut((since(s, 2) - 0.8) / 8));
            else if (s.cue >= 1) t = 3 + 5 * g.U.easeInOut((since(s, 1) - 0.3) / 6);
            const a0 = g.alpha(s, 0, 0.6), aB = g.alpha(s, 2, 0.8), a3 = g.alpha(s, 3);
            // top: the line shape against the mismatch, on fixed axes so its growth shows
            const Ft = g.frame(170, 168, 940, 232, [-8, 8], [0, 70]);
            g.grid(Ft, { yticks: [0, 20, 40, 60], xticks: [-8, -6, -4, -2, 0, 2, 4, 6, 8], font: 16, alpha: a0 });
            g.text('line shape at time t', Ft.x, Ft.y - 26, { font: 'heading', size: 20, color: c.fg2, alpha: a0 });
            g.text('mismatch Δ', Ft.x + Ft.w / 2, Ft.y + Ft.h + 42, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            if (aB > 0) {
              g.fn(Ft, d => 22 * Math.exp(-d * d / (2 * SIG * SIG)), { color: c.sky, width: 1.8, fill: true, fillAlpha: 0.25, alpha: aB });
              g.text('a band of final states', Ft.X(1.25), Ft.Y(20), { size: 18, color: c.sky, alpha: aB });
            }
            const f = d => (Math.abs(d * t) < 1e-6 ? t * t : Math.pow(Math.sin(d * t / 2) / (d / 2), 2));
            g.fn(Ft, f, { color: c.purple, width: 3, fill: true, fillAlpha: 0.2, n: 1400, alpha: a0 });
            const z = TAU / t;
            if (z < 7.9) { g.dot(Ft.X(-z), Ft.Y(0), { r: 6.5, color: c.gold, alpha: a0 }); g.dot(Ft.X(z), Ft.Y(0), { r: 6.5, color: c.gold, alpha: a0 }); }
            g.text('t = ' + t.toFixed(1) + '    height t² = ' + (t * t).toFixed(1) + '    first zeros ±2π/t = ±' + z.toFixed(2), Ft.x + Ft.w, Ft.y - 26, { font: 'mono', size: 16, color: c.fg2, align: 'right', alpha: a0 });
            // bottom, from cue 2: the total probability into the band, P(t) = ∫ band × line shape dΔ (closed form)
            if (aB > 0) {
              const Fb = g.frame(170, 492, 940, 128, [0, 8], [0, 24]);
              g.grid(Fb, { yticks: [0, 10, 20], xticks: [0, 2, 4, 6, 8], font: 16, alpha: aB });
              g.text('total probability into the band', Fb.x, Fb.y - 22, { font: 'heading', size: 20, color: c.fg2, alpha: aB });
              g.text('time t', Fb.x + Fb.w, Fb.y + Fb.h + 36, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: aB });
              g.fn(Fb, x => x * x, { color: c.fg3, width: 1.6, alpha: aB });
              g.text('t²', Fb.X(4.25) - 12, Fb.Y(18), { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: aB });
              const slope = Math.sqrt(TAU) / SIG, off = 2 / (SIG * SIG);
              const n = 240, xs = [], ys = [];
              for (let i = 0; i <= n; i++) { const x = t * i / n; xs.push(x); ys.push(bandP(x, SIG)); }
              g.path(Fb, xs, ys, { color: c.purple, width: 4, alpha: aB });
              // the straight line the total settles onto, drawn thin on top so it stays visible where the two coincide
              g.fn(Fb, x => slope * x - off, { color: c.teal, width: 1.8, from: off / slope, alpha: aB });
              g.text('straight line: a steady rate', Fb.X(6.1), Fb.Y(slope * 6.1 - off) + 22, { size: 18, color: c.teal, alpha: a3 });
              g.dot(Fb.X(t), Fb.Y(bandP(t, SIG)), { r: 6.5, color: c.purple, alpha: aB });
            }
          }
        },
        say: ['Here is the line shape at one moment, in purple: a single peak where the mismatch is zero.', 'Let time run. The peak grows like t squared and narrows like one over t: its first zeros, the gold dots, sit at plus and minus two pi over t.', 'Now let the final states form a band, shaded blue, and run the clock again. The lower panel adds up all their probabilities: first like t squared, then along a straight line.', 'A straight line is a steady rate. In words: at long times the push reaches only final states with nearly the starting energy.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The peak becomes a delta function',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty}\\frac{\\sin^2(\\Delta t/2)}{(\\Delta/2)^2}\\,\\dd\\Delta = \\int_{-\\infty}^{\\infty}\\frac{\\sin^2 u}{u^2/t^2}\\,\\frac{2\\,\\dd u}{t}', note: 'substitute $u = \\Delta t/2$, so $\\dd\\Delta = 2\\,\\dd u/t$', at: 0, size: 32 },
            { tex: '= 2t\\int_{-\\infty}^{\\infty}\\frac{\\sin^2 u}{u^2}\\,\\dd u = 2\\pi t', note: 'a standard integral, equal to $\\pi$ (Problem 9)', at: 1 },
            { tex: '\\delta(x) = \\lim\\big(\\text{spikes of area } 1 \\text{, ever narrower}\\big)', note: 'Lesson M5.4', at: 2 },
            { tex: 'f(\\Delta, t) \\;\\longrightarrow\\; 2\\pi t\\;\\delta(\\Delta) \\qquad \\text{for large } t', at: 3, box: true }
          ]
        },
        say: ['Find the area under the peak. Substitute u equals delta t over two. Then d delta is two d u over t, and the bottom becomes u squared over t squared.', 'The factors of t combine into two t, times a standard integral, sine squared u over u squared, which equals pi. Problem nine shows why. So the area is two pi t.', 'Recall from Lesson M5.4 that a delta function is the limit of spikes of area one that grow ever taller and narrower.', 'Our peak does the same, with area two pi t. So at long times it acts like two pi t times a delta function of the mismatch.'],
        hold: 1
      },
      {
        section: 'The golden rule',
        show: {
          type: 'eq', title: 'Many final states: Fermi’s golden rule', size: 'sm',
          lines: [
            { tex: 'P(t) = \\sum_f P_f(t) \\;\\approx\\; \\int \\rho(E_f)\\,P_f(t)\\,\\dd E_f', note: '$\\rho(E)\\,\\dd E$: the number of final states between $E$ and $E + \\dd E$', at: 1 },
            { tex: '= \\int \\rho(E_f)\\,\\frac{|V_{fi}|^2}{\\hbar^2}\\,f(\\omega_{fi}, t)\\;\\hbar\\,\\dd\\omega_{fi}', note: '$E_f = E_i + \\hbar\\omega_{fi}$, so $\\dd E_f = \\hbar\\,\\dd\\omega_{fi}$', at: 2 },
            { tex: '\\approx \\rho(E_i)\\,\\frac{|V_{fi}|^2}{\\hbar}\\,2\\pi t', note: 'the delta function sets $E_f = E_i$', at: 3 },
            { tex: '\\Gamma = \\frac{\\dd P}{\\dd t} = \\frac{2\\pi}{\\hbar}\\,|V_{fi}|^2\\,\\rho(E_f)', note: 'Fermi’s golden rule, with $E_f = E_i$', at: 4, box: true, size: 40 }
          ]
        },
        say: ['Now suppose the final states crowd so close together that they form a continuum.', 'The total probability of leaving is the sum over all of them. With rho of E final states per unit energy, the sum becomes an integral.', 'Change variables to omega f i. Since E f is E i plus h-bar omega f i, d E f is h-bar d omega f i.', 'At long times the line shape is two pi t times a delta function. If rho and the matrix element hardly change across the peak, the delta picks out the starting energy.', 'So the probability grows in proportion to time, at a rate gamma: two pi over h-bar, times the squared matrix element, times the density of final states. This is Fermi’s golden rule.', 'In words: a continuum of final states turns the oscillation of the last lesson into a steady rate of leaving.'],
        hold: 1.5,
        ask: { q: 'The density of final states doubles, and the matrix element stays the same. What happens to the lifetime $\\tau = 1/\\Gamma$?', choices: ['It halves', 'It doubles', 'It stays the same', 'It falls to a quarter'], answer: 0, explain: 'The rate $\\Gamma = \\frac{2\\pi}{\\hbar}|V_{fi}|^2\\rho$ is proportional to $\\rho$, so it doubles, and the lifetime $1/\\Gamma$ halves. More places to go means a faster exit.' }
      },
      {
        show: {
          type: 'sim', title: 'An exact test of the golden rule', sim: 'q6cDecay',
          config: { N: 401, spacing: 0.15, tmax: 10, t: 0, reveal: true, anim: [{ at: 1, to: { t: 10 }, dur: 16, delay: 0.5 }, { at: 4, set: { spacing: 1.2, t: 0 }, to: { t: 10 }, dur: 9, delay: 0.3 }, { at: 5, set: { N: 1, t: 0 }, to: { t: 10 }, dur: 7, delay: 0.3 }] },
          rect: { x: 100, y: 120, w: 1080, h: 550 }
        },
        say: ['Is the golden rule right beyond first order? Here is an exact test: one level coupled to four hundred evenly spaced levels, solved by computer.', 'On the right, in purple, is the probability of still being in the starting level.', 'If whatever remains leaves at the steady rate gamma, that probability falls as e to the minus gamma t, as in Lesson M4.1. That is the teal curve, and it agrees long after first order has failed.', 'On the left, the probability that leaves collects in levels near the starting energy, in a peak of width h-bar gamma: the natural width of a spectral line.', 'Now space the levels eight times wider. The decay starts the same way, but at a time two pi h-bar over the spacing, probability flows back. So a ladder acts like a continuum only until that return time.', 'With a single partner level there is no decay, only the oscillation of the last lesson.'],
        hold: 0.5
      },
      {
        section: 'Atoms and light',
        show: {
          type: 'eq', title: 'Atoms in light',
          lines: [
            { tex: 'H\'(t) = -q\\,\\vb E\\cdot\\vb r = -qE_0\\,z\\cos\\omega t', note: 'a field along $z$, uniform across the atom', at: 1 },
            { tex: '\\wp = q\\,\\mel{b}{\\vb r}{a}', note: 'the transition dipole moment', at: 2 },
            { tex: 'a \\to b: \\ E_b = E_a + \\hbar\\omega, \\qquad b \\to a: \\ E_a = E_b - \\hbar\\omega', note: 'the two exponentials of the cosine', at: 3 },
            { tex: '|V_{ab}| = |V_{ba}^*| = |V_{ba}|', note: 'Hermitian: equal rates up and down', at: 4, box: true }
          ]
        },
        say: ['Now atoms and light.', 'An atom is far smaller than the wavelength of visible light, so the light’s electric field is nearly uniform across it. A charge q in that field has energy minus q E dot r: the electric dipole approximation.', 'Everything then hangs on one matrix element: q times the matrix element of r between the two states, called the transition dipole moment.', 'The two exponentials of the cosine do two jobs. One lifts the atom from a to b, absorbing h-bar omega. The other lowers an atom that starts in b, giving energy to the light.', 'The perturbation is Hermitian, so the two matrix elements have the same size. In the same light, absorption and stimulated emission happen at the same rate.']
      },
      {
        show: {
          type: 'cards', title: 'Three ways to make a transition', cols: 3,
          cards: [
            { k: 'ABSORPTION', head: '$a \\to b$, in light', body: 'Rate proportional to $|\\wp|^2$ and to the light’s energy density at $\\omega_0$. Worked example 1 derives it.', at: 1 },
            { k: 'STIMULATED EMISSION', head: '$b \\to a$, in light', body: 'The same rate, in the same light. The new photon copies the one that triggered it: the principle of the laser.', at: 2 },
            { k: 'SPONTANEOUS EMISSION', head: '$b \\to a$, in the dark', tex: 'A = \\frac{\\omega_0^3\\,|\\wp|^2}{3\\pi\\varepsilon_0\\hbar c^3}', texSize: 26, body: 'Not from this theory: it needs a quantized light field.', at: 3 }
          ]
        },
        say: ['So there are three ways to make a transition.', 'Absorption needs light at the transition frequency. For ordinary light, the spread of frequencies plays the role of the continuum, and the rate is proportional to the dipole moment squared.', 'Stimulated emission goes the other way. The new photon copies the one that triggered it, which is how a laser amplifies light.', 'An excited atom also decays in the dark. Our theory cannot produce this, because with no light there is no perturbation at all.', 'In nineteen sixteen Einstein tied its rate to absorption, by requiring atoms and light to reach thermal equilibrium. Quantizing the light field gives the same rate, the A coefficient, which grows like the cube of the frequency.']
      },
      {
        show: {
          type: 'eq', title: 'Hydrogen’s 2p state',
          lines: [
            { tex: '\\big|\\mel{1s}{z}{2p,\\,m{=}0}\\big| = \\frac{2^{15/2}}{3^5}\\,a_0 = 0.745\\,a_0', note: 'a radial integral and an angular integral; $a_0$ is the Bohr radius', at: 0 },
            { tex: '\\hbar\\omega_0 = 10.2\\ \\text{eV} \\quad\\Longrightarrow\\quad A = 6.26\\times10^{8}\\ \\text{s}^{-1}', at: 1 },
            { tex: '\\tau = 1/A = 1.60\\ \\text{ns}', note: 'measured: 1.60 ns', at: 2, box: true },
            { tex: '\\hbar\\Gamma = \\hbar/\\tau = 0.41\\ \\mu\\text{eV}, \\qquad \\Gamma/2\\pi = 99.6\\ \\text{MHz}', note: 'the natural linewidth', at: 3 }
          ]
        },
        say: ['Try it on hydrogen’s two p state, which decays to one s. Integrating the wave functions of Lesson 4.8 gives a dipole matrix element of about three quarters of a Bohr radius.', 'The photon energy is ten point two electron volts. Put both into the formula for A, and the rate is six point three times ten to the eight per second.', 'So the lifetime is one point six nanoseconds, in agreement with measurements.', 'A finite lifetime also broadens the line, to a natural width of h-bar over tau in energy, about a hundred megahertz in frequency. In words: a short-lived state has a slightly blurred energy.'],
        hold: 1
      },
      {
        section: 'Selection rules',
        show: {
          type: 'eq', title: 'Which transitions are allowed', size: 'sm',
          lines: [
            { tex: 'z = r\\cos\\theta, \\qquad x \\pm iy = r\\sin\\theta\\,e^{\\pm i\\phi}', note: 'spherical coordinates (Lesson M6.2)', at: 1 },
            { tex: '\\mel{n\'l\'m\'}{z}{nlm} \\;\\propto\\; \\int_0^{2\\pi} e^{-im\'\\phi}\\,e^{im\\phi}\\,\\dd\\phi', note: '$Y_l^m \\propto e^{im\\phi}$; the bra brings the conjugate', at: 2 },
            { tex: '\\int_0^{2\\pi} e^{i(m - m\')\\phi}\\,\\dd\\phi = 0 \\;\\text{ unless }\\; m\' = m', note: 'whole turns average to zero', at: 3 },
            { tex: 'x \\pm iy: \\quad m\' = m \\pm 1', note: 'one more factor $e^{\\pm i\\phi}$', at: 4 },
            { tex: '\\Delta l = \\pm 1, \\qquad \\Delta m = 0, \\pm 1', note: 'parity: $\\Delta l$ odd; adding one unit of angular momentum: $|\\Delta l| \\le 1$', at: 5, box: true, size: 36 }
          ]
        },
        say: ['Which transitions can happen at all? Each needs a nonzero dipole matrix element, and many vanish.', 'Write the components of r in spherical coordinates. z is r cosine theta, and x plus or minus i y is r sine theta, times e to the plus or minus i phi.', 'The states depend on phi through e to the i m phi, and the bra brings its conjugate, so for z the phi integral is e to the i, m minus m prime, phi.', 'Over a full turn that integral is zero, unless the exponent is zero. So light polarized along z keeps m the same.', 'The other two components carry one more factor of e to the plus or minus i phi, so they change m by one.', 'For l we give the reasons without the proof: a reflection argument requires an odd change in l, and the addition rules of Lesson 4.14 allow a change of at most one.']
      },
      {
        show: {
          type: 'canvas', title: 'Allowed and forbidden in hydrogen',
          draw(g, s) {
            const c = g.c, X = { 0: 330, 1: 640, 2: 950 }, Yn = { 1: 590, 2: 350, 3: 220 }, hw = 82;
            const lev = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 2]];
            lev.forEach(([n, l]) => { g.line(X[l] - hw, Yn[n], X[l] + hw, Yn[n], { color: c.fg, width: 3 }); g.text(n + 'spd'[l], X[l] + hw + 12, Yn[n], { font: 'mono', size: 19, color: c.fg2 }); });
            [0, 1, 2].forEach(l => g.tex('lh' + l, 'l = ' + l, X[l], 168, { size: 24, color: c.fg3 }));
            // each arrow appears as the narration names it: [upper (n, l)], [lower (n, l)], color, label, cue, fraction of that segment
            const tr = [[[2, 1], [1, 0], c.purple, 'Lyman α, 122 nm', 1, 0], [[3, 1], [1, 0], c.teal, 'Lyman β, 103 nm', 1, 0.45], [[3, 0], [2, 1], c.coral, '', 2, 0], [[3, 1], [2, 0], c.coral, '', 2, 0.12], [[3, 2], [2, 1], c.coral, '', 2, 0.24]];
            const after = (k, frac, fb) => { if (s.cue < k || s.cues[k] === undefined) return -1; const d = s.cues[k + 1] !== undefined ? (s.cues[k + 1] - s.cues[k]) * frac : fb; return s.T - s.cues[k] - d; };
            tr.forEach(([u, d, col, lab, k, fr], i) => {
              const a = g.U.ease(after(k, fr, 3 * fr) / 0.5); if (a <= 0) return;
              const off = i === 1 ? 26 : i === 3 ? -26 : 0;
              const x1 = X[u[1]] + (u[1] > d[1] ? -hw * 0.45 : hw * 0.45) + off, x2 = X[d[1]] + (u[1] > d[1] ? hw * 0.45 : -hw * 0.45) + off;
              g.arrow(x1, Yn[u[0]] + 4, x2, Yn[d[0]] - 4, { color: col, width: 2.6, head: 12, alpha: a });
              if (i === 0) g.text(lab, (x1 + x2) / 2 + 16, (Yn[u[0]] + Yn[d[0]]) / 2 + 36, { font: 'mono', size: 16, color: col, alpha: a });
              if (i === 1) { const yy = 262, xx = x1 + (x2 - x1) * (yy - Yn[u[0]]) / (Yn[d[0]] - Yn[u[0]]); g.text(lab, xx + 14, yy, { font: 'mono', size: 16, color: col, alpha: a }); }
            });
            g.text('656 nm, the red Balmer line', 814, 296, { font: 'mono', size: 16, color: c.coral, alpha: g.U.ease(after(2, 0.55, 3) / 0.5) });
            const af = g.alpha(s, 3);
            if (af > 0) {
              g.line(X[0], Yn[2] + 8, X[0], Yn[1] - 8, { color: c.fg3, width: 1.6, alpha: af });
              g.line(X[0] - 13, (Yn[1] + Yn[2]) / 2 - 13, X[0] + 13, (Yn[1] + Yn[2]) / 2 + 13, { color: c.bad, width: 3, alpha: af });
              g.line(X[0] - 13, (Yn[1] + Yn[2]) / 2 + 13, X[0] + 13, (Yn[1] + Yn[2]) / 2 - 13, { color: c.bad, width: 3, alpha: af });
              g.md('fb1', '$2s \\to 1s$: $\\Delta l = 0$, no dipole photon.', 628, 646, { size: 22, color: c.fg2, anchor: 'e', alpha: af });
              g.md('fb2', 'The $2s$ state lives about $0.12$ s.', 652, 646, { size: 22, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 4) });
            }
          }
        },
        say: ['On hydrogen’s levels, allowed transitions link neighboring columns of l.', 'Two p drops to one s, emitting Lyman alpha; three p drops to one s too, emitting Lyman beta.', 'Three s, three p, and three d all drop to the second level, giving the red Balmer line.', 'Two s is stuck. One s, below it, has the same l, and two p sits almost exactly at its energy, so that route, with its rate growing like the frequency cubed, is negligible.', 'It survives about a tenth of a second, nearly a hundred million times longer than two p.'],
        ask: { q: 'An atom in the $3d$ state emits one photon. Which state can it land in?', choices: ['$1s$', '$2s$', '$2p$', 'Any lower state'], answer: 2, explain: 'From $l = 2$ the dipole rules allow only $l = 1$ or $l = 3$. The only lower state with $l = 1$ is $2p$. A jump to $1s$ or $2s$ would need $\\Delta l = 2$.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'One final state: a peak $\\propto \\sin^2(\\Delta t/2)/(\\Delta/2)^2$, of height $t^2$, width about $4\\pi/t$, and area $2\\pi t$.',
            'Over a continuum the peak acts like $2\\pi t\\,\\delta(\\Delta)$: Fermi’s golden rule $\\Gamma = \\frac{2\\pi}{\\hbar}|V_{fi}|^2\\rho(E_f)$, valid for a smooth, dense band.',
            'Absorption and stimulated emission share one rate; spontaneous emission has $A \\propto \\omega_0^3|\\wp|^2$, which gives hydrogen’s $2p$ a 1.6 ns lifetime.',
            'Dipole transitions need $\\Delta l = \\pm1$ and $\\Delta m = 0, \\pm1$.'
          ]
        },
        say: ['To recap.', 'For one final state, first order gives a peak that grows like t squared, narrows like one over t, and has area two pi t.', 'Over a dense, smooth band of final states, the peak acts like a delta function, giving a steady rate: Fermi’s golden rule.', 'Absorption and stimulated emission share one rate, and spontaneous emission grows like the cube of the frequency.', 'Dipole transitions need l to change by one, and m by at most one. Next, instead of shaking a Hamiltonian, we change it slowly.']
      }
    ],
    explore: [
      {
        sim: 'goldenRule', title: 'From a line shape to a rate',
        config: { mode: 'golden', t: 4, sigma: 0.8 },
        intro: 'Top: the first-order line shape $f(\\Delta, t) = \\sin^2(\\Delta t/2)/(\\Delta/2)^2$ for one final state at mismatch $\\Delta$, in units of $|V/2\\hbar|^2$, with a band of final states of width $\\sigma$ and total weight 1 shaded behind it. Bottom: the total probability into the band. Switch to **One state (Rabi)** to compare with a single, exactly solved final state. Frequencies are in arbitrary units.',
        tasks: [
          'Run the clock from near $t = 0$. Predict how the peak height and the distance between the first zeros change when $t$ doubles, then check with the readouts.',
          'In the lower panel the total probability first follows $t^2$ (gray), then a straight teal line. Estimate the time at which it switches over. Predict how that time changes when you halve $\\sigma$, then check.',
          'Halve the band width $\\sigma$. Predict the change in the slope of the straight line, then read **rate now** at a late time. Which factor in the golden rule did you change?',
          'Switch to **One state (Rabi)** with $\\Delta = 0$. Why does a single final state give oscillations, while a band gives a steady rate?'
        ]
      },
      {
        sim: 'q6cDecay', title: 'One level and a ladder of levels',
        config: { N: 401, spacing: 0.15, tmax: 10, t: 2 },
        intro: 'One level, which the system starts in, is coupled with strength $v$ to $N$ evenly spaced levels, spacing $\\delta$, centered on its energy. The Schrödinger equation is solved exactly. Units: the golden-rule rate $\\Gamma = 2\\pi v^2/\\hbar\\delta$ is fixed at 1, so time is in units of $1/\\Gamma$ and energy in units of $\\hbar\\Gamma$. The left panel shows the population of each partner level now; the right panel shows the probability of still being in the starting level.',
        tasks: [
          'With $N = 401$ and $\\delta = 0.15\\,\\hbar\\Gamma$, predict the probability of still being in the starting level at $\\Gamma t = 2$ from the golden rule. Run the clock and check the readout **starting level**.',
          'Raise the spacing to $\\delta = 1.2\\,\\hbar\\Gamma$, keeping $N = 401$. Predict when probability starts to come back, from **return time**, then watch. Why does a ladder of evenly spaced levels give the probability back?',
          'Choose $N = 1$, keeping $\\delta = 1.2\\,\\hbar\\Gamma$: one partner level at exactly the starting energy. This is a two-level system with coupling $v$, so $P = \\cos^2(vt/\\hbar)$. Predict the time of the first zero from the **coupling** readout, then check.',
          'Set $N = 21$ and $\\delta = 0.1\\,\\hbar\\Gamma$, so the whole band is only about $2\\hbar\\Gamma$ wide. Compare the exact curve with $e^{-\\Gamma t}$. Which assumption of the golden rule fails here?',
          'Return to $N = 401$ and $\\delta = 0.15\\,\\hbar\\Gamma$, and run to late times. Compare the bars on the left with the teal line $v^2/(E^2 + \\Gamma^2/4)$. How wide is the line at half its height?'
        ]
      }
    ],
    examples: [
      {
        title: 'Absorption in ordinary light',
        prompt: 'An atom with transition frequency $\\omega_0$ and transition dipole moment $\\wp = q\\mel{b}{\\vb r}{a}$ sits in light that arrives from all directions with all polarizations, with energy density $\\rho(\\omega)\\,\\dd\\omega$ between $\\omega$ and $\\omega + \\dd\\omega$ (here $\\rho$ is an energy density, not a density of states). Derive its rate of absorption.',
        steps: [
          '**One frequency, one polarization.** For a field $E_0\\cos\\omega t$ along $z$, $V_{ba} = -E_0\\wp_z$ with $\\wp_z = q\\mel{b}{z}{a}$. The oscillating-push version of the line shape gives $P_b = \\dfrac{|V_{ba}|^2}{4\\hbar^2}f(\\omega_0 - \\omega, t) = \\dfrac{E_0^2|\\wp_z|^2}{4\\hbar^2}f(\\omega_0 - \\omega, t)$.',
          '**Field from energy density.** A light wave of amplitude $E_0$ carries an average energy density $u = \\tfrac12\\varepsilon_0E_0^2$, half in the electric field and half in the magnetic field. So $E_0^2 = 2u/\\varepsilon_0$.',
          '**Many frequencies.** Ordinary light is a mix of frequencies with random phases, so their probabilities add, not their amplitudes. Replace $u$ by $\\rho(\\omega)\\,\\dd\\omega$ and integrate: $P_b = \\displaystyle\\int \\frac{2\\rho(\\omega)}{\\varepsilon_0}\\,\\frac{|\\wp_z|^2}{4\\hbar^2}\\,f(\\omega_0 - \\omega, t)\\,\\dd\\omega$.',
          '**The peak as a delta function.** At long times $f \\to 2\\pi t\\,\\delta(\\omega_0 - \\omega)$, and $\\rho(\\omega)$ is smooth, so $P_b = \\dfrac{|\\wp_z|^2}{2\\varepsilon_0\\hbar^2}\\,\\rho(\\omega_0)\\cdot2\\pi t = \\dfrac{\\pi|\\wp_z|^2}{\\varepsilon_0\\hbar^2}\\,\\rho(\\omega_0)\\,t$.',
          '**Average over directions.** With light from every direction and every polarization, the field is equally likely to point anywhere, so $|\\wp_z|^2$ becomes its average over directions, $\\tfrac13|\\wp|^2$: the three axes share $|\\wp|^2$ equally.',
          '**The rate.** $R_{a\\to b} = \\dfrac{\\dd P_b}{\\dd t} = \\dfrac{\\pi}{3\\varepsilon_0\\hbar^2}\\,|\\wp|^2\\,\\rho(\\omega_0)$. Starting in $b$ instead, the same steps give the same rate for stimulated emission.',
          '**Check the units.** $|\\wp|^2\\rho$ has units $\\text{C}^2\\text{m}^2\\cdot\\text{J s m}^{-3} = \\text{C}^2\\,\\text{J s m}^{-1}$, and $\\varepsilon_0\\hbar^2$ has units $\\text{C}^2\\text{J}^{-1}\\text{m}^{-1}\\cdot\\text{J}^2\\text{s}^2 = \\text{C}^2\\,\\text{J m}^{-1}\\text{s}^2$. Their ratio is $\\text{s}^{-1}$, a rate.'
        ],
        takeaway: 'For broadband light, the spread of frequencies plays the role of the continuum: the line shape becomes a delta function, and the rate is proportional to $|\\wp|^2$ and to the energy density at the transition frequency.'
      },
      {
        title: 'How long does a quantum dot glow?',
        prompt: 'A semiconductor quantum dot emits photons of energy $1.30$ eV, and its transition dipole moment is $\\wp = e\\times(0.60\\ \\text{nm})$. Treating the dot as if it were in vacuum, find the spontaneous emission rate, the lifetime, and the natural linewidth. Use $e = 1.602\\times10^{-19}$ C, $\\varepsilon_0 = 8.854\\times10^{-12}$ F/m, $\\hbar = 1.055\\times10^{-34}$ J·s, and $c = 2.998\\times10^{8}$ m/s.',
        steps: [
          '**Frequency.** $\\omega_0 = \\dfrac{(1.30)(1.602\\times10^{-19}\\ \\text{J})}{1.055\\times10^{-34}\\ \\text{J·s}} = 1.975\\times10^{15}\\ \\text{s}^{-1}$. The wavelength is about $1240/1.30 = 954$ nm, in the near infrared.',
          '**Dipole moment.** $\\wp = (1.602\\times10^{-19}\\ \\text{C})(0.60\\times10^{-9}\\ \\text{m}) = 9.61\\times10^{-29}$ C·m.',
          '**Top of the formula.** $\\omega_0^3\\wp^2 = (7.70\\times10^{45})(9.24\\times10^{-57}) = 7.12\\times10^{-11}$ in SI units.',
          '**Bottom of the formula.** $3\\pi\\varepsilon_0\\hbar c^3 = 3\\pi(8.854\\times10^{-12})(1.055\\times10^{-34})(2.694\\times10^{25}) = 2.37\\times10^{-19}$.',
          '**Rate and lifetime.** $A = \\dfrac{7.12\\times10^{-11}}{2.37\\times10^{-19}}\\ \\text{s}^{-1} = 3.0\\times10^{8}\\ \\text{s}^{-1}$, so $\\tau = 1/A = 3.3$ ns.',
          '**Natural linewidth.** $\\hbar A = (1.055\\times10^{-34})(3.0\\times10^{8})$ J $= 3.2\\times10^{-26}$ J $= 0.20\\ \\mu$eV, or $A/2\\pi = 48$ MHz in frequency.',
          '**Compare with hydrogen.** The dot’s dipole is 15 times hydrogen’s ($0.745a_0 = 0.039$ nm), which speeds it up by about $15^2 \\approx 230$. Its frequency is 7.8 times lower, which slows it by $7.8^3 \\approx 480$. The net lifetime is about twice hydrogen’s 1.6 ns, as found.'
        ],
        takeaway: 'Spontaneous emission scales as $\\omega_0^3|\\wp|^2$. A low-frequency emitter needs a large dipole moment to be fast, and the natural linewidth is $\\hbar/\\tau$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Line width', prompt: 'A weak push acts for $t = 4.00\\ \\mu$s. As a function of the ordinary frequency $\\nu = \\omega/2\\pi$, how wide is the central peak of the line shape $\\sin^2(\\Delta t/2)/(\\Delta/2)^2$, between its first zeros? Give the answer in MHz.', answer: 0.5, tol: 0.01, units: 'MHz', hints: ['The first zeros are at $\\Delta = \\pm2\\pi/t$. Convert angular frequency to ordinary frequency by dividing by $2\\pi$.'], solution: 'The first zeros sit at $\\Delta = \\pm2\\pi/t$, which in ordinary frequency is $\\pm1/t$. So the full width is $2/t = 2/(4.00\\times10^{-6}\\ \\text{s}) = 5.0\\times10^{5}$ Hz $= 0.50$ MHz. A longer interaction gives a narrower line: frequency resolution improves as $1/t$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Selection rules', prompt: 'Which hydrogen transition is allowed for electric-dipole radiation?', choices: ['$3s \\to 2s$', '$3d \\to 2p$', '$3d \\to 1s$', '$4p \\to 3p$'], answer: 1, why: ['$\\Delta l = 0$ is forbidden.', 'Right: $\\Delta l = -1$, and some polarization always supplies the needed $\\Delta m$.', '$\\Delta l = -2$ is forbidden.', '$\\Delta l = 0$ is forbidden.'], hints: ['Check $\\Delta l$ for each pair.'], solution: 'Only $3d \\to 2p$ changes $l$ by exactly one. The other three have $\\Delta l = 0$ or $-2$, for which every dipole matrix element vanishes.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Scaling the rate', prompt: 'A level decays into a continuum with lifetime 2.0 ns. A change in the device triples the matrix element $|V_{fi}|$ and leaves the density of states unchanged. What is the new lifetime, in nanoseconds?', answer: 0.2222, tol: 0.01, units: 'ns', hints: ['The golden rule makes $\\Gamma$ proportional to $|V_{fi}|^2$.'], solution: 'The rate is proportional to $|V_{fi}|^2$, so tripling the matrix element multiplies $\\Gamma$ by 9. The lifetime $\\tau = 1/\\Gamma$ falls by 9: $2.0\\ \\text{ns}/9 = 0.22$ ns.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Natural width', prompt: 'The $3p$ state of sodium that gives its yellow light lives $16.2$ ns. What is the natural linewidth $\\Gamma/2\\pi$ of the line, in MHz?', answer: 9.824, tol: 0.01, units: 'MHz', hints: ['$\\Gamma = 1/\\tau$, and divide by $2\\pi$ to get an ordinary frequency.'], solution: '$\\Gamma = 1/\\tau = 1/(16.2\\times10^{-9}\\ \\text{s}) = 6.17\\times10^{7}\\ \\text{s}^{-1}$, so $\\Gamma/2\\pi = 9.82$ MHz. Compared with the light’s frequency, about $5\\times10^{14}$ Hz, the line is extraordinarily sharp, about two parts in $10^8$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'The golden rule', prompt: 'An electron in a quantum-dot level can tunnel into a metal lead. The tunneling matrix element is $|V| = 0.050\\ \\mu$eV, and the lead has $\\rho = 1.0\\times10^{8}$ states per eV at the dot’s energy. Use the golden rule to find the lifetime of the dot level, in nanoseconds. ($\\hbar = 6.582\\times10^{-16}$ eV·s.)', answer: 0.419, tol: 0.01, units: 'ns', hints: ['$\\Gamma = \\dfrac{2\\pi}{\\hbar}|V|^2\\rho$, with every energy in eV.'], solution: '$\\Gamma = \\dfrac{2\\pi(5.0\\times10^{-8}\\ \\text{eV})^2(1.0\\times10^{8}\\ \\text{eV}^{-1})}{6.582\\times10^{-16}\\ \\text{eV·s}} = \\dfrac{1.57\\times10^{-6}}{6.582\\times10^{-16}}\\ \\text{s}^{-1} = 2.39\\times10^{9}\\ \\text{s}^{-1}$, so $\\tau = 1/\\Gamma = 0.42$ ns. Check the continuum condition: the lead levels are $1/\\rho = 0.01\\ \\mu$eV apart, far smaller than the width $\\hbar\\Gamma = 1.6\\ \\mu$eV, so the rule applies.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Muonic hydrogen', prompt: 'In muonic hydrogen a muon replaces the electron, and the reduced mass is $185.8$ times the electron’s. Energies scale with the reduced mass, and lengths inversely with it. Using hydrogen’s $2p$ lifetime of $1.595$ ns, estimate the $2p \\to 1s$ lifetime of muonic hydrogen, in picoseconds.', answer: 8.58, tol: 0.02, units: 'ps', hints: ['Find how $A \\propto \\omega_0^3|\\wp|^2$ scales with the reduced mass $\\mu$.', '$\\omega_0 \\propto \\mu$ and $|\\wp| \\propto a_0 \\propto 1/\\mu$.'], solution: '$A \\propto \\omega_0^3|\\wp|^2 \\propto \\mu^3\\cdot\\mu^{-2} = \\mu$, so the lifetime scales as $1/\\mu$: $\\tau = 1.595\\ \\text{ns}/185.8 = 8.58\\times10^{-12}$ s $= 8.58$ ps. The photon carries 186 times more energy (about 1.9 keV, an X-ray), and the much smaller atom only partly compensates. (In the real atom, the size of the proton shifts the levels slightly but barely changes this estimate.)' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Concepts', prompt: 'Which statements are true? Select all that apply.', choices: ['In the same light, absorption and stimulated emission between two levels have equal rates.', 'Spontaneous emission requires light at the transition frequency to be present.', 'For equal dipole moments, a transition at twice the frequency decays eight times faster.', 'A transition with $\\Delta l = 0$ is forbidden for electric-dipole radiation.', 'Light polarized along $z$ can take an atom from $m = 0$ to $m = 1$.'], answer: [0, 2, 3], hints: ['Recall which matrix element each process uses, how $A$ depends on $\\omega_0$, and what $z$ does to $m$.'], solution: '(1) True: both rates involve $|V_{ab}| = |V_{ba}|$. (2) False: spontaneous emission happens in the dark; that is what makes it spontaneous. (3) True: $A \\propto \\omega_0^3$, and $2^3 = 8$. (4) True: $\\vb r$ is odd under reflection, so states of equal $l$ have no dipole matrix element. (5) False: $z = r\\cos\\theta$ has no $\\phi$ dependence, so it requires $\\Delta m = 0$; changing $m$ by one needs light with a component along $x \\pm iy$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Ladder or continuum', prompt: 'A level is coupled with strength $v$ to an evenly spaced ladder of levels with spacing $\\delta$, as in the exact test of the lecture. The golden rule treats the ladder as a continuum with one state per spacing and predicts decay at a rate $\\Gamma$. The ladder sends probability back at the time $2\\pi\\hbar/\\delta$. What is the smallest ratio $v/\\delta$ for which, by the golden rule, less than 1 percent of the starting level remains when the probability first comes back?', answer: 0.3416, tol: 0.01, hints: ['One state per spacing $\\delta$ means $\\rho = 1/\\delta$, so $\\Gamma = \\dfrac{2\\pi}{\\hbar}\\,\\dfrac{v^2}{\\delta}$.', 'You need $e^{-\\Gamma t} < 0.01$ at $t = 2\\pi\\hbar/\\delta$, that is, $\\Gamma t > \\ln 100$.'], solution: 'With $\\rho = 1/\\delta$ the golden rule gives $\\Gamma = \\dfrac{2\\pi v^2}{\\hbar\\delta}$. At the return time $t = 2\\pi\\hbar/\\delta$, $\\Gamma t = \\dfrac{2\\pi v^2}{\\hbar\\delta}\\cdot\\dfrac{2\\pi\\hbar}{\\delta} = 4\\pi^2\\,\\dfrac{v^2}{\\delta^2}$. The remaining probability $e^{-\\Gamma t}$ is below 0.01 when $\\Gamma t > \\ln 100 = 4.605$, so $\\dfrac{v}{\\delta} > \\dfrac{\\sqrt{4.605}}{2\\pi} = \\dfrac{2.146}{6.283} = 0.342$. The coupling must be at least about a third of the spacing; then the level empties before the ladder’s discreteness shows, and it decays as if into a true continuum. In the lecture’s second run, with $\\delta = 1.2\\,\\hbar\\Gamma$, the ratio is $v/\\delta = 0.36$, just above this threshold: about half a percent remained when the probability came back.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The area integral', prompt: 'Show that $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\sin^2u}{u^2}\\,\\dd u = \\pi$, the integral that gave the line shape its area $2\\pi t$. First integrate by parts to reach $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\sin s}{s}\\,\\dd s$. Then evaluate that with $I(a) = \\displaystyle\\int_0^{\\infty}e^{-as}\\,\\frac{\\sin s}{s}\\,\\dd s$, differentiating under the integral sign with respect to $a$.', hints: ['Take $w = \\sin^2u$ and $\\dd v = \\dd u/u^2$, so $v = -1/u$ and $\\dd w = 2\\sin u\\cos u\\,\\dd u = \\sin 2u\\,\\dd u$.', 'Then substitute $s = 2u$. For $I(a)$: $I\'(a) = -\\int_0^\\infty e^{-as}\\sin s\\,\\dd s$, and that integral is the imaginary part of $\\int_0^\\infty e^{(-a + i)s}\\,\\dd s$.', '$I(a) \\to 0$ as $a \\to \\infty$.'], solution: '**By parts.** With $w = \\sin^2u$ and $v = -1/u$: $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\sin^2u}{u^2}\\,\\dd u = \\Big[-\\frac{\\sin^2u}{u}\\Big]_{-\\infty}^{\\infty} + \\int_{-\\infty}^{\\infty}\\frac{\\sin 2u}{u}\\,\\dd u$. The boundary term is zero, because $\\sin^2u/u \\to 0$ at both ends (and the integrand is finite at $u = 0$). Substituting $s = 2u$ gives $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\sin s}{s}\\,\\dd s = 2\\int_0^{\\infty}\\frac{\\sin s}{s}\\,\\dd s$, since the integrand is even.\n\n**The remaining integral.** Let $I(a) = \\int_0^\\infty e^{-as}\\frac{\\sin s}{s}\\,\\dd s$ for $a \\ge 0$; we want $I(0)$. Differentiating under the integral sign cancels the $s$: $I\'(a) = -\\int_0^\\infty e^{-as}\\sin s\\,\\dd s$. That integral is the imaginary part of $\\int_0^\\infty e^{(-a + i)s}\\,\\dd s = \\frac{1}{a - i} = \\frac{a + i}{a^2 + 1}$, so $I\'(a) = -\\frac{1}{1 + a^2}$. Integrating, $I(a) = C - \\arctan a$. As $a \\to \\infty$ the factor $e^{-as}$ kills the integral, so $I \\to 0$ and $C = \\pi/2$. Then $I(0) = \\pi/2$.\n\n**Assemble.** $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\sin^2u}{u^2}\\,\\dd u = 2\\cdot\\frac{\\pi}{2} = \\pi$. **Check:** a computer sum of $\\sin^2u/u^2$ from $-2000$ to $2000$ gives $3.1411$; the missing tails contribute about $1/2000 = 0.0005$, which accounts for the gap to $\\pi = 3.1416$.' }
    ],
    keyIdeas: [
      'First order gives each final state the line shape $\\sin^2(\\Delta t/2)/(\\Delta/2)^2$, where $\\Delta$ is the energy mismatch over $\\hbar$: a peak of height $t^2$, width about $4\\pi/t$, and area $2\\pi t$.',
      'At long times the peak acts like $2\\pi t\\,\\delta(\\Delta)$. Summed over a continuum with $\\rho(E)$ states per unit energy, it gives a steady rate, Fermi’s golden rule $\\Gamma = \\frac{2\\pi}{\\hbar}|V_{fi}|^2\\rho(E_f)$, with energy conserved.',
      'The rule needs final states much closer together than $\\hbar/t$ and a band that is smooth across the width $\\hbar\\Gamma$. Exact solutions then decay as $e^{-\\Gamma t}$ well beyond first order, and the emitted line has width $\\hbar\\Gamma$.',
      'In the dipole approximation, absorption and stimulated emission share one rate, proportional to $|\\wp|^2$ and the light’s energy density. Spontaneous emission, $A = \\omega_0^3|\\wp|^2/3\\pi\\varepsilon_0\\hbar c^3$, needs a quantized light field; for hydrogen’s $2p$ state it gives 1.6 ns.',
      'Dipole matrix elements vanish unless $\\Delta l = \\pm1$ and $\\Delta m = 0, \\pm1$, so some states, like hydrogen’s $2s$, are long-lived.'
    ],
    equations: [
      { label: 'Line-shape area', tex: '\\int_{-\\infty}^{\\infty}\\frac{\\sin^2(\\Delta t/2)}{(\\Delta/2)^2}\\,\\dd\\Delta = 2\\pi t' },
      { label: 'Fermi’s golden rule', tex: '\\Gamma = \\frac{2\\pi}{\\hbar}\\,|V_{fi}|^2\\,\\rho(E_f)' },
      { label: 'Spontaneous emission', tex: 'A = \\frac{\\omega_0^3\\,|\\wp|^2}{3\\pi\\varepsilon_0\\hbar c^3}, \\qquad \\wp = q\\,\\mel{b}{\\vb r}{a}' },
      { label: 'Absorption in broadband light', tex: 'R_{a\\to b} = \\frac{\\pi}{3\\varepsilon_0\\hbar^2}\\,|\\wp|^2\\,\\rho(\\omega_0)' },
      { label: 'Dipole selection rules', tex: '\\Delta l = \\pm1, \\qquad \\Delta m = 0, \\pm1' }
    ],
    terms: [
      { term: 'Line shape', def: 'The first-order transition probability as a function of the energy mismatch, $\\sin^2(\\Delta t/2)/(\\Delta/2)^2$ times $|V_{fi}|^2/\\hbar^2$.' },
      { term: 'Fermi’s golden rule', def: 'The transition rate $\\Gamma = \\frac{2\\pi}{\\hbar}|V_{fi}|^2\\rho(E_f)$ from a discrete state into a continuum, derived from first-order perturbation theory.' },
      { term: 'Density of states', def: 'The number of final states per unit energy, $\\rho(E)$, near the energy of the transition.' },
      { term: 'Electric dipole approximation', def: 'Treating the light’s electric field as uniform across the atom, so that $H\' = -q\\vb E\\cdot\\vb r$.' },
      { term: 'Transition dipole moment', def: 'The matrix element $\\wp = q\\mel{b}{\\vb r}{a}$ that controls absorption, stimulated emission, and spontaneous emission between two states.' },
      { term: 'Stimulated emission', def: 'Emission triggered by light at the transition frequency, at the same rate as absorption, producing a photon identical to the trigger.' },
      { term: 'Spontaneous emission', def: 'Decay of an excited state with no light present, at the rate $A = \\omega_0^3|\\wp|^2/3\\pi\\varepsilon_0\\hbar c^3$.' },
      { term: 'Natural linewidth', def: 'The intrinsic width $\\hbar\\Gamma = \\hbar/\\tau$ of a spectral line, set by the lifetime of the excited state.' },
      { term: 'Selection rule', def: 'A condition, such as $\\Delta l = \\pm1$, that a matrix element must meet to be nonzero. Transitions that break it are forbidden at that order.' }
    ],
    further: [
      'Dirac derived the rate formula in 1927; Fermi later called it the golden rule, and the name stuck.',
      'The exponential decay seen in the exact test, beyond the reach of first order, follows from a fuller treatment of a level coupled to a continuum, often called the Wigner–Weisskopf theory.',
      'Hydrogen’s $2s$ state eventually decays by emitting two photons at once, a second-order process. Its 0.12 s lifetime makes the $1s$–$2s$ line one of the sharpest in nature, measured to about fifteen digits.'
    ]
  });
  // ---------- Bloch-sphere and box helpers for 6.13 and 6.14 (QM.u8 is resolved at draw time) ----------
  // Bloch sphere centered at (cx, cy) with radius R; returns the projector S(v) -> {x, y, d}
  function sphere(g, cx, cy, R, o) {
    o = o || {};
    const U8 = QM.u8;
    const S = U8.projector(U8.view(o.yaw === undefined ? -0.55 : o.yaw, o.pitch === undefined ? 0.36 : o.pitch), cx, cy, R);
    if (o.cap) U8.cap(g.ctx, S, o.cap, { color: o.capColor || g.c.gold, alpha: o.capAlpha === undefined ? 0.17 : o.capAlpha });
    U8.sphere(g.ctx, S, cx, cy, R, g.c, { fs: o.fs || 16, labels: o.labels });
    return S;
  }
  function arrowTo(g, cx, cy, S, v, color, width, alpha) {
    const p = S(v);
    QM.u8.arrow(g.ctx, cx, cy, p, { color: color, width: width || 3.5, head: 15, alpha: alpha });
    return p;
  }
  function cone(g, S, alpha, color, width, a) { QM.u8.ring(g.ctx, S, t => QM.u8.dir(alpha, t), { color: color, width: width || 2, front: 0.95, back: 0.35, alpha: a }); }
  // infinite-well walls: fixed left wall at 0, right wall at L, in frame F (x in units of the starting width)
  function box(g, F, L, a) {
    const c = g.c;
    g.rect(F.X(F.xr[0]), F.y - 8, F.X(0) - F.X(F.xr[0]), F.h + 8, { fill: c.potential, alpha: a });
    g.rect(F.X(L), F.y - 8, F.X(F.xr[1]) - F.X(L), F.h + 8, { fill: c.potential, alpha: a });
    g.line(F.X(0), F.y - 8, F.X(0), F.Y(0), { color: c.potentialLine, width: 2, alpha: a });
    g.line(F.X(L), F.y - 8, F.X(L), F.Y(0), { color: c.potentialLine, width: 2, alpha: a });
    g.line(F.X(0), F.Y(0), F.X(L), F.Y(0), { color: c.axis, width: 1.5, alpha: a });
  }

  // =====================================================================================
  // 6.13  The adiabatic theorem
  // =====================================================================================
  QM.lesson({
    id: 'q6l13',
    title: 'The adiabatic theorem',
    hook: 'Change a Hamiltonian slowly and the system stays in its instantaneous eigenstate.',
    objectives: [
      'Find the instantaneous eigenstates and energies of a Hamiltonian that changes in time.',
      'State the adiabatic theorem, and say what slow means by comparing the rate of change with the energy gaps.',
      'Derive the equation for the coefficients in the instantaneous basis, and explain why the coupling between levels averages away when the change is slow.',
      'Use the sudden approximation to find the probabilities of the new levels when a change is fast.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.13', title: 'The adiabatic theorem', sub: 'What a quantum system does when its Hamiltonian changes slowly, or all at once' },
        say: ['The last two lessons shook a system back and forth. This one changes a Hamiltonian in one direction, slowly or all at once.', 'If the change is slow enough, something remarkable happens: the system goes along with it, staying in the same level throughout.', 'That is the adiabatic theorem. We state it, see why it holds, and find out exactly what slow enough means.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Slow and sudden: a moving wall', 'Instantaneous eigenstates, and the theorem', 'What slow means: compare with the energy gap', 'Why it works: the equation for the coefficients', 'A spin following a field, and the sudden limit'] },
        say: ['Here is the plan.', 'First, the wall of a box that moves slowly, or suddenly.', 'Then the eigenstates a changing Hamiltonian has at each instant, and the theorem itself.', 'Then what slow means, measured against the energy gap.', 'We derive the equation behind the theorem, and see why slow change keeps the levels from mixing.', 'Finally, a spin follows a turning magnetic field, and we treat the opposite, sudden limit.'],
        hold: 1
      },
      {
        section: 'Slow and sudden',
        show: {
          type: 'canvas', title: 'Moving a wall slowly, or all at once',
          setup(g) {
            const r = 3, NB = 60, n = 300, xs = [];
            for (let i = 0; i <= n; i++) xs.push(r * i / n);
            g.state.xs = xs; g.state.cs = []; g.state.basis = [];
            for (let k = 1; k <= NB; k++) {
              g.state.cs.push(QM.u8.wellCoef(k, r));
              g.state.basis.push(xs.map(x => Math.sqrt(2 / r) * Math.sin(k * PI * x / r)));
            }
            g.state.P1 = Math.pow(QM.u8.wellCoef(1, r), 2);
          },
          draw(g, s) {
            const c = g.c, st = g.state, a0 = g.alpha(s, 0, 0.6);
            const Ft = g.frame(190, 196, 900, 150, [-0.12, 3.12], [0, 2.35]);
            const Fb = g.frame(190, 448, 900, 150, [-0.12, 3.12], [0, 2.35]);
            g.text('SLOWLY', Ft.x, Ft.y - 34, { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            g.text('SUDDENLY', Fb.x, Fb.y - 34, { font: 'mono', size: 16, color: c.fg2, alpha: a0 });
            // top: the wall glides out during cue 1
            const span1 = (s.cues[2] || s.T + 1) - (s.cues[1] || 0);
            const u = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / Math.max(1, span1 * 0.85)) : 0;
            const Ls = 1 + 2 * u;
            box(g, Ft, Ls, a0);
            const xs = [], re = [], im = [], ph = -1.6 * s.T;
            for (let i = 0; i <= 240; i++) { const x = Ls * i / 240, v = Math.sqrt(2 / Ls) * Math.sin(PI * x / Ls); xs.push(x); re.push(v * Math.cos(ph)); im.push(v * Math.sin(ph)); }
            g.phaseArea(Ft, xs, re, im, { alpha: 0.9 * a0, outlineColor: '#F8F8F8' });
            // bottom: the wall jumps at cue 2; the state starts to slosh at cue 3
            const jumped = s.cue >= 2;
            box(g, Fb, jumped ? 3 : 1, a0);
            if (!jumped) {
              const xb = [], rb = [], ib = [];
              for (let i = 0; i <= 120; i++) { const x = i / 120, v = Math.SQRT2 * Math.sin(PI * x); xb.push(x); rb.push(v * Math.cos(ph)); ib.push(v * Math.sin(ph)); }
              g.phaseArea(Fb, xb, rb, ib, { alpha: 0.9 * a0, outlineColor: '#F8F8F8' });
            } else {
              const t = s.cue >= 3 ? (s.T - s.cues[3]) * 0.9 : 0;
              const n = st.xs.length, re2 = new Float64Array(n), im2 = new Float64Array(n);
              st.cs.forEach((ck, k) => {
                const E = (k + 1) * (k + 1) * PI * PI / 18, cr = ck * Math.cos(-E * t), ci = ck * Math.sin(-E * t), b = st.basis[k];
                for (let i = 0; i < n; i++) { re2[i] += cr * b[i]; im2[i] += ci * b[i]; }
              });
              g.phaseArea(Fb, st.xs, re2, im2, { alpha: 0.9, outlineColor: '#F8F8F8' });
            }
            [Ft, Fb].forEach(F => {
              g.text('0', F.X(0), F.Y(0) + 24, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a0 });
              g.text('a', F.X(1), F.Y(0) + 24, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a0 });
              g.text('3a', F.X(3), F.Y(0) + 24, { font: 'mono', size: 17, color: c.fg2, align: 'center', alpha: a0 * g.alpha(s, 1) });
            });
            g.md('pt', 'stays in the ground state: probability $1$', Ft.x + Ft.w, Ft.y - 34, { size: 22, color: c.gold, anchor: 'e', alpha: g.alpha(s, 1) });
            g.md('pb', 'probability of the new ground state: $' + st.P1.toFixed(2) + '$', Fb.x + Fb.w, Fb.y - 34, { size: 22, color: c.coral, anchor: 'e', alpha: g.alpha(s, 2) });
          }
        },
        say: ['Start with a particle in the ground state of a box of width a.', 'In the top panel, the right wall moves out slowly, to three times the width. The wave function stretches with the box, and at every moment it is the ground state of that box.', 'In the bottom panel, the wall jumps out all at once. The particle has no time to respond, so just after the jump it keeps its old shape, crowded into one corner of a wider box.', 'That old shape is a mix of many states of the new box, each turning at its own rate, so the particle sloshes back and forth instead of settling down.']
      },
      {
        section: 'The theorem',
        show: {
          type: 'eq', title: 'Instantaneous eigenstates',
          lines: [
            { tex: 'H(t)\\,\\psi_n(t) = E_n(t)\\,\\psi_n(t)', note: 'solve with $t$ frozen, as if it were a fixed number', at: 1, box: true },
            { tex: '\\psi_n = \\sqrt{\\tfrac{2}{L}}\\,\\sin\\tfrac{n\\pi x}{L}, \\qquad E_n = \\frac{n^2\\pi^2\\hbar^2}{2mL^2}, \\qquad L = L(t)', note: 'the box (Lesson 2.5)', at: 2, size: 32 },
            { tex: '\\braket{\\psi_m(t)}{\\psi_n(t)} = \\delta_{mn}', note: 'an orthonormal basis at every instant', at: 3 },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = H(t)\\,\\Psi \\quad\\Longrightarrow\\quad \\Psi(t) = \\;?', note: 'the true state obeys the time-dependent equation', at: 4 }
          ]
        },
        say: ['To say this precisely, we need names for the states the box has at each moment.', 'Freeze time at some instant t, and solve the eigenvalue equation of the Hamiltonian at that instant. The solutions are the instantaneous eigenstates, with instantaneous energies E n of t.', 'For the box, they are the familiar sine states of Lesson 2.5, with the width L replaced by its value at that moment.', 'At each instant they form an orthonormal basis, so any state can be expanded in them.', 'But the true state obeys the time-dependent Schrödinger equation, and the instantaneous eigenstates are not its solutions. The question is how the two are related.']
      },
      {
        show: {
          type: 'eq', title: 'The adiabatic theorem',
          lines: [
            { tex: '\\Psi(0) = \\psi_n(0) \\quad\\Longrightarrow\\quad \\Psi(t) \\approx e^{i\\theta_n(t)}\\,e^{i\\gamma_n(t)}\\,\\psi_n(t)', at: 1, box: true },
            { tex: '\\theta_n(t) = -\\frac{1}{\\hbar}\\int_0^t E_n(t\')\\,\\dd t\'', note: 'the dynamic phase: a clock whose rate drifts', at: 2 },
            { tex: '\\gamma_n(t): \\ \\text{a second phase}', note: 'found in the derivation; the subject of Lesson 6.14', at: 3 }
          ]
        },
        say: ['Here is the theorem.', 'If the system starts in the n-th instantaneous eigenstate, and the Hamiltonian changes slowly enough, it is still in the n-th instantaneous eigenstate later, multiplied by two phase factors.', 'The first phase, theta, is the clock of a stationary state, but with an energy that drifts. Instead of minus E t over h-bar, it adds up minus E d t over h-bar along the way.', 'The second phase, gamma, comes out of the derivation. Lesson 6.14 is devoted to it.', 'In words: a slow change carries the system along. The label n stays fixed, even as the state itself reshapes.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'What slow means',
          lines: [
            { tex: 'T_{\\text{change}} \\gg \\frac{\\hbar}{|E_m - E_n|}', note: 'the time the change takes, against the gap time', at: 1 },
            { tex: '\\hbar\\,\\big|\\mel{\\psi_m}{\\dot H}{\\psi_n}\\big| \\ll (E_m - E_n)^2', note: 'the precise condition, from the derivation; $\\dot H = \\dd H/\\dd t$', at: 2, box: true },
            { tex: 'E_m(t) \\ne E_n(t) \\ \\text{ at every } t', note: 'the levels must never cross', at: 3 }
          ]
        },
        say: ['What does slowly mean? Every speed needs a standard of comparison, and here the standard is the energy gap.', 'A gap E m minus E n defines a time, h-bar over the gap. The change must take much longer than that, for every other level m.', 'More precisely, the derivation will show that h-bar times the matrix element of the rate of change of H must be small compared with the gap squared.', 'And the gap must never close. If two levels cross, no change is slow enough near the crossing.'],
        ask: { q: 'A Hamiltonian changes over one microsecond. Its two lowest levels are $1\\ \\mu$eV apart, so $\\hbar/\\Delta E \\approx 0.66$ ns. For a system in the ground state, is the change adiabatic?', choices: ['Yes: a microsecond is far longer than 0.66 ns', 'No: a microsecond is too short to count as slow', 'Only if the two levels cross', 'It depends on the dynamic phase'], answer: 0, explain: 'The change takes about 1500 gap times $\\hbar/\\Delta E$, so it is slow in the sense that matters. A crossing would ruin it, and the dynamic phase plays no part in the condition.' }
      },
      {
        section: 'Why it works',
        show: {
          type: 'eq', title: 'Expand in the moving states', size: 'sm',
          lines: [
            { tex: '\\Psi(t) = \\sum_n c_n(t)\\,e^{i\\theta_n(t)}\\,\\psi_n(t)', note: 'instantaneous states, each with its own clock', at: 0, box: true },
            { tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = \\sum_n i\\hbar\\big(\\dot c_n\\,\\psi_n + c_n\\,\\dot\\psi_n + i\\dot\\theta_n\\,c_n\\psi_n\\big)\\,e^{i\\theta_n}', note: 'product rule: three factors change', at: 1 },
            { tex: 'i\\hbar\\,(i\\dot\\theta_n) = -\\hbar\\dot\\theta_n = E_n', note: 'from the definition of $\\theta_n$', at: 2 },
            { tex: 'H\\Psi = \\sum_n c_n\\,E_n\\,\\psi_n\\,e^{i\\theta_n}', note: 'the clock terms cancel these', at: 3 },
            { tex: '\\sum_n \\big(\\dot c_n\\,\\psi_n + c_n\\,\\dot\\psi_n\\big)\\,e^{i\\theta_n} = 0', at: 4, box: true }
          ]
        },
        say: ['For the derivation, expand the true state in the instantaneous eigenstates, each with its own drifting clock, and coefficients c n of t.', 'Differentiate with the product rule. Three things depend on time: the coefficient, the clock, and now the eigenstate itself, because the Hamiltonian is changing.', 'The clock term gives E n times the term, because the time derivative of theta n is minus E n over h-bar.', 'H acting on the expansion gives the same E n terms, since each psi n is an eigenstate at that instant. They cancel, as in Lesson 6.11.', 'What remains says that the change in the coefficients must balance the change in the basis states themselves.']
      },
      {
        show: {
          type: 'eq', title: 'Project onto one state', size: 'sm',
          lines: [
            { tex: '\\dot c_m = -\\,c_m\\braket{\\psi_m}{\\dot\\psi_m} - \\sum_{n \\ne m} c_n\\,\\braket{\\psi_m}{\\dot\\psi_n}\\,e^{i(\\theta_n - \\theta_m)}', note: 'inner product with $\\psi_m$; divide by $e^{i\\theta_m}$', at: 0 },
            { tex: '\\dot H\\,\\psi_n + H\\,\\dot\\psi_n = \\dot E_n\\,\\psi_n + E_n\\,\\dot\\psi_n', note: 'differentiate $H\\psi_n = E_n\\psi_n$', at: 1 },
            { tex: '\\mel{\\psi_m}{\\dot H}{\\psi_n} + E_m\\braket{\\psi_m}{\\dot\\psi_n} = E_n\\braket{\\psi_m}{\\dot\\psi_n}', note: 'inner product with $\\psi_m$, $m \\ne n$; $H$ is Hermitian', at: 2 },
            { tex: '\\braket{\\psi_m}{\\dot\\psi_n} = \\frac{\\mel{\\psi_m}{\\dot H}{\\psi_n}}{E_n - E_m}', at: 3, box: true }
          ]
        },
        say: ['Take the inner product with one eigenstate, psi m, and divide by its clock. Only c dot m survives on the left. The rest are overlaps of psi m with the rates of change of the states.', 'How fast does psi n change? Differentiate its eigenvalue equation by the product rule.', 'Take the inner product with a different state, psi m. Because H is Hermitian, it acts back on psi m to give E m, and the E n dot term drops out by orthogonality.', 'Solve for the overlap: the matrix element of H dot over the energy gap. In words: a slowly changing H, or a large gap, means weak coupling between levels.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Fast phases average away',
          setup(g) {
            // amplitude leaked into another level: c(t) = −∫ g(t') e^{iωt'} dt', with g(t') = (2/T) sin²(πt'/T) on [0, T]
            // (the same total change, made over a time T). Units: one gap period = 1, so ω = 2π.
            const run = T => { const n = 900, h = T / n, re = [0], im = [0]; let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * h, gg = 2 / T * Math.pow(Math.sin(PI * t / T), 2); a -= gg * Math.cos(TAU * t) * h; b -= gg * Math.sin(TAU * t) * h; re.push(a); im.push(b); } return { re: re, im: im }; };
            g.state.slow = run(4.3); g.state.fast = run(0.35);
          },
          draw(g, s) {
            const c = g.c, st = g.state, Ts = 4.3;
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a4 = g.alpha(s, 4), a5 = g.alpha(s, 5);
            // left: the coupling term for the slow change, under its slowly varying envelope
            const L = g.frame(110, 210, 470, 320, [0, 1], [-0.52, 0.52]);
            g.grid(L, { yticks: [0], xticks: false, alpha: a0 });
            g.text('the coupling term, slow change', L.x, L.y - 30, { font: 'heading', size: 21, color: c.fg2, alpha: a0 });
            g.text('start', L.x, L.y + L.h + 24, { font: 'mono', size: 16, color: c.fg3, alpha: a0 });
            g.text('end of the change', L.x + L.w, L.y + L.h + 24, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a0 });
            const env = u => 2 / Ts * Math.pow(Math.sin(PI * u), 2);
            g.fn(L, env, { color: c.gold, width: 1.6, alpha: a0 * 0.9 });
            g.fn(L, u => -env(u), { color: c.gold, width: 1.6, alpha: a0 * 0.9 });
            const sweep = s.cue >= 0 ? g.U.easeInOut((s.T - 0.5) / 4) : 0;
            g.fn(L, u => env(u) * Math.cos(TAU * Ts * u), { color: c.purple, width: 2.8, upto: sweep, alpha: a0 });
            g.md('envl', 'gold: the slowly changing size of the coupling', L.x + L.w / 2, L.y + L.h + 64, { size: 20, color: c.gold, alpha: a1 });
            // right: the amplitude that leaks into another level, as a point in the complex plane
            const R = g.frame(720, 180, 440, 440, [-0.75, 0.35], [-0.95, 0.15]);
            if (a2 > 0) {
              g.line(R.X(-0.75), R.Y(0), R.X(0.35), R.Y(0), { color: c.axis, width: 1.3, alpha: a2 });
              g.line(R.X(0), R.Y(-0.95), R.X(0), R.Y(0.15), { color: c.axis, width: 1.3, alpha: a2 });
              g.text('real', R.X(0.35) - 4, R.Y(0) - 14, { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a2 });
              g.text('imaginary', R.X(0) + 10, R.Y(0.15) + 8, { font: 'mono', size: 15, color: c.fg3, alpha: a2 });
              g.text('amplitude leaked into another level', R.x, R.y - 30, { font: 'heading', size: 21, color: c.fg2, alpha: a2 });
              const p = g.U.easeInOut((since(s, 2) - 0.4) / 6);
              const draw1 = (tr, col, w) => {
                const k = Math.max(1, Math.round(p * (tr.re.length - 1)));
                g.path(R, tr.re.slice(0, k + 1), tr.im.slice(0, k + 1), { color: col, width: w, alpha: a2 });
                g.dot(R.X(tr.re[k]), R.Y(tr.im[k]), { r: 7, color: col, alpha: a2 });
              };
              draw1(st.fast, c.coral, 2.6);
              draw1(st.slow, c.purple, 2.6);
              const fin = clamp01((p - 0.92) / 0.08);
              g.md('lf', 'fast change: ends far out', R.X(st.fast.re[st.fast.re.length - 1]) + 14, R.Y(st.fast.im[st.fast.im.length - 1]), { size: 20, color: c.coral, anchor: 'w', alpha: a2 * fin });
              g.md('ls', 'slow change: ends near zero', R.X(-0.12), R.Y(0.09), { size: 20, color: c.purple, anchor: 'e', alpha: a2 * fin });
            }
            // cue 4: how big the leak is (the precise slowness condition); cue 5: the conclusion, in the same place
            g.tex('leak', '|\\text{leak}| \\sim \\dfrac{\\text{coupling}}{\\text{gap frequency}} = \\dfrac{\\hbar\\,\\big|\\mel{\\psi_m}{\\dot H}{\\psi_n}\\big|}{(E_n - E_m)^2} \\ll 1', 640, 632, { size: 22, color: c.gold, alpha: a4 * (1 - a5) });
            g.md('cap', 'For a slow change, drop the sum: each coefficient keeps only its own term.', 640, 652, { size: 23, color: c.fg2, alpha: a5 });
          }
        },
        say: ['Look at the sum. Each coupling term carries a phase factor that spins at the gap frequency: E n minus E m, over h-bar.', 'If the Hamiltonian changes slowly, the size of the coupling, in gold, hardly changes during one turn. Added up over many turns, the positive and negative parts nearly cancel, like the fast term in Lesson 6.11.', 'On the right is the amplitude leaked into another level, drawn as a point in the complex plane.', 'For a slow change, in purple, it circles near the origin and ends near zero. For the same change made quickly, in coral, it ends far out.', 'How big is the leak? About the coupling, the matrix element of H dot over the gap, divided by the gap frequency. Keeping that small is the precise condition stated earlier.', 'So for a slow change, drop the sum. Each coefficient then changes only through its own term.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'What is left is a phase',
          lines: [
            { tex: '\\dot c_m \\approx -\\,c_m\\,\\braket{\\psi_m}{\\dot\\psi_m}', note: 'the sum dropped', at: 0 },
            { tex: '\\braket{\\psi_m}{\\psi_m} = 1 \\;\\Rightarrow\\; \\braket{\\psi_m}{\\dot\\psi_m} + \\braket{\\psi_m}{\\dot\\psi_m}^* = 0', note: 'differentiate; $\\braket{\\dot\\psi}{\\psi}$ is the conjugate of $\\braket{\\psi}{\\dot\\psi}$', at: 1 },
            { tex: '\\braket{\\psi_m}{\\dot\\psi_m} \\ \\text{is imaginary}', note: 'a number plus its conjugate is twice its real part', at: 2 },
            { tex: 'c_m(t) = c_m(0)\\,e^{i\\gamma_m(t)}, \\qquad \\gamma_m(t) = i\\int_0^t \\braket{\\psi_m}{\\dot\\psi_m}\\,\\dd t\'', note: 'separate variables (Lesson M4.1); $\\gamma_m$ is real', at: 3, box: true },
            { tex: '|c_m(t)|^2 = |c_m(0)|^2', note: 'the probabilities never change', at: 4 }
          ]
        },
        say: ['Keep only the term with n equal to m, whose phase factor is one and never spins. Each coefficient now obeys its own equation.', 'Differentiate the normalization, psi m with itself equals one. The two terms are the overlap and its conjugate, and they add to zero.', 'A number plus its conjugate is twice its real part. So the overlap is purely imaginary.', 'Separate the variables, as in Lesson M4.1: the solution is an exponential of the integrated rate. Because the rate is imaginary, the exponential is a pure phase, gamma m.', 'So every coefficient keeps its size. A system that starts in level n stays in level n, gathering only phases. That is the adiabatic theorem, and gamma is the second phase.'],
        hold: 1.5
      },
      {
        section: 'A spin in a turning field',
        show: {
          type: 'canvas', title: 'A spin in a magnetic field',
          draw(g, s) {
            const c = g.c, U8 = QM.u8, cx = 470, cy = 392, R = 200;
            const S = sphere(g, cx, cy, R);
            const n0 = U8.dir(40 * D2R, 20 * D2R);
            // the spin precesses about the field on a small cone (Rodrigues rotation about n0)
            const rot = (v, n, a) => { const ca = Math.cos(a), sa = Math.sin(a), d = v.x * n.x + v.y * n.y + v.z * n.z; return { x: v.x * ca + (n.y * v.z - n.z * v.y) * sa + n.x * d * (1 - ca), y: v.y * ca + (n.z * v.x - n.x * v.z) * sa + n.y * d * (1 - ca), z: v.z * ca + (n.x * v.y - n.y * v.x) * sa + n.z * d * (1 - ca) }; };
            const b0 = U8.dir(24 * D2R, 20 * D2R), wP = 2.2, pts = [];
            for (let k = 80; k >= 0; k--) pts.push(rot(b0, n0, wP * (s.T - 2.6 * k / 80)));
            U8.trail(g.ctx, S, pts, { color: c.teal, width: 2.4 });
            // cue 2: the path the field will follow, turning through 90 degrees, far more slowly
            const a2 = g.alpha(s, 2, 0.7);
            if (a2 > 0) {
              const arc = [];
              for (let k = 0; k <= 48; k++) { const v = U8.dir((40 + 90 * k / 48) * D2R, 20 * D2R); arc.push(S({ x: 1.18 * v.x, y: 1.18 * v.y, z: 1.18 * v.z })); }
              g.poly(arc.map(p => [p.x, p.y]), { color: c.gold, width: 2, alpha: 0.55 * a2 });
              const p1 = arc[arc.length - 3], p2 = arc[arc.length - 1];
              g.arrow(p1.x, p1.y, p2.x, p2.y, { color: c.gold, width: 2, head: 13, alpha: 0.75 * a2 });
            }
            const pf = arrowTo(g, cx, cy, S, { x: 1.18 * n0.x, y: 1.18 * n0.y, z: 1.18 * n0.z }, c.gold, 3.5);
            const pb = arrowTo(g, cx, cy, S, rot(b0, n0, wP * s.T), c.purple, 4.5);
            g.dot(pb.x, pb.y, { r: 7, color: c.purple });
            g.text('field', pf.x - 12, pf.y - 14, { font: 'heading', size: 22, color: c.gold, align: 'right' });
            g.text('spin', pb.x + 16, pb.y - 12, { font: 'heading', size: 22, color: c.purple });
            g.md('larmor', 'The spin precesses about the field at the Larmor frequency $\\omega_0$.', 760, cy - 110, { size: 25, color: c.fg2, anchor: 'w', width: 420, alpha: g.alpha(s, 0) });
            g.md('gap', 'Its two levels, along and against the field, are $\\hbar\\omega_0$ apart.', 760, cy - 10, { size: 25, color: c.fg2, anchor: 'w', width: 420, alpha: g.alpha(s, 1) });
            g.md('slowturn', 'Now let the field direction turn through $90^\\circ$, far more slowly than that.', 760, cy + 90, { size: 25, color: c.gold, anchor: 'w', width: 420, alpha: a2 });
          }
        },
        say: ['The cleanest example is a spin one half in a magnetic field. As in Lesson 4.13, the field makes the spin precess about the field direction at the Larmor frequency, omega naught.', 'Its two levels, spin along the field and against it, are separated by h-bar omega naught. So slow means slow compared with the precession.', 'Now let the direction of the field itself turn, far more slowly than that.'],
        ask: { q: 'A spin starts aligned with a magnetic field. The field then turns through $90^\\circ$, taking a thousand precession periods to do it. Where does the spin point afterward?', choices: ['Along the original field direction', 'Along the new field direction', 'Opposite to the new field direction', 'In a random direction, because precession scrambles it'], answer: 1, explain: 'The turn is slow compared with the precession, which sets the gap. The adiabatic theorem applies: the spin stays in the instantaneous eigenstate, aligned with the field, and follows it around.' }
      },
      {
        show: {
          type: 'canvas', title: 'The same loop at two speeds',
          draw(g, s) {
            const c = g.c, U8 = QM.u8, alpha = 60 * D2R;
            const dur = s.dur || 20, u = clamp01((s.T - 0.6) / (dur * 0.86));
            [[0.05, 330, 'slow'], [2, 950, 'fast']].forEach(([rate, cx], j) => {
              const cy = 352, R = 146, S = sphere(g, cx, cy, R, { fs: 15 });
              cone(g, S, alpha, c.gold, 2);
              const T = 1 / rate, t = u * T, M = j ? 160 : 420, pts = [], Fs = [];
              for (let k = 0; k <= M; k++) {
                const tk = t * k / M, sk = U8.spinOnCone(alpha, rate, tk);
                pts.push(QM.num.spin.bloch(sk));
                Fs.push([u * k / M, QM.num.spin.probUp(sk, U8.dir(alpha, TAU * u * k / M))]);
              }
              U8.trail(g.ctx, S, pts, { color: c.teal, width: 2.2 });
              const nf = U8.dir(alpha, TAU * u);
              arrowTo(g, cx, cy, S, { x: 1.15 * nf.x, y: 1.15 * nf.y, z: 1.15 * nf.z }, c.gold, 3);
              const pb = arrowTo(g, cx, cy, S, pts[pts.length - 1], c.purple, 4);
              g.dot(pb.x, pb.y, { r: 6, color: c.purple });
              const F = g.frame(cx - 190, 552, 380, 74, [0, 1], [0, 1]);
              g.grid(F, { yticks: [0, 1], xticks: false });
              g.path(F, Fs.map(p => p[0]), Fs.map(p => p[1]), { color: c.purple, width: 2.5 });
              g.text('overlap with the field-aligned state', F.x, F.y - 16, { size: 17, color: c.fg2 });
              g.text('one loop', F.x + F.w, F.y + F.h + 18, { font: 'mono', size: 14, color: c.fg3, align: 'right' });
            });
            g.md('lab0', '$\\omega = 0.05\\,\\omega_0$: one loop takes 20 precessions', 330, 146, { size: 24, color: c.fg, alpha: g.alpha(s, 1) });
            g.md('lab1', '$\\omega = 2\\,\\omega_0$: two loops per precession', 950, 146, { size: 24, color: c.fg, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here is the exact solution for a field that sweeps once around a cone, at two speeds.', 'On the left, the field goes around once in twenty precession periods. The spin rides along, wobbling only slightly, and its overlap with the field-aligned state stays close to one.', 'On the right, the field goes around twice in each precession period. The spin cannot keep up, and the overlap swings far from one.']
      },
      {
        section: 'The sudden limit',
        show: {
          type: 'eq', title: 'The sudden approximation',
          lines: [
            { tex: 'T_{\\text{change}} \\ll \\frac{\\hbar}{|E_m - E_n|}: \\quad \\Psi(\\text{just after}) = \\Psi(\\text{just before})', note: 'no time to respond', at: 1, size: 32 },
            { tex: 'P(\\text{new level } k) = \\big|\\braket{\\psi_k^{\\text{new}}}{\\Psi}\\big|^2', note: 'expand in the new eigenstates (Lesson 3.6)', at: 2, box: true },
            { tex: '\\text{field turned by } \\beta: \\quad P(\\text{spin along the new field}) = \\cos^2\\tfrac{\\beta}{2}', note: 'Lesson 4.12', at: 3, size: 32 }
          ]
        },
        say: ['The opposite limit is simple too. If the change is much faster than h-bar over the gaps, the state has no time to respond at all.', 'The state just after the change is the state just before it. That is the sudden approximation.', 'To find what happens next, expand that unchanged state in the eigenstates of the new Hamiltonian. The squared overlaps are the probabilities of each new level, as in a measurement.', 'For a spin whose field direction jumps through an angle beta, the probability of still being aligned with the field is cosine squared of beta over two. Turned slowly, it would stay one.'],
        ask: { q: 'A magnetic field is suddenly reversed, $\\beta = 180^\\circ$, while the spin was aligned with it. Just afterward, the spin is', choices: ['aligned with the new field', 'against the new field, so now in the other level', 'equally likely to be found either way', 'turned halfway, perpendicular to the field'], answer: 1, explain: 'In the sudden limit the state does not change, so the spin still points the old way, which is now against the field: the probability of being aligned is $\\cos^2(90^\\circ) = 0$. It has passed to the other level without moving. A slow reversal through intermediate directions would instead carry it along with the field.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Instantaneous eigenstates solve $H(t)\\psi_n = E_n(t)\\psi_n$ with $t$ frozen.',
            'Adiabatic theorem: change slow compared with $\\hbar$ over the gaps keeps the system in level $n$, with a dynamic phase $-\\frac1\\hbar\\int E_n\\,\\dd t$ and a second phase $\\gamma_n$.',
            'Why: the coupling between levels is $\\mel{\\psi_m}{\\dot H}{\\psi_n}/(E_n - E_m)$, and its phase spins at the gap frequency, so it averages away.',
            'A sudden change leaves the state as it was; the new levels’ probabilities are squared overlaps.'
          ]
        },
        say: ['To recap.', 'At each instant, a changing Hamiltonian has its own eigenstates, found with time frozen.', 'If the change is slow compared with h-bar over the gaps, the system stays in its level, gathering a dynamic phase and a second phase, gamma.', 'It works because the coupling between levels is the rate of change over the gap, and its phase spins too fast to build up.', 'A sudden change leaves the state unchanged. Next lesson: the second phase, which remembers the path the Hamiltonian took.']
      }
    ],
    explore: [
      {
        sim: 'adiabatic', title: 'A spin following a turning field',
        config: { mode: 'spin', rate: 0.05, alpha: PI / 3 },
        intro: 'A spin one-half sits in a magnetic field of fixed strength whose direction sweeps once around a cone of half-angle $\\alpha$. The simulation solves the Schrödinger equation in small steps, with $\\hbar = 1$ and $\\omega_0 = 2\\pi$, so the spin precesses about the field once per time unit. It starts aligned with the field. The purple curve is the overlap $F(t) = |\\braket{+\\vu n(t)}{\\psi(t)}|^2$ with the field-aligned state: $F = 1$ means perfect following. (The phase dial belongs to Lesson 6.14.)',
        tasks: [
          'With $\\omega/\\omega_0 = 0.05$ and $\\alpha = 60^\\circ$, predict whether the lowest overlap stays above 0.99. Run the loop and check **lowest $F$**.',
          'Speed up the field through $0.1$, $0.3$, $1$, and $3$. At roughly what rate does the lowest overlap drop below $0.9$? Watch the teal path stop tracing the gold cone.',
          'Return to $0.05$ and widen the cone to $\\alpha = 150^\\circ$. Does following get easier or harder? Compare **lowest $F$** with the narrow cone, and explain using how fast the field direction turns.',
          'Slow the rate to $0.01$. Predict how **lowest $F$** changes compared with $0.05$, then check. The leak into the other level shrinks quickly as the change slows.'
        ]
      },
      {
        sim: 'adiabatic', title: 'An expanding box',
        config: { mode: 'well', ratio: 3, tau: 6 },
        intro: 'The same simulation in its second mode. A particle starts in the ground state of an infinite well of width $L_0 = 1$, and the right wall moves out over a time $\\tau$ ($\\hbar = m = 1$). The gold outline is the ground state of the box at each instant; the bars give the probability of each level of the box as it is right then.',
        tasks: [
          'With $\\tau = 6$ and final width $3L_0$, watch the ground-state probability. Before the run ends, predict $\\langle H\\rangle / E_1(L_0)$ at the end, using $E_1 \\propto 1/L^2$.',
          'Drag $\\tau$ to the far left, so the wall jumps. Read **P(ground state now)** just after the jump, and explain why it is far below 1 even though the particle started in the ground state.',
          'Still sudden, compare $\\langle H\\rangle / E_1(L_0)$ right after the jump with the slow run. In the slow run the particle pushed on a retreating wall. Where did its energy go?',
          'Set the final width to $2L_0$ and find, by trying, the shortest $\\tau$ that keeps the ground-state probability above $0.99$. Compare it with $\\hbar/(E_2 - E_1)$ for the final box, about $0.27$ in these units.'
        ]
      }
    ],
    examples: [
      {
        title: 'Opening an atom trap slowly',
        prompt: 'A cold atom sits in the ground state of a harmonic trap, $H = \\dfrac{p^2}{2m} + \\tfrac12 m\\omega(t)^2x^2$. The trap frequency is lowered at a steady rate from $\\omega_i = 2\\pi\\times10.0$ kHz to $\\omega_f = 2\\pi\\times1.00$ kHz over a time $T$. (a) If the change is adiabatic, what is the final energy compared with the initial one? (b) How long must $T$ be? Use $\\mel{2}{x^2}{0} = \\sqrt2\\,\\hbar/2m\\omega$.',
        steps: [
          '**Adiabatic: the label stays.** The atom stays in the instantaneous ground state, $n = 0$, so its energy follows $E_0 = \\tfrac12\\hbar\\omega(t)$.',
          '**The final energy.** $E_0$ falls from $\\tfrac12\\hbar\\omega_i$ to $\\tfrac12\\hbar\\omega_f$: ten times lower. The atom ends up colder.',
          '**Compare a sudden release.** If $\\omega$ dropped instantly, the state would not change. Its kinetic energy, $\\tfrac14\\hbar\\omega_i$, would remain, and its potential energy would fall to $\\tfrac12 m\\omega_f^2\\cdot\\tfrac{\\hbar}{2m\\omega_i} = \\tfrac{\\hbar\\omega_f^2}{4\\omega_i}$: about $0.25\\,\\hbar\\omega_i$ in all, five times the adiabatic result.',
          '**What changes in $H$.** Only the spring term depends on time: $\\dot H = m\\omega\\dot\\omega\\,x^2$.',
          '**Which levels couple.** $x^2$ connects the ground state only to itself and to $n = 2$, so the gap that matters is $E_2 - E_0 = 2\\hbar\\omega$, and $\\mel{2}{\\dot H}{0} = m\\omega\\dot\\omega\\cdot\\dfrac{\\sqrt2\\,\\hbar}{2m\\omega} = \\dfrac{\\hbar\\dot\\omega}{\\sqrt2}$.',
          '**The condition.** $\\hbar\\cdot\\dfrac{\\hbar|\\dot\\omega|}{\\sqrt2} \\ll (2\\hbar\\omega)^2$, so $|\\dot\\omega| \\ll 4\\sqrt2\\,\\omega^2 \\approx 5.7\\,\\omega^2$.',
          '**The hardest moment.** The condition is tightest where $\\omega$ is smallest, at the end: $\\dfrac{\\omega_i - \\omega_f}{T} \\ll 5.7\\,\\omega_f^2$, so $T \\gg \\dfrac{2\\pi\\times9.00\\times10^{3}}{5.7\\,(2\\pi\\times1.00\\times10^{3})^2}$ s $= 0.25$ ms. A 10 ms ramp, forty times longer, is safely adiabatic.'
        ],
        takeaway: 'Find which levels the change couples, compute the matrix element of $\\dot H$, and compare $\\hbar|\\dot H_{mn}|$ with the gap squared at the moment the gap is smallest.'
      },
      {
        title: 'Switching a qubit fast or slow',
        prompt: 'A qubit has Hamiltonian $H = \\tfrac{\\hbar\\Omega}{2}\\,\\vu n\\cdot\\boldsymbol\\sigma$ with $\\Omega = 2\\pi\\times5.00$ GHz and $\\vu n = (\\sin\\theta, 0, \\cos\\theta)$: a spin in a field along $\\vu n$. It starts in its ground state with $\\theta = 0$. The control sets $\\theta$ to $50^\\circ$. Find the probability of ending in the new ground state if the switch takes (a) 1 ps, (b) 20 ns at a steady rate.',
        steps: [
          '**The levels.** The energies are $\\pm\\tfrac12\\hbar\\Omega$, so the gap is $\\hbar\\Omega$ and the gap time is $1/\\Omega = 32$ ps. The ground state is the spin pointing along $-\\vu n$.',
          '**(a) Sudden.** One picosecond is far shorter than 32 ps, so the state is unchanged. The old and new ground states point $50^\\circ$ apart, and by Lesson 4.12 the probability is $\\cos^2(25^\\circ) = 0.821$.',
          '**The slowness condition.** $\\dot H = \\tfrac{\\hbar\\Omega}{2}\\,\\dot\\theta\\,(\\partial_\\theta\\vu n)\\cdot\\boldsymbol\\sigma$. The vector $\\partial_\\theta\\vu n$ is a unit vector perpendicular to $\\vu n$, and it connects the two levels with a matrix element of size 1. So $\\hbar|\\dot H_{+-}| = \\tfrac12\\hbar^2\\Omega|\\dot\\theta|$, and $\\tfrac12\\hbar^2\\Omega|\\dot\\theta| \\ll (\\hbar\\Omega)^2$ means $|\\dot\\theta| \\ll 2\\Omega$.',
          '**(b) A 20 ns ramp.** $\\dot\\theta = 0.873\\ \\text{rad}/20\\ \\text{ns} = 4.4\\times10^{7}\\ \\text{s}^{-1}$, while $2\\Omega = 6.3\\times10^{10}\\ \\text{s}^{-1}$: a ratio of about $7\\times10^{-4}$. Adiabatic: the qubit stays in its ground state, $P \\approx 1$.',
          '**Where the crossover lies.** $\\dot\\theta \\approx 2\\Omega$ means a switch lasting about $0.873/(6.3\\times10^{10}\\ \\text{s}^{-1}) \\approx 14$ ps. Much faster is sudden; much slower is adiabatic; in between, neither approximation holds and the equation must be solved.',
          '**Interpret.** The same final Hamiltonian leaves an 18 percent error or almost none, depending only on how fast it was reached.'
        ],
        takeaway: 'Compare the switching time with $\\hbar$ over the gap. Far below it, use squared overlaps of the unchanged state; far above it, the system follows its level.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Slow or sudden', prompt: 'A system’s two lowest levels have $\\hbar/(E_2 - E_1) = 1$ ns. Which change of its Hamiltonian is adiabatic for a system starting in the ground state?', choices: ['A change lasting 1 fs', 'A change lasting 1 ps', 'A change lasting 1 ns', 'A change lasting 1 μs'], answer: 3, why: ['A femtosecond is far shorter than the gap time: sudden.', 'Still a thousand times shorter than the gap time: sudden.', 'Comparable to the gap time: neither limit applies.', 'A thousand gap times: slow enough, provided the levels never cross.'], hints: ['Slow means long compared with $\\hbar$ over the gap.'], solution: 'Adiabatic means the change takes much longer than $\\hbar/\\Delta E = 1$ ns. Only the microsecond change, a thousand times longer, qualifies. The femtosecond and picosecond changes are sudden, and the nanosecond change is in between, where neither approximation holds.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A sudden turn', prompt: 'A spin is aligned with a magnetic field. The field direction is suddenly turned through $60^\\circ$. What is the probability that the spin is now found aligned with the new field?', answer: 0.75, tolAbs: 0.002, hints: ['In the sudden limit the state does not change. Use $\\cos^2(\\beta/2)$ from Lesson 4.12.'], solution: 'The state is unchanged by a sudden turn, and the probability of finding a spin along a direction at angle $\\beta$ from it is $\\cos^2(\\beta/2) = \\cos^2 30^\\circ = 0.75$. A slow turn would have given 1.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'The gap time', prompt: 'Two levels are $2.0\\ \\mu$eV apart. What is the gap time $\\hbar/\\Delta E$, in nanoseconds? ($\\hbar = 6.582\\times10^{-16}$ eV·s.)', answer: 0.3291, tol: 0.01, units: 'ns', hints: ['Divide $\\hbar$ in eV·s by the gap in eV.'], solution: '$\\hbar/\\Delta E = (6.582\\times10^{-16}\\ \\text{eV·s})/(2.0\\times10^{-6}\\ \\text{eV}) = 3.3\\times10^{-10}$ s $= 0.33$ ns. A change of this Hamiltonian that takes many nanoseconds keeps the system in its level; one that takes picoseconds is sudden.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'How slow is slow', prompt: 'A proton spin in a $1.5$ T magnet precesses at $\\omega_0 = \\gamma_p B$, with $\\gamma_p = 2.675\\times10^{8}\\ \\text{rad s}^{-1}\\text{T}^{-1}$. You want to turn the field direction around a cone while keeping $\\omega/\\omega_0 \\le 0.01$. What is the largest allowed rotation frequency $f = \\omega/2\\pi$, in hertz?', answer: 6.386e5, tol: 0.02, units: 'Hz', hints: ['Find $\\omega_0$ first, then $\\omega_{\\max} = 0.01\\,\\omega_0$.', 'Divide by $2\\pi$ to turn an angular frequency into cycles per second.'], solution: '$\\omega_0 = (2.675\\times10^{8})(1.5) = 4.01\\times10^{8}$ rad/s, the familiar $f_0 = \\omega_0/2\\pi = 63.9$ MHz of a 1.5 T scanner. Then $\\omega_{\\max} = 4.01\\times10^{6}$ rad/s and $f_{\\max} = 6.39\\times10^{5}$ Hz, about 640 kHz. Any mechanical rotation of a magnet is far slower, so for nuclear spins it is always adiabatic.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A slowly opened trap', prompt: 'A trapped ion is in the level $n = 3$ of a harmonic trap with frequency $\\omega_i = 2\\pi\\times2.0$ MHz. The trap frequency is lowered slowly to $\\omega_f = 2\\pi\\times0.5$ MHz. What is the ion’s final energy, in units of $\\hbar\\omega_i$?', answer: 0.875, tol: 0.005, hints: ['Slowly means the label $n = 3$ stays fixed.', '$E_n = (n + \\tfrac12)\\hbar\\omega$.'], solution: 'By the adiabatic theorem the ion stays in $n = 3$, so its energy follows $E_3 = \\tfrac72\\hbar\\omega(t)$. At the end, $E_3 = 3.5\\,\\hbar\\omega_f = 3.5\\times0.25\\,\\hbar\\omega_i = 0.875\\,\\hbar\\omega_i$, a quarter of the starting $3.5\\,\\hbar\\omega_i$. The energy drops in the same ratio as the frequency.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Concepts', prompt: 'Which statements are true? Select all that apply.', choices: ['Instantaneous eigenstates are exact solutions of the time-dependent Schrödinger equation.', 'Under a slow change, the probability of each instantaneous level stays fixed.', 'A sudden change leaves the wave function unchanged at the moment of the change.', 'If two levels cross during the change, the adiabatic theorem guarantees the system follows its level through the crossing.', 'The dynamic phase grows if the same change is made more slowly.'], answer: [1, 2, 4], hints: ['Recall what the derivation dropped, and what it needed the gap for.'], solution: '(1) False: they solve the eigenvalue equation with $t$ frozen, not the time-dependent equation. (2) True: $|c_m(t)|^2 = |c_m(0)|^2$ once the coupling sum is dropped. (3) True: with no time to respond, the state is the same just before and just after. (4) False: the coupling $\\mel{\\psi_m}{\\dot H}{\\psi_n}/(E_n - E_m)$ blows up where the gap closes, so no change is slow enough there. (5) True: $\\theta_n = -\\frac1\\hbar\\int E_n\\,\\dd t$ grows with the time taken.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Adiabatic passage', prompt: 'Magnetic resonance uses adiabatic passage to flip spins. A proton spin sits in a large field $B_0\\vu z$ plus a weak field $B_1 = 0.100$ mT rotating in the $x$–$y$ plane at angular frequency $\\omega$. In the frame rotating with $B_1$, the spin feels the static effective field $\\vb B_{\\text{eff}} = \\delta\\,\\vu z + B_1\\vu x$, with $\\delta = B_0 - \\omega/\\gamma$. Sweeping $\\omega$ through resonance turns $\\vb B_{\\text{eff}}$ from $+\\vu z$ to $-\\vu z$, and a spin that follows it is flipped. If $\\delta$ changes steadily at the rate $R = |\\dd\\delta/\\dd t|$, find the largest $R$, in mT/s, for which the direction of $\\vb B_{\\text{eff}}$ never turns faster than 1 percent of the spin’s precession rate $\\gamma B_{\\text{eff}}$. Use $\\gamma = 2.675\\times10^{8}\\ \\text{s}^{-1}\\text{T}^{-1}$.', answer: 26.75, tol: 0.01, units: 'mT/s', hints: ['If $\\theta$ is the angle of $\\vb B_{\\text{eff}}$ from $\\vu z$, then $\\cot\\theta = \\delta/B_1$, so the field direction turns at $|\\dot\\theta| = \\dfrac{RB_1}{\\delta^2 + B_1^2}$.', 'Divide by $\\gamma B_{\\text{eff}} = \\gamma\\sqrt{\\delta^2 + B_1^2}$ and find where the ratio is largest.'], solution: 'From $\\cot\\theta = \\delta/B_1$, $|\\dot\\theta| = \\dfrac{RB_1}{\\delta^2 + B_1^2}$, while the spin precesses at $\\gamma\\sqrt{\\delta^2 + B_1^2}$. Their ratio, $\\dfrac{RB_1}{\\gamma(\\delta^2 + B_1^2)^{3/2}}$, is largest at resonance, $\\delta = 0$, where the effective field is weakest and turns fastest; there it equals $R/\\gamma B_1^2$. Requiring $R/\\gamma B_1^2 \\le 0.01$ gives $R \\le 0.01\\,\\gamma B_1^2 = 0.01(2.675\\times10^{8})(1.00\\times10^{-4})^2$ T/s $= 0.0268$ T/s, or 26.8 mT/s. Away from resonance the condition is easy to meet: the whole difficulty is concentrated where the gap between the two spin states is smallest.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Where the leak comes from', prompt: 'A Hamiltonian is constant, then changes at a steady rate for a time $T$, then is constant again. During the change the coupling $\\kappa = \\braket{\\psi_m}{\\dot\\psi_n}$ is a constant, and the gap $E_n - E_m = \\hbar\\omega_g$ stays fixed; before and after, $\\kappa = 0$. The system starts in level $n$. (a) Use the lecture’s equation for $\\dot c_m$, with $c_n \\approx 1$ and $c_m$ small, to show that after the change $|c_m| = \\dfrac{2|\\kappa|}{\\omega_g}\\Big|\\sin\\dfrac{\\omega_g T}{2}\\Big|$, and that this never exceeds $2\\hbar\\,\\big|\\mel{\\psi_m}{\\dot H}{\\psi_n}\\big|/(E_n - E_m)^2$. (b) The total change is fixed, so $\\kappa = K/T$ for a constant $K$. Show that doubling $T$ lowers the largest possible leaked probability by a factor of four. (c) Show that $c_m$ is the difference of two terms, one from each end of the change, and explain why switching the change on and off smoothly leaks far less.', hints: ['With $c_n \\approx 1$, the equation becomes $\\dot c_m \\approx -\\kappa\\,e^{i(\\theta_n - \\theta_m)}$, and with a fixed gap $\\theta_n - \\theta_m = -\\omega_g t$.', 'Integrate from $0$ to $T$ with $c_m(0) = 0$, and use $|e^{ix} - 1| = 2|\\sin\\tfrac{x}{2}|$ from Lesson 6.11.', 'For (c), look at what the coupling does at $t = 0$ and $t = T$. For a coupling that rises and falls smoothly from zero, integrate by parts.'], solution: '(a) With $c_n \\approx 1$ and $c_m$ small, the term $c_m\\braket{\\psi_m}{\\dot\\psi_m}$ is a product of small quantities and can be dropped, leaving $\\dot c_m \\approx -\\kappa\\,e^{i(\\theta_n - \\theta_m)}$. With a fixed gap, $\\theta_n - \\theta_m = -\\frac1\\hbar\\int_0^t (E_n - E_m)\\,\\dd t\' = -\\omega_g t$. Integrating from 0, with $c_m(0) = 0$:\n$$c_m(T) = -\\kappa\\int_0^T e^{-i\\omega_g t}\\,\\dd t = -\\kappa\\,\\frac{e^{-i\\omega_g T} - 1}{-i\\omega_g} = \\frac{\\kappa}{i\\omega_g}\\big(e^{-i\\omega_g T} - 1\\big).$$\nIts size is $\\dfrac{|\\kappa|}{\\omega_g}\\big|e^{-i\\omega_g T} - 1\\big| = \\dfrac{2|\\kappa|}{\\omega_g}\\Big|\\sin\\dfrac{\\omega_g T}{2}\\Big|$. The sine is at most 1, and $\\kappa = \\mel{\\psi_m}{\\dot H}{\\psi_n}/(E_n - E_m)$ with $\\omega_g = (E_n - E_m)/\\hbar$, so $|c_m| \\le 2\\hbar\\,\\big|\\mel{\\psi_m}{\\dot H}{\\psi_n}\\big|/(E_n - E_m)^2$: the lecture’s estimate of the leak, with a factor of 2.\n\n(b) $|c_m|^2 = \\dfrac{4K^2}{(\\omega_g T)^2}\\sin^2\\dfrac{\\omega_g T}{2} \\le \\dfrac{4K^2}{(\\omega_g T)^2}$. Doubling $T$ divides this ceiling by 4. The leak itself oscillates with $T$, and is zero whenever the change lasts a whole number of gap periods $2\\pi/\\omega_g$.\n\n(c) The result is $c_m = \\dfrac{\\kappa}{i\\omega_g}e^{-i\\omega_g T} - \\dfrac{\\kappa}{i\\omega_g}$: one term carries the phase at the end of the change, the other the phase at its start. In between, each full turn of the phase cancels itself, so nothing else survives. The two terms exist because the coupling jumps from 0 to $\\kappa$ when the change starts and back to 0 when it stops. If instead $\\kappa(t)$ rises smoothly from zero and falls smoothly back, integrating by parts gives $c_m = -\\dfrac{1}{i\\omega_g}\\displaystyle\\int_0^T \\dot\\kappa(t)\\,e^{-i\\omega_g t}\\,\\dd t$ with no end terms. The new integrand is again a slowly varying quantity times a fast phase, so it cancels in the same way, now leaving terms of order $\\dot\\kappa/\\omega_g^2$. For a switch-on lasting a time $\\tau$, $\\dot\\kappa \\sim \\kappa/\\tau$, so the leak shrinks by a further factor of order $1/(\\omega_g\\tau)$. That is why the slow change in the lecture’s picture, whose coupling rose and fell smoothly, ended so close to zero.' }
    ],
    keyIdeas: [
      'A Hamiltonian that changes in time has, at each instant, instantaneous eigenstates $\\psi_n(t)$ and energies $E_n(t)$, found by solving $H(t)\\psi_n = E_n\\psi_n$ with $t$ frozen.',
      'Adiabatic theorem: if the change is slow compared with $\\hbar$ over the energy gaps, and no levels cross, a system that starts in $\\psi_n$ stays in $\\psi_n(t)$, multiplied by a dynamic phase $e^{-\\frac{i}{\\hbar}\\int E_n\\dd t}$ and a second phase $e^{i\\gamma_n}$.',
      'The coupling between levels is $\\braket{\\psi_m}{\\dot\\psi_n} = \\mel{\\psi_m}{\\dot H}{\\psi_n}/(E_n - E_m)$, and it carries a phase spinning at the gap frequency, so under slow change it averages away. Precisely: $\\hbar|\\mel{\\psi_m}{\\dot H}{\\psi_n}| \\ll (E_m - E_n)^2$.',
      'The term that remains, $-c_m\\braket{\\psi_m}{\\dot\\psi_m}$, is imaginary, so it only changes the phase: $\\gamma_m = i\\int\\braket{\\psi_m}{\\dot\\psi_m}\\dd t$.',
      'A sudden change leaves the state as it was. The probabilities of the new levels are the squared overlaps of the old state with the new eigenstates.'
    ],
    equations: [
      { label: 'Instantaneous eigenstates', tex: 'H(t)\\,\\psi_n(t) = E_n(t)\\,\\psi_n(t)' },
      { label: 'Adiabatic theorem', tex: '\\Psi(t) \\approx e^{i\\theta_n(t)}\\,e^{i\\gamma_n(t)}\\,\\psi_n(t), \\qquad \\theta_n = -\\frac{1}{\\hbar}\\int_0^t E_n\\,\\dd t\'' },
      { label: 'Coupling between levels', tex: '\\braket{\\psi_m}{\\dot\\psi_n} = \\frac{\\mel{\\psi_m}{\\dot H}{\\psi_n}}{E_n - E_m}' },
      { label: 'Slowness condition', tex: '\\hbar\\,\\big|\\mel{\\psi_m}{\\dot H}{\\psi_n}\\big| \\ll (E_m - E_n)^2' },
      { label: 'Sudden approximation', tex: 'P_k = \\big|\\braket{\\psi_k^{\\text{new}}}{\\Psi_{\\text{before}}}\\big|^2' }
    ],
    terms: [
      { term: 'Instantaneous eigenstate', def: 'An eigenstate $\\psi_n(t)$ of $H(t)$, found by treating the time $t$ as a fixed number.' },
      { term: 'Adiabatic change', def: 'A change of the Hamiltonian slow enough, compared with $\\hbar$ over the energy gaps, that the system stays in its instantaneous level.' },
      { term: 'Adiabatic theorem', def: 'The statement that under adiabatic change a system starting in $\\psi_n(0)$ is found in $\\psi_n(t)$ later, up to phase factors.' },
      { term: 'Dynamic phase', def: 'The phase $\\theta_n = -\\frac1\\hbar\\int E_n\\,\\dd t$ that a state collects in proportion to its energy and the time elapsed.' },
      { term: 'Sudden approximation', def: 'For a change much faster than $\\hbar$ over the relevant gaps, the wave function is left unchanged by the change itself.' },
      { term: 'Level crossing', def: 'A moment when two instantaneous energies become equal. Near it, no change is slow enough for the adiabatic theorem.' }
    ],
    further: [
      'The theorem was proved by Born and Fock in 1928. The phase $\\gamma_n$ was long assumed to be removable by choosing the phases of the eigenstates; Lesson 6.14 shows why, around a closed loop, it is not.',
      'What happens at a crossing that is only narrowly avoided is described by the Landau–Zener formula, which gives the probability of jumping between levels when they are swept past each other at a steady rate.',
      'In a box whose width $L$ changes slowly, the label $n$ stays fixed, so the product $Lp_n = n\\pi\\hbar$ of the width and the size of the momentum stays fixed too. Classically, $2Lp$ is the action of the bouncing motion. In the early quantum theory, Ehrenfest proposed that the quantities to be quantized are exactly such adiabatic invariants.'
    ]
  });
  // =====================================================================================
  // 6.14  Berry's phase
  // =====================================================================================
  QM.lesson({
    id: 'q6l14',
    title: 'Berry’s phase',
    hook: 'A phase that depends only on the path through parameter space.',
    objectives: [
      'Separate the phase of an adiabatically carried state into a dynamic part and a geometric part, and show that the geometric part depends only on the path.',
      'Write Berry’s phase as a line integral in parameter space, and show that around a closed loop no choice of phase convention can change it.',
      'Compute $\\gamma_\\pm = \\mp\\tfrac12\\Omega$ for a spin one-half following a field around a loop, using the solid angle.',
      'Explain how a geometric phase is measured, and recognize the Aharonov–Bohm phase $q\\Phi/\\hbar$ as another geometric phase.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 6 · Lesson 6.14', title: 'Berry’s phase', sub: 'A phase that remembers the path, not the time' },
        say: ['The adiabatic theorem left us with two phases. One counts time. The other was a mystery.', 'This lesson shows that the second phase is geometric: it depends only on the route the Hamiltonian takes, never on how long the trip lasts.', 'It closes our unit on approximation methods with a result that is exact in the slow limit, and surprising.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two phases: one counts time, one does not', 'The second phase as an integral along a path', 'Closed loops: Berry’s phase, and why it is physical', 'A spin around a cone: half the solid angle', 'Measuring it, and the Aharonov–Bohm phase'] },
        say: ['Here is the plan.', 'We compare the two phases of the adiabatic theorem, and how each depends on time.', 'We rewrite the second as an integral along a path through parameter space.', 'Around a closed path it becomes Berry’s phase, which no choice of convention can remove.', 'We compute it for a spin, and find half a solid angle.', 'Then we see how it is measured, and meet a famous cousin, the Aharonov Bohm phase.'],
        hold: 1
      },
      {
        section: 'Two phases',
        show: {
          type: 'eq', title: 'Two phases from the adiabatic theorem',
          lines: [
            { tex: '\\Psi(t) \\approx e^{i\\theta_n(t)}\\,e^{i\\gamma_n(t)}\\,\\psi_n(t)', note: 'Lesson 6.13', at: 1, box: true },
            { tex: '\\theta_n(t) = -\\frac{1}{\\hbar}\\int_0^t E_n(t\')\\,\\dd t\'', note: 'dynamic: grows with the time taken', at: 2 },
            { tex: '\\gamma_n(t) = i\\int_0^t \\braket{\\psi_n}{\\pdv{\\psi_n}{t\'}}\\,\\dd t\'', note: 'the second phase; real, because the overlap is imaginary', at: 3 }
          ]
        },
        say: ['Start from the adiabatic theorem.', 'A system that starts in the n-th instantaneous eigenstate stays there, multiplied by two phase factors.', 'The dynamic phase, theta, adds up the energy over time. Make the same change twice as slowly, and it doubles.', 'The second phase, gamma, came from the overlap of the eigenstate with its own rate of change. That overlap is imaginary, so gamma is real. What does gamma depend on?']
      },
      {
        show: {
          type: 'eq', title: 'The time drops out', size: 'sm',
          lines: [
            { tex: 'H = H(\\vb R), \\qquad \\vb R = (R_1, R_2, \\ldots)', note: 'parameters: a field direction, a wall position', at: 1 },
            { tex: '\\pdv{\\psi_n}{t} = \\nabla_{\\!R}\\,\\psi_n\\cdot\\dv{\\vb R}{t}', note: 'chain rule', at: 2 },
            { tex: '\\gamma_n = i\\int_0^t \\braket{\\psi_n}{\\nabla_{\\!R}\\psi_n}\\cdot\\dv{\\vb R}{t\'}\\,\\dd t\' = i\\int_{\\vb R(0)}^{\\vb R(t)} \\braket{\\psi_n}{\\nabla_{\\!R}\\psi_n}\\cdot\\dd\\vb R', note: 'a line integral along the path', at: 3, box: true },
            { tex: '\\text{twice as slow:} \\quad \\theta_n \\to 2\\theta_n, \\qquad \\gamma_n \\ \\text{unchanged}', at: 4 }
          ]
        },
        say: ['The key is to ask why the Hamiltonian changes.', 'It changes because some parameters change: the direction of a magnetic field, or the position of a wall. Collect them into a vector, capital R, which moves along a path.', 'The eigenstates depend on time only through R. So by the chain rule, the time derivative of psi n is its gradient with respect to R, dotted into the velocity of R.', 'Put this into gamma. The velocity times d t is just d R, a step along the path. Time has dropped out, leaving a line integral along the path through parameter space.', 'In words: go along the same path twice as slowly, and the dynamic phase doubles, but the geometric phase stays exactly the same.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Twice as slow, the same geometric phase',
          draw(g, s) {
            const c = g.c, U8 = QM.u8, alpha = 60 * D2R, gEnd = -PI * (1 - Math.cos(alpha));
            const t0 = s.cues[1] || 0, end = (s.dur || 18) - 1.2;
            const u = s.cue >= 1 ? clamp01((s.T - t0) / Math.max(4, end - t0)) : 0;
            const cx = 250, cy = 400, R = 150, S = sphere(g, cx, cy, R, { cap: alpha, fs: 15 });
            cone(g, S, alpha, c.gold, 2);
            const nf = U8.dir(alpha, TAU * u);
            arrowTo(g, cx, cy, S, { x: 1.15 * nf.x, y: 1.15 * nf.y, z: 1.15 * nf.z }, c.gold, 3.5);
            g.text('dynamic phase', 760, 182, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            g.text('geometric phase', 1030, 182, { font: 'heading', size: 22, color: c.fg2, align: 'center' });
            [[20, 300], [40, 516]].forEach(([Tl, y], j) => {
              const a = g.alpha(s, j === 0 ? 1 : 2, 0.5);
              const dyn = -PI * Tl * u, geo = gEnd * u;
              U8.dial(g.ctx, 760, y, 68, c, { labels: false });
              U8.dial(g.ctx, 1030, y, 68, c, { labels: false });
              U8.needle(g.ctx, 760, y, 62, dyn, { color: c.sky, width: 3.5, head: 13, alpha: a });
              U8.needle(g.ctx, 1030, y, 62, gEnd, { color: c.gold, width: 2, head: 10, alpha: 0.45 * a });
              U8.needle(g.ctx, 1030, y, 62, geo, { color: c.purple, width: 3.5, head: 13, alpha: a });
              g.text(mnus((dyn / TAU).toFixed(1)) + ' turns', 760, y + 92, { font: 'mono', size: 17, color: c.sky, align: 'center', alpha: a });
              g.text(mnus(geo.toFixed(2)) + ' rad', 1030, y + 92, { font: 'mono', size: 17, color: c.purple, align: 'center', alpha: a });
              g.md('row' + j, 'loop in ' + Tl + '  \nprecessions', 660, y, { size: 21, color: c.fg2, anchor: 'e', alpha: a });
            });
            g.md('end', 'end point $-\\pi/2$', 1030, 650, { size: 21, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here are both phases for a field that sweeps slowly around a cone, at two speeds.', 'In the top row the loop takes twenty precession periods, in the bottom row forty. The dynamic phase dials spin, and the slower trip spins twice as many turns.', 'The geometric phase dials creep along together, and stop at the same angle. That final angle is a property of the loop alone.']
      },
      {
        section: 'Closed loops',
        show: {
          type: 'eq', title: 'A phase convention, and closed loops', size: 'sm',
          lines: [
            { tex: '\\psi_n \\;\\to\\; \\psi_n\' = e^{i\\chi(\\vb R)}\\,\\psi_n', note: 'still an eigenstate, for any real function $\\chi$', at: 0 },
            { tex: '\\braket{\\psi_n\'}{\\nabla_{\\!R}\\psi_n\'} = \\braket{\\psi_n}{\\nabla_{\\!R}\\psi_n} + i\\,\\nabla_{\\!R}\\chi', note: 'product rule; $\\braket{\\psi_n}{\\psi_n} = 1$', at: 1 },
            { tex: '\\gamma_n\' = \\gamma_n - \\big[\\chi(\\vb R_{\\text{end}}) - \\chi(\\vb R_{\\text{start}})\\big]', note: '$i\\cdot i = -1$; a gradient integrates to its end values', at: 2 },
            { tex: '\\gamma_n(C) = i\\oint_C \\braket{\\psi_n}{\\nabla_{\\!R}\\psi_n}\\cdot\\dd\\vb R', note: 'Berry’s phase for a closed loop $C$: unchanged, up to whole turns', at: 3, box: true }
          ]
        },
        say: ['There is a catch. An eigenstate is defined only up to a phase. Multiply psi n by e to the i chi, where chi may depend on R, and it is still an eigenstate.', 'Redo the overlap with the new state. The product rule gives the old overlap, plus i times the gradient of chi, because psi n is normalized.', 'So gamma shifts by minus the change in chi from start to end. On an open path, a suitable chi can make gamma anything, so there it means nothing.', 'On a closed loop, the start and the end are the same point. The new eigenstate must be single valued there, so chi returns to its value, up to whole turns, and gamma cannot change.', 'This closed-loop phase is Berry’s phase; Michael Berry showed how general it is in nineteen eighty four. In words: around a loop, the geometric phase is a real property of the path.'],
        hold: 1
      },
      {
        section: 'A spin around a cone',
        show: {
          type: 'eq', title: 'Berry’s phase for a spin', size: 'sm',
          lines: [
            { tex: '\\ket{+\\vu n} = \\cos\\tfrac{\\alpha}{2}\\,\\ket{\\uparrow} + e^{i\\varphi}\\sin\\tfrac{\\alpha}{2}\\,\\ket{\\downarrow}', note: 'spin along a field at polar angle $\\alpha$, azimuth $\\varphi$ (Lesson 4.12)', at: 1 },
            { tex: '\\pdv{}{\\varphi}\\ket{+\\vu n} = i\\,e^{i\\varphi}\\sin\\tfrac{\\alpha}{2}\\,\\ket{\\downarrow}', note: 'around a cone, only $\\varphi$ changes', at: 2 },
            { tex: '\\Big\\langle{+\\vu n}\\,\\Big|\\,\\pdv{}{\\varphi}{+\\vu n}\\Big\\rangle = e^{-i\\varphi}\\sin\\tfrac{\\alpha}{2}\\cdot i\\,e^{i\\varphi}\\sin\\tfrac{\\alpha}{2} = i\\sin^2\\tfrac{\\alpha}{2}', note: 'the bra conjugates; only the $\\ket{\\downarrow}$ parts meet', at: 3 },
            { tex: '\\gamma_+ = i\\int_0^{2\\pi} i\\sin^2\\tfrac{\\alpha}{2}\\,\\dd\\varphi = -2\\pi\\sin^2\\tfrac{\\alpha}{2} = -\\pi(1 - \\cos\\alpha)', note: 'double angle: $2\\sin^2\\tfrac{\\alpha}{2} = 1 - \\cos\\alpha$', at: 4, box: true }
          ]
        },
        say: ['Now compute it for a spin one half. A field of fixed strength sweeps slowly, once around a cone of half angle alpha about the z axis.', 'The state aligned with a field at polar angle alpha and azimuth phi is this combination of up and down, from Lesson 4.12.', 'Around the cone only phi changes. Differentiating brings down i from the exponential, and only the down part depends on phi.', 'Now the overlap. The bra conjugates its coefficients, and up and down are orthogonal, so only the down parts meet. The phases cancel, leaving i sine squared of alpha over two.', 'Integrate around the loop, from zero to two pi. The two factors of i make minus one, and the double angle identity turns two sine squared into one minus cosine.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Half the solid angle',
          draw(g, s) {
            const c = g.c, U8 = QM.u8;
            let al = 40 * D2R;
            if (s.cue >= 2) al = (40 + 50 * g.U.easeInOut((s.T - s.cues[2]) / 5.5)) * D2R;
            const cx = 400, cy = 400, R = 200, S = sphere(g, cx, cy, R, { cap: al, capAlpha: 0.2 });
            cone(g, S, al, c.gold, 2.5);
            const nf = U8.dir(al, 0.9 * s.T);
            arrowTo(g, cx, cy, S, { x: 1.15 * nf.x, y: 1.15 * nf.y, z: 1.15 * nf.z }, c.gold, 3.5);
            g.tex('al', '\\alpha = ' + Math.round(al / D2R) + '^\\circ', cx, cy + R + 46, { size: 28, color: c.fg2 });
            const Om = TAU * (1 - Math.cos(al)), gm = -Om / 2;
            g.tex('sa', '\\Omega = \\int_0^{2\\pi}\\!\\!\\int_0^{\\alpha}\\sin\\theta\\,\\dd\\theta\\,\\dd\\varphi = 2\\pi(1 - \\cos\\alpha)', 960, 190, { size: 26, alpha: g.alpha(s, 0) });
            g.tex('om', '\\Omega = ' + Om.toFixed(2) + ' \\qquad \\gamma_+ = -\\tfrac12\\Omega = ' + mnus(gm.toFixed(2)), 960, 250, { size: 28, color: c.purple, alpha: g.alpha(s, 1) });
            const dx = 960, dy = 420, dr = 100, a1 = g.alpha(s, 1);
            U8.dial(g.ctx, dx, dy, dr, c, { labels: false });
            U8.needle(g.ctx, dx, dy, dr * 0.94, gm, { color: c.purple, width: 4, head: 15, alpha: a1 });
            g.tex('d0', '0', dx + dr + 14, dy, { size: 24, color: c.fg3, anchor: 'w' });
            g.tex('d1', '-\\pi/2', dx, dy + dr + 16, { size: 24, color: c.fg3, anchor: 'n' });
            g.tex('d2', '-\\pi', dx - dr - 14, dy, { size: 24, color: c.fg3, anchor: 'e' });
            g.md('flip', 'At $\\alpha = 90^\\circ$: $\\gamma_+ = -\\pi$, so the state returns multiplied by $-1$.', dx, 620, { size: 24, color: c.fg, width: 440, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Compare with the solid angle of Lesson M6.2. The cap inside a cone of half angle alpha covers a solid angle of two pi times, one minus cosine alpha.', 'So the Berry phase of the aligned spin is exactly minus one half of the solid angle enclosed by the loop of field directions. The same steps for the opposite state give plus one half.', 'Widen the cone, and the phase grows. When the field sweeps the whole equator, the cap is half the sphere, the solid angle is two pi, and the phase is minus pi.', 'The spin comes back multiplied by minus one. For any closed loop, not only a cone, the phase is minus half the enclosed solid angle; worked example one checks one.'],
        ask: { q: 'A field sweeps once, slowly, around a cone of half-angle $60^\\circ$. What is the Berry phase of the field-aligned spin state?', choices: ['$-\\pi/2$', '$-\\pi$', '$-\\pi/3$', '$-2\\pi/3$'], answer: 0, explain: '$\\Omega = 2\\pi(1 - \\cos 60^\\circ) = \\pi$, so $\\gamma_+ = -\\tfrac12\\Omega = -\\pi/2$. The cap is a quarter of the whole sphere, whose solid angle is $4\\pi$.' }
      },
      {
        section: 'Seeing the phase',
        show: {
          type: 'eq', title: 'What an experiment can see',
          lines: [
            { tex: '\\Psi(0) = a\\ket{+\\vu n} + b\\ket{-\\vu n}', note: 'a superposition of the two levels', at: 1 },
            { tex: '\\Psi(T) = a\\,e^{i\\theta_+}e^{-i\\Omega/2}\\ket{+\\vu n} + b\\,e^{i\\theta_-}e^{+i\\Omega/2}\\ket{-\\vu n}', note: 'each level gathers its own phases', at: 2, size: 32 },
            { tex: '\\text{relative geometric phase: } -\\Omega', note: 'an overall phase is invisible; a relative phase interferes', at: 3, box: true },
            { tex: '\\text{loop run backward:} \\quad \\Omega \\to -\\Omega, \\qquad \\theta_\\pm \\ \\text{unchanged}', note: 'how the two can be separated', at: 4 }
          ]
        },
        say: ['Can this phase be seen? An overall phase multiplies the whole state and changes no probability, as Lesson 1.2 showed.', 'So put the spin in a superposition of its two levels.', 'Carried around the loop, each part gathers its own dynamic phase and its own geometric phase: minus half the solid angle for one, plus half for the other.', 'Their difference, minus the full solid angle, is a relative phase, and relative phases show up in interference.', 'To separate it from the dynamic phase, run the same loop backward. The geometric phase changes sign, and the dynamic phase does not.'],
        hold: 1
      },
      {
        section: 'Aharonov and Bohm',
        show: {
          type: 'canvas', title: 'A phase from a field the particle never touches',
          draw(g, s) {
            const c = g.c;
            const src = [190, 372], scr = 900, sol = [545, 372], top = [545, 205], bot = [545, 539];
            const curve = (k, t) => { const q = k ? bot : top, m = 1 - t; return [m * m * src[0] + 2 * m * t * q[0] + t * t * scr, m * m * src[1] + 2 * m * t * q[1] + t * t * src[1]]; };
            [0, 1].forEach(k => { const pts = []; for (let i = 0; i <= 60; i++) pts.push(curve(k, i / 60)); g.poly(pts, { color: c.fg3, width: 2 }); });
            // electrons travelling along both paths
            for (let j = 0; j < 6; j++) { const t = ((s.T * 0.35 + j / 6) % 1); [0, 1].forEach(k => { const p = curve(k, t); g.dot(p[0], p[1], { r: 5, color: c.sky }); }); }
            g.circle(sol[0], sol[1], 30, { fill: '#17171B', color: c.potentialLine, width: 2 });
            g.tex('phi', '\\Phi', sol[0], sol[1], { size: 30, color: c.gold });
            g.dot(src[0], src[1], { r: 9, color: c.fg2 });
            g.text('source', src[0], src[1] + 34, { size: 19, color: c.fg2, align: 'center' });
            g.md('b0', '$\\vb B = 0$ along both paths', sol[0], 152, { size: 22, color: c.fg2, alpha: g.alpha(s, 0) });
            // flux grows from cue 1; the fringes slide
            const flux = s.cue >= 1 ? 0.22 * (s.T - s.cues[1]) : 0, delta = TAU * flux;
            g.line(scr, 196, scr, 548, { color: c.axis, width: 2 });
            const Fp = g.frame(scr + 24, 196, 230, 352, [0, 2.1], [-1, 1]);
            for (let i = 0; i < 88; i++) {
              const y = -1 + 2 * (i + 0.5) / 88, I = 1 + Math.cos(9 * y - delta);
              g.rect(scr + 4, Fp.Y(y) - 2.2, 16, 4.4, { fill: '#F8F8F8', alpha: 0.06 + 0.42 * I });
            }
            const ys = [], Is = [];
            for (let i = 0; i <= 200; i++) { const y = -1 + 2 * i / 200; ys.push(y); Is.push(1 + Math.cos(9 * y - delta)); }
            g.path(Fp, Is, ys, { color: c.purple, width: 2.5 });
            g.text('intensity', Fp.x + Fp.w / 2, Fp.y - 18, { size: 18, color: c.fg2, align: 'center' });
            g.tex('fl', '\\Phi = ' + flux.toFixed(2) + '\\,h/q', Fp.x + Fp.w / 2, 600, { size: 26, color: c.gold, alpha: g.alpha(s, 1) });
            g.tex('dphi', '\\Delta\\varphi = \\dfrac{q\\Phi}{\\hbar}', 545, 600, { size: 32, color: c.fg, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Geometric phases appear far beyond spins. Here electrons pass on either side of a long, thin coil of wire, a solenoid. Outside it, the magnetic field is zero.', 'Yet as the magnetic flux inside changes, the interference fringes on the screen slide over. The two paths differ in phase by the charge times the enclosed flux, over h-bar.', 'Deriving this needs the vector potential of electromagnetism, which this course does not develop, so we take the result as given.', 'Aharonov and Bohm predicted it in nineteen fifty nine, and experiments confirm it. Like Berry’s phase, it depends only on how the paths wind around the flux, not on how fast the electrons move.']
      },
      {
        show: {
          type: 'cards', title: 'Where geometric phases appear', cols: 3,
          cards: [
            { k: 'SPINS AND NEUTRONS', head: 'Half the solid angle', body: 'Polarized neutrons and nuclear spins carried around loops of field directions show $\\gamma_\\pm = \\mp\\tfrac12\\Omega$.', at: 1 },
            { k: 'LIGHT', head: 'A coiled fiber', body: 'Light’s polarization turns by the solid angle traced by the fiber’s direction as it coils.', at: 2 },
            { k: 'MOLECULES', head: 'A sign change', body: 'Carry the nuclei around a point where two electronic levels meet, and the electronic state returns with a minus sign (Problem 9).', at: 3 }
          ]
        },
        say: ['Geometric phases turn up wherever something is carried around a loop.', 'Polarized neutrons and nuclear spins, carried around loops of field directions, show half the solid angle, just as we found.', 'Light sent through a coiled optical fiber has its polarization turned by the solid angle traced by the fiber’s direction.', 'And in molecules, carrying the nuclei around a point where two electronic levels meet flips the sign of the electronic state, an effect seen in molecular spectra.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The phase of a slowly carried state has a dynamic part, $-\\frac1\\hbar\\int E_n\\,\\dd t$, and a geometric part that depends only on the path.',
            'Around a closed loop, $\\gamma_n(C) = i\\oint_C\\braket{\\psi_n}{\\nabla_{\\!R}\\psi_n}\\cdot\\dd\\vb R$ is Berry’s phase: no choice of phase convention changes it.',
            'For a spin one-half following a field slowly, $\\gamma_\\pm = \\mp\\tfrac12\\Omega$: half the enclosed solid angle.',
            'Relative geometric phases show up in interference. The Aharonov–Bohm phase $q\\Phi/\\hbar$ is another geometric phase.'
          ]
        },
        say: ['To recap.', 'The phase of a slowly carried state splits in two: a dynamic phase that counts time, and a geometric phase that depends only on the path.', 'Around a closed loop the geometric phase is Berry’s phase, which no choice of phase convention can remove.', 'For a spin following a field, it is minus half the enclosed solid angle, as long as the change is slow enough for the adiabatic theorem.', 'Relative geometric phases show up in interference, and the Aharonov Bohm phase is the same idea for a charge circling a flux. That completes approximation methods. Next comes scattering.']
      }
    ],
    explore: [
      {
        sim: 'adiabatic', title: 'Berry’s phase for a spin',
        config: { mode: 'spin', rate: 0.05, alpha: PI / 3 },
        intro: 'A spin one-half sits in a magnetic field of fixed strength whose direction sweeps once around a cone of half-angle $\\alpha$. The simulation solves the Schrödinger equation in small steps, with $\\hbar = 1$ and $\\omega_0 = 2\\pi$, so the spin precesses about the field once per time unit. It starts aligned with the field. The dial compares the measured geometric phase (the total phase minus the dynamic phase $-\\omega_0 t/2$) with Berry’s value $-\\tfrac12\\Omega$, in gold.',
        tasks: [
          'With $\\omega/\\omega_0 = 0.05$ and $\\alpha = 60^\\circ$, predict the geometric phase before the loop finishes, then compare the dial with $-\\pi(1 - \\cos 60^\\circ)$.',
          'Slow the rate to $0.01$ and run again. The dynamic phase grows fivefold. Predict whether the gap between the measured geometric phase and $-\\pi/2$ grows or shrinks, then check.',
          'Speed up to $\\omega/\\omega_0 = 0.3$. How far is the measured phase from $-\\tfrac12\\Omega$ now? Why should the formula fail once the following is imperfect?',
          'Return to a slow rate and set $\\alpha = 90^\\circ$, so the field sweeps the equator. Predict the measured phase. A phase of $-\\pi$ means the state comes back multiplied by $-1$.',
          'Set $\\alpha = 120^\\circ$, below the equator. Predict the phase from $-\\pi(1 - \\cos\\alpha)$, then bring your answer into the range from $-\\pi$ to $\\pi$ by adding a whole turn. Compare with the dial.'
        ]
      }
    ],
    examples: [
      {
        title: 'A loop that is not a cone',
        prompt: 'A field direction is steered slowly from the $+z$ axis down to $+x$, then along the equator to $+y$, then back up to $+z$. Find the Berry phase of the spin state aligned with the field. What changes if the loop runs the other way, or twice?',
        steps: [
          '**The rule.** For any closed loop of field directions, $\\gamma_+ = -\\tfrac12\\Omega$, where $\\Omega$ is the solid angle the loop encloses. Only the enclosed region matters, not the shape of the path.',
          '**The region.** The three legs are quarter circles, and together they bound one octant of the sphere.',
          '**The solid angle.** The whole sphere is $4\\pi$, so an octant is $\\Omega = 4\\pi/8 = \\pi/2$. Check with the corner angles of the spherical triangle: three right angles, and the area of a spherical triangle is the sum of its angles minus $\\pi$: $3\\cdot\\tfrac{\\pi}{2} - \\pi = \\tfrac{\\pi}{2}$.',
          '**The phase.** $\\gamma_+ = -\\tfrac12\\cdot\\tfrac{\\pi}{2} = -\\tfrac{\\pi}{4}$.',
          '**Check, the two meridians.** Along a meridian only the polar angle $\\vartheta$ changes, and $\\big\\langle +\\vu n\\big|\\partial_\\vartheta(+\\vu n)\\big\\rangle = -\\tfrac12\\cos\\tfrac\\vartheta2\\sin\\tfrac\\vartheta2 + \\tfrac12\\sin\\tfrac\\vartheta2\\cos\\tfrac\\vartheta2 = 0$. Those legs contribute nothing.',
          '**Check, the equator.** There $\\vartheta = \\pi/2$, so $\\big\\langle +\\vu n\\big|\\partial_\\varphi(+\\vu n)\\big\\rangle = i\\sin^2\\tfrac{\\pi}{4} = \\tfrac{i}{2}$, and $\\varphi$ runs from $0$ to $\\pi/2$: $\\gamma_+ = i\\displaystyle\\int_0^{\\pi/2}\\tfrac{i}{2}\\,\\dd\\varphi = -\\tfrac{\\pi}{4}$. It agrees.',
          '**Direction and repetition.** Run backward, $z \\to y \\to x \\to z$, every leg reverses: $\\gamma_+ = +\\pi/4$. Go around twice and the phase doubles: $-\\pi/2$.'
        ],
        takeaway: 'For a spin, Berry’s phase is pure geometry: find the solid angle the loop of field directions encloses, mind the direction, and halve it.'
      },
      {
        title: 'Dynamic and geometric phases for an electron spin',
        prompt: 'An electron sits in a $0.10$ T magnetic field whose direction is swept once around a cone of half-angle $30^\\circ$, taking $1.0$ ms per loop. Take $g = 2$, so the spin precesses at $\\omega_0 = eB/m_e$, with $e/m_e = 1.759\\times10^{11}$ C/kg. (a) Is the motion adiabatic? (b) Find the geometric phase of the spin state aligned with the field. (c) Compare it with the dynamic phase.',
        steps: [
          '**Precession rate.** $\\omega_0 = (1.759\\times10^{11})(0.10)\\ \\text{s}^{-1} = 1.76\\times10^{10}$ rad/s, a precession period of $2\\pi/\\omega_0 = 0.36$ ns.',
          '**(a) Rotation rate of the field.** $\\omega = 2\\pi/(1.0\\ \\text{ms}) = 6.3\\times10^{3}$ rad/s, so $\\omega/\\omega_0 \\approx 3.6\\times10^{-7}$. The field turns through a negligible angle during each precession: extremely adiabatic.',
          '**The solid angle.** $\\Omega = 2\\pi(1 - \\cos30^\\circ) = 2\\pi(0.1340) = 0.842$ sr.',
          '**(b) The geometric phase.** $\\gamma_+ = -\\tfrac12\\Omega = -0.421$ rad for the state along the field. The opposite state gets $+0.421$ rad.',
          '**(c) The dynamic phase.** The electron’s magnetic moment points opposite its spin, so the state along the field has the higher energy, $+\\tfrac12\\hbar\\omega_0$, and $\\theta_+ = -\\tfrac12\\omega_0T = -\\tfrac12(1.76\\times10^{10})(1.0\\times10^{-3}) = -8.8\\times10^{6}$ rad.',
          '**Compare.** The dynamic phase is about twenty million times larger, and it depends on $B$ and on $T$: take 2 ms per loop and it doubles. The geometric phase depends only on the $30^\\circ$ cone.',
          '**What can be measured.** Between the two spin states the relative geometric phase is $\\gamma_+ - \\gamma_- = -\\Omega = -0.842$ rad. Comparing loops run in opposite directions cancels the huge dynamic phase and leaves twice this.'
        ],
        takeaway: 'Judge adiabaticity by comparing the turning rate with the precession rate. The geometric phase is a modest number set by the shape of the path; the dynamic phase is a huge number set by its duration.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'What changes it', prompt: 'A spin follows a slowly turning magnetic field once around a closed loop of directions. Which single change alters the geometric phase it gathers?', choices: ['Taking twice as long to complete the loop', 'Doubling the strength of the field', 'Widening the cone of directions the field sweeps', 'Going around at a nonuniform speed'], answer: 2, why: ['This doubles the dynamic phase, but the path of directions is the same, so the geometric phase is unchanged.', 'This changes the energies and the dynamic phase. As long as the motion stays adiabatic, the geometric phase depends only on the directions visited.', 'A wider cone encloses a larger solid angle, and $\\gamma = -\\tfrac12\\Omega$ grows with it.', 'Speed along the path never enters the line integral $i\\oint\\langle\\psi|\\nabla_R\\psi\\rangle\\cdot\\dd\\vb R$.'], hints: ['Ask which of these changes the path on the sphere of field directions, as opposed to the timing or the energies.'], solution: 'The geometric phase is a line integral along the loop, so it depends only on the loop. For a spin it is $-\\tfrac12\\Omega$, half the solid angle enclosed. Only widening the cone changes $\\Omega$. The other changes alter the dynamic phase, or nothing at all.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Solid angle', prompt: 'A field direction sweeps once around a cone about the $z$ axis. For what half-angle $\\alpha$ is the Berry phase of the field-aligned spin state equal to $-\\pi/3$? Give $\\alpha$ in degrees.', answer: 48.19, tol: 0.005, units: 'degrees', hints: ['Use $\\gamma_+ = -\\tfrac12\\Omega = -\\pi(1 - \\cos\\alpha)$.'], solution: 'Set $-\\pi(1 - \\cos\\alpha) = -\\pi/3$, so $1 - \\cos\\alpha = 1/3$ and $\\cos\\alpha = 2/3$. Then $\\alpha = \\arccos(2/3) = 48.19^\\circ$. Check: the cap has $\\Omega = 2\\pi/3$, one sixth of the whole sphere.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'A sign flip', prompt: 'A spin follows a slowly turning field once around the equator, $\\alpha = 90^\\circ$. Leaving out the dynamic phase, its state returns multiplied by:', choices: ['$1$', '$-1$', '$i$', '$-i$'], answer: 1, why: ['That would need a solid angle that is a multiple of $4\\pi$.', 'Correct: $\\Omega = 2\\pi$, so $e^{i\\gamma} = e^{-i\\pi} = -1$.', 'That corresponds to $\\gamma = \\pi/2$.', 'That corresponds to $\\gamma = -\\pi/2$, a cone of half-angle $60^\\circ$.'], hints: ['The equator encloses half of the sphere. What is $\\Omega$, and what is $e^{-i\\Omega/2}$?'], solution: 'The equator bounds a hemisphere, $\\Omega = 2\\pi$, so $\\gamma_+ = -\\pi$ and the state comes back as $e^{-i\\pi} = -1$ times itself (after the dynamic phase is removed). A minus sign is invisible for an isolated spin, but it shows up when the state interferes with a reference that did not make the trip.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Aharonov–Bohm', prompt: 'What enclosed magnetic flux gives a phase difference of $\\pi$ between the two paths of an electron (charge $e$) in an Aharonov–Bohm experiment? Give the answer in units of $10^{-15}$ Wb. Use $h = 6.626\\times10^{-34}$ J·s and $e = 1.602\\times10^{-19}$ C.', answer: 2.068, tol: 0.005, units: '× 10⁻¹⁵ Wb', hints: ['Set $e\\Phi/\\hbar = \\pi$, so $\\Phi = \\pi\\hbar/e = h/2e$.'], solution: '$e\\Phi/\\hbar = \\pi$ gives $\\Phi = \\pi\\hbar/e = h/2e = (6.626\\times10^{-34})/(2\\times1.602\\times10^{-19})$ Wb $= 2.068\\times10^{-15}$ Wb. A flux of $h/e$, twice this, shifts the fringes by one full fringe.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A small flux', prompt: 'The two paths of an electron interferometer pass on either side of a thin coil. Inside the coil the magnetic field is $1.0$ mT across a cross-section of $1.0\\ \\mu\\text{m}^2$; outside it the field is zero. What phase difference, in radians, does the flux add between the two paths? Use $e = 1.602\\times10^{-19}$ C and $\\hbar = 1.055\\times10^{-34}$ J·s.', answer: 1.519, tol: 0.02, units: 'rad', hints: ['The flux is the field times the area it fills: $\\Phi = BA$, with $A$ the coil’s cross-section.', 'Then $\\Delta\\varphi = e\\Phi/\\hbar$.'], solution: '$\\Phi = (1.0\\times10^{-3}\\ \\text{T})(1.0\\times10^{-12}\\ \\text{m}^2) = 1.0\\times10^{-15}$ Wb, and $\\Delta\\varphi = e\\Phi/\\hbar = (1.602\\times10^{-19})(1.0\\times10^{-15})/(1.055\\times10^{-34}) = 1.52$ rad, about a quarter of a fringe. Tiny fluxes give measurable shifts, which is why this effect could be tested at all.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Concepts', prompt: 'Which statements about Berry’s phase are true? Select all that apply.', choices: ['Along an open path, the geometric phase can be changed by redefining the phases of the eigenstates.', 'Around a closed loop, the geometric phase does not depend on how fast the loop is traversed, as long as the motion stays adiabatic.', 'Reversing the direction of the loop reverses the sign of the geometric phase.', 'For a spin, the geometric phase grows with the strength of the field.', 'An overall phase of a single isolated state can be measured directly.'], answer: [0, 1, 2], hints: ['Recall the effect of $\\psi \\to e^{i\\chi}\\psi$, and what the line integral depends on.'], solution: '(1) True: $\\gamma$ shifts by $-[\\chi(\\text{end}) - \\chi(\\text{start})]$, which a suitable $\\chi$ makes anything. (2) True: time drops out of the line integral. (3) True: every $\\dd\\vb R$ changes sign. (4) False: the strength sets the energies and the dynamic phase; the geometric phase depends only on the directions visited. (5) False: overall phases change no probability; only relative phases are measurable, by interference.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Below the equator', prompt: 'A field sweeps slowly around a cone of half-angle $\\alpha = 120^\\circ$, with increasing azimuth. Find the Berry phase $\\gamma_+$ of the field-aligned spin state, expressed between $-\\pi$ and $\\pi$, in radians.', answer: 1.5708, tolAbs: 0.005, units: 'rad', hints: ['$\\gamma_+ = -\\pi(1 - \\cos\\alpha)$, with $\\cos120^\\circ = -\\tfrac12$.', 'A phase is defined up to whole turns, so add $2\\pi$ to land in the range.'], solution: '$\\gamma_+ = -\\pi(1 - \\cos 120^\\circ) = -\\pi(1 + \\tfrac12) = -\\tfrac{3\\pi}{2}$. Adding a whole turn, $-\\tfrac{3\\pi}{2} + 2\\pi = \\tfrac{\\pi}{2} = 1.571$ rad. **Check:** the same loop encloses the southern cap, of solid angle $2\\pi(1 - \\cos60^\\circ) = \\pi$, traversed in the opposite sense as seen from the south pole, which gives $+\\tfrac12\\pi$. Both views agree, as they must, since the two caps add to $4\\pi$ and $-\\tfrac12\\cdot4\\pi = -2\\pi$ is a whole turn.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A loop with two circles', prompt: 'A field direction is steered slowly along a closed path: down a meridian from polar angle $30^\\circ$ to $60^\\circ$, once around the $60^\\circ$ circle of latitude with increasing azimuth, back up the same meridian to $30^\\circ$, and once around the $30^\\circ$ circle with decreasing azimuth. Find the Berry phase of the field-aligned spin state, in radians.', answer: -1.1499, tolAbs: 0.005, units: 'rad', hints: ['Use $\\langle +\\vu n|\\partial_\\varphi(+\\vu n)\\rangle = i\\sin^2(\\vartheta/2)$ and $\\langle +\\vu n|\\partial_\\vartheta(+\\vu n)\\rangle = 0$, so only the circles contribute.', 'Each circle gives $\\mp2\\pi\\sin^2(\\vartheta/2)$, with the sign set by its direction. The two meridian legs cancel anyway, since they retrace each other.'], solution: 'On a circle of latitude, $\\gamma = i\\int i\\sin^2\\tfrac{\\vartheta}{2}\\,\\dd\\varphi = -\\sin^2\\tfrac{\\vartheta}{2}\\,\\Delta\\varphi$. The $60^\\circ$ circle, with $\\Delta\\varphi = +2\\pi$: $-2\\pi\\sin^2 30^\\circ = -\\pi/2 = -1.5708$. The $30^\\circ$ circle, with $\\Delta\\varphi = -2\\pi$: $+2\\pi\\sin^2 15^\\circ = 0.4209$. The meridian legs give nothing. Total: $\\gamma_+ = -1.1499$ rad. **Check with the solid angle:** the path encloses the band between the two circles, $\\Omega = 2\\pi(\\cos30^\\circ - \\cos60^\\circ) = 2.300$ sr, and $-\\tfrac12\\Omega = -1.150$ rad.' },
      { id: 'p9', level: 3, type: 'open', tag: 'A sign from a loop', prompt: 'A two-level system has the real Hamiltonian $H = \\varepsilon\\,(\\cos\\theta\\,\\sigma_z + \\sin\\theta\\,\\sigma_x)$: the spin Hamiltonian with the field confined to the $x$–$z$ plane, as near a point where two molecular energy levels meet. (a) Show that the lower eigenvector can be taken real, $\\big(-\\sin\\tfrac\\theta2,\\ \\cos\\tfrac\\theta2\\big)$, and that following it continuously as $\\theta$ goes once around, from $0$ to $2\\pi$, brings it back as minus itself. (b) Show that this sign agrees with the spin result $\\gamma = \\mp\\tfrac12\\Omega$ for the loop of field directions involved. (c) For a real eigenvector $\\langle\\psi|\\dot\\psi\\rangle = 0$, so the integral formula for $\\gamma$ seems to give zero. Resolve the paradox.', hints: ['Check the eigenvector at $\\theta = 0$, then use $\\sin\\theta\\cos\\tfrac\\theta2 - \\cos\\theta\\sin\\tfrac\\theta2 = \\sin\\tfrac\\theta2$.', 'The Berry formula assumes eigenvectors that return to themselves around the loop. Multiply the real eigenvector by $e^{i\\theta/2}$ to make it single-valued, and compute $\\langle\\psi|\\partial_\\theta\\psi\\rangle$ again.'], solution: '(a) With $s = \\sin\\tfrac\\theta2$ and $c = \\cos\\tfrac\\theta2$, $H\\,(-s, c) = \\varepsilon\\big(c\\sin\\theta - s\\cos\\theta,\\ -s\\sin\\theta - c\\cos\\theta\\big) = \\varepsilon(s, -c) = -\\varepsilon\\,(-s, c)$, so $(-s, c)$ is the lower eigenvector, with eigenvalue $-\\varepsilon$, and it is real. It changes continuously with $\\theta$, and at $\\theta = 2\\pi$ it is $(-\\sin\\pi, \\cos\\pi) = (0, -1)$, minus its starting value $(0, 1)$.\n\n(b) The field direction $(\\sin\\theta, 0, \\cos\\theta)$ runs once around a great circle, which encloses half the sphere, $\\Omega = 2\\pi$. The spin result gives $\\gamma = \\mp\\pi$ for the two states, and $e^{\\mp i\\pi} = -1$: the same sign change.\n\n(c) The formula $\\gamma = i\\oint\\langle\\psi|\\partial_\\theta\\psi\\rangle\\,\\dd\\theta$ assumes eigenvectors that return to themselves, so that the integral captures the whole difference between the final and initial states. The real choice does not return to itself; it comes back as $-\\psi$, and that sign is the geometric phase, carried by the endpoint instead of the integral. With the single-valued choice $e^{i\\theta/2}(-s, c)$, $\\langle\\psi|\\partial_\\theta\\psi\\rangle = \\tfrac i2$, so $\\gamma = i\\oint\\tfrac i2\\,\\dd\\theta = -\\pi$, and $e^{-i\\pi} = -1$: the same sign change, now carried by the integral. Any real Hamiltonian carried around a point where two levels meet shows this sign change, and molecules show it when their nuclei move around a crossing of two electronic energy surfaces.' }
    ],
    keyIdeas: [
      'A slowly carried state gathers a dynamic phase $-\\frac1\\hbar\\int E_n\\,\\dd t$, which depends on how long the change takes, and a geometric phase $\\gamma_n = i\\int\\braket{\\psi_n}{\\nabla_R\\psi_n}\\cdot\\dd\\vb R$, which depends only on the path through parameter space.',
      'Along an open path the geometric phase depends on how the eigenstates’ phases are chosen. Around a closed loop it does not (up to whole turns): that is Berry’s phase $\\gamma_n(C)$.',
      'For a spin one-half following a field, $\\gamma_\\pm = \\mp\\tfrac12\\Omega$, half the solid angle the loop of field directions encloses, for any loop. The result needs the following to be adiabatic.',
      'Only relative phases are measurable. The two spin levels differ by $-\\Omega$, and reversing the loop flips the geometric phase while leaving the dynamic phase alone.',
      'The Aharonov–Bohm phase $q\\Phi/\\hbar$ between paths that encircle a magnetic flux is another geometric phase, present even where the field on the paths is zero.'
    ],
    equations: [
      { label: 'Dynamic phase', tex: '\\theta_n(t) = -\\frac{1}{\\hbar}\\int_0^t E_n(t\')\\,\\dd t\'' },
      { label: 'Berry’s phase', tex: '\\gamma_n(C) = i\\oint_C \\braket{\\psi_n}{\\nabla_{\\!R}\\,\\psi_n}\\cdot\\dd\\vb R' },
      { label: 'Spin one-half around a loop', tex: '\\gamma_\\pm = \\mp\\tfrac12\\,\\Omega, \\qquad \\Omega_{\\text{cone}} = 2\\pi(1 - \\cos\\alpha)' },
      { label: 'Aharonov–Bohm phase', tex: '\\Delta\\varphi = \\frac{q\\,\\Phi}{\\hbar}' }
    ],
    terms: [
      { term: 'Parameter space', def: 'The space of the parameters $\\vb R$ that control a Hamiltonian, such as the direction of a magnetic field.' },
      { term: 'Geometric phase', def: 'The phase $\\gamma_n = i\\int\\braket{\\psi_n}{\\nabla_R\\psi_n}\\cdot\\dd\\vb R$ that an adiabatically carried eigenstate gathers, depending only on the path through parameter space.' },
      { term: 'Berry phase', def: 'The geometric phase $\\gamma_n(C)$ gathered around a closed loop $C$. It does not depend on how the eigenstates’ phases are chosen, up to multiples of $2\\pi$.' },
      { term: 'Phase convention', def: 'The free choice of the overall phase of each eigenstate, $\\psi_n \\to e^{i\\chi(\\vb R)}\\psi_n$, which changes no physical prediction.' },
      { term: 'Solid angle', def: 'The area a set of directions covers on the unit sphere, in steradians. A cone of half-angle $\\alpha$ covers $2\\pi(1 - \\cos\\alpha)$, and the whole sphere $4\\pi$.' },
      { term: 'Aharonov–Bohm effect', def: 'The phase shift $q\\Phi/\\hbar$ between two paths of a charge that encircle a magnetic flux $\\Phi$, even where the magnetic field along the paths is zero.' }
    ],
    further: [
      'M. V. Berry, “Quantal phase factors accompanying adiabatic changes,” *Proceedings of the Royal Society of London A* 392, 45 (1984): the paper that identified the geometric phase in general.',
      'The geometric phase of a spin is the line integral of a vector field on the sphere of directions. By Stokes’s theorem it equals the flux of that field’s curl through the enclosed cap, which is $-\\tfrac12$ per unit solid angle: the field of a magnetic monopole in parameter space.',
      'In the simulation, compare the measured geometric phase at several slow rates. The small gap from $-\\tfrac12\\Omega$ shrinks roughly in proportion to $\\omega/\\omega_0$.'
    ]
  });
})();
