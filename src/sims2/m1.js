/* Part I, unit M1 (complex numbers) simulations. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;

  // "3 + 2i", "−2 + 3i", "4", "−i", "2.5 − 0.5i"
  const num = v => { const r = Math.round(v * 100) / 100; return (Object.is(r, -0) ? 0 : r).toString(); };
  const fmtC = (a, b) => {
    const A = Math.round(a * 100) / 100, B = Math.round(b * 100) / 100;
    if (B === 0) return num(A);
    const bi = (Math.abs(B) === 1 ? '' : num(Math.abs(B))) + 'i';
    if (A === 0) return (B < 0 ? '−' : '') + bi;
    return num(A).replace('-', '−') + (B < 0 ? ' − ' : ' + ') + bi;
  };
  QM.fmtComplex = fmtC;

  // complexPlane: drag z and w; show the sum, the product, z times i, the conjugate, or the quotient.
  // cfg: { z: [a, b], w: [c, d], mode: 'point'|'sum'|'product'|'timesi'|'conj'|'quotient', modes: [...], range: 6, snap: true, polar: false,
  //        more: false }   more: also read out |w|, angle of w, |result|, angle of result, and (with polar) draw their angle arcs
  // 'quotient' is offered only when listed in cfg.modes; with more unset, the original readouts and drawing are unchanged.
  // set({ z, w, mode, polar })
  QM.sim('complexPlane', {
    title: 'The complex plane',
    tag: 'COMPLEX NUMBERS',
    aspect: 4 / 3,
    mount(env, cfg) {
      const st = {
        z: (cfg.z || [3, 2]).slice(), w: (cfg.w || [1, -2]).slice(),
        mode: cfg.mode || 'sum', snap: cfg.snap !== false, polar: !!cfg.polar, range: cfg.range || 6,
        spins: 0, drag: null, T: 0
      };
      const modes = cfg.modes || ['point', 'sum', 'product', 'timesi', 'conj'];
      const labels = { point: 'Just plot', sum: 'Sum z + w', product: 'Product z w', timesi: 'z times i', conj: 'Conjugate', quotient: 'Quotient z / w' };
      const usesW = m => m === 'sum' || m === 'product' || m === 'quotient';
      const cv = env.canvas({ aspect: cfg.aspect || 4 / 3, narrowAspect: 1 });
      const ctl = env.controls;
      let wCtl = null;
      if (!env.stage) {
        if (modes.length > 1) UI.seg(ctl, { label: 'Show', options: modes.map(m => [m, labels[m]]), value: st.mode, onChange: v => { st.mode = v; st.spins = 0; } });
        UI.toggle(ctl, { label: 'Snap to half steps', value: st.snap, onChange: v => { st.snap = v; } });
        UI.toggle(ctl, { label: 'Show length and angle', value: st.polar, onChange: v => { st.polar = v; } });
        const row = UI.row(ctl);
        wCtl = UI.button(row, { label: 'Multiply by i again', onClick: () => { st.spins = (st.spins + 1) % 4; } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.z = (cfg.z || [3, 2]).slice(); st.w = (cfg.w || [1, -2]).slice(); st.spins = 0; } });
        UI.msg(ctl, 'Drag the purple point **z** and the teal point **w**. The gold arrow is the result.');
      }
      const roItems = [{ key: 'z', label: 'z' }, { key: 'w', label: 'w' }, { key: 'r', label: 'result' }, { key: 'mod', label: '$|z|$' }, { key: 'arg', label: 'angle of z' }];
      if (cfg.more) roItems.push({ key: 'wmod', label: '$|w|$' }, { key: 'warg', label: 'angle of w' }, { key: 'rmod', label: '$|\\text{result}|$' }, { key: 'rarg', label: 'angle of result' });
      const ro = UI.readouts(env.readoutsEl, roItems);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'z', color: QM.col('purple') }, { label: 'w', color: QM.col('teal') }, { label: 'result', color: QM.col('gold') }]);

      const result = () => {
        const [a, b] = st.z, [c, d] = st.w;
        if (st.mode === 'sum') return [a + c, b + d];
        if (st.mode === 'product') return [a * c - b * d, a * d + b * c];
        if (st.mode === 'conj') return [a, -b];
        if (st.mode === 'timesi') { let r = [a, b]; for (let k = 0; k <= st.spins; k++) r = [-r[1], r[0]]; return r; }
        if (st.mode === 'quotient') { const den = c * c + d * d; return den < 1e-12 ? null : [(a * c + b * d) / den, (b * c - a * d) / den]; }
        return null;
      };
      let F = null;
      const frame = () => {
        const w = cv.w, h = cv.h, R = st.range, pad = env.stage ? 30 : 16;
        const s = Math.min((w - 2 * pad) / (2 * R), (h - 2 * pad) / (2 * R));
        const cx = w / 2, cy = h / 2;
        return { X: x => cx + x * s, Y: y => cy - y * s, iX: px => (px - cx) / s, iY: py => (cy - py) / s, s: s, R: R };
      };
      const toCanvas = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.canvas.addEventListener('pointerdown', e => {
        if (!F) return;
        const [px, py] = toCanvas(e);
        const dz = Math.hypot(F.X(st.z[0]) - px, F.Y(st.z[1]) - py), dw = Math.hypot(F.X(st.w[0]) - px, F.Y(st.w[1]) - py);
        const useW = usesW(st.mode);
        st.drag = dz < 26 && (!useW || dz <= dw) ? 'z' : (useW && dw < 26 ? 'w' : null);
        if (st.drag) { cv.canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
      });
      cv.canvas.addEventListener('pointermove', e => {
        if (!st.drag || !F) return;
        const [px, py] = toCanvas(e);
        let x = U.clamp(F.iX(px), -F.R, F.R), y = U.clamp(F.iY(py), -F.R, F.R);
        if (st.snap) { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; }
        st[st.drag] = [x, y]; st.spins = 0;
      });
      cv.canvas.addEventListener('pointerup', () => { st.drag = null; });
      cv.canvas.style.cursor = 'grab';

      env.loop(dt => { if (!env.stage) st.T += dt; draw(); });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, fs = env.stage ? 18 : 12;
        F = frame();
        const R = st.range;
        // grid: faint unit lines, stronger axes
        ctx.save();
        for (let k = -R; k <= R; k++) {
          ctx.strokeStyle = k === 0 ? c.axis : c.grid; ctx.lineWidth = k === 0 ? 1.5 : 1;
          ctx.beginPath(); ctx.moveTo(F.X(k), F.Y(-R)); ctx.lineTo(F.X(k), F.Y(R)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(F.X(-R), F.Y(k)); ctx.lineTo(F.X(R), F.Y(k)); ctx.stroke();
        }
        ctx.restore();
        for (let k = -R + 1; k < R; k++) {
          if (k === 0 || (R > 6 && k % 2)) continue;
          P.text(ctx, String(k).replace('-', '−'), F.X(k), F.Y(0) + fs + 4, { size: fs - 1, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 1) });
          P.text(ctx, (k === 1 ? '' : k === -1 ? '−' : String(k).replace('-', '−')) + 'i', F.X(0) - 8, F.Y(k), { size: fs - 1, color: c.fg3, align: 'right', baseline: 'middle', font: P.fonts.mono(fs - 1) });
        }
        P.text(ctx, 'real', F.X(R) - 4, F.Y(0) - 8, { size: fs, color: c.fg2, align: 'right', font: P.fonts.label(fs) });
        P.text(ctx, 'imaginary', F.X(0) + 8, F.Y(R) + fs + 2, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        const arrow = (a, b, x0, y0, col, wdt, alpha) => P.arrow(ctx, F.X(x0), F.Y(y0), F.X(a), F.Y(b), { color: col, width: wdt || (env.stage ? 3.5 : 2.5), alpha: alpha === undefined ? 1 : alpha });
        const dot = (a, b, col) => P.dot(ctx, F.X(a), F.Y(b), { r: env.stage ? 9 : 7, color: col, ring: c.bg, ringWidth: 2 });
        const label = (txt, a, b, col, dx, dy) => P.text(ctx, txt, F.X(a) + (dx === undefined ? 12 : dx), F.Y(b) + (dy === undefined ? -12 : dy), { size: fs + 2, color: col, font: P.fonts.label(fs + 2) });
        const [a, b] = st.z, [cc, d] = st.w;
        const r = result();
        if (st.mode === 'sum') {
          // tip to tail: w drawn from the tip of z, plus the parallelogram's other side
          arrow(a + cc, b + d, a, b, c.teal, null, 0.55);
          arrow(a + cc, b + d, cc, d, c.purple, null, 0.25);
        }
        if (st.mode === 'conj') { ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.X(a), F.Y(b)); ctx.lineTo(F.X(a), F.Y(-b)); ctx.stroke(); ctx.restore(); }
        if (st.mode === 'timesi' && env.stage) {
          // stage: sweep the quarter turn
          const th = Math.PI / 2 * U.easeInOut(((st.T % 4) - 0.6) / 1.4);
          const R0 = Math.hypot(a, b), a0 = Math.atan2(b, a);
          ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), R0 * F.s * 0.35, -a0, -(a0 + th), true); ctx.stroke(); ctx.restore();
          arrow(R0 * Math.cos(a0 + th), R0 * Math.sin(a0 + th), 0, 0, c.gold);
          if (th > Math.PI / 2 * 0.97) { const r1 = [-b, a]; dot(r1[0], r1[1], c.gold); label('iz = ' + fmtC(r1[0], r1[1]), r1[0], r1[1], c.gold, -12, -16); }
        }
        if (usesW(st.mode)) { arrow(cc, d, 0, 0, c.teal); dot(cc, d, c.teal); label('w', cc, d, c.teal); }
        arrow(a, b, 0, 0, c.purple); dot(a, b, c.purple); label('z', a, b, c.purple);
        if (r && !(st.mode === 'timesi' && env.stage)) { arrow(r[0], r[1], 0, 0, c.gold); dot(r[0], r[1], c.gold); label({ sum: 'z + w', product: 'z w', conj: 'z*', timesi: ['iz', 'i²z', 'i³z', 'i⁴z'][st.spins], quotient: 'z / w' }[st.mode], r[0], r[1], c.gold); }
        if (st.polar) {
          const ang = Math.atan2(b, a);
          ctx.save(); ctx.strokeStyle = c.purple; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), F.s * 0.9, 0, -ang, ang > 0); ctx.stroke(); ctx.restore();
          P.text(ctx, 'θ', F.X(Math.cos(ang / 2) * 1.25), F.Y(Math.sin(ang / 2) * 1.25), { size: fs + 1, color: c.purple, align: 'center', baseline: 'middle', font: P.fonts.label(fs + 1) });
        }
        if (st.polar && cfg.more) {
          // angle arcs for w (inside) and for the result (outside), colored like their arrows
          const arcAt = (x, y, rad, col) => { if (Math.hypot(x, y) < 1e-9) return; const an = Math.atan2(y, x); ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), rad, 0, -an, an > 0); ctx.stroke(); ctx.restore(); };
          if (usesW(st.mode)) arcAt(cc, d, F.s * 0.55, c.teal);
          if (r) arcAt(r[0], r[1], F.s * 1.6, c.gold);
        }
        P.stamp(ctx, cv.w, cv.h, c, { size: 11 });
        ro.set('z', fmtC(a, b)); ro.set('w', fmtC(cc, d));
        ro.set('r', r ? fmtC(r[0], r[1]) : '—');
        ro.set('mod', U.fmt(Math.hypot(a, b), 3)); ro.set('arg', (Math.atan2(b, a) * 180 / Math.PI).toFixed(1) + '°');
        if (cfg.more) {
          const deg = (x, y) => (Math.hypot(x, y) < 1e-12 ? '—' : (Math.atan2(y, x) * 180 / Math.PI).toFixed(1) + '°');
          ro.set('wmod', usesW(st.mode) ? U.fmt(Math.hypot(cc, d), 3) : '—'); ro.set('warg', usesW(st.mode) ? deg(cc, d) : '—');
          ro.set('rmod', r ? U.fmt(Math.hypot(r[0], r[1]), 3) : '—'); ro.set('rarg', r ? deg(r[0], r[1]) : '—');
        }
        if (wCtl) wCtl.el.hidden = st.mode !== 'timesi';
      }
      return {
        frame(s) { if (env.stage) { st.T = s.T; draw(); } },
        set(p) {
          if (p.z) st.z = p.z.slice();
          if (p.w) st.w = p.w.slice();
          if (p.mode) { st.mode = p.mode; st.spins = 0; }
          if (p.polar !== undefined) st.polar = p.polar;
          if (p.spins !== undefined) st.spins = p.spins;
        }
      };
    }
  });

  // ---------- shared pieces for the M1.3 and M1.4 simulations ----------
  const PI = Math.PI, TAU = 2 * PI;
  const minus = s => s.replace(/-/g, '−');
  const fmtCd = (a, b, d) => { // a + bi with d decimals
    const r = v => { const x = +v.toFixed(d); return Object.is(x, -0) ? 0 : x; };
    const A = r(a), B = r(b);
    if (B === 0) return minus(A.toFixed(d));
    const bs = Math.abs(B).toFixed(d) + 'i';
    if (A === 0) return (B < 0 ? '−' : '') + bs;
    return minus(A.toFixed(d)) + (B < 0 ? ' − ' : ' + ') + bs;
  };
  const deg = rad => { let d = rad * 180 / PI; d = ((d + 180) % 360 + 360) % 360 - 180; if (d <= -180 + 1e-9) d += 360; return minus(d.toFixed(1)) + '°'; };
  // grid step for a half-width R: aims for 3 to 6 lines on each side
  const gridStep = R => [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100].find(s => R / s <= 4) || 200;
  // a full-bleed complex plane: grid, axes, tick labels; returns the frame
  function planeView(ctx, cv, c, R, o) {
    o = o || {};
    const stage = !!o.stage, w = cv.w, h = cv.h, pad = stage ? 30 : 16, fs = stage ? 17 : 11;
    const s = Math.min((w - 2 * pad) / (2 * R), (h - 2 * pad) / (2 * R)), cx = w / 2, cy = h / 2;
    const F = { X: x => cx + x * s, Y: y => cy - y * s, s: s };
    const Rx = (w / 2 - 4) / s, Ry = (h / 2 - 4) / s, st = gridStep(R);
    ctx.save();
    for (let k = -Math.floor(Rx / st); k <= Math.floor(Rx / st); k++) { ctx.strokeStyle = k ? c.grid : c.axis; ctx.lineWidth = k ? 1 : 1.5; const X = Math.round(F.X(k * st)) + 0.5; ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, h); ctx.stroke(); }
    for (let k = -Math.floor(Ry / st); k <= Math.floor(Ry / st); k++) { ctx.strokeStyle = k ? c.grid : c.axis; ctx.lineWidth = k ? 1 : 1.5; const Y = Math.round(F.Y(k * st)) + 0.5; ctx.beginPath(); ctx.moveTo(0, Y); ctx.lineTo(w, Y); ctx.stroke(); }
    ctx.restore();
    const lab = v => minus(String(+v.toFixed(2)));
    for (let k = -Math.floor((Rx - st * 0.4) / st); k <= Math.floor((Rx - st * 0.4) / st); k++) { if (!k) continue; P.text(ctx, lab(k * st), F.X(k * st), F.Y(0) + fs + 4, { font: P.fonts.mono(fs), color: c.fg3, align: 'center' }); }
    for (let k = -Math.floor((Ry - st * 0.4) / st); k <= Math.floor((Ry - st * 0.4) / st); k++) { if (!k) continue; const v = k * st; P.text(ctx, Math.abs(v - 1) < 1e-9 ? 'i' : Math.abs(v + 1) < 1e-9 ? '−i' : lab(v) + 'i', F.X(0) - 7, F.Y(v), { font: P.fonts.mono(fs), color: c.fg3, align: 'right', baseline: 'middle' }); }
    if (o.circle !== false) { ctx.save(); ctx.strokeStyle = c.fg3; ctx.globalAlpha = 0.55; ctx.lineWidth = stage ? 1.5 : 1.2; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), s, 0, TAU); ctx.stroke(); ctx.restore(); }
    return F;
  }
  // "e" with a raised exponent, drawn on a canvas
  function expLabel(ctx, base, ex, x, y, col, size, align) {
    ctx.save(); ctx.font = P.fonts.label(size); const bw = ctx.measureText(base).width; ctx.font = P.fonts.label(size * 0.72); const ew = ctx.measureText(ex).width; ctx.restore();
    const x0 = align === 'right' ? x - bw - ew : align === 'center' ? x - (bw + ew) / 2 : x;
    P.text(ctx, base, x0, y, { font: P.fonts.label(size), color: col });
    P.text(ctx, ex, x0 + bw + 1, y - size * 0.42, { font: P.fonts.label(size * 0.72), color: col });
  }

  // m1Euler: Euler's formula built term by term, and the powers of one complex number.
  // cfg: { mode: 'series'|'powers', modes: ['series', 'powers'], theta: 1.2 (radians), terms: 4, maxTerms: 18,
  //        grow: false, pace: 1.1, growStart: 0.6 (stage: add one term every pace seconds),
  //        r: √2, phi: π/4 (radians), n: 4 }
  // set({ mode, theta, terms, grow, from, r, phi, n })   from: a cue index; with grow, terms are added from the start of that cue
  QM.sim('m1Euler', {
    title: 'Euler’s formula, term by term',
    tag: 'COMPLEX NUMBERS',
    aspect: 4 / 3,
    mount(env, cfg) {
      const NMAX = 30, MAXT = cfg.maxTerms || 18;
      const st = {
        mode: cfg.mode || 'series', theta: cfg.theta === undefined ? 1.2 : cfg.theta, terms: cfg.terms || 4,
        grow: !!cfg.grow, growFrom: null, pace: cfg.pace || 1.1, growStart: cfg.growStart === undefined ? 0.6 : cfg.growStart,
        r: cfg.r === undefined ? Math.SQRT2 : cfg.r, phi: cfg.phi === undefined ? PI / 4 : cfg.phi, n: cfg.n || 4,
        anim: false, animT: 0, N: cfg.terms || 4
      };
      const modes = cfg.modes || ['series', 'powers'];
      const cv = env.canvas({ aspect: cfg.aspect || 4 / 3, narrowAspect: 1 });
      const sl = {}, groups = { series: [], powers: [] };
      if (!env.stage) {
        const ctl = env.controls;
        if (modes.length > 1) UI.seg(ctl, { label: 'Show', options: modes.map(m => [m, m === 'series' ? 'Series for $e^{i\\theta}$' : 'Powers of $z$']), value: st.mode, onChange: v => { st.mode = v; sync(); } });
        sl.theta = UI.slider(ctl, { label: 'Angle $\\theta$ (radians)', min: -TAU, max: TAU, step: 0.01, value: st.theta, fmt: v => minus(v.toFixed(2)) + ' = ' + minus((v / PI).toFixed(2)) + 'π', onInput: v => { st.theta = v; } });
        sl.terms = UI.slider(ctl, { label: 'Number of terms', min: 1, max: 24, step: 1, value: st.terms, fmt: v => String(v), onInput: v => { st.terms = v; st.anim = false; } });
        const rowS = UI.row(ctl);
        UI.button(rowS, { label: 'Build it term by term', kind: 'primary', onClick: () => { st.anim = true; st.animT = 0; st.terms = 1; sl.terms.set(1, true); } });
        groups.series.push(sl.theta.el, sl.terms.el, rowS, UI.msg(ctl, 'Each arrow is one term $\\dfrac{(i\\theta)^k}{k!}$, drawn tip to tail. Each term turns a quarter turn from the last, because of the factor $i$. The small dot is the sum so far; the gold dot is $\\cos\\theta + i\\sin\\theta$.').el);
        sl.r = UI.slider(ctl, { label: 'Length $r$ of $z$', min: 0.5, max: 1.6, step: 0.005, value: st.r, fmt: v => v.toFixed(3), onInput: v => { st.r = v; } });
        sl.phi = UI.slider(ctl, { label: 'Angle of $z$', min: -180, max: 180, step: 1, value: Math.round(st.phi * 180 / PI), fmt: v => minus(v.toFixed(0)) + '°', onInput: v => { st.phi = v * PI / 180; } });
        sl.n = UI.slider(ctl, { label: 'Power $n$', min: 1, max: 12, step: 1, value: st.n, fmt: v => String(v), onInput: v => { st.n = v; } });
        const rowP = UI.row(ctl);
        const preset = (r, d) => { st.r = r; st.phi = d * PI / 180; sl.r.set(r, true); sl.phi.set(d, true); };
        UI.button(rowP, { label: 'z = 1 + i', onClick: () => preset(Math.SQRT2, 45) });
        UI.button(rowP, { label: 'z = 1 − i', onClick: () => preset(Math.SQRT2, -45) });
        UI.button(rowP, { label: 'z = (√3 + i)/2', onClick: () => preset(1, 30) });
        groups.powers.push(sl.r.el, sl.phi.el, sl.n.el, rowP, UI.msg(ctl, 'The dots are $1, z, z^2, \\dots, z^n$. Each multiplication by $z$ multiplies the length by $r$ and adds the angle of $z$. The gold arrow is $z^n$.').el);
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'th', label: 'angle $\\theta$' }, { key: 'N', label: 'terms' }, { key: 'S', label: 'sum so far' }, { key: 'E', label: '$\\cos\\theta + i\\sin\\theta$' }, { key: 'err', label: 'distance between them' },
        { key: 'z', label: '$z$' }, { key: 'zr', label: '$|z|$ and angle' }, { key: 'zn', label: '$z^n$' }, { key: 'znr', label: '$|z^n|$ and angle' }, { key: 'nang', label: '$n$ times the angle of $z$' }]);
      const rgroups = { series: ['th', 'N', 'S', 'E', 'err'], powers: ['z', 'zr', 'zn', 'znr', 'nang'] };
      ['th', 'S', 'E', 'err', 'z', 'zr', 'zn', 'znr', 'nang'].forEach(k => { ro.els[k].parentElement.style.gridColumn = 'span 2'; }); // long values get two columns
      function sync() {
        Object.keys(groups).forEach(m => groups[m].forEach(el => { if (el) el.style.display = m === st.mode ? '' : 'none'; }));
        Object.keys(ro.els).forEach(k => { ro.els[k].parentElement.style.display = rgroups[st.mode].indexOf(k) >= 0 ? '' : 'none'; });
      }
      sync();
      const series = th => {
        const t = [], S = []; let mag = 1, a = 0, b = 0;
        for (let k = 0; k <= NMAX; k++) {
          if (k) mag *= th / k;
          const d = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4];
          t.push([mag * d[0], mag * d[1]]); a += mag * d[0]; b += mag * d[1]; S.push([a, b]);
        }
        return { t: t, S: S };
      };
      const TERM = ['1', 'iθ', '−θ²/2!', '−iθ³/3!', 'θ⁴/4!', 'iθ⁵/5!'];
      function drawSeries(ctx, c, fs) {
        const th = st.theta, sr = series(th), N = U.clamp(Math.round(st.N), 1, NMAX);
        let mx = 1; sr.S.forEach(p => { mx = Math.max(mx, Math.hypot(p[0], p[1])); });
        const F = planeView(ctx, cv, c, Math.max(1.35, 1.12 * mx), { stage: env.stage });
        const E = [Math.cos(th), Math.sin(th)];
        // shadows of the target on the axes
        ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(F.X(E[0]), F.Y(E[1])); ctx.lineTo(F.X(E[0]), F.Y(0)); ctx.moveTo(F.X(E[0]), F.Y(E[1])); ctx.lineTo(F.X(0), F.Y(E[1])); ctx.stroke(); ctx.restore();
        const wA = env.stage ? 3.5 : 2.5, cols = [c.purple, c.teal, c.coral, c.sky];
        let prev = [0, 0];
        for (let k = 0; k < N; k++) {
          const q = sr.S[k], len = Math.hypot(F.X(q[0]) - F.X(prev[0]), F.Y(q[1]) - F.Y(prev[1]));
          if (len > 5) P.arrow(ctx, F.X(prev[0]), F.Y(prev[1]), F.X(q[0]), F.Y(q[1]), { color: cols[k % 4], width: len > 30 ? wA : Math.max(1.5, wA * 0.6), head: Math.min(Math.max(8, wA * 4), len * 0.55) });
          if (k < TERM.length && len > 46) {
            // labels sit outside the spiral; the first arrow lies on the real axis, so its label goes above it, clear of the tick labels
            const dx = (F.X(q[0]) - F.X(prev[0])) / len, dy = (F.Y(q[1]) - F.Y(prev[1])) / len, sg = (th >= 0 ? 1 : -1) * (k === 0 ? -1 : 1), off = fs * 1.15;
            P.text(ctx, TERM[k], (F.X(q[0]) + F.X(prev[0])) / 2 - dy * off * sg, (F.Y(q[1]) + F.Y(prev[1])) / 2 + dx * off * sg, { font: P.fonts.label(fs + 1), color: cols[k % 4], align: 'center', baseline: 'middle' });
          }
          prev = q;
        }
        P.dot(ctx, F.X(E[0]), F.Y(E[1]), { r: env.stage ? 9 : 7, color: c.gold, ring: c.bg, ringWidth: 2 });
        const S = sr.S[N - 1];
        P.dot(ctx, F.X(S[0]), F.Y(S[1]), { r: env.stage ? 6.5 : 5, color: c.fg, ring: c.bg, ringWidth: 2 });
        // legend in the top-left corner keeps labels out of the crowded middle of the spiral
        const lgx = env.stage ? 22 : 12, lgy = env.stage ? 30 : 20, lgs = env.stage ? 30 : 20;
        P.dot(ctx, lgx + 6, lgy - fs * 0.35, { r: env.stage ? 8 : 6, color: c.gold, ring: c.bg, ringWidth: 2 });
        expLabel(ctx, 'e', 'iθ', lgx + 20, lgy, c.gold, fs + 2, 'left');
        ctx.save(); ctx.font = P.fonts.label(fs + 2); const ew = ctx.measureText('e').width + ctx.measureText('iθ').width * 0.72; ctx.restore();
        P.text(ctx, '= cos θ + i sin θ', lgx + 26 + ew, lgy, { font: P.fonts.label(fs + 2), color: c.gold });
        P.dot(ctx, lgx + 6, lgy + lgs - fs * 0.35, { r: env.stage ? 6.5 : 5, color: c.fg, ring: c.bg, ringWidth: 2 });
        P.text(ctx, 'sum of the terms so far', lgx + 20, lgy + lgs, { font: P.fonts.label(fs + 2), color: c.fg2 });
        ro.set('th', minus(th.toFixed(2)) + ' rad, ' + deg(th)); ro.set('N', String(N));
        ro.set('S', fmtCd(S[0], S[1], 4)); ro.set('E', fmtCd(E[0], E[1], 4)); ro.set('err', U.fmt(Math.hypot(S[0] - E[0], S[1] - E[1]), 4));
      }
      function drawPowers(ctx, c, fs) {
        const r = st.r, ph = st.phi, n = Math.round(st.n), pts = [];
        for (let k = 0; k <= n; k++) pts.push([Math.pow(r, k) * Math.cos(k * ph), Math.pow(r, k) * Math.sin(k * ph)]);
        let mx = 1; pts.forEach(p => { mx = Math.max(mx, Math.hypot(p[0], p[1])); });
        const F = planeView(ctx, cv, c, Math.max(1.35, 1.12 * mx), { stage: env.stage });
        ctx.save(); ctx.strokeStyle = c.fg3; ctx.globalAlpha = 0.8; ctx.lineWidth = env.stage ? 1.8 : 1.3; ctx.beginPath();
        pts.forEach((p, k) => { k ? ctx.lineTo(F.X(p[0]), F.Y(p[1])) : ctx.moveTo(F.X(p[0]), F.Y(p[1])); }); ctx.stroke(); ctx.restore();
        // the total angle n·φ as a slowly widening spiral
        const tot = n * ph, rad0 = Math.min(cv.w, cv.h) * 0.045, steps = Math.max(24, Math.ceil(Math.abs(tot) / 0.05));
        ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let j = 0; j <= steps; j++) { const a = tot * j / steps, rr = rad0 + (env.stage ? 7 : 5) * Math.abs(a) / TAU; const x = F.X(0) + rr * Math.cos(a), y = F.Y(0) - rr * Math.sin(a); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.restore();
        const wA = env.stage ? 3.5 : 2.5;
        P.arrow(ctx, F.X(0), F.Y(0), F.X(pts[1][0]), F.Y(pts[1][1]), { color: c.purple, width: wA });
        if (n > 1) P.arrow(ctx, F.X(0), F.Y(0), F.X(pts[n][0]), F.Y(pts[n][1]), { color: c.gold, width: wA + 1 });
        pts.forEach((p, k) => {
          P.dot(ctx, F.X(p[0]), F.Y(p[1]), { r: k === n ? (env.stage ? 8 : 6) : (env.stage ? 6 : 4.5), color: k === n ? c.gold : k === 1 ? c.purple : c.fg2, ring: c.bg, ringWidth: 2 });
          if (k >= 1 && n <= 12) {
            const L = Math.hypot(p[0], p[1]) || 1, ux = p[0] / L, uy = p[1] / L, col = k === n ? c.gold : k === 1 ? c.purple : c.fg2;
            const lx = F.X(p[0]) + ux * (fs + 8), ly = F.Y(p[1]) - uy * (fs + 8) + fs * 0.35;
            if (k === 1) P.text(ctx, 'z', lx, ly, { font: P.fonts.label(fs + 1), color: col, align: 'center' });
            else expLabel(ctx, 'z', String(k), lx, ly, col, fs + 1, 'center');
          }
        });
        const zn = pts[n];
        ro.set('z', fmtCd(pts[1][0], pts[1][1], 3)); ro.set('zr', U.fmt(r, 3) + ', ' + deg(ph));
        ro.set('zn', fmtCd(zn[0], zn[1], 3)); ro.set('znr', U.fmt(Math.pow(r, n), 3) + ', ' + deg(n * ph)); ro.set('nang', minus((n * ph * 180 / PI).toFixed(1)) + '°');
      }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, fs = env.stage ? 18 : 12;
        if (st.mode === 'powers') drawPowers(ctx, c, fs); else drawSeries(ctx, c, fs);
        P.stamp(ctx, cv.w, cv.h, c, { size: 11 });
      }
      env.loop(dt => {
        if (env.stage) return;
        if (st.anim) { st.animT += dt; const k = Math.min(20, 1 + Math.floor(st.animT / 0.9)); if (k !== st.terms) { st.terms = k; sl.terms.set(k, true); } if (k >= 20) st.anim = false; }
        st.N = st.terms;
        draw();
      });
      return {
        frame(s) {
          if (!env.stage) return;
          if (st.grow) { const t0 = st.growFrom !== null && s.cues[st.growFrom] !== undefined ? s.cues[st.growFrom] : st.growStart; st.N = Math.min(MAXT, st.terms + Math.floor(Math.max(0, s.T - t0) / st.pace)); }
          else st.N = st.terms;
          draw();
        },
        set(p) {
          if (p.mode) { st.mode = p.mode; sync(); }
          ['theta', 'terms', 'r', 'phi', 'n', 'pace'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          if (p.grow !== undefined) st.grow = !!p.grow;
          if (p.from !== undefined) st.growFrom = p.from;
        }
      };
    }
  });

  // m1Wave: a traveling wave A e^{i(kx − ωt + φ)}, drawn as its real and imaginary parts and as a row of turning arrows.
  // cfg: { A: 1, k: 2 (rad/m), omega: 3 (rad/s), phi: 0, L: 10 (meters shown), showIm: true, autoplay: true, speed: 1 }
  // set({ A, k, omega, phi, showIm, play, speed })
  QM.sim('m1Wave', {
    title: 'A traveling wave',
    tag: 'COMPLEX NUMBERS AND WAVES',
    aspect: 16 / 9,
    mount(env, cfg) {
      const dflt = (v, d) => (v === undefined ? d : v);
      const st = { A: dflt(cfg.A, 1), k: dflt(cfg.k, 2), om: dflt(cfg.omega, 3), ph: dflt(cfg.phi, 0), L: cfg.L || 10, showIm: cfg.showIm !== false, playing: cfg.autoplay !== false, speed: cfg.speed || 1, t: 0 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      if (!env.stage) {
        const ctl = env.controls;
        UI.slider(ctl, { label: 'Amplitude $A$', min: 0.2, max: 1.5, step: 0.05, value: st.A, fmt: v => v.toFixed(2), onInput: v => { st.A = v; } });
        UI.slider(ctl, { label: 'Wave number $k$', min: 0.5, max: 4, step: 0.05, value: st.k, fmt: v => v.toFixed(2) + ' rad/m', onInput: v => { st.k = v; } });
        UI.slider(ctl, { label: 'Angular frequency $\\omega$', min: -6, max: 6, step: 0.1, value: st.om, fmt: v => minus(v.toFixed(1)) + ' rad/s', onInput: v => { st.om = v; } });
        UI.slider(ctl, { label: 'Phase $\\phi$', min: 0, max: TAU, step: 0.01, value: st.ph, fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { st.ph = v; } });
        UI.toggle(ctl, { label: 'Show the imaginary part', value: st.showIm, onChange: v => { st.showIm = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset time', icon: 'reset', onClick: () => { st.t = 0; } });
        UI.msg(ctl, 'The wave is $\\Psi = A e^{i(kx - \\omega t + \\phi)}$, with $x$ in meters and $t$ in seconds. Gold dots mark the crests of the real part; the ringed arrow stays at one place so you can watch it turn.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'lam', label: 'wavelength $2\\pi/k$' }, { key: 'T', label: 'period $2\\pi/|\\omega|$' }, { key: 'v', label: 'speed $\\omega/k$' }, { key: 't', label: 'time $t$' }, { key: 'm2', label: '$|\\Psi|^2$' }]);
      ro.els.v.parentElement.style.gridColumn = 'span 2';
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'Re $\\Psi$', color: QM.col('purple') }, { label: 'Im $\\Psi$', color: QM.col('teal') }, { label: 'crests', color: QM.col('gold') }]);
      function draw() {
        const c = env.colors(), ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        cv.begin();
        const padL = fs * 2.6, padR = fs * 1.4, top = fs * 1.6;
        const F = P.frame(padL, top, w - padL - padR, h * 0.52, [0, st.L], [-1.65, 1.65]);
        const xt = []; const dx = st.L > 12 ? 2 : 1; for (let x = 0; x <= st.L + 1e-9; x += dx) xt.push(x);
        P.grid(ctx, F, c, { font: fs, yticks: [-1, 0, 1], xticks: xt, fmtY: v => minus(String(v)) });
        P.text(ctx, 'x (m)', F.x + F.w, F.y + F.h + fs * 2.6, { font: P.fonts.mono(fs - 1), color: c.fg3, align: 'right' });
        const ang = x => st.k * x - st.om * st.t + st.ph;
        if (st.showIm) P.fn(ctx, F, x => st.A * Math.sin(ang(x)), { color: c.teal, width: env.stage ? 2.5 : 2 });
        P.fn(ctx, F, x => st.A * Math.cos(ang(x)), { color: c.purple, width: env.stage ? 3 : 2.5 });
        // crests of the real part: k x − ω t + φ = 2π n
        const lam = TAU / st.k;
        const x0 = (((st.om * st.t - st.ph) % TAU) + TAU) % TAU / st.k;
        const crests = []; for (let x = x0; x <= st.L + 1e-9; x += lam) crests.push(x);
        crests.forEach(x => P.dot(ctx, F.X(x), F.Y(st.A), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg, ringWidth: 2 }));
        // one wavelength, between the first two crests
        if (crests.length >= 2) {
          const yb = F.Y(st.A) - fs * 1.2, xa = F.X(crests[0]), xb = F.X(crests[1]);
          ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xa, yb); ctx.lineTo(xb, yb); ctx.moveTo(xa, yb - 5); ctx.lineTo(xa, yb + 5); ctx.moveTo(xb, yb - 5); ctx.lineTo(xb, yb + 5); ctx.stroke(); ctx.restore();
          if (yb - fs * 0.5 > 4) P.text(ctx, 'λ', (xa + xb) / 2, yb - 6, { font: P.fonts.label(fs + 2), color: c.gold, align: 'center' });
        }
        // the row of arrows
        const rowY = F.y + F.h + (h - F.y - F.h) * 0.58, n = 24, Lmax = Math.min((h - F.y - F.h) * 0.3, F.w / n * 0.9), len = Lmax * st.A / 1.5;
        const ring = 5;
        for (let j = 0; j < n; j++) {
          const x = (j + 0.5) * st.L / n, X = F.X(x), a = ang(x);
          if (j === ring) { ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(X, rowY, Lmax + 4, 0, TAU); ctx.stroke(); ctx.restore(); }
          P.arrow(ctx, X, rowY, X + len * Math.cos(a), rowY - len * Math.sin(a), { color: c.fg, width: env.stage ? 2.5 : 2, head: env.stage ? 9 : 7 });
        }
        P.stamp(ctx, w, h, c, { size: 11 });
        ro.set('lam', lam.toFixed(2) + ' m'); ro.set('T', Math.abs(st.om) < 1e-9 ? '∞' : (TAU / Math.abs(st.om)).toFixed(2) + ' s');
        const v = st.om / st.k; ro.set('v', Math.abs(v) < 1e-9 ? '0 m/s' : Math.abs(v).toFixed(2) + ' m/s, to the ' + (v > 0 ? 'right' : 'left'));
        ro.set('t', st.t.toFixed(1) + ' s'); ro.set('m2', (st.A * st.A).toFixed(3));
      }
      env.loop(dt => { if (env.stage) return; if (st.playing) st.t += dt * st.speed; draw(); });
      return {
        frame(s) { if (env.stage) { st.t = s.T * st.speed; draw(); } },
        set(p) {
          if (p.A !== undefined) st.A = p.A;
          if (p.k !== undefined) st.k = p.k;
          if (p.omega !== undefined) st.om = p.omega;
          if (p.phi !== undefined) st.ph = p.phi;
          if (p.showIm !== undefined) st.showIm = p.showIm;
          if (p.play !== undefined) st.playing = p.play;
          if (p.speed !== undefined) st.speed = p.speed;
        }
      };
    }
  });
})();
