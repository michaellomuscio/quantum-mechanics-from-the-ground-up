/* Part III, Unit 6, lessons 6.1 to 6.5 (edition 2): simulations.
   Natural units ħ = m = 1 unless a sim says otherwise. No DOM work at load time.
   q6aStates  the perturbed infinite well: exact state of one level versus the first-order state
              ψₙ⁰ + Σ cₘ ψₘ⁰, with the mixing amplitudes cₘ and how the largest one grows with λ.
   q6aBox     the degenerate pair ψ₁₂, ψ₂₁ of a square box with a small impurity: the good states from
              degenerate perturbation theory, and their energies against a numerical diagonalization.
   q6aFine    fine structure of one shell of a hydrogen-like ion (nuclear charge Z): the first-order
              formula against Dirac's exact energies, and how the splitting grows with Z. Units: eV. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // ---------- small drawing helpers ----------
  const sizes = env => (env.stage ? { fs: 17, lw: 2.8, thin: 1.6, dot: 6 } : { fs: 12, lw: 2.2, thin: 1.2, dot: 4.5 });
  function lab(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.label(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function mono(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.mono(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function swatch(ctx, x, y, size, color) { ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y - size + 2, size - 2, size - 2); ctx.restore(); }
  function legendRow(ctx, items, x, y, fs, c) {
    let px = x;
    items.forEach(([t, col]) => { swatch(ctx, px, y, fs, col); ctx.save(); ctx.font = P.fonts.tick(fs); const wd = ctx.measureText(t).width; ctx.restore(); P.text(ctx, t, px + fs + 2, y, { font: P.fonts.tick(fs), color: c.fg2 }); px += fs + 8 + wd + 12; });
    return px;
  }
  // deterministic lecture animation: cfg.anim = [{ at: cue, to: { param: value }, set: {...}, dur, delay }]
  function animValues(cfg, base, s) {
    const out = Object.assign({}, base);
    if (!cfg.anim || !s || !s.cues) return out;
    cfg.anim.forEach(k => {
      if (k.at > s.cue) return;
      if (k.set) Object.assign(out, k.set);
      if (!k.to) return;
      const t0 = (s.cues[k.at] || 0) + (k.delay || 0), u = U.easeInOut((s.T - t0) / (k.dur || 1.2));
      Object.keys(k.to).forEach(p => { const v0 = out[p] !== undefined ? out[p] : 0; out[p] = v0 + (k.to[p] - v0) * u; });
    });
    return out;
  }

  // ======================================================================
  // The perturbed infinite well on [0, 1]: E₁ = π²/2, ψₙ⁰ = √2 sin(nπx), H' = λE₁ f(x)
  // ======================================================================
  const E1 = PI * PI / 2, E0 = n => n * n * E1, BUMP_W = 0.2;
  const WK = {
    tilt: { label: 'Tilt', tex: 'f = x/a' },
    bump: { label: 'Bump', tex: 'f = 1 \\text{ on a fifth of the well}', pos: true },
    hump: { label: 'Smooth hump', tex: 'f = \\sin^2(\\pi x/a)' },
    ctilt: { label: 'Centered tilt', tex: 'f = x/a - \\tfrac12' }
  };
  const bumpEdges = x0 => [Math.max(0, x0 - BUMP_W / 2), Math.min(1, x0 + BUMP_W / 2)];
  function shape(kind, x0) {
    if (kind === 'bump') { const [a, b] = bumpEdges(x0); return x => (x >= a && x <= b ? 1 : 0); }
    if (kind === 'tilt') return x => x;
    if (kind === 'ctilt') return x => x - 0.5;
    if (kind === 'hump') return x => Math.pow(Math.sin(PI * x), 2);
    return () => 0;
  }
  // <m| f |n> in the basis √2 sin(kπx), in closed form
  const Ik = (k, u1, u2) => (k === 0 ? u2 - u1 : (Math.sin(k * PI * u2) - Math.sin(k * PI * u1)) / (k * PI));
  const Jk = k => (k === 0 ? 0.5 : ((k % 2 === 0 ? 1 : -1) - 1) / (k * k * PI * PI));
  function mel(kind, m, n, x0) {
    if (kind === 'bump') { const [a, b] = bumpEdges(x0); return Ik(m - n, a, b) - Ik(m + n, a, b); }
    if (kind === 'tilt') return Jk(Math.abs(m - n)) - Jk(m + n);
    if (kind === 'ctilt') return Jk(Math.abs(m - n)) - Jk(m + n) - (m === n ? 0.5 : 0);
    if (kind === 'hump') return (m === n ? 0.5 : 0) - 0.25 * ((Math.abs(m - n) === 2 ? 1 : 0) - (m + n === 2 ? 1 : 0));
    return 0;
  }
  const FDN = 600;
  let fdZero = null;
  function zeroE() { if (!fdZero) fdZero = N.boundStates({ V: () => 0, xmin: 0, xmax: 1, n: FDN, count: 4 }).E; return fdZero; }
  function wellV(kind, lam, x0) {
    const A = lam * E1;
    if (kind === 'bump') {
      const [a, b] = bumpEdges(x0), h = 1 / (FDN + 1);
      return x => { const lo = Math.max(a, x - h / 2), hi = Math.min(b, x + h / 2); return hi > lo ? A * (hi - lo) / h : 0; };
    }
    const f = shape(kind, x0);
    return x => A * f(x);
  }
  // exact state of level n: { x, psi (sign: positive overlap with ψₙ⁰), E (units of E₁), ov[m] = <ψₘ⁰|ψₙ> }
  function exactLevel(kind, lam, x0, n, M) {
    const r = N.boundStates({ V: wellV(kind, lam, x0), xmin: 0, xmax: 1, n: FDN, count: Math.max(n, 3) });
    const x = r.x, psi = Float64Array.from(r.psi[n - 1]), dx = r.dx;
    const ov = [0];
    for (let m = 1; m <= M; m++) { let s = 0; for (let i = 0; i < x.length; i++) s += psi[i] * Math.SQRT2 * Math.sin(m * PI * x[i]); ov.push(s * dx); }
    if (ov[n] < 0) { for (let i = 0; i < psi.length; i++) psi[i] = -psi[i]; for (let m = 1; m <= M; m++) ov[m] = -ov[m]; }
    return { x: x, psi: psi, E: (E0(n) + r.E[n - 1] - zeroE()[n - 1]) / E1, ov: ov };
  }
  // first-order amplitudes cₘ = λE₁<m|f|n>/(Eₙ⁰ − Eₘ⁰), m = 1..M (cₙ = 0)
  function firstAmps(kind, lam, x0, n, M) {
    const c = [0];
    for (let m = 1; m <= M; m++) c.push(m === n ? 0 : lam * E1 * mel(kind, m, n, x0) / (E0(n) - E0(m)));
    return c;
  }

  // ======================================================================
  // q6aStates
  // cfg: { kind, kinds, lambda, x0, level, lmax, anim }      set({ kind, lambda, x0, level })
  // ======================================================================
  QM.sim('q6aStates', {
    title: 'First-order states versus exact',
    tag: 'PERTURBED STATES',
    mount(env, cfg) {
      const kinds = cfg.kinds || ['tilt', 'bump', 'hump'];
      const st = { kind: cfg.kind || kinds[0], lam: cfg.lambda !== undefined ? cfg.lambda : 3, x0: cfg.x0 !== undefined ? cfg.x0 : 0.5, level: cfg.level || 1 };
      const LMAX = cfg.lmax || 12, MB = 8, MS = 40;
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let cur = null, sweep = null, sweepKey = '';
      function compute() {
        const ex = exactLevel(st.kind, st.lam, st.x0, st.level, MS);
        const c = firstAmps(st.kind, st.lam, st.x0, st.level, MS);
        // first-order state on the exact grid, normalized
        const fo = new Float64Array(ex.x.length);
        for (let i = 0; i < ex.x.length; i++) { let v = Math.SQRT2 * Math.sin(st.level * PI * ex.x[i]); for (let m = 1; m <= MS; m++) if (c[m]) v += c[m] * Math.SQRT2 * Math.sin(m * PI * ex.x[i]); fo[i] = v; }
        let nn = 0; for (let i = 0; i < fo.length; i++) nn += fo[i] * fo[i]; nn = Math.sqrt(nn * (ex.x[1] - ex.x[0])) || 1;
        let fid = 0; for (let i = 0; i < fo.length; i++) { fo[i] /= nn; fid += fo[i] * ex.psi[i]; }
        fid = Math.pow(fid * (ex.x[1] - ex.x[0]), 2);
        // dominant mixed level
        let mDom = st.level === 1 ? 2 : 1, best = -1;
        for (let m = 1; m <= MB; m++) { if (m === st.level) continue; const v = Math.abs(mel(st.kind, m, st.level, st.x0) / (E0(st.level) - E0(m))); if (v > best + 1e-12) { best = v; mDom = m; } }
        cur = { ex: ex, c: c, fo: fo, fid: fid, mDom: mDom, E1st: st.level * st.level + st.lam * mel(st.kind, st.level, st.level, st.x0) };
        const key = st.kind + ':' + st.x0.toFixed(3) + ':' + st.level;
        if (key !== sweepKey) {
          sweepKey = key;
          const ls = [], exa = [];
          for (let i = 0; i <= 24; i++) { const l = LMAX * i / 24; ls.push(l); const e = exactLevel(st.kind, l, st.x0, st.level, MB); exa.push(e.ov[mDom] / e.ov[st.level]); }
          sweep = { ls: ls, ex: exa, slope: E1 * mel(st.kind, mDom, st.level, st.x0) / (E0(st.level) - E0(mDom)), m: mDom };
        }
      }
      // ---------- controls ----------
      const ctl = env.controls;
      let cX0 = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Perturbation $H\' = \\lambda E_1 f(x)$', options: kinds.map(k => [k, WK[k].label]), value: st.kind, onChange: v => { st.kind = v; sync(); compute(); } });
        UI.slider(ctl, { label: 'Strength $\\lambda$ (units of $E_1$)', min: 0, max: LMAX, step: 0.05, value: st.lam, fmt: v => v.toFixed(2), onInput: v => { st.lam = v; compute(); } });
        cX0 = UI.slider(ctl, { label: 'Bump center $x_0/a$', min: 0.1, max: 0.9, step: 0.01, value: st.x0, fmt: v => v.toFixed(2), onInput: v => { st.x0 = v; compute(); } });
        UI.seg(ctl, { label: 'Level $n$', options: [[1, '1'], [2, '2'], [3, '3']], value: st.level, onChange: v => { st.level = +v; compute(); } });
        UI.msg(ctl, 'Units: $\\hbar = m = a = 1$, energies in units of $E_1 = \\pi^2\\hbar^2/2ma^2$. Purple: the exact state of level $n$ (finite differences). Teal: the first-order state $\\psi_n^0 + \\sum_m c_m\\psi_m^0$ with $c_m = H\'_{mn}/(E_n^0 - E_m^0)$, normalized. Gray: the unperturbed state.');
      }
      function sync() { if (cX0) cX0.el.hidden = !WK[st.kind].pos; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'm', label: 'largest mixing' }, { key: 'c1', label: 'first order $c_m$' }, { key: 'cx', label: 'exact ratio' }, { key: 'e1', label: 'first-order $E_n/E_1$' }, { key: 'ex', label: 'exact $E_n/E_1$' }, { key: 'f', label: 'overlap with exact' }]);
      compute();
      env.loop(() => { if (!env.stage) draw(); });
      function layout(w, hh) {
        const fs = S.fs, top = Math.round(fs * 2.4), bot = Math.round(fs * (env.stage ? 4.0 : 3.2));
        if (w / hh >= 1.3) {
          const split = Math.round(w * 0.46), padL = Math.round(fs * 3.2);
          const A = { x: padL, y: top, w: split - padL - fs * 1.5, h: hh - top - bot };
          const rx = split + fs * 3.4, rw = w - rx - fs * 1.4, gap = fs * 4.2, h1 = (hh - top - bot - gap) * 0.5;
          return { A: A, B: { x: rx, y: top, w: rw, h: h1 }, C: { x: rx, y: top + h1 + gap, w: rw, h: h1 } };
        }
        const padL = Math.round(fs * 3.2), hA = (hh - top - bot) * 0.48;
        const A = { x: padL, y: top, w: w - padL - fs * 1.5, h: hA };
        const y2 = top + hA + fs * 4.6, h2 = hh - y2 - bot, half = (w - padL - fs * 5.5) / 2;
        return { A: A, B: { x: padL, y: y2, w: half, h: h2 }, C: { x: padL + half + fs * 4, y: y2, w: half, h: h2 } };
      }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs, L = layout(w, hh);
        const ex = cur.ex, n = st.level;
        // ----- panel A: the states, with the perturbation shape along the floor -----
        const F = P.frame(L.A.x, L.A.y, L.A.w, L.A.h, [-0.06, 1.06], [-2.15, 1.95]);
        P.grid(ctx, F, c, { font: fs, xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2'), yticks: [-1, 0, 1], zero: true });
        lab(ctx, 'Level ' + n + ': the state ψ(x)', F.x, F.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.85;
        ctx.fillRect(F.X(-0.06), F.y, F.X(0) - F.X(-0.06), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.06) - F.X(1), F.h); ctx.restore();
        // the perturbation, drawn as a gray profile in the bottom band (shape only)
        const f = shape(st.kind, st.x0), xsP = N.linspace(0, 1, 301);
        let fmin = Infinity, fmax = -Infinity; xsP.forEach(x => { const v = f(x); fmin = Math.min(fmin, v); fmax = Math.max(fmax, v); });
        const span = Math.max(1e-9, fmax - fmin), base = -2.1, top = -1.62, Vs = Array.from(xsP).map(x => base + (top - base) * (f(x) - fmin) / span);
        if (st.lam > 0) P.potential(ctx, F, xsP, Vs, c, { alpha: 0.75, base: base });
        mono(ctx, 'H′ (shape)', F.X(1.06) - 4, F.Y(top) - fs * 0.5, fs - 2, c.fg3, 'right');
        const x0s = N.linspace(0, 1, 301);
        P.path(ctx, F, x0s, Array.from(x0s).map(x => Math.SQRT2 * Math.sin(n * PI * x)), { color: c.fg3, width: S.thin + 0.4 });
        P.path(ctx, F, ex.x, ex.psi, { color: c.purple, width: S.lw + 1.4 });
        P.path(ctx, F, ex.x, cur.fo, { color: c.teal, width: S.lw - 0.4 });
        legendRow(ctx, [['old ψₙ⁰', c.fg3], ['exact', c.purple], ['first order', c.teal]], F.x + fs * 0.4, F.y + fs * 1.3, fs - 1, c);
        // ----- panel B: amplitudes -----
        const vals = [];
        for (let m = 1; m <= MB; m++) { if (m === n) continue; vals.push(cur.c[m], ex.ov[m] / ex.ov[n]); }
        let vmax = Math.max(0.02, ...vals.map(Math.abs)) * 1.18;
        const G = P.frame(L.B.x, L.B.y, L.B.w, L.B.h, [0.4, MB + 0.6], [-vmax, 1.5 * vmax]);
        P.grid(ctx, G, c, { font: fs, xticks: Array.from({ length: MB }, (_, i) => i + 1), fmtX: v => 'm=' + v, yticks: N.niceTicks(-vmax, vmax, 4) });
        lab(ctx, 'Amount of each old state ψₘ⁰ mixed in', G.x, G.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        const bw = G.X(0.32) - G.X(0);
        for (let m = 1; m <= MB; m++) {
          if (m === n) { mono(ctx, 'n', G.X(m), G.Y(0) - fs * 0.6, fs, c.fg3, 'center'); continue; }
          [[cur.c[m], c.teal, -0.17], [ex.ov[m] / ex.ov[n], c.purple, 0.17]].forEach(([v, col, off]) => {
            const x0 = G.X(m + off) - bw / 2, y0 = G.Y(0), y1 = G.Y(v);
            ctx.save(); ctx.fillStyle = col; ctx.fillRect(x0, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0))); ctx.restore();
          });
        }
        legendRow(ctx, [['first order cₘ', c.teal], ['exact ⟨ψₘ⁰|ψₙ⟩ / ⟨ψₙ⁰|ψₙ⟩', c.purple]], G.x + fs * 0.4, G.y + fs * 1.3, fs - 1, c);
        // ----- panel C: the largest amplitude versus λ -----
        const sw = sweep, mD = sw.m;
        const all = sw.ex.map(Math.abs).concat([Math.abs(sw.slope * LMAX)]);
        const ymax = Math.max(0.02, ...all) * 1.1;
        const sgn = sw.slope < 0 ? -1 : 1;
        const H = P.frame(L.C.x, L.C.y, L.C.w, L.C.h, [0, LMAX], [0, ymax]);
        P.grid(ctx, H, c, { font: fs, ny: 4, nx: 6 });
        lab(ctx, 'Size of the amount of ψ' + mD + '⁰ versus λ', H.x, H.y - Math.round(fs * 0.8), fs + 1, c.fg2);
        mono(ctx, 'λ', H.x + H.w / 2, H.y + H.h + fs * 2.4, fs - 1, c.fg3, 'center');
        P.path(ctx, H, [0, LMAX], [0, Math.abs(sw.slope) * LMAX], { color: c.teal, width: S.lw });
        P.path(ctx, H, sw.ls, sw.ex.map(v => sgn * v), { color: c.purple, width: S.lw + 0.6 });
        P.vline(ctx, H, st.lam, { color: c.fg3, width: 1 });
        P.dot(ctx, H.X(st.lam), H.Y(Math.abs(cur.c[mD])), { r: S.dot, color: c.teal, ring: c.bg });
        P.dot(ctx, H.X(st.lam), H.Y(sgn * ex.ov[mD] / ex.ov[n]), { r: S.dot, color: c.purple, ring: c.bg });
        if (env.stage) mono(ctx, 'λ = ' + st.lam.toFixed(2) + '    c' + mD + ': first order ' + cur.c[mD].toFixed(3) + '    exact ' + (ex.ov[mD] / ex.ov[n]).toFixed(3), L.A.x, hh - fs * 0.5, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('m', 'm = ' + mD); ro.set('c1', U.fmt(cur.c[mD], 4)); ro.set('cx', U.fmt(ex.ov[mD] / ex.ov[n], 4));
        ro.set('e1', U.fmt(cur.E1st, 4)); ro.set('ex', U.fmt(ex.E, 4)); ro.set('f', U.fmt(cur.fid, 5));
      }
      let lastKey = '';
      return {
        set(p) {
          let ch = false;
          if (p.kind && WK[p.kind] && p.kind !== st.kind) { st.kind = p.kind; ch = true; }
          if (p.lambda !== undefined) { st.lam = p.lambda; ch = true; }
          if (p.x0 !== undefined) { st.x0 = p.x0; ch = true; }
          if (p.level !== undefined) { st.level = p.level; ch = true; }
          if (ch) { sync(); compute(); }
        },
        frame(s) {
          const v = animValues(cfg, { lambda: cfg.lambda !== undefined ? cfg.lambda : st.lam }, s);
          const key = v.lambda.toFixed(3);
          if (cfg.anim && key !== lastKey) { lastKey = key; st.lam = v.lambda; compute(); }
          draw();
        }
      };
    }
  });
  // ======================================================================
  // q6aBox: square box [0,1]², ħ = m = 1, E₁ = π²/2, ψ_nm = 2 sin(nπx) sin(mπy), E_nm = (n² + m²)E₁.
  // A Gaussian impurity of width w and strength S = ∫V d²r (units of E₁a²) at r₀:
  //   V = S/(πw²) exp(−|r − r₀|²/w²), which factorizes, so ⟨nm|V|n'm'⟩ = S·gx(n, n')·gy(m, m').
  // cfg: { x0, y0, strength, width }      set({ x0, y0, strength })
  // ======================================================================
  const BX = { M: 10, w: 0.05, grid: 600 };
  // g(n, n') = ∫₀¹ 2 sin(nπx) sin(n'πx) e^{−(x − x0)²/w²}/(√π w) dx, for n, n' = 1..M (Simpson)
  function gaussMel(x0, w, M) {
    const K = BX.grid, h = 1 / K, out = [];
    const wt = new Float64Array(K + 1), gs = new Float64Array(K + 1);
    for (let i = 0; i <= K; i++) { const x = i * h; wt[i] = (i === 0 || i === K ? 1 : i % 2 ? 4 : 2) * h / 3; gs[i] = Math.exp(-(x - x0) * (x - x0) / (w * w)) / (Math.sqrt(PI) * w); }
    const S = []; for (let n = 1; n <= M; n++) { const r = new Float64Array(K + 1); for (let i = 0; i <= K; i++) r[i] = Math.sin(n * PI * i * h); S.push(r); }
    for (let a = 0; a < M; a++) { out.push(new Float64Array(M)); }
    for (let a = 0; a < M; a++) for (let b = a; b < M; b++) { let t = 0; for (let i = 0; i <= K; i++) t += wt[i] * 2 * S[a][i] * S[b][i] * gs[i]; out[a][b] = t; out[b][a] = t; }
    return out;
  }
  const RAMP = { dark: [[10, 10, 11], [123, 47, 190], [236, 226, 248]], light: [[255, 255, 255], [169, 107, 219], [58, 15, 90]] };
  function rampCol(mode, v) { const R = RAMP[mode === 'light' ? 'light' : 'dark']; const [u, w, f] = v < 0.5 ? [R[0], R[1], v / 0.5] : [R[1], R[2], (v - 0.5) / 0.5]; return [u[0] + (w[0] - u[0]) * f, u[1] + (w[1] - u[1]) * f, u[2] + (w[2] - u[2]) * f]; }

  QM.sim('q6aBox', {
    title: 'Good states in a square box',
    tag: 'DEGENERATE PERTURBATION THEORY',
    mount(env, cfg) {
      const st = { x0: cfg.x0 !== undefined ? cfg.x0 : 0.333, y0: cfg.y0 !== undefined ? cfg.y0 : 0.25, S: cfg.strength !== undefined ? cfg.strength : 0.15 };
      const w = cfg.width || BX.w, M = BX.M, E1 = PI * PI / 2;
      const S_ = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 2.0 });
      const NI = 110;
      const imgs = typeof document !== 'undefined' ? [document.createElement('canvas'), document.createElement('canvas')] : [null, null];
      imgs.forEach(im => { if (im) { im.width = NI; im.height = NI; } });
      let cur = null, dirty = true, imgKey = '';
      function compute() {
        const gx = gaussMel(st.x0, w, M), gy = gaussMel(st.y0, w, M);
        // first order inside the pair (12), (21): exact Gaussian matrix elements
        const W11 = st.S * gx[0][0] * gy[1][1], W22 = st.S * gx[1][1] * gy[0][0], W12 = st.S * gx[0][1] * gy[1][0];
        const av = (W11 + W22) / 2, hd = Math.sqrt(((W11 - W22) / 2) * ((W11 - W22) / 2) + W12 * W12);
        // eigenvector of the larger eigenvalue: (W12, E+ − W11) or, if W12 ≈ 0, a basis vector
        let va = [1, 0];
        if (Math.abs(W12) > 1e-14) { const v = [W12, av + hd - W11], nv = Math.hypot(v[0], v[1]); va = [v[0] / nv, v[1] / nv]; }
        else va = W11 >= W22 ? [1, 0] : [0, 1];
        if (va[0] < 0 || (va[0] === 0 && va[1] < 0)) va = [-va[0], -va[1]];
        const vb = [-va[1], va[0]];
        // numerical diagonalization in the M × M box basis
        const idx = [], H = [];
        for (let n = 1; n <= M; n++) for (let m = 1; m <= M; m++) idx.push([n, m]);
        const D = idx.length;
        for (let i = 0; i < D; i++) { const row = new Array(D); for (let j = 0; j < D; j++) row[j] = st.S * gx[idx[i][0] - 1][idx[j][0] - 1] * gy[idx[i][1] - 1][idx[j][1] - 1] / E1; row[i] += idx[i][0] * idx[i][0] + idx[i][1] * idx[i][1]; H.push(row); }
        const r = N.eigSym(H);
        const i12 = idx.findIndex(q => q[0] === 1 && q[1] === 2), i21 = idx.findIndex(q => q[0] === 2 && q[1] === 1);
        const wts = r.vectors.map(v => v[i12] * v[i12] + v[i21] * v[i21]);
        const order = wts.map((x, i) => i).sort((a, b) => wts[b] - wts[a]).slice(0, 2).sort((a, b) => r.values[a] - r.values[b]);
        const exa = order.map(i => r.values[i] - 5);
        const p = 2 * Math.sin(PI * st.x0) * Math.sin(2 * PI * st.y0), q = 2 * Math.sin(2 * PI * st.x0) * Math.sin(PI * st.y0);
        cur = { e1: [(av - hd) / E1, (av + hd) / E1], ex: exa, va: va, vb: vb, p: p, q: q, wsum: order.map(i => wts[i]) };
        dirty = false;
      }
      function paint(mode) {
        const key = mode + ':' + cur.va[0].toFixed(4) + ':' + cur.va[1].toFixed(4);
        if (key === imgKey || !imgs[0]) return;
        imgKey = key;
        [[cur.vb, 0], [cur.va, 1]].forEach(([v, k]) => {
          const ctx = imgs[k].getContext('2d'), id = ctx.createImageData(NI, NI), vals = new Float32Array(NI * NI);
          let mx = 1e-12;
          for (let j = 0; j < NI; j++) { const y = (NI - 1 - j + 0.5) / NI, s1 = Math.sin(PI * y), s2 = Math.sin(2 * PI * y); for (let i = 0; i < NI; i++) { const x = (i + 0.5) / NI, f = 2 * (v[0] * Math.sin(PI * x) * s2 + v[1] * Math.sin(2 * PI * x) * s1), d = f * f; vals[j * NI + i] = d; if (d > mx) mx = d; } }
          for (let t = 0; t < NI * NI; t++) { const col = rampCol(mode, Math.pow(vals[t] / mx, 0.8)); id.data[4 * t] = col[0]; id.data[4 * t + 1] = col[1]; id.data[4 * t + 2] = col[2]; id.data[4 * t + 3] = 255; }
          ctx.putImageData(id, 0, 0);
        });
      }
      const ctl = env.controls;
      if (!env.stage) {
        UI.slider(ctl, { label: 'Impurity position $x_0/a$', min: 0.05, max: 0.95, step: 0.005, value: st.x0, fmt: v => v.toFixed(3), onInput: v => { st.x0 = v; dirty = true; } });
        UI.slider(ctl, { label: 'Impurity position $y_0/a$', min: 0.05, max: 0.95, step: 0.005, value: st.y0, fmt: v => v.toFixed(3), onInput: v => { st.y0 = v; dirty = true; } });
        UI.slider(ctl, { label: 'Strength $S$ (units of $E_1a^2$)', min: 0, max: 0.3, step: 0.005, value: st.S, fmt: v => v.toFixed(3), onInput: v => { st.S = v; dirty = true; } });
        UI.msg(ctl, 'Units: $\\hbar = m = a = 1$, $E_1 = \\pi^2/2$. The impurity is a Gaussian bump of width $0.05a$ with $\\int V\'\\,\\dd^2r = S$. First order diagonalizes the $2\\times2$ matrix $W$ inside the level $5E_1$. The numerical levels come from diagonalizing the full Hamiltonian in the 100 states with $n, m \\le 10$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'p', label: '$p = \\psi_{12}(\\vb r_0)$' }, { key: 'q', label: '$q = \\psi_{21}(\\vb r_0)$' }, { key: 'w', label: '$\\ket{+}$ weights' }, { key: 's1', label: 'first-order gap' }, { key: 'sx', label: 'numerical gap' }, { key: 'th', label: 'mixing angle' }]);
      let since_ = 1;
      env.loop(dt => { since_ += dt || 0; if (dirty && since_ > 0.06) { since_ = 0; compute(); } if (!env.stage) draw(); });
      compute();
      function draw() {
        const c = env.colors(), mode = env.mode();
        paint(mode);
        cv.begin();
        const ctx = cv.ctx, W_ = cv.w, hh = cv.h, fs = S_.fs;
        const top = Math.round(fs * 3.2), bot = Math.round(fs * 2.4);
        const side = Math.min((W_ * 0.66 - fs * 4) / 2, hh - top - bot - fs * 2.6);
        const x1 = fs * 1.5, x2 = x1 + side + fs * 1.6, yb = top;
        [[0, x1, c.teal, 'good state |−⟩: zero at the impurity'], [1, x2, c.purple, 'good state |+⟩: largest there']].forEach(([k, x, col, t]) => {
          if (imgs[k]) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(imgs[k], x, yb, side, side); ctx.restore(); }
          ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, yb + 0.5, side - 1, side - 1); ctx.restore();
          lab(ctx, t, x, yb - fs * 0.8, fs, col);
          P.dot(ctx, x + st.x0 * side, yb + (1 - st.y0) * side, { r: S_.dot + 1.5, color: c.gold, ring: c.bg, ringWidth: 2 });
        });
        mono(ctx, 'gold dot: the impurity', x1, yb + side + fs * 1.8, fs - 1, c.gold);
        // level diagram, energies measured from 5E₁ in units of E₁
        const Lx = x2 + side + fs * 4.2, Lw = W_ - Lx - fs * 1.2;
        const ymax = Math.max(0.3, cur.e1[1], cur.ex[1]) * 1.25, ymin = Math.min(-0.08 * ymax, cur.ex[0] * 1.25);
        const F = P.frame(Lx, yb, Lw, side, [0, 3], [ymin, ymax]);
        P.grid(ctx, F, c, { font: fs, xticks: false, ny: 4 });
        lab(ctx, 'E − 5E₁ (units of E₁)', F.x, yb - fs * 0.8, fs, c.fg2);
        const cols = [[0.15, 0.85, 'old', [0, 0], c.fg2], [1.15, 1.85, 'first order', cur.e1, c.teal], [2.15, 2.85, 'numerical', cur.ex, c.purple]];
        cols.forEach(([a, b, t, ev, col]) => {
          ev.forEach((e, i) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = S_.lw + 0.6; ctx.beginPath(); ctx.moveTo(F.X(a), F.Y(e) + (t === 'old' ? (i ? 2 : -2) : 0)); ctx.lineTo(F.X(b), F.Y(e) + (t === 'old' ? (i ? 2 : -2) : 0)); ctx.stroke(); ctx.restore(); });
          t.split(' ').forEach((wd, k) => mono(ctx, wd, F.X((a + b) / 2), F.y + F.h + fs * (1.4 + 1.15 * k), fs - 1, c.fg3, 'center'));
        });
        P.stamp(ctx, W_, hh, c, { size: env.stage ? 15 : 11 });
        const th = Math.atan2(cur.va[1], cur.va[0]) * 180 / PI;
        ro.set('p', U.fmt(cur.p, 3)); ro.set('q', U.fmt(cur.q, 3)); ro.set('w', U.fmt(cur.va[0] * cur.va[0], 3) + ', ' + U.fmt(cur.va[1] * cur.va[1], 3));
        ro.set('s1', U.fmt(cur.e1[1] - cur.e1[0], 4) + ' E₁'); ro.set('sx', U.fmt(cur.ex[1] - cur.ex[0], 4) + ' E₁'); ro.set('th', U.fmt(th, 1) + '°');
      }
      return {
        set(p) { ['x0', 'y0'].forEach(k => { if (p[k] !== undefined) { st[k] = p[k]; dirty = true; } }); if (p.strength !== undefined) { st.S = p.strength; dirty = true; } if (dirty) compute(); },
        frame() { draw(); }
      };
    }
  });

  // ======================================================================
  // q6aFine: one shell n of a hydrogen-like ion with nuclear charge Z (infinite nuclear mass).
  //   Bohr:        Eₙ = −Z² Ry/n²
  //   first order: Eₙⱼ − Eₙ = Eₙ (Zα)²/n² · (n/(j + ½) − ¾)
  //   Dirac:       E = mc² [1 + (Zα/(n − k + √(k² − (Zα)²)))²]^(−1/2) − mc², k = j + ½
  //   Lamb shift (hydrogen, n = 2 only): 2S½ raised by h × 1057.8 MHz
  // cfg: { n, Z, dirac, lamb, zmax, anim }      set({ n, Z, dirac, lamb })
  // ======================================================================
  const HF = { alpha: 1 / 137.035999, mc2: 510998.95, h: 4.135667696e-15 };
  HF.Ry = 0.5 * HF.alpha * HF.alpha * HF.mc2;
  HF.lamb2S = 1057.8e6 * HF.h;
  const hfBohr = (n, Z) => -Z * Z * HF.Ry / (n * n);
  const hfFirst = (n, j, Z) => hfBohr(n, Z) * Math.pow(Z * HF.alpha, 2) / (n * n) * (n / (j + 0.5) - 0.75);
  const hfDirac = (n, j, Z) => { const k = j + 0.5, za = Z * HF.alpha; return HF.mc2 / Math.sqrt(1 + Math.pow(za / (n - k + Math.sqrt(k * k - za * za)), 2)) - HF.mc2 - hfBohr(n, Z); };
  const JSUB = { 0.5: '₁/₂', 1.5: '₃/₂', 2.5: '₅/₂', 3.5: '₇/₂' };
  function eUnit(v) { const a = Math.abs(v); return a < 1e-3 ? [1e6, 'μeV'] : a < 1 ? [1e3, 'meV'] : a < 1e3 ? [1, 'eV'] : [1e-3, 'keV']; }
  function fUnit(eV) { const f = Math.abs(eV) / HF.h; return f < 1e12 ? U.sig(f / 1e9, 4) + ' GHz' : f < 1e15 ? U.sig(f / 1e12, 4) + ' THz' : U.sig(f / 1e15, 4) + ' PHz'; }

  QM.sim('q6aFine', {
    title: 'Fine structure of hydrogen-like ions',
    tag: 'FINE STRUCTURE',
    mount(env, cfg) {
      const st = { n: cfg.n || 2, Z: cfg.Z || 1, dirac: cfg.dirac !== false, lamb: !!cfg.lamb };
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let cZ = null, cL = null;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Shell $n$', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], value: st.n, onChange: v => { st.n = +v; sync(); } });
        cZ = UI.slider(ctl, { label: 'Nuclear charge $Z$', min: 1, max: 92, step: 1, value: st.Z, fmt: v => String(v), onInput: v => { st.Z = v; sync(); } });
        UI.toggle(ctl, { label: 'Dirac’s exact energies', value: st.dirac, onChange: v => { st.dirac = v; } });
        cL = UI.toggle(ctl, { label: 'Lamb shift of $2S_{1/2}$ (hydrogen)', value: st.lamb, onChange: v => { st.lamb = v; } });
        UI.msg(ctl, 'One electron bound to a nucleus of charge $Z$ (hydrogen is $Z = 1$), with the nucleus treated as infinitely heavy. Levels are measured from the Bohr energy $E_n = -Z^2(13.606\\ \\text{eV})/n^2$. Teal: the first-order fine-structure formula. Purple: Dirac’s exact energies. The lower panel shows the largest splitting of the shell (for $n = 1$, the shift of the only level) divided by $|E_n|$, on logarithmic axes.');
      }
      function sync() { if (cL) cL.el.hidden = !(st.n === 2 && st.Z === 1); }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'za', label: '$Z\\alpha$' }, { key: 'b', label: 'Bohr energy' }, { key: 'f', label: 'first-order gap' }, { key: 'd', label: 'Dirac gap' }, { key: 'hz', label: 'Dirac gap / $h$' }, { key: 'r', label: 'Dirac / first order' }]);
      env.loop(() => { if (!env.stage) draw(); });
      const gapOf = (fn, n, Z) => (n === 1 ? Math.abs(fn(1, 0.5, Z)) : fn(n, n - 0.5, Z) - fn(n, 0.5, Z));
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs, n = st.n, Z = st.Z;
        const lambOn = st.lamb && n === 2 && Z === 1;
        const js = []; for (let k = 0; k < n; k++) js.push(k + 0.5);
        const first = js.map(j => hfFirst(n, j, Z)), dir = js.map(j => hfDirac(n, j, Z));
        const all = first.concat(st.dirac ? dir : [], [0]);
        const [mul, unit] = eUnit(Math.min(...all));
        let lo = Math.min(...all) * mul, hi = Math.max(...all) * mul, pad = (hi - lo) * 0.14 || 1; lo -= pad; hi += pad;
        if (lambOn) hi = Math.max(hi, (dir[0] + HF.lamb2S) * mul + pad);
        // ----- panel A: level diagram -----
        const top = Math.round(fs * 2.6), bot = Math.round(fs * (env.stage ? 4.2 : 3.4));
        const Aw = Math.round(w * 0.5);
        const F = P.frame(fs * 4.6, top, Aw - fs * 6, hh - top - bot, [0, 3], [lo, hi]);
        P.grid(ctx, F, c, { font: fs, xticks: false, ny: 5 });
        lab(ctx, 'Shell n = ' + n + ', Z = ' + Z + ': E − Eₙ (' + unit + ')', F.x - fs * 3.4, F.y - fs * 0.9, fs + 1, c.fg2);
        const seg = (x0, x1, y, col, wd) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(F.X(x0), F.Y(y)); ctx.lineTo(F.X(x1), F.Y(y)); ctx.stroke(); ctx.restore(); };
        seg(0.1, 0.8, 0, c.fg3, S.lw);
        mono(ctx, 'Bohr', F.X(0.45), F.y + F.h + fs * 1.4, fs - 1, c.fg3, 'center');
        js.forEach((j, k) => {
          seg(1.0, 1.75, first[k] * mul, c.teal, S.lw + 0.8);
          if (st.dirac) seg(1.85, 2.6, dir[k] * mul, c.purple, S.lw + 0.8);
          const terms = []; if (j - 0.5 >= 0) terms.push(n + 'SPDF'[j - 0.5] + JSUB[j]); if (j + 0.5 <= n - 1) terms.push(n + 'SPDF'[j + 0.5] + JSUB[j]);
          const ly = F.Y((st.dirac ? Math.min(first[k], dir[k]) : first[k]) * mul) + fs * 1.15;
          mono(ctx, terms.join(', '), F.X(1.8), ly, fs - 1, c.fg2, 'center');
        });
        if (lambOn) { seg(1.85, 2.6, (dir[0] + HF.lamb2S) * mul, c.gold, S.lw + 0.4); mono(ctx, '2S₁/₂ (Lamb)', F.X(2.62) + 4, F.Y((dir[0] + HF.lamb2S) * mul) + fs * 0.35, fs - 2, c.gold); }
        mono(ctx, 'first order', F.X(1.375), F.y + F.h + fs * 1.4, fs - 1, c.teal, 'center');
        if (st.dirac) mono(ctx, 'Dirac', F.X(2.225), F.y + F.h + fs * 1.4, fs - 1, c.purple, 'center');
        // ----- panel B: gap / |Eₙ| versus Z, log-log -----
        const Bx = Aw + fs * 4.2, Bw = w - Bx - fs * 1.6;
        const L10 = Math.log10, Zs = []; for (let z = 1; z <= 100; z += 1) Zs.push(z);
        const q1 = Zs.map(z => gapOf(hfFirst, n, z) / Math.abs(hfBohr(n, z))), qd = Zs.map(z => (z * HF.alpha < 0.999 ? gapOf(hfDirac, n, z) / Math.abs(hfBohr(n, z)) : NaN));
        const ymin = Math.floor(L10(q1[0])), ymax = Math.ceil(L10(Math.max(...qd.filter(isFinite), ...q1)));
        const G = P.frame(Bx, top, Bw, hh - top - bot, [0, 2], [ymin, ymax]);
        const yt = []; for (let k = ymin; k <= ymax; k++) yt.push(k);
        P.grid(ctx, G, c, { font: fs, yticks: yt, fmtY: v => '10' + String(v).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]), xticks: [0, 1, 2], fmtX: v => String(Math.pow(10, v)), zero: false });
        lab(ctx, n === 1 ? 'Shift of the 1S level ÷ |E₁|' : 'Largest gap in the shell ÷ |Eₙ|', G.x, G.y - fs * 0.9, fs + 1, c.fg2);
        mono(ctx, 'Z', G.x + G.w / 2, G.y + G.h + fs * 2.4, fs - 1, c.fg3, 'center');
        P.path(ctx, G, Zs.map(L10), q1.map(L10), { color: c.teal, width: S.lw });
        if (st.dirac) P.path(ctx, G, Zs.map(L10), qd.map(v => (isFinite(v) ? L10(v) : NaN)), { color: c.purple, width: S.lw });
        P.vline(ctx, G, L10(Z), { color: c.fg3, width: 1 });
        const g1 = gapOf(hfFirst, n, Z), gd = gapOf(hfDirac, n, Z), bE = Math.abs(hfBohr(n, Z));
        P.dot(ctx, G.X(L10(Z)), G.Y(L10(g1 / bE)), { r: S.dot, color: c.teal, ring: c.bg });
        if (st.dirac) P.dot(ctx, G.X(L10(Z)), G.Y(L10(gd / bE)), { r: S.dot, color: c.purple, ring: c.bg });
        mono(ctx, 'first order: slope 2, (Zα)²', G.X(0.06), G.Y(ymax - 0.45 * (ymax - ymin)), fs - 1, c.teal);
        if (st.dirac) mono(ctx, 'Dirac', G.X(0.06), G.Y(ymax - 0.45 * (ymax - ymin)) + fs * 1.4, fs - 1, c.purple);
        if (env.stage) mono(ctx, 'Z = ' + Z + '    Zα = ' + (Z * HF.alpha).toFixed(3) + '    gap: first order ' + U.sig(g1 * eUnit(g1)[0], 4) + ' ' + eUnit(g1)[1] + (st.dirac ? ',  Dirac ' + U.sig(gd * eUnit(g1)[0], 4) + ' ' + eUnit(g1)[1] : ''), F.x - fs * 3.4, hh - fs * 0.5, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const [m1, u1] = eUnit(g1);
        ro.set('za', (Z * HF.alpha).toFixed(4)); ro.set('b', U.sig(hfBohr(n, Z), 5) + ' eV');
        ro.set('f', U.sig(g1 * m1, 5) + ' ' + u1); ro.set('d', U.sig(gd * m1, 5) + ' ' + u1); ro.set('hz', fUnit(gd)); ro.set('r', (gd / g1).toFixed(5));
      }
      return {
        set(p) { if (p.n) st.n = p.n; if (p.Z !== undefined) { st.Z = Math.round(p.Z); if (cZ) cZ.set(st.Z, true); } ['dirac', 'lamb'].forEach(k => { if (p[k] !== undefined) st[k] = !!p[k]; }); sync(); },
        frame(s) { const v = animValues(cfg, { Z: cfg.Z || st.Z }, s); if (cfg.anim) { st.Z = Math.max(1, Math.round(v.Z)); if (v.n) st.n = v.n; } draw(); }
      };
    }
  });
})();
