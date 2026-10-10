/* Part III, unit 4, lessons 4.6 to 4.10 (hydrogen and orbital angular momentum): edition-2 simulations.
   q4bSeries     the hydrogen power series: run the recursion for chosen l and ρ0, and watch u(r) stop or run away
   q4bLadder     the angular momentum ladder: apply L+ and L− to |l m⟩ and keep track of every factor
   q4bRotations  turning an object about x then y, and about y then x: rotations do not commute
   Natural units throughout: distances in Bohr radii, angular momentum in units of ħ. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const RY = 13.6057; // eV
  const minus = s => String(s).replace(/-/g, '−');
  const fmtM = (v, d) => minus(U.fmt(v, d));

  // ---------------------------------------------------------------- the hydrogen series
  // c_{j+1} = (2(j + l + 1) − ρ0) / ((j + 1)(j + 2l + 2)) c_j, with c_0 = 1
  const topOf = (l, rho0, j) => 2 * (j + l + 1) - rho0;
  function stopAt(l, rho0) { const N = rho0 / 2 - l - 1, k = Math.round(N); return k >= 0 && Math.abs(N - k) < 1e-9 ? k : -1; }
  function coeffs(l, rho0, J) {
    const c = [1], N = stopAt(l, rho0);
    for (let j = 0; j < J; j++) c.push(N >= 0 && j >= N ? 0 : c[j] * topOf(l, rho0, j) / ((j + 1) * (j + 2 * l + 2)));
    return c;
  }
  // v(ρ) summed term by term (each term from the last, so nothing overflows)
  function vSum(l, rho0, rho) {
    const N = stopAt(l, rho0);
    let s = 0, t = 1;
    for (let j = 0; j < 900; j++) {
      s += t;
      if (N >= 0 && j >= N) break;
      t *= topOf(l, rho0, j) / ((j + 1) * (j + 2 * l + 2)) * rho;
      if (j > 2 * rho + 30 && Math.abs(t) < 1e-17 * Math.abs(s)) break;
    }
    return s;
  }
  // u at distance x = r/a: ρ = κr = 2x/ρ0
  const uAt = (l, rho0, x) => { const rho = 2 * x / rho0; return Math.pow(rho, l + 1) * Math.exp(-rho) * vSum(l, rho0, rho); };
  const RANGES = [10, 20, 40, 70, 120];

  // q4bSeries
  // cfg: { l, rho0, lmax }      set({ l, rho0 })
  QM.sim('q4bSeries', {
    title: 'The hydrogen power series',
    tag: 'RECURSION',
    mount(env, cfg) {
      const st = { l: cfg.l || 0, rho0: cfg.rho0 || 2.6, lmax: cfg.lmax || 3 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.9 });
      const ctl = env.controls;
      let sL = null, sR = null;
      const clean = () => { const N = Math.round(st.rho0 / 2 - st.l - 1); if (Math.abs(st.rho0 / 2 - st.l - 1 - N) < 1e-6 && N >= 0) st.rho0 = 2 * (N + st.l + 1); };
      if (!env.stage) {
        sL = UI.slider(ctl, { label: 'Orbital quantum number $l$', min: 0, max: st.lmax, step: 1, value: st.l, fmt: v => String(v), onInput: v => { st.l = v; clean(); } });
        sR = UI.slider(ctl, { label: 'Energy number $\\rho_0 = 2/\\kappa a$', min: 1, max: 12, step: 0.01, value: st.rho0, fmt: v => v.toFixed(2), onInput: v => { st.rho0 = v; clean(); } });
        const row = UI.row(ctl);
        const go = rho => { st.rho0 = rho; if (sR) sR.set(rho, true); };
        UI.button(row, { label: 'Nearest allowed value', onClick: () => { const n = Math.max(st.l + 1, Math.round(st.rho0 / 2)); go(2 * n); } });
        UI.button(row, { label: 'Next allowed value', onClick: () => { const n = Math.max(st.l + 1, Math.floor(st.rho0 / 2 + 1e-9) + 1); if (2 * n <= 12) go(2 * n); } });
        UI.msg(ctl, 'The table runs the recursion from $c_0 = 1$. The plot is $u(r) = \\rho^{l+1}e^{-\\rho}v(\\rho)$ built from the series, scaled so its inner part has height 1. When the top of the recursion lands on zero, the series stops and the curve settles to zero far away.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'rho', label: '$\\rho_0$' }, { key: 'E', label: 'energy $E$' }, { key: 'stop', label: 'series' }, { key: 'n', label: 'state' }, { key: 'tail', label: 'far end of $u$' }]);
      env.loop(() => draw());
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stg = env.stage, fs = stg ? 18 : 12.5;
        const l = st.l, rho0 = st.rho0, N = stopAt(l, rho0);
        const narrow = w < 560;
        // ---- table of coefficients ----
        const tw = narrow ? w - 24 : Math.min(330, w * 0.36), tx = 12 + (stg ? 20 : 4), ty = stg ? 40 : 26;
        const rows = 8, rh = narrow ? Math.min(20, (h * 0.42 - 40) / (rows + 1)) : Math.min(stg ? 44 : 30, (h - ty - 40) / (rows + 1.6));
        const col = [tx, tx + tw * 0.18, tx + tw * 0.62];
        P.text(ctx, 'j', col[0], ty + fs, { font: P.fonts.mono(fs), color: c.fg3 });
        P.text(ctx, 'top: 2(j + l + 1) − ρ₀', col[1], ty + fs, { font: P.fonts.label(fs), color: c.fg3 });
        P.text(ctx, 'ratio to c₀', col[2], ty + fs, { font: P.fonts.label(fs), color: c.fg3 });
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tx, ty + fs + 8.5); ctx.lineTo(tx + tw, ty + fs + 8.5); ctx.stroke();
        const cs = coeffs(l, rho0, rows);
        for (let j = 0; j < rows; j++) {
          const y = ty + fs + 8 + rh * (j + 0.75);
          const top = topOf(l, rho0, j), stopHere = N === j, dead = N >= 0 && j > N;
          if (stopHere) { ctx.fillStyle = c.grid; ctx.fillRect(tx - 4, y - rh * 0.62, tw + 8, rh * 0.86); }
          const tcol = dead ? c.fg3 : stopHere ? c.good : c.fg2;
          P.text(ctx, String(j), col[0], y, { font: P.fonts.mono(fs), color: tcol });
          P.text(ctx, stopHere ? '0, stops' : fmtM(top, 2), col[1], y, { font: P.fonts.mono(fs), color: stopHere ? c.good : dead ? c.fg3 : c.fg2 });
          const cj = cs[j], txt = cj === 0 ? '0' : Math.abs(cj) >= 1e-3 ? fmtM(cj, 4) : minus(cj.toExponential(2));
          P.text(ctx, txt, col[2], y, { font: P.fonts.mono(fs), color: dead ? c.fg3 : j === 0 ? c.fg : c.purple });
        }
        // ---- the curve u(r) ----
        const gx = narrow ? 46 : tx + tw + (stg ? 80 : 54), gy = narrow ? ty + fs + 14 + rh * (rows + 0.6) + 22 : (stg ? 52 : 34);
        const gw = (narrow ? w - 46 : w - gx) - (stg ? 30 : 16), gh = h - gy - (stg ? 70 : 50);
        const xt = rho0 * rho0 / 2, need = 0.9 * rho0 * rho0 + 4;
        const xmax = RANGES.find(R => R >= need) || RANGES[RANGES.length - 1];
        const F = P.frame(gx, gy, gw, gh, [0, xmax], [-1.6, 1.6]);
        P.grid(ctx, F, c, { font: fs, yticks: [0], ylabels: false, xlabel: 'r / a', nx: 5 });
        P.text(ctx, 'u(r) from the series', F.x, F.y - 10, { font: P.fonts.label(fs), color: c.fg2 });
        const n = 700, xs = new Float64Array(n), ys = new Float64Array(n);
        let mx = 1e-300;
        for (let i = 0; i < n; i++) { const x = xmax * i / (n - 1); xs[i] = x; ys[i] = uAt(l, rho0, x); if (x <= Math.max(xt, 1)) mx = Math.max(mx, Math.abs(ys[i])); }
        for (let i = 0; i < n; i++) ys[i] /= mx;
        const ok = N >= 0, colU = ok ? c.purple : c.gold;
        P.vline(ctx, F, xt, { color: c.fg3, width: 1, alpha: 0.6 });
        P.text(ctx, 'turning point', F.X(xt) + 6, F.y + 16, { font: P.fonts.mono(fs - 2), color: c.fg3 });
        if (ok) P.area(ctx, F, xs, ys, { color: colU, alpha: 0.12 });
        P.path(ctx, F, xs, ys, { color: colU, width: stg ? 3.2 : 2.6 });
        const end = ys[n - 1];
        const tail = ok ? 'settles to 0' : end > 0 ? 'runs off to +∞' : 'runs off to −∞';
        P.text(ctx, ok ? 'stops: a bound state' : 'never stops: u ' + tail, F.x + F.w, F.y - 10, { font: P.fonts.label(fs), color: ok ? c.good : c.coral, align: 'right' });
        P.stamp(ctx, w, h, c, { size: stg ? 15 : 11 });
        // ---- readouts ----
        const E = -RY * 4 / (rho0 * rho0);
        ro.set('rho', U.fmt(rho0, 3));
        ro.set('E', fmtM(E, 3) + ' eV');
        ro.set('stop', ok ? 'stops after c_' + N : 'never stops');
        ro.set('n', ok ? 'n = ' + (N + l + 1) + ', l = ' + l + ', degree ' + N : 'no bound state');
        ro.set('tail', tail);
      }
      return {
        set(p) {
          if (p.l !== undefined) { st.l = U.clamp(Math.round(p.l), 0, st.lmax); if (sL) sL.set(st.l, true); }
          if (p.rho0 !== undefined) { st.rho0 = p.rho0; if (sR) sR.set(st.rho0, true); }
          clean();
        }
      };
    }
  });

  // ---------------------------------------------------------------- rotations that do not commute
  const mul3 = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const tr3 = A => [0, 1, 2].map(j => [A[0][j], A[1][j], A[2][j]]);
  const app3 = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]];
  const ROT = {
    x: t => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]],
    y: t => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]],
    z: t => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]]
  };
  const ease3 = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  // a book: front cover faces −y (toward the viewer), spine edge at −x
  const BOOK = { hx: 0.82, hy: 0.2, hz: 0.6 };
  const FACES = [
    { n: [0, -1, 0], key: 'front' }, { n: [0, 1, 0], key: 'back' }, { n: [1, 0, 0], key: 'right' },
    { n: [-1, 0, 0], key: 'left' }, { n: [0, 0, 1], key: 'top' }, { n: [0, 0, -1], key: 'bottom' }
  ];
  function faceCorners(n) {
    const { hx, hy, hz } = BOOK, ax = n[0] ? 0 : n[1] ? 1 : 2, h = [hx, hy, hz], s = n[ax];
    const others = [0, 1, 2].filter(k => k !== ax), out = [];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { const v = [0, 0, 0]; v[ax] = s * h[ax]; v[others[0]] = p * h[others[0]]; v[others[1]] = q * h[others[1]]; out.push(v); });
    return out;
  }
  // camera: looking from (0.55, −1, 0.5) toward the origin
  const CAM = (() => {
    const d = [0.55, -1, 0.5], L = Math.hypot(d[0], d[1], d[2]); const D = d.map(v => v / L);
    const rv = [-D[1], D[0], 0], rl = Math.hypot(rv[0], rv[1]); const R = rv.map(v => v / rl);
    const uv = [D[1] * R[2] - D[2] * R[1], D[2] * R[0] - D[0] * R[2], D[0] * R[1] - D[1] * R[0]];
    return { d: D, r: R, u: uv };
  })();
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function drawBook(ctx, c, R, cx, cy, S, mode) {
    const pr = v => [cx + S * dot3(v, CAM.r), cy - S * dot3(v, CAM.u), dot3(v, CAM.d)];
    const cols = { front: c.purple, back: c.slate, right: c.teal, left: c.coral, top: c.gold, bottom: c.sky };
    const faces = FACES.map(f => ({ f: f, n: app3(R, f.n), pts: faceCorners(f.n).map(v => pr(app3(R, v))) }))
      .filter(F => dot3(F.n, CAM.d) > 1e-6)
      .sort((a, b) => a.pts.reduce((s, p) => s + p[2], 0) - b.pts.reduce((s, p) => s + p[2], 0));
    faces.forEach(F => {
      const shade = 0.55 + 0.45 * Math.max(0, dot3(F.n, CAM.d));
      ctx.save();
      ctx.beginPath(); F.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath();
      ctx.fillStyle = mode === 'dark' ? '#0A0A0B' : '#FFFFFF'; ctx.fill(); // opaque base, so shading darkens without showing through
      ctx.globalAlpha = shade; ctx.fillStyle = cols[F.f.key]; ctx.fill(); ctx.restore();
      ctx.strokeStyle = mode === 'dark' ? '#0A0A0B' : '#FFFFFF'; ctx.lineWidth = 1.5;
      ctx.beginPath(); F.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); ctx.stroke();
      if (F.f.key === 'front') { // an arrow on the cover, pointing to the top of the book
        const A = [[0, -BOOK.hy - 1e-3, -0.38], [0, -BOOK.hy - 1e-3, 0.3]].map(v => pr(app3(R, v)));
        const H1 = pr(app3(R, [-0.17, -BOOK.hy - 1e-3, 0.12])), H2 = pr(app3(R, [0.17, -BOOK.hy - 1e-3, 0.12]));
        ctx.strokeStyle = '#F8F8F8'; ctx.lineWidth = Math.max(2, S * 0.035); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); ctx.lineTo(A[1][0], A[1][1]); ctx.moveTo(H1[0], H1[1]); ctx.lineTo(A[1][0], A[1][1]); ctx.lineTo(H2[0], H2[1]); ctx.stroke();
      }
    });
    return pr;
  }
  function drawAxes(ctx, c, pr, active, fs) {
    const axes = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, L = 1.32;
    Object.keys(axes).forEach(k => {
      const v = axes[k], a = pr(v.map(t => -L * t)), b = pr(v.map(t => L * t)), on = k === active;
      P.arrow(ctx, a[0], a[1], b[0], b[1], { color: on ? c.gold : c.fg3, width: on ? 3.2 : 1.5, head: on ? 13 : 9 });
      const q = pr(v.map(t => 1.62 * t));
      P.text(ctx, k, q[0], q[1] + fs * 0.35, { font: P.fonts.mono(fs), color: on ? c.gold : c.fg2, align: 'center' });
    });
  }
  function mismatchOf(A, B) { // rotation taking orientation A to orientation B: angle (deg) and axis
    const M = mul3(B, tr3(A)), t = (M[0][0] + M[1][1] + M[2][2] - 1) / 2, ang = Math.acos(Math.max(-1, Math.min(1, t)));
    const ax = [M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]], n = Math.hypot(ax[0], ax[1], ax[2]);
    return { deg: ang * 180 / PI, axis: n > 1e-9 ? ax.map(v => v / n) : [0, 0, 1] };
  }

  // q4bRotations
  // cfg: { angle (degrees), pair: 'xy'|'xz'|'xx' }
  // set({ angle, pair, play: cueIndex | true }) — on the stage, play: k starts both panels at the start of cue k
  // set({ playLeft: k, playRight: k }) start one panel at cue k
  QM.sim('q4bRotations', {
    title: 'Rotations do not commute',
    tag: 'ORDER MATTERS',
    mount(env, cfg) {
      const st = { angle: cfg.angle || 90, pair: cfg.pair || 'xy', T: 0, tL: null, tR: null };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9, narrowAspect: 0.75 });
      const ctl = env.controls;
      const DUR = 1.25, GAP = 0.35;
      let sA = null;
      if (!env.stage) {
        sA = UI.slider(ctl, { label: 'Angle of each turn', min: 5, max: 90, step: 5, value: st.angle, fmt: v => v + '°', onInput: v => { st.angle = v; st.tL = st.tR = st.T - 10; } });
        UI.seg(ctl, { label: 'Axes', options: [['xy', '$x$ and $y$'], ['xz', '$x$ and $z$'], ['xx', '$x$ and $x$']], value: st.pair, onChange: v => { st.pair = v; st.tL = st.tR = st.T - 10; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Play both', icon: 'play', onClick: () => { st.tL = st.tR = st.T; } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.tL = st.tR = null; } });
        UI.msg(ctl, 'Each panel turns the same book by the same two turns, in opposite orders. The gold axis is the one being turned about. The readouts compare the two final orientations.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'turns', label: 'each turn' }, { key: 'mis', label: 'mismatch angle' }, { key: 'th2', label: '$\\theta^2$, in degrees' }, { key: 'axis', label: 'mismatch axis' }]);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      // orientation at time t after the start: first turn about a, then about b
      function orient(a, b, t) {
        const th = st.angle * PI / 180;
        if (t === null) return { R: ROT.x(0), active: null };
        const p1 = ease3(t / DUR), p2 = ease3((t - DUR - GAP) / DUR);
        const R = mul3(ROT[b](th * p2), ROT[a](th * p1));
        const active = t < 0 ? null : t < DUR ? a : t < DUR + GAP ? null : t < 2 * DUR + GAP ? b : null;
        return { R: R, active: active };
      }
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stg = env.stage, fs = stg ? 20 : 13;
        const narrow = w < 560;
        const a = st.pair[0], b = st.pair[1];
        const tl = st.tL === null ? null : st.T - st.tL, tr = st.tR === null ? null : st.T - st.tR;
        const L = orient(a, b, tl), R = orient(b, a, tr);
        const S = narrow ? Math.min(w * 0.3, h * 0.17) : Math.min(w * 0.13, h * 0.27);
        const pan = narrow ? [[w / 2, h * 0.27], [w / 2, h * 0.72]] : [[w * 0.27, h * 0.52], [w * 0.73, h * 0.52]];
        const lab = [a + ' first, then ' + b, b + ' first, then ' + a];
        [L, R].forEach((O, i) => {
          const [cx, cy] = pan[i];
          const pr = v => [cx + S * dot3(v, CAM.r), cy - S * dot3(v, CAM.u), dot3(v, CAM.d)];
          drawAxes(ctx, c, pr, O.active, fs);
          drawBook(ctx, c, O.R, cx, cy, S, mode);
          P.text(ctx, 'turn about ' + lab[i], cx, cy - S * 1.75, { font: P.fonts.label(fs + 1), color: c.fg, align: 'center' });
        });
        const th = st.angle * PI / 180, full = mismatchOf(mul3(ROT[b](th), ROT[a](th)), mul3(ROT[a](th), ROT[b](th)));
        const done = tl !== null && tr !== null && tl > 2 * DUR + GAP && tr > 2 * DUR + GAP;
        if (stg && done) {
          const ax = full.axis, zc = Math.abs(ax[2]);
          const msg = full.deg < 0.05 ? 'same final orientation' : 'the two orders differ by a turn of ' + U.fmt(full.deg, 1) + '°' + (zc > 0.9 ? ', about an axis close to z' : '');
          P.text(ctx, msg, w / 2, h - 22, { font: P.fonts.label(fs + 1), color: c.gold, align: 'center' });
        }
        P.stamp(ctx, w, h, c, { size: stg ? 15 : 11 });
        ro.set('turns', st.angle + '°');
        ro.set('mis', U.fmt(full.deg, 2) + '°');
        ro.set('th2', st.pair === 'xy' ? U.fmt(th * th * 180 / PI, 2) + '°' : '—');
        ro.set('axis', full.deg < 0.05 ? '—' : '(' + full.axis.map(v => fmtM(v, 2)).join(', ') + ')');
      }
      return {
        set(p, s) {
          const at = k => (s && s.cues && s.cues[k] !== undefined ? s.cues[k] : st.T);
          if (p.angle !== undefined) { st.angle = p.angle; if (sA) sA.set(p.angle, true); }
          if (p.pair) st.pair = p.pair;
          if (p.play !== undefined) st.tL = st.tR = p.play === true ? st.T : at(p.play);
          if (p.playLeft !== undefined) st.tL = at(p.playLeft);
          if (p.playRight !== undefined) st.tR = at(p.playRight);
          if (p.reset) st.tL = st.tR = null;
        }
      };
    }
  });

  // ---------------------------------------------------------------- the angular momentum ladder
  const jStr = v => (Math.abs(v - Math.round(v)) < 1e-9 ? minus(String(Math.round(v))) : (v < 0 ? '−' : '') + Math.round(Math.abs(v) * 2) + '/2');
  // √N with square factors pulled out: 24 → "2√6"; 36 → "6"
  function surd(N) {
    N = Math.round(N);
    if (N === 0) return '0';
    let out = 1, rest = N;
    for (let k = 2; k * k <= rest; k++) while (rest % (k * k) === 0) { out *= k; rest /= k * k; }
    return rest === 1 ? String(out) : (out === 1 ? '' : out) + '√' + rest;
  }
  // q4bLadder
  // cfg: { l, m, half, lmax }      set({ l, m, up, down, reset })
  QM.sim('q4bLadder', {
    title: 'The angular momentum ladder',
    tag: 'LADDER OPERATORS',
    mount(env, cfg) {
      const st = { l: cfg.l === undefined ? 2 : cfg.l, half: !!cfg.half, lmax: cfg.lmax || 4, m0: cfg.m === undefined ? -(cfg.l === undefined ? 2 : cfg.l) : cfg.m, m: 0, N: 1, k: 0, zero: false, hist: [], T: 0, tStep: -9, from: 0 };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 0.9 });
      const ctl = env.controls;
      const fixL = () => { if (!st.half) st.l = Math.round(st.l); st.l = U.clamp(st.l, 0, st.lmax); st.m0 = U.clamp(st.m0, -st.l, st.l); st.m0 = st.l - Math.round(st.l - st.m0); };
      const reset = () => { fixL(); st.m = st.m0; st.N = 1; st.k = 0; st.zero = false; st.hist = []; st.from = st.m; st.tStep = -9; };
      reset();
      const lam = () => st.l * (st.l + 1);
      const fac = (m, up) => (st.l - (up ? m : -m)) * (st.l + (up ? m : -m) + 1); // l(l+1) − m(m±1) = (l ∓ m)(l ± m + 1)
      let sL = null, sM = null;
      function step(up) {
        if (st.zero) { st.hist.push(up ? 'L₊' : 'L₋'); return; }
        const f = fac(st.m, up);
        st.from = st.m; st.tStep = st.T;
        st.hist.push(up ? 'L₊' : 'L₋'); st.k++;
        if (Math.abs(f) < 1e-9) { st.zero = true; st.N = 0; return; }
        st.N *= Math.round(f); st.m += up ? 1 : -1;
      }
      if (!env.stage) {
        sL = UI.slider(ctl, { label: 'Quantum number $l$', min: 0, max: st.lmax, step: st.half ? 0.5 : 1, value: st.l, fmt: v => jStr(v), onInput: v => { st.l = v; st.m0 = -v; fixL(); syncM(); reset(); } });
        sM = UI.slider(ctl, { label: 'Start on the rung $m$', min: -st.l, max: st.l, step: 1, value: st.m0, fmt: v => jStr(v), onInput: v => { st.m0 = v; reset(); } });
        UI.toggle(ctl, { label: 'Allow half-integers', value: st.half, onChange: v => { st.half = v; sL.input.step = v ? '0.5' : '1'; fixL(); sL.set(st.l, true); syncM(); reset(); } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Apply L₊', onClick: () => step(true) });
        UI.button(row, { label: 'Apply L₋', onClick: () => step(false) });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.msg(ctl, 'Each step multiplies the state by $\\hbar\\sqrt{l(l+1) - m(m\\pm1)}$ and moves it one rung. Rungs are drawn at height $m$ inside a circle of radius $\\sqrt{l(l+1)}$, because $m^2$ can never exceed $l(l+1)$.');
      }
      function syncM() { if (!sM) return; sM.input.min = String(-st.l); sM.input.max = String(st.l); sM.set(st.m0, true); }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'st', label: 'state' }, { key: 'lam', label: '$l(l+1)$' }, { key: 'up', label: 'next $L_+$ factor' }, { key: 'dn', label: 'next $L_-$ factor' }, { key: 'amp', label: 'amplitude so far' }]);
      env.loop((dt, T) => { if (env.stage) st.T = T || 0; else st.T += dt; draw(); });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, stg = env.stage, fs = stg ? 19 : 13;
        const narrow = w < 560;
        const l = st.l, L = Math.sqrt(lam()), ext = Math.max(L, 0.8);
        const cx = narrow ? w * 0.5 : w * 0.3, cy = narrow ? h * 0.36 : h * 0.5, S = (narrow ? h * 0.3 : h * 0.4) / (ext + 0.4);
        // the circle m² ≤ l(l+1)
        ctx.strokeStyle = c.grid; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, L * S, 0, 2 * PI); ctx.stroke();
        P.arrow(ctx, cx, cy + (ext + 0.3) * S, cx, cy - (ext + 0.45) * S, { color: c.fg3, width: 1.5, head: stg ? 12 : 9 });
        P.text(ctx, 'm', cx + 10, cy - (ext + 0.4) * S, { font: P.fonts.mono(fs), color: c.fg2 });
        const e = ease3((st.T - st.tStep) / 0.5), mPos = st.zero ? st.m : st.from + (st.m - st.from) * e;
        const ms = []; for (let q = 0; q <= Math.round(2 * l); q++) ms.push(-l + q);
        ms.forEach(m => {
          const hw = Math.sqrt(Math.max(0, lam() - m * m)) * S, y = cy - m * S, on = Math.abs(m - st.m) < 1e-9 && !st.zero;
          ctx.strokeStyle = on ? c.gold : c.purple; ctx.lineWidth = on ? 4 : 2.5;
          ctx.beginPath(); ctx.moveTo(cx - hw, y); ctx.lineTo(cx + hw, y); ctx.stroke();
          P.text(ctx, jStr(m), cx - L * S - (stg ? 16 : 10), y + fs * 0.35, { font: P.fonts.mono(fs), color: on ? c.gold : c.fg3, align: 'right' });
          // step sizes up the ladder, on the right
          if (m < l - 1e-9) {
            const f = fac(m, true), yy = y - S / 2;
            P.text(ctx, '↑ ' + surd(f), cx + Math.sqrt(Math.max(0, lam() - (m + 0.5) * (m + 0.5))) * S + (stg ? 14 : 8), yy + fs * 0.35, { font: P.fonts.mono(fs - 1), color: c.teal });
          }
        });
        if (!st.zero) P.dot(ctx, cx + Math.sqrt(Math.max(0, lam() - mPos * mPos)) * S, cy - mPos * S, { r: stg ? 9 : 7, color: c.gold, ring: c.bg });
        if (st.zero) { // a coral cross where the next rung would have been
          const up = st.hist.length && st.hist[st.hist.length - 1] === 'L₊', gx = cx + 0.62 * L * S, gy = cy - (st.m + (up ? 0.85 : -0.85)) * S, d = stg ? 11 : 8;
          ctx.strokeStyle = c.coral; ctx.lineWidth = stg ? 3.5 : 2.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(gx - d, gy - d); ctx.lineTo(gx + d, gy + d); ctx.moveTo(gx - d, gy + d); ctx.lineTo(gx + d, gy - d); ctx.stroke();
        }
        // the bookkeeping, on the right
        const tx = narrow ? 16 : w * 0.58, ty = narrow ? h * 0.74 : h * 0.24, lh = fs * 1.9;
        const kets = '|' + jStr(l) + ', ' + jStr(st.m0) + '⟩';
        const ops = st.hist.length ? st.hist.slice().reverse().join(' ') + ' ' : '';
        P.text(ctx, ops + kets, tx, ty, { font: P.fonts.mono(fs), color: c.fg });
        const res = st.zero ? '= 0  (the ladder ended)' : '= ' + (st.k ? (surd(st.N) === '1' ? '' : surd(st.N) + ' ') + 'ħ' + (st.k > 1 ? sup(st.k) : '') + ' ' : '') + '|' + jStr(l) + ', ' + jStr(st.m) + '⟩';
        if (st.k || st.zero) P.text(ctx, res, tx, ty + lh, { font: P.fonts.mono(fs), color: st.zero ? c.coral : c.gold });
        const lamS = Number.isInteger(lam()) ? String(lam()) : lam().toFixed(2);
        P.text(ctx, 'l(l+1) = ' + lamS + ',  m² ≤ l(l+1)', tx, ty + 2.4 * lh, { font: P.fonts.mono(fs - 1), color: c.fg3 });
        P.stamp(ctx, w, h, c, { size: stg ? 15 : 11 });
        const fu = st.zero ? 0 : fac(st.m, true), fd = st.zero ? 0 : fac(st.m, false);
        ro.set('st', st.zero ? '0' : '|' + jStr(l) + ', ' + jStr(st.m) + '⟩');
        ro.set('lam', U.fmt(lam(), 3));
        ro.set('up', st.zero ? '—' : 'ħ' + (fu ? '√' + Math.round(fu) + ' = ' + U.fmt(Math.sqrt(fu), 3) + 'ħ' : ' · 0 (top)'));
        ro.set('dn', st.zero ? '—' : 'ħ' + (fd ? '√' + Math.round(fd) + ' = ' + U.fmt(Math.sqrt(fd), 3) + 'ħ' : ' · 0 (bottom)'));
        ro.set('amp', st.zero ? '0' : (st.k ? U.fmt(Math.sqrt(st.N), 4) + ' ħ' + (st.k > 1 ? sup(st.k) : '') : '1'));
      }
      const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
      function sup(k) { return String(k).split('').map(d => SUP[+d]).join(''); }
      return {
        set(p, s) {
          if (p.half !== undefined) st.half = p.half;
          if (p.l !== undefined) { st.l = p.l; st.m0 = p.m === undefined ? -p.l : p.m; }
          else if (p.m !== undefined) st.m0 = p.m;
          if (p.l !== undefined || p.m !== undefined || p.reset) reset();
          if (p.up) for (let q = 0; q < p.up; q++) step(true);
          if (p.down) for (let q = 0; q < p.down; q++) step(false);
          // on the stage, time the step from the start of cue p.at, so seeking shows the same picture
          if (p.at !== undefined && s && s.cues && s.cues[p.at] !== undefined) st.tStep = s.cues[p.at];
          if (sL) { sL.set(st.l, true); syncM(); }
        }
      };
    }
  });
})();
