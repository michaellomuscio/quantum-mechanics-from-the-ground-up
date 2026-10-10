/* Core simulations shared across units. Natural units: ħ = m = 1 unless a sim says otherwise.
   Each sim: QM.sim(name, { title, tag, mount(env, cfg) → { set(params)?, frame(s)?, destroy()? } }).
   env.canvas(), env.loop(fn(dt)), env.controls (UI parent), env.readoutsEl, env.legendEl, env.colors(), env.mode(), env.stage. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;

  // ======================================================================
  // tdse — wave packet lab (split-step Fourier on a periodic grid with absorbing edges)
  // cfg: { preset, x0, k0, sigma, V0, width, speed, view: 'phase'|'parts'|'both', showP, measure, classical,
  //        xmin, xmax, n, presets: [list to offer] }
  // set({ preset, V0, width, reset, play, k0 })
  // ======================================================================
  const SM = 0.05; // edge smoothing length: keeps split-step convergence good, negligible for k·SM ≪ 1
  const step = x => 0.5 * (1 + Math.tanh(x / SM));
  const box = (x, a, b) => step(x - a) - step(x - b);
  const PRESETS = {
    free: { label: 'Free', V: () => 0, x0: -12, k0: 2.5, sigma: 1.6, range: [-30, 30], vmax: 1 },
    step: { label: 'Step', V: (x, p) => p.V0 * step(x), x0: -12, k0: 2, sigma: 2, range: [-30, 30], V0: 1.6, vmax: 4 },
    barrier: { label: 'Barrier', V: (x, p) => p.V0 * box(x, -p.width / 2, p.width / 2), x0: -12, k0: 2, sigma: 2, range: [-30, 30], V0: 2.4, width: 1, vmax: 6 },
    well: { label: 'Well', V: (x, p) => -p.V0 * box(x, -p.width / 2, p.width / 2), x0: -12, k0: 1.6, sigma: 2, range: [-30, 30], V0: 2, width: 4, vmax: 6 },
    double: { label: 'Double barrier', V: (x, p) => p.V0 * (box(x, -2.2 - p.width / 2, -2.2 + p.width / 2) + box(x, 2.2 - p.width / 2, 2.2 + p.width / 2)), x0: -14, k0: 1.5, sigma: 3.2, range: [-34, 34], V0: 2.5, width: 0.7, vmax: 6 },
    delta: { label: 'Delta', V: (x, p) => p.V0 * Math.exp(-x * x / (2 * 0.04 * 0.04)) / (Math.sqrt(2 * Math.PI) * 0.04), x0: -12, k0: 1.8, sigma: 2, range: [-30, 30], V0: 1.2, vmax: 4, deltaLike: true },
    harmonic: { label: 'Harmonic', V: (x, p) => 0.5 * p.w * p.w * x * x, x0: -4, k0: 0, sigma: 0.7071, range: [-12, 12], w: 1, vmax: 4, bound: true },
    anharmonic: { label: 'Quartic', V: x => 0.05 * x * x * x * x, x0: -3.5, k0: 0, sigma: 0.6, range: [-10, 10], vmax: 6, bound: true },
    doublewell: { label: 'Double well', V: (x, p) => p.V0 * Math.pow(x * x / 4 - 1, 2), x0: -2, k0: 0, sigma: 0.5, range: [-8, 8], V0: 1.2, vmax: 4, bound: true },
    linear: { label: 'Ramp', V: x => 0.12 * x, x0: -10, k0: 2, sigma: 1.6, range: [-30, 30], vmax: 4 },
    box: { label: 'Box', V: x => (Math.abs(x) > 6 ? 200 : 0), x0: -2, k0: 3, sigma: 0.9, range: [-8, 8], vmax: 30, bound: true }
  };
  QM.tdsePresets = PRESETS;

  QM.sim('tdse', {
    title: 'Wave packet lab',
    tag: 'TIME-DEPENDENT SCHRÖDINGER EQUATION',
    mount(env, cfg) {
      const presetList = cfg.presets || ['free', 'step', 'barrier', 'well', 'double', 'harmonic', 'doublewell'];
      const st = { preset: cfg.preset || presetList[0], playing: cfg.autoplay !== false, speed: cfg.speed || 1, view: cfg.view || 'phase', showP: !!cfg.showP, classical: !!cfg.classical };
      let pr, sim, params, xsDisp, Vdisp;
      const dens = new Float64Array(4096);
      let cl = null; // classical particle {x, p}
      function build(keepState) {
        pr = PRESETS[st.preset] || PRESETS.free;
        params = Object.assign({ V0: pr.V0 || 0, width: pr.width || 1, w: pr.w || 1 }, params && keepState ? params : {}, cfg.V0 !== undefined && !keepState ? { V0: cfg.V0 } : {}, cfg.width !== undefined && !keepState ? { width: cfg.width } : {});
        const range = cfg.range || pr.range;
        sim = new N.TDSE({ n: cfg.n || (pr.deltaLike ? 4096 : 1024), xmin: range[0], xmax: range[1], dt: cfg.dt || (pr.bound ? 0.01 : pr.deltaLike ? 0.005 : 0.02), absorb: pr.bound ? 0 : 0.1, absorbStrength: 3, V: x => pr.V(x, params) });
        fixDelta();
        reset();
      }
      // keep the delta's strength exact on the grid: Σ V dx = V0
      function fixDelta() {
        if (!pr.deltaLike) return;
        let s = 0; for (let i = 0; i < sim.n; i++) s += sim.V[i] * sim.dx;
        if (s) { const f = params.V0 / s, V = new Float64Array(sim.n); for (let i = 0; i < sim.n; i++) V[i] = sim.V[i] * f; sim.setPotential(V); }
      }
      function reset() {
        const x0 = cfg.x0 !== undefined && st.preset === (cfg.preset || presetList[0]) ? cfg.x0 : pr.x0;
        sim.gaussian(st.x0 !== undefined ? st.x0 : x0, st.sigma || cfg.sigma || pr.sigma, st.k0 !== undefined ? st.k0 : (cfg.k0 !== undefined ? cfg.k0 : pr.k0));
        cl = { x: sim.expX(), p: sim.momentum().meanP };
        trail.length = 0;
      }
      const trail = [];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 8 });
      // controls
      const ctl = env.controls;
      let presetSel = null, sV0 = null, sW = null;
      if (!env.stage) {
        if (presetList.length > 1) presetSel = UI.seg(ctl, { label: 'Potential', options: presetList.map(k => [k, PRESETS[k].label]), value: st.preset, onChange: v => { st.preset = v; st.x0 = st.k0 = st.sigma = undefined; params = null; build(false); syncSliders(); } });
        sV0 = UI.slider(ctl, { label: 'Height $V_0$', min: 0, max: 6, step: 0.05, value: 1, onInput: v => { params.V0 = v; sim.setPotential(x => pr.V(x, params)); fixDelta(); } });
        sW = UI.slider(ctl, { label: 'Width $a$', min: 0.2, max: 8, step: 0.05, value: 1, onInput: v => { params.width = v; sim.setPotential(x => pr.V(x, params)); } });
        const pr0 = PRESETS[st.preset] || PRESETS.free;
        UI.slider(ctl, { label: 'Packet momentum $k_0$', min: -4, max: 4, step: 0.05, value: cfg.k0 !== undefined ? cfg.k0 : pr0.k0, onInput: v => { st.k0 = v; reset(); } });
        UI.slider(ctl, { label: 'Packet width $\\sigma$', min: 0.3, max: 4, step: 0.05, value: cfg.sigma || pr0.sigma, onInput: v => { st.sigma = v; reset(); } });
        UI.seg(ctl, { label: 'Show', options: [['phase', 'Density + phase'], ['parts', 'Re and Im'], ['both', 'Both']], value: st.view, onChange: v => { st.view = v; } });
        UI.toggle(ctl, { label: 'Momentum distribution', value: st.showP, onChange: v => { st.showP = v; } });
        UI.toggle(ctl, { label: 'Classical particle', value: st.classical, onChange: v => { st.classical = v; cl = { x: sim.expX(), p: sim.momentum().meanP }; } });
        UI.slider(ctl, { label: 'Speed', min: 0.25, max: 3, step: 0.25, value: st.speed, fmt: v => v + '×', onInput: v => { st.speed = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => reset() });
        UI.button(row, { label: 'Measure x', onClick: () => { sim.measureX(Math.random, 0.25); cl = { x: sim.expX(), p: 0 }; } });
      }
      function syncSliders() {
        if (!sV0) return;
        const pv = PRESETS[st.preset];
        const hasV = ['step', 'barrier', 'well', 'double', 'delta', 'doublewell'].indexOf(st.preset) >= 0;
        sV0.el.hidden = !hasV; sW.el.hidden = ['barrier', 'well', 'double'].indexOf(st.preset) < 0;
        if (hasV) sV0.set(params.V0, true);
        if (!sW.el.hidden) sW.set(params.width, true);
        sV0.input.max = String(pv.vmax || 6);
      }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 't', label: 'time $t$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'sx', label: '$\\sigma_x$' }, { key: 'p', label: '$\\langle p\\rangle$' }, { key: 'sp', label: '$\\sigma_p$' }, { key: 'E', label: '$\\langle H\\rangle$' }, { key: 'L', label: 'P(left of 0)' }, { key: 'R', label: 'P(right of 0)' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$|\\Psi|^2$, colored by phase', color: P.phaseColor(0, env.mode()) }, { label: 'Re $\\Psi$', color: QM.col('purple') }, { label: 'Im $\\Psi$', color: QM.col('teal') }, { label: '$V(x)$', color: QM.col('potentialLine') }]);
      build(false); syncSliders();
      // On the stage, simulated time is a function of scene time: step forward to it, or rewind to the last checkpoint.
      let ckpt = null, sceneT = 0;
      const saveCk = () => { ckpt = { re: sim.re.slice(), im: sim.im.slice(), t: sim.t, cl: cl ? Object.assign({}, cl) : null, T: sceneT }; };
      const target = T => T * st.speed * (pr.bound ? 1.2 : 2.2);
      function stageTo(T) {
        if (!ckpt) saveCk();
        const tau = ckpt.t + target(T - ckpt.T);
        if (tau < sim.t - 1e-9) { sim.re.set(ckpt.re); sim.im.set(ckpt.im); sim.t = ckpt.t; cl = ckpt.cl ? Object.assign({}, ckpt.cl) : cl; }
        const steps = Math.min(6000, Math.floor((tau - sim.t) / sim.dt + 1e-9));
        if (steps > 0) advance(steps);
      }
      function advance(steps) {
        sim.step(steps);
        if (st.classical && cl) {
          const Vf = x => pr.V(x, params), f = x => -(Vf(x + 1e-3) - Vf(x - 1e-3)) / 2e-3;
          const h_ = steps * sim.dt, sub = Math.max(1, Math.ceil(h_ / 0.01)), d = h_ / sub;
          for (let i = 0; i < sub; i++) { cl.p += 0.5 * d * f(cl.x); cl.x += d * cl.p; cl.p += 0.5 * d * f(cl.x); }
        }
      }
      let acc = 0;
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) {
          acc += dt * st.speed * (pr.bound ? 1.2 : 2.2);
          const steps = Math.min(400, Math.floor(acc / sim.dt));
          if (steps > 0) {
            sim.step(steps); acc -= steps * sim.dt;
            if (st.classical && cl) { // velocity Verlet with numerical force
              const Vf = x => pr.V(x, params), f = x => -(Vf(x + 1e-3) - Vf(x - 1e-3)) / 2e-3;
              const h_ = steps * sim.dt, sub = Math.max(1, Math.ceil(h_ / 0.01)), d = h_ / sub;
              for (let i = 0; i < sub; i++) { cl.p += 0.5 * d * f(cl.x); cl.x += d * cl.p; cl.p += 0.5 * d * f(cl.x); }
            }
          }
        }
        draw();
      });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        const fs = env.stage ? 18 : 12;
        const padL = env.stage ? 70 : 40, padB = env.stage ? 50 : 30;
        const showP = st.showP;
        const mainH = showP ? (hh - padB - 20) * 0.62 : hh - padB - 20;
        const range = [sim.xmin, sim.xmax];
        const ymax = cfg.ymax || (pr.bound ? 0.9 : 0.42);
        const F = P.frame(padL, 16, w - padL - 16, mainH - 10, range, [-ymax * (st.view === 'phase' ? 0.12 : 1), ymax]);
        P.grid(ctx, F, c, { font: fs, nx: 8, yticks: [0], ylabels: false });
        // potential scaled into the frame
        const n = sim.n;
        const Emean = sim.momentum().kinetic + sim.expV();
        let vtop = 0; for (let i = 0; i < n; i++) if (sim.V[i] < 50) vtop = Math.max(vtop, Math.abs(sim.V[i]));
        if (pr.deltaLike) vtop = Math.max(vtop * 0.24, 0.5);
        const vs = (ymax * 0.8) / Math.max(0.3, Math.abs(Emean) * 1.25, pr.bound ? 0 : vtop * 1.05, pr.bound ? Math.abs(Emean) * 1.6 : 0);
        const Vs = new Float64Array(n);
        for (let i = 0; i < n; i++) Vs[i] = (pr.deltaLike && sim.V[i] ? Math.min(sim.V[i] * 0.24 * 4, ymax * 2 / vs) : sim.V[i]) * vs;
        P.potential(ctx, F, sim.x, Vs, c, { alpha: mode === 'dark' ? 0.5 : 0.6, base: 0 });
        P.hline(ctx, F, Emean * vs, { color: c.gold, width: 1, alpha: 0.7 });
        P.text(ctx, '⟨E⟩', F.x + 6, F.Y(Emean * vs) - 6, { size: fs - 1, color: c.gold, font: P.fonts.mono(fs - 1) });
        if (st.view !== 'parts') P.phaseArea(ctx, F, sim.x, sim.re, sim.im, { mode: mode, scale: 1, outlineColor: c.fg });
        if (st.view !== 'phase') {
          const a = new Float64Array(n), b = new Float64Array(n), sc = ymax * 0.9 / Math.max(0.3, Math.sqrt(0.4));
          for (let i = 0; i < n; i++) { a[i] = sim.re[i] * sc * 0.55; b[i] = sim.im[i] * sc * 0.55; }
          P.path(ctx, F, sim.x, a, { color: c.purple, width: env.stage ? 2.5 : 2 });
          P.path(ctx, F, sim.x, b, { color: c.teal, width: env.stage ? 2.5 : 2 });
        }
        const ex = sim.expX();
        P.vline(ctx, F, ex, { color: c.gold, width: 1.5, y0: 0, y1: ymax * 0.96 });
        P.text(ctx, '⟨x⟩', F.X(ex) + 6, F.y + 14, { size: fs, color: c.gold, font: P.fonts.mono(fs) });
        if (st.classical && cl) { P.dot(ctx, F.X(cl.x), F.Y(0), { r: env.stage ? 8 : 6, color: c.coral, ring: c.bg }); P.text(ctx, 'classical', F.X(cl.x) + 9, F.Y(0) - 12, { size: fs - 1, color: c.coral, font: P.fonts.mono(fs - 1) }); }
        if (showP) {
          const mo = sim.momentum();
          const kr = cfg.krange || [-6, 6];
          let mx = 0; for (let i = 0; i < n; i++) if (mo.k[i] > kr[0] && mo.k[i] < kr[1]) mx = Math.max(mx, mo.density[i]);
          const G = P.frame(padL, mainH + 34, w - padL - 16, hh - mainH - 34 - padB, kr, [0, Math.max(0.2, mx * 1.15)]);
          P.grid(ctx, G, c, { font: fs, nx: 6, yticks: [0], ylabels: false, xlabel: 'k' });
          P.area(ctx, G, mo.k, mo.density, { color: c.sky, alpha: 0.3 });
          P.path(ctx, G, mo.k, mo.density, { color: c.sky, width: 2 });
          P.text(ctx, '|φ(k)|²', G.x + 6, G.y + 12, { size: fs, color: c.sky, font: P.fonts.mono(fs) });
        }
        // axis name sits in the gap between the last two tick labels (nx: 8), not on top of the last one
        P.text(ctx, 'x', F.x + F.w * (1 - 1 / 16), F.y + F.h + fs + 14, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        // readouts
        const mo = sim.momentum();
        ro.set('t', U.fmt(sim.t, 2)); ro.set('x', U.fmt(ex, 2)); ro.set('sx', U.fmt(sim.sigmaX(), 2)); ro.set('p', U.fmt(mo.meanP, 2)); ro.set('sp', U.fmt(mo.sigmaP, 2));
        ro.set('E', U.fmt(mo.kinetic + sim.expV(), 3)); ro.set('L', U.fmt(sim.prob(-1e9, 0), 3)); ro.set('R', U.fmt(sim.prob(0, 1e9), 3));
      }
      return {
        frame(s) { if (!env.stage) return; if (s.T < sceneT - 1e-6 && ckpt && s.T < ckpt.T) ckpt = null; sceneT = s.T; if (!ckpt) { reset(); saveCk(); } if (st.playing) stageTo(s.T); draw(); },
        set(p, s) {
          if (env.stage && s) { const tc = s.cues && s.cues[s.cue] !== undefined ? s.cues[s.cue] : s.T; if (ckpt && st.playing) stageTo(tc); sceneT = Math.max(sceneT, tc); }
          if (p.preset && p.preset !== st.preset) { st.preset = p.preset; params = null; build(false); }
          let changed = false;
          ['V0', 'width', 'w'].forEach(k => { if (p[k] !== undefined) { params[k] = p[k]; changed = true; } });
          if (changed) { sim.setPotential(x => pr.V(x, params)); fixDelta(); }
          if (p.k0 !== undefined) st.k0 = p.k0;
          if (p.sigma !== undefined) st.sigma = p.sigma;
          if (p.x0 !== undefined) st.x0 = p.x0;
          if (p.view) st.view = p.view;
          if (p.showP !== undefined) st.showP = p.showP;
          if (p.classical !== undefined) st.classical = p.classical;
          if (p.speed !== undefined) st.speed = p.speed;
          if (p.reset || p.k0 !== undefined || p.sigma !== undefined || p.x0 !== undefined) reset();
          if (p.measure) { sim.measureX(U.rng(7), 0.25); cl = { x: sim.expX(), p: 0 }; }
          if (p.play !== undefined) st.playing = p.play;
          if (env.stage) saveCk();
        }
      };
    }
  });

  // ======================================================================
  // eigenstates — bound states of a 1D potential, drawn on their energy levels; shooting mode
  // cfg: { preset, mode: 'levels'|'shoot', count, show: 'psi'|'prob', params }
  // ======================================================================
  const WELLS = {
    infinite: { label: 'Infinite well', V: () => 0, range: [0, 1], walls: true, Emax: p => 19.5 * PI * PI / 2, xr: [-0.15, 1.15], unitE: PI * PI / 2 },
    harmonic: { label: 'Harmonic', V: x => 0.5 * x * x, range: [-8, 8], xr: [-5.5, 5.5], Emax: () => 7, unitE: 1 },
    finite: { label: 'Finite well', V: (x, p) => (Math.abs(x) < 1 ? -p.V0 : 0), range: [-6, 6], xr: [-3.5, 3.5], Emax: p => 1.2, Emin: p => -p.V0 * 1.08, params: { V0: 10 }, unitE: 1 },
    double: { label: 'Double well', V: (x, p) => (Math.abs(x) < p.b / 2 ? p.V0 * 0.6 : Math.abs(x) < p.b / 2 + 1 ? 0 : p.V0 * 1.5), range: [-6, 6], xr: [-4, 4], Emax: p => p.V0 * 1.0, params: { V0: 12, b: 0.4 }, unitE: 1 },
    quartic: { label: 'Quartic', V: x => x * x * x * x / 4, range: [-6, 6], xr: [-3.4, 3.4], Emax: () => 9, unitE: 1 },
    linear: { label: 'Bouncing ball', V: x => (x < 0 ? 1e4 : x), range: [0, 14], xr: [-0.6, 12], Emax: () => 8, walls: false, unitE: 1 },
    halfho: { label: 'Half oscillator', V: x => (x < 0 ? 1e4 : 0.5 * x * x), range: [0, 8], xr: [-0.6, 6], Emax: () => 9.5, unitE: 1 }
  };
  QM.wellPresets = WELLS;

  QM.sim('eigenstates', {
    title: 'Bound state finder',
    tag: 'TIME-INDEPENDENT SCHRÖDINGER EQUATION',
    mount(env, cfg) {
      const list = cfg.presets || ['infinite', 'harmonic', 'finite', 'double', 'quartic', 'linear'];
      const st = { preset: cfg.preset || list[0], mode: cfg.mode || 'levels', show: cfg.show || 'psi', sel: cfg.select || 0, E: cfg.E, count: cfg.count || 6 };
      if (cfg.E !== undefined) st.Epreset = st.preset;
      let W_, params, res = null;
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let sV0 = null, sE = null, sb = null;
      function solve() {
        W_ = WELLS[st.preset];
        params = Object.assign({}, W_.params || {}, params || {});
        const Vf = x => W_.V(x, params);
        res = N.boundStates({ V: Vf, xmin: W_.range[0], xmax: W_.range[1], n: cfg.n || 700, count: st.count });
        // without hard walls, levels at or above the potential far away are artifacts of the finite grid, not bound states
        if (!W_.walls) {
          const Vfar = Math.min(Vf(W_.range[0]), Vf(W_.range[1]));
          const keep = res.E.map((E, i) => i).filter(i => res.E[i] < Vfar - 1e-6);
          if (keep.length && keep.length < res.E.length) { res.E = keep.map(i => res.E[i]); res.psi = keep.map(i => res.psi[i]); st.sel = Math.min(st.sel, res.E.length - 1); }
        }
        if (st.E === undefined || st.Epreset !== st.preset) { st.E = (res.E[0] + (res.E[1] || res.E[0] * 2)) / 2; st.Epreset = st.preset; if (sE) syncE(); }
      }
      function syncE() {
        const lo = W_.Emin ? W_.Emin(params) : Math.min(0, res.E[0] * 0.5), hi = W_.Emax(params);
        sE.input.min = String(lo); sE.input.max = String(hi); sE.input.step = String((hi - lo) / 20000);
        sE.set(st.E, true);
      }
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Potential', options: list.map(k => [k, WELLS[k].label]), value: st.preset, onChange: v => { st.preset = v; params = null; st.sel = 0; solve(); syncControls(); } });
        UI.seg(ctl, { label: 'Mode', options: [['levels', 'Energy levels'], ['shoot', 'Shooting']], value: st.mode, onChange: v => { st.mode = v; syncControls(); } });
        UI.seg(ctl, { label: 'Draw', options: [['psi', '$\\psi_n(x)$'], ['prob', '$|\\psi_n|^2$']], value: st.show, onChange: v => { st.show = v; } });
        sV0 = UI.slider(ctl, { label: 'Depth $V_0$', min: 1, max: 40, step: 0.5, value: 10, onInput: v => { params.V0 = v; solve(); } });
        sb = UI.slider(ctl, { label: 'Barrier width', min: 0.05, max: 2, step: 0.05, value: 0.4, onInput: v => { params.b = v; solve(); } });
        sE = UI.slider(ctl, { label: 'Trial energy $E$', min: 0, max: 10, step: 0.001, value: 1, fmt: v => U.fmt(v, 3), onInput: v => { st.E = v; } });
        UI.msg(ctl, 'In **Energy levels** mode, select a level on the plot to highlight it. In **Shooting** mode, slide $E$ and watch the tail at the right edge.');
      }
      function syncControls() {
        if (!sV0) return;
        sV0.el.hidden = !(st.preset === 'finite' || st.preset === 'double');
        sb.el.hidden = st.preset !== 'double';
        if (!sV0.el.hidden) sV0.set(params.V0, true);
        if (!sb.el.hidden) sb.set(params.b, true);
        sE.el.hidden = st.mode !== 'shoot';
        syncE();
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'n', label: 'level $n$' }, { key: 'E', label: '$E_n$' }, { key: 'r', label: '$E_n / E_1$' }, { key: 'nodes', label: 'nodes' }]);
      solve(); syncControls();
      cv.canvas.addEventListener('pointerdown', e => {
        if (st.mode !== 'levels' || !res || !lastF) return;
        const r = cv.canvas.getBoundingClientRect();
        const y = e.clientY - r.top;
        let best = 0, bd = 1e9;
        res.E.forEach((E, i) => { const d = Math.abs(lastF.Y(E) - y); if (d < bd) { bd = d; best = i; } });
        st.sel = best;
      });
      let lastF = null, T = 0;
      env.loop(dt => { T += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const Emin = W_.Emin ? W_.Emin(params) : Math.min(0, res.E[0] - 0.3 * (res.E[1] - res.E[0])), Emax = W_.Emax(params);
        const F = P.frame(env.stage ? 80 : 46, env.stage ? 30 : 26, w - (env.stage ? 220 : 120), hh - (env.stage ? 90 : 66), W_.xr, [Emin, Emax]);
        lastF = F;
        P.grid(ctx, F, c, { font: fs, nx: 6, ny: 5, xlabel: 'x', ylabel: 'E' });
        // potential
        const xs = N.linspace(W_.xr[0], W_.xr[1], 500), Vs = xs.map(x => (W_.walls && (x < W_.range[0] || x > W_.range[1])) ? 1e9 : (x < W_.range[0] || x > W_.range[1]) ? 1e9 : W_.V(x, params));
        P.potential(ctx, F, xs, Vs, c, { alpha: mode === 'dark' ? 0.55 : 0.6 });
        const spacing = res.E.length > 1 ? (res.E[res.E.length - 1] - res.E[0]) / (res.E.length - 1) : 1;
        const amp = (cfg.amp || 0.42) * spacing;
        if (st.mode === 'levels') {
          res.E.forEach((E, i) => {
            if (E > Emax) return;
            const on = i === st.sel;
            const col = on ? c.purple : c.fg3;
            // classically allowed segment of the level line
            let x0 = null, x1 = null;
            for (let k = 0; k < xs.length; k++) if (Vs[k] <= E) { if (x0 === null) x0 = xs[k]; x1 = xs[k]; }
            P.hline(ctx, F, E, { color: col, width: on ? 2 : 1, x0: x0, x1: x1, alpha: on ? 1 : 0.7 });
            const ys = new Float64Array(res.x.length);
            const psi = res.psi[i];
            const gapLo = i > 0 ? E - res.E[i - 1] : (res.E[1] !== undefined ? res.E[1] - E : spacing), gapHi = res.E[i + 1] !== undefined ? res.E[i + 1] - E : gapLo;
            const ampI = (cfg.amp || 0.42) * Math.min(gapLo, gapHi, (Emax - Emin) * 0.12);
            const scale = st.show === 'psi' ? ampI / maxAbs(psi) : ampI * 1.6 / maxAbs(psi.map(v => v * v));
            for (let k = 0; k < ys.length; k++) ys[k] = E + (st.show === 'psi' ? psi[k] : psi[k] * psi[k]) * scale;
            if (st.show === 'prob') P.area(ctx, F, res.x, ys, { base: E, color: on ? c.purple : c.sky, alpha: on ? 0.3 : 0.14 });
            P.path(ctx, F, res.x, ys, { color: on ? c.purple : c.sky, width: on ? 2.5 : 1.6, alpha: on ? 1 : 0.85 });
            P.text(ctx, 'n=' + (i + 1 - (cfg.zeroBased ? 1 : 0)), F.x + F.w + 10, F.Y(E), { size: fs, color: on ? c.purple : c.fg3, baseline: 'middle', font: P.fonts.mono(fs) });
          });
          const E = res.E[st.sel];
          ro.set('n', String(st.sel + 1 - (cfg.zeroBased ? 1 : 0))); ro.set('E', U.fmt(E, 4)); ro.set('r', U.fmt(E / res.E[0], 3)); ro.set('nodes', String(st.sel));
        } else {
          const sh = N.shoot({ V: x => W_.V(x, params), xmin: W_.range[0], xmax: W_.range[1], E: st.E, n: 1400 });
          // normalize by the largest value inside the allowed region, clamp for display
          let mx = 1e-30; for (let k = 0; k < sh.x.length; k++) if (W_.V(sh.x[k], params) <= st.E) mx = Math.max(mx, Math.abs(sh.psi[k]));
          const ys = new Float64Array(sh.x.length);
          const sc = amp * 1.2 / mx;
          for (let k = 0; k < ys.length; k++) ys[k] = st.E + U.clamp(sh.psi[k] * sc, -amp * 4, amp * 4);
          res.E.forEach(E => { if (E <= Emax) P.hline(ctx, F, E, { color: c.fg3, width: 1, alpha: 0.45 }); });
          P.hline(ctx, F, st.E, { color: c.gold, width: 1.5 });
          P.path(ctx, F, sh.x, ys, { color: c.gold, width: 2.5 });
          const tail = sh.psi[sh.psi.length - 1] * sc;
          const near = res.E.reduce((b, E, i) => Math.abs(E - st.E) < Math.abs(res.E[b] - st.E) ? i : b, 0);
          const good = Math.abs(res.E[near] - st.E) < 0.004 * Math.max(1, Math.abs(res.E[near]));
          P.text(ctx, good ? 'tail → 0: an allowed energy' : tail > 0 ? 'tail → +∞' : 'tail → −∞', F.x + F.w - 4, F.y + 16, { size: fs + 1, color: good ? c.good : c.coral, align: 'right', font: P.fonts.label(fs + 1) });
          ro.set('n', good ? String(near + 1) : '—'); ro.set('E', U.fmt(st.E, 4)); ro.set('r', U.fmt(st.E / res.E[0], 3)); ro.set('nodes', String(countNodes(sh.psi, sh.x, x => W_.V(x, params) <= st.E + 0.5 * spacing)));
        }
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      return {
        set(p) {
          let resolve = false;
          if (p.preset && p.preset !== st.preset) { st.preset = p.preset; params = Object.assign({}, WELLS[p.preset].params || {}); resolve = true; }
          if (p.V0 !== undefined) { params = params || {}; params.V0 = p.V0; resolve = true; }
          if (p.b !== undefined) { params = params || {}; params.b = p.b; resolve = true; }
          if (p.select !== undefined) st.sel = p.select;
          if (p.mode) st.mode = p.mode;
          if (p.show) st.show = p.show;
          if (p.E !== undefined) { st.E = p.E; st.Epreset = st.preset; }
          if (resolve) solve();
          if (sE && p.E !== undefined) sE.set(st.E, true);
        }
      };
    }
  });
  function maxAbs(a) { let m = 1e-30; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); return m; }
  function countNodes(psi, xs, inside) { let c = 0; for (let i = 2; i < psi.length - 2; i++) if (inside(xs[i]) && psi[i] * psi[i + 1] < 0) c++; return c; }

  // ======================================================================
  // superposition — build Ψ = Σ c_n ψ_n e^{-iE_n t} in the infinite well or the oscillator
  // cfg: { system: 'well'|'ho', coeffs: [[mag, phase], ...] (n = 1.. for well, 0.. for ho), nmax, measure }
  // ======================================================================
  QM.sim('superposition', {
    title: 'Superposition builder',
    tag: 'STATIONARY STATES IN MOTION',
    mount(env, cfg) {
      const st = { system: cfg.system || 'well', playing: cfg.autoplay !== false, speed: cfg.speed || 1, t: 0, nmax: cfg.nmax || 6, show: cfg.show || 'phase' };
      let coeffs = (cfg.coeffs || [[1, 0], [1, 0]]).map(c => c.slice());
      while (coeffs.length < st.nmax) coeffs.push([0, 0]);
      let collapsed = null; // array of complex coefficients after a position measurement (many terms)
      const NX = 400;
      let xs, basis, E;
      function setup() {
        const nTerms = 60;
        if (st.system === 'well') {
          xs = N.linspace(0, 1, NX);
          basis = []; E = [];
          for (let n = 1; n <= nTerms; n++) { basis.push(xs.map(x => Math.SQRT2 * Math.sin(n * PI * x))); E.push(n * n * PI * PI / 2); }
        } else {
          xs = N.linspace(-6, 6, NX);
          basis = []; E = [];
          for (let n = 0; n < nTerms; n++) { basis.push(xs.map(x => N.hoPsi(n, x))); E.push(n + 0.5); }
        }
      }
      setup();
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      const sliders = [];
      if (!env.stage) {
        UI.seg(ctl, { label: 'System', options: [['well', 'Infinite well'], ['ho', 'Oscillator']], value: st.system, onChange: v => { st.system = v; collapsed = null; st.t = 0; setup(); } });
        for (let k = 0; k < st.nmax; k++) {
          const row = QM.h('div', { class: 'ctl' });
          const lab = () => (st.system === 'well' ? k + 1 : k);
          const mag = UI.slider(null, { label: '$|c_' + (k + 1) + '|$', min: 0, max: 1, step: 0.01, value: coeffs[k][0], onInput: v => { coeffs[k][0] = v; collapsed = null; } });
          const ph = UI.slider(null, { label: 'phase', min: 0, max: 2 * PI, step: 0.01, value: coeffs[k][1], fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { coeffs[k][1] = v; collapsed = null; } });
          row.append(mag.el, ph.el);
          ph.el.style.marginTop = '-4px';
          sliders.push({ mag: mag, ph: ph, lab: lab });
          ctl.appendChild(row);
        }
        UI.seg(ctl, { label: 'Show', options: [['phase', 'Density + phase'], ['parts', 'Re and Im']], value: st.show, onChange: v => { st.show = v; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Measure E', onClick: () => measureE() });
        UI.button(row, { label: 'Measure x', onClick: () => measureX() });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { coeffs = (cfg.coeffs || [[1, 0], [1, 0]]).map(c => c.slice()); while (coeffs.length < st.nmax) coeffs.push([0, 0]); collapsed = null; st.t = 0; sliders.forEach((s, k) => { s.mag.set(coeffs[k][0], true); s.ph.set(coeffs[k][1], true); }); } });
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 't', label: 'time $t$' }, { key: 'x', label: '$\\langle x\\rangle$' }, { key: 'E', label: '$\\langle H\\rangle$' }, { key: 'dE', label: '$\\sigma_H$' }, { key: 'T', label: 'period' }]);
      function amps() {
        if (collapsed) return collapsed;
        const out = coeffs.map(c => ({ re: c[0] * Math.cos(c[1]), im: c[0] * Math.sin(c[1]) }));
        const s = Math.sqrt(out.reduce((a, c) => a + c.re * c.re + c.im * c.im, 0)) || 1;
        return out.map(c => ({ re: c.re / s, im: c.im / s }));
      }
      function measureE() {
        const a = amps(); const pr = a.map(c => c.re * c.re + c.im * c.im);
        const k = N.sampleIndex(N.cdf(pr));
        coeffs = coeffs.map((c, j) => [j === k ? 1 : 0, 0]); collapsed = null;
        if (k >= coeffs.length) { collapsed = a.map((c, j) => ({ re: j === k ? 1 : 0, im: 0 })); }
        sliders.forEach((s, j) => { s.mag.set(coeffs[j][0], true); s.ph.set(0, true); });
        flash = { text: 'Measured E = ' + U.fmt(E[k], 3) + '  (n = ' + (st.system === 'well' ? k + 1 : k) + ')', t: 2.5 };
      }
      function measureX() {
        const { re, im } = field();
        const d = re.map((r, i) => r * r + im[i] * im[i]);
        const i0 = N.sampleIndex(N.cdf(d));
        const x0 = xs[i0], wdt = st.system === 'well' ? 0.03 : 0.25;
        const g = xs.map(x => Math.exp(-(x - x0) * (x - x0) / (2 * wdt * wdt)) * (st.system === 'well' ? Math.sin(PI * x) ** 0.2 : 1));
        // project onto the first 60 basis states at t = 0 (reset clock)
        const dx = xs[1] - xs[0];
        collapsed = basis.map(b => ({ re: N.trapz(b.map((v, i) => v * g[i]), dx), im: 0 }));
        const s = Math.sqrt(collapsed.reduce((a, c) => a + c.re * c.re, 0)) || 1;
        collapsed = collapsed.map(c => ({ re: c.re / s, im: 0 }));
        st.t = 0;
        flash = { text: 'Measured x = ' + U.fmt(x0, 3) + '. The state is now a narrow spike.', t: 2.5 };
      }
      let flash = null;
      function field() {
        const a = amps();
        const re = new Float64Array(NX), im = new Float64Array(NX);
        a.forEach((c, n) => {
          if (Math.abs(c.re) + Math.abs(c.im) < 1e-9) return;
          const ph = -E[n] * st.t, cr = Math.cos(ph), ci = Math.sin(ph);
          const ar = c.re * cr - c.im * ci, ai = c.re * ci + c.im * cr;
          const b = basis[n];
          for (let i = 0; i < NX; i++) { re[i] += ar * b[i]; im[i] += ai * b[i]; }
        });
        return { re: re, im: im };
      }
      const trace = [];
      let tBase = 0, sceneT = 0;
      env.loop(dt => {
        const tscale = st.system === 'well' ? (cfg.tscale || 0.05) : (cfg.tscale || 1.2);
        if (env.stage) { st.t = Math.max(0, sceneT - tBase) * st.speed * tscale; }
        else if (st.playing && dt > 0) st.t += dt * st.speed * tscale;
        if (flash) flash.t -= dt;
        draw();
      });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const { re, im } = field();
        const a = amps();
        const pr = a.map(z => z.re * z.re + z.im * z.im);
        const barsW = env.stage ? 300 : Math.min(230, w * 0.3);
        const F = P.frame(env.stage ? 60 : 36, 18, w - barsW - (env.stage ? 130 : 84), hh - (env.stage ? 70 : 46), st.system === 'well' ? [0, 1] : [-5, 5], [-0.4, st.system === 'well' ? (cfg.ymax || 4.2) : (cfg.ymax || 1.2)]);
        P.grid(ctx, F, c, { font: fs, nx: 5, yticks: [0], ylabels: false });
        if (st.system === 'ho') { const Vs = xs.map(x => 0.5 * x * x * 0.12); P.potential(ctx, F, xs, Vs, c, { alpha: 0.35 }); }
        else { const ww = env.stage ? 18 : 12; ctx.fillStyle = c.potential; ctx.globalAlpha = 0.75; ctx.fillRect(F.x - ww, F.y, ww, F.h); ctx.fillRect(F.x + F.w, F.y, ww, F.h); ctx.globalAlpha = 1; }
        if (st.show === 'phase') P.phaseArea(ctx, F, xs, re, im, { mode: mode, outlineColor: c.fg });
        else { P.path(ctx, F, xs, re, { color: c.purple, width: 2.2 }); P.path(ctx, F, xs, im, { color: c.teal, width: 2.2 }); }
        let ex = 0, w0 = 0; for (let i = 0; i < NX; i++) { const p = re[i] * re[i] + im[i] * im[i]; ex += p * xs[i]; w0 += p; } ex /= w0 || 1;
        P.vline(ctx, F, ex, { color: c.gold, width: 1.5, y0: 0 });
        P.text(ctx, '⟨x⟩', F.X(ex) + 6, F.y + 14, { size: fs, color: c.gold, font: P.fonts.mono(fs) });
        // coefficient bars |c_n|^2
        const nb = Math.min(collapsed ? 20 : st.nmax, a.length);
        const G = P.frame(w - barsW - 10, env.stage ? 46 : 34, barsW - 10, hh - (env.stage ? 106 : 74), [0, nb], [0, 1]);
        P.text(ctx, 'P(Eₙ) = |cₙ|²', G.x, G.y - 12, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.hline(ctx, G, 0, { color: c.axis });
        const bw = G.w / nb;
        for (let n = 0; n < nb; n++) {
          const v = pr[n] || 0;
          ctx.fillStyle = c.purple;
          const x0 = G.x + n * bw + 2, y0 = G.Y(v);
          if (v > 0.002) { ctx.beginPath(); ctx.rect(x0, y0, Math.max(1, bw - 4), G.Y(0) - y0); ctx.fill(); }
          if (nb <= 10 || n % 2 === 0) P.text(ctx, String(st.system === 'well' ? n + 1 : n), x0 + (bw - 4) / 2, G.Y(0) + fs + 2, { size: fs - 1, color: c.fg3, align: 'center', font: P.fonts.mono(fs - 1) });
        }
        if (flash && flash.t > 0) P.text(ctx, flash.text, F.x + 8, F.y + F.h - 10, { size: fs + 1, color: c.fg, font: P.fonts.label(fs + 1), alpha: Math.min(1, flash.t) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const Eavg = pr.reduce((s, p, n) => s + p * E[n], 0), E2 = pr.reduce((s, p, n) => s + p * E[n] * E[n], 0);
        const used = pr.map((p, n) => p > 1e-4 ? n : -1).filter(n => n >= 0);
        let period = '—';
        if (used.length > 1 && !collapsed) { let g = 0; for (let i = 0; i < used.length; i++) for (let j = i + 1; j < used.length; j++) { const dE = Math.abs(E[used[j]] - E[used[i]]); g = g ? gcdReal(g, dE) : dE; } period = U.fmt(2 * PI / g, 3); }
        ro.set('t', U.fmt(st.t, 3)); ro.set('x', U.fmt(ex, 3)); ro.set('E', U.fmt(Eavg, 3)); ro.set('dE', U.fmt(Math.sqrt(Math.max(0, E2 - Eavg * Eavg)), 3)); ro.set('T', period);
      }
      return {
        frame(s) { if (env.stage) { if (s.T < sceneT) tBase = 0; sceneT = s.T; const tscale = st.system === 'well' ? (cfg.tscale || 0.05) : (cfg.tscale || 1.2); st.t = Math.max(0, sceneT - tBase) * st.speed * tscale; draw(); } },
        set(p, s) {
          if (env.stage && s) sceneT = Math.max(sceneT, s.cues && s.cues[s.cue] !== undefined ? s.cues[s.cue] : s.T);
          if (p.measureX || p.t !== undefined) tBase = sceneT;
          if (p.system) { st.system = p.system; setup(); }
          if (p.coeffs) { coeffs = p.coeffs.map(c => c.slice()); while (coeffs.length < st.nmax) coeffs.push([0, 0]); collapsed = null; }
          if (p.t !== undefined) st.t = p.t;
          if (p.play !== undefined) st.playing = p.play;
          if (p.show) st.show = p.show;
          if (p.measureE) measureE();
          if (p.measureX) measureX();
        }
      };
    }
  });
  function gcdReal(a, b) { for (let i = 0; i < 60 && b > 1e-6 * a; i++) { const r = a % b; a = b; b = r; } return a; }

  // ======================================================================
  // transmission — T(E) and R(E) for piecewise-constant potentials, plus ψ at a chosen energy
  // cfg: { preset: 'barrier'|'step'|'well'|'delta'|'double', V0, a, E }
  // ======================================================================
  QM.sim('transmission', {
    title: 'Transmission and reflection',
    tag: 'SCATTERING STATES',
    mount(env, cfg) {
      const list = cfg.presets || ['barrier', 'step', 'well', 'delta', 'double'];
      const st = { preset: cfg.preset || list[0], V0: cfg.V0 !== undefined ? cfg.V0 : 1, a: cfg.a !== undefined ? cfg.a : 2, E: cfg.E !== undefined ? cfg.E : 0.6, t: 0 };
      const pieces = () => {
        const V0 = st.V0, a = st.a;
        switch (st.preset) {
          case 'step': return { Vleft: 0, steps: [{ x: 0, V: V0 }], draw: x => (x > 0 ? V0 : 0) };
          case 'well': return { Vleft: 0, steps: [{ x: 0, V: -V0 }, { x: a, V: 0 }], draw: x => (x > 0 && x < a ? -V0 : 0) };
          case 'delta': return { Vleft: 0, deltas: [{ x: 0, alpha: V0 }], draw: () => 0, delta: true };
          case 'double': return { Vleft: 0, steps: [{ x: 0, V: V0 }, { x: 0.5, V: 0 }, { x: 0.5 + a, V: V0 }, { x: 1 + a, V: 0 }], draw: x => ((x > 0 && x < 0.5) || (x > 0.5 + a && x < 1 + a) ? V0 : 0) };
          default: return { Vleft: 0, steps: [{ x: 0, V: V0 }, { x: a, V: 0 }], draw: x => (x > 0 && x < a ? V0 : 0) };
        }
      };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      if (!env.stage) {
        if (list.length > 1) UI.seg(ctl, { label: 'Potential', options: list.map(k => [k, { barrier: 'Barrier', step: 'Step', well: 'Well', delta: 'Delta', double: 'Double barrier' }[k]]), value: st.preset, onChange: v => { st.preset = v; } });
        UI.slider(ctl, { label: 'Strength $V_0$ (or $\\alpha$)', min: 0.1, max: 4, step: 0.05, value: st.V0, onInput: v => { st.V0 = v; } });
        UI.slider(ctl, { label: 'Width $a$', min: 0.2, max: 6, step: 0.05, value: st.a, onInput: v => { st.a = v; } });
        UI.slider(ctl, { label: 'Energy $E$', min: 0.02, max: 4, step: 0.005, value: st.E, onInput: v => { st.E = v; } });
        UI.msg(ctl, 'Top: $T(E)$ and $R(E)$ over a range of energies, with your energy marked. Bottom: the stationary state at that energy, for a wave sent in from the left.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'T', label: 'T' }, { key: 'R', label: 'R' }, { key: 'sum', label: 'T + R' }, { key: 'k', label: 'k (left)' }]);
      if (!env.stage) UI.legend(env.legendEl, [{ label: '$T(E)$', color: QM.col('teal') }, { label: '$R(E)$', color: QM.col('coral') }, { label: '$|\\psi|^2$ colored by phase', color: P.phaseColor(1, env.mode()) }]);
      env.loop(dt => { st.t += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        const pc = pieces();
        const Emax = cfg.Emax || 4;
        const F = P.frame(env.stage ? 70 : 40, 16, w - (env.stage ? 100 : 60), hh * 0.36, [0, Emax], [0, 1.05]);
        P.grid(ctx, F, c, { font: fs, yticks: [0, 0.5, 1], nx: 8, xlabel: 'E' });
        const n = 400, Es = new Float64Array(n), Ts = new Float64Array(n), Rs = new Float64Array(n);
        for (let i = 0; i < n; i++) { Es[i] = Emax * (i + 0.5) / n; const r = N.scatter(pc, Es[i]); Ts[i] = r.T; Rs[i] = r.R; }
        P.path(ctx, F, Es, Rs, { color: c.coral, width: 2 });
        P.path(ctx, F, Es, Ts, { color: c.teal, width: 2.5 });
        if (!pc.delta && st.preset !== 'well') P.vline(ctx, F, st.V0, { color: c.fg3, width: 1 });
        const r = N.scatter(pc, st.E);
        P.vline(ctx, F, st.E, { color: c.gold, width: 1.5 });
        P.dot(ctx, F.X(st.E), F.Y(r.T), { r: 5, color: c.teal, ring: c.bg });
        P.dot(ctx, F.X(st.E), F.Y(r.R), { r: 5, color: c.coral, ring: c.bg });
        // wavefunction panel
        const G = P.frame(F.x, F.y + F.h + (env.stage ? 70 : 48), F.w, hh - F.h - (env.stage ? 140 : 100), [-8, 10], [-0.3, 4.6]);
        const xs = N.linspace(-8, 10, 600), re = new Float64Array(600), im = new Float64Array(600), Vd = new Float64Array(600);
        const om = st.E * st.t * 1.5;
        for (let i = 0; i < 600; i++) { const z = r.psi(xs[i]); const cr = Math.cos(-om), ci = Math.sin(-om); re[i] = z.re * cr - z.im * ci; im[i] = z.re * ci + z.im * cr; Vd[i] = pc.draw(xs[i]); }
        const vsc = 1.0 / Math.max(1, Math.abs(st.V0));
        P.potential(ctx, G, xs, Vd.map(v => v * vsc + 0), c, { alpha: 0.45, offset: 0 });
        if (pc.delta) { P.vline(ctx, G, 0, { color: c.potentialLine, width: 3, y0: 0, y1: 2.2 }); }
        P.phaseArea(ctx, G, xs, re, im, { mode: mode, scale: 1, outlineColor: c.fg, base: 0 });
        P.hline(ctx, G, st.E * vsc, { color: c.gold, width: 1 });
        P.text(ctx, 'ψ at E = ' + U.fmt(st.E, 3), G.x + 4, G.y + 10, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('T', U.fmt(r.T, 4)); ro.set('R', U.fmt(r.R, 4)); ro.set('sum', U.fmt(r.T + r.R, 4)); ro.set('k', U.fmt(Math.sqrt(2 * st.E), 3));
      }
      return { set(p) { ['preset', 'V0', 'a', 'E'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); } };
    }
  });

  // ======================================================================
  // fourier — build a wave packet from plane waves; see the width trade-off
  // cfg: { mode: 'packet'|'series', k0, sigmaK, count, target: 'step'|'triangle'|'spike' (series mode) }
  // ======================================================================
  QM.sim('fourier', {
    title: 'Building a wave packet',
    tag: 'FOURIER ANALYSIS',
    mount(env, cfg) {
      const st = { mode: cfg.mode || 'packet', k0: cfg.k0 !== undefined ? cfg.k0 : 5, sk: cfg.sigmaK || 1, count: cfg.count || 41, target: cfg.target || 'triangle', terms: cfg.terms || 5, t: 0, animate: !!cfg.animate };
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      let sk_, sc_, k0_, tg_, tm_;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Mode', options: [['packet', 'Wave packet'], ['series', 'Fourier series in a box']], value: st.mode, onChange: v => { st.mode = v; sync(); } });
        k0_ = UI.slider(ctl, { label: 'Central wave number $k_0$', min: 0, max: 10, step: 0.1, value: st.k0, onInput: v => { st.k0 = v; } });
        sk_ = UI.slider(ctl, { label: 'Spread $\\sigma_k$', min: 0.1, max: 4, step: 0.02, value: st.sk, onInput: v => { st.sk = v; } });
        sc_ = UI.slider(ctl, { label: 'Number of plane waves', min: 3, max: 201, step: 2, value: st.count, fmt: v => String(v), onInput: v => { st.count = v; } });
        tg_ = UI.seg(ctl, { label: 'Target function', options: [['triangle', 'Tent'], ['step', 'Plateau'], ['spike', 'Narrow spike']], value: st.target, onChange: v => { st.target = v; } });
        tm_ = UI.slider(ctl, { label: 'Terms kept', min: 1, max: 60, step: 1, value: st.terms, fmt: v => String(v), onInput: v => { st.terms = v; } });
        UI.toggle(ctl, { label: 'Let it move ($\\omega = k^2/2$)', value: st.animate, onChange: v => { st.animate = v; st.t = 0; } });
      }
      function sync() { if (!sk_) return; [k0_, sk_, sc_].forEach(s => { s.el.hidden = st.mode !== 'packet'; }); [tg_, tm_].forEach(s => { s.el.hidden = st.mode !== 'series'; }); }
      sync();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'sx', label: '$\\sigma_x$' }, { key: 'sk', label: '$\\sigma_k$' }, { key: 'prod', label: '$\\sigma_x\\sigma_k$' }, { key: 'err', label: 'series error' }]);
      env.loop(dt => { if (st.animate) st.t += dt; draw(); });
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 18 : 12;
        if (st.mode === 'packet') {
          const kmin = Math.max(-2, st.k0 - 4.5 * st.sk), kmax = st.k0 + 4.5 * st.sk;
          const K = P.frame(env.stage ? 70 : 40, 18, w - (env.stage ? 100 : 60), hh * 0.3, [st.k0 - 5, st.k0 + 5], [0, 1.1]);
          P.grid(ctx, K, c, { font: fs, yticks: [0], ylabels: false, xlabel: 'k' });
          // discrete amplitudes
          const M = st.count, ks = [], as = [];
          for (let j = 0; j < M; j++) { const k = kmin + (kmax - kmin) * j / (M - 1); ks.push(k); as.push(Math.exp(-(k - st.k0) * (k - st.k0) / (4 * st.sk * st.sk))); }
          ks.forEach((k, j) => { ctx.strokeStyle = c.sky; ctx.lineWidth = M > 80 ? 1 : 2; ctx.beginPath(); ctx.moveTo(K.X(k), K.Y(0)); ctx.lineTo(K.X(k), K.Y(as[j])); ctx.stroke(); });
          P.fn(ctx, K, k => Math.exp(-(k - st.k0) * (k - st.k0) / (4 * st.sk * st.sk)), { color: c.fg3, width: 1.5 });
          P.text(ctx, 'amplitude of each plane wave  A(k)', K.x + 4, K.y + 8, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
          // sum in x
          const L = 40, X = P.frame(K.x, K.y + K.h + (env.stage ? 70 : 46), K.w, hh - K.h - (env.stage ? 140 : 100), [-L / 2, L / 2], [-1.15, 1.15]);
          P.grid(ctx, X, c, { font: fs, yticks: [0], ylabels: false, xlabel: 'x' });
          const n = 900, xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
          const dk = (kmax - kmin) / (M - 1);
          let mx = 0;
          for (let i = 0; i < n; i++) {
            const x = -L / 2 + L * i / (n - 1); xs[i] = x;
            let r = 0, m = 0;
            for (let j = 0; j < M; j++) { const ph = ks[j] * x - 0.5 * ks[j] * ks[j] * st.t; r += as[j] * Math.cos(ph) * dk; m += as[j] * Math.sin(ph) * dk; }
            re[i] = r; im[i] = m; mx = Math.max(mx, Math.hypot(r, m));
          }
          for (let i = 0; i < n; i++) { re[i] /= mx; im[i] /= mx; }
          const env_ = xs.map((x, i) => Math.hypot(re[i], im[i]));
          P.path(ctx, X, xs, env_, { color: c.fg3, width: 1.2 });
          P.path(ctx, X, xs, re, { color: c.purple, width: 2 });
          // σx from the plotted |ψ|² of the central copy (within half a repeat length of the packet center)
          const rep = 2 * PI / dk;
          let w0 = 0, m1 = 0, m2 = 0, cx = 0, cw = 0;
          for (let i = 0; i < n; i++) { const p = re[i] * re[i] + im[i] * im[i]; cx += p * xs[i]; cw += p; }
          cx = cw ? cx / cw : 0;
          for (let i = 0; i < n; i++) { if (Math.abs(xs[i] - cx) > rep / 2) continue; const p = re[i] * re[i] + im[i] * im[i]; w0 += p; m1 += p * xs[i]; m2 += p * xs[i] * xs[i]; }
          const mu = w0 ? m1 / w0 : 0, sx = w0 ? Math.sqrt(Math.max(0, m2 / w0 - mu * mu)) : 0;
          ro.set('sx', U.fmt(sx, 3)); ro.set('sk', U.fmt(st.sk, 3)); ro.set('prod', U.fmt(sx * st.sk, 3)); ro.set('err', '—');
          P.text(ctx, 'sum of the plane waves  Re ψ(x)', X.x + 4, X.y + 8, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
          if (rep < L / 2) P.text(ctx, 'Few waves: the packet repeats every 2π/Δk = ' + U.fmt(rep, 2), X.x + X.w, X.y + X.h - 8, { size: fs, color: c.gold, align: 'right', font: P.fonts.label(fs) });
        } else {
          const f = st.target === 'step' ? (x => (x > 0.3 && x < 0.7 ? 1 : 0)) : st.target === 'spike' ? (x => Math.exp(-Math.pow((x - 0.4) / 0.03, 2))) : (x => Math.max(0, 1 - Math.abs(x - 0.5) / 0.35));
          const xs = N.linspace(0, 1, 500), dx = xs[1] - xs[0];
          const cs = [];
          for (let n = 1; n <= 60; n++) cs.push(N.trapz(xs.map(x => f(x) * Math.SQRT2 * Math.sin(n * PI * x)), dx));
          const approx = xs.map(x => { let s = 0; for (let n = 1; n <= st.terms; n++) s += cs[n - 1] * Math.SQRT2 * Math.sin(n * PI * x); return s; });
          const top = st.target === 'spike' ? 1.2 : 1.25;
          const X = P.frame(env.stage ? 70 : 40, 18, w - (env.stage ? 100 : 60), hh * 0.5, [0, 1], [-0.3, top]);
          P.grid(ctx, X, c, { font: fs, yticks: [0, 1], xlabel: 'x / a' });
          P.path(ctx, X, xs, xs.map(f), { color: c.fg3, width: 2 });
          P.path(ctx, X, xs, approx, { color: c.purple, width: 2.5 });
          const cmax = Math.max(0.05, ...cs.map(Math.abs)) * 1.15;
          const B = P.frame(X.x, X.y + X.h + (env.stage ? 70 : 52), X.w, hh - X.h - (env.stage ? 150 : 112), [0, 30], [-cmax, cmax]);
          P.grid(ctx, B, c, { font: fs, yticks: [0], xlabel: 'n' });
          for (let n = 1; n <= 30; n++) { const v = cs[n - 1]; ctx.fillStyle = n <= st.terms ? c.purple : c.fg3; ctx.globalAlpha = n <= st.terms ? 1 : 0.4; const y0 = B.Y(0), y1 = B.Y(v); ctx.fillRect(B.X(n - 0.4), Math.min(y0, y1), Math.max(1, B.X(0.8) - B.X(0)), Math.abs(y1 - y0)); }
          ctx.globalAlpha = 1;
          P.text(ctx, 'coefficients  cₙ = ⟨ψₙ|f⟩', B.x + 4, B.y + 6, { size: fs, color: c.fg2, font: P.fonts.label(fs) });
          let err = 0; xs.forEach((x, i) => { err += Math.pow(f(x) - approx[i], 2) * dx; });
          ro.set('sx', '—'); ro.set('sk', '—'); ro.set('prod', '—'); ro.set('err', U.fmt(Math.sqrt(err), 4));
        }
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      return { set(p) { Object.keys(p).forEach(k => { if (k in st) st[k] = p[k]; }); sync(); } };
    }
  });

  // ======================================================================
  // twolevel — Bloch sphere for spin-1/2 / any two-level system
  // cfg: { field: {x,y,z} (precession vector Ω), theta, phi, rotating: {omega, B1, detuning}, measureAxis, trail }
  // ======================================================================
  QM.sim('twolevel', {
    title: 'Two-level system on the Bloch sphere',
    tag: 'SPIN ONE-HALF',
    mount(env, cfg) {
      const st = {
        state: N.spin.fromBloch(cfg.theta !== undefined ? cfg.theta : 0.9, cfg.phi || 0),
        Om: Object.assign({ x: 0, y: 0, z: 1 }, cfg.field || {}),
        mode: cfg.mode || 'static', // 'static' | 'rabi' | 'adiabatic'
        detune: cfg.detuning || 0, rabi: cfg.rabi || 0.6, w0: cfg.w0 || 3,
        playing: cfg.autoplay !== false, speed: cfg.speed || 1, t: 0, view: { yaw: cfg.yaw || -0.6, pitch: cfg.pitch || 0.35 },
        axis: cfg.measureAxis || 'z', counts: { up: 0, down: 0 }, trailOn: cfg.trail !== false
      };
      const trail = [];
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Hamiltonian', options: [['static', 'Static field'], ['rabi', 'Driven (rotating frame)']], value: st.mode, onChange: v => { st.mode = v; trail.length = 0; } });
        UI.slider(ctl, { label: 'Field tilt from $z$', min: 0, max: PI, step: 0.01, value: Math.acos(st.Om.z / Math.max(1e-9, Math.hypot(st.Om.x, st.Om.y, st.Om.z))), fmt: v => (v / PI).toFixed(2) + 'π', onInput: v => { const m = Math.hypot(st.Om.x, st.Om.y, st.Om.z) || 1; st.Om = { x: m * Math.sin(v), y: 0, z: m * Math.cos(v) }; trail.length = 0; } });
        UI.slider(ctl, { label: 'Field strength $|\\Omega|$', min: 0.1, max: 4, step: 0.05, value: Math.hypot(st.Om.x, st.Om.y, st.Om.z), onInput: v => { const m = Math.hypot(st.Om.x, st.Om.y, st.Om.z) || 1; st.Om = { x: st.Om.x / m * v, y: st.Om.y / m * v, z: st.Om.z / m * v }; } });
        UI.slider(ctl, { label: 'Detuning $\\Delta$ (driven)', min: -3, max: 3, step: 0.05, value: st.detune, onInput: v => { st.detune = v; trail.length = 0; } });
        UI.slider(ctl, { label: 'Rabi frequency $\\Omega_R$ (driven)', min: 0.05, max: 2, step: 0.05, value: st.rabi, onInput: v => { st.rabi = v; trail.length = 0; } });
        UI.seg(ctl, { label: 'Measure along', options: [['z', 'z'], ['x', 'x'], ['y', 'y']], value: st.axis, onChange: v => { st.axis = v; st.counts = { up: 0, down: 0 }; } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: st.playing ? 'Pause' : 'Play', kind: 'primary', onClick: () => { st.playing = !st.playing; bp.setLabel(st.playing ? 'Pause' : 'Play'); } });
        UI.button(row, { label: 'Measure', onClick: () => measure() });
        UI.button(row, { label: 'Reset', icon: 'reset', onClick: () => { st.state = N.spin.fromBloch(cfg.theta !== undefined ? cfg.theta : 0.9, cfg.phi || 0); st.t = 0; trail.length = 0; st.counts = { up: 0, down: 0 }; } });
        UI.msg(ctl, 'Drag the sphere to rotate the view.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'pz', label: 'P(up along z)' }, { key: 'pa', label: 'P(up along axis)' }, { key: 'counts', label: 'measured up : down' }, { key: 't', label: 'time' }]);
      const axisVec = () => ({ x: { x: 1, y: 0, z: 0 }, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } })[st.axis];
      function measure() {
        const n = axisVec(), p = N.spin.probUp(st.state, n), up = Math.random() < p;
        st.state = N.spin.collapse(n, up); trail.length = 0;
        if (up) st.counts.up++; else st.counts.down++;
      }
      let drag = null;
      cv.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: st.view.yaw, pitch: st.view.pitch }; cv.canvas.setPointerCapture(e.pointerId); });
      cv.canvas.addEventListener('pointermove', e => { if (!drag) return; st.view.yaw = drag.yaw + (e.clientX - drag.x) * 0.01; st.view.pitch = U.clamp(drag.pitch + (e.clientY - drag.y) * 0.01, -1.4, 1.4); });
      cv.canvas.addEventListener('pointerup', () => { drag = null; });
      const field = () => st.mode === 'rabi' ? { x: st.rabi, y: 0, z: st.detune } : st.Om;
      // On the stage the state is a function of scene time: evolve exactly from the last change.
      let base = { state: st.state.slice(), T: 0 }, sceneT = 0;
      const rebase = () => { base = { state: st.state.slice(), T: sceneT }; trail.length = 0; };
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) {
          const h_ = dt * st.speed;
          st.state = N.spin.evolve(st.state, field(), h_);
          st.t += h_;
          if (st.trailOn) { trail.push(N.spin.bloch(st.state)); if (trail.length > 900) trail.shift(); }
        }
        draw();
      });
      function proj(v) {
        const cy = Math.cos(st.view.yaw), sy = Math.sin(st.view.yaw), cp = Math.cos(st.view.pitch), sp = Math.sin(st.view.pitch);
        // physics axes: z up, x toward viewer-left, y to the right
        const X = v.x * cy - v.y * sy, Y = v.x * sy + v.y * cy, Z = v.z;
        const depth = X * cp + Z * sp; // toward viewer
        return { u: Y, v: Z * cp - X * sp, d: depth };
      }
      function draw() {
        const c = env.colors(), mode = env.mode();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = env.stage ? 20 : 13;
        const R = Math.min(w * 0.6, hh) * 0.38, cx = env.stage ? w * 0.4 : w * 0.42, cy = hh * 0.52;
        const S = p => [cx + p.u * R, cy - p.v * R];
        // sphere outline + equator + meridian
        ctx.strokeStyle = c.axis; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke();
        const ring = (fn, col, wdt) => { ctx.beginPath(); let first = true, prevFront = null; for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * PI; const p = proj(fn(a)); const [x, y] = S(p); const front = p.d >= 0; if (first || front !== prevFront) { ctx.stroke(); ctx.beginPath(); ctx.globalAlpha = front ? 0.9 : 0.3; ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); prevFront = front; } ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.stroke(); ctx.globalAlpha = 1; };
        ctx.strokeStyle = c.grid;
        ring(a => ({ x: Math.cos(a), y: Math.sin(a), z: 0 }), c.axis, 1);
        ring(a => ({ x: Math.cos(a), y: 0, z: Math.sin(a) }), c.grid, 1);
        // axes
        const axes = [[{ x: 0, y: 0, z: 1.25 }, 'z', c.fg2], [{ x: 1.25, y: 0, z: 0 }, 'x', c.fg2], [{ x: 0, y: 1.25, z: 0 }, 'y', c.fg2]];
        axes.forEach(([v, lab, col]) => { const [x, y] = S(proj(v)), [x0, y0] = S(proj({ x: -v.x, y: -v.y, z: -v.z })); ctx.strokeStyle = c.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); P.text(ctx, lab, x + 6, y - 6, { size: fs, color: col, font: P.fonts.mono(fs) }); });
        P.text(ctx, '|↑⟩', S(proj({ x: 0, y: 0, z: 1 }))[0] + 10, S(proj({ x: 0, y: 0, z: 1 }))[1] + 4, { size: fs, color: c.fg3, font: P.fonts.mono(fs) });
        P.text(ctx, '|↓⟩', S(proj({ x: 0, y: 0, z: -1 }))[0] + 10, S(proj({ x: 0, y: 0, z: -1 }))[1] + 4, { size: fs, color: c.fg3, font: P.fonts.mono(fs) });
        // field vector
        const f = field(), fm = Math.hypot(f.x, f.y, f.z) || 1;
        const fv = { x: f.x / fm * 1.15, y: f.y / fm * 1.15, z: f.z / fm * 1.15 };
        const [fx, fy] = S(proj(fv));
        P.arrow(ctx, cx, cy, fx, fy, { color: c.gold, width: env.stage ? 3 : 2.2 });
        P.text(ctx, st.mode === 'rabi' ? 'Ω (effective)' : 'Ω', fx + 8, fy, { size: fs, color: c.gold, font: P.fonts.label(fs) });
        // trail
        if (trail.length > 1) { ctx.lineWidth = 2; for (let i = 1; i < trail.length; i++) { const a = proj(trail[i - 1]), b = proj(trail[i]); ctx.strokeStyle = c.teal; ctx.globalAlpha = (0.15 + 0.85 * i / trail.length) * (b.d >= 0 ? 1 : 0.4); ctx.beginPath(); ctx.moveTo(...S(a)); ctx.lineTo(...S(b)); ctx.stroke(); } ctx.globalAlpha = 1; }
        // state vector
        const b = N.spin.bloch(st.state);
        const [sx, sy] = S(proj(b));
        P.arrow(ctx, cx, cy, sx, sy, { color: c.purple, width: env.stage ? 4 : 3 });
        P.dot(ctx, sx, sy, { r: env.stage ? 7 : 5, color: c.purple, ring: c.bg });
        // probability bars
        const n = axisVec(), pa = N.spin.probUp(st.state, n), pz = N.spin.probUp(st.state, { x: 0, y: 0, z: 1 });
        const bx = env.stage ? w * 0.78 : w * 0.8, bw = env.stage ? 54 : 34, bh = hh * 0.55, by = hh * 0.2;
        [['↑ ' + st.axis, pa, c.purple], ['↓ ' + st.axis, 1 - pa, c.sky]].forEach(([lab, v, col], i) => {
          const x0 = bx + i * (bw + 18);
          ctx.fillStyle = c.grid; ctx.fillRect(x0, by, bw, bh);
          ctx.fillStyle = col; ctx.fillRect(x0, by + bh * (1 - v), bw, bh * v);
          P.text(ctx, lab, x0 + bw / 2, by + bh + fs + 6, { size: fs, color: c.fg2, align: 'center', font: P.fonts.mono(fs) });
          P.text(ctx, U.fmt(v, 2), x0 + bw / 2, by - 10, { size: fs, color: c.fg, align: 'center', font: P.fonts.mono(fs) });
        });
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        ro.set('pz', U.fmt(pz, 3)); ro.set('pa', U.fmt(pa, 3)); ro.set('counts', st.counts.up + ' : ' + st.counts.down); ro.set('t', U.fmt(st.t, 2));
      }
      return {
        frame(s) {
          if (!env.stage) return;
          sceneT = s.T;
          if (sceneT < base.T) base = { state: base.state, T: 0 };
          const tt = (sceneT - base.T) * st.speed;
          st.state = N.spin.evolve(base.state, field(), tt);
          st.t = tt;
          trail.length = 0;
          if (st.trailOn) { const n = 160, span = Math.min(tt, 2 * Math.PI / Math.max(0.2, Math.hypot(field().x, field().y, field().z)) * 1.05); for (let i = 0; i <= n; i++) trail.push(N.spin.bloch(N.spin.evolve(base.state, field(), tt - span + span * i / n))); }
          draw();
        },
        set(p, s) {
          if (env.stage && s) sceneT = Math.max(sceneT, s.cues && s.cues[s.cue] !== undefined ? s.cues[s.cue] : s.T);
          if (env.stage) { st.state = N.spin.evolve(base.state, field(), (sceneT - base.T) * st.speed); }
          if (p.field) { st.Om = Object.assign({ x: 0, y: 0, z: 0 }, p.field); trail.length = 0; }
          if (p.theta !== undefined || p.phi !== undefined) { st.state = N.spin.fromBloch(p.theta || 0, p.phi || 0); trail.length = 0; }
          if (p.mode) { st.mode = p.mode; trail.length = 0; }
          if (p.detuning !== undefined) st.detune = p.detuning;
          if (p.rabi !== undefined) st.rabi = p.rabi;
          if (p.axis) st.axis = p.axis;
          if (p.measure) measure();
          if (p.play !== undefined) st.playing = p.play;
          if (p.yaw !== undefined) st.view.yaw = p.yaw;
          if (env.stage) rebase();
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
