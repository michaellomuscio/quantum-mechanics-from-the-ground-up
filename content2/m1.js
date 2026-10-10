/* Part I · Unit M1 · Complex numbers. Lesson M1.1 is the edition-2 pilot: the reference for pace and depth. */
(function () {
  'use strict';

  QM.lesson({
    id: 'm1l1',
    title: 'Numbers off the number line',
    hook: 'Why we need a number whose square is minus one, where such numbers live, and how to add and multiply them by hand.',
    objectives: [
      'Say what the number $i$ is, and simplify any power of $i$.',
      'Write a complex number as $a + bi$, name its real and imaginary parts, and plot it in the complex plane.',
      'Add, subtract, and multiply complex numbers by hand, and picture addition as adding arrows.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M1.1', title: 'Numbers off the number line', sub: 'The number $i$, the complex plane, and how to calculate with it' },
        say: ['Welcome to the first lesson.', 'Quantum mechanics is written in complex numbers, so that is where we begin.', 'You do not need to have seen them before. We will build them from scratch, one step at a time.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['An equation with no real answer: $x^2 = -1$', 'A new number, $i$, invented to answer it', 'Complex numbers $a + bi$ and the complex plane', 'Adding and subtracting', 'Multiplying, and a first glimpse of rotation'] },
        say: ['Here is the plan.', 'We start with an equation that has no answer among the ordinary numbers.', 'We invent a new number to answer it.', 'Then we build complex numbers and find a picture for them.', 'Then we learn to add and subtract them.', 'And finally we multiply them, where something surprising appears.'],
        hold: 1
      },
      {
        section: 'A missing answer',
        show: {
          type: 'canvas', title: 'Squares are never negative',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(330, 160, 620, 440, [-3, 3], [-2, 7]);
            g.grid(F, { yticks: [-1, 0, 2, 4, 6], xticks: [-3, -2, -1, 0, 1, 2, 3], alpha: g.alpha(s, 0) });
            g.fn(F, x => x * x, { color: c.purple, width: 3, upto: g.U.easeInOut((s.T - 0.3) / 1.6) });
            g.tex('lab', 'y = x^2', F.X(2.15) + 14, F.Y(4.6), { size: 28, anchor: 'w', color: c.purple, alpha: g.alpha(s, 0, 1.2) });
            // a sample point: a negative number, squared
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              const x0 = -1.7;
              g.vline(F, x0, { color: c.fg3, y0: 0, y1: x0 * x0, alpha: a1 });
              g.dot(F.X(x0), F.Y(x0 * x0), { r: 8, color: c.gold, alpha: a1 });
              g.tex('neg', '(-1.7)^2 = 2.89', F.X(x0) - 16, F.Y(x0 * x0) - 22, { size: 24, anchor: 'e', color: c.gold, alpha: a1 });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.hline(F, -1, { color: c.coral, width: 2.5, alpha: a3 });
              g.tex('m1', 'y = -1', F.X(3) + 14, F.Y(-1), { size: 26, anchor: 'w', color: c.coral, alpha: a3 });
              g.md('never', 'The line never meets the curve: no real $x$ has $x^2 = -1$.', 640, 660, { size: 24, color: c.fg2, alpha: g.alpha(s, 4) });
            }
          }
        },
        say: ['Start with a familiar fact.', 'Square any real number, and the result is zero or positive. A negative number times itself is positive, as minus one point seven squared shows.', 'So the graph of y equals x squared never dips below the horizontal axis.', 'Now ask for a number whose square is minus one. That means the curve would have to reach the height minus one.', 'It never does. The equation x squared equals minus one has no solution among the real numbers.'],
        hold: 1
      },
      {
        show: { type: 'big', kicker: 'A NEW NUMBER', text: 'Define $i$ by one rule: $\\;i^2 = -1$', sub: 'Everything else follows from the ordinary rules of algebra.' },
        say: ['Mathematicians have met this kind of problem before. Negative numbers and fractions were once missing answers too.', 'Each time, the fix was to enlarge the number system.', 'So we declare a new number, called i, with exactly one defining property: i squared equals minus one.', 'We assume nothing else about i. From here on, we use only the usual rules of algebra, together with that one fact.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'Powers of $i$',
          lines: [
            { tex: 'i^1 = i', at: 0 },
            { tex: 'i^2 = -1', note: 'the definition', at: 1 },
            { tex: 'i^3 = i^2 \\cdot i = (-1)\\,i = -i', at: 2 },
            { tex: 'i^4 = i^2 \\cdot i^2 = (-1)(-1) = 1', at: 3 },
            { tex: 'i^5 = i^4 \\cdot i = i, \\quad \\text{and the cycle repeats every four powers}', at: 4, box: true }
          ]
        },
        say: ['Let us see what that one rule implies. i to the first power is just i.', 'i squared is minus one. That is the definition.', 'For i cubed, split it as i squared times i. That is minus one times i, which is minus i.', 'For i to the fourth, split it as i squared times i squared. Minus one times minus one is plus one.', 'And i to the fifth is i to the fourth times i, which is i again. The powers cycle: i, minus one, minus i, one, and around again.'],
        hold: 1.5,
        ask: { q: 'Using the cycle, what is $i^6$?', choices: ['$1$', '$-1$', '$i$', '$-i$'], answer: 1, explain: '$i^6 = i^4 \\cdot i^2 = 1 \\cdot (-1) = -1$. Divide the exponent by 4: the remainder 2 says $i^6$ behaves like $i^2$.' }
      },
      {
        section: 'Complex numbers',
        show: {
          type: 'eq', title: 'A complex number has two parts',
          lines: [
            { tex: 'z = a + b\\,i, \\qquad a, b \\text{ real}', at: 1, box: true },
            { tex: '\\operatorname{Re} z = a, \\qquad \\operatorname{Im} z = b', note: 'the imaginary part is the real number $b$, not $bi$', at: 2 },
            { tex: '3 + 2i, \\qquad -1 + 4i, \\qquad 5, \\qquad 2i', note: 'a real number has $b = 0$; a purely imaginary number has $a = 0$', at: 3 }
          ]
        },
        say: ['Now combine i with ordinary numbers.', 'A complex number has the form a plus b i, where a and b are ordinary real numbers. We often call it z.', 'a is called the real part, and b is called the imaginary part. Notice that the imaginary part is the real number b itself, not b times i.', 'Here are some examples. Three plus two i. Minus one plus four i. The number five is a complex number too, with imaginary part zero. And two i has real part zero; it is called purely imaginary.'],
        hold: 1
      },
      {
        show: { type: 'sim', title: 'Where complex numbers live: the complex plane', sim: 'complexPlane', config: { mode: 'point', z: [3, 2], range: 5 }, cues: { 3: { z: [-1, 4] }, 4: { z: [0, 2] } }, rect: { x: 300, y: 125, w: 680, h: 545 } },
        say: ['An ordinary number is a point on a line. A complex number has two parts, so it needs two directions.', 'Put the real part on the horizontal axis and the imaginary part on the vertical axis. This is the complex plane.', 'The number three plus two i is the point three steps to the right and two steps up. We will often draw it as an arrow from the origin to that point.', 'Minus one plus four i is one step left and four steps up.', 'And two i sits on the vertical axis, two steps up. Real numbers sit on the horizontal axis, so the old number line is still here, as one line in a plane.'],
        hold: 1
      },
      {
        section: 'Adding',
        show: {
          type: 'eq', title: 'Adding: combine the parts separately',
          lines: [
            { tex: '(a + bi) + (c + di) = (a + c) + (b + d)\\,i', at: 1, box: true },
            { tex: '(3 + 2i) + (1 - 4i)', at: 2 },
            { tex: '= (3 + 1) + (2 - 4)\\,i', note: 'real parts together, imaginary parts together', at: 3 },
            { tex: '= 4 - 2i', at: 4 }
          ]
        },
        say: ['Adding complex numbers works the way you would hope.', 'Add the real parts together, and add the imaginary parts together, separately. They never mix.', 'For example, take three plus two i, plus one minus four i.', 'The real parts give three plus one, which is four. The imaginary parts give two plus minus four, which is minus two.', 'So the sum is four minus two i. Subtraction works the same way: subtract the real parts and subtract the imaginary parts.'],
        hold: 1.2
      },
      {
        show: { type: 'sim', title: 'Adding is placing arrows tip to tail', sim: 'complexPlane', config: { mode: 'sum', z: [3, 2], w: [1, -4], range: 5 }, rect: { x: 300, y: 125, w: 680, h: 545 } },
        say: ['There is a picture for addition too.', 'Draw the arrow for three plus two i in purple. Then start the arrow for one minus four i, in teal, at the tip of the purple one.', 'The sum is the gold arrow, from the origin to where you end up: four minus two i.', 'This is exactly how arrows add in geometry and physics. Complex numbers add like arrows in the plane, and that picture will matter later.'],
        hold: 1
      },
      {
        section: 'Multiplying',
        show: {
          type: 'eq', title: 'Multiplying: expand, then use $i^2 = -1$',
          lines: [
            { tex: '(a + bi)(c + di)', at: 0 },
            { tex: '= ac + a\\,di + bi\\,c + bi\\,di', note: 'expand: four terms, as with any two binomials', at: 1 },
            { tex: '= ac + (ad + bc)\\,i + bd\\,i^2', note: 'group the middle terms', at: 2 },
            { tex: '= ac + (ad + bc)\\,i - bd', note: 'replace $i^2$ by $-1$', at: 3 },
            { tex: '= (ac - bd) + (ad + bc)\\,i', at: 4, box: true }
          ]
        },
        say: ['Multiplication is where i really earns its keep.', 'Multiply a plus b i by c plus d i by expanding the brackets, exactly as you would multiply two binomials. Each term in the first bracket multiplies each term in the second, which gives four terms.', 'The two middle terms both contain one i, so we can group them: a d plus b c, times i.', 'The last term contains i squared. Here we use the defining rule, and replace i squared by minus one.', 'Now collect. The real part of the product is a c minus b d, and the imaginary part is a d plus b c. You do not need to memorize this; just expand and use i squared equals minus one each time.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'One with numbers',
          lines: [
            { tex: '(3 + 2i)(1 + 4i)', at: 0 },
            { tex: '= 3 + 12i + 2i + 8i^2', note: '$3\\cdot 1$, $\\;3\\cdot 4i$, $\\;2i \\cdot 1$, $\\;2i\\cdot 4i$', at: 1 },
            { tex: '= 3 + 14i - 8', note: 'combine $12i + 2i$, and $8i^2 = -8$', at: 2 },
            { tex: '= -5 + 14i', at: 3, box: true }
          ]
        },
        say: ['Let us do one with numbers: three plus two i, times one plus four i.', 'Expand. Three times one is three. Three times four i is twelve i. Two i times one is two i. And two i times four i is eight i squared.', 'Twelve i plus two i is fourteen i. And eight i squared is eight times minus one, which is minus eight.', 'Finally, three minus eight is minus five. The product is minus five plus fourteen i.'],
        hold: 1.2,
        ask: { q: 'What is $(1 + i)(1 - i)$?', choices: ['$0$', '$2$', '$2i$', '$1 - i$'], answer: 1, explain: 'Expand: $1 - i + i - i^2$. The middle terms cancel, and $-i^2 = +1$, so the product is $1 + 1 = 2$, a real number.' }
      },
      {
        show: { type: 'sim', title: 'Multiplying by $i$ turns the arrow', sim: 'complexPlane', config: { mode: 'timesi', z: [3, 2], range: 5 }, rect: { x: 300, y: 125, w: 680, h: 545 } },
        say: ['Here is a first glimpse of something deeper.', 'Multiply three plus two i by i. You get three i plus two i squared, which is minus two plus three i.', 'Look at the arrows. Multiplying by i has turned the arrow a quarter turn counterclockwise, and its length has not changed.', 'Do it twice and the arrow turns half way around, to point the opposite way. That is the same as multiplying by minus one. So the rule i squared equals minus one has a picture: two quarter turns make a half turn.'],
        hold: 1.5
      },
      {
        show: {
          type: 'cards', title: 'Why a physics course starts here', cols: 3,
          cards: [
            { k: 'STATES', head: 'Described by complex numbers', body: 'The quantum state of a particle is a complex-valued function.', at: 1 },
            { k: 'PROBABILITY', head: 'Comes from sizes', body: 'Probabilities come from the size of a complex number, the topic of the next lesson.', at: 2 },
            { k: 'INTERFERENCE', head: 'Comes from adding arrows', body: 'When two possibilities combine, their complex numbers add like arrows.', at: 3 }
          ]
        },
        say: ['Why does a physics course spend time on this?', 'In quantum mechanics, the state of a particle is described by complex numbers.', 'Probabilities come from the sizes of those numbers, which is where the next lesson goes.', 'And the famous interference effects come from adding complex numbers like arrows, which you have just done.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$i$ is defined by $i^2 = -1$. Its powers cycle: $i, -1, -i, 1$.',
            'A complex number $a + bi$ is a point in the plane: real part across, imaginary part up.',
            'Add by combining real and imaginary parts separately; addition is adding arrows.',
            'Multiply by expanding the brackets and replacing $i^2$ by $-1$. Multiplying by $i$ turns an arrow a quarter turn.'
          ]
        },
        say: ['To recap.', 'The number i is defined by i squared equals minus one, and its powers cycle with period four.', 'A complex number a plus b i is a point in the plane, with the real part across and the imaginary part up.', 'We add by combining the parts separately, which is the same as adding arrows.', 'And we multiply by expanding and replacing i squared with minus one. In the next lesson we measure the size and direction of a complex number, and meet its mirror image, the complex conjugate.']
      }
    ],
    explore: [
      {
        sim: 'complexPlane', title: 'The complex plane',
        config: { mode: 'sum', z: [3, 2], w: [1, -2] },
        intro: 'Drag the purple point $z$ and the teal point $w$. Choose what the gold arrow shows with the buttons. Points snap to half steps so the numbers stay tidy.',
        tasks: [
          'With **Sum** selected, set $z = 2 + i$ and $w = 1 + 3i$. Predict $z + w$ before you look at the readout, then check it.',
          'Still in **Sum**, move $w$ to $-2 - i$, the exact opposite of $z$. Where does the gold arrow end up, and why?',
          'Choose **z times i** and set $z = 3 + 2i$. Predict where $iz$ lands, then press **Multiply by i again** three times and watch the arrow go once around. What is $i^4 z$?',
          'Choose **Product** and put $w$ at $i$ (the point one step up). Compare the gold arrow with what you saw in the previous task. Then try $w = 2$ and describe what multiplying by a real number does.',
          'Still in **Product**, set $z = 1 + i$ and $w = 1 - i$. The answer is a real number. Use the plane to explain why.'
        ]
      }
    ],
    examples: [
      {
        title: 'Practice with two numbers',
        prompt: 'Let $z = 2 - 3i$ and $w = -1 + 2i$. Find $z + w$, $z - w$, and $zw$.',
        steps: [
          '**Sum.** Real parts: $2 + (-1) = 1$. Imaginary parts: $-3 + 2 = -1$. So $z + w = 1 - i$.',
          '**Difference.** Real parts: $2 - (-1) = 3$. Imaginary parts: $-3 - 2 = -5$. So $z - w = 3 - 5i$.',
          '**Product, step 1: expand.** $(2 - 3i)(-1 + 2i) = 2(-1) + 2(2i) + (-3i)(-1) + (-3i)(2i)$.',
          '**Step 2: multiply each term.** $= -2 + 4i + 3i - 6i^2$.',
          '**Step 3: use $i^2 = -1$.** $-6i^2 = -6(-1) = +6$, so the product is $-2 + 7i + 6$.',
          '**Step 4: collect.** $zw = 4 + 7i$.',
          '**Check with the formula.** With $a = 2$, $b = -3$, $c = -1$, $d = 2$: real part $ac - bd = -2 - (-6) = 4$, imaginary part $ad + bc = 4 + 3 = 7$. It agrees.'
        ],
        takeaway: 'Keep the signs of $b$ and $d$ attached to them, expand slowly, and convert $i^2$ to $-1$ before collecting terms.'
      },
      {
        title: 'Every quadratic now has roots',
        prompt: 'Solve $x^2 + 2x + 5 = 0$.',
        steps: [
          'Use the quadratic formula with $a = 1$, $b = 2$, $c = 5$: $x = \\dfrac{-2 \\pm \\sqrt{2^2 - 4\\cdot 1 \\cdot 5}}{2}$.',
          'The number under the square root is $4 - 20 = -16$. With real numbers only, we would stop here: no solution.',
          'With $i$ we can continue: $\\sqrt{-16} = \\sqrt{16}\\,\\sqrt{-1} = 4i$, because $(4i)^2 = 16 i^2 = -16$.',
          'So $x = \\dfrac{-2 \\pm 4i}{2} = -1 \\pm 2i$.',
          '**Check $x = -1 + 2i$.** $x^2 = (-1 + 2i)^2 = 1 - 4i + 4i^2 = -3 - 4i$, and $2x = -2 + 4i$.',
          'Add: $x^2 + 2x + 5 = (-3 - 4i) + (-2 + 4i) + 5 = 0$. It works, and so does $-1 - 2i$.'
        ],
        takeaway: 'With $i$ available, every quadratic equation has two roots. When the coefficients are real, the two roots are mirror images: $a + bi$ and $a - bi$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'complex', tag: 'Adding', prompt: 'Compute $(4 + 3i) + (2 - 5i)$. Write your answer as $a + bi$.', answer: '6-2i', hints: ['Add the real parts, then add the imaginary parts.'], solution: 'Real parts: $4 + 2 = 6$. Imaginary parts: $3 + (-5) = -2$. So the sum is $6 - 2i$.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'Subtracting', prompt: 'Compute $(4 + 3i) - (2 - 5i)$.', answer: '2+8i', hints: ['Subtract the real parts and subtract the imaginary parts. Be careful with $3 - (-5)$.'], solution: 'Real parts: $4 - 2 = 2$. Imaginary parts: $3 - (-5) = 8$. So the difference is $2 + 8i$.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Powers of i', prompt: 'What is $i^{11}$?', choices: ['$1$', '$-1$', '$i$', '$-i$'], answer: 3, why: ['$i^4 = 1$, but 11 is not a multiple of 4.', 'That is $i^2$, $i^6$, $i^{10}$, and so on.', 'That is $i^1$, $i^5$, $i^9$, and so on.', '$i^{11} = i^8 \\cdot i^3 = 1 \\cdot (-i) = -i$.'], hints: ['Divide 11 by 4 and look at the remainder.'], solution: '$11 = 8 + 3$, so $i^{11} = i^8 \\cdot i^3 = (i^4)^2 \\cdot i^3 = 1 \\cdot (-i) = -i$.' },
      { id: 'p4', level: 1, type: 'complex', tag: 'Multiplying', prompt: 'Compute $(1 + 2i)(3 - i)$.', answer: '5+5i', hints: ['Expand into four terms: $1\\cdot 3$, $1 \\cdot (-i)$, $2i \\cdot 3$, $2i \\cdot (-i)$.', 'The last term is $-2i^2 = +2$.'], solution: '$(1 + 2i)(3 - i) = 3 - i + 6i - 2i^2 = 3 + 5i + 2 = 5 + 5i$.' },
      { id: 'p5', level: 2, type: 'complex', tag: 'Squaring', prompt: 'Compute $(2 + i)^2$.', answer: '3+4i', hints: ['Write it as $(2 + i)(2 + i)$ and expand.'], solution: '$(2 + i)(2 + i) = 4 + 2i + 2i + i^2 = 4 + 4i - 1 = 3 + 4i$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Rotation', prompt: 'Multiply $z = 5 - 2i$ by $i$. What is the real part of $iz$?', answer: 2, tolAbs: 1e-9, hints: ['$i(5 - 2i) = 5i - 2i^2$.'], solution: '$iz = 5i - 2i^2 = 5i + 2 = 2 + 5i$, so the real part is $2$. In the plane the point $(5, -2)$ has turned a quarter turn counterclockwise to $(2, 5)$.' },
      { id: 'p7', level: 2, type: 'complex', tag: 'Quadratics', prompt: 'Solve $z^2 + 4z + 13 = 0$. Enter the root with positive imaginary part.', answer: '-2+3i', hints: ['The quadratic formula gives $z = \\dfrac{-4 \\pm \\sqrt{16 - 52}}{2}$.', '$\\sqrt{-36} = 6i$.'], solution: '$z = \\dfrac{-4 \\pm \\sqrt{-36}}{2} = \\dfrac{-4 \\pm 6i}{2} = -2 \\pm 3i$. The root with positive imaginary part is $-2 + 3i$. Check: $(-2 + 3i)^2 = 4 - 12i - 9 = -5 - 12i$, and $-5 - 12i + 4(-2 + 3i) + 13 = 0$.' },
      { id: 'p8', level: 3, type: 'complex', tag: 'A square root', prompt: 'Find a complex number $z = a + bi$ with $z^2 = 2i$.', answer: ['1+i', '-1-i'], hints: ['Expand $(a + bi)^2 = (a^2 - b^2) + 2ab\\,i$ and match it to $0 + 2i$.', 'You need $a^2 - b^2 = 0$ and $2ab = 2$.'], solution: '$(a + bi)^2 = a^2 - b^2 + 2abi$. Matching real and imaginary parts with $0 + 2i$ gives $a^2 = b^2$ and $ab = 1$. Since $ab > 0$, $a$ and $b$ have the same sign, so $a = b$ and $a^2 = 1$. The two answers are $1 + i$ and $-1 - i$. Check: $(1 + i)^2 = 1 + 2i + i^2 = 2i$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Why it turns', prompt: 'Show that multiplying any complex number $a + bi$ by $i$ gives a point at the same distance from the origin, and that the arrows to the two points are perpendicular.', hints: ['$i(a + bi) = -b + ai$, so the point $(a, b)$ moves to $(-b, a)$.', 'Distance from the origin is $\\sqrt{x^2 + y^2}$. For perpendicular lines through the origin, compare slopes: perpendicular slopes multiply to $-1$.'], solution: '$i(a + bi) = ai + bi^2 = -b + ai$, so the point $(a, b)$ moves to $(-b, a)$. Its distance from the origin is $\\sqrt{(-b)^2 + a^2} = \\sqrt{a^2 + b^2}$, the same as before. When $a$ and $b$ are both nonzero, the slope of the first arrow is $b/a$ and the slope of the second is $a/(-b)$. Their product is $-1$, so the arrows are perpendicular. (If $a = 0$ or $b = 0$, one arrow lies on an axis and the other on the other axis, which are perpendicular too.) Checking a few points shows the turn is counterclockwise; the next two lessons explain why multiplication by $i$ is always a quarter turn.' }
    ],
    keyIdeas: [
      'The number $i$ is defined by $i^2 = -1$; everything else follows from ordinary algebra.',
      'A complex number $a + bi$ has a real part $a$ and an imaginary part $b$, and is a point in the complex plane.',
      'Complex numbers add like arrows: real parts with real parts, imaginary parts with imaginary parts.',
      'To multiply, expand and replace $i^2$ with $-1$. Multiplying by $i$ turns an arrow a quarter turn counterclockwise.'
    ],
    equations: [
      { label: 'The defining rule', tex: 'i^2 = -1' },
      { label: 'Adding', tex: '(a + bi) + (c + di) = (a + c) + (b + d)\\,i' },
      { label: 'Multiplying', tex: '(a + bi)(c + di) = (ac - bd) + (ad + bc)\\,i' }
    ],
    terms: [
      { term: 'Imaginary unit', def: 'The number $i$, defined by $i^2 = -1$.' },
      { term: 'Complex number', def: 'A number $a + bi$ with $a$ and $b$ real.' },
      { term: 'Real part and imaginary part', def: 'For $z = a + bi$, the real numbers $a = \\operatorname{Re} z$ and $b = \\operatorname{Im} z$.' },
      { term: 'Complex plane', def: 'The plane with real parts on the horizontal axis and imaginary parts on the vertical axis.' }
    ],
    further: ['The next lesson, M1.2, measures the size and direction of a complex number and introduces the complex conjugate.']
  });
})();

