/* Unit 3 simulations. Natural units: ħ = m = 1.
   hermitian — a 2×2 or 3×3 Hermitian matrix explorer: eigenvalues, eigenvectors, measurement probabilities,
               the expectation value as a balance point, and the spectral decomposition.
   measure   — repeated measurements of x, p, or E on identically prepared states in the infinite well
               (ensemble mode), and collapse under successive measurements on one system (sequence mode). */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const EIG = ['purple', 'teal', 'coral'];
  const SUB = ['₁', '₂', '₃'];

  // ---------- small complex helpers on {re, im} ----------
  const Z = {
    add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
    mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
    conj: a => ({ re: a.re, im: -a.im }),
    abs2: a => a.re * a.re + a.im * a.im,
    scale: (a, s) => ({ re: a.re * s, im: a.im * s }),
    expi: t => ({ re: Math.cos(t), im: Math.sin(t) })
  };
  const inner = (u, v) => { let re = 0, im = 0; for (let k = 0; k < u.length; k++) { re += u[k].re * v[k].re + u[k].im * v[k].im; im += u[k].re * v[k].im - u[k].im * v[k].re; } return { re: re, im: im }; };
  const matVec = (H, v) => H.map(row => row.reduce((s, h, j) => Z.add(s, Z.mul(h, v[j])), { re: 0, im: 0 }));
  const normalize = v => { const s = Math.sqrt(v.reduce((a, z) => a + Z.abs2(z), 0)); return s > 1e-12 ? v.map(z => Z.scale(z, 1 / s)) : v.map((z, k) => ({ re: k === 0 ? 1 : 0, im: 0 })); };
  const fmtN = (v, d) => { const s = (Math.abs(v) < 0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? 0 : v).toFixed(d === undefined ? 2 : d); return s; };
  const minus = s => s.replace(/^-/, '−');
  // complex number as text; tex = true gives KaTeX source
  function fmtZ(z, d, tex) {
    d = d === undefined ? 2 : d;
    const eps = 0.5 * Math.pow(10, -d);
    const re = Math.abs(z.re) < eps ? 0 : z.re, im = Math.abs(z.im) < eps ? 0 : z.im;
    const m = tex ? '-' : '−';
    if (im === 0) return tex ? fmtN(re, d) : minus(fmtN(re, d));
    const ims = Math.abs(im).toFixed(d) + 'i';
    if (re === 0) return (im < 0 ? m : '') + ims;
    return (tex ? fmtN(re, d) : minus(fmtN(re, d))) + (im < 0 ? ' ' + m + ' ' : ' + ') + ims;
  }
  function txt(ctx, s, x, y, o) {
    o = o || {};
    const f = o.font === 'mono' ? P.fonts.mono(o.size) : o.font === 'body' ? P.fonts.body(o.size) : P.fonts.label(o.size);
    P.text(ctx, s, x, y, { size: o.size, color: o.color, align: o.align, baseline: o.baseline || 'middle', font: f, alpha: o.alpha });
  }
  function wrapText(ctx, s, x, y, maxW, lh, o) {
    ctx.save(); ctx.font = P.fonts.label(o.size);
    const words = s.split(' '); let lineS = '', yy = y;
    words.forEach(wd => { const t = lineS ? lineS + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && lineS) { txt(ctx, lineS, x, yy, o); lineS = wd; yy += lh; } else lineS = t; });
    if (lineS) txt(ctx, lineS, x, yy, o);
    ctx.restore();
  }
  function line(ctx, x1, y1, x2, y2, col, w, a) { ctx.save(); ctx.globalAlpha = a === undefined ? 1 : a; ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); }

  // ======================================================================
  // hermitian — matrix explorer
  // cfg: { dim: 2|3, preset, diag: [..], off: [[re, im], ...] (12 | 12, 13, 23), real: bool (hide imaginary parts),
  //        alpha, phi (2×2 state ψ = (cos α, e^{iφ} sin α)), mags, phases (3×3 state), showH, info: bool (math panel) }
  // set({ preset, diag, off, alpha, phi, mags, phases, showH, measure, snap: i, force: i,
  //       tween: { key: target, ... }, at: cue, dur })   tween keys: alpha, phi, d0..d2, o0r, o0i, o1r, o1i, o2r, o2i
  // ======================================================================
  const HPRE = {
    2: {
      real: { label: 'Real symmetric', d: [1.4, -0.4], o: [[1.2, 0]] },
      diag: { label: 'Diagonal', d: [1.5, -0.5], o: [[0, 0]] },
      sx: { label: 'Pauli x', d: [0, 0], o: [[1, 0]] },
      sy: { label: 'Pauli y', d: [0, 0], o: [[0, -1]] },
      sz: { label: 'Pauli z', d: [1, -1], o: [[0, 0]] },
      complex: { label: 'Complex coupling', d: [1, -0.5], o: [[0.6, -0.5]] }
    },
    3: {
      chain: { label: 'Chain of three', d: [0, 0, 0], o: [[1, 0], [0, 0], [1, 0]] },
      degenerate: { label: 'Degenerate pair', d: [2, 2, 2], o: [[1, 0], [1, 0], [1, 0]] },
      diag3: { label: 'Diagonal', d: [-1, 0.5, 2], o: [[0, 0], [0, 0], [0, 0]] },
      complex3: { label: 'Complex 3 × 3', d: [1, 0, -1], o: [[0.5, 0.8], [0.4, 0], [0.7, 0.3]] }
    }
  };
  const OFFIDX = { 2: [[0, 1]], 3: [[0, 1], [0, 2], [1, 2]] };

  QM.sim('hermitian', {
    title: 'Hermitian matrix explorer',
    tag: 'OBSERVABLES AS MATRICES',
    mount(env, cfg) {
      const st = {
        n: cfg.dim === 3 ? 3 : 2,
        preset: cfg.preset || null,
        d: null, o: null,
        realOnly: cfg.real !== undefined ? !!cfg.real : (cfg.dim !== 3),
        alpha: cfg.alpha !== undefined ? cfg.alpha : 0.3 * PI, phi: cfg.phi || 0,
        mags: (cfg.mags || [1, 0.7, 0.5]).slice(), phases: (cfg.phases || [0, 0.6, 2.2]).slice(),
        showH: !!cfg.showH, flash: null, tw: [], last: null
      };
      function loadPreset(name) {
        const set = HPRE[st.n];
        const p = set[name] || set[Object.keys(set)[0]];
        st.preset = set[name] ? name : Object.keys(set)[0];
        st.d = p.d.slice(); st.o = p.o.map(z => z.slice());
      }
      if (cfg.diag && cfg.off) { st.d = cfg.diag.slice(); st.o = cfg.off.map(z => z.slice()); st.preset = cfg.preset || 'custom'; }
      else loadPreset(st.preset || (st.n === 3 ? 'chain' : 'real'));

      // ---------- linear algebra ----------
      let H = null, lam = [], vec = [], prevVec = null, psi = null, cc = [], pp = [], Hpsi = null, expH = 0, direct = 0, sigH = 0;
      function buildH() {
        const n = st.n;
        H = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => ({ re: i === j ? st.d[i] : 0, im: 0 })));
        OFFIDX[n].forEach(([i, j], k) => { const z = st.o[k]; H[i][j] = { re: z[0], im: z[1] }; H[j][i] = { re: z[0], im: -z[1] }; });
      }
      function psiVec() {
        if (st.n === 2) return [{ re: Math.cos(st.alpha), im: 0 }, { re: Math.sin(st.alpha) * Math.cos(st.phi), im: Math.sin(st.alpha) * Math.sin(st.phi) }];
        return normalize(st.mags.map((m, k) => ({ re: m * Math.cos(st.phases[k]), im: m * Math.sin(st.phases[k]) })));
      }
      function compute() {
        buildH();
        const n = st.n;
        const r = N.eigHerm(H.map(row => row.map(z => z.re)), H.map(row => row.map(z => z.im)));
        lam = r.values.slice();
        vec = r.vectors.map((v, i) => {
          let w = v.re.map((x, k) => ({ re: x, im: v.im[k] }));
          if (prevVec && prevVec[i] && prevVec[i].length === n) {
            const ov = inner(prevVec[i], w), m = Math.hypot(ov.re, ov.im);
            if (m > 0.2) return w.map(z => Z.mul(z, { re: ov.re / m, im: -ov.im / m }));
          }
          let km = 0; w.forEach((z, k) => { if (Z.abs2(z) > Z.abs2(w[km]) + 1e-9) km = k; });
          const m = Math.hypot(w[km].re, w[km].im) || 1;
          return w.map(z => Z.mul(z, { re: w[km].re / m, im: -w[km].im / m }));
        });
        prevVec = vec.map(v => v.map(z => ({ re: z.re, im: z.im })));
        psi = psiVec();
        cc = vec.map(v => inner(v, psi));
        pp = cc.map(Z.abs2);
        Hpsi = matVec(H, psi);
        const d = inner(psi, Hpsi);
        direct = d.re;
        expH = lam.reduce((s, l, i) => s + l * pp[i], 0);
        sigH = Math.sqrt(Math.max(0, lam.reduce((s, l, i) => s + l * l * pp[i], 0) - expH * expH));
        infoDirty = true;
      }
      const isReal = () => st.o.every(z => Math.abs(z[1]) < 1e-9);
      const geomView = () => st.n === 2 && isReal() && Math.abs(Math.sin(st.phi)) < 1e-6;
      function setFromVec(v) {
        let k0 = 0; v.forEach((z, k) => { if (Z.abs2(v[k0]) < 1e-10 && Z.abs2(z) > 1e-10) k0 = k; });
        const th = Math.atan2(v[k0].im, v[k0].re), rot = Z.expi(-th);
        const w = v.map(z => Z.mul(z, rot));
        if (st.n === 2) {
          const a0 = w[0].re;
          if (Math.abs(w[1].im) < 1e-7) { st.alpha = Math.atan2(w[1].re, Math.max(0, a0)); if (st.alpha < 0) st.alpha += PI; if (st.alpha > PI) st.alpha -= PI; st.phi = 0; }
          else { st.alpha = Math.atan2(Math.hypot(w[1].re, w[1].im), Math.hypot(w[0].re, w[0].im)); st.phi = ((Math.atan2(w[1].im, w[1].re) % (2 * PI)) + 2 * PI) % (2 * PI); }
        } else {
          st.mags = w.map(z => Math.hypot(z.re, z.im));
          st.phases = w.map(z => ((Math.atan2(z.im, z.re) % (2 * PI)) + 2 * PI) % (2 * PI));
        }
      }
      let rng = U.rng(cfg.seed || 20261009);
      function measure(force) {
        const cdf = N.cdf(pp);
        const i = force !== undefined ? force : N.sampleIndex(cdf, env.stage ? rng : Math.random);
        setFromVec(vec[i]);
        st.last = i;
        st.flash = { text: 'Result λ' + SUB[i] + ' = ' + minus(fmtN(lam[i])) + '. The state is now e' + SUB[i] + '.', t: 3 };
        compute(); syncState();
      }

      // ---------- controls (page only) ----------
      const ctl = env.controls;
      const S = {};
      function buildControls() {
        if (env.stage) return;
        ctl.innerHTML = '';
        UI.seg(ctl, { label: 'Size', options: [['2', '2 × 2'], ['3', '3 × 3']], value: String(st.n), onChange: v => { st.n = +v; prevVec = null; loadPreset(st.n === 3 ? 'chain' : 'real'); if (st.n === 3) st.realOnly = false; buildControls(); buildReadouts(); compute(); } });
        S.preset = UI.select(ctl, { label: 'Preset', options: Object.keys(HPRE[st.n]).map(k => [k, HPRE[st.n][k].label]).concat(st.preset === 'custom' ? [['custom', 'Custom']] : []), value: st.preset, onChange: v => { if (v === 'custom') return; prevVec = null; loadPreset(v); if (!isReal()) { st.realOnly = false; if (S.real) S.real.set(false, true); } syncMatrix(); compute(); } });
        S.real = UI.toggle(ctl, { label: 'Real entries only', value: st.realOnly, onChange: v => { st.realOnly = v; if (v) { st.o.forEach(z => { z[1] = 0; }); if (st.n === 2) st.phi = 0; } syncMatrix(); syncState(); compute(); } });
        UI.heading(ctl, 'Matrix entries');
        S.d = st.d.map((v, i) => UI.slider(ctl, { label: '$H_{' + (i + 1) + (i + 1) + '}$', min: -3, max: 3, step: 0.05, value: v, onInput: x => { st.d[i] = x; custom(); compute(); } }));
        S.o = OFFIDX[st.n].map(([i, j], k) => ({
          re: UI.slider(ctl, { label: '$\\operatorname{Re} H_{' + (i + 1) + (j + 1) + '}$', min: -2, max: 2, step: 0.05, value: st.o[k][0], onInput: x => { st.o[k][0] = x; custom(); compute(); } }),
          im: UI.slider(ctl, { label: '$\\operatorname{Im} H_{' + (i + 1) + (j + 1) + '}$', min: -2, max: 2, step: 0.05, value: st.o[k][1], onInput: x => { st.o[k][1] = x; custom(); compute(); } })
        }));
        UI.heading(ctl, 'State');
        if (st.n === 2) {
          S.alpha = UI.slider(ctl, { label: 'State angle $\\alpha$', min: 0, max: PI, step: 0.005, value: st.alpha, fmt: v => Math.round(v * 180 / PI) + '°', onInput: x => { st.alpha = x; compute(); } });
          S.phi = UI.slider(ctl, { label: 'Relative phase $\\varphi$', min: 0, max: 2 * PI, step: 0.01, value: st.phi, fmt: v => (v / PI).toFixed(2) + 'π', onInput: x => { st.phi = x; compute(); } });
          UI.msg(ctl, '$\\ket{\\psi} = \\cos\\alpha\\,\\ket{1} + e^{i\\varphi}\\sin\\alpha\\,\\ket{2}$');
        } else {
          S.mags = st.mags.map((m, k) => UI.slider(ctl, { label: 'Weight on $\\ket{' + (k + 1) + '}$', min: 0, max: 1, step: 0.01, value: m, onInput: x => { st.mags[k] = x; compute(); } }));
          S.phases = [1, 2].map(k => UI.slider(ctl, { label: 'Phase of $\\ket{' + (k + 1) + '}$', min: 0, max: 2 * PI, step: 0.01, value: st.phases[k], fmt: v => (v / PI).toFixed(2) + 'π', onInput: x => { st.phases[k] = x; compute(); } }));
          UI.msg(ctl, 'Weights are rescaled so that $\\braket{\\psi}{\\psi} = 1$.');
        }
        S.showH = UI.toggle(ctl, { label: 'Show $H\\ket{\\psi} = \\sum_i \\lambda_i c_i \\ket{e_i}$', value: st.showH, onChange: v => { st.showH = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Measure H', kind: 'primary', onClick: () => measure() });
        for (let i = 0; i < st.n; i++) UI.button(row, { label: 'ψ → e' + SUB[i], onClick: () => { setFromVec(vec[i]); compute(); syncState(); } });
        syncMatrix();
      }
      function custom() { if (st.preset !== 'custom') { st.preset = 'custom'; if (S.preset) { const sel = S.preset.input; if (![...sel.options].some(o => o.value === 'custom')) sel.appendChild(QM.h('option', { value: 'custom', text: 'Custom' })); sel.value = 'custom'; } } }
      function syncMatrix() {
        if (!S.d) return;
        S.d.forEach((s, i) => s.set(st.d[i], true));
        S.o.forEach((s, k) => { s.re.set(st.o[k][0], true); s.im.set(st.o[k][1], true); s.im.el.hidden = st.realOnly; });
        if (S.phi) S.phi.el.hidden = st.realOnly;
        if (S.preset && st.preset !== 'custom') S.preset.input.value = st.preset;
      }
      function syncState() {
        if (!S.d) return;
        if (st.n === 2) { S.alpha.set(st.alpha, true); S.phi.set(st.phi, true); if (st.realOnly && Math.abs(Math.sin(st.phi)) > 1e-6) { st.realOnly = false; S.real.set(false, true); syncMatrix(); } }
        else { S.mags.forEach((s, k) => s.set(st.mags[k], true)); S.phases.forEach((s, k) => s.set(st.phases[k + 1], true)); }
      }
      let ro = null;
      function buildReadouts() {
        env.readoutsEl.innerHTML = '';
        const items = [];
        for (let i = 0; i < st.n; i++) items.push({ key: 'l' + i, label: '$\\lambda_' + (i + 1) + '$' });
        for (let i = 0; i < st.n; i++) items.push({ key: 'p' + i, label: '$p_' + (i + 1) + ' = |\\langle e_' + (i + 1) + '|\\psi\\rangle|^2$' });
        items.push({ key: 'e', label: '$\\sum_i \\lambda_i p_i$' }, { key: 'dir', label: '$\\langle\\psi|H|\\psi\\rangle$' }, { key: 's', label: '$\\sigma_H$' });
        ro = UI.readouts(env.readoutsEl, items);
      }
      buildReadouts();
      buildControls();

      // ---------- math panel (KaTeX) ----------
      const info = QM.h('div', { class: 'sim-msg' });
      let infoDirty = true;
      if (cfg.info !== false) {
        if (env.stage) { Object.assign(info.style, { position: 'absolute', right: '28px', top: '4px', fontSize: '21px', color: '#F8F8F8', textAlign: 'right', lineHeight: '1.5', pointerEvents: 'none' }); env.root.appendChild(info); }
        else { Object.assign(info.style, { padding: '4px 20px 12px', fontSize: '15px', lineHeight: '1.5', display: 'flex', flexWrap: 'wrap', gap: '10px 30px', alignItems: 'center' }); env.legendEl.appendChild(info); }
      }
      let infoHTML = '';
      function setInfo(html) { if (html !== infoHTML) { info.innerHTML = html; infoHTML = html; } }
      function pm(rows) { return '\\begin{pmatrix}' + rows.map(r => r.join(' & ')).join(' \\\\ ') + '\\end{pmatrix}'; }
      function renderInfo() {
        if (cfg.info === false) return;
        infoDirty = false;
        const n = st.n;
        const Ht = 'H = ' + pm(H.map(row => row.map(z => fmtZ(z, 2, true))));
        const lamT = '(' + lam.map((l, i) => '\\lambda_' + (i + 1)).join(',\\ ') + ') = (' + lam.map(l => fmtN(l)).join(',\\ ') + ')';
        const eigs = '\\big(' + lam.map((l, i) => '\\ket{e_' + (i + 1) + '}').join('\\ ') + '\\big) = ' + pm(Array.from({ length: n }, (_, r) => vec.map(v => fmtZ(v[r], 2, true))));
        const coef = (l, i) => (i === 0 ? fmtN(l) : (l < 0 ? ' - ' + fmtN(-l) : ' + ' + fmtN(l)));
        let spec = 'H = ' + lam.map((l, i) => coef(l, i) + '\\,\\ket{e_' + (i + 1) + '}\\!\\bra{e_' + (i + 1) + '}').join('');
        if (n === 2 && !env.stage) spec += ' = ' + lam.map((l, i) => coef(l, i) + pm(vec[i].map(a => vec[i].map(b => fmtZ(Z.mul(a, Z.conj(b)), 2, true))))).join('');
        if (env.stage) { setInfo('<div>' + QM.tex(Ht, false) + '</div><div style="margin-top:6px">' + QM.tex(lam.map((l, i) => '\\lambda_' + (i + 1) + ' = ' + fmtN(l)).join(',\\ \\ '), false) + '</div>'); return; }
        const blk = t => '<div style="min-width:0">' + QM.tex(t, false) + '</div>';
        const ex = '\\langle H\\rangle = \\sum_i \\lambda_i p_i = ' + lam.map((l, i) => (i === 0 ? '' : ' + ') + '(' + fmtN(l) + ')(' + fmtN(pp[i]) + ')').join('') + ' = ' + fmtN(expH);
        setInfo(blk(Ht) + blk(lamT) + blk(eigs) + blk(spec) + blk(ex));
      }

      // ---------- drawing ----------
      let unit = null, lr = null;
      function drawGeometry(ctx, c, X0, Y0, W0, H0, fs, dt) {
        const cxp = X0 + W0 / 2, cyp = Y0 + H0 / 2 + fs * 0.4;
        const R = Math.min(W0, H0) * 0.34;
        const lamMax = Math.max(1, Math.abs(lam[0]), Math.abs(lam[1]));
        const target = st.showH ? R / lamMax : R;
        unit = (unit === null || env.stage) ? target : unit + (target - unit) * Math.min(1, dt * 6);
        const Sx = (x, y) => [cxp + x * unit, cyp - y * unit];
        const ext = 1.3 * R / unit;
        // unit circle and standard axes
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cxp, cyp, unit, 0, 2 * PI); ctx.stroke(); ctx.restore();
        line(ctx, ...Sx(-ext, 0), ...Sx(ext, 0), c.grid, 1.2);
        line(ctx, ...Sx(0, -ext), ...Sx(0, ext), c.grid, 1.2);
        txt(ctx, '|1⟩', Sx(ext, 0)[0] + 6, Sx(ext, 0)[1], { size: fs, color: c.fg3, font: 'mono', align: 'left' });
        txt(ctx, '|2⟩', Sx(0, ext)[0], Sx(0, ext)[1] - fs * 0.8, { size: fs, color: c.fg3, font: 'mono', align: 'center' });
        const e = vec.map(v => [v[0].re, v[1].re]);
        const ps = [psi[0].re, psi[1].re];
        // eigen axes
        e.forEach((v, i) => {
          const col = c[EIG[i]];
          line(ctx, ...Sx(-ext * v[0], -ext * v[1]), ...Sx(ext * v[0], ext * v[1]), col, env.stage ? 2.2 : 1.8, 0.8);
          const [lx, ly] = Sx((ext + 0.02) * v[0], (ext + 0.02) * v[1]);
          const ax = v[0] >= 0 ? 'left' : 'right';
          txt(ctx, 'e' + SUB[i], lx + (v[0] >= 0 ? 7 : -7), ly - (v[1] >= 0 ? fs * 0.55 : -fs * 0.55), { size: fs + 2, color: col, align: ax });
        });
        // projections
        const tip = Sx(ps[0], ps[1]);
        e.forEach((v, i) => {
          const ci = cc[i].re, foot = Sx(ci * v[0], ci * v[1]);
          line(ctx, tip[0], tip[1], foot[0], foot[1], c.fg3, 1, 0.9);
          ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = c[EIG[i]]; ctx.lineWidth = env.stage ? 8 : 6; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.lineTo(foot[0], foot[1]); ctx.stroke(); ctx.restore();
        });
        if (st.showH) {
          // image of the unit circle
          ctx.save(); ctx.strokeStyle = c.coral; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let k = 0; k <= 120; k++) { const t = 2 * PI * k / 120, v = [Math.cos(t), Math.sin(t)]; const hv = [H[0][0].re * v[0] + H[0][1].re * v[1], H[1][0].re * v[0] + H[1][1].re * v[1]]; const [x, y] = Sx(hv[0], hv[1]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke(); ctx.restore();
          const parts = e.map((v, i) => [lam[i] * cc[i].re * v[0], lam[i] * cc[i].re * v[1]]);
          const hp = [Hpsi[0].re, Hpsi[1].re];
          parts.forEach((q, i) => { const a = Sx(q[0], q[1]); if (Math.hypot(a[0] - cxp, a[1] - cyp) > 10) P.arrow(ctx, cxp, cyp, a[0], a[1], { color: c[EIG[i]], width: env.stage ? 3 : 2.4 }); line(ctx, a[0], a[1], ...Sx(hp[0], hp[1]), c[EIG[1 - i]], 1.2, 0.6); });
          const b = Sx(hp[0], hp[1]);
          P.arrow(ctx, cxp, cyp, b[0], b[1], { color: c.coral, width: env.stage ? 3.5 : 3 });
          const nh = Math.hypot(hp[0], hp[1]) || 1;
          txt(ctx, 'Hψ', b[0] + hp[0] / nh * fs * 1.1, b[1] - hp[1] / nh * fs * 1.1, { size: fs + 1, color: c.coral, align: 'center' });
        }
        P.arrow(ctx, cxp, cyp, tip[0], tip[1], { color: c.gold, width: env.stage ? 4 : 3 });
        P.dot(ctx, tip[0], tip[1], { r: env.stage ? 6 : 4.5, color: c.gold, ring: c.bg });
        const nr = Math.hypot(ps[0], ps[1]) || 1;
        txt(ctx, 'ψ', tip[0] + ps[0] / nr * fs * 1.2, tip[1] - ps[1] / nr * fs * 1.2, { size: fs + 3, color: c.gold, align: 'center' });
      }
      function drawPhasors(ctx, c, X0, Y0, W0, H0, fs) {
        const n = st.n;
        const rows = [
          { title: 'components in the standard basis', z: psi, col: () => c.gold, lab: k => '⟨' + (k + 1) + '|ψ⟩' },
          { title: 'components in the eigenbasis of H', z: cc, col: k => c[EIG[k]], lab: k => '⟨e' + SUB[k] + '|ψ⟩' }
        ];
        const r = Math.min(W0 / (n * 3.1), H0 / 7.4);
        rows.forEach((row, ri) => {
          const yc = Y0 + H0 * (ri === 0 ? 0.26 : 0.74);
          txt(ctx, row.title, X0 + W0 / 2, yc - r - fs * 1.2, { size: fs, color: c.fg2, align: 'center' });
          for (let k = 0; k < n; k++) {
            const xc = X0 + W0 * (k + 0.5) / n, z = row.z[k];
            ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(xc, yc, r, 0, 2 * PI); ctx.stroke(); ctx.restore();
            line(ctx, xc - r, yc, xc + r, yc, c.grid, 1);
            const m = Math.hypot(z.re, z.im);
            if (m > 0.01) P.arrow(ctx, xc, yc, xc + r * z.re, yc - r * z.im, { color: row.col(k), width: env.stage ? 3 : 2.4, head: Math.max(6, Math.min(12, r * m * 0.45)) });
            else P.dot(ctx, xc, yc, { r: 2.5, color: row.col(k), ring: false });
            txt(ctx, row.lab(k), xc, yc + r + fs * 0.95, { size: fs, color: row.col(k), font: 'mono', align: 'center' });
            txt(ctx, fmtN(m * m), xc, yc + r + fs * 2.2, { size: fs - 1, color: c.fg3, font: 'mono', align: 'center' });
          }
        });
      }
      function drawSpectrum(ctx, c, X0, Y0, W0, H0, fs, dt) {
        const tgt = Math.max(1.5, 1.25 * Math.max(...lam.map(Math.abs)), 1.05 * (Math.abs(expH) + sigH));
        lr = (lr === null || env.stage) ? tgt : lr + (tgt - lr) * Math.min(1, dt * 4);
        const padL = fs * 2.6;
        const F = P.frame(X0 + padL, Y0 + fs * 3.2, W0 - padL, H0 - fs * 7.6, [-lr, lr], [0, 1.12]);
        txt(ctx, (W0 < 260 ? '' : 'outcome probabilities  ') + 'pᵢ = |⟨eᵢ|ψ⟩|²', X0 + padL, Y0 + fs * 0.4, { size: fs, color: c.fg2, align: 'left' });
        txt(ctx, '⟨H⟩ = ' + minus(fmtN(expH)) + '    σ_H = ' + fmtN(sigH), X0 + padL, Y0 + fs * 1.85, { size: fs, color: c.gold, font: 'mono', align: 'left' });
        P.grid(ctx, F, c, { font: fs - 1, yticks: [0, 0.5, 1], xticks: false });
        // eigenvalue axis
        const yA = F.Y(0);
        const bw = env.stage ? 30 : Math.max(12, Math.min(22, W0 / 16));
        // group degenerate eigenvalues so their bars stack
        const groups = [];
        lam.forEach((l, i) => { const g = groups.find(gr => Math.abs(gr.l - l) < 1e-6); if (g) g.ids.push(i); else groups.push({ l: l, ids: [i] }); });
        groups.forEach(g => {
          let y = yA;
          const x = F.X(g.l);
          g.ids.forEach(i => { const hgt = yA - F.Y(pp[i]); ctx.fillStyle = c[EIG[i]]; ctx.fillRect(x - bw / 2, y - hgt, bw, hgt); y -= hgt; });
          const tot = g.ids.reduce((s, i) => s + pp[i], 0);
          txt(ctx, fmtN(tot), x, F.Y(tot) - fs * 0.8, { size: fs, color: c.fg, font: 'mono', align: 'center' });
        });
        // labels under the axis: eigenvalues
        let lastX = -1e9, row = 0;
        groups.forEach(g => {
          const x = F.X(g.l);
          line(ctx, x, yA, x, yA + 6, c.axis, 1);
          const lab = g.ids.map(i => 'λ' + SUB[i]).join(' = ') + ' = ' + minus(fmtN(g.l));
          const wl = lab.length * (fs - 1) * 0.62;
          row = x - lastX < wl + 8 ? 1 - row : 0;
          lastX = x;
          txt(ctx, lab, x, yA + fs * (1.15 + 1.15 * row), { size: fs - 1, color: c[EIG[g.ids[0]]], font: 'mono', align: 'center' });
        });
        // the balance point
        const xm = F.X(expH), yt = yA + fs * 2.9;
        const ts = env.stage ? 13 : 9;
        const sl = F.X(expH - sigH), sr = F.X(expH + sigH);
        line(ctx, sl, yt + ts, sr, yt + ts, c.gold, env.stage ? 3 : 2.2);
        line(ctx, sl, yt + ts - 5, sl, yt + ts + 5, c.gold, 1.6); line(ctx, sr, yt + ts - 5, sr, yt + ts + 5, c.gold, 1.6);
        ctx.save(); ctx.fillStyle = c.gold; ctx.beginPath(); ctx.moveTo(xm, yt - ts * 0.4); ctx.lineTo(xm - ts, yt + ts); ctx.lineTo(xm + ts, yt + ts); ctx.closePath(); ctx.fill(); ctx.restore();
        line(ctx, xm, F.y, xm, yA, c.gold, 1.2, 0.6);
      }
      function draw(s, dt) {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const fs = env.stage ? 19 : (w < 520 ? 10.5 : 12.5);
        if (infoDirty) renderInfo();
        const split = env.stage ? 0.5 : (w < 520 ? 0.5 : 0.48);
        const topPad = env.stage ? 10 : 8;
        const lw = w * split;
        if (geomView()) drawGeometry(ctx, c, 6, topPad, lw - 12, hh - topPad - 6, fs, dt);
        else drawPhasors(ctx, c, 6, topPad + fs, lw - 12, hh - topPad - fs - 10, fs);
        const sTop = env.stage ? (cfg.info === false ? 20 : 130) : topPad + 6;
        drawSpectrum(ctx, c, lw + (env.stage ? 30 : 14), sTop, w - lw - (env.stage ? 70 : 30), hh - sTop - (env.stage ? 10 : 24), fs, dt);
        if (st.flash && st.flash.t > 0) txt(ctx, st.flash.text, 10, hh - fs, { size: fs + 1, color: c.fg, align: 'left', alpha: Math.min(1, st.flash.t) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        if (ro) {
          lam.forEach((l, i) => { ro.set('l' + i, fmtN(l, 3)); ro.set('p' + i, fmtN(pp[i], 3)); });
          ro.set('e', fmtN(expH, 3)); ro.set('dir', fmtN(direct, 3)); ro.set('s', fmtN(sigH, 3));
        }
      }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      compute();
      if (!env.stage) env.loop(dt => { if (st.flash) st.flash.t -= dt; draw(null, dt); });
      else draw(null, 0);

      // ---------- tweens for lecture use ----------
      const KEYS = {
        alpha: [() => st.alpha, v => { st.alpha = v; }], phi: [() => st.phi, v => { st.phi = v; }],
        d0: [() => st.d[0], v => { st.d[0] = v; }], d1: [() => st.d[1], v => { st.d[1] = v; }], d2: [() => st.d[2], v => { st.d[2] = v; }],
        o0r: [() => st.o[0][0], v => { st.o[0][0] = v; }], o0i: [() => st.o[0][1], v => { st.o[0][1] = v; }],
        o1r: [() => st.o[1] && st.o[1][0], v => { st.o[1][0] = v; }], o1i: [() => st.o[1] && st.o[1][1], v => { st.o[1][1] = v; }],
        o2r: [() => st.o[2] && st.o[2][0], v => { st.o[2][0] = v; }], o2i: [() => st.o[2] && st.o[2][1], v => { st.o[2][1] = v; }]
      };
      return {
        set(p) {
          if (p.preset) { prevVec = null; loadPreset(p.preset); }
          if (p.diag) st.d = p.diag.slice();
          if (p.off) st.o = p.off.map(z => z.slice());
          if (p.alpha !== undefined) st.alpha = p.alpha;
          if (p.phi !== undefined) st.phi = p.phi;
          if (p.mags) st.mags = p.mags.slice();
          if (p.phases) st.phases = p.phases.slice();
          if (p.showH !== undefined) st.showH = p.showH;
          if (p.tween) Object.keys(p.tween).forEach(k => { if (KEYS[k]) { st.tw = st.tw.filter(t => t.key !== k); st.tw.push({ key: k, from: KEYS[k][0](), to: p.tween[k], at: p.at, dur: p.dur || 2 }); } });
          compute();
          if (p.snap !== undefined) { setFromVec(vec[p.snap]); compute(); }
          if (p.measure || p.force !== undefined) measure(p.force);
          syncMatrix(); syncState();
        },
        frame(s) {
          let changed = false;
          st.tw.forEach(t => {
            const t0 = t.at !== undefined && s.cues[t.at] !== undefined ? s.cues[t.at] : (t.t0 === undefined ? (t.t0 = s.T) : t.t0);
            const v = t.from + (t.to - t.from) * U.easeInOut((s.T - t0) / t.dur);
            if (KEYS[t.key][0]() !== v) { KEYS[t.key][1](v); changed = true; }
          });
          if (changed) compute();
          if (st.flash) st.flash.t = 0;
          draw(s, 0);
        }
      };
    }
  });

  // ======================================================================
  // measure — repeated measurements in the infinite square well (a = 1, ħ = m = 1, Eₙ = n²π²/2)
  // cfg: { mode: 'ensemble'|'sequence', state: 'ground'|'second'|'two'|'three'|'packet', obs: 'x'|'p'|'E', t, auto,
  //        states: [list offered] }
  // set({ mode, state, obs, t, clear, run: true, at, rate, accel, max, seed,
  //       measureE, measureX, force (n for E, x for x), reset })
  // ======================================================================
  const NB = 64, NX = 400;
  const En = n => n * n * PI * PI / 2;
  let BAS = null;
  function basis() {
    if (BAS) return BAS;
    const xs = N.linspace(0, 1, NX);
    const b = [];
    for (let n = 1; n <= NB; n++) { const v = new Float64Array(NX); for (let i = 0; i < NX; i++) v[i] = Math.SQRT2 * Math.sin(n * PI * xs[i]); b.push(v); }
    return (BAS = { xs: xs, b: b, dx: xs[1] - xs[0] });
  }
  function project(fn) {
    const M = 2400, out = [];
    const vals = [];
    for (let i = 0; i < M; i++) { const x = (i + 0.5) / M; vals.push([x, fn(x)]); }
    for (let n = 1; n <= NB; n++) {
      let re = 0, im = 0;
      for (let i = 0; i < M; i++) { const s = Math.SQRT2 * Math.sin(n * PI * vals[i][0]); re += vals[i][1][0] * s; im += vals[i][1][1] * s; }
      out.push({ re: re / M, im: im / M });
    }
    return normalize(out);
  }
  const MSTATES = {
    ground: { label: 'ψ₁', c: [[1, 0]] },
    second: { label: 'ψ₂', c: [[0, 0], [1, 0]] },
    two: { label: '(ψ₁ + ψ₂)/√2', c: [[Math.SQRT1_2, 0], [Math.SQRT1_2, 0]] },
    three: { label: '0.6ψ₁ + 0.64iψ₂ + 0.48ψ₃', c: [[0.6, 0], [0, 0.64], [0.48, 0]] },
    packet: { label: 'Moving packet', fn: x => { const g = Math.exp(-(x - 0.3) * (x - 0.3) / (4 * 0.06 * 0.06)); return [g * Math.cos(30 * x), g * Math.sin(30 * x)]; } }
  };
  const STATE_CACHE = {};
  function stateCoeffs(name) {
    if (STATE_CACHE[name]) return STATE_CACHE[name].map(z => ({ re: z.re, im: z.im }));
    const d = MSTATES[name] || MSTATES.two;
    let c;
    if (d.fn) c = project(d.fn);
    else { c = []; for (let n = 0; n < NB; n++) c.push(d.c[n] ? { re: d.c[n][0], im: d.c[n][1] } : { re: 0, im: 0 }); c = normalize(c); }
    STATE_CACHE[name] = c;
    return c.map(z => ({ re: z.re, im: z.im }));
  }
  // momentum amplitude of the n-th well state (n = 1..), unit-width well, ħ = 1
  function phiN(n, p, cp, sp) {
    const den = n * n * PI * PI - p * p, sn = n % 2 ? -1 : 1;
    if (Math.abs(den) < 1e-7) return { re: 0, im: (p > 0 ? -1 : 1) / (2 * Math.sqrt(PI)) };
    const k = n * PI / (Math.sqrt(PI) * den);
    return { re: k * (1 - sn * cp), im: k * sn * sp };
  }

  QM.sim('measure', {
    title: 'Measurement lab',
    tag: 'THE STATISTICAL INTERPRETATION',
    mount(env, cfg) {
      const B = basis();
      const list = cfg.states || ['ground', 'two', 'three', 'packet'];
      const st = {
        mode: cfg.mode || 'ensemble', state: cfg.state || 'two', obs: cfg.obs || 'x', t: cfg.t || 0,
        auto: cfg.auto !== undefined ? !!cfg.auto : !env.stage, rate: 0, acc: 0,
        samples: [], outside: 0, run: null, log: [], flash: null, morph: null
      };
      let c0 = stateCoeffs(st.state), cur = c0.map(z => ({ ...z }));
      let dist = null; // predicted distributions for the prepared state at time t
      let hist = null;
      const rngPage = Math.random;
      let rng = U.rng(cfg.seed || 7331);

      // ---------- physics ----------
      function evolved(c, t) { return c.map((z, k) => Z.mul(z, Z.expi(-En(k + 1) * t))); }
      function field(c) {
        const re = new Float64Array(NX), im = new Float64Array(NX);
        c.forEach((z, k) => { if (Z.abs2(z) < 1e-14) return; const b = B.b[k]; for (let i = 0; i < NX; i++) { re[i] += z.re * b[i]; im[i] += z.im * b[i]; } });
        return { re: re, im: im };
      }
      function stats(c) {
        const f = field(c), dx = B.dx;
        let n0 = 0, m1 = 0, m2 = 0, pm = 0;
        const d = new Float64Array(NX);
        for (let i = 0; i < NX; i++) { d[i] = f.re[i] * f.re[i] + f.im[i] * f.im[i]; }
        for (let i = 0; i < NX; i++) { const w = (i === 0 || i === NX - 1 ? 0.5 : 1) * d[i] * dx; n0 += w; m1 += w * B.xs[i]; m2 += w * B.xs[i] * B.xs[i]; }
        for (let i = 1; i < NX - 1; i++) { const dre = (f.re[i + 1] - f.re[i - 1]) / (2 * dx), dim = (f.im[i + 1] - f.im[i - 1]) / (2 * dx); pm += (f.re[i] * dim - f.im[i] * dre) * dx; }
        const pE = c.map(Z.abs2);
        let e1 = 0, e2 = 0, p2 = 0;
        pE.forEach((q, k) => { const E = En(k + 1); e1 += q * E; e2 += q * E * E; p2 += q * 2 * E; });
        const mx = m1 / n0;
        return { field: f, dens: d, x: mx, sx: Math.sqrt(Math.max(0, m2 / n0 - mx * mx)), p: pm, sp: Math.sqrt(Math.max(0, p2 - pm * pm)), pE: pE, E: e1, sE: Math.sqrt(Math.max(0, e2 - e1 * e1)) };
      }
      function momentum(c, pc, hw, n) {
        const ps = new Float64Array(n), d = new Float64Array(n);
        const used = []; c.forEach((z, k) => { if (Z.abs2(z) > 1e-12) used.push(k); });
        for (let j = 0; j < n; j++) {
          const p = pc - hw + 2 * hw * j / (n - 1) + 1e-9;
          ps[j] = p;
          const cp = Math.cos(p), sp = Math.sin(p);
          let re = 0, im = 0;
          for (const k of used) { const f = phiN(k + 1, p, cp, sp), z = c[k]; re += z.re * f.re - z.im * f.im; im += z.re * f.im + z.im * f.re; }
          d[j] = re * re + im * im;
        }
        return { ps: ps, d: d };
      }
      function prepare() {
        const c = evolved(c0, st.t);
        const s = stats(c);
        const hw = Math.max(4 * PI, 3.2 * s.sp), pc = Math.abs(s.p) < 0.5 ? 0 : s.p;
        const mo = momentum(c, pc, hw, 360);
        const big = momentum(c, pc, 8 * hw, 3200);
        const nshow = Math.max(4, Math.min(30, s.pE.reduce((m, q, k) => (q > 2e-3 ? k + 1 : m), 1) + 1));
        dist = { c: c, s: s, pc: pc, hw: hw, mo: mo, big: big, bigCdf: N.cdf(big.d), xCdf: N.cdf(s.dens), eCdf: N.cdf(s.pE), nshow: nshow };
        clearHist();
      }
      function clearHist() {
        const nb = st.obs === 'x' ? 40 : st.obs === 'p' ? 48 : NB;
        hist = { obs: st.obs, bins: new Float64Array(nb), n: 0, sum: 0, sum2: 0, out: 0 };
        st.samples = [];
      }
      function sample(r) {
        const D = dist;
        if (st.obs === 'x') { const i = N.sampleIndex(D.xCdf, r); return U.clamp(B.xs[i] + (r() - 0.5) * B.dx, 0, 1); }
        if (st.obs === 'p') { const i = N.sampleIndex(D.bigCdf, r); const dp = D.big.ps[1] - D.big.ps[0]; return D.big.ps[i] + (r() - 0.5) * dp; }
        return N.sampleIndex(D.eCdf, r) + 1;
      }
      function addSample(v) {
        const h = hist; h.n++;
        const q = st.obs === 'E' ? En(v) : v;
        h.sum += q; h.sum2 += q * q;
        if (st.obs === 'x') h.bins[Math.min(h.bins.length - 1, Math.floor(v * h.bins.length))]++;
        else if (st.obs === 'p') { const u = (v - (dist.pc - dist.hw)) / (2 * dist.hw); if (u < 0 || u >= 1) h.out++; else h.bins[Math.floor(u * h.bins.length)]++; }
        else h.bins[v - 1]++;
      }
      function measureMany(k) { for (let i = 0; i < k; i++) { const v = sample(rngPage); st.samples.push(v); addSample(v); } }

      // ---------- sequence mode ----------
      function seqField() { return stats(cur); }
      function collapseE(force) {
        const pE = cur.map(Z.abs2);
        const n = force !== undefined ? force : N.sampleIndex(N.cdf(pE), env.stage ? rng : rngPage) + 1;
        startMorph();
        cur = cur.map((z, k) => ({ re: k === n - 1 ? 1 : 0, im: 0 }));
        pushLog('E = ' + fmtN(En(n), 1) + '   (n = ' + n + ')');
        st.flash = { text: 'Measured E = ' + fmtN(En(n), 1) + ', so the state is now ψ' + subN(n) + '.', t: 3 };
      }
      function collapseX(force) {
        const s = seqField();
        const x0 = force !== undefined ? force : B.xs[N.sampleIndex(N.cdf(s.dens), env.stage ? rng : rngPage)];
        startMorph();
        const w = 0.02;
        cur = project(x => [Math.exp(-(x - x0) * (x - x0) / (4 * w * w)), 0]);
        pushLog('x = ' + fmtN(x0, 3));
        st.flash = { text: 'Measured x = ' + fmtN(x0, 3) + '. The state is now a narrow spike there.', t: 3 };
      }
      function subN(n) { return String(n).split('').map(ch => '₀₁₂₃₄₅₆₇₈₉'[+ch]).join(''); }
      function pushLog(s) { st.log.push(s); if (st.log.length > 7) st.log.shift(); }
      let morphT = 0, pendingAt;
      function startMorph() { const s = seqField(); st.morph = { from: s.dens.slice(), fromE: s.pE.slice() }; morphT = 0; st.morphAt = pendingAt; }

      // ---------- controls ----------
      const ctl = env.controls;
      let Sx = {};
      if (!env.stage) {
        UI.seg(ctl, { label: 'Mode', options: [['ensemble', 'Many copies'], ['sequence', 'One system, in sequence']], value: st.mode, onChange: v => { st.mode = v; resetSeq(); sync(); buildRo(); } });
        Sx.state = UI.select(ctl, { label: 'Prepared state', options: list.map(k => [k, MSTATES[k].label]), value: st.state, onChange: v => { st.state = v; c0 = stateCoeffs(v); resetSeq(); prepare(); } });
        Sx.obs = UI.seg(ctl, { label: 'Observable', options: [['x', 'Position $x$'], ['p', 'Momentum $p$'], ['E', 'Energy $E$']], value: st.obs, onChange: v => { st.obs = v; clearHist(); st.rate = 0; } });
        Sx.t = UI.slider(ctl, { label: 'Measurement time $t$', min: 0, max: 4 / PI, step: 0.002, value: st.t, fmt: v => v.toFixed(3) + '  (' + (v / (4 / PI)).toFixed(2) + ' T)', onInput: v => { st.t = v; prepare(); } });
        UI.msg(ctl, '$T = 4/\\pi$ is the revival time of the well: every state returns to its starting form.');
        Sx.auto = UI.toggle(ctl, { label: 'Keep measuring', value: st.auto, onChange: v => { st.auto = v; st.rate = 0; } });
        Sx.row = UI.row(ctl);
        [1, 10, 100, 1000].forEach(k => UI.button(Sx.row, { label: '+' + k, kind: k === 1 ? 'primary' : '', onClick: () => measureMany(k) }));
        UI.button(Sx.row, { label: 'Clear', icon: 'reset', onClick: () => { clearHist(); st.rate = 0; } });
        Sx.seq = UI.row(ctl);
        UI.button(Sx.seq, { label: 'Measure E', kind: 'primary', onClick: () => collapseE() });
        UI.button(Sx.seq, { label: 'Measure x', onClick: () => collapseX() });
        UI.button(Sx.seq, { label: 'Prepare again', icon: 'reset', onClick: () => resetSeq() });
        Sx.note = UI.msg(ctl, 'Each click acts on the same system, immediately after the last measurement. Momentum is left out here: a state of definite momentum cannot be confined to the box.');
        Sx.tnote = Sx.t.el.nextSibling;
      }
      function resetSeq() { cur = c0.map(z => ({ ...z })); st.log = []; st.morph = null; st.flash = null; }
      function sync() {
        if (!Sx.obs) return;
        const seq = st.mode === 'sequence';
        Sx.obs.el.hidden = seq; Sx.t.el.hidden = seq; Sx.auto.el.hidden = seq; Sx.row.hidden = seq;
        if (Sx.tnote) Sx.tnote.hidden = seq;
        Sx.seq.hidden = !seq; Sx.note.el.hidden = !seq;
      }
      sync();
      let ro = null, roMode = null;
      function buildRo() {
        if (roMode === st.mode) return;
        roMode = st.mode; env.readoutsEl.innerHTML = '';
        ro = st.mode === 'ensemble'
          ? UI.readouts(env.readoutsEl, [{ key: 'n', label: 'measurements' }, { key: 'm', label: 'sample mean' }, { key: 'pm', label: 'predicted mean' }, { key: 's', label: 'sample spread' }, { key: 'ps', label: 'predicted spread' }])
          : UI.readouts(env.readoutsEl, [{ key: 'n', label: 'measurements so far' }, { key: 'm', label: 'last result' }, { key: 'pm', label: '$\\langle H\\rangle$ now' }, { key: 'ps', label: '$\\sigma_H$ now' }, { key: 's', label: '$\\sigma_x$ now' }]);
      }
      buildRo();
      prepare();

      // ---------- drawing ----------
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const obsName = () => ({ x: 'x', p: 'p', E: 'E' })[st.obs];
      function drawState(ctx, c, F, f, dens, fs, alphaMorph) {
        const mode = env.mode();
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.6;
        ctx.fillRect(F.X(-0.06), F.y, F.X(0) - F.X(-0.06), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.06) - F.X(1), F.h); ctx.restore();
        line(ctx, F.X(0), F.Y(0), F.X(1), F.Y(0), c.axis, 1.2);
        if (alphaMorph !== null && st.morph) {
          const u = alphaMorph, md = new Float64Array(NX);
          for (let i = 0; i < NX; i++) md[i] = (1 - u) * st.morph.from[i] + u * dens[i];
          P.area(ctx, F, B.xs, md, { color: c.purple, alpha: 0.28 });
          P.path(ctx, F, B.xs, md, { color: c.fg, width: 1.5 });
        } else P.phaseArea(ctx, F, B.xs, f.re, f.im, { mode: mode, outlineColor: c.fg });
      }
      function drawEnsemble(ctx, c, w, hh, fs) {
        const D = dist, s = D.s;
        const left = env.stage ? 70 : 40, right = env.stage ? 40 : 16;
        const topH = (hh - (env.stage ? 60 : 40)) * 0.34;
        const ymax = Math.max(...s.dens) * 1.15;
        const F = P.frame(left, env.stage ? 34 : 22, w - left - right, topH, [-0.06, 1.06], [0, ymax]);
        txt(ctx, 'prepared state  |Ψ(x, t)|²  at t = ' + fmtN(st.t, 3), left, F.y - fs * 0.7, { size: fs, color: c.fg2, align: 'left' });
        drawState(ctx, c, F, s.field, s.dens, fs, null);
        txt(ctx, '0', F.X(0), F.Y(0) + fs * 0.9, { size: fs - 1, color: c.fg3, font: 'mono', align: 'center' });
        txt(ctx, 'a', F.X(1), F.Y(0) + fs * 0.9, { size: fs - 1, color: c.fg3, font: 'mono', align: 'center' });
        // histogram panel
        const gy = F.y + F.h + (env.stage ? 66 : 44), gh = hh - gy - (env.stage ? 54 : 34);
        const h = hist, nb = h.bins.length;
        let G, xs, pred, lab;
        if (st.obs === 'x') {
          G = P.frame(left, gy, w - left - right, gh, [-0.06, 1.06], [0, ymax]);
          xs = B.xs; pred = s.dens; lab = 'position x';
        } else if (st.obs === 'p') {
          const pmx = Math.max(...D.mo.d) * 1.15;
          G = P.frame(left, gy, w - left - right, gh, [D.pc - D.hw, D.pc + D.hw], [0, pmx]);
          xs = D.mo.ps; pred = D.mo.d; lab = 'momentum p';
        } else {
          G = P.frame(left, gy, w - left - right, gh, [0.4, D.nshow + 0.6], [0, Math.max(...s.pE) * 1.15]);
          lab = 'energy level n   (Eₙ = n²E₁)';
        }
        P.grid(ctx, G, c, { font: fs - 1, ny: 3, xticks: st.obs === 'E' ? Array.from({ length: D.nshow }, (_, k) => k + 1).filter(k => D.nshow <= 16 || k % 2 === 1) : undefined, nx: 8 });
        txt(ctx, lab, G.x + G.w / 2, G.y + G.h + fs * 2.3, { size: fs, color: c.fg2, align: 'center' });
        // bars
        ctx.save(); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.85;
        if (st.obs === 'E') {
          for (let k = 0; k < D.nshow; k++) { const v = h.n ? Math.min(h.bins[k] / h.n, G.yr[1]) : 0; const x0 = G.X(k + 1 - 0.32), x1 = G.X(k + 1 + 0.32); if (v > 0) ctx.fillRect(x0, G.Y(v), x1 - x0, G.Y(0) - G.Y(v)); }
        } else {
          const lo = G.xr[0] + (st.obs === 'x' ? 0.06 : 0), span = st.obs === 'x' ? 1 : 2 * D.hw;
          const bw = span / nb;
          for (let k = 0; k < nb; k++) { if (!h.n) break; const v = Math.min(h.bins[k] / (h.n * bw), G.yr[1]); const x0 = G.X(lo + k * bw) + 0.5, x1 = G.X(lo + (k + 1) * bw) - 0.5; if (v > 0) ctx.fillRect(x0, G.Y(v), x1 - x0, G.Y(0) - G.Y(v)); }
        }
        ctx.restore();
        // prediction
        if (st.obs === 'E') {
          for (let k = 0; k < D.nshow; k++) { const v = s.pE[k]; if (v < 1e-4) continue; line(ctx, G.X(k + 1 - 0.42), G.Y(v), G.X(k + 1 + 0.42), G.Y(v), c.gold, env.stage ? 3.5 : 2.5); }
        } else P.path(ctx, G, xs, pred, { color: c.gold, width: env.stage ? 3 : 2.2 });
        // header text
        const mean = h.n ? h.sum / h.n : NaN, sd = h.n > 1 ? Math.sqrt(Math.max(0, h.sum2 / h.n - mean * mean)) : NaN;
        const pmn = st.obs === 'x' ? s.x : st.obs === 'p' ? s.p : s.E, psd = st.obs === 'x' ? s.sx : st.obs === 'p' ? s.sp : s.sE;
        txt(ctx, h.n + (h.n === 1 ? ' measurement of ' : ' measurements of ') + obsName() + (h.out ? '   (' + h.out + ' off scale)' : ''), G.x, G.y - fs * 0.8, { size: fs, color: c.fg, align: 'left' });
        txt(ctx, 'gold: predicted distribution', G.x + G.w, G.y - fs * 0.8, { size: fs, color: c.gold, align: 'right' });
        if (h.n) txt(ctx, 'sample mean ' + minus(fmtN(mean, st.obs === 'x' ? 3 : 1)) + '   predicted ' + minus(fmtN(pmn, st.obs === 'x' ? 3 : 1)), G.x + G.w, G.y + fs * 0.6, { size: fs - 1, color: c.fg2, align: 'right', font: 'mono' });
        ro.set('n', String(h.n)); ro.set('m', h.n ? minus(fmtN(mean, 3)) : '—'); ro.set('pm', minus(fmtN(pmn, 3))); ro.set('s', h.n > 1 ? fmtN(sd, 3) : '—'); ro.set('ps', fmtN(psd, 3));
      }
      function drawSequence(ctx, c, w, hh, fs, u) {
        const s = seqField();
        const left = env.stage ? 70 : 40;
        const logW = env.stage ? 300 : Math.min(190, w * 0.28);
        const pw = w - left - logW - (env.stage ? 40 : 20);
        const topH = (hh - (env.stage ? 60 : 40)) * 0.45;
        const ymax = Math.max(4.2, Math.max(...s.dens) * 1.12, st.morph && u < 1 ? Math.max(...st.morph.from) * 1.12 : 0);
        const F = P.frame(left, env.stage ? 34 : 22, pw, topH, [-0.06, 1.06], [0, ymax]);
        txt(ctx, 'current state  |ψ(x)|²', left, F.y - fs * 0.7, { size: fs, color: c.fg2, align: 'left' });
        drawState(ctx, c, F, s.field, s.dens, fs, st.morph && u < 1 ? u : null);
        const gy = F.y + F.h + (env.stage ? 64 : 42), gh = hh - gy - (env.stage ? 50 : 30);
        const nshow = 24;
        const pmax = Math.max(...s.pE, st.morph && u < 1 ? Math.max(...st.morph.fromE) : 0);
        const yTop = pmax > 0.45 ? 1.05 : pmax > 0.22 ? 0.52 : 0.26;
        const G = P.frame(left, gy, pw, gh, [0.4, nshow + 0.6], [0, yTop]);
        txt(ctx, 'energy probabilities  |cₙ|²', left, G.y - fs * 0.8, { size: fs, color: c.fg2, align: 'left' });
        P.grid(ctx, G, c, { font: fs - 1, yticks: yTop > 1 ? [0, 0.5, 1] : yTop > 0.5 ? [0, 0.25, 0.5] : [0, 0.1, 0.2], xticks: Array.from({ length: nshow }, (_, k) => k + 1).filter(k => k % 2 === 1) });
        txt(ctx, 'n', G.x + G.w + fs * 0.6, G.Y(0) + fs * 0.9, { size: fs, color: c.fg2, align: 'left' });
        const pE = s.pE;
        ctx.save(); ctx.fillStyle = c.purple;
        for (let k = 0; k < nshow; k++) {
          let v = pE[k];
          if (st.morph && u < 1) v = (1 - u) * (st.morph.fromE[k] || 0) + u * v;
          if (v > 1e-4) ctx.fillRect(G.X(k + 1 - 0.34), G.Y(v), G.X(k + 1 + 0.34) - G.X(k + 1 - 0.34), G.Y(0) - G.Y(v));
        }
        ctx.restore();
        // log
        const lx = w - logW - (env.stage ? 10 : 6);
        txt(ctx, 'results, in order', lx, F.y + fs * 0.2, { size: fs, color: c.fg2, align: 'left' });
        st.log.forEach((L, i) => txt(ctx, (i + 1) + '.  ' + L, lx, F.y + fs * (1.9 + 1.55 * i), { size: fs, color: i === st.log.length - 1 ? c.fg : c.fg3, font: 'mono', align: 'left' }));
        if (!st.log.length) txt(ctx, 'none yet', lx, F.y + fs * 1.9, { size: fs, color: c.fg3, font: 'mono', align: 'left' });
        ro.set('n', String(st.log.length)); ro.set('m', st.log.length ? st.log[st.log.length - 1].replace(/\s+\(.*\)/, '') : '—'); ro.set('pm', fmtN(s.E, 1)); ro.set('s', fmtN(s.sx, 3)); ro.set('ps', fmtN(s.sE, 1));
        if (st.flash && st.flash.t > 0) wrapText(ctx, st.flash.text, lx, F.y + fs * (2.6 + 1.55 * Math.max(1, st.log.length)), logW - 8, fs * 1.35, { size: fs, color: c.fg, alpha: Math.min(1, st.flash.t) });
      }
      function draw(u) {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 19 : (w < 520 ? 10.5 : 12.5);
        if (st.mode === 'ensemble') drawEnsemble(ctx, c, w, hh, fs); else drawSequence(ctx, c, w, hh, fs, u);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      if (!env.stage) {
        env.loop(dt => {
          if (st.mode === 'ensemble' && st.auto && hist.n < 5000) {
            st.rate = Math.min(600, 6 + 0.9 * hist.n);
            st.acc += dt * st.rate;
            const k = Math.floor(st.acc); st.acc -= k; if (k) measureMany(Math.min(k, 5000 - hist.n));
          }
          if (st.flash) st.flash.t -= dt;
          if (st.morph) morphT += dt;
          draw(st.morph ? U.ease(morphT / 0.6) : 1);
        });
      }
      return {
        set(p) {
          pendingAt = p.at;
          if (p.mode) { st.mode = p.mode; buildRo(); }
          if (p.state) { st.state = p.state; c0 = stateCoeffs(p.state); resetSeq(); }
          if (p.obs) st.obs = p.obs;
          if (p.t !== undefined) st.t = p.t;
          if (p.state || p.obs || p.t !== undefined || p.clear || p.run) prepare();
          if (p.reset) resetSeq();
          if (p.run) { st.run = { at: p.at, rate: p.rate || 6, accel: p.accel || 45, max: p.max || 1500, seed: p.seed || 11, t0: null }; rng = U.rng(st.run.seed); st.samples = []; }
          if (p.measureE) collapseE(p.force);
          if (p.measureX) collapseX(p.force);
        },
        frame(s) {
          // ensemble runs: the number of samples shown is a pure function of the lecture clock
          if (st.mode === 'ensemble' && st.run) {
            const R = st.run;
            const t0 = R.at !== undefined && s.cues[R.at] !== undefined ? s.cues[R.at] : (R.t0 === null ? (R.t0 = s.T) : R.t0);
            const tau = Math.max(0, s.T - t0);
            const K = Math.min(R.max, Math.floor(R.rate * tau + R.accel * tau * tau));
            if (K < hist.n) { const keep = st.samples.slice(0, K); clearHist(); st.samples = keep; keep.forEach(addSample); }
            while (st.samples.length < K) st.samples.push(sample(rng));
            for (let i = hist.n; i < K; i++) addSample(st.samples[i]);
          }
          let u = 1;
          if (st.morph) { const t0 = st.morphAt !== undefined && s.cues[st.morphAt] !== undefined ? s.cues[st.morphAt] : s.T; u = U.ease((s.T - t0) / 0.7); }
          if (st.flash) st.flash.t = 3;
          draw(u);
        }
      };
    }
  });

  // ======================================================================
  // conserved — which expectation values stay constant? A packet in a chosen potential (ħ = m = 1), with live
  //             traces of ⟨x⟩, ⟨p⟩, ⟨H⟩, and the parity ⟨Π⟩ = ∫ψ*(x)ψ(−x)dx. The grid is symmetric about x = 0,
  //             so ψ(−x) is a reindexing. 'shaken' moves the well, V = ½(x − 0.6 sin t)², so H depends on t.
  // cfg: { pot: 'free'|'harmonic'|'doublewell'|'lopsided'|'shaken', start: 'packet'|'even'|'odd', x0, k0,
  //        showComm, speed, autoplay, repeat }
  // set({ pot, start, x0, k0, showComm, speed, reset, play })
  // ======================================================================
  const CPOT = {
    free: { label: 'Free particle', V: () => 0, range: [-30, 30], view: [-20, 20], dt: 0.02, x0: -8, k0: 1.5, sigma: 1.2, tmax: 10, rate: 1.4, yfac: 1.25, comm: ['−iħp/m', '0', '0', '0'] },
    harmonic: { label: 'Harmonic well', V: x => 0.5 * x * x, range: [-12, 12], view: [-6, 6], dt: 0.01, x0: -1.2, k0: 0, sigma: Math.SQRT1_2, tmax: 4 * PI, rate: 1.3, yfac: 1.25, comm: ['−iħp/m', 'iħV′(x)', '0', '0'] },
    doublewell: { label: 'Double well', V: x => 1.2 * Math.pow(x * x / 4 - 1, 2), range: [-8, 8], view: [-4.5, 4.5], dt: 0.01, x0: -2, k0: 0, sigma: 0.5, tmax: 36, rate: 3, yfac: 1.4, comm: ['−iħp/m', 'iħV′(x)', '0', '0'] },
    lopsided: { label: 'Lopsided well', V: x => (x < 0 ? 0.5 : 2) * x * x, range: [-12, 12], view: [-6, 6], dt: 0.01, x0: -1.2, k0: 0, sigma: Math.SQRT1_2, tmax: 4 * PI, rate: 1.3, yfac: 2.1, comm: ['−iħp/m', 'iħV′(x)', '0', '≠ 0'] },
    shaken: { label: 'Shaken well', V: (x, t) => 0.5 * Math.pow(x - 0.6 * Math.sin(t), 2), timeDep: true, range: [-14, 14], view: [-7, 7], dt: 0.01, x0: 0, k0: 0, sigma: Math.SQRT1_2, tmax: 4 * PI, rate: 1.3, yfac: 1.3, comm: ['−iħp/m', 'iħ∂V/∂x', 'H depends on t', '≠ 0'] }
  };
  QM.sim('conserved', {
    title: 'Conservation lab',
    tag: 'CONSERVED QUANTITIES',
    mount(env, cfg) {
      const st = {
        pot: CPOT[cfg.pot] ? cfg.pot : 'harmonic', start: cfg.start || 'packet', x0: cfg.x0, k0: cfg.k0,
        showComm: !!cfg.showComm, playing: cfg.autoplay !== false, speed: cfg.speed || 1, repeat: cfg.repeat !== false, hold: 0, note: ''
      };
      let PP = null, sim = null, mirror = null, rec = [], nextRec = 0, ymax = 1, vs = 1, ranges = null;
      function build() {
        PP = CPOT[st.pot];
        if (st.x0 === undefined || st.x0 === null) st.x0 = PP.x0;
        if (st.k0 === undefined || st.k0 === null) st.k0 = PP.k0;
        sim = new N.TDSE({ n: 1024, xmin: PP.range[0], xmax: PP.range[1], dt: PP.dt, absorb: 0, V: x => PP.V(x, 0) });
        mirror = new Int32Array(sim.n);
        for (let i = 0; i < sim.n; i++) mirror[i] = (sim.n - i) % sim.n;
        prepare();
      }
      function prepare() {
        const s0 = PP.sigma, x0 = st.x0, k0 = st.k0;
        const f = x => { const a = Math.exp(-(x - x0) * (x - x0) / (4 * s0 * s0)); return [a * Math.cos(k0 * x), a * Math.sin(k0 * x)]; };
        const sg = st.start === 'odd' ? -1 : 1;
        let mode = st.start, tot = 0;
        if (mode !== 'packet') { for (let i = 0; i < sim.n; i++) { const x = sim.x[i], u = f(x), v = f(-x); tot += Math.pow(u[0] + sg * v[0], 2) + Math.pow(u[1] + sg * v[1], 2); } if (tot * sim.dx < 1e-8) mode = 'packet'; }
        st.note = mode !== st.start ? 'This packet has no odd part, so the plain packet is used.' : '';
        if (PP.timeDep) sim.setPotential(x => PP.V(x, 0));
        sim.setState(x => { const u = f(x); if (mode === 'packet') return u; const v = f(-x); return [u[0] + sg * v[0], u[1] + sg * v[1]]; });
        rec = []; nextRec = 0; st.hold = 0;
        record(); nextRec = 0.04;
        let dm = 0; for (let i = 0; i < sim.n; i++) dm = Math.max(dm, sim.re[i] * sim.re[i] + sim.im[i] * sim.im[i]);
        ymax = dm * PP.yfac * (mode === 'packet' ? 1 : 1.9);
        vs = (ymax * 0.75) / Math.max(0.3, Math.abs(rec[0].H) * 1.3, PP.timeDep ? 6 : 0);
        ranges = { x: Math.max(0.6, Math.abs(rec[0].x) * 1.15), p: Math.max(0.6, Math.abs(rec[0].p) * 1.15), H: Math.max(1, rec[0].H * 1.3) };
      }
      function parity() {
        const re = sim.re, im = sim.im;
        let s = 0, w = 0;
        for (let i = 0; i < sim.n; i++) { const j = mirror[i]; s += re[i] * re[j] + im[i] * im[j]; w += re[i] * re[i] + im[i] * im[i]; }
        return w ? s / w : 0;
      }
      function record() {
        const mo = sim.momentum();
        const r = { t: sim.t, x: sim.expX(), p: mo.meanP, H: mo.kinetic + sim.expV(), P: parity() };
        rec.push(r);
        if (ranges) { ranges.x = Math.max(ranges.x, Math.abs(r.x) * 1.15); ranges.p = Math.max(ranges.p, Math.abs(r.p) * 1.15); ranges.H = Math.max(ranges.H, r.H * 1.15); }
      }
      function advance(dtSim) {
        const tEnd = Math.min(PP.tmax, sim.t + dtSim);
        let guard = 0;
        while (sim.t < tEnd - 1e-9 && guard++ < 2000) {
          if (PP.timeDep) { const tm = sim.t + sim.dt / 2; sim.setPotential(x => PP.V(x, tm)); }
          sim.step(1);
          if (sim.t >= nextRec - 1e-9) { record(); nextRec += 0.04; }
        }
      }

      // ---------- controls ----------
      let bPlay = null, sX0 = null, sK0 = null, segStart = null, noteEl = null;
      if (!env.stage) {
        const ctl = env.controls;
        UI.select(ctl, { label: 'Potential', options: Object.keys(CPOT).map(k => [k, CPOT[k].label]), value: st.pot, onChange: v => { st.pot = v; st.x0 = CPOT[v].x0; st.k0 = CPOT[v].k0; syncSliders(); build(); } });
        segStart = UI.seg(ctl, { label: 'Starting state', options: [['packet', 'Packet'], ['even', 'Even part'], ['odd', 'Odd part']], value: st.start, onChange: v => { st.start = v; prepare(); } });
        sX0 = UI.slider(ctl, { label: 'Starting position $x_0$', min: -6, max: 6, step: 0.1, value: 0, fmt: v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1), onInput: v => { st.x0 = v; prepare(); } });
        sK0 = UI.slider(ctl, { label: 'Starting momentum $p_0$', min: -3, max: 3, step: 0.05, value: 0, fmt: v => v.toFixed(2), onInput: v => { st.k0 = v; prepare(); } });
        UI.toggle(ctl, { label: 'Show the commutators with $H$', value: st.showComm, onChange: v => { st.showComm = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Run again', icon: 'reset', onClick: () => prepare() });
        noteEl = UI.msg(ctl, 'Units: $\\hbar = m = 1$. The parity operator reflects through $x = 0$: $\\langle\\Pi\\rangle = \\int\\psi^*(x)\\,\\psi(-x)\\,\\mathrm{d}x$, which lies between $-1$ and $1$. A run starts over by itself when it ends.');
      }
      function syncSliders() {
        if (!sX0) return;
        const P0 = CPOT[st.pot];
        sX0.input.min = String(P0.view[0] * 0.8); sX0.input.max = String(P0.view[1] * 0.8);
        sX0.set(st.x0, true); sK0.set(st.k0, true);
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'p', label: '$\\langle p\\rangle$' }, { key: 'H', label: '$\\langle H\\rangle$' }, { key: 'P', label: '$\\langle \\Pi\\rangle$' }]);
      build();
      syncSliders();

      // ---------- drawing ----------
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const QS = [['x', '⟨x⟩', 'purple'], ['p', '⟨p⟩', 'teal'], ['H', '⟨H⟩', 'gold'], ['P', '⟨Π⟩', 'sky']];
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : (w < 520 ? 10.5 : 12);
        const padL = env.stage ? 60 : 36, padR = 14, top = fs + 10;
        const F = P.frame(padL, top, w - padL - padR, hh * 0.4 - top, PP.view, [-0.08 * ymax, ymax]);
        P.grid(ctx, F, c, { font: fs - 1, yticks: [0], ylabels: false, nx: 8 });
        const n = sim.n, Vs = new Float64Array(n);
        for (let i = 0; i < n; i++) Vs[i] = sim.V[i] * vs;
        P.potential(ctx, F, sim.x, Vs, c, { alpha: mode === 'dark' ? 0.5 : 0.6, base: 0 });
        const last = rec[rec.length - 1];
        if (last.H * vs < ymax * 0.98) P.hline(ctx, F, last.H * vs, { color: c.gold, width: 1, alpha: 0.7 });
        P.vline(ctx, F, 0, { color: c.fg3, width: 1, alpha: 0.8 });
        P.phaseArea(ctx, F, sim.x, sim.re, sim.im, { mode: mode, outlineColor: c.fg });
        txt(ctx, 'mirror at x = 0', F.X(0) + 5, F.y + fs * 0.4, { size: fs - 1, color: c.fg2, align: 'left' });
        P.vline(ctx, F, last.x, { color: c.purple, width: 1.6, y0: 0, y1: ymax * 0.9 });
        txt(ctx, '⟨x⟩', F.X(last.x) + 4, F.Y(ymax * 0.86), { size: fs, color: c.purple, font: 'mono', align: 'left' });
        txt(ctx, PP.label + (PP.timeDep ? ':  V = ½(x − 0.6 sin t)²' : ''), F.x, top - fs * 0.6, { size: fs, color: c.fg2, align: 'left' });
        if (st.note) txt(ctx, st.note, F.x + F.w, top - fs * 0.6, { size: fs - 1, color: c.coral, align: 'right' });
        // four traces
        const gx0 = padL, gy0 = hh * 0.4 + fs * 3.2, gw = (w - padL - padR - fs * 3) / 2, gh = (hh - gy0 - fs * 6.4) / 2;
        QS.forEach(([k, lab, col], i) => {
          const cx0 = gx0 + (i % 2) * (gw + fs * 3), cy0 = gy0 + Math.floor(i / 2) * (gh + fs * 3.4);
          const yr = k === 'P' ? [-1.1, 1.1] : k === 'H' ? [0, ranges.H] : [-ranges[k], ranges[k]];
          const G = P.frame(cx0, cy0, gw, gh, [0, PP.tmax], yr);
          P.grid(ctx, G, c, { font: fs - 2, ny: 2, xticks: false, yticks: k === 'P' ? [-1, 0, 1] : undefined });
          const xs = new Float64Array(rec.length), ys = new Float64Array(rec.length);
          rec.forEach((r, j) => { xs[j] = r.t; ys[j] = r[k]; });
          if (rec.length > 1) P.path(ctx, G, xs, ys, { color: c[col], width: env.stage ? 2.5 : 2 });
          txt(ctx, lab + ' = ' + minus(fmtN(last[k], 3)), cx0, cy0 - fs * 0.75, { size: fs, color: c[col], font: 'mono', align: 'left' });
          if (st.showComm) {
            const cm = PP.comm[i], zero = cm === '0';
            const nm = '[H, ' + (k === 'P' ? 'Π' : k) + '] ';
            const s = w < 640 ? (k === 'H' && PP.timeDep ? '∂H/∂t ≠ 0' : nm + (zero ? '= 0' : '≠ 0')) : k === 'H' && PP.timeDep ? cm : nm + (cm.charAt(0) === '≠' ? cm : '= ' + cm);
            txt(ctx, s, cx0 + gw, cy0 - fs * 0.75, { size: fs - 1, color: zero ? c.good : c.fg3, align: 'right' });
          }
        });
        txt(ctx, 'traces run from t = 0 to ' + U.sig(PP.tmax, 3), padL, hh - fs * 0.9, { size: fs - 1, color: c.fg3, font: 'mono', align: 'left' });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('t', U.fmt(sim.t, 2)); ro.set('x', minus(fmtN(last.x, 3))); ro.set('p', minus(fmtN(last.p, 3))); ro.set('H', fmtN(last.H, 3)); ro.set('P', minus(fmtN(last.P, 3)));
      }
      env.loop(dt => {
        if (st.playing && dt > 0) {
          if (sim.t < PP.tmax - 1e-9) advance(dt * PP.rate * st.speed);
          else if (st.repeat) { st.hold += dt; if (st.hold > 2) prepare(); }
        }
        draw();
      });
      return {
        set(p) {
          if (p.pot && CPOT[p.pot]) { st.pot = p.pot; st.x0 = p.x0 !== undefined ? p.x0 : CPOT[p.pot].x0; st.k0 = p.k0 !== undefined ? p.k0 : CPOT[p.pot].k0; syncSliders(); build(); }
          else if (p.x0 !== undefined || p.k0 !== undefined) { if (p.x0 !== undefined) st.x0 = p.x0; if (p.k0 !== undefined) st.k0 = p.k0; syncSliders(); prepare(); }
          if (p.start) { st.start = p.start; if (segStart) segStart.set(p.start, true); prepare(); }
          if (p.showComm !== undefined) st.showComm = !!p.showComm;
          if (p.speed !== undefined) st.speed = p.speed;
          if (p.reset) prepare();
          if (p.play !== undefined) st.playing = !!p.play;
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
