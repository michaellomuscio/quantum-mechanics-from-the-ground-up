/* Part III, Unit 8 (edition 2): simulations for "What it means".
     q8Loophole  the detection loophole in a CHSH test. Two sources are measured at the best settings
                 (a = 0°, a′ = 90°, b = 45°, b′ = 135°) with detectors of efficiency η:
                 the singlet (each particle detected independently with probability η), and a local
                 hidden-variable model built to exploit missing detections. With probability 2η − 1 a pair
                 carries a hidden direction λ (Alice answers sign cos(a − λ), Bob the opposite; always detected);
                 otherwise the pair carries a guess of both settings, each particle is detected only if its
                 side's setting matches the guess, and the answers are chosen to give E = −1, +1, −1, −1.
                 Every particle's behavior depends only on its own setting and λ, so the model is local, and
                 each side's detection rate is η for both settings. S is computed from coincidences only
                 (the fair-sampling assumption) or from every pair, scoring a missed particle as +1 for Alice
                 and −1 for Bob. Theory: coincidences, local |S| = 2 + 2(1 − η)/(3η − 1), quantum 2√2;
                 every pair, local |S| = 1 + η, quantum 2√2η² + 2(1 − η)², which exceeds 2 only for η > 2(√2 − 1).
     q8Grover    a quantum search among N items: amplitude bars, the sign flip of the marked item, the
                 reflection about the average, and the success probability against the number of steps.
   Nothing here touches the DOM at load time. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI, D2R = PI / 180;
  const fsOf = env => (env.stage ? 18 : 12);
  const mono = (ctx, s, x, y, size, color, align) => P.text(ctx, s, x, y, { size: size, color: color, align: align || 'left', font: P.fonts.mono(size) });
  const label = (ctx, s, x, y, size, color, align) => P.text(ctx, s, x, y, { size: size, color: color, align: align || 'left', font: P.fonts.label(size) });
  const minus = s => String(s).replace(/-/g, '−');

  // ======================================================================
  // q8Loophole
  // cfg: { eta (0.5..1), countAll, rate (trials per second), autoplay, seed, stageGrowth }
  // set({ eta, countAll, play, reset, run, at })   (at: the cue index whose start restarts the stage run)
  // ======================================================================
  const LP_ANG = [0, 90 * D2R, 45 * D2R, 135 * D2R], LP_PAIRS = [[0, 2], [0, 3], [1, 2], [1, 3]], LP_SIGN = [1, -1, 1, 1];
  const lpTheory = {
    qCoinc: () => -2 * Math.SQRT2,
    qAll: eta => -(2 * Math.SQRT2 * eta * eta + 2 * (1 - eta) * (1 - eta)),
    lCoinc: eta => -(2 + 2 * (1 - eta) / (3 * eta - 1)),
    lAll: eta => -(1 + eta)
  };
  QM.sim('q8Loophole', {
    title: 'The detection loophole',
    tag: 'TESTING BELL',
    mount(env, cfg) {
      const stage = env.stage;
      const st = { eta: U.clamp(cfg.eta !== undefined ? cfg.eta : 1, 0.5, 1), all: !!cfg.countAll, rate: cfg.rate || 200, playing: cfg.autoplay !== false };
      const seed0 = cfg.seed || 2015;
      let rng, acc, recent, tReset = 0, lastT = -1, budget = 0;
      function reset() {
        rng = U.rng(seed0 + Math.round(st.eta * 1000) + (st.all ? 7 : 0));
        acc = { n: [0, 0, 0, 0], qc: [0, 0, 0, 0], qcn: [0, 0, 0, 0], qa: [0, 0, 0, 0], lc: [0, 0, 0, 0], lcn: [0, 0, 0, 0], la: [0, 0, 0, 0], nA: [0, 0], dA: [0, 0] };
        recent = [];
        budget = 0;
      }
      reset();
      function trial() {
        const eta = st.eta, k = Math.min(3, Math.floor(4 * rng())), ix = LP_PAIRS[k][0], iy = LP_PAIRS[k][1], x = LP_ANG[ix], y = LP_ANG[iy];
        acc.n[k]++;
        // the singlet with inefficient detectors
        const A = rng() < 0.5 ? 1 : -1, B = rng() < Math.pow(Math.sin((y - x) / 2), 2) ? A : -A;
        const dA = rng() < eta, dB = rng() < eta;
        if (dA && dB) { acc.qc[k] += A * B; acc.qcn[k]++; }
        acc.qa[k] += (dA ? A : 1) * (dB ? B : -1);
        // the local model
        let LA, LB, lA, lB;
        if (rng() < 2 * eta - 1) {
          const lam = TAU * rng();
          LA = Math.cos(x - lam) >= 0 ? 1 : -1; LB = Math.cos(y - lam) >= 0 ? -1 : 1; lA = lB = true;
        } else {
          const gx = rng() < 0.5 ? 0 : 1, gy = rng() < 0.5 ? 2 : 3, r = rng() < 0.5 ? 1 : -1;
          lA = ix === gx; lB = iy === gy; LA = r; LB = (gx === 0 && gy === 3) ? r : -r;
        }
        if (lA && lB) { acc.lc[k] += LA * LB; acc.lcn[k]++; }
        acc.la[k] += (lA ? LA : 1) * (lB ? LB : -1);
        acc.nA[ix]++; if (lA) acc.dA[ix]++;
        recent.push({ dA: lA, dB: lB, A: LA, B: LB }); if (recent.length > 24) recent.shift();
      }
      function est(sum, n) {
        let S = 0, v = 0;
        for (let k = 0; k < 4; k++) { if (!n[k]) return null; const E = sum[k] / n[k]; S += LP_SIGN[k] * E; v += Math.max(1 - E * E, 1 / n[k]) / n[k]; }
        return { S: S, err: Math.sqrt(v) };
      }
      const estimates = () => (st.all ? { q: est(acc.qa, acc.n), l: est(acc.la, acc.n) } : { q: est(acc.qc, acc.qcn), l: est(acc.lc, acc.lcn) });
      const total = () => acc.n[0] + acc.n[1] + acc.n[2] + acc.n[3];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let bPlay = null, sEta = null, segMode = null;
      if (!stage) {
        const ctl = env.controls;
        sEta = UI.slider(ctl, { label: 'Detection efficiency $\\eta$', min: 0.5, max: 1, step: 0.01, value: st.eta, fmt: v => v.toFixed(2), onInput: v => { st.eta = v; reset(); } });
        segMode = UI.seg(ctl, { label: 'Pairs used for $S$', options: [['coinc', 'Both detected'], ['all', 'Every pair']], value: st.all ? 'all' : 'coinc', onChange: v => { st.all = v === 'all'; reset(); } });
        UI.slider(ctl, { label: 'Trials per second', min: 1, max: 3.7, step: 0.01, value: Math.log10(st.rate), fmt: v => String(Math.round(Math.pow(10, v))), onInput: v => { st.rate = Math.pow(10, v); } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Run 1000', onClick: () => { for (let i = 0; i < 1000; i++) trial(); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Settings $a = 0^\\circ$, $a\' = 90^\\circ$, $b = 45^\\circ$, $b\' = 135^\\circ$, one pair chosen at random each trial. With **Every pair**, a missed particle counts as $+1$ for Alice and $-1$ for Bob, so no particle can hide.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'n', label: 'trials' }, { key: 'used', label: 'pairs used (local)' },
        { key: 'sq', label: '$S$, quantum' }, { key: 'sl', label: '$S$, local model' },
        { key: 'zl', label: 'local beyond 2' }, { key: 'dA', label: 'Alice detects' }
      ]);
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env), e = estimates();
        const lw = stage ? 3 : 2.2;
        // ---------- left: S meter ----------
        const mx = stage ? 30 : 16, mw = w * 0.46 - mx;
        const M = P.frame(mx, hh * 0.14, mw, hh * (stage ? 0.3 : 0.26), [-4.2, 4.2], [0, 1]);
        label(ctx, st.all ? 'S from every pair (missed particles scored)' : 'S from pairs where both sides detect', M.x, M.y - fs * 0.9, fs, c.fg2);
        ctx.fillStyle = c.grid; ctx.fillRect(M.X(-2), M.y, M.X(2) - M.X(-2), M.h);
        mono(ctx, 'local theories', M.X(0), M.y + fs + 4, fs - 2, c.fg3, 'center');
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M.x, M.Y(0) + 0.5); ctx.lineTo(M.x + M.w, M.Y(0) + 0.5); ctx.stroke(); ctx.restore();
        [[-4, '−4'], [-2 * Math.SQRT2, '−2√2'], [-2, '−2'], [0, '0'], [2, '2'], [4, '4']].forEach(([v, lab]) => {
          const q = Math.abs(v + 2 * Math.SQRT2) < 1e-6;
          ctx.save(); ctx.strokeStyle = q ? c.purple : c.axis; ctx.lineWidth = q ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(M.X(v), q ? M.y : M.Y(0) - 6); ctx.lineTo(M.X(v), M.Y(0) + 4); ctx.stroke(); ctx.restore();
          mono(ctx, lab, M.X(v), M.Y(0) + fs + 6, fs - 2, q ? c.purple : c.fg3, 'center');
        });
        const meter = (es, y, col, square, name) => {
          label(ctx, name, M.x + M.w, y - fs * 0.7, fs - 1, col, 'right');
          if (!es) return;
          const v = U.clamp(es.S, -4.2, 4.2);
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M.X(U.clamp(es.S - es.err, -4.2, 4.2)), y); ctx.lineTo(M.X(U.clamp(es.S + es.err, -4.2, 4.2)), y); ctx.stroke(); ctx.restore();
          if (square) { ctx.fillStyle = col; const s_ = stage ? 12 : 9; ctx.fillRect(M.X(v) - s_ / 2, y - s_ / 2, s_, s_); }
          else P.dot(ctx, M.X(v), y, { r: stage ? 7 : 5, color: col, ring: c.bg });
        };
        meter(e.q, M.Y(0.68), c.purple, false, 'quantum');
        meter(e.l, M.Y(0.3), c.teal, true, 'local model');
        // ---------- left: the local model's last pairs ----------
        const sy = M.y + M.h + 3.2 * fs + 10, nS = 24, sq = Math.max(7, Math.min(stage ? 19 : 13, (mw - 70) / nS - 3)), stp = sq + 3, sx0 = mx + (stage ? 64 : 46);
        label(ctx, 'local model, latest pairs (hollow = not detected)', mx, sy - fs * 0.6, fs - 1, c.fg2);
        mono(ctx, 'Alice', sx0 - 8, sy + sq * 0.8, fs - 2, c.fg3, 'right');
        mono(ctx, 'Bob', sx0 - 8, sy + stp + sq * 0.8 + 4, fs - 2, c.fg3, 'right');
        for (let i = 0; i < nS; i++) {
          const o = recent[recent.length - nS + i], x = sx0 + i * stp;
          [[o && o.dA, o && o.A, sy], [o && o.dB, o && o.B, sy + stp + 4]].forEach(([d, v, y]) => {
            if (!o) { ctx.fillStyle = c.grid; ctx.globalAlpha = 0.6; ctx.fillRect(x, y, sq, sq); ctx.globalAlpha = 1; return; }
            const col = v > 0 ? c.purple : c.teal;
            if (d) { ctx.fillStyle = col; ctx.fillRect(x, y, sq, sq); }
            else { ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, y + 0.5, sq - 1, sq - 1); ctx.restore(); }
          });
        }
        const nT = total(), usedL = acc.lcn.reduce((a, b) => a + b, 0);
        const ty = sy + 2 * stp + 2.2 * fs + 6;
        mono(ctx, 'η = ' + st.eta.toFixed(2) + '   trials ' + nT, mx, ty, fs - 1, c.fg2);
        mono(ctx, 'local model: both detected in ' + (nT ? Math.round(100 * usedL / nT) : 0) + '% of pairs', mx, ty + fs + 8, fs - 1, c.fg2);
        // ---------- right: |S| against efficiency ----------
        const padL = stage ? 50 : 34, gx = w * 0.52 + padL, gw = w - gx - (stage ? 24 : 12);
        const G = P.frame(gx, hh * 0.1, gw, hh * 0.72, [0.5, 1], [1, 4.2]);
        ctx.fillStyle = c.grid; ctx.globalAlpha = 0.6; ctx.fillRect(G.x, G.Y(2), G.w, G.Y(1) - G.Y(2)); ctx.globalAlpha = 1;
        P.grid(ctx, G, c, { font: fs - 1, yticks: [1, 2, 2 * Math.SQRT2, 3, 4], xticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1], fmtY: v => (Math.abs(v - 2 * Math.SQRT2) < 1e-6 ? '2√2' : String(v)), fmtX: v => v.toFixed(1) });
        label(ctx, '|S| against detection efficiency η', G.x, G.y - fs * 0.8, fs, c.fg2);
        const on = st.all ? 1 : 0;
        const curve = (f, col, active) => P.fn(ctx, G, x => Math.abs(f(x)), { color: col, width: active ? lw : 1.5, alpha: active ? 1 : 0.35, from: 0.5, to: 1, n: 160 });
        curve(lpTheory.qCoinc, c.purple, !on); curve(lpTheory.lCoinc, c.teal, !on);
        curve(lpTheory.qAll, c.purple, on); curve(lpTheory.lAll, c.teal, on);
        P.vline(ctx, G, st.eta, { color: c.fg3, width: 1 });
        if (on) { const thr = 2 * (Math.SQRT2 - 1); P.vline(ctx, G, thr, { color: c.gold, width: 1.5, alpha: 0.8 }); mono(ctx, '0.83', G.X(thr), G.y + 14, fs - 3, c.gold, 'center'); }
        if (e.q) P.dot(ctx, G.X(st.eta), G.Y(U.clamp(Math.abs(e.q.S), 1, 4.2)), { r: stage ? 7 : 5, color: c.purple, ring: c.bg });
        if (e.l) { ctx.fillStyle = c.teal; const s_ = stage ? 12 : 9; ctx.fillRect(G.X(st.eta) - s_ / 2, G.Y(U.clamp(Math.abs(e.l.S), 1, 4.2)) - s_ / 2, s_, s_); }
        mono(ctx, on ? 'every pair counted' : 'only pairs where both detect', G.x + G.w, G.y + G.h - fs * 0.6, fs - 2, c.fg2, 'right');
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        // ---------- readouts ----------
        const fmtS = es => (es ? minus(U.fmt(es.S, 3)) + ' ± ' + U.fmt(es.err, 3) : '—');
        ro.set('n', String(nT)); ro.set('used', nT ? (100 * (st.all ? 1 : usedL / nT)).toFixed(0) + '%' : '—');
        ro.set('sq', fmtS(e.q)); ro.set('sl', fmtS(e.l));
        ro.set('zl', e.l && e.l.err > 0 ? minus(((Math.abs(e.l.S) - 2) / e.l.err).toFixed(1)) + ' σ' : '—');
        ro.set('dA', acc.nA[0] && acc.nA[1] ? (acc.dA[0] / acc.nA[0]).toFixed(2) + ' / ' + (acc.dA[1] / acc.nA[1]).toFixed(2) : '—');
      }
      env.loop(dt => {
        if (stage) return;
        if (st.playing && dt > 0) { budget += dt * st.rate; let k = Math.min(Math.floor(budget), 20000); budget -= k; while (k-- > 0) trial(); }
        draw();
      });
      function frame(s) { // stage: the number of trials since the last reset grows with time, deterministically
        const t = Math.max(0, s.T - tReset);
        if (s.T < lastT - 1e-6) reset();
        lastT = s.T;
        const want = Math.min(60000, Math.floor(Math.pow(t * (cfg.stageGrowth || 1.8), 2.4)));
        let k = Math.min(want - total(), 60000);
        while (k-- > 0) trial();
        draw();
      }
      return {
        frame: stage ? frame : undefined,
        set(p, s) {
          let changed = false;
          if (p.eta !== undefined) { st.eta = U.clamp(p.eta, 0.5, 1); if (sEta) sEta.set(st.eta, true); changed = true; }
          if (p.countAll !== undefined) { st.all = !!p.countAll; if (segMode) segMode.set(st.all ? 'all' : 'coinc', true); changed = true; }
          if (changed || p.reset) { reset(); if (s && s.cues && p.at !== undefined) tReset = s.cues[p.at] || 0; }
          if (p.run) for (let i = 0; i < p.run; i++) trial();
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // q8Grover — quantum search among N items, one marked. Real amplitudes throughout.
  //   Oracle step: flip the sign of the marked amplitude. Diffusion step: a → 2·mean − a.
  //   One full step = oracle then diffusion; after k steps P(marked) = sin²((2k + 1)θ), sin θ = 1/√N.
  //   The right-hand picture is the plane spanned by "the marked item" and "an even mix of the others":
  //   the state starts at angle θ above the horizontal axis and each step turns it by 2θ.
  // cfg: { N (4, 8, 16, 32, or 64), marked (index), seed }
  // set({ N, marked, flip, reflect, step, reset, measure })
  // ======================================================================
  QM.sim('q8Grover', {
    title: 'Quantum search',
    tag: 'QUANTUM INFORMATION',
    mount(env, cfg) {
      const stage = env.stage;
      const st = { N: [4, 8, 16, 32, 64].indexOf(cfg.N) >= 0 ? cfg.N : 8, marked: cfg.marked !== undefined ? cfg.marked : 2 };
      let amps, from, k, flipped, anim = 1, clock = 0, lastPick = null, tally = { hit: 0, n: 0 };
      const rng = U.rng(cfg.seed || 1996);
      const theta = () => Math.asin(1 / Math.sqrt(st.N));
      const kBest = () => Math.max(1, Math.round(PI / (4 * theta()) - 0.5));
      function reset() {
        st.marked = Math.min(st.marked, st.N - 1);
        amps = new Array(st.N).fill(1 / Math.sqrt(st.N)); from = amps.slice(); k = 0; flipped = false; anim = 1; lastPick = null; tally = { hit: 0, n: 0 };
      }
      reset();
      const begin = () => { from = cur(); anim = 0; };
      function flip() { if (flipped) return; begin(); amps = amps.slice(); amps[st.marked] = -amps[st.marked]; flipped = true; lastPick = null; }
      function reflect() {
        if (!flipped) flip();
        begin();
        const mean = amps.reduce((a, b) => a + b, 0) / st.N;
        amps = amps.map(a => 2 * mean - a); flipped = false; k++; lastPick = null;
      }
      function measure() {
        let r = rng(), i = 0;
        for (; i < st.N - 1; i++) { r -= amps[i] * amps[i]; if (r < 0) break; }
        lastPick = { i: i, t: clock }; tally.n++; if (i === st.marked) tally.hit++;
      }
      // displayed amplitudes: eased from the previous values during an animation
      function cur() { const e = U.ease(U.clamp(anim, 0, 1)); return amps.map((a, i) => from[i] + (a - from[i]) * e); }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let segN = null;
      if (!stage) {
        const ctl = env.controls;
        segN = UI.seg(ctl, { label: 'Number of items $N$', options: [[4, '4'], [8, '8'], [16, '16'], [32, '32'], [64, '64']], value: st.N, onChange: v => { st.N = +v; reset(); } });
        const r1 = UI.row(ctl);
        UI.button(r1, { label: 'Flip marked sign', onClick: () => flip() });
        UI.button(r1, { label: 'Reflect about average', onClick: () => reflect() });
        const r2 = UI.row(ctl);
        UI.button(r2, { label: 'One full step', kind: 'primary', onClick: () => reflect() });
        UI.button(r2, { label: 'Measure', onClick: () => measure() });
        UI.button(r2, { label: 'Reset', icon: 'reset', onClick: () => { st.marked = Math.floor(rng() * st.N); reset(); } });
        UI.msg(ctl, 'The marked item is in teal. A full step flips its sign and then reflects every amplitude about the average (gold line). **Measure** draws one item with probability equal to its squared amplitude; **Reset** hides the marked item somewhere new.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'k', label: 'steps taken' }, { key: 'p', label: 'P(marked)' }, { key: 'best', label: 'best steps' },
        { key: 'am', label: 'marked amplitude' }, { key: 'mean', label: 'average amplitude' }, { key: 'tally', label: 'found / tries' }
      ]);
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env), A = cur(), N = st.N;
        // ---------- amplitude bars ----------
        const padL = stage ? 54 : 38, bx = padL, bw = w * 0.6 - padL;
        const B = P.frame(bx, hh * 0.1, bw, hh * 0.5, [0, N], [-1.05, 1.05]);
        P.grid(ctx, B, c, { font: fs - 1, yticks: [-1, -0.5, 0, 0.5, 1], xticks: false });
        label(ctx, 'amplitudes', B.x, B.y - fs * 0.8, fs, c.fg2);
        const gap = N > 16 ? 1 : 3, wBar = B.w / N - gap;
        A.forEach((a, i) => {
          const x = B.X(i) + gap / 2, y0 = B.Y(0), y1 = B.Y(a);
          ctx.fillStyle = i === st.marked ? c.teal : c.purple;
          ctx.fillRect(x, Math.min(y0, y1), wBar, Math.max(1, Math.abs(y1 - y0)));
          if (N <= 16) mono(ctx, N <= 8 ? i.toString(2).padStart(Math.log2(N), '0') : String(i), x + wBar / 2, B.Y(-1.05) + fs + 4, fs - 2, i === st.marked ? c.teal : c.fg3, 'center');
          if (lastPick && lastPick.i === i) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2.5; ctx.strokeRect(x - 2, B.y, wBar + 4, B.h); ctx.restore(); }
        });
        const mean = A.reduce((a, b) => a + b, 0) / N;
        if (flipped) { P.hline(ctx, B, mean, { color: c.gold, width: 2 }); label(ctx, 'average', B.x + B.w - 4, B.Y(mean) - 6, fs - 1, c.gold, 'right'); }
        // ---------- P(marked) against steps ----------
        const kb = kBest(), K = Math.max(2 * kb + 2, 4), th = theta();
        const G = P.frame(bx, hh * 0.72, bw, hh * 0.2, [0, K], [0, 1]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 0.5, 1], xticks: Array.from({ length: K + 1 }, (_, j) => j).filter(j => K <= 12 || j % 2 === 0) });
        label(ctx, 'P(marked) after each full step', G.x, G.y - fs * 0.7, fs, c.fg2);
        for (let j = 0; j <= K; j++) P.dot(ctx, G.X(j), G.Y(Math.pow(Math.sin((2 * j + 1) * th), 2)), { r: stage ? 5 : 3.5, color: j === k ? c.gold : c.fg3, ring: c.bg });
        // ---------- the rotation picture ----------
        const cx = w * 0.62 + (w * 0.38) * 0.42, cy = hh * 0.42, R = Math.min(w * 0.38 * 0.4, hh * 0.3);
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, R, -PI / 2 - 0.15, 0.15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R + 14, cy); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - R - 14); ctx.stroke(); ctx.restore();
        label(ctx, 'marked item', cx, cy - R - 20, fs - 1, c.teal, 'center');
        label(ctx, 'the others', cx + R + 10, cy + fs + 6, fs - 1, c.purple, 'right');
        // angle of the displayed state: marked component vs the norm of the rest (sign kept for the flipped state)
        const am = A[st.marked], rest = Math.sqrt(Math.max(0, A.reduce((s_, a, i) => s_ + (i === st.marked ? 0 : a * a), 0)));
        const restSign = A.reduce((s_, a, i) => s_ + (i === st.marked ? 0 : a), 0) >= 0 ? 1 : -1;
        const nrm = Math.hypot(am, rest) || 1, vx = restSign * rest / nrm, vy = am / nrm;
        P.arrow(ctx, cx, cy, cx + R * vx, cy - R * vy, { color: c.gold, width: stage ? 4 : 3, head: stage ? 15 : 11 });
        mono(ctx, 'angle ' + Math.round(Math.atan2(vy, vx) / D2R) + '°', cx, cy + R * 0.55 + fs, fs - 1, c.gold, 'center');
        mono(ctx, 'each step turns by 2θ = ' + (2 * th / D2R).toFixed(1) + '°', cx, cy + R * 0.55 + 2.4 * fs, fs - 2, c.fg3, 'center');
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('k', String(k) + (flipped ? ' (sign flipped)' : ''));
        ro.set('p', (amps[st.marked] * amps[st.marked]).toFixed(4));
        ro.set('best', String(kb) + ' (P = ' + Math.pow(Math.sin((2 * kb + 1) * th), 2).toFixed(3) + ')');
        ro.set('am', minus(amps[st.marked].toFixed(4)));
        ro.set('mean', minus((amps.reduce((a, b) => a + b, 0) / N).toFixed(4)));
        ro.set('tally', tally.n ? tally.hit + ' / ' + tally.n : '—');
      }
      env.loop(dt => {
        if (stage) return;
        clock += dt; if (anim < 1) anim = Math.min(1, anim + dt / 0.6);
        draw();
      });
      let tAct = 0;
      function frame(s) { anim = U.clamp((s.T - tAct) / 0.8, 0, 1); clock = s.T; draw(); }
      return {
        frame: stage ? frame : undefined,
        set(p, s) {
          if (p.N !== undefined && [4, 8, 16, 32, 64].indexOf(p.N) >= 0) { st.N = p.N; if (segN) segN.set(p.N, true); reset(); }
          if (p.marked !== undefined) { st.marked = p.marked; reset(); }
          if (p.reset) reset();
          if (p.flip) flip();
          if (p.reflect) reflect();
          if (p.step) for (let j = 0; j < p.step; j++) reflect();
          if (p.measure) for (let j = 0; j < p.measure; j++) measure();
          if (s && s.cues && p.at !== undefined) tAct = s.cues[p.at] || 0; else if (s) tAct = s.T;
        }
      };
    }
  });
})();
