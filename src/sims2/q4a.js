/* Part III · Unit 4, lessons 4.1 to 4.5 (three dimensions): simulations.
   q4aSeparated  a wave function ψ = R(r) Y(θ, φ) on the xz plane, with its radial and angular distributions and the
                 probabilities of a ball r < r0, a cone θ < θ0, and both at once (they multiply for a product state)
   q4aRing       the azimuthal function around the z axis: e^{imφ} with any real m (a jump appears unless m is an
                 integer), or a mixture of m = −2 … 2 with its density, phase, probability current, and L_z probabilities
   q4aLegendre   Legendre's equation (m = 0) solved by power series for any l: the coefficients from the recursion, the
                 sum of the first N of them (the value at the north pole), and the solution Θ(θ) between the poles
   Every sim also runs on the lecture stage, where motion is a pure function of the scene clock. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
  const def = (v, d) => (v === undefined ? d : v);
  const minus = s => String(s).replace(/-/g, '−');
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const hexRGB = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const RAMP = { dark: ['#0A0A0B', '#2B1544', '#61309A', '#A96BDB', '#E9DAF8'], light: ['#FFFFFF', '#EADDF6', '#B385DF', '#782BBB', '#33104F'] };
  function rampRGB(mode, t) {
    const s = RAMP[mode === 'dark' ? 'dark' : 'light'].map(hexRGB), x = U.clamp(t, 0, 1) * (s.length - 1), k = Math.min(s.length - 2, Math.floor(x));
    return mixRGB(s[k], s[k + 1], x - k);
  }
  // Stage canvases are measured with the player's CSS scale; re-fit them to their layout size.
  function fitStage(cv, env) {
    if (QM.stageFit) { QM.stageFit(cv, env); return; }
    if (!env.stage || !cv.box) return;
    const W = cv.box.offsetWidth, H = cv.box.offsetHeight;
    if (!W || !H) return;
    const pr = Math.min(3, (env.pixelRatio ? env.pixelRatio() : 1) || 1);
    if (cv.w !== W || cv.h !== H || cv.dpr !== pr) { cv.w = W; cv.h = H; cv.dpr = pr; cv.canvas.width = Math.round(W * pr); cv.canvas.height = Math.round(H * pr); cv.canvas.style.width = W + 'px'; cv.canvas.style.height = H + 'px'; }
  }
  const dim = (ctl, off) => { if (!ctl) return; ctl.el.style.opacity = off ? '0.4' : ''; ctl.el.style.pointerEvents = off ? 'none' : ''; };

  // ======================================================================
  // q4aSeparated
  // cfg: { R: 'decay'|'shell'|'node'|'ball', Y: 'uniform'|'cos'|'sin'|'d'|'tilt', form: 'product'|'sum', r0 (units of b), th0 (degrees) }
  // set({ R, Y, form, r0, th0 })
  // Lengths are in units of b. The 'sum' form is (2e^{-r} Y_0^0 + (2/√3) r e^{-r} Y_1^0)/√2, which is not a product.
  // ======================================================================
  const RADIAL = {
    decay: { label: '$e^{-r/b}$', name: 'R = e^(−r/b)', R: r => Math.exp(-r), L: 4, Lint: 16 },
    shell: { label: '$(r/b)\\,e^{-r/b}$', name: 'R = (r/b) e^(−r/b)', R: r => r * Math.exp(-r), L: 7, Lint: 20 },
    node: { label: '$(1 - r/b)\\,e^{-r/b}$', name: 'R = (1 − r/b) e^(−r/b)', R: r => (1 - r) * Math.exp(-r), L: 6, Lint: 18 },
    ball: { label: '$1 - r^2/4b^2$ inside $2b$', name: 'R = 1 − r²/4b² (r < 2b)', R: r => (r < 2 ? 1 - r * r / 4 : 0), L: 2.5, Lint: 2 }
  };
  const ANGULAR = { // |Y|² as a function of u = cos θ, up to a constant
    uniform: { label: 'uniform', name: 'Y = constant', Y2: u => 1 },
    cos: { label: '$\\cos\\theta$', name: 'Y ∝ cos θ', Y2: u => u * u },
    sin: { label: '$\\sin\\theta\\,e^{i\\phi}$', name: 'Y ∝ sin θ e^(iφ)', Y2: u => 1 - u * u },
    d: { label: '$3\\cos^2\\theta - 1$', name: 'Y ∝ 3cos²θ − 1', Y2: u => (3 * u * u - 1) * (3 * u * u - 1) },
    tilt: { label: '$1 + \\cos\\theta$', name: 'Y ∝ 1 + cos θ', Y2: u => (1 + u) * (1 + u) }
  };
  const SUM_A = 2 / Math.sqrt(4 * PI), SUM_B = (2 / Math.sqrt(3)) * Math.sqrt(3 / (4 * PI));
  QM.sim('q4aSeparated', {
    title: 'Distance and direction',
    tag: 'SEPARATION IN 3D',
    mount(env, cfg) {
      const st = {
        R: RADIAL[cfg.R] ? cfg.R : 'decay', Y: ANGULAR[cfg.Y] ? cfg.Y : 'tilt', form: cfg.form === 'sum' ? 'sum' : 'product',
        r0: def(cfg.r0, 1), th0: def(cfg.th0, 90), T: 0
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 0.95 });
      const off = document.createElement('canvas'), offCtx = off.getContext('2d');
      let imgKey = '', grid = null, gridKey = '';
      const Lmax = () => (st.form === 'sum' ? 6 : RADIAL[st.R].L), Lint = () => (st.form === 'sum' ? 18 : RADIAL[st.R].Lint);
      function density(r, u) {
        if (st.form === 'sum') { const e = Math.exp(-r), s = SUM_A * e + SUM_B * r * e * u; return 0.5 * s * s; }
        const R = RADIAL[st.R].R(r); return R * R * ANGULAR[st.Y].Y2(u);
      }
      // joint probability on an (r, θ) grid, normalized numerically
      const NR = 900, NT = 180;
      function buildGrid() {
        const key = [st.form, st.R, st.Y].join(',');
        if (key === gridKey) return;
        gridKey = key;
        const L = Lint(), dr = L / NR, dt = PI / NT, p = new Float64Array(NR * NT), pr = new Float64Array(NR), pt = new Float64Array(NT);
        let Z = 0;
        for (let i = 0; i < NR; i++) {
          const r = (i + 0.5) * dr;
          for (let j = 0; j < NT; j++) {
            const th = (j + 0.5) * dt, v = r * r * Math.sin(th) * density(r, Math.cos(th));
            p[i * NT + j] = v; pr[i] += v; pt[j] += v; Z += v;
          }
        }
        for (let i = 0; i < NR * NT; i++) p[i] /= Z;
        for (let i = 0; i < NR; i++) pr[i] /= Z * dr;
        for (let j = 0; j < NT; j++) pt[j] /= Z * dt;
        grid = { p: p, pr: pr, pt: pt, dr: dr, dt: dt, L: Lmax() };
      }
      function probs() {
        const G = grid, wr = new Float64Array(NR), wt = new Float64Array(NT);
        for (let i = 0; i < NR; i++) wr[i] = U.clamp(st.r0 / G.dr - i, 0, 1);
        const t0 = st.th0 * DEG;
        for (let j = 0; j < NT; j++) wt[j] = U.clamp(t0 / G.dt - j, 0, 1);
        let both = 0, Pr = 0, Pt = 0;
        for (let i = 0; i < NR; i++) Pr += wr[i] * G.pr[i] * G.dr;
        for (let j = 0; j < NT; j++) Pt += wt[j] * G.pt[j] * G.dt;
        for (let i = 0; i < NR; i++) { if (!wr[i]) break; for (let j = 0; j < NT; j++) { if (!wt[j]) break; both += wr[i] * wt[j] * G.p[i * NT + j]; } }
        return { Pr: Math.min(1, Pr), Pt: Math.min(1, Pt), both: Math.min(1, both) };
      }
      function buildImage(n, mode) {
        const key = [gridKey, n, mode].join(',');
        if (key === imgKey) return;
        imgKey = key;
        off.width = n; off.height = n;
        const L = Lmax(), vals = new Float64Array(n * n);
        let mx = 1e-300;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const x = -L + 2 * L * (i + 0.5) / n, z = L - 2 * L * (j + 0.5) / n, r = Math.hypot(x, z), u = r > 1e-12 ? z / r : 1;
          const v = density(r, u); vals[j * n + i] = v; if (v > mx) mx = v;
        }
        const img = offCtx.createImageData(n, n), d = img.data;
        for (let q = 0; q < n * n; q++) {
          const c = rampRGB(mode, Math.pow(vals[q] / mx, 0.55) * 0.97);
          d[4 * q] = c[0]; d[4 * q + 1] = c[1]; d[4 * q + 2] = c[2]; d[4 * q + 3] = 255;
        }
        offCtx.putImageData(img, 0, 0);
      }
      // controls
      let segR = null, segY = null, slR = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'State', options: [['product', 'Product $R(r)\\,Y(\\theta,\\phi)$'], ['sum', 'Sum of two products']], value: st.form, onChange: v => { st.form = v; syncControls(); } });
        segR = UI.seg(ctl, { label: 'Radial part $R(r)$', options: Object.keys(RADIAL).map(k => [k, RADIAL[k].label]), value: st.R, onChange: v => { st.R = v; syncControls(); } });
        segY = UI.seg(ctl, { label: 'Angular part $Y(\\theta, \\phi)$', options: Object.keys(ANGULAR).map(k => [k, ANGULAR[k].label]), value: st.Y, onChange: v => { st.Y = v; } });
        slR = UI.slider(ctl, { label: 'Ball radius $r_0$ (units of $b$)', min: 0.05, max: Lmax(), step: 0.05, value: st.r0, fmt: v => v.toFixed(2), onInput: v => { st.r0 = v; } });
        UI.slider(ctl, { label: 'Cone angle $\\theta_0$ from the $+z$ axis', min: 1, max: 180, step: 1, value: st.th0, fmt: v => v.toFixed(0) + '°', onInput: v => { st.th0 = v; } });
        UI.msg(ctl, 'The square is the slice through the $z$ axis (the $xz$ plane), shaded by $|\\psi|^2$. The gold sector is the region inside the ball $r < r_0$ and the cone $\\theta < \\theta_0$. The plots on the right are the distributions of distance alone and of direction alone.');
        syncControls();
      }
      function syncControls() {
        dim(segR, st.form === 'sum'); dim(segY, st.form === 'sum');
        if (slR) { slR.input.max = String(Lmax()); st.r0 = Math.min(st.r0, Lmax()); slR.set(st.r0, true); }
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'pr', label: '$P(r < r_0)$' }, { key: 'pt', label: '$P(\\theta < \\theta_0)$' }, { key: 'both', label: '$P(\\text{both})$' }, { key: 'prod', label: '$P(r < r_0)\\,P(\\theta < \\theta_0)$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'brightness: $|\\psi|^2$ on the slice', color: QM.col('purple') }, { label: 'ball and cone', color: QM.col('gold') }]);

      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12.5, narrow = w < 560;
        buildGrid();
        const pad = env.stage ? 30 : 16, L = grid.L;
        // layout: the slice square at left, the two distributions stacked at right (below on narrow screens)
        let side, sx, sy, C1, C2, yB;
        if (!narrow) {
          side = Math.min(h - 2 * pad - fs * 5, w * 0.46);
          sx = pad + fs * 0.6; sy = pad + fs * 1.8;
          const cx = sx + side + pad * 2 + fs * 1.5, cw = w - cx - pad, ch = (side - fs * 7) / 2;
          C1 = P.frame(cx, sy + fs * 1.2, cw, ch, [0, L], [0, 1]);
          C2 = P.frame(cx, sy + fs * 1.2 + ch + fs * 4.6, cw, ch, [0, 180], [0, 1]);
          yB = sy + side + fs * 3.4;
        } else {
          side = Math.min(w - 2 * pad, h * 0.42);
          sx = (w - side) / 2; sy = pad + fs * 1.6;
          const top = sy + side + fs * 3.6, ch = (h - top - pad - fs * 9) / 2, cw = w - 2 * pad - fs;
          C1 = P.frame(pad + fs * 0.5, top, cw, ch, [0, L], [0, 1]);
          C2 = P.frame(pad + fs * 0.5, top + ch + fs * 4.4, cw, ch, [0, 180], [0, 1]);
          yB = h - pad * 0.6 - fs * 1.5;
        }
        const S = P.frame(sx, sy, side, side, [-L, L], [-L, L]);
        const n = Math.max(80, Math.min(env.stage ? 320 : 240, Math.round(side / 1.6)));
        buildImage(n, mode);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, S.x, S.y, S.w, S.h); ctx.restore();
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1);
        ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(S.X(0), S.y); ctx.lineTo(S.X(0), S.y + S.h); ctx.moveTo(S.x, S.Y(0)); ctx.lineTo(S.x + S.w, S.Y(0)); ctx.stroke(); ctx.restore();
        P.text(ctx, 'x', S.x + S.w - 5, S.Y(0) - 7, { font: mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 'z', S.X(0) + 8, S.y + fs + 3, { font: mono(fs), color: c.fg2 });
        P.text(ctx, minus('-' + fmtL(L)), S.x, S.y + S.h + fs + 4, { font: mono(fs - 2), color: c.fg3, align: 'left' });
        P.text(ctx, fmtL(L) + ' b', S.x + S.w, S.y + S.h + fs + 4, { font: mono(fs - 2), color: c.fg3, align: 'right' });
        const title = st.form === 'sum' ? 'ψ = (R₁ Y₀⁰ + R₂ Y₁⁰)/√2: not a product' : RADIAL[st.R].name + '   ·   ' + ANGULAR[st.Y].name;
        P.text(ctx, title, S.x, S.y - fs * 0.75, { font: lab(fs), color: c.fg2 });
        // the ball and the cone, as a gold sector on the slice (both half-planes of the slice)
        const ppu = S.w / (2 * L), R0 = st.r0 * ppu, t0 = st.th0 * DEG, ox = S.X(0), oy = S.Y(0);
        ctx.save();
        ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip();
        ctx.fillStyle = c.gold; ctx.globalAlpha = mode === 'dark' ? 0.2 : 0.22;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, R0, -PI / 2 - t0, -PI / 2 + t0); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = c.gold; ctx.lineWidth = env.stage ? 2.5 : 1.8;
        ctx.beginPath(); ctx.arc(ox, oy, R0, 0, TAU); ctx.stroke();
        const far = 3 * L * ppu;
        [-1, 1].forEach(sg => { ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + sg * far * Math.sin(t0), oy - far * Math.cos(t0)); ctx.stroke(); });
        ctx.restore();
        if (R0 < side / 2 - 10) P.text(ctx, 'r₀', ox + R0 * Math.cos(0.35) + 6, oy + R0 * Math.sin(0.35) + fs, { font: mono(fs), color: c.gold });
        // distributions of distance alone and of direction alone, shaded up to the cut
        const pr = probs();
        const plotDist = (C, ys, step, cut, label, cutLabel) => {
          let mx = 0; for (let i = 0; i < ys.length; i++) if ((i + 0.5) * step <= C.xr[1] && ys[i] > mx) mx = ys[i];
          C.yr = [0, (mx || 1) * 1.12];
          P.grid(ctx, C, c, { font: fs - 1.5, yticks: [0], xticks: C.xr[1] === 180 ? [0, 45, 90, 135, 180] : undefined, fmtX: C.xr[1] === 180 ? (v => v + '°') : (v => String(+v.toFixed(1))), ylabels: false });
          const N = ys.length, xsA = new Float64Array(N), ysA = new Float64Array(N);
          for (let i = 0; i < N; i++) { xsA[i] = (i + 0.5) * step; ysA[i] = ys[i]; }
          P.area(ctx, C, xsA, ysA, { color: c.purple, alpha: mode === 'dark' ? 0.16 : 0.12 });
          const k = U.clamp(Math.ceil(cut / step - 0.5), 1, N - 1), xc = new Float64Array(k + 1), yc = new Float64Array(k + 1);
          for (let i = 0; i < k; i++) { xc[i] = xsA[i]; yc[i] = ysA[i]; }
          const fr = U.clamp(cut / step - 0.5, 0, N - 1), i0 = Math.floor(fr), f = fr - i0;
          xc[k] = cut; yc[k] = ysA[i0] * (1 - f) + ysA[Math.min(N - 1, i0 + 1)] * f;
          if (cut > 0) P.area(ctx, C, xc, yc, { color: c.gold, alpha: mode === 'dark' ? 0.42 : 0.32 });
          P.path(ctx, C, xsA, ysA, { color: c.purple, width: env.stage ? 3 : 2.2 });
          if (cut <= C.xr[1]) { P.vline(ctx, C, cut, { color: c.gold, width: env.stage ? 2.2 : 1.6 }); P.text(ctx, cutLabel, C.X(cut) + 5, C.y + fs, { font: mono(fs), color: c.gold }); }
          P.text(ctx, label, C.x, C.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
        };
        plotDist(C1, grid.pr, grid.dr, st.r0, 'distance alone: probability per unit r', 'r₀');
        P.text(ctx, 'r / b', C1.x + C1.w, C1.y + C1.h + fs * 2.3, { font: mono(fs - 2), color: c.fg3, align: 'right' });
        plotDist(C2, grid.pt, 180 / NT, st.th0, 'direction alone: probability per unit θ', 'θ₀');
        P.text(ctx, 'θ from the +z axis', C2.x + C2.w, C2.y + C2.h + fs * 2.3, { font: mono(fs - 2), color: c.fg3, align: 'right' });
        // the two separate probabilities, their product, and the probability of both at once
        const prod = pr.Pr * pr.Pt, same = Math.abs(prod - pr.both) < 0.0015;
        const t1 = 'P(r < r₀) × P(θ < θ₀) = ' + pr.Pr.toFixed(3) + ' × ' + pr.Pt.toFixed(3) + ' = ' + prod.toFixed(3);
        const t2 = (same ? '   =   ' : '   ≠   ') + 'P(both) = ' + pr.both.toFixed(3);
        const x0 = narrow ? pad : S.x, f1 = mono(fs + (env.stage ? 1 : 0.5));
        ctx.save(); ctx.font = f1; const w1 = ctx.measureText(t1).width; ctx.restore();
        P.text(ctx, t1, x0, yB, { font: f1, color: c.fg });
        if (narrow) P.text(ctx, t2.trim(), x0, yB + fs * 1.5, { font: f1, color: same ? c.good : c.coral });
        else P.text(ctx, t2, x0 + w1, yB, { font: f1, color: same ? c.good : c.coral });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('pr', pr.Pr.toFixed(4)); ro.set('pt', pr.Pt.toFixed(4)); ro.set('both', pr.both.toFixed(4)); ro.set('prod', prod.toFixed(4));
      }
      function fmtL(L) { return String(+L.toFixed(1)); }
      return {
        set(p) {
          if (p.form) st.form = p.form === 'sum' ? 'sum' : 'product';
          if (p.R && RADIAL[p.R]) st.R = p.R;
          if (p.Y && ANGULAR[p.Y]) st.Y = p.Y;
          if (p.r0 !== undefined) st.r0 = p.r0;
          if (p.th0 !== undefined) st.th0 = p.th0;
          syncControls();
        }
      };
    }
  });

  // ======================================================================
  // q4aRing
  // cfg: { mode: 'single'|'mix', m (single: any real number), traveler (single), amps: {'-2': a, ..., '2': a} (mix), phase (radians, on the m > 0 terms) }
  // set({ mode, m, mTo, dur, cue, amps, phase, traveler }); with mTo, m slides from its current value over dur seconds,
  // starting when lecture cue `cue` begins (scene time), so seeking gives the same picture.
  // ======================================================================
  const MS = [-2, -1, 0, 1, 2];
  QM.sim('q4aRing', {
    title: 'Once around the axis',
    tag: 'AZIMUTHAL WAVE',
    mount(env, cfg) {
      const st = { mode: cfg.mode === 'mix' ? 'mix' : 'single', m: def(cfg.m, 2), traveler: cfg.traveler !== false, amps: {}, phase: def(cfg.phase, 0), T: 0, anim: null };
      MS.forEach(k => { st.amps[k] = cfg.amps ? (cfg.amps[k] !== undefined ? cfg.amps[k] : 0) : (k === 1 ? 1 : 0); });
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 0.9 });
      const groups = { single: [], mix: [] };
      let slM = null, ampSl = {}, phSl = null, segMode = null;
      if (!env.stage) {
        const ctl = env.controls;
        segMode = UI.seg(ctl, { label: 'Show', options: [['single', 'One value of $m$'], ['mix', 'A mixture of $m$ values']], value: st.mode, onChange: v => { st.mode = v; showGroups(); } });
        slM = UI.slider(ctl, { label: 'Exponent $m$ in $e^{im\\phi}$', min: -3, max: 3, step: 0.05, value: st.m, fmt: v => minus(v.toFixed(2)), onInput: v => { st.m = v; st.anim = null; } });
        groups.single.push(slM.el);
        groups.single.push(UI.toggle(ctl, { label: 'Send a traveler around', value: st.traveler, onChange: v => { st.traveler = v; } }).el);
        MS.forEach(k => { ampSl[k] = UI.slider(ctl, { label: 'Amount of $m = ' + minus(String(k)) + '$', min: 0, max: 1, step: 0.05, value: st.amps[k], fmt: v => v.toFixed(2), onInput: v => { st.amps[k] = v; } }); groups.mix.push(ampSl[k].el); });
        phSl = UI.slider(ctl, { label: 'Extra phase on the $m > 0$ terms', min: 0, max: 360, step: 5, value: st.phase * 180 / PI, fmt: v => v.toFixed(0) + '°', onInput: v => { st.phase = v * DEG; } });
        groups.mix.push(phSl.el);
        const row = UI.row(ctl);
        const preset = (lbl, a, ph) => UI.button(row, { label: lbl, onClick: () => { MS.forEach(k => { st.amps[k] = a[k] || 0; ampSl[k].set(st.amps[k], true); }); st.phase = ph || 0; phSl.set(st.phase * 180 / PI, true); } });
        preset('e^(iφ)', { 1: 1 }); preset('cos φ', { '-1': 1, 1: 1 }); preset('cos 2φ', { '-2': 1, 2: 1 }); preset('1 + 2cos φ', { '-1': 1, 0: 1, 1: 1 });
        groups.mix.push(row);
        UI.msg(ctl, 'The ring is a circle around the $z$ axis, seen from above. With one value of $m$, the distance from the gray circle shows $\\cos m\\phi$, the real part of $e^{im\\phi}$, and the color shows its phase. With a mixture, the bulge shows $|\\Phi|^2$, the color shows the phase of $\\Phi$, and the arrows show the probability current around the ring.');
        showGroups();
      }
      function showGroups() { ['single', 'mix'].forEach(k => groups[k].forEach(el => { el.style.display = k === st.mode ? '' : 'none'; })); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'm', label: '$m$' }, { key: 'ret', label: '$e^{2\\pi i m}$' }, { key: 'jump', label: '$|\\Phi(2\\pi) - \\Phi(0)|$' }, { key: 'lz', label: '$L_z$' }, { key: 'avg', label: '$\\langle L_z\\rangle$' }]);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function mAt(T) {
        const A = st.anim;
        if (!A) return st.m;
        return A.from + (A.to - A.from) * U.easeInOut((T - A.t0) / A.dur);
      }
      const curM = () => mAt(st.T);
      function mixState() {
        let N = 0; MS.forEach(k => { N += st.amps[k] * st.amps[k]; });
        if (N < 1e-12) N = 1;
        const c = MS.map(k => { const a = st.amps[k] / Math.sqrt(N), ph = k > 0 ? st.phase : 0; return [k, a * Math.cos(ph), a * Math.sin(ph)]; });
        const Pm = c.map(([k, re, im]) => re * re + im * im);
        let avg = 0; c.forEach(([k], i) => { avg += k * Pm[i]; });
        const at = phi => { // Φ√(2π) and dΦ/dφ √(2π)
          let re = 0, im = 0, dre = 0, dim_ = 0;
          c.forEach(([k, cr, ci]) => { const ca = Math.cos(k * phi), sa = Math.sin(k * phi), vr = cr * ca - ci * sa, vi = cr * sa + ci * ca; re += vr; im += vi; dre += -k * vi; dim_ += k * vr; });
          return { re: re, im: im, rho: re * re + im * im, j: re * dim_ - im * dre };
        };
        return { Pm: Pm, avg: avg, at: at };
      }
      function draw() {
        fitStage(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12.5, narrow = w < 560;
        const mix = st.mode === 'mix';
        const cx = narrow ? w / 2 : w * 0.27, cy = narrow ? h * 0.3 : h * (mix ? 0.47 : 0.5);
        const R0 = mix ? Math.min(narrow ? w * 0.26 : w * 0.165, narrow ? h * 0.2 : h * 0.27) : Math.min(narrow ? w * 0.3 : w * 0.18, narrow ? h * 0.24 : h * 0.32);
        const pcol = ph => P.phaseColor(ph, mode);
        const XY = (p, r) => [cx + r * Math.cos(p), cy - r * Math.sin(p)];
        // right-hand panel frame
        const px0 = narrow ? w * 0.08 : w * 0.58, pw = narrow ? w * 0.84 : w * 0.39, py0 = narrow ? h * 0.62 : h * 0.16, ph_ = narrow ? h * 0.3 : h * 0.62;
        if (st.mode === 'single') {
          const m = curM(), A = R0 * 0.26, n = 360;
          ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.stroke(); ctx.restore();
          const rad = p => R0 + A * Math.cos(m * p);
          ctx.save(); ctx.lineWidth = env.stage ? 5 : 3.5; ctx.lineCap = 'butt';
          for (let i = 0; i < n; i++) {
            const p0 = TAU * i / n, p1 = TAU * (i + 1) / n - (i === n - 1 ? 1e-9 : 0), a = XY(p0, rad(p0)), b = XY(p1, rad(p1));
            ctx.strokeStyle = pcol(m * p0); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
          ctx.restore();
          // the starting line, and the mismatch after one trip when m is not a whole number
          ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + R0 - A - fs, cy); ctx.lineTo(cx + R0 + A + fs, cy); ctx.stroke(); ctx.restore();
          P.text(ctx, 'φ = 0', cx + R0 + A + fs * 1.4, cy + fs * 0.35, { font: mono(fs - 1), color: c.fg3 });
          const r0 = rad(0), r1 = rad(TAU), whole = Math.abs(m - Math.round(m)) < 0.005, gap = Math.abs(r1 - r0);
          if (!whole) {
            ctx.save(); ctx.strokeStyle = c.coral; ctx.lineWidth = env.stage ? 6 : 4; ctx.beginPath(); ctx.moveTo(cx + r0, cy); ctx.lineTo(cx + r1, cy + (gap < 3 ? 0 : 0)); ctx.stroke(); ctx.restore();
            P.dot(ctx, cx + r0, cy, { r: env.stage ? 7 : 5, color: pcol(0), ring: c.bg, ringWidth: 2 });
            P.dot(ctx, cx + r1, cy, { r: env.stage ? 7 : 5, color: pcol(m * TAU), ring: c.bg, ringWidth: 2 });
          }
          // a traveler going once around, and its phase arrow
          const tp = st.traveler ? (1.15 * st.T) % TAU : null;
          if (tp !== null) { const q = XY(tp, rad(tp)); P.dot(ctx, q[0], q[1], { r: env.stage ? 10 : 7, color: pcol(m * tp), ring: c.bg, ringWidth: 2 }); }
          // right panel: the phase arrow of e^{imφ} at the traveler, then the unrolled real part over one trip
          const pcx = px0 + pw * 0.22, pcy = py0 + ph_ * 0.2, pr_ = Math.min(pw * 0.17, ph_ * 0.19);
          ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pcx, pcy, pr_, 0, TAU); ctx.stroke(); ctx.restore();
          const pa = m * (tp === null ? 0 : tp);
          P.arrow(ctx, pcx, pcy, pcx + pr_ * Math.cos(pa), pcy - pr_ * Math.sin(pa), { color: pcol(pa), width: env.stage ? 4 : 3 });
          P.text(ctx, 'the arrow e^(imφ)', pcx + pr_ + fs, pcy - fs * 0.4, { font: lab(fs), color: c.fg2 });
          P.text(ctx, tp === null ? '' : 'turns m times per trip', pcx + pr_ + fs, pcy + fs * 1.0, { font: lab(fs - 1), color: c.fg3 });
          const F = P.frame(px0 + fs * 2, py0 + ph_ * 0.5, pw - fs * 3, ph_ * 0.42, [0, TAU], [-1.25, 1.25]);
          P.grid(ctx, F, c, { font: fs - 1.5, yticks: [-1, 0, 1], xticks: [0, PI / 2, PI, 3 * PI / 2, TAU], fmtX: P.fmtPi(2), fmtY: v => minus(String(v)) });
          P.fn(ctx, F, p => Math.cos(m * p), { color: c.purple, width: env.stage ? 3 : 2.2 });
          P.dot(ctx, F.X(0), F.Y(1), { r: env.stage ? 7 : 5, color: c.fg, ring: c.bg });
          P.dot(ctx, F.X(TAU), F.Y(Math.cos(m * TAU)), { r: env.stage ? 7 : 5, color: whole ? c.good : c.coral, ring: c.bg });
          if (!whole) P.vline(ctx, F, TAU, { color: c.coral, width: env.stage ? 3 : 2, y0: Math.min(1, Math.cos(m * TAU)), y1: Math.max(1, Math.cos(m * TAU)) });
          P.text(ctx, 'cos mφ over one trip', F.x, F.y - fs * 0.7, { font: lab(fs), color: c.fg2 });
          P.text(ctx, 'φ', F.x + F.w, F.y + F.h + fs * 2.4, { font: mono(fs - 1), color: c.fg3, align: 'right' });
          const msg = 'm = ' + minus(m.toFixed(2)) + (whole ? ': the wave joins itself' : ': a jump at φ = 0');
          P.text(ctx, msg, narrow ? w / 2 : cx, narrow ? cy + R0 + A + fs * 2.4 : h - (env.stage ? 22 : 14), { font: lab(fs + 2), color: whole ? c.good : c.coral, align: 'center' });
          const ret = [Math.cos(TAU * m), Math.sin(TAU * m)];
          ro.set('m', minus(m.toFixed(2))); ro.set('ret', minus(ret[0].toFixed(3)) + (ret[1] < 0 ? ' − ' : ' + ') + Math.abs(ret[1]).toFixed(3) + 'i');
          ro.set('jump', (2 * Math.abs(Math.sin(PI * m))).toFixed(3)); ro.set('lz', whole ? minus(String(Math.round(m))) + ' ħ' : 'not allowed'); ro.set('avg', whole ? minus(String(Math.round(m))) + ' ħ' : '—');
        } else {
          const M = mixState(), N = 240, vals = [];
          let rmax = 1e-9, jmax = 1e-9;
          for (let i = 0; i <= N; i++) { const p = TAU * i / N, v = M.at(p); vals.push(v); rmax = Math.max(rmax, v.rho); jmax = Math.max(jmax, Math.abs(v.j)); }
          const Rin = R0 * 0.55, B = R0 * 0.62;
          ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, Rin, 0, TAU); ctx.stroke(); ctx.restore();
          // density bulge, filled, with a rim colored by the phase of Φ
          ctx.save(); ctx.beginPath();
          vals.forEach((v, i) => { const q = XY(TAU * i / N, Rin + B * v.rho / rmax); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
          ctx.closePath(); ctx.moveTo(cx + Rin, cy); ctx.arc(cx, cy, Rin, 0, TAU, true);
          ctx.fillStyle = c.purple; ctx.globalAlpha = mode === 'dark' ? 0.28 : 0.18; ctx.fill('evenodd'); ctx.restore();
          ctx.save(); ctx.lineWidth = env.stage ? 4 : 3;
          for (let i = 0; i < N; i++) {
            const a = XY(TAU * i / N, Rin + B * vals[i].rho / rmax), b = XY(TAU * (i + 1) / N, Rin + B * vals[i + 1].rho / rmax);
            ctx.strokeStyle = vals[i].rho / rmax < 0.01 ? c.fg3 : pcol(Math.atan2(vals[i].im, vals[i].re)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
          ctx.restore();
          // probability current around the ring: arrows that drift with the average circulation
          // the current j = Im(Φ* dΦ/dφ) is m|Φ|² for a single m; arrows are tangent, centered on their spot, and capped
          const K = R0 * 0.085, drift = 0.35 * M.avg * st.T, Rj = Rin + B + fs * 1.4, cap = R0 * 0.3;
          for (let k = 0; k < 18; k++) {
            const p = TAU * k / 18 + drift, v = M.at(p), len = Math.max(-cap, Math.min(cap, K * v.j));
            if (Math.abs(len) < 3) continue;
            const a = XY(p, Rj), t = [-Math.sin(p), -Math.cos(p)];
            P.arrow(ctx, a[0] - t[0] * len / 2, a[1] - t[1] * len / 2, a[0] + t[0] * len / 2, a[1] + t[1] * len / 2, { color: c.gold, width: env.stage ? 3 : 2.2, head: env.stage ? 11 : 8 });
          }
          P.text(ctx, M.avg > 0.005 ? 'net flow: counterclockwise' : M.avg < -0.005 ? 'net flow: clockwise' : 'no net flow', narrow ? w / 2 : cx, narrow ? cy + R0 + fs * 3 : h - (env.stage ? 22 : 14), { font: lab(fs + 1), color: c.gold, align: 'center' });
          // bars: the probability of each L_z = mħ
          const F = P.frame(px0 + fs * 2, py0 + fs * 2, pw - fs * 3, ph_ * 0.72, [-2.7, 2.7], [0, 1.1]);
          P.grid(ctx, F, c, { font: fs - 1.5, yticks: [0, 0.5, 1], xticks: false });
          const bw = F.w / 5 * 0.55;
          MS.forEach((k, i) => {
            const pv = M.Pm[i], x = F.X(k);
            if (pv > 1e-6) ctx.save(), ctx.fillStyle = c.purple, ctx.fillRect(x - bw / 2, F.Y(pv), bw, F.Y(0) - F.Y(pv)), ctx.restore();
            P.text(ctx, minus(String(k)), x, F.y + F.h + fs * 1.5, { font: mono(fs), color: c.fg2, align: 'center' });
            if (pv > 0.0005) P.text(ctx, pv.toFixed(3), x, F.Y(pv) - fs * 0.5, { font: mono(fs - 1), color: c.fg, align: 'center' });
          });
          P.text(ctx, 'probability of L_z = mħ', F.x, F.y - fs * 0.8, { font: lab(fs), color: c.fg2 });
          P.text(ctx, 'm', F.x + F.w, F.y + F.h + fs * 3, { font: mono(fs - 1), color: c.fg3, align: 'right' });
          P.text(ctx, '⟨L_z⟩ = ' + minus(M.avg.toFixed(3)) + ' ħ', F.x, F.y + F.h + fs * 4.4, { font: mono(fs + 1), color: c.fg });
          ro.set('m', 'mixture'); ro.set('ret', '—'); ro.set('jump', '0'); ro.set('lz', 'not sharp unless one m'); ro.set('avg', minus(M.avg.toFixed(3)) + ' ħ');
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
      }
      return {
        set(p, s) {
          if (p.mode) { st.mode = p.mode === 'mix' ? 'mix' : 'single'; if (segMode) { segMode.set(st.mode, true); showGroups(); } }
          if (p.m !== undefined) { st.m = p.m; st.anim = null; if (slM) slM.set(st.m, true); }
          if (p.mTo !== undefined) {
            const t0 = (s && s.cues && p.cue !== undefined && s.cues[p.cue] !== undefined ? s.cues[p.cue] : st.T) + (p.delay || 0);
            st.anim = { from: mAt(t0), to: p.mTo, t0: t0, dur: p.dur || 2 };
            st.m = p.mTo;
          }
          if (p.amps) MS.forEach(k => { st.amps[k] = p.amps[k] !== undefined ? p.amps[k] : 0; if (ampSl[k]) ampSl[k].set(st.amps[k], true); });
          if (p.phase !== undefined) { st.phase = p.phase; if (phSl) phSl.set(st.phase * 180 / PI, true); }
          if (p.traveler !== undefined) st.traveler = !!p.traveler;
        }
      };
    }
  });

  // ======================================================================
  // q4aLegendre
  // cfg: { l, parity: 'even'|'odd' };  set({ l, lTo, dur, cue, parity }) — lTo slides l over dur seconds from the start of cue `cue`.
  // Coefficients: a_{k+2} = [k(k+1) − l(l+1)] a_k / ((k+1)(k+2)), starting from a_0 = 1 (even) or a_1 = 1 (odd).
  // The value at the north pole is the sum of the coefficients; the sim shows the partial sums up to N = 2×10⁵.
  // The solution Θ(θ) is integrated in t = ln tan(θ/2), where the equation becomes Θ_tt = −l(l+1) sech²(t) Θ (regular),
  // from the equator (t = 0) toward the pole, then mirrored by parity.
  // ======================================================================
  QM.sim('q4aLegendre', {
    title: 'A series that must stop',
    tag: 'LEGENDRE’S EQUATION',
    mount(env, cfg) {
      const st = { l: def(cfg.l, 2.3), parity: cfg.parity === 'odd' ? 'odd' : 'even', T: 0, anim: null };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 0.8 });
      const KMAX = 200000;
      let cacheKey = '', data = null;
      function lAt(T) { const A = st.anim; if (!A) return st.l; return A.from + (A.to - A.from) * U.easeInOut((T - A.t0) / A.dur); }
      function compute(l) {
        const key = l.toFixed(5) + st.parity;
        if (key === cacheKey) return data;
        cacheKey = key;
        const lam = l * (l + 1), k0 = st.parity === 'even' ? 0 : 1;
        // coefficients and partial sums at x = 1
        const bars = [], sums = [];
        let a = 1, S = 0, nextLog = 0;
        for (let k = k0; k <= KMAX; k += 2) {
          if (k <= 24) bars.push([k, a]);
          S += a;
          const lg = Math.log10(Math.max(1, k));
          if (lg >= nextLog) { sums.push([lg, S]); nextLog += 0.04; }
          a = a * (k * (k + 1) - lam) / ((k + 1) * (k + 2));
        }
        sums.push([Math.log10(KMAX), S]);
        // k a_k far out (it settles to a constant when the series does not stop)
        let ak = 1;
        for (let k = k0; k < 1000; k += 2) ak = ak * (k * (k + 1) - lam) / ((k + 1) * (k + 2));
        const lk = (st.parity === 'even' ? 1000 : 1001);
        // the solution between the poles
        const h = 0.01, tmin = -7.5, pts = [];
        let t = 0, y = st.parity === 'even' ? 1 : 0, v = st.parity === 'even' ? 0 : -1;
        const f = (tt, yy) => -lam * yy / (Math.cosh(tt) * Math.cosh(tt));
        pts.push([90, y]);
        while (t > tmin) {
          const hh = -h, k1y = v, k1v = f(t, y), k2y = v + hh / 2 * k1v, k2v = f(t + hh / 2, y + hh / 2 * k1y), k3y = v + hh / 2 * k2v, k3v = f(t + hh / 2, y + hh / 2 * k2y), k4y = v + hh * k3v, k4v = f(t + hh, y + hh * k3y);
          y += hh / 6 * (k1y + 2 * k2y + 2 * k3y + k4y); v += hh / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); t += hh;
          pts.push([2 * Math.atan(Math.exp(t)) / DEG, y]);
        }
        const whole = Math.abs(l - Math.round(l)) < 1e-4 && Math.round(l) >= 0 && (Math.round(l) % 2 === (st.parity === 'even' ? 0 : 1));
        let zeros = 0; for (let i = 1; i < pts.length; i++) if (pts[i][1] * pts[i - 1][1] < 0) zeros++;
        zeros = 2 * zeros + (st.parity === 'odd' ? 1 : 0);
        data = { l: l, lam: lam, bars: bars, sums: sums, S: S, kak: lk * ak, pts: pts, slope: v, whole: whole, stopAt: whole ? Math.round(l) : null, zeros: zeros };
        return data;
      }
      let slL = null, segP = null;
      if (!env.stage) {
        const ctl = env.controls;
        slL = UI.slider(ctl, { label: 'The number $l$ in $l(l+1)$', min: 0, max: 6, step: 0.01, value: st.l, fmt: v => v.toFixed(2), onInput: v => { st.l = v; st.anim = null; } });
        segP = UI.seg(ctl, { label: 'Series', options: [['even', 'Even: $a_0 = 1$, $a_1 = 0$'], ['odd', 'Odd: $a_0 = 0$, $a_1 = 1$']], value: st.parity, onChange: v => { st.parity = v; } });
        const row = UI.row(ctl);
        [2, 2.5, 3, 4].forEach(v => UI.button(row, { label: 'l = ' + v, onClick: () => { st.l = v; st.anim = null; slL.set(v, true); } }));
        UI.msg(ctl, 'Left: the coefficients $a_k$ of the series, from the recursion. Lower left: the sum of the first $N$ coefficients, which is the series at the north pole ($x = 1$), against $N$ on a logarithmic scale. Right: the solution $\\Theta(\\theta)$ from pole to pole.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'l', label: '$l$' }, { key: 'lam', label: '$l(l+1)$' }, { key: 'stop', label: 'series stops after' }, { key: 'kak', label: '$k\\,a_k$ at $k \\approx 1000$' }, { key: 'sum', label: 'sum of $2\\times10^5$ terms' }, { key: 'z', label: 'zeros of $\\Theta$' }]);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12.5, narrow = w < 560, pad = env.stage ? 30 : 16;
        const l = lAt(st.T), D = compute(l);
        // layout
        let FB, FS, FT;
        if (!narrow) {
          const lw = w * 0.42, top = pad + fs * 5, hh = (h - top - pad - fs * 6.5) / 2;
          FB = P.frame(pad + fs * 2.4, top, lw - fs * 2.4, hh, [-1, 25], [-1.25, 1.25]);
          FS = P.frame(pad + fs * 2.4, top + hh + fs * 4.6, lw - fs * 2.4, hh, [0, Math.log10(KMAX)], [-8, 8]);
          FT = P.frame(lw + pad * 2 + fs * 2, top, w - lw - pad * 3 - fs * 2, h - top - pad - fs * 4.2, [0, 180], [-4, 4]);
        } else {
          const top = pad + fs * 3, hh = (h - top - pad - fs * 11) / 3;
          FB = P.frame(pad + fs * 2.4, top, w - 2 * pad - fs * 2.4, hh, [-1, 25], [-1.25, 1.25]);
          FS = P.frame(pad + fs * 2.4, top + hh + fs * 4.2, w - 2 * pad - fs * 2.4, hh, [0, Math.log10(KMAX)], [-8, 8]);
          FT = P.frame(pad + fs * 2.4, top + 2 * hh + fs * 8.4, w - 2 * pad - fs * 2.4, hh, [0, 180], [-4, 4]);
        }
        const good = c.good, bad = c.coral;
        P.text(ctx, 'l = ' + l.toFixed(2) + '     l(l + 1) = ' + D.lam.toFixed(2) + '     ' + (st.parity === 'even' ? 'even series' : 'odd series'), pad, pad + fs * 0.9, { font: mono(fs + 1), color: c.fg });
        P.text(ctx, D.whole ? 'the series stops after x' + supStr(D.stopAt) + ': a polynomial, finite at both poles' : 'the series never stops: the solution is infinite at the poles', pad, pad + fs * 2.3, { font: lab(fs + 1), color: D.whole ? good : bad });
        // coefficients
        P.grid(ctx, FB, c, { font: fs - 1.5, yticks: [-1, 0, 1], xticks: [0, 4, 8, 12, 16, 20, 24], fmtY: v => minus(String(v)) });
        P.text(ctx, 'coefficients aₖ', FB.x, FB.y - fs * 0.7, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'k', FB.x + FB.w, FB.y + FB.h + fs * 2.3, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        const bw = FB.w / 26 * 1.3;
        D.bars.forEach(([k, a]) => {
          if (Math.abs(a) < 1e-12) { P.dot(ctx, FB.X(k), FB.Y(0), { r: env.stage ? 3.5 : 2.5, color: c.fg3, ring: false }); return; }
          const top = U.clamp(a, -1.25, 1.25), x = FB.X(k) - bw / 2;
          ctx.save(); ctx.fillStyle = a > 0 ? c.purple : c.teal; ctx.fillRect(x, Math.min(FB.Y(0), FB.Y(top)), bw, Math.abs(FB.Y(top) - FB.Y(0))); ctx.restore();
          if (Math.abs(a) > 1.25) P.text(ctx, minus(a.toFixed(2)), FB.X(k) + bw * 0.7, a > 0 ? FB.y + fs * 0.9 : FB.y + FB.h - fs * 0.3, { font: mono(fs - 2), color: c.fg2 });
        });
        // partial sums at the north pole
        P.grid(ctx, FS, c, { font: fs - 1.5, yticks: [-8, -4, 0, 4, 8], xticks: [0, 1, 2, 3, 4, 5], fmtX: v => (v === 0 ? '1' : '10' + supStr(v)), fmtY: v => minus(String(v)) });
        P.text(ctx, 'value at the north pole: sum of the first N coefficients', FS.x, FS.y - fs * 0.7, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'N', FS.x + FS.w, FS.y + FS.h + fs * 2.3, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        P.path(ctx, FS, D.sums.map(p => p[0]), D.sums.map(p => p[1]), { color: D.whole ? good : bad, width: env.stage ? 3 : 2.2 });
        // the solution between the poles
        P.grid(ctx, FT, c, { font: fs - 1.5, yticks: [-4, -2, 0, 2, 4], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°', fmtY: v => minus(String(v)) });
        P.text(ctx, 'the solution Θ(θ), north pole to south pole', FT.x, FT.y - fs * 0.7, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'θ', FT.x + FT.w, FT.y + FT.h + fs * 2.3, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        const sgn = st.parity === 'even' ? 1 : -1, xs = [], ys = [];
        for (let i = D.pts.length - 1; i >= 0; i--) { xs.push(D.pts[i][0]); ys.push(D.pts[i][1]); }
        for (let i = 1; i < D.pts.length; i++) { xs.push(180 - D.pts[i][0]); ys.push(sgn * D.pts[i][1]); }
        P.path(ctx, FT, xs, ys, { color: c.purple, width: env.stage ? 3 : 2.4 });
        [0, 180].forEach((x, i) => P.vline(ctx, FT, x, { color: c.fg3, width: 1.2 }));
        P.text(ctx, 'north pole', FT.X(0), FT.y + FT.h + fs * 3.6, { font: mono(fs - 2), color: c.fg3, align: 'left' });
        P.text(ctx, 'south pole', FT.X(180), FT.y + FT.h + fs * 3.6, { font: mono(fs - 2), color: c.fg3, align: 'right' });
        if (!D.whole) {
          // the curve keeps going: Θ ≈ A + B ln tan(θ/2) near the north pole, with B = the final slope
          const upN = D.slope < 0, upS = sgn * (upN ? 1 : -1) > 0;
          const arrow = (x, up) => P.arrow(ctx, FT.X(x), FT.Y(up ? 2.6 : -2.6), FT.X(x), FT.Y(up ? 3.9 : -3.9), { color: bad, width: env.stage ? 3 : 2.2, head: env.stage ? 12 : 9 });
          arrow(4, upN); arrow(176, upS);
          P.text(ctx, '→ ∞', FT.X(9), FT.Y(upN ? 3.4 : -3.4), { font: mono(fs), color: bad });
          P.text(ctx, '∞ ←', FT.X(171), FT.Y(upS ? 3.4 : -3.4), { font: mono(fs), color: bad, align: 'right' });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('l', l.toFixed(2)); ro.set('lam', D.lam.toFixed(3)); ro.set('stop', D.whole ? 'k = ' + D.stopAt : 'never');
        ro.set('kak', D.whole ? '0' : minus(D.kak.toFixed(3))); ro.set('sum', minus(D.S.toFixed(3))); ro.set('z', D.whole ? String(D.stopAt) : String(D.zeros));
      }
      function supStr(n) { const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'; return String(n).split('').map(ch => sup[+ch] || ch).join(''); }
      return {
        set(p, s) {
          if (p.parity) { st.parity = p.parity === 'odd' ? 'odd' : 'even'; if (segP) segP.set(st.parity, true); }
          if (p.l !== undefined) { st.l = p.l; st.anim = null; if (slL) slL.set(st.l, true); }
          if (p.lTo !== undefined) {
            const t0 = (s && s.cues && p.cue !== undefined && s.cues[p.cue] !== undefined ? s.cues[p.cue] : st.T) + (p.delay || 0);
            st.anim = { from: lAt(t0), to: p.lTo, t0: t0, dur: p.dur || 2 };
            st.l = p.lTo;
          }
        }
      };
    }
  });
})();
