/* Part I · Unit M4 · Differential equations. Lessons M4.1 to M4.6.
   Canvas scenes draw in the 1280 × 720 stage; all motion is a pure function of the scene state s. */
(function () {
  'use strict';
  const PI = Math.PI;

  // ======================================================================= M4.1
  QM.lesson({
    id: 'm4l1',
    title: 'What a differential equation is',
    hook: 'An equation for an unknown function, solved by exponentials and pinned down by a starting value.',
    objectives: [
      'Say what it means for a function to solve a differential equation, and check a proposed solution by substituting it.',
      'Solve $y\' = ky$ two ways, by a guess and by separating variables, and fix the constant from an initial condition.',
      'Use exponential growth and decay, including the half-life $T = \\ln 2/\\gamma$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.1', title: 'What a differential equation is', sub: 'Equations whose unknown is a function, and the starting value that picks one solution' },
        say: ['Welcome to the unit on differential equations.', 'Nearly every law of physics, quantum mechanics included, is written as a differential equation.', 'In this lesson we meet the simplest one, solve it two ways, and learn to check any answer.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Equations whose unknown is a function', 'The equation $y\' = ky$, solved by a guess', 'The same equation, solved by separating variables', 'A starting value picks one solution from a family', 'Growth, decay, and half-lives'] },
        say: ['Here is the plan.', 'First, what it means for the unknown in an equation to be a whole function.', 'Then the simplest example, y prime equals k y, solved with an inspired guess.', 'Then the same equation again, by a method called separation of variables.', 'Then why one extra fact, a starting value, is needed to pick out a single answer.', 'And finally, what the answer says about growth, decay, and half-lives.'],
        hold: 1
      },
      {
        section: 'A new kind of equation',
        show: {
          type: 'eq', title: 'The unknown is a function',
          lines: [
            { tex: 'x^2 = 4 \\quad\\Longrightarrow\\quad x = 2 \\ \\text{ or } \\ x = -2', note: 'algebra: the unknown is a number', at: 1 },
            { tex: 'y\'(x) = 3\\,y(x)', note: 'a differential equation: the unknown is a function $y(x)$', at: 2 },
            { tex: '\\text{slope at } x \\;=\\; 3 \\times \\text{height at } x, \\quad \\text{for every } x', at: 3 },
            { tex: 'y\' = \\dv{y}{x}', note: 'first order: the highest derivative present is the first', at: 4 }
          ]
        },
        say: ['Start with something familiar.', 'In algebra, an equation such as x squared equals four has an unknown number. Its solutions are two and minus two.', 'A differential equation has an unknown function, and relates it to its own derivatives. For example, y prime equals three y.', 'It says that at every x, the slope of the graph is three times its height. Solving it means finding every function for which that holds at every x.', 'Here y prime means d y d x. An equation whose highest derivative is the first is called first order.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Checking a candidate: substitute it',
          lines: [
            { tex: '\\text{Try } y = x^2: \\qquad y\' = 2x, \\qquad 3y = 3x^2', at: 1 },
            { tex: '2x \\neq 3x^2 \\ \\text{ for most } x \\quad\\Longrightarrow\\quad \\text{not a solution}', at: 2 },
            { tex: '\\text{Try } y = e^{3x}: \\qquad y\' = 3e^{3x}, \\qquad 3y = 3e^{3x}', note: 'chain rule', at: 3 },
            { tex: '\\text{equal for every } x \\quad\\Longrightarrow\\quad \\text{a solution}', at: 4, box: true }
          ]
        },
        say: ['First, how to check a proposed answer: substitute it into both sides, and compare.', 'Try y equals x squared. The left side, y prime, is two x. The right side, three y, is three x squared.', 'These agree only at x equals zero and x equals two thirds, not at every x. So x squared is not a solution.', 'Now try y equals e to the three x. Its derivative, by the chain rule, is three e to the three x, and so is three y.', 'The sides agree at every x, so e to the three x is a solution. Checking is easy even when solving is hard.'],
        ask: { q: 'Is $y = 5e^{3x}$ also a solution of $y\' = 3y$?', choices: ['Yes, for every $x$', 'No: the factor 5 spoils it', 'Only at $x = 0$', 'Only if the 5 is replaced by a 3'], answer: 0, explain: 'Substitute: $y\' = 15e^{3x}$ and $3y = 3 \\cdot 5e^{3x} = 15e^{3x}$. The two sides agree for every $x$. Any constant times a solution of this equation is again a solution.' }
      },
      {
        show: {
          type: 'sim', title: 'A picture of the equation: the slope field', sim: 'm4Slope', rect: { x: 200, y: 118, w: 880, h: 552 },
          config: {
            eq: 'ky', k: 0.5, field: false, xr: [-3, 3], yr: [-3, 3],
            script: [
              { at: 0, probes: [[-1.5, 2], [1, -1], [2, 0.6]] },
              { at: 1, fieldA: 1, dur: 1.2 },
              { at: 2, probeA: 0, curves: [[0, 1]] },
              { at: 3, curves: [[0, 1], [0, 2], [0, 0.4], [0, -0.6], [0, -1.6]] }
            ]
          }
        },
        say: ['Here is a picture of a first-order equation. Take y prime equals k y, where k is a constant, here one half. At each point, it names a slope: half the height.', 'Draw a short segment with that slope at many points, and you get a slope field. The segments are flat along the horizontal axis, where y is zero, and steeper far from it.', 'A solution is a curve that follows the segments everywhere, like a leaf carried by a current. Here is the one through height one at x equals zero.', 'Start at another height and you follow another curve: every starting point has its own solution.'],
        hold: 1
      },
      {
        section: 'Solving by a guess',
        show: {
          type: 'eq', title: 'Solving by a guess',
          lines: [
            { tex: 'y = e^{rx}', note: 'the guess, with $r$ a number to be found', at: 0 },
            { tex: 'y\' = r\\,e^{rx}', note: 'chain rule', at: 1 },
            { tex: 'r\\,e^{rx} = k\\,e^{rx}', note: 'substitute both into $y\' = ky$', at: 2 },
            { tex: 'r = k', note: 'divide by $e^{rx}$, which is never zero', at: 3 },
            { tex: 'y = C\\,e^{kx}', note: 'any constant $C$ times the solution also works', at: 4, box: true }
          ]
        },
        say: ['Now to find the solutions. We need a function whose derivative is a multiple of itself, as exponentials are. So guess y equals e to the r x, with r unknown.', 'Differentiate with the chain rule: y prime is r times e to the r x.', 'Substitute both into the equation: r e to the r x must equal k e to the r x.', 'An exponential is never zero, so we may divide both sides by it. That leaves r equals k.', 'So e to the k x is a solution, and so is any constant C times it. But could there be other solutions? A second method answers that.'],
        hold: 1
      },
      {
        section: 'Separating the variables',
        show: {
          type: 'eq', title: 'Solving by separating the variables',
          lines: [
            { tex: '\\dv{y}{x} = k\\,y', at: 0 },
            { tex: '\\frac{1}{y}\\,\\dv{y}{x} = k', note: 'divide by $y$ (for now, assume $y \\neq 0$)', at: 1 },
            { tex: '\\int \\frac{1}{y}\\,\\dv{y}{x}\\,\\dd x = \\int k\\,\\dd x', note: 'integrate both sides with respect to $x$', at: 2 },
            { tex: '\\int \\frac{\\dd y}{y} = \\int k\\,\\dd x', note: 'substitution: $y\'\\,\\dd x = \\dd y$', at: 3 },
            { tex: '\\ln|y| = kx + c', note: 'one constant $c$ collects both constants of integration', at: 4, box: true }
          ]
        },
        say: ['A second method works even where no guess comes to mind. Start again from d y d x equals k y.', 'Collect everything involving y on the left by dividing both sides by y. For now, assume y is not zero.', 'Now integrate both sides with respect to x.', 'On the left, the substitution rule turns y prime d x into d y. Now every y is on one side and every x on the other: the variables are separated.', 'Both integrals are standard: the natural log of the absolute value of y, and k x. Their two constants of integration combine into one, called c.']
      },
      {
        show: {
          type: 'eq', title: 'Freeing $y$',
          lines: [
            { tex: '\\ln|y| = kx + c', at: 0 },
            { tex: '|y| = e^{kx + c} = e^{c}\\,e^{kx}', note: 'exponentiate both sides; $e^{a+b} = e^a e^b$', at: 1 },
            { tex: 'y = \\pm e^{c}\\,e^{kx} = C\\,e^{kx}', note: 'the sign and $e^c$ merge into one constant $C$', at: 2 },
            { tex: 'y = 0: \\quad 0 = k \\cdot 0 \\ \\checkmark', note: 'the case we set aside is $C = 0$', at: 3 },
            { tex: 'y(x) = C\\,e^{kx}, \\qquad C \\text{ any constant}', at: 4, box: true }
          ]
        },
        say: ['To free y, undo the logarithm by exponentiating both sides.', 'The exponential of k x plus c splits into e to the c, times e to the k x.', 'Dropping the absolute value puts a plus or minus sign in front. Combine the sign and e to the c into a single constant, capital C.', 'We divided by y earlier, so check y equals zero separately. Both sides are then zero, so it works: that is the case C equals zero.', 'Both methods agree, and the second shows there is nothing else: every solution of y prime equals k y is C e to the k x. Practice problem nine checks this without ever dividing by y.', 'In words: when a quantity changes at a rate proportional to its own size, it is an exponential.'],
        hold: 1.5
      },
      {
        section: 'The starting value',
        show: {
          type: 'canvas', title: 'One equation, a whole family of solutions',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 150, 640, 470, [-2.5, 2.5], [-3, 5]);
            g.grid(F, { yticks: [-2, 0, 2, 4], xticks: [-2, -1, 0, 1, 2] });
            g.vline(F, 0, { color: c.axis, width: 1 });
            const sel = s.cue >= 1;
            [-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3].forEach((C, i) => {
              const a = g.U.ease((s.T - 0.15 * i) / 0.6);
              if (a <= 0) return;
              const on = sel && C === 2;
              g.fn(F, x => C * Math.exp(x / 2), { color: on ? c.purple : c.sky, width: on ? 3.5 : 1.8, alpha: a * (sel && !on ? 0.35 : 0.85) });
            });
            g.text('x', F.x + F.w, F.y + F.h + 40, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.dot(F.X(0), F.Y(2), { r: 9, color: c.gold, alpha: a1 });
              g.tex('ic', 'y(0) = 2', F.X(0) + 20, F.Y(2) + 26, { size: 26, color: c.gold, anchor: 'w', alpha: a1 });
            }
            g.tex('gen', 'y = C\\,e^{x/2}', 1010, 210, { size: 34, alpha: g.alpha(s, 0) });
            g.md('genn', 'one curve for each $C$', 1010, 258, { size: 21, color: c.fg2, alpha: g.alpha(s, 0) });
            g.tex('sub', 'y(0) = C\\,e^{0} = C', 1010, 350, { size: 30, alpha: g.alpha(s, 2) });
            g.tex('c2', '\\Longrightarrow \\quad C = 2', 1010, 410, { size: 30, alpha: g.alpha(s, 2) });
            g.tex('ans', 'y = 2\\,e^{x/2}', 1010, 505, { size: 38, color: c.purple, alpha: g.alpha(s, 3) });
            g.md('gennote', 'In general: $y(0) = y_0$ gives $y = y_0\\,e^{kx}$.', 1010, 570, { size: 21, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Because of the free constant, the general solution is not one function but a family of curves, one for each value of C. Here it is for k equal to one half.', 'To single out one, we need one more fact, usually the value at a starting point, such as y of zero equals two. This is called an initial condition.', 'Put x equals zero into the general solution. Since e to the zero is one, y of zero is just C, so the initial condition says C equals two.', 'So y equals two e to the x over two. In general, a starting value y sub zero gives y sub zero e to the k x: one equation, one starting value, one solution.'],
        hold: 1
      },
      {
        section: 'Growth and decay',
        show: {
          type: 'sim', title: 'The sign of $k$ decides the behavior', sim: 'm4Slope', rect: { x: 200, y: 118, w: 880, h: 552 },
          config: {
            eq: 'ky', k: 0.6, xr: [-3, 3], yr: [-3, 3], regime: true,
            script: [
              { at: 0, curves: [[0, 1], [0, 2], [0, 0.4], [0, -0.6], [0, -1.6]] },
              { at: 2, k: -0.6, dur: 2 },
              { at: 3, k: 0, dur: 1.5 }
            ]
          }
        },
        say: ['The sign of k decides what happens.', 'When k is positive, the slope has the same sign as y, so every curve is pushed away from zero ever faster. This is exponential growth, like compound interest.', 'When k is negative, the slope points back toward zero, and y fades away. This is exponential decay, like a radioactive sample.', 'And when k is zero, every slope is zero, and y stays constant.']
      },
      {
        show: {
          type: 'eq', title: 'Decay and the half-life',
          lines: [
            { tex: 'y(t) = y_0\\,e^{-\\gamma t}, \\qquad \\gamma > 0', note: 'time $t$, starting amount $y_0$, decay rate $\\gamma$', at: 0 },
            { tex: 'y_0\\,e^{-\\gamma T} = \\tfrac12\\,y_0 \\quad\\Longrightarrow\\quad e^{-\\gamma T} = \\tfrac12', note: 'half-life $T$: half is left; cancel $y_0$', at: 1 },
            { tex: '-\\gamma T = \\ln\\tfrac12 = -\\ln 2', note: 'take the natural log of both sides', at: 2 },
            { tex: 'T = \\frac{\\ln 2}{\\gamma} \\approx \\frac{0.693}{\\gamma}', at: 3, box: true }
          ]
        },
        say: ['For decay, write k as minus gamma, with gamma positive, and use t for time: y equals y sub zero e to the minus gamma t, with starting amount y sub zero.', 'How long until half is left? Call that time T, the half-life, and set y to half of y sub zero. The factors of y sub zero cancel: e to the minus gamma T equals one half.', 'Take the natural log of both sides. The log of one half is minus the log of two.', 'So the half-life T is the natural log of two over gamma, about zero point six nine three divided by gamma.', 'In words: the starting amount cancels out. Whatever is present now, half of it will be gone one half-life later.'],
        hold: 1.5,
        ask: { q: 'A sample decays with $\\gamma = 0.2$ per hour. About what fraction is left after 10 hours?', choices: ['$e^{-2} \\approx 0.14$', '$0$, since $0.2 \\times 10 = 2$ is more than 1', '$\\tfrac12$', '$0.2^{10}$'], answer: 0, explain: '$y/y_0 = e^{-\\gamma t} = e^{-0.2 \\times 10} = e^{-2} \\approx 0.135$. Decay is not linear: in each equal stretch of time the amount shrinks by the same factor, so it never reaches zero.' }
      },
      {
        show: {
          type: 'cards', title: 'Where this equation comes back', cols: 3,
          cards: [
            { k: 'QUANTUM CLOCKS', head: 'A time factor in every state', body: 'Each state of definite energy carries a time factor that solves $y\' = ky$ with an imaginary $k$ (Lesson 2.1).', at: 1 },
            { k: 'THE OSCILLATOR', head: 'A ground state by separation', body: 'The lowest state of the quantum oscillator solves a first-order equation that separation of variables finishes in two lines (Lesson 2.9).', at: 2 },
            { k: 'DECAY', head: 'Lifetimes and half-lives', body: 'Unstable nuclei and excited atoms decay exponentially, with half-life $T = \\ln 2/\\gamma$.', at: 3 }
          ]
        },
        say: ['Why does a quantum course begin its differential equations here?', 'Every quantum state of definite energy carries a time factor that solves this same equation, with k an imaginary number. By Euler’s formula, an imaginary rate makes the factor turn rather than grow.', 'The lowest state of the quantum oscillator obeys a first-order equation that separation of variables solves in two lines.', 'And unstable nuclei and excited atoms decay exponentially, with exactly the kind of half-life we just computed.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A differential equation relates an unknown function to its derivatives. A solution makes it true at every point; check one by substituting it.',
            'Every solution of $y\' = ky$ is $y = Ce^{kx}$: found by a guess, and confirmed by separating variables.',
            'One initial condition fixes the constant: $y(0) = y_0$ gives $y = y_0e^{kx}$.',
            'Decay at rate $\\gamma$ has half-life $T = \\ln 2/\\gamma$.'
          ]
        },
        say: ['To recap.', 'A differential equation relates an unknown function to its derivatives. A solution makes it true at every point, and you can check one by substituting it.', 'Every solution of y prime equals k y is C times e to the k x, found with a guess and confirmed by separating variables.', 'One initial condition fixes the constant C.', 'And decay at rate gamma has a half-life of the natural log of two over gamma. Next, a second derivative brings oscillations.']
      }
    ],
    explore: [
      {
        sim: 'm4Slope', title: 'Slope fields and solution curves',
        config: { eq: 'ky', eqs: ['ky', 'gauss', 'linear'], k: 0.5, x0: 0, y0: 1 },
        intro: 'The short gray segments show the slope that the equation demands at each point. Click or drag on the plot to choose a starting point, or set it with the sliders. The gold curve is the solution through that point, and the readouts give its values.',
        tasks: [
          'With $y\' = ky$, $k = 0.5$, and the start at $(0, 1)$, predict $y$ at $x = 2$ from $y = e^{kx}$. Then compare with the readout.',
          'Set $k = -0.8$ and start at $(0, 2)$. Predict the halving distance $\\ln 2/0.8$, then check it. Now move the start to $(0, 3)$. Does the halving distance change? Why not?',
          'Set $k = 0$. Before you look, predict the shape of every solution curve. Then turn on the family and check.',
          'Switch to $y\' = -2xy$ and start at $(0, 1)$. Separation of variables gives $\\ln|y| = -x^2 + c$. Predict $y$ at $x = 1$ and $x = 2$, then compare.',
          'Switch to $y\' = x - y$ and turn on the family. Every curve approaches one straight line. Find it by substituting $y = ax + b$ into the equation, then check the picture.'
        ]
      }
    ],
    examples: [
      {
        title: 'How fast a concert hall goes quiet',
        prompt: 'When the music stops, the sound energy $E(t)$ in a hall decays as the walls absorb it, following $E\' = -\\gamma E$. In one hall, the energy falls to a quarter of its starting value in $0.20$ s. Find $\\gamma$, the half-life of the sound energy, and the time for it to fall to one millionth of its starting value (acousticians call this the reverberation time).',
        steps: [
          '**Solve the equation.** This is $y\' = ky$ with $k = -\\gamma$, so $E(t) = E_0\\,e^{-\\gamma t}$, where $E_0$ is the energy when the music stops.',
          '**Use the measurement.** $E(0.20)/E_0 = \\tfrac14$, so $e^{-0.20\\gamma} = \\tfrac14$.',
          '**Take logs.** $-0.20\\,\\gamma = \\ln\\tfrac14 = -\\ln 4$, so $\\gamma = \\dfrac{\\ln 4}{0.20\\ \\text{s}} = \\dfrac{1.386}{0.20\\ \\text{s}} = 6.93\\ \\text{s}^{-1}$.',
          '**Half-life.** $T = \\dfrac{\\ln 2}{\\gamma} = \\dfrac{0.693}{6.93\\ \\text{s}^{-1}} = 0.100$ s. That fits the data: a quarter is two halvings, and $0.20$ s is two half-lives.',
          '**One millionth.** Set $e^{-\\gamma t} = 10^{-6}$. Taking logs, $\\gamma t = 6\\ln 10 = 13.8$, so $t = 13.8/6.93 = 1.99$ s.',
          '**Check.** $1.99$ s is about 20 half-lives, and $2^{-20} = 9.5 \\times 10^{-7}$, close to one millionth. A reverberation time of about two seconds is typical of a large concert hall.'
        ],
        takeaway: 'One measurement fixes the rate constant. After that, every other time comes from a logarithm: the time to fall by a factor $f$ is $\\ln f/\\gamma$.'
      },
      {
        title: 'Growth that switches itself off',
        prompt: 'Solve $y\' = \\dfrac{y}{1 + x^2}$ with $y(0) = 2$. What happens to $y$ as $x \\to \\infty$ and as $x \\to -\\infty$?',
        steps: [
          '**Why a guess fails.** The rate $1/(1 + x^2)$ changes with $x$, so no single exponential $e^{rx}$ can work. Separation of variables still does.',
          '**Separate.** Divide by $y$ (assuming $y \\neq 0$): $\\dfrac{1}{y}\\,\\dv{y}{x} = \\dfrac{1}{1 + x^2}$.',
          '**Integrate both sides.** $\\displaystyle\\int \\frac{\\dd y}{y} = \\int \\frac{\\dd x}{1 + x^2}$ gives $\\ln|y| = \\arctan x + c$.',
          '**Exponentiate.** $y = C\\,e^{\\arctan x}$, with the sign and $e^c$ merged into $C$.',
          '**Use the initial condition.** $\\arctan 0 = 0$, so $y(0) = C = 2$ and $y = 2\\,e^{\\arctan x}$.',
          '**Check by substituting.** By the chain rule, $y\' = 2\\,e^{\\arctan x}\\cdot\\dfrac{1}{1 + x^2} = \\dfrac{y}{1 + x^2}$. It works.',
          '**Far away.** $\\arctan x \\to \\pm\\pi/2$, so $y \\to 2e^{\\pi/2} \\approx 9.62$ as $x \\to \\infty$ and $y \\to 2e^{-\\pi/2} \\approx 0.416$ as $x \\to -\\infty$. The growth rate fades so fast that $y$ levels off on both sides.'
        ],
        takeaway: 'Separation of variables works whenever $y\'$ is a function of $x$ times a function of $y$. The guess $e^{rx}$ works only when the rate is a constant.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Checking', prompt: 'Which function solves $y\' = -4y$?', choices: ['$e^{4x}$', '$-4e^{x}$', '$7e^{-4x}$', '$x\\,e^{-4}$'], answer: 2, why: ['Its derivative is $4e^{4x}$, which is $+4y$, not $-4y$.', 'Its derivative is $-4e^{x} = y$, not $-4y$.', 'Its derivative is $-28e^{-4x} = -4(7e^{-4x})$. Correct.', '$e^{-4}$ is just a number, so this is a straight line with $y\' = e^{-4}$, which is not $-4y$.'], hints: ['Differentiate each candidate and compare $y\'$ with $-4y$.'], solution: 'For $y = 7e^{-4x}$, the chain rule gives $y\' = 7(-4)e^{-4x} = -4(7e^{-4x}) = -4y$ at every $x$. The constant 7 is allowed because any constant times a solution is again a solution.' },
      { id: 'p2', level: 1, type: 'expr', tag: 'Initial condition', prompt: 'Solve $y\' = -3y$ with $y(0) = 2$. Enter $y(x)$ using `x`.', answer: '2*exp(-3*x)', vars: { x: [-1, 1] }, placeholder: '2*exp(...)', hints: ['The general solution is $Ce^{kx}$ with $k = -3$.', 'At $x = 0$ the exponential is 1, so $C = y(0)$.'], solution: 'The general solution is $y = Ce^{-3x}$. Then $y(0) = C = 2$, so $y = 2e^{-3x}$. Check: $y\' = -6e^{-3x} = -3(2e^{-3x})$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Growth', prompt: 'Solve $y\' = 0.3y$ with $y(0) = 5$. What is $y(10)$?', answer: 100.43, tol: 0.005, hints: ['$y = 5e^{0.3x}$.'], solution: '$y(x) = 5e^{0.3x}$, so $y(10) = 5e^{3} = 5 \\times 20.09 = 100.4$. In ten units of $x$ the quantity has grown about twentyfold.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Half-life', prompt: 'A quantity decays with rate $\\gamma = 0.05$ per second. What is its half-life, in seconds?', answer: 13.863, tol: 0.005, units: 's', hints: ['$T = \\ln 2/\\gamma$.'], solution: '$T = \\ln 2/\\gamma = 0.6931/0.05\\ \\text{s} = 13.86$ s. Check: $e^{-0.05 \\times 13.86} = e^{-0.693} = 0.500$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'From data', prompt: 'A decaying quantity drops from 80 to 20 in 6 minutes. What is its half-life, in minutes?', answer: 3, tol: 0.005, units: 'min', hints: ['How many halvings take 80 to 20?', 'Or solve $e^{-6\\gamma} = 1/4$ for $\\gamma$ and use $T = \\ln 2/\\gamma$.'], solution: 'From 80 to 20 is a factor of 4, which is two halvings, so two half-lives take 6 minutes and $T = 3$ minutes. With logs: $e^{-6\\gamma} = \\tfrac14$ gives $\\gamma = \\ln 4/6 = 0.231$ per minute, and $T = \\ln 2/0.231 = 3.00$ minutes.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'Separation', prompt: 'Solve $y\' = 3x^2 y$ with $y(0) = 1$ by separating variables. Enter $y(x)$ using `x`.', answer: 'exp(x^3)', vars: { x: [-1, 1] }, placeholder: 'exp(...)', hints: ['Divide by $y$ and integrate: $\\int \\dd y/y = \\int 3x^2\\,\\dd x$.', 'You should get $\\ln|y| = x^3 + c$.'], solution: 'Separating, $\\int \\dd y/y = \\int 3x^2\\,\\dd x$, so $\\ln|y| = x^3 + c$ and $y = Ce^{x^3}$. The condition $y(0) = 1$ gives $C = 1$, so $y = e^{x^3}$. Check: $y\' = 3x^2e^{x^3} = 3x^2y$.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'Which are solutions?', prompt: 'Which of these functions solve $y\' = 2y$? Select all that apply.', choices: ['$y = 0$', '$y = e^{2x}$', '$y = e^{2x + 5}$', '$y = e^{2x} + 5$', '$y = -3e^{2x}$', '$y = e^{x^2}$'], answer: [0, 1, 2, 4], hints: ['Substitute each one. Remember $e^{2x + 5} = e^5\\,e^{2x}$.', 'For $e^{2x} + 5$, compare $y\' = 2e^{2x}$ with $2y = 2e^{2x} + 10$.'], solution: 'All solutions have the form $Ce^{2x}$: $C = 0$ gives $y = 0$, $C = 1$ gives $e^{2x}$, $C = e^5$ gives $e^{2x + 5}$, and $C = -3$ gives $-3e^{2x}$. Adding a constant breaks it: for $e^{2x} + 5$, $y\' = 2e^{2x}$ but $2y = 2e^{2x} + 10$. And $e^{x^2}$ has $y\' = 2x\\,e^{x^2}$, which equals $2y$ only at $x = 1$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Doubling to tenfold', prompt: 'A quantity obeys $y\' = ky$ and doubles between $t = 0$ and $t = 3$ hours. How many hours after $t = 0$ is it ten times its starting value?', answer: 9.966, tol: 0.005, units: 'h', hints: ['Doubling in 3 hours means $e^{3k} = 2$, so $k = \\ln 2/3$.', 'Then solve $e^{kt} = 10$.'], solution: 'From $e^{3k} = 2$, $k = \\ln 2/3 = 0.2310$ per hour. Tenfold growth needs $e^{kt} = 10$, so $t = \\ln 10/k = 3\\ln 10/\\ln 2 = 3 \\times 3.3219 = 9.97$ hours. Check: $2^{9.97/3} = 2^{3.32} = 10.0$. Ten is a little more than $2^3 = 8$, so a little more than three doubling times is right.' },
      { id: 'p9', level: 3, type: 'open', tag: 'There are no others', prompt: 'Give a second proof that every solution of $y\' = ky$ has the form $Ce^{kx}$, one that never divides by $y$. Let $y$ be any solution and define $u(x) = y(x)\\,e^{-kx}$. Show that $u\'(x) = 0$ for every $x$, and conclude.', hints: ['Differentiate $u$ with the product rule.', 'Replace $y\'$ by $ky$. A function whose derivative is zero everywhere is a constant.'], solution: 'By the product rule, $u\' = y\'e^{-kx} + y\\,(-k)e^{-kx} = (y\' - ky)\\,e^{-kx}$. Since $y$ solves the equation, $y\' - ky = 0$, so $u\' = 0$ at every $x$. By the mean value theorem, a function with zero derivative on the whole line is constant, so $u(x) = C$ for some $C$. Multiplying by $e^{kx}$ gives $y = Ce^{kx}$. This proof needs no special care at points where $y = 0$, which is why it is often preferred to the separation argument.' }
    ],
    keyIdeas: [
      'A differential equation is an equation for an unknown function and its derivatives; a solution makes it true at every point, and substituting it back is always a valid check.',
      'Every solution of $y\' = ky$ is $y = Ce^{kx}$. The guess $e^{rx}$ finds it; separation of variables, which also handles rates that depend on $x$, shows there are no others.',
      'A first-order equation has a one-parameter family of solutions; one initial condition, such as $y(0) = y_0$, picks out exactly one.',
      'For $k > 0$ the solution grows exponentially; for $k = -\\gamma < 0$ it decays with half-life $T = \\ln 2/\\gamma$, whatever the starting amount.'
    ],
    equations: [
      { label: 'The equation and its solutions', tex: 'y\' = ky \\quad\\Longleftrightarrow\\quad y = Ce^{kx}' },
      { label: 'With an initial condition', tex: 'y(0) = y_0 \\quad\\Longrightarrow\\quad y = y_0\\,e^{kx}' },
      { label: 'Separation of variables', tex: '\\dv{y}{x} = g(x)\\,h(y) \\quad\\Longrightarrow\\quad \\int \\frac{\\dd y}{h(y)} = \\int g(x)\\,\\dd x' },
      { label: 'Half-life', tex: 'y = y_0 e^{-\\gamma t}, \\qquad T = \\frac{\\ln 2}{\\gamma}' }
    ],
    terms: [
      { term: 'Differential equation', def: 'An equation relating an unknown function to one or more of its derivatives.' },
      { term: 'Order', def: 'The highest derivative that appears in a differential equation. $y\' = ky$ is first order.' },
      { term: 'General solution', def: 'A formula containing every solution, with free constants; for $y\' = ky$ it is $Ce^{kx}$.' },
      { term: 'Initial condition', def: 'The value of the solution at a starting point, such as $y(0) = y_0$, used to fix the free constant.' },
      { term: 'Slope field', def: 'A picture of a first-order equation $y\' = f(x, y)$: a short segment of slope $f(x, y)$ drawn at many points. Solutions follow the segments.' },
      { term: 'Separation of variables', def: 'Solving $y\' = g(x)h(y)$ by moving every $y$ to one side and every $x$ to the other, then integrating both sides.' },
      { term: 'Half-life', def: 'The time for a decaying quantity to fall to half its value: $T = \\ln 2/\\gamma$ for $y = y_0e^{-\\gamma t}$.' }
    ],
    further: ['The next lesson, M4.2, adds a second derivative: $y\'\' = -k^2y$, the equation of everything that oscillates.']
  });

  // ======================================================================= M4.2
  QM.lesson({
    id: 'm4l2',
    title: 'Oscillating solutions',
    hook: 'y″ = −k²y: the equation of everything that wiggles.',
    objectives: [
      'Explain why $y\'\' = -k^2y$ forces oscillation, and verify that $\\sin kx$ and $\\cos kx$ solve it.',
      'Write the general solution $A\\sin kx + B\\cos kx$ and fit it to a starting value and a starting slope.',
      'Convert between the real form and the complex form $Ce^{ikx} + De^{-ikx}$ using Euler’s formula.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.2', title: 'Oscillating solutions', sub: 'The equation $y\'\' = -k^2y$, its sines and cosines, and the two facts that fix a solution' },
        say: ['In the last lesson, a first derivative produced exponentials.', 'Now a second derivative enters, and something new appears: oscillation.', 'It describes a mass on a spring, a vibrating string, and later, a quantum particle in a box.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['What $y\'\' = -k^2y$ says about the shape of a graph', 'Sine and cosine solve it', 'The general solution, with two constants', 'Two starting facts: a value and a slope', 'The same solutions as complex exponentials'] },
        say: ['Here is the plan.', 'First, what the equation says about the shape of a graph.', 'Then we check that sine and cosine solve it.', 'Then we build the general solution, which has two constants.', 'Then we fix those constants with a starting value and a starting slope.', 'And finally we write the same solutions with complex exponentials, the form quantum mechanics prefers.'],
        hold: 1
      },
      {
        section: 'Reading the equation',
        show: {
          type: 'canvas', title: 'The bending pulls the graph back toward the axis',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(110, 210, 1060, 340, [0, 4 * PI + 0.3], [-1.45, 1.45]);
            g.grid(F, { yticks: [-1, 0, 1], xticks: false });
            g.fn(F, x => Math.cos(x), { color: c.purple, width: 3, upto: g.U.easeInOut(s.T / 2.2) });
            g.tex('eq', 'y\'\' = -k^2\\,y', 1170, 150, { size: 34, anchor: 'e', alpha: g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            g.md('down', '$y\'\' < 0$: bends down', F.X(2 * PI), F.Y(1) - 30, { size: 22, color: c.fg2, alpha: a1 });
            g.md('upw', '$y\'\' > 0$: bends up', F.X(3 * PI), F.Y(-1) + 32, { size: 22, color: c.fg2, alpha: a1 });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) for (let x = PI / 8; x < 4 * PI; x += PI / 4) {
              const y = Math.cos(x);
              if (Math.abs(y) < 0.3) continue;
              g.arrow(F.X(x), F.Y(y), F.X(x), F.Y(0.45 * y), { color: c.gold, width: 2.5, head: 10, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const x = (1.4 * (s.T - s.cues[3])) % (4 * PI), y = Math.cos(x);
              g.dot(F.X(x), F.Y(y), { r: 10, color: c.gold, alpha: a3 });
            }
            g.md('cap', 'Gold arrows: the pull of $-k^2 y$, always toward the axis.', 640, 640, { size: 23, color: c.fg2, alpha: a2 });
          }
        },
        say: ['Here is the equation: y double prime equals minus k squared y, where k is a positive constant.', 'The second derivative measures bending. Where it is negative, the graph bends downward, like the top of a hill. Where it is positive, the graph bends upward, like the bottom of a valley.', 'The equation says the bending always has the sign opposite to the height: above the axis the curve bends down, below it, up. The gold arrows show this pull toward the axis.', 'So the curve is always pulled back toward the axis. It crosses, overshoots, and is pulled back again. That is an oscillation.']
      },
      {
        show: {
          type: 'canvas', title: 'A mass on a spring obeys the same equation',
          draw(g, s) {
            const c = g.c, w = 1.5, yRest = 440, A = 105;
            const ym = yRest + A * Math.cos(w * s.T);
            g.rect(140, 160, 160, 10, { fill: c.potentialLine });
            const top = 170, bot = ym - 36, nz = 12, pts = [[220, top], [220, top + 14]];
            for (let i = 1; i < nz; i++) pts.push([220 + (i % 2 ? 20 : -20), top + 14 + (bot - top - 28) * i / nz]);
            pts.push([220, bot - 14], [220, bot]);
            g.poly(pts, { color: c.fg2, width: 2.5 });
            g.rect(184, ym - 36, 72, 72, { fill: c.purple });
            g.line(130, yRest, 310, yRest, { color: c.fg3, width: 1 });
            g.text('rest', 130, yRest - 12, { font: 'mono', size: 15, color: c.fg3 });
            // the height recorded as time runs: the pen moves right
            const a2 = g.alpha(s, 2), x0 = 400, len = 760, span = 9;
            if (a2 > 0) {
              const t1 = s.T - s.cues[2], tStart = Math.max(0, t1 - span), pts2 = [];
              for (let i = 0; i <= 260; i++) { const tau = tStart + (t1 - tStart) * i / 260; pts2.push([x0 + len * (tau - tStart) / span, yRest + A * Math.cos(w * (s.cues[2] + tau))]); }
              g.line(x0, yRest, x0 + len, yRest, { color: c.grid, width: 1, alpha: a2 });
              g.poly(pts2, { color: c.purple, width: 2.5, alpha: a2 });
              const pen = pts2[pts2.length - 1];
              g.line(256, ym, pen[0], ym, { color: c.fg3, width: 1, alpha: 0.6 * a2 });
              g.dot(pen[0], pen[1], { r: 6, color: c.gold, alpha: a2 });
              g.text('time →', x0 + len, yRest + A + 40, { font: 'mono', size: 16, color: c.fg3, align: 'right', alpha: a2 });
            }
            g.tex('force', 'F = -K\\,x', 640, 165, { size: 30, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('newton', 'm\\,x\'\' = -K\\,x \\quad\\Longrightarrow\\quad x\'\' = -\\frac{K}{m}\\,x', 640, 235, { size: 30, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('kk', '\\text{with } k^2 = K/m', 640, 292, { size: 26, anchor: 'w', color: c.gold, alpha: g.alpha(s, 1) });
          }
        },
        say: ['A mass m on a spring of stiffness capital K, displaced a distance x from rest, feels a force minus K x: the spring pulls it back.', 'Here x is a function of time. Newton’s law, mass times acceleration equals force, becomes x double prime equals minus K over m, times x: our equation, with k squared equal to K over m.', 'Record the height as time runs, and the trace is a wave. Our job is to find its formula.']
      },
      {
        section: 'Sine and cosine',
        show: {
          type: 'eq', title: 'Sine and cosine come back after two derivatives',
          lines: [
            { tex: 'y = \\sin kx', note: 'a candidate', at: 0 },
            { tex: 'y\' = k\\cos kx', note: 'chain rule: a factor $k$ comes out', at: 1 },
            { tex: 'y\'\' = -k^2\\sin kx', note: 'again: $(\\cos)\' = -\\sin$, and another factor $k$', at: 2 },
            { tex: 'y\'\' = -k^2\\,y \\ \\checkmark', at: 3, box: true },
            { tex: 'y = \\cos kx: \\quad y\' = -k\\sin kx, \\quad y\'\' = -k^2\\cos kx \\ \\checkmark', at: 4 }
          ]
        },
        say: ['Which functions come back after two derivatives as minus a constant times themselves? Sine and cosine. Try y equals sine k x.', 'The chain rule brings out a factor k: y prime is k cosine k x.', 'Differentiate again. The derivative of cosine is minus sine, and another factor k comes out: y double prime is minus k squared sine k x.', 'That is minus k squared times y, exactly what the equation demands.', 'Cosine works the same way: two derivatives turn cosine k x into minus k squared cosine k x.']
      },
      {
        show: {
          type: 'eq', title: 'Adding solutions gives solutions',
          lines: [
            { tex: 'y = A\\sin kx + B\\cos kx', note: '$A$ and $B$ any constants', at: 0 },
            { tex: 'y\'\' = -k^2A\\sin kx - k^2B\\cos kx', note: 'differentiate twice, term by term', at: 1 },
            { tex: '= -k^2\\big(A\\sin kx + B\\cos kx\\big) = -k^2\\,y \\ \\checkmark', note: 'factor out $-k^2$', at: 2 },
            { tex: '\\text{linear: } y,\\ y\',\\ y\'\' \\text{ appear only to the first power}', note: 'never multiplied together', at: 3 },
            { tex: 'y(x) = A\\sin kx + B\\cos kx', note: 'the general solution', at: 4, box: true }
          ]
        },
        say: ['Now combine them: A times sine plus B times cosine, for any constants A and B.', 'Differentiate twice, term by term. Each term picks up a factor of minus k squared.', 'Factor out minus k squared. What remains in the brackets is y itself, so every such combination is a solution.', 'This works because the equation is linear: y and its derivatives appear only to the first power, never multiplied together. Adding or scaling solutions gives solutions, a fact called the superposition principle.', 'As we see next, this formula contains every solution: it is the general solution.'],
        hold: 1
      },
      {
        section: 'Two starting facts',
        show: {
          type: 'canvas', title: 'A starting value alone is not enough',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(120, 160, 700, 440, [0, 7], [-3, 3]);
            g.grid(F, { yticks: [-2, -1, 0, 1, 2], xticks: [0, 1, 2, 3, 4, 5, 6, 7] });
            g.text('x', F.x + F.w, F.y + F.h + 44, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            g.tex('eq', 'y\'\' = -y', 1040, 190, { size: 34, alpha: g.alpha(s, 0) });
            const pick = s.cue >= 2;
            if (s.cue >= 1) [-2, -1, 0, 1, 2].forEach((v, i) => {
              const a = g.U.ease((s.T - s.cues[1] - 0.25 * i) / 0.6);
              if (a <= 0) return;
              const on = pick && v === 1;
              g.fn(F, x => Math.cos(x) + v * Math.sin(x), { color: on ? c.purple : c.sky, width: on ? 3.5 : 2, alpha: a * (pick && !on ? 0.3 : 0.9) });
            });
            g.dot(F.X(0), F.Y(1), { r: 8, color: c.gold, alpha: g.alpha(s, 1) });
            g.tex('vals', 'y(0) = 1', 1040, 270, { size: 26, color: c.sky, alpha: g.alpha(s, 1) });
            g.tex('vals2', 'y\'(0) = -2, -1, 0, 1, 2', 1040, 312, { size: 26, color: c.sky, alpha: g.alpha(s, 1) });
            g.tex('pick', 'y\'(0) = 1:', 1040, 392, { size: 26, color: c.purple, alpha: g.alpha(s, 2) });
            g.tex('pick2', 'y = \\cos x + \\sin x', 1040, 434, { size: 26, color: c.purple, alpha: g.alpha(s, 2) });
            g.md('thm', 'A value and a slope at one point fix the solution.', 1040, 525, { size: 22, color: c.fg2, width: 300, alpha: g.alpha(s, 3) });
          }
        },
        say: ['A first-order equation needed one starting fact. A second-order equation needs two.', 'Here are five solutions of y double prime equals minus y, all starting at height one. They leave with different slopes and have very different futures.', 'Fix the starting slope too, say slope one, and only one curve remains. A spring, likewise, needs its starting position and velocity.', 'A theorem guarantees that a starting value and a starting slope fix the solution of this equation completely. Our formula has two free constants, enough to match any value and slope, so it contains every solution.']
      },
      {
        show: {
          type: 'eq', title: 'Fitting the two constants',
          lines: [
            { tex: 'y\'\' = -4y, \\qquad y(0) = 3, \\quad y\'(0) = 2', at: 0 },
            { tex: 'y = A\\sin 2x + B\\cos 2x', note: '$k^2 = 4$, so $k = 2$', at: 1 },
            { tex: 'y(0) = A \\cdot 0 + B \\cdot 1 = B = 3', at: 2 },
            { tex: 'y\' = 2A\\cos 2x - 2B\\sin 2x, \\qquad y\'(0) = 2A = 2 \\;\\Longrightarrow\\; A = 1', at: 3 },
            { tex: 'y = \\sin 2x + 3\\cos 2x', at: 4, box: true }
          ]
        },
        say: ['Let us fit one. Solve y double prime equals minus four y, with y of zero equal to three and y prime of zero equal to two.', 'Here k squared is four, so k is two, and the general solution is A sine two x plus B cosine two x.', 'At x equals zero, sine is zero and cosine is one, so y of zero is B, and B equals three.', 'Differentiate the general solution: two A cosine two x minus two B sine two x. At zero this is two A, which must equal two. So A equals one.', 'The solution is sine two x plus three cosine two x. Substituting it back confirms it.'],
        ask: { q: 'Which function solves $y\'\' = -9y$ with $y(0) = 0$ and $y\'(0) = 6$?', choices: ['$6\\sin 3x$', '$2\\sin 3x$', '$6\\cos 3x$', '$2\\sin 9x$'], answer: 1, explain: 'Here $k = 3$. The condition $y(0) = 0$ removes the cosine. Then $y = A\\sin 3x$ has slope $3A$ at zero, so $3A = 6$ and $A = 2$. The factor $k$ from the chain rule is easy to forget.' }
      },
      {
        show: {
          type: 'sim', title: 'What $k$ controls: the wavelength', sim: 'm4Second', rect: { x: 60, y: 118, w: 1160, h: 552 },
          config: { mode: 'osc', k: 1, y0: 1, v0: 0, wavelength: true, xmax: 13, ymax: 1.6, script: [{ at: 1, k: 2, dur: 1.4 }, { at: 2, k: 0.5, dur: 1.6 }] }
        },
        say: ['What does k control? Here is the solution starting at height one with zero slope, for k equal to one. It repeats every two pi, about six point three.', 'Double k to two, and the wave squeezes: it repeats every pi. The repeat length, two pi over k, is called the wavelength when x is a position, and the period when x is a time.', 'Halve k instead, and the wave stretches. Larger k means stronger bending, so faster wiggles.']
      },
      {
        section: 'Complex exponentials',
        show: {
          type: 'eq', title: 'The same equation, solved with $e^{rx}$',
          lines: [
            { tex: 'y = e^{rx}, \\qquad y\'\' = r^2\\,e^{rx}', note: 'complex $r$ too: $(e^{ikx})\' = -k\\sin kx + ik\\cos kx = ik\\,e^{ikx}$', at: 0 },
            { tex: 'r^2\\,e^{rx} = -k^2\\,e^{rx} \\quad\\Longrightarrow\\quad r^2 = -k^2', note: 'divide by $e^{rx}$', at: 1 },
            { tex: 'r = \\pm ik', note: '$(ik)^2 = i^2k^2 = -k^2$, since $i^2 = -1$ (Lesson M1.1)', at: 2 },
            { tex: 'y = C\\,e^{ikx} + D\\,e^{-ikx}', note: '$C$ and $D$ complex constants', at: 3, box: true }
          ]
        },
        say: ['Quantum mechanics prefers a second way of writing these solutions. Go back to the guess from Lesson M4.1, y equals e to the r x. Two derivatives bring down r twice, even when r is complex.', 'Substituting and dividing by the exponential, the equation now demands that r squared equal minus k squared.', 'No real number does that. But recall from Lesson M1.1 that i squared is minus one, so i k, squared, is minus k squared. So r can be i k or minus i k.', 'That gives two solutions, e to the i k x and e to the minus i k x, and the general solution C times the first plus D times the second.']
      },
      {
        show: {
          type: 'eq', title: 'Euler’s formula connects the two forms',
          lines: [
            { tex: 'e^{\\pm ikx} = \\cos kx \\pm i\\sin kx', note: 'Euler’s formula (Lesson M1.3)', at: 1 },
            { tex: 'Ce^{ikx} + De^{-ikx} = C(\\cos kx + i\\sin kx) + D(\\cos kx - i\\sin kx)', at: 2 },
            { tex: '= (C + D)\\cos kx + i(C - D)\\sin kx', note: 'collect the cosines and the sines', at: 3 },
            { tex: 'B = C + D, \\qquad A = i(C - D)', at: 4, box: true }
          ]
        },
        say: ['How can one equation have two different-looking general solutions? Euler’s formula connects them.', 'Recall from Lesson M1.3: e to the plus or minus i k x is cosine k x plus or minus i sine k x.', 'Substitute both into the complex form.', 'Collect the cosine terms and the sine terms.', 'This is the sine and cosine form, with B equal to C plus D, and A equal to i times C minus D. Same family, different bookkeeping.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A cosine is two arrows turning in opposite directions',
          draw(g, s) {
            const c = g.c, cx = 320, cy = 420, R = 165;
            g.circle(cx, cy, R, { color: c.grid, width: 1.5 });
            g.line(cx - R - 40, cy, cx + R + 40, cy, { color: c.axis, width: 1.5 });
            g.line(cx, cy - R - 40, cx, cy + R + 40, { color: c.axis, width: 1.5 });
            g.text('real', cx + R + 40, cy - 12, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            g.text('imaginary', cx + 8, cy - R - 32, { font: 'mono', size: 15, color: c.fg3 });
            g.tex('cosf', '\\cos kx = \\tfrac12\\,e^{ikx} + \\tfrac12\\,e^{-ikx}', 915, 175, { size: 30, alpha: g.alpha(s, 1) });
            const a2 = g.alpha(s, 2);
            const th = s.cue >= 2 ? 1.1 * (s.T - s.cues[2]) : 0;
            const x1 = cx + 0.5 * R * Math.cos(th), y1 = cy - 0.5 * R * Math.sin(th);
            const x2 = x1 + 0.5 * R * Math.cos(th), y2 = y1 + 0.5 * R * Math.sin(th);
            if (a2 > 0) {
              g.arrow(cx, cy, x1, y1, { color: c.purple, width: 3.5, head: 14, alpha: a2 });
              g.arrow(x1, y1, x2, y2, { color: c.teal, width: 3.5, head: 14, alpha: a2 });
              g.tex('l1', '\\tfrac12 e^{ikx}', 140, 205, { size: 26, color: c.purple, alpha: a2 });
              g.tex('l2', '\\tfrac12 e^{-ikx}', 140, 250, { size: 26, color: c.teal, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            const F = g.frame(650, 270, 540, 260, [0, 4 * PI], [-1.2, 1.2]);
            if (a3 > 0) {
              g.arrow(cx, cy, x2, cy, { color: c.gold, width: 4.5, head: 16, alpha: a3 });
              g.ctx.globalAlpha = a3;
              g.grid(F, { yticks: [-1, 0, 1], xticks: false });
              g.ctx.globalAlpha = 1;
              const ph = th % (4 * PI);
              g.fn(F, x => Math.cos(x), { color: c.gold, width: 2.5, alpha: a3, to: Math.max(0.01, ph) });
              g.dot(F.X(ph), F.Y(Math.cos(ph)), { r: 7, color: c.gold, alpha: a3 });
              g.text('kx →', F.x + F.w, F.y + F.h + 22, { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a3 });
            }
            g.tex('sinf', '\\sin kx = \\tfrac{1}{2i}\\,e^{ikx} - \\tfrac{1}{2i}\\,e^{-ikx}', 915, 610, { size: 30, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Going the other way, the right choice of C and D rebuilds cosine and sine.', 'With C and D both equal to one half, we get cosine k x, the average of the two exponentials.', 'Here is the picture. As x increases, e to the i k x is an arrow turning counterclockwise, and e to the minus i k x turns clockwise at the same rate.', 'Their vertical parts always cancel, so their sum, in gold, stays on the real axis and swings back and forth. That swing is the cosine.', 'Choosing C equal to one over two i, and D equal to its negative, gives sine k x in the same way.', 'In words: an oscillation is two complex rotations in opposite directions. Later, e to the i k x will describe motion one way, and a cosine a standing wave.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Where this equation appears', cols: 3,
          cards: [
            { k: 'MECHANICS', head: 'Springs and pendulums', tex: 'x\'\' = -\\tfrac{K}{m}\\,x', texSize: 28, body: 'An oscillation with $k = \\sqrt{K/m}$.', at: 1 },
            { k: 'WAVES', head: 'Vibrating strings', body: 'The shape of a vibrating string obeys the same equation in space (Lessons M4.4 and M4.5).', at: 2 },
            { k: 'QUANTUM', head: 'A particle in a box', tex: '\\psi\'\' = -k^2\\psi', texSize: 28, body: 'The Schrödinger equation inside a box with no forces (Lesson 2.4).', at: 3 }
          ]
        },
        say: ['This one equation turns up all over physics.', 'In mechanics it describes springs, and pendulums swinging through small angles.', 'In waves it describes the shape of a vibrating string, the subject of the next two lessons.', 'And in quantum mechanics, inside a box with no forces, the Schrödinger equation takes this form, for the wave function psi.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'In $y\'\' = -k^2y$ the bending always pulls the graph back toward the axis, so solutions oscillate.',
            'The general solution is $y = A\\sin kx + B\\cos kx$, repeating every $2\\pi/k$.',
            'A starting value and slope fix the constants: $B = y(0)$ and $A = y\'(0)/k$.',
            'Equivalently $y = Ce^{ikx} + De^{-ikx}$, with $B = C + D$ and $A = i(C - D)$.'
          ]
        },
        say: ['To recap.', 'The bending in y double prime equals minus k squared y always pulls the graph toward the axis, so solutions oscillate.', 'The general solution is A sine k x plus B cosine k x, and it repeats every two pi over k.', 'A starting value and a starting slope fix the constants: B is the starting value, and A is the starting slope divided by k.', 'And the same solutions can be written with complex exponentials, linked to sines and cosines by Euler’s formula. Next lesson, one sign changes, and exponentials return.']
      }
    ],
    explore: [
      {
        sim: 'm4Second', title: 'Oscillations of y″ = −k²y',
        config: { mode: 'osc', k: 2, y0: 1, v0: 0, xmax: 10, ymax: 3 },
        intro: 'The purple curve solves $y\'\' = -k^2y$ with the starting value $y(0)$ (the gold dot) and the starting slope $y\'(0)$ that you choose. The readouts give the constants of $y = A\\sin kx + B\\cos kx$.',
        tasks: [
          'With $k = 2$, $y(0) = 1$, and $y\'(0) = 0$, predict $A$, $B$, and the wavelength $2\\pi/k$. Turn on **Mark one wavelength** and check.',
          'Keep $k = 2$ and set $y(0) = 0$, $y\'(0) = 2$. Predict $A$ and $B$ from $B = y(0)$ and $A = y\'(0)/k$, then compare with the readouts.',
          'Turn on the sine and cosine parts. Set $y(0) = 1$ and $y\'(0) = 2$ with $k = 2$. Predict the amplitude $\\sqrt{A^2 + B^2}$, then check it against the highest point of the purple curve.',
          'Hold $y(0) = 0$ and $y\'(0) = 2$, and double $k$ from 1 to 2. Predict what happens to the wavelength and to $A$ before you move the slider.'
        ]
      }
    ],
    examples: [
      {
        title: 'Starting low, swinging high',
        prompt: 'Solve $y\'\' = -25y$ with $y(0) = -1$ and $y\'(0) = 10$. What is the largest value the solution reaches?',
        steps: [
          '**Read off $k$.** The equation says $k^2 = 25$, so $k = 5$ and $y = A\\sin 5x + B\\cos 5x$.',
          '**Starting value.** At $x = 0$: $y(0) = B = -1$.',
          '**Starting slope.** $y\' = 5A\\cos 5x - 5B\\sin 5x$, so $y\'(0) = 5A = 10$ and $A = 2$.',
          '**The solution.** $y = 2\\sin 5x - \\cos 5x$.',
          '**Check.** $y\'\' = -50\\sin 5x + 25\\cos 5x = -25\\,(2\\sin 5x - \\cos 5x) = -25y$, with $y(0) = -1$ and $y\'(0) = 10$.',
          '**One wave of a single size.** Look for $R$ and $\\delta$ with $R\\sin(5x + \\delta) = R\\cos\\delta\\,\\sin 5x + R\\sin\\delta\\,\\cos 5x$ equal to our solution: $R\\cos\\delta = 2$ and $R\\sin\\delta = -1$.',
          '**Amplitude.** Square and add: $R^2(\\cos^2\\delta + \\sin^2\\delta) = 4 + 1$, so $R = \\sqrt5 \\approx 2.24$. The solution swings between $-2.24$ and $2.24$: it starts at $-1$, but its steep upward start carries it much higher.'
        ],
        takeaway: '$B$ is the starting value and $A$ is the starting slope divided by $k$. The amplitude $\\sqrt{A^2 + B^2}$ combines the two.'
      },
      {
        title: 'From complex constants to real ones',
        prompt: 'Show that $y = (2 + i)\\,e^{3ix} + (2 - i)\\,e^{-3ix}$ is a real function, and write it as $A\\sin 3x + B\\cos 3x$.',
        steps: [
          '**Euler’s formula.** $e^{\\pm 3ix} = \\cos 3x \\pm i\\sin 3x$.',
          '**First term.** $(2 + i)(\\cos 3x + i\\sin 3x) = 2\\cos 3x + 2i\\sin 3x + i\\cos 3x + i^2\\sin 3x = (2\\cos 3x - \\sin 3x) + i(2\\sin 3x + \\cos 3x)$.',
          '**Second term.** $(2 - i)(\\cos 3x - i\\sin 3x) = 2\\cos 3x - 2i\\sin 3x - i\\cos 3x + i^2\\sin 3x = (2\\cos 3x - \\sin 3x) - i(2\\sin 3x + \\cos 3x)$.',
          '**Add.** The imaginary parts cancel exactly, leaving $y = 4\\cos 3x - 2\\sin 3x$, a real function.',
          '**Compare with the formulas.** $B = C + D = (2 + i) + (2 - i) = 4$ and $A = i(C - D) = i(2i) = -2$. They agree.',
          '**Why it came out real.** Here $D$ is the complex conjugate of $C$. Then the second term is the conjugate of the first, and a number plus its conjugate is twice its real part.'
        ],
        takeaway: 'A real solution written in complex form always has $D = C^*$, and then $B = 2\\operatorname{Re}C$ and $A = -2\\operatorname{Im}C$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'Checking', prompt: 'Which function solves $y\'\' = -16y$?', choices: ['$\\sin 16x$', '$\\cos 4x$', '$e^{4x}$', '$\\sin(x/4)$'], answer: 1, why: ['Two derivatives give $-256\\sin 16x$: the factor is $16^2$, not 16.', 'Two derivatives give $-16\\cos 4x = -16y$. Correct.', 'Two derivatives give $+16e^{4x}$: the sign is wrong.', 'Two derivatives give $-\\tfrac{1}{16}\\sin(x/4)$: the factor is too small.'], hints: ['$k^2 = 16$, so $k = 4$.'], solution: 'Here $k^2 = 16$, so $k = 4$ and the solutions are combinations of $\\sin 4x$ and $\\cos 4x$. Check: $(\\cos 4x)\'\' = -16\\cos 4x$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Wavelength', prompt: 'Every solution of $y\'\' = -9y$ repeats after a distance $2\\pi/k$. What is that distance?', answer: 2.0944, tol: 0.005, hints: ['$k^2 = 9$.'], solution: '$k = 3$, so the solutions repeat every $2\\pi/3 \\approx 2.094$. For example $\\sin 3x$ completes one full wave between $x = 0$ and $x = 2\\pi/3$.' },
      { id: 'p3', level: 1, type: 'expr', tag: 'Fitting', prompt: 'Solve $y\'\' = -y$ with $y(0) = 4$ and $y\'(0) = 0$. Enter $y(x)$ using `x`.', answer: '4*cos(x)', vars: { x: [-2, 2] }, placeholder: '4*cos(x)', hints: ['$k = 1$, $B = y(0)$, and $A = y\'(0)/k$.'], solution: '$y = A\\sin x + B\\cos x$ with $B = y(0) = 4$ and $A = y\'(0) = 0$. So $y = 4\\cos x$: it starts at its peak, with zero slope.' },
      { id: 'p4', level: 2, type: 'expr', tag: 'Fitting', prompt: 'Solve $y\'\' = -4y$ with $y(0) = 1$ and $y\'(0) = -6$. Enter $y(x)$ using `x`.', answer: 'cos(2*x) - 3*sin(2*x)', vars: { x: [-2, 2] }, placeholder: 'cos(2*x) + ...', hints: ['$k = 2$. The starting value gives $B$.', 'The slope of $A\\sin 2x + B\\cos 2x$ at zero is $2A$.'], solution: 'With $k = 2$, $y = A\\sin 2x + B\\cos 2x$. Then $y(0) = B = 1$ and $y\'(0) = 2A = -6$, so $A = -3$ and $y = \\cos 2x - 3\\sin 2x$. Check: $y\'\' = -4\\cos 2x + 12\\sin 2x = -4y$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A spring', prompt: 'A $0.50$ kg mass on a spring of stiffness $K = 18$ N/m obeys $x\'\' = -\\tfrac{K}{m}x$. How many seconds does one full oscillation take?', answer: 1.0472, tol: 0.005, units: 's', hints: ['Here $k^2 = K/m$, and the time variable plays the role of $x$.', 'One full oscillation takes $2\\pi/k$.'], solution: '$k^2 = K/m = 18/0.50 = 36\\ \\text{s}^{-2}$, so $k = 6\\ \\text{s}^{-1}$. One oscillation takes $2\\pi/6 = 1.047$ s. The period does not depend on how far the mass is pulled, only on $K$ and $m$.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'Complex form', prompt: 'Write $y = 4\\sin 2x + 3\\cos 2x$ as $Ce^{2ix} + De^{-2ix}$. Enter $C$ in the form $a + bi$.', answer: '1.5-2i', hints: ['Use $B = C + D$ and $A = i(C - D)$ with $A = 4$, $B = 3$.', '$C - D = A/i = -iA$.'], solution: 'From $B = C + D = 3$ and $C - D = A/i = -4i$: adding, $2C = 3 - 4i$, so $C = 1.5 - 2i$, and $D = 1.5 + 2i$. As expected for a real function, $D = C^*$. Check: $2\\operatorname{Re}C = 3 = B$ and $-2\\operatorname{Im}C = 4 = A$.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Amplitude', prompt: 'Solve $y\'\' = -4y$ with $y(0) = 3$ and $y\'(0) = 8$. What is the largest value $y$ ever reaches?', answer: 5, tol: 0.005, hints: ['First find $A$ and $B$.', 'Write $A\\sin 2x + B\\cos 2x = R\\sin(2x + \\delta)$; the largest value is $R$.'], solution: '$B = y(0) = 3$ and $A = y\'(0)/2 = 4$. Writing $4\\sin 2x + 3\\cos 2x = R\\sin(2x + \\delta)$ requires $R\\cos\\delta = 4$ and $R\\sin\\delta = 3$, so $R = \\sqrt{16 + 9} = 5$. The solution swings between $-5$ and $5$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Why linearity matters', prompt: '(a) Show that if $y_1$ and $y_2$ both solve $y\'\' = -k^2y$, then so does $ay_1 + by_2$ for any constants $a$ and $b$. (b) For $x > 0$, check that $y = 1/x$ solves the nonlinear equation $y\'\' = 2y^3$, and show that $y = 2/x$ does not. What breaks?', hints: ['(a) Differentiate $ay_1 + by_2$ twice and use the equation for each piece.', '(b) For $y = c/x$, $y\'\' = 2c/x^3$ while $2y^3 = 2c^3/x^3$.'], solution: '(a) $(ay_1 + by_2)\'\' = ay_1\'\' + by_2\'\' = a(-k^2y_1) + b(-k^2y_2) = -k^2(ay_1 + by_2)$, using only that differentiation is linear. (b) For $y = c/x$: $y\' = -c/x^2$ and $y\'\' = 2c/x^3$, while $2y^3 = 2c^3/x^3$. These agree only if $c^3 = c$, that is $c = 0, \\pm 1$. So $1/x$ is a solution but $2/x$ is not. The right side $2y^3$ scales like the cube of $y$ while $y\'\'$ scales like $y$ itself, so scaling a solution breaks the balance. Superposition is special to linear equations, which is why it holds so cleanly in quantum mechanics.' }
    ],
    keyIdeas: [
      'In $y\'\' = -k^2y$ the bending has the sign opposite to the height, so every solution is pulled back toward the axis and oscillates.',
      'Sine and cosine solve it, and because the equation is linear, so does every combination: $y = A\\sin kx + B\\cos kx$, which repeats every $2\\pi/k$.',
      'A second-order equation needs two conditions. A starting value and slope give $B = y(0)$ and $A = y\'(0)/k$.',
      'The guess $e^{rx}$ gives $r = \\pm ik$, so $y = Ce^{ikx} + De^{-ikx}$ is the same family; Euler’s formula gives $B = C + D$ and $A = i(C - D)$.'
    ],
    equations: [
      { label: 'The equation and its solutions', tex: 'y\'\' = -k^2y \\quad\\Longrightarrow\\quad y = A\\sin kx + B\\cos kx' },
      { label: 'Fitting the constants', tex: 'B = y(0), \\qquad A = \\frac{y\'(0)}{k}' },
      { label: 'Complex form', tex: 'y = Ce^{ikx} + De^{-ikx}, \\quad B = C + D, \\quad A = i(C - D)' },
      { label: 'Wavelength or period', tex: '\\frac{2\\pi}{k}' }
    ],
    terms: [
      { term: 'Second-order equation', def: 'A differential equation whose highest derivative is the second. Its general solution has two free constants.' },
      { term: 'Linear equation', def: 'An equation in which the unknown function and its derivatives appear only to the first power and are never multiplied together.' },
      { term: 'Superposition principle', def: 'For a linear equation in which every term contains $y$ or one of its derivatives, like $y\'\' = -k^2y$, any combination $ay_1 + by_2$ of solutions is again a solution.' },
      { term: 'Wavelength', def: 'The repeat length $2\\pi/k$ of $\\sin kx$ and $\\cos kx$; when the variable is time, it is called the period.' },
      { term: 'Amplitude', def: 'The largest value of an oscillation: $\\sqrt{A^2 + B^2}$ for $A\\sin kx + B\\cos kx$.' }
    ],
    further: ['Lesson M1.4 develops the picture of $e^{i\\theta}$ as a turning arrow. Lesson M4.3 changes one sign, $y\'\' = +\\kappa^2 y$, and finds exponentials instead of waves.']
  });

  // ======================================================================= M4.3
  QM.lesson({
    id: 'm4l3',
    title: 'Exponential solutions and the characteristic equation',
    hook: 'y″ = κ²y, and a single method for every constant-coefficient equation.',
    objectives: [
      'Solve $y\'\' = \\kappa^2y$ with exponentials or hyperbolic functions, and keep only the solution that stays finite far away.',
      'Turn $y\'\' + py\' + qy = 0$ into its characteristic equation $r^2 + pr + q = 0$ and solve it.',
      'Read off the solutions in all three cases: two real roots, complex roots $a \\pm ib$, and a repeated root.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.3', title: 'Exponential solutions and the characteristic equation', size: 100, sub: 'Flip one sign and the waves become exponentials; then one method solves a whole family of equations' },
        say: ['Change one sign in the last lesson’s equation, and the oscillations disappear.', 'We solve the new equation, see which solution survives far away, and then build one method for a whole family of equations.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The equation $y\'\' = \\kappa^2y$ and its exponentials', 'Keeping a solution finite far away', 'Hyperbolic cosine and sine', 'The characteristic equation of $y\'\' + py\' + qy = 0$', 'Three cases: real, complex, or repeated roots'] },
        say: ['Here is the plan.', 'First, the equation y double prime equals kappa squared y, and its exponential solutions.', 'Then the rule for keeping a solution finite far away.', 'Then two convenient combinations, the hyperbolic cosine and sine.', 'Then one method for every equation y double prime plus p y prime plus q y equals zero.', 'And finally its three cases, which give growth, decay, and oscillation.'],
        hold: 1
      },
      {
        section: 'Bending away',
        show: {
          type: 'canvas', title: 'Now the bending pushes the graph away from the axis',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(130, 165, 600, 455, [-2.2, 2.2], [-4.4, 4.4]);
            g.grid(F, { yticks: [-4, -2, 0, 2, 4], xticks: [-2, -1, 0, 1, 2] });
            g.vline(F, 0, { color: c.axis, width: 1 });
            g.tex('eq', 'y\'\' = +\\kappa^2\\,y', 990, 190, { size: 34, alpha: g.alpha(s, 0) });
            g.md('kap', '$\\kappa$ (kappa): a positive constant', 990, 240, { size: 21, color: c.fg2, alpha: g.alpha(s, 0) });
            g.md('then', 'Last lesson, $y\'\' = -k^2y$: bending **opposite** to the height', 990, 330, { size: 21, color: c.fg2, width: 400, alpha: g.alpha(s, 1) });
            g.md('now', 'Now, $y\'\' = +\\kappa^2 y$: bending **with** the height', 990, 400, { size: 21, color: c.fg, width: 400, alpha: g.alpha(s, 1) });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const up = g.U.easeInOut((s.T - s.cues[2]) / 1.6);
              g.fn(F, x => Math.exp(x), { color: c.purple, width: 3, upto: up });
              g.fn(F, x => -Math.exp(-x), { color: c.teal, width: 3, upto: up });
              [-1.5, -0.75, 0, 0.75, 1.0].forEach(x => {
                const y = Math.exp(x);
                g.arrow(F.X(x), F.Y(y), F.X(x), F.Y(y + 0.6 * y), { color: c.gold, width: 2.5, head: 10, alpha: a2 });
                g.arrow(F.X(-x), F.Y(-y), F.X(-x), F.Y(-y - 0.6 * y), { color: c.gold, width: 2.5, head: 10, alpha: a2 });
              });
            }
            g.md('exp', 'Expect exponentials, not waves.', 990, 500, { size: 24, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['The new equation is y double prime equals plus kappa squared y, where kappa, the Greek letter k, is a positive constant.', 'In the last lesson, the bending had the sign opposite to the height. Now it has the same sign as the height.', 'Above the axis the graph bends upward, below it downward. The gold arrows show the push away from the axis: once the graph runs away, it runs away faster and faster.', 'So we should expect exponentials rather than waves.']
      },
      {
        show: {
          type: 'eq', title: 'Two exponentials',
          lines: [
            { tex: 'y = e^{rx}: \\qquad r^2\\,e^{rx} = \\kappa^2\\,e^{rx}', note: 'the guess; two derivatives bring down $r^2$', at: 0 },
            { tex: 'r^2 = \\kappa^2', note: 'divide by $e^{rx}$, which is never zero', at: 1 },
            { tex: 'r = \\kappa \\quad\\text{or}\\quad r = -\\kappa', at: 2 },
            { tex: '\\big(e^{-\\kappa x}\\big)\'\' = (-\\kappa)^2\\,e^{-\\kappa x} = \\kappa^2\\,e^{-\\kappa x} \\ \\checkmark', note: 'two factors of $-\\kappa$ make $+\\kappa^2$', at: 3 },
            { tex: 'y = C\\,e^{\\kappa x} + D\\,e^{-\\kappa x}', at: 4, box: true }
          ]
        },
        say: ['Use the same guess as before, y equals e to the r x. Two derivatives bring down r squared.', 'Divide by the exponential, which is never zero. This time r squared must equal plus kappa squared.', 'Two real numbers do that: kappa and minus kappa.', 'Check the second. Each derivative of e to the minus kappa x brings down a factor of minus kappa, and two of them make plus kappa squared.', 'So the general solution is C e to the kappa x plus D e to the minus kappa x, with two constants, as a second-order equation needs.']
      },
      {
        section: 'Staying finite',
        show: {
          type: 'canvas', title: 'Far away, the growing piece always wins',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(130, 165, 700, 445, [0, 6], [-0.1, 2.2]);
            g.grid(F, { yticks: [0, 1, 2], xticks: [0, 1, 2, 3, 4, 5, 6] });
            g.text('x', F.x + F.w, F.y + F.h + 44, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const up = g.U.easeInOut((s.T - s.cues[1]) / 1.4);
              g.fn(F, x => Math.exp(-x), { color: c.teal, width: 3, upto: up });
              g.fn(F, x => Math.exp(x), { color: c.purple, width: 3, upto: up });
              g.tex('dec', 'e^{-\\kappa x}', F.X(1.6) + 10, F.Y(Math.exp(-1.6)) - 26, { size: 26, color: c.teal, anchor: 'w', alpha: a1 });
              g.tex('gro', 'e^{\\kappa x}', F.X(0.78) - 12, F.Y(2.05), { size: 26, color: c.purple, anchor: 'e', alpha: a1 });
            }
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.fn(F, x => 0.01 * Math.exp(x) + Math.exp(-x), { color: c.gold, width: 3.5, upto: g.U.easeInOut((s.T - s.cues[2]) / 2.2) });
              g.tex('mix', '0.01\\,e^{\\kappa x} + e^{-\\kappa x}', 1030, 300, { size: 27, color: c.gold, alpha: a2 });
              g.md('kk', '(here $\\kappa = 1$)', 1030, 345, { size: 20, color: c.fg2, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            g.tex('rule', '\\text{finite as } x \\to +\\infty \\;\\Longrightarrow\\; C = 0', 1030, 450, { size: 25, alpha: a3 });
            g.tex('rule2', 'y = D\\,e^{-\\kappa x}', 1030, 505, { size: 30, color: c.teal, alpha: a3 });
          }
        },
        say: ['In physics we often know one thing about a solution far away: it must stay finite.', 'Look at the two pieces as x grows. E to the minus kappa x dies away toward zero, while e to the kappa x grows without limit.', 'Even a tiny amount of the growing piece eventually wins. Here its coefficient is one hundredth, and still the gold curve turns around and takes off.', 'So if y must stay finite as x goes to plus infinity, C must be exactly zero.'],
        ask: { q: 'A solution of $y\'\' = 9y$ stays finite as $x \\to +\\infty$ and has $y(0) = 2$. What is it?', choices: ['$2e^{-3x}$', '$2e^{3x}$', '$e^{3x} + e^{-3x}$', '$2e^{-9x}$'], answer: 0, explain: 'Here $\\kappa^2 = 9$, so $\\kappa = 3$. Finiteness removes $e^{3x}$, leaving $De^{-3x}$, and $y(0) = D = 2$. The rate in the exponent is $\\kappa = 3$, the square root of 9.' }
      },
      {
        show: {
          type: 'eq', title: 'The rule for later: keep the decaying exponential', dim: false,
          lines: [
            { tex: '\\text{finite as } x \\to +\\infty: \\qquad y = D\\,e^{-\\kappa x}', at: 1, box: true },
            { tex: '\\text{finite as } x \\to -\\infty: \\qquad y = C\\,e^{+\\kappa x}', at: 1, box: true },
            { tex: '\\text{used for bound states in Lessons 2.14 and 2.16}', size: 28, color: 'fg2', at: 2 }
          ]
        },
        say: ['Here is the rule in full, because later lessons lean on it.', 'A solution that must stay finite to the right keeps only e to the minus kappa x. One that must stay finite to the left keeps only e to the plus kappa x.', 'In Lessons 2.14 and 2.16, this rule decides which wave functions are allowed outside a well.'],
        hold: 1.5
      },
      {
        section: 'Hyperbolic functions',
        show: {
          type: 'canvas', title: 'Hyperbolic cosine and sine',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(130, 165, 560, 445, [-2.4, 2.4], [-4.2, 4.2]);
            g.grid(F, { yticks: [-4, -2, 0, 2, 4], xticks: [-2, -1, 0, 1, 2] });
            g.vline(F, 0, { color: c.axis, width: 1 });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const up = g.U.easeInOut((s.T - s.cues[1]) / 1.4);
              g.fn(F, Math.cosh, { color: c.purple, width: 3.2, upto: up });
              g.fn(F, Math.sinh, { color: c.teal, width: 3.2, upto: up });
              g.tex('ch', '\\cosh x', F.X(-1.55) + 16, F.Y(Math.cosh(1.55)), { size: 24, color: c.purple, anchor: 'w', alpha: a1 });
              g.tex('sh', '\\sinh x', F.X(-1.2) + 16, F.Y(Math.sinh(-1.2)) + 8, { size: 24, color: c.teal, anchor: 'w', alpha: a1 });
            }
            g.tex('d1', '\\cosh x = \\tfrac12\\big(e^{x} + e^{-x}\\big)', 960, 200, { size: 28, color: c.purple, alpha: a1 });
            g.tex('d2', '\\sinh x = \\tfrac12\\big(e^{x} - e^{-x}\\big)', 960, 255, { size: 28, color: c.teal, alpha: a1 });
            g.tex('der', '(\\cosh x)\' = \\sinh x, \\qquad (\\sinh x)\' = \\cosh x', 960, 350, { size: 26, alpha: g.alpha(s, 2) });
            g.tex('zero', '\\cosh 0 = 1, \\qquad \\sinh 0 = 0', 960, 430, { size: 26, alpha: g.alpha(s, 3) });
            g.tex('gen', 'y = A\\cosh \\kappa x + B\\sinh \\kappa x', 960, 515, { size: 28, alpha: g.alpha(s, 4) });
            g.tex('genx', '= \\tfrac{A + B}{2}\\,e^{\\kappa x} + \\tfrac{A - B}{2}\\,e^{-\\kappa x}', 960, 575, { size: 26, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['On a finite interval, two combinations of the exponentials are especially convenient.', 'The hyperbolic cosine is the average of e to the x and e to the minus x. The hyperbolic sine is half their difference.', 'They behave like cosine and sine, except that each is simply the derivative of the other, with no minus signs anywhere.', 'At zero, the hyperbolic cosine is one and the hyperbolic sine is zero, which makes them handy for conditions at zero.', 'With kappa x in place of x, both are combinations of the two exponentials. So A times the hyperbolic cosine of kappa x, plus B times the hyperbolic sine, is the same general solution.']
      },
      {
        section: 'One method for all',
        show: {
          type: 'eq', title: 'The characteristic equation',
          lines: [
            { tex: 'y\'\' + p\\,y\' + q\\,y = 0', note: '$p$ and $q$ constants', at: 0 },
            { tex: 'y = e^{rx}: \\quad r^2e^{rx} + p\\,r\\,e^{rx} + q\\,e^{rx} = 0', note: 'each derivative brings down one $r$', at: 1 },
            { tex: '\\big(r^2 + pr + q\\big)\\,e^{rx} = 0', note: 'factor out $e^{rx}$', at: 2 },
            { tex: 'r^2 + pr + q = 0', note: 'the characteristic equation', at: 3, box: true },
            { tex: 'r = \\frac{-p \\pm \\sqrt{p^2 - 4q}}{2}', note: 'the quadratic formula', at: 4 }
          ]
        },
        say: ['Now the general method, for y double prime plus p y prime plus q y equals zero, with constants p and q. The middle term often describes friction.', 'Try y equals e to the r x once more. Each derivative brings down one factor of r.', 'Every term contains e to the r x, so factor it out.', 'The exponential is never zero, so the bracket must vanish: r squared plus p r plus q equals zero. This is called the characteristic equation.', 'The differential equation has become a quadratic equation for r. In practice, replace y double prime by r squared, y prime by r, and y by one.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Three cases, set by $p^2 - 4q$', cols: 3,
          cards: [
            { k: 'CASE 1', head: 'Two real roots: $p^2 > 4q$', tex: 'y = Ce^{r_1x} + De^{r_2x}', texSize: 26, body: 'Growth or decay, no oscillation. Example: $y\'\' = \\kappa^2y$.', at: 1 },
            { k: 'CASE 2', head: 'Complex roots: $p^2 < 4q$', tex: 'y = e^{ax}(A\\cos bx + B\\sin bx)', texSize: 23, body: 'Roots $a \\pm ib$: oscillation inside the envelope $e^{ax}$. Example: $y\'\' = -k^2y$, with $a = 0$.', at: 2 },
            { k: 'CASE 3', head: 'A repeated root: $p^2 = 4q$', tex: 'y = (C + Dx)\\,e^{rx}', texSize: 26, body: 'One root $r$, twice. The second solution is $x\\,e^{rx}$; a practice problem checks it.', at: 3 }
          ]
        },
        say: ['The roots decide everything. There are three cases, set by the sign of p squared minus four q, under the square root.', 'If it is positive, there are two real roots, and the solution combines two real exponentials, as for y double prime equals kappa squared y.', 'If it is negative, the roots are complex, a plus or minus i b, and the solution oscillates inside an exponential envelope, as for y double prime equals minus k squared y.', 'If it is zero, the roots merge into one, r, and a second solution is x times e to the r x, as a practice problem checks.']
      },
      {
        show: {
          type: 'eq', title: 'Complex roots give real oscillations',
          lines: [
            { tex: 'r = a \\pm ib', note: '$a = -\\tfrac{p}{2}, \\ \\ b = \\tfrac12\\sqrt{4q - p^2}$', at: 0 },
            { tex: 'e^{(a + ib)x} = e^{ax}\\,e^{ibx} = e^{ax}\\big(\\cos bx + i\\sin bx\\big)', note: 'add exponents, then Euler’s formula', at: 1 },
            { tex: '\\big[u\'\' + pu\' + qu\\big] + i\\,\\big[v\'\' + pv\' + qv\\big] = 0', note: 'for $y = u + iv$; real $p, q$: both brackets are zero', at: 2 },
            { tex: 'y = e^{ax}\\big(A\\cos bx + B\\sin bx\\big)', at: 3, box: true }
          ]
        },
        say: ['The complex case needs one more step. Write the roots as a plus or minus i b, with a and b real.', 'Split the exponential with the rule for adding exponents, and apply Euler’s formula to the imaginary part.', 'If u plus i v solves it, with u and v real, then because p and q are real, the equation splits into a real bracket plus i times a real bracket. Both must vanish, so u and v are solutions too.', 'So the real solutions are e to the a x times cosine b x and sine b x. The number b sets how fast they wiggle, and a whether the wiggles shrink or grow.']
      },
      {
        section: 'Damping',
        show: {
          type: 'sim', title: 'Turning on the middle term', sim: 'm4Second', rect: { x: 50, y: 118, w: 1180, h: 552 },
          config: { mode: 'general', p: 0, q: 9, y0: 1, v0: 0, xmax: 8, ymax: 1.6, rootRange: { re: [-7, 1], im: [-4, 4] }, script: [{ at: 2, p: 2, q: 10, dur: 1.6 }, { at: 4, p: 8, q: 10, dur: 2.6 }] }
        },
        say: ['The method at work: the roots on the left, in the complex plane, and the solution on the right, starting at height one with zero slope.', 'With p equal to zero and q equal to nine, the roots are plus and minus three i, and the solution oscillates forever.', 'Now turn on the middle term, with p equal to two and q equal to ten. The roots move left, to minus one plus or minus three i.', 'Their real part, minus one, gives the envelope e to the minus x, so each swing is smaller than the last: a damped oscillation, like a spring in oil.', 'Turn the damping up to p equal to eight. The roots slide to the real axis, meet, and split apart, both negative. The solution sinks to zero without oscillating.']
      },
      {
        show: {
          type: 'eq', title: 'The whole method, by hand',
          lines: [
            { tex: 'y\'\' + 2y\' + 10y = 0, \\qquad y(0) = 2, \\quad y\'(0) = 1', at: 0 },
            { tex: 'r^2 + 2r + 10 = 0', note: 'replace $y\'\'$, $y\'$, $y$ by $r^2$, $r$, $1$', at: 1 },
            { tex: 'r = \\frac{-2 \\pm \\sqrt{4 - 40}}{2} = \\frac{-2 \\pm 6i}{2} = -1 \\pm 3i', note: '$\\sqrt{-36} = 6i$', at: 2 },
            { tex: 'y = e^{-x}\\big(A\\cos 3x + B\\sin 3x\\big)', note: '$a = -1$, $b = 3$', at: 3, box: true }
          ]
        },
        say: ['Now by hand, for p equal to two and q equal to ten, starting at height two with slope one.', 'Write the characteristic equation: r squared plus two r plus ten equals zero.', 'The quadratic formula gives minus two plus or minus the square root of minus thirty-six, over two. That square root is six i, so r is minus one plus or minus three i.', 'So a is minus one and b is three, and the general solution is e to the minus x, times A cosine three x plus B sine three x.']
      },
      {
        show: {
          type: 'eq', title: 'Fitting the constants', size: 'sm',
          lines: [
            { tex: 'y(0) = e^{0}\\big(A\\cos 0 + B\\sin 0\\big) = A = 2', note: '$\\cos 0 = 1$, $\\sin 0 = 0$', at: 0 },
            { tex: 'y\' = -e^{-x}\\big(A\\cos 3x + B\\sin 3x\\big) + e^{-x}\\big({-3A}\\sin 3x + 3B\\cos 3x\\big)', note: 'product rule', at: 1 },
            { tex: 'y\'(0) = -A + 3B = 1 \\;\\Longrightarrow\\; 3B = 3 \\;\\Longrightarrow\\; B = 1', note: 'with $A = 2$', at: 2 },
            { tex: 'y = e^{-x}\\big(2\\cos 3x + \\sin 3x\\big)', at: 3, box: true }
          ]
        },
        say: ['Now fit the two starting conditions. At zero, the exponential and the cosine are both one and the sine is zero, so y of zero is just A. So A equals two.', 'For the slope, use the product rule: the derivative of e to the minus x, times the bracket, plus e to the minus x, times the derivative of the bracket.', 'At zero, that leaves minus A plus three B, which must equal one. With A equal to two, three B is three, so B equals one.', 'So the solution is e to the minus x, times two cosine three x plus sine three x: an oscillation inside a shrinking envelope.']
      },
      {
        show: {
          type: 'cards', title: 'Why this sign matters later', cols: 3,
          cards: [
            { k: 'WHERE E > V', head: 'Oscillation', tex: '\\psi\'\' = -k^2\\psi', texSize: 28, body: 'Where a particle has more energy than the potential, its wave function oscillates.', at: 1 },
            { k: 'WHERE E < V', head: 'Exponentials', tex: '\\psi\'\' = \\kappa^2\\psi', texSize: 28, body: 'Where it has less, the wave function grows or decays, and finiteness keeps the decaying piece.', at: 2 },
            { k: 'AT THE EDGES', head: 'Gluing', body: 'Matching the two kinds of solution at the boundaries gives the energies of a finite well (Lesson 2.16).', at: 3 }
          ]
        },
        say: ['Why does that one sign matter so much?', 'In quantum mechanics, where a particle has more energy than the potential, its wave function oscillates.', 'Where it has less, the wave function follows the exponential equation, and finiteness keeps only the decaying piece.', 'Gluing the two kinds together at the boundaries will give the energies of a finite well.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$y\'\' = \\kappa^2y$ has solutions $Ce^{\\kappa x} + De^{-\\kappa x}$, or $A\\cosh\\kappa x + B\\sinh\\kappa x$.',
            'Finite as $x \\to +\\infty$ forces $C = 0$: only $e^{-\\kappa x}$ survives.',
            'For $y\'\' + py\' + qy = 0$, the guess $e^{rx}$ gives the characteristic equation $r^2 + pr + q = 0$.',
            'Real roots give exponentials, complex roots $a \\pm ib$ give $e^{ax}(A\\cos bx + B\\sin bx)$, and a repeated root gives $(C + Dx)e^{rx}$.'
          ]
        },
        say: ['To recap.', 'y double prime equals kappa squared y has two exponential solutions, or equivalently the hyperbolic cosine and sine.', 'If the solution must stay finite as x grows, only the decaying exponential survives.', 'For y double prime plus p y prime plus q y equals zero, the guess e to the r x gives the characteristic equation.', 'Real roots give exponentials, complex roots give oscillations inside an envelope, and a repeated root gives an extra factor of x. Next, conditions at two ends will allow only special values of a constant.']
      }
    ],
    explore: [
      {
        sim: 'm4Second', title: 'Roots and solutions of y″ + py′ + qy = 0',
        config: { mode: 'general', p: 0, q: 4, y0: 1, v0: 0, xmax: 10, ymax: 2.5, rootRange: { re: [-6, 2], im: [-4, 4] } },
        intro: 'Choose $p$ and $q$. The left panel shows the two roots of $r^2 + pr + q = 0$ in the complex plane; the right panel shows the solution with your starting value and slope. The peak ratio readout compares one peak of an oscillation with the next.',
        tasks: [
          'Set $p = 0$ and $q = 4$. Predict the roots and the wavelength of the oscillation, then check.',
          'Set $p = 1$ and $q = 4.25$. Predict the roots $-\\tfrac12 \\pm 2i$. The wiggles repeat every $2\\pi/b = \\pi$, so predict the ratio of one peak to the next, $e^{-\\pi/2}$. Compare with the readout.',
          'Keep $q = 4$ and raise $p$ slowly from 0. Predict the value of $p$ at which the two roots meet on the real axis, then find it.',
          'Set $p = 1$, $q = -2$, and $y(0) = 1$. The roots are real, one positive and one negative. Find the starting slope $y\'(0)$ that keeps the solution from growing, and explain it with the roots.'
        ]
      }
    ],
    examples: [
      {
        title: 'Finiteness as a condition',
        prompt: 'Solve $y\'\' + y\' - 12y = 0$ with $y(0) = 5$, given that $y$ stays finite as $x \\to \\infty$.',
        steps: [
          '**Characteristic equation.** Replace $y\'\'$, $y\'$, $y$ by $r^2$, $r$, $1$: $r^2 + r - 12 = 0$.',
          '**Solve it.** It factors as $(r + 4)(r - 3) = 0$, so $r = -4$ or $r = 3$. (Check: $p^2 - 4q = 1 + 48 = 49 > 0$, two real roots.)',
          '**General solution.** $y = Ce^{3x} + De^{-4x}$.',
          '**Use finiteness.** $e^{3x}$ grows without limit, so $C = 0$.',
          '**Use the starting value.** $y(0) = D = 5$, so $y = 5e^{-4x}$.',
          '**Check.** $y\' = -20e^{-4x}$ and $y\'\' = 80e^{-4x}$, so $y\'\' + y\' - 12y = (80 - 20 - 60)\\,e^{-4x} = 0$.',
          '**What finiteness did.** It replaced the second starting condition. The slope $y\'(0) = -20$ is now forced: any other slope would bring in some $e^{3x}$, which eventually takes over.'
        ],
        takeaway: 'A condition at infinity counts as one of the two conditions a second-order equation needs.'
      },
      {
        title: 'When the roots merge',
        prompt: 'Solve $y\'\' + 6y\' + 9y = 0$ with $y(0) = 1$ and $y\'(0) = 0$.',
        steps: [
          '**Characteristic equation.** $r^2 + 6r + 9 = (r + 3)^2 = 0$, so $r = -3$ twice. Indeed $p^2 - 4q = 36 - 36 = 0$.',
          '**Two solutions.** One is $e^{-3x}$. By the repeated-root rule, the other is $x\\,e^{-3x}$.',
          '**Check the second one.** $y = xe^{-3x}$ has $y\' = (1 - 3x)e^{-3x}$ and $y\'\' = (-6 + 9x)e^{-3x}$. Then $y\'\' + 6y\' + 9y = \\big[(-6 + 9x) + (6 - 18x) + 9x\\big]e^{-3x} = 0$.',
          '**General solution.** $y = (C + Dx)\\,e^{-3x}$.',
          '**Starting value.** $y(0) = C = 1$.',
          '**Starting slope.** $y\' = (D - 3C - 3Dx)\\,e^{-3x}$, so $y\'(0) = D - 3C = 0$ and $D = 3$.',
          '**Result.** $y = (1 + 3x)\\,e^{-3x}$. For $x > 0$ it is always positive and falls to zero: the solution returns to rest without ever overshooting.'
        ],
        takeaway: 'When the two roots coincide, multiply by $x$ to get the second solution: $(C + Dx)e^{rx}$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Finiteness', prompt: 'A solution of $y\'\' = 4y$ stays finite as $x \\to \\infty$ and has $y(0) = 3$. What is $y(1)$?', answer: 0.40601, tol: 0.005, hints: ['$\\kappa = 2$. Which exponential survives?'], solution: 'The general solution is $Ce^{2x} + De^{-2x}$. Finiteness forces $C = 0$, and $y(0) = D = 3$, so $y = 3e^{-2x}$ and $y(1) = 3e^{-2} = 0.406$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Characteristic equation', prompt: 'What is the characteristic equation of $y\'\' - 5y\' + 6y = 0$?', choices: ['$r^2 - 5r + 6 = 0$', '$r^2 + 5r + 6 = 0$', '$r^2 - 5r = 6$', '$2r - 5 = 0$'], answer: 0, why: ['Replace $y\'\'$, $y\'$, $y$ by $r^2$, $r$, $1$, keeping every sign. Correct.', 'The sign of the middle term must stay negative.', 'The constant term is $+6$ on the left; moving it changes nothing, but here it was moved with the wrong sign.', 'This differentiates the polynomial instead of substituting $e^{rx}$.'], hints: ['Substitute $y = e^{rx}$ and divide by $e^{rx}$.'], solution: 'With $y = e^{rx}$: $r^2e^{rx} - 5re^{rx} + 6e^{rx} = 0$, so $r^2 - 5r + 6 = 0$. Its roots are $r = 2$ and $r = 3$, giving $y = Ce^{2x} + De^{3x}$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Roots', prompt: 'Find the larger root of the characteristic equation of $y\'\' + 2y\' - 8y = 0$.', answer: 2, tol: 0.005, hints: ['$r^2 + 2r - 8 = 0$. Try factoring.'], solution: '$r^2 + 2r - 8 = (r + 4)(r - 2) = 0$, so the roots are $-4$ and $2$. The larger is $2$, so the general solution is $Ce^{2x} + De^{-4x}$.' },
      { id: 'p4', level: 2, type: 'expr', tag: 'Hyperbolic form', prompt: 'Solve $y\'\' = 9y$ with $y(0) = 0$ and $y\'(0) = 6$. (No finiteness condition here.) Enter $y(x)$ using `x`; you may use `sinh` and `cosh`.', answer: '2*sinh(3*x)', vars: { x: [-1, 1] }, placeholder: '2*sinh(...)', hints: ['Write $y = A\\cosh 3x + B\\sinh 3x$.', 'At zero, $\\cosh$ is 1 and $\\sinh$ is 0; the slope of $B\\sinh 3x$ at zero is $3B$.'], solution: 'With $y = A\\cosh 3x + B\\sinh 3x$: $y(0) = A = 0$, and $y\'(0) = 3B = 6$, so $B = 2$ and $y = 2\\sinh 3x = e^{3x} - e^{-3x}$. Check: $y\'\' = 18\\sinh 3x = 9y$.' },
      { id: 'p5', level: 2, type: 'choice', tag: 'Reading the roots', prompt: 'Which describes the solutions of $y\'\' + 4y\' + 13y = 0$?', choices: ['They oscillate with a steady amplitude', 'They oscillate inside the envelope $e^{-2x}$, repeating every $2\\pi/3$', 'They decay without oscillating', 'They grow like $e^{3x}$'], answer: 1, why: ['A steady amplitude needs $p = 0$.', 'The roots are $-2 \\pm 3i$: envelope $e^{-2x}$, wiggles $\\cos 3x$ and $\\sin 3x$. Correct.', 'That needs $p^2 - 4q \\ge 0$, but here $16 - 52 < 0$.', 'The $3$ is the imaginary part of the roots; it sets the wiggle rate, not growth.'], hints: ['Compute $p^2 - 4q$, then the roots.'], solution: '$r = \\dfrac{-4 \\pm \\sqrt{16 - 52}}{2} = \\dfrac{-4 \\pm 6i}{2} = -2 \\pm 3i$, so $y = e^{-2x}(A\\cos 3x + B\\sin 3x)$: an oscillation repeating every $2\\pi/3$ inside a shrinking envelope.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Critical damping', prompt: 'For $y\'\' + py\' + 25y = 0$, which value of $p > 0$ makes the two roots of the characteristic equation equal?', answer: 10, tol: 0.005, hints: ['Equal roots need $p^2 - 4q = 0$.'], solution: '$p^2 - 4(25) = 0$ gives $p = 10$. Then $r = -5$ twice and $y = (C + Dx)e^{-5x}$. For smaller $p$ the solutions oscillate; for larger $p$ they decay without oscillating. The value $p = 10$ is called critical damping.' },
      { id: 'p7', level: 3, type: 'expr', tag: 'Complex roots', prompt: 'Solve $y\'\' + 4y\' + 20y = 0$ with $y(0) = 0$ and $y\'(0) = 8$. Enter $y(x)$ using `x`.', answer: '2*exp(-2*x)*sin(4*x)', vars: { x: [-1, 1] }, placeholder: 'exp(...)*sin(...)', hints: ['The roots are $-2 \\pm 4i$.', 'With $y = e^{-2x}(A\\cos 4x + B\\sin 4x)$, $y(0) = A$ and $y\'(0) = -2A + 4B$.'], solution: '$r^2 + 4r + 20 = 0$ gives $r = \\dfrac{-4 \\pm \\sqrt{16 - 80}}{2} = -2 \\pm 4i$, so $y = e^{-2x}(A\\cos 4x + B\\sin 4x)$. Then $y(0) = A = 0$ and $y\'(0) = -2A + 4B = 8$, so $B = 2$ and $y = 2e^{-2x}\\sin 4x$. Check: it starts at zero with slope $2 \\cdot 4 = 8$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'The repeated root', prompt: 'Suppose $p^2 = 4q$, so the characteristic equation has the single root $r = -p/2$. Show that $y = x\\,e^{rx}$ solves $y\'\' + py\' + qy = 0$.', hints: ['Find $y\'$ and $y\'\'$ with the product rule.', 'Group the result as $\\big[(2r + p) + x(r^2 + pr + q)\\big]e^{rx}$.'], solution: 'By the product rule, $y\' = (1 + rx)e^{rx}$ and $y\'\' = (2r + r^2x)e^{rx}$. Then $y\'\' + py\' + qy = \\big[2r + r^2x + p + prx + qx\\big]e^{rx} = \\big[(2r + p) + x\\,(r^2 + pr + q)\\big]e^{rx}$. The first bracket vanishes because $r = -p/2$. The second vanishes because $r$ is a root of the characteristic equation: $r^2 + pr + q = \\tfrac{p^2}{4} - \\tfrac{p^2}{2} + q = q - \\tfrac{p^2}{4} = 0$. So $xe^{rx}$ is a solution, and with $e^{rx}$ it gives the general solution $(C + Dx)e^{rx}$.' }
    ],
    keyIdeas: [
      'In $y\'\' = \\kappa^2y$ the bending has the same sign as the height, so solutions are exponentials: $Ce^{\\kappa x} + De^{-\\kappa x}$, or $A\\cosh\\kappa x + B\\sinh\\kappa x$.',
      'If a solution must stay finite as $x \\to +\\infty$, only $e^{-\\kappa x}$ survives; toward $-\\infty$, only $e^{+\\kappa x}$. Such a condition counts as one of the two conditions.',
      'For $y\'\' + py\' + qy = 0$, the guess $e^{rx}$ turns the equation into $r^2 + pr + q = 0$.',
      'Two real roots give exponentials; complex roots $a \\pm ib$ give $e^{ax}(A\\cos bx + B\\sin bx)$; a repeated root $r$ gives $(C + Dx)e^{rx}$.'
    ],
    equations: [
      { label: 'Exponential solutions', tex: 'y\'\' = \\kappa^2y \\quad\\Longrightarrow\\quad y = Ce^{\\kappa x} + De^{-\\kappa x} = A\\cosh\\kappa x + B\\sinh\\kappa x' },
      { label: 'Finite far away', tex: 'x \\to +\\infty: \\ y = De^{-\\kappa x}, \\qquad x \\to -\\infty: \\ y = Ce^{\\kappa x}' },
      { label: 'Hyperbolic functions', tex: '\\cosh x = \\tfrac12(e^x + e^{-x}), \\quad \\sinh x = \\tfrac12(e^x - e^{-x})' },
      { label: 'Characteristic equation', tex: 'y\'\' + py\' + qy = 0 \\quad\\Longrightarrow\\quad r^2 + pr + q = 0' },
      { label: 'Complex roots', tex: 'r = a \\pm ib \\quad\\Longrightarrow\\quad y = e^{ax}(A\\cos bx + B\\sin bx)' },
      { label: 'Repeated root', tex: 'p^2 = 4q, \\ r = -\\tfrac{p}{2} \\quad\\Longrightarrow\\quad y = (C + Dx)\\,e^{rx}' }
    ],
    terms: [
      { term: 'Characteristic equation', def: 'For $y\'\' + py\' + qy = 0$, the quadratic $r^2 + pr + q = 0$ obtained by substituting $y = e^{rx}$. Its roots give the solutions.' },
      { term: 'Hyperbolic cosine and sine', def: '$\\cosh x = \\tfrac12(e^x + e^{-x})$ and $\\sinh x = \\tfrac12(e^x - e^{-x})$. Each is the derivative of the other.' },
      { term: 'Damped oscillation', def: 'A solution $e^{ax}(A\\cos bx + B\\sin bx)$ with $a < 0$: wiggles that shrink inside the envelope $e^{ax}$.' },
      { term: 'Critical damping', def: 'The case $p^2 = 4q$ with $p > 0$, where the roots merge and the solution $(C + Dx)e^{-px/2}$ decays without oscillating.' },
      { term: 'Bounded solution', def: 'A solution that stays finite in a given direction; for $y\'\' = \\kappa^2y$ toward $+\\infty$ it is $De^{-\\kappa x}$.' }
    ],
    further: ['The name is shared with the matrix case for a reason. Write $y\'\' + py\' + qy = 0$ as a first-order system for the pair $(y, y\')$. Its $2 \\times 2$ matrix has characteristic polynomial (Lesson M3.5) exactly $r^2 + pr + q$.']
  });

  // ======================================================================= M4.4
  // Shared drawing for the case-by-case beats: the interval [0, 1] with its two ends marked.
  function ends(g, F, o) {
    const c = g.c;
    o = o || {};
    g.hline(F, 0, { color: c.axis, width: 1.5, x0: 0, x1: 1 });
    g.vline(F, 0, { color: c.fg3, width: 1, y0: F.yr[0] * 0.9, y1: F.yr[1] * 0.9 });
    g.vline(F, 1, { color: c.fg3, width: 1, y0: F.yr[0] * 0.9, y1: F.yr[1] * 0.9 });
    if (o.left !== false) g.circle(F.X(0), F.Y(0), 7, { color: c.fg2, width: 2, fill: c.bg });
    if (o.right !== false) g.circle(F.X(1), F.Y(0), 7, { color: c.fg2, width: 2, fill: c.bg });
    g.text('0', F.X(0), F.y + F.h + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
    g.text('L', F.X(1), F.y + F.h + 22, { font: 'mono', size: 18, color: c.fg2, align: 'center' });
  }
  QM.lesson({
    id: 'm4l4',
    title: 'Boundary conditions and eigenvalue problems',
    hook: 'When the solution must vanish at both ends, only special values of the constant work.',
    objectives: [
      'Set up a boundary-value problem and explain why a nonzero solution may fail to exist.',
      'Solve $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$ by checking every sign of $\\lambda$, and find $\\lambda_n = (n\\pi/L)^2$ and $y_n = \\sin(n\\pi x/L)$.',
      'Find eigenvalues for other end conditions, such as $y\'(0) = 0$, and connect them to eigenvalues of matrices.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.4', title: 'Boundary conditions and eigenvalue problems', size: 104, sub: 'Conditions at both ends of an interval allow only special values of a constant' },
        say: ['So far, we fixed solutions with conditions at a single starting point.', 'Now the conditions sit at the two ends of an interval. That small change has a large consequence: only special values of a constant allow a solution. This is the mathematical heart of quantization.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Conditions at two ends: a boundary-value problem', 'The problem $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$', 'Three cases: $\\lambda$ negative, zero, and positive', 'The allowed values $\\lambda_n$ and their sine functions', 'Other end conditions, and the link to matrix eigenvalues'] },
        say: ['Here is the plan.', 'First, what changes when conditions are given at two ends.', 'Then one problem, which we will solve completely.', 'We try every sign of the constant lambda in turn.', 'Only positive values survive, and only special ones.', 'Then we change the end conditions, and connect the result to the eigenvalues of matrices.'],
        hold: 1
      },
      {
        section: 'Two ends',
        show: {
          type: 'canvas', title: 'One point, or two?',
          draw(g, s) {
            const c = g.c;
            // left: an initial-value problem
            const a0 = g.alpha(s, 0);
            const F1 = g.frame(110, 230, 440, 300, [0, 3.2], [-1.4, 1.4]);
            g.ctx.globalAlpha = a0;
            g.hline(F1, 0, { color: c.axis, width: 1.2 });
            g.ctx.globalAlpha = 1;
            g.fn(F1, x => 0.6 * Math.cos(1.6 * x) + 0.5 * Math.sin(1.6 * x), { color: c.sky, width: 3, alpha: a0, upto: g.U.easeInOut(s.T / 1.6) });
            g.dot(F1.X(0), F1.Y(0.6), { r: 8, color: c.gold, alpha: a0 });
            g.arrow(F1.X(0), F1.Y(0.6), F1.X(0.42), F1.Y(0.6 + 0.8 * 0.42), { color: c.gold, width: 3, head: 12, alpha: a0 });
            g.md('ivp', '**Initial-value problem**: value and slope at one point. For our linear equations, exactly one solution.', 330, 590, { size: 22, color: c.fg2, width: 440, alpha: a0 });
            // right: a boundary-value problem, a string pinned at both ends
            const a1 = g.alpha(s, 1);
            const F2 = g.frame(740, 230, 440, 300, [0, 1], [-1.4, 1.4]);
            if (a1 > 0) {
              g.hline(F2, 0, { color: c.axis, width: 1.2, alpha: a1 });
              const amp = Math.cos(2.4 * (s.T - s.cues[1]));
              g.fn(F2, x => amp * Math.sin(PI * x), { color: c.purple, width: 3, alpha: a1 });
              [0, 1].forEach(xe => { g.rect(F2.X(xe) - 5, F2.Y(0) - 22, 10, 44, { fill: c.potentialLine, alpha: a1 }); g.dot(F2.X(xe), F2.Y(0), { r: 7, color: c.fg, alpha: a1 }); });
            }
            g.md('bvp', '**Boundary-value problem**: conditions at two points. A solution is not guaranteed.', 960, 590, { size: 22, color: c.fg2, width: 440, alpha: g.alpha(s, 2) });
          }
        },
        say: ['An initial-value problem gives the value and the slope at one point. As we saw, that always picks out exactly one solution.', 'A boundary-value problem gives conditions at two different points, usually the two ends of an interval. Think of a guitar string, pinned down at both ends.', 'Now a solution is no longer guaranteed. Leaving one end correctly, we must also arrive exactly right at the other.']
      },
      {
        show: {
          type: 'eq', title: 'The problem',
          lines: [
            { tex: 'y\'\' = -\\lambda\\,y, \\qquad 0 \\le x \\le L', note: '$\\lambda$ (lambda): a constant, value unknown', at: 0 },
            { tex: 'y(0) = 0, \\qquad y(L) = 0', note: 'the boundary conditions', at: 1 },
            { tex: 'y(x) = 0 \\ \\text{ always works}', note: 'the trivial solution', at: 2 },
            { tex: '\\text{For which } \\lambda \\text{ is there a solution that is not zero everywhere?}', at: 3, box: true }
          ]
        },
        say: ['Here is the problem. The equation is y double prime equals minus lambda y, on the interval from zero to L. Lambda, the Greek letter l, is a constant whose value we do not yet know.', 'The boundary conditions say that y vanishes at both ends.', 'Notice that y equals zero everywhere satisfies all of this. It is called the trivial solution, and it is useless: a string that never moves.', 'So the real question is: for which values of lambda is there a solution that is not zero everywhere? Those special values are called eigenvalues, and their solutions, eigenfunctions.']
      },
      {
        section: 'Three cases',
        show: {
          type: 'split', title: 'Case 1: $\\lambda < 0$', ratio: 0.6,
          left: {
            type: 'eq', size: 'sm',
            lines: [
              { tex: '\\lambda = -\\kappa^2: \\quad y\'\' = \\kappa^2 y', at: 0 },
              { tex: 'y = A\\cosh\\kappa x + B\\sinh\\kappa x', note: 'Lesson M4.3', at: 1 },
              { tex: 'y(0) = A = 0', at: 2 },
              { tex: 'y(L) = B\\sinh\\kappa L = 0', note: '$\\sinh\\kappa L > 0$, so $B = 0$', at: 3 },
              { tex: '\\text{only } y = 0', at: 4, box: true }
            ]
          },
          right: {
            type: 'canvas',
            draw(g, s) {
              const c = g.c, F = g.frame(30, 120, 440, 300, [-0.08, 1.08], [-0.5, 1.3]);
              ends(g, F);
              const a3 = g.alpha(s, 3);
              if (a3 > 0) {
                g.fn(F, x => Math.sinh(2.2 * x) / Math.sinh(2.2), { from: 0, to: 1, color: c.gold, width: 3, alpha: a3, upto: g.U.easeInOut((s.T - s.cues[3]) / 1.2) });
                g.dot(F.X(1), F.Y(1), { r: 8, color: c.coral, alpha: a3 });
                g.tex('sh', 'B\\sinh\\kappa x', F.X(0.5), F.Y(0.62), { size: 24, color: c.gold, anchor: 'e', alpha: a3 });
              }
              g.md('cap', 'It leaves zero and never comes back.', 250, 490, { size: 22, color: c.fg2, alpha: g.alpha(s, 4) });
            }
          }
        },
        say: ['We do not know the sign of lambda, so we try each case. First, suppose lambda is negative, minus kappa squared. The equation becomes y double prime equals kappa squared y, from Lesson M4.3.', 'Its solutions combine the hyperbolic cosine and sine.', 'At zero, the hyperbolic cosine is one and the hyperbolic sine is zero, so the left condition gives A equals zero.', 'At L, we need B times the hyperbolic sine of kappa L to vanish. That hyperbolic sine is positive, so B is zero too.', 'Only the trivial solution: the curve leaves zero and never comes back. Negative lambda is not allowed.']
      },
      {
        show: {
          type: 'split', title: 'Case 2: $\\lambda = 0$', ratio: 0.6,
          left: {
            type: 'eq', size: 'sm',
            lines: [
              { tex: '\\lambda = 0: \\quad y\'\' = 0', at: 0 },
              { tex: 'y\' = B, \\qquad y = A + Bx', note: 'integrate twice', at: 1 },
              { tex: 'y(0) = A = 0, \\qquad y(L) = BL = 0', at: 2 },
              { tex: 'B = 0: \\ \\text{only } y = 0', at: 3, box: true }
            ]
          },
          right: {
            type: 'canvas',
            draw(g, s) {
              const c = g.c, F = g.frame(30, 120, 440, 300, [-0.08, 1.08], [-1.2, 1.2]);
              ends(g, F);
              const a2 = g.alpha(s, 2);
              if (a2 > 0) [1, 0.5, -0.5, -1].forEach(B => {
                g.fn(F, x => B * x, { from: 0, to: 1, color: c.gold, width: 2.5, alpha: a2 * 0.8 });
                g.dot(F.X(1), F.Y(B), { r: 6, color: c.coral, alpha: a2 });
              });
              const a3 = g.alpha(s, 3);
              if (a3 > 0) g.hline(F, 0, { color: c.purple, width: 4, x0: 0, x1: 1, alpha: a3 });
              g.md('cap', 'Only the flat line meets both ends.', 250, 490, { size: 22, color: c.fg2, alpha: a3 });
            }
          }
        },
        say: ['Next, lambda equals zero, so y double prime equals zero.', 'Integrate twice: y prime is a constant B, and y is A plus B x, a straight line.', 'The left condition gives A equals zero, and the right condition gives B times L equals zero.', 'So B is zero. A straight line through zero at both ends is flat: again only the trivial solution.']
      },
      {
        show: {
          type: 'eq', title: 'Case 3: $\\lambda > 0$',
          lines: [
            { tex: '\\lambda = k^2: \\quad y = A\\sin kx + B\\cos kx', note: 'Lesson M4.2', at: 0 },
            { tex: 'y(0) = B = 0', at: 1 },
            { tex: 'y(L) = A\\sin kL = 0', note: 'either $A = 0$ (trivial), or $\\sin kL = 0$', at: 2 },
            { tex: 'kL = n\\pi, \\qquad n = 1, 2, 3, \\dots', at: 3, box: true },
            { tex: 'n = 0 \\text{ gives } k = 0; \\quad n < 0 \\text{ repeats the same functions}', at: 4 }
          ]
        },
        say: ['Finally, lambda positive. Write it as k squared, and the equation is the oscillator equation of Lesson M4.2, with sines and cosines.', 'At zero, sine vanishes and cosine is one, so the left condition gives B equals zero.', 'The right condition needs A sine k L to vanish. Now there is a choice: A equals zero, which is trivial, or sine of k L equals zero.', 'Sine vanishes exactly at whole multiples of pi. So k L equals n pi, with n equal to one, two, three, and so on.', 'n equal to zero would make k equal to zero, a case already ruled out, and negative n only flips the sign of the same functions.']
      },
      {
        show: {
          type: 'sim', title: 'The ends choose the values of $\\lambda$', sim: 'm4Eigen', rect: { x: 60, y: 118, w: 1160, h: 552 },
          config: { bc: 'DD', L: PI, piL: true, lam: 0.3, lamRange: [-2, 10], missA: 0, script: [{ at: 1, lam: 0.6, missA: 1, dur: 1.2 }, { at: 2, lam: 1, dur: 2.4 }, { at: 3, lam: 4, dur: 3.2 }] }
        },
        say: ['Here is that result as a picture, with L equal to pi. Start at the left end at zero, with some slope, and follow the solution for a trial value of lambda.', 'For most values the curve misses: it arrives at the right end above or below zero. The lower plot tracks the miss as lambda changes.', 'Increase lambda slowly. The curve bends more, and at one special value, here lambda equals one, it lands exactly on zero. Half a wave fits.', 'Keep going, and it misses again, until lambda equals four, where a whole wave fits. In between, nothing works.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Eigenvalues and eigenfunctions',
          lines: [
            { tex: '\\lambda_n = \\Big(\\frac{n\\pi}{L}\\Big)^2, \\qquad n = 1, 2, 3, \\dots', at: 0, box: true },
            { tex: 'y_n(x) = \\sin\\frac{n\\pi x}{L}', note: 'or any nonzero multiple of it', at: 1, box: true },
            { tex: '\\lambda_1 : \\lambda_2 : \\lambda_3 = 1 : 4 : 9', at: 2 }
          ]
        },
        say: ['So the eigenvalues are lambda sub n equals n pi over L, all squared, for n equal to one, two, three, and so on.', 'The eigenfunctions are sine n pi x over L, or any nonzero multiple. The multiple is free because the equation and the conditions are linear.', 'In words: only a discrete list of lambdas lets a solution fit at both ends, and the list grows like n squared.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The first four eigenfunctions',
          draw(g, s) {
            const c = g.c, cols = [c.purple, c.teal, c.coral, c.sky];
            for (let n = 1; n <= 4; n++) {
              const a = g.U.ease((s.T - 0.45 * (n - 1)) / 0.6);
              if (a <= 0) continue;
              const y0 = 205 + (n - 1) * 118;
              const F = g.frame(170, y0 - 44, 600, 88, [0, 1], [-1, 1]);
              g.hline(F, 0, { color: c.axis, width: 1, alpha: a });
              g.fn(F, x => Math.sin(n * PI * x), { color: cols[n - 1], width: 3, alpha: a, upto: a });
              g.tex('lab' + n, 'n = ' + n, 130, y0, { size: 24, anchor: 'e', color: cols[n - 1], alpha: a });
              const an = g.alpha(s, 1);
              for (let j = 1; j < n; j++) g.dot(F.X(j / n), F.Y(0), { r: 6, color: c.gold, alpha: a * an });
              g.md('nd' + n, n + (n === 1 ? ' half-wave' : ' half-waves') + ', ' + (n - 1) + (n === 2 ? ' node' : ' nodes'), 805, y0, { size: 21, color: c.fg2, anchor: 'w', alpha: a * an });
              g.tex('ev' + n, '\\lambda_' + n + ' = ' + (n === 1 ? '' : n * n) + '\\,\\pi^2/L^2', 1208, y0, { size: 22, anchor: 'e', color: c.fg2, alpha: a * g.alpha(s, 2) });
            }
          }
        },
        say: ['Here are the first four eigenfunctions. The nth one fits exactly n half-waves between the ends.', 'It crosses zero n minus one times inside the interval. These interior zeros, marked in gold, are called nodes.', 'Each step up adds a node and a half-wave, so the curve bends more, and lambda, which measures the bending, grows.'],
        ask: { q: 'On $[0, 2]$ with $y(0) = y(2) = 0$, what is the smallest eigenvalue of $y\'\' = -\\lambda y$?', choices: ['$\\pi^2/4$', '$\\pi/2$', '$\\pi^2/2$', '$4\\pi^2$'], answer: 0, explain: '$\\lambda_1 = (\\pi/L)^2$ with $L = 2$ gives $\\pi^2/4 \\approx 2.47$. A longer interval lets the half-wave stretch, so it bends less and the eigenvalue is smaller.' }
      },
      {
        section: 'Other end conditions',
        show: {
          type: 'canvas', title: 'A flat end changes the list',
          draw(g, s) {
            const c = g.c;
            g.tex('bc', 'y\'(0) = 0, \\qquad y(L) = 0', 70, 190, { size: 30, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('a0', 'y\'(0) = kA = 0 \\;\\Longrightarrow\\; A = 0', 70, 275, { size: 28, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('cos', 'y(L) = B\\cos kL = 0 \\;\\Longrightarrow\\; kL = \\tfrac{\\pi}{2}, \\tfrac{3\\pi}{2}, \\tfrac{5\\pi}{2}, \\dots', 70, 360, { size: 28, anchor: 'w', alpha: g.alpha(s, 2) });
            const a3 = g.alpha(s, 3);
            g.tex('ev', '\\lambda_n = \\left(\\dfrac{(n - \\tfrac12)\\,\\pi}{L}\\right)^{2}, \\quad n = 1, 2, 3, \\dots', 70, 470, { size: 30, anchor: 'w', color: c.purple, alpha: a3 });
            const F = g.frame(800, 200, 380, 300, [-0.06, 1.06], [-1.3, 1.3]);
            if (a3 > 0) {
              ends(g, F, { left: false });
              g.fn(F, x => Math.cos(PI * x / 2), { from: 0, to: 1, color: c.purple, width: 3.2, alpha: a3 });
              g.fn(F, x => Math.cos(3 * PI * x / 2), { from: 0, to: 1, color: c.teal, width: 2.5, alpha: 0.8 * a3 });
              g.line(F.X(0) - 4, F.Y(1), F.X(0) + 40, F.Y(1), { color: c.gold, width: 3, alpha: a3 });
              g.md('fl', 'flat at $0$, zero at $L$', 990, 560, { size: 21, color: c.fg2, alpha: a3 });
            }
          }
        },
        say: ['The end conditions change the answer. Suppose the slope is zero at the left end, and the value is zero at the right.', 'With lambda equal to k squared, the slope condition now removes the sine: the slope of A sine k x at zero is k A, so A equals zero.', 'The cosine that remains must vanish at L. Cosine is zero at odd multiples of pi over two, so k L is pi over two, three pi over two, and so on.', 'So lambda sub n is n minus one half, times pi over L, all squared. The first eigenfunction is a quarter wave, flat at one end and zero at the other.', 'The negative and zero cases again give only the trivial solution, as a practice problem checks.']
      },
      {
        section: 'Eigenvalues again',
        show: {
          type: 'cards', title: 'Why the word eigenvalue', cols: 3,
          cards: [
            { k: 'MATRICES (LESSON M3.5)', head: 'A vector the map only scales', tex: 'A\\,v = \\lambda\\,v, \\quad v \\neq 0', texSize: 26, body: 'An $n \\times n$ matrix has at most $n$ eigenvalues.', at: 1 },
            { k: 'THIS LESSON', head: 'A function the operator only scales', tex: 'D\\,y = \\lambda\\,y, \\quad D = -\\frac{\\dd^2}{\\dd x^2}', texSize: 26, body: 'The allowed functions are those with $y(0) = y(L) = 0$.', at: 2 },
            { k: 'THE DIFFERENCE', head: 'Infinitely many', body: 'A space of functions has infinitely many directions, which leaves room for infinitely many eigenvalues: $(n\\pi/L)^2$.', at: 4 }
          ]
        },
        say: ['Why the word eigenvalue?', 'Recall from Lesson M3.5 that a matrix A has an eigenvector v when A v equals lambda v, with v not zero.', 'Our problem has the same shape. Let D stand for minus the second derivative. Then the equation says D y equals lambda y, and we ask for solutions that are not zero.', 'Functions play the role of vectors, and the boundary conditions decide which functions are allowed.', 'A two by two matrix has at most two eigenvalues. This operator has infinitely many, which is possible because a space of functions has infinitely many directions.']
      },
      {
        show: { type: 'big', kicker: 'QUANTIZATION IN MINIATURE', at: 1, subAt: 2, text: 'The equation is continuous. **The end conditions make the answers discrete.**', sub: 'In Lesson 2.4, a particle between two walls obeys this equation with $\\lambda = 2mE/\\hbar^2$, and the eigenvalues become the allowed energies.' },
        say: ['This is quantization in miniature.', 'Nothing in the equation itself is discrete. The discreteness comes entirely from asking the solution to fit at both ends.', 'In Lesson 2.4, a particle trapped between two walls obeys exactly this equation, with lambda equal to two m E over h-bar squared.', 'Here m is the particle’s mass, E its energy, and h-bar a constant of nature. The eigenvalues become a ladder of allowed energies.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A boundary-value problem fixes conditions at two ends; a nonzero solution may or may not exist.',
            'For $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$, negative and zero $\\lambda$ give only $y = 0$.',
            'The eigenvalues are $\\lambda_n = (n\\pi/L)^2$, with eigenfunctions $\\sin(n\\pi x/L)$ and $n - 1$ nodes.',
            'Other end conditions change the list: $y\'(0) = 0$, $y(L) = 0$ gives $\\lambda_n = \\big((n - \\tfrac12)\\pi/L\\big)^2$.'
          ]
        },
        say: ['To recap.', 'A boundary-value problem fixes conditions at two ends, and a nonzero solution may or may not exist.', 'For y double prime equals minus lambda y with zero at both ends, negative and zero lambdas give only the trivial solution.', 'Positive lambda works only for lambda sub n equal to n pi over L, squared, with eigenfunctions sine n pi x over L.', 'Changing the end conditions changes the list. Next lesson, these eigenfunctions return in equations for functions of space and time.']
      }
    ],
    explore: [
      {
        sim: 'm4Eigen', title: 'Fitting both ends',
        config: { bc: 'DD', bcs: ['DD', 'ND', 'DN', 'NN'], L: PI, lam: 0.5, lamRange: [-5, 30] },
        intro: 'The curve solves $y\'\' = -\\lambda y$ and leaves the left end obeying the left condition (value zero with slope one, or slope zero). The dot at the right end turns green when the right condition holds too. The lower plot shows the miss at the right end for every $\\lambda$; its zeros are the eigenvalues.',
        tasks: [
          'With $y(0) = y(L) = 0$ and $L = \\pi \\approx 3.14$, predict the first three eigenvalues from $(n\\pi/L)^2$. Then slide $\\lambda$ to find them, or use the jump button to check.',
          'Try negative values of $\\lambda$. Explain from the shape of the curve why none of them can work.',
          'Set $L = 2\\pi \\approx 6.28$. Predict $\\lambda_1$ and $\\lambda_2$, then find them. How does doubling $L$ change every eigenvalue?',
          'Switch to $y\'(0) = 0$, $y(L) = 0$ with $L = \\pi$. Predict $\\lambda_1$ from $\\big((n - \\tfrac12)\\pi/L\\big)^2$, check it, and describe how the first eigenfunction differs from before.',
          'Switch to $y\'(0) = 0$, $y\'(L) = 0$. Find an eigenvalue that the other end conditions do not have, and describe its eigenfunction.'
        ]
      }
    ],
    examples: [
      {
        title: 'Zero at one end, flat at the other',
        prompt: 'Find the three smallest eigenvalues and their eigenfunctions for $y\'\' = -\\lambda y$ on $[0, 3]$ with $y(0) = 0$ and $y\'(3) = 0$.',
        steps: [
          '**Negative $\\lambda = -\\kappa^2$.** $y = A\\cosh\\kappa x + B\\sinh\\kappa x$. Then $y(0) = A = 0$, and $y\'(3) = B\\kappa\\cosh 3\\kappa = 0$. Since $\\cosh$ is never zero, $B = 0$: trivial.',
          '**Zero.** $y = A + Bx$. Then $y(0) = A = 0$ and $y\'(3) = B = 0$: trivial again.',
          '**Positive $\\lambda = k^2$.** $y = A\\sin kx + B\\cos kx$, and $y(0) = B = 0$.',
          '**The right end.** $y\' = Ak\\cos kx$, so $y\'(3) = Ak\\cos 3k = 0$. With $A \\neq 0$ and $k > 0$, we need $\\cos 3k = 0$, so $3k = \\tfrac{\\pi}{2}, \\tfrac{3\\pi}{2}, \\tfrac{5\\pi}{2}, \\dots$',
          '**Eigenvalues.** $k = \\tfrac{\\pi}{6}, \\tfrac{\\pi}{2}, \\tfrac{5\\pi}{6}$, so $\\lambda = \\tfrac{\\pi^2}{36} \\approx 0.274$, $\\tfrac{\\pi^2}{4} \\approx 2.47$, and $\\tfrac{25\\pi^2}{36} \\approx 6.85$.',
          '**Eigenfunctions.** $\\sin\\tfrac{\\pi x}{6}$, $\\sin\\tfrac{\\pi x}{2}$, $\\sin\\tfrac{5\\pi x}{6}$: one quarter, three quarters, and five quarters of a wave.',
          '**Compare.** With zero at both ends of $[0, 3]$, $\\lambda_1 = (\\pi/3)^2 \\approx 1.10$, four times larger. A flat end lets the first eigenfunction be a quarter wave instead of a half wave, so it bends less.'
        ],
        takeaway: 'Check every sign of $\\lambda$ first. For positive $\\lambda$, the end conditions become a trigonometric equation whose roots give the eigenvalues.'
      },
      {
        title: 'A finger at the middle of the string',
        prompt: 'A string on $[-1, 1]$ obeys $y\'\' = -\\lambda y$ with $y(-1) = y(1) = 0$. A guitarist lightly touches its midpoint, which adds the condition $y(0) = 0$. Which eigenvalues survive, and what happens to the lowest one?',
        steps: [
          '**Without the finger.** Let $u = x + 1$, which runs over $[0, 2]$. Since $\\dd/\\dd x = \\dd/\\dd u$, the problem keeps its form on an interval of length $L = 2$, so $\\lambda_n = (n\\pi/2)^2$ and $y_n = \\sin\\tfrac{n\\pi(x + 1)}{2}$, $n = 1, 2, 3, \\dots$',
          '**Odd $n$.** For $n = 1$, $\\sin\\big(\\tfrac{\\pi x}{2} + \\tfrac{\\pi}{2}\\big) = \\cos\\tfrac{\\pi x}{2}$, which is $1$ at $x = 0$. Every odd $n$ gives $\\pm\\cos\\tfrac{n\\pi x}{2}$: an even function, equal to $\\pm 1$ at the middle. The finger rules these out.',
          '**Even $n = 2m$.** $\\sin(m\\pi x + m\\pi) = \\pm\\sin(m\\pi x)$: an odd function, which vanishes at $x = 0$. These survive, with $\\lambda = (2m\\pi/2)^2 = (m\\pi)^2$.',
          '**Check from the halves.** The finger splits the string into two strings of length $1$, each held at both ends. Each has $\\lambda = (m\\pi/1)^2 = (m\\pi)^2$: the same list.',
          '**The list.** $\\lambda = \\pi^2, 4\\pi^2, 9\\pi^2, \\dots$, which are $\\lambda_2, \\lambda_4, \\lambda_6, \\dots$ of the untouched string. The lowest, $\\lambda_1 = \\pi^2/4 \\approx 2.47$, is gone; the new lowest is $\\pi^2 \\approx 9.87$, four times larger.',
          '**What the guitarist hears.** Lesson M4.5 shows that a string vibrates at a frequency proportional to $\\sqrt\\lambda$. Here $\\sqrt\\lambda$ doubles, from $\\pi/2$ to $\\pi$, so the note jumps up one octave: the harmonic played by touching a string at its middle.'
        ],
        takeaway: 'A condition added at the middle keeps only the eigenfunctions that already vanish there. On an interval centered at zero the eigenfunctions alternate between even and odd, and the odd ones are the ones that vanish at the center.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Smallest eigenvalue', prompt: 'Find the smallest eigenvalue of $y\'\' = -\\lambda y$ on $[0, 5]$ with $y(0) = y(5) = 0$.', answer: 0.39478, tol: 0.005, hints: ['$\\lambda_1 = (\\pi/L)^2$.'], solution: '$\\lambda_1 = (\\pi/5)^2 = \\pi^2/25 \\approx 0.395$, with eigenfunction $\\sin(\\pi x/5)$, one half-wave across the interval.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Ratios', prompt: 'For $y\'\' = -\\lambda y$ on $[0, L]$ with $y(0) = y(L) = 0$, what is $\\lambda_3/\\lambda_1$?', answer: 9, tol: 0.005, hints: ['$\\lambda_n \\propto n^2$.'], solution: '$\\lambda_3/\\lambda_1 = (3\\pi/L)^2/(\\pi/L)^2 = 9$, whatever the length $L$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Nodes', prompt: 'How many nodes (zeros strictly inside the interval) does $y_5 = \\sin(5\\pi x/L)$ have on $[0, L]$?', choices: ['3', '4', '5', '6'], answer: 1, why: ['Count the zeros of $\\sin(5\\pi x/L)$ at $x = jL/5$.', 'Zeros at $x = jL/5$ for $j = 1, 2, 3, 4$ lie inside. Correct.', 'Five half-waves fit, but the zeros between them number one fewer.', 'The ends are not counted, and there are only six zeros including both ends.'], hints: ['$\\sin(5\\pi x/L) = 0$ when $5\\pi x/L$ is a multiple of $\\pi$.'], solution: 'The zeros are at $x = jL/5$ for $j = 0, 1, \\dots, 5$. Leaving out the two ends, $j = 1, 2, 3, 4$ remain: four nodes. In general $y_n$ has $n - 1$ nodes.' },
      { id: 'p4', level: 2, type: 'expr', tag: 'Both ends flat', prompt: 'For $y\'\' = -\\lambda y$ on $[0, L]$ with $y\'(0) = 0$ and $y\'(L) = 0$, the eigenvalues can be written $\\lambda_n$ with $n = 0, 1, 2, \\dots$. Find $\\lambda_n$. Enter it in terms of `n` and `L`.', answer: '(n*pi/L)^2', vars: { n: [1, 5], L: [0.5, 3] }, placeholder: '(...)^2', hints: ['For $\\lambda = k^2 > 0$, the condition $y\'(0) = 0$ removes the sine, leaving $\\cos kx$.', 'Then $y\'(L) = -kB\\sin kL = 0$. Also check $\\lambda = 0$: is a constant allowed?'], solution: 'For $\\lambda = k^2 > 0$: $y\'(0) = kA = 0$ gives $A = 0$, and $y\'(L) = -kB\\sin kL = 0$ gives $kL = n\\pi$, so $\\lambda_n = (n\\pi/L)^2$ for $n = 1, 2, \\dots$ with eigenfunctions $\\cos(n\\pi x/L)$. For $\\lambda = 0$, $y = A + Bx$ with $y\' = B = 0$, so any constant works: $\\lambda_0 = 0$ with eigenfunction $1$. That is the $n = 0$ case of the same formula. Negative $\\lambda$ gives only $y = 0$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Mixed ends', prompt: 'Find the second-smallest eigenvalue of $y\'\' = -\\lambda y$ on $[0, 2]$ with $y(0) = 0$ and $y\'(2) = 0$.', answer: 5.5517, tol: 0.005, hints: ['The left condition leaves $\\sin kx$; the right one needs $\\cos 2k = 0$.'], solution: 'With $y = A\\sin kx$, $y\'(2) = Ak\\cos 2k = 0$ needs $2k = \\tfrac{\\pi}{2}, \\tfrac{3\\pi}{2}, \\dots$ The second root is $k = 3\\pi/4$, so $\\lambda_2 = 9\\pi^2/16 \\approx 5.55$, with eigenfunction $\\sin(3\\pi x/4)$, three quarters of a wave.' },
      { id: 'p6', level: 2, type: 'open', tag: 'The other cases', prompt: 'For $y\'\' = -\\lambda y$ on $[0, L]$ with $y\'(0) = 0$ and $y(L) = 0$, show that $\\lambda < 0$ and $\\lambda = 0$ give only the trivial solution.', hints: ['For $\\lambda = -\\kappa^2$, use $y = A\\cosh\\kappa x + B\\sinh\\kappa x$ and differentiate.', 'For $\\lambda = 0$, $y = A + Bx$.'], solution: 'For $\\lambda = -\\kappa^2 < 0$: $y\' = A\\kappa\\sinh\\kappa x + B\\kappa\\cosh\\kappa x$, so $y\'(0) = B\\kappa = 0$ and $B = 0$. Then $y(L) = A\\cosh\\kappa L = 0$, and since $\\cosh$ is at least 1, $A = 0$. For $\\lambda = 0$: $y = A + Bx$, so $y\'(0) = B = 0$ and then $y(L) = A = 0$. In both cases $y = 0$, so the eigenvalues are only the positive values $\\big((n - \\tfrac12)\\pi/L\\big)^2$ found in the lecture.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Check every sign', prompt: 'Find the eigenvalues of $y\'\' = -\\lambda y$ on $[0, 1]$ with $y\'(0) = 0$ and $y(1) = 2y(0)$: a solution that starts flat and ends at twice its starting height. Check all three signs of $\\lambda$. You should find exactly one eigenvalue; give it to three significant figures.', answer: -1.7344, tol: 0.003, hints: ['With $y\'(0) = 0$, the positive case leaves $B\\cos kx$, the zero case a constant, and the negative case $A\\cosh\\kappa x$. Which of these can end at twice its starting height?', 'In the negative case you need $\\cosh\\kappa = 2$. Multiply $\\tfrac12(e^{\\kappa} + e^{-\\kappa}) = 2$ by $2e^{\\kappa}$ and solve the quadratic for $e^{\\kappa}$.'], solution: '**Positive, $\\lambda = k^2$.** $y = A\\sin kx + B\\cos kx$ and $y\'(0) = kA = 0$, so $y = B\\cos kx$. Then $y(1) = 2y(0)$ says $B\\cos k = 2B$, that is $B(\\cos k - 2) = 0$. Since $\\cos k \\le 1$, $B = 0$: a cosine never climbs above its starting height.\n\n**Zero.** $y = A + Bx$ with $y\'(0) = B = 0$, so $y = A$, and $A = 2A$ forces $A = 0$.\n\n**Negative, $\\lambda = -\\kappa^2$.** $y = A\\cosh\\kappa x + B\\sinh\\kappa x$ and $y\'(0) = \\kappa B = 0$, so $y = A\\cosh\\kappa x$. Then $A\\cosh\\kappa = 2A$, so $\\cosh\\kappa = 2$. Multiplying $\\tfrac12(e^{\\kappa} + e^{-\\kappa}) = 2$ by $2e^{\\kappa}$ gives $e^{2\\kappa} - 4e^{\\kappa} + 1 = 0$, so $e^{\\kappa} = 2 \\pm \\sqrt3$. For $\\kappa > 0$ we need $e^{\\kappa} > 1$, so $\\kappa = \\ln(2 + \\sqrt3) \\approx 1.3170$.\n\n**Answer.** $\\lambda = -\\kappa^2 \\approx -1.734$, with eigenfunction $\\cosh(1.317\\,x)$, which starts flat and doubles by $x = 1$. The only eigenvalue is negative: only a curve that bends away from the axis can climb like this. Never skip a sign of $\\lambda$, and never assume there are infinitely many eigenvalues; here there is exactly one.' },
      { id: 'p8', level: 3, type: 'multi', tag: 'True statements', prompt: 'For $y\'\' = -\\lambda y$ on $[0, L]$ with $y(0) = y(L) = 0$, which statements are true? Select all that apply.', choices: ['Every $\\lambda > 0$ is an eigenvalue', 'There are infinitely many eigenvalues', 'If $y$ is an eigenfunction, so is $3y$', '$\\lambda = 0$ is an eigenvalue', 'Doubling $L$ divides every eigenvalue by 4'], answer: [1, 2, 4], hints: ['Recall $\\lambda_n = (n\\pi/L)^2$ and which cases gave only $y = 0$.'], solution: 'Only the values $(n\\pi/L)^2$ work, so not every positive $\\lambda$ does, and $\\lambda = 0$ gives only the trivial solution. There is one eigenvalue for every $n = 1, 2, 3, \\dots$, infinitely many. Any nonzero multiple of an eigenfunction is again an eigenfunction, because the equation and the conditions are linear. And $\\lambda_n \\propto 1/L^2$, so doubling $L$ divides each eigenvalue by 4.' }
    ],
    keyIdeas: [
      'A boundary-value problem imposes conditions at two points. Unlike an initial-value problem, it may have only the trivial solution $y = 0$.',
      'For $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$, negative and zero $\\lambda$ fail; positive $\\lambda$ works only when $\\sin(\\sqrt\\lambda\\,L) = 0$.',
      'The eigenvalues are $\\lambda_n = (n\\pi/L)^2$ and the eigenfunctions $y_n = \\sin(n\\pi x/L)$, $n = 1, 2, 3, \\dots$; $y_n$ has $n$ half-waves and $n - 1$ nodes.',
      'Different end conditions give different lists, such as $\\big((n - \\tfrac12)\\pi/L\\big)^2$ for $y\'(0) = 0$, $y(L) = 0$. This is the eigenvalue problem $Dy = \\lambda y$ for $D = -\\dd^2/\\dd x^2$, with infinitely many eigenvalues.'
    ],
    equations: [
      { label: 'The problem', tex: 'y\'\' = -\\lambda y, \\qquad y(0) = y(L) = 0' },
      { label: 'Eigenvalues', tex: '\\lambda_n = \\Big(\\frac{n\\pi}{L}\\Big)^2, \\quad n = 1, 2, 3, \\dots' },
      { label: 'Eigenfunctions', tex: 'y_n(x) = \\sin\\frac{n\\pi x}{L}' },
      { label: 'Flat at one end', tex: 'y\'(0) = 0, \\ y(L) = 0: \\quad \\lambda_n = \\Big(\\frac{(n - \\frac12)\\pi}{L}\\Big)^2, \\quad n = 1, 2, 3, \\dots' }
    ],
    terms: [
      { term: 'Boundary-value problem', def: 'A differential equation with conditions imposed at two or more points, typically the ends of an interval.' },
      { term: 'Trivial solution', def: 'The solution $y = 0$. It satisfies $y\'\' = -\\lambda y$ with $y(0) = y(L) = 0$ for every $\\lambda$, which is why only nonzero solutions count.' },
      { term: 'Eigenvalue (of a boundary-value problem)', def: 'A value of the constant $\\lambda$ for which the problem has a solution that is not zero everywhere.' },
      { term: 'Eigenfunction', def: 'A nonzero solution belonging to an eigenvalue; for $y(0) = y(L) = 0$, $\\sin(n\\pi x/L)$.' },
      { term: 'Node', def: 'A zero of an eigenfunction strictly inside the interval. $\\sin(n\\pi x/L)$ has $n - 1$ nodes.' },
      { term: 'Dirichlet and Neumann conditions', def: 'A condition on the value at an end, such as $y(L) = 0$, is called Dirichlet; a condition on the slope, such as $y\'(0) = 0$, is called Neumann.' }
    ],
    further: ['Lesson M5.1 shows that the eigenfunctions $\\sin(n\\pi x/L)$ are perpendicular to one another, in the sense of an inner product of functions. Lesson 2.4 uses this lesson’s result to find the energies of a particle in a box.']
  });

  // ======================================================================= M4.5
  // A string or rod on [0, L] drawn with posts at its ends.
  function posts(g, F, L, a) {
    const c = g.c;
    g.hline(F, 0, { color: c.axis, width: 1.2, x0: 0, x1: L, alpha: a });
    [0, L].forEach(xe => g.rect(F.X(xe) - 4, F.Y(0) - 20, 8, 40, { fill: c.potentialLine, alpha: a }));
  }
  QM.lesson({
    id: 'm4l5',
    title: 'Partial derivatives and partial differential equations',
    hook: 'Functions of space and time, the wave and heat equations, and separation of variables.',
    objectives: [
      'Compute partial derivatives by holding the other variable fixed, and check whether a function solves a partial differential equation.',
      'Separate the wave and heat equations on $[0, L]$ into two ordinary differential equations, with the argument that both sides equal one constant.',
      'Build standing waves and decaying modes from the eigenfunctions $\\sin(n\\pi x/L)$, and add them by superposition.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.5', title: 'Partial derivatives and partial differential equations', size: 96, sub: 'Functions of space and time, and the move that splits their equations in two' },
        say: ['Until now, our unknown functions depended on a single variable.', 'A vibrating string, a spreading patch of heat, and a quantum wave function all depend on position and time together. Their equations involve partial derivatives, and this lesson solves the simplest ones.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Functions of two variables and partial derivatives', 'Two famous equations: the wave equation and the heat equation', 'Separation of variables, step by step', 'Standing waves on a string', 'Adding separated solutions, and solving the heat equation'] },
        say: ['Here is the plan.', 'First, functions of two variables, and how to differentiate them one variable at a time.', 'Then two famous equations built from those derivatives.', 'Then the key move, separation of variables, done slowly.', 'It produces standing waves on a string.', 'Finally, we add separated solutions together, and solve the heat equation the same way.'],
        hold: 1
      },
      {
        section: 'Partial derivatives',
        show: {
          type: 'canvas', title: 'A function of position and time',
          draw(g, s) {
            const c = g.c, x0 = 1.1;
            const u = (x, t) => Math.sin(x) * Math.cos(t) + 0.4 * Math.sin(2 * x) * Math.sin(2 * t);
            const ux = (x, t) => Math.cos(x) * Math.cos(t) + 0.8 * Math.cos(2 * x) * Math.sin(2 * t);
            const ut = (x, t) => -Math.sin(x) * Math.sin(t) + 0.8 * Math.sin(2 * x) * Math.cos(2 * t);
            const t = 0.7 * (s.cue >= 1 ? s.cues[1] : s.T);
            const FL = g.frame(110, 230, 470, 300, [0, PI], [-1.6, 1.6]), FR = g.frame(700, 230, 470, 300, [0, 2 * PI], [-1.6, 1.6]);
            const a0 = g.alpha(s, 0);
            g.ctx.globalAlpha = a0;
            g.grid(FL, { yticks: [-1, 0, 1], xticks: false }); g.grid(FR, { yticks: [-1, 0, 1], xticks: false });
            g.ctx.globalAlpha = 1;
            g.md('tl', 'the string at one instant', 345, 200, { size: 22, color: c.fg2, alpha: a0 });
            g.md('tr', 'one point, over time', 935, 200, { size: 22, color: c.fg2, alpha: a0 });
            g.text('x', FL.x + FL.w, FL.y + FL.h + 26, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a0 });
            g.text('t', FR.x + FR.w, FR.y + FR.h + 26, { font: 'mono', size: 18, color: c.fg2, align: 'right', alpha: a0 });
            g.fn(FL, x => u(x, t), { color: c.purple, width: 3.2, alpha: a0 });
            g.vline(FL, x0, { color: c.fg3, width: 1, alpha: a0 });
            g.fn(FR, tt => u(x0, tt), { color: c.teal, width: 3.2, alpha: a0 });
            g.vline(FR, t % (2 * PI), { color: c.fg3, width: 1, alpha: a0 });
            const yv = u(x0, t);
            g.dot(FL.X(x0), FL.Y(yv), { r: 8, color: c.gold, alpha: a0 });
            g.dot(FR.X(t % (2 * PI)), FR.Y(yv), { r: 8, color: c.gold, alpha: a0 });
            const tangent = (F, xc, yc, m, col, a) => {
              const sx = F.w / (F.xr[1] - F.xr[0]), sy = F.h / (F.yr[1] - F.yr[0]);
              let dx = 1, dy = m; const len = Math.hypot(dx * sx, dy * sy); dx *= 52 / len; dy *= 52 / len;
              g.line(F.X(xc - dx), F.Y(yc - dy), F.X(xc + dx), F.Y(yc + dy), { color: col, width: 3, alpha: a });
            };
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            if (a1 > 0) { tangent(FL, x0, yv, ux(x0, t), c.gold, a1); g.md('px', '$t$ fixed: slope $= \\pdv{u}{x}$', 345, 590, { size: 23, color: c.purple, alpha: a1 }); }
            if (a2 > 0) { tangent(FR, t % (2 * PI), yv, ut(x0, t), c.gold, a2); g.md('pt', '$x$ fixed: slope $= \\pdv{u}{t}$', 935, 590, { size: 23, color: c.teal, alpha: a2 }); }
            g.md('rule', 'Differentiate in one variable, holding the other fixed.', 640, 650, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Take a function of two variables, u of x and t: here, the height of a string at position x and time t. On the left is the whole string at one instant; on the right, the history of one point.', 'Freeze the time, and u is an ordinary function of x: the shape of the string at that instant. Its slope is the partial derivative of u with respect to x.', 'Freeze the position instead, and u is a function of t: how one point moves up and down. Its slope is the partial derivative of u with respect to t.', 'The curly d says: differentiate in one variable while holding every other variable fixed.']
      },
      {
        show: {
          type: 'eq', title: 'One worked out',
          lines: [
            { tex: 'u(x, t) = e^{-t}\\sin 3x', at: 0 },
            { tex: '\\pdv{u}{x} = e^{-t}\\cdot 3\\cos 3x', note: '$t$ held fixed: $e^{-t}$ is a constant factor', at: 1 },
            { tex: '\\pdv{u}{t} = -e^{-t}\\sin 3x', note: '$x$ held fixed: $\\sin 3x$ is a constant factor', at: 2 },
            { tex: '\\pdv{^2u}{x^2} = -9\\,e^{-t}\\sin 3x', note: 'differentiate in $x$ twice', at: 3 }
          ]
        },
        say: ['Here is one worked out: u equals e to the minus t, times sine three x.', 'For the partial derivative in x, hold t fixed. The factor e to the minus t just rides along, and sine three x becomes three cosine three x.', 'For the partial derivative in t, hold x fixed. Now sine three x rides along, and e to the minus t becomes minus e to the minus t.', 'Second partial derivatives work the same way. Differentiating twice in x gives minus nine e to the minus t sine three x.']
      },
      {
        section: 'Two famous equations',
        show: {
          type: 'cards', title: 'Partial differential equations', cols: 3,
          cards: [
            { k: 'THE WAVE EQUATION', head: 'Strings, sound, light', tex: '\\pdv{^2u}{t^2} = c^2\\,\\pdv{^2u}{x^2}', texSize: 26, body: 'Acceleration is proportional to curvature. $c$ is the wave speed.', at: 1 },
            { k: 'THE HEAT EQUATION', head: 'Heat flow, diffusion', tex: '\\pdv{u}{t} = D\\,\\pdv{^2u}{x^2}', texSize: 26, body: 'The rate of change is proportional to curvature. $D$ is the diffusion constant.', at: 2 },
            { k: 'LESSON 1.3', head: 'The Schrödinger equation', tex: 'i\\hbar\\,\\pdv{\\Psi}{t} = -\\frac{\\hbar^2}{2m}\\pdv{^2\\Psi}{x^2} + V\\Psi', texSize: 20, body: 'First order in time, like the heat equation, but with an $i$.', at: 3 }
          ]
        },
        say: ['Equations with partial derivatives are called partial differential equations. Two of them appear all over physics.', 'The wave equation says that the acceleration of each bit of string is proportional to the curvature of the string there. The constant c turns out to be the speed of the waves.', 'The heat equation says that the temperature changes at a rate proportional to the curvature. A hot spot, which curves downward, cools. D is called the diffusion constant.', 'And in Lesson 1.3 you will meet the Schrödinger equation, which looks like a heat equation with an i in front of the time derivative.']
      },
      {
        show: {
          type: 'canvas', title: 'Same starting shape, two equations',
          draw(g, s) {
            const c = g.c, f0 = x => Math.sin(x) + 0.3 * Math.sin(3 * x);
            const FL = g.frame(100, 250, 500, 260, [-0.1, PI + 0.1], [-1.45, 1.45]), FR = g.frame(690, 250, 500, 260, [-0.1, PI + 0.1], [-1.45, 1.45]);
            const a0 = g.alpha(s, 0);
            [FL, FR].forEach(F => { posts(g, F, PI, a0); g.fn(F, f0, { from: 0, to: PI, color: c.fg3, width: 1.5, alpha: 0.7 * a0 }); });
            const tw = s.cue >= 1 ? 1.3 * (s.T - s.cues[1]) : 0;
            g.fn(FL, x => Math.sin(x) * Math.cos(tw) + 0.3 * Math.sin(3 * x) * Math.cos(3 * tw), { from: 0, to: PI, color: c.purple, width: 3.2, alpha: a0 });
            let th = 0;
            if (s.cue >= 2) { const u = (s.T - s.cues[2]) % 6; th = 0.6 * Math.max(0, Math.min(4, u - 0.6)); }
            g.fn(FR, x => Math.exp(-th) * Math.sin(x) + 0.3 * Math.exp(-9 * th) * Math.sin(3 * x), { from: 0, to: PI, color: c.coral, width: 3.2, alpha: a0 });
            g.md('wl', '**Wave equation**: curvature sets the acceleration', 350, 200, { size: 22, color: c.fg2, alpha: g.alpha(s, 1) });
            g.md('hl', '**Heat equation**: curvature sets the rate of change', 940, 200, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('cap', 'Gray: the starting shape $\\sin x + 0.3\\sin 3x$, with both ends held at zero.', 640, 600, { size: 22, color: c.fg2, alpha: a0 });
          }
        },
        say: ['Here they are in motion, starting from the same shape, with the ends held at zero.', 'On the left, the wave equation. Curvature produces acceleration, so the string overshoots and swings back and forth forever.', 'On the right, the heat equation. Curvature produces a velocity, so the bump simply sinks, and its sharper wiggles fade first.', 'To understand both pictures exactly, we need a way to solve these equations.']
      },
      {
        section: 'Separation of variables',
        show: {
          type: 'eq', title: 'Look for a product',
          lines: [
            { tex: 'u(x, t) = X(x)\\,T(t)', note: 'a function of $x$ times a function of $t$', at: 0 },
            { tex: '\\pdv{^2u}{t^2} = X\\,T\'\', \\qquad \\pdv{^2u}{x^2} = X\'\'\\,T', note: 'each derivative touches only its own factor', at: 1 },
            { tex: 'X\\,T\'\' = c^2\\,X\'\'\\,T', note: 'substitute into the wave equation', at: 2 },
            { tex: '\\frac{T\'\'}{c^2\\,T} = \\frac{X\'\'}{X}', note: 'divide both sides by $c^2XT$', at: 3, box: true }
          ]
        },
        say: ['The idea, called separation of variables, is to look for solutions that are a function of x times a function of t. Write u equals capital X of x, times capital T of t.', 'Differentiating twice in t touches only T, and differentiating twice in x touches only X.', 'Substitute both into the wave equation: X times T double prime equals c squared, times X double prime, times T.', 'Now divide both sides by c squared X T. The left side, T double prime over c squared T, involves only t. The right side, X double prime over X, involves only x.']
      },
      {
        show: {
          type: 'eq', title: 'Why both sides are one constant',
          lines: [
            { tex: 'f(t) = g(x) \\quad \\text{for every } x \\text{ and every } t', at: 0 },
            { tex: '\\text{hold } t \\text{ fixed, vary } x: \\ \\ f(t) \\text{ cannot change, so neither can } g(x)', at: 1 },
            { tex: 'g(x) = \\text{constant}, \\qquad f(t) = \\text{the same constant}', at: 2 },
            { tex: '\\frac{T\'\'}{c^2T} = -\\lambda = \\frac{X\'\'}{X}', note: 'call the constant $-\\lambda$', at: 3, box: true }
          ]
        },
        say: ['This is the key step, so let us go slowly. We have a function of t alone equal to a function of x alone, for every x and every t.', 'Hold t fixed and let x vary. The left side cannot change, because it does not involve x. So the right side cannot change either, however x varies.', 'So the right side is a constant. By the same argument with the roles swapped, so is the left side, and it is the same constant.', 'Call that constant minus lambda. The minus sign is a choice made for convenience, and in a moment you will see why.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Two ordinary equations, both already solved',
          lines: [
            { tex: 'X\'\' = -\\lambda\\,X, \\qquad T\'\' = -\\lambda c^2\\,T', note: 'one partial equation becomes two ordinary ones', at: 0 },
            { tex: 'u(0, t) = u(L, t) = 0 \\;\\Longrightarrow\\; X(0) = X(L) = 0', note: 'string held at both ends; $T$ is not zero', at: 1 },
            { tex: '\\lambda_n = \\Big(\\frac{n\\pi}{L}\\Big)^2, \\qquad X_n = \\sin\\frac{n\\pi x}{L}', note: 'Lesson M4.4', at: 2 },
            { tex: 'T_n = A_n\\cos\\omega_n t + B_n\\sin\\omega_n t, \\qquad \\omega_n = \\frac{n\\pi c}{L}', note: 'Lesson M4.2', at: 3, box: true }
          ]
        },
        say: ['One partial differential equation has become two ordinary ones: X double prime equals minus lambda X, and T double prime equals minus lambda c squared T.', 'Now use the ends of the string. If u is zero at both ends for all times, then X must vanish at both ends.', 'That is exactly the eigenvalue problem of Lesson M4.4. Only lambda sub n equals n pi over L, squared, works, with X sub n equal to sine n pi x over L. The minus sign we chose makes lambda come out positive.', 'The time equation is then the oscillator equation of Lesson M4.2, with solutions cosine and sine of omega sub n t, where omega sub n is n pi c over L.']
      },
      {
        section: 'Standing waves',
        show: {
          type: 'canvas', title: 'Separated solutions are standing waves',
          draw(g, s) {
            const c = g.c, cols = [c.purple, c.teal, c.coral], w1 = 1.5;
            for (let n = 1; n <= 3; n++) {
              const a = g.U.ease((s.T - 0.4 * (n - 1)) / 0.6);
              if (a <= 0) continue;
              const yc = 205 + (n - 1) * 150, F = g.frame(150, yc - 55, 640, 110, [-0.03, 1.03], [-1.1, 1.1]);
              posts(g, F, 1, a);
              g.fn(F, x => Math.sin(n * PI * x), { from: 0, to: 1, color: c.fg3, width: 1, alpha: 0.5 * a });
              g.fn(F, x => -Math.sin(n * PI * x), { from: 0, to: 1, color: c.fg3, width: 1, alpha: 0.5 * a });
              g.fn(F, x => Math.sin(n * PI * x) * Math.cos(n * w1 * s.T), { from: 0, to: 1, color: cols[n - 1], width: 3.2, alpha: a });
              const a2 = g.alpha(s, 2);
              for (let j = 1; j < n; j++) g.dot(F.X(j / n), F.Y(0), { r: 6, color: c.gold, alpha: a * a2 });
              g.tex('lab' + n, 'n = ' + n, 120, yc, { size: 24, anchor: 'e', color: cols[n - 1], alpha: a });
              g.tex('om' + n, '\\omega_' + n + ' = ' + (n === 1 ? '' : n) + '\\,\\pi c/L', 850, yc, { size: 25, anchor: 'w', color: c.fg2, alpha: a * g.alpha(s, 2) });
            }
            g.tex('form', '\\sin\\frac{n\\pi x}{L}\\,\\cos\\omega_n t', 1060, 150, { size: 28, alpha: g.alpha(s, 0) });
          }
        },
        say: ['Multiply the two pieces, and we have solutions of the wave equation: sine n pi x over L, times cosine omega sub n t.', 'Each one is a standing wave. Its shape never changes; it only grows, shrinks, and flips, with every point moving in step.', 'The nodes never move at all. Higher n means more nodes and faster vibration, since omega sub n grows in proportion to n. These are the harmonics of a guitar string.'],
        ask: { q: 'A string of length $L$ and wave speed $c$ vibrates in the separated solution with $n = 3$. How many full vibrations does it make per second?', choices: ['$\\dfrac{3c}{2L}$', '$\\dfrac{3\\pi c}{L}$', '$\\dfrac{3c}{L}$', '$\\dfrac{c}{6L}$'], answer: 0, explain: '$\\omega_3 = 3\\pi c/L$ is an angular frequency, in radians per second. One full vibration is $2\\pi$ radians, so the number per second is $\\omega_3/2\\pi = 3c/(2L)$.' }
      },
      {
        section: 'Adding solutions',
        show: {
          type: 'sim', title: 'A sum of two standing waves', sim: 'm4Waves', rect: { x: 60, y: 118, w: 1160, h: 552 },
          config: { eq: 'wave', amps: [1, 0.5, 0, 0], modes: true, L: PI, speed: 1.1 }
        },
        say: ['The wave equation is linear, so sums of solutions are solutions too. Add two standing waves: the first harmonic, in blue, plus half of the second, in teal.', 'Each piece keeps vibrating at its own rate. Because the rates differ, the purple sum changes shape as time passes. It is no longer a standing wave.', 'With enough terms, sums like this describe any motion of the string. Matching them to a starting shape uses Fourier series, the subject of Lesson M5.2.']
      },
      {
        show: {
          type: 'eq', title: 'The heat equation separates the same way',
          lines: [
            { tex: '\\pdv{u}{t} = D\\,\\pdv{^2u}{x^2}, \\qquad u = X(x)\\,T(t)', at: 0 },
            { tex: '\\frac{T\'}{D\\,T} = \\frac{X\'\'}{X} = -\\lambda', note: 'substitute, divide by $DXT$, same argument', at: 1 },
            { tex: 'X_n = \\sin\\frac{n\\pi x}{L}, \\qquad T\' = -\\lambda_n D\\,T', note: 'the same eigenvalue problem; first order in time', at: 2 },
            { tex: 'u_n = e^{-\\lambda_n D t}\\,\\sin\\frac{n\\pi x}{L}', note: 'Lesson M4.1', at: 3, box: true }
          ]
        },
        say: ['The same steps work for the heat equation. Substitute X times T.', 'Dividing by D X T separates the variables, and the same argument makes both sides one constant, minus lambda.', 'The space part is the same eigenvalue problem, so X sub n is again sine n pi x over L. But the time part is now first order: T prime equals minus lambda sub n D T.', 'Lesson M4.1 solved this: e to the minus lambda sub n D t. In words, each sine shape decays at its own rate, and the rate grows like n squared. That is why the sharp wiggles faded first.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Exactly this move, in Lesson 2.1', cols: 2,
          cards: [
            { k: 'THE TIME PART', head: 'First order, as for heat', tex: 'e^{-iEt/\\hbar}', texSize: 30, body: 'Solved as in Lesson M4.1, with an imaginary rate.', at: 1 },
            { k: 'THE SPACE PART', head: 'An eigenvalue problem', body: 'As for the string, only special values work. They are the allowed energies $E$ (Lesson M4.4).', at: 2 }
          ]
        },
        say: ['This is exactly the move we will make in Lesson 2.1, for the Schrödinger equation.', 'There, the time part is first order, as for heat, and its solution is e to the minus i E t over h-bar, where E is an energy and h-bar a constant of nature.', 'And the space part is an eigenvalue problem, as for the string. Its eigenvalues are the allowed energies.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A partial derivative differentiates in one variable while holding the others fixed.',
            'Wave equation: $\\pdv{^2u}{t^2} = c^2\\pdv{^2u}{x^2}$. Heat equation: $\\pdv{u}{t} = D\\pdv{^2u}{x^2}$.',
            'Separation: write $u = X(x)T(t)$, divide, and argue that both sides equal one constant.',
            'With fixed ends, $X_n = \\sin(n\\pi x/L)$: strings vibrate at $\\omega_n = n\\pi c/L$, heat modes decay as $e^{-\\lambda_n Dt}$.'
          ]
        },
        say: ['To recap.', 'A partial derivative differentiates in one variable while holding the others fixed.', 'The wave and heat equations both involve the curvature of u in space. One sets its acceleration, the other its rate of change.', 'Separation of variables writes u as X times T, divides, and argues that both sides must equal one constant.', 'With fixed ends, the space parts are the sines of Lesson M4.4: on a string they vibrate as standing waves, and in the heat equation they decay. Next lesson, a method for equations that no guess can solve.']
      }
    ],
    explore: [
      {
        sim: 'm4Waves', title: 'Standing waves and decaying modes',
        config: { eq: 'wave', amps: [1, 0, 0, 0], L: PI, modes: true },
        intro: 'Here $L = \\pi$ and $c = D = 1$, so mode $n$ is $\\sin nx$. In the wave equation its time factor is $\\cos nt$; in the heat equation it is $e^{-n^2t}$. The readouts show each factor as time runs.',
        tasks: [
          'With the wave equation and only $a_1 = 1$, predict the time for one full vibration, $2\\pi/\\omega_1 = 2\\pi$. Watch the time readout over one cycle to check.',
          'Set only $a_2 = 1$. Predict the period and where the node sits, then check.',
          'Set $a_1 = 1$ and $a_2 = 0.5$. The sum changes shape. Predict the first time it returns to its starting shape, then use Restart and the time readout to check.',
          'Switch to the heat equation with $a_1 = a_3 = 1$. Predict the factors of modes 1 and 3 at $t = 0.5$, from $e^{-t}$ and $e^{-9t}$. Pause near $t = 0.5$ and compare. Which shape survives?'
        ]
      }
    ],
    examples: [
      {
        title: 'A bump that travels',
        prompt: 'Show that $u(x, t) = e^{-(x - 3t)^2}$ solves the wave equation with $c = 3$, and describe how it moves.',
        steps: [
          '**Name the inside.** Let $s = x - 3t$, so $u = e^{-s^2}$, with $\\pdv{s}{x} = 1$ and $\\pdv{s}{t} = -3$.',
          '**First derivative in $x$.** By the chain rule, $\\pdv{u}{x} = -2s\\,e^{-s^2}$.',
          '**Second derivative in $x$.** Again with the product and chain rules, $\\pdv{^2u}{x^2} = (-2 + 4s^2)\\,e^{-s^2}$.',
          '**First derivative in $t$.** $\\pdv{u}{t} = -2s\\,e^{-s^2}\\cdot(-3) = 6s\\,e^{-s^2}$.',
          '**Second derivative in $t$.** $\\pdv{^2u}{t^2} = 6\\cdot(-3)\\,(1 - 2s^2)\\,e^{-s^2} = 9\\,(-2 + 4s^2)\\,e^{-s^2}$.',
          '**Compare.** $\\pdv{^2u}{t^2} = 9\\,\\pdv{^2u}{x^2}$, which is the wave equation with $c^2 = 9$.',
          '**How it moves.** $u$ depends only on $x - 3t$, so its peak, where $x - 3t = 0$, sits at $x = 3t$. The bump slides to the right at speed 3 without changing shape. It is not a product $X(x)T(t)$, so separation could only build it by superposing many standing waves.'
        ],
        takeaway: 'To check a solution of a partial differential equation, compute each partial derivative with the chain rule and substitute. Any $f(x - ct)$ solves the wave equation; $c$ is its speed.'
      },
      {
        title: 'A rod with insulated ends',
        prompt: 'Heat cannot leave a rod on $[0, L]$ through insulated ends, which means $\\pdv{u}{x} = 0$ at $x = 0$ and $x = L$. Find the separated solutions of $\\pdv{u}{t} = D\\pdv{^2u}{x^2}$, and say what happens as $t \\to \\infty$.',
        steps: [
          '**Separate.** With $u = X(x)T(t)$: $XT\' = DX\'\'T$, so $\\dfrac{T\'}{DT} = \\dfrac{X\'\'}{X} = -\\lambda$.',
          '**End conditions.** $\\pdv{u}{x}(0, t) = X\'(0)\\,T(t) = 0$ for all $t$, so $X\'(0) = 0$. Likewise $X\'(L) = 0$.',
          '**The space problem.** $X\'\' = -\\lambda X$ with both ends flat. As in practice problem 4 of Lesson M4.4, $\\lambda_n = (n\\pi/L)^2$ and $X_n = \\cos(n\\pi x/L)$, now with $n = 0, 1, 2, \\dots$; the $n = 0$ eigenfunction is the constant 1.',
          '**The time part.** $T\' = -\\lambda_n D\\,T$, so $T_n = e^{-\\lambda_n Dt}$.',
          '**Separated solutions.** $u_n = e^{-(n\\pi/L)^2Dt}\\cos(n\\pi x/L)$. For $n = 0$, $u_0 = 1$, which never decays.',
          '**As time passes.** A sum $c_0 + \\sum_{n \\ge 1} c_n e^{-\\lambda_n Dt}\\cos(n\\pi x/L)$ tends to the constant $c_0$: the rod evens out to one temperature.',
          '**Which temperature.** Each $\\cos(n\\pi x/L)$ with $n \\ge 1$ averages to zero over the rod, so the average of $u$ is $c_0$ at every moment. The final temperature is the starting average: with insulated ends, no heat is lost.'
        ],
        takeaway: 'The end conditions decide which eigenfunctions appear. A flat-ended problem has an extra mode with $\\lambda = 0$, and here it carries the conserved total heat.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'expr', tag: 'Partial derivatives', prompt: 'For $u(x, t) = x^2t^3$, find $\\pdv{u}{x}$. Enter it using `x` and `t`.', answer: '2*x*t^3', vars: { x: [0.5, 2], t: [0.5, 2] }, placeholder: '2*x*...', hints: ['Treat $t^3$ as a constant.'], solution: 'Holding $t$ fixed, $t^3$ is a constant factor, so $\\pdv{u}{x} = 2x\\,t^3$. For comparison, $\\pdv{u}{t} = 3x^2t^2$.' },
      { id: 'p2', level: 1, type: 'expr', tag: 'Partial derivatives', prompt: 'For $u(x, t) = \\sin(2x)\\,e^{-5t}$, find $\\pdv{u}{t}$. Enter it using `x` and `t`.', answer: '-5*sin(2*x)*exp(-5*t)', vars: { x: [0.2, 1.2], t: [0, 1] }, placeholder: '-5*...', hints: ['Treat $\\sin(2x)$ as a constant.'], solution: 'Holding $x$ fixed, $\\pdv{u}{t} = \\sin(2x)\\cdot(-5)e^{-5t} = -5\\sin(2x)\\,e^{-5t}$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Harmonics', prompt: 'A string of length $L = 0.65$ m carries waves at speed $c = 260$ m/s. How many full vibrations per second does the $n = 1$ standing wave make?', answer: 200, tol: 0.005, units: 'Hz', hints: ['$\\omega_1 = \\pi c/L$, and the number of vibrations per second is $\\omega_1/2\\pi$.'], solution: '$\\omega_1/2\\pi = c/(2L) = 260/(1.3) = 200$ vibrations per second, a pitch close to the G below middle C. The $n$th harmonic vibrates $n$ times as fast.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'Checking a solution', prompt: 'For which value of $D$ does $u = e^{-t}\\sin 3x$ solve the heat equation $\\pdv{u}{t} = D\\pdv{^2u}{x^2}$?', answer: 0.11111, tol: 0.005, hints: ['Use the derivatives worked out in the lecture.'], solution: '$\\pdv{u}{t} = -e^{-t}\\sin 3x$ and $D\\pdv{^2u}{x^2} = -9D\\,e^{-t}\\sin 3x$. These agree for every $x$ and $t$ only if $9D = 1$, so $D = 1/9$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Wave speed', prompt: 'For which wave speed $c > 0$ does $u = \\sin(5x)\\cos(15t)$ solve the wave equation?', answer: 3, tol: 0.005, hints: ['Compute $\\pdv{^2u}{t^2}$ and $\\pdv{^2u}{x^2}$.'], solution: '$\\pdv{^2u}{t^2} = -225\\sin 5x\\cos 15t$ and $\\pdv{^2u}{x^2} = -25\\sin 5x\\cos 15t$. The wave equation needs $225 = 25c^2$, so $c = 3$. In general $\\sin(kx)\\cos(\\omega t)$ needs $\\omega = ck$.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'Decay time', prompt: 'In the heat equation on $[0, L]$ with zero ends, the $n = 2$ mode is $e^{-\\lambda_2Dt}\\sin(2\\pi x/L)$. After what time has it fallen to $1/e$ of its starting size? Enter it using `L` and `D`.', answer: 'L^2/(4*pi^2*D)', vars: { L: [0.5, 3], D: [0.5, 2] }, placeholder: 'L^2/(...)', hints: ['$\\lambda_2 = (2\\pi/L)^2$.', 'The factor is $1/e$ when $\\lambda_2Dt = 1$.'], solution: 'The factor $e^{-\\lambda_2Dt}$ equals $e^{-1}$ when $t = 1/(\\lambda_2 D) = L^2/(4\\pi^2D)$. Mode 1 takes four times as long, $L^2/(\\pi^2D)$. Shorter wavelengths fade faster, and doubling the rod lengthens every decay time fourfold.' },
      { id: 'p7', level: 3, type: 'open', tag: 'Separating a new equation', prompt: 'Dye spreads in a thin channel of water that drifts slowly toward $x = 0$, and both ends of the channel flush the dye away. A model is $\\pdv{u}{t} = \\pdv{^2u}{x^2} + 2\\pdv{u}{x}$ on $[0, \\pi]$, with $u(0, t) = u(\\pi, t) = 0$. Separate the variables and find all the separated solutions.', hints: ['Substitute $u = X(x)T(t)$ and divide by $XT$: $\\dfrac{T\'}{T} = \\dfrac{X\'\' + 2X\'}{X}$. Both sides equal one constant, $-\\lambda$.', 'The space equation $X\'\' + 2X\' + \\lambda X = 0$ has characteristic equation $r^2 + 2r + \\lambda = 0$ (Lesson M4.3), with roots $-1 \\pm \\sqrt{1 - \\lambda}$. Check $\\lambda < 1$, $\\lambda = 1$, and $\\lambda > 1$ against $X(0) = X(\\pi) = 0$.'], solution: '**Separate.** With $u = XT$: $XT\' = X\'\'T + 2X\'T$. Dividing by $XT$ gives $\\dfrac{T\'}{T} = \\dfrac{X\'\' + 2X\'}{X}$, a function of $t$ equal to a function of $x$, so both equal a constant $-\\lambda$. The end conditions give $X(0) = X(\\pi) = 0$.\n\n**The space equation.** $X\'\' + 2X\' + \\lambda X = 0$ has characteristic equation $r^2 + 2r + \\lambda = 0$, so $r = -1 \\pm \\sqrt{1 - \\lambda}$.\n\n**$\\lambda < 1$.** Two different real roots $r_1, r_2$, and $X = Ce^{r_1x} + De^{r_2x}$. Then $X(0) = C + D = 0$, and $X(\\pi) = C\\big(e^{r_1\\pi} - e^{r_2\\pi}\\big) = 0$ forces $C = 0$, so $X = 0$.\n\n**$\\lambda = 1$.** The repeated root $-1$, and $X = (C + Dx)e^{-x}$. Then $X(0) = C = 0$ and $X(\\pi) = D\\pi e^{-\\pi} = 0$, so $X = 0$.\n\n**$\\lambda > 1$.** Roots $-1 \\pm i\\nu$ with $\\nu = \\sqrt{\\lambda - 1} > 0$, and $X = e^{-x}(A\\cos\\nu x + B\\sin\\nu x)$. Then $X(0) = A = 0$ and $X(\\pi) = Be^{-\\pi}\\sin\\nu\\pi = 0$, so $\\nu = n = 1, 2, 3, \\dots$ and $\\lambda_n = n^2 + 1$.\n\n**The time part.** $T\' = -\\lambda_nT$ gives $T_n = e^{-(n^2 + 1)t}$.\n\n**Result.** $u_n = e^{-(n^2 + 1)t}\\,e^{-x}\\sin nx$ for $n = 1, 2, 3, \\dots$ Check: $\\pdv{^2u_n}{x^2} + 2\\pdv{u_n}{x} = -(n^2 + 1)\\,u_n = \\pdv{u_n}{t}$. The factor $e^{-x}$ piles each mode up toward $x = 0$, where the drift carries the dye, and every mode fades at the rate $n^2 + 1$ instead of $n^2$: the drift pushes dye out through the end at $x = 0$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'When the shape returns', prompt: 'A string with $L = 1$ and $c = 1$ starts at rest in the shape $\\sin(\\pi x) + 0.5\\sin(2\\pi x)$, so $u = \\sin(\\pi x)\\cos(\\pi t) + 0.5\\sin(2\\pi x)\\cos(2\\pi t)$. What is the first time $t > 0$ at which it returns to its starting shape?', answer: 2, tol: 0.005, hints: ['Both factors $\\cos(\\pi t)$ and $\\cos(2\\pi t)$ must return to 1 at the same time.', 'At $t = 1$, $\\cos(\\pi t) = -1$.'], solution: 'The shape returns when both time factors are back to 1. $\\cos(2\\pi t) = 1$ at every whole number, but $\\cos(\\pi t) = 1$ only at even whole numbers. At $t = 1$ the shape is $-\\sin(\\pi x) + 0.5\\sin(2\\pi x)$, a different shape. So the first return is at $t = 2$, the period of the slower mode.' }
    ],
    keyIdeas: [
      'A partial derivative such as $\\pdv{u}{x}$ differentiates in one variable while holding the others fixed.',
      'The wave equation $\\pdv{^2u}{t^2} = c^2\\pdv{^2u}{x^2}$ and the heat equation $\\pdv{u}{t} = D\\pdv{^2u}{x^2}$ both tie a time derivative to the curvature in space.',
      'Separation of variables puts $u = X(x)T(t)$. A function of $t$ that equals a function of $x$ for all $x$ and $t$ must be a constant, so the equation splits into two ordinary equations.',
      'With fixed ends the space parts are the eigenfunctions $\\sin(n\\pi x/L)$ of Lesson M4.4. Strings vibrate in standing waves at $\\omega_n = n\\pi c/L$; heat modes decay as $e^{-(n\\pi/L)^2Dt}$. Sums of separated solutions are solutions.'
    ],
    equations: [
      { label: 'Wave equation', tex: '\\pdv{^2u}{t^2} = c^2\\,\\pdv{^2u}{x^2}' },
      { label: 'Heat equation', tex: '\\pdv{u}{t} = D\\,\\pdv{^2u}{x^2}' },
      { label: 'Separation of variables', tex: 'u = X(x)\\,T(t), \\qquad \\frac{T\'\'}{c^2T} = -\\lambda = \\frac{X\'\'}{X}' },
      { label: 'Standing waves', tex: 'u_n = \\sin\\frac{n\\pi x}{L}\\,\\big(A_n\\cos\\omega_nt + B_n\\sin\\omega_nt\\big), \\quad \\omega_n = \\frac{n\\pi c}{L}' },
      { label: 'Heat modes', tex: 'u_n = e^{-(n\\pi/L)^2Dt}\\,\\sin\\frac{n\\pi x}{L}' }
    ],
    terms: [
      { term: 'Partial derivative', def: 'The derivative of a function of several variables with respect to one of them, the others held fixed; written $\\pdv{u}{x}$.' },
      { term: 'Partial differential equation', def: 'An equation for an unknown function of several variables that involves its partial derivatives.' },
      { term: 'Wave equation', def: '$\\pdv{^2u}{t^2} = c^2\\pdv{^2u}{x^2}$: acceleration proportional to curvature. Its solutions include waves moving at speed $c$.' },
      { term: 'Heat equation', def: '$\\pdv{u}{t} = D\\pdv{^2u}{x^2}$: rate of change proportional to curvature. It describes heat flow and diffusion.' },
      { term: 'Separation of variables', def: 'Looking for solutions $u = X(x)T(t)$, which turns a partial differential equation into ordinary ones linked by a separation constant.' },
      { term: 'Standing wave', def: 'A separated solution $\\sin(n\\pi x/L)\\cos\\omega_nt$ of the wave equation: a fixed shape that grows, shrinks, and flips, with nodes that never move.' }
    ],
    further: ['Lesson P.2 uses the wave equation for real waves, and Lesson 2.1 separates the Schrödinger equation with exactly the steps of this lesson.']
  });

  // ======================================================================= M4.6
  // A row of coefficient boxes linked by arrows: boxes = [{tex, at, color}], arrows = [{tex, at, color}] between them.
  function chainRow(g, s, key, y, boxes, arrows, o) {
    o = o || {};
    const c = g.c, x0 = o.x0 || 150, dx = o.dx || 215, bw = o.bw || 140, bh = 64;
    boxes.forEach((b, i) => {
      const a = g.alpha(s, b.at || 0);
      if (a <= 0) return;
      const x = x0 + i * dx;
      g.rect(x - bw / 2, y - bh / 2, bw, bh, { fill: '#131315', color: b.color || '#2A2A2F', width: b.color ? 2.5 : 1, alpha: a });
      g.tex(key + 'b' + i, b.tex, x, y, { size: o.size || 26, color: b.texColor || c.fg, alpha: a });
    });
    arrows.forEach((ar, i) => {
      const a = g.alpha(s, ar.at || 0);
      if (a <= 0) return;
      const xa = x0 + i * dx + bw / 2 + 6, xb = x0 + (i + 1) * dx - bw / 2 - 6;
      g.arrow(xa, y, xb, y, { color: ar.color || c.fg3, width: 2, head: 9, alpha: a });
      if (ar.tex) g.tex(key + 'a' + i, ar.tex, (xa + xb) / 2, y - 56, { size: o.arrowSize || 20, color: ar.color || c.fg2, alpha: a });
    });
  }
  QM.lesson({
    id: 'm4l6',
    title: 'Solving equations with power series',
    hook: 'When guessing fails, assume a power series and let the equation choose the coefficients.',
    objectives: [
      'Substitute a power series into a linear differential equation, shift indices so every sum carries the same power, and match coefficients.',
      'Derive and run a recursion relation, and recognize the series it produces.',
      'Explain why a series that never stops can grow too fast, and find the parameter values where it stops, as for the Hermite polynomials.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M4.6', title: 'Solving equations with power series', sub: 'When no guess works, let the equation choose the coefficients one at a time' },
        say: ['Exponentials, sines, and cosines solve every equation with constant coefficients.', 'When the coefficients depend on x, guessing usually fails. Instead, write the solution as a power series, and let the equation choose every coefficient.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Power series, recalled', 'Rediscovering cosine and sine from $y\'\' = -y$', 'Recursion relations: each coefficient fixes a later one', 'An equation with a parameter, where the series must stop', 'Terminating series: the Hermite polynomials'] },
        say: ['Here is the plan.', 'First, a quick reminder of power series.', 'Then we test the method on y double prime equals minus y, and rediscover cosine and sine.', 'Along the way, recursion relations, which fix each coefficient from an earlier one.', 'Then an equation with a parameter, where the series must stop.', 'And finally the polynomials that appear when it stops, the Hermite polynomials.'],
        hold: 1
      },
      {
        section: 'Power series',
        show: {
          type: 'eq', title: 'Power series, recalled',
          lines: [
            { tex: 'y(x) = \\sum_{n=0}^{\\infty} a_n x^n = a_0 + a_1 x + a_2 x^2 + a_3 x^3 + \\cdots', at: 0 },
            { tex: 'y\'(x) = \\sum_{n=1}^{\\infty} n\\,a_n x^{n-1}', note: 'differentiate term by term', at: 1 },
            { tex: 'y\'\'(x) = \\sum_{n=2}^{\\infty} n(n-1)\\,a_n x^{n-2}', note: 'once more; the first two terms are gone', at: 2 },
            { tex: 'a_0 = y(0), \\qquad a_1 = y\'(0)', note: 'the two starting conditions', at: 3, box: true }
          ]
        },
        say: ['A power series is an infinite polynomial: a sub zero plus a sub one x plus a sub two x squared, and so on.', 'Inside the interval where it converges, a power series can be differentiated term by term, like a polynomial: x to the n becomes n x to the n minus one.', 'Differentiating again gives y double prime. The first two terms are gone, so this sum starts at n equals two.', 'And a sub zero is y of zero, while a sub one is y prime of zero: the first two coefficients are the two starting conditions.']
      },
      {
        section: 'An equation we know',
        show: {
          type: 'eq', title: 'Substitute, then line up the powers',
          lines: [
            { tex: '\\sum_{n=2}^{\\infty} n(n-1)\\,a_n x^{n-2} = -\\sum_{n=0}^{\\infty} a_n x^n', note: 'substitute into $y\'\' = -y$', at: 0 },
            { tex: 'm = n - 2: \\qquad \\sum_{m=0}^{\\infty} (m+2)(m+1)\\,a_{m+2}\\,x^{m}', note: 'shift the index on the left', at: 1 },
            { tex: '\\sum_{n=0}^{\\infty} (n+2)(n+1)\\,a_{n+2}\\,x^{n} = -\\sum_{n=0}^{\\infty} a_n x^{n}', note: 'rename $m$ as $n$', at: 2, box: true }
          ]
        },
        say: ['Test the method on an equation whose answer we know, y double prime equals minus y. Substitute the series for both sides.', 'To compare the sides, we need the same power of x in both. On the left, write m for n minus two, so the sum starts at m equals zero.', 'Since m is only a counting label, rename it n. Now both sides are sums of x to the n, starting at n equals zero.']
      },
      {
        show: {
          type: 'eq', title: 'Match the coefficients',
          lines: [
            { tex: '(n+2)(n+1)\\,a_{n+2} = -a_n', note: 'the coefficients of $x^n$ must agree', at: 1 },
            { tex: 'a_{n+2} = -\\frac{a_n}{(n+2)(n+1)}', note: 'a recursion relation', at: 2, box: true }
          ]
        },
        say: ['Two power series that agree for every x must agree term by term. This is the uniqueness of power series.', 'So the coefficients of x to the n must match: n plus two, times n plus one, times a sub n plus two, equals minus a sub n.', 'Divide, and we get a rule: a sub n plus two equals minus a sub n, over n plus two times n plus one. A rule like this is called a recursion relation.', 'In words: the equation hands us a machine that produces the coefficients one at a time, each from the one two steps before.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Running the machine: two chains',
          draw(g, s) {
            const c = g.c;
            g.md('ev', 'even chain', 210, 175, { size: 21, color: c.fg2, alpha: g.alpha(s, 0) });
            g.md('od', 'odd chain', 210, 325, { size: 21, color: c.fg2, alpha: g.alpha(s, 0) });
            const ev = ['a_0', '-\\tfrac{a_0}{2!}', '\\tfrac{a_0}{4!}', '-\\tfrac{a_0}{6!}', '\\tfrac{a_0}{8!}'], od = ['a_1', '-\\tfrac{a_1}{3!}', '\\tfrac{a_1}{5!}', '-\\tfrac{a_1}{7!}', '\\tfrac{a_1}{9!}'];
            const evN = ['a_0', 'a_2', 'a_4', 'a_6', 'a_8'], odN = ['a_1', 'a_3', 'a_5', 'a_7', 'a_9'];
            chainRow(g, s, 'e', 235, ev.map((t, i) => ({ tex: s.cue >= 1 && i > 0 ? t : evN[i], at: 0 })), [0, 1, 2, 3].map(i => ({ tex: '\\times\\dfrac{-1}{' + (2 * i + 2) + '\\cdot' + (2 * i + 1) + '}', at: 0 })), { x0: 210 });
            chainRow(g, s, 'o', 385, od.map((t, i) => ({ tex: s.cue >= 2 && i > 0 ? t : odN[i], at: 0 })), [0, 1, 2, 3].map(i => ({ tex: '\\times\\dfrac{-1}{' + (2 * i + 3) + '\\cdot' + (2 * i + 2) + '}', at: 0 })), { x0: 210 });
            g.tex('sum', 'y = a_0\\Big(1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots\\Big) + a_1\\Big(x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots\\Big)', 640, 520, { size: 28, alpha: g.alpha(s, 3) });
            g.tex('res', 'y = a_0\\cos x + a_1\\sin x', 640, 600, { size: 32, color: c.purple, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Now run the machine. The rule links coefficients two apart, so even and odd coefficients form separate chains.', 'The even chain starts from a sub zero: a sub two is minus a sub zero over two, a sub four is a sub zero over four factorial, and the signs alternate.', 'The odd chain starts from a sub one: a sub three is minus a sub one over three factorial, then a sub one over five factorial, and so on.', 'Collect the two chains: the even one is the Taylor series of cosine, and the odd one that of sine.', 'So the method has rediscovered the general solution, a sub zero cosine x plus a sub one sine x, without any guessing.']
      },
      {
        show: {
          type: 'sim', title: 'The even chain, one term at a time', sim: 'm4Series', rect: { x: 60, y: 118, w: 1160, h: 552 },
          config: { mode: 'cos', a0: 1, a1: 0, terms: 0, script: [{ at: 0, terms: 22, dur: 13 }] }
        },
        say: ['Here is the even chain at work, one more power at a time. The gray curve is cosine.', 'Each new term extends the region where the purple partial sum hugs the curve. The series converges for every x, although far from zero it needs many terms.']
      },
      {
        section: 'When the coefficients vary',
        show: {
          type: 'eq', title: 'An equation no guess can solve',
          lines: [
            { tex: 'y\'\' - 2x\\,y\' + \\lambda\\,y = 0', note: '$\\lambda$ a constant; the middle coefficient depends on $x$', at: 0 },
            { tex: 'y = e^{rx}: \\quad r^2 - 2xr + \\lambda = 0 \\ \\text{ for every } x\\,?', note: 'impossible for a constant $r$, unless $\\lambda = 0$ (then $r = 0$)', at: 1 },
            { tex: 'y\'\' = \\sum_{n=0}^{\\infty} (n+2)(n+1)\\,a_{n+2}\\,x^n', note: 'shifted exactly as before', at: 2 },
            { tex: '-2x\\,y\' = \\sum_{n=0}^{\\infty} -2n\\,a_n\\,x^n, \\qquad \\lambda y = \\sum_{n=0}^{\\infty} \\lambda\\,a_n\\,x^n', note: '$x \\cdot x^{n-1} = x^n$; the $n = 0$ term is zero', at: 3 }
          ]
        },
        say: ['Now an equation that guessing cannot crack: y double prime minus two x y prime plus lambda y equals zero, with lambda a constant.', 'The guess e to the r x gives r squared minus two x r plus lambda equals zero for every x, which no constant r can satisfy unless lambda is zero.', 'So substitute a power series. The second derivative, shifted as before, gives n plus two, times n plus one, times a sub n plus two, times x to the n.', 'In the middle term, the factor x restores the power, so minus two x y prime gives minus two n a sub n x to the n, unshifted. Lambda y gives lambda a sub n x to the n.']
      },
      {
        show: {
          type: 'eq', title: 'The recursion relation',
          lines: [
            { tex: '\\sum_{n=0}^{\\infty}\\Big[(n+2)(n+1)\\,a_{n+2} - 2n\\,a_n + \\lambda\\,a_n\\Big]x^n = 0', note: 'collect the three sums', at: 0 },
            { tex: 'a_{n+2} = \\frac{2n - \\lambda}{(n+2)(n+1)}\\;a_n', note: 'each bracket must vanish', at: 1, box: true },
            { tex: '\\text{even chain from } a_0, \\qquad \\text{odd chain from } a_1', at: 2 }
          ]
        },
        say: ['Every term now carries x to the n, so collect the three sums and set each coefficient to zero.', 'Solving for the coefficient two steps up gives the recursion relation: a sub n plus two equals two n minus lambda, over n plus two times n plus one, times a sub n.', 'Again it links coefficients two apart: the even chain starts from a sub zero, the odd chain from a sub one.']
      },
      {
        show: {
          type: 'canvas', title: 'An unending chain grows like $e^{x^2}$',
          draw(g, s) {
            const c = g.c, lam = 3;
            const F = g.frame(130, 170, 640, 380, [0, 40], [0, 0.3]);
            g.grid(F, { yticks: [0, 0.1, 0.2, 0.3], xticks: [0, 10, 20, 30, 40], fmtY: v => v.toFixed(1) });
            g.text('n', F.x + F.w, F.y + F.h + 40, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
            g.text('ratio of neighbors, a(n+2) / a(n)', F.x, F.y - 18, { font: 'heading', size: 19, color: c.fg2 });
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1);
            for (let n = 2; n <= 40; n += 2) {
              const r1 = (2 * n - lam) / ((n + 2) * (n + 1)), r2 = 2 / (n + 2);
              if (r1 >= 0 && r1 <= 0.3) g.dot(F.X(n), F.Y(r1), { r: 6, color: c.purple, alpha: a0 });
              if (r2 <= 0.3 && n + 1 <= 40) g.dot(F.X(n + 1), F.Y(r2), { r: 6, color: c.teal, alpha: a1 });
            }
            g.tex('r1', '\\dfrac{a_{n+2}}{a_n} = \\dfrac{2n - \\lambda}{(n+2)(n+1)} \\approx \\dfrac{2}{n}', 1010, 225, { size: 24, color: c.purple, alpha: a0 });
            g.md('r1n', 'our chain, here with $\\lambda = 3$', 1010, 290, { size: 20, color: c.fg2, alpha: a0 });
            g.tex('r2', 'e^{x^2} = \\sum_{k} \\dfrac{x^{2k}}{k!}: \\quad \\dfrac{1}{k+1} = \\dfrac{2}{n + 2}', 1010, 370, { size: 24, color: c.teal, alpha: a1 });
            g.md('r2n', 'the series of $e^{x^2}$, with $n = 2k$', 1010, 432, { size: 20, color: c.fg2, alpha: a1 });
            g.md('same', 'Same ratios for large $n$, so the same growth.', 1010, 500, { size: 22, color: c.fg, width: 360, alpha: g.alpha(s, 2) });
            g.tex('bad', 'y\\,e^{-x^2/2} \\sim e^{+x^2/2} \\to \\infty', 1010, 585, { size: 27, color: c.coral, alpha: g.alpha(s, 3) });
          }
        },
        say: ['What happens far from zero? For large n, the ratio in the recursion is close to two over n.', 'Compare the series for e to the x squared: neighboring coefficients there have ratio one over k plus one, which, with n equal to two k, is two over n plus two.', 'For large n the ratios agree, so a chain that never ends grows as fast as e to the x squared; a careful estimate confirms this.', 'Suppose, as the physics will demand, that y times e to the minus x squared over two must stay small far away. An unending chain fails that test.']
      },
      {
        show: {
          type: 'canvas', title: 'The only escape: the chain stops',
          draw(g, s) {
            const c = g.c;
            g.tex('gen', '\\lambda = 2N: \\quad 2n - \\lambda = 0 \\ \\text{at } n = N \\;\\Longrightarrow\\; a_{N+2} = 0', 640, 185, { size: 28, alpha: g.alpha(s, 1) });
            g.md('ex', 'For example, $\\lambda = 4$, even chain:', 140, 240, { size: 21, color: c.fg2, anchor: 'w', alpha: g.alpha(s, 2) });
            const stopA = s.cue >= 2;
            const boxes = ['a_0 = 1', 'a_2 = -2', 'a_4 = 0', 'a_6 = 0', 'a_8 = 0'].map((t, i) => ({ tex: t, at: 2, color: i >= 2 ? c.good : null, texColor: i >= 2 ? c.good : null }));
            const arrows = [['\\times\\dfrac{0 - 4}{2\\cdot 1}', null], ['\\times\\dfrac{4 - 4}{4\\cdot 3}', c.good], ['', null], ['', null]].map(([t, col]) => ({ tex: t, at: 2, color: col || undefined }));
            if (stopA) chainRow(g, s, 'h', 358, boxes, arrows, { size: 24, x0: 210 });
            g.md('poly', 'The series is the polynomial $1 - 2x^2$.', 640, 440, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('off', 'The odd chain never stops, so it is switched off: $a_1 = 0$.', 640, 500, { size: 22, color: c.fg2, alpha: g.alpha(s, 3) });
            g.tex('vals', '\\lambda = 0,\\ 2,\\ 4,\\ 6,\\ \\dots', 640, 585, { size: 34, color: c.purple, alpha: g.alpha(s, 4) });
            g.rect(470, 553, 340, 64, { color: c.purple, width: 2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['There is exactly one escape: the chain must stop.', 'That happens when the numerator two n minus lambda vanishes for some n in the chain. If lambda equals two N, for a whole number N, then a sub N plus two is zero.', 'Then every later coefficient in that chain is zero too, as the boxes show for lambda equal to four: the series is a polynomial of degree N.', 'The other chain does not stop, so we switch it off: its starting coefficient is zero.', 'In words: acceptable solutions exist only for lambda equal to zero, two, four, six, and so on, just as the end conditions picked out special values in Lesson M4.4.'],
        hold: 1.5
      },
      {
        show: {
          type: 'sim', title: 'Stopping makes all the difference', sim: 'm4Series', rect: { x: 60, y: 118, w: 1160, h: 552 },
          config: { mode: 'hermite', lam: 3, chain: 'even', script: [{ at: 1, lam: 4, dur: 1.4 }, { at: 2, lam: 4.2, dur: 1 }] }
        },
        say: ['The curve is the even chain times e to the minus x squared over two, with lambda equal to three. Far from the middle, it shoots off.', 'Now set lambda to four. The chain stops after a sub two, the solution is the polynomial one minus two x squared, and the curve dies away on both sides.', 'Nudge lambda to four point two, and the chain no longer stops. Even this small change makes the curve run away far out.']
      },
      {
        show: {
          type: 'eq', title: 'Hermite polynomials',
          lines: [
            { tex: '\\lambda = 4: \\quad a_2 = \\frac{0 - 4}{2 \\cdot 1}\\,a_0 = -2a_0', note: 'recursion with $n = 0$', at: 0 },
            { tex: 'a_4 = \\frac{4 - 4}{4 \\cdot 3}\\,a_2 = 0', note: '$n = 2$: the chain stops', at: 1 },
            { tex: 'y = a_0\\,(1 - 2x^2), \\quad a_0 = -2: \\quad H_2(x) = 4x^2 - 2', note: 'convention: leading coefficient $2^N$', at: 2, box: true },
            { tex: 'H_0 = 1, \\quad H_1 = 2x, \\quad H_2 = 4x^2 - 2, \\quad H_3 = 8x^3 - 12x', at: 3 }
          ]
        },
        say: ['With lambda equal to four and n equal to zero, the recursion gives a sub two equals minus two a sub zero.', 'With n equal to two, the numerator is four minus four, so a sub four is zero and the chain stops.', 'So y is a sub zero times one minus two x squared. With a sub zero equal to minus two, this is four x squared minus two, the Hermite polynomial H sub two, whose leading coefficient is two to the N.', 'The list begins H sub zero equals one, H sub one equals two x, and H sub three equals eight x cubed minus twelve x. In Lesson 2.10, these times e to the minus x squared over two are the oscillator states.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Substitute $y = \\sum a_nx^n$, shift indices so every sum carries $x^n$, and match coefficients.',
            'The result is a recursion relation. For $y\'\' = -y$ it rebuilds $a_0\\cos x + a_1\\sin x$.',
            'For $y\'\' - 2xy\' + \\lambda y = 0$, $a_{n+2} = \\frac{2n - \\lambda}{(n+2)(n+1)}a_n$, and an unending chain grows like $e^{x^2}$.',
            'The chain stops only when $\\lambda = 2N$, giving the Hermite polynomials $H_N$.'
          ]
        },
        say: ['To recap.', 'To solve with a power series: substitute it, shift indices so every sum carries the same power, and match coefficients.', 'The result is a recursion relation. For y double prime equals minus y, it rebuilds cosine and sine.', 'For the equation with the parameter lambda, a chain that never ends grows like e to the x squared.', 'Requiring the chain to stop allows only lambda equal to two N, and produces the Hermite polynomials. In Lesson 4.6, the same idea gives the energies of hydrogen.']
      }
    ],
    explore: [
      {
        sim: 'm4Series', title: 'Partial sums of a series solution',
        config: { mode: 'cos', a0: 1, a1: 0, terms: 4 },
        intro: 'The coefficients come from the recursion $a_{n+2} = -a_n/((n+2)(n+1))$ for $y\'\' = -y$, starting from $a_0 = y(0)$ and $a_1 = y\'(0)$. The purple curve keeps the powers up to the one you choose.',
        tasks: [
          'With $a_0 = 1$ and $a_1 = 0$, predict $a_2$, $a_4$, and $a_6$ before you look at the list. Then check.',
          'Increase the highest power one step at a time. Why does the curve change only at every second step?',
          'How many powers do you need before the error at $x = 3$ is below $0.01$? Predict first, using the size of the next term $3^n/n!$.',
          'Set $a_0 = 0$ and $a_1 = 1$. Which function does the series now build?'
        ]
      },
      {
        sim: 'm4Series', title: 'When does the chain stop?',
        config: { mode: 'hermite', lam: 3, chain: 'even' },
        intro: 'The curve is $y(x)\\,e^{-x^2/2}$, where $y$ is one chain of the series solution of $y\'\' - 2xy\' + \\lambda y = 0$. The list shows the first coefficients of that chain.',
        tasks: [
          'With the even chain, slide $\\lambda$ from 3 to 5. At which value does the curve stop running away? Predict from $\\lambda = 2N$ first.',
          'At $\\lambda = 8$, predict $a_2$ and $a_4$ from the recursion, then compare with the list. What degree is the polynomial?',
          'Set $\\lambda = 6$ with the even chain. Does it stop? Now switch to the odd chain. Explain the difference.',
          'Set $\\lambda = 4$ and count the zeros of the curve. Repeat for $\\lambda = 6$ (odd) and $\\lambda = 8$ (even). What is the pattern?'
        ]
      }
    ],
    examples: [
      {
        title: 'A recursion that reaches back two steps',
        prompt: 'Solve $y\' = (1 + 2x)\\,y$ with $y(0) = 1$ by a power series. Find the coefficients up to $x^4$, and check them against the exact solution.',
        steps: [
          '**Substitute.** With $y = \\sum a_nx^n$: $y\' = \\sum_{n \\ge 1} n\\,a_nx^{n-1}$, and $(1 + 2x)\\,y = \\sum_{n \\ge 0} a_nx^n + \\sum_{n \\ge 0} 2a_nx^{n+1}$.',
          '**Shift so every sum carries $x^m$.** On the left put $m = n - 1$: $\\;\\sum_{m \\ge 0}(m+1)\\,a_{m+1}x^m$. In the last sum put $m = n + 1$: $\\;\\sum_{m \\ge 1} 2a_{m-1}x^m$, which has no $x^0$ term.',
          '**Match $x^0$.** Only the first two sums have one, so $a_1 = a_0$.',
          '**Match $x^m$ for $m \\ge 1$.** $(m+1)\\,a_{m+1} = a_m + 2a_{m-1}$, so $a_{m+1} = \\dfrac{a_m + 2a_{m-1}}{m+1}$: each coefficient comes from the two before it.',
          '**Run it from $a_0 = y(0) = 1$.** $a_1 = 1$, then $a_2 = \\tfrac{1 + 2}{2} = \\tfrac32$, $a_3 = \\tfrac{3/2 + 2}{3} = \\tfrac76$, and $a_4 = \\tfrac{7/6 + 3}{4} = \\tfrac{25}{24}$.',
          '**The exact solution.** Separation of variables (Lesson M4.1): $\\int \\dd y/y = \\int (1 + 2x)\\,\\dd x$ gives $\\ln y = x + x^2$, with no added constant because $y(0) = 1$. So $y = e^{x}\\,e^{x^2}$.',
          '**Check.** Multiply $e^x = 1 + x + \\tfrac{x^2}{2} + \\tfrac{x^3}{6} + \\tfrac{x^4}{24} + \\cdots$ by $e^{x^2} = 1 + x^2 + \\tfrac{x^4}{2} + \\cdots$. The $x^2$ terms give $\\tfrac12 + 1 = \\tfrac32$, the $x^3$ terms $\\tfrac16 + 1 = \\tfrac76$, and the $x^4$ terms $\\tfrac{1}{24} + \\tfrac12 + \\tfrac12 = \\tfrac{25}{24}$. They agree.'
        ],
        takeaway: 'Shift each sum so it carries $x^m$, and treat the lowest powers separately when the sums start at different places. A recursion can reach back more than one step.'
      },
      {
        title: 'Only one chain can stop',
        prompt: 'For $y\'\' - 2xy\' + \\lambda y = 0$, take $y(0) = 1$ and $y\'(0) = 1$, so both chains are switched on. Is there any $\\lambda$ for which this solution is a polynomial? Work through $\\lambda = 4$ first.',
        steps: [
          '**Both chains are on.** $a_0 = y(0) = 1$ starts the even chain, and $a_1 = y\'(0) = 1$ starts the odd chain. The solution is the sum of the two.',
          '**The even chain at $\\lambda = 4$.** The recursion $a_{n+2} = \\dfrac{2n - 4}{(n+2)(n+1)}\\,a_n$ gives $a_2 = \\dfrac{0 - 4}{2}\\cdot 1 = -2$ and $a_4 = \\dfrac{4 - 4}{12}\\,a_2 = 0$. It stops, leaving $1 - 2x^2$.',
          '**The odd chain at $\\lambda = 4$.** $a_3 = \\dfrac{2 - 4}{6}\\cdot 1 = -\\tfrac13$, then $a_5 = \\dfrac{6 - 4}{20}\\,a_3 = -\\tfrac{1}{30}$ and $a_7 = \\dfrac{10 - 4}{42}\\,a_5 = -\\tfrac{1}{210}$.',
          '**It never stops.** On the odd chain $n$ is odd, so the numerator $2n - 4$ is never zero, and no odd coefficient vanishes. The solution is not a polynomial.',
          '**Any $\\lambda$.** The even chain stops only if $2n - \\lambda = 0$ for an even $n$, so $\\lambda = 0, 4, 8, \\dots$ The odd chain stops only for an odd $n$, so $\\lambda = 2, 6, 10, \\dots$ No value is on both lists.',
          '**Conclusion.** With $y(0)$ and $y\'(0)$ both nonzero, the solution is never a polynomial. At $\\lambda = 4$ the polynomial solutions are the multiples of $1 - 2x^2$, and all of them have $y\'(0) = 0$.'
        ],
        takeaway: 'Each allowed value $\\lambda = 2N$ stops only one chain, so the other chain must be switched off by its starting value. Requiring a polynomial fixes $\\lambda$ and one starting condition, much as finiteness fixed a starting slope in Lesson M4.3.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Running a recursion', prompt: 'For $y\'\' = -y$, the recursion is $a_{n+2} = -a_n/((n+2)(n+1))$. With $a_0 = 1$ and $a_1 = 0$, find $a_4$.', answer: 0.041667, tol: 0.005, hints: ['First find $a_2$ from $n = 0$.'], solution: '$a_2 = -a_0/(2\\cdot1) = -\\tfrac12$ and $a_4 = -a_2/(4\\cdot3) = \\tfrac{1}{24} \\approx 0.0417$, the coefficient of $x^4$ in $\\cos x$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Chains', prompt: 'In the recursion $a_{n+2} = -a_n/((n+2)(n+1))$, which coefficients does $a_0$ determine?', choices: ['All of them', 'Only the even ones, $a_2, a_4, \\dots$', 'Only the odd ones, $a_3, a_5, \\dots$', 'Only $a_2$'], answer: 1, why: ['The rule links coefficients two apart, so $a_0$ never reaches the odd ones.', 'Each step adds 2 to the index, so from $a_0$ you reach $a_2$, $a_4$, and so on. Correct.', 'The odd ones come from $a_1$.', 'The rule can be applied again and again: $a_2$ gives $a_4$, and so on.'], hints: ['How far apart are the coefficients that the rule connects?'], solution: 'The rule connects $a_n$ to $a_{n+2}$, so $a_0$ fixes $a_2$, which fixes $a_4$, and so on: the even chain. The odd chain starts from $a_1$. Two independent chains match the two free constants of a second-order equation.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'First order', prompt: 'Substituting $y = \\sum a_nx^n$ into $y\' = y$ gives the recursion $a_{n+1} = a_n/(n+1)$. With $a_0 = 1$, find $a_5$.', answer: 0.0083333, tol: 0.005, hints: ['$a_1 = a_0/1$, $a_2 = a_1/2$, and so on.'], solution: '$a_1 = 1$, $a_2 = \\tfrac12$, $a_3 = \\tfrac16$, $a_4 = \\tfrac{1}{24}$, $a_5 = \\tfrac{1}{120} \\approx 0.00833$. In general $a_n = 1/n!$, so $y = \\sum x^n/n! = e^x$, as expected for $y\' = y$.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'A new equation', prompt: 'Substitute a power series into $y\'\' = (1 + x)\\,y$, an equation that no exponential solves. Matching $x^0$ gives $2a_2 = a_0$, and for $n \\ge 1$ the recursion is $a_{n+2} = \\dfrac{a_n + a_{n-1}}{(n+2)(n+1)}$, which uses two earlier coefficients. With $a_0 = 1$ and $a_1 = 0$, find $a_5$.', answer: 0.033333, tol: 0.005, hints: ['First $a_2 = \\tfrac12$. Then $n = 1$ gives $a_3$ from $a_1$ and $a_0$.', '$a_5$ comes from $n = 3$, using $a_3$ and $a_2$.'], solution: '$a_2 = a_0/2 = \\tfrac12$. With $n = 1$: $a_3 = (a_1 + a_0)/(3\\cdot2) = \\tfrac16$. With $n = 2$: $a_4 = (a_2 + a_1)/(4\\cdot3) = \\tfrac{1}{24}$. With $n = 3$: $a_5 = (a_3 + a_2)/(5\\cdot4) = \\big(\\tfrac16 + \\tfrac12\\big)/20 = \\tfrac{1}{30} \\approx 0.0333$. So $y = 1 + \\tfrac{x^2}{2} + \\tfrac{x^3}{6} + \\tfrac{x^4}{24} + \\tfrac{x^5}{30} + \\cdots$. This recursion does not split into even and odd chains, because it mixes neighboring coefficients.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'The parameter equation', prompt: 'For $y\'\' - 2xy\' + \\lambda y = 0$ with $\\lambda = 3$, the value in the lecture’s runaway picture, start the even chain at $a_0 = 1$. Find $a_4$.', answer: -0.125, tol: 0.005, hints: ['$a_{n+2} = \\dfrac{2n - \\lambda}{(n+2)(n+1)}a_n$, first with $n = 0$, then with $n = 2$.'], solution: '$a_2 = \\dfrac{0 - 3}{2}\\cdot1 = -\\tfrac32$ and $a_4 = \\dfrac{4 - 3}{12}\\cdot\\big(-\\tfrac32\\big) = -\\tfrac18$. The numerators $2n - 3$ are odd numbers, never zero, so this chain never stops: $\\lambda = 3$ is not an allowed value, which is why the lecture’s curve ran away.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'A terminating chain', prompt: 'For $y\'\' - 2xy\' + 6y = 0$, the odd chain started at $a_1 = 1$ stops. Find the polynomial $y(x)$. Enter it using `x`.', answer: 'x - 2*x^3/3', vars: { x: [-1.5, 1.5] }, placeholder: 'x - ...', hints: ['Use the recursion with $n = 1$, then $n = 3$.'], solution: '$a_3 = \\dfrac{2 - 6}{3\\cdot2}a_1 = -\\tfrac23$ and $a_5 = \\dfrac{6 - 6}{5\\cdot4}a_3 = 0$, so $y = x - \\tfrac23x^3$. Multiplying by $-12$ gives $8x^3 - 12x = H_3(x)$. Check: $y\'\' - 2xy\' + 6y = -4x - 2x(1 - 2x^2) + 6x - 4x^3 = 0$.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'A chain that blows up', prompt: 'The equation $(1 - x^2)\\,y\'\' - 2x\\,y\' + \\mu\\,y = 0$ appears in Lesson 4.3, where $x$ runs from $-1$ to $1$. A power series gives $a_{n+2} = \\dfrac{n(n+1) - \\mu}{(n+2)(n+1)}\\,a_n$. Take $\\mu = 2$. The odd chain stops at once, giving $y = x$, but the even chain does not. Start it at $a_0 = 1$ and find $a_6$.', answer: -0.2, tol: 0.005, hints: ['With $n = 0$: $a_2 = \\dfrac{0 - 2}{2}\\,a_0$.', 'Then use $n = 2$ and $n = 4$. The numerators are $6 - 2$ and $20 - 2$.'], solution: '$a_2 = \\dfrac{0 - 2}{2} = -1$, then $a_4 = \\dfrac{6 - 2}{12}\\,(-1) = -\\tfrac13$, and $a_6 = \\dfrac{20 - 2}{30}\\big(-\\tfrac13\\big) = -\\tfrac15$. The pattern continues as $a_{2k} = -\\dfrac{1}{2k - 1}$, so $y = 1 - x^2 - \\tfrac{x^4}{3} - \\tfrac{x^6}{5} - \\cdots$. At $x = \\pm 1$ this is $1 - \\big(1 + \\tfrac13 + \\tfrac15 + \\cdots\\big)$, and the reciprocals of the odd numbers add up without limit, so this solution blows up at the ends. In Lesson 4.3 the ends are the poles of a sphere, where the wave function must stay finite, so only chains that stop survive: they stop when $\\mu = N(N + 1)$, the origin of the angular momentum values $l(l + 1)$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Why only one λ', prompt: 'Check directly that $H_3 = 8x^3 - 12x$ solves $y\'\' - 2xy\' + 6y = 0$. Then use the recursion to show that no other value of $\\lambda$ gives a polynomial solution of degree exactly 3.', hints: ['For the check, compute $y\'$ and $y\'\'$ and substitute.', 'A degree-3 polynomial in the odd chain needs $a_3 \\neq 0$ and $a_5 = 0$.'], solution: 'With $y = 8x^3 - 12x$: $y\' = 24x^2 - 12$ and $y\'\' = 48x$, so $y\'\' - 2xy\' + 6y = 48x - 48x^3 + 24x + 48x^3 - 72x = 0$. For the second part, a polynomial of degree exactly 3 must come from the odd chain (the even chain has only even powers), with $a_3 \\neq 0$ and every higher coefficient zero. The recursion gives $a_5 = \\dfrac{6 - \\lambda}{20}a_3$, which vanishes only if $\\lambda = 6$. So $\\lambda = 6$ is the only value, and the polynomial is a multiple of $H_3$.' }
    ],
    keyIdeas: [
      'Substitute $y = \\sum a_nx^n$, differentiate term by term, shift indices so every sum carries $x^n$, and match coefficients: the equation becomes a recursion relation.',
      'For $y\'\' = -y$ the recursion $a_{n+2} = -a_n/((n+2)(n+1))$ produces two chains, the series of $\\cos x$ and $\\sin x$; $a_0$ and $a_1$ are the starting conditions.',
      'For $y\'\' - 2xy\' + \\lambda y = 0$, $a_{n+2} = \\frac{2n - \\lambda}{(n+2)(n+1)}a_n$. An unending chain has neighbor ratios near $2/n$ and grows like $e^{x^2}$.',
      'The chain stops only when $\\lambda = 2N$; the result is a polynomial of degree $N$, the Hermite polynomial $H_N$ after scaling. Requiring controlled growth picks out special parameter values.'
    ],
    equations: [
      { label: 'Term-by-term derivatives', tex: 'y = \\sum a_nx^n, \\quad y\'\' = \\sum_{n=0}^{\\infty}(n+2)(n+1)\\,a_{n+2}x^n' },
      { label: 'Recursion for y″ = −y', tex: 'a_{n+2} = -\\frac{a_n}{(n+2)(n+1)}' },
      { label: 'Recursion for y″ − 2xy′ + λy = 0', tex: 'a_{n+2} = \\frac{2n - \\lambda}{(n+2)(n+1)}\\,a_n' },
      { label: 'Termination', tex: '\\lambda = 2N \\quad\\Longrightarrow\\quad a_{N+2} = 0' },
      { label: 'First Hermite polynomials', tex: 'H_0 = 1,\\ H_1 = 2x,\\ H_2 = 4x^2 - 2,\\ H_3 = 8x^3 - 12x' }
    ],
    terms: [
      { term: 'Power series', def: 'An infinite sum $\\sum a_nx^n$; inside its interval of convergence it can be differentiated term by term.' },
      { term: 'Index shift', def: 'Renaming the summation index, such as $m = n - 2$, so that two sums carry the same power of $x$ and can be compared.' },
      { term: 'Recursion relation', def: 'A rule that gives each coefficient from earlier ones, such as $a_{n+2} = -a_n/((n+2)(n+1))$.' },
      { term: 'Terminating series', def: 'A series solution whose recursion produces only zeros after some point, so that it is a polynomial.' },
      { term: 'Hermite polynomials', def: 'The polynomial solutions $H_N$ of $y\'\' - 2xy\' + 2Ny = 0$, scaled to leading coefficient $2^N$: $H_0 = 1$, $H_1 = 2x$, $H_2 = 4x^2 - 2$, and so on.' }
    ],
    further: ['Lesson 2.10 meets the Hermite polynomials again as the quantum oscillator’s states, Lesson 4.3 uses the series idea for the angular part of an atom, and Lesson 4.6 uses a series that must stop to find the energies of hydrogen.']
  });
})();
