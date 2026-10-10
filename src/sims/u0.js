/* Unit 0 simulations.
   phasor   complex numbers as rotating arrows: one arrow, two arrows added tip to tail, two-source interference
   sampler  draw samples from a density; the histogram converges to the curve; running mean and spread
   matrix2  a 2×2 real matrix acting on the unit circle: image ellipse, eigenvectors, eigenvalues
   All three also run on the lecture stage, where time is a pure function of the lecture clock (frame(s)). */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const def = (v, d) => (v === undefined ? d : v);
  const fmtPi = v => (v / PI).toFixed(2) + 'π';
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);

  // Stage canvases are measured with getBoundingClientRect, which includes the player's CSS scale.
  // Re-fit them to their layout size so drawing coordinates stay in stage pixels at any player width.
  function stageFit(cv, env) {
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
  QM.stageFit = QM.stageFit || stageFit;

  // shows only the controls / readouts that belong to the current mode
  function modeView(groups, mode) {
    Object.keys(groups).forEach(m => groups[m].forEach(el => { if (el) el.style.display = ''; }));
    Object.keys(groups).forEach(m => { if (m !== mode) groups[m].forEach(el => { if (el && groups[mode].indexOf(el) < 0) el.style.display = 'none'; }); });
  }

  // axes through the origin of a complex plane (real axis horizontal), with a faint unit circle
  function planeAxes(ctx, F, c, fs, o) {
    o = o || {};
    ctx.save();
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(F.x, F.Y(0) + 0.5); ctx.lineTo(F.x + F.w, F.Y(0) + 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(F.X(0) + 0.5, F.y); ctx.lineTo(F.X(0) + 0.5, F.y + F.h); ctx.stroke();
    if (o.circle !== false) { ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), F.X(1) - F.X(0), 0, TAU); ctx.stroke(); }
    ctx.restore();
    const lx = o.labels ? o.labels[0] : 'Re', ly = o.labels ? o.labels[1] : 'Im';
    if (lx) P.text(ctx, lx, F.x + F.w - 2, F.Y(0) - 6, { font: mono(fs), color: c.fg3, align: 'right' });
    if (ly) P.text(ctx, ly, F.X(0) + 6, F.y + fs, { font: mono(fs), color: c.fg3 });
  }

  // ======================================================================
  // phasor
  // cfg: { mode: 'single'|'sum'|'interference', A1, A2, phi1, phi2, w1, w2,         (arrow modes)
  //        lambda, d, phase, ratio, probe, field: 'wave'|'intensity', sweep, omega }   (two sources, lengths in cm)
  // set({ mode, A1, A2, phi1, phi2, w1, w2, lambda, d, phase, ratio, probe, field, sweep, play })
  // ======================================================================
  QM.sim('phasor', {
    title: 'Rotating arrows',
    tag: 'COMPLEX NUMBERS AND WAVES',
    mount(env, cfg) {
      const L = 30, Y = 15; // ripple-tank length and half-height in cm; the screen is at x = L
      const st = {
        mode: cfg.mode || 'sum',
        A1: def(cfg.A1, 1), A2: def(cfg.A2, 0.75), p1: def(cfg.phi1, 0), p2: def(cfg.phi2, PI / 2),
        w1: def(cfg.w1, 1.2), w2: def(cfg.w2, 1.2),
        lam: def(cfg.lambda, 1.5), d: def(cfg.d, 5), sp: def(cfg.phase, 0), ratio: def(cfg.ratio, 1), probe: def(cfg.probe, 0),
        field: cfg.field || 'wave', playing: cfg.autoplay !== false, speed: def(cfg.speed, 1), t: 0,
        sweep: cfg.sweep === undefined ? env.stage : !!cfg.sweep, omega: def(cfg.omega, PI)
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const off = document.createElement('canvas'), offCtx = off.getContext('2d');
      let fld = null, img = null;

      // ---------- two-source field ----------
      const amp = r => 1 / Math.sqrt(1 + r / (2 * st.lam));
      function source(y) { return { r1: Math.hypot(L, y - st.d / 2), r2: Math.hypot(L, y + st.d / 2) }; }
      function atScreen(y) {
        const k = TAU / st.lam, s = source(y);
        const a1 = st.A1 * amp(s.r1), a2 = st.A1 * st.ratio * amp(s.r2);
        const dr = (2 * y * st.d) / (s.r1 + s.r2); // r2 - r1, computed without cancellation
        const ph1 = 0, ph2 = k * dr + st.sp;      // phases relative to the wave from S1
        return { a1: a1, a2: a2, dr: dr, dphi: ph2 - ph1, I: a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(ph2 - ph1), base: k * s.r1 };
      }
      function buildField(nx, ny) {
        const key = [nx, ny, st.lam, st.d, st.sp, st.ratio, st.A1].join(',');
        if (fld && fld.key === key) return fld;
        const C = new Float32Array(nx * ny), S = new Float32Array(nx * ny), k = TAU / st.lam;
        let vmax = 0;
        for (let j = 0; j < ny; j++) {
          const y = Y - (j + 0.5) * (2 * Y) / ny;
          for (let i = 0; i < nx; i++) {
            const x = (i + 0.5) * L / nx;
            const r1 = Math.hypot(x, y - st.d / 2), r2 = Math.hypot(x, y + st.d / 2);
            const a1 = st.A1 * amp(r1), a2 = st.A1 * st.ratio * amp(r2);
            const q = j * nx + i;
            C[q] = a1 * Math.cos(k * r1) + a2 * Math.cos(k * r2 + st.sp);
            S[q] = a1 * Math.sin(k * r1) + a2 * Math.sin(k * r2 + st.sp);
          }
        }
        vmax = st.A1 * (1 + st.ratio) * amp(L / 2);
        // screen curve
        const ys = N.linspace(-Y, Y, 361), I = new Float64Array(361);
        let Imax = 1e-12;
        for (let q = 0; q < ys.length; q++) { I[q] = atScreen(ys[q]).I; Imax = Math.max(Imax, I[q]); }
        fld = { key: key, nx: nx, ny: ny, C: C, S: S, vmax: vmax || 1, ys: ys, I: I, Imax: Imax };
        off.width = nx; off.height = ny; img = offCtx.createImageData(nx, ny);
        return fld;
      }
      function paintField(c, mode) {
        const f = fld, data = img.data, n = f.nx * f.ny;
        const bg = rgb(c.bg), pp = rgb(c.purple), tt = rgb(c.teal);
        const cw = Math.cos(st.omega * st.t), sw = Math.sin(st.omega * st.t);
        const inv = 1 / f.vmax, inv2 = inv * inv * 0.25;
        for (let q = 0; q < n; q++) {
          let v, col;
          if (st.field === 'intensity') { v = Math.min(1, (f.C[q] * f.C[q] + f.S[q] * f.S[q]) * inv2); col = pp; }
          else { v = (f.C[q] * cw + f.S[q] * sw) * inv; col = v >= 0 ? pp : tt; v = Math.min(1, Math.abs(v)); }
          const o = 4 * q;
          data[o] = bg[0] + (col[0] - bg[0]) * v; data[o + 1] = bg[1] + (col[1] - bg[1]) * v; data[o + 2] = bg[2] + (col[2] - bg[2]) * v; data[o + 3] = 255;
        }
        offCtx.putImageData(img, 0, 0);
      }

      // ---------- controls ----------
      const groups = { single: [], sum: [], interference: [] };
      const add = (modes, ctrl) => { modes.forEach(m => groups[m].push(ctrl.el)); return ctrl; };
      const sl = {};
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Show', options: [['single', 'One arrow'], ['sum', 'Two arrows'], ['interference', 'Two sources']], value: st.mode, onChange: v => { st.mode = v; sync(); } });
        sl.A1 = add(['single', 'sum'], UI.slider(ctl, { label: 'Length $A_1$', min: 0, max: 1.5, step: 0.01, value: st.A1, onInput: v => { st.A1 = v; } }));
        sl.p1 = add(['single', 'sum'], UI.slider(ctl, { label: 'Phase $\\phi_1$', min: 0, max: TAU, step: 0.01, value: st.p1, fmt: fmtPi, onInput: v => { st.p1 = v; } }));
        sl.w1 = add(['single', 'sum'], UI.slider(ctl, { label: 'Angular frequency $\\omega_1$', min: 0, max: 3, step: 0.05, value: st.w1, fmt: v => v.toFixed(2) + ' rad/s', onInput: v => { st.w1 = v; } }));
        sl.A2 = add(['sum'], UI.slider(ctl, { label: 'Length $A_2$', min: 0, max: 1.5, step: 0.01, value: st.A2, onInput: v => { st.A2 = v; } }));
        sl.p2 = add(['sum'], UI.slider(ctl, { label: 'Phase $\\phi_2$', min: 0, max: TAU, step: 0.01, value: st.p2, fmt: fmtPi, onInput: v => { st.p2 = v; } }));
        sl.w2 = add(['sum'], UI.slider(ctl, { label: 'Angular frequency $\\omega_2$', min: 0, max: 3, step: 0.05, value: st.w2, fmt: v => v.toFixed(2) + ' rad/s', onInput: v => { st.w2 = v; } }));
        add(['interference'], UI.slider(ctl, { label: 'Wavelength $\\lambda$', min: 0.6, max: 3, step: 0.05, value: st.lam, fmt: v => v.toFixed(2) + ' cm', onInput: v => { st.lam = v; } }));
        add(['interference'], UI.slider(ctl, { label: 'Source separation $d$', min: 1, max: 10, step: 0.1, value: st.d, fmt: v => v.toFixed(1) + ' cm', onInput: v => { st.d = v; } }));
        add(['interference'], UI.slider(ctl, { label: 'Phase of source 2', min: 0, max: TAU, step: 0.01, value: st.sp, fmt: fmtPi, onInput: v => { st.sp = v; } }));
        add(['interference'], UI.slider(ctl, { label: 'Strength of source 2', min: 0, max: 1, step: 0.01, value: st.ratio, onInput: v => { st.ratio = v; } }));
        sl.probe = add(['interference'], UI.slider(ctl, { label: 'Probe position $y$', min: -14, max: 14, step: 0.05, value: st.probe, fmt: v => v.toFixed(2) + ' cm', onInput: v => { st.probe = v; st.sweep = false; } }));
        add(['interference'], UI.seg(ctl, { label: 'Field', options: [['wave', 'Wave'], ['intensity', 'Intensity']], value: st.field, onChange: v => { st.field = v; } }));
        add(['interference'], UI.toggle(ctl, { label: 'Sweep the probe', value: st.sweep, onChange: v => { st.sweep = v; } }));
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset time', icon: 'reset', onClick: () => { st.t = 0; } });
        groups.single.push(UI.msg(ctl, 'The arrow is $z = A_1e^{i(\\omega_1 t + \\phi_1)}$. Its shadows on the axes trace $\\operatorname{Re} z$ and $\\operatorname{Im} z$ over time.').el);
        groups.sum.push(UI.msg(ctl, 'The gold arrow is $z_1 + z_2$, drawn tip to tail. The upper graph plots $|z_1+z_2|^2$ against the angle $\\Delta\\phi$ between the arrows.').el);
        groups.interference.push(UI.msg(ctl, 'Two sources $d$ apart on the left; a screen $L = 30$ cm away on the right. The curve beside the screen is the intensity, and the inset adds the two arrows that arrive at the probe.').el);
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 're', label: 'Re $z$' }, { key: 'im', label: 'Im $z$' }, { key: 'abs', label: '$|z|$' }, { key: 'arg', label: 'arg $z$' },
        { key: 'sabs', label: '$|z_1 + z_2|$' }, { key: 'sabs2', label: '$|z_1 + z_2|^2$' }, { key: 'dphi', label: '$\\Delta\\phi$' }, { key: 'avg', label: '$A_1^2 + A_2^2$' },
        { key: 'dr', label: 'path diff. $\\Delta r/\\lambda$' }, { key: 'pd', label: 'phase diff.' }, { key: 'rel', label: '$I/I_{max}$ at probe' }, { key: 'sp', label: 'spacing $\\lambda L/d$' }]);
      const rgroups = { single: ['re', 'im', 'abs', 'arg'], sum: ['sabs', 'sabs2', 'dphi', 'avg'], interference: ['dr', 'pd', 'rel', 'sp'] };
      function sync() {
        if (!env.stage) modeView(groups, st.mode);
        Object.keys(ro.els).forEach(k => { ro.els[k].parentElement.style.display = rgroups[st.mode].indexOf(k) >= 0 ? '' : 'none'; });
      }
      sync();

      // ---------- drawing ----------
      function draw() {
        stageFit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12;
        if (st.mode === 'single') drawSingle(ctx, w, h, c, fs);
        else if (st.mode === 'sum') drawSum(ctx, w, h, c, fs);
        else drawTwo(ctx, w, h, c, fs, mode);
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
      }
      function drawSingle(ctx, w, h, c, fs) {
        const pad = fs * 1.6, R = 1.65;
        const S = Math.min(h - 2 * pad, w * 0.44);
        const F = P.frame(w - pad - S, (h - S) / 2, S, S, [-R, R], [-R, R]);
        const T = P.frame(pad * 1.6, F.y, F.x - pad * 3.2, S, [st.t - 10, st.t], [-R, R]);
        // trace panel: horizontal gridlines only
        P.grid(ctx, T, c, { font: fs, yticks: [-1, 0, 1], xticks: false });
        const n = 300, ts = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
        for (let i = 0; i < n; i++) { const tt = st.t - 10 + 10 * i / (n - 1); ts[i] = tt; const a = st.w1 * tt + st.p1; re[i] = st.A1 * Math.cos(a); im[i] = st.A1 * Math.sin(a); }
        P.path(ctx, T, ts, re, { color: c.purple, width: env.stage ? 2.5 : 2 });
        P.path(ctx, T, ts, im, { color: c.teal, width: env.stage ? 3 : 2.5 });
        P.text(ctx, 'time →', T.x + T.w, T.y + T.h + fs + 6, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        // plane
        planeAxes(ctx, F, c, fs);
        const a = st.w1 * st.t + st.p1, zx = st.A1 * Math.cos(a), zy = st.A1 * Math.sin(a);
        ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.moveTo(F.X(zx), F.Y(zy)); ctx.lineTo(F.X(zx), F.Y(0)); ctx.moveTo(F.X(zx), F.Y(zy)); ctx.lineTo(F.X(0), F.Y(zy)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(zy)); ctx.lineTo(T.x + T.w, T.Y(zy)); ctx.stroke(); ctx.restore();
        // angle arc
        const ar = (F.X(1) - F.X(0)) * 0.28, am = ((a % TAU) + TAU) % TAU;
        ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), ar, 0, -am, true); ctx.stroke(); ctx.restore();
        P.text(ctx, 'θ', F.X(0) + ar * 1.25 * Math.cos(am / 2), F.Y(0) - ar * 1.25 * Math.sin(am / 2) + fs * 0.35, { font: lab(fs + 1), color: c.gold, align: 'center' });
        if (st.A1 > 0.02) P.arrow(ctx, F.X(0), F.Y(0), F.X(zx), F.Y(zy), { color: c.fg, width: env.stage ? 3.5 : 2.5 });
        P.dot(ctx, F.X(zx), F.Y(0), { r: env.stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        P.dot(ctx, F.X(0), F.Y(zy), { r: env.stage ? 6 : 4.5, color: c.teal, ring: c.bg });
        P.dot(ctx, T.x + T.w, T.Y(zy), { r: env.stage ? 6 : 4.5, color: c.teal, ring: c.bg });
        P.dot(ctx, T.x + T.w, T.Y(zx), { r: env.stage ? 5 : 4, color: c.purple, ring: c.bg });
        P.text(ctx, 'Im z', T.x + 4, T.Y(im[0]) - 8, { font: lab(fs), color: c.teal });
        P.text(ctx, 'Re z', T.x + 4, T.Y(re[0]) + fs + 6, { font: lab(fs), color: c.purple });
        P.text(ctx, 'z = A₁ exp[i(ω₁t + φ₁)]', F.x + F.w, F.y + F.h + fs + 4, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        ro.set('re', U.fmt(zx, 3)); ro.set('im', U.fmt(zy, 3)); ro.set('abs', U.fmt(st.A1, 3));
        let ang = Math.atan2(zy, zx); ro.set('arg', (ang / PI).toFixed(3) + 'π');
      }
      function drawSum(ctx, w, h, c, fs) {
        const pad = fs * 1.6, A1 = st.A1, A2 = st.A2, R = Math.max(1.2, (A1 + A2) * 1.08);
        const S = Math.min(h - 2 * pad, w * 0.44);
        const F = P.frame(w - pad - S, (h - S) / 2, S, S, [-R, R], [-R, R]);
        const lw = F.x - pad * 3.4, top = pad * 0.9, mid = h * 0.52;
        const G = P.frame(pad * 2.2, top + fs, lw, mid - top - fs * 2.6, [0, TAU], [0, Math.max(0.5, (A1 + A2) * (A1 + A2) * 1.12)]);
        const T = P.frame(pad * 2.2, mid + fs * 2.9, lw, h - mid - fs * 2.9 - pad * 1.5, [st.t - 12, st.t], [-R, R]);
        const a1 = st.w1 * st.t + st.p1, a2 = st.w2 * st.t + st.p2;
        let dphi = ((a2 - a1) % TAU + TAU) % TAU;
        // intensity against phase difference
        P.grid(ctx, G, c, { font: fs, xticks: P.piTicks(0, TAU, 2), fmtX: P.fmtPi(2), ny: 3 });
        P.fn(ctx, G, x => A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(x), { color: c.purple, width: env.stage ? 3 : 2.5 });
        P.vline(ctx, G, dphi, { color: c.gold, width: 1.5 });
        const Inow = A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(dphi);
        P.dot(ctx, G.X(dphi), G.Y(Inow), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
        P.text(ctx, '|z₁ + z₂|² against the angle Δφ between the arrows', G.x, G.y - 8, { font: lab(fs), color: c.fg2 });
        // time traces of the real parts
        P.grid(ctx, T, c, { font: fs, yticks: [0], xticks: false, ylabels: false });
        const n = 360, ts = new Float64Array(n), r1 = new Float64Array(n), r2 = new Float64Array(n), rs = new Float64Array(n);
        for (let i = 0; i < n; i++) { const tt = st.t - 12 + 12 * i / (n - 1); ts[i] = tt; r1[i] = A1 * Math.cos(st.w1 * tt + st.p1); r2[i] = A2 * Math.cos(st.w2 * tt + st.p2); rs[i] = r1[i] + r2[i]; }
        P.path(ctx, T, ts, r1, { color: c.purple, width: 1.5, alpha: 0.8 });
        P.path(ctx, T, ts, r2, { color: c.teal, width: 1.5, alpha: 0.8 });
        P.path(ctx, T, ts, rs, { color: c.gold, width: env.stage ? 3 : 2.5 });
        P.text(ctx, 'real parts over time: Re z₁, Re z₂, and their sum', T.x, T.y - 6, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'time →', T.x + T.w, T.y + T.h + fs + 4, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        // plane with tip-to-tail sum
        planeAxes(ctx, F, c, fs);
        const z1 = [A1 * Math.cos(a1), A1 * Math.sin(a1)], z2 = [A2 * Math.cos(a2), A2 * Math.sin(a2)], zs = [z1[0] + z2[0], z1[1] + z2[1]];
        ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = c.teal; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(0)); ctx.lineTo(F.X(z2[0]), F.Y(z2[1])); ctx.stroke(); ctx.restore();
        const wA = env.stage ? 3.5 : 2.5;
        if (Math.hypot(zs[0], zs[1]) > 0.03) P.arrow(ctx, F.X(0), F.Y(0), F.X(zs[0]), F.Y(zs[1]), { color: c.gold, width: wA + 2.5, head: (wA + 2.5) * 3.4 });
        if (A1 > 0.02) P.arrow(ctx, F.X(0), F.Y(0), F.X(z1[0]), F.Y(z1[1]), { color: c.purple, width: wA });
        if (A2 > 0.02) P.arrow(ctx, F.X(z1[0]), F.Y(z1[1]), F.X(zs[0]), F.Y(zs[1]), { color: c.teal, width: wA });
        P.text(ctx, 'z₁', F.X(z1[0] / 2) + 8, F.Y(z1[1] / 2) - 8, { font: lab(fs + 1), color: c.purple });
        P.text(ctx, 'z₂', F.X(z1[0] + z2[0] / 2) + 8, F.Y(z1[1] + z2[1] / 2) - 8, { font: lab(fs + 1), color: c.teal });
        ro.set('sabs', U.fmt(Math.hypot(zs[0], zs[1]), 3)); ro.set('sabs2', U.fmt(Inow, 3)); ro.set('dphi', (dphi / PI).toFixed(3) + 'π'); ro.set('avg', U.fmt(A1 * A1 + A2 * A2, 3));
      }
      function drawTwo(ctx, w, h, c, fs, mode) {
        const pad = fs * 1.5;
        let FH = h - 2 * pad - fs * 1.2, FW = FH * L / (2 * Y);
        if (FW > w * 0.56) { FW = w * 0.56; FH = FW * 2 * Y / L; }
        const F = P.frame(pad, pad + fs * 0.4, FW, FH, [0, L], [-Y, Y]);
        const gw = Math.min(w * 0.2, FH * 0.55);
        const G = P.frame(F.x + F.w, F.y, gw, F.h, [0, 1.08], [-Y, Y]);
        const res = env.stage ? 2.4 : 2.2;
        const nx = Math.max(60, Math.round(FW / res)), ny = Math.max(60, Math.round(FH / res));
        buildField(nx, ny); paintField(c, mode);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, F.x, F.y, F.w, F.h); ctx.restore();
        // sources and screen
        const sy1 = F.Y(st.d / 2), sy2 = F.Y(-st.d / 2);
        P.dot(ctx, F.X(0) + 3, sy1, { r: env.stage ? 7 : 5, color: c.fg, ring: c.bg });
        P.dot(ctx, F.X(0) + 3, sy2, { r: env.stage ? 7 : 5, color: c.fg, ring: c.bg, alpha: 0.35 + 0.65 * st.ratio });
        P.text(ctx, 'S₁', F.X(0) + 12, sy1 - 8, { font: lab(fs), color: c.fg });
        P.text(ctx, 'S₂', F.X(0) + 12, sy2 + fs + 4, { font: lab(fs), color: c.fg });
        ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = env.stage ? 3 : 2; ctx.beginPath(); ctx.moveTo(G.x + 1, G.y); ctx.lineTo(G.x + 1, G.y + G.h); ctx.stroke(); ctx.restore();
        // intensity on the screen, drawn sideways
        const f = fld, xs = new Float64Array(f.ys.length);
        for (let q = 0; q < xs.length; q++) xs[q] = f.I[q] / f.Imax;
        ctx.save(); ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(f.ys[0]));
        for (let q = 0; q < xs.length; q++) ctx.lineTo(G.X(xs[q]), G.Y(f.ys[q]));
        ctx.lineTo(G.X(0), G.Y(f.ys[f.ys.length - 1])); ctx.closePath(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.18; ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); for (let q = 0; q < xs.length; q++) { const X = G.X(xs[q]), Yp = G.Y(f.ys[q]); q ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); }
        ctx.strokeStyle = c.purple; ctx.lineWidth = env.stage ? 3 : 2.5; ctx.stroke(); ctx.restore();
        P.text(ctx, 'screen', G.x + 6, G.y + G.h + fs + 2, { font: mono(fs - 1), color: c.fg3 });
        P.text(ctx, 'intensity', G.x + G.w, G.y - 6, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        // probe
        if (st.sweep) st.probe = 13 * Math.sin(TAU * st.t / 26);
        const pr = atScreen(st.probe), py = F.Y(st.probe);
        ctx.save(); ctx.lineWidth = env.stage ? 2 : 1.5; ctx.globalAlpha = 0.95;
        ctx.strokeStyle = c.sky; ctx.beginPath(); ctx.moveTo(F.X(0), sy1); ctx.lineTo(G.x, py); ctx.stroke();
        ctx.strokeStyle = c.coral; ctx.beginPath(); ctx.moveTo(F.X(0), sy2); ctx.lineTo(G.x, py); ctx.stroke(); ctx.restore();
        P.dot(ctx, G.x + 1, py, { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg });
        P.dot(ctx, G.X(pr.I / f.Imax), py, { r: env.stage ? 6 : 4.5, color: c.gold, ring: c.bg });
        // inset: the two arrows at the probe
        const ix = G.x + G.w + pad * 1.2, iw = w - ix - pad * 0.6;
        const side = Math.min(iw, F.h * 0.62);
        if (side > 70) {
          const amax = (st.A1 * (1 + Math.max(st.ratio, 0.01))) * amp(L) * 1.12;
          const K = P.frame(ix, F.y + fs * 2.2, side, side, [-amax, amax], [-amax, amax]);
          planeAxes(ctx, K, c, fs - 1, { circle: false });
          const rot = pr.base - st.omega * st.t;
          const z1 = [pr.a1 * Math.cos(rot), pr.a1 * Math.sin(rot)], z2 = [pr.a2 * Math.cos(rot + pr.dphi), pr.a2 * Math.sin(rot + pr.dphi)];
          const zs = [z1[0] + z2[0], z1[1] + z2[1]], wA = env.stage ? 3.5 : 2.5;
          if (Math.hypot(zs[0], zs[1]) > amax * 0.04) P.arrow(ctx, K.X(0), K.Y(0), K.X(zs[0]), K.Y(zs[1]), { color: c.gold, width: wA + 3, head: (wA + 3) * 3.4 });
          P.arrow(ctx, K.X(0), K.Y(0), K.X(z1[0]), K.Y(z1[1]), { color: c.sky, width: wA - 0.5 });
          if (pr.a2 > 0.01) P.arrow(ctx, K.X(z1[0]), K.Y(z1[1]), K.X(zs[0]), K.Y(zs[1]), { color: c.coral, width: wA - 0.5 });
          P.text(ctx, 'arrows arriving at the probe', K.x, K.y - fs * 0.9, { font: lab(fs), color: c.fg2 });
          const dl = pr.dr / st.lam;
          P.text(ctx, 'Δr = ' + dl.toFixed(2) + ' λ', K.x, K.y + K.h + fs * 1.6, { font: mono(fs + 1), color: c.fg });
          const near = Math.abs(dl - Math.round(dl)), half = Math.abs(dl - (Math.floor(dl) + 0.5));
          const inPhase = Math.abs(Math.sin(st.sp / 2)) < 0.02;
          const long = iw > fs * 22;
          const msg = inPhase && st.ratio > 0.2 ? (near < 0.06 ? (long ? 'whole number of wavelengths: bright' : 'bright fringe') : half < 0.06 ? (long ? 'odd number of half wavelengths: dark' : 'dark fringe') : '') : '';
          if (msg) P.text(ctx, msg, K.x, K.y + K.h + fs * 3.2, { font: lab(fs), color: c.gold });
        }
        const dl = pr.dr / st.lam, pd = ((pr.dphi % TAU) + TAU) % TAU;
        ro.set('dr', dl.toFixed(3)); ro.set('pd', (pd / PI).toFixed(3) + 'π'); ro.set('rel', U.fmt(pr.I / f.Imax, 3)); ro.set('sp', U.fmt(st.lam * L / st.d, 2) + ' cm');
      }

      if (!env.stage) env.loop(dt => { if (st.playing) st.t += dt * st.speed; draw(); });
      return {
        frame(s) { st.t = s.T * st.speed; draw(); },
        set(p) {
          const map = { A1: 'A1', A2: 'A2', phi1: 'p1', phi2: 'p2', w1: 'w1', w2: 'w2', lambda: 'lam', d: 'd', phase: 'sp', ratio: 'ratio', probe: 'probe', field: 'field', sweep: 'sweep', speed: 'speed' };
          Object.keys(map).forEach(k => { if (p[k] !== undefined) st[map[k]] = p[k]; });
          if (p.mode) { st.mode = p.mode; sync(); }
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // sampler
  // cfg: { density: 'gauss'|'exp'|'uniform'|'bimodal'|'box', n (box state), bins, rate (per second, stream),
  //        stream (page autoplay), seed, rate0, growth, maxN (stage schedule) }
  // set({ density, n, bins, reset, restart: cueIndex })
  // ======================================================================
  const gpdf = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (Math.sqrt(TAU) * s);
  const DENS = {
    gauss: { label: 'Gaussian', range: [-4, 4], pdf: x => gpdf(x, 0, 1), mean: () => 0, sd: () => 1, draw: r => N.randn(r), formula: 'ρ(x) = e^(−x²/2) / √(2π)' },
    exp: { label: 'Exponential', range: [-0.3, 6], pdf: x => (x < 0 ? 0 : Math.exp(-x)), mean: () => 1, sd: () => 1, draw: r => -Math.log(1 - r()), formula: 'ρ(x) = e^(−x),  x ≥ 0' },
    uniform: { label: 'Uniform', range: [-0.25, 1.25], pdf: x => (x >= 0 && x <= 1 ? 1 : 0), mean: () => 0.5, sd: () => Math.sqrt(1 / 12), draw: r => r(), formula: 'ρ(x) = 1,  0 ≤ x ≤ 1' },
    bimodal: { label: 'Two peaks', range: [-4, 4], pdf: x => 0.5 * (gpdf(x, -1.5, 0.6) + gpdf(x, 1.5, 0.6)), mean: () => 0, sd: () => Math.sqrt(0.36 + 2.25), draw: r => (r() < 0.5 ? -1.5 : 1.5) + 0.6 * N.randn(r), formula: 'two Gaussians at ±1.5, each σ = 0.6' },
    box: {
      label: 'Box state', range: [-0.08, 1.08], pdf: (x, n) => (x >= 0 && x <= 1 ? 2 * Math.pow(Math.sin(n * PI * x), 2) : 0), mean: () => 0.5,
      sd: n => Math.sqrt(1 / 12 - 1 / (2 * n * n * PI * PI)),
      draw: (r, n) => { const u = r(); let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (m - Math.sin(2 * n * PI * m) / (2 * n * PI) < u) lo = m; else hi = m; } return 0.5 * (lo + hi); },
      formula: 'ρ(x) = |ψₙ(x)|² = 2 sin²(nπx),  box of width 1'
    }
  };
  QM.samplerDensities = DENS;

  QM.sim('sampler', {
    title: 'Sampling a probability density',
    tag: 'CONTINUOUS PROBABILITY',
    mount(env, cfg) {
      const st = { dens: cfg.density || 'gauss', n: def(cfg.n, 1), bins: def(cfg.bins, 40), stream: cfg.stream !== undefined ? !!cfg.stream : true, rate: def(cfg.rate, 4), t: 0, acc: 0, T0: 0 };
      const sched = { rate0: def(cfg.rate0, 1.2), growth: def(cfg.growth, 2.6), maxN: def(cfg.maxN, 6000) };
      let seed = def(cfg.seed, env.stage ? 11 : (Math.random() * 1e9) >>> 0), rand = U.rng(seed);
      let xs = [], counts = null, sum = 0, sum2 = 0, nIn = 0, hist = [], recent = [];
      const D = () => DENS[st.dens] || DENS.gauss;
      let exact = null;
      function computeExact() {
        const d = D(), m = d.mean(st.n), s = d.sd(st.n);
        const pdf = x => d.pdf(x, st.n);
        const within = N.simpson(pdf, m - s, m + s, 2000);
        let pmax = 0; const r = d.range; for (let i = 0; i <= 600; i++) pmax = Math.max(pmax, pdf(r[0] + (r[1] - r[0]) * i / 600));
        exact = { mean: m, sd: s, within: within, pmax: pmax };
      }
      function clear() { xs = []; counts = new Float64Array(st.bins); sum = 0; sum2 = 0; nIn = 0; hist = []; recent = []; rand = U.rng(seed); }
      function rebin() { counts = new Float64Array(st.bins); const r = D().range, bw = (r[1] - r[0]) / st.bins; nIn = 0; xs.forEach(x => { const b = Math.floor((x - r[0]) / bw); if (b >= 0 && b < st.bins) counts[b]++; }); }
      function addOne(tBirth) {
        const d = D(), x = d.draw(rand, st.n);
        xs.push(x); sum += x; sum2 += x * x;
        const r = d.range, b = Math.floor((x - r[0]) / ((r[1] - r[0]) / st.bins));
        if (b >= 0 && b < st.bins) counts[b]++;
        const n = xs.length, m = sum / n;
        if (Math.abs(x - exact.mean) < exact.sd) nIn++;
        if (n <= 20 || n >= (hist.length ? hist[hist.length - 1][0] * 1.025 : 0)) hist.push([n, m, Math.sqrt(Math.max(0, sum2 / n - m * m))]);
        recent.push({ x: x, t: tBirth }); if (recent.length > 40) recent.shift();
      }
      function draws(k) { for (let i = 0; i < k; i++) addOne(st.t); }
      computeExact(); clear();

      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      let nSlider = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Density', options: Object.keys(DENS).map(k => [k, DENS[k].label]), value: st.dens, onChange: v => { st.dens = v; computeExact(); clear(); syncN(); } });
        nSlider = UI.slider(ctl, { label: 'Box state $n$', min: 1, max: 8, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; computeExact(); clear(); } });
        const row = UI.row(ctl);
        [1, 10, 100, 1000].forEach(k => UI.button(row, { label: k === 1 ? 'Draw 1' : '+' + k, kind: k === 1 ? 'primary' : '', onClick: () => draws(k) }));
        UI.toggle(ctl, { label: 'Keep drawing', value: st.stream, onChange: v => { st.stream = v; } });
        UI.slider(ctl, { label: 'Rate', min: 0, max: 3, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2) + ' per s', onInput: v => { st.rate = Math.pow(10, v); } });
        UI.slider(ctl, { label: 'Histogram bins', min: 10, max: 80, step: 1, value: st.bins, fmt: v => String(v), onInput: v => { st.bins = v; rebin(); } });
        UI.button(UI.row(ctl), { label: 'Clear', icon: 'reset', onClick: () => { seed = (Math.random() * 1e9) >>> 0; clear(); } });
        UI.msg(ctl, 'Bars show the histogram scaled as a density, $\\text{count}/(N\\,\\Delta x)$, so they can be compared with $\\rho(x)$ directly. The lower graph tracks the running mean and standard deviation.');
      }
      function syncN() { if (nSlider) nSlider.el.style.display = st.dens === 'box' ? '' : 'none'; }
      syncN();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'N', label: 'samples $N$' }, { key: 'm', label: 'sample mean' }, { key: 'mx', label: 'exact $\\langle x\\rangle$' },
        { key: 's', label: 'sample $\\sigma$' }, { key: 'sx', label: 'exact $\\sigma$' }, { key: 'w', label: 'within $\\pm\\sigma$' }, { key: 'wx', label: 'exact, within $\\pm\\sigma$' }]);

      // stage schedule: N(T) grows slowly, then quickly
      const Nof = T => (T <= 0 ? 0 : Math.min(sched.maxN, Math.floor(sched.rate0 * T + (Math.exp(T / sched.growth) - 1))));
      const birth = i => { let lo = 0, hi = 200; for (let k = 0; k < 50; k++) { const m = 0.5 * (lo + hi); if (Nof(m) >= i) hi = m; else lo = m; } return hi; };

      function draw() {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, d = D(), r = d.range;
        const padL = fs * 3.4, padR = fs * 1.4;
        const topH = h * 0.6;
        const F = P.frame(padL, fs * 2.2, w - padL - padR, topH - fs * 4.2, r, [0, exact.pmax * 1.3]);
        P.grid(ctx, F, c, { font: fs, ny: 4 });
        const n = xs.length, bw = (r[1] - r[0]) / st.bins;
        // histogram as a density
        if (n > 0) {
          ctx.save(); F.clip(ctx); ctx.fillStyle = c.sky; ctx.globalAlpha = 0.42;
          for (let b = 0; b < st.bins; b++) { if (!counts[b]) continue; const v = counts[b] / (n * bw), x0 = F.X(r[0] + b * bw), x1 = F.X(r[0] + (b + 1) * bw); ctx.fillRect(x0 + 0.5, F.Y(v), Math.max(1, x1 - x0 - 1), F.Y(0) - F.Y(v)); }
          ctx.restore();
        }
        P.fn(ctx, F, x => d.pdf(x, st.n), { color: c.purple, width: env.stage ? 3 : 2.5, n: 500 });
        // exact mean and sample mean
        P.vline(ctx, F, exact.mean, { color: c.fg3, width: 1.5 });
        if (n > 0) P.vline(ctx, F, sum / n, { color: c.gold, width: 2 });
        P.text(ctx, d.formula.replace('ψₙ', 'ψ' + sub(st.n)).replace('nπx', (st.n === 1 ? '' : st.n) + 'πx'), F.x + F.w, F.y - 8, { font: mono(fs - 1), color: c.fg2, align: 'right' });
        const nTxt = 'N = ' + n.toLocaleString('en-US');
        P.text(ctx, nTxt, F.x, F.y - 8, { font: mono(fs + 1), color: c.fg });
        if (n > 0) { ctx.save(); ctx.font = mono(fs + 1); const wN = ctx.measureText(nTxt).width; ctx.restore(); const mm = (sum / n).toFixed(3).replace(/^-0\.000$/, '0.000'); P.text(ctx, 'sample mean ' + mm, F.x + wN + fs * 1.5, F.y - 8, { font: mono(fs), color: c.gold }); }
        // newest samples: a falling dot, then a fading tick on the floor
        const now = st.t, busy = recent.filter(s => now - s.t < 0.6).length > 4;
        recent.forEach((s, i) => {
          const age = now - s.t; if (age < 0 || s.x < r[0] || s.x > r[1]) return;
          if (busy) { // a rug of the latest samples on the floor
            const a = Math.max(0, 1 - age / 1.5); if (a <= 0) return;
            ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = a; ctx.lineWidth = env.stage ? 2 : 1.5; ctx.beginPath(); ctx.moveTo(F.X(s.x), F.Y(0) - (env.stage ? 12 : 8)); ctx.lineTo(F.X(s.x), F.Y(0)); ctx.stroke(); ctx.restore();
            return;
          }
          const fall = U.clamp(age / 0.5, 0, 1), y = F.y + fs + (F.Y(0) - 7 - F.y - fs) * fall * fall;
          const a = fall < 1 ? 1 : Math.max(0, 1 - (age - 0.5) / 2);
          if (a <= 0) return;
          P.dot(ctx, F.X(s.x), y, { r: env.stage ? 7 : 4.5, color: c.gold, ring: c.bg, alpha: a });
        });
        // running mean and sigma vs N (log scale)
        const G = P.frame(padL, topH + fs * 0.6, w - padL - padR - fs * 6, h - topH - fs * 4.9, [0, Math.max(2, Math.ceil(Math.log10(Math.max(10, n))))], [Math.min(exact.mean, exact.sd) - 1.4 * exact.sd, Math.max(exact.mean, exact.sd) + 1.4 * exact.sd]);
        const xt = []; for (let k = 0; k <= G.xr[1]; k++) xt.push(k);
        P.grid(ctx, G, c, { font: fs, xticks: xt, fmtX: v => (v === 0 ? '1' : v === 1 ? '10' : '10' + sup(v)), ny: 3, zero: false, xlabel: 'number of samples N (log scale)' });
        // 1/sqrt(N) band around the exact mean
        const bandX = [], bandU = [], bandL = [];
        for (let i = 0; i <= 120; i++) { const lx = G.xr[1] * i / 120, NN = Math.pow(10, lx); bandX.push(lx); bandU.push(exact.mean + exact.sd / Math.sqrt(NN)); bandL.push(exact.mean - exact.sd / Math.sqrt(NN)); }
        ctx.save(); G.clip(ctx); ctx.beginPath(); bandX.forEach((x, i) => (i ? ctx.lineTo(G.X(x), G.Y(bandU[i])) : ctx.moveTo(G.X(x), G.Y(bandU[i])))); for (let i = bandX.length - 1; i >= 0; i--) ctx.lineTo(G.X(bandX[i]), G.Y(bandL[i])); ctx.closePath(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.12; ctx.fill(); ctx.restore();
        P.hline(ctx, G, exact.mean, { color: c.purple, width: 1, alpha: 0.7 });
        P.hline(ctx, G, exact.sd, { color: c.teal, width: 1, alpha: 0.7 });
        if (hist.length > 1) {
          const hx = hist.map(q => Math.log10(q[0])), hm = hist.map(q => q[1]), hs = hist.map(q => q[2]);
          P.path(ctx, G, hx, hm, { color: c.purple, width: env.stage ? 2.5 : 2 });
          P.path(ctx, G, hx.slice(1), hs.slice(1), { color: c.teal, width: env.stage ? 2.5 : 2 });
        }
        P.text(ctx, 'running mean', G.x + G.w + 8, G.Y(exact.mean) + fs * 0.35, { font: lab(fs), color: c.purple });
        P.text(ctx, 'running σ', G.x + G.w + 8, G.Y(exact.sd) + fs * 0.35 + (Math.abs(G.Y(exact.sd) - G.Y(exact.mean)) < fs * 1.2 ? fs * 1.2 : 0), { font: lab(fs), color: c.teal });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const m = n ? sum / n : NaN, sd = n > 1 ? Math.sqrt(Math.max(0, sum2 / n - m * m)) : NaN;
        ro.set('N', String(n)); ro.set('m', U.fmt(m, 3)); ro.set('mx', U.fmt(exact.mean, 3)); ro.set('s', U.fmt(sd, 3)); ro.set('sx', U.fmt(exact.sd, 3));
        ro.set('w', n ? U.fmt(nIn / n, 3) : '—'); ro.set('wx', U.fmt(exact.within, 3));
      }
      const sub = k => String(k).split('').map(ch => '₀₁₂₃₄₅₆₇₈₉'[+ch]).join('');
      const sup = k => String(k).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('');

      if (!env.stage) env.loop(dt => {
        st.t += dt;
        if (st.stream) { st.acc += dt * st.rate; const k = Math.min(2000, Math.floor(st.acc)); st.acc -= k; if (k) draws(k); }
        draw();
      });
      return {
        frame(s) {
          st.t = s.T;
          if (st.restartCue !== undefined) { st.T0 = s.cues[st.restartCue] || 0; st.restartCue = undefined; clear(); }
          const target = Nof(s.T - st.T0);
          if (target < xs.length) clear();
          while (xs.length < target) addOne(st.T0 + birth(xs.length + 1));
          draw();
        },
        set(p) {
          if (p.density) st.dens = p.density;
          if (p.n !== undefined) st.n = p.n;
          if (p.bins) st.bins = p.bins;
          if (p.density || p.n !== undefined) { computeExact(); clear(); }
          else if (p.bins) rebin();
          if (p.reset) clear();
          if (p.restart !== undefined) st.restartCue = p.restart;
        }
      };
    }
  });

  // ======================================================================
  // matrix2
  // cfg: { kind: 'symmetric'|'general', a, b, c, d (A = [[a, b], [c, d]]), probe (angle), spin, speed, showEig, showAxes }
  // set({ kind, a, b, c, d, probe, spin, showEig, showAxes })
  // ======================================================================
  function eig2(a, b, c, d) {
    const tr = a + d, det = a * d - b * c, disc = tr * tr / 4 - det;
    if (disc < -1e-12) return { complex: true, re: tr / 2, im: Math.sqrt(-disc), tr: tr, det: det };
    const s = Math.sqrt(Math.max(0, disc)), l1 = tr / 2 + s, l2 = tr / 2 - s;
    const vec = l => {
      let v;
      if (Math.abs(b) > 1e-9 || Math.abs(l - a) > 1e-9) v = [b, l - a];
      if (!v || Math.hypot(v[0], v[1]) < 1e-9) v = [l - d, c];
      if (Math.hypot(v[0], v[1]) < 1e-9) v = Math.abs(a - l) < 1e-9 ? [1, 0] : [0, 1];
      const m = Math.hypot(v[0], v[1]); return [v[0] / m, v[1] / m];
    };
    let v1 = vec(l1), v2 = vec(l2);
    const diag = Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9;
    if (diag) { v1 = a >= d ? [1, 0] : [0, 1]; v2 = a >= d ? [0, 1] : [1, 0]; }
    const defective = !diag && s < 1e-6 && Math.abs(v1[0] * v2[1] - v1[1] * v2[0]) < 1e-6;
    return { complex: false, l1: l1, l2: l2, v1: v1, v2: v2, tr: tr, det: det, defective: defective, repeated: s < 1e-6 };
  }
  QM.eig2 = eig2;

  QM.sim('matrix2', {
    title: 'A matrix acting on vectors',
    tag: 'EIGENVECTORS AND EIGENVALUES',
    mount(env, cfg) {
      const st = { kind: cfg.kind || 'symmetric', a: def(cfg.a, 1.6), b: def(cfg.b, 0.7), c: def(cfg.c, def(cfg.b, 0.7)), d: def(cfg.d, 0.6), ang: def(cfg.probe, 0.35), spin: cfg.spin !== false, speed: def(cfg.speed, 0.32), showEig: cfg.showEig !== false, showAxes: !!cfg.showAxes, R: null, t: 0 };
      if (st.kind === 'symmetric') st.c = st.b;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const sl = {};
      const PRE = {
        sym: ['symmetric', 1.6, 0.7, 0.7, 0.6], diag: ['symmetric', 1.8, 0, 0, 0.6], neg: ['symmetric', 1.2, 0.9, 0.9, -0.8],
        tilt: ['general', 1.5, 1.2, 0.2, 0.5], shear: ['general', 1, 1, 0, 1], rot: ['general', 0, -1, 1, 0], refl: ['symmetric', 0, 1, 1, 0]
      };
      if (!env.stage) {
        const ctl = env.controls;
        sl.kind = UI.seg(ctl, { label: 'Matrix', options: [['symmetric', 'Symmetric'], ['general', 'General']], value: st.kind, onChange: v => { st.kind = v; if (v === 'symmetric') { st.c = st.b; sl.c && sl.c.set(st.b, true); } syncC(); } });
        UI.select(ctl, { label: 'Start from', options: [['', 'Choose an example'], ['sym', 'Symmetric, positive'], ['diag', 'Diagonal'], ['neg', 'One negative eigenvalue'], ['refl', 'Reflection'], ['tilt', 'General: tilted eigenvectors'], ['shear', 'General: shear'], ['rot', 'General: rotation by 90°']], value: '', onChange: v => { const p = PRE[v]; if (!p) return; st.kind = p[0]; st.a = p[1]; st.b = p[2]; st.c = p[3]; st.d = p[4]; sl.kind.set(st.kind, true); ['a', 'b', 'c', 'd'].forEach(k => sl[k].set(st[k], true)); syncC(); } });
        sl.a = UI.slider(ctl, { label: 'Entry $A_{11}$', min: -2, max: 2, step: 0.05, value: st.a, onInput: v => { st.a = v; } });
        sl.b = UI.slider(ctl, { label: 'Entry $A_{12}$', min: -2, max: 2, step: 0.05, value: st.b, onInput: v => { st.b = v; if (st.kind === 'symmetric') { st.c = v; sl.c.set(v, true); } } });
        sl.c = UI.slider(ctl, { label: 'Entry $A_{21}$', min: -2, max: 2, step: 0.05, value: st.c, onInput: v => { st.c = v; } });
        sl.d = UI.slider(ctl, { label: 'Entry $A_{22}$', min: -2, max: 2, step: 0.05, value: st.d, onInput: v => { st.d = v; } });
        sl.p = UI.slider(ctl, { label: 'Probe direction', min: 0, max: TAU, step: 0.005, value: st.ang, fmt: v => (v * 180 / PI).toFixed(0) + '°', onInput: v => { st.ang = v; st.spin = false; sl.spin.set(false, true); } });
        sl.spin = UI.toggle(ctl, { label: 'Turn the probe automatically', value: st.spin, onChange: v => { st.spin = v; } });
        UI.toggle(ctl, { label: 'Show eigenvectors', value: st.showEig, onChange: v => { st.showEig = v; } });
        UI.toggle(ctl, { label: 'Show the ellipse axes', value: st.showAxes, onChange: v => { st.showAxes = v; } });
        UI.msg(ctl, 'Drag on the plot to aim the probe $v$. The gold arrow is $Av$; the purple curve is the image of the unit circle.');
      }
      function syncC() { if (sl.c) sl.c.el.style.display = st.kind === 'symmetric' ? 'none' : ''; }
      syncC();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'l1', label: '$\\lambda_1$' }, { key: 'l2', label: '$\\lambda_2$' }, { key: 'ang', label: 'eigenvector angle' }, { key: 'det', label: '$\\det A$' }, { key: 'tr', label: 'trace $A$' }, { key: 'pv', label: 'angle from $v$ to $Av$' }]);
      let lastF = null;
      if (!env.stage) {
        let drag = false;
        const aim = e => { if (!lastF) return; const r = cv.canvas.getBoundingClientRect(); const x = lastF.iX(e.clientX - r.left), y = lastF.iY(e.clientY - r.top); if (Math.hypot(x, y) > 1e-3) { st.ang = ((Math.atan2(y, x) % TAU) + TAU) % TAU; sl.p.set(st.ang, true); } };
        cv.canvas.addEventListener('pointerdown', e => { if (!lastF) return; const r = cv.canvas.getBoundingClientRect(); if (!lastF.inside(e.clientX - r.left, e.clientY - r.top)) return; drag = true; st.spin = false; sl.spin.set(false, true); cv.canvas.setPointerCapture(e.pointerId); aim(e); });
        cv.canvas.addEventListener('pointermove', e => { if (drag) aim(e); });
        cv.canvas.addEventListener('pointerup', () => { drag = false; });
      }
      function draw() {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12;
        const A = [[st.a, st.b], [st.kind === 'symmetric' ? st.b : st.c, st.d]];
        const e = eig2(A[0][0], A[0][1], A[1][0], A[1][1]);
        // singular values for the ellipse and the view range
        const ata = [[A[0][0] * A[0][0] + A[1][0] * A[1][0], A[0][0] * A[0][1] + A[1][0] * A[1][1]], [0, A[0][1] * A[0][1] + A[1][1] * A[1][1]]]; ata[1][0] = ata[0][1];
        const sv = N.eigSym(ata), smax = Math.sqrt(Math.max(0, sv.values[1])), smin = Math.sqrt(Math.max(0, sv.values[0]));
        const want = Math.max(1.35, smax * 1.12);
        st.R = env.stage || st.R === null ? want : st.R + (want - st.R) * 0.12;
        const R = st.R, pad = fs * 1.4;
        const S = Math.min(h - 2 * pad, w * 0.58);
        const F = P.frame(pad + fs, (h - S) / 2, S, S, [-R, R], [-R, R]);
        lastF = F;
        planeAxes(ctx, F, c, fs, { circle: false, labels: ['x₁', 'x₂'] });
        ctx.save(); F.clip(ctx);
        // unit circle and its image
        ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), F.X(1) - F.X(0), 0, TAU); ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) { const t = TAU * i / 240, x = A[0][0] * Math.cos(t) + A[0][1] * Math.sin(t), y = A[1][0] * Math.cos(t) + A[1][1] * Math.sin(t); i ? ctx.lineTo(F.X(x), F.Y(y)) : ctx.moveTo(F.X(x), F.Y(y)); }
        ctx.closePath(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.08; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c.purple; ctx.lineWidth = env.stage ? 3 : 2.5; ctx.stroke();
        // ellipse axes (left singular vectors scaled by singular values)
        if (st.showAxes) {
          sv.vectors.forEach((v, i) => { const s = Math.sqrt(Math.max(0, sv.values[i])); const ux = A[0][0] * v[0] + A[0][1] * v[1], uy = A[1][0] * v[0] + A[1][1] * v[1]; ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(F.X(-ux), F.Y(-uy)); ctx.lineTo(F.X(ux), F.Y(uy)); ctx.stroke(); });
        }
        // eigenvector lines
        if (st.showEig && !e.complex) {
          [[e.v1, e.l1, c.teal, 'λ₁'], [e.v2, e.l2, c.coral, 'λ₂']].forEach(([v, l, col, nm], i) => {
            if (i === 1 && e.defective) return;
            ctx.strokeStyle = col; ctx.lineWidth = env.stage ? 2.5 : 2; ctx.globalAlpha = 0.9;
            ctx.beginPath(); ctx.moveTo(F.X(-v[0] * R * 1.5), F.Y(-v[1] * R * 1.5)); ctx.lineTo(F.X(v[0] * R * 1.5), F.Y(v[1] * R * 1.5)); ctx.stroke(); ctx.globalAlpha = 1;
            P.dot(ctx, F.X(v[0] * l), F.Y(v[1] * l), { r: env.stage ? 6 : 4.5, color: col, ring: c.bg });
            P.dot(ctx, F.X(-v[0] * l), F.Y(-v[1] * l), { r: env.stage ? 6 : 4.5, color: col, ring: c.bg });
          });
        }
        ctx.restore();
        // probe and its image
        const v = [Math.cos(st.ang), Math.sin(st.ang)], Av = [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
        const cross = v[0] * Av[1] - v[1] * Av[0], dot = v[0] * Av[0] + v[1] * Av[1], nAv = Math.hypot(Av[0], Av[1]);
        let turn = Math.atan2(cross, dot) * 180 / PI;
        const aligned = nAv > 1e-3 && Math.abs(cross) / nAv < 0.035;
        const wA = env.stage ? 3.5 : 2.5;
        P.arrow(ctx, F.X(0), F.Y(0), F.X(v[0]), F.Y(v[1]), { color: c.fg, width: wA });
        if (nAv > 0.02) P.arrow(ctx, F.X(0), F.Y(0), F.X(Av[0]), F.Y(Av[1]), { color: c.gold, width: wA + 0.5 });
        if (aligned) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(F.X(Av[0]), F.Y(Av[1]), env.stage ? 14 : 10, 0, TAU); ctx.stroke(); ctx.restore(); }
        P.text(ctx, 'v', F.X(v[0] * 1.08) + 4, F.Y(v[1] * 1.08) + 4, { font: lab(fs + 2), color: c.fg });
        P.text(ctx, 'Av', F.X(Av[0]) + 8, F.Y(Av[1]) - 8, { font: lab(fs + 2), color: c.gold });
        // info panel
        const ix = F.x + F.w + pad * 1.6, iw = w - ix - pad;
        let y = F.y + fs * 1.4;
        const line = (s, col, f) => { P.text(ctx, s, ix, y, { font: f || mono(fs + 1), color: col || c.fg }); y += fs * 1.75; };
        if (iw > fs * 9) {
          P.text(ctx, 'A =', ix, y + fs * 1.4, { font: mono(fs + 3), color: c.fg });
          const bx = ix + fs * 3.2, bw = fs * 8.6, bh = fs * 3.6;
          ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.5; ctx.beginPath();
          ctx.moveTo(bx + 6, y - fs * 0.6); ctx.lineTo(bx, y - fs * 0.6); ctx.lineTo(bx, y - fs * 0.6 + bh); ctx.lineTo(bx + 6, y - fs * 0.6 + bh);
          ctx.moveTo(bx + bw - 6, y - fs * 0.6); ctx.lineTo(bx + bw, y - fs * 0.6); ctx.lineTo(bx + bw, y - fs * 0.6 + bh); ctx.lineTo(bx + bw - 6, y - fs * 0.6 + bh); ctx.stroke(); ctx.restore();
          const f2 = v_ => (v_ < 0 ? '−' : ' ') + Math.abs(v_).toFixed(2);
          P.text(ctx, f2(A[0][0]) + '  ' + f2(A[0][1]), bx + fs * 0.5, y + fs * 0.6, { font: mono(fs + 1), color: c.fg });
          P.text(ctx, f2(A[1][0]) + '  ' + f2(A[1][1]), bx + fs * 0.5, y + fs * 2.3, { font: mono(fs + 1), color: c.fg });
          y += bh + fs * 1.6;
          line(st.kind === 'symmetric' ? 'symmetric: A₁₂ = A₂₁' : 'general matrix', c.fg3, mono(fs - 1));
          if (e.complex) {
            line('λ = ' + e.re.toFixed(2) + ' ± ' + e.im.toFixed(2) + 'i', c.coral);
            line('complex eigenvalues:', c.fg2, lab(fs));
            line('no real vector keeps its direction', c.fg2, lab(fs));
          } else {
            line('λ₁ = ' + e.l1.toFixed(3), c.teal);
            line('λ₂ = ' + e.l2.toFixed(3), c.coral);
            const ang = Math.acos(Math.min(1, Math.abs(e.v1[0] * e.v2[0] + e.v1[1] * e.v2[1]))) * 180 / PI;
            const scalar = Math.abs(A[0][1]) < 1e-9 && Math.abs(A[1][0]) < 1e-9 && Math.abs(A[0][0] - A[1][1]) < 1e-9;
            if (scalar) line('every direction is an eigenvector', c.fg2, lab(fs));
            else if (e.defective) line('only one eigenvector direction', c.fg2, lab(fs));
            else line('eigenvectors ' + ang.toFixed(1) + '° apart', c.fg2, lab(fs));
          }
          y += fs * 0.4;
          line(aligned ? 'Av is parallel to v: an eigenvector' : 'Av turned ' + Math.abs(turn).toFixed(0) + '° from v', aligned ? c.gold : c.fg3, lab(fs));
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        if (e.complex) { ro.set('l1', e.re.toFixed(3) + ' + ' + e.im.toFixed(3) + 'i'); ro.set('l2', e.re.toFixed(3) + ' − ' + e.im.toFixed(3) + 'i'); ro.set('ang', '—'); }
        else { ro.set('l1', U.fmt(e.l1, 3)); ro.set('l2', U.fmt(e.l2, 3)); ro.set('ang', e.defective ? 'one direction' : (Math.acos(Math.min(1, Math.abs(e.v1[0] * e.v2[0] + e.v1[1] * e.v2[1]))) * 180 / PI).toFixed(1) + '°'); }
        ro.set('det', U.fmt(e.det, 3)); ro.set('tr', U.fmt(e.tr, 3)); ro.set('pv', nAv > 1e-3 ? turn.toFixed(1) + '°' : '—');
      }
      if (!env.stage) env.loop(dt => { if (st.spin) { st.ang = (st.ang + dt * st.speed) % TAU; if (sl.p) sl.p.set(st.ang, true); } draw(); });
      return {
        frame(s) { st.t = s.T; if (st.spin) st.ang = (st.ang0 === undefined ? (st.ang0 = st.ang) : st.ang0) + s.T * st.speed; draw(); },
        set(p) {
          ['a', 'b', 'c', 'd'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.kind) st.kind = p.kind;
          if (st.kind === 'symmetric' && p.b !== undefined && p.c === undefined) st.c = p.b;
          if (p.probe !== undefined) { st.ang = p.probe; st.ang0 = undefined; }
          if (p.spin !== undefined) st.spin = p.spin;
          if (p.speed !== undefined) st.speed = p.speed;
          if (p.showEig !== undefined) st.showEig = p.showEig;
          if (p.showAxes !== undefined) st.showAxes = p.showAxes;
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
