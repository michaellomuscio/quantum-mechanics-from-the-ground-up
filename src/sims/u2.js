/* Unit 2 simulations. Natural units ħ = m = 1 unless a sim says otherwise.
   finiteWell   graphical solution of the finite square well, with its energies and wave functions
   ladder       raising and lowering operators acting on harmonic-oscillator states
   u2stage      runs a core simulation on the lecture stage as a pure function of the narration clock
   deltaPacket  a Gaussian packet meeting V = g δ(x), solved exactly from the stationary scattering states */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = n => String(n).split('').map(d => SUB[+d] || d).join('');

  // ======================================================================
  // u2stage — a core sim driven by scene time.
  // A core sim on the stage advances only while the lecture clock runs, so a seek or a still frame shows the
  // wrong moment. u2stage mounts the base sim, takes over its frame loop, and steps it so that its state depends
  // only on scene time: a backward seek remounts and replays, a forward seek fast-forwards.
  // config: { base, cfg (the base sim's config), at: { cue: params } (applied when that narration cue begins),
  //           drive(T, s) → params (applied every frame), chips: [[readoutKey, label], ...], chipsAt: 'tr'|'tl'|{x, y},
  //           overlay(o) (extra drawing on top), rate (scene seconds → sim clock seconds, default 1) }