/* Unit M1, lessons M1.2 to M1.4: size and angle, Euler's formula, and waves as rotating arrows. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- shared drawing helpers for the canvas scenes of M1.2 to M1.4 ----------
  // A complex plane drawn like the complexPlane simulation: faint unit grid, stronger axes, mono tick labels.
  function plane(g, F, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, P = g.P;
    const a = o.alpha === undefined ? 1 : o.alpha, st = o.step || 1, fs = o.font || 17;
    if (a <= 0) return;
    const [x0, x1] = F.xr, [y0, y1] = F.yr;
    const isZero = k => Math.abs(k) < 1e-9;
    ctx.save();
    ctx.globalAlpha *= a;
    for (let k = Math.ceil(x0 / st - 1e-9) * st; k <= x1 + 1e-9; k += st) {
      ctx.strokeStyle = isZero(k) ? c.axis : c.grid; ctx.lineWidth = isZero(k) ? 1.5 : 1;
      const X = Math.round(F.X(k)) + 0.5;
      ctx.beginPath(); ctx.moveTo(X, F.y); ctx.lineTo(X, F.y + F.h); ctx.stroke();
    }
    for (let k = Math.ceil(y0 / st - 1e-9) * st; k <= y1 + 1e-9; k += st) {
      ctx.strokeStyle = isZero(k) ? c.axis : c.grid; ctx.lineWidth = isZero(k) ? 1.5 : 1;
      const Y = Math.round(F.Y(k)) + 0.5;
      ctx.beginPath(); ctx.moveTo(F.x, Y); ctx.lineTo(F.x + F.w, Y); ctx.stroke();
    }
    if (o.ticks !== false) {
      const ev = o.every || st, num = k => String(Math.round(k * 100) / 100).replace('-', '−');
      for (let k = Math.ceil(x0 / ev - 1e-9) * ev; k <= x1 + 1e-9; k += ev) {
        if (isZero(k) || Math.abs(k - x0) < 1e-9 || Math.abs(k - x1) < 1e-9) continue;
        P.text(ctx, num(k), F.X(k), F.Y(0) + fs + 5, { font: P.fonts.mono(fs), color: c.fg3, align: 'center' });
      }
      for (let k = Math.ceil(y0 / ev - 1e-9) * ev; k <= y1 + 1e-9; k += ev) {
        if (isZero(k) || Math.abs(k - y0) < 1e-9 || Math.abs(k - y1) < 1e-9) continue;
        const t = Math.abs(k - 1) < 1e-9 ? 'i' : Math.abs(k + 1) < 1e-9 ? '−i' : num(k) + 'i';
        P.text(ctx, t, F.X(0) - 8, F.Y(k), { font: P.fonts.mono(fs), color: c.fg3, align: 'right', baseline: 'middle' });
      }
    }
    if (o.names !== false) {
      P.text(ctx, 'real', F.x + F.w - 4, F.Y(0) - 9, { font: P.fonts.label(18), color: c.fg2, align: 'right' });
      P.text(ctx, 'imaginary', F.X(0) + 9, F.y + 20, { font: P.fonts.label(18), color: c.fg2 });
    }
    ctx.restore();
  }
  // arrow from z0 to z1 (plane coordinates), a dot, and an arc about the origin (angles in radians, counterclockwise positive)
  const vec = (g, F, z0, z1, col, o) => { o = o || {}; if (Math.hypot(z1[0] - z0[0], z1[1] - z0[1]) * (F.w / (F.xr[1] - F.xr[0])) < 3) return; g.arrow(F.X(z0[0]), F.Y(z0[1]), F.X(z1[0]), F.Y(z1[1]), { color: col, width: o.width || 3.5, head: o.head, alpha: o.alpha === undefined ? 1 : o.alpha }); };
  const pt = (g, F, z, col, o) => { o = o || {}; g.dot(F.X(z[0]), F.Y(z[1]), { r: o.r || 9, color: col, ringWidth: 2, alpha: o.alpha === undefined ? 1 : o.alpha }); };
  function arc(g, F, rad, a0, a1, col, o) {
    o = o || {};
    if (Math.abs(a1 - a0) < 1e-4) return;
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.strokeStyle = col; ctx.lineWidth = o.width || 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), rad, -a0, -a1, a1 > a0); ctx.stroke(); ctx.restore();
  }
  // seconds since cue k began (negative before it)
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const ramp = (s, k, delay, dur) => (s.cue < k ? 0 : g_ease((since(s, k) - (delay || 0)) / (dur || 1)));
  function g_ease(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // =====================================================================================
  // M1.2  Size, angle, and the conjugate
  // =====================================================================================
  QM.lesson({
    id: 'm1l2',
    title: 'Size, angle, and the conjugate',
    hook: 'Every complex number has a length and a direction, and its mirror image makes lengths easy to compute.',
    objectives: [
      'Find the modulus $|z|$ and the angle of any complex number, with the angle in the correct quadrant.',
      'Move between the rectangular form $a + bi$ and the polar form $r(\\cos\\theta + i\\sin\\theta)$.',
      'Use the conjugate $z^*$ to compute $|z|^2 = zz^*$ and to divide complex numbers, and use $|zw| = |z|\\,|w|$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M1.2', title: 'Size, angle, and the conjugate', sub: 'How long a complex number is, which way it points, and its mirror image' },
        say: ['Welcome back.', 'In the last lesson, complex numbers became points in a plane, and we learned to add and multiply them.', 'Now we measure their size and direction, and meet a mirror image called the complex conjugate.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The size of a complex number: its modulus $|z|$', 'Its direction: an angle $\\theta$, and a trap to avoid', 'Polar form: $z = r(\\cos\\theta + i\\sin\\theta)$', 'The conjugate $z^*$, and the rule $zz^* = |z|^2$', 'Dividing, and what multiplying does to sizes'] },
        say: ['Here is the plan.', 'First, the size of a complex number, called its modulus.', 'Then its direction, an angle, with one trap to avoid.', 'Size and direction together give a second way to write it, called polar form.', 'Next, the conjugate, and how it connects to size.', 'Finally, dividing, and what multiplying does to sizes.'],
        hold: 1
      },
      {
        section: 'Size',
        show: {
          type: 'canvas', title: 'How long is the arrow for $3 + 4i$?',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(130, 150, 450, 450, [-1, 5], [-1, 5]);
            plane(g, F);
            const p0 = ramp(s, 0, 0.3, 1.0), p1 = ramp(s, 1, 0.2, 1.2);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            if (p1 > 0) {
              // as narrated: drop the line from the tip down to the real axis first, then mark the side along the axis
              const v = Math.min(1, 2 * p1), h = Math.max(0, 2 * p1 - 1);
              g.line(F.X(3), F.Y(4), F.X(3), F.Y(4 - 4 * v), { color: c.coral, width: 4 });
              if (h > 0) g.line(F.X(0), F.Y(0), F.X(3 * h), F.Y(0), { color: c.teal, width: 4 });
              g.poly([[F.X(2.75), F.Y(0)], [F.X(2.75), F.Y(0.25)], [F.X(3), F.Y(0.25)]], { color: c.fg3, width: 1.5, alpha: a1 * h });
              g.tex('l4', '4', F.X(3) + 26, F.Y(2), { size: 30, color: c.coral, alpha: v });
              g.tex('l3', '3', F.X(1.5), F.Y(0) + 46, { size: 30, color: c.teal, alpha: h });
            }
            vec(g, F, [0, 0], [3 * p0, 4 * p0], c.purple);
            if (p0 > 0.98) pt(g, F, [3, 4], c.purple);
            g.tex('z', 'z = 3 + 4i', F.X(3) + 16, F.Y(4) - 12, { size: 28, anchor: 'sw', color: c.purple, alpha: g.alpha(s, 0, 1.2) });
            g.tex('r', 'r', F.X(1.1), F.Y(2.35), { size: 30, color: c.purple, alpha: a2 * (1 - a3) });
            g.tex('r5', 'r = 5', F.X(0.95), F.Y(2.4), { size: 30, color: c.purple, alpha: a3 });
            g.tex('e1', 'r^2 = 3^2 + 4^2', 760, 280, { size: 38, anchor: 'w', alpha: a2 });
            g.tex('e2', '= 9 + 16 = 25', 806, 350, { size: 38, anchor: 'w', alpha: a2 });
            g.tex('e3', 'r = \\sqrt{25} = 5', 760, 450, { size: 40, anchor: 'w', color: c.purple, alpha: a3 });
            g.md('cap', 'This length is the **modulus** of $3 + 4i$.', 640, 650, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: ['Take three plus four i: the arrow from the origin to the point three across and four up.', 'Drop a line from the tip straight down to the real axis. That makes a right triangle, with sides three and four.', 'Call the length of the arrow r. It is the long side of the triangle, so by Pythagoras, r squared is three squared plus four squared: nine plus sixteen, or twenty five.', 'So the arrow has length five. This length is called the modulus of three plus four i.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The modulus $|z|$',
          lines: [
            { tex: '|z| = |a + bi| = \\sqrt{a^2 + b^2}', note: 'the distance from $0$ to $z$', at: 1, box: true },
            { tex: '|1 - 2i| = \\sqrt{1^2 + (-2)^2} = \\sqrt{5}', note: 'squaring removes the sign', at: 2 },
            { tex: '|-7| = \\sqrt{(-7)^2 + 0^2} = 7', note: 'the familiar absolute value', at: 3 },
            { tex: '|z| \\ge 0, \\quad \\text{and } |z| = 0 \\text{ only for } z = 0', at: 4 }
          ]
        },
        say: ['The same reasoning works for every complex number.', 'The modulus of a plus b i, written with vertical bars, is the square root of a squared plus b squared: the distance from the origin.', 'For one minus two i, square each part: one, and four. The modulus is the square root of five. Squaring removes the minus sign.', 'For a real number such as minus seven, the formula gives seven. So the modulus extends the absolute value you know.', 'In words: the modulus measures size and ignores direction. It is never negative, and it is zero only for zero itself.'],
        hold: 1.2,
        ask: { q: 'What is $|-3 + 4i|$?', choices: ['$1$', '$5$', '$7$', '$25$'], answer: 1, explain: 'Square both parts and add: $(-3)^2 + 4^2 = 9 + 16 = 25$. Then take the square root: $5$. Adding the parts gives $1$ and adding their sizes gives $7$, and neither is a length; $25$ is the modulus squared.' }
      },
      {
        section: 'Direction',
        show: {
          type: 'canvas', title: 'Which way does it point? An angle',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(130, 150, 450, 450, [-1, 5], [-1, 5]);
            plane(g, F);
            const th = Math.atan2(4, 3);
            g.line(F.X(0), F.Y(0), F.X(3), F.Y(0), { color: c.teal, width: 3, alpha: 0.45 });
            g.line(F.X(3), F.Y(0), F.X(3), F.Y(4), { color: c.coral, width: 3, alpha: 0.45 });
            g.tex('l3', '3', F.X(1.5), F.Y(0) + 46, { size: 28, color: c.teal, alpha: 0.6 });
            g.tex('l4', '4', F.X(3) + 26, F.Y(2), { size: 28, color: c.coral, alpha: 0.6 });
            vec(g, F, [0, 0], [3, 4], c.purple); pt(g, F, [3, 4], c.purple);
            g.tex('z', 'z = 3 + 4i', F.X(3) + 16, F.Y(4) - 12, { size: 28, anchor: 'sw', color: c.purple });
            const p0 = ramp(s, 0, 0.3, 1.2);
            arc(g, F, 64, 0, th * p0, c.gold, { width: 3 });
            g.tex('th', '\\theta', F.X(0) + 92 * Math.cos(th / 2), F.Y(0) - 92 * Math.sin(th / 2), { size: 30, color: c.gold, alpha: p0 });
            const p3 = ramp(s, 3, 0.3, 1.8);
            if (p3 > 0) {
              arc(g, F, 64, th, th + TAU * p3, c.gold, { width: 2, alpha: 0.55 });
              const ae = th + TAU * p3;
              g.dot(F.X(0) + 64 * Math.cos(ae), F.Y(0) - 64 * Math.sin(ae), { r: 6, color: c.gold });
            }
            g.tex('t1', '\\tan\\theta = \\frac{\\text{vertical}}{\\text{horizontal}} = \\frac{4}{3}', 720, 280, { size: 36, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('t2', '\\theta = \\arctan\\tfrac{4}{3} \\approx 0.927\\ \\text{rad} \\approx 53.1^\\circ', 720, 380, { size: 34, anchor: 'w', color: c.gold, alpha: g.alpha(s, 2) });
            g.md('t3', 'This angle is the **argument** of $z$. Angles that differ by a full turn point the same way, so we quote the one between $-\\pi$ and $\\pi$.', 720, 450, { size: 24, width: 470, anchor: 'nw', color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['A complex number also has a direction: an angle, called theta, measured from the positive real axis and turning counterclockwise.', 'In the triangle, the tangent of theta is the vertical side over the horizontal side: four over three.', 'So theta is the inverse tangent of four thirds, about zero point nine three radians, or fifty three degrees.', 'This angle is called the argument of z. Adding a full turn points the same way, so we quote the angle between minus pi and pi.']
      },
      {
        show: {
          type: 'canvas', title: 'A trap: the inverse tangent sees only half the plane',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(140, 135, 480, 480, [-5, 5], [-5, 5]);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            if (a2 > 0) g.rect(F.X(0), F.y, F.w / 2, F.h, { fill: c.purple, alpha: 0.09 * a2 });
            plane(g, F);
            if (a2 > 0) g.md('half', 'the inverse tangent covers only this half', F.X(2.6), F.Y(-3.1), { size: 20, width: 210, color: c.fg2, alpha: a2 });
            const t0 = Math.atan(4 / 3);
            if (a1 > 0) {
              vec(g, F, [0, 0], [3, 4], c.coral, { alpha: 0.8 * a1 });
              arc(g, F, 46, 0, t0 * ramp(s, 1, 0.2, 0.8), c.coral, { width: 3, alpha: a1 });
              g.tex('wrong', '53.1^\\circ', F.X(0) + 62 * Math.cos(t0 / 2), F.Y(0) - 62 * Math.sin(t0 / 2) - 2, { size: 24, anchor: 'w', color: c.coral, alpha: a1 });
            }
            const p3 = ramp(s, 3, 0.2, 1.4);
            if (p3 > 0) {
              arc(g, F, 74, t0, t0 + PI * p3, c.gold, { width: 3 });
              g.tex('add', '+180^\\circ', F.X(0) + 100 * Math.cos(t0 + PI / 2), F.Y(0) - 100 * Math.sin(t0 + PI / 2), { size: 26, color: c.gold, alpha: p3 });
            }
            vec(g, F, [0, 0], [-3 * ramp(s, 0, 0.2, 0.9), -4 * ramp(s, 0, 0.2, 0.9)], c.purple);
            if (ramp(s, 0, 0.2, 0.9) > 0.98) pt(g, F, [-3, -4], c.purple);
            g.tex('z', 'z = -3 - 4i', F.X(-3) + 16, F.Y(-4) + 4, { size: 28, anchor: 'nw', color: c.purple, alpha: g.alpha(s, 0, 1.1) });
            g.tex('r1', '\\tan\\theta = \\frac{-4}{-3} = \\frac{4}{3}', 700, 250, { size: 36, anchor: 'w', alpha: a1 });
            g.tex('r2', '\\arctan\\tfrac{4}{3} = 53.1^\\circ \\quad \\text{(up and right)}', 700, 330, { size: 30, anchor: 'w', color: c.coral, alpha: a1 });
            g.tex('r3', '53.1^\\circ + 180^\\circ = 233.1^\\circ', 700, 440, { size: 34, anchor: 'w', color: c.gold, alpha: a3 });
            g.tex('r4', '\\text{the same direction as } {-126.9}^\\circ', 700, 500, { size: 28, anchor: 'w', color: c.fg2, alpha: a3 });
            g.md('cap', 'Sketch the point first, then check that the angle lands in its quadrant.', 640, 655, { size: 24, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Now a trap. Take minus three minus four i, which points down and to the left.', 'Its parts give minus four over minus three, four thirds again, so the inverse tangent gives fifty three degrees: up and to the right.', 'The inverse tangent only returns angles between minus ninety and ninety degrees: the right half of the plane. It cannot tell these two numbers apart.', 'For a point in the left half, add a half turn. One hundred eighty degrees more gives two hundred thirty three, the same direction as minus one hundred twenty seven.', 'So sketch the point first, and check that your angle lands in the right quadrant.'],
        hold: 1,
        ask: { q: 'What is the angle of $-2 + 2i$, between $-180^\\circ$ and $180^\\circ$?', choices: ['$-45^\\circ$', '$45^\\circ$', '$135^\\circ$', '$-135^\\circ$'], answer: 2, explain: 'The ratio is $2/(-2) = -1$, and the inverse tangent gives $-45^\\circ$, which points down and to the right. But $-2 + 2i$ is up and to the left. Adding a half turn gives $-45^\\circ + 180^\\circ = 135^\\circ$.' }
      },
      {
        section: 'Polar form',
        show: {
          type: 'eq', title: 'Polar form: length and angle',
          lines: [
            { tex: 'a = r\\cos\\theta, \\qquad b = r\\sin\\theta', note: 'the shadows of an arrow of length $r$', at: 1 },
            { tex: 'z = a + bi = r\\cos\\theta + i\\,r\\sin\\theta', note: 'substitute', at: 2 },
            { tex: 'z = r\\,(\\cos\\theta + i\\sin\\theta)', note: 'factor out $r$: the **polar form**', at: 3, box: true },
            { tex: '3 + 4i = 5\\,\\big(\\tfrac{3}{5} + \\tfrac{4}{5}\\,i\\big)', note: 'here $\\cos\\theta = \\tfrac35$ and $\\sin\\theta = \\tfrac45$', at: 4 }
          ]
        },
        say: ['Now go the other way: from the length r and the angle theta back to a and b.', 'Cosine and sine do exactly that: an arrow of length r at angle theta reaches r cosine theta across and r sine theta up.', 'Substitute these into a plus b i: r cosine theta, plus i times r sine theta.', 'Factor out r: z equals r times, cosine theta plus i sine theta. This is the polar form of z.', 'For three plus four i, r is five, cosine theta is three fifths, and sine theta is four fifths.', 'In words: a plus b i says how far across and how far up. Polar form says how far, and which way.'],
        hold: 1.5
      },
      {
        section: 'The conjugate',
        show: {
          type: 'canvas', title: 'The conjugate: a mirror image',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 140, 420, 490, [-1, 5], [-3.5, 3.5]);
            const a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            plane(g, F);
            if (a2 > 0) {
              g.line(F.x, F.Y(0), F.x + F.w, F.Y(0), { color: c.fg2, width: 3, alpha: 0.8 * a2 });
              g.text('mirror', F.x + F.w - 4, F.Y(0) + 26, { size: 18, color: c.fg2, align: 'right', font: 'heading', alpha: a2 });
              g.line(F.X(3), F.Y(2), F.X(3), F.Y(-2), { color: c.fg3, width: 1.5, alpha: a2 });
              g.tex('d1', '2', F.X(3) + 18, F.Y(1), { size: 24, color: c.fg2, alpha: a2 });
              g.tex('d2', '2', F.X(3) + 18, F.Y(-1), { size: 24, color: c.fg2, alpha: a2 });
            }
            const th = Math.atan2(2, 3);
            if (a3 > 0) {
              arc(g, F, 70, 0, th * ramp(s, 3, 0.1, 0.8), c.purple, { width: 3 });
              arc(g, F, 70, 0, -th * ramp(s, 3, 0.1, 0.8), c.gold, { width: 3 });
              g.tex('th', '\\theta', F.X(0) + 96 * Math.cos(th / 2), F.Y(0) - 96 * Math.sin(th / 2), { size: 28, color: c.purple, alpha: a3 });
              g.tex('mth', '-\\theta', F.X(0) + 100 * Math.cos(th / 2), F.Y(0) + 100 * Math.sin(th / 2), { size: 28, color: c.gold, alpha: a3 });
            }
            const a1 = g.alpha(s, 1, 0.6);
            if (a1 > 0) {
              vec(g, F, [0, 0], [3, 2], c.purple, { alpha: a1 }); pt(g, F, [3, 2], c.purple, { alpha: a1 });
              g.tex('z', 'z = 3 + 2i', F.X(3) + 16, F.Y(2) - 10, { size: 28, anchor: 'sw', color: c.purple, alpha: a1 });
              const p = ramp(s, 1, 1.0, 1.3);
              if (p > 0) {
                const y = 2 - 4 * p;
                vec(g, F, [0, 0], [3, y], c.gold); pt(g, F, [3, y], c.gold);
                g.tex('zs', 'z^* = 3 - 2i', F.X(3) + 16, F.Y(-2) + 10, { size: 28, anchor: 'nw', color: c.gold, alpha: g.clamp((p - 0.8) / 0.2, 0, 1) });
              }
            }
            g.tex('def', 'z = a + bi \\quad\\Longrightarrow\\quad z^* = a - bi', 690, 240, { size: 34, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('m1', '|z^*| = |z|', 690, 360, { size: 34, anchor: 'w', alpha: a3 });
            g.tex('m2', '\\text{angle of } z^* = -\\theta', 690, 425, { size: 34, anchor: 'w', color: c.gold, alpha: a3 });
            g.tex('m3', 'x^* = x \\quad \\text{for a real number } x', 690, 520, { size: 32, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Now a new operation. The complex conjugate of a plus b i is a minus b i: keep the real part, flip the sign of the imaginary part. We write it z star.', 'Here z is three plus two i, in purple, and its conjugate, three minus two i, is in gold.', 'Flipping the sign of the vertical coordinate reflects the point across the real axis. The conjugate is the mirror image of z.', 'A reflection keeps distances, so z star has the same modulus as z. And it reverses the angle: theta becomes minus theta.', 'A real number sits on the mirror itself, so it is its own conjugate.']
      },
      {
        show: {
          type: 'eq', title: 'A number times its conjugate',
          lines: [
            { tex: 'z\\,z^* = (a + bi)(a - bi)', at: 1 },
            { tex: '= a^2 - a\\,bi + bi\\,a - b^2 i^2', note: 'expand: four terms', at: 2 },
            { tex: '= a^2 - b^2 i^2', note: 'the middle terms cancel', at: 3 },
            { tex: '= a^2 + b^2', note: 'replace $i^2$ by $-1$', at: 4 },
            { tex: 'z\\,z^* = |z|^2', note: 'a real number, never negative', at: 5, box: true }
          ]
        },
        say: ['Here is why the conjugate matters. Multiply z by its own conjugate.', 'Write it out: a plus b i, times a minus b i.', 'Expand into four terms: a squared, minus a b i, plus b i a, and minus b squared i squared.', 'The two middle terms are equal and opposite, so they cancel, leaving a squared minus b squared i squared.', 'Now replace i squared by minus one. The last term becomes plus b squared.', 'That is the modulus squared. In words: z times z star is always real, and it is the squared size of z.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The product lands on the real axis',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(110, 170, 560, 400, [-1, 6], [-2.5, 2.5]);
            plane(g, F);
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            if (a2 > 0) {
              g.line(F.X(0), F.Y(0), F.X(2), F.Y(0), { color: c.fg2, width: 3, alpha: 0.8 * a2 });
              g.line(F.X(2), F.Y(0), F.X(2), F.Y(1), { color: c.fg2, width: 3, alpha: 0.8 * a2 });
              g.tex('h2', '2', F.X(1), F.Y(0) - 22, { size: 26, color: c.fg2, alpha: a2 });
              g.tex('v1', '1', F.X(2) + 18, F.Y(0.5), { size: 26, color: c.fg2, alpha: a2 });
            }
            const th = Math.atan2(1, 2);
            if (a3 > 0) {
              arc(g, F, 92, 0, th, c.purple, { width: 3, alpha: a3 });
              arc(g, F, 92, 0, -th, c.teal, { width: 3, alpha: a3 });
              g.tex('th', '\\theta', F.X(0) + 118 * Math.cos(th / 2), F.Y(0) - 118 * Math.sin(th / 2) - 4, { size: 26, color: c.purple, alpha: a3 });
              g.tex('mth', '-\\theta', F.X(0) + 122 * Math.cos(th / 2), F.Y(0) + 122 * Math.sin(th / 2) + 4, { size: 26, color: c.teal, alpha: a3 });
            }
            vec(g, F, [0, 0], [2, 1], c.purple); pt(g, F, [2, 1], c.purple);
            vec(g, F, [0, 0], [2, -1], c.teal); pt(g, F, [2, -1], c.teal);
            g.tex('z', 'z = 2 + i', F.X(2) + 16, F.Y(1) - 8, { size: 26, anchor: 'sw', color: c.purple });
            g.tex('zs', 'z^* = 2 - i', F.X(2) + 16, F.Y(-1) + 8, { size: 26, anchor: 'nw', color: c.teal });
            const p1 = ramp(s, 1, 0.2, 1.0);
            if (p1 > 0) {
              vec(g, F, [0, 0], [5 * p1, 0], c.gold, { width: 4.5 });
              if (p1 > 0.98) pt(g, F, [5, 0], c.gold);
              g.tex('p', 'zz^* = 5', F.X(5), F.Y(0) - 40, { size: 28, color: c.gold, alpha: p1 });
            }
            g.tex('e1', '(2 + i)(2 - i)', 730, 250, { size: 34, anchor: 'w', alpha: a1 });
            g.tex('e2', '= 4 - 2i + 2i - i^2 = 5', 750, 310, { size: 34, anchor: 'w', alpha: a1 });
            g.tex('e3', '|z|^2 = 2^2 + 1^2 = 5', 730, 410, { size: 34, anchor: 'w', color: c.purple, alpha: a2 });
            g.md('e4', 'The angles $\\theta$ and $-\\theta$ cancel. Lesson M1.3 shows why.', 730, 480, { size: 24, width: 470, anchor: 'nw', color: c.fg2, alpha: a3 });
            g.md('cap', 'Probabilities in quantum mechanics are squared sizes, computed as $z^* z$.', 640, 650, { size: 24, color: c.fg2, alpha: g.alpha(s, 4) });
          }
        },
        say: ['Here is the picture. z is two plus i, in purple, and its mirror image, two minus i, is in teal.', 'Their product is four, minus two i, plus two i, minus i squared, which is five: a point on the positive real axis.', 'And five is the squared length of z. By Pythagoras, two squared plus one squared is five.', 'Why the real axis? The next lesson shows that multiplying adds angles, and theta plus minus theta is zero.', 'In quantum mechanics, probabilities are squared sizes, computed exactly this way.'],
        hold: 1
      },
      {
        section: 'Dividing',
        show: {
          type: 'eq', title: 'Dividing: make the bottom real',
          lines: [
            { tex: '\\frac{z}{w}, \\qquad w = c + di', at: 0 },
            { tex: '\\frac{z}{w} = \\frac{z}{w}\\cdot\\frac{w^*}{w^*}', note: 'multiply by $1$', at: 1 },
            { tex: '= \\frac{z\\,w^*}{w\\,w^*} = \\frac{z\\,w^*}{|w|^2}', note: 'the bottom is now a real number', at: 2, box: true },
            { tex: '\\frac{p + qi}{|w|^2} = \\frac{p}{|w|^2} + \\frac{q}{|w|^2}\\,i', note: 'write $zw^* = p + qi$; divide each part', at: 3 }
          ]
        },
        say: ['Dividing by a complex number looks awkward, with an i in the bottom of the fraction.', 'The conjugate removes it. Multiply the top and the bottom by w star. That is multiplying by one, so the value does not change.', 'The bottom becomes w times w star: the modulus of w squared, a positive real number.', 'Dividing by a real number is easy: divide the real and imaginary parts separately. This works for every w except zero.']
      },
      {
        show: {
          type: 'eq', title: 'One division with numbers',
          lines: [
            { tex: '\\frac{5 - i}{1 + i}', at: 0 },
            { tex: '= \\frac{5 - i}{1 + i}\\cdot\\frac{1 - i}{1 - i}', note: 'the conjugate of the bottom', at: 1 },
            { tex: '\\text{bottom: } (1 + i)(1 - i) = 1^2 + 1^2 = 2', at: 2 },
            { tex: '\\text{top: } (5 - i)(1 - i) = 5 - 5i - i + i^2 = 4 - 6i', at: 3 },
            { tex: '\\frac{4 - 6i}{2} = 2 - 3i', at: 4, box: true }
          ]
        },
        say: ['Let us divide five minus i by one plus i.', 'The conjugate of the bottom is one minus i. Multiply the top and the bottom by it.', 'The bottom becomes one squared plus one squared: two.', 'For the top, expand: five, minus five i, minus i, plus i squared. That is five minus six i minus one: four minus six i.', 'Divide by two: two minus three i. Check by multiplying back: two minus three i, times one plus i, gives five minus i.'],
        hold: 1,
        ask: { q: 'To divide a number by $3 - 4i$, what should you multiply the top and the bottom by?', choices: ['$3 - 4i$', '$3 + 4i$', '$-3 + 4i$', '$i$'], answer: 1, explain: 'Use the conjugate of the bottom, $3 + 4i$. Then the bottom becomes $(3 - 4i)(3 + 4i) = 9 + 16 = 25$, a real number.' }
      },
      {
        section: 'Sizes multiply',
        show: {
          type: 'eq', title: 'The size of a product', size: 'sm',
          lines: [
            { tex: 'zw = (ac - bd) + (ad + bc)\\,i', note: 'the product, from Lesson M1.1', at: 1 },
            { tex: '|zw|^2 = (ac - bd)^2 + (ad + bc)^2', at: 2 },
            { tex: '= a^2c^2 - 2abcd + b^2d^2 + a^2d^2 + 2abcd + b^2c^2', note: 'expand both squares', at: 3 },
            { tex: '= a^2c^2 + a^2d^2 + b^2c^2 + b^2d^2', note: 'the $2abcd$ terms cancel', at: 3 },
            { tex: '= a^2(c^2 + d^2) + b^2(c^2 + d^2) = (a^2 + b^2)(c^2 + d^2) = |z|^2\\,|w|^2', note: 'factor', at: 4 },
            { tex: '|zw| = |z|\\,|w|', at: 5, box: true }
          ]
        },
        say: ['Last, what is the modulus of a product?', 'Write z as a plus b i and w as c plus d i. Their product, from the last lesson, has real part a c minus b d, and imaginary part a d plus b c.', 'Its modulus squared is the real part squared plus the imaginary part squared.', 'Expand both squares. The term two a b c d appears once with each sign, so it cancels.', 'The remaining terms factor into a squared plus b squared, times c squared plus d squared: the modulus of z squared times the modulus of w squared.', 'Take square roots. In words: the size of a product is the product of the sizes.'],
        hold: 1.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'The modulus $|a + bi| = \\sqrt{a^2 + b^2}$ is the distance from $0$ to the point.',
            'The angle has $\\tan\\theta = b/a$; sketch the point to get the quadrant right.',
            'Polar form: $z = r(\\cos\\theta + i\\sin\\theta)$, with $r = |z|$.',
            'The conjugate $z^* = a - bi$ is the mirror image, and $zz^* = |z|^2$. To divide, multiply top and bottom by the conjugate of the bottom.',
            'Sizes multiply: $|zw| = |z|\\,|w|$.'
          ]
        },
        say: ['To recap.', 'The modulus is the distance from the origin: the square root of a squared plus b squared.', 'The angle has tangent b over a, but sketch the point to get the quadrant right.', 'Polar form writes z as r times, cosine theta plus i sine theta.', 'The conjugate is the mirror image, and z times z star is the modulus squared, which is how we divide.', 'And sizes multiply. Next, Euler’s formula shows that angles add.']
      }
    ],
    explore: [
      {
        sim: 'complexPlane', title: 'Size, angle, and the conjugate',
        config: { mode: 'point', modes: ['point', 'conj', 'product', 'quotient'], z: [3, 4], w: [1, 1], polar: true, more: true },
        intro: 'Drag the purple point $z$, and in **Product** and **Quotient** the teal point $w$ as well. The readouts give the modulus and the angle of each arrow, with angles in degrees between $-180^\\circ$ and $180^\\circ$. Points snap to half steps so the numbers stay tidy.',
        tasks: [
          'With **Just plot** selected, put $z$ at $3 + 4i$. Predict $|z|$ and the angle of $z$, then check the readouts. Now move $z$ to $-3 - 4i$ and predict the new angle before you look.',
          'Choose **Conjugate** and set $z = -2 + 3i$. Predict where $z^*$ lands and what its angle is. Then drag $z$ slowly across the real axis and watch $z^*$ move the opposite way.',
          'Choose **Product z w**, set $z = 2 + i$, and put $w$ at the conjugate of $z$. Predict the product before you look: where does the gold arrow point, and how long is it?',
          'Still in **Product**, set $z = 1 + 2i$ and $w = 2 - 1.5i$. Read $|z|$ and $|w|$, predict $|zw|$, and check it against the readout for the result. Try one more pair of your own.',
          'Choose **Quotient z / w**. Set $z = 5 - i$ and $w = 1 + i$, and predict the result from the lecture. Then move $w$ to $i$. What does dividing by $i$ do to the arrow?'
        ]
      }
    ],
    examples: [
      {
        title: 'Size and direction of a point in the second quadrant',
        prompt: 'Find the modulus and the angle of $z = -2\\sqrt{3} + 2i$, and write $z$ in polar form.',
        steps: [
          '**Sketch.** The real part $-2\\sqrt3 \\approx -3.46$ is negative and the imaginary part $2$ is positive, so the point is up and to the left, in the second quadrant.',
          '**Modulus.** $|z|^2 = (-2\\sqrt3)^2 + 2^2 = 12 + 4 = 16$, so $r = |z| = 4$.',
          '**Reference angle.** $\\tan\\theta = \\dfrac{2}{-2\\sqrt3} = -\\dfrac{1}{\\sqrt3}$, and the inverse tangent returns $-30^\\circ$.',
          '**Fix the quadrant.** $-30^\\circ$ points down and to the right, but $z$ is up and to the left. Add a half turn: $\\theta = -30^\\circ + 180^\\circ = 150^\\circ$, which is $\\tfrac{5\\pi}{6}$ radians.',
          '**Polar form.** $z = 4\\,(\\cos 150^\\circ + i\\sin 150^\\circ)$.',
          '**Check.** $\\cos 150^\\circ = -\\tfrac{\\sqrt3}{2}$ and $\\sin 150^\\circ = \\tfrac12$, so $4\\big(-\\tfrac{\\sqrt3}{2} + \\tfrac12 i\\big) = -2\\sqrt3 + 2i$. It matches.'
        ],
        takeaway: 'Get the modulus from Pythagoras and a reference angle from the inverse tangent, then let your sketch decide the quadrant.'
      },
      {
        title: 'A division, checked two ways',
        prompt: 'Compute $\\dfrac{3 + 11i}{2 + 3i}$ and check the answer.',
        steps: [
          '**Conjugate of the bottom.** $(2 + 3i)^* = 2 - 3i$.',
          '**Multiply the top and the bottom by it.** $\\dfrac{3 + 11i}{2 + 3i} = \\dfrac{(3 + 11i)(2 - 3i)}{(2 + 3i)(2 - 3i)}$.',
          '**Bottom.** $(2 + 3i)(2 - 3i) = 2^2 + 3^2 = 13$.',
          '**Top, expand.** $(3 + 11i)(2 - 3i) = 6 - 9i + 22i - 33i^2$.',
          '**Top, use $i^2 = -1$.** $6 + 13i + 33 = 39 + 13i$.',
          '**Divide each part by 13.** $\\dfrac{39 + 13i}{13} = 3 + i$.',
          '**Check by multiplying back.** $(3 + i)(2 + 3i) = 6 + 9i + 2i + 3i^2 = 3 + 11i$, the original top.',
          '**Check the sizes.** Since $|z| = |z/w|\\,|w|$, sizes divide: $\\dfrac{|3 + 11i|}{|2 + 3i|} = \\dfrac{\\sqrt{130}}{\\sqrt{13}} = \\sqrt{10}$, and indeed $|3 + i| = \\sqrt{10}$.'
        ],
        takeaway: 'To divide, multiply the top and the bottom by the conjugate of the bottom, so the bottom becomes the real number $|w|^2$. Check by multiplying back.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Modulus', prompt: 'Find $|-8 + 15i|$.', answer: 17, tolAbs: 1e-6, hints: ['Square each part, add, then take the square root.'], solution: '$|-8 + 15i| = \\sqrt{(-8)^2 + 15^2} = \\sqrt{64 + 225} = \\sqrt{289} = 17$. The minus sign plays no part, because squaring removes it.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'Conjugate', prompt: 'Write the conjugate of $-4 - 7i$ in the form $a + bi$.', answer: '-4+7i', hints: ['Keep the real part and flip the sign of the imaginary part.'], solution: '$(-4 - 7i)^* = -4 + 7i$: the same real part, and the opposite imaginary part. In the plane, the point $(-4, -7)$ reflects across the real axis to $(-4, 7)$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Modulus squared', prompt: 'For $z = 6 - 2i$, compute $z z^*$.', answer: 40, tolAbs: 1e-6, hints: ['$zz^* = a^2 + b^2$, or multiply $(6 - 2i)(6 + 2i)$ out.'], solution: '$zz^* = (6 - 2i)(6 + 2i) = 36 + 12i - 12i - 4i^2 = 36 + 4 = 40$. This is $6^2 + (-2)^2$, the modulus squared, and it is real, as $zz^*$ always is.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Angle', prompt: 'Which angle, between $-180^\\circ$ and $180^\\circ$, is the angle of $-1 - i$?', choices: ['$45^\\circ$', '$-45^\\circ$', '$135^\\circ$', '$-135^\\circ$'], answer: 3, why: ['That is the direction of $1 + i$, up and to the right. The inverse tangent of $(-1)/(-1) = 1$ gives it, but $-1 - i$ lies in the opposite quadrant.', 'That points down and to the right, the direction of $1 - i$.', 'That points up and to the left, the direction of $-1 + i$.', 'The point is down and to the left. The inverse tangent gives $45^\\circ$; adding a half turn gives $225^\\circ$, the same direction as $-135^\\circ$.'], hints: ['Sketch the point first. Which quadrant is it in?'], solution: '$-1 - i$ lies down and to the left. Here $\\tan\\theta = (-1)/(-1) = 1$, and the inverse tangent gives $45^\\circ$, which points the wrong way. Adding a half turn gives $225^\\circ$, the same direction as $225^\\circ - 360^\\circ = -135^\\circ$.' },
      { id: 'p5', level: 2, type: 'complex', tag: 'Dividing', prompt: 'Compute $\\dfrac{4 + 7i}{2 + i}$. Write your answer as $a + bi$.', answer: '3+2i', hints: ['Multiply the top and the bottom by $2 - i$.', 'The bottom becomes $2^2 + 1^2 = 5$. Expand the top carefully and use $i^2 = -1$.'], solution: 'Multiply the top and the bottom by the conjugate of the bottom, $2 - i$. Bottom: $(2 + i)(2 - i) = 4 + 1 = 5$. Top: $(4 + 7i)(2 - i) = 8 - 4i + 14i - 7i^2 = 8 + 10i + 7 = 15 + 10i$. So the quotient is $\\dfrac{15 + 10i}{5} = 3 + 2i$. Check: $(3 + 2i)(2 + i) = 6 + 3i + 4i + 2i^2 = 4 + 7i$.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'Polar to rectangular', prompt: 'Write $z = 2\\sqrt2\\,\\big(\\cos(-135^\\circ) + i\\sin(-135^\\circ)\\big)$ in the form $a + bi$.', answer: '-2-2i', hints: ['Use $a = r\\cos\\theta$ and $b = r\\sin\\theta$.', '$\\cos(-135^\\circ) = \\sin(-135^\\circ) = -\\tfrac{\\sqrt2}{2}$.'], solution: '$a = 2\\sqrt2\\,\\cos(-135^\\circ) = 2\\sqrt2 \\cdot \\big(-\\tfrac{\\sqrt2}{2}\\big) = -2$, and in the same way $b = 2\\sqrt2\\,\\sin(-135^\\circ) = -2$. So $z = -2 - 2i$. Check: $|z| = \\sqrt{4 + 4} = 2\\sqrt2$, and the point is down and to the left, at $-135^\\circ$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Sizes multiply', prompt: 'Without multiplying anything out, find $|(1 + 2i)(2 - i)(3 + 4i)|$.', answer: 25, tolAbs: 1e-6, hints: ['Use $|zw| = |z|\\,|w|$ twice.'], solution: '$|1 + 2i| = \\sqrt5$, $|2 - i| = \\sqrt5$, and $|3 + 4i| = 5$. Sizes multiply, so the modulus is $\\sqrt5 \\cdot \\sqrt5 \\cdot 5 = 25$. Check by multiplying: $(1 + 2i)(2 - i) = 2 - i + 4i - 2i^2 = 4 + 3i$, and $(4 + 3i)(3 + 4i) = 12 + 16i + 9i + 12i^2 = 25i$, whose modulus is $25$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A real quotient', prompt: 'For which real number $t$ is $\\dfrac{3 + ti}{1 + 2i}$ a real number?', answer: 6, tolAbs: 1e-6, hints: ['Multiply the top and the bottom by $1 - 2i$, then collect the imaginary part of the top.', 'The top becomes $(3 + 2t) + (t - 6)i$.'], solution: 'Multiply the top and the bottom by the conjugate of the bottom: $\\dfrac{(3 + ti)(1 - 2i)}{5} = \\dfrac{3 - 6i + ti - 2ti^2}{5} = \\dfrac{(3 + 2t) + (t - 6)i}{5}$. This is real exactly when $t - 6 = 0$, so $t = 6$, and the quotient is then $\\tfrac{15}{5} = 3$. In the plane, $3 + 6i = 3(1 + 2i)$ points the same way as $1 + 2i$, so the quotient has angle zero.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The size of a sum', prompt: 'Show that $|z + w|^2 = |z|^2 + |w|^2 + 2\\operatorname{Re}(z\\,w^*)$ for any complex numbers $z$ and $w$. Then check it for $z = 1 + 2i$ and $w = 3 - i$.', hints: ['Write $|z + w|^2 = (z + w)(z + w)^*$, and use $(z + w)^* = z^* + w^*$.', 'Expand into four terms. The cross terms are $zw^*$ and $wz^* = (zw^*)^*$, and a number plus its conjugate is twice its real part.'], solution: 'Start from $|q|^2 = qq^*$ with $q = z + w$. Conjugation flips the sign of each imaginary part, so $(z + w)^* = z^* + w^*$, and $|z + w|^2 = (z + w)(z^* + w^*) = zz^* + ww^* + zw^* + wz^*$. The first two terms are $|z|^2$ and $|w|^2$. For the cross terms, the conjugate of a product is the product of the conjugates (check it from the multiplication rule of Lesson M1.1), so $(zw^*)^* = z^*w$, which is the fourth term. A number plus its conjugate is $(p + qi) + (p - qi) = 2p$, twice its real part. So $|z + w|^2 = |z|^2 + |w|^2 + 2\\operatorname{Re}(zw^*)$.\n\n**Check.** $z + w = 4 + i$, so $|z + w|^2 = 17$. Also $|z|^2 = 5$, $|w|^2 = 10$, and $zw^* = (1 + 2i)(3 + i) = 3 + i + 6i + 2i^2 = 1 + 7i$, whose real part is $1$. Then $5 + 10 + 2 \\cdot 1 = 17$. The cross term is the seed of interference, the subject of Lesson M1.4.' }
    ],
    keyIdeas: [
      'The modulus $|z| = \\sqrt{a^2 + b^2}$ is the length of the arrow for $z = a + bi$: its distance from $0$.',
      'The angle $\\theta$ satisfies $\\tan\\theta = b/a$, but the inverse tangent only covers the right half of the plane. Sketch the point, and add a half turn when the real part is negative.',
      'Polar form $z = r(\\cos\\theta + i\\sin\\theta)$ describes the same number by its length $r = |z|$ and its angle $\\theta$.',
      'The conjugate $z^* = a - bi$ is the reflection of $z$ across the real axis, and $zz^* = |z|^2$ is real and never negative.',
      'To divide, multiply the top and the bottom by the conjugate of the bottom. Sizes multiply: $|zw| = |z|\\,|w|$.'
    ],
    equations: [
      { label: 'Modulus', tex: '|a + bi| = \\sqrt{a^2 + b^2}' },
      { label: 'Polar form', tex: 'z = r(\\cos\\theta + i\\sin\\theta), \\qquad a = r\\cos\\theta, \\quad b = r\\sin\\theta' },
      { label: 'Conjugate', tex: 'z^* = a - bi, \\qquad zz^* = |z|^2' },
      { label: 'Dividing', tex: '\\frac{z}{w} = \\frac{z\\,w^*}{|w|^2}' },
      { label: 'Sizes multiply', tex: '|zw| = |z|\\,|w|' }
    ],
    terms: [
      { term: 'Modulus', def: 'The length $|z| = \\sqrt{a^2 + b^2}$ of the arrow for $z = a + bi$.' },
      { term: 'Argument', def: 'The angle $\\theta$ of the arrow for $z$, measured counterclockwise from the positive real axis. Angles that differ by $2\\pi$ give the same direction.' },
      { term: 'Rectangular form', def: 'A complex number written as $a + bi$, by its real and imaginary parts.' },
      { term: 'Polar form', def: 'A complex number written as $r(\\cos\\theta + i\\sin\\theta)$, by its length $r$ and its angle $\\theta$.' },
      { term: 'Complex conjugate', def: 'For $z = a + bi$, the number $z^* = a - bi$: the mirror image of $z$ across the real axis.' }
    ],
    further: [
      'Many programming languages provide a two-argument inverse tangent, usually called `atan2(b, a)`, that returns the angle of $a + bi$ in the correct quadrant.',
      'The next lesson, M1.3, derives Euler’s formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, which shortens polar form to $re^{i\\theta}$ and shows that multiplying adds angles.'
    ]
  });

  // =====================================================================================
  // M1.3  Euler's formula
  // =====================================================================================
  QM.lesson({
    id: 'm1l3',
    title: 'Euler’s formula',
    hook: 'One of the most useful identities in mathematics, built from Taylor series and then seen as a rotation.',
    objectives: [
      'Derive $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ from the Taylor series of $e^x$, $\\cos x$, and $\\sin x$.',
      'Write any complex number as $re^{i\\theta}$, and convert between $re^{i\\theta}$ and $a + bi$.',
      'Multiply, divide, and take powers by multiplying lengths and adding angles, and write $\\cos\\theta$ and $\\sin\\theta$ as exponentials.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M1.3', title: 'Euler’s formula', sub: 'Where the exponential function meets cosine and sine' },
        say: ['In the last lesson, every complex number got a length and an angle.', 'This lesson connects that picture to the exponential function, through one identity: Euler’s formula.', 'It is the formula this course uses most, so we build it carefully, from Taylor series.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Three Taylor series: $e^x$, $\\cos x$, and $\\sin x$', 'Put $i\\theta$ into the series for $e^x$', 'Sort the terms: Euler’s formula', 'The unit circle, and a shorter polar form $re^{i\\theta}$', 'Multiplying and powers: lengths multiply, angles add'] },
        say: ['Here is the plan.', 'First, we recall three Taylor series.', 'Then we put an imaginary number into the series for the exponential.', 'Sorting the result gives Euler’s formula.', 'We read it on the unit circle, and shorten polar form.', 'Then multiplying and taking powers become simple: lengths multiply, and angles add.'],
        hold: 1
      },
      {
        section: 'Three series',
        show: {
          type: 'eq', title: 'Three Taylor series',
          lines: [
            { tex: 'e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\frac{x^4}{4!} + \\cdots', note: 'every power, every sign plus', at: 1 },
            { tex: 'e^1 \\approx 1 + 1 + 0.5 + 0.1667 + 0.0417 = 2.7083', note: 'five terms; $e = 2.71828\\ldots$', at: 2, size: 30 },
            { tex: '\\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\frac{x^6}{6!} + \\cdots', note: 'even powers, alternating signs', at: 3 },
            { tex: '\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\frac{x^7}{7!} + \\cdots', note: 'odd powers, alternating signs', at: 4 }
          ]
        },
        say: ['Recall three Taylor series from calculus. Each one converges for every x.', 'The exponential is one plus x, plus x squared over two factorial, and so on: every power, and every sign plus.', 'The terms shrink fast: at x equals one, five terms already give two point seven zero eight, close to e.', 'Cosine has only the even powers, with alternating signs: one, minus x squared over two factorial, and so on.', 'Sine has only the odd powers, also alternating: x, minus x cubed over three factorial, and so on.', 'The exponential has all their terms, but with plus signs. The number i can supply the minus signs.'],
        hold: 1
      },
      {
        section: 'Putting in i theta',
        show: {
          type: 'eq', title: 'Put $x = i\\theta$ into the exponential',
          lines: [
            { tex: 'e^{i\\theta} = 1 + i\\theta + \\frac{(i\\theta)^2}{2!} + \\frac{(i\\theta)^3}{3!} + \\frac{(i\\theta)^4}{4!} + \\frac{(i\\theta)^5}{5!} + \\cdots', at: 1, size: 32 },
            { tex: '(i\\theta)^k = i^k\\,\\theta^k', note: 'a power of a product', at: 2 },
            { tex: 'i^2 = -1, \\quad i^3 = -i, \\quad i^4 = 1, \\quad i^5 = i', note: 'the cycle from Lesson M1.1', at: 3 },
            { tex: 'e^{i\\theta} = 1 + i\\theta - \\frac{\\theta^2}{2!} - i\\,\\frac{\\theta^3}{3!} + \\frac{\\theta^4}{4!} + i\\,\\frac{\\theta^5}{5!} - \\cdots', at: 4, size: 32 }
          ]
        },
        say: ['Now the key step. For complex numbers, the exponential is defined by this same series. So put in x equals i theta, with theta a real number.', 'Write out the first six terms. Each one contains i theta raised to a power.', 'A power of a product is the product of the powers: i theta to the k is i to the k times theta to the k.', 'Recall the cycle of powers of i: i squared is minus one, i cubed is minus i, i to the fourth is one, and then it repeats.', 'Use the cycle in each term: the theta squared term gets a minus sign, the theta cubed term gets minus i, and so on.']
      },
      {
        show: {
          type: 'eq', title: 'Sort the terms into two groups',
          lines: [
            { tex: '\\text{without } i\\!: \\quad 1 - \\frac{\\theta^2}{2!} + \\frac{\\theta^4}{4!} - \\cdots = \\cos\\theta', at: 1 },
            { tex: '\\text{with } i\\!: \\quad i\\,\\Big(\\theta - \\frac{\\theta^3}{3!} + \\frac{\\theta^5}{5!} - \\cdots\\Big) = i\\sin\\theta', at: 2 },
            { tex: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta', note: 'Euler’s formula', at: 3, box: true, size: 46 }
          ]
        },
        say: ['Now sort the terms into two groups: those without an i, and those with one. Regrouping is safe, because these series converge absolutely.', 'The terms without i are one, minus theta squared over two factorial, plus theta to the fourth over four factorial, and so on: the series for cosine theta.', 'The terms with i, once the i is factored out, are theta, minus theta cubed over three factorial, and so on: the series for sine theta.', 'Put the groups back together: e to the i theta equals cosine theta plus i sine theta. This is Euler’s formula.', 'In words: an imaginary exponent produces a complex number whose real part is a cosine and whose imaginary part is a sine.'],
        hold: 1.5
      },
      {
        show: { type: 'sim', title: 'The same sum as arrows, with $\\theta = 2$', sim: 'm1Euler', config: { mode: 'series', theta: 2, terms: 1, maxTerms: 16, pace: 1.0 }, cues: { 1: { grow: true, from: 1 } }, rect: { x: 300, y: 125, w: 680, h: 545 } },
        say: ['Here is the same sum as a picture, for theta equal to two. Each term is an arrow, placed tip to tail, starting with the arrow for one.', 'Each new term carries one more factor of i, so it points a quarter turn from the last: right, up, left, down, and around again.', 'The factorials make the terms shrink fast, so the arrows spiral in toward a single point.', 'The horizontal steps add up the cosine series, and the vertical steps add up the sine series. The spiral ends at the gold point: cosine two, plus i sine two.'],
        hold: 1
      },
      {
        section: 'The unit circle',
        show: {
          type: 'canvas', title: 'Euler’s formula on the unit circle',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 140, 480, 480, [-1.25, 1.25], [-1.25, 1.25]);
            plane(g, F, { step: 0.5, ticks: false, names: false });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg2, width: 2, alpha: 0.7 });
            const t2 = since(s, 2), th = 0.9 + TAU * g_ease(t2 / 8.4);
            const x = Math.cos(th), y = Math.sin(th);
            g.line(F.X(x), F.Y(y), F.X(x), F.Y(0), { color: c.purple, width: 2, alpha: 0.8 });
            g.line(F.X(x), F.Y(y), F.X(0), F.Y(y), { color: c.teal, width: 2, alpha: 0.8 });
            g.dot(F.X(x), F.Y(0), { r: 6, color: c.purple }); g.dot(F.X(0), F.Y(y), { r: 6, color: c.teal });
            g.tex('cl', '\\cos\\theta', F.X(x), F.Y(0) + (y >= 0 ? 24 : -24), { size: 24, color: c.purple });
            g.tex('sl', '\\sin\\theta', F.X(0) + (x >= 0 ? -16 : 16), F.Y(y), { size: 24, anchor: x >= 0 ? 'e' : 'w', color: c.teal });
            arc(g, F, 46, 0, ((th % TAU) + TAU) % TAU, c.gold, { width: 2.5 });
            vec(g, F, [0, 0], [x * 0.985, y * 0.985], c.fg);
            pt(g, F, [x, y], c.gold);
            g.tex('lab', 'e^{i\\theta}', F.X(1.13 * x), F.Y(1.13 * y), { size: 30, color: c.gold });
            g.tex('e0', 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta', 700, 250, { size: 36, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('e1', '|e^{i\\theta}|^2 = \\cos^2\\theta + \\sin^2\\theta = 1', 700, 340, { size: 34, anchor: 'w', alpha: g.alpha(s, 1) });
            g.text('θ = ' + th.toFixed(2) + ' rad', 700, 430, { font: 'mono', size: 24, color: c.gold, alpha: g.alpha(s, 2) });
            g.md('e3', 'The unit arrow at angle $\\theta$.', 700, 500, { size: 28, anchor: 'w', color: c.fg, alpha: g.alpha(s, 3) });
          }
        },
        say: ['What does the formula say geometrically? The point e to the i theta has real part cosine theta and imaginary part sine theta.', 'Its modulus squared is cosine squared plus sine squared, which is one. So it always lies on the circle of radius one, the unit circle.', 'Its angle is exactly theta. As theta grows, the point walks counterclockwise around the circle, one full turn for every two pi.', 'In words: e to the i theta is the unit arrow at angle theta.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Quarter turns around the circle',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(336, 132, 608, 513, [-1.6, 1.6], [-1.35, 1.35]);
            plane(g, F, { step: 0.5, ticks: false, names: false });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg2, width: 2, alpha: 0.7 });
            const stops = [0, PI / 2, PI, 3 * PI / 2, TAU];
            let th = 0;
            for (let k = 1; k <= 3; k++) if (s.cue >= k) th = stops[k - 1] + (stops[k] - stops[k - 1]) * ramp(s, k, 0.1, 1.0);
            if (s.cue >= 3) th += (PI / 2) * ramp(s, 3, 2.6, 1.0);
            const pts = [[1, 0], [0, 1], [-1, 0], [0, -1]];
            const labs = [['e^{0} = 1', 1.08, 0.13, 'w'], ['e^{i\\pi/2} = i', 0, 1.1, 's'], ['e^{i\\pi} = -1', -1.08, 0.13, 'e'], ['e^{3\\pi i/2} = -i', 0, -1.1, 'n']];
            pts.forEach((p, k) => {
              const a = g.alpha(s, k);
              if (a <= 0) return;
              pt(g, F, p, c.gold, { alpha: a });
              g.tex('l' + k, labs[k][0], F.X(labs[k][1]), F.Y(labs[k][2]), { size: 30, anchor: labs[k][3], color: c.fg, alpha: a });
            });
            g.tex('full', 'e^{2\\pi i} = 1', F.X(1.08), F.Y(-0.14), { size: 30, anchor: 'w', color: c.gold, alpha: ramp(s, 3, 3.4, 0.6) });
            arc(g, F, 52, 0, th, c.gold, { width: 2.5 });
            vec(g, F, [0, 0], [0.97 * Math.cos(th), 0.97 * Math.sin(th)], c.fg);
          }
        },
        say: ['Try some angles. At theta equals zero, e to the zero is one, as it must be.', 'A quarter turn, theta equals pi over two, gives zero plus i. So e to the i pi over two is i.', 'A half turn, theta equals pi, gives minus one. So e to the i pi equals minus one.', 'Three quarters of a turn gives minus i, and a full turn, two pi, brings you back to one.'],
        ask: { q: 'Where is $e^{i\\pi/4}$?', choices: ['$\\tfrac{\\sqrt2}{2} + \\tfrac{\\sqrt2}{2}\\,i$', '$1 + i$', '$\\tfrac{\\pi}{4}\\,i$', '$e^{\\pi/4}$, on the real axis'], answer: 0, explain: 'Euler’s formula gives $\\cos\\tfrac\\pi4 + i\\sin\\tfrac\\pi4 = \\tfrac{\\sqrt2}{2} + \\tfrac{\\sqrt2}{2}i$: the unit arrow at $45^\\circ$. The number $1 + i$ points the same way, but its length is $\\sqrt2$, not $1$.' }
      },
      {
        section: 'A shorter polar form',
        show: {
          type: 'eq', title: 'Polar form, shortened',
          lines: [
            { tex: 'z = r\\,(\\cos\\theta + i\\sin\\theta)', note: 'polar form, from Lesson M1.2', at: 1 },
            { tex: 'z = r\\,e^{i\\theta}', note: 'the same number, by Euler’s formula', at: 2, box: true, size: 44 },
            { tex: '3 + 4i = 5\\,e^{0.927\\,i}, \\qquad -2 = 2\\,e^{i\\pi}, \\qquad 3i = 3\\,e^{i\\pi/2}', at: 3 }
          ]
        },
        say: ['Now polar form gets shorter.', 'In the last lesson we wrote z as r times, cosine theta plus i sine theta.', 'By Euler’s formula, the bracket is e to the i theta. So z equals r e to the i theta: a length times a unit arrow.', 'Three plus four i is five e to the zero point nine two seven i, minus two is two e to the i pi, and three i is three e to the i pi over two.']
      },
      {
        section: 'Multiplying',
        show: {
          type: 'eq', title: 'Multiplying: lengths multiply, angles add',
          lines: [
            { tex: 'z_1 = r_1 e^{i\\theta_1}, \\qquad z_2 = r_2 e^{i\\theta_2}', at: 1 },
            { tex: 'z_1 z_2 = r_1 r_2\\; e^{i\\theta_1} e^{i\\theta_2}', note: 'put the lengths together', at: 2 },
            { tex: '= r_1 r_2\\; e^{i(\\theta_1 + \\theta_2)}', note: 'exponent rule: $e^a e^b = e^{a + b}$', at: 3, box: true },
            { tex: '\\frac{z_1}{z_2} = \\frac{r_1}{r_2}\\; e^{i(\\theta_1 - \\theta_2)}', note: 'dividing undoes multiplying', at: 4 }
          ]
        },
        say: ['Polar form makes multiplication simple.', 'Take z one, with length r one and angle theta one, and z two, with length r two and angle theta two.', 'Multiply, and put the two lengths together. That leaves e to the i theta one, times e to the i theta two.', 'The exponent rule, e to the a times e to the b equals e to the a plus b, combines them. Worked example one checks it for imaginary exponents.', 'Dividing undoes multiplying: the lengths divide and the angles subtract.', 'In words: to multiply complex numbers, multiply the lengths and add the angles.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Multiplying turns and stretches',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(110, 150, 517.5, 460, [-1, 3.5], [-0.6, 3.4]);
            plane(g, F);
            const r3 = Math.sqrt(3), tz = PI / 4, tw = PI / 6;
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), p2 = ramp(s, 2, 0.3, 1.8), a3 = g.alpha(s, 3);
            if (a1 > 0) {
              arc(g, F, 44, 0, tw, c.teal, { width: 2.5, alpha: a1 });
              vec(g, F, [0, 0], [r3, 1], c.teal, { alpha: a1 }); pt(g, F, [r3, 1], c.teal, { alpha: a1 });
              g.tex('w', 'w', F.X(r3) + 18, F.Y(1) + 4, { size: 28, anchor: 'w', color: c.teal, alpha: a1 });
            }
            arc(g, F, 74, 0, tz, c.purple, { width: 2.5, alpha: a0 });
            vec(g, F, [0, 0], [1, 1], c.purple, { alpha: a0 }); pt(g, F, [1, 1], c.purple, { alpha: a0 });
            g.tex('z', 'z', F.X(1) + 14, F.Y(1) - 14, { size: 28, anchor: 'sw', color: c.purple, alpha: a0 });
            if (p2 > 0) {
              const ang = tz + tw * p2, len = Math.SQRT2 * (1 + p2), P2 = [len * Math.cos(ang), len * Math.sin(ang)];
              arc(g, F, 104, 0, ang, c.gold, { width: 2.5 });
              vec(g, F, [0, 0], P2, c.gold, { width: 4.5 }); pt(g, F, P2, c.gold);
              g.tex('zw', 'zw', F.X(P2[0]) + 14, F.Y(P2[1]) - 6, { size: 28, anchor: 'sw', color: c.gold, alpha: g.clamp((p2 - 0.85) / 0.15, 0, 1) });
            }
            g.tex('e0', 'z = 1 + i = \\sqrt2\\, e^{i\\pi/4}', 690, 240, { size: 32, anchor: 'w', color: c.purple, alpha: a0 });
            g.tex('e1', 'w = \\sqrt3 + i = 2\\, e^{i\\pi/6}', 690, 310, { size: 32, anchor: 'w', color: c.teal, alpha: a1 });
            g.tex('e2', 'zw = 2\\sqrt2\\, e^{i 5\\pi/12}', 690, 400, { size: 32, anchor: 'w', color: c.gold, alpha: g.alpha(s, 2) });
            g.tex('e3', '45^\\circ + 30^\\circ = 75^\\circ', 690, 460, { size: 30, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 2) });
            g.md('cap', 'Multiplying by $w$: a turn of $30^\\circ$ and a stretch by $2$.', 690, 530, { size: 24, width: 520, anchor: 'w', color: c.fg2, alpha: a3 });
          }
        },
        say: ['Here is the picture. z, in purple, is one plus i: length root two, at forty five degrees.', 'w, in teal, is root three plus i: length two, at thirty degrees.', 'Their product, in gold, has length two root two, and angle forty five plus thirty: seventy five degrees.', 'Multiplying by w turned z through thirty degrees and doubled its length. Multiplying by i was the special case of a quarter turn with no stretch.'],
        hold: 1
      },
      {
        section: 'Powers',
        show: {
          type: 'eq', title: 'Powers: de Moivre’s formula',
          lines: [
            { tex: '\\big(re^{i\\theta}\\big)^n = r^n\\, e^{in\\theta}', at: 1 },
            { tex: '(\\cos\\theta + i\\sin\\theta)^n = \\cos n\\theta + i\\sin n\\theta', note: 'de Moivre’s formula: the case $r = 1$', at: 2 },
            { tex: '(1 + i)^4 = \\big(\\sqrt2\\, e^{i\\pi/4}\\big)^4 = 4\\, e^{i\\pi} = -4', at: 3, box: true },
            { tex: '(1 + i)^2 = 2i, \\qquad (2i)^2 = -4', note: 'the check', at: 4 }
          ]
        },
        say: ['Powers are repeated multiplication, so the same rule applies.', 'The n-th power multiplies n copies of the length and adds n copies of the angle: r to the n, times e to the i n theta.', 'With length one, this is called de Moivre’s formula: cosine theta plus i sine theta, to the n, equals cosine n theta plus i sine n theta.', 'For example, one plus i has length root two and angle pi over four. Its fourth power has length four and angle pi, so it equals minus four.', 'Check by brute force: one plus i squared is two i, and two i squared is minus four.'],
        ask: { q: 'A number has length $2$ and angle $30^\\circ$. What are the length and angle of its cube?', choices: ['Length $6$, angle $90^\\circ$', 'Length $8$, angle $90^\\circ$', 'Length $8$, angle $30^\\circ$', 'Length $2$, angle $90^\\circ$'], answer: 1, explain: 'Cubing multiplies the length by itself three times, $2^3 = 8$, and adds the angle three times, $3 \\times 30^\\circ = 90^\\circ$. The cube is $8e^{i\\pi/2} = 8i$.' }
      },
      {
        section: 'Cosine and sine as exponentials',
        show: {
          type: 'eq', title: 'Running the formula backward',
          lines: [
            { tex: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta', at: 1 },
            { tex: 'e^{-i\\theta} = \\cos\\theta - i\\sin\\theta', note: 'cosine is even, sine is odd', at: 2 },
            { tex: '\\cos\\theta = \\frac{e^{i\\theta} + e^{-i\\theta}}{2}', note: 'add, then divide by $2$', at: 3, box: true },
            { tex: '\\sin\\theta = \\frac{e^{i\\theta} - e^{-i\\theta}}{2i}', note: 'subtract, then divide by $2i$', at: 4, box: true }
          ]
        },
        say: ['Euler’s formula can also be run backward.', 'Write it for theta.', 'Then write it for minus theta. Cosine is even and sine is odd, so e to the minus i theta is cosine theta minus i sine theta.', 'Add the two lines. The sines cancel, so cosine theta is e to the i theta plus e to the minus i theta, over two.', 'Subtract them instead. The cosines cancel, so sine theta is the difference, over two i.', 'These forms turn products of cosines and sines into sums of exponentials, a trick used throughout the course.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Put $i\\theta$ into the series for $e^x$ and sort the terms: $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$.',
            '$e^{i\\theta}$ is the unit arrow at angle $\\theta$, and any complex number is $z = re^{i\\theta}$.',
            'Multiplying multiplies lengths and adds angles: $(re^{i\\theta})^n = r^n e^{in\\theta}$.',
            '$\\cos\\theta = \\tfrac12\\big(e^{i\\theta} + e^{-i\\theta}\\big)$ and $\\sin\\theta = \\tfrac{1}{2i}\\big(e^{i\\theta} - e^{-i\\theta}\\big)$.'
          ]
        },
        say: ['To recap.', 'Sorting the series for e to the i theta gives Euler’s formula: cosine theta plus i sine theta.', 'So e to the i theta is the unit arrow at angle theta, and any complex number is r e to the i theta.', 'Multiplying multiplies the lengths and adds the angles, and powers follow the same rule.', 'Run backward, the formula writes cosine and sine as sums of exponentials.', 'In the next lesson, the angle grows with time, and these turning arrows become waves.']
      }
    ],
    explore: [
      {
        sim: 'm1Euler', title: 'Euler’s formula, term by term',
        config: { mode: 'series', theta: 2, terms: 3 },
        intro: 'In **Series for $e^{i\\theta}$**, each arrow is one term $(i\\theta)^k/k!$ of the exponential series, placed tip to tail, and the readouts compare the sum so far with $\\cos\\theta + i\\sin\\theta$. In **Powers of $z$**, the dots are $1, z, z^2, \\dots, z^n$, and the gold spiral near the origin tracks the total angle.',
        tasks: [
          'With $\\theta = 2$, press **Build it term by term**. Before it finishes, use a calculator to predict where the small dot will settle ($\\cos 2$ and $\\sin 2$, in radians). Then compare with the readouts.',
          'Set $\\theta$ close to $\\pi$ (3.14). Predict where the spiral ends. How many terms does it take before the distance readout drops below $0.01$?',
          'Push $\\theta$ up to about $6.28$ and watch the scale of the picture. The arrows swing far out before they come back. Predict where the sum finally ends, then check.',
          'Switch to **Powers of $z$**, press **z = 1 − i**, and set $n = 10$. Predict $|z^{10}|$ and the angle of $z^{10}$, then check them against the readouts.',
          'Press **z = (√3 + i)/2**. For which power $n$ does $z^n$ first return to $1$? Predict it from the angle of $z$, then check.'
        ]
      },
      {
        sim: 'complexPlane', title: 'Lengths multiply, angles add',
        config: { mode: 'product', modes: ['product', 'quotient'], z: [1, 1], w: [-1, 1], polar: true, more: true },
        intro: 'Drag $z$ and $w$. With **Show length and angle** on, arcs mark the angles of $z$ (purple), $w$ (teal), and the result (gold). The readouts give every length, and every angle in degrees between $-180^\\circ$ and $180^\\circ$.',
        tasks: [
          'With $z = 1 + i$ and $w = -1 + i$, predict the length and angle of $zw$ from the readouts for $z$ and $w$. Then check the readouts for the result.',
          'Keep $w$ at $-1 + i$ and drag $z$ around. The product always sits at the same angle ahead of $z$, and at the same multiple of its length. Which angle and which multiple, and why?',
          'Choose **Quotient z / w**. Put $z$ at $2i$ and $w$ at $1 + i$. Predict the result by dividing the lengths and subtracting the angles, then check.',
          'Back in **Product z w**, find a $w$ that turns every $z$ a quarter turn without changing its length. Then find one that doubles every length without turning anything.'
        ]
      }
    ],
    examples: [
      {
        title: 'The exponent rule, checked with trigonometry',
        prompt: 'Show directly from Euler’s formula that $e^{i\\alpha}e^{i\\beta} = e^{i(\\alpha + \\beta)}$ for real angles $\\alpha$ and $\\beta$.',
        steps: [
          '**Write both factors with Euler’s formula.** $e^{i\\alpha}e^{i\\beta} = (\\cos\\alpha + i\\sin\\alpha)(\\cos\\beta + i\\sin\\beta)$.',
          '**Expand into four terms.** $\\cos\\alpha\\cos\\beta + i\\cos\\alpha\\sin\\beta + i\\sin\\alpha\\cos\\beta + i^2\\sin\\alpha\\sin\\beta$.',
          '**Use $i^2 = -1$ and group the parts.** The real part is $\\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta$, and the imaginary part is $\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta$.',
          '**Recognize the angle-addition formulas.** The real part is $\\cos(\\alpha + \\beta)$ and the imaginary part is $\\sin(\\alpha + \\beta)$.',
          '**Conclude.** $e^{i\\alpha}e^{i\\beta} = \\cos(\\alpha + \\beta) + i\\sin(\\alpha + \\beta) = e^{i(\\alpha + \\beta)}$, by Euler’s formula once more.',
          '**Read it backward.** If you forget an addition formula, multiply two exponentials and take the real or the imaginary part.'
        ],
        takeaway: 'For imaginary exponents, the exponent rule and the two angle-addition formulas are the same fact.'
      },
      {
        title: 'A product and a power in polar form',
        prompt: 'Let $z = 2e^{i\\pi/3}$ and $w = 3e^{i\\pi/6}$. Find $zw$ and $z^6$, and check $zw$ in rectangular form.',
        steps: [
          '**Product: lengths multiply, angles add.** $zw = 2 \\cdot 3\\; e^{i(\\pi/3 + \\pi/6)} = 6e^{i\\pi/2}$.',
          '**Back to rectangular form.** $e^{i\\pi/2} = \\cos\\tfrac\\pi2 + i\\sin\\tfrac\\pi2 = i$, so $zw = 6i$.',
          '**Check, step 1: convert.** $z = 2\\big(\\tfrac12 + \\tfrac{\\sqrt3}{2}i\\big) = 1 + \\sqrt3\\,i$ and $w = 3\\big(\\tfrac{\\sqrt3}{2} + \\tfrac12 i\\big) = \\tfrac{3\\sqrt3}{2} + \\tfrac32 i$.',
          '**Check, step 2: multiply out.** Real part: $1 \\cdot \\tfrac{3\\sqrt3}{2} - \\sqrt3 \\cdot \\tfrac32 = 0$. Imaginary part: $1 \\cdot \\tfrac32 + \\sqrt3 \\cdot \\tfrac{3\\sqrt3}{2} = \\tfrac32 + \\tfrac92 = 6$. So $zw = 6i$, as found.',
          '**Power.** $z^6 = 2^6\\, e^{i \\cdot 6\\pi/3} = 64\\, e^{2\\pi i} = 64$.',
          '**Interpret.** Six steps of $60^\\circ$ make one full turn, so $z^6$ lands back on the positive real axis, at length $2^6 = 64$.'
        ],
        takeaway: 'Multiply and take powers in polar form, then convert back with Euler’s formula. A quick rectangular check catches slips.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'complex', tag: 'Converting', prompt: 'Write $6e^{-i\\pi/2}$ in the form $a + bi$.', answer: '-6i', hints: ['Use Euler’s formula: $e^{-i\\pi/2} = \\cos(-\\tfrac\\pi2) + i\\sin(-\\tfrac\\pi2)$.'], solution: '$e^{-i\\pi/2} = \\cos(-\\tfrac\\pi2) + i\\sin(-\\tfrac\\pi2) = 0 - i$, so $6e^{-i\\pi/2} = -6i$: length $6$, pointing straight down.' },
      { id: 'p2', level: 1, type: 'complex', tag: 'Converting', prompt: 'Write $\\sqrt2\\, e^{3\\pi i/4}$ in the form $a + bi$.', answer: '-1+i', hints: ['$\\cos\\tfrac{3\\pi}{4} = -\\tfrac{\\sqrt2}{2}$ and $\\sin\\tfrac{3\\pi}{4} = \\tfrac{\\sqrt2}{2}$.'], solution: '$\\sqrt2\\,\\big(\\cos\\tfrac{3\\pi}{4} + i\\sin\\tfrac{3\\pi}{4}\\big) = \\sqrt2\\,\\big(-\\tfrac{\\sqrt2}{2} + \\tfrac{\\sqrt2}{2}i\\big) = -1 + i$. Check: $|-1 + i| = \\sqrt2$, at $135^\\circ$.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Angles add', prompt: 'Multiply $z = 2e^{i\\pi/5}$ by $w = 5e^{i\\pi/10}$. What is the angle of $zw$, in degrees?', answer: 54, tolAbs: 0.01, units: 'degrees', hints: ['Angles add: $\\tfrac\\pi5 + \\tfrac{\\pi}{10}$.'], solution: 'Angles add: $\\tfrac\\pi5 + \\tfrac{\\pi}{10} = \\tfrac{3\\pi}{10}$, which is $\\tfrac{3}{10} \\times 180^\\circ = 54^\\circ$. The length multiplies: $2 \\times 5 = 10$.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'The unit circle', prompt: 'Which of these numbers lie on the unit circle? Select all that apply.', choices: ['$e^{2i}$', '$\\tfrac35 + \\tfrac45 i$', '$1 + i$', '$e^{i\\pi}\\, e^{-i\\pi/3}$', '$\\cos 1 + i\\sin 2$'], answer: [0, 1, 3], hints: ['A number is on the unit circle exactly when its modulus is $1$.', 'Every $e^{i\\theta}$ with real $\\theta$ has modulus $1$, and so does any product of them.'], solution: '$e^{2i}$ is $e^{i\\theta}$ with $\\theta = 2$: on the circle. $\\big|\\tfrac35 + \\tfrac45 i\\big|^2 = \\tfrac{9}{25} + \\tfrac{16}{25} = 1$: on the circle. $|1 + i| = \\sqrt2$: not on it. $e^{i\\pi}e^{-i\\pi/3} = e^{2\\pi i/3}$: on it. For $\\cos 1 + i\\sin 2$, the two angles differ, and $\\cos^2 1 + \\sin^2 2 \\approx 0.292 + 0.827 = 1.119$: not on it.' },
      { id: 'p5', level: 2, type: 'complex', tag: 'A power', prompt: 'Compute $(-1 + i)^{7}$ in the form $a + bi$.', answer: '-8-8i', hints: ['Write $-1 + i = \\sqrt2\\, e^{3\\pi i/4}$: length $\\sqrt2$, angle $135^\\circ$.', 'Raise the length to the seventh power and multiply the angle by seven. Then drop whole turns.'], solution: '$-1 + i$ has length $\\sqrt2$ and angle $\\tfrac{3\\pi}{4}$, so $(-1 + i)^7 = (\\sqrt2)^7 e^{21\\pi i/4}$. The length is $(\\sqrt2)^7 = 8\\sqrt2$. For the angle, $\\tfrac{21\\pi}{4} = 4\\pi + \\tfrac{5\\pi}{4}$; dropping two whole turns leaves $\\tfrac{5\\pi}{4}$, which points down and to the left, and $e^{5\\pi i/4} = -\\tfrac{\\sqrt2}{2} - \\tfrac{\\sqrt2}{2}i$. So $(-1 + i)^7 = 8\\sqrt2\\big(-\\tfrac{\\sqrt2}{2} - \\tfrac{\\sqrt2}{2}i\\big) = -8 - 8i$. Check: $(-1 + i)^2 = 1 - 2i + i^2 = -2i$, so $(-1 + i)^6 = (-2i)^3 = -8i^3 = 8i$, and $(-1 + i)^7 = 8i(-1 + i) = -8i + 8i^2 = -8 - 8i$.' },
      { id: 'p6', level: 2, type: 'complex', tag: 'Dividing', prompt: 'Compute $\\dfrac{6e^{5\\pi i/6}}{2e^{\\pi i/3}}$ in the form $a + bi$.', answer: '3i', hints: ['Divide the lengths and subtract the angles.'], solution: 'The length is $6/2 = 3$, and the angle is $\\tfrac{5\\pi}{6} - \\tfrac{\\pi}{3} = \\tfrac{5\\pi}{6} - \\tfrac{2\\pi}{6} = \\tfrac{\\pi}{2}$. So the quotient is $3e^{i\\pi/2} = 3i$.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Angles wrap around', prompt: 'The number $z$ has length $2$ and angle $40^\\circ$, and $w$ has length $3$ and angle $110^\\circ$. Find the angle of $z^2 w$, between $-180^\\circ$ and $180^\\circ$.', answer: -170, tolAbs: 0.01, units: 'degrees', wrong: 'Not yet. Add the angles, then bring the result into the range from −180° to 180°.', hints: ['Squaring $z$ doubles its angle. Then add the angle of $w$.', 'If the total is more than $180^\\circ$, subtract a full turn.'], solution: 'The angle of $z^2 w$ is $2 \\times 40^\\circ + 110^\\circ = 190^\\circ$. That is more than $180^\\circ$, so subtract a full turn: $190^\\circ - 360^\\circ = -170^\\circ$, the same direction. The length is $2^2 \\times 3 = 12$.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Products into sums', prompt: 'Use $\\sin\\theta = \\dfrac{e^{i\\theta} - e^{-i\\theta}}{2i}$ to write $\\sin\\theta\\,\\sin 3\\theta$ in the form $a\\cos 2\\theta + b\\cos 4\\theta$. Enter $b$.', answer: -0.5, tolAbs: 1e-6, hints: ['Multiply the two fractions. The bottom is $(2i)(2i) = -4$.', 'The top expands to $e^{4i\\theta} - e^{-2i\\theta} - e^{2i\\theta} + e^{-4i\\theta}$. Pair the terms with opposite exponents and use $e^{iu} + e^{-iu} = 2\\cos u$.'], solution: '$\\sin\\theta\\,\\sin3\\theta = \\dfrac{(e^{i\\theta} - e^{-i\\theta})(e^{3i\\theta} - e^{-3i\\theta})}{(2i)^2}$. The bottom is $4i^2 = -4$. The top is $e^{4i\\theta} - e^{-2i\\theta} - e^{2i\\theta} + e^{-4i\\theta} = 2\\cos4\\theta - 2\\cos2\\theta$. Dividing by $-4$ gives $\\sin\\theta\\,\\sin3\\theta = \\tfrac12\\cos2\\theta - \\tfrac12\\cos4\\theta$, so $a = \\tfrac12$ and $b = -\\tfrac12$. Check at $\\theta = \\tfrac\\pi2$: the left side is $1 \\cdot (-1) = -1$, and the right side is $\\tfrac12(-1) - \\tfrac12(1) = -1$. Identities like this one prove that sines are orthogonal in Lesson M5.1.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The derivative of $e^{i\\theta}$', prompt: 'Differentiate $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ with respect to $\\theta$, and show that the result equals $i\\,e^{i\\theta}$. Then explain what this says about how the point $e^{i\\theta}$ moves as $\\theta$ increases.', hints: ['Differentiate the real part and the imaginary part separately.', 'Compare $-\\sin\\theta + i\\cos\\theta$ with $i(\\cos\\theta + i\\sin\\theta)$, and recall that multiplying by $i$ is a quarter turn.'], solution: '$\\dfrac{d}{d\\theta}(\\cos\\theta + i\\sin\\theta) = -\\sin\\theta + i\\cos\\theta$. On the other hand, $i\\,e^{i\\theta} = i\\cos\\theta + i^2\\sin\\theta = -\\sin\\theta + i\\cos\\theta$. They agree, so $\\dfrac{d}{d\\theta}e^{i\\theta} = i\\,e^{i\\theta}$, just as $\\dfrac{d}{dx}e^{kx} = ke^{kx}$ with $k = i$.\n\n**Interpretation.** The velocity of the moving point is its position multiplied by $i$: the position turned a quarter turn, with the same length $1$. A velocity that is always perpendicular to the position never changes the distance from the origin, so the point stays on the unit circle, and it moves at unit speed. When the angle has grown by $\\theta$, the point has traveled an arc of length $\\theta$, which is what measuring angles in radians means.' }
    ],
    keyIdeas: [
      'For complex numbers, $e^z$ is defined by the same power series as for real $x$. Putting in $z = i\\theta$ and sorting the terms gives Euler’s formula, $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$.',
      '$e^{i\\theta}$ is the unit arrow at angle $\\theta$: $e^{i\\pi/2} = i$, $e^{i\\pi} = -1$, and $e^{2\\pi i} = 1$.',
      'Every complex number can be written $z = re^{i\\theta}$, with $r = |z|$ and $\\theta$ its angle.',
      'Multiplying multiplies lengths and adds angles; dividing divides lengths and subtracts angles; and $(re^{i\\theta})^n = r^n e^{in\\theta}$.',
      'Run backward, Euler’s formula gives $\\cos\\theta = \\tfrac12(e^{i\\theta} + e^{-i\\theta})$ and $\\sin\\theta = \\tfrac{1}{2i}(e^{i\\theta} - e^{-i\\theta})$.'
    ],
    equations: [
      { label: 'Euler’s formula', tex: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta' },
      { label: 'Polar form', tex: 'z = re^{i\\theta}, \\qquad r = |z|' },
      { label: 'Multiplying', tex: 'r_1e^{i\\theta_1} \\cdot r_2e^{i\\theta_2} = r_1r_2\\, e^{i(\\theta_1 + \\theta_2)}' },
      { label: 'Powers', tex: '\\big(re^{i\\theta}\\big)^n = r^n e^{in\\theta}' },
      { label: 'Cosine and sine', tex: '\\cos\\theta = \\frac{e^{i\\theta} + e^{-i\\theta}}{2}, \\qquad \\sin\\theta = \\frac{e^{i\\theta} - e^{-i\\theta}}{2i}' }
    ],
    terms: [
      { term: 'Euler’s formula', def: 'The identity $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ for real $\\theta$.' },
      { term: 'Unit circle', def: 'The circle of radius $1$ about the origin of the complex plane: the points $e^{i\\theta}$.' },
      { term: 'Phase factor', def: 'A number $e^{i\\alpha}$ of modulus $1$. Multiplying by it turns an arrow through the angle $\\alpha$ and changes no length.' },
      { term: 'de Moivre’s formula', def: '$(\\cos\\theta + i\\sin\\theta)^n = \\cos n\\theta + i\\sin n\\theta$, the case $r = 1$ of $(re^{i\\theta})^n = r^n e^{in\\theta}$.' }
    ],
    further: [
      'The series for $e^z$ converges for every complex $z$, and $e^a e^b = e^{a + b}$ holds for all complex $a$ and $b$. The proof multiplies the two series term by term and collects the terms with the binomial theorem.',
      'The next lesson, M1.4, lets the angle grow with time: $e^{i\\omega t}$ is an arrow turning at a steady rate, and adding such arrows explains interference.'
    ]
  });

  // =====================================================================================
  // M1.4  Waves as rotating arrows
  // =====================================================================================
  QM.lesson({
    id: 'm1l4',
    title: 'Waves as rotating arrows',
    hook: 'A complex exponential is a wave whose real part you already know, and adding waves is adding arrows.',
    objectives: [
      'Read $e^{i\\omega t}$ as an arrow turning at angular frequency $\\omega$, and its real part as the oscillation $\\cos\\omega t$.',
      'Find the wavelength $2\\pi/k$, the period $2\\pi/\\omega$, and the speed $\\omega/k$ of a traveling wave $e^{i(kx - \\omega t)}$.',
      'Add two waves of the same frequency as arrows, derive $|Ae^{i\\phi_1} + Be^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi$, and use it for constructive and destructive interference.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Part I · Lesson M1.4', title: 'Waves as rotating arrows', sub: 'Turning arrows, traveling waves, and what happens when two waves meet' },
        say: ['This is the last lesson on complex numbers, where they start to describe physics.', 'We let the angle of an arrow grow with time, and a wave appears.', 'Then we add two waves, and find that they can strengthen each other or cancel.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['An arrow that turns: $e^{i\\omega t}$', 'Its shadows are a cosine and a sine', 'A traveling wave $e^{i(kx - \\omega t)}$: wavelength, period, speed', 'Adding two waves is adding two arrows', 'Interference, and why quantum waves are complex'] },
        say: ['Here is the plan.', 'First, an arrow whose angle grows steadily with time.', 'Its shadows on the axes are a cosine and a sine.', 'Then a row of turning arrows makes a traveling wave.', 'Next we add two waves, by adding their arrows.', 'And that explains interference, and why quantum mechanics needs complex waves.'],
        hold: 1
      },
      {
        section: 'A turning arrow',
        show: {
          type: 'canvas', title: 'An arrow that turns: $e^{i\\omega t}$',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 150, 440, 440, [-1.3, 1.3], [-1.3, 1.3]);
            plane(g, F, { step: 0.5, ticks: false, names: false });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg2, width: 2, alpha: 0.7 });
            const t = Math.max(0, s.T - 0.8), th = PI * t;
            arc(g, F, 50, 0, ((th % TAU) + TAU) % TAU, c.gold, { width: 2.5 });
            vec(g, F, [0, 0], [0.985 * Math.cos(th), 0.985 * Math.sin(th)], c.fg);
            pt(g, F, [Math.cos(th), Math.sin(th)], c.gold);
            g.tex('lab', 'e^{i\\omega t}', F.X(1.17 * Math.cos(th)), F.Y(1.17 * Math.sin(th)), { size: 30, color: c.gold });
            g.text('t = ' + t.toFixed(2) + ' s', F.X(0), F.y + F.h + 36, { font: 'mono', size: 22, color: c.fg2, align: 'center' });
            g.tex('r0', '\\theta = \\omega t', 690, 230, { size: 42, anchor: 'w', alpha: g.alpha(s, 0) });
            g.md('r1', '$\\omega$ is the **angular frequency**: the radians turned each second.', 690, 290, { size: 25, width: 500, anchor: 'nw', color: c.fg2, alpha: g.alpha(s, 1) });
            g.tex('r2', 'T = \\frac{2\\pi}{\\omega}', 690, 420, { size: 42, anchor: 'w', alpha: g.alpha(s, 2) });
            g.md('r2b', 'the **period**: one full turn', 880, 420, { size: 24, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('r3', '\\omega = \\pi\\ \\text{rad/s} \\;\\Longrightarrow\\; T = 2\\ \\text{s}', 690, 520, { size: 34, anchor: 'w', color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['In the last lesson, e to the i theta was the unit arrow at angle theta. Now let the angle grow steadily with time: theta equals omega t.', 'Here t is time, and omega, the angular frequency, is the number of radians turned each second.', 'A full turn is two pi radians, so the arrow returns to its start after a time two pi over omega. That time is the period, T.', 'This arrow has omega equal to pi radians per second. It turns half a circle each second, so its period is two seconds.']
      },
      {
        show: {
          type: 'canvas', title: 'A turning arrow carries two waves',
          draw(g, s) {
            const c = g.c, om = TAU / 4, t = s.T, th = om * t;
            const R = 100, cx = 860, cy = 275, ext = 1.25 * R, v = 62;
            const xNow = cx - ext - 18, yNow = cy + ext + 18;
            const Pt = [cx + R * Math.cos(th), cy - R * Math.sin(th)];
            g.line(cx - ext, cy, cx + ext, cy, { color: c.axis, width: 1.5 });
            g.line(cx, cy - ext, cx, cy + ext, { color: c.axis, width: 1.5 });
            g.circle(cx, cy, R, { color: c.fg3, width: 1.2, alpha: 0.5 });
            g.text('Re', cx + ext - 2, cy - 14, { font: 'mono', size: 16, color: c.fg3, align: 'right' });
            g.text('Im', cx + 10, cy - ext + 10, { font: 'mono', size: 16, color: c.fg3 });
            g.line(Pt[0], Pt[1], Pt[0], cy, { color: c.purple, width: 1.5, alpha: 0.8 });
            g.line(Pt[0], Pt[1], cx, Pt[1], { color: c.teal, width: 1.5, alpha: 0.8 });
            g.dot(Pt[0], cy, { r: 6, color: c.purple }); g.dot(cx, Pt[1], { r: 6, color: c.teal });
            const a1 = g.alpha(s, 1, 0.8);
            if (a1 > 0) {
              const ptsI = [], ptsR = [];
              for (let x = xNow; x >= 150; x -= 3) { const tau = (xNow - x) / v; ptsI.push([x, cy - R * Math.sin(om * (t - tau))]); }
              for (let y = yNow; y <= 660; y += 3) { const tau = (y - yNow) / v; ptsR.push([cx + R * Math.cos(om * (t - tau)), y]); }
              g.line(150, cy, xNow, cy, { color: c.grid, width: 1.5, alpha: a1 });
              g.line(cx, yNow, cx, 660, { color: c.grid, width: 1.5, alpha: a1 });
              g.poly(ptsI, { color: c.teal, width: 3, alpha: a1 });
              g.poly(ptsR, { color: c.purple, width: 3, alpha: a1 });
              g.line(Pt[0], Pt[1], xNow, Pt[1], { color: c.fg3, width: 1.2, alpha: 0.8 * a1 });
              g.line(Pt[0], Pt[1], Pt[0], yNow, { color: c.fg3, width: 1.2, alpha: 0.8 * a1 });
              g.dot(xNow, Pt[1], { r: 6, color: c.teal, alpha: a1 });
              g.dot(Pt[0], yNow, { r: 6, color: c.purple, alpha: a1 });
              g.tex('lsin', '\\operatorname{Im} e^{i\\omega t} = \\sin\\omega t', 330, 140, { size: 28, color: c.teal, alpha: a1 });
              g.tex('lcos', '\\operatorname{Re} e^{i\\omega t} = \\cos\\omega t', cx + 145, 600, { size: 28, color: c.purple, alpha: a1, anchor: 'w' });
              g.text('earlier ←', 150, cy + R + 26, { font: 'mono', size: 15, color: c.fg3, alpha: a1 });
            }
            g.arrow(cx, cy, Pt[0], Pt[1], { color: c.fg, width: 3.5 });
            g.dot(Pt[0], Pt[1], { r: 7, color: c.fg });
            g.tex('eiw', 'e^{i\\omega t}', cx + ext + 30, cy - 40, { size: 30, anchor: 'w' });
            g.md('cap', 'One turning arrow, two waves, a quarter turn apart.', 150, 470, { size: 25, width: 540, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('ph', '\\operatorname{Re}\\big(A\\,e^{i(\\omega t + \\phi)}\\big) = A\\cos(\\omega t + \\phi)', 150, 560, { size: 30, anchor: 'w', alpha: g.alpha(s, 3) });
            g.md('ph2', 'amplitude $A$, phase $\\phi$', 150, 615, { size: 24, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Watch the shadows of the turning arrow. Its height is the imaginary part, sine omega t, and its horizontal position is the real part, cosine omega t.', 'Record the height as time passes, and you get a sine wave, in teal. Record the horizontal position, and you get a cosine wave, in purple.', 'So one turning arrow carries two waves, a quarter turn apart. Its real part alone is the familiar oscillation.', 'Give the arrow a length A and a starting angle phi, and its real part is A cosine of omega t plus phi: amplitude A, and phase phi.'],
        hold: 1
      },
      {
        section: 'Traveling waves',
        show: {
          type: 'canvas', title: 'A traveling wave is a row of turning arrows',
          draw(g, s) {
            const c = g.c, om = PI / 2;
            const t = s.cue >= 2 ? Math.max(0, s.T - s.cues[2] - 0.4) : 0;
            const F = g.frame(150, 165, 980, 150, [0, 3], [-1.35, 1.35]);
            const ph = x => TAU * x - om * t;
            const a1 = g.alpha(s, 1);
            g.hline(F, 0, { color: c.axis, width: 1, alpha: a1 });
            g.fn(F, x => Math.cos(ph(x)), { color: c.purple, width: 3, alpha: a1 });
            g.fn(F, x => Math.sin(ph(x)), { color: c.teal, width: 2.5, alpha: a1 * 0.85 });
            // the labels name Psi, so they wait for cue 3, where Psi is defined
            g.tex('re', '\\operatorname{Re}\\Psi', F.x + F.w + 14, F.y + 30, { size: 24, color: c.purple, anchor: 'w', alpha: g.alpha(s, 3) });
            g.tex('im', '\\operatorname{Im}\\Psi', F.x + F.w + 14, F.y + F.h - 30, { size: 24, color: c.teal, anchor: 'w', alpha: g.alpha(s, 3) });
            if (a1 > 0) {
              const x0 = F.X(0), x1 = F.X(1), yb = F.y - 16;
              g.line(x0, yb, x1, yb, { color: c.gold, width: 2, alpha: a1 });
              g.line(x0, yb - 8, x0, yb + 8, { color: c.gold, width: 2, alpha: a1 });
              g.line(x1, yb - 8, x1, yb + 8, { color: c.gold, width: 2, alpha: a1 });
              g.text('one wavelength', (x0 + x1) / 2, yb - 20, { font: 'heading', size: 19, color: c.gold, align: 'center', alpha: a1 });
            }
            const ay = 445, L = 32, ring = 4;
            for (let j = 0; j < 24; j++) {
              const x = (j + 0.5) / 8, X = F.X(x), p = ph(x);
              if (j === ring) g.circle(X, ay, L + 7, { color: c.gold, width: 2, alpha: g.alpha(s, 2) });
              g.arrow(X, ay, X + L * Math.cos(p), ay - L * Math.sin(p), { color: c.fg, width: 2.5, head: 9, alpha: g.alpha(s, 0) });
            }
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const xc = 1 + ((om * t) / TAU) % 1;
              g.vline(F, xc, { color: c.gold, width: 1.5, alpha: a3 * 0.8 });
              g.dot(F.X(xc), F.Y(1), { r: 8, color: c.gold, alpha: a3 });
              g.tex('vel', '\\text{a crest}', F.X(xc) + 16, F.Y(1) - 26, { size: 24, color: c.gold, anchor: 'w', alpha: a3 });
              g.tex('eq', '\\Psi(x, t) = e^{i(kx - \\omega t)}', 640, 575, { size: 36, alpha: a3 });
            }
          }
        },
        say: ['A wave also stretches across space. Give every point x along a line its own arrow, with angle k x minus omega t. The constant k is called the wave number.', 'At one moment, the angle grows by k per meter, so neighboring arrows are slightly out of step, and the real part, in purple, is a cosine wave in space.', 'At one fixed place, the minus sign makes the angle shrink with time, so each arrow turns clockwise, at the rate omega. Watch the ringed arrow.', 'Together, the pattern slides to the right. This is a traveling wave, written e to the i, k x minus omega t.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Reading a traveling wave',
          lines: [
            { tex: '\\lambda = \\frac{2\\pi}{k}', note: 'over one wavelength $\\lambda$, the angle grows by $2\\pi$', at: 1 },
            { tex: 'T = \\frac{2\\pi}{\\omega}', note: 'each arrow turns once per period', at: 2 },
            { tex: 'kx - \\omega t = \\text{constant} \\;\\Longrightarrow\\; x = \\frac{\\omega}{k}\\,t + \\text{constant}', note: 'follow one crest', at: 3 },
            { tex: 'v = \\frac{\\omega}{k} = \\frac{\\lambda}{T}', at: 4, box: true }
          ]
        },
        say: ['Each constant in the formula can be read off.', 'Moving one wavelength along the wave advances the angle by k times lambda. That must be one full turn, two pi, so lambda equals two pi over k.', 'At one place, the arrow turns once per period, so the period is two pi over omega, as before.', 'For the speed, follow a crest. A crest keeps its angle fixed, so k x minus omega t stays constant, and x grows like omega over k, times t.', 'So the wave moves at speed omega over k, which is also lambda over T: one wavelength per period.'],
        hold: 1.2,
        ask: { q: 'A wave $e^{i(kx - \\omega t)}$ has $k = 4\\ \\text{m}^{-1}$ and $\\omega = 12\\ \\text{s}^{-1}$. How fast do its crests move?', choices: ['$3$ m/s', '$48$ m/s', '$\\tfrac13$ m/s', '$12$ m/s'], answer: 0, explain: '$v = \\omega/k = 12/4 = 3$ m/s. Multiplying instead gives $48$ with units of $\\text{s}^{-1}\\text{m}^{-1}$, which is not a speed.' }
      },
      {
        section: 'Adding two waves',
        show: {
          type: 'canvas', title: 'Two waves of the same frequency, at one place',
          draw(g, s) {
            const c = g.c, A = 1, B = 0.7, dp = 1.1, om = 0.5;
            const F = g.frame(110, 150, 470, 470, [-1.9, 1.9], [-1.9, 1.9]);
            plane(g, F, { step: 0.5, ticks: false, names: false });
            const ang = t => om * t + 0.4;
            const a = ang(s.T), z1 = [A * Math.cos(a), A * Math.sin(a)], z2 = [B * Math.cos(a + dp), B * Math.sin(a + dp)];
            const p1 = ramp(s, 1, 0.2, 1.0), base = [z1[0] * p1, z1[1] * p1], zs = [z1[0] + z2[0], z1[1] + z2[1]];
            const a2 = g.alpha(s, 2);
            if (a2 > 0) g.poly([[F.X(0), F.Y(0)], [F.X(z1[0]), F.Y(z1[1])], [F.X(zs[0]), F.Y(zs[1])]], { fill: c.gold, close: true, alpha: 0.12 * a2 });
            if (p1 > 0.9) vec(g, F, [0, 0], zs, c.gold, { width: 5, alpha: (p1 - 0.9) / 0.1 });
            vec(g, F, [0, 0], z1, c.purple);
            vec(g, F, base, [base[0] + z2[0], base[1] + z2[1]], c.teal);
            g.tex('f', 'A\\,e^{i(\\omega t + \\phi_1)} + B\\,e^{i(\\omega t + \\phi_2)}', 650, 200, { size: 32, anchor: 'w', alpha: g.alpha(s, 0) });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const G = g.frame(650, 300, 520, 230, [s.T - 16, s.T], [-1.9, 1.9]);
              g.hline(G, 0, { color: c.axis, width: 1, alpha: a3 });
              const xs = [], y1 = [], y2 = [], ys = [];
              for (let j = 0; j <= 240; j++) { const tt = s.T - 16 + 16 * j / 240, aa = ang(tt); xs.push(tt); y1.push(A * Math.cos(aa)); y2.push(B * Math.cos(aa + dp)); ys.push(A * Math.cos(aa) + B * Math.cos(aa + dp)); }
              g.path(G, xs, y1, { color: c.purple, width: 1.5, alpha: 0.8 * a3 });
              g.path(G, xs, y2, { color: c.teal, width: 1.5, alpha: 0.8 * a3 });
              g.path(G, xs, ys, { color: c.gold, width: 3, alpha: a3 });
              g.text('real parts over time, at one place', G.x, G.y - 14, { font: 'heading', size: 18, color: c.fg2, alpha: a3 });
              g.text('time →', G.x + G.w, G.y + G.h + 18, { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a3 });
            }
          }
        },
        say: ['Now add two waves that have the same frequency, at one place. Each is a turning arrow: purple, with length A and starting angle phi one, and teal, with length B and starting angle phi two.', 'To add them, place the arrows tip to tail. The gold sum is a third arrow.', 'Both arrows turn at the same rate, so the angle between them never changes. The triangle turns as one rigid shape, and the sum turns with it.', 'So the sum is again a wave of the same frequency: the gold curve. Its amplitude is the length of the gold arrow, which depends only on the angle between the two.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The squared length of the sum',
          lines: [
            { tex: 'A\\,e^{i(\\omega t + \\phi_1)} + B\\,e^{i(\\omega t + \\phi_2)} = e^{i\\omega t}\\,(z_1 + z_2)', note: '$z_1 = Ae^{i\\phi_1}$, $z_2 = Be^{i\\phi_2}$; and $|e^{i\\omega t}| = 1$', at: 0, size: 32 },
            { tex: '|z_1 + z_2|^2 = (z_1 + z_2)(z_1 + z_2)^*', note: '$|z|^2 = zz^*$, from Lesson M1.2', at: 1 },
            { tex: '= (z_1 + z_2)(z_1^* + z_2^*)', note: 'conjugate each part', at: 2 },
            { tex: '= z_1 z_1^* + z_2 z_2^* + z_1 z_2^* + z_2 z_1^*', note: 'expand: four terms', at: 3 },
            { tex: '= A^2 + B^2 + z_1 z_2^* + z_2 z_1^*', note: 'the squared lengths, and two cross terms', at: 4 }
          ]
        },
        say: ['Let us compute that length. The shared factor e to the i omega t has length one, so it changes no lengths. Leave it out, and call the arrows z one and z two.', 'Recall from Lesson M1.2 that a modulus squared is a number times its conjugate. So the squared length of the sum is z one plus z two, times its conjugate.', 'The conjugate of a sum is the sum of the conjugates, because conjugating just flips each imaginary part.', 'Expand into four terms: z one times z one star, z two times z two star, and two cross terms.', 'The first two are the squared lengths, A squared and B squared. Everything interesting is in the cross terms.']
      },
      {
        show: {
          type: 'eq', title: 'The cross terms', size: 'sm',
          lines: [
            { tex: 'z_1 = A\\,e^{i\\phi_1}, \\qquad z_2^* = B\\,e^{-i\\phi_2}', note: 'conjugating reverses the angle', at: 1 },
            { tex: 'z_1 z_2^* = AB\\,e^{i(\\phi_1 - \\phi_2)}, \\qquad z_2 z_1^* = AB\\,e^{-i(\\phi_1 - \\phi_2)}', at: 2 },
            { tex: 'z_1 z_2^* + z_2 z_1^* = AB\\big(e^{i\\Delta\\phi} + e^{-i\\Delta\\phi}\\big) = 2AB\\cos\\Delta\\phi', note: '$\\Delta\\phi = \\phi_1 - \\phi_2$; Lesson M1.3', at: 3 },
            { tex: '|A\\,e^{i\\phi_1} + B\\,e^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi', at: 4, box: true, size: 36 }
          ]
        },
        say: ['Now use polar form.', 'Write z one as A e to the i phi one. Conjugating reverses an angle, so z two star is B e to the minus i phi two.','Multiply: z one times z two star is A B e to the i, phi one minus phi two. The other cross term is its conjugate, with the opposite angle.', 'Call the difference phi one minus phi two delta phi. By the last lesson, the two exponentials add to two cosine delta phi.', 'So the squared length of the sum is A squared plus B squared, plus two A B cosine delta phi.', 'In words: the result depends on the two sizes and on how far out of step the waves are, and the last term can have either sign.'],
        hold: 1.5
      },
      {
        section: 'Interference',
        show: {
          type: 'canvas', title: 'Interference: in step, and out of step',
          draw(g, s) {
            const c = g.c, A1 = 1, A2 = 0.75;
            let dphi = 1.0;
            if (s.cue >= 1) dphi = 1.0 * (1 - ramp(s, 1, 0.3, 1.2));
            if (s.cue >= 2) dphi = PI * ramp(s, 2, 0.3, 1.6);
            if (s.cue >= 3) dphi = PI + TAU * Math.max(0, since(s, 3) - 0.3) / 10;
            const al = 0.33 * s.T;
            const F = g.frame(130, 165, 480, 450, [-2, 2], [-1.875, 1.875]);
            plane(g, F, { step: 0.5, ticks: false, names: false });
            g.circle(F.X(0), F.Y(0), F.X(1) - F.X(0), { color: c.fg3, width: 1.2, alpha: 0.45 });
            const z1 = [A1 * Math.cos(al), A1 * Math.sin(al)], z2 = [A2 * Math.cos(al + dphi), A2 * Math.sin(al + dphi)], zs = [z1[0] + z2[0], z1[1] + z2[1]];
            if (Math.hypot(zs[0], zs[1]) > 0.04) vec(g, F, [0, 0], zs, c.gold, { width: 6 });
            vec(g, F, [0, 0], z1, c.purple);
            vec(g, F, z1, zs, c.teal);
            const G = g.frame(680, 200, 400, 300, [0, TAU], [0, 3.4]);
            [[3.0625, '(A + B)^2', 1], [0.0625, '(A - B)^2', 2], [1.5625, 'A^2 + B^2', 3]].forEach(([v, tx, k], i) => {
              const a = g.alpha(s, k);
              if (k === 3) g.hline(G, v, { color: c.fg3, width: 1.2, alpha: 0.7 * a });
              g.tex('ref' + i, tx, G.x + G.w + 12, G.Y(v), { size: 21, color: c.fg2, anchor: 'w', alpha: a });
            });
            g.grid(G, { xticks: g.P.piTicks(0, TAU, 2), fmtX: g.P.fmtPi(2), yticks: [0, 1, 2, 3] });
            g.text('|z₁ + z₂|²', G.x, G.y - 20, { font: 'heading', size: 20, color: c.fg2 });
            g.text('phase difference Δφ', G.x + G.w, G.y + G.h + 46, { font: 'heading', size: 18, color: c.fg2, align: 'right' });
            g.fn(G, x => A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(x), { color: c.purple, width: 3 });
            const dm = ((dphi % TAU) + TAU) % TAU, I = A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(dm);
            g.vline(G, dm, { color: c.gold, width: 1.5, alpha: 0.8 });
            g.dot(G.X(dm), G.Y(I), { r: 8, color: c.gold });
            g.text('Δφ = ' + (dm / PI).toFixed(2) + 'π', F.x, F.y + F.h + 30, { font: 'mono', size: 19, color: c.gold });
            g.tex('form', '|z_1 + z_2|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi', 880, 610, { size: 27 });
          }
        },
        say: ['Here is that formula as a picture. The squared length of the sum, called the intensity, is the purple curve, plotted against the phase difference.', 'In step, delta phi is zero and the cosine is one. The intensity is A plus B, squared: the waves reinforce. This is constructive interference.', 'Half a turn apart, delta phi is pi and the cosine is minus one. The intensity drops to A minus B, squared. This is destructive interference, and two equal waves cancel completely.', 'In between, the cross term pushes the intensity above or below A squared plus B squared, the sum of the separate intensities.'],
        ask: { q: 'Two waves of equal amplitude $A$ meet with phase difference $\\Delta\\phi = 2\\pi/3$. What is $|z_1 + z_2|^2$?', choices: ['$0$', '$A^2$', '$2A^2$', '$3A^2$'], answer: 1, explain: '$A^2 + A^2 + 2A^2\\cos(2\\pi/3) = 2A^2 - A^2 = A^2$, because $\\cos(2\\pi/3) = -\\tfrac12$. Two equal waves a third of a turn out of step combine into a wave no stronger than either one alone.' }
      },
      {
        show: { type: 'sim', title: 'Two equal waves over time, in step and then half a turn apart', sim: 'phasor', config: { mode: 'sum', A1: 1, A2: 1, phi1: 0, phi2: 0, w1: 1.6, w2: 1.6 }, cues: { 2: { phi2: PI } } },
        say: ['Here are two equal waves over time. The thin purple and teal curves are their real parts, and the gold curve is their sum.', 'In step, they rise and fall together, and the sum swings twice as high as either one.', 'Now shift the teal wave by half a turn. Where one rises, the other falls, and the gold sum is flat: the waves cancel.', 'That is interference. Adding waves means adding arrows, and arrows can cancel.'],
        hold: 1
      },
      {
        section: 'Why quantum waves are complex',
        show: {
          type: 'cards', title: 'Why quantum mechanics needs complex waves', cols: 3,
          cards: [
            { k: 'WATER AND SOUND', head: 'A convenience', body: 'The physical wave is the real part of the arrow. Cosines alone would do.', at: 1 },
            { k: 'QUANTUM MECHANICS', head: 'The wave is complex', body: 'A particle is described by a complex wave $\\Psi$, and the chance of finding it comes from $|\\Psi|^2$.', at: 2 },
            { k: 'PATTERNS', head: 'Add, then square', body: 'One wave $e^{i(kx - \\omega t)}$ has $|\\Psi|^2 = 1$ everywhere. Stripes appear only when waves are added before squaring.', at: 3 }
          ]
        },
        say: ['Why does quantum mechanics bother with complex waves?', 'For water or sound, the complex arrow is a convenience. The physical wave is its real part, and cosines alone would do.', 'In quantum mechanics, a particle is described by a complex wave, and the probability of finding it is the squared size of that wave.', 'A single wave, e to the i, k x minus omega t, has size one everywhere, so on its own it predicts no pattern at all.', 'Patterns, like the stripes of the two-slit experiment, come from adding waves before squaring: the cross term you just derived.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$e^{i\\omega t}$ is an arrow turning at angular frequency $\\omega$, with period $T = 2\\pi/\\omega$; its real part is $\\cos\\omega t$.',
            'A traveling wave $e^{i(kx - \\omega t)}$ has wavelength $2\\pi/k$ and moves at speed $\\omega/k$.',
            'Waves of the same frequency add like arrows: $|Ae^{i\\phi_1} + Be^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi$.',
            'In step, waves reinforce; half a turn apart, they cancel.'
          ]
        },
        say: ['To recap.', 'e to the i omega t is an arrow turning at angular frequency omega, and its real part is the cosine oscillation.', 'A traveling wave, e to the i, k x minus omega t, has wavelength two pi over k, and moves at speed omega over k.', 'Waves of the same frequency add like arrows, and the squared length of the sum gains a cross term.', 'In step, waves reinforce. Half a turn apart, they cancel.', 'That completes complex numbers. Unit M2 turns to probability, the language in which squared sizes become predictions.']
      }
    ],
    explore: [
      {
        sim: 'm1Wave', title: 'A traveling wave',
        config: { A: 1, k: 2, omega: 3, phi: 0, L: 10 },
        intro: 'The wave is $\\Psi(x, t) = A e^{i(kx - \\omega t + \\phi)}$, with $x$ in meters and $t$ in seconds. The upper panel shows its real part (purple) and imaginary part (teal). Below, each arrow is the value of $\\Psi$ at one place. Gold dots mark the crests of the real part.',
        tasks: [
          'With $k = 2$ rad/m and $\\omega = 3$ rad/s, predict the wavelength, the period, and the speed before you read them. Then check the readouts.',
          'Double $k$ to $4$ rad/m and keep $\\omega$ fixed. Predict what happens to the wavelength and to the speed, then check.',
          'Make $\\omega$ negative, for example $-3$ rad/s. Predict which way the crests move and which way the ringed arrow turns, then watch.',
          'Change the amplitude $A$ and the phase $\\phi$. Does $|\\Psi|^2$ depend on $x$ or on $t$? Explain why a single complex wave cannot make a pattern of bright and dark places.'
        ]
      },
      {
        sim: 'phasor', title: 'Adding two turning arrows',
        config: { mode: 'sum', A1: 1, A2: 1, phi1: 0, phi2: PI / 2, w1: 1.2, w2: 1.2 },
        intro: 'Each arrow is $z_j = A_j e^{i(\\omega_j t + \\phi_j)}$, with time in seconds, and the gold arrow is their sum. The upper graph plots $|z_1 + z_2|^2$ against the angle $\\Delta\\phi$ between the arrows, and the lower graph shows the real parts over time.',
        tasks: [
          'Keep both lengths at 1 and the two frequencies equal. Predict $|z_1 + z_2|^2$ when $\\phi_2 - \\phi_1$ is $0$, $\\pi/2$, and $\\pi$. Then set $\\phi_2$ to each value and check the readout.',
          'Set $A_2 = 0.5$. Predict the largest and smallest possible values of $|z_1 + z_2|^2$, then sweep $\\phi_2$ to find them on the curve.',
          'Set $\\omega_2 = 1.4$ rad/s and keep $\\omega_1 = 1.2$ rad/s. Now the angle between the arrows changes by itself. Predict how many seconds the gold dot takes to run once along the curve, then time it.',
          'Switch to **One arrow** and raise $\\phi_1$ from $0$ to $\\pi/2$. Predict whether the purple trace of the real part shifts earlier or later in time, then look.'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading a traveling wave',
        prompt: 'A wave is $\\Psi(x, t) = 2e^{i(4x - 10t)}$, with $x$ in meters and $t$ in seconds. Find its size, wavelength, period, and speed, and follow one crest of its real part from $t = 0$ to $t = 0.3$ s.',
        steps: [
          '**Size.** The arrow has length $2$ at every place and time, so $|\\Psi| = 2$ and $|\\Psi|^2 = 4$ everywhere.',
          '**Wavelength.** The wave number is $k = 4\\ \\text{m}^{-1}$, so $\\lambda = 2\\pi/k = \\pi/2 \\approx 1.571$ m.',
          '**Period.** The angular frequency is $\\omega = 10\\ \\text{s}^{-1}$, so $T = 2\\pi/\\omega = \\pi/5 \\approx 0.628$ s.',
          '**Speed.** $v = \\omega/k = 10/4 = 2.5$ m/s, toward larger $x$, because the angle is $kx - \\omega t$.',
          '**Follow a crest.** The real part $2\\cos(4x - 10t)$ has a crest where $4x - 10t = 0$. At $t = 0$ that crest is at $x = 0$; at $t = 0.3$ s it is at $x = 10(0.3)/4 = 0.75$ m.',
          '**Check.** The crest moved $0.75$ m in $0.3$ s, which is $2.5$ m/s. Also $\\lambda/T = (\\pi/2)/(\\pi/5) = 2.5$ m/s.'
        ],
        takeaway: 'Read $k$ and $\\omega$ off the exponent: $\\lambda = 2\\pi/k$, $T = 2\\pi/\\omega$, and $v = \\omega/k$. A single complex wave has the same size everywhere.'
      },
      {
        title: 'Two waves, three ways of meeting',
        prompt: 'Two waves of the same frequency meet at one place with amplitudes $A = 3$ and $B = 1$. Find $|z_1 + z_2|^2$ when they are in step, a quarter turn apart, and half a turn apart, and find its average over all phase differences.',
        steps: [
          '**The formula.** $|z_1 + z_2|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi = 9 + 1 + 6\\cos\\Delta\\phi$.',
          '**In step, $\\Delta\\phi = 0$.** $\\cos 0 = 1$, so the result is $10 + 6 = 16 = (3 + 1)^2$.',
          '**A quarter turn apart, $\\Delta\\phi = \\pi/2$.** $\\cos(\\pi/2) = 0$, so the result is $10$: the cross term vanishes, and the intensities simply add.',
          '**Half a turn apart, $\\Delta\\phi = \\pi$.** $\\cos\\pi = -1$, so the result is $10 - 6 = 4 = (3 - 1)^2$. The waves do not cancel completely, because their sizes differ.',
          '**Average over all phase differences.** The cosine averages to zero over a full turn, so the average is $A^2 + B^2 = 10$.',
          '**Check with the arrows.** A quarter turn apart, the arrows are perpendicular, so by Pythagoras the sum has length $\\sqrt{3^2 + 1^2} = \\sqrt{10}$, whose square is $10$.'
        ],
        takeaway: 'Interference redistributes intensity: it ranges from $(A - B)^2$ to $(A + B)^2$ and averages to $A^2 + B^2$.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Wavelength', prompt: 'A wave $e^{i(kx - \\omega t)}$ has $k = 0.5\\ \\text{m}^{-1}$. What is its wavelength, in meters?', answer: 12.566, tol: 0.01, units: 'm', hints: ['$\\lambda = 2\\pi/k$.'], solution: '$\\lambda = 2\\pi/k = 2\\pi/0.5 = 4\\pi \\approx 12.57$ m. A small wave number means a long wavelength.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Period', prompt: 'The arrow $e^{i\\omega t}$ turns at $\\omega = 20\\ \\text{s}^{-1}$. What is its period, in seconds?', answer: 0.31416, tol: 0.02, units: 's', hints: ['One full turn is $2\\pi$ radians, so $T = 2\\pi/\\omega$.'], solution: '$T = 2\\pi/\\omega = 2\\pi/20 = \\pi/10 \\approx 0.314$ s. The arrow makes a little more than three turns each second.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Speed', prompt: 'A wave $e^{i(kx - \\omega t)}$ has $k = 3\\ \\text{m}^{-1}$ and $\\omega = 7.5\\ \\text{s}^{-1}$. How fast do its crests move, in meters per second?', answer: 2.5, tol: 0.01, units: 'm/s', hints: ['A crest keeps $kx - \\omega t$ constant, so it moves at $\\omega/k$.'], solution: '$v = \\omega/k = 7.5/3 = 2.5$ m/s. Check with $\\lambda/T$: $\\lambda = 2\\pi/3 \\approx 2.094$ m and $T = 2\\pi/7.5 \\approx 0.838$ s, and $2.094/0.838 \\approx 2.5$ m/s.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'In step', prompt: 'Two waves of the same frequency arrive in step, with amplitudes $3$ and $2$. What is $|z_1 + z_2|^2$?', choices: ['$5$', '$13$', '$25$', '$1$'], answer: 2, why: ['That is the length of the sum, $3 + 2$. The question asks for its square.', 'That is $A^2 + B^2$, the value with no interference, as for waves a quarter turn apart.', 'In step, $\\cos 0 = 1$, so $9 + 4 + 12 = 25 = (3 + 2)^2$.', 'That is $(3 - 2)^2$, the value for waves half a turn apart.'], hints: ['In step means $\\Delta\\phi = 0$, so the cosine is $1$.'], solution: '$A^2 + B^2 + 2AB\\cos 0 = 9 + 4 + 12 = 25$, which is $(3 + 2)^2$: arrows pointing the same way add their lengths.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Interference', prompt: 'Two waves of the same frequency meet with amplitudes $4$ and $3$ and a phase difference of $\\pi/3$. Find $|z_1 + z_2|^2$.', answer: 37, tolAbs: 1e-6, hints: ['Use $A^2 + B^2 + 2AB\\cos\\Delta\\phi$.', '$\\cos(\\pi/3) = \\tfrac12$.'], solution: '$|z_1 + z_2|^2 = 16 + 9 + 2(4)(3)\\cos(\\pi/3) = 25 + 24 \\cdot \\tfrac12 = 37$. That lies between $(4 - 3)^2 = 1$ and $(4 + 3)^2 = 49$, above the no-interference value $25$ because the cross term is positive.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Finding the phase', prompt: 'Two waves of amplitude $1$ and the same frequency combine to $|z_1 + z_2|^2 = 3$. What is the smallest phase difference $\\Delta\\phi \\ge 0$ that does this, in radians?', answer: 1.0472, tol: 0.005, units: 'rad', hints: ['With $A = B = 1$, the formula is $2 + 2\\cos\\Delta\\phi$.', 'Solve $2 + 2\\cos\\Delta\\phi = 3$ for $\\cos\\Delta\\phi$.'], solution: '$2 + 2\\cos\\Delta\\phi = 3$ gives $\\cos\\Delta\\phi = \\tfrac12$, so the smallest non-negative solution is $\\Delta\\phi = \\pi/3 \\approx 1.047$ rad, a sixth of a turn. Check: $2 + 2 \\cdot \\tfrac12 = 3$.' },
      { id: 'p7', level: 2, type: 'multi', tag: 'What sets the speed', prompt: 'Which changes make the crests of $e^{i(kx - \\omega t)}$ move faster? Select all that apply.', choices: ['Doubling $\\omega$', 'Doubling $k$', 'Halving $k$', 'Doubling both $k$ and $\\omega$', 'Reversing the sign of $\\omega$'], answer: [0, 2], hints: ['The speed is $v = \\omega/k$. Check each change in that ratio.'], solution: 'The speed is $\\omega/k$. Doubling $\\omega$ doubles it, and halving $k$ doubles it too. Doubling $k$ halves the speed. Doubling both leaves the ratio unchanged. Reversing the sign of $\\omega$ keeps the size of the speed but sends the wave the other way.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'From the extremes', prompt: 'Two waves of the same frequency have amplitudes $1$ and $B$, with $0 < B < 1$. Over all phase differences, the largest value of $|z_1 + z_2|^2$ is $9$ times the smallest. Find $B$.', answer: 0.5, tolAbs: 1e-6, hints: ['The largest value is $(1 + B)^2$ and the smallest is $(1 - B)^2$.', 'Take square roots: $(1 + B)/(1 - B) = 3$.'], solution: 'The extremes are $(1 + B)^2$ in step and $(1 - B)^2$ half a turn apart. Their ratio is $9$, so $\\dfrac{1 + B}{1 - B} = 3$ (both are positive). Then $1 + B = 3 - 3B$, so $4B = 2$ and $B = \\tfrac12$. Check: $(1.5)^2 = 2.25$ and $(0.5)^2 = 0.25$, a ratio of $9$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Two waves in opposite directions', prompt: 'Add a wave moving to the right, $e^{i(kx - \\omega t)}$, and one moving to the left, $e^{i(-kx - \\omega t)}$. Show that the sum is $2\\cos(kx)\\,e^{-i\\omega t}$. Where is the squared size of the sum zero, and does that pattern move?', hints: ['Factor $e^{-i\\omega t}$ out of both terms.', 'What remains is $e^{ikx} + e^{-ikx}$; use the cosine formula from Lesson M1.3.'], solution: 'Both terms contain $e^{-i\\omega t}$, so the sum is $e^{-i\\omega t}\\big(e^{ikx} + e^{-ikx}\\big) = e^{-i\\omega t} \\cdot 2\\cos(kx)$, using $e^{iu} + e^{-iu} = 2\\cos u$. Its squared size is $|2\\cos kx|^2\\,|e^{-i\\omega t}|^2 = 4\\cos^2(kx)$, because $|e^{-i\\omega t}| = 1$. This is zero where $\\cos(kx) = 0$, that is at $kx = \\tfrac\\pi2 + n\\pi$, or $x = \\dfrac{(2n + 1)\\pi}{2k}$ for whole numbers $n$: points half a wavelength apart. The squared size does not depend on $t$ at all, so the pattern stands still. This is a **standing wave**: at each place the arrow still turns, but its length, $2|\\cos kx|$, never changes. Standing waves return in Lesson M4.4 and in the energy states of Part III.' }
    ],
    keyIdeas: [
      '$e^{i\\omega t}$ is an arrow turning counterclockwise at $\\omega$ radians per second, with period $T = 2\\pi/\\omega$. Its real part is $\\cos\\omega t$ and its imaginary part is $\\sin\\omega t$.',
      'The real part of $Ae^{i(\\omega t + \\phi)}$ is $A\\cos(\\omega t + \\phi)$: the length of the arrow is the amplitude, and its starting angle is the phase.',
      'A traveling wave $e^{i(kx - \\omega t)}$ gives each place its own turning arrow. It has wavelength $\\lambda = 2\\pi/k$, period $T = 2\\pi/\\omega$, and speed $v = \\omega/k = \\lambda/T$.',
      'Waves of the same frequency add like arrows: $|Ae^{i\\phi_1} + Be^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi$. The cross term is interference.',
      'In step, the intensity is $(A + B)^2$; half a turn apart, it is $(A - B)^2$, and equal waves cancel. A single complex wave has the same size everywhere, so patterns need two or more waves.'
    ],
    equations: [
      { label: 'A turning arrow', tex: 'e^{i\\omega t} = \\cos\\omega t + i\\sin\\omega t, \\qquad T = \\frac{2\\pi}{\\omega}' },
      { label: 'A traveling wave', tex: 'e^{i(kx - \\omega t)}, \\qquad \\lambda = \\frac{2\\pi}{k}, \\qquad v = \\frac{\\omega}{k}' },
      { label: 'Two waves', tex: '|Ae^{i\\phi_1} + Be^{i\\phi_2}|^2 = A^2 + B^2 + 2AB\\cos\\Delta\\phi' }
    ],
    terms: [
      { term: 'Angular frequency', def: '$\\omega$, the angle in radians that the arrow of an oscillation turns per second; $\\omega = 2\\pi/T$.' },
      { term: 'Period', def: 'The time $T = 2\\pi/\\omega$ for one full turn of the arrow, which is one full oscillation.' },
      { term: 'Wave number', def: '$k = 2\\pi/\\lambda$, the angle by which the arrows of a wave advance per unit length.' },
      { term: 'Phase', def: 'The angle of the arrow that represents an oscillation. In $A\\cos(\\omega t + \\phi)$, the starting angle $\\phi$.' },
      { term: 'Intensity', def: 'The squared size $|z|^2$ of a wave. For two waves of the same frequency it is $A^2 + B^2 + 2AB\\cos\\Delta\\phi$.' },
      { term: 'Interference', def: 'The cross term $2AB\\cos\\Delta\\phi$ that appears when waves are added before squaring. It raises or lowers the intensity.' }
    ],
    further: [
      'Lesson P.2 uses these arrows to explain the two-slit pattern of light, and Lesson 1.1 shows single electrons building up the same kind of pattern.',
      'Lesson 1.2 turns the squared size of a complex wave into a probability.'
    ]
  });

  // ---- end of the M1 lessons ----
})();
