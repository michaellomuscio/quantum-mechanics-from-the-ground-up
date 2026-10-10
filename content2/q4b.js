/* Part III · Unit 4 · lessons 4.6 to 4.10 (edition 2).
   4.6 Hydrogen: solving the radial equation      4.7 Hydrogen: energies and the spectrum
   4.8 Hydrogen: wave functions and orbitals       4.9 Angular momentum: commutators and ladders
   4.10 Angular momentum: the allowed values
   Scene code adapted from edition-1 content/u4.js (u4l3 to u4l5); sims in src/sims2/q4b.js. */
(function () {
  'use strict';
  const PI = Math.PI;

  // ---------- shared helpers ----------
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const ease = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const minus = v => String(v).replace(/-/g, '−');

  // The hydrogen series of lesson 4.6: c_{j+1} = (2(j + l + 1) − ρ0)/((j + 1)(j + 2l + 2)) c_j, c_0 = 1.
  const topOf = (l, rho0, j) => 2 * (j + l + 1) - rho0;
  function stopAt(l, rho0) { const N = rho0 / 2 - l - 1, k = Math.round(N); return k >= 0 && Math.abs(N - k) < 1e-9 ? k : -1; }
  function coefList(l, rho0, J) { const c = [1], N = stopAt(l, rho0); for (let j = 0; j < J; j++) c.push(N >= 0 && j >= N ? 0 : c[j] * topOf(l, rho0, j) / ((j + 1) * (j + 2 * l + 2))); return c; }
  function vSum(l, rho0, rho) {
    const N = stopAt(l, rho0);
    let s = 0, t = 1;
    for (let j = 0; j < 900; j++) {
      s += t;
      if (N >= 0 && j >= N) break;
      t *= topOf(l, rho0, j) / ((j + 1) * (j + 2 * l + 2)) * rho;
      if (j > 2 * rho + 30 && Math.abs(t) < 1e-17 * Math.abs(s)) break;
    }
    return s;
  }
  // u at x = r/a, where ρ = κr = 2x/ρ0
  const uAt = (l, rho0, x) => { const rho = 2 * x / rho0; return Math.pow(rho, l + 1) * Math.exp(-rho) * vSum(l, rho0, rho); };

  // =====================================================================================
  // 4.6  Hydrogen: solving the radial equation
  // =====================================================================================
  QM.lesson({
    id: 'q4l6',
    title: 'Hydrogen: solving the radial equation',
    hook: 'A power series that must stop forces the energies of hydrogen.',
    objectives: [
      'Write the radial equation for hydrogen in the dimensionless form $u\'\' = \\big[1 - \\rho_0/\\rho + l(l+1)/\\rho^2\\big]u$, and say what the Bohr radius $a$, the decay constant $\\kappa$, and the number $\\rho_0$ mean.',
      'Build in the behavior of $u$ far from and close to the nucleus, and derive the equation and the recursion for the power series $v(\\rho)$ that remains.',
      'Explain why the series must stop, and derive from that $\\rho_0 = 2n$, $l \\le n - 1$, and $E_n = -\\hbar^2/(2m_ea^2n^2) = -13.6\\ \\text{eV}/n^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.6', title: 'Hydrogen: solving the radial equation', sub: 'A power series that must stop, and the energies it forces', size: 104 },
        say: [
          'Hydrogen is one electron bound to one proton: the simplest atom, and the one real atom whose Schrödinger equation can be solved exactly.',
          'In this lesson we solve its radial equation with a power series, as in Part One.',
          'The energies will come from a single demand: the series must stop.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The Coulomb potential in the radial equation', 'Natural units: the Bohr radius and a distance without units', 'The two ends: far from the nucleus and close to it', 'A power series and the rule for its coefficients', 'Why the series must stop, and the energies that follow'] },
        say: [
          'Here is the plan.',
          'We put the Coulomb attraction into the radial equation of Lesson 4.4.',
          'We gather the constants into a natural length and a distance without units.',
          'We find how the solution behaves far from the nucleus and close to it.',
          'We write what is left as a power series, and find the rule for its coefficients.',
          'And we see why the series must stop, and how that fixes the energies.'
        ],
        hold: 1
      },
      {
        section: 'The equation',
        show: {
          type: 'eq', title: 'An electron held by a proton', size: 'sm',
          lines: [
            { tex: 'V(r) = -\\frac{e^2}{4\\pi\\epsilon_0\\,r}', at: 0 },
            { tex: 'r:\\ \\text{distance}, \\qquad e:\\ \\text{size of the electron charge}, \\qquad \\epsilon_0:\\ \\text{constant of Coulomb’s law}', size: 24, color: 'fg2', at: 0 },
            { tex: 'M_{\\text{proton}} \\approx 1836\\,m_e', note: 'hold the proton fixed at the origin', at: 1 },
            { tex: "-\\frac{\\hbar^2}{2m_e}\\,\\dv{^2u}{r^2} + \\Big[-\\frac{e^2}{4\\pi\\epsilon_0\\,r} + \\frac{\\hbar^2\\,l(l+1)}{2m_e\\,r^2}\\Big]\\,u = E\\,u", box: true, note: 'Lesson 4.4, with $u = rR$; $l$: the orbital quantum number', at: 2 },
            { tex: 'm_e:\\ \\text{electron mass}, \\qquad E < 0', note: 'bound states', at: 3 }
          ]
        },
        say: [
          'The electron and the proton attract, with the Coulomb potential energy shown. Here e is the size of the electron’s charge, r is their distance apart, and epsilon zero is Coulomb’s constant.',
          'The proton is about eighteen hundred times heavier, so we hold it fixed at the origin. Lesson 4.7 corrects for its small motion.',
          'Put this potential into the radial equation of Lesson 4.4, written for u, which is r times the radial function R.',
          'We write m sub e for the electron’s mass, keeping the letter m free for the magnetic quantum number. Bound states have negative energy.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Gather the constants', size: 'sm',
          lines: [
            { tex: "\\dv{^2u}{r^2} = \\Big[-\\frac{2m_eE}{\\hbar^2} \\;-\\; \\frac{2m_e e^2}{4\\pi\\epsilon_0\\hbar^2}\\,\\frac{1}{r} \\;+\\; \\frac{l(l+1)}{r^2}\\Big]\\,u", note: 'multiply by $-2m_e/\\hbar^2$; move $Eu$ to the right', at: 1 },
            { tex: '\\kappa \\equiv \\frac{\\sqrt{-2m_eE}}{\\hbar}', note: 'real, because $E < 0$; the first term is $\\kappa^2$', at: 2 },
            { tex: 'a \\equiv \\frac{4\\pi\\epsilon_0\\hbar^2}{m_e e^2} = 0.0529\\ \\text{nm}', note: 'the Bohr radius; the middle term is $2/(ar)$', at: 3 },
            { tex: "\\dv{^2u}{r^2} = \\Big[\\kappa^2 - \\frac{2}{a\\,r} + \\frac{l(l+1)}{r^2}\\Big]\\,u", box: true, at: 4 }
          ]
        },
        say: [
          'First, gather the constants into two numbers that mean something.',
          'Multiply by minus two m sub e over h-bar squared, and move the energy term to the right. Now u double prime equals a bracket of three terms, times u.',
          'The first term is positive, because E is negative. Call it kappa squared. Kappa has units of one over length, and it will set how fast u dies away.',
          'In the middle term, the constants combine into a length: a, the Bohr radius, about five hundredths of a nanometer. The term becomes two over a r.',
          'With these two names, the equation is much cleaner.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A distance without units', size: 'sm',
          lines: [
            { tex: '\\rho \\equiv \\kappa\\,r', note: 'a pure number', at: 0 },
            { tex: "\\dv{u}{r} = \\kappa\\,\\dv{u}{\\rho}, \\qquad \\dv{^2u}{r^2} = \\kappa^2\\,\\dv{^2u}{\\rho^2}", note: 'chain rule', at: 1 },
            { tex: "\\kappa^2\\,\\dv{^2u}{\\rho^2} = \\Big[\\kappa^2 - \\frac{2\\kappa}{a\\,\\rho} + \\frac{\\kappa^2\\,l(l+1)}{\\rho^2}\\Big]\\,u", note: 'put $r = \\rho/\\kappa$', at: 2 },
            { tex: "\\dv{^2u}{\\rho^2} = \\Big[1 - \\frac{\\rho_0}{\\rho} + \\frac{l(l+1)}{\\rho^2}\\Big]\\,u, \\qquad \\rho_0 \\equiv \\frac{2}{\\kappa a}", box: true, note: 'divide by $\\kappa^2$', at: 3 }
          ]
        },
        say: [
          'One over kappa is a natural length, so measure distance in that unit: rho equals kappa r, a pure number.',
          'By the chain rule, each derivative with respect to r brings out a factor of kappa, so the second derivative brings out kappa squared.',
          'In the bracket, replace r by rho over kappa.',
          'Divide everything by kappa squared. One number is left over: rho zero, equal to two over kappa a.',
          'In words: the energy now hides inside rho zero. Finding the allowed energies means finding the allowed values of this one number.'
        ],
        hold: 1.2
      },
      {
        section: 'The two ends',
        show: {
          type: 'canvas', title: 'Far from the nucleus, and close to it',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            // far side
            const F1 = g.frame(130, 250, 420, 270, [0, 4], [0, 3]);
            g.grid(F1, { yticks: [0, 1, 2, 3], ylabels: false, xticks: [0, 1, 2, 3, 4], xlabel: 'ρ', alpha: a0 });
            g.tex('farEq', "\\displaystyle \\text{far:}\\quad \\dv{^2u}{\\rho^2} \\approx u", F1.x + F1.w / 2, 196, { size: 30, alpha: a0 });
            // the two solutions are drawn when the narration names them (cue 1); the verdicts follow a moment later
            const sw1 = ease(since(s, 1) / 1.4), aK = ease((since(s, 1) - 2.6) / 0.6);
            g.fn(F1, x => Math.exp(-x), { color: c.teal, width: 3.5, upto: sw1, alpha: a1 });
            g.fn(F1, x => Math.exp(x), { color: c.coral, width: 3, upto: sw1, alpha: a1 * (1 - 0.7 * aK) });
            g.tex('em', 'e^{-\\rho}', F1.X(1.25), F1.Y(0.62), { size: 30, color: c.teal, alpha: a1 * sw1 });
            g.tex('ep', 'e^{+\\rho}', F1.X(0.62), F1.Y(2.35), { size: 30, color: c.coral, alpha: a1 * sw1 * (1 - 0.5 * aK) });
            g.md('keep', 'keep: it stays finite', F1.X(2.1), F1.Y(0.95), { size: 21, color: c.teal, anchor: 'w', alpha: aK });
            g.md('drop', 'rule out: it grows without limit', F1.X(1.18), F1.Y(2.7), { size: 21, color: c.coral, anchor: 'w', alpha: aK });
            // near side
            const F2 = g.frame(740, 250, 400, 270, [0, 1.2], [0, 1.8]);
            g.grid(F2, { yticks: [0, 0.6, 1.2, 1.8], ylabels: false, xticks: [0, 0.4, 0.8, 1.2], xlabel: 'ρ', alpha: a2 });
            g.tex('nearEq', "\\displaystyle \\text{near:}\\quad \\dv{^2u}{\\rho^2} \\approx \\frac{l(l+1)}{\\rho^2}\\,u", F2.x + F2.w / 2, 196, { size: 30, alpha: a2 });
            const sw2 = ease(since(s, 2) / 1.4), cols = [c.purple, c.sky, c.gold];
            [0, 1, 2].forEach(l => {
              g.fn(F2, x => Math.pow(x, l + 1), { color: cols[l], width: 3, upto: sw2, alpha: a2 });
              g.tex('nl' + l, 'l = ' + l, F2.X(1.2) + 12, F2.Y(Math.pow(1.2, l + 1)), { size: 22, color: cols[l], anchor: 'w', alpha: a2 * sw2 });
            });
            g.tex('nearSol', 'u \\approx \\rho^{\\,l+1}', F2.X(0.3), F2.Y(1.45), { size: 30, color: c.fg, alpha: a2 * sw2 });
            g.text('Lesson 4.4', F2.X(0.3), F2.Y(1.45) + 34, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a2 * sw2 });
            // both ends built in
            if (a3 > 0) {
              g.rect(400, 584, 480, 66, { color: c.purple, width: 2, alpha: a3 });
              g.tex('peel', 'u(\\rho) = \\rho^{\\,l+1}\\,e^{-\\rho}\\,v(\\rho)', 640, 617, { size: 34, alpha: a3 });
            }
          }
        },
        say: [
          'Now the two ends. Far from the nucleus, rho is large, the terms with one over rho fade, and u double prime is about u.',
          'Its solutions are e to the minus rho and e to the plus rho. As in Lesson M4.3, only the decaying one stays finite.',
          'Close to the nucleus, the l times l plus one over rho squared term wins, and Lesson 4.4 showed that u grows like rho to the l plus one.',
          'So build both ends in by hand: write u as rho to the l plus one, times e to the minus rho, times a new function v.'
        ]
      },
      {
        section: 'The equation for v',
        show: {
          type: 'eq', title: 'Build in the far end first', size: 'sm',
          lines: [
            { tex: 'u = e^{-\\rho}\\,w', note: 'a new unknown $w(\\rho)$; primes now mean $\\dd/\\dd\\rho$', at: 0 },
            { tex: "u' = e^{-\\rho}\\,(w' - w), \\qquad u'' = e^{-\\rho}\\,(w'' - 2w' + w)", note: 'product rule, twice', at: 1 },
            { tex: "w'' - 2w' + \\coral{\\cancel{w}} = \\Big[\\coral{\\cancel{1}} - \\frac{\\rho_0}{\\rho} + \\frac{l(l+1)}{\\rho^2}\\Big]\\,w", note: 'substitute; cancel $e^{-\\rho}$ on both sides', at: 2 },
            { tex: "w'' - 2w' + \\Big[\\frac{\\rho_0}{\\rho} - \\frac{l(l+1)}{\\rho^2}\\Big]\\,w = 0", box: true, at: 3 }
          ]
        },
        say: [
          'We substitute one end at a time. First write u as e to the minus rho times a new unknown, w. Primes now mean derivatives with respect to rho.',
          'The product rule, used twice, gives these two derivatives.',
          'Substitute and cancel the common factor e to the minus rho. The plus w on the left matches the one times w on the right, so they cancel too.',
          'That is the payoff: the term that ruled far away is gone, because the factor e to the minus rho now carries it.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Now the near end', size: 'sm',
          lines: [
            { tex: 'w = \\rho^{\\,l+1}\\,v', note: '$v(\\rho)$ is the function we are after', at: 0 },
            { tex: "w' = (l+1)\\,\\rho^{\\,l}\\,v + \\rho^{\\,l+1}\\,v'", note: 'product rule', at: 1 },
            { tex: "\\big[(l+1)\\rho^{\\,l}v\\big]' = l(l+1)\\rho^{\\,l-1}v + (l+1)\\rho^{\\,l}v', \\qquad \\big[\\rho^{\\,l+1}v'\\big]' = (l+1)\\rho^{\\,l}v' + \\rho^{\\,l+1}v''", size: 25, at: 2 },
            { tex: "w'' = l(l+1)\\rho^{\\,l-1}v + 2(l+1)\\rho^{\\,l}v' + \\rho^{\\,l+1}v''", box: true, note: 'the two $v\'$ pieces add', at: 3 }
          ]
        },
        say: [
          'Now the near end. Write w as rho to the l plus one, times v, the function we are really after.',
          'The product rule gives w prime.',
          'Differentiate each of its two terms once more. Each gives two pieces.',
          'Add them. The two v prime pieces are identical, so they combine into two times l plus one, times rho to the l, times v prime.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Substitute, and two more terms cancel', size: 'sm',
          lines: [
            { tex: "\\underbrace{\\coral{\\cancel{l(l+1)\\rho^{\\,l-1}v}} + 2(l+1)\\rho^{\\,l}v' + \\rho^{\\,l+1}v''}_{w''} \\;\\underbrace{-\\,2(l+1)\\rho^{\\,l}v - 2\\rho^{\\,l+1}v'}_{-2w'}", size: 27, at: 0 },
            { tex: "\\underbrace{+\\,\\rho_0\\,\\rho^{\\,l}v}_{\\rho_0 w/\\rho} \\;\\underbrace{-\\,\\coral{\\cancel{l(l+1)\\rho^{\\,l-1}v}}}_{-l(l+1)w/\\rho^2} \\;=\\; 0", size: 27, at: 1 },
            { tex: "\\rho\\,v'' + 2(l + 1 - \\rho)\\,v' + \\big[\\rho_0 - 2(l+1)\\big]\\,v = 0", box: true, note: 'divide by $\\rho^l$ and collect', at: 2 }
          ]
        },
        say: [
          'Substitute w and its derivatives into the equation for w. The first line holds the terms from w double prime and from minus two w prime.',
          'The second line holds the rest. The two coral terms are the same, with opposite signs, so they cancel.',
          'Every remaining term contains rho to the l. Divide it out and collect.',
          'This is the equation for v. In words: both ends are built in, and no term divides by rho any more.'
        ],
        hold: 1
      },
      {
        section: 'A power series',
        show: {
          type: 'eq', title: 'Recall Lesson M4.6: try a power series', size: 'sm',
          lines: [
            { tex: 'v(\\rho) = \\sum_{j=0}^{\\infty} c_j\\,\\rho^{\\,j} = c_0 + c_1\\rho + c_2\\rho^2 + \\cdots', at: 0 },
            { tex: "v' = \\sum_{j=1}^{\\infty} j\\,c_j\\,\\rho^{\\,j-1} = \\sum_{j=0}^{\\infty} (j+1)\\,c_{j+1}\\,\\rho^{\\,j}", note: 'rename $j - 1$ as $j$', at: 1 },
            { tex: "\\rho\\,v'' = \\sum_{j=0}^{\\infty} j(j+1)\\,c_{j+1}\\,\\rho^{\\,j}", note: 'differentiate the last sum, then multiply by $\\rho$', at: 2 },
            { tex: "\\rho\\,v' = \\sum_{j=0}^{\\infty} j\\,c_j\\,\\rho^{\\,j}", note: 'the first sum for $v\'$, times $\\rho$', at: 3 }
          ]
        },
        say: [
          'As in Lesson M4.6, try a power series: v is the sum of c sub j times rho to the j, with unknown coefficients c sub j.',
          'Differentiate term by term. The constant drops out, so the sum starts at j equals one. Rename j minus one as j, and the power is rho to the j again.',
          'Differentiate that sum again and multiply by rho. The power drops by one and climbs back, so this sum also has rho to the j.',
          'And rho times v prime is j c sub j rho to the j. Now every sum has the same power of rho.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Match the powers: the recursion', size: 'sm',
          lines: [
            { tex: "\\sum_{j} \\Big[\\,j(j+1)c_{j+1} + 2(l+1)(j+1)c_{j+1} - 2j\\,c_j + \\big(\\rho_0 - 2(l+1)\\big)c_j\\Big]\\rho^{\\,j} = 0", size: 27, note: 'substitute', at: 0 },
            { tex: '(j+1)\\big[\\,j + 2(l+1)\\big]\\,c_{j+1} + \\big[\\rho_0 - 2(l+1) - 2j\\big]\\,c_j = 0', note: 'each power of $\\rho$ separately; factor out $j + 1$', at: 1 },
            { tex: '(j+1)(j + 2l + 2)\\,c_{j+1} = \\big[2(j + l + 1) - \\rho_0\\big]\\,c_j', note: 'move the $c_j$ terms to the right', at: 1 },
            { tex: 'c_{j+1} = \\frac{2(j + l + 1) - \\rho_0}{(j+1)(j + 2l + 2)}\\;c_j', box: true, at: 2 }
          ]
        },
        say: [
          'Substitute the sums into the equation for v.',
          'A power series vanishes for every rho only if each coefficient vanishes. Factor out j plus one, and the terms with c sub j plus one must balance those with c sub j.',
          'Solve for c sub j plus one. This is the recursion: choose c zero, and the rule hands out every other coefficient in turn.',
          'In words: c zero only sets the overall size. The energy, through rho zero, decides everything else.'
        ],
        hold: 1,
        ask: { q: 'For $l = 0$ and $\\rho_0 = 6$, what is $c_1$ in terms of $c_0$?', choices: ['$c_1 = -2c_0$', '$c_1 = 2c_0$', '$c_1 = -4c_0$', '$c_1 = -c_0$'], answer: 0, explain: 'Put $j = 0$ and $l = 0$ into the recursion: $c_1 = \\dfrac{2(0 + 0 + 1) - 6}{(1)(2)}\\,c_0 = \\dfrac{-4}{2}\\,c_0 = -2c_0$. Forgetting the denominator $(j+1)(j+2l+2) = 2$ gives $-4c_0$.' }
      },
      {
        section: 'Why the series must stop',
        show: {
          type: 'canvas', title: 'A series that never stops grows like $e^{2\\rho}$',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.tex('r1', '\\displaystyle \\frac{c_{j+1}}{c_j} = \\frac{2(j+l+1) - \\rho_0}{(j+1)(j+2l+2)} \\;\\approx\\; \\frac{2j}{j^2} = \\frac{2}{j}', 72, 215, { size: 27, anchor: 'w', alpha: a0 });
            g.md('r1b', 'for large $j$', 72, 272, { size: 19, color: c.fg3, anchor: 'w', alpha: a0 });
            g.tex('r2', '\\displaystyle e^{2\\rho} = \\sum_j \\frac{2^j}{j!}\\,\\rho^{\\,j}: \\qquad \\frac{2^{j+1}/(j+1)!}{2^j/j!} = \\frac{2}{j+1}', 72, 350, { size: 27, anchor: 'w', alpha: a1 });
            g.tex('r3', 'v \\sim e^{2\\rho} \\;\\Longrightarrow\\; u \\sim \\rho^{\\,l+1}e^{-\\rho}\\,e^{2\\rho} = \\rho^{\\,l+1}e^{+\\rho}', 72, 470, { size: 28, anchor: 'w', color: c.coral, alpha: a2 });
            g.md('r4', 'grows without limit: it can never be normalized', 72, 528, { size: 22, anchor: 'w', color: c.coral, alpha: a2 });
            // the ratio for l = 0, rho0 = 3 against 2/(j+1): drawn in cue 1, once the narration reaches the gold curve
            const tP = since(s, 1) - 2.4, aP = a1 * ease(tP / 0.6);
            const F = g.frame(760, 200, 430, 300, [0, 30], [-0.6, 1.1]);
            g.grid(F, { yticks: [-0.5, 0, 0.5, 1], xticks: [0, 10, 20, 30], xlabel: 'j', alpha: aP });
            if (aP > 0) {
              g.fn(F, j => 2 / (j + 1), { color: c.gold, width: 3, alpha: aP, upto: ease(tP / 1.2) });
              const cs = coefList(0, 3, 31), up = Math.floor(31 * ease((tP - 0.8) / 1.6));
              for (let j = 0; j < Math.min(30, up); j++) g.dot(F.X(j), F.Y(cs[j + 1] / cs[j]), { r: 5.5, color: c.purple, alpha: aP });
              g.tex('lg1', '\\displaystyle \\frac{2}{j+1}', F.X(7.5), F.Y(0.56), { size: 22, color: c.gold, alpha: aP });
              g.md('lg2', 'actual ratio, $l = 0$, $\\rho_0 = 3$', F.X(30), F.Y(0.95), { size: 19, color: c.purple, anchor: 'e', alpha: aP });
            }
          }
        },
        say: [
          'What if the series never stops? For large j, the top of the recursion grows like two j and the bottom like j squared, so the ratio is about two over j.',
          'The series for e to the two rho has coefficients two to the j over j factorial, so its ratio is two over j plus one, the gold curve. The actual ratios, the purple dots, close in on it.',
          'So, as in Lesson M4.6, v grows like e to the two rho, and u like e to the plus rho, the behavior we ruled out. Such a u cannot be normalized.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Only special values of $\\rho_0$ give a bound state',
          draw(g, s) {
            const c = g.c;
            // rho0 as a pure function of the scene clock
            let r0 = 1.6;
            const t1 = since(s, 1), t2 = since(s, 2), t3 = since(s, 3);
            if (t3 >= 0) r0 = t3 >= 5 ? 4 : t3 < 3 ? 2 + 1.3 * ease(t3 / 3) : 3.3 + 0.7 * ease((t3 - 3) / 2);
            else if (t2 >= 0) r0 = t2 >= 1.6 ? 2 : 1.94 + 0.06 * ease(t2 / 1.6);
            else if (t1 >= 0) r0 = 1.6 + 0.34 * ease(t1 / 4.5);
            const F = g.frame(110, 190, 720, 380, [0, 16], [-1.5, 1.5]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 2, 4, 6, 8, 10, 12, 14, 16], xlabel: 'r / a' });
            const n = 640, xs = new Float64Array(n), ys = new Float64Array(n), xt = Math.max(1, r0 * r0 / 2);
            let mx = 1e-300;
            for (let i = 0; i < n; i++) { const x = 16 * i / (n - 1); xs[i] = x; ys[i] = uAt(0, r0, x); if (x <= xt) mx = Math.max(mx, Math.abs(ys[i])); }
            for (let i = 0; i < n; i++) ys[i] /= mx;
            const N = stopAt(0, r0), ok = N >= 0;
            if (ok) g.area(F, xs, ys, { color: c.purple, alpha: 0.13 });
            g.path(F, xs, ys, { color: ok ? c.purple : c.gold, width: 3.2 });
            g.md('ulab', '$u(r)$ built from the series, with $l = 0$', F.x, F.y - 20, { size: 20, color: c.fg2, anchor: 'w' });
            const st = ok ? 'the series stops: a bound state' : ys[n - 1] > 0 ? 'the series never stops: the tail runs off to plus infinity' : 'the series never stops: the tail runs off to minus infinity';
            g.text(st, F.x + F.w / 2, 646, { font: 'heading', size: 22, color: ok ? c.good : c.coral, align: 'center' });
            // the numbers
            const X0 = 905;
            g.text('ρ0', X0, 220, { font: 'mono', size: 18, color: c.fg3 });
            g.text(r0.toFixed(3), X0, 256, { font: 'mono', size: 34, color: c.gold });
            g.text('E = −13.6 eV · 4/ρ0²', X0, 304, { font: 'mono', size: 16, color: c.fg3 });
            g.text(minus((-13.6057 * 4 / (r0 * r0)).toFixed(2)) + ' eV', X0, 336, { font: 'mono', size: 26, color: c.fg });
            const cs = coefList(0, r0, 4);
            for (let j = 1; j <= 3; j++) {
              const y = 400 + 52 * (j - 1), zero = ok && j > N;
              const v = cs[j], txt = zero ? '0' : minus(v.toFixed(3));
              g.text('c' + j + ' / c0', X0, y, { font: 'mono', size: 18, color: c.fg3 });
              g.text(txt, X0 + 120, y, { font: 'mono', size: 22, color: zero ? c.good : c.purple });
            }
            if (ok) g.text('n = ' + (N + 1), X0, 570, { font: 'mono', size: 26, color: c.good });
          }
        },
        say: [
          'Here is the series at work for l equal to zero. The gold number is rho zero, and the curve is u, against r in Bohr radii.',
          'Slide rho zero upward. For most values the series never stops, and the tail runs off to plus or minus infinity.',
          'At rho zero equal to two, c one is zero, and so is every later coefficient. The series stops, and the tail settles to zero.',
          'The tail runs away again until rho zero reaches four, the next stopping value. In between, there is no bound state.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Where the series stops',
          draw(g, s) {
            const c = g.c;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            const F = g.frame(130, 210, 560, 360, [-0.5, 5.5], [-5, 7]);
            g.grid(F, { yticks: [-4, -2, 0, 2, 4, 6], xticks: [0, 1, 2, 3, 4, 5], xlabel: 'j', alpha: a0 });
            g.md('yl', 'top of the recursion, $2(j + l + 1) - \\rho_0$, for $l = 0$', F.x, F.y - 26, { size: 20, color: c.fg2, anchor: 'w', alpha: a0 });
            const k0 = Math.min(6, Math.floor(Math.max(0, since(s, 0) - 0.3) / 0.45) + 1);
            for (let j = 0; j < k0 && j <= 5; j++) g.dot(F.X(j), F.Y(2 * j - 4), { r: 8, color: c.purple, alpha: a0 });
            g.md('p6', '$\\rho_0 = 6$', F.X(5) + 14, F.Y(6), { size: 21, color: c.purple, anchor: 'w', alpha: a0 });
            if (a1 > 0) {
              g.circle(F.X(2), F.Y(0), 17, { color: c.gold, width: 3, alpha: a1 });
              g.md('z', 'lands on zero at $j = 2$', F.X(2) + 26, F.Y(0) + 28, { size: 20, color: c.gold, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) for (let j = 0; j <= 5; j++) g.dot(F.X(j), F.Y(2 * j - 3), { r: 7, color: c.coral, alpha: a2 });
            g.md('p5', '$\\rho_0 = 5$: steps over zero', F.X(3.2), F.Y(-3.6), { size: 21, color: c.coral, anchor: 'w', alpha: a2 });
            g.tex('t1', 'c_{N+1} = c_{N+2} = \\cdots = 0', 960, 240, { size: 28, alpha: a1 });
            g.md('t1b', '$v$ is a polynomial of degree $N$', 960, 286, { size: 21, color: c.fg2, alpha: a1 });
            g.tex('t2', '\\rho_0 = 2(N + l + 1)', 960, 370, { size: 30, alpha: a2 });
            g.tex('t3', 'n \\equiv N + l + 1, \\qquad \\rho_0 = 2n', 960, 460, { size: 30, color: c.purple, alpha: a3 });
            g.md('t3b', '$n$: the principal quantum number', 960, 504, { size: 21, color: c.fg2, alpha: a3 });
            g.tex('t4', 'N \\ge 0 \\;\\Longrightarrow\\; l = 0, 1, \\dots, n - 1', 960, 590, { size: 28, color: c.gold, alpha: a4 });
          }
        },
        say: [
          'When does the series stop? The top of the recursion, shown for l equal to zero, climbs in steps of two as j counts up.',
          'If it lands on zero at some j, call it capital N, every coefficient after c sub N vanishes, and v is a polynomial of degree N.',
          'If it steps over zero, like the coral dots, the series runs away. So rho zero must equal two times N plus l plus one.',
          'Name that whole number n, the principal quantum number. Then rho zero equals two n.',
          'Since N is at least zero, n is at least l plus one. Turned around: for a given n, l runs from zero up to n minus one.'
        ],
        ask: { q: 'A bound state of hydrogen has $n = 3$. Which values of $l$ are possible?', choices: ['$0, 1, 2$', '$1, 2, 3$', '$0, 1, 2, 3$', '$3$ only'], answer: 0, explain: 'From $n = N + l + 1$ with $N \\ge 0$: $l = n - 1 - N \\le 2$. So $l = 2$ (with $N = 0$), $l = 1$ ($N = 1$), or $l = 0$ ($N = 2$). The value $l = 3$ would need $N = -1$.' }
      },
      {
        section: 'The energies',
        show: {
          type: 'eq', title: 'The energies of hydrogen',
          lines: [
            { tex: '\\rho_0 = \\frac{2}{\\kappa a} = 2n \\quad\\Longrightarrow\\quad \\kappa = \\frac{1}{n\\,a}', at: 0 },
            { tex: 'E = -\\frac{\\hbar^2\\kappa^2}{2m_e} = -\\frac{\\hbar^2}{2m_e a^2}\\,\\frac{1}{n^2}', note: 'from the definition of $\\kappa$', at: 1 },
            { tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}, \\qquad n = 1, 2, 3, \\dots', box: true, at: 2 }
          ]
        },
        say: [
          'Rho zero was two over kappa a. Setting it equal to two n gives kappa equal to one over n a.',
          'Kappa came from the energy. Solving its definition for E gives minus h-bar squared over two m sub e a squared, divided by n squared.',
          'The constant in front is thirteen point six electron volts. So the energies are minus thirteen point six electron volts over n squared.',
          'In words: a bound electron cannot have just any energy. Only energies that let the series stop are allowed, and they form a ladder.'
        ],
        hold: 1.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'With $\\rho = \\kappa r$, the Coulomb radial equation becomes $u\'\' = [1 - \\rho_0/\\rho + l(l+1)/\\rho^2]\\,u$. The energy hides in $\\rho_0 = 2/\\kappa a$.',
            'Building in $e^{-\\rho}$ (far) and $\\rho^{l+1}$ (near) leaves a power series $v$ with $c_{j+1} = \\frac{2(j+l+1) - \\rho_0}{(j+1)(j+2l+2)}\\,c_j$.',
            'A series that never stops makes $u$ grow like $e^{\\rho}$. It stops only if $\\rho_0 = 2n$ with $n = N + l + 1$, so $l \\le n - 1$.',
            'Then $\\kappa = 1/na$ and $E_n = -\\hbar^2/(2m_ea^2n^2) = -13.6\\ \\text{eV}/n^2$.'
          ]
        },
        say: [
          'To recap.',
          'In units of one over kappa, the Coulomb radial equation hides the energy in one number, rho zero.',
          'Building in both ends leaves a power series with a simple recursion.',
          'A series that never stops blows up far away. It stops only when rho zero is two n, with n at least l plus one.',
          'That gives the energies: minus thirteen point six electron volts over n squared. Next, we read the spectrum of hydrogen from this formula.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4bSeries', title: 'Build the hydrogen series',
        config: { l: 0, rho0: 2.6 },
        intro: 'Choose $l$ and the number $\\rho_0 = 2/\\kappa a$, which fixes the energy $E = -13.6\\ \\text{eV}\\cdot 4/\\rho_0^2$. The table runs the recursion $c_{j+1} = \\frac{2(j+l+1) - \\rho_0}{(j+1)(j+2l+2)}\\,c_j$ from $c_0 = 1$, and the plot shows $u(r) = \\rho^{l+1}e^{-\\rho}v(\\rho)$ built from the series, against $r$ in Bohr radii.',
        tasks: [
          'Set $l = 0$ and move $\\rho_0$ slowly from 1.5 to 2.5. Before you reach 2, predict what the table will show at exactly $\\rho_0 = 2$. Which way does the far end of the curve run off just below 2, and which way just above?',
          'Set $\\rho_0$ near 6 with $l = 0$ and press **Nearest allowed value**. Count the nonzero coefficients and the places where $u$ crosses zero. Predict both counts for $\\rho_0 = 8$ before you check.',
          'Set $l = 2$ and $\\rho_0 = 4$. Explain from the table why the series never stops, even though 4 is an even whole number. What is the smallest allowed $\\rho_0$ for $l = 2$, and which $n$ does it give?',
          'With $l = 0$, try $\\rho_0 = 4.1$ and then $4.01$. Watch where along $r$ the tail starts to run away. Why does a value very close to an allowed one still fail, only farther out?'
        ]
      },
      {
        sim: 'radial', title: 'The same equation, solved numerically',
        config: { potential: 'coulomb', potentials: ['coulomb'], l: 0, count: 4 },
        intro: 'The Coulomb radial equation solved on a grid, with no series at all. Distances are in Bohr radii, and energies are in units of $13.6$ eV (labeled Ry), so the series predicts $E = -1/n^2$.',
        tasks: [
          'With $l = 0$, read the four energies. Do they match $-1/n^2$ for $n = 1, 2, 3, 4$?',
          'Before you switch to $l = 1$, use $n \\ge l + 1$ to predict its lowest energy. Then check, and count the radial nodes of each $l = 1$ level. How does the count relate to $N = n - l - 1$?',
          'The readout $u \\propto r^p$ near 0 estimates the power $p$. Check that $p = l + 1$ for $l = 0$, 1, and 2: the near-end behavior we built in with $u = \\rho^{l+1}e^{-\\rho}v$.'
        ]
      }
    ],
    examples: [
      {
        title: 'The lowest state with l = 1, built and checked',
        prompt: 'Use the recursion to build the bound state with $n = 2$ and $l = 1$. Then check it by substituting $u(r)$ straight into the radial equation $u\'\' = \\big[\\kappa^2 - \\tfrac{2}{ar} + \\tfrac{l(l+1)}{r^2}\\big]u$ (primes are $\\dd/\\dd r$), and find its energy.',
        steps: [
          '**Where the series stops.** $n = 2$ and $l = 1$ give $N = n - l - 1 = 0$, so the series should stop right after $c_0$. Check with the recursion at $j = 0$ and $\\rho_0 = 2n = 4$: $c_1 = \\dfrac{2(0 + 1 + 1) - 4}{(1)(0 + 2 + 2)}\\,c_0 = 0$.',
          '**Build $u$.** So $v = c_0$, and $u = c_0\\,\\rho^2e^{-\\rho}$ with $\\rho = \\kappa r = r/2a$, because $\\kappa = 1/na$. Up to a constant, $u = r^2e^{-r/2a}$.',
          '**First derivative.** By the product rule, $u\' = \\big(2r - \\tfrac{r^2}{2a}\\big)e^{-r/2a}$.',
          '**Second derivative.** $u\'\' = \\big(2 - \\tfrac{r}{a}\\big)e^{-r/2a} - \\tfrac{1}{2a}\\big(2r - \\tfrac{r^2}{2a}\\big)e^{-r/2a} = \\big(2 - \\tfrac{2r}{a} + \\tfrac{r^2}{4a^2}\\big)e^{-r/2a}$.',
          '**Right side.** With $l(l+1) = 2$: $\\big[\\kappa^2 - \\tfrac{2}{ar} + \\tfrac{2}{r^2}\\big]r^2e^{-r/2a} = \\big(\\kappa^2r^2 - \\tfrac{2r}{a} + 2\\big)e^{-r/2a}$.',
          '**Match each power of $r$.** The constants agree ($2 = 2$): the centrifugal term is balanced. The terms in $r$ agree ($-2r/a$ on both sides): the Coulomb term is balanced. The terms in $r^2$ agree only if $\\kappa^2 = 1/4a^2$.',
          '**Energy.** $E = -\\dfrac{\\hbar^2\\kappa^2}{2m_e} = -\\dfrac{\\hbar^2}{2m_ea^2}\\cdot\\dfrac14 = -\\dfrac{13.6\\ \\text{eV}}{4} = -3.40\\ \\text{eV}$, exactly $E_n$ for $n = 2$.'
        ],
        takeaway: 'Each power of $r$ gives one condition. The lowest power balances the centrifugal term, the next balances the Coulomb term, and the highest fixes the energy.'
      },
      {
        title: 'An energy between the levels',
        prompt: 'Is there a bound state with $l = 0$ and $E = -\\tfrac49(13.6\\ \\text{eV}) \\approx -6.04$ eV, between the two lowest levels? Find $\\rho_0$, run the recursion, and decide. Use $\\hbar^2/2m_ea^2 = 13.6$ eV.',
        steps: [
          '**Find $\\kappa$.** $E = -\\dfrac{\\hbar^2\\kappa^2}{2m_e} = -(13.6\\ \\text{eV})\\,(\\kappa a)^2$, so $(\\kappa a)^2 = \\tfrac49$ and $\\kappa a = \\tfrac23$.',
          '**Find $\\rho_0$.** $\\rho_0 = \\dfrac{2}{\\kappa a} = \\dfrac{2}{2/3} = 3$.',
          '**The recursion for $l = 0$.** $c_{j+1} = \\dfrac{2(j + 1) - 3}{(j+1)(j+2)}\\,c_j = \\dfrac{2j - 1}{(j+1)(j+2)}\\,c_j$.',
          '**First coefficients.** $c_1 = -\\tfrac12 c_0$, then $c_2 = \\tfrac{1}{6}c_1 = -\\tfrac{1}{12}c_0$, $c_3 = \\tfrac{3}{12}c_2 = -\\tfrac{1}{48}c_0$, and $c_4 = \\tfrac{5}{20}c_3 = -\\tfrac{1}{192}c_0$.',
          '**Does it stop?** The top, $2j - 1$, is odd for every whole number $j$, so it is never zero. No coefficient vanishes, and the series never stops.',
          '**Far out.** The ratio $\\dfrac{2j - 1}{(j+1)(j+2)}$ approaches $\\dfrac{2}{j}$, so $v$ grows like $e^{2\\rho}$ and $u$ like $e^{+\\rho}$. No normalizable solution exists: there is no bound state at $-6.04$ eV.'
        ],
        takeaway: 'To test an energy, convert it to $\\rho_0$ and ask whether the top of the recursion, $2(j + l + 1) - \\rho_0$, ever lands on zero. It does only when $\\rho_0$ is an even whole number at least $2(l + 1)$.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'One step of the recursion',
        prompt: 'For $l = 2$ and $\\rho_0 = 10$, use $c_{j+1} = \\dfrac{2(j + l + 1) - \\rho_0}{(j+1)(j + 2l + 2)}\\,c_j$ to find $c_1/c_0$.',
        answer: -0.666667, tol: 0.005,
        hints: ['Set $j = 0$.', 'The top is $2(0 + 2 + 1) - 10 = -4$, and the bottom is $(1)(0 + 4 + 2) = 6$.'],
        solution: '$c_1 = \\dfrac{2(3) - 10}{1 \\cdot 6}\\,c_0 = -\\dfrac{4}{6}\\,c_0 = -\\dfrac23\\,c_0$. Here $n = \\rho_0/2 = 5$ and $N = n - l - 1 = 2$, so one more coefficient survives, $c_2 = \\tfrac{2}{21}c_0$, and then the series stops.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'From the decay to the level',
        prompt: 'Far from the nucleus, a bound state falls off like $e^{-\\kappa r}$. One state has $\\kappa = 1/(4a)$, where $a$ is the Bohr radius. What is $\\rho_0 = 2/(\\kappa a)$?',
        answer: 8,
        hints: ['$\\kappa a = 1/4$.'],
        solution: '$\\rho_0 = \\dfrac{2}{\\kappa a} = \\dfrac{2}{1/4} = 8$, so $n = \\rho_0/2 = 4$ and the energy is $-13.6/16 = -0.85$ eV. A smaller $\\kappa$ means a slower decay: higher levels are bigger and more weakly bound.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'The far end',
        prompt: 'Far from the nucleus, the radial equation becomes $u\'\' \\approx u$, with primes meaning $\\dd/\\dd\\rho$. Which behavior must a bound state have there?',
        choices: ['$u \\approx A\\,e^{-\\rho}$', '$u \\approx A\\,e^{+\\rho}$', '$u \\approx A\\sin\\rho$', '$u \\approx A\\,\\rho^{\\,l+1}$'],
        answer: 0,
        why: ['Right. Of the two solutions $e^{\\pm\\rho}$, only the decaying one stays finite.', 'It solves $u\'\' = u$, but it grows without limit, so $u$ could not be normalized.', '$\\sin\\rho$ solves $u\'\' = -u$. That sign would need a positive energy; for $E < 0$ the 1 in the bracket is positive.', 'That is the behavior close to the nucleus, where the $l(l+1)/\\rho^2$ term wins.'],
        hints: ['Try $u = e^{s\\rho}$ in $u\'\' = u$.'],
        solution: 'With $u = e^{s\\rho}$, the equation gives $s^2 = 1$, so $u = Ae^{-\\rho} + Be^{\\rho}$. A normalizable state needs $B = 0$, which leaves $u \\approx Ae^{-\\rho}$: a decay over the length $1/\\kappa$.'
      },
      {
        id: 'p4', level: 2, type: 'multi', tag: 'Which values stop the series?',
        prompt: 'For $l = 2$, select every value of $\\rho_0$ for which the series $v(\\rho)$ stops.',
        choices: ['$\\rho_0 = 4$', '$\\rho_0 = 6$', '$\\rho_0 = 7$', '$\\rho_0 = 8$', '$\\rho_0 = 10$'],
        answer: [1, 3, 4],
        hints: ['The series stops when the top of the recursion, $2(j + l + 1) - \\rho_0$, is zero for some $j = 0, 1, 2, \\dots$', 'With $l = 2$ the top is $2(j + 3) - \\rho_0$. Which values does $2(j + 3)$ take?'],
        solution: 'With $l = 2$ the top is $2(j + 3) - \\rho_0$, and $2(j + 3)$ takes the values $6, 8, 10, \\dots$ So the series stops for $\\rho_0 = 6$, 8, and 10 ($n = 3$, 4, 5). For $\\rho_0 = 7$ the top steps over zero. For $\\rho_0 = 4$ the top starts at $+2$ and only grows: $n = 2$ is too small for $l = 2$, since $l \\le n - 1$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Two steps of the recursion',
        prompt: 'For $l = 1$ and $\\rho_0 = 8$, find $c_2/c_0$.',
        answer: 0.2,
        hints: ['Find $c_1$ from $j = 0$, then $c_2$ from $j = 1$.', '$c_1 = \\dfrac{2(2) - 8}{1 \\cdot 4}\\,c_0$.'],
        solution: '$j = 0$: $c_1 = \\dfrac{4 - 8}{1 \\cdot 4}\\,c_0 = -c_0$. $j = 1$: $c_2 = \\dfrac{2(3) - 8}{2 \\cdot 5}\\,c_1 = -\\dfrac{1}{5}\\,c_1 = \\dfrac{1}{5}\\,c_0$. $j = 2$: the top is $2(4) - 8 = 0$, so the series stops and $v = c_0\\big(1 - \\rho + \\tfrac15\\rho^2\\big)$. This is the state with $n = 4$ and $l = 1$, a polynomial of degree $N = 2$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Reading a state',
        prompt: 'A bound state of hydrogen has $E = -0.378$ eV, and its polynomial $v$ has degree 3. What is $l$? Use $E_n = -13.6\\ \\text{eV}/n^2$.',
        answer: 2,
        hints: ['First find $n$ from the energy.', 'Then use $n = N + l + 1$, with $N$ the degree of $v$.'],
        solution: '$n^2 = 13.6/0.378 = 36$, so $n = 6$. With $N = 3$: $l = n - N - 1 = 6 - 3 - 1 = 2$. The energy fixes $n$ but not $l$, because every $l$ from 0 to $n - 1$ has the same energy; the degree of the polynomial tells them apart.'
      },
      {
        id: 'p7', level: 3, type: 'expr', tag: 'A pattern in the coefficients',
        prompt: 'For the states with $l = n - 3$ (such as $n = 3, l = 0$ or $n = 4, l = 1$), the series has exactly three terms. Use the recursion with $\\rho_0 = 2n$ to find $c_2/c_0$ in terms of $n$. Enter it using `n`.',
        answer: '2/((n-2)*(2*n-3))', vars: { n: [3, 9] }, placeholder: '2/(...)',
        hints: ['At $j = 0$ the top is $2(l + 1) - 2n = -4$, and the bottom is $2l + 2 = 2(n - 2)$.', 'At $j = 1$ the top is $2(l + 2) - 2n = -2$, and the bottom is $2(2l + 3) = 2(2n - 3)$.'],
        solution: 'With $l = n - 3$: $c_1 = \\dfrac{-4}{2(n - 2)}\\,c_0 = -\\dfrac{2}{n - 2}\\,c_0$ and $c_2 = \\dfrac{-2}{2(2n - 3)}\\,c_1 = -\\dfrac{1}{2n - 3}\\,c_1$. Multiplying, $c_2 = \\dfrac{2}{(n-2)(2n-3)}\\,c_0$. At $j = 2$ the top is $2(l + 3) - 2n = 0$, so the series stops, as it should. Checks: $n = 3$ gives $\\tfrac23$, and $n = 4$ gives $\\tfrac15$, which matches the previous problem.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'The states with l = n − 1',
        prompt: 'For $l = n - 1$ the series has a single term. Show that $u(r) = r^n e^{-r/na}$ satisfies the radial equation $u\'\' = \\big[\\kappa^2 - \\tfrac{2}{ar} + \\tfrac{n(n-1)}{r^2}\\big]u$ for every $n \\ge 1$, and that it forces $E = -\\hbar^2/(2m_ea^2n^2)$.',
        hints: ['Write $b = na$ and differentiate $r^ne^{-r/b}$ twice.', 'Compare the coefficients of $r^{n-2}$, $r^{n-1}$, and $r^n$ on the two sides.'],
        solution: 'With $b = na$: $u\' = \\big(nr^{n-1} - \\tfrac{r^n}{b}\\big)e^{-r/b}$ and $u\'\' = \\big(n(n-1)r^{n-2} - \\tfrac{2n}{b}r^{n-1} + \\tfrac{1}{b^2}r^n\\big)e^{-r/b}$. The right side is $\\big(n(n-1)r^{n-2} - \\tfrac{2}{a}r^{n-1} + \\kappa^2r^n\\big)e^{-r/b}$. The $r^{n-2}$ terms agree for every $n$, because $l(l+1) = n(n-1)$ when $l = n - 1$. The $r^{n-1}$ terms agree because $2n/b = 2n/na = 2/a$. The $r^n$ terms agree only if $\\kappa = 1/b = 1/na$, so $E = -\\hbar^2\\kappa^2/2m_e = -\\hbar^2/(2m_ea^2n^2)$. These states have the most angular momentum a level allows; their probability sits in a single shell, the closest quantum relative of a circular orbit.'
      }
    ],
    keyIdeas: [
      'In units of $1/\\kappa$, with $\\kappa = \\sqrt{-2m_eE}/\\hbar$, the Coulomb radial equation depends on the energy only through $\\rho_0 = 2/\\kappa a$, where $a = 4\\pi\\epsilon_0\\hbar^2/m_ee^2 = 0.0529$ nm is the Bohr radius.',
      'Far away $u \\sim e^{-\\rho}$, and near the nucleus $u \\sim \\rho^{l+1}$. Writing $u = \\rho^{l+1}e^{-\\rho}v$ leaves $\\rho v\'\' + 2(l + 1 - \\rho)v\' + [\\rho_0 - 2(l+1)]v = 0$.',
      'The power series for $v$ obeys $c_{j+1} = \\frac{2(j+l+1) - \\rho_0}{(j+1)(j+2l+2)}\\,c_j$. If it never stops, $v \\sim e^{2\\rho}$ and $u$ cannot be normalized.',
      'The series stops only if $\\rho_0 = 2n$ with $n = N + l + 1$. That gives $l \\le n - 1$, $\\kappa = 1/na$, and $E_n = -\\hbar^2/(2m_ea^2n^2) = -13.6\\ \\text{eV}/n^2$.'
    ],
    equations: [
      { label: 'Bohr radius', tex: 'a = \\frac{4\\pi\\epsilon_0\\hbar^2}{m_e e^2} = 0.0529\\ \\text{nm}' },
      { label: 'Dimensionless radial equation', tex: '\\dv{^2u}{\\rho^2} = \\Big[1 - \\frac{\\rho_0}{\\rho} + \\frac{l(l+1)}{\\rho^2}\\Big]u, \\quad \\rho = \\kappa r, \\quad \\rho_0 = \\frac{2}{\\kappa a}' },
      { label: 'Recursion', tex: 'c_{j+1} = \\frac{2(j+l+1) - \\rho_0}{(j+1)(j+2l+2)}\\,c_j' },
      { label: 'Quantization', tex: '\\rho_0 = 2n, \\quad n = N + l + 1, \\quad E_n = -\\frac{\\hbar^2}{2m_ea^2}\\,\\frac{1}{n^2}' }
    ],
    terms: [
      { term: 'Coulomb potential', def: 'The potential energy $-e^2/4\\pi\\epsilon_0 r$ of an electron and a proton a distance $r$ apart.' },
      { term: 'Bohr radius', def: 'The natural length of hydrogen, $a = 4\\pi\\epsilon_0\\hbar^2/m_ee^2 = 0.0529$ nm.' },
      { term: 'Decay constant', def: '$\\kappa = \\sqrt{-2m_eE}/\\hbar$. Far from the nucleus a bound state falls off like $e^{-\\kappa r}$.' },
      { term: 'Recursion relation', def: 'A rule that gives each coefficient of a power series from the one before.' },
      { term: 'Termination', def: 'A power series stops when one coefficient, and so every later one, is zero; the series is then a polynomial.' },
      { term: 'Principal quantum number', def: 'The whole number $n = N + l + 1 \\ge 1$, where $N$ is the degree of the polynomial $v$. It fixes the energy $E_n$.' }
    ],
    further: ['Lesson 4.7 turns $E_n$ into the spectrum of hydrogen, and Lesson 4.8 builds the wave functions from the polynomials found here.']
  });
  // =====================================================================================
  // 4.7  Hydrogen: energies and the spectrum
  // =====================================================================================
  const RYD = 13.6057, HC = 1239.84;
  const En = n => -RYD / (n * n);
  const lineNm = (ni, nf) => HC / (En(ni) - En(nf));
  const lineRGB = nm => { const f = QM.u4 && QM.u4.waveRGB; const v = f ? f(nm) : [200, 200, 200]; return 'rgb(' + v.map(Math.round).join(',') + ')'; };
  QM.lesson({
    id: 'q4l7',
    title: 'Hydrogen: energies and the spectrum',
    hook: 'The Bohr formula, its degeneracy, and the colors of a hydrogen lamp.',
    objectives: [
      'Evaluate $E_n = -13.6\\ \\text{eV}/n^2$, draw the level ladder, and find the energy needed to free the electron from any level.',
      'Count the $n^2$ states that share level $n$, and say which part of that degeneracy holds for every central potential and which part comes from a hidden symmetry of the Coulomb potential.',
      'Use $1/\\lambda = R(1/n_f^2 - 1/n_i^2)$ to find photon energies and wavelengths, identify the Lyman, Balmer, and Paschen series, and apply the reduced-mass correction.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.7', title: 'Hydrogen: energies and the spectrum', sub: 'The Bohr formula, its degeneracy, and the light of a hydrogen lamp', size: 104 },
        say: [
          'The last lesson ended with a formula: the energies of hydrogen are minus thirteen point six electron volts over n squared.',
          'In this lesson we put numbers on it, count how many states share each energy, and find the same formula written in the light that hydrogen gives off.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The energy formula, with numbers', 'The ladder of levels, and the energy to free the electron', 'Many states share one energy: counting $n^2$', 'Photons: from an energy gap to a wavelength', 'The spectral series, and a correction for the moving proton'] },
        say: [
          'Here is the plan.',
          'First, the energy formula, with its constant worked out.',
          'Then the ladder of levels, and the energy needed to free the electron.',
          'Next, the surprising number of states that share each level.',
          'Then photons, which turn energy gaps into wavelengths.',
          'And finally the spectral series, with one small correction for the motion of the proton.'
        ],
        hold: 1
      },
      {
        section: 'The energies',
        show: {
          type: 'eq', title: 'Where 13.6 eV comes from', size: 'sm',
          lines: [
            { tex: 'E_n = -\\frac{\\hbar^2}{2m_ea^2}\\,\\frac{1}{n^2}, \\qquad a = \\frac{4\\pi\\epsilon_0\\hbar^2}{m_ee^2} = 0.05292\\ \\text{nm}', note: 'Lesson 4.6', at: 0 },
            { tex: '\\frac{\\hbar^2}{2m_ea^2} = \\frac{(\\hbar c)^2}{2\\,(m_ec^2)\\,a^2}', note: 'multiply top and bottom by $c^2$', at: 1 },
            { tex: '= \\frac{(197.33\\ \\text{eV·nm})^2}{2\\,(511.0\\times10^{3}\\ \\text{eV})\\,(0.05292\\ \\text{nm})^2} = 13.6\\ \\text{eV}', note: 'values from Lesson P.3', at: 2 },
            { tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}, \\qquad n = 1, 2, 3, \\dots', box: true, note: 'the Bohr formula', at: 3 }
          ]
        },
        say: [
          'Recall the result of Lesson 4.6. The energy of level n is minus h-bar squared over two m sub e a squared, divided by n squared. Here m sub e is the electron’s mass and a is the Bohr radius.',
          'To evaluate the constant, multiply top and bottom by c squared. That builds two combinations with handy values: h-bar c, and the electron’s rest energy, m sub e c squared.',
          'With h-bar c equal to one hundred ninety-seven electron volt nanometers, and m sub e c squared equal to five hundred eleven thousand electron volts, the constant is thirteen point six electron volts.',
          'This is the Bohr formula. Niels Bohr reached it in nineteen thirteen with a model of circular orbits, more than a decade before the Schrödinger equation.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'The ladder of levels, to scale',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(330, 150, 520, 500, [0, 1], [-14.4, 1.6]);
            const Y = F.Y, x0 = F.x, x1 = F.x + F.w;
            const shown = n => (n <= 2 ? g.alpha(s, 0) * ease((s.T - 0.3 - 0.6 * (n - 1)) / 0.5) : n <= 4 ? g.alpha(s, 1) * ease((since(s, 1) - 0.5 * (n - 3)) / 0.5) : g.alpha(s, 1) * ease((since(s, 1) - 1.2 - 0.18 * (n - 5)) / 0.4));
            // continuum
            const aC = g.alpha(s, 2);
            if (aC > 0) {
              for (let k = 0; k < 16; k++) g.line(x0, Y(0.1 * k), x1, Y(0.1 * k), { color: c.teal, width: 1.2, alpha: 0.35 * aC });
              g.md('cont', 'free electron: any energy above 0', x1 + 24, Y(1.15), { size: 21, color: c.teal, anchor: 'w', alpha: aC });
            }
            g.line(x0, Y(0), x1, Y(0), { color: c.fg2, width: 2 });
            g.text('E = 0', x1 + 24, Y(0) - 7, { font: 'mono', size: 17, color: c.fg2 });
            for (let n = 1; n <= 14; n++) {
              const a = shown(n); if (a <= 0) continue;
              g.line(x0, Y(En(n)), x1, Y(En(n)), { color: c.purple, width: n <= 4 ? 3.5 : 2, alpha: a });
              if (n <= 4) {
                const dy = n === 3 ? 14 : n === 4 ? -2 : 0;
                g.tex('ln' + n, 'n = ' + n, x0 - 20, Y(En(n)) + dy, { size: 24, anchor: 'e', alpha: a });
                g.text(minus(En(n).toFixed(2)) + ' eV', x1 + 24, Y(En(n)) + dy, { font: 'mono', size: 18, color: c.fg2, alpha: a });
              }
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const xa = x0 + 0.22 * F.w;
              g.arrow(xa, Y(En(1)) - 4, xa, Y(0) + 4, { color: c.gold, width: 3.5, alpha: a3 });
              g.md('i1', '$13.6$ eV', xa + 14, Y(-7), { size: 22, color: c.gold, anchor: 'w', alpha: a3 });
              const xb = x0 + 0.62 * F.w;
              g.arrow(xb, Y(En(2)) - 4, xb, Y(0) + 4, { color: c.gold, width: 3, alpha: a3 });
              g.md('i2', '$3.40$ eV', xb + 14, Y(-1.9), { size: 20, color: c.gold, anchor: 'w', alpha: a3 });
              g.md('ion', 'to free the electron from level $n$ takes $13.6\\ \\text{eV}/n^2$', x1 + 24, 470, { size: 22, color: c.gold, anchor: 'w', width: 320, alpha: a3 });
            }
          }
        },
        say: [
          'Here are the levels drawn to scale. The ground state, n equals one, sits at minus thirteen point six electron volts. The next level is a quarter of that, minus three point four.',
          'Then come minus one point five one and minus zero point eight five. The levels crowd closer and closer together as they approach zero from below.',
          'Above zero the electron is no longer bound. It is a free particle, and any positive energy is allowed: a continuum, shaded here.',
          'Freeing the electron from level n takes the gap up to zero: thirteen point six electron volts over n squared. From the ground state that is the full thirteen point six.'
        ],
        ask: { q: 'How much energy frees the electron from the level $n = 3$?', choices: ['$13.6$ eV', '$4.53$ eV', '$1.51$ eV', '$12.1$ eV'], answer: 2, explain: 'Freeing the electron means raising it to $E = 0$. From $n = 3$ that takes $0 - E_3 = 13.6/9 = 1.51$ eV. The value $12.1$ eV is $E_3 - E_1$, the climb from the ground state up to $n = 3$, and $4.53$ eV comes from dividing by 3 instead of $3^2$.' }
      },
      {
        section: 'Many states, one energy',
        show: {
          type: 'canvas', title: 'The states in each level, sorted by $l$',
          draw(g, s) {
            const c = g.c, cols = [470, 640, 810, 980], Y = n => 610 - (n - 1) * 124, names = ['s', 'p', 'd', 'f'];
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            names.forEach((nm, l) => {
              g.tex('h' + l, '\\textbf{' + nm + '}\\quad (l = ' + l + ')', cols[l], 160, { size: 24, color: c.fg2, alpha: a1 });
            });
            for (let n = 1; n <= 4; n++) {
              const a = g.alpha(s, 0) * ease((s.T - 0.4 - 0.9 * (n - 1)) / 0.6);
              if (a <= 0) continue;
              const y = Y(n);
              g.tex('n' + n, 'n = ' + n, 150, y, { size: 24, anchor: 'w', alpha: a });
              g.text(minus(En(n).toFixed(2)) + ' eV', 250, y, { font: 'mono', size: 16, color: c.fg3, alpha: a });
              for (let l = 0; l < n; l++) {
                g.line(cols[l] - 62, y, cols[l] + 62, y, { color: c.purple, width: 4, alpha: a });
                for (let k = 0; k <= 2 * l; k++) g.dot(cols[l] - 6 * 2 * l + k * 12, y - 15, { r: 4.5, color: c.gold, alpha: a });
              }
              g.text(n * n + (n === 1 ? ' state' : ' states'), 1076, y, { font: 'mono', size: 21, color: c.gold, alpha: a * a2 });
            }
            g.text('spacing not to scale', 150, 662, { font: 'mono', size: 15, color: c.fg3, alpha: g.alpha(s, 0) });
            g.md('dots', 'each gold dot is one state: one value of $m$', 640, 662, { size: 19, color: c.fg3, alpha: a2 });
          }
        },
        say: [
          'Each level holds several states. Lesson 4.6 showed that for a given n, l runs from zero to n minus one, and Lesson 4.3 gave each l its two l plus one values of m.',
          'Chemists name the l values with letters: s for zero, p for one, d for two, and f for three. So level two holds one 2s state and three 2p states, all with the same energy.',
          'The gold dots count the states. Level one has one, level two has four, level three has nine, and level four has sixteen.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Counting the states in level $n$',
          lines: [
            { tex: '\\text{states in level } n \\;=\\; \\sum_{l=0}^{n-1}\\,(2l + 1)', at: 0 },
            { tex: '= 2\\sum_{l=0}^{n-1} l \\;+\\; \\sum_{l=0}^{n-1} 1 \\;=\\; 2\\cdot\\frac{(n-1)\\,n}{2} \\;+\\; n', note: '$0 + 1 + \\cdots + (n - 1) = \\tfrac12(n-1)n$', at: 1 },
            { tex: '= n^2 - n + n = n^2', box: true, at: 2 },
            { tex: '2n^2 \\ \\text{ with spin}', color: 'fg2', note: 'Lessons 4.11 to 4.14', at: 3 }
          ]
        },
        say: [
          'To count them for any level, add two l plus one over every allowed l, from zero to n minus one.',
          'Split the sum in two. The first part is twice the sum of the whole numbers up to n minus one, which is n minus one, times n, over two. The second part adds up n ones.',
          'So the total is n squared minus n, plus n: exactly n squared.',
          'Electrons also carry spin, the subject of the last lessons of this unit, and spin doubles every count to two n squared.'
        ],
        hold: 1,
        ask: { q: 'Ignoring spin, how many states share the energy $E_5$?', choices: ['$5$', '$9$', '$15$', '$25$'], answer: 3, explain: 'Level 5 holds $l = 0$ to $4$, with $1 + 3 + 5 + 7 + 9 = 25 = 5^2$ states. Nine is the number of $m$ values for $l = 4$ alone; five is the number of $l$ values.' }
      },
      {
        show: {
          type: 'cards', title: 'Why so many states share one energy', cols: 3,
          cards: [
            { k: 'ANY CENTRAL FORCE', head: 'States with different $m$', body: 'They are the same motion pointed in a different direction, and turning the atom cannot change its energy.', at: 1 },
            { k: 'SPECIAL TO HYDROGEN', head: 'States with different $l$', body: 'In the spherical well of Lesson 4.5, different $l$ meant different energies. Here every $l$ of a level lines up, a sign of a hidden symmetry of the $1/r$ potential.', at: 2 },
            { k: 'REAL ATOMS', head: 'Small effects split them', body: 'Other electrons (Unit 5), and relativity and spin (Unit 6), break these ties by small amounts.', at: 3 }
          ]
        },
        say: [
          'Why do so many states share one energy?',
          'Part of the answer holds for any central force. States that differ only in m are the same motion pointed a different way, and turning the atom cannot change its energy.',
          'The rest is special to hydrogen. In the spherical well of Lesson 4.5, levels with different l had different energies. Here every l of a level lines up exactly, a sign of a hidden symmetry of the one over r potential.',
          'In real atoms, small effects break these ties: other electrons, relativity, and spin. Units 5 and 6 take them up.'
        ]
      },
      {
        section: 'Light from hydrogen',
        show: {
          type: 'eq', title: 'From an energy gap to a wavelength',
          lines: [
            { tex: 'E_\\gamma = E_{n_i} - E_{n_f}', note: 'the photon carries off the energy difference', at: 0 },
            { tex: 'E_\\gamma = hf = \\frac{hc}{\\lambda}, \\qquad hc = 1240\\ \\text{eV·nm}', note: 'Lesson P.3', at: 1 },
            { tex: '\\frac{1}{\\lambda} = R\\,\\Big(\\frac{1}{n_f^2} - \\frac{1}{n_i^2}\\Big), \\qquad R = \\frac{13.6\\ \\text{eV}}{hc} = 1.097\\times10^{7}\\ \\text{m}^{-1}', box: true, note: 'the Rydberg formula', at: 2 }
          ]
        },
        say: [
          'When the electron drops from an upper level, n sub i, to a lower level, n sub f, the atom emits one photon, which carries off the energy difference.',
          'Recall from Lesson P.3 that a photon’s energy is h times its frequency, or h c over its wavelength. A handy value: h c is twelve hundred forty electron volt nanometers.',
          'Divide the energy difference by h c to get the Rydberg formula for one over the wavelength. Its constant, R, is about one point one times ten to the seven per meter.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'One line, step by step',
          lines: [
            { tex: 'n_i = 3 \\;\\longrightarrow\\; n_f = 2', at: 0 },
            { tex: 'E_\\gamma = 13.6\\ \\text{eV}\\,\\Big(\\frac{1}{4} - \\frac{1}{9}\\Big) = 13.6\\ \\text{eV}\\cdot\\frac{5}{36} = 1.89\\ \\text{eV}', note: 'common denominator 36', at: 1 },
            { tex: '\\lambda = \\frac{hc}{E_\\gamma} = \\frac{1240\\ \\text{eV·nm}}{1.89\\ \\text{eV}} = 656\\ \\text{nm}', box: true, note: 'deep red', at: 2 }
          ]
        },
        say: [
          'Try one: a drop from level three to level two.',
          'The photon energy is thirteen point six electron volts times one quarter minus one ninth. Over the common denominator thirty-six, that is five thirty-sixths, or one point eight nine electron volts.',
          'Divide twelve hundred forty electron volt nanometers by that, and the wavelength is six hundred fifty-six nanometers: deep red, the strongest of hydrogen’s visible lines.'
        ],
        ask: { q: 'What is the photon energy for the drop from $n = 4$ to $n = 2$?', choices: ['$0.66$ eV', '$1.89$ eV', '$2.55$ eV', '$3.40$ eV'], answer: 2, explain: '$13.6\\,\\big(\\tfrac14 - \\tfrac1{16}\\big) = 13.6\\cdot\\tfrac{3}{16} = 2.55$ eV, a wavelength of $1240/2.55 = 486$ nm, blue-green. $0.66$ eV is the drop $4 \\to 3$, and $3.40$ eV is the whole gap from $n = 2$ up to zero.' }
      },
      {
        show: { type: 'sim', title: 'The spectral series', sim: 'hydrogen', config: { mode: 'spectrum', upper: 2, lower: 1 }, cues: { 1: { upper: 3, lower: 2 }, 2: { upper: 4, lower: 2 }, 3: { upper: 4, lower: 3 } } },
        say: [
          'Here is the whole pattern. Drops that end on the ground state form the Lyman series, all in the ultraviolet. The first, from two to one, is at one hundred twenty-two nanometers.',
          'Drops that end on level two form the Balmer series. Three to two is the red line at six hundred fifty-six nanometers.',
          'Four to two is blue-green, at four hundred eighty-six. These visible Balmer lines, drawn in their own colors at the bottom, are what you see through a spectroscope.',
          'Drops that end on level three form the Paschen series, in the infrared. Four to three, the first of them, is near nineteen hundred nanometers.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Each series crowds toward a limit',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const X0 = 110, X1 = 1170, L0 = 350, L1 = 680, X = nm => X0 + (nm - L0) / (L1 - L0) * (X1 - X0);
            const y0 = 210, y1 = 360;
            g.rect(X0, y0, X1 - X0, y1 - y0, { fill: '#050506' });
            g.rect(X0, y0, X1 - X0, y1 - y0, { color: c.axis, width: 1 });
            // how many Balmer lines are showing: 3..6 one by one, then up to 40
            const t0 = Math.max(0, s.T - 0.3), t1 = since(s, 1);
            let top = 2 + Math.min(4, Math.floor(t0 / 1.1) + 1);
            if (t1 >= 0) top = 6 + Math.floor(34 * ease(t1 / 3.5));
            for (let ni = 3; ni <= top; ni++) {
              const nm = lineNm(ni, 2), x = X(nm), br = ni <= 6 ? 1 : 0.6;
              ctx.save(); ctx.globalAlpha = br; g.line(x, y0 + 6, x, y1 - 6, { color: nm < 395 ? c.fg3 : lineRGB(nm), width: ni <= 6 ? 4 : 2 }); ctx.restore();
              if (ni <= 6) g.tex('b' + ni, ni + '\\to 2', x, y1 + 26, { size: 20, color: c.fg2 });
            }
            [400, 450, 500, 550, 600, 650].forEach(v => g.text(v + ' nm', X(v), 432, { font: 'mono', size: 15, color: c.fg3, align: 'center' }));
            g.text('lines below about 395 nm drawn gray: violet fading into ultraviolet', X1, y0 - 22, { font: 'body', size: 16, color: c.fg3, align: 'right', alpha: g.alpha(s, 1) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const xl = X(364.51);
              g.line(xl, y0 - 16, xl, y1 + 6, { color: c.gold, width: 2.5, alpha: a1 });
              g.md('lim', 'limit $364.5$ nm', xl + 8, y0 - 22, { size: 20, color: c.gold, anchor: 'w', alpha: a1 });
              g.tex('f1', '\\displaystyle n_i \\to \\infty:\\qquad \\frac{1}{\\lambda} = \\frac{R}{n_f^2}, \\qquad \\lambda_{\\text{limit}} = \\frac{n_f^2}{R}', 400, 505, { size: 28, alpha: a1 });
            }
            g.tex('f2', '\\text{Lyman: } 91.1\\ \\text{nm} \\qquad \\text{Balmer: } 364.5\\ \\text{nm} \\qquad \\text{Paschen: } 820.1\\ \\text{nm}', 640, 585, { size: 25, color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('f3', 'the limit photon carries exactly $13.6\\ \\text{eV}/n_f^2$: the energy that frees the electron from $n_f$', 640, 640, { size: 21, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Watch the Balmer lines appear as the upper level climbs: three, four, five, six. Each new line lands closer to the one before.',
          'As the upper level goes to infinity, the lines crowd toward a limit. One over n sub i squared vanishes, so the limit wavelength is n sub f squared over R.',
          'The limits sit at ninety-one nanometers for Lyman, three hundred sixty-five for Balmer, and eight hundred twenty for Paschen.',
          'In words: the limit photon carries exactly the energy that frees the electron from the lower level. It is emitted when a free electron, barely moving, is captured straight into that level.'
        ]
      },
      {
        section: 'The moving proton',
        show: {
          type: 'eq', title: 'The proton moves too: the reduced mass', size: 'sm',
          lines: [
            { tex: '\\mu = \\frac{m_eM}{m_e + M} = \\frac{m_e}{1 + m_e/M} = 0.999456\\,m_e', note: '$M$: proton mass, $1836\\,m_e$', at: 0 },
            { tex: 'E_n \\propto \\mu: \\quad \\text{every energy shrinks by 1 part in 1837}', note: 'replace $m_e$ by $\\mu$; since $a \\propto 1/m_e$, $\\hbar^2/2m_ea^2 \\propto m_e$', at: 1 },
            { tex: '\\lambda_{3\\to2}:\\quad 656.11\\ \\text{nm} \\;\\longrightarrow\\; 656.47\\ \\text{nm}', box: true, note: 'measured: $656.46$ nm in vacuum', at: 2 }
          ]
        },
        say: [
          'One correction remains. The proton is not infinitely heavy, so both particles move about their common center of mass. A standard change of variables, quoted here without proof, leaves one body with the reduced mass, mu, shown here.',
          'Mu is slightly smaller than m sub e, and every energy is proportional to the mass. So every energy shrinks by about one part in eighteen hundred, and every wavelength grows by the same fraction.',
          'The red line moves from six fifty-six point one one to six fifty-six point four seven nanometers. The measured value is six fifty-six point four six.',
          'In words: one formula, plus one small correction, predicts hydrogen’s lines to better than one part in fifty thousand. The tiny remainder is the fine structure of Unit 6.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$E_n = -13.6\\ \\text{eV}/n^2$. Freeing the electron from level $n$ takes $13.6\\ \\text{eV}/n^2$.',
            'Level $n$ holds $n^2$ states ($2n^2$ with spin): every $l$ from 0 to $n - 1$, each with $2l + 1$ values of $m$.',
            'A drop from $n_i$ to $n_f$ emits a photon with $1/\\lambda = R(1/n_f^2 - 1/n_i^2)$. Lyman, Balmer, and Paschen end on $n_f = 1$, 2, and 3.',
            'Replacing $m_e$ by the reduced mass $\\mu$ brings the formula to within about $10^{-5}$ of the measured lines.'
          ]
        },
        say: [
          'To recap.',
          'The energies are minus thirteen point six electron volts over n squared, and freeing the electron from level n takes thirteen point six over n squared.',
          'Level n holds n squared states: every l from zero to n minus one, each with two l plus one values of m.',
          'Each drop emits a photon whose wavelength follows the Rydberg formula, and the drops fall into the Lyman, Balmer, and Paschen series.',
          'The reduced mass brings the formula into line with measurement. Next lesson: the wave functions themselves.'
        ]
      }
    ],
    explore: [
      {
        sim: 'hydrogen', title: 'Energy levels and spectrum',
        config: { mode: 'spectrum', upper: 3, lower: 2 },
        intro: 'Levels $E_n = -13.6\\ \\text{eV}/n^2$ for $n = 1$ to 7, drawn to scale. Choose an upper and a lower level to see the photon. Wavelengths use the Bohr formula with the proton held fixed; for the bright lines the measured wavelength is shown too (in air for the Balmer lines). The strip at the bottom shows the visible Balmer lines in their own colors.',
        tasks: [
          'Choose **Balmer** and step the upper level from 3 to 7. Before each step, predict whether the new line will be closer to the previous one than the last gap was. Where do the lines pile up?',
          'The most energetic Balmer photon has less than 3.40 eV, and the least energetic Lyman photon has 10.2 eV. Check both with the readouts. Can any line of one series ever match a line of the other?',
          'Predict the photon energy for $7 \\to 3$ from $13.6\\,(\\tfrac19 - \\tfrac1{49})$ eV, then check. In which region of the spectrum does it fall?',
          'For $3 \\to 2$, compare the Bohr-formula wavelength with the measured one. Which way does the reduced-mass correction of the lecture move the formula? Air shortens wavelengths near 656 nm by about 0.18 nm; is the remaining gap consistent?'
        ]
      }
    ],
    examples: [
      {
        title: 'Which hydrogen lines can you see?',
        prompt: 'The eye sees wavelengths from about 380 to 750 nm. Which of hydrogen’s lines are visible? Use $E_n = -13.6\\ \\text{eV}/n^2$ and $hc = 1240$ eV·nm.',
        steps: [
          '**Bracket each series.** A series runs from its first line, $n_i = n_f + 1$, the smallest jump, to its limit, $n_i \\to \\infty$, the largest. Convert each with $\\lambda = hc/E_\\gamma$.',
          '**Lyman** ($n_f = 1$). First line: $13.6\\,(1 - \\tfrac14) = 10.2$ eV, so $\\lambda = 122$ nm. Limit: $13.6$ eV, so $91$ nm. Entirely ultraviolet.',
          '**Paschen** ($n_f = 3$). First line: $13.6\\,(\\tfrac19 - \\tfrac1{16}) = 0.661$ eV, $1875$ nm. Limit: $13.6/9 = 1.51$ eV, $820$ nm. Entirely infrared, and the series ending on $n_f = 4$ and above lie farther out still.',
          '**Balmer** ($n_f = 2$). First line: $656$ nm. Limit: $13.6/4 = 3.40$ eV, $365$ nm. Only this series overlaps the visible band.',
          '**Which Balmer lines lie above 380 nm?** They need $E_\\gamma < 1240/380 = 3.263$ eV: $13.6\\,(\\tfrac14 - \\tfrac{1}{n^2}) < 3.263$, so $\\tfrac{1}{n^2} > 0.25 - 0.2399 = 0.0101$, so $n^2 < 99$ and $n \\le 9$. (The line from $n = 10$, at 379.7 nm, just misses.)',
          '**Answer.** Seven lines, from $n_i = 3$ to $9$: 656, 486, 434, 410, 397, 389, and 383 nm. The eye easily sees the first four; the others are faint violet lines at the edge of vision.'
        ],
        takeaway: 'Before computing single lines, bracket a series between its first line and its limit. That one check says which part of the spectrum it lives in.'
      },
      {
        title: 'Naming a radio line',
        prompt: 'Radio telescopes aimed at the glowing hydrogen clouds around young stars record a line whose rest frequency is 5.0089 GHz. In such clouds, electrons recombine with protons into very high levels and cascade down, often one level at a time. Assume the line comes from a drop between neighboring levels, $n + 1 \\to n$, and find $n$. Use $E_n = -13.6057\\ \\text{eV}/n^2$ and $h = 4.1357\\times10^{-15}$ eV·s.',
        steps: [
          '**The photon energy.** $E_\\gamma = hf = (4.1357\\times10^{-15}\\ \\text{eV·s})(5.0089\\times10^{9}\\ \\text{Hz}) = 2.0715\\times10^{-5}$ eV.',
          '**The gap between neighbors.** $E_\\gamma = 13.6057\\ \\text{eV}\\,\\Big(\\dfrac{1}{n^2} - \\dfrac{1}{(n+1)^2}\\Big) = 13.6057\\ \\text{eV}\\cdot\\dfrac{(n+1)^2 - n^2}{n^2(n+1)^2} = 13.6057\\ \\text{eV}\\cdot\\dfrac{2n + 1}{n^2(n+1)^2}$.',
          '**Simplify for large $n$.** The top is close to $2n$ and the bottom close to $n^4$, so $E_\\gamma \\approx \\dfrac{2\\,(13.6057\\ \\text{eV})}{n^3}$.',
          '**Estimate $n$.** $n^3 \\approx \\dfrac{27.211\\ \\text{eV}}{2.0715\\times10^{-5}\\ \\text{eV}} = 1.3136\\times10^{6}$, so $n \\approx 109.5$. The estimate lands between 109 and 110, so test both exactly.',
          '**Check exactly.** For $n = 109$: $\\dfrac{2(109) + 1}{109^2\\cdot110^2} = \\dfrac{219}{1.4376\\times10^{8}} = 1.5234\\times10^{-6}$, so $E_\\gamma = 2.0727\\times10^{-5}$ eV and $f = E_\\gamma/h = 5.0117$ GHz. For $n = 110$ the same steps give $4.8768$ GHz. The drop is $110 \\to 109$.',
          '**The last digits.** The proton is not fixed. Multiplying by $\\mu/m_e = 0.999456$, the reduced-mass correction of the lecture, gives $5.0089$ GHz, the measured value. Astronomers call this line H109$\\alpha$: hydrogen, ending on level 109, a drop of one level.',
          '**Interpret.** The electron is bound by only $13.6/109^2 = 1.1$ meV, and the photon is a radio wave 6 cm long. Atoms this fragile survive only in very thin gas, where collisions are rare.'
        ],
        takeaway: 'For neighboring high levels the gap is about $2\\,(13.6\\ \\text{eV})/n^3$. Use it to estimate $n$, then test the nearest whole numbers with the exact formula.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Freeing the electron',
        prompt: 'How much energy, in eV, frees the electron of a hydrogen atom that is in the level $n = 4$? Use $E_n = -13.6\\ \\text{eV}/n^2$.',
        answer: 0.85, units: 'eV',
        hints: ['Free means $E = 0$, with no kinetic energy left over.'],
        solution: '$\\Delta E = 0 - E_4 = 13.6/16$ eV $= 0.85$ eV, sixteen times less than from the ground state. Any photon of 0.85 eV or more, including near-infrared light, can free an electron from $n = 4$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Counting with spin',
        prompt: 'Including spin, how many states of hydrogen share the energy $E_3$?',
        answer: 18,
        hints: ['Without spin, level $n$ holds $n^2$ states. Spin doubles the count.'],
        solution: 'Without spin: $l = 0, 1, 2$ with $1 + 3 + 5 = 9 = 3^2$ states. Each can have its spin up or down, so $2\\cdot 9 = 18 = 2n^2$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'A violet line',
        prompt: 'Find the wavelength, in nm, of the photon emitted in the drop from $n = 5$ to $n = 2$. Use $E_n = -13.6057\\ \\text{eV}/n^2$ and $hc = 1239.84$ eV·nm.',
        answer: 433.94, units: 'nm', tol: 0.005,
        hints: ['$E_\\gamma = 13.6057\\,(\\tfrac14 - \\tfrac1{25})$ eV.', '$\\tfrac14 - \\tfrac1{25} = \\tfrac{21}{100}$.'],
        solution: '$E_\\gamma = 13.6057\\times0.21 = 2.8572$ eV, so $\\lambda = 1239.84/2.8572 = 433.9$ nm, a violet-blue line, the third of the Balmer series.'
      },
      {
        id: 'p4', level: 2, type: 'choice', tag: 'Name the line',
        prompt: 'A hydrogen lamp emits infrared light at 1281 nm. Which drop produces it?',
        choices: ['$4 \\to 3$', '$5 \\to 3$', '$6 \\to 3$', '$5 \\to 4$'],
        answer: 1,
        why: ['$13.6\\,(\\tfrac19 - \\tfrac1{16}) = 0.661$ eV, which is 1875 nm.', 'Right: $13.6\\,(\\tfrac19 - \\tfrac1{25}) = 0.968$ eV, and $1240/0.968 = 1281$ nm.', '$13.6\\,(\\tfrac19 - \\tfrac1{36}) = 1.13$ eV, which is 1094 nm.', '$13.6\\,(\\tfrac1{16} - \\tfrac1{25}) = 0.306$ eV, which is 4050 nm.'],
        hints: ['Convert the wavelength to a photon energy first: $E_\\gamma = 1240/1281$ eV.'],
        solution: '$E_\\gamma = 1240/1281 = 0.968$ eV. Among the choices, only $5 \\to 3$ gives $13.6\\,(\\tfrac19 - \\tfrac1{25}) = 13.6\\cdot\\tfrac{16}{225} = 0.967$ eV. It is the second line of the Paschen series.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Freeing an excited electron',
        prompt: 'What is the longest wavelength of light, in nm, whose photons can free the electron from the level $n = 2$? Use $E_n = -13.6057\\ \\text{eV}/n^2$ and $hc = 1239.84$ eV·nm.',
        answer: 364.51, units: 'nm', tol: 0.005,
        hints: ['Longest wavelength means least energy: just enough to reach $E = 0$.'],
        solution: 'The photon must supply at least $0 - E_2 = 13.6057/4 = 3.4014$ eV, so $\\lambda \\le 1239.84/3.4014 = 364.5$ nm. This is also the Balmer limit: the same energy, run in the other direction.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Moving, or just heavy?',
        prompt: 'Astronomers read speeds from spectral lines: light from a source moving away at a speed $v$ much less than $c$ arrives with every wavelength stretched by the factor $1 + v/c$. At what speed would that stretch equal the reduced-mass correction of the lecture, $\\mu = 0.999456\\,m_e$? Give $v$ in km/s, with $c = 2.998\\times10^5$ km/s.',
        answer: 163.2, units: 'km/s', tol: 0.01,
        hints: ['Every energy is proportional to the mass, so the reduced mass stretches every wavelength by the factor $1/0.999456$.', 'Set $1 + v/c = 1/0.999456$ and solve for $v$.'],
        solution: 'The reduced mass multiplies every wavelength by $1/0.999456 = 1.000544$. A stretch by the same factor needs $v/c = 0.000544$, so $v = 0.000544\\times2.998\\times10^5$ km/s $= 163$ km/s. An astronomer who used the fixed-proton formula would see a cloud at rest appear to recede at about 163 km/s, faster than most stars near the Sun move relative to us. Because $m_e/\\mu = (m_e + M)/M = 1 + m_e/M$, this speed is simply $c\\,m_e/M = c/1836$.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'A receiver’s range',
        prompt: 'A radio receiver detects only frequencies below 50 GHz. What is the smallest $n$ for which the photon of the drop from $n + 1$ to $n$ falls in its range? Use $E_n = -13.6057\\ \\text{eV}/n^2$ and $h = 4.1357\\times10^{-15}$ eV·s, with the proton held fixed.',
        answer: 51, tolAbs: 0.4,
        hints: ['Estimate first with $E_\\gamma \\approx 2\\,(13.6057\\ \\text{eV})/n^3$, as in the second worked example.', 'Then test the whole numbers next to your estimate with the exact gap, $13.6057\\ \\text{eV}\\cdot(2n + 1)/\\big(n^2(n+1)^2\\big)$.'],
        solution: 'At 50 GHz, $E_\\gamma = hf = 4.1357\\times10^{-15}\\times5\\times10^{10}$ eV $= 2.0679\\times10^{-4}$ eV. The estimate $2(13.6057)/n^3 = 2.0679\\times10^{-4}$ gives $n^3 = 1.316\\times10^5$, so $n \\approx 50.9$. Now test exactly. For $n = 50$: $E_\\gamma = 13.6057\\times\\dfrac{101}{2500\\times2601}$ eV $= 2.1133\\times10^{-4}$ eV, so $f = 51.1$ GHz, just above the limit. For $n = 51$: $E_\\gamma = 13.6057\\times\\dfrac{103}{2601\\times2704}$ eV $= 1.9926\\times10^{-4}$ eV, so $f = 48.2$ GHz, inside the range. So $n = 51$, the drop $52 \\to 51$, and every higher $n$ gives a still lower frequency. The reduced mass lowers these frequencies by only 0.05%, which does not change the answer.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'When series overlap',
        prompt: 'The Balmer series lies entirely between the Lyman and Paschen series. Show that series ending on neighboring levels $n_f$ and $n_f + 1$ overlap exactly when $n_f \\ge 3$. (Overlap means the first line of the lower series is longer than the limit of the upper one.)',
        hints: ['First line of the series ending on $n_f$: $\\lambda = \\dfrac{1}{R}\\,\\dfrac{n_f^2(n_f+1)^2}{2n_f + 1}$. Limit of the series ending on $n_f + 1$: $\\lambda = (n_f + 1)^2/R$.', 'Compare them: the condition reduces to $n_f^2 > 2n_f + 1$.'],
        solution: 'The first line of the series ending on $n_f$ comes from $n_i = n_f + 1$: $\\dfrac1\\lambda = R\\Big(\\dfrac{1}{n_f^2} - \\dfrac{1}{(n_f+1)^2}\\Big) = R\\,\\dfrac{2n_f + 1}{n_f^2(n_f+1)^2}$. The limit of the next series is $\\lambda = (n_f+1)^2/R$. Overlap means $\\dfrac{n_f^2(n_f+1)^2}{2n_f+1} > (n_f+1)^2$, that is $n_f^2 > 2n_f + 1$, or $(n_f - 1)^2 > 2$, so $n_f > 1 + \\sqrt2 \\approx 2.41$. For $n_f = 1$ and $2$ there is a gap (122 nm against the Balmer limit 365 nm; 656 nm against the Paschen limit 820 nm). For $n_f = 3$ the first Paschen line, 1875 nm, lies beyond the limit of the next series, 1458 nm, and every later pair overlaps too. That is why the infrared spectrum of hydrogen is crowded while its visible lines stand alone.'
      }
    ],
    keyIdeas: [
      'The Bohr formula $E_n = -13.6\\ \\text{eV}/n^2$ follows from $\\hbar^2/2m_ea^2 = (\\hbar c)^2/2m_ec^2a^2$. Freeing the electron from level $n$ takes $13.6\\ \\text{eV}/n^2$.',
      'Level $n$ holds $\\sum_{l=0}^{n-1}(2l+1) = n^2$ states, $2n^2$ with spin. The $m$ degeneracy holds for any central force; the degeneracy across $l$ comes from a hidden symmetry of the $1/r$ potential.',
      'A drop from $n_i$ to $n_f$ emits a photon with $1/\\lambda = R(1/n_f^2 - 1/n_i^2)$, $R = 1.097\\times10^7\\ \\text{m}^{-1}$. Series ending on $n_f = 1, 2, 3$ are Lyman (ultraviolet), Balmer (visible), and Paschen (infrared), each crowding toward the limit $n_f^2/R$.',
      'Because the proton moves, $m_e$ is replaced by the reduced mass $\\mu = 0.999456\\,m_e$, which lengthens every line by 1 part in 1837 and matches measurement to about $10^{-5}$.'
    ],
    equations: [
      { label: 'Bohr formula', tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}' },
      { label: 'Degeneracy', tex: '\\sum_{l=0}^{n-1}(2l+1) = n^2' },
      { label: 'Rydberg formula', tex: '\\frac{1}{\\lambda} = R\\Big(\\frac{1}{n_f^2} - \\frac{1}{n_i^2}\\Big), \\quad R = 1.097\\times10^7\\ \\text{m}^{-1}' },
      { label: 'Photon energy and wavelength', tex: 'E_\\gamma = \\frac{hc}{\\lambda}, \\quad hc = 1240\\ \\text{eV·nm}' },
      { label: 'Reduced mass', tex: '\\mu = \\frac{m_eM}{m_e + M}' }
    ],
    terms: [
      { term: 'Bohr formula', def: 'The energies $E_n = -13.6\\ \\text{eV}/n^2$ of hydrogen, first found by Bohr in 1913.' },
      { term: 'Ionization energy', def: 'The energy needed to free a bound electron: $13.6\\ \\text{eV}/n^2$ from level $n$ of hydrogen.' },
      { term: 'Degeneracy', def: 'The number of independent states that share one energy: $n^2$ for level $n$ of hydrogen, ignoring spin.' },
      { term: 'Rydberg constant', def: 'The constant $R = 13.6\\ \\text{eV}/hc = 1.097\\times10^7\\ \\text{m}^{-1}$ in the formula for hydrogen wavelengths.' },
      { term: 'Spectral series', def: 'All the lines whose drops end on one level: Lyman ($n_f = 1$), Balmer ($n_f = 2$), Paschen ($n_f = 3$).' },
      { term: 'Series limit', def: 'The shortest wavelength of a series, $n_f^2/R$, from a drop that starts at the edge of the continuum.' },
      { term: 'Reduced mass', def: '$\\mu = m_eM/(m_e + M)$, the mass that replaces $m_e$ when the nucleus, of mass $M$, is allowed to move.' }
    ],
    further: ['The hidden symmetry behind the $l$ degeneracy comes with a conserved vector that, classically, points along the long axis of a Kepler ellipse. Wolfgang Pauli used it in 1926 to find the hydrogen energies by algebra alone, in the same months that Schrödinger solved his equation for hydrogen.', 'Lesson 4.8 turns to the wave functions, and Unit 6 to the small fine-structure shifts that the Bohr formula leaves out.']
  });

  // =====================================================================================
  // 4.8  Hydrogen: wave functions and orbitals
  // =====================================================================================
  // r in Bohr radii; QM.num.hydrogenR is normalized so that the integral of R^2 r^2 dr is 1
  const uH = (n, l, r) => r * QM.num.hydrogenR(n, l, r);
  const PRAD = (n, l, r) => { const R = QM.num.hydrogenR(n, l, r); return r * r * R * R; };
  function zerosOf(f, a, b, N) {
    const out = []; let x0 = a, f0 = f(a);
    for (let i = 1; i <= N; i++) { const x1 = a + (b - a) * i / N, f1 = f(x1); if (f0 * f1 < 0) out.push(x0 + (x1 - x0) * f0 / (f0 - f1)); x0 = x1; f0 = f1; }
    return out;
  }
  QM.lesson({
    id: 'q4l8',
    title: 'Hydrogen: wave functions and orbitals',
    hook: 'Radial functions, nodes, probability per radius, and the shapes of orbitals.',
    objectives: [
      'Build and normalize $R_{10}$, $R_{20}$, and $R_{21}$ from the stopped series, and count the $n - l - 1$ radial nodes of any $R_{nl}$.',
      'Use the radial probability $r^2R_{nl}^2$ to find the most probable distance and $\\expval{r}$, and the probability of finding the electron inside a given radius.',
      'Read orbital pictures as slices of $|\\psi_{nlm}|^2$, and write the real orbitals $2p_x$ and $2p_y$ as superpositions of the states with $m = \\pm1$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.8', title: 'Hydrogen: wave functions and orbitals', sub: 'Radial functions, nodes, where the electron is, and what orbital pictures show', size: 104 },
        say: [
          'The energies of hydrogen depend only on n. The wave functions depend on n, l, and m, and they say where the electron is likely to be.',
          'In this lesson we build the first radial functions, count their nodes, find how far out the electron sits, and learn to read orbital pictures.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['From the stopped series to the radial functions', 'The first three, normalized: $1s$, $2s$, and $2p$', 'Nodes: where a radial function vanishes', 'How far away the electron is: the most probable distance and the average', 'Orbital pictures, and real orbitals as superpositions'] },
        say: [
          'Here is the plan.',
          'First we turn the polynomials of Lesson 4.6 into radial functions.',
          'Then we build and normalize the first three.',
          'We count the nodes, the places where a radial function vanishes.',
          'Next we ask how far from the nucleus the electron is, in two different senses.',
          'And finally we see what orbital pictures show, and why chemists draw lobes.'
        ],
        hold: 1
      },
      {
        section: 'Radial functions',
        show: {
          type: 'eq', title: 'From the series to the radial function', size: 'sm',
          lines: [
            { tex: 'u = \\rho^{\\,l+1}e^{-\\rho}\\,v(\\rho), \\qquad \\rho = \\kappa r = \\frac{r}{na}', note: 'Lesson 4.6, with $\\kappa = 1/na$', at: 0 },
            { tex: 'v(\\rho) = c_0 + c_1\\rho + \\cdots + c_N\\,\\rho^N, \\qquad N = n - l - 1', note: 'the series stopped: a polynomial', at: 1 },
            { tex: 'R_{nl}(r) = \\frac{u}{r} \\;\\propto\\; r^{\\,l}\\,e^{-r/na}\\;v\\Big(\\frac{r}{na}\\Big)', box: true, note: 'the $v$ are associated Laguerre polynomials', at: 2 },
            { tex: '\\psi_{nlm} = R_{nl}(r)\\,Y_l^m(\\theta, \\phi), \\qquad \\int_0^\\infty R_{nl}^2\\,r^2\\,\\dd r = 1', note: 'Lessons 4.1 and 4.3', at: 3 }
          ]
        },
        say: [
          'Lesson 4.6 wrote u as rho to the l plus one, times e to the minus rho, times a series v. For level n, rho is r over n a, where a is the Bohr radius.',
          'The series stopped, so v is a polynomial of degree capital N, equal to n minus l minus one.',
          'Dividing u by r gives the radial function R sub n l: r to the l, times a decaying exponential, times the polynomial, which is called an associated Laguerre polynomial.',
          'Times a spherical harmonic from Lesson 4.3, that is a complete stationary state, psi sub n l m. It is normalized when the integral of R squared r squared over all r is one.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The ground state, normalized', size: 'sm',
          lines: [
            { tex: 'n = 1,\\ l = 0: \\qquad v = c_0, \\qquad R_{10} = C\\,e^{-r/a}', note: 'the series stops at once', at: 0 },
            { tex: 'I_k \\equiv \\int_0^\\infty r^k\\,e^{-r/b}\\,\\dd r = k!\\;b^{\\,k+1}', note: 'by parts (the boundary term vanishes), $I_k = k\\,b\\,I_{k-1}$, and $I_0 = b$', at: 1 },
            { tex: 'C^2\\int_0^\\infty r^2e^{-2r/a}\\,\\dd r = C^2\\cdot 2!\\,\\Big(\\frac a2\\Big)^3 = C^2\\,\\frac{a^3}{4} = 1', note: '$k = 2$, $b = a/2$', at: 2 },
            { tex: 'R_{10} = \\frac{2}{a^{3/2}}\\,e^{-r/a}, \\qquad \\psi_{100} = \\frac{1}{\\sqrt{\\pi a^3}}\\,e^{-r/a}', box: true, note: 'with $Y_0^0 = 1/\\sqrt{4\\pi}$', at: 3 }
          ]
        },
        say: [
          'Start with the ground state. For n equal to one, l is zero and the series stops at once, so R is a constant, C, times e to the minus r over a.',
          'One integral does every normalization in hydrogen. Integrating by parts, whose boundary term vanishes at both ends, lowers the power k by one and brings out k times b. Repeating gives k factorial times b to the k plus one.',
          'Here k is two and b is a over two, so the integral is a cubed over four, and setting the total to one fixes C.',
          'So R one zero is two over a to the three halves, times e to the minus r over a. With the constant spherical harmonic, that gives psi one zero zero.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The two radial functions with $n = 2$', size: 'sm',
          lines: [
            { tex: 'l = 0,\\ \\rho_0 = 4: \\quad c_1 = \\frac{2 - 4}{1\\cdot 2}\\,c_0 = -c_0, \\quad c_2 = 0', note: 'so $v = c_0(1 - \\rho)$, with $\\rho = r/2a$', at: 0 },
            { tex: 'R_{20} = \\frac{1}{\\sqrt2\\,a^{3/2}}\\Big(1 - \\frac{r}{2a}\\Big)\\,e^{-r/2a}', note: 'normalize: $\\int\\big(r^2 - \\tfrac{r^3}{a} + \\tfrac{r^4}{4a^2}\\big)e^{-r/a}\\dd r = 2a^3 - 6a^3 + 6a^3$', at: 1 },
            { tex: 'l = 1: \\quad v = c_0, \\qquad R_{21} = \\frac{1}{\\sqrt{24}\\,a^{3/2}}\\,\\frac{r}{a}\\,e^{-r/2a}', note: 'normalize: $\\int \\tfrac{r^4}{a^2}e^{-r/a}\\dd r = 24a^3$', at: 2 },
            { tex: 'R_{20}(2a) = 0', note: 'a radial node: a whole sphere where $\\psi$ vanishes', at: 3 }
          ]
        },
        say: [
          'For n equal to two and l equal to zero, the recursion gives c one equal to minus c zero, and then stops. So v is one minus r over two a.',
          'To normalize, square it, multiply by r squared, and integrate term by term. The total is two a cubed, which fixes the constant.',
          'For l equal to one, the series stops at once: R two one is r over a, times e to the minus r over two a, with constant one over root twenty-four.',
          'Notice that R two zero changes sign at r equal to two a, so it vanishes on a whole sphere: a radial node. R two one has none.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'Radial nodes: $n - l - 1$ of them',
          setup(g) {
            const P = [];
            [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 2]].forEach(([n, l]) => {
              const R = [0, 7, 16, 30][n], f = r => uH(n, l, r);
              let mx = 0; for (let i = 1; i <= 800; i++) mx = Math.max(mx, Math.abs(f(R * i / 800)));
              P.push({ n: n, l: l, R: R, mx: mx, nodes: zerosOf(f, 1e-6, R, 1600) });
            });
            g.state.P = P;
          },
          draw(g, s) {
            const c = g.c, names = 'spd';
            g.state.P.forEach((p, i) => {
              const x0 = 190 + p.l * 340, y0 = 182 + (p.n - 1) * 156, w = 300, h = 112;
              const F = g.frame(x0, y0, w, h, [0, p.R], [-1.18, 1.18]);
              const up = g.U.easeInOut((s.T - 0.35 * i) / 1.3);
              if (p.l === 0) g.tex('nn' + p.n, 'n = ' + p.n, 82, y0 + h / 2, { size: 22, anchor: 'w', color: c.fg2 });
              g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.axis, width: 1.5 });
              g.fn(F, r => uH(p.n, p.l, r) / p.mx, { color: c.purple, width: 2.5, upto: up, fill: true, fillAlpha: 0.16 });
              g.text(p.n + names[p.l], x0, y0 - 10, { font: 'heading', size: 24, color: c.fg });
              g.text('0', F.x, F.Y(0) + 22, { font: 'mono', size: 13, color: c.fg3, align: 'center' });
              g.text(p.R + 'a', F.x + F.w, F.Y(0) + 22, { font: 'mono', size: 13, color: c.fg3, align: 'center' });
              const k = p.n < 3 ? 1 : 2, a = g.alpha(s, k);
              if (a > 0) {
                p.nodes.forEach(r0 => g.dot(F.X(r0), F.Y(0), { r: 7, color: c.gold, alpha: a }));
                const nn = p.nodes.length;
                g.text(nn + (nn === 1 ? ' node' : ' nodes'), x0 + w, y0 - 10, { font: 'mono', size: 17, color: c.gold, align: 'right', alpha: a });
              }
            });
            g.tex('rule', 'n - l - 1 \\ \\text{radial nodes}', 870, 215, { size: 34, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('tot', 'a real orbital adds $l$ angular nodes: $n - 1$ in all', 870, 268, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) });
            g.md('cap', 'drawn: $u = rR_{nl}$, each scaled to the same height', 1030, 400, { size: 20, color: c.fg3, alpha: g.alpha(s, 0), width: 280 });
          }
        },
        say: [
          'Here are the first six radial functions, drawn as u, which is r times R, so their shapes are easy to compare.',
          'Count the radial nodes, marked in gold. One s has none. Two s has one, and two p has none.',
          'Three s has two, three p has one, and three d has none. The rule is n minus l minus one: the degree of the polynomial, whose roots are the nodes.',
          'A real orbital, like the ones chemists draw, adds l angular nodes from its spherical harmonic. That makes n minus one nodes in all, just like the n-th state of a one-dimensional well.'
        ]
      },
      {
        section: 'Where the electron is',
        show: {
          type: 'canvas', title: 'Probability per unit radius',
          setup(g) {
            if (typeof document === 'undefined' || !QM.u4) return;
            const N = 240, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
            const x = cv.getContext('2d'), id = x.createImageData(N, N), half = 4.5;
            for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
              const X = -half + 2 * half * (i + 0.5) / N, Y = half - 2 * half * (j + 0.5) / N, r = Math.hypot(X, Y);
              const col = QM.u4.rampRGB('dark', 0.06 + 0.94 * Math.exp(-r)), k = 4 * (j * N + i);
              id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255;
            }
            x.putImageData(id, 0, 0);
            g.state.img = cv;
          },
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const cx = 262, cy = 375, S = 40; // 40 px per Bohr radius
            const u = (s.T * 0.16) % 2, rr = 0.2 + 3.6 * g.U.easeInOut(u < 1 ? u : 2 - u), dr = 0.22;
            ctx.save(); ctx.globalAlpha = g.alpha(s, 0, 0.8);
            if (g.state.img) ctx.drawImage(g.state.img, cx - 4.5 * S, cy - 4.5 * S, 9 * S, 9 * S);
            ctx.restore();
            g.rect(cx - 4.5 * S, cy - 4.5 * S, 9 * S, 9 * S, { color: c.axis, width: 1, alpha: g.alpha(s, 0) });
            g.dot(cx, cy, { r: 4, color: c.fg, alpha: g.alpha(s, 0) });
            g.md('slice', 'density $|\\psi_{100}|^2$ in a slice, $9a$ across', cx, 590, { size: 21, color: c.fg2, alpha: g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              ctx.save(); ctx.globalAlpha = 0.45 * a1; ctx.fillStyle = c.gold;
              ctx.beginPath(); ctx.arc(cx, cy, (rr + dr) * S, 0, 2 * PI); ctx.arc(cx, cy, rr * S, 0, 2 * PI, true); ctx.fill(); ctx.restore();
              g.circle(cx, cy, (rr + dr) * S, { color: c.gold, width: 1.5, alpha: a1 });
              g.circle(cx, cy, rr * S, { color: c.gold, width: 1.5, alpha: a1 });
            }
            const F = g.frame(590, 200, 590, 340, [0, 4.5], [0, 1.15]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4], xlabel: 'r / a', font: 17 });
            const dens = r => Math.exp(-2 * r), shell = r => r * r / 24, prod = r => 4 * r * r * Math.exp(-2 * r) / 0.541341;
            const a0 = g.alpha(s, 0), a2 = g.alpha(s, 2);
            g.fn(F, dens, { color: c.sky, width: 2.5, alpha: a0 });
            g.fn(F, shell, { color: c.gold, width: 2.5, alpha: a1 });
            if (s.cue >= 2) g.fn(F, prod, { color: c.purple, width: 3.5, upto: g.U.easeInOut((s.T - s.cues[2]) / 1.4) });
            g.md('ld', 'density $|\\psi|^2$', F.X(0) - 10, F.Y(0.9), { size: 21, color: c.sky, anchor: 'e', alpha: a0 });
            g.md('ls', 'shell area $4\\pi r^2$', F.X(4.45), F.Y(0.95), { size: 22, color: c.gold, anchor: 'e', alpha: a1 });
            g.md('lp', 'their product, $r^2 R_{10}^2$', F.X(1.25), F.Y(1.09), { size: 22, color: c.purple, anchor: 'w', alpha: a2 });
            if (a1 > 0) {
              g.line(F.X(rr), F.y, F.X(rr), F.y + F.h, { color: c.fg3, width: 1.2, alpha: a1 });
              g.dot(F.X(rr), F.Y(dens(rr)), { r: 6, color: c.sky, alpha: a1 });
              g.dot(F.X(rr), F.Y(shell(rr)), { r: 6, color: c.gold, alpha: a1 });
              if (s.cue >= 2) g.dot(F.X(rr), F.Y(prod(rr)), { r: 7, color: c.purple, alpha: a2 });
            }
            const a3 = g.alpha(s, 3), a4 = g.alpha(s, 4);
            if (a3 > 0) { g.line(F.X(1), F.Y(0), F.X(1), F.Y(1.0), { color: c.gold, width: 2, alpha: a3 }); g.md('mp', 'most probable: $r = a$', F.X(1.4), 632, { size: 22, color: c.gold, anchor: 'e', alpha: a3 }); }
            if (a4 > 0) { g.line(F.X(1.5), F.Y(0), F.X(1.5), F.Y(0.82), { color: c.teal, width: 2, alpha: a4 }); g.md('av', 'average: $\\expval{r} = \\tfrac32 a$', F.X(1.75), 632, { size: 22, color: c.teal, anchor: 'w', alpha: a4 }); }
          }
        },
        say: [
          'Where is the electron likely to be? The brightness on the left shows the ground-state density, psi squared, in a slice through the atom. The blue curve is the same density against r: largest at the nucleus.',
          'But to ask how far away the electron is, add up the density over a thin shell at radius r. The gold curve is the shell’s area, four pi r squared, which grows as the shell moves out.'
        ],
        ask: { q: 'For the ground state, $|\\psi|^2$ is largest at the nucleus. At what distance $r$ is the electron most likely to be found?', choices: ['At $r = 0$, where the density is largest', 'At $r = a/2$', 'At $r = a$', 'At $r = 3a/2$'], answer: 2, explain: 'The probability per unit radius is $r^2R_{10}^2 \\propto r^2e^{-2r/a}$. It vanishes at $r = 0$, because a shell there has no volume, and its derivative $\\propto (2r - 2r^2/a)$ vanishes at $r = a$. The average distance is larger, $3a/2$, because the distribution has a long tail.' }
      },
      {
        say: [
          'The probability of finding the electron between r and r plus d r is their product: r squared, times R squared, times d r. That is the purple curve.',
          'It vanishes at the nucleus, where a shell has no volume, and it peaks at exactly one Bohr radius.',
          'The average distance is larger, one and a half Bohr radii, because the curve has a long tail on the outside.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The two distances, step by step', size: 'sm',
          lines: [
            { tex: 'P(r) = r^2R_{10}^2 = \\frac{4}{a^3}\\,r^2e^{-2r/a}', note: 'probability per unit radius', at: 0 },
            { tex: '\\dv{P}{r} = \\frac{4}{a^3}\\Big(2r - \\frac{2r^2}{a}\\Big)e^{-2r/a} = 0 \\quad\\Longrightarrow\\quad r = a', note: 'product rule; set to zero', at: 1 },
            { tex: '\\expval{r} = \\int_0^\\infty r\\,P(r)\\,\\dd r = \\frac{4}{a^3}\\int_0^\\infty r^3e^{-2r/a}\\,\\dd r = \\frac{4}{a^3}\\cdot 3!\\,\\Big(\\frac a2\\Big)^4 = \\frac32\\,a', box: true, note: '$k = 3$, $b = a/2$', at: 2 }
          ]
        },
        say: [
          'Here are both distances, worked out. P of r, the probability per unit radius, is four over a cubed, times r squared, times e to the minus two r over a.',
          'For the most probable distance, set the derivative to zero. The product rule gives a factor, two r minus two r squared over a, that vanishes at r equal to a.',
          'For the average, weight each r by P of r and integrate. With k equal to three and b equal to a over two, the result is three halves of a.',
          'In words: the most likely distance is one Bohr radius, but rarer, larger distances pull the average out to one and a half.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'plot', title: 'The states with $l = n - 1$ peak at $n^2 a$',
          x: [0, 30], y: [0, 0.62], xlabel: 'r / a', ylabel: 'r² R², per Bohr radius', xticks: [0, 1, 4, 9, 16, 25], yticks: false,
          frame: { x: 140, y: 175, w: 1000, h: 400 },
          curves: [
            { f: x => PRAD(1, 0, x), color: 'purple', at: 0, n: 900 },
            { f: x => PRAD(2, 1, x), color: 'teal', at: 0, n: 900 },
            { f: x => PRAD(3, 2, x), color: 'coral', at: 0, n: 900 },
            { f: x => PRAD(4, 3, x), color: 'sky', at: 0, n: 900 }
          ],
          points: [
            { f: () => [1, PRAD(1, 0, 1)], at: 1, color: 'purple', label: 'a', labelColor: 'purple' },
            { f: () => [4, PRAD(2, 1, 4)], at: 1, color: 'teal', label: '4a', labelColor: 'teal' },
            { f: () => [9, PRAD(3, 2, 9)], at: 1, color: 'coral', label: '9a', labelColor: 'coral' },
            { f: () => [16, PRAD(4, 3, 16)], at: 1, color: 'sky', label: '16a', labelColor: 'sky' }
          ],
          marks: [
            { tex: '\\mathrm{1s}', x: 2.0, y: 0.42, at: 0, color: 'purple', size: 28, anchor: 'w' },
            { tex: '\\mathrm{2p}', x: 6.2, y: 0.17, at: 0, color: 'teal', size: 28, anchor: 'w' },
            { tex: '\\mathrm{3d}', x: 12.4, y: 0.115, at: 0, color: 'coral', size: 28, anchor: 'w' },
            { tex: '\\mathrm{4f}', x: 21.5, y: 0.075, at: 0, color: 'sky', size: 28, anchor: 'w' },
            { text: 'relative to their size, the peaks get narrower as $n$ grows', x: 15, y: 0.5, at: 2, color: 'fg2', size: 23 }
          ]
        },
        say: [
          'For each level, the state with the largest l has no radial nodes and a single peak.',
          'The peaks fall at one, four, nine, and sixteen Bohr radii: n squared times a. The size of the atom grows like n squared.',
          'Relative to their size, the peaks also get narrower. A highly excited state is a thin shell, closer to a classical orbit.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The average distance in any state',
          lines: [
            { tex: '\\expval{r}_{nl} = \\frac{a}{2}\\,\\big[\\,3n^2 - l(l+1)\\,\\big]', box: true, at: 0 },
            { tex: '1s:\\ \\tfrac32\\,a, \\qquad 2s:\\ 6a, \\qquad 2p:\\ 5a', note: 'the second worked example checks both $n = 2$ values', at: 1 },
            { tex: '\\text{size} \\sim n^2 a, \\qquad \\text{slightly smaller for larger } l', color: 'gold', at: 2 }
          ]
        },
        say: [
          'For any state, integrals of the same kind give this formula for the average distance. A general proof needs properties of the Laguerre polynomials, so we state it and check it.',
          'It gives three halves of a for one s, as we found. For two s it gives six a, and for two p five a, which the second worked example confirms.',
          'In words: the size of the atom grows like n squared. At fixed n, more angular momentum keeps the electron slightly closer in, on average.'
        ]
      },
      {
        section: 'Orbitals',
        show: { type: 'sim', title: 'Slices through the atom', sim: 'hydrogen', config: { mode: 'orbital', n: 1, l: 0, m: 0, plane: 'xz' }, cues: { 1: { n: 2, l: 0, m: 0 }, 2: { n: 3, l: 0, m: 0 }, 3: { n: 2, l: 1, m: 0 }, 4: { n: 3, l: 2, m: 0 } } },
        say: [
          'Now the whole picture. On the left is the density in a slice through the nucleus; on the right, the radial probability, with the most probable radius in gold and the average in teal.',
          'Two s adds an outer shell, separated from the core by a spherical node: the dark ring.',
          'Three s has two spherical nodes. Most of its probability lies in the outer shell, beyond seven Bohr radii.',
          'Two p with m equal to zero has two lobes along the z axis, with a nodal plane between them.',
          'Three d with m equal to zero has lobes along z and a belt around the middle, separated by two nodal cones.'
        ]
      },
      {
        show: { type: 'sim', title: 'Complex states and real orbitals', sim: 'hydrogen', config: { mode: 'orbital', n: 2, l: 1, m: 1, real: false, plane: 'xy' }, cues: { 1: { real: true }, 2: { m: -1 } } },
        say: [
          'In the x y plane, two p with m equal to one is a ring around the z axis, because the size of e to the i m phi is always one.',
          'Chemistry pictures show lobes instead. Those are real combinations of the states with m equal to plus one and minus one. This one, two p x, points along x.',
          'Its partner, two p y, is the other combination and points along y. They all share one energy, so each is an equally good stationary state.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Real orbitals are superpositions', size: 'sm',
          lines: [
            { tex: 'Y_1^{\\pm1} = \\mp\\sqrt{\\tfrac{3}{8\\pi}}\\,\\sin\\theta\\;e^{\\pm i\\phi}', note: 'Lesson 4.3', at: 0 },
            { tex: '\\tfrac{1}{\\sqrt2}\\big(Y_1^{-1} - Y_1^{1}\\big) = \\sqrt{\\tfrac{3}{4\\pi}}\\,\\sin\\theta\\cos\\phi = \\sqrt{\\tfrac{3}{4\\pi}}\\;\\frac{x}{r}', note: '$e^{i\\phi} + e^{-i\\phi} = 2\\cos\\phi$', at: 1 },
            { tex: '2p_x = R_{21}\\,\\sqrt{\\tfrac{3}{4\\pi}}\\;\\frac{x}{r} = \\frac{x\\,e^{-r/2a}}{\\sqrt{32\\pi}\\;a^{5/2}}', box: true, at: 2 },
            { tex: '\\text{sharp: } E \\text{ and } L^2; \\qquad L_z = \\pm\\hbar, \\ \\text{each with probability } \\tfrac12', color: 'gold', at: 3 }
          ]
        },
        say: [
          'Here is where the lobes come from. The spherical harmonics with m equal to plus and minus one contain e to the plus or minus i phi.',
          'Take their difference and divide by root two. The exponentials add to two cosine phi, and sine theta cosine phi is just x over r.',
          'Multiply by R two one: two p x is x times e to the minus r over two a, times a constant, with lobes along x. Two p y and two p z work the same way.',
          'These real orbitals still have sharp energy and L squared. But two p x mixes m equal to plus and minus one equally, so a measurement of L z gives plus or minus h-bar, each half the time.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\psi_{nlm} = R_{nl}Y_l^m$, with $R_{nl} \\propto r^l e^{-r/na}$ times a polynomial of degree $n - l - 1$.',
            '$R_{nl}$ has $n - l - 1$ radial nodes; a real orbital adds $l$ angular nodes, $n - 1$ in all.',
            'The probability between $r$ and $r + \\dd r$ is $r^2R_{nl}^2\\,\\dd r$. For $1s$ it peaks at $a$, while $\\expval{r} = \\tfrac32 a$; in general $\\expval{r} = \\tfrac a2[3n^2 - l(l+1)]$.',
            'Orbital pictures are slices of $|\\psi|^2$: rings for the complex $m$ states, lobes for real combinations such as $2p_x$.'
          ]
        },
        say: [
          'To recap.',
          'Each radial function is r to the l, times a decaying exponential, times a polynomial of degree n minus l minus one.',
          'The roots of that polynomial are the radial nodes, and a real orbital adds l angular nodes, for n minus one in all.',
          'The probability per unit radius is r squared R squared. For the ground state it peaks at one Bohr radius, while the average is one and a half.',
          'And orbital pictures are slices of the density: rings for complex m states, lobes for real ones. Next, angular momentum by algebra alone.'
        ]
      }
    ],
    explore: [
      {
        sim: 'hydrogen', title: 'Hydrogen orbitals',
        config: { mode: 'orbital', n: 3, l: 1, m: 0, plane: 'xz' },
        intro: 'Stationary states $\\psi_{nlm}$ of hydrogen. The map on the left is $|\\psi|^2$ in a plane through the nucleus, brighter where it is larger. The plot on the right is the radial probability $r^2R_{nl}^2$, with the most probable radius in gold, $\\expval{r}$ in teal, and radial nodes as gray dots. Distances are in Bohr radii, $a = 0.0529$ nm.',
        tasks: [
          'Predict the number of radial nodes of $4s$, $4p$, $4d$, and $4f$ before you look. Then select each, count the gray dots, and check the **radial nodes** readout.',
          'Select $2p$, $3d$, and $4f$, the states with $l = n - 1$. Before each, predict the most probable radius from $n^2a$, then read it off. For which of them is $\\expval{r}$ closest to the most probable radius, relative to its size?',
          'Select $3s$, $3p$, and $3d$, which share one energy. Predict the order of their $\\expval{r}$ values from $\\tfrac a2[3n^2 - l(l+1)]$, then check the teal marks.',
          'Set $n = 3$, $l = 2$, $m = 1$ and switch the slice between the two planes, with **Real orbitals** off and then on. Which of the four pictures would look the same if you turned the atom about the $z$ axis?'
        ]
      }
    ],
    examples: [
      {
        title: 'The median distance in the ground state',
        prompt: 'In the ground state the most probable distance is $a$ and the average is $\\tfrac32 a$. Find the median: the distance $b$ for which $P(r < b) = \\tfrac12$.',
        steps: [
          '**Set up.** $P(r < b) = \\dfrac{4}{a^3}\\displaystyle\\int_0^b r^2e^{-2r/a}\\,\\dd r$. Substitute $x = 2r/a$, so $r^2\\,\\dd r = \\tfrac{a^3}{8}\\,x^2\\,\\dd x$: then $P(r < b) = \\tfrac12\\displaystyle\\int_0^X x^2e^{-x}\\,\\dd x$ with $X = 2b/a$.',
          '**Integrate by parts twice.** $\\displaystyle\\int x^2e^{-x}\\,\\dd x = -e^{-x}\\,(x^2 + 2x + 2)$, so $\\displaystyle\\int_0^X x^2e^{-x}\\,\\dd x = 2 - e^{-X}\\,(X^2 + 2X + 2)$.',
          '**The condition.** $P(r < b) = 1 - e^{-X}\\big(1 + X + \\tfrac12X^2\\big) = \\tfrac12$, so we need $g(X) \\equiv e^{-X}\\big(1 + X + \\tfrac12X^2\\big) = \\tfrac12$. No algebra solves this, so bisect.',
          '**Bracket the root.** $g(2) = 0.677$ and $g(3) = 0.423$, so the root lies between 2 and 3. Then $g(2.5) = 0.544$, so it lies between 2.5 and 3.',
          '**Narrow it.** $g(2.75) = 0.481$, $g(2.625) = 0.512$, $g(2.6875) = 0.497$, $g(2.656) = 0.504$, and $g(2.672) = 0.5005$. The root is $X = 2.674$.',
          '**Answer.** $b = aX/2 = 1.34\\,a$. The most probable distance ($a$), the median ($1.34a$), and the mean ($1.5a$) come in that order, as they do for any distribution with a long tail to the right.'
        ],
        takeaway: 'When an equation for a probability has no closed-form root, bracket it and halve the interval. Each halving gains about a third of a digit.'
      },
      {
        title: 'How far out are 2s and 2p on average?',
        prompt: 'The $2s$ and $2p$ states have the same energy, $-3.40$ eV. Compute $\\expval{r}$ for each directly from $R_{20}$ and $R_{21}$, and compare with $\\tfrac a2[3n^2 - l(l+1)]$.',
        steps: [
          '**The integral.** $\\expval{r} = \\displaystyle\\int_0^\\infty r\\,R^2\\,r^2\\,\\dd r = \\int_0^\\infty r^3R^2\\,\\dd r$. Every term will reduce to $\\displaystyle\\int_0^\\infty r^ke^{-r/a}\\,\\dd r = k!\\,a^{k+1}$.',
          '**2p.** $R_{21}^2 = \\dfrac{r^2}{24a^5}\\,e^{-r/a}$, so $\\expval{r} = \\dfrac{1}{24a^5}\\displaystyle\\int_0^\\infty r^5e^{-r/a}\\,\\dd r = \\dfrac{5!\\,a^6}{24a^5} = \\dfrac{120}{24}\\,a = 5a$.',
          '**2s: expand the square.** $R_{20}^2 = \\dfrac{1}{2a^3}\\Big(1 - \\dfrac{r}{a} + \\dfrac{r^2}{4a^2}\\Big)e^{-r/a}$, so $r^3R_{20}^2 = \\dfrac{1}{2a^3}\\Big(r^3 - \\dfrac{r^4}{a} + \\dfrac{r^5}{4a^2}\\Big)e^{-r/a}$.',
          '**2s: integrate term by term.** $\\expval{r} = \\dfrac{1}{2a^3}\\Big(6a^4 - \\dfrac{24a^5}{a} + \\dfrac{120a^6}{4a^2}\\Big) = \\dfrac{a}{2}\\,(6 - 24 + 30) = 6a$.',
          '**Compare.** The formula gives $\\tfrac a2[12 - 0] = 6a$ for $2s$ and $\\tfrac a2[12 - 2] = 5a$ for $2p$. Both agree.',
          '**Interpret.** The $2s$ electron is farther out on average, yet it also has a small inner lobe, inside its node at $2a$, that reaches the nucleus. The $2p$ electron starts like $r^1$ and almost never gets that close. In atoms with several electrons, this difference separates the $2s$ and $2p$ energies (Unit 5).'
        ],
        takeaway: 'Expand $R^2$, then apply $\\int_0^\\infty r^ke^{-r/b}\\,\\dd r = k!\\,b^{k+1}$ term by term. That one formula computes every average in hydrogen.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Size of an orbital',
        prompt: 'The $4f$ states have $n = 4$ and $l = 3 = n - 1$. Find their most probable distance from the nucleus, in nm. Use $a = 0.0529$ nm.',
        answer: 0.8464, units: 'nm',
        hints: ['For $l = n - 1$ the radial probability peaks at $n^2a$.'],
        solution: 'With $l = n - 1$, $R_{43} \\propto r^3e^{-r/4a}$ and $r^2R^2 \\propto r^8e^{-r/2a}$. Its derivative vanishes where $8/r = 1/2a$, at $r = 16a = 16\\times0.0529$ nm $= 0.846$ nm, sixteen times the most probable distance of the ground state.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Counting nodes',
        prompt: 'How many radial nodes does $R_{52}$, the radial function of a $5d$ state, have?',
        choices: ['1', '2', '3', '4'],
        answer: 1,
        why: ['That would be $n - l - 1$ with $n = 4$.', 'Right: $n - l - 1 = 5 - 2 - 1 = 2$.', 'That is the count for $5p$, with $l = 1$.', 'That is the count for $5s$, with $l = 0$.'],
        hints: ['$d$ means $l = 2$.'],
        solution: '$n - l - 1 = 5 - 2 - 1 = 2$: the polynomial $v$ has degree 2 and two positive roots. A real $5d$ orbital also has $l = 2$ angular nodal surfaces, for $n - 1 = 4$ nodes in all.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Average distance',
        prompt: 'Find $\\expval{r}$ for a $3p$ state of hydrogen, in units of $a$.',
        answer: 12.5,
        hints: ['$\\expval{r} = \\tfrac a2\\,[3n^2 - l(l+1)]$ with $n = 3$ and $l = 1$.'],
        solution: '$\\expval{r} = \\tfrac a2\\,(27 - 2) = 12.5\\,a$. For comparison, $3s$ gives $13.5a$ and $3d$ gives $10.5a$: all three share one energy but differ in average size.'
      },
      {
        id: 'p4', level: 1, type: 'multi', tag: 'The orbital $2p_x$',
        prompt: 'Select every true statement about the real orbital $2p_x \\propto x\\,e^{-r/2a}$.',
        choices: ['It is an equal superposition of the states with $m = 1$ and $m = -1$', 'It has a definite value of $L_z$', 'Its density is unchanged by rotations about the $z$ axis', 'It has the same energy as $2s$', 'The plane $x = 0$ is a nodal plane'],
        answer: [0, 3, 4],
        hints: ['Rotating about $z$ turns $x$ into a mix of $x$ and $y$.', 'In hydrogen, the energy depends on $n$ alone.'],
        solution: 'True: the first, since $2p_x = \\tfrac{1}{\\sqrt2}(\\psi_{21,-1} - \\psi_{211})$; the fourth, since every $n = 2$ state has $E_2 = -3.40$ eV; the fifth, since $x = 0$ there. False: the second, because a measurement of $L_z$ gives $+\\hbar$ or $-\\hbar$, each with probability $\\tfrac12$; the third, because turning about $z$ moves the lobes, unlike the ring of the $m = 1$ state.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Inside the peak',
        prompt: 'The $2p$ radial probability peaks at $r = 4a$. What is the probability that a $2p$ electron is found inside $r = 4a$? Enter a number between 0 and 1.',
        answer: 0.3712, tol: 0.01,
        hints: ['With $x = r/a$: $r^2R_{21}^2\\,\\dd r = \\tfrac{1}{24}\\,x^4e^{-x}\\,\\dd x$.', 'Repeated integration by parts gives $\\displaystyle\\int_0^X x^4e^{-x}\\,\\dd x = 24\\Big[1 - e^{-X}\\Big(1 + X + \\tfrac{X^2}{2} + \\tfrac{X^3}{6} + \\tfrac{X^4}{24}\\Big)\\Big]$.'],
        solution: '$P = \\tfrac{1}{24}\\displaystyle\\int_0^4 x^4e^{-x}\\,\\dd x = 1 - e^{-4}\\big(1 + 4 + 8 + \\tfrac{32}{3} + \\tfrac{32}{3}\\big) = 1 - 34.33\\,e^{-4} = 1 - 0.629 = 0.371$. Less than half: the distribution is skewed, with more probability beyond its peak than before it.'
      },
      {
        id: 'p6', level: 2, type: 'expr', tag: 'Where the node sits',
        prompt: 'The states with $l = n - 2$ (such as $2s$, $3p$, and $4d$) have exactly one radial node. Use the recursion of Lesson 4.6, with $\\rho_0 = 2n$ and $\\rho = r/na$, to find the radius of that node in terms of $n$ and $a$. Enter it using `n` and `a`.',
        answer: 'n*(n-1)*a', vars: { n: [2, 9], a: [0.5, 2] }, placeholder: 'a*...',
        hints: ['With $l = n - 2$, the recursion at $j = 0$ gives $c_1 = \\dfrac{2(l + 1) - 2n}{2l + 2}\\,c_0 = \\dfrac{2(n - 1) - 2n}{2(n - 1)}\\,c_0$.', 'So $v = c_0\\big(1 - \\tfrac{\\rho}{n - 1}\\big)$. Where does it vanish, and which $r$ is that?'],
        solution: 'With $l = n - 2$: $c_1 = \\dfrac{2(n-1) - 2n}{2(n-1)}\\,c_0 = -\\dfrac{c_0}{n - 1}$. At $j = 1$ the top is $2(1 + l + 1) - 2n = 2n - 2n = 0$, so the series stops and $v = c_0\\big(1 - \\tfrac{\\rho}{n-1}\\big)$. It vanishes at $\\rho = n - 1$, which is $r = na\\,\\rho = n(n - 1)\\,a$. Checks: the $2s$ node is at $2a$, as in the lecture; the $3p$ node is at $6a$, and the $4d$ node at $12a$. Like the size of the atom, the node moves out roughly as $n^2$.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Peak of a lobe',
        prompt: 'Along the positive $x$ axis ($y = z = 0$), at what distance from the nucleus is the density $|2p_x|^2$ largest? Use $2p_x \\propto x\\,e^{-r/2a}$, and give the distance in units of $a$.',
        answer: 2,
        hints: ['On the positive $x$ axis $r = x$, so the density is proportional to $x^2e^{-x/a}$.', 'Set the derivative to zero: $\\big(2x - \\tfrac{x^2}{a}\\big)e^{-x/a} = 0$.'],
        solution: 'On the positive $x$ axis $r = x$, so $|2p_x|^2 \\propto x^2e^{-x/a}$. Its derivative, $\\big(2x - \\tfrac{x^2}{a}\\big)e^{-x/a}$, vanishes at $x = 0$, on the nodal plane, and at $x = 2a$, the maximum. So each lobe is densest $2a$ from the nucleus, yet the radial probability $r^2R_{21}^2 \\propto r^4e^{-r/a}$ peaks at $4a$. The shell area $4\\pi r^2$ pushes the most probable distance outward, just as it moved the $1s$ peak from the nucleus out to $a$.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Near the axis',
        prompt: 'For the state $2p_z = \\psi_{210}$, the angular probability density is $|Y_1^0|^2 = \\tfrac{3}{4\\pi}\\cos^2\\theta$. What is the probability that the electron is found within $30^\\circ$ of the $z$ axis, on either side of the nucleus? Enter a number between 0 and 1.',
        answer: 0.3505, tol: 0.01,
        hints: ['Integrate over solid angle, $\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$: the radial part integrates to 1 by itself.', 'The upper cone is $0 \\le \\theta \\le 30^\\circ$; the lower cone, $150^\\circ \\le \\theta \\le 180^\\circ$, gives the same amount.'],
        solution: 'Upper cone: $\\displaystyle\\int_0^{2\\pi}\\!\\!\\int_0^{\\pi/6}\\tfrac{3}{4\\pi}\\cos^2\\theta\\,\\sin\\theta\\,\\dd\\theta\\,\\dd\\phi = \\tfrac32\\Big[-\\tfrac{\\cos^3\\theta}{3}\\Big]_0^{\\pi/6} = \\tfrac12\\big(1 - \\cos^3 30^\\circ\\big) = \\tfrac12(1 - 0.6495) = 0.175$. With the lower cone, $P = 0.350$. The two cones fill only $1 - \\cos 30^\\circ = 13\\%$ of all directions, yet hold 35% of the probability: that is what the lobes along $z$ mean.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'A d orbital with four lobes',
        prompt: 'With $Y_2^{\\pm2} = \\sqrt{\\tfrac{15}{32\\pi}}\\,\\sin^2\\theta\\;e^{\\pm2i\\phi}$, show that $\\tfrac{1}{\\sqrt2}\\big(Y_2^{2} + Y_2^{-2}\\big)$ is a constant times $(x^2 - y^2)/r^2$, find the constant, and check that the combination is normalized. Where are its nodal surfaces, and how does their number fit the node count of a $3d$ orbital?',
        hints: ['$e^{2i\\phi} + e^{-2i\\phi} = 2\\cos 2\\phi$, and $\\cos 2\\phi = \\cos^2\\phi - \\sin^2\\phi$.', 'With $x = r\\sin\\theta\\cos\\phi$ and $y = r\\sin\\theta\\sin\\phi$, $\\sin^2\\theta\\cos2\\phi = (x^2 - y^2)/r^2$. For the normalization you need $\\int_0^\\pi\\sin^5\\theta\\,\\dd\\theta = \\tfrac{16}{15}$ and $\\int_0^{2\\pi}\\cos^2 2\\phi\\,\\dd\\phi = \\pi$.'],
        solution: '$Y_2^2 + Y_2^{-2} = \\sqrt{\\tfrac{15}{32\\pi}}\\,\\sin^2\\theta\\,\\big(e^{2i\\phi} + e^{-2i\\phi}\\big) = 2\\sqrt{\\tfrac{15}{32\\pi}}\\,\\sin^2\\theta\\cos2\\phi$, and dividing by $\\sqrt2$ gives $\\sqrt{\\tfrac{15}{16\\pi}}\\,\\sin^2\\theta\\cos2\\phi$. Since $\\sin^2\\theta\\cos2\\phi = \\sin^2\\theta\\,(\\cos^2\\phi - \\sin^2\\phi) = (x^2 - y^2)/r^2$, the combination is $\\sqrt{\\tfrac{15}{16\\pi}}\\;\\dfrac{x^2 - y^2}{r^2}$. Normalization: $\\dfrac{15}{16\\pi}\\displaystyle\\int_0^\\pi\\sin^4\\theta\\,\\sin\\theta\\,\\dd\\theta\\int_0^{2\\pi}\\cos^22\\phi\\,\\dd\\phi = \\dfrac{15}{16\\pi}\\cdot\\dfrac{16}{15}\\cdot\\pi = 1$. (It also follows at once: $Y_2^2$ and $Y_2^{-2}$ are orthonormal, so their sum divided by $\\sqrt2$ has length 1.) The function vanishes where $x^2 = y^2$, on the two planes $x = y$ and $x = -y$, which both contain the $z$ axis; between them sit four lobes, along $\\pm x$ and $\\pm y$. Two angular nodal planes match $l = 2$. A $3d$ orbital has $n - l - 1 = 0$ radial nodes, so it has $n - 1 = 2$ nodes in all, as the lecture predicts. Chemists call this orbital $3d_{x^2 - y^2}$.'
      }
    ],
    keyIdeas: [
      'Hydrogen stationary states are $\\psi_{nlm} = R_{nl}(r)\\,Y_l^m(\\theta,\\phi)$, where $R_{nl}$ is $r^l e^{-r/na}$ times an associated Laguerre polynomial of degree $n - l - 1$; for example $R_{10} = 2a^{-3/2}e^{-r/a}$.',
      'The radial function has $n - l - 1$ nodes, and a real orbital adds $l$ angular nodal surfaces, for $n - 1$ in all.',
      'The probability of finding the electron between $r$ and $r + \\dd r$ is $r^2R_{nl}^2\\,\\dd r$. The $1s$ density is largest at the nucleus, yet the most probable distance is $a$, because shells near the center have little volume.',
      'Averages follow from $\\int_0^\\infty r^ke^{-r/b}\\,\\dd r = k!\\,b^{k+1}$: $\\expval{r} = \\tfrac a2[3n^2 - l(l+1)]$, so the atom grows like $n^2$.',
      'Complex $m$ states have densities symmetric about $z$; real orbitals such as $2p_x \\propto x\\,e^{-r/2a}$ are superpositions of $\\pm m$ with the same energy but no definite $L_z$.'
    ],
    equations: [
      { label: 'Ground state', tex: '\\psi_{100} = \\frac{1}{\\sqrt{\\pi a^3}}\\,e^{-r/a}' },
      { label: 'Radial probability', tex: 'P(r)\\,\\dd r = r^2\\,R_{nl}(r)^2\\,\\dd r' },
      { label: 'The hydrogen integral', tex: '\\int_0^\\infty r^k e^{-r/b}\\,\\dd r = k!\\,b^{k+1}' },
      { label: 'Mean radius', tex: '\\expval{r} = \\frac{a}{2}\\big[3n^2 - l(l+1)\\big]' },
      { label: 'Nodes of a real orbital', tex: 'n - l - 1 \\ \\text{radial}, \\quad l \\ \\text{angular}' }
    ],
    terms: [
      { term: 'Radial function', def: '$R_{nl}(r) = u(r)/r$, the part of $\\psi_{nlm}$ that depends on distance; normalized by $\\int_0^\\infty R_{nl}^2r^2\\,\\dd r = 1$.' },
      { term: 'Associated Laguerre polynomial', def: 'The polynomial of degree $n - l - 1$ in the hydrogen radial function; its roots are the radial nodes.' },
      { term: 'Radial node', def: 'A sphere on which the wave function vanishes. $R_{nl}$ has $n - l - 1$ of them.' },
      { term: 'Radial probability density', def: 'The probability per unit radius, $r^2R_{nl}^2$: the density summed over a thin spherical shell.' },
      { term: 'Most probable radius', def: 'Where the radial probability peaks: $a$ for $1s$, and $n^2a$ for the states with $l = n - 1$.' },
      { term: 'Real orbital', def: 'A real combination of the $+m$ and $-m$ states, such as $2p_x$, with lobes along fixed directions and no definite $L_z$.' }
    ],
    further: ['The averages $\\expval{r^k}$ for every state of hydrogen are tabulated in H. A. Bethe and E. E. Salpeter, *Quantum Mechanics of One- and Two-Electron Atoms*. Two of them, $\\expval{1/r} = 1/(n^2a)$ and $\\expval{1/r^2} = 1/\\big[(l + \\tfrac12)\\,n^3a^2\\big]$, return in Lesson 6.5.', 'Lesson 4.9 turns to angular momentum itself, using only commutators.']
  });

  // =====================================================================================
  // 4.9  Angular momentum: commutators and ladders
  // =====================================================================================
  // orthographic view from (0.55, −1, 0.5), the same camera as the q4bRotations sim
  const VIEW = (() => {
    const d = [0.55, -1, 0.5], L = Math.hypot(d[0], d[1], d[2]), D = d.map(v => v / L);
    const rl = Math.hypot(D[0], D[1]), R = [-D[1] / rl, D[0] / rl, 0];
    const Uv = [D[1] * R[2] - D[2] * R[1], D[2] * R[0] - D[0] * R[2], D[0] * R[1] - D[1] * R[0]];
    return { d: D, r: R, u: Uv };
  })();
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm3 = a => { const n = Math.hypot(a[0], a[1], a[2]); return a.map(v => v / n); };
  QM.lesson({
    id: 'q4l9',
    title: 'Angular momentum: commutators and ladders',
    hook: 'The components of angular momentum do not commute, and ladder operators step m up and down.',
    objectives: [
      'Write $L_x$, $L_y$, $L_z$ as operators and derive $\\comm{L_x}{L_y} = i\\hbar L_z$ and its cyclic partners from $\\comm{x}{p_x} = i\\hbar$.',
      'Show that $L^2$ commutes with every component, and explain why $L^2$ and $L_z$ can be sharp together while $L_x$ and $L_y$ cannot.',
      'Define $L_\\pm = L_x \\pm iL_y$, derive $\\comm{L_z}{L_\\pm} = \\pm\\hbar L_\\pm$, and show that $L_\\pm$ change $m$ by $\\pm1$ without changing $L^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.9', title: 'Angular momentum: commutators and ladders', sub: 'Why two components cannot both be sharp, and the operators that step m up and down', size: 96 },
        say: [
          'In Lessons 4.2 and 4.3, the quantum numbers l and m came out of differential equations on the sphere.',
          'In this lesson and the next we start over with algebra alone: the commutators of angular momentum, and two operators that step m up and down a ladder, as the oscillator’s did in Lesson 2.9.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Angular momentum as $\\vb r \\times \\vb p$, one component at a time', 'The commutator of $L_x$ with $L_y$, computed slowly', 'What can be sharp together: $L^2$ and one component', 'The ladder operators $L_+$ and $L_-$', 'What the ladder operators do to the eigenvalues'] },
        say: [
          'Here is the plan.',
          'We write each component of angular momentum as an operator.',
          'We compute the commutator of L x with L y, one term at a time.',
          'That tells us which quantities can be sharp at the same time.',
          'Then we build two new operators, L plus and L minus.',
          'And we show that they raise and lower m by exactly one.'
        ],
        hold: 1
      },
      {
        section: 'The components',
        show: {
          type: 'canvas', title: 'Angular momentum, $\\vb L = \\vb r \\times \\vb p$',
          draw(g, s) {
            const c = g.c;
            const cx = 300, cy = 420, S = 120;
            const pr = v => [cx + S * dot3(v, VIEW.r), cy - S * dot3(v, VIEW.u)];
            const nrm = norm3([0.35, -0.3, 1]), e1 = norm3(cross3(nrm, [0, 0, 1]).map((v, i) => v + [1, 0, 0][i] * 1e-9)), e2 = cross3(nrm, e1);
            const R0 = 1.55, a0 = g.alpha(s, 0);
            // fixed axes
            [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']].forEach(ax => {
              const p0 = pr([-1.9 * ax[0], -1.9 * ax[1], -1.9 * ax[2]]), p1 = pr([1.9 * ax[0], 1.9 * ax[1], 1.9 * ax[2]]), q = pr([2.08 * ax[0], 2.08 * ax[1], 2.08 * ax[2]]);
              g.arrow(p0[0], p0[1], p1[0], p1[1], { color: c.fg3, width: 1.4, head: 9, alpha: 0.7 * a0 });
              g.text(ax[3], q[0], q[1], { font: 'mono', size: 18, color: c.fg3, align: 'center', alpha: a0 });
            });
            // the orbit
            const pts = [];
            for (let k = 0; k <= 120; k++) { const t = 2 * PI * k / 120; pts.push(pr([R0 * (Math.cos(t) * e1[0] + Math.sin(t) * e2[0]), R0 * (Math.cos(t) * e1[1] + Math.sin(t) * e2[1]), R0 * (Math.cos(t) * e1[2] + Math.sin(t) * e2[2])])); }
            g.poly(pts, { color: c.grid, width: 2, alpha: a0, close: true });
            const t = 0.55 * s.T + 0.8;
            const rv = [0, 1, 2].map(i => R0 * (Math.cos(t) * e1[i] + Math.sin(t) * e2[i]));
            const pv = [0, 1, 2].map(i => 0.75 * (-Math.sin(t) * e1[i] + Math.cos(t) * e2[i]));
            const O = pr([0, 0, 0]), P1 = pr(rv), P2 = pr(rv.map((v, i) => v + pv[i])), Lt = pr(nrm.map(v => 1.5 * v));
            g.arrow(O[0], O[1], Lt[0], Lt[1], { color: c.purple, width: 4.5, head: 16, alpha: a0 });
            g.arrow(O[0], O[1], P1[0], P1[1], { color: c.teal, width: 3, head: 12, alpha: a0 });
            g.arrow(P1[0], P1[1], P2[0], P2[1], { color: c.coral, width: 3, head: 12, alpha: a0 });
            g.dot(P1[0], P1[1], { r: 8, color: c.fg, alpha: a0 });
            g.dot(O[0], O[1], { r: 4, color: c.fg2, alpha: a0 });
            g.tex('Lb', '\\vb L', Lt[0] + 16, Lt[1] - 6, { size: 28, color: c.purple, anchor: 'w', alpha: a0 });
            g.tex('rb', '\\vb r', (O[0] + P1[0]) / 2 + 8, (O[1] + P1[1]) / 2 + 20, { size: 26, color: c.teal, alpha: a0 });
            g.tex('pb', '\\vb p', P2[0] + 14, P2[1], { size: 26, color: c.coral, anchor: 'w', alpha: a0 });
            // the components and the operators
            g.tex('c1', 'L_x = y\\,p_z - z\\,p_y', 880, 205, { size: 30, alpha: g.alpha(s, 1) });
            g.tex('c2', 'L_y = z\\,p_x - x\\,p_z', 880, 260, { size: 30, alpha: g.alpha(s, 1) });
            g.tex('c3', 'L_z = x\\,p_y - y\\,p_x', 880, 315, { size: 30, alpha: g.alpha(s, 1) });
            g.md('c4', 'cycle $x \\to y \\to z \\to x$ to get each from the last', 880, 365, { size: 20, color: c.fg2, alpha: g.alpha(s, 1) });
            g.tex('c5', '\\displaystyle p_x = -i\\hbar\\,\\pdv{}{x}, \\quad p_y = -i\\hbar\\,\\pdv{}{y}, \\quad p_z = -i\\hbar\\,\\pdv{}{z}', 880, 450, { size: 26, color: c.fg, alpha: g.alpha(s, 2) });
            g.md('c6', 'operators from here on; we drop the hats', 880, 500, { size: 20, color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('c7', '\\displaystyle L_z = -i\\hbar\\,\\pdv{}{\\phi}', 880, 590, { size: 30, color: c.gold, alpha: g.alpha(s, 3) });
            g.md('c8', 'Lesson 4.2', 880, 640, { size: 18, color: c.fg3, alpha: g.alpha(s, 3) });
          }
        },
        say: [
          'Classically, angular momentum is the cross product of position and momentum: L equals r cross p. It points perpendicular to the plane of the motion, as the purple arrow shows.',
          'Written out, each component pairs two coordinates with two momenta. L x is y p z minus z p y, and the others follow by cycling x to y to z.',
          'In quantum mechanics every x and p here is an operator, with p x equal to minus i h-bar times the partial derivative with respect to x. From now on we drop the hats.',
          'Lesson 4.2 already met one of them: L z is minus i h-bar times the derivative with respect to phi, the angle around the z axis.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The rules we need', size: 'sm',
          lines: [
            { tex: '\\comm{A}{B} \\equiv AB - BA', note: 'Lesson M5.5', at: 0 },
            { tex: '\\comm{x}{p_x} = \\comm{y}{p_y} = \\comm{z}{p_z} = i\\hbar', note: 'Lesson 2.8: each coordinate with its own momentum', at: 1 },
            { tex: '\\comm{x}{p_y} = \\comm{x}{y} = \\comm{p_x}{p_y} = 0, \\ \\text{and so on}', note: 'every other pair commutes', at: 2 },
            { tex: '\\comm{AB}{C} = ABC - CAB = (ABC - ACB) + (ACB - CAB)', note: 'add and subtract $ACB$', at: 3 },
            { tex: '\\comm{AB}{C} = A\\comm{B}{C} + \\comm{A}{C}B', box: true, note: 'the product rule', at: 3 },
            { tex: '\\comm{A}{B + C} = \\comm{A}{B} + \\comm{A}{C}, \\qquad \\comm{B}{A} = -\\comm{A}{B}', note: 'straight from the definition', at: 4 }
          ]
        },
        say: [
          'Everything in this lesson follows from a few rules. Recall from Lesson M5.5 that the commutator of A and B is A B minus B A.',
          'Each coordinate fails to commute with its own momentum: x p x minus p x x is i h-bar, as Lesson 2.8 showed, and the same holds for y and for z.',
          'Every other pair commutes, because a derivative in one direction ignores the other coordinates.',
          'One more tool, a product rule: for A B with C, add and subtract A C B. The result is A times the commutator of B and C, plus the commutator of A and C, times B.',
          'And commutators split over sums, and change sign when you swap the order.'
        ]
      },
      {
        section: 'The key commutator',
        show: {
          type: 'eq', title: 'The commutator of $L_x$ with $L_y$', size: 'sm',
          lines: [
            { tex: '\\comm{L_x}{L_y} = \\comm{\\,y p_z - z p_y\\,}{\\,z p_x - x p_z\\,}', at: 0 },
            { tex: '= \\comm{y p_z}{z p_x} - \\comm{y p_z}{x p_z} - \\comm{z p_y}{z p_x} + \\comm{z p_y}{x p_z}', note: 'split over the sums', at: 1 },
            { tex: '\\comm{y p_z}{x p_z} = 0, \\qquad \\comm{z p_y}{z p_x} = 0', note: 'no coordinate meets its own momentum', at: 2 }
          ]
        },
        say: [
          'Now the main computation: the commutator of L x with L y. Write both components out.',
          'Commutators split over sums, so this becomes four commutators, each between one product and another.',
          'Two of them vanish at once. In the commutator of y p z with x p z, no coordinate meets its own momentum, so everything in it commutes. The same holds for z p y with z p x.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The two terms that survive', size: 'sm',
          lines: [
            { tex: '\\comm{y p_z}{z p_x} = y p_z\\,z p_x - z p_x\\,y p_z = y p_x\\,(p_z z - z p_z) = -i\\hbar\\,y p_x', note: 'reorder what commutes', at: 0 },
            { tex: '\\comm{z p_y}{x p_z} = z p_y\\,x p_z - x p_z\\,z p_y = x p_y\\,(z p_z - p_z z) = i\\hbar\\,x p_y', at: 1 },
            { tex: '\\comm{L_x}{L_y} = i\\hbar\\,(x p_y - y p_x) = i\\hbar\\,L_z', box: true, at: 2 },
            { tex: '\\comm{L_y}{L_z} = i\\hbar\\,L_x, \\qquad \\comm{L_z}{L_x} = i\\hbar\\,L_y', note: 'cycle $x \\to y \\to z \\to x$', at: 3 }
          ]
        },
        say: [
          'In the first survivor, y and p x commute with z, with p z, and with each other, so they move to the front. What is left is p z z minus z p z, which is minus i h-bar.',
          'The second works the same way, with z p z minus p z z, which is plus i h-bar. It gives i h-bar x p y.',
          'Add them, and the bracket, x p y minus y p x, is exactly L z. So the commutator of L x with L y is i h-bar L z.',
          'Relabeling x as y, y as z, and z as x changes none of the rules we used, so the same steps give the other two relations.'
        ],
        hold: 1,
        ask: { q: 'Using these relations, what is $\\comm{L_y}{L_x}$?', choices: ['$i\\hbar L_z$', '$-i\\hbar L_z$', '$i\\hbar L_x$', '$0$'], answer: 1, explain: 'Swapping the order of a commutator flips its sign: $\\comm{L_y}{L_x} = -\\comm{L_x}{L_y} = -i\\hbar L_z$. The cyclic pattern runs $x \\to y \\to z$; going against it costs a minus sign.' }
      },
      {
        show: { type: 'sim', title: 'Turning in two orders', sim: 'q4bRotations', config: { angle: 90, pair: 'xy' }, cues: { 1: { playLeft: 1 }, 2: { playRight: 2 }, 3: { angle: 20, play: 3 } }, rect: { x: 40, y: 130, w: 1200, h: 545 } },
        say: [
          'There is a picture behind this result. Angular momentum is tied to turning: L z, for example, measures how a wave function changes as you turn it about the z axis.',
          'Take a book and give it a quarter turn about x, then a quarter turn about y. On the left, it ends up like this.',
          'Now make the same two turns in the other order, about y first. On the right, it ends up differently. The order matters.',
          'For small turns, the two orders differ by a much smaller turn about an axis close to z: the commutator of L x with L y, equal to i h-bar L z, as a picture.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Each component commutes with $L^2$', size: 'sm',
          lines: [
            { tex: 'L^2 = L_x^2 + L_y^2 + L_z^2', note: 'the squared length', at: 0 },
            { tex: '\\comm{L^2}{L_z} = \\comm{L_x^2}{L_z} + \\comm{L_y^2}{L_z} + \\comm{L_z^2}{L_z}', note: 'the last term is zero', at: 1 },
            { tex: '\\comm{L_x^2}{L_z} = L_x\\comm{L_x}{L_z} + \\comm{L_x}{L_z}L_x = -i\\hbar\\,(L_xL_y + L_yL_x)', note: '$\\comm{L_x}{L_z} = -i\\hbar L_y$', at: 2 },
            { tex: '\\comm{L_y^2}{L_z} = L_y\\comm{L_y}{L_z} + \\comm{L_y}{L_z}L_y = +i\\hbar\\,(L_yL_x + L_xL_y)', note: '$\\comm{L_y}{L_z} = i\\hbar L_x$', at: 3 },
            { tex: '\\comm{L^2}{L_z} = 0', box: true, note: 'and likewise $\\comm{L^2}{L_x} = \\comm{L^2}{L_y} = 0$', at: 4 }
          ]
        },
        say: [
          'Next, the squared length of the angular momentum: L squared, the sum of the three squared components.',
          'Does it commute with L z? Split the commutator over the sum. The last piece, L z squared with L z, is zero.',
          'For L x squared, use the product rule, with the commutator of L x and L z equal to minus i h-bar L y. That gives minus i h-bar, times L x L y plus L y L x.',
          'For L y squared, the same steps give the same sum, with a plus sign.',
          'The two cancel, so L squared commutes with L z, and by the same steps with L x and L y too.'
        ]
      },
      {
        section: 'What can be sharp',
        show: {
          type: 'eq', title: 'What can be sharp together', size: 'sm',
          lines: [
            { tex: '\\sigma_{L_x}\\,\\sigma_{L_y} \\;\\ge\\; \\tfrac12\\,\\big|\\expval{\\comm{L_x}{L_y}}\\big| = \\frac{\\hbar}{2}\\,\\big|\\expval{L_z}\\big|', note: 'Lesson 3.8; $\\sigma$: standard deviation', at: 0 },
            { tex: '\\comm{L^2}{L_z} = 0', note: 'they share a complete set of eigenstates (Lesson 3.12)', at: 1 },
            { tex: 'L^2\\ket{\\lambda\\,m} = \\lambda\\,\\hbar^2\\ket{\\lambda\\,m}, \\qquad L_z\\ket{\\lambda\\,m} = m\\,\\hbar\\ket{\\lambda\\,m}', box: true, note: 'no assumptions yet about $\\lambda$ or $m$', at: 2 }
          ]
        },
        say: [
          'What does this mean for measurements? By the uncertainty relation of Lesson 3.8, L x and L y cannot both be sharp in any state with a nonzero average of L z.',
          'But L squared commutes with every component. So, as Lesson 3.12 showed, L squared and one component, by custom L z, can be sharp together.',
          'Label their common eigenstates by two numbers: L squared gives lambda h-bar squared, and L z gives m h-bar. We assume nothing about lambda or m, not even that they are whole numbers.',
          'In words: you can know the length of the angular momentum and its z component, but not its x and y components as well.'
        ],
        ask: { q: 'Which pair of observables has a complete set of common eigenstates?', choices: ['$L_x$ and $L_y$', '$L^2$ and $L_x$', '$L_z$ and $L_x$', '$L_y$ and $L_z$'], answer: 1, explain: 'Only $L^2$ commutes with a component. Nothing singles out the $z$ axis: $L^2$ pairs with any one component, and choosing $L_z$ is a convention. Any two different components fail to commute.' }
      },
      {
        section: 'Ladder operators',
        show: {
          type: 'eq', title: 'Two new operators', size: 'sm',
          lines: [
            { tex: 'L_\\pm \\equiv L_x \\pm i\\,L_y', note: 'like $a_\\pm$ for the oscillator (Lesson 2.9)', at: 0 },
            { tex: '(L_+)^\\dagger = L_x - i\\,L_y = L_-', note: '$L_x$, $L_y$ are observables, so Hermitian (Lesson 3.4); the adjoint flips $i$', at: 1 },
            { tex: '\\comm{L_z}{L_\\pm} = \\comm{L_z}{L_x} \\pm i\\comm{L_z}{L_y} = i\\hbar L_y \\pm i\\,(-i\\hbar L_x) = \\pm\\hbar\\,(L_x \\pm iL_y)', at: 2 },
            { tex: '\\comm{L_z}{L_\\pm} = \\pm\\hbar\\,L_\\pm, \\qquad \\comm{L^2}{L_\\pm} = 0', box: true, at: 3 }
          ]
        },
        say: [
          'Now build the ladder operators. As with the oscillator in Lesson 2.9, combine two operators with a factor of i: L plus is L x plus i L y, and L minus is L x minus i L y.',
          'They are not Hermitian. Since L x and L y are, the adjoint of L plus just flips the sign of i, giving L minus.',
          'Their commutator with L z uses the cyclic relations, and the pieces combine into plus or minus h-bar, times L x plus or minus i L y.',
          'So L z with L plus or minus gives plus or minus h-bar times the same operator. And L squared, which commutes with L x and L y, commutes with both ladder operators.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The ladder operators move $m$ by one', size: 'sm',
          lines: [
            { tex: 'L_z\\,L_+\\ket{\\lambda\\,m} = \\big(L_+L_z + \\comm{L_z}{L_+}\\big)\\ket{\\lambda\\,m}', note: 'swap the order, and pay with the commutator', at: 0 },
            { tex: '= L_+\\,m\\hbar\\ket{\\lambda\\,m} + \\hbar\\,L_+\\ket{\\lambda\\,m} = (m + 1)\\,\\hbar\\;L_+\\ket{\\lambda\\,m}', box: true, at: 1 },
            { tex: 'L_z\\,L_-\\ket{\\lambda\\,m} = (m - 1)\\,\\hbar\\;L_-\\ket{\\lambda\\,m}', note: 'the same steps, with $-\\hbar$', at: 2 },
            { tex: 'L^2\\,L_\\pm\\ket{\\lambda\\,m} = L_\\pm\\,L^2\\ket{\\lambda\\,m} = \\lambda\\hbar^2\\;L_\\pm\\ket{\\lambda\\,m}', note: '$L^2$ commutes with $L_\\pm$', at: 3 }
          ]
        },
        say: [
          'Let L z act on L plus times an eigenstate. Swap the order of L z and L plus; the price of the swap is their commutator.',
          'L z on the eigenstate gives m h-bar, and the commutator gives h-bar L plus. So L plus on the state is again an eigenstate of L z, with eigenvalue m plus one, times h-bar.',
          'The same steps show that L minus lowers m by one.',
          'And L squared commutes with both, so lambda does not change. Unless the new state is zero, the ladder operators step m up or down by one, at fixed lambda.'
        ],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A ladder of states with one value of $\\lambda$',
          draw(g, s) {
            const c = g.c;
            const cx = 400, Y = k => 400 - 82 * k, hw = 150;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            const labs = ['m - 2', 'm - 1', 'm', 'm + 1', 'm + 2'];
            for (let k = -2; k <= 2; k++) {
              g.line(cx - hw, Y(k), cx + hw, Y(k), { color: c.purple, width: 3.5, alpha: a0 });
              g.tex('rl' + k, labs[k + 2], cx - hw - 20, Y(k), { size: 24, anchor: 'e', color: c.fg2, alpha: a0 });
            }
            // the state climbs two rungs, then comes back down
            const t1 = since(s, 1);
            let pos = 0;
            if (t1 >= 0) { const st = k => ease((t1 - 0.6 - 1.3 * k) / 0.8); pos = st(0) + st(1) - st(2) - st(3); }
            g.dot(cx + 40, Y(pos), { r: 11, color: c.gold, alpha: a0 });
            if (a1 > 0) {
              for (let k = 0; k < 2; k++) { g.arrow(cx + hw + 40, Y(k) - 8, cx + hw + 40, Y(k + 1) + 8, { color: c.teal, width: 3, head: 12, alpha: a1 }); g.tex('lp' + k, 'L_+', cx + hw + 56, Y(k + 0.5), { size: 24, color: c.teal, anchor: 'w', alpha: a1 }); }
              for (let k = 0; k > -2; k--) { g.arrow(cx - hw - 110, Y(k) + 8, cx - hw - 110, Y(k - 1) - 8, { color: c.sky, width: 3, head: 12, alpha: a1 }); g.tex('lm' + k, 'L_-', cx - hw - 126, Y(k - 0.5), { size: 24, color: c.sky, anchor: 'e', alpha: a1 }); }
              g.tex('same', 'L^2 = \\lambda\\hbar^2 \\ \\text{on every rung}', 930, 300, { size: 28, color: c.fg, alpha: a1 });
              g.tex('step', 'L_z = m\\hbar \\ \\text{changes by } \\pm\\hbar \\text{ per step}', 930, 360, { size: 26, color: c.fg2, alpha: a1 });
            }
            if (a2 > 0) {
              [3, -3].forEach(k => g.tex('q' + k, '?', cx, Y(k * 0.92), { size: 40, color: c.coral, alpha: a2 }));
              g.md('ends', 'Does the ladder end? Lesson 4.10.', 930, 470, { size: 24, color: c.coral, alpha: a2 });
            }
          }
        },
        say: [
          'Picture the states with one value of lambda as the rungs of a ladder, one unit of m apart.',
          'L plus climbs one rung at a time, and L minus climbs down. Every rung has the same lambda, so the length of the angular momentum never changes, only its z component.',
          'Can the ladder go up forever? The next lesson shows that it cannot, and that its two ends fix both lambda and m.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'A check with functions', size: 'sm',
          lines: [
            { tex: 'L_+ = L_x + iL_y = \\hbar\\Big[\\,z\\Big(\\pdv{}{x} + i\\,\\pdv{}{y}\\Big) - (x + iy)\\,\\pdv{}{z}\\Big]', note: 'from $L_x$ and $L_y$, with $p = -i\\hbar\\nabla$', at: 0 },
            { tex: 'L_z\\,z = 0, \\qquad L_+\\,z = -\\hbar\\,(x + iy)', note: 'a function with $m = 0$, raised', at: 1 },
            { tex: 'L_z\\,(x + iy) = -i\\hbar\\Big(x\\pdv{}{y} - y\\pdv{}{x}\\Big)(x + iy) = -i\\hbar\\,(ix - y) = \\hbar\\,(x + iy)', note: '$m = 1$', at: 2 },
            { tex: 'L_+\\,(x + iy) = \\hbar\\,z\\,(1 + i\\cdot i) = 0', box: true, note: 'nothing above $m = 1$', at: 3 }
          ]
        },
        say: [
          'Here is a concrete check, with the operators acting on functions. Written with derivatives, L plus becomes the operator shown; the first worked example derives it.',
          'The function z has m equal to zero, since L z gives zero on it. L plus turns z into minus h-bar times x plus i y.',
          'And L z on x plus i y gives h-bar times x plus i y: m equal to one. One rung up, exactly as promised.',
          'Apply L plus once more, and x plus i y gives zero. This ladder has a top rung, a hint of the next lesson.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$\\vb L = \\vb r \\times \\vb p$ and $\\comm{x}{p_x} = i\\hbar$ give $\\comm{L_x}{L_y} = i\\hbar L_z$ and its cyclic partners.',
            '$L^2$ commutes with every component, so $L^2$ and $L_z$ share eigenstates $\\ket{\\lambda\\,m}$; two components cannot both be sharp.',
            '$L_\\pm = L_x \\pm iL_y$ obey $\\comm{L_z}{L_\\pm} = \\pm\\hbar L_\\pm$ and $\\comm{L^2}{L_\\pm} = 0$.',
            '$L_\\pm$ raise or lower $m$ by one at fixed $\\lambda$: they move along a ladder of states.'
          ]
        },
        say: [
          'To recap.',
          'From L equal to r cross p, and the commutator of each coordinate with its momentum, we found that L x and L y fail to commute, leaving i h-bar L z.',
          'L squared commutes with every component, so L squared and L z can be sharp together, while two components cannot.',
          'The ladder operators L plus and L minus have simple commutators with L z and with L squared.',
          'So they step m up and down by one without changing lambda. Next lesson: where the ladder ends, and what that forces.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4bRotations', title: 'Rotations do not commute',
        config: { angle: 90, pair: 'xy' },
        intro: 'The same book gets the same two turns in each panel, in opposite orders. The readouts compare the two final orientations: the mismatch is the single turn that would carry one into the other.',
        tasks: [
          'With 90° and the axes $x$ and $y$, press **Play both**. Before you watch, predict which face of the book will face you at the end of each panel. Then check.',
          'Set the angle to 20°. Before you look at the readouts, predict the mismatch angle from $\\theta^2$, with $\\theta$ in radians. How close is it, and how close to the $z$ axis is the mismatch axis?',
          'Halve the angle from 20° to 10°. By what factor should the mismatch shrink if it grows like $\\theta^2$? Check.',
          'Choose the axes $x$ and $x$. Do the two orders ever differ? Relate what you see to $\\comm{L_x}{L_x} = 0$. Then try $x$ and $z$: which axis does the small mismatch lie near, and which commutator predicts it?'
        ]
      }
    ],
    examples: [
      {
        title: 'The ladder operators acting on x, y, and z',
        prompt: 'Write $L_+$ and $L_-$ as derivative operators, using $L_x = -i\\hbar(y\\,\\partial_z - z\\,\\partial_y)$ and $L_y = -i\\hbar(z\\,\\partial_x - x\\,\\partial_z)$, where $\\partial_x$ means $\\partial/\\partial x$. Apply them to $z$ and to $x \\pm iy$, and find the value of $m$ for each function.',
        steps: [
          '**Build $L_+$.** $iL_y = \\hbar(z\\,\\partial_x - x\\,\\partial_z)$, so $L_+ = L_x + iL_y = -i\\hbar y\\,\\partial_z + i\\hbar z\\,\\partial_y + \\hbar z\\,\\partial_x - \\hbar x\\,\\partial_z = \\hbar\\big[z(\\partial_x + i\\partial_y) - (x + iy)\\,\\partial_z\\big]$.',
          '**Build $L_-$.** In the same way, $L_- = L_x - iL_y = \\hbar\\big[-z(\\partial_x - i\\partial_y) + (x - iy)\\,\\partial_z\\big]$.',
          '**Read off $m$.** $L_z = -i\\hbar(x\\,\\partial_y - y\\,\\partial_x)$ gives $L_z z = 0$ and $L_z(x \\pm iy) = -i\\hbar(\\pm ix - y) = \\pm\\hbar\\,(x \\pm iy)$. So $z$ has $m = 0$, and $x \\pm iy$ have $m = \\pm1$.',
          '**Raise.** $L_+ z = \\hbar[0 - (x + iy)] = -\\hbar(x + iy)$, from $m = 0$ to $m = 1$. And $L_+(x - iy) = \\hbar z\\,\\big(1 + i\\cdot(-i)\\big) = 2\\hbar z$, from $m = -1$ to $m = 0$.',
          '**The top.** $L_+(x + iy) = \\hbar z\\,(1 + i\\cdot i) = 0$: there is nothing above $m = 1$.',
          '**Lower, and the bottom.** $L_- z = \\hbar(x - iy)$ and $L_-(x + iy) = -\\hbar z\\,(1 - i\\cdot i) = -2\\hbar z$, but $L_-(x - iy) = -\\hbar z\\,\\big(1 - i\\cdot(-i)\\big) = 0$. The three functions form one ladder, $m = 1, 0, -1$, closed at both ends.'
        ],
        takeaway: 'The functions $x + iy$, $z$, and $x - iy$ are $r$ times the $l = 1$ spherical harmonics, up to constants. The ladder operators carry them into one another and stop at both ends.'
      },
      {
        title: 'The key commutator, checked on a function',
        prompt: 'Check $\\comm{L_x}{L_y} = i\\hbar L_z$ by letting both sides act on the test function $f = xz$, with $L_x = -i\\hbar(y\\,\\partial_z - z\\,\\partial_y)$, $L_y = -i\\hbar(z\\,\\partial_x - x\\,\\partial_z)$, and $L_z = -i\\hbar(x\\,\\partial_y - y\\,\\partial_x)$.',
        steps: [
          '**$L_y$ first.** $L_y f = -i\\hbar\\,(z\\cdot z - x\\cdot x) = -i\\hbar\\,(z^2 - x^2)$, since $\\partial_x(xz) = z$ and $\\partial_z(xz) = x$.',
          '**Then $L_x$.** $L_x L_y f = -i\\hbar\\,(y\\,\\partial_z - z\\,\\partial_y)\\big[-i\\hbar(z^2 - x^2)\\big] = (-i\\hbar)^2\\,(2yz - 0) = -2\\hbar^2\\,yz$.',
          '**The other order: $L_x$ first.** $L_x f = -i\\hbar\\,(y\\cdot x - z\\cdot 0) = -i\\hbar\\,xy$.',
          '**Then $L_y$.** $L_y L_x f = -i\\hbar\\,(z\\,\\partial_x - x\\,\\partial_z)(-i\\hbar\\,xy) = (-i\\hbar)^2\\,(zy - 0) = -\\hbar^2\\,yz$.',
          '**Subtract.** $\\comm{L_x}{L_y}f = -2\\hbar^2 yz - (-\\hbar^2 yz) = -\\hbar^2\\,yz$.',
          '**Right side.** $L_z f = -i\\hbar\\,(x\\cdot 0 - y\\cdot z) = i\\hbar\\,yz$, so $i\\hbar L_z f = i\\hbar\\cdot i\\hbar\\,yz = -\\hbar^2\\,yz$. The two sides agree.'
        ],
        takeaway: 'A commutator is an operator, so it can always be tested on a function: apply the two products in both orders and subtract. One test cannot prove the identity, but a mismatch would disprove it.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'A cyclic partner',
        prompt: 'What is $\\comm{L_z}{L_x}$?',
        choices: ['$i\\hbar L_y$', '$-i\\hbar L_y$', '$i\\hbar L_z$', '$0$'],
        answer: 0,
        why: ['Right: $z \\to x \\to y$ follows the cyclic order, so the sign is $+$.', 'That is $\\comm{L_x}{L_z}$, with the order reversed.', 'A commutator of two components gives the third component, not one of the two.', 'Different components never commute.'],
        hints: ['Cycle $x \\to y \\to z \\to x$ in $\\comm{L_x}{L_y} = i\\hbar L_z$ twice.'],
        solution: 'Cycling once gives $\\comm{L_y}{L_z} = i\\hbar L_x$; cycling again gives $\\comm{L_z}{L_x} = i\\hbar L_y$. The order $z, x, y$ is cyclic, so there is no minus sign.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'One rung up',
        prompt: 'A state has $L_z = -2\\hbar$. Apply $L_+$, and suppose the result is not zero. What is its value of $L_z$, in units of $\\hbar$?',
        answer: -1,
        hints: ['$L_+$ raises $m$ by one.'],
        solution: '$L_zL_+\\ket{\\lambda\\,m} = (m + 1)\\hbar\\,L_+\\ket{\\lambda\\,m}$ with $m = -2$, so the new value is $-\\hbar$: one rung up, at the same $L^2$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'The uncertainty bound',
        prompt: 'In a state with $\\expval{L_z} = 3\\hbar$, what is the smallest value that $\\sigma_{L_x}\\sigma_{L_y}$ can have, in units of $\\hbar^2$?',
        answer: 1.5,
        hints: ['$\\sigma_{L_x}\\sigma_{L_y} \\ge \\tfrac{\\hbar}{2}\\,|\\expval{L_z}|$.'],
        solution: '$\\sigma_{L_x}\\sigma_{L_y} \\ge \\tfrac{\\hbar}{2}\\cdot3\\hbar = 1.5\\,\\hbar^2$. The larger the $z$ component, the more the $x$ and $y$ components must spread.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'Which is Hermitian?',
        prompt: 'Which of these operators is Hermitian?',
        choices: ['$L_+$', '$L_-$', '$L_+ + L_-$', '$L_+^2$'],
        answer: 2,
        why: ['$(L_+)^\\dagger = L_- \\ne L_+$.', '$(L_-)^\\dagger = L_+ \\ne L_-$.', 'Right: $L_+ + L_- = 2L_x$, and $L_x$ is Hermitian.', '$(L_+^2)^\\dagger = L_-^2 \\ne L_+^2$.'],
        hints: ['Add $L_+ = L_x + iL_y$ and $L_- = L_x - iL_y$.'],
        solution: '$L_+ + L_- = 2L_x$, which is Hermitian. The ladder operators themselves are adjoints of each other, not Hermitian: they are not observables, but tools that move a state from one rung to the next.'
      },
      {
        id: 'p5', level: 2, type: 'multi', tag: 'What commutes with $L_z$?',
        prompt: 'Select every operator that commutes with $L_z$.',
        choices: ['$L^2$', '$L_+L_-$', '$L_+$', '$L_x^2$', '$L_z^2$'],
        answer: [0, 1, 4],
        hints: ['Use $\\comm{L_z}{L_\\pm} = \\pm\\hbar L_\\pm$ and the product rule $\\comm{A}{BC} = \\comm{A}{B}C + B\\comm{A}{C}$.', 'For $L_x^2$, the lecture found $\\comm{L_x^2}{L_z} = -i\\hbar(L_xL_y + L_yL_x)$.'],
        solution: '$L^2$ commutes with every component. $\\comm{L_z}{L_+L_-} = \\comm{L_z}{L_+}L_- + L_+\\comm{L_z}{L_-} = \\hbar L_+L_- - \\hbar L_+L_- = 0$: raising then lowering returns to the same $m$. $L_z^2$ commutes with $L_z$ trivially. But $\\comm{L_z}{L_+} = \\hbar L_+ \\ne 0$, and $\\comm{L_z}{L_x^2} = i\\hbar(L_xL_y + L_yL_x) \\ne 0$, because $L_x$ alone mixes different values of $m$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Raising, then lowering',
        prompt: 'Show that $\\comm{L_+}{L_-} = 2\\hbar L_z$. Then, for the state $\\ket{\\lambda\\,m}$ with $m = 3$, the operator $\\comm{L_+}{L_-}$ gives $c\\,\\hbar^2\\ket{\\lambda\\,m}$. Find $c$.',
        answer: 6,
        hints: ['Expand $\\comm{L_x + iL_y}{L_x - iL_y}$ into four commutators.', 'Two vanish; the other two are $-i\\comm{L_x}{L_y}$ and $i\\comm{L_y}{L_x}$.'],
        solution: '$\\comm{L_x + iL_y}{L_x - iL_y} = -i\\comm{L_x}{L_y} + i\\comm{L_y}{L_x} = -i(i\\hbar L_z) + i(-i\\hbar L_z) = 2\\hbar L_z$. On $\\ket{\\lambda\\,3}$ this gives $2\\hbar\\cdot3\\hbar = 6\\hbar^2$, so $c = 6$.'
      },
      {
        id: 'p7', level: 2, type: 'expr', tag: 'Three rungs down',
        prompt: 'Apply $L_-$ three times to $\\ket{\\lambda\\,m}$ and suppose the result is not zero. It is an eigenstate of $L_z$ with eigenvalue $c\\,\\hbar$. Enter $c$ in terms of `m`.',
        answer: 'm-3', vars: { m: [0.5, 5] }, placeholder: 'm...',
        hints: ['Each $L_-$ lowers $m$ by one.'],
        solution: 'Each application gives $L_zL_-\\ket{\\psi} = L_-L_z\\ket{\\psi} - \\hbar L_-\\ket{\\psi}$, lowering the eigenvalue by $\\hbar$. Three steps give $c = m - 3$, with $L^2$ unchanged at $\\lambda\\hbar^2$.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Two sharp components?',
        prompt: 'Suppose a state $\\psi$ were an eigenstate of both $L_x$ and $L_y$, with $L_x\\psi = a\\psi$ and $L_y\\psi = b\\psi$. Use the three cyclic commutators to show that then $L_x\\psi = L_y\\psi = L_z\\psi = 0$. What kind of state is this?',
        hints: ['Let both sides of $\\comm{L_x}{L_y} = i\\hbar L_z$ act on $\\psi$. What is $L_xL_y\\psi - L_yL_x\\psi$ when $a$ and $b$ are numbers?', 'Now $L_z\\psi = 0$. Let $\\comm{L_y}{L_z} = i\\hbar L_x$ act on $\\psi$, then $\\comm{L_z}{L_x} = i\\hbar L_y$.'],
        solution: 'First, $\\comm{L_x}{L_y}\\psi = L_x(b\\psi) - L_y(a\\psi) = ab\\,\\psi - ba\\,\\psi = 0$, so $i\\hbar L_z\\psi = 0$ and $L_z\\psi = 0$. Next, $\\comm{L_y}{L_z}\\psi = L_y(L_z\\psi) - L_z(L_y\\psi) = 0 - L_z(b\\psi) = -b\\,L_z\\psi = 0$, so $i\\hbar L_x\\psi = 0$ and $a = 0$. In the same way $\\comm{L_z}{L_x}\\psi = L_z(a\\psi) - L_x(L_z\\psi) = 0$ gives $L_y\\psi = 0$, so $b = 0$. Every component is zero, and so is $L^2 = L_x^2 + L_y^2 + L_z^2$: the state has no angular momentum at all, like an $s$ state ($l = 0$). Apart from that one case, two components of angular momentum can never be sharp together.'
      }
    ],
    keyIdeas: [
      'With $\\vb L = \\vb r \\times \\vb p$ and $\\comm{x}{p_x} = i\\hbar$, the components obey $\\comm{L_x}{L_y} = i\\hbar L_z$, $\\comm{L_y}{L_z} = i\\hbar L_x$, $\\comm{L_z}{L_x} = i\\hbar L_y$.',
      'Two components cannot both be sharp, except in a state with no angular momentum at all: $\\sigma_{L_x}\\sigma_{L_y} \\ge \\tfrac{\\hbar}{2}|\\expval{L_z}|$. Rotations about different axes do not commute either.',
      '$L^2$ commutes with every component, so $L^2$ and $L_z$ have common eigenstates $\\ket{\\lambda\\,m}$ with $L^2 = \\lambda\\hbar^2$ and $L_z = m\\hbar$.',
      'The ladder operators $L_\\pm = L_x \\pm iL_y$ satisfy $\\comm{L_z}{L_\\pm} = \\pm\\hbar L_\\pm$ and $\\comm{L^2}{L_\\pm} = 0$, so they change $m$ by $\\pm1$ at fixed $\\lambda$.'
    ],
    equations: [
      { label: 'Components', tex: 'L_x = yp_z - zp_y, \\quad L_y = zp_x - xp_z, \\quad L_z = xp_y - yp_x' },
      { label: 'Angular momentum commutators', tex: '\\comm{L_x}{L_y} = i\\hbar L_z \\ \\text{and cyclic}' },
      { label: 'Product rule', tex: '\\comm{AB}{C} = A\\comm{B}{C} + \\comm{A}{C}B' },
      { label: 'Ladder operators', tex: 'L_\\pm = L_x \\pm iL_y, \\quad \\comm{L_z}{L_\\pm} = \\pm\\hbar L_\\pm, \\quad \\comm{L^2}{L_\\pm} = 0' }
    ],
    terms: [
      { term: 'Angular momentum operator', def: '$\\vb L = \\vb r \\times \\vb p$ with $\\vb p = -i\\hbar\\nabla$; its components are $L_x$, $L_y$, $L_z$.' },
      { term: 'Cyclic relations', def: 'The three commutators $\\comm{L_x}{L_y} = i\\hbar L_z$, $\\comm{L_y}{L_z} = i\\hbar L_x$, $\\comm{L_z}{L_x} = i\\hbar L_y$, related by $x \\to y \\to z \\to x$.' },
      { term: 'Compatible observables', def: 'Observables that commute, such as $L^2$ and $L_z$, and so share a complete set of eigenstates.' },
      { term: 'Raising and lowering operators', def: '$L_\\pm = L_x \\pm iL_y$, which change $m$ by $\\pm1$ without changing $L^2$.' },
      { term: 'Ladder of states', def: 'The eigenstates with one value of $L^2$, spaced one unit of $m$ apart and connected by $L_\\pm$.' }
    ],
    further: ['Angular momentum operators generate rotations, and the commutation relations are the algebra of rotations themselves; J. J. Sakurai and J. Napolitano, *Modern Quantum Mechanics*, chapter 3, develops the subject from that starting point.', 'Lesson 4.10 finds where the ladder ends, and with it every allowed value of $L^2$ and $L_z$.']
  });

  // =====================================================================================
  // 4.10  Angular momentum: the allowed values
  // =====================================================================================
  // continuous rung position for a ladder animation: one step every dt seconds, eased, capped at n steps
  const stepPos = (t, dt, n) => { if (t <= 0) return 0; const k = Math.floor(t / dt), f = ease((t - k * dt - 0.3 * dt) / (0.5 * dt)); return Math.min(n, k + f); };
  const mStr = v => { const a = Math.abs(v), t = Math.abs(a - Math.round(a)) < 1e-9 ? String(Math.round(a)) : Math.round(a * 2) + '/2'; return (v < -1e-9 ? '−' : '') + t; };
  QM.lesson({
    id: 'q4l10',
    title: 'Angular momentum: the allowed values',
    hook: 'From algebra alone: l(l + 1)ħ² and mħ, and half-integer angular momenta too.',
    objectives: [
      'Show that $m^2 \\le \\lambda$, so the ladder of $\\ket{\\lambda\\,m}$ states must end at a top and a bottom rung.',
      'Use $L_\\mp L_\\pm = L^2 - L_z^2 \\mp \\hbar L_z$ at the two ends to derive $L^2 = l(l+1)\\hbar^2$ and $L_z = m\\hbar$ with $m = -l, \\dots, l$ and $2l$ a whole number.',
      'Compute $L_\\pm\\ket{l\\,m} = \\hbar\\sqrt{l(l+1) - m(m\\pm1)}\\,\\ket{l, m\\pm1}$, and use the vector model, with its limits, to find cone angles and $\\expval{L_x^2}$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 4 · Lesson 4.10', title: 'Angular momentum: the allowed values', sub: 'Where the ladder ends, and everything that forces', size: 104 },
        say: [
          'The last lesson built a ladder of states, all with the same L squared, connected by the operators L plus and L minus.',
          'In this lesson we find where the ladder ends. The ends fix everything: the familiar l times l plus one, the allowed values of m, and a surprise, half-integers.'
        ]
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why the ladder cannot climb forever', 'The products $L_-L_+$ and $L_+L_-$', 'The top and bottom rungs force $\\lambda = l(l+1)$', 'Whole numbers and half-integers', 'The size of each step, and the vector model'] },
        say: [
          'Here is the plan.',
          'First, an inequality that stops the ladder from climbing forever.',
          'Then two products of the ladder operators, worked out in full.',
          'Applied at the top and bottom rungs, they force lambda to equal l times l plus one.',
          'Next, which values of l are allowed: whole numbers, and also half-integers.',
          'And finally the size of each step, and a picture called the vector model, with its limits.'
        ],
        hold: 1
      },
      {
        section: 'The ladder must end',
        show: {
          type: 'eq', title: 'One inequality', size: 'sm',
          lines: [
            { tex: 'L_z\\,L_\\pm\\ket{\\lambda\\,m} = (m \\pm 1)\\,\\hbar\\;L_\\pm\\ket{\\lambda\\,m}, \\qquad L^2 \\text{ unchanged}', note: 'Lesson 4.9', at: 0 },
            { tex: 'L^2 - L_z^2 = L_x^2 + L_y^2', at: 1 },
            { tex: '\\expval{L_x^2} = \\mel{\\psi}{L_xL_x}{\\psi} = \\braket{L_x\\psi}{L_x\\psi} = \\norm{L_x\\psi}^2 \\ge 0', note: '$L_x$ is Hermitian', at: 2 },
            { tex: '(\\lambda - m^2)\\,\\hbar^2 = \\expval{L_x^2} + \\expval{L_y^2} \\ge 0 \\quad\\Longrightarrow\\quad m^2 \\le \\lambda', box: true, note: 'in the state $\\ket{\\lambda\\,m}$', at: 3 }
          ]
        },
        say: [
          'Recall from Lesson 4.9: the ladder operators step m up or down by one, and leave L squared, lambda h-bar squared, unchanged.',
          'Now write L squared minus L z squared. It is the sum of the squares of the other two components.',
          'The average of L x squared is never negative. Because L x is Hermitian, it equals the squared length of the vector L x acting on the state.',
          'So, in the state lambda m, lambda minus m squared, times h-bar squared, is at least zero. In words: m squared can never exceed lambda.'
        ]
      },
      {
        show: {
          type: 'canvas', title: 'A ladder with a top and a bottom',
          draw(g, s) {
            const c = g.c, cx = 400, cy = 405, S = 76, lam = 6, R = Math.sqrt(lam) * S;
            const Y = m => cy - m * S, a0 = g.alpha(s, 0);
            g.circle(cx, cy, R, { color: c.grid, width: 2, alpha: a0 });
            g.arrow(cx, cy + R + 22, cx, cy - R - 58, { color: c.fg3, width: 1.6, head: 10, alpha: a0 });
            g.tex('lz', 'L_z/\\hbar', cx + 14, cy - R - 56, { size: 22, color: c.fg2, anchor: 'w', alpha: a0 });
            g.md('rad', 'radius $\\sqrt\\lambda$', cx + R * 0.72 + 8, cy + R * 0.72 + 8, { size: 20, color: c.fg3, anchor: 'nw', alpha: a0 });
            let m = 0;
            if (s.cue === 1) m = stepPos(s.T - s.cues[1], 1.0, 2);
            else if (s.cue === 2) m = 2;
            else if (s.cue >= 3) m = 2 - stepPos(s.T - s.cues[3], 0.6, 4);
            for (let k = -2; k <= 2; k++) {
              const hw = Math.sqrt(lam - k * k) * S, on = Math.abs(m - k) < 0.5;
              g.line(cx - hw, Y(k), cx + hw, Y(k), { color: on ? c.gold : c.purple, width: on ? 4.5 : 2.5, alpha: a0 });
              g.text(mStr(k), cx - R - 26, Y(k), { font: 'mono', size: 18, color: on ? c.gold : c.fg3, align: 'right', alpha: a0 });
            }
            g.dot(cx + Math.sqrt(Math.max(0, lam - m * m)) * S, Y(m), { r: 9, color: c.gold, alpha: a0 });
            const xr = cx + R + 46, xl = cx - R - 78;
            if (s.cue >= 1) for (let k = 0; k < 2; k++) {
              const a = s.cue === 1 ? g.U.ease((m - k) * 1.5) : s.cue === 2 ? 1 : 0.35;
              if (a > 0) { g.arrow(xr, Y(k) - 6, xr, Y(k + 1) + 8, { color: c.teal, width: 3, head: 12, alpha: a }); g.tex('lp' + k, 'L_+', xr + 12, Y(k + 0.5), { size: 24, color: c.teal, anchor: 'w', alpha: a }); }
            }
            const ghost = (k, x, a) => {
              if (a <= 0) return;
              const y = Y(k * 1.02), d = 10;
              g.line(x - d, y - d, x + d, y + d, { color: c.coral, width: 3, alpha: a });
              g.line(x - d, y + d, x + d, y - d, { color: c.coral, width: 3, alpha: a });
              g.md('gh' + k, 'no rung: $m^2 > \\lambda$', x + 20, y, { size: 20, color: c.coral, anchor: 'w', alpha: a });
            };
            const aTop = g.alpha(s, 2);
            if (aTop > 0) { g.arrow(xr, Y(2) - 6, xr, Y(2.78), { color: c.coral, width: 3, head: 12, alpha: aTop }); g.tex('lpt', 'L_+', xr + 12, Y(2.45), { size: 24, color: c.coral, anchor: 'w', alpha: aTop }); ghost(3, xr, aTop); }
            if (s.cue >= 3) {
              for (let k = 2; k > -2; k--) { const a = g.U.ease((2 - m - (2 - k)) * 1.5); if (a > 0) { g.arrow(xl, Y(k) + 6, xl, Y(k - 1) - 8, { color: c.sky, width: 3, head: 12, alpha: a }); g.tex('lm' + k, 'L_-', xl - 12, Y(k - 0.5), { size: 24, color: c.sky, anchor: 'e', alpha: a }); } }
              const aB = g.U.ease((2 - m - 4) * 3 + 1);
              if (m <= -1.99) { g.arrow(xl, Y(-2) + 6, xl, Y(-2.78), { color: c.coral, width: 3, head: 12, alpha: aB }); ghost(-3, xl, aB); }
            }
            g.tex('ineq', 'm^2 \\le \\lambda', 940, 230, { size: 34, color: c.purple, alpha: a0 });
            g.md('climb', 'Climbing must stop somewhere.', 940, 330, { size: 24, color: c.fg2, alpha: g.alpha(s, 1) });
            g.tex('top', 'L_+\\ket{\\text{top}} = 0', 940, 420, { size: 34, color: c.gold, alpha: aTop });
            g.tex('bot', 'L_-\\ket{\\text{bottom}} = 0', 940, 500, { size: 34, color: c.gold, alpha: g.alpha(s, 3) });
            g.md('cap', 'drawn for $\\lambda = 6$', 940, 600, { size: 20, color: c.fg3, alpha: a0 });
          }
        },
        say: [
          'Draw the rungs for one value of lambda inside a circle of radius root lambda. Each rung sits at height m, and the inequality keeps every rung inside the circle.',
          'Start on any rung and climb with L plus. Each step raises m by one, and m cannot keep climbing without leaving the circle.',
          'The only way out is a top rung, where L plus gives zero: not a new state, nothing at all.',
          'Climbing down with L minus, the same argument forces a bottom rung, where L minus gives zero.'
        ]
      },
      {
        section: 'Where the ladder ends',
        show: {
          type: 'eq', title: 'Two products of the ladder operators', size: 'sm',
          lines: [
            { tex: 'L_-L_+ = (L_x - iL_y)(L_x + iL_y) = L_x^2 + L_y^2 + i\\,(L_xL_y - L_yL_x)', note: 'keep the order', at: 0 },
            { tex: '= L^2 - L_z^2 + i\\comm{L_x}{L_y} = L^2 - L_z^2 + i\\,(i\\hbar L_z)', note: '$L_x^2 + L_y^2 = L^2 - L_z^2$', at: 1 },
            { tex: 'L_-L_+ = L^2 - L_z^2 - \\hbar L_z', box: true, at: 2 },
            { tex: 'L_+L_- = L^2 - L_z^2 + \\hbar L_z', note: 'the same steps; the commutator enters with the other sign', at: 3 }
          ]
        },
        say: [
          'To find the ends, multiply the ladder operators. L minus times L plus, multiplied out with the order kept, gives L x squared plus L y squared, plus i times L x L y minus L y L x.',
          'The squares make L squared minus L z squared, and the bracket is the commutator of L x with L y, which is i h-bar L z.',
          'So L minus L plus equals L squared minus L z squared, minus h-bar L z.',
          'In the other order the commutator enters with the opposite sign: L plus L minus equals L squared minus L z squared, plus h-bar L z.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The top and the bottom', size: 'sm',
          lines: [
            { tex: 'L_+\\ket{\\text{top}} = 0 \\;\\Longrightarrow\\; L_-L_+\\ket{\\text{top}} = \\big(\\lambda - m_t^2 - m_t\\big)\\,\\hbar^2\\ket{\\text{top}} = 0', at: 0 },
            { tex: '\\lambda = m_t\\,(m_t + 1)', box: true, note: '$m_t$: the value of $m$ on the top rung', at: 1 },
            { tex: 'L_-\\ket{\\text{bottom}} = 0 \\;\\Longrightarrow\\; L_+L_-\\ket{\\text{bottom}} = \\big(\\lambda - m_b^2 + m_b\\big)\\,\\hbar^2\\ket{\\text{bottom}} = 0', at: 2 },
            { tex: '\\lambda = m_b\\,(m_b - 1)', box: true, note: '$m_b$: the value of $m$ on the bottom rung', at: 3 }
          ]
        },
        say: [
          'Apply the first product to the top rung, where L plus gives zero. On that rung L squared is lambda h-bar squared and L z is m top times h-bar.',
          'So lambda minus m top squared minus m top must vanish: lambda equals m top times m top plus one.',
          'Apply the second product to the bottom rung, where L minus gives zero, with m bottom in place of m top.',
          'Now the last term flips sign: lambda equals m bottom times m bottom minus one.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'Both ends at once', size: 'sm',
          lines: [
            { tex: 'm_t\\,(m_t + 1) = m_b\\,(m_b - 1)', at: 0 },
            { tex: '(m_t^2 - m_b^2) + (m_t + m_b) = 0', note: 'expand and collect on one side', at: 1 },
            { tex: '(m_t + m_b)\\,(m_t - m_b + 1) = 0', note: 'use $m_t^2 - m_b^2 = (m_t + m_b)(m_t - m_b)$, then factor', at: 1 },
            { tex: 'm_t \\ge m_b \\;\\Longrightarrow\\; m_t - m_b + 1 \\ge 1 \\;\\Longrightarrow\\; m_b = -m_t', note: 'the second factor cannot vanish', at: 2 },
            { tex: 'l \\equiv m_t: \\qquad \\lambda = l(l+1), \\qquad m = -l, -l + 1, \\dots, l', box: true, at: 3 }
          ]
        },
        say: [
          'Both expressions equal lambda, so set them equal to each other.',
          'Move everything to one side and factor. The difference of squares and the two linear terms share a factor: m top plus m bottom, times m top minus m bottom plus one.',
          'The top is at least as high as the bottom, so the second factor is at least one and cannot vanish. So m bottom is minus m top.',
          'Call the top value l. Then lambda is l times l plus one, and m runs from minus l up to l: the results of Lesson 4.3, found here by algebra alone.'
        ],
        hold: 1.5,
        ask: { q: 'The top rung of a ladder has $m = 3$. What are $\\lambda$ and the value of $m$ on the bottom rung?', choices: ['$\\lambda = 9$, bottom $m = -3$', '$\\lambda = 12$, bottom $m = -3$', '$\\lambda = 12$, bottom $m = 0$', '$\\lambda = 6$, bottom $m = -2$'], answer: 1, explain: '$\\lambda = m_t(m_t + 1) = 3\\cdot4 = 12$, and $m_b = -m_t = -3$, so the ladder has $2l + 1 = 7$ rungs. Even on the top rung $m^2 = 9$ is less than $\\lambda = 12$: some angular momentum always lies off the $z$ axis.' }
      },
      {
        section: 'Whole numbers and half-integers',
        show: {
          type: 'canvas', title: 'Whole numbers, and half-integers too',
          draw(g, s) {
            const c = g.c, X = m => 660 + m * 120, rows = [0, 0.5, 1, 1.5, 2];
            g.tex('steps', '-l \\to +l \\ \\text{in whole steps:} \\quad 2l = 0, 1, 2, 3, \\dots', 640, 150, { size: 30, alpha: g.alpha(s, 0) });
            const aJ = g.alpha(s, 4); // cue 4 names the convention: half-integer rows are relabeled j
            rows.forEach((l, i) => {
              const half = Math.abs(l - Math.round(l)) > 0.1, y = 208 + i * 64;
              const a = g.alpha(s, half ? 2 : 1, 0.6);
              if (a <= 0) return;
              const col = half ? c.gold : c.purple, val = half ? '\\tfrac{' + Math.round(2 * l) + '}{2}' : String(l);
              g.tex('lr' + i, 'l = ' + val, 250, y, { size: 24, color: col, anchor: 'e', alpha: half ? a * (1 - aJ) : a });
              if (half) g.tex('jr' + i, 'j = ' + val, 250, y, { size: 24, color: col, anchor: 'e', alpha: a * aJ });
              g.line(X(-l), y, X(l), y, { color: col, width: 1.5, alpha: 0.5 * a });
              for (let k = 0; k <= Math.round(2 * l); k++) g.dot(X(-l + k), y, { r: 10, color: col, alpha: a });
              g.text((2 * l + 1) + (l === 0 ? ' state' : ' states'), 1070, y, { font: 'mono', size: 19, color: c.fg2, alpha: a });
            });
            const aA = g.alpha(s, 0);
            for (let k = -4; k <= 4; k++) g.text(mStr(k / 2), X(k / 2), 522, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: aA });
            g.tex('mlab', 'm', X(2) + 70, 522, { size: 22, color: c.fg3, alpha: aA });
            g.md('use', 'whole numbers: orbital motion, since $e^{im\\phi}$ must return to itself. Half-integers: spin.', 640, 580, { size: 23, color: c.fg2, alpha: g.alpha(s, 3) });
            g.md('names', 'The same algebra holds for any angular momentum: $l$ for orbital motion, $j$ in general, $s$ for spin.', 640, 630, { size: 23, color: c.fg, alpha: aJ });
          }
        },
        say: [
          'From the bottom, minus l, to the top, plus l, the ladder climbs in whole steps. So two l must be a whole number.',
          'That allows l equal to zero, one, two, and so on, with whole-number values of m.',
          'It equally allows l equal to one half, three halves, five halves, with half-integer m. The algebra is perfectly happy with them.',
          'Orbital angular momentum cannot use them: Lesson 4.2 showed that e to the i m phi must return to itself around the z axis. Nature uses them anyway, for spin, starting in Lesson 4.11.',
          'The ladder argument used only the commutation relations, so it holds for any angular momentum. We keep l for orbital motion, and write j, or s for spin, when half-integers are allowed.'
        ],
        ask: { q: 'For $j = \\tfrac52$, how many rungs does the ladder have, and is $m = 0$ one of them?', choices: ['5 rungs, including $m = 0$', '6 rungs, not including $m = 0$', '6 rungs, including $m = 0$', '3 rungs, not including $m = 0$'], answer: 1, explain: '$m$ runs from $-\\tfrac52$ to $\\tfrac52$ in whole steps: $-\\tfrac52, -\\tfrac32, -\\tfrac12, \\tfrac12, \\tfrac32, \\tfrac52$. That is $2j + 1 = 6$ rungs, all half-integers, so $m = 0$ is not among them. Every half-integer ladder has an even number of rungs.' }
      },
      {
        section: 'The size of each step',
        show: {
          type: 'eq', title: 'How big is each step?', size: 'sm',
          lines: [
            { tex: 'L_+\\ket{l\\,m} = c_{lm}\\,\\ket{l,\\,m+1}', note: 'some number $c_{lm}$; states labeled by $l$ from now on', at: 0 },
            { tex: '|c_{lm}|^2 = \\norm{L_+\\ket{l\\,m}}^2 = \\mel{l\\,m}{L_-L_+}{l\\,m}', note: 'because $(L_+)^\\dagger = L_-$', at: 1 },
            { tex: '= \\big[\\,l(l+1) - m^2 - m\\,\\big]\\,\\hbar^2 = \\big[\\,l(l+1) - m(m+1)\\,\\big]\\,\\hbar^2', note: 'the product formula', at: 2 },
            { tex: '\\norm{L_-\\ket{l\\,m}}^2 = \\mel{l\\,m}{L_+L_-}{l\\,m} = \\big[\\,l(l+1) - m(m-1)\\,\\big]\\,\\hbar^2', note: 'a step down: $L_+L_-$ has $+\\hbar L_z$', at: 3 },
            { tex: 'L_\\pm\\ket{l\\,m} = \\hbar\\sqrt{l(l+1) - m(m \\pm 1)}\\;\\ket{l,\\,m \\pm 1}', box: true, note: 'phases chosen real and positive', at: 4 }
          ]
        },
        say: [
          'One more question: how big is each step? L plus turns the normalized state l m into some multiple, c, of the normalized state one rung up. From now on we label states by l instead of lambda.',
          'The squared size of c is the squared length of L plus acting on the state. Because L minus is the adjoint of L plus, that is the average of L minus L plus.',
          'The product formula gives l times l plus one, minus m squared, minus m, all times h-bar squared.',
          'A step down works the same way, with L plus L minus, whose last term has the opposite sign: l times l plus one, minus m times m minus one.',
          'Choosing the phases real and positive, L plus or minus multiplies by h-bar times the square root of l times l plus one, minus m times m plus or minus one.'
        ]
      },
      {
        show: { type: 'sim', title: 'Climbing the ladder for $l = 2$', sim: 'q4bLadder', config: { l: 2, m: -2 }, cues: { 1: { up: 1, at: 1 }, 2: { up: 1, at: 2 }, 3: { up: 1, at: 3 }, 4: { up: 1, at: 4 }, 5: { up: 1, at: 5 } }, rect: { x: 40, y: 130, w: 1200, h: 545 } },
        say: [
          'Here is the ladder for l equal to two, starting on the bottom rung, m equal to minus two. The teal numbers are the step sizes, in units of h-bar.',
          'The first step up multiplies by the square root of six minus two, which is two.',
          'The next step, from minus one to zero, multiplies by root six.',
          'So does the step from zero to one: the steps are largest in the middle of the ladder.',
          'The last step, to the top rung, multiplies by two again. From bottom to top, the factors multiply to twenty-four.',
          'One more L plus gives zero. The ladder has ended, exactly as the formula says it must.'
        ]
      },
      {
        section: 'The vector model',
        show: { type: 'sim', title: 'The vector model', sim: 'vectorModel', config: { j: 2, m: 2, all: true, precess: true }, cues: { 2: { m: 1 }, 3: { half: true, j: 0.5, m: 0.5 } } },
        say: [
          'A common picture of all this is the vector model. The arrow has length root of l times l plus one, root six for l equal to two, and z component m.',
          'Even at m equal to l, the arrow cannot point straight up, because l is less than root of l times l plus one. Some angular momentum is always left over sideways.',
          'Now m is one, on a wider cone. The x and y components are not sharp, so the arrow is drawn somewhere on its cone. The cone stands for the possibilities; the arrow does not actually circle.',
          'For j equal to one half, there are just two cones, with z components plus and minus one half.'
        ]
      },
      {
        show: {
          type: 'eq', title: 'The components that are not sharp', size: 'sm',
          lines: [
            { tex: 'L_x = \\tfrac12\\,(L_+ + L_-) \\;\\Longrightarrow\\; \\expval{L_x} = \\expval{L_y} = 0 \\ \\text{in every } \\ket{l\\,m}', note: '$L_\\pm\\ket{l\\,m}$ is orthogonal to $\\ket{l\\,m}$', at: 0 },
            { tex: '\\expval{L_x^2} = \\expval{L_y^2} = \\frac{\\hbar^2}{2}\\,\\big[\\,l(l+1) - m^2\\,\\big]', box: true, note: 'half each of $\\expval{L^2 - L_z^2}$; equal, since $L_x^2 - L_y^2 = \\tfrac12(L_+^2 + L_-^2)$ averages to zero', at: 1 },
            { tex: '\\cos\\theta = \\frac{m}{\\sqrt{l(l+1)}}: \\qquad 30^\\circ \\text{ at } l = m = 3, \\qquad 5.7^\\circ \\text{ at } l = m = 100', at: 2 }
          ]
        },
        say: [
          'L x is half of L plus plus L minus, so it only connects m to m plus or minus one. Its average in any state l m is zero, and so is the average of L y.',
          'Their squares are not zero. They share the leftover, L squared minus L z squared, equally: half of l times l plus one, minus m squared, times h-bar squared.',
          'With m equal to l, the cone angle shrinks as l grows: thirty degrees at l equal to three, under six degrees at l equal to one hundred. Large angular momenta look classical.'
        ]
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$m^2 \\le \\lambda$, so the ladder must end: $L_+\\ket{\\text{top}} = 0$ and $L_-\\ket{\\text{bottom}} = 0$.',
            'With $L_\\mp L_\\pm = L^2 - L_z^2 \\mp \\hbar L_z$, the ends force $L^2 = l(l+1)\\hbar^2$ and $L_z = m\\hbar$, $m = -l, \\dots, l$.',
            '$2l$ is a whole number. Orbital motion uses the whole numbers; any angular momentum, written $j$ ($s$ for spin), may also take $\\tfrac12, \\tfrac32, \\dots$',
            'Each step is $L_\\pm\\ket{l\\,m} = \\hbar\\sqrt{l(l+1) - m(m\\pm1)}\\,\\ket{l, m\\pm1}$, largest mid-ladder.'
          ]
        },
        say: [
          'To recap.',
          'Because m squared can never exceed lambda, the ladder must end at a top rung and a bottom rung.',
          'The products of the ladder operators, applied at the ends, force L squared to be l times l plus one, h-bar squared, with m from minus l to l.',
          'Two l must be a whole number, so half-integers are allowed. Orbital motion uses the whole numbers; spin uses the rest.',
          'And each step has a definite size, largest in the middle of the ladder. Next comes spin: an angular momentum with s equal to one half.'
        ]
      }
    ],
    explore: [
      {
        sim: 'q4bLadder', title: 'The angular momentum ladder',
        config: { l: 2, m: -2 },
        intro: 'Choose $l$ and a starting rung, then apply $L_+$ and $L_-$ in any order. Each step multiplies the state by $\\hbar\\sqrt{l(l+1) - m(m\\pm1)}$, and the panel keeps the running product. The rungs sit at height $m$ inside a circle of radius $\\sqrt{l(l+1)}$.',
        tasks: [
          'With $l = 2$, start at $m = -2$ and apply $L_+$ until the state vanishes. Before each step, predict its size from the formula. What is the total at the top, and why is it $4!$? (See the first worked example.)',
          'Start at $m = 0$ with $l = 2$, apply $L_+$ and then $L_-$. Predict the overall factor first from $L_-L_+ = L^2 - L_z^2 - \\hbar L_z$, then check.',
          'Turn on **Allow half-integers** and set the quantum number to $\\tfrac32$, a half-integer value that we write as $j = \\tfrac32$. Where are the rungs, and is $m = 0$ among them? Predict the three step sizes up the ladder from $\\hbar\\sqrt{j(j+1) - m(m+1)}$.',
          'For $l = 4$, which steps up the ladder are the largest? Explain using $(l - m)(l + m + 1)$.'
        ]
      },
      {
        sim: 'vectorModel', title: 'The vector model',
        config: { j: 1, m: 1, all: true, precess: true },
        intro: 'Each cone collects the states with given $l$ and $m$: the arrow has length $\\sqrt{l(l+1)}$ and $z$ component $m$, in units of $\\hbar$. The arrow sweeping around its cone stands for the components $L_x$ and $L_y$, which are not sharp; it is not a motion. Drag to turn the view.',
        tasks: [
          'With $l = 1$, predict the cone half-angle for $m = 1$ and for $m = 0$ from $\\cos\\theta = m/\\sqrt{l(l+1)}$. Check both readouts.',
          'Keep $m = l$ and raise $l$ from 1 to 4. Predict how the half-angle changes, then compare. Using $\\theta \\approx 1/\\sqrt l$ for large $l$, roughly how large must $l$ be for an angle under 1°?',
          'Turn on **Allow half-integers (spin)** and choose $j = \\tfrac12$. How many cones are there, at what heights, and what is the half-angle?',
          'For $l = 2$, read $\\expval{L_x^2}/\\hbar^2$ for each $m$. For which $m$ are $L_x$ and $L_y$ most uncertain, and why?'
        ]
      }
    ],
    examples: [
      {
        title: 'Climbing a whole ladder',
        prompt: 'Apply $L_+$ six times to $\\ket{3, -3}$, the bottom rung of $l = 3$. Find the number $c$ in $L_+^6\\ket{3,-3} = c\\,\\hbar^6\\ket{3\\,3}$, and find the pattern for any $l$.',
        steps: [
          '**Factor the step.** $l(l+1) - m(m+1) = l^2 - m^2 + l - m = (l - m)(l + m) + (l - m) = (l - m)(l + m + 1)$.',
          '**The six steps.** For $l = 3$ and $m = -3, -2, \\dots, 2$, the products $(l - m)(l + m + 1)$ are $6\\cdot1$, $5\\cdot2$, $4\\cdot3$, $3\\cdot4$, $2\\cdot5$, and $1\\cdot6$. So the steps are $\\sqrt6$, $\\sqrt{10}$, $\\sqrt{12}$, $\\sqrt{12}$, $\\sqrt{10}$, $\\sqrt6$, each times $\\hbar$.',
          '**Multiply.** $c = \\sqrt{6\\cdot10\\cdot12\\cdot12\\cdot10\\cdot6} = \\sqrt{518\\,400} = 720$.',
          '**Spot the pattern.** The first factors, $l - m$, run $6, 5, 4, 3, 2, 1$, and the second factors, $l + m + 1$, run $1, 2, 3, 4, 5, 6$. Each list multiplies to $6! = 720$, so $c = \\sqrt{720\\cdot720} = 720$.',
          '**Any $l$.** The first factors run from $2l$ down to 1 and the second from 1 up to $2l$, so $L_+^{2l}\\ket{l,-l} = (2l)!\\,\\hbar^{2l}\\ket{l\\,l}$.',
          '**Check small cases.** For $l = 1$ the steps are $\\sqrt{2\\cdot1}$ and $\\sqrt{1\\cdot2}$, with product $2 = 2!$. The algebra never used that $l$ is a whole number, so the pattern holds for half-integers too: for $j = \\tfrac12$ there is one step, $\\sqrt{1\\cdot1} = 1 = 1!$.'
        ],
        takeaway: 'Writing each step as $\\hbar\\sqrt{(l - m)(l + m + 1)}$ turns products along the ladder into products of consecutive whole numbers.'
      },
      {
        title: 'How well can a spinning top point?',
        prompt: 'A toy top spins with angular momentum $L \\approx 1\\times10^{-3}$ J·s about its axis. Treat it as a state with $m = l$, and estimate $l$ and the smallest angle between $\\vb L$ and the $z$ axis that the vector model allows. Use $\\hbar = 1.055\\times10^{-34}$ J·s.',
        steps: [
          '**Estimate $l$.** For large $l$, $\\sqrt{l(l+1)} \\approx l$, so $l \\approx L/\\hbar = (1\\times10^{-3})/(1.055\\times10^{-34}) \\approx 9.5\\times10^{30}$.',
          '**The angle.** $\\cos\\theta = \\dfrac{l}{\\sqrt{l(l+1)}} = \\dfrac{1}{\\sqrt{1 + 1/l}}$.',
          '**Expand for large $l$.** $\\dfrac{1}{\\sqrt{1 + 1/l}} \\approx 1 - \\dfrac{1}{2l}$, while $\\cos\\theta \\approx 1 - \\tfrac12\\theta^2$ for a small angle. Matching the two gives $\\theta^2 \\approx 1/l$, so $\\theta \\approx 1/\\sqrt{l}$.',
          '**Numbers.** $\\theta \\approx 1/\\sqrt{9.5\\times10^{30}} \\approx 3\\times10^{-16}$ rad, about $2\\times10^{-14}$ degrees.',
          '**Compare.** For $l = 3$ the exact formula, $\\cos\\theta = l/\\sqrt{l(l+1)}$, gives $30^\\circ$ (the estimate $1/\\sqrt l$ gives $33^\\circ$), and for $l = 1$ it gives $45^\\circ$.',
          '**Interpret.** Every object has this fuzziness in the direction of its angular momentum, but it shrinks like $1/\\sqrt l$. For a top, $\\vb L$ points along the axis as precisely as classical mechanics assumes; for an atom, it cannot.'
        ],
        takeaway: 'Because $\\theta \\approx 1/\\sqrt l$, the quantum limits on the direction of angular momentum matter only when $l$ is small: in atoms and molecules, not in tops.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'From the top rung',
        prompt: 'The top rung of a ladder has $L_z = 4\\hbar$. What is $L^2$ on every rung of that ladder, in units of $\\hbar^2$?',
        answer: 20,
        hints: ['On the top rung, $\\lambda = m_t(m_t + 1)$.'],
        solution: '$\\lambda = m_t(m_t + 1) = 4\\cdot5 = 20$, so $L^2 = 20\\hbar^2$ on every rung, and the length of the angular momentum is $\\sqrt{20}\\,\\hbar = 4.47\\,\\hbar$. The largest $L_z$, $4\\hbar$, is less than that length, so the vector can never lie exactly along $z$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Counting rungs',
        prompt: 'Every rung of a ladder has $L^2 = 42\\,\\hbar^2$. How many rungs does the ladder have?',
        answer: 13,
        hints: ['Solve $l(l+1) = 42$ for $l \\ge 0$, then count the $2l + 1$ values of $m$.'],
        solution: '$l^2 + l - 42 = (l + 7)(l - 6) = 0$, and $l$ cannot be negative, so $l = 6$. Then $m$ runs from $-6$ to $6$ in whole steps: $2l + 1 = 13$ rungs, including $m = 0$.'
      },
      {
        id: 'p3', level: 1, type: 'multi', tag: 'Allowed lengths',
        prompt: 'The commutation relations allow an angular momentum, orbital or spin, to have squared length $j(j+1)\\hbar^2$. Select every value of that squared length, in units of $\\hbar^2$, that they allow.',
        choices: ['$2$', '$3$', '$\\tfrac{15}{4}$', '$5$', '$\\tfrac34$'],
        answer: [0, 2, 4],
        hints: ['Compute $j(j+1)$ for $j = 0, \\tfrac12, 1, \\tfrac32, 2, \\dots$'],
        solution: '$j(j+1)$ takes the values $0, \\tfrac34, 2, \\tfrac{15}{4}, 6, \\dots$ for $j = 0, \\tfrac12, 1, \\tfrac32, 2$. So $2$ ($j = 1$), $\\tfrac{15}{4}$ ($j = \\tfrac32$), and $\\tfrac34$ ($j = \\tfrac12$) are allowed. The value 3 would need $j \\approx 1.30$ and the value 5 would need $j \\approx 1.79$, neither a multiple of one half. Only $2$ could belong to orbital motion, where $j$ is the whole number $l$.'
      },
      {
        id: 'p4', level: 2, type: 'numeric', tag: 'One step down',
        prompt: 'Find $c$ in $L_-\\ket{2\\,1} = c\\,\\hbar\\ket{2\\,0}$.',
        answer: 2.4495, tol: 0.005,
        hints: ['$L_-\\ket{l\\,m} = \\hbar\\sqrt{l(l+1) - m(m-1)}\\,\\ket{l, m-1}$.'],
        solution: '$c = \\sqrt{6 - 1\\cdot0} = \\sqrt6 = 2.449$. It matches the step up from $m = 0$ to $m = 1$, as it must, since $L_-$ is the adjoint of $L_+$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A cone angle',
        prompt: 'In the vector model, what is the angle, in degrees, between $\\vb L$ and the $z$ axis for the state $l = 3$, $m = 1$?',
        answer: 73.221, tol: 0.003,
        hints: ['$\\cos\\theta = m/\\sqrt{l(l+1)}$.'],
        solution: '$\\cos\\theta = 1/\\sqrt{12} = 0.2887$, so $\\theta = 73.2^\\circ$. The four cones of $l = 3$ with $m \\ge 0$ have angles $90^\\circ$, $73.2^\\circ$, $54.7^\\circ$, and $30^\\circ$ for $m = 0, 1, 2, 3$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'Three steps down',
        prompt: 'Apply $L_-$ three times to $\\ket{3\\,2}$. The result is $c\\,\\hbar^3\\ket{3,-1}$. Find $c$.',
        answer: 37.947, tol: 0.005,
        hints: ['The steps are $\\sqrt{(l + m)(l - m + 1)}$ for $m = 2, 1, 0$.'],
        solution: 'With $l = 3$: from $m = 2$, $\\sqrt{5\\cdot2} = \\sqrt{10}$; from $m = 1$, $\\sqrt{4\\cdot3} = \\sqrt{12}$; from $m = 0$, $\\sqrt{3\\cdot4} = \\sqrt{12}$. So $c = \\sqrt{10\\cdot12\\cdot12} = 12\\sqrt{10} = 37.95$.'
      },
      {
        id: 'p7', level: 3, type: 'numeric', tag: 'Reading off l',
        prompt: 'A state $\\ket{l\\,m}$ has $L_z = 2\\hbar$ and $\\expval{L_x^2} = 4\\hbar^2$. Find $l$.',
        answer: 3,
        hints: ['$\\expval{L_x^2} = \\tfrac{\\hbar^2}{2}\\,[l(l+1) - m^2]$.'],
        solution: '$\\tfrac12\\,[l(l+1) - 4] = 4$ gives $l(l+1) = 12$, so $l = 3$. Then $\\expval{L_y^2} = 4\\hbar^2$ as well, and $\\expval{L_x^2} + \\expval{L_y^2} + m^2\\hbar^2 = 12\\hbar^2 = l(l+1)\\hbar^2$, as it must be.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'An impossible multiplet',
        prompt: 'A colleague proposes a set of exactly three states, closed under $L_+$ and $L_-$, with $L_z = 0$, $\\hbar$, and $2\\hbar$. Use the algebra of this lesson to show that no such set exists. What is the smallest set of states, closed under $L_\\pm$, that contains a state with $L_z = 2\\hbar$?',
        hints: ['A set closed under $L_\\pm$ is a ladder: it has a top rung and a bottom rung.', 'The ends must satisfy $m_b = -m_t$.'],
        solution: 'Closed under $L_\\pm$ means $L_+$ on the top state gives zero and $L_-$ on the bottom state gives zero, so the set is a ladder with $m_t = 2$ and $m_b = 0$. But the two ends must satisfy $\\lambda = m_t(m_t + 1) = 6$ and $\\lambda = m_b(m_b - 1) = 0$, which contradict each other; equivalently $m_b$ must equal $-m_t = -2$. So the proposed set cannot exist. A ladder containing $m = 2$ has a top $l \\ge 2$ and runs down to $-l$; the smallest is $l = 2$, with the five states $m = -2, -1, 0, 1, 2$ and $L^2 = 6\\hbar^2$.'
      }
    ],
    keyIdeas: [
      'In $\\ket{\\lambda\\,m}$, $(\\lambda - m^2)\\hbar^2 = \\expval{L_x^2} + \\expval{L_y^2} \\ge 0$, so $m^2 \\le \\lambda$ and the ladder must end: $L_+\\ket{\\text{top}} = 0$, $L_-\\ket{\\text{bottom}} = 0$.',
      'The products $L_\\mp L_\\pm = L^2 - L_z^2 \\mp \\hbar L_z$, applied at the ends, give $\\lambda = m_t(m_t + 1) = m_b(m_b - 1)$, so $m_b = -m_t \\equiv -l$ and $L^2 = l(l+1)\\hbar^2$, with $m = -l, \\dots, l$.',
      'Because the ladder climbs in whole steps, $2l$ is a whole number. The argument uses only the commutation relations, so it holds for any angular momentum: orbital motion uses only $l = 0, 1, 2, \\dots$, while a general angular momentum, written $j$ ($s$ for spin), may also take $\\tfrac12, \\tfrac32, \\dots$',
      'Each step has size $\\hbar\\sqrt{l(l+1) - m(m\\pm1)} = \\hbar\\sqrt{(l \\mp m)(l \\pm m + 1)}$, largest in the middle of the ladder.',
      'The vector model draws $\\vb L$ on a cone with $\\cos\\theta = m/\\sqrt{l(l+1)}$; $\\expval{L_x} = 0$ and $\\expval{L_x^2} = \\tfrac{\\hbar^2}{2}[l(l+1) - m^2]$. The cone shows what is known, not a motion.'
    ],
    equations: [
      { label: 'Products of ladder operators', tex: 'L_\\mp L_\\pm = L^2 - L_z^2 \\mp \\hbar L_z' },
      { label: 'Eigenvalues', tex: 'L^2 = l(l+1)\\hbar^2, \\quad L_z = m\\hbar, \\quad m = -l, -l + 1, \\dots, l' },
      { label: 'Allowed values', tex: 'l = 0, 1, 2, \\dots \\ \\text{(orbital)}, \\qquad j = 0, \\tfrac12, 1, \\tfrac32, \\dots \\ \\text{(any angular momentum)}' },
      { label: 'Ladder steps', tex: 'L_\\pm\\ket{l\\,m} = \\hbar\\sqrt{l(l+1) - m(m\\pm1)}\\,\\ket{l,\\,m\\pm1}' },
      { label: 'Vector model', tex: '\\cos\\theta = \\frac{m}{\\sqrt{l(l+1)}}, \\quad \\expval{L_x^2} = \\frac{\\hbar^2}{2}\\big[l(l+1) - m^2\\big]' }
    ],
    terms: [
      { term: 'Multiplet', def: 'The $2l + 1$ states $\\ket{l\\,m}$, $m = -l, \\dots, l$, that share one value of $L^2$ and are connected by the ladder operators.' },
      { term: 'Top and bottom rungs', def: 'The states $\\ket{l\\,l}$ and $\\ket{l,-l}$, on which $L_+$ and $L_-$ give zero.' },
      { term: 'Half-integer angular momentum', def: 'Values $j = \\tfrac12, \\tfrac32, \\dots$ of a general angular momentum quantum number $j$, allowed by the commutation relations but not by single-valued orbital wave functions. They describe spin, whose quantum number is written $s$.' },
      { term: 'Vector model', def: 'A picture of $\\ket{l\\,m}$ as an arrow of length $\\sqrt{l(l+1)}\\,\\hbar$ on a cone with $z$ component $m\\hbar$; the cone stands for the components that are not sharp.' }
    ],
    further: ['The same algebra holds for any operators with the commutation relations of angular momentum, which is why Lessons 4.11 to 4.14 can treat spin and the addition of angular momenta with these tools.']
  });
})();
