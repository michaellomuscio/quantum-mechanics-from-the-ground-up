/* Part III, Unit 2, lessons 2.7 to 2.12 (edition 2): simulations. Natural units ħ = m = 1 unless a sim says otherwise.
   q2bCarpet   a packet in the infinite well: its density at every moment (a quantum carpet), collapse and revival
   q2bMinimum  a smooth potential and its Taylor parabola at a minimum, with classical motion in both
   q2bClassical the oscillator density |ψn|² against the classical density, with the forbidden tails shaded
   q2bCoherent a coherent state: its label α turning in the complex plane, the packet, and its rung probabilities
   q2bPacket   a free-particle packet built from a chosen weight φ(k), evolved exactly, with a Plancherel check */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // Two-stop color ramps for density images: background → brand purple → a high-contrast end.
  const RAMPS = {
    dark: [[10, 10, 11], [123, 47, 190], [236, 226, 248]],
    light: [[255, 255, 255], [169, 107, 219], [58, 15, 90]]
  };
  // "T" with a subscript, right-aligned at (x, y) on a canvas: tsub(ctx, '¼ T', 'rev', ...)
  function tsub(ctx, main, sub, x, y, o) {
    const f1 = P.fonts.mono(o.size), f2 = P.fonts.mono(Math.round(o.size * 0.72));
    ctx.save(); ctx.font = f2; const w2 = ctx.measureText(sub).width; ctx.restore();
    P.text(ctx, sub, x, y + o.size * 0.28, { font: f2, color: o.color, align: 'right' });
    P.text(ctx, main, x - w2 - 1, y, { font: f1, color: o.color, align: 'right' });
  }
  function rampColor(mode, v) {
    const R = RAMPS[mode === 'light' ? 'light' : 'dark'];
    const [a, b, f] = v < 0.5 ? [R[0], R[1], v / 0.5] : [R[1], R[2], (v - 0.5) / 0.5];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  // ======================================================================
  // q2bCarpet: a Gaussian packet in the infinite well of width 1, with ħ = m = 1, so E_n = n²π²/2 and
  // T_rev = 2π/E_1 = 4/π. Top: |Ψ(x, t)|² colored by phase. Below: the density at every moment from 0 to
  // T_rev, time running down the page (a quantum carpet), with the return probability |⟨Ψ(0)|Ψ(t)⟩|² beside it.
  // cfg: { x0, sigma, k0, f (time as a fraction of T_rev), autoplay, showReturn (default true),
  //        drive(T, s) → f on the stage (default: f = rate·T, rate = 0.02) }
  // set({ x0, sigma, k0, f, play })
  // ======================================================================
  const CP = { terms: 90, nx: 220, nt: 360, nf: 1600 };
  const cpE = n => n * n * PI * PI / 2;
  const CP_TREV = 4 / PI;
  // basis on the carpet's x grid (cell centers), shared by every instance
  let CP_BASIS = null;
  function cpBasis() {
    if (CP_BASIS) return CP_BASIS;
    CP_BASIS = [];
    for (let n = 1; n <= CP.terms; n++) {
      const row = new Float64Array(CP.nx);
      for (let i = 0; i < CP.nx; i++) row[i] = Math.SQRT2 * Math.sin(n * PI * (i + 0.5) / CP.nx);
      CP_BASIS.push(row);
    }
    return CP_BASIS;
  }
  // c_n = ∫ ψ_n Ψ0 dx for Ψ0 ∝ exp(−(x − x0)²/4σ²) e^{ik0 x}, normalized over the first CP.terms states
  function cpCoeffs(x0, s0, k0) {
    const nf = CP.nf, er = new Float64Array(nf + 1), ei = new Float64Array(nf + 1);
    for (let i = 0; i <= nf; i++) {
      const x = i / nf, w = (i === 0 || i === nf ? 0.5 : 1) / nf, env = Math.exp(-(x - x0) * (x - x0) / (4 * s0 * s0)) * w;
      er[i] = env * Math.cos(k0 * x); ei[i] = env * Math.sin(k0 * x);
    }
    const re = new Float64Array(CP.terms), im = new Float64Array(CP.terms);
    for (let n = 1; n <= CP.terms; n++) {
      let sr = 0, si = 0;
      for (let i = 0; i <= nf; i++) { const b = Math.SQRT2 * Math.sin(n * PI * i / nf); sr += b * er[i]; si += b * ei[i]; }
      re[n - 1] = sr; im[n - 1] = si;
    }
    let s = 0; for (let n = 0; n < CP.terms; n++) s += re[n] * re[n] + im[n] * im[n];
    s = Math.sqrt(s) || 1;
    for (let n = 0; n < CP.terms; n++) { re[n] /= s; im[n] /= s; }
    return { re: re, im: im };
  }
  // Ψ(x, t) on a grid of x values for the coefficients C
  function cpField(C, t, xs) {
    const re = new Float64Array(xs.length), im = new Float64Array(xs.length);
    for (let n = 1; n <= CP.terms; n++) {
      const cr0 = C.re[n - 1], ci0 = C.im[n - 1];
      if (cr0 * cr0 + ci0 * ci0 < 1e-12) continue;
      const ph = -cpE(n) * t, c = Math.cos(ph), s = Math.sin(ph), ar = cr0 * c - ci0 * s, ai = cr0 * s + ci0 * c;
      for (let i = 0; i < xs.length; i++) { const b = Math.SQRT2 * Math.sin(n * PI * xs[i]); re[i] += ar * b; im[i] += ai * b; }
    }
    return { re: re, im: im };
  }
  function cpReturn(C, t) { // |Σ |c_n|² e^{−iE_n t}|²
    let r = 0, i = 0;
    for (let n = 1; n <= CP.terms; n++) { const p = C.re[n - 1] * C.re[n - 1] + C.im[n - 1] * C.im[n - 1]; const ph = -cpE(n) * t; r += p * Math.cos(ph); i += p * Math.sin(ph); }
    return r * r + i * i;
  }

  QM.sim('q2bCarpet', {
    title: 'Collapse and revival in the well',
    tag: 'QUANTUM CARPET',
    mount(env, cfg) {
      const st = { x0: cfg.x0 !== undefined ? cfg.x0 : 0.3, sigma: cfg.sigma !== undefined ? cfg.sigma : 0.06, k0: cfg.k0 !== undefined ? cfg.k0 : 20, f: cfg.f || 0, playing: cfg.autoplay !== false, speed: 1 };
      const showReturn = cfg.showReturn !== false;
      let C = null, img = null, imgMode = '', dirty = true, lastBuild = -1, clock = 0, ret = null, peak = 1;
      const xs = []; for (let i = 0; i <= 420; i++) xs.push(i / 420);
      function rebuild(mode) {
        C = cpCoeffs(st.x0, st.sigma, st.k0);
        const B = cpBasis(), nx = CP.nx, nt = CP.nt, rows = [];
        let mx = 0;
        ret = new Float64Array(nt);
        const used = [];
        for (let n = 0; n < CP.terms; n++) if (C.re[n] * C.re[n] + C.im[n] * C.im[n] > 1e-12) used.push(n);
        for (let j = 0; j < nt; j++) {
          const t = CP_TREV * j / (nt - 1), re = new Float64Array(nx), im = new Float64Array(nx), row = new Float32Array(nx);
          for (const n of used) {
            const ph = -cpE(n + 1) * t, c = Math.cos(ph), s = Math.sin(ph), ar = C.re[n] * c - C.im[n] * s, ai = C.re[n] * s + C.im[n] * c, b = B[n];
            for (let i = 0; i < nx; i++) { re[i] += ar * b[i]; im[i] += ai * b[i]; }
          }
          for (let i = 0; i < nx; i++) { row[i] = re[i] * re[i] + im[i] * im[i]; if (row[i] > mx) mx = row[i]; }
          rows.push(row);
          ret[j] = cpReturn(C, t);
        }
        peak = mx || 1;
        if (typeof document !== 'undefined') {
          const cvs = document.createElement('canvas'); cvs.width = nx; cvs.height = nt;
          const cx = cvs.getContext('2d'), id = cx.createImageData(nx, nt);
          for (let j = 0; j < nt; j++) for (let i = 0; i < nx; i++) {
            const v = Math.pow(Math.min(1, rows[j][i] / (0.55 * mx)), 0.7), k = 4 * (j * nx + i), col = rampColor(mode, v);
            id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255;
          }
          cx.putImageData(id, 0, 0);
          img = cvs;
        }
        imgMode = mode; dirty = false; lastBuild = clock;
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 11 });
      const ctl = env.controls;
      let sF = null, bp = null;
      if (!env.stage) {
        UI.slider(ctl, { label: 'Starting point $x_0$ (well from 0 to 1)', min: 0.15, max: 0.85, step: 0.01, value: st.x0, fmt: v => v.toFixed(2), onInput: v => { st.x0 = v; dirty = true; } });
        UI.slider(ctl, { label: 'Packet width $\\sigma$', min: 0.03, max: 0.15, step: 0.005, value: st.sigma, fmt: v => v.toFixed(3), onInput: v => { st.sigma = v; dirty = true; } });
        UI.slider(ctl, { label: 'Packet momentum $k_0$', min: -40, max: 40, step: 1, value: st.k0, fmt: v => String(v), onInput: v => { st.k0 = v; dirty = true; } });
        sF = UI.slider(ctl, { label: 'Time $t / T_{\\text{rev}}$', min: 0, max: 1, step: 0.001, value: st.f, fmt: v => v.toFixed(3), onInput: v => { st.f = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 4, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Restart', icon: 'reset', onClick: () => { st.f = 0; if (sF) sF.set(0, true); } });
        UI.msg(ctl, 'The well runs from $x = 0$ to $x = 1$ with $\\hbar = m = 1$, so $E_n = n^2\\pi^2/2$ and $T_{\\text{rev}} = 4/\\pi \\approx 1.273$. The picture below the packet shows the density at every moment, with time running down. The gold line marks the present.');
        UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'density over time', color: QM.col('purple') }, { label: 'return probability', color: QM.col('gold') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'f', label: '$t / T_{\\text{rev}}$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'R', label: 'return probability' }, { key: 'n', label: 'states used' }, { key: 'E', label: '$\\langle H\\rangle / E_1$' }]);
      env.loop(dt => {
        clock += dt;
        if (!env.stage && st.playing && dt > 0) { st.f = (st.f + dt * st.speed * 0.025) % 1; if (sF) sF.set(st.f, true); }
        if (!env.stage) draw();
      });
      function draw() {
        const c = env.colors(), mode = env.mode();
        if (dirty && (clock - lastBuild > 0.12 || !C)) rebuild(mode);
        else if (mode !== imgMode) rebuild(mode);
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const padL = stage ? 96 : 64, padR = stage ? 20 : 12, rightW = showReturn ? Math.round(w * 0.16) : 0, gapR = showReturn ? (stage ? 34 : 22) : 0;
        const topH = Math.round(hh * 0.26), wallW = stage ? 16 : 10;
        const F = P.frame(padL + wallW, stage ? 14 : 10, w - padL - padR - rightW - gapR - 2 * wallW, topH, [0, 1], [0, peak * 1.12]);
        // walls and floor
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.75;
        ctx.fillRect(F.x - wallW, F.y, wallW, F.h); ctx.fillRect(F.x + F.w, F.y, wallW, F.h); ctx.restore();
        P.hline(ctx, F, 0, { color: c.axis, width: 1 });
        const t = st.f * CP_TREV, z = cpField(C, t, xs);
        P.phaseArea(ctx, F, xs, z.re, z.im, { mode: mode, scale: 1, outlineColor: c.fg });
        let ex = 0, w0 = 0; for (let i = 0; i < xs.length; i++) { const p = z.re[i] * z.re[i] + z.im[i] * z.im[i]; ex += p * xs[i]; w0 += p; } ex /= w0 || 1;
        P.vline(ctx, F, ex, { color: c.gold, width: 1.5, y0: 0, y1: F.yr[1] });
        P.text(ctx, '⟨x⟩', F.X(ex) + 6, F.y + fs, { size: fs, color: c.gold, font: P.fonts.mono(fs) });
        // carpet
        const cy = F.y + F.h + (stage ? 30 : 20), ch = hh - cy - (stage ? 40 : 34);
        if (img) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(img, 0, 0, CP.nx, CP.nt, F.x, cy, F.w, ch); ctx.restore(); }
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(F.x + 0.5, cy + 0.5, F.w - 1, ch - 1); ctx.restore();
        const ticks = [[0, '0'], [0.25, '¼ T'], [0.5, '½ T'], [0.75, '¾ T'], [1, 'T']];
        ticks.forEach(([fr, lab]) => {
          const y = cy + ch * fr;
          ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(F.x - wallW - 6, y); ctx.lineTo(F.x - wallW, y); ctx.stroke(); ctx.restore();
          if (fr === 0) P.text(ctx, lab, F.x - wallW - 10, y + fs * 0.35, { font: P.fonts.mono(fs - 1), color: c.fg2, align: 'right' });
          else tsub(ctx, lab, 'rev', F.x - wallW - 10, y + fs * 0.3, { size: fs - 1, color: c.fg2 });
        });
        const yNow = cy + ch * st.f;
        ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 2.5 : 2; ctx.beginPath(); ctx.moveTo(F.x - 4, yNow); ctx.lineTo(F.x + F.w + 4, yNow); ctx.stroke(); ctx.restore();
        P.text(ctx, 'x →', F.x + F.w, cy + ch + fs + 6, { font: P.fonts.mono(fs - 1), color: c.fg3, align: 'right' });
        P.text(ctx, 'time ↓', F.x, cy + ch + fs + 6, { font: P.fonts.mono(fs - 1), color: c.fg3 });
        // return probability beside the carpet, sharing its time axis
        const Rnow = cpReturn(C, t);
        if (showReturn && ret) {
          const R = P.frame(F.x + F.w + wallW + gapR, cy, rightW, ch, [0, 1], [1, 0]);
          ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
          [0, 0.5, 1].forEach(v => { ctx.beginPath(); ctx.moveTo(R.X(v) + 0.5, R.y); ctx.lineTo(R.X(v) + 0.5, R.y + R.h); ctx.stroke(); });
          ctx.restore();
          const ys = new Float64Array(CP.nt), vs = new Float64Array(CP.nt);
          for (let j = 0; j < CP.nt; j++) { ys[j] = j / (CP.nt - 1); vs[j] = ret[j]; }
          ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 2.5 : 2; ctx.lineJoin = 'round'; ctx.beginPath();
          for (let j = 0; j < CP.nt; j++) { const px = R.X(vs[j]), py = R.Y(ys[j]); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
          ctx.stroke(); ctx.restore();
          P.dot(ctx, R.X(Rnow), R.Y(st.f), { r: stage ? 6 : 4.5, color: c.gold, ring: c.bg });
          P.text(ctx, '0', R.X(0), R.y - 5, { font: P.fonts.tick(fs - 1), color: c.fg3, align: 'center' });
          P.text(ctx, '1', R.X(1), R.y - 5, { font: P.fonts.tick(fs - 1), color: c.fg3, align: 'center' });
          P.text(ctx, 'return', R.x, R.y - (stage ? 46 : 34), { font: P.fonts.label(fs), color: c.fg2 });
          P.text(ctx, 'probability', R.x, R.y - (stage ? 26 : 20), { font: P.fonts.label(fs), color: c.fg2 });
        }
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        let nUsed = 0, Eav = 0;
        for (let n = 0; n < CP.terms; n++) { const p = C.re[n] * C.re[n] + C.im[n] * C.im[n]; if (p > 1e-3) nUsed++; Eav += p * (n + 1) * (n + 1); }
        ro.set('f', st.f.toFixed(3)); ro.set('x', U.fmt(ex, 3)); ro.set('R', Rnow.toFixed(3)); ro.set('n', String(nUsed)); ro.set('E', U.fmt(Eav, 1));
      }
      const api = {
        set(p) {
          ['x0', 'sigma', 'k0'].forEach(k => { if (p[k] !== undefined) { st[k] = p[k]; dirty = true; } });
          if (p.f !== undefined) { st.f = p.f; if (sF) sF.set(p.f, true); }
          if (p.play !== undefined) st.playing = !!p.play;
        },
        frame(s) {
          if (!env.stage) return;
          clock = s.T;
          st.f = U.clamp(cfg.drive ? cfg.drive(s.T, s) : (s.T * (cfg.rate || 0.02)) % 1, 0, 1);
          draw();
        }
      };
      if (env.stage) { rebuild('dark'); }
      return api;
    }
  });
  // ======================================================================
  // q2bMinimum: every smooth minimum looks like a parabola. A classical particle (m = 1) released at rest from
  // x0 + A oscillates in the true potential (purple) and in its Taylor parabola V(x0) + ½V''(x0)(x − x0)² (gold).
  // Bottom panel: both displacements against time. Readouts: k = V''(x0), ω, and the two periods.
  // cfg: { preset: 'lopsided'|'lattice'|'double'|'saturating'|'quartic', presets, A (amplitude), zoom (0..1) }
  // set({ preset, A, zoom })
  // ======================================================================
  const MIN_PRESETS = {
    lopsided: { label: 'Lopsided well', V: x => 6 * Math.pow(1 - Math.exp(-0.7 * x), 2), dV: x => 8.4 * (1 - Math.exp(-0.7 * x)) * Math.exp(-0.7 * x), x0: 0, A: 0.8, Amax: 2.2, win: 3.2, eq: 'V = 6(1 − e^(−0.7x))²' },
    lattice: { label: 'Lattice site', V: x => 3 * Math.pow(Math.sin(x), 2), dV: x => 3 * Math.sin(2 * x), x0: 0, A: 0.6, Amax: 1.45, win: 2.4, eq: 'V = 3 sin²x' },
    double: { label: 'Double well', V: x => Math.pow(x * x - 1, 2), dV: x => 4 * x * (x * x - 1), x0: 1, A: 0.2, Amax: 0.4, win: 2.2, eq: 'V = (x² − 1)²' },
    saturating: { label: 'Saturating well', V: x => 4 * x * x / (x * x + 1.44), dV: x => 8 * 1.44 * x / Math.pow(x * x + 1.44, 2), x0: 0, A: 0.8, Amax: 3, win: 4, eq: 'V = 4x²/(x² + 1.44)' },
    quartic: { label: 'Quartic', V: x => 0.5 * Math.pow(x, 4), dV: x => 2 * x * x * x, x0: 0, A: 1, Amax: 2, win: 2.4, eq: 'V = x⁴/2' }
  };
  // one period of motion released at rest from x0 + A: samples of x at a fixed step, and the period
  function minOrbit(pr, A, k) {
    const x0 = pr.x0, f = x => -pr.dV(x);
    const Test = k > 1e-6 ? 2 * PI / Math.sqrt(k) : 5.244 / Math.max(0.05, A) / Math.sqrt(2 * 0.5);
    const dt = Test / 3000, xs = [];
    let x = x0 + A, v = 0, t = 0, turns = 0, prevV = 0, T = NaN;
    const acc = (xx) => f(xx);
    xs.push(x);
    for (let i = 0; i < 40000; i++) {
      // RK4 for x'' = f(x)
      const k1x = v, k1v = acc(x);
      const k2x = v + 0.5 * dt * k1v, k2v = acc(x + 0.5 * dt * k1x);
      const k3x = v + 0.5 * dt * k2v, k3v = acc(x + 0.5 * dt * k2x);
      const k4x = v + dt * k3v, k4v = acc(x + dt * k3x);
      x += dt * (k1x + 2 * k2x + 2 * k3x + k4x) / 6; v += dt * (k1v + 2 * k2v + 2 * k3v + k4v) / 6; t += dt;
      xs.push(x);
      if (i > 2 && prevV * v < 0) { turns++; if (turns === 2) { const fr = prevV / (prevV - v); T = t - dt + fr * dt; break; } }
      prevV = v;
    }
    return { dt: dt, xs: xs, T: T };
  }
  QM.sim('q2bMinimum', {
    title: 'Every minimum looks like a parabola',
    tag: 'SMALL OSCILLATIONS',
    mount(env, cfg) {
      const list = cfg.presets || ['lopsided', 'lattice', 'double', 'saturating', 'quartic'];
      const st = { preset: cfg.preset || list[0], A: 0, zoom: cfg.zoom !== undefined ? cfg.zoom : 1, playing: cfg.autoplay !== false, tau: 0 };
      let pr, k, w, orbit;
      const trail = [];
      function prep(keepA) {
        pr = MIN_PRESETS[st.preset] || MIN_PRESETS.lopsided;
        if (!keepA) st.A = cfg.A !== undefined && st.preset === (cfg.preset || list[0]) ? cfg.A : pr.A;
        st.A = U.clamp(st.A, 0.02, pr.Amax);
        const h = 1e-3, x0 = pr.x0;
        k = (pr.V(x0 + h) - 2 * pr.V(x0) + pr.V(x0 - h)) / (h * h);
        if (Math.abs(k) < 1e-4) k = 0;
        w = k > 0 ? Math.sqrt(k) : 0;
        orbit = minOrbit(pr, st.A, k);
        st.tau = 0;
      }
      prep(false);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sA = null;
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Potential', options: list.map(key => [key, MIN_PRESETS[key].label]), value: st.preset, onChange: v => { st.preset = v; prep(false); if (sA) { sA.input.max = String(pr.Amax); sA.set(st.A, true); } } });
        sA = UI.slider(ctl, { label: 'Amplitude $A$', min: 0.02, max: pr.Amax, step: 0.01, value: st.A, fmt: v => v.toFixed(2), onInput: v => { st.A = v; prep(true); } });
        UI.slider(ctl, { label: 'Zoom', min: 0.05, max: 1, step: 0.01, value: st.zoom, fmt: v => Math.round(v * 100) + '%', onInput: v => { st.zoom = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Release again', icon: 'reset', onClick: () => { st.tau = 0; } });
        UI.msg(ctl, 'A ball of mass $m = 1$ is released at rest from $x_0 + A$. The purple ball moves in the true potential, the gold ball in the parabola $V(x_0) + \\tfrac12V\'\'(x_0)(x - x_0)^2$. The lower panel shows both displacements against time.');
        UI.legend(env.legendEl, [{ label: 'true potential $V(x)$', color: QM.col('purple') }, { label: 'Taylor parabola', color: QM.col('gold') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'k', label: '$k = V\'\'(x_0)$' }, { key: 'w', label: '$\\omega = \\sqrt{k/m}$' }, { key: 'Th', label: '$2\\pi/\\omega$' }, { key: 'T', label: 'true period' }, { key: 'r', label: 'ratio' }]);
      const xTrue = tau => { if (!isFinite(orbit.T)) return orbit.xs[Math.min(orbit.xs.length - 1, Math.floor(tau / orbit.dt))]; const tt = ((tau % orbit.T) + orbit.T) % orbit.T, i = tt / orbit.dt, j = Math.floor(i), f = i - j; const a = orbit.xs[Math.min(j, orbit.xs.length - 1)], b = orbit.xs[Math.min(j + 1, orbit.xs.length - 1)]; return a + (b - a) * f; };
      const xPar = tau => pr.x0 + st.A * Math.cos(w * tau);
      env.loop(dt => { if (!env.stage && st.playing && dt > 0) st.tau += dt; if (!env.stage) draw(); });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, W = cv.w, H = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const x0 = pr.x0, half = pr.win * st.zoom;
        const V0 = pr.V(x0), par = x => V0 + 0.5 * k * (x - x0) * (x - x0);
        // the energy line sits a little under half way up; zooming shrinks both axes together, as for a parabola
        const E = pr.V(x0 + st.A) - V0, top = Math.max(1e-9, 2.4 * E * st.zoom * st.zoom);
        const padL = stage ? 40 : 24, padR = stage ? 24 : 12;
        const mainH = Math.round((H - (stage ? 40 : 30)) * 0.6);
        const F = P.frame(padL, stage ? 30 : 22, W - padL - padR, mainH - (stage ? 30 : 22), [x0 - half, x0 + half], [-0.06 * top, top]);
        P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xticks: [x0], fmtX: () => 'x₀' });
        P.fn(ctx, F, x => par(x) - V0, { color: c.gold, width: stage ? 3 : 2.5, n: 400 });
        P.fn(ctx, F, x => pr.V(x) - V0, { color: c.purple, width: stage ? 3.5 : 3, n: 400 });
        P.hline(ctx, F, E, { color: c.fg3, width: 1, alpha: 0.8 });
        const xt = xTrue(st.tau), xp = xPar(st.tau);
        if (w > 0) P.dot(ctx, F.X(xp), F.Y(par(xp) - V0), { r: stage ? 9 : 7, color: c.gold, ring: c.bg, ringWidth: 2 });
        P.dot(ctx, F.X(xt), F.Y(pr.V(xt) - V0), { r: stage ? 9 : 7, color: c.purple, ring: c.bg, ringWidth: 2 });
        P.text(ctx, pr.eq, F.x + 4, F.y + fs, { font: P.fonts.mono(fs), color: c.fg2 });
        if (!(k > 0)) P.text(ctx, k < 0 ? 'V″(x₀) < 0: a maximum, no oscillation' : 'V″(x₀) = 0: the expansion starts at x⁴, so there is no parabola', F.x + F.w, F.y + fs, { font: P.fonts.label(fs), color: c.coral, align: 'right' });
        // displacement against time: the last 3 parabola periods (or 12 time units)
        const span = w > 0 ? 3 * 2 * PI / w : 12;
        const G = P.frame(padL, F.y + F.h + (stage ? 56 : 40), W - padL - padR, H - (F.y + F.h + (stage ? 56 : 40)) - (stage ? 34 : 26), [0, span], [-1.25 * st.A, 1.25 * st.A]);
        P.grid(ctx, G, c, { font: fs, yticks: [0], ylabels: false, xticks: false });
        const t0 = st.tau - span, n = 300, xsT = new Float64Array(n), yT = new Float64Array(n), yP = new Float64Array(n);
        for (let i = 0; i < n; i++) { const tt = t0 + span * i / (n - 1); xsT[i] = span * i / (n - 1); yT[i] = tt < 0 ? NaN : xTrue(tt) - x0; yP[i] = tt < 0 ? NaN : xPar(tt) - x0; }
        if (w > 0) P.path(ctx, G, xsT, yP, { color: c.gold, width: stage ? 2.5 : 2 });
        P.path(ctx, G, xsT, yT, { color: c.purple, width: stage ? 3 : 2.5 });
        P.text(ctx, 'x − x₀ against time', G.x + 4, G.y - 6, { font: P.fonts.label(fs), color: c.fg2 });
        P.text(ctx, 'time →', G.x + 4, G.y + G.h + fs + 4, { font: P.fonts.mono(fs - 1), color: c.fg3 });
        P.stamp(ctx, W, H, c, { size: stage ? 15 : 11 });
        ro.set('k', U.fmt(k, 3)); ro.set('w', w > 0 ? U.fmt(w, 3) : '—'); ro.set('Th', w > 0 ? U.fmt(2 * PI / w, 3) : '—');
        ro.set('T', isFinite(orbit.T) ? U.fmt(orbit.T, 3) : '—'); ro.set('r', w > 0 && isFinite(orbit.T) ? U.fmt(orbit.T / (2 * PI / w), 3) : '—');
      }
      const api = {
        set(p) {
          if (p.preset && p.preset !== st.preset) { st.preset = p.preset; prep(false); }
          if (p.A !== undefined) { st.A = p.A; prep(true); }
          if (p.zoom !== undefined) st.zoom = p.zoom;
        },
        frame(s) { if (!env.stage) return; st.tau = s.T; if (cfg.drive) { const q = cfg.drive(s.T, s) || {}; if (q.zoom !== undefined) st.zoom = q.zoom; } draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // q2bClassical: the oscillator density |ψ_n(ξ)|² against the classical density 1/(π√(A² − ξ²)) at the same
  // energy, with ħ = m = ω = 1 (so ξ = x, E_n = n + ½, and the turning points are at ±A = ±√(2n + 1)).
  // The forbidden tails beyond ±A are shaded. "Locally averaged" smooths the density over one central wavelength.
  // cfg: { n, smooth, classical (default true), nmax (default 60) }
  // set({ n, smooth })
  // ======================================================================
  function hoDensity(n, xs) { // the same stable normalized recurrence as QM.num.hoPsi, for many points
    const out = new Float64Array(xs.length), sign = new Int8Array(xs.length);
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      let p0 = Math.pow(PI, -0.25) * Math.exp(-x * x / 2), p1 = p0;
      if (n > 0) { p1 = Math.SQRT2 * x * p0; for (let k = 1; k < n; k++) { const p2 = Math.sqrt(2 / (k + 1)) * x * p1 - Math.sqrt(k / (k + 1)) * p0; p0 = p1; p1 = p2; } }
      out[i] = p1 * p1; sign[i] = p1 > 0 ? 1 : p1 < 0 ? -1 : 0;
    }
    return { d: out, s: sign };
  }
  QM.sim('q2bClassical', {
    title: 'Quantum and classical densities',
    tag: 'CORRESPONDENCE',
    mount(env, cfg) {
      const nmax = cfg.nmax || 60;
      const st = { n: cfg.n !== undefined ? cfg.n : 10, smooth: !!cfg.smooth, classical: cfg.classical !== false };
      let data = null, key = '';
      const NX = 2400;
      function compute() {
        const k = st.n + '|' + st.smooth;
        if (k === key) return;
        key = k;
        const A = Math.sqrt(2 * st.n + 1), L = A + 3.2;
        const xs = new Float64Array(NX); for (let i = 0; i < NX; i++) xs[i] = -L + 2 * L * i / (NX - 1);
        const r = hoDensity(st.n, xs), dx = xs[1] - xs[0];
        let out = 0, tot = 0, x2 = 0, nodes = 0;
        for (let i = 0; i < NX; i++) { tot += r.d[i] * dx; x2 += xs[i] * xs[i] * r.d[i] * dx; if (Math.abs(xs[i]) > A) out += r.d[i] * dx; if (i && r.s[i] * r.s[i - 1] < 0) nodes++; }
        let shown = r.d;
        if (st.smooth && st.n > 0) {
          const win = Math.max(2, Math.round((2 * PI / A) / dx / 2)), pre = new Float64Array(NX + 1);
          for (let i = 0; i < NX; i++) pre[i + 1] = pre[i] + r.d[i];
          shown = new Float64Array(NX);
          for (let i = 0; i < NX; i++) { const a = Math.max(0, i - win), b = Math.min(NX, i + win + 1); shown[i] = (pre[b] - pre[a]) / (b - a); }
        }
        let peak = 0; for (let i = 0; i < NX; i++) peak = Math.max(peak, r.d[i]);
        data = { xs: xs, d: shown, raw: r.d, A: A, L: L, out: out / (tot || 1), x2: x2 / (tot || 1), nodes: nodes, peak: peak };
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let sN = null;
      if (!env.stage) {
        sN = UI.slider(ctl, { label: 'Level $n$', min: 0, max: nmax, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'n − 1', onClick: () => { st.n = Math.max(0, st.n - 1); sN.set(st.n, true); } });
        UI.button(row, { label: 'n + 1', onClick: () => { st.n = Math.min(nmax, st.n + 1); sN.set(st.n, true); } });
        UI.toggle(ctl, { label: 'Locally averaged density', value: st.smooth, onChange: v => { st.smooth = v; } });
        UI.toggle(ctl, { label: 'Classical density', value: st.classical, onChange: v => { st.classical = v; } });
        UI.msg(ctl, 'Units: $\\hbar = m = \\omega = 1$, so $\\xi = x$, $E_n = n + \\tfrac12$, and the classical turning points are at $\\xi = \\pm\\sqrt{2n+1}$. The coral regions are classically forbidden. The local average smooths the density over one wavelength at the center.');
        UI.legend(env.legendEl, [{ label: '$|\\psi_n(\\xi)|^2$', color: QM.col('purple') }, { label: 'classical $1/\\pi\\sqrt{A^2 - \\xi^2}$', color: QM.col('gold') }, { label: 'beyond the turning points', color: QM.col('coral') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'E', label: '$E_n/\\hbar\\omega$' }, { key: 'A', label: 'turning point' }, { key: 'nodes', label: 'nodes' }, { key: 'out', label: 'P(beyond)' }, { key: 'x2', label: '$\\langle\\xi^2\\rangle$' }]);
      env.loop(() => { if (!env.stage) draw(); });
      function draw() {
        compute();
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const D = data, A = D.A;
        const ymax = Math.max(0.02, (st.smooth ? 2.2 / (PI * A) : D.peak) * 1.15);
        const F = P.frame(stage ? 60 : 36, stage ? 30 : 20, w - (stage ? 90 : 54), h - (stage ? 80 : 56), [-D.L, D.L], [0, ymax]);
        const step = D.L > 9 ? 4 : 2, ticks = [];
        for (let t = -Math.floor(D.L / step) * step; t <= D.L; t += step) ticks.push(t);
        P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xticks: ticks, fmtX: v => (v === 0 ? '0' : String(v)) });
        // forbidden tails, shaded
        ctx.save(); F.clip(ctx); ctx.fillStyle = c.coral; ctx.globalAlpha = 0.08;
        ctx.fillRect(F.x, F.y, F.X(-A) - F.x, F.h); ctx.fillRect(F.X(A), F.y, F.x + F.w - F.X(A), F.h); ctx.restore();
        const xs = D.xs, n = xs.length, inner = new Float64Array(n), outer = new Float64Array(n);
        for (let i = 0; i < n; i++) { const isIn = Math.abs(xs[i]) <= A; inner[i] = isIn ? D.d[i] : 0; outer[i] = isIn ? 0 : D.d[i]; }
        P.area(ctx, F, xs, inner, { color: c.purple, alpha: 0.3 });
        P.area(ctx, F, xs, outer, { color: c.coral, alpha: 0.6 });
        P.path(ctx, F, xs, D.d, { color: c.purple, width: stage ? 2.5 : 2 });
        if (st.classical) P.fn(ctx, F, x => 1 / (PI * Math.sqrt(A * A - x * x)), { from: -A * 0.9995, to: A * 0.9995, color: c.gold, width: stage ? 3 : 2.5, n: 900 });
        P.vline(ctx, F, A, { color: c.coral, width: 1.5 }); P.vline(ctx, F, -A, { color: c.coral, width: 1.5 });
        P.text(ctx, 'n = ' + st.n, F.x + 6, F.y + fs + 2, { font: P.fonts.mono(fs + 2), color: c.fg });
        P.text(ctx, 'ξ', F.x + F.w, F.y + F.h + fs + 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        ro.set('E', (st.n + 0.5).toFixed(1)); ro.set('A', U.fmt(A, 3)); ro.set('nodes', String(D.nodes));
        ro.set('out', D.out.toFixed(4)); ro.set('x2', U.fmt(D.x2, 3));
      }
      const api = {
        set(p) { if (p.n !== undefined) { st.n = Math.max(0, Math.min(nmax, Math.round(p.n))); if (sN) sN.set(st.n, true); } if (p.smooth !== undefined) st.smooth = !!p.smooth; },
        frame(s) { if (!env.stage) return; if (cfg.drive) api.set(cfg.drive(s.T, s) || {}); draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // q2bCoherent: a coherent state of the oscillator, with ħ = m = ω = 1 (so ℓ = 1 and one period is 2π).
  // Left: the label α in the complex plane, turning as α(t) = α e^{−iωt}; drag the point to set α at t = 0.
  // Right: the packet in the parabola, colored by phase, with ⟨x⟩ marked. Below (optional): the probability of
  // each rung. A width factor s ≠ 1 replaces the coherent state by a Gaussian of width s/√2 with the same center
  // and momentum: its center still swings classically, but its width breathes and its rung probabilities are no
  // longer Poisson. All of it is analytic: for s = 1, Ψ = π^(−1/4) exp(−(x − √2u)²/2 + i(√2vx − uv − t/2)) with
  // α(t) = u + iv; for s ≠ 1 the width obeys ζ(t) = (ζ0 cos t + i sin t)/(cos t + iζ0 sin t), ζ0 = 1/s².
  // cfg: { alpha: [re, im], s (width factor, default 1), bars (default true), rate (stage: ωt per scene second),
  //        autoplay, range (half-width of the complex plane, default 4.2) }
  // set({ alpha, s, t, play })
  // ======================================================================
  const CO = { nb: 41, nx: 801, L: 9 };
  let CO_BASIS = null;
  function coBasis() {
    if (CO_BASIS) return CO_BASIS;
    const xs = new Float64Array(CO.nx); for (let i = 0; i < CO.nx; i++) xs[i] = -CO.L + 2 * CO.L * i / (CO.nx - 1);
    const B = [];
    for (let n = 0; n < CO.nb; n++) B.push(new Float64Array(CO.nx));
    for (let i = 0; i < CO.nx; i++) {
      const x = xs[i]; let p0 = Math.pow(PI, -0.25) * Math.exp(-x * x / 2), p1 = Math.SQRT2 * x * p0;
      B[0][i] = p0; B[1][i] = p1;
      for (let k = 1; k + 1 < CO.nb; k++) { const p2 = Math.sqrt(2 / (k + 1)) * x * p1 - Math.sqrt(k / (k + 1)) * p0; B[k + 1][i] = p2; p0 = p1; p1 = p2; }
    }
    CO_BASIS = { xs: xs, B: B, dx: xs[1] - xs[0] };
    return CO_BASIS;
  }
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  QM.sim('q2bCoherent', {
    title: 'A coherent state',
    tag: 'COHERENT STATES',
    mount(env, cfg) {
      const a0 = cfg.alpha || [2, 0];
      const st = { a: [a0[0], a0[1]], s: cfg.s || 1, t: 0, playing: cfg.autoplay !== false, drag: false };
      const bars = cfg.bars !== false, R0 = cfg.range || 4.2;
      let probs = null, probKey = '';
      // the state at time t: center, momentum, width parameter ζ (complex), and an evaluator
      function stateAt(t) {
        const u0 = st.a[0], v0 = st.a[1], c = Math.cos(t), sn = Math.sin(t);
        const at = [u0 * c + v0 * sn, v0 * c - u0 * sn];          // α(t) = α e^{−it}
        const xc = Math.SQRT2 * at[0], pc = Math.SQRT2 * at[1];
        const z0 = 1 / (st.s * st.s), zeta = Math.abs(st.s - 1) < 1e-9 ? [1, 0] : cdiv([z0 * c, sn], [c, z0 * sn]);
        return { at: at, xc: xc, pc: pc, zeta: zeta, sx: Math.sqrt(1 / (2 * zeta[0])) };
      }
      function field(S, xs, t) {
        const re = new Float64Array(xs.length), im = new Float64Array(xs.length), Nn = Math.pow(S.zeta[0] / PI, 0.25);
        const coh = Math.abs(st.s - 1) < 1e-9, u = S.at[0], v = S.at[1];
        for (let i = 0; i < xs.length; i++) {
          const d = xs[i] - S.xc;
          const amp = Nn * Math.exp(-0.5 * S.zeta[0] * d * d);
          const ph = coh ? Math.SQRT2 * v * xs[i] - u * v - t / 2 : -0.5 * S.zeta[1] * d * d + S.pc * d;
          re[i] = amp * Math.cos(ph); im[i] = amp * Math.sin(ph);
        }
        return { re: re, im: im };
      }
      // rung probabilities (time independent): Poisson for s = 1, numerical projection otherwise
      function rungs() {
        const key = st.a.join() + '|' + st.s;
        if (key === probKey) return probs;
        probKey = key;
        const m2 = st.a[0] * st.a[0] + st.a[1] * st.a[1], out = new Float64Array(CO.nb);
        if (Math.abs(st.s - 1) < 1e-9) {
          let lp = -m2; for (let n = 0; n < CO.nb; n++) { if (n) lp += Math.log(m2 || 1e-300) - Math.log(n); out[n] = m2 === 0 ? (n === 0 ? 1 : 0) : Math.exp(lp); }
        } else {
          const Bs = coBasis(), S = stateAt(0), f = field(S, Bs.xs, 0);
          for (let n = 0; n < CO.nb; n++) { let r = 0, q = 0; const b = Bs.B[n]; for (let i = 0; i < CO.nx; i++) { r += b[i] * f.re[i]; q += b[i] * f.im[i]; } r *= Bs.dx; q *= Bs.dx; out[n] = r * r + q * q; }
        }
        probs = out;
        return out;
      }
      const cv = env.canvas({ aspect: cfg.aspect || (bars ? 16 / 10 : 16 / 8) });
      const ctl = env.controls;
      let sS = null, bp = null, plane = null;
      if (!env.stage) {
        sS = UI.slider(ctl, { label: 'Width factor $s$', min: 0.5, max: 2, step: 0.05, value: st.s, fmt: v => v.toFixed(2), onInput: v => { st.s = v; st.t = 0; } });
        const row = UI.row(ctl);
        bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Restart', icon: 'reset', onClick: () => { st.t = 0; } });
        UI.button(row, { label: 'Coherent', onClick: () => { st.s = 1; if (sS) sS.set(1, true); st.t = 0; } });
        UI.msg(ctl, 'Drag the gold point to choose $\\alpha$ at $t = 0$ (it snaps to tenths). A width factor of 1 gives the coherent state; other values give a Gaussian of width $s/\\sqrt2$ with the same center and momentum. Units: $\\hbar = m = \\omega = 1$, so $\\ell = 1$, one period is $2\\pi$, $\\langle x\\rangle = \\sqrt2\\,\\Re\\alpha(t)$, and $\\langle p\\rangle = \\sqrt2\\,\\Im\\alpha(t)$.');
        UI.legend(env.legendEl, [{ label: '$\\alpha(t)$', color: QM.col('gold') }, { label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: '$P(n)$', color: QM.col('purple') }]);
        const toLocal = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        cv.canvas.addEventListener('pointerdown', e => {
          if (!plane) return; const [px, py] = toLocal(e);
          if (!plane.inside(px, py)) return;
          st.drag = true; cv.canvas.setPointerCapture(e.pointerId); e.preventDefault(); move(px, py);
        });
        cv.canvas.addEventListener('pointermove', e => { if (st.drag) { const [px, py] = toLocal(e); move(px, py); } });
        cv.canvas.addEventListener('pointerup', () => { st.drag = false; });
        const move = (px, py) => { const R = plane.R; let u = U.clamp(plane.iX(px), -R, R), v = U.clamp(plane.iY(py), -R, R); u = Math.round(u * 10) / 10; v = Math.round(v * 10) / 10; if (Math.hypot(u, v) > 4) { const f = 4 / Math.hypot(u, v); u = Math.round(u * f * 10) / 10; v = Math.round(v * f * 10) / 10; } st.a = [u, v]; st.t = 0; };
        cv.canvas.style.cursor = 'grab';
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $\\omega t$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'p', label: '$\\langle p\\rangle$' }, { key: 'sx', label: '$\\sigma_x$' }, { key: 'E', label: '$\\langle H\\rangle$' }, { key: 'P0', label: '$P(n = 0)$' }]);
      env.loop(dt => { if (!env.stage && st.playing && dt > 0 && !st.drag) st.t += dt * 1.4; if (!env.stage) draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const S = stateAt(st.t), R = Math.max(R0, Math.hypot(st.a[0], st.a[1]) + 0.6);
        // ---- the complex plane ----
        const side = Math.min(h - (stage ? 70 : 50), w * (bars ? 0.33 : 0.36));
        const px0 = stage ? 50 : 24, py0 = (h - side) / 2 - (stage ? 4 : 2);
        const K = P.frame(px0, py0, side, side, [-R, R], [-R, R]);
        plane = { inside: (x, y) => K.inside(x, y), iX: K.iX, iY: K.iY, R: R };
        ctx.save(); ctx.lineWidth = 1;
        for (let k = Math.ceil(-R); k <= Math.floor(R); k++) {
          ctx.strokeStyle = k === 0 ? c.axis : c.grid;
          ctx.beginPath(); ctx.moveTo(K.X(k), K.Y(-R)); ctx.lineTo(K.X(k), K.Y(R)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(K.X(-R), K.Y(k)); ctx.lineTo(K.X(R), K.Y(k)); ctx.stroke();
        }
        ctx.restore();
        P.text(ctx, 'Re α', K.X(R) - 4, K.Y(0) - 8, { font: P.fonts.label(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 'Im α', K.X(0) + 8, K.Y(R) + fs + 2, { font: P.fonts.label(fs), color: c.fg2 });
        const r0 = Math.hypot(st.a[0], st.a[1]);
        ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(K.X(0), K.Y(0), r0 * (K.X(1) - K.X(0)), 0, 2 * PI); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(K.X(S.at[0]), K.Y(S.at[1])); ctx.lineTo(K.X(S.at[0]), K.Y(0)); ctx.stroke(); ctx.restore();
        if (r0 > 0.05) P.arrow(ctx, K.X(0), K.Y(0), K.X(S.at[0]), K.Y(S.at[1]), { color: c.gold, width: stage ? 3.5 : 2.5 });
        P.dot(ctx, K.X(S.at[0]), K.Y(S.at[1]), { r: stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 });
        P.dot(ctx, K.X(S.at[0]), K.Y(0), { r: stage ? 5 : 4, color: c.purple, ring: c.bg });
        // label just outside the tip, on the far side from the origin
        const rr = Math.hypot(S.at[0], S.at[1]) || 1, ux = S.at[0] / rr, uy = S.at[1] / rr;
        P.text(ctx, 'α(t)', K.X(S.at[0]) + ux * 16, K.Y(S.at[1]) - uy * 16 + fs * 0.35, { font: P.fonts.label(fs + 1), color: c.gold, align: ux < -0.3 ? 'right' : ux > 0.3 ? 'left' : 'center' });
        // ---- the packet ----
        const gx = K.x + K.w + (stage ? 70 : 40), gw = w - gx - (stage ? 30 : 16);
        const topH = bars ? Math.round((h - (stage ? 30 : 20)) * 0.6) : h - (stage ? 70 : 50);
        const zmax = Math.max(1 / (st.s * st.s), st.s * st.s), ymax = 1.25 * Math.sqrt(zmax / PI);
        const F = P.frame(gx, stage ? 20 : 14, gw, topH - (stage ? 20 : 14), [-6.2, 6.2], [-0.04 * ymax, ymax]);
        const xs = []; for (let i = 0; i <= 600; i++) xs.push(-6.2 + 12.4 * i / 600);
        P.potential(ctx, F, xs, xs.map(x => 0.5 * x * x * ymax / 20), c, { alpha: mode === 'dark' ? 0.45 : 0.55, base: 0 });
        P.hline(ctx, F, 0, { color: c.axis, width: 1 });
        const f = field(S, xs, st.t);
        P.phaseArea(ctx, F, xs, f.re, f.im, { mode: mode, scale: 1, outlineColor: c.fg });
        P.vline(ctx, F, S.xc, { color: c.gold, width: 1.5, y0: 0, y1: ymax * 0.97 });
        P.text(ctx, '⟨x⟩', F.X(S.xc) + 6, F.y + fs + 2, { font: P.fonts.mono(fs), color: c.gold });
        P.text(ctx, 'x', F.x + F.w, F.y + F.h + fs + 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        // ---- rung probabilities ----
        const pr = rungs();
        if (bars) {
          let top = 0, last = 0; for (let n = 0; n < CO.nb; n++) { top = Math.max(top, pr[n]); if (pr[n] > 1e-4) last = n; }
          const nShow = Math.max(10, Math.min(CO.nb - 1, last + 2));
          const B = P.frame(gx, F.y + F.h + (stage ? 64 : 44), gw, h - (F.y + F.h + (stage ? 64 : 44)) - (stage ? 48 : 46), [-0.7, nShow + 0.7], [0, top * 1.15 || 1]);
          P.hline(ctx, B, 0, { color: c.axis, width: 1 });
          const bw = (B.X(1) - B.X(0)) * 0.7;
          ctx.save(); ctx.fillStyle = c.purple;
          for (let n = 0; n <= nShow; n++) if (pr[n] > 1e-5) ctx.fillRect(B.X(n) - bw / 2, B.Y(pr[n]), bw, B.Y(0) - B.Y(pr[n]));
          ctx.restore();
          const stepL = nShow > 24 ? 5 : nShow > 12 ? 2 : 1;
          for (let n = 0; n <= nShow; n += stepL) P.text(ctx, String(n), B.X(n), B.Y(0) + fs + 2, { font: P.fonts.mono(fs - 1), color: c.fg3, align: 'center' });
          P.text(ctx, Math.abs(st.s - 1) < 1e-9 ? 'P(n): Poisson, mean |α|²' : 'P(n): not Poisson', B.x, B.y - 6, { font: P.fonts.label(fs), color: c.fg2 });
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        const E = 0.5 * (S.xc * S.xc + S.pc * S.pc) + 0.25 * (1 / (st.s * st.s) + st.s * st.s);
        ro.set('t', U.fmt(st.t % (2 * PI), 2)); ro.set('x', U.fmt(S.xc, 2)); ro.set('p', U.fmt(S.pc, 2)); ro.set('sx', U.fmt(S.sx, 3)); ro.set('E', U.fmt(E, 3)); ro.set('P0', pr[0].toFixed(4));
      }
      const api = {
        set(p) {
          if (p.alpha) { st.a = [p.alpha[0], p.alpha[1]]; st.t = 0; }
          if (p.s !== undefined) { st.s = p.s; if (sS) sS.set(p.s, true); st.t = 0; }
          if (p.t !== undefined) st.t = p.t;
          if (p.play !== undefined) st.playing = !!p.play;
        },
        frame(s) { if (!env.stage) return; st.t = s.T * (cfg.rate || PI / 2); if (cfg.drive) { const q = cfg.drive(s.T, s) || {}; if (q.s !== undefined) st.s = q.s; if (q.t !== undefined) st.t = q.t; } draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ======================================================================
  // q2bPacket: a free-particle packet built from plane waves, with ħ = m = 1, so ω(k) = k²/2.
  // Top: the weight φ(k) at t = 0 (real for these shapes), normalized so that ∫|φ|² dk = 1.
  // Bottom: |Ψ(x, t)|² colored by phase, from Ψ = (2π)^(-1/2) ∫ φ(k) e^{i(kx − k²t/2)} dk, summed exactly
  // on a fine grid of k. Readouts check Plancherel: ∫|Ψ|² dx over the window equals ∫|φ|² dk at every time.
  // shapes: 'gauss' (φ ∝ e^{−(k−k0)²/4σk²}), 'two' (bumps at k0 ± d), 'notch' ((k − k0) times the Gaussian),
  //         'box' (flat between k0 ± √3 σk, so that its spread is σk too)
  // cfg: { shape, shapes, k0, sk, d, re (draw Re Ψ), autoscale (density axis follows the present peak),
  //        drive(T, s) → { t } on the stage, rate, autoplay, X (half-width) }
  // set({ shape, k0, sk, d, t, play })
  // ======================================================================
  const PKT = { M: 520, NX: 600 };
  QM.sim('q2bPacket', {
    title: 'A packet from plane waves',
    tag: 'THE FREE PARTICLE',
    mount(env, cfg) {
      const list = cfg.shapes || ['gauss', 'two', 'notch', 'box'];
      const names = { gauss: 'Gaussian', two: 'Two bumps', notch: 'With a notch', box: 'Flat' };
      const st = { shape: cfg.shape || list[0], k0: cfg.k0 !== undefined ? cfg.k0 : 1.5, sk: cfg.sk || 0.5, d: cfg.d !== undefined ? cfg.d : 2, t: 0, playing: cfg.autoplay !== false, speed: 1, re: !!cfg.re };
      const X = cfg.X || 30;
      let W = null, key = '';
      function weights() {
        const kk = [st.shape, st.k0, st.sk, st.d].join();
        if (kk === key) return W;
        key = kk;
        const g = k => Math.exp(-(k - st.k0) * (k - st.k0) / (4 * st.sk * st.sk));
        let lo, hi, f;
        if (st.shape === 'two') { lo = st.k0 - st.d - 6 * st.sk; hi = st.k0 + st.d + 6 * st.sk; f = k => Math.exp(-(k - st.k0 - st.d) * (k - st.k0 - st.d) / (4 * st.sk * st.sk)) + Math.exp(-(k - st.k0 + st.d) * (k - st.k0 + st.d) / (4 * st.sk * st.sk)); }
        else if (st.shape === 'notch') { lo = st.k0 - 7 * st.sk; hi = st.k0 + 7 * st.sk; f = k => (k - st.k0) * g(k); }
        else if (st.shape === 'box') { const hw = Math.sqrt(3) * st.sk; lo = st.k0 - hw; hi = st.k0 + hw; f = () => 1; }
        else { lo = st.k0 - 6 * st.sk; hi = st.k0 + 6 * st.sk; f = g; }
        const M = PKT.M, ks = new Float64Array(M), ph = new Float64Array(M), dk = (hi - lo) / (M - 1);
        let norm = 0;
        for (let j = 0; j < M; j++) { ks[j] = lo + j * dk; ph[j] = f(ks[j]); norm += ph[j] * ph[j] * dk * (j === 0 || j === M - 1 ? 0.5 : 1); }
        const s = 1 / Math.sqrt(norm || 1);
        for (let j = 0; j < M; j++) ph[j] *= s;
        W = { ks: ks, ph: ph, dk: dk, f: k => (k < lo || k > hi ? 0 : f(k) * s), lo: lo, hi: hi };
        return W;
      }
      const xs = new Float64Array(PKT.NX); for (let i = 0; i < PKT.NX; i++) xs[i] = -X + 2 * X * i / (PKT.NX - 1);
      const dx = xs[1] - xs[0];
      function field(t) {
        const w = weights(), re = new Float64Array(PKT.NX), im = new Float64Array(PKT.NX), c0 = 1 / Math.sqrt(2 * PI);
        for (let j = 0; j < PKT.M; j++) {
          const k = w.ks[j], wt = w.ph[j] * w.dk * c0 * (j === 0 || j === PKT.M - 1 ? 0.5 : 1);
          if (wt === 0) continue;
          const a = -0.5 * k * k * t, ar = wt * Math.cos(a), ai = wt * Math.sin(a);
          let zr = Math.cos(k * xs[0]), zi = Math.sin(k * xs[0]);
          const cr = Math.cos(k * dx), ci = Math.sin(k * dx);
          for (let i = 0; i < PKT.NX; i++) { re[i] += ar * zr - ai * zi; im[i] += ar * zi + ai * zr; const t2 = zr * cr - zi * ci; zi = zr * ci + zi * cr; zr = t2; }
        }
        return { re: re, im: im };
      }
      let peak0 = 1, peakKey = '';
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sD = null;
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Weight $\\phi(k)$', options: list.map(k => [k, names[k]]), value: st.shape, onChange: v => { st.shape = v; st.t = 0; if (sD) sD.el.hidden = v !== 'two'; } });
        UI.slider(ctl, { label: 'Center $k_0$', min: -4, max: 4, step: 0.1, value: st.k0, fmt: v => v.toFixed(1), onInput: v => { st.k0 = v; st.t = 0; } });
        UI.slider(ctl, { label: 'Spread $\\sigma_k$', min: 0.15, max: 1.5, step: 0.05, value: st.sk, fmt: v => v.toFixed(2), onInput: v => { st.sk = v; st.t = 0; } });
        sD = UI.slider(ctl, { label: 'Bump offset $d$', min: 0.5, max: 4, step: 0.1, value: st.d, fmt: v => v.toFixed(1), onInput: v => { st.d = v; st.t = 0; } });
        sD.el.hidden = st.shape !== 'two';
        UI.toggle(ctl, { label: 'Show Re $\\Psi$', value: st.re, onChange: v => { st.re = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Restart', icon: 'reset', onClick: () => { st.t = 0; } });
        UI.msg(ctl, 'Units: $\\hbar = m = 1$, so each plane wave turns at $\\omega = k^2/2$. The weight is normalized, $\\int|\\phi|^2\\,\\dd k = 1$, and the readouts compare it with $\\int|\\Psi|^2\\,\\dd x$ over the window as time runs.');
        UI.legend(env.legendEl, [{ label: '$\\phi(k)$', color: QM.col('purple') }, { label: '$|\\Psi(x,t)|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'Re $\\Psi$', color: QM.col('teal') }]);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'nk', label: '$\\int|\\phi|^2\\,\\dd k$' }, { key: 'nx', label: '$\\int|\\Psi|^2\\,\\dd x$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'sx', label: '$\\sigma_x$' }]);
      env.loop(dt => { if (!env.stage && st.playing && dt > 0) { st.t += dt * st.speed * 0.8; if (st.t > 40) st.t = 0; } if (!env.stage) draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const Wt = weights();
        if (peakKey !== key) { const f0 = field(0); peak0 = 0; for (let i = 0; i < PKT.NX; i++) peak0 = Math.max(peak0, f0.re[i] * f0.re[i] + f0.im[i] * f0.im[i]); peakKey = key; }
        const padL = stage ? 50 : 30, padR = stage ? 24 : 14;
        // ---- weights ----
        let fmax = 0; for (let j = 0; j < PKT.M; j++) fmax = Math.max(fmax, Math.abs(Wt.ph[j]));
        const neg = st.shape === 'notch';
        const K = P.frame(padL, stage ? 34 : 24, w - padL - padR, Math.round(h * 0.27), [-6, 6], [neg ? -1.15 * fmax : -0.05 * fmax, 1.15 * fmax]);
        P.grid(ctx, K, c, { font: fs, yticks: [0], ylabels: false, xticks: [-4, -2, 0, 2, 4] });
        P.fn(ctx, K, k => Wt.f(k), { color: c.purple, width: stage ? 3 : 2.5, n: 700, fill: true, fillAlpha: 0.18 });
        P.text(ctx, 'weight φ(k) of each plane wave', K.x + 4, K.y - (stage ? 10 : 6), { font: P.fonts.label(fs), color: c.fg2 });
        P.text(ctx, 'k', K.x + K.w, K.y + K.h + fs + 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        // ---- the packet ----
        const f = field(st.t);
        // fixed scale from t = 0, or (cfg.autoscale) following the present peak
        let pk = peak0;
        if (cfg.autoscale) { pk = 0; for (let i = 0; i < PKT.NX; i++) pk = Math.max(pk, f.re[i] * f.re[i] + f.im[i] * f.im[i]); pk = Math.max(pk, 1e-6); }
        const G = P.frame(padL, K.y + K.h + (stage ? 76 : 52), w - padL - padR, h - (K.y + K.h + (stage ? 76 : 52)) - (stage ? 50 : 40), [-X, X], [(st.re ? -0.6 : -0.12) * 1.2 * pk, 1.2 * pk]);
        const xt = []; for (let v = -Math.floor(X / 10) * 10 + (X % 10 === 0 ? 10 : 0); v < X; v += 10) xt.push(v);
        P.grid(ctx, G, c, { font: fs, yticks: [0], ylabels: false, xticks: xt });
        P.phaseArea(ctx, G, xs, f.re, f.im, { mode: mode, scale: 1, outlineColor: c.fg });
        if (st.re) { const r = new Float64Array(PKT.NX); const sc = 1.2 * pk / Math.sqrt(pk) * 0.45; for (let i = 0; i < PKT.NX; i++) r[i] = f.re[i] * sc; P.path(ctx, G, xs, r, { color: c.teal, width: stage ? 2 : 1.5 }); }
        let nx = 0, m1 = 0, m2 = 0;
        for (let i = 0; i < PKT.NX; i++) { const p = f.re[i] * f.re[i] + f.im[i] * f.im[i]; nx += p * dx; m1 += p * xs[i] * dx; m2 += p * xs[i] * xs[i] * dx; }
        const mu = nx ? m1 / nx : 0, sx = nx ? Math.sqrt(Math.max(0, m2 / nx - mu * mu)) : 0;
        P.text(ctx, '|Ψ(x, t)|²', G.x + 4, G.y - (stage ? 10 : 6), { font: P.fonts.label(fs), color: c.fg2 });
        P.text(ctx, 't = ' + st.t.toFixed(1), G.x + G.w, G.y - (stage ? 10 : 6), { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 'x', G.x + G.w, G.y + G.h + fs + 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        let nk = 0; for (let j = 0; j < PKT.M; j++) nk += Wt.ph[j] * Wt.ph[j] * Wt.dk * (j === 0 || j === PKT.M - 1 ? 0.5 : 1);
        ro.set('t', st.t.toFixed(2)); ro.set('nk', nk.toFixed(3)); ro.set('nx', nx.toFixed(3)); ro.set('x', U.fmt(mu, 2)); ro.set('sx', U.fmt(sx, 2));
      }
      const api = {
        set(p) {
          ['shape', 'k0', 'sk', 'd'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.t !== undefined) st.t = p.t;
          if (p.play !== undefined) st.playing = !!p.play;
        },
        frame(s) { if (!env.stage) return; const q = cfg.drive ? cfg.drive(s.T, s) || {} : { t: s.T * (cfg.rate || 0.8) }; if (q.t !== undefined) st.t = Math.max(0, q.t); draw(); }
      };
      if (env.stage) draw();
      return api;
    }
  });
})();
