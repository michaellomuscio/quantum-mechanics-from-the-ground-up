/* Start here · Lesson 0.1: how the course works. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- the lecture player, drawn as a labeled diagram (beats 7 and 8) ----------
  // Stage rectangle, caption strip, and control bar, laid out like the real player.
  const PL = { x: 300, y: 118, w: 680, h: 382 };
  PL.capY = PL.y + PL.h; PL.capH = 38; PL.barY = PL.capY + PL.capH; PL.barH = 52;
  const BAR = (() => {
    const y = PL.barY + PL.barH / 2, x = PL.x;
    return {
      play: [x + 24, y], prev: [x + 60, y], next: [x + 96, y], scrub: [x + 126, x + 286, y], time: [x + 300, y],
      rate: [x + 418, y], pill: [x + 446, x + 570, y], cc: [x + 594, y], list: [x + 627, y], full: [x + 660, y]
    };
  })();
  function drawPlayer(g, s, hi) {
    const c = g.c, ctx = g.ctx;
    // the picture
    g.rect(PL.x, PL.y, PL.w, PL.h, { fill: '#111114', color: '#2A2A2F', width: 1.5 });
    const F = g.frame(PL.x + 60, PL.y + 70, PL.w - 120, PL.h - 150, [0, 2], [-1.3, 1.3]);
    g.fn(F, x => Math.sin(TAU * x - 1.4 * s.T), { color: c.purple, width: 2.5, alpha: 0.85 });
    g.text('the lecture picture', PL.x + 18, PL.y + 26, { font: 'mono', size: 14, color: c.fg3 });
    // Continue button, lower right of the picture
    const cb = [PL.x + PL.w - 152, PL.y + PL.h - 54, 136, 38];
    g.rect(cb[0], cb[1], cb[2], cb[3], { fill: '#7B2FBE' });
    g.text('Continue', cb[0] + 14, cb[1] + 19, { font: 'heading', size: 16, color: '#F8F8F8' });
    g.text('SPACE', cb[0] + 92, cb[1] + 20, { font: 'mono', size: 10, color: '#E2E2E6' });
    // captions strip
    g.rect(PL.x, PL.capY, PL.w, PL.capH, { fill: '#0E0E10', color: '#242428', width: 1 });
    g.text('Captions show the words being spoken.', PL.x + 16, PL.capY + PL.capH / 2, { size: 15, color: '#E2E2E6' });
    // control bar
    g.rect(PL.x, PL.barY, PL.w, PL.barH, { fill: '#0E0E10', color: '#242428', width: 1 });
    const fg = '#E2E2E6';
    const [px, py] = BAR.play; g.poly([[px - 6, py - 9], [px - 6, py + 9], [px + 9, py]], { fill: fg, close: true });
    const tri = (x, y, dir) => g.poly([[x - 6 * dir, y - 8], [x - 6 * dir, y + 8], [x + 6 * dir, y]], { color: fg, width: 1.6, close: true });
    tri(BAR.prev[0] + 3, BAR.prev[1], -1); g.line(BAR.prev[0] - 7, BAR.prev[1] - 8, BAR.prev[0] - 7, BAR.prev[1] + 8, { color: fg, width: 1.6 });
    tri(BAR.next[0] - 3, BAR.next[1], 1); g.line(BAR.next[0] + 7, BAR.next[1] - 8, BAR.next[0] + 7, BAR.next[1] + 8, { color: fg, width: 1.6 });
    const [s0, s1, sy] = BAR.scrub;
    g.line(s0, sy, s1, sy, { color: '#3B3B42', width: 4 });
    g.line(s0, sy, s0 + (s1 - s0) * 0.38, sy, { color: '#A96BDB', width: 4 });
    g.dot(s0 + (s1 - s0) * 0.38, sy, { r: 6, color: '#F8F8F8' });
    g.text('1:52 / 4:48', BAR.time[0], BAR.time[1], { font: 'mono', size: 12, color: '#B8B8BF' });
    g.text('1×', BAR.rate[0], BAR.rate[1], { font: 'mono', size: 13, color: fg, align: 'center' });
    const [p0, p1, pyy] = BAR.pill;
    g.rect(p0, pyy - 15, p1 - p0, 30, { fill: '#1D1426', color: '#7B2FBE', width: 1.5 });
    g.text('Auto-pause on', (p0 + p1) / 2, pyy, { font: 'heading', size: 13, color: '#F8F8F8', align: 'center' });
    const [cx, cy] = BAR.cc; g.rect(cx - 11, cy - 8, 22, 16, { color: '#C49AE8', width: 1.6 }); g.text('CC', cx, cy + 0.5, { font: 'heading', size: 9, color: '#C49AE8', align: 'center' });
    const [lx, ly] = BAR.list; [-6, 0, 6].forEach(d => { g.line(lx - 4, ly + d, lx + 9, ly + d, { color: fg, width: 1.6 }); g.dot(lx - 9, ly + d, { r: 1.4, color: fg, ring: false }); });
    const [fx, fy] = BAR.full;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { g.line(fx + a * 9, fy + b * 9, fx + a * 9, fy + b * 4, { color: fg, width: 1.6 }); g.line(fx + a * 9, fy + b * 9, fx + a * 4, fy + b * 9, { color: fg, width: 1.6 }); });
    // highlight
    if (hi) {
      const a = hi.alpha;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c.gold; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(hi.box[0], hi.box[1], hi.box[2], hi.box[3]); ctx.stroke(); ctx.restore();
      g.line(hi.from[0], hi.from[1], hi.to[0], hi.to[1], { color: c.gold, width: 1.5, alpha: a });
      g.md('call' + hi.k, hi.text, hi.at[0], hi.at[1], { size: 22, width: hi.width || 200, anchor: hi.anchor, color: c.fg, alpha: a });
    }
  }
  // one callout per narration segment (cue): which control, where its label goes
  const CALL = [
    null,
    { box: [BAR.pill[0] - 6, BAR.pill[2] - 21, BAR.pill[1] - BAR.pill[0] + 12, 42], to: [BAR.pill[1] + 6, BAR.pill[2] - 4], at: [1004, 380], from: [1004, 420], anchor: 'nw', text: '**Auto-pause** is on at the start: the lecture stops after every step.' },
    { box: [PL.x + PL.w - 158, PL.y + PL.h - 60, 148, 50], to: [PL.x + PL.w - 10, PL.y + PL.h - 35], at: [1004, 300], from: [1004, 340], anchor: 'nw', text: 'Press **Continue**, or the space bar, to go on.' },
    { box: [BAR.prev[0] - 16, BAR.prev[1] - 18, BAR.next[0] - BAR.prev[0] + 32, 36], to: [BAR.prev[0] - 16, BAR.prev[1]], at: [280, 455], from: [280, 535], anchor: 'ne', text: 'Back or forward one **step**. The arrow keys do the same.' },
    { box: [PL.x - 4, PL.capY - 2, PL.w + 8, PL.capH + 4], to: [PL.x - 4, PL.capY + PL.capH / 2], at: [280, 380], from: [280, 460], anchor: 'ne', text: '**Captions** are on at the start. The C key turns them off and on.' },
    { box: [BAR.list[0] - 15, BAR.list[1] - 17, 30, 34], to: [BAR.list[0] + 15, BAR.list[1] - 10], at: [1004, 380], from: [1004, 420], anchor: 'nw', text: 'The **transcript**: the whole lecture as text. Select a line to jump there.' },
    { box: [BAR.rate[0] - 17, BAR.rate[1] - 17, 34, 34], to: [BAR.rate[0], BAR.rate[1] + 17], at: [BAR.rate[0], 606], from: [BAR.rate[0], 604], anchor: 'n', width: 320, text: '**Speed**, from 0.75× to 2×.' },
    { box: [BAR.full[0] - 15, BAR.full[1] - 17, 30, 34], to: [BAR.full[0] + 15, BAR.full[1]], at: [1004, 470], from: [1004, 510], anchor: 'nw', text: '**Full screen**. The F key does the same.' }
  ];

  QM.lesson({
    id: 's0l1',
    title: 'How this course works',
    hook: 'A map of the course, how each lesson is built, and how to get the most out of it.',
    objectives: [
      'Name the three parts of the course and say why the mathematics comes first.',
      'Use the lecture player: Auto-pause and Continue, steps, captions, the transcript, speed, and full screen.',
      'Enter numbers and expressions so the answer checker reads them correctly.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Start here · Lesson 0.1', title: 'How this course works', sub: 'The road from calculus to quantum mechanics, and how to travel it' },
        say: ['Welcome to Quantum Mechanics from the Ground Up.', 'This short first lesson shows where the course goes, how each lesson is built, and how to get the most out of it.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['What quantum mechanics is', 'The map: three parts, and why the mathematics comes first', 'How a lesson is built', 'Using the lecture player', 'Checking your answers, and a good pace'] },
        say: ['Here is the plan.', 'First, what quantum mechanics is.', 'Then the map of the course, and why it starts with mathematics.', 'Then the five sections of a lesson.', 'Then the controls of this lecture player.', 'And finally, how your answers are checked, and a good pace to keep.'],
        hold: 0.5
      },
      {
        section: 'What quantum mechanics is',
        show: {
          type: 'canvas', title: 'What quantum mechanics is',
          setup(g) {
            const n = 360, xs = [], V = [], basis = [[], [], []];
            for (let i = 0; i < n; i++) { const x = -4.2 + 8.4 * i / (n - 1); xs.push(x); V.push(0.5 * x * x); for (let k = 0; k < 3; k++) basis[k].push(g.N.hoPsi(k, x)); }
            g.state.wave = { xs: xs, V: V, basis: basis };
          },
          draw(g, s) {
            const c = g.c, W = g.state.wave, cf = [[0, 0.62, 0], [1, 0.62, 0.8], [2, 0.48, 2.1]];
            const norm = Math.sqrt(cf.reduce((a, q) => a + q[1] * q[1], 0)), t = 0.9 * s.T;
            const F = g.frame(110, 160, 640, 430, [-4.2, 4.2], [0, 1.25]);
            const re = [], im = [];
            for (let i = 0; i < W.xs.length; i++) {
              let r = 0, m = 0;
              cf.forEach((q, k) => { const ph = -(q[0] + 0.5) * t + q[2], b = q[1] / norm * W.basis[k][i]; r += b * Math.cos(ph); m += b * Math.sin(ph); });
              re.push(r); im.push(m);
            }
            g.potential(F, W.xs, W.V, { scale: 0.13, alpha: 0.35 });
            g.phaseArea(F, W.xs, re, im, { scale: 1.45, outlineColor: '#F8F8F8' });
            const a2 = g.alpha(s, 2);
            g.ctx.save(); g.ctx.globalAlpha = a2; g.P.phaseWheel(g.ctx, 860, 300, 34, 'dark', c); g.ctx.restore();
            g.md('l1', '**Height:** where the particle is likely to be found', 820, 400, { size: 23, width: 380, anchor: 'nw', color: c.fg, alpha: a2 });
            g.md('l2', '**Color:** the phase, an angle you learn to read in the first unit', 910, 300, { size: 23, width: 300, anchor: 'w', color: c.fg, alpha: a2 });
            g.md('l3', 'A quantum wave in a bowl-shaped potential', 430, 625, { size: 21, color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Quantum mechanics is the physics of very small things: electrons, atoms, molecules, and light.', 'It explains why atoms are stable, why they glow in sharp colors, and how a particle can cross a barrier it could never climb.', 'Its predictions are probabilities, computed from a wave described by complex numbers. In this picture, height marks where the particle is likely to be, and color shows the phase.', 'By the end of this course, you will be able to read pictures like this one, and calculate them.']
      },
      {
        section: 'The map',
        show: {
          type: 'canvas', title: 'The map of the course',
          draw(g, s) {
            const c = g.c;
            const parts = (QM.parts || []).filter(p => p.id !== 'start');
            const cols = [[72, 410], [452, 760], [800, 1208]];
            parts.slice(0, 3).forEach((p, ci) => {
              const units = (QM.units || []).filter(u => u.part === p.id);
              const nLessons = units.reduce((acc, u) => acc + u.lessons.length, 0);
              const a = g.alpha(s, ci + 1, 0.5), x0 = cols[ci][0], w = cols[ci][1] - cols[ci][0];
              const head = p.title.split(' · ');
              g.text((head[0] + ' · ' + nLessons + ' lessons').toUpperCase(), x0, 150, { font: 'mono', size: 14, color: '#C49AE8', alpha: a });
              g.md('ph' + ci, '**' + (head[1] || head[0]) + '**', x0, 180, { size: 23, anchor: 'w', color: c.fg, alpha: a });
              const top = 240, dy = units.length > 7 ? 52 : 60, bx = x0 + 19;
              if (units.length > 1) g.line(bx, top, bx, top + dy * (units.length - 1), { color: '#3B3B42', width: 2, alpha: a });
              units.forEach((u, j) => {
                const aj = g.clamp((s.cue >= ci + 1 ? (s.T - s.cues[ci + 1]) : -1) * 3 - j * 0.45, 0, 1);
                const y = top + dy * j;
                g.circle(bx, y, 19, { fill: '#1D1426', color: '#7B2FBE', width: 2, alpha: aj });
                g.text(String(u.num), bx, y + 1, { font: 'heading', size: 15, color: '#F8F8F8', align: 'center', alpha: aj });
                g.md('ut' + ci + '-' + j, u.title, bx + 32, y, { size: 19, width: w - 56, anchor: 'w', color: '#E2E2E6', alpha: aj });
              });
            });
            if (s.cue >= 1) { g.text('→', 431, 180, { font: 'heading', size: 26, color: '#6B6B73', align: 'center', alpha: g.alpha(s, 2) }); g.text('→', 780, 180, { font: 'heading', size: 26, color: '#6B6B73', align: 'center', alpha: g.alpha(s, 3) }); }
          }
        },
        say: ['Here is the map. The course has three parts.', 'Part one is the mathematics: complex numbers, probability, linear algebra, differential equations, functions as vectors, and calculus in three dimensions.', 'Part two is one short unit of physics background: energy, waves, light, and the experiments that broke classical physics.', 'Part three is quantum mechanics itself, in eight units: from the wave function and the Schrödinger equation, through atoms and spin, to what it all means.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Why the mathematics comes first', cols: 3,
          cards: [
            { k: 'UNIT M1', head: 'Complex numbers', body: 'The wave of quantum mechanics is complex valued.', at: 1 },
            { k: 'UNIT M3', head: 'Linear algebra', body: 'States behave like vectors, and the results of measurements are eigenvalues.', at: 2 },
            { k: 'UNIT M4', head: 'Differential equations', body: 'The central law, the Schrödinger equation, is one.', at: 3 }
          ]
        },
        say: ['Why start with mathematics? Because quantum mechanics is written in it, and meeting new mathematics in the middle of the physics turns the physics into a blur.','Complex numbers come first, because the wave of quantum mechanics is complex valued.', 'Then linear algebra, because states behave like vectors, and the results of measurements are eigenvalues.', 'And differential equations, because the central law, the Schrödinger equation, is one.']
      },
      {
        show: { type: 'big', kicker: 'WHAT YOU NEED', text: 'Calculus, and nothing else.', sub: 'Derivatives, integrals, and Taylor series. Everything else is built here, slowly, with every step shown.' },
        say: ['What do you need before you begin? Calculus: derivatives, integrals, including substitution and integration by parts, and Taylor series.', 'Nothing else is assumed. When a lesson uses an earlier idea, it says where it came from, with the key formula on screen.']
      },
      {
        section: 'Inside a lesson',
        show: {
          type: 'cards', title: 'The five sections of a lesson', cols: 5,
          cards: [
            { k: '01', head: 'Lecture', body: 'Short narrated steps, with questions along the way.', at: 1 },
            { k: '02', head: 'Explore', body: 'Simulations, with tasks that ask you to predict first.', at: 2 },
            { k: '03', head: 'Worked examples', body: 'Solutions revealed one step at a time.', at: 3 },
            { k: '04', head: 'Practice', body: 'Warm-ups to challenges, with hints and full solutions.', at: 4 },
            { k: '05', head: 'Summary', body: 'Key ideas, equations to know, and new terms.', at: 5 }
          ]
        },
        say: ['Lessons follow one plan, in five sections.', 'First, a lecture like this one, in short steps, with an occasional question for you to answer.', 'Then Explore: simulations to drag and adjust, with tasks that ask you to predict before you look.', 'Then worked examples, revealed one step at a time. Try each step on paper first.', 'Then practice problems, from warm-ups to challenges, each with hints and a full solution.', 'And last, a summary of the key ideas, equations, and new terms.']
      },
      {
        section: 'The lecture player',
        show: {
          type: 'canvas', title: 'The lecture player',
          draw(g, s) {
            const k = s.cue, spec = CALL[k];
            drawPlayer(g, s, spec ? Object.assign({ k: k, alpha: g.alpha(s, k) }, spec) : null);
          }
        },
        say: ['Now the player itself. Below the picture are the captions, and below them a row of controls, much like a video player.', 'The most important control is Auto-pause, which starts switched on. The lecture then stops at the end of every step, so you have time to think.', 'When you are ready, press the Continue button in the corner of the picture, or the space bar.', 'To go back or forward one step, use these two buttons, or the arrow keys.'],
        ask: { q: 'With Auto-pause on, what happens when a step of the lecture ends?', choices: ['The lecture waits until you press Continue or the space bar', 'The lecture jumps ahead to the practice problems', 'The step plays again from the start', 'Nothing: the lecture plays straight through'], answer: 0, explain: 'Auto-pause holds the lecture at the end of each step. Press **Continue** or the space bar when you are ready, or switch Auto-pause off to watch straight through.' }
      },
      {
        say: ['Captions are on at the start, and the C key turns them off and on.', 'The transcript button opens the whole lecture as text, divided into sections. Select any line to jump to that moment.', 'The speed button steps through speeds from three quarters up to twice normal.', 'And the last button fills the screen. The F key does the same.']
      },
      {
        section: 'Checking your answers',
        show: {
          type: 'canvas', title: 'Typing answers the checker can read',
          draw(g, s) {
            const c = g.c, cols = [72, 330, 790];
            const a0 = g.alpha(s, 0);
            ['ANSWER', 'TYPE IT LIKE', 'NOTES'].forEach((h, j) => g.text(h, cols[j], 162, { font: 'mono', size: 14, color: c.fg3, alpha: a0 }));
            g.line(72, 182, 1208, 182, { color: '#3B3B42', width: 1, alpha: a0 });
            const rows = [
              ['A number', '`0.25`, `1/4`, `sqrt(2)/2`, `3.2e-19`', 'Usually accepted within 2%'],
              ['An expression', '`a*exp(a*x)`, `x^2*sin(x)`', '`^` power, `*` times, `pi`, `sqrt()`'],
              ['A complex number', '`3 - 2i`, `-i`, `0.5 + 1.5i`', 'Simplified to $a + bi$']
            ];
            rows.forEach((r, i) => {
              const a = g.alpha(s, i + 1), y = 222 + 64 * i;
              g.md('c0' + i, '**' + r[0] + '**', cols[0], y, { size: 24, anchor: 'w', color: c.fg, alpha: a });
              g.md('c1' + i, r[1], cols[1], y, { size: 24, anchor: 'w', color: c.fg, alpha: a });
              g.md('c2' + i, r[2], cols[2], y, { size: 22, anchor: 'w', color: c.fg2, alpha: a });
              g.line(72, y + 32, 1208, y + 32, { color: '#242428', width: 1, alpha: a });
            });
            // a mock answer box with the preview, as the practice pages show it
            const a4 = g.alpha(s, 4);
            if (a4 > 0) {
              g.rect(72, 455, 470, 54, { fill: '#131315', color: '#3B3B42', width: 1.5, alpha: a4 });
              g.text('a*exp(a*x)', 92, 482, { font: 'mono', size: 22, color: c.fg, alpha: a4 });
              g.rect(560, 455, 110, 54, { fill: '#7B2FBE', alpha: a4 });
              g.text('Check', 615, 482, { font: 'heading', size: 20, color: '#F8F8F8', align: 'center', alpha: a4 });
              let tex = 'a \\cdot \\exp\\left(a \\cdot x\\right)';
              try { tex = QM.expr.toTex(QM.expr.parse('a*exp(a*x)', ['a', 'x'])); } catch (e) { /* keep the fallback */ }
              g.md('prev', 'Reads as $' + tex + '$', 72, 548, { size: 24, anchor: 'w', color: c.fg2, alpha: a4 });
              g.md('why', 'The preview shows how your typing was read, before you check.', 720, 500, { size: 24, width: 470, anchor: 'w', color: c.fg, alpha: a4 });
            }
          }
        },
        say: ['Practice problems check typed answers, and there are three kinds.', 'A number can be a decimal, a fraction, or a short formula like square root of two over two, and is usually accepted within two percent.', 'An expression uses calculator style: a caret for powers and a star for multiplication. The checker tries it at several sample values.', 'A complex number, which you meet in the next lesson, is typed as a plus b i, for example three minus two i.', 'Under each answer box, a preview shows how your typing was read, so you can catch a slip before you check.']
      },
      {
        show: { type: 'big', kicker: 'A SUGGESTED PACE', text: 'One lesson per sitting.', sub: 'Watch with Auto-pause on, work each example on paper, and try the warm-ups before any hints.' },
        say: ['Finally, a suggested pace: one lesson per sitting, with paper and a pencil nearby.', 'Watch with Auto-pause on, work each example on paper before revealing its steps, and try the warm-up problems before you look at any hints.', 'Your progress is saved in this browser, and each lesson ends with a button to mark it complete.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Three parts: the mathematics, the physics you need first, then quantum mechanics.',
            'Each lesson: lecture, explore, worked examples, practice, summary.',
            'With Auto-pause on, press Continue or the space bar after each step.',
            'Typed answers are checked as you go; the preview shows how they were read.'
          ]
        },
        say: ['To recap.', 'The course has three parts: the mathematics, the physics background, and then quantum mechanics.', 'Each lesson has a lecture, explore, worked examples, practice, and a summary.', 'With Auto-pause on, the lecture stops after each step until you continue.', 'And typed answers are checked as you go, with a preview of how they were read.', 'The next lesson starts with an equation that ordinary numbers cannot solve.']
      }
    ],
    explore: [
      {
        sim: 'tdse', title: 'A preview: a quantum wave meets a barrier',
        config: { preset: 'barrier', presets: ['free', 'barrier', 'harmonic'] },
        intro: 'A first look at Part III. The colored shape is a quantum wave packet: its height shows where the particle is likely to be found, and its color shows the phase. Do not worry about the symbols in the readouts yet; by Part III each one will be familiar.',
        tasks: [
          'Press **Reset** and watch the packet run into the barrier. Before it arrives, predict: will any of the wave get through? Then, once the two pieces have separated and before they reach the edges, read **P(right of 0)**, the chance of finding the particle beyond the barrier.',
          'Raise the barrier **Height** to about 4 and press **Reset**. Predict whether more or less of the wave gets through, then check **P(right of 0)** at the same moment as before.',
          'Choose **Harmonic**. The packet now swings back and forth in a bowl-shaped potential. Turn on **Classical particle** and compare its motion with the center of the wave.'
        ]
      }
    ],
    examples: [
      {
        title: 'Typing an expression the checker can read',
        prompt: 'Suppose the answer to a problem is $\\dfrac{\\sqrt3}{2}\\,e^{-x^2}$. How do you type it?',
        steps: [
          '**Write each piece in calculator style.** $\\sqrt3$ is `sqrt(3)`, and $e^{-x^2}$ is `exp(-x^2)`.',
          '**Join the pieces with operators.** Divide with `/` and multiply with `*`: `sqrt(3)/2*exp(-x^2)`.',
          '**Mind the order of operations.** A power applies only to what comes just before it, so `-x^2` means $-(x^2)$, as intended. By contrast, `exp(-x)^2` would mean $(e^{-x})^2 = e^{-2x}$.',
          '**Read the preview.** Under the answer box, the course shows how it read your typing. Here it shows $\\frac{\\sqrt{3}}{2} \\cdot \\exp\\left(-x^{2}\\right)$, which is the intended answer, so you can press **Check**.',
          '**Equivalent forms are fine.** `0.5*sqrt(3)*e^(-x^2)` is accepted too, because the checker compares values at sample points, not spelling.'
        ],
        takeaway: 'Type expressions the way a calculator reads them, and let the preview confirm what the checker will see.'
      },
      {
        title: 'A calculus warm-up: integration by parts',
        prompt: 'Evaluate $\\displaystyle\\int_0^{\\ln 2} x\\,e^{x}\\,dx$.',
        steps: [
          '**Choose the parts.** Let $u = x$, so $du = dx$, and $dv = e^{x}\\,dx$, so $v = e^{x}$.',
          '**Apply the rule.** $\\displaystyle\\int_0^{\\ln 2} u\\,dv = \\big[uv\\big]_0^{\\ln 2} - \\int_0^{\\ln 2} v\\,du = \\Big[x e^{x}\\Big]_0^{\\ln 2} - \\int_0^{\\ln 2} e^{x}\\,dx$.',
          '**The boundary term.** At $x = \\ln 2$ it is $\\ln 2 \\cdot e^{\\ln 2} = 2\\ln 2$, because $e^{\\ln 2} = 2$. At $x = 0$ it is $0$.',
          '**The remaining integral.** $\\displaystyle\\int_0^{\\ln 2} e^{x}\\,dx = \\big[e^{x}\\big]_0^{\\ln 2} = 2 - 1 = 1$.',
          '**Combine.** $2\\ln 2 - 1 \\approx 1.386 - 1 = 0.386$.',
          '**Check.** The integrand rises from $0$ to $2\\ln 2 \\approx 1.39$ across a width of $\\ln 2 \\approx 0.69$ and curves upward, so its area must be below the triangle under the straight line, $\\tfrac12(0.69)(1.39) \\approx 0.48$. It is.'
        ],
        takeaway: 'Integration by parts trades $\\int u\\,dv$ for a boundary term minus $\\int v\\,du$. Choose $u$ so that it gets simpler when you differentiate it.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'choice', tag: 'The map', prompt: 'Which part of the course teaches eigenvectors and eigenvalues?', choices: ['Part I · The mathematics', 'Part II · The physics you need first', 'Part III · Quantum mechanics', 'None: the course assumes them'], answer: 0, why: ['Unit M3, Linear algebra, builds them from scratch, and Part III then uses them constantly.', 'Part II covers energy, waves, light, and the experiments that led to quantum mechanics.', 'Part III uses eigenvectors heavily, but they are taught first, in Part I.', 'The course assumes only calculus. Eigenvectors are taught in Unit M3.'], hints: ['Part I teaches all the mathematics beyond calculus.'], solution: 'Part I, the mathematics. Lesson M3.5 introduces eigenvectors and eigenvalues, and Lesson M3.6 the Hermitian matrices whose eigenvalues are the possible results of measurements.' },
      { id: 'p2', level: 1, type: 'choice', tag: 'The player', prompt: 'Which key turns the captions off and on?', choices: ['C', 'F', 'The space bar', 'The right arrow'], answer: 0, why: ['C toggles the captions under the picture.', 'F switches full screen on and off.', 'The space bar plays and pauses, and continues after an Auto-pause.', 'The right arrow jumps to the next step.'], hints: ['Think of the first letter of the word.'], solution: 'C turns captions off and on. The other keys: F for full screen, the space bar to play, pause, or continue, and the arrow keys to move between steps.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Inside a lesson', prompt: 'In which section of a lesson can you reveal a solved problem one step at a time?', choices: ['Lecture', 'Explore', 'Worked examples', 'Summary'], answer: 2, why: ['The lecture is narrated, and it pauses after each step, but it is not a solved problem to reveal.', 'Explore has simulations with tasks to try.', 'Each worked example has a button that reveals the next step.', 'The summary lists key ideas, equations, and new terms.'], hints: ['Look for the section whose name says the work is already done.'], solution: 'Worked examples. Try each step on paper, then reveal it and compare. Practice problems also have full solutions, shown all at once.' },
      { id: 'p4', level: 1, type: 'multi', tag: 'What you need', prompt: 'Which of these does the course assume you already know? Select all that apply.', choices: ['Derivatives', 'Integration by parts', 'Taylor series', 'Complex numbers', 'Eigenvalues of matrices'], answer: [0, 1, 2], hints: ['The only prerequisite is calculus.'], solution: 'Only calculus is assumed: derivatives, integrals (including integration by parts), and Taylor series. Complex numbers are taught in Unit M1 and eigenvalues in Unit M3.' },
      { id: 'p5', level: 1, type: 'expr', tag: 'A derivative', prompt: 'Differentiate $e^{ax}$ with respect to $x$, where $a$ is a constant. Enter your answer using `a` and `x`.', answer: 'a*exp(a*x)', vars: { a: [0.5, 2], x: [-1, 1] }, placeholder: 'x^2*exp(-x)', hints: ['Use the chain rule: the exponent $ax$ has derivative $a$.'], solution: '$\\dfrac{d}{dx}e^{ax} = a\\,e^{ax}$, by the chain rule: the outer function $e^u$ is its own derivative, and the inner function $u = ax$ has derivative $a$. Typed, that is `a*exp(a*x)`. The exponential is the function whose derivative is a multiple of itself, which is why it solves so many equations in this course.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'The chain rule', prompt: 'Differentiate $e^{-x^2/2}$ with respect to $x$. Enter your answer using `x`.', answer: '-x*exp(-x^2/2)', vars: { x: [-2, 2] }, placeholder: 'x^2*exp(-x)', hints: ['The inner function is $u = -x^2/2$. What is $du/dx$?', 'The derivative is $e^{u}\\,\\dfrac{du}{dx}$, with $\\dfrac{du}{dx} = -x$.'], solution: 'With $u = -x^2/2$, $\\dfrac{du}{dx} = -x$, so $\\dfrac{d}{dx}e^{-x^2/2} = -x\\,e^{-x^2/2}$. Typed: `-x*exp(-x^2/2)`. Check: the slope is zero at $x = 0$, the top of the bump, and negative for $x > 0$, where the bump falls. This bell-shaped curve, the Gaussian, appears throughout the course, starting in Lesson M2.4.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Integration by parts', prompt: 'Evaluate $\\displaystyle\\int_0^2 x\\,e^{-x}\\,dx$. A decimal is fine, or an exact expression using `exp()`.', answer: 0.593994, tol: 0.01, hints: ['Take $u = x$ and $dv = e^{-x}dx$, so $du = dx$ and $v = -e^{-x}$.', 'Use $\\int u\\,dv = \\big[uv\\big] - \\int v\\,du$, and evaluate the boundary term from $0$ to $2$.'], solution: 'With $u = x$ and $dv = e^{-x}\\,dx$: $\\displaystyle\\int_0^2 xe^{-x}\\,dx = \\big[-xe^{-x}\\big]_0^2 + \\int_0^2 e^{-x}\\,dx = -2e^{-2} + \\big[-e^{-x}\\big]_0^2 = -2e^{-2} + 1 - e^{-2} = 1 - 3e^{-2} \\approx 0.594$. Check: the integrand is positive and never larger than $e^{-1} \\approx 0.37$, its value at $x = 1$, so the area over a width of $2$ must be below $0.74$. It is.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Boundary terms that vanish', prompt: 'Evaluate $\\displaystyle\\int_0^\\infty x^2 e^{-x}\\,dx$ by integrating by parts twice.', answer: 2, tolAbs: 1e-6, hints: ['First take $u = x^2$ and $dv = e^{-x}dx$. The boundary term $\\big[-x^2e^{-x}\\big]_0^\\infty$ is zero, because $e^{-x}$ shrinks faster than $x^2$ grows.', 'What remains is $2\\int_0^\\infty x e^{-x}\\,dx$. Integrate by parts once more, the same way.'], solution: 'With $u = x^2$ and $dv = e^{-x}dx$: $\\displaystyle\\int_0^\\infty x^2e^{-x}\\,dx = \\big[-x^2e^{-x}\\big]_0^\\infty + 2\\int_0^\\infty xe^{-x}\\,dx$. The boundary term is $0$ at both ends, because $x^2e^{-x} \\to 0$ as $x \\to \\infty$. Again with $u = x$: $\\displaystyle\\int_0^\\infty xe^{-x}\\,dx = \\big[-xe^{-x}\\big]_0^\\infty + \\int_0^\\infty e^{-x}\\,dx = 0 + 1 = 1$. So the answer is $2 \\cdot 1 = 2$. In quantum mechanics, integrals over all of space lose their boundary terms in exactly this way, because wave functions fall to zero far away.' }
    ],
    keyIdeas: [
      'The course has three parts: the mathematics (Part I), the physics you need first (Part II), and quantum mechanics itself (Part III).',
      'Only calculus is assumed. Everything else, from complex numbers to eigenvalues, is taught in Part I before the physics uses it.',
      'A lesson has five sections: lecture, explore, worked examples, practice, and summary.',
      'With Auto-pause on, the lecture stops after each step; press Continue or the space bar to go on.',
      'Typed answers are checked automatically: numbers, expressions in calculator style, and complex numbers as $a + bi$. The preview shows how your typing was read.'
    ],
    equations: [
      { label: 'The exponential', tex: '\\frac{d}{dx}\\,e^{ax} = a\\,e^{ax}' },
      { label: 'The chain rule', tex: '\\frac{d}{dx}\\,f\\big(g(x)\\big) = f^{\\prime}\\big(g(x)\\big)\\,g^{\\prime}(x)' },
      { label: 'Integration by parts', tex: '\\int_a^b u\\,dv = \\big[uv\\big]_a^b - \\int_a^b v\\,du' }
    ],
    terms: [
      { term: 'Auto-pause', def: 'A player setting, on at the start, that stops the lecture at the end of every step until you press Continue or the space bar.' },
      { term: 'Transcript', def: 'The full text of a lecture, divided into sections. Selecting a line jumps the lecture to that moment.' },
      { term: 'Worked example', def: 'A solved problem whose steps you reveal one at a time, ideally after trying each step yourself.' },
      { term: 'Integration by parts', def: 'The rule $\\int u\\,dv = uv - \\int v\\,du$, the product rule run backward.' }
    ],
    further: [
      'If your calculus feels rusty, review the chain rule, integration by parts, and Taylor series before Unit M1. All three are used from the first lessons.',
      'The **Formulas** and **Glossary** pages, linked at the top of every page, collect the equations and new terms from every lesson.'
    ]
  });
})();
