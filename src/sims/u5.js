/* Unit 5 simulations: identical particles and matter.
   twoParticles  two particles in an infinite well: |Ψ(x₁,x₂)|² for distinguishable particles, bosons, and fermions
   shells        filling atomic subshells with Hund's rules (Z = 1 to 36), beside the first ionization energies
   fermiSea      a square box's k-space lattice filled two electrons per state: Fermi circle, E_F, ⟨E⟩
   bands         the Dirac comb: f(z) = cos z + β sin z / z, its allowed bands, and E(K) beside the free parabola
   Each sim states its units. On the lecture stage every sim draws as a pure function of the scene clock,
   so a seek or a still frame shows the right moment. Helpers shared with the Unit 5 lecture canvases
   are exported on QM.u5 (used only inside draw functions, never at load time). */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const U5 = QM.u5 = QM.u5 || {};
  const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sub = n => String(n).split('').map(d => SUB[+d] || d).join('');
  const sup = n => String(n).split('').map(d => SUP[+d] || d).join('');
  U5.sub = sub; U5.sup = sup;

  // ---------------------------------------------------------------- single-hue sequential ramp (densities)
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const RAMP_STOPS = { dark: ['#0A0A0B', '#2B1544', '#61309A', '#A96BDB', '#E9DAF8'], light: ['#FFFFFF', '#EADDF6', '#B385DF', '#782BBB', '#33104F'] };
  const rampCache = {};
  function ramp(mode) {
    mode = mode === 'dark' ? 'dark' : 'light';
    if (rampCache[mode]) return rampCache[mode];
    const s = RAMP_STOPS[mode].map(hexRGB), out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255 * (s.length - 1), k = Math.min(s.length - 2, Math.floor(t)), f = t - k;
      for (let q = 0; q < 3; q++) out[3 * i + q] = s[k][q] + (s[k + 1][q] - s[k][q]) * f;
    }
    return (rampCache[mode] = out);
  }
  U5.ramp = ramp;
  U5.rampColor = (mode, t) => { const L = ramp(mode), i = 3 * Math.max(0, Math.min(255, Math.round(t * 255))); return 'rgb(' + L[i] + ',' + L[i + 1] + ',' + L[i + 2] + ')'; };

  // A density grid { D (row j = x₂ index, column i = x₁ index), M, max } painted into an M × M offscreen canvas,
  // x₂ increasing upward. opts.max fixes the brightness scale so several maps can be compared honestly.
  function heatCanvas(dens, mode, opts) {
    if (typeof document === 'undefined') return null;
    opts = opts || {};
    const M = dens.M, cvs = document.createElement('canvas');
    cvs.width = M; cvs.height = M;
    const x = cvs.getContext('2d'), id = x.createImageData(M, M), L = ramp(mode), mx = opts.max || dens.max || 1;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const t = dens.D[j * M + i] / mx, k = 3 * Math.max(0, Math.min(255, Math.round(t * 255))), p = 4 * ((M - 1 - j) * M + i);
      id.data[p] = L[k]; id.data[p + 1] = L[k + 1]; id.data[p + 2] = L[k + 2]; id.data[p + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    return cvs;
  }
  U5.heatCanvas = heatCanvas;
  // Draw a square heat image at (x, y), side S. theta in [0, π] flips it about the diagonal x₁ = x₂
  // (bottom-left to top-right): theta = π is the exact reflection, which swaps the two coordinates.
  function drawHeat(ctx, img, x, y, S, theta, alpha) {
    if (!img) return;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.imageSmoothingEnabled = true;
    if (!theta) ctx.drawImage(img, x, y, S, S);
    else {
      const c = Math.cos(theta);
      ctx.translate(x + S / 2, y + S / 2);
      ctx.transform((1 + c) / 2, (c - 1) / 2, (c - 1) / 2, (1 + c) / 2, 0, 0);
      ctx.drawImage(img, -S / 2, -S / 2, S, S);
    }
    ctx.restore();
  }
  U5.drawHeat = drawHeat;

  // ======================================================================
  // twoParticles — two noninteracting particles in an infinite well of width a = 1, in one-particle states
  // n_a and n_b. Distinguishable: ψ_a(x₁)ψ_b(x₂). Identical: [ψ_a(x₁)ψ_b(x₂) ± ψ_b(x₁)ψ_a(x₂)]/√2.
  // Exchange shift: ⟨(x₁ − x₂)²⟩_± = ⟨(x₁ − x₂)²⟩_d ∓ 2|⟨x⟩_ab|², ⟨x⟩_ab = −8ab/(π²(a² − b²)²) when a + b is odd.
  // cfg: { na, nb, kind: 'dist'|'boson'|'fermion', res }   set({ na, nb, kind, swap })
  // ======================================================================
  const wpsi = (n, x) => Math.SQRT2 * Math.sin(n * PI * x);
  const KINDS = ['dist', 'boson', 'fermion'];
  const KIND_LABEL = { dist: 'distinguishable', boson: 'bosons', fermion: 'fermions' };
  const KIND_COLOR = { dist: 'sky', boson: 'teal', fermion: 'coral' };
  function twoAmp(na, nb, kind) {
    if (kind === 'dist') return (x1, x2) => wpsi(na, x1) * wpsi(nb, x2);
    if (na === nb) return kind === 'boson' ? (x1, x2) => wpsi(na, x1) * wpsi(na, x2) : null;
    const sg = kind === 'boson' ? 1 : -1;
    return (x1, x2) => (wpsi(na, x1) * wpsi(nb, x2) + sg * wpsi(nb, x1) * wpsi(na, x2)) * Math.SQRT1_2;
  }
  function twoDensity(na, nb, kind, M) {
    const D = new Float32Array(M * M);
    const pa = new Float64Array(M), pb = new Float64Array(M);
    for (let i = 0; i < M; i++) { const x = (i + 0.5) / M; pa[i] = wpsi(na, x); pb[i] = wpsi(nb, x); }
    if (kind === 'fermion' && na === nb) return { D: D, M: M, max: 0, empty: true };
    const ident = kind !== 'dist' && na !== nb, sg = kind === 'boson' ? 1 : -1;
    let mx = 0;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const v = ident ? (pa[i] * pb[j] + sg * pb[i] * pa[j]) * Math.SQRT1_2 : pa[i] * pb[j];
      const d = v * v; D[j * M + i] = d; if (d > mx) mx = d;
    }
    return { D: D, M: M, max: mx, empty: false };
  }
  const x2n = n => 1 / 3 - 1 / (2 * n * n * PI * PI);
  const xab = (a, b) => (a === b ? 0.5 : (a + b) % 2 ? -8 * a * b / (PI * PI * Math.pow(a * a - b * b, 2)) : 0);
  function exch(na, nb) {
    const d = x2n(na) + x2n(nb) - 0.5;
    if (na === nb) return { d: d, b: d, f: NaN, x: 0.5 };
    const e = 2 * xab(na, nb) * xab(na, nb);
    return { d: d, b: d - e, f: d + e, x: xab(na, nb) };
  }
  // P(both particles in the left half, 0 < x < a/2) = 1/4 ± |I_ab|², I_ab = ∫₀^{1/2} ψ_a ψ_b dx
  function leftHalf(na, nb, kind) {
    if (kind === 'dist' || (na === nb && kind === 'boson')) return 0.25;
    if (na === nb) return NaN;
    const I = Math.sin((na - nb) * PI / 2) / ((na - nb) * PI) - Math.sin((na + nb) * PI / 2) / ((na + nb) * PI);
    return 0.25 + (kind === 'boson' ? 1 : -1) * I * I;
  }
  // Density of the separation s = x₁ − x₂ on [−1, 1]: P(s) = ∫ |Ψ(x, x − s)|² dx
  function sepDist(na, nb, kind, K) {
    const f = twoAmp(na, nb, kind), ss = new Float64Array(K), ps = new Float64Array(K);
    for (let k = 0; k < K; k++) {
      const s = -1 + 2 * k / (K - 1); ss[k] = s;
      if (!f) continue;
      const lo = Math.max(0, s), hi = Math.min(1, 1 + s), n = 120, hh = (hi - lo) / n;
      let acc = 0;
      for (let q = 0; q < n; q++) { const x = lo + (q + 0.5) * hh, v = f(x, x - s); acc += v * v; }
      ps[k] = acc * hh;
    }
    return { s: ss, p: ps };
  }
  function marginal(na, nb, kind, which) {
    if (kind === 'dist') { const n = which === 1 ? na : nb; return x => 2 * Math.pow(Math.sin(n * PI * x), 2); }
    if (na === nb) return kind === 'boson' ? x => 2 * Math.pow(Math.sin(na * PI * x), 2) : () => 0;
    return x => Math.pow(Math.sin(na * PI * x), 2) + Math.pow(Math.sin(nb * PI * x), 2);
  }
  Object.assign(U5, { wpsi: wpsi, twoAmp: twoAmp, twoDensity: twoDensity, exch: exch, xab: xab, leftHalf: leftHalf, sepDist: sepDist, marginal: marginal, KIND_LABEL: KIND_LABEL, KIND_COLOR: KIND_COLOR });

  QM.sim('twoParticles', {
    title: 'Two particles in a box',
    tag: 'IDENTICAL PARTICLES',
    mount(env, cfg) {
      const st = { na: cfg.na || 1, nb: cfg.nb !== undefined ? cfg.nb : 2, kind: cfg.kind || 'dist', T: 0, prev: null, kindT: -10 };
      const FLIP = 1.3, FADE = 0.5;
      // Page: a swap animates, then commits (n_a and n_b trade places, sliders follow).
      // Stage: cue events are stored with their start times and replayed against scene time every frame.
      let flip = null, pend = null, data = null, imgMode = null;
      const events = [];
      const cache = new Map();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let sA = null, sB = null, segK = null;
      function setKind(k, t) { if (k === st.kind) return; st.prev = st.kind; st.kind = k; st.kindT = t; }
      if (!env.stage) {
        segK = UI.seg(ctl, { label: 'Particles', options: [['dist', 'Distinguishable'], ['boson', 'Bosons'], ['fermion', 'Fermions']], value: st.kind, onChange: v => setKind(v, st.T) });
        sA = UI.slider(ctl, { label: 'First state $n_a$', min: 1, max: 6, step: 1, value: st.na, fmt: v => String(v), onInput: v => { st.na = v; flip = null; recompute(); } });
        sB = UI.slider(ctl, { label: 'Second state $n_b$', min: 1, max: 6, step: 1, value: st.nb, fmt: v => String(v), onInput: v => { st.nb = v; flip = null; recompute(); } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Swap the labels', kind: 'primary', onClick: () => { if (!flip) flip = { t0: st.T }; } });
        UI.msg(ctl, 'The square is the $(x_1, x_2)$ plane for a well of width $a$. Stronger color means larger $|\\Psi(x_1,x_2)|^2$, on one scale for all three cases. The light line is the diagonal $x_1 = x_2$. The curves along the edges are the one-particle densities. **Swap the labels** reflects the plane across the diagonal.');
        UI.legend(env.legendEl, KINDS.map(k => ({ label: KIND_LABEL[k], color: QM.col(KIND_COLOR[k]) })));
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'd', label: '$\\langle (x_1 - x_2)^2\\rangle_d$' }, { key: 'b', label: '$\\langle (x_1 - x_2)^2\\rangle_+$' }, { key: 'f', label: '$\\langle (x_1 - x_2)^2\\rangle_-$' },
        { key: 'x', label: '$\\langle x\\rangle_{ab}$' }, { key: 'L', label: 'P(both in left half)' }]);
      function compute(na, nb) {
        const key = na + ',' + nb;
        if (cache.has(key)) return cache.get(key);
        const M = cfg.res || (env.stage ? 220 : 170);
        const dens = {}, sep = {};
        let mx = 0, smx = 0;
        KINDS.forEach(k => {
          dens[k] = twoDensity(na, nb, k, M); mx = Math.max(mx, dens[k].max);
          sep[k] = sepDist(na, nb, k, 241); for (let i = 0; i < sep[k].p.length; i++) smx = Math.max(smx, sep[k].p[i]);
        });
        const d = { na: na, nb: nb, dens: dens, sep: sep, max: mx, sepMax: smx, ex: exch(na, nb), imgs: null, mode: null };
        if (cache.size > 6) cache.clear();
        cache.set(key, d);
        return d;
      }
      function recompute() { data = compute(st.na, st.nb); }
      function images(d) {
        const mode = env.mode();
        if (!d.imgs || d.mode !== mode) { d.imgs = {}; KINDS.forEach(k => { d.imgs[k] = heatCanvas(d.dens[k], mode, { max: d.max }); }); d.mode = mode; }
        return d.imgs;
      }
      function commitSwap() {
        const a = st.na; st.na = st.nb; st.nb = a;
        if (sA) { sA.set(st.na, true); sB.set(st.nb, true); }
        recompute();
      }
      // what to show at time T: { na, nb, kind, prev, fade, th }
      function view(T) {
        if (!env.stage) {
          if (flip && T - flip.t0 >= FLIP) { flip = null; commitSwap(); }
          return { na: st.na, nb: st.nb, kind: st.kind, prev: st.prev, fade: st.prev ? U.clamp((T - st.kindT) / FADE, 0, 1) : 1, th: flip ? PI * U.easeInOut((T - flip.t0) / FLIP) : 0 };
        }
        let kind = st.kind, prev = null, kT = -1e9, swaps = 0, th = 0;
        events.forEach(e => {
          if (T < e.t0) return;
          if (e.kind && e.kind !== kind) { prev = kind; kind = e.kind; kT = e.t0; }
          if (e.swap) { if (T >= e.t0 + FLIP) swaps++; else th = PI * U.easeInOut((T - e.t0) / FLIP); }
        });
        const sw = swaps % 2 === 1;
        return { na: sw ? st.nb : st.na, nb: sw ? st.na : st.nb, kind: kind, prev: prev, fade: prev ? U.clamp((T - kT) / FADE, 0, 1) : 1, th: th };
      }
      recompute();
      env.loop(dt => { if (!env.stage) { st.T += dt; draw(); } });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stage = env.stage, fs = stage ? 18 : 12;
        const narrow = w < 560;
        const vw = view(st.T);
        data = compute(vw.na, vw.nb);
        const imgs = images(data);
        const mT = stage ? 62 : narrow ? 32 : 42, gap = stage ? 10 : 6;
        const padT = stage ? 30 : 22, padB = stage ? 54 : 34, padL = stage ? 64 : 34;
        let S = h - padT - mT - gap - padB;
        S = narrow ? Math.min(S, w - padL - gap - mT - 16) : Math.min(S, (w - padL) * 0.5);
        const hx = padL, hy = padT + mT + gap;
        const th = vw.th, fadeA = vw.fade, kind = vw.kind;
        // ---- heat map ----
        ctx.fillStyle = U5.rampColor(mode, 0); ctx.fillRect(hx, hy, S, S);
        if (vw.prev && fadeA < 1 && !data.dens[vw.prev].empty) drawHeat(ctx, imgs[vw.prev], hx, hy, S, th, 1 - fadeA);
        if (!data.dens[kind].empty) drawHeat(ctx, imgs[kind], hx, hy, S, th, fadeA);
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, hy + 0.5, S - 1, S - 1);
        ctx.save(); ctx.strokeStyle = c.fg2; ctx.globalAlpha = 0.7; ctx.lineWidth = stage ? 1.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(hx, hy + S); ctx.lineTo(hx + S, hy); ctx.stroke(); ctx.restore();
        P.text(ctx, 'x₁ = x₂', hx + S - 8, hy + fs + 6, { font: P.fonts.mono(fs - 1), color: c.fg2, align: 'right' });
        if (data.dens[kind].empty) {
          P.text(ctx, 'No such state', hx + S / 2, hy + S / 2 - 4, { font: P.fonts.label(fs + 4), color: c.coral, align: 'center' });
          P.text(ctx, 'two identical fermions cannot share one state', hx + S / 2, hy + S / 2 + fs + 6, { font: P.fonts.body(fs - 1), color: c.fg2, align: 'center' });
        }
        // ticks and axis names
        const tf = P.fonts.tick(fs);
        P.text(ctx, '0', hx, hy + S + fs + 4, { font: tf, color: c.fg3, align: 'center' });
        P.text(ctx, 'a', hx + S, hy + S + fs + 4, { font: tf, color: c.fg3, align: 'center' });
        P.text(ctx, 'a', hx - 6, hy + fs * 0.4, { font: tf, color: c.fg3, align: 'right' });
        P.text(ctx, 'x₁', hx + S / 2, hy + S + fs + 6, { font: P.fonts.mono(fs + 1), color: c.fg2, align: 'center' });
        P.text(ctx, 'x₂', hx - 8, hy + S / 2 + 5, { font: P.fonts.mono(fs + 1), color: c.fg2, align: 'right' });
        // ---- marginal densities (fade out and back during a swap) ----
        const mA = th ? Math.abs(Math.cos(th)) : 1;
        const m1 = marginal(vw.na, vw.nb, kind, 1), m2 = marginal(vw.na, vw.nb, kind, 2), mmax = 2.2;
        ctx.save(); ctx.globalAlpha = mA;
        const tp = [], rp = [];
        for (let i = 0; i <= 160; i++) { const x = i / 160; tp.push([hx + x * S, hy - gap - m1(x) / mmax * mT]); rp.push([hx + S + gap + m2(x) / mmax * mT, hy + S - x * S]); }
        [[tp, [hx, hy - gap], [hx + S, hy - gap]], [rp, [hx + S + gap, hy + S], [hx + S + gap, hy]]].forEach(([pts, a0, a1]) => {
          ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(a1[0], a1[1]); ctx.closePath();
          ctx.fillStyle = c.purple; ctx.globalAlpha = 0.16 * mA; ctx.fill();
          ctx.globalAlpha = mA; ctx.strokeStyle = c.purple; ctx.lineWidth = stage ? 2.2 : 1.8; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
        });
        ctx.restore();
        P.text(ctx, 'density of x₁', hx, padT - (stage ? 10 : 7), { font: P.fonts.label(fs), color: c.fg2 });
        // ---- right panel: distribution of the separation, and rms values ----
        if (!narrow) {
          const rx = hx + S + gap + mT + (stage ? 70 : 38), rw = w - rx - (stage ? 30 : 14);
          const Fs = P.frame(rx, hy, rw, S * 0.56, [-1, 1], [0, data.sepMax * 1.12]);
          P.grid(ctx, Fs, c, { font: fs, yticks: [0], ylabels: false, xticks: [-1, -0.5, 0, 0.5, 1], fmtX: v => (v === 0 ? '0' : (v < 0 ? '−' : '') + (Math.abs(v) === 1 ? 'a' : 'a/2')) });
          P.text(ctx, 'distribution of the separation x₁ − x₂', rx, padT - (stage ? 10 : 7), { font: P.fonts.label(fs), color: c.fg2 });
          const order = KINDS.filter(k => k !== kind).concat([kind]);
          order.forEach(k => {
            if (data.dens[k].empty) return;
            const on = k === kind, sd = data.sep[k];
            P.path(ctx, Fs, sd.s, sd.p, { color: c[KIND_COLOR[k]], width: on ? (stage ? 3.2 : 2.6) : (stage ? 1.8 : 1.4), alpha: on ? 1 : 0.6 });
          });
          // rms bars
          const by = Fs.y + Fs.h + (stage ? 64 : 42), rows = KINDS.length, rh = Math.max(16, (hy + S - by) / rows);
          P.text(ctx, 'rms separation, in units of a', rx, by - (stage ? 14 : 10), { font: P.fonts.label(fs), color: c.fg2 });
          const lw = stage ? 190 : 104, bw = rw - lw - (stage ? 80 : 50);
          KINDS.forEach((k, i) => {
            const v = data.ex[k === 'dist' ? 'd' : k === 'boson' ? 'b' : 'f'], on = k === kind, y = by + i * rh + rh / 2;
            P.text(ctx, KIND_LABEL[k], rx, y + fs * 0.35, { font: P.fonts.label(fs), color: on ? c.fg : c.fg3 });
            if (!isFinite(v)) { P.text(ctx, 'no state', rx + lw, y + fs * 0.35, { font: P.fonts.mono(fs - 1), color: c.fg3 }); return; }
            const r = Math.sqrt(Math.max(0, v)), len = bw * r / 0.6, bh = stage ? 14 : 10;
            ctx.save(); ctx.globalAlpha = on ? 1 : 0.55; ctx.fillStyle = c[KIND_COLOR[k]]; ctx.fillRect(rx + lw, y - bh / 2, Math.max(1, len), bh); ctx.restore();
            P.text(ctx, U.fmt(r, 3), rx + lw + len + 8, y + fs * 0.35, { font: P.fonts.mono(fs - 1), color: on ? c.fg : c.fg2 });
          });
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        const ex = data.ex;
        ro.set('d', U.fmt(ex.d, 4)); ro.set('b', U.fmt(ex.b, 4)); ro.set('f', isFinite(ex.f) ? U.fmt(ex.f, 4) : '—');
        ro.set('x', vw.na === vw.nb ? '—' : U.fmt(ex.x, 4)); ro.set('L', U.fmt(leftHalf(vw.na, vw.nb, kind), 3));
      }
      const api = {
        set(p) {
          let re = false;
          if (p.na !== undefined) { st.na = p.na; re = true; }
          if (p.nb !== undefined) { st.nb = p.nb; re = true; }
          if (re) { flip = null; events.length = 0; recompute(); }
          if (env.stage) { if (p.kind || p.swap) pend = Object.assign(pend || {}, p.kind ? { kind: p.kind } : {}, p.swap ? { swap: true } : {}); return; }
          if (p.kind) setKind(p.kind, st.T);
          if (p.swap && !flip) flip = { t0: st.T };
        },
        frame(s) {
          st.T = s.T;
          if (pend) {
            const t0 = s.cues && s.cues[s.cue] !== undefined ? s.cues[s.cue] : s.T;
            if (pend.kind) events.push({ t0: t0, kind: pend.kind });
            if (pend.swap) events.push({ t0: t0, swap: true });
            pend = null;
          }
          draw();
        }
      };
      if (env.stage) draw();
      return api;
    }
  });

  // ---------------------------------------------------------------- stage helpers shared by the sims below
  // Keyframes evaluated as a pure function of the lecture clock, so seeking shows the right moment:
  // cfg.anim = [{ at: cue, set: {...}, to: {...}, dur: seconds, delay: seconds, linear: true }, ...]
  function animAt(anim, base, s) {
    const out = Object.assign({}, base);
    if (!anim || !s || !s.cues) return out;
    anim.forEach(k => {
      const at = k.at || 0;
      if (at > s.cue) return;
      const t0 = (s.cues[at] || 0) + (k.delay || 0);
      if (k.set && s.T >= t0 - 1e-9) Object.assign(out, k.set);
      if (!k.to) return;
      const x = (s.T - t0) / (k.dur || 1.2);
      const u = k.linear ? U.clamp(x, 0, 1) : U.easeInOut(x);
      Object.keys(k.to).forEach(p => { const v0 = out[p] !== undefined ? out[p] : 0; out[p] = v0 + (k.to[p] - v0) * u; });
    });
    return out;
  }
  // the scene clock as it was at an earlier scene time T (for short trails and glows)
  function clockAt(s, T) { let k = 0; for (let i = 0; i < s.cues.length; i++) if (s.cues[i] <= T + 1e-9) k = i; return { T: T, cue: k, cues: s.cues }; }
  U5.animAt = animAt; U5.clockAt = clockAt;
  const sizes = env => (env.stage ? { fs: 18, lw: 3, thin: 1.6, dot: 6 } : { fs: 12, lw: 2.2, thin: 1.1, dot: 4 });
  // text with a subscript, drawn on a canvas: base, sub at (x, y) (alphabetic baseline)
  function subText(ctx, base, sb, x, y, fs, color, align) {
    ctx.save();
    ctx.font = P.fonts.mono(fs); const w1 = ctx.measureText(base).width;
    ctx.font = P.fonts.mono(Math.round(fs * 0.72)); const w2 = ctx.measureText(sb).width;
    const x0 = align === 'right' ? x - w1 - w2 : align === 'center' ? x - (w1 + w2) / 2 : x;
    ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = P.fonts.mono(fs); ctx.fillText(base, x0, y);
    ctx.font = P.fonts.mono(Math.round(fs * 0.72)); ctx.fillText(sb, x0 + w1, y + fs * 0.28);
    ctx.restore();
  }
  U5.subText = subText;

  // ======================================================================
  // Fermi sea — lattice states of a square box (and of a cube, for the 3D comparison).
  // The box has side L in units of a reference length L₀, and k is measured in units of π/L₀, so the allowed
  // points sit on a square lattice of spacing 1/L and E = ε₀(κx² + κy²) with ε₀ = ħ²π²/2mL₀².
  // Two electrons per point. Area count: N = 2 · (π κ_F²/4) · L², so κ_F² = 2n/π with n = N/L², and ⟨E⟩ = E_F/2.
  // In 3D the octant count gives k_F = (3π²n)^{1/3} and ⟨E⟩ = 3E_F/5.
  // ======================================================================
  const LAT = 72;
  let lat2 = null, lat3 = null;
  function lattice2() {
    if (lat2) return lat2;
    const pts = [];
    for (let i = 1; i <= LAT; i++) for (let j = 1; j <= LAT; j++) if (i * i + j * j <= LAT * LAT) pts.push([i, j, i * i + j * j]);
    pts.sort((a, b) => a[2] - b[2] || Math.abs(a[0] - a[1]) - Math.abs(b[0] - b[1]) || a[0] - b[0]);
    const rank = new Int32Array((LAT + 1) * (LAT + 1)).fill(-1), cum = new Float64Array(pts.length + 1);
    pts.forEach((p, r) => { rank[p[0] * (LAT + 1) + p[1]] = r; cum[r + 1] = cum[r] + p[2]; });
    return (lat2 = { pts: pts, rank: rank, cum: cum });
  }
  function lattice3() {
    if (lat3) return lat3;
    const M = 20, es = [];
    for (let i = 1; i <= M; i++) for (let j = 1; j <= M; j++) for (let k = 1; k <= M; k++) { const e = i * i + j * j + k * k; if (e <= M * M) es.push(e); }
    es.sort((a, b) => a - b);
    const cum = new Float64Array(es.length + 1);
    es.forEach((e, r) => { cum[r + 1] = cum[r] + e; });
    return (lat3 = { es: es, cum: cum });
  }
  // N electrons in a square of side L: occupied states, E_F (last electron), ⟨E⟩, and the area-count E_F, all in units of ε₀
  function seaStats(N, L) {
    N = Math.max(0, Math.floor(N));
    const lt = lattice2(), L2 = L * L;
    if (!N) return { N: 0, states: 0, EF: NaN, mean: NaN, circle: 0, kF: 0 };
    const full = Math.floor(N / 2), half = N % 2, occ = Math.min(lt.pts.length, full + half);
    const sum = 2 * lt.cum[Math.min(full, lt.pts.length)] + (half && full < lt.pts.length ? lt.pts[full][2] : 0);
    const last = lt.pts[occ - 1][2];
    return { N: N, states: occ, EF: last / L2, mean: sum / N / L2, circle: 2 * N / (PI * L2), kF: Math.sqrt(2 * N / PI) / L };
  }
  // the same N in a cube: ⟨E⟩/E_F (tends to 3/5)
  function sea3Ratio(N) {
    N = Math.floor(N); if (N < 1) return NaN;
    const lt = lattice3(), full = Math.floor(N / 2), half = N % 2, occ = full + half;
    if (occ > lt.es.length) return NaN;
    const sum = 2 * lt.cum[full] + (half ? lt.es[full] : 0);
    return sum / N / lt.es[occ - 1];
  }
  // Draw the k-space lattice in frame F (both ranges [0, view], units of π/L₀).
  // o: { N, L, Nprev (glow for states filled since), circle, c, stage, alpha }
  function drawSea(ctx, F, o) {
    const c = o.c, lt = lattice2(), L = o.L || 1, N = Math.max(0, Math.floor(o.N || 0));
    const view = F.xr[1], nmax = Math.min(LAT, Math.floor(view * L + 1e-9));
    const sp = F.w / view / L, r0 = U.clamp(sp * 0.3, 1.4, o.stage ? 9 : 7);
    const Np = o.Nprev === undefined ? N : Math.floor(o.Nprev);
    const al = o.alpha === undefined ? 1 : o.alpha;
    ctx.save(); ctx.globalAlpha = al;
    for (let i = 1; i <= nmax; i++) for (let j = 1; j <= nmax; j++) {
      const r = lt.rank[i * (LAT + 1) + j];
      const x = F.X(i / L), y = F.Y(j / L);
      const occ = r < 0 ? 0 : U.clamp(N - 2 * r, 0, 2);
      if (!occ) { ctx.fillStyle = c.fg3; ctx.globalAlpha = 0.5 * al; ctx.beginPath(); ctx.arc(x, y, Math.max(1.1, r0 * 0.36), 0, 2 * PI); ctx.fill(); ctx.globalAlpha = al; continue; }
      const fresh = r >= 0 && 2 * r + 1 > Np;
      const rr = fresh ? r0 * 1.3 : r0;
      ctx.fillStyle = fresh ? c.teal : c.purple;
      if (occ === 2) { ctx.beginPath(); ctx.arc(x, y, rr, 0, 2 * PI); ctx.fill(); }
      else { ctx.strokeStyle = fresh ? c.teal : c.purple; ctx.lineWidth = Math.max(1.2, rr * 0.35); ctx.beginPath(); ctx.arc(x, y, rr * 0.82, 0, 2 * PI); ctx.stroke(); }
    }
    ctx.restore();
    if (o.circle && N > 0) {
      const kF = Math.sqrt(2 * N / PI) / L;
      ctx.save(); ctx.globalAlpha = al * (o.circleAlpha === undefined ? 1 : o.circleAlpha);
      F.clip(ctx);
      ctx.strokeStyle = c.gold; ctx.lineWidth = o.stage ? 2.6 : 2;
      ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), kF / view * F.w, -PI / 2, 0); ctx.stroke();
      ctx.restore();
    }
  }
  // number of square-box states with n_x² + n_y² ≤ e
  function statesBelow(e) {
    const pts = lattice2().pts;
    let lo = 0, hi = pts.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m][2] <= e) lo = m + 1; else hi = m; }
    return lo;
  }
  Object.assign(U5, { lattice2: lattice2, seaStats: seaStats, sea3Ratio: sea3Ratio, drawSea: drawSea, statesBelow: statesBelow });

  QM.sim('fermiSea', {
    title: 'Filling the Fermi sea',
    tag: 'FREE ELECTRON GAS',
    mount(env, cfg) {
      const S = sizes(env);
      const st = { N: cfg.N !== undefined ? cfg.N : 60, L: cfg.L || 1, circle: cfg.circle !== false, T: 0 };
      let pour = null; // page only: { t0, to }
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let sN = null;
      if (!env.stage) {
        sN = UI.slider(ctl, { label: 'Electrons $N$', min: 0, max: 600, step: 1, value: st.N, fmt: v => String(Math.round(v)), onInput: v => { st.N = v; pour = null; } });
        UI.seg(ctl, { label: 'Box side $L$', options: [['1', '$L_0$'], ['1.5', '$1.5\\,L_0$'], ['2', '$2\\,L_0$']], value: String(st.L), onChange: v => { st.L = +v; } });
        UI.toggle(ctl, { label: 'Fermi circle from the area count', value: st.circle, onChange: v => { st.circle = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Pour from empty', kind: 'primary', onClick: () => { pour = { t0: st.T, to: st.N }; } });
        UI.msg(ctl, 'Each dot is one standing wave of a square box of side $L$, at wave vector $(n_x, n_y)\\,\\pi/L$; the axes are in units of $\\pi/L_0$, so a bigger box gives a finer lattice. Two electrons fit on a dot (a ring means one). Energies are in units of $\\varepsilon_0 = \\hbar^2\\pi^2/2mL_0^2$. In three dimensions the same count fills an octant of a sphere: $k_F = (3\\pi^2 n)^{1/3}$ and $\\langle E\\rangle = \\tfrac35 E_F$.');
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'occ', label: 'occupied states' }, { key: 'EF', label: '$E_F$ (last one in)' }, { key: 'EC', label: '$E_F$ (area count)' },
        { key: 'r2', label: '$\\langle E\\rangle / E_F$' }, { key: 'r3', label: 'cube: $\\langle E\\rangle / E_F$' }]);
      const rate = to => Math.max(30, to / 3.2);
      function pageN(T) { if (!pour) return st.N; const n = (T - pour.t0) * rate(pour.to); return n >= pour.to ? pour.to : Math.max(0, n); }
      env.loop(dt => {
        if (env.stage) return;
        st.T += dt;
        let N = pageN(st.T);
        if (pour && N >= pour.to) pour = null;
        draw(N, st.L, pageN(st.T - 0.35), st.circle);
      });
      function maxKF() { // stage: the largest Fermi radius any keyframe reaches, so the view never changes
        let Nc = st.N, Lc = st.L, m = Math.sqrt(2 * Nc / PI) / Lc;
        (cfg.anim || []).forEach(k => { ['set', 'to'].forEach(q => { if (!k[q]) return; if (k[q].N !== undefined) Nc = k[q].N; if (k[q].L !== undefined) Lc = k[q].L; m = Math.max(m, Math.sqrt(2 * Nc / PI) / Lc); }); });
        return m;
      }
      function draw(Ne, L, Nprev, circle) {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = S.fs, stage = env.stage;
        const narrow = w < 520;
        const s = seaStats(Ne, L);
        const view = stage ? (cfg.view || Math.max(6, 1.12 * maxKF())) : Math.max(cfg.view || 12, 1.15 * s.kF);
        const padT = Math.round(fs * 2.4), padB = Math.round(fs * 3.2), padL = Math.round(fs * 3.2);
        const side = Math.max(60, Math.min(h - padT - padB, narrow ? w - padL - fs : w * 0.46));
        const F = P.frame(padL, padT, side, side, [0, view], [0, view]);
        // axes
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(F.x + 0.5, F.y); ctx.lineTo(F.x + 0.5, F.y + F.h + 0.5); ctx.lineTo(F.x + F.w, F.y + F.h + 0.5); ctx.stroke(); ctx.restore();
        const ticks = N.niceTicks(0, view, 4);
        ticks.forEach(v => {
          if (v > view + 1e-9) return;
          P.text(ctx, String(v), F.X(v), F.y + F.h + fs + 4, { font: P.fonts.tick(fs), color: c.fg3, align: 'center' });
          if (v > 0) P.text(ctx, String(v), F.x - 6, F.Y(v) + fs * 0.35, { font: P.fonts.tick(fs), color: c.fg3, align: 'right' });
        });
        subText(ctx, 'k', 'x', F.x + F.w - 2, F.y + F.h + fs * 2.5, fs + 1, c.fg2, 'right');
        subText(ctx, 'k', 'y', F.x - fs * 0.6, F.y + fs * 0.5, fs + 1, c.fg2, 'right');
        P.text(ctx, 'allowed k, in units of π/L₀: two electrons per dot', F.x, padT - Math.round(fs * 0.9), { font: P.fonts.label(fs), color: c.fg2 });
        drawSea(ctx, F, { N: Ne, L: L, Nprev: Nprev, circle: circle, c: c, stage: stage });
        if (circle && s.N > 0) {
          const kF = s.kF, a = PI / 4, rx = F.X(kF * Math.cos(a)), ry = F.Y(kF * Math.sin(a));
          if (kF < view * 1.02) subText(ctx, 'k', 'F', rx + fs * 0.55, ry - fs * 0.45, fs + 1, c.gold, 'left');
        }
        // ---- right: how many electrons fit below each energy ----
        if (!narrow) {
          const gx = F.x + F.w + Math.round(fs * 5.2), gw = w - gx - Math.round(fs * 1.4);
          const Emax = view * view, Nmax = PI / 2 * L * L * Emax;
          const G = P.frame(gx, F.y, gw, F.h, [0, Emax], [0, Nmax * 1.04]);
          P.grid(ctx, G, c, { font: fs, ny: 4, nx: 4, fmtY: v => String(Math.round(v)), fmtX: v => String(Math.round(v)) });
          P.text(ctx, 'electrons with energy below E', G.x, padT - Math.round(fs * 0.9), { font: P.fonts.label(fs), color: c.fg2 });
          P.text(ctx, 'energy E, in units of ε₀', G.x, G.y + G.h + fs * 2.7, { font: P.fonts.mono(fs - 1), color: c.fg3 });
          // area estimate
          P.path(ctx, G, [0, Emax], [0, Nmax], { color: c.gold, width: S.thin + 0.4, alpha: 0.9 });
          P.text(ctx, 'area count', G.X(Emax * 0.62), G.Y(Nmax * 0.62) - fs * 0.6, { font: P.fonts.mono(fs - 1), color: c.gold, align: 'right' });
          // staircase: 2 electrons per state, in order of energy
          const lt = lattice2(), L2 = L * L;
          const stairs = (from, to, col, wid) => {
            ctx.save(); G.clip(ctx); ctx.strokeStyle = col; ctx.lineWidth = wid; ctx.lineJoin = 'round';
            ctx.beginPath();
            let started = false;
            for (let i = from; i < to && i < lt.pts.length; i++) {
              const E = lt.pts[i][2] / L2; if (E > Emax * 1.02) break;
              const y0 = G.Y(2 * i), y1 = G.Y(2 * i + 2), x = G.X(E);
              if (!started) { ctx.moveTo(i === 0 ? G.X(0) : x, y0); started = true; }
              ctx.lineTo(x, y0); ctx.lineTo(x, y1);
            }
            ctx.stroke(); ctx.restore();
          };
          const occ = s.states;
          stairs(Math.max(0, occ - 1), lt.pts.length, c.fg3, S.thin + 0.3);
          if (occ > 0) stairs(0, occ, c.purple, S.lw);
          if (s.N > 0 && s.EF <= Emax) {
            P.vline(ctx, G, s.EF, { color: c.purple, width: 1.4, y0: 0, y1: s.N });
            P.hline(ctx, G, s.N, { color: c.fg3, width: 1, x0: 0, x1: s.EF, alpha: 0.8 });
            subText(ctx, 'E', 'F', G.X(s.EF) + fs * 0.4, G.Y(s.N * 0.5), fs + 1, c.purple, 'left');
            const xm = G.X(s.mean), yb = G.y + G.h;
            ctx.save(); ctx.fillStyle = c.gold; ctx.beginPath(); ctx.moveTo(xm, yb - 2); ctx.lineTo(xm - fs * 0.4, yb - 2 - fs * 0.7); ctx.lineTo(xm + fs * 0.4, yb - 2 - fs * 0.7); ctx.closePath(); ctx.fill(); ctx.restore();
            P.text(ctx, '⟨E⟩', xm + fs * 0.6, yb - fs * 0.35, { font: P.fonts.mono(fs - 1), color: c.gold });
            P.text(ctx, 'N = ' + s.N, G.x + 6, G.Y(s.N) - fs * 0.45, { font: P.fonts.mono(fs - 1), color: c.fg2 });
          }
          if (stage && s.N) {
            const lines = [['E', 'F', ' = ' + U.fmt(s.EF, 1) + ' ε₀  (last one in)', c.purple], ['', '', 'area count: ' + U.fmt(s.circle, 1) + ' ε₀', c.gold], ['', '', '⟨E⟩ = ' + U.fmt(s.mean / s.EF, 2) + ' E_F', c.fg2]];
            lines.forEach((ln, i) => {
              const y = G.y + fs * (1.3 + 1.5 * i);
              if (ln[0]) { subText(ctx, ln[0], ln[1], G.x + fs * 0.6, y, fs, ln[3], 'left'); ctx.save(); ctx.font = P.fonts.mono(fs); const wE = ctx.measureText('E').width + ctx.measureText('F').width * 0.72; ctx.restore(); P.text(ctx, ln[2], G.x + fs * 0.6 + wE, y, { font: P.fonts.mono(fs), color: ln[3] }); }
              else P.text(ctx, ln[2], G.x + fs * 0.6, y, { font: P.fonts.mono(fs), color: ln[3] });
            });
          }
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        ro.set('occ', String(s.states)); ro.set('EF', s.N ? U.fmt(s.EF, 2) : '—'); ro.set('EC', s.N ? U.fmt(s.circle, 2) : '—');
        ro.set('r2', s.N ? U.fmt(s.mean / s.EF, 3) : '—'); ro.set('r3', s.N ? U.fmt(sea3Ratio(s.N), 3) : '—');
      }
      return {
        set(p) {
          if (p.N !== undefined) { st.N = p.N; pour = null; if (sN) sN.set(p.N, true); }
          if (p.L !== undefined) st.L = p.L;
          if (p.circle !== undefined) st.circle = p.circle;
          if (p.pour && !env.stage) pour = { t0: st.T, to: st.N };
        },
        frame(s) {
          const base = { N: st.N, L: st.L };
          const v = animAt(cfg.anim, base, s), vp = animAt(cfg.anim, base, clockAt(s, s.T - 0.35));
          draw(v.N, v.L, vp.N, v.circle !== undefined ? !!v.circle : st.circle);
        }
      };
    }
  });

  // ======================================================================
  // The Dirac comb V(x) = α Σ_j δ(x − ja). With z = ka and β = mαa/ħ², a state with Bloch wave number K exists only if
  //   cos Ka = f(z) = cos z + β sin z / z,
  // so the allowed energies are where |f| ≤ 1. For β > 0, band n runs from the root of f = (−1)^{n−1} in ((n−1)π, nπ)
  // up to z = nπ, where f = (−1)^n: every band top sits at an infinite-well energy. Inside a band f is monotonic.
  // Units: E₁ = π²ħ²/2ma², so E/E₁ = (z/π)²; K in units of π/a.
  // ======================================================================
  const combF = (z, b) => Math.cos(z) + b * (z < 1e-9 ? 1 : Math.sin(z) / z);
  function combBands(b, nb) {
    const out = [];
    for (let n = 1; n <= nb; n++) {
      if (b <= 1e-9) { out.push({ n: n, z0: (n - 1) * PI, z1: n * PI }); continue; }
      const tg = n % 2 ? 1 : -1;
      let lo = (n - 1) * PI + 1e-7, hi = n * PI;
      for (let k = 0; k < 56; k++) { const m = 0.5 * (lo + hi); if ((combF(m, b) - tg) * tg > 0) lo = m; else hi = m; }
      out.push({ n: n, z0: 0.5 * (lo + hi), z1: n * PI });
    }
    return out;
  }
  // z inside a band where f(z) = c (|c| ≤ 1)
  function combZ(b, band, c) {
    const tg = band.n % 2 ? 1 : -1;
    let lo = band.z0, hi = band.z1;
    for (let k = 0; k < 48; k++) { const m = 0.5 * (lo + hi); if ((combF(m, b) - c) * tg > 0) lo = m; else hi = m; }
    return 0.5 * (lo + hi);
  }
  // E(K) for one band: reduced K (0..1), extended K, and E/E₁, sampled uniformly in K
  function combCurve(b, band, M) {
    const Kr = new Float64Array(M), Ke = new Float64Array(M), E = new Float64Array(M), odd = band.n % 2 === 1;
    for (let j = 0; j < M; j++) {
      const th = PI * j / (M - 1), z = combZ(b, band, Math.cos(th));
      Kr[j] = th / PI; Ke[j] = odd ? band.n - 1 + th / PI : band.n - th / PI; E[j] = (z / PI) * (z / PI);
    }
    return { Kr: Kr, Ke: Ke, E: E };
  }
  // A Bloch state ψ(x) (x in units of a) in band `band` with Ka = th: in 0 < x < a, ψ = A sin kx + B cos kx with
  // A sin ka = B (e^{iKa} − cos ka); each further cell multiplies by e^{iKa}. Returns { re, im }, max |ψ| = 1.
  function combBloch(b, band, th, xs) {
    const z = combZ(b, band, Math.cos(th));
    let Ar = Math.cos(th) - Math.cos(z), Ai = Math.sin(th), Br = Math.sin(z);
    if (Math.hypot(Ar, Ai) + Math.abs(Br) < 1e-7) { Ar = 1; Ai = 0; Br = 0; }
    const n = xs.length, re = new Float64Array(n), im = new Float64Array(n);
    let mx = 1e-30;
    for (let i = 0; i < n; i++) {
      const j = Math.floor(xs[i]), u = xs[i] - j, s = Math.sin(z * u), c = Math.cos(z * u);
      const pr = Ar * s + Br * c, pi_ = Ai * s, ph = j * th, cr = Math.cos(ph), ci = Math.sin(ph);
      re[i] = pr * cr - pi_ * ci; im[i] = pr * ci + pi_ * cr;
      mx = Math.max(mx, Math.hypot(re[i], im[i]));
    }
    for (let i = 0; i < n; i++) { re[i] /= mx; im[i] /= mx; }
    return { re: re, im: im, z: z };
  }
  const BAND_COL = ['purple', 'teal', 'coral', 'sky', 'gold'];
  Object.assign(U5, { combF: combF, combBands: combBands, combZ: combZ, combCurve: combCurve, combBloch: combBloch, BAND_COL: BAND_COL });

  // ======================================================================
  // bands — f(z) with the allowed strip |f| ≤ 1, and E(K) against the free parabola, for the Dirac comb.
  // Optional filling: q electrons per atom on a ring of `cells` cells, so each band has `cells` allowed K values.
  // cfg: { beta, bands, scheme: 'extended'|'reduced', fill: 0..3, cells, anim }   set({ beta, scheme, fill, cells })
  // ======================================================================
  QM.sim('bands', {
    title: 'Bands of the Dirac comb',
    tag: 'BAND STRUCTURE',
    mount(env, cfg) {
      const S = sizes(env), NB = cfg.bands || 4;
      const st = { beta: cfg.beta !== undefined ? cfg.beta : 1.5, scheme: cfg.scheme || 'extended', fill: cfg.fill || 0, cells: cfg.cells || 12 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      if (!env.stage) {
        UI.slider(ctl, { label: 'Spike strength $\\beta = m\\alpha a/\\hbar^2$', min: 0, max: 20, step: 0.05, value: st.beta, fmt: v => v.toFixed(2), onInput: v => { st.beta = v; } });
        UI.seg(ctl, { label: 'Zone scheme', options: [['extended', 'Extended'], ['reduced', 'Reduced']], value: st.scheme, onChange: v => { st.scheme = v; } });
        UI.seg(ctl, { label: 'Electrons per atom', options: [['0', 'None'], ['1', '1'], ['2', '2'], ['3', '3']], value: String(st.fill), onChange: v => { st.fill = +v; } });
        UI.msg(ctl, 'Left: $f(z) = \\cos z + \\beta\\,\\sin z/z$ with $z = ka$. Energies are allowed only where the curve lies inside the gray strip $-1 \\le f \\le 1$, and the colored bars under the axis mark those bands. Right: energy in units of $E_1 = \\pi^2\\hbar^2/2ma^2$ against $K$ in units of $\\pi/a$; the thin curve is the free particle. With electrons per atom chosen, the dots are the $12$ allowed $K$ values of a ring of $12$ cells: filled dots hold two electrons, rings hold one, hollow dots none.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'b1', label: 'band 1 ($E/E_1$)' }, { key: 'g1', label: 'gap 1' }, { key: 'b2', label: 'band 2' }, { key: 'g2', label: 'gap 2' }, { key: 'f', label: 'filling' }]);
      let cache = null;
      function compute(beta, cells) {
        if (cache && cache.beta === beta && cache.cells === cells) return cache;
        const bands = combBands(beta, NB), curves = bands.map(bd => combCurve(beta, bd, env.stage ? 120 : 90));
        // the allowed K values of a ring of `cells` cells, in every band, sorted by energy
        const states = [];
        bands.forEach((bd, bi) => {
          for (let j = -cells / 2 + 1; j <= cells / 2; j++) {
            const kr = 2 * j / cells, z = combZ(beta, bd, Math.cos(PI * Math.abs(kr)));
            states.push({ bi: bi, kr: kr, E: (z / PI) * (z / PI) });
          }
        });
        states.sort((a, b) => a.E - b.E || a.bi - b.bi || Math.abs(a.kr) - Math.abs(b.kr));
        return (cache = { beta: beta, cells: cells, bands: bands, curves: curves, states: states });
      }
      function occupy(states, q, cells) {
        const occ = new Array(states.length).fill(0);
        let left = q * cells;
        for (let i = 0; i < states.length && left > 0;) {
          let j = i;
          while (j + 1 < states.length && states[j + 1].bi === states[i].bi && Math.abs(Math.abs(states[j + 1].kr) - Math.abs(states[i].kr)) < 1e-9) j++;
          for (let k = i; k <= j && left > 0; k++) { const share = Math.min(2, Math.ceil(left / (j - k + 1))); occ[k] = share; left -= share; }
          i = j + 1;
        }
        return occ;
      }
      env.loop(() => { if (!env.stage) draw(st.beta, st.scheme, st.fill); });
      const fmtE = v => (Math.abs(v - Math.round(v)) < 5e-4 ? String(Math.round(v)) : v.toFixed(3));
      function draw(beta, scheme, fill) {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = S.fs, stage = env.stage, narrow = w < 560;
        const cells = st.cells, D = compute(beta, cells), zmax = NB * PI;
        const padT = Math.round(fs * (narrow ? 1.6 : 2.4)), padB = Math.round(fs * (narrow ? 3.6 : 4.4)), padL = Math.round(fs * 2.8);
        const H = narrow ? Math.round((h - padT * 2 - padB - fs * 1.6) * 0.42) : h - padT - padB;
        const leftW = narrow ? w - padL - fs : Math.round((w - padL) * 0.5);
        const F = P.frame(padL, padT, leftW, H, [0, zmax], [-3, 3]);
        // ---- f(z) ----
        ctx.save(); ctx.fillStyle = mode === 'dark' ? '#2A2A30' : '#ECECF0'; ctx.fillRect(F.x, F.Y(1), F.w, F.Y(-1) - F.Y(1)); ctx.restore();
        P.grid(ctx, F, c, { font: fs, yticks: narrow ? [-1, 1] : [-3, -2, -1, 0, 1, 2, 3], xticks: P.piTicks(0, zmax, narrow ? 0.5 : 1), fmtX: P.fmtPi(1) });
        P.hline(ctx, F, 1, { color: c.fg3, width: 1 }); P.hline(ctx, F, -1, { color: c.fg3, width: 1 });
        const M = 900, xs = new Float64Array(M), ys = new Float64Array(M);
        for (let i = 0; i < M; i++) { xs[i] = 1e-6 + zmax * i / (M - 1); ys[i] = U.clamp(combF(xs[i], beta), -3.6, 3.6); }
        P.path(ctx, F, xs, ys, { color: c.fg3, width: S.thin + 0.6 });
        D.bands.forEach((bd, i) => {
          const col = c[BAND_COL[i % 5]], n = 160, bx = new Float64Array(n), by = new Float64Array(n);
          for (let k = 0; k < n; k++) { bx[k] = bd.z0 + (bd.z1 - bd.z0) * k / (n - 1); by[k] = combF(bx[k], beta); }
          P.path(ctx, F, bx, by, { color: col, width: S.lw });
          ctx.save(); ctx.fillStyle = col; ctx.fillRect(F.X(bd.z0), F.y + F.h + fs * (narrow ? 1.75 : 1.95), Math.max(1.5, F.X(bd.z1) - F.X(bd.z0)), Math.round(fs * (narrow ? 0.45 : 0.55))); ctx.restore();
        });
        P.text(ctx, 'f(z) = cos z + β sin z / z,   z = ka', F.x, padT - Math.round(fs * 0.9), { font: P.fonts.label(fs), color: c.fg2 });
        P.text(ctx, 'β = ' + beta.toFixed(2), F.x + F.w, padT - Math.round(fs * 0.9), { font: P.fonts.mono(fs), color: c.fg, align: 'right' });
        if (!narrow) P.text(ctx, 'allowed', F.x + 6, F.Y(-1) - fs * 0.45, { font: P.fonts.mono(fs - 1), color: c.fg3 });
        if (!narrow) P.text(ctx, 'bands', F.x - 4, F.y + F.h + fs * 2.45, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'right' });
        // ---- E(K) ----
        const red = scheme === 'reduced', Kmax = red ? 1 : NB, Emax = NB * NB * 1.06;
        const gx = narrow ? padL : F.x + F.w + Math.round(fs * 4.2), gy = narrow ? F.y + F.h + fs * 4.4 : padT;
        const G = P.frame(gx, gy, (narrow ? w - padL - fs * 2.2 : w - gx - Math.round(fs * 2.4)), narrow ? h - gy - padB : H, [-Kmax, Kmax], [0, Emax]);
        // gaps between bands
        for (let i = 0; i + 1 < D.bands.length; i++) {
          const e0 = Math.pow(D.bands[i].z1 / PI, 2), e1 = Math.pow(D.bands[i + 1].z0 / PI, 2);
          if (e1 - e0 > 1e-4) { ctx.save(); ctx.fillStyle = c.coral; ctx.globalAlpha = mode === 'dark' ? 0.16 : 0.12; ctx.fillRect(G.x, G.Y(e1), G.w, G.Y(e0) - G.Y(e1)); ctx.restore(); }
        }
        const kt = []; for (let k = -Kmax; k <= Kmax; k++) kt.push(k);
        P.grid(ctx, G, c, { font: fs, yticks: (narrow ? [0, 4, 16] : [0, 1, 4, 9, 16]).filter(v => v <= Emax), xticks: narrow && !red ? [-4, -2, 0, 2, 4] : kt });
        kt.forEach(k => { if (k !== 0) P.vline(ctx, G, k, { color: c.grid, width: 1 }); });
        // free particle: E = K² (folded back into the first zone in the reduced scheme)
        const fx = N.linspace(-Kmax, Kmax, 400);
        if (!red) P.path(ctx, G, fx, Array.from(fx).map(k => k * k), { color: c.fg3, width: S.thin });
        else for (let m = -NB; m <= NB; m += 2) P.path(ctx, G, fx, Array.from(fx).map(k => (k + m) * (k + m)), { color: c.fg3, width: S.thin, alpha: 0.75 });
        D.curves.forEach((cu, i) => {
          const col = c[BAND_COL[i % 5]], K = red ? cu.Kr : cu.Ke;
          P.path(ctx, G, K, cu.E, { color: col, width: S.lw });
          P.path(ctx, G, Array.from(K).map(v => -v), cu.E, { color: col, width: S.lw });
        });
        P.text(ctx, 'E / E₁ against K;  gray: free particle', G.x, gy - Math.round(fs * 0.9), { font: P.fonts.label(fs), color: c.fg2 });
        if (!narrow) P.text(ctx, 'K  (units of π/a)', G.x + G.w, G.y + G.h + fs * 2.5, { font: P.fonts.mono(fs - 1), color: c.fg3, align: 'right' });
        // filling
        let status = '—', EF = NaN;
        if (fill > 0) {
          const occ = occupy(D.states, fill, cells), dr = Math.max(2.5, S.dot * (stage ? 1.05 : 0.95));
          let topBand = -1;
          D.states.forEach((sv, i) => { if (occ[i] > 0) { EF = Math.max(EF || -1, sv.E); topBand = Math.max(topBand, sv.bi); } });
          D.states.forEach((sv, i) => {
            const n = sv.bi + 1, odd = n % 2 === 1, a = Math.abs(sv.kr), sg = sv.kr < 0 ? -1 : 1;
            const K = red ? sv.kr : sg * (odd ? n - 1 + a : n - a);
            const x = G.X(K), y = G.Y(sv.E), col = c[BAND_COL[sv.bi % 5]];
            ctx.save();
            if (occ[i] === 2) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, dr, 0, 2 * PI); ctx.fill(); ctx.strokeStyle = c.bg; ctx.lineWidth = 1.2; ctx.stroke(); }
            else { ctx.fillStyle = c.bg; ctx.beginPath(); ctx.arc(x, y, dr, 0, 2 * PI); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = occ[i] === 1 ? dr * 0.7 : 1.4; ctx.beginPath(); ctx.arc(x, y, occ[i] === 1 ? dr * 0.65 : dr * 0.85, 0, 2 * PI); ctx.stroke(); }
            ctx.restore();
          });
          const full = D.states.every((sv, i) => sv.bi !== topBand || occ[i] === 2);
          status = full ? 'an insulator (top band full)' : 'a metal (partly filled band)';
          P.hline(ctx, G, EF, { color: c.gold, width: S.thin + 0.4 });
          subText(ctx, 'E', 'F', G.x + G.w + fs * 0.35, G.Y(EF) + fs * 0.35, fs, c.gold, 'left');
          if (!narrow) P.text(ctx, fill + (fill === 1 ? ' electron' : ' electrons') + ' per atom:  ' + status, F.x, F.y + F.h + fs * 3.85, { font: P.fonts.label(fs), color: full ? c.coral : c.good });
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        const bE = i => (D.bands[i] ? fmtE(Math.pow(D.bands[i].z0 / PI, 2)) + ' to ' + fmtE(Math.pow(D.bands[i].z1 / PI, 2)) : '—');
        const gE = i => { if (!D.bands[i + 1]) return '—'; const e0 = Math.pow(D.bands[i].z1 / PI, 2), e1 = Math.pow(D.bands[i + 1].z0 / PI, 2); return e1 - e0 < 1e-4 ? 'closed' : 'width ' + (e1 - e0).toFixed(3); };
        ro.set('b1', bE(0)); ro.set('g1', gE(0)); ro.set('b2', bE(1)); ro.set('g2', gE(1)); ro.set('f', fill > 0 ? status.split(' ')[1] : '—');
      }
      if (env.stage) draw(st.beta, st.scheme, st.fill);
      return {
        set(p) {
          if (p.beta !== undefined) st.beta = p.beta;
          if (p.scheme) st.scheme = p.scheme;
          if (p.fill !== undefined) st.fill = p.fill;
          if (p.cells) st.cells = p.cells;
        },
        frame(s) {
          const v = animAt(cfg.anim, { beta: st.beta }, s);
          draw(Math.max(0, v.beta), v.scheme || st.scheme, v.fill !== undefined ? v.fill : st.fill);
        }
      };
    }
  });

  // ======================================================================
  // Atoms, Z = 1 to 36: ground configurations in filling order (n + l, then n) with the two real exceptions in this range,
  // chromium 3d⁵4s¹ and copper 3d¹⁰4s¹; each open subshell arranged by Hund's first rule (parallel spins in separate
  // orbitals, m_l from +l down); the ground term from Hund's three rules; measured first ionization energies (eV, NIST).
  // ======================================================================
  const ELEM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
  const ELEM_NAME = 'hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminum silicon phosphorus sulfur chlorine argon potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton'.split(' ');
  const IE1 = [13.598, 24.587, 5.392, 9.323, 8.298, 11.260, 14.534, 13.618, 17.423, 21.565, 5.139, 7.646, 5.986, 8.152, 10.487, 10.360, 12.968, 15.760, 4.341, 6.113, 6.561, 6.828, 6.746, 6.767, 7.434, 7.902, 7.881, 7.640, 7.726, 9.394, 5.999, 7.899, 9.789, 9.752, 11.814, 14.000];
  const SUBS = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1]];   // filling order
  const SUB_Y = [0, 1.25, 1.9, 2.95, 3.6, 4.55, 5.05, 5.85];                       // schematic heights, not to scale
  const LLET = 'spdf', TERM_L = 'SPDFGHI';
  function configOf(Z) {
    const occ = SUBS.map(() => 0);
    let left = Z;
    SUBS.forEach(([n, l], i) => { const t = Math.min(left, 2 * (2 * l + 1)); occ[i] = t; left -= t; });
    if (Z === 24 || Z === 29) { occ[5] = 1; occ[6] = Z === 24 ? 5 : 10; }
    return occ;
  }
  // arrows in subshell i: [{ box, up }] by Hund's first rule
  function hundBoxes(l, k) {
    const g = 2 * l + 1, out = [];
    for (let b = 0; b < Math.min(k, g); b++) out.push({ box: b, up: true });
    for (let b = 0; b < k - g; b++) out.push({ box: b, up: false });
    return out;
  }
  function termOf(occ) {
    let S2 = 0, L = 0, less = null;
    SUBS.forEach(([n, l], i) => {
      const k = occ[i], g = 2 * l + 1;
      if (!k || k === 2 * g) return;
      const up = Math.min(k, g), dn = k - up;
      S2 += up - dn;
      let ml = 0;
      for (let b = 0; b < up; b++) ml += l - b;
      for (let b = 0; b < dn; b++) ml += l - b;
      if (ml) { L += Math.abs(ml); less = k < g; }
    });
    const J2 = L === 0 ? S2 : less ? Math.abs(2 * L - S2) : 2 * L + S2;
    return { S2: S2, L: L, J2: J2, text: sup(S2 + 1) + TERM_L[L] + (J2 % 2 ? sub(J2) + '/' + sub(2) : sub(J2 / 2)) };
  }
  function configText(Z, occ) {
    const core = Z > 18 ? [18, 'Ar'] : Z > 10 ? [10, 'Ne'] : Z > 2 ? [2, 'He'] : [0, ''];
    const order = SUBS.map((s, i) => i).sort((a, b) => SUBS[a][0] - SUBS[b][0] || SUBS[a][1] - SUBS[b][1]);
    const coreSubs = core[0] === 18 ? 5 : core[0] === 10 ? 3 : core[0] === 2 ? 1 : 0;
    const parts = order.filter(i => occ[i] > 0 && i >= coreSubs).map(i => SUBS[i][0] + LLET[SUBS[i][1]] + sup(occ[i]));
    return (core[1] ? '[' + core[1] + '] ' : '') + parts.join(' ');
  }
  function atomInfo(Z) {
    Z = U.clamp(Math.round(Z), 1, 36);
    const occ = configOf(Z), t = termOf(occ);
    return { Z: Z, sym: ELEM[Z - 1], name: ELEM_NAME[Z - 1], ie: IE1[Z - 1], occ: occ, term: t, config: configText(Z, occ), unpaired: t.S2, exception: Z === 24 || Z === 29 };
  }
  // Shell-filling diagram in rect R = { x, y, w, h }. o: { c, stage, alpha, fresh: true (gold for arrows new since Z − 1), dimFrom }
  const EMPTY_ATOM = { Z: 0, sym: '', name: '', ie: NaN, occ: SUBS.map(() => 0), term: { text: '', S2: 0 }, config: '', unpaired: 0 };
  function drawShells(ctx, R, Z, o) {
    Z = Math.floor(Z + 1e-6);
    const c = o.c, fs = o.fs || (o.stage ? 18 : 12), A = Z >= 1 ? atomInfo(Z) : EMPTY_ATOM, prev = Z > 1 ? atomInfo(Z - 1) : EMPTY_ATOM;
    const b = Math.min(R.w / 15.2, R.h / 8.4), u = (R.h - b * 1.3) / SUB_Y[SUB_Y.length - 1];
    const colX = [R.x + 2.0 * b, R.x + 5.2 * b, R.x + 10.4 * b];
    ctx.save(); ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    // energy arrow
    ctx.strokeStyle = c.fg3; ctx.fillStyle = c.fg3; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(R.x + 0.25 * b, R.y + R.h); ctx.lineTo(R.x + 0.25 * b, R.y + b * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R.x + 0.25 * b, R.y + b * 0.1); ctx.lineTo(R.x + 0.25 * b - b * 0.18, R.y + b * 0.45); ctx.lineTo(R.x + 0.25 * b + b * 0.18, R.y + b * 0.45); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(R.x + 0.25 * b - fs * 0.55, R.y + R.h * 0.5); ctx.rotate(-PI / 2); P.text(ctx, 'energy', 0, 0, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'center' }); ctx.restore();
    SUBS.forEach(([n, l], i) => {
      const g = 2 * l + 1, y = R.y + R.h - b - SUB_Y[i] * u, x0 = colX[l];
      const k = A.occ[i], arrows = hundBoxes(l, k), parr = prev ? hundBoxes(l, prev.occ[i]) : [];
      const active = k > 0;
      P.text(ctx, n + LLET[l], x0 - b * 0.35, y + b * 0.68, { font: P.fonts.mono(fs), color: active ? c.fg : c.fg3, align: 'right' });
      for (let q = 0; q < g; q++) {
        ctx.strokeStyle = active ? c.fg2 : c.axis; ctx.lineWidth = o.stage ? 1.6 : 1.2;
        ctx.strokeRect(x0 + q * b + 0.5, y + 0.5, b - 1, b - 1);
      }
      arrows.forEach(a => {
        const isNew = o.fresh !== false && !parr.some(p => p.box === a.box && p.up === a.up);
        const col = isNew ? c.gold : a.up ? c.purple : c.sky;
        const ax = x0 + a.box * b + (a.up ? 0.33 : 0.67) * b, yt = y + 0.16 * b, yb = y + 0.84 * b, hd = 0.2 * b;
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.6, b * 0.085);
        ctx.beginPath();
        if (a.up) { ctx.moveTo(ax, yb); ctx.lineTo(ax, yt + hd * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, yt); ctx.lineTo(ax - hd * 0.62, yt + hd); ctx.lineTo(ax + hd * 0.62, yt + hd); }
        else { ctx.moveTo(ax, yt); ctx.lineTo(ax, yb - hd * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, yb); ctx.lineTo(ax - hd * 0.62, yb - hd); ctx.lineTo(ax + hd * 0.62, yb - hd); }
        ctx.closePath(); ctx.fill();
      });
    });
    ctx.restore();
    return A;
  }
  // first ionization energies as bars, Z = 1..36, current Z highlighted. F: frame [0.5, 36.5] × [0, 26]
  function drawIE(ctx, F, Z, o) {
    const c = o.c, fs = o.fs || 12, bw = Math.max(2, F.w / 36 * 0.72);
    P.grid(ctx, F, c, { font: fs, yticks: [0, 5, 10, 15, 20, 25], xticks: [1, 10, 18, 36], fmtY: v => String(v) });
    for (let z = 1; z <= 36; z++) {
      const on = z === Z, noble = [2, 10, 18, 36].indexOf(z) >= 0, alk = [3, 11, 19].indexOf(z) >= 0;
      ctx.save(); ctx.fillStyle = on ? c.gold : noble ? c.purple : alk ? c.teal : c.fg3; ctx.globalAlpha = on ? 1 : noble || alk ? 0.9 : 0.55;
      ctx.fillRect(F.X(z) - bw / 2, F.Y(IE1[z - 1]), bw, F.Y(0) - F.Y(IE1[z - 1])); ctx.restore();
      if (noble || alk || on) P.text(ctx, ELEM[z - 1], F.X(z), F.Y(IE1[z - 1]) - fs * 0.45, { font: P.fonts.mono(fs - 2), color: on ? c.gold : noble ? c.purple : c.teal, align: 'center' });
    }
  }
  Object.assign(U5, { ELEM: ELEM, ELEM_NAME: ELEM_NAME, IE1: IE1, SUBS: SUBS, configOf: configOf, termOf: termOf, atomInfo: atomInfo, drawShells: drawShells, drawIE: drawIE });

  QM.sim('shells', {
    title: 'Building atoms',
    tag: 'THE PERIODIC TABLE',
    mount(env, cfg) {
      const S = sizes(env);
      const st = { Z: cfg.Z || 8, T: 0 };
      let play = null;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let sZ = null;
      if (!env.stage) {
        sZ = UI.slider(ctl, { label: 'Atomic number $Z$', min: 1, max: 36, step: 1, value: st.Z, fmt: v => String(v), onInput: v => { st.Z = v; play = null; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Previous', onClick: () => { play = null; st.Z = Math.max(1, st.Z - 1); sZ.set(st.Z, true); } });
        UI.button(row, { label: 'Next', kind: 'primary', onClick: () => { play = null; st.Z = Math.min(36, st.Z + 1); sZ.set(st.Z, true); } });
        UI.button(row, { label: 'Play from hydrogen', onClick: () => { play = { t0: st.T }; } });
        UI.msg(ctl, 'Subshells are stacked in the order they fill, not to scale. Each box is one orbital with room for one spin-up and one spin-down electron; gold arrows are the ones added since the previous element. Chromium and copper are the two exceptions to the filling order in this range. The bars are measured first ionization energies, with noble gases in purple and alkali metals in teal.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'el', label: 'element' }, { key: 'un', label: 'unpaired electrons' }, { key: 'S', label: 'total spin $S$' }, { key: 'term', label: 'ground term' }, { key: 'ie', label: 'ionization energy' }]);
      env.loop(dt => {
        if (env.stage) return;
        st.T += dt;
        if (play) { const z = 1 + Math.floor((st.T - play.t0) / 0.75); if (z >= 36) { st.Z = 36; play = null; } else st.Z = z; sZ.set(st.Z, true); }
        draw(st.Z);
      });
      function draw(Zf) {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = S.fs, stage = env.stage, narrow = w < 560;
        const Z = U.clamp(Math.floor(Zf + 1e-6), 1, 36);
        const top = Math.round(fs * 1.6), bot = Math.round(fs * 2.4);
        const R = narrow ? { x: fs * 1.6, y: top, w: w - fs * 3, h: h - top - fs * 3.6 } : { x: fs * 1.6, y: top, w: w * 0.5 - fs * 2, h: h - top - bot };
        const A = drawShells(ctx, R, Z, { c: c, stage: stage, fs: fs });
        // element card
        const cx = narrow ? R.x : w * 0.54, cy = top;
        if (!narrow) {
          ctx.save(); ctx.font = '700 ' + Math.round(fs * 3.4) + 'px Urbanist, system-ui, sans-serif'; ctx.fillStyle = c.fg; ctx.textBaseline = 'top'; ctx.fillText(A.sym, cx, cy - fs * 0.2);
          const sw = ctx.measureText(A.sym).width; ctx.restore();
          P.text(ctx, 'Z = ' + A.Z, cx + sw + fs * 1.0, cy + fs * 1.15, { font: P.fonts.mono(fs + 1), color: c.fg2 });
          P.text(ctx, A.name, cx + sw + fs * 1.0, cy + fs * 2.65, { font: P.fonts.label(fs + 2), color: c.fg });
          P.text(ctx, A.config, cx, cy + fs * 4.6, { font: P.fonts.mono(fs + 1), color: c.fg });
          P.text(ctx, 'ground term ' + A.term.text + '    unpaired ' + A.unpaired + (A.exception ? '    borrows from 4s' : ''), cx, cy + fs * 6.1, { font: P.fonts.mono(fs - 1), color: A.exception ? c.coral : c.fg2 });
        } else P.text(ctx, A.sym + '  ' + A.config, R.x, h - fs * 1.4, { font: P.fonts.mono(fs + 1), color: c.fg });
        // ionization energies
        if (!narrow) {
          const fx = cx + fs * 1.6, fy = cy + fs * 8.6;
          const F = P.frame(fx, fy, w - fx - fs * 1.2, h - fy - (stage ? bot : Math.round(fs * 3.3)), [0.5, 36.5], [0, 26]);
          drawIE(ctx, F, Z, { c: c, fs: fs });
          P.text(ctx, 'first ionization energy (eV) against Z', F.x, F.y - fs * 0.6, { font: P.fonts.label(fs), color: c.fg2 });
        }
        P.stamp(ctx, w, h, c, { size: stage ? 15 : 11 });
        ro.set('el', A.sym + ', Z = ' + A.Z); ro.set('un', String(A.unpaired)); ro.set('S', A.term.S2 % 2 ? A.term.S2 + '/2' : String(A.term.S2 / 2)); ro.set('term', A.term.text); ro.set('ie', A.ie.toFixed(2) + ' eV');
      }
      if (env.stage) draw(st.Z);
      return {
        set(p) { if (p.Z !== undefined) { st.Z = p.Z; play = null; if (sZ) sZ.set(st.Z, true); } },
        frame(s) { const v = animAt(cfg.anim, { Z: st.Z }, s); draw(v.Z); }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
