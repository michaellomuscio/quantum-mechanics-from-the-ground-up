/* Part III, Unit 6, lessons 6.6 to 6.10 (edition 2): simulations.
   q6bHelium   variational helium-like ion: both electrons in a 1s orbital of trial charge ζ around a nucleus of charge Z.
               Shows <H>(ζ) against the measured energy, one electron's radial density, and the three energy pieces. */
(function () {
  'use strict';
  const QM = (typeof window !== 'undefined' ? window : globalThis).QM, P = QM.plot, UI = QM.ui, U = QM.u;
  const minus = s => String(s).replace(/-/g, '−');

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
  // Stage script: cfg.script = [{ at: cue, delay, dur, key: value, ... }]. Entries apply in order once their cue
  // (plus delay) has begun; numbers tween from the previous value over dur seconds, anything else switches. Pure in s.
  function scripted(base, script, s) {
    const st = Object.assign({}, base);
    (script || []).forEach(e => {
      if (e.at > s.cue) return;
      const start = (s.cues[e.at] === undefined ? 0 : s.cues[e.at]) + (e.delay || 0);
      if (s.T < start) return;
      const u = U.easeInOut((s.T - start) / (e.dur || 0.001));
      Object.keys(e).forEach(k => {
        if (k === 'at' || k === 'dur' || k === 'delay') return;
        const v = e[k];
        if (typeof v === 'number' && typeof st[k] === 'number' && e.dur) st[k] = st[k] + (v - st[k]) * u;
        else st[k] = v;
      });
    });
    return st;
  }
  const sizes = env => (env.stage ? { fs: 17, lw: 2.8, thin: 1.6, dot: 6 } : { fs: 12, lw: 2.2, thin: 1.2, dot: 4.5 });
  function lab(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.label(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function mono(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.mono(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }

  // ======================================================================
  // q6bHelium — the screened-charge trial for a two-electron ion.
  //   <T> = 2ζ² Ry, <V_nucleus> = −4Zζ Ry, <V_ee> = (5/4)ζ Ry, so <H>(ζ) = (2ζ² − 4Zζ + 5ζ/4) Ry;
  //   best ζ = Z − 5/16 and <H>min = −2(Z − 5/16)² Ry. Measured totals are sums of NIST ionization energies.
  // cfg: { Z: 1..4 (default 2), zeta (default Z), best: true starts at the optimum, script (stage), ions: [Z, ...] }
  // set({ Z, zeta, findMin, unscreened })
  // ======================================================================
  const RY = 13.605693;
  const ION = {
    1: { name: 'H⁻', label: 'H$^-$', meas: -14.352, one: 'H' },
    2: { name: 'He', label: 'He', meas: -79.005, one: 'He⁺' },
    3: { name: 'Li⁺', label: 'Li$^+$', meas: -198.094, one: 'Li²⁺' },
    4: { name: 'Be²⁺', label: 'Be$^{2+}$', meas: -371.615, one: 'Be³⁺' }
  };
  const heE = (Z, z) => RY * (2 * z * z - 4 * Z * z + 1.25 * z);
  QM.sim('q6bHelium', {
    title: 'Variational helium',
    tag: 'VARIATIONAL METHOD',
    mount(env, cfg) {
      const ions = cfg.ions || [1, 2, 3, 4];
      const Z0 = cfg.Z || 2;
      const st = { Z: Z0, zeta: cfg.zeta !== undefined ? cfg.zeta : (cfg.best ? Z0 - 5 / 16 : Z0) };
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const ctl = env.controls;
      let cz = null, cZ = null;
      const zmax = Z => Z + 0.6;
      if (!env.stage) {
        if (ions.length > 1) cZ = UI.seg(ctl, { label: 'Nucleus', options: ions.map(k => [k, ION[k].label + ' ($Z = ' + k + '$)']), value: st.Z, onChange: v => { st.Z = +v; st.zeta = st.Z - 5 / 16; syncSlider(); } });
        cz = UI.slider(ctl, { label: 'Trial charge $\\zeta$', min: 0.1, max: zmax(st.Z), step: 0.0025, value: st.zeta, fmt: v => v.toFixed(3), onInput: v => { st.zeta = v; } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Jump to the minimum', kind: 'primary', onClick: () => { st.zeta = st.Z - 5 / 16; cz.set(st.zeta, true); } });
        UI.button(row, { label: 'Unscreened, ζ = Z', onClick: () => { st.zeta = st.Z; cz.set(st.zeta, true); } });
        UI.msg(ctl, 'Both electrons sit in the orbital $\\phi_\\zeta \\propto e^{-\\zeta r/a}$, while the nucleus keeps its true charge $Z$. Energies in eV, with $1\\ \\text{Ry} = 13.606$ eV; $r$ in Bohr radii. Measured energies are the sums of the two ionization energies.');
      }
      function syncSlider() { if (!cz) return; cz.input.max = String(zmax(st.Z)); cz.set(st.zeta, true); }
      const ro = UI.readouts(env.readoutsEl, [
        { key: 'z', label: 'trial charge $\\zeta$' }, { key: 'T', label: 'kinetic $\\langle T\\rangle$' }, { key: 'Vn', label: 'nucleus $\\langle V_{\\text{nuc}}\\rangle$' },
        { key: 'Vee', label: 'repulsion $\\langle V_{ee}\\rangle$' }, { key: 'H', label: '$\\langle H\\rangle(\\zeta)$' }, { key: 'best', label: 'best $\\zeta = Z - \\tfrac{5}{16}$' },
        { key: 'bestE', label: 'best $\\langle H\\rangle$' }, { key: 'meas', label: 'measured' }, { key: 'err', label: 'error of best' }, { key: 'bound', label: 'shows binding?' }
      ]);
      env.loop(() => { if (!env.stage) draw(); });

      function draw() {
        stageFit(cv, env);
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs;
        const Z = st.Z, z = st.zeta, zb = Z - 5 / 16, I = ION[Z];
        const top = Math.round(fs * 2.6), bot = Math.round(fs * (env.stage ? 4.6 : 3.8)), padL = Math.round(fs * 4.4);
        const wide = w / hh >= 1.3;
        let RA, RB, RC;
        if (wide) {
          const split = Math.round(w * 0.55), rx = split + Math.round(fs * 4.4), rw = w - rx - Math.round(fs * 1.4);
          const gap = Math.round(fs * 5.6), h2 = Math.round((hh - top - bot - gap) / 2);
          RA = { x: padL, y: top, w: split - padL - fs, h: hh - top - bot };
          RB = { x: rx, y: top, w: rw, h: h2 };
          RC = { x: rx, y: top + h2 + gap, w: rw, h: h2 };
        } else {
          const gap = Math.round(fs * 5.6), h3 = Math.round((hh - top - bot - 2 * gap) / 3);
          RA = { x: padL, y: top, w: w - padL - fs * 1.4, h: h3 };
          RB = { x: padL, y: top + h3 + gap, w: w - padL - fs * 1.4, h: h3 };
          RC = { x: padL, y: top + 2 * (h3 + gap), w: w - padL - fs * 1.4, h: h3 };
        }
        // ----- <H>(ζ) -----
        const zlo = Math.max(0.1, zb - 0.55), zhi = Z + 0.25;
        const Em = I.meas, E1 = -Z * Z * RY;
        const ylo = Em - 1.8, yhi = Math.max(heE(Z, zlo), heE(Z, zhi)) + 0.5;
        const F = P.frame(RA.x, RA.y, RA.w, RA.h, [zlo, zhi], [ylo, yhi]);
        P.grid(ctx, F, c, { font: fs, ny: 5, nx: 5, fmtY: v => minus(String(+v.toFixed(1))), fmtX: v => String(+v.toFixed(2)) });
        lab(ctx, '⟨H⟩ (eV) for ' + I.name + ', nuclear charge Z = ' + Z, F.x - padL + fs * 0.4, F.y - Math.round(fs * 0.9), fs + 1, c.fg2);
        mono(ctx, 'trial charge ζ', F.x + F.w / 2, F.y + F.h + fs * 2.7, fs - 1, c.fg3, 'center');
        // measured energy, and the threshold for losing one electron when it is in view
        P.hline(ctx, F, Em, { color: c.teal, width: S.thin + 0.6 });
        mono(ctx, 'measured ' + minus(Em.toFixed(Math.abs(Em) < 100 ? 2 : 1)), F.x + F.w - 4, F.Y(Em) + fs * 1.25, fs - 1, c.teal, 'right');
        if (E1 > ylo && E1 < yhi) {
          P.hline(ctx, F, E1, { color: c.coral, width: S.thin });
          mono(ctx, I.one + ' + free electron ' + minus(E1.toFixed(2)), F.x + 6, F.Y(E1) - fs * 0.5, fs - 1, c.coral, 'left');
        }
        const zs = [], hs = [];
        for (let i = 0; i <= 240; i++) { const zz = zlo + (zhi - zlo) * i / 240; zs.push(zz); hs.push(heE(Z, zz)); }
        P.path(ctx, F, zs, hs, { color: c.purple, width: S.lw });
        // unscreened point (first-order estimate) and the best point
        P.dot(ctx, F.X(Z), F.Y(heE(Z, Z)), { r: S.dot, color: c.fg2, ring: c.bg });
        mono(ctx, 'ζ = Z: ' + minus(heE(Z, Z).toFixed(1)), F.X(Z) - fs * 0.6, F.Y(heE(Z, Z)) - fs * 0.8, fs - 1, c.fg2, 'right');
        P.dot(ctx, F.X(zb), F.Y(heE(Z, zb)), { r: S.dot + 1, color: c.gold, ring: c.bg });
        mono(ctx, 'best ' + minus(heE(Z, zb).toFixed(2)), F.X(zb) + fs * 0.9, F.Y(heE(Z, zb)) + fs * 1.3, fs - 1, c.gold, 'left');
        const Hz = heE(Z, z);
        if (z >= zlo && z <= zhi) {
          P.vline(ctx, F, z, { color: c.fg3, width: 1, y0: ylo, y1: Math.min(yhi, Hz) });
          if (Hz <= yhi) P.dot(ctx, F.X(z), F.Y(Hz), { r: S.dot + 1, color: c.purple, ring: c.bg });
        }
        // ----- radial density of one electron -----
        const rmax = 3.3 / zb, pk = 4 * Z * Math.exp(-2) * 1.18;
        const G = P.frame(RB.x, RB.y, RB.w, RB.h, [0, rmax], [0, pk]);
        P.grid(ctx, G, c, { font: fs, ny: 3, nx: 4, ylabels: false, fmtX: v => String(+v.toFixed(2)) });
        lab(ctx, 'one electron’s radial density', G.x, G.y - Math.round(fs * 0.9), fs + 1, c.fg2);
        mono(ctx, 'r (Bohr radii)', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const Pr = (r, q) => 4 * q * q * q * r * r * Math.exp(-2 * q * r);
        const rs = [], p0 = [], p1 = [];
        for (let i = 0; i <= 200; i++) { const r = rmax * i / 200; rs.push(r); p0.push(Pr(r, Z)); p1.push(Pr(r, Math.max(0.05, z))); }
        P.path(ctx, G, rs, p0, { color: c.fg3, width: S.thin });
        P.path(ctx, G, rs, p1, { color: c.purple, width: S.lw });
        mono(ctx, 'gray: ζ = Z', G.x + G.w - 4, G.y + fs * 1.1, fs - 1, c.fg3, 'right');
        mono(ctx, 'purple: ζ = ' + z.toFixed(3), G.x + G.w - 4, G.y + fs * 2.4, fs - 1, c.purple, 'right');
        // ----- the three pieces -----
        const T = 2 * z * z * RY, Vn = -4 * Z * z * RY, Vee = 1.25 * z * RY;
        const zz = zmax(Z), up = 2 * zz * zz * RY * 1.08, dn = -4 * Z * zz * RY * 1.08;
        const B = P.frame(RC.x, RC.y, RC.w, RC.h, [0, 4], [dn, up]);
        P.hline(ctx, B, 0, { color: c.axis, width: 1.4 });
        lab(ctx, 'the three pieces of ⟨H⟩ (eV)', B.x, B.y - Math.round(fs * 0.9), fs + 1, c.fg2);
        const bars = [['kinetic', T, c.teal], ['nucleus', Vn, c.coral], ['repulsion', Vee, c.gold], ['total', Hz, c.purple]];
        const bw = B.w / 4 * 0.5;
        bars.forEach(([name, v, col], i) => {
          const xc = B.X(i + 0.5), y0 = B.Y(0), y1 = B.Y(v);
          ctx.save(); ctx.fillStyle = col; ctx.fillRect(xc - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0)); ctx.restore();
          mono(ctx, minus(v.toFixed(1)), xc, v >= 0 ? y1 - fs * 0.45 : y1 + fs * 1.15, fs - 1, c.fg, 'center');
          mono(ctx, name, xc, v >= 0 ? y0 + fs * 1.2 : y0 - fs * 0.5, fs - 2, c.fg3, 'center');
        });
        if (env.stage) mono(ctx, I.name + '    ζ = ' + z.toFixed(3) + '    ⟨H⟩ = ' + minus(Hz.toFixed(2)) + ' eV    best ' + minus(heE(Z, zb).toFixed(2)) + '    measured ' + minus(Em.toFixed(2)), RA.x, hh - fs * 0.5, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const Eb = heE(Z, zb);
        ro.set('z', z.toFixed(4)); ro.set('T', T.toFixed(2) + ' eV'); ro.set('Vn', minus(Vn.toFixed(2)) + ' eV'); ro.set('Vee', Vee.toFixed(2) + ' eV');
        ro.set('H', minus(Hz.toFixed(2)) + ' eV'); ro.set('best', zb.toFixed(4)); ro.set('bestE', minus(Eb.toFixed(2)) + ' eV'); ro.set('meas', minus(Em.toFixed(2)) + ' eV');
        ro.set('err', '+' + (Eb - Em).toFixed(2) + ' eV, ' + (100 * (Eb - Em) / Math.abs(Em)).toFixed(1) + '%');
        ro.set('bound', Eb < E1 ? 'yes' : 'no');
      }
      return {
        set(p) {
          if (p.Z !== undefined && ION[p.Z]) { st.Z = p.Z; st.zeta = st.Z - 5 / 16; if (cZ) cZ.set(st.Z, true); syncSlider(); }
          if (p.zeta !== undefined) st.zeta = p.zeta;
          if (p.findMin) st.zeta = st.Z - 5 / 16;
          if (p.unscreened) st.zeta = st.Z;
          if (cz) cz.set(st.zeta, true);
        },
        frame(s) {
          if (cfg.script) {
            const base = { Z: Z0, zeta: cfg.zeta !== undefined ? cfg.zeta : (cfg.best ? Z0 - 5 / 16 : Z0) };
            const v = scripted(base, cfg.script, s);
            st.Z = ION[v.Z] ? v.Z : Z0;
            st.zeta = v.zeta === 'best' ? st.Z - 5 / 16 : v.zeta;
          }
          draw();
        }
      };
    }
  });
})();
