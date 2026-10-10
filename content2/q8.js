/* Part III · Unit 8 · What it means (edition 2), lessons 8.1 to 8.6.
   8.1 Entanglement                 8.2 The EPR argument            8.3 Bell's theorem
   8.4 Testing Bell                 8.5 Measurement and decoherence 8.6 Quantum information
   Canvas scenes are adapted from the edition-1 Unit 8 file (content/u8.js), re-paced for edition 2.
   Bloch-sphere and angle helpers come from QM.u8 (src/sims/u8.js), resolved at draw time.
   New simulations for this unit live in src/sims2/q8.js (names prefixed q8). */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, D2R = PI / 180;

  // ---------- shared helpers ----------
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const easeIO = t => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const ramp = (s, k, delay, dur) => (s.cue < k ? 0 : easeIO((since(s, k) - (delay || 0)) / (dur || 1)));
  const minus = str => String(str).replace(/-/g, '−');
  // amplitude grid for two spins: cells sized by |c|, colored by sign (purple +, teal −); rows for A, columns for B
  function ampGrid(g, x0, y0, cell, cm, a, labels) {
    const c = g.c, gap = 14;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = x0 + j * (cell + gap), y = y0 + i * (cell + gap), v = cm[i][j];
      g.rect(x, y, cell, cell, { color: c.axis, width: 1.5, alpha: a });
      const side = cell * 0.82 * Math.min(1, Math.abs(v));
      if (side > 1) g.rect(x + (cell - side) / 2, y + (cell - side) / 2 - 10, side, side, { fill: v >= 0 ? c.purple : c.teal, alpha: 0.9 * a });
      g.text((v < -0.005 ? '−' : '') + Math.abs(v).toFixed(2), x + cell / 2, y + cell - 14, { font: 'mono', size: 18, color: c.fg, align: 'center', alpha: a });
    }
    if (labels !== false) {
      ['↑', '↓'].forEach((t, k) => {
        g.text(t, x0 + k * (cell + gap) + cell / 2, y0 - 22, { font: 'heading', size: 26, color: c.fg2, align: 'center', alpha: a });
        g.text(t, x0 - 26, y0 + k * (cell + gap) + cell / 2, { font: 'heading', size: 26, color: c.fg2, align: 'center', alpha: a });
      });
      g.text('B', x0 + cell + gap / 2, y0 - 58, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
      g.text('A', x0 - 60, y0 + cell + gap / 2, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a });
    }
  }
  // a measuring device: a circle with its axis, angle measured from vertical (z) toward +x
  function analyzer(g, x, y, r, ang, label, a) {
    const c = g.c;
    g.circle(x, y, r, { color: c.axis, width: 2, alpha: a });
    g.arrow(x - Math.sin(ang) * r * 0.78, y + Math.cos(ang) * r * 0.78, x + Math.sin(ang) * r * 0.9, y - Math.cos(ang) * r * 0.9, { color: c.fg, width: 3, head: 13, alpha: a });
    if (label) g.text(label, x, y - r - 22, { font: 'heading', size: 24, color: c.fg, align: 'center', alpha: a });
  }
  // an arc of radius r about (x, y) from angle a0 to a1, angles from vertical, clockwise toward +x
  function arcV(g, x, y, r, a0, a1, col, o) {
    o = o || {};
    if (Math.abs(a1 - a0) < 1e-3) return;
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.strokeStyle = col; ctx.lineWidth = o.width || 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r, a0 - PI / 2, a1 - PI / 2, a1 < a0); ctx.stroke(); ctx.restore();
  }

  // =====================================================================================
  // 8.1  Entanglement
  // =====================================================================================
  const PROD = [[0.48, -0.64], [0.36, -0.48]], SING = [[0, Math.SQRT1_2], [-Math.SQRT1_2, 0]];

  QM.lesson({
    id: 'q8l1',
    title: 'Entanglement',
    hook: 'Some two-particle states cannot be written as one state per particle, and their correlations live in the pair alone.',
    objectives: [
      'Write any state of two spins with four amplitudes, and decide whether it is a product state or entangled using $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow}$.',
      'Show that the singlet gives opposite results along any shared axis, and compute its joint probabilities and its correlation $E = -\\cos\\theta$ for detectors at an angle $\\theta$.',
      'Show that each half of the singlet is a fair coin on its own, and explain why entanglement cannot carry a message.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.1', title: 'Entanglement', sub: 'Two particles, one state, and correlations that neither particle carries alone' },
        say: ['Welcome to Unit 8, the last unit of the course.', 'Its question is what quantum mechanics means. We begin with a feature of two particles that classical physics never has, called entanglement.', 'Everything we need is already in hand.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two spins: four basis states and four amplitudes', 'Product states, and a test that spots them', 'The singlet: opposite results along every axis', 'Joint probabilities and the correlation $E = -\\cos\\theta$', 'Why entanglement cannot carry a message'] },
        say: ['Here is the plan.', 'First, how to write the state of two spins.', 'Then the states in which each spin has its own state, and a test that spots them.', 'Next, the singlet, whose spins disagree along every axis.', 'Then its probabilities for any two detectors, summed up in one number, the correlation.', 'Finally, a proof that none of this can send a message.'],
        hold: 1
      },
      {
        section: 'Two spins',
        show: {
          type: 'eq', title: 'Recall: one state for the pair',
          lines: [
            { tex: '\\ket{\\uparrow\\downarrow} = \\ket{\\uparrow}_A\\ket{\\downarrow}_B', note: 'particle A up along $z$, particle B down', at: 1 },
            { tex: '\\ket{\\Psi} = c_{\\uparrow\\uparrow}\\ket{\\uparrow\\uparrow} + c_{\\uparrow\\downarrow}\\ket{\\uparrow\\downarrow} + c_{\\downarrow\\uparrow}\\ket{\\downarrow\\uparrow} + c_{\\downarrow\\downarrow}\\ket{\\downarrow\\downarrow}', box: true, note: 'four complex amplitudes', at: 2 },
            { tex: 'P(A\\ \\text{up},\\ B\\ \\text{down}) = |c_{\\uparrow\\downarrow}|^2', note: 'the Born rule, one basis state at a time', at: 3 },
            { tex: '|c_{\\uparrow\\uparrow}|^2 + |c_{\\uparrow\\downarrow}|^2 + |c_{\\downarrow\\uparrow}|^2 + |c_{\\downarrow\\downarrow}|^2 = 1', note: 'normalization', at: 4 }
          ]
        },
        say: ['Recall from Lesson 5.1 that two particles share one state, with an amplitude for every joint possibility. Two spins have four possibilities.', 'Call the particles A and B. The basis state up down means A is up along z and B is down.', 'A general state of the pair adds the four basis states, each with a complex amplitude, c.', 'The probability of a joint result is the squared size of its amplitude.', 'And the four probabilities add to one.']
      },
      {
        show: {
          type: 'eq', title: 'When each spin has a state of its own',
          lines: [
            { tex: '\\big(a_\\uparrow\\ket{\\uparrow} + a_\\downarrow\\ket{\\downarrow}\\big)_A\\,\\big(b_\\uparrow\\ket{\\uparrow} + b_\\downarrow\\ket{\\downarrow}\\big)_B', note: 'A in one state, B in another', at: 0 },
            { tex: '= a_\\uparrow b_\\uparrow\\ket{\\uparrow\\uparrow} + a_\\uparrow b_\\downarrow\\ket{\\uparrow\\downarrow} + a_\\downarrow b_\\uparrow\\ket{\\downarrow\\uparrow} + a_\\downarrow b_\\downarrow\\ket{\\downarrow\\downarrow}', note: 'expand: every term times every term', at: 1 },
            { tex: 'c_{ij} = a_i\\,b_j', note: 'each amplitude: a factor from A times a factor from B', at: 2, box: true }
          ]
        },
        say: ['Suppose A has a state of its own, with amplitudes a sub up and a sub down, and B has its own, with amplitudes b sub up and b sub down. The pair is in their product.', 'Expand the product as you would two brackets in algebra, every term times every term. That gives four terms.', 'So each amplitude of the pair is a factor from A times a factor from B. Such a state is called a product state.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'A product state is a multiplication table',
          draw(g, s) {
            const c = g.c, x0 = 250, y0 = 250, cell = 150;
            ampGrid(g, x0, y0, cell, PROD, g.alpha(s, 0, 0.6));
            const af = g.alpha(s, 1);
            if (af > 0.01) {
              ['0.80', '0.60'].forEach((t, k) => g.text(t, x0 - 118, y0 + k * (cell + 14) + cell / 2, { font: 'mono', size: 19, color: c.gold, align: 'center', alpha: af }));
              ['0.60', '−0.80'].forEach((t, k) => g.text(t, x0 + k * (cell + 14) + cell / 2, y0 - 92, { font: 'mono', size: 19, color: c.gold, align: 'center', alpha: af }));
              g.md('fac', 'entry = row factor × column factor', x0 + cell + 7, y0 + 2 * cell + 60, { size: 21, color: c.gold, alpha: af });
            }
            const a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.tex('d1', 'c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow}', 920, 245, { size: 32, alpha: a2 });
            g.tex('d2', '= (0.48)(-0.48) - (-0.64)(0.36)', 920, 315, { size: 28, color: c.fg2, alpha: a2 });
            g.tex('d3', '= -0.2304 + 0.2304 = 0', 920, 380, { size: 28, color: c.gold, alpha: a2 });
            g.tex('d4', '(a_\\uparrow b_\\uparrow)(a_\\downarrow b_\\downarrow) - (a_\\uparrow b_\\downarrow)(a_\\downarrow b_\\uparrow) = 0', 920, 465, { size: 24, color: c.fg2, alpha: a2 });
            g.md('d5', 'the **determinant** of the grid (Lesson M3.5)', 920, 545, { size: 22, color: c.fg2, alpha: a3 });
            g.md('d6', 'zero determinant $\\iff$ product state', 920, 600, { size: 26, color: c.gold, alpha: a3 });
          }
        },
        say: ['Picture the four amplitudes as a two by two grid: a row for each result of A, a column for each result of B. Each square shows an amplitude’s size, and its color shows the sign.', 'This grid is a product state. Each entry is its row factor times its column factor, in gold: a multiplication table.', 'Multiply the two diagonal entries, and subtract the product of the other two. For a multiplication table this is always zero, since both products contain the same four factors.', 'Recall from Lesson M3.5 that this is the determinant of the grid. Conversely, a zero determinant means proportional rows, and then the grid factors.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Most grids are not multiplication tables',
          draw(g, s) {
            const c = g.c, x0 = 250, y0 = 250, cell = 150;
            const m = s.cue >= 0 ? easeIO((s.T - 0.4) / 1.8) : 0;
            const cm = [[0, 0], [0, 0]];
            let nrm = 0;
            for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { cm[i][j] = (1 - m) * PROD[i][j] + m * SING[i][j]; nrm += cm[i][j] * cm[i][j]; }
            nrm = Math.sqrt(nrm);
            for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cm[i][j] /= nrm;
            ampGrid(g, x0, y0, cell, cm, 1);
            g.tex('ket', '\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)', x0 + cell + 7, y0 + 2 * cell + 66, { size: 28, color: c.fg, alpha: clamp01((s.T - 2.2) / 0.6) });
            const a1 = g.alpha(s, 1), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            g.tex('e1', 'c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow}', 920, 245, { size: 32, alpha: a1 });
            g.tex('e2', '= (0)(0) - \\big(\\tfrac{1}{\\sqrt2}\\big)\\big(-\\tfrac{1}{\\sqrt2}\\big) = \\tfrac12', 920, 320, { size: 28, color: c.coral, alpha: a1 });
            g.text('entangled', 920, 410, { font: 'heading', size: 34, color: c.coral, align: 'center', alpha: a2 });
            g.md('nofac', 'No row and column factors can produce this grid.', 920, 470, { size: 23, color: c.fg2, width: 440, alpha: a2 });
            g.md('pair', 'Neither particle has a state of its own. Only the pair does.', 920, 570, { size: 25, color: c.fg, width: 440, alpha: a3 });
          }
        },
        say: ['Now change the grid to this one, with amplitudes only off the diagonal, and with opposite signs.', 'The diagonal product is zero, and the other product is minus one half. So the determinant is one half, not zero.', 'No choice of a state for A and a state for B can produce this grid. A state of two particles that is not a product state is called entangled.', 'In words: in an entangled state, neither particle has a state of its own. Only the pair has a state.'],
        hold: 1.2,
        ask: { q: 'Is the state $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\uparrow} + \\ket{\\downarrow\\downarrow}\\big)$ a product state or entangled?', choices: ['A product state, because both spins always agree', 'Entangled, because $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = \\tfrac12$', 'The product of $\\ket{\\uparrow}$ for A and $\\ket{\\downarrow}$ for B', 'Neither: it is not normalized'], answer: 1, explain: 'The grid has $\\tfrac{1}{\\sqrt2}$ on the diagonal and zeros elsewhere, so the determinant is $\\tfrac12 - 0 \\ne 0$: entangled. It is normalized, since $\\tfrac12 + \\tfrac12 = 1$. The spins always agree along $z$, yet neither one has a state of its own.' }
      },
      {
        section: 'The singlet',
        show: {
          type: 'eq', title: 'Recall: the singlet',
          lines: [
            { tex: '\\ket{S} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)', box: true, note: 'total spin zero (Lesson 4.14)', at: 0 },
            { tex: 'P(\\uparrow\\downarrow) = P(\\downarrow\\uparrow) = \\tfrac12, \\qquad P(\\uparrow\\uparrow) = P(\\downarrow\\downarrow) = 0', note: 'along $z$: always opposite', at: 1 },
            { tex: 'P_A(\\uparrow) = P(\\uparrow\\uparrow) + P(\\uparrow\\downarrow) = 0 + \\tfrac12 = \\tfrac12', note: 'A alone: add over B’s results', at: 2 }
          ]
        },
        say: ['That grid is the singlet: up down minus down up, over root two. Recall from Lesson 4.14 that it is the state of two spins with total spin zero.', 'Measured along z, up down and down up each have probability one half, and the other two have zero. The two results are always opposite.', 'Yet each spin alone is a coin flip. The chance that A is up adds over B’s two results: zero plus one half.']
      },
      {
        show: {
          type: 'eq', title: 'The singlet along $x$', size: 'sm',
          lines: [
            { tex: '\\ket{\\uparrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_x} + \\ket{\\downarrow_x}\\big), \\qquad \\ket{\\downarrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_x} - \\ket{\\downarrow_x}\\big)', note: 'Lesson 4.12', at: 1 },
            { tex: '\\ket{\\uparrow\\downarrow} = \\tfrac12\\big(\\ket{\\uparrow_x\\uparrow_x} - \\ket{\\uparrow_x\\downarrow_x} + \\ket{\\downarrow_x\\uparrow_x} - \\ket{\\downarrow_x\\downarrow_x}\\big)', note: 'expand', at: 2 },
            { tex: '\\ket{\\downarrow\\uparrow} = \\tfrac12\\big(\\ket{\\uparrow_x\\uparrow_x} + \\ket{\\uparrow_x\\downarrow_x} - \\ket{\\downarrow_x\\uparrow_x} - \\ket{\\downarrow_x\\downarrow_x}\\big)', note: 'expand', at: 3 },
            { tex: '\\ket{S} = -\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_x\\downarrow_x} - \\ket{\\downarrow_x\\uparrow_x}\\big)', note: 'subtract: the same form, times $-1$', at: 4, box: true },
            { tex: '\\text{the same holds along every axis}', note: 'proved in a challenge problem', at: 5, color: 'gold' }
          ]
        },
        say: ['What if both spins are measured along x instead? Rewrite the singlet in the x basis.', 'Recall from Lesson 4.12 how up and down along z are built from up and down along x.', 'Substitute into up down and expand: four terms, with the signs shown.', 'Do the same for down up. The same four terms appear, with two signs changed.', 'Subtract and divide by root two. The up up and down down terms cancel, leaving the singlet’s own form along x, times minus one, a sign that changes no probability.', 'The same holds along every axis, as a challenge problem shows. Along any shared axis, the results are always opposite.'],
        hold: 1.2
      },
      {
        section: 'Two detectors',
        show: {
          type: 'canvas', title: 'Two detectors, one source',
          setup(g) { const r = QM.u.rng(31); g.state.u = []; for (let k = 0; k < 600; k++) g.state.u.push([r(), r()]); },
          draw(g, s) {
            const c = g.c, st = g.state, xA = 240, xB = 1040, xS = 640, y = 252, rad = 58;
            const DT = 0.42, FLY = 0.85, t0 = 0.3;
            const turn = s.cue >= 1 ? s.cues[1] : Infinity;
            const bobAng = t => (t < turn ? 0 : (PI / 2) * g.ease((t - turn) / 0.8));
            g.line(xA + rad, y, xB - rad, y, { color: c.grid, width: 2 });
            g.dot(xS, y, { r: 10, color: c.fg2 });
            g.text('singlet source', xS, y + 36, { size: 19, color: c.fg2, align: 'center' });
            analyzer(g, xA, y, rad, 0, 'Alice', 1);
            analyzer(g, xB, y, rad, bobAng(s.T), 'Bob', 1);
            const rec = [];
            const nEmit = Math.max(0, Math.floor((s.T - t0) / DT) + 1);
            for (let k = 0; k < nEmit; k++) {
              const te = t0 + k * DT, ta = te + FLY, u = st.u[k % st.u.length];
              if (s.T >= ta) {
                const th = bobAng(ta), A = u[0] < 0.5 ? 1 : -1, B = u[1] < Math.pow(Math.sin(th / 2), 2) ? A : -A;
                rec.push({ A: A, B: B, t: ta });
              } else {
                const f = (s.T - te) / FLY;
                g.dot(g.lerp(xS, xA + rad, f), y, { r: 6, color: c.sky });
                g.dot(g.lerp(xS, xB - rad, f), y, { r: 6, color: c.sky });
              }
            }
            const last = rec[rec.length - 1];
            if (last && s.T - last.t < 0.5) {
              const al = 1 - (s.T - last.t) / 0.5;
              g.text(last.A > 0 ? '+' : '−', xA - rad - 34, y + 2, { font: 'heading', size: 52, color: last.A > 0 ? c.purple : c.teal, align: 'center', alpha: al });
              g.text(last.B > 0 ? '+' : '−', xB + rad + 34, y + 2, { font: 'heading', size: 52, color: last.B > 0 ? c.purple : c.teal, align: 'center', alpha: al });
            }
            const nS = 22, sq = 22, step = 28, x0 = xS - nS * step / 2, ya = 446, yb = 500;
            const win = rec.slice(-nS);
            const dimB = s.cue >= 2 ? 0.25 : 1;
            g.text('Alice', x0 - 18, ya + sq / 2, { font: 'heading', size: 21, color: c.fg2, align: 'right' });
            g.text('Bob', x0 - 18, yb + sq / 2, { font: 'heading', size: 21, color: c.fg2, align: 'right', alpha: dimB });
            for (let i = 0; i < nS; i++) {
              const o = win[win.length - nS + i];
              const x = x0 + i * step;
              if (!o) { g.rect(x, ya, sq, sq, { fill: c.grid }); g.rect(x, yb, sq, sq, { fill: c.grid, alpha: dimB }); continue; }
              g.rect(x, ya, sq, sq, { fill: o.A > 0 ? c.purple : c.teal });
              g.rect(x, yb, sq, sq, { fill: o.B > 0 ? c.purple : c.teal, alpha: dimB });
            }
            g.text('■ +1', x0 + nS * step + 12, ya + sq / 2, { font: 'mono', size: 16, color: c.purple });
            g.text('■ −1', x0 + nS * step + 12, yb + sq / 2, { font: 'mono', size: 16, color: c.teal });
            const opp = win.filter(o => o.A !== o.B).length, ap = rec.filter(o => o.A > 0).length;
            if (s.cue < 2) g.md('cnt', 'opposite results in the last ' + win.length + ' pairs: **' + opp + '**', xS, 590, { size: 24, color: c.fg, alpha: win.length ? 1 : 0 });
            else g.md('cnt', 'Alice alone: $+1$ in **' + ap + '** of ' + rec.length + ' pairs so far', xS, 590, { size: 24, color: c.fg });
          }
        },
        say: ['Watch the singlet in action. A source sends one particle to Alice and its partner to Bob. Both measure along the same axis, and every time Alice gets up, Bob gets down.', 'Now Bob turns his detector by ninety degrees. His results no longer track Alice’s at all.', 'And look at Alice’s record by itself. Up and down come out about half the time each, like a fair coin, whatever axis she chooses.']
      },
      {
        show: {
          type: 'eq', title: 'Detectors at an angle $\\theta$', size: 'sm',
          lines: [
            { tex: '\\ket{\\uparrow_b} = \\cos\\tfrac{\\theta}{2}\\ket{\\uparrow} + \\sin\\tfrac{\\theta}{2}\\ket{\\downarrow}, \\qquad \\ket{\\downarrow_b} = -\\sin\\tfrac{\\theta}{2}\\ket{\\uparrow} + \\cos\\tfrac{\\theta}{2}\\ket{\\downarrow}', note: 'Bob’s axis $b$, at angle $\\theta$ from $z$ (Lesson 4.12)', at: 1 },
            { tex: '\\big\\langle \\uparrow\\,\\uparrow_b \\big| S \\big\\rangle = \\tfrac{1}{\\sqrt2}\\Big(\\braket{\\uparrow}{\\uparrow}\\braket{\\uparrow_b}{\\downarrow} - \\braket{\\uparrow}{\\downarrow}\\braket{\\uparrow_b}{\\uparrow}\\Big)', note: 'each bra meets its own particle', at: 2 },
            { tex: '= \\tfrac{1}{\\sqrt2}\\Big(1\\cdot\\sin\\tfrac{\\theta}{2} - 0\\cdot\\cos\\tfrac{\\theta}{2}\\Big) = \\tfrac{1}{\\sqrt2}\\sin\\tfrac{\\theta}{2}', at: 3 },
            { tex: 'P(\\uparrow, \\uparrow_b) = \\tfrac12\\sin^2\\tfrac{\\theta}{2}', box: true, note: 'square the amplitude', at: 4 }
          ]
        },
        say: ['Now let the detectors differ. The singlet looks the same along every axis, so only the angle between them can matter. Put Alice’s axis along z and Bob’s axis, b, at an angle theta from it.', 'Bob’s up state along b comes from Lesson 4.12, with half angles, and his down state is the one orthogonal to it.','The amplitude for Alice up and Bob up is the overlap of the singlet with that pair of states. Each bra meets its own particle.', 'Up with up gives one, up with down gives zero, and Bob’s up state overlaps down by sine of theta over two.', 'Squaring, both get up with probability one half, sine squared of theta over two.']
      },
      {
        show: {
          type: 'canvas', title: 'All four outcomes at any angle',
          draw(g, s) {
            const c = g.c, cx = 270, cy = 400, R = 130;
            // the angle: 60 degrees, then one full sweep during cue 3, down to 0 first and then up to 180, in the order narrated
            let th = 60 * D2R;
            const t3 = since(s, 3);
            if (t3 > 0) { const ph = Math.acos(1 / 3) - Math.min(TAU, 0.75 * t3); th = (90 - 90 * Math.cos(ph)) * D2R; }
            g.circle(cx, cy, R, { color: c.axis, width: 1.5 });
            arcV(g, cx, cy, 52, 0, th, c.gold, { width: 3 });
            g.arrow(cx, cy, cx, cy - R - 22, { color: c.fg, width: 3.5, head: 15 });
            g.arrow(cx, cy, cx + (R + 22) * Math.sin(th), cy - (R + 22) * Math.cos(th), { color: c.sky, width: 3.5, head: 15 });
            // each label sits beside its own arrow tip (Alice's to the left, Bob's to the right), so they never collide during the sweep
            g.text('Alice: z', cx - 14, cy - R - 22, { font: 'heading', size: 21, color: c.fg, align: 'right' });
            g.text('Bob: b', cx + (R + 22) * Math.sin(th) + 14, cy - (R + 22) * Math.cos(th), { font: 'heading', size: 21, color: c.sky });
            g.text('θ = ' + Math.round(th / D2R) + '°', cx, cy + R + 70, { font: 'mono', size: 22, color: c.gold, align: 'center' });
            const F = g.frame(640, 205, 520, 300, [0, 4], [0, 0.55]);
            g.grid(F, { yticks: [0, 0.25, 0.5], xticks: false });
            const pS = 0.5 * Math.pow(Math.sin(th / 2), 2), pO = 0.5 * Math.pow(Math.cos(th / 2), 2);
            const bars = [[pS, 'Alice ↑ Bob ↑', c.purple, 1], [pS, 'Alice ↓ Bob ↓', c.purple, 1], [pO, 'Alice ↑ Bob ↓', c.teal, 2], [pO, 'Alice ↓ Bob ↑', c.teal, 2]];
            bars.forEach(([p, lab, col, k], i) => {
              const a = g.alpha(s, k, 0.6), x = F.X(i + 0.5);
              g.rect(x - 46, F.Y(p), 92, F.Y(0) - F.Y(p), { fill: col, alpha: 0.9 * a });
              g.text(p.toFixed(3), x, F.Y(p) - 16, { font: 'mono', size: 17, color: c.fg, align: 'center', alpha: a });
              g.text(lab.slice(0, 7), x, F.Y(0) + 22, { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: a });
              g.text(lab.slice(8), x, F.Y(0) + 44, { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: a });
            });
            g.tex('fs', '\\tfrac12\\sin^2\\tfrac{\\theta}{2}', F.X(1), F.y - 28, { size: 26, color: c.purple, alpha: g.alpha(s, 1) });
            g.tex('fo', '\\tfrac12\\cos^2\\tfrac{\\theta}{2}', F.X(3), F.y - 28, { size: 26, color: c.teal, alpha: g.alpha(s, 2) });
            g.text('all four together: ' + (2 * pS + 2 * pO).toFixed(2), F.x + F.w / 2, 590, { font: 'mono', size: 20, color: c.fg, align: 'center', alpha: g.alpha(s, 3) });
            g.md('bob', 'Bob up, either way for Alice: $\\tfrac12\\sin^2\\tfrac{\\theta}{2} + \\tfrac12\\cos^2\\tfrac{\\theta}{2} = \\tfrac12$', F.x + F.w / 2, 635, { size: 23, color: c.gold, alpha: g.alpha(s, 4) });
          }
        },
        say: ['The other three amplitudes work the same way. Here are all four probabilities as bars, for the angle on the left.', 'Both up and both down, the two ways to get the same result, in purple, each have one half sine squared of theta over two.', 'The two ways to get opposite results, in teal, each have one half cosine squared.', 'Now sweep the angle. At zero only opposite results occur, at one hundred eighty only the same, and the four bars always add to one.', 'And Bob alone: adding over Alice’s results, his chance of up is one half at every angle.'],
        hold: 1
      },
      {
        section: 'The correlation',
        show: {
          type: 'eq', title: 'One number for the pattern: the correlation',
          lines: [
            { tex: 'E = \\sum (\\text{Alice’s result} \\times \\text{Bob’s result}) \\times (\\text{probability})', note: 'results $\\pm 1$; an average, as in Lesson M2.1', at: 1 },
            { tex: 'E = (+1)\\,P(\\text{same}) + (-1)\\,P(\\text{opposite})', at: 2 },
            { tex: 'E = \\sin^2\\tfrac{\\theta}{2} - \\cos^2\\tfrac{\\theta}{2}', note: 'from the four probabilities', at: 3 },
            { tex: 'E(\\theta) = -\\cos\\theta', box: true, note: 'double angle: $\\cos^2 u - \\sin^2 u = \\cos 2u$', at: 4 }
          ]
        },
        say: ['One number sums up the pattern.', 'Score each result as plus one for up and minus one for down, and multiply Alice’s score by Bob’s. The average of this product, each value times its probability as in Lesson M2.1, is the correlation, E.', 'The product is plus one when the results agree, and minus one when they disagree.', 'So E is the probability of the same result minus the probability of opposite results.', 'By the double-angle identity, that is minus cosine theta.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Measuring the correlation, one pair at a time',
          setup(g) {
            const angles = [0, 30, 60, 90, 120, 150, 180], r = QM.u.rng(77), NMAX = 2400;
            g.state.angles = angles;
            g.state.cum = angles.map(th => { const ps = Math.pow(Math.sin(th * D2R / 2), 2), arr = new Int32Array(NMAX + 1); for (let i = 1; i <= NMAX; i++) arr[i] = arr[i - 1] + (r() < ps ? 1 : -1); return arr; });
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const F = g.frame(230, 176, 800, 390, [0, 180], [-1.15, 1.15]);
            g.grid(F, { yticks: [-1, -0.5, 0, 0.5, 1], xticks: [0, 30, 60, 90, 120, 150, 180], fmtX: v => v + '°' });
            g.text('angle between the detectors, θ', F.x + F.w / 2, F.y + F.h + 50, { size: 19, color: c.fg2, align: 'center' });
            g.tex('ylab', 'E', F.x - 54, F.y + F.h / 2, { size: 28, color: c.fg2 });
            const n = Math.max(1, Math.min(2400, Math.floor(3 * Math.pow(Math.max(0, s.T - 0.3), 2.4))));
            const ac = g.alpha(s, 1, 0.8);
            if (ac > 0) { g.fn(F, th => -Math.cos(th * D2R), { color: c.purple, width: 3, alpha: ac }); g.tex('cosl', '-\\cos\\theta', F.X(128), F.Y(-Math.cos(128 * D2R)) - 34, { size: 28, color: c.purple, alpha: ac }); }
            st.angles.forEach((th, i) => {
              const E = st.cum[i][n] / n, e = Math.sqrt(Math.max(1 - E * E, 1 / n) / n);
              g.line(F.X(th), F.Y(Math.max(-1.15, E - e)), F.X(th), F.Y(Math.min(1.15, E + e)), { color: c.gold, width: 2 });
              g.dot(F.X(th), F.Y(E), { r: 7, color: c.gold });
            });
            g.text(n + ' pairs at each angle', F.x + F.w, F.y - 22, { font: 'mono', size: 18, color: c.gold, align: 'right' });
            const a2 = g.alpha(s, 2);
            [[4, -0.7, 'always opposite', 'w'], [95, -0.22, 'unrelated on average', 'w'], [176, 0.64, 'always the same', 'e']].forEach(([th, E, lab, an], i) => {
              g.md('lab' + i, lab, F.X(th), F.Y(E), { size: 20, color: c.fg, anchor: an, alpha: a2 });
            });
          }
        },
        say: ['Here is that correlation being measured. At each angle, pairs arrive one at a time, and the running average of Alice’s result times Bob’s settles down as the counts grow.', 'With thousands of pairs, the gold points sit on the purple curve, minus cosine theta.', 'In words: at zero degrees E is minus one, always opposite. At ninety degrees it is zero, unrelated on average. At one hundred eighty degrees it is plus one, always the same.'],
        hold: 1,
        ask: { q: 'At what angle between the two detectors do the singlet’s results agree exactly half the time?', choices: ['$45^\\circ$', '$60^\\circ$', '$90^\\circ$', '$180^\\circ$'], answer: 2, explain: 'Same results have probability $\\sin^2(\\theta/2)$. Setting it equal to $\\tfrac12$ gives $\\theta/2 = 45^\\circ$, so $\\theta = 90^\\circ$, where $E = -\\cos 90^\\circ = 0$. Forgetting the half angle leads to $45^\\circ$.' }
      },
      {
        section: 'No messages',
        show: {
          type: 'eq', title: 'Can Alice signal to Bob?', size: 'sm',
          lines: [
            { tex: '\\text{Alice measures, along any axis:}\\qquad P_B(\\uparrow_b) = \\tfrac12', note: 'found above: add over her results', at: 1 },
            { tex: '\\text{Alice does nothing:}\\qquad \\big(\\bra{\\uparrow_b}\\big)_B\\ket{S} = \\tfrac{1}{\\sqrt2}\\Big(\\sin\\tfrac{\\theta}{2}\\ket{\\uparrow} - \\cos\\tfrac{\\theta}{2}\\ket{\\downarrow}\\Big)_A', note: 'Bob’s bra meets B only; a state of A is left', at: 2 },
            { tex: 'P_B(\\uparrow_b) = \\tfrac12\\Big(\\sin^2\\tfrac{\\theta}{2} + \\cos^2\\tfrac{\\theta}{2}\\Big) = \\tfrac12', note: 'its squared length', at: 3, box: true }
          ]
        },
        say: ['Alice chooses her axis, and the correlation depends on her choice. Could she use that to signal to Bob, faster than light?', 'Bob has only his own record. If Alice measures along any axis, his chance of up is one half, as we just found.', 'If she does not measure at all, take the overlap of Bob’s particle alone with his up state. A state of Alice’s particle is left over.', 'This leftover is the projection onto Bob’s result, so by Lesson 3.6 its squared length is his probability of up: one half again. Whatever Alice does, Bob’s record looks the same.']
      },
      {
        show: { type: 'big', kicker: 'NO SIGNALING', text: 'Bob’s results look the same whatever Alice does. The correlation appears only when the two records are *compared*.', sub: 'This holds for every state of two particles, because the projectors for Alice’s two results add up to the identity: averaged over her results, her measurement changes nothing on Bob’s side. Bringing the records together takes an ordinary signal, no faster than light.' },
        say: ['The same is true for every state of two particles. Averaged over Alice’s outcomes, her measurement does nothing Bob can detect, as a challenge problem proves.', 'The correlation appears only when the two records are compared, and bringing them together takes an ordinary signal.', 'In words: entanglement links outcomes, but it cannot carry a message.'],
        hold: 1.2
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Two spins have four amplitudes. A product state has $c_{ij} = a_ib_j$ and $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = 0$; any other state is entangled.',
            'The singlet has the same form along every axis, so its spins give opposite results along any shared axis.',
            'At angle $\\theta$, the same result has probability $\\sin^2\\tfrac{\\theta}{2}$, and the correlation is $E = -\\cos\\theta$.',
            'Each side alone is a fair coin, whatever the other side does, so entanglement cannot send a signal.'
          ]
        },
        say: ['To recap.', 'A product state has amplitudes that factor, and a grid with zero determinant. Any other state of two spins is entangled.', 'The singlet has the same form along every axis, so its spins give opposite results along any shared axis.', 'At an angle theta, the same result has probability sine squared of theta over two, and the correlation is minus cosine theta.', 'Each side alone is a fair coin, so entanglement cannot signal. Next, Einstein, Podolsky, and Rosen, and what they concluded from these correlations.']
      }
    ],
    explore: [
      {
        sim: 'correlations', title: 'Two detectors, one source',
        config: { source: 'singlet', a: 0, b: 60, rate: 5 },
        intro: 'A source sends one spin of each pair to Alice and the other to Bob. Each detector measures along an axis in the $x$–$z$ plane, given as an angle from $z$, and records $+1$ or $-1$. The source can be the singlet, the product state $\\ket{\\uparrow}_A\\ket{\\downarrow}_B$, or random pairs that are opposite along a randomly chosen axis. Changing a setting files the current run as a point on the plot of the correlation $E$ against $\\theta = b - a$.',
        tasks: [
          'With the singlet, set $b = a$. Before you run, predict the fraction of pairs with opposite results. Then run a few hundred pairs and read the colored strips column by column.',
          'Keep $a = 0$ and set $b$ to $30^\\circ$, $90^\\circ$, and $150^\\circ$ in turn, adding 1000 pairs at each. Predict each $E$ from $-\\cos\\theta$ and each "P(same result)" from $\\sin^2(\\theta/2)$ before you look.',
          'Set $a = 40^\\circ$ and $b = 100^\\circ$. Predict $E$, then compare with $a = 0$, $b = 60^\\circ$. Which single number does the singlet care about?',
          'Switch to **Product ↑↓** and repeat the previous task. Predict $E = -\\cos a\\cos b$ for both settings first. Why does this state depend on the directions themselves, not only on the angle between them?',
          'With the singlet, watch the readouts "Alice: fraction +" and "Bob: fraction +" while you move only Bob’s axis. Explain what you see using the no-signaling argument from the lecture.'
        ]
      }
    ],
    examples: [
      {
        title: 'Product or entangled?',
        prompt: 'Two spins are in one of these states. (a) $\\dfrac{1}{5\\sqrt{10}}\\big(3\\ket{\\uparrow\\uparrow} + 4\\ket{\\uparrow\\downarrow} + 9\\ket{\\downarrow\\uparrow} + 12\\ket{\\downarrow\\downarrow}\\big)$. (b) $\\dfrac{1}{5\\sqrt2}\\big(3\\ket{\\uparrow\\uparrow} + 4\\ket{\\uparrow\\downarrow} + 4\\ket{\\downarrow\\uparrow} - 3\\ket{\\downarrow\\downarrow}\\big)$. Decide whether each is a product state or entangled. For a product, find the state of each spin, and check one probability both ways.',
        steps: [
          '**Write the grid for (a).** Rows for A, columns for B: $c = \\dfrac{1}{5\\sqrt{10}}\\begin{pmatrix} 3 & 4 \\\\ 9 & 12 \\end{pmatrix}$.',
          '**Determinant of (a).** $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = \\dfrac{3\\cdot 12 - 4\\cdot 9}{250} = \\dfrac{36 - 36}{250} = 0$. So (a) is a product state.',
          '**Find the factors.** The second row is 3 times the first, so A’s amplitudes are in the ratio $1 : 3$ and B’s in the ratio $3 : 4$. Normalized: A is $\\tfrac{1}{\\sqrt{10}}\\big(\\ket{\\uparrow} + 3\\ket{\\downarrow}\\big)$ and B is $\\tfrac15\\big(3\\ket{\\uparrow} + 4\\ket{\\downarrow}\\big)$. Check one entry: $\\tfrac{1}{\\sqrt{10}}\\cdot\\tfrac35 = \\tfrac{3}{5\\sqrt{10}}$, as in the grid.',
          '**Check a probability two ways.** From the grid, A is up with probability $|c_{\\uparrow\\uparrow}|^2 + |c_{\\uparrow\\downarrow}|^2 = \\dfrac{9 + 16}{250} = \\dfrac{1}{10}$. From A’s own state, $\\big(\\tfrac{1}{\\sqrt{10}}\\big)^2 = \\tfrac{1}{10}$. They agree.',
          '**Grid and determinant for (b).** $c = \\dfrac{1}{5\\sqrt2}\\begin{pmatrix} 3 & 4 \\\\ 4 & -3 \\end{pmatrix}$, so the determinant is $\\dfrac{3(-3) - 4\\cdot 4}{50} = \\dfrac{-25}{50} = -\\dfrac12$. Not zero: (b) is entangled.',
          '**A alone in (b).** Along $z$: $P_A(\\uparrow) = \\dfrac{9 + 16}{50} = \\dfrac12$. Along $x$, the amplitudes for A up along $x$ with B up and with B down are $\\tfrac{1}{\\sqrt2}(c_{\\uparrow\\uparrow} + c_{\\downarrow\\uparrow}) = \\tfrac{7}{10}$ and $\\tfrac{1}{\\sqrt2}(c_{\\uparrow\\downarrow} + c_{\\downarrow\\downarrow}) = \\tfrac{1}{10}$, so $P_A(\\uparrow_x) = \\tfrac{49}{100} + \\tfrac{1}{100} = \\tfrac12$. A alone is a fair coin, like each half of the singlet.'
        ],
        takeaway: 'Arrange the amplitudes as a grid, rows for A and columns for B. A zero determinant means proportional rows, and the ratios give the two single-spin states. A nonzero determinant means entanglement: neither spin has a state of its own.'
      },
      {
        title: 'Reading the angle from the counts',
        prompt: 'Alice and Bob measure 1000 singlet pairs with their detectors at some fixed angle $\\theta$ between $0^\\circ$ and $180^\\circ$. They compare records and find the same result in 750 pairs. Estimate $\\theta$ and the correlation $E$, list the four joint probabilities, and say roughly how precisely 1000 pairs fix the angle.',
        steps: [
          '**Same-result probability.** Same results come from both up or both down: $P(\\text{same}) = \\tfrac12\\sin^2\\tfrac\\theta2 + \\tfrac12\\sin^2\\tfrac\\theta2 = \\sin^2\\tfrac\\theta2$.',
          '**From the counts.** The observed fraction is $750/1000 = 0.75$, so $\\sin^2\\tfrac\\theta2 = 0.75$.',
          '**Solve for the angle.** $\\sin\\tfrac\\theta2 = \\sqrt{0.75} = \\tfrac{\\sqrt3}{2}$, so $\\tfrac\\theta2 = 60^\\circ$ and $\\theta = 120^\\circ$.',
          '**Correlation from the counts.** $E = P(\\text{same}) - P(\\text{opposite}) = 0.75 - 0.25 = 0.50$. Check: $-\\cos 120^\\circ = -(-\\tfrac12) = 0.50$.',
          '**The four joint probabilities.** $P(\\uparrow,\\uparrow_b) = P(\\downarrow,\\downarrow_b) = \\tfrac12(0.75) = \\tfrac38$ and $P(\\uparrow,\\downarrow_b) = P(\\downarrow,\\uparrow_b) = \\tfrac12(0.25) = \\tfrac18$. They add to one.',
          '**How precise?** A fraction from $N$ trials scatters by about $\\sqrt{p(1 - p)/N}$ (Lesson 8.4 shows why), here $\\sqrt{0.75\\cdot0.25/1000} = 0.014$. The slope of $\\sin^2\\tfrac\\theta2$ is $\\tfrac12\\sin\\theta = 0.43$ per radian at $120^\\circ$, so $\\theta$ is uncertain by about $0.014/0.43 = 0.032$ rad, roughly $2^\\circ$.'
        ],
        takeaway: 'For the singlet, the fraction of matching results is $\\sin^2(\\theta/2)$ and $E = P(\\text{same}) - P(\\text{opposite}) = -\\cos\\theta$. Counting matches is enough to read off the angle between the detectors.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'Entangled?',
        prompt: 'Which of these two-spin states is entangled?',
        choices: ['$\\tfrac12\\big(\\ket{\\uparrow\\uparrow} + \\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow} - \\ket{\\downarrow\\downarrow}\\big)$', '$\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} + \\ket{\\downarrow\\downarrow}\\big)$', '$\\tfrac{1}{\\sqrt5}\\big(2\\ket{\\uparrow\\uparrow} + \\ket{\\downarrow\\downarrow}\\big)$', '$\\ket{\\uparrow\\downarrow}$'],
        answer: 2,
        hints: ['Write each state as a $2\\times2$ grid, rows for A and columns for B, and compute $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow}$.'],
        why: ['The determinant is $\\tfrac14\\big(1\\cdot(-1) - 1\\cdot(-1)\\big) = 0$. It is $\\tfrac{1}{\\sqrt2}(\\ket\\uparrow - \\ket\\downarrow)$ for A times $\\tfrac{1}{\\sqrt2}(\\ket\\uparrow + \\ket\\downarrow)$ for B.', 'The determinant is $\\tfrac12(0\\cdot1 - 1\\cdot0) = 0$. It is $\\tfrac{1}{\\sqrt2}(\\ket\\uparrow + \\ket\\downarrow)$ for A times $\\ket\\downarrow$ for B.', 'The determinant is $\\tfrac15(2\\cdot1 - 0\\cdot0) = \\tfrac25 \\ne 0$, so no factorization exists.', 'A up and B down: a product.'],
        solution: 'Only the third state has a nonzero determinant: $c = \\tfrac{1}{\\sqrt5}\\begin{pmatrix} 2 & 0 \\\\ 0 & 1\\end{pmatrix}$ and $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = \\tfrac25$. It is entangled, though less than the singlet: the spins always agree along $z$, but A alone is up $\\tfrac45$ of the time rather than half.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Opposite results',
        prompt: 'Alice and Bob measure the two halves of a singlet with their detectors $30^\\circ$ apart. What fraction of pairs give opposite results?',
        answer: 0.933, tol: 0.005,
        hints: ['Opposite results have total probability $\\tfrac12\\cos^2\\tfrac\\theta2 + \\tfrac12\\cos^2\\tfrac\\theta2 = \\cos^2\\tfrac\\theta2$.'],
        solution: '$P(\\text{opposite}) = \\cos^2 15^\\circ = 0.933$. Check with the correlation: $E = P(\\text{same}) - P(\\text{opposite}) = 0.067 - 0.933 = -0.866 = -\\cos 30^\\circ$. A small tilt between the detectors spoils the perfect anticorrelation only slowly.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Amplitudes of a product',
        prompt: 'Particle A is in $0.6\\ket{\\uparrow} + 0.8\\ket{\\downarrow}$ and particle B, independently, is in $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow} - \\ket{\\downarrow}\\big)$. What is the amplitude $c_{\\downarrow\\uparrow}$ of the pair state (A down, B up)?',
        answer: 0.5657, tol: 0.01,
        hints: ['In a product state, $c_{ij} = a_i b_j$.'],
        solution: '$c_{\\downarrow\\uparrow} = a_\\downarrow b_\\uparrow = 0.8 \\times \\tfrac{1}{\\sqrt2} = 0.566$. The probability of A down and B up is $0.566^2 = 0.32 = 0.64 \\times 0.5$: in a product state, joint probabilities are products of the single-particle probabilities.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'What Bob sees',
        prompt: 'Alice and Bob share many singlet pairs. Bob keeps his detector along $z$. Alice switches her detector from $z$ to $x$ halfway through the run, without telling Bob. What can Bob notice in his own record alone?',
        choices: ['His results switch from all down to a mix of up and down', 'His fraction of up results changes from $\\tfrac12$ to $\\tfrac14$', 'Nothing: his results are a fair coin in both halves', 'His results become perfectly correlated with hers'],
        answer: 2,
        hints: ['Bob’s probability of up is found by adding the joint probabilities over Alice’s two results.'],
        why: ['Bob never gets all down: on his own, his results are always half up and half down.', 'Summing over Alice’s results gives $\\tfrac12$ at every angle.', 'Correct. $P_B(\\uparrow) = \\tfrac12$ whatever Alice does, so his record looks the same.', 'Correlations show up only when the two records are compared, and Bob does not have Alice’s record.'],
        solution: 'Bob’s probability of up is $\\tfrac12\\sin^2\\tfrac\\theta2 + \\tfrac12\\cos^2\\tfrac\\theta2 = \\tfrac12$ for every angle $\\theta$ between the detectors, and also $\\tfrac12$ if Alice does nothing. So his record is a fair coin in both halves of the run. Only when the two records are compared does Alice’s switch show up: the correlation changes from $-1$ to $0$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Making a product',
        prompt: 'A two-spin state is proportional to $\\ket{\\uparrow\\uparrow} + 2\\ket{\\uparrow\\downarrow} + 3\\ket{\\downarrow\\uparrow} + t\\ket{\\downarrow\\downarrow}$, with $t$ a real number. For what value of $t$ is it a product state?',
        answer: 6, tol: 0.001,
        hints: ['Normalization multiplies every amplitude by the same constant, so it does not affect whether the determinant is zero.', 'Set $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = 0$.'],
        solution: 'The determinant is proportional to $1\\cdot t - 2\\cdot 3 = t - 6$, which vanishes for $t = 6$. Then the rows $(1, 2)$ and $(3, 6)$ are proportional, and the state is $\\big(\\ket\\uparrow + 3\\ket\\downarrow\\big)\\big(\\ket\\uparrow + 2\\ket\\downarrow\\big)$ up to normalization. For any other $t$ the state is entangled.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A different pair',
        prompt: 'Two spins are in the state $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\uparrow} + \\ket{\\downarrow\\downarrow}\\big)$. Both are measured along $y$. Find the correlation $E$, the average of the product of the two $\\pm1$ results.',
        answer: -1, tol: 0.01,
        hints: ['Use $\\ket{\\uparrow} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_y} + \\ket{\\downarrow_y}\\big)$ and $\\ket{\\downarrow} = -\\tfrac{i}{\\sqrt2}\\big(\\ket{\\uparrow_y} - \\ket{\\downarrow_y}\\big)$, from $\\ket{\\uparrow_y} = \\tfrac{1}{\\sqrt2}(\\ket\\uparrow + i\\ket\\downarrow)$ and $\\ket{\\downarrow_y} = \\tfrac{1}{\\sqrt2}(\\ket\\uparrow - i\\ket\\downarrow)$.', 'Expand $\\ket{\\uparrow\\uparrow}$ and $\\ket{\\downarrow\\downarrow}$ in the $y$ basis and add. Note that $(-i)^2 = -1$.'],
        solution: 'In the $y$ basis, $\\ket{\\uparrow\\uparrow} = \\tfrac12\\big(\\ket{\\uparrow_y\\uparrow_y} + \\ket{\\uparrow_y\\downarrow_y} + \\ket{\\downarrow_y\\uparrow_y} + \\ket{\\downarrow_y\\downarrow_y}\\big)$ and $\\ket{\\downarrow\\downarrow} = (-i)^2\\tfrac12\\big(\\ket{\\uparrow_y} - \\ket{\\downarrow_y}\\big)\\big(\\ket{\\uparrow_y} - \\ket{\\downarrow_y}\\big) = -\\tfrac12\\big(\\ket{\\uparrow_y\\uparrow_y} - \\ket{\\uparrow_y\\downarrow_y} - \\ket{\\downarrow_y\\uparrow_y} + \\ket{\\downarrow_y\\downarrow_y}\\big)$. Adding, the same-result terms cancel and $\\ket{\\uparrow\\uparrow} + \\ket{\\downarrow\\downarrow} = \\ket{\\uparrow_y\\downarrow_y} + \\ket{\\downarrow_y\\uparrow_y}$. So along $y$ the results are always opposite, and $E = -1$. Along $z$ and along $x$ this state gives $E = +1$: unlike the singlet, it is not the same along every axis.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Given Alice’s result',
        prompt: 'Alice and Bob share a singlet. Alice measures along $z$ and gets up. Bob measures along an axis $45^\\circ$ from $z$. What is the probability that Bob gets up?',
        answer: 0.1464, tol: 0.03,
        hints: ['Among the pairs where Alice gets up, Bob’s up has probability $P(\\uparrow,\\uparrow_b)/P_A(\\uparrow)$.', '$P(\\uparrow,\\uparrow_b) = \\tfrac12\\sin^2\\tfrac\\theta2$ and $P_A(\\uparrow) = \\tfrac12$.'],
        solution: 'Of all pairs, a fraction $\\tfrac12$ have Alice up, and a fraction $\\tfrac12\\sin^2 22.5^\\circ$ have both up. So among Alice’s up results, Bob is up with probability $\\dfrac{\\tfrac12\\sin^2 22.5^\\circ}{\\tfrac12} = \\sin^2 22.5^\\circ = 0.146$. Once Alice has seen up, Bob’s particle behaves like a spin pointing down along $z$, measured $45^\\circ$ away: $\\cos^2\\big(\\tfrac{180^\\circ - 45^\\circ}{2}\\big) = 0.146$ as well.'
      },
      {
        id: 'p8', level: 3, type: 'open', tag: 'Every axis',
        prompt: 'For an axis with polar angle $\\theta$ and azimuth $\\phi$, take $\\ket{\\uparrow_n} = \\cos\\tfrac\\theta2\\ket{\\uparrow} + e^{i\\phi}\\sin\\tfrac\\theta2\\ket{\\downarrow}$ and $\\ket{\\downarrow_n} = -e^{-i\\phi}\\sin\\tfrac\\theta2\\ket{\\uparrow} + \\cos\\tfrac\\theta2\\ket{\\downarrow}$. Show that $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow_n\\downarrow_n} - \\ket{\\downarrow_n\\uparrow_n}\\big)$ equals the singlet, so the two spins give opposite results along every axis.',
        hints: ['Write $C = \\cos\\tfrac\\theta2$ and $S = \\sin\\tfrac\\theta2$, and expand $\\ket{\\uparrow_n}\\ket{\\downarrow_n}$ into four terms, keeping the order (A first, B second).', 'Expand $\\ket{\\downarrow_n}\\ket{\\uparrow_n}$ the same way and subtract. The $\\ket{\\uparrow\\uparrow}$ and $\\ket{\\downarrow\\downarrow}$ terms cancel.'],
        solution: 'With $C = \\cos\\tfrac\\theta2$ and $S = \\sin\\tfrac\\theta2$: $\\ket{\\uparrow_n}\\ket{\\downarrow_n} = \\big(C\\ket\\uparrow + e^{i\\phi}S\\ket\\downarrow\\big)\\big(-e^{-i\\phi}S\\ket\\uparrow + C\\ket\\downarrow\\big) = -e^{-i\\phi}CS\\ket{\\uparrow\\uparrow} + C^2\\ket{\\uparrow\\downarrow} - S^2\\ket{\\downarrow\\uparrow} + e^{i\\phi}SC\\ket{\\downarrow\\downarrow}$. Likewise $\\ket{\\downarrow_n}\\ket{\\uparrow_n} = -e^{-i\\phi}SC\\ket{\\uparrow\\uparrow} - S^2\\ket{\\uparrow\\downarrow} + C^2\\ket{\\downarrow\\uparrow} + e^{i\\phi}CS\\ket{\\downarrow\\downarrow}$. Subtracting, the first and last terms cancel, leaving $(C^2 + S^2)\\ket{\\uparrow\\downarrow} - (S^2 + C^2)\\ket{\\downarrow\\uparrow} = \\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}$. Dividing by $\\sqrt2$ gives the singlet. So in the basis of any axis the singlet has only the terms $\\ket{\\uparrow_n\\downarrow_n}$ and $\\ket{\\downarrow_n\\uparrow_n}$, and measurements along a shared axis always disagree. (With another phase convention for $\\ket{\\downarrow_n}$ the result can differ by an overall phase, which changes no probability.)'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'No signaling, in general',
        prompt: 'Let $\\ket\\Psi$ be any state of two spins. Bob measures along some axis, and $Q$ is the projector onto his up state, acting on B only. Alice either does nothing, or measures along some axis with projectors $\\Pi_+$ and $\\Pi_-$ onto her two results, acting on A only. Show that Bob’s probability of up is the same in both cases, as long as he does not learn her result.',
        hints: ['Recall from Lesson 3.6 that the probability of a result is the squared length of the state projected onto that result. A projector such as $\\ket{n}\\bra{n}$ (Lesson 3.2) satisfies $\\Pi^\\dagger = \\Pi$ and $\\Pi^2 = \\Pi$, because $\\braket{n}{n} = 1$, and the projectors for the two results of one measurement add up to the identity: $\\Pi_+ + \\Pi_- = 1$.','If Alice measures, Bob’s probability of up is $\\sum_{\\alpha = \\pm}\\big\\|\\Pi_\\alpha Q\\ket\\Psi\\big\\|^2$. Operators on different particles commute.'],
        solution: 'If Alice does nothing, Bob’s probability of up is $p_0 = \\|Q\\ket\\Psi\\|^2 = \\mel{\\Psi}{Q^\\dagger Q}{\\Psi} = \\mel{\\Psi}{Q}{\\Psi}$, using $Q^\\dagger = Q$ and $Q^2 = Q$. If Alice measures, the probability that she gets $\\alpha$ and Bob gets up is $\\|\\Pi_\\alpha Q\\ket\\Psi\\|^2 = \\mel{\\Psi}{Q\\Pi_\\alpha\\Pi_\\alpha Q}{\\Psi} = \\mel{\\Psi}{\\Pi_\\alpha Q}{\\Psi}$, because $\\Pi_\\alpha$ and $Q$ act on different particles and commute, and $\\Pi_\\alpha^2 = \\Pi_\\alpha$, $Q^2 = Q$. Not knowing her result, Bob sees the sum over $\\alpha$: $\\mel{\\Psi}{(\\Pi_+ + \\Pi_-)Q}{\\Psi} = \\mel{\\Psi}{Q}{\\Psi} = p_0$. This holds for every state and every axis Alice might choose, so nothing she does changes Bob’s statistics. Her choice shows up only in the correlations, which require comparing records.'
      }
    ],
    keyIdeas: [
      'A state of two spins has four amplitudes $c_{ij}$. It is a product state, $c_{ij} = a_ib_j$, exactly when $c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = 0$; otherwise it is entangled, and neither particle has a state of its own.',
      'The singlet $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)$ has the same form along every axis, so its spins give opposite results along any shared axis.',
      'For detectors at an angle $\\theta$, the singlet gives the same result with probability $\\sin^2\\tfrac\\theta2$ and opposite results with probability $\\cos^2\\tfrac\\theta2$, so the correlation is $E = -\\cos\\theta$.',
      'Each half of the singlet is a fair coin on its own, whatever the other side does. The structure lives in the correlations, which appear only when records are compared, so entanglement cannot carry a message.'
    ],
    equations: [
      { label: 'Two spins', tex: '\\ket{\\Psi} = \\sum_{i,j} c_{ij}\\ket{i}_A\\ket{j}_B, \\qquad \\sum_{i,j}|c_{ij}|^2 = 1' },
      { label: 'Product test', tex: 'c_{\\uparrow\\uparrow}c_{\\downarrow\\downarrow} - c_{\\uparrow\\downarrow}c_{\\downarrow\\uparrow} = 0 \\iff \\text{product state}' },
      { label: 'Singlet', tex: '\\ket{S} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)' },
      { label: 'Singlet at angle θ', tex: 'P(\\text{same}) = \\sin^2\\tfrac{\\theta}{2}, \\qquad E(\\theta) = -\\cos\\theta' }
    ],
    terms: [
      { term: 'Product state', def: 'A state of two systems of the form $\\ket{\\phi}_A\\ket{\\chi}_B$, in which each system has a state of its own; for two spins, $c_{ij} = a_ib_j$.' },
      { term: 'Entangled state', def: 'A state of two or more systems that is not a product state, so the systems cannot be described one at a time.' },
      { term: 'Singlet', def: 'The two-spin state $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow\\downarrow} - \\ket{\\downarrow\\uparrow}\\big)$, with total spin zero; it has the same form along every axis.' },
      { term: 'Joint probability', def: 'The probability of a combination of results on both particles, such as A up and B down: the squared size of the corresponding amplitude.' },
      { term: 'Correlation', def: 'The average $E$ of the product of two $\\pm1$ results: $-1$ means always opposite, $+1$ always the same, and $0$ unrelated on average.' },
      { term: 'No-signaling', def: 'The fact that the statistics of measurements on one side of an entangled pair do not depend on what is done on the other side.' }
    ],
    further: [
      'Lesson 4.14 builds the singlet from two spins one half, and Lesson 5.1 introduces the wave function of a pair.',
      'N. D. Mermin, “Is the moon there when nobody looks? Reality and the quantum theory,” *Physics Today* (April 1985): a famous, very readable account of correlations like these.',
      'Next, Lesson 8.2 follows Einstein, Podolsky, and Rosen as they turned these correlations into an argument about what quantum mechanics leaves out.'
    ]
  });

  // =====================================================================================
  // 8.2  The EPR argument
  // =====================================================================================
  // a spin drawn as an arrow in a circle; dir is the angle from vertical, clockwise (0 = up along z, pi/2 = along +x)
  function spinIcon(g, x, y, r, dir, col, a) {
    g.circle(x, y, r, { color: g.c.axis, width: 1.5, alpha: a });
    g.arrow(x - 0.72 * r * Math.sin(dir), y + 0.72 * r * Math.cos(dir), x + 0.8 * r * Math.sin(dir), y - 0.8 * r * Math.cos(dir), { color: col, width: 4, head: 15, alpha: a });
  }
  // a card with a heading and a body, drawn on the canvas
  function flowCard(g, s, key, x, y, w, h, head, body, at, o) {
    o = o || {};
    const c = g.c, a = g.alpha(s, at, 0.6);
    if (a <= 0) return;
    const hot = o.hot && o.hot(s);
    g.rect(x, y, w, h, { fill: '#131315', alpha: a });
    g.rect(x, y, w, h, { color: o.accent ? c.purple : hot ? c.fg2 : '#2A2A2F', width: o.accent || hot ? 2 : 1, alpha: a });
    g.md(key + 'h', '**' + head + '**', x + 22, y + 32, { size: 22, color: c.fg, anchor: 'w', alpha: a });
    g.md(key + 'b', body, x + 22, y + 58, { size: 19, color: '#E2E2E6', anchor: 'nw', width: w - 44, alpha: a });
  }

  QM.lesson({
    id: 'q8l2',
    title: 'The EPR argument',
    hook: 'Einstein, Podolsky, and Rosen argued from the singlet’s perfect correlations that quantum mechanics leaves something out.',
    objectives: [
      'Use the measurement rule to find the state of Bob’s spin after Alice measures her half of a singlet, and explain why her result predicts his with certainty.',
      'State the three premises of the EPR argument (perfect correlation, locality, and a criterion of reality) and follow the chain of reasoning to its conclusion that quantum mechanics is incomplete.',
      'Describe Bohr’s reply, and explain why the perfect correlations alone cannot decide between the quantum description and preset instructions.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.2', title: 'The EPR argument', sub: 'Einstein, Podolsky, and Rosen argued that quantum mechanics leaves something out' },
        say: ['In nineteen thirty five, three physicists used correlations like the singlet’s to argue that quantum mechanics is incomplete.', 'This lesson follows their argument one step at a time, then the reply it drew, and the question it left open.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['What Alice’s result does to Bob’s spin', 'Two ways to read a perfect correlation', 'Three premises: perfect correlation, locality, a criterion of reality', 'The conclusion: values that no quantum state describes', 'Bohr’s reply, and the question left open'] },
        say: ['Here is the plan.', 'First, what the measurement rule says about Bob’s spin once Alice has measured hers.', 'Then two ways to read that perfect correlation.', 'Next, the three premises of the argument.', 'Then its conclusion: quantum mechanics leaves something out.', 'Finally, Bohr’s reply, and the open question that waited almost thirty years for a way to test it.'],
        hold: 1
      },
      {
        section: 'Alice measures first',
        show: {
          type: 'eq', title: 'Recall: a measurement projects the state',
          lines: [
            { tex: '\\ket{S} = \\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B - \\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B', note: 'the singlet, each particle labeled', at: 0 },
            { tex: 'P_A(\\uparrow) = \\Big|\\tfrac{1}{\\sqrt2}\\Big|^2 = \\tfrac12', note: 'Alice measures along $z$', at: 1 },
            { tex: '\\text{keep the term with A up:}\\quad \\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B', note: 'project (Lesson 3.6)', at: 2 },
            { tex: '\\text{divide by its length } \\tfrac{1}{\\sqrt2}:\\quad \\ket{\\uparrow}_A\\ket{\\downarrow}_B', note: 'Bob’s spin: down along $z$', at: 3, box: true }
          ]
        },
        say: ['Write the singlet with each particle labeled. One term has A up and B down; the other, with a negative sign, has A down and B up. Each has amplitude one over root two.', 'Alice measures her spin along z. She gets up with probability one half, the squared size of its amplitude.', 'Recall from Lesson 3.6 what a measurement does to the state: keep only the terms that agree with the result.', 'Then rescale to length one. If Alice saw up, the pair is now A up and B down. Bob’s spin is down along z, with certainty, before he looks.']
      },
      {
        show: {
          type: 'canvas', title: 'Alice’s choice decides which prediction she can make',
          draw(g, s) {
            const c = g.c;
            [[340, 0, 0, 'Alice measures along $z$, gets $+$', 'Bob: certainly down along $z$'], [940, PI / 2, 1, 'Alice measures along $x$, gets $+$', 'Bob: certainly down along $x$']].forEach(([cx, ax, at, top, bot], i) => {
              const a = g.alpha(s, at, 0.6);
              if (a <= 0) return;
              g.md('top' + i, top, cx, 190, { size: 23, color: c.fg2, alpha: a });
              analyzer(g, cx - 140, 340, 62, ax, 'Alice', a);
              g.text('+', cx - 140 - 62 - 30, 342, { font: 'heading', size: 48, color: c.purple, align: 'center', alpha: a });
              g.line(cx - 70, 340, cx + 66, 340, { color: c.grid, width: 2, alpha: a });
              spinIcon(g, cx + 140, 340, 62, ax + PI, c.teal, a);
              g.text('Bob’s spin', cx + 140, 340 - 62 - 22, { font: 'heading', size: 22, color: c.fg, align: 'center', alpha: a });
              g.md('bot' + i, bot, cx, 470, { size: 24, color: c.teal, alpha: a });
            });
            g.md('cap', 'She can predict Bob’s $z$ result or his $x$ result, but only the one she chooses to measure.', 640, 590, { size: 24, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Alice could have chosen a different axis. Recall from Lesson 8.1 that the singlet has the same form along x.', 'So if she measures along x and gets up, the same two steps leave Bob’s spin down along x, again with certainty.', 'Whatever axis Alice picks, her result tells her what Bob will find along that axis. She can predict his z result or his x result, but only the one she chooses to measure.'],
        hold: 1
      },
      {
        section: 'Two readings',
        show: {
          type: 'cards', title: 'Two ways to read a perfect correlation', cols: 2,
          cards: [
            { k: 'Reading one', head: 'The measurement settles it', body: 'Before Alice measures, Bob’s spin has no definite value along $z$. Her measurement changes the description of his particle, however far away it is.', at: 1 },
            { k: 'Reading two', head: 'The values were there all along', body: 'Like two sealed envelopes, one holding a red card and one a blue card: opening one tells you the other, and nothing travels between them.', at: 2 }
          ]
        },
        say: ['How should we read this?', 'One reading takes the rules at face value. Bob’s spin had no definite z value until Alice measured, and her measurement changed the description of his particle, however far away.', 'The other reading says the values were there all along, like two sealed envelopes, one with a red card and one with a blue card. Opening one tells you about the other, and nothing travels.', 'Einstein, Podolsky, and Rosen turned the second reading into an argument.']
      },
      {
        section: 'The argument',
        show: { type: 'big', kicker: '1935', text: '“Can quantum-mechanical description of physical reality be considered complete?”', sub: 'A. Einstein, B. Podolsky, and N. Rosen, *Physical Review*, 1935. Their example used the positions and momenta of two particles; David Bohm recast it with spins in 1951, the form used here.' },
        say: ['In nineteen thirty five, Albert Einstein, Boris Podolsky, and Nathan Rosen published a short paper in Physical Review. Its title asked whether the quantum description of physical reality can be considered complete.', 'Their example used the positions and momenta of two particles. David Bohm later recast it with spins, the form we use here.', 'Complete means that every element of physical reality has a counterpart in the theory. Their answer was no. Here is the reasoning, one premise at a time.']
      },
      {
        show: {
          type: 'canvas', title: 'The argument, step by step',
          draw(g, s) {
            const c = g.c;
            const on = (k0, k1) => (ss => ss.cue >= k0 && ss.cue <= k1);
            flowCard(g, s, 'p1', 72, 146, 420, 128, 'Perfect correlation', 'Measuring along any axis, Alice can predict Bob’s result along that axis with certainty.', 1, { hot: on(1, 1) });
            flowCard(g, s, 'p2', 72, 292, 420, 128, 'Locality', 'Nothing Alice chooses, far away, can change Bob’s particle.', 2, { hot: on(2, 3) });
            flowCard(g, s, 'p3', 72, 438, 420, 160, 'A criterion of reality', 'A quantity that can be predicted with certainty, without disturbing the system, has a definite value.', 4, { hot: on(4, 5) });
            flowCard(g, s, 'c1', 560, 292, 300, 180, 'So, definite values', 'Bob’s particle carries a value along $z$ and a value along $x$, before anyone looks.', 6, { hot: on(6, 7) });
            flowCard(g, s, 'c2', 908, 292, 300, 180, 'Incomplete', 'No quantum state assigns both values. Something is missing.', 8, { accent: true });
            const a6 = g.alpha(s, 6, 0.6), a8 = g.alpha(s, 8, 0.6);
            if (a6 > 0) [210, 356, 518].forEach(y => g.arrow(500, y, 552, 382 + (y - 382) * 0.25, { color: c.fg2, width: 2, head: 11, alpha: a6 }));
            if (a8 > 0) g.arrow(866, 382, 900, 382, { color: c.fg2, width: 2, head: 11, alpha: a8 });
          }
        },
        say: ['The argument rests on three premises.', 'The first, perfect correlation, comes from quantum mechanics itself. Measuring her particle along any axis, Alice can predict with certainty what Bob will find along that same axis: the opposite of her result.']
      },
      {
        say: ['The second premise is locality. Alice and Bob can be far apart, and they can measure at nearly the same moment.', 'Then no signal, even one moving at the speed of light, can carry news of Alice’s choice to Bob’s particle in time. Locality says that her choice cannot change his particle at all.']
      },
      {
        say: ['The third premise is a criterion of reality, which the authors offered as a sufficient condition.', 'If, without disturbing a system in any way, you can predict a quantity with certainty, then that quantity corresponds to an element of reality. It has a definite value, whether or not anyone measures it.']
      },
      {
        say: ['Now chain them together. Alice can predict Bob’s z value with certainty, and by locality she does not disturb his particle. So his z value is real, and already there.', 'But she could have measured along x instead, and the same reasoning makes his x value real. Her choice, made far away, cannot create either value, so both were there all along.', 'No quantum state gives a spin definite values along both z and x. So, they concluded, the quantum description is incomplete: something is missing from it.'],
        hold: 1.2
      },
      {
        show: {
          type: 'eq', title: 'Why no quantum state has both values',
          lines: [
            { tex: '\\text{a definite } z \\text{ value:}\\quad \\ket{\\uparrow}\\ \\text{or}\\ \\ket{\\downarrow}', at: 1 },
            { tex: 'P(\\uparrow_x) = \\big|\\braket{\\uparrow_x}{\\uparrow}\\big|^2 = \\Big|\\tfrac{1}{\\sqrt2}\\Big|^2 = \\tfrac12', note: 'not definite along $x$ (Lesson 4.12)', at: 2 },
            { tex: '\\comm{S_x}{S_z} = -i\\hbar\\,S_y \\ne 0', note: 'spin components along $x$ and $z$ do not commute, so no state is an eigenstate of both', at: 3, box: true }
          ]
        },
        say: ['Why does that last step say no quantum state will do?', 'A spin with a definite z value is up or down along z.', 'But up along z gives up along x only half the time, as Lesson 4.12 showed. Its x value is not definite.', 'In general, S x and S z do not commute, so no state is an eigenstate of both. Quantum mechanics never gives both values at once, and so, by the argument, it describes reality only in part.'],
        ask: { q: 'In the EPR chain, which premise lets the authors conclude that Bob’s $x$ value is real even on a run where Alice actually measured along $z$?', choices: ['Perfect correlation', 'Locality: Alice’s choice of axis, made far away, cannot affect Bob’s particle', 'The criterion of reality, on its own', 'No-signaling, from Lesson 8.1'], answer: 1, explain: 'Perfect correlation and the criterion make real whichever value Alice actually predicts. Only locality lets the authors say that her choice changed nothing at Bob’s end, so the value she could have predicted, but did not, must have been there too.' }
      },
      {
        section: 'Bohr’s reply',
        show: { type: 'big', kicker: 'BOHR’S REPLY, 1935', text: 'What can be predicted depends on the *whole* experimental arrangement, including Alice’s choice.', sub: 'Nothing disturbs Bob’s particle mechanically, Bohr agreed. But the arrangements for measuring along $z$ and along $x$ exclude each other, so their results cannot be combined into one picture of the particle.' },
        say: ['Niels Bohr replied in the same journal later that year, under the same title.', 'He agreed that nothing disturbs Bob’s particle mechanically. But, he argued, the criterion of reality is ambiguous: what can be predicted depends on the whole experimental arrangement, including Alice’s choice.', 'Measuring along z and measuring along x need arrangements that exclude each other. So, for Bohr, the two values cannot be combined into a single picture of Bob’s particle.']
      },
      {
        show: {
          type: 'cards', title: 'The conversation that followed', cols: 3,
          cards: [
            { k: '1935 · SCHRÖDINGER', head: 'A name: entanglement', body: 'Responding to the EPR paper, Schrödinger named the effect and called it the characteristic trait of quantum mechanics.', at: 1 },
            { k: '1952 · BOHM', head: 'Hidden values can work', body: 'Bohm built a theory with definite particle positions that reproduces quantum mechanics. It is explicitly nonlocal.', at: 2 },
            { k: '1964 · BELL', head: 'Must they be nonlocal?', body: 'Bell turned that question into an inequality that experiments can test. That is the next lesson.', at: 3, accent: true }
          ]
        },
        say: ['The paper started a long conversation.', 'Erwin Schrödinger, responding the same year, gave the effect its name, entanglement, and called it the characteristic trait of quantum mechanics.', 'In nineteen fifty two, David Bohm showed that a theory with hidden variables, particles with definite positions, can reproduce quantum mechanics. But his theory is explicitly nonlocal.', 'John Bell asked whether every such theory must be nonlocal, and in nineteen sixty four he found a way to test it.']
      },
      {
        section: 'Instructions from the source',
        show: {
          type: 'canvas', title: 'Could the pairs carry instructions?',
          setup(g) { const r = QM.u.rng(1935); g.state.cards = []; for (let k = 0; k < 80; k++) g.state.cards.push([r() < 0.5 ? 1 : -1, r() < 0.5 ? 1 : -1]); },
          draw(g, s) {
            const c = g.c, st = g.state, xA = 210, xB = 1070, xS = 640, y = 250, rad = 52;
            const DT = 1.4, FLY = 1.5, t0 = 0.3;
            g.line(xA + rad, y, xB - rad, y, { color: c.grid, width: 2 });
            g.dot(xS, y, { r: 10, color: c.fg2 });
            g.text('source', xS, y + 34, { size: 19, color: c.fg2, align: 'center' });
            analyzer(g, xA, y, rad, 0, 'Alice: z', 1);
            analyzer(g, xB, y, rad, 0, 'Bob: z', 1);
            const sgn = v => (v > 0 ? '+' : '−');
            const card = (x, vals, hl, al) => {
              g.rect(x - 34, y - 70, 68, 52, { fill: '#17171B', alpha: al });
              if (hl) g.rect(x - 32, y - 67, 64, 22, { fill: c.gold, alpha: 0.35 * al });
              g.rect(x - 34, y - 70, 68, 52, { color: c.gold, width: 1.5, alpha: al });
              g.text('z ' + sgn(vals[0]), x, y - 56, { font: 'mono', size: 15, color: c.fg, align: 'center', alpha: al });
              g.text('x ' + sgn(vals[1]), x, y - 33, { font: 'mono', size: 15, color: c.fg2, align: 'center', alpha: al });
              g.dot(x, y, { r: 7, color: c.sky, alpha: al });
            };
            const rec = [];
            const nEmit = Math.max(0, Math.floor((s.T - t0) / DT) + 1);
            for (let k = 0; k < nEmit; k++) {
              const te = t0 + k * DT, v = st.cards[k % st.cards.length];
              if (s.T < te + FLY) {
                const f = g.ease((s.T - te) / FLY);
                card(g.lerp(xS, xA + rad + 40, f), v, false, 1);
                card(g.lerp(xS, xB - rad - 40, f), [-v[0], -v[1]], false, 1);
              } else {
                rec.push({ A: v[0], B: -v[0] });
                const dt = s.T - te - FLY;
                if (dt < 0.8) {
                  // the detectors read the z entry: highlight it and flash the results
                  const al = 1 - dt / 0.8;
                  card(xA + rad + 40, v, true, al);
                  card(xB - rad - 40, [-v[0], -v[1]], true, al);
                  g.text(sgn(v[0]), xA - rad - 30, y + 2, { font: 'heading', size: 50, color: v[0] > 0 ? c.purple : c.teal, align: 'center', alpha: al });
                  g.text(sgn(-v[0]), xB + rad + 30, y + 2, { font: 'heading', size: 50, color: -v[0] > 0 ? c.purple : c.teal, align: 'center', alpha: al });
                }
              }
            }
            const nS = 16, sq = 24, step = 32, x0 = xS - nS * step / 2, ya = 420, yb = 474, win = rec.slice(-nS);
            g.text('Alice', x0 - 18, ya + sq / 2, { font: 'heading', size: 21, color: c.fg2, align: 'right' });
            g.text('Bob', x0 - 18, yb + sq / 2, { font: 'heading', size: 21, color: c.fg2, align: 'right' });
            for (let i = 0; i < nS; i++) {
              const o = win[win.length - nS + i], x = x0 + i * step;
              g.rect(x, ya, sq, sq, { fill: o ? (o.A > 0 ? c.purple : c.teal) : c.grid });
              g.rect(x, yb, sq, sq, { fill: o ? (o.B > 0 ? c.purple : c.teal) : c.grid });
            }
            g.md('n0', 'Each card lists an answer for every axis; Bob’s card is always the opposite of Alice’s.', 640, 360, { size: 22, color: c.gold, alpha: g.alpha(s, 0, 0.8) });
            g.md('n1', 'same axis: always opposite, and each side alone looks random', 640, 560, { size: 23, color: c.fg, alpha: g.alpha(s, 1) });
            g.md('n2', 'other angles: can instructions give $E = -\\cos\\theta$? (Lesson 8.3)', 640, 616, { size: 23, color: c.gold, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Could the second reading work? Imagine that each pair leaves the source carrying instructions: an answer for every axis on Alice’s card, and the opposite answers on Bob’s.', 'Then results along any shared axis are always opposite, as observed. If the cards vary from pair to pair, each side alone looks random. Nothing travels between the particles.', 'So perfect correlation alone cannot decide between the two readings. The real test is whether instructions can also give minus cosine theta at every angle. That is Bell’s question.'],
        hold: 1,
        ask: { q: 'Alice and Bob measure many singlet pairs along the same axis and always find opposite results. Which reading does this observation support?', choices: ['Only reading one: the measurement settles the value', 'Only reading two: the values were there all along', 'Both: each reading predicts exactly this', 'Neither: quantum mechanics predicts identical results'], answer: 2, explain: 'Perfect anticorrelation along a shared axis follows from the quantum rules and from preset instructions alike, so it cannot decide between them. The two readings differ only in what they predict at other angles, which is where Bell looked.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'When Alice measures her half of a singlet, the state projects onto her result, and Bob’s spin is left opposite to hers along her axis.',
            'EPR combined perfect correlation, locality, and a criterion of reality to conclude that Bob’s spin has definite values along every axis, which no quantum state allows.',
            'So, they argued, quantum mechanics is incomplete. Bohr replied that values from incompatible arrangements cannot be combined.',
            'Perfect correlations alone cannot settle the question. Correlations at other angles can, as Bell showed.'
          ]
        },
        say: ['To recap.', 'When Alice measures her half of a singlet, the state projects onto her result, and Bob’s spin is left opposite to hers along her axis.', 'Einstein, Podolsky, and Rosen combined perfect correlation, locality, and a criterion of reality to conclude that Bob’s spin has definite values along every axis, which no quantum state allows.', 'So, they argued, quantum mechanics is incomplete. Bohr replied that values from incompatible arrangements cannot be combined.', 'Perfect correlations alone cannot settle the matter. In the next lesson, Bell shows how correlations at other angles can.']
      }
    ],
    explore: [
      {
        sim: 'correlations', title: 'Predicting Bob’s results',
        config: { source: 'singlet', a: 0, b: 0, rate: 5 },
        intro: 'The same two-detector experiment as in Lesson 8.1. Use it to test what Alice can predict about Bob, and to compare the singlet with two sources that have no entanglement: the product state $\\ket{\\uparrow}_A\\ket{\\downarrow}_B$, and random pairs that are opposite along their own randomly chosen axis. The table of counts ($++$, $+-$, $-+$, $--$, with Alice’s result first) gives conditional fractions directly.',
        tasks: [
          'With the singlet and $a = b = 0$, run a few hundred pairs. From the counts, if Alice’s result is $+$, what fraction of the time is Bob’s $-$? Predict first.',
          'Set $b = 90^\\circ$ with $a = 0$. Among the pairs where Alice got $+$ (rows $++$ and $+-$), predict the fraction where Bob also got $+$, then check. Compare with the first worked example.',
          'Switch to **Random pairs**, a local model in which each pair has a definite state of its own. With $b = a$, predict $E$ (problem 8 derives a formula), then add 1000 pairs. Does this model give the perfect correlation that EPR’s first premise needs?',
          'Switch to **Product ↑↓**. With $a = b = 0$ the results are always opposite. Now set $a = b = 90^\\circ$ and predict the fraction of opposite results before you run. Why can this source not support the EPR argument for more than one axis?'
        ]
      }
    ],
    examples: [
      {
        title: 'What Alice’s result tells her about Bob',
        prompt: 'Alice and Bob share a singlet. Alice measures along $z$ and gets down. Bob then measures along an axis in the $x$–$z$ plane, $60^\\circ$ from $z$. What state is Bob’s spin in after Alice’s measurement, and what is the probability that Bob gets up? Compare with the probability before anyone measures.',
        steps: [
          '**Probability of Alice’s result.** In $\\ket S = \\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B - \\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B$, the term with A down has amplitude $-\\tfrac{1}{\\sqrt2}$, so $P_A(\\downarrow) = \\tfrac12$.',
          '**Project.** Keep only the term that agrees with Alice’s result: $-\\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B$.',
          '**Rescale.** Divide by its length $\\tfrac{1}{\\sqrt2}$: the pair is now $-\\ket{\\downarrow}_A\\ket{\\uparrow}_B$. The overall sign changes no probability, so Bob’s spin is up along $z$.',
          '**Bob’s axis.** For a spin up along $z$ measured along an axis at angle $\\theta$, Lesson 4.12 gives $P(\\uparrow_b) = \\cos^2\\tfrac\\theta2$.',
          '**Substitute.** With $\\theta = 60^\\circ$: $P(\\uparrow_b) = \\cos^2 30^\\circ = \\tfrac34$.',
          '**Compare.** Before anyone measures, Bob’s chance of up along any axis is $\\tfrac12$ (Lesson 8.1). Knowing Alice’s result changes the odds to $\\tfrac34$. Bob, who does not know her result, still sees $\\tfrac12$ overall: $\\tfrac12\\cdot\\tfrac34 + \\tfrac12\\cdot\\tfrac14 = \\tfrac12$.'
        ],
        takeaway: 'Alice’s result updates what can be predicted about Bob’s spin; Bob’s own statistics do not change. That combination, sharp predictions with no usable signal, is exactly what the EPR argument works with.'
      },
      {
        title: 'The original EPR pair',
        prompt: 'In the 1935 paper the two particles have a definite separation, $x_1 - x_2 = L$, and a definite total momentum, $p_1 + p_2 = 0$. Show that these two quantities can be definite together, and trace the EPR argument for this pair.',
        steps: [
          '**The question.** Two quantities can be definite together when their operators commute, since commuting observables share a common set of eigenstates (Lesson 3.12). So compute $\\comm{x_1 - x_2}{p_1 + p_2}$.',
          '**Expand.** $\\comm{x_1 - x_2}{p_1 + p_2} = \\comm{x_1}{p_1} + \\comm{x_1}{p_2} - \\comm{x_2}{p_1} - \\comm{x_2}{p_2}$.',
          '**Use the commutators.** For one particle, $\\comm{x}{p} = i\\hbar$; position and momentum of different particles commute. So the sum is $i\\hbar + 0 - 0 - i\\hbar = 0$.',
          '**Alice measures position.** If she finds $x_1$, she can predict with certainty that $x_2 = x_1 - L$.',
          '**Or momentum.** If she finds $p_1$ instead, she can predict with certainty that $p_2 = -p_1$.',
          '**The EPR step.** By locality and the criterion of reality, both $x_2$ and $p_2$ would be elements of reality. But $\\comm{x_2}{p_2} = i\\hbar$, so no state gives particle 2 a definite position and a definite momentum (Lesson 1.12). Hence, they argued, the description is incomplete.',
          '**A caution.** A state with exactly definite $x_1 - x_2$ and $p_1 + p_2$ cannot be normalized, so it is an idealization. Bohm’s spin version avoids this, which is one reason it is the one used today.'
        ],
        takeaway: 'Combinations of two particles can commute even when each particle’s own position and momentum do not. EPR used exactly such a combination: sharp correlations in two incompatible quantities at once.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'After Alice measures',
        prompt: 'Alice and Bob share a singlet. Alice measures her spin along $z$ and gets up. Before Bob does anything, what state is his spin in, according to the measurement rule?',
        choices: ['$\\ket{\\uparrow}$', '$\\ket{\\downarrow}$', '$\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow} - \\ket{\\downarrow}\\big)$', 'It has no state until Bob measures'],
        answer: 1,
        hints: ['Keep only the term of the singlet in which A is up, then rescale.'],
        why: ['That would make the results agree, but along a shared axis the singlet’s results are always opposite.', 'Correct: projecting onto A up leaves $\\ket{\\uparrow}_A\\ket{\\downarrow}_B$.', 'This superposition would leave Bob’s result along $z$ uncertain, but Alice’s result has already removed the term with B up.', 'After Alice’s measurement the pair is a product state, so Bob’s spin does have a state of its own.'],
        solution: 'The singlet is $\\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B - \\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B$. Alice’s result up keeps the first term; dividing by its length leaves $\\ket{\\uparrow}_A\\ket{\\downarrow}_B$. Bob’s spin is down along $z$, so if he measures along $z$ he gets down with certainty.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'Not a premise',
        prompt: 'Which of these is **not** one of the premises of the EPR argument?',
        choices: ['Alice can predict Bob’s result along her axis with certainty', 'Alice’s choice, made far away, cannot change Bob’s particle', 'A quantity that can be predicted with certainty without disturbing the system has a definite value', 'Measurements on one particle can send signals faster than light'],
        answer: 3,
        hints: ['One of these is the opposite of what EPR assumed.'],
        why: ['This is the first premise, perfect correlation, which quantum mechanics supplies.', 'This is locality, the second premise.', 'This is the criterion of reality, the third premise.', 'Correct: EPR assumed locality, the opposite of this.'],
        solution: 'The three premises are perfect correlation, locality, and the criterion of reality. Faster-than-light influence is what locality rules out, and Lesson 8.1 showed that entanglement cannot be used to send signals in any case.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Bob’s odds',
        prompt: 'Alice and Bob share a singlet. Alice measures along $z$ and gets down. Bob then measures along an axis in the $x$–$z$ plane at $120^\\circ$ from $z$. What is the probability that Bob gets up?',
        answer: 0.25, tol: 0.01,
        hints: ['After Alice’s result, Bob’s spin is up along $z$.', 'For a spin up along $z$, $P(\\uparrow_b) = \\cos^2\\tfrac\\theta2$.'],
        solution: 'Alice’s result down leaves Bob’s spin up along $z$. Then $P(\\uparrow_b) = \\cos^2 60^\\circ = 0.25$. Check with Lesson 8.1: the joint probability of Alice down and Bob up at $120^\\circ$ is $\\tfrac12\\cos^2 60^\\circ = \\tfrac18$, and dividing by $P_A(\\downarrow) = \\tfrac12$ gives $\\tfrac14$.'
      },
      {
        id: 'p4', level: 1, type: 'multi', tag: 'The premises',
        prompt: 'Which of these are premises of the EPR argument? Select all that apply.',
        choices: ['Perfect correlation: Alice can predict Bob’s result along her axis with certainty', 'Locality: Alice’s choice cannot change Bob’s particle', 'A criterion of reality: a quantity that can be predicted with certainty, without disturbance, has a definite value', 'Quantum mechanics predicts the singlet’s correlations wrongly', 'The particles exchange signals faster than light'],
        answer: [0, 1, 2],
        hints: ['EPR accepted the predictions of quantum mechanics and questioned only whether they were the whole story.'],
        solution: 'The first three are the premises. EPR did not dispute any prediction of quantum mechanics (the fourth): they used its perfect correlations as a premise. And they assumed locality, the opposite of the fifth. Their conclusion was that the quantum description, though correct, is incomplete.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A tilted axis',
        prompt: 'Alice and Bob share a singlet. Alice measures along $x$ and gets up. Bob then measures along an axis in the $x$–$z$ plane at $60^\\circ$ from $z$ (tilted toward $+x$). What is the probability that Bob gets up?',
        answer: 0.067, tol: 0.05,
        hints: ['After Alice’s result, Bob’s spin points along $-x$.', 'For a spin pointing along a unit vector $\\vu s$, the probability of up along $\\vu n$ is $\\tfrac12(1 + \\vu s\\cdot\\vu n)$, which is $\\cos^2$ of half the angle between them.'],
        solution: 'Alice’s up along $x$ leaves Bob’s spin down along $x$, pointing along $\\vu s = (-1, 0, 0)$. Bob’s axis is $\\vu n = (\\sin 60^\\circ, 0, \\cos 60^\\circ) = (0.866, 0, 0.5)$. So $\\vu s\\cdot\\vu n = -0.866$, the angle between them is $150^\\circ$, and $P(\\uparrow_n) = \\tfrac12(1 - 0.866) = \\cos^2 75^\\circ = 0.067$. Bob almost always gets down: his axis points nearly opposite his spin.'
      },
      {
        id: 'p6', level: 2, type: 'choice', tag: 'Bohr’s reply',
        prompt: 'Which statement best describes Bohr’s reply to EPR?',
        choices: ['He showed that one of the singlet’s predictions is wrong.', 'He argued that what can be predicted depends on the whole experimental arrangement, so values from mutually exclusive arrangements cannot be combined.', 'He proposed that signals travel faster than light between the particles.', 'He agreed that quantum mechanics is incomplete and proposed hidden variables.'],
        answer: 1,
        hints: ['Bohr did not dispute any experimental prediction. He disputed one step of the reasoning.'],
        why: ['Bohr accepted all of quantum mechanics’ predictions.', 'Correct: he found the criterion of reality ambiguous, because Alice’s choice of arrangement decides which predictions are possible.', 'Bohr did not propose any signal between the particles.', 'That was closer to Einstein’s view; Bohr defended the completeness of the quantum description.'],
        solution: 'Bohr agreed that nothing mechanically disturbs Bob’s particle, but argued that the phrase “without in any way disturbing” hides an ambiguity: the arrangement Alice chooses defines which predictions about Bob’s particle can be made at all. Arrangements for $z$ and for $x$ exclude each other, so their values cannot be joined into one picture.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Too far for light',
        prompt: 'Alice and Bob are 450 m apart. What is the longest time, in microseconds, that can pass between Alice’s measurement and Bob’s if no signal moving at the speed of light ($3.00\\times10^8$ m/s) is to connect them?',
        answer: 1.5, tol: 0.01, units: 'μs',
        hints: ['Light covers 450 m in $t = d/c$.'],
        solution: '$t = \\dfrac{450\\ \\text{m}}{3.00\\times10^8\\ \\text{m/s}} = 1.50\\times10^{-6}$ s $= 1.50\\ \\mu$s. If the two measurements happen less than $1.5\\ \\mu$s apart, even light cannot carry news of one to the other in time. Experiments that test locality must meet a condition like this, as Lesson 8.4 describes.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'A local model',
        prompt: 'A source emits pairs in the product state $\\ket{\\uparrow_u}_A\\ket{\\downarrow_u}_B$, where the direction $u$ is chosen at random, uniformly in the $x$–$z$ plane, for each pair. Each pair is opposite along its own axis, but there is no entanglement. Alice and Bob measure along axes in the plane, $60^\\circ$ apart. Find the correlation $E$.',
        answer: -0.25, tol: 0.01,
        hints: ['For one pair, the results are independent, so $E_u = \\expval{A}\\expval{B}$. A spin along $u$ measured along $a$ has $\\expval{A} = \\cos(a - \\phi)$, where $\\phi$ is the angle of $u$; Bob’s spin points the other way, so $\\expval{B} = -\\cos(b - \\phi)$.', 'Average $-\\cos(a - \\phi)\\cos(b - \\phi)$ over $\\phi$, using $\\cos P\\cos Q = \\tfrac12\\big[\\cos(P - Q) + \\cos(P + Q)\\big]$.'],
        solution: 'For a pair with axis angle $\\phi$, $\\expval{A} = \\cos(a - \\phi)$ and $\\expval{B} = -\\cos(b - \\phi)$, and the product state makes the results independent, so $E_\\phi = -\\cos(a - \\phi)\\cos(b - \\phi) = -\\tfrac12\\big[\\cos(a - b) + \\cos(a + b - 2\\phi)\\big]$. Averaging over $\\phi$ kills the second cosine, so $E = -\\tfrac12\\cos(a - b)$. At $60^\\circ$, $E = -\\tfrac12\\cdot\\tfrac12 = -0.25$. At $0^\\circ$ this model gives only $-\\tfrac12$, not $-1$: it cannot even produce the perfect correlation that the EPR argument starts from.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Why entanglement is needed',
        prompt: 'Suppose two spins are in a product state $\\ket{\\phi}_A\\ket{\\chi}_B$. Show that Alice’s result, along any axis, does not change the probability of any result Bob might get. Explain why this means the EPR argument needs an entangled state.',
        hints: ['Write the joint probability of Alice’s result $\\alpha$ and Bob’s result $\\beta$ as the squared size of $\\big(\\bra{\\alpha}_A\\bra{\\beta}_B\\big)\\ket{\\phi}_A\\ket{\\chi}_B$.', 'The amplitude factors into $\\braket{\\alpha}{\\phi}\\braket{\\beta}{\\chi}$.'],
        solution: 'For a product state the joint amplitude factors: $\\big(\\bra{\\alpha}_A\\bra{\\beta}_B\\big)\\ket{\\phi}_A\\ket{\\chi}_B = \\braket{\\alpha}{\\phi}\\braket{\\beta}{\\chi}$, so $P(\\alpha, \\beta) = |\\braket{\\alpha}{\\phi}|^2\\,|\\braket{\\beta}{\\chi}|^2 = P_A(\\alpha)\\,P_B(\\beta)$. The probability of Bob’s result given Alice’s is then $P(\\alpha, \\beta)/P_A(\\alpha) = P_B(\\beta)$, the same as with no knowledge of her result. So Alice learns nothing about Bob from her own measurement: she can predict only what she could have predicted anyway from $\\ket\\chi$. The EPR argument needs Alice’s choice of axis to make Bob’s result along that axis certain, for at least two incompatible axes, and only an entangled state, such as the singlet, gives correlations like that.'
      }
    ],
    keyIdeas: [
      'When Alice measures her half of a singlet, the state projects onto her result: afterward Bob’s spin is in a definite state, opposite to hers along her axis, so she can predict his result along that axis with certainty.',
      'EPR combined perfect correlation, locality, and a criterion of reality to conclude that Bob’s spin carries definite values along every axis before anyone looks. No quantum state allows that, so they argued that quantum mechanics is incomplete.',
      'Bohr replied that what can be predicted depends on the whole experimental arrangement, so values from mutually exclusive arrangements cannot be combined into one picture.',
      'Perfect correlations along a shared axis are predicted both by quantum mechanics and by instructions fixed at the source. Only correlations at other angles can tell the two apart, which Bell showed in 1964.'
    ],
    equations: [
      { label: 'Singlet, each particle labeled', tex: '\\ket{S} = \\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B - \\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B' },
      { label: 'After Alice finds up along z', tex: '\\ket{S} \\;\\longrightarrow\\; \\ket{\\uparrow}_A\\ket{\\downarrow}_B' },
      { label: 'No common eigenstate', tex: '\\comm{S_x}{S_z} = -i\\hbar\\,S_y \\ne 0' },
      { label: 'The original EPR pair', tex: '\\comm{x_1 - x_2}{p_1 + p_2} = 0, \\qquad \\comm{x_2}{p_2} = i\\hbar' }
    ],
    terms: [
      { term: 'EPR argument', def: 'The 1935 argument of Einstein, Podolsky, and Rosen that perfect correlations, together with locality and a criterion of reality, imply definite values that quantum mechanics does not describe, so the theory is incomplete.' },
      { term: 'Locality', def: 'The assumption that a choice or event in one place cannot affect a distant system faster than a signal at the speed of light could.' },
      { term: 'Criterion of reality', def: 'EPR’s sufficient condition: if a quantity can be predicted with certainty without disturbing the system, it corresponds to an element of physical reality.' },
      { term: 'Complete theory', def: 'In EPR’s sense, a theory in which every element of physical reality has a counterpart.' },
      { term: 'Hidden variables', def: 'Extra quantities, beyond the quantum state, that a deeper theory might use to fix measurement results in advance.' },
      { term: 'Complementarity', def: 'Bohr’s view that descriptions requiring mutually exclusive experimental arrangements, such as spin along $z$ and along $x$, cannot be combined into one picture.' }
    ],
    further: [
      'A. Einstein, B. Podolsky, and N. Rosen, *Physical Review* 47, 777 (1935), and N. Bohr’s reply under the same title, *Physical Review* 48, 696 (1935). Both are short and readable.',
      'D. Bohm, *Quantum Theory* (Prentice-Hall, 1951), which introduced the spin version of the argument; and Bohm’s 1952 papers on hidden variables in *Physical Review* 85.',
      'Lesson 8.3 follows John Bell, who in 1964 showed that the question EPR raised has consequences that experiments can test.'
    ]
  });

  // =====================================================================================
  // 8.3  Bell's theorem
  // =====================================================================================
  // shade the directions within 90 degrees of an axis (angle from vertical, clockwise toward +x)
  function halfDisc(g, x, y, r, ang, color, alpha) {
    const ctx = g.ctx, phi = ang - PI / 2;
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, phi - PI / 2, phi + PI / 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function sector(g, x, y, r, a0, a1, color, alpha) { // angles from vertical, clockwise
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0 - PI / 2, a1 - PI / 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const Eqm = th => -Math.cos(th);
  const Eloc = th => -1 + 2 * Math.abs(QM.u8.wrap(th)) / PI;

  QM.lesson({
    id: 'q8l3',
    title: 'Bell’s theorem',
    hook: 'Any theory with local, preset instructions obeys an inequality that quantum mechanics breaks.',
    objectives: [
      'Describe a local hidden-variable theory in symbols: results $A(a, \\lambda)$ and $B(b, \\lambda)$ fixed by the local setting and hidden variables $\\lambda$, with a distribution $\\rho(\\lambda)$ that does not depend on the settings.',
      'Derive the CHSH inequality $|S| \\le 2$ step by step, and name each assumption it uses.',
      'Compute $S$ for the singlet at given settings, show that axes $45^\\circ$ apart give $|S| = 2\\sqrt2$, and explain why a simple local model stops at 2.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.3', title: 'Bell’s theorem', sub: 'Local hidden variables obey an inequality that quantum mechanics breaks' },
        say: ['In nineteen sixty four, John Bell turned the question left open by Einstein, Podolsky, and Rosen into arithmetic.', 'He showed that any theory with local, preset instructions must obey an inequality, and that quantum mechanics breaks it. This lesson derives the inequality slowly.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Local hidden variables, in symbols', 'Four settings and one number, $S$', 'Why every local theory has $|S| \\le 2$', 'A local model that tries, and where it stops', 'The quantum value, $2\\sqrt2$'] },
        say: ['Here is the plan.', 'First, we write down what a local hidden-variable theory is.', 'Then we combine four correlations into one number, S.', 'Next, the heart of the lesson: a proof that every such theory keeps the size of S at most two.', 'Then a simple local model, and how far it gets.', 'Finally, the quantum prediction, which goes past two.'],
        hold: 1
      },
      {
        section: 'Local hidden variables',
        show: {
          type: 'canvas', title: 'Instructions carried from the source',
          setup(g) { const r = QM.u.rng(64); g.state.lam = []; for (let k = 0; k < 120; k++) g.state.lam.push(TAU * r()); },
          draw(g, s) {
            const c = g.c, st = g.state, xA = 250, xB = 1030, xS = 640, y = 300, rad = 72, a = 0, b = 60 * D2R;
            const DT = 1.25, FLY = 1.15, t0 = 0.2;
            const ar = g.alpha(s, 2, 0.6);
            if (ar > 0) { halfDisc(g, xA, y, rad, a, c.purple, 0.32 * ar); halfDisc(g, xB, y, rad, b, c.teal, 0.32 * ar); }
            g.line(xA + rad, y, xB - rad, y, { color: c.grid, width: 2 });
            g.dot(xS, y, { r: 10, color: c.fg2 });
            g.text('source', xS, y + 38, { size: 19, color: c.fg2, align: 'center' });
            analyzer(g, xA, y, rad, a, 'Alice', 1);
            analyzer(g, xB, y, rad, b, 'Bob', 1);
            const lamArrow = (x, lam, col) => g.arrow(x - 13 * Math.sin(lam), y + 13 * Math.cos(lam), x + 15 * Math.sin(lam), y - 15 * Math.cos(lam), { color: col, width: 2.5, head: 9 });
            const nEmit = Math.max(0, Math.floor((s.T - t0) / DT) + 1);
            let last = null;
            for (let k = 0; k < nEmit; k++) {
              const te = t0 + k * DT, lam = st.lam[k % st.lam.length];
              if (s.T < te + FLY) {
                const f = (s.T - te) / FLY;
                [g.lerp(xS, xA + rad + 16, f), g.lerp(xS, xB - rad - 16, f)].forEach(x => { g.dot(x, y, { r: 13, color: '#1B1B20' }); lamArrow(x, lam, c.gold); });
              } else last = { lam: lam, t: te + FLY };
            }
            if (last && s.T - last.t < 0.9) {
              const al = 1 - (s.T - last.t) / 0.9, A = Math.cos(a - last.lam) >= 0 ? 1 : -1, B = Math.cos(b - last.lam) >= 0 ? -1 : 1;
              g.text(A > 0 ? '+' : '−', xA - rad - 36, y + 2, { font: 'heading', size: 54, color: A > 0 ? c.purple : c.teal, align: 'center', alpha: al });
              g.text(B > 0 ? '+' : '−', xB + rad + 36, y + 2, { font: 'heading', size: 54, color: B > 0 ? c.purple : c.teal, align: 'center', alpha: al });
            }
            g.md('lam', 'each pair carries hidden instructions $\\lambda$ (gold arrow)', xS, 190, { size: 23, color: c.gold, alpha: g.alpha(s, 0) });
            g.tex('fa', 'A(a, \\lambda)', xA, y + rad + 46, { size: 30, color: c.fg, alpha: g.alpha(s, 1) });
            g.tex('fb', 'B(b, \\lambda)', xB, y + rad + 46, { size: 30, color: c.fg, alpha: g.alpha(s, 1) });
            g.md('rule', 'Shaded: arrows that make Alice answer $+1$ (purple) and Bob answer $-1$ (teal). With equal settings the answers are always opposite.', 640, 560, { size: 22, color: c.fg2, width: 900, alpha: ar });
          }
        },
        say: ['Here is the kind of theory Einstein, Podolsky, and Rosen hoped for. Each pair leaves the source carrying hidden information, called lambda, that fixes in advance how each particle will answer any measurement.', 'Locality means that Alice’s result depends only on her own setting and lambda, and Bob’s only on his setting and lambda.', 'In this example lambda is a direction, the gold arrow. Alice’s particle answers plus one if her axis is within ninety degrees of the arrow, and Bob’s particle answers the opposite way.']
      },
      {
        show: {
          type: 'eq', title: 'What a local theory predicts',
          lines: [
            { tex: 'A(a, \\lambda) = \\pm 1, \\qquad B(b, \\lambda) = \\pm 1', note: 'each result fixed by its own setting and $\\lambda$', at: 1 },
            { tex: '\\rho(\\lambda) \\ge 0, \\qquad \\int \\rho(\\lambda)\\,\\dd\\lambda = 1', note: 'how often each $\\lambda$ occurs; independent of $a$ and $b$', at: 2 },
            { tex: 'E(a, b) = \\int \\rho(\\lambda)\\,A(a,\\lambda)\\,B(b,\\lambda)\\,\\dd\\lambda', note: 'an average over $\\lambda$ (Lesson M2.3)', at: 3, box: true }
          ]
        },
        say: ['Now in symbols. Let a and b stand for the directions of Alice’s and Bob’s detector axes.', 'Each result is a function of the local setting and lambda, equal to plus one or minus one.', 'Lambda varies from pair to pair, with a probability density rho. The source cannot know which settings will be chosen, so rho does not depend on a or b.', 'The correlation is the average of A times B over lambda: each value times its probability density, integrated, as in Lesson M2.3. Lambda can be as complicated as you like.']
      },
      {
        section: 'Four settings, one number',
        show: {
          type: 'eq', title: 'Two settings on each side', size: 'sm',
          lines: [
            { tex: 'a,\\ a\' \\ \\text{for Alice}, \\qquad b,\\ b\' \\ \\text{for Bob}', note: 'results $A, A\'$ and $B, B\'$', at: 0 },
            { tex: 'S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')', at: 1, box: true },
            { tex: 'S = \\int \\rho\\,\\big[AB - AB\' + A\'B + A\'B\'\\big]\\,\\dd\\lambda', note: 'one integral, one $\\rho$', at: 2 },
            { tex: 'AB - AB\' + A\'B + A\'B\' = A\\,\\big(B - B\'\\big) + A\'\\,\\big(B + B\'\\big)', note: 'factor', at: 3 }
          ]
        },
        say: ['Bell’s idea is to compare several settings. Let Alice choose between two axes, a and its primed partner, and Bob between b and b prime.', 'Combine the four correlations into one number, S: the correlation for a and b, minus the one for a and b prime, plus the two for Alice’s primed axis.', 'All four correlations are integrals with the same density rho, because rho cannot depend on the settings. So S is a single integral of four products. Here capital A is short for Alice’s result with her first axis, and so on.', 'Factor the bracket: A times the difference, B minus B prime, plus A prime times the sum, B plus B prime.']
      },
      {
        show: {
          type: 'canvas', title: 'For one value of $\\lambda$, the bracket is always $\\pm 2$',
          draw(g, s) {
            const c = g.c, xs = [250, 380, 540, 710, 990], y0 = 205, dy = 72;
            const head = ['B', 'B\'', 'B - B\'', 'B + B\'', 'A\\,(B - B\') + A\'\\,(B + B\')'];
            const a0 = g.alpha(s, 0);
            head.forEach((t, j) => g.tex('h' + j, t, xs[j], y0, { size: 28, color: c.fg2, alpha: a0 }));
            g.line(170, y0 + 32, 1180, y0 + 32, { color: c.axis, width: 1.5, alpha: a0 });
            const rows = [
              ['+1', '+1', '0', '+2', '+2A\' = \\pm 2', 1], ['-1', '-1', '0', '-2', '-2A\' = \\pm 2', 1],
              ['+1', '-1', '+2', '0', '+2A = \\pm 2', 2], ['-1', '+1', '-2', '0', '-2A = \\pm 2', 2]
            ];
            rows.forEach((r, i) => {
              const a = g.alpha(s, r[5], 0.5), y = y0 + 32 + (i + 0.62) * dy;
              r.slice(0, 5).forEach((t, j) => {
                const zero = t === '0', col = j < 2 ? c.fg : j === 4 ? c.gold : zero ? c.fg3 : c.fg;
                g.tex('r' + i + '_' + j, t, xs[j], y, { size: 32, color: col, alpha: a });
              });
              if (i < 3) g.line(170, y + dy * 0.38, 1180, y + dy * 0.38, { color: c.grid, width: 1, alpha: a });
            });
            g.tex('fin', '\\text{every } \\lambda:\\quad A\\,(B - B\') + A\'\\,(B + B\') = \\pm 2', 640, 590, { size: 34, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Now fix a single value of lambda. Then A, A prime, B, and B prime are each just plus one or minus one.', 'If B and B prime are equal, their difference is zero and their sum is plus or minus two. The bracket is two A prime, which is plus or minus two.', 'If they are opposite, it is the other way around: the sum is zero, and the bracket is two A, again plus or minus two.', 'So for every lambda, the bracket is exactly plus two or minus two. No other value is possible.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The CHSH inequality',
          lines: [
            { tex: '|S| = \\Big|\\int \\rho\\,(\\pm 2)\\,\\dd\\lambda\\Big| \\le \\int \\rho\\,|\\pm 2|\\,\\dd\\lambda', note: 'the size of an average is at most the average size', at: 1 },
            { tex: '= 2\\int \\rho\\,\\dd\\lambda = 2', note: '$\\rho$ integrates to one', at: 2 },
            { tex: '|S| \\le 2', box: true, size: 52, note: 'Clauser, Horne, Shimony, and Holt, 1969', at: 3 }
          ]
        },
        say: ['Now average over lambda.', 'S is an average of numbers that are each plus two or minus two. The size of an average is never more than the average of the sizes.', 'Every size is two, and rho integrates to one, so the size of S is at most two.', 'This is the CHSH inequality, published in nineteen sixty nine by John Clauser, Michael Horne, Abner Shimony, and Richard Holt. In words: no local hidden-variable theory can push the size of S past two.'],
        hold: 1.5
      },
      {
        show: {
          type: 'cards', title: 'What went into the inequality', cols: 2,
          cards: [
            { k: '01 · Preset results', head: 'Fixed by setting and $\\lambda$', body: 'Each result is $\\pm1$, a function of the local setting and $\\lambda$. Letting $\\lambda$ fix only probabilities gives the same bound.', at: 1 },
            { k: '02 · Locality', head: 'No influence across', body: 'Alice’s result does not depend on Bob’s setting, nor Bob’s on hers.', at: 2 },
            { k: '03 · Free settings', head: 'Settings independent of $\\lambda$', body: 'The density $\\rho(\\lambda)$ is the same whatever settings are chosen.', at: 3 },
            { k: '04 · Not used', head: 'No quantum mechanics', body: 'Nothing about wave functions or the singlet entered. The bound holds for every theory of this kind.', at: 4, accent: true }
          ]
        },
        say: ['Notice exactly what went into this.', 'First, each result is fixed by the local setting and lambda. A worked example shows that letting lambda fix only probabilities gives the same bound.', 'Second, locality: Alice’s result does not depend on Bob’s setting, nor Bob’s on hers.', 'Third, the settings are chosen independently of lambda.', 'And nothing from quantum mechanics was used. The inequality holds for every theory of this kind.'],
        ask: { q: 'Which of these did the CHSH derivation **not** use?', choices: ['Each result is $\\pm1$, fixed by the local setting and $\\lambda$', 'Bob’s result does not depend on Alice’s setting', 'The density $\\rho(\\lambda)$ does not depend on the settings', 'The singlet’s correlation $E = -\\cos\\theta$'], answer: 3, explain: 'The derivation never used quantum mechanics. Its three assumptions describe local hidden-variable theories in general. The quantum correlation $-\\cos\\theta$ enters only afterward, when we ask whether quantum mechanics obeys the inequality.' }
      },
      {
        section: 'A local model',
        show: {
          type: 'canvas', title: 'The example model gives straight lines',
          draw(g, s) {
            const c = g.c, cx = 320, cy = 390, R = 175;
            let th = 60 * D2R;
            if (s.cue >= 2) th = (90 - 70 * Math.cos(0.55 * (s.T - s.cues[2]) + Math.acos(3 / 7))) * D2R;
            halfDisc(g, cx, cy, R, 0, c.purple, 0.3);
            halfDisc(g, cx, cy, R, th, c.teal, 0.3);
            const aw = g.alpha(s, 1, 0.6);
            if (aw > 0) { sector(g, cx, cy, R, -PI / 2, th - PI / 2, c.gold, 0.55 * aw); sector(g, cx, cy, R, PI / 2, th + PI / 2, c.gold, 0.55 * aw); }
            g.circle(cx, cy, R, { color: c.axis, width: 2 });
            g.arrow(cx, cy, cx, cy - R - 26, { color: c.purple, width: 3, head: 14 });
            g.arrow(cx, cy, cx + (R + 26) * Math.sin(th), cy - (R + 26) * Math.cos(th), { color: c.teal, width: 3, head: 14 });
            g.tex('ta', 'a', cx - 20, cy - R - 30, { size: 26, color: c.purple });
            g.tex('tb', 'b', cx + (R + 48) * Math.sin(th), cy - (R + 48) * Math.cos(th), { size: 26, color: c.teal });
            g.md('agree', 'gold: the two answers agree', cx, cy + R + 50, { size: 22, color: c.gold, alpha: aw });
            const F = g.frame(690, 200, 470, 330, [0, 180], [-1.1, 1.1]);
            g.grid(F, { yticks: [-1, 0, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
            const ac = g.alpha(s, 2, 0.8);
            g.fn(F, t => Eloc(t * D2R), { color: c.teal, width: 3 });
            if (ac > 0) g.fn(F, t => Eqm(t * D2R), { color: c.purple, width: 3, alpha: ac });
            const td = th / D2R;
            g.vline(F, td, { color: c.fg3, width: 1 });
            g.dot(F.X(td), F.Y(Eloc(th)), { r: 7, color: c.teal });
            if (ac > 0) g.dot(F.X(td), F.Y(Eqm(th)), { r: 7, color: c.purple, alpha: ac });
            g.tex('eloc', 'E_{\\text{local}}', F.x + 12, F.y - 34, { size: 26, color: c.teal, anchor: 'w' });
            g.tex('eqm', '-\\cos\\theta', F.X(106), F.Y(0.7), { size: 26, color: c.purple, alpha: ac });
            g.text('θ = ' + Math.round(td) + '°', F.x + F.w, F.y + F.h + 52, { font: 'mono', size: 18, color: c.fg2, align: 'right' });
          }
        },
        say: ['How far can a local theory get? Return to the example where lambda is a direction. In purple are the arrows that make Alice answer plus one; in teal, the arrows that make Bob answer minus one.', 'The answers agree only for arrows in the gold wedges, where exactly one region is shaded. Each wedge is as wide as the angle theta between the detectors.', 'So the chance of agreement grows in proportion to theta, and the correlation is a straight line from minus one to plus one. The quantum curve, minus cosine theta, bends away from it.']
      },
      {
        show: {
          type: 'eq', title: 'The local model, line by line',
          lines: [
            { tex: 'P(\\text{agree}) = \\frac{2\\theta}{2\\pi} = \\frac{\\theta}{\\pi}', note: 'every direction of $\\lambda$ equally likely: two wedges of width $\\theta$ out of a full turn', at: 1 },
            { tex: 'E_{\\text{local}} = P(\\text{agree}) - P(\\text{disagree}) = \\frac{\\theta}{\\pi} - \\Big(1 - \\frac{\\theta}{\\pi}\\Big)', at: 2 },
            { tex: 'E_{\\text{local}}(\\theta) = -1 + \\frac{2\\theta}{\\pi}', note: 'for $0 \\le \\theta \\le \\pi$', at: 3, box: true },
            { tex: 'S_{\\text{local}} = -\\tfrac12 - \\big(+\\tfrac12\\big) + \\big(-\\tfrac12\\big) + \\big(-\\tfrac12\\big) = -2', note: 'axes at $0^\\circ, 90^\\circ$ and $45^\\circ, 135^\\circ$', at: 4 }
          ]
        },
        say: ['Here is that straight line in symbols.', 'The two gold wedges together cover an angle of two theta, out of a full turn of two pi. Every direction of lambda is equally likely, so the answers agree with probability theta over pi.', 'The correlation is the probability of agreeing minus the probability of disagreeing: theta over pi, minus one minus theta over pi.', 'That simplifies to minus one plus two theta over pi, a straight line.', 'Now put Alice’s axes at zero and ninety degrees and Bob’s at forty five and one hundred thirty five. The model gives minus one half at forty five degrees, and plus one half at one hundred thirty five.', 'With the minus sign on the second term, S is minus two: exactly at the limit, and no further.']
      },
      {
        section: 'The quantum value',
        show: {
          type: 'eq', title: 'The singlet at the same four settings',
          lines: [
            { tex: 'a = 0^\\circ,\\ a\' = 90^\\circ, \\qquad b = 45^\\circ,\\ b\' = 135^\\circ', note: 'all in one plane', at: 0 },
            { tex: '\\theta_{ab} = 45^\\circ, \\quad \\theta_{ab\'} = 135^\\circ, \\quad \\theta_{a\'b} = 45^\\circ, \\quad \\theta_{a\'b\'} = 45^\\circ', note: 'the angle between each pair of axes', at: 1 },
            { tex: 'S = -\\cos 45^\\circ - \\big(-\\cos 135^\\circ\\big) - \\cos 45^\\circ - \\cos 45^\\circ', note: '$E = -\\cos\\theta$ (Lesson 8.1)', at: 2 },
            { tex: 'S = -4\\cdot\\tfrac{\\sqrt2}{2} = -2\\sqrt2 \\approx -2.83', at: 3, box: true }
          ]
        },
        say: ['Now the quantum prediction, at the same four settings.', 'Three pairs of axes are forty five degrees apart. Only a and b prime are one hundred thirty five degrees apart.', 'Each correlation is minus cosine of its angle, from Lesson 8.1. The second term is subtracted, and cosine of one hundred thirty five degrees is negative, so all four terms push the same way.', 'Each term is minus root two over two, so S is minus two root two, about minus two point eight three. Its size is well past two.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Quantum mechanics goes past 2',
          draw(g, s) {
            const c = g.c, cx = 300, cy = 400, R = 150;
            const ang = [[0, 'a', c.purple], [90, 'a\'', c.purple], [45, 'b', c.teal], [135, 'b\'', c.teal]];
            g.circle(cx, cy, R, { color: c.axis, width: 1.5 });
            ang.forEach(([d, lab, col], i) => {
              const t = d * D2R, al = g.alpha(s, 0, 0.5);
              g.arrow(cx, cy, cx + R * Math.sin(t), cy - R * Math.cos(t), { color: col, width: 3, head: 13, alpha: al });
              g.tex('ax' + i, lab, cx + (R + 30) * Math.sin(t), cy - (R + 30) * Math.cos(t), { size: 28, color: col, alpha: al });
            });
            g.md('sp', 'neighbors $45^\\circ$ apart', cx, cy + R + 52, { size: 22, color: c.fg2, alpha: g.alpha(s, 0) });
            const F = g.frame(660, 190, 500, 320, [0, 180], [-1.1, 1.1]);
            g.grid(F, { yticks: [-1, 0, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
            g.fn(F, t => Eloc(t * D2R), { color: c.teal, width: 2.5 });
            g.fn(F, t => Eqm(t * D2R), { color: c.purple, width: 3 });
            const a1 = g.alpha(s, 1, 0.6);
            [45, 135].forEach(d => {
              g.vline(F, d, { color: c.fg3, width: 1, alpha: a1 });
              g.dot(F.X(d), F.Y(Eqm(d * D2R)), { r: 8, color: c.purple, alpha: a1 });
              g.rect(F.X(d) - 6, F.Y(Eloc(d * D2R)) - 6, 12, 12, { fill: c.teal, alpha: a1 });
            });
            g.md('n45', '$ab,\\ a\'b,\\ a\'b\'$', F.X(45) + 10, F.Y(0.62), { size: 20, color: c.fg2, anchor: 'w', alpha: a1 });
            g.md('n135', '$ab\'$', F.X(135) + 10, F.Y(-0.62), { size: 20, color: c.fg2, anchor: 'w', alpha: a1 });
            const a2 = g.alpha(s, 2, 0.6);
            g.tex('sq', 'S_{\\text{quantum}} = -2\\sqrt2 \\approx -2.83', 910, 572, { size: 27, color: c.purple, alpha: a2 });
            g.tex('sl', 'S_{\\text{local}} = -2', 910, 624, { size: 27, color: c.teal, alpha: a2 });
          }
        },
        say: ['Here are both models at those settings. The four axes sit forty five degrees apart around the circle.', 'At forty five and at one hundred thirty five degrees, the purple quantum curve pulls away from the teal straight line, each time in the direction that makes the size of S larger.', 'So quantum mechanics reaches two root two, while the local model stops at two, the edge of what any local theory allows. The difference comes from the curvature of minus cosine theta.'],
        hold: 1,
        ask: { q: 'An experiment finds $|S| = 2.7$, with an uncertainty far smaller than $0.7$. What must be false?', choices: ['That each result is $+1$ or $-1$', 'At least one assumption behind the inequality: preset local results, locality, or settings independent of $\\lambda$', 'The Born rule', 'Conservation of angular momentum'], answer: 1, explain: 'A value of $|S|$ above 2 means the three assumptions cannot all hold. It does not say which one fails, and the interpretations of quantum mechanics part ways exactly there. Every individual result is still $+1$ or $-1$.' }
      },
      {
        section: 'Running it',
        show: { type: 'sim', title: 'Trials accumulate', sim: 'bell', config: { angles: [0, 90, 45, 135], stageGrowth: 1.7 } },
        say: ['Here is the experiment as a computer runs it. Each trial picks one of the four pairs of settings at random, and draws results both from the quantum predictions, in purple, and from the local model, in teal.', 'The running plot at the lower right keeps the history: over the first few dozen trials both values wander, and nothing is settled.', 'After a few thousand trials, the quantum value sits near minus two point eight, far outside the gray band, while the local model stays at its edge.']
      },
      {
        show: { type: 'big', kicker: 'THE QUANTUM LIMIT', text: 'No quantum state and no choice of settings gives $|S| > 2\\sqrt2$.', sub: 'Boris Tsirelson proved this in 1980; a challenge problem proves it for the singlet. Local theories stop at $2$, quantum mechanics reaches $2\\sqrt2 \\approx 2.83$, and $\\pm1$ results could in principle reach $4$.' },
        say: ['How far past two can quantum mechanics go? Not far. Boris Tsirelson proved in nineteen eighty that no quantum state, and no choice of measurements, gives more than two root two.', 'So there are three limits: two for local theories, two root two for quantum mechanics, and four for any results of plus or minus one.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A local hidden-variable theory fixes each result from the local setting and $\\lambda$, with $\\rho(\\lambda)$ independent of the settings.',
            'For each $\\lambda$, $A(B - B\') + A\'(B + B\') = \\pm 2$, so every such theory has $|S| \\le 2$.',
            'The simple local model reaches $|S| = 2$ at best; its correlation is a straight line in $\\theta$.',
            'The singlet’s $-\\cos\\theta$ gives $|S| = 2\\sqrt2$ with axes $45^\\circ$ apart, the largest value quantum mechanics allows.'
          ]
        },
        say: ['To recap.', 'A local hidden-variable theory fixes each result from the local setting and lambda, with the distribution of lambda independent of the settings.', 'For each lambda, the bracket A times B minus B prime, plus A prime times B plus B prime, is plus or minus two. So every such theory keeps the size of S at most two.', 'The simple local model reaches two at best, because its correlation is a straight line.', 'The singlet reaches two root two with axes forty five degrees apart. Next lesson: how experiments actually tested this, and what they had to rule out.']
      }
    ],
    explore: [
      {
        sim: 'bell', title: 'The CHSH experiment',
        config: { angles: [0, 90, 45, 135], rate: 60 },
        intro: 'Each trial picks one of the four setting pairs at random and draws results two ways: from the singlet’s quantum predictions (purple dots) and from the lecture’s local model (teal squares), in which each pair carries a hidden direction $\\lambda$, equally likely to point anywhere in the plane, Alice answers $+1$ when her axis is within $90^\\circ$ of $\\lambda$, and Bob answers the opposite way. The meter shows the running $S$ with one-standard-error bars; the gray band is everything local theories allow.',
        tasks: [
          'Before you press **Run 1000**, predict the final $S$ for each model at the angles $0, 90, 45, 135$. Then keep running until the quantum error bar is clear of the gray band.',
          'Rotate both of Bob’s axes by $20^\\circ$, to $b = 65^\\circ$ and $b\' = 155^\\circ$. Predict $S$ from the first worked example, $S = -2\\sqrt2\\cos\\delta$, then check.',
          'Choose the preset $0, 60, 30, 90$. Predict both values of $S$ (problems 4 and 5 compute them), then check. Is the violation larger or smaller than with $45^\\circ$ spacing?',
          'Set all four axes to $0$. Predict what both models give, and explain why this choice can never tell them apart.',
          'Hunt by hand for settings where the local model goes beyond 2 by more than its error bar. Explain from the table of brackets why you will not find any.'
        ]
      }
    ],
    examples: [
      {
        title: 'Bob’s analyzers are rotated',
        prompt: 'Alice uses $a = 0^\\circ$ and $a\' = 90^\\circ$. Bob means to use $45^\\circ$ and $135^\\circ$, but both of his axes are rotated by the same small angle $\\delta$: $b = 45^\\circ + \\delta$ and $b\' = 135^\\circ + \\delta$. Find $S$ for the singlet as a function of $\\delta$, and the range of $\\delta$ for which the CHSH inequality is still violated.',
        steps: [
          '**List the angles.** For $0 \\le \\delta \\le 45^\\circ$: $\\theta_{ab} = 45^\\circ + \\delta$, $\\theta_{ab\'} = 135^\\circ + \\delta$, $\\theta_{a\'b} = 45^\\circ - \\delta$, $\\theta_{a\'b\'} = 45^\\circ + \\delta$.',
          '**Write $S$ with $E = -\\cos\\theta$.** $S = -\\cos(45^\\circ + \\delta) + \\cos(135^\\circ + \\delta) - \\cos(45^\\circ - \\delta) - \\cos(45^\\circ + \\delta)$.',
          '**Rewrite the second term.** $135^\\circ + \\delta = 180^\\circ - (45^\\circ - \\delta)$, and $\\cos(180^\\circ - u) = -\\cos u$, so $\\cos(135^\\circ + \\delta) = -\\cos(45^\\circ - \\delta)$.',
          '**Collect.** $S = -2\\big[\\cos(45^\\circ + \\delta) + \\cos(45^\\circ - \\delta)\\big]$.',
          '**Sum to product.** $\\cos(P + Q) + \\cos(P - Q) = 2\\cos P\\cos Q$, so $S = -4\\cos 45^\\circ\\cos\\delta = -2\\sqrt2\\cos\\delta$. The same result holds for negative $\\delta$, since cosine is even.',
          '**When the violation ends.** $|S| > 2$ requires $2\\sqrt2\\cos\\delta > 2$, so $\\cos\\delta > \\tfrac{1}{\\sqrt2}$ and $|\\delta| < 45^\\circ$. A $10^\\circ$ error still gives $|S| = 2\\sqrt2\\cos 10^\\circ = 2.79$.',
          '**Check the ends.** $\\delta = 0$ gives $-2\\sqrt2$. At $\\delta = 45^\\circ$ the axes are $b = 90^\\circ$ and $b\' = 180^\\circ$: the correlations are $0$, $+1$, $-1$, $0$, and $S = 0 - 1 - 1 + 0 = -2$, exactly the bound.'
        ],
        takeaway: 'Rotating one side’s pair of axes multiplies the singlet’s $S$ by $\\cos\\delta$. The violation is robust: small misalignments cost little, because $S$ is flat at its maximum.'
      },
      {
        title: 'Randomness does not help a local theory',
        prompt: 'Suppose $\\lambda$ fixes only the probabilities of each side’s results, not the results themselves. Given $\\lambda$, the two sides are independent, with averages $\\bar A(a, \\lambda)$ and $\\bar B(b, \\lambda)$ between $-1$ and $1$. Show that such a theory still obeys $|S| \\le 2$, and check the random-pairs model of Lesson 8.2.',
        steps: [
          '**Correlation for one $\\lambda$.** The sides are independent given $\\lambda$, so the average of the product is the product of the averages: $E(a, b \\mid \\lambda) = \\bar A(a, \\lambda)\\,\\bar B(b, \\lambda)$.',
          '**The bracket.** As in the lecture, $S = \\int\\rho\\,X\\,\\dd\\lambda$ with $X = \\bar A\\,(\\bar B - \\bar B\') + \\bar A\'\\,(\\bar B + \\bar B\')$, using the shorthand $\\bar A = \\bar A(a, \\lambda)$ and so on.',
          '**Bound each term.** Since $|\\bar A| \\le 1$ and $|\\bar A\'| \\le 1$, $|X| \\le |\\bar B - \\bar B\'| + |\\bar B + \\bar B\'|$.',
          '**A small identity.** For real $x$ and $y$, $|x - y| + |x + y| = 2\\max(|x|, |y|)$: if $x$ and $y$ have the same sign the sum is $|x + y| + \\big||x| - |y|\\big|$, which is twice the larger size, and opposite signs work the same way.',
          '**So $|X| \\le 2$.** With $x = \\bar B$ and $y = \\bar B\'$, both between $-1$ and $1$, $|X| \\le 2\\max(|\\bar B|, |\\bar B\'|) \\le 2$.',
          '**Average.** $|S| \\le \\int\\rho\\,|X|\\,\\dd\\lambda \\le 2$: the same bound as before.',
          '**Check with a model.** The random-pairs model of Lesson 8.2 has $E = -\\tfrac12\\cos\\theta$. At the lecture’s settings it gives $S = \\tfrac12(-2\\sqrt2) = -\\sqrt2 \\approx -1.41$, comfortably inside the bound.'
        ],
        takeaway: 'Local randomness adds nothing: averages between $-1$ and $1$ do no better than preset $\\pm1$ answers. Only giving up locality or setting independence could push $|S|$ past 2.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Local model',
        prompt: 'In the lecture’s local model, $E_{\\text{local}}(\\theta) = -1 + 2\\theta/\\pi$ for $0 \\le \\theta \\le \\pi$. What correlation does it give when the detectors are $120^\\circ$ apart?',
        answer: 0.3333, tol: 0.01,
        hints: ['Convert $120^\\circ$ to $2\\pi/3$ first.'],
        solution: '$E_{\\text{local}} = -1 + 2\\big(\\tfrac{2\\pi}{3}\\big)/\\pi = -1 + \\tfrac43 = \\tfrac13$. The singlet gives $-\\cos 120^\\circ = \\tfrac12$: past $90^\\circ$ the quantum correlation is again stronger than the straight line.'
      },
      {
        id: 'p2', level: 1, type: 'choice', tag: 'What it says',
        prompt: 'Which statement about Bell’s theorem is correct?',
        choices: ['It shows that quantum mechanics allows faster-than-light signals.', 'It shows that no theory with local, preset results and freely chosen settings can reproduce all the predictions of quantum mechanics.', 'It shows that hidden variables of every kind are impossible.', 'Its inequality is derived from the rules of quantum mechanics.'],
        answer: 1,
        hints: ['Ask which assumptions went into the inequality, and whether quantum mechanics was one of them.'],
        why: ['No: each side’s statistics are independent of the other side’s choices (Lesson 8.1), so no signal can be sent.', 'Correct: those theories obey $|S| \\le 2$, and quantum mechanics predicts up to $2\\sqrt2$.', 'No: theories that give up locality, such as Bohm’s, are not ruled out by the theorem.', 'No: the inequality uses only the assumptions of a local hidden-variable theory. Quantum mechanics is what violates it.'],
        solution: 'Bell’s theorem concerns a class of theories: every theory with local, preset results and settings independent of the hidden variables obeys $|S| \\le 2$. Quantum mechanics predicts values up to $2\\sqrt2$, so no theory of that class reproduces it.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'One bracket',
        prompt: 'For one particular pair, the hidden instructions say $A = +1$, $A\' = -1$, $B = -1$, and $B\' = -1$. What is the value of the bracket $A(B - B\') + A\'(B + B\')$?',
        answer: 2, tol: 0.001,
        hints: ['First find $B - B\'$ and $B + B\'$.'],
        solution: '$B - B\' = 0$ and $B + B\' = -2$, so the bracket is $(+1)(0) + (-1)(-2) = 2$. As the table showed, one of the two brackets vanishes and the other gives $\\pm2$.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'The local model elsewhere',
        prompt: 'Alice uses $a = 0^\\circ$ and $a\' = 60^\\circ$, and Bob uses $b = 30^\\circ$ and $b\' = 90^\\circ$, all in one plane. What is $|S|$ for the lecture’s local model, $E_{\\text{local}} = -1 + 2\\theta/\\pi$?',
        answer: 2, tol: 0.001,
        hints: ['The four angles are $\\theta_{ab} = 30^\\circ$, $\\theta_{ab\'} = 90^\\circ$, $\\theta_{a\'b} = 30^\\circ$, $\\theta_{a\'b\'} = 30^\\circ$.', '$E_{\\text{local}}(30^\\circ) = -1 + \\tfrac13 = -\\tfrac23$ and $E_{\\text{local}}(90^\\circ) = 0$.'],
        solution: '$S = -\\tfrac23 - 0 + \\big(-\\tfrac23\\big) + \\big(-\\tfrac23\\big) = -2$, so $|S| = 2$. The straight-line model sits exactly on the bound at these settings too.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Computing S',
        prompt: 'At the same settings as the previous problem ($a = 0^\\circ$, $a\' = 60^\\circ$, $b = 30^\\circ$, $b\' = 90^\\circ$), find $|S|$ for the singlet.',
        answer: 2.598, tol: 0.005,
        hints: ['Use $S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')$ with $E = -\\cos\\theta$.', 'Watch the sign of the second term: $E(a,b\') = -\\cos 90^\\circ = 0$ here.'],
        solution: '$S = -\\cos 30^\\circ - (-\\cos 90^\\circ) - \\cos 30^\\circ - \\cos 30^\\circ = -3\\cos 30^\\circ + 0 = -2.598$. So $|S| = \\tfrac{3\\sqrt3}{2} \\approx 2.60$: a clear violation where the local model reaches only 2, though short of $2\\sqrt2$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'How much misalignment',
        prompt: 'Use the result of the first worked example, $S = -2\\sqrt2\\cos\\delta$, for Bob’s pair of axes rotated by $\\delta$. What is the largest rotation $\\delta$, in degrees, that still gives $|S| \\ge 2.5$?',
        answer: 27.89, tol: 0.005, units: 'degrees',
        hints: ['Solve $2\\sqrt2\\cos\\delta = 2.5$ for $\\delta$.'],
        solution: '$\\cos\\delta = \\dfrac{2.5}{2\\sqrt2} = 0.8839$, so $\\delta = \\arccos 0.8839 = 27.9^\\circ$. A misalignment of nearly $28^\\circ$ still leaves $|S|$ well above the local bound of 2.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Instruction sets',
        prompt: 'A local source sends only two kinds of instruction sets. Kind 1, in 70% of pairs: $A = +1$, $A\' = +1$, $B = -1$, $B\' = +1$. Kind 2, in 30% of pairs: $A = -1$, $A\' = +1$, $B = +1$, $B\' = +1$. Find $S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')$.',
        answer: -0.8, tol: 0.01,
        hints: ['Compute the bracket $A(B - B\') + A\'(B + B\')$ for each kind, then average with weights 0.7 and 0.3.'],
        solution: 'Kind 1: $(+1)(-1 - 1) + (+1)(-1 + 1) = -2$. Kind 2: $(-1)(1 - 1) + (+1)(1 + 1) = +2$. So $S = 0.7(-2) + 0.3(+2) = -0.8$. Directly: $E(a,b) = -1$, $E(a,b\') = 0.7 - 0.3 = 0.4$, $E(a\',b) = -0.7 + 0.3 = -0.4$, $E(a\',b\') = 1$, and $-1 - 0.4 - 0.4 + 1 = -0.8$. Any mixture of instruction sets lands between $-2$ and $2$.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'The quantum limit',
        prompt: 'For the singlet, $E = -\\vu a\\cdot\\vu b$ for any two unit vectors along the detector axes. Bob’s two axes are $60^\\circ$ apart. Alice may choose her two axes freely. What is the largest $|S|$ she can achieve?',
        answer: 2.732, tol: 0.005,
        hints: ['Group the terms: $S = -\\big[\\vu a\\cdot(\\vu b - \\vu b\') + \\vu a\'\\cdot(\\vu b + \\vu b\')\\big]$. A unit vector’s dot product with any vector is at most that vector’s length, with equality when they are parallel.', 'If the angle between $\\vu b$ and $\\vu b\'$ is $\\phi$, then $|\\vu b - \\vu b\'| = 2\\sin\\tfrac\\phi2$ and $|\\vu b + \\vu b\'| = 2\\cos\\tfrac\\phi2$.'],
        solution: 'Grouping, $S = -\\big[\\vu a\\cdot(\\vu b - \\vu b\') + \\vu a\'\\cdot(\\vu b + \\vu b\')\\big]$, so $|S| \\le |\\vu b - \\vu b\'| + |\\vu b + \\vu b\'| = 2\\sin\\tfrac\\phi2 + 2\\cos\\tfrac\\phi2$, with equality when $\\vu a$ points along $\\vu b - \\vu b\'$ and $\\vu a\'$ along $\\vu b + \\vu b\'$. These two directions are perpendicular, since $(\\vu b - \\vu b\')\\cdot(\\vu b + \\vu b\') = 1 - 1 = 0$, so Alice can choose them. With $\\phi = 60^\\circ$: $|S| = 2(\\sin 30^\\circ + \\cos 30^\\circ) = 1 + \\sqrt3 = 2.73$. The largest value over all $\\phi$ is $2\\sqrt2$, at $\\phi = 90^\\circ$, which proves Tsirelson’s limit for the singlet.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'If the source knew the settings',
        prompt: 'Drop only the free-settings assumption: suppose the source learns, before each pair is emitted, which settings Alice and Bob will use. Construct a model with local, preset results that gives $|S| = 4$, and show that neither Alice nor Bob can use it to send a signal.',
        hints: ['For each trial, let the source pick Alice’s result at random, $\\pm1$ with equal odds, and then choose Bob’s result to be equal to or opposite to hers, depending on the pair of settings.', 'Make $E(a,b) = E(a\',b) = E(a\',b\') = -1$ and $E(a,b\') = +1$.'],
        solution: 'For each trial the source knows the pair of settings. It gives Alice’s particle a result $A = \\pm1$ chosen by a fair coin, and Bob’s particle the result $B = -A$ for the setting pairs $(a, b)$, $(a\', b)$, and $(a\', b\')$, but $B = +A$ for $(a, b\')$. Each particle simply carries its result, so the model is local: nothing passes between the sides. Then $E(a,b) = E(a\',b) = E(a\',b\') = -1$ and $E(a,b\') = +1$, so $S = -1 - 1 - 1 - 1 = -4$ and $|S| = 4$. No signaling: Alice’s results are a fair coin whatever the settings, and Bob’s are too, since $B = \\pm A$ with $A$ a fair coin. So neither can learn the other’s setting from their own record. The model shows that the free-settings assumption is essential: if the hidden variables can depend on the settings, Bell’s bound no longer applies. Experiments therefore choose settings with fast random generators, as Lesson 8.4 describes.'
      }
    ],
    keyIdeas: [
      'A local hidden-variable theory fixes each result, $A(a, \\lambda) = \\pm1$ and $B(b, \\lambda) = \\pm1$, from the local setting and hidden variables $\\lambda$, whose distribution $\\rho(\\lambda)$ does not depend on the settings.',
      'With two settings per side, $S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')$. For each $\\lambda$ the bracket $A(B - B\') + A\'(B + B\')$ is exactly $\\pm2$, so every such theory obeys the CHSH inequality $|S| \\le 2$.',
      'The derivation uses only preset local results, locality, and free settings; it uses nothing from quantum mechanics. Local randomness does not help.',
      'The singlet’s correlation $-\\cos\\theta$ curves away from any straight-line local model and reaches $|S| = 2\\sqrt2$ with axes $45^\\circ$ apart, the largest value any quantum state allows.'
    ],
    equations: [
      { label: 'Local correlation', tex: 'E(a, b) = \\int \\rho(\\lambda)\\,A(a,\\lambda)\\,B(b,\\lambda)\\,\\dd\\lambda' },
      { label: 'CHSH combination', tex: 'S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')' },
      { label: 'The key identity', tex: 'A\\,(B - B\') + A\'\\,(B + B\') = \\pm 2' },
      { label: 'Local bound and quantum limit', tex: '|S|_{\\text{local}} \\le 2, \\qquad |S|_{\\text{quantum}} \\le 2\\sqrt2' },
      { label: 'Lecture’s local model', tex: 'E_{\\text{local}}(\\theta) = -1 + \\frac{2\\theta}{\\pi}, \\quad 0 \\le \\theta \\le \\pi' }
    ],
    terms: [
      { term: 'Local hidden-variable theory', def: 'A theory in which each result is fixed in advance by hidden variables $\\lambda$ and the local setting alone, with $\\lambda$ distributed independently of the settings.' },
      { term: 'Bell inequality', def: 'Any inequality on correlations that every local hidden-variable theory must satisfy; Bell gave the first in 1964.' },
      { term: 'CHSH inequality', def: 'The Bell inequality $|E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\')| \\le 2$ of Clauser, Horne, Shimony, and Holt (1969).' },
      { term: 'Measurement independence', def: 'The assumption, also called free settings, that the hidden variables are statistically independent of the settings the experimenters choose.' },
      { term: 'Tsirelson’s bound', def: 'The largest CHSH value quantum mechanics allows, $2\\sqrt2$, proved by Boris Tsirelson in 1980.' }
    ],
    further: [
      'J. S. Bell, *Speakable and Unspeakable in Quantum Mechanics* (Cambridge, 1987; 2nd ed. 2004), which collects Bell’s papers, including the 1964 original.',
      'J. F. Clauser, M. A. Horne, A. Shimony, and R. A. Holt, *Physical Review Letters* 23, 880 (1969), the CHSH paper, written with real experiments in mind.',
      'Lesson 8.4 turns to those experiments: how $S$ is estimated from counts, and the loopholes that took until 2015 to close.'
    ]
  });

  // =====================================================================================
  // 8.4  Testing Bell
  // =====================================================================================
  // a polarization analyzer: a circle with a transmission axis drawn as a line through it (angle from vertical)
  function polarizer(g, x, y, r, ang, col, a, w) {
    g.line(x - r * Math.sin(ang), y + r * Math.cos(ang), x + r * Math.sin(ang), y - r * Math.cos(ang), { color: col, width: w || 3, alpha: a });
  }

  QM.lesson({
    id: 'q8l4',
    title: 'Testing Bell',
    hook: 'The experiments, the loopholes, and what they settled.',
    objectives: [
      'Estimate a correlation and $S$ from coincidence counts, with standard errors, and estimate how many trials a clear violation needs.',
      'Describe the main experiments, from Freedman and Clauser in 1972 to the loophole-free tests of 2015, and what each one added.',
      'Explain the locality, detection, and free-choice loopholes, and state what the experiments rule out and what they leave open.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.4', title: 'Testing Bell', sub: 'The experiments, the loopholes, and what they settled' },
        say: ['Bell’s theorem turned a dispute about interpretation into a number that can be measured.', 'This lesson follows the experiments: how S is estimated from counts, the gaps in the early tests, and how those gaps were closed.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['From counts to a correlation, with an error bar', 'How many trials a violation needs', 'The first experiments, with photons', 'Loopholes, and the tests that closed them', 'What is ruled out, and what is not'] },
        say: ['Here is the plan.', 'First, how an experiment turns counts into a correlation, with an error bar.', 'Then how many trials a clear violation needs.', 'Next, the first experiments, which used photons.', 'Then the loopholes that early experiments left open, and the tests that closed them.', 'Finally, what all this rules out, and what it leaves open.'],
        hold: 1
      },
      {
        section: 'From counts to S',
        show: {
          type: 'eq', title: 'From counts to a correlation',
          lines: [
            { tex: 'N_{++},\\quad N_{+-},\\quad N_{-+},\\quad N_{--}', note: 'pairs giving each combination, for one pair of settings', at: 1 },
            { tex: 'E = \\frac{N_{++} + N_{--} - N_{+-} - N_{-+}}{N}', note: 'matches count $+1$, mismatches $-1$', at: 2, box: true },
            { tex: 'E = \\frac{289 + 301 - 1712 - 1698}{4000} = \\frac{-2820}{4000} = -0.705', note: 'an example run', at: 3 }
          ]
        },
        say: ['An experiment does not measure a correlation directly. It counts.', 'For one pair of settings, it records how many pairs gave plus plus, plus minus, minus plus, and minus minus.', 'The correlation is the average of the product of the two results. Matches contribute plus one and mismatches minus one, so E is the number of matches minus the number of mismatches, over the total.', 'For example, a run of four thousand pairs with five hundred ninety matches and three thousand four hundred ten mismatches gives minus two thousand eight hundred twenty over four thousand, or minus zero point seven zero five.']
      },
      {
        show: {
          type: 'eq', title: 'How uncertain is the estimate?', size: 'sm',
          lines: [
            { tex: '\\sigma^2 = \\expval{(AB)^2} - \\expval{AB}^2 = 1 - E^2', note: 'one trial; $(AB)^2 = 1$ always (Lesson M2.2)', at: 1 },
            { tex: '\\sigma_E^2 = \\frac{N\\sigma^2}{N^2} = \\frac{1 - E^2}{N}, \\qquad \\sigma_E = \\sqrt{\\frac{1 - E^2}{N}}', note: 'independent trials: variances add', at: 2, box: true },
            { tex: '\\sigma_E = \\sqrt{\\frac{1 - 0.705^2}{4000}} = 0.011', note: 'the example run', at: 3 },
            { tex: '\\sigma_S = \\sqrt{\\sigma_1^2 + \\sigma_2^2 + \\sigma_3^2 + \\sigma_4^2}', note: 'four separate estimates: variances add', at: 4 }
          ]
        },
        say: ['How far can such an estimate wander from the true value? Each trial gives a product of plus or minus one.', 'Recall from Lesson M2.2 that the variance is the average of the square minus the square of the average. The square of the product is always one, so one trial has variance one minus E squared.', 'Independent trials have variances that add, since their cross terms average to zero. Averaging N of them divides the variance by N, so the standard error of E is the square root of one minus E squared, over N.', 'For the example run, that is about zero point zero one one.', 'S combines four estimates from separate trials. Their variances add, so the error of S is the square root of the sum.']
      },
      {
        show: {
          type: 'canvas', title: 'Trials accumulate',
          setup(g) {
            const r = QM.u.rng(2015), NT = 20000, ang = [0, 90, 45, 135].map(d => d * D2R), PR = [[0, 2], [0, 3], [1, 2], [1, 3]];
            const cnt = [0, 1, 2, 3].map(() => new Int32Array(NT + 1)), sq = cnt.map(() => new Int32Array(NT + 1)), sl = cnt.map(() => new Int32Array(NT + 1));
            for (let i = 1; i <= NT; i++) {
              const k = Math.min(3, Math.floor(4 * r())), x = ang[PR[k][0]], y = ang[PR[k][1]];
              const A = r() < 0.5 ? 1 : -1, B = r() < Math.pow(Math.sin((y - x) / 2), 2) ? A : -A;
              const lam = TAU * r(), Al = Math.cos(x - lam) >= 0 ? 1 : -1, Bl = Math.cos(y - lam) >= 0 ? -1 : 1;
              for (let j = 0; j < 4; j++) { cnt[j][i] = cnt[j][i - 1] + (j === k ? 1 : 0); sq[j][i] = sq[j][i - 1] + (j === k ? A * B : 0); sl[j][i] = sl[j][i - 1] + (j === k ? Al * Bl : 0); }
            }
            g.state.d = { cnt: cnt, sq: sq, sl: sl, NT: NT };
            g.state.est = (n, sums) => {
              let S = 0, v = 0; const sg = [1, -1, 1, 1];
              for (let j = 0; j < 4; j++) { const m = cnt[j][n]; if (!m) return null; const E = sums[j][n] / m; S += sg[j] * E; v += Math.max(1 - E * E, 1 / m) / m; }
              return { S: S, e: Math.sqrt(v) };
            };
          },
          draw(g, s) {
            const c = g.c, st = g.state;
            const lgN = Math.min(Math.log10(st.d.NT), 0.95 + 0.22 * Math.max(0, s.T - 0.3)), n = Math.floor(Math.pow(10, lgN));
            const F = g.frame(150, 172, 640, 410, [1, 4.3], [-4, 4]);
            g.rect(F.x, F.Y(2), F.w, F.Y(-2) - F.Y(2), { fill: '#17171B' });
            g.grid(F, { yticks: [-4, -2, 0, 2, 4], xticks: [1, 2, 3, 4], fmtX: v => ['', '10', '100', '1000', '10 000'][v] });
            g.hline(F, -2 * Math.SQRT2, { color: c.purple, width: 1.5, alpha: 0.6 });
            g.text('allowed for local theories', F.x + 12, F.Y(1.55), { font: 'mono', size: 15, color: c.fg3 });
            g.text('number of trials', F.x + F.w / 2, F.y + F.h + 48, { size: 19, color: c.fg2, align: 'center' });
            g.tex('sy', 'S', F.x - 50, F.y + F.h / 2, { size: 28, color: c.fg2 });
            const band = (sums, col) => {
              const up = [], lo = [], mid = [];
              for (let k = 0; k <= 140; k++) {
                const lg = 1 + (lgN - 1) * k / 140, m = Math.floor(Math.pow(10, lg)), e = st.est(m, sums);
                if (!e) continue;
                const X = F.X(lg);
                up.push([X, F.Y(Math.min(4, e.S + e.e))]); lo.push([X, F.Y(Math.max(-4, e.S - e.e))]); mid.push([X, F.Y(Math.max(-4, Math.min(4, e.S)))]);
              }
              if (mid.length < 2) return;
              g.poly(up.concat(lo.reverse()), { fill: col, alpha: 0.18, close: true });
              g.poly(mid, { color: col, width: 2.5 });
            };
            band(st.d.sq, c.purple);
            band(st.d.sl, c.teal);
            const eq = st.est(n, st.d.sq), el = st.est(n, st.d.sl);
            g.text(n.toLocaleString('en-US') + ' trials', 1040, 214, { font: 'mono', size: 20, color: c.fg, align: 'center' });
            const row = (y, lab, e, col) => { g.text(lab, 850, y, { font: 'heading', size: 22, color: col }); g.text(e ? (e.S < 0 ? '−' : '') + Math.abs(e.S).toFixed(2) + ' ± ' + e.e.toFixed(2) : '—', 1205, y, { font: 'mono', size: 21, color: col, align: 'right' }); };
            row(290, 'quantum S', eq, c.purple);
            row(340, 'local model S', el, c.teal);
            if (eq) g.md('z', '$|S| - 2 = ' + (Math.abs(eq.S) - 2).toFixed(2) + '$, or **' + ((Math.abs(eq.S) - 2) / eq.e).toFixed(0) + '** standard errors', 1030, 430, { size: 21, color: c.fg2, width: 300, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Here are runs of growing length, with the quantum predictions in purple and the local model of Lesson 8.3 in teal. Each shaded band reaches one standard error above and below.', 'After a few dozen trials the bands overlap the gray region and nothing is settled. The bands shrink like one over the square root of the number of trials.', 'After about ten thousand trials, the quantum estimate sits near minus two point eight, dozens of standard errors beyond the local limit. Statistics were never the hard part.'],
        hold: 1,
        ask: { q: 'At the best settings, each correlation has $|E| = 1/\\sqrt2$. About how many trials per setting pair put the expected $|S| = 2\\sqrt2$ five standard errors above 2?', choices: ['About 7', 'About 70', 'About 7000', 'About a million'], answer: 1, explain: 'Each $\\sigma_E^2 = (1 - \\tfrac12)/N = 1/(2N)$, so $\\sigma_S = \\sqrt{4/(2N)} = \\sqrt{2/N}$. Requiring $5\\sqrt{2/N} \\le 2\\sqrt2 - 2 = 0.83$ gives $N \\ge 50/0.686 \\approx 73$ per setting pair, under 300 trials in all.' }
      },
      {
        section: 'The first experiments',
        show: {
          type: 'canvas', title: 'Photons: every angle is halved',
          draw(g, s) {
            const c = g.c, y = 330, R = 112, a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            [[330, 'spin one half'], [950, 'photon polarization']].forEach(([x, lab], i) => {
              g.circle(x, y, R, { color: c.axis, width: 1.5, alpha: a0 });
              g.text(lab, x, y - R - 62, { font: 'heading', size: 24, color: c.fg, align: 'center', alpha: a0 });
            });
            // spin: up and down, 180 degrees apart
            g.arrow(330, y, 330, y - R + 6, { color: c.purple, width: 4, head: 15, alpha: a1 });
            g.arrow(330, y, 330, y + R - 6, { color: c.teal, width: 4, head: 15, alpha: a1 });
            g.text('up', 352, y - R + 22, { font: 'heading', size: 20, color: c.purple, alpha: a1 });
            g.text('down', 352, y + R - 18, { font: 'heading', size: 20, color: c.teal, alpha: a1 });
            g.md('s180', 'orthogonal states $180^\\circ$ apart', 330, y + R + 40, { size: 22, color: c.fg2, alpha: a1 });
            // photon: horizontal and vertical, 90 degrees apart
            polarizer(g, 950, y, R - 8, PI / 2, c.purple, a1 * (1 - a2), 4);
            polarizer(g, 950, y, R - 8, 0, c.teal, a1 * (1 - a2), 4);
            g.text('H', 950 + R + 14, y + 2, { font: 'heading', size: 22, color: c.purple, alpha: a1 * (1 - a2) });
            g.text('V', 950, y - R - 4, { font: 'heading', size: 22, color: c.teal, align: 'center', alpha: a1 * (1 - a2) });
            g.md('p90', 'orthogonal states $90^\\circ$ apart', 950, y + R + 40, { size: 22, color: c.fg2, alpha: a1 * (1 - a2) });
            // the best photon settings: Alice 0 and 45, Bob 22.5 and 67.5
            [[0, c.purple, 'a'], [45, c.purple, 'a\''], [22.5, c.teal, 'b'], [67.5, c.teal, 'b\'']].forEach(([d, col, lab], i) => {
              const t = d * D2R;
              polarizer(g, 950, y, R - 8, t, col, a2, 3);
              g.tex('pl' + i, lab, 950 + (R + 20) * Math.sin(t), y - (R + 20) * Math.cos(t), { size: 24, color: col, alpha: a2 });
            });
            g.md('best', 'best settings: $22.5^\\circ$ apart', 950, y + R + 40, { size: 22, color: c.gold, alpha: a2 });
            g.tex('ep', 'E_{\\text{photons}}(\\theta) = \\cos 2\\theta', 640, 610, { size: 32, color: c.fg, alpha: a2 });
          }
        },
        say: ['The first tests used pairs of photons. In place of a spin detector, each side has a polarization analyzer, and each photon’s result is recorded as plus one or minus one.', 'Polarization behaves like a spin one half, with one change. Horizontal and vertical, only ninety degrees apart, play the roles of up and down, which are one hundred eighty degrees apart. So every angle is halved.', 'For the photon pairs used, the correlation is cosine of twice the angle between the analyzers, and the best settings are twenty two and a half degrees apart instead of forty five.']
      },
      {
        show: {
          type: 'cards', title: 'The first tests', cols: 2,
          cards: [
            { k: '1972 · BERKELEY', head: 'Stuart Freedman and John Clauser', body: 'Photon pairs emitted by calcium atoms, analyzed with polarizers. The first violation of a Bell-type inequality, in agreement with quantum mechanics.', at: 1 },
            { k: '1981–82 · ORSAY', head: 'Alain Aspect and colleagues', body: 'Brighter sources and two-channel analyzers gave a large, clean violation. In 1982 the settings were switched while the photons were in flight.', at: 2 }
          ]
        },
        say: ['Real experiments followed within a few years.', 'In nineteen seventy two, Stuart Freedman and John Clauser, at Berkeley, measured photon pairs emitted by calcium atoms. They found a violation of a Bell-type inequality, as quantum mechanics predicts.', 'In nineteen eighty one and eighty two, Alain Aspect and his colleagues at Orsay, near Paris, repeated the test with brighter sources and two-channel analyzers. In one experiment they switched the settings while the photons were in flight.']
      },
      {
        section: 'Loopholes',
        show: {
          type: 'cards', title: 'Three loopholes', cols: 3,
          cards: [
            { k: '01 · LOCALITY', head: 'Could the sides communicate?', body: 'Each side’s setting must be chosen, and its result recorded, before light could carry news of the other side’s setting.', at: 1 },
            { k: '02 · DETECTION', head: 'Are the detected pairs typical?', body: 'If detectors miss many particles, the pairs that are detected might be a biased sample of all the pairs.', at: 2 },
            { k: '03 · FREE CHOICE', head: 'Are the settings independent?', body: 'The settings must come from processes that cannot be correlated with the hidden variables.', at: 3 }
          ]
        },
        say: ['Every early test left gaps, called loopholes, through which a local hidden-variable theory could still slip.', 'The locality loophole. If the settings are chosen too early, a signal at the speed of light could coordinate the two sides.', 'The detection loophole. If detectors miss many particles, the pairs that are detected might not be a fair sample of all the pairs.', 'The free-choice loophole. The settings must not be correlated with the hidden variables, so experiments choose them with fast random number generators.']
      },
      {
        show: {
          type: 'canvas', title: 'Locality: no time for a signal',
          draw(g, s) {
            const c = g.c, F = g.frame(260, 150, 761, 410, [-1.3, 1.3], [-0.1, 1.3]);
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6);
            [[-1, 'Alice'], [0, 'source'], [1, 'Bob']].forEach(([x, lab]) => {
              g.line(F.X(x), F.Y(-0.1), F.X(x), F.Y(1.3), { color: c.axis, width: 2, alpha: a0 });
              g.text(lab, F.X(x), F.Y(-0.1) + 22, { font: 'heading', size: 20, color: c.fg2, align: 'center', alpha: a0 });
            });
            g.arrow(F.x - 26, F.Y(0), F.x - 26, F.Y(1.25), { color: c.fg3, width: 2, head: 11, alpha: a0 });
            g.text('time', F.x - 40, F.Y(1.2), { font: 'mono', size: 15, color: c.fg3, align: 'right', alpha: a0 });
            // photons fly out along light lines
            const fly = clamp01((s.T - 0.4) / 1.8);
            g.line(F.X(0), F.Y(0), F.X(-fly), F.Y(fly), { color: c.gold, width: 3, alpha: a0 });
            g.line(F.X(0), F.Y(0), F.X(fly), F.Y(fly), { color: c.gold, width: 3, alpha: a0 });
            g.dot(F.X(0), F.Y(0), { r: 8, color: c.gold, alpha: a0 });
            g.md('ll', 'light travels along the diagonals', F.X(0.5), F.Y(0.22), { size: 20, color: c.gold, anchor: 'w', alpha: a0 * clamp01((s.T - 1.4) / 0.6) });
            // Alice's choice and its future light cone
            const tc = 0.9, grow = s.cue >= 1 ? clamp01(since(s, 1) / 2.5) : 0, top = tc + (1.3 - tc) * grow;
            if (a1 > 0) {
              g.poly([[F.X(-1), F.Y(tc)], [F.X(-1 - (top - tc)), F.Y(top)], [F.X(-1 + (top - tc)), F.Y(top)]], { fill: c.purple, alpha: 0.28 * a1, close: true });
              g.line(F.X(-1), F.Y(tc), F.X(-1 + (top - tc)), F.Y(top), { color: c.purple, width: 2, alpha: a1 });
              g.line(F.X(-1), F.Y(tc), F.X(-1 - (top - tc)), F.Y(top), { color: c.purple, width: 2, alpha: a1 });
              g.dot(F.X(-1), F.Y(tc), { r: 8, color: c.purple, alpha: a1 });
              g.dot(F.X(-1), F.Y(1), { r: 7, color: c.fg, alpha: a1 });
              g.text('choice', F.X(-1) - 14, F.Y(tc) + 6, { font: 'heading', size: 18, color: c.purple, align: 'right', alpha: a1 });
              g.text('result', F.X(-1) - 14, F.Y(1) - 10, { font: 'heading', size: 18, color: c.fg, align: 'right', alpha: a1 });
              g.md('cone', 'everything Alice’s choice could affect lies inside her cone', F.X(-0.5), F.Y(1.2), { size: 20, color: c.purple, anchor: 'w', alpha: a1 });
            }
            if (a2 > 0) {
              g.dot(F.X(1), F.Y(tc), { r: 8, color: c.teal, alpha: a2 });
              g.dot(F.X(1), F.Y(1), { r: 7, color: c.fg, alpha: a2 });
              g.text('Bob’s result', F.X(1) - 14, F.Y(1) - 12, { font: 'heading', size: 18, color: c.fg, align: 'right', alpha: a2 });
              // Bob's labels for the result's position and his own choice sit right of his line, clear of the light line from the source
              g.md('far', 'far outside her cone', F.X(1) + 16, F.Y(1) - 2, { size: 20, color: c.fg, anchor: 'w', alpha: a2 });
              g.text('his choice', F.X(1) + 16, F.Y(tc) + 6, { font: 'heading', size: 18, color: c.teal, alpha: a2 });
            }
            g.md('hist', '1982: settings switched in a regular pattern · 1998, Innsbruck: random settings, 400 m apart', 640, 636, { size: 20, color: c.fg2, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Here is the locality requirement as a picture, with position across and time going up. Light travels along the diagonal lines.', 'Alice chooses her setting just before her photon arrives. Anything her choice could affect lies inside the purple cone, which spreads at the speed of light.', 'Bob records his result long before that cone reaches him. So no signal, at the speed of light or slower, could tell his particle what Alice chose.', 'Aspect’s switches in nineteen eighty two changed in a regular pattern. In nineteen ninety eight, a group in Innsbruck chose the settings at random, with the two sides four hundred meters apart.']
      },
      {
        show: { type: 'sim', title: 'The detection loophole', sim: 'q8Loophole', config: { eta: 1, countAll: false, stageGrowth: 3 }, cues: { 1: { eta: 0.63, at: 1 }, 2: { countAll: true, at: 2 }, 3: { eta: 0.9, at: 3 } } },
        say: ['Now the detection loophole, with a local model built to exploit it. When every particle is detected, the model behaves like the local model of Lesson 8.3, and S sits at minus two.', 'Lower the detection efficiency to sixty three percent, and let the model decide, pair by pair, which particles go undetected. Counting only pairs where both sides detect, it now matches the quantum value.', 'The cure is to count every pair, scoring a missed particle as a definite result. The local model falls back inside the band, but at this efficiency, so does quantum mechanics.', 'Counting every pair, the singlet needs detectors that catch more than about eighty three percent of the particles. At ninety percent the violation returns, and no local model can follow.'],
        hold: 1,
        ask: { q: 'An experiment detects only 10% of the photons, keeps only the pairs where both sides detect, and finds $|S| = 2.7$. Which loophole remains open?', choices: ['Locality', 'Detection', 'Free choice', 'None, since $2.7 > 2$'], answer: 1, explain: 'With most particles missing, a local model could choose which pairs are detected, as the simulation showed. Using coincidences alone requires the extra assumption that the detected pairs are a fair sample.' }
      },
      {
        section: 'Closing the loopholes',
        show: {
          type: 'cards', title: '2015: the loopholes closed together', cols: 3,
          cards: [
            { k: 'DELFT', head: 'Electron spins, 1.3 km apart', body: 'Spins in two diamonds, entangled by detecting photons sent to a station between them. Each successful run gave results on both sides.', at: 1 },
            { k: 'VIENNA', head: 'Entangled photons', body: 'Superconducting detectors efficient enough to beat the detection threshold, with fast random settings.', at: 2 },
            { k: 'BOULDER', head: 'Entangled photons, NIST', body: 'An independent photon experiment closing the same loopholes together.', at: 2 }
          ]
        },
        say: ['In twenty fifteen, three groups closed the locality and detection loopholes in single experiments.', 'In Delft, electron spins in two diamonds, one point three kilometers apart, were entangled by detecting photons sent to a station between them. Each successful run gave a result on both sides, so no particles went missing.', 'In Vienna, and at the National Institute of Standards and Technology in Boulder, groups used entangled photons with superconducting detectors efficient enough to beat the detection threshold.', 'All three used fast random settings, and all three found violations, as quantum mechanics predicts.']
      },
      {
        show: {
          type: 'canvas', title: 'From the inequality to the Nobel Prize',
          draw(g, s) {
            const c = g.c, X = yr => 130 + (yr - 1960) * (1020 / 65), y = 372;
            g.line(X(1960), y, X(2025), y, { color: c.axis, width: 2 });
            const ticks = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
            ticks.forEach(yr => g.line(X(yr), y - 6, X(yr), y + 6, { color: c.axis, width: 1.5 }));
            const ev = [
              [1964, 'Bell', 'the inequality', 0, -1, c.fg2, 160, 0],
              [1969, 'CHSH', 'a testable form', 0, 1, c.fg2, 92, 0],
              [1972, 'Freedman, Clauser', 'first violation, photons', 0, -1, c.purple, 92, 10],
              [1982, 'Aspect and colleagues', 'settings switched in flight', 0, 1, c.purple, 160, 0],
              [1998, 'Innsbruck', 'random settings, 400 m apart', 1, -1, c.sky, 160, 0],
              [2001, 'Trapped ions, NIST', 'nearly every pair detected', 1, 1, c.sky, 92, 0],
              [2015, 'Delft, Vienna, Boulder', 'loopholes closed together', 0, -1, c.teal, 92, -14],
              [2022, 'Nobel Prize', 'Aspect, Clauser, Zeilinger', 2, 1, c.gold, 160, -26]
            ];
            ev.forEach(([yr, head, sub, at, side, col, L, dx], i) => {
              const a = g.alpha(s, at, 0.6);
              if (a <= 0) return;
              const yl = y + side * L;
              g.line(X(yr), y, X(yr), yl - side * 24, { color: col, width: 1.5, alpha: a });
              g.dot(X(yr), y, { r: 8, color: col, alpha: a });
              g.md('h' + i, '**' + head + '** ' + yr, X(yr) + dx, yl - side * 8, { size: 20, color: c.fg, alpha: a });
              g.md('s' + i, sub, X(yr) + dx, yl + side * 20, { size: 18, color: c.fg2, alpha: a });
            });
            // year labels last, each on a patch of background, so the stems of 1969 and 2001 pass behind them
            ticks.forEach(yr => { g.rect(X(yr) - 22, y + 15, 44, 21, { fill: c.bg }); g.text(String(yr), X(yr), y + 26, { font: 'mono', size: 15, color: c.fg3, align: 'center' }); });
          }
        },
        say: ['Here is the whole story on one line, from Bell’s paper in nineteen sixty four to the loophole-free tests of twenty fifteen.', 'Along the way, the nineteen ninety eight test in Innsbruck closed the locality loophole for photons, and a two thousand one test with two trapped ions, at the National Institute of Standards and Technology, closed the detection loophole.', 'In twenty twenty two, Alain Aspect, John Clauser, and Anton Zeilinger shared the Nobel Prize in Physics for their experiments with entangled photons.']
      },
      {
        section: 'What it settles',
        show: {
          type: 'cards', title: 'What the experiments settle, and what they do not', cols: 2,
          cards: [
            { k: '01 · RULED OUT', head: 'Local hidden variables', body: 'No theory with preset local results and freely chosen settings matches the observed correlations.', at: 1 },
            { k: '02 · NOT RULED OUT', head: 'Nonlocal hidden variables', body: 'Bohm’s pilot-wave theory, with definite particle positions, reproduces quantum mechanics; its dynamics are nonlocal.', at: 2 },
            { k: '03 · STILL TRUE', head: 'No signaling', body: 'Each side’s statistics are untouched by the other side’s choices, so nothing usable travels faster than light.', at: 3 },
            { k: '04 · OPEN', head: 'Which assumption gives way', body: 'Preset results, locality, or free settings: the interpretations of quantum mechanics differ on which to give up.', at: 4, accent: true }
          ]
        },
        say: ['So what has been settled?', 'Local hidden variables are ruled out: no theory with preset local results and freely chosen settings matches the data.', 'Hidden variables as such are not. Bohm’s pilot-wave theory reproduces quantum mechanics with definite particle positions, at the price of explicitly nonlocal dynamics.', 'No signaling still holds: each side’s statistics are untouched by the other side’s choices.', 'And a choice remains. Some assumption of the classical picture has to give way, and the interpretations of quantum mechanics differ on which one. The next lesson meets them.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A correlation is estimated from counts, $E = (N_{\\text{same}} - N_{\\text{opposite}})/N$, with standard error $\\sqrt{(1 - E^2)/N}$; a few hundred trials suffice in principle.',
            'Photon experiments since 1972 violate the CHSH inequality, as quantum mechanics predicts; for photons, analyzer angles are halved.',
            'The locality and detection loopholes were closed one at a time, and then together in 2015, with fast random settings.',
            'Local hidden variables with free settings are ruled out. Which classical assumption fails is a question of interpretation.'
          ]
        },
        say: ['To recap.', 'A correlation is estimated from counts, matches minus mismatches over the total, with a standard error of root one minus E squared over N. A few hundred trials suffice in principle.', 'Photon experiments since nineteen seventy two violate the CHSH inequality, as quantum mechanics predicts.', 'The locality and detection loopholes were closed one at a time, and then together in twenty fifteen, with fast random settings.', 'Local hidden variables with freely chosen settings are ruled out. Which classical assumption fails is a question of interpretation, the subject of the next lesson.']
      }
    ],
    explore: [
      {
        sim: 'q8Loophole', title: 'The detection loophole',
        config: { eta: 1, countAll: false, rate: 200 },
        intro: 'A CHSH test at the best settings, run on two sources at once: the singlet (purple), with detectors that catch each particle with probability $\\eta$, and a local hidden-variable model (teal) that decides, pair by pair, which of its particles go undetected. Every particle in the model answers using only its own setting and its hidden instructions, and each side detects a fraction $\\eta$ of its particles for both settings. Choose whether $S$ uses only the pairs where both sides detect, or every pair, with a missed particle scored as $+1$ for Alice and $-1$ for Bob.',
        tasks: [
          'With $\\eta = 1$ and **Both detected**, predict $S$ for each source, then run until the error bars are small.',
          'Lower $\\eta$ to $0.63$. Predict what happens to the local model’s $S$, then run. Which assumption about the detected pairs lets a local model look quantum?',
          'Switch to **Every pair** at $\\eta = 0.63$. Predict both values of $S$ from the curves, then check. Why can no local model pass 2 when every pair is counted?',
          'Still counting every pair, find by trying the efficiency where the singlet’s $S$ crosses $-2$. Compare with $2(\\sqrt2 - 1) \\approx 0.83$ from problem 8.',
          'At $\\eta = 0.75$, run a few thousand trials and read **Alice detects**: the fraction of her particles detected with setting $a$, then with $a\'$. Predict the two numbers first. Why does this leave Alice, looking only at her own record, no clue to the model’s strategy?'
        ]
      }
    ],
    examples: [
      {
        title: 'Reading a CHSH run',
        prompt: 'A CHSH run at the best settings records 3000 pairs for each setting pair. The counts $(N_{++}, N_{+-}, N_{-+}, N_{--})$ are: for $(a,b)$, $(221, 1268, 1282, 229)$; for $(a,b\')$, $(1302, 207, 213, 1278)$; for $(a\',b)$, $(240, 1260, 1275, 225)$; for $(a\',b\')$, $(210, 1290, 1275, 225)$. Find $S$, its standard error, and how many standard errors it lies beyond the local bound.',
        steps: [
          '**First correlation.** For $(a,b)$: matches $221 + 229 = 450$, mismatches $1268 + 1282 = 2550$, so $E = \\dfrac{450 - 2550}{3000} = -0.700$.',
          '**The other three.** The same way: $E(a,b\') = \\dfrac{2580 - 420}{3000} = +0.720$, $E(a\',b) = \\dfrac{465 - 2535}{3000} = -0.690$, $E(a\',b\') = \\dfrac{435 - 2565}{3000} = -0.710$.',
          '**Combine.** $S = E(a,b) - E(a,b\') + E(a\',b) + E(a\',b\') = -0.700 - 0.720 - 0.690 - 0.710 = -2.820$.',
          '**Error of each correlation.** $\\sigma = \\sqrt{(1 - E^2)/3000}$: for $E = -0.700$, $\\sqrt{0.51/3000} = 0.0130$; likewise $0.0127$, $0.0132$, and $0.0129$.',
          '**Error of $S$.** The four estimates come from separate trials, so $\\sigma_S = \\sqrt{0.0130^2 + 0.0127^2 + 0.0132^2 + 0.0129^2} = 0.0259$.',
          '**Beyond the bound.** $\\dfrac{|S| - 2}{\\sigma_S} = \\dfrac{0.820}{0.0259} \\approx 32$ standard errors.',
          '**Against quantum mechanics.** The prediction $2\\sqrt2 = 2.828$ differs from $2.820$ by $0.008$, about a third of a standard error: full agreement.'
        ],
        takeaway: 'Turn counts into correlations with matches minus mismatches over the total, give each one the error $\\sqrt{(1 - E^2)/N}$, and add the four variances. A few thousand pairs per setting put the violation dozens of standard errors past the local bound.'
      },
      {
        title: 'Choosing photon settings',
        prompt: 'A photon experiment uses pairs with $E(\\theta) = \\cos 2\\theta$, where $\\theta$ is the angle between the two analyzers. Find $S$ for the settings $a = 0^\\circ$, $a\' = 45^\\circ$, $b = 22.5^\\circ$, $b\' = 67.5^\\circ$. Then find $S$ if someone copied the spin settings $0^\\circ$, $90^\\circ$, $45^\\circ$, $135^\\circ$ by mistake.',
        steps: [
          '**Angles between analyzers.** $\\theta_{ab} = 22.5^\\circ$, $\\theta_{ab\'} = 67.5^\\circ$, $\\theta_{a\'b} = 22.5^\\circ$, $\\theta_{a\'b\'} = 22.5^\\circ$.',
          '**Double them.** $E = \\cos 2\\theta$ gives $\\cos 45^\\circ = 0.707$ for the three $22.5^\\circ$ pairs and $\\cos 135^\\circ = -0.707$ for $(a, b\')$.',
          '**Combine.** $S = 0.707 - (-0.707) + 0.707 + 0.707 = 4(0.707) = 2\\sqrt2 \\approx 2.83$.',
          '**Compare with spins.** These are the spin settings with every angle halved, as expected. The sign of $S$ is positive here because this photon state gives the same result at $\\theta = 0$, where the singlet gives opposite results; only $|S|$ matters.',
          '**The mistake.** With $0^\\circ, 90^\\circ, 45^\\circ, 135^\\circ$, the angles are $45^\\circ, 135^\\circ, 45^\\circ, 45^\\circ$, and doubling gives $\\cos 90^\\circ = 0$ and $\\cos 270^\\circ = 0$ for every term.',
          '**Result.** $S = 0$: the violation disappears completely. For photons, analyzers $45^\\circ$ apart are already as unrelated as spin axes $90^\\circ$ apart.'
        ],
        takeaway: 'Polarization doubles angles: orthogonal photon states are $90^\\circ$ apart, not $180^\\circ$. Spin settings carry over to photons only after halving every angle.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'Counts to E',
        prompt: 'For one pair of settings, a run gives $N_{++} = 120$, $N_{+-} = 380$, $N_{-+} = 370$, and $N_{--} = 130$. Estimate the correlation $E$.',
        answer: -0.5, tol: 0.01,
        hints: ['Matches are $N_{++} + N_{--}$; mismatches are $N_{+-} + N_{-+}$.'],
        solution: 'Matches: $120 + 130 = 250$. Mismatches: $380 + 370 = 750$. Total: $1000$. So $E = (250 - 750)/1000 = -0.50$. For the singlet this is the value at $\\theta = 60^\\circ$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Its error bar',
        prompt: 'A correlation estimated from $N = 1000$ pairs is $E = -0.50$. What is its standard error?',
        answer: 0.0274, tol: 0.02,
        hints: ['$\\sigma_E = \\sqrt{(1 - E^2)/N}$.'],
        solution: '$\\sigma_E = \\sqrt{(1 - 0.25)/1000} = \\sqrt{0.00075} = 0.027$. So the run gives $E = -0.50 \\pm 0.03$. Quadrupling the number of pairs would halve the error.'
      },
      {
        id: 'p3', level: 1, type: 'choice', tag: 'Which loophole?',
        prompt: 'In a test, the two analyzers are 3 m apart, and their settings are changed by hand once a minute. Which loophole does this leave open most obviously?',
        choices: ['Locality', 'Detection', 'None of them', 'Only free choice, never locality'],
        answer: 0,
        hints: ['How long does light take to cross 3 m, compared with a minute?'],
        why: ['Correct: light crosses 3 m in 10 ns, so there is ample time for a signal to coordinate the two sides between setting changes.', 'Nothing in the description concerns how many particles are detected.', 'Settings that stay fixed for a minute leave the sides far from spacelike separated.', 'Slow, hand-made choices weaken the free-choice condition too, but the obvious gap is locality.'],
        solution: 'Light takes about $3\\ \\text{m}/(3\\times10^8\\ \\text{m/s}) = 10$ ns to cross between the analyzers, while each setting stays fixed for a minute. Information about one side’s setting could easily reach the other side, so the locality loophole is wide open.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Photon correlations',
        prompt: 'For the photon pairs in the lecture, $E(\\theta) = \\cos 2\\theta$. What is $E$ when the two analyzers are $30^\\circ$ apart?',
        answer: 0.5, tol: 0.01,
        hints: ['Double the angle first.'],
        solution: '$E = \\cos 60^\\circ = 0.5$. A spin pair would need its axes $60^\\circ$ apart to reach the same size of correlation: every photon angle counts double.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'How significant',
        prompt: 'Each of the four correlations in a CHSH run is estimated from 2500 pairs, and each has $|E| = 0.70$. The run gives $|S| = 2.80$. How many standard errors is $|S|$ above the local bound of 2?',
        answer: 28, tol: 0.02,
        hints: ['Each $\\sigma_E = \\sqrt{(1 - 0.49)/2500}$.', '$\\sigma_S = \\sqrt{4\\sigma_E^2} = 2\\sigma_E$.'],
        solution: '$\\sigma_E = \\sqrt{0.51/2500} = 0.01428$, so $\\sigma_S = 2(0.01428) = 0.0286$. Then $(2.80 - 2)/0.0286 = 28$ standard errors. Statistics settle the question easily; the experimental difficulty lies in the loopholes.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A timing budget',
        prompt: 'Two stations are 1.2 km apart. At each one, choosing the setting and recording the result takes $3.0\\ \\mu$s. Both sides start their choices at nearly the same time, but one may start slightly after the other. What is the largest delay, in microseconds, between the two starts for which neither side’s choice can influence the other side’s result by any signal at the speed of light ($3.00\\times10^8$ m/s)?',
        answer: 1, tol: 0.02, units: 'μs',
        hints: ['Light needs $1200/(3.00\\times10^8)$ s to cross between the stations.', 'If Alice starts at time 0 and Bob at time $\\Delta$, Bob’s result comes at $\\Delta + 3.0\\ \\mu$s, and it must come before light from Alice’s choice arrives.'],
        solution: 'Light crosses in $t_L = 1200/(3.00\\times10^8)$ s $= 4.00\\ \\mu$s. If Alice starts first at time 0 and Bob at $\\Delta$, Bob’s result is recorded at $\\Delta + 3.0\\ \\mu$s, and it must come before $4.00\\ \\mu$s, when light from Alice’s choice could arrive. So $\\Delta < 1.0\\ \\mu$s. (Bob’s choice reaching Alice is no problem: it arrives at $\\Delta + 4.0\\ \\mu$s, after her result at $3.0\\ \\mu$s.) Real tests also add margins for the electronics and for the moment the pair is created.'
      },
      {
        id: 'p7', level: 2, type: 'multi', tag: 'Who closed what',
        prompt: 'Which statements are accurate? Select all that apply.',
        choices: ['Freedman and Clauser’s 1972 experiment closed the locality loophole.', 'Aspect and colleagues switched the settings while the photons were in flight.', 'A 2001 experiment with two trapped ions closed the detection loophole.', 'The 2015 experiments closed the locality and detection loopholes in single experiments.', 'The 2022 Nobel Prize was awarded for showing that signals can travel faster than light.'],
        answer: [1, 2, 3],
        hints: ['Match each experiment to the gap it addressed. Recall what no-signaling says.'],
        solution: 'The second, third, and fourth are accurate. The 1972 experiment used fixed settings, so it left locality open. The 2022 prize recognized experiments with entangled photons establishing the violation of Bell inequalities; those experiments, like quantum mechanics itself, allow no faster-than-light signal.'
      },
      {
        id: 'p8', level: 3, type: 'numeric', tag: 'Efficiency threshold',
        prompt: 'Count every pair, scoring a missed particle as $+1$ for Alice and $-1$ for Bob. For the singlet at the best settings, with each particle detected independently with probability $\\eta$, this gives $|S| = 2\\sqrt2\\,\\eta^2 + 2(1 - \\eta)^2$. What is the smallest efficiency $\\eta$ that gives $|S| > 2$?',
        answer: 0.8284, tol: 0.003,
        hints: ['Set $2\\sqrt2\\,\\eta^2 + 2(1 - \\eta)^2 = 2$ and expand.', 'You should reach $\\eta\\big[(\\sqrt2 + 1)\\eta - 2\\big] = 0$.'],
        solution: '**Where the formula comes from.** With every pair counted, a correlation gets $\\eta^2E$ from pairs where both sides detect. When only one side misses, the other side’s result is a fair coin on its own, so those pairs average to zero. When both miss, with probability $(1 - \\eta)^2$, the product is $(+1)(-1) = -1$. So each correlation becomes $\\eta^2E - (1 - \\eta)^2$, and with the signs $+, -, +, +$ in $S$ the misses add $-2(1 - \\eta)^2$: $S = -2\\sqrt2\\,\\eta^2 - 2(1 - \\eta)^2$.\n\n**The threshold.** Set $|S| = 2$, divide by 2, and expand: $\\sqrt2\\,\\eta^2 + 1 - 2\\eta + \\eta^2 = 1$, so $(\\sqrt2 + 1)\\eta^2 - 2\\eta = 0$. Apart from $\\eta = 0$, the root is $\\eta = \\dfrac{2}{\\sqrt2 + 1} = 2(\\sqrt2 - 1) = 0.828$. Detectors must catch more than about 83 percent of the particles before this test can rule out local models without the fair-sampling assumption. (Other inequalities, with suitably chosen states, lower the threshold to two thirds, which is what made the 2015 photon tests possible.)'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Why counting every pair works',
        prompt: 'Explain why the CHSH bound $|S| \\le 2$ holds for every local hidden-variable model, even one that controls which of its particles are detected, provided that every pair is counted and a missed particle is scored as a definite result ($+1$ for Alice, $-1$ for Bob).',
        hints: ['In a local model, whether Alice’s particle is detected can depend only on her setting and $\\lambda$.', 'Define a new result $\\tilde A(a, \\lambda)$ that equals Alice’s result when she detects and $+1$ when she does not.'],
        solution: 'In a local model, whether Alice’s particle is detected, and what it answers if it is, can depend only on her setting $a$ and the hidden variables $\\lambda$. So the scored result $\\tilde A(a, \\lambda)$, equal to her answer when she detects and $+1$ when she does not, is itself a function of $a$ and $\\lambda$ with values $\\pm1$. The same holds for Bob’s scored result $\\tilde B(b, \\lambda)$, with $-1$ for a miss. Counting every pair, the correlations are $\\int\\rho\\,\\tilde A\\tilde B\\,\\dd\\lambda$, exactly the form used in Lesson 8.3, so the bracket argument gives $|S| \\le 2$. A model can exploit missing detections only when the missing pairs are thrown away, which is why using coincidences alone needs the fair-sampling assumption.'
      }
    ],
    keyIdeas: [
      'Experiments count: a correlation is estimated as (matches − mismatches)/total, with standard error $\\sqrt{(1 - E^2)/N}$, and the four variances add for $S$. A few hundred trials are enough statistically.',
      'Photon tests use polarization, where every angle is halved: $E = \\cos 2\\theta$ for the pairs used, with the best settings $22.5^\\circ$ apart.',
      'Early tests left loopholes: locality (settings fixed too early), detection (a biased sample of detected pairs), and free choice (settings correlated with hidden variables). The locality and detection loopholes were closed one at a time, and then together in 2015, with fast random settings to address free choice.',
      'The experiments rule out local hidden variables with freely chosen settings. They do not rule out nonlocal hidden variables, they allow no signaling, and they leave open which classical assumption fails.'
    ],
    equations: [
      { label: 'Correlation from counts', tex: 'E = \\frac{N_{++} + N_{--} - N_{+-} - N_{-+}}{N}' },
      { label: 'Statistical error', tex: '\\sigma_E = \\sqrt{\\frac{1 - E^2}{N}}, \\qquad \\sigma_S = \\sqrt{\\textstyle\\sum_k \\sigma_k^2}' },
      { label: 'Photon pairs', tex: 'E(\\theta) = \\cos 2\\theta' },
      { label: 'Detection threshold (singlet, CHSH, every pair counted)', tex: '\\eta > 2(\\sqrt2 - 1) \\approx 0.83' }
    ],
    terms: [
      { term: 'Coincidence', def: 'A trial in which both detectors register a particle; correlations built only from coincidences rely on the fair-sampling assumption.' },
      { term: 'Locality loophole', def: 'The gap left when each side’s setting is not chosen, and its result recorded, outside the reach of light signals from the other side.' },
      { term: 'Detection loophole', def: 'The gap left when many particles go undetected, so that the detected pairs might be a biased sample; also called the fair-sampling loophole.' },
      { term: 'Free-choice loophole', def: 'The gap left when the settings might be correlated with the hidden variables, which violates measurement independence.' },
      { term: 'Loophole-free test', def: 'A Bell test that closes the locality and detection loopholes in the same experiment, with random settings; first achieved in 2015.' }
    ],
    further: [
      'S. J. Freedman and J. F. Clauser, *Physical Review Letters* 28, 938 (1972); A. Aspect, J. Dalibard, and G. Roger, *Physical Review Letters* 49, 1804 (1982).',
      'The 2015 tests: B. Hensen et al., *Nature* 526, 682 (2015); M. Giustina et al. and L. K. Shalm et al., *Physical Review Letters* 115, 250401 and 250402 (2015).',
      'The Nobel Prize in Physics 2022, awarded to Alain Aspect, John F. Clauser, and Anton Zeilinger; the Nobel Foundation’s scientific background document is a clear history of the field.'
    ]
  });

  // =====================================================================================
  // 8.5  Measurement and decoherence
  // =====================================================================================
  const hash01 = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // an arrow on a circle, angle measured clockwise from straight up
  function dialArrow(g, x, y, r, th, col, a) { g.arrow(x, y, x + r * Math.sin(th), y - r * Math.cos(th), { color: col, width: 4, head: 16, alpha: a }); }

  QM.lesson({
    id: 'q8l5',
    title: 'Measurement and decoherence',
    hook: 'What collapse means is debated, but decoherence explains why everyday objects look classical.',
    objectives: [
      'State the measurement problem: applying the Schrödinger equation to a detector gives a superposition of records, while every experiment shows one result.',
      'Describe the Copenhagen, many-worlds, pilot-wave, and objective-collapse families of interpretations neutrally, and say which of them changes the predictions.',
      'Build the density matrix of a pure state and of a mixture, read probabilities and coherences from it, and show how entanglement with an environment shrinks the coherences.',
      'Estimate a decoherence time from a collision rate, stating the assumptions.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.5', title: 'Measurement and decoherence', sub: 'What collapse means is debated; why everyday objects show no interference is not' },
        say: ['Quantum mechanics has two rules for how a state changes, and they do not obviously fit together.', 'This lesson states that puzzle, surveys the main answers without picking a winner, and then shows how the environment hides superpositions from view.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Two rules for how a state changes', 'The measurement problem', 'Four families of answers', 'A new tool: the density matrix', 'Decoherence, and how fast it works'] },
        say: ['Here is the plan.', 'First, the two rules you have been using for how a state changes.', 'Then what goes wrong when the first rule is applied to a detector: the measurement problem.', 'Next, four families of answers, described neutrally.', 'Then a new tool, the density matrix.', 'And finally decoherence: how the environment hides superpositions, and how fast.'],
        hold: 1
      },
      {
        section: 'The measurement problem',
        show: {
          type: 'canvas', title: 'Two rules for how a state changes',
          draw(g, s) {
            const c = g.c, a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), r = 110;
            const L = [340, 350], Rr = [940, 350];
            if (a1 > 0) {
              g.circle(L[0], L[1], r, { color: c.axis, width: 1.5, alpha: a1 });
              const th = 0.8 * (s.T - s.cues[1]);
              for (let k = 0; k < 24; k++) { const t0 = th - 0.06 * (k + 1), t1 = th - 0.06 * k; g.line(L[0] + 0.97 * r * Math.sin(t0), L[1] - 0.97 * r * Math.cos(t0), L[0] + 0.97 * r * Math.sin(t1), L[1] - 0.97 * r * Math.cos(t1), { color: c.purple, width: 3, alpha: 0.55 * a1 * (1 - k / 24) }); }
              dialArrow(g, L[0], L[1], r, th, c.purple, a1);
              g.text('BETWEEN MEASUREMENTS', L[0], 196, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a1 });
              g.md('l1', 'smooth, deterministic, linear', L[0], 500, { size: 23, color: c.fg2, alpha: a1 });
              g.tex('l2', 'i\\hbar\\,\\dfrac{\\partial\\Psi}{\\partial t} = \\Ham\\,\\Psi', L[0], 560, { size: 28, alpha: a1 });
            }
            if (a2 > 0) {
              g.circle(Rr[0], Rr[1], r, { color: c.axis, width: 1.5, alpha: a2 });
              g.line(Rr[0], Rr[1] - r - 18, Rr[0], Rr[1] + r + 18, { color: c.gold, width: 1.5, alpha: 0.7 * a2 });
              const t2 = s.T - s.cues[2], per = 2.2, k = Math.floor(t2 / per), u = t2 - k * per;
              const th0 = 0.6 + 2.0 * hash01(k), up = hash01(k + 50) < Math.pow(Math.cos(th0 / 2), 2);
              const th = u < 1.3 ? th0 : (up ? 0 : PI), fl = u >= 1.3 ? Math.max(0, 1 - (u - 1.3) / 0.6) : 0;
              if (fl > 0) g.circle(Rr[0] + r * Math.sin(th), Rr[1] - r * Math.cos(th), 10 + 28 * (1 - fl), { color: c.gold, width: 2, alpha: a2 * fl });
              dialArrow(g, Rr[0], Rr[1], r, th, c.purple, a2);
              g.text('AT A MEASUREMENT', Rr[0], 196, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a2 });
              g.md('r1', 'abrupt, random, irreversible', Rr[0], 500, { size: 23, color: c.fg2, alpha: a2 });
              g.tex('r2', 'P(q_n) = \\big|\\braket{q_n}{\\Psi}\\big|^2, \\quad \\ket{\\Psi} \\to \\ket{q_n}', Rr[0], 556, { size: 28, alpha: a2 });
            }
            g.md('q', 'Which interactions count as measurements? The rules do not say.', 640, 630, { size: 23, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Recall the two rules you have used for how a state changes.', 'Between measurements, the Schrödinger equation moves the state smoothly, deterministically, and linearly.', 'At a measurement, Lesson 3.6 says, the state jumps at random to an eigenstate of the measured quantity, with probability given by the squared overlap.', 'But the rules never say which physical interactions count as measurements.']
      },
      {
        show: {
          type: 'eq', title: 'Apply the first rule to the detector', size: 'sm',
          lines: [
            { tex: '\\ket{\\uparrow}\\ket{\\text{ready}} \\to \\ket{\\uparrow}\\ket{\\text{reads up}}, \\qquad \\ket{\\downarrow}\\ket{\\text{ready}} \\to \\ket{\\downarrow}\\ket{\\text{reads down}}', note: 'a good detector', at: 1 },
            { tex: '\\big(a\\ket{\\uparrow} + b\\ket{\\downarrow}\\big)\\ket{\\text{ready}} \\ \\to\\ \\ a\\ket{\\uparrow}\\ket{\\text{reads up}} + b\\ket{\\downarrow}\\ket{\\text{reads down}}', note: 'linearity', at: 2, box: true },
            { tex: '\\text{observed: one reading, up with probability } |a|^2 \\text{ or down with } |b|^2', at: 3, color: 'gold' }
          ]
        },
        say: ['Now treat the detector as a quantum system too, obeying the same equation.', 'A good detector, started in its ready state, ends up reading up when the spin is up, and reading down when the spin is down.', 'Feed it a superposition. Because the equation is linear, the result is a superposition of the detector reading up and reading down, entangled with the spin. Nothing in the equation picks one term.', 'Yet every experiment ends with one definite reading. How, and when, a single outcome appears is called the measurement problem.'],
        hold: 1.2
      },
      {
        section: 'Interpretations',
        show: {
          type: 'cards', title: 'Four families of answers', cols: 2,
          cards: [
            { k: 'Copenhagen', head: 'The state predicts results', body: 'The wave function is a tool for predicting measurement outcomes, and the apparatus is described in classical terms. Collapse updates the predictions.', at: 1 },
            { k: 'Many worlds', head: 'There is no collapse', body: 'The Schrödinger equation always holds. Every outcome occurs in its own branch, and each version of the observer sees one result (Everett, 1957).', at: 2 },
            { k: 'Pilot wave', head: 'Particles have positions', body: 'Particles always have definite positions, guided by the wave function. The same predictions, from explicitly nonlocal dynamics (de Broglie, 1927; Bohm, 1952).', at: 3 },
            { k: 'Objective collapse', head: 'Collapse is physical', body: 'A small random term in the dynamics collapses large superpositions by itself. The models predict tiny deviations, which experiments are testing.', at: 4 }
          ]
        },
        say: ['Physicists answer this in several ways. Here are four main families, described without picking a winner.', 'In the Copenhagen tradition, the state is a tool for predicting results, and the apparatus is described in classical terms. Collapse is an update of the predictions.', 'In the many-worlds view, proposed by Hugh Everett in nineteen fifty seven, there is no collapse. Every outcome occurs in its own branch, and each version of the observer sees one result.', 'In pilot-wave theory, from de Broglie and Bohm, particles always have definite positions, guided by the wave function through explicitly nonlocal dynamics.', 'In objective-collapse models, collapse is a physical process: a small random change to the Schrödinger equation that experiments can test. The other three give the standard predictions.'],
        ask: { q: 'Which family changes the predictions of quantum mechanics, so that experiments could in principle rule it out?', choices: ['Copenhagen', 'Many worlds', 'Pilot wave', 'Objective collapse'], answer: 3, explain: 'Objective-collapse models add a small random term to the Schrödinger equation, so they predict tiny deviations, such as faint random heating of matter, and experiments keep narrowing their parameters. The other three reproduce the standard predictions and differ in what they say is happening.' }
      },
      {
        section: 'The density matrix',
        show: {
          type: 'eq', title: 'A new tool: the density matrix',
          lines: [
            { tex: '\\ket{\\psi} = a\\ket{\\uparrow} + b\\ket{\\downarrow} = \\begin{pmatrix} a \\\\ b \\end{pmatrix}, \\qquad \\bra{\\psi} = \\begin{pmatrix} a^* & b^* \\end{pmatrix}', note: 'the bra is the conjugate row', at: 1 },
            { tex: '\\rho = \\ket{\\psi}\\bra{\\psi} = \\begin{pmatrix} a \\\\ b \\end{pmatrix}\\begin{pmatrix} a^* & b^* \\end{pmatrix}', note: 'an outer product: column times row (Lesson M3.6)', at: 2 },
            { tex: '\\rho = \\begin{pmatrix} aa^* & ab^* \\\\ ba^* & bb^* \\end{pmatrix} = \\begin{pmatrix} |a|^2 & ab^* \\\\ a^*b & |b|^2 \\end{pmatrix}', at: 3, box: true }
          ]
        },
        say: ['To describe what the environment does, we need one new tool, the density matrix.', 'Write a spin state as a column of two amplitudes, a and b. Its bra is the conjugate row.', 'Recall from Lesson M3.6 the outer product, a column times a row. The density matrix of the state, called rho, is its ket times its own bra.', 'Each entry is one amplitude times the conjugate of another. The diagonal holds the squared sizes of a and b, and the corners hold a times b star and its conjugate.']
      },
      {
        show: {
          type: 'eq', title: 'What the entries mean', size: 'sm',
          lines: [
            { tex: 'P(\\uparrow) = \\rho_{\\uparrow\\uparrow} = |a|^2, \\qquad P(\\downarrow) = \\rho_{\\downarrow\\downarrow} = |b|^2', note: 'the diagonal: probabilities along $z$', at: 1 },
            { tex: 'P(\\uparrow_x) = \\Big|\\tfrac{1}{\\sqrt2}(a + b)\\Big|^2 = \\tfrac12\\big(|a|^2 + |b|^2 + ab^* + a^*b\\big)', note: '$\\braket{\\uparrow_x}{\\psi} = \\tfrac{1}{\\sqrt2}(a + b)$; expand', at: 2 },
            { tex: 'P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow}', note: 'the corners: coherences, which carry interference', at: 3, box: true }
          ]
        },
        say: ['What do the entries tell us? The diagonal entries are the probabilities of up and down along z.', 'Now measure along x. The amplitude for up along x is a plus b, over root two. Squaring gives one half of the two squared sizes plus two cross terms.', 'The squared sizes add to one, and the two cross terms add to twice the real part of the corner entry. So the chance of up along x is one half plus the real part of rho up down.', 'In words: the off-diagonal entries, called coherences, carry the interference. Without them, a measurement along x would be a coin flip.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'A coin flip is a different state', size: 'sm',
          lines: [
            { tex: '\\rho_{\\text{mix}} = p\\,\\ket{\\uparrow}\\bra{\\uparrow} + (1 - p)\\ket{\\downarrow}\\bra{\\downarrow}', note: 'up with probability $p$, down otherwise', at: 0 },
            { tex: '\\rho_{\\text{mix}} = \\begin{pmatrix} p & 0 \\\\ 0 & 1 - p \\end{pmatrix}, \\qquad P(\\uparrow_x) = \\tfrac12', note: 'the same diagonal, no coherence', at: 1 },
            { tex: '\\tfrac{1}{\\sqrt2}\\big(\\ket\\uparrow + \\ket\\downarrow\\big):\\ \\begin{pmatrix} \\tfrac12 & \\tfrac12 \\\\ \\tfrac12 & \\tfrac12 \\end{pmatrix},\\ P(\\uparrow_x) = 1 \\qquad \\text{fair coin:}\\ \\begin{pmatrix} \\tfrac12 & 0 \\\\ 0 & \\tfrac12 \\end{pmatrix},\\ P(\\uparrow_x) = \\tfrac12', at: 2 }
          ]
        },
        say: ['The density matrix can also describe something a single ket cannot: a spin prepared up with probability p and down otherwise, like a coin already flipped and covered.', 'Add the two outer products, weighted by their probabilities. The diagonal is the same as before, but the corners are zero, so along x the result is always a coin flip.', 'Compare an equal superposition with a fair coin. Along z they look identical. Along x the superposition gives up every time, and the coin only half the time. Only the coherences tell them apart.'],
        ask: { q: 'A spin’s density matrix is $\\begin{pmatrix} 0.5 & 0.3 \\\\ 0.3 & 0.5 \\end{pmatrix}$. What is the probability of up along $x$?', choices: ['$0.3$', '$0.5$', '$0.8$', '$1$'], answer: 2, explain: '$P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow} = 0.5 + 0.3 = 0.8$. The diagonal alone says nothing about measurements along $x$; the coherence does.' }
      },
      {
        section: 'Decoherence',
        show: {
          type: 'eq', title: 'Entangled with the environment', size: 'sm',
          lines: [
            { tex: '\\big(a\\ket{\\uparrow} + b\\ket{\\downarrow}\\big)\\ket{e_0} \\ \\to\\ \\ a\\ket{\\uparrow}\\ket{e_\\uparrow} + b\\ket{\\downarrow}\\ket{e_\\downarrow}', note: 'a passing molecule keeps a partial record', at: 0 },
            { tex: 'P(\\uparrow_x) = \\Big\\|\\tfrac{1}{\\sqrt2}\\big(a\\ket{e_\\uparrow} + b\\ket{e_\\downarrow}\\big)\\Big\\|^2', note: 'project the spin; a state of the molecule is left', at: 1 },
            { tex: '= \\tfrac12\\Big(|a|^2 + |b|^2 + ab^*\\braket{e_\\downarrow}{e_\\uparrow} + a^*b\\braket{e_\\uparrow}{e_\\downarrow}\\Big)', note: 'expand; each molecule state has length one', at: 2 },
            { tex: 'P(\\uparrow_x) = \\tfrac12 + \\Re\\Big(ab^*\\braket{e_\\downarrow}{e_\\uparrow}\\Big)', note: 'the coherence is multiplied by the overlap', at: 3, box: true }
          ]
        },
        say: ['Now let one air molecule bounce off the spin. Up and down deflect it slightly differently, so afterward the molecule carries a partial record of the spin. The two are entangled.', 'Measure the spin along x, and ignore the molecule. Projecting the spin onto up along x leaves a state of the molecule alone, and its squared length is the probability.', 'Expand the squared length. Each molecule state has length one, so the first two terms give one half as before. The cross terms now carry the overlap of the two molecule states.', 'So the spin behaves as if its coherence had been multiplied by that overlap, while its diagonal entries, the probabilities along z, are untouched.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Many collisions',
          lines: [
            { tex: '\\rho_{\\uparrow\\downarrow} \\to \\rho_{\\uparrow\\downarrow}\\,c_1 c_2 c_3 \\cdots c_N', note: 'each collision multiplies by its overlap $c_k$', at: 0 },
            { tex: 'c^N = e^{N\\ln c} \\approx e^{-N(1 - c)}', note: 'for $c$ near 1, $\\ln c \\approx -(1 - c)$', at: 1 },
            { tex: '\\rho_{\\uparrow\\downarrow}(t) \\approx \\rho_{\\uparrow\\downarrow}(0)\\,e^{-t/\\tau_D}, \\qquad \\tau_D = \\frac{1}{\\Gamma\\,(1 - c)}', note: '$N = \\Gamma t$ collisions at rate $\\Gamma$', at: 2, box: true }
          ]
        },
        say: ['One molecule changes little. But molecules keep arriving, and each collision multiplies the coherence by another overlap smaller than one.', 'If every overlap is about the same number c, close to one, N collisions give c to the N. By the Taylor series of the logarithm, that is about e to the minus N times one minus c.', 'Collisions arrive at a rate gamma, so N is gamma times t. The coherence decays exponentially, with a decoherence time, tau D, equal to one over gamma times one minus c. This is decoherence.']
      },
      {
        show: { type: 'sim', title: 'One qubit, many collisions', sim: 'decoherence', config: { coupling: 0.35, rate: 8, omega: 2, theta0: PI / 2 } },
        say: ['Here it is, collision by collision. Watch the purple Bloch vector shrink toward the vertical axis as it precesses, while the off-diagonal entries of the density matrix fade.', 'Each passing particle leaves in one of two states, one for up and one for down. The interference fringes wash out, but the probabilities of up and down never change.']
      },
      {
        show: {
          type: 'eq', title: 'How fast? A dust grain in air', size: 'sm',
          lines: [
            { tex: '\\text{radius } 1\\ \\mu\\text{m, two places } 1\\ \\mu\\text{m apart, room air}', at: 0 },
            { tex: '\\Gamma = n\\,\\bar v\\,\\pi r^2 \\approx 4\\times10^{16}\\ \\text{collisions per second}', note: 'molecules per volume × mean speed × cross section', at: 1 },
            { tex: '\\lambda_{\\text{molecule}} \\approx 0.02\\ \\text{nm} \\ll 1\\ \\mu\\text{m} \\quad\\Longrightarrow\\quad c \\approx 0', note: 'one collision records the position', at: 2 },
            { tex: '\\tau_D \\approx \\frac{1}{\\Gamma} \\approx 3\\times10^{-17}\\ \\text{s}', at: 3, box: true }
          ]
        },
        say: ['How fast is this for an everyday object? Take a dust grain with a radius of one micrometer, in a superposition of two places one micrometer apart, floating in room air.', 'Air molecules strike it about four times ten to the sixteen times per second. That rate comes from the number of molecules per volume, their average speed, and the grain’s cross section.', 'A molecule’s wavelength is far smaller than the separation, so a single collision records the position almost perfectly. Each overlap is close to zero.', 'So the coherence is gone after about one collision: in about three times ten to the minus seventeen seconds. A worked example derives these numbers and states the assumptions.'],
        hold: 1.2
      },
      {
        show: {
          type: 'canvas', title: 'What decoherence explains, and what it leaves open',
          draw(g, s) {
            const c = g.c, a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), mx = 350, cy = 330;
            g.text('ONE DUST GRAIN, TWO PLACES', mx, 168, { font: 'mono', size: 16, color: c.fg3, align: 'center', alpha: a0 });
            g.circle(mx - 85, cy, 40, { fill: c.purple, alpha: 0.35 * a0 }); g.circle(mx - 85, cy, 40, { color: c.purple, width: 2, alpha: a0 });
            g.circle(mx + 85, cy, 40, { fill: c.teal, alpha: 0.35 * a0 }); g.circle(mx + 85, cy, 40, { color: c.teal, width: 2, alpha: a0 });
            let hits = 0;
            for (let k = 0; k < 16; k++) {
              const t0 = 1.6 + 0.6 * k, ang = 2 * PI * hash01(k + 11), tt = s.T - t0, d0 = 250;
              if (tt < 0) continue;
              if (tt < 0.8) { const f = 1 - tt / 0.8; g.dot(mx + Math.cos(ang) * d0 * f, cy + 0.62 * Math.sin(ang) * d0 * f, { r: 4.5, color: c.fg2, alpha: a0 }); continue; }
              hits++;
              const f = (tt - 0.8) / 1.3;
              if (f < 1) [[-0.32, c.purple], [0.32, c.teal]].forEach(([da, col]) => g.dot(mx - Math.cos(ang + da) * d0 * f, cy - 0.62 * Math.sin(ang + da) * d0 * f, { r: 4, color: col, alpha: a0 * (1 - f) }));
            }
            const coh = hits ? 0.02 : 1, bw = 380, bx = mx - bw / 2;
            g.text('coherence between the two places', bx, 520, { size: 19, color: c.fg2, alpha: a0 });
            g.rect(bx, 536, bw, 20, { fill: c.grid, alpha: a0 });
            g.rect(bx, 536, bw * coh, 20, { fill: c.gold, alpha: a0 });
            g.text(coh.toFixed(2), bx + bw + 12, 546, { font: 'mono', size: 18, color: c.gold, alpha: a0 });
            g.md('ex', '**Explains.** Why everyday objects never show interference: the environment records where they are, almost at once.', 700, 250, { size: 24, color: c.fg, width: 480, anchor: 'w', alpha: a0 });
            g.md('lo', '**Leaves open.** Why there is one outcome. Grain and air together are still in a superposition. Decoherence explains why the branches stop interfering, not why only one is seen.', 700, 440, { size: 24, color: c.fg, width: 480, anchor: 'w', alpha: a1 });
          }
        },
        say: ['Decoherence explains why everyday objects never show interference. The environment records where they are almost at once, so superpositions of different places stop interfering.', 'What it does not do is choose an outcome. The grain and the air together remain in a superposition. Decoherence explains why the branches stop interfering, not why only one is seen. Each interpretation supplies its own answer to that.'],
        hold: 1,
        ask: { q: 'After complete decoherence, a spin’s density matrix is $\\tfrac12\\begin{pmatrix} 1 & 0 \\\\ 0 & 1\\end{pmatrix}$. Which statement is right?', choices: ['The spin is definitely up or definitely down; we just do not know which', 'Spin and environment together are still in a superposition, but no measurement on the spin alone can tell this from a coin flip', 'The spin has collapsed, so the measurement problem is solved', 'The spin no longer has any quantum description'], answer: 1, explain: 'The spin’s density matrix gives the right statistics for every measurement on the spin, and they match a fair coin. But the joint state is still $a\\ket{\\uparrow}\\ket{e_\\uparrow} + b\\ket{\\downarrow}\\ket{e_\\downarrow}$, a superposition. Reading the density matrix as ignorance of a definite value is an extra assumption, and that is exactly where the interpretations differ.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Applied to a detector, the linear Schrödinger equation gives a superposition of records, yet experiments show one result: the measurement problem.',
            'Copenhagen, many worlds, pilot wave, and objective collapse answer it differently; only objective collapse changes the predictions.',
            'The density matrix $\\rho = \\ket\\psi\\bra\\psi$ holds probabilities on its diagonal and coherences, which carry interference, off it. A mixture has no coherences.',
            'Entanglement with the environment multiplies the coherences by overlaps smaller than one. For a dust grain in air, $\\tau_D \\approx 3\\times10^{-17}$ s.'
          ]
        },
        say: ['To recap.', 'Applied to a detector, the linear Schrödinger equation gives a superposition of records, yet experiments show one result. That is the measurement problem.', 'Copenhagen, many worlds, pilot wave, and objective collapse answer it differently, and only objective collapse changes the predictions.', 'The density matrix holds probabilities on its diagonal and coherences, which carry interference, off it. A mixture has no coherences.', 'Entanglement with the environment multiplies the coherences by overlaps smaller than one, which destroys interference for everyday objects almost instantly. Next, the last lesson: what entanglement can do.']
      }
    ],
    explore: [
      {
        sim: 'decoherence', title: 'Decoherence of a qubit',
        config: {},
        intro: 'A qubit starts in $\\cos\\tfrac{\\theta_0}{2}\\ket{\\uparrow} + \\sin\\tfrac{\\theta_0}{2}\\ket{\\downarrow}$, in units with $\\hbar = 1$. Environment particles strike it at random times, on average $\\Gamma$ per unit time. Each one leaves in one of two states, depending on whether the qubit is up or down, with overlap $\\cos\\varepsilon$, so each collision multiplies the coherence $\\rho_{\\uparrow\\downarrow}$ by $\\cos\\varepsilon$. A field makes the qubit precess about $z$ at the rate $\\omega$. The gray curve is the average decay $e^{-\\Gamma(1 - \\cos\\varepsilon)\\,t}$.',
        tasks: [
          'With the default coupling $\\varepsilon = 0.30$ rad, predict the fraction of coherence left after ten collisions, $(\\cos 0.30)^{10}$. Then pause after ten collisions and compare with the purple trace.',
          'Predict the decoherence time $\\tau_D = 1/[\\Gamma(1 - \\cos\\varepsilon)]$ for the defaults ($\\Gamma = 10$), then find where the gray curve falls to $1/e \\approx 0.37$.',
          'Set the coupling to $1.2$ rad and the rate to $1$. Predict how much coherence survives one collision, then watch the first step of the purple trace.',
          'Set the starting angle $\\theta_0$ to $0^\\circ$. Predict what happens to the purity and to P(up), then check. Which starting states does this environment leave alone, and why?',
          'Set $\\theta_0 = 30^\\circ$. Predict the final purity from $\\cos^4\\tfrac{\\theta_0}{2} + \\sin^4\\tfrac{\\theta_0}{2}$, the purity of a state with no coherence left, then check.'
        ]
      }
    ],
    examples: [
      {
        title: 'How long can a dust grain be in two places?',
        prompt: 'A dust grain of radius $r = 1.0\\ \\mu\\text{m}$ floats in air at $P = 1.0\\times10^5$ Pa and $T = 293$ K. Treat air as nitrogen, with molecular mass $m = 4.65\\times10^{-26}$ kg. Estimate how long a superposition of the grain at two places $1\\ \\mu$m apart survives, and state the assumptions. Use $k_B = 1.381\\times10^{-23}$ J/K and $h = 6.626\\times10^{-34}$ J·s.',
        steps: [
          '**Molecules per volume.** From the ideal gas law, $n = \\dfrac{P}{k_BT} = \\dfrac{1.0\\times10^5}{(1.381\\times10^{-23})(293)}\\ \\text{m}^{-3} = 2.5\\times10^{25}\\ \\text{m}^{-3}$.',
          '**Mean speed.** $\\bar v = \\sqrt{\\dfrac{8k_BT}{\\pi m}} = \\sqrt{\\dfrac{8(1.381\\times10^{-23})(293)}{\\pi(4.65\\times10^{-26})}}\\ \\text{m/s} = 471$ m/s.',
          '**Collision rate.** Molecules strike a sphere at the rate $\\Gamma = n\\bar v\\,\\pi r^2 = (2.5\\times10^{25})(471)\\,\\pi(1.0\\times10^{-6})^2\\ \\text{s}^{-1} = 3.7\\times10^{16}\\ \\text{s}^{-1}$.',
          '**Does one collision decohere?** A molecule’s thermal wavelength is $h/\\sqrt{2\\pi mk_BT} = 1.9\\times10^{-11}$ m $= 0.019$ nm, about fifty thousand times smaller than the separation. A molecule scattered from one location ends up in a state almost orthogonal to the one it would have from the other, so each overlap $c \\approx 0$.',
          '**Decoherence time.** With $c \\approx 0$ the coherence is gone after about one collision: $\\tau_D \\approx 1/\\Gamma \\approx 3\\times10^{-17}$ s. Light needs about $7\\times10^{-15}$ s just to cross the grain.',
          '**The assumptions.** Air treated as an ideal gas of nitrogen; every collision fully records the position; and collisions with air are the only environment, which ignores light and thermal radiation and so overestimates the decoherence time.',
          '**In a good vacuum.** At $10^{-8}$ Pa the collision rate falls by a factor of $10^{13}$, to about 4000 per second. Air alone would then allow a fraction of a millisecond, if every other source of decoherence were also suppressed.'
        ],
        takeaway: 'When the environment’s particles have wavelengths much shorter than the separation, every collision is a complete position measurement, and the decoherence time is simply the time between collisions.'
      },
      {
        title: 'A density matrix with a complex coherence',
        prompt: 'A spin is in $\\ket\\psi = \\tfrac{1}{\\sqrt5}\\big(2\\ket{\\uparrow} + i\\ket{\\downarrow}\\big)$. Find its density matrix and the probabilities of up along $z$, $x$, and $y$. Then decoherence multiplies the coherence by $0.25$. Find the new probabilities and the purity $\\Tr\\rho^2$ before and after.',
        steps: [
          '**Amplitudes.** $a = \\tfrac{2}{\\sqrt5}$ and $b = \\tfrac{i}{\\sqrt5}$. Check: $|a|^2 + |b|^2 = \\tfrac45 + \\tfrac15 = 1$.',
          '**Outer product.** $\\rho_{\\uparrow\\downarrow} = ab^* = \\tfrac{2}{\\sqrt5}\\cdot\\tfrac{-i}{\\sqrt5} = -\\tfrac{2i}{5}$, so $\\rho = \\begin{pmatrix} 0.8 & -0.4i \\\\ 0.4i & 0.2 \\end{pmatrix}$.',
          '**Along $z$ and $x$.** $P(\\uparrow) = 0.8$. Along $x$, $P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow} = \\tfrac12 + 0 = \\tfrac12$: this coherence is purely imaginary, so it is invisible along $x$.',
          '**Along $y$.** With $\\ket{\\uparrow_y} = \\tfrac{1}{\\sqrt2}(\\ket\\uparrow + i\\ket\\downarrow)$, $P(\\uparrow_y) = \\tfrac12|a - ib|^2 = \\tfrac12\\Big|\\tfrac{2}{\\sqrt5} + \\tfrac{1}{\\sqrt5}\\Big|^2 = \\tfrac{9}{10}$. In terms of $\\rho$, $P(\\uparrow_y) = \\tfrac12 - \\Im\\,\\rho_{\\uparrow\\downarrow} = \\tfrac12 + 0.4$.',
          '**After decoherence.** $\\rho_{\\uparrow\\downarrow} \\to 0.25(-0.4i) = -0.1i$. Then $P(\\uparrow_y) = \\tfrac12 + 0.1 = 0.6$, while $P(\\uparrow) = 0.8$ and $P(\\uparrow_x) = \\tfrac12$ do not change.',
          '**Purity.** For a $2\\times2$ density matrix, $\\Tr\\rho^2 = \\sum_{i,j}|\\rho_{ij}|^2$. Before: $0.64 + 0.04 + 2(0.16) = 1.00$, a pure state. After: $0.64 + 0.04 + 2(0.01) = 0.70$, a mixed state.'
        ],
        takeaway: 'The phase of the coherence decides which measurements see it: its real part shows up along $x$, its imaginary part along $y$. Decoherence shrinks both, and the purity $\\Tr\\rho^2$ drops below 1.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'numeric', tag: 'A coherence',
        prompt: 'A spin is in $0.6\\ket{\\uparrow} + 0.8\\ket{\\downarrow}$. What is the off-diagonal entry $\\rho_{\\uparrow\\downarrow}$ of its density matrix?',
        answer: 0.48, tol: 0.01,
        hints: ['$\\rho_{\\uparrow\\downarrow} = ab^*$.'],
        solution: '$\\rho_{\\uparrow\\downarrow} = (0.6)(0.8) = 0.48$, since $b$ is real. The full matrix is $\\begin{pmatrix} 0.36 & 0.48 \\\\ 0.48 & 0.64 \\end{pmatrix}$, and $P(\\uparrow_x) = 0.5 + 0.48 = 0.98$: this spin points almost along $x$.'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'Reading a density matrix',
        prompt: 'A spin has density matrix $\\begin{pmatrix} 0.7 & 0.2 \\\\ 0.2 & 0.3 \\end{pmatrix}$. What is the probability of up along $x$?',
        answer: 0.7, tol: 0.01,
        hints: ['$P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow}$.'],
        solution: '$P(\\uparrow_x) = 0.5 + 0.2 = 0.7$. By coincidence it equals $P(\\uparrow)$ here; the two come from different entries. This is a mixed state: $\\Tr\\rho^2 = 0.49 + 0.09 + 2(0.04) = 0.66 < 1$.'
      },
      {
        id: 'p3', level: 1, type: 'multi', tag: 'Interpretations',
        prompt: 'Which statements are accurate? Select all that apply.',
        choices: ['In pilot-wave theory, particles have definite positions at all times, and the standard predictions are reproduced.', 'Decoherence, by itself, selects which outcome of a measurement occurs.', 'Objective-collapse models change the Schrödinger equation, so experiments can test them.', 'The many-worlds view adds a collapse rule to the Schrödinger equation.', 'Decoherence makes interference between macroscopically different states unobservable in practice.'],
        answer: [0, 2, 4],
        hints: ['Ask of each statement whether it changes the equations, the predictions, or only the account of what is happening.'],
        solution: 'The first is accurate: pilot-wave dynamics adds positions guided by the wave function and reproduces the standard statistics. The second is not: decoherence makes the spin look like a mixture, but the joint state remains a superposition and no outcome is chosen. The third is accurate: collapse models add a small random term, which predicts tiny deviations that experiments test. The fourth is not: many worlds keeps the Schrödinger equation unchanged and has no collapse at all. The fifth is accurate: that is exactly what decoherence explains.'
      },
      {
        id: 'p4', level: 1, type: 'numeric', tag: 'Decoherence time',
        prompt: 'Gas molecules strike a qubit at $5.0\\times10^5$ per second, and each collision multiplies its coherence by $0.99$. Estimate the decoherence time, in microseconds.',
        answer: 200, tol: 0.02, units: 'μs',
        hints: ['$\\tau_D = 1/[\\Gamma(1 - c)]$.'],
        solution: '$\\tau_D = \\dfrac{1}{(5.0\\times10^5)(0.01)}\\ \\text{s} = 2.0\\times10^{-4}$ s $= 200\\ \\mu$s. Each collision removes only one percent of the coherence, but a hundred collisions remove most of it: $0.99^{100} = 0.37 \\approx e^{-1}$.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'A mixture of two states',
        prompt: 'A source prepares spins up along $x$ half of the time and down along $z$ the other half, at random. What is the probability of finding up along $x$?',
        answer: 0.75, tol: 0.01,
        hints: ['Build $\\rho = \\tfrac12\\ket{\\uparrow_x}\\bra{\\uparrow_x} + \\tfrac12\\ket{\\downarrow}\\bra{\\downarrow}$, with $\\ket{\\uparrow_x}\\bra{\\uparrow_x} = \\tfrac12\\begin{pmatrix}1 & 1 \\\\ 1 & 1\\end{pmatrix}$.', 'Then use $P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow}$.'],
        solution: '$\\rho = \\tfrac12\\cdot\\tfrac12\\begin{pmatrix}1 & 1 \\\\ 1 & 1\\end{pmatrix} + \\tfrac12\\begin{pmatrix}0 & 0 \\\\ 0 & 1\\end{pmatrix} = \\begin{pmatrix}\\tfrac14 & \\tfrac14 \\\\ \\tfrac14 & \\tfrac34\\end{pmatrix}$. So $P(\\uparrow_x) = \\tfrac12 + \\tfrac14 = \\tfrac34$. Check directly: half the spins are up along $x$ for certain, and half are down along $z$, which gives up along $x$ half the time: $\\tfrac12(1) + \\tfrac12\\cdot\\tfrac12 = \\tfrac34$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A complex phase',
        prompt: 'A spin is in $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\uparrow} + e^{i\\pi/3}\\ket{\\downarrow}\\big)$. Its environment then multiplies the coherence by $0.5$. What is the probability of finding up along $x$ afterward?',
        answer: 0.625, tol: 0.01,
        hints: ['$\\rho_{\\uparrow\\downarrow} = ab^* = \\tfrac{1}{\\sqrt2}\\cdot\\tfrac{1}{\\sqrt2}e^{-i\\pi/3}$.', 'Multiply by 0.5, then take the real part.'],
        solution: '$\\rho_{\\uparrow\\downarrow} = \\tfrac12e^{-i\\pi/3}$, with real part $\\tfrac12\\cos\\tfrac{\\pi}{3} = 0.25$. Before decoherence $P(\\uparrow_x) = 0.75$. Afterward the coherence is $\\tfrac14e^{-i\\pi/3}$, with real part $0.125$, so $P(\\uparrow_x) = 0.625$. Along $z$ nothing changes: $P(\\uparrow) = \\tfrac12$ throughout.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'Counting collisions',
        prompt: 'Each collision multiplies a coherence by $0.95$. After how many collisions has the coherence fallen below 1% of its starting value? Give the smallest whole number.',
        answer: 90, tol: 0.001,
        hints: ['Solve $0.95^N < 0.01$ by taking logarithms. Both logarithms are negative, so the inequality flips when you divide.'],
        solution: '$N\\ln 0.95 < \\ln 0.01$ gives $N > \\dfrac{\\ln 0.01}{\\ln 0.95} = \\dfrac{-4.605}{-0.0513} = 89.8$, so $N = 90$. The estimate $e^{-N(1 - c)}$ gives $N = \\ln 100/0.05 = 92$, close: $c = 0.95$ is near enough to one for the approximation to work well.'
      },
      {
        id: 'p8', level: 3, type: 'expr', tag: 'Purity',
        prompt: 'A spin has $P(\\uparrow) = p$, and its coherence is real: $\\rho_{\\uparrow\\downarrow} = D\\sqrt{p(1 - p)}$, where $D$ between 0 and 1 measures how much coherence is left ($D = 1$ is a pure state). Find the purity $\\Tr\\rho^2$. Enter it in terms of `p` and `D`.',
        answer: 'p^2 + (1-p)^2 + 2*D^2*p*(1-p)', vars: { p: [0.05, 0.95], D: [0.05, 1] }, placeholder: 'p^2 + ...',
        hints: ['$\\Tr\\rho^2 = \\sum_{i,j}|\\rho_{ij}|^2$ for a Hermitian $2\\times2$ matrix.', 'The two corners contribute equally.'],
        solution: '$\\rho = \\begin{pmatrix} p & D\\sqrt{p(1-p)} \\\\ D\\sqrt{p(1-p)} & 1 - p\\end{pmatrix}$, so $\\Tr\\rho^2 = p^2 + (1 - p)^2 + 2D^2p(1 - p)$. Check: with $D = 1$ it is $(p + (1 - p))^2 = 1$, a pure state. With $D = 0$ it is $p^2 + (1 - p)^2$, smallest at $p = \\tfrac12$, where it equals $\\tfrac12$: a completely random qubit.'
      },
      {
        id: 'p9', level: 3, type: 'open', tag: 'Half of a singlet',
        prompt: 'Use the method of the lecture (project, then take the squared length of what is left) to show that one spin of a singlet, on its own, behaves exactly like the density matrix $\\tfrac12\\begin{pmatrix} 1 & 0 \\\\ 0 & 1\\end{pmatrix}$ for measurements along $z$ and along $x$. Explain how this fits with Lesson 8.1.',
        hints: ['Write the singlet as $\\tfrac{1}{\\sqrt2}\\ket{\\uparrow}_A\\ket{\\downarrow}_B - \\tfrac{1}{\\sqrt2}\\ket{\\downarrow}_A\\ket{\\uparrow}_B$. This is the spin-and-environment form with $a = \\tfrac{1}{\\sqrt2}$, $b = -\\tfrac{1}{\\sqrt2}$, $\\ket{e_\\uparrow} = \\ket{\\downarrow}_B$, and $\\ket{e_\\downarrow} = \\ket{\\uparrow}_B$.', 'What is the overlap $\\braket{e_\\downarrow}{e_\\uparrow}$ here?'],
        solution: 'Treat B as the environment of A: $a = \\tfrac{1}{\\sqrt2}$, $b = -\\tfrac{1}{\\sqrt2}$, $\\ket{e_\\uparrow} = \\ket{\\downarrow}_B$, $\\ket{e_\\downarrow} = \\ket{\\uparrow}_B$. Along $z$, A is up with probability $|a|^2 = \\tfrac12$. Along $x$, the lecture’s result gives $P(\\uparrow_x) = \\tfrac12 + \\Re\\big(ab^*\\braket{e_\\downarrow}{e_\\uparrow}\\big) = \\tfrac12 + \\Re\\big(-\\tfrac12\\braket{\\uparrow}{\\downarrow}\\big) = \\tfrac12$, because the two records are orthogonal. These are exactly the predictions of $\\tfrac12\\begin{pmatrix} 1 & 0 \\\\ 0 & 1\\end{pmatrix}$: zero coherence, equal probabilities. So each half of a singlet is a fully decohered spin, its partner acting as a perfect record. That is why Lesson 8.1 found each side to be a fair coin, and why no measurement on one side alone can reveal the entanglement.'
      }
    ],
    keyIdeas: [
      'Applied to a detector, the linear Schrödinger equation produces a superposition of records, yet every experiment shows one result. How a single outcome arises is the measurement problem.',
      'The Copenhagen, many-worlds, pilot-wave, and objective-collapse families answer it differently. The first three reproduce the standard predictions; objective collapse changes them slightly and can be tested.',
      'The density matrix $\\rho = \\ket\\psi\\bra\\psi$, or a weighted sum of such terms for a mixture, holds the probabilities on its diagonal and the coherences, which carry interference, off it; $P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow}$.',
      'Decoherence is entanglement with an environment that keeps a record. Each interaction multiplies the coherences by an overlap smaller than one, so interference between macroscopically different states vanishes almost instantly, while the probabilities stay. It does not select an outcome.'
    ],
    equations: [
      { label: 'Density matrix of a spin', tex: '\\rho = \\ket\\psi\\bra\\psi = \\begin{pmatrix} |a|^2 & ab^* \\\\ a^*b & |b|^2 \\end{pmatrix}' },
      { label: 'Coherence and interference', tex: 'P(\\uparrow_x) = \\tfrac12 + \\Re\\,\\rho_{\\uparrow\\downarrow}' },
      { label: 'One interaction', tex: '\\rho_{\\uparrow\\downarrow} \\to \\rho_{\\uparrow\\downarrow}\\,\\braket{e_\\downarrow}{e_\\uparrow}' },
      { label: 'Decoherence time', tex: '\\tau_D = \\frac{1}{\\Gamma\\,(1 - c)}' },
      { label: 'Purity', tex: '\\Tr\\rho^2 = \\sum_{i,j}|\\rho_{ij}|^2 \\le 1' }
    ],
    terms: [
      { term: 'Measurement problem', def: 'The question of how and when a single definite outcome arises, given that linear evolution turns a measurement into a superposition of records.' },
      { term: 'Density matrix', def: 'The matrix $\\rho = \\ket\\psi\\bra\\psi$ for a pure state, or $\\sum_k p_k\\ket{\\psi_k}\\bra{\\psi_k}$ for a mixture; it gives every measurement probability.' },
      { term: 'Mixture', def: 'A preparation that produces different states with given probabilities, like a coin already flipped; its density matrix is not a single outer product.' },
      { term: 'Coherence', def: 'An off-diagonal entry of the density matrix, such as $\\rho_{\\uparrow\\downarrow}$. It controls interference between the two basis states.' },
      { term: 'Decoherence', def: 'The loss of coherences through entanglement with an environment that records information about the system.' },
      { term: 'Purity', def: 'The number $\\Tr\\rho^2$: 1 for a pure state and less for a mixture, down to $\\tfrac12$ for a completely random qubit.' }
    ],
    further: [
      'W. H. Zurek, “Decoherence, einselection, and the quantum origins of the classical,” *Reviews of Modern Physics* 75, 715 (2003); and M. Schlosshauer, *Decoherence and the Quantum-to-Classical Transition* (Springer, 2007).',
      'For the interpretations, including others not covered here such as QBism, relational quantum mechanics, and consistent histories, the *Stanford Encyclopedia of Philosophy* has careful, freely available entries.',
      'Lesson 8.6 turns the same rules into tools: no-cloning, teleportation, and quantum search.'
    ]
  });

  // =====================================================================================
  // 8.6  Quantum information (and the close of the course)
  // =====================================================================================
  QM.lesson({
    id: 'q8l6',
    title: 'Quantum information',
    hook: 'No-cloning, teleportation, and computing by interference.',
    objectives: [
      'Prove from linearity that no machine can copy an unknown qubit, and explain why a known set of orthogonal states can still be copied.',
      'Follow quantum teleportation step by step: a shared entangled pair, a joint measurement, two classical bits, and one of four corrections.',
      'Carry out quantum search among four or eight items by hand, and explain why about $\\tfrac{\\pi}{4}\\sqrt N$ steps find one item among $N$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 8 · Lesson 8.6', title: 'Quantum information', sub: 'No cloning, teleportation, computing by interference, and the end of the course' },
        say: ['This is the last lesson of the course.', 'The same rules that make entanglement puzzling also make it useful. We will see what they forbid, what they allow, and how interference can search. Then we look back over the whole road.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Qubits: two-state systems as carriers of information', 'No cloning: an unknown state cannot be copied', 'Teleportation: moving a state with entanglement and two bits', 'Quantum search: interference finds the answer', 'The whole course, and where to go next'] },
        say: ['Here is the plan.', 'First, the qubit, the basic unit of quantum information.', 'Then a proof that an unknown quantum state cannot be copied.', 'Next, teleportation, which moves a state without copying it.', 'Then a quantum search that finds its answer by interference.', 'And finally, a look back at the whole course, and ahead.'],
        hold: 1
      },
      {
        section: 'Qubits',
        show: {
          type: 'eq', title: 'Qubits',
          lines: [
            { tex: '\\ket{\\psi} = a\\ket{0} + b\\ket{1}, \\qquad |a|^2 + |b|^2 = 1', note: 'any two-state system; for a spin, $\\ket0 = \\ket\\uparrow$ and $\\ket1 = \\ket\\downarrow$', at: 0 },
            { tex: '\\ket{00},\\ \\ket{01},\\ \\ket{10},\\ \\ket{11}', note: 'two qubits: four amplitudes, as in Lesson 8.1', at: 1 },
            { tex: 'n \\text{ qubits:}\\quad 2^n \\text{ amplitudes}', note: 'a computation: unitary steps, then a measurement', at: 2, box: true }
          ]
        },
        say: ['In quantum information, any two-state system is called a qubit. Relabel up and down as zero and one, so a qubit state is a times zero plus b times one.', 'Two qubits have four basis states and four amplitudes, exactly like the two spins of Lesson 8.1.', 'In general, n qubits have two to the n amplitudes. A quantum computation is a sequence of unitary steps, which preserve lengths and inner products, followed by a measurement.']
      },
      {
        section: 'No cloning',
        show: {
          type: 'eq', title: 'Could a machine copy a qubit?', size: 'sm',
          lines: [
            { tex: 'U\\ket{0}\\ket{\\text{blank}} = \\ket{0}\\ket{0}, \\qquad U\\ket{1}\\ket{\\text{blank}} = \\ket{1}\\ket{1}', note: 'a machine $U$ that copies the two basis states', at: 0 },
            { tex: 'U\\big(a\\ket{0} + b\\ket{1}\\big)\\ket{\\text{blank}} = a\\ket{00} + b\\ket{11}', note: 'linearity: $U$ acts on each term', at: 1 },
            { tex: '\\big(a\\ket0 + b\\ket1\\big)\\big(a\\ket0 + b\\ket1\\big) = a^2\\ket{00} + ab\\ket{01} + ab\\ket{10} + b^2\\ket{11}', note: 'a true copy: expand', at: 2 }
          ]
        },
        say: ['The linearity behind the measurement problem also sets a hard limit. Suppose a machine copies the two basis states perfectly: zero becomes zero zero, and one becomes one one.', 'Now feed it a superposition. Quantum evolution is linear, so the machine acts on each term separately. The result is a times zero zero plus b times one one, an entangled state.', 'A true copy would be the product of two copies of the original. Expand it, and cross terms appear in zero one and one zero.']
      },
      {
        show: {
          type: 'eq', title: 'The no-cloning theorem',
          lines: [
            { tex: 'a\\ket{00} + b\\ket{11} \\;\\overset{?}{=}\\; a^2\\ket{00} + ab\\ket{01} + ab\\ket{10} + b^2\\ket{11}', at: 0 },
            { tex: '\\ket{01}:\\quad 0 = ab', note: 'compare the amplitudes of $\\ket{01}$', at: 1 },
            { tex: 'a = 0 \\ \\text{ or } \\ b = 0', note: 'only the basis states themselves are copied', at: 2, box: true }
          ]
        },
        say: ['Compare the two results amplitude by amplitude.', 'The amplitude of zero one is zero on the left and a times b on the right, so a times b must be zero.', 'So a or b is zero: the machine copies only the basis states themselves. No machine can copy an unknown quantum state. This is the no-cloning theorem, proved in nineteen eighty two by Wootters and Zurek, and independently by Dieks.'],
        hold: 1,
        ask: { q: 'You are given a spin promised to be either $\\ket\\uparrow$ or $\\ket\\downarrow$, but not told which. Can you make a perfect copy?', choices: ['No: no-cloning forbids copying any quantum state', 'Yes: measure along $z$, then prepare a second spin in the result', 'Only with the help of an entangled pair', 'Only approximately'], answer: 1, explain: 'Orthogonal states can be told apart with certainty, so measuring and re-preparing copies them. No-cloning forbids copying when the possible states are not orthogonal, because then no measurement can tell which one you have.' }
      },
      {
        section: 'Teleportation',
        show: {
          type: 'canvas', title: 'Teleporting an unknown qubit',
          draw(g, s) {
            const c = g.c, y1 = 262, y2 = 352, y3 = 540, xL = 250, xS = 330, xM0 = 560, xM1 = 700, xB0 = 850, xB1 = 1020, xR = 1150;
            const a0 = g.alpha(s, 0, 0.6), a1 = g.alpha(s, 1, 0.6), a2 = g.alpha(s, 2, 0.6), a3 = g.alpha(s, 3, 0.6);
            g.text('Alice', 120, (y1 + y2) / 2, { font: 'heading', size: 26, color: c.fg2, alpha: a0 });
            g.text('Bob', 120, y3, { font: 'heading', size: 26, color: c.fg2, alpha: a0 });
            [y1, y2].forEach(y => { g.line(xL, y, xM0, y, { color: c.fg3, width: 2, alpha: a0 }); g.line(xM1, y, xR, y, { color: c.fg3, width: 1.2, alpha: 0.35 * a1 }); });
            g.line(xS, y3, xB0, y3, { color: c.fg3, width: 2, alpha: a0 });
            g.line(xB1, y3, xR, y3, { color: c.fg3, width: 2, alpha: a3 });
            g.dot(xL, y1, { r: 8, color: c.purple, alpha: a0 });
            g.tex('psi', '\\ket\\psi = a\\ket0 + b\\ket1', xL + 6, y1 - 30, { size: 25, color: c.purple, anchor: 'w', alpha: a0 * (1 - 0.6 * a3) });
            g.line(xS, y2, xS, y3, { color: c.gold, width: 3, alpha: a0 });
            g.dot(xS, y2, { r: 7, color: c.gold, alpha: a0 }); g.dot(xS, y3, { r: 7, color: c.gold, alpha: a0 });
            g.md('pair', 'shared entangled pair', xS + 14, (y2 + y3) / 2, { size: 21, color: c.gold, anchor: 'w', alpha: a0 });
            g.rect(xM0, y1 - 34, xM1 - xM0, y2 - y1 + 68, { fill: '#131315', alpha: a0 });
            g.rect(xM0, y1 - 34, xM1 - xM0, y2 - y1 + 68, { color: a1 > 0 ? c.fg2 : c.axis, width: 2, alpha: a0 });
            g.md('mb', 'joint measurement', (xM0 + xM1) / 2, (y1 + y2) / 2, { size: 20, width: 120, color: c.fg, alpha: a0 });
            g.tex('outc', '\\Phi^+,\\ \\Phi^-,\\ \\Psi^+,\\ \\Psi^-:\\ \\text{each with probability } \\tfrac14', (xM0 + xM1) / 2 + 40, y1 - 72, { size: 23, alpha: a1 });
            const path = [[(xM0 + xM1) / 2, y2 + 34], [(xM0 + xM1) / 2, 452], [(xB0 + xB1) / 2, 452], [(xB0 + xB1) / 2, y3 - 34]];
            if (a2 > 0) {
              g.poly(path, { color: c.gold, width: 3, alpha: a2 });
              const segs = [], tot = [0];
              for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); tot.push(tot[i - 1] + d); }
              const u = g.U.clamp((s.T - s.cues[2]) / 2.2, 0, 1) * tot[tot.length - 1];
              let k = 0; while (k < segs.length - 1 && u > tot[k + 1]) k++;
              const f = (u - tot[k]) / segs[k], px = path[k][0] + f * (path[k + 1][0] - path[k][0]), py = path[k][1] + f * (path[k + 1][1] - path[k][1]);
              g.dot(px, py, { r: 9, color: c.gold });
              g.md('bits', 'two ordinary bits, no faster than light', (xM0 + xM1) / 2 + 16, 428, { size: 20, color: c.gold, anchor: 'w', alpha: a2 });
            }
            g.rect(xB0, y3 - 34, xB1 - xB0, 68, { fill: '#131315', alpha: a0 });
            g.rect(xB0, y3 - 34, xB1 - xB0, 68, { color: a3 > 0 ? c.fg2 : c.axis, width: 2, alpha: a0 });
            g.tex('ops', '\\mathbf 1,\\ X,\\ Z,\\ ZX', (xB0 + xB1) / 2, y3, { size: 22, alpha: a0 });
            g.md('fix', 'one of four fixed operations', (xB0 + xB1) / 2, y3 + 58, { size: 19, color: c.fg2, alpha: a0 });
            g.dot(xR, y3, { r: 8, color: c.purple, alpha: a3 });
            g.tex('outb', 'a\\ket0 + b\\ket1', xR + 8, y3 - 32, { size: 24, color: c.purple, anchor: 'e', alpha: a3 });
            g.md('gone', 'original destroyed', xR, y1 - 24, { size: 19, color: c.fg3, anchor: 'e', alpha: a3 });
          }
        },
        say: ['Entanglement does allow a striking trick. Alice holds a qubit in an unknown state, and she shares an entangled pair with Bob.', 'She makes a joint measurement on her qubit and her half of the pair. It has four equally likely results, so the result alone reveals nothing about the state.', 'She sends Bob her result, two ordinary bits, over an ordinary channel, no faster than light.', 'Bob applies one of four fixed operations, chosen by those bits, and his qubit ends up in exactly the original state. Alice’s original is gone, as no-cloning requires.']
      },
      {
        show: {
          type: 'eq', title: 'Why it works', size: 'xs', dim: false,
          lines: [
            { tex: '\\ket{\\Phi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{00} \\pm \\ket{11}\\big), \\qquad \\ket{\\Psi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{01} \\pm \\ket{10}\\big)', note: 'the four Bell states', at: 0 },
            { tex: '\\ket\\psi\\ket{\\Phi^+} = \\tfrac12\\Big[\\ket{\\Phi^+}\\big(a\\ket0 + b\\ket1\\big) + \\ket{\\Phi^-}\\big(a\\ket0 - b\\ket1\\big)', note: 'the same state, regrouped by Alice’s four results', at: 1 },
            { tex: '\\qquad\\qquad + \\ket{\\Psi^+}\\big(b\\ket0 + a\\ket1\\big) + \\ket{\\Psi^-}\\big(-b\\ket0 + a\\ket1\\big)\\Big]', at: 1 },
            { tex: '\\Phi^+: \\text{nothing}, \\qquad \\Phi^-: Z, \\qquad \\Psi^+: X, \\qquad \\Psi^-: X, \\text{ then } Z', note: '$X$ swaps $\\ket0$ and $\\ket1$; $Z$ flips the sign of $\\ket1$', at: 2 },
            { tex: 'P(\\text{each result}) = \\big(\\tfrac12\\big)^2\\big(|a|^2 + |b|^2\\big) = \\tfrac14', note: 'whatever $a$ and $b$ are', at: 3, box: true }
          ]
        },
        say: ['Why does it work? Alice’s joint measurement asks which of four entangled states, called Bell states, her two qubits are in.', 'Write out the three-qubit state and regroup it by those four results. Nothing has happened yet: it is the same state, rewritten. A worked example does the algebra line by line.', 'For each result, Bob’s qubit already holds the original amplitudes, up to a known fix: nothing, a sign flip, a swap of zero and one, or both.', 'Each result has probability one quarter, whatever a and b are. So the two bits carry no information about the state. They only tell Bob which fix to apply.'],
        hold: 1
      },
      {
        section: 'Quantum search',
        show: {
          type: 'canvas', title: 'Interference does the work',
          draw(g, s) {
            const c = g.c, m = 2;
            const F = g.frame(170, 200, 600, 330, [0.4, 4.6], [-0.65, 1.12]);
            g.grid(F, { yticks: [-0.5, 0, 0.5, 1], xticks: false });
            g.text('AMPLITUDE', F.x - 60, F.y - 40, { font: 'mono', size: 15, color: c.fg3 });
            const f1 = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1] - 1.2) / 1.0) : 0;
            const f2 = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2] - 1.6) / 1.4) : 0;
            const flip = [0.5, 0.5, 0.5, 0.5].map((a, i) => (i === m ? a * (1 - 2 * f1) : a));
            const mean = flip.reduce((x, y) => x + y, 0) / 4;
            const amp = flip.map(a => a + (2 * mean - a - a) * f2);
            amp.forEach((a, i) => {
              const x = F.X(i + 1), y0 = F.Y(0), y1 = F.Y(a);
              if (Math.abs(a) > 0.003) g.rect(x - 44, Math.min(y0, y1), 88, Math.abs(y1 - y0), { fill: i === m ? c.teal : c.purple, alpha: 0.9 });
              g.text(['|00⟩', '|01⟩', '|10⟩', '|11⟩'][i], x, F.Y(-0.65) + 24, { font: 'mono', size: 18, color: i === m ? c.teal : c.fg2, align: 'center' });
              g.text('P = ' + (a * a).toFixed(2), x, F.y - 16, { font: 'mono', size: 17, color: c.fg2, align: 'center' });
            });
            if (s.cue >= 2) { const am = g.alpha(s, 2, 0.6); g.hline(F, mean, { color: c.gold, width: 2.5, alpha: am }); g.text('average', F.x + F.w + 10, F.Y(mean), { size: 18, color: c.gold, alpha: am }); }
            const X = 1015;
            g.md('s0', 'one of four items is marked (teal)', X, 236, { size: 22, color: c.fg2, width: 330, alpha: g.alpha(s, 0) });
            g.md('s1', '**Step 1.** Flip the sign of the marked item.', X, 330, { size: 22, color: c.teal, width: 330, alpha: g.alpha(s, 1) });
            g.md('s2', '**Step 2.** Reflect every amplitude about the average.', X, 410, { size: 22, color: c.gold, width: 330, alpha: g.alpha(s, 2) });
            g.tex('s2t', 'a \\ \\to\\ 2\\bar a - a', X, 466, { size: 26, color: c.gold, alpha: g.alpha(s, 2, 0.8) });
            g.md('s3', 'One step, and the marked item is found with certainty.', X, 570, { size: 22, color: c.fg, width: 330, alpha: g.alpha(s, 3) });
          }
        },
        say: ['Finally, computing by interference. Suppose one of four items is marked, and a quantum circuit can recognize it. Start with all four amplitudes equal to one half.', 'Step one: flip the sign of the marked amplitude, in teal.', 'Step two: reflect every amplitude about their average, the gold line. The wrong answers interfere away to zero, and the marked one grows to one.', 'A single step finds the marked item with certainty. A classical search of four unsorted items needs more than two looks on average.']
      },
      {
        show: {
          type: 'eq', title: 'One step, by hand',
          lines: [
            { tex: '\\big(\\tfrac12,\\ \\tfrac12,\\ \\tfrac12,\\ \\tfrac12\\big) \\ \\to\\ \\big(\\tfrac12,\\ \\tfrac12,\\ -\\tfrac12,\\ \\tfrac12\\big)', note: 'flip the marked sign', at: 0 },
            { tex: '\\bar a = \\tfrac14\\big(\\tfrac12 + \\tfrac12 - \\tfrac12 + \\tfrac12\\big) = \\tfrac14', note: 'the average', at: 1 },
            { tex: 'a \\to 2\\bar a - a: \\qquad \\tfrac12 \\to 0, \\qquad -\\tfrac12 \\to 1', note: 'reflect about the average', at: 2, box: true },
            { tex: 'N \\text{ items: about } \\tfrac{\\pi}{4}\\sqrt{N} \\text{ steps, against about } \\tfrac{N}{2} \\text{ classical looks}', at: 3 }
          ]
        },
        say: ['Here is that step by hand. Flipping the marked sign leaves three amplitudes of one half and one of minus one half.', 'Their average is one quarter.', 'Reflecting about the average sends each amplitude a to twice the average minus a. So one half goes to zero, and minus one half goes to one.', 'For N items, about pi over four times root N steps are needed, against about N over two looks for a classical search. This is Grover’s algorithm, found by Lov Grover in nineteen ninety six.'],
        ask: { q: 'With $N$ items in the search, why not simply read off all $N$ amplitudes at the end and pick the largest?', choices: ['Reading them would take too long', 'A measurement gives just one item, with probability equal to its squared amplitude; the amplitudes themselves cannot be read out', 'The amplitudes are complex, so they cannot be compared', 'The marked amplitude is always the smallest'], answer: 1, explain: 'A measurement returns one outcome, chosen with probability $|a|^2$. The amplitudes are never displayed. That is why the algorithm must first make the marked amplitude large, by interference, before anyone looks.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap of this lesson', offset: 1,
          items: [
            'Linearity forbids copying an unknown state: a copier of $\\ket0$ and $\\ket1$ turns $a\\ket0 + b\\ket1$ into the entangled $a\\ket{00} + b\\ket{11}$, not two copies.',
            'Teleportation moves an unknown qubit with a shared entangled pair and two classical bits; the original is destroyed, and nothing travels faster than light.',
            'Quantum search flips the marked sign and reflects about the average; about $\\tfrac{\\pi}{4}\\sqrt N$ steps find one item among $N$.'
          ]
        },
        say: ['To recap this lesson.', 'Linearity forbids copying an unknown state. A machine that copies zero and one turns a superposition into an entangled state, not into two copies.', 'Teleportation moves an unknown qubit using a shared entangled pair and two ordinary bits. The original is destroyed, and nothing travels faster than light.', 'And quantum search flips the sign of the marked item, then reflects about the average. About pi over four times root N steps find one item among N.']
      },
      {
        section: 'The whole course',
        show: {
          type: 'canvas', title: 'The whole course',
          draw(g, s) {
            const c = g.c, units = (QM.units || []).filter(u => u.part !== 'start');
            const x0 = 82, W = 1116;
            const rows = [
              { part: 'math', label: 'PART I · THE MATHEMATICS', y: 168, h: 66, cols: 6, at: () => 1 },
              { part: 'background', label: 'PART II · THE PHYSICS YOU NEED FIRST', y: 286, h: 56, cols: 3, at: () => 2 },
              { part: 'qm', label: 'PART III · QUANTUM MECHANICS', y: 394, h: 60, cols: 4, at: n => (n <= 3 ? 3 : n <= 7 ? 4 : 5) }
            ];
            rows.forEach((row, ri) => {
              const us = units.filter(u => u.part === row.part), gap = 12, bw = (W - (row.cols - 1) * gap) / row.cols;
              g.text(row.label, x0, row.y - 14, { font: 'mono', size: 14, color: c.fg3, alpha: g.alpha(s, row.at(1), 0.6) * 0.8 + 0.2 });
              us.forEach((u, i) => {
                const n = parseInt(u.num, 10) || 0, at = row.at(n), a = g.alpha(s, at, 0.7), lit = 0.2 + 0.8 * a, now = s.cue === at;
                const x = x0 + (i % row.cols) * (bw + gap), y = row.y + Math.floor(i / row.cols) * (row.h + gap);
                g.rect(x, y, bw, row.h, { fill: '#131315' });
                g.rect(x, y, bw, row.h, { color: now ? c.purple : '#2A2A2F', width: now ? 2 : 1 });
                g.md('u' + ri + '_' + i, '**' + u.num + '** ' + u.title, x + 14, y + row.h / 2, { size: 18, color: c.fg, anchor: 'w', width: bw - 28, alpha: lit });
              });
            });
          }
        },
        say: ['That brings us to the end of the course. Look back along the road.', 'It began with a number whose square is minus one, then probability, vectors and matrices, differential equations, functions as vectors, and calculus in three dimensions.', 'Then came the physics you needed first: energy, waves, light, and the experiments that classical physics could not explain.', 'Quantum mechanics itself began with the wave function and the equation that moves it, then stationary states, and the formalism of vectors and operators beneath them all.', 'With those tools you solved hydrogen, met spin, built atoms and metals from identical particles, and learned to approximate what cannot be solved exactly, and to describe scattering.', 'And in this last unit you asked what it all means: entanglement, Bell’s theorem and the experiments that tested it, measurement and decoherence, and what quantum information can do.'],
        hold: 1.5
      },
      {
        show: {
          type: 'cards', title: 'Where to go next', cols: 2,
          cards: [
            { k: 'QUANTUM FIELD THEORY', head: 'Particles as ripples in fields', body: 'Quantum mechanics joined with special relativity: the language of particle physics, where particles are created and destroyed.', at: 1 },
            { k: 'CONDENSED MATTER', head: 'Many electrons together', body: 'Solids, superconductors, and magnets, built on the identical particles and bands of Unit 5.', at: 2 },
            { k: 'ATOMIC, MOLECULAR, AND OPTICAL PHYSICS', head: 'Atoms and light, controlled', body: 'Lasers, cold atoms, and clocks of astonishing precision, built on Units 4 and 6.', at: 3 },
            { k: 'QUANTUM INFORMATION AND FOUNDATIONS', head: 'This unit, taken further', body: 'Error correction, algorithms, and quantum networks; and the measurement problem, examined with care.', at: 4, accent: true }
          ]
        },
        say: ['Where next? The road branches.', 'Quantum field theory joins quantum mechanics with special relativity. Particles become ripples in fields, the language of particle physics.', 'Condensed matter physics follows many electrons together, in solids, superconductors, and magnets.', 'Atomic, molecular, and optical physics controls atoms with light, and builds clocks of astonishing precision.', 'And quantum information carries this unit further, to error correction, algorithms, and networks, while the foundations of the subject still reward careful thought.']
      },
      {
        show: { type: 'big', kicker: 'THE END OF THE COURSE', text: 'From $i^2 = -1$ to Bell’s theorem, one step at a time.', sub: 'Thank you for taking the whole journey. The best way to keep quantum mechanics is to keep using it: come back to the problems and the simulations whenever you like.' },
        say: ['From a number whose square is minus one to Bell’s theorem, you have come through the core of quantum mechanics one step at a time, checking the work as you went.', 'Thank you for taking the whole journey. The best way to keep quantum mechanics is to keep using it, so come back to the problems and the simulations whenever you like.'],
        hold: 2
      }
    ],
    explore: [
      {
        sim: 'q8Grover', title: 'Quantum search',
        config: { N: 8, marked: 2 },
        intro: 'A search among $N$ items, one of them marked (teal). All amplitudes start equal, $1/\\sqrt N$, and stay real. A full step flips the sign of the marked amplitude and then reflects every amplitude about the average. The lower plot shows the probability of finding the marked item after each number of steps, $\\sin^2\\big((2k + 1)\\theta\\big)$ with $\\sin\\theta = 1/\\sqrt N$; the circle shows the same state as an arrow that turns by $2\\theta$ with each step.',
        tasks: [
          'With $N = 4$, predict the amplitudes after **Flip marked sign** and after **Reflect about average**, then check. What is P(marked) after one full step?',
          'With $N = 8$, predict P(marked) after one step and after two steps (the second worked example), then check. Now take a third step. What happens, and how does the circle explain it?',
          'With $N = 16$, predict the best number of steps from $\\tfrac{\\pi}{4}\\sqrt N - \\tfrac12$, rounded, and the probability it gives. Then check against the readouts.',
          'With $N = 64$, count the steps to the peak. Compare with the roughly 32 looks a classical search needs on average.',
          'At the best number of steps for $N = 8$, press **Measure** twenty times. Predict roughly how many times you will find the marked item before you start.'
        ]
      }
    ],
    examples: [
      {
        title: 'Teleportation, line by line',
        prompt: 'Alice holds qubit 1 in $\\ket\\psi = a\\ket0 + b\\ket1$, and qubits 2 (hers) and 3 (Bob’s) share $\\ket{\\Phi^+} = \\tfrac{1}{\\sqrt2}\\big(\\ket{00} + \\ket{11}\\big)$. Using the Bell states $\\ket{\\Phi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{00} \\pm \\ket{11}\\big)$ and $\\ket{\\Psi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{01} \\pm \\ket{10}\\big)$, show how Bob recovers $\\ket\\psi$, and find what he holds if he ignores Alice’s message.',
        steps: [
          '**Expand.** With qubits in the order 1, 2, 3: $\\ket\\psi\\ket{\\Phi^+} = \\tfrac{1}{\\sqrt2}\\big(a\\ket{000} + a\\ket{011} + b\\ket{100} + b\\ket{111}\\big)$.',
          '**Invert the Bell states.** Adding and subtracting their definitions: $\\ket{00} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\Phi^+} + \\ket{\\Phi^-}\\big)$, $\\ket{11} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\Phi^+} - \\ket{\\Phi^-}\\big)$, $\\ket{01} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\Psi^+} + \\ket{\\Psi^-}\\big)$, $\\ket{10} = \\tfrac{1}{\\sqrt2}\\big(\\ket{\\Psi^+} - \\ket{\\Psi^-}\\big)$.',
          '**Substitute for qubits 1 and 2.** $\\ket{000} = \\ket{00}\\ket0$ becomes $\\tfrac{1}{\\sqrt2}\\big(\\ket{\\Phi^+} + \\ket{\\Phi^-}\\big)\\ket0$, and likewise for the other three terms.',
          '**Collect by Bell state.** $\\ket\\psi\\ket{\\Phi^+} = \\tfrac12\\big[\\ket{\\Phi^+}(a\\ket0 + b\\ket1) + \\ket{\\Phi^-}(a\\ket0 - b\\ket1) + \\ket{\\Psi^+}(b\\ket0 + a\\ket1) + \\ket{\\Psi^-}(-b\\ket0 + a\\ket1)\\big]$. Nothing has happened yet; this is the same state, rewritten.',
          '**Alice measures.** Each Bell result has probability $\\big(\\tfrac12\\big)^2(|a|^2 + |b|^2) = \\tfrac14$, whatever $a$ and $b$ are, so her result says nothing about $\\ket\\psi$.',
          '**Bob corrects.** Nothing for $\\Phi^+$; $Z$ for $\\Phi^-$; $X$ for $\\Psi^+$; $X$ then $Z$ for $\\Psi^-$, since $X(-b\\ket0 + a\\ket1) = a\\ket0 - b\\ket1$ and then $Z$ gives $a\\ket0 + b\\ket1$.',
          '**Without the message.** Bob holds each of the four states with probability $\\tfrac14$. Their density matrices average to $\\tfrac12\\begin{pmatrix} 1 & 0 \\\\ 0 & 1\\end{pmatrix}$, a completely random qubit, so nothing usable reaches him until the bits arrive.'
        ],
        takeaway: 'Rewrite the shared state in the basis Alice measures. Each result leaves Bob one known operation away from the original, which is why two classical bits suffice and why nothing travels faster than light.'
      },
      {
        title: 'Searching eight items',
        prompt: 'A search among $N = 8$ items starts with every amplitude $1/\\sqrt8$. Find the probability of the marked item after one, two, and three full steps.',
        steps: [
          '**Units.** Work in units of $1/\\sqrt8$, so every amplitude starts at $1$, and a probability is (amplitude)$^2/8$.',
          '**Step 1.** Flip: one amplitude is $-1$, seven are $+1$. Average: $\\tfrac{7 - 1}{8} = 0.75$. Reflect, $a \\to 2(0.75) - a$: marked $1.5 + 1 = 2.5$, others $1.5 - 1 = 0.5$. So $P = 2.5^2/8 = 0.781$.',
          '**Step 2.** Flip: marked $-2.5$, others $0.5$. Average: $\\tfrac{7(0.5) - 2.5}{8} = 0.125$. Reflect: marked $0.25 + 2.5 = 2.75$, others $0.25 - 0.5 = -0.25$. So $P = 2.75^2/8 = 0.945$.',
          '**Check normalization.** $\\tfrac{2.75^2 + 7(0.25)^2}{8} = \\tfrac{7.5625 + 0.4375}{8} = 1$.',
          '**Step 3.** Flip: marked $-2.75$, others $-0.25$. Average: $\\tfrac{7(-0.25) - 2.75}{8} = -0.5625$. Reflect: marked $-1.125 + 2.75 = 1.625$, others $-1.125 + 0.25 = -0.875$. So $P = 1.625^2/8 = 0.330$.',
          '**Overshoot.** The probability rose, then fell. In the plane of “the marked item” and “the even mix of the others,” each step turns the state by $2\\theta$ with $\\sin\\theta = 1/\\sqrt8$, so $P = \\sin^2\\big((2k + 1)\\theta\\big)$: $0.781$, $0.945$, $0.330$, exactly as found.'
        ],
        takeaway: 'Each full step rotates the state by a fixed angle toward the marked item. Stop near $\\tfrac{\\pi}{4}\\sqrt N$ steps; going further rotates past the target.'
      }
    ],
    problems: [
      {
        id: 'p1', level: 1, type: 'choice', tag: 'What can be copied',
        prompt: 'Which of these can a single machine copy perfectly every time?',
        choices: ['Any unknown qubit state', 'A spin known to be either $\\ket{\\uparrow_x}$ or $\\ket{\\downarrow_x}$', 'A spin known to be either $\\ket{\\uparrow}$ or $\\ket{\\uparrow_x}$', 'Half of a singlet, keeping the copy entangled with the partner in the same way'],
        answer: 1,
        hints: ['A known set of orthogonal states can be told apart by a measurement.'],
        why: ['That is exactly what the no-cloning theorem forbids.', 'Correct: measure along $x$, then prepare a second spin in the same state.', 'These two states are not orthogonal, so no measurement tells them apart with certainty, and no machine can copy both.', 'No state lets one spin be fully entangled with two others at once, and such a copy would also allow signaling (problem 9).'],
        solution: 'Orthogonal states, such as up and down along $x$, can be distinguished perfectly by measuring along $x$, and then copied by preparing a fresh spin in the state found. Non-orthogonal pairs, or unknown states, cannot. If two inputs have overlap $s$, two perfect pairs of copies have overlap $s^2$; a quantum step preserves overlaps, so $s = s^2$, which allows only $s = 0$ (orthogonal) or $s = 1$ (the same state).'
      },
      {
        id: 'p2', level: 1, type: 'numeric', tag: 'The average',
        prompt: 'In a search among four items, all amplitudes start at $\\tfrac12$, and the marked one is flipped to $-\\tfrac12$. What is the average of the four amplitudes now?',
        answer: 0.25, tol: 0.01,
        hints: ['Add the four amplitudes and divide by 4.'],
        solution: '$\\tfrac14\\big(\\tfrac12 + \\tfrac12 + \\tfrac12 - \\tfrac12\\big) = \\tfrac14\\cdot 1 = 0.25$. Reflecting about it sends $\\tfrac12$ to $2(0.25) - 0.5 = 0$ and $-\\tfrac12$ to $2(0.25) + 0.5 = 1$.'
      },
      {
        id: 'p3', level: 1, type: 'numeric', tag: 'Bits needed',
        prompt: 'In teleportation, how many classical bits must Alice send to Bob for each qubit teleported?',
        answer: 2, tol: 0.001,
        hints: ['Count the possible results of Alice’s joint measurement.'],
        solution: 'Alice’s joint measurement has four possible results, the four Bell states, and two bits are enough to say which one occurred. One quantum state, with its two complex amplitudes, is transferred using one shared entangled pair and two ordinary bits.'
      },
      {
        id: 'p4', level: 1, type: 'choice', tag: 'Before the bits arrive',
        prompt: 'In teleportation, what does Bob hold after Alice’s measurement but before her two bits arrive?',
        choices: ['The original state $a\\ket0 + b\\ket1$', 'A completely random qubit: each of four related states with probability $\\tfrac14$', 'Nothing: his qubit has collapsed to $\\ket0$', 'The state $a\\ket0 - b\\ket1$ exactly'],
        answer: 1,
        hints: ['Each of Alice’s four results is equally likely, and each leaves Bob a different state.'],
        why: ['Only after the correction does he have the original.', 'Correct: averaged over Alice’s results, his qubit is $\\tfrac12$ times the identity, a completely random qubit.', 'His qubit is in one of four states that depend on $a$ and $b$, not in $\\ket0$.', 'That is what he holds only if Alice’s result was $\\Phi^-$.'],
        solution: 'Bob holds $a\\ket0 + b\\ket1$, $a\\ket0 - b\\ket1$, $b\\ket0 + a\\ket1$, or $-b\\ket0 + a\\ket1$, each with probability $\\tfrac14$. Their density matrices average to $\\tfrac12\\begin{pmatrix} 1 & 0 \\\\ 0 & 1\\end{pmatrix}$, so until the bits arrive Bob’s qubit carries no information about $\\ket\\psi$, and nothing has traveled faster than light.'
      },
      {
        id: 'p5', level: 2, type: 'numeric', tag: 'Sixteen items',
        prompt: 'A search among $N = 16$ items starts with every amplitude $\\tfrac14$. After one full step (flip the marked sign, then reflect about the average), what is the probability of finding the marked item?',
        answer: 0.4727, tol: 0.01,
        hints: ['After the flip, fifteen amplitudes are $\\tfrac14$ and one is $-\\tfrac14$. Find the average.', 'The marked amplitude becomes $2\\bar a + \\tfrac14$.'],
        solution: 'The average after the flip is $\\bar a = \\dfrac{15(\\tfrac14) - \\tfrac14}{16} = \\dfrac{14}{64} = 0.21875$. The marked amplitude becomes $2(0.21875) + 0.25 = 0.6875$, and the others $2(0.21875) - 0.25 = 0.1875$. So $P = 0.6875^2 = 0.473$. Check: $0.473 + 15(0.1875)^2 = 0.473 + 0.527 = 1$. Two more steps raise it to $0.961$.'
      },
      {
        id: 'p6', level: 2, type: 'numeric', tag: 'A forgotten correction',
        prompt: 'In teleportation, Alice’s result is $\\Phi^-$, so Bob’s qubit is $a\\ket0 - b\\ket1$, but Bob forgets to apply $Z$. With $a = 0.6$ and $b = 0.8$, what is $\\big|\\braket{\\psi}{\\psi_{\\text{Bob}}}\\big|^2$, the probability that his qubit would pass a test for the original state $\\ket\\psi = a\\ket0 + b\\ket1$?',
        answer: 0.0784, tol: 0.01,
        hints: ['$\\braket{\\psi}{\\psi_{\\text{Bob}}} = a^*a + b^*(-b)$.'],
        solution: '$\\braket{\\psi}{\\psi_{\\text{Bob}}} = (0.6)(0.6) + (0.8)(-0.8) = 0.36 - 0.64 = -0.28$, so the probability is $0.28^2 = 0.0784$. Without the correction Bob’s qubit is almost orthogonal to the original. The two classical bits are essential.'
      },
      {
        id: 'p7', level: 2, type: 'numeric', tag: 'A million items',
        prompt: 'About how many full steps of quantum search are needed to find one marked item among $N = 10^6$? Use $\\tfrac{\\pi}{4}\\sqrt N$ and round to the nearest whole number.',
        answer: 785, tol: 0.01,
        hints: ['$\\sqrt{10^6} = 1000$.'],
        solution: '$\\tfrac{\\pi}{4}\\sqrt{10^6} = \\tfrac{\\pi}{4}(1000) = 785$. A classical search needs about $N/2 = 500\\,000$ looks on average. The quantum advantage for search is a square root, not exponential, but it grows without limit as $N$ grows.'
      },
      {
        id: 'p8', level: 3, type: 'expr', tag: 'One step, any N',
        prompt: 'A search among $N$ items starts with every amplitude $1/\\sqrt N$. Find the probability of the marked item after one full step. Enter it in terms of `N`.',
        answer: '(3*N - 4)^2/N^3', vars: { N: [4, 100] }, placeholder: '(...)^2/N^3',
        hints: ['After the flip, the average is $\\bar a = \\dfrac{(N - 1) - 1}{N}\\cdot\\dfrac{1}{\\sqrt N} = \\dfrac{N - 2}{N\\sqrt N}$.', 'The marked amplitude becomes $2\\bar a + \\dfrac{1}{\\sqrt N}$.'],
        solution: 'With $s = 1/\\sqrt N$, after the flip $\\bar a = \\dfrac{(N - 2)s}{N}$, and the marked amplitude becomes $2\\bar a + s = \\Big(\\dfrac{2(N - 2)}{N} + 1\\Big)s = \\dfrac{3N - 4}{N}\\,s$. Squaring, $P = \\dfrac{(3N - 4)^2}{N^2}\\cdot\\dfrac1N = \\dfrac{(3N - 4)^2}{N^3}$. Checks: $N = 4$ gives $1$; $N = 8$ gives $\\tfrac{400}{512} = 0.781$; $N = 16$ gives $0.473$. For large $N$ it is about $9/N$, nine times the starting value $1/N$.'
      },
      {
        id: 'p9', level: 3, type: 'numeric', tag: 'The best imperfect copy',
        prompt: 'A machine copies $\\ket0$ perfectly: $U\\ket0\\ket{\\text{blank}} = \\ket0\\ket0$. It is then fed $\\ket{+} = \\tfrac{1}{\\sqrt2}\\big(\\ket0 + \\ket1\\big)$, and its output is $\\ket{\\text{out}} = U\\ket{+}\\ket{\\text{blank}}$. Like every quantum step, $U$ preserves inner products. What is the largest possible probability that the output passes a test for two perfect copies of $\\ket{+}$, that is, the largest possible value of $\\big|\\big(\\bra{+}\\bra{+}\\big)\\ket{\\text{out}}\\big|^2$?',
        answer: 0.933, tol: 0.005,
        hints: ['Preserving inner products fixes one component of $\\ket{\\text{out}}$: its overlap with $\\ket0\\ket0 = U\\ket0\\ket{\\text{blank}}$ equals the overlap of the two inputs, $\\braket{0}{+}\\braket{\\text{blank}}{\\text{blank}} = \\tfrac{1}{\\sqrt2}$.', 'Write $\\ket{\\text{out}} = \\tfrac{1}{\\sqrt2}\\ket{00} + \\ket{r}$ with $\\ket{r}$ orthogonal to $\\ket{00}$, and split $\\ket{+}\\ket{+}$ the same way. Normalization fixes the length of $\\ket{r}$, and the Schwarz inequality (Lesson 3.1) bounds the overlap of the two perpendicular parts.'],
        solution: '**The fixed part.** $U$ preserves inner products, so $\\big(\\bra0\\bra0\\big)\\ket{\\text{out}} = \\big(\\bra0\\bra{\\text{blank}}\\big)\\big(\\ket{+}\\ket{\\text{blank}}\\big) = \\braket{0}{+} = \\tfrac{1}{\\sqrt2}$. So $\\ket{\\text{out}} = \\tfrac{1}{\\sqrt2}\\ket{00} + \\ket{r}$, with $\\ket{r}$ orthogonal to $\\ket{00}$ and, since $\\ket{\\text{out}}$ has length one, $\\braket{r}{r} = 1 - \\tfrac12 = \\tfrac12$.\n\n**The target.** $\\ket{+}\\ket{+} = \\tfrac12\\big(\\ket{00} + \\ket{01} + \\ket{10} + \\ket{11}\\big) = \\tfrac12\\ket{00} + \\ket{t}$, with $\\ket{t}$ orthogonal to $\\ket{00}$ and $\\braket{t}{t} = \\tfrac34$.\n\n**The overlap.** $\\big(\\bra{+}\\bra{+}\\big)\\ket{\\text{out}} = \\tfrac12\\cdot\\tfrac{1}{\\sqrt2} + \\braket{t}{r}$, and the Schwarz inequality gives $|\\braket{t}{r}| \\le \\sqrt{\\tfrac34}\\,\\sqrt{\\tfrac12} = \\tfrac{\\sqrt3}{2\\sqrt2}$, with equality when $\\ket{r}$ points along $\\ket{t}$. So the overlap is at most $\\tfrac{1 + \\sqrt3}{2\\sqrt2}$, and the probability at most $\\tfrac{(1 + \\sqrt3)^2}{8} = \\tfrac{2 + \\sqrt3}{4} \\approx 0.933$. The machine with $U\\ket1\\ket{\\text{blank}} = \\tfrac{1}{\\sqrt3}\\big(\\ket{01} + \\ket{10} + \\ket{11}\\big)$, which is orthogonal to $\\ket{00}$ as unitarity requires, reaches this value.\n\n**Interpretation.** Copying $\\ket0$ perfectly forces a failure rate of at least 7 percent on $\\ket{+}$, a measured form of the no-cloning theorem. A machine that copied every state perfectly would even let Alice signal through a shared singlet: if she measures along $z$, Bob’s spin is left up or down along $z$, and all his copies agree along $z$; if she measures along $x$, his copies give a half-and-half mix along $z$. Bob would read her choice from his own record, which Lesson 8.1 showed is impossible.'
      }
    ],
    keyIdeas: [
      'A qubit is any two-state system, $a\\ket0 + b\\ket1$; $n$ qubits have $2^n$ amplitudes, and a computation is a sequence of unitary steps followed by a measurement.',
      'Linearity forbids copying an unknown state: a machine that copies $\\ket0$ and $\\ket1$ turns $a\\ket0 + b\\ket1$ into the entangled $a\\ket{00} + b\\ket{11}$. Only known orthogonal states can be copied.',
      'Teleportation transfers an unknown qubit using a shared entangled pair, a joint measurement with four equally likely results, two classical bits, and a correction. The original is destroyed and nothing travels faster than light.',
      'Quantum search amplifies the marked amplitude by interference: flip its sign, reflect about the average, and repeat about $\\tfrac{\\pi}{4}\\sqrt N$ times.'
    ],
    equations: [
      { label: 'No cloning', tex: 'U\\big(a\\ket0 + b\\ket1\\big)\\ket{\\text{blank}} = a\\ket{00} + b\\ket{11} \\ne \\big(a\\ket0 + b\\ket1\\big)^{\\otimes 2}' },
      { label: 'Bell states', tex: '\\ket{\\Phi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{00} \\pm \\ket{11}\\big), \\quad \\ket{\\Psi^\\pm} = \\tfrac{1}{\\sqrt2}\\big(\\ket{01} \\pm \\ket{10}\\big)' },
      { label: 'Search step', tex: 'a_{\\text{marked}} \\to -a_{\\text{marked}}, \\qquad a \\to 2\\bar a - a' },
      { label: 'Search probability', tex: 'P_k = \\sin^2\\big((2k + 1)\\theta\\big), \\qquad \\sin\\theta = \\frac{1}{\\sqrt N}' }
    ],
    terms: [
      { term: 'Qubit', def: 'A two-state quantum system, $a\\ket0 + b\\ket1$, used to carry quantum information.' },
      { term: 'No-cloning theorem', def: 'No physical process can copy an arbitrary unknown quantum state; proved in 1982 by Wootters and Zurek, and independently by Dieks.' },
      { term: 'Bell states', def: 'The four maximally entangled two-qubit states $\\ket{\\Phi^\\pm}$ and $\\ket{\\Psi^\\pm}$, which form a basis.' },
      { term: 'Quantum teleportation', def: 'The transfer of an unknown qubit state using a shared entangled pair and two classical bits, destroying the original; proposed by Bennett and colleagues in 1993.' },
      { term: 'Grover’s algorithm', def: 'A quantum search that finds one marked item among $N$ in about $\\tfrac{\\pi}{4}\\sqrt N$ steps, by repeated sign flips and reflections about the average.' }
    ],
    further: [
      'M. A. Nielsen and I. L. Chuang, *Quantum Computation and Quantum Information* (Cambridge, 10th anniversary ed., 2010), the standard text on qubits, teleportation, algorithms, and error correction.',
      'C. H. Bennett et al., *Physical Review Letters* 70, 1895 (1993), which proposed teleportation; W. K. Wootters and W. H. Zurek, *Nature* 299, 802 (1982), on no-cloning.',
      'For the road ahead: a first course in quantum field theory, condensed matter, or atomic and optical physics will build directly on Parts I to III of this course.'
    ]
  });
})();
