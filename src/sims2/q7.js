/* Part III · Unit 7 (scattering), lessons 7.1 to 7.5: simulations.
   q7Classical  a classical beam fired at a hard sphere or at a repulsive point charge. Particles arrive at random
                impact parameters; a ring detector at angle θ counts them, and the counts are turned into a measured
                dσ/dΩ (and a total σ) and compared with the formulas of Lesson 7.1.
   Lengths are in units of the sphere radius a (or the same unit for the charge). No DOM work at load time. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI, DEG = PI / 180;

  function mono(ctx, t, x, y, fs, col, align, a) { P.text(ctx, t, x, y, { font: P.fonts.mono(fs), color: col, align: align || 'left', alpha: a }); }
  function lab(ctx, t, x, y, fs, col, align, a) { P.text(ctx, t, x, y, { font: P.fonts.label(fs), color: col, align: align || 'left', alpha: a }); }
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const pow10 = n => (n === 0 ? '1' : n === 1 ? '10' : '10' + String(n).split('').map(ch => SUP[ch] || ch).join(''));

  // ======================================================================
  // q7Classical
  // cfg: { target: 'sphere'|'coulomb', theta (deg), width (deg), d (charge strength β/2E, in units of a), rate (per s),
  //        trails, autoplay }
  // set({ target, theta, width, d, rate, play, clear })
  // ======================================================================
  const BMAX = { sphere: 1.3, coulomb: 2.6 };
  const NB = 36;            // 5° bins for the measured distribution
  const SPEED = 2.2;        // display speed, in units of a per second
  const RD = 3.7;           // radius of the drawn detector ring
  const MAXLIVE = 420;      // particles drawn at once; at high rates only every nth particle is drawn (all are counted)
  QM.sim('q7Classical', {
    title: 'Counting a classical beam',
    tag: 'CROSS SECTIONS',
    mount(env, cfg) {
      const st = {
        target: cfg.target === 'coulomb' ? 'coulomb' : 'sphere',
        th: cfg.theta !== undefined ? cfg.theta : 60, w: cfg.width !== undefined ? cfg.width : 6,
        d: cfg.d !== undefined ? cfg.d : 0.3, rate: cfg.rate !== undefined ? cfg.rate : 60,
        trails: cfg.trails !== false, playing: cfg.autoplay !== false
      };
      const rng = U.rng(cfg.seed || 7177);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.05 });
      let nEmit = 0, t = 0, acc = 0, live = [], pending = [], sent = 0, hit = 0, det = 0, hist = new Float64Array(NB);
      let angs = new Float32Array(4096);   // every registered scattering angle (degrees), so a moved detector recounts exactly
      function clear() { live = []; pending = []; sent = 0; hit = 0; det = 0; hist = new Float64Array(NB); acc = 0; }
      const inDet = th => th >= st.th - st.w / 2 && th <= st.th + st.w / 2;
      // exact scattering angle for impact parameter |b|
      const theta = b => {
        const ab = Math.abs(b);
        if (st.target === 'sphere') return ab < 1 ? 2 * Math.acos(ab) : 0;
        return 2 * Math.atan(st.d / Math.max(ab, 1e-9));
      };
      const ringOmega = (lo, hi) => 2 * PI * (Math.cos(Math.max(0, lo) * DEG) - Math.cos(Math.min(180, hi) * DEG));
      const formula = thd => {
        if (st.target === 'sphere') return 0.25;
        const s = Math.sin(thd * DEG / 2);
        return Math.pow(st.d / 2, 2) / Math.pow(s, 4);
      };
      // Coulomb path: RK4 for a unit-speed particle in the repulsive potential β/r with β = d (units with m = 1, v = 1)
      function coulombPath(b) {
        const h = 0.01, D = st.d, pts = [];
        let x = -5.6, y = b, vx = 1, vy = 0;
        const acc_ = (px, py) => { const r2 = px * px + py * py, r = Math.sqrt(r2), f = D / (r2 * r); return [f * px, f * py]; };
        for (let i = 0; i < 2400; i++) {
          pts.push(x, y);
          if (x > 6.2 || Math.abs(y) > 5.6 || (i > 50 && x * x + y * y > 49)) break;
          const a1 = acc_(x, y), k1 = [vx, vy, a1[0], a1[1]];
          const a2 = acc_(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1]), k2 = [vx + 0.5 * h * k1[2], vy + 0.5 * h * k1[3], a2[0], a2[1]];
          const a3 = acc_(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1]), k3 = [vx + 0.5 * h * k2[2], vy + 0.5 * h * k2[3], a3[0], a3[1]];
          const a4 = acc_(x + h * k3[0], y + h * k3[1]), k4 = [vx + h * k3[2], vy + h * k3[3], a4[0], a4[1]];
          x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
          vx += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); vy += h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
        }
        return { h: h, pts: Float32Array.from(pts) };
      }
      // position of a particle at path time tau (units of a, with unit speed); null once it has left
      function pos(p, tau) {
        if (p.kind === 'sphere') {
          const x0 = -4.9, ab = Math.abs(p.b);
          if (ab >= 1) { const x = x0 + tau; return x > 6.2 ? null : [x, p.b]; }
          const xh = -Math.sqrt(1 - p.b * p.b), th = tau - (xh - x0);
          if (th <= 0) return [x0 + tau, p.b];
          const x = xh + th * Math.cos(p.th), y = p.b + Math.sign(p.b || 1) * th * Math.sin(p.th);
          return (Math.abs(x) > 6.2 || Math.abs(y) > 5.6) ? null : [x, y];
        }
        const i = tau / p.path.h, n = p.path.pts.length / 2;
        if (i >= n - 1) return null;
        const k = Math.floor(i), f = i - k, a = p.path.pts;
        return [a[2 * k] + f * (a[2 * k + 2] - a[2 * k]), a[2 * k + 1] + f * (a[2 * k + 3] - a[2 * k + 1])];
      }
      // path time for a particle to get out to the detector radius RD, so it is counted when it arrives there
      function arrival(p) {
        if (p.kind === 'sphere') {
          const ab = Math.abs(p.b);
          if (ab >= 1) return 4.9 + Math.sqrt(RD * RD - p.b * p.b);
          const xh = -Math.sqrt(1 - p.b * p.b), dx = Math.cos(p.th), dy = Math.sign(p.b || 1) * Math.sin(p.th);
          const pd = xh * dx + p.b * dy, s = -pd + Math.sqrt(pd * pd + RD * RD - 1);
          return (xh + 4.9) + s;
        }
        if (!p.path) return 5.6 + RD;
        const a = p.path.pts, n = a.length / 2;
        let k = 1, near = false;
        for (; k < n; k++) { const r2 = a[2 * k] * a[2 * k] + a[2 * k + 1] * a[2 * k + 1]; if (r2 < RD * RD) near = true; else if (near) break; }
        return Math.min(k, n - 1) * p.path.h;
      }
      function emit() {
        const bmax = BMAX[st.target], ab = bmax * Math.sqrt(rng()), b = rng() < 0.5 ? ab : -ab;
        const th = theta(b);
        const p = { b: b, th: th, t0: t, kind: st.target, path: null }, every = Math.max(1, Math.ceil(st.rate * 5.2 / MAXLIVE));
        nEmit++;
        if (live.length < MAXLIVE && nEmit % every === 0) { if (p.kind === 'coulomb') p.path = coulombPath(b); live.push(p); }
        p.tReg = t + arrival(p) / SPEED;
        pending.push(p);
      }
      function register(p) {
        const th = p.th / DEG;
        if (sent >= angs.length) { const bigger = new Float32Array(angs.length * 2); bigger.set(angs); angs = bigger; }
        angs[sent] = th;
        sent++;
        if (th > 0.05) { hit++; hist[Math.min(NB - 1, Math.floor(th / 5))]++; }
        if (inDet(th)) det++;
      }

      // ---- controls
      const ctl = env.controls;
      let sD = null, sTh = null, sW = null, sR = null, bPlay = null, segT = null;
      if (!env.stage) {
        segT = UI.seg(ctl, { label: 'Target', options: [['sphere', 'Hard sphere'], ['coulomb', 'Point charge']], value: st.target, onChange: v => { st.target = v; clear(); sync(); } });
        sTh = UI.slider(ctl, { label: 'Detector angle $\\theta$', min: 3, max: 177, step: 1, value: st.th, fmt: v => v.toFixed(0) + '°', onInput: v => { st.th = v; recount(); } });
        sW = UI.slider(ctl, { label: 'Detector width $\\Delta\\theta$', min: 2, max: 20, step: 1, value: st.w, fmt: v => v.toFixed(0) + '°', onInput: v => { st.w = v; recount(); } });
        sD = UI.slider(ctl, { label: 'Charge strength $d = \\beta/2E$', min: 0.05, max: 0.6, step: 0.01, value: st.d, fmt: v => v.toFixed(2) + ' a', onInput: v => { st.d = v; clear(); } });
        sR = UI.slider(ctl, { label: 'Particles per second', min: 10, max: 400, step: 10, value: st.rate, fmt: v => v.toFixed(0), onInput: v => { st.rate = v; } });
        UI.toggle(ctl, { label: 'Draw the paths', value: st.trails, onChange: v => { st.trails = v; } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Run', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Run'); } });
        UI.button(row, { label: 'Clear the counts', icon: 'reset', onClick: () => clear() });
        UI.msg(ctl, 'Each particle is drawn in its own plane of motion, which contains the beam axis. The detector is a ring around the axis, so it appears twice, at $+\\theta$ and $-\\theta$; particles it will catch are gold. The faint circle around the charge has radius $2d$, the closest a head-on particle gets. Right: the measured $\\dd\\sigma/\\dd\\Omega$ in $5^\\circ$ bins (dots, with their counting error) against the formula (purple). Lengths are in units of the sphere radius $a$.');
        UI.legend(env.legendEl, [{ label: 'formula', color: QM.col('purple') }, { label: 'counted, per 5° ring', color: QM.col('fg') }, { label: 'detector and its particles', color: QM.col('gold') }]);
      }
      // recount the detector exactly from the stored angles when the ring moves or changes width
      function recount() {
        const lo = st.th - st.w / 2, hi = st.th + st.w / 2;
        let n = 0;
        for (let i = 0; i < sent; i++) if (angs[i] >= lo && angs[i] <= hi) n++;
        det = n;
      }
      function sync() { if (sD) sD.el.hidden = st.target !== 'coulomb'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'n', label: 'particles in' }, { key: 'J', label: 'per area, $Jt$' }, { key: 'c', label: 'detector count' },
        { key: 'dO', label: 'detector $\\Delta\\Omega$' }, { key: 'm', label: 'measured $\\dd\\sigma/\\dd\\Omega$' }, { key: 'f', label: 'formula value' },
        { key: 'fr', label: 'share deflected' }, { key: 's', label: 'measured $\\sigma$' }]);

      function draw() {
        const c = env.colors(), mode = env.mode(), stage = env.stage, fs = stage ? 18 : 12;
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const bmax = BMAX[st.target];
        // ---- left: the scattering scene, equal scales on both axes
        const lw = Math.round(w * 0.56), pad = Math.round(fs * 0.8);
        const fw = lw - 2 * pad, fh = hh - 2 * pad - fs * 1.6, xs = 4.9, ys = xs * fh / fw;
        const F = P.frame(pad, pad + fs * 1.6, fw, fh, [-xs, xs], [-ys, ys]);
        lab(ctx, st.target === 'sphere' ? 'A hard sphere, radius a' : 'A point charge, strength d = ' + st.d.toFixed(2) + ' a', F.x, F.y - fs * 0.5, fs + 1, c.fg2);
        ctx.save(); F.clip(ctx);
        // beam band at the left
        ctx.fillStyle = c.sky; ctx.globalAlpha = mode === 'dark' ? 0.08 : 0.07;
        ctx.fillRect(F.X(-xs), F.Y(bmax), F.X(-3.2) - F.X(-xs), F.Y(-bmax) - F.Y(bmax));
        ctx.restore();
        P.arrow(ctx, F.X(-4.6), F.Y(bmax) - fs * 1.1, F.X(-3.4), F.Y(bmax) - fs * 1.1, { color: c.fg3, width: stage ? 2.2 : 1.6, head: stage ? 10 : 7 });
        mono(ctx, 'beam', F.X(-4.6), F.Y(bmax) - fs * 1.7, fs - 1, c.fg3);
        // axis
        P.hline(ctx, F, 0, { color: c.grid, width: 1 });
        // detector ring, drawn where it crosses this plane
        const thr = st.th * DEG, wr = st.w * DEG;
        ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 7 : 5; ctx.lineCap = 'butt';
        const R = (F.X(RD) - F.X(0));
        [1, -1].forEach(sg => { ctx.beginPath(); if (sg > 0) ctx.arc(F.X(0), F.Y(0), R, -(thr + wr / 2), -(thr - wr / 2)); else ctx.arc(F.X(0), F.Y(0), R, thr - wr / 2, thr + wr / 2); ctx.stroke(); });
        ctx.restore();
        mono(ctx, 'detector', F.X(0) + (R + fs * 1.2) * Math.cos(thr), F.Y(0) - (R + fs * 1.2) * Math.sin(thr) + fs * 0.35, fs - 1, c.gold, 'center');
        // target
        if (st.target === 'sphere') {
          P.dot(ctx, F.X(0), F.Y(0), { r: F.X(1) - F.X(0), color: c.potential, ring: c.potentialLine, ringWidth: 2 });
        } else {
          ctx.save(); ctx.strokeStyle = c.fg3; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(F.X(0), F.Y(0), (F.X(2 * st.d) - F.X(0)), 0, 2 * PI); ctx.stroke(); ctx.restore();
          P.dot(ctx, F.X(0), F.Y(0), { r: stage ? 9 : 7, color: c.coral, ring: c.bg, ringWidth: 2 });
          mono(ctx, '+', F.X(0), F.Y(0) + fs * 0.36, fs, c.bg, 'center');
        }
        // particles
        ctx.save(); F.clip(ctx);
        const keep = [];
        live.forEach(p => {
          const tau = (t - p.t0) * SPEED, now = pos(p, tau);
          if (!now) return;
          keep.push(p);
          const hitDet = inDet(p.th / DEG), col = hitDet ? c.gold : c.sky;
          if (st.trails) {
            ctx.strokeStyle = col; ctx.globalAlpha = hitDet ? 0.75 : 0.4; ctx.lineWidth = stage ? 2 : 1.4; ctx.beginPath();
            for (let k = 0; k <= 10; k++) { const q = pos(p, Math.max(0, tau - 0.9 + 0.09 * k)); if (!q) continue; k ? ctx.lineTo(F.X(q[0]), F.Y(q[1])) : ctx.moveTo(F.X(q[0]), F.Y(q[1])); }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          P.dot(ctx, F.X(now[0]), F.Y(now[1]), { r: stage ? 4.5 : 3.2, color: col, ring: false });
        });
        live = keep;
        ctx.restore();
        // ---- right: measured and predicted dσ/dΩ
        const rx = lw + Math.round(fs * 3.6), rw = w - rx - fs * 1.2, top = Math.round(fs * 2.6), ph = Math.round(hh * 0.5);
        const area = PI * bmax * bmax;
        const est = [], logY = st.target === 'coulomb';
        for (let i = 0; i < NB; i++) {
          if (!hist[i] || !sent) continue;
          const v = hist[i] / sent * area / ringOmega(5 * i, 5 * i + 5);
          est.push({ th: 5 * i + 2.5, v: v, n: hist[i] });
        }
        let yr;
        if (logY) {
          const fmin = Math.log10(formula(180)), fmax = Math.log10(formula(Math.max(4, 2 * Math.atan(st.d / bmax) / DEG)));
          yr = [Math.floor(fmin - 0.3), Math.ceil(fmax + 0.2)];
        } else yr = [0, 0.5];
        const G = P.frame(rx, top, rw, ph, [0, 180], yr);
        const yt = []; if (logY) for (let v = yr[0]; v <= yr[1]; v++) yt.push(v);
        P.grid(ctx, G, c, { font: fs, xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°', yticks: logY ? yt : [0, 0.1, 0.2, 0.3, 0.4, 0.5], fmtY: logY ? pow10 : (v => v.toFixed(1)), zero: !logY });
        lab(ctx, 'dσ/dΩ, in a² per steradian' + (logY ? ' (log scale)' : ''), G.x, G.y - fs * 0.9, fs + 1, c.fg2);
        mono(ctx, 'θ', G.x + G.w, G.y + G.h + fs * 2.4, fs, c.fg2, 'right');
        const yv = v => (logY ? Math.log10(v) : v);
        // beam-edge angle for the charge: smaller angles need impact parameters outside the beam
        if (st.target === 'coulomb') {
          const tm = 2 * Math.atan(st.d / bmax) / DEG;
          ctx.save(); ctx.fillStyle = c.fg3; ctx.globalAlpha = 0.12; ctx.fillRect(G.x, G.y, G.X(tm) - G.x, G.h); ctx.restore();
          if (G.X(tm) - G.x > fs * 1.5) mono(ctx, 'beam edge', G.X(tm) + 4, G.y + G.h - fs * 0.6, fs - 2, c.fg3);
        }
        P.fn(ctx, G, th => yv(formula(Math.max(th, 0.5))), { color: c.purple, width: stage ? 3 : 2.5, from: st.target === 'coulomb' ? 2 : 0, to: 180, n: 400 });
        P.vline(ctx, G, st.th, { color: c.gold, width: 1.5 });
        ctx.save(); G.clip(ctx);
        est.forEach(e => {
          const e1 = e.v * (1 + 1 / Math.sqrt(e.n)), e0 = e.v * (1 - 1 / Math.sqrt(e.n));
          ctx.strokeStyle = c.fg2; ctx.lineWidth = 1.2; ctx.beginPath();
          ctx.moveTo(G.X(e.th), G.Y(yv(e1))); ctx.lineTo(G.X(e.th), e0 > 0 ? G.Y(yv(e0)) : G.y + G.h); ctx.stroke();
          P.dot(ctx, G.X(e.th), G.Y(yv(e.v)), { r: stage ? 4.5 : 3.2, color: c.fg, ring: c.bg });
        });
        ctx.restore();
        // ---- right, below: the numbers that matter
        const dO = ringOmega(st.th - st.w / 2, st.th + st.w / 2), meas = sent ? det / sent * area / dO : NaN;
        const ty = G.y + G.h + fs * 4.6, lh = Math.round(fs * 1.75);
        lab(ctx, st.target === 'sphere' ? 'Formula: dσ/dΩ = a²/4 = 0.25 a²' : 'Formula: dσ/dΩ = (d/2)² / sin⁴(θ/2)', rx, ty, fs + 1, c.purple);
        mono(ctx, 'detector: ' + Math.round(det) + ' of ' + sent, rx, ty + lh, fs, c.fg2);
        mono(ctx, 'measured ' + (isFinite(meas) && det ? U.sig(meas, 3) : '—') + '  formula ' + U.sig(formula(st.th), 3), rx, ty + 2 * lh, fs, c.gold);
        const frac = sent ? hit / sent : NaN;
        mono(ctx, 'deflected: ' + (isFinite(frac) ? (100 * frac).toFixed(1) + '%' : '—') + ' of the beam', rx, ty + 3 * lh, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('n', String(sent)); ro.set('J', sent ? U.sig(sent / area, 3) + ' per a²' : '—'); ro.set('c', String(Math.round(det)));
        ro.set('dO', U.sig(dO, 3) + ' sr'); ro.set('m', det ? U.sig(meas, 3) + ' a²/sr' : '—'); ro.set('f', U.sig(formula(st.th), 3) + ' a²/sr');
        ro.set('fr', isFinite(frac) ? (100 * frac).toFixed(1) + '%' : '—'); ro.set('s', sent ? U.sig(frac * area, 3) + ' a²' : '—');
      }
      function step(dt) {
        t += dt; acc += dt * st.rate;
        if (live.length) live = live.filter(p => pos(p, (t - p.t0) * SPEED));
        while (acc >= 1) { emit(); acc -= 1; }
        if (pending.length) { const wait = []; pending.forEach(p => (p.tReg <= t ? register(p) : wait.push(p))); pending = wait; }
      }
      // open mid-run: a few seconds of beam already sent, so particles are in flight and the first counts are in
      if (cfg.warm !== false && !env.stage) for (let k = 0; k < 420; k++) step(1 / 60);
      env.loop(dt => {
        if (st.playing && dt > 0) step(dt);
        draw();
      });
      const api = {
        set(p) {
          if (p.target) { st.target = p.target === 'coulomb' ? 'coulomb' : 'sphere'; if (segT) segT.set(st.target, true); clear(); sync(); }
          if (p.theta !== undefined) { st.th = p.theta; if (sTh) sTh.set(p.theta, true); recount(); }
          if (p.width !== undefined) { st.w = p.width; if (sW) sW.set(p.width, true); recount(); }
          if (p.d !== undefined) { st.d = p.d; if (sD) sD.set(p.d, true); clear(); }
          if (p.rate !== undefined) { st.rate = p.rate; if (sR) sR.set(p.rate, true); }
          if (p.play !== undefined) { st.playing = !!p.play; if (bPlay) bPlay.setLabel(st.playing ? 'Pause' : 'Run'); }
          if (p.clear) clear();
        },
        frame() { }   // the env.loop callback draws every frame, on the page and on the stage
      };
      return api;
    }
  });

  // ======================================================================
  // q7Rayleigh: the plane wave e^{ikz} rebuilt from its partial waves,
  //   S_L = Σ_{l ≤ L} (2l+1) i^l j_l(kr) P_l(cos θ),
  // painted as Re[S_L e^{−iωt}] on a slice through the beam axis (coordinates kz and kx, so k drops out).
  // cfg: { L, view: 'sum'|'wave'|'error', animate }
  // set({ L, view, animate })
  // ======================================================================
  const RL = { NX: 280, NY: 150, Z: 16, LM: 20 };
  QM.sim('q7Rayleigh', {
    title: 'A plane wave from partial waves',
    tag: 'PARTIAL WAVES',
    mount(env, cfg) {
      const st = { L: cfg.L !== undefined ? cfg.L : 3, view: cfg.view || 'sum', anim: cfg.animate !== false, t: 0 };
      const X = QM.u7, nx = RL.NX, ny = RL.NY, Z = RL.Z, Zy = Z * ny / nx, n = nx * ny, LM = RL.LM;
      // partial sums for every L, the plane wave, and the radius of each pixel
      const sums = [], pw = { re: new Float32Array(n), im: new Float32Array(n) }, rr = new Float32Array(n);
      for (let L = 0; L <= LM; L++) sums.push({ re: new Float32Array(n), im: new Float32Array(n) });
      const jb = new Float64Array(LM + 2), pb = new Float64Array(LM + 2), ip = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let iy = 0; iy < ny; iy++) {
        const x = Zy - 2 * Zy * (iy + 0.5) / ny;
        for (let ix = 0; ix < nx; ix++) {
          const z = -Z + 2 * Z * (ix + 0.5) / nx, i = iy * nx + ix, r = Math.max(1e-9, Math.hypot(z, x));
          rr[i] = r; pw.re[i] = Math.cos(z); pw.im[i] = Math.sin(z);
          const j = X.sphj(LM, r, jb), p = X.legendreAll(LM, z / r, pb);
          let re = 0, im = 0;
          for (let l = 0; l <= LM; l++) { const w = (2 * l + 1) * j[l] * p[l], q = ip[l % 4]; re += w * q[0]; im += w * q[1]; sums[l].re[i] = re; sums[l].im[i] = im; }
        }
      }
      // error profile: the largest |S_L − e^{ikz}| in each ring of width 0.25 in kr
      const NR = Math.ceil(Math.hypot(Z, Zy) / 0.25) + 1;
      function profile(L) {
        const e = new Float64Array(NR), S = sums[L];
        for (let i = 0; i < n; i++) { const d = Math.hypot(S.re[i] - pw.re[i], S.im[i] - pw.im[i]), b = Math.floor(rr[i] / 0.25); if (d > e[b]) e[b] = d; }
        let agree = 0; for (let b = 0; b < NR; b++) { if (e[b] > 0.1) break; agree = (b + 1) * 0.25; }
        return { e: e, agree: Math.min(agree, Z) };
      }
      let prof = profile(st.L), profL = st.L;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      let off = null, offCtx = null, img = null;
      const ctl = env.controls;
      let sL = null, sv = null;
      if (!env.stage) {
        sL = UI.slider(ctl, { label: 'Highest partial wave kept, $l_{\\max}$', min: 0, max: LM, step: 1, value: st.L, fmt: v => String(v), onInput: v => { st.L = v; } });
        sv = UI.seg(ctl, { label: 'Show', options: [['sum', 'Partial sum'], ['wave', 'Plane wave'], ['error', 'Difference']], value: st.view, onChange: v => { st.view = v; } });
        UI.toggle(ctl, { label: 'Animate (attach $e^{-i\\omega t}$)', value: st.anim, onChange: v => { st.anim = v; } });
        UI.msg(ctl, 'A slice through the beam axis, about five wavelengths wide, in the coordinates $kz$ (across) and $kx$ (up), so the picture is the same at every energy. **Partial sum** paints the real part of $\\sum_{l \\le l_{\\max}}(2l+1)\\,i^l j_l(kr)P_l(\\cos\\theta)$: purple positive, teal negative. **Difference** shows how far the sum is from $e^{ikz}$. The gold circle has radius $kr = l_{\\max} + 1$. Below: the largest difference at each distance $kr$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'L', label: '$l_{\\max}$' }, { key: 'a', label: '10% match to $kr$' }, { key: 'g', label: '$l_{\\max} + 1$' }, { key: 'ring', label: 'area of the rings' }]);
      const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      function paint(c, wt) {
        if (!off) { off = document.createElement('canvas'); off.width = nx; off.height = ny; offCtx = off.getContext('2d'); img = offCtx.createImageData(nx, ny); }
        const d = img.data, bg = hex(c.bg), pos = hex(c.purple), neg = hex(c.teal), gold = hex(c.gold), cw = Math.cos(wt), sw = Math.sin(wt);
        const S = st.view === 'wave' ? pw : sums[st.L];
        for (let i = 0; i < n; i++) {
          const o = 4 * i;
          let t, col;
          if (st.view === 'error') {
            const e = Math.hypot(sums[st.L].re[i] - pw.re[i], sums[st.L].im[i] - pw.im[i]);
            t = Math.min(1, e / 1.5); col = gold;
          } else {
            const v = S.re[i] * cw + S.im[i] * sw;
            t = Math.min(1, Math.pow(Math.abs(v), 0.75)); col = v >= 0 ? pos : neg;
          }
          d[o] = bg[0] + t * (col[0] - bg[0]); d[o + 1] = bg[1] + t * (col[1] - bg[1]); d[o + 2] = bg[2] + t * (col[2] - bg[2]); d[o + 3] = 255;
        }
        offCtx.putImageData(img, 0, 0);
      }
      function draw() {
        const c = env.colors(), stage = env.stage, fs = stage ? 18 : 12;
        if (profL !== st.L) { prof = profile(st.L); profL = st.L; }
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const pad = Math.round(fs * 1.4), fieldH = Math.round(hh * 0.66), fieldW = Math.min(w - 2 * pad, fieldH * nx / ny);
        const fx = (w - fieldW) / 2, fy = pad + fs * 1.2, fhh = fieldW * ny / nx;
        paint(c, st.anim ? 2 * st.t : 0);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, fx, fy, fieldW, fhh); ctx.restore();
        ctx.save(); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.strokeRect(fx, fy, fieldW, fhh); ctx.restore();
        const pxPerK = fieldW / (2 * Z), ox = fx + fieldW / 2, oy = fy + fhh / 2;
        ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fieldW, fhh); ctx.clip();
        if (st.view !== 'wave') { ctx.strokeStyle = c.gold; ctx.lineWidth = stage ? 2.5 : 2; ctx.beginPath(); ctx.arc(ox, oy, (st.L + 1) * pxPerK, 0, 2 * PI); ctx.stroke(); }
        ctx.restore();
        P.dot(ctx, ox, oy, { r: stage ? 4 : 3, color: c.fg, ring: false });
        const title = st.view === 'wave' ? 'The plane wave' : st.view === 'error' ? 'Difference from the plane wave, l = 0 to ' + st.L : 'Partial sum, l = 0 to ' + st.L;
        lab(ctx, title, fx, fy - fs * 0.5, fs + 1, c.fg2);
        mono(ctx, 'kz →', fx + fieldW, fy + fhh + fs * 1.3, fs - 1, c.fg3, 'right');
        // error profile
        const G = P.frame(fx, fy + fhh + fs * 3.2, fieldW, hh - (fy + fhh + fs * 3.2) - fs * 2.2, [0, Math.hypot(Z, Zy)], [0, 2.2]);
        P.grid(ctx, G, c, { font: fs - 1, yticks: [0, 1, 2], nx: 6 });
        const xs = [], ys = [];
        for (let b = 0; b < NR; b++) { xs.push((b + 0.5) * 0.25); ys.push(prof.e[b]); }
        P.hline(ctx, G, 0.1, { color: c.gold, width: 1.2 });
        P.path(ctx, G, xs, ys, { color: c.purple, width: stage ? 2.5 : 2 });
        P.vline(ctx, G, st.L + 1, { color: c.gold, width: 1.5 });
        lab(ctx, 'largest difference at each distance kr', G.x, G.y - fs * 0.4, fs, c.fg2);
        mono(ctx, 'kr', G.x + G.w, G.y + G.h + fs * 1.9, fs - 1, c.fg2, 'right');
        P.stamp(ctx, w, hh, c, { size: stage ? 15 : 11 });
        ro.set('L', String(st.L)); ro.set('a', prof.agree >= Z ? '≥ ' + Z : U.fmt(prof.agree, 2)); ro.set('g', String(st.L + 1));
        ro.set('ring', U.sig(PI * (st.L + 1) * (st.L + 1), 3) + ' / k²');
      }
      env.loop(dt => { if (st.anim && dt > 0) st.t += dt; draw(); });
      return {
        set(p) {
          if (p.L !== undefined) { st.L = Math.max(0, Math.min(LM, Math.round(p.L))); if (sL) sL.set(st.L, true); }
          if (p.view) { st.view = p.view; if (sv) sv.set(p.view, true); }
          if (p.animate !== undefined) st.anim = !!p.animate;
        },
        frame() { }
      };
    }
  });
})();
