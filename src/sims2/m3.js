/* Part I, unit M3 (linear algebra) simulations.
   m3Vectors  two draggable arrows: the sum tip to tail, scaling by a number, and the dot product with its angle and shadow
   m3Basis    one arrow and a basis that turns (orthonormal) or can be dragged (slanted): components as shadows, length unchanged
   m3Inner    two complex 2-vectors, one small complex plane per component; the inner product as product arrows added tip to tail
   m3Map      a 2 × 2 matrix moving the whole plane (grid, unit square, a letter, the columns), and two maps composed in both orders
   All sims also run on the lecture stage, where they are driven by frame(s) and set(). */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // ---------- shared helpers ----------
  // "3", "−2.5", "0.71" (two decimals at most, true minus sign)
  const num = (v, d) => { const k = Math.pow(10, d === undefined ? 2 : d); const r = Math.round(v * k) / k; return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−'); };
  const pair = (v, d) => '(' + num(v[0], d) + ', ' + num(v[1], d) + ')';
  const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
  const len2 = a => Math.hypot(a[0], a[1]);
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  // stage canvases: keep drawing coordinates in stage pixels at any player width (see src/sims/u0.js)
  const fit = (cv, env) => { if (env.stage && QM.stageFit) QM.stageFit(cv, env); };

  // A frame showing [-R, R] on both axes, square, centered in the box (x0, y0, w0, h0).
  function sqFrame(x0, y0, w0, h0, R) {
    const s = Math.min(w0, h0) / (2 * R), cx = x0 + w0 / 2, cy = y0 + h0 / 2;
    return { s: s, R: R, cx: cx, cy: cy, X: x => cx + x * s, Y: y => cy - y * s, iX: px => (px - cx) / s, iY: py => (cy - py) / s };
  }
  // faint unit grid, stronger axes, integer labels
  function gridPlane(ctx, F, c, fs, o) {
    o = o || {};
    const R = F.R, step = R > 6 ? 2 : 1;
    ctx.save();
    for (let k = -R; k <= R; k++) {
      ctx.strokeStyle = k === 0 ? c.axis : c.grid; ctx.lineWidth = k === 0 ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(F.X(k), F.Y(-R)); ctx.lineTo(F.X(k), F.Y(R)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(F.X(-R), F.Y(k)); ctx.lineTo(F.X(R), F.Y(k)); ctx.stroke();
    }
    ctx.restore();
    for (let k = -R + 1; k < R; k++) {
      if (k === 0 || k % step) continue;
      const t = String(k).replace('-', '−');
      P.text(ctx, t, F.X(k), F.Y(0) + fs + 3, { color: c.fg3, align: 'center', font: mono(fs - 1) });
      P.text(ctx, t, F.X(0) - 7, F.Y(k), { color: c.fg3, align: 'right', baseline: 'middle', font: mono(fs - 1) });
    }
    if (o.axes) {
      P.text(ctx, o.axes[0], F.X(R) - 4, F.Y(0) - 8, { color: c.fg2, align: 'right', font: lab(fs) });
      P.text(ctx, o.axes[1], F.X(0) + 8, F.Y(R) + fs + 2, { color: c.fg2, font: lab(fs) });
    }
  }
  // a plane on the left (square) and a text panel on the right, or the plane on top and the panel below when narrow
  function layout(w, h, pad) {
    if (w / h >= 1.2) return { plane: [pad, pad, h - 2 * pad, h - 2 * pad], panel: [h, pad, w - h - pad, h - 2 * pad], side: true };
    const ph = Math.min(w, h * 0.74);
    return { plane: [pad, pad, w - 2 * pad, ph - 2 * pad], panel: [pad, ph, w - 2 * pad, h - ph - pad / 2], side: false };
  }
  // text lines in a panel: [[text, color, font?], ...]
  function panelText(ctx, box, lines, fs, c) {
    let y = box[1] + fs * 1.2;
    const lh = fs * 1.62;
    lines.forEach(ln => {
      if (!ln) { y += lh * 0.45; return; }
      if (y > box[1] + box[3] + fs * 0.4) return;
      P.text(ctx, ln[0], box[0], y, { color: ln[1] || c.fg, font: ln[2] || mono(fs), align: 'left' });
      y += lh;
    });
  }
  // drag handles on a canvas: keys() lists draggable names, pos(k) gives a point in data units
  function draggable(cv, env, getF, keys, pos, move, snap) {
    if (env.stage) return;
    let drag = null;
    const at = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.canvas.addEventListener('pointerdown', e => {
      const F = getF(); if (!F) return;
      const [px, py] = at(e);
      let best = null, bd = 30;
      keys().forEach(k => { const p = pos(k); const d = Math.hypot(F.X(p[0]) - px, F.Y(p[1]) - py); if (d < bd) { bd = d; best = k; } });
      if (best) { drag = best; cv.canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const F = getF(); if (!F) return;
      const [px, py] = at(e);
      let x = U.clamp(F.iX(px), -F.R, F.R), y = U.clamp(F.iY(py), -F.R, F.R);
      const sn = snap();
      if (sn) { x = Math.round(x / sn) * sn; y = Math.round(y / sn) * sn; }
      move(drag, x, y);
    });
    const end = () => { drag = null; };
    cv.canvas.addEventListener('pointerup', end);
    cv.canvas.addEventListener('pointercancel', end);
    cv.canvas.style.cursor = 'grab';
  }
  const arrowF = (ctx, F, p, q, col, w, alpha) => P.arrow(ctx, F.X(p[0]), F.Y(p[1]), F.X(q[0]), F.Y(q[1]), { color: col, width: w, alpha: alpha === undefined ? 1 : alpha });
  const dotF = (ctx, F, p, col, r, ring) => P.dot(ctx, F.X(p[0]), F.Y(p[1]), { r: r, color: col, ring: ring, ringWidth: 2 });
  const tag = (ctx, F, txt, p, col, fs, dx, dy) => P.text(ctx, txt, F.X(p[0]) + (dx === undefined ? 10 : dx), F.Y(p[1]) + (dy === undefined ? -10 : dy), { color: col, font: lab(fs) });

  // ======================================================================
  // m3Vectors
  // cfg: { mode: 'sum'|'scale'|'dot', modes: [...], a: [3, 1], b: [1, 2], k: 2 (scale factor), range: 5, snap: 1 }
  // set({ mode, a, b, k })
  // ======================================================================
  QM.sim('m3Vectors', {
    title: 'Vectors: adding, scaling, and the dot product',
    tag: 'VECTORS',
    aspect: 16 / 10,
    mount(env, cfg) {
      const A0 = (cfg.a || [3, 1]).slice(), B0 = (cfg.b || [1, 2]).slice(), K0 = cfg.k === undefined ? 2 : cfg.k;
      const st = { a: A0.slice(), b: B0.slice(), k: K0, mode: cfg.mode || 'sum', snap: cfg.snap === undefined ? 1 : cfg.snap, R: cfg.range || 5 };
      const modes = cfg.modes || ['sum', 'scale', 'dot'];
      const names = { sum: 'Sum a + b', scale: 'Scale c a', dot: 'Dot product a · b' };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.8 });
      let F = null, kSl = null, modeSeg = null;
      if (!env.stage) {
        const ctl = env.controls;
        if (modes.length > 1) modeSeg = UI.seg(ctl, { label: 'Show', options: modes.map(m => [m, names[m]]), value: st.mode, onChange: v => { st.mode = v; sync(); } });
        kSl = UI.slider(ctl, { label: 'Scale factor $c$', min: -3, max: 3, step: 0.25, value: st.k, onInput: v => { st.k = v; } });
        UI.seg(ctl, { label: 'Snap the tips to', options: [['1', 'Whole steps'], ['0.5', 'Half steps'], ['0', 'Anywhere']], value: String(st.snap), onChange: v => { st.snap = +v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.a = A0.slice(); st.b = B0.slice(); st.k = K0; kSl.set(K0, true); } });
        UI.msg(ctl, 'Drag the tips of the purple arrow $\\mathbf a$ and the teal arrow $\\mathbf b$. The gold arrow is the result, and the panel writes out the calculation.');
      }
      function sync() { if (kSl) kSl.el.hidden = st.mode !== 'scale'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'a', label: '$\\mathbf a$' }, { key: 'b', label: '$\\mathbf b$' }, { key: 'r', label: 'result' },
        { key: 'la', label: '$|\\mathbf a|$' }, { key: 'lb', label: '$|\\mathbf b|$' }, { key: 'd', label: '$\\mathbf a\\cdot\\mathbf b$' }, { key: 'th', label: 'angle between' }
      ]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\mathbf a$', color: QM.col('purple') }, { label: '$\\mathbf b$', color: QM.col('teal') }, { label: 'result', color: QM.col('gold') }]);
      draggable(cv, env, () => F, () => (st.mode === 'scale' ? ['a'] : ['b', 'a']), k => st[k], (k, x, y) => { st[k] = [x, y]; }, () => st.snap);

      function draw() {
        fit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 11 : 12.5);
        const L = layout(w, h, env.stage ? 22 : 12);
        F = sqFrame(L.plane[0], L.plane[1], L.plane[2], L.plane[3], st.R);
        gridPlane(ctx, F, c, fs, { axes: ['x₁', 'x₂'] });
        const a = st.a, b = st.b, la = len2(a), lb = len2(b), d = dot2(a, b);
        const W = env.stage ? 4 : 2.8, rr = env.stage ? 8 : 6.5;
        const th = la > 1e-9 && lb > 1e-9 ? Math.acos(U.clamp(d / (la * lb), -1, 1)) : NaN;
        let lines = [], result = '—';
        ctx.save(); ctx.beginPath(); ctx.rect(F.X(-F.R), F.Y(F.R), 2 * F.R * F.s, 2 * F.R * F.s); ctx.clip();
        if (st.mode === 'sum') {
          const s = [a[0] + b[0], a[1] + b[1]];
          arrowF(ctx, F, [0, 0], b, c.teal, W * 0.7, 0.35);
          arrowF(ctx, F, b, s, c.purple, W * 0.7, 0.25);
          arrowF(ctx, F, a, s, c.teal, W);
          arrowF(ctx, F, [0, 0], a, c.purple, W);
          arrowF(ctx, F, [0, 0], s, c.gold, W);
          dotF(ctx, F, s, c.gold, rr * 0.8, c.bg);
          tag(ctx, F, 'a + b', s, c.gold, fs + 2);
          result = pair(s);
          lines = [['a = ' + pair(a), c.purple], ['b = ' + pair(b), c.teal], null,
            ['a + b = (' + num(a[0]) + ' + ' + num(b[0]) + ', ' + num(a[1]) + ' + ' + num(b[1]) + ')', c.fg], ['      = ' + pair(s), c.gold], null,
            ['add the first components,', c.fg2, lab(fs)], ['then the second components', c.fg2, lab(fs)]];
        } else if (st.mode === 'scale') {
          const ka = [st.k * a[0], st.k * a[1]];
          if (la > 1e-9) { const u = [a[0] / la, a[1] / la], E = 3 * F.R; ctx.save(); ctx.strokeStyle = c.purple; ctx.globalAlpha = 0.3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(F.X(-E * u[0]), F.Y(-E * u[1])); ctx.lineTo(F.X(E * u[0]), F.Y(E * u[1])); ctx.stroke(); ctx.restore(); }
          arrowF(ctx, F, [0, 0], a, c.purple, W + 3);
          if (len2(ka) > 1e-6) arrowF(ctx, F, [0, 0], ka, c.gold, W * 0.75);
          dotF(ctx, F, a, c.purple, rr, c.bg);
          tag(ctx, F, 'a', a, c.purple, fs + 2, 10, 18);
          if (len2(ka) > 1e-6) tag(ctx, F, 'c a', ka, c.gold, fs + 2);
          result = pair(ka);
          lines = [['c = ' + num(st.k), c.fg], ['a = ' + pair(a), c.purple], null,
            ['c a = (' + num(st.k) + ' × ' + num(a[0]) + ', ' + num(st.k) + ' × ' + num(a[1]) + ')', c.fg], ['    = ' + pair(ka), c.gold], null,
            ['|c a| = ' + num(Math.abs(st.k)) + ' × |a| = ' + num(Math.abs(st.k) * la), c.fg2],
            [st.k < 0 ? 'c < 0: the arrow flips' : (Math.abs(st.k) > 1 ? 'the arrow stretches' : (Math.abs(st.k) < 1 ? 'the arrow shrinks' : 'no change')), c.fg2, lab(fs)]];
        } else {
          // dot product: the line of a, the angle, and the shadow of b on that line
          if (la > 1e-9) {
            const u = [a[0] / la, a[1] / la], E = 3 * F.R;
            ctx.save(); ctx.strokeStyle = c.purple; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(F.X(-E * u[0]), F.Y(-E * u[1])); ctx.lineTo(F.X(E * u[0]), F.Y(E * u[1])); ctx.stroke(); ctx.restore();
            const sh = dot2(b, u), foot = [sh * u[0], sh * u[1]];
            ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(F.X(b[0]), F.Y(b[1])); ctx.lineTo(F.X(foot[0]), F.Y(foot[1])); ctx.stroke(); ctx.restore();
            if (Math.abs(sh) > 0.05) {
              ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = 0.85; ctx.lineWidth = env.stage ? 9 : 6; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(0)); ctx.lineTo(F.X(foot[0]), F.Y(foot[1])); ctx.stroke(); ctx.restore();
            }
          }
          arrowF(ctx, F, [0, 0], a, c.purple, W);
          arrowF(ctx, F, [0, 0], b, c.teal, W);
          if (isFinite(th)) {
            const aa = Math.atan2(a[1], a[0]), ab = Math.atan2(b[1], b[0]);
            let d0 = ab - aa; while (d0 > PI) d0 -= 2 * PI; while (d0 < -PI) d0 += 2 * PI;
            const r0 = F.s * 0.8;
            ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), r0, -aa, -(aa + d0), d0 > 0); ctx.stroke(); ctx.restore();
            const mid = aa + d0 / 2;
            P.text(ctx, 'θ', F.X(0) + Math.cos(mid) * (r0 + fs), F.Y(0) - Math.sin(mid) * (r0 + fs), { color: c.fg2, font: lab(fs + 1), align: 'center', baseline: 'middle' });
            if (Math.abs(d) < 1e-9) {
              const ua = [a[0] / la, a[1] / la], ub = [b[0] / lb, b[1] / lb], q = F.s * 0.35;
              ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 1.8; ctx.beginPath();
              ctx.moveTo(F.X(0) + ua[0] * q, F.Y(0) - ua[1] * q); ctx.lineTo(F.X(0) + (ua[0] + ub[0]) * q, F.Y(0) - (ua[1] + ub[1]) * q); ctx.lineTo(F.X(0) + ub[0] * q, F.Y(0) - ub[1] * q); ctx.stroke(); ctx.restore();
            }
          }
          dotF(ctx, F, a, c.purple, rr, c.bg); dotF(ctx, F, b, c.teal, rr, c.bg);
          tag(ctx, F, 'a', a, c.purple, fs + 2); tag(ctx, F, 'b', b, c.teal, fs + 2);
          result = num(d);
          lines = [['a · b = a₁b₁ + a₂b₂', c.fg], ['      = ' + num(a[0]) + ' × ' + num(b[0]) + ' + ' + num(a[1]) + ' × ' + num(b[1]), c.fg], ['      = ' + num(d), c.gold], null,
            ['|a| |b| cos θ', c.fg], ['  = ' + num(la) + ' × ' + num(lb) + ' × cos ' + (isFinite(th) ? num(th * 180 / PI, 1) + '°' : '—'), c.fg], ['  = ' + (isFinite(th) ? num(la * lb * Math.cos(th)) : '—'), c.gold], null,
            [Math.abs(d) < 1e-9 && isFinite(th) ? 'a · b = 0: perpendicular' : (d > 0 ? 'positive: angle under 90°' : (d < 0 ? 'negative: angle over 90°' : '')), Math.abs(d) < 1e-9 ? c.gold : c.fg2, lab(fs)]];
        }
        ctx.restore();
        // drag handles
        if (st.mode === 'sum') dotF(ctx, F, b, c.teal, rr * 0.8, c.bg);
        if (st.mode !== 'scale') dotF(ctx, F, a, c.purple, rr, c.bg);
        panelText(ctx, L.panel, lines, fs, c);
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const sc = st.mode === 'scale';
        ro.set('a', pair(a)); ro.set('b', sc ? '—' : pair(b)); ro.set('r', result);
        ro.set('la', num(la, 3)); ro.set('lb', sc ? '—' : num(lb, 3)); ro.set('d', sc ? '—' : num(d, 3));
        ro.set('th', !sc && isFinite(th) ? num(th * 180 / PI, 1) + '°' : '—');
      }
      env.loop(() => { if (!env.stage) draw(); });
      return {
        frame() { draw(); },
        set(p) {
          if (p.a) st.a = p.a.slice();
          if (p.b) st.b = p.b.slice();
          if (p.k !== undefined) { st.k = p.k; if (kSl) kSl.set(p.k, true); }
          if (p.mode) { st.mode = p.mode; if (modeSeg) modeSeg.set(p.mode, true); sync(); }
        }
      };
    }
  });

  // ======================================================================
  // m3Basis
  // cfg: { kind: 'orthonormal'|'slanted', v: [3, 2], phi: 0 (degrees), f1: [1, 0], f2: [1, 1], spin: false, range: 4, snap: 0.5 }
  // set({ kind, v, phi (degrees), f1, f2, spin })
  // ======================================================================
  QM.sim('m3Basis', {
    title: 'One vector, many bases',
    tag: 'BASES AND COMPONENTS',
    aspect: 16 / 10,
    mount(env, cfg) {
      const D = PI / 180;
      const V0 = (cfg.v || [3, 2]).slice(), F10 = (cfg.f1 || [1, 0]).slice(), F20 = (cfg.f2 || [1, 1]).slice(), P0 = (cfg.phi || 0) * D;
      const st = { kind: cfg.kind || 'orthonormal', v: V0.slice(), phi: P0, f1: F10.slice(), f2: F20.slice(), spin: !!cfg.spin, R: cfg.range || 4, snap: cfg.snap === undefined ? 0.5 : cfg.snap, phi0: null };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.8 });
      let F = null, S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.kind = UI.seg(ctl, { label: 'Basis', options: [['orthonormal', 'Orthonormal'], ['slanted', 'Slanted']], value: st.kind, onChange: v => { st.kind = v; sync(); } });
        S.phi = UI.slider(ctl, { label: 'Basis angle $\\varphi$', min: -180, max: 180, step: 1, value: Math.round(st.phi / D), fmt: v => Math.round(v) + '°', onInput: v => { st.phi = v * D; st.spin = false; S.spin.set(false, true); } });
        S.spin = UI.toggle(ctl, { label: 'Turn the basis slowly', value: st.spin, onChange: v => { st.spin = v; } });
        S.snap = UI.toggle(ctl, { label: 'Snap tips to half steps', value: !!st.snap, onChange: v => { st.snap = v ? 0.5 : 0; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.v = V0.slice(); st.f1 = F10.slice(); st.f2 = F20.slice(); st.phi = P0; S.phi.set(Math.round(P0 / D), true); } });
        S.msg = UI.msg(ctl, '');
      }
      function sync() {
        if (!S.phi) return;
        S.phi.el.hidden = st.kind !== 'orthonormal'; S.spin.el.hidden = st.kind !== 'orthonormal';
        S.msg.set(st.kind === 'orthonormal' ? 'Drag the tip of the purple arrow $\\mathbf v$. Turn the basis with the slider. The sky and teal bars are the components $c_1$ and $c_2$.' : 'Drag the tips of $\\mathbf v$, $\\mathbf f_1$, and $\\mathbf f_2$. The components come from the parallelogram: lines through the tip of $\\mathbf v$ parallel to each basis vector.');
      }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'v', label: '$\\mathbf v$' }, { key: 'c1', label: '$c_1$' }, { key: 'c2', label: '$c_2$' },
        { key: 'cc', label: '$c_1^2 + c_2^2$' }, { key: 'vv', label: '$|\\mathbf v|^2$' }, { key: 'd1', label: 'v · basis 1' }, { key: 'd2', label: 'v · basis 2' }
      ]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$\\mathbf v$', color: QM.col('purple') }, { label: 'basis vector 1 and its component c₁', color: QM.col('sky') }, { label: 'basis vector 2 and its component c₂', color: QM.col('teal') }]);
      draggable(cv, env, () => F, () => (st.kind === 'slanted' ? ['f1', 'f2', 'v'] : ['v']), k => st[k], (k, x, y) => { st[k] = [x, y]; }, () => st.snap);

      function draw(dt) {
        fit(cv, env);
        if (st.spin && dt && !env.stage) { st.phi += dt * 0.35; if (st.phi > PI) st.phi -= 2 * PI; if (S.phi) S.phi.set(Math.round(st.phi / D), true); }
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 11 : 12.5);
        const L = layout(w, h, env.stage ? 22 : 12);
        F = sqFrame(L.plane[0], L.plane[1], L.plane[2], L.plane[3], st.R);
        gridPlane(ctx, F, c, fs, { axes: ['x₁', 'x₂'] });
        const v = st.v, ortho = st.kind === 'orthonormal';
        const B1 = ortho ? [Math.cos(st.phi), Math.sin(st.phi)] : st.f1, B2 = ortho ? [-Math.sin(st.phi), Math.cos(st.phi)] : st.f2;
        const det = B1[0] * B2[1] - B1[1] * B2[0];
        const ok = Math.abs(det) > 0.04 && len2(B1) > 0.05 && len2(B2) > 0.05;
        const c1 = ok ? (v[0] * B2[1] - v[1] * B2[0]) / det : NaN, c2 = ok ? (B1[0] * v[1] - B1[1] * v[0]) / det : NaN;
        const W = env.stage ? 4 : 2.8, rr = env.stage ? 8 : 6.5, E = 3 * F.R;
        ctx.save(); ctx.beginPath(); ctx.rect(F.X(-F.R), F.Y(F.R), 2 * F.R * F.s, 2 * F.R * F.s); ctx.clip();
        // the lines of the basis vectors
        [[B1, c.sky], [B2, c.teal]].forEach(([B, col]) => { const n = len2(B); if (n < 1e-6) return; const u = [B[0] / n, B[1] / n]; ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.32; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(F.X(-E * u[0]), F.Y(-E * u[1])); ctx.lineTo(F.X(E * u[0]), F.Y(E * u[1])); ctx.stroke(); ctx.restore(); });
        if (ok) {
          const p1 = [c1 * B1[0], c1 * B1[1]], p2 = [c2 * B2[0], c2 * B2[1]];
          // construction: from the tip of v back to each axis, parallel to the other basis vector
          ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(F.X(v[0]), F.Y(v[1])); ctx.lineTo(F.X(p1[0]), F.Y(p1[1])); ctx.moveTo(F.X(v[0]), F.Y(v[1])); ctx.lineTo(F.X(p2[0]), F.Y(p2[1])); ctx.stroke(); ctx.restore();
          // the component bars
          [[p1, c.sky], [p2, c.teal]].forEach(([p, col]) => { if (len2(p) < 0.03) return; ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.7; ctx.lineWidth = env.stage ? 11 : 8; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(0)); ctx.lineTo(F.X(p[0]), F.Y(p[1])); ctx.stroke(); ctx.restore(); });
          if (ortho) {
            const q = F.s * 0.22;
            [[p1, B2, B1], [p2, B1, B2]].forEach(([p, a, b]) => { if (len2(p) < 0.15 || Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.15) return; const sa = Math.sign(dot2([v[0] - p[0], v[1] - p[1]], a)) || 1, sb = Math.sign(dot2(p, b)) || 1; ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(F.X(p[0]) + a[0] * sa * q, F.Y(p[1]) - a[1] * sa * q); ctx.lineTo(F.X(p[0]) + (a[0] * sa - b[0] * sb) * q, F.Y(p[1]) - (a[1] * sa - b[1] * sb) * q); ctx.lineTo(F.X(p[0]) - b[0] * sb * q, F.Y(p[1]) + b[1] * sb * q); ctx.stroke(); ctx.restore(); });
          }
        }
        arrowF(ctx, F, [0, 0], B1, c.sky, W); arrowF(ctx, F, [0, 0], B2, c.teal, W);
        arrowF(ctx, F, [0, 0], v, c.purple, W);
        ctx.restore();
        const n1 = ortho ? 'u₁' : 'f₁', n2 = ortho ? 'u₂' : 'f₂';
        // basis labels beside their arrows, on the side away from v, so they never sit on a component bar
        const lp = B => { const n = len2(B) || 1, u = [B[0] / n, B[1] / n]; let q = [-u[1], u[0]]; if (dot2(q, v) > 0) q = [u[1], -u[0]]; const off = fs * 1.2; return [F.X(B[0] * 0.7) + q[0] * off, F.Y(B[1] * 0.7) - q[1] * off]; };
        const t1 = lp(B1), t2 = lp(B2);
        P.text(ctx, n1, t1[0], t1[1], { color: c.sky, font: lab(fs + 2), align: 'center', baseline: 'middle' });
        P.text(ctx, n2, t2[0], t2[1], { color: c.teal, font: lab(fs + 2), align: 'center', baseline: 'middle' });
        if (!ortho) { dotF(ctx, F, B1, c.sky, rr * 0.8, c.bg); dotF(ctx, F, B2, c.teal, rr * 0.8, c.bg); }
        dotF(ctx, F, v, c.purple, rr, c.bg);
        tag(ctx, F, 'v', v, c.purple, fs + 2);
        const vv = dot2(v, v), d1 = dot2(B1, v), d2 = dot2(B2, v);
        let lines;
        if (ortho) {
          lines = [['basis turned by ' + num(((st.phi / D) % 360 + 540) % 360 - 180, 0) + '°', c.fg2, lab(fs)], [n1 + ' = ' + pair(B1), c.sky], [n2 + ' = ' + pair(B2), c.teal], null,
            ['c₁ = u₁ · v = ' + num(c1), c.sky], ['c₂ = u₂ · v = ' + num(c2), c.teal], null,
            ['c₁² + c₂² = ' + num(c1 * c1 + c2 * c2), c.gold], ['|v|²      = ' + num(vv), c.gold]];
        } else if (!ok) {
          lines = [[n1 + ' = ' + pair(B1), c.sky], [n2 + ' = ' + pair(B2), c.teal], null, ['f₁ and f₂ lie on one line:', c.coral, lab(fs)], ['not a basis. Most vectors', c.coral, lab(fs)], ['cannot be built from them.', c.coral, lab(fs)]];
        } else {
          lines = [[n1 + ' = ' + pair(B1), c.sky], [n2 + ' = ' + pair(B2), c.teal], null,
            ['v = c₁ f₁ + c₂ f₂ with', c.fg2, lab(fs)], ['c₁ = ' + num(c1) + ',  c₂ = ' + num(c2), c.fg], null,
            ['f₁ · v = ' + num(d1) + (Math.abs(d1 - c1) > 0.005 ? '  (not c₁)' : ''), c.fg2], ['f₂ · v = ' + num(d2) + (Math.abs(d2 - c2) > 0.005 ? '  (not c₂)' : ''), c.fg2], null,
            ['c₁² + c₂² = ' + num(c1 * c1 + c2 * c2), c.gold], ['|v|²      = ' + num(vv), c.gold]];
        }
        panelText(ctx, L.panel, lines, fs, c);
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('v', pair(v)); ro.set('c1', ok ? num(c1, 3) : '—'); ro.set('c2', ok ? num(c2, 3) : '—');
        ro.set('cc', ok ? num(c1 * c1 + c2 * c2, 3) : '—'); ro.set('vv', num(vv, 3)); ro.set('d1', num(d1, 3)); ro.set('d2', num(d2, 3));
      }
      env.loop(dt => { if (!env.stage) draw(dt); });
      return {
        frame(s) { if (st.spin) { if (st.phi0 === null) st.phi0 = st.phi; st.phi = st.phi0 + 0.35 * s.T; } draw(0); },
        set(p) {
          if (p.kind) { st.kind = p.kind; if (S.kind) S.kind.set(p.kind, true); sync(); }
          if (p.v) st.v = p.v.slice();
          if (p.f1) st.f1 = p.f1.slice();
          if (p.f2) st.f2 = p.f2.slice();
          if (p.phi !== undefined) { st.phi = p.phi * D; st.phi0 = null; if (S.phi) S.phi.set(Math.round(p.phi), true); }
          if (p.spin !== undefined) { st.spin = p.spin; st.phi0 = null; if (S.spin) S.spin.set(p.spin, true); }
        }
      };
    }
  });

  // ======================================================================
  // m3Inner
  // cfg: { u: [[1, 0], [0, 1]], v: [[2, 0], [1, 1]] (components as [re, im]), conj: true, order: 'uv', range: 2.5, snap: 0.5 }
  // set({ u, v, conj, order })
  // ======================================================================
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cconj = a => [a[0], -a[1]];
  const cabs2 = a => a[0] * a[0] + a[1] * a[1];
  // "1 + 2i", "−i", "0.5 − 0.25i"
  function cfmt(z, d) {
    const k = Math.pow(10, d === undefined ? 2 : d);
    let re = Math.round(z[0] * k) / k, im = Math.round(z[1] * k) / k;
    if (Object.is(re, -0)) re = 0;
    if (Object.is(im, -0)) im = 0;
    if (im === 0) return num(re, d);
    const ib = (Math.abs(im) === 1 ? '' : num(Math.abs(im), d)) + 'i';
    if (re === 0) return (im < 0 ? '−' : '') + ib;
    return num(re, d) + (im < 0 ? ' − ' : ' + ') + ib;
  }
  const par = s => (/[ +]/.test(s.replace(/^−/, '')) ? '(' + s + ')' : s);

  QM.sim('m3Inner', {
    title: 'The inner product of complex vectors',
    tag: 'COMPLEX VECTORS',
    aspect: 16 / 10,
    mount(env, cfg) {
      const U0 = (cfg.u || [[1, 0], [0, 1]]).map(z => z.slice()), V0 = (cfg.v || [[2, 0], [1, 1]]).map(z => z.slice());
      const st = { u: U0.map(z => z.slice()), v: V0.map(z => z.slice()), conj: cfg.conj !== false, order: cfg.order || 'uv', R: cfg.range || 2.5, snap: cfg.snap === undefined ? 0.5 : cfg.snap, Rr: null };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.62 });
      const S = {};
      if (!env.stage) {
        const ctl = env.controls;
        S.conj = UI.toggle(ctl, { label: 'Conjugate the first vector', value: st.conj, onChange: v => { st.conj = v; } });
        S.order = UI.seg(ctl, { label: 'Order', options: [['uv', '⟨u|v⟩: u first'], ['vu', '⟨v|u⟩: v first']], value: st.order, onChange: v => { st.order = v; } });
        S.snap = UI.toggle(ctl, { label: 'Snap tips to half steps', value: !!st.snap, onChange: v => { st.snap = v ? 0.5 : 0; } });
        const row = UI.row(ctl);
        const norm = k => { const n = Math.sqrt(cabs2(st[k][0]) + cabs2(st[k][1])); if (n > 1e-9) st[k] = st[k].map(z => [z[0] / n, z[1] / n]); };
        UI.button(row, { label: 'Normalize u', onClick: () => norm('u') });
        UI.button(row, { label: 'Normalize v', onClick: () => norm('v') });
        const row2 = UI.row(ctl);
        UI.button(row2, { label: 'Set v = u', onClick: () => { st.v = st.u.map(z => z.slice()); } });
        UI.button(row2, { label: 'Reset', icon: 'reset', onClick: () => { st.u = U0.map(z => z.slice()); st.v = V0.map(z => z.slice()); } });
        UI.msg(ctl, 'Drag the tip of each arrow in the four small planes: each one is a component, a complex number. The large plane adds the products of matching components, tip to tail.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'uv', label: '$\\langle u|v\\rangle$' }, { key: 'vu', label: '$\\langle v|u\\rangle$' }, { key: 'uu', label: '$\\langle u|u\\rangle$' }, { key: 'vv', label: '$\\langle v|v\\rangle$' }, { key: 'nv', label: 'without the conjugate' }
      ]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'components of u', color: QM.col('purple') }, { label: 'components of v', color: QM.col('teal') }, { label: 'first product', color: QM.col('sky') }, { label: 'second product', color: QM.col('coral') }, { label: 'sum', color: QM.col('gold') }]);
      let cells = [], RF = null;
      // dragging a component inside its own small plane
      if (!env.stage) {
        let drag = null;
        const at = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        cv.canvas.addEventListener('pointerdown', e => {
          const [px, py] = at(e);
          let best = null, bd = 30;
          cells.forEach(cl => { const z = st[cl.vec][cl.k]; const d = Math.hypot(cl.F.X(z[0]) - px, cl.F.Y(z[1]) - py); if (d < bd) { bd = d; best = cl; } });
          if (best) { drag = best; cv.canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
        });
        cv.canvas.addEventListener('pointermove', e => {
          if (!drag) return;
          const [px, py] = at(e), F = drag.F;
          let x = U.clamp(F.iX(px), -F.R, F.R), y = U.clamp(F.iY(py), -F.R, F.R);
          if (st.snap) { x = Math.round(x / st.snap) * st.snap; y = Math.round(y / st.snap) * st.snap; }
          st[drag.vec][drag.k] = [x, y];
        });
        const end = () => { drag = null; };
        cv.canvas.addEventListener('pointerup', end); cv.canvas.addEventListener('pointercancel', end);
        cv.canvas.style.cursor = 'grab';
      }
      function smallPlane(ctx, F, c, fs, z, col, label) {
        const R = F.R;
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.strokeRect(F.X(-R), F.Y(R), 2 * R * F.s, 2 * R * F.s);
        ctx.strokeStyle = c.axis; ctx.beginPath(); ctx.moveTo(F.X(-R), F.Y(0)); ctx.lineTo(F.X(R), F.Y(0)); ctx.moveTo(F.X(0), F.Y(-R)); ctx.lineTo(F.X(0), F.Y(R)); ctx.stroke();
        ctx.strokeStyle = c.fg3; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), F.s, 0, 2 * PI); ctx.stroke(); ctx.restore();
        P.text(ctx, label, F.X(-R) + 6, F.Y(R) + fs + 3, { color: col, font: lab(fs) });
        if (cabs2(z) > 1e-6) arrowF(ctx, F, [0, 0], z, col, env.stage ? 3.5 : 2.5);
        dotF(ctx, F, z, col, env.stage ? 7 : 5.5, c.bg);
      }
      function draw(dt) {
        fit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 17 : (w < 520 ? 10.5 : 12);
        const pad = env.stage ? 20 : 10, side = w / h >= 1.2;
        // the four small planes
        const gw = side ? Math.min(w * 0.46, h) : w, gh = side ? h : Math.min(w, h * 0.5);
        const cs = Math.min((gw - 3 * pad) / 2, (gh - 3 * pad) / 2);
        cells = [];
        [['u', 0], ['u', 1], ['v', 0], ['v', 1]].forEach(([vec, k], i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const x0 = pad + col * (cs + pad), y0 = pad + row * (cs + pad);
          const F = sqFrame(x0, y0, cs, cs, st.R);
          cells.push({ vec: vec, k: k, F: F });
          const z = st[vec][k];
          smallPlane(ctx, F, c, fs, z, vec === 'u' ? c.purple : c.teal, vec + (k ? '₂' : '₁') + ' = ' + cfmt(z));
        });
        // the inner product
        const A = st.order === 'uv' ? st.u : st.v, B = st.order === 'uv' ? st.v : st.u;
        const fa = st.order === 'uv' ? 'u' : 'v', fb = st.order === 'uv' ? 'v' : 'u';
        const t = A.map((a, k) => cmul(st.conj ? cconj(a) : a, B[k]));
        const t1 = t[0], sum = [t[0][0] + t[1][0], t[0][1] + t[1][1]];
        const rx = side ? gw + pad : pad, rw = side ? w - gw - 2 * pad : w - 2 * pad;
        const ry = side ? pad : gh + pad, rh = side ? h - 2 * pad : h - gh - 2 * pad;
        const lh = fs * 1.6, textH = lh * 5.2;
        const ext = Math.max(1.5, Math.abs(t1[0]), Math.abs(t1[1]), Math.abs(sum[0]), Math.abs(sum[1])) * 1.18;
        st.Rr = (st.Rr === null || env.stage) ? ext : st.Rr + (ext - st.Rr) * Math.min(1, (dt || 0.016) * 5);
        const ps = Math.min(rw, rh - textH);
        RF = sqFrame(rx + (rw - ps) / 2, ry + textH, ps, ps, st.Rr);
        const R2 = st.Rr;
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.strokeRect(RF.X(-R2), RF.Y(R2), 2 * R2 * RF.s, 2 * R2 * RF.s);
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(RF.X(-R2), RF.Y(0)); ctx.lineTo(RF.X(R2), RF.Y(0)); ctx.moveTo(RF.X(0), RF.Y(-R2)); ctx.lineTo(RF.X(0), RF.Y(R2)); ctx.stroke(); ctx.restore();
        P.text(ctx, 'real', RF.X(R2) - 4, RF.Y(0) - 7, { color: c.fg3, font: lab(fs - 1), align: 'right' });
        P.text(ctx, 'imaginary', RF.X(0) + 6, RF.Y(R2) + fs + 2, { color: c.fg3, font: lab(fs - 1) });
        const W = env.stage ? 4 : 3;
        if (cabs2(t1) > 1e-6) arrowF(ctx, RF, [0, 0], t1, c.sky, W);
        if (cabs2(t[1]) > 1e-6) arrowF(ctx, RF, t1, sum, c.coral, W);
        if (cabs2(sum) > 1e-6) arrowF(ctx, RF, [0, 0], sum, c.gold, W + 0.5);
        else P.dot(ctx, RF.X(0), RF.Y(0), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg });
        // the formula above the plane
        const star = st.conj ? '*' : '';
        const name = st.conj ? '⟨' + fa + '|' + fb + '⟩' : fa + '₁' + fb + '₁ + ' + fa + '₂' + fb + '₂';
        const fac = (a, k) => '(' + cfmt(st.conj ? cconj(a) : a) + ')(' + cfmt(B[k]) + ')';
        const real = Math.abs(sum[1]) < 5e-3;
        const same = st.u.every((z, k) => Math.abs(z[0] - st.v[k][0]) < 1e-9 && Math.abs(z[1] - st.v[k][1]) < 1e-9);
        const lines = [
          [(st.conj ? name + ' = ' + fa + '₁' + star + fb + '₁ + ' + fa + '₂' + star + fb + '₂' : name + '   (no conjugate)'), st.conj ? c.fg : c.coral],
          ['   = ' + fac(A[0], 0) + ' + ' + fac(A[1], 1), c.fg],
          ['   = ' + par(cfmt(t[0])) + ' + ' + par(cfmt(t[1])), c.fg],
          ['   = ' + cfmt(sum), c.gold],
          [same && st.conj ? 'v = u: a squared length, real and never negative' : (real ? 'a real number' : 'not a real number'), c.fg2, lab(fs)]
        ];
        let y = ry + fs * 1.1;
        lines.forEach(ln => { P.text(ctx, ln[0], rx, y, { color: ln[1], font: ln[2] || mono(fs) }); y += lh; });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const ip = (X, Y) => X.reduce((s, a, k) => { const p = cmul(cconj(a), Y[k]); return [s[0] + p[0], s[1] + p[1]]; }, [0, 0]);
        const nv = st.u.reduce((s, a, k) => { const p = cmul(a, st.v[k]); return [s[0] + p[0], s[1] + p[1]]; }, [0, 0]);
        ro.set('uv', cfmt(ip(st.u, st.v), 3)); ro.set('vu', cfmt(ip(st.v, st.u), 3)); ro.set('uu', cfmt(ip(st.u, st.u), 3)); ro.set('vv', cfmt(ip(st.v, st.v), 3)); ro.set('nv', cfmt(nv, 3));
      }
      env.loop(dt => { if (!env.stage) draw(dt); });
      return {
        frame() { draw(0); },
        set(p) {
          if (p.u) st.u = p.u.map(z => z.slice());
          if (p.v) st.v = p.v.map(z => z.slice());
          if (p.conj !== undefined) { st.conj = p.conj; if (S.conj) S.conj.set(p.conj, true); }
          if (p.order) { st.order = p.order; if (S.order) S.order.set(p.order, true); }
        }
      };
    }
  });

  // ======================================================================
  // m3Map
  // cfg: { mode: 'single'|'compose', preset: 'shear', A: [[a, b], [c, d]] (overrides preset), presetB: 'rot', range: 3, grid: true }
  // set({ mode, preset, A, presetB, play })
  // ======================================================================
  const MAPS = {
    stretch: { label: 'Stretch', M: [[2, 0], [0, 0.5]] },
    rot: { label: 'Rotate 90°', M: [[0, -1], [1, 0]] },
    reflect: { label: 'Reflect', M: [[1, 0], [0, -1]] },
    shear: { label: 'Shear', M: [[1, 1], [0, 1]] },
    half: { label: 'Half turn', M: [[-1, 0], [0, -1]] },
    squash: { label: 'Squash (det 0)', M: [[1, 0.5], [2, 1]] },
    general: { label: 'General', M: [[1.5, 0.5], [-0.5, 1]] }
  };
  const mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  const app = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
  // from the identity (t = 0) to M (t = 1): rotations turn through their angle, everything else slides entry by entry
  function morphM(M, t) {
    const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    const rot = Math.abs(a * a + c * c - 1) < 1e-9 && Math.abs(b * b + d * d - 1) < 1e-9 && Math.abs(a * b + c * d) < 1e-9 && a * d - b * c > 0;
    if (rot) { const th = Math.atan2(c, a) * t; return [[Math.cos(th), -Math.sin(th)], [Math.sin(th), Math.cos(th)]]; }
    return [[1 + (a - 1) * t, b * t], [c * t, 1 + (d - 1) * t]];
  }
  const LETTER = [[[0.25, 0.25], [0.25, 1.55]], [[0.25, 1.55], [1.05, 1.55]], [[0.25, 0.95], [0.8, 0.95]]];
  // one plane, with the images of the grid, the unit square, a letter F, and the two columns under M
  function mappedPlane(ctx, F, c, fs, M, o) {
    o = o || {};
    const R = F.R, X = p => F.X(p[0]), Y = p => F.Y(p[1]);
    ctx.save(); ctx.beginPath(); ctx.rect(F.X(-R), F.Y(R), 2 * R * F.s, 2 * R * F.s); ctx.clip();
    // original grid, faint
    ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
    for (let k = -R; k <= R; k++) { ctx.beginPath(); ctx.moveTo(F.X(k), F.Y(-R)); ctx.lineTo(F.X(k), F.Y(R)); ctx.moveTo(F.X(-R), F.Y(k)); ctx.lineTo(F.X(R), F.Y(k)); ctx.stroke(); }
    ctx.strokeStyle = c.axis; ctx.beginPath(); ctx.moveTo(F.X(-R), F.Y(0)); ctx.lineTo(F.X(R), F.Y(0)); ctx.moveTo(F.X(0), F.Y(-R)); ctx.lineTo(F.X(0), F.Y(R)); ctx.stroke();
    // the image of the grid
    if (o.grid !== false) {
      const E = 3 * R;
      ctx.strokeStyle = c.purple; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.2;
      for (let k = -R; k <= R; k++) {
        let p = app(M, [-E, k]), q = app(M, [E, k]); ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(q), Y(q)); ctx.stroke();
        p = app(M, [k, -E]); q = app(M, [k, E]); ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(q), Y(q)); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // the image of the unit square
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => app(M, p));
    ctx.beginPath(); sq.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p)))); ctx.closePath();
    ctx.fillStyle = c.purple; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = c.purple; ctx.lineWidth = 1.8; ctx.stroke(); ctx.globalAlpha = 1;
    // the letter: a faint copy where it started, then its image
    const letter = (N, col, w, alpha) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.globalAlpha = alpha; ctx.beginPath(); LETTER.forEach(([p, q]) => { const a = app(N, p), b = app(N, q); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); }); ctx.stroke(); ctx.restore(); };
    if (o.ghost !== false) letter([[1, 0], [0, 1]], c.gold, env0(o) ? 5 : 3.5, 0.22);
    (o.middle || []).forEach(N => letter(N, c.gold, env0(o) ? 5 : 3.5, 0.45));
    letter(M, c.gold, env0(o) ? 6 : 4, 1);
    ctx.restore();
    const W = env0(o) ? 4 : 2.8;
    const e1 = app(M, [1, 0]), e2 = app(M, [0, 1]);
    if (Math.hypot(e1[0], e1[1]) > 0.02) arrowF(ctx, F, [0, 0], e1, c.sky, W);
    if (Math.hypot(e2[0], e2[1]) > 0.02) arrowF(ctx, F, [0, 0], e2, c.teal, W);
  }
  const env0 = o => !!o.stage;
  // a 2 × 2 matrix as two lines of monospaced text, and as a one-line readout
  const mtxt = (M, d) => { const f = v => num(v, d === undefined ? 2 : d).padStart(5); return ['[' + f(M[0][0]) + ' ' + f(M[0][1]) + ' ]', '[' + f(M[1][0]) + ' ' + f(M[1][1]) + ' ]']; };
  const mrow = M => '[' + num(M[0][0]) + ' ' + num(M[0][1]) + '; ' + num(M[1][0]) + ' ' + num(M[1][1]) + ']';

  QM.sim('m3Map', {
    title: 'A matrix moves the whole plane',
    tag: 'MATRICES AS MAPS',
    aspect: 16 / 10,
    mount(env, cfg) {
      const D = 1.8; // seconds for one map to play
      const st = { mode: cfg.mode || 'single', preset: cfg.A ? 'custom' : (cfg.preset || 'shear'), A: (cfg.A || (MAPS[cfg.preset] || MAPS.shear).M).map(r => r.slice()), pB: cfg.presetB || 'rot', R: cfg.range || 3, grid: cfg.grid !== false, t: cfg.mode === 'compose' ? 2 : 1, playing: false };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.85 });
      const S = {};
      const opts = Object.keys(MAPS).map(k => [k, MAPS[k].label]);
      function play() { st.t = 0; st.playing = true; }
      if (!env.stage) {
        const ctl = env.controls;
        S.mode = UI.seg(ctl, { label: 'Show', options: [['single', 'One map'], ['compose', 'Two maps, both orders']], value: st.mode, onChange: v => { st.mode = v; sync(); play(); } });
        S.pre = UI.select(ctl, { label: 'Matrix $A$', options: opts.concat([['custom', 'Custom (sliders)']]), value: st.preset, onChange: v => { if (v === 'custom') return; st.preset = v; st.A = MAPS[v].M.map(r => r.slice()); syncSliders(); play(); } });
        S.preB = UI.select(ctl, { label: 'Matrix $B$', options: opts, value: st.pB, onChange: v => { st.pB = v; play(); } });
        S.sl = [[0, 0, '$A_{11}$'], [0, 1, '$A_{12}$'], [1, 0, '$A_{21}$'], [1, 1, '$A_{22}$']].map(([i, j, lb]) => UI.slider(ctl, { label: 'Entry ' + lb, min: -2, max: 2, step: 0.1, value: st.A[i][j], onInput: v => { st.A[i][j] = v; st.preset = 'custom'; S.pre.input.value = 'custom'; st.playing = false; st.t = 1; } }));
        S.grid = UI.toggle(ctl, { label: 'Show the image of the grid', value: st.grid, onChange: v => { st.grid = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Play the map', kind: 'primary', onClick: play });
        S.msg = UI.msg(ctl, '');
      }
      function syncSliders() { if (S.sl) [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, j], k) => S.sl[k].set(st.A[i][j], true)); }
      function sync() {
        if (!S.pre) return;
        const comp = st.mode === 'compose';
        S.preB.el.hidden = !comp; S.sl.forEach(s => { s.el.hidden = comp; });
        S.msg.set(comp ? 'Left: $B$ acts first, then $A$, which is the product $AB$. Right: $A$ first, then $B$, which is $BA$. Faint letters show where the letter started and where the first map left it.' : 'The sky and teal arrows are where $\\mathbf e_1$ and $\\mathbf e_2$ land: the columns of $A$. The purple square is the image of the unit square, and its area is $|\\det A|$.');
      }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'det', label: '$\\det A = ad - bc$' }, { key: 'c1', label: '$A\\mathbf e_1$' }, { key: 'c2', label: '$A\\mathbf e_2$' }, { key: 'ab', label: '$AB$' }, { key: 'ba', label: '$BA$' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'image of e₁ (first column)', color: QM.col('sky') }, { label: 'image of e₂ (second column)', color: QM.col('teal') }, { label: 'image of the unit square', color: QM.col('purple') }, { label: 'the letter', color: QM.col('gold') }]);
      function draw(dt, T) {
        fit(cv, env);
        if (st.playing) { st.t += (dt || 0) / D; const lim = st.mode === 'compose' ? 2 : 1; if (st.t >= lim) { st.t = lim; st.playing = false; } }
        if (env.stage && T !== undefined) st.t = Math.min(st.mode === 'compose' ? 2 : 1, Math.max(0, (T - 0.6) / D));
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : (w < 520 ? 11 : 12.5), pad = env.stage ? 20 : 12;
        const A = st.A, B = (MAPS[st.pB] || MAPS.rot).M;
        const o = { stage: env.stage, grid: st.grid };
        let lines = [];
        if (st.mode === 'single') {
          const L = layout(w, h, pad);
          const F = sqFrame(L.plane[0], L.plane[1], L.plane[2], L.plane[3], st.R);
          const t = st.mode === 'single' ? Math.min(1, st.t) : 1;
          mappedPlane(ctx, F, c, fs, morphM(A, U.easeInOut(t)), o);
          const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
          const m = mtxt(A);
          lines = [['A = ' + m[0], c.fg], ['    ' + m[1], c.fg], null,
            ['A e₁ = ' + pair(app(A, [1, 0])) + '  column 1', c.sky], ['A e₂ = ' + pair(app(A, [0, 1])) + '  column 2', c.teal], null,
            ['det A = ad − bc = ' + num(det), c.gold],
            [Math.abs(det) < 1e-9 ? 'det A = 0: the plane is flattened,' : (det < 0 ? 'negative: the map flips the plane over' : 'every area is multiplied by ' + num(det)), c.fg2, lab(fs)],
            [Math.abs(det) < 1e-9 ? 'so no matrix can undo this map' : '', c.fg2, lab(fs)]];
          panelText(ctx, L.panel, lines, fs, c);
          ro.set('ab', '—'); ro.set('ba', '—');
        } else {
          const side = w / h >= 1.2, textH = fs * 1.6 * 4.2;
          const ps = side ? Math.min((w - 3 * pad) / 2, h - textH - 2 * pad) : Math.min(w - 2 * pad, (h - 2 * textH - 3 * pad) / 2);
          const AB = mat2(A, B), BA = mat2(B, A);
          [['B first, then A', B, A, AB, 'AB'], ['A first, then B', A, B, BA, 'BA']].forEach(([title, first, second, prod, nm], i) => {
            const x0 = side ? pad + i * (ps + pad) + (w - 2 * ps - 3 * pad) / 2 : pad + (w - 2 * pad - ps) / 2;
            const y0 = side ? pad : pad + i * (ps + textH + pad);
            const F = sqFrame(x0, y0, ps, ps, st.R);
            const t = st.t;
            const M1 = morphM(first, U.easeInOut(Math.min(1, t)));
            const M = t <= 1 ? M1 : mat2(morphM(second, U.easeInOut(t - 1)), first);
            mappedPlane(ctx, F, c, fs, M, Object.assign({ middle: t > 1 ? [first] : [] }, o));
            const m = mtxt(prod);
            let y = y0 + ps + fs * 1.4;
            [[title + ': ' + nm, c.fg, lab(fs)], [nm + ' = ' + m[0], c.gold], ['     ' + m[1], c.gold]].forEach(ln => { P.text(ctx, ln[0], x0, y, { color: ln[1], font: ln[2] || mono(fs) }); y += fs * 1.55; });
            if (i === 1) {
              const same = [0, 1].every(r => [0, 1].every(q => Math.abs(AB[r][q] - BA[r][q]) < 1e-9));
              P.text(ctx, same ? 'AB = BA: these two commute' : 'AB ≠ BA: the order matters', x0, y + fs * 0.2, { color: same ? c.good : c.coral, font: lab(fs + 1) });
            }
          });
          ro.set('ab', mrow(AB)); ro.set('ba', mrow(BA));
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('det', num(A[0][0] * A[1][1] - A[0][1] * A[1][0], 3)); ro.set('c1', pair(app(A, [1, 0]))); ro.set('c2', pair(app(A, [0, 1])));
      }
      env.loop(dt => { if (!env.stage) draw(dt); });
      return {
        frame(s) { draw(0, s.T); },
        set(p) {
          if (p.mode) { st.mode = p.mode; if (S.mode) S.mode.set(p.mode, true); sync(); }
          if (p.preset && MAPS[p.preset]) { st.preset = p.preset; st.A = MAPS[p.preset].M.map(r => r.slice()); syncSliders(); }
          if (p.A) { st.A = p.A.map(r => r.slice()); st.preset = 'custom'; syncSliders(); }
          if (p.presetB) st.pB = p.presetB;
          if (p.play) play();
        }
      };
    }
  });
})();
