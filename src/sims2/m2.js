/* Part I, unit M2 (probability) simulations.
   m2Dice   roll dice again and again: the fractions settle onto the probabilities, the running average onto the mean
   m2Bars   a discrete distribution drawn as weights on a beam: drag the bars; the mean is the balance point, sigma the spread
   m2Gauss  the Gaussian density: move mu and sigma, shade an interval, read off its probability
   All three also run on the lecture stage, where every frame is a pure function of the lecture clock. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const def = (v, d) => (v === undefined ? d : v);
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s), tick = s => P.fonts.tick(s);
  const fmt2 = v => (Math.abs(v) < 5e-4 ? '0.00' : v.toFixed(2));
  const minus = s => String(s).replace(/-/g, '−');

  // Stage canvases are measured with getBoundingClientRect, which includes the player's CSS scale.
  // Re-fit them to their layout size so drawing coordinates stay in stage pixels at any player width.
  function fit(cv, env) {
    if (!env.stage || !cv.box) return;
    const W = cv.box.offsetWidth, H = cv.box.offsetHeight;
    if (!W || !H) return;
    const pr = Math.min(3, (env.pixelRatio ? env.pixelRatio() : 1) || 1);
    if (cv.w !== W || cv.h !== H || cv.dpr !== pr || cv.canvas.width !== Math.round(W * pr)) {
      cv.w = W; cv.h = H; cv.dpr = pr;
      cv.canvas.width = Math.round(W * pr); cv.canvas.height = Math.round(H * pr);
      cv.canvas.style.width = W + 'px'; cv.canvas.style.height = H + 'px';
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  // a die face showing n pips, centered at (cx, cy)
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function dieFace(ctx, cx, cy, size, n, c, o) {
    o = o || {};
    ctx.save();
    ctx.globalAlpha *= def(o.alpha, 1);
    ctx.beginPath(); roundRect(ctx, cx - size / 2, cy - size / 2, size, size, size * 0.16);
    ctx.fillStyle = o.fill || c.panel; ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.035); ctx.strokeStyle = o.stroke || c.fg3; ctx.stroke();
    ctx.fillStyle = o.pip || c.fg;
    (PIPS[n] || []).forEach(q => { ctx.beginPath(); ctx.arc(cx + q[0] * size * 0.27, cy + q[1] * size * 0.27, size * 0.085, 0, 2 * Math.PI); ctx.fill(); });
    ctx.restore();
  }

  // ======================================================================
  // m2Dice
  // cfg: { die: 'fair'|'loaded'|'two', weights: [w1..w6] (loaded), show: 'both'|'freq'|'mean',
  //        rate (rolls per second, page), stream (page autoplay), seed,
  //        plan: [[cue, rate | 'fast'], ...] (stage schedule), growth (stage, seconds per e-fold), maxN }
  // set({ die, weights, show, reset })
  // ======================================================================
  const DICE = {
    fair: { label: 'One fair die', two: false },
    loaded: { label: 'Loaded die', two: false },
    two: { label: 'Two dice: the total', two: true }
  };
  QM.sim('m2Dice', {
    title: 'Rolling dice',
    tag: 'PROBABILITY',
    mount(env, cfg) {
      const st = { die: DICE[cfg.die] ? cfg.die : 'fair', weights: (cfg.weights || [1, 1, 1, 1, 1, 5]).slice(), show: cfg.show || 'both', stream: env.stage ? false : def(cfg.stream, true), rate: def(cfg.rate, 4), t: 0, acc: 0 };
      const maxN = def(cfg.maxN, 20000), growth = def(cfg.growth, 0.75);
      let seed = def(cfg.seed, env.stage ? 12 : (Math.random() * 1e9) >>> 0), rand = U.rng(seed);
      let outcomes, probs, cdf, counts, rolls, lastA, lastB, sum, sum2, hist;
      const isTwo = () => DICE[st.die].two;
      function setup() {
        if (isTwo()) { outcomes = []; probs = []; for (let j = 2; j <= 12; j++) { outcomes.push(j); probs.push((6 - Math.abs(j - 7)) / 36); } }
        else {
          outcomes = [1, 2, 3, 4, 5, 6];
          const w = st.die === 'fair' ? [1, 1, 1, 1, 1, 1] : st.weights.map(v => Math.max(0, v));
          const tot = w.reduce((a, b) => a + b, 0) || 1;
          probs = w.map(v => v / tot);
        }
        cdf = N.cdf(isTwo() ? [1, 1, 1, 1, 1, 1] : probs);
        clear();
      }
      function clear() { rand = U.rng(seed); counts = new Float64Array(outcomes.length); rolls = 0; lastA = 0; lastB = 0; sum = 0; sum2 = 0; hist = []; }
      function rollOne() {
        let v;
        if (isTwo()) { lastA = N.sampleIndex(cdf, rand) + 1; lastB = N.sampleIndex(cdf, rand) + 1; v = lastA + lastB; }
        else { lastA = N.sampleIndex(cdf, rand) + 1; v = lastA; }
        counts[v - outcomes[0]]++; rolls++; sum += v; sum2 += v * v;
        if (rolls <= 30 || rolls >= (hist.length ? hist[hist.length - 1][0] * 1.03 : 0)) hist.push([rolls, sum / rolls]);
      }
      const exactMean = () => outcomes.reduce((a, x, i) => a + x * probs[i], 0);
      const exactMean2 = () => outcomes.reduce((a, x, i) => a + x * x * probs[i], 0);
      setup();

      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Dice', options: Object.keys(DICE).map(k => [k, DICE[k].label]), value: st.die, onChange: v => { st.die = v; seed = (Math.random() * 1e9) >>> 0; setup(); } });
        const row = UI.row(ctl);
        [1, 10, 100, 1000].forEach(k => UI.button(row, { label: k === 1 ? 'Roll 1' : '+' + k, kind: k === 1 ? 'primary' : '', onClick: () => { for (let i = 0; i < k; i++) rollOne(); } }));
        UI.toggle(ctl, { label: 'Keep rolling', value: st.stream, onChange: v => { st.stream = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0, max: 3, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2) + ' rolls per s', onInput: v => { st.rate = Math.pow(10, v); } });
        UI.button(UI.row(ctl), { label: 'Clear', icon: 'reset', onClick: () => { seed = (Math.random() * 1e9) >>> 0; clear(); } });
        UI.msg(ctl, 'Each bar is the **fraction of rolls** that gave that result. The purple marks are the **exact probabilities**. The lower graph follows the running average of all the rolls so far.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'N', label: 'rolls $N$' }, { key: 'avg', label: 'running average' }, { key: 'mx', label: 'exact $\\langle x\\rangle$' },
        { key: 'avg2', label: 'average of $x^2$' }, { key: 'mx2', label: 'exact $\\langle x^2\\rangle$' }]);

      // stage schedule: number of rolls as a function of the lecture clock
      function target(s) {
        const plan = cfg.plan || [[0, 2]];
        let n = 0;
        for (let k = 0; k < plan.length; k++) {
          const t0 = s.cues[plan[k][0]];
          if (t0 === undefined || s.T < t0) break;
          const nx = k + 1 < plan.length ? s.cues[plan[k + 1][0]] : undefined;
          const t1 = nx === undefined ? s.T : Math.min(s.T, nx), dt = Math.max(0, t1 - t0), r = plan[k][1];
          n += r === 'fast' ? Math.exp(dt / growth) - 1 + 2 * dt : r * dt;
        }
        return Math.min(maxN, Math.floor(n));
      }

      function draw() {
        fit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, n = rolls;
        const both = st.show === 'both', onlyMean = st.show === 'mean';
        const padL = fs * 3.6, padR = fs * (env.stage ? 7.5 : 6.5);
        const nO = outcomes.length, pmax = Math.max.apply(null, probs);
        // ---- fraction-of-rolls panel ----
        const split = def(cfg.split, 0.5);
        if (!onlyMean) {
          const top = fs * 3.4, bottom = both ? h * split : h - fs * 3.2;
          let fmax = 0; if (n) for (let i = 0; i < nO; i++) fmax = Math.max(fmax, counts[i] / n);
          const ytop = Math.max(pmax * 1.75, fmax * 1.08);
          const F = P.frame(padL, top, w - padL - padR, bottom - top, [outcomes[0] - 0.6, outcomes[nO - 1] + 0.6], [0, ytop]);
          const yt = N.niceTicks(0, ytop, 3);
          P.grid(ctx, F, c, { font: fs, xticks: false, yticks: yt, fmtY: v => (v === 0 ? '0' : v.toFixed(2)) });
          const bw = Math.min(fs * 4, (F.w / nO) * 0.62), last = isTwo() ? lastA + lastB : lastA;
          for (let i = 0; i < nO; i++) {
            const x = outcomes[i], cx = F.X(x), f = n ? counts[i] / n : 0;
            if (f > 0) {
              ctx.save(); F.clip(ctx);
              ctx.fillStyle = n < 40 && x === last ? c.gold : c.sky; ctx.globalAlpha = n < 40 && x === last ? 0.85 : 0.75;
              ctx.fillRect(cx - bw / 2, F.Y(f), bw, F.Y(0) - F.Y(f));
              ctx.restore();
            }
            P.text(ctx, String(x), cx, F.Y(0) + fs * 1.4, { font: mono(fs + 1), color: c.fg2, align: 'center' });
          }
          // exact probabilities: one line when they are all equal, a mark per bar otherwise
          const equal = probs.every(p => Math.abs(p - probs[0]) < 1e-9);
          if (equal) {
            P.hline(ctx, F, probs[0], { color: c.purple, width: env.stage ? 3 : 2.5 });
            P.text(ctx, (env.stage ? 'probability 1/' : 'P = 1/') + Math.round(1 / probs[0]), F.x + F.w + fs * 0.6, F.Y(probs[0]) + fs * 0.35, { font: lab(fs), color: c.purple });
          } else {
            for (let i = 0; i < nO; i++) { const cx = F.X(outcomes[i]); ctx.save(); ctx.strokeStyle = c.purple; ctx.lineWidth = env.stage ? 3.5 : 3; ctx.beginPath(); ctx.moveTo(cx - bw * 0.62, F.Y(probs[i])); ctx.lineTo(cx + bw * 0.62, F.Y(probs[i])); ctx.stroke(); ctx.restore(); }
            P.text(ctx, env.stage ? 'exact probability' : 'exact P', F.x + F.w + fs * 0.6, F.Y(probs[nO - 1]) + fs * 0.35, { font: lab(fs), color: c.purple });
          }
          if (!both) P.text(ctx, isTwo() ? 'total of the two dice' : 'face', F.x + F.w / 2, F.Y(0) + fs * 2.9, { font: lab(fs), color: c.fg3, align: 'center' });
          P.text(ctx, 'fraction of rolls', F.x, F.y - fs * 0.8, { font: lab(fs), color: c.fg2 });
          // the count and the latest roll
          P.text(ctx, 'N = ' + n.toLocaleString('en-US') + (n === 1 ? ' roll' : ' rolls'), F.x + F.w, F.y - fs * 2.0, { font: mono(fs + 2), color: c.fg, align: 'right' });
          if (n) {
            const sz = fs * 2.3, y0 = F.y - fs * 2.0;
            if (isTwo()) { dieFace(ctx, F.x + F.w + fs * 1.8, y0, sz, lastA, c); dieFace(ctx, F.x + F.w + fs * 1.8 + sz * 1.2, y0, sz, lastB, c); }
            else dieFace(ctx, F.x + F.w + fs * 2.4, y0, sz, lastA, c);
          }
        }
        // ---- running average panel ----
        if (both || onlyMean) {
          const top = onlyMean ? fs * 3 : h * split + fs * 4.4, bottom = h - fs * 3.1;
          const lo = outcomes[0], hi = outcomes[nO - 1], mx = exactMean();
          const G = P.frame(padL, top, w - padL - padR, bottom - top, [0, Math.max(2, Math.ceil(Math.log10(Math.max(10, n))))], [lo, hi]);
          const xt = []; for (let k = 0; k <= G.xr[1]; k++) xt.push(k);
          const sup = k => String(k).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('');
          P.grid(ctx, G, c, { font: fs, xticks: xt, fmtX: v => (v === 0 ? '1' : v === 1 ? '10' : '10' + sup(v)), yticks: isTwo() ? [2, 7, 12] : [1, 3.5, 6], zero: false, xlabel: 'number of rolls N (log scale)' });
          P.hline(ctx, G, mx, { color: c.gold, width: env.stage ? 2.5 : 2 });
          P.text(ctx, '⟨x⟩ = ' + (Math.round(mx * 100) / 100), G.x + G.w + fs * 0.6, G.Y(mx) + fs * 0.35, { font: lab(fs), color: c.gold });
          if (hist.length > 1) P.path(ctx, G, hist.map(q => Math.log10(q[0])), hist.map(q => q[1]), { color: c.purple, width: env.stage ? 3 : 2.5 });
          if (n) { const q = hist[hist.length - 1]; P.dot(ctx, G.X(Math.log10(q[0])), G.Y(q[1]), { r: env.stage ? 6 : 4.5, color: c.purple, ring: c.bg }); }
          P.text(ctx, 'running average', G.x, G.y - fs * 0.8, { font: lab(fs), color: c.purple });
          if (onlyMean) P.text(ctx, 'N = ' + n.toLocaleString('en-US'), G.x + G.w, G.y - fs * 0.8, { font: mono(fs + 1), color: c.fg, align: 'right' });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('N', n.toLocaleString('en-US'));
        ro.set('avg', n ? (sum / n).toFixed(3) : '—'); ro.set('mx', exactMean().toFixed(3));
        ro.set('avg2', n ? (sum2 / n).toFixed(3) : '—'); ro.set('mx2', exactMean2().toFixed(3));
      }

      if (!env.stage) env.loop(dt => {
        st.t += dt;
        if (st.stream) { st.acc += dt * st.rate; const k = Math.min(2000, Math.floor(st.acc)); st.acc -= k; for (let i = 0; i < k; i++) rollOne(); }
        draw();
      });
      return {
        frame(s) {
          const want = target(s);
          if (want < rolls) clear();
          while (rolls < want) rollOne();
          draw();
        },
        set(p) {
          if (p.die && DICE[p.die]) st.die = p.die;
          if (p.weights) st.weights = p.weights.slice();
          if (p.show) st.show = p.show;
          if (p.die || p.weights) setup();
          else if (p.reset) clear();
        }
      };
    }
  });

  // ======================================================================
  // m2Bars
  // cfg: { preset: 'fair'|'loaded'|'tight'|'extreme'|'twohump', presets: [...], x: [...], p: [...],
  //        beam: true, sigma: false, sigmaToggle: true, readouts: ['tot','m','m2','v','s'],
  //        ymax (default 1 on the page), editable (page, default true), labels: true }
  // set({ preset | x, p, from: cue (animate from the previous target, starting at that cue), dur,
  //       sigma, sigmaFrom: cue, beam })
  // ======================================================================
  const BARS = {
    fair: { label: 'Fair die', x: [1, 2, 3, 4, 5, 6], p: [1, 1, 1, 1, 1, 1].map(v => v / 6) },
    loaded: { label: 'Loaded die', x: [1, 2, 3, 4, 5, 6], p: [0.1, 0.1, 0.1, 0.1, 0.1, 0.5] },
    tight: { label: 'Faces 3, 3, 3, 4, 4, 4', x: [1, 2, 3, 4, 5, 6], p: [0, 0, 0.5, 0.5, 0, 0] },
    extreme: { label: 'Faces 1, 1, 1, 6, 6, 6', x: [1, 2, 3, 4, 5, 6], p: [0.5, 0, 0, 0, 0, 0.5] },
    twohump: { label: 'Two humps', x: [1, 2, 3, 4, 5, 6, 7, 8, 9], p: [0.05, 0.15, 0.2, 0.08, 0.04, 0.08, 0.2, 0.15, 0.05] }
  };
  QM.sim('m2Bars', {
    title: 'A distribution as weights on a beam',
    tag: 'AVERAGE AND SPREAD',
    mount(env, cfg) {
      const pick = name => BARS[name] || BARS.fair;
      const start = cfg.p ? { x: (cfg.x || cfg.p.map((v, i) => i + 1)).slice(), p: cfg.p.slice() } : { x: pick(cfg.preset).x.slice(), p: pick(cfg.preset).p.slice() };
      const st = { x: start.x, p: start.p, prev: null, anim: null, beam: cfg.beam !== false, sigma: !!cfg.sigma, sigmaFrom: null, drag: -1, hover: -1, labels: cfg.labels !== false };
      const ymax = def(cfg.ymax, env.stage ? 0.6 : 1);
      const editable = !env.stage && cfg.editable !== false;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      let presetSeg = null, F = null;
      const norm = p => { const t = p.reduce((a, b) => a + b, 0) || 1; return p.map(v => v / t); };
      if (!env.stage) {
        const ctl = env.controls;
        const names = cfg.presets || Object.keys(BARS);
        presetSeg = UI.seg(ctl, { label: 'Start from', options: names.map(k => [k, BARS[k].label]), value: BARS[cfg.preset] ? cfg.preset : names[0], onChange: v => { st.x = BARS[v].x.slice(); st.p = BARS[v].p.slice(); } });
        UI.toggle(ctl, { label: 'Show the balance point $\\langle x\\rangle$', value: st.beam, onChange: v => { st.beam = v; } });
        if (cfg.sigmaToggle !== false) UI.toggle(ctl, { label: 'Show the spread $\\langle x\\rangle \\pm \\sigma$', value: st.sigma, onChange: v => { st.sigma = v; } });
        UI.button(UI.row(ctl), { label: 'Reset', icon: 'reset', onClick: () => { const k = presetSeg.get(); st.x = BARS[k].x.slice(); st.p = BARS[k].p.slice(); } });
        UI.msg(ctl, 'Drag any bar up or down. The other bars rescale so that the probabilities always add to one. The gold triangle marks the balance point, which is the average.');
      }
      const RO = [{ key: 'tot', label: 'total probability' }, { key: 'm', label: '$\\langle x\\rangle$' }, { key: 'm2', label: '$\\langle x^2\\rangle$' }, { key: 'v', label: '$\\sigma^2$' }, { key: 's', label: '$\\sigma$' }];
      const ro = UI.readouts(env.readoutsEl, cfg.readouts ? RO.filter(r => cfg.readouts.indexOf(r.key) >= 0) : RO);

      function current(s) {
        if (!st.anim || !s) return st.p;
        const t0 = s.cues[st.anim.from]; if (t0 === undefined) return st.p;
        const u = U.easeInOut((s.T - t0) / st.anim.dur);
        if (u <= 0) return st.anim.p0;
        if (u >= 1) return st.p;
        return st.p.map((v, i) => U.lerp(st.anim.p0[i] || 0, v, u));
      }
      const toCanvas = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      function barAt(px, py) {
        if (!F) return -1;
        const xv = F.iX(px); let best = -1, bd = 0.42;
        st.x.forEach((x, i) => { const d = Math.abs(x - xv); if (d < bd) { bd = d; best = i; } });
        return py >= F.y - 30 && py <= F.y + F.h + 10 ? best : -1;
      }
      function dragTo(i, py) {
        const p = Math.round(U.clamp(F.iY(py), 0, 1) * 100) / 100;
        const old = st.p[i], rest = 1 - p, oldRest = 1 - old, n = st.p.length;
        st.p = st.p.map((v, j) => (j === i ? p : (oldRest > 1e-9 ? v * rest / oldRest : rest / (n - 1))));
      }
      if (editable) {
        cv.canvas.addEventListener('pointerdown', e => { const [px, py] = toCanvas(e); const i = barAt(px, py); if (i < 0) return; st.drag = i; cv.canvas.setPointerCapture(e.pointerId); dragTo(i, py); e.preventDefault(); });
        cv.canvas.addEventListener('pointermove', e => { const [px, py] = toCanvas(e); if (st.drag >= 0) dragTo(st.drag, py); else st.hover = barAt(px, py); });
        cv.canvas.addEventListener('pointerup', () => { st.drag = -1; });
        cv.canvas.addEventListener('pointerleave', () => { st.hover = -1; });
        cv.canvas.style.cursor = 'ns-resize';
        cv.canvas.style.touchAction = 'none';
      }

      function draw(s) {
        fit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12;
        const p = norm(current(s)), xs = st.x, n = xs.length;
        const mean = xs.reduce((a, x, i) => a + x * p[i], 0), m2 = xs.reduce((a, x, i) => a + x * x * p[i], 0);
        const varc = Math.max(0, m2 - mean * mean), sd = Math.sqrt(varc);
        const padL = fs * 3.4, padR = fs * 2.2, top = fs * 4.6, bottom = h - fs * 6.2;
        F = P.frame(padL, top, w - padL - padR, bottom - top, [xs[0] - 0.7, xs[n - 1] + 0.7], [0, ymax]);
        P.grid(ctx, F, c, { font: fs, xticks: false, yticks: N.niceTicks(0, ymax, ymax > 0.7 ? 4 : 3), fmtY: v => (v === 0 ? '0' : v.toFixed(1)), baseline: false, zero: false });
        const bw = Math.min(fs * 4.2, (F.w / n) * 0.6);
        if (st.beam) P.vline(ctx, F, mean, { color: c.gold, width: 1.5, alpha: 0.55 });
        xs.forEach((x, i) => {
          const cx = F.X(x), v = Math.min(p[i], ymax);
          ctx.save(); ctx.fillStyle = c.purple; ctx.globalAlpha = st.drag === i || st.hover === i ? 0.95 : 0.78;
          if (v > 0) ctx.fillRect(cx - bw / 2, F.Y(v), bw, F.Y(0) - F.Y(v));
          ctx.restore();
          if (st.labels) P.text(ctx, p[i].toFixed(2), cx, F.Y(v) - fs * 0.5, { font: mono(fs - 1), color: c.fg2, align: 'center' });
          P.text(ctx, String(x), cx, F.Y(0) + fs * 2.6, { font: mono(fs + 1), color: c.fg, align: 'center' });
        });
        // the beam, and the fulcrum at the mean
        const yb = F.Y(0) + 2;
        ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = env.stage ? 5 : 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(F.X(xs[0] - 0.55), yb); ctx.lineTo(F.X(xs[n - 1] + 0.55), yb); ctx.stroke(); ctx.restore();
        if (st.beam) {
          const fx = F.X(mean), th = fs * 1.5;
          ctx.save(); ctx.fillStyle = c.gold; ctx.beginPath(); ctx.moveTo(fx, yb + 3); ctx.lineTo(fx - th * 0.75, yb + 3 + th); ctx.lineTo(fx + th * 0.75, yb + 3 + th); ctx.closePath(); ctx.fill(); ctx.restore();
          P.text(ctx, '⟨x⟩ = ' + mean.toFixed(2), fx, yb + th + fs * 3.0, { font: lab(fs + 3), color: c.gold, align: 'center' });
        }
        if (st.sigma) {
          let a = 1;
          if (s && st.sigmaFrom !== null && s.cues[st.sigmaFrom] !== undefined) a = U.ease((s.T - s.cues[st.sigmaFrom]) / 0.6);
          if (a > 0) {
            const yy = F.y - fs * 1.3, x0 = F.X(mean - sd), x1 = F.X(mean + sd);
            ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c.teal; ctx.lineWidth = env.stage ? 3 : 2.5;
            ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.moveTo(x0, yy - fs * 0.5); ctx.lineTo(x0, yy + fs * 0.5); ctx.moveTo(x1, yy - fs * 0.5); ctx.lineTo(x1, yy + fs * 0.5); ctx.stroke(); ctx.restore();
            P.text(ctx, 'σ = ' + sd.toFixed(2), x1 + fs * 0.7, yy + fs * 0.35, { font: lab(fs + 1), color: c.teal, alpha: a });
          }
        }
        P.text(ctx, 'probability P(x)', F.x, F.y - fs * 3.0, { font: lab(fs), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('tot', p.reduce((a, b) => a + b, 0).toFixed(2)); ro.set('m', mean.toFixed(3)); ro.set('m2', m2.toFixed(3)); ro.set('v', varc.toFixed(3)); ro.set('s', sd.toFixed(3));
      }
      if (!env.stage) env.loop(() => draw(null));
      return {
        frame(s) { draw(s); },
        set(q) {
          let next = null;
          if (q.preset && BARS[q.preset]) next = { x: BARS[q.preset].x.slice(), p: BARS[q.preset].p.slice() };
          if (q.p) next = { x: (q.x || st.x).slice(), p: q.p.slice() };
          if (next) {
            if (q.from !== undefined && next.x.length === st.x.length) st.anim = { p0: st.p.slice(), from: q.from, dur: q.dur || 1.6 };
            else st.anim = null;
            st.x = next.x; st.p = next.p;
          }
          if (q.sigma !== undefined) st.sigma = !!q.sigma;
          if (q.sigmaFrom !== undefined) st.sigmaFrom = q.sigmaFrom;
          if (q.beam !== undefined) st.beam = !!q.beam;
        }
      };
    }
  });

  // ======================================================================
  // m2Gauss
  // cfg: { mu: 0, sigma: 1, a: -1, b: 1, bands: false, compare: false, xr: [-6, 6], ymax: 1.4 }
  // set({ mu, sigma, a, b, bands, compare })
  // ======================================================================
  function erf(x) { // Abramowitz and Stegun 7.1.26, absolute error below 1.5e-7
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
  }
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  QM.sim('m2Gauss', {
    title: 'The Gaussian density',
    tag: 'THE GAUSSIAN',
    mount(env, cfg) {
      const xr = cfg.xr || [-6, 6], ymax = def(cfg.ymax, 1.1);
      const st = { mu: def(cfg.mu, 0), sg: def(cfg.sigma, 1), a: def(cfg.a, -1), b: def(cfg.b, 1), bands: !!cfg.bands, compare: !!cfg.compare, drag: null };
      const pdf = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (Math.sqrt(2 * Math.PI) * s);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const sl = {};
      let F = null;
      function setAB(a, b) {
        st.a = U.clamp(Math.min(a, b), xr[0], xr[1]); st.b = U.clamp(Math.max(a, b), xr[0], xr[1]);
        if (sl.a) { sl.a.set(st.a, true); sl.b.set(st.b, true); }
      }
      if (!env.stage) {
        const ctl = env.controls;
        sl.mu = UI.slider(ctl, { label: 'Center $\\mu$', min: -3, max: 3, step: 0.05, value: st.mu, fmt: v => minus(v.toFixed(2)), onInput: v => { st.mu = v; } });
        sl.sg = UI.slider(ctl, { label: 'Width $\\sigma$', min: 0.4, max: 3, step: 0.01, value: st.sg, fmt: v => v.toFixed(2), onInput: v => { st.sg = v; } });
        sl.a = UI.slider(ctl, { label: 'Interval start $a$', min: xr[0], max: xr[1], step: 0.05, value: st.a, fmt: v => minus(v.toFixed(2)), onInput: v => { setAB(v, st.b); } });
        sl.b = UI.slider(ctl, { label: 'Interval end $b$', min: xr[0], max: xr[1], step: 0.05, value: st.b, fmt: v => minus(v.toFixed(2)), onInput: v => { setAB(st.a, v); } });
        const row = UI.row(ctl);
        [1, 2, 3].forEach(k => UI.button(row, { label: 'μ ± ' + (k === 1 ? '' : k) + 'σ', onClick: () => setAB(st.mu - k * st.sg, st.mu + k * st.sg) }));
        UI.toggle(ctl, { label: 'Show the bands at 1, 2, and 3 $\\sigma$', value: st.bands, onChange: v => { st.bands = v; } });
        UI.toggle(ctl, { label: 'Compare with $\\mu = 0$, $\\sigma = 1$', value: st.compare, onChange: v => { st.compare = v; } });
        UI.msg(ctl, 'Drag the edges of the gold interval, or use the sliders. The probability readout is the gold area: the integral of the density from $a$ to $b$.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'pk', label: 'peak height' }, { key: 'P', label: '$P(a \\le x \\le b)$' },
        { key: 'za', label: '$(a - \\mu)/\\sigma$' }, { key: 'zb', label: '$(b - \\mu)/\\sigma$' }]);
      const toCanvas = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      if (!env.stage) {
        cv.canvas.addEventListener('pointerdown', e => {
          if (!F) return;
          const [px, py] = toCanvas(e);
          if (!F.inside(px, Math.min(py, F.y + F.h))) return;
          const da = Math.abs(px - F.X(st.a)), db = Math.abs(px - F.X(st.b));
          st.drag = da <= db ? 'a' : 'b';
          cv.canvas.setPointerCapture(e.pointerId); e.preventDefault();
        });
        cv.canvas.addEventListener('pointermove', e => {
          if (!st.drag || !F) return;
          const v = Math.round(U.clamp(F.iX(toCanvas(e)[0]), xr[0], xr[1]) * 20) / 20;
          if (st.drag === 'a') { if (v > st.b) { st.drag = 'b'; setAB(st.b, v); } else setAB(v, st.b); }
          else { if (v < st.a) { st.drag = 'a'; setAB(v, st.a); } else setAB(st.a, v); }
        });
        cv.canvas.addEventListener('pointerup', () => { st.drag = null; });
        cv.canvas.style.cursor = 'ew-resize';
        cv.canvas.style.touchAction = 'none';
      }

      function draw() {
        fit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, m = st.mu, s = st.sg;
        F = P.frame(fs * 3.4, fs * 3.6, w - fs * 4.6, h - fs * 7.4, xr, [0, ymax]);
        const xt = []; for (let k = Math.ceil(xr[0]); k <= xr[1]; k++) xt.push(k);
        P.grid(ctx, F, c, { font: fs, xticks: xt, yticks: [0, 0.25, 0.5, 0.75, 1], fmtX: v => minus(v), xlabel: 'x' });
        const f = x => pdf(x, m, s);
        if (st.bands) {
          [3, 2, 1].forEach(k => {
            const xs = [], ys = []; for (let i = 0; i <= 200; i++) { const x = m - k * s + 2 * k * s * i / 200; xs.push(x); ys.push(f(x)); }
            P.area(ctx, F, xs, ys, { color: c.purple, alpha: 0.1 + 0.05 * (3 - k) });
            [-1, 1].forEach(sgn => { const x = m + sgn * k * s; if (x > xr[0] && x < xr[1]) { P.vline(ctx, F, x, { color: c.fg3, width: 1 }); P.text(ctx, (sgn < 0 ? '−' : '+') + k + 'σ', F.X(x), F.y - fs * 0.5, { font: mono(fs - 1), color: c.fg3, align: 'center' }); } });
          });
        }
        if (st.compare) P.fn(ctx, F, x => pdf(x, 0, 1), { color: c.fg3, width: 1.5, n: 600 });
        // the interval and its probability
        const a = st.a, b = st.b;
        const xs = [], ys = []; for (let i = 0; i <= 240; i++) { const x = a + (b - a) * i / 240; xs.push(x); ys.push(f(x)); }
        if (b > a) P.area(ctx, F, xs, ys, { color: c.gold, alpha: 0.45 });
        P.fn(ctx, F, f, { color: c.purple, width: env.stage ? 3 : 2.5, n: 700 });
        [a, b].forEach(x => { P.vline(ctx, F, x, { color: c.gold, width: 2, y0: 0, y1: Math.max(f(x), ymax * 0.06) }); P.dot(ctx, F.X(x), F.Y(0), { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 }); });
        P.vline(ctx, F, m, { color: c.fg3, width: 1, y0: 0, y1: f(m) });
        const prob = Phi((b - m) / s) - Phi((a - m) / s), pk = 1 / (Math.sqrt(2 * Math.PI) * s);
        P.text(ctx, 'P(a ≤ x ≤ b) = ' + prob.toFixed(4), F.x, F.y - fs * 1.6, { font: mono(fs + 1), color: c.gold });
        P.text(ctx, 'μ = ' + minus(m.toFixed(2)) + '   σ = ' + s.toFixed(2), F.x + F.w, F.y - fs * 1.6, { font: mono(fs), color: c.purple, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('pk', pk.toFixed(3)); ro.set('P', prob.toFixed(4));
        ro.set('za', minus(((a - m) / s).toFixed(3))); ro.set('zb', minus(((b - m) / s).toFixed(3)));
      }
      if (!env.stage) env.loop(() => draw());
      return {
        frame() { draw(); },
        set(p) {
          if (p.mu !== undefined) st.mu = p.mu;
          if (p.sigma !== undefined) st.sg = p.sigma;
          if (p.a !== undefined || p.b !== undefined) setAB(def(p.a, st.a), def(p.b, st.b));
          if (p.bands !== undefined) st.bands = !!p.bands;
          if (p.compare !== undefined) st.compare = !!p.compare;
        }
      };
    }
  });
})();
