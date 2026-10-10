/* Numerical toolkit for the simulations. Natural units by default (hbar = m = 1). No DOM. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const N = QM.num = {};
  const PI = Math.PI;

  // ---------- small complex helpers ----------
  const C = N.C = {
    of: (re, im) => ({ re: re, im: im || 0 }),
    add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
    sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
    mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
    scale: (a, s) => ({ re: a.re * s, im: a.im * s }),
    div: (a, b) => { const d = b.re * b.re + b.im * b.im || 1e-300; return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }; },
    conj: a => ({ re: a.re, im: -a.im }),
    abs2: a => a.re * a.re + a.im * a.im,
    abs: a => Math.hypot(a.re, a.im),
    arg: a => Math.atan2(a.im, a.re),
    exp: a => { const e = Math.exp(a.re); return { re: e * Math.cos(a.im), im: e * Math.sin(a.im) }; },
    expi: th => ({ re: Math.cos(th), im: Math.sin(th) }),
    sqrt: a => { const r = Math.hypot(a.re, a.im); let re = Math.sqrt((r + a.re) / 2); let im = Math.sqrt(Math.max(0, (r - a.re) / 2)); if (a.im < 0) im = -im; return { re: re, im: im }; }
  };

  // ---------- grids & integration ----------
  N.linspace = function (a, b, n) { const out = new Float64Array(n); const d = n > 1 ? (b - a) / (n - 1) : 0; for (let i = 0; i < n; i++) out[i] = a + i * d; return out; };
  N.trapz = function (ys, dx) { let s = 0; for (let i = 1; i < ys.length; i++) s += ys[i] + ys[i - 1]; return 0.5 * s * dx; };
  N.simpson = function (f, a, b, n) { n = n || 400; if (n % 2) n++; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
  N.niceTicks = function (min, max, count) {
    count = count || 5;
    const span = max - min;
    if (!(span > 0)) return [min];
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const out = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
    return out;
  };

  // ---------- FFT (radix-2, in place) ----------
  const fftCache = {};
  function fftTables(n) {
    if (fftCache[n]) return fftCache[n];
    const bits = Math.round(Math.log2(n));
    if ((1 << bits) !== n) throw new Error('FFT size must be a power of two');
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    const cos = new Float64Array(n >> 1), sin = new Float64Array(n >> 1);
    for (let i = 0; i < n >> 1; i++) { cos[i] = Math.cos(2 * PI * i / n); sin[i] = Math.sin(2 * PI * i / n); }
    return (fftCache[n] = { rev: rev, cos: cos, sin: sin });
  }
  N.fft = function (re, im, inverse) {
    const n = re.length;
    const T = fftTables(n);
    for (let i = 0; i < n; i++) { const j = T.rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    const sgn = inverse ? -1 : 1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = i, k = 0; j < i + half; j++, k += step) {
          const l = j + half, c = T.cos[k], s = sgn * T.sin[k];
          const tr = re[l] * c + im[l] * s;
          const ti = im[l] * c - re[l] * s;
          re[l] = re[j] - tr; im[l] = im[j] - ti;
          re[j] += tr; im[j] += ti;
        }
      }
    }
    if (inverse) { for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
  };

  // ---------- time-dependent Schrödinger equation: split-step Fourier ----------
  // Periodic grid with optional absorbing layers at both ends.
  class TDSE {
    constructor(opts) {
      opts = opts || {};
      this.n = opts.n || 1024;
      this.xmin = opts.xmin !== undefined ? opts.xmin : -40;
      this.xmax = opts.xmax !== undefined ? opts.xmax : 40;
      this.hbar = opts.hbar || 1;
      this.m = opts.mass || 1;
      this.dt = opts.dt || 0.02;
      this.t = 0;
      const n = this.n;
      this.dx = (this.xmax - this.xmin) / n;
      this.x = new Float64Array(n);
      this.k = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        this.x[i] = this.xmin + i * this.dx;
        this.k[i] = 2 * PI * (i < n / 2 ? i : i - n) / (n * this.dx);
      }
      this.re = new Float64Array(n); this.im = new Float64Array(n);
      this.V = new Float64Array(n);
      this.W = new Float64Array(n); // absorbing strength >= 0
      this._tr = new Float64Array(n); this._ti = new Float64Array(n);
      this._vr = new Float64Array(n); this._vi = new Float64Array(n); this._va = new Float64Array(n);
      this._kr = new Float64Array(n); this._ki = new Float64Array(n);
      this.setAbsorber(opts.absorb === undefined ? 0.08 : opts.absorb, opts.absorbStrength || 2.5);
      this.setPotential(opts.V || 0);
    }
    setAbsorber(frac, strength) {
      const n = this.n, w = Math.max(0, frac) * n;
      for (let i = 0; i < n; i++) {
        const d = Math.min(i, n - 1 - i);
        const s = w > 0 && d < w ? 1 - d / w : 0;
        this.W[i] = strength * s * s;
      }
      this._phases();
    }
    setPotential(V) {
      for (let i = 0; i < this.n; i++) this.V[i] = typeof V === 'function' ? V(this.x[i]) : (V && V.length ? V[i] : (+V || 0));
      this._phases();
    }
    setDt(dt) { this.dt = dt; this._phases(); }
    _phases() {
      const n = this.n, dt = this.dt, hb = this.hbar;
      for (let i = 0; i < n; i++) {
        const ph = -this.V[i] * dt / (2 * hb);
        const damp = Math.exp(-this.W[i] * dt / (2 * hb));
        this._vr[i] = Math.cos(ph) * damp; this._vi[i] = Math.sin(ph) * damp;
        const kp = -hb * this.k[i] * this.k[i] * dt / (2 * this.m);
        this._kr[i] = Math.cos(kp); this._ki[i] = Math.sin(kp);
      }
    }
    gaussian(x0, sigma, k0, phase) {
      const n = this.n;
      for (let i = 0; i < n; i++) {
        const x = this.x[i], a = Math.exp(-(x - x0) * (x - x0) / (4 * sigma * sigma)), th = k0 * x + (phase || 0);
        this.re[i] = a * Math.cos(th); this.im[i] = a * Math.sin(th);
      }
      this.t = 0; this.normalize(); return this;
    }
    setState(fn) {
      for (let i = 0; i < this.n; i++) { const v = fn(this.x[i]); this.re[i] = v[0]; this.im[i] = v[1] || 0; }
      this.t = 0; this.normalize(); return this;
    }
    normalize() { const s = Math.sqrt(this.norm()) || 1; for (let i = 0; i < this.n; i++) { this.re[i] /= s; this.im[i] /= s; } return this; }
    _mulV() { const re = this.re, im = this.im, vr = this._vr, vi = this._vi; for (let i = 0; i < this.n; i++) { const a = re[i], b = im[i]; re[i] = a * vr[i] - b * vi[i]; im[i] = a * vi[i] + b * vr[i]; } }
    step(count) {
      count = count || 1;
      const re = this.re, im = this.im, kr = this._kr, ki = this._ki, n = this.n;
      for (let s = 0; s < count; s++) {
        this._mulV();
        N.fft(re, im, false);
        for (let i = 0; i < n; i++) { const a = re[i], b = im[i]; re[i] = a * kr[i] - b * ki[i]; im[i] = a * ki[i] + b * kr[i]; }
        N.fft(re, im, true);
        this._mulV();
        this.t += this.dt;
      }
      return this;
    }
    density(out) { out = out || new Float64Array(this.n); for (let i = 0; i < this.n; i++) out[i] = this.re[i] * this.re[i] + this.im[i] * this.im[i]; return out; }
    norm() { let s = 0; for (let i = 0; i < this.n; i++) s += this.re[i] * this.re[i] + this.im[i] * this.im[i]; return s * this.dx; }
    prob(a, b) { let s = 0; for (let i = 0; i < this.n; i++) { const x = this.x[i]; if (x >= a && x < b) s += this.re[i] * this.re[i] + this.im[i] * this.im[i]; } return s * this.dx; }
    expX() { let s = 0, w = 0; for (let i = 0; i < this.n; i++) { const p = this.re[i] * this.re[i] + this.im[i] * this.im[i]; s += p * this.x[i]; w += p; } return w ? s / w : 0; }
    sigmaX() { let s = 0, s2 = 0, w = 0; for (let i = 0; i < this.n; i++) { const p = this.re[i] * this.re[i] + this.im[i] * this.im[i]; s += p * this.x[i]; s2 += p * this.x[i] * this.x[i]; w += p; } if (!w) return 0; const m = s / w; return Math.sqrt(Math.max(0, s2 / w - m * m)); }
    expV() { let s = 0, w = 0; for (let i = 0; i < this.n; i++) { const p = this.re[i] * this.re[i] + this.im[i] * this.im[i]; s += p * this.V[i]; w += p; } return w ? s / w : 0; }
    // Momentum-space data. Returns { k (ascending), p = hbar k, density (normalized over k), mean, sigma, kinetic }
    momentum() {
      const n = this.n, tr = this._tr, ti = this._ti;
      tr.set(this.re); ti.set(this.im);
      N.fft(tr, ti, false);
      let w = 0, s = 0, s2 = 0;
      for (let i = 0; i < n; i++) { const p = tr[i] * tr[i] + ti[i] * ti[i]; w += p; s += p * this.k[i]; s2 += p * this.k[i] * this.k[i]; }
      const dk = 2 * PI / (n * this.dx);
      const k = new Float64Array(n), d = new Float64Array(n);
      for (let j = 0; j < n; j++) { const i = (j + n / 2) % n; k[j] = this.k[i]; d[j] = w ? (tr[i] * tr[i] + ti[i] * ti[i]) / (w * dk) : 0; }
      const mean = w ? s / w : 0, var_ = w ? s2 / w - mean * mean : 0;
      return { k: k, density: d, meanK: mean, sigmaK: Math.sqrt(Math.max(0, var_)), meanP: this.hbar * mean, sigmaP: this.hbar * Math.sqrt(Math.max(0, var_)), kinetic: w ? this.hbar * this.hbar * (s2 / w) / (2 * this.m) : 0 };
    }
    energy() { return this.momentum().kinetic + this.expV(); }
    current(out) {
      const n = this.n; out = out || new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const ip = (i + 1) % n, im_ = (i - 1 + n) % n;
        const dre = (this.re[ip] - this.re[im_]) / (2 * this.dx), dim = (this.im[ip] - this.im[im_]) / (2 * this.dx);
        out[i] = (this.hbar / this.m) * (this.re[i] * dim - this.im[i] * dre);
      }
      return out;
    }
    // Sample a position measurement and collapse onto a narrow Gaussian there.
    measureX(rand, width) {
      rand = rand || Math.random;
      const d = this.density(); let tot = 0; for (let i = 0; i < this.n; i++) tot += d[i];
      let u = rand() * tot, i = 0; for (; i < this.n - 1; i++) { u -= d[i]; if (u <= 0) break; }
      const x0 = this.x[i];
      const t = this.t;
      this.gaussian(x0, width || 0.4, 0); this.t = t;
      return x0;
    }
    clone() { const c = new TDSE({ n: this.n, xmin: this.xmin, xmax: this.xmax, dt: this.dt, mass: this.m, hbar: this.hbar, absorb: 0 }); c.W.set(this.W); c.setPotential(this.V); c.re.set(this.re); c.im.set(this.im); c.t = this.t; return c; }
  }
  N.TDSE = TDSE;

  // ---------- stationary states: finite differences + Sturm bisection ----------
  // Dirichlet walls at xmin and xmax. Returns { x, V, E[], psi[] } with psi normalized (∫ψ² dx = 1) on a grid that includes the walls.
  N.boundStates = function (opts) {
    const n = opts.n || 700, count = opts.count || 6, m = opts.mass || 1, hb = opts.hbar || 1;
    const a = opts.xmin, b = opts.xmax, h = (b - a) / (n + 1);
    const Vf = opts.V;
    const xs = new Float64Array(n + 2), Vs = new Float64Array(n + 2);
    for (let i = 0; i < n + 2; i++) { xs[i] = a + i * h; Vs[i] = typeof Vf === 'function' ? Vf(xs[i]) : (Vf[i] || 0); }
    const kin = hb * hb / (m * h * h);
    const d = new Float64Array(n), off = -kin / 2;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { d[i] = kin + Vs[i + 1]; lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); }
    lo -= 2 * Math.abs(off); hi += 2 * Math.abs(off);
    const e2 = off * off;
    const countBelow = lam => {
      let q = d[0] - lam, c = q < 0 ? 1 : 0;
      for (let i = 1; i < n; i++) { q = d[i] - lam - e2 / (q === 0 ? 1e-300 : q); if (q < 0) c++; }
      return c;
    };
    const E = [], psi = [];
    const want = Math.min(count, n);
    for (let k = 0; k < want; k++) {
      let lo_ = lo, hi_ = hi;
      for (let it = 0; it < 100; it++) {
        const mid = 0.5 * (lo_ + hi_);
        if (countBelow(mid) > k) hi_ = mid; else lo_ = mid;
        if (hi_ - lo_ < 1e-12 * Math.max(1, Math.abs(mid))) break;
      }
      const lam = 0.5 * (lo_ + hi_);
      E.push(lam);
      psi.push(inverseIteration(d, off, lam, n, h));
    }
    // pad with wall zeros and fix sign: first significant lobe positive
    const out = psi.map(v => {
      const full = new Float64Array(n + 2); full.set(v, 1);
      let mx = 0; for (let i = 0; i < full.length; i++) mx = Math.max(mx, Math.abs(full[i]));
      for (let i = 0; i < full.length; i++) if (Math.abs(full[i]) > 0.2 * mx) { if (full[i] < 0) for (let j = 0; j < full.length; j++) full[j] = -full[j]; break; }
      return full;
    });
    return { x: xs, V: Vs, E: E, psi: out, dx: h };
  };
  function inverseIteration(d, off, lam, n, h) {
    const shift = lam + 1e-10 * Math.max(1, Math.abs(lam));
    let v = new Float64Array(n);
    for (let i = 0; i < n; i++) v[i] = 1 + 0.01 * Math.sin(i * 1.7);
    const cp = new Float64Array(n), dp = new Float64Array(n);
    for (let it = 0; it < 3; it++) {
      // Thomas solve of (T - shift) y = v
      let beta = d[0] - shift; if (Math.abs(beta) < 1e-300) beta = 1e-300;
      cp[0] = off / beta; dp[0] = v[0] / beta;
      for (let i = 1; i < n; i++) {
        let den = d[i] - shift - off * cp[i - 1]; if (Math.abs(den) < 1e-300) den = 1e-300;
        cp[i] = off / den; dp[i] = (v[i] - off * dp[i - 1]) / den;
      }
      const y = new Float64Array(n);
      y[n - 1] = dp[n - 1];
      for (let i = n - 2; i >= 0; i--) y[i] = dp[i] - cp[i] * y[i + 1];
      let s = 0; for (let i = 0; i < n; i++) s += y[i] * y[i];
      s = Math.sqrt(s * h) || 1;
      for (let i = 0; i < n; i++) y[i] /= s;
      v = y;
    }
    return v;
  }

  // ---------- shooting (Numerov) ----------
  // Integrates ψ'' = (2m/ħ²)(V − E) ψ from xmin with ψ(xmin) = 0. Returns raw ψ (not normalized).
  N.shoot = function (opts) {
    const n = opts.n || 1200, m = opts.mass || 1, hb = opts.hbar || 1, E = opts.E;
    const a = opts.xmin, b = opts.xmax, h = (b - a) / (n - 1);
    const x = new Float64Array(n), psi = new Float64Array(n), f = new Float64Array(n);
    for (let i = 0; i < n; i++) { x[i] = a + i * h; f[i] = 2 * m * ((typeof opts.V === 'function' ? opts.V(x[i]) : opts.V[i]) - E) / (hb * hb); }
    psi[0] = 0; psi[1] = h;
    const c = h * h / 12;
    for (let i = 1; i < n - 1; i++) {
      psi[i + 1] = (2 * (1 + 5 * c * f[i]) * psi[i] - (1 - c * f[i - 1]) * psi[i - 1]) / (1 - c * f[i + 1]);
      if (!isFinite(psi[i + 1]) || Math.abs(psi[i + 1]) > 1e150) { for (let j = i + 1; j < n; j++) psi[j] = psi[i] > 0 ? 1e150 : -1e150; break; }
    }
    return { x: x, psi: psi };
  };

  // ---------- 1D scattering via transfer matrices ----------
  // pieces: { Vleft, steps: [{x, V}] (V to the right of x), deltas: [{x, alpha}] }, energy E > Vleft.
  // Returns { T, R, coef, regions, psi(x) -> {re, im} } for a unit-amplitude wave incident from the left.
  N.scatter = function (pieces, E, opts) {
    opts = opts || {};
    const m = opts.mass || 1, hb = opts.hbar || 1;
    const events = [];
    (pieces.steps || []).forEach(s => events.push({ x: s.x, type: 'step', V: s.V }));
    (pieces.deltas || []).forEach(s => events.push({ x: s.x, type: 'delta', alpha: s.alpha }));
    events.sort((p, q) => p.x - q.x || (p.type === 'delta' ? -1 : 1));
    const regions = [{ V: pieces.Vleft || 0, x0: events.length ? events[0].x : 0, from: -Infinity }];
    events.forEach(ev => {
      const prev = regions[regions.length - 1];
      regions.push({ V: ev.type === 'step' ? ev.V : prev.V, x0: ev.x, from: ev.x, ev: ev });
    });
    let eps = 0;
    const kOf = V => { let kk = C.sqrt(C.of(2 * m * (E + eps - V) / (hb * hb))); if (C.abs(kk) < 1e-9) { eps = 1e-7; kk = C.sqrt(C.of(2 * m * (E + eps - V) / (hb * hb))); } return kk; };
    regions.forEach(r => { r.k = kOf(r.V); });
    // right-most region: transmitted wave only
    const last = regions[regions.length - 1];
    last.A = C.of(1); last.B = C.of(0);
    for (let j = regions.length - 1; j >= 1; j--) {
      const R = regions[j], L = regions[j - 1];
      const b = R.x0;
      // value and slope at x = b from the right region (its origin is b)
      const P = C.add(R.A, R.B);
      let D = C.mul(C.mul(C.of(0, 1), R.k), C.sub(R.A, R.B));
      if (R.ev && R.ev.type === 'delta') D = C.sub(D, C.scale(P, 2 * m * R.ev.alpha / (hb * hb)));
      const ikL = C.mul(C.of(0, 1), L.k);
      const Dk = C.div(D, ikL);
      const a = C.scale(C.add(P, Dk), 0.5), bb = C.scale(C.sub(P, Dk), 0.5);
      // convert from "at b" to region L's own origin
      const w = b - L.x0;
      const ph = C.mul(C.of(0, 1), C.scale(L.k, w));
      L.A = C.mul(a, C.exp(C.scale(ph, -1)));
      L.B = C.mul(bb, C.exp(ph));
    }
    const first = regions[0];
    const A0 = first.A;
    regions.forEach(r => { r.A = C.div(r.A, A0); r.B = C.div(r.B, A0); });
    const k0 = first.k.re, kN = last.k;
    const T = kN.im === 0 || Math.abs(kN.im) < 1e-12 ? (kN.re / k0) * C.abs2(last.A) : 0;
    const Rr = C.abs2(first.B);
    const psi = function (x) {
      let j = 0;
      for (let i = 1; i < regions.length; i++) if (x >= regions[i].x0) j = i;
      const r = regions[j];
      const ph = C.mul(C.of(0, 1), C.scale(r.k, x - r.x0));
      return C.add(C.mul(r.A, C.exp(ph)), C.mul(r.B, C.exp(C.scale(ph, -1))));
    };
    return { T: T, R: Rr, regions: regions, psi: psi };
  };

  // ---------- special functions ----------
  N.factorial = function (n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  N.binom = function (n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  N.hermite = function (n, x) { if (n === 0) return 1; let h0 = 1, h1 = 2 * x; for (let k = 1; k < n; k++) { const h2 = 2 * x * h1 - 2 * k * h0; h0 = h1; h1 = h2; } return h1; };
  // Harmonic-oscillator eigenfunction in units where ħ = m = ω = 1 (ξ = x). Stable normalized recurrence.
  N.hoPsi = function (n, x) {
    let p0 = Math.pow(PI, -0.25) * Math.exp(-x * x / 2);
    if (n === 0) return p0;
    let p1 = Math.SQRT2 * x * p0;
    for (let k = 1; k < n; k++) { const p2 = Math.sqrt(2 / (k + 1)) * x * p1 - Math.sqrt(k / (k + 1)) * p0; p0 = p1; p1 = p2; }
    return p1;
  };
  N.laguerre = function (n, a, x) { if (n === 0) return 1; let l0 = 1, l1 = 1 + a - x; for (let k = 1; k < n; k++) { const l2 = ((2 * k + 1 + a - x) * l1 - (k + a) * l0) / (k + 1); l0 = l1; l1 = l2; } return l1; };
  // Associated Legendre P_l^m(x), m >= 0, with the Condon–Shortley phase.
  N.legendre = function (l, m, x) {
    if (m < 0 || m > l) return 0;
    let pmm = 1;
    if (m > 0) { const s = Math.sqrt(Math.max(0, (1 - x) * (1 + x))); let f = 1; for (let i = 1; i <= m; i++) { pmm *= -f * s; f += 2; } }
    if (l === m) return pmm;
    let pm1 = x * (2 * m + 1) * pmm;
    if (l === m + 1) return pm1;
    let pl = 0;
    for (let ll = m + 2; ll <= l; ll++) { pl = (x * (2 * ll - 1) * pm1 - (ll + m - 1) * pmm) / (ll - m); pmm = pm1; pm1 = pl; }
    return pl;
  };
  // Complex spherical harmonic Y_l^m(θ, φ) → { re, im }
  N.Ylm = function (l, m, th, ph) {
    const am = Math.abs(m);
    const norm = Math.sqrt((2 * l + 1) / (4 * PI) * N.factorial(l - am) / N.factorial(l + am));
    const P = N.legendre(l, am, Math.cos(th));
    let re = norm * P * Math.cos(am * ph), im = norm * P * Math.sin(am * ph);
    if (m < 0) { const s = am % 2 ? -1 : 1; re = s * re; im = -s * im; }
    return { re: re, im: im };
  };
  // Real spherical harmonics (chemistry orbitals): m > 0 → cos, m < 0 → sin
  N.Yreal = function (l, m, th, ph) {
    const am = Math.abs(m);
    const norm = Math.sqrt((2 * l + 1) / (4 * PI) * N.factorial(l - am) / N.factorial(l + am));
    const P = N.legendre(l, am, Math.cos(th)) * (am % 2 ? -1 : 1); // drop CS phase for real forms
    if (m === 0) return norm * P;
    return Math.SQRT2 * norm * P * (m > 0 ? Math.cos(am * ph) : Math.sin(am * ph));
  };
  // Hydrogen radial function R_nl(r), r in Bohr radii, ∫ R² r² dr = 1
  N.hydrogenR = function (n, l, r) {
    const rho = 2 * r / n;
    const norm = Math.sqrt(Math.pow(2 / n, 3) * N.factorial(n - l - 1) / (2 * n * N.factorial(n + l)));
    return norm * Math.exp(-rho / 2) * Math.pow(rho, l) * N.laguerre(n - l - 1, 2 * l + 1, rho);
  };

  // ---------- random ----------
  N.randn = function (rand) { rand = rand || Math.random; let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * v); };
  N.cdf = function (ws) { const c = new Float64Array(ws.length); let s = 0; for (let i = 0; i < ws.length; i++) { s += Math.max(0, ws[i]); c[i] = s; } for (let i = 0; i < c.length; i++) c[i] /= s || 1; return c; };
  N.sampleIndex = function (cdf, rand) { const u = (rand || Math.random)(); let lo = 0, hi = cdf.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; } return lo; };

  // ---------- small dense linear algebra ----------
  // Jacobi eigen-decomposition of a real symmetric matrix (array of arrays). Returns { values (ascending), vectors (columns as arrays) }.
  N.eigSym = function (A) {
    const n = A.length;
    const a = A.map(r => r.slice());
    const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; }
      }
    }
    const idx = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
    return { values: idx.map(i => a[i][i]), vectors: idx.map(i => v.map(row => row[i])) };
  };
  // Hermitian H = Re + i Im (arrays of arrays). Returns ascending eigenvalues and complex eigenvectors [{re:[], im:[]}].
  N.eigHerm = function (Hre, Him) {
    const n = Hre.length;
    const B = [];
    for (let i = 0; i < 2 * n; i++) {
      const row = [];
      for (let j = 0; j < 2 * n; j++) {
        const ii = i % n, jj = j % n;
        if (i < n && j < n) row.push(Hre[ii][jj]);
        else if (i < n && j >= n) row.push(-Him[ii][jj]);
        else if (i >= n && j < n) row.push(Him[ii][jj]);
        else row.push(Hre[ii][jj]);
      }
      B.push(row);
    }
    const r = N.eigSym(B);
    // each eigenvalue appears twice; take every other, orthonormalizing as complex vectors
    const vals = [], vecs = [];
    for (let i = 0; i < 2 * n && vals.length < n; i++) {
      const v = r.vectors[i];
      let re = v.slice(0, n), im = v.slice(n);
      for (const u of vecs) {
        let pr = 0, pi = 0; // <u|v>
        for (let k = 0; k < n; k++) { pr += u.re[k] * re[k] + u.im[k] * im[k]; pi += u.re[k] * im[k] - u.im[k] * re[k]; }
        for (let k = 0; k < n; k++) { re[k] -= pr * u.re[k] - pi * u.im[k]; im[k] -= pr * u.im[k] + pi * u.re[k]; }
      }
      let s = 0; for (let k = 0; k < n; k++) s += re[k] * re[k] + im[k] * im[k];
      if (s < 1e-10) continue;
      s = Math.sqrt(s); re = re.map(x => x / s); im = im.map(x => x / s);
      vals.push(r.values[i]); vecs.push({ re: re, im: im });
    }
    return { values: vals, vectors: vecs };
  };

  // ---------- spin-1/2 and two-level systems ----------
  // A state is [aRe, aIm, bRe, bIm] for a|↑⟩ + b|↓⟩.
  const S = N.spin = {};
  S.up = () => [1, 0, 0, 0];
  S.fromBloch = (theta, phi) => [Math.cos(theta / 2), 0, Math.sin(theta / 2) * Math.cos(phi), Math.sin(theta / 2) * Math.sin(phi)];
  S.bloch = function (s) {
    const [ar, ai, br, bi] = s;
    return { x: 2 * (ar * br + ai * bi), y: 2 * (ar * bi - ai * br), z: ar * ar + ai * ai - br * br - bi * bi };
  };
  S.normalize = function (s) { const n = Math.hypot(s[0], s[1], s[2], s[3]) || 1; return s.map(v => v / n); };
  // Evolve under H = (ħ/2) Ω·σ for time t: the Bloch vector precesses about Ω at rate |Ω|.
  S.evolve = function (s, Om, t) {
    const w = Math.hypot(Om.x, Om.y, Om.z);
    if (w < 1e-15) return s.slice();
    const c = Math.cos(w * t / 2), sn = Math.sin(w * t / 2);
    const nx = Om.x / w, ny = Om.y / w, nz = Om.z / w;
    // U = c I − i sn (n·σ)
    const [ar, ai, br, bi] = s;
    // (n·σ)|ψ> = [nz a + (nx − i ny) b, (nx + i ny) a − nz b]
    const ur = nz * ar + nx * br + ny * bi, ui = nz * ai + nx * bi - ny * br;
    const vr = nx * ar - ny * ai - nz * br, vi = nx * ai + ny * ar - nz * bi;
    return [c * ar + sn * ui, c * ai - sn * ur, c * br + sn * vi, c * bi - sn * vr];
  };
  // Probability of "up" along unit axis n
  S.probUp = function (s, n) { const b = S.bloch(s); return 0.5 * (1 + b.x * n.x + b.y * n.y + b.z * n.z); };
  S.collapse = function (n, up) { // eigenstate of n·σ
    const th = Math.acos(Math.max(-1, Math.min(1, n.z))), ph = Math.atan2(n.y, n.x);
    return up ? S.fromBloch(th, ph) : S.fromBloch(PI - th, ph + PI);
  };

  // RK4 for real-vector ODEs y' = f(t, y)
  N.rk4 = function (f, t, y, h) {
    const n = y.length, k1 = f(t, y), y2 = new Float64Array(n), y3 = new Float64Array(n), y4 = new Float64Array(n);
    for (let i = 0; i < n; i++) y2[i] = y[i] + h * k1[i] / 2;
    const k2 = f(t + h / 2, y2);
    for (let i = 0; i < n; i++) y3[i] = y[i] + h * k2[i] / 2;
    const k3 = f(t + h / 2, y3);
    for (let i = 0; i < n; i++) y4[i] = y[i] + h * k3[i];
    const k4 = f(t + h, y4);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = y[i] + h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
