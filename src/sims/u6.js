/* Unit 6 simulations: perturbation, zeeman, variational, wkb, goldenRule.
   Also exposes QM.u6, the physics helpers shared by these sims and the Unit 6 lecture scenes.
   Natural units ħ = m = 1 unless a function says otherwise. No DOM work at load time. */
(function (root) {
  'use strict';
  const QM = root.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  const PI = Math.PI;
  const X = QM.u6 = {};

  // ======================================================================
  // small numerical helpers
  // ======================================================================
  function bisect(f, a, b, tol) {
    let fa = f(a);
    for (let i = 0; i < 200; i++) {
      const m = 0.5 * (a + b), fm = f(m);
      if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m;
      if (b - a < (tol || 1e-12)) break;
    }
    return 0.5 * (a + b);
  }
  function simpson(f, a, b, n) { n = n || 400; if (n % 2) n++; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
  // erf, Abramowitz and Stegun 7.1.26 (|error| < 1.5e-7)
  function erf(x) {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  X.bisect = bisect; X.simpson = simpson; X.erf = erf;
  // cell-averaged potential for piecewise-constant segments on the boundStates grid (h = (b - a)/(n + 1))
  function cellAvg(segs, h) {
    return x => {
      let s = 0;
      for (let i = 0; i < segs.length; i++) { const g = segs[i]; const lo = Math.max(g.a, x - h / 2), hi = Math.min(g.b, x + h / 2); if (hi > lo) s += g.v * (hi - lo); }
      return s / h;
    };
  }
  X.cellAvg = cellAvg;

  // ======================================================================
  // 1. Perturbed infinite well on [0, 1].  E1 = π²/2.  H' = λ E1 f(x).
  // ======================================================================
  const E1 = X.E1 = PI * PI / 2;
  const E0 = n => n * n * E1;
  X.wellKinds = {
    bump: { label: 'Bump', pos: true, x0: 0.5 },
    tilt: { label: 'Tilt', pos: false },
    ctilt: { label: 'Centered tilt', pos: false },
    step: { label: 'Half step', pos: false },
    delta: { label: 'Delta', pos: true, x0: 0.3 }
  };
  const BUMP_W = X.BUMP_W = 0.2;
  function segsOf(kind, x0) {
    if (kind === 'bump') return [{ a: Math.max(0, x0 - BUMP_W / 2), b: Math.min(1, x0 + BUMP_W / 2), v: 1 }];
    if (kind === 'step') return [{ a: 0.5, b: 1, v: 1 }];
    return null;
  }
  // shape f(x) at unit strength (for drawing)
  X.wellShape = function (kind, x0) {
    const s = segsOf(kind, x0);
    if (s) return x => (x >= s[0].a && x <= s[0].b ? 1 : 0);
    if (kind === 'tilt') return x => x;
    if (kind === 'ctilt') return x => x - 0.5;
    return () => 0;
  };
  // matrix element <m| f |n> between ψ_k = √2 sin(kπx)
  function Ik(k, u1, u2) { return k === 0 ? u2 - u1 : (Math.sin(k * PI * u2) - Math.sin(k * PI * u1)) / (k * PI); }
  function Jk(k) { return k === 0 ? 0.5 : ((k % 2 === 0 ? 1 : -1) - 1) / (k * k * PI * PI); }
  X.wellMel = function (kind, m, n, x0) {
    const s = segsOf(kind, x0);
    if (s) return Ik(m - n, s[0].a, s[0].b) - Ik(m + n, s[0].a, s[0].b);
    if (kind === 'tilt') return Jk(Math.abs(m - n)) - Jk(m + n);
    if (kind === 'ctilt') return Jk(Math.abs(m - n)) - Jk(m + n) - (m === n ? 0.5 : 0);
    if (kind === 'delta') return 2 * Math.sin(m * PI * x0) * Math.sin(n * PI * x0);
    return 0;
  };
  // perturbation theory: energies in units of E1, lam in units of E1
  X.wellPT = function (kind, lam, x0, count) {
    count = count || 4;
    const M = kind === 'delta' ? 600 : 160;
    const out = { E0: [], first: [], second: [], e1: [], e2: [] };
    for (let n = 1; n <= count; n++) {
      const v1 = lam * E1 * X.wellMel(kind, n, n, x0);
      let v2 = 0;
      for (let m = 1; m <= M; m++) { if (m === n) continue; const h = lam * E1 * X.wellMel(kind, m, n, x0); v2 += h * h / (E0(n) - E0(m)); }
      if (kind === 'delta') { const pn = Math.SQRT2 * Math.sin(n * PI * x0); v2 += -((lam * E1 * pn) * (lam * E1 * pn)) * (2 / (PI * PI)) / (M + 0.5); }
      out.E0.push(n * n); out.e1.push(v1 / E1); out.e2.push(v2 / E1);
      out.first.push(n * n + v1 / E1); out.second.push(n * n + (v1 + v2) / E1);
    }
    return out;
  };
  // largest mixing ratio |H'_mn / (E_n - E_m)| for level n
  X.wellMixing = function (kind, lam, x0, n) {
    let mx = 0;
    for (let m = 1; m <= 40; m++) { if (m === n) continue; mx = Math.max(mx, Math.abs(lam * E1 * X.wellMel(kind, m, n, x0) / (E0(n) - E0(m)))); }
    return mx;
  };
  const FDN = 700;
  let fdRef = null;
  function fdZero() { if (!fdRef) fdRef = N.boundStates({ V: () => 0, xmin: 0, xmax: 1, n: FDN, count: 6 }).E; return fdRef; }
  function wellV(kind, lam, x0) {
    const s = segsOf(kind, x0), h = 1 / (FDN + 1), A = lam * E1;
    if (s) return cellAvg(s.map(g => ({ a: g.a, b: g.b, v: A * g.v })), h);
    if (kind === 'tilt') return x => A * x;
    if (kind === 'ctilt') return x => A * (x - 0.5);
    return () => 0;
  }
  // exact energies (units of E1) and, optionally, states
  function deltaRoots(lam, x0, count) {
    const al = lam * E1, out = [];
    const f = k => k * Math.sin(k) + 2 * al * Math.sin(k * x0) * Math.sin(k * (1 - x0));
    for (let n = 1; n <= count; n++) {
      if (Math.abs(Math.sin(n * PI * x0)) < 1e-10 || al === 0) { out.push(n * PI); continue; }
      out.push(bisect(f, n * PI + 1e-12, (n + 1) * PI - 1e-12, 1e-13));
    }
    return out;
  }
  X.wellExact = function (kind, lam, x0, count) {
    count = count || 4;
    if (kind === 'delta') return deltaRoots(lam, x0, count).map(k => k * k / 2 / E1);
    const r = N.boundStates({ V: wellV(kind, lam, x0), xmin: 0, xmax: 1, n: FDN, count: count });
    const z = fdZero();
    return r.E.map((E, i) => (E0(i + 1) + (E - z[i])) / E1);
  };
  // states for drawing: { x, psi[], E (units of E1) }
  X.wellStates = function (kind, lam, x0, count) {
    count = count || 4;
    if (kind === 'delta') {
      const ks = deltaRoots(lam, x0, count), xs = N.linspace(0, 1, 401), psis = [];
      ks.forEach(k => {
        const sl = Math.sin(k * x0), sr = Math.sin(k * (1 - x0));
        const v = xs.map(x => (x <= x0 ? (Math.abs(sl) > 1e-9 ? Math.sin(k * x) / sl : Math.sin(k * x)) : (Math.abs(sl) > 1e-9 ? Math.sin(k * (1 - x)) / sr : -Math.sin(k * (1 - x)) * Math.cos(k * x0) / Math.cos(k * (1 - x0)))));
        let s2 = 0; for (let i = 0; i < v.length; i++) s2 += v[i] * v[i]; s2 = Math.sqrt(s2 / (v.length - 1)) || 1;
        let first = 0; for (let i = 0; i < v.length; i++) if (Math.abs(v[i]) > 0.2 * s2) { first = v[i]; break; }
        const sg = first < 0 ? -1 : 1;
        psis.push(v.map(y => sg * y / s2));
      });
      return { x: xs, psi: psis, E: ks.map(k => k * k / 2 / E1) };
    }
    const r = N.boundStates({ V: wellV(kind, lam, x0), xmin: 0, xmax: 1, n: FDN, count: count });
    const z = fdZero();
    return { x: r.x, psi: r.psi, E: r.E.map((E, i) => (E0(i + 1) + (E - z[i])) / E1) };
  };

  // ======================================================================
  // 2. Double well with a bias (avoided crossing). Box [0, 1], barrier |x − ½| < 0.05 of height Vb·E1,
  //    bias ε·E1 on the right half. Energies in units of E1.
  // ======================================================================
  const DW_N = 600;
  function dwV(Vb, eps) {
    const segs = [{ a: 0.45, b: 0.55, v: Vb * E1 }];
    if (eps) segs.push({ a: 0.5, b: 1, v: eps * E1 });
    return cellAvg(segs, 1 / (DW_N + 1));
  }
  X.dwPotential = (Vb, eps) => x => (Math.abs(x - 0.5) < 0.05 ? Vb : 0) + (x > 0.5 ? eps : 0);
  X.dwSetup = function (Vb) {
    const r = N.boundStates({ V: dwV(Vb, 0), xmin: 0, xmax: 1, n: DW_N, count: 3 });
    let c = 0; for (let i = 0; i < r.x.length; i++) if (r.x[i] > 0.5) c += r.psi[0][i] * r.psi[1][i] * r.dx;
    c = Math.abs(2 * c);
    const Es = r.E[0] / E1, Ea = r.E[1] / E1;
    return { Vb: Vb, Es: Es, Ea: Ea, D: Ea - Es, Ebar: (Es + Ea) / 2, c: c, E3: r.E[2] / E1 };
  };
  X.dwExact = function (Vb, eps, count, n) {
    const r = N.boundStates({ V: dwV(Vb, eps), xmin: 0, xmax: 1, n: n || DW_N, count: count || 2 });
    let pl = 0; for (let i = 0; i < r.x.length; i++) if (r.x[i] < 0.5) pl += r.psi[0][i] * r.psi[0][i] * r.dx;
    return { E: r.E.map(e => e / E1), x: r.x, psi: r.psi, pLeft: pl };
  };
  // two-level model in the localized basis: diabatic energies, coupling −Δ/2
  X.dwModel = function (S, eps) {
    const dL = S.Ebar + eps * (1 - S.c) / 2, dR = S.Ebar + eps * (1 + S.c) / 2, g = S.D / 2;
    const av = (dL + dR) / 2, half = Math.sqrt(((dR - dL) / 2) * ((dR - dL) / 2) + g * g);
    const lo = Math.min(dL, dR), hi = Math.max(dL, dR), gap = hi - lo;
    return {
      dL: dL, dR: dR, two: [av - half, av + half],
      // ordinary second order in the coupling, treating the localized states as unperturbed
      nd: gap > 1e-9 ? [lo - g * g / gap, hi + g * g / gap] : [NaN, NaN],
      pLeft: 0.5 * (1 + (dR - dL) / (2 * half))
    };
  };

  // ======================================================================
  // 3. Hydrogen fine structure + Zeeman effect within one n manifold.
  //    Energies in eV relative to the Bohr energy E_n. g_s = 2.
  // ======================================================================
  const HY = X.hyd = { alpha: 1 / 137.035999, mc2: 510998.95, muB: 5.7883818e-5, h: 4.135667696e-15 };
  HY.Ry = 0.5 * HY.alpha * HY.alpha * HY.mc2;
  HY.En = n => -HY.Ry / (n * n);
  HY.Efs = (n, j) => { const E = HY.En(n); return (E * E / (2 * HY.mc2)) * (3 - 4 * n / (j + 0.5)); };
  HY.lamb2S = 1057.8e6 * HY.h; // 2S1/2 above 2P1/2 (QED), eV
  HY.gJ = (j, l) => 1 + (j * (j + 1) - l * (l + 1) + 0.75) / (2 * j * (j + 1));
  const LL = 'SPDFG';
  function frac2(v) { const k = Math.round(2 * v); return (k < 0 ? '−' : '') + Math.abs(k) + '/2'; }
  // list of states with energies at field B (tesla)
  X.zeeman = function (n, B, opts) {
    opts = opts || {};
    const E = HY.En(n), e2 = E * E / HY.mc2, muB = HY.muB, out = [];
    for (let l = 0; l < n; l++) {
      const rel = l === 0 ? -(e2 / 2) * (4 * n / 0.5 - 3) + 2 * n * e2 : -(e2 / 2) * (4 * n / (l + 0.5) - 3);
      const xi = l > 0 ? 2 * n * e2 / (l * (l + 0.5) * (l + 1)) : 0;
      const lamb = (opts.lamb && n === 2 && l === 0) ? HY.lamb2S : 0;
      for (let k = -(2 * l + 1); k <= 2 * l + 1; k += 2) {
        const mj = k / 2;
        if (Math.abs(mj) === l + 0.5) {
          const ms = mj > 0 ? 0.5 : -0.5, ml = mj - ms, j = l + 0.5;
          const Eex = rel + lamb + xi * ml * ms + muB * B * (ml + 2 * ms);
          out.push({ l: l, j: j, mj: mj, ml: ml, ms: ms, E: Eex, weak: HY.Efs(n, j) + lamb + HY.gJ(j, l) * muB * B * mj, strong: Eex, term: n + LL[l] + frac2(j).replace('−', '') });
          continue;
        }
        const da = (xi / 2) * (mj - 0.5) + muB * B * (mj + 0.5), db = -(xi / 2) * (mj + 0.5) + muB * B * (mj - 0.5), off = (xi / 2) * Math.sqrt((l + 0.5) * (l + 0.5) - mj * mj);
        const av = (da + db) / 2, dd = Math.sqrt(((da - db) / 2) * ((da - db) / 2) + off * off);
        const jHi = l + 0.5, jLo = l - 0.5;
        out.push({ l: l, j: jHi, mj: mj, ml: mj - 0.5, ms: 0.5, E: rel + lamb + av + dd, weak: HY.Efs(n, jHi) + lamb + HY.gJ(jHi, l) * muB * B * mj, strong: rel + lamb + da, term: n + LL[l] + frac2(jHi).replace('−', '') });
        out.push({ l: l, j: jLo, mj: mj, ml: mj + 0.5, ms: -0.5, E: rel + lamb + av - dd, weak: HY.Efs(n, jLo) + lamb + HY.gJ(jLo, l) * muB * B * mj, strong: rel + lamb + db, term: n + LL[l] + frac2(jLo).replace('−', '') });
      }
    }
    return out;
  };
  X.frac2 = frac2;

  // ======================================================================
  // 4. Variational method: closed-form <H>(b) for three trial families in four potentials (ħ = m = 1)
  //    trial: gauss e^{-b x²}, expo e^{-b|x|}, lor 1/(x² + b²);  V: ho x²/2, quartic x⁴, vee |x|, delta −δ(x)
  // ======================================================================
  X.varPots = {
    ho: { label: 'Harmonic', V: x => 0.5 * x * x, range: [-8, 8], view: [-3.6, 3.6], tex: 'V = \\tfrac12 x^2', exact: 0.5 },
    quartic: { label: 'Quartic', V: x => x * x * x * x, range: [-5, 5], view: [-2.4, 2.4], tex: 'V = x^4', exact: 0.667986 },
    vee: { label: 'V-shaped', V: x => Math.abs(x), range: [-14, 14], view: [-4.5, 4.5], tex: 'V = |x|', exact: 0.808617 },
    delta: { label: 'Delta well', V: () => 0, range: [-12, 12], view: [-4, 4], tex: 'V = -\\delta(x)', exact: -0.5, delta: true }
  };
  X.varTrials = {
    gauss: { label: 'Gaussian', tex: 'e^{-bx^2}', f: (x, b) => Math.exp(-b * x * x), norm: b => Math.pow(2 * b / PI, 0.25) },
    expo: { label: 'Exponential', tex: 'e^{-b|x|}', f: (x, b) => Math.exp(-b * Math.abs(x)), norm: b => Math.sqrt(b) },
    lor: { label: 'Lorentzian', tex: '1/(x^2 + b^2)', f: (x, b) => 1 / (x * x + b * b), norm: b => Math.sqrt(2 * b * b * b / PI) }
  };
  X.varH = function (trial, pot, b) {
    if (trial === 'gauss') return { ho: b / 2 + 1 / (8 * b), quartic: b / 2 + 3 / (16 * b * b), vee: b / 2 + 1 / Math.sqrt(2 * PI * b), delta: b / 2 - Math.sqrt(2 * b / PI) }[pot];
    if (trial === 'expo') return { ho: b * b / 2 + 1 / (4 * b * b), quartic: b * b / 2 + 3 / (2 * b * b * b * b), vee: b * b / 2 + 1 / (2 * b), delta: b * b / 2 - b }[pot];
    if (trial === 'lor') return { ho: 1 / (4 * b * b) + b * b / 2, quartic: Infinity, vee: 1 / (4 * b * b) + 2 * b / PI, delta: 1 / (4 * b * b) - 2 / (PI * b) }[pot];
    return NaN;
  };
  X.varMin = function (trial, pot) {
    const f = lb => X.varH(trial, pot, Math.exp(lb));
    if (!isFinite(f(0))) return { b: NaN, E: Infinity };
    let lo = Math.log(0.01), hi = Math.log(50); const gr = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 160; i++) { const a = hi - gr * (hi - lo), c = lo + gr * (hi - lo); if (f(a) < f(c)) hi = c; else lo = a; }
    const b = Math.exp((lo + hi) / 2);
    return { b: b, E: X.varH(trial, pot, b) };
  };
  const varCache = {};
  X.varExact = function (pot) {
    if (varCache[pot]) return varCache[pot];
    const p = X.varPots[pot];
    let r;
    if (p.delta) { const xs = N.linspace(p.range[0], p.range[1], 1201); r = { x: xs, psi: xs.map(x => Math.exp(-Math.abs(x))), E: -0.5, dx: xs[1] - xs[0] }; }
    else { const b = N.boundStates({ V: p.V, xmin: p.range[0], xmax: p.range[1], n: 1400, count: 1 }); r = { x: b.x, psi: b.psi[0], E: b.E[0], dx: b.dx }; }
    return (varCache[pot] = r);
  };
  X.varOverlap = function (trial, pot, b) {
    const ex = X.varExact(pot), T = X.varTrials[trial], nb = T.norm(b);
    let s = 0; for (let i = 0; i < ex.x.length; i++) s += ex.psi[i] * nb * T.f(ex.x[i], b);
    return Math.pow(s * ex.dx, 2);
  };

  // ======================================================================
  // 5. WKB: quantization ∫p dx = (n − ½)π ħ (two soft turning points) or (n − ¼)π ħ (one hard wall)
  // ======================================================================
  X.wkbPots = {
    ho: { label: 'Harmonic', V: x => 0.5 * x * x, range: [-10, 10], view: [-4.6, 4.6], Emax: 9.2 },
    quartic: { label: 'Quartic', V: x => x * x * x * x, range: [-5, 5], view: [-2.2, 2.2], Emax: 19 },
    vee: { label: 'V-shaped', V: x => Math.abs(x), range: [-20, 20], view: [-6.6, 6.6], Emax: 5.6 },
    bouncer: { label: 'Wall + ramp', V: x => (x < 0 ? Infinity : x), range: [0, 22], view: [-0.6, 9.4], Emax: 7.8, wall: true }
  };
  function turnRight(V, E, x) { let a = x, st = 0.01; for (let i = 0; i < 4000; i++) { const b = a + st; if (V(b) >= E) return bisect(t => V(t) - E, a, b, 1e-13); a = b; st *= 1.06; } return a; }
  function turnLeft(V, E, x) { let a = x, st = 0.01; for (let i = 0; i < 4000; i++) { const b = a - st; if (V(b) >= E) return bisect(t => V(t) - E, b, a, 1e-13); a = b; st *= 1.06; } return a; }
  X.wkbTurning = function (pot, E) {
    const p = X.wkbPots[pot];
    if (p.wall) return [0, turnRight(p.V, E, 1e-9)];
    return [turnLeft(p.V, E, 0), turnRight(p.V, E, 0)];
  };
  X.wkbAction = function (pot, E) {
    const p = X.wkbPots[pot], tp = X.wkbTurning(pot, E), x1 = tp[0], x2 = tp[1];
    if (p.wall) return simpson(t => { const x = x1 + (x2 - x1) * Math.sin(t); return Math.sqrt(Math.max(0, 2 * (E - p.V(x)))) * (x2 - x1) * Math.cos(t); }, 0, PI / 2, 600);
    const c = (x1 + x2) / 2, d = (x2 - x1) / 2;
    return simpson(t => { const x = c + d * Math.sin(t); return Math.sqrt(Math.max(0, 2 * (E - p.V(x)))) * d * Math.cos(t); }, -PI / 2, PI / 2, 600);
  };
  X.wkbEnergy = function (pot, n) {
    const p = X.wkbPots[pot], target = (n - (p.wall ? 0.25 : 0.5)) * PI;
    let hi = 1; while (X.wkbAction(pot, hi) < target && hi < 1e4) hi *= 2;
    return bisect(E => X.wkbAction(pot, E) - target, 1e-9, hi, 1e-11);
  };
  const wkbExactCache = {};
  X.wkbExact = function (pot, count) {
    const key = pot + ':' + count;
    if (wkbExactCache[key]) return wkbExactCache[key];
    const p = X.wkbPots[pot];
    const r = N.boundStates({ V: x => (p.wall && x < 0 ? 1e9 : p.V(x)), xmin: p.range[0], xmax: p.range[1], n: 2400, count: count });
    return (wkbExactCache[key] = r);
  };
  // WKB wave function of level n at its WKB energy E, on the ascending grid xs.
  //   inside:  (C/√p) cos(∫_{x1}^x p − π/4)   [hard wall: (C/√p) sin(∫_0^x p)]
  //   outside: (C/2√|p|) exp(−∫|p|), right tail with sign (−1)^(n−1) from the quantization condition
  //   C from the classical normalization (C²/2) ∫ dx/p = 1
  X.wkbPsi = function (pot, n, E, xs) {
    const p = X.wkbPots[pot], tp = X.wkbTurning(pot, E), x1 = tp[0], x2 = tp[1];
    const pf = x => Math.sqrt(Math.max(1e-12, 2 * Math.abs(E - p.V(x))));
    const per = p.wall
      ? simpson(t => { const x = x2 * Math.sin(t); return x2 * Math.cos(t) / pf(x); }, 0, PI / 2 - 1e-7, 1200)
      : simpson(t => { const x = (x1 + x2) / 2 + (x2 - x1) / 2 * Math.sin(t); return (x2 - x1) / 2 * Math.cos(t) / pf(x); }, -PI / 2 + 1e-7, PI / 2 - 1e-7, 1200);
    const C = Math.sqrt(2 / per), sgnR = (n - 1) % 2 ? -1 : 1;
    const out = new Float64Array(xs.length);
    // cumulative phase inside, and decay integrals outside, by trapezoids on a fine auxiliary grid
    const M = 3000, fine = N.linspace(x1, x2, M), cum = new Float64Array(M);
    for (let i = 1; i < M; i++) cum[i] = cum[i - 1] + 0.5 * (Math.sqrt(Math.max(0, 2 * (E - p.V(fine[i - 1])))) + Math.sqrt(Math.max(0, 2 * (E - p.V(fine[i]))))) * (fine[1] - fine[0]);
    const phase = x => { const u = (x - x1) / (x2 - x1) * (M - 1), i = Math.max(0, Math.min(M - 2, Math.floor(u))), f = u - i; return cum[i] + (cum[i + 1] - cum[i]) * f; };
    const decay = (a, b) => { const k = 40, h = (b - a) / k; let s = 0; for (let i = 0; i <= k; i++) { const w = i === 0 || i === k ? 0.5 : 1; s += w * Math.sqrt(Math.max(0, 2 * (p.V(a + i * h) - E))); } return s * h; };
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      if (x < x1) { out[i] = p.wall ? 0 : (C / 2) / Math.sqrt(pf(x)) * Math.exp(-decay(x, x1)); continue; }
      if (x > x2) { out[i] = sgnR * (C / 2) / Math.sqrt(pf(x)) * Math.exp(-decay(x2, x)); continue; }
      const ph = phase(x);
      out[i] = C / Math.sqrt(pf(x)) * (p.wall ? Math.sin(ph) : Math.cos(ph - PI / 4));
    }
    return out;
  };

  // ---------- WKB tunneling through a barrier ----------
  X.barriers = {
    rect: { label: 'Rectangle', V: (x, V0, w) => (x > 0 && x < w ? V0 : 0), span: w => [0, w], view: w => [-0.6 * w - 1, 1.6 * w + 1], smooth: false },
    gauss: { label: 'Gaussian', V: (x, V0, w) => V0 * Math.exp(-x * x / (2 * w * w)), span: w => [-6 * w, 6 * w], view: w => [-4 * w, 4 * w], smooth: true },
    tri: { label: 'Triangle', V: (x, V0, w) => (x > 0 && x < w ? V0 * (1 - x / w) : 0), span: w => [0, w], view: w => [-0.5 * w - 1, 1.5 * w + 1], smooth: false },
    para: { label: 'Parabola', V: (x, V0, w) => (Math.abs(x) < w ? V0 * (1 - x * x / (w * w)) : 0), span: w => [-w, w], view: w => [-1.7 * w, 1.7 * w], smooth: true }
  };
  X.tunnelExact = function (shape, V0, w, E, steps) {
    const B = X.barriers[shape];
    if (shape === 'rect') return N.scatter({ Vleft: 0, steps: [{ x: 0, V: V0 }, { x: w, V: 0 }] }, E).T;
    const sp = B.span(w), ns = steps || 500, h = (sp[1] - sp[0]) / ns, st = [];
    for (let i = 0; i < ns; i++) st.push({ x: sp[0] + i * h, V: B.V(sp[0] + (i + 0.5) * h, V0, w) });
    st.push({ x: sp[1], V: 0 });
    return N.scatter({ Vleft: 0, steps: st }, E).T;
  };
  X.tunnelGamma = function (shape, V0, w, E) {
    const B = X.barriers[shape], sp = B.span(w);
    if (E >= V0) return 0;
    if (shape === 'rect') return w * Math.sqrt(2 * (V0 - E));
    if (shape === 'tri') return Math.sqrt(2) * (2 / 3) * Math.pow(V0 - E, 1.5) * w / V0;
    if (shape === 'para') return PI * w * (V0 - E) / Math.sqrt(2 * V0);
    // gauss: integrate between turning points
    const xt = w * Math.sqrt(2 * Math.log(V0 / E));
    return simpson(x => Math.sqrt(Math.max(0, 2 * (B.V(x, V0, w) - E))), -xt, xt, 800);
  };

  // ---------- Gamow model of alpha decay (MeV, fm) ----------
  const G = X.gamow = { hc: 197.3269804, ke: 1.43996448, ma: 3727.379, amu: 931.494, c: 2.99792458e23 };
  // polonium even isotopes: [label, A, Q (MeV), measured half-life (s)]
  G.data = [['212Po', 212, 8.954, 2.99e-7], ['214Po', 214, 7.833, 1.643e-4], ['216Po', 216, 6.906, 0.145], ['218Po', 218, 6.114, 185.9], ['210Po', 210, 5.407, 1.1956e7], ['208Po', 208, 5.215, 9.146e7]];
  G.halfLife = function (Q, A, Zd, r0) {
    const Ad = A - 4, mu = G.ma * (Ad * G.amu) / (G.ma + Ad * G.amu);
    const R = r0 * Math.cbrt(Ad), b = 2 * Zd * G.ke / Q;
    const gam = Math.sqrt(2 * mu) / G.hc * Math.sqrt(Q) * b * (Math.acos(Math.sqrt(R / b)) - Math.sqrt((R / b) * (1 - R / b)));
    const v = Math.sqrt(2 * Q / mu) * G.c;
    return { t12: Math.LN2 * (2 * R / v) * Math.exp(2 * gam), gamma: gam, R: R, b: b, top: 2 * Zd * G.ke / R };
  };

  // ======================================================================
  // 6. Golden rule and Rabi
  // ======================================================================
  X.sinc2 = (d, t) => (Math.abs(d * t) < 1e-8 ? t * t : Math.pow(Math.sin(d * t / 2) / (d / 2), 2));
  // total probability for a Gaussian band of final states, g(Δ) = exp(−Δ²/2σ²)/(√(2π)σ), weight 1
  X.bandP = (t, sig) => (sig * t < 1e-4 ? t * t : 2 * t * Math.sqrt(PI / 2) * erf(sig * t / Math.SQRT2) / sig - (2 / (sig * sig)) * (1 - Math.exp(-sig * sig * t * t / 2)));
  X.band = (d, sig) => Math.exp(-d * d / (2 * sig * sig)) / (Math.sqrt(2 * PI) * sig);
  X.rabiP = (t, Om, D) => { const W = Math.sqrt(Om * Om + D * D); return W < 1e-12 ? 0 : (Om * Om / (W * W)) * Math.pow(Math.sin(W * t / 2), 2); };
  X.firstP = (t, Om, D) => Om * Om * X.sinc2(D, t) / 4;

  // ======================================================================
  // shared drawing helpers
  // ======================================================================
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  X.pow10 = k => (k === 0 ? '1' : k === 1 ? '10' : '10' + String(k).split('').map(ch => SUP[ch] || ch).join(''));
  const sizes = env => (env.stage ? { fs: 17, lw: 2.8, thin: 1.6, dot: 6, pad: 14 } : { fs: 12, lw: 2.2, thin: 1.2, dot: 4.5, pad: 8 });
  function lab(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.label(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function mono(ctx, s, x, y, size, color, align, base, alpha) { P.text(ctx, s, x, y, { font: P.fonts.mono(size), color: color, align: align || 'left', baseline: base || 'alphabetic', alpha: alpha }); }
  function swatch(ctx, x, y, size, color) { ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y - size + 2, size - 2, size - 2); ctx.restore(); }
  // inline legend: items [[label, color]], returns end x
  function legendRow(ctx, items, x, y, fs, c) {
    let px = x;
    items.forEach(([t, col]) => { swatch(ctx, px, y, fs, col); ctx.save(); ctx.font = P.fonts.tick(fs); const wd = ctx.measureText(t).width; ctx.restore(); P.text(ctx, t, px + fs + 2, y, { font: P.fonts.tick(fs), color: c.fg2 }); px += fs + 8 + wd + 12; });
    return px;
  }
  X.lab = lab; X.mono = mono; X.legendRow = legendRow;
  const logTickVals = (lo, hi) => [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].filter(v => Math.log10(v) >= lo - 1e-9 && Math.log10(v) <= hi + 1e-9);
  X.logTickVals = logTickVals;
  // deterministic animation for lecture scenes: cfg.anim = [{ at: cue, to: { param: value }, set: { param: value }, dur, delay }]
  function animValues(cfg, base, s) {
    const out = Object.assign({}, base);
    if (!cfg.anim || !s || !s.cues) return out;
    cfg.anim.forEach(k => {
      if (k.at > s.cue) return;
      if (k.set) Object.assign(out, k.set);
      if (!k.to) return;
      const t0 = (s.cues[k.at] || 0) + (k.delay || 0);
      const u = U.easeInOut((s.T - t0) / (k.dur || 1.2));
      Object.keys(k.to).forEach(p => { const v0 = out[p] !== undefined ? out[p] : 0; out[p] = v0 + (k.to[p] - v0) * u; });
    });
    return out;
  }
  X.animValues = animValues;
  // panel title above a frame
  function ptitle(ctx, F, s, fs, c) { lab(ctx, s, F.x, F.y - Math.round(fs * 0.75), fs + 1, c.fg2); }

  // ======================================================================
  // perturbation — perturbed infinite well: exact versus first and second order; avoided crossing
  // cfg: { mode: 'levels'|'crossing', kind, kinds, lambda, x0, level, orders: [1,2], bias, barrier, lmax, anim }
  // set({ mode, kind, lambda, x0, level, bias, barrier, orders })
  // ======================================================================
  QM.sim('perturbation', {
    title: 'Perturbation theory versus exact',
    tag: 'PERTURBATION THEORY',
    mount(env, cfg) {
      const kinds = cfg.kinds || ['bump', 'tilt', 'step', 'delta'];
      const k0 = cfg.kind || kinds[0];
      const st = { mode: cfg.mode || 'levels', kind: k0, lam: cfg.lambda !== undefined ? cfg.lambda : 1, x0: cfg.x0 !== undefined ? cfg.x0 : (X.wellKinds[k0].x0 || 0.5), level: cfg.level || 1, orders: cfg.orders || [1, 2], eps: cfg.bias !== undefined ? cfg.bias : 0.3, Vb: cfg.barrier || 40 };
      const LMAX = cfg.lmax || 5, LMIN = 0.03;
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let cur = null, errC = null, errKey = '', dw = null, dwKey = '', dwCur = null;
      function errCurves() {
        const n = 24, lams = [], e1 = [[], [], [], []], e2 = [[], [], [], []];
        for (let i = 0; i < n; i++) {
          const l = Math.exp(Math.log(LMIN) + (Math.log(LMAX) - Math.log(LMIN)) * i / (n - 1)); lams.push(l);
          const pt = X.wellPT(st.kind, l, st.x0, 4), ex = X.wellExact(st.kind, l, st.x0, 4);
          for (let k = 0; k < 4; k++) { e1[k].push(Math.abs(ex[k] - pt.first[k])); e2[k].push(Math.abs(ex[k] - pt.second[k])); }
        }
        return { lams: lams, e1: e1, e2: e2 };
      }
      function dwCurves() {
        const Sd = X.dwSetup(st.Vb), n = 49, eps = [], lo = [], hi = [];
        for (let i = 0; i < n; i++) { const e = -1.5 + 3 * i / (n - 1); eps.push(e); const r = X.dwExact(st.Vb, e, 2); lo.push(r.E[0]); hi.push(r.E[1]); }
        return { S: Sd, eps: eps, lo: lo, hi: hi };
      }
      function compute() {
        if (st.mode === 'levels') {
          const s_ = X.wellStates(st.kind, st.lam, st.x0, 4);
          cur = { pt: X.wellPT(st.kind, st.lam, st.x0, 4), ex: s_.E, states: s_ };
          const key = st.kind + ':' + st.x0.toFixed(3);
          if (key !== errKey) { errKey = key; errC = errCurves(); }
        } else {
          if (String(st.Vb) !== dwKey) { dwKey = String(st.Vb); dw = dwCurves(); }
          dwCur = X.dwExact(st.Vb, st.eps, 2);
        }
      }
      // ---------- controls ----------
      const ctl = env.controls;
      let cKinds, cLam, cX0, cLev, cEps, cVb;
      if (!env.stage) {
        if (!cfg.lockMode) UI.seg(ctl, { label: 'Mode', options: [['levels', 'Single levels'], ['crossing', 'Avoided crossing']], value: st.mode, onChange: v => { st.mode = v; sync(); compute(); } });
        cKinds = UI.seg(ctl, { label: 'Perturbation $H\'$', options: kinds.map(k => [k, X.wellKinds[k].label]), value: st.kind, onChange: v => { st.kind = v; if (X.wellKinds[v].pos) { st.x0 = X.wellKinds[v].x0; cX0.set(st.x0, true); } sync(); compute(); } });
        cLam = UI.slider(ctl, { label: 'Strength $\\lambda$ (units of $E_1$)', min: 0, max: LMAX, step: 0.01, value: st.lam, fmt: v => v.toFixed(2), onInput: v => { st.lam = v; compute(); } });
        cX0 = UI.slider(ctl, { label: 'Position $x_0/a$', min: 0.05, max: 0.95, step: 0.005, value: st.x0, fmt: v => v.toFixed(3), onInput: v => { st.x0 = v; compute(); } });
        cLev = UI.seg(ctl, { label: 'Level $n$', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], value: st.level, onChange: v => { st.level = +v; } });
        cEps = UI.slider(ctl, { label: 'Bias $\\varepsilon$ on the right half ($E_1$)', min: -1.5, max: 1.5, step: 0.005, value: st.eps, fmt: v => v.toFixed(3), onInput: v => { st.eps = v; compute(); } });
        cVb = UI.slider(ctl, { label: 'Barrier height ($E_1$)', min: 15, max: 80, step: 1, value: st.Vb, fmt: v => v.toFixed(0), onInput: v => { st.Vb = v; compute(); } });
        UI.msg(ctl, 'Units: $\\hbar = m = a = 1$, energies in units of $E_1 = \\pi^2\\hbar^2/2ma^2$. The perturbation is $H\' = \\lambda E_1 f(x)$; the bump covers a fifth of the well.');
      }
      function sync() {
        if (!cKinds) return;
        const lv = st.mode === 'levels';
        [cKinds, cLam, cLev].forEach(c => { c.el.hidden = !lv; });
        cX0.el.hidden = !lv || !X.wellKinds[st.kind].pos;
        [cEps, cVb].forEach(c => { c.el.hidden = lv; });
      }
      sync();
      let ro = null, roMode = '';
      function readouts() {
        if (roMode === st.mode) return;
        roMode = st.mode; env.readoutsEl.innerHTML = '';
        ro = UI.readouts(env.readoutsEl, st.mode === 'levels'
          ? [{ key: 'n', label: 'level $n$' }, { key: 'ex', label: 'exact $E_n/E_1$' }, { key: 'p1', label: 'first order' }, { key: 'p2', label: 'second order' }, { key: 'r1', label: 'error, first' }, { key: 'r2', label: 'error, second' }, { key: 'mix', label: 'max mixing' }]
          : [{ key: 'n', label: 'bias $\\varepsilon/E_1$' }, { key: 'ex', label: 'exact levels' }, { key: 'p1', label: '2 × 2 model' }, { key: 'r1', label: 'gap, exact' }, { key: 'r2', label: 'gap, 2 × 2' }, { key: 'mix', label: 'P(left), lower' }]);
      }
      readouts();
      compute();
      env.loop(() => { if (!env.stage) draw(); });
      // ---------- drawing ----------
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        readouts();
        if (st.mode === 'levels') drawLevels(ctx, w, hh, c); else drawCrossing(ctx, w, hh, c);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      function layout(w, hh) {
        const fs = S.fs, top = Math.round(fs * 2.1), bot = Math.round(fs * (env.stage ? 4.2 : 3.4)), padL = Math.round(fs * 3.4), padR = Math.round(fs * 1.6);
        if (w / hh >= 1.35) {
          const split = Math.round(w * 0.45);
          const A = { x: padL, y: top, w: split - padL - fs * 4.2, h: hh - top - bot };
          const rx = split + fs * 3.2, rw = w - rx - padR, gapV = fs * 4.2, h1 = (hh - top - bot - gapV) * 0.5;
          return { A: A, B: { x: rx, y: top, w: rw, h: h1 }, C: { x: rx, y: top + h1 + gapV, w: rw, h: h1 } };
        }
        const hA = (hh - top - bot) * 0.5;
        const A = { x: padL, y: top, w: w - padL - fs * 4.4, h: hA };
        const y2 = top + hA + fs * 4.4, h2 = hh - y2 - bot, half = (w - padL - padR - fs * 4) / 2;
        return { A: A, B: { x: padL, y: y2, w: half, h: h2 }, C: { x: padL + half + fs * 4, y: y2, w: half, h: h2 } };
      }
      function drawLevels(ctx, w, hh, c) {
        const fs = S.fs, L = layout(w, hh);
        const ex = cur.ex, pt = cur.pt, sel = st.level - 1, two = st.orders.indexOf(2) >= 0;
        const f = X.wellShape(st.kind, st.x0);
        // ----- panel A: the well -----
        const vmin = st.kind === 'ctilt' ? -st.lam / 2 : 0;
        const yhi = Math.max(17.6, ex[3] + 1.8), ylo = Math.min(-0.6, vmin - 0.6);
        const F = P.frame(L.A.x, L.A.y, L.A.w, L.A.h, [-0.14, 1.14], [ylo, yhi]);
        P.grid(ctx, F, c, { font: fs, xticks: [0, 0.5, 1], fmtX: v => (v === 0 ? '0' : v === 1 ? 'a' : 'a/2'), ny: 4, zero: false });
        ptitle(ctx, F, 'Energy (units of E₁): exact levels and states', fs, c);
        ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.85;
        ctx.fillRect(F.X(-0.14), F.y, F.X(0) - F.X(-0.14), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.14) - F.X(1), F.h); ctx.restore();
        if (st.kind === 'delta') {
          const hgt = Math.min(yhi - 0.3, 2 + st.lam * 3);
          P.vline(ctx, F, st.x0, { color: c.potentialLine, width: env.stage ? 4 : 3, y0: 0, y1: hgt });
          mono(ctx, 'λ δ(x − x₀)', F.X(st.x0) + 6, F.Y(hgt) + fs, fs - 1, c.fg3);
        } else {
          const xs = N.linspace(0, 1, 300), Vs = Array.from(xs).map(x => st.lam * f(x));
          P.potential(ctx, F, xs, Vs, c, { alpha: 0.7, base: ylo });
        }
        for (let n = 1; n <= 4; n++) P.hline(ctx, F, n * n, { color: c.fg3, width: 1, x0: 0, x1: 1, alpha: 0.45 });
        const xs = cur.states.x;
        for (let k = 0; k < 4; k++) {
          const E = ex[k], on = k === sel;
          const gapLo = k > 0 ? E - ex[k - 1] : ex[1] - E, gapHi = k < 3 ? ex[k + 1] - E : gapLo;
          const amp = 0.4 * Math.min(gapLo, gapHi, 3.2);
          const psi = cur.states.psi[k];
          let mx = 1e-9; for (let i = 0; i < psi.length; i++) mx = Math.max(mx, Math.abs(psi[i]));
          const ys = new Float64Array(psi.length); for (let i = 0; i < psi.length; i++) ys[i] = E + amp * psi[i] / mx;
          P.hline(ctx, F, E, { color: on ? c.purple : c.fg2, width: on ? 2 : 1.2, x0: 0, x1: 1, alpha: on ? 1 : 0.8 });
          P.path(ctx, F, xs, ys, { color: on ? c.purple : c.sky, width: on ? S.lw : S.thin + 0.4, alpha: on ? 1 : 0.75 });
          mono(ctx, 'n=' + (k + 1), F.X(1.14) + 6, F.Y(E), fs - 1, on ? c.purple : c.fg3, 'left', 'middle');
        }
        // ----- panel B: shifts side by side -----
        const vals = [];
        for (let k = 0; k < 4; k++) { vals.push(ex[k] - (k + 1) * (k + 1), pt.e1[k], pt.e1[k] + pt.e2[k]); }
        let bmin = Math.min(0, ...vals), bmax = Math.max(0, ...vals);
        if (bmax - bmin < 0.05) { bmax += 0.05; }
        const pad_ = (bmax - bmin) * 0.12;
        const G = P.frame(L.B.x, L.B.y, L.B.w, L.B.h, [0.45, 4.55], [bmin - (bmin < 0 ? pad_ : 0), bmax + pad_]);
        P.grid(ctx, G, c, { font: fs, xticks: [1, 2, 3, 4], fmtX: v => 'n = ' + v, ny: 4 });
        const lx = legendRow(ctx, two ? [['first order', c.teal], ['second order', c.coral], ['exact', c.purple]] : [['first order', c.teal], ['exact', c.purple]], G.x, G.y - Math.round(fs * 0.75), fs, c);
        lab(ctx, 'shift ΔEₙ', G.x + G.w, G.y - Math.round(fs * 0.75), fs, c.fg3, 'right');
        void lx;
        ctx.save(); ctx.fillStyle = c.grid; ctx.globalAlpha = 0.55; ctx.fillRect(G.X(st.level - 0.45), G.y, G.X(0.9) - G.X(0), G.h); ctx.restore();
        const bw = (G.X(0.2) - G.X(0));
        for (let k = 0; k < 4; k++) {
          const items = two ? [[pt.e1[k], c.teal, -0.25], [pt.e1[k] + pt.e2[k], c.coral, 0], [ex[k] - (k + 1) * (k + 1), c.purple, 0.25]] : [[pt.e1[k], c.teal, -0.13], [ex[k] - (k + 1) * (k + 1), c.purple, 0.13]];
          items.forEach(([v, col, off]) => {
            const x0 = G.X(k + 1 + off) - bw / 2, y0 = G.Y(0), y1 = G.Y(v);
            ctx.save(); ctx.fillStyle = col; ctx.fillRect(x0, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0))); ctx.restore();
          });
        }
        // ----- panel C: error versus λ, log-log -----
        const e1 = errC.e1[sel], e2 = errC.e2[sel], lams = errC.lams;
        const pos = a => a.filter(v => v > 1e-12);
        const allE = pos(e1).concat(two ? pos(e2) : []);
        let emin = allE.length ? Math.log10(Math.min(...allE)) : -6, emax = allE.length ? Math.log10(Math.max(...allE)) : 0;
        emin = Math.max(-8, Math.floor(emin)); emax = Math.min(2, Math.ceil(emax + 0.05)); if (emax - emin < 2) emin = emax - 2;
        const H = P.frame(L.C.x, L.C.y, L.C.w, L.C.h, [Math.log10(LMIN), Math.log10(LMAX)], [emin, emax]);
        const yt = []; for (let k = emin; k <= emax; k++) yt.push(k);
        P.grid(ctx, H, c, { font: fs, yticks: yt.length > 6 ? yt.filter(k => (k - emin) % 2 === 0) : yt, fmtY: X.pow10, xticks: logTickVals(Math.log10(LMIN), Math.log10(LMAX)).filter(v => v !== 0.02 && v !== 0.2 && v !== 2).map(Math.log10), fmtX: v => String(+Math.pow(10, v).toPrecision(2)), zero: false });
        ptitle(ctx, H, 'Error in Eₙ versus λ (log scales), n = ' + st.level, fs, c);
        mono(ctx, 'λ', H.x + H.w / 2, H.y + H.h + fs * 2.5, fs - 1, c.fg3, 'center');
        const L10 = a => a.map(v => (v > 1e-12 ? Math.log10(v) : NaN));
        const lx10 = lams.map(Math.log10);
        P.path(ctx, H, lx10, L10(e1), { color: c.teal, width: S.lw });
        if (two) P.path(ctx, H, lx10, L10(e2), { color: c.coral, width: S.lw });
        // slopes from the curves: start at the first point with λ ≥ 0.05 whose error clears the finite-difference
        // noise of the exact solver (about 1e-9 to 1e-8 here), and span at least a factor of 3 in λ, ending at λ ≥ 0.5
        const FLOOR = 2e-8;
        const slope = arr => { const i0 = lams.findIndex((l, i) => l >= 0.05 && arr[i] > FLOOR); if (i0 < 0) return NaN; const i1 = lams.findIndex(l => l >= Math.max(0.5, 3 * lams[i0])); if (i1 < 0 || !(arr[i1] > 1e-12)) return NaN; return (Math.log10(arr[i1]) - Math.log10(arr[i0])) / (Math.log10(lams[i1]) - Math.log10(lams[i0])); };
        const s1 = slope(e1), s2 = slope(e2);
        const at = (arr, l) => { const i = lams.findIndex(x => x >= l); return i > 0 && arr[i] > 1e-12 ? Math.log10(arr[i]) : NaN; };
        if (isFinite(s1)) { const y = at(e1, 0.25); if (isFinite(y)) mono(ctx, 'slope ' + s1.toFixed(1), H.X(Math.log10(0.25)), H.Y(y) - fs * 0.7, fs - 1, c.teal, 'right'); }
        if (two && isFinite(s2)) { const y = at(e2, 0.6); if (isFinite(y)) mono(ctx, 'slope ' + s2.toFixed(1), H.X(Math.log10(0.6)) + 4, H.Y(y) + fs * 1.3, fs - 1, c.coral, 'left'); }
        if (st.lam >= LMIN) {
          P.vline(ctx, H, Math.log10(st.lam), { color: c.fg3, width: 1 });
          const d1 = Math.abs(ex[sel] - pt.first[sel]), d2 = Math.abs(ex[sel] - pt.second[sel]);
          if (d1 > Math.pow(10, emin)) P.dot(ctx, H.X(Math.log10(st.lam)), H.Y(Math.log10(d1)), { r: S.dot, color: c.teal, ring: c.bg });
          if (two && d2 > Math.pow(10, emin)) P.dot(ctx, H.X(Math.log10(st.lam)), H.Y(Math.log10(d2)), { r: S.dot, color: c.coral, ring: c.bg });
        }
        if (env.stage) {
          const txt = 'λ = ' + st.lam.toFixed(2) + '    exact ' + ex[sel].toFixed(3) + '    first order ' + pt.first[sel].toFixed(3) + (two ? '    second order ' + pt.second[sel].toFixed(3) : '');
          mono(ctx, txt, L.A.x, hh - fs * 0.5, fs, c.fg2);
        }
        ro.set('n', String(st.level)); ro.set('ex', U.fmt(ex[sel], 4)); ro.set('p1', U.fmt(pt.first[sel], 4)); ro.set('p2', two ? U.fmt(pt.second[sel], 4) : '—');
        ro.set('r1', U.fmt(Math.abs(ex[sel] - pt.first[sel]), 4)); ro.set('r2', two ? U.fmt(Math.abs(ex[sel] - pt.second[sel]), 4) : '—'); ro.set('mix', U.fmt(X.wellMixing(st.kind, st.lam, st.x0, st.level), 3));
      }
      function drawCrossing(ctx, w, hh, c) {
        const fs = S.fs, Sd = dw.S, wide = w / hh >= 1.35;
        const top = Math.round(fs * 2.1), bot = Math.round(fs * 3.4), padL = Math.round(fs * 3.4);
        let A1, A2, M;
        if (wide) {
          const lw_ = Math.round(w * 0.36), hA = (hh - top - bot - fs * 3.2) / 2;
          A1 = { x: fs * 1.2, y: top, w: lw_ - fs * 1.2, h: hA }; A2 = { x: fs * 1.2, y: top + hA + fs * 3.2, w: lw_ - fs * 1.2, h: hA };
          M = { x: lw_ + padL + fs * 1.2, y: top, w: w - lw_ - padL - fs * 2.6, h: hh - top - bot };
        } else {
          const hM = (hh - top - bot) * 0.55;
          M = { x: padL, y: top, w: w - padL - fs * 2.6, h: hM };
          const y2 = top + hM + fs * 4, hA = hh - y2 - bot, half = (w - fs * 3.6) / 2;
          A1 = { x: fs * 1.2, y: y2, w: half, h: hA }; A2 = { x: fs * 2.4 + half, y: y2, w: half, h: hA };
        }
        // density panels
        [[0, A1, c.purple, 'lower state'], [1, A2, c.sky, 'upper state']].forEach(([k, R, col, name]) => {
          const psi = dwCur.psi[k], xs = dwCur.x;
          let mx = 1e-9; const d = new Float64Array(psi.length); for (let i = 0; i < psi.length; i++) { d[i] = psi[i] * psi[i]; mx = Math.max(mx, d[i]); }
          const F = P.frame(R.x, R.y, R.w, R.h, [-0.06, 1.06], [0, mx * 1.18]);
          ctx.save(); ctx.fillStyle = c.potential; ctx.globalAlpha = 0.85;
          ctx.fillRect(F.X(0.45), F.y, F.X(0.55) - F.X(0.45), F.h);
          ctx.fillRect(F.X(-0.06), F.y, F.X(0) - F.X(-0.06), F.h); ctx.fillRect(F.X(1), F.y, F.X(1.06) - F.X(1), F.h);
          ctx.restore();
          P.hline(ctx, F, 0, { color: c.axis, width: 1, x0: 0, x1: 1 });
          P.area(ctx, F, xs, d, { color: col, alpha: 0.28 });
          P.path(ctx, F, xs, d, { color: col, width: S.lw });
          let pl = 0; for (let i = 0; i < xs.length; i++) if (xs[i] < 0.5) pl += d[i]; let tot = 0; for (let i = 0; i < xs.length; i++) tot += d[i];
          lab(ctx, name + ': |ψ|²', F.x, F.y - Math.round(fs * 0.6), fs, col);
          mono(ctx, 'left ' + Math.round(100 * pl / tot) + '%  right ' + Math.round(100 * (1 - pl / tot)) + '%', F.x + F.w, F.y - Math.round(fs * 0.6), fs - 1, c.fg3, 'right');
        });
        // energies versus bias
        let ylo = Infinity, yhi = -Infinity;
        dw.lo.forEach(v => { ylo = Math.min(ylo, v); }); dw.hi.forEach(v => { yhi = Math.max(yhi, v); });
        const pad_ = (yhi - ylo) * 0.08; ylo -= pad_; yhi += pad_;
        const F = P.frame(M.x, M.y, M.w, M.h, [-1.5, 1.5], [ylo, yhi]);
        P.grid(ctx, F, c, { font: fs, ny: 5, nx: 6, zero: false });
        ptitle(ctx, F, 'Two lowest levels (units of E₁) versus bias ε', fs, c);
        mono(ctx, 'ε / E₁', F.x + F.w / 2, F.y + F.h + fs * 2.5, fs - 1, c.fg3, 'center');
        const es = N.linspace(-1.5, 1.5, 241);
        const mod = Array.from(es).map(e => X.dwModel(Sd, e));
        P.path(ctx, F, es, mod.map(m => m.dL), { color: c.fg3, width: S.thin });
        P.path(ctx, F, es, mod.map(m => m.dR), { color: c.fg3, width: S.thin });
        P.path(ctx, F, es, mod.map(m => m.nd[0]), { color: c.coral, width: S.thin + 0.4 });
        P.path(ctx, F, es, mod.map(m => m.nd[1]), { color: c.coral, width: S.thin + 0.4 });
        P.path(ctx, F, dw.eps, dw.lo, { color: c.purple, width: S.lw + 1.6, alpha: 0.9 });
        P.path(ctx, F, dw.eps, dw.hi, { color: c.purple, width: S.lw + 1.6, alpha: 0.9 });
        P.path(ctx, F, es, mod.map(m => m.two[0]), { color: c.teal, width: S.thin + 0.6 });
        P.path(ctx, F, es, mod.map(m => m.two[1]), { color: c.teal, width: S.thin + 0.6 });
        mono(ctx, 'in left well', F.X(1.45), F.Y(X.dwModel(Sd, 1.45).dL) + fs * 1.5, fs - 1, c.fg3, 'right');
        mono(ctx, 'in right well', F.X(1.45) - fs * 2.5, F.Y(X.dwModel(Sd, 1.45).dR) + fs * 0.4, fs - 1, c.fg3, 'right');
        P.vline(ctx, F, st.eps, { color: c.fg3, width: 1 });
        P.dot(ctx, F.X(st.eps), F.Y(dwCur.E[0]), { r: S.dot + 1, color: c.purple, ring: c.bg });
        P.dot(ctx, F.X(st.eps), F.Y(dwCur.E[1]), { r: S.dot + 1, color: c.sky, ring: c.bg });
        // the gap at zero bias
        const g0 = X.dwModel(Sd, 0).two;
        P.arrow(ctx, F.X(0) + fs * 0.9, F.Y(g0[1]) + 2, F.X(0) + fs * 0.9, F.Y(g0[0]) - 2, { color: c.gold, width: 1.6, head: fs * 0.55 });
        P.arrow(ctx, F.X(0) + fs * 0.9, F.Y(g0[0]) - 2, F.X(0) + fs * 0.9, F.Y(g0[1]) + 2, { color: c.gold, width: 1.6, head: fs * 0.55 });
        mono(ctx, 'Δ = ' + Sd.D.toFixed(3), F.X(0) + fs * 1.6, F.Y((g0[0] + g0[1]) / 2) + fs * 0.35, fs - 1, c.gold);
        [['exact', c.purple], ['2 × 2 model', c.teal], ['ordinary 2nd order', c.coral], ['uncoupled halves', c.fg3]].forEach(([t, col], i) => legendRow(ctx, [[t, col]], F.x + fs * 0.6, F.y + fs * (1.5 + 1.45 * i), fs, c));
        const m = X.dwModel(Sd, st.eps);
        ro.set('n', st.eps.toFixed(3)); ro.set('ex', U.fmt(dwCur.E[0], 3) + ', ' + U.fmt(dwCur.E[1], 3)); ro.set('p1', U.fmt(m.two[0], 3) + ', ' + U.fmt(m.two[1], 3));
        ro.set('r1', U.fmt(dwCur.E[1] - dwCur.E[0], 4)); ro.set('r2', U.fmt(m.two[1] - m.two[0], 4)); ro.set('mix', U.fmt(dwCur.pLeft, 3));
      }
      let lastKey = '';
      return {
        set(p) {
          let ch = false;
          if (p.mode && p.mode !== st.mode) { st.mode = p.mode; ch = true; }
          if (p.kind && p.kind !== st.kind) { st.kind = p.kind; if (X.wellKinds[p.kind].pos && p.x0 === undefined) st.x0 = X.wellKinds[p.kind].x0; ch = true; }
          if (p.lambda !== undefined) { st.lam = p.lambda; ch = true; }
          if (p.x0 !== undefined) { st.x0 = p.x0; ch = true; }
          if (p.level !== undefined) st.level = p.level;
          if (p.bias !== undefined) { st.eps = p.bias; ch = true; }
          if (p.barrier !== undefined) { st.Vb = p.barrier; ch = true; }
          if (p.orders) st.orders = p.orders;
          if (ch) compute();
        },
        frame(s) {
          const v = animValues(cfg, { lambda: cfg.lambda !== undefined ? cfg.lambda : st.lam, bias: cfg.bias !== undefined ? cfg.bias : st.eps }, s);
          const key = v.lambda.toFixed(4) + ':' + v.bias.toFixed(4) + ':' + (v.level || st.level);
          if (cfg.anim && key !== lastKey) { lastKey = key; st.lam = v.lambda; st.eps = v.bias; if (v.level) st.level = v.level; compute(); }
          draw();
        }
      };
    }
  });

  // ======================================================================
  // zeeman — hydrogen n = 2 or 3: fine structure plus a magnetic field, exact within the manifold,
  //          with the weak-field (Landé) and strong-field (Paschen–Back) approximations
  // cfg: { n, B, bmax, weak, strong, lamb, anim }      set({ n, B, bmax, weak, strong, lamb, play })
  // ======================================================================
  QM.sim('zeeman', {
    title: 'Hydrogen levels in a magnetic field',
    tag: 'FINE STRUCTURE AND ZEEMAN EFFECT',
    mount(env, cfg) {
      const RANGES = { 2: [0.2, 1, 4], 3: [0.05, 0.3, 1.5] };
      const st = { n: cfg.n || 2, B: cfg.B !== undefined ? cfg.B : 0.5, bmax: cfg.bmax || (cfg.n === 3 ? 1.5 : 4), weak: !!cfg.weak, strong: !!cfg.strong, lamb: !!cfg.lamb, playing: false };
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      let curves = null, key = '';
      function build() {
        const k = st.n + ':' + st.bmax + ':' + st.lamb;
        if (k === key) return; key = k;
        const NB = 241, Bs = N.linspace(0, st.bmax, NB), ex = [], wk = [], sg = [];
        let meta = null;
        for (let i = 0; i < NB; i++) {
          const z = X.zeeman(st.n, Bs[i], { lamb: st.lamb });
          if (!meta) meta = z.map(q => ({ term: q.term, l: q.l, j: q.j, mj: q.mj, ml: q.ml, ms: q.ms }));
          z.forEach((q, j) => { (ex[j] = ex[j] || []).push(q.E * 1e6); (wk[j] = wk[j] || []).push(q.weak * 1e6); (sg[j] = sg[j] || []).push(q.strong * 1e6); });
        }
        const terms = [];
        meta.forEach(m => { if (terms.indexOf(m.term) < 0) terms.push(m.term); });
        terms.sort((a, b) => { const ja = +a.split('/')[0].slice(2), jb = +b.split('/')[0].slice(2); const la = 'SPDF'.indexOf(a[1]), lb = 'SPDF'.indexOf(b[1]); return (jb - ja) || (lb - la); });
        curves = { Bs: Bs, ex: ex, wk: wk, sg: sg, meta: meta, terms: terms };
      }
      const ctl = env.controls;
      let cB, cR, cL;
      if (!env.stage) {
        UI.seg(ctl, { label: 'Level', options: [[2, '$n = 2$'], [3, '$n = 3$']], value: st.n, onChange: v => { st.n = +v; st.bmax = RANGES[st.n][2]; st.B = Math.min(st.B, st.bmax); syncR(); build(); } });
        cR = UI.seg(ctl, { label: 'Field range', options: RANGES[st.n].map((b, i) => [i, '0 to ' + b + ' T']), value: RANGES[st.n].indexOf(st.bmax) >= 0 ? RANGES[st.n].indexOf(st.bmax) : 2, onChange: v => { st.bmax = RANGES[st.n][+v]; st.B = Math.min(st.B, st.bmax); cB.input.max = String(st.bmax); cB.input.step = String(st.bmax / 400); cB.set(st.B, true); build(); } });
        cB = UI.slider(ctl, { label: 'Field $B$', min: 0, max: st.bmax, step: st.bmax / 400, value: st.B, fmt: v => v.toFixed(st.bmax < 0.5 ? 3 : 2) + ' T', onInput: v => { st.B = v; } });
        UI.toggle(ctl, { label: 'Weak-field lines (Landé $g$)', value: st.weak, onChange: v => { st.weak = v; } });
        UI.toggle(ctl, { label: 'Strong-field lines ($m_l + 2m_s$)', value: st.strong, onChange: v => { st.strong = v; } });
        cL = UI.toggle(ctl, { label: 'Lamb shift of $2S_{1/2}$', value: st.lamb, onChange: v => { st.lamb = v; build(); } });
        const row = UI.row(ctl);
        const bp = UI.button(row, { label: 'Sweep the field', kind: 'primary', onClick: () => { st.playing = !st.playing; if (st.playing && st.B >= st.bmax * 0.99) st.B = 0; bp.setLabel(st.playing ? 'Pause' : 'Sweep the field'); } });
        UI.msg(ctl, 'Energies are measured from the Bohr energy $E_n$, in micro-electron-volts ($1\\ \\mu\\text{eV} \\leftrightarrow 0.242$ GHz). Each curve is one state, colored by the fine-structure level it starts from at $B = 0$.');
      }
      function syncR() {
        if (!cR) return;
        const wrap = cR.el.querySelector('.seg');
        wrap.querySelectorAll('button').forEach((b, i) => { b.innerHTML = QM.mdInline('0 to ' + RANGES[st.n][i] + ' T'); });
        const ri = RANGES[st.n].indexOf(st.bmax); cR.set(ri >= 0 ? ri : 2, true);
        cB.input.max = String(st.bmax); cB.input.step = String(st.bmax / 400); cB.set(st.B, true);
        cL.el.hidden = st.n !== 2;
      }
      syncR();
      const ro = UI.readouts(env.readoutsEl, [{ key: 'B', label: 'field $B$' }, { key: 'z', label: '$\\mu_B B$' }, { key: 'fs', label: 'fine structure' }, { key: 'r', label: 'ratio' }, { key: 'g', label: 'regime' }]);
      build();
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) { st.B += dt * st.bmax / 8; if (st.B >= st.bmax) { st.B = st.bmax; st.playing = false; } if (cB) cB.set(st.B, true); }
        draw();
      });
      function draw() {
        build();
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs;
        const cols = [c.purple, c.teal, c.coral, c.sky, c.gold];
        const top = Math.round(fs * 3.6), bot = Math.round(fs * (env.stage ? 4.6 : 3.6)), padL = Math.round(fs * 4.6), padR = Math.round(fs * 7.2);
        let ylo = Infinity, yhi = -Infinity;
        curves.ex.forEach(a => a.forEach(v => { ylo = Math.min(ylo, v); yhi = Math.max(yhi, v); }));
        const span = yhi - ylo; ylo -= span * 0.06; yhi += span * 0.06;
        const F = P.frame(padL, top, w - padL - padR, hh - top - bot, [0, st.bmax], [ylo, yhi]);
        P.grid(ctx, F, c, { font: fs, ny: 6, nx: 5, fmtX: v => String(+v.toPrecision(3)) });
        lab(ctx, 'E − Eₙ (μeV)', F.x - padL + fs * 0.4, F.y - fs * 0.8, fs, c.fg3);
        mono(ctx, 'B (tesla)', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        // legend: terms
        legendRow(ctx, curves.terms.map((t, i) => [t.replace('1/2', '₁/₂').replace('3/2', '₃/₂').replace('5/2', '₅/₂'), cols[i % 5]]), F.x + fs * 7, F.y - fs * 0.8, fs, c);
        const colOf = m => cols[curves.terms.indexOf(m.term) % 5];
        const Bs = curves.Bs;
        // cfg.reveal (lecture use): draw the exact curves only up to the current field, so they grow as B sweeps
        const upto = cfg.reveal ? Math.max(0.004, st.B / st.bmax) : 1;
        if (st.weak) curves.wk.forEach((a, j) => P.path(ctx, F, Bs, a, { color: colOf(curves.meta[j]), width: S.thin, alpha: 0.55 }));
        if (st.strong) curves.sg.forEach((a, j) => P.path(ctx, F, Bs, a, { color: colOf(curves.meta[j]), width: S.thin, alpha: 0.55 }));
        curves.ex.forEach((a, j) => P.path(ctx, F, Bs, a, { color: colOf(curves.meta[j]), width: S.lw, upto: upto }));
        // current field
        const z = X.zeeman(st.n, st.B, { lamb: st.lamb });
        P.vline(ctx, F, st.B, { color: c.fg3, width: 1 });
        z.forEach((q, j) => P.dot(ctx, F.X(st.B), F.Y(q.E * 1e6), { r: S.dot, color: colOf(curves.meta[j]), ring: c.bg }));
        // right labels: strong-field value m_l + 2 m_s when the field is strong at the right edge
        const fsplit = (HY.Efs(st.n, st.n - 0.5) - HY.Efs(st.n, 0.5)) * 1e6;
        const zmax = HY.muB * st.bmax * 1e6;
        const la = cfg.reveal ? U.clamp((upto - 0.86) / 0.12, 0, 1) : 1; // right-edge labels wait for the curves
        if (zmax > 1.5 * fsplit) {
          const groups = {};
          curves.meta.forEach((m, j) => { const k = m.ml + 2 * m.ms; (groups[k] = groups[k] || []).push(curves.ex[j][Bs.length - 1]); });
          mono(ctx, 'mₗ + 2mₛ', F.x + F.w + fs * 0.6, F.y - fs * 0.8, fs - 1, c.fg3, 'left', 'alphabetic', la);
          Object.keys(groups).forEach(k => { const v = groups[k].reduce((a, b) => a + b, 0) / groups[k].length; const kk = +k; mono(ctx, (kk > 0 ? '+' : kk < 0 ? '−' : '') + Math.abs(kk), F.x + F.w + fs * 0.8, F.Y(v) + fs * 0.35, fs, c.fg2, 'left', 'alphabetic', la); });
        } else {
          // label sublevels by m_j at the right edge (weak field)
          const seen = [];
          curves.meta.forEach((m, j) => { const y = F.Y(curves.ex[j][Bs.length - 1]); if (seen.some(s => Math.abs(s - y) < fs * 0.95)) return; seen.push(y); mono(ctx, 'mⱼ ' + X.frac2(m.mj).replace('−', '−'), F.x + F.w + fs * 0.6, y + fs * 0.35, fs - 1, colOf(m), 'left', 'alphabetic', la); });
        }
        if (env.stage) mono(ctx, 'B = ' + st.B.toFixed(2) + ' T     μB·B = ' + (HY.muB * st.B * 1e6).toFixed(1) + ' μeV', F.x, hh - fs * 0.5, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const zb = HY.muB * st.B * 1e6, ratio = zb / fsplit;
        ro.set('B', st.B.toFixed(3) + ' T'); ro.set('z', zb.toFixed(2) + ' μeV'); ro.set('fs', fsplit.toFixed(2) + ' μeV'); ro.set('r', ratio.toFixed(3)); ro.set('g', ratio < 0.25 ? 'weak field' : ratio > 3 ? 'strong field' : 'in between');
      }
      let lastB = null;
      return {
        set(p) { if (p.n) { st.n = p.n; } if (p.bmax) st.bmax = p.bmax; if (p.B !== undefined) st.B = p.B; ['weak', 'strong', 'lamb'].forEach(k => { if (p[k] !== undefined) st[k] = p[k]; }); if (p.play !== undefined) st.playing = p.play; build(); },
        frame(s) { const v = animValues(cfg, { B: cfg.B !== undefined ? cfg.B : st.B }, s); if (cfg.anim) { st.B = v.B; if (v.weak !== undefined) st.weak = v.weak; if (v.strong !== undefined) st.strong = v.strong; } if (st.B !== lastB) lastB = st.B; draw(); }
      };
    }
  });

  // ======================================================================
  // variational — <H>(b) for a trial family in a chosen potential, with the exact ground energy
  // cfg: { potential, trial, b, potentials, trials, anim }      set({ potential, trial, b, findMin })
  // ======================================================================
  QM.sim('variational', {
    title: 'Variational principle',
    tag: 'VARIATIONAL METHOD',
    mount(env, cfg) {
      const pots = cfg.potentials || ['ho', 'quartic', 'vee', 'delta'], trials = cfg.trials || ['gauss', 'expo', 'lor'];
      const st = { pot: cfg.potential || pots[0], trial: cfg.trial || trials[0], b: cfg.b !== undefined ? cfg.b : 1.6 };
      const BMIN = 0.1, BMAX = 6;
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      const u2b = u => BMIN * Math.pow(BMAX / BMIN, u), b2u = b => Math.log(b / BMIN) / Math.log(BMAX / BMIN);
      const ctl = env.controls;
      let cb = null;
      if (!env.stage) {
        if (pots.length > 1) UI.seg(ctl, { label: 'Potential', options: pots.map(k => [k, X.varPots[k].label]), value: st.pot, onChange: v => { st.pot = v; } });
        if (trials.length > 1) UI.seg(ctl, { label: 'Trial family', options: trials.map(k => [k, X.varTrials[k].label]), value: st.trial, onChange: v => { st.trial = v; } });
        cb = UI.slider(ctl, { label: 'Parameter $b$', min: 0, max: 1, step: 0.001, value: b2u(st.b), fmt: u => u2b(u).toFixed(3), onInput: u => { st.b = u2b(u); } });
        const row = UI.row(ctl);
        UI.button(row, { label: 'Jump to the minimum', kind: 'primary', onClick: () => { const m = X.varMin(st.trial, st.pot); if (isFinite(m.E)) { st.b = m.b; cb.set(b2u(st.b), true); } } });
        UI.msg(ctl, 'Units: $\\hbar = m = 1$. The trial functions are $e^{-bx^2}$, $e^{-b|x|}$, and $1/(x^2 + b^2)$, each normalized. The delta well is $V = -\\delta(x)$, with exact $E_0 = -\\tfrac12$.');
      }
      const ro = UI.readouts(env.readoutsEl, [{ key: 'b', label: '$b$' }, { key: 'H', label: '$\\langle H\\rangle(b)$' }, { key: 'm', label: 'lowest $\\langle H\\rangle$' }, { key: 'e', label: 'exact $E_0$' }, { key: 'err', label: 'error at best' }, { key: 'ov', label: 'overlap $|\\langle\\psi_0|\\psi_b\\rangle|^2$' }]);
      env.loop(() => { if (!env.stage) draw(); });
      const YR = { ho: [0.3, 1.5], quartic: [0.45, 2.0], vee: [0.6, 1.8], delta: [-0.62, 0.32] };
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h, fs = S.fs, wide = w / hh >= 1.35;
        const top = Math.round(fs * 2.4), bot = Math.round(fs * (env.stage ? 4.6 : 3.6)), padL = Math.round(fs * 3.8);
        const Pp = X.varPots[st.pot], Tt = X.varTrials[st.trial], ex = X.varExact(st.pot);
        const E0 = Pp.exact, mn = X.varMin(st.trial, st.pot), Hb = X.varH(st.trial, st.pot, st.b);
        let RA, RB;
        if (wide) { const split = Math.round(w * 0.55); RA = { x: padL, y: top, w: split - padL - fs * 1.5, h: hh - top - bot }; RB = { x: split + fs * 2.4, y: top, w: w - split - fs * 3.6, h: hh - top - bot }; }
        else { const h1 = (hh - top - bot - fs * 4) / 2; RA = { x: padL, y: top, w: w - padL - fs, h: h1 }; RB = { x: fs * 1.2, y: top + h1 + fs * 4, w: w - fs * 2.4, h: h1 }; }
        // ----- <H>(b) -----
        const yr = YR[st.pot];
        const F = P.frame(RA.x, RA.y, RA.w, RA.h, [Math.log10(BMIN), Math.log10(BMAX)], yr);
        P.grid(ctx, F, c, { font: fs, ny: 5, xticks: logTickVals(Math.log10(BMIN), Math.log10(BMAX)).filter(v => v !== 0.2 && v !== 0.02).map(Math.log10), fmtX: v => String(+Math.pow(10, v).toPrecision(2)), zero: st.pot === 'delta' });
        ptitle(ctx, F, '⟨H⟩ for the trial ' + (st.trial === 'lor' ? '1/(x² + b²)' : st.trial === 'gauss' ? 'exp(−bx²)' : 'exp(−b|x|)') + ' versus b', fs, c);
        mono(ctx, 'b', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        P.hline(ctx, F, E0, { color: c.teal, width: S.thin + 0.6 });
        mono(ctx, 'exact E₀ = ' + E0.toFixed(4), F.x + F.w - 4, F.Y(E0) + fs * 1.3, fs - 1, c.teal, 'right');
        if (isFinite(mn.E)) {
          // cfg.trace (lecture use): draw only the part of the curve the animation has visited, and mark the minimum once reached
          const tr = cfg.trace && st.seen ? st.seen : null;
          const lb0 = tr ? Math.log10(Math.max(BMIN, tr[0])) : Math.log10(BMIN), lb1 = tr ? Math.log10(Math.min(BMAX, tr[1])) : Math.log10(BMAX);
          const bs = N.linspace(lb0, Math.max(lb0 + 1e-6, lb1), 300), hs = Array.from(bs).map(lb => X.varH(st.trial, st.pot, Math.pow(10, lb)));
          P.path(ctx, F, bs, hs, { color: c.purple, width: S.lw });
          // the gap between the best bound and the truth
          if (!tr || Math.abs(Math.log(st.b / mn.b)) < 0.02) {
            P.dot(ctx, F.X(Math.log10(mn.b)), F.Y(mn.E), { r: S.dot + 1, color: c.gold, ring: c.bg });
            mono(ctx, 'lowest ' + mn.E.toFixed(4), F.X(Math.log10(mn.b)), F.Y(mn.E) - fs * 0.9, fs - 1, c.gold, 'center');
          }
          if (Hb <= yr[1] && Hb >= yr[0]) { P.vline(ctx, F, Math.log10(st.b), { color: c.fg3, width: 1, y0: yr[0], y1: Hb }); P.dot(ctx, F.X(Math.log10(st.b)), F.Y(Hb), { r: S.dot + 1, color: c.purple, ring: c.bg }); }
          else P.vline(ctx, F, Math.log10(st.b), { color: c.fg3, width: 1 });
        } else {
          lab(ctx, '⟨H⟩ is infinite for every b.', F.x + F.w / 2, F.y + F.h * 0.42, fs + 2, c.coral, 'center');
          P.text(ctx, 'The 1/x² tails make ⟨x⁴⟩ diverge.', F.x + F.w / 2, F.y + F.h * 0.42 + fs * 1.6, { font: P.fonts.tick(fs + 1), color: c.fg2, align: 'center' });
        }
        // ----- wave functions -----
        const vr = Pp.view, G = P.frame(RB.x, RB.y, RB.w, RB.h, vr, [st.pot === 'delta' ? -0.08 : -0.08, 1.12]);
        P.grid(ctx, G, c, { font: fs, yticks: [0], ylabels: false, nx: 4 });
        ptitle(ctx, G, 'Trial (purple) and exact ground state (teal)', fs, c);
        const xs = N.linspace(vr[0], vr[1], 360);
        if (!Pp.delta) {
          const Vs = Array.from(xs).map(x => Pp.V(x)), vtop = Math.max(...Vs);
          P.potential(ctx, G, xs, Vs.map(v => 1.05 * v / vtop), c, { alpha: 0.5, base: -0.08 });
        } else { P.vline(ctx, G, 0, { color: c.potentialLine, width: env.stage ? 4 : 3, y0: -0.08, y1: 1.1 }); }
        let emx = 1e-9; for (let i = 0; i < ex.x.length; i++) emx = Math.max(emx, Math.abs(ex.psi[i]));
        const nb = Tt.norm(st.b);
        const exi = Array.from(xs).map(x => { const u = (x - ex.x[0]) / ex.dx, i = Math.max(0, Math.min(ex.x.length - 2, Math.floor(u))), f = u - i; return ex.psi[i] + (ex.psi[i + 1] - ex.psi[i]) * f; });
        P.path(ctx, G, xs, exi.map(v => v / emx), { color: c.teal, width: S.lw });
        P.path(ctx, G, xs, Array.from(xs).map(x => nb * Tt.f(x, st.b) / emx), { color: c.purple, width: S.lw });
        mono(ctx, 'x', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        if (env.stage) mono(ctx, 'b = ' + st.b.toFixed(3) + '    ⟨H⟩ = ' + (isFinite(Hb) ? Hb.toFixed(4) : '∞') + '    exact E₀ = ' + E0.toFixed(4), RA.x, hh - fs * 0.5, fs, c.fg2);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
        const ov = Math.min(1, X.varOverlap(st.trial, st.pot, st.b));
        ro.set('b', st.b.toFixed(3)); ro.set('H', isFinite(Hb) ? Hb.toFixed(4) : '∞'); ro.set('m', isFinite(mn.E) ? mn.E.toFixed(4) : '∞'); ro.set('e', E0.toFixed(4));
        ro.set('err', isFinite(mn.E) ? (100 * (mn.E - E0) / Math.abs(E0)).toFixed(2) + ' %' : '—'); ro.set('ov', ov.toFixed(4));
      }
      return {
        set(p) { if (p.potential) st.pot = p.potential; if (p.trial) st.trial = p.trial; if (p.b !== undefined) st.b = p.b; if (p.findMin) { const m = X.varMin(st.trial, st.pot); if (isFinite(m.E)) st.b = m.b; } if (cb) cb.set(b2u(st.b), true); },
        frame(s) {
          if (cfg.anim) {
            const v = animValues(cfg, { b: cfg.b !== undefined ? cfg.b : st.b }, s); st.b = v.b; if (v.potential) st.pot = v.potential; if (v.trial) st.trial = v.trial;
            if (cfg.trace) {
              // range of b visited so far: sample the (deterministic) animation from the start of the scene to now
              let lo = st.b, hi = st.b;
              for (let i = 0; i <= 80; i++) {
                const t = s.T * i / 80; let k = 0; for (let j = 0; j < s.cues.length; j++) if (s.cues[j] <= t + 1e-6) k = j;
                const bb = animValues(cfg, { b: cfg.b !== undefined ? cfg.b : st.b }, Object.assign({}, s, { T: t, cue: k })).b;
                lo = Math.min(lo, bb); hi = Math.max(hi, bb);
              }
              st.seen = [lo, hi];
            }
          }
          draw();
        }
      };
    }
  });

  // ======================================================================
  // wkb — WKB quantization versus exact levels; WKB tunneling versus exact transmission; Gamow model
  // cfg: { mode: 'levels'|'tunnel'|'gamow', potential, level, barrier, V0, width, E, r0, isotope, anim }
  // set({ mode, potential, level, barrier, V0, width, E, r0, isotope })
  // ======================================================================
  QM.sim('wkb', {
    title: 'The WKB approximation',
    tag: 'SEMICLASSICAL METHODS',
    mount(env, cfg) {
      const modes = cfg.modes || ['levels', 'tunnel', 'gamow'];
      const st = { mode: cfg.mode || modes[0], pot: cfg.potential || 'quartic', sel: cfg.level || 1, shape: cfg.barrier || 'gauss', V0: cfg.V0 || 2, w: cfg.width || 1, E: cfg.E !== undefined ? cfg.E : 0.8, r0: cfg.r0 || 1.4, iso: cfg.isotope !== undefined ? cfg.isotope : 4 };
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 9 });
      let lev = null, levKey = '', tun = null, tunKey = '';
      function buildLevels() {
        if (levKey === st.pot) return; levKey = st.pot;
        const p = X.wkbPots[st.pot], ex = X.wkbExact(st.pot, 9), wk = [];
        for (let n = 1; n <= 9; n++) wk.push(X.wkbEnergy(st.pot, n));
        lev = { p: p, ex: ex, wk: wk };
      }
      function buildTunnel() {
        const k = st.shape + ':' + st.V0 + ':' + st.w; if (k === tunKey) return; tunKey = k;
        const n = 110, Es = [], Te = [], Tw = [];
        for (let i = 0; i < n; i++) { const E = st.V0 * (0.02 + 1.23 * i / (n - 1)); Es.push(E / st.V0); Te.push(X.tunnelExact(st.shape, st.V0, st.w, E, 400)); Tw.push(E < st.V0 ? Math.exp(-2 * X.tunnelGamma(st.shape, st.V0, st.w, E)) : NaN); }
        tun = { Es: Es, Te: Te, Tw: Tw };
      }
      const ctl = env.controls;
      const C = {};
      if (!env.stage) {
        if (modes.length > 1) UI.seg(ctl, { label: 'Mode', options: modes.map(m => [m, { levels: 'Energy levels', tunnel: 'Tunneling', gamow: 'Alpha decay' }[m]]), value: st.mode, onChange: v => { st.mode = v; sync(); } });
        C.pot = UI.seg(ctl, { label: 'Potential', options: ['ho', 'quartic', 'vee'].map(k => [k, X.wkbPots[k].label]), value: st.pot, onChange: v => { st.pot = v; st.sel = 1; C.lev.set(1, true); } });
        C.lev = UI.seg(ctl, { label: 'Show the state $n$', options: [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), value: st.sel, onChange: v => { st.sel = +v; } });
        C.shape = UI.seg(ctl, { label: 'Barrier', options: ['rect', 'gauss', 'tri', 'para'].map(k => [k, X.barriers[k].label]), value: st.shape, onChange: v => { st.shape = v; } });
        C.V0 = UI.slider(ctl, { label: 'Height $V_0$', min: 0.5, max: 6, step: 0.05, value: st.V0, onInput: v => { const f = st.E / st.V0; st.V0 = v; st.E = f * v; } });
        C.w = UI.slider(ctl, { label: 'Width $w$', min: 0.3, max: 4, step: 0.02, value: st.w, onInput: v => { st.w = v; } });
        C.E = UI.slider(ctl, { label: 'Energy $E/V_0$', min: 0.02, max: 1.2, step: 0.002, value: st.E / st.V0, fmt: v => v.toFixed(3), onInput: v => { st.E = v * st.V0; } });
        C.r0 = UI.slider(ctl, { label: 'Nuclear radius $R = r_0 A^{1/3}$, $r_0$ (fm)', min: 1.1, max: 1.7, step: 0.01, value: st.r0, onInput: v => { st.r0 = v; } });
        C.iso = UI.seg(ctl, { label: 'Isotope', options: X.gamow.data.map((d, i) => [i, d[0].replace(/^(\d+)/, m => m.split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join(''))]), value: st.iso, onChange: v => { st.iso = +v; } });
        C.msg = UI.msg(ctl, '');
      }
      function sync() {
        if (!C.pot) return;
        const L = st.mode === 'levels', T = st.mode === 'tunnel', G_ = st.mode === 'gamow';
        C.pot.el.hidden = C.lev.el.hidden = !L;
        C.shape.el.hidden = C.V0.el.hidden = C.w.el.hidden = C.E.el.hidden = !T;
        C.r0.el.hidden = C.iso.el.hidden = !G_;
        C.msg.set(L ? 'Units $\\hbar = m = 1$. Purple: exact levels (finite differences). Teal: WKB, from $\\int p\\,dx = (n - \\tfrac12)\\pi\\hbar$, or $(n - \\tfrac14)\\pi\\hbar$ with one hard wall.'
          : T ? 'Units $\\hbar = m = 1$. Exact $T$ from transfer matrices through 400 thin slices of the barrier; WKB from $T \\approx e^{-2\\gamma}$ with $\\gamma = \\int \\sqrt{2m(V - E)}\\,dx/\\hbar$.'
            : 'Polonium isotopes decaying to lead ($Z = 82$). Model: an alpha particle with energy $Q$ bouncing inside radius $R$, escaping with probability $e^{-2\\gamma}$ per hit. Gold points are measured half-lives.');
        readouts();
      }
      let ro = null, roMode = '';
      function readouts() {
        if (roMode === st.mode) return; roMode = st.mode; env.readoutsEl.innerHTML = '';
        ro = UI.readouts(env.readoutsEl, st.mode === 'levels' ? [{ key: 'a', label: 'level $n$' }, { key: 'b', label: 'exact $E_n$' }, { key: 'c', label: 'WKB $E_n$' }, { key: 'd', label: 'error' }, { key: 'e', label: 'turning points' }]
          : st.mode === 'tunnel' ? [{ key: 'a', label: '$E/V_0$' }, { key: 'b', label: 'exact $T$' }, { key: 'c', label: 'WKB $e^{-2\\gamma}$' }, { key: 'd', label: 'ratio exact / WKB' }, { key: 'e', label: '$2\\gamma$' }]
            : [{ key: 'a', label: '$R$, $b$ (fm)' }, { key: 'b', label: 'barrier top' }, { key: 'c', label: 'model $t_{1/2}$' }, { key: 'd', label: 'measured $t_{1/2}$' }, { key: 'e', label: 'model / measured' }]);
      }
      sync(); readouts();
      env.loop(() => { if (!env.stage) draw(); });
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        readouts();
        if (st.mode === 'levels') drawLevels(ctx, w, hh, c); else if (st.mode === 'tunnel') drawTunnel(ctx, w, hh, c); else drawGamow(ctx, w, hh, c);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      function rects(w, hh, frac) {
        const fs = S.fs, top = Math.round(fs * 2.4), bot = Math.round(fs * (env.stage ? 4.6 : 3.6)), padL = Math.round(fs * 3.8);
        if (w / hh >= 1.35) { const split = Math.round(w * frac); return [{ x: padL, y: top, w: split - padL - fs * 2.2, h: hh - top - bot }, { x: split + fs * 3.4, y: top, w: w - split - fs * 4.6, h: hh - top - bot }]; }
        const h1 = (hh - top - bot - fs * 4.2) / 2; return [{ x: padL, y: top, w: w - padL - fs * 1.4, h: h1 }, { x: padL, y: top + h1 + fs * 4.2, w: w - padL - fs * 1.4, h: h1 }];
      }
      function drawLevels(ctx, w, hh, c) {
        buildLevels();
        const fs = S.fs, p = lev.p, ex = lev.ex, R = rects(w, hh, 0.58);
        const F = P.frame(R[0].x, R[0].y, R[0].w, R[0].h, p.view, [p.wall ? -0.2 : -0.25, p.Emax]);
        P.grid(ctx, F, c, { font: fs, ny: 5, nx: 6, zero: false });
        ptitle(ctx, F, 'Levels: exact (purple) and WKB (teal)', fs, c);
        mono(ctx, 'x', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const xs = N.linspace(p.view[0], p.view[1], 400), Vs = Array.from(xs).map(x => (x < 0 && p.wall ? 1e9 : p.V(x)));
        P.potential(ctx, F, xs, Vs, c, { alpha: 0.6, base: F.yr[0] });
        const nmax = ex.E.filter(E => E < p.Emax * 0.97).length;
        for (let k = 0; k < Math.min(nmax, 8); k++) {
          const Ee = ex.E[k], Ew = lev.wk[k], on = k + 1 === st.sel;
          const te = X.wkbTurning(st.pot, Ee), tw = X.wkbTurning(st.pot, Ew);
          P.hline(ctx, F, Ee, { color: c.purple, width: on ? S.lw : S.thin + 0.4, x0: te[0], x1: te[1] });
          P.hline(ctx, F, Ew, { color: c.teal, width: on ? S.lw - 0.6 : S.thin, x0: tw[0], x1: tw[1] });
          mono(ctx, 'n=' + (k + 1), F.x + F.w - 4, F.Y(Ee) - 4, fs - 2, on ? c.fg : c.fg2, 'right');
        }
        // the selected state, exact and WKB
        const k = st.sel - 1;
        if (k < nmax) {
          const Ee = ex.E[k], Ew = lev.wk[k];
          const gap = (k + 1 < ex.E.length ? ex.E[k + 1] : Ee * 1.3) - Ee, gap0 = k > 0 ? Ee - ex.E[k - 1] : gap;
          const amp = 0.45 * Math.min(gap, gap0);
          const psi = ex.psi[k]; let mx = 1e-9; for (let i = 0; i < psi.length; i++) mx = Math.max(mx, Math.abs(psi[i]));
          const xg = [], ye = [], yw = [];
          const wv = X.wkbPsi(st.pot, k + 1, Ew, Array.from(ex.x));
          let i0 = 0, i1 = ex.x.length - 1;
          while (i0 < i1 && Math.abs(psi[i0]) < 0.02 * mx) i0++;
          while (i1 > i0 && Math.abs(psi[i1]) < 0.02 * mx) i1--;
          for (let i = i0; i <= i1; i++) { const x = ex.x[i]; if (x < p.view[0] || x > p.view[1]) continue; xg.push(x); ye.push(Ee + amp * psi[i] / mx); const v = wv[i] / mx; yw.push(Math.abs(v) > 1.5 ? NaN : Ew + amp * v); }
          P.path(ctx, F, xg, ye, { color: c.purple, width: S.lw });
          P.path(ctx, F, xg, yw, { color: c.teal, width: S.thin + 0.6 });
        }
        // errors
        const errs = []; for (let i = 0; i < 8; i++) errs.push(Math.abs(lev.wk[i] - ex.E[i]) / Math.abs(ex.E[i]));
        const G = P.frame(R[1].x, R[1].y, R[1].w, R[1].h, [0.4, 8.6], [-5, 0]);
        P.grid(ctx, G, c, { font: fs, yticks: [-5, -4, -3, -2, -1, 0], fmtY: v => ({ '-5': '0.001%', '-4': '0.01%', '-3': '0.1%', '-2': '1%', '-1': '10%', '0': '100%' })[String(v)], xticks: [1, 2, 3, 4, 5, 6, 7, 8], fmtX: v => String(v), zero: false });
        ptitle(ctx, G, 'WKB error |E_WKB − E| / E', fs, c);
        mono(ctx, 'n', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        if (st.pot === 'ho') {
          lab(ctx, 'Exact for the oscillator:', G.x + G.w / 2, G.y + G.h * 0.4, fs + 1, c.teal, 'center');
          P.text(ctx, 'every level, (n − ½)ħω', G.x + G.w / 2, G.y + G.h * 0.4 + fs * 1.6, { font: P.fonts.tick(fs + 1), color: c.fg2, align: 'center' });
        } else {
          const bw = G.X(0.55) - G.X(0);
          errs.forEach((e, i) => { const v = Math.max(-5, Math.log10(e)); const x0 = G.X(i + 1) - bw / 2, y1 = G.Y(v); ctx.save(); ctx.fillStyle = i + 1 === st.sel ? c.teal : c.sky; ctx.globalAlpha = i + 1 === st.sel ? 1 : 0.75; ctx.fillRect(x0, y1, bw, G.Y(-5) - y1); ctx.restore(); mono(ctx, (100 * e < 1 ? (100 * e).toFixed(2) : (100 * e).toFixed(1)) + '%', G.X(i + 1), y1 - 6, fs - 2, c.fg2, 'center'); });
        }
        if (env.stage) mono(ctx, 'n = ' + st.sel + '    exact ' + ex.E[k].toFixed(4) + '    WKB ' + lev.wk[k].toFixed(4), R[0].x, hh - fs * 0.5, fs, c.fg2);
        const tp = X.wkbTurning(st.pot, lev.wk[k]);
        ro.set('a', String(st.sel)); ro.set('b', ex.E[k].toFixed(4)); ro.set('c', lev.wk[k].toFixed(4)); ro.set('d', (100 * errs[k]).toFixed(2) + ' %'); ro.set('e', tp[0].toFixed(2) + ', ' + tp[1].toFixed(2));
      }
      function drawTunnel(ctx, w, hh, c) {
        buildTunnel();
        const fs = S.fs, B = X.barriers[st.shape], R = rects(w, hh, 0.5);
        const vw = B.view(st.w), F = P.frame(R[0].x, R[0].y, R[0].w, R[0].h, vw, [-0.12 * st.V0, 1.3 * st.V0]);
        P.grid(ctx, F, c, { font: fs, ny: 4, nx: 5 });
        ptitle(ctx, F, 'Barrier, energy, and the forbidden region', fs, c);
        mono(ctx, 'x', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const xs = N.linspace(vw[0], vw[1], 500), Vs = Array.from(xs).map(x => B.V(x, st.V0, st.w));
        P.potential(ctx, F, xs, Vs, c, { alpha: 0.6, base: 0 });
        // forbidden region between E and V
        ctx.save(); F.clip(ctx); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.28;
        for (let i = 0; i < xs.length - 1; i++) { if (Vs[i] > st.E) { const x0 = F.X(xs[i]), x1 = F.X(xs[i + 1]); ctx.fillRect(x0, F.Y(Vs[i]), x1 - x0 + 0.6, F.Y(st.E) - F.Y(Vs[i])); } }
        ctx.restore();
        P.hline(ctx, F, st.E, { color: c.gold, width: S.thin + 0.6 });
        mono(ctx, 'E', F.x + 4, F.Y(st.E) - 6, fs - 1, c.gold);
        const g = X.tunnelGamma(st.shape, st.V0, st.w, st.E), Te = X.tunnelExact(st.shape, st.V0, st.w, st.E, 400), Tw = st.E < st.V0 ? Math.exp(-2 * g) : NaN;
        if (st.E < st.V0) mono(ctx, 'γ = ' + g.toFixed(3), F.X((B.span(st.w)[0] + B.span(st.w)[1]) / 2), F.Y(1.18 * st.V0), fs, c.purple, 'center');
        // T versus E
        const lo = Math.min(-6, Math.floor(Math.log10(Math.max(1e-30, Math.min(...tun.Te.filter(v => v > 0)))))), lo2 = Math.max(lo, -14);
        const G = P.frame(R[1].x, R[1].y, R[1].w, R[1].h, [0, 1.25], [lo2, 0.2]);
        const yt = []; for (let k = lo2; k <= 0; k += (lo2 < -8 ? 2 : 1)) yt.push(k);
        P.grid(ctx, G, c, { font: fs, yticks: yt, fmtY: X.pow10, xticks: [0, 0.25, 0.5, 0.75, 1, 1.25], zero: false });
        ptitle(ctx, G, 'Transmission T versus E / V₀ (log scale)', fs, c);
        mono(ctx, 'E / V₀', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const L10 = a => a.map(v => (v > 0 ? Math.log10(v) : NaN));
        P.path(ctx, G, tun.Es, L10(tun.Te), { color: c.purple, width: S.lw });
        P.path(ctx, G, tun.Es, L10(tun.Tw), { color: c.teal, width: S.lw - 0.4 });
        P.vline(ctx, G, 1, { color: c.fg3, width: 1 });
        P.vline(ctx, G, st.E / st.V0, { color: c.gold, width: 1.2 });
        if (Te > 0) P.dot(ctx, G.X(st.E / st.V0), G.Y(Math.log10(Te)), { r: S.dot, color: c.purple, ring: c.bg });
        if (Tw > 0) P.dot(ctx, G.X(st.E / st.V0), G.Y(Math.log10(Tw)), { r: S.dot, color: c.teal, ring: c.bg });
        legendRow(ctx, [['exact', c.purple], ['WKB e⁻²ᵞ', c.teal]], G.x + G.w - fs * 13, G.y + G.h - fs * 0.9, fs, c);
        if (env.stage) mono(ctx, 'E/V₀ = ' + (st.E / st.V0).toFixed(2) + '    exact T = ' + U.sig(Te, 3) + '    WKB = ' + (isFinite(Tw) ? U.sig(Tw, 3) : '—') + (isFinite(Tw) ? '    ratio ' + (Te / Tw).toFixed(2) : ''), R[0].x, hh - fs * 0.5, fs, c.fg2);
        ro.set('a', (st.E / st.V0).toFixed(3)); ro.set('b', U.sig(Te, 4)); ro.set('c', isFinite(Tw) ? U.sig(Tw, 4) : 'above the top'); ro.set('d', isFinite(Tw) ? (Te / Tw).toFixed(3) : '—'); ro.set('e', (2 * g).toFixed(3));
      }
      function drawGamow(ctx, w, hh, c) {
        const fs = S.fs, Gm = X.gamow, R = rects(w, hh, 0.4), d = Gm.data[st.iso];
        const r = Gm.halfLife(d[2], d[1], 82, st.r0);
        // potential
        const F = P.frame(R[0].x, R[0].y, R[0].w, R[0].h, [0, 60], [-8, 34]);
        P.grid(ctx, F, c, { font: fs, ny: 4, nx: 4 });
        ptitle(ctx, F, d[0].replace(/^(\d+)/, m => m.split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('')) + ': Coulomb barrier and Q (MeV)', fs, c);
        mono(ctx, 'r (fm)', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const rs = N.linspace(0, 60, 500), Vs = Array.from(rs).map(x => (x < r.R ? -6 : 2 * 82 * Gm.ke / x));
        P.potential(ctx, F, rs, Vs, c, { alpha: 0.6, base: -8 });
        ctx.save(); F.clip(ctx); ctx.fillStyle = c.purple; ctx.globalAlpha = 0.28;
        for (let i = 0; i < rs.length - 1; i++) if (rs[i] > r.R && rs[i] < r.b) { const x0 = F.X(rs[i]), x1 = F.X(rs[i + 1]); ctx.fillRect(x0, F.Y(Vs[i]), x1 - x0 + 0.6, F.Y(d[2]) - F.Y(Vs[i])); }
        ctx.restore();
        P.hline(ctx, F, d[2], { color: c.gold, width: S.thin + 0.6 });
        mono(ctx, 'Q = ' + d[2].toFixed(2), F.x + F.w - 4, F.Y(d[2]) - 6, fs - 1, c.gold, 'right');
        mono(ctx, 'R', F.X(r.R), F.Y(-6) + fs * 1.2, fs - 1, c.fg2, 'center');
        mono(ctx, 'b', Math.min(F.X(r.b), F.x + F.w - 6), F.Y(d[2]) + fs * 1.3, fs - 1, c.fg2, 'center');
        // log t vs 1/sqrt(Q)
        const xr = [0.32, 0.46], G = P.frame(R[1].x, R[1].y, R[1].w, R[1].h, xr, [-8, 10]);
        P.grid(ctx, G, c, { font: fs, yticks: [-8, -6, -4, -2, 0, 2, 4, 6, 8, 10], fmtY: v => (v === 0 ? '1 s' : X.pow10(v)), xticks: [0.32, 0.36, 0.40, 0.44], fmtX: v => v.toFixed(2), zero: false });
        ptitle(ctx, G, 'Half-life (seconds, log scale) versus 1/√Q', fs, c);
        mono(ctx, '1/√Q, with Q in MeV', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const Qs = N.linspace(4.6, 9.6, 120), xm = [], ym = [];
        Array.from(Qs).forEach(Q => { xm.push(1 / Math.sqrt(Q)); ym.push(Math.log10(Gm.halfLife(Q, 212, 82, st.r0).t12)); });
        P.path(ctx, G, xm, ym, { color: c.purple, width: S.lw });
        Gm.data.forEach((dd, i) => {
          const x = 1 / Math.sqrt(dd[2]), y = Math.log10(dd[3]), on = i === st.iso;
          P.dot(ctx, G.X(x), G.Y(y), { r: on ? S.dot + 2 : S.dot + 0.5, color: c.gold, ring: c.bg });
          P.text(ctx, dd[0].replace(/^(\d+)/, m => m.split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('')), G.X(x) + fs * 0.7, G.Y(y) + fs * 1.1, { font: P.fonts.tick(fs), color: on ? c.fg : c.fg2 });
        });
        legendRow(ctx, [['Gamow model', c.purple], ['measured', c.gold]], G.x + fs * 0.6, G.y + fs * 1.3, fs, c);
        if (env.stage) mono(ctx, 'model ' + U.sig(r.t12, 3) + ' s    measured ' + U.sig(d[3], 3) + ' s', R[1].x, hh - fs * 0.5, fs, c.fg2);
        ro.set('a', r.R.toFixed(2) + ', ' + r.b.toFixed(1)); ro.set('b', r.top.toFixed(1) + ' MeV'); ro.set('c', U.sig(r.t12, 3) + ' s'); ro.set('d', U.sig(d[3], 3) + ' s'); ro.set('e', U.sig(r.t12 / d[3], 3));
      }
      return {
        set(p) {
          if (p.mode) { st.mode = p.mode; sync(); }
          if (p.potential) st.pot = p.potential; if (p.level !== undefined) st.sel = p.level;
          if (p.barrier) st.shape = p.barrier; if (p.V0 !== undefined) st.V0 = p.V0; if (p.width !== undefined) st.w = p.width; if (p.E !== undefined) st.E = p.E;
          if (p.r0 !== undefined) st.r0 = p.r0; if (p.isotope !== undefined) st.iso = p.isotope;
        },
        frame(s) {
          // animate from the configured starting values so the picture is a pure function of the lecture clock
          if (cfg.anim) { const v = animValues(cfg, { E: cfg.E !== undefined ? cfg.E : 0.8, level: cfg.level || 1, r0: cfg.r0 || 1.4 }, s); st.E = v.E; st.sel = Math.round(v.level); st.r0 = v.r0; if (v.potential) st.pot = v.potential; if (v.barrier) st.shape = v.barrier; if (v.isotope !== undefined) st.iso = v.isotope; }
          draw();
        }
      };
    }
  });

  // ======================================================================
  // goldenRule — first-order line shape sin²(Δt/2)/(Δ/2)², its area 2πt, and the total probability into a
  //              band of final states; 'rabi' mode compares the exact two-level result with first order
  // cfg: { mode: 'golden'|'rabi', t, sigma, Omega, detuning, tmax, anim }     set({ mode, t, sigma, Omega, detuning, play })
  // ======================================================================
  QM.sim('goldenRule', {
    title: 'From a line shape to a rate',
    tag: 'TIME-DEPENDENT PERTURBATION THEORY',
    mount(env, cfg) {
      const modes = cfg.modes || ['golden', 'rabi'];
      const st = { mode: cfg.mode || modes[0], t: cfg.t !== undefined ? cfg.t : 4, sig: cfg.sigma || 0.8, Om: cfg.Omega || 1, D: cfg.detuning !== undefined ? cfg.detuning : 0.5, playing: cfg.autoplay === true };
      const TMAX = cfg.tmax || 12, DMAX = 8, RT = 20;
      const S = sizes(env);
      const cv = env.canvas({ aspect: cfg.aspect || 16 / 10 });
      const ctl = env.controls;
      const C = {};
      if (!env.stage) {
        if (modes.length > 1) UI.seg(ctl, { label: 'Final states', options: modes.map(m => [m, m === 'golden' ? 'A band (golden rule)' : 'One state (Rabi)']), value: st.mode, onChange: v => { st.mode = v; st.t = v === 'rabi' ? Math.min(st.t, RT) : Math.min(st.t, TMAX); sync(); } });
        C.t = UI.slider(ctl, { label: 'Time $t$', min: 0.05, max: TMAX, step: 0.01, value: st.t, onInput: v => { st.t = v; } });
        C.sig = UI.slider(ctl, { label: 'Width of the band $\\sigma$', min: 0.15, max: 3, step: 0.01, value: st.sig, onInput: v => { st.sig = v; } });
        C.Om = UI.slider(ctl, { label: 'Rabi frequency $\\Omega$', min: 0.1, max: 2, step: 0.01, value: st.Om, onInput: v => { st.Om = v; } });
        C.D = UI.slider(ctl, { label: 'Detuning $\\Delta = \\omega - \\omega_0$', min: -4, max: 4, step: 0.01, value: st.D, onInput: v => { st.D = v; } });
        const row = UI.row(ctl);
        C.play = UI.button(row, { label: st.playing ? 'Pause' : 'Run the clock', kind: 'primary', onClick: () => { st.playing = !st.playing; if (st.playing && st.t >= tmax() * 0.99) st.t = 0.05; C.play.setLabel(st.playing ? 'Pause' : 'Run the clock'); } });
        C.msg = UI.msg(ctl, '');
      }
      const tmax = () => (st.mode === 'rabi' ? RT : TMAX);
      function sync() {
        if (!C.t) return;
        const g = st.mode === 'golden';
        C.sig.el.hidden = !g; C.Om.el.hidden = C.D.el.hidden = g;
        C.t.input.max = String(tmax()); C.t.set(Math.min(st.t, tmax()), true);
        C.msg.set(g ? 'Top: the first-order probability for one final state at detuning $\\Delta$, in units of $|V_{ba}/2\\hbar|^2$. The shaded curve is a band of final states of width $\\sigma$ and total weight 1. Bottom: the total probability into the band.'
          : 'Exact two-level (Rabi) probability versus first-order theory, for coupling $\\Omega = |V_{ba}|/\\hbar$ and detuning $\\Delta$. Bottom: the probability at time $t$ as a function of detuning.');
        readouts();
      }
      let ro = null, roMode = '';
      function readouts() {
        if (roMode === st.mode) return; roMode = st.mode; env.readoutsEl.innerHTML = '';
        ro = UI.readouts(env.readoutsEl, st.mode === 'golden' ? [{ key: 'a', label: 'time $t$' }, { key: 'b', label: 'peak height $t^2$' }, { key: 'c', label: 'first zeros $\\pm 2\\pi/t$' }, { key: 'd', label: 'area $2\\pi t$' }, { key: 'e', label: 'into the band' }, { key: 'f', label: 'rate now' }]
          : [{ key: 'a', label: 'time $t$' }, { key: 'b', label: '$\\Omega\' = \\sqrt{\\Omega^2 + \\Delta^2}$' }, { key: 'c', label: 'exact $P_b$' }, { key: 'd', label: 'first order' }, { key: 'e', label: 'largest $P_b$' }, { key: 'f', label: 'period' }]);
      }
      sync(); readouts();
      env.loop(dt => {
        if (env.stage) return;
        if (st.playing && dt > 0) { st.t += dt * tmax() / 10; if (st.t >= tmax()) { st.t = tmax(); st.playing = false; if (C.play) C.play.setLabel('Run the clock'); } if (C.t) C.t.set(st.t, true); }
        draw();
      });
      function frames(w, hh) {
        const fs = S.fs, top = Math.round(fs * 2.4), bot = Math.round(fs * (env.stage ? 4.6 : 3.6)), padL = Math.round(fs * 4.2), padR = Math.round(fs * 1.6), gap = Math.round(fs * 4.4);
        const h1 = (hh - top - bot - gap) * 0.56, h2 = hh - top - bot - gap - h1;
        return [{ x: padL, y: top, w: w - padL - padR, h: h1 }, { x: padL, y: top + h1 + gap, w: w - padL - padR, h: h2 }];
      }
      function draw() {
        const c = env.colors();
        cv.begin();
        const ctx = cv.ctx, w = cv.w, hh = cv.h;
        readouts();
        if (st.mode === 'golden') drawGolden(ctx, w, hh, c); else drawRabi(ctx, w, hh, c);
        P.stamp(ctx, w, hh, c, { size: env.stage ? 15 : 11 });
      }
      function drawGolden(ctx, w, hh, c) {
        const fs = S.fs, R = frames(w, hh), t = st.t, ymax = TMAX * TMAX * 1.06;
        const F = P.frame(R[0].x, R[0].y, R[0].w, R[0].h, [-DMAX, DMAX], [0, ymax]);
        P.grid(ctx, F, c, { font: fs, ny: 4, nx: 8 });
        ptitle(ctx, F, 'Line shape sin²(Δt/2) / (Δ/2)² at time t', fs, c);
        mono(ctx, 'detuning Δ', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        // band of final states (shape only, scaled to the frame)
        const gs = N.linspace(-DMAX, DMAX, 400), gv = Array.from(gs).map(d => X.band(d, st.sig) / X.band(0, st.sig) * ymax * 0.32);
        P.area(ctx, F, gs, gv, { color: c.sky, alpha: 0.22 });
        P.path(ctx, F, gs, gv, { color: c.sky, width: S.thin, alpha: 0.9 });
        const ds = N.linspace(-DMAX, DMAX, 1400), fv = Array.from(ds).map(d => X.sinc2(d, t));
        P.area(ctx, F, ds, fv, { color: c.purple, alpha: 0.2 });
        P.path(ctx, F, ds, fv, { color: c.purple, width: S.lw });
        const z = 2 * PI / t;
        if (z < DMAX) { P.dot(ctx, F.X(-z), F.Y(0), { r: S.dot - 1, color: c.gold, ring: c.bg }); P.dot(ctx, F.X(z), F.Y(0), { r: S.dot - 1, color: c.gold, ring: c.bg }); }
        mono(ctx, 'height t² = ' + (t * t).toFixed(1) + '    area 2πt = ' + (2 * PI * t).toFixed(1), F.x + F.w - 4, F.y + fs * 1.2, fs - 1, c.fg2, 'right');
        mono(ctx, 'band of final states, width σ = ' + st.sig.toFixed(2), F.x + 4, F.y + fs * 1.2, fs - 1, c.sky);
        // total probability into the band
        const pmax = X.bandP(TMAX, st.sig) * 1.08;
        const G = P.frame(R[1].x, R[1].y, R[1].w, R[1].h, [0, TMAX], [0, pmax]);
        P.grid(ctx, G, c, { font: fs, ny: 3, nx: 6 });
        ptitle(ctx, G, 'Total probability into the band, in the same units', fs, c);
        mono(ctx, 'time t', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const ts = N.linspace(0, TMAX, 300);
        P.path(ctx, G, ts, Array.from(ts).map(x => x * x), { color: c.fg3, width: S.thin });
        const sl = Math.sqrt(2 * PI) / st.sig, off = 2 / (st.sig * st.sig);
        P.path(ctx, G, ts, Array.from(ts).map(x => sl * x - off), { color: c.teal, width: S.thin + 0.4 });
        // cfg.reveal (lecture use): draw the time curves only up to the current time
        P.path(ctx, G, ts, Array.from(ts).map(x => X.bandP(x, st.sig)), { color: c.purple, width: S.lw, upto: cfg.reveal ? Math.max(0.004, t / TMAX) : 1 });
        P.dot(ctx, G.X(t), G.Y(X.bandP(t, st.sig)), { r: S.dot + 1, color: c.purple, ring: c.bg });
        const tq = Math.min(TMAX * 0.95, Math.sqrt(pmax * 0.8));
        mono(ctx, 't²', G.X(tq) + 6, G.Y(Math.min(pmax * 0.9, tq * tq)), fs - 1, c.fg3);
        const tl = TMAX * 0.82; mono(ctx, 'slope 2π g(0)', G.X(tl), G.Y(sl * tl - off) + fs * 1.4, fs - 1, c.teal, 'center');
        if (env.stage) mono(ctx, 't = ' + t.toFixed(2) + '    peak ' + (t * t).toFixed(1) + '    width ' + (4 * PI / t).toFixed(2) + '    area ' + (2 * PI * t).toFixed(1), R[0].x, hh - fs * 0.5, fs, c.fg2);
        const rate = (X.bandP(t + 1e-3, st.sig) - X.bandP(Math.max(0, t - 1e-3), st.sig)) / (t > 1e-3 ? 2e-3 : 1e-3);
        ro.set('a', t.toFixed(2)); ro.set('b', (t * t).toFixed(2)); ro.set('c', '±' + (2 * PI / t).toFixed(3)); ro.set('d', (2 * PI * t).toFixed(3)); ro.set('e', X.bandP(t, st.sig).toFixed(3)); ro.set('f', rate.toFixed(3));
      }
      function drawRabi(ctx, w, hh, c) {
        const fs = S.fs, R = frames(w, hh), t = st.t, Om = st.Om, D = st.D;
        const F = P.frame(R[0].x, R[0].y, R[0].w, R[0].h, [0, RT], [0, 1.08]);
        P.grid(ctx, F, c, { font: fs, yticks: [0, 0.5, 1], nx: 5 });
        ptitle(ctx, F, 'Probability of finding the upper state b, versus time', fs, c);
        mono(ctx, 'time t', F.x + F.w / 2, F.y + F.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const ts = N.linspace(0, RT, 600);
        const upR = cfg.reveal ? Math.max(0.004, t / RT) : 1;
        P.path(ctx, F, ts, Array.from(ts).map(x => { const v = X.firstP(x, Om, D); return v > 1.3 ? NaN : v; }), { color: c.teal, width: S.lw - 0.4, upto: upR });
        P.path(ctx, F, ts, Array.from(ts).map(x => X.rabiP(x, Om, D)), { color: c.purple, width: S.lw, upto: upR });
        P.vline(ctx, F, t, { color: c.fg3, width: 1 });
        P.dot(ctx, F.X(t), F.Y(X.rabiP(t, Om, D)), { r: S.dot + 1, color: c.purple, ring: c.bg });
        legendRow(ctx, [['exact (Rabi)', c.purple], ['first order', c.teal]], F.x + F.w - fs * 15, F.y - Math.round(fs * 0.75), fs, c);
        const G = P.frame(R[1].x, R[1].y, R[1].w, R[1].h, [-4, 4], [0, 1.08]);
        P.grid(ctx, G, c, { font: fs, yticks: [0, 0.5, 1], nx: 8 });
        ptitle(ctx, G, 'The same probability at time t, versus detuning', fs, c);
        mono(ctx, 'detuning Δ', G.x + G.w / 2, G.y + G.h + fs * 2.6, fs - 1, c.fg3, 'center');
        const ds = N.linspace(-4, 4, 500);
        P.path(ctx, G, ds, Array.from(ds).map(d => Om * Om / (Om * Om + d * d)), { color: c.fg3, width: S.thin });
        P.path(ctx, G, ds, Array.from(ds).map(d => { const v = X.firstP(t, Om, d); return v > 1.3 ? NaN : v; }), { color: c.teal, width: S.lw - 0.4 });
        P.path(ctx, G, ds, Array.from(ds).map(d => X.rabiP(t, Om, d)), { color: c.purple, width: S.lw });
        P.vline(ctx, G, D, { color: c.gold, width: 1.2 });
        mono(ctx, 'envelope Ω²/(Ω² + Δ²)', G.x + G.w - 4, G.y + fs * 1.2, fs - 1, c.fg3, 'right');
        const W = Math.sqrt(Om * Om + D * D);
        if (env.stage) mono(ctx, 'Ω = ' + Om.toFixed(2) + '    Δ = ' + D.toFixed(2) + '    exact ' + X.rabiP(t, Om, D).toFixed(3) + '    first order ' + X.firstP(t, Om, D).toFixed(3), R[0].x, hh - fs * 0.5, fs, c.fg2);
        ro.set('a', t.toFixed(2)); ro.set('b', W.toFixed(3)); ro.set('c', X.rabiP(t, Om, D).toFixed(4)); ro.set('d', X.firstP(t, Om, D).toFixed(4)); ro.set('e', (Om * Om / (W * W)).toFixed(4)); ro.set('f', (2 * PI / W).toFixed(3));
      }
      return {
        set(p) { if (p.mode) { st.mode = p.mode; sync(); } if (p.t !== undefined) st.t = p.t; if (p.sigma !== undefined) st.sig = p.sigma; if (p.Omega !== undefined) st.Om = p.Omega; if (p.detuning !== undefined) st.D = p.detuning; if (p.play !== undefined) st.playing = p.play; },
        frame(s) {
          // animate from the configured starting values so the picture is a pure function of the lecture clock
          if (cfg.anim) { const v = animValues(cfg, { t: cfg.t !== undefined ? cfg.t : 4, sigma: cfg.sigma || 0.8, detuning: cfg.detuning !== undefined ? cfg.detuning : 0.5, Omega: cfg.Omega || 1 }, s); st.t = Math.max(0.05, v.t); st.sig = v.sigma; st.D = v.detuning; st.Om = v.Omega; if (v.mode && v.mode !== st.mode) { st.mode = v.mode; sync(); } }
          draw();
        }
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
