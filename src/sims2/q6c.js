/* Part III, Unit 6, lessons 6.11 to 6.14 (edition 2): simulations.
   Units ħ = 1 throughout. Nothing here touches the DOM at load time.
   q6cDrive   a two-level system driven by V cos ωt. The full equations for the amplitudes are integrated numerically,
              with no approximation, and compared with Rabi's formula (rotating-wave approximation) and with first order.
   q6cDecay   one level coupled to a ladder of evenly spaced levels: oscillation for one partner, decay at the
              golden-rule rate for many, and the revival that betrays a ladder that is not a true continuum. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;

  // ---------- small drawing helpers ----------
  const sizes = env => (env.stage ? { fs: 18, lw: 3, thin: 1.6, dot: 6.5 } : { fs: 12, lw: 2.2, thin: 1.2, dot: 4.5 });
  function lab(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.label(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function mono(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.mono(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function swatch(ctx, x, y, size, color) { ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y - size + 2, size - 2, size - 2); ctx.restore(); }
  function legendRow(ctx, items, x, y, fs, c) {
    let px = x;
    items.forEach(([t, col]) => { swatch(ctx, px, y, fs, col); ctx.save(); ctx.font = P.fonts.tick(fs); const wd = ctx.measureText(t).width; ctx.restore(); P.text(ctx, t, px + fs + 2, y, { font: P.fonts.tick(fs), color: c.fg2 }); px += fs + 8 + wd + 14; });
    return px;
  }
  const minus = s => String(s).replace(/-/g, '−');
  // deterministic lecture animation: cfg.anim = [{ at: cue, to: { param: value }, set: {...}, dur, delay }]
  function animValues(cfg, base, s) {
    const out = Object.assign({}, base);
    if (!cfg.anim || !s || !s.cues) return out;
    cfg.anim.forEach(k => {
      if (k.at > s.cue) return;
      if (k.set) Object.assign(out, k.set);
      if (!k.to) return;
      const t0 = (s.cues[k.at] || 0) + (k.delay || 0), u = U.easeInOut((s.T - t0) / (k.dur || 1.2));
      Object.keys(k.to).forEach(p => { const v0 = out[p] !== undefined ? out[p] : 0; out[p] = v0 + (k.to[p] - v0) * u; });
    });
    return out;
  }

  // ======================================================================
  // Driven two-level system. ħ = ω0 = 1, V_ba = Ω real and positive, drive frequency ω = 1 + Δ.
  // Full equations (no rotating-wave approximation), in the frame of the unperturbed clocks:
  //   ċa = −i Ω cos(ωt) e^{−it} cb,     ċb = −i Ω cos(ωt) e^{+it} ca,     ca(0) = 1, cb(0) = 0.
  // Returns P_b at M + 1 equally spaced times on [0, tmax], by RK4 with steps of at most 0.025.
  // ======================================================================
  function fullRun(om, w, tmax, M) {
    const out = new Float64Array(M + 1);
    const sub = Math.max(1, Math.ceil(tmax / M / 0.025)), h = tmax / M / sub;
    let a0 = 1, a1 = 0, b0 = 0, b1 = 0, t = 0;
    const k1 = new Float64Array(4), k2 = new Float64Array(4), k3 = new Float64Array(4), k4 = new Float64Array(4);
    const f = (tt, A0, A1, B0, B1, o) => {
      const k = om * Math.cos(w * tt), c = Math.cos(tt), s = Math.sin(tt);
      const xr = c * B0 + s * B1, xi = c * B1 - s * B0; // e^{−it} cb
      const zr = c * A0 - s * A1, zi = c * A1 + s * A0; // e^{+it} ca
      o[0] = k * xi; o[1] = -k * xr; o[2] = k * zi; o[3] = -k * zr;
    };
    out[0] = 0;
    for (let i = 1; i <= M; i++) {
      for (let j = 0; j < sub; j++) {
        f(t, a0, a1, b0, b1, k1);
        f(t + h / 2, a0 + h / 2 * k1[0], a1 + h / 2 * k1[1], b0 + h / 2 * k1[2], b1 + h / 2 * k1[3], k2);
        f(t + h / 2, a0 + h / 2 * k2[0], a1 + h / 2 * k2[1], b0 + h / 2 * k2[2], b1 + h / 2 * k2[3], k3);
        f(t + h, a0 + h * k3[0], a1 + h * k3[1], b0 + h * k3[2], b1 + h * k3[3], k4);
        a0 += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); a1 += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        b0 += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); b1 += h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
        t += h;
      }
      out[i] = b0 * b0 + b1 * b1;
    }
    return out;
  }
  // Rabi's formula and first order, as functions of τ = Ωt and d = Δ/Ω
  const rabiP = (tau, d) => { const W = Math.sqrt(1 + d * d); return Math.pow(Math.sin(W * tau / 2), 2) / (W * W); };
  const firstP = (tau, d) => (Math.abs(d * tau) < 1e-7 ? tau * tau / 4 : Math.pow(Math.sin(d * tau / 2) / d, 2));

  // ======================================================================
  // q6cDrive
  // cfg: { Omega (Ω/ω0), detuning (Δ/Ω), span (window in Ωt), t (cursor, in Ωt), first (show first order), diff (show the
  //        error panel), reveal (draw curves only up to the cursor), anim, autoplay }
  // set({ Omega, detuning, span, t, first, diff, play })
  // ======================================================================
  QM.sim('q6cDrive', {
    title: 'A driven two-level system: exact, Rabi, and first order',
    tag: 'RABI OSCILLATIONS',
    mount(env, cfg) {
      const S = sizes(env);
      const st = {
        om: cfg.Omega !== undefined ? cfg.Omega : 0.02, d: cfg.detuning || 0, span: cfg.span || 4 * PI,
        tc: cfg.t !== undefined ? cfg.t : 0, first: cfg.first !== false, diff: cfg.diff !== false, playing: !!cfg.autoplay
      };
      const M = 2400;
      let run = null, runKey = '';
      function ensure() {
        const key = st.om.toFixed(5) + ':' + st.d.toFixed(4) + ':' + st.span.toFixed(4);
        if (key === runKey) return;
        runKey = key;
        const tmax = st.span / st.om, Pf = fullRun(st.om, 1 + st.d * st.om, tmax, M);
        let worst = 0, best = 0;
        for (let i = 0; i <= M; i++) { const tau = st.span * i / M; worst = Math.max(worst, Math.abs(Pf[i] - rabiP(tau, st.d))); best = Math.max(best, Pf[i]); }
        run = { Pf: Pf, worst: worst, best: best };
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const C = {};
      if (!env.stage) {
        const ctl = env.controls;
        C.om = UI.slider(ctl, { label: 'Rabi frequency $\\Omega/\\omega_0$', min: Math.log10(0.005), max: Math.log10(0.5), step: 0.005, value: Math.log10(st.om), fmt: v => U.sig(Math.pow(10, v), 2), onInput: v => { st.om = Math.pow(10, v); } });
        C.d = UI.slider(ctl, { label: 'Detuning $\\Delta/\\Omega$', min: -3, max: 3, step: 0.01, value: st.d, fmt: v => minus(v.toFixed(2)), onInput: v => { st.d = v; } });
        UI.seg(ctl, { label: 'Time shown, $\\Omega t$ up to', options: [[2 * PI, '2π'], [4 * PI, '4π'], [8 * PI, '8π']], value: st.span, onChange: v => { st.span = +v; st.tc = Math.min(st.tc, st.span); if (C.t) { C.t.input.max = String(st.span); C.t.set(st.tc, true); } } });
        C.t = UI.slider(ctl, { label: 'Time $\\Omega t$', min: 0, max: st.span, step: 0.01, value: st.tc, fmt: v => v.toFixed(2), onInput: v => { st.tc = v; } });
        UI.toggle(ctl, { label: 'Show first order', value: st.first, onChange: v => { st.first = v; } });
        UI.toggle(ctl, { label: 'Show the error of Rabi’s formula', value: st.diff, onChange: v => { st.diff = v; } });
        const row = UI.row(ctl);
        C.play = UI.button(row, { label: st.playing ? 'Pause' : 'Run the clock', kind: 'primary', onClick: () => { st.playing = !st.playing; if (st.playing && st.tc >= st.span * 0.995) st.tc = 0; C.play.setLabel(st.playing ? 'Pause' : 'Run the clock'); } });
        UI.msg(ctl, 'Units: $\\hbar = 1$, and frequencies are measured against the natural frequency $\\omega_0$ of the gap. The drive is $V\\cos\\omega t$ with $\\Omega = |V_{ba}|/\\hbar$ and $\\omega = \\omega_0 + \\Delta$. **Purple:** the full equations for $c_a$ and $c_b$, integrated numerically with no approximation. **Gold:** Rabi’s formula. **Teal:** first order.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $\\Omega t$' }, { key: 'pf', label: 'full equations $P_b$' }, { key: 'pr', label: 'Rabi’s formula $P_b$' }, { key: 'p1', label: 'first order $P_b$' }, { key: 'mx', label: 'largest $P_b$ (full)' }, { key: 'er', label: 'largest error' }]);
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) {
          st.tc += dt * st.span / 9;
          if (st.tc >= st.span) { st.tc = st.span; st.playing = false; if (C.play) C.play.setLabel('Run the clock'); }
          if (C.t) C.t.set(st.tc, true);
        }
        draw();
      });
      function layout(w, hh) {
        const fs = S.fs, top = Math.round(fs * 2.6), bot = Math.round(fs * (env.stage ? 4.8 : 3.0));
        const padL = Math.round(fs * (env.stage ? 3.6 : 4.4)), padR = Math.round(fs * 1.4), gap = Math.round(fs * 4.4);
        const W = w - padL - padR;
        if (!st.diff) return { A: { x: padL, y: top, w: W, h: hh - top - bot } };
        const h1 = (hh - top - bot - gap) * 0.62, h2 = hh - top - bot - gap - h1;
        return { A: { x: padL, y: top, w: W, h: h1 }, B: { x: padL, y: top + h1 + gap, w: W, h: h2 } };
      }
      function draw() {
        ensure();
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs, L = layout(w, hh);
        const Pf = run.Pf, taus = new Float64Array(M + 1);
        for (let i = 0; i <= M; i++) taus[i] = st.span * i / M;
        const upto = cfg.reveal ? Math.max(0.002, st.tc / st.span) : 1;
        // ----- top: P_b against Ωt -----
        const F = P.frame(L.A.x, L.A.y, L.A.w, L.A.h, [0, st.span], [0, 1.08]);
        P.grid(ctx, F, c, { font: fs, yticks: [0, 0.5, 1], xticks: P.piTicks(0, st.span, st.span > 4.5 * PI ? 1 : 2), fmtX: P.fmtPi(st.span > 4.5 * PI ? 1 : 2) });
        lab(ctx, 'Probability of the upper state b', F.x, F.y - Math.round(fs * 0.85), fs + 1, c.fg2);
        mono(ctx, 'Ω t →', F.x + F.w, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'right');
        if (st.first) P.path(ctx, F, taus, Array.from(taus).map(x => firstP(x, st.d)), { color: c.teal, width: S.lw - 0.3, upto: upto });
        P.path(ctx, F, taus, Pf, { color: c.purple, width: S.lw + 2.4, upto: upto });
        P.path(ctx, F, taus, Array.from(taus).map(x => rabiP(x, st.d)), { color: c.gold, width: S.thin + 0.2, upto: upto });
        const u0 = Math.min(M, Math.max(0, st.tc / st.span * M)), i0 = Math.min(M - 1, Math.floor(u0)), pf = Pf[i0] + (Pf[i0 + 1] - Pf[i0]) * (u0 - i0), pr = rabiP(st.tc, st.d), p1 = firstP(st.tc, st.d);
        P.vline(ctx, F, st.tc, { color: c.fg3, width: 1 });
        P.dot(ctx, F.X(st.tc), F.Y(pf), { r: S.dot + 1, color: c.purple, ring: c.bg });
        const items = [['full equations', c.purple], ['Rabi’s formula', c.gold]];
        if (st.first) items.push(['first order', c.teal]);
        legendRow(ctx, items, F.x + F.w - fs * (st.first ? 27.5 : 18.5), F.y - Math.round(fs * 0.75), fs - 1, c);
        // ----- bottom: the error of Rabi's formula -----
        if (L.B) {
          const diff = new Float64Array(M + 1);
          for (let i = 0; i <= M; i++) diff[i] = Pf[i] - rabiP(taus[i], st.d);
          const ref = st.om / 4, ym = Math.max(0.006, 1.3 * run.worst, 1.3 * ref);
          const G = P.frame(L.B.x, L.B.y, L.B.w, L.B.h, [0, st.span], [-ym, ym]);
          const tk = N.niceTicks(-ym, ym, 4);
          P.grid(ctx, G, c, { font: fs, yticks: tk, xticks: P.piTicks(0, st.span, st.span > 4.5 * PI ? 1 : 2), fmtX: P.fmtPi(st.span > 4.5 * PI ? 1 : 2), fmtY: v => minus(String(Number(v.toPrecision(2)))) });
          lab(ctx, 'Full equations minus Rabi’s formula', G.x, G.y - Math.round(fs * 0.85), fs + 1, c.fg2);
          P.hline(ctx, G, ref, { color: c.fg3, width: 1.2 }); P.hline(ctx, G, -ref, { color: c.fg3, width: 1.2 });
          mono(ctx, '±Ω/4ω₀', G.x + G.w - 4, G.Y(ref) - fs * 0.45, fs - 2, c.fg3, 'right');
          P.path(ctx, G, taus, diff, { color: c.purple, width: S.thin + 0.6, upto: upto });
          P.vline(ctx, G, st.tc, { color: c.fg3, width: 1 });
        }
        if (env.stage) mono(ctx, 'Ω = ' + U.sig(st.om, 2) + ' ω₀    Δ = ' + minus(st.d.toFixed(2)) + ' Ω    full ' + pf.toFixed(3) + '    Rabi ' + pr.toFixed(3) + (st.first ? '    first order ' + (p1 > 9.99 ? '>10' : p1.toFixed(3)) : ''), L.A.x, hh - fs * 0.45, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('t', st.tc.toFixed(2)); ro.set('pf', pf.toFixed(4)); ro.set('pr', pr.toFixed(4)); ro.set('p1', p1 > 99 ? '> 99' : p1.toFixed(4));
        ro.set('mx', run.best.toFixed(4)); ro.set('er', run.worst.toFixed(4));
      }
      return {
        set(p) {
          if (p.Omega !== undefined) st.om = p.Omega; if (p.detuning !== undefined) st.d = p.detuning;
          if (p.span !== undefined) st.span = p.span; if (p.t !== undefined) st.tc = p.t;
          if (p.first !== undefined) st.first = p.first; if (p.diff !== undefined) st.diff = p.diff; if (p.play !== undefined) st.playing = p.play;
        },
        frame(s) {
          // a pure function of the lecture clock: animate from the configured starting values
          const v = animValues(cfg, { t: cfg.t !== undefined ? cfg.t : 0, Omega: cfg.Omega !== undefined ? cfg.Omega : 0.02, detuning: cfg.detuning || 0, diff: cfg.diff !== false, first: cfg.first !== false }, s);
          st.tc = Math.min(st.span, Math.max(0, v.t)); st.om = v.Omega; st.d = v.detuning; st.diff = !!v.diff; st.first = !!v.first;
          draw();
        }
      };
    }
  });
  // ======================================================================
  // One level |0⟩ at energy 0, coupled with strength v to N levels at E_k = (k − (N − 1)/2) δ. ħ = 1.
  // Units: the golden-rule rate Γ = 2πv²/δ is set to 1, so time is in 1/Γ, energies in ħΓ, and v = √(δ/2π).
  // Exact solution by diagonalization: the eigenvalues λ_j solve λ = Σ_k v²/(λ − E_k) (one between each pair of
  // neighboring E_k, one below, one above), with weights w_j = |⟨0|j⟩|² = 1/(1 + Σ_k v²/(λ_j − E_k)²). Then
  //   ⟨0|ψ(t)⟩ = Σ_j w_j e^{−iλ_j t},     ⟨k|ψ(t)⟩ = Σ_j w_j v/(λ_j − E_k) e^{−iλ_j t}.
  // ======================================================================
  function ladder(N, dl) {
    const v = Math.sqrt(dl / TAU), v2 = v * v, E = new Float64Array(N);
    for (let k = 0; k < N; k++) E[k] = (k - (N - 1) / 2) * dl;
    const f = lam => { let s = lam; for (let k = 0; k < N; k++) s -= v2 / (lam - E[k]); return s; };
    const lam = new Float64Array(N + 1), w = new Float64Array(N + 1);
    const root = (lo, hi) => { for (let it = 0; it < 64; it++) { const m = 0.5 * (lo + hi); if (f(m) < 0) lo = m; else hi = m; } return 0.5 * (lo + hi); };
    // below the lowest level and above the highest
    let span = 1 + Math.sqrt(N) * v + dl;
    while (f(E[0] - span) > 0) span *= 2;
    lam[0] = root(E[0] - span, E[0] - 1e-13 * (1 + Math.abs(E[0])));
    span = 1 + Math.sqrt(N) * v + dl;
    while (f(E[N - 1] + span) < 0) span *= 2;
    lam[N] = root(E[N - 1] + 1e-13 * (1 + Math.abs(E[N - 1])), E[N - 1] + span);
    for (let k = 0; k < N - 1; k++) { const eps = 1e-13 * (1 + Math.abs(E[k])); lam[k + 1] = root(E[k] + eps, E[k + 1] - eps); }
    for (let j = 0; j <= N; j++) { let s = 1; for (let k = 0; k < N; k++) { const d = lam[j] - E[k]; s += v2 / (d * d); } w[j] = 1 / s; }
    return { N: N, dl: dl, v: v, E: E, lam: lam, w: w };
  }
  function survival(L, t) { let re = 0, im = 0; for (let j = 0; j <= L.N; j++) { re += L.w[j] * Math.cos(L.lam[j] * t); im -= L.w[j] * Math.sin(L.lam[j] * t); } return re * re + im * im; }

  // ======================================================================
  // q6cDecay
  // cfg: { N, spacing (δ in units of ħΓ), tmax, t, reveal, anim, autoplay }      set({ N, spacing, tmax, t, play })
  // ======================================================================
  QM.sim('q6cDecay', {
    title: 'One level and a ladder of levels',
    tag: 'THE GOLDEN RULE',
    mount(env, cfg) {
      const S = sizes(env);
      const st = { N: cfg.N || 401, dl: cfg.spacing || 0.15, tmax: cfg.tmax || 10, tc: cfg.t !== undefined ? cfg.t : 3, playing: !!cfg.autoplay };
      const MS = 600;
      let L = null, key = '', curve = null;
      function ensure() {
        const k = st.N + ':' + st.dl.toFixed(5) + ':' + st.tmax;
        if (k === key) return;
        key = k; L = ladder(st.N, st.dl);
        const ts = new Float64Array(MS + 1), ps = new Float64Array(MS + 1);
        for (let i = 0; i <= MS; i++) { ts[i] = st.tmax * i / MS; ps[i] = survival(L, ts[i]); }
        curve = { ts: ts, ps: ps };
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const C = {};
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Number of partner levels $N$', options: [[1, '1'], [5, '5'], [21, '21'], [101, '101'], [401, '401']], value: st.N, onChange: v => { st.N = +v; } });
        UI.slider(ctl, { label: 'Level spacing $\\delta$, in units of $\\hbar\\Gamma$', min: Math.log10(0.05), max: Math.log10(3), step: 0.005, value: Math.log10(st.dl), fmt: v => U.sig(Math.pow(10, v), 2), onInput: v => { st.dl = Math.pow(10, v); } });
        UI.seg(ctl, { label: 'Time shown, $\\Gamma t$ up to', options: [[10, '10'], [30, '30']], value: st.tmax, onChange: v => { st.tmax = +v; st.tc = Math.min(st.tc, st.tmax); if (C.t) { C.t.input.max = String(st.tmax); C.t.set(st.tc, true); } } });
        C.t = UI.slider(ctl, { label: 'Time $\\Gamma t$', min: 0, max: st.tmax, step: 0.01, value: st.tc, fmt: v => v.toFixed(2), onInput: v => { st.tc = v; } });
        const row = UI.row(ctl);
        C.play = UI.button(row, { label: st.playing ? 'Pause' : 'Run the clock', kind: 'primary', onClick: () => { st.playing = !st.playing; if (st.playing && st.tc >= st.tmax * 0.995) st.tc = 0; C.play.setLabel(st.playing ? 'Pause' : 'Run the clock'); } });
        UI.msg(ctl, 'One level, which the system starts in, is coupled with strength $v$ to $N$ evenly spaced levels around its energy. The Schrödinger equation is solved exactly. Units: $\\hbar = 1$ and the golden-rule rate $\\Gamma = 2\\pi v^2/\\delta$ is 1, so changing the spacing $\\delta$ also changes $v = \\sqrt{\\Gamma\\delta/2\\pi}$. **Purple:** exact. **Teal:** the golden rule, $e^{-\\Gamma t}$ on the right and the line $v^2/(E^2 + \\Gamma^2/4)$ on the left.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $\\Gamma t$' }, { key: 'p', label: 'starting level' }, { key: 'g', label: 'golden rule $e^{-\\Gamma t}$' }, { key: 'r', label: 'return time $2\\pi\\hbar/\\delta$' }, { key: 'v', label: 'coupling $v/\\hbar\\Gamma$' }, { key: 'w', label: 'band width $N\\delta/\\hbar\\Gamma$' }]);
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) {
          st.tc += dt * st.tmax / 10;
          if (st.tc >= st.tmax) { st.tc = st.tmax; st.playing = false; if (C.play) C.play.setLabel('Run the clock'); }
          if (C.t) C.t.set(st.tc, true);
        }
        draw();
      });
      function draw() {
        ensure();
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs;
        const top = Math.round(fs * 2.6), bot = Math.round(fs * (env.stage ? 4.6 : 3.4)), padL = Math.round(fs * 3.8), gap = Math.round(fs * 5.2);
        const wl = (w - padL - gap - fs * 1.4) * 0.48, wr = w - padL - gap - fs * 1.4 - wl;
        const tc = Math.min(st.tmax, Math.max(0, st.tc));
        // ----- left: population of each partner level at time t -----
        const Ew = Math.max(4, 3.5 * st.dl), v2 = L.v * L.v;
        const ymax = st.N === 1 ? 1.05 : Math.min(1.05, Math.max(0.04, 5 * v2));
        const A = P.frame(padL, top, wl, hh - top - bot, [-Ew, Ew], [0, ymax]);
        P.grid(ctx, A, c, { font: fs, ny: 3, xticks: N.niceTicks(-Ew, Ew, 5), fmtX: v => minus(String(Number(v.toPrecision(3)))), fmtY: v => String(Number(v.toPrecision(2))) });
        lab(ctx, 'Population of each partner level', A.x, A.y - Math.round(fs * 0.85), fs + 1, c.fg2);
        mono(ctx, 'energy E / ħΓ', A.x + A.w / 2, A.y + A.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const cosL = new Float64Array(L.N + 1), sinL = new Float64Array(L.N + 1);
        for (let j = 0; j <= L.N; j++) { cosL[j] = Math.cos(L.lam[j] * tc); sinL[j] = Math.sin(L.lam[j] * tc); }
        const bw = Math.max(1.5, Math.min(26, (A.X(st.dl) - A.X(0)) * 0.7));
        for (let k = 0; k < L.N; k++) {
          const Ek = L.E[k];
          if (Ek < -Ew || Ek > Ew) continue;
          let re = 0, im = 0;
          for (let j = 0; j <= L.N; j++) { const a = L.w[j] * L.v / (L.lam[j] - Ek); re += a * cosL[j]; im -= a * sinL[j]; }
          const p = re * re + im * im;
          if (p < 1e-6) continue;
          ctx.save(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.9;
          const y1 = A.Y(Math.min(p, ymax)); ctx.fillRect(A.X(Ek) - bw / 2, y1, bw, A.Y(0) - y1); ctx.restore();
        }
        if (st.N > 1) {
          P.fn(ctx, A, x => v2 / (x * x + 0.25), { color: c.teal, width: S.thin + 0.5 });
          const yh = A.Y(Math.min(ymax * 0.98, 2 * v2));
          P.arrow(ctx, A.X(0), yh, A.X(-0.5), yh, { color: c.gold, width: 2, head: 8 }); P.arrow(ctx, A.X(0), yh, A.X(0.5), yh, { color: c.gold, width: 2, head: 8 });
          lab(ctx, 'width ħΓ', A.X(0.5) + fs * 0.5, yh + fs * 0.35, fs - 1, c.gold);
        }
        // ----- right: probability of still being in the starting level -----
        const B = P.frame(padL + wl + gap, top, wr, hh - top - bot, [0, st.tmax], [0, 1.05]);
        P.grid(ctx, B, c, { font: fs, yticks: [0, 0.5, 1], nx: 5 });
        lab(ctx, 'Probability of the starting level', B.x, B.y - Math.round(fs * 0.85), fs + 1, c.fg2);
        mono(ctx, 'time Γt', B.x + B.w / 2, B.y + B.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const trec = TAU / st.dl;
        if (trec < st.tmax && st.N > 1) { P.vline(ctx, B, trec, { color: c.fg3, width: 1.4 }); mono(ctx, '2πħ/δ', B.X(trec) + 6, B.y + B.h * 0.45, fs - 1, c.fg3); }
        const upto = cfg.reveal ? Math.max(0.002, tc / st.tmax) : 1;
        P.path(ctx, B, curve.ts, curve.ps, { color: c.purple, width: S.lw + 2.2, upto: upto });
        if (st.N > 1) P.fn(ctx, B, x => Math.exp(-x), { color: c.teal, width: S.thin + 0.4 });
        const p0 = survival(L, tc);
        P.vline(ctx, B, tc, { color: c.fg3, width: 1 });
        P.dot(ctx, B.X(tc), B.Y(p0), { r: S.dot + 1, color: c.purple, ring: c.bg });
        const items = [['exact', c.purple]]; if (st.N > 1) items.push(['golden rule', c.teal]);
        legendRow(ctx, items, B.x + B.w - fs * (st.N > 1 ? 13.5 : 5.5), B.y + Math.round(fs * 1.6), fs - 1, c);
        if (env.stage) mono(ctx, 'N = ' + st.N + '    spacing δ = ' + U.sig(st.dl, 2) + ' ħΓ    Γt = ' + tc.toFixed(1) + '    exact ' + p0.toFixed(3) + (st.N > 1 ? '    golden rule ' + Math.exp(-tc).toFixed(3) : ''), padL, hh - fs * 0.45, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('t', tc.toFixed(2)); ro.set('p', p0.toFixed(4)); ro.set('g', st.N > 1 ? Math.exp(-tc).toFixed(4) : '—');
        ro.set('r', U.sig(trec, 3)); ro.set('v', U.sig(L.v, 3)); ro.set('w', U.sig(st.N * st.dl, 3));
      }
      return {
        set(p) {
          if (p.N !== undefined) st.N = p.N; if (p.spacing !== undefined) st.dl = p.spacing; if (p.tmax !== undefined) st.tmax = p.tmax;
          if (p.t !== undefined) st.tc = p.t; if (p.play !== undefined) st.playing = p.play;
        },
        frame(s) {
          const v = animValues(cfg, { N: cfg.N || 401, spacing: cfg.spacing || 0.15, t: cfg.t !== undefined ? cfg.t : 3 }, s);
          st.N = Math.round(v.N); st.dl = v.spacing; st.tc = v.t;
          draw();
        }
      };
    }
  });
})();
