/* Unit 4 simulations: spherical harmonics, the radial equation, hydrogen (spectrum and orbitals),
   the vector model of angular momentum, Stern–Gerlach analyzers, and Clebsch–Gordan tables.
   The radial solver uses natural units (ħ = m = 1); the hydrogen sim works in eV, nm, and Bohr radii.
   On the lecture stage every sim animates from the scene clock, so seeking gives the same picture. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // ---------------------------------------------------------------- shared helpers
  const hexRGB = c => {
    if (c && c[0] === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const m = String(c).match(/[\d.]+/g) || [128, 128, 128];
    return [+m[0], +m[1], +m[2]];
  };
  const rgbStr = a => 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')';
  const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Single-hue (purple) sequential ramp for densities.
  const RAMP_STOPS = { dark: ['#0A0A0B', '#2B1544', '#61309A', '#A96BDB', '#E9DAF8'], light: ['#FFFFFF', '#EADDF6', '#B385DF', '#782BBB', '#33104F'] };
  const rampCache = {};
  function ramp(mode) {
    mode = mode === 'dark' ? 'dark' : 'light';
    if (rampCache[mode]) return rampCache[mode];
    const s = RAMP_STOPS[mode].map(hexRGB), out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255 * (s.length - 1), k = Math.min(s.length - 2, Math.floor(t)), c = mixRGB(s[k], s[k + 1], t - k);
      out[3 * i] = c[0]; out[3 * i + 1] = c[1]; out[3 * i + 2] = c[2];
    }
    return (rampCache[mode] = out);
  }
  function rampRGB(mode, t) { const L = ramp(mode), i = 3 * Math.max(0, Math.min(255, Math.round(t * 255))); return [L[i], L[i + 1], L[i + 2]]; }
  // 3D view: yaw about z, then pitch toward the viewer. Returns [right, up, depth toward viewer].
  function viewer(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [Y, z * cp - X * sp, X * cp + z * sp]; };
  }
  // drag-to-rotate on a canvas; st has yaw and pitch
  function dragRotate(cv, st, onStart) {
    let drag = null;
    cv.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; try { cv.canvas.setPointerCapture(e.pointerId); } catch (er) { } if (onStart) onStart(); });
    cv.canvas.addEventListener('pointermove', e => { if (!drag) return; st.yaw = drag.yaw - (e.clientX - drag.x) * 0.01; st.pitch = U.clamp(drag.pitch + (e.clientY - drag.y) * 0.01, -1.45, 1.45); });
    const end = () => { drag = null; };
    cv.canvas.addEventListener('pointerup', end); cv.canvas.addEventListener('pointercancel', end);
  }
  const fracStr = v => { // ±1/2-style labels for half-integers
    if (Math.abs(v - Math.round(v)) < 1e-9) return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
    const n = Math.round(Math.abs(v) * 2);
    return (v > 0 ? '+' : '−') + n + '/2';
  };
  const jStr = v => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : Math.round(v * 2) + '/2');
  const minus = s => String(s).replace(/-/g, '−');
  const fmtM = (v, d) => minus(U.fmt(v, d));
  QM.u4 = { ramp: ramp, rampRGB: rampRGB, viewer: viewer, hexRGB: hexRGB, rgbStr: rgbStr };

  // ======================================================================
  // sphericalHarmonics — rotatable 3D surface r(θ,φ) = |Y_l^m| (real or complex forms) or |Y|² painted on a sphere
  // cfg: { l, m, kind: 'real'|'complex', view: 'surface'|'sphere', spin, rate, yaw, pitch, lmax, label }
  // set({ l, m, kind, view, spin, yaw, pitch })
  // ======================================================================
  QM.sim('sphericalHarmonics', {
    title: 'Spherical harmonics in three dimensions',
    tag: 'ANGULAR EQUATION',
    mount(env, cfg) {
      const lmax = cfg.lmax || 5;
      const st = {
        l: U.clamp(cfg.l === undefined ? 2 : cfg.l, 0, lmax), m: cfg.m || 0, kind: cfg.kind || 'real', view: cfg.view || 'surface',
        spin: cfg.spin !== false, rate: cfg.rate || 0.32, yaw: cfg.yaw === undefined ? -0.75 : cfg.yaw, pitch: cfg.pitch === undefined ? 0.42 : cfg.pitch, T: 0
      };
      st.m = U.clamp(st.m, -st.l, st.l);
      const NT = env.stage ? 46 : 40, NP = 2 * NT, NV = (NT + 1) * (NP + 1), NQ = NT * NP;
      const cv = env.canvas({ aspect: cfg.aspect || 4 / 3 });
      let geo = null, prev = null, t0 = -1e9;
      const MORPH = 0.8;
      function value(l, m, real, th, ph) {
        if (real) { const y = N.Yreal(l, m, th, ph); return [Math.abs(y), y >= 0 ? 0 : PI]; }
        const z = N.Ylm(l, m, th, ph); return [Math.hypot(z.re, z.im), Math.atan2(z.im, z.re)];
      }
      function build() {
        const l = st.l, m = st.m, real = st.kind === 'real', surf = st.view === 'surface';
        const pos = new Float32Array(3 * NV), mag = new Float32Array(NV);
        let mx = 1e-12;
        for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) { const v = value(l, m, real, PI * i / NT, 2 * PI * j / NP); mag[i * (NP + 1) + j] = v[0]; if (v[0] > mx) mx = v[0]; }
        for (let i = 0; i <= NT; i++) {
          const th = PI * i / NT, s = Math.sin(th), c = Math.cos(th);
          for (let j = 0; j <= NP; j++) { const ph = 2 * PI * j / NP, k = i * (NP + 1) + j, r = surf ? mag[k] / mx : 1; pos[3 * k] = r * s * Math.cos(ph); pos[3 * k + 1] = r * s * Math.sin(ph); pos[3 * k + 2] = r * c; }
        }
        const col = new Uint16Array(NQ);
        for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) {
          const v = value(l, m, real, PI * (i + 0.5) / NT, 2 * PI * (j + 0.5) / NP);
          let ci;
          if (!surf) ci = Math.min(31, Math.floor(Math.pow(v[0] / mx, 2) * 31.999));
          else if (real) ci = v[1] === 0 ? 0 : 1;
          else ci = Math.round((((v[1] % (2 * PI)) + 2 * PI) % (2 * PI)) / (2 * PI) * 36) % 36;
          col[i * NP + j] = ci;
        }
        // nodal lines for the sphere view: polar cones (zeros of P_l^|m|) and meridians (real forms)
        const cones = [];
        if (l > 0) { let prevP = N.legendre(l, Math.abs(m), 1 - 1e-9); for (let k = 1; k <= 2000; k++) { const x = Math.cos(PI * k / 2000), p = N.legendre(l, Math.abs(m), x); if (p * prevP < 0) cones.push(PI * (k - 0.5) / 2000); prevP = p; } }
        const merid = [];
        if (real && m !== 0) { const am = Math.abs(m); for (let k = 0; k < 2 * am; k++) merid.push(m > 0 ? (PI / 2 + k * PI) / am : k * PI / am); }
        return { pos: pos, col: col, real: real, surf: surf, l: l, m: m, cones: cones, merid: merid, poles: !real && m !== 0 };
      }
      function rebuild(animate) {
        const old = geo;
        geo = build();
        prev = animate && old && old.surf === geo.surf ? old : null;
        t0 = st.T;
        shadeCache.clear();
      }
      // colors with 20 shading levels, cached by key
      const shadeCache = new Map();
      let lastMode = null;
      function shade(g, ci, lev, mode, c) {
        const key = (g.surf ? (g.real ? 0 : 1) : 2) * 100000 + ci * 32 + lev;
        let s = shadeCache.get(key);
        if (s) return s;
        let base;
        if (!g.surf) base = rampRGB(mode, (mode === 'dark' ? 0.16 : 0.04) + (mode === 'dark' ? 0.84 : 0.96) * ci / 31);
        else if (g.real) base = hexRGB(ci === 0 ? c.purple : c.teal);
        else base = hexRGB(P.phaseColor(ci / 36 * 2 * PI, mode));
        const amb = mode === 'dark' ? 0.36 : 0.5, b = g.surf ? amb + (1 - amb) * lev / 19 : 0.62 + 0.38 * lev / 19;
        s = rgbStr([base[0] * b, base[1] * b, base[2] * b]);
        shadeCache.set(key, s);
        return s;
      }
      rebuild(false);
      const ctl = env.controls;
      let sL = null, sM = null;
      if (!env.stage) {
        sL = UI.slider(ctl, { label: 'Degree $l$', min: 0, max: lmax, step: 1, value: st.l, fmt: v => String(v), onInput: v => { st.l = v; st.m = U.clamp(st.m, -v, v); syncM(); rebuild(true); } });
        sM = UI.slider(ctl, { label: 'Order $m$', min: -st.l, max: st.l, step: 1, value: st.m, fmt: v => minus(String(v)), onInput: v => { st.m = v; rebuild(true); } });
        UI.seg(ctl, { label: 'Form', options: [['real', 'Real: cos, sin'], ['complex', 'Complex: $e^{im\\phi}$']], value: st.kind, onChange: v => { st.kind = v; rebuild(false); legend(); } });
        UI.seg(ctl, { label: 'Draw', options: [['surface', 'Radius $= |Y|$'], ['sphere', '$|Y|^2$ on a sphere']], value: st.view, onChange: v => { st.view = v; rebuild(false); legend(); } });
        UI.toggle(ctl, { label: 'Rotate slowly', value: st.spin, onChange: v => { if (!v) st.yaw += st.rate * st.T; else st.yaw -= st.rate * st.T; st.spin = v; } });
        UI.msg(ctl, 'Drag the figure to turn it. The $z$ axis is the axis that $m$ refers to.');
      }
      function syncM() { if (!sM) return; sM.input.min = String(-st.l); sM.input.max = String(st.l); sM.set(st.m, true); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'lm', label: '$(l, m)$' }, { key: 'L2', label: '$L^2$' }, { key: 'Lz', label: '$L_z$' }, { key: 'cones', label: 'nodal cones' }, { key: 'planes', label: 'nodal planes' }]);
      let leg = null;
      function legend() {
        if (env.stage) return;
        const items = st.view === 'sphere' ? [{ label: 'brightness: $|Y|^2$ on the unit sphere', color: rgbStr(rampRGB(env.mode(), 0.75)) }, { label: 'lines: nodes, where $Y = 0$', color: env.colors().fg2 }]
          : st.kind === 'real' ? [{ label: '$Y > 0$', color: QM.col('purple') }, { label: '$Y < 0$', color: QM.col('teal') }, { label: 'distance from the center: $|Y|$', color: env.colors().fg3 }]
            : [{ label: 'color: phase of $Y$ (wheel at lower right)', color: P.phaseColor(0, env.mode()) }, { label: 'distance from the center: $|Y|$', color: env.colors().fg3 }];
        if (!leg) leg = UI.legend(env.legendEl, items); else leg.set(items);
      }
      legend();
      dragRotate(cv, st);
      const RU = new Float32Array(NV), RV = new Float32Array(NV), RD = new Float32Array(NV), SX = new Float32Array(NV), SY = new Float32Array(NV);
      const keys = new Float64Array(NQ);
      const LX = -0.42, LY = 0.62, LZ = 0.66, LN = Math.hypot(LX, LY, LZ);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        if (mode !== lastMode) { shadeCache.clear(); lastMode = mode; }
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 20 : 12.5;
        const yaw = st.yaw + (st.spin ? st.rate * st.T : 0), pitch = st.pitch;
        const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const D = 7, S = Math.min(w * 0.9, h) * 0.335, cx = w * 0.5, cy = h * 0.53;
        const e = prev ? U.easeInOut((st.T - t0) / MORPH) : 1;
        const A = geo.pos, B = prev && e < 1 ? prev.pos : null;
        for (let k = 0; k < NV; k++) {
          let x = A[3 * k], y = A[3 * k + 1], z = A[3 * k + 2];
          if (B) { x = B[3 * k] + (x - B[3 * k]) * e; y = B[3 * k + 1] + (y - B[3 * k + 1]) * e; z = B[3 * k + 2] + (z - B[3 * k + 2]) * e; }
          const X = x * cyw - y * syw, Y = x * syw + y * cyw;
          RU[k] = Y; RV[k] = z * cp - X * sp; RD[k] = X * cp + z * sp;
          const s = D / (D - RD[k]); SX[k] = cx + RU[k] * S * s; SY[k] = cy - RV[k] * S * s;
        }
        const pr = (x, y, z) => { const X = x * cyw - y * syw, Y = x * syw + y * cyw, d = X * cp + z * sp, s = D / (D - d); return [cx + Y * S * s, cy - (z * cp - X * sp) * S * s, d]; };
        // axes (drawn first, so the surface hides the parts inside it)
        const axL = 1.24;
        [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']].forEach(a => {
          const p0 = pr(-a[0] * axL, -a[1] * axL, -a[2] * axL), p1 = pr(a[0] * axL, a[1] * axL, a[2] * axL);
          ctx.strokeStyle = a[3] === 'z' ? c.fg3 : c.axis; ctx.lineWidth = a[3] === 'z' ? 1.6 : 1.2;
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        });
        // surface quads: cull back faces, sort far to near, flat-shade
        let nq = 0;
        const geoUse = e >= 0.5 || !prev ? geo : prev;
        for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) {
          const a = i * (NP + 1) + j, b = a + NP + 1, cc = b + 1, d = a + 1;
          const e1x = RU[cc] - RU[a], e1y = RV[cc] - RV[a], e1z = RD[cc] - RD[a];
          const e2x = RU[d] - RU[b], e2y = RV[d] - RV[b], e2z = RD[d] - RD[b];
          const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
          const mu = (RU[a] + RU[b] + RU[cc] + RU[d]) / 4, mv = (RV[a] + RV[b] + RV[cc] + RV[d]) / 4, md = (RD[a] + RD[b] + RD[cc] + RD[d]) / 4;
          if (nx * -mu + ny * -mv + nz * (D - md) <= 0) continue;
          const nn = Math.hypot(nx, ny, nz);
          if (nn < 1e-14) continue;
          const lam = Math.max(0, (nx * LX + ny * LY + nz * LZ) / (nn * LN));
          const lev = Math.min(19, Math.round(lam * 19));
          keys[nq++] = Math.round((md + 4) * 1500) * 262144 + (i * NP + j) * 32 + lev;
        }
        const sorted = keys.subarray(0, nq).sort();
        const lw = env.stage ? 0.9 : 0.7;
        ctx.lineWidth = lw; ctx.lineJoin = 'round';
        for (let t = 0; t < nq; t++) {
          const key = sorted[t], lev = key % 32, q = Math.floor(key / 32) % 8192;
          const i = (q / NP) | 0, j = q - i * NP;
          const a = i * (NP + 1) + j, b = a + NP + 1, cc = b + 1, d = a + 1;
          const col = shade(geoUse, geoUse.col[q], lev, mode, c);
          ctx.fillStyle = col; ctx.strokeStyle = col;
          ctx.beginPath(); ctx.moveTo(SX[a], SY[a]); ctx.lineTo(SX[b], SY[b]); ctx.lineTo(SX[cc], SY[cc]); ctx.lineTo(SX[d], SY[d]); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        // nodal lines on the sphere (front hemisphere only)
        if (!geo.surf) { ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, S * 1.002 * D / Math.sqrt(D * D - 1), 0, 2 * PI); ctx.stroke(); }
        if (!geo.surf && (!prev || e >= 1)) {
          ctx.strokeStyle = mode === 'dark' ? 'rgba(248,248,248,0.85)' : 'rgba(10,10,11,0.75)'; ctx.lineWidth = env.stage ? 2 : 1.5;
          const line = (f, n) => { ctx.beginPath(); let pen = false; for (let k = 0; k <= n; k++) { const v = f(k / n); const p = pr(v[0] * 1.004, v[1] * 1.004, v[2] * 1.004); if (p[2] > 0.08) { if (!pen) { ctx.moveTo(p[0], p[1]); pen = true; } else ctx.lineTo(p[0], p[1]); } else pen = false; } ctx.stroke(); };
          geo.cones.forEach(th => line(u => [Math.sin(th) * Math.cos(2 * PI * u), Math.sin(th) * Math.sin(2 * PI * u), Math.cos(th)], 180));
          geo.merid.forEach(ph => line(u => [Math.sin(PI * u) * Math.cos(ph), Math.sin(PI * u) * Math.sin(ph), Math.cos(PI * u)], 120));
          if (geo.poles) [1, -1].forEach(zs => { const p = pr(0, 0, zs); if (p[2] > 0.05) P.dot(ctx, p[0], p[1], { r: env.stage ? 5 : 3.5, color: mode === 'dark' ? '#F8F8F8' : '#0A0A0B', ring: false }); });
        }
        // axis labels at the tips
        [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']].forEach(a => {
          const p = pr(a[0] * (axL + 0.12), a[1] * (axL + 0.12), a[2] * (axL + 0.12)), len = Math.hypot(p[0] - cx, p[1] - cy) / (S * (axL + 0.12));
          const al = U.clamp((len - 0.62) / 0.22, 0, 1);
          if (al > 0) P.text(ctx, a[3], p[0], p[1], { size: fs, color: c.fg2, align: 'center', baseline: 'middle', font: P.fonts.mono(fs), alpha: al });
        });
        // labels
        const real = st.kind === 'real';
        const lab = 'l = ' + geo.l + '    m = ' + minus(String(geo.m));
        P.text(ctx, lab, env.stage ? 16 : 12, env.stage ? 30 : 20, { size: fs + 2, color: c.fg, font: P.fonts.mono(fs + 2) });
        P.text(ctx, st.view === 'sphere' ? 'density |Y|² on a sphere' : real ? 'real form, colored by sign' : 'complex form, colored by phase', env.stage ? 16 : 12, env.stage ? 58 : 38, { size: fs - 1, color: c.fg3, font: P.fonts.label(fs - 1) });
        if (st.view === 'surface' && !real) { const r = env.stage ? 26 : 16; P.phaseWheel(ctx, w - r - (env.stage ? 30 : 16), h - r - (env.stage ? 30 : 26), r, mode, c); P.text(ctx, 'phase', w - r - (env.stage ? 30 : 16), h - 2 * r - (env.stage ? 38 : 32), { size: fs - 2, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 2) }); }
        if (env.stage && st.view === 'surface' && real) {
          [[c.purple, 'Y > 0'], [c.teal, 'Y < 0']].forEach((it, i) => { const y = h - 60 + i * 30; ctx.fillStyle = it[0]; ctx.fillRect(w - 150, y - 8, 16, 16); P.text(ctx, it[1], w - 124, y + 1, { size: 18, color: c.fg2, baseline: 'middle', font: P.fonts.mono(18) }); });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const am = Math.abs(geo.m);
        ro.set('lm', '(' + geo.l + ', ' + minus(String(geo.m)) + ')');
        ro.set('L2', geo.l * (geo.l + 1) + ' ħ²');
        ro.set('Lz', real && geo.m !== 0 ? 'not sharp' : minus(String(geo.m)) + ' ħ');
        ro.set('cones', String(geo.l - am));
        ro.set('planes', real ? String(am) : '0');
      }
      return {
        set(p) {
          let geom = false, anim = false;
          if (p.l !== undefined) { st.l = U.clamp(p.l, 0, lmax); st.m = U.clamp(st.m, -st.l, st.l); geom = anim = true; }
          if (p.m !== undefined) { st.m = U.clamp(p.m, -st.l, st.l); geom = anim = true; }
          if (p.kind) { st.kind = p.kind; geom = true; }
          if (p.view) { st.view = p.view; geom = true; }
          if (p.spin !== undefined) st.spin = p.spin;
          if (p.yaw !== undefined) st.yaw = p.yaw;
          if (p.pitch !== undefined) st.pitch = p.pitch;
          if (geom) { rebuild(anim && p.morph !== false); if (sL) sL.set(st.l, true); syncM(); legend(); }
        }
      };
    }
  });

  // ======================================================================
  // radial — effective potential V + ħ²l(l+1)/2mr² and the radial bound states u(r), u(0) = 0
  // cfg: { potential: 'coulomb'|'well'|'ho', potentials: [...], l, lmax, count, show: 'u'|'prob', select }
  // set({ potential, l, select, show })
  // ======================================================================
  const RAD = {
    coulomb: { label: 'Coulomb', V: r => -1 / r, scale: 2, unit: 'Ry', axis: 'E (Ry)', range: (l, c) => [0, Math.round(2.1 * (l + c) * (l + c) + 10)] },
    well: { label: 'Spherical well', V: () => 0, scale: 2, unit: 'ħ²/2ma²', axis: 'E (ħ²/2ma²)', range: () => [0, 1.24] },
    ho: { label: '3D oscillator', V: r => 0.5 * r * r, scale: 1, unit: 'ħω', axis: 'E (ħω)', range: () => [0, 6.0] }
  };
  const LETTERS = 'spdfghik';
  QM.sim('radial', {
    title: 'The radial equation',
    tag: 'EFFECTIVE POTENTIAL',
    mount(env, cfg) {
      const list = cfg.potentials || ['coulomb', 'well', 'ho'];
      const st = { pot: cfg.potential || list[0], l: cfg.l || 0, lmax: cfg.lmax || 4, count: cfg.count || 4, show: cfg.show || 'u', sel: cfg.select || 0, T: 0, lFrom: null, tChange: -1e9 };
      let res = null, R = 1;
      function solve() {
        const pd = RAD[st.pot], l = st.l, c = st.count;
        let n;
        if (st.pot === 'coulomb') { const nm = l + c; R = Math.max(50, 3 * nm * nm + 20); n = Math.min(7000, Math.round(R / 0.035)); }
        else if (st.pot === 'well') { R = 1; n = 1400; }
        else { R = 9 + 0.6 * l; n = 1600; }
        const Veff = r => pd.V(r) + l * (l + 1) / (2 * r * r);
        const a = N.boundStates({ V: Veff, xmin: 0, xmax: R, n: n, count: c });
        if (st.pot === 'coulomb') { // Richardson extrapolation removes the O(h²) error of the three-point Laplacian
          const b = N.boundStates({ V: Veff, xmin: 0, xmax: R, n: Math.round(n / 2), count: c });
          a.E = a.E.map((E, i) => (4 * E - b.E[i]) / 3);
        }
        res = a;
        res.info = res.psi.map((u, i) => {
          let mx = 0; for (let k = 0; k < u.length; k++) mx = Math.max(mx, Math.abs(u[k]));
          let nodes = 0, sgn = 0;
          for (let k = 1; k < u.length - 1; k++) { if (Math.abs(u[k]) < 1e-7 * mx) continue; const s = u[k] > 0 ? 1 : -1; if (sgn && s !== sgn) nodes++; sgn = s; }
          let s1 = 0, s0 = 0; for (let k = 0; k < u.length; k++) { s1 += res.x[k] * u[k] * u[k]; s0 += u[k] * u[k]; }
          // near-origin power: log-slope between grid pairs, extrapolated to r -> 0
          let i1 = 3; while (i1 < u.length / 8 && Math.abs(u[i1]) < 1e-6 * mx) i1++;
          const pw = (p, q) => Math.log(Math.abs(u[q] / u[p])) / Math.log(res.x[q] / res.x[p]);
          const pow = 2 * pw(i1, 2 * i1) - pw(2 * i1, 4 * i1);
          return { max: mx, nodes: nodes, r: s1 / s0, pow: pow };
        });
        st.sel = Math.min(st.sel, res.E.length - 1);
      }
      solve();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sL = null;
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Potential', options: list.map(k => [k, RAD[k].label]), value: st.pot, onChange: v => { st.pot = v; st.sel = 0; changeL(st.l, false); } });
        sL = UI.slider(ctl, { label: 'Angular momentum $l$', min: 0, max: st.lmax, step: 1, value: st.l, fmt: v => String(v), onInput: v => changeL(v, true) });
        UI.seg(ctl, { label: 'Draw', options: [['u', '$u(r)$'], ['prob', '$|u(r)|^2$']], value: st.show, onChange: v => { st.show = v; } });
        UI.msg(ctl, 'Select a level on the plot to read its numbers. The shaded region is the effective potential, the gold curve is $V(r)$ alone, and the coral curve is the centrifugal term $\\hbar^2 l(l+1)/2mr^2$.');
      }
      function changeL(v, anim) { st.lFrom = anim ? st.l : null; st.tChange = st.T; st.l = v; solve(); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'lev', label: 'level' }, { key: 'E', label: 'energy' }, { key: 'nodes', label: 'radial nodes' }, { key: 'n', label: 'quantum number' }, { key: 'r', label: '$\\langle r\\rangle$' }, { key: 'pow', label: '$u \\propto r^p$ near 0: $p$' }]);
      let lastF = null;
      cv.canvas.addEventListener('pointerdown', e => {
        if (!lastF || !res) return;
        const r = cv.canvas.getBoundingClientRect(), y = e.clientY - r.top, sc = RAD[st.pot].scale;
        let best = 0, bd = 1e9; res.E.forEach((E, i) => { const d = Math.abs(lastF.Y(E * sc) - y); if (d < bd) { bd = d; best = i; } });
        st.sel = best;
      });
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function levelName(i) {
        const l = st.l;
        if (st.pot === 'coulomb') return (i + l + 1) + LETTERS[l];
        if (st.pot === 'well') return (i + 1) + LETTERS[l];
        return 'n_r = ' + i;
      }
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const pd = RAD[st.pot], l = st.l, sc = pd.scale;
        const xr = pd.range(l, st.count);
        const Es = res.E.map(E => E * sc);
        let Emin, Emax;
        if (st.pot === 'coulomb') { Emin = Math.min(Es[0], l > 0 ? -1 / (l * (l + 1)) : Es[0]) * 1.16; Emax = -Emin * 0.12; }
        else { Emax = Es[Es.length - 1] * 1.14 + (st.pot === 'ho' ? 0.6 : 0); Emin = -Emax * 0.04; }
        const listW = env.stage ? 230 : Math.min(150, w * 0.22);
        const padL = env.stage ? 78 : 46, padT = env.stage ? 46 : 30, padB = env.stage ? 58 : 40;
        const F = P.frame(padL, padT, w - padL - listW - (env.stage ? 30 : 14), h - padT - padB, xr, [Emin, Emax]);
        lastF = F;
        P.grid(ctx, F, c, { font: fs, nx: 6, ny: 5, xlabel: st.pot === 'coulomb' ? 'r / a' : st.pot === 'well' ? 'r / a (wall at r = a)' : 'r (units of √(ħ/mω))', fmtY: v => minus(P.fmtTick(v)) });
        P.text(ctx, pd.axis, F.x, F.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        // effective potential (morphs when l changes)
        const ea = st.lFrom === null ? 1 : U.easeInOut((st.T - st.tChange) / 0.9);
        const L2 = st.lFrom === null || ea >= 1 ? l * (l + 1) : U.lerp(st.lFrom * (st.lFrom + 1), l * (l + 1), ea);
        const n = 500, xs = new Float64Array(n), Ve = new Float64Array(n), V0 = new Float64Array(n), Vc = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const r = xr[0] + (xr[1] - xr[0]) * (i + 0.5) / n; xs[i] = r;
          const inside = !(st.pot === 'well' && r > 1);
          V0[i] = inside ? pd.V(r) * sc : 1e9; Vc[i] = L2 / (2 * r * r) * sc; Ve[i] = inside ? V0[i] + Vc[i] : 1e9;
        }
        P.potential(ctx, F, xs, Ve, c, { alpha: mode === 'dark' ? 0.5 : 0.55 });
        if (st.pot !== 'well') P.path(ctx, F, xs, V0, { color: c.gold, width: 1.5, alpha: 0.9 });
        if (L2 > 0) P.path(ctx, F, xs, Vc, { color: c.coral, width: 1.4, alpha: 0.85 });
        if (st.pot === 'well') P.vline(ctx, F, 1, { color: c.potentialLine, width: 2 });
        // levels and radial functions
        const la = st.lFrom === null ? 1 : U.ease((st.T - st.tChange - 0.45) / 0.6);
        const amp0 = (Emax - Emin) * 0.06;
        res.E.forEach((E0, i) => {
          const E = Es[i];
          if (E > Emax) return;
          const on = i === st.sel;
          let x0 = null, x1 = null;
          for (let k = 0; k < n; k++) if (Ve[k] <= E) { if (x0 === null) x0 = xs[k]; x1 = xs[k]; }
          if (x0 === null) { x0 = xr[0]; x1 = xr[0]; }
          const gapLo = i > 0 ? E - Es[i - 1] : (Es[1] !== undefined ? Es[1] - E : amp0 * 3), gapHi = Es[i + 1] !== undefined ? Es[i + 1] - E : gapLo;
          const amp = Math.min(0.45 * Math.min(gapLo, gapHi), amp0 * 1.6);
          const u = res.psi[i], inf = res.info[i];
          ctx.globalAlpha = la;
          P.hline(ctx, F, E, { color: on ? c.purple : c.fg3, width: on ? 2 : 1, x0: x0, x1: x1, alpha: on ? 1 : 0.7 });
          const ys = new Float64Array(u.length);
          if (st.show === 'u') for (let k = 0; k < u.length; k++) ys[k] = E + amp * u[k] / inf.max;
          else for (let k = 0; k < u.length; k++) ys[k] = E + amp * 1.6 * (u[k] * u[k]) / (inf.max * inf.max);
          if (st.show === 'prob') P.area(ctx, F, res.x, ys, { base: E, color: on ? c.purple : c.sky, alpha: on ? 0.28 : 0.12 });
          P.path(ctx, F, res.x, ys, { color: on ? c.purple : c.sky, width: on ? 2.6 : 1.6, alpha: on ? 1 : 0.85 });
          ctx.globalAlpha = 1;
        });
        // energy list
        const lx = F.x + F.w + (env.stage ? 30 : 14);
        P.text(ctx, 'l = ' + l + '  (' + LETTERS[l] + ')', lx, F.y + 4, { size: fs + 1, color: c.fg, font: P.fonts.mono(fs + 1) });
        const rowH = env.stage ? 30 : 19;
        res.E.forEach((E0, i) => {
          const on = i === st.sel, y = F.y + 30 + (env.stage ? 14 : 4) + i * rowH;
          const val = st.pot === 'coulomb' ? fmtM(Es[i], 4) : U.fmt(Es[i], 3);
          P.text(ctx, levelName(i), lx, y, { size: fs, color: on ? c.purple : c.fg2, font: P.fonts.mono(fs), alpha: la });
          P.text(ctx, val, lx + listW - 6, y, { size: fs, color: on ? c.purple : c.fg2, align: 'right', font: P.fonts.mono(fs), alpha: la });
        });
        P.text(ctx, 'E in ' + pd.unit, lx, F.y + 30 + (env.stage ? 14 : 4) + res.E.length * rowH + 4, { size: fs - 1, color: c.fg3, font: P.fonts.label(fs - 1) });
        if (env.stage && L2 > 0) {
          const yv = st.pot === 'coulomb' ? Emin + 0.86 * (Emax - Emin) : Emin + 0.55 * (Emax - Emin);
          const rr = Math.sqrt(L2 * sc / (2 * Math.max(1e-6, yv)));
          if (yv > 0 && rr > xr[0] && rr < xr[1]) P.text(ctx, 'centrifugal term', F.X(rr) + 12, F.Y(yv) + 5, { size: 16, color: c.coral, font: P.fonts.label(16) });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const i = st.sel, inf = res.info[i];
        ro.set('lev', levelName(i)); ro.set('E', (st.pot === 'coulomb' ? fmtM(Es[i], 4) : U.fmt(Es[i], 4)) + ' ' + pd.unit);
        ro.set('nodes', String(inf.nodes));
        ro.set('n', st.pot === 'coulomb' ? 'n = ' + (inf.nodes + l + 1) : st.pot === 'well' ? 'ka = ' + U.fmt(Math.sqrt(Es[i]), 4) : '2n_r + l = ' + Math.round(Es[i] - 1.5));
        ro.set('r', U.fmt(inf.r, 3) + (st.pot === 'ho' ? '' : ' a'));
        ro.set('pow', U.fmt(inf.pow, 2));
      }
      return {
        set(p) {
          let re = false;
          if (p.potential && p.potential !== st.pot) { st.pot = p.potential; st.lFrom = null; re = true; }
          if (p.l !== undefined && p.l !== st.l) { st.lFrom = p.animate === false ? null : st.l; st.tChange = st.T; st.l = p.l; re = true; }
          if (p.count) { st.count = p.count; re = true; }
          if (re) solve();
          if (p.select !== undefined) st.sel = Math.min(p.select, res.E.length - 1);
          if (p.show) st.show = p.show;
          if (sL && p.l !== undefined) sL.set(st.l, true);
        }
      };
    }
  });

  // ======================================================================
  // hydrogen — 'spectrum': levels, transitions, series, visible Balmer colors
  //            'orbital' : |ψ_nlm|² cross-section heat map plus radial probability r²|R_nl|²
  // cfg: { mode, modes, upper, lower, n, l, m, real, plane: 'xz'|'xy', boost }
  // set({ mode, upper, lower, n, l, m, real, plane, boost })
  // ======================================================================
  const RYD = 13.6057, HC = 1239.84;
  const SERIES = { 1: 'Lyman', 2: 'Balmer', 3: 'Paschen' };
  const MEASURED = { '3-2': 656.3, '4-2': 486.1, '5-2': 434.0, '6-2': 410.2, '7-2': 397.0, '2-1': 121.6 }; // nm; Balmer in air, Lyman alpha in vacuum
  function waveRGB(nm) { // approximate color of a spectral line as the eye sees it
    let r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = (440 - nm) / 60; b = 1; }
    else if (nm >= 440 && nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm >= 490 && nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm >= 510 && nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm >= 580 && nm < 645) { r = 1; g = (645 - nm) / 65; }
    else if (nm >= 645 && nm <= 780) { r = 1; }
    const f = nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.35 + 0.65 * (780 - nm) / 80 : 1;
    const gm = x => 255 * Math.pow(Math.max(0, x * f), 0.8);
    return [gm(r), gm(g), gm(b)];
  }
  QM.u4.waveRGB = waveRGB;
  const REAL_NAMES = {
    '1,1': 'p_x', '1,-1': 'p_y', '1,0': 'p_z',
    '2,0': 'd_z²', '2,1': 'd_xz', '2,-1': 'd_yz', '2,2': 'd_x²−y²', '2,-2': 'd_xy',
    '3,0': 'f_z³', '3,1': 'f_xz²', '3,-1': 'f_yz²', '3,2': 'f_z(x²−y²)', '3,-2': 'f_xyz', '3,3': 'f_x(x²−3y²)', '3,-3': 'f_y(3x²−y²)'
  };
  function orbitalName(n, l, m, real) { // plain text, with an underscore before the subscript
    if (l === 0) return n + 's';
    if (real && REAL_NAMES[l + ',' + m]) return n + REAL_NAMES[l + ',' + m];
    return n + LETTERS[l] + ', m = ' + minus(String(m));
  }
  function subText(ctx, str, x, y, size, color) { // draws "2p_x" as 2p with a lowered, smaller x
    const i = str.indexOf('_');
    ctx.save(); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = P.fonts.label(size);
    const a = i < 0 ? str : str.slice(0, i);
    ctx.fillText(a, x, y);
    if (i >= 0) { const wa = ctx.measureText(a).width; ctx.font = P.fonts.label(Math.round(size * 0.72)); ctx.fillText(str.slice(i + 1), x + wa + 1, y + size * 0.28); }
    ctx.restore();
  }
  QM.u4.orbitalName = orbitalName;
  QM.sim('hydrogen', {
    title: 'The hydrogen atom',
    tag: 'COULOMB POTENTIAL',
    mount(env, cfg) {
      const modes = cfg.modes || [cfg.mode || 'spectrum'];
      const st = {
        mode: cfg.mode || modes[0], up: cfg.upper || 3, lo: cfg.lower || 2,
        n: cfg.n || 2, l: cfg.l === undefined ? 1 : cfg.l, m: cfg.m || 0, real: !!cfg.real, plane: cfg.plane || 'xz', boost: cfg.boost !== false, T: 0, maxN: cfg.maxN || 6, t0: -1e9
      };
      const fixQ = () => { st.n = U.clamp(st.n, 1, st.maxN); st.l = U.clamp(st.l, 0, st.n - 1); st.m = U.clamp(st.m, -st.l, st.l); st.lo = U.clamp(st.lo, 1, 3); st.up = U.clamp(st.up, st.lo + 1, 7); };
      fixQ();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      const groups = { spectrum: [], orbital: [] };
      let sUp, sLo, sN, sLl, sMm, tReal;
      if (!env.stage) {
        if (modes.length > 1) UI.seg(ctl, { label: 'View', options: [['spectrum', 'Energy levels and spectrum'], ['orbital', 'Orbitals']], value: st.mode, onChange: v => { st.mode = v; syncGroups(); } });
        sUp = UI.slider(ctl, { label: 'Upper level $n_i$', min: 2, max: 7, step: 1, value: st.up, fmt: v => String(v), onInput: v => { st.up = v; if (st.lo >= v) { st.lo = Math.min(3, v - 1); sLo.set(st.lo, true); } fixQ(); sUp.set(st.up, true); st.t0 = st.T; } });
        sLo = UI.slider(ctl, { label: 'Lower level $n_f$', min: 1, max: 3, step: 1, value: st.lo, fmt: v => String(v), onInput: v => { st.lo = v; if (st.up <= v) { st.up = v + 1; sUp.set(st.up, true); } st.t0 = st.T; } });
        const row = UI.row(ctl);
        [[1, 'Lyman'], [2, 'Balmer'], [3, 'Paschen']].forEach(([lo, name]) => UI.button(row, { label: name, onClick: () => { st.lo = lo; st.up = Math.max(st.up, lo + 1); fixQ(); sLo.set(st.lo, true); sUp.set(st.up, true); st.t0 = st.T; } }));
        groups.spectrum.push(sUp.el, sLo.el, row);
        sN = UI.slider(ctl, { label: 'Principal $n$', min: 1, max: st.maxN, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; fixQ(); syncQ(); recompute(); } });
        sLl = UI.slider(ctl, { label: 'Orbital $l$', min: 0, max: st.n - 1, step: 1, value: st.l, fmt: v => String(v), onInput: v => { st.l = v; fixQ(); syncQ(); recompute(); } });
        sMm = UI.slider(ctl, { label: 'Magnetic $m$', min: -st.l, max: st.l, step: 1, value: st.m, fmt: v => minus(String(v)), onInput: v => { st.m = v; recompute(); } });
        tReal = UI.toggle(ctl, { label: 'Real orbitals ($p_x$, $p_y$, ...)', value: st.real, onChange: v => { st.real = v; recompute(); } });
        const sPl = UI.seg(ctl, { label: 'Slice', options: [['xz', '$x$–$z$ plane'], ['xy', '$x$–$y$ plane']], value: st.plane, onChange: v => { st.plane = v; recompute(); } });
        const sB = UI.seg(ctl, { label: 'Brightness', options: [['lin', 'Linear in $|\\psi|^2$'], ['boost', 'Boost faint regions']], value: st.boost ? 'boost' : 'lin', onChange: v => { st.boost = v === 'boost'; recompute(); } });
        const msg = UI.msg(ctl, 'The map is a slice through the nucleus. The gold mark on the radial plot is the most probable radius; the teal mark is $\\langle r\\rangle$.');
        groups.orbital.push(sN.el, sLl.el, sMm.el, tReal.el, sPl.el, sB.el, msg.el);
      }
      function syncQ() { if (!sN) return; sN.set(st.n, true); sLl.input.max = String(st.n - 1); sLl.set(st.l, true); sMm.input.min = String(-st.l); sMm.input.max = String(st.l); sMm.set(st.m, true); }
      // readouts: one set per mode, only the current mode's set is shown
      const roSpec = UI.readouts(env.readoutsEl, [{ key: 'dE', label: 'photon energy' }, { key: 'lam', label: '$\\lambda$, Bohr formula' }, { key: 'meas', label: '$\\lambda$, measured' }, { key: 'f', label: 'frequency' }, { key: 'ser', label: 'series' }, { key: 'reg', label: 'region' }]);
      const roOrb = UI.readouts(env.readoutsEl, [{ key: 'name', label: 'orbital' }, { key: 'E', label: '$E_n$' }, { key: 'rn', label: 'radial nodes' }, { key: 'an', label: 'angular nodes' }, { key: 'rmp', label: 'most probable $r$' }, { key: 'rav', label: '$\\langle r\\rangle$' }, { key: 'inv', label: '$\\langle 1/r\\rangle$' }]);
      const roEls = env.readoutsEl ? Array.from(env.readoutsEl.children) : [];
      function syncGroups() {
        Object.keys(groups).forEach(k => groups[k].forEach(el => { el.hidden = k !== st.mode; }));
        roEls.forEach((e, i) => { e.hidden = (i < 6) !== (st.mode === 'spectrum'); });
      }
      syncGroups();
      // ---------- orbital data ----------
      let orb = null;
      const off = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      function recompute() {
        const n = st.n, l = st.l, m = st.m, real = st.real;
        const Rv = 1.9 * n * n + 3.2;
        const res = env.stage ? 260 : 220;
        // radial table
        const NR = 1500, rmax = Rv * 1.5, R2 = new Float64Array(NR + 1);
        for (let i = 0; i <= NR; i++) { const Rr = N.hydrogenR(n, l, rmax * i / NR); R2[i] = Rr * Rr; }
        const R2at = r => { const t = r / rmax * NR, i = Math.floor(t); if (i >= NR) return 0; return R2[i] + (R2[i + 1] - R2[i]) * (t - i); };
        const img = new Float32Array(res * res);
        let mx = 0;
        for (let iy = 0; iy < res; iy++) for (let ix = 0; ix < res; ix++) {
          const a = -Rv + 2 * Rv * (ix + 0.5) / res, b = Rv - 2 * Rv * (iy + 0.5) / res;
          const x = a, y = st.plane === 'xy' ? b : 0, z = st.plane === 'xy' ? 0 : b;
          const r = Math.hypot(x, y, z) || 1e-9, th = Math.acos(U.clamp(z / r, -1, 1)), ph = Math.atan2(y, x);
          let ang;
          if (real) { const yv = N.Yreal(l, m, th, ph); ang = yv * yv; } else { const zz = N.Ylm(l, m, th, ph); ang = zz.re * zz.re + zz.im * zz.im; }
          const v = R2at(r) * ang;
          img[iy * res + ix] = v; if (v > mx) mx = v;
        }
        // radial probability, most probable radius
        // the radial plot runs past the slice so that the outer tail of the distribution is visible
        const RP = 1.4 * Rv, np = 900, rs = new Float64Array(np), Pr = new Float64Array(np);
        let pmax = 0, imax = 0;
        for (let i = 0; i < np; i++) { const r = RP * i / (np - 1); rs[i] = r; const Rr = N.hydrogenR(n, l, r); Pr[i] = r * r * Rr * Rr; if (Pr[i] > pmax) { pmax = Pr[i]; imax = i; } }
        let rmp = rs[imax];
        if (imax > 0 && imax < np - 1) { const y0 = Pr[imax - 1], y1 = Pr[imax], y2 = Pr[imax + 1], d = (y0 - 2 * y1 + y2); if (d !== 0) rmp = rs[imax] + 0.5 * (y0 - y2) / d * (rs[1] - rs[0]); }
        const nodes = [];
        for (let i = 1; i < np; i++) { const a = N.hydrogenR(n, l, rs[i - 1] + 1e-9), b = N.hydrogenR(n, l, rs[i]); if (a * b < 0) nodes.push(rs[i - 1] + (rs[i] - rs[i - 1]) * a / (a - b)); }
        orb = { n: n, l: l, m: m, real: real, Rv: Rv, RP: RP, res: res, img: img, mx: mx || 1, rs: rs, Pr: Pr, pmax: pmax, rmp: rmp, rav: 0.5 * (3 * n * n - l * (l + 1)), nodes: nodes, mode: null, plane: st.plane, boost: st.boost };
        paint();
        st.t0 = st.T;
      }
      function paint() {
        if (!off || !orb) return;
        const mode = env.mode(), res = orb.res;
        off.width = res; off.height = res;
        const octx = off.getContext('2d'), id = octx.createImageData(res, res), L = ramp(mode);
        for (let k = 0; k < res * res; k++) {
          let t = orb.img[k] / orb.mx; if (orb.boost) t = Math.sqrt(t);
          const i = 3 * Math.max(0, Math.min(255, Math.round(t * 255)));
          id.data[4 * k] = L[i]; id.data[4 * k + 1] = L[i + 1]; id.data[4 * k + 2] = L[i + 2]; id.data[4 * k + 3] = 255;
        }
        octx.putImageData(id, 0, 0);
        orb.mode = mode;
      }
      recompute();
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        if (st.mode === 'spectrum') drawSpectrum(ctx, w, h, c, mode, fs); else drawOrbital(ctx, w, h, c, mode, fs);
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
      }
      const E = n => -RYD / (n * n);
      function drawSpectrum(ctx, w, h, c, mode, fs) {
        const narrow = w < 520;
        // ----- level diagram (left) -----
        const Lw = narrow ? w : w * 0.4;
        const Lh = narrow ? h * 0.5 : h;
        const F = P.frame(env.stage ? 96 : 54, env.stage ? 30 : 22, Lw - (env.stage ? 96 : 54) - (env.stage ? 96 : 62), Lh - (env.stage ? 66 : 44), [0, 1], [-14.4, 0.9]);
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1;
        P.text(ctx, 'E (eV)', F.x - (env.stage ? 86 : 50), F.y + 2, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.hline(ctx, F, 0, { color: c.fg3, width: 1 });
        P.text(ctx, '0, ionized', F.x + F.w + 8, F.Y(0) - 4, { size: fs - 1, color: c.fg3, font: P.fonts.mono(fs - 1) });
        // labels: n = 1, 2, 3 always; above that the levels crowd toward zero, so label only the one that matters
        const topLab = st.up >= 4 ? st.up : 4;
        for (let n = 1; n <= 7; n++) {
          const sel = n === st.up || n === st.lo;
          P.hline(ctx, F, E(n), { color: sel ? c.fg : c.fg3, width: sel ? 2.2 : 1.2 });
          if (n <= 3 || n === topLab) {
            P.text(ctx, 'n = ' + n, F.x - 8, F.Y(E(n)) + 4, { size: fs, color: sel ? c.fg : c.fg2, align: 'right', font: P.fonts.mono(fs) });
            P.text(ctx, minus(U.fmt(E(n), 2)), F.x + F.w + 8, F.Y(E(n)) + (n === topLab ? 8 : 4), { size: fs - 1, color: sel ? c.fg : c.fg3, font: P.fonts.mono(fs - 1) });
          }
        }
        // transition arrows: every line of the three series, faint; the chosen one bold
        const ax = (lo, up) => F.x + F.w * (0.1 + 0.3 * (lo - 1) + 0.034 * (up - lo - 1));
        for (let lo = 1; lo <= 3; lo++) for (let up = lo + 1; up <= 7; up++) {
          if (lo === st.lo && up === st.up) continue;
          const x = ax(lo, up);
          P.arrow(ctx, x, F.Y(E(up)), x, F.Y(E(lo)), { color: lo === st.lo ? c.fg3 : c.grid, width: 1.4, head: env.stage ? 9 : 7 });
        }
        for (let lo = 1; lo <= 3; lo++) P.text(ctx, SERIES[lo], ax(lo, lo + 1) - 4, F.Y(E(lo)) + (env.stage ? 26 : 17), { size: fs - 1, color: lo === st.lo ? c.fg : c.fg3, font: P.fonts.label(fs - 1) });
        const dE = E(st.up) - E(st.lo), lam = HC / dE, vis = lam >= 380 && lam <= 750;
        const pc = vis ? rgbStr(waveRGB(lam)) : c.purple;
        const x = ax(st.lo, st.up), yU = F.Y(E(st.up)), yL = F.Y(E(st.lo));
        P.arrow(ctx, x, yU, x, yL, { color: pc, width: env.stage ? 4 : 3, head: env.stage ? 14 : 10 });
        // a photon leaves the atom on each drop (pure function of time)
        const cyc = 2.4, ph = ((st.T - st.t0) % cyc + cyc) % cyc / cyc;
        const yDot = ph < 0.35 ? U.lerp(yU, yL, U.easeInOut(ph / 0.35)) : yL;
        P.dot(ctx, x, yDot, { r: env.stage ? 7 : 5, color: c.fg, ring: c.bg });
        if (ph > 0.3) {
          const k = (ph - 0.3) / 0.7, px0 = x + 10 + k * (Lw - x - 20) * 0.95, py0 = (yU + yL) / 2;
          const wl = env.stage ? 15 : 10, amp = env.stage ? 7 : 5;
          ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.strokeStyle = pc; ctx.lineWidth = env.stage ? 2.5 : 2; ctx.beginPath();
          for (let i = 0; i <= 40; i++) { const s = i / 40, xx = px0 + s * wl * 3.2, env_ = Math.sin(PI * s); ctx[i ? 'lineTo' : 'moveTo'](xx, py0 - amp * env_ * Math.sin(2 * PI * s * 3.2)); }
          ctx.stroke(); ctx.restore();
        }
        // ----- spectrum rows (right) -----
        const Sx = narrow ? 50 : Lw + (env.stage ? 30 : 18), Sw = (narrow ? w - 50 : w - Sx) - (env.stage ? 30 : 16);
        const Sy = narrow ? Lh + 10 : (env.stage ? 40 : 26);
        const Sh = (narrow ? h - Lh - 20 : h - Sy - (env.stage ? 30 : 20));
        const rowsH = Sh * 0.6, rowH = rowsH / 3;
        const lmin = Math.log10(85), lmax = Math.log10(2000);
        const X = nm => Sx + (Math.log10(nm) - lmin) / (lmax - lmin) * Sw;
        // visible band
        ctx.fillStyle = c.grid; ctx.globalAlpha = mode === 'dark' ? 0.9 : 0.7; ctx.fillRect(X(380), Sy, X(750) - X(380), rowsH); ctx.globalAlpha = 1;
        P.text(ctx, 'visible', (X(380) + X(750)) / 2, Sy + 12, { size: fs - 2, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 2) });
        const serCol = { 1: c.purple, 2: c.teal, 3: c.coral };
        for (let lo = 1; lo <= 3; lo++) {
          const y0 = Sy + (lo - 1) * rowH + rowH * 0.28, y1 = Sy + lo * rowH - rowH * 0.12;
          P.text(ctx, SERIES[lo] + '  (to n = ' + lo + ')', Sx + 4, y0 - 4, { size: fs - 1, color: lo === st.lo ? c.fg : c.fg2, font: P.fonts.label(fs - 1) });
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Sx, y1 + 0.5); ctx.lineTo(Sx + Sw, y1 + 0.5); ctx.stroke();
          for (let up = 30; up > lo; up--) {
            const lam_ = HC / (E(up) - E(lo)), xx = X(lam_);
            const sel = lo === st.lo && up === st.up;
            ctx.strokeStyle = sel ? (lam_ >= 380 && lam_ <= 750 ? rgbStr(waveRGB(lam_)) : c.fg) : serCol[lo];
            ctx.globalAlpha = sel ? 1 : up <= 7 ? 0.95 : 0.35;
            ctx.lineWidth = sel ? (env.stage ? 4 : 3) : up <= 7 ? 1.6 : 1;
            ctx.beginPath(); ctx.moveTo(xx, sel ? y0 - 2 : y0 + (y1 - y0) * 0.25); ctx.lineTo(xx, y1); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          const lim = HC / (-E(lo)), xl = X(lim), leftRoom = xl - Sx > (env.stage ? 150 : 100);
          const xa = X(HC / (E(lo + 1) - E(lo)));
          P.text(ctx, 'limit ' + Math.round(lim) + ' nm', leftRoom ? xl - 5 : xa + 8, y1 - 4, { size: fs - 2, color: c.fg3, align: leftRoom ? 'right' : 'left', font: P.fonts.mono(fs - 2) });
        }
        // log axis ticks
        const yA = Sy + rowsH + 6;
        [100, 200, 500, 1000, 2000].forEach(v => { P.text(ctx, v >= 1000 ? (v / 1000) + ' μm' : v + ' nm', X(v), yA + fs, { size: fs - 1, color: c.fg3, align: 'center', font: P.fonts.tick(fs - 1) }); });
        P.text(ctx, 'wavelength, log scale', Sx + Sw, Sy - 6, { size: fs - 2, color: c.fg3, align: 'right', font: P.fonts.mono(fs - 2) });
        // ----- what the eye sees: the visible Balmer lines -----
        const By = Sy + rowsH + 2 * fs + 22, Bh = Sh - (By - Sy) - (env.stage ? 46 : 32);
        if (Bh > 20) {
          const bx0 = Sx, bw = Sw, Xl = nm => bx0 + (nm - 380) / (700 - 380) * bw;
          ctx.fillStyle = '#0A0A0B'; ctx.fillRect(bx0, By, bw, Bh);
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(bx0 + 0.5, By + 0.5, bw - 1, Bh - 1);
          for (let up = 12; up >= 3; up--) {
            const lam_ = HC / (E(up) - E(2));
            if (lam_ < 380) continue;
            const col = waveRGB(lam_), br = up <= 6 ? 1 : 0.55;
            ctx.fillStyle = rgbStr(col.map(v => v * br)); ctx.fillRect(Xl(lam_) - (env.stage ? 2.5 : 1.8), By + 4, env.stage ? 5 : 3.6, Bh - 8);
          }
          P.text(ctx, 'Balmer lines through a spectroscope', bx0, By - 6, { size: fs - 1, color: c.fg2, font: P.fonts.label(fs - 1) });
          [[3, 656.3], [4, 486.1], [5, 434.0], [6, 410.2]].forEach(([up, meas], k) => P.text(ctx, meas.toFixed(1), Xl(HC / (E(up) - E(2))), By + Bh + fs + 2 + (k === 3 ? fs + 2 : 0), { size: fs - 2, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 2) }));
          P.text(ctx, 'measured, nm', bx0 + bw, By - 6, { size: fs - 2, color: c.fg3, align: 'right', font: P.fonts.mono(fs - 2) });
          if (st.lo === 2 && lam >= 380 && lam <= 700) { const xm = Xl(lam); ctx.fillStyle = c.fg; ctx.beginPath(); ctx.moveTo(xm, By - 1); ctx.lineTo(xm - 6, By - 10); ctx.lineTo(xm + 6, By - 10); ctx.closePath(); ctx.fill(); }
        }
        // readouts
        const key = st.up + '-' + st.lo;
        roSpec.set('dE', U.fmt(dE, 3) + ' eV'); roSpec.set('lam', U.fmt(lam, 1) + ' nm'); roSpec.set('meas', MEASURED[key] ? MEASURED[key].toFixed(1) + ' nm' : '—');
        roSpec.set('f', U.fmt(dE / 4.135668e-15 / 1e14, 3) + '×10¹⁴ Hz'); roSpec.set('ser', SERIES[st.lo] + ' (' + st.up + ' → ' + st.lo + ')');
        roSpec.set('reg', lam < 380 ? 'ultraviolet' : lam <= 750 ? 'visible' : 'infrared');
        if (env.stage) {
          const txt = st.up + ' → ' + st.lo + ':  ' + U.fmt(dE, 3) + ' eV,  ' + U.fmt(lam, 1) + ' nm';
          ctx.fillStyle = pc; ctx.fillRect(F.x - 60, h - 24, 18, 18);
          P.text(ctx, txt, F.x - 32, h - 9, { size: 19, color: c.fg, font: P.fonts.mono(19) });
        }
      }
      function drawOrbital(ctx, w, h, c, mode, fs) {
        if (orb.mode !== mode) paint();
        const narrow = w < 520;
        const pad = env.stage ? 34 : 22;
        const side = narrow ? Math.min(w - 2 * pad, h * 0.55) : Math.min(h - 2 * pad - (env.stage ? 30 : 18), w * 0.5);
        const hx = pad + (env.stage ? 26 : 16), hy = pad + (env.stage ? 18 : 10);
        // cross-fade when the orbital changes
        const a = U.ease((st.T - st.t0) / 0.6);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.max(0.15, a);
        ctx.drawImage(off, hx, hy, side, side); ctx.restore();
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, hy + 0.5, side - 1, side - 1);
        const ax2 = st.plane === 'xy' ? 'y' : 'z';
        P.text(ctx, 'x', hx + side - 4, hy + side / 2 - 6, { size: fs, color: c.fg3, align: 'right', font: P.fonts.mono(fs) });
        P.text(ctx, ax2, hx + side / 2 + 6, hy + fs + 4, { size: fs, color: c.fg3, font: P.fonts.mono(fs) });
        ctx.strokeStyle = c.fg3; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.moveTo(hx, hy + side / 2 + 0.5); ctx.lineTo(hx + side, hy + side / 2 + 0.5); ctx.moveTo(hx + side / 2 + 0.5, hy); ctx.lineTo(hx + side / 2 + 0.5, hy + side); ctx.stroke(); ctx.globalAlpha = 1;
        P.text(ctx, '−' + U.fmt(orb.Rv, 0) + 'a', hx, hy + side + fs + 6, { size: fs - 1, color: c.fg3, font: P.fonts.tick(fs - 1) });
        P.text(ctx, '+' + U.fmt(orb.Rv, 0) + 'a', hx + side, hy + side + fs + 6, { size: fs - 1, color: c.fg3, align: 'right', font: P.fonts.tick(fs - 1) });
        const nm = orbitalName(orb.n, orb.l, orb.m, orb.real);
        subText(ctx, nm, hx + 8, hy + fs + 8, fs + 3, mode === 'dark' ? '#F8F8F8' : '#0A0A0B');
        P.text(ctx, '|ψ|² in the ' + (st.plane === 'xy' ? 'x–y' : 'x–z') + ' plane', hx, hy - 8, { size: fs - 1, color: c.fg2, font: P.fonts.label(fs - 1) });
        if (orb.mx < 1e-30 || !isFinite(orb.mx)) P.text(ctx, 'zero everywhere in this plane', hx + side / 2, hy + side / 2 + 28, { size: fs, color: c.fg2, align: 'center', font: P.fonts.label(fs) });
        // ----- radial probability -----
        const gx = narrow ? 46 : hx + side + (env.stage ? 80 : 50), gw = narrow ? w - 46 - 20 : w - gx - (env.stage ? 30 : 16);
        const gy = narrow ? hy + side + 40 : hy + 20, gh = narrow ? h - gy - 40 : side - 40;
        const G = P.frame(gx, gy, gw, gh, [0, orb.RP], [0, orb.pmax * 1.18]);
        P.grid(ctx, G, c, { font: fs, nx: 5, yticks: [0], ylabels: false, xlabel: 'r / a' });
        P.text(ctx, 'radial probability  r² |R(r)|²', G.x, G.y - 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.area(ctx, G, orb.rs, orb.Pr, { color: c.purple, alpha: 0.22 });
        P.path(ctx, G, orb.rs, orb.Pr, { color: c.purple, width: env.stage ? 3 : 2.4, upto: a });
        orb.nodes.forEach(r => P.dot(ctx, G.X(r), G.Y(0), { r: env.stage ? 5 : 4, color: c.fg2, ring: c.bg }));
        P.vline(ctx, G, orb.rmp, { color: c.gold, width: 2, y0: 0, y1: orb.pmax * 1.1 });
        P.vline(ctx, G, orb.rav, { color: c.teal, width: 2, y0: 0, y1: orb.pmax * 1.1 });
        const lr = G.X(orb.rmp) < G.X(orb.rav);
        P.text(ctx, 'r = ' + U.fmt(orb.rmp, 2) + 'a', G.X(orb.rmp) + (lr ? -6 : 6), G.Y(orb.pmax * 1.13), { size: fs - 1, color: c.gold, align: lr ? 'right' : 'left', font: P.fonts.mono(fs - 1) });
        P.text(ctx, '⟨r⟩ = ' + U.fmt(orb.rav, 2) + 'a', G.X(orb.rav) + (lr ? 6 : -6), G.Y(orb.pmax * 1.13), { size: fs - 1, color: c.teal, align: lr ? 'left' : 'right', font: P.fonts.mono(fs - 1) });
        // readouts
        roOrb.set('name', nm); roOrb.set('E', minus(U.fmt(-RYD / (orb.n * orb.n), 3)) + ' eV');
        roOrb.set('rn', String(orb.n - orb.l - 1));
        // real orbitals (and m = 0) have l angular nodal surfaces; a complex state with m ≠ 0 has l − |m| cones plus a nodal line on the z axis
        const am = Math.abs(orb.m); roOrb.set('an', orb.real || am === 0 ? String(orb.l) : (orb.l - am) + (orb.l - am === 1 ? ' cone' : ' cones') + ' + z axis');
        roOrb.set('rmp', U.fmt(orb.rmp, 3) + ' a'); roOrb.set('rav', U.fmt(orb.rav, 3) + ' a'); roOrb.set('inv', U.fmt(1 / (orb.n * orb.n), 4) + ' /a');
      }
      return {
        set(p) {
          if (p.mode) { st.mode = p.mode; syncGroups(); }
          let q = false;
          ['n', 'l', 'm'].forEach(k => { if (p[k] !== undefined) { st[k] = p[k]; q = true; } });
          if (p.real !== undefined) { st.real = p.real; q = true; if (tReal) tReal.set(st.real, true); }
          if (p.plane) { st.plane = p.plane; q = true; }
          if (p.boost !== undefined) { st.boost = p.boost; q = true; }
          if (p.upper !== undefined) st.up = p.upper;
          if (p.lower !== undefined) st.lo = p.lower;
          fixQ();
          if (p.upper !== undefined || p.lower !== undefined) { st.t0 = st.T; if (sUp) { sUp.set(st.up, true); sLo.set(st.lo, true); } }
          if (q) { syncQ(); recompute(); }
        }
      };
    }
  });

  // ======================================================================
  // vectorModel — cones of fixed L² and L_z: |L| = √(j(j+1)) ħ, L_z = m ħ
  // cfg: { j, m, half, all, precess, yaw, pitch, jmax }
  // set({ j, m, half, all, precess })
  // ======================================================================
  QM.sim('vectorModel', {
    title: 'The vector model of angular momentum',
    tag: 'ANGULAR MOMENTUM',
    mount(env, cfg) {
      const st = { j: cfg.j === undefined ? 2 : cfg.j, m: cfg.m === undefined ? 1 : cfg.m, half: !!cfg.half, all: cfg.all !== false, precess: cfg.precess !== false, yaw: cfg.yaw === undefined ? -0.55 : cfg.yaw, pitch: cfg.pitch === undefined ? 0.26 : cfg.pitch, T: 0, jmax: cfg.jmax || 4 };
      const fixJ = () => { if (!st.half) st.j = Math.round(st.j); st.j = U.clamp(st.j, 0, st.jmax); const k = Math.round(st.m - st.j); st.m = U.clamp(st.j + k, -st.j, st.j); if (Math.abs((st.m - st.j) - Math.round(st.m - st.j)) > 1e-9) st.m = st.j; };
      fixJ();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sJ = null, sM = null;
      if (!env.stage) {
        sJ = UI.slider(ctl, { label: 'Quantum number $l$ (or $j$)', min: 0, max: st.jmax, step: st.half ? 0.5 : 1, value: st.j, fmt: v => jStr(v), onInput: v => { st.j = v; st.m = Math.min(Math.max(st.m, -v), v); st.m = st.j - Math.round(st.j - st.m); fixJ(); syncM(); } });
        sM = UI.slider(ctl, { label: 'Projection $m$', min: -st.j, max: st.j, step: 1, value: st.m, fmt: v => fracStr(v), onInput: v => { st.m = v; } });
        UI.toggle(ctl, { label: 'Allow half-integers (spin)', value: st.half, onChange: v => { st.half = v; sJ.input.step = v ? '0.5' : '1'; fixJ(); sJ.set(st.j, true); syncM(); } });
        UI.toggle(ctl, { label: 'Show every cone', value: st.all, onChange: v => { st.all = v; } });
        UI.toggle(ctl, { label: 'Sweep the vector around its cone', value: st.precess, onChange: v => { st.precess = v; } });
        UI.msg(ctl, 'A picture of what is known, not a motion. $L^2$ and $L_z$ are sharp; $L_x$ and $L_y$ are not, so the vector is drawn somewhere on a cone. Drag to turn the view.');
      }
      function syncM() { if (!sM) return; sM.input.min = String(-st.j); sM.input.max = String(st.j); sM.set(st.m, true); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'jm', label: '$(l, m)$' }, { key: 'L', label: '$|\\mathbf{L}|/\\hbar$' }, { key: 'Lz', label: '$L_z/\\hbar$' }, { key: 'th', label: 'cone half-angle' }, { key: 'lx', label: '$\\langle L_x^2\\rangle/\\hbar^2$' }, { key: 'cnt', label: 'values of $m$' }]);
      dragRotate(cv, st);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12.5;
        const j = st.j, L = Math.sqrt(j * (j + 1));
        const V = viewer(st.yaw, st.pitch);
        const ext = Math.max(L, 0.75) + 0.55;
        const S = (h * 0.43) / ext, cx = w * (env.stage ? 0.42 : 0.44), cy = h * 0.5;
        const pr = (x, y, z) => { const v = V(x, y, z), s = 7 / (7 - v[2] / ext); return [cx + v[0] * S * s, cy - v[1] * S * s, v[2]]; };
        // sphere of radius |L|
        if (L > 0) { ctx.strokeStyle = c.grid; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, L * S, 0, 2 * PI); ctx.stroke(); }
        // z axis with ticks at m
        const pTop = pr(0, 0, ext), pBot = pr(0, 0, -ext);
        P.arrow(ctx, pBot[0], pBot[1], pTop[0], pTop[1], { color: c.fg3, width: 1.6, head: env.stage ? 12 : 9 });
        P.text(ctx, 'z', pTop[0] + 10, pTop[1] + 4, { size: fs, color: c.fg2, font: P.fonts.mono(fs) });
        const ms = []; for (let k = 0; k <= Math.round(2 * j); k++) ms.push(-j + k);
        const labX = cx - Math.max(L, 0.75) * S - (env.stage ? 26 : 16);
        P.text(ctx, 'L_z / ħ', labX, cy - Math.max(L, 0.75) * S - (env.stage ? 18 : 12), { size: fs - 1, color: c.fg3, align: 'right', font: P.fonts.mono(fs - 1) });
        ms.forEach(m => { const p = pr(0, 0, m); const on = Math.abs(m - st.m) < 1e-9; ctx.strokeStyle = on ? c.gold : c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p[0] - 7, p[1]); ctx.lineTo(p[0] + 7, p[1]); ctx.stroke(); P.text(ctx, fracStr(m).replace('+', m > 0 ? '+' : ''), labX, p[1] + 5, { size: fs, color: on ? c.gold : c.fg3, align: 'right', font: P.fonts.mono(fs) }); });
        // cones: circle at height m with radius √(L² − m²)
        const ring = (m, col, wdt, alphaF, alphaB) => {
          const rho = Math.sqrt(Math.max(0, L * L - m * m));
          let prevP = null;
          for (let k = 0; k <= 96; k++) {
            const a = 2 * PI * k / 96, p = pr(rho * Math.cos(a), rho * Math.sin(a), m);
            if (prevP) { ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.globalAlpha = (p[2] + prevP[2]) / 2 >= 0 ? alphaF : alphaB; ctx.beginPath(); ctx.moveTo(prevP[0], prevP[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
            prevP = p;
          }
          ctx.globalAlpha = 1;
        };
        const O = pr(0, 0, 0);
        if (L > 0) {
          if (st.all) ms.forEach(m => { if (Math.abs(m - st.m) > 1e-9) ring(m, c.fg3, 1.3, 0.75, 0.3); });
          const m = st.m, rho = Math.sqrt(Math.max(0, L * L - m * m));
          // generator lines of the selected cone
          for (let k = 0; k < 16; k++) { const a = 2 * PI * k / 16, p = pr(rho * Math.cos(a), rho * Math.sin(a), m); ctx.strokeStyle = c.purple; ctx.globalAlpha = p[2] >= 0 ? 0.32 : 0.14; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
          ctx.globalAlpha = 1;
          ring(m, c.purple, env.stage ? 3 : 2.4, 1, 0.45);
          // the vector somewhere on its cone
          const phi = st.precess ? 0.85 * st.T : 0.6;
          const tip = pr(rho * Math.cos(phi), rho * Math.sin(phi), m), foot = pr(0, 0, m);
          ctx.strokeStyle = c.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(foot[0], foot[1]); ctx.stroke();
          P.arrow(ctx, O[0], O[1], tip[0], tip[1], { color: c.purple, width: env.stage ? 4.5 : 3.2, head: env.stage ? 16 : 12 });
          P.dot(ctx, foot[0], foot[1], { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
          // angle arc from the z axis to the vector
          const th = Math.acos(U.clamp(m / L, -1, 1)), ra = 0.32 * L;
          ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let k = 0; k <= 30; k++) { const t = th * k / 30, p = pr(ra * Math.sin(t) * Math.cos(phi), ra * Math.sin(t) * Math.sin(phi), ra * Math.cos(t)); ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1]); }
          ctx.stroke();
          // labels, kept at the right of the figure
          const t1 = '|L| = √(' + jStr(j) + '·' + jStr(j + 1) + ') ħ = ' + U.fmt(L, 3) + ' ħ';
          ctx.font = P.fonts.mono(fs); const tw = ctx.measureText(t1).width;
          const lx = Math.min(w * 0.72, w - tw - (env.stage ? 24 : 12)), ly = h * 0.2;
          P.text(ctx, t1, lx, ly, { size: fs, color: c.purple, font: P.fonts.mono(fs) });
          P.text(ctx, 'L_z = ' + fracStr(m).replace('+', '') + ' ħ', lx, ly + fs * 1.9, { size: fs, color: c.gold, font: P.fonts.mono(fs) });
          P.text(ctx, 'angle to z: ' + U.fmt(th * 180 / PI, 1) + '°', lx, ly + fs * 3.8, { size: fs, color: c.fg2, font: P.fonts.mono(fs) });
          P.text(ctx, (2 * j + 1) + ' values of m', lx, ly + fs * 5.7, { size: fs, color: c.fg3, font: P.fonts.mono(fs) });
        } else {
          P.dot(ctx, O[0], O[1], { r: env.stage ? 7 : 5, color: c.purple, ring: c.bg });
          P.text(ctx, 'l = 0: no angular momentum, one state', w * 0.62, h * 0.24, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('jm', '(' + jStr(j) + ', ' + fracStr(st.m).replace('+', '') + ')'); ro.set('L', U.fmt(L, 4)); ro.set('Lz', fracStr(st.m).replace('+', ''));
        ro.set('th', L > 0 ? U.fmt(Math.acos(U.clamp(st.m / L, -1, 1)) * 180 / PI, 2) + '°' : '—'); ro.set('lx', U.fmt((j * (j + 1) - st.m * st.m) / 2, 3)); ro.set('cnt', String(Math.round(2 * j + 1)));
      }
      return {
        set(p) {
          if (p.half !== undefined) st.half = p.half;
          if (p.j !== undefined) st.j = p.j;
          if (p.m !== undefined) st.m = p.m;
          if (p.all !== undefined) st.all = p.all;
          if (p.precess !== undefined) st.precess = p.precess;
          if (p.yaw !== undefined) st.yaw = p.yaw;
          fixJ();
          if (sJ) { sJ.set(st.j, true); syncM(); }
        }
      };
    }
  });

  // ======================================================================
  // sternGerlach — a chain of analyzers at chosen axes in the x–z plane; outcomes sampled with
  // the quantum probabilities; detector counts. Stage mode is a pure function of the scene clock.
  // cfg: { preset: 'zz'|'zx'|'zxz'|'angle'|'single', stages: [{th, pass}], rate, showP, seed }
  // set({ preset, stages, rate, showP, reset })
  // ======================================================================
  const SG_PRESETS = {
    single: { label: 'One analyzer', stages: [{ th: 0 }] },
    zz: { label: 'z then z', stages: [{ th: 0, pass: '+' }, { th: 0 }] },
    zx: { label: 'z then x', stages: [{ th: 0, pass: '+' }, { th: 90 }] },
    zxz: { label: 'z, x, z', stages: [{ th: 0, pass: '+' }, { th: 90, pass: '+' }, { th: 0 }] },
    angle: { label: 'z then 60°', stages: [{ th: 0, pass: '+' }, { th: 60 }] }
  };
  const SEG = { toA: 1.0, through: 0.55, toStop: 0.45, between: 0.95, toDet: 0.9 }; // seconds per leg
  QM.sim('sternGerlach', {
    title: 'Stern–Gerlach analyzers',
    tag: 'SPIN MEASUREMENT',
    mount(env, cfg) {
      const st = { stages: null, rate: cfg.rate || (env.stage ? 7 : 9), showP: cfg.showP !== false, playing: true, seed: cfg.seed || 11, T: 0, t0: 0, lastTau: 0, warm: cfg.warm === undefined ? 22 : cfg.warm };
      const setStages = list => { st.stages = list.map(s => ({ th: s.th || 0, pass: s.pass === '-' ? '-' : '+' })); };
      setStages(cfg.stages || (SG_PRESETS[cfg.preset || 'zxz'] || SG_PRESETS.zxz).stages);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 8 });
      // ---------- the stream of atoms ----------
      let outs = [], counts = null, kDone = 0, bulk = null;
      function resetStream(cold) { outs = []; kDone = 0; counts = zero(); bulk = zero(); st.t0 = st.T - (cold ? 0 : st.warm); st.lastTau = 0; }
      function zero() { return { blocked: st.stages.map(() => 0), up: 0, down: 0 }; }
      const axis = th => { const r = th * PI / 180; return [Math.sin(r), 0, Math.cos(r)]; };
      function sample(rand) {
        // unpolarized source: a random spin direction for each atom
        const zz = 2 * rand() - 1, ph = 2 * PI * rand(), s = Math.sqrt(1 - zz * zz);
        let b = [s * Math.cos(ph), s * Math.sin(ph), zz];
        const res = [];
        for (let i = 0; i < st.stages.length; i++) {
          const n = axis(st.stages[i].th), p = 0.5 * (1 + b[0] * n[0] + b[1] * n[1] + b[2] * n[2]);
          const up = rand() < p;
          res.push(up ? '+' : '-');
          b = up ? n : [-n[0], -n[1], -n[2]];
          if (i < st.stages.length - 1 && res[i] !== st.stages[i].pass) return { res: res, end: i, blocked: true };
        }
        return { res: res, end: st.stages.length - 1, blocked: false };
      }
      function outcome(k) {
        if (!outs[k]) {
          const o = sample(U.rng((st.seed * 2654435761 + k * 40503 + 977) >>> 0));
          let d = SEG.toA;
          for (let i = 0; i <= o.end; i++) { d += SEG.through; if (i < o.end) d += SEG.between; }
          d += o.blocked ? SEG.toStop : SEG.toDet;
          o.dur = d; outs[k] = o;
        }
        return outs[k];
      }
      const DMAX = () => SEG.toA + st.stages.length * SEG.through + (st.stages.length - 1) * SEG.between + SEG.toDet;
      function tally(tau) {
        if (tau < st.lastTau - 1e-9) { kDone = 0; counts = zero(); }
        st.lastTau = tau;
        const K = Math.floor(tau * st.rate);
        // atoms surely finished
        while (kDone <= K && kDone / st.rate + DMAX() <= tau) { add(counts, outcome(kDone)); kDone++; }
        const live = [], extra = zero();
        for (let k = kDone; k <= K; k++) {
          const o = outcome(k), te = k / st.rate;
          if (te + o.dur <= tau) add(extra, o); else live.push({ o: o, age: tau - te });
        }
        return { live: live, c: sum(counts, extra, bulk), emitted: K + 1 };
      }
      function add(cn, o) { if (o.blocked) cn.blocked[o.end]++; else if (o.res[o.end] === '+') cn.up++; else cn.down++; }
      function sum(a, b, c) { return { blocked: a.blocked.map((v, i) => v + b.blocked[i] + (c.blocked[i] || 0)), up: a.up + b.up + c.up, down: a.down + b.down + c.down }; }
      resetStream();
      // ---------- controls ----------
      const ctl = env.controls;
      const stageCtl = [];
      let presetSeg = null, countSeg = null;
      if (!env.stage) {
        presetSeg = UI.seg(ctl, { label: 'Setup', options: Object.keys(SG_PRESETS).map(k => [k, SG_PRESETS[k].label]), value: cfg.preset || 'zxz', onChange: v => { setStages(SG_PRESETS[v].stages); syncCtl(); resetStream(); } });
        countSeg = UI.seg(ctl, { label: 'Analyzers in the chain', options: [[1, 'One'], [2, 'Two'], [3, 'Three']], value: st.stages.length, onChange: v => { v = +v; while (st.stages.length < v) st.stages.push({ th: 0, pass: '+' }); st.stages.length = v; syncCtl(); resetStream(); } });
        for (let i = 0; i < 3; i++) {
          const a = UI.slider(ctl, { label: 'Analyzer ' + (i + 1) + ' axis, angle from $z$', min: 0, max: 180, step: 5, value: 0, fmt: v => v + '°', onInput: v => { if (st.stages[i]) { st.stages[i].th = v; resetStream(); } } });
          const b = UI.seg(ctl, { label: 'Analyzer ' + (i + 1) + ' sends on', options: [['+', '+ beam'], ['-', '− beam']], value: '+', onChange: v => { if (st.stages[i]) { st.stages[i].pass = v; resetStream(); } } });
          stageCtl.push({ a: a, b: b });
        }
        UI.slider(ctl, { label: 'Atoms per second', min: 1, max: 40, step: 1, value: st.rate, fmt: v => String(v), onInput: v => { st.rate = v; resetStream(); } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: 'Pause', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Run'); } });
        UI.button(row, { label: 'Reset counts', icon: 'reset', onClick: () => resetStream(true) });
        UI.button(row, { label: '+1000 atoms', onClick: () => { for (let k = 0; k < 1000; k++) add(bulk, sample(Math.random)); } });
        UI.toggle(ctl, { label: 'Show predicted probabilities', value: st.showP, onChange: v => { st.showP = v; } });
        syncCtl();
      }
      function syncCtl() {
        if (!countSeg) return;
        countSeg.set(st.stages.length, true);
        stageCtl.forEach((s, i) => {
          const on = i < st.stages.length;
          s.a.el.hidden = !on; s.b.el.hidden = !on || i === st.stages.length - 1;
          if (on) { s.a.set(st.stages[i].th, true); s.b.set(st.stages[i].pass, true); }
        });
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'em', label: 'atoms sent' }, { key: 'last', label: 'at last analyzer' }, { key: 'up', label: '+ detector' }, { key: 'dn', label: '− detector' }, { key: 'pred', label: 'predicted P(+)' }]);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else if (st.playing) st.T += dt; draw(); });
      const name = th => th === 0 ? 'Z' : th === 90 ? 'X' : th === 180 ? '−Z' : th + '°';
      function predicted() { // P(+) at each analyzer given what enters it
        const out = [];
        let prevN = null;
        st.stages.forEach((s, i) => {
          const n = axis(s.th);
          const p = prevN ? 0.5 * (1 + n[0] * prevN[0] + n[2] * prevN[2]) : 0.5;
          out.push(p);
          const sg = s.pass === '+' ? 1 : -1;
          prevN = [sg * n[0], 0, sg * n[2]];
        });
        return out;
      }
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const tau = Math.max(0, st.T - st.t0);
        const tl = tally(tau);
        const nS = st.stages.length;
        // ---------- layout ----------
        const cy = h * 0.5, dy = h * 0.17, x0 = w * 0.03, srcW = w * 0.075, detW = w * 0.13, detX = w - detW - w * 0.02;
        const span = detX - (x0 + srcW) - w * 0.04, seg = span / nS, boxW = Math.min(w * 0.11, seg * 0.42), boxH = h * 0.36;
        const ax = i => x0 + srcW + seg * (i + 0.5) - boxW * 0.1;
        const inX = i => ax(i) - boxW / 2, outX = i => ax(i) + boxW / 2;
        const stopX = i => outX(i) + Math.min(seg * 0.32, w * 0.06);
        const detY = s => cy + (s === '+' ? -1 : 1) * h * 0.25;
        // beams (thin guide lines)
        ctx.lineCap = 'round';
        const guide = (pts, col, wd, al) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.globalAlpha = al; ctx.beginPath(); pts.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.stroke(); ctx.globalAlpha = 1; };
        guide([[x0 + srcW, cy], [inX(0), cy]], c.fg3, 2, 0.6);
        for (let i = 0; i < nS; i++) {
          const last = i === nS - 1;
          ['+', '-'].forEach(s => {
            const yo = cy + (s === '+' ? -dy : dy);
            guide([[inX(i) + 4, cy], [outX(i), yo]], c.fg3, 1.5, 0.45);
            if (last) guide([[outX(i), yo], [detX, detY(s)]], c.fg3, 2, 0.6);
            else if (st.stages[i].pass === s) guide([[outX(i), yo], [inX(i + 1), cy]], c.fg3, 2, 0.6);
            else { guide([[outX(i), yo], [stopX(i), yo]], c.fg3, 2, 0.6); ctx.fillStyle = c.fg2; ctx.fillRect(stopX(i), yo - (env.stage ? 13 : 9), env.stage ? 7 : 5, env.stage ? 26 : 18); }
          });
        }
        // source
        ctx.fillStyle = c.panel || c.grid; ctx.strokeStyle = c.axis; ctx.lineWidth = 1.5;
        ctx.fillRect(x0, cy - h * 0.09, srcW, h * 0.18); ctx.strokeRect(x0 + 0.5, cy - h * 0.09 + 0.5, srcW - 1, h * 0.18 - 1);
        P.text(ctx, 'source', x0 + srcW / 2, cy + h * 0.09 + fs + 4, { size: fs - 1, color: c.fg2, align: 'center', font: P.fonts.label(fs - 1) });
        P.text(ctx, 'random spins', x0 + srcW / 2, cy + h * 0.09 + 2 * fs + 8, { size: fs - 2, color: c.fg3, align: 'center', font: P.fonts.label(fs - 2) });
        // analyzers
        const pred = predicted();
        for (let i = 0; i < nS; i++) {
          const bx = inX(i), by = cy - boxH / 2;
          ctx.fillStyle = mode === 'dark' ? '#17171A' : '#F3F3F5'; ctx.fillRect(bx, by, boxW, boxH);
          ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
          // end-on glyph: the analyzer axis as seen looking along the beam (z up, x right)
          const gx = ax(i), gy = by - (env.stage ? 34 : 24), gr = env.stage ? 20 : 14;
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 2 * PI); ctx.stroke();
          const r = st.stages[i].th * PI / 180;
          P.arrow(ctx, gx - Math.sin(r) * gr * 0.8, gy + Math.cos(r) * gr * 0.8, gx + Math.sin(r) * gr * 0.95, gy - Math.cos(r) * gr * 0.95, { color: c.purple, width: env.stage ? 3 : 2.2, head: env.stage ? 10 : 7 });
          P.text(ctx, name(st.stages[i].th), gx, by + boxH + fs + 6, { size: fs + 1, color: c.fg, align: 'center', font: P.fonts.mono(fs + 1) });
          P.text(ctx, '+', outX(i) + 6, cy - dy - 8, { size: fs, color: c.purple, font: P.fonts.mono(fs) });
          P.text(ctx, '−', outX(i) + 6, cy + dy + fs + 4, { size: fs, color: c.teal, font: P.fonts.mono(fs) });
          if (st.showP) {
            P.text(ctx, 'P(+) = ' + pfmt(pred[i]), ax(i), by + boxH + 2 * fs + 14, { size: fs - 1, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 1) });
          }
          if (i < nS - 1) {
            const s = st.stages[i].pass === '+' ? '-' : '+', yo = cy + (s === '+' ? -dy : dy);
            P.text(ctx, 'blocked ' + tl.c.blocked[i], stopX(i) + (env.stage ? 12 : 9), yo + (s === '+' ? -12 : fs + 10), { size: fs - 2, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 2) });
          }
        }
        // detectors
        const totLast = tl.c.up + tl.c.down;
        ['+', '-'].forEach(s => {
          const y = detY(s), dh = h * 0.16, n = s === '+' ? tl.c.up : tl.c.down, fr = totLast ? n / totLast : 0;
          ctx.fillStyle = mode === 'dark' ? '#17171A' : '#F3F3F5'; ctx.fillRect(detX, y - dh / 2, detW, dh);
          ctx.fillStyle = s === '+' ? c.purple : c.teal; ctx.globalAlpha = 0.85; ctx.fillRect(detX, y + dh / 2 - (env.stage ? 8 : 6), detW * fr, env.stage ? 8 : 6); ctx.globalAlpha = 1;
          ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.strokeRect(detX + 0.5, y - dh / 2 + 0.5, detW - 1, dh - 1);
          P.text(ctx, String(n), detX + detW / 2, y + (env.stage ? 4 : 3), { size: fs + 4, color: c.fg, align: 'center', font: P.fonts.mono(fs + 4) });
          P.text(ctx, (s === '+' ? '+ ' : '− ') + (totLast ? (100 * fr).toFixed(1) + '%' : ''), detX + detW / 2, y - dh / 2 - 8, { size: fs - 1, color: s === '+' ? c.purple : c.teal, align: 'center', font: P.fonts.mono(fs - 1) });
        });
        // atoms in flight
        const rr = env.stage ? 5 : 3.6;
        tl.live.forEach(({ o, age }) => {
          let t = age, x, y, sgn = 0;
          const pt = (() => {
            if (t < SEG.toA) return [U.lerp(x0 + srcW, inX(0), t / SEG.toA), cy, 0];
            t -= SEG.toA;
            for (let i = 0; i <= o.end; i++) {
              const s = o.res[i], yo = cy + (s === '+' ? -dy : dy);
              if (t < SEG.through) { const f = t / SEG.through; return [U.lerp(inX(i), outX(i), f), U.lerp(cy, yo, f * f), i > 0 ? (o.res[i - 1] === '+' ? 1 : -1) : 0]; }
              t -= SEG.through;
              const sg = s === '+' ? 1 : -1;
              if (i < o.end) { if (t < SEG.between) { const f = t / SEG.between; return [U.lerp(outX(i), inX(i + 1), f), U.lerp(yo, cy, f), sg]; } t -= SEG.between; }
              else if (o.blocked) { const f = Math.min(1, t / SEG.toStop); return [U.lerp(outX(i), stopX(i), f), yo, sg]; }
              else { const f = Math.min(1, t / SEG.toDet); return [U.lerp(outX(i), detX, f), U.lerp(yo, detY(s), f), sg]; }
            }
            return null;
          })();
          if (!pt) return;
          x = pt[0]; y = pt[1]; sgn = pt[2];
          P.dot(ctx, x, y, { r: rr, color: sgn > 0 ? c.purple : sgn < 0 ? c.teal : c.fg2, ring: false });
        });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('em', String(tl.emitted + bulkTotal()));
        ro.set('last', String(totLast)); ro.set('up', tl.c.up + (totLast ? '  (' + (100 * tl.c.up / totLast).toFixed(1) + '%)' : ''));
        ro.set('dn', tl.c.down + (totLast ? '  (' + (100 * tl.c.down / totLast).toFixed(1) + '%)' : ''));
        ro.set('pred', pfmt(pred[nS - 1]));
      }
      function bulkTotal() { return bulk.up + bulk.down + bulk.blocked.reduce((a, b) => a + b, 0); }
      function pfmt(p) { const known = [[0, '0'], [1, '1'], [0.5, '1/2'], [0.25, '1/4'], [0.75, '3/4']]; for (const [v, s] of known) if (Math.abs(p - v) < 1e-9) return s; return U.fmt(p, 3); }
      return {
        set(p) {
          if (p.preset && SG_PRESETS[p.preset]) setStages(SG_PRESETS[p.preset].stages);
          if (p.stages) setStages(p.stages);
          if (p.rate) st.rate = p.rate;
          if (p.showP !== undefined) st.showP = p.showP;
          if (p.preset || p.stages || p.rate || p.reset) resetStream();
          if (presetSeg && p.preset) presetSeg.set(p.preset, true);
          syncCtl();
        }
      };
    }
  });

  // ======================================================================
  // cgTable — adding two angular momenta: the m1–m2 grid, the multiplets, and Clebsch–Gordan coefficients
  // cfg: { j1, j2, J, M }
  // set({ j1, j2, J, M })
  // ======================================================================
  function fact(n) { n = Math.round(n); if (n < 0) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function cg(j1, m1, j2, m2, J, M) { // Condon–Shortley convention (Racah formula)
    if (Math.abs(m1 + m2 - M) > 1e-9 || J < Math.abs(j1 - j2) - 1e-9 || J > j1 + j2 + 1e-9 || Math.abs(m1) > j1 + 1e-9 || Math.abs(m2) > j2 + 1e-9 || Math.abs(M) > J + 1e-9) return 0;
    const pre = Math.sqrt((2 * J + 1) * fact(J + j1 - j2) * fact(J - j1 + j2) * fact(j1 + j2 - J) / fact(j1 + j2 + J + 1));
    const pre2 = Math.sqrt(fact(J + M) * fact(J - M) * fact(j1 - m1) * fact(j1 + m1) * fact(j2 - m2) * fact(j2 + m2));
    let s = 0;
    for (let k = 0; k <= 60; k++) {
      const d = [k, j1 + j2 - J - k, j1 - m1 - k, j2 + m2 - k, J - j2 + m1 + k, J - j1 - m2 + k].map(Math.round);
      if (d.some(x => x < 0)) continue;
      s += (k % 2 ? -1 : 1) / d.reduce((a, x) => a * fact(x), 1);
    }
    return pre * pre2 * s;
  }
  QM.u4.cg = cg;
  function ratStr(x) { // ±√(p/q) for a CG coefficient
    if (Math.abs(x) < 1e-12) return '0';
    const s = x < 0 ? '−' : '+', v = x * x;
    for (let q = 1; q <= 400; q++) { const p = Math.round(v * q); if (Math.abs(p / q - v) < 1e-9) { if (p === q) return s + '1'; return s + '√(' + p + '/' + q + ')'; } }
    return s + U.fmt(Math.abs(x), 4);
  }
  QM.u4.ratStr = ratStr;
  QM.sim('cgTable', {
    title: 'Adding two angular momenta',
    tag: 'CLEBSCH–GORDAN COEFFICIENTS',
    mount(env, cfg) {
      const st = { j1: cfg.j1 || 1, j2: cfg.j2 || 0.5, J: cfg.J, M: cfg.M, T: 0, t0: -1e9 };
      const fix = () => {
        st.j1 = Math.max(0.5, Math.round(st.j1 * 2) / 2); st.j2 = Math.max(0.5, Math.round(st.j2 * 2) / 2);
        const Jmin = Math.abs(st.j1 - st.j2), Jmax = st.j1 + st.j2;
        if (st.J === undefined || st.J < Jmin - 1e-9 || st.J > Jmax + 1e-9 || Math.abs((st.J - Jmin) - Math.round(st.J - Jmin)) > 1e-9) st.J = Jmax;
        if (st.M === undefined || Math.abs(st.M) > st.J + 1e-9 || Math.abs((st.M - st.J) - Math.round(st.M - st.J)) > 1e-9) st.M = st.J;
      };
      fix();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sJ1, sJ2, sJ, sM;
      if (!env.stage) {
        sJ1 = UI.slider(ctl, { label: 'First angular momentum $j_1$', min: 0.5, max: 3, step: 0.5, value: st.j1, fmt: jStr, onInput: v => { st.j1 = v; fix(); sync(); st.t0 = st.T; } });
        sJ2 = UI.slider(ctl, { label: 'Second angular momentum $j_2$', min: 0.5, max: 2, step: 0.5, value: st.j2, fmt: jStr, onInput: v => { st.j2 = v; fix(); sync(); st.t0 = st.T; } });
        sJ = UI.slider(ctl, { label: 'Total $j$', min: Math.abs(st.j1 - st.j2), max: st.j1 + st.j2, step: 1, value: st.J, fmt: jStr, onInput: v => { st.J = v; fix(); sync(); st.t0 = st.T; } });
        sM = UI.slider(ctl, { label: 'Total $m$', min: -st.J, max: st.J, step: 1, value: st.M, fmt: fracStr, onInput: v => { st.M = v; st.t0 = st.T; } });
        UI.msg(ctl, 'Select a rung in the multiplet panel, or use the sliders. Dot areas on the grid are the probabilities $|C|^2$; purple is a positive coefficient, teal negative.');
      }
      function sync() {
        if (!sJ1) return;
        sJ1.set(st.j1, true); sJ2.set(st.j2, true);
        sJ.input.min = String(Math.abs(st.j1 - st.j2)); sJ.input.max = String(st.j1 + st.j2); sJ.set(st.J, true);
        sM.input.min = String(-st.J); sM.input.max = String(st.J); sM.set(st.M, true);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'pair', label: '$j_1 \\otimes j_2$' }, { key: 'dim', label: 'product states' }, { key: 'js', label: 'total $j$ values' }, { key: 'sum', label: '$\\sum (2j+1)$' }, { key: 'sel', label: 'selected state' }]);
      let hits = [];
      cv.canvas.addEventListener('pointerdown', e => {
        const r = cv.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        let best = null, bd = 1e9; hits.forEach(hh => { const d = Math.hypot(hh.x - x, hh.y - y); if (d < bd) { bd = d; best = hh; } });
        if (best && bd < 30) { st.J = best.J; st.M = best.M; sync(); st.t0 = st.T; }
      });
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const j1 = st.j1, j2 = st.j2, Jmin = Math.abs(j1 - j2), Jmax = j1 + j2;
        const n1 = Math.round(2 * j1 + 1), n2 = Math.round(2 * j2 + 1);
        const Js = []; for (let J = Jmax; J >= Jmin - 1e-9; J -= 1) Js.push(J);
        // ---------- grid of product states ----------
        const gx = env.stage ? 80 : 46, gy = env.stage ? 76 : 44;
        const gw = w * 0.44 - gx, gh = h - gy - (env.stage ? 150 : 100);
        const cell = Math.min(gw / Math.max(n1, 1), gh / Math.max(n2, 1), env.stage ? 120 : 84);
        const X = m1 => gx + (j1 - m1) * cell + cell / 2, Y = m2 => gy + (j2 - m2) * cell + cell / 2;
        P.text(ctx, 'product states |m₁, m₂⟩', gx, gy - (env.stage ? 30 : 20), { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        for (let a = 0; a < n1; a++) { const m1 = j1 - a; P.text(ctx, fracStr(m1).replace('+', ''), X(m1), gy - 6, { size: fs - 1, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 1) }); }
        for (let b = 0; b < n2; b++) { const m2 = j2 - b; P.text(ctx, fracStr(m2).replace('+', ''), gx - 10, Y(m2) + 4, { size: fs - 1, color: c.fg3, align: 'right', font: P.fonts.mono(fs - 1) }); }
        P.text(ctx, 'm₁ →', X(-j1) + cell * 0.4, gy - 6, { size: fs - 1, color: c.fg3, font: P.fonts.mono(fs - 1) });
        P.text(ctx, 'm₂', gx - 10, Y(-j2) + cell * 0.7, { size: fs - 1, color: c.fg3, align: 'right', font: P.fonts.mono(fs - 1) });
        // diagonals of constant M
        for (let k = 0; k < n1 + n2 - 1; k++) {
          const M = Jmax - k; const pts = [];
          for (let a = 0; a < n1; a++) { const m1 = j1 - a, m2 = M - m1; if (Math.abs(m2) <= j2 + 1e-9) pts.push([X(m1), Y(m2)]); }
          if (pts.length > 1) { ctx.strokeStyle = Math.abs(M - st.M) < 1e-9 ? c.gold : c.grid; ctx.lineWidth = Math.abs(M - st.M) < 1e-9 ? 2 : 1.2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke(); }
        }
        const ap = U.ease((st.T - st.t0) / 0.5);
        const terms = [];
        for (let a = 0; a < n1; a++) for (let b = 0; b < n2; b++) {
          const m1 = j1 - a, m2 = j2 - b;
          P.dot(ctx, X(m1), Y(m2), { r: env.stage ? 4 : 3, color: c.fg3, ring: false });
          if (Math.abs(m1 + m2 - st.M) < 1e-9) {
            const C = cg(j1, m1, j2, m2, st.J, st.M);
            if (Math.abs(C) > 1e-12) {
              terms.push({ m1: m1, m2: m2, C: C });
              const r = Math.sqrt(C * C) * cell * 0.42 * ap;
              P.dot(ctx, X(m1), Y(m2), { r: r, color: C > 0 ? c.purple : c.teal, ring: false, alpha: 0.85 });
              P.text(ctx, ratStr(C), X(m1), Y(m2) + cell * 0.5 - 2, { size: fs - 2, color: C > 0 ? c.purple : c.teal, align: 'center', font: P.fonts.mono(fs - 2), alpha: ap });
            }
          }
        }
        // ---------- multiplets ----------
        const mx0 = w * 0.5, mw = w - mx0 - (env.stage ? 40 : 20);
        const Mtop = Jmax, rows = Math.round(2 * Jmax + 1);
        const my0 = gy, mh = h - my0 - (env.stage ? 140 : 96);
        const rowH = Math.min(mh / rows, env.stage ? 52 : 30);
        const MY = M => my0 + (Mtop - M) * rowH + rowH / 2;
        const colW = mw / (Js.length + 1);
        P.text(ctx, 'total states |j, m⟩', mx0, gy - (env.stage ? 30 : 20), { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        hits = [];
        for (let k = 0; k < rows; k++) { const M = Mtop - k; P.text(ctx, 'm = ' + fracStr(M).replace('+', ''), mx0, MY(M) + 4, { size: fs - 1, color: Math.abs(M - st.M) < 1e-9 ? c.gold : c.fg3, font: P.fonts.mono(fs - 1) }); }
        Js.forEach((J, i) => {
          const xc = mx0 + colW * (i + 1.25);
          P.text(ctx, 'j = ' + jStr(J), xc, my0 - 4, { size: fs, color: Math.abs(J - st.J) < 1e-9 ? c.fg : c.fg2, align: 'center', font: P.fonts.mono(fs) });
          for (let M = J; M >= -J - 1e-9; M -= 1) {
            const sel = Math.abs(J - st.J) < 1e-9 && Math.abs(M - st.M) < 1e-9;
            const y = MY(M);
            ctx.strokeStyle = sel ? c.purple : c.fg3; ctx.lineWidth = sel ? 4 : 2.2;
            ctx.beginPath(); ctx.moveTo(xc - colW * 0.3, y); ctx.lineTo(xc + colW * 0.3, y); ctx.stroke();
            hits.push({ x: xc, y: y, J: J, M: M });
          }
        });
        // ---------- the selected state written out ----------
        const ty = Math.min(h - (env.stage ? 64 : 42), Math.max(gy + n2 * cell, my0 + rows * rowH) + (env.stage ? 60 : 40));
        const lhs = '|' + jStr(st.J) + ', ' + fracStr(st.M).replace('+', '') + '⟩ = ';
        const rhs = terms.map((t, k) => { const s = ratStr(t.C); return (k === 0 ? s.replace('+', '') : ' ' + s.replace('+', '+ ').replace('−', '− ')) + ' |' + fracStr(t.m1).replace('+', '') + ', ' + fracStr(t.m2).replace('+', '') + '⟩'; }).join('');
        P.text(ctx, lhs + rhs, gx, ty, { size: fs + 1, color: c.fg, font: P.fonts.mono(fs + 1) });
        P.text(ctx, 'in the product basis |m₁, m₂⟩, with j₁ = ' + jStr(j1) + ' and j₂ = ' + jStr(j2), gx, ty + fs + 12, { size: fs - 1, color: c.fg3, font: P.fonts.label(fs - 1) });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('pair', jStr(j1) + ' ⊗ ' + jStr(j2)); ro.set('dim', n1 + ' × ' + n2 + ' = ' + n1 * n2);
        ro.set('js', Js.map(jStr).join(', ')); ro.set('sum', Js.map(J => Math.round(2 * J + 1)).join(' + ') + ' = ' + Js.reduce((a, J) => a + Math.round(2 * J + 1), 0));
        ro.set('sel', '|' + jStr(st.J) + ', ' + fracStr(st.M).replace('+', '') + '⟩');
      }
      return {
        set(p) {
          ['j1', 'j2', 'J', 'M'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.j1 !== undefined || p.j2 !== undefined) { if (p.J === undefined) st.J = undefined; if (p.M === undefined) st.M = undefined; }
          fix(); sync(); st.t0 = st.T;
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
