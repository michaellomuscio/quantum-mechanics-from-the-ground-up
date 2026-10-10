/* Part III, unit 3 (the formalism), lessons 3.1 to 3.6: simulations.
   q3aOverlap  (3.1) two normalized states on a line: their product, the inner product as an arrow in the complex plane,
               and the Schwarz bound, the circle of radius ‖f‖‖g‖ that the arrow can never leave.
   q3aBracket  (3.2) two kets in the well basis: ⟨φ|ψ⟩ as a sum of d*ₙcₙ (arrows tip to tail) and as ∫φ*ψ dx (an area).
   q3aMatrix   (3.3, 3.4) operators in the well basis as matrices: Q_mn, Q acting on a state, c†Qc, and a Q = Q† check.
   q3aSpread   (3.4) a real 2 × 2 observable: Qψ split into ⟨Q⟩ along ψ and σ across ψ; σ vanishes only on eigenvectors.
   All sims also run on the lecture stage, where they are driven by frame(s) and set(). */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, TAU = 2 * PI;
  const mono = s => P.fonts.mono(s), lab = s => P.fonts.label(s);
  const fit = (cv, env) => { if (env.stage && QM.stageFit) QM.stageFit(cv, env); };
  // "0.579", "−0.20" with a true minus sign
  const num = (v, d) => { d = d === undefined ? 3 : d; const k = Math.pow(10, d); let r = Math.round(v * k) / k; if (Object.is(r, -0) || Math.abs(r) < 0.5 / k) r = 0; return r.toFixed(d).replace('-', '−'); };
  // "0.315 − 0.250i"
  const fmtZ = (re, im, d) => {
    d = d === undefined ? 3 : d;
    const eps = 0.5 * Math.pow(10, -d), r = Math.abs(re) < eps ? 0 : re, m = Math.abs(im) < eps ? 0 : im;
    if (m === 0) return num(r, d);
    const ms = Math.abs(m).toFixed(d) + 'i';
    if (r === 0) return (m < 0 ? '−' : '') + ms;
    return num(r, d) + (m < 0 ? ' − ' : ' + ') + ms;
  };

  // ======================================================================
  // q3aOverlap
  // cfg: { pair: 'shift'|'kick'|'phase'|'width'|'self', pairs: [offered], d, k, alpha, t, k0, conj: true }
  // set({ pair, d, k, alpha, t, k0, conj })
  // Box width a = 1. Every state is normalized on the whole line, so the Schwarz bound is the unit circle.
  // ======================================================================
  const XA = -1.5, XB = 2.5, NG = 1601, DX = (XB - XA) / (NG - 1);
  const XS = new Float64Array(NG);
  for (let i = 0; i < NG; i++) XS[i] = XA + DX * i;
  const box = (x, x0) => (x >= x0 && x <= x0 + 1 ? Math.SQRT2 * Math.sin(PI * (x - x0)) : 0);
  const gau = (x, x0, s) => Math.pow(TAU * s * s, -0.25) * Math.exp(-(x - x0) * (x - x0) / (4 * s * s));
  const PAIRS = {
    shift: {
      label: 'A box state and a shifted copy', key: 'd', min: -1.2, max: 1.2, step: 0.01, def: 0.35,
      ctl: 'Shift $d$, in box widths $a$', fmt: v => v.toFixed(2) + ' a',
      f: x => [box(x, 0), 0], g: (x, d) => [box(x, d), 0], fl: 'f = ψ₁(x)', gl: 'g = ψ₁(x − d)'
    },
    kick: {
      label: 'A packet and the same packet with a kick', key: 'k', min: -30, max: 30, step: 0.1, def: 6,
      ctl: 'Kick $k$ in $e^{ikx}$, per box width', fmt: v => v.toFixed(1),
      f: x => [gau(x, 0.5, 0.15), 0], g: (x, k) => { const a = gau(x, 0.5, 0.15); return [a * Math.cos(k * x), a * Math.sin(k * x)]; },
      fl: 'f = packet', gl: 'g = f · e^(ikx)'
    },
    phase: {
      label: 'A packet and the same packet times a phase', key: 'alpha', min: 0, max: TAU, step: 0.01, def: 1,
      ctl: 'Phase $\\alpha$ in $e^{i\\alpha}$', fmt: v => (v / PI).toFixed(2) + 'π',
      f: x => [gau(x, 0.5, 0.2), 0], g: (x, al) => { const a = gau(x, 0.5, 0.2); return [a * Math.cos(al), a * Math.sin(al)]; },
      fl: 'f = packet', gl: 'g = e^(iα) f'
    },
    width: {
      label: 'Two packets of different widths', key: 't', min: 0.04, max: 0.6, step: 0.005, def: 0.45,
      ctl: 'Width $t$ of $g$ (the width of $f$ is $0.2$)', fmt: v => v.toFixed(3),
      f: x => [gau(x, 0.5, 0.2), 0], g: (x, t) => [gau(x, 0.5, t), 0], fl: 'f: width 0.2', gl: 'g: width t'
    },
    self: {
      label: 'A moving packet and itself', key: 'k0', min: 0, max: 12, step: 0.05, def: 5,
      ctl: 'Wave number $k_0$ of the packet', fmt: v => v.toFixed(2),
      f: (x, k) => { const a = gau(x, 0.5, 0.2); return [a * Math.cos(k * (x - 0.5)), a * Math.sin(k * (x - 0.5))]; }, same: true,
      fl: 'f = packet · e^(ik₀x)', gl: 'g = f'
    }
  };
  // conj(f) g (or f g) integrated over the grid, plus both squared lengths
  function sampleAndIntegrate(pair, p, conj, keep) {
    const gf = pair.same ? pair.f : pair.g;
    let re = 0, im = 0, ff = 0, gg = 0;
    const S = keep ? { fr: new Float64Array(NG), fi: new Float64Array(NG), gr: new Float64Array(NG), gi: new Float64Array(NG), pr: new Float64Array(NG), pi: new Float64Array(NG) } : null;
    for (let i = 0; i < NG; i++) {
      const a = pair.f(XS[i], p), b = gf(XS[i], p);
      const w = i === 0 || i === NG - 1 ? 0.5 : 1;
      const ar = a[0], ai = conj ? -a[1] : a[1];
      const qr = ar * b[0] - ai * b[1], qi = ar * b[1] + ai * b[0];
      re += w * qr; im += w * qi;
      ff += w * (a[0] * a[0] + a[1] * a[1]); gg += w * (b[0] * b[0] + b[1] * b[1]);
      if (S) { S.fr[i] = a[0]; S.fi[i] = a[1]; S.gr[i] = b[0]; S.gi[i] = b[1]; S.pr[i] = qr; S.pi[i] = qi; }
    }
    const out = { re: re * DX, im: im * DX, ff: ff * DX, gg: gg * DX };
    if (S) out.S = S;
    return out;
  }
  const maxAbs = (...arrs) => { let m = 1e-9; arrs.forEach(a => { for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } }); return m; };
  const isComplex = arr => { for (let i = 0; i < arr.length; i++) if (Math.abs(arr[i]) > 1e-9) return true; return false; };

  QM.sim('q3aOverlap', {
    title: 'How much do two states overlap?',
    tag: 'INNER PRODUCTS',
    mount(env, cfg) {
      const list = (cfg.pairs || Object.keys(PAIRS)).filter(k => PAIRS[k]);
      const st = { pair: PAIRS[cfg.pair] ? cfg.pair : list[0], conj: cfg.conj !== false, par: {} };
      Object.keys(PAIRS).forEach(k => { const pr = PAIRS[k]; st.par[pr.key] = cfg[pr.key] !== undefined ? cfg[pr.key] : pr.def; });
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.05 });
      let R = null, Rtrue = null, track = null, dirty = true, lastMode = null;
      const cur = () => PAIRS[st.pair];
      const pval = () => st.par[cur().key];
      // R is what the picture shows (with or without the conjugate); Rtrue is always the real inner product, for the readouts
      function compute() {
        R = sampleAndIntegrate(cur(), pval(), st.conj, true);
        Rtrue = st.conj ? R : sampleAndIntegrate(cur(), pval(), true, false);
        dirty = true;
      }
      // the path the inner product traces as the parameter runs over its whole range
      function computeTrack() {
        const pr = cur(), n = 121, pts = [];
        for (let j = 0; j < n; j++) { const v = pr.min + (pr.max - pr.min) * j / (n - 1); const r = sampleAndIntegrate(pr, v, st.conj, false); pts.push([r.re, r.im]); }
        track = pts;
      }

      // ---------- controls (page only) ----------
      const ctl = env.controls, S = {};
      if (!env.stage) {
        S.pair = UI.select(ctl, { label: 'The two states', options: list.map(k => [k, PAIRS[k].label]), value: st.pair, onChange: v => { st.pair = v; showSliders(); computeTrack(); compute(); } });
        S.sl = {};
        Object.keys(PAIRS).forEach(k => {
          const pr = PAIRS[k];
          S.sl[k] = UI.slider(ctl, { label: pr.ctl, min: pr.min, max: pr.max, step: pr.step, value: st.par[pr.key], fmt: pr.fmt, onInput: v => { st.par[pr.key] = v; compute(); } });
        });
        S.conj = UI.toggle(ctl, { label: 'Conjugate the first function (the correct inner product)', value: st.conj, onChange: v => { st.conj = v; computeTrack(); compute(); } });
        UI.msg(ctl, 'Both states are normalized, so the Schwarz inequality keeps $\\braket{f}{g}$ inside the unit circle.');
      }
      function showSliders() { if (!S.sl) return; Object.keys(S.sl).forEach(k => { S.sl[k].el.hidden = k !== st.pair; }); }
      showSliders();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'ff', label: '$\\braket{f}{f}$' }, { key: 'gg', label: '$\\braket{g}{g}$' },
        { key: 'fg', label: '$\\braket{f}{g}$' }, { key: 'mag', label: '$\\abs{\\braket{f}{g}}$' },
        { key: 'ratio', label: '$\\dfrac{\\abs{\\braket{f}{g}}^2}{\\braket{f}{f}\\braket{g}{g}}$' }
      ]);
      computeTrack(); compute();

      // ---------- drawing ----------
      function draw() {
        fit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h;
        const big = env.stage, fs = big ? 19 : (w < 560 ? 10.5 : 12.5);
        const narrow = w / h < 1.4;
        const pad = big ? 24 : 12;
        const side = narrow ? Math.min(w - 2 * pad, h * 0.42) : Math.min(h - 2 * pad, w * 0.34);
        const leftW = narrow ? w - 2 * pad : w - side - 3 * pad;
        const topH = narrow ? h - side - 2 * pad : h - 2 * pad;
        const padL = big ? 64 : 40;
        const S2 = R.S, pr = cur();
        const fx = isComplex(S2.fi), gx = isComplex(S2.gi), px = isComplex(S2.pi);
        // top: the two functions
        const yTop = pad + fs * 1.9, hTop = topH * 0.47 - fs * 1.9;
        const m1 = Math.max(1.2, 1.12 * maxAbs(S2.fr, S2.fi, S2.gr, S2.gi));
        const lowF = fx || gx ? -m1 : -0.12 * m1;
        const F1 = P.frame(pad + padL, yTop, leftW - padL, hTop, [-1.3, 2.3], [lowF, m1]);
        P.grid(ctx, F1, c, { font: fs - 1, ny: 3, xticks: [-1, 0, 1, 2], fmtX: v => (v === 0 ? '0' : v + 'a') });
        if (gx) P.path(ctx, F1, XS, S2.gi, { color: c.teal, width: 1.5, alpha: 0.5 });
        if (fx) P.path(ctx, F1, XS, S2.fi, { color: c.purple, width: 1.5, alpha: 0.5 });
        P.path(ctx, F1, XS, S2.gr, { color: c.teal, width: big ? 3 : 2.4 });
        P.path(ctx, F1, XS, S2.fr, { color: c.purple, width: big ? 3 : 2.4 });
        // legend chips above the top plot, shrunk if they would run past the plot
        const chips = pr.same
          ? [[pr.fl + ', real part', c.purple, false], ['imaginary part', c.purple, true], ['g = f', c.teal, false]]
          : [[pr.fl + (fx ? ', real part' : ''), c.purple, false]].concat(fx ? [['imaginary part of f', c.purple, true]] : [], [[pr.gl + (gx ? ', real part' : ''), c.teal, false]], gx ? [['imaginary part of g', c.teal, true]] : []);
        let cfs = fs;
        const chipW = sz => { ctx.save(); ctx.font = lab(sz); const wsum = chips.reduce((a, ch) => a + sz * 2.9 + ctx.measureText(ch[0]).width, 0); ctx.restore(); return wsum; };
        while (cfs > 8 && chipW(cfs) > F1.w + padL * 0.5) cfs -= 0.5;
        let lx = F1.x - padL * 0.5;
        chips.forEach(([txt, col, lighter]) => {
          ctx.save(); ctx.font = lab(cfs); const tw = ctx.measureText(txt).width; ctx.restore();
          ctx.save(); ctx.globalAlpha = lighter ? 0.5 : 1; ctx.fillStyle = col; ctx.fillRect(lx, F1.y - fs * 1.35, cfs * 0.9, cfs * 0.9); ctx.restore();
          P.text(ctx, txt, lx + cfs * 1.3, F1.y - fs * 0.5, { font: lab(cfs), color: c.fg2 });
          lx += cfs * 2.9 + tw;
        });
        // bottom: the integrand
        const yBot = yTop + hTop + fs * 4.2, hBot = topH - (yBot - pad) - fs * 1.6;
        const m2 = Math.max(0.3, 1.15 * maxAbs(S2.pr, S2.pi));
        let negP = px;
        for (let i = 0; i < NG && !negP; i++) if (S2.pr[i] < -1e-3) negP = true;
        const F2 = P.frame(F1.x, yBot, F1.w, hBot, [-1.3, 2.3], [negP ? -m2 : -0.12 * m2, m2]);
        P.grid(ctx, F2, c, { font: fs - 1, ny: 3, xticks: [-1, 0, 1, 2], fmtX: v => (v === 0 ? '0' : v + 'a') });
        P.area(ctx, F2, XS, S2.pr, { color: c.gold, alpha: 0.32 });
        P.path(ctx, F2, XS, S2.pr, { color: c.gold, width: big ? 2.6 : 2 });
        if (px) P.path(ctx, F2, XS, S2.pi, { color: c.coral, width: big ? 2.2 : 1.8 });
        const integrand = st.conj ? 'f*(x) g(x)' : 'f(x) g(x), no conjugate';
        P.text(ctx, 'integrand ' + integrand + ':  gold = real part' + (px ? ', coral = imaginary part' : ''), F2.x, F2.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
        // right: the complex plane
        const bx = narrow ? pad : w - side - pad, by = narrow ? h - side - pad : pad;
        const cx = bx + side / 2, cy = by + side / 2 + fs * 0.6, rad = side * 0.36;
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - rad * 1.25, cy); ctx.lineTo(cx + rad * 1.25, cy); ctx.moveTo(cx, cy - rad * 1.25); ctx.lineTo(cx, cy + rad * 1.25); ctx.stroke();
        const bound = Math.sqrt(R.ff * R.gg);
        ctx.strokeStyle = c.fg3; ctx.lineWidth = big ? 2 : 1.5; ctx.beginPath(); ctx.arc(cx, cy, rad * bound, 0, TAU); ctx.stroke();
        ctx.restore();
        P.text(ctx, 'Re', cx + rad * 1.25, cy - fs * 0.45, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        P.text(ctx, 'Im', cx + fs * 0.5, cy - rad * 1.25 + fs * 0.9, { font: mono(fs - 1), color: c.fg3 });
        P.text(ctx, 'Schwarz bound: radius ‖f‖ · ‖g‖', cx, cy + rad * bound + fs * 1.5, { font: lab(fs - 1), color: c.fg3, align: 'center' });
        if (track) {
          ctx.save(); ctx.strokeStyle = st.conj ? c.gold : c.coral; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.5; ctx.beginPath();
          track.forEach((q, j) => { const X = cx + q[0] * rad, Y = cy - q[1] * rad; j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
          ctx.stroke(); ctx.restore();
        }
        const tipX = cx + R.re * rad, tipY = cy - R.im * rad, col = st.conj ? c.gold : c.coral;
        if (Math.hypot(R.re, R.im) * rad > 6) P.arrow(ctx, cx, cy, tipX, tipY, { color: col, width: big ? 3.5 : 2.8 });
        P.dot(ctx, tipX, tipY, { r: big ? 6 : 4.5, color: col, ring: c.bg });
        const head = st.conj ? '⟨f|g⟩ = ' : '∫ f g dx = ';
        P.text(ctx, head + fmtZ(R.re, R.im), cx, by + fs * 1.1, { font: mono(fs), color: col, align: 'center' });
        P.stamp(ctx, w, h, c, { size: big ? 15 : 11 });
        // readouts: always the true inner product
        const T = Rtrue, mag = Math.hypot(T.re, T.im);
        ro.set('ff', num(T.ff)); ro.set('gg', num(T.gg)); ro.set('fg', fmtZ(T.re, T.im, 2)); ro.set('mag', num(mag));
        ro.set('ratio', num(mag * mag / (T.ff * T.gg)));
        dirty = false; lastMode = mode;
      }
      // draw once now, so the panel is never blank before it scrolls into view; the page loop redraws on change
      draw(); cv._lw = cv.w;
      if (!env.stage) env.loop(() => { if (dirty || env.mode() !== lastMode || cv.w !== cv._lw) { cv._lw = cv.w; draw(); } });
      return {
        set(p) {
          let tr = false;
          if (p.pair && PAIRS[p.pair]) { st.pair = p.pair; tr = true; if (S.pair) S.pair.set(p.pair, true); showSliders(); }
          if (p.conj !== undefined) { st.conj = !!p.conj; tr = true; if (S.conj) S.conj.set(st.conj, true); }
          Object.keys(PAIRS).forEach(k => { const key = PAIRS[k].key; if (p[key] !== undefined) { st.par[key] = p[key]; if (S.sl) S.sl[k].set(p[key], true); } });
          if (tr) computeTrack();
          compute();
        },
        frame() { draw(); },
        destroy() {}
      };
    }
  });

  // ======================================================================
  // q3aBracket: two kets in the well basis (n = 1, 2, 3), box width a = 1. The bracket ⟨φ|ψ⟩ is computed two ways:
  //             as the sum of the products d_n* c_n (arrows added tip to tail in the complex plane) and as the
  //             integral of φ*(x) ψ(x) (the area under the integrand). The two always land on the same point.
  // cfg: { preset: 'complex'|'orthogonal'|'leftright'|'phase', psi: [[mag, phase] ×3], phi: [[mag, phase] ×3], edit: 'psi'|'phi' }
  // set({ preset, psi, phi })
  // ======================================================================
  const BPRE = {
    complex: { label: 'Two complex kets', psi: [[1, 0], [1, PI / 2], [2, 0]], phi: [[1, 0], [1, PI], [1, PI / 2]] },
    orthogonal: { label: 'Two different stationary states', psi: [[0, 0], [1, 0], [0, 0]], phi: [[1, 0], [0, 0], [0, 0]] },
    leftright: { label: 'Left-heavy and right-heavy', psi: [[1, 0], [1, 0], [0, 0]], phi: [[1, 0], [1, PI], [0, 0]] },
    phase: { label: 'One ket times a phase', psi: [[1, 0], [0.8, 1.2], [0.5, 2.5]], phi: [[1, 0.9], [0.8, 2.1], [0.5, 3.4]] }
  };
  const NBX = 401, BXS = new Float64Array(NBX);
  for (let i = 0; i < NBX; i++) BXS[i] = i / (NBX - 1);
  const WB = [1, 2, 3].map(n => { const v = new Float64Array(NBX); for (let i = 0; i < NBX; i++) v[i] = Math.SQRT2 * Math.sin(n * PI * BXS[i]); return v; });
  const TERMC = ['sky', 'coral', 'slate'];
  QM.sim('q3aBracket', {
    title: 'One bracket, two ways',
    tag: 'DIRAC NOTATION',
    mount(env, cfg) {
      const st = { preset: BPRE[cfg.preset] ? cfg.preset : 'complex', edit: cfg.edit === 'phi' ? 'phi' : 'psi' };
      const load = name => { const p = BPRE[name]; st.psi = p.psi.map(z => z.slice()); st.phi = p.phi.map(z => z.slice()); };
      load(st.preset);
      if (cfg.psi) st.psi = cfg.psi.map(z => z.slice());
      if (cfg.phi) st.phi = cfg.phi.map(z => z.slice());
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.05 });
      let K = null, dirty = true, lastMode = null;
      // normalized complex components, the two wave functions, the integrand, and both brackets
      function compute() {
        const comp = arr => { const z = arr.map(([m, ph]) => [m * Math.cos(ph), m * Math.sin(ph)]); const s = Math.sqrt(z.reduce((a, q) => a + q[0] * q[0] + q[1] * q[1], 0)) || 1; return z.map(q => [q[0] / s, q[1] / s]); };
        const c = comp(st.psi), d = comp(st.phi);
        const wf = z => { const re = new Float64Array(NBX), im = new Float64Array(NBX); z.forEach((q, k) => { for (let i = 0; i < NBX; i++) { re[i] += q[0] * WB[k][i]; im[i] += q[1] * WB[k][i]; } }); return { re: re, im: im }; };
        const P = wf(c), Q = wf(d);
        const pr = new Float64Array(NBX), pi = new Float64Array(NBX);
        let ir = 0, ii = 0, nP = 0, nQ = 0;
        for (let i = 0; i < NBX; i++) {
          // conj(φ) ψ
          pr[i] = Q.re[i] * P.re[i] + Q.im[i] * P.im[i]; pi[i] = Q.re[i] * P.im[i] - Q.im[i] * P.re[i];
          const w = (i === 0 || i === NBX - 1 ? 0.5 : 1) / (NBX - 1);
          ir += w * pr[i]; ii += w * pi[i];
          nP += w * (P.re[i] * P.re[i] + P.im[i] * P.im[i]); nQ += w * (Q.re[i] * Q.re[i] + Q.im[i] * Q.im[i]);
        }
        const terms = c.map((q, k) => [d[k][0] * q[0] + d[k][1] * q[1], d[k][0] * q[1] - d[k][1] * q[0]]);
        const sum = terms.reduce((a, t) => [a[0] + t[0], a[1] + t[1]], [0, 0]);
        K = { c: c, d: d, P: P, Q: Q, pr: pr, pi: pi, integral: [ir, ii], terms: terms, sum: sum, nP: nP, nQ: nQ };
        dirty = true;
      }
      // ---------- controls (page only) ----------
      const ctl = env.controls, S = {};
      if (!env.stage) {
        S.pre = UI.select(ctl, { label: 'Start from', options: Object.keys(BPRE).map(k => [k, BPRE[k].label]), value: st.preset, onChange: v => { st.preset = v; load(v); syncSliders(); compute(); } });
        S.edit = UI.seg(ctl, { label: 'Edit the components of', options: [['psi', '$\\ket{\\psi}$'], ['phi', '$\\ket{\\phi}$']], value: st.edit, onChange: v => { st.edit = v; syncSliders(); } });
        S.rows = [0, 1, 2].map(k => {
          const mag = UI.slider(ctl, { label: 'Size of component $' + (k + 1) + '$', min: 0, max: 2, step: 0.01, value: 1, fmt: v => v.toFixed(2), onInput: v => { st[st.edit][k][0] = v; compute(); } });
          const ph = UI.slider(ctl, { label: 'Phase of component $' + (k + 1) + '$', min: 0, max: 2 * PI, step: 0.01, value: 0, fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { st[st.edit][k][1] = v; compute(); } });
          return { mag: mag, ph: ph };
        });
        UI.msg(ctl, 'Each ket is rescaled to length one: $\\braket{\\psi}{\\psi} = \\braket{\\phi}{\\phi} = 1$. The well has width $a = 1$, and $\\ket{n}$ has the wave function $\\psi_n(x) = \\sqrt{2}\\sin n\\pi x$.');
      }
      function syncSliders() { if (!S.rows) return; S.rows.forEach((r, k) => { r.mag.set(st[st.edit][k][0], true); r.ph.set(((st[st.edit][k][1] % TAU) + TAU) % TAU, true); }); }
      syncSliders();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'sum', label: '$\\sum_n d_n^*\\,c_n$' }, { key: 'int', label: '$\\int \\phi^*\\psi\\,\\dd x$' }, { key: 'p', label: '$\\abs{\\braket{\\phi}{\\psi}}^2$' },
        { key: 'np', label: '$\\braket{\\psi}{\\psi}$' }, { key: 'nq', label: '$\\braket{\\phi}{\\phi}$' }
      ]);
      compute();
      function draw() {
        fit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h;
        const big = env.stage, fs = big ? 19 : (w < 560 ? 10.5 : 12.5);
        const narrow = w / h < 1.4, pad = big ? 24 : 12, padL = big ? 64 : 40;
        const side = narrow ? Math.min(w - 2 * pad, h * 0.42) : Math.min(h - 2 * pad, w * 0.36);
        const leftW = narrow ? w - 2 * pad : w - side - 3 * pad, topH = narrow ? h - side - 2 * pad : h - 2 * pad;
        const k = K;
        // top: the two wave functions
        const yTop = pad + fs * 1.9, hTop = topH * 0.47 - fs * 1.9;
        const m1 = 1.12 * maxAbs(k.P.re, k.P.im, k.Q.re, k.Q.im);
        const F1 = P.frame(pad + padL, yTop, leftW - padL, hTop, [-0.04, 1.04], [-m1, m1]);
        P.grid(ctx, F1, c, { font: fs - 1, ny: 3, xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2') });
        const anyIm = isComplex(k.P.im) || isComplex(k.Q.im);
        if (isComplex(k.Q.im)) P.path(ctx, F1, BXS, k.Q.im, { color: c.teal, width: 1.5, alpha: 0.5 });
        if (isComplex(k.P.im)) P.path(ctx, F1, BXS, k.P.im, { color: c.purple, width: 1.5, alpha: 0.5 });
        P.path(ctx, F1, BXS, k.Q.re, { color: c.teal, width: big ? 3 : 2.4 });
        P.path(ctx, F1, BXS, k.P.re, { color: c.purple, width: big ? 3 : 2.4 });
        const chips = [['ψ(x) = ⟨x|ψ⟩' + (anyIm ? ', real part' : ''), c.purple, false], ['φ(x) = ⟨x|φ⟩' + (anyIm ? ', real part' : ''), c.teal, false]].concat(anyIm ? [['lighter: imaginary parts', c.fg3, false]] : []);
        let lx = F1.x - padL * 0.5;
        chips.forEach(([txt, col]) => {
          ctx.save(); ctx.font = lab(fs); const tw = ctx.measureText(txt).width; ctx.restore();
          ctx.save(); ctx.fillStyle = col; ctx.fillRect(lx, F1.y - fs * 1.35, fs * 0.9, fs * 0.9); ctx.restore();
          P.text(ctx, txt, lx + fs * 1.3, F1.y - fs * 0.5, { font: lab(fs), color: c.fg2 });
          lx += fs * 2.9 + tw;
        });
        // bottom: the integrand φ*ψ
        const yBot = yTop + hTop + fs * 4.2, hBot = topH - (yBot - pad) - fs * 1.6;
        const m2 = Math.max(0.3, 1.15 * maxAbs(k.pr, k.pi));
        const F2 = P.frame(F1.x, yBot, F1.w, hBot, [-0.04, 1.04], [-m2, m2]);
        P.grid(ctx, F2, c, { font: fs - 1, ny: 3, xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2') });
        P.area(ctx, F2, BXS, k.pr, { color: c.gold, alpha: 0.32 });
        P.path(ctx, F2, BXS, k.pr, { color: c.gold, width: big ? 2.6 : 2 });
        if (isComplex(k.pi)) P.path(ctx, F2, BXS, k.pi, { color: c.coral, width: big ? 2.2 : 1.8 });
        P.text(ctx, 'integrand φ*(x) ψ(x):  gold = real part' + (isComplex(k.pi) ? ', coral = imaginary part' : ''), F2.x - padL * 0.5, F2.y - fs * 0.6, { font: lab(fs), color: c.fg2 });
        // right: the complex plane, with the three products added tip to tail
        const bx = narrow ? pad : w - side - pad, by = narrow ? h - side - pad : pad;
        const cx = bx + side / 2, cy = by + side / 2, rad = side * 0.33;
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - rad * 1.25, cy); ctx.lineTo(cx + rad * 1.25, cy); ctx.moveTo(cx, cy - rad * 1.25); ctx.lineTo(cx, cy + rad * 1.25); ctx.stroke();
        ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.stroke();
        ctx.restore();
        P.text(ctx, 'Re', cx + rad * 1.25, cy - fs * 0.45, { font: mono(fs - 1), color: c.fg3, align: 'right' });
        P.text(ctx, 'Im', cx + fs * 0.5, cy - rad * 1.25 + fs * 0.9, { font: mono(fs - 1), color: c.fg3 });
        let px = cx, py = cy;
        k.terms.forEach((t, j) => {
          const qx = px + t[0] * rad, qy = py - t[1] * rad;
          if (Math.hypot(qx - px, qy - py) > 5) P.arrow(ctx, px, py, qx, qy, { color: c[TERMC[j]], width: big ? 3 : 2.4 });
          px = qx; py = qy;
        });
        const sx = cx + k.sum[0] * rad, sy = cy - k.sum[1] * rad;
        if (Math.hypot(sx - cx, sy - cy) > 6) P.arrow(ctx, cx, cy, sx, sy, { color: c.gold, width: big ? 3.5 : 2.8 });
        // the integral lands on the same point: a ring around the tip
        const ix = cx + k.integral[0] * rad, iy = cy - k.integral[1] * rad;
        ctx.save(); ctx.strokeStyle = c.fg; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(ix, iy, big ? 11 : 8, 0, TAU); ctx.stroke(); ctx.restore();
        P.dot(ctx, sx, sy, { r: big ? 5 : 3.5, color: c.gold, ring: c.bg });
        // a small key for the terms, below the circle
        let ky = cy + rad * 1.25 + fs * 1.6;
        [0, 1, 2].forEach(j => {
          ctx.save(); ctx.fillStyle = c[TERMC[j]]; ctx.fillRect(bx + fs * 0.4, ky - fs * 0.75, fs * 0.8, fs * 0.8); ctx.restore();
          P.text(ctx, 'd' + '₁₂₃'[j] + '* c' + '₁₂₃'[j] + ' = ' + fmtZ(k.terms[j][0], k.terms[j][1], 2), bx + fs * 1.6, ky, { font: mono(fs - 1), color: c.fg2 });
          ky += fs * 1.3;
        });
        P.text(ctx, 'gold: the sum   ring: the integral', cx, by + fs * 1.1, { font: lab(fs - 0.5), color: c.fg2, align: 'center' });
        P.stamp(ctx, w, h, c, { size: big ? 15 : 11 });
        const mag = Math.hypot(k.sum[0], k.sum[1]);
        ro.set('sum', fmtZ(k.sum[0], k.sum[1], 3)); ro.set('int', fmtZ(k.integral[0], k.integral[1], 3)); ro.set('p', num(mag * mag));
        ro.set('np', num(k.nP)); ro.set('nq', num(k.nQ));
        dirty = false; lastMode = mode;
      }
      draw(); cv._lw = cv.w;
      if (!env.stage) env.loop(() => { if (dirty || env.mode() !== lastMode || cv.w !== cv._lw) { cv._lw = cv.w; draw(); } });
      return {
        set(p) {
          if (p.preset && BPRE[p.preset]) { st.preset = p.preset; load(p.preset); if (S.pre) S.pre.set(p.preset, true); }
          if (p.psi) st.psi = p.psi.map(z => z.slice());
          if (p.phi) st.phi = p.phi.map(z => z.slice());
          syncSliders(); compute();
        },
        frame() { draw(); },
        destroy() {}
      };
    }
  });

  // ======================================================================
  // q3aMatrix: operators in the well basis, with a = ħ = m = 1 (x in units of a, p in units of ħ/a, H in units of
  //            E₁ = π²ħ²/2ma²). Shows the first N × N block of Q_mn = ⟨m|Q|n⟩ (or of Q†), the column of a state's
  //            components, the first N rows of Q|ψ⟩, the expectation value c†Qc, and whether the block equals its
  //            conjugate transpose.
  // cfg: { op: 'H'|'x'|'p'|'x2'|'xp', state: 'one'|'two'|'left'|'leftI'|'mix', dagger: false, n: 4 }
  // set({ op, state, dagger })
  // ======================================================================
  const MOPS = {
    H: { text: 'Energy Ĥ (units of E₁)', short: 'H', act: n => x => [n * n * Math.SQRT2 * Math.sin(n * PI * x), 0] },
    x: { text: 'Position x̂ (units of a)', short: 'x', act: n => x => [x * Math.SQRT2 * Math.sin(n * PI * x), 0] },
    p: { text: 'Momentum p̂ (units of ħ/a)', short: 'p', act: n => x => [0, -Math.SQRT2 * n * PI * Math.cos(n * PI * x)] },
    x2: { text: 'Position squared x̂² (units of a²)', short: 'x²', act: n => x => [x * x * Math.SQRT2 * Math.sin(n * PI * x), 0] },
    xp: { text: 'The product x̂p̂ (units of ħ)', short: 'xp', act: n => x => [0, -x * Math.SQRT2 * n * PI * Math.cos(n * PI * x)] }
  };
  const MSTATES2 = {
    one: { text: '|1⟩', c: [[1, 0]] },
    two: { text: '|2⟩', c: [[0, 0], [1, 0]] },
    left: { text: '(|1⟩ + |2⟩)/√2', c: [[1, 0], [1, 0]] },
    leftI: { text: '(|1⟩ + i|2⟩)/√2', c: [[1, 0], [0, 1]] },
    mix: { text: '0.6|1⟩ + 0.48i|2⟩ + 0.64|3⟩', c: [[0.6, 0], [0, 0.48], [0.64, 0]] }
  };
  const MCACHE = {};
  // Q_mn = ∫ ψ_m (Q ψ_n) dx on [0, 1] by Simpson's rule (error far below the 3 decimals shown)
  function opMatrix(key, n) {
    const id = key + n;
    if (MCACHE[id]) return MCACHE[id];
    const M = 4000, out = [];
    for (let r = 1; r <= n; r++) {
      const row = [];
      for (let k = 1; k <= n; k++) {
        const f = MOPS[key].act(k);
        let re = 0, im = 0;
        for (let i = 0; i <= M; i++) { const x = i / M, w = i === 0 || i === M ? 1 : i % 2 ? 4 : 2, b = Math.SQRT2 * Math.sin(r * PI * x), v = f(x); re += w * b * v[0]; im += w * b * v[1]; }
        re /= 3 * M; im /= 3 * M;
        row.push([Math.abs(re) < 1e-9 ? 0 : re, Math.abs(im) < 1e-9 ? 0 : im]);
      }
      out.push(row);
    }
    return (MCACHE[id] = out);
  }
  QM.sim('q3aMatrix', {
    title: 'Operators as matrices in the well',
    tag: 'MATRIX ELEMENTS',
    mount(env, cfg) {
      const st = { op: MOPS[cfg.op] ? cfg.op : 'x', state: MSTATES2[cfg.state] ? cfg.state : 'left', dagger: !!cfg.dagger, n: Math.max(2, Math.min(5, cfg.n || 4)) };
      const cv = env.canvas({ aspect: cfg.aspect || 2, narrowAspect: 1.0 });
      let dirty = true, lastMode = null;
      const ctl = env.controls, S = {};
      if (!env.stage) {
        S.op = UI.select(ctl, { label: 'Operator', options: Object.keys(MOPS).map(k => [k, MOPS[k].text]), value: st.op, onChange: v => { st.op = v; dirty = true; } });
        S.state = UI.select(ctl, { label: 'State $\\ket{\\psi}$', options: Object.keys(MSTATES2).map(k => [k, MSTATES2[k].text]), value: st.state, onChange: v => { st.state = v; dirty = true; } });
        S.dag = UI.toggle(ctl, { label: 'Show the conjugate transpose $Q^\\dagger$ instead', value: st.dagger, onChange: v => { st.dagger = v; dirty = true; } });
        UI.msg(ctl, 'Well of width $a$ with $\\hbar = m = 1$. Entries are $Q_{mn} = \\mel{m}{\\hat Q}{n} = \\int_0^a \\psi_m\\,\\hat Q\\,\\psi_n\\,\\dd x$ for the first four well states.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'ev', label: '$\\mel{\\psi}{\\hat Q}{\\psi}$' }, { key: 'herm', label: '$Q = Q^\\dagger$ here?' }, { key: 'dev', label: 'largest $\\abs{Q_{mn} - Q^*_{nm}}$' }]);
      const comps = () => { const raw = MSTATES2[st.state].c; const z = []; for (let k = 0; k < st.n; k++) z.push(raw[k] ? raw[k].slice() : [0, 0]); const s = Math.sqrt(z.reduce((a, q) => a + q[0] * q[0] + q[1] * q[1], 0)); return z.map(q => [q[0] / s, q[1] / s]); };
      function draw() {
        fit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, big = env.stage, fs = big ? 20 : (w < 560 ? 10 : 12.5);
        const n = st.n, Q0 = opMatrix(st.op, n);
        const Q = st.dagger ? Q0.map((row, r) => row.map((z, k) => [Q0[k][r][0], -Q0[k][r][1]])) : Q0;
        const z = comps();
        // output column (first n rows of Q|ψ⟩) and the expectation value c†Qc
        const out = Q.map(row => row.reduce((a, q, k) => [a[0] + q[0] * z[k][0] - q[1] * z[k][1], a[1] + q[0] * z[k][1] + q[1] * z[k][0]], [0, 0]));
        const ev = out.reduce((a, o, r) => [a[0] + z[r][0] * o[0] + z[r][1] * o[1], a[1] + z[r][0] * o[1] - z[r][1] * o[0]], [0, 0]);
        let dev = 0;
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) dev = Math.max(dev, Math.hypot(Q0[r][k][0] - Q0[k][r][0], Q0[r][k][1] + Q0[k][r][1]));
        const herm = dev < 1e-5, qn = st.dagger ? 'Q†' : 'Q';
        // layout
        const pad = big ? 28 : 14, narrow = w < 640;
        const gx = pad + fs * 2.6, gy = pad + fs * 5;
        const cw = Math.min(fs * (narrow ? 6.2 : 7.4), (w * 0.62 - pad - fs * 3) / n);
        const ch = Math.max(fs * 2.6, Math.min(fs * 4, (h - gy - fs * 7) / n));
        let maxAbsQ = 1e-9; Q.forEach(row => row.forEach(q => { maxAbsQ = Math.max(maxAbsQ, Math.hypot(q[0], q[1])); }));
        P.text(ctx, (st.dagger ? 'Q† = conjugate transpose of ' : 'Q = ') + MOPS[st.op].short + ' in the well basis', pad, pad + fs * 1.2, { font: lab(fs + 2), color: c.fg });
        P.text(ctx, 'row m, column n:  ' + (st.dagger ? '(Q†)ₘₙ = Q*ₙₘ' : 'Qₘₙ = ⟨m|Q|n⟩'), pad, pad + fs * 2.7, { font: mono(fs - 1), color: c.fg3 });
        for (let r = 0; r < n; r++) {
          P.text(ctx, String(r + 1), gx - fs * 1.1, gy + ch * (r + 0.5) + fs * 0.35, { font: mono(fs - 1), color: c.fg3, align: 'center' });
          for (let k = 0; k < n; k++) {
            if (r === 0) P.text(ctx, String(k + 1), gx + cw * (k + 0.5), gy - fs * 0.5, { font: mono(fs - 1), color: c.fg3, align: 'center' });
            const q = Q[r][k], m = Math.hypot(q[0], q[1]);
            ctx.save(); ctx.fillStyle = r === k ? c.gold : c.purple; ctx.globalAlpha = m < 1e-9 ? 0.04 : 0.1 + 0.42 * m / maxAbsQ; ctx.fillRect(gx + cw * k + 2, gy + ch * r + 2, cw - 4, ch - 4); ctx.restore();
            P.text(ctx, m < 1e-9 ? '0' : fmtZ(q[0], q[1], 2), gx + cw * (k + 0.5), gy + ch * (r + 0.5) + fs * 0.35, { font: mono(fs - (narrow ? 1.5 : 0.5)), color: m < 1e-9 ? c.fg3 : c.fg, align: 'center' });
          }
        }
        // the state column and the output column
        const colX = gx + cw * n + fs * 2.6, colW = Math.min(cw * 1.15, fs * 8.5);
        const outX = colX + colW + fs * 3.2;
        P.text(ctx, 'c = ⟨n|ψ⟩', colX + colW / 2, gy - fs * 0.5, { font: mono(fs - 1), color: c.teal, align: 'center' });
        P.text(ctx, 'first rows of ' + qn + '|ψ⟩', outX + colW / 2, gy - fs * 0.5, { font: mono(fs - 1), color: c.coral, align: 'center' });
        for (let r = 0; r < n; r++) {
          const y = gy + ch * (r + 0.5) + fs * 0.35, zr = z[r], o = out[r];
          ctx.save(); ctx.fillStyle = c.teal; ctx.globalAlpha = 0.12; ctx.fillRect(colX, gy + ch * r + 2, colW, ch - 4); ctx.fillStyle = c.coral; ctx.fillRect(outX, gy + ch * r + 2, colW, ch - 4); ctx.restore();
          P.text(ctx, Math.hypot(zr[0], zr[1]) < 1e-9 ? '0' : fmtZ(zr[0], zr[1], 2), colX + colW / 2, y, { font: mono(fs - 0.5), color: c.fg, align: 'center' });
          P.text(ctx, Math.hypot(o[0], o[1]) < 5e-4 ? '0' : fmtZ(o[0], o[1], 2), outX + colW / 2, y, { font: mono(fs - 0.5), color: c.fg, align: 'center' });
        }
        P.text(ctx, '→', colX + colW + fs * 1.6, gy + ch * n / 2 + fs * 0.4, { font: lab(fs + 6), color: c.fg2, align: 'center' });
        // bottom lines
        const by = gy + ch * n + fs * 2.6;
        P.text(ctx, '⟨ψ|' + qn + '|ψ⟩ = Σ c*ₘ (' + qn + ')ₘₙ cₙ = ' + fmtZ(ev[0], ev[1], 3), pad, by, { font: mono(fs + 1), color: c.gold });
        P.text(ctx, herm ? 'This block equals its conjugate transpose: Q† = Q here.' : 'This block differs from its conjugate transpose: Q† ≠ Q.', pad, by + fs * 1.9, { font: lab(fs), color: herm ? c.good : c.bad });
        if (Math.abs(ev[1]) > 5e-4) P.text(ctx, 'An imaginary average: no list of measured numbers can have it.', pad, by + fs * 3.6, { font: lab(fs), color: c.fg2 });
        P.stamp(ctx, w, h, c, { size: big ? 15 : 11 });
        ro.set('ev', fmtZ(ev[0], ev[1], 3)); ro.set('herm', herm ? 'yes' : 'no'); ro.set('dev', num(dev, 3));
        dirty = false; lastMode = mode;
      }
      draw(); cv._lw = cv.w;
      if (!env.stage) env.loop(() => { if (dirty || env.mode() !== lastMode || cv.w !== cv._lw) { cv._lw = cv.w; draw(); } });
      return {
        set(p) {
          if (p.op && MOPS[p.op]) { st.op = p.op; if (S.op) S.op.set(p.op, true); }
          if (p.state && MSTATES2[p.state]) { st.state = p.state; if (S.state) S.state.set(p.state, true); }
          if (p.dagger !== undefined) { st.dagger = !!p.dagger; if (S.dag) S.dag.set(st.dagger, true); }
          dirty = true;
        },
        frame() { draw(); },
        destroy() {}
      };
    }
  });

  // ======================================================================
  // q3aSpread: a real two-by-two observable Q acting on a real unit state ψ at angle α. The arrow Qψ splits into a
  //            piece along ψ, of length ⟨Q⟩, and a piece perpendicular to ψ, of length σ_Q. The right panel plots σ_Q
  //            against α: it vanishes only when ψ lies along an eigenvector.
  // cfg: { q11, q22, q12, alpha (degrees) }
  // set({ q11, q22, q12, alpha })
  // ======================================================================
  const SPRE = {
    tilted: { label: 'Tilted eigenvectors', q: [2, 1, Math.sqrt(3) / 2] },
    diag: { label: 'Diagonal', q: [2, 0.5, 0] },
    negative: { label: 'One negative eigenvalue', q: [0.5, -1, 1] },
    multiple: { label: 'A multiple of the identity', q: [1.5, 1.5, 0] }
  };
  QM.sim('q3aSpread', {
    title: 'Which states have no spread?',
    tag: 'DETERMINATE STATES',
    mount(env, cfg) {
      const st = { q: [cfg.q11 !== undefined ? cfg.q11 : 2, cfg.q22 !== undefined ? cfg.q22 : 1, cfg.q12 !== undefined ? cfg.q12 : Math.sqrt(3) / 2], alpha: (cfg.alpha !== undefined ? cfg.alpha : 80) * PI / 180 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 1.0 });
      let dirty = true, lastMode = null;
      // eigenvalues (l1 ≥ l2) and the angle of the eigenvector for l1
      const eig = () => {
        const [a, d, b] = st.q, m = (a + d) / 2, r = Math.hypot((a - d) / 2, b);
        const th = r < 1e-12 ? 0 : 0.5 * Math.atan2(2 * b, a - d);
        return { l1: m + r, l2: m - r, th: ((th % PI) + PI) % PI, deg: r < 1e-12 };
      };
      const stats = al => {
        const [a, d, b] = st.q, p = [Math.cos(al), Math.sin(al)], Qp = [a * p[0] + b * p[1], b * p[0] + d * p[1]];
        const q = p[0] * Qp[0] + p[1] * Qp[1], perp = [Qp[0] - q * p[0], Qp[1] - q * p[1]];
        return { p: p, Qp: Qp, q: q, perp: perp, sig: Math.hypot(perp[0], perp[1]) };
      };
      const ctl = env.controls, S = {};
      if (!env.stage) {
        UI.select(ctl, { label: 'Start from', options: [['', 'Choose a matrix']].concat(Object.keys(SPRE).map(k => [k, SPRE[k].label])), value: '', onChange: v => { if (!SPRE[v]) return; st.q = SPRE[v].q.slice(); sync(); dirty = true; } });
        // Q12 steps by 0.01 so the label shows the true preset value (√3/2 reads 0.87, not a snapped 0.85)
        S.q = ['$Q_{11}$', '$Q_{22}$', '$Q_{12} = Q_{21}$'].map((lb, k) => UI.slider(ctl, { label: lb, min: k === 2 ? -1.5 : -2, max: k === 2 ? 1.5 : 3, step: k === 2 ? 0.01 : 0.05, value: st.q[k], fmt: v => v.toFixed(2), onInput: v => { st.q[k] = v; dirty = true; } }));
        S.al = UI.slider(ctl, { label: 'State angle $\\alpha$, with $\\ket{\\psi} = \\cos\\alpha\\ket{1} + \\sin\\alpha\\ket{2}$', min: 0, max: PI, step: 0.002, value: st.alpha, fmt: v => Math.round(v * 180 / PI) + '°', onInput: v => { st.alpha = v; dirty = true; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'ψ → eigenvector 1', onClick: () => { st.alpha = eig().th; sync(); dirty = true; } });
        UI.button(row, { label: 'ψ → eigenvector 2', onClick: () => { st.alpha = (eig().th + PI / 2) % PI; sync(); dirty = true; } });
      }
      function sync() { if (!S.q) return; S.q.forEach((s, k) => s.set(st.q[k], true)); S.al.set(st.alpha, true); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'q', label: '$\\expval{Q}$' }, { key: 's', label: '$\\sigma_Q$' }, { key: 'l1', label: '$\\lambda_1$' }, { key: 'l2', label: '$\\lambda_2$' }]);
      function draw() {
        fit(cv, env);
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, big = env.stage, fs = big ? 19 : (w < 560 ? 10.5 : 12.5);
        const pad = big ? 24 : 12, narrow = w / h < 1.4;
        const side = narrow ? Math.min(w - 2 * pad, h * 0.6) : Math.min(h - 2 * pad, w * 0.52);
        const E = eig(), S0 = stats(st.alpha);
        const maxL = Math.max(1.25, Math.abs(E.l1), Math.abs(E.l2));
        const cx = pad + side / 2, cy = pad + side / 2, u = side * 0.42 / maxL;
        const X = v => cx + v[0] * u, Y = v => cy - v[1] * u;
        // unit circle, axes, eigen-directions
        ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, u, 0, TAU); ctx.stroke(); ctx.restore();
        const L = side * 0.48;
        if (!E.deg) [[E.th, c.purple, 'λ₁ = ' + num(E.l1, 2)], [E.th + PI / 2, c.teal, 'λ₂ = ' + num(E.l2, 2)]].forEach(([t, col, lb]) => {
          const d = [Math.cos(t), Math.sin(t)];
          ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.5; ctx.lineWidth = big ? 2 : 1.5; ctx.beginPath(); ctx.moveTo(cx - d[0] * L, cy + d[1] * L); ctx.lineTo(cx + d[0] * L, cy - d[1] * L); ctx.stroke(); ctx.restore();
          const sgn = d[1] < -1e-9 ? -1 : 1;
          P.text(ctx, lb, cx + sgn * d[0] * L * 0.98, cy - sgn * d[1] * L * 0.98 - fs * 0.5, { font: mono(fs - 1), color: col, align: sgn * d[0] >= 0 ? 'right' : 'left' });
        });
        else P.text(ctx, 'every direction is an eigenvector (λ = ' + num(E.l1, 2) + ')', cx, pad + fs, { font: lab(fs), color: c.purple, align: 'center' });
        // the along piece, the perpendicular piece, ψ and Qψ
        const along = [S0.q * S0.p[0], S0.q * S0.p[1]];
        ctx.save(); ctx.strokeStyle = c.gold; ctx.globalAlpha = 0.35; ctx.lineWidth = big ? 12 : 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(X(along), Y(along)); ctx.stroke(); ctx.restore();
        if (S0.sig * u > 3) {
          P.arrow(ctx, X(along), Y(along), X(S0.Qp), Y(S0.Qp), { color: c.sky, width: big ? 3.5 : 2.8 });
          if (S0.sig * u > 18) {
            const k = fs * 0.75, a = [-S0.p[0] * Math.sign(S0.q || 1), -S0.p[1] * Math.sign(S0.q || 1)], b = [S0.perp[0] / S0.sig, S0.perp[1] / S0.sig];
            const p0 = [X(along), Y(along)];
            ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p0[0] + a[0] * k, p0[1] - a[1] * k); ctx.lineTo(p0[0] + (a[0] + b[0]) * k, p0[1] - (a[1] + b[1]) * k); ctx.lineTo(p0[0] + b[0] * k, p0[1] - b[1] * k); ctx.stroke(); ctx.restore();
          }
        }
        P.arrow(ctx, cx, cy, X(S0.Qp), Y(S0.Qp), { color: c.coral, width: big ? 3.5 : 2.8 });
        P.arrow(ctx, cx, cy, X(S0.p), Y(S0.p), { color: c.gold, width: big ? 4 : 3 });
        const lbl = (txt, v, col, off, side) => { const n = Math.hypot(v[0], v[1]) || 1, e = [v[0] / n, v[1] / n]; P.text(ctx, txt, X(v) + e[0] * off - side * e[1] * fs * 1.3, Y(v) - e[1] * off - side * e[0] * fs * 1.3 + fs * 0.35, { font: lab(fs + 1), color: col, align: 'center' }); };
        lbl('ψ', S0.p, c.gold, fs * 0.3, 1); lbl('Qψ', S0.Qp, c.coral, fs * 1.5, 0);
        // right: sigma against the angle
        const gx = narrow ? pad + fs * 3 : pad + side + fs * 4, gy = narrow ? pad + side + fs * 2.5 : pad + fs * 3;
        const gw = narrow ? w - gx - pad : w - gx - pad - fs, gh = narrow ? h - gy - fs * 3 : side * 0.5;
        const sMax = Math.max(0.5, Math.abs(E.l1 - E.l2) / 2) * 1.15;
        const G = P.frame(gx, gy, gw, gh, [0, 180], [0, sMax]);
        P.grid(ctx, G, c, { font: fs - 1, ny: 3, xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
        const xs = [], ys = [];
        for (let i = 0; i <= 360; i++) { const a = i / 2; xs.push(a); ys.push(Math.abs(E.l1 - E.l2) / 2 * Math.abs(Math.sin(2 * (a * PI / 180 - E.th)))); }
        P.path(ctx, G, xs, ys, { color: c.sky, width: big ? 3 : 2.4 });
        if (!E.deg) [[E.th, c.purple], [(E.th + PI / 2) % PI, c.teal]].forEach(([t, col]) => P.vline(ctx, G, t * 180 / PI, { color: col, width: 1.5, alpha: 0.8 }));
        const ad = st.alpha * 180 / PI;
        P.dot(ctx, G.X(ad), G.Y(S0.sig), { r: big ? 7 : 5, color: c.gold, ring: c.bg });
        P.text(ctx, 'spread σ against the state angle α', G.x, G.y - fs * 0.8, { font: lab(fs), color: c.fg2 });
        const ty = G.y + G.h + fs * 3.6;
        P.text(ctx, '⟨Q⟩ = ' + num(S0.q, 3) + '  (length of the gold band)', G.x, ty, { font: mono(fs), color: c.gold });
        P.text(ctx, 'σ = ' + num(S0.sig, 3) + '  (length of the blue arrow)', G.x, ty + fs * 1.6, { font: mono(fs), color: c.sky });
        if (S0.sig < 5e-3) P.text(ctx, 'ψ is an eigenvector: Qψ = ' + num(S0.q, 2) + ' ψ, a determinate state.', G.x, ty + fs * 3.4, { font: lab(fs), color: c.good });
        P.stamp(ctx, w, h, c, { size: big ? 15 : 11 });
        ro.set('q', num(S0.q, 3)); ro.set('s', num(S0.sig, 3)); ro.set('l1', num(E.l1, 3)); ro.set('l2', num(E.l2, 3));
        dirty = false; lastMode = mode;
      }
      draw(); cv._lw = cv.w;
      if (!env.stage) env.loop(() => { if (dirty || env.mode() !== lastMode || cv.w !== cv._lw) { cv._lw = cv.w; draw(); } });
      return {
        set(p) {
          if (p.q11 !== undefined) st.q[0] = p.q11;
          if (p.q22 !== undefined) st.q[1] = p.q22;
          if (p.q12 !== undefined) st.q[2] = p.q12;
          if (p.alpha !== undefined) st.alpha = p.alpha * PI / 180;
          sync(); dirty = true;
        },
        frame() { draw(); },
        destroy() {}
      };
    }
  });
})();
