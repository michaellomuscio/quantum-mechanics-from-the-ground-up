/* Part I unit M6 (calculus in three dimensions) and Part II (the physics background) simulations.
   m6pField   a field f(x, y, z) on the slice z = const: shaded contour bands, a draggable probe with its gradient
              arrow, cuts along x and y with tangent lines, readouts of the partial derivatives, |∇f|, and ∇²f.
   Every sim also runs on the lecture stage, where motion is a pure function of the scene clock. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const def = (v, d) => (v === undefined ? d : v);
  const minus = s => String(s).replace(/-/g, '−');
  const fmt = (v, d) => minus(U.fmt(v, d === undefined ? 3 : d));
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const hexRGB = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgbStr = a => 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')';
  const fitStage = (cv, env) => { if (QM.stageFit) QM.stageFit(cv, env); };
  // single-hue ramps (dark stage and light page), sampled at t in [0, 1]
  const RAMPS = {
    purple: { dark: ['#0A0A0B', '#2B1544', '#61309A', '#A96BDB', '#E9DAF8'], light: ['#FFFFFF', '#EADDF6', '#B385DF', '#782BBB', '#33104F'] },
    teal: { dark: ['#0A0A0B', '#0B3B33', '#00715F', '#00A991', '#9BE3D6'], light: ['#FFFFFF', '#D5F0EB', '#7FCDBF', '#009880', '#004A3E'] }
  };
  function rampRGB(name, mode, t) {
    const s = RAMPS[name][mode === 'dark' ? 'dark' : 'light'].map(hexRGB), x = U.clamp(t, 0, 1) * (s.length - 1), k = Math.min(s.length - 2, Math.floor(x));
    return mixRGB(s[k], s[k + 1], x - k);
  }

  // ======================================================================
  // m6pField
  // cfg: { fn: 'gauss'|'two'|'bowl'|'saddle'|'crate', fns: [...], z, probe: [x, y], arrows, cuts (default true),
  //        neighbors, tour (stage: the probe slides along a line through the center), ring (radius of a gold circle) }
  // set({ fn, z, probe, arrows, cuts, neighbors, tour, ring })
  // Each field returns [f, ∂f/∂x, ∂f/∂y, ∂f/∂z, ∇²f], computed exactly.
  // ======================================================================
  function bump(a, b, cx, cy, cz) {
    return (x, y, z) => {
      const dx = x - cx, dy = y - cy, dz = z - cz, d2 = dx * dx + dy * dy + dz * dz, v = a * Math.exp(-b * d2);
      return [v, -2 * b * dx * v, -2 * b * dy * v, -2 * b * dz * v, (4 * b * b * d2 - 6 * b) * v];
    };
  }
  const HILL1 = bump(1, 1, 0.75, 0.15, 0), HILL2 = bump(0.75, 2.2, -0.85, -0.55, 0);
  const FIELDS = {
    gauss: { label: 'Gaussian', text: 'f = exp(−r²)', R: 2, zr: 1.5, max: 1, signed: false, as: 0.52, f: bump(1, 1, 0, 0, 0) },
    two: { label: 'Two hills', text: 'f = two Gaussian hills', R: 2, zr: 1.5, max: 1, signed: false, as: 0.45, f: (x, y, z) => { const a = HILL1(x, y, z), b = HILL2(x, y, z); return a.map((v, i) => v + b[i]); } },
    bowl: { label: 'Bowl', text: 'f = x² + y² + z²', R: 2, zr: 2, max: 12, signed: false, as: 0.08, f: (x, y, z) => [x * x + y * y + z * z, 2 * x, 2 * y, 2 * z, 6] },
    saddle: { label: 'Saddle', text: 'f = x² − y²', R: 2, zr: 2, max: 4, signed: true, as: 0.08, f: (x, y) => [x * x - y * y, 2 * x, -2 * y, 0, 0] },
    crate: {
      label: 'Egg crate', text: 'f = cos x · cos y · cos z', R: 3.3, zr: 3.1, max: 1, signed: true, as: 0.5,
      f: (x, y, z) => { const cx = Math.cos(x), cy = Math.cos(y), cz = Math.cos(z), v = cx * cy * cz; return [v, -Math.sin(x) * cy * cz, -cx * Math.sin(y) * cz, -cx * cy * Math.sin(z), -3 * v]; }
    }
  };
  QM.sim('m6pField', {
    title: 'A field and its derivatives',
    tag: 'CALCULUS IN 3D',
    mount(env, cfg) {
      const names = cfg.fns || ['gauss', 'two', 'bowl', 'saddle', 'crate'];
      const st = {
        fn: FIELDS[cfg.fn] ? cfg.fn : 'gauss', z: def(cfg.z, 0), probe: (cfg.probe || [0.6, 0.3]).slice(), arrows: !!cfg.arrows, cuts: cfg.cuts !== false,
        neighbors: !!cfg.neighbors, tour: !!cfg.tour, ring: cfg.ring || 0, T: 0, drag: false
      };
      const H = 0.25; // neighbor step for the six-neighbor check
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1 });
      const off = document.createElement('canvas'), offCtx = off.getContext('2d');
      let imgKey = '';
      let zSl = null, ctlTour = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Field', options: names.map(n => [n, FIELDS[n].label]), value: st.fn, onChange: v => { st.fn = v; st.z = U.clamp(st.z, -FIELDS[v].zr, FIELDS[v].zr); syncZ(); clampProbe(); } });
        zSl = UI.slider(ctl, { label: 'Slice height $z$', min: -FIELDS[st.fn].zr, max: FIELDS[st.fn].zr, step: 0.05, value: st.z, fmt: v => minus(v.toFixed(2)), onInput: v => { st.z = v; } });
        UI.toggle(ctl, { label: 'Gradient arrows on a grid', value: st.arrows, onChange: v => { st.arrows = v; } });
        UI.toggle(ctl, { label: 'Cuts along $x$ and $y$', value: st.cuts, onChange: v => { st.cuts = v; } });
        UI.toggle(ctl, { label: 'Neighbor check ($h = 0.25$)', value: st.neighbors, onChange: v => { st.neighbors = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Probe to the origin', icon: 'reset', onClick: () => { st.probe = [0, 0]; } });
        UI.msg(ctl, 'Drag anywhere on the slice to move the gold probe (it snaps to steps of 0.05). The gold arrow is the gradient in the slice; its $z$ part is in the readouts.');
      }
      function syncZ() { if (!zSl) return; const zr = FIELDS[st.fn].zr; zSl.input.min = String(-zr); zSl.input.max = String(zr); zSl.set(st.z, true); }
      function clampProbe() { const R = FIELDS[st.fn].R; st.probe = [U.clamp(st.probe[0], -R, R), U.clamp(st.probe[1], -R, R)]; }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'pt', label: 'probe $(x, y)$' }, { key: 'f', label: '$f$' }, { key: 'fx', label: '$\\partial f/\\partial x$' }, { key: 'fy', label: '$\\partial f/\\partial y$' },
        { key: 'fz', label: '$\\partial f/\\partial z$' }, { key: 'g', label: '$|\\nabla f|$' }, { key: 'lap', label: '$\\nabla^2 f$' },
        { key: 'nb', label: '$\\bar f_6 - f$' }, { key: 'nbp', label: '$h^2\\,\\nabla^2 f/6$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'probe and gradient', color: QM.col('gold') }, { label: 'gradient arrows', color: QM.col('sky') }, { label: '$f > 0$ (shading)', color: QM.col('purple') }, { label: '$f < 0$ (shading)', color: QM.col('teal') }]);

      // layout: the slice square on the left, the two cuts stacked on the right
      function layout() {
        const w = cv.w, h = cv.h, pad = env.stage ? 34 : 18, F0 = FIELDS[st.fn];
        const side = Math.max(60, Math.min(h - 2 * pad - (env.stage ? 10 : 8), st.cuts ? w * 0.5 : w * 0.62));
        const sx = st.cuts ? pad * 1.6 : (w - side) / 2 - (env.stage ? 150 : 60);
        const S = P.frame(sx, (h - side) / 2 + (env.stage ? 6 : 4), side, side, [-F0.R, F0.R], [-F0.R, F0.R]);
        let C1 = null, C2 = null;
        if (st.cuts) {
          const fs = env.stage ? 19 : 12, cx = S.x + S.w + pad * 2.8, cw = w - cx - pad * 0.6;
          const top = S.y + fs * 1.4, bottom = S.y + S.h - fs * 1.7, gap = fs * 3.6, ch = (bottom - top - gap) / 2;
          const yr = F0.signed ? [-F0.max * 1.08, F0.max * 1.08] : [-0.06 * F0.max, 1.1 * F0.max];
          C1 = P.frame(cx, top, cw, ch, [-F0.R, F0.R], yr);
          C2 = P.frame(cx, top + ch + gap, cw, ch, [-F0.R, F0.R], yr);
        }
        return { S: S, C1: C1, C2: C2, pad: pad };
      }
      function buildImage(S, mode) {
        const F0 = FIELDS[st.fn], res = env.stage ? 1.4 : 1.25, nx = Math.max(40, Math.round(S.w / res)), ny = nx;
        const key = [st.fn, st.z.toFixed(4), nx, mode].join(',');
        if (key === imgKey) return;
        imgKey = key;
        off.width = nx; off.height = ny;
        const img = offCtx.createImageData(nx, ny), d = img.data, band = new Int16Array(nx * ny);
        const NB = F0.signed ? 6 : 10;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const x = -F0.R + 2 * F0.R * (i + 0.5) / nx, y = F0.R - 2 * F0.R * (j + 0.5) / ny, v = F0.f(x, y, st.z)[0] / F0.max;
          const k = Math.min(NB - 1, Math.floor(Math.abs(v) * NB));
          band[j * nx + i] = v >= 0 ? k + 1 : -(k + 1);
        }
        const bg = hexRGB(mode === 'dark' ? '#0A0A0B' : '#FFFFFF'), line = hexRGB(mode === 'dark' ? '#8B8B93' : '#85858D');
        for (let q = 0; q < nx * ny; q++) {
          const b = band[q], k = Math.abs(b) - 1, t = F0.signed ? 0.12 + 0.72 * (k + 0.5) / NB : 0.05 + 0.8 * (k + 0.5) / NB;
          let col = F0.signed && k === 0 ? bg : rampRGB(b > 0 ? 'purple' : 'teal', mode, t);
          if (!F0.signed && k === 0) col = mixRGB(bg, col, 0.5);
          const i = q % nx, j = (q / nx) | 0;
          const edge = (i + 1 < nx && band[q + 1] !== b) || (j + 1 < ny && band[q + nx] !== b);
          if (edge) col = mixRGB(col, line, 0.55);
          d[4 * q] = col[0]; d[4 * q + 1] = col[1]; d[4 * q + 2] = col[2]; d[4 * q + 3] = 255;
        }
        offCtx.putImageData(img, 0, 0);
      }
      const toCanvas = e => { const r = cv.canvas.getBoundingClientRect(); return [(e.clientX - r.left) * cv.w / r.width, (e.clientY - r.top) * cv.h / r.height]; };
      let L = null;
      const moveProbe = e => {
        if (!L) return;
        const [px, py] = toCanvas(e), R = FIELDS[st.fn].R;
        st.probe = [U.clamp(Math.round(L.S.iX(px) * 20) / 20, -R, R), U.clamp(Math.round(L.S.iY(py) * 20) / 20, -R, R)];
      };
      cv.canvas.addEventListener('pointerdown', e => { if (!L || env.stage) return; const [px, py] = toCanvas(e); if (!L.S.inside(px, py)) return; st.drag = true; st.tour = false; try { cv.canvas.setPointerCapture(e.pointerId); } catch (er) { } moveProbe(e); e.preventDefault(); });
      cv.canvas.addEventListener('pointermove', e => { if (st.drag) moveProbe(e); });
      const end = () => { st.drag = false; };
      cv.canvas.addEventListener('pointerup', end); cv.canvas.addEventListener('pointercancel', end);
      if (!env.stage) cv.canvas.style.cursor = 'crosshair';

      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors(), mode = env.mode(), F0 = FIELDS[st.fn];
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12;
        L = layout();
        const S = L.S;
        if (st.tour) { const u = 1.75 * Math.cos(0.32 * st.T), a = 0.62; st.probe = [u * Math.cos(a), u * Math.sin(a)]; }
        const [px, py] = st.probe, pz = st.z, val = F0.f(px, py, pz);
        // the slice
        buildImage(S, mode);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, S.x, S.y, S.w, S.h); ctx.restore();
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1;
        ctx.strokeRect(S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1);
        ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(S.X(0), S.y); ctx.lineTo(S.X(0), S.y + S.h); ctx.moveTo(S.x, S.Y(0)); ctx.lineTo(S.x + S.w, S.Y(0)); ctx.stroke(); ctx.restore();
        P.text(ctx, 'x', S.x + S.w - 4, S.Y(0) - 7, { font: mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 'y', S.X(0) + 7, S.y + fs + 2, { font: mono(fs), color: c.fg2 });
        [-F0.R, F0.R].forEach(v => {
          P.text(ctx, minus(String(+v.toFixed(1))), S.X(v), S.y + S.h + fs + 4, { font: mono(fs - 2), color: c.fg3, align: 'center' });
        });
        P.text(ctx, F0.text + '   ·   slice z = ' + minus(st.z.toFixed(2)), S.x, S.y - fs * 0.7, { font: lab(fs), color: c.fg2 });
        // gradient arrows on a grid
        const pxPerUnit = S.w / (2 * F0.R);
        if (st.arrows) {
          const n = env.stage ? 11 : 9, step = 2 * F0.R / (n + 1);
          for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) {
            const x = -F0.R + a * step, y = -F0.R + b * step, v = F0.f(x, y, pz);
            const len = Math.min(0.9 * step, F0.as * Math.hypot(v[1], v[2]));
            if (len * pxPerUnit < 3) continue;
            const g = Math.hypot(v[1], v[2]), ux = v[1] / g, uy = v[2] / g;
            P.arrow(ctx, S.X(x), S.Y(y), S.X(x + ux * len), S.Y(y + uy * len), { color: c.sky, width: env.stage ? 2.2 : 1.6, head: env.stage ? 9 : 6.5, alpha: 0.95 });
          }
        }
        if (st.ring > 0) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = env.stage ? 3 : 2; ctx.beginPath(); ctx.arc(S.X(0), S.Y(0), st.ring * pxPerUnit, 0, TAU); ctx.stroke(); ctx.restore(); }
        // neighbors in the slice
        if (st.neighbors) {
          [[H, 0], [-H, 0], [0, H], [0, -H]].forEach(([dx, dy]) => P.dot(ctx, S.X(px + dx), S.Y(py + dy), { r: env.stage ? 5 : 3.6, color: c.fg, ring: c.bg }));
        }
        // probe and its gradient (in the slice)
        const gl = Math.hypot(val[1], val[2]);
        if (gl > 1e-9) {
          const len = Math.min(0.55 * F0.R, F0.as * gl);
          P.arrow(ctx, S.X(px), S.Y(py), S.X(px + val[1] / gl * len), S.Y(py + val[2] / gl * len), { color: c.gold, width: env.stage ? 4 : 3, head: env.stage ? 15 : 11 });
        }
        P.dot(ctx, S.X(px), S.Y(py), { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 });
        // cuts along x and y through the probe
        const avg6 = (F0.f(px + H, py, pz)[0] + F0.f(px - H, py, pz)[0] + F0.f(px, py + H, pz)[0] + F0.f(px, py - H, pz)[0] + F0.f(px, py, pz + H)[0] + F0.f(px, py, pz - H)[0]) / 6;
        if (L.C1) {
          [[L.C1, 'x', 1], [L.C2, 'y', 2]].forEach(([C, axis, k]) => {
            P.grid(ctx, C, c, { font: fs - 1, yticks: F0.signed ? [-F0.max, 0, F0.max] : [0, F0.max], xticks: [-F0.R, 0, F0.R], fmtX: v => minus(String(+v.toFixed(1))), fmtY: v => minus(String(+v.toFixed(2))) });
            const along = t => (axis === 'x' ? F0.f(t, py, pz)[0] : F0.f(px, t, pz)[0]);
            P.fn(ctx, C, along, { color: c.purple, width: env.stage ? 3 : 2.5 });
            const t0 = axis === 'x' ? px : py, f0 = val[0], slope = val[k], span = F0.R * 0.38;
            ctx.save(); C.clip(ctx); ctx.strokeStyle = c.gold; ctx.lineWidth = env.stage ? 2.5 : 2; ctx.beginPath(); ctx.moveTo(C.X(t0 - span), C.Y(f0 - slope * span)); ctx.lineTo(C.X(t0 + span), C.Y(f0 + slope * span)); ctx.stroke(); ctx.restore();
            if (st.neighbors) {
              const a = along(t0 - H), b = along(t0 + H);
              ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(C.X(t0 - H), C.Y(a)); ctx.lineTo(C.X(t0 + H), C.Y(b)); ctx.stroke(); ctx.restore();
              P.dot(ctx, C.X(t0 - H), C.Y(a), { r: env.stage ? 4.5 : 3.2, color: c.fg, ring: c.bg }); P.dot(ctx, C.X(t0 + H), C.Y(b), { r: env.stage ? 4.5 : 3.2, color: c.fg, ring: c.bg });
            }
            P.dot(ctx, C.X(t0), C.Y(f0), { r: env.stage ? 6.5 : 5, color: c.gold, ring: c.bg });
            P.text(ctx, 'cut along ' + axis, C.x, C.y - fs * 0.55, { font: lab(fs), color: c.fg2 });
            P.text(ctx, 'slope ∂f/∂' + axis + ' = ' + fmt(slope, 3), C.x + C.w, C.y - fs * 0.55, { font: mono(fs - 1), color: c.gold, align: 'right' });
          });
        } else {
          // stage without cuts: a compact readout column
          const x0 = S.x + S.w + (env.stage ? 60 : 30);
          let y0 = S.y + (env.stage ? 40 : 24);
          const rows = [['f', fmt(val[0], 3)], ['∂f/∂x', fmt(val[1], 3)], ['∂f/∂y', fmt(val[2], 3)], ['|∇f|', fmt(Math.hypot(val[1], val[2], val[3]), 3)]];
          rows.forEach(([k, v], i) => {
            P.text(ctx, k, x0, y0, { font: mono(fs - 3), color: c.fg3 });
            P.text(ctx, v, x0, y0 + fs * 1.35, { font: mono(fs + 4), color: i === 3 ? c.gold : c.fg });
            y0 += fs * 3.4;
          });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('pt', minus(px.toFixed(2)) + ', ' + minus(py.toFixed(2)));
        ro.set('f', fmt(val[0], 4)); ro.set('fx', fmt(val[1], 4)); ro.set('fy', fmt(val[2], 4)); ro.set('fz', fmt(val[3], 4));
        ro.set('g', fmt(Math.hypot(val[1], val[2], val[3]), 4)); ro.set('lap', fmt(val[4], 4));
        ro.set('nb', fmt(avg6 - val[0], 4)); ro.set('nbp', fmt(H * H * val[4] / 6, 4));
      }
      return {
        set(p) {
          if (p.fn && FIELDS[p.fn]) { st.fn = p.fn; st.z = U.clamp(st.z, -FIELDS[p.fn].zr, FIELDS[p.fn].zr); syncZ(); clampProbe(); }
          if (p.z !== undefined) { st.z = p.z; syncZ(); }
          if (p.probe) st.probe = p.probe.slice();
          ['arrows', 'cuts', 'neighbors', 'tour'].forEach(k => { if (p[k] !== undefined) st[k] = !!p[k]; });
          if (p.ring !== undefined) st.ring = p.ring;
        }
      };
    }
  });
  // ======================================================================
  // m6pSphere: spherical coordinates in a rotatable 3D picture
  // cfg: { r, theta, phi (degrees), layers: ['axes','point','r','theta','phi','shadow','lengths','box','meridian','latitude'],
  //        box: size of the volume element (radians and units; 0 hides it), highlight: 'dr'|'dth'|'dph',
  //        surface: 'none'|'sphere'|'cone'|'plane', spin (continuous turn), sway (stage: gentle rocking, radians), rate, yaw, pitch, zoom }
  // set({ r, theta, phi, layers, add, box, highlight, surface, spin, yaw, pitch, zoom })
  // ======================================================================
  const ALL_LAYERS = ['axes', 'point', 'r', 'theta', 'phi', 'shadow', 'lengths'];
  QM.sim('m6pSphere', {
    title: 'Spherical coordinates',
    tag: 'CALCULUS IN 3D',
    mount(env, cfg) {
      const st = {
        r: def(cfg.r, 1.5), th: def(cfg.theta, 55) * PI / 180, ph: def(cfg.phi, 40) * PI / 180,
        layers: new Set(cfg.layers || ALL_LAYERS), box: def(cfg.box, 0), hl: cfg.highlight || null, surface: cfg.surface || 'none',
        spin: !!cfg.spin, sway: def(cfg.sway, env.stage ? 0.22 : 0), rate: def(cfg.rate, 0.12), yaw: def(cfg.yaw, -0.38), pitch: def(cfg.pitch, 0.5), zoom: def(cfg.zoom, 1), T: 0
      };
      const cv = env.canvas({ aspect: cfg.aspect || 4 / 3, narrowAspect: 1 });
      const has = k => st.layers.has(k);
      let sBox = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.slider(ctl, { label: 'Distance $r$', min: 0.3, max: 2, step: 0.05, value: st.r, fmt: v => v.toFixed(2), onInput: v => { st.r = v; } });
        UI.slider(ctl, { label: 'Polar angle $\\theta$', min: 0, max: 180, step: 1, value: Math.round(st.th * 180 / PI), fmt: v => v.toFixed(0) + '°', onInput: v => { st.th = v * PI / 180; } });
        UI.slider(ctl, { label: 'Azimuthal angle $\\phi$', min: 0, max: 360, step: 1, value: Math.round(st.ph * 180 / PI), fmt: v => v.toFixed(0) + '°', onInput: v => { st.ph = v * PI / 180; } });
        UI.toggle(ctl, { label: 'Volume element', value: st.box > 0, onChange: v => { st.box = v ? sBox.get() : 0; } });
        sBox = UI.slider(ctl, { label: 'Box size: $\\dd r$, $\\dd\\theta$, $\\dd\\phi$', min: 0.04, max: 0.4, step: 0.01, value: st.box || 0.2, fmt: v => v.toFixed(2), onInput: v => { if (st.box > 0) st.box = v; } });
        UI.seg(ctl, { label: 'Surface', options: [['none', 'None'], ['sphere', '$r$ fixed'], ['cone', '$\\theta$ fixed'], ['plane', '$\\phi$ fixed']], value: st.surface, onChange: v => { st.surface = v; } });
        UI.toggle(ctl, { label: 'Rotate slowly', value: st.spin, onChange: v => { if (v) st.yaw -= st.rate * st.T; else st.yaw += st.rate * st.T; st.spin = v; } });
        UI.msg(ctl, 'Drag the picture to turn it. The volume element is the small box from $r$ to $r + \\dd r$, $\\theta$ to $\\theta + \\dd\\theta$, and $\\phi$ to $\\phi + \\dd\\phi$.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'sph', label: '$(r, \\theta, \\phi)$' }, { key: 'x', label: '$x$' }, { key: 'y', label: '$y$' }, { key: 'z', label: '$z$' },
        { key: 'rs', label: '$r\\sin\\theta$' }, { key: 'vb', label: 'box volume' }, { key: 'va', label: '$r^2\\sin\\theta\\,\\dd r\\,\\dd\\theta\\,\\dd\\phi$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$r$', color: QM.col('purple') }, { label: '$\\theta$', color: QM.col('gold') }, { label: '$\\phi$ and the shadow', color: QM.col('teal') }, { label: 'volume element', color: QM.col('coral') }]);
      // drag to rotate
      let drag = null;
      cv.canvas.addEventListener('pointerdown', e => { if (env.stage) return; drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; try { cv.canvas.setPointerCapture(e.pointerId); } catch (er) { } });
      cv.canvas.addEventListener('pointermove', e => { if (!drag) return; st.yaw = drag.yaw - (e.clientX - drag.x) * 0.01; st.pitch = U.clamp(drag.pitch + (e.clientY - drag.y) * 0.01, -1.3, 1.4); });
      const endDrag = () => { drag = null; };
      cv.canvas.addEventListener('pointerup', endDrag); cv.canvas.addEventListener('pointercancel', endDrag);
      if (!env.stage) cv.canvas.style.cursor = 'grab';

      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 20 : 13, lw = env.stage ? 1 : 0.8;
        const yaw = st.yaw + (st.spin ? st.rate * st.T : 0) + st.sway * Math.sin(0.3 * st.T), cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
        const D = 12, S = Math.min(w, h * 1.05) * 0.26 * st.zoom, cx = w * 0.5, cy = h * 0.57;
        const pr = (x, y, z) => { const X = x * cyw - y * syw, Y = x * syw + y * cyw, d = X * cp + z * sp, s = D / (D - d); return [cx + Y * S * s, cy - (z * cp - X * sp) * S * s, d]; };
        const sph = (r, t, p) => [r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p), r * Math.cos(t)];
        // a curve in 3D, faded where it passes behind the plane through the origin facing the viewer
        const curve = (f, n, col, width, alpha) => {
          let prev = null;
          for (let i = 0; i <= n; i++) {
            const q = f(i / n), p = pr(q[0], q[1], q[2]);
            if (prev) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * (prev[2] + p[2] < 0 ? 0.35 : 1); ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.restore(); }
            prev = p;
          }
        };
        const seg = (a, b, col, width, alpha) => curve(u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], 12, col, width, alpha);
        const label = (txt, q, col, dx, dy, size, font) => { const p = pr(q[0], q[1], q[2]); P.text(ctx, txt, p[0] + (dx || 0), p[1] + (dy || 0), { font: (font || lab)(size || fs), color: col, align: 'center', baseline: 'middle' }); };
        const { r, th, ph } = st, Pt = sph(r, th, ph), Q = [Pt[0], Pt[1], 0];
        // coordinate surfaces
        if (st.surface === 'sphere') {
          const sc = pr(0, 0, 0), rad = r * S * D / Math.sqrt(D * D - r * r);
          ctx.save(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.07; ctx.beginPath(); ctx.arc(sc[0], sc[1], rad, 0, TAU); ctx.fill(); ctx.restore();
          ctx.save(); ctx.strokeStyle = c.purple; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2 * lw; ctx.beginPath(); ctx.arc(sc[0], sc[1], rad, 0, TAU); ctx.stroke(); ctx.restore();
          [PI / 6, PI / 3, PI / 2, 2 * PI / 3, 5 * PI / 6].forEach(t => curve(u => sph(r, t, TAU * u), 72, c.purple, lw, 0.45));
          for (let k = 0; k < 6; k++) curve(u => sph(r, PI * u, k * PI / 6), 48, c.purple, lw, 0.3);
        } else if (st.surface === 'cone') {
          const L = 2.1;
          for (let k = 0; k < 12; k++) seg([0, 0, 0], sph(L, th, k * TAU / 12), c.gold, lw, 0.4);
          [0.7, 1.4, 2.1].forEach(rr => curve(u => sph(rr, th, TAU * u), 72, c.gold, 1.2 * lw, 0.5));
        } else if (st.surface === 'plane') {
          const L = 2.1, pts = [];
          for (let i = 0; i <= 40; i++) { const q = sph(L, PI * i / 40, ph), p = pr(q[0], q[1], q[2]); pts.push(p); }
          ctx.save(); ctx.fillStyle = c.teal; ctx.globalAlpha = 0.12; ctx.beginPath(); const o1 = pr(0, 0, L), o2 = pr(0, 0, -L); ctx.moveTo(o1[0], o1[1]); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(o2[0], o2[1]); ctx.closePath(); ctx.fill(); ctx.restore();
          curve(u => sph(L, PI * u, ph), 40, c.teal, 1.2 * lw, 0.6);
        }
        // axes
        if (has('axes')) {
          const L = 1.95;
          [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']].forEach(a => {
            seg([-a[0] * L * 0.55, -a[1] * L * 0.55, -a[2] * L * 0.55], [0, 0, 0], c.axis, 1.2 * lw, 0.8);
            const p0 = pr(0, 0, 0), p1 = pr(a[0] * L, a[1] * L, a[2] * L);
            P.arrow(ctx, p0[0], p0[1], p1[0], p1[1], { color: c.fg3, width: 1.6 * lw, head: env.stage ? 11 : 8 });
            label(a[3], [a[0] * L * 1.09, a[1] * L * 1.09, a[2] * L * 1.09], c.fg2, 0, 0, fs, mono);
          });
        }
        // meridian (circle of radius r through the poles) and latitude (circle of radius r sin θ around the z axis)
        if (has('meridian')) curve(u => sph(r, PI * u, ph), 60, c.gold, 1.6 * lw, 0.75);
        if (has('latitude')) {
          curve(u => sph(r, th, TAU * u), 90, c.teal, 1.6 * lw, 0.75);
          seg([0, 0, Pt[2]], Pt, c.teal, 2 * lw, 0.9);
          label('r sin θ', [Pt[0] * 0.3, Pt[1] * 0.3, Pt[2]], c.teal, -fs * 1.2, -fs * 0.9, fs - 1);
        }
        // the shadow, angle arcs, and lengths
        if (has('shadow')) { seg([0, 0, 0], Q, c.teal, 2 * lw); seg(Q, Pt, c.fg3, 1.4 * lw); const q = pr(Q[0], Q[1], 0); P.dot(ctx, q[0], q[1], { r: env.stage ? 5 : 3.5, color: c.teal, ring: c.bg }); }
        if (has('phi')) {
          const ra = Math.max(0.35, 0.42 * r * Math.sin(th) + 0.15);
          curve(u => [ra * Math.cos(ph * u), ra * Math.sin(ph * u), 0], 40, c.teal, 3 * lw);
          const m = 0.5 * ph; label('φ', [(ra + 0.2) * Math.cos(m), (ra + 0.2) * Math.sin(m), 0], c.teal, 0, 0, fs + 3);
        }
        if (has('theta')) {
          const ra = Math.max(0.3, 0.42 * r);
          curve(u => sph(ra, th * u, ph), 40, c.gold, 3 * lw);
          label('θ', sph(ra + 0.2, th / 2, ph), c.gold, 0, 0, fs + 3);
        }
        if (has('lengths')) {
          label('r sin θ', [Q[0] * 0.55, Q[1] * 0.55, 0], c.teal, 0, fs * 1.1, fs - 1);
          label('z = r cos θ', [Q[0], Q[1], Pt[2] / 2], c.fg2, fs * 3.6, 0, fs - 1);
        }
        if (has('r')) {
          seg([0, 0, 0], Pt, c.purple, 3.4 * lw);
          const o = pr(0, 0, 0), e = pr(Pt[0], Pt[1], Pt[2]), dx = e[0] - o[0], dy = e[1] - o[1], ln = Math.hypot(dx, dy) || 1;
          let nx = dy / ln, ny = -dx / ln;
          if (ny > 0) { nx = -nx; ny = -ny; }
          label('r', sph(r * 0.6, th, ph), c.purple, nx * fs * 1.1, ny * fs * 1.1, fs + 3);
        }
        // the volume element
        if (st.box > 0) {
          const d = st.box, r1 = r + d, t1 = Math.min(PI, th + d), p1 = ph + d * 1.25;
          const E = [];
          [r, r1].forEach(rr => [ph, p1].forEach(pp => E.push(['dth', u => sph(rr, th + (t1 - th) * u, pp)])));
          [r, r1].forEach(rr => [th, t1].forEach(tt => E.push(['dph', u => sph(rr, tt, ph + (p1 - ph) * u)])));
          [th, t1].forEach(tt => [ph, p1].forEach(pp => E.push(['dr', u => sph(r + d * u, tt, pp)])));
          // faint faces: the outer face r + dr
          const pts = [];
          for (let i = 0; i <= 10; i++) pts.push(sph(r1, th + (t1 - th) * i / 10, ph));
          for (let i = 0; i <= 10; i++) pts.push(sph(r1, t1, ph + (p1 - ph) * i / 10));
          for (let i = 10; i >= 0; i--) pts.push(sph(r1, th + (t1 - th) * i / 10, p1));
          for (let i = 10; i >= 0; i--) pts.push(sph(r1, th, ph + (p1 - ph) * i / 10));
          ctx.save(); ctx.fillStyle = c.coral; ctx.globalAlpha = 0.18; ctx.beginPath(); pts.forEach((q, i) => { const p = pr(q[0], q[1], q[2]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.restore();
          let shown = { dr: false, dth: false, dph: false };
          E.forEach(([k, f]) => {
            const hi = st.hl === k && !shown[k];
            if (hi) shown[k] = true;
            curve(f, 16, hi ? c.gold : c.coral, (hi ? 4.2 : 2) * lw, 1);
          });
          if (st.hl === 'dr') label('dr', sph(r + d / 2, th, ph), c.gold, -fs * 1.3, -fs * 0.4, fs + 1);
          if (st.hl === 'dth') label('r dθ', sph(r, th + (t1 - th) / 2, ph), c.gold, -fs * 2.2, 0, fs + 1);
          if (st.hl === 'dph') label('r sin θ dφ', sph(r, th, ph + (p1 - ph) / 2), c.gold, fs * 0.6, -fs * 1.9, fs + 1);
        }
        if (has('point')) { const p = pr(Pt[0], Pt[1], Pt[2]); P.dot(ctx, p[0], p[1], { r: env.stage ? 8 : 6, color: c.purple, ring: c.bg, ringWidth: 2 }); }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const deg = v => (v * 180 / PI).toFixed(0) + '°';
        ro.set('sph', r.toFixed(2) + ', ' + deg(th) + ', ' + deg(((ph % TAU) + TAU) % TAU));
        ro.set('x', fmt(Pt[0], 3)); ro.set('y', fmt(Pt[1], 3)); ro.set('z', fmt(Pt[2], 3)); ro.set('rs', fmt(r * Math.sin(th), 3));
        if (st.box > 0) {
          const d = st.box, dp = d * 1.25, t1 = Math.min(PI, th + d);
          const vb = (Math.pow(r + d, 3) - r * r * r) / 3 * (Math.cos(th) - Math.cos(t1)) * dp;
          ro.set('vb', U.sig(vb, 3)); ro.set('va', U.sig(r * r * Math.sin(th) * d * d * dp, 3));
        } else { ro.set('vb', '—'); ro.set('va', '—'); }
      }
      return {
        set(p) {
          if (p.r !== undefined) st.r = p.r;
          if (p.theta !== undefined) st.th = p.theta * PI / 180;
          if (p.phi !== undefined) st.ph = p.phi * PI / 180;
          if (p.layers) st.layers = new Set(p.layers);
          if (p.add) [].concat(p.add).forEach(k => st.layers.add(k));
          if (p.box !== undefined) st.box = p.box;
          if (p.highlight !== undefined) st.hl = p.highlight;
          if (p.surface) st.surface = p.surface;
          if (p.spin !== undefined) st.spin = p.spin;
          if (p.yaw !== undefined) st.yaw = p.yaw;
          if (p.pitch !== undefined) st.pitch = p.pitch;
          if (p.zoom !== undefined) st.zoom = p.zoom;
        }
      };
    }
  });
  // ======================================================================
  // m6pWell: a ball moving in a potential well, with its energy line, kinetic-energy bar, turning points,
  //          the force arrow, and the orbit H(x, p) = E in phase space. Units: kg, m, s, J.
  // cfg: { V: 'harmonic'|'lopsided'|'double'|'box', Vs: [...], E, m, k (harmonic stiffness), energyLine, bars,
  //        turning, force, phase, readouts }
  // set({ V, E, m, k, energyLine, bars, turning, force, phase, t0cue })   t0cue: restart the motion at that cue's start
  // ======================================================================
  const WELLS = {
    harmonic: { label: 'Harmonic', text: 'V = ½ k x²', xr: [-3.2, 3.2], Vmax: 5, f: (x, k) => 0.5 * k * x * x, d: (x, k) => k * x, xmin: 0 },
    lopsided: { label: 'Lopsided', text: 'a lopsided well', xr: [-2.6, 5.2], Vmax: 4.2, Emax: 2.9, f: x => 3 * Math.pow(1 - Math.exp(-0.9 * (x + 0.6)), 2), d: x => { const e = Math.exp(-0.9 * (x + 0.6)); return 3 * 2 * (1 - e) * 0.9 * e; }, xmin: -0.6 },
    double: { label: 'Double well', text: 'two wells and a barrier', xr: [-3, 3], Vmax: 4.2, f: x => 0.4 * Math.pow(x * x - 2, 2), d: x => 1.6 * x * (x * x - 2), xmin: -Math.SQRT2 },
    box: { label: 'Box', text: 'flat floor, steep walls', xr: [-3, 3], Vmax: 4.2, f: x => { const u = Math.abs(x) - 2.2; return u > 0 ? 300 * u * u : 0; }, d: x => { const u = Math.abs(x) - 2.2; return u > 0 ? 600 * u * Math.sign(x) : 0; }, xmin: 0 }
  };
  QM.sim('m6pWell', {
    title: 'A ball in a potential well',
    tag: 'ENERGY AND MOTION',
    mount(env, cfg) {
      const names = cfg.Vs || ['harmonic', 'lopsided', 'double', 'box'];
      const st = {
        V: WELLS[cfg.V] ? cfg.V : 'harmonic', E: def(cfg.E, 2), m: def(cfg.m, 1), k: def(cfg.k, 1),
        line: cfg.energyLine !== false, bars: cfg.bars !== false, turning: cfg.turning !== false, force: !!cfg.force, phase: !!cfg.phase,
        playing: true, t: 0, t0: 0, T: 0
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.1 });
      let orbit = null;
      // integrate one full period from the left turning point (velocity Verlet), so the motion is a pure function of time
      function build() {
        const W = WELLS[st.V], V = x => W.f(x, st.k), dV = x => W.d(x, st.k), E = Math.min(st.E, W.Emax || 1e9), m = st.m;
        const scan = dir => { let x = W.xmin; for (let i = 0; i < 40000; i++) { const xn = x + dir * 0.0005; if (V(xn) >= E) { let lo = x, hi = xn; for (let j = 0; j < 50; j++) { const mid = 0.5 * (lo + hi); if (V(mid) >= E) hi = mid; else lo = mid; } return 0.5 * (lo + hi); } x = xn; } return x; };
        const xL = scan(-1), xR = scan(1);
        const dt = 0.0015, xs = [], vs = [];
        let x = xL + 1e-6, v = 0, half = false, T = 0;
        for (let n = 0; n < 200000; n++) {
          xs.push(x); vs.push(v);
          const a0 = -dV(x) / m; x += v * dt + 0.5 * a0 * dt * dt; const a1 = -dV(x) / m; const vn = v + 0.5 * (a0 + a1) * dt;
          if (!half && v > 0 && vn <= 0) half = true;
          if (half && v < 0 && vn >= 0) { T = (n + 1) * dt; v = vn; break; }
          v = vn;
        }
        if (!T) T = xs.length * dt;
        orbit = { E: E, xL: xL, xR: xR, xs: xs, vs: vs, dt: dt, T: T, pmax: Math.sqrt(2 * m * Math.max(1e-9, E - V(W.xmin))) };
      }
      build();
      const at = t => { const o = orbit, u = ((t % o.T) + o.T) % o.T / o.dt, i = Math.min(o.xs.length - 2, Math.floor(u)), f = u - i; return [o.xs[i] + (o.xs[i + 1] - o.xs[i]) * f, o.vs[i] + (o.vs[i + 1] - o.vs[i]) * f]; };
      let kSl = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Potential', options: names.map(n => [n, WELLS[n].label]), value: st.V, onChange: v => { st.V = v; if (kSl) kSl.el.style.display = v === 'harmonic' ? '' : 'none'; restart(); } });
        UI.slider(ctl, { label: 'Total energy $E$', min: 0.1, max: 4, step: 0.05, value: st.E, fmt: v => v.toFixed(2) + ' J', onInput: v => { st.E = v; restart(); } });
        UI.slider(ctl, { label: 'Mass $m$', min: 0.25, max: 4, step: 0.05, value: st.m, fmt: v => v.toFixed(2) + ' kg', onInput: v => { st.m = v; restart(); } });
        kSl = UI.slider(ctl, { label: 'Stiffness $k$', min: 0.25, max: 4, step: 0.05, value: st.k, fmt: v => v.toFixed(2) + ' N/m', onInput: v => { st.k = v; restart(); } });
        if (st.V !== 'harmonic') kSl.el.style.display = 'none';
        UI.toggle(ctl, { label: 'Kinetic and potential bars', value: st.bars, onChange: v => { st.bars = v; } });
        UI.toggle(ctl, { label: 'Turning points', value: st.turning, onChange: v => { st.turning = v; } });
        UI.toggle(ctl, { label: 'Force arrow $F = -\\dd V/\\dd x$', value: st.force, onChange: v => { st.force = v; } });
        UI.toggle(ctl, { label: 'Phase space: $x$ and $p$', value: st.phase, onChange: v => { st.phase = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: 'Pause', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Restart', icon: 'reset', onClick: () => restart() });
        UI.msg(ctl, 'The ball starts at rest at the left turning point. Its height on the curve is its potential energy $V(x)$; it moves along $x$ by Newton’s law with $F = -\\dd V/\\dd x$.');
      }
      function restart() { build(); st.t0 = st.t; }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'x', label: '$x$' }, { key: 'v', label: '$v$' }, { key: 'p', label: '$p = mv$' }, { key: 'K', label: '$K$' }, { key: 'V', label: '$V(x)$' }, { key: 'E', label: '$E = K + V$' }, { key: 'tp', label: 'turning points' }, { key: 'T', label: 'period' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'total energy $E$', color: QM.col('gold') }, { label: 'kinetic energy $K$', color: QM.col('teal') }, { label: 'potential energy $V$', color: QM.col('sky') }, { label: 'force', color: QM.col('coral') }]);
      env.loop((dt, T) => { if (env.stage) st.t = T || 0; else if (st.playing) st.t += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, W = WELLS[st.V], V = x => W.f(x, st.k);
        const pad = env.stage ? 30 : 16, phaseW = st.phase ? Math.min(w * 0.3, h * 0.9) : 0;
        const F = P.frame(pad + fs * 2.2, pad + fs * 1.6, w - 2 * pad - fs * 2.2 - (phaseW ? phaseW + pad * 2 : 0), h - 2 * pad - fs * 5, W.xr, [-0.25, W.Vmax]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [0, 1, 2, 3, 4], xticks: W.xr[1] > 4 ? [-2, 0, 2, 4] : [-3, -2, -1, 0, 1, 2, 3], fmtX: v => minus(String(v)) });
        P.text(ctx, 'energy (J)', F.x, F.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'position x (m)', F.x + F.w / 2, F.y + F.h + fs * 2.5, { font: lab(fs), color: c.fg2, align: 'center' });
        const n = 400, xs = new Float64Array(n), Vs = new Float64Array(n);
        for (let i = 0; i < n; i++) { xs[i] = W.xr[0] + (W.xr[1] - W.xr[0]) * i / (n - 1); Vs[i] = Math.min(W.Vmax * 2, V(xs[i])); }
        P.potential(ctx, F, xs, Vs, c, { base: -0.25, alpha: 0.5 });
        P.path(ctx, F, xs, Vs, { color: c.fg2, width: env.stage ? 3 : 2.5 });
        const o = orbit, E = o.E;
        if (st.line) {
          P.hline(ctx, F, E, { color: c.gold, width: 1.2, alpha: 0.4 });
          P.hline(ctx, F, E, { color: c.gold, width: env.stage ? 3 : 2.5, x0: o.xL, x1: o.xR });
          P.text(ctx, 'E = ' + E.toFixed(2) + ' J', F.X(0.5 * (o.xL + o.xR)), F.Y(E) - fs * 0.6, { font: mono(fs), color: c.gold, align: 'center' });
        }
        if (st.turning) {
          [o.xL, o.xR].forEach(xt => {
            P.vline(ctx, F, xt, { color: c.fg3, width: 1.5, y0: -0.25, y1: E });
            P.dot(ctx, F.X(xt), F.Y(E), { r: env.stage ? 6 : 4.5, color: c.gold, ring: c.bg });
          });
          P.text(ctx, 'turning point', F.X(o.xL) - fs * 0.5, F.Y(E) + fs * 1.4, { font: lab(fs - 1), color: c.fg3, align: 'right' });
          P.text(ctx, 'turning point', F.X(o.xR) + fs * 0.5, F.Y(E) + fs * 1.4, { font: lab(fs - 1), color: c.fg3, align: 'left' });
        }
        const [x, v] = at(st.t - st.t0), Vx = V(x), K = Math.max(0, E - Vx);
        if (st.bars) {
          const bw = env.stage ? 10 : 7;
          ctx.save(); ctx.fillStyle = c.sky; ctx.globalAlpha = 0.85; ctx.fillRect(F.X(x) - bw / 2, F.Y(Vx), bw, F.Y(-0.25) - F.Y(Vx)); ctx.restore();
          ctx.save(); ctx.fillStyle = c.teal; ctx.fillRect(F.X(x) - bw / 2, F.Y(E), bw, F.Y(Vx) - F.Y(E)); ctx.restore();
          if (K > 0.15) P.text(ctx, 'K', F.X(x) + bw, F.Y(0.5 * (E + Vx)) + fs * 0.35, { font: mono(fs), color: c.teal });
          if (Vx > 0.3) P.text(ctx, 'V', F.X(x) + bw, F.Y(Vx * 0.5) + fs * 0.35, { font: mono(fs), color: c.sky });
        }
        if (st.force) {
          const Fx = -W.d(x, st.k), L = U.clamp(Fx * (env.stage ? 40 : 26), -F.w * 0.25, F.w * 0.25);
          if (Math.abs(L) > 4) P.arrow(ctx, F.X(x), F.Y(Vx) - fs * 1.6, F.X(x) + L, F.Y(Vx) - fs * 1.6, { color: c.coral, width: env.stage ? 3.5 : 2.5 });
        }
        P.dot(ctx, F.X(x), F.Y(Vx), { r: env.stage ? 14 : 10, color: c.purple, ring: c.bg, ringWidth: 2.5 });
        // phase space
        if (phaseW) {
          const pm = o.pmax * 1.15 || 1, G = P.frame(w - pad - phaseW, F.y, phaseW, Math.min(F.h, phaseW), W.xr, [-pm, pm]);
          P.grid(ctx, G, c, { font: fs - 1, yticks: [0], xticks: false, ylabels: false });
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(G.X(0), G.y); ctx.lineTo(G.X(0), G.y + G.h); ctx.stroke(); ctx.restore();
          const N = Math.min(o.xs.length, 1200), step = o.xs.length / N, ps = new Float64Array(N + 1), qs = new Float64Array(N + 1);
          for (let i = 0; i <= N; i++) { const j = Math.min(o.xs.length - 1, Math.round(i * step)); qs[i] = o.xs[j]; ps[i] = st.m * o.vs[j]; }
          qs[N] = o.xs[0]; ps[N] = 0;
          P.path(ctx, G, qs, ps, { color: c.gold, width: env.stage ? 2.5 : 2 });
          P.dot(ctx, G.X(x), G.Y(st.m * v), { r: env.stage ? 8 : 6, color: c.purple, ring: c.bg });
          P.text(ctx, 'phase space: H(x, p) = E', G.x, G.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
          P.text(ctx, 'p', G.X(0) + 6, G.y + fs, { font: mono(fs), color: c.fg2 });
          P.text(ctx, 'x', G.x + G.w - 4, G.Y(0) - 6, { font: mono(fs), color: c.fg2, align: 'right' });
        }
        P.text(ctx, W.text, F.x + F.w, F.y - fs * 0.6, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('x', fmt(x, 2) + ' m'); ro.set('v', fmt(v, 2) + ' m/s'); ro.set('p', fmt(st.m * v, 2) + ' kg·m/s');
        ro.set('K', fmt(K, 2) + ' J'); ro.set('V', fmt(Vx, 2) + ' J'); ro.set('E', fmt(E, 2) + ' J');
        ro.set('tp', fmt(o.xL, 2) + ', ' + fmt(o.xR, 2) + ' m'); ro.set('T', fmt(o.T, 2) + ' s');
      }
      return {
        set(p, s) {
          let re = false;
          if (p.V && WELLS[p.V]) { st.V = p.V; re = true; }
          ['E', 'm', 'k'].forEach(k => { if (p[k] !== undefined) { st[k] = p[k]; re = true; } });
          if (p.energyLine !== undefined) st.line = !!p.energyLine;
          ['bars', 'turning', 'force', 'phase'].forEach(k => { if (p[k] !== undefined) st[k] = !!p[k]; });
          if (re) build();
          if (p.t0cue !== undefined && s && s.cues) st.t0 = s.cues[p.t0cue] || 0;
          else if (re) st.t0 = st.t;
        }
      };
    }
  });
  // ======================================================================
  // m6pString: waves on a string.
  //   'travel'   y = A sin(kx − ωt) on 0 ≤ x ≤ 6 m, with a bead that only bobs, a crest that rides along, and the bead's y(t)
  //   'standing' a string fixed at x = 0 and x = L = 2 m, wave speed v = 2 m/s: modes n, or a free wavelength
  // cfg: { mode, A, lambda, f, n, free, freeLambda, parts }
  // set({ mode, A, lambda, f, n, free, freeLambda, parts })
  // ======================================================================
  QM.sim('m6pString', {
    title: 'Waves on a string',
    tag: 'WAVES',
    mount(env, cfg) {
      const Ls = 2, vs = 2, XT = 6;
      const st = {
        mode: cfg.mode === 'standing' ? 'standing' : 'travel', A: def(cfg.A, 0.6), lam: def(cfg.lambda, 2), f: def(cfg.f, 0.5),
        n: def(cfg.n, 1), free: !!cfg.free, fl: def(cfg.freeLambda, 2.7), parts: !!cfg.parts, t: 0, playing: true
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.1 });
      const groups = { travel: [], standing: [] };
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Show', options: [['travel', 'Traveling wave'], ['standing', 'Standing wave']], value: st.mode, onChange: v => { st.mode = v; sync(); } });
        groups.travel.push(UI.slider(ctl, { label: 'Amplitude $A$', min: 0.1, max: 1, step: 0.05, value: st.A, fmt: v => v.toFixed(2) + ' m', onInput: v => { st.A = v; } }).el);
        groups.travel.push(UI.slider(ctl, { label: 'Wavelength $\\lambda$', min: 0.5, max: 4, step: 0.05, value: st.lam, fmt: v => v.toFixed(2) + ' m', onInput: v => { st.lam = v; } }).el);
        groups.travel.push(UI.slider(ctl, { label: 'Frequency $f$', min: 0.1, max: 1.5, step: 0.05, value: st.f, fmt: v => v.toFixed(2) + ' Hz', onInput: v => { st.f = v; } }).el);
        groups.standing.push(UI.slider(ctl, { label: 'Mode $n$', min: 1, max: 6, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; st.free = false; if (tgFree) tgFree.set(false, true); syncFree(); } }).el);
        const tgFree = UI.toggle(ctl, { label: 'Try any wavelength', value: st.free, onChange: v => { st.free = v; syncFree(); } });
        groups.standing.push(tgFree.el);
        const slFree = UI.slider(ctl, { label: 'Trial wavelength', min: 0.5, max: 5, step: 0.01, value: st.fl, fmt: v => v.toFixed(2) + ' m', onInput: v => { st.fl = v; } });
        groups.standing.push(slFree.el);
        groups.standing.push(UI.toggle(ctl, { label: 'Show the two traveling waves', value: st.parts, onChange: v => { st.parts = v; } }).el);
        var syncFree = () => { slFree.el.style.display = st.mode === 'standing' && st.free ? '' : 'none'; };
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: 'Pause', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        groups.travel.push(UI.msg(ctl, 'The gold bead stays at one place and only bobs up and down. The purple dot rides on one crest, which moves at $v = f\\lambda$.').el);
        groups.standing.push(UI.msg(ctl, 'The string is fixed at both ends, $L = 2$ m apart, and waves on it travel at $v = 2$ m/s. Dots on the axis mark the nodes, and the thin gray curves are the envelope $\\pm 2A\\sin kx$.').el);
        function sync() { Object.keys(groups).forEach(m => groups[m].forEach(el => { el.style.display = m === st.mode ? '' : 'none'; })); syncFree(); syncRO(); }
        st._sync = sync;
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'lam', label: '$\\lambda$' }, { key: 'f', label: '$f$' }, { key: 'T', label: '$T = 1/f$' }, { key: 'v', label: '$v = f\\lambda$' }, { key: 'k', label: '$k = 2\\pi/\\lambda$' }, { key: 'w', label: '$\\omega = 2\\pi f$' }, { key: 'n', label: 'mode $n$' }, { key: 'nodes', label: 'interior nodes' }]);
      const RG = { travel: ['lam', 'f', 'T', 'v', 'k', 'w'], standing: ['lam', 'f', 'n', 'nodes'] };
      function syncRO() { Object.keys(ro.els).forEach(k => { ro.els[k].parentElement.style.display = RG[st.mode].indexOf(k) >= 0 ? '' : 'none'; }); }
      if (st._sync) st._sync(); else syncRO();
      env.loop((dt, T) => { if (env.stage) st.t = T || 0; else if (st.playing) st.t += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, pad = env.stage ? 34 : 18, t = st.t;
        if (st.mode === 'travel') {
          const k = TAU / st.lam, om = TAU * st.f, v = st.f * st.lam, A = st.A;
          const F = P.frame(pad + fs * 2, pad + fs * 1.8, w - 2 * pad - fs * 2, (h - 2 * pad) * 0.58, [0, XT], [-1.15, 1.15]);
          P.grid(ctx, F, c, { font: fs - 1, yticks: [0], ylabels: false, xticks: [0, 1, 2, 3, 4, 5, 6], fmtX: v => v + ' m' });
          P.fn(ctx, F, x => A * Math.sin(k * x - om * t), { color: c.purple, width: env.stage ? 3.5 : 3, n: 500 });
          // a crest that rides along: x_c = (π/2 + ωt)/k, wrapped into view
          let xc = (PI / 2 + om * t) / k; xc = ((xc % st.lam) + st.lam) % st.lam;
          for (let xx = xc; xx <= XT; xx += st.lam) if (xx >= 0.02) { P.dot(ctx, F.X(xx), F.Y(A), { r: env.stage ? 6 : 4.5, color: c.soft || c.purple, ring: c.bg }); }
          const xb = 1.5, yb = A * Math.sin(k * xb - om * t);
          P.vline(ctx, F, xb, { color: c.gold, width: 1, alpha: 0.5 });
          P.dot(ctx, F.X(xb), F.Y(yb), { r: env.stage ? 9 : 7, color: c.gold, ring: c.bg, ringWidth: 2 });
          P.text(ctx, 'bead at x = 1.5 m', F.X(xb) + fs * 0.6, F.y + fs * 0.4, { font: mono(fs - 2), color: c.gold });
          P.text(ctx, 'y = A sin(kx − ωt)', F.x + F.w, F.y - fs * 0.5, { font: mono(fs - 1), color: c.fg3, align: 'right' });
          // the bead's motion in time
          const G = P.frame(F.x, F.y + F.h + fs * 3.4, F.w, h - (F.y + F.h + fs * 3.4) - pad - fs * 1.2, [t - 8, t], [-1.15, 1.15]);
          P.grid(ctx, G, c, { font: fs - 1, yticks: [0], ylabels: false, xticks: false });
          const N = 300, ts = new Float64Array(N), ys = new Float64Array(N);
          for (let i = 0; i < N; i++) { const tt = t - 8 + 8 * i / (N - 1); ts[i] = tt; ys[i] = A * Math.sin(k * xb - om * tt); }
          P.path(ctx, G, ts, ys, { color: c.gold, width: env.stage ? 2.5 : 2 });
          P.text(ctx, 'the bead’s height over the last 8 s (period T = ' + U.sig(1 / st.f, 3) + ' s)', G.x, G.y - fs * 0.5, { font: lab(fs - 1), color: c.fg2 });
          P.text(ctx, 'now →', G.x + G.w, G.y - fs * 0.5, { font: mono(fs - 2), color: c.fg3, align: 'right' });
          ro.set('lam', U.sig(st.lam, 3) + ' m'); ro.set('f', U.sig(st.f, 3) + ' Hz'); ro.set('T', U.sig(1 / st.f, 3) + ' s'); ro.set('v', U.sig(v, 3) + ' m/s'); ro.set('k', U.sig(k, 3) + ' rad/m'); ro.set('w', U.sig(om, 3) + ' rad/s');
        } else {
          // a trial wavelength within 1.2% of an allowed one snaps to it (the slider cannot hit 4/3 m exactly)
          let lam = st.free ? st.fl : 2 * Ls / st.n;
          if (st.free) { const N = Math.max(1, Math.round(2 * Ls / lam)), l0 = 2 * Ls / N; if (Math.abs(lam - l0) < 0.012 * l0) lam = l0; }
          const k = TAU / lam, f = vs / lam, om = TAU * f, A = 0.45;
          const F = P.frame(pad + fs * 3, pad + fs * 2, w - 2 * pad - fs * 6, h - 2 * pad - fs * 5.5, [-0.12, Ls + 0.12], [-1.12, 1.12]);
          P.grid(ctx, F, c, { font: fs - 1, yticks: [0], ylabels: false, xticks: [0, 0.5, 1, 1.5, 2], fmtX: v => v + ' m' });
          // the clamps
          [0, Ls].forEach(xe => { ctx.save(); ctx.fillStyle = c.potentialLine; ctx.fillRect(F.X(xe) - (env.stage ? 6 : 4), F.Y(0.95), env.stage ? 12 : 8, F.Y(-0.95) - F.Y(0.95)); ctx.restore(); });
          if (st.parts) {
            P.fn(ctx, F, x => A * Math.sin(k * x - om * t), { color: c.teal, width: 1.8, alpha: 0.7, from: 0, to: Ls });
            P.fn(ctx, F, x => A * Math.sin(k * x + om * t), { color: c.coral, width: 1.8, alpha: 0.7, from: 0, to: Ls });
          }
          // envelope, then the string
          P.fn(ctx, F, x => 2 * A * Math.sin(k * x), { color: c.fg3, width: 1, alpha: 0.6, from: 0, to: Ls });
          P.fn(ctx, F, x => -2 * A * Math.sin(k * x), { color: c.fg3, width: 1, alpha: 0.6, from: 0, to: Ls });
          P.fn(ctx, F, x => 2 * A * Math.sin(k * x) * Math.cos(om * t), { color: c.purple, width: env.stage ? 3.5 : 3, from: 0, to: Ls, n: 400 });
          let nodes = 0;
          for (let j = 1; j * lam / 2 < Ls - 1e-6; j++) { nodes++; P.dot(ctx, F.X(j * lam / 2), F.Y(0), { r: env.stage ? 6 : 4.5, color: c.fg, ring: c.bg }); }
          const end = 2 * A * Math.sin(k * Ls);
          const fits = Math.abs(Math.sin(k * Ls)) < 1e-6;
          if (!fits) {
            P.dot(ctx, F.X(Ls), F.Y(end * Math.cos(om * t)), { r: env.stage ? 9 : 7, color: c.coral, ring: c.bg, ringWidth: 2 });
            P.text(ctx, 'misfit: the fixed end would have to move', F.X(Ls) - fs * 0.6, F.y + fs * 0.2, { font: lab(fs), color: c.coral, align: 'right' });
          } else P.text(ctx, (st.free ? 'fits: ' : '') + 'n = ' + Math.round(2 * Ls / lam) + ' half wavelength' + (Math.round(2 * Ls / lam) > 1 ? 's' : '') + ' between the ends', F.X(Ls) - fs * 0.6, F.y + fs * 0.2, { font: lab(fs), color: c.good, align: 'right' });
          P.text(ctx, 'L = 2 m,  v = 2 m/s', F.x, F.y - fs * 0.6, { font: mono(fs - 1), color: c.fg3 });
          ro.set('lam', U.sig(lam, 3) + ' m'); ro.set('f', U.sig(f, 3) + ' Hz'); ro.set('n', st.free ? (fits ? String(Math.round(2 * Ls / lam)) : 'does not fit') : String(st.n)); ro.set('nodes', String(nodes));
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
      }
      return {
        set(p) {
          if (p.mode) { st.mode = p.mode === 'standing' ? 'standing' : 'travel'; if (st._sync) st._sync(); else syncRO(); }
          if (p.A !== undefined) st.A = p.A;
          if (p.lambda !== undefined) st.lam = p.lambda;
          if (p.f !== undefined) st.f = p.f;
          if (p.n !== undefined) { st.n = p.n; st.free = false; }
          if (p.free !== undefined) st.free = !!p.free;
          if (p.freeLambda !== undefined) st.fl = p.freeLambda;
          if (p.parts !== undefined) st.parts = !!p.parts;
        }
      };
    }
  });
  // ======================================================================
  // m6pPhoto: the photoelectric effect. Photons hit a metal plate; each one with hf > W frees one electron with kinetic
  //           energy between 0 and K_max = hf − W; a retarding voltage V turns back every electron with K < eV.
  //           The graph shows K_max against frequency for the chosen metal. Work functions are typical values.
  // cfg: { metal: 'cesium'|'sodium'|'zinc'|'copper', lambda (nm), bright (0..1), V (volts), graph (default true) }
  // set({ metal, lambda, bright, V, graph })
  // ======================================================================
  const METALS = { cesium: { label: 'Cesium', W: 2.1 }, sodium: { label: 'Sodium', W: 2.28 }, zinc: { label: 'Zinc', W: 4.3 }, copper: { label: 'Copper', W: 4.7 } };
  const HC_EVNM = 1239.84, H_EVS = 4.1357e-15;
  function waveRGB(nm) { // approximate color of light as the eye sees it; ultraviolet drawn in lavender
    if (nm < 380) return 'rgb(176,160,214)';
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    const f = nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.35 + 0.65 * (780 - nm) / 80 : 1;
    const gm = x => Math.round(255 * Math.pow(Math.max(0, x * f), 0.8));
    return 'rgb(' + gm(r) + ',' + gm(g) + ',' + gm(b) + ')';
  }
  QM.sim('m6pPhoto', {
    title: 'The photoelectric effect',
    tag: 'LIGHT AS PARTICLES',
    mount(env, cfg) {
      const st = { metal: METALS[cfg.metal] ? cfg.metal : 'sodium', lam: def(cfg.lambda, 450), bright: def(cfg.bright, 0.5), V: def(cfg.V, 0), graph: cfg.graph !== false, t: 0, playing: true };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.1 });
      const hash = k => { let x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      if (!env.stage) {
        const ctl = env.controls;
        UI.seg(ctl, { label: 'Metal', options: Object.keys(METALS).map(k => [k, METALS[k].label]), value: st.metal, onChange: v => { st.metal = v; } });
        UI.slider(ctl, { label: 'Wavelength $\\lambda$', min: 200, max: 700, step: 1, value: st.lam, fmt: v => v.toFixed(0) + ' nm', onInput: v => { st.lam = v; } });
        UI.slider(ctl, { label: 'Brightness', min: 0, max: 1, step: 0.01, value: st.bright, fmt: v => Math.round(v * 100) + '%', onInput: v => { st.bright = v; } });
        UI.slider(ctl, { label: 'Retarding voltage $V$', min: 0, max: 4, step: 0.01, value: st.V, fmt: v => v.toFixed(2) + ' V', onInput: v => { st.V = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: 'Pause', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.msg(ctl, 'Work functions are typical values; real surfaces vary by a few tenths of an eV. The collector is negative by $V$ volts, so an electron needs $K > eV$ to reach it.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'f', label: 'frequency $f$' }, { key: 'E', label: 'photon energy $hf$' }, { key: 'W', label: 'work function $W$' }, { key: 'K', label: '$K_{\\max} = hf - W$' }, { key: 'Vs', label: 'stopping voltage' }, { key: 'th', label: 'threshold $\\lambda_0$' }, { key: 'I', label: 'current (relative)' }]);
      env.loop((dt, T) => { if (env.stage) st.t = T || 0; else if (st.playing) st.t += dt; draw(); });
      function draw() {
        fitStage(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 19 : 12, pad = env.stage ? 30 : 16;
        const W = METALS[st.metal].W, E = HC_EVNM / st.lam, f14 = E / H_EVS / 1e14, Kmax = Math.max(0, E - W), col = waveRGB(st.lam);
        // ---------- apparatus (left) ----------
        const ax = pad + (st.graph ? 0 : w * 0.12), aw = st.graph ? w * 0.5 : w * 0.76, top = pad + fs * 2.2, bot = h - pad - fs * 2;
        const plateX = ax + aw * 0.18, collX = ax + aw * 0.92, gap = collX - plateX, midY = (top + bot) / 2, ph = (bot - top) * 0.72;
        ctx.save(); ctx.fillStyle = c.potentialLine; ctx.fillRect(plateX - (env.stage ? 10 : 7), midY - ph / 2, env.stage ? 10 : 7, ph); ctx.fillRect(collX, midY - ph / 2, env.stage ? 8 : 6, ph); ctx.restore();
        P.text(ctx, METALS[st.metal].label.toLowerCase() + ' plate', plateX - (env.stage ? 5 : 3), midY + ph / 2 + fs * 1.4, { font: mono(fs - 2), color: c.fg3, align: 'center' });
        P.text(ctx, 'collector', collX + 3, midY + ph / 2 + fs * 1.4, { font: mono(fs - 2), color: c.fg3, align: 'center' });
        // photons: rate grows with brightness; deterministic schedule
        const rate = 1 + 11 * st.bright, tF = 0.7, t = st.t;
        if (st.bright > 0.001) {
          const k0 = Math.floor((t - tF) * rate) - 1, k1 = Math.floor(t * rate);
          for (let k = k0; k <= k1; k++) {
            const tk = k / rate, age = t - tk; if (age < 0 || age > tF) continue;
            const yk = midY - ph * 0.4 + ph * 0.8 * hash(k), sx0 = ax + 4, ex = plateX - (env.stage ? 12 : 8), u = age / tF;
            const px = sx0 + (ex - sx0) * u, py = yk - (1 - u) * ph * 0.25;
            ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = env.stage ? 2.5 : 2; ctx.beginPath();
            const len = env.stage ? 34 : 24, dx = (ex - sx0), dy = ph * 0.25, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
            for (let j = 0; j <= 20; j++) { const s = j / 20, wv = Math.sin(s * TAU * 2) * (env.stage ? 4 : 3); const qx = px - ux * len * (1 - s) - uy * wv, qy = py - uy * len * (1 - s) + ux * wv; j ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy); }
            ctx.stroke(); ctx.restore();
          }
        }
        // electrons: one per photon that arrived, if hf > W; K = Kmax * u
        let reached = 0, total = 0;
        if (Kmax > 0 && st.bright > 0.001) {
          const sScale = 0.75, tMax = 3.2;
          const k0 = Math.floor((t - tF - tMax) * rate) - 1, k1 = Math.floor((t - tF) * rate);
          for (let k = k0; k <= k1; k++) {
            const tk = k / rate + tF, age = t - tk; if (age < 0 || age > tMax) continue;
            const K = Kmax * hash(k + 7.3), v0 = sScale * Math.sqrt(K), a = sScale * sScale * st.V / 2;
            let x = v0 * age - 0.5 * a * age * age;
            const yk = midY - ph * 0.4 + ph * 0.8 * hash(k) + (hash(k + 3.1) - 0.5) * 30 * age;
            if (x < 0) continue; // returned to the plate
            if (x > 1) continue; // absorbed by the collector
            const ok = K > st.V;
            P.dot(ctx, plateX + x * gap, yk, { r: env.stage ? 5 : 3.6, color: ok ? c.teal : c.coral, ring: c.bg });
          }
          // the fraction that reaches the collector, for the current readout
          for (let k = 0; k < 200; k++) { total++; if (Kmax * hash(k + 7.3) > st.V) reached++; }
        }
        const I = total ? st.bright * reached / total : 0;
        P.text(ctx, 'held at ' + (st.V > 0.004 ? '−' + st.V.toFixed(2) : '0') + ' V', collX + 3, midY + ph / 2 + fs * 2.7, { font: mono(fs - 2), color: c.fg2, align: 'center' });
        P.text(ctx, 'current ' + I.toFixed(2), collX + 3, midY + ph / 2 + fs * 4.0, { font: mono(fs - 2), color: I > 0 ? c.teal : c.fg3, align: 'center' });
        P.text(ctx, 'light: ' + st.lam.toFixed(0) + ' nm' + (st.lam < 380 ? ' (ultraviolet)' : ''), ax, top - fs * 0.8, { font: lab(fs), color: c.fg2 });
        if (Kmax <= 0) P.text(ctx, 'below threshold: no electrons', (plateX + collX) / 2, midY, { font: lab(fs + 1), color: c.coral, align: 'center' });
        // ---------- graph (right) ----------
        if (st.graph) {
        const G = P.frame(ax + aw + pad * 2.6, top + fs * 0.4, w - (ax + aw + pad * 2.6) - pad, bot - top - fs * 2.2, [0, 15], [0, 4.2]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 1, 2, 3, 4], xticks: [0, 5, 10, 15] });
        P.text(ctx, 'K_max (eV)', G.x, G.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
        P.text(ctx, 'frequency (10¹⁴ Hz)', G.x + G.w, G.y + G.h + fs * 2.3, { font: lab(fs), color: c.fg2, align: 'right' });
        const f0 = W / H_EVS / 1e14;
        P.fn(ctx, G, x => 0.41357 * x - W, { from: f0, to: 15, color: c.purple, width: env.stage ? 3 : 2.5 });
        P.hline(ctx, G, 0, { color: c.purple, width: env.stage ? 3 : 2.5, x0: 0, x1: f0 });
        P.vline(ctx, G, f0, { color: c.fg3, width: 1, y0: 0, y1: 0.5 });
        P.text(ctx, 'threshold', G.X(f0) - fs * 0.4, G.Y(0.3), { font: mono(fs - 2), color: c.fg3, align: 'right' });
        P.text(ctx, 'slope h', G.X(13.2), G.Y(0.41357 * 13.2 - W) + fs * 1.4, { font: mono(fs - 2), color: c.purple, align: 'center' });
        if (f14 <= 15) {
          P.vline(ctx, G, f14, { color: col, width: env.stage ? 2.5 : 2, alpha: 0.9 });
          P.dot(ctx, G.X(f14), G.Y(Kmax), { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 });
        }
        if (st.V > 0) P.hline(ctx, G, st.V, { color: c.coral, width: 1.5, alpha: 0.7 });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('f', U.sig(f14, 3) + '×10¹⁴ Hz'); ro.set('E', E.toFixed(2) + ' eV'); ro.set('W', W.toFixed(2) + ' eV'); ro.set('K', Kmax.toFixed(2) + ' eV');
        ro.set('Vs', Kmax.toFixed(2) + ' V'); ro.set('th', (HC_EVNM / W).toFixed(0) + ' nm'); ro.set('I', I.toFixed(2));
      }
      return {
        set(p) {
          if (p.metal && METALS[p.metal]) st.metal = p.metal;
          if (p.lambda !== undefined) st.lam = p.lambda;
          if (p.bright !== undefined) st.bright = p.bright;
          if (p.V !== undefined) st.V = p.V;
          if (p.graph !== undefined) st.graph = !!p.graph;
        }
      };
    }
  });
})();
