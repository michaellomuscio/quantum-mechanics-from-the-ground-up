/* Part I, unit M4 (differential equations) simulations.
   m4Slope   slope field of a first-order equation y' = f(x, y), with solution curves through chosen starting points
   m4Second  y'' + p y' + q y = 0: the roots of r^2 + pr + q = 0 and the solution with a chosen value and slope ('osc' mode: y'' = -k^2 y)
   m4Eigen   y'' = -λ y on [0, L]: a trial solution leaves one end; it fits the other end only at the eigenvalues
   m4Waves   separated solutions of the wave and heat equations on [0, L], and their sums
   m4Series  power-series solutions from a recursion: partial sums for y'' = -y, termination for y'' - 2xy' + λy = 0
   On the lecture stage each sim follows cfg.script = [{ at: cue, dur: seconds, key: value, ... }]: entries apply in
   order once their cue has begun, numbers tween from the previous value, and everything is a pure function of s. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const def = (v, d) => (v === undefined ? d : v);
  const minus = s => String(s).replace(/-/g, '−');
  const trim = v => minus(String(Math.round(v * 100) / 100 + 0));
  const fx = (v, d) => minus((Math.abs(v) < 0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? 0 : v).toFixed(d === undefined ? 2 : d));

  // Stage canvases are measured with getBoundingClientRect, which includes the player's CSS scale.
  // Re-fit them to their layout size so drawing coordinates stay in stage pixels at any player width.
  function stageFit(cv, env) {
    if (!env.stage || !cv.box) return;
    const W = cv.box.offsetWidth, H = cv.box.offsetHeight;
    if (!W || !H) return;
    const pr = Math.min(3, (env.pixelRatio ? env.pixelRatio() : 1) || 1);
    if (cv.w !== W || cv.h !== H || cv.dpr !== pr || cv.canvas.width !== Math.round(W * pr)) {
      cv.w = W; cv.h = H; cv.dpr = pr;
      cv.canvas.width = Math.round(W * pr); cv.canvas.height = Math.round(H * pr);
      cv.canvas.style.width = W + 'px'; cv.canvas.style.height = H + 'px';
    }
  }

  // The state a stage script describes at scene state s. Returns the merged values plus, for each key,
  // the scene time at which it was last set (t0) so callers can animate reveals.
  function scripted(base, script, s) {
    const st = Object.assign({}, base), t0 = {};
    (script || []).forEach(e => {
      if (e.at > s.cue) return;
      const start = s.cues[e.at] === undefined ? 0 : s.cues[e.at];
      const u = U.easeInOut((s.T - start) / (e.dur || 0.9));
      Object.keys(e).forEach(k => {
        if (k === 'at' || k === 'dur') return;
        const v = e[k];
        if (typeof v === 'number' && typeof st[k] === 'number') st[k] = st[k] + (v - st[k]) * u;
        else st[k] = v;
        t0[k] = start;
      });
    });
    st._t0 = t0;
    return st;
  }
  // First scene time at which each listed item (compared by value) appeared in the script, for staggered reveals.
  function firstSeen(script, s, key) {
    const out = {};
    (script || []).forEach(e => {
      if (e.at > s.cue || !Array.isArray(e[key])) return;
      const start = s.cues[e.at] === undefined ? 0 : s.cues[e.at];
      e[key].forEach(it => { const id = JSON.stringify(it); if (!(id in out)) out[id] = start; });
    });
    return out;
  }
  const niceTicks = r => { const out = []; for (let v = Math.ceil(r[0]); v <= Math.floor(r[1]); v++) out.push(v); return out; };

  // ======================================================================
  // m4Slope — slope field of y' = f(x, y) and the solution curves through chosen points
  // cfg: { eq: 'ky'|'gauss'|'linear', eqs: [offered], k, x0, y0, xr, yr, family, field, script }
  // stage script keys: k, eq, fieldA (0..1), curves: [[x0, y0], ...], probes: [[x, y], ...], start: [x0, y0] | null
  // set({ eq, k, x0, y0, family, field })
  // ======================================================================
  const SLOPE = {
    ky: { label: 'y′ = ky', f: (x, y, k) => k * y, sol: (x, x0, y0, k) => y0 * Math.exp(k * (x - x0)) },
    gauss: { label: 'y′ = −2xy', f: (x, y) => -2 * x * y, sol: (x, x0, y0) => y0 * Math.exp(x0 * x0 - x * x) },
    linear: { label: 'y′ = x − y', f: (x, y) => x - y, sol: (x, x0, y0) => x - 1 + (y0 - x0 + 1) * Math.exp(x0 - x) }
  };
  QM.sim('m4Slope', {
    title: 'Slope fields and solution curves',
    tag: 'FIRST-ORDER EQUATIONS',
    mount(env, cfg) {
      const eqs = cfg.eqs || ['ky', 'gauss', 'linear'];
      const xr = cfg.xr || [-3, 3], yr = cfg.yr || [-3, 3];
      const st = { eq: cfg.eq || eqs[0], k: def(cfg.k, 0.5), x0: def(cfg.x0, 0), y0: def(cfg.y0, 1), family: !!cfg.family, field: cfg.field !== false };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1.1 });
      let lastF = null, drag = false;
      const ctl = env.controls, sl = {};
      if (!env.stage) {
        if (eqs.length > 1) UI.seg(ctl, { label: 'Equation', options: eqs.map(e => [e, SLOPE[e].label]), value: st.eq, onChange: v => { st.eq = v; sync(); } });
        sl.k = UI.slider(ctl, { label: 'Rate $k$', min: -1.5, max: 1.5, step: 0.05, value: st.k, fmt: v => fx(v), onInput: v => { st.k = v; } });
        sl.x0 = UI.slider(ctl, { label: 'Start $x_0$', min: xr[0], max: xr[1], step: 0.1, value: st.x0, fmt: v => fx(v, 1), onInput: v => { st.x0 = v; } });
        sl.y0 = UI.slider(ctl, { label: 'Start $y_0$', min: yr[0], max: yr[1], step: 0.1, value: st.y0, fmt: v => fx(v, 1), onInput: v => { st.y0 = v; } });
        UI.toggle(ctl, { label: 'Show a family of solutions', value: st.family, onChange: v => { st.family = v; } });
        UI.toggle(ctl, { label: 'Show the slope field', value: st.field, onChange: v => { st.field = v; } });
        UI.msg(ctl, 'Click or drag on the plot to move the starting point. The gold curve is the solution through it.');
      }
      function sync() { if (sl.k) sl.k.el.hidden = st.eq !== 'ky'; }
      sync();
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'start', label: 'start $(x_0, y_0)$' }, { key: 'slope', label: 'slope at start' },
        { key: 'y1', label: '$y$ at $x = 1$' }, { key: 'y2', label: '$y$ at $x = 2$' }, { key: 'half', label: 'halving distance' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'slope field', color: QM.col('fg3') }, { label: 'solution through the start', color: QM.col('gold') }, { label: 'other solutions', color: QM.col('sky') }]);

      const toData = e => {
        if (!lastF) return null;
        const r = cv.canvas.getBoundingClientRect(), sx = cv.w / (r.width || cv.w), sy = cv.h / (r.height || cv.h);
        const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sy;
        return [U.clamp(Math.round(lastF.iX(px) * 10) / 10, xr[0], xr[1]), U.clamp(Math.round(lastF.iY(py) * 10) / 10, yr[0], yr[1])];
      };
      const move = e => { const d = toData(e); if (!d) return; st.x0 = d[0]; st.y0 = d[1]; if (sl.x0) { sl.x0.set(st.x0, true); sl.y0.set(st.y0, true); } };
      if (!env.stage) {
        cv.canvas.addEventListener('pointerdown', e => { drag = true; cv.canvas.setPointerCapture(e.pointerId); move(e); e.preventDefault(); });
        cv.canvas.addEventListener('pointermove', e => { if (drag) move(e); });
        cv.canvas.addEventListener('pointerup', () => { drag = false; });
        cv.canvas.style.cursor = 'crosshair';
      }

      function curve(ctx, F, E, S, x0, y0, prog, o) {
        const n = 240, xs = [], ys = [];
        const a = x0 - (x0 - xr[0]) * prog, b = x0 + (xr[1] - x0) * prog;
        for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; xs.push(x); ys.push(E.sol(x, x0, y0, S.k)); }
        P.path(ctx, F, xs, ys, o);
      }
      function draw(S, s) {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const padL = env.stage ? 54 : 34, padR = env.stage ? 18 : 14, padT = env.stage ? 46 : 30, padB = env.stage ? 40 : 40;
        const F = P.frame(padL, padT, w - padL - padR, h - padT - padB, xr, yr);
        lastF = F;
        P.grid(ctx, F, c, { font: fs, xticks: niceTicks(xr), yticks: niceTicks(yr) });
        P.vline(ctx, F, 0, { color: c.axis, width: 1 });
        const E = SLOPE[S.eq] || SLOPE.ky;
        // slope field
        if (S.fieldA > 0) {
          const nx = env.stage ? 25 : 21, ny = Math.max(9, Math.round(nx * F.h / F.w));
          const len = Math.min(F.w / nx, F.h / ny) * 0.64;
          const sx = F.w / (xr[1] - xr[0]), sy = F.h / (yr[1] - yr[0]);
          ctx.save(); ctx.globalAlpha = S.fieldA * 0.8; ctx.strokeStyle = c.fg3; ctx.lineWidth = env.stage ? 2 : 1.4; ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const x = xr[0] + (i + 0.5) * (xr[1] - xr[0]) / nx, y = yr[0] + (j + 0.5) * (yr[1] - yr[0]) / ny;
            const m = E.f(x, y, S.k);
            let dx = sx, dy = -m * sy; const L = Math.hypot(dx, dy) || 1; dx *= len / (2 * L); dy *= len / (2 * L);
            const px = F.X(x), py = F.Y(y);
            ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy);
          }
          ctx.stroke(); ctx.restore();
        }
        const lw = env.stage ? 3 : 2.5;
        // a family of solutions through (0, c)
        if (S.family) {
          const cs = S.eq === 'linear' ? [-3, -2, -1, 0, 1, 2, 3, 4, 5] : [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5];
          cs.forEach(c0 => curve(ctx, F, E, S, 0, c0, 1, { color: c.sky, width: env.stage ? 2 : 1.5, alpha: 0.6 }));
        }
        // probes: the slope the equation assigns at a few points
        const probeT = s ? firstSeen(cfg.script, s, 'probes') : {};
        (S.probes || []).forEach(p => {
          const a = (s ? U.ease((s.T - probeT[JSON.stringify(p)]) / 0.5) : 1) * def(S.probeA, 1);
          if (a <= 0.003) return;
          const m = E.f(p[0], p[1], S.k), sx = F.w / (xr[1] - xr[0]), sy = F.h / (yr[1] - yr[0]);
          let dx = sx, dy = -m * sy; const L = Math.hypot(dx, dy); dx *= 34 / L; dy *= 34 / L;
          const px = F.X(p[0]), py = F.Y(p[1]);
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c.coral; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy); ctx.stroke(); ctx.restore();
          P.dot(ctx, px, py, { r: env.stage ? 6 : 4.5, color: c.coral, ring: c.bg, ringWidth: 2, alpha: a });
          const txt = 'height ' + trim(p[1]) + ', slope ' + trim(m);
          ctx.save(); ctx.font = P.fonts.mono(fs - 2); const tw = ctx.measureText(txt).width; ctx.restore();
          const right = px + 18 + tw < w - 8;
          P.text(ctx, txt, right ? px + 18 : px - 18, py + (m > 0 ? 26 : -18), { font: P.fonts.mono(fs - 2), color: c.coral, alpha: a, align: right ? 'left' : 'right' });
        });
        // scripted curves (stage) or the curve through the start point (page)
        const curveT = s ? firstSeen(cfg.script, s, 'curves') : {};
        const list = S.curves || [];
        list.forEach((p, i) => {
          const t0 = curveT[JSON.stringify(p)];
          const prog = s && t0 !== undefined ? U.easeInOut((s.T - t0) / 1.6) : 1;
          curve(ctx, F, E, S, p[0], p[1], prog, { color: i === 0 ? c.gold : c.sky, width: i === 0 ? lw + 0.5 : lw - 0.5 });
          P.dot(ctx, F.X(p[0]), F.Y(p[1]), { r: env.stage ? 7 : 5, color: i === 0 ? c.gold : c.sky, ring: c.bg, ringWidth: 2, alpha: Math.min(1, prog * 3) });
        });
        if (S.start) {
          const [x0, y0] = S.start;
          curve(ctx, F, E, S, x0, y0, 1, { color: c.gold, width: lw + 0.5 });
          P.dot(ctx, F.X(x0), F.Y(y0), { r: env.stage ? 7 : 5.5, color: c.gold, ring: c.bg, ringWidth: 2 });
          P.text(ctx, '(' + trim(x0) + ', ' + trim(y0) + ')', F.X(x0) + 10, F.Y(y0) - 12, { font: P.fonts.mono(fs - 1), color: c.gold });
        }
        // the equation, top left
        const eqTxt = S.eq === 'ky' ? 'y′ = ky,  k = ' + fx(S.k) : E.label;
        P.text(ctx, eqTxt, F.x, padT - (env.stage ? 16 : 11), { font: P.fonts.label(fs + 3), color: c.fg });
        P.text(ctx, 'x', F.x + F.w - 6, F.Y(0) - 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, 'y', F.X(0) + 8, F.y + fs, { font: P.fonts.mono(fs), color: c.fg2 });
        if (S.regime && S.eq === 'ky') {
          const kk = S.k, txt = kk > 0.02 ? 'k > 0: growth' : kk < -0.02 ? 'k < 0: decay' : 'k = 0: constant';
          P.text(ctx, txt, F.x + F.w, padT - (env.stage ? 16 : 11), { font: P.fonts.label(fs + 3), color: kk > 0.02 ? c.purple : kk < -0.02 ? c.teal : c.fg2, align: 'right' });
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        // readouts
        const x0 = S.start ? S.start[0] : 0, y0 = S.start ? S.start[1] : 0;
        ro.set('start', '(' + fx(x0, 1) + ', ' + fx(y0, 1) + ')');
        ro.set('slope', fx(E.f(x0, y0, S.k), 3));
        ro.set('y1', fx(E.sol(1, x0, y0, S.k), 3));
        ro.set('y2', fx(E.sol(2, x0, y0, S.k), 3));
        ro.set('half', S.eq === 'ky' && S.k < -1e-9 ? fx(Math.LN2 / -S.k, 3) : '—');
      }
      const pageState = () => ({ eq: st.eq, k: st.k, fieldA: st.field ? 1 : 0, family: st.family, start: [st.x0, st.y0], curves: [], probes: [] });
      const base = { eq: st.eq, k: st.k, fieldA: st.field ? 1 : 0, probeA: 1, regime: !!cfg.regime, family: st.family, start: cfg.start || null, curves: cfg.curves || [], probes: [] };
      env.loop(() => { if (!env.stage) draw(pageState(), null); });
      return {
        frame(s) { if (env.stage) draw(scripted(base, cfg.script, s), s); },
        set(p) {
          ['eq', 'k', 'x0', 'y0', 'family', 'field'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; });
          sync();
        }
      };
    }
  });

  // ======================================================================
  // m4Second — y'' + p y' + q y = 0 with y(0) = y0 and y'(0) = v0
  // cfg: { mode: 'osc'|'general', k, p, q, y0, v0, parts, envelope, roots, wavelength, xmax, ymax, rootRange: { re, im }, script }
  //   'osc' is y'' = -k^2 y (p = 0, q = k^2) with its sine and cosine parts; 'general' adds the roots of r^2 + pr + q = 0
  // stage script keys: k, p, q, y0, v0 (tweened), parts, envelope, wavelength
  // set({ k, p, q, y0, v0, parts, envelope, wavelength })
  // ======================================================================
  function solve2(p, q, y0, v0) {
    const D = p * p - 4 * q, eps = 1e-6 * Math.max(1, p * p, Math.abs(q));
    if (D < -eps) {
      const a = -p / 2, b = Math.sqrt(-D) / 2, cosC = y0, sinC = (v0 - a * y0) / b;
      return { kind: 'complex', D: D, a: a, b: b, cosC: cosC, sinC: sinC, R: Math.hypot(cosC, sinC), f: x => Math.exp(a * x) * (cosC * Math.cos(b * x) + sinC * Math.sin(b * x)) };
    }
    if (D > eps) {
      const s = Math.sqrt(D), r1 = (-p + s) / 2, r2 = (-p - s) / 2, c1 = (v0 - r2 * y0) / (r1 - r2), c2 = y0 - c1;
      return { kind: 'real', D: D, r1: r1, r2: r2, c1: c1, c2: c2, f: x => c1 * Math.exp(r1 * x) + c2 * Math.exp(r2 * x) };
    }
    const r = -p / 2, C = y0, E = v0 - r * y0;
    return { kind: 'double', D: 0, r: r, C: C, E: E, f: x => (C + E * x) * Math.exp(r * x) };
  }
  function behavior2(so) {
    if (so.kind === 'complex') return Math.abs(so.a) < 1e-3 ? 'steady oscillation' : so.a < 0 ? 'decaying oscillation' : 'growing oscillation';
    if (so.kind === 'double') return so.r < -1e-3 ? 'decays, no oscillation' : so.r > 1e-3 ? 'grows without bound' : (Math.abs(so.E) < 1e-9 ? 'constant' : 'grows along a line');
    const scale = Math.abs(so.c1) + Math.abs(so.c2) + 1e-12;
    if (so.r1 > 1e-3 && Math.abs(so.c1) > 1e-6 * scale) return 'grows without bound';
    if (Math.abs(so.r1) <= 1e-3 && Math.abs(so.c1) > 1e-6 * scale) return 'levels off';
    return so.r2 < 0 || Math.abs(so.c2) < 1e-9 ? 'decays, no oscillation' : 'grows without bound';
  }
  QM.sim('m4Second', {
    title: 'Second-order equations',
    tag: 'CONSTANT COEFFICIENTS',
    mount(env, cfg) {
      const osc = (cfg.mode || 'general') === 'osc';
      const st = { k: def(cfg.k, 2), p: def(cfg.p, 1), q: def(cfg.q, 4), y0: def(cfg.y0, 1), v0: def(cfg.v0, 0), parts: !!cfg.parts, envelope: cfg.envelope !== false, wavelength: !!cfg.wavelength };
      const showRoots = cfg.roots === undefined ? !osc : !!cfg.roots;
      const xmax = cfg.xmax || 10, ymax = cfg.ymax || 2.5;
      const rr = cfg.rootRange || { re: [-6, 2], im: [-4, 4] };
      const cv = env.canvas({ aspect: cfg.aspect || (showRoots ? 16 / 8 : 16 / 9), narrowAspect: 1.2 });
      const ctl = env.controls;
      if (!env.stage) {
        if (osc) UI.slider(ctl, { label: 'Constant $k$', min: 0.2, max: 4, step: 0.05, value: st.k, fmt: v => fx(v), onInput: v => { st.k = v; } });
        else {
          UI.slider(ctl, { label: 'Coefficient $p$', min: -2, max: 10, step: 0.1, value: st.p, fmt: v => fx(v, 1), onInput: v => { st.p = v; } });
          UI.slider(ctl, { label: 'Coefficient $q$', min: -6, max: 30, step: 0.25, value: st.q, fmt: v => fx(v), onInput: v => { st.q = v; } });
        }
        UI.slider(ctl, { label: 'Starting value $y(0)$', min: -2, max: 2, step: 0.1, value: st.y0, fmt: v => fx(v, 1), onInput: v => { st.y0 = v; } });
        UI.slider(ctl, { label: 'Starting slope $y\'(0)$', min: -6, max: 6, step: 0.1, value: st.v0, fmt: v => fx(v, 1), onInput: v => { st.v0 = v; } });
        if (osc) {
          UI.toggle(ctl, { label: 'Show the sine and cosine parts', value: st.parts, onChange: v => { st.parts = v; } });
          UI.toggle(ctl, { label: 'Mark one wavelength', value: st.wavelength, onChange: v => { st.wavelength = v; } });
        } else UI.toggle(ctl, { label: 'Show the envelope', value: st.envelope, onChange: v => { st.envelope = v; } });
        UI.msg(ctl, osc ? 'The purple curve solves $y\'\' = -k^2y$ with the starting value and slope you choose.' : 'The left panel shows the roots of $r^2 + pr + q = 0$; the right panel shows the solution with your starting value and slope.');
      }
      const ro = UI.readouts(env.readoutsEl, osc
        ? [{ key: 'A', label: '$A$ (sine part)' }, { key: 'B', label: '$B$ (cosine part)' }, { key: 'amp', label: 'amplitude' }, { key: 'wl', label: 'wavelength $2\\pi/k$' }]
        : [{ key: 'disc', label: '$p^2 - 4q$' }, { key: 'roots', label: 'roots $r$' }, { key: 'ratio', label: 'peak ratio' }]);
      if (!env.stage) UI.legend(env.legendEl, osc
        ? [{ label: 'solution $y(x)$', color: QM.col('purple') }, { label: '$A\\sin kx$', color: QM.col('teal') }, { label: '$B\\cos kx$', color: QM.col('sky') }]
        : [{ label: 'characteristic roots and solution', color: QM.col('purple') }, { label: 'starting point', color: QM.col('gold') }, { label: 'envelope', color: QM.col('fg3') }]);

      function rootLabel(re, im) { const b = trim(Math.abs(im)) + 'i'; return Math.abs(re) < 0.005 ? (im < 0 ? '−' : '') + b : trim(re) + (im >= 0 ? ' + ' : ' − ') + b; }
      function draw(S, s) {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const p = osc ? 0 : S.p, q = osc ? S.k * S.k : S.q;
        const so = solve2(p, q, S.y0, S.v0);
        const padT = env.stage ? 52 : 34, padB = env.stage ? 44 : 40;
        let x0 = env.stage ? 56 : 36;
        // roots panel
        if (showRoots) {
          const side = Math.min(h - padT - padB, w * 0.36);
          const G = P.frame(x0, padT, side, side, rr.re, rr.im);
          ctx.save();
          ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
          for (let v = Math.ceil(rr.re[0]); v <= rr.re[1]; v++) { ctx.beginPath(); ctx.moveTo(G.X(v) + 0.5, G.y); ctx.lineTo(G.X(v) + 0.5, G.y + G.h); ctx.stroke(); }
          for (let v = Math.ceil(rr.im[0]); v <= rr.im[1]; v++) { ctx.beginPath(); ctx.moveTo(G.x, G.Y(v) + 0.5); ctx.lineTo(G.x + G.w, G.Y(v) + 0.5); ctx.stroke(); }
          ctx.strokeStyle = c.axis; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(G.x, G.Y(0)); ctx.lineTo(G.x + G.w, G.Y(0)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(G.X(0), G.y); ctx.lineTo(G.X(0), G.y + G.h); ctx.stroke();
          ctx.restore();
          for (let v = Math.ceil(rr.re[0]); v <= rr.re[1]; v += 2) if (v !== 0) P.text(ctx, minus(v), G.X(v), G.y + G.h + fs + 4, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'center' });
          for (let v = Math.ceil(rr.im[0]); v <= rr.im[1]; v += 2) if (v !== 0) P.text(ctx, minus(v) + 'i', G.X(0) - 6, G.Y(v) + 4, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'right' });
          P.text(ctx, 'real', G.x + G.w - 4, G.Y(0) - 8, { font: P.fonts.mono(fs - 2), color: c.fg2, align: 'right' });
          P.text(ctx, 'imaginary', G.X(0) + 6, G.y + fs, { font: P.fonts.mono(fs - 2), color: c.fg2 });
          P.text(ctx, 'roots of r² + pr + q = 0', G.x, padT - (env.stage ? 16 : 11), { font: P.fonts.label(fs + 2), color: c.fg });
          const pts = so.kind === 'complex' ? [[so.a, so.b], [so.a, -so.b]] : so.kind === 'real' ? [[so.r1, 0], [so.r2, 0]] : [[so.r, 0]];
          pts.forEach((pt, i) => {
            const px = U.clamp(G.X(pt[0]), G.x, G.x + G.w), py = U.clamp(G.Y(pt[1]), G.y, G.y + G.h);
            P.dot(ctx, px, py, { r: env.stage ? 9 : 6.5, color: c.purple, ring: c.bg, ringWidth: 2 });
            const lab = so.kind === 'complex' ? rootLabel(pt[0], pt[1]) : so.kind === 'real' ? trim(pt[0]) : trim(pt[0]) + ' (double)';
            const below = so.kind === 'real' ? i === 1 : pt[1] < 0;
            const right = px < G.x + G.w * 0.62;
            P.text(ctx, lab, px + (right ? 12 : -12), py + (below ? fs + 10 : -12), { font: P.fonts.mono(fs - 1), color: c.purple, align: right ? 'left' : 'right' });
          });
          x0 += side + (env.stage ? 70 : 46);
        }
        // solution panel
        const F = P.frame(x0, padT, w - x0 - (env.stage ? 18 : 14), h - padT - padB, [0, xmax], [-ymax, ymax]);
        const yt = []; for (let v = -Math.floor(ymax); v <= ymax; v++) yt.push(v);
        const xt = []; for (let v = 0; v <= xmax + 1e-9; v += xmax > 12 ? 4 : 2) xt.push(v);
        P.grid(ctx, F, c, { font: fs, yticks: yt, xticks: xt });
        const lw = env.stage ? 3.2 : 2.5;
        const prog = s ? U.easeInOut(s.T / 1.6) : 1;
        if (osc && S.parts) {
          P.fn(ctx, F, x => so.sinC * Math.sin(S.k * x), { color: c.teal, width: env.stage ? 2.2 : 1.8, alpha: 0.85, upto: prog });
          P.fn(ctx, F, x => so.cosC * Math.cos(S.k * x), { color: c.sky, width: env.stage ? 2.2 : 1.8, alpha: 0.85, upto: prog });
        }
        if (!osc && S.envelope && so.kind === 'complex' && Math.abs(so.a) > 1e-4) {
          const ea = Math.min(1, Math.abs(so.a) * 4);
          P.fn(ctx, F, x => so.R * Math.exp(so.a * x), { color: c.fg3, width: 1.5, upto: prog, alpha: ea });
          P.fn(ctx, F, x => -so.R * Math.exp(so.a * x), { color: c.fg3, width: 1.5, upto: prog, alpha: ea });
        }
        P.fn(ctx, F, so.f, { color: c.purple, width: lw, upto: prog, n: 700 });
        P.dot(ctx, F.X(0), F.Y(U.clamp(S.y0, -ymax, ymax)), { r: env.stage ? 7 : 5, color: c.gold, ring: c.bg, ringWidth: 2 });
        if (osc && S.wavelength) {
          const L = 2 * PI / S.k;
          if (L <= xmax) {
            const yb = F.Y(ymax * 0.86), xa = F.X(0), xb = F.X(L);
            ctx.save(); ctx.strokeStyle = c.gold; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(xa, yb); ctx.lineTo(xb, yb); ctx.moveTo(xa, yb - 8); ctx.lineTo(xa, yb + 8); ctx.moveTo(xb, yb - 8); ctx.lineTo(xb, yb + 8); ctx.stroke(); ctx.restore();
            P.text(ctx, '2π/k = ' + fx(L), (xa + xb) / 2, yb - 12, { font: P.fonts.mono(fs - 1), color: c.gold, align: 'center' });
          }
        }
        const eqTxt = osc ? 'y″ = −k²y,   k = ' + fx(S.k) : 'y″ + p y′ + q y = 0,   p = ' + fx(S.p) + ',  q = ' + fx(S.q);
        P.text(ctx, eqTxt, F.x, padT - (env.stage ? 16 : 11), { font: P.fonts.label(fs + 2), color: c.fg });
        P.text(ctx, 'x', F.x + F.w - 4, F.Y(0) - 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        if (!osc) P.text(ctx, behavior2(so), F.x + F.w, padT - (env.stage ? 16 : 11), { font: P.fonts.label(fs + 1), color: c.fg2, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        if (osc) {
          ro.set('A', fx(so.sinC, 3)); ro.set('B', fx(so.cosC, 3)); ro.set('amp', fx(so.R, 3)); ro.set('wl', fx(2 * PI / S.k, 3));
        } else {
          ro.set('disc', fx(so.kind === 'double' ? 0 : so.D, 2));
          ro.set('roots', so.kind === 'complex' ? trim(so.a) + ' ± ' + trim(so.b) + 'i' : so.kind === 'real' ? trim(so.r1) + ', ' + trim(so.r2) : trim(so.r) + ' twice');
          ro.set('ratio', so.kind === 'complex' ? fx(Math.exp(2 * PI * so.a / so.b), 3) : '—');
        }
      }
      const base = { k: st.k, p: st.p, q: st.q, y0: st.y0, v0: st.v0, parts: st.parts, envelope: st.envelope, wavelength: st.wavelength };
      env.loop(() => { if (!env.stage) draw(st, null); });
      return {
        frame(s) { if (env.stage) draw(scripted(base, cfg.script, s), s); },
        set(p) { ['k', 'p', 'q', 'y0', 'v0', 'parts', 'envelope', 'wavelength'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); }
      };
    }
  });

  // ======================================================================
  // m4Eigen — y'' = -λ y on [0, L]. The trial solution leaves the left end obeying the left condition
  // (value 0 with slope 1, or value 1 with slope 0); it is an eigenfunction when it also meets the right condition.
  // cfg: { bc: 'DD'|'ND'|'DN'|'NN', bcs: [offered], L, lam, lamRange: [lo, hi], miss (bool), piL (label the right end π), script }
  // stage script keys: lam, L (tweened), bc, missA (0..1)
  // set({ bc, L, lam, miss })
  // ======================================================================
  const BCS = {
    DD: { label: 'y(0) = 0, y(L) = 0', left: 'D', right: 'D', ev: (n, L) => Math.pow(n * PI / L, 2) },
    ND: { label: 'y′(0) = 0, y(L) = 0', left: 'N', right: 'D', ev: (n, L) => Math.pow((n - 0.5) * PI / L, 2) },
    DN: { label: 'y(0) = 0, y′(L) = 0', left: 'D', right: 'N', ev: (n, L) => Math.pow((n - 0.5) * PI / L, 2) },
    NN: { label: 'y′(0) = 0, y′(L) = 0', left: 'N', right: 'N', ev: (n, L) => Math.pow((n - 1) * PI / L, 2) }
  };
  function trialFn(lam, left) {
    if (lam > 1e-12) { const k = Math.sqrt(lam); return left === 'D' ? { y: x => Math.sin(k * x) / k, d: x => Math.cos(k * x) } : { y: x => Math.cos(k * x), d: x => -k * Math.sin(k * x) }; }
    if (lam < -1e-12) { const q = Math.sqrt(-lam); return left === 'D' ? { y: x => Math.sinh(q * x) / q, d: x => Math.cosh(q * x) } : { y: x => Math.cosh(q * x), d: x => q * Math.sinh(q * x) }; }
    return left === 'D' ? { y: x => x, d: () => 1 } : { y: () => 1, d: () => 0 };
  }
  // the miss: the right-end quantity that must vanish, scaled by its largest size on [0, L] so it stays in [-1, 1]
  function missOf(lam, B, L) {
    const t = trialFn(lam, B.left), f = B.right === 'D' ? t.y : t.d;
    let mx = 1e-300;
    for (let i = 0; i <= 160; i++) mx = Math.max(mx, Math.abs(f(L * i / 160)));
    return f(L) / mx;
  }
  QM.sim('m4Eigen', {
    title: 'Fitting both ends: eigenvalues',
    tag: 'BOUNDARY-VALUE PROBLEMS',
    mount(env, cfg) {
      const bcs = cfg.bcs || ['DD', 'ND', 'DN', 'NN'];
      const st = { bc: cfg.bc || bcs[0], L: def(cfg.L, PI), lam: def(cfg.lam, 0.5), miss: cfg.miss !== false };
      const lr = cfg.lamRange || [-5, 30];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10, narrowAspect: 1 });
      const ctl = env.controls;
      let sLam = null, sL = null;
      if (!env.stage) {
        if (bcs.length > 1) UI.select(ctl, { label: 'End conditions', options: bcs.map(b => [b, BCS[b].label]), value: st.bc, onChange: v => { st.bc = v; } });
        sLam = UI.slider(ctl, { label: 'Trial value $\\lambda$', min: lr[0], max: lr[1], step: 0.005, value: st.lam, fmt: v => fx(v, 3), onInput: v => { st.lam = v; } });
        sL = UI.slider(ctl, { label: 'Length $L$', min: 1, max: 8, step: 0.01, value: st.L, fmt: v => fx(v, 2), onInput: v => { st.L = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Jump to the nearest eigenvalue', onClick: () => { const e = nearest(st.bc, st.L, st.lam); if (e) { st.lam = e.lam; sLam.set(st.lam, true); } } });
        UI.toggle(ctl, { label: 'Show the miss plot', value: st.miss, onChange: v => { st.miss = v; } });
        UI.msg(ctl, 'The curve leaves the left end obeying the left condition. Slide $\\lambda$ until it also meets the condition at the right end.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'lam', label: '$\\lambda$' }, { key: 'miss', label: 'miss' }, { key: 'near', label: 'nearest eigenvalue' }, { key: 'n', label: 'which one' }, { key: 'nodes', label: 'zeros inside' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'trial solution', color: QM.col('gold') }, { label: 'an eigenfunction', color: QM.col('purple') }, { label: 'miss as $\\lambda$ varies', color: QM.col('fg2') }]);
      function eigs(bc, L, hi) { const out = [], B = BCS[bc]; for (let n = 1; n < 60; n++) { const v = B.ev(n, L); if (v > hi) break; out.push({ n: bc === 'NN' ? n - 1 : n, lam: v }); } return out; }
      function nearest(bc, L, lam) { const e = eigs(bc, L, lr[1] * 4 + 50); let best = null; e.forEach(v => { if (!best || Math.abs(v.lam - lam) < Math.abs(best.lam - lam)) best = v; }); return best; }
      let cache = null;
      function missCurve(bc, L) {
        const key = bc + '|' + L.toFixed(4);
        if (cache && cache.key === key) return cache;
        const B = BCS[bc], n = 360, xs = new Float64Array(n), ys = new Float64Array(n);
        for (let i = 0; i < n; i++) { xs[i] = lr[0] + (lr[1] - lr[0]) * i / (n - 1); ys[i] = missOf(xs[i], B, L); }
        cache = { key: key, xs: xs, ys: ys };
        return cache;
      }
      function draw(S) {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const B = BCS[S.bc] || BCS.DD, L = S.L, lam = S.lam;
        const t = trialFn(lam, B.left);
        const N = 300, xs = new Float64Array(N + 1), ys = new Float64Array(N + 1);
        let mx = 1e-300;
        for (let i = 0; i <= N; i++) { xs[i] = L * i / N; ys[i] = t.y(xs[i]); mx = Math.max(mx, Math.abs(ys[i])); }
        for (let i = 0; i <= N; i++) ys[i] /= mx;
        const m = missOf(lam, B, L), fits = Math.abs(m) < 0.012;
        const missA = def(S.missA, S.miss ? 1 : 0);
        const padL = env.stage ? 64 : 40, padR = env.stage ? 64 : 40, top = env.stage ? 54 : 34;
        const bottomH = (S.miss || missA > 0) ? (h - top) * 0.34 : 0;
        const F = P.frame(padL, top, w - padL - padR, h - top - bottomH - (env.stage ? 46 : 34), [-0.06 * L, 1.06 * L], [-1.3, 1.3]);
        // the interval and its ends
        P.hline(ctx, F, 0, { color: c.axis, width: 1.5, x0: 0, x1: L });
        [[0, B.left], [L, B.right]].forEach(([xe, kind]) => {
          P.vline(ctx, F, xe, { color: c.fg3, width: 1, y0: -1.25, y1: 1.25 });
          if (kind === 'D') P.dot(ctx, F.X(xe), F.Y(0), { r: env.stage ? 8 : 6, color: c.bg, ring: c.fg2, ringWidth: 2 });
          else { ctx.save(); ctx.strokeStyle = c.fg2; ctx.lineWidth = 3; const yy = xe === 0 ? F.Y(ys[0]) : null; if (yy !== null) { ctx.beginPath(); ctx.moveTo(F.X(xe) - 4, yy); ctx.lineTo(F.X(xe) + 26, yy); ctx.stroke(); } ctx.restore(); }
        });
        P.text(ctx, '0', F.X(0), F.Y(-1.3) + fs + 2, { font: P.fonts.mono(fs), color: c.fg2, align: 'center' });
        P.text(ctx, cfg.piL ? 'π' : 'L', F.X(L), F.Y(-1.3) + fs + 2, { font: P.fonts.mono(fs), color: c.fg2, align: 'center' });
        P.path(ctx, F, xs, ys, { color: fits ? c.purple : c.gold, width: env.stage ? 3.4 : 2.6 });
        // the right end: does it meet the condition?
        const yR = ys[N];
        P.dot(ctx, F.X(L), F.Y(yR), { r: env.stage ? 9 : 6.5, color: fits ? c.good : c.coral, ring: c.bg, ringWidth: 2 });
        if (B.right === 'N') { const sl = t.d(L) / mx, dx = 30, dy = -sl * dx * (F.h / 2.6) / (F.w / (1.12 * L)); ctx.save(); ctx.strokeStyle = fits ? c.good : c.coral; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(F.X(L) - dx, F.Y(yR) - dy); ctx.lineTo(F.X(L) + dx, F.Y(yR) + dy); ctx.stroke(); ctx.restore(); }
        P.text(ctx, 'y″ = −λy,   λ = ' + fx(lam, 2) + '   (' + B.label + ')', F.x, top - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 2), color: c.fg });
        P.text(ctx, fits ? 'fits both ends: an eigenvalue' : (B.right === 'D' ? 'misses: y(L) ≠ 0' : 'misses: y′(L) ≠ 0'), F.x + F.w, top - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 2), color: fits ? c.good : c.coral, align: 'right' });
        // the miss as λ varies
        if (missA > 0) {
          ctx.save(); ctx.globalAlpha = missA;
          const G = P.frame(padL, h - bottomH - (env.stage ? 4 : 0) + 6, w - padL - padR, bottomH - (env.stage ? 46 : 48), lr, [-1.15, 1.15]);
          const mc = missCurve(S.bc, L);
          P.hline(ctx, G, 0, { color: c.axis, width: 1.2 });
          P.vline(ctx, G, 0, { color: c.grid, width: 1 });
          eigs(S.bc, L, lr[1]).forEach(e => {
            if (e.lam < lr[0]) return;
            P.vline(ctx, G, e.lam, { color: c.purple, width: 1.5, alpha: 0.6 });
            P.text(ctx, 'λ' + String(e.n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[+d]).join(''), G.X(e.lam), G.y - 6, { font: P.fonts.mono(fs - 1), color: c.purple, align: 'center' });
          });
          P.path(ctx, G, mc.xs, mc.ys, { color: c.fg2, width: 2 });
          P.dot(ctx, G.X(U.clamp(lam, lr[0], lr[1])), G.Y(m), { r: env.stage ? 7 : 5, color: fits ? c.good : c.gold, ring: c.bg, ringWidth: 2 });
          const tk = []; const step = (lr[1] - lr[0]) > 20 ? 5 : (lr[1] - lr[0]) > 8 ? 2 : 1;
          for (let v = Math.ceil(lr[0] / step) * step; v <= lr[1] + 1e-9; v += step) tk.push(v);
          tk.forEach(v => P.text(ctx, minus(v), G.X(v), G.y + G.h + fs + 2, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'center' }));
          P.text(ctx, 'λ', G.x + G.w + 14, G.Y(0) + 5, { font: P.fonts.mono(fs), color: c.fg2 });
          P.text(ctx, 'miss', G.x - 8, G.y + 6, { font: P.fonts.mono(fs - 2), color: c.fg3, align: 'right' });
          ctx.restore();
        }
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        const e = nearest(S.bc, L, lam);
        let nodes = 0; for (let i = 2; i < N - 1; i++) if (ys[i] === 0 || ys[i] * ys[i + 1] < 0) nodes++;
        ro.set('lam', fx(lam, 3)); ro.set('miss', fx(m, 3));
        ro.set('near', e ? fx(e.lam, 3) : '—'); ro.set('n', e ? 'n = ' + e.n : '—'); ro.set('nodes', String(nodes));
      }
      const base = { bc: st.bc, L: st.L, lam: st.lam, miss: st.miss, missA: def(cfg.missA, cfg.miss === false ? 0 : 1) };
      env.loop(() => { if (!env.stage) draw({ bc: st.bc, L: st.L, lam: st.lam, miss: st.miss }); });
      return {
        frame(s) { if (env.stage) draw(scripted(base, cfg.script, s)); },
        set(p) { ['bc', 'L', 'lam', 'miss'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (sLam && p.lam !== undefined) sLam.set(st.lam, true); if (sL && p.L !== undefined) sL.set(st.L, true); }
      };
    }
  });

  // ======================================================================
  // m4Waves — separated solutions on [0, L] with fixed ends, and their sums
  //   wave: u = Σ a_n sin(nπx/L) cos(ω_n t), ω_n = nπc/L      heat: u = Σ a_n e^{-λ_n D t} sin(nπx/L), λ_n = (nπ/L)²
  // cfg: { eq: 'wave'|'heat', eqs: [offered], amps: [a1..a4], L, c, D, modes (show each mode), speed, playing, script }
  // stage script keys: eq, amps, modes, speed; time is the scene clock times speed
  // set({ eq, amps, modes, play, restart })
  // ======================================================================
  QM.sim('m4Waves', {
    title: 'Separated solutions of the wave and heat equations',
    tag: 'PARTIAL DIFFERENTIAL EQUATIONS',
    mount(env, cfg) {
      const eqs = cfg.eqs || ['wave', 'heat'];
      const L = def(cfg.L, PI), cw = def(cfg.c, 1), Dd = def(cfg.D, 1);
      const st = { eq: cfg.eq || eqs[0], amps: (cfg.amps || [1, 0, 0, 0]).slice(0, 4), modes: !!cfg.modes, speed: def(cfg.speed, 1), playing: cfg.playing !== false, t: 0 };
      while (st.amps.length < 4) st.amps.push(0);
      const cols = c => [c.sky, c.teal, c.coral, c.gold];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 8, narrowAspect: 1.2 });
      const ctl = env.controls, sl = [];
      let bPlay = null;
      if (!env.stage) {
        if (eqs.length > 1) UI.seg(ctl, { label: 'Equation', options: eqs.map(e => [e, e === 'wave' ? 'Wave equation' : 'Heat equation']), value: st.eq, onChange: v => { st.eq = v; st.t = 0; } });
        for (let n = 1; n <= 4; n++) sl.push(UI.slider(ctl, { label: 'Amount of mode ' + n + ', $a_' + n + '$', min: -1, max: 1, step: 0.05, value: st.amps[n - 1], fmt: v => fx(v), onInput: v => { st.amps[n - 1] = v; st.t = 0; } }));
        UI.toggle(ctl, { label: 'Show each mode', value: st.modes, onChange: v => { st.modes = v; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 2, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        bPlay = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bPlay.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Restart', icon: 'reset', onClick: () => { st.t = 0; } });
        UI.msg(ctl, 'Each slider sets how much of one separated solution, $\\sin(n\\pi x/L)$ times its own time factor, goes into the sum.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'f1', label: 'factor of mode 1' }, { key: 'f2', label: 'factor of mode 2' }, { key: 'f3', label: 'factor of mode 3' }, { key: 'f4', label: 'factor of mode 4' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: 'the sum $u(x, t)$', color: QM.col('purple') }, { label: 'modes 1 to 4', color: QM.col('sky') }]);
      const factor = (S, n, t) => S.eq === 'wave' ? Math.cos(n * PI * cw / L * t) : Math.exp(-Math.pow(n * PI / L, 2) * Dd * t);
      function draw(S, t) {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const amps = S.amps || [1, 0, 0, 0];
        let top = 0; amps.forEach(a => { top += Math.abs(a); });
        const ymax = Math.max(1, top) * 1.15;
        const padT = env.stage ? 52 : 34;
        const F = P.frame(env.stage ? 60 : 40, padT, w - (env.stage ? 120 : 80), h - padT - (env.stage ? 50 : 54), [-0.04 * L, 1.04 * L], [-ymax, ymax]);
        P.hline(ctx, F, 0, { color: c.axis, width: 1.2, x0: 0, x1: L });
        [0, L].forEach(xe => { ctx.save(); ctx.fillStyle = c.potentialLine; ctx.fillRect(F.X(xe) - 4, F.Y(0) - 22, 8, 44); ctx.restore(); });
        const f = [1, 2, 3, 4].map(n => factor(S, n, t));
        if (S.modes) amps.forEach((a, i) => { if (Math.abs(a) < 1e-6) return; P.fn(ctx, F, x => a * f[i] * Math.sin((i + 1) * PI * x / L), { from: 0, to: L, color: cols(c)[i], width: env.stage ? 2 : 1.6, alpha: 0.85 }); });
        P.fn(ctx, F, x => { let u = 0; for (let i = 0; i < 4; i++) u += amps[i] * f[i] * Math.sin((i + 1) * PI * x / L); return u; }, { from: 0, to: L, color: c.purple, width: env.stage ? 3.6 : 2.8, n: 500 });
        P.text(ctx, S.eq === 'wave' ? 'wave equation:  ∂²u/∂t² = c² ∂²u/∂x²' : 'heat equation:  ∂u/∂t = D ∂²u/∂x²', F.x, padT - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 2), color: c.fg });
        P.text(ctx, 't = ' + t.toFixed(2), F.x + F.w, padT - (env.stage ? 18 : 12), { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.text(ctx, '0', F.X(0), F.y + F.h + fs + 4, { font: P.fonts.mono(fs), color: c.fg2, align: 'center' });
        P.text(ctx, L === PI ? 'π' : 'L', F.X(L), F.y + F.h + fs + 4, { font: P.fonts.mono(fs), color: c.fg2, align: 'center' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
        ro.set('t', fx(t, 2)); f.forEach((v, i) => ro.set('f' + (i + 1), fx(v, 3)));
      }
      const base = { eq: st.eq, amps: st.amps.slice(), modes: st.modes, speed: st.speed };
      env.loop(dt => { if (env.stage) return; if (st.playing) st.t += dt * st.speed; draw(st, st.t); });
      return {
        frame(s) { if (!env.stage) return; const S = scripted(base, cfg.script, s); draw(S, s.T * S.speed); },
        set(p) { if (p.eq) { st.eq = p.eq; st.t = 0; } if (p.amps) { st.amps = p.amps.slice(0, 4); while (st.amps.length < 4) st.amps.push(0); st.t = 0; sl.forEach((x, i) => x.set(st.amps[i], true)); } if (p.modes !== undefined) st.modes = p.modes; if (p.play !== undefined) st.playing = p.play; if (p.restart) st.t = 0; }
      };
    }
  });

  // ======================================================================
  // m4Series — power-series solutions built from a recursion relation
  //   'cos':     y'' = -y,             a_{n+2} = -a_n / ((n+2)(n+1));  partial sums against a0 cos x + a1 sin x
  //   'hermite': y'' - 2xy' + λy = 0,  a_{n+2} = (2n - λ) / ((n+2)(n+1)) a_n;  plots y e^{-x²/2} for one chain
  // cfg: { mode: 'cos'|'hermite', a0, a1, terms (highest power shown), lam, chain: 'even'|'odd', script }
  // stage script keys: lam, terms (tweened), chain, a0, a1
  // set({ lam, chain, terms, a0, a1 })
  // ======================================================================
  const SUB = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[+d]).join('');
  function hermiteChain(lam, chain) {
    const a = new Float64Array(64);
    let start = chain === 'odd' ? 1 : 0, stop = -1;
    a[start] = 1;
    for (let n = start; n + 2 < 64; n += 2) {
      const num = Math.abs(2 * n - lam) < 1e-9 ? 0 : 2 * n - lam;
      a[n + 2] = num / ((n + 2) * (n + 1)) * a[n];
      if (num === 0 && stop < 0) stop = n;
      if (stop >= 0) a[n + 2] = 0;
    }
    return { a: a, stop: stop };
  }
  function hermiteY(x, lam, chain) {
    let n = chain === 'odd' ? 1 : 0, t = chain === 'odd' ? x : 1, sum = t;
    for (let k = 0; k < 900; k++) {
      const num = Math.abs(2 * n - lam) < 1e-9 ? 0 : 2 * n - lam;
      if (num === 0) break;
      t *= x * x * num / ((n + 2) * (n + 1)); sum += t; n += 2;
      if (n > 2 * x * x + Math.abs(lam) + 20 && Math.abs(t) < 1e-16 * Math.abs(sum)) break;
    }
    return sum;
  }
  QM.sim('m4Series', {
    title: 'Power-series solutions',
    tag: 'SERIES AND RECURSIONS',
    mount(env, cfg) {
      const mode = cfg.mode || 'cos';
      const st = { a0: def(cfg.a0, 1), a1: def(cfg.a1, 0), terms: def(cfg.terms, 4), lam: def(cfg.lam, 3), chain: cfg.chain || 'even' };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 8, narrowAspect: 1.2 });
      const ctl = env.controls;
      let sLam = null;
      if (!env.stage) {
        if (mode === 'cos') {
          UI.slider(ctl, { label: 'Starting value $a_0 = y(0)$', min: -2, max: 2, step: 0.1, value: st.a0, fmt: v => fx(v, 1), onInput: v => { st.a0 = v; } });
          UI.slider(ctl, { label: 'Starting slope $a_1 = y\'(0)$', min: -2, max: 2, step: 0.1, value: st.a1, fmt: v => fx(v, 1), onInput: v => { st.a1 = v; } });
          UI.slider(ctl, { label: 'Highest power kept', min: 0, max: 30, step: 1, value: st.terms, fmt: v => 'x' + String(v).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join(''), onInput: v => { st.terms = v; } });
          UI.msg(ctl, 'The purple curve is the partial sum of the series up to the power you choose; the gray curve is $a_0\\cos x + a_1\\sin x$.');
        } else {
          sLam = UI.slider(ctl, { label: 'Parameter $\\lambda$', min: 0, max: 12, step: 0.05, value: st.lam, fmt: v => fx(v), onInput: v => { st.lam = v; } });
          UI.seg(ctl, { label: 'Chain', options: [['even', 'Even: $a_0 = 1$'], ['odd', 'Odd: $a_1 = 1$']], value: st.chain, onChange: v => { st.chain = v; } });
          const row = UI.row(ctl);
          UI.button(row, { label: 'Nearest even whole number', onClick: () => { st.lam = 2 * Math.round(st.lam / 2); sLam.set(st.lam, true); } });
          UI.msg(ctl, 'The curve is $y(x)\\,e^{-x^2/2}$ for one chain of $y\'\' - 2xy\' + \\lambda y = 0$. It is gold while the chain never stops, and turns purple when the chain stops.');
        }
      }
      const ro = UI.readouts(env.readoutsEl, mode === 'cos'
        ? [{ key: 'N', label: 'highest power' }, { key: 'S', label: 'partial sum at $x = 3$' }, { key: 'E', label: 'exact at $x = 3$' }, { key: 'err', label: 'error at $x = 3$' }]
        : [{ key: 'lam', label: '$\\lambda$' }, { key: 'stop', label: 'chain stops?' }, { key: 'v2', label: '$y\\,e^{-x^2/2}$ at $x = 2$' }, { key: 'v4', label: '$y\\,e^{-x^2/2}$ at $x = 4$' }]);
      function coeffList(ctx, list, x0, y0, fs, c, good) {
        P.text(ctx, 'coefficients', x0, y0, { font: P.fonts.label(fs + 1), color: c.fg2 });
        list.forEach((it, i) => {
          const zero = it.v === 0;
          P.text(ctx, 'a' + SUB(it.n) + ' = ' + (zero ? '0' : trimSig(it.v)), x0, y0 + (i + 1) * (fs + 12), { font: P.fonts.mono(fs), color: zero && good ? c.good : c.fg });
        });
      }
      function trimSig(v) { const a = Math.abs(v); if (a >= 0.01) return minus(String(Math.round(v * 10000) / 10000)); if (a >= 1e-4) return minus(String(+v.toPrecision(3))); return minus(v.toExponential(2)); }
      function draw(S) {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, h = cv.h, fs = env.stage ? 18 : 12;
        const padT = env.stage ? 52 : 34, listW = env.stage ? 250 : 150;
        const F = P.frame(env.stage ? 60 : 38, padT, w - listW - (env.stage ? 100 : 60), h - padT - (env.stage ? 50 : 40), mode === 'cos' ? [-8, 8] : [-4.6, 4.6], mode === 'cos' ? [-2.5, 2.5] : [-2.2, 2.2]);
        P.grid(ctx, F, c, { font: fs, yticks: mode === 'cos' ? [-2, -1, 0, 1, 2] : [-2, -1, 0, 1, 2], xticks: mode === 'cos' ? [-8, -4, 0, 4, 8] : [-4, -2, 0, 2, 4] });
        P.vline(ctx, F, 0, { color: c.axis, width: 1 });
        if (mode === 'cos') {
          const Nmax = Math.round(S.terms), a = [S.a0, S.a1];
          for (let n = 0; n + 2 <= 40; n++) a[n + 2] = -a[n] / ((n + 2) * (n + 1));
          const part = x => { let s2 = 0, p = 1; for (let n = 0; n <= Nmax; n++) { s2 += a[n] * p; p *= x; } return s2; };
          const exact = x => S.a0 * Math.cos(x) + S.a1 * Math.sin(x);
          P.fn(ctx, F, exact, { color: c.fg3, width: 2 });
          P.fn(ctx, F, part, { color: c.purple, width: env.stage ? 3.4 : 2.6, n: 600 });
          P.text(ctx, 'y″ = −y:  partial sum up to x' + String(Nmax).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join(''), F.x, padT - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 2), color: c.fg });
          const list = []; for (let n = 0; n <= Math.min(10, 40); n++) list.push({ n: n, v: Math.abs(a[n]) < 1e-15 ? 0 : a[n] });
          coeffList(ctx, list.slice(0, env.stage ? 11 : 11), F.x + F.w + (env.stage ? 50 : 30), F.y + 4, fs - 1, c, false);
          ro.set('N', 'x^' + Nmax); ro.set('S', fx(part(3), 4)); ro.set('E', fx(exact(3), 4)); ro.set('err', fx(part(3) - exact(3), 4));
        } else {
          const ch = hermiteChain(S.lam, S.chain);
          const fv = x => hermiteY(x, S.lam, S.chain) * Math.exp(-x * x / 2);
          P.fn(ctx, F, fv, { color: ch.stop >= 0 ? c.purple : c.gold, width: env.stage ? 3.4 : 2.6, n: 700 });
          P.text(ctx, 'y e^(−x²/2),  y″ − 2xy′ + λy = 0,  λ = ' + fx(S.lam), F.x, padT - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 2), color: c.fg });
          const msg = ch.stop >= 0 ? 'chain stops: a polynomial of degree ' + ch.stop : 'chain never stops: runs away far out';
          P.text(ctx, msg, F.x + F.w, padT - (env.stage ? 18 : 12), { font: P.fonts.label(fs + 1), color: ch.stop >= 0 ? c.good : c.coral, align: 'right' });
          const list = []; for (let n = S.chain === 'odd' ? 1 : 0; n <= 13 && list.length < 7; n += 2) list.push({ n: n, v: ch.a[n] });
          coeffList(ctx, list, F.x + F.w + (env.stage ? 50 : 30), F.y + 4, fs - 1, c, ch.stop >= 0);
          ro.set('lam', fx(S.lam, 2)); ro.set('stop', ch.stop >= 0 ? 'yes, degree ' + ch.stop : 'no'); ro.set('v2', fx(fv(2), 3)); ro.set('v4', fx(fv(4), 3));
        }
        P.text(ctx, 'x', F.x + F.w - 4, F.Y(0) - 8, { font: P.fonts.mono(fs), color: c.fg2, align: 'right' });
        P.stamp(ctx, w, h, c, { size: env.stage ? 15 : 11 });
      }
      const base = { a0: st.a0, a1: st.a1, terms: st.terms, lam: st.lam, chain: st.chain };
      env.loop(() => { if (!env.stage) draw(st); });
      return {
        frame(s) { if (env.stage) draw(scripted(base, cfg.script, s)); },
        set(p) { ['a0', 'a1', 'terms', 'lam', 'chain'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (sLam && p.lam !== undefined) sLam.set(st.lam, true); }
      };
    }
  });
})();
