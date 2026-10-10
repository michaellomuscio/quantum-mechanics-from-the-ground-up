/* Unit 1 simulations.
   doubleSlit  single electrons arrive one at a time and build the two-slit pattern; slit separation, wavelength,
               slit width, one or both slits open, a which-path detector (with adjustable sharpness), the theory
               curve, and the no-interference sum P1 + P2. Runs in Explore and on the lecture stage, where the
               arrivals are a pure function of the lecture clock. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const def = (v, d) => (v === undefined ? d : v);
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const HC = 1239.84, MEC2 = 510999; // eV·nm, eV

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
  const sinc = x => (Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x);

  // ======================================================================
  // doubleSlit
  // cfg: { d (μm), lambda (pm), a (slit width, μm), open: 'both'|'top'|'bottom', detector, sharpness (0..1),
  //        theory, compare (draw P1 + P2), rate (per s), autoplay, screen (half-height, mm), seed;
  //        stage schedule: rate0, growth, maxN, idle (emit nothing until a restart cue) }
  // set({ d, lambda, a, open, detector, sharpness, theory, compare, rate, clear, restart: cueIndex, play })
  // Geometry: slits to screen L = 1 m. Far-field amplitudes with exact slit offsets; the two paths
  // interfere with weight γ = √(1 − D²), where D is how well the detector distinguishes them.
  // ======================================================================
  QM.sim('doubleSlit', {
    title: 'Electrons through two slits',
    tag: 'SINGLE-PARTICLE INTERFERENCE',
    mount(env, cfg) {
      const Lm = 1.0, FLIGHT = 0.9, BINS = 96;
      const st = {
        d: def(cfg.d, 0.4), lam: def(cfg.lambda, 50), a: def(cfg.a, 0.08), open: cfg.open || 'both', det: !!cfg.detector, sharp: def(cfg.sharpness, 1),
        theory: !!cfg.theory, compare: !!cfg.compare, rate: def(cfg.rate, 2), playing: cfg.autoplay !== false, Y: def(cfg.screen, 0.8),
        t: 0, acc: 0, T0: 0, idle: !!cfg.idle
      };
      const sched = { rate0: def(cfg.rate0, 1), growth: def(cfg.growth, 3), maxN: def(cfg.maxN, 6000) };
      let seed = def(cfg.seed, env.stage ? 7 : (Math.random() * 1e9) >>> 0);
      let rand = U.rng(seed);
      const both = () => st.open !== 'top' && st.open !== 'bottom';
      // ---------- physics ----------
      let model = null;
      function build() {
        const n = 1201, ys = new Float64Array(n), I = new Float64Array(n), Icl = new Float64Array(n), s1 = new Float64Array(n), s2 = new Float64Array(n);
        const lam = st.lam * 1e-12, d = st.d * 1e-6, a = st.a * 1e-6, k = TAU / lam;
        const w1 = st.open === 'bottom' ? 0 : 1, w2 = st.open === 'top' ? 0 : 1;
        const D = st.det && both() ? U.clamp(st.sharp, 0, 1) : 0, gam = Math.sqrt(1 - D * D);
        for (let i = 0; i < n; i++) {
          const y = -st.Y + 2 * st.Y * i / (n - 1), ym = y * 1e-3;
          const r1 = Math.hypot(Lm, ym - d / 2), r2 = Math.hypot(Lm, ym + d / 2);
          const a1 = sinc(PI * a * (ym - d / 2) / (lam * r1)), a2 = sinc(PI * a * (ym + d / 2) / (lam * r2));
          const delta = k * (2 * ym * d) / (r1 + r2);
          ys[i] = y; s1[i] = w1 * a1 * a1; s2[i] = w2 * a2 * a2;
          Icl[i] = s1[i] + s2[i];
          I[i] = Math.max(0, Icl[i] + 2 * gam * w1 * w2 * a1 * a2 * Math.cos(delta));
        }
        const cdf = new Float64Array(n), integ = arr => { let s = 0; for (let i = 1; i < n; i++) s += 0.5 * (arr[i] + arr[i - 1]) * (ys[i] - ys[i - 1]); return s || 1; };
        let tot = 0;
        for (let i = 1; i < n; i++) { tot += 0.5 * (I[i] + I[i - 1]); cdf[i] = tot; }
        for (let i = 0; i < n; i++) cdf[i] /= tot || 1;
        let Imax = 0; for (let i = 0; i < n; i++) Imax = Math.max(Imax, I[i], Icl[i]);
        model = { ys: ys, I: I, Icl: Icl, s1: s1, s2: s2, cdf: cdf, Imax: Imax, gam: gam, D: D, totI: integ(I), totCl: integ(Icl), colored: st.det && both() && D > 0.999 };
      }
      function sampleY(u) {
        const c = model.cdf; let lo = 0, hi = c.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < u) lo = m; else hi = m; }
        const f = c[hi] > c[lo] ? (u - c[lo]) / (c[hi] - c[lo]) : 0;
        return { y: model.ys[lo] + f * (model.ys[hi] - model.ys[lo]), i: lo };
      }
      // ---------- detections ----------
      let dots = [], counts = new Float64Array(BINS), flight = [];
      function makeElectron() {
        const s = sampleY(rand()), z = rand(), w = rand();
        let slit = 0;
        if (st.open === 'top') slit = 1;
        else if (st.open === 'bottom') slit = 2;
        else if (model.colored) { const p1 = model.s1[s.i] / (model.s1[s.i] + model.s2[s.i] || 1); slit = w < p1 ? 1 : 2; }
        else if (st.det) slit = w < 0.5 ? 1 : 2; // a detector reading, shown at the slits
        return { y: s.y, z: z, slit: slit };
      }
      function commit(e) {
        dots.push(e);
        const b = Math.floor((e.y + st.Y) / (2 * st.Y) * BINS);
        if (b >= 0 && b < BINS) counts[b]++;
      }
      function clearAll() { dots = []; counts = new Float64Array(BINS); flight = []; rand = U.rng(seed); drawn = 0; needRedraw = true; }
      build();

      // ---------- canvas and offscreen layer for the dots ----------
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
      let drawn = 0, needRedraw = true, faceKey = '';

      // ---------- controls ----------
      let sharpSl = null, detTg = null;
      if (!env.stage) {
        const ctl = env.controls;
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Fire one', onClick: () => { flight.push(Object.assign(makeElectron(), { t: st.t })); } });
        UI.button(row, { label: 'Clear', icon: 'reset', onClick: () => { seed = (Math.random() * 1e9) >>> 0; clearAll(); } });
        UI.slider(ctl, { label: 'Electrons per second', min: -0.3, max: 3.3, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2), onInput: v => { st.rate = Math.pow(10, v); } });
        const change = () => { build(); clearAll(); };
        UI.seg(ctl, { label: 'Slits open', options: [['both', 'Both'], ['top', 'Top only'], ['bottom', 'Bottom only']], value: st.open, onChange: v => { st.open = v; syncDet(); change(); } });
        UI.slider(ctl, { label: 'Slit separation $d$', min: 0.2, max: 1, step: 0.01, value: st.d, fmt: v => v.toFixed(2) + ' μm', onInput: v => { st.d = v; change(); } });
        UI.slider(ctl, { label: 'Wavelength $\\lambda$', min: 20, max: 100, step: 0.5, value: st.lam, fmt: v => v.toFixed(1) + ' pm', onInput: v => { st.lam = v; change(); } });
        UI.slider(ctl, { label: 'Slit width $a$', min: 0.03, max: 0.2, step: 0.005, value: st.a, fmt: v => v.toFixed(3) + ' μm', onInput: v => { st.a = v; change(); } });
        UI.toggle(ctl, { label: 'Theory curve (purple)', value: st.theory, onChange: v => { st.theory = v; } });
        UI.toggle(ctl, { label: 'No-interference sum $P_1 + P_2$ (gray)', value: st.compare, onChange: v => { st.compare = v; } });
        detTg = UI.toggle(ctl, { label: 'Which-path detector at the slits', value: st.det, onChange: v => { st.det = v; syncDet(); change(); } });
        sharpSl = UI.slider(ctl, { label: 'Detector sharpness $D$', min: 0, max: 1, step: 0.01, value: st.sharp, onInput: v => { st.sharp = v; change(); } });
        UI.msg(ctl, 'Slits to screen: $L = 1$ m. Changing a setting clears the screen. Sharpness 1 means the detector always tells the slits apart; at 0 it records nothing useful.');
        syncDet();
      }
      function syncDet() {
        if (sharpSl) sharpSl.el.style.display = st.det && both() ? '' : 'none';
        if (detTg && detTg.el) detTg.el.style.display = both() ? '' : 'none';
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'n', label: 'electrons detected' }, { key: 'sp', label: 'fringe spacing' }, { key: 'E', label: 'electron energy' }, { key: 'V', label: 'fringe visibility' }]);

      // stage schedule
      const Nof = T => (T <= 0 ? 0 : Math.min(sched.maxN, Math.floor(sched.rate0 * T + (Math.exp(T / sched.growth) - 1))));
      const birth = i => { let lo = 0, hi = 400; for (let k = 0; k < 50; k++) { const m = 0.5 * (lo + hi); if (Nof(m) >= i) hi = m; else lo = m; } return hi; };
      let stageMade = []; // deterministic electrons in emission order

      function curve(ctx, arr, tot, n, scale, x0, Fy, col, width) {
        const m = model, norm = n * (2 * st.Y / BINS) / tot;
        ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath();
        for (let i = 0; i < m.ys.length; i += 2) { const X = x0 + arr[i] * norm * scale, Yp = Fy.Y(m.ys[i]); i ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); }
        ctx.stroke(); ctx.restore();
      }

      function draw(inFlight) {
        stageFit(cv, env);
        const c = env.colors(), dark = env.mode() === 'dark';
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12;
        const pad = fs * 1.2, top = fs * 2.4, bot = h - fs * 2.2;
        const sx0 = pad, sx1 = w * 0.36;                       // schematic
        const fx0 = w * 0.405, fx1 = w * 0.705;                 // screen face
        const hx0 = w * 0.725, hx1 = w - pad;                   // histogram
        const Fy = P.frame(0, top, w, bot - top, [0, 1], [-st.Y, st.Y]);
        const yMid = Fy.Y(0);
        // --- schematic (top view, not to scale) ---
        const srcX = sx0 + (sx1 - sx0) * 0.06, barX = sx0 + (sx1 - sx0) * 0.5, scrX = sx1;
        const gapPx = (bot - top) * (0.08 + 0.2 * (st.d - 0.2) / 0.8), slitPx = Math.max(4, (bot - top) * 0.012 + (bot - top) * 0.05 * (st.a - 0.03) / 0.17);
        const s1y = yMid - gapPx / 2, s2y = yMid + gapPx / 2;
        ctx.save(); ctx.fillStyle = c.potentialLine; ctx.globalAlpha = 0.85;
        const bw = Math.max(5, fs * 0.45);
        ctx.fillRect(barX - bw / 2, top, bw, s1y - slitPx / 2 - top);
        ctx.fillRect(barX - bw / 2, s1y + slitPx / 2, bw, s2y - slitPx / 2 - (s1y + slitPx / 2));
        ctx.fillRect(barX - bw / 2, s2y + slitPx / 2, bw, bot - (s2y + slitPx / 2));
        ctx.restore();
        // a covered slit gets a shutter
        if (!both()) {
          const yy = st.open === 'top' ? s2y : s1y;
          ctx.save(); ctx.fillStyle = c.fg2; ctx.fillRect(barX - bw / 2 - 3, yy - slitPx / 2 - 3, bw + 6, slitPx + 6); ctx.restore();
          P.text(ctx, 'covered', barX + bw + fs * 0.4, yy + fs * 0.35, { font: mono(fs - 3), color: c.fg3 });
        }
        ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = env.stage ? 3 : 2; ctx.beginPath(); ctx.moveTo(scrX, top); ctx.lineTo(scrX, bot); ctx.stroke(); ctx.restore();
        P.dot(ctx, srcX, yMid, { r: env.stage ? 9 : 6, color: c.fg2, ring: c.bg });
        P.text(ctx, 'source', srcX - 4, yMid + fs * 1.9, { font: mono(fs - 2), color: c.fg3 });
        P.text(ctx, 'two slits', barX, top - fs * 0.6, { font: mono(fs - 2), color: c.fg3, align: 'center' });
        P.text(ctx, 'screen', scrX, bot + fs * 1.6, { font: mono(fs - 2), color: c.fg3, align: 'center' });
        if (st.det && both()) {
          [[s1y, c.teal], [s2y, c.coral]].forEach(([yy, col]) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(barX + bw * 1.6, yy, fs * 0.55, 0, TAU); ctx.stroke(); ctx.restore(); });
          P.text(ctx, 'detectors', barX + bw * 1.6 + fs * 0.9, s1y - fs * 0.9, { font: mono(fs - 2), color: c.fg3 });
        }
        // in-flight electrons: an outgoing wave, then waves from the open slits, then one dot
        const fl = inFlight || [];
        fl.forEach(e => {
          const age = st.t - e.t; if (age < 0 || age > FLIGHT) return;
          const p1 = 0.38;
          ctx.save(); ctx.lineWidth = env.stage ? 2.5 : 2; ctx.strokeStyle = dark ? c.soft : c.purple;
          if (age < FLIGHT * p1) {
            const r = (barX - srcX) * age / (FLIGHT * p1);
            ctx.globalAlpha = 0.8 * (1 - 0.5 * age / (FLIGHT * p1));
            ctx.beginPath(); ctx.arc(srcX, yMid, r, -0.9, 0.9); ctx.stroke();
          } else {
            const q = (age - FLIGHT * p1) / (FLIGHT * (1 - p1)), r = (scrX - barX) * q;
            ctx.globalAlpha = 0.85 * (1 - 0.6 * q);
            const from = (st.det || !both()) ? [e.slit === 1 ? s1y : s2y] : [s1y, s2y];
            from.forEach(yy => { ctx.beginPath(); ctx.arc(barX, yy, Math.max(1, r), -1.25, 1.25); ctx.stroke(); });
            if (st.det && both() && q < 0.35) { ctx.globalAlpha = 1 - q / 0.35; ctx.fillStyle = e.slit === 1 ? c.teal : c.coral; ctx.beginPath(); ctx.arc(barX + bw * 1.6, e.slit === 1 ? s1y : s2y, fs * 0.55, 0, TAU); ctx.fill(); }
          }
          ctx.restore();
        });
        // --- screen face ---
        const fw = fx1 - fx0, fh = bot - top;
        ctx.save(); ctx.fillStyle = dark ? '#050506' : '#F3F3F5'; ctx.fillRect(fx0, top, fw, fh); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.strokeRect(fx0 + 0.5, top + 0.5, fw - 1, fh - 1); ctx.restore();
        P.text(ctx, 'the screen, face on', fx0, top - fs * 0.6, { font: mono(fs - 2), color: c.fg3 });
        const pr = cv.dpr || 1, key = [Math.round(fw), Math.round(fh), pr, dark].join(',');
        if (key !== faceKey) { faceKey = key; layer.width = Math.max(1, Math.round(fw * pr)); layer.height = Math.max(1, Math.round(fh * pr)); needRedraw = true; }
        if (needRedraw) { lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, layer.width, layer.height); drawn = 0; needRedraw = false; }
        lctx.setTransform(pr, 0, 0, pr, 0, 0);
        const rd = env.stage ? 1.9 : 1.35, base = dark ? c.soft : c.purple;
        for (; drawn < dots.length; drawn++) {
          const e = dots[drawn];
          lctx.fillStyle = e.slit === 1 && model.colored ? c.teal : e.slit === 2 && model.colored ? c.coral : base;
          lctx.globalAlpha = 0.9;
          lctx.beginPath(); lctx.arc(e.z * fw, fh * (1 - (e.y + st.Y) / (2 * st.Y)), rd, 0, TAU); lctx.fill();
        }
        ctx.drawImage(layer, fx0, top, fw, fh);
        // newest arrival
        const last = dots[dots.length - 1];
        if (last && last.at !== undefined) {
          const age = st.t - last.at;
          if (age >= 0 && age < 0.7) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2; ctx.globalAlpha = 1 - age / 0.7; ctx.beginPath(); ctx.arc(fx0 + last.z * fw, Fy.Y(last.y), fs * (0.5 + age), 0, TAU); ctx.stroke(); ctx.restore(); }
        }
        // --- histogram (sideways) and curves ---
        const n = dots.length, binH = fh / BINS;
        let cmax = 0; for (let b = 0; b < BINS; b++) cmax = Math.max(cmax, counts[b]);
        const expMax = n * (model.Imax / Math.min(model.totI, model.totCl)) * (2 * st.Y / BINS);
        const scale = (hx1 - hx0) / (Math.max(cmax, expMax, 8) * 1.08);
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx0 + 0.5, top); ctx.lineTo(hx0 + 0.5, bot); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.fillStyle = c.sky; ctx.globalAlpha = 0.55;
        for (let b = 0; b < BINS; b++) { if (!counts[b]) continue; const y0 = bot - (b + 1) * binH; ctx.fillRect(hx0 + 1, y0 + 0.5, counts[b] * scale, Math.max(1, binH - 1)); }
        ctx.restore();
        // until enough electrons have landed, the curves keep a readable nominal size (the shape to expect)
        const n0 = 0.9 * 8 * 1.08 / ((model.Imax / Math.min(model.totI, model.totCl)) * (2 * st.Y / BINS) || 1);
        const nEff = Math.max(n, n0);
        if (st.compare) curve(ctx, model.Icl, model.totCl, nEff, scale, hx0, Fy, c.fg3, env.stage ? 3 : 2.5);
        if (st.theory) curve(ctx, model.I, model.totI, nEff, scale, hx0, Fy, c.purple, env.stage ? 3 : 2.5);
        P.text(ctx, 'counts', hx0, top - fs * 0.6, { font: mono(fs - 2), color: c.fg3 });
        let lx = hx0 + fs * 4.2;
        if (st.theory) { P.text(ctx, 'theory', lx, top - fs * 0.6, { font: mono(fs - 2), color: c.purple }); lx += fs * 4.4; }
        if (st.compare) P.text(ctx, st.open === 'top' ? 'P₁' : st.open === 'bottom' ? 'P₂' : 'P₁ + P₂', lx, top - fs * 0.6, { font: mono(fs - 2), color: c.fg2 });
        // labels
        const sp = st.lam * 1e-12 * Lm / (st.d * 1e-6) * 1e3; // mm
        P.text(ctx, n.toLocaleString('en-US') + (n === 1 ? ' electron' : ' electrons'), fx0, bot + fs * 1.6, { font: mono(fs), color: c.fg });
        if (st.det && both()) P.text(ctx, model.colored ? 'color: the slit where each electron was seen' : 'detector sharpness ' + st.sharp.toFixed(2), sx0, bot + fs * 1.6, { font: lab(fs - 1), color: c.fg2 });
        else if (!both()) P.text(ctx, (st.open === 'top' ? 'bottom' : 'top') + ' slit covered', sx0, bot + fs * 1.6, { font: lab(fs - 1), color: c.fg2 });
        // mm ticks along the face edge
        [-0.5, 0, 0.5].forEach(v => { if (Math.abs(v) <= st.Y) P.text(ctx, (v > 0 ? '+' : '') + v.toFixed(1), fx0 - 6, Fy.Y(v) + fs * 0.35, { font: mono(fs - 3), color: c.fg3, align: 'right' }); });
        P.text(ctx, 'mm', fx0 - 6, top + fs * 0.6, { font: mono(fs - 3), color: c.fg3, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const E = Math.pow(HC / (st.lam * 1e-3), 2) / (2 * MEC2);
        ro.set('n', String(n)); ro.set('sp', both() ? U.fmt(sp, 3) + ' mm' : '—'); ro.set('E', U.fmt(E, 0) + ' eV'); ro.set('V', both() ? U.fmt(model.gam, 2) : '—');
      }

      if (!env.stage) env.loop(dt => {
        if (st.playing) {
          st.t += dt;
          st.acc += dt * st.rate;
          let k = Math.floor(st.acc); st.acc -= k;
          const animate = st.rate <= 6;
          k = Math.min(k, 3000);
          for (let i = 0; i < k; i++) { const e = makeElectron(); if (animate) { e.t = st.t; flight.push(e); } else { e.at = st.t; commit(e); } }
        } else st.t += dt; // single electrons still fly while paused
        for (let i = flight.length - 1; i >= 0; i--) if (st.t - flight[i].t >= FLIGHT) { const e = flight[i]; e.at = st.t; commit(e); flight.splice(i, 1); }
        draw(flight);
      });
      return {
        frame(s) {
          if (st.restartCue !== undefined) { st.T0 = s.cues[st.restartCue] || 0; st.restartCue = undefined; st.idle = false; clearAll(); stageMade = []; }
          st.t = s.T;
          const T = s.T - st.T0, emitted = st.idle ? 0 : Nof(T), landed = st.idle ? 0 : Nof(T - FLIGHT);
          if (landed < dots.length) { clearAll(); stageMade = []; }
          while (stageMade.length < emitted) stageMade.push(Object.assign(makeElectron(), { t: st.T0 + birth(stageMade.length + 1) }));
          while (dots.length < landed) { const e = stageMade[dots.length]; e.at = e.t + FLIGHT; commit(e); }
          // animate in-flight electrons only while they are few
          const fl = [];
          if (emitted - landed <= 4) for (let i = landed; i < emitted; i++) fl.push(stageMade[i]);
          draw(fl);
        },
        set(p) {
          let rebuild = false;
          if (p.d !== undefined) { st.d = p.d; rebuild = true; }
          if (p.lambda !== undefined) { st.lam = p.lambda; rebuild = true; }
          if (p.a !== undefined) { st.a = p.a; rebuild = true; }
          if (p.open !== undefined) { st.open = p.open; rebuild = true; }
          if (p.detector !== undefined) { st.det = p.detector; rebuild = true; }
          if (p.sharpness !== undefined) { st.sharp = p.sharpness; rebuild = true; }
          if (p.theory !== undefined) st.theory = p.theory;
          if (p.compare !== undefined) st.compare = p.compare;
          if (p.rate !== undefined) st.rate = p.rate;
          if (p.play !== undefined) st.playing = p.play;
          if (rebuild) { build(); clearAll(); stageMade = []; syncDet(); }
          if (p.clear) { clearAll(); stageMade = []; }
          if (p.restart !== undefined) st.restartCue = p.restart;
        }
      };
    }
  });

  // ======================================================================
  // packetShapes — the Fourier trade-off for several packet shapes, measured numerically.
  // cfg: { shape: 'gauss'|'tent'|'cusp'|'lumps', width (σx of a single lump), chirp (β, Gaussian only),
  //        sep (distance between the two lumps) }
  // set({ shape, width, chirp, sep })
  // σx and σk come from the sampled ψ: σk² = ∫|ψ′|² dx − (∫ Im ψ*ψ′ dx)², which is Parseval’s theorem.
  // |φ(k)|² is drawn from a fast Fourier transform. The thin gray curve is the Gaussian with σk = 1/2σx,
  // the narrowest wave-number distribution any state with that σx can have.
  // ======================================================================
  QM.sim('packetShapes', {
    title: 'Packet shapes and their spreads',
    tag: 'FOURIER TRADE-OFF',
    mount(env, cfg) {
      const st = { shape: cfg.shape || 'gauss', w: def(cfg.width, 1), beta: def(cfg.chirp, 0), sep: def(cfg.sep, 4) };
      const n = 8192, L = 80, dx = L / n, dk = TAU / L;
      const xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n), fr = new Float64Array(n), fi = new Float64Array(n);
      for (let i = 0; i < n; i++) xs[i] = -L / 2 + i * dx;
      const ks = new Float64Array(n), pk = new Float64Array(n);
      const SH = {
        gauss: { label: 'Gaussian', f: (x, p) => { const a = Math.exp(-x * x / (4 * p.w * p.w)), ph = p.beta * x * x; return [a * Math.cos(ph), a * Math.sin(ph)]; } },
        tent: { label: 'Tent', f: (x, p) => [Math.max(0, 1 - Math.abs(x) / (Math.sqrt(10) * p.w)), 0] },
        cusp: { label: 'Cusp', f: (x, p) => [Math.exp(-Math.abs(x) / (Math.SQRT2 * p.w)), 0] },
        lumps: { label: 'Two lumps', f: (x, p) => { const g = u => Math.exp(-u * u / (4 * p.w * p.w)); return [g(x - p.sep / 2) + g(x + p.sep / 2), 0]; } }
      };
      let res = null;
      function compute() {
        const sh = SH[st.shape] || SH.gauss;
        let nrm = 0;
        for (let i = 0; i < n; i++) { const v = sh.f(xs[i], st); re[i] = v[0]; im[i] = v[1]; nrm += (v[0] * v[0] + v[1] * v[1]) * dx; }
        const s = 1 / Math.sqrt(nrm || 1);
        let m1 = 0, m2 = 0, d2 = 0, j1 = 0, pmax = 0;
        for (let i = 0; i < n; i++) { re[i] *= s; im[i] *= s; }
        // forward differences: exact for piecewise-linear shapes (the tent), second order for smooth ones
        for (let i = 0; i < n; i++) {
          const p = re[i] * re[i] + im[i] * im[i];
          m1 += p * xs[i] * dx; m2 += p * xs[i] * xs[i] * dx; pmax = Math.max(pmax, p);
          if (i < n - 1) {
            const dr = re[i + 1] - re[i], di = im[i + 1] - im[i];
            d2 += (dr * dr + di * di) / dx; j1 += re[i] * im[i + 1] - im[i] * re[i + 1];
          }
        }
        const sx = Math.sqrt(Math.max(0, m2 - m1 * m1)), sk = Math.sqrt(Math.max(0, d2 - j1 * j1));
        fr.set(re); fi.set(im); N.fft(fr, fi, false);
        let wsum = 0, kmax = 0;
        for (let j = 0; j < n; j++) { const i = (j + n / 2) % n; ks[j] = TAU * (i < n / 2 ? i : i - n) / L; pk[j] = fr[i] * fr[i] + fi[i] * fi[i]; wsum += pk[j] * dk; }
        for (let j = 0; j < n; j++) { pk[j] /= wsum || 1; kmax = Math.max(kmax, pk[j]); }
        res = { sx: sx, sk: sk, mx: m1, mk: j1, pmax: pmax, kmax: kmax };
      }
      compute();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let sB = null, sD = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Shape', options: [['gauss', 'Gaussian'], ['tent', 'Tent'], ['cusp', 'Cusp'], ['lumps', 'Two lumps']], value: st.shape, onChange: v => { st.shape = v; sync(); compute(); } });
        UI.slider(ctl, { label: 'Width $w$ (one lump)', min: 0.3, max: 2, step: 0.01, value: st.w, fmt: v => v.toFixed(2), onInput: v => { st.w = v; compute(); } });
        sB = UI.slider(ctl, { label: 'Chirp $\\beta$ in $e^{i\\beta x^2}$', min: -1, max: 1, step: 0.01, value: st.beta, fmt: v => v.toFixed(2), onInput: v => { st.beta = v; compute(); } });
        sD = UI.slider(ctl, { label: 'Separation $d$', min: 0, max: 10, step: 0.05, value: st.sep, fmt: v => v.toFixed(2), onInput: v => { st.sep = v; compute(); } });
        UI.msg(ctl, 'The lower curve is computed with a fast Fourier transform. The thin gray curve is the narrowest $|\\phi(k)|^2$ that any state with this $\\sigma_x$ could have: a Gaussian with $\\sigma_k = 1/2\\sigma_x$.');
      }
      function sync() { if (sB) sB.el.style.display = st.shape === 'gauss' ? '' : 'none'; if (sD) sD.el.style.display = st.shape === 'lumps' ? '' : 'none'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'sx', label: '$\\sigma_x$' }, { key: 'sk', label: '$\\sigma_k$' }, { key: 'prod', label: '$\\sigma_x\\sigma_k$' }, { key: 'ratio', label: 'product ÷ ½' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|\\psi(x)|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: '$|\\phi(k)|^2$', color: QM.col('sky') }, { label: 'narrowest possible for this $\\sigma_x$', color: QM.col('fg3') }]);
      function draw() {
        stageFit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const padL = env.stage ? 60 : 36, padR = env.stage ? 30 : 16, top = fs * 2;
        const xr = Math.max(6, (st.shape === 'lumps' ? st.sep / 2 : 0) + 4 * st.w + 1), kr = Math.max(3, 3.2 / st.w + 3 * Math.abs(st.beta) * (st.shape === 'gauss' ? 2 * st.w : 0));
        const gap = fs * 3.4, hA = (h - top - gap - fs * 4.2) / 2;
        const FX = P.frame(padL, top, w - padL - padR, hA, [-xr, xr], [0, res.pmax * 1.15]);
        const FK = P.frame(padL, top + hA + gap, w - padL - padR, hA, [-kr, kr], [0, Math.max(res.kmax, 1 / (Math.sqrt(TAU) * Math.max(1e-6, 1 / (2 * res.sx)))) * 1.15]);
        P.grid(ctx, FX, c, { font: fs, yticks: [0], ylabels: false, nx: 8 });
        P.grid(ctx, FK, c, { font: fs, yticks: [0], ylabels: false, nx: 8 });
        // position panel
        const i0 = Math.max(0, Math.floor((-xr + L / 2) / dx)), i1 = Math.min(n - 1, Math.ceil((xr + L / 2) / dx));
        const step = Math.max(1, Math.floor((i1 - i0) / 900)), XS = [], RE = [], IM = [];
        for (let i = i0; i <= i1; i += step) { XS.push(xs[i]); RE.push(re[i]); IM.push(im[i]); }
        P.phaseArea(ctx, FX, XS, RE, IM, { mode: mode, scale: 1, outlineColor: c.fg });
        const yb = FX.Y(res.pmax * 1.07);
        ctx.save(); ctx.strokeStyle = c.fg; ctx.lineWidth = env.stage ? 2.5 : 2;
        ctx.beginPath(); ctx.moveTo(FX.X(res.mx - res.sx), yb); ctx.lineTo(FX.X(res.mx + res.sx), yb);
        ctx.moveTo(FX.X(res.mx - res.sx), yb - 5); ctx.lineTo(FX.X(res.mx - res.sx), yb + 5); ctx.moveTo(FX.X(res.mx + res.sx), yb - 5); ctx.lineTo(FX.X(res.mx + res.sx), yb + 5); ctx.stroke(); ctx.restore();
        P.text(ctx, '±σx', FX.X(res.mx + res.sx) + 6, yb + fs * 0.35, { font: mono(fs), color: c.fg2 });
        P.text(ctx, '|ψ(x)|²', FX.x + 4, FX.y - fs * 0.6, { font: lab(fs + 1), color: c.fg2 });
        P.text(ctx, 'x', FX.x + FX.w, FX.y + FX.h + fs * 2.3, { font: mono(fs), color: c.fg2, align: 'right' });
        // wave-number panel, with the narrowest possible distribution for this σx
        const skMin = 1 / (2 * res.sx), ref = k => Math.exp(-(k - res.mk) * (k - res.mk) / (2 * skMin * skMin)) / (Math.sqrt(TAU) * skMin);
        const KX = [], KY = [];
        for (let j = 0; j < n; j++) if (ks[j] >= -kr && ks[j] <= kr) { KX.push(ks[j]); KY.push(pk[j]); }
        P.area(ctx, FK, KX, KY, { color: c.sky, alpha: 0.28 });
        P.path(ctx, FK, KX, KY, { color: c.sky, width: env.stage ? 3 : 2.5 });
        P.fn(ctx, FK, ref, { color: c.fg3, width: env.stage ? 2 : 1.5 });
        const yk = FK.Y(Math.max(res.kmax, ref(res.mk)) * 1.07);
        ctx.save(); ctx.strokeStyle = c.sky; ctx.lineWidth = env.stage ? 2.5 : 2;
        ctx.beginPath(); ctx.moveTo(FK.X(res.mk - res.sk), yk); ctx.lineTo(FK.X(res.mk + res.sk), yk); ctx.moveTo(FK.X(res.mk - res.sk), yk - 5); ctx.lineTo(FK.X(res.mk - res.sk), yk + 5); ctx.moveTo(FK.X(res.mk + res.sk), yk - 5); ctx.lineTo(FK.X(res.mk + res.sk), yk + 5); ctx.stroke(); ctx.restore();
        P.text(ctx, '±σk', FK.X(res.mk + res.sk) + 6, yk + fs * 0.35, { font: mono(fs), color: c.sky });
        P.text(ctx, '|φ(k)|²', FK.x + 4, FK.y - fs * 0.6, { font: lab(fs + 1), color: c.sky });
        P.text(ctx, 'k', FK.x + FK.w, FK.y + FK.h + fs * 2.3, { font: mono(fs), color: c.fg2, align: 'right' });
        const prod = res.sx * res.sk;
        P.text(ctx, 'σx·σk = ' + prod.toFixed(3), FX.x + FX.w, FX.y - fs * 0.6, { font: mono(fs + 2), color: prod < 0.5005 ? c.good : c.gold, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('sx', U.fmt(res.sx, 3)); ro.set('sk', U.fmt(res.sk, 3)); ro.set('prod', U.fmt(prod, 3)); ro.set('ratio', U.fmt(prod / 0.5, 3));
      }
      env.loop(() => draw());
      return {
        set(p) {
          ['shape', 'sep'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.width !== undefined) st.w = p.width;
          if (p.chirp !== undefined) st.beta = p.chirp;
          sync(); compute();
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
