/* Unit 8 simulations, plus the adiabatic simulation used by lesson 6.8. Natural units: hbar = 1 (and m = 1 for the box).
     adiabatic     spin-1/2 in a field turning around a cone (Berry phase), or an infinite well whose wall moves out
     correlations  singlet pairs measured by two detectors, with product-state comparisons
     bell          the CHSH experiment: quantum predictions against a local hidden-variable model
     decoherence   a qubit dephased by collisions with environment particles
   QM.u8 holds Bloch-sphere drawing and spin helpers shared with the lecture scenes in content/u8.js.
   Nothing here touches the DOM at load time. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI, D2R = PI / 180;
  const U8 = QM.u8 = QM.u8 || {};

  // ======================================================================
  // Shared helpers: Bloch sphere projection and drawing (canvas 2D, any palette)
  // ======================================================================
  U8.wrap = x => x - TAU * Math.round(x / TAU); // to (-π, π]
  U8.dir = (theta, phi) => ({ x: Math.sin(theta) * Math.cos(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(theta) });
  U8.view = (yaw, pitch) => ({ cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch) });
  // Orthographic projection: z up, x toward the viewer's left, y to the right (same as the core twolevel sim).
  U8.projector = function (V, cx, cy, R) {
    return v => {
      const X = v.x * V.cy - v.y * V.sy, Y = v.x * V.sy + v.y * V.cy;
      return { x: cx + Y * R, y: cy - (v.z * V.cp - X * V.sp) * R, d: X * V.cp + v.z * V.sp };
    };
  };
  // A closed curve on the sphere, brighter on the front half.
  U8.ring = function (ctx, S, f, o) {
    const n = o.n || 120, pts = [];
    for (let i = 0; i <= n; i++) pts.push(S(f(i / n * TAU)));
    ctx.save();
    ctx.strokeStyle = o.color; ctx.lineWidth = o.width || 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [false, true].forEach(front => {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1], isF = a.d + b.d >= 0;
        if (isF === front) { if (!pen) { ctx.moveTo(a.x, a.y); pen = true; } ctx.lineTo(b.x, b.y); } else pen = false;
      }
      const base = o.alpha === undefined ? 1 : o.alpha;
      ctx.globalAlpha = base * (front ? (o.front === undefined ? 0.9 : o.front) : (o.back === undefined ? 0.3 : o.back));
      ctx.stroke();
    });
    ctx.restore();
  };
  // Shade the visible part of the polar cap {polar angle < alpha}: one path, one fill (no seams).
  U8.cap = function (ctx, S, alpha, o) {
    if (alpha <= 0.002) return;
    const nt = Math.max(2, Math.ceil(alpha / 0.1)), np = o.np || 72;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < nt; i++) {
      const t0 = alpha * i / nt, t1 = alpha * (i + 1) / nt;
      for (let j = 0; j < np; j++) {
        const p0 = TAU * j / np, p1 = TAU * (j + 1) / np;
        if (S(U8.dir((t0 + t1) / 2, (p0 + p1) / 2)).d < 0) continue;
        const A = S(U8.dir(t0, p0)), B = S(U8.dir(t1, p0)), C = S(U8.dir(t1, p1)), D = S(U8.dir(t0, p1));
        ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.lineTo(D.x, D.y); ctx.closePath();
      }
    }
    ctx.fillStyle = o.color; ctx.globalAlpha = o.alpha === undefined ? 0.15 : o.alpha;
    ctx.fill('nonzero');
    ctx.restore();
  };
  // Sphere outline, equator, one meridian, and axes.
  U8.sphere = function (ctx, S, cx, cy, R, c, o) {
    o = o || {};
    const fs = o.fs || 12;
    ctx.save();
    ctx.strokeStyle = c.axis; ctx.lineWidth = o.outline || 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    ctx.restore();
    U8.ring(ctx, S, t => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }), { color: c.axis, width: o.ring || 1.2, front: 0.85, back: 0.3 });
    U8.ring(ctx, S, t => ({ x: Math.cos(t), y: 0, z: Math.sin(t) }), { color: c.axis, width: 1, front: 0.35, back: 0.15 });
    const axes = [[{ x: 0, y: 0, z: 1 }, 'z'], [{ x: 1, y: 0, z: 0 }, 'x'], [{ x: 0, y: 1, z: 0 }, 'y']];
    axes.forEach(([v, lab]) => {
      const p = S({ x: v.x * 1.22, y: v.y * 1.22, z: v.z * 1.22 }), q = S({ x: -v.x, y: -v.y, z: -v.z });
      ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
      if (o.labels !== false) P.text(ctx, lab, p.x + 5, p.y - 5, { size: fs, color: c.fg3, font: P.fonts.mono(fs) });
    });
  };
  U8.arrow = function (ctx, cx, cy, p, o) {
    P.arrow(ctx, cx, cy, p.x, p.y, { color: o.color, width: o.width || 2.5, head: o.head, alpha: (o.alpha === undefined ? 1 : o.alpha) * (p.d >= -0.05 ? 1 : 0.55) });
  };
  // A fading polyline through Bloch vectors.
  U8.trail = function (ctx, S, pts, o) {
    const n = pts.length;
    if (n < 2) return;
    ctx.save();
    ctx.lineWidth = o.width || 2; ctx.strokeStyle = o.color; ctx.lineCap = 'round';
    let prev = S(pts[0]);
    for (let i = 1; i < n; i++) {
      const q = S(pts[i]);
      ctx.globalAlpha = (o.fade === false ? 0.9 : 0.12 + 0.88 * i / n) * (prev.d + q.d >= 0 ? 1 : 0.35) * (o.alpha === undefined ? 1 : o.alpha);
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      prev = q;
    }
    ctx.restore();
  };
  // Phase dial: a circle with ticks every π/2; angle γ drawn counterclockwise from the right.
  U8.dial = function (ctx, cx, cy, r, c, o) {
    o = o || {};
    const fs = o.fs || 11;
    ctx.save();
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = -k * PI / 2, x = Math.cos(a), y = -Math.sin(a);
      ctx.beginPath(); ctx.moveTo(cx + x * r * 0.9, cy + y * r * 0.9); ctx.lineTo(cx + x * r, cy + y * r); ctx.stroke();
    }
    ctx.restore();
    if (o.labels !== false) {
      const lab = ['0', '−π/2', '−π', '−3π/2'];
      for (let k = 0; k < 4; k++) {
        const a = -k * PI / 2, x = Math.cos(a), y = -Math.sin(a);
        P.text(ctx, lab[k], cx + x * (r + 8), cy + y * (r + 8) + (y > 0.5 ? fs * 0.8 : y < -0.5 ? -2 : fs * 0.35), { size: fs, color: c.fg3, align: x > 0.5 ? 'left' : x < -0.5 ? 'right' : 'center', font: P.fonts.mono(fs) });
      }
    }
  };
  U8.needle = function (ctx, cx, cy, r, gamma, o) {
    const x = cx + Math.cos(gamma) * r, y = cy - Math.sin(gamma) * r;
    P.arrow(ctx, cx, cy, x, y, { color: o.color, width: o.width || 2.5, head: o.head || 10, alpha: o.alpha === undefined ? 1 : o.alpha });
  };

  // Exact state of a spin that starts along a field of strength w0 (default 2π) with polar angle alpha,
  // while the field turns about z at rate·w0. Uses the rotating frame, where the Hamiltonian is static.
  U8.spinOnCone = function (alpha, rate, t, w0) {
    w0 = w0 || TAU;
    const w = rate * w0;
    let s = N.spin.fromBloch(alpha, 0);
    s = N.spin.evolve(s, { x: w0 * Math.sin(alpha), y: 0, z: w0 * Math.cos(alpha) - w }, t);
    return N.spin.evolve(s, { x: 0, y: 0, z: w }, t);
  };
  // Overlap of the old ground state (box [0, 1]) with level n of a box [0, r].
  U8.wellCoef = function (n, r) {
    const k = n / r;
    const I = Math.abs(k - 1) < 1e-9 ? PI / 2 : Math.sin(k * PI) / (1 - k * k);
    return 2 * I / (PI * Math.sqrt(r));
  };

  const fsOf = env => (env.stage ? 18 : 12);
  const monoText = (ctx, s, x, y, size, color, align) => P.text(ctx, s, x, y, { size: size, color: color, align: align || 'left', font: P.fonts.mono(size) });
  const labelText = (ctx, s, x, y, size, color, align) => P.text(ctx, s, x, y, { size: size, color: color, align: align || 'left', font: P.fonts.label(size) });
  function dragView(cv, view, region) {
    let drag = null;
    cv.canvas.addEventListener('pointerdown', e => {
      const r = cv.canvas.getBoundingClientRect();
      if (region && !region(e.clientX - r.left, e.clientY - r.top)) return;
      drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch };
      try { cv.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    cv.canvas.addEventListener('pointermove', e => { if (!drag) return; view.yaw = drag.yaw + (e.clientX - drag.x) * 0.01; view.pitch = U.clamp(drag.pitch + (e.clientY - drag.y) * 0.01, -1.2, 1.2); });
    const end = () => { drag = null; };
    cv.canvas.addEventListener('pointerup', end);
    cv.canvas.addEventListener('pointercancel', end);
  }

  // ======================================================================
  // adiabatic — slow versus fast change
  //   mode 'spin': H = (ħω0/2) n(t)·σ with n(t) on a cone of half-angle alpha, turning about z at rate·ω0.
  //                Integrates the Schrödinger equation in small exponential-midpoint steps (QM.num.spin.evolve).
  //   mode 'well': infinite well whose right wall moves from L0 = 1 to ratio·L0 over a time tau,
  //                solved in the instantaneous eigenbasis (48 levels).
  // cfg: { mode, rate, alpha (rad), ratio, tau, trail, cycleSeconds, autoplay, yaw, pitch }
  // set({ mode, rate, alpha, ratio, tau, trail, play, reset })
  // ======================================================================
  QM.sim('adiabatic', {
    title: 'Adiabatic following',
    tag: 'ADIABATIC THEOREM',
    mount(env, cfg) {
      const stage = env.stage, W0 = TAU, NB = 48, PRE = 0.6;
      const st = {
        mode: cfg.mode === 'well' ? 'well' : 'spin',
        playing: cfg.autoplay !== false,
        rate: cfg.rate !== undefined ? cfg.rate : 0.05,
        alpha: cfg.alpha !== undefined ? cfg.alpha : PI / 3,
        ratio: cfg.ratio !== undefined ? cfg.ratio : 2,
        tau: cfg.tau !== undefined ? cfg.tau : 4,
        trail: cfg.trail !== false,
        cycleSec: cfg.cycleSeconds || 9,
        view: { yaw: cfg.yaw !== undefined ? cfg.yaw : -0.55, pitch: cfg.pitch !== undefined ? cfg.pitch : 0.38 }
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });

      // ---------- spin in a turning field ----------
      const sp = {};
      const fieldAt = t => U8.dir(st.alpha, st.rate * W0 * t);
      function spinReset() {
        sp.T = 1 / st.rate; sp.t = 0; sp.psi = N.spin.fromBloch(st.alpha, 0);
        sp.Fmin = 1; sp.F = 1; sp.done = false; sp.result = null;
        sp.trace = [[0, 1]]; sp.trail = [N.spin.bloch(sp.psi)];
        sp.nextRec = sp.T / 720; sp.geo = 0; sp.ovl = 1;
        // lowest overlap expected (rotating-frame result) sets the vertical range of the trace
        const w = st.rate * W0, Om2 = W0 * W0 - 2 * w * W0 * Math.cos(st.alpha) + w * w;
        const fmin = 1 - w * w * Math.pow(Math.sin(st.alpha), 2) / Math.max(Om2, 1e-12);
        sp.yLo = fmin > 0.985 ? 0.98 : fmin > 0.92 ? 0.9 : 0;
      }
      function overlapNow() { // ⟨+n(t)|ψ(t)⟩ in the single-valued gauge (cos α/2, e^{iφ} sin α/2)
        const ph = st.rate * W0 * sp.t, ca = Math.cos(st.alpha / 2), sa = Math.sin(st.alpha / 2);
        const s = sp.psi, c = Math.cos(ph), sn = Math.sin(ph);
        return { re: ca * s[0] + sa * (c * s[2] + sn * s[3]), im: ca * s[1] + sa * (c * s[3] - sn * s[2]) };
      }
      function trackPhase() {
        const o = overlapNow();
        sp.ovl = Math.hypot(o.re, o.im);
        const g = Math.atan2(o.im, o.re) + W0 * sp.t / 2; // total phase minus the dynamic phase −ω0 t/2
        sp.geo += U8.wrap(g - sp.geo);
        return o;
      }
      function spinStep(dtSim) {
        let left = Math.min(dtSim, sp.T - sp.t);
        const hmax = Math.min(0.002, sp.T / 600);
        while (left > 1e-12) {
          const h = Math.min(hmax, left);
          const n = fieldAt(sp.t + h / 2);
          sp.psi = N.spin.evolve(sp.psi, { x: W0 * n.x, y: W0 * n.y, z: W0 * n.z }, h);
          sp.t += h; left -= h;
          const F = N.spin.probUp(sp.psi, fieldAt(sp.t));
          if (F < sp.Fmin) sp.Fmin = F;
          if (sp.t >= sp.nextRec - 1e-12 || sp.t >= sp.T - 1e-9) {
            sp.trace.push([sp.t / sp.T, F]); sp.trail.push(N.spin.bloch(sp.psi));
            trackPhase();
            sp.nextRec += sp.T / 720;
          }
        }
        sp.F = N.spin.probUp(sp.psi, fieldAt(sp.t));
        if (!sp.done && sp.t >= sp.T - 1e-9) {
          const o = trackPhase();
          const pred = -PI * (1 - Math.cos(st.alpha));
          sp.done = true;
          sp.result = { geo: pred + U8.wrap(sp.geo - pred), pred: pred, dyn: -W0 * sp.T / 2, F: o.re * o.re + o.im * o.im };
        }
      }

      // ---------- expanding box ----------
      const K = new Float64Array(NB * NB);
      for (let m = 1; m <= NB; m++) for (let n = 1; n <= NB; n++) if (m !== n) K[(m - 1) * NB + n - 1] = 2 * n * m * ((m + n) % 2 ? -1 : 1) / (m * m - n * n);
      const wl = { re: new Float64Array(NB), im: new Float64Array(NB), t: -PRE };
      const scr = Array.from({ length: 10 }, () => new Float64Array(NB));
      const Lof = t => (t <= 0 ? 1 : t >= st.tau ? st.ratio : 1 + (st.ratio - 1) * (1 - Math.cos(PI * t / st.tau)) / 2);
      function wellReset() { wl.re.fill(0); wl.im.fill(0); wl.re[0] = 1; wl.t = -PRE; }
      function phaseRot(L, dt) { // c_n *= exp(−i n² E1(L) dt), with z^{n²} built by recurrence
        const E1 = PI * PI / (2 * L * L), zr = Math.cos(E1 * dt), zi = -Math.sin(E1 * dt);
        const z2r = zr * zr - zi * zi, z2i = 2 * zr * zi;
        let sr = zr, si = zi, wr = 1, wi = 0;
        for (let n = 0; n < NB; n++) {
          const nr = wr * sr - wi * si, ni = wr * si + wi * sr; wr = nr; wi = ni;
          const a = wl.re[n], b = wl.im[n];
          wl.re[n] = a * wr - b * wi; wl.im[n] = a * wi + b * wr;
          const tr = sr * z2r - si * z2i, ti = sr * z2i + si * z2r; sr = tr; si = ti;
        }
      }
      function Kmul(xr, xi, or_, oi) {
        for (let m = 0; m < NB; m++) {
          let a = 0, b = 0; const o = m * NB;
          for (let n = 0; n < NB; n++) { const k = K[o + n]; a += k * xr[n]; b += k * xi[n]; }
          or_[m] = -a; oi[m] = -b;
        }
      }
      function couple(ds) { // dc/d(ln L) = −K c, by RK4 substeps
        if (Math.abs(ds) < 1e-15) return;
        const sub = Math.max(1, Math.ceil(Math.abs(ds) * NB / 0.25)), h = ds / sub;
        const [k1r, k1i, k2r, k2i, k3r, k3i, k4r, k4i, tr, ti] = scr, re = wl.re, im = wl.im;
        for (let s = 0; s < sub; s++) {
          Kmul(re, im, k1r, k1i);
          for (let n = 0; n < NB; n++) { tr[n] = re[n] + 0.5 * h * k1r[n]; ti[n] = im[n] + 0.5 * h * k1i[n]; }
          Kmul(tr, ti, k2r, k2i);
          for (let n = 0; n < NB; n++) { tr[n] = re[n] + 0.5 * h * k2r[n]; ti[n] = im[n] + 0.5 * h * k2i[n]; }
          Kmul(tr, ti, k3r, k3i);
          for (let n = 0; n < NB; n++) { tr[n] = re[n] + h * k3r[n]; ti[n] = im[n] + h * k3i[n]; }
          Kmul(tr, ti, k4r, k4i);
          for (let n = 0; n < NB; n++) { re[n] += h / 6 * (k1r[n] + 2 * k2r[n] + 2 * k3r[n] + k4r[n]); im[n] += h / 6 * (k1i[n] + 2 * k2i[n] + 2 * k3i[n] + k4i[n]); }
        }
      }
      function wellStep(dtSim) {
        let left = dtSim;
        const hmax = st.tau > 8 ? 0.002 : 0.001;
        while (left > 1e-12) {
          if (wl.t < 0) { const h = Math.min(left, -wl.t); phaseRot(1, h); wl.t += h; left -= h; if (wl.t > -1e-12) wl.t = 0; continue; }
          if (wl.t < st.tau) {
            const h = Math.min(left, st.tau - wl.t, hmax), t0 = wl.t;
            phaseRot(Lof(t0 + h / 4), h / 2);
            couple(Math.log(Lof(t0 + h) / Lof(t0)));
            phaseRot(Lof(t0 + 3 * h / 4), h / 2);
            wl.t = t0 + h; left -= h;
            continue;
          }
          phaseRot(st.ratio, left); wl.t += left; left = 0;
        }
      }
      const wellSpeed = () => Math.max(st.tau / 5, 0.5);

      // ---------- controls & readouts ----------
      let spinEls = [], wellEls = [], bPlay = null, ro = null;
      function buildReadouts() {
        env.readoutsEl.innerHTML = '';
        ro = UI.readouts(env.readoutsEl, st.mode === 'spin'
          ? [{ key: 'prog', label: 'loop completed' }, { key: 'F', label: 'overlap $F$ now' }, { key: 'Fmin', label: 'lowest $F$' }, { key: 'dyn', label: 'dynamic phase' }, { key: 'geo', label: 'geometric phase' }, { key: 'pred', label: '$-\\tfrac12\\Omega$' }]
          : [{ key: 't', label: 'time $t$' }, { key: 'L', label: 'width $L/L_0$' }, { key: 'P1', label: 'P(ground state now)' }, { key: 'E', label: '$\\langle H\\rangle / E_1(L_0)$' }, { key: 'Ead', label: '$E_1(L)/E_1(L_0)$' }]);
      }
      if (!stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'System', options: [['spin', 'Spin, turning field'], ['well', 'Expanding box']], value: st.mode, onChange: v => { st.mode = v; syncMode(); } });
        const sRate = UI.slider(ctl, { label: 'Rotation rate $\\omega/\\omega_0$', min: -2, max: 0.6, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2), onInput: v => { st.rate = Math.pow(10, v); spinReset(); } });
        const sAlpha = UI.slider(ctl, { label: 'Cone half-angle $\\alpha$', min: 5, max: 175, step: 1, value: Math.round(st.alpha / D2R), fmt: v => v + '°', onInput: v => { st.alpha = v * D2R; spinReset(); } });
        const tTrail = UI.toggle(ctl, { label: 'Show the spin’s path', value: st.trail, onChange: v => { st.trail = v; } });
        const sRatio = UI.slider(ctl, { label: 'Final width $L/L_0$', min: 1.2, max: 3, step: 0.05, value: st.ratio, fmt: v => v.toFixed(2), onInput: v => { st.ratio = v; wellReset(); } });
        const sTau = UI.slider(ctl, { label: 'Expansion time $\\tau$', min: -3, max: 1.7, step: 0.01, value: Math.log10(st.tau), fmt: v => { const t = Math.pow(10, v); return (t < 0.01 ? 'sudden, ' : '') + U.sig(t, 2); }, onInput: v => { st.tau = Math.pow(10, v); wellReset(); } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Run again', icon: 'reset', onClick: () => { if (st.mode === 'spin') spinReset(); else wellReset(); } });
        const mSpin = UI.msg(ctl, 'Units: $\\hbar = 1$ and $\\omega_0 = 2\\pi$, so the spin precesses once per time unit about the field. One loop of the field takes $T = 1/(\\omega/\\omega_0)$ time units. Drag the sphere to turn it.');
        const mWell = UI.msg(ctl, 'Units: $\\hbar = m = 1$ and starting width $L_0 = 1$. The wall moves smoothly from $L_0$ to its final width over the time $\\tau$. The state is tracked in the lowest 48 levels of the moving box.');
        spinEls = [sRate.el, sAlpha.el, tTrail.el, mSpin.el];
        wellEls = [sRatio.el, sTau.el, mWell.el];
        dragView(cv, st.view, (x) => st.mode === 'spin' && x < cv.w * 0.52);
      }
      function syncMode() {
        spinEls.forEach(e => { e.hidden = st.mode !== 'spin'; });
        wellEls.forEach(e => { e.hidden = st.mode !== 'well'; });
        buildReadouts();
        if (st.mode === 'spin') spinReset(); else wellReset();
      }
      spinReset(); wellReset(); syncMode();

      // ---------- drawing ----------
      function drawSpin(ctx, w, hh, c, mode, fs) {
        const R = Math.min(w * 0.2, hh * 0.36), cx = w * 0.255, cy = hh * 0.53;
        const S = U8.projector(U8.view(st.view.yaw, st.view.pitch), cx, cy, R);
        U8.cap(ctx, S, st.alpha, { color: c.gold, alpha: mode === 'dark' ? 0.14 : 0.18 });
        U8.sphere(ctx, S, cx, cy, R, c, { fs: fs });
        U8.ring(ctx, S, t => U8.dir(st.alpha, t), { color: c.gold, width: stage ? 2 : 1.6, front: 0.95, back: 0.35 });
        if (st.trail) U8.trail(ctx, S, sp.trail, { color: c.teal, width: stage ? 2.5 : 1.8 });
        const nf = fieldAt(sp.t), pf = S({ x: 1.14 * nf.x, y: 1.14 * nf.y, z: 1.14 * nf.z });
        U8.arrow(ctx, cx, cy, pf, { color: c.gold, width: stage ? 3 : 2.2 });
        labelText(ctx, 'field', pf.x + (pf.x >= cx ? 8 : -8), pf.y - 6, fs, c.gold, pf.x >= cx ? 'left' : 'right');
        const b = N.spin.bloch(sp.psi), pb = S(b);
        U8.arrow(ctx, cx, cy, pb, { color: c.purple, width: stage ? 4 : 3 });
        P.dot(ctx, pb.x, pb.y, { r: stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        labelText(ctx, 'spin', pb.x + (pb.x >= cx ? 9 : -9), pb.y + fs + 2, fs, c.purple, pb.x >= cx ? 'left' : 'right');
        labelText(ctx, 'shaded cap: solid angle Ω = ' + U.fmt(TAU * (1 - Math.cos(st.alpha)), 3), 14, hh - 12, fs, c.fg2);
        // fidelity trace
        const x0 = w * 0.53, padL = stage ? 50 : 36, pw = w - x0 - 18;
        const yLo = sp.yLo;
        const F1 = P.frame(x0 + padL, 34, pw - padL, hh * 0.34, [0, 1], [yLo, 1]);
        P.grid(ctx, F1, c, { font: fs - 1, yticks: yLo === 0 ? [0, 0.5, 1] : [yLo, (1 + yLo) / 2, 1], xticks: [0, 0.25, 0.5, 0.75, 1], fmtX: v => (v === 1 ? '1 loop' : String(v)) });
        labelText(ctx, 'overlap with the field-aligned state, F(t)', F1.x, F1.y - 12, fs, c.fg2);
        const xs = new Float64Array(sp.trace.length), ys = new Float64Array(sp.trace.length);
        sp.trace.forEach((p, i) => { xs[i] = p[0]; ys[i] = p[1]; });
        P.path(ctx, F1, xs, ys, { color: c.purple, width: stage ? 2.5 : 2 });
        P.dot(ctx, F1.X(sp.t / sp.T), F1.Y(Math.max(yLo, sp.F)), { r: 3.5, color: c.purple, ring: c.bg });
        // phase dial
        const dr = Math.max(26, Math.min(hh * 0.15, pw * 0.2)), dcx = x0 + padL + dr + 6, dcy = F1.y + F1.h + 40 + dr;
        U8.dial(ctx, dcx, dcy, dr, c, { fs: fs - 1 });
        const res = sp.result;
        U8.needle(ctx, dcx, dcy, dr * 0.96, -PI * (1 - Math.cos(st.alpha)), { color: c.gold, width: stage ? 3 : 2.2 });
        const gNow = res ? res.geo : sp.geo;
        U8.needle(ctx, dcx, dcy, dr * 0.78, gNow, { color: c.purple, width: stage ? 3.5 : 2.6, alpha: res ? 1 : 0.35 + 0.65 * sp.ovl * sp.ovl });
        const tx = dcx + dr + 30, tv = w - 18, lh = fs + 7, mfmt = (v, d) => U.fmt(v, d).replace('-', '−');
        let ty = dcy - dr + fs;
        labelText(ctx, res ? 'after one loop' : 'during the loop', tx, ty, fs, c.fg); ty += lh + 2;
        monoText(ctx, 'measured γ', tx, ty, fs - 1, c.purple); monoText(ctx, mfmt(gNow, 3), tv, ty, fs - 1, c.purple, 'right'); ty += lh;
        monoText(ctx, 'Berry −½Ω', tx, ty, fs - 1, c.gold); monoText(ctx, mfmt(-PI * (1 - Math.cos(st.alpha)), 3), tv, ty, fs - 1, c.gold, 'right'); ty += lh;
        monoText(ctx, 'dynamic', tx, ty, fs - 1, c.fg2); monoText(ctx, mfmt(-W0 * sp.t / 2, 1), tv, ty, fs - 1, c.fg2, 'right'); ty += lh;
        if (res) { monoText(ctx, 'F at end', tx, ty, fs - 1, c.fg2); monoText(ctx, U.fmt(res.F, 4), tv, ty, fs - 1, c.fg2, 'right'); }
        // readouts
        ro.set('prog', Math.round(100 * sp.t / sp.T) + '%'); ro.set('F', U.fmt(sp.F, 4)); ro.set('Fmin', U.fmt(sp.Fmin, 4));
        ro.set('dyn', U.fmt(-W0 * sp.t / 2, 2) + ' rad'); ro.set('geo', res ? U.fmt(res.geo, 3) + ' rad' : '—'); ro.set('pred', U.fmt(-PI * (1 - Math.cos(st.alpha)), 3) + ' rad');
      }
      function drawWell(ctx, w, hh, c, mode, fs) {
        const L = Lof(wl.t), padL = stage ? 64 : 40, top = 30;
        const F = P.frame(padL, top, w - padL - 18, hh * 0.5, [-0.14, 3.14], [0, 2.3]);
        ctx.save();
        ctx.fillStyle = c.potential; ctx.globalAlpha = mode === 'dark' ? 0.75 : 0.9;
        ctx.fillRect(F.X(-0.14), F.y - 8, F.X(0) - F.X(-0.14), F.h + 8);
        ctx.fillRect(F.X(L), F.y - 8, F.X(3.14) - F.X(L), F.h + 8);
        ctx.restore();
        ctx.save(); ctx.strokeStyle = c.potentialLine; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(F.X(0), F.y - 8); ctx.lineTo(F.X(0), F.Y(0)); ctx.moveTo(F.X(L), F.y - 8); ctx.lineTo(F.X(L), F.Y(0)); ctx.stroke();
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(0) + 0.5); ctx.lineTo(F.X(L), F.Y(0) + 0.5); ctx.stroke();
        ctx.restore();
        const n = 260, xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n), g0 = new Float64Array(n);
        const amp = Math.sqrt(2 / L);
        for (let i = 0; i < n; i++) {
          const x = L * i / (n - 1), th = PI * x / L, c2 = 2 * Math.cos(th);
          let s0 = 0, s1 = Math.sin(th), a = 0, b = 0;
          for (let k = 0; k < NB; k++) { a += wl.re[k] * s1; b += wl.im[k] * s1; const s2 = c2 * s1 - s0; s0 = s1; s1 = s2; }
          xs[i] = x; re[i] = amp * a; im[i] = amp * b; g0[i] = (2 / L) * Math.sin(th) * Math.sin(th);
        }
        P.phaseArea(ctx, F, xs, re, im, { mode: mode, outlineColor: c.fg });
        P.path(ctx, F, xs, g0, { color: c.gold, width: stage ? 2.2 : 1.6 });
        monoText(ctx, '0', F.X(0), F.Y(0) + fs + 6, fs, c.fg2, 'center');
        monoText(ctx, 'L = ' + L.toFixed(2), F.X(L), F.Y(0) + fs + 6, fs, c.fg2, 'center');
        labelText(ctx, '|Ψ(x,t)|², colored by phase', F.x + 4, F.y - 12, fs, c.fg2);
        labelText(ctx, 'ground state of the box right now', F.x + F.w, F.y - 12, fs, c.gold, 'right');
        // level populations
        const by = F.y + F.h + (stage ? 72 : 52), bh = hh - by - (stage ? 44 : 30);
        const B = P.frame(padL, by, (w - padL - 18) * 0.56, Math.max(30, bh), [0.4, 10.6], [0, 1]);
        P.grid(ctx, B, c, { font: fs - 1, yticks: [0, 0.5, 1], xticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], fmtX: v => String(v) });
        labelText(ctx, 'probability of each level of the box right now, |cₙ|²', B.x, B.y - 12, fs, c.fg2);
        const bw = Math.max(4, (B.X(1) - B.X(0)) * 0.55);
        let pg = 0, Eh = 0;
        for (let k = 0; k < NB; k++) { const p = wl.re[k] * wl.re[k] + wl.im[k] * wl.im[k]; Eh += p * (k + 1) * (k + 1); if (k === 0) pg = p; }
        Eh *= PI * PI / (2 * L * L);
        for (let k = 1; k <= 10; k++) {
          const p = wl.re[k - 1] * wl.re[k - 1] + wl.im[k - 1] * wl.im[k - 1];
          if (p > 0.002) { ctx.fillStyle = k === 1 ? c.gold : c.purple; ctx.fillRect(B.X(k) - bw / 2, B.Y(p), bw, B.Y(0) - B.Y(p)); }
        }
        // ramp timeline
        const tmax = st.tau + Math.max(2, st.tau * 0.4);
        const G = P.frame(B.x + B.w + (stage ? 70 : 52), by, w - (B.x + B.w + (stage ? 70 : 52)) - 18, Math.max(30, bh), [-PRE, tmax], [1, 3]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [1, 2, 3], xticks: false });
        labelText(ctx, 'wall position L(t)', G.x, G.y - 12, fs, c.fg2);
        P.fn(ctx, G, t => Lof(t), { color: c.fg3, width: 2 });
        const tt = Math.min(wl.t, tmax);
        P.fn(ctx, G, t => Lof(t), { color: c.sky, width: 2.5, to: Math.max(-PRE + 1e-6, tt) });
        P.dot(ctx, G.X(tt), G.Y(Lof(tt)), { r: 4, color: c.sky, ring: c.bg });
        ro.set('t', U.fmt(wl.t, 2)); ro.set('L', L.toFixed(3)); ro.set('P1', U.fmt(pg, 4)); ro.set('E', U.fmt(Eh / (PI * PI / 2), 2)); ro.set('Ead', U.fmt(1 / (L * L), 3));
      }
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env);
        if (st.mode === 'spin') drawSpin(ctx, w, hh, c, mode, fs); else drawWell(ctx, w, hh, c, mode, fs);
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
      }
      function frame(s) { // stage: a pure function of the lecture clock
        if (st.mode === 'spin') {
          const target = Math.min(sp.T, Math.max(0, s.T - 0.5) * sp.T / st.cycleSec);
          if (target < sp.t - 1e-9) spinReset();
          if (target > sp.t) spinStep(target - sp.t);
        } else {
          const target = -PRE + Math.max(0, s.T - 0.3) * wellSpeed();
          if (target < wl.t - 1e-9) wellReset();
          if (target > wl.t) wellStep(target - wl.t);
        }
        draw();
      }
      env.loop(dt => {
        if (stage) return;
        if (st.playing && dt > 0) {
          if (st.mode === 'spin') { if (!sp.done) spinStep(dt * sp.T / st.cycleSec); }
          else wellStep(dt * wellSpeed());
        }
        draw();
      });
      return {
        frame: stage ? frame : undefined,
        set(p) {
          if (p.mode && p.mode !== st.mode) { st.mode = p.mode; syncMode(); }
          if (p.rate !== undefined) { st.rate = p.rate; spinReset(); }
          if (p.alpha !== undefined) { st.alpha = p.alpha; spinReset(); }
          if (p.ratio !== undefined) { st.ratio = p.ratio; wellReset(); }
          if (p.tau !== undefined) { st.tau = p.tau; wellReset(); }
          if (p.trail !== undefined) st.trail = p.trail;
          if (p.reset) { spinReset(); wellReset(); }
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // correlations — pairs measured by two detectors with adjustable axes (in the x–z plane, angles from +z)
  // Sources: 'singlet', 'product' (|↑⟩|↓⟩ along z), 'mixture' (|+u⟩|−u⟩ with u random in the plane).
  // cfg: { source, a, b (degrees), rate (pairs per second), autoplay, seed }
  // set({ source, a, b, rate, play, clear, burst })
  // ======================================================================
  QM.sim('correlations', {
    title: 'Two detectors, one source',
    tag: 'ENTANGLED PAIRS',
    mount(env, cfg) {
      const stage = env.stage;
      const st = { source: cfg.source || 'singlet', a: (cfg.a !== undefined ? cfg.a : 0) * D2R, b: (cfg.b !== undefined ? cfg.b : 60) * D2R, rate: cfg.rate || 5, playing: cfg.autoplay !== false };
      const rng = U.rng(cfg.seed || 8812);
      const run = { n: [0, 0, 0, 0], aPlus: 0, bPlus: 0 }; // ++, +−, −+, −−
      let points = [], recent = [], flying = [], flashes = { A: null, B: null }, acc = 0, clock = 0;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const srcName = { singlet: 'singlet', product: 'product ↑↓', mixture: 'random pairs' };
      function sample() {
        const a = st.a, b = st.b;
        let A, B;
        if (st.source === 'singlet') {
          A = rng() < 0.5 ? 1 : -1;
          const pSame = Math.pow(Math.sin((b - a) / 2), 2);
          B = rng() < pSame ? A : -A;
        } else if (st.source === 'product') {
          A = rng() < Math.pow(Math.cos(a / 2), 2) ? 1 : -1;
          B = rng() < Math.pow(Math.sin(b / 2), 2) ? 1 : -1;
        } else {
          const u = TAU * rng();
          A = rng() < (1 + Math.cos(a - u)) / 2 ? 1 : -1;
          B = rng() < (1 - Math.cos(b - u)) / 2 ? 1 : -1;
        }
        return { A: A, B: B };
      }
      const theory = (src, a, b) => (src === 'singlet' ? -Math.cos(b - a) : src === 'product' ? -Math.cos(a) * Math.cos(b) : -0.5 * Math.cos(b - a));
      function record(o) {
        const k = o.A > 0 ? (o.B > 0 ? 0 : 1) : (o.B > 0 ? 2 : 3);
        run.n[k]++; if (o.A > 0) run.aPlus++; if (o.B > 0) run.bPlus++;
        recent.push(o); if (recent.length > 26) recent.shift();
      }
      const total = () => run.n[0] + run.n[1] + run.n[2] + run.n[3];
      function estimate() {
        const n = total();
        if (!n) return null;
        const E = (run.n[0] + run.n[3] - run.n[1] - run.n[2]) / n;
        return { n: n, E: E, err: Math.sqrt(Math.max(1 - E * E, 1 / n) / n) };
      }
      function storePoint() {
        const e = estimate();
        if (e && e.n >= 20) { points.push({ th: U8.wrap(st.b - st.a), E: e.E, err: e.err, src: st.source, a: st.a }); if (points.length > 48) points.shift(); }
        run.n = [0, 0, 0, 0]; run.aPlus = 0; run.bPlus = 0; recent = []; flying = [];
      }
      function burst(k) { for (let i = 0; i < k; i++) record(sample()); }
      let ro = null, bPlay = null, sA = null, sB = null;
      if (!stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Source', options: [['singlet', 'Singlet'], ['product', 'Product ↑↓'], ['mixture', 'Random pairs']], value: st.source, onChange: v => { storePoint(); st.source = v; } });
        sA = UI.slider(ctl, { label: 'Alice’s axis $a$ (from $z$)', min: 0, max: 360, step: 1, value: Math.round(st.a / D2R), fmt: v => v + '°', onInput: v => { storePoint(); st.a = v * D2R; } });
        sB = UI.slider(ctl, { label: 'Bob’s axis $b$ (from $z$)', min: 0, max: 360, step: 1, value: Math.round(st.b / D2R), fmt: v => v + '°', onInput: v => { storePoint(); st.b = v * D2R; } });
        UI.slider(ctl, { label: 'Pairs per second', min: 0, max: 3.3, step: 0.01, value: Math.log10(st.rate), fmt: v => String(Math.round(Math.pow(10, v))), onInput: v => { st.rate = Math.pow(10, v); } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Add 1000 pairs', onClick: () => burst(1000) });
        UI.button(row, { label: 'Clear plot', icon: 'reset', onClick: () => { points = []; storePoint(); points = []; } });
        UI.msg(ctl, 'Both axes lie in the $x$–$z$ plane, measured from $z$. Each result is $+1$ or $-1$. Changing a setting files the current run as a point on the plot and starts a new one.');
      }
      ro = UI.readouts(env.readoutsEl, [{ key: 'n', label: 'pairs this run' }, { key: 'E', label: 'measured $E$' }, { key: 'th', label: 'theory $E$' }, { key: 'same', label: 'P(same result)' }, { key: 'A', label: 'Alice: fraction $+$' }, { key: 'B', label: 'Bob: fraction $+$' }]);
      const FLY = 0.75;
      function advance(dt) {
        clock += dt;
        acc += dt * st.rate;
        let k = Math.floor(acc); acc -= k;
        const animateEvery = Math.max(1, Math.ceil(st.rate / 10));
        while (k-- > 0) {
          const o = sample();
          if (flying.length < 14 && (run.n.reduce((x, y) => x + y, 0) + flying.length) % animateEvery === 0) flying.push({ t0: clock, o: o });
          else record(o);
        }
        flying = flying.filter(f => {
          if (clock - f.t0 >= FLY) { record(f.o); flashes.A = { v: f.o.A, t: clock }; flashes.B = { v: f.o.B, t: clock }; return false; }
          return true;
        });
      }
      function analyzer(ctx, x, y, r, ang, c, fs, who, angDeg) {
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore();
        P.arrow(ctx, x - Math.sin(ang) * r * 0.8, y + Math.cos(ang) * r * 0.8, x + Math.sin(ang) * r * 0.9, y - Math.cos(ang) * r * 0.9, { color: c.fg, width: stage ? 3 : 2.2 });
        labelText(ctx, who, x, y - r - 12 - fs, fs + 1, c.fg, 'center');
        monoText(ctx, angDeg, x, y - r - 9, fs - 1, c.fg2, 'center');
      }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env);
        const plus = c.purple, minus = c.teal;
        // --- experiment strip
        const yS = hh * 0.22, r = Math.min(hh * 0.085, w * 0.06), xA = w * 0.17, xB = w * 0.83, xS = w / 2;
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xA + r, yS); ctx.lineTo(xB - r, yS); ctx.stroke(); ctx.restore();
        P.dot(ctx, xS, yS, { r: stage ? 11 : 8, color: c.fg2, ring: c.bg });
        labelText(ctx, srcName[st.source] + ' source', xS, yS + (stage ? 34 : 26), fs, c.fg2, 'center');
        analyzer(ctx, xA, yS, r, st.a, c, fs, 'Alice', 'a = ' + Math.round(st.a / D2R) + '°');
        analyzer(ctx, xB, yS, r, st.b, c, fs, 'Bob', 'b = ' + Math.round(st.b / D2R) + '°');
        flying.forEach(f => {
          const u = U.clamp((clock - f.t0) / FLY, 0, 1);
          P.dot(ctx, U.lerp(xS, xA + r, u), yS, { r: stage ? 6 : 4.5, color: c.sky, ring: c.bg });
          P.dot(ctx, U.lerp(xS, xB - r, u), yS, { r: stage ? 6 : 4.5, color: c.sky, ring: c.bg });
        });
        [['A', xA], ['B', xB]].forEach(([k, x]) => {
          const f = flashes[k];
          if (f && clock - f.t < 0.6) {
            const al = 1 - (clock - f.t) / 0.6;
            P.text(ctx, f.v > 0 ? '+' : '−', x + (k === 'A' ? -r - 22 : r + 22), yS + fs * 0.6, { size: fs * 2.4, color: f.v > 0 ? plus : minus, align: 'center', font: P.fonts.label(fs * 2.4), alpha: al });
          }
        });
        // recent outcomes, newest on the right; column i is the same pair for Alice (top row) and Bob (bottom row)
        const nSq = 24, sq = Math.max(6, Math.min(stage ? 20 : 13, (w * 0.5) / nSq - 3)), stp = sq + 3;
        const gx = xS - (nSq * stp) / 2, gy = yS + r + (stage ? 44 : 30);
        monoText(ctx, 'Alice', gx - 10, gy + sq - 2, fs - 1, c.fg2, 'right');
        monoText(ctx, 'Bob', gx - 10, gy + stp + sq + 2, fs - 1, c.fg2, 'right');
        for (let i = 0; i < nSq; i++) {
          const o = recent[recent.length - nSq + i];
          [[o ? o.A : 0, gy], [o ? o.B : 0, gy + stp + 4]].forEach(([v, y]) => {
            ctx.fillStyle = v > 0 ? plus : v < 0 ? minus : c.grid;
            ctx.globalAlpha = v ? 1 : 0.6;
            ctx.fillRect(gx + i * stp, y, sq, sq);
          });
        }
        ctx.globalAlpha = 1;
        monoText(ctx, '■ +1', gx + nSq * stp + 8, gy + sq - 2, fs - 1, plus);
        monoText(ctx, '■ −1', gx + nSq * stp + 8, gy + stp + sq + 2, fs - 1, minus);
        // --- counts table
        const e = estimate(), n = total();
        const tx = 14, ty = hh * 0.56, rowH = Math.max(fs + 8, hh * 0.065), barW = w * 0.2;
        labelText(ctx, 'results this run', tx, ty - 10, fs, c.fg2);
        [['+ +', 0, true], ['+ −', 1, false], ['− +', 2, false], ['− −', 3, true]].forEach(([lab, k, same], i) => {
          const y = ty + i * rowH;
          monoText(ctx, lab, tx, y + rowH * 0.62, fs, same ? c.purple : c.teal);
          const fr = n ? run.n[k] / n : 0, bx = tx + (stage ? 54 : 38);
          ctx.fillStyle = c.grid; ctx.fillRect(bx, y + rowH * 0.18, barW, rowH * 0.6);
          ctx.fillStyle = same ? c.purple : c.teal; ctx.fillRect(bx, y + rowH * 0.18, barW * fr, rowH * 0.6);
          monoText(ctx, String(run.n[k]), bx + barW + 8, y + rowH * 0.62, fs - 1, c.fg2);
        });
        const yE = ty + 4 * rowH + fs + 8;
        monoText(ctx, 'N = ' + n, tx, yE, fs, c.fg2);
        monoText(ctx, e ? 'E = ' + U.fmt(e.E, 3) + ' ± ' + U.fmt(e.err, 3) : 'E = —', tx, yE + fs + 6, fs, c.gold);
        // --- E(θ) plot
        const px = w * 0.43, py = hh * 0.53, padL = stage ? 50 : 34;
        const F = P.frame(px + padL, py, w - px - padL - 16, hh - py - (stage ? 50 : 36), [-180, 180], [-1.08, 1.08]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [-1, -0.5, 0, 0.5, 1], xticks: [-180, -90, 0, 90, 180], fmtX: v => v + '°' });
        labelText(ctx, 'correlation E against θ = b − a', F.x, F.y - 12, fs, c.fg2);
        const curveS = th => -Math.cos(th * D2R);
        P.fn(ctx, F, curveS, { color: c.purple, width: stage ? 3 : 2.2 });
        if (st.source === 'product') P.fn(ctx, F, th => theory('product', st.a, st.a + th * D2R), { color: c.teal, width: stage ? 2.5 : 2 });
        if (st.source === 'mixture') P.fn(ctx, F, th => theory('mixture', 0, th * D2R), { color: c.coral, width: stage ? 2.5 : 2 });
        const srcCol = s => (s === 'singlet' ? c.purple : s === 'product' ? c.teal : c.coral);
        points.forEach(p => {
          const x = F.X(p.th / D2R);
          ctx.save(); ctx.strokeStyle = srcCol(p.src); ctx.globalAlpha = 0.75; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x, F.Y(p.E - p.err)); ctx.lineTo(x, F.Y(p.E + p.err)); ctx.stroke(); ctx.restore();
          P.dot(ctx, x, F.Y(p.E), { r: 3.2, color: srcCol(p.src), ring: c.bg });
        });
        if (e) {
          const x = F.X(U8.wrap(st.b - st.a) / D2R);
          ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, F.Y(Math.max(-1.08, e.E - e.err))); ctx.lineTo(x, F.Y(Math.min(1.08, e.E + e.err))); ctx.stroke(); ctx.restore();
          P.dot(ctx, x, F.Y(e.E), { r: stage ? 7 : 5, color: c.gold, ring: c.bg });
        }
        labelText(ctx, '−cos θ', F.X(118), F.Y(-Math.cos(118 * D2R)) - 10, fs, c.purple, 'right');
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        const th = theory(st.source, st.a, st.b);
        ro.set('n', String(n)); ro.set('E', e ? U.fmt(e.E, 3) + ' ± ' + U.fmt(e.err, 3) : '—'); ro.set('th', U.fmt(th, 3));
        ro.set('same', n ? U.fmt((run.n[0] + run.n[3]) / n, 3) : '—'); ro.set('A', n ? U.fmt(run.aPlus / n, 3) : '—'); ro.set('B', n ? U.fmt(run.bPlus / n, 3) : '—');
      }
      let lastT = 0;
      env.loop(dt => {
        if (stage) return;
        if (st.playing && dt > 0) advance(dt);
        draw();
      });
      function frame(s) { // stage: replay deterministically up to s.T
        if (s.T < lastT - 1e-6) { run.n = [0, 0, 0, 0]; run.aPlus = run.bPlus = 0; recent = []; flying = []; acc = 0; clock = 0; }
        const d = Math.max(0, s.T - lastT); lastT = s.T;
        let left = d; while (left > 0) { const h = Math.min(left, 1 / 30); advance(h); left -= h; }
        draw();
      }
      return {
        frame: stage ? frame : undefined,
        set(p) {
          if (p.source || p.a !== undefined || p.b !== undefined) storePoint();
          if (p.source) st.source = p.source;
          if (p.a !== undefined) { st.a = p.a * D2R; if (sA) sA.set(p.a, true); }
          if (p.b !== undefined) { st.b = p.b * D2R; if (sB) sB.set(p.b, true); }
          if (p.rate !== undefined) st.rate = p.rate;
          if (p.clear) { points = []; storePoint(); points = []; }
          if (p.burst) burst(p.burst);
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // bell — CHSH: S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′), quantum singlet versus a local model.
  // Local model: λ uniform on the circle; A = sign cos(a − λ), B = −sign cos(b − λ).
  // cfg: { angles: [a, a′, b, b′] in degrees, rate (trials per second), autoplay, seed }
  // set({ angles, rate, play, reset, run })
  // ======================================================================
  QM.sim('bell', {
    title: 'CHSH experiment',
    tag: 'BELL’S THEOREM',
    mount(env, cfg) {
      const stage = env.stage;
      const st = { ang: (cfg.angles || [0, 90, 45, 135]).map(v => v * D2R), rate: cfg.rate || 60, playing: cfg.autoplay !== false };
      const rng = U.rng(cfg.seed || 1964);
      const SIGN = [1, -1, 1, 1], PAIRS = [[0, 2], [0, 3], [1, 2], [1, 3]], NAMES = ['ab', 'ab′', 'a′b', 'a′b′'];
      let dq, dl, hist, acc = 0, nextCk = 10;
      function reset() { dq = { n: [0, 0, 0, 0], s: [0, 0, 0, 0] }; dl = { n: [0, 0, 0, 0], s: [0, 0, 0, 0] }; hist = { q: [], l: [] }; acc = 0; nextCk = 8; }
      reset();
      const Eq = th => -Math.cos(th);
      const El = th => -1 + 2 * Math.abs(U8.wrap(th)) / PI;
      const Sof = E => SIGN.reduce((s, sg, k) => s + sg * E(st.ang[PAIRS[k][0]] - st.ang[PAIRS[k][1]]), 0);
      function trial() {
        const k = Math.min(3, Math.floor(4 * rng())), x = st.ang[PAIRS[k][0]], y = st.ang[PAIRS[k][1]];
        const A = rng() < 0.5 ? 1 : -1, pSame = Math.pow(Math.sin((y - x) / 2), 2), B = rng() < pSame ? A : -A;
        dq.n[k]++; dq.s[k] += A * B;
        const lam = TAU * rng(), Al = Math.cos(x - lam) >= 0 ? 1 : -1, Bl = Math.cos(y - lam) >= 0 ? -1 : 1;
        dl.n[k]++; dl.s[k] += Al * Bl;
        const N_ = dq.n[0] + dq.n[1] + dq.n[2] + dq.n[3];
        if (N_ >= nextCk) { const a = est(dq), b = est(dl); if (a) hist.q.push([N_, a.S, a.err]); if (b) hist.l.push([N_, b.S, b.err]); nextCk = Math.ceil(nextCk * 1.12); }
      }
      function est(d) {
        let S = 0, v = 0;
        for (let k = 0; k < 4; k++) { if (!d.n[k]) return null; const E = d.s[k] / d.n[k]; S += SIGN[k] * E; v += Math.max(1 - E * E, 1 / d.n[k]) / d.n[k]; }
        return { S: S, err: Math.sqrt(v), E: d.s.map((s, k) => s / d.n[k]), eE: d.s.map((s, k) => Math.sqrt(Math.max(1 - Math.pow(s / d.n[k], 2), 1 / d.n[k]) / d.n[k])) };
      }
      const totalN = () => dq.n[0] + dq.n[1] + dq.n[2] + dq.n[3];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const sliders = [];
      let bPlay = null;
      if (!stage) {
        const ctl = env.controls;
        const labs = ['Alice $a$', 'Alice $a\'$', 'Bob $b$', 'Bob $b\'$'];
        labs.forEach((lab, i) => sliders.push(UI.slider(ctl, { label: lab, min: 0, max: 360, step: 1, value: Math.round(st.ang[i] / D2R), fmt: v => v + '°', onInput: v => { st.ang[i] = v * D2R; reset(); } })));
        UI.seg(ctl, { label: 'Preset angles', options: [['best', '0, 90, 45, 135'], ['thirty', '0, 60, 30, 90'], ['same', 'all 0']], value: 'best', onChange: v => { const A = v === 'best' ? [0, 90, 45, 135] : v === 'thirty' ? [0, 60, 30, 90] : [0, 0, 0, 0]; A.forEach((d, i) => { st.ang[i] = d * D2R; sliders[i].set(d, true); }); reset(); } });
        UI.slider(ctl, { label: 'Trials per second', min: 0, max: 3.7, step: 0.01, value: Math.log10(st.rate), fmt: v => String(Math.round(Math.pow(10, v))), onInput: v => { st.rate = Math.pow(10, v); } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Run 1000', onClick: () => { for (let i = 0; i < 1000; i++) trial(); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Each trial picks one of the four setting pairs at random. Quantum results are drawn from the singlet probabilities; local results come from a hidden direction $\\lambda$ carried by each pair.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'n', label: 'trials' }, { key: 'sq', label: '$S$, quantum' }, { key: 'sl', label: '$S$, local model' }, { key: 'pq', label: 'predicted, quantum' }, { key: 'pl', label: 'predicted, local' }, { key: 'z', label: 'quantum beyond 2' }]);
      function errBar(ctx, F, x, E, e, col) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(F.X(x), F.Y(Math.max(F.yr[0], E - e))); ctx.lineTo(F.X(x), F.Y(Math.min(F.yr[1], E + e))); ctx.stroke(); ctx.restore(); }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env);
        const eq = est(dq), el = est(dl), padL = stage ? 50 : 34;
        // --- correlation curves
        const F = P.frame(padL, 32, w * 0.5 - padL, hh - 32 - (stage ? 52 : 40), [0, 180], [-1.08, 1.08]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [-1, -0.5, 0, 0.5, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
        labelText(ctx, 'E(θ) for the four setting pairs, θ = angle between axes', F.x, F.y - 12, fs, c.fg2);
        P.fn(ctx, F, t => Eq(t * D2R), { color: c.purple, width: stage ? 3 : 2.2 });
        P.fn(ctx, F, t => El(t * D2R), { color: c.teal, width: stage ? 3 : 2.2 });
        labelText(ctx, '— quantum: −cos θ', F.X(4), F.Y(0.9), fs, c.purple);
        labelText(ctx, '— local model', F.X(4), F.Y(0.9) + fs + 8, fs, c.teal);
        const off = [-3, -1, 1, 3];
        for (let k = 0; k < 4; k++) {
          const th = Math.abs(U8.wrap(st.ang[PAIRS[k][0]] - st.ang[PAIRS[k][1]])) / D2R;
          if (eq) { errBar(ctx, F, th + off[k], eq.E[k], eq.eE[k], c.purple); P.dot(ctx, F.X(th + off[k]), F.Y(eq.E[k]), { r: stage ? 6 : 4.2, color: c.purple, ring: c.bg }); }
          if (el) { errBar(ctx, F, th + off[k], el.E[k], el.eE[k], c.teal); ctx.fillStyle = c.teal; const s_ = stage ? 9 : 7; ctx.fillRect(F.X(th + off[k]) - s_ / 2, F.Y(el.E[k]) - s_ / 2, s_, s_); }
        }
        // --- S meter: band of local theories, ticks below, quantum limits as purple lines
        const mx = w * 0.56, mw = w - mx - 18;
        const M = P.frame(mx, 40, mw, hh * 0.17, [-4, 4], [0, 1]);
        labelText(ctx, 'S = E(ab) − E(ab′) + E(a′b) + E(a′b′)', M.x, M.y - 14, fs, c.fg2);
        ctx.fillStyle = c.grid; ctx.fillRect(M.X(-2), M.y, M.X(2) - M.X(-2), M.h);
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M.x, M.Y(0) + 0.5); ctx.lineTo(M.x + M.w, M.Y(0) + 0.5); ctx.stroke(); ctx.restore();
        [[-4, '−4'], [-2 * Math.SQRT2, '−2√2'], [-2, '−2'], [0, '0'], [2, '2'], [2 * Math.SQRT2, '2√2'], [4, '4']].forEach(([v, lab]) => {
          const q = Math.abs(Math.abs(v) - 2 * Math.SQRT2) < 1e-6;
          ctx.save(); ctx.strokeStyle = q ? c.purple : c.axis; ctx.lineWidth = q ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(M.X(v), q ? M.y : M.Y(0) - 6); ctx.lineTo(M.X(v), M.Y(0) + 4); ctx.stroke(); ctx.restore();
          monoText(ctx, lab, M.X(v), M.Y(0) + fs + 6, fs - 2, q ? c.purple : c.fg3, 'center');
        });
        monoText(ctx, 'local theories', M.X(0), M.y + fs, fs - 2, c.fg3, 'center');
        const meter = (e, y, col, square) => {
          if (!e) return;
          const v = U.clamp(e.S, -4, 4);
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M.X(U.clamp(e.S - e.err, -4, 4)), y); ctx.lineTo(M.X(U.clamp(e.S + e.err, -4, 4)), y); ctx.stroke(); ctx.restore();
          if (square) { ctx.fillStyle = col; const s_ = stage ? 11 : 8; ctx.fillRect(M.X(v) - s_ / 2, y - s_ / 2, s_, s_); }
          else P.dot(ctx, M.X(v), y, { r: stage ? 6 : 4.5, color: col, ring: c.bg });
        };
        meter(eq, M.Y(0.55), c.purple, false);
        meter(el, M.Y(0.25), c.teal, true);
        // --- table of the four correlations
        const ty0 = M.y + M.h + 2 * fs + 22, rh = fs + 7;
        const cols = [mx, mx + mw * 0.3, mx + mw * 0.62, mx + mw];
        monoText(ctx, 'pair  θ', cols[0], ty0, fs - 2, c.fg3); monoText(ctx, 'E quantum', cols[2], ty0, fs - 2, c.purple, 'right'); monoText(ctx, 'E local', cols[3], ty0, fs - 2, c.teal, 'right');
        for (let k = 0; k < 4; k++) {
          const y = ty0 + (k + 1) * rh, th = Math.abs(U8.wrap(st.ang[PAIRS[k][0]] - st.ang[PAIRS[k][1]])) / D2R;
          monoText(ctx, NAMES[k], cols[0], y, fs - 1, c.fg2); monoText(ctx, Math.round(th) + '°', cols[1], y, fs - 1, c.fg2, 'right');
          monoText(ctx, eq ? U.fmt(eq.E[k], 3).replace('-', '−') : '—', cols[2], y, fs - 1, c.purple, 'right');
          monoText(ctx, el ? U.fmt(el.E[k], 3).replace('-', '−') : '—', cols[3], y, fs - 1, c.teal, 'right');
        }
        // --- convergence
        const gy0 = ty0 + 5 * rh + (stage ? 46 : 32);
        const G = P.frame(mx + (stage ? 36 : 26), gy0, mw - (stage ? 36 : 26), Math.max(40, hh - gy0 - (stage ? 52 : 40)), [1, 5], [-4, 4]);
        ctx.fillStyle = c.grid; ctx.globalAlpha = 0.6; ctx.fillRect(G.x, G.Y(2), G.w, G.Y(-2) - G.Y(2)); ctx.globalAlpha = 1;
        P.grid(ctx, G, c, { font: fs - 1, yticks: [-4, -2, 0, 2, 4], xticks: [1, 2, 3, 4, 5], fmtX: v => '10' + ['⁰', '¹', '²', '³', '⁴', '⁵'][v] });
        labelText(ctx, 'running S against number of trials', G.x, G.y - 12, fs, c.fg2);
        P.hline(ctx, G, -2 * Math.SQRT2, { color: c.purple, width: 1, alpha: 0.6 });
        P.hline(ctx, G, 2 * Math.SQRT2, { color: c.purple, width: 1, alpha: 0.6 });
        [[hist.q, c.purple], [hist.l, c.teal]].forEach(([hs, col]) => {
          if (hs.length < 2) return;
          P.path(ctx, G, hs.map(p => Math.log10(p[0])), hs.map(p => p[1]), { color: col, width: stage ? 2.5 : 1.8 });
        });
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        const n = totalN();
        ro.set('n', String(n));
        ro.set('sq', eq ? U.fmt(eq.S, 3) + ' ± ' + U.fmt(eq.err, 3) : '—');
        ro.set('sl', el ? U.fmt(el.S, 3) + ' ± ' + U.fmt(el.err, 3) : '—');
        ro.set('pq', U.fmt(Sof(Eq), 3)); ro.set('pl', U.fmt(Sof(El), 3));
        ro.set('z', eq && eq.err > 0 ? U.fmt((Math.abs(eq.S) - 2) / eq.err, 1) + ' σ' : '—');
      }
      let lastT = 0;
      env.loop(dt => {
        if (stage) return;
        if (st.playing && dt > 0) { acc += dt * st.rate; let k = Math.floor(acc); acc -= k; k = Math.min(k, 20000); while (k-- > 0) trial(); }
        draw();
      });
      function frame(s) {
        if (s.T < lastT - 1e-6) { reset(); lastT = 0; }
        const want = Math.floor(Math.pow(Math.max(0, s.T) * (cfg.stageGrowth || 1.6), 2.6));
        let k = Math.min(want - totalN(), 40000);
        while (k-- > 0) trial();
        lastT = s.T;
        draw();
      }
      return {
        frame: stage ? frame : undefined,
        set(p) {
          if (p.angles) { p.angles.forEach((d, i) => { st.ang[i] = d * D2R; if (sliders[i]) sliders[i].set(d, true); }); reset(); }
          if (p.rate !== undefined) st.rate = p.rate;
          if (p.reset) reset();
          if (p.run) for (let i = 0; i < p.run; i++) trial();
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });

  // ======================================================================
  // decoherence — a qubit in superposition, struck by environment particles at random times (rate Γ).
  // Each collision leaves the environment in |e↑⟩ or |e↓⟩ with ⟨e↑|e↓⟩ = cos ε, so the coherence ρ↑↓ is multiplied by cos ε.
  // An optional field precesses the qubit about z at rate ω. Populations never change (pure dephasing).
  // cfg: { theta0 (rad), coupling ε, rate Γ, omega, showAverage, autoplay, seed }
  // set({ theta0, coupling, rate, omega, play, reset })
  // ======================================================================
  QM.sim('decoherence', {
    title: 'Decoherence of a qubit',
    tag: 'OPEN QUANTUM SYSTEMS',
    mount(env, cfg) {
      const stage = env.stage;
      const st = {
        th0: cfg.theta0 !== undefined ? cfg.theta0 : PI / 2, eps: cfg.coupling !== undefined ? cfg.coupling : 0.3,
        rate: cfg.rate !== undefined ? cfg.rate : 10, om: cfg.omega !== undefined ? cfg.omega : 2,
        avg: cfg.showAverage !== false, playing: cfg.autoplay !== false, loop: cfg.loop !== false,
        view: { yaw: cfg.yaw !== undefined ? cfg.yaw : -0.55, pitch: cfg.pitch !== undefined ? cfg.pitch : 0.38 }
      };
      let rng = U.rng(cfg.seed || 1982);
      const sy = {};
      function reset() { sy.t = 0; sy.N = 0; sy.D = 1; sy.next = -Math.log(1 - rng()) / Math.max(1e-6, st.rate); sy.hits = []; sy.trail = []; sy.trace = [[0, 1]]; sy.hold = 0; }
      reset();
      function advance(dt) { // in sub-steps of at most 0.02, so a large jump (a seek on the stage) still leaves a smooth trail
        const tEnd = sy.t + dt;
        while (sy.t < tEnd - 1e-12) {
          const t1 = Math.min(tEnd, sy.t + 0.02);
          while (sy.next <= t1) {
            sy.N++; sy.D *= Math.cos(st.eps); sy.hits.push(sy.next); if (sy.hits.length > 60) sy.hits.shift();
            sy.trace.push([sy.next, sy.D]);
            sy.next += -Math.log(1 - rng()) / Math.max(1e-6, st.rate);
          }
          sy.t = t1;
          if (!sy.trail.length || sy.t - sy.trail[sy.trail.length - 1].t > 0.0199) { sy.trail.push(Object.assign({ t: sy.t }, bloch())); if (sy.trail.length > 700) sy.trail.shift(); }
        }
      }
      const decayRate = () => st.rate * (1 - Math.cos(st.eps));
      const tWindow = () => U.clamp(3.2 / Math.max(decayRate(), 1e-3), 2, 40);
      function rho() {
        const a = Math.cos(st.th0 / 2), b = Math.sin(st.th0 / 2), ph = -st.om * sy.t;
        return { uu: a * a, dd: b * b, re: a * b * sy.D * Math.cos(ph), im: a * b * sy.D * Math.sin(ph) };
      }
      function bloch() { const r = rho(); return { x: 2 * r.re, y: -2 * r.im, z: r.uu - r.dd }; }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let bPlay = null;
      if (!stage) {
        const ctl = env.controls;
        UI.slider(ctl, { label: 'Coupling per collision $\\varepsilon$', min: 0, max: 1.2, step: 0.01, value: st.eps, fmt: v => v.toFixed(2) + ' rad', onInput: v => { st.eps = v; reset(); } });
        UI.slider(ctl, { label: 'Collision rate $\\Gamma$', min: 0, max: 2.3, step: 0.01, value: Math.log10(st.rate), fmt: v => U.sig(Math.pow(10, v), 2) + ' per unit time', onInput: v => { st.rate = Math.pow(10, v); reset(); } });
        UI.slider(ctl, { label: 'Precession rate $\\omega$', min: 0, max: 6, step: 0.05, value: st.om, onInput: v => { st.om = v; reset(); } });
        UI.slider(ctl, { label: 'Starting polar angle $\\theta_0$', min: 0, max: 180, step: 1, value: Math.round(st.th0 / D2R), fmt: v => v + '°', onInput: v => { st.th0 = v * D2R; reset(); } });
        UI.toggle(ctl, { label: 'Show the average decay', value: st.avg, onChange: v => { st.avg = v; } });
        UI.toggle(ctl, { label: 'Start over when coherence is gone', value: st.loop, onChange: v => { st.loop = v; } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Each passing particle ends up in one of two states, depending on whether the qubit is up or down, with overlap $\\cos\\varepsilon$. The off-diagonal entry $\\rho_{\\uparrow\\downarrow}$ is multiplied by that overlap at every collision. Drag the sphere to turn it.');
        dragView(cv, st.view, x => x < cv.w * 0.45);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'N', label: 'collisions' }, { key: 'c', label: '$|\\rho_{\\uparrow\\downarrow}|$' }, { key: 'V', label: 'fringe visibility' }, { key: 'pur', label: 'purity $\\mathrm{Tr}\\,\\rho^2$' }, { key: 'pu', label: 'P(up)' }]);
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = fsOf(env);
        const r = rho(), b = bloch();
        // layout: wide (stage and desktop) or narrow (phone); the narrow one drops the particle strip and the fringes
        const narrow = !stage && w < 560;
        const R = narrow ? Math.min(w * 0.2, hh * 0.22) : Math.min(w * 0.18, hh * 0.31);
        const cx = narrow ? w * 0.25 : w * 0.22, cy = narrow ? hh * 0.29 : hh * 0.42;
        const ex0 = narrow ? w * 0.52 : w * 0.46, ex1 = w - (stage ? 24 : 12);
        // --- Bloch sphere
        const S = U8.projector(U8.view(st.view.yaw, st.view.pitch), cx, cy, R);
        U8.sphere(ctx, S, cx, cy, R, c, { fs: fs });
        U8.trail(ctx, S, sy.trail, { color: c.teal, width: stage ? 2.5 : 1.8 });
        const pz = S({ x: 0, y: 0, z: b.z });
        P.dot(ctx, pz.x, pz.y, { r: stage ? 5 : 4, color: c.gold, ring: c.bg });
        const pb = S(b);
        U8.arrow(ctx, cx, cy, pb, { color: c.purple, width: stage ? 4 : 3 });
        P.dot(ctx, pb.x, pb.y, { r: stage ? 6 : 4.5, color: c.purple, ring: c.bg });
        if (!narrow) { labelText(ctx, 'Bloch vector', cx - R, cy + R + fs + 14, fs, c.purple); labelText(ctx, 'where it ends up', cx - R, cy + R + 2 * fs + 20, fs, c.gold); }
        // --- environment: particles stream past the qubit (wide layout only)
        let top = narrow ? hh * 0.06 : hh * 0.08;
        if (!narrow) {
          const ey = hh * 0.13, qx = (ex0 + ex1) / 2;
          labelText(ctx, 'environment particles passing the qubit', ex0, ey - 22, fs, c.fg2);
          ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex0, ey); ctx.lineTo(ex1, ey); ctx.stroke(); ctx.restore();
          P.dot(ctx, qx, ey, { r: stage ? 10 : 7.5, color: c.purple, ring: c.bg });
          const span = (ex1 - ex0) / 2, speed = span / 0.9, sep = 2 + 26 * Math.sin(Math.min(st.eps, PI / 2) / 2);
          sy.hits.forEach(th => {
            const x = qx + (sy.t - th) * speed;
            if (x < ex0 - 4 || x > ex1 + 4) return;
            if (x < qx) P.dot(ctx, x, ey, { r: 3.2, color: c.fg2, ring: false });
            else { P.dot(ctx, x, ey - sep / 2, { r: 3, color: c.purple, ring: false, alpha: 0.85 }); P.dot(ctx, x, ey + sep / 2, { r: 3, color: c.sky, ring: false, alpha: 0.85 }); }
          });
          const nxt = sy.next; // the next particle, drawn on its way in
          const xn = qx - (nxt - sy.t) * speed;
          if (nxt < sy.t + 0.9 && xn >= ex0) P.dot(ctx, xn, ey, { r: 3.2, color: c.fg2, ring: false });
          monoText(ctx, 'after a hit: one record for ↑, one for ↓', ex1, ey + sep / 2 + fs + 8, fs - 2, c.fg3, 'right');
          top = ey + sep / 2 + 2 * fs + 22;
        }
        // --- density matrix: 2 x 2 cells, each labeled underneath
        const mx = ex0 + 6, my = top + fs + 4;
        const cell = narrow ? Math.min(hh * 0.12, (ex1 - ex0 - 12) / 2.3) : Math.min(hh * 0.1, (ex1 - ex0) * 0.12);
        const rowH = cell + fs + 12;
        ctx.save(); ctx.font = P.fonts.mono(fs - 2); const gapX = Math.max(10, ctx.measureText('↑↓ 0.00').width - cell + 14); ctx.restore();
        labelText(ctx, 'density matrix ρ', mx, my - 10, fs, c.fg2);
        const cells = [[r.uu, 0, 0, 0, '↑↑'], [Math.hypot(r.re, r.im), Math.atan2(r.im, r.re), 1, 0, '↑↓'], [Math.hypot(r.re, r.im), -Math.atan2(r.im, r.re), 0, 1, '↓↑'], [r.dd, 0, 1, 1, '↓↓']];
        cells.forEach(([mag, ph, i, j, lab], k) => {
          const x = mx + i * (cell + gapX), y = my + j * rowH;
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, cell, cell); ctx.restore();
          const side = cell * 0.9 * Math.sqrt(Math.min(1, mag)); // area proportional to the magnitude
          if (mag > 1e-4) { ctx.fillStyle = (k === 0 || k === 3) ? c.purple : P.phaseColor(ph, mode); ctx.fillRect(x + (cell - side) / 2, y + (cell - side) / 2, side, side); }
          monoText(ctx, lab + ' ' + mag.toFixed(2), x + cell / 2, y + cell + fs, fs - 2, c.fg3, 'center');
        });
        const mBottom = my + 2 * rowH;
        if (narrow) { labelText(ctx, 'Bloch vector', mx, mBottom + fs * 0.4, fs, c.purple); labelText(ctx, 'where it ends up', mx, mBottom + fs * 1.7, fs, c.gold); }
        // --- interference fringes (wide layout only)
        const V = 2 * Math.hypot(r.re, r.im), phase = Math.atan2(-r.im, r.re);
        if (!narrow) {
          const fx = mx + 2 * cell + gapX + 34, fw = ex1 - fx, fy = my, fh = cell * 0.9;
          labelText(ctx, 'interference fringes', fx, fy - 10, fs, c.fg2);
          const nb = Math.max(40, Math.round(fw / 3));
          for (let i = 0; i < nb; i++) {
            const u = i / nb, I = 0.5 * (1 + V * Math.cos(6 * TAU * u - phase));
            ctx.fillStyle = c.fg; ctx.globalAlpha = 0.05 + 0.85 * I;
            ctx.fillRect(fx + u * fw, fy, fw / nb + 0.6, fh);
          }
          ctx.globalAlpha = 1;
          monoText(ctx, 'visibility ' + V.toFixed(2), fx, fy + fh + fs + 2, fs - 2, c.fg3);
        }
        // --- coherence trace, below everything else
        const padL = stage ? 50 : 34;
        const gx = narrow ? padL : ex0 + padL, gw = narrow ? w - padL - 12 : ex1 - ex0 - padL;
        const gy = narrow ? Math.max(cy + R + fs + 18, mBottom + 2 * fs + 30) : mBottom + fs + 22;
        const G = P.frame(gx, gy, gw, Math.max(30, hh - gy - (stage ? 40 : 44)), [0, tWindow()], [0, 1.05]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 0.5, 1], nx: 5 });
        labelText(ctx, narrow ? 'coherence left, against time' : 'coherence left, relative to the start, against time', G.x, G.y - 10, fs, c.fg2);
        if (st.avg) P.fn(ctx, G, t => Math.exp(-decayRate() * t), { color: c.fg3, width: 1.6 });
        const xs = [], ys = [];
        let last = 1;
        sy.trace.forEach((p, i) => { if (i) { xs.push(p[0]); ys.push(last); } xs.push(p[0]); ys.push(p[1]); last = p[1]; });
        xs.push(sy.t); ys.push(last);
        P.path(ctx, G, Float64Array.from(xs), Float64Array.from(ys), { color: c.purple, width: stage ? 2.5 : 2 });
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        const pur = r.uu * r.uu + r.dd * r.dd + 2 * (r.re * r.re + r.im * r.im);
        ro.set('t', U.fmt(sy.t, 2)); ro.set('N', String(sy.N)); ro.set('c', U.fmt(Math.hypot(r.re, r.im), 3)); ro.set('V', U.fmt(V, 3)); ro.set('pur', U.fmt(pur, 3)); ro.set('pu', U.fmt(r.uu, 3));
      }
      let lastT = 0;
      env.loop(dt => {
        if (stage) return;
        if (st.playing && dt > 0) {
          if (sy.t < tWindow()) advance(dt * U.clamp(tWindow() / 9, 0.25, 4));
          else if (st.loop) { sy.hold += dt; if (sy.hold > 2.5) reset(); }
        }
        draw();
      });
      function frame(s) {
        if (s.T < lastT - 1e-6) { rng = U.rng(cfg.seed || 1982); reset(); lastT = 0; }
        const speed = U.clamp(tWindow() / 9, 0.25, 4), target = Math.min(tWindow(), Math.max(0, s.T - 0.4) * speed);
        if (target > sy.t) advance(target - sy.t);
        lastT = s.T;
        draw();
      }
      return {
        frame: stage ? frame : undefined,
        set(p) {
          ['theta0', 'coupling', 'rate', 'omega'].forEach(k => { if (p[k] !== undefined) { st[{ theta0: 'th0', coupling: 'eps', rate: 'rate', omega: 'om' }[k]] = p[k]; } });
          if (p.theta0 !== undefined || p.coupling !== undefined || p.rate !== undefined || p.omega !== undefined || p.reset) reset();
          if (p.play !== undefined) st.playing = p.play;
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