// A chip may carry a third element, a number of decimals: [key, label, 3] shows 8.4×10^-5 as 0.000.
  // In page mode it is simply the base sim.
  // ======================================================================
  const RO_KEYS = {
    tdse: ['t', 'x', 'sx', 'p', 'sp', 'E', 'L', 'R'],
    eigenstates: ['n', 'E', 'r', 'nodes'],
    superposition: ['t', 'x', 'E', 'dE', 'T'],
    transmission: ['T', 'R', 'sum', 'k'],
    fourier: ['sx', 'sk', 'prod', 'err']
  };
  // Mirrors the plot frame of the core tdse sim on the stage, so overlays can use data coordinates.
  function tdseFrame(w, hh, p) {
    const pr = (QM.tdsePresets || {})[p.preset] || { range: [-30, 30] };
    const padL = 70, padB = 50;
    const mainH = p.showP ? (hh - padB - 20) * 0.62 : hh - padB - 20;
    const range = p.range || pr.range;
    const ymax = p.ymax || (pr.bound ? 0.9 : 0.42);
    return P.frame(padL, 16, w - padL - 16, mainH - 10, range, [-ymax * ((p.view || 'phase') === 'phase' ? 0.12 : 1), ymax]);
  }
  // readout text (U.fmt style, possibly '8.42×10^-5') → fixed decimals
  function fixed(text, d) {
    const v = parseFloat(String(text).replace('×10^', 'e'));
    if (!isFinite(v)) return text;
    return (Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v).toFixed(d);
  }
  function drawChips(ctx, items, at, w, c) {
    if (!items.length) return;
    ctx.save();
    const lab = P.fonts.mono(13), val = P.fonts.mono(22), gap = 30;
    const widths = items.map(([l, v]) => { ctx.font = lab; const a = ctx.measureText(l).width; ctx.font = val; return Math.max(a, ctx.measureText(v).width, 54); });
    const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    const vert = at && typeof at === 'object' && at.dir === 'v';
    let x = at === 'tl' ? 90 : at && typeof at === 'object' ? at.x : w - 24 - total;
    let y = at && typeof at === 'object' ? at.y : 10;
    items.forEach(([l, v], i) => {
      P.text(ctx, l, x, y + 12, { font: lab, color: c.fg3 });
      P.text(ctx, v, x, y + 38, { font: val, color: c.fg });
      if (vert) y += 64; else x += widths[i] + gap;
    });
    ctx.restore();
  }

  QM.sim('u2stage', {
    title: 'Live simulation',
    tag: 'LECTURE VIEW',
    mount(env, cfg) {
      const base = QM.sims[cfg.base];
      if (!base) throw new Error('u2stage: unknown base sim "' + cfg.base + '"');
      const innerCfg = () => Object.assign({}, cfg.cfg || {});
      if (!env.stage) return base.mount(env, innerCfg());
      const at = cfg.at || {};
      const keys = Object.keys(at).map(Number).sort((a, b) => a - b);
      const rate = cfg.rate || 1;
      let view = null, loops = [], inst = {}, tau = 0, done = -1, track = {}, framed = false;
      const proxy = Object.assign({}, env, {
        canvas: o => (view = env.canvas(o)),
        loop: fn => { loops.push(fn); return { stop() { const i = loops.indexOf(fn); if (i >= 0) loops.splice(i, 1); } }; }
      });
      // A base sim with its own stage clock (frame(s), as in the core tdse) is driven through frame() with a
      // synthetic scene state that starts at 0 after every (re)mount; otherwise its loop is ticked.
      const sceneAt = t => ({ T: t * rate, cue: 0, cues: [t * rate], cueT: 0, cueP: 0, p: 0, dt: 0, playing: true });
      function mount() {
        if (inst.destroy) { try { inst.destroy(); } catch (e) { /* ignore */ } }
        if (view && view.destroy) view.destroy();
        env.view.innerHTML = ''; env.readoutsEl.innerHTML = ''; env.legendEl.innerHTML = '';
        loops = []; view = null; tau = 0; done = -1; track = innerCfg();
        inst = base.mount(proxy, innerCfg()) || {};
        framed = typeof inst.frame === 'function';
        if (framed) inst.frame(sceneAt(0));
      }
      const apply = (p, t) => { if (p && inst.set) { if (framed && t !== undefined) inst.set(p, sceneAt(t)); else inst.set(p); Object.assign(track, p); } };
      const tick = d => loops.slice().forEach(fn => fn(d * rate, 0));
      function stepTo(t, final) {
        if (framed) { if (t > tau + 1e-9 || final) { inst.frame(sceneAt(Math.max(t, tau))); tau = Math.max(t, tau); } return; }
        let moved = false;
        while (tau < t - 1e-9) { const d = Math.min(0.25, t - tau); tick(d); tau += d; moved = true; }
        if (final && !moved) tick(0);
      }
      const readout = key => {
        const idx = (RO_KEYS[cfg.base] || []).indexOf(key);
        const els = env.readoutsEl.querySelectorAll('.rv');
        return idx >= 0 && els[idx] ? els[idx].textContent : '';
      };
      mount();
      return {
        set: p => apply(p),
        frame(s) {
          if (s.T < tau - 1e-6) mount();
          for (const k of keys) {
            if (k <= done || k > s.cue) continue;
            const tk = Math.min(s.T, s.cues[k] || 0);
            stepTo(tk, false);
            apply(at[k], Math.max(tk, tau)); done = k;
          }
          if (cfg.drive) apply(cfg.drive(s.T, s));
          stepTo(s.T, true);
          if (!view) return;
          const ctx = view.ctx, c = env.colors();
          if (cfg.chips) drawChips(ctx, cfg.chips.map(([k, l, d]) => [l, d === undefined ? readout(k) : fixed(readout(k), d)]), cfg.chipsAt || 'tr', view.w, c);
          if (cfg.overlay) {
            const F = cfg.base === 'tdse' ? tdseFrame(view.w, view.h, track) : null;
            ctx.save();
            cfg.overlay({ ctx: ctx, w: view.w, h: view.h, c: c, P: P, N: N, U: U, s: s, F: F, p: track, val: readout, num: k => parseFloat(readout(k)) });
            ctx.restore();
          }
        },
        destroy() { if (inst.destroy) inst.destroy(); if (view && view.destroy) view.destroy(); }
      };
    }
  });

  // ======================================================================
  // finiteWell — graphical solution for the bound states of a finite square well of width a and depth V0.
  // With z = la/2 and z0 = (a/2ħ)√(2mV0): even states solve tan z = √((z0/z)² − 1), odd states −cot z = √((z0/z)² − 1).
  // Energies E_n = −V0 (1 − z_n²/z0²). Wave functions are drawn with x in units of a (well at |x| < 1/2).
  // cfg: { z0, show: 'psi'|'prob', compare (infinite-well levels), drive(s) → params on the stage }
  // set({ z0, show, compare })
  // ======================================================================
  function wellLevels(z0) {
    const out = [];
    const f = z => Math.sqrt(Math.max(0, (z0 / z) * (z0 / z) - 1));
    for (let k = 0; k * PI / 2 < z0; k++) {
      const even = k % 2 === 0;
      const g = z => (even ? Math.tan(z) : -1 / Math.tan(z)) - f(z);
      let a = k * PI / 2 + 1e-12, b = Math.min(z0, (k + 1) * PI / 2) - 1e-12;
      for (let it = 0; it < 90; it++) { const m = 0.5 * (a + b); if (g(m) < 0) a = m; else b = m; }
      const z = 0.5 * (a + b);
      out.push({ n: k + 1, z: z, even: even, q: Math.sqrt(Math.max(0, z0 * z0 - z * z)), E: -(1 - (z * z) / (z0 * z0)) });
    }
    return out;
  }
  QM.u2 = Object.assign(QM.u2 || {}, { wellLevels: wellLevels });
  function wellPsi(lv, X) {
    const ax = Math.abs(X);
    if (ax <= 0.5) return lv.even ? Math.cos(2 * lv.z * X) : Math.sin(2 * lv.z * X);
    const edge = lv.even ? Math.cos(lv.z) : Math.sin(lv.z) * Math.sign(X);
    return edge * Math.exp(-2 * lv.q * (ax - 0.5));
  }

  QM.sim('finiteWell', {
    title: 'Finite square well: the graphical solution',
    tag: 'BOUND STATES',
    mount(env, cfg) {
      const st = { z0: cfg.z0 !== undefined ? cfg.z0 : 4, show: cfg.show || 'psi', compare: !!cfg.compare };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sZ = null;
      if (!env.stage) {
        sZ = UI.slider(ctl, { label: 'Well strength $z_0 = \\tfrac{a}{2\\hbar}\\sqrt{2mV_0}$', min: 0.2, max: 12, step: 0.01, value: st.z0, fmt: v => U.fmt(v, 2), onInput: v => { st.z0 = v; } });
        UI.seg(ctl, { label: 'Draw', options: [['psi', '$\\psi_n(x)$'], ['prob', '$|\\psi_n|^2$']], value: st.show, onChange: v => { st.show = v; } });
        UI.toggle(ctl, { label: 'Infinite-well levels for comparison', value: st.compare, onChange: v => { st.compare = v; } });
        UI.msg(ctl, 'Left: each crossing of the gold curve with a purple branch is an even state, with a teal branch an odd state. Right: the same states in the well, drawn at their energies $E_n/V_0$, with $x$ in units of the width $a$.');
      }
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\tan z$ (even states)', color: QM.col('purple') }, { label: '$-\\cot z$ (odd states)', color: QM.col('teal') }, { label: '$\\sqrt{(z_0/z)^2 - 1}$', color: QM.col('gold') }]);
      const ro = UI.readouts(env.readoutsEl, [{ key: 'N', label: 'bound states' }, { key: 'z0', label: '$z_0$' }, { key: 'V', label: '$V_0 / E_1^{\\infty}$' }, { key: 'E1', label: '$E_1 / V_0$' }, { key: 'r1', label: '$(E_1 + V_0)/E_1^{\\infty}$' }]);
      env.loop(() => { if (!env.stage) draw(); });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const z0 = Math.max(0.05, st.z0), lv = wellLevels(z0);
        // ---- left: graphical solution ----
        const zmax = Math.max(z0 * 1.12, PI / 2 * 1.12), ymax = U.clamp(2.2 * z0, 2.4, 7.5);
        const gx = stage ? 64 : 34, gy = stage ? 34 : 22, gw = w * (stage ? 0.5 : 0.52) - gx, gh = hh - gy - (stage ? 62 : 46);
        const G = P.frame(gx, gy, gw, gh, [0, zmax], [0, ymax]);
        P.grid(ctx, G, c, { font: fs, xticks: P.piTicks(0, zmax, 2), fmtX: P.fmtPi(2), ny: 4 });
        const branch = (k, col) => {
          const lo = k * PI / 2, hi = Math.min(zmax, (k + 1) * PI / 2);
          if (lo >= zmax) return;
          const even = k % 2 === 0;
          P.fn(ctx, G, z => (even ? Math.tan(z) : -1 / Math.tan(z)), { from: lo + 1e-4, to: hi - 1e-4, color: col, width: stage ? 2.5 : 2, n: 260 });
        };
        for (let k = 0; k * PI / 2 < zmax; k++) branch(k, k % 2 === 0 ? c.purple : c.teal);
        P.fn(ctx, G, z => Math.sqrt(Math.max(0, (z0 / z) * (z0 / z) - 1)), { from: Math.max(1e-3, z0 / Math.sqrt(1 + ymax * ymax * 4)), to: z0, color: c.gold, width: stage ? 3 : 2.5, n: 400 });
        // z0 marker below the axis
        ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.X(z0), G.Y(0)); ctx.lineTo(G.X(z0), G.Y(0) + (stage ? 8 : 6)); ctx.stroke(); ctx.restore();
        P.text(ctx, 'z₀', G.X(z0), G.Y(0) + (stage ? 52 : 36), { font: P.fonts.mono(fs), color: c.gold, align: 'center' });
        lv.forEach(L => {
          const y = Math.sqrt(Math.max(0, (z0 / L.z) * (z0 / L.z) - 1));
          P.dot(ctx, G.X(L.z), G.Y(Math.min(y, ymax)), { r: stage ? 7 : 5, color: c.fg, ring: c.bg, ringWidth: 2 });
        });
        // branch labels, placed where neither the gold curve nor the next branch is in the way
        const pxu = G.w / zmax;
        [[0, 'tan z', c.purple], [1, '−cot z', c.teal]].forEach(([k, txt, colr]) => {
          if (k * PI / 2 >= zmax) return;
          ctx.save(); ctx.font = P.fonts.label(fs + 1); const tw = ctx.measureText(txt).width; ctx.restore();
          if (PI / 2 * pxu < tw + 26) return;
          for (const fr of [0.86, 0.62, 0.42]) {
            const y = fr * ymax, x0 = G.X(k * PI / 2 + Math.atan(y)) + 9, zg = z0 / Math.sqrt(1 + y * y), xg = G.X(zg);
            if (xg > x0 - 12 && xg < x0 + tw + 12) continue;
            if (x0 + tw > G.x + G.w) continue;
            P.text(ctx, txt, x0, G.Y(y) + 5, { font: P.fonts.label(fs + 1), color: colr });
            break;
          }
        });
        P.text(ctx, 'z', G.x + G.w, G.y + G.h + (stage ? 52 : 36), { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        // ---- right: the well ----
        const wx = w * (stage ? 0.58 : 0.6), wy = gy, ww = w - wx - (stage ? 150 : 118), wh = gh;
        const Wf = P.frame(wx, wy, ww, wh, [-1.25, 1.25], [-1.1, 0.28]);
        const xs = N.linspace(-1.25, 1.25, 420), Vs = xs.map(x => (Math.abs(x) < 0.5 ? -1 : 0));
        P.potential(ctx, Wf, xs, Vs, c, { alpha: env.mode() === 'dark' ? 0.55 : 0.6 });
        P.hline(ctx, Wf, 0, { color: c.axis, width: 1 });
        P.text(ctx, '0', Wf.x - 8, Wf.Y(0) + 4, { font: P.fonts.tick(fs), color: c.fg3, align: 'right' });
        P.text(ctx, '−V₀', Wf.x - 8, Wf.Y(-1) + 4, { font: P.fonts.tick(fs), color: c.fg3, align: 'right' });
        P.text(ctx, '−a/2', Wf.X(-0.5), Wf.y + Wf.h + (stage ? 22 : 16), { font: P.fonts.tick(fs), color: c.fg3, align: 'center' });
        P.text(ctx, 'a/2', Wf.X(0.5), Wf.y + Wf.h + (stage ? 22 : 16), { font: P.fonts.tick(fs), color: c.fg3, align: 'center' });
        if (st.compare) {
          for (let n = 1; n < 40; n++) {
            const Einf = -1 + (n * PI / (2 * z0)) * (n * PI / (2 * z0));
            if (Einf > 0.26) break;
            P.hline(ctx, Wf, Einf, { color: c.fg3, width: 1, x0: -0.5, x1: 0.5, alpha: 0.75 });
          }
        }
        const labels = [];
        lv.forEach((L, i) => {
          const gapLo = i > 0 ? L.E - lv[i - 1].E : L.E + 1, gapHi = i + 1 < lv.length ? lv[i + 1].E - L.E : -L.E + 0.25;
          const amp = 0.42 * Math.max(0.02, Math.min(gapLo, gapHi, 0.3));
          const col = L.even ? c.purple : c.teal;
          P.hline(ctx, Wf, L.E, { color: col, width: 1, x0: -0.5, x1: 0.5, alpha: 0.6 });
          const ys = new Float64Array(xs.length);
          let mx = 1e-9; for (let k = 0; k < xs.length; k++) { const v = wellPsi(L, xs[k]); mx = Math.max(mx, st.show === 'prob' ? v * v : Math.abs(v)); }
          for (let k = 0; k < xs.length; k++) { const v = wellPsi(L, xs[k]); ys[k] = L.E + (st.show === 'prob' ? v * v : v) / mx * amp * (st.show === 'prob' ? 1.5 : 1); }
          if (st.show === 'prob') P.area(ctx, Wf, xs, ys, { base: L.E, color: col, alpha: 0.18 });
          P.path(ctx, Wf, xs, ys, { color: col, width: stage ? 2.5 : 2 });
          labels.push({ y: Wf.Y(L.E), text: 'E' + sub(L.n) + ' = ' + L.E.toFixed(3) + ' V₀', col: col });
        });
        // energy list, spread so labels never collide
        const lx = Wf.x + Wf.w + (stage ? 16 : 10), minGap = fs + 4;
        for (let i = labels.length - 2; i >= 0; i--) labels[i].y = Math.max(labels[i].y, labels[i + 1].y + minGap);
        for (let i = labels.length - 1; i >= 0; i--) labels[i].y = Math.min(labels[i].y, Wf.y + Wf.h - 4 - i * minGap);
        labels.forEach(L => P.text(ctx, L.text, lx, L.y + 4, { font: P.fonts.mono(stage ? fs - 2 : fs - 1), color: L.col }));
        P.text(ctx, 'E > 0: unbound', Wf.x + Wf.w, Wf.y + (stage ? 16 : 11), { font: P.fonts.label(fs), color: c.fg3, align: 'right' });
        P.text(ctx, lv.length + (lv.length === 1 ? ' bound state' : ' bound states'), Wf.x, Wf.y + (stage ? 16 : 11), { font: P.fonts.label(fs + 1), color: c.fg2 });
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('N', String(lv.length)); ro.set('z0', U.fmt(z0, 2)); ro.set('V', U.fmt(4 * z0 * z0 / (PI * PI), 3));
        ro.set('E1', U.fmt(lv[0].E, 4)); ro.set('r1', U.fmt(4 * lv[0].z * lv[0].z / (PI * PI), 4));
      }
      const api = {
        set(p) {
          if (p.z0 !== undefined) { st.z0 = p.z0; if (sZ) sZ.set(p.z0, true); }
          if (p.show) st.show = p.show;
          if (p.compare !== undefined) st.compare = !!p.compare;
        },
        frame(s) { if (cfg.drive) api.set(cfg.drive(s.T, s) || {}); draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // ladder — a₊ and a₋ acting on states of the oscillator, with the √n factors shown on the rungs.
  // Units: ħ = m = ω = 1, so E_n = n + 1/2 and ξ = x.
  // cfg: { start: 0..NMAX or 'mix', rescale (default true) }; set({ apply: 'up'|'down', reset, start })
  // ======================================================================
  const NMAX = 9;
  QM.sim('ladder', {
    title: 'Ladder operators',
    tag: 'HARMONIC OSCILLATOR',
    mount(env, cfg) {
      const START = { 0: [[0, 1]], 1: [[1, 1]], 2: [[2, 1]], 3: [[3, 1]], mix: [[0, Math.SQRT1_2], [1, Math.SQRT1_2]], odd: [[1, Math.SQRT1_2], [3, -Math.SQRT1_2]] };
      const st = { start: cfg.start !== undefined ? String(cfg.start) : '0', rescale: cfg.rescale !== false };
      let c = new Float64Array(NMAX + 1), last = null, clock = 0, opAt = -10, pendingOp = false;
      function reset() {
        c = new Float64Array(NMAX + 1);
        (START[st.start] || START['0']).forEach(([n, v]) => { c[n] = v; });
        last = { text: 'Start: ' + describe(c), norm2: 1, op: null, from: c.slice() };
      }
      function describe(v) {
        const terms = [];
        for (let n = 0; n <= NMAX; n++) if (Math.abs(v[n]) > 1e-9) terms.push({ n: n, v: v[n] });
        if (!terms.length) return '0';
        if (terms.length === 1) return (Math.abs(terms[0].v - 1) < 1e-9 ? '' : U.fmt(terms[0].v, 3) + ' ') + 'ψ' + sub(terms[0].n);
        return terms.map((t, i) => (i ? (t.v < 0 ? ' − ' : ' + ') : (t.v < 0 ? '−' : '')) + U.fmt(Math.abs(t.v), 3) + ' ψ' + sub(t.n)).join('');
      }
      function applyOp(kind) {
        const prev = c.slice(), out = new Float64Array(NMAX + 1);
        if (kind === 'up' && Math.abs(prev[NMAX]) > 1e-12) { last = { text: 'This display stops at n = ' + NMAX + '. Lower the state first.', norm2: NaN, op: null, from: prev }; return; }
        for (let n = 0; n <= NMAX; n++) {
          if (kind === 'up' && n < NMAX) out[n + 1] += Math.sqrt(n + 1) * prev[n];
          if (kind === 'down' && n > 0) out[n - 1] += Math.sqrt(n) * prev[n];
        }
        let norm2 = 0; for (let n = 0; n <= NMAX; n++) norm2 += out[n] * out[n];
        const name = kind === 'up' ? 'a₊' : 'a₋';
        let text;
        const single = prev.reduce((k, v, n) => (Math.abs(v) > 1e-9 ? (k === -1 ? n : -2) : k), -1);
        if (norm2 < 1e-14) text = name + ' acting on ψ₀ gives zero: the ladder has a bottom rung.';
        else if (single >= 0) {
          const m = kind === 'up' ? single + 1 : single - 1, f = kind === 'up' ? single + 1 : single;
          text = name + 'ψ' + sub(single) + ' = √' + f + ' ψ' + sub(m) + (Math.abs(prev[single] - 1) < 1e-9 ? '' : '  (times ' + U.fmt(prev[single], 3) + ')');
        } else text = name + ' applied. Squared norm of the result: ' + U.fmt(norm2, 3);
        c = st.rescale && norm2 > 1e-14 ? out.map(v => v / Math.sqrt(norm2)) : out;
        last = { text: text, norm2: norm2, op: kind, from: prev };
      }
      reset();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      if (!env.stage) {
        const row = UI.row(ctl);
        UI.button(row, { label: 'Apply a₊', kind: 'primary', onClick: () => { applyOp('up'); opAt = clock; } });
        UI.button(row, { label: 'Apply a₋', kind: 'primary', onClick: () => { applyOp('down'); opAt = clock; } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { reset(); opAt = -10; } });
        UI.seg(ctl, { label: 'Start from', options: [['0', '$\\psi_0$'], ['2', '$\\psi_2$'], ['mix', '$(\\psi_0 + \\psi_1)/\\sqrt2$'], ['odd', '$(\\psi_1 - \\psi_3)/\\sqrt2$']], value: st.start, onChange: v => { st.start = v; reset(); opAt = -10; } });
        UI.toggle(ctl, { label: 'Rescale to norm 1 after each step', value: st.rescale, onChange: v => { st.rescale = v; } });
        UI.msg(ctl, 'Each step multiplies the amplitude on rung $n$ by $\\sqrt{n+1}$ going up or $\\sqrt{n}$ going down. Turn rescaling off to watch the norm grow.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'N', label: '$\\langle N\\rangle = \\langle a_+a_-\\rangle$' }, { key: 'E', label: '$\\langle H\\rangle / \\hbar\\omega$' }, { key: 'n2', label: 'norm² after step' }]);
      env.loop(dt => { if (!env.stage) { clock += dt; draw(); } });
      function draw() {
        const col = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        let nrm = 0; for (let n = 0; n <= NMAX; n++) nrm += c[n] * c[n];
        const pr = Array.from(c, v => (nrm > 0 ? v * v / nrm : 0));
        // ---- ladder ----
        const lx0 = stage ? 220 : 116, L = P.frame(lx0, stage ? 24 : 16, w * (stage ? 0.4 : 0.42) - lx0, hh - (stage ? 92 : 64), [0, 1], [-0.6, NMAX + 0.6]);
        const k = U.clamp((clock - opAt) / 0.9, 0, 1), anim = last && last.op && k < 1;
        for (let n = 0; n <= NMAX; n++) {
          const y = L.Y(n), on = pr[n] > 1e-6;
          P.hline(ctx, L, n, { color: on ? col.fg2 : col.axis, width: 1 });
          P.text(ctx, 'n = ' + n, L.x - 12, y + 4, { font: P.fonts.mono(fs - 1), color: on ? col.fg : col.fg3, align: 'right' });
          if (Math.abs(c[n]) > 1e-9) {
            const len = Math.sqrt(pr[n]) * L.w * 0.86, bh = stage ? 12 : 9;
            ctx.save(); ctx.globalAlpha = anim ? 0.35 + 0.65 * k : 1; ctx.fillStyle = c[n] >= 0 ? col.purple : col.coral;
            ctx.fillRect(L.x + 4, y - bh / 2, len, bh); ctx.restore();
            P.text(ctx, (c[n] < 0 ? '−' : '') + U.fmt(Math.abs(c[n]) / Math.sqrt(nrm || 1), 3), L.x + 10 + len, y - bh / 2 - 4, { font: P.fonts.mono(fs - 2), color: col.fg2 });
          }
        }
        // arrows for the most recent step, labeled with the factor picked up on each rung
        if (last && last.op) {
          const up = last.op === 'up';
          for (let n = 0; n <= NMAX; n++) {
            if (Math.abs(last.from[n]) < 1e-9 || (!up && n === 0) || (up && n === NMAX)) continue;
            const m = up ? n + 1 : n - 1, f = up ? n + 1 : n;
            const x = stage ? 70 : 26, y0 = L.Y(n), y1 = L.Y(n) + (L.Y(m) - L.Y(n)) * (anim ? g(k) : 1);
            P.arrow(ctx, x, y0, x, y1, { color: col.gold, width: stage ? 2.5 : 2, head: stage ? 11 : 8, alpha: 0.95 });
            P.text(ctx, '√' + f, x + 10, (L.Y(n) + L.Y(m)) / 2 + 5, { font: P.fonts.mono(fs), color: col.gold, alpha: anim ? k : 1 });
          }
        }
        // ---- wave function in the parabola ----
        const W = P.frame(w * (stage ? 0.48 : 0.5), stage ? 24 : 16, w * (stage ? 0.5 : 0.48) - (stage ? 16 : 10), hh - (stage ? 92 : 64), [-5.2, 5.2], [-0.1, NMAX + 1.1]);
        const xs = N.linspace(-5.2, 5.2, 360);
        P.potential(ctx, W, xs, xs.map(x => 0.5 * x * x), col, { alpha: env.mode() === 'dark' ? 0.45 : 0.55 });
        for (let n = 0; n <= NMAX; n++) P.hline(ctx, W, n + 0.5, { color: col.grid, width: 1, x0: -Math.sqrt(2 * n + 1), x1: Math.sqrt(2 * n + 1) });
        let Eav = 0, Nav = 0; for (let n = 0; n <= NMAX; n++) { Eav += pr[n] * (n + 0.5); Nav += pr[n] * n; }
        if (nrm > 1e-14) {
          const ys = new Float64Array(xs.length);
          let mx = 1e-9; for (let i = 0; i < xs.length; i++) { let v = 0; for (let n = 0; n <= NMAX; n++) if (c[n]) v += c[n] * N.hoPsi(n, xs[i]); ys[i] = v / Math.sqrt(nrm); mx = Math.max(mx, Math.abs(ys[i])); }
          for (let i = 0; i < xs.length; i++) ys[i] = Eav + ys[i] / mx * 0.9;
          P.hline(ctx, W, Eav, { color: col.purple, width: 1, alpha: 0.6 });
          P.path(ctx, W, xs, ys, { color: col.purple, width: stage ? 3 : 2.5 });
        } else {
          P.hline(ctx, W, 0.5, { color: col.coral, width: 2 });
          P.text(ctx, 'zero', W.X(0), W.Y(0.5) - 10, { font: P.fonts.label(fs), color: col.coral, align: 'center' });
        }
        P.text(ctx, 'ξ', W.x + W.w, W.y + W.h + (stage ? 26 : 18), { font: P.fonts.mono(fs), color: col.fg2, align: 'right' });
        if (last) P.text(ctx, last.text, stage ? 40 : 12, hh - (stage ? 22 : 14), { font: P.fonts.label(fs + 2), color: last.norm2 < 1e-14 ? col.coral : col.fg });
        P.stamp(ctx, w, hh, col, { size: stage ? 15 : 11 });
        ro.set('N', nrm > 1e-14 ? U.fmt(Nav, 3) : '—'); ro.set('E', nrm > 1e-14 ? U.fmt(Eav, 3) : '—'); ro.set('n2', last && isFinite(last.norm2) ? U.fmt(last.norm2, 3) : '—');
      }
      function g(t) { return U.easeInOut(t); }
      const api = {
        set(p) {
          if (p.start !== undefined) { st.start = String(p.start); reset(); }
          if (p.reset) reset();
          if (p.rescale !== undefined) st.rescale = !!p.rescale;
          if (p.apply) { applyOp(p.apply); pendingOp = true; }
        },
        frame(s) {
          clock = s.T;
          if (pendingOp) { opAt = s.cues[s.cue] !== undefined ? s.cues[s.cue] : s.T; pendingOp = false; }
          draw();
        }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // deltaPacket — a Gaussian packet meets V = g δ(x) (g > 0 barrier, g < 0 well), solved exactly.
  // With φ(k) the momentum amplitude of the starting packet (it sits far to the left and has k > 0),
  //   Ψ(x,t) = (2π)^(-1/2) ∫ φ(k) ψ_k(x) e^{-ik²t/2} dk,   ψ_k = e^{ikx} + B e^{-ikx} (x < 0),  F e^{ikx} (x > 0),
  //   F = 1/(1 + ig/k),  B = −i(g/k)/(1 + ig/k),  T(k) = 1/(1 + g²/k²).
  // Ψ is a closed-form function of t, so the lecture version is a pure function of the narration clock.
  // cfg: { g, k0, sigma, x0, speed, showK (default true), rate (sim time per scene second on the stage),
  //        delay (scene seconds before motion), at: { cue: { g, k0, sigma, x0, restart } } }
  // set({ g, k0, sigma, x0, reset, play })
  // ======================================================================
  const DP = { L: 30, LC: 40, DX: 0.1, DK: 0.045 };
  function dpSetup(g, k0, s, x0) {
    const kmin = Math.max(1e-4, k0 - 4.2 / s), kmax = k0 + 4.2 / s, M = Math.ceil((kmax - kmin) / DP.DK) + 1;
    const A = Math.pow(2 * s * s / PI, 0.25), k = new Float64Array(M);
    const pr = new Float64Array(M), pi = new Float64Array(M), Fr = new Float64Array(M), Fi = new Float64Array(M), Br = new Float64Array(M), Bi = new Float64Array(M);
    let avgT = 0;
    for (let j = 0; j < M; j++) {
      const kk = kmin + j * DP.DK, u = g / kk, den = 1 + u * u, amp = A * Math.exp(-s * s * (kk - k0) * (kk - k0)), th = (k0 - kk) * x0;
      k[j] = kk; pr[j] = amp * Math.cos(th); pi[j] = amp * Math.sin(th);
      Fr[j] = 1 / den; Fi[j] = -u / den; Br[j] = -u * u / den; Bi[j] = -u / den;
      avgT += amp * amp / den * DP.DK;
    }
    return { g: g, k0: k0, s: s, x0: x0, M: M, k: k, pr: pr, pi: pi, Fr: Fr, Fi: Fi, Br: Br, Bi: Bi, avgT: avgT, kmin: kmin };
  }
  // Ψ on the grid xs (symmetric about 0) at time t. Positive x: transmitted field. Negative x: incident + reflected.
  function dpField(S, t, xs, re, im) {
    const M = S.M, cT = new Float64Array(2 * M), cR = new Float64Array(2 * M), cI = new Float64Array(2 * M);
    for (let j = 0; j < M; j++) {
      const w = -0.5 * S.k[j] * S.k[j] * t, c = Math.cos(w), sn = Math.sin(w);
      const a = S.pr[j] * c - S.pi[j] * sn, b = S.pr[j] * sn + S.pi[j] * c;
      cI[2 * j] = a; cI[2 * j + 1] = b;
      cT[2 * j] = a * S.Fr[j] - b * S.Fi[j]; cT[2 * j + 1] = a * S.Fi[j] + b * S.Fr[j];
      cR[2 * j] = a * S.Br[j] - b * S.Bi[j]; cR[2 * j + 1] = a * S.Bi[j] + b * S.Br[j];
    }
    const nrm = DP.DK / Math.sqrt(2 * PI);
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], y = Math.abs(x);
      let zr = Math.cos(S.k[0] * y), zi = Math.sin(S.k[0] * y);
      const wr = Math.cos(DP.DK * y), wi = Math.sin(DP.DK * y);
      let ar = 0, ai = 0;
      if (x >= 0) {
        for (let j = 0; j < M; j++) { const r = cT[2 * j], q = cT[2 * j + 1]; ar += r * zr - q * zi; ai += r * zi + q * zr; const t2 = zr * wr - zi * wi; zi = zr * wi + zi * wr; zr = t2; }
      } else {
        for (let j = 0; j < M; j++) {
          const r = cI[2 * j], q = cI[2 * j + 1], u = cR[2 * j], v = cR[2 * j + 1];
          ar += r * zr + q * zi + u * zr - v * zi; ai += q * zr - r * zi + u * zi + v * zr;
          const t2 = zr * wr - zi * wi; zi = zr * wi + zi * wr; zr = t2;
        }
      }
      re[i] = ar * nrm; im[i] = ai * nrm;
    }
  }
  QM.u2 = Object.assign(QM.u2 || {}, { dpSetup: dpSetup, dpField: dpField });

  QM.sim('deltaPacket', {
    title: 'A wave packet meets a delta potential',
    tag: 'SCATTERING',
    mount(env, cfg) {
      const n0 = (v, d) => (v === undefined ? d : v);
      const base = { g: n0(cfg.g, 1), k0: n0(cfg.k0, 1.2), sigma: n0(cfg.sigma, 2.5), x0: n0(cfg.x0, -15) };
      const st = Object.assign({}, base, { t: 0, playing: cfg.autoplay !== false, speed: cfg.speed || 1, showK: cfg.showK !== false });
      const xs = []; for (let x = -DP.LC; x <= DP.LC + 1e-9; x += DP.DX) xs.push(Math.round(x * 1e6) / 1e6);
      const re = new Float64Array(xs.length), im = new Float64Array(xs.length);
      let S = null, key = '', fieldKey = '';
      const prep = p => { const kk = [p.g, p.k0, p.sigma, p.x0].join(); if (kk !== key) { key = kk; S = dpSetup(p.g, p.k0, p.sigma, p.x0); fieldKey = ''; } };
      const tEnd = p => Math.max(1, (DP.L + Math.abs(p.x0) - 2.5 * p.sigma) / Math.max(0.2, p.k0));
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sG = null, bp = null;
      if (!env.stage) {
        sG = UI.slider(ctl, { label: 'Strength $g$ in $V = g\\,\\delta(x)$', min: -3, max: 3, step: 0.05, value: st.g, fmt: v => U.fmt(v, 2) + (v > 0 ? ' (barrier)' : v < 0 ? ' (well)' : ''), onInput: v => { st.g = v; restart(); } });
        UI.slider(ctl, { label: 'Packet momentum $k_0$', min: 1, max: 3, step: 0.05, value: st.k0, onInput: v => { st.k0 = v; restart(); } });
        UI.slider(ctl, { label: 'Packet width $\\sigma$', min: 1.5, max: 4, step: 0.05, value: st.sigma, onInput: v => { st.sigma = v; restart(); } });
        UI.toggle(ctl, { label: 'Momentum panel', value: st.showK, onChange: v => { st.showK = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => restart() });
        UI.msg(ctl, 'The packet starts at $x = -15$. Changing a slider restarts it. The lower panel splits the packet’s momentum distribution into the part each momentum transmits, $T(k)$, and the part it reflects.');
        UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'transmitted share $|\\phi|^2T$', color: QM.col('teal') }, { label: 'reflected share $|\\phi|^2R$', color: QM.col('coral') }, { label: '$T(k)$', color: QM.col('fg2') }]);
      }
      function restart() { st.t = 0; if (bp && !st.playing) { st.playing = true; bp.setLabel('Pause'); } }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'L', label: 'P(left of 0)' }, { key: 'R', label: 'P(right of 0)' }, { key: 'avg', label: '$\\langle T\\rangle$ over the packet' }, { key: 'T0', label: '$T(k_0)$' }]);
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) { st.t = Math.min(tEnd(st), st.t + dt * st.speed * 1.6); if (st.t >= tEnd(st) && bp) { st.playing = false; bp.setLabel('Play'); } }
        draw(st, null);
      });
      function draw(p, s) {
        prep(p);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const fk = p.t.toFixed(5) + '|' + key;
        if (fk !== fieldKey) { dpField(S, p.t, xs, re, im); fieldKey = fk; }
        let pl = 0, pr = 0;
        for (let i = 0; i < xs.length; i++) { const d = re[i] * re[i] + im[i] * im[i]; if (xs[i] < 0) pl += d; else pr += d; }
        pl *= DP.DX; pr *= DP.DX;
        // ---- position panel ----
        const padL = stage ? 30 : 16, padR = stage ? 30 : 16, top = stage ? 64 : 30;
        const mainH = p.showK ? (hh - top) * 0.54 : hh - top - (stage ? 40 : 28);
        const ymax = 1.2 / (Math.sqrt(2 * PI) * p.sigma);
        const F = P.frame(padL, top, w - padL - padR, mainH, [-DP.L, DP.L], [-0.3 * ymax, ymax]);
        P.grid(ctx, F, c, { font: fs, nx: 6, yticks: [0], ylabels: false });
        const sp = U.clamp(Math.abs(p.g) / 2.5, 0.25, 1);
        if (p.g > 0) { P.vline(ctx, F, 0, { color: c.potentialLine, width: stage ? 4 : 3, y0: 0, y1: 0.85 * ymax * sp }); }
        else if (p.g < 0) { P.vline(ctx, F, 0, { color: c.potentialLine, width: stage ? 4 : 3, y0: -0.28 * ymax * sp, y1: 0 }); }
        const lab = p.g > 0 ? 'barrier  g = ' + p.g.toFixed(2) : p.g < 0 ? 'well  g = −' + Math.abs(p.g).toFixed(2) : 'no potential';
        P.text(ctx, lab, F.X(0) + (stage ? 12 : 8), p.g < 0 ? F.Y(-0.18 * ymax) : F.Y(0.8 * ymax * sp), { font: P.fonts.label(fs), color: c.fg2 });
        const i0 = Math.round((DP.LC - DP.L) / DP.DX), i1 = xs.length - i0;
        P.phaseArea(ctx, F, xs.slice(i0, i1), re.slice(i0, i1), im.slice(i0, i1), { mode: mode, scale: 1, outlineColor: c.fg });
        const f3 = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
        // readouts drawn on the canvas (stage) or in the readout row (page)
        const avg = S.avgT, T0 = 1 / (1 + (p.g / p.k0) * (p.g / p.k0));
        if (stage) {
          const items = [['TIME', p.t.toFixed(1)], ['P(LEFT)', f3(pl)], ['P(RIGHT)', f3(pr)]];
          let x = w - padR - 430;
          items.forEach(([l, v]) => { P.text(ctx, l, x, 20, { font: P.fonts.mono(13), color: c.fg3 }); P.text(ctx, v, x, 48, { font: P.fonts.mono(24), color: c.fg }); x += 150; });
        }
        // ---- momentum panel ----
        if (p.showK) {
          const kTop = F.y + F.h + (stage ? 70 : 46), kH = hh - kTop - (stage ? 38 : 40);
          const kmax = Math.max(2 * p.k0, p.k0 + 4 / p.sigma);
          const K = P.frame(padL, kTop, w - padL - padR, kH, [0, kmax], [0, 1.08]);
          P.grid(ctx, K, c, { font: fs, nx: 6, yticks: [0, 1], ylabels: false });
          const nk = 300, ks = new Float64Array(nk), dT = new Float64Array(nk), dA = new Float64Array(nk), Tk = new Float64Array(nk);
          for (let i = 0; i < nk; i++) {
            const k = kmax * (i + 0.5) / nk, T = 1 / (1 + (p.g / k) * (p.g / k)), d = 0.95 * Math.exp(-2 * p.sigma * p.sigma * (k - p.k0) * (k - p.k0));
            ks[i] = k; Tk[i] = T; dA[i] = d; dT[i] = d * T;
          }
          P.area(ctx, K, ks, dA, { color: c.coral, alpha: 0.55 });
          P.area(ctx, K, ks, dT, { color: c.teal, alpha: 0.75 });
          P.path(ctx, K, ks, dA, { color: c.fg3, width: stage ? 1.8 : 1.4 });
          P.path(ctx, K, ks, Tk, { color: c.fg2, width: stage ? 2 : 1.6 });
          P.text(ctx, 'T(k)', K.x + K.w - 4, K.Y(Tk[nk - 1]) + fs + 6, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
          P.text(ctx, 'momenta k in the packet, each split by T(k):  transmitted share ⟨T⟩ = ' + avg.toFixed(3), K.x + 4, K.y - (stage ? 12 : 8), { font: P.fonts.label(fs), color: c.fg2 });
          P.vline(ctx, K, p.k0, { color: c.gold, width: 1.5, y0: 0, y1: 1.02 });
          P.text(ctx, 'k₀', K.X(p.k0) + 6, K.Y(1.0) + 4, { font: P.fonts.mono(fs), color: c.gold });
        }
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('t', p.t.toFixed(2)); ro.set('L', f3(pl)); ro.set('R', f3(pr)); ro.set('avg', avg.toFixed(3)); ro.set('T0', T0.toFixed(3));
      }
      const at = cfg.at || {}, cues = Object.keys(at).map(Number).sort((a, b) => a - b);
      const api = {
        set(q) {
          ['g', 'k0', 'sigma', 'x0'].forEach(k => { if (q[k] !== undefined) st[k] = q[k]; });
          if (q.reset) st.t = 0;
          if (q.play !== undefined) st.playing = !!q.play;
          if (sG && q.g !== undefined) sG.set(q.g, true);
        },
        frame(s) { // stage: a pure function of the scene clock
          const p = Object.assign({}, base, { showK: st.showK });
          let t0 = 0;
          cues.forEach(k => { if (k <= s.cue) { Object.assign(p, at[k]); if (at[k].restart) t0 = s.cues[k] || 0; } });
          p.t = Math.min(tEnd(p), (cfg.rate || 1.6) * Math.max(0, s.T - t0 - (cfg.delay === undefined ? 0.6 : cfg.delay)));
          draw(p, s);
        }
      };
      if (env.stage) draw(Object.assign({}, st), null);
      return api;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
