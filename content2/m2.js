/* Part I · Unit M2 · Probability: averages, spread, densities, and the Gaussian. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared helpers for this unit's canvas scenes ----------
  const since = (s, k) => (s.cue >= k ? s.T - s.cues[k] : -1);
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // a die face with n pips, centered at (cx, cy), drawn on the stage
  function dieFace(g, cx, cy, size, n, alpha) {
    const ctx = g.ctx, c = g.c, r = size * 0.16, x = cx - size / 2, y = cy - size / 2;
    if (alpha !== undefined && alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, size, size, r); else ctx.rect(x, y, size, size);
    ctx.fillStyle = c.panel; ctx.fill(); ctx.lineWidth = Math.max(1.5, size * 0.035); ctx.strokeStyle = c.fg3; ctx.stroke();
    ctx.fillStyle = c.fg;
    (PIPS[n] || []).forEach(q => { ctx.beginPath(); ctx.arc(cx + q[0] * size * 0.27, cy + q[1] * size * 0.27, size * 0.085, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  const twoDice = j => (6 - Math.abs(j - 7)) / 36;

  // =====================================================================================
  // M2.1  Probability and averages
  // =====================================================================================
  QM.lesson({
    id: 'm2l1',
    title: 'Probability and averages',
    hook: 'Outcomes, probabilities that add to one, and the average you would get over many trials.',
    objectives: [
      'List the outcomes of a simple random experiment, give each a probability, and check that the probabilities add to one.',
      'Compute the average $\\langle x\\rangle = \\sum_x x\\,P(x)$ and say what it predicts about many trials, and what it does not.',
      'Average a function of the outcome, $\\langle f(x)\\rangle = \\sum_x f(x)\\,P(x)$, and see that $\\langle x^2\\rangle$ differs from $\\langle x\\rangle^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M2.1', title: 'Probability and averages', sub: 'Outcomes, probabilities that add to one, and the long-run average' },
        say: ['Welcome to the second unit of the mathematics part.', 'Quantum mechanics almost never predicts the result of a single measurement. It predicts the probability of each possible result.', 'So we need the language of probability. This lesson starts with the simplest case: a short list of possible outcomes.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Outcomes and their probabilities', 'The rule that probabilities add to one', 'Probability as a long-run fraction of many trials', 'The average, a weighted sum $\\langle x\\rangle = \\sum_x x\\,P(x)$', 'Averages of functions, and two dice'] },
        say: ['Here is the plan.', 'We start with outcomes and their probabilities.', 'We meet the one rule every list of probabilities obeys.', 'We see what a probability means, as a fraction of many trials.', 'Then we define the average, which quantum mechanics calls an expectation value.', 'Finally we average functions of the outcome, and roll two dice.'],
        hold: 1
      },
      {
        section: 'Outcomes and probabilities',
        show: {
          type: 'canvas', title: 'One die, six outcomes',
          draw(g, s) {
            const c = g.c, X0 = 315, X1 = 965, step = 130;
            for (let k = 1; k <= 6; k++) {
              const a = g.ease((s.T - 0.15 * (k - 1)) / 0.4), cx = X0 + step * (k - 1);
              dieFace(g, cx, 182, 74, k, a);
              g.text('x = ' + k, cx, 244, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: a });
            }
            // the probability scale, from never to always
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const y = 312;
              g.line(X0, y, X1, y, { color: c.fg3, width: 2, alpha: a1 });
              [[X0, '0', 'never'], [X1, '1', 'always']].forEach(t => {
                g.line(t[0], y - 9, t[0], y + 9, { color: c.fg2, width: 2, alpha: a1 });
                g.text(t[1], t[0], y + 28, { font: 'mono', size: 19, color: c.fg, align: 'center', alpha: a1 });
                g.text(t[2], t[0], y + 52, { size: 18, color: c.fg2, align: 'center', alpha: a1 });
              });
              const a2 = g.alpha(s, 2);
              if (a2 > 0) {
                const xp = X0 + (X1 - X0) / 6;
                g.dot(xp, y, { r: 9, color: c.gold, alpha: a2 });
                g.tex('p16', 'P(x) = \\tfrac16 \\text{ for every face}', xp + 18, y - 26, { size: 24, color: c.gold, anchor: 'w', alpha: a2 });
              }
            }
            // the bar chart: the whole distribution at once
            const t3 = since(s, 3);
            if (t3 >= 0) {
              const F = g.frame(250, 418, 780, 170, [0.5, 6.5], [0, 0.23]);
              const a3 = g.alpha(s, 3);
              g.grid(F, { yticks: [0, 1 / 6], fmtY: v => (v === 0 ? '0' : '1/6'), xticks: [1, 2, 3, 4, 5, 6], alpha: a3 });
              for (let k = 1; k <= 6; k++) {
                const u = g.U.easeInOut((t3 - 0.1 * (k - 1)) / 0.7);
                if (u <= 0) continue;
                const p = u / 6;
                g.rect(F.X(k) - 34, F.Y(p), 68, F.Y(0) - F.Y(p), { fill: c.purple, alpha: 0.85 });
              }
              g.tex('Px', 'P(x)', F.x - 12, F.y - 6, { size: 24, color: c.fg2, anchor: 'e', alpha: a3 });
              g.md('dist', 'One bar per outcome, with height $P(x)$: a **probability distribution**.', 640, 648, { size: 23, color: c.fg2, alpha: g.alpha(s, 3, 1.2) });
            }
          }
        },
        say: ['Roll an ordinary die. There are six possible outcomes, the numbers one to six. We call the outcome x.', 'A probability is a number from zero to one attached to an outcome. Zero means never, and one means always.', 'On a fair die every face is equally likely, so each gets probability one sixth. We write P of x for the probability of outcome x.', 'A bar chart shows the whole list at once, with one bar of height P of x for each outcome. This list is called a probability distribution.'],
        hold: 0.5
      },
      {
        show: {
          type: 'eq', title: 'Probabilities add to one',
          lines: [
            { tex: 'P(\\text{even}) = P(2) + P(4) + P(6) = \\tfrac16 + \\tfrac16 + \\tfrac16 = \\tfrac12', note: 'outcomes that cannot happen together: their probabilities add', at: 1 },
            { tex: 'P(\\text{any face}) = P(1) + P(2) + \\cdots + P(6) = 1', note: 'some face always shows', at: 2 },
            { tex: '\\sum_x P(x) = 1', note: 'normalization; $\\sum_x$ means: add one term for each outcome $x$', at: 3, box: true }
          ]
        },
        say: ['Probabilities combine by a simple rule.', 'Two faces cannot show at once, so the chance of one or the other is the sum of their chances. The chance of an even number is three sixths, one half.', 'The chance of getting some face is one, because that is certain. It is also the sum of all six probabilities.', 'So the probabilities of all the outcomes add to one. This is called normalization. The capital sigma means a sum, with one term for each outcome x.', 'In words: something must happen, and the probabilities share out that certainty.'],
        hold: 1.2,
        ask: { q: 'A spinner can stop on red, blue, or green, and nothing else. $P(\\text{red}) = 0.5$ and $P(\\text{blue}) = 0.3$. What is $P(\\text{green})$?', choices: ['$0.2$', '$0.8$', '$0.3$', 'It cannot be found from this information'], answer: 0, explain: 'The three probabilities must add to 1: $0.5 + 0.3 + P(\\text{green}) = 1$, so $P(\\text{green}) = 0.2$.' }
      },
      {
        section: 'Probability as a long-run fraction',
        show: { type: 'sim', title: 'What one sixth means: many rolls', sim: 'm2Dice', config: { die: 'fair', show: 'freq', seed: 12, plan: [[1, 1.0], [3, 'fast']] }, rect: { x: 120, y: 130, w: 1040, h: 540 } },
        say: ['What does one sixth actually mean? It does not promise exactly one three in every six rolls.', 'It is a statement about many rolls. Here a die is rolled again and again, and each bar shows the fraction of the rolls so far that gave that face.', 'After a dozen rolls the fractions are ragged. One face has not come up at all.', 'After thousands of rolls, every bar settles close to the purple line at one sixth.', 'In words: a probability is the fraction of trials that give the outcome, in the long run.'],
        hold: 1.2
      },
      {
        section: 'The average',
        show: {
          type: 'eq', title: 'The average of many rolls',
          lines: [
            { tex: '\\text{average of } N \\text{ rolls} = \\frac{\\text{sum of all the results}}{N}', at: 1 },
            { tex: '= \\frac{1\\cdot n_1 + 2\\cdot n_2 + \\cdots + 6\\cdot n_6}{N}', note: '$n_x$ is the number of rolls that gave $x$', at: 2 },
            { tex: '= 1\\cdot\\frac{n_1}{N} + 2\\cdot\\frac{n_2}{N} + \\cdots + 6\\cdot\\frac{n_6}{N}', note: 'split the fraction into six pieces', at: 3 },
            { tex: '\\longrightarrow\\; 1\\cdot P(1) + 2\\cdot P(2) + \\cdots + 6\\cdot P(6)', note: 'as $N$ grows, each fraction $n_x/N$ approaches $P(x)$', at: 4, box: true }
          ]
        },
        say: ['Now the average. Suppose we roll the die N times, for some large number N.', 'The average of the rolls is the sum of all the results, divided by N.', 'Group equal results together. If face x came up n sub x times, those rolls add x times n sub x to the sum.', 'Split the big fraction into six pieces. Each piece is a face value times the fraction of rolls that gave it.', 'As N grows, each fraction approaches the probability of its face. So the average approaches one times P of one, plus two times P of two, and so on up to six.']
      },
      {
        show: {
          type: 'eq', title: 'The average, or expectation value',
          lines: [
            { tex: '\\langle x\\rangle = \\sum_x x\\,P(x)', at: 0, box: true },
            { tex: '\\text{mean} \\;=\\; \\text{expected value} \\;=\\; \\text{expectation value}', note: 'three names, one weighted sum', at: 1 },
            { tex: '\\langle x\\rangle = 1\\cdot\\tfrac16 + 2\\cdot\\tfrac16 + 3\\cdot\\tfrac16 + 4\\cdot\\tfrac16 + 5\\cdot\\tfrac16 + 6\\cdot\\tfrac16', note: 'the fair die', at: 2 },
            { tex: '= \\frac{1 + 2 + 3 + 4 + 5 + 6}{6} = \\frac{21}{6} = 3.5', at: 3 }
          ]
        },
        say: ['That sum is the average of the distribution, written as x between angle brackets.', 'It is also called the mean, the expected value, and in quantum mechanics, the expectation value.', 'For a fair die, every face has the same weight, one sixth.', 'One plus two, up through six, makes twenty-one. Divided by six, that is three and a half.', 'In words: multiply each outcome by its probability, then add. Likely outcomes count for more, and unlikely ones for less.'],
        hold: 1.5
      },
      {
        show: { type: 'sim', title: 'The running average settles at 3.5', sim: 'm2Dice', config: { die: 'fair', show: 'both', split: 0.44, seed: 26, plan: [[0, 2.5], [1, 'fast']] }, rect: { x: 120, y: 130, w: 1040, h: 540 } },
        say: ['Let us test that against experiment. The lower graph follows the average of all the rolls so far.', 'Early on it swings around. After many rolls it settles onto three and a half, the gold line.', 'Yet no single roll can ever show three and a half. The average need not be a possible outcome. It describes the long run, not the next roll.'],
        hold: 1,
        ask: { q: 'A fair coin scores 1 for heads and 0 for tails. Which statement is right?', choices: ['Each toss scores 0.5', 'The average score over many tosses approaches 0.5', 'Exactly one of every two tosses is heads', '0.5 is the most likely score'], answer: 1, explain: 'Each toss scores 0 or 1, never 0.5. The average $\\langle x\\rangle = 0\\cdot\\tfrac12 + 1\\cdot\\tfrac12 = 0.5$ describes many tosses, and the tosses do not have to alternate.' }
      },
      {
        show: {
          type: 'eq', title: 'A loaded die',
          lines: [
            { tex: 'P(6) = 0.5, \\qquad P(1) = P(2) = P(3) = P(4) = P(5) = 0.1', at: 1 },
            { tex: '5 \\times 0.1 + 0.5 = 1', note: 'normalized', at: 2 },
            { tex: '\\langle x\\rangle = 1(0.1) + 2(0.1) + 3(0.1) + 4(0.1) + 5(0.1) + 6(0.5)', at: 3 },
            { tex: '= 0.1 + 0.2 + 0.3 + 0.4 + 0.5 + 3.0 = 4.5', at: 4, box: true }
          ]
        },
        say: ['Averages get more interesting when the outcomes are not equally likely.', 'This loaded die shows a six half the time, and each other face one time in ten.', 'First, check normalization. Five faces at zero point one make zero point five, and the six adds zero point five more. The total is one.', 'Now weight each face by its probability.', 'The products are zero point one, zero point two, zero point three, zero point four, zero point five, and three. They add to four and a half.']
      },
      {
        show: { type: 'sim', title: 'The average is the balance point', sim: 'm2Bars', config: { preset: 'fair', ymax: 0.6 }, cues: { 2: { preset: 'loaded', from: 2, dur: 1.8 } }, rect: { x: 160, y: 130, w: 960, h: 540 } },
        say: ['There is a picture behind this number. Stand each probability on a beam as a weight, at the position of its outcome.', 'For the fair die the weights are equal, so the beam balances at its middle, three and a half, at the gold triangle.', 'Now load the die. Much of the weight moves onto the six.', 'To keep the beam level, the balance point must move right, to four and a half, the average we just computed.', 'In words: the average is the balance point of the distribution. A heavy weight far out pulls it toward itself.'],
        hold: 1
      },
      {
        section: 'Averages of functions',
        show: {
          type: 'eq', title: 'The average of a function of $x$',
          lines: [
            { tex: '\\langle f(x)\\rangle = \\sum_x f(x)\\,P(x)', at: 1, box: true },
            { tex: '\\langle x^2\\rangle = 1\\cdot\\tfrac16 + 4\\cdot\\tfrac16 + 9\\cdot\\tfrac16 + 16\\cdot\\tfrac16 + 25\\cdot\\tfrac16 + 36\\cdot\\tfrac16', note: 'fair die, $f(x) = x^2$', at: 2 },
            { tex: '= \\frac{91}{6} \\approx 15.17', at: 3 },
            { tex: '\\langle x\\rangle^2 = 3.5^2 = 12.25 \\;\\ne\\; \\langle x^2\\rangle', note: 'the average of the square is not the square of the average', at: 4 }
          ]
        },
        say: ['Often we care about a quantity computed from the outcome, some function f of x.', 'Its average follows the same pattern: weight each value of f by the probability of its outcome, then add.', 'Take f of x equal to x squared, on a fair die. The squares are one, four, nine, sixteen, twenty-five, and thirty-six, each with weight one sixth.', 'They add to ninety-one, so the average of x squared is ninety-one sixths, about fifteen point one seven.', 'But the square of the average is three and a half squared, twelve point two five. The next lesson turns that gap into a measure of spread.'],
        hold: 1
      },
      {
        section: 'Two dice',
        show: {
          type: 'canvas', title: 'Two dice: thirty-six equally likely pairs',
          draw(g, s) {
            const c = g.c, x0 = 330, y0 = 178, cs = 62;
            const ctx = g.ctx;
            // illustration: one pair and its total
            const a0 = g.alpha(s, 0);
            dieFace(g, 850, 222, 62, 3, a0);
            dieFace(g, 930, 222, 62, 4, a0);
            g.tex('pair', '3 + 4 = 7', 990, 222, { size: 30, anchor: 'w', alpha: a0 });
            // the grid of 36 pairs
            const t1 = since(s, 1);
            if (t1 >= 0) {
              const a1 = g.alpha(s, 1);
              g.text('second die', x0 + 3 * cs, y0 - 46, { font: 'heading', size: 18, color: c.fg2, align: 'center', alpha: a1 });
              ctx.save(); ctx.globalAlpha = a1; ctx.translate(x0 - 52, y0 + 3 * cs); ctx.rotate(-PI / 2);
              ctx.font = '700 18px Urbanist, system-ui, sans-serif'; ctx.fillStyle = c.fg2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('first die', 0, 0); ctx.restore();
              for (let k = 1; k <= 6; k++) {
                g.text(String(k), x0 + (k - 0.5) * cs, y0 - 18, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: a1 });
                g.text(String(k), x0 - 20, y0 + (k - 0.5) * cs, { font: 'mono', size: 19, color: c.fg2, align: 'center', alpha: a1 });
              }
              const hi = s.cue >= 3 ? g.alpha(s, 3) : 0;
              for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
                const a = g.ease((t1 - 0.06 * (i - 1) - 0.02 * (j - 1)) / 0.35);
                if (a <= 0) continue;
                const x = x0 + (j - 1) * cs, y = y0 + (i - 1) * cs, tot = i + j;
                const fill = tot === 7 ? c.gold : tot === 2 ? c.teal : null;
                g.rect(x + 2, y + 2, cs - 4, cs - 4, { fill: '#131315', alpha: a });
                if (fill && hi > 0) g.rect(x + 2, y + 2, cs - 4, cs - 4, { fill: fill, alpha: 0.55 * hi * a });
                g.rect(x + 2, y + 2, cs - 4, cs - 4, { color: '#2A2A30', width: 1.5, alpha: a });
                g.text(String(tot), x + cs / 2, y + cs / 2, { font: 'mono', size: 21, color: c.fg, align: 'center', alpha: a });
              }
              g.md('n36', '36 pairs, all equally likely: each has probability $\\tfrac{1}{36}$', 800, 330, { size: 23, color: c.fg2, anchor: 'w', width: 400, alpha: g.alpha(s, 1, 1.2) });
            }
            // equal totals along diagonals
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              for (let t = 3; t <= 11; t++) {
                const iA = Math.max(1, t - 6), iB = Math.min(6, t - 1);
                const xa = x0 + (t - iA - 0.5) * cs, ya = y0 + (iA - 0.5) * cs, xb = x0 + (t - iB - 0.5) * cs, yb = y0 + (iB - 0.5) * cs;
                g.line(xa + 14, ya - 14, xb - 14, yb + 14, { color: t === 7 ? c.gold : c.fg3, width: t === 7 ? 2.5 : 1.5, alpha: 0.6 * a2 });
              }
              g.md('diag', 'Equal totals lie along diagonals.', 800, 410, { size: 23, color: c.fg2, anchor: 'w', width: 400, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.tex('p7', 'P(7) = \\tfrac{6}{36} = \\tfrac16', 800, 482, { size: 28, color: c.gold, anchor: 'w', alpha: a3 });
              g.tex('p2', 'P(2) = \\tfrac{1}{36}', 800, 545, { size: 28, color: c.teal, anchor: 'w', alpha: a3 });
            }
          }
        },
        say: ['Now roll two dice and add them. The total runs from two to twelve, but the totals are not equally likely.', 'To see why, list every pair. Six faces on the first die and six on the second make thirty-six pairs, all equally likely for fair dice.', 'Each cell of the grid shows the total for one pair. Equal totals line up along diagonals.', 'A total of seven appears six times, so its probability is six thirty-sixths, or one sixth. A total of two appears only once.']
      },
      {
        show: {
          type: 'canvas', title: 'The distribution of the total',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 175, 720, 380, [1.4, 12.6], [0, 0.19]);
            g.grid(F, { yticks: [0, 0.05, 0.1, 0.15], xticks: false, fmtY: v => v.toFixed(2) });
            const a1 = g.alpha(s, 1);
            for (let j = 2; j <= 12; j++) {
              const p = twoDice(j), a = g.ease((s.T - 0.1 * (j - 2)) / 0.5);
              if (a <= 0) continue;
              g.rect(F.X(j - 0.36), F.Y(p * a), F.X(j + 0.36) - F.X(j - 0.36), F.Y(0) - F.Y(p * a), { fill: c.purple, alpha: 0.85 });
              g.text(String(j), F.X(j), F.Y(0) + 24, { font: 'mono', size: 18, color: c.fg2, align: 'center', alpha: a });
              g.text((6 - Math.abs(j - 7)) + '/36', F.X(j), F.Y(p) - 16, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: a });
            }
            g.text('total j', F.X(12.6), F.Y(0) + 54, { font: 'heading', size: 18, color: c.fg2, align: 'right' });
            g.text('P(j)', F.x, F.y - 24, { font: 'heading', size: 18, color: c.fg2 });
            g.tex('norm', '\\textstyle\\sum_j P(j) = \\frac{36}{36} = 1', 1050, 250, { size: 28, alpha: a1 });
            const a2 = g.alpha(s, 2);
            g.vline(F, 7, { color: c.gold, width: 3, alpha: a2, y0: 0, y1: twoDice(7) });
            g.tex('sum', '\\textstyle\\sum_j j \\times (\\text{count}) = 252', 1050, 345, { size: 26, color: c.fg2, alpha: a2 });
            g.tex('mean', '\\langle j\\rangle = \\frac{252}{36} = 7', 1050, 415, { size: 30, color: c.gold, alpha: a2 });
            g.tex('add', '= 3.5 + 3.5', 1050, 485, { size: 30, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Collect the counts into a distribution. The bars rise from one thirty-sixth at two to six thirty-sixths at seven, then fall again.', 'The counts add to thirty-six, so the probabilities add to one, as they must.', 'For the average, multiply each total by its count and add, to get two hundred fifty-two. Divided by thirty-six, the average total is seven.', 'That is the center of this symmetric distribution, and also three and a half plus three and a half. The second worked example shows why.']
      },
      {
        show: {
          type: 'cards', title: 'Why quantum mechanics needs this', cols: 3,
          cards: [
            { k: 'OUTCOMES', head: 'Measurement results', body: 'Measuring the energy of an atom gives one value from a list of allowed values.', at: 1 },
            { k: 'PROBABILITIES', head: 'Predicted by the theory', body: 'Quantum mechanics supplies the probability of each value, and they always add to one.', at: 2 },
            { k: 'AVERAGES', head: 'Expectation values', body: 'The average over many identical experiments is the weighted sum $\\langle E\\rangle = \\sum E\\,P(E)$.', at: 3 }
          ]
        },
        say: ['Why does a physics course need this?', 'Measure the energy of an atom, and the result is one of a list of allowed values, a little like the faces of a die.', 'Quantum mechanics supplies the probability of each value, and they add to one.', 'And the average over many identical experiments is the expectation value, the same weighted sum you met today.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A distribution lists outcomes $x$ and probabilities $P(x) \\ge 0$ that add to one: $\\sum_x P(x) = 1$.',
            'A probability is the long-run fraction of trials that give the outcome.',
            'The average $\\langle x\\rangle = \\sum_x x\\,P(x)$ is the long-run mean and the balance point. It need not be a possible outcome.',
            'Functions average the same way, $\\langle f(x)\\rangle = \\sum_x f(x)\\,P(x)$, and in general $\\langle x^2\\rangle \\ne \\langle x\\rangle^2$.'
          ]
        },
        say: ['To recap.', 'A probability distribution lists the outcomes and their probabilities, which add to one.', 'A probability is the long-run fraction of trials that give an outcome.', 'The average is the sum of each outcome times its probability: the long-run mean, and the balance point. It need not be a possible result.', 'Functions are averaged the same way. Next, the average of x squared becomes a measure of how spread out the results are.']
      }
    ],
    explore: [
      {
        sim: 'm2Dice', title: 'Rolling dice',
        config: { die: 'fair', rate: 4 },
        intro: 'Roll one fair die, a loaded die, or two dice. Each bar is the fraction of rolls that gave that result, and the purple marks are the exact probabilities. The lower graph follows the running average against the number of rolls.',
        tasks: [
          'With **One fair die**, turn off **Keep rolling**, press **Clear**, and press **+10** once. Before you look, predict whether every face has appeared. Then press **+1000** a few times and compare the bars with the purple line.',
          'Still with the fair die, roll a few thousand times and read **average of $x^2$**. Compare it with the square of the running average. Which is larger, and by about how much?',
          'Choose **Loaded die**. Read its probabilities from the purple marks and predict the exact average before you look at the readout. Then let it roll and watch the running average approach your prediction.',
          'Choose **Two dice: the total**. Predict the most likely total and the average total, then check both. Is the average a total you can actually roll here?'
        ]
      },
      {
        sim: 'm2Bars', title: 'Weights on a beam',
        config: { preset: 'fair', presets: ['fair', 'loaded', 'tight', 'extreme'], beam: true, sigma: false, sigmaToggle: false, readouts: ['tot', 'm', 'm2'] },
        intro: 'Each bar is the probability of one outcome. Drag the bars to build your own distribution; the other bars rescale so the total stays at one. The gold triangle under the beam is the balance point, which is the average $\\langle x\\rangle$.',
        tasks: [
          'Start from **Fair die** and drag the bar at 1 up to about 0.5. Before you let go, predict which way the balance point moves, and roughly where it ends up. Check with the $\\langle x\\rangle$ readout.',
          'Build a distribution with $\\langle x\\rangle = 3.5$ that is not the fair die. Then build one with $\\langle x\\rangle = 3.5$ that is not symmetric about 3.5. (Try weights on 1, 4, and 5.)',
          'Make the average as large as possible, then as small as possible. What do those distributions look like, and what are their averages?'
        ]
      }
    ],
    examples: [
      {
        title: 'A spinner with unequal sectors',
        prompt: 'A spinner is divided into four sectors labeled 1, 2, 3, and 4, with angles of 180°, 90°, 60°, and 30°. The pointer is equally likely to stop at any angle. Find the probability of each label, check normalization, and find the average label $\\langle x\\rangle$ and the average of $x^2$.',
        steps: [
          '**Probabilities from angles.** Each label’s probability is its share of the full turn: $P(1) = \\tfrac{180}{360} = \\tfrac12$, $P(2) = \\tfrac{90}{360} = \\tfrac14$, $P(3) = \\tfrac{60}{360} = \\tfrac16$, and $P(4) = \\tfrac{30}{360} = \\tfrac{1}{12}$.',
          '**Check normalization.** Over the common denominator 12: $\\tfrac{6}{12} + \\tfrac{3}{12} + \\tfrac{2}{12} + \\tfrac{1}{12} = \\tfrac{12}{12} = 1$.',
          '**Weight each outcome.** $\\langle x\\rangle = 1\\cdot\\tfrac12 + 2\\cdot\\tfrac14 + 3\\cdot\\tfrac16 + 4\\cdot\\tfrac{1}{12}$.',
          '**Simplify each term and add.** $\\langle x\\rangle = \\tfrac12 + \\tfrac12 + \\tfrac12 + \\tfrac13 = \\tfrac{11}{6} \\approx 1.83$.',
          '**Interpret.** The average is pulled toward 1, which owns half of the spinner. It is not a label the spinner can show.',
          '**A function of the outcome.** For $f(x) = x^2$: $\\langle x^2\\rangle = 1\\cdot\\tfrac12 + 4\\cdot\\tfrac14 + 9\\cdot\\tfrac16 + 16\\cdot\\tfrac{1}{12} = \\tfrac12 + 1 + \\tfrac32 + \\tfrac43 = \\tfrac{13}{3} \\approx 4.33$.',
          '**Compare.** $\\langle x\\rangle^2 = \\big(\\tfrac{11}{6}\\big)^2 = \\tfrac{121}{36} \\approx 3.36$, which is smaller than $\\langle x^2\\rangle$, just as for the die.'
        ],
        takeaway: 'Find every probability first and check that they add to one. After that, every average, of $x$ or of any $f(x)$, is one weighted sum.'
      },
      {
        title: 'Two dice, two ways',
        prompt: 'Two fair dice are rolled. Find the average total $\\langle j\\rangle$ in two ways: from the distribution of the total, and by averaging over the 36 equally likely pairs. Use the second way to show that the average of a sum is the sum of the averages.',
        steps: [
          '**The distribution of the total.** The number of pairs that give total $j$ is $6 - |j - 7|$, so $P(j) = \\dfrac{6 - |j - 7|}{36}$ for $j = 2, 3, \\dots, 12$.',
          '**Weight and add.** $\\langle j\\rangle = \\tfrac{1}{36}\\big(2\\cdot 1 + 3\\cdot 2 + 4\\cdot 3 + 5\\cdot 4 + 6\\cdot 5 + 7\\cdot 6 + 8\\cdot 5 + 9\\cdot 4 + 10\\cdot 3 + 11\\cdot 2 + 12\\cdot 1\\big)$.',
          '**Compute.** The products are 2, 6, 12, 20, 30, 42, 40, 36, 30, 22, and 12, which add to 252. So $\\langle j\\rangle = \\tfrac{252}{36} = 7$.',
          '**Second way: average over the pairs.** Call the two faces $a$ and $b$. Each of the 36 pairs has probability $\\tfrac{1}{36}$ and total $a + b$, so $\\langle j\\rangle = \\sum_{a=1}^{6}\\sum_{b=1}^{6} \\dfrac{a + b}{36}$.',
          '**Split the sum.** $\\langle j\\rangle = \\sum_a\\sum_b \\dfrac{a}{36} + \\sum_a\\sum_b \\dfrac{b}{36}$.',
          '**Do the inner sums.** In the first double sum, $a$ stays fixed while $b$ runs from 1 to 6, so the inner sum is $\\dfrac{6a}{36} = \\dfrac{a}{6}$. Then $\\sum_a \\dfrac{a}{6} = \\dfrac{21}{6} = 3.5$. The same argument, with the roles of $a$ and $b$ swapped, gives 3.5 for the second double sum.',
          '**Conclude.** $\\langle a + b\\rangle = 3.5 + 3.5 = 7 = \\langle a\\rangle + \\langle b\\rangle$, which agrees with the first way. The average of a sum is the sum of the averages.'
        ],
        takeaway: 'An average can be computed from the distribution of the quantity itself, or over the equally likely cases underneath it. Splitting a sum inside an average, $\\langle a + b\\rangle = \\langle a\\rangle + \\langle b\\rangle$, always works.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Normalization', prompt: 'A weather model gives three possibilities for tomorrow: sun with probability 0.55, clouds with probability 0.30, and rain. What must the probability of rain be?', answer: 0.15, tolAbs: 1e-6, hints: ['The three probabilities must add to 1.'], solution: '$0.55 + 0.30 + P(\\text{rain}) = 1$, so $P(\\text{rain}) = 1 - 0.85 = 0.15$. One of the three must happen, which is exactly what normalization says.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A short list', prompt: 'Each morning a café finds that 0, 1, or 2 of its espresso machines need repair, with probabilities 0.6, 0.3, and 0.1. What is the average number of machines needing repair, $\\langle x\\rangle$?', answer: 0.5, tolAbs: 1e-6, hints: ['Multiply each number of machines by its probability, then add.'], solution: '$\\langle x\\rangle = 0(0.6) + 1(0.3) + 2(0.1) = 0 + 0.3 + 0.2 = 0.5$. Over many mornings the café repairs half a machine per day on average, even though it never repairs half a machine on any single day.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Average of a function', prompt: 'A fair die is rolled, and you score $2x + 1$ points, where $x$ is the face that shows. What is your average score?', answer: 8, tolAbs: 1e-6, hints: ['List the six possible scores: 3, 5, 7, 9, 11, 13.', 'Each score has probability $\\tfrac16$.'], solution: 'The scores are 3, 5, 7, 9, 11, and 13, each with probability $\\tfrac16$. Their average is $\\tfrac{48}{6} = 8$. Check: this equals $2\\langle x\\rangle + 1 = 2(3.5) + 1 = 8$. For a straight-line function, you may average first and apply the function afterward.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'A loaded die', prompt: 'A small weight glued inside the face showing 1 makes that face land downward more often. Opposite faces of a die add to 7, so the 6 now lands upward with probability 0.30, while the 1 lands upward with probability only 0.05. The other four faces remain equally likely. Find $\\langle x\\rangle$.', answer: 4.125, tolAbs: 0.006, hints: ['Use normalization to find the probability of each of the faces 2, 3, 4, and 5.', 'Each is $(1 - 0.05 - 0.30)/4 = 0.1625$.'], solution: 'Normalization: $0.05 + 0.30 + 4p = 1$, so $p = 0.1625$ for each of the faces 2 through 5. Then $\\langle x\\rangle = 1(0.05) + (2 + 3 + 4 + 5)(0.1625) + 6(0.30) = 0.05 + 2.275 + 1.8 = 4.125$. The hidden weight raises the average from 3.5 by more than half a face.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Expected winnings', prompt: 'A game costs 3 tokens to play. You roll one fair die: a 6 wins 10 tokens, a 4 or a 5 wins 3 tokens, and anything else wins nothing. What is your average net gain per game, in tokens? Enter a loss as a negative number.', answer: -1 / 3, tolAbs: 0.005, hints: ['First find the average prize: $10\\cdot\\tfrac16 + 3\\cdot\\tfrac26 + 0\\cdot\\tfrac36$.', 'Then subtract the cost of playing.'], solution: 'Average prize $= 10\\cdot\\tfrac16 + 3\\cdot\\tfrac26 = \\tfrac{10}{6} + \\tfrac{6}{6} = \\tfrac{16}{6} \\approx 2.67$ tokens. Subtracting the 3-token cost gives an average net gain of $\\tfrac{16}{6} - 3 = -\\tfrac13 \\approx -0.33$ tokens per game. Over 300 games you should expect to be down about 100 tokens, even though half of all rolls win something.' },
      { id: 'p6', level: 2, type: 'multi', tag: 'Reading an average', prompt: 'A die is relabeled so that three of its faces show 2 and the other three show 5. Select all the statements that are true.', choices: ['$\\langle x\\rangle = 3.5$', 'A single roll can show 3.5', '$P(2) + P(5) = 1$', '$\\langle x^2\\rangle = 3.5^2 = 12.25$', 'Over 1000 rolls, the total of all the results is close to 3500'], answer: [0, 2, 4], hints: ['Each of the values 2 and 5 has probability $\\tfrac12$.', 'Compute $\\langle x^2\\rangle$ from the squares 4 and 25.'], solution: '$P(2) = P(5) = \\tfrac12$, which add to 1. $\\langle x\\rangle = 2\\cdot\\tfrac12 + 5\\cdot\\tfrac12 = 3.5$, but every roll shows 2 or 5, never 3.5. $\\langle x^2\\rangle = 4\\cdot\\tfrac12 + 25\\cdot\\tfrac12 = 14.5$, which is not $3.5^2 = 12.25$. The average of 1000 rolls is close to 3.5, so their total is close to $1000 \\times 3.5 = 3500$.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'Doubles move twice', prompt: 'In a board game you roll two fair dice and move forward by the total, except that on a double (both dice showing the same face) you move twice the total. What is your average move, in squares?', answer: 49 / 6, tol: 0.005, hints: ['Without the doubles rule, the average move would be the average total, 7.', 'A double adds its total a second time. The six doubles have totals 2, 4, 6, 8, 10, and 12, each with probability $\\tfrac{1}{36}$.'], solution: 'Write the move as the total plus a bonus, where the bonus equals the total on a double and 0 otherwise. The average of a sum is the sum of the averages, so $\\langle\\text{move}\\rangle = \\langle\\text{total}\\rangle + \\langle\\text{bonus}\\rangle$. The first term is 7. The bonus is nonzero only for the six doubles: $\\langle\\text{bonus}\\rangle = \\tfrac{1}{36}(2 + 4 + 6 + 8 + 10 + 12) = \\tfrac{42}{36} = \\tfrac76$. So $\\langle\\text{move}\\rangle = 7 + \\tfrac76 = \\tfrac{49}{6} \\approx 8.17$ squares. Check by brute force over the 36 pairs: the totals add to 252, the doubles add another 42, and $\\tfrac{294}{36} \\approx 8.17$.' },
      { id: 'p8', level: 3, type: 'open', tag: 'Shifting and scaling', prompt: 'Show that for any distribution and any constants $a$ and $b$, $\\langle ax + b\\rangle = a\\langle x\\rangle + b$. Point out the step where normalization is used.', hints: ['Start from $\\langle ax + b\\rangle = \\sum_x (ax + b)\\,P(x)$ and split the sum into two sums.', 'A constant can be taken outside a sum.'], solution: '$\\langle ax + b\\rangle = \\sum_x (ax + b)P(x) = \\sum_x ax\\,P(x) + \\sum_x b\\,P(x) = a\\sum_x x\\,P(x) + b\\sum_x P(x)$. The first sum is $\\langle x\\rangle$. The second sum is 1 by normalization, and that is where normalization is used. So $\\langle ax + b\\rangle = a\\langle x\\rangle + b$. Check with problem 3: $2(3.5) + 1 = 8$. The same shortcut fails for functions that are not straight lines: in general $\\langle x^2\\rangle \\ne \\langle x\\rangle^2$.' }
    ],
    keyIdeas: [
      'A probability distribution lists the possible outcomes $x$ with probabilities $P(x) \\ge 0$ that add to one.',
      'A probability is the fraction of trials that give the outcome, in the long run of many trials.',
      'The average, or expectation value, is the weighted sum $\\langle x\\rangle = \\sum_x x\\,P(x)$: the long-run mean of many trials and the balance point of the distribution. It need not be a possible outcome.',
      'Any function of the outcome is averaged the same way, $\\langle f(x)\\rangle = \\sum_x f(x)\\,P(x)$. In general $\\langle x^2\\rangle \\ne \\langle x\\rangle^2$.'
    ],
    equations: [
      { label: 'Normalization', tex: '\\sum_x P(x) = 1' },
      { label: 'Average (expectation value)', tex: '\\langle x\\rangle = \\sum_x x\\,P(x)' },
      { label: 'Average of a function', tex: '\\langle f(x)\\rangle = \\sum_x f(x)\\,P(x)' }
    ],
    terms: [
      { term: 'Outcome', def: 'One possible result of a random experiment, such as the face of a die.' },
      { term: 'Probability distribution', def: 'The list of possible outcomes together with their probabilities $P(x)$.' },
      { term: 'Normalization', def: 'The rule $\\sum_x P(x) = 1$: some outcome is certain to occur.' },
      { term: 'Relative frequency', def: 'The fraction of trials that give a particular outcome. Over many trials it approaches the probability.' },
      { term: 'Expectation value', def: 'The average $\\langle x\\rangle = \\sum_x x\\,P(x)$, also called the mean or the expected value: the long-run average over many trials.' }
    ],
    further: [
      'The next lesson, M2.2, measures how spread out a distribution is, using $\\langle x^2\\rangle$.',
      'C. M. Grinstead and J. L. Snell, *Introduction to Probability* (American Mathematical Society, free online), chapters 1 and 6.'
    ]
  });

  // =====================================================================================
  // M2.2  Spread: variance and standard deviation
  // =====================================================================================
  // Three dice with the same average, 3.5, and very different spreads.
  const DICE3 = [
    { name: 'Faces 3, 3, 3, 4, 4, 4', faces: [3, 3, 3, 4, 4, 4], p: [0, 0, 0.5, 0.5, 0, 0], sd: 0.5, sdTex: '\\sigma = 0.5' },
    { name: 'An ordinary die', faces: [1, 2, 3, 4, 5, 6], p: [1, 1, 1, 1, 1, 1].map(v => v / 6), sd: Math.sqrt(35 / 12), sdTex: '\\sigma \\approx 1.71' },
    { name: 'Faces 1, 1, 1, 6, 6, 6', faces: [1, 1, 1, 6, 6, 6], p: [0.5, 0, 0, 0, 0, 0.5], sd: 2.5, sdTex: '\\sigma = 2.5' }
  ];
  // o: { appear: [cue per panel], meanAt, distAt, sigmaAt: [cue per panel], captionAt }
  function drawThreeDice(g, s, o) {
    const c = g.c;
    DICE3.forEach((d, k) => {
      const a = g.alpha(s, o.appear[k]);
      if (a <= 0) return;
      const x0 = 100 + k * 370, F = g.frame(x0, 262, 320, 238, [0.4, 6.6], [0, 0.62]);
      g.text(d.name, x0 + 160, 150, { font: 'heading', size: 20, color: c.fg, align: 'center', alpha: a });
      d.faces.forEach((n, i) => dieFace(g, x0 + 160 + (i - 2.5) * 43, 198, 34, n, a));
      g.grid(F, { yticks: [0], ylabels: false, xticks: [1, 2, 3, 4, 5, 6], alpha: a });
      d.p.forEach((p, i) => { if (p > 0) g.rect(F.X(i + 1) - 17, F.Y(p), 34, F.Y(0) - F.Y(p), { fill: c.purple, alpha: 0.85 * a }); });
      const am = o.meanAt === undefined ? 0 : g.alpha(s, o.meanAt);
      if (am > 0) {
        const fx = F.X(3.5), yb = F.Y(0) + 26;
        g.poly([[fx, yb - 6], [fx - 11, yb + 10], [fx + 11, yb + 10]], { fill: c.gold, close: true, alpha: am });
        g.vline(F, 3.5, { color: c.gold, width: 2, alpha: 0.7 * am, y0: 0, y1: 0.6 });
      }
      const ad = o.distAt === undefined ? 0 : g.alpha(s, o.distAt);
      if (ad > 0 && k !== 1) {
        const y = F.Y(0.57), ends = k === 0 ? [3, 4] : [1, 6], lab = k === 0 ? '\\tfrac12' : '2\\tfrac12';
        ends.forEach((e, j) => {
          g.arrow(F.X(3.5), y, F.X(e), y, { color: c.coral, width: 2.5, head: 10, alpha: ad });
          g.tex('dist' + k + j, lab, (F.X(3.5) + F.X(e)) / 2, y - 20, { size: 22, color: c.coral, alpha: ad });
        });
      }
      if (o.sigmaAt) {
        const as = g.alpha(s, o.sigmaAt[k]);
        if (as > 0) {
          const y = F.Y(0.57), xa = F.X(3.5 - d.sd), xb = F.X(3.5 + d.sd);
          g.line(xa, y, xb, y, { color: c.teal, width: 3, alpha: as });
          g.line(xa, y - 9, xa, y + 9, { color: c.teal, width: 3, alpha: as });
          g.line(xb, y - 9, xb, y + 9, { color: c.teal, width: 3, alpha: as });
          g.tex('sd' + k, d.sdTex, x0 + 160, 572, { size: 28, color: c.teal, alpha: as });
        }
      }
    });
    if (o.captionAt !== undefined) g.md('cap3', 'Wanted: **one number** for the typical distance between a result and the average.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, o.captionAt) });
  }

  QM.lesson({
    id: 'm2l2',
    title: 'Spread: variance and standard deviation',
    hook: 'How far results typically land from the average, and the shortcut that makes it easy to compute.',
    objectives: [
      'Compute the deviations of a distribution from its average, and explain why their average is always zero.',
      'Compute the variance $\\sigma^2$ and the standard deviation $\\sigma$ of a discrete distribution, and say what $\\sigma$ means.',
      'Derive the shortcut $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$ and use it.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M2.2', title: 'Spread: variance and standard deviation', sub: 'How far results typically land from the average' },
        say: ['In the last lesson we found the average of a probability distribution.', 'But an average alone hides a lot. Two distributions can share the same average and look completely different.', 'This lesson builds one number that measures how spread out the results are. In quantum mechanics, that number is called the uncertainty.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Same average, different spread', 'Deviations from the average, and why they cancel', 'Variance and standard deviation', 'A shortcut: $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$', 'When the average is a value that rarely occurs'] },
        say: ['Here is the plan.', 'We compare three dice that share an average but behave very differently.', 'We measure how far each result lies from the average, and find that a plain average of those distances fails.', 'We fix it with squares, which gives the variance and the standard deviation.', 'We derive a shortcut that makes the variance easy to compute.', 'And we look at a distribution whose average is a value that almost never occurs.'],
        hold: 1
      },
      {
        section: 'Same average, different spread',
        show: { type: 'canvas', title: 'Three dice with the same average', draw(g, s) { drawThreeDice(g, s, { appear: [0, 1, 2], meanAt: 3, distAt: 4, captionAt: 5 }); } },
        say: ['Here are three dice. The first has faces three, three, three, four, four, four.', 'The second is an ordinary die.', 'The third has faces one, one, one, six, six, six.', 'All three have the same average, three and a half. For the first die, check it: half the time three, and half the time four.', 'Yet they behave very differently. Rolls of the first die always land half a step from the average. Rolls of the third always land two and a half steps away.', 'We want one number that captures this: how far, typically, a result lands from the average.']
      },
      {
        section: 'Deviations',
        show: {
          type: 'eq', title: 'Deviations from the average',
          lines: [
            { tex: 'x - \\langle x\\rangle', note: 'the deviation: distance from the average, with a sign', at: 1 },
            { tex: 'x - 3.5: \\quad -2.5,\\;\\; -1.5,\\;\\; -0.5,\\;\\; +0.5,\\;\\; +1.5,\\;\\; +2.5', note: 'the ordinary die', at: 2 },
            { tex: '\\tfrac16\\big(-2.5 - 1.5 - 0.5 + 0.5 + 1.5 + 2.5\\big) = 0', note: 'their average', at: 3 }
          ]
        },
        say: ['To measure spread, start by asking how far each outcome lies from the average.', 'Subtract the average from the outcome. The result is called the deviation. It is a distance from the average, with a sign attached.', 'For the ordinary die, with average three and a half, the deviations run from minus two and a half up to plus two and a half.', 'A natural first idea is to average the deviations. But here they cancel in pairs, and their average is exactly zero.']
      },
      {
        show: {
          type: 'eq', title: 'The average deviation is always zero',
          lines: [
            { tex: '\\big\\langle x - \\langle x\\rangle \\big\\rangle = \\sum_x \\big(x - \\langle x\\rangle\\big)\\,P(x)', at: 1 },
            { tex: '= \\sum_x x\\,P(x) \\;-\\; \\langle x\\rangle \\sum_x P(x)', note: 'split the sum; the constant $\\langle x\\rangle$ comes outside', at: 2 },
            { tex: '= \\langle x\\rangle - \\langle x\\rangle \\cdot 1 = 0', note: 'the first sum is $\\langle x\\rangle$; the second is 1, by normalization', at: 3, box: true }
          ]
        },
        say: ['This is no accident. It happens for every distribution, and the proof takes three lines.', 'Write the average of the deviation as a sum over outcomes, with each deviation weighted by its probability.', 'Split it into two sums. The average of x is just a number, so it comes outside the second sum.', 'The first sum is the average of x, and the second sum is one, by normalization. They cancel, leaving zero.', 'In words: the average is exactly the point where the deviations above and below cancel. So the average deviation can never measure spread.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Square first, then average',
          lines: [
            { tex: '\\sigma^2 = \\big\\langle (x - \\langle x\\rangle)^2 \\big\\rangle = \\sum_x \\big(x - \\langle x\\rangle\\big)^2\\,P(x)', note: 'the variance: the average squared deviation', at: 1, box: true },
            { tex: '\\sigma = \\sqrt{\\sigma^2}', note: 'the standard deviation, in the same units as $x$', at: 2 }
          ]
        },
        say: ['The fix is to remove the signs before averaging. Squaring does that: a squared deviation is never negative, so nothing can cancel.', 'The average of the squared deviation is called the variance. It is written sigma squared, using the Greek letter sigma.', 'Squaring also squares the units. If x is in meters, the variance is in square meters, and its square root, sigma, is back in meters. Sigma is called the standard deviation.', 'In words: sigma is a typical distance between a single result and the average.'],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'The spread of an ordinary die',
          lines: [
            { tex: '(x - 3.5)^2: \\quad 6.25,\\;\\; 2.25,\\;\\; 0.25,\\;\\; 0.25,\\;\\; 2.25,\\;\\; 6.25', note: 'square each deviation', at: 1 },
            { tex: '\\sigma^2 = \\tfrac16\\big(6.25 + 2.25 + 0.25 + 0.25 + 2.25 + 6.25\\big) = \\tfrac{17.5}{6} \\approx 2.92', at: 2 },
            { tex: '\\sigma = \\sqrt{2.92} \\approx 1.71', at: 3, box: true }
          ]
        },
        say: ['Let us compute it for the ordinary die.', 'Square each deviation. Two and a half squared is six point two five, one and a half squared is two point two five, and one half squared is zero point two five.', 'Each square has weight one sixth. The squares add to seventeen point five, so the variance is seventeen point five sixths, about two point nine two.', 'The standard deviation is its square root, about one point seven one.', 'So rolls of an ordinary die typically land about one point seven steps from three and a half. Some land closer, at three or four, and some farther, at one or six.'],
        hold: 1
      },
      {
        show: { type: 'canvas', title: 'One number ranks the spreads', draw(g, s) { drawThreeDice(g, s, { appear: [0, 0, 0], meanAt: 0, sigmaAt: [1, 3, 2] }); } },
        say: ['Now return to the three dice, and compute sigma for each.', 'For the first die, every result lies exactly one half from the average, so every squared deviation is one quarter. The variance is one quarter, and sigma is one half.', 'For the third die, every result lies two and a half from the average, so sigma is two and a half.', 'The ordinary die sits in between, at about one point seven one. One number now ranks the three dice by spread.'],
        ask: { q: 'A die has faces 2, 2, 2, 5, 5, 5. What is its standard deviation $\\sigma$?', choices: ['$0$', '$1.5$', '$2.25$', '$3.5$'], answer: 1, explain: 'The average is 3.5 and every result lies 1.5 from it, so every squared deviation is 2.25. The variance is $2.25$ and $\\sigma = \\sqrt{2.25} = 1.5$. The value 2.25 is the variance, not the standard deviation.' }
      },
      {
        section: 'A shortcut',
        show: {
          type: 'eq', title: 'Expanding the square', size: 'sm',
          lines: [
            { tex: '\\mu \\equiv \\langle x\\rangle', note: 'a fixed number, once the distribution is given', at: 1 },
            { tex: '\\sigma^2 = \\sum_x (x - \\mu)^2\\,P(x)', note: 'the definition', at: 2 },
            { tex: '= \\sum_x \\big(x^2 - 2\\mu x + \\mu^2\\big)\\,P(x)', note: 'expand the square', at: 3 },
            { tex: '= \\sum_x x^2\\,P(x) \\;-\\; 2\\mu \\sum_x x\\,P(x) \\;+\\; \\mu^2 \\sum_x P(x)', note: 'three sums; the constants come outside', at: 4 }
          ]
        },
        say: ['Computing every deviation is tedious. There is a shortcut, and deriving it is good practice with sums.', 'To keep the algebra readable, write mu, the Greek letter, for the average of x. Once the distribution is known, mu is a fixed number.', 'Start from the definition: the sum of x minus mu, squared, times P of x.', 'Expand the square: x squared, minus two mu x, plus mu squared.', 'Split the sum into three sums. In each one, the constants come outside: two mu from the middle sum, and mu squared from the last.']
      },
      {
        show: {
          type: 'eq', title: 'Recognize each sum', size: 'sm',
          lines: [
            { tex: '\\sigma^2 = \\sum_x x^2\\,P(x) \\;-\\; 2\\mu \\sum_x x\\,P(x) \\;+\\; \\mu^2 \\sum_x P(x)', note: 'from the last step', at: 0 },
            { tex: '\\sum_x x^2\\,P(x) = \\langle x^2\\rangle', note: 'the average of $x^2$', at: 1 },
            { tex: '\\sum_x x\\,P(x) = \\mu', note: 'the average of $x$', at: 2 },
            { tex: '\\sum_x P(x) = 1', note: 'normalization', at: 3 },
            { tex: '\\sigma^2 = \\langle x^2\\rangle - 2\\mu^2 + \\mu^2 = \\langle x^2\\rangle - \\langle x\\rangle^2', at: 4, box: true }
          ]
        },
        say: ['We left off with three sums. Now recognize each one.', 'The first sum is the average of x squared.', 'In the second, the sum of x times P of x is the average, mu. So the middle term is minus two mu times mu.', 'The third sum is one, by normalization, so the last term is just mu squared.', 'Collect the terms: minus two mu squared plus mu squared leaves minus mu squared. The variance is the average of x squared, minus the square of the average.', 'In words: the variance is the gap between the average of the square and the square of the average. That gap is never negative, because the variance is an average of squares.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'The shortcut, tested on the die',
          lines: [
            { tex: '\\langle x^2\\rangle = \\frac{1 + 4 + 9 + 16 + 25 + 36}{6} = \\frac{91}{6}', note: 'from Lesson M2.1', at: 1 },
            { tex: '\\langle x\\rangle^2 = \\Big(\\frac72\\Big)^2 = \\frac{49}{4}', at: 2 },
            { tex: '\\sigma^2 = \\frac{91}{6} - \\frac{49}{4} = \\frac{182}{12} - \\frac{147}{12} = \\frac{35}{12} \\approx 2.92', note: 'common denominator 12', at: 3, box: true }
          ]
        },
        say: ['Let us test the shortcut on the ordinary die.', 'In the last lesson we found the average of x squared: ninety-one sixths.', 'The square of the average is seven halves squared, which is forty-nine quarters.', 'Subtract over the common denominator twelve: one hundred eighty-two twelfths minus one hundred forty-seven twelfths leaves thirty-five twelfths, about two point nine two.', 'That matches the direct computation exactly. The shortcut needs only two averages, and no deviations at all.']
      },
      {
        section: 'An average that rarely occurs',
        show: { type: 'sim', title: 'Two humps: the average sits in the valley', sim: 'm2Bars', config: { preset: 'twohump', ymax: 0.3 }, cues: { 2: { sigma: true, sigmaFrom: 2 } }, rect: { x: 140, y: 130, w: 1000, h: 540 } },
        say: ['One more caution about averages. Here is a distribution with two humps, one near three and one near seven.', 'It is symmetric, so its average is five, the balance point. Yet five is the least likely outcome of all.', 'Its standard deviation is about two and a half. The teal bracket spans the average plus or minus sigma, and most results land near its ends, not in its middle.', 'So for this distribution, neither number describes a typical single result. The average and sigma summarize many results, and the full distribution says more than either one.'],
        hold: 1,
        ask: { q: 'A measurement gives $+1$ or $-1$, each with probability $\\tfrac12$. What are $\\langle x\\rangle$ and $\\sigma$?', choices: ['$\\langle x\\rangle = 0$ and $\\sigma = 0$', '$\\langle x\\rangle = 0$ and $\\sigma = 1$', '$\\langle x\\rangle = 1$ and $\\sigma = 1$', '$\\langle x\\rangle = 0$ and $\\sigma = 2$'], answer: 1, explain: 'The average is $(+1)\\tfrac12 + (-1)\\tfrac12 = 0$, a value that never occurs. Every result lies 1 from it, so $\\sigma^2 = 1$ and $\\sigma = 1$. A zero average does not mean zero spread.' }
      },
      {
        show: {
          type: 'cards', title: 'Why spread matters in quantum mechanics', cols: 3,
          cards: [
            { k: 'UNCERTAINTY', head: 'is a standard deviation', body: 'The uncertainty $\\sigma_x$ in a particle’s position is the spread of the results of many identical measurements.', at: 1 },
            { k: 'THE SHORTCUT', head: 'is how it is computed', body: '$\\sigma_x^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$ appears in nearly every uncertainty calculation in this course.', at: 2 },
            { k: 'ZERO SPREAD', head: 'means a definite value', body: '$\\sigma = 0$ only when every possible result equals the average.', at: 3 }
          ]
        },
        say: ['Why does spread matter so much in quantum mechanics?', 'The uncertainty in a particle’s position is a standard deviation: the spread of results over many identical measurements.', 'It is almost always computed with the shortcut, the average of x squared minus the square of the average.', 'And zero spread has a special meaning. Sigma is zero only when every possible result equals the average, so the quantity has one definite value.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A deviation is $x - \\langle x\\rangle$. Its average is always zero.',
            'The variance is the average squared deviation, $\\sigma^2 = \\langle (x - \\langle x\\rangle)^2\\rangle$; the standard deviation $\\sigma$ is its square root.',
            'Shortcut: $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$, from expanding the square and using normalization.',
            'The average need not be a likely result. The full distribution says more than its summaries.'
          ]
        },
        say: ['To recap.', 'A deviation is an outcome minus the average, and the average deviation is always zero.', 'The variance is the average squared deviation, and the standard deviation is its square root: a typical distance from the average.', 'The shortcut says the variance equals the average of x squared, minus the square of the average.', 'And the average need not be a likely result. Next, we move to quantities that vary continuously, where sums become integrals.']
      }
    ],
    explore: [
      {
        sim: 'm2Bars', title: 'Average and spread',
        config: { preset: 'fair', presets: ['fair', 'loaded', 'tight', 'extreme', 'twohump'], beam: true, sigma: true },
        intro: 'Each bar is the probability of one outcome; drag the bars to change them, and the others rescale so the total stays at one. The gold triangle marks the average $\\langle x\\rangle$, and the teal bracket spans $\\langle x\\rangle \\pm \\sigma$. The readouts show $\\langle x\\rangle$, $\\langle x^2\\rangle$, $\\sigma^2$, and $\\sigma$.',
        tasks: [
          'Choose **Faces 3, 3, 3, 4, 4, 4**, then **Faces 1, 1, 1, 6, 6, 6**. Predict $\\sigma$ for each before you read it, and explain each value in one sentence.',
          'Start from **Fair die** and drag the bars at 1 and 6 down to zero. Predict whether $\\sigma$ rises or falls, then check. Which outcomes contributed most to the variance, and why?',
          'Using only the outcomes 1 to 6, make $\\sigma$ as large as you can. Which distribution does it, and why can no distribution on these outcomes do better?',
          'Choose **Two humps** and drag the middle bar, at 5, up until it is the tallest. How do $\\langle x\\rangle$ and $\\sigma$ change? Which one changed?',
          'For any distribution you build, check the shortcut: compute $\\langle x^2\\rangle - \\langle x\\rangle^2$ from the readouts and compare it with the $\\sigma^2$ readout.'
        ]
      }
    ],
    examples: [
      {
        title: 'A ferry’s delays',
        prompt: 'A ferry leaves on time with probability 0.5, 10 minutes late with probability 0.3, and 30 minutes late with probability 0.2. Find the average delay and its standard deviation, first from the definition and then with the shortcut.',
        steps: [
          '**Check normalization.** $0.5 + 0.3 + 0.2 = 1$.',
          '**Average.** $\\langle x\\rangle = 0(0.5) + 10(0.3) + 30(0.2) = 0 + 3 + 6 = 9$ minutes.',
          '**Deviations.** Subtract 9 from each delay: $-9$, $+1$, and $+21$ minutes.',
          '**Square, weight, and add.** $\\sigma^2 = 81(0.5) + 1(0.3) + 441(0.2) = 40.5 + 0.3 + 88.2 = 129\\ \\text{min}^2$.',
          '**Standard deviation.** $\\sigma = \\sqrt{129} \\approx 11.4$ minutes.',
          '**Check with the shortcut.** $\\langle x^2\\rangle = 0(0.5) + 100(0.3) + 900(0.2) = 30 + 180 = 210\\ \\text{min}^2$, so $\\sigma^2 = 210 - 9^2 = 210 - 81 = 129\\ \\text{min}^2$. It agrees.',
          '**Interpret.** Here $\\sigma$ is larger than the average itself. The rare 30-minute delay sits far from the average, and squaring makes its deviation count heavily.'
        ],
        takeaway: 'Find the average first. Then either average the squared deviations or use $\\langle x^2\\rangle - \\langle x\\rangle^2$. The variance comes out in squared units, and $\\sigma$ is back in the units of $x$.'
      },
      {
        title: 'From volts to kilopascals',
        prompt: 'A pressure sensor outputs a voltage $v$, and its calibration converts that to a pressure $p = 40\\,v + 100$, in kilopascals (kPa), with $v$ in volts. Over one hour the voltage has average $\\langle v\\rangle = 2.5$ V and standard deviation $\\sigma_v = 0.05$ V. Find the average and the standard deviation of the pressure, and show why the offset of 100 does not affect the spread.',
        steps: [
          '**Name the new quantity.** Each reading becomes $p = av + b$, with $a = 40$ kPa per volt and $b = 100$ kPa.',
          '**Its average.** $\\langle p\\rangle = \\sum (av + b)\\,P = a\\sum v\\,P + b\\sum P = a\\langle v\\rangle + b$, using normalization for the last sum. So $\\langle p\\rangle = 40(2.5) + 100 = 200$ kPa.',
          '**Its deviation.** $p - \\langle p\\rangle = (av + b) - (a\\langle v\\rangle + b) = a\\big(v - \\langle v\\rangle\\big)$. The offset $b$ cancels.',
          '**Square and average.** $\\sigma_p^2 = \\big\\langle a^2 (v - \\langle v\\rangle)^2 \\big\\rangle = a^2\\,\\sigma_v^2$, because the constant $a^2$ comes outside the sum.',
          '**Take the square root.** $\\sigma_p = |a|\\,\\sigma_v = 40 \\times 0.05 = 2$ kPa.',
          '**Interpret.** Adding 100 kPa to every reading moves the average but not the spread. Multiplying every reading by 40 stretches the spread by the same factor.'
        ],
        takeaway: 'Under $y = ax + b$, the average becomes $a\\langle x\\rangle + b$, while the standard deviation ignores $b$ and is multiplied by $|a|$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Two equal outcomes', prompt: 'A quiz score is 6 or 10, each with probability $\\tfrac12$. What is the standard deviation $\\sigma$ of the score?', answer: 2, tolAbs: 1e-6, hints: ['Find the average first, then the distance of each score from it.'], solution: 'The average is 8, and each score lies exactly 2 from it. Every squared deviation is 4, so $\\sigma^2 = 4$ and $\\sigma = 2$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'The shortcut', prompt: 'A distribution has $\\langle x\\rangle = 4$ and $\\langle x^2\\rangle = 25$. Find $\\sigma$.', answer: 3, tolAbs: 1e-6, hints: ['$\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$.'], solution: '$\\sigma^2 = 25 - 4^2 = 25 - 16 = 9$, so $\\sigma = 3$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Which is wider?', prompt: 'Two distributions on the outcomes 0, 1, 2 both have average 1. Distribution A has probabilities 0.25, 0.5, 0.25. Distribution B has probabilities 0.5, 0, 0.5. Which has the larger standard deviation?', choices: ['A', 'B', 'They are equal', 'It cannot be decided from this information'], answer: 1, why: ['A keeps half of its probability at the average itself, where the deviation is zero.', 'B puts all of its probability one full step from the average, so $\\sigma_B = 1$, while $\\sigma_A = \\sqrt{0.5} \\approx 0.71$.', 'Equal averages do not mean equal spreads.', 'All the probabilities are given, which is everything you need.'], hints: ['Compute $\\sigma^2$ for each: the deviations are $-1$, $0$, $+1$.'], solution: 'A: $\\sigma^2 = 0.25(1) + 0.5(0) + 0.25(1) = 0.5$, so $\\sigma \\approx 0.71$. B: $\\sigma^2 = 0.5(1) + 0.5(1) = 1$, so $\\sigma = 1$. B is wider, because every one of its results lands a full step from the average.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Rescaled scores', prompt: 'Exam scores have average 62 and standard deviation 8. The teacher converts every score $x$ into $y = 1.25x - 2.5$. What is the standard deviation of the new scores?', answer: 10, tolAbs: 1e-6, hints: ['Adding a constant to every score does not change the spread.', 'Multiplying every score by $a$ multiplies $\\sigma$ by $|a|$.'], solution: '$\\sigma_y = |1.25| \\times 8 = 10$. The $-2.5$ shifts every score by the same amount, which moves the average (to $1.25 \\times 62 - 2.5 = 75$) but not the spread.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Parcels per trip', prompt: 'A delivery drone carries 0, 1, or 2 parcels on a trip, with probabilities 0.2, 0.5, and 0.3. Find the standard deviation of the number of parcels.', answer: 0.7, tolAbs: 0.002, hints: ['First find $\\langle x\\rangle$ and $\\langle x^2\\rangle$.', 'You should get $\\langle x\\rangle = 1.1$ and $\\langle x^2\\rangle = 1.7$.'], solution: '$\\langle x\\rangle = 0(0.2) + 1(0.5) + 2(0.3) = 1.1$. $\\langle x^2\\rangle = 0(0.2) + 1(0.5) + 4(0.3) = 1.7$. So $\\sigma^2 = 1.7 - 1.1^2 = 1.7 - 1.21 = 0.49$ and $\\sigma = 0.7$ parcels.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'The loaded die', prompt: 'The loaded die from Lesson M2.1 shows 6 with probability 0.5 and each other face with probability 0.1. Its average is 4.5. Find its standard deviation $\\sigma$.', answer: Math.sqrt(3.25), tol: 0.005, hints: ['Use the shortcut. Start with $\\langle x^2\\rangle = 0.1(1 + 4 + 9 + 16 + 25) + 0.5(36)$.'], solution: '$\\langle x^2\\rangle = 0.1(1 + 4 + 9 + 16 + 25) + 0.5(36) = 5.5 + 18 = 23.5$. Then $\\sigma^2 = 23.5 - 4.5^2 = 23.5 - 20.25 = 3.25$, so $\\sigma \\approx 1.80$. That is larger than the fair die’s 1.71: half of the weight sits at 6, while the rest is scattered over 1 to 5, far from the new average.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Two outcomes, one average', prompt: 'A quantity takes only the values 0 and 10, and its average is 2. What is its standard deviation?', answer: 4, tolAbs: 1e-6, hints: ['If $P(10) = p$, then $\\langle x\\rangle = 10p$.', 'Then $\\langle x^2\\rangle = 100p$.'], solution: '$\\langle x\\rangle = 10p = 2$ gives $p = 0.2$. Then $\\langle x^2\\rangle = 100(0.2) = 20$, so $\\sigma^2 = 20 - 2^2 = 16$ and $\\sigma = 4$.' },
      { id: 'p8', level: 3, type: 'expr', tag: 'A two-valued measurement', prompt: 'A measurement gives $+1$ with probability $p$ and $-1$ with probability $1 - p$. Find the variance $\\sigma^2$ as a function of $p$. Enter it in terms of `p`.', answer: '4*p*(1-p)', vars: { p: [0.05, 0.95] }, placeholder: 'an expression in p', hints: ['$\\langle x\\rangle = (+1)p + (-1)(1 - p) = 2p - 1$.', 'Both results have $x^2 = 1$, so $\\langle x^2\\rangle = 1$.'], solution: '$\\langle x\\rangle = 2p - 1$, and since $x^2 = 1$ for both results, $\\langle x^2\\rangle = 1$. So $\\sigma^2 = 1 - (2p - 1)^2 = 1 - (4p^2 - 4p + 1) = 4p - 4p^2 = 4p(1 - p)$. The spread is largest, $\\sigma = 1$, at $p = \\tfrac12$, and it vanishes at $p = 0$ or $p = 1$, when the result is certain. Later in the course, this is exactly the spread of a spin measurement.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Never negative', prompt: 'Show that $\\langle x^2\\rangle \\ge \\langle x\\rangle^2$ for every distribution. When does equality hold?', hints: ['Use the shortcut in reverse: $\\langle x^2\\rangle - \\langle x\\rangle^2 = \\sigma^2$.', '$\\sigma^2$ is a sum of squares, each multiplied by a probability.'], solution: 'By the shortcut, $\\langle x^2\\rangle - \\langle x\\rangle^2 = \\sigma^2 = \\sum_x \\big(x - \\langle x\\rangle\\big)^2 P(x)$. Each term is a square times a probability, so each term is at least zero, and so is the sum. Equality holds only if every term is zero, which requires every outcome with $P(x) > 0$ to equal $\\langle x\\rangle$. Then only one outcome is possible, and there is no spread at all. For the fair die the gap is $\\tfrac{91}{6} - \\tfrac{49}{4} = \\tfrac{35}{12} > 0$.' }
    ],
    keyIdeas: [
      'A deviation $x - \\langle x\\rangle$ measures how far an outcome lies from the average, with a sign. Its average is always zero.',
      'The variance $\\sigma^2$ is the average squared deviation; the standard deviation $\\sigma$ is its square root, a typical distance from the average in the units of $x$.',
      'Expanding the square and using normalization gives the shortcut $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$.',
      'The average and $\\sigma$ summarize a distribution but do not replace it: the average may be a value that rarely or never occurs.'
    ],
    equations: [
      { label: 'Variance', tex: '\\sigma^2 = \\big\\langle (x - \\langle x\\rangle)^2\\big\\rangle = \\sum_x \\big(x - \\langle x\\rangle\\big)^2 P(x)' },
      { label: 'The shortcut', tex: '\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2' },
      { label: 'Standard deviation', tex: '\\sigma = \\sqrt{\\sigma^2}' }
    ],
    terms: [
      { term: 'Deviation', def: 'The difference $x - \\langle x\\rangle$ between an outcome and the average.' },
      { term: 'Variance', def: 'The average squared deviation, $\\sigma^2 = \\langle (x - \\langle x\\rangle)^2\\rangle$.' },
      { term: 'Standard deviation', def: 'The square root $\\sigma$ of the variance: a typical distance between a result and the average, in the units of the result.' },
      { term: 'Spread', def: 'How widely the results of a random experiment scatter. The standard deviation is the usual measure.' },
      { term: 'Bimodal distribution', def: 'A distribution with two separate peaks. Its average can fall in the valley between them.' }
    ],
    further: [
      'The next lesson, M2.3, carries averages and spread over to quantities that vary continuously, where sums become integrals.',
      'In Unit 1, Lesson 1.12, the standard deviations of position and momentum meet in the uncertainty principle.'
    ]
  });

  // =====================================================================================
  // M2.3  Continuous probability: densities
  // =====================================================================================
  // The running example: a lopsided hump on 0 <= x <= 2 (nanometers), rho = (3/4) x^2 (2 - x).
  const rhoL = x => (x < 0 || x > 2 ? 0 : 0.75 * x * x * (2 - x));
  const cdfL = x => (x <= 0 ? 0 : x >= 2 ? 1 : x * x * x / 2 - 3 * x * x * x * x / 16);
  function sampleL(r) { const u = r(); let lo = 0, hi = 2; for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (cdfL(m) < u) lo = m; else hi = m; } return 0.5 * (lo + hi); }
  function axisNm(g, F, o) {
    o = o || {};
    g.grid(F, { yticks: o.yticks || [0, 0.5, 1], xticks: [0, 0.5, 1, 1.5, 2], alpha: o.alpha });
    g.text('x (nm)', F.x + F.w, F.Y(0) + 46, { font: 'heading', size: 17, color: g.c.fg3, align: 'right', alpha: o.alpha });
  }
  function shade(g, F, f, a, b, o) {
    const xs = [], ys = [];
    for (let i = 0; i <= 120; i++) { const x = a + (b - a) * i / 120; xs.push(x); ys.push(f(x)); }
    g.area(F, xs, ys, o);
  }

  QM.lesson({
    id: 'm2l3',
    title: 'Continuous probability: densities',
    hook: 'When outcomes form a continuum, probabilities become areas under a curve.',
    objectives: [
      'Explain why one exact value of a continuous quantity has probability zero, and turn a density into probabilities with $P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x$.',
      'Normalize a density, and state its units.',
      'Compute $\\langle x\\rangle$, $\\langle f(x)\\rangle$, and $\\sigma$ for a density by integration.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M2.3', title: 'Continuous probability: densities', sub: 'When outcomes form a continuum, probabilities become areas' },
        say: ['So far, our outcomes could be listed: the faces of a die, or the totals of two dice.', 'But many quantities vary continuously. A particle’s position can be any point along a line.', 'This lesson shows how probability works for such quantities. Sums turn into integrals, and that is where your calculus comes in.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why one exact value has probability zero', 'From histograms to a smooth density $\\rho(x)$', 'Probability as area: $P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x$', 'Normalization, and the units of a density', 'Averages and spread as integrals'] },
        say: ['Here is the plan.', 'First, a puzzle: why any one exact value has probability zero.', 'Then we watch histograms with narrower and narrower bars turn into a smooth curve, the probability density.', 'We read probabilities as areas under that curve.', 'We see why the total area is one, and what units a density carries.', 'And we turn the averages and spread of the last two lessons into integrals.'],
        hold: 1
      },
      {
        section: 'A puzzle',
        show: {
          type: 'canvas', title: 'The chance of one exact value',
          setup(g) {
            const r = g.U.rng(7), pts = [];
            for (let i = 0; i < 2000; i++) pts.push([sampleL(r), r()]);
            g.state.pts = pts;
          },
          draw(g, s) {
            const c = g.c, ctx = g.ctx, X = v => 170 + v * 470, yl = 410;
            g.line(X(0), yl, X(2), yl, { color: c.fg2, width: 2 });
            [0, 0.5, 1, 1.5, 2].forEach(v => { g.line(X(v), yl - 8, X(v), yl + 8, { color: c.fg2, width: 2 }); g.text(String(v), X(v), yl + 30, { font: 'mono', size: 19, color: c.fg2, align: 'center' }); });
            g.text('position x (nm)', X(2), yl + 60, { font: 'heading', size: 17, color: c.fg3, align: 'right' });
            // the interval around x = 1, then shrinking toward a point
            const t3 = since(s, 3);
            let hw = 0.1;
            if (t3 >= 0) hw = 0.1 * Math.pow(0.01, g.U.easeInOut(t3 / 8));
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.rect(X(1 - hw), 222, Math.max(1.5, X(1 + hw) - X(1 - hw)), yl - 222, { fill: c.gold, alpha: 0.18 * a2 });
              let inside = 0;
              ['out', 'in'].forEach(pass => {
                ctx.save(); ctx.globalAlpha = a2 * (pass === 'in' ? 1 : 0.55); ctx.fillStyle = pass === 'in' ? c.gold : c.fg3; ctx.beginPath();
                g.state.pts.forEach(q => {
                  const isIn = Math.abs(q[0] - 1) <= hw;
                  if ((pass === 'in') !== isIn) return;
                  if (isIn) inside++;
                  const px = X(q[0]), py = 232 + q[1] * 160;
                  ctx.moveTo(px + 1.8, py); ctx.arc(px, py, 1.8, 0, TAU);
                });
                ctx.fill(); ctx.restore();
              });
              g.md('frac', 'Interval width **' + (2 * hw).toFixed(3) + '** nm: fraction of measurements inside **' + (inside / 2000).toFixed(4) + '**', 640, 575, { size: 23, color: c.fg2, alpha: a2 });
            }
            g.dot(X(1), yl, { r: 9, color: c.gold });
            const a1 = g.alpha(s, 1);
            g.tex('q', 'P(x = 1) = \\text{?}', X(1), 515, { size: 30, alpha: 1 - a1 });
            g.tex('q0', 'P(x = 1) = 0', X(1), 515, { size: 30, color: c.coral, alpha: a1 });
            g.md('cap', 'Probabilities belong to **intervals**, not to single points.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Suppose a particle can be found anywhere between zero and two nanometers. What is the chance that it is found at exactly x equals one?', 'Exactly one means one point zero zero zero, with zeros forever. Among infinitely many points, the chance of hitting that one is zero.', 'An interval is different. Here are two thousand measurements. The fraction landing within a tenth of a nanometer of one is a definite, positive number.', 'Shrink the interval, and the fraction shrinks with it, roughly in proportion to the width. Shrink it to a single point, and nothing is left.', 'In words: for a continuous quantity, probabilities belong to intervals, not to single points.'],
        hold: 1
      },
      {
        section: 'From histograms to a density',
        show: {
          type: 'canvas', title: 'From histograms to a density',
          setup(g) {
            const r = g.U.rng(3), N = 20000, xs = new Float64Array(N);
            for (let i = 0; i < N; i++) xs[i] = sampleL(r);
            g.state.N = N;
            g.state.hists = [0.5, 0.25, 0.125, 0.0625, 0.03125].map(w => { const nb = Math.round(2 / w), h = new Float64Array(nb); for (let i = 0; i < N; i++) h[Math.min(nb - 1, Math.floor(xs[i] / w))]++; return { w: w, h: h }; });
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const F = g.frame(170, 175, 800, 380, [-0.1, 2.1], [0, 1.25]);
            axisNm(g, F);
            let k = 0, mix = 0;
            if (s.cue === 1) k = 1;
            else if (s.cue === 2) k = s.cueT < 2.6 ? 2 : 3;
            else if (s.cue === 3) { k = 3; mix = g.U.easeInOut(s.cueT / 1.4); }
            else if (s.cue === 4) { k = Math.min(4, Math.floor(s.cueT / 1.3)); mix = 1; }
            else if (s.cue >= 5) { k = 4; mix = 1; }
            const H = st.hists[k];
            for (let b = 0; b < H.h.length; b++) {
              const pb = H.h[b] / st.N, v = pb * (1 - mix) + (pb / H.w) * mix;
              const x0 = F.X(b * H.w), x1 = F.X((b + 1) * H.w);
              g.rect(x0 + 1, F.Y(v), Math.max(1, x1 - x0 - 2), F.Y(0) - F.Y(v), { fill: c.sky, alpha: 0.6 });
            }
            g.text(mix < 0.5 ? 'fraction of results in each bin' : 'fraction ÷ bin width', F.x, F.y - 22, { font: 'heading', size: 19, color: c.fg2 });
            g.text('bin width ' + H.w + ' nm', F.x + F.w, F.y - 22, { font: 'mono', size: 17, color: c.fg3, align: 'right' });
            const a5 = g.alpha(s, 5, 0.7);
            if (a5 > 0) {
              g.fn(F, rhoL, { color: c.purple, width: 3.5, alpha: a5, from: 0, to: 2 });
              g.tex('rho', '\\rho(x)', F.X(1.36), F.Y(1.06), { size: 30, color: c.purple, alpha: a5 });
              g.tex('bin', 'P(\\text{thin bin}) \\approx \\rho(x)\\,\\dd x', 1088, 300, { size: 26, alpha: a5 });
            }
            g.md('cap', 'A density is **probability per unit length**, as a line density is mass per unit length.', 640, 640, { size: 23, color: c.fg2, alpha: g.alpha(s, 6) });
          }
        },
        say: ['Now measure many particles and sort the results into bins, like the bars of a chart. Each bar shows the fraction of results in its bin. Here the bins are half a nanometer wide.', 'Halve the width. Each bin now catches about half as many results, so every bar gets shorter.', 'Halve it again, and again. The bars keep shrinking toward zero, just as the puzzle predicted.']
      },
      {
        say: ['Here is the fix. Divide each bar by the width of its bin. The bars now show probability per unit length, and they stop shrinking.', 'With that scaling, wide and narrow bins tell the same story, and as the bins narrow, the tops of the bars trace a smooth curve.', 'That curve is the probability density, written rho of x, with the Greek letter rho. A thin bin of width d x near x holds probability rho of x times d x.', 'In words: a density is probability per unit length, just as a line density is mass per unit length.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'Probability is area',
          draw(g, s) {
            const c = g.c, F = g.frame(130, 180, 700, 370, [-0.1, 2.1], [0, 1.1]);
            axisNm(g, F);
            g.fn(F, rhoL, { color: c.purple, width: 3, from: 0, to: 2 });
            g.tex('rl', '\\rho(x)', F.X(0.55), F.Y(0.62), { size: 28, color: c.purple });
            const a = 1, b = 1.5, nS = 10, dw = (b - a) / nS, a2 = g.alpha(s, 2);
            for (let i = 0; i < nS; i++) {
              const u = g.ease((s.T - 0.6 - 0.3 * i) / 0.4); if (u <= 0) continue;
              const xm = a + (i + 0.5) * dw, x0 = F.X(a + i * dw), x1 = F.X(a + (i + 1) * dw);
              g.rect(x0 + 1, F.Y(rhoL(xm)), x1 - x0 - 2, F.Y(0) - F.Y(rhoL(xm)), { fill: c.sky, alpha: 0.65 * u * (1 - a2) });
            }
            if (a2 > 0) shade(g, F, rhoL, a, b, { color: c.gold, alpha: 0.55 * a2 });
            g.tex('la', 'a', F.X(a), F.Y(0) + 44, { size: 26, color: c.fg2 });
            g.tex('lb', 'b', F.X(b), F.Y(0) + 44, { size: 26, color: c.fg2 });
            g.tex('strip', '\\text{each strip: } \\rho(x)\\,\\dd x', 1025, 250, { size: 25, color: c.sky, alpha: g.ease(s.T / 0.6) });
            g.tex('Pab', 'P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x', 1025, 340, { size: 27, alpha: g.alpha(s, 1) });
            g.tex('val', 'P(1 \\le x \\le 1.5) \\approx 0.43', 1025, 430, { size: 27, color: c.gold, alpha: a2 });
            g.md('cap', 'For a continuous quantity, probability is **area under the density**.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['To get the probability of a whole interval, add up the thin bins inside it. Each contributes rho of x times d x.', 'Adding up infinitely many thin strips is exactly what an integral does. So the probability of finding x between a and b is the integral of rho from a to b.', 'In the picture it is the shaded area under the curve. Between one and one and a half nanometers, the area is about zero point four three.', 'In words: for a continuous quantity, probability is area under the density.'],
        hold: 1
      },
      {
        section: 'Rules for a density',
        show: {
          type: 'eq', title: 'Rules for a density',
          lines: [
            { tex: '\\rho(x) \\ge 0', note: 'probabilities are never negative', at: 1 },
            { tex: '\\int_{-\\infty}^{\\infty} \\rho(x)\\,\\dd x = 1', note: 'normalization: the particle is somewhere', at: 2, box: true },
            { tex: '\\text{units of } \\rho = \\frac{1}{\\text{length}}', note: 'here, per nanometer', at: 3 },
            { tex: '\\rho = 5 \\text{ on } 0 \\le x \\le 0.2: \\quad \\text{area} = 5 \\times 0.2 = 1', note: 'a density can exceed 1; only areas are probabilities', at: 4 }
          ]
        },
        say: ['Two rules carry over from lists of outcomes.', 'First, a density is never negative, because probabilities are never negative.', 'Second, the total area under the curve is one, because the particle is certain to be found somewhere. This is normalization, with an integral in place of the sum.', 'Notice the units. Rho times d x is a probability, a pure number, so rho has units of one over length. Here, that is per nanometer.', 'So a density can be larger than one. A density of five on an interval of width zero point two still has total area one. Only areas are probabilities.'],
        hold: 1,
        ask: { q: 'A density equals 4 on $0 \\le x \\le 0.25$ and is zero elsewhere. Which statement is true?', choices: ['It cannot be a density, because $4 > 1$', 'It is a valid density, because its total area is 1', '$P(x = 0.1) = 4$', '$P(0 \\le x \\le 0.25) = 4$'], answer: 1, explain: 'The area is $4 \\times 0.25 = 1$, so it is normalized. A density may exceed 1, because it is probability per unit length. Only its integrals are probabilities, and any single point has probability 0.' }
      },
      {
        show: {
          type: 'eq', title: 'Normalizing a density',
          lines: [
            { tex: '\\rho(x) = A\\,x^2(2 - x), \\qquad 0 \\le x \\le 2', note: 'zero outside; $x$ in nanometers', at: 0 },
            { tex: '\\int_0^2 x^2(2 - x)\\,\\dd x = \\int_0^2 \\big(2x^2 - x^3\\big)\\,\\dd x', note: 'multiply out', at: 2 },
            { tex: '= \\Big[\\tfrac{2x^3}{3} - \\tfrac{x^4}{4}\\Big]_0^2 = \\tfrac{16}{3} - 4 = \\tfrac43', note: 'antiderivative, then the limits', at: 3 },
            { tex: 'A \\cdot \\tfrac43 = 1 \\;\\Longrightarrow\\; A = \\tfrac34', at: 4, box: true }
          ]
        },
        say: ['Take the lopsided hump from the histograms: A times x squared times two minus x, between zero and two, and zero outside.', 'To be a density, it needs the right constant A, which makes the total area one. So first find the area without A.', 'Multiply out the integrand: two x squared minus x cubed.', 'The antiderivative is two x cubed over three, minus x to the fourth over four. At two, this is sixteen thirds minus four, which is four thirds. At zero, it is zero.', 'So A times four thirds must equal one, which gives A equals three quarters.']
      },
      {
        show: {
          type: 'canvas', title: 'The probability of the left half',
          draw(g, s) {
            const c = g.c, F = g.frame(100, 190, 460, 330, [-0.1, 2.1], [0, 1.1]);
            axisNm(g, F);
            const a1 = g.alpha(s, 1);
            if (a1 > 0) shade(g, F, rhoL, 0, Math.min(1, g.U.easeInOut(since(s, 1) / 1.2)), { color: c.purple, alpha: 0.45 * a1 });
            g.fn(F, rhoL, { color: c.purple, width: 3, from: 0, to: 2 });
            g.tex('rl', '\\rho(x) = \\tfrac34 x^2(2 - x)', F.X(1.05), F.Y(1.02), { size: 24, color: c.purple, anchor: 'e' });
            g.tex('area', '\\tfrac{5}{16}', F.X(0.74), F.Y(0.16), { size: 34, color: c.fg, alpha: g.alpha(s, 3) });
            g.tex('l1', 'P(0 \\le x \\le 1) = \\tfrac34\\int_0^1 \\big(2x^2 - x^3\\big)\\,\\dd x', 640, 270, { size: 28, anchor: 'w', alpha: a1 });
            g.tex('l2', '= \\tfrac34\\Big[\\tfrac{2x^3}{3} - \\tfrac{x^4}{4}\\Big]_0^1 = \\tfrac34\\Big(\\tfrac23 - \\tfrac14\\Big)', 640, 365, { size: 28, anchor: 'w', alpha: g.alpha(s, 2) });
            g.tex('l3', '= \\tfrac34 \\cdot \\tfrac{5}{12} = \\tfrac{5}{16} \\approx 0.31', 640, 460, { size: 30, anchor: 'w', color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Now use it. What is the chance of finding the particle in the left half, between zero and one?', 'Integrate the density from zero to one. The antiderivative is the same as before; only the upper limit changes.', 'At one, the bracket is two thirds minus one quarter, which is five twelfths.', 'Times three quarters, that is five sixteenths, about zero point three one. The left half holds less than a third of the probability, because the hump leans right.'],
        ask: { q: 'For the same density, what is $P(1 \\le x \\le 2)$?', choices: ['$\\tfrac{11}{16}$', '$\\tfrac{5}{16}$', '$\\tfrac12$', 'It needs a new integral'], answer: 0, explain: 'The two halves together hold all the probability, so $P(1 \\le x \\le 2) = 1 - \\tfrac{5}{16} = \\tfrac{11}{16}$. Normalization saves a second integral.' }
      },
      {
        section: 'Averages as integrals',
        show: {
          type: 'eq', title: 'From sums to integrals',
          lines: [
            { tex: '\\langle x\\rangle = \\sum_x x\\,P(x)', note: 'a list of outcomes (Lesson M2.1)', at: 1 },
            { tex: 'P(\\text{bin near } x) \\approx \\rho(x)\\,\\dd x', note: 'chop the line into thin bins', at: 2 },
            { tex: '\\langle x\\rangle = \\int_{-\\infty}^{\\infty} x\\,\\rho(x)\\,\\dd x', at: 3, box: true },
            { tex: '\\langle f(x)\\rangle = \\int_{-\\infty}^{\\infty} f(x)\\,\\rho(x)\\,\\dd x, \\qquad \\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2', note: 'the same rules as before', at: 4 }
          ]
        },
        say: ['Averages follow the same pattern as before, with sums replaced by integrals.', 'Recall that for a list of outcomes, the average is the sum of each outcome times its probability.', 'For a continuous quantity, chop the line into thin bins. The bin near x has probability about rho of x times d x.', 'Weight each bin by its position x and add up the bins. As the bins get thinner, that sum becomes the integral of x times rho of x.', 'Averages of any function work the same way, and the variance shortcut from the last lesson carries over unchanged.']
      },
      {
        show: {
          type: 'eq', title: 'The average position',
          lines: [
            { tex: '\\langle x\\rangle = \\tfrac34\\int_0^2 x\\cdot x^2(2 - x)\\,\\dd x = \\tfrac34\\int_0^2 \\big(2x^3 - x^4\\big)\\,\\dd x', note: 'multiply the density by $x$', at: 1 },
            { tex: '= \\tfrac34\\Big[\\tfrac{x^4}{2} - \\tfrac{x^5}{5}\\Big]_0^2 = \\tfrac34\\Big(8 - \\tfrac{32}{5}\\Big)', at: 2 },
            { tex: '= \\tfrac34\\cdot\\tfrac85 = \\tfrac65 = 1.2 \\text{ nm}', at: 3, box: true }
          ]
        },
        say: ['Let us find the average position for the lopsided hump.', 'Multiply the density by x. That raises each power by one: two x cubed minus x to the fourth.', 'The antiderivative is x to the fourth over two, minus x to the fifth over five. At two, that is eight minus thirty-two fifths.', 'Eight is forty fifths, so the bracket is eight fifths. Times three quarters, the average is six fifths: one point two nanometers.']
      },
      {
        show: {
          type: 'eq', title: 'The spread',
          lines: [
            { tex: '\\langle x^2\\rangle = \\tfrac34\\int_0^2 x^2\\cdot x^2(2 - x)\\,\\dd x = \\tfrac34\\int_0^2 \\big(2x^4 - x^5\\big)\\,\\dd x', note: 'multiply the density by $x^2$', at: 1 },
            { tex: '= \\tfrac34\\Big[\\tfrac{2x^5}{5} - \\tfrac{x^6}{6}\\Big]_0^2 = \\tfrac34\\Big(\\tfrac{64}{5} - \\tfrac{64}{6}\\Big) = \\tfrac34\\cdot\\tfrac{32}{15} = \\tfrac85', at: 2 },
            { tex: '\\sigma^2 = 1.6 - 1.2^2 = 0.16, \\qquad \\sigma = 0.4 \\text{ nm}', note: 'the shortcut', at: 3, box: true }
          ]
        },
        say: ['For the spread, we need the average of x squared.', 'Multiply the density by x squared. That gives two x to the fourth, minus x to the fifth.', 'Integrate: two x to the fifth over five, minus x to the sixth over six. At two, that is sixty-four fifths minus sixty-four sixths, or thirty-two fifteenths. Times three quarters gives eight fifths.', 'Now the shortcut. The variance is one point six minus one point two squared, which is zero point one six, so sigma is zero point four nanometers.']
      },
      {
        show: {
          type: 'canvas', title: 'Reading the result',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 190, 860, 360, [-0.1, 2.1], [0, 1.15]);
            axisNm(g, F);
            const a2 = g.alpha(s, 2), a1 = g.alpha(s, 1);
            if (a1 > 0) shade(g, F, rhoL, 0, 0.8, { color: c.coral, alpha: 0.35 * a1 });
            if (a2 > 0) shade(g, F, rhoL, 0.8, 1.6, { color: c.teal, alpha: 0.4 * a2 });
            g.fn(F, rhoL, { color: c.purple, width: 3, from: 0, to: 2 });
            g.vline(F, 1.2, { color: c.gold, width: 3, y0: 0, y1: rhoL(1.2) });
            g.poly([[F.X(1.2), F.Y(0) + 4], [F.X(1.2) - 11, F.Y(0) + 20], [F.X(1.2) + 11, F.Y(0) + 20]], { fill: c.gold, close: true });
            g.tex('mean', '\\langle x\\rangle = 1.2', F.X(1.2), F.Y(0) + 44, { size: 26, color: c.gold });
            g.dot(F.X(4 / 3), F.Y(rhoL(4 / 3)), { r: 8, color: c.fg });
            g.tex('peak', '\\text{peak: } \\rho\'(x) = 0 \\text{ at } x = \\tfrac43', F.X(4 / 3) + 18, F.Y(rhoL(4 / 3)) - 24, { size: 24, anchor: 'w' });
            g.md('tail', 'the long tail', F.X(0.3), F.Y(0.3), { size: 22, color: c.coral, alpha: a1 });
            if (a2 > 0) {
              const y = F.Y(1.08);
              g.line(F.X(0.8), y, F.X(1.6), y, { color: c.teal, width: 3, alpha: a2 });
              g.line(F.X(0.8), y - 9, F.X(0.8), y + 9, { color: c.teal, width: 3, alpha: a2 });
              g.line(F.X(1.6), y - 9, F.X(1.6), y + 9, { color: c.teal, width: 3, alpha: a2 });
              g.tex('sd', '\\langle x\\rangle \\pm \\sigma = 1.2 \\pm 0.4', F.X(1.6) + 16, y, { size: 24, color: c.teal, anchor: 'w', alpha: a2 });
            }
          }
        },
        say: ['Here is the result on the picture. The average, one point two, sits a little left of the peak, where the slope of rho is zero, at four thirds.', 'The long tail on the left pulls the balance point toward it, just as a heavy weight did on the beam.', 'The teal band spans the average plus or minus sigma, from zero point eight to one point six nanometers. Most of the probability lies inside it.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Why quantum mechanics needs densities', cols: 3,
          cards: [
            { k: 'THE BORN RULE', head: 'A density from the wave function', body: 'The squared size of the wave function, $|\\Psi(x)|^2$, is a probability density for position.', at: 1 },
            { k: 'NORMALIZATION', head: 'Total probability one', body: 'Every wave function is scaled so that $\\int |\\Psi|^2\\,\\dd x = 1$.', at: 2 },
            { k: 'EXPECTATION VALUES', head: 'Averages by integration', body: '$\\langle x\\rangle = \\int x\\,|\\Psi|^2\\,\\dd x$, with the same integrals as today.', at: 3 }
          ]
        },
        say: ['Why does quantum mechanics need densities?', 'A particle’s wave function, squared in size, is exactly a probability density for its position. That is the Born rule, in Unit 1.', 'Every wave function is scaled so that the total area under that density is one.', 'And averages such as the expected position are computed with the same integrals you met today.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'For a continuous quantity, single values have probability zero; intervals have $P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x$.',
            'A density is never negative and has total area one. Its units are one over length, so it can exceed one.',
            'Averages are integrals: $\\langle f(x)\\rangle = \\int f(x)\\,\\rho(x)\\,\\dd x$, and $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$ still holds.'
          ]
        },
        say: ['To recap.', 'For a continuous quantity, a single exact value has probability zero. Intervals have probabilities, given by areas under the density.', 'A density is never negative, its total area is one, and it is measured per unit length, so it can be larger than one.', 'Averages become integrals of x, or of any function of x, weighted by the density. In the next lesson we meet the most important density of all, the Gaussian.']
      }
    ],
    explore: [
      {
        sim: 'sampler', title: 'Sampling a density',
        config: { density: 'uniform', rate: 6 },
        intro: 'Pick a density and draw samples from it, one at a time or in bursts. The bars are the histogram scaled as a density, count divided by $N$ times the bin width, so they compare directly with the curve $\\rho(x)$. The lower graph tracks the running mean (purple) and standard deviation (teal) against the number of samples $N$.',
        tasks: [
          'With **Uniform**, predict the exact standard deviation before you read it (the first worked example has the formula). Then draw 1000 samples and compare the sample $\\sigma$ with your prediction.',
          'Turn off **Keep drawing**, press **Clear**, and draw 100 samples. Now slide **Histogram bins** from 10 up to 80. Explain why the bars get noisier as the bins narrow, even though the density itself does not change.',
          'Choose **Exponential**, with density $e^{-x}$ for $x \\ge 0$. Before drawing, decide whether the mean lies to the left or the right of the peak at $x = 0$, and why. Then check the readouts.',
          'Choose **Two peaks**. Predict the mean, and whether many samples land near it. Then draw 1000 samples and look at where they actually fall.'
        ]
      }
    ],
    examples: [
      {
        title: 'Rounding error on a kitchen scale',
        prompt: 'A kitchen scale shows weights rounded to the nearest gram. The rounding error $e$, the true weight minus the displayed weight, is equally likely to lie anywhere between $-0.5$ g and $+0.5$ g. Find the density of $e$, the probability that $|e| < 0.1$ g, and the average and standard deviation of $e$.',
        steps: [
          '**Shape.** Equally likely anywhere on the interval means a constant density: $\\rho(e) = C$ for $-0.5 \\le e \\le 0.5$, and zero outside.',
          '**Normalize.** $\\int_{-0.5}^{0.5} C\\,\\dd e = C \\times 1 = 1$, so $C = 1$ per gram.',
          '**A probability.** $P(-0.1 \\le e \\le 0.1) = \\int_{-0.1}^{0.1} 1\\,\\dd e = 0.2$. For a constant density, probability is just height times width.',
          '**Average.** $\\langle e\\rangle = \\int_{-0.5}^{0.5} e\\,\\dd e = \\Big[\\tfrac{e^2}{2}\\Big]_{-0.5}^{0.5} = \\tfrac{0.25}{2} - \\tfrac{0.25}{2} = 0$. Positive and negative errors cancel.',
          '**Second moment.** $\\langle e^2\\rangle = \\int_{-0.5}^{0.5} e^2\\,\\dd e = \\Big[\\tfrac{e^3}{3}\\Big]_{-0.5}^{0.5} = \\tfrac{0.125}{3} + \\tfrac{0.125}{3} = \\tfrac{1}{12}\\ \\text{g}^2$.',
          '**Spread.** $\\sigma^2 = \\tfrac{1}{12} - 0^2$, so $\\sigma = \\tfrac{1}{\\sqrt{12}} \\approx 0.29$ g.',
          '**Generalize.** For a constant density $1/L$ on an interval of length $L$, measure $u$ from the midpoint: $\\langle u^2\\rangle = \\tfrac1L\\int_{-L/2}^{L/2} u^2\\,\\dd u = \\tfrac1L\\cdot\\tfrac{L^3}{12} = \\tfrac{L^2}{12}$, so $\\sigma = L/\\sqrt{12}$. A scale that reads to the nearest gram has a typical rounding error of about 0.29 g.'
        ],
        takeaway: 'For a constant density, probabilities are height times width, the average is the midpoint, and $\\sigma = L/\\sqrt{12}$ for an interval of length $L$.'
      },
      {
        title: 'A triangle density',
        prompt: 'Pick two numbers at random, each uniform between 0 and 1, and add them. The total $x$ has the triangle-shaped density $\\rho(x) = Cx$ for $0 \\le x \\le 1$ and $\\rho(x) = C(2 - x)$ for $1 \\le x \\le 2$, zero elsewhere. It is the continuous cousin of the two-dice chart in Lesson M2.1. Find $C$, $P(x \\ge 1.5)$, $\\langle x\\rangle$, and $\\sigma$.',
        steps: [
          '**Normalize.** The graph is a triangle with base 2 and height $C$, so its area is $\\tfrac12 \\cdot 2 \\cdot C = C$, and normalization gives $C = 1$. As integrals: $\\int_0^1 x\\,\\dd x + \\int_1^2 (2 - x)\\,\\dd x = \\tfrac12 + \\tfrac12 = 1$.',
          '**A tail probability.** $P(x \\ge 1.5) = \\int_{1.5}^{2} (2 - x)\\,\\dd x = \\Big[2x - \\tfrac{x^2}{2}\\Big]_{1.5}^{2} = (4 - 2) - (3 - 1.125) = 0.125$.',
          '**Average, split at 1.** The formula changes at $x = 1$, so split the integral there: $\\langle x\\rangle = \\int_0^1 x\\cdot x\\,\\dd x + \\int_1^2 x(2 - x)\\,\\dd x$.',
          '**Do each piece.** $\\int_0^1 x^2\\,\\dd x = \\tfrac13$, and $\\int_1^2 (2x - x^2)\\,\\dd x = \\Big[x^2 - \\tfrac{x^3}{3}\\Big]_1^2 = \\tfrac43 - \\tfrac23 = \\tfrac23$. So $\\langle x\\rangle = \\tfrac13 + \\tfrac23 = 1$, the center of the symmetric triangle.',
          '**Second moment.** $\\langle x^2\\rangle = \\int_0^1 x^3\\,\\dd x + \\int_1^2 \\big(2x^2 - x^3\\big)\\,\\dd x = \\tfrac14 + \\Big[\\tfrac{2x^3}{3} - \\tfrac{x^4}{4}\\Big]_1^2 = \\tfrac14 + \\Big(\\tfrac43 - \\tfrac{5}{12}\\Big) = \\tfrac{3}{12} + \\tfrac{11}{12} = \\tfrac76$.',
          '**Spread.** $\\sigma^2 = \\tfrac76 - 1^2 = \\tfrac16$, so $\\sigma = \\tfrac{1}{\\sqrt6} \\approx 0.41$.',
          '**Compare.** One uniform number on $[0, 1]$ has $\\sigma^2 = \\tfrac{1}{12}$, by the first worked example with $L = 1$. The sum of two has $\\sigma^2 = \\tfrac16 = \\tfrac{1}{12} + \\tfrac{1}{12}$: here the variances add.'
        ],
        takeaway: 'When a density is defined piece by piece, split every integral at the joins. Symmetry predicts the average, and computing it anyway is a good check.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Normalize', prompt: 'A density has the form $\\rho(t) = Ct^2$ for $0 \\le t \\le 3$, and zero elsewhere. Find $C$.', answer: 1 / 9, tol: 0.02, hints: ['Set $\\int_0^3 Ct^2\\,\\dd t = 1$.'], solution: '$\\int_0^3 Ct^2\\,\\dd t = C\\Big[\\tfrac{t^3}{3}\\Big]_0^3 = 9C = 1$, so $C = \\tfrac19 \\approx 0.111$.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'Units', prompt: 'A particle’s position $x$ is measured in micrometers (µm). What are the units of its probability density $\\rho(x)$?', choices: ['µm', '1/µm', 'µm²', 'None: a density is a pure number'], answer: 1, why: ['Then $\\rho\\,\\dd x$ would be in µm², not a pure number.', '$\\rho(x)\\,\\dd x$ is a probability, a pure number, and $\\dd x$ is in µm, so $\\rho$ must be in 1/µm.', 'Then $\\rho\\,\\dd x$ would be in µm³.', 'Probabilities are pure numbers, but the density is probability per unit length.'], hints: ['$\\rho(x)\\,\\dd x$ must be a pure number.'], solution: '$\\rho(x)\\,\\dd x$ is a probability, a pure number, and $\\dd x$ carries micrometers, so $\\rho$ must carry 1/µm: probability per micrometer.' },
      { id: 'p3', level: 1, type: 'multi', tag: 'What can be a density?', prompt: 'Which of these can be a probability density, after choosing a suitable positive constant $A$ where one appears? Select all that apply.', choices: ['$Ax$ on $0 \\le x \\le 1$, zero elsewhere', '$A(x - 1)$ on $0 \\le x \\le 2$, zero elsewhere', '$Ae^{-x}$ for $x \\ge 0$, zero for $x < 0$', 'The constant $A$ on the whole real line', 'The constant 3 on $0 \\le x \\le \\tfrac13$, zero elsewhere'], answer: [0, 2, 4], hints: ['A density must be non-negative everywhere and have total area 1.', 'Values above 1 are allowed.'], solution: '(a) Yes: the area is $A/2$, so $A = 2$. (b) No: $x - 1$ is negative for $x < 1$, and no positive $A$ fixes that. (c) Yes: $\\int_0^\\infty e^{-x}\\,\\dd x = 1$, so $A = 1$. (d) No: the area is infinite for any $A > 0$. (e) Yes: the area is $3 \\times \\tfrac13 = 1$ already, even though the density exceeds 1.' },
      { id: 'p4', level: 2, type: 'numeric', tag: 'An interval', prompt: 'For the density of problem 1, $\\rho(t) = t^2/9$ on $0 \\le t \\le 3$, find $P(t \\le 1.5)$.', answer: 0.125, tolAbs: 0.006, hints: ['Integrate $t^2/9$ from 0 to 1.5.'], solution: '$P(t \\le 1.5) = \\int_0^{1.5} \\tfrac{t^2}{9}\\,\\dd t = \\tfrac19\\Big[\\tfrac{t^3}{3}\\Big]_0^{1.5} = \\tfrac19\\cdot\\tfrac{3.375}{3} = 0.125$. The first half of the range holds only one eighth of the probability, because the density grows like $t^2$.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A mean', prompt: 'For the same density, $\\rho(t) = t^2/9$ on $0 \\le t \\le 3$, find $\\langle t\\rangle$.', answer: 2.25, tolAbs: 0.001, hints: ['$\\langle t\\rangle = \\int_0^3 t \\cdot \\tfrac{t^2}{9}\\,\\dd t$.'], solution: '$\\langle t\\rangle = \\int_0^3 \\tfrac{t^3}{9}\\,\\dd t = \\tfrac19\\Big[\\tfrac{t^4}{4}\\Big]_0^3 = \\tfrac{81}{36} = 2.25$, well to the right of the midpoint 1.5.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A spread', prompt: 'For the same density, find the standard deviation $\\sigma$ of $t$.', answer: Math.sqrt(0.3375), tol: 0.005, hints: ['First find $\\langle t^2\\rangle = \\int_0^3 \\tfrac{t^4}{9}\\,\\dd t$.', 'Then use $\\sigma^2 = \\langle t^2\\rangle - \\langle t\\rangle^2$ with $\\langle t\\rangle = 2.25$.'], solution: '$\\langle t^2\\rangle = \\tfrac19\\Big[\\tfrac{t^5}{5}\\Big]_0^3 = \\tfrac{243}{45} = 5.4$. Then $\\sigma^2 = 5.4 - 2.25^2 = 5.4 - 5.0625 = 0.3375$, so $\\sigma \\approx 0.581$.' },
      { id: 'p7', level: 3, type: 'numeric', tag: 'A hump with a tail', prompt: 'A particle’s distance from a wall, $x$ in nanometers, has density $\\rho(x) = C\\,x\\,e^{-2x}$ for $x \\ge 0$, and zero for $x < 0$. Find $C$, then the average $\\langle x\\rangle$, then the probability that $x$ is larger than its average. Enter that probability.', answer: 3 * Math.exp(-2), tol: 0.012, hints: ['Integration by parts gives $\\int_0^\\infty x\\,e^{-2x}\\,\\dd x = \\tfrac14$ and $\\int_0^\\infty x^2 e^{-2x}\\,\\dd x = \\tfrac14$.', 'You should find $C = 4$ and $\\langle x\\rangle = 1$ nm. For the last step, an antiderivative of $x\\,e^{-2x}$ is $-\\tfrac{x}{2}e^{-2x} - \\tfrac14 e^{-2x}$.'], solution: '**Normalize.** By parts, $\\int_0^\\infty x\\,e^{-2x}\\,\\dd x = \\Big[-\\tfrac{x}{2}e^{-2x}\\Big]_0^\\infty + \\tfrac12\\int_0^\\infty e^{-2x}\\,\\dd x = 0 + \\tfrac14$, so $C = 4$. **Average.** By parts again, $\\int_0^\\infty x^2 e^{-2x}\\,\\dd x = \\Big[-\\tfrac{x^2}{2}e^{-2x}\\Big]_0^\\infty + \\int_0^\\infty x\\,e^{-2x}\\,\\dd x = \\tfrac14$, so $\\langle x\\rangle = 4 \\cdot \\tfrac14 = 1$ nm. **Tail.** $P(x > 1) = 4\\Big[-\\tfrac{x}{2}e^{-2x} - \\tfrac14 e^{-2x}\\Big]_1^\\infty = 4\\Big(\\tfrac12 + \\tfrac14\\Big)e^{-2} = 3e^{-2} \\approx 0.406$. Less than half of the probability lies beyond the average: the long tail on the right pulls the average above the typical result.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Within one sigma', prompt: 'The density $\\rho(x) = \\tfrac12\\cos x$ on $-\\tfrac{\\pi}{2} \\le x \\le \\tfrac{\\pi}{2}$, zero elsewhere, is normalized. Find the probability that $x$ lies within one standard deviation of its average.', answer: Math.sin(Math.sqrt(PI * PI / 4 - 2)), tol: 0.004, hints: ['By symmetry $\\langle x\\rangle = 0$, so $\\sigma^2 = \\langle x^2\\rangle = \\tfrac12\\int_{-\\pi/2}^{\\pi/2} x^2\\cos x\\,\\dd x$.', 'Integrate by parts twice: an antiderivative of $x^2\\cos x$ is $x^2\\sin x + 2x\\cos x - 2\\sin x$.', 'Then $P(|x| \\le \\sigma) = \\tfrac12\\int_{-\\sigma}^{\\sigma}\\cos x\\,\\dd x = \\sin\\sigma$.'], solution: 'The density is even, so $\\langle x\\rangle = 0$. Integrating by parts twice gives the antiderivative $x^2\\sin x + 2x\\cos x - 2\\sin x$. At $x = \\pi/2$ it equals $\\tfrac{\\pi^2}{4} - 2$, and at $x = -\\pi/2$ it equals $-\\tfrac{\\pi^2}{4} + 2$, so $\\int x^2\\cos x\\,\\dd x = \\tfrac{\\pi^2}{2} - 4$ and $\\sigma^2 = \\tfrac12\\big(\\tfrac{\\pi^2}{2} - 4\\big) = \\tfrac{\\pi^2}{4} - 2 \\approx 0.467$. So $\\sigma \\approx 0.684$. Finally $P(|x| \\le \\sigma) = \\tfrac12\\big[\\sin x\\big]_{-\\sigma}^{\\sigma} = \\sin\\sigma \\approx 0.632$. Roughly two thirds of the probability lies within one $\\sigma$, a pattern you will meet again for the Gaussian.' }
    ],
    keyIdeas: [
      'For a continuous quantity, any single exact value has probability zero; probabilities belong to intervals.',
      'A probability density $\\rho(x)$ is probability per unit length: $P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x$, the area under the curve.',
      'A density is never negative and is normalized, $\\int \\rho\\,\\dd x = 1$. It has units of one over length, so it can exceed one.',
      'Averages become integrals, $\\langle f(x)\\rangle = \\int f(x)\\,\\rho(x)\\,\\dd x$, and the shortcut $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$ still holds.'
    ],
    equations: [
      { label: 'Probability from a density', tex: 'P(a \\le x \\le b) = \\int_a^b \\rho(x)\\,\\dd x' },
      { label: 'Normalization', tex: '\\int_{-\\infty}^{\\infty} \\rho(x)\\,\\dd x = 1' },
      { label: 'Averages', tex: '\\langle x\\rangle = \\int x\\,\\rho(x)\\,\\dd x, \\qquad \\langle f(x)\\rangle = \\int f(x)\\,\\rho(x)\\,\\dd x' },
      { label: 'Variance', tex: '\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2' }
    ],
    terms: [
      { term: 'Continuous quantity', def: 'A quantity that can take any value in an interval, such as a position along a line.' },
      { term: 'Probability density', def: 'A function $\\rho(x) \\ge 0$ whose integral over an interval is the probability of that interval: probability per unit length.' },
      { term: 'Histogram', def: 'A bar chart of how many results fall into each bin. Scaled by $1/(N\\,\\Delta x)$, it approximates the density.' },
      { term: 'Uniform density', def: 'A density that is constant on an interval and zero outside it.' }
    ],
    further: [
      'The next lesson, M2.4, studies the Gaussian density and the integral behind it.',
      'In Unit 1, Lesson 1.2, the squared size of the wave function becomes a probability density for position.'
    ]
  });

  // =====================================================================================
  // M2.4  The Gaussian
  // =====================================================================================
  const gauss = (x, m, sg) => Math.exp(-(x - m) * (x - m) / (2 * sg * sg)) / (Math.sqrt(TAU) * sg);
  // piecewise eased value between [time, value] keys
  function keyed(g, t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return g.lerp(keys[i - 1][1], keys[i][1], g.U.easeInOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return keys[keys.length - 1][1];
  }

  QM.lesson({
    id: 'm2l4',
    title: 'The Gaussian',
    hook: 'The bell curve, its famous integral, and why it appears everywhere in this course.',
    objectives: [
      'Describe the Gaussian density and the roles of its center $\\mu$ and width $\\sigma$.',
      'Derive $\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\sqrt{\\pi}$, and scale it to $\\int_{-\\infty}^{\\infty} e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$.',
      'Find averages such as $\\langle x^2\\rangle$ by differentiating with respect to $a$, and use the 68, 95, 99.7 rule.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M2.4', title: 'The Gaussian', sub: 'The bell curve, and the one integral behind it' },
        say: ['One density appears in this course more than any other: the bell curve, called the Gaussian.', 'It describes measurement errors, the combined effect of many small random influences, and, later, the simplest quantum states of all.', 'In this lesson we meet its shape, compute the famous integral behind it, and learn to read its spread.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The shape $e^{-x^2}$, and its center $\\mu$ and width $\\sigma$', 'The famous integral: $\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\sqrt{\\pi}$', 'Any width, $\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$, and the normalized density', 'Averages by differentiating with respect to $a$', 'The 68, 95, 99.7 rule'] },
        say: ['Here is the plan.', 'We start with the shape, and the two numbers that place and stretch it.', 'Then we find the area under the basic bell, using a beautiful trick.', 'We scale that result to any width, and build the normalized Gaussian density.', 'We get the average of x squared by differentiating with respect to a parameter.', 'And we finish with how much probability lies within one, two, and three sigma of the center.'],
        hold: 1
      },
      {
        section: 'The shape',
        show: {
          type: 'canvas', title: 'The basic bell: $e^{-x^2}$',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 175, 900, 380, [-3.2, 3.2], [0, 1.15]);
            const bell = x => Math.exp(-x * x);
            g.grid(F, { yticks: [0, 0.5, 1], xticks: [-3, -2, -1, 0, 1, 2, 3] });
            g.fn(F, bell, { color: c.purple, width: 3, upto: g.U.easeInOut((s.T - 0.2) / 1.6) });
            g.tex('lab', 'y = e^{-x^2}', F.X(0.95) + 16, F.Y(0.62), { size: 28, color: c.purple, anchor: 'w', alpha: g.alpha(s, 0, 1.2) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const y1 = Math.exp(-1);
              g.dot(F.X(0), F.Y(1), { r: 8, color: c.gold, alpha: a1 });
              g.tex('top', 'e^{0} = 1', F.X(0), F.Y(1) - 26, { size: 24, color: c.gold, alpha: a1 });
              g.line(F.X(-1), F.Y(y1), F.X(1), F.Y(y1), { color: c.teal, width: 1.5, alpha: a1 });
              g.dot(F.X(-1), F.Y(y1), { r: 7, color: c.teal, alpha: a1 });
              g.dot(F.X(1), F.Y(y1), { r: 7, color: c.teal, alpha: a1 });
              g.tex('sym', '\\text{same height at } x = \\pm 1', F.X(0), F.Y(y1) + 26, { size: 22, color: c.teal, alpha: a1 });
            }
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              [[2, 'e^{-4} \\approx 0.018'], [3, 'e^{-9} \\approx 0.0001']].forEach((q, i) => {
                g.dot(F.X(q[0]), F.Y(Math.exp(-q[0] * q[0])), { r: 7, color: c.coral, alpha: a2 });
                g.tex('far' + i, q[1], F.X(q[0]), F.Y(0.17 + 0.15 * i), { size: 22, color: c.coral, alpha: a2 });
              });
            }
            g.md('cap', 'The curve never reaches zero, but it falls so fast that the total area is **finite**.', 640, 640, { size: 24, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Start with the simplest version: e to the minus x squared.', 'At x equals zero the exponent is zero, so the height is one. The curve is symmetric, because x and minus x have the same square.', 'Away from the center it falls fast: below two percent of the peak at x equals two, and about one ten-thousandth at three.', 'The curve never quite reaches zero. But it falls so fast that the total area under it is finite.']
      },
      {
        show: {
          type: 'canvas', title: 'Center and width',
          draw(g, s) {
            const c = g.c, F = g.frame(150, 215, 900, 330, [-4, 4], [0, 1.15]);
            g.grid(F, { yticks: [0, 0.5, 1], xticks: [-4, -3, -2, -1, 0, 1, 2, 3, 4] });
            g.tex('form', 'y = e^{-(x - \\mu)^2 / 2\\sigma^2}', 640, 165, { size: 32, alpha: g.alpha(s, 0) });
            const t1 = since(s, 1), t2 = since(s, 2), S0 = Math.SQRT1_2;
            const mu = t1 < 0 ? 0 : 1.5 * g.U.easeInOut(t1 / 2.2);
            const sg = t2 < 0 ? S0 : keyed(g, t2, [[0, S0], [2, 1.6], [4.5, 0.45], [6.5, 1]]);
            g.fn(F, x => Math.exp(-(x - mu) * (x - mu) / (2 * sg * sg)), { color: c.purple, width: 3 });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.vline(F, mu, { color: c.gold, width: 2.5, alpha: a1, y0: 0, y1: 1 });
              g.tex('mu', '\\text{peak at } x = \\mu', F.X(mu), F.Y(1) - 24, { size: 24, color: c.gold, alpha: a1 });
            }
            const a2 = g.alpha(s, 2);
            if (a2 > 0) g.tex('sgv', '\\sigma = ' + sg.toFixed(2), F.X(-3), F.Y(0.9), { size: 28, color: c.teal, alpha: a2 });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const y = F.Y(Math.exp(-0.5)), xa = F.X(mu - sg), xb = F.X(mu + sg);
              g.line(xa, y, xb, y, { color: c.teal, width: 3, alpha: a3 });
              g.line(xa, y - 9, xa, y + 9, { color: c.teal, width: 3, alpha: a3 });
              g.line(xb, y - 9, xb, y + 9, { color: c.teal, width: 3, alpha: a3 });
              g.tex('pm', '\\mu \\pm \\sigma', xb + 16, y, { size: 26, color: c.teal, anchor: 'w', alpha: a3 });
            }
          }
        },
        say: ['To move and stretch the bell, use the exponent minus x minus mu, squared, over two sigma squared, where mu and sigma are constants.', 'Changing mu slides the whole curve along the axis without changing its shape. The peak sits at x equals mu.', 'Changing sigma stretches the curve sideways. A larger sigma gives a wider bell, and a smaller one a narrower bell.', 'We will prove that mu is the average and sigma the standard deviation, which is why they carry those names.']
      },
      {
        section: 'The famous integral',
        show: {
          type: 'eq', title: 'The area under the bell', size: 'sm',
          lines: [
            { tex: 'I = \\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x', at: 0 },
            { tex: '\\text{no antiderivative made of elementary functions}', color: 'fg3', at: 1 },
            { tex: 'I^2 = \\Big(\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x\\Big)\\Big(\\int_{-\\infty}^{\\infty} e^{-y^2}\\,\\dd y\\Big)', note: 'the same number, with the variable renamed', at: 2 },
            { tex: '= \\int_{-\\infty}^{\\infty}\\!\\int_{-\\infty}^{\\infty} e^{-x^2}\\,e^{-y^2}\\,\\dd x\\,\\dd y', note: 'a product of integrals is a double integral', at: 3 },
            { tex: '= \\int_{-\\infty}^{\\infty}\\!\\int_{-\\infty}^{\\infty} e^{-(x^2 + y^2)}\\,\\dd x\\,\\dd y', note: 'combine the exponents', at: 4 }
          ]
        },
        say: ['Call the total area under the basic bell I.', 'No combination of elementary functions has e to the minus x squared as its derivative, so we cannot plug limits into an antiderivative.', 'The trick is to compute I squared instead, as I times I, with the variable in the second copy renamed y. The name of an integration variable does not matter.', 'A product of an x integral and a y integral is a double integral over the whole plane.', 'And e to the minus x squared times e to the minus y squared is e to the minus x squared plus y squared.']
      },
      {
        show: {
          type: 'canvas', title: 'Adding up the plane in rings',
          draw(g, s) {
            const c = g.c, cx = 360, cy = 392, R = 102;
            g.line(cx - 2.2 * R, cy, cx + 2.2 * R, cy, { color: c.axis, width: 1.5 });
            g.line(cx, cy - 2.2 * R, cx, cy + 2.2 * R, { color: c.axis, width: 1.5 });
            g.text('x', cx + 2.2 * R - 4, cy - 16, { font: 'mono', size: 17, color: c.fg3, align: 'right' });
            g.text('y', cx + 12, cy - 2.2 * R + 10, { font: 'mono', size: 17, color: c.fg3 });
            [0.85, 0.6, 0.35, 0.15, 0.04].forEach((lv, i) => g.circle(cx, cy, R * Math.sqrt(-Math.log(lv)), { color: c.purple, width: 2, alpha: (0.95 - 0.15 * i) * g.alpha(s, 0) }));
            g.text('circles where e^(−r²) is constant', cx, cy + 2.2 * R + 26, { font: 'mono', size: 15, color: c.fg3, align: 'center', alpha: g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const r = 0.95 + 0.65 * Math.sin(0.9 * (s.T - s.cues[1])), dr = 0.13, ctx = g.ctx;
              ctx.save(); ctx.globalAlpha = 0.5 * a1; ctx.fillStyle = c.gold; ctx.beginPath();
              ctx.arc(cx, cy, R * (r + dr / 2), 0, TAU); ctx.arc(cx, cy, R * (r - dr / 2), 0, TAU, true); ctx.fill(); ctx.restore();
              g.tex('ring', '2\\pi r\\,\\dd r', cx + R * (r + 0.1) * 0.7071 + 12, cy - R * (r + 0.1) * 0.7071 - 12, { size: 22, color: c.gold, anchor: 'sw', alpha: a1 });
            }
            g.tex('l0', 'I^2 = \\int\\!\\!\\int e^{-(x^2 + y^2)}\\,\\dd x\\,\\dd y', 925, 220, { size: 28, alpha: g.alpha(s, 0) });
            g.tex('l0b', 'x^2 + y^2 = r^2', 925, 295, { size: 26, color: c.fg2, alpha: g.alpha(s, 0) });
            g.tex('l1', '\\text{ring area} = 2\\pi r\\,\\dd r', 925, 375, { size: 26, color: c.gold, alpha: a1 });
            g.tex('l2', 'I^2 = \\int_0^{\\infty} e^{-r^2}\\,2\\pi r\\,\\dd r', 925, 465, { size: 30, color: c.purple, alpha: g.alpha(s, 2) });
            g.md('cap', 'Circular symmetry trades a hard integral along a line for an easy one over rings.', 925, 565, { size: 22, color: c.fg2, width: 440, alpha: g.alpha(s, 3) });
          }
        },
        say: ['On the plane, the integrand depends only on x squared plus y squared, the squared distance r squared from the origin. So it is constant on circles.', 'So add up the plane in thin rings. A ring of radius r and thickness d r has length two pi r, so its area is two pi r d r.', 'On that ring the integrand is e to the minus r squared, so I squared is the integral from zero to infinity of that, times two pi r d r.', 'In words: circular symmetry lets us trade a hard integral along a line for an easy one over rings.']
      },
      {
        show: {
          type: 'eq', title: 'Finish with a substitution',
          lines: [
            { tex: 'I^2 = \\int_0^{\\infty} e^{-r^2}\\,2\\pi r\\,\\dd r', at: 0 },
            { tex: 'u = r^2, \\qquad \\dd u = 2r\\,\\dd r', note: 'substitute; the limits stay $0$ and $\\infty$', at: 1 },
            { tex: 'I^2 = \\pi\\int_0^{\\infty} e^{-u}\\,\\dd u = \\pi\\Big[-e^{-u}\\Big]_0^{\\infty}', at: 2 },
            { tex: '= \\pi\\,\\big(0 - (-1)\\big) = \\pi', at: 3 },
            { tex: 'I = \\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\sqrt{\\pi} \\approx 1.77', at: 4, box: true }
          ]
        },
        say: ['We are left with the ring integral, and the extra factor of r makes it easy.', 'Substitute u equals r squared. Then d u is two r d r, which absorbs the two and the r. The limits stay zero and infinity.', 'What remains is pi times the integral of e to the minus u. Its antiderivative is minus e to the minus u.', 'Between the limits, that gives zero minus minus one, which is one. So I squared is pi.', 'Since I is positive, I is the square root of pi, about one point seven seven.', 'In words: the area under e to the minus x squared is root pi. The rest of this lesson follows from this one fact.'],
        hold: 1.5
      },
      {
        section: 'Any width',
        show: {
          type: 'eq', title: 'Bells of any width',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} e^{-a x^2}\\,\\dd x, \\qquad a > 0', at: 0 },
            { tex: 'u = \\sqrt{a}\\,x, \\qquad \\dd x = \\frac{\\dd u}{\\sqrt{a}}', note: 'then $a x^2 = u^2$', at: 1 },
            { tex: '= \\frac{1}{\\sqrt a}\\int_{-\\infty}^{\\infty} e^{-u^2}\\,\\dd u = \\frac{\\sqrt\\pi}{\\sqrt a}', at: 2 },
            { tex: '\\int_{-\\infty}^{\\infty} e^{-a x^2}\\,\\dd x = \\sqrt{\\frac{\\pi}{a}}', at: 3, box: true }
          ]
        },
        say: ['Now allow any width: e to the minus a x squared, for a positive constant a. A larger a gives a narrower bell.', 'Substitute u equals root a times x. Then a x squared becomes u squared, and d x becomes d u over root a.', 'The constant one over root a comes outside, and the integral that remains is the one we just found, root pi.', 'So the area under e to the minus a x squared is the square root of pi over a. Narrower bells have smaller areas, as they should.'],
        hold: 1,
        ask: { q: 'What is $\\int_{-\\infty}^{\\infty} e^{-4x^2}\\,\\dd x$?', choices: ['$\\sqrt{\\pi}/2$', '$\\sqrt{\\pi}/4$', '$2\\sqrt{\\pi}$', '$\\pi/4$'], answer: 0, explain: 'Here $a = 4$, so the area is $\\sqrt{\\pi/4} = \\sqrt{\\pi}/2$. Making $a$ four times larger halves the width of the bell, and so halves its area.' }
      },
      {
        show: {
          type: 'eq', title: 'The normalized Gaussian density',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} e^{-(x - \\mu)^2/2\\sigma^2}\\,\\dd x = \\int_{-\\infty}^{\\infty} e^{-u^2/2\\sigma^2}\\,\\dd u', note: 'shift: $u = x - \\mu$', at: 1 },
            { tex: '= \\sqrt{\\frac{\\pi}{1/2\\sigma^2}} = \\sqrt{2\\pi\\sigma^2} = \\sqrt{2\\pi}\\,\\sigma', note: 'the integral with $a = 1/2\\sigma^2$', at: 2 },
            { tex: '\\rho(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-(x - \\mu)^2/2\\sigma^2}', note: 'divide by the area', at: 3, box: true }
          ]
        },
        say: ['Now build a probability density. First, find the area under the shifted and stretched bell.', 'Shifting by mu cannot change the area over the whole line. Substitute u equals x minus mu; the limits stay infinite.', 'This is our integral with a equal to one over two sigma squared. So the area is the square root of two pi sigma squared, which is root two pi, times sigma.', 'Divide by that area, and the total becomes one. This is the normalized Gaussian density, the bell curve of probability.'],
        hold: 1.2
      },
      {
        section: 'Averages from a derivative',
        show: {
          type: 'eq', title: 'A trick: differentiate with respect to $a$', size: 'sm',
          lines: [
            { tex: '\\int_{-\\infty}^{\\infty} e^{-a x^2}\\,\\dd x = \\sqrt{\\pi}\\,a^{-1/2}', note: 'true for every $a > 0$', at: 1 },
            { tex: '\\frac{\\partial}{\\partial a}\\,e^{-a x^2} = -x^2\\,e^{-a x^2}', note: 'chain rule, with $x$ held fixed', at: 2 },
            { tex: '\\frac{\\dd}{\\dd a}\\int_{-\\infty}^{\\infty} e^{-a x^2}\\,\\dd x = -\\int_{-\\infty}^{\\infty} x^2\\,e^{-a x^2}\\,\\dd x', note: 'the derivative passes inside', at: 3 },
            { tex: '\\frac{\\dd}{\\dd a}\\Big(\\sqrt{\\pi}\\,a^{-1/2}\\Big) = -\\tfrac12\\sqrt{\\pi}\\,a^{-3/2}', note: 'the power rule', at: 4 },
            { tex: '\\int_{-\\infty}^{\\infty} x^2\\,e^{-a x^2}\\,\\dd x = \\tfrac12\\sqrt{\\pi}\\,a^{-3/2} = \\frac{1}{2a}\\sqrt{\\frac{\\pi}{a}}', at: 5, box: true }
          ]
        },
        say: ['The average of x squared needs the integral of x squared times the bell. A trick makes it easy.', 'Our result holds for every positive a. Write it as root pi times a to the minus one half.', 'Differentiate the integrand with respect to a, holding x fixed. The chain rule brings down a factor of minus x squared.', 'Now differentiate both sides of the equation. On the left, the derivative passes inside the integral, which is allowed because the bell dies off so fast.', 'On the right, the power rule gives minus one half root pi, times a to the minus three halves.', 'Set the two sides equal and cancel the signs. The integral of x squared times the bell is one over two a, times root pi over a.'],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'The spread of the Gaussian', size: 'sm',
          lines: [
            { tex: '\\langle x\\rangle = \\mu', note: 'the density is symmetric about $\\mu$', at: 1 },
            { tex: '\\langle (x - \\mu)^2\\rangle = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\int_{-\\infty}^{\\infty} u^2\\,e^{-u^2/2\\sigma^2}\\,\\dd u', note: 'shift: $u = x - \\mu$', at: 2 },
            { tex: '= \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\cdot\\frac{1}{2a}\\sqrt{\\frac{\\pi}{a}}, \\qquad a = \\frac{1}{2\\sigma^2}', note: 'the moment formula', at: 3 },
            { tex: '= \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\cdot\\sigma^2\\cdot\\sqrt{2\\pi}\\,\\sigma = \\sigma^2', note: 'since $\\tfrac{1}{2a} = \\sigma^2$ and $\\sqrt{\\pi/a} = \\sqrt{2\\pi}\\,\\sigma$', at: 4, box: true }
          ]
        },
        say: ['Now we can check the names.', 'The density is symmetric about mu, so its average is mu.','For the variance, average the squared deviation, x minus mu, squared. Shift to u equals x minus mu.', 'That integral is our moment formula, with a equal to one over two sigma squared.', 'One over two a is sigma squared, and root pi over a is root two pi times sigma. Everything cancels except sigma squared.', 'In words: the sigma in the Gaussian is exactly its standard deviation. That is what the two in the exponent was for.'],
        hold: 1.2
      },
      {
        section: 'Reading a Gaussian',
        show: {
          type: 'canvas', title: 'How much lies within one, two, and three sigma',
          draw(g, s) {
            const c = g.c, F = g.frame(170, 160, 940, 320, [-4, 4], [0, 0.44]);
            g.grid(F, { yticks: [0, 0.1, 0.2, 0.3, 0.4], xticks: [-3, -2, -1, 0, 1, 2, 3], fmtX: v => (v === 0 ? 'μ' : (v > 0 ? '+' : '−') + Math.abs(v) + 'σ') });
            const pct = ['68.3%', '95.4%', '99.7%'];
            [3, 2, 1].forEach(k => {
              const a = g.alpha(s, k, 0.6); if (a <= 0) return;
              const xs = [], ys = []; for (let i = 0; i <= 200; i++) { const x = -k + 2 * k * i / 200; xs.push(x); ys.push(gauss(x, 0, 1)); }
              g.area(F, xs, ys, { color: c.purple, alpha: (0.62 - 0.17 * k) * a });
              const yb = F.Y(0) + 42 + 38 * (k - 1);
              g.line(F.X(-k), yb, F.X(k), yb, { color: c.fg2, width: 2, alpha: a });
              g.line(F.X(-k), yb - 8, F.X(-k), yb + 8, { color: c.fg2, width: 2, alpha: a });
              g.line(F.X(k), yb - 8, F.X(k), yb + 8, { color: c.fg2, width: 2, alpha: a });
              g.text(pct[k - 1], F.X(k) + 16, yb, { font: 'mono', size: 20, color: c.fg, alpha: a });
            });
            g.fn(F, x => gauss(x, 0, 1), { color: c.purple, width: 3 });
            g.md('cap', 'These areas have no elementary formula: they are computed numerically.', 640, 640, { size: 23, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Finally, a rule of thumb you will use constantly.', 'About sixty-eight percent of the probability lies within one sigma of the center.', 'About ninety-five percent lies within two sigma.', 'And about ninety-nine point seven percent lies within three sigma. Results beyond three sigma are rare, about three in a thousand.', 'These percentages are areas with no elementary formula. They are computed numerically, and they are worth remembering.'],
        ask: { q: 'Machined bolts have lengths that follow a Gaussian with $\\mu = 50.0$ mm and $\\sigma = 0.1$ mm. About what fraction are longer than 50.1 mm?', choices: ['About 16 percent', 'About 32 percent', 'About 5 percent', 'About 68 percent'], answer: 0, explain: '50.1 mm is one $\\sigma$ above the mean. About 68 percent lie within one $\\sigma$, so about 32 percent lie outside, and by symmetry half of those are on the long side: about 16 percent.' }
      },
      {
        show: {
          type: 'cards', title: 'Gaussians in quantum mechanics', cols: 3,
          cards: [
            { k: 'THE OSCILLATOR', head: 'The lowest state', body: 'The lowest-energy state of a quantum oscillator has a Gaussian probability density (Unit 2).', at: 1 },
            { k: 'WAVE PACKETS', head: 'As sharp as allowed', body: 'The packets that make the uncertainty product $\\sigma_x\\sigma_p$ as small as possible are Gaussians (Unit 1).', at: 2 },
            { k: 'INTEGRALS', head: 'One formula, many uses', body: '$\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$ and its derivatives in $a$ handle most of them.', at: 3 }
          ]
        },
        say: ['Why does a quantum course care so much about one bell curve?', 'The lowest-energy state of a quantum oscillator, a model of a vibrating molecule, has a Gaussian density, as Unit 2 will show.', 'Wave packets that make position and momentum as sharp as nature allows, together, are Gaussians too, as Unit 1 will show.', 'And today’s integrals handle most of the calculations those states require.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The Gaussian $\\rho(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-(x-\\mu)^2/2\\sigma^2}$ has average $\\mu$ and standard deviation $\\sigma$.',
            '$\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\sqrt{\\pi}$, found by squaring and adding up the plane in rings.',
            'A substitution gives $\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$; differentiating in $a$ gives the averages of powers.',
            'About 68, 95, and 99.7 percent lie within one, two, and three $\\sigma$ of the center.'
          ]
        },
        say: ['To recap.', 'The Gaussian density is fixed by its center mu, the average, and its width sigma, the standard deviation.', 'The area under e to the minus x squared is root pi. We found it by squaring the integral and adding up the plane in rings.', 'A substitution scales that to any width, and differentiating with respect to a gives averages like the average of x squared.', 'And about sixty-eight, ninety-five, and ninety-nine point seven percent of the probability lies within one, two, and three sigma.']
      }
    ],
    explore: [
      {
        sim: 'm2Gauss', title: 'The Gaussian density',
        config: { mu: 0, sigma: 1, a: -1, b: 1 },
        intro: 'The purple curve is the normalized Gaussian with center $\\mu$ and width $\\sigma$. The gold area is the probability that $x$ lies between $a$ and $b$; drag its edges or use the sliders. The readouts give the peak height and the interval’s ends measured in units of $\\sigma$ from $\\mu$.',
        tasks: [
          'With $\\sigma = 1$, read the peak height. Before you move the slider, predict the peak height at $\\sigma = 0.5$, using $1/(\\sqrt{2\\pi}\\,\\sigma)$. Then check.',
          'Press **μ ± σ** and note the probability. Now pick any other $\\mu$ and $\\sigma$, press **μ ± σ** again, and compare. Explain why the probability does not change.',
          'Adjust the interval to a symmetric range $\\mu \\pm k\\sigma$ that holds exactly half of the probability. Read $k$ from the readouts. Is it more or less than 1, and why?',
          'Shade only the right tail, from $\\mu + 2\\sigma$ to the right edge. Before you read the probability, predict it from the 95 percent rule. Then turn on the bands and check.'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading a Gaussian from its formula',
        prompt: 'A measured position has density $\\rho(x) = \\dfrac{1}{\\sqrt{8\\pi}}\\,e^{-(x + 1)^2/8}$, with $x$ in micrometers. Find its average and standard deviation, check the prefactor, and estimate $P(-3 \\le x \\le 1)$ and $P(x > 3)$.',
        steps: [
          '**Match the exponent.** Compare $-(x + 1)^2/8$ with $-(x - \\mu)^2/2\\sigma^2$. Writing $x + 1 = x - (-1)$ gives $\\mu = -1$ µm.',
          '**Find the width.** The denominators match when $2\\sigma^2 = 8$, so $\\sigma^2 = 4$ and $\\sigma = 2$ µm.',
          '**Check the prefactor.** A normalized Gaussian has prefactor $\\dfrac{1}{\\sqrt{2\\pi}\\,\\sigma} = \\dfrac{1}{2\\sqrt{2\\pi}} = \\dfrac{1}{\\sqrt{4 \\cdot 2\\pi}} = \\dfrac{1}{\\sqrt{8\\pi}}$. It matches, so the density is normalized.',
          '**Translate the interval into sigmas.** $-3 = \\mu - \\sigma$ and $1 = \\mu + \\sigma$, so $-3 \\le x \\le 1$ is the range $\\mu \\pm \\sigma$.',
          '**Use the rule.** About 68 percent of the probability lies within one $\\sigma$, so $P(-3 \\le x \\le 1) \\approx 0.68$.',
          '**A tail.** $x = 3$ is $\\mu + 2\\sigma$. About 95 percent lies within $2\\sigma$, so about 5 percent lies outside, split equally between the two tails: $P(x > 3) \\approx 0.025$. The more precise 95.4 percent gives $0.023$.'
        ],
        takeaway: 'Read $\\mu$ and $\\sigma$ off the exponent, check the prefactor $1/(\\sqrt{2\\pi}\\,\\sigma)$, and convert every interval into multiples of $\\sigma$ from $\\mu$ before using the 68, 95, 99.7 rule.'
      },
      {
        title: 'The fourth power from two derivatives',
        prompt: 'Find $\\langle x^4\\rangle$ for a Gaussian with $\\mu = 0$ and standard deviation $\\sigma$, using only $\\int_{-\\infty}^{\\infty} e^{-ax^2}\\,\\dd x = \\sqrt{\\pi}\\,a^{-1/2}$.',
        steps: [
          '**Name the integral.** Let $I(a) = \\int_{-\\infty}^{\\infty} e^{-ax^2}\\,\\dd x = \\sqrt{\\pi}\\,a^{-1/2}$.',
          '**One derivative.** Differentiating inside the integral brings down $-x^2$: $I\'(a) = -\\int x^2 e^{-ax^2}\\,\\dd x$, and on the right, $I\'(a) = -\\tfrac12\\sqrt\\pi\\,a^{-3/2}$.',
          '**A second derivative.** Another derivative brings down another $-x^2$, so $I\'\'(a) = \\int x^4 e^{-ax^2}\\,\\dd x$. On the right, $\\dfrac{\\dd}{\\dd a}\\big(-\\tfrac12\\sqrt\\pi\\,a^{-3/2}\\big) = \\tfrac34\\sqrt\\pi\\,a^{-5/2}$.',
          '**Divide by the area.** The average uses the normalized density, so $\\langle x^4\\rangle = \\dfrac{\\int x^4 e^{-ax^2}\\,\\dd x}{\\int e^{-ax^2}\\,\\dd x} = \\dfrac{\\tfrac34\\sqrt\\pi\\,a^{-5/2}}{\\sqrt\\pi\\,a^{-1/2}} = \\dfrac{3}{4a^2}$.',
          '**Put in the width.** For the Gaussian, $a = 1/(2\\sigma^2)$, so $\\dfrac{1}{a^2} = 4\\sigma^4$ and $\\langle x^4\\rangle = \\tfrac34 \\cdot 4\\sigma^4 = 3\\sigma^4$.',
          '**Check.** The same division after one derivative gives $\\langle x^2\\rangle = \\dfrac{\\tfrac12\\sqrt\\pi\\,a^{-3/2}}{\\sqrt\\pi\\,a^{-1/2}} = \\dfrac{1}{2a} = \\sigma^2$, as it must.',
          '**Interpret.** The ratio $\\langle x^4\\rangle/\\sigma^4 = 3$ is the same for every Gaussian, whatever its width. Flatter or more sharply peaked shapes give other values, so this one number helps tell shapes apart.'
        ],
        takeaway: 'Treat a constant in the integrand as a variable and differentiate with respect to it. One known integral then produces a whole family.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'A narrower bell', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} e^{-9x^2}\\,\\dd x$.', answer: Math.sqrt(PI) / 3, tol: 0.003, hints: ['Use $\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$ with $a = 9$.'], solution: 'With $a = 9$, the integral is $\\sqrt{\\pi/9} = \\sqrt{\\pi}/3 \\approx 0.591$. The bell is three times narrower than $e^{-x^2}$, so its area is three times smaller.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Read off the width', prompt: 'A Gaussian density is proportional to $e^{-(x - 5)^2/18}$. What is its standard deviation?', answer: 3, tolAbs: 1e-6, hints: ['Match $18$ with $2\\sigma^2$.'], solution: 'Comparing with $e^{-(x - \\mu)^2/2\\sigma^2}$ gives $2\\sigma^2 = 18$, so $\\sigma^2 = 9$ and $\\sigma = 3$. The center is $\\mu = 5$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Within two sigma', prompt: 'A Gaussian has $\\mu = 10$ and $\\sigma = 2$. About what fraction of its probability lies between 6 and 14?', choices: ['About 68 percent', 'About 95 percent', 'About 99.7 percent', 'About 50 percent'], answer: 1, why: ['That is the fraction within one $\\sigma$, between 8 and 12.', '6 and 14 are $\\mu \\pm 2\\sigma$, which holds about 95 percent.', 'That is the fraction within three $\\sigma$, between 4 and 16.', 'Half the probability lies within about $0.67\\sigma$ of the center.'], hints: ['Express 6 and 14 as $\\mu \\pm k\\sigma$.'], solution: '$6 = 10 - 2 \\times 2$ and $14 = 10 + 2 \\times 2$, so the interval is $\\mu \\pm 2\\sigma$, which holds about 95 percent of the probability.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'Gaussian facts', prompt: 'Select all the true statements about the normalized Gaussian $\\rho(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-(x - \\mu)^2/2\\sigma^2}$.', choices: ['Its peak height is $1/(\\sqrt{2\\pi}\\,\\sigma)$', 'Doubling $\\sigma$ doubles the peak height', 'Its average is $\\mu$', '$\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\pi$', 'About 5 percent of its probability lies more than $2\\sigma$ from $\\mu$'], answer: [0, 2, 4], hints: ['The peak is at $x = \\mu$, where the exponential equals 1.', 'The total area stays 1 as the bell widens.'], solution: 'At $x = \\mu$ the exponential is 1, so the peak height is $1/(\\sqrt{2\\pi}\\,\\sigma)$. Doubling $\\sigma$ therefore halves the peak, which keeps the area at 1 as the bell widens. The average is $\\mu$ by symmetry. The basic integral is $\\sqrt{\\pi}$, not $\\pi$: $\\pi$ is its square. Finally, about 95 percent lies within $2\\sigma$, so about 5 percent lies outside.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A beam spot', prompt: 'Atoms in a beam land on a detector at positions $y$, in millimeters, with density $N e^{-y^2/8}$. Find the constant $N$ that normalizes the density, in units of 1/mm.', answer: 1 / Math.sqrt(8 * PI), tol: 0.003, hints: ['The area under $e^{-y^2/8}$ is $\\sqrt{\\pi/a}$ with $a = 1/8$.'], solution: 'With $a = \\tfrac18$, $\\int_{-\\infty}^{\\infty} e^{-y^2/8}\\,\\dd y = \\sqrt{8\\pi} \\approx 5.01$ mm, so $N = 1/\\sqrt{8\\pi} \\approx 0.199$ per mm. Check against the standard form: $2\\sigma^2 = 8$ gives $\\sigma = 2$ mm, and $1/(\\sqrt{2\\pi} \\cdot 2) \\approx 0.199$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A narrow bell', prompt: 'The density $\\rho(x) = \\sqrt{2/\\pi}\\,e^{-2x^2}$ is normalized. Find $\\langle x^2\\rangle$.', answer: 0.25, tolAbs: 0.001, hints: ['Use $\\int x^2 e^{-ax^2}\\,\\dd x = \\frac{1}{2a}\\sqrt{\\pi/a}$ with $a = 2$.'], solution: '$\\langle x^2\\rangle = \\sqrt{2/\\pi}\\cdot\\tfrac{1}{2\\cdot 2}\\sqrt{\\pi/2} = \\tfrac14\\sqrt{\\tfrac{2}{\\pi}\\cdot\\tfrac{\\pi}{2}} = \\tfrac14$. Check: $a = 2$ means $2\\sigma^2 = \\tfrac12$, so $\\sigma^2 = \\tfrac14$, and with $\\mu = 0$, $\\langle x^2\\rangle = \\sigma^2$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Off center', prompt: 'A Gaussian has $\\mu = 3$ and $\\sigma = 0.5$. Find $\\langle x^2\\rangle$.', answer: 9.25, tolAbs: 0.001, hints: ['Turn the shortcut from Lesson M2.2 around: $\\langle x^2\\rangle = \\sigma^2 + \\langle x\\rangle^2$.'], solution: 'From $\\sigma^2 = \\langle x^2\\rangle - \\langle x\\rangle^2$: $\\langle x^2\\rangle = \\sigma^2 + \\mu^2 = 0.25 + 9 = 9.25$. Most of it comes from the center being far from zero; the spread adds only 0.25.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Three derivatives', prompt: 'Evaluate $\\displaystyle\\int_{-\\infty}^{\\infty} x^6\\,e^{-x^2}\\,\\dd x$.', answer: 15 * Math.sqrt(PI) / 8, tol: 0.01, hints: ['Each derivative of $\\int e^{-ax^2}\\,\\dd x$ with respect to $a$ brings down $-x^2$. You need three, then set $a = 1$.', 'Differentiate $\\sqrt\\pi\\,a^{-1/2}$ three times: $\\sqrt\\pi\\,(-\\tfrac12)(-\\tfrac32)(-\\tfrac52)\\,a^{-7/2}$.'], solution: 'Three derivatives of the left side give $-\\int x^6 e^{-ax^2}\\,\\dd x$. Three derivatives of $\\sqrt\\pi\\,a^{-1/2}$ give $\\sqrt\\pi\\,(-\\tfrac12)(-\\tfrac32)(-\\tfrac52)\\,a^{-7/2} = -\\tfrac{15}{8}\\sqrt\\pi\\,a^{-7/2}$. So $\\int x^6 e^{-ax^2}\\,\\dd x = \\tfrac{15}{8}\\sqrt\\pi\\,a^{-7/2}$, and at $a = 1$ this is $\\tfrac{15}{8}\\sqrt\\pi \\approx 3.32$. The pattern $1 \\cdot 3 \\cdot 5$ in the numerator continues for higher powers.' },
      { id: 'p9', level: 3, type: 'numeric', tag: 'Two bells in one', prompt: 'A measured position has the density $\\rho(x) = \\tfrac12\\,g_-(x) + \\tfrac12\\,g_+(x)$, an equal mix of two Gaussians: $g_-$ has center $-1.5$ and $g_+$ has center $+1.5$, and both have standard deviation $0.6$. Find the standard deviation of $x$.', answer: Math.sqrt(2.61), tol: 0.012, hints: ['By symmetry $\\langle x\\rangle = 0$, so you need only $\\langle x^2\\rangle$.', 'The integral for $\\langle x^2\\rangle$ splits into one half of each Gaussian’s own $\\langle x^2\\rangle$, and for a Gaussian with center $\\pm 1.5$ that is $0.6^2 + 1.5^2$, as in problem 7.'], solution: 'The density is symmetric about 0, so $\\langle x\\rangle = 0$. The integral for $\\langle x^2\\rangle$ splits over the two halves: $\\langle x^2\\rangle = \\tfrac12\\int x^2 g_-\\,\\dd x + \\tfrac12\\int x^2 g_+\\,\\dd x = \\tfrac12(0.36 + 2.25) + \\tfrac12(0.36 + 2.25) = 2.61$. So $\\sigma = \\sqrt{2.61} \\approx 1.62$, much larger than the width 0.6 of either bell: the spread here comes mostly from the gap between the two centers. This is the **Two peaks** density in the sampler of Lesson M2.3, so you can check the value there.' }
    ],
    keyIdeas: [
      'The Gaussian density $\\rho(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-(x-\\mu)^2/2\\sigma^2}$ has average $\\mu$ and standard deviation $\\sigma$.',
      'Squaring $\\int e^{-x^2}\\,\\dd x$ and adding up the plane in rings gives $\\sqrt{\\pi}$; a substitution then gives $\\int e^{-ax^2}\\,\\dd x = \\sqrt{\\pi/a}$.',
      'Differentiating $\\sqrt{\\pi}\\,a^{-1/2}$ with respect to $a$ gives integrals of powers: $\\int x^2 e^{-ax^2}\\,\\dd x = \\frac{1}{2a}\\sqrt{\\pi/a}$, and so on.',
      'About 68, 95, and 99.7 percent of a Gaussian lies within one, two, and three $\\sigma$ of its center.'
    ],
    equations: [
      { label: 'Gaussian integral', tex: '\\int_{-\\infty}^{\\infty} e^{-ax^2}\\,\\dd x = \\sqrt{\\frac{\\pi}{a}}' },
      { label: 'Second moment', tex: '\\int_{-\\infty}^{\\infty} x^2\\,e^{-ax^2}\\,\\dd x = \\frac{1}{2a}\\sqrt{\\frac{\\pi}{a}}' },
      { label: 'Normalized Gaussian', tex: '\\rho(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-(x-\\mu)^2/2\\sigma^2}' },
      { label: 'Its average and spread', tex: '\\langle x\\rangle = \\mu, \\qquad \\langle (x - \\mu)^2\\rangle = \\sigma^2' }
    ],
    terms: [
      { term: 'Gaussian', def: 'The bell-shaped density $\\propto e^{-(x-\\mu)^2/2\\sigma^2}$, fixed entirely by its average $\\mu$ and standard deviation $\\sigma$.' },
      { term: 'Gaussian integral', def: 'The result $\\int_{-\\infty}^{\\infty} e^{-x^2}\\,\\dd x = \\sqrt{\\pi}$, and its scaled form $\\sqrt{\\pi/a}$.' },
      { term: 'Moment', def: 'An average of a power of $x$, such as $\\langle x^2\\rangle$ or $\\langle x^4\\rangle$.' },
      { term: '68, 95, 99.7 rule', def: 'The fractions of a Gaussian’s probability within one, two, and three standard deviations of its center.' }
    ],
    further: [
      'Lesson M5.4 extends these integrals to exponents with a linear term, by completing the square, and collects a table of Gaussian integrals for later use.',
      'In Unit 2 the lowest state of the harmonic oscillator turns out to be a Gaussian, and in Unit 1, Lesson 1.12, Gaussian packets meet the uncertainty principle.'
    ]
  });
})();
