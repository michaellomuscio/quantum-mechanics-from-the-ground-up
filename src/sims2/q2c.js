/* Part III · Unit 2, lessons 2.13 to 2.18: simulations.
   q2cDispersion  a packet (or two waves) moving under a chosen dispersion relation, with one crest and the
                  envelope peak marked, beside the curve ω(k) with its chord (phase velocity) and tangent (group velocity).
   Natural units: ħ = m = 1 for the free particle. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // ======================================================================
  // q2cDispersion
  // cfg: { disp: 'free'|'light'|'water'|'chain', disps: [...], mode: 'packet'|'two', k0, sk, speed, autoplay }
  // set({ disp, mode, k0, sk, reset, play })
  // ======================================================================
  const DISP = {
    free: { label: 'Free particle', eq: 'ω = k²/2', w: k => 0.5 * k * k, dw: k => k, kmax: 4.5, k0: 2 },
    light: { label: 'Light in vacuum', eq: 'ω = ck, c = 2', w: k => 2 * k, dw: () => 2, kmax: 4.5, k0: 2 },
    water: { label: 'Deep water', eq: 'ω = √(gk), g = 8', w: k => Math.sqrt(8 * Math.max(k, 0)), dw: k => 0.5 * Math.sqrt(8 / Math.max(k, 1e-6)), kmax: 4.5, k0: 2 },
    chain: { label: 'Chain of atoms', eq: 'ω = 2(1 − cos k)', w: k => 2 * (1 - Math.cos(k)), dw: k => 2 * Math.sin(k), kmax: PI, k0: 1.4 }
  };
  const X0 = -18, XL = -30, XR = 30, NX = 700;

  QM.sim('q2cDispersion', {
    title: 'Phase velocity and group velocity',
    tag: 'DISPERSION',
    mount(env, cfg) {
      const list = cfg.disps || ['free', 'light', 'water', 'chain'];
      const st = { disp: cfg.disp || list[0], mode: cfg.mode || 'packet', k0: cfg.k0, sk: cfg.sk || 0.35, t: 0, speed: cfg.speed || 1, playing: cfg.autoplay !== false };
      if (st.k0 === undefined) st.k0 = DISP[st.disp].k0;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 11, narrowAspect: 1 });
      const ctl = env.controls;
      let sK = null, bp = null;
      const xs = new Float64Array(NX), re = new Float64Array(NX), im = new Float64Array(NX), mag = new Float64Array(NX);
      for (let i = 0; i < NX; i++) xs[i] = XL + (XR - XL) * i / (NX - 1);
      let comps = [], norm = 1, track = null;
      function build() {
        const D = DISP[st.disp];
        comps = [];
        if (st.mode === 'two') {
          [st.k0 - st.sk, st.k0 + st.sk].forEach(k => comps.push({ k: k, a: 1, w: D.w(k) }));
        } else {
          const M = 81;
          for (let j = 0; j < M; j++) { const k = st.k0 + 5 * st.sk * (2 * j / (M - 1) - 1); if (k <= 0.02 && st.disp === 'water') continue; comps.push({ k: k, a: Math.exp(-(k - st.k0) * (k - st.k0) / (4 * st.sk * st.sk)), w: D.w(k) }); }
        }
        norm = comps.reduce((s, q) => s + q.a, 0) || 1;
        track = null;
      }
      function restart() { st.t = 0; track = null; }
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Dispersion relation', options: list.map(k => [k, DISP[k].label]), value: st.disp, onChange: v => { st.disp = v; st.k0 = DISP[v].k0; if (sK) { sK.input.max = String(v === 'chain' ? 3.0 : 4); sK.set(st.k0, true); } build(); restart(); } });
        UI.seg(ctl, { label: 'Build', options: [['packet', 'A packet'], ['two', 'Two waves']], value: st.mode, onChange: v => { st.mode = v; build(); restart(); } });
        sK = UI.slider(ctl, { label: 'Central wave number $k_0$', min: 0.5, max: st.disp === 'chain' ? 3.0 : 4, step: 0.05, value: st.k0, fmt: v => U.fmt(v, 2), onInput: v => { st.k0 = v; build(); restart(); } });
        UI.slider(ctl, { label: 'Spread $\\sigma_k$ (or half the gap, for two waves)', min: 0.15, max: 0.8, step: 0.01, value: st.sk, fmt: v => U.fmt(v, 2), onInput: v => { st.sk = v; build(); restart(); } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => restart() });
        UI.msg(ctl, 'Top: the dispersion relation $\\omega(k)$. The slope of the gold line from the origin is the phase velocity $\\omega/k$; the slope of the coral tangent is the group velocity $\\dd\\omega/\\dd k$. Bottom: the wave at time $t$, with one crest (gold) and the peak of the envelope (coral) marked.');
        UI.legend(env.legendEl, [{ label: '$\\operatorname{Re}\\psi$', color: QM.col('purple') }, { label: 'envelope $|\\psi|$', color: QM.col('fg3') }, { label: 'one crest', color: QM.col('gold') }, { label: 'peak of the envelope', color: QM.col('coral') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'vp', label: '$v_{\\text{phase}} = \\omega/k$' }, { key: 'vg', label: '$v_g = \\dd\\omega/\\dd k$' }, { key: 't', label: 'time $t$' }, { key: 'xp', label: 'peak at $x$' }, { key: 'sx', label: 'width $\\sigma_x$' }]);
      build();
      function field(t) {
        let mx = 0;
        for (let i = 0; i < NX; i++) {
          const x = xs[i] - X0;
          let r = 0, m = 0;
          for (let j = 0; j < comps.length; j++) { const q = comps[j], ph = q.k * x - q.w * t; r += q.a * Math.cos(ph); m += q.a * Math.sin(ph); }
          re[i] = r / norm; im[i] = m / norm; mag[i] = Math.hypot(re[i], im[i]); if (mag[i] > mx) mx = mag[i];
        }
        return mx;
      }
      // Index of the local maximum of Re ψ nearest to x (a crest), searching ±λ/2.
      function crestNear(x, lam) {
        const h = (XR - XL) / (NX - 1), i0 = Math.round((x - XL) / h), w = Math.max(2, Math.round(0.5 * lam / h));
        let best = -1;
        for (let i = Math.max(1, i0 - w); i <= Math.min(NX - 2, i0 + w); i++) if (re[i] >= re[i - 1] && re[i] >= re[i + 1] && (best < 0 || Math.abs(i - i0) < Math.abs(best - i0))) best = i;
        return best;
      }
      function draw() {
        const c = env.colors(), D = DISP[st.disp], stage = env.stage, fs = stage ? 18 : 12;
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const k0 = st.k0, w0 = D.w(k0), vp = w0 / k0, vg = D.dw(k0);
        // ---- top: the dispersion curve, its chord and its tangent ----
        const padL = stage ? 70 : 44, topH = hh * 0.36;
        const wmax = Math.max(D.w(D.kmax), w0 * 1.6) * 1.08;
        const G = P.frame(padL, 18, w * 0.5 - padL, topH - 40, [0, D.kmax], [0, wmax]);
        P.grid(ctx, G, c, { font: fs, nx: 5, ny: 3, xlabel: 'k', ylabel: 'ω' });
        P.fn(ctx, G, D.w, { color: c.purple, width: stage ? 3 : 2.5 });
        ctx.save(); G.clip(ctx);
        ctx.strokeStyle = c.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(0)); ctx.lineTo(G.X(D.kmax), G.Y(vp * D.kmax)); ctx.stroke();
        ctx.strokeStyle = c.coral; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(w0 - vg * k0)); ctx.lineTo(G.X(D.kmax), G.Y(w0 + vg * (D.kmax - k0))); ctx.stroke();
        ctx.restore();
        P.dot(ctx, G.X(k0), G.Y(w0), { r: stage ? 7 : 5, color: c.fg, ring: c.bg });
        // the explanation beside the curve
        const tx = w * 0.56, ty = 34, lh = stage ? 30 : 21;
        P.text(ctx, D.label + ':  ' + D.eq, tx, ty, { font: P.fonts.label(fs + 2), color: c.fg });
        P.text(ctx, 'gold line, slope ω/k:  phase velocity ' + U.fmt(vp, 2), tx, ty + lh * 1.3, { font: P.fonts.body(fs + 1), color: c.gold });
        P.text(ctx, 'coral tangent, slope dω/dk:  group velocity ' + U.fmt(vg, 2), tx, ty + lh * 2.3, { font: P.fonts.body(fs + 1), color: c.coral });
        const rel = Math.abs(vp - vg) < 0.02 ? 'Equal slopes: crests ride with the envelope.' : vp < vg ? 'Crests are slower: they slide back through the envelope.' : 'Crests are faster: they run forward through the envelope.';
        P.text(ctx, rel, tx, ty + lh * 3.5, { font: P.fonts.body(fs), color: c.fg2 });
        // ---- bottom: the wave ----
        const F = P.frame(padL, topH + (stage ? 30 : 22), w - padL - (stage ? 40 : 30), hh - topH - (stage ? 96 : 74), [XL, XR], [-1.15, 1.15]);
        P.grid(ctx, F, c, { font: fs, nx: 6, yticks: [0], ylabels: false, xlabel: 'x' });
        const mx = field(st.t);
        const env_ = new Float64Array(NX), neg = new Float64Array(NX);
        for (let i = 0; i < NX; i++) { env_[i] = mag[i]; neg[i] = -mag[i]; }
        P.path(ctx, F, xs, env_, { color: c.fg3, width: 1.3 }); P.path(ctx, F, xs, neg, { color: c.fg3, width: 1.3 });
        P.path(ctx, F, xs, re, { color: c.purple, width: stage ? 2.5 : 2 });
        // the envelope marker: the peak of a packet, or (two waves) the beat maximum that started at X0, moving at Δω/Δk
        let ip = 0; for (let i = 1; i < NX; i++) if (mag[i] > mag[ip]) ip = i;
        let s0 = 0, s1 = 0, s2 = 0;
        for (let i = 0; i < NX; i++) { const d = mag[i] * mag[i]; s0 += d; s1 += d * xs[i]; s2 += d * xs[i] * xs[i]; }
        const mu = s1 / s0, sx = Math.sqrt(Math.max(0, s2 / s0 - mu * mu));
        let xe = xs[ip];
        if (st.mode === 'two') { const q1 = comps[0], q2 = comps[1]; xe = X0 + (q2.w - q1.w) / (q2.k - q1.k) * st.t; ip = U.clamp(Math.round((xe - XL) / ((XR - XL) / (NX - 1))), 0, NX - 1); }
        if (xe > XL && xe < XR) P.dot(ctx, F.X(xe), F.Y(mag[ip]) - 2, { r: stage ? 8 : 6, color: c.coral, ring: c.bg });
        // one crest: chosen at the side it enters from, followed at the phase velocity, refined to the nearest crest
        const lam = 2 * PI / k0, dv = vg - vp, span = st.mode === 'two' ? 0.5 * PI / st.sk : 2.6 * Math.max(sx, 0.5);
        if (!track || st.t < track.t0 - 1e-9 || Math.abs(xs[track.i] - xe) > 1.15 * span || (Math.abs(dv) > 0.02 && Math.sign(dv) * (xe - xs[track.i]) > 0.95 * span)) {
          const side = Math.abs(dv) < 0.02 ? 0 : dv > 0 ? 0.8 : -0.8;
          const i = crestNear(xe + side * span, lam);
          track = i >= 0 ? { i: i, x: xs[i], t0: st.t } : null;
        } else {
          const i = crestNear(track.x + vp * (st.t - track.t0), lam);
          if (i >= 0) { track.i = i; track.x = xs[i] - vp * (st.t - track.t0); }
        }
        if (track && track.i >= 0) {
          const a = U.clamp(mag[track.i] / (0.12 * mx), 0, 1);
          P.dot(ctx, F.X(xs[track.i]), F.Y(re[track.i]), { r: stage ? 8 : 6, color: c.gold, ring: c.bg, alpha: a });
        }
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('vp', U.fmt(vp, 3)); ro.set('vg', U.fmt(vg, 3)); ro.set('t', U.fmt(st.t, 1)); ro.set('xp', U.fmt(xe, 1)); ro.set('sx', st.mode === 'two' ? '—' : U.fmt(sx, 2));
        return xe;
      }
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) st.t += dt * st.speed;
        const xp = draw();
        if (st.t > 0.5 && (xp > 26 || xp < XL + 2 || st.t > 70)) restart();
      });
      const api = {
        set(p) {
          let re_ = false;
          if (p.disp && DISP[p.disp]) { st.disp = p.disp; if (p.k0 === undefined) st.k0 = DISP[p.disp].k0; re_ = true; }
          if (p.mode) { st.mode = p.mode; re_ = true; }
          if (p.k0 !== undefined) { st.k0 = p.k0; re_ = true; }
          if (p.sk !== undefined) { st.sk = p.sk; re_ = true; }
          if (re_) { build(); restart(); }
          if (p.reset) restart();
          if (p.play !== undefined) st.playing = !!p.play;
        },
        frame(s) { if (!env.stage) return; st.t = (cfg.rate || 1) * Math.max(0, s.T - 0.5); track = null; draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // q2cDeltaWell — the bound state of V = −α δ(x) (ħ = m = 1, so κ = α and E = −α²/2), the probability inside a
  // window |x| < d, and the option of spreading the spike into a square well of width w and depth α/w.
  // cfg: { alpha, d, square, w }; set({ alpha, d, square, w })
  // ======================================================================
  function sqWell(alpha, w) {
    const V0 = alpha / w, z0 = Math.sqrt(alpha * w / 2), f = z => Math.tan(z) - Math.sqrt(Math.max(0, z0 * z0 / (z * z) - 1));
    let a = 1e-12, b = Math.min(z0, PI / 2) - 1e-12;
    for (let it = 0; it < 90; it++) { const m = 0.5 * (a + b); if (f(m) < 0) a = m; else b = m; }
    const z = 0.5 * (a + b), q = Math.sqrt(Math.max(0, z0 * z0 - z * z)), kap = 2 * q / w, cz = Math.cos(z);
    const N2 = 0.5 * w * (1 + Math.sin(2 * z) / (2 * z)) + cz * cz / kap;
    return {
      V0: V0, z0: z0, z: z, kappa: kap, E: -V0 * (1 - z * z / (z0 * z0)), count: Math.max(1, Math.ceil(2 * z0 / PI)),
      dens: x => { const ax = Math.abs(x), v = ax <= w / 2 ? Math.cos(2 * z * x / w) : cz * Math.exp(-kap * (ax - w / 2)); return v * v / N2; },
      inside: d => (d <= w / 2 ? (d + (w / (4 * z)) * Math.sin(4 * z * d / w)) / N2 : (0.5 * w * (1 + Math.sin(2 * z) / (2 * z)) + (cz * cz / kap) * (1 - Math.exp(-2 * kap * (d - w / 2)))) / N2)
    };
  }
  QM.sim('q2cDeltaWell', {
    title: 'The delta well and its bound state',
    tag: 'BOUND STATES',
    mount(env, cfg) {
      const st = { alpha: cfg.alpha || 1, d: cfg.d !== undefined ? cfg.d : 1, square: !!cfg.square, w: cfg.w || 0.5 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      const ctl = env.controls;
      let sW = null;
      if (!env.stage) {
        UI.slider(ctl, { label: 'Strength $\\alpha$', min: 0.3, max: 3, step: 0.05, value: st.alpha, fmt: v => U.fmt(v, 2), onInput: v => { st.alpha = v; } });
        UI.slider(ctl, { label: 'Window half-width $d$', min: 0, max: 4, step: 0.01, value: st.d, fmt: v => U.fmt(v, 2), onInput: v => { st.d = v; } });
        UI.toggle(ctl, { label: 'Spread the spike into a square well', value: st.square, onChange: v => { st.square = v; if (sW) sW.el.hidden = !v; } });
        sW = UI.slider(ctl, { label: 'Square-well width $w$ (depth $\\alpha/w$)', min: 0.02, max: 6, step: 0.01, value: st.w, fmt: v => U.fmt(v, 2), onInput: v => { st.w = v; } });
        sW.el.hidden = !st.square;
        UI.msg(ctl, 'Top: the probability density $|\\psi|^2$, with the window $|x| < d$ shaded. Bottom: the potential and the bound-state energy. The square well always has the same area, $\\alpha$, as the spike.');
        UI.legend(env.legendEl, [{ label: '$|\\psi|^2$', color: QM.col('purple') }, { label: 'inside the window', color: QM.col('teal') }, { label: 'bound-state energy', color: QM.col('gold') }, { label: 'delta-well density and energy', color: QM.col('fg3') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'k', label: '$\\kappa$' }, { key: 'E', label: 'energy $E$' }, { key: 'Ed', label: 'delta well $-\\alpha^2/2$' }, { key: 'w', label: 'size $1/\\kappa$' }, { key: 'P', label: '$P(|x| < d)$' }, { key: 'N', label: 'bound states' }]);
      function draw() {
        const c = env.colors(), stage = env.stage, fs = stage ? 18 : 12;
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const al = st.alpha, kd = al, Ed = -al * al / 2;
        const sq = st.square ? sqWell(al, st.w) : null;
        const kap = sq ? sq.kappa : kd, E = sq ? sq.E : Ed;
        const dens = sq ? sq.dens : (x => kd * Math.exp(-2 * kd * Math.abs(x)));
        const Pin = sq ? sq.inside(st.d) : 1 - Math.exp(-2 * kd * st.d);
        const L = 5, padL = stage ? 70 : 44;
        const xs = []; for (let i = 0; i <= 900; i++) xs.push(-L + 2 * L * i / 900);
        const ys = xs.map(dens), yd = xs.map(x => kd * Math.exp(-2 * kd * Math.abs(x)));
        const ymax = Math.max(kd, ys.reduce((a, b) => Math.max(a, b), 0)) * 1.15;
        const F = P.frame(padL, 22, w - padL - 24, hh * 0.52, [-L, L], [0, ymax]);
        P.grid(ctx, F, c, { font: fs, nx: 10, yticks: [0], ylabels: false, xlabel: 'x' });
        P.area(ctx, F, xs, ys, { color: c.purple, alpha: 0.12 });
        const wx = [], wy = [];
        xs.forEach((x, i) => { if (Math.abs(x) <= st.d) { wx.push(x); wy.push(ys[i]); } });
        if (wx.length > 1) P.area(ctx, F, wx, wy, { color: c.teal, alpha: 0.38 });
        if (st.d > 0) { P.vline(ctx, F, -st.d, { color: c.teal, width: 1.5 }); P.vline(ctx, F, st.d, { color: c.teal, width: 1.5 }); }
        if (sq) P.path(ctx, F, xs, yd, { color: c.fg3, width: 1.4 });
        P.path(ctx, F, xs, ys, { color: c.purple, width: stage ? 3 : 2.5 });
        P.text(ctx, 'P(|x| < d) = ' + Pin.toFixed(3), F.x + 6, F.y + 14, { font: P.fonts.label(fs + 1), color: c.teal });
        P.text(ctx, '|ψ|²', F.x + F.w - 6, F.y + 14, { font: P.fonts.mono(fs), color: c.purple, align: 'right' });
        // the potential and the energy level
        const Emin = Math.min(E, Ed) * 1.25 - 0.1;
        const G = P.frame(padL, F.y + F.h + (stage ? 64 : 46), F.w, hh - F.y - F.h - (stage ? 110 : 82), [-L, L], [Emin, 0.25 * Math.abs(Emin)]);
        P.hline(ctx, G, 0, { color: c.axis, width: 1.2 });
        ctx.save(); G.clip(ctx);
        if (sq) {
          const top = G.Y(0), bot = G.Y(Math.max(-sq.V0, G.yr[0] - 1));
          ctx.fillStyle = c.potential; ctx.globalAlpha = env.mode() === 'dark' ? 0.55 : 0.6; ctx.fillRect(G.X(-st.w / 2), top, Math.max(1.5, G.X(st.w / 2) - G.X(-st.w / 2)), bot - top); ctx.globalAlpha = 1;
          ctx.strokeStyle = c.potentialLine; ctx.lineWidth = 1.5; ctx.strokeRect(G.X(-st.w / 2), top, Math.max(1.5, G.X(st.w / 2) - G.X(-st.w / 2)), bot - top);
        } else {
          ctx.strokeStyle = c.potentialLine; ctx.lineWidth = stage ? 4 : 3; ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(0)); ctx.lineTo(G.X(0), G.y + G.h); ctx.stroke();
        }
        ctx.restore();
        if (sq) { P.hline(ctx, G, Ed, { color: c.fg3, width: 1.4 }); P.text(ctx, 'delta well', G.x + 4, G.Y(Ed) + (Ed < E ? fs + 2 : -6), { font: P.fonts.label(fs), color: c.fg3 }); }
        P.hline(ctx, G, E, { color: c.gold, width: 2 });
        P.text(ctx, 'E = ' + U.fmt(E, 3), G.x + G.w - 4, G.Y(E) - 6, { font: P.fonts.mono(fs), color: c.gold, align: 'right' });
        P.text(ctx, sq ? 'square well: width ' + U.fmt(st.w, 2) + ', depth ' + U.fmt(sq.V0, 2) : 'V = −α δ(x)', G.X(0) + 10, G.Y(0) - 8, { font: P.fonts.label(fs), color: c.fg2 });
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('k', U.fmt(kap, 3)); ro.set('E', U.fmt(E, 4)); ro.set('Ed', U.fmt(Ed, 4)); ro.set('w', U.fmt(1 / kap, 3)); ro.set('P', Pin.toFixed(3)); ro.set('N', String(sq ? sq.count : 1));
      }
      env.loop(() => { if (!env.stage) draw(); });
      const api = {
        set(p) { ['alpha', 'd', 'w'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (p.square !== undefined) st.square = !!p.square; },
        frame() { draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });
})();
