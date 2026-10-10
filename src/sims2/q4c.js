/* Part III, Unit 4, lessons 4.11 to 4.14 (edition 2): simulations.
   q4cLarmor   a spin in a uniform field along ±z, in real units: electron, proton, or carbon-13. Shows the
               spin direction, the magnetic moment (opposite the spin for the electron), the precession cone,
               the sense of rotation, and the odds for a measurement along x, y, or z over time.
               Time on screen is slowed down and counted in Larmor periods; the readouts give the real frequency.
   q4cSpinor   a spinor χ = (a, b) set by dragging two arrows in two complex planes: the direction it points on
               the Bloch sphere and the odds of spin up along z (and, optionally, x and y). */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;

  // gyromagnetic ratios in rad s⁻¹ T⁻¹ (electron: g = 2.00232, so γ = −gμ_B/ħ)
  const PARTICLES = {
    electron: { label: 'Electron', gamma: -1.76086e11 },
    proton: { label: 'Proton', gamma: 2.67522e8 },
    c13: { label: 'Carbon-13', gamma: 6.7283e7 }
  };
  const HBAR_EV = 6.582120e-16; // eV s
  const minus = s => String(s).replace(/-/g, '−');
  function fmtHz(f) {
    if (f >= 1e9) return U.sig(f / 1e9, 4) + ' GHz';
    if (f >= 1e6) return U.sig(f / 1e6, 4) + ' MHz';
    if (f >= 1e3) return U.sig(f / 1e3, 4) + ' kHz';
    return U.sig(f, 4) + ' Hz';
  }
  function fmtS(t) {
    if (t < 1e-9) return U.sig(t * 1e12, 3) + ' ps';
    if (t < 1e-6) return U.sig(t * 1e9, 3) + ' ns';
    if (t < 1e-3) return U.sig(t * 1e6, 3) + ' μs';
    return U.sig(t * 1e3, 3) + ' ms';
  }
  function fmtEV(e) {
    if (e >= 1e-3) return U.sig(e * 1e3, 3) + ' meV';
    if (e >= 1e-6) return U.sig(e * 1e6, 3) + ' μeV';
    return U.sig(e * 1e9, 3) + ' neV';
  }
  // 3D view: yaw about z, then pitch toward the viewer. Returns [right, up, depth toward viewer].
  function viewer(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [Y, z * cp - X * sp, X * cp + z * sp]; };
  }

  // ======================================================================
  // q4cLarmor
  // cfg: { particle: 'electron'|'proton'|'c13', B (tesla, > 0), alpha (degrees from +z, tilted toward +x),
  //        axis: 'x'|'y'|'z', rate (periods per second of animation), flip (field along −z), showMu, yaw, pitch }
  // set({ particle, B, alpha, axis, flip, showMu, reset, play })
  // ======================================================================
  QM.sim('q4cLarmor', {
    title: 'Larmor precession in real units',
    tag: 'SPIN IN A FIELD',
    mount(env, cfg) {
      const st = {
        particle: PARTICLES[cfg.particle] ? cfg.particle : 'electron',
        B: cfg.B === undefined ? 1 : cfg.B, alpha: cfg.alpha === undefined ? 90 : cfg.alpha,
        axis: cfg.axis || 'x', rate: cfg.rate || 0.25, flip: !!cfg.flip, showMu: cfg.showMu !== false,
        playing: cfg.autoplay !== false, tau: 0, tau0: 0, T: 0,
        yaw: cfg.yaw === undefined ? -0.62 : cfg.yaw, pitch: cfg.pitch === undefined ? 0.3 : cfg.pitch
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let bPlay = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Particle', options: Object.keys(PARTICLES).map(k => [k, PARTICLES[k].label]), value: st.particle, onChange: v => { st.particle = v; } });
        UI.slider(ctl, { label: 'Field strength $B_0$', min: 0.01, max: 3, step: 0.01, value: st.B, fmt: v => v.toFixed(2) + ' T', onInput: v => { st.B = v; } });
        UI.slider(ctl, { label: 'Starting tilt $\\alpha$ from $+z$, toward $+x$', min: 0, max: 180, step: 5, value: st.alpha, fmt: v => v + '°', onInput: v => { st.alpha = v; reset(); } });
        UI.seg(ctl, { label: 'Measure along', options: [['x', 'x'], ['y', 'y'], ['z', 'z']], value: st.axis, onChange: v => { st.axis = v; } });
        UI.toggle(ctl, { label: 'Show the magnetic moment $\\boldsymbol{\\mu}$', value: st.showMu, onChange: v => { st.showMu = v; } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.button(row, { label: 'Reverse the field', onClick: () => flipField() });
        UI.msg(ctl, 'Time runs slowed down, counted in Larmor periods; the readouts give the real frequency and period. The spin starts tilted by $\\alpha$ from $+z$ toward $+x$, and the graph restarts at each reset or field reversal. Drag the picture to turn the view.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'f', label: 'Larmor frequency' }, { key: 'T', label: 'one period' },
        { key: 'dE', label: 'energy splitting' }, { key: 'p', label: 'P(up along axis)' }, { key: 't', label: 'time (periods)' }
      ]);
      // The spin direction is a function of the time since the last reset, in periods. Reversing the field
      // keeps the current direction and reverses the sense of rotation from then on.
      let base = { phi: 0, tau: 0 };
      function reset() { base = { phi: 0, tau: st.tau }; st.tau0 = st.tau; }
      function omegaSign() { const g = PARTICLES[st.particle].gamma; return Math.sign(g) * (st.flip ? -1 : 1); } // sign of ω = γ B_z
      function phiAt(tau) { return base.phi - omegaSign() * TAU * (tau - base.tau); } // φ = −ω t
      function flipField() { base = { phi: phiAt(st.tau), tau: st.tau }; st.flip = !st.flip; st.tau0 = st.tau; }
      let drag = null;
      cv.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; try { cv.canvas.setPointerCapture(e.pointerId); } catch (er) { } });
      cv.canvas.addEventListener('pointermove', e => { if (!drag) return; st.yaw = drag.yaw - (e.clientX - drag.x) * 0.01; st.pitch = U.clamp(drag.pitch + (e.clientY - drag.y) * 0.01, -1.2, 1.3); });
      const end = () => { drag = null; };
      cv.canvas.addEventListener('pointerup', end); cv.canvas.addEventListener('pointercancel', end);
      env.loop(dt => {
        if (env.stage) return; // the stage clock drives frame(s)
        if (st.playing) st.tau += dt * st.rate;
        draw();
      });
      const dirAt = tau => { const a = st.alpha * PI / 180, ph = phiAt(tau); return [Math.sin(a) * Math.cos(ph), Math.sin(a) * Math.sin(ph), Math.cos(a)]; };
      const axisVec = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] })[st.axis];
      const pUp = n => { const m = axisVec(); return 0.5 * (1 + n[0] * m[0] + n[1] * m[1] + n[2] * m[2]); };
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, S = env.stage, fs = S ? 19 : 12.5;
        const V = viewer(st.yaw, st.pitch);
        const R = Math.min(w * 0.22, h * 0.36), cx = w * 0.27, cy = h * 0.54;
        const pr = (x, y, z) => { const v = V(x, y, z), k = 7 / (7 - v[2]); return [cx + v[0] * R * k, cy - v[1] * R * k, v[2]]; };
        const line = (p, q, col, wd, al) => { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); ctx.save(); ctx.globalAlpha = al === undefined ? 1 : al; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.restore(); };
        const arrow = (p, q, col, wd, hd, al) => { const A = pr(p[0], p[1], p[2]), B = pr(q[0], q[1], q[2]); P.arrow(ctx, A[0], A[1], B[0], B[1], { color: col, width: wd, head: hd, alpha: al }); };
        const poly = (f, n, col, wd, al) => { ctx.save(); ctx.globalAlpha = al === undefined ? 1 : al; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); for (let i = 0; i <= n; i++) { const v = f(i / n), p = pr(v[0], v[1], v[2]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.restore(); };
        // axes and the equator
        poly(u => [Math.cos(TAU * u), Math.sin(TAU * u), 0], 80, c.grid, 1.2);
        [[1.1, 0, 0, 'x'], [0, 1.1, 0, 'y']].forEach(([x, y, z, lab]) => { line([0, 0, 0], [x, y, z], c.axis, 1.2); const q = pr(1.14 * x, 1.14 * y, z); P.text(ctx, lab, q[0], q[1] + (S ? 18 : 12), { font: P.fonts.mono(fs), color: c.fg2, align: 'center' }); });
        line([0, 0, -1.2], [0, 0, 1.2], c.axis, 1.2);
        // the field
        const bz = st.flip ? -1 : 1;
        arrow([0, 0, 0], [0, 0, 1.3 * bz], c.gold, S ? 4 : 3, S ? 16 : 12);
        const bt = pr(0, 0, 1.18 * bz);
        P.text(ctx, st.flip ? 'B, along −z' : 'B', bt[0] + (S ? 16 : 11), bt[1] + 5, { font: P.fonts.label(fs + 2), color: c.gold });
        // the cone and the last period of motion
        const a = st.alpha * PI / 180;
        poly(u => [Math.sin(a) * Math.cos(TAU * u), Math.sin(a) * Math.sin(TAU * u), Math.cos(a)], 80, c.purple, 1.5, 0.45);
        const span = Math.min(0.6, st.tau - Math.max(st.tau0, base.tau));
        if (span > 0.002) {
          ctx.save(); ctx.lineWidth = S ? 3 : 2.2;
          for (let i = 1; i <= 60; i++) {
            const t0 = st.tau - span * (1 - (i - 1) / 60), t1 = st.tau - span * (1 - i / 60);
            const A = dirAt(t0), Bv = dirAt(t1), p0 = pr(A[0], A[1], A[2]), p1 = pr(Bv[0], Bv[1], Bv[2]);
            ctx.globalAlpha = 0.15 + 0.75 * i / 60; ctx.strokeStyle = c.teal; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
          }
          ctx.restore();
        }
        // the spin direction and the moment
        const n = dirAt(st.tau), gam = PARTICLES[st.particle].gamma;
        const foot = pr(n[0], n[1], 0), tip = pr(n[0], n[1], n[2]);
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = c.fg3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(foot[0], foot[1]); ctx.stroke(); ctx.restore();
        // screen direction of the spin arrow and a sideways unit vector, to keep the moment and the labels apart
        const O = pr(0, 0, 0), dl = Math.hypot(tip[0] - O[0], tip[1] - O[1]) || 1, ux = (tip[0] - O[0]) / dl, uy = (tip[1] - O[1]) / dl, px = -uy, py = ux;
        const off = S ? 10 : 7, lab = S ? 22 : 15;
        if (st.showMu) {
          const sg = Math.sign(gam), m = [sg * 0.72 * n[0], sg * 0.72 * n[1], sg * 0.72 * n[2]], mt = pr(m[0], m[1], m[2]);
          P.arrow(ctx, O[0] + px * off, O[1] + py * off, mt[0] + px * off, mt[1] + py * off, { color: c.teal, width: S ? 4 : 3, head: S ? 14 : 10 });
          P.text(ctx, 'μ', mt[0] + px * lab + ux * 6, mt[1] + py * lab + uy * 6 + 6, { font: P.fonts.label(fs + 2), color: c.teal, align: 'center' });
        }
        arrow([0, 0, 0], n, c.purple, S ? 5 : 3.6, S ? 18 : 13);
        P.text(ctx, '⟨S⟩', tip[0] - px * lab + ux * 10, tip[1] - py * lab + uy * 10 + 6, { font: P.fonts.label(fs + 1), color: c.purple, align: 'center' });
        // the sense of rotation, seen from the tip of B
        const ccw = omegaSign() * bz < 0; // φ increasing about +z means counterclockwise seen from +z
        const sense = ccw ? 'counterclockwise' : 'clockwise';
        // odds over time
        const F = P.frame(w * 0.56, h * 0.2, w * 0.38, h * 0.52, [0, 3], [0, 1]);
        P.grid(ctx, F, c, { font: S ? 15 : 11, yticks: [0, 0.5, 1], xticks: [0, 1, 2, 3], xlabel: 'time, in Larmor periods' });
        P.text(ctx, 'P(up along ' + st.axis + ')', F.x, F.y - (S ? 14 : 10), { font: P.fonts.label(fs), color: c.fg2 });
        const tNow = st.tau - st.tau0, t3 = tNow % 3, t30 = tNow - t3;
        const xs = [], ys = [];
        for (let i = 0; i <= 240; i++) { const tt = 3 * i / 240; if (tt > t3) break; xs.push(tt); ys.push(pUp(dirAt(st.tau0 + t30 + tt))); }
        if (xs.length > 1) P.path(ctx, F, xs, ys, { color: c.purple, width: S ? 3 : 2.4 });
        const pn = pUp(n);
        P.dot(ctx, F.X(t3), F.Y(pn), { r: S ? 7 : 5, color: c.gold, ring: c.bg });
        P.text(ctx, PARTICLES[st.particle].label + ' in ' + st.B.toFixed(2) + ' T', F.x, F.y + F.h + (S ? 74 : 48), { font: P.fonts.label(fs), color: c.fg });
        P.text(ctx, 'turns ' + sense + ', seen from the tip of B', F.x, F.y + F.h + (S ? 102 : 66), { font: P.fonts.label(fs), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: S ? 15 : 11 });
        // readouts
        const om = Math.abs(gam) * st.B, f = om / TAU;
        ro.set('f', fmtHz(f)); ro.set('T', fmtS(1 / f)); ro.set('dE', fmtEV(HBAR_EV * om));
        ro.set('p', U.fmt(pn, 3)); ro.set('t', minus(U.fmt(tNow, 2)));
      }
      return {
        frame(s) { if (env.stage) { st.tau = st.rate * s.T; draw(); } },
        set(p) {
          if (p.particle && PARTICLES[p.particle]) st.particle = p.particle;
          if (p.B !== undefined) st.B = p.B;
          if (p.axis) st.axis = p.axis;
          if (p.showMu !== undefined) st.showMu = p.showMu;
          if (p.alpha !== undefined) { st.alpha = p.alpha; reset(); }
          if (p.flip !== undefined && !!p.flip !== st.flip) flipField();
          if (p.reset) reset();
          if (p.play !== undefined) { st.playing = !!p.play; if (bPlay) bPlay.setLabel(st.playing ? 'Pause' : 'Play'); }
        }
      };
    }
  });

  // ======================================================================
  // q4cSpinor: a spin state χ = (a, b) set by dragging the tips of two arrows, one complex plane per component.
  // The state used for every prediction is χ normalized. Beside the planes: the direction the state points on the
  // Bloch sphere, ⟨σ⟩ = (2 Re a*b, 2 Im a*b, |a|² − |b|²)/(|a|² + |b|²), and the odds of spin up along z, x, and y,
  // P(up along n) = ½(1 + n·⟨σ⟩).
  // cfg: { a: [re, im], b: [re, im], axes: 'z' | 'xyz' (which bars to show), snap }
  // set({ a, b, normalize, axes })
  // ======================================================================
  const SPINOR_PRESETS = {
    upz: { label: 'up along z', a: [1, 0], b: [0, 0] }, downz: { label: 'down along z', a: [0, 0], b: [1, 0] },
    upx: { label: 'up along x', a: [Math.SQRT1_2, 0], b: [Math.SQRT1_2, 0] }, downx: { label: 'down along x', a: [Math.SQRT1_2, 0], b: [-Math.SQRT1_2, 0] },
    upy: { label: 'up along y', a: [Math.SQRT1_2, 0], b: [0, Math.SQRT1_2] }, downy: { label: 'down along y', a: [Math.SQRT1_2, 0], b: [0, -Math.SQRT1_2] }
  };
  QM.sim('q4cSpinor', {
    title: 'A spinor as two complex numbers',
    tag: 'SPIN ONE-HALF',
    mount(env, cfg) {
      const st = {
        a: (cfg.a || [2 / 3, 0]).slice(), b: (cfg.b || [1 / 3, -2 / 3]).slice(),
        axes: cfg.axes === 'z' ? 'z' : 'xyz', snap: cfg.snap === undefined ? 0.05 : cfg.snap, yaw: -0.62, pitch: 0.32
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 8 });
      const ctl = env.controls;
      if (!env.stage) {
        UI.select(ctl, { label: 'Start from', options: [['', 'choose a state'], ...Object.keys(SPINOR_PRESETS).map(k => [k, SPINOR_PRESETS[k].label])], value: '', onChange: v => { if (SPINOR_PRESETS[v]) { st.a = SPINOR_PRESETS[v].a.slice(); st.b = SPINOR_PRESETS[v].b.slice(); draw(); } } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Normalize', kind: 'primary', onClick: () => { normalize(); draw(); } });
        UI.button(row, { label: 'Multiply by i', onClick: () => { st.a = [-st.a[1], st.a[0]]; st.b = [-st.b[1], st.b[0]]; draw(); } });
        UI.button(row, { label: 'Flip the sign of b', onClick: () => { st.b = [-st.b[0], -st.b[1]]; draw(); } });
        UI.toggle(ctl, { label: 'Show the odds along $x$ and $y$', value: st.axes === 'xyz', onChange: v => { st.axes = v ? 'xyz' : 'z'; draw(); } });
        UI.msg(ctl, 'Drag the tip of either arrow. The circle in each plane has radius 1. Predictions always use the normalized state $\\chi/\\sqrt{|a|^2 + |b|^2}$, so the arrows need not be normalized; **Normalize** rescales them. Tips snap to steps of 0.05.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'n2', label: '$|a|^2 + |b|^2$' }, { key: 'pz', label: 'P(up along z)' }, { key: 'sz', label: '$\\langle S_z\\rangle / \\hbar$' },
        { key: 'rel', label: 'relative phase' }, { key: 'dir', label: 'points along $(\\theta, \\phi)$' }
      ]);
      function normalize() { const n = Math.hypot(st.a[0], st.a[1], st.b[0], st.b[1]); if (n > 1e-9) { st.a = st.a.map(v => v / n); st.b = st.b.map(v => v / n); } }
      // geometry, recomputed on every draw so that dragging can invert it
      let geo = null;
      const layout = () => {
        const w = cv.w, h = cv.h, u = Math.min(w * 0.095, h * 0.28);
        return { w: w, h: h, u: u, A: [w * 0.135, h * 0.53], B: [w * 0.375, h * 0.53], S: [w * 0.615, h * 0.53], R: Math.min(w * 0.1, h * 0.3), bx: w * 0.76, bw: w * 0.215 };
      };
      let drag = null;
      const local = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.canvas.addEventListener('pointerdown', e => {
        if (!geo) return;
        const [x, y] = local(e);
        const ta = [geo.A[0] + geo.u * st.a[0], geo.A[1] - geo.u * st.a[1]], tb = [geo.B[0] + geo.u * st.b[0], geo.B[1] - geo.u * st.b[1]];
        const da = Math.hypot(x - ta[0], y - ta[1]), db = Math.hypot(x - tb[0], y - tb[1]);
        const inA = Math.hypot(x - geo.A[0], y - geo.A[1]) < geo.u * 1.3, inB = Math.hypot(x - geo.B[0], y - geo.B[1]) < geo.u * 1.3;
        drag = da < 26 || (inA && !(db < 26)) ? 'a' : db < 26 || inB ? 'b' : null;
        if (drag) { try { cv.canvas.setPointerCapture(e.pointerId); } catch (er) { } move(x, y); e.preventDefault(); }
      });
      cv.canvas.addEventListener('pointermove', e => { if (drag) { const [x, y] = local(e); move(x, y); } });
      const end = () => { drag = null; };
      cv.canvas.addEventListener('pointerup', end); cv.canvas.addEventListener('pointercancel', end);
      function move(x, y) {
        const P0 = drag === 'a' ? geo.A : geo.B, sn = v => Math.round(v / st.snap) * st.snap;
        let re = (x - P0[0]) / geo.u, im = -(y - P0[1]) / geo.u;
        const r = Math.hypot(re, im); if (r > 1.2) { re *= 1.2 / r; im *= 1.2 / r; }
        const z = [sn(re), sn(im)];
        if (drag === 'a') st.a = z; else st.b = z;
        draw();
      }
      env.loop(() => { if (!env.stage) draw(); }); // the stage calls frame()
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, S = env.stage, fs = S ? 18 : 12;
        geo = layout();
        const { u, A, B } = geo;
        const n2 = st.a[0] * st.a[0] + st.a[1] * st.a[1] + st.b[0] * st.b[0] + st.b[1] * st.b[1];
        // the two complex planes
        [[A, st.a, 'a', 'component a (spin up)'], [B, st.b, 'b', 'component b (spin down)']].forEach(([P0, z, key, lab]) => {
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(P0[0] - 1.25 * u, P0[1]); ctx.lineTo(P0[0] + 1.25 * u, P0[1]); ctx.moveTo(P0[0], P0[1] + 1.25 * u); ctx.lineTo(P0[0], P0[1] - 1.25 * u); ctx.stroke();
          ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P0[0], P0[1], u, 0, TAU); ctx.stroke(); ctx.restore();
          P.text(ctx, 'Re', P0[0] + 1.25 * u, P0[1] + fs + 4, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'right' });
          P.text(ctx, 'Im', P0[0] + 6, P0[1] - 1.18 * u, { font: P.fonts.mono(fs - 2), color: c.fg3 });
          P.text(ctx, lab, P0[0], P0[1] - 1.25 * u - (S ? 18 : 12), { font: P.fonts.label(fs), color: c.fg2, align: 'center' });
          const tx = P0[0] + u * z[0], ty = P0[1] - u * z[1];
          if (Math.hypot(z[0], z[1]) > 0.02) P.arrow(ctx, P0[0], P0[1], tx, ty, { color: c.purple, width: S ? 4 : 3, head: S ? 16 : 11 });
          P.dot(ctx, tx, ty, { r: S ? 8 : 6, color: c.purple, ring: c.bg, ringWidth: 2 });
          const val = minus(U.fmt(z[0], 2)) + (z[1] < 0 ? ' − ' : ' + ') + U.fmt(Math.abs(z[1]), 2) + 'i';
          P.text(ctx, key + ' = ' + val, P0[0], P0[1] + 1.25 * u + (S ? 30 : 20), { font: P.fonts.mono(fs), color: c.fg, align: 'center' });
        });
        // direction on the Bloch sphere
        const ab = [st.a[0] * st.b[0] + st.a[1] * st.b[1], st.a[0] * st.b[1] - st.a[1] * st.b[0]]; // a* b
        const ok = n2 > 1e-9, bl = ok ? [2 * ab[0] / n2, 2 * ab[1] / n2, (st.a[0] * st.a[0] + st.a[1] * st.a[1] - st.b[0] * st.b[0] - st.b[1] * st.b[1]) / n2] : [0, 0, 0];
        const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), R = geo.R, SC = geo.S;
        const pr = (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [SC[0] + Y * R, SC[1] - (z * cp - X * sp) * R]; };
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(SC[0], SC[1], R, 0, TAU); ctx.stroke();
        ctx.strokeStyle = c.grid; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const t = TAU * i / 80, p = pr(Math.cos(t), Math.sin(t), 0); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.restore();
        [[1.2, 0, 0, 'x'], [0, 1.2, 0, 'y'], [0, 0, 1.2, 'z']].forEach(([x, y, z, lab]) => { const p0 = pr(0, 0, 0), p1 = pr(x, y, z); ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); ctx.restore(); P.text(ctx, lab, p1[0] + 5, p1[1] - 3, { font: P.fonts.mono(fs - 1), color: c.fg2 }); });
        if (ok) { const p0 = pr(0, 0, 0), p1 = pr(bl[0], bl[1], bl[2]); P.arrow(ctx, p0[0], p0[1], p1[0], p1[1], { color: c.purple, width: S ? 4 : 3, head: S ? 15 : 11 }); }
        P.text(ctx, 'the direction it points', SC[0], SC[1] + R + (S ? 40 : 26), { font: P.fonts.label(fs), color: c.fg2, align: 'center' });
        // odds of spin up along each axis
        const axes = st.axes === 'z' ? [['z', bl[2]]] : [['z', bl[2]], ['x', bl[0]], ['y', bl[1]]];
        const bh = geo.h * 0.5, by = geo.h * 0.22, gap = geo.bw / 3, bwid = gap * 0.5;
        axes.forEach(([lab, comp], i) => {
          const x = geo.bx + i * gap, p = ok ? 0.5 * (1 + comp) : 0;
          ctx.save(); ctx.fillStyle = c.grid; ctx.fillRect(x, by, bwid, bh); ctx.fillStyle = c.purple; ctx.fillRect(x, by + bh * (1 - p), bwid, bh * p); ctx.restore();
          P.text(ctx, U.fmt(p, 2), x + bwid / 2, by - (S ? 12 : 8), { font: P.fonts.mono(fs), color: c.fg, align: 'center' });
          P.text(ctx, 'up ' + lab, x + bwid / 2, by + bh + fs + 6, { font: P.fonts.mono(fs), color: c.fg2, align: 'center' });
        });
        P.text(ctx, 'odds of spin up', geo.bx, by - (S ? 44 : 28), { font: P.fonts.label(fs), color: c.fg2 });
        P.stamp(ctx, geo.w, geo.h, c, { size: S ? 15 : 11 });
        // readouts
        const deg = v => minus(U.fmt(v * 180 / PI, 1)) + '°';
        const ra = Math.hypot(st.a[0], st.a[1]), rb = Math.hypot(st.b[0], st.b[1]);
        ro.set('n2', U.fmt(n2, 3)); ro.set('pz', ok ? U.fmt(0.5 * (1 + bl[2]), 3) : '—'); ro.set('sz', ok ? minus(U.fmt(bl[2] / 2, 3)) : '—');
        let rel = '—';
        if (ra > 1e-9 && rb > 1e-9) { let d = Math.atan2(st.b[1], st.b[0]) - Math.atan2(st.a[1], st.a[0]); d = ((d + PI) % TAU + TAU) % TAU - PI; rel = deg(d); }
        ro.set('rel', rel);
        ro.set('dir', ok ? '(' + deg(Math.acos(U.clamp(bl[2], -1, 1))) + ', ' + (Math.hypot(bl[0], bl[1]) > 1e-6 ? deg(Math.atan2(bl[1], bl[0])) : '—') + ')' : '—');
      }
      return {
        frame() { draw(); },
        set(p) {
          if (p.a) st.a = p.a.slice();
          if (p.b) st.b = p.b.slice();
          if (p.normalize) normalize();
          if (p.axes) st.axes = p.axes === 'z' ? 'z' : 'xyz';
          draw();
        }
      };
    }
  });
})();
