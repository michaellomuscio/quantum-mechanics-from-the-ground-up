/* Part III · Unit 7 · Scattering, lessons 7.1 to 7.5 (edition 2).
   7.1 Cross sections                    7.2 Partial waves
   7.3 Phase shifts and resonances       7.4 The Born approximation
   7.5 Yukawa, Coulomb, and Rutherford
   Canvas helpers below are adapted from the edition-1 unit 7 file (content/u7.js). Physics helpers (spherical Bessel
   functions, Legendre polynomials, phase shifts, Born amplitudes) come from QM.u7 in src/sims/u7.js, which edition 2 loads. */
(function () {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;

  // ---------- shared helpers ----------
  const Y = () => QM.u7;
  const since = (s, k) => (s.cue >= k && s.cues[k] !== undefined ? s.T - s.cues[k] : -1);
  const ramp = (s, k, delay, dur) => (s.cue < k ? 0 : QM.u.easeInOut((since(s, k) - (delay || 0)) / (dur || 1)));
  const RGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const pow10 = n => (n === 0 ? '1' : n === 1 ? '10' : '10' + String(n).split('').map(ch => SUP[ch] || ch).join(''));

  // Offscreen image of nx × ny cells, painted from complex field values and drawn into a stage rectangle.
  function fieldBuffer(g, key, nx, ny) {
    if (!g.state[key]) {
      const cv = document.createElement('canvas');
      cv.width = nx; cv.height = ny;
      const cx = cv.getContext('2d');
      g.state[key] = { cv: cv, cx: cx, img: cx.createImageData(nx, ny), nx: nx, ny: ny };
    }
    return g.state[key];
  }
  // Paints Re[ψ e^{−iωt}]: purple where positive, teal where negative, black at zero. mask[i] = 1 paints the target.
  // gamma < 1 brightens weak parts of the field (display only).
  function paintField(g, buf, parts, wt, gain, rect, mask, gamma) {
    const d = buf.img.data, n = buf.nx * buf.ny, cw = Math.cos(wt), sw = Math.sin(wt);
    const bg = RGB('#0A0A0B'), pos = RGB(g.c.purple), neg = RGB(g.c.teal), tg = RGB('#3A3A42');
    for (let i = 0; i < n; i++) {
      const o = 4 * i;
      if (mask && mask[i]) { d[o] = tg[0]; d[o + 1] = tg[1]; d[o + 2] = tg[2]; d[o + 3] = 255; continue; }
      let v = 0;
      for (let k = 0; k < parts.length; k++) { const p = parts[k]; if (p.w) v += p.w * (p.re[i] * cw + p.im[i] * sw); }
      v *= gain;
      const t = Math.min(1, gamma ? Math.pow(Math.abs(v), gamma) : Math.abs(v)), col = v >= 0 ? pos : neg;
      d[o] = bg[0] + t * (col[0] - bg[0]); d[o + 1] = bg[1] + t * (col[1] - bg[1]); d[o + 2] = bg[2] + t * (col[2] - bg[2]); d[o + 3] = 255;
    }
    buf.cx.putImageData(buf.img, 0, 0);
    const ctx = g.ctx;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(buf.cv, rect.x, rect.y, rect.w, rect.h); ctx.restore();
  }
  // Exact stationary state outside a hard sphere (a = 1) at wave number ka, sampled on a grid z ∈ [−Z, Z].
  // Returns the incident plane wave, the scattered wave Σ (2l+1) i^{l+1} e^{iδ} sin δ h_l(kr) P_l, and the mask r < 1.
  function hardSphereField(nx, ny, Z, ka) {
    const X = Y(), L = X.lmaxFor(ka), dl = X.shiftsHard(ka, L), Xh = Z * ny / nx;
    const n = nx * ny, inc = { re: new Float32Array(n), im: new Float32Array(n) }, sc = { re: new Float32Array(n), im: new Float32Array(n) }, mask = new Uint8Array(n);
    const cr = [], ci = [];
    for (let l = 0; l <= L; l++) { const s = Math.sin(dl[l]); cr.push((2 * l + 1) * s * Math.cos(dl[l])); ci.push((2 * l + 1) * s * s); }
    const ip = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // i^{l+1} for l mod 4
    const jb = new Float64Array(L + 2), nb = new Float64Array(L + 2), pb = new Float64Array(L + 2);
    for (let iy = 0; iy < ny; iy++) {
      const x = Xh - 2 * Xh * (iy + 0.5) / ny;
      for (let ix = 0; ix < nx; ix++) {
        const z = -Z + 2 * Z * (ix + 0.5) / nx, i = iy * nx + ix, r = Math.hypot(z, x);
        inc.re[i] = Math.cos(ka * z); inc.im[i] = Math.sin(ka * z);
        if (r < 1) { mask[i] = 1; continue; }
        const kr = ka * r, j = X.sphj(L, kr, jb), nn = X.sphn(L, kr, nb), p = X.legendreAll(L, z / r, pb);
        let re = 0, im = 0;
        for (let l = 0; l <= L; l++) {
          const q = ip[l % 4], ar = cr[l] * q[0] - ci[l] * q[1], ai = cr[l] * q[1] + ci[l] * q[0];   // c_l · i^{l+1}
          const hr = j[l] * p[l], hi = nn[l] * p[l];                                                 // h_l P_l = (j + i n) P_l
          re += ar * hr - ai * hi; im += ar * hi + ai * hr;
        }
        sc.re[i] = re; sc.im[i] = im;
      }
    }
    return { inc: inc, sc: sc, mask: mask, L: L, d: dl };
  }
  // Partial sums of the plane wave, S_L = Σ_{l ≤ L} (2l+1) i^l j_l(kr) P_l(cos θ), on a grid kz ∈ [−Z, Z].
  function rayleighSums(nx, ny, Z, LM) {
    const X = Y(), Xh = Z * ny / nx, n = nx * ny, sums = [];
    for (let L = 0; L <= LM; L++) sums.push({ re: new Float32Array(n), im: new Float32Array(n) });
    const jb = new Float64Array(LM + 2), pb = new Float64Array(LM + 2), ip = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let iy = 0; iy < ny; iy++) {
      const x = Xh - 2 * Xh * (iy + 0.5) / ny;
      for (let ix = 0; ix < nx; ix++) {
        const z = -Z + 2 * Z * (ix + 0.5) / nx, i = iy * nx + ix, r = Math.max(1e-9, Math.hypot(z, x));
        const j = X.sphj(LM, r, jb), p = X.legendreAll(LM, z / r, pb);
        let re = 0, im = 0;
        for (let l = 0; l <= LM; l++) { const w = (2 * l + 1) * j[l] * p[l], q = ip[l % 4]; re += w * q[0]; im += w * q[1]; sums[l].re[i] = re; sums[l].im[i] = im; }
      }
    }
    return sums;
  }
  // Classical particle bouncing off a hard sphere of radius R (stage px) centred at (cx, cy):
  // impact parameter b (px, positive above the axis), time τ since leaving x0, speed v. Returns [x, y].
  function bouncePos(b, tau, x0, v, cx, cy, R) {
    const y = cy - b;
    if (Math.abs(b) >= R) return [x0 + v * tau, y];
    const xh = cx - Math.sqrt(R * R - b * b), th = tau - (xh - x0) / v;
    if (th <= 0) return [x0 + v * tau, y];
    const ang = 2 * Math.acos(Math.abs(b) / R), sg = b >= 0 ? -1 : 1;
    return [xh + v * th * Math.cos(ang), y + sg * v * th * Math.sin(ang)];
  }
  // an arc of radius r about (x, y) between canvas angles a0 and a1 (radians, canvas convention: y down)
  function arcAt(g, x, y, r, a0, a1, col, o) {
    o = o || {};
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.strokeStyle = col; ctx.lineWidth = o.width || 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.restore();
  }

  // =====================================================================================
  // 7.1  Cross sections
  // =====================================================================================
  QM.lesson({
    id: 'q7l1',
    title: 'Cross sections',
    hook: 'How to describe what a target does to a beam: count where the particles go, and express the result as an area.',
    objectives: [
      'Define the impact parameter, the scattering angle, the differential cross section $\\dd\\sigma/\\dd\\Omega$, and the total cross section $\\sigma$, and extract $\\dd\\sigma/\\dd\\Omega$ from a count rate.',
      'Derive $\\dd\\sigma/\\dd\\Omega = \\frac{b}{\\sin\\theta}|\\dd b/\\dd\\theta|$, and use it for a hard sphere and for a charged target (Rutherford’s formula).',
      'Write a quantum scattering state far from the target as $e^{ikz} + f(\\theta)\\,e^{ikr}/r$, and show from probability currents that $\\dd\\sigma/\\dd\\Omega = |f(\\theta)|^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 7 · Lesson 7.1', title: 'Cross sections', sub: 'What a target does to a beam, measured as an area' },
        say: ['Welcome to Unit 7, on scattering.', 'Much of what we know about nuclei and the forces between particles comes from one experiment: fire a beam at a target, and count what comes out in each direction.', 'This lesson builds the language for it, first for particles and then for waves.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['One particle: impact parameter in, scattering angle out', 'A whole beam, and the differential cross section $\\dd\\sigma/\\dd\\Omega$', 'Two classical targets: a hard sphere, and a charge', 'The total cross section $\\sigma$, finite or infinite', 'The quantum picture: $\\dd\\sigma/\\dd\\Omega = |f(\\theta)|^2$'] },
        say: ['Here is the plan.', 'We start with one particle: where it aims, and where it goes.', 'Then a whole beam, and the quantity that experiments measure, the differential cross section.', 'We work it out for two classical targets: a hard sphere, and an electric charge.', 'Adding over all directions gives the total cross section, which can be finite or infinite.', 'Finally we redo the story with waves, and find what replaces the trajectory.'],
        hold: 1
      },
      {
        section: 'One particle',
        show: {
          type: 'canvas', title: 'Impact parameter in, scattering angle out',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, cx = 690, cy = 430, R = 118, x0 = 120;
            g.line(90, cy, 1190, cy, { color: c.grid, width: 1.2 });
            // a fan of other trajectories (cue 3)
            const a3 = g.alpha(s, 3, 0.8);
            if (a3 > 0) {
              ctx.save(); ctx.beginPath(); ctx.rect(80, 150, 1120, 470); ctx.clip();
              [-1.25, -0.86, -0.5, -0.18, 0.14, 0.78, 0.94, 1.18].forEach(u => {
                const b = u * R, y = cy - b;
                if (Math.abs(b) >= R) { g.arrow(x0 + 40, y, 1180, y, { color: c.sky, width: 2, head: 10, alpha: 0.6 * a3 }); return; }
                const hx = cx - Math.sqrt(R * R - b * b), th = 2 * Math.acos(Math.abs(b) / R), sg = b >= 0 ? -1 : 1, L = 250;
                g.line(x0 + 40, y, hx, y, { color: c.sky, width: 2, alpha: 0.6 * a3 });
                g.arrow(hx, y, hx + L * Math.cos(th), y + sg * L * Math.sin(th), { color: c.sky, width: 2, head: 10, alpha: 0.6 * a3 });
              });
              ctx.restore();
            }
            g.circle(cx, cy, R, { fill: c.potential, color: c.potentialLine, width: 2 });
            const ra = 0.75;
            g.line(cx, cy, cx + R * Math.cos(ra), cy + R * Math.sin(ra), { color: c.fg2, width: 1.5 });
            g.tex('a', 'a', cx + 0.55 * R * Math.cos(ra) + 4, cy + 0.55 * R * Math.sin(ra) - 18, { size: 26, color: c.fg2 });
            // the main particle, b = R/2
            const b = 0.5 * R, hx = cx - Math.sqrt(R * R - b * b), hy = cy - b, th = 2 * Math.acos(b / R), Lout = 230;
            const a0 = g.alpha(s, 0, 0.6);
            g.line(x0, hy, hx, hy, { color: c.fg, width: 2.5, alpha: 0.9 * a0 });
            g.arrow(hx, hy, hx + Lout * Math.cos(th), hy - Lout * Math.sin(th), { color: c.fg, width: 2.5, head: 13, alpha: 0.9 * a0 });
            const per = 4.2, d = ((s.T % per) / per) * ((hx - x0) + Lout);
            const P = d < hx - x0 ? [x0 + d, hy] : [hx + (d - (hx - x0)) * Math.cos(th), hy - (d - (hx - x0)) * Math.sin(th)];
            g.dot(P[0], P[1], { r: 8, color: c.gold, alpha: a0 });
            // impact parameter (cue 1)
            const a1 = g.alpha(s, 1), bx = 260;
            if (a1 > 0) {
              g.line(bx, cy, bx, hy, { color: c.gold, width: 2.5, alpha: a1 });
              g.line(bx - 10, cy, bx + 10, cy, { color: c.gold, width: 2.5, alpha: a1 });
              g.line(bx - 10, hy, bx + 10, hy, { color: c.gold, width: 2.5, alpha: a1 });
              g.tex('b', 'b', bx - 22, (cy + hy) / 2, { size: 30, color: c.gold, anchor: 'e', alpha: a1 });
              g.text('beam axis', 96, cy + 22, { font: 'mono', size: 16, color: c.fg3, alpha: a1 });
            }
            // scattering angle (cue 2)
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.line(hx, hy, hx + 150, hy, { color: c.fg3, width: 1.5, alpha: a2 });
              arcAt(g, hx, hy, 58, -th * ramp(s, 2, 0.1, 0.8), 0, c.gold, { width: 3, alpha: a2 });
              g.tex('th', '\\theta', hx + 84 * Math.cos(th / 2), hy - 84 * Math.sin(th / 2), { size: 30, color: c.gold, alpha: a2 });
            }
            g.md('cap', 'Small $b$: thrown back. $\\;b$ near $a$: a glancing blow. $\\;b > a$: no deflection at all.', 640, 650, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: ['Picture one particle flying toward a target, here a hard sphere of radius a, held fixed in place.', 'Its impact parameter, b, is the sideways distance between its line of flight and the center of the target.', 'It leaves at the scattering angle, theta, measured from its original direction.', 'The impact parameter decides the angle. Aim near the center and the particle is thrown nearly straight back. Aim near the edge and it is barely deflected. Miss, with b larger than a, and theta is zero.']
      },
      {
        section: 'A beam',
        show: {
          type: 'canvas', title: 'A ring of the beam feeds a cone of directions',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            const cx = 760, cy = 390, R = 100, x0 = 40, v = 240, PER = 5.4, NP = 58;
            const bLo = 0.36 * R, bHi = 0.56 * R, band = s.cue >= 1, aB = g.alpha(s, 1, 0.8), aL = g.alpha(s, 2);
            g.line(72, cy, 1208, cy, { color: c.grid, width: 1.2 });
            const hit = b => [cx - Math.sqrt(R * R - b * b), cy - b];
            const dir = b => { const th = 2 * Math.acos(b / R); return [Math.cos(th), -Math.sin(th)]; };
            if (band) {
              g.rect(72, cy - bHi, hit(bHi)[0] - 72, bHi - bLo, { fill: c.gold, alpha: 0.22 * aB });
              const h1 = hit(bLo), h2 = hit(bHi), d1 = dir(bLo), d2 = dir(bHi), Lr = 215;
              g.poly([h1, [h1[0] + Lr * d1[0], h1[1] + Lr * d1[1]], [h2[0] + Lr * d2[0], h2[1] + Lr * d2[1]], h2], { fill: c.gold, close: true, alpha: 0.22 * aB });
              g.md('dsig', '$\\dd\\sigma$', 112, cy - bHi - 24, { size: 28, color: c.gold, alpha: aL });
              g.md('dom', '$\\dd\\Omega$', h1[0] + Lr * d1[0] - 36, h1[1] + Lr * d1[1] + 6, { size: 28, color: c.gold, alpha: aL });
              g.md('bdb', '$b$ to $b + \\dd b$', 300, cy - bHi - 24, { size: 22, color: c.fg2, alpha: aB });
            }
            ctx.save(); ctx.beginPath(); ctx.rect(72, 140, 1136, 470); ctx.clip();
            for (let i = 0; i < NP; i++) {
              const u = (i * 0.6180339887 + 0.13) % 1, b = (2 * u - 1) * 1.42 * R;
              const tau = ((s.T - i * PER / NP) % PER + PER) % PER;
              const col = band && b >= bLo && b <= bHi ? c.gold : c.sky;
              for (let k = 5; k >= 0; k--) {
                const p = bouncePos(b, tau - k * 0.04, x0, v, cx, cy, R);
                g.dot(p[0], p[1], { r: k ? 3.4 - 0.45 * k : 4.6, color: col, alpha: k ? 0.55 - 0.09 * k : 1, ring: false });
              }
            }
            ctx.restore();
            g.circle(cx, cy, R, { fill: c.potential, color: c.potentialLine, width: 2 });
            // recall: solid angle (cue 3)
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              g.rect(880, 160, 310, 132, { fill: c.bg, alpha: 0.92 * a3 });
              g.rect(880, 160, 310, 132, { color: c.axis, width: 1.5, alpha: a3 });
              g.text('Recall, Lesson M6.2', 900, 184, { font: 'mono', size: 15, color: c.fg3, alpha: a3 });
              g.tex('o1', '\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi', 900, 222, { size: 28, anchor: 'w', alpha: a3 });
              g.tex('o2', '\\textstyle\\int \\dd\\Omega = 4\\pi', 900, 264, { size: 28, anchor: 'w', color: c.gold, alpha: a3 });
            }
            const cap = s.cue < 1 ? 'Every impact parameter is present in a broad beam.' : s.cue < 2 ? 'A thin band of impact parameters feeds a thin band of angles.' : 'Every particle through the gold area $\\dd\\sigma$ leaves inside the gold cone $\\dd\\Omega$.';
            g.md('cap', cap, 640, 645, { size: 24, color: c.fg2 });
          }
        },
        say: ['A real beam is broad, so particles arrive at every impact parameter, and each leaves at its own angle.', 'Particles in a thin band of impact parameters, from b to b plus d b, all leave in a thin band of angles, from theta to theta plus d theta.', 'In three dimensions the band is part of a ring around the beam axis. Call its area d sigma. The directions the particles leave in form a patch of solid angle, d omega.', 'Recall from Lesson M6.2: a small patch of directions has solid angle sine theta d theta d phi, and all directions together make four pi.']
      },
      {
        section: 'The differential cross section',
        show: {
          type: 'eq', title: 'The differential cross section, and counting',
          lines: [
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{\\text{beam area that feeds the patch } \\dd\\Omega}{\\dd\\Omega}', note: 'units: area per steradian', at: 0 },
            { tex: 'J = \\frac{\\text{number of particles}}{\\text{area} \\times \\text{time}}', note: 'the flux of the beam', at: 1 },
            { tex: '\\dot N = J\\,\\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\Delta\\Omega', note: 'counts per second in a detector covering $\\Delta\\Omega$, from one target', at: 2 },
            { tex: '\\dot N = N_{\\text{t}}\\,J\\,\\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\Delta\\Omega', note: '$N_{\\text{t}}$ targets in the beam, each scattering on its own', at: 3, box: true }
          ]
        },
        say: ['Now the quantity experiments measure. The differential cross section, d sigma d omega, is the beam area that feeds a patch of directions, per unit solid angle. Its units are area per steradian.', 'Describe the beam by its flux, J: the number of particles crossing a unit area each second.', 'Each second, J d sigma particles cross the area d sigma, and all of them land in d omega. So a detector covering a small solid angle delta omega counts J, times d sigma d omega, times delta omega, per second.', 'A thin foil holds many targets, each scattering on its own, so the count is multiplied by their number. Read backward, counting measures d sigma d omega.'],
        hold: 1,
        ask: { q: 'You move a detector from $1$ m to $2$ m from the target, keeping its window and its angle the same. What happens?', choices: ['The count rate drops by a factor of 4, and the measured $\\dd\\sigma/\\dd\\Omega$ stays the same', 'The count rate and $\\dd\\sigma/\\dd\\Omega$ both drop by a factor of 4', 'The count rate drops by a factor of 2', 'Nothing changes'], answer: 0, explain: 'The same window twice as far away covers a quarter of the solid angle, since $\\Delta\\Omega = A/r^2$, so it catches a quarter as many particles. But $\\dd\\sigma/\\dd\\Omega$ is the count rate divided by $N_{\\text{t}}J\\,\\Delta\\Omega$, so it does not change: it describes the target, not the detector.' }
      },
      {
        show: {
          type: 'eq', title: 'From the deflection rule to $\\dd\\sigma/\\dd\\Omega$',
          lines: [
            { tex: '\\dd\\sigma = b\\,\\dd b\\,\\dd\\phi', note: 'a piece of the ring: radius $b$, width $\\dd b$, angle $\\dd\\phi$', at: 1 },
            { tex: '\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi', note: 'the same $\\dd\\phi$: each particle stays in its own plane', at: 2 },
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{b\\,\\dd b\\,\\dd\\phi}{\\sin\\theta\\,\\dd\\theta\\,\\dd\\phi} = \\frac{b}{\\sin\\theta}\\left|\\frac{\\dd b}{\\dd\\theta}\\right|', at: 3, box: true }
          ]
        },
        say: ['For classical particles, d sigma d omega follows from the rule that turns b into theta.', 'A small piece of the ring of impact parameters has radius b, width d b, and angle d phi around the axis. It is nearly a rectangle, with area b d b d phi.', 'Its particles leave through the patch sine theta d theta d phi, with the same d phi, since a force toward the center keeps each particle in its own plane.', 'Divide, and the d phi cancels. We take the size of d b d theta, because b usually shrinks as theta grows, and areas are positive.']
      },
      {
        section: 'A hard sphere',
        show: {
          type: 'canvas', title: 'A hard sphere: the bounce in detail',
          draw(g, s) {
            const c = g.c, O = [560, 450], R = 170, sa = 0.55, al = Math.asin(sa), ca = Math.cos(al);
            const P = [O[0] - R * ca, O[1] - R * sa];
            const out = [-Math.cos(2 * al), -Math.sin(2 * al)];            // screen direction of the outgoing ray
            const nrm = [-ca, -sa];                                         // outward normal at P (screen)
            g.line(110, O[1], 900, O[1], { color: c.grid, width: 1.2 });
            g.circle(O[0], O[1], R, { fill: c.potential, color: c.potentialLine, width: 2 });
            const a0 = g.alpha(s, 0, 0.6);
            g.line(110, P[1], P[0], P[1], { color: c.fg, width: 2.5, alpha: a0 });
            g.arrow(P[0], P[1], P[0] + 230 * out[0], P[1] + 230 * out[1], { color: c.fg, width: 2.5, head: 13, alpha: a0 });
            g.line(O[0], O[1], P[0] + 105 * nrm[0], P[1] + 105 * nrm[1], { color: c.fg3, width: 1.5, alpha: a0 });
            const aN = Math.atan2(nrm[1], nrm[0]), aO = Math.atan2(out[1], out[0]);
            arcAt(g, P[0], P[1], 46, -PI, aN, c.sky, { width: 3, alpha: a0 });
            arcAt(g, P[0], P[1], 46, aN, aO, c.sky, { width: 3, alpha: a0 });
            g.tex('al1', '\\alpha', P[0] + 70 * Math.cos((aN - PI) / 2), P[1] + 70 * Math.sin((aN - PI) / 2), { size: 26, color: c.sky, alpha: a0 });
            g.tex('al2', '\\alpha', P[0] + 70 * Math.cos((aN + aO) / 2), P[1] + 70 * Math.sin((aN + aO) / 2), { size: 26, color: c.sky, alpha: a0 });
            // the right triangle at the center (cue 1)
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.line(P[0], O[1], O[0], O[1], { color: c.fg2, width: 2, alpha: a1 });
              g.line(O[0], O[1], P[0], P[1], { color: c.purple, width: 3, alpha: a1 });
              g.line(P[0], P[1], P[0], O[1], { color: c.gold, width: 3, alpha: a1 });
              g.poly([[P[0], O[1] - 14], [P[0] + 14, O[1] - 14], [P[0] + 14, O[1]]], { color: c.fg2, width: 1.5, alpha: a1 });
              const mx = (O[0] + P[0]) / 2, my = (O[1] + P[1]) / 2;
              g.tex('ra', 'a', mx + 24 * sa, my - 24 * ca, { size: 28, color: c.purple, alpha: a1 });
              g.tex('rb', 'b', P[0] - 22, (P[1] + O[1]) / 2, { size: 28, color: c.gold, alpha: a1 });
              arcAt(g, O[0], O[1], 64, -PI, aN, c.sky, { width: 3, alpha: a1 });
              g.tex('al3', '\\alpha', O[0] + 88 * Math.cos((aN - PI) / 2), O[1] + 88 * Math.sin((aN - PI) / 2), { size: 26, color: c.sky, alpha: a1 });
              g.tex('e1', '\\sin\\alpha = \\frac{b}{a}', 860, 250, { size: 34, anchor: 'w', alpha: a1 });
            }
            // the scattering angle (cue 2)
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.line(P[0], P[1], P[0] + 150, P[1], { color: c.fg3, width: 1.5, alpha: a2 });
              arcAt(g, P[0], P[1], 86, aO, 0, c.gold, { width: 3, alpha: a2 });
              g.tex('th', '\\theta', P[0] + 112 * Math.cos(aO / 2), P[1] + 112 * Math.sin(aO / 2), { size: 30, color: c.gold, alpha: a2 });
              g.tex('e2', '\\theta = \\pi - 2\\alpha', 860, 340, { size: 34, anchor: 'w', alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            g.tex('e3', '\\alpha = \\frac{\\pi}{2} - \\frac{\\theta}{2}', 860, 430, { size: 34, anchor: 'w', alpha: a3 });
            g.tex('e4', 'b = a\\sin\\alpha = a\\cos\\frac{\\theta}{2}', 860, 520, { size: 36, anchor: 'w', color: c.gold, alpha: a3 });
          }
        },
        say: ['Now the hard sphere. A particle bounces off it like light off a mirror, with equal angles, alpha, on either side of the radius at the point of impact.', 'That radius, of length a, is the long side of a right triangle, and b is the side across from the angle alpha at the center. So sine alpha equals b over a.', 'Bouncing straight back would turn the particle through pi. Two alphas are missing from that, so theta equals pi minus two alpha.', 'So alpha is pi over two minus theta over two, and b, which is a sine alpha, equals a cosine theta over two.']
      },
      {
        show: {
          type: 'eq', title: 'The hard sphere scatters equally in every direction',
          lines: [
            { tex: 'b = a\\cos\\tfrac{\\theta}{2}, \\qquad \\frac{\\dd b}{\\dd\\theta} = -\\frac{a}{2}\\sin\\tfrac{\\theta}{2}', note: 'the chain rule', at: 0 },
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{a\\cos\\frac{\\theta}{2}}{\\sin\\theta}\\cdot\\frac{a}{2}\\sin\\tfrac{\\theta}{2}', at: 1 },
            { tex: '\\sin\\theta = 2\\sin\\tfrac{\\theta}{2}\\cos\\tfrac{\\theta}{2} \\quad\\Longrightarrow\\quad \\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{a^2}{4}', note: 'the double-angle formula', at: 2, box: true },
            { tex: '\\sigma = \\int\\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\dd\\Omega = \\frac{a^2}{4}\\cdot 4\\pi = \\pi a^2', note: 'the total cross section', at: 3, box: true }
          ]
        },
        say: ['Differentiate with the chain rule: d b d theta is minus a over two, times sine of theta over two.', 'Multiply b over sine theta by the size of that derivative.', 'The double-angle formula writes sine theta as two sine theta over two, cosine theta over two. Everything cancels except a squared over four, in every direction.', 'Integrating over every direction gives the total cross section, sigma: a squared over four, times four pi, which is pi a squared.', 'In words: sigma is the area the target removes from the beam. For a hard sphere it is the sphere’s shadow.'],
        hold: 1.5,
        ask: { q: 'A hard sphere is the target. A detector at $30^\\circ$ and an identical one at $150^\\circ$, at the same distance, count for an hour. Which counts more?', choices: ['The one at $30^\\circ$, since most particles are barely deflected', 'The one at $150^\\circ$, since a hard sphere throws particles back', 'They count about the same', 'Neither, since the particles stay in the beam'], answer: 2, explain: '$\\dd\\sigma/\\dd\\Omega = a^2/4$ does not depend on $\\theta$, so equal solid angles collect equal counts. Small angles come from thin rings near the edge of the sphere, and large angles from small rings near its center; the formula shows the two effects balance exactly.' }
      },
      {
        section: 'A charged target',
        show: {
          type: 'eq', title: 'A charged target: Rutherford’s formula', size: 'sm',
          lines: [
            { tex: 'V(r) = \\frac{\\beta}{r}, \\qquad \\beta = \\frac{Z_1Z_2\\,e^2}{4\\pi\\epsilon_0}', note: 'charges $Z_1e$ and $Z_2e$; the target is held fixed', at: 0 },
            { tex: 'b = \\frac{\\beta}{2E}\\cot\\frac{\\theta}{2}', note: 'from the hyperbolic orbit (classical mechanics, stated)', at: 1 },
            { tex: '\\frac{\\dd b}{\\dd\\theta} = -\\frac{\\beta}{4E}\\,\\frac{1}{\\sin^2(\\theta/2)}', note: '$\\frac{\\dd}{\\dd x}\\cot x = -\\frac{1}{\\sin^2 x}$, and the chain rule', at: 2 },
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{\\beta}{2E}\\,\\frac{\\cos\\frac{\\theta}{2}}{\\sin\\frac{\\theta}{2}}\\cdot\\frac{\\beta}{4E}\\,\\frac{1}{\\sin^2\\frac{\\theta}{2}}\\cdot\\frac{1}{2\\sin\\frac{\\theta}{2}\\cos\\frac{\\theta}{2}}', at: 3, size: 28 },
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{\\beta}{4E}\\Big)^2\\frac{1}{\\sin^4(\\theta/2)}', note: 'Rutherford, 1911', at: 4, box: true }
          ]
        },
        say: ['Next, a target with electric charge, like an atomic nucleus. Its potential energy with a charged beam particle is beta over r, with beta proportional to the product of the charges.', 'Its orbit is a hyperbola. We state the result of that classical calculation: b equals beta over two E, times the cotangent of theta over two, where E is the beam energy.', 'The derivative of the cotangent is minus one over sine squared, so d b d theta is minus beta over four E, over sine squared of theta over two.', 'Put the pieces into the formula, with the double-angle form of sine theta.', 'The cosines cancel, and the sines collect into a fourth power. This is Rutherford’s formula, from 1911. Lesson 7.5 derives it from quantum mechanics.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Rutherford’s formula, and an infinite total',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 180, 600, 390, [0, 180], [-1, 4]);
            g.grid(F, { yticks: [-1, 0, 1, 2, 3, 4], fmtY: pow10, xticks: [0, 30, 60, 90, 120, 150, 180], fmtX: v => v + '°', zero: false });
            g.text('dσ/dΩ, relative to its value at 90° (log scale)', F.x, F.y - 26, { font: 'heading', size: 19, color: c.fg2 });
            g.text('θ', F.x + F.w + 18, F.Y(-1), { font: 'mono', size: 20, color: c.fg2 });
            const rel = th => 1 / (4 * Math.pow(Math.sin(th * DEG / 2), 4));
            g.fn(F, th => Math.log10(rel(th)), { color: c.purple, width: 3, from: 3, to: 180, upto: ramp(s, 0, 0.2, 1.4) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.dot(F.X(90), F.Y(0), { r: 7, color: c.fg, alpha: a1 });
              g.dot(F.X(180), F.Y(Math.log10(0.25)), { r: 7, color: c.fg, alpha: a1 });
              g.tex('v90', '1', F.X(90), F.Y(0) - 26, { size: 24, alpha: a1 });
              g.tex('v180', '\\tfrac14', F.X(180) - 14, F.Y(Math.log10(0.25)) - 30, { size: 24, alpha: a1 });
              g.tex('small', '\\propto \\frac{1}{\\theta^4}\\;\\text{ as } \\theta \\to 0', F.X(24), F.Y(3.35), { size: 24, color: c.purple, anchor: 'w', alpha: a1 });
            }
            // count everything deflected by more than a shrinking angle (cue 2)
            const p2 = ramp(s, 2, 0.3, 5.5), a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const tmin = 90 - 86 * p2, cot = 1 / Math.tan(tmin * DEG / 2);
              g.vline(F, tmin, { color: c.gold, width: 2, alpha: a2 });
              g.tex('tm', '\\theta_{\\min} = ' + tmin.toFixed(0) + '^\\circ', F.X(tmin) + 10, F.Y(-0.62), { size: 22, color: c.gold, anchor: 'w', alpha: a2 });
              g.md('rt', 'Beam area deflected by more than $\\theta_{\\min}$, relative to the area deflected beyond $90^\\circ$:', 830, 230, { size: 22, width: 370, anchor: 'nw', color: c.fg2, alpha: a2 });
              g.text('× ' + (cot * cot < 100 ? (cot * cot).toFixed(1) : Math.round(cot * cot).toLocaleString('en-US')), 830, 370, { font: 'mono', size: 44, color: c.gold, alpha: a2 });
            }
            const a3 = g.alpha(s, 3);
            g.tex('inf', '\\sigma = \\infty', 830, 470, { size: 46, color: c.coral, anchor: 'w', alpha: a3 });
            g.md('cap', 'A force with no edge deflects every particle in the beam a little.', 640, 645, { size: 24, color: c.fg2, alpha: a3 });
          }
        },
        say: ['Here is Rutherford’s formula on a logarithmic scale, relative to its value at ninety degrees.', 'Straight back, it is a quarter of that. But small angles are hugely favored: near zero, it grows like one over theta to the fourth.', 'Now count everything deflected by more than some small angle. As that angle shrinks toward zero, the count grows without limit.', 'So the total cross section is infinite. The Coulomb force has no edge: a particle passing at any distance is deflected a little. In real atoms, electrons screen the nucleus and cut this off.'],
        hold: 1,
        ask: { q: 'By what factor is Rutherford’s $\\dd\\sigma/\\dd\\Omega$ at $60^\\circ$ larger than at $180^\\circ$?', choices: ['$3$', '$4$', '$16$', '$81$'], answer: 2, explain: 'The ratio is $\\sin^4(90^\\circ)/\\sin^4(30^\\circ) = 1/(1/2)^4 = 16$. The energy and the charges cancel in the ratio.' }
      },
      {
        section: 'The quantum picture',
        show: {
          type: 'canvas', title: 'A plane wave plus an outgoing spherical wave',
          setup(g) { g.state.f = hardSphereField(300, 132, 8, 3.0); },
          draw(g, s) {
            const c = g.c, st = g.state, rect = { x: 140, y: 150, w: 1000, h: 440 };
            const e1 = s.cue >= 1 ? g.U.easeInOut((s.T - s.cues[1]) / 0.9) : 0, e2 = s.cue >= 2 ? g.U.easeInOut((s.T - s.cues[2]) / 0.9) : 0;
            const wInc = s.cue < 1 ? 1 : s.cue < 2 ? 1 - e1 : e2, wSc = s.cue < 1 ? 0 : s.cue < 2 ? 1.7 * e1 : 1.7 - 0.7 * e2;
            const buf = fieldBuffer(g, 'fb', 300, 132);
            g.ctx.globalAlpha = g.alpha(s, 0, 0.6);
            paintField(g, buf, [{ re: st.f.inc.re, im: st.f.inc.im, w: wInc }, { re: st.f.sc.re, im: st.f.sc.im, w: wSc }], 2.6 * s.T, 1, rect, st.f.mask, 0.8);
            g.ctx.globalAlpha = 1;
            const pr = rect.w / 16;
            g.circle(rect.x + rect.w / 2, rect.y + rect.h / 2, pr, { color: c.potentialLine, width: 1.5 });
            g.rect(rect.x, rect.y, rect.w, rect.h, { color: c.axis, width: 1 });
            const lab = s.cue < 1 ? 'Incident plane wave $e^{ikz}$, moving to the right' : s.cue < 2 ? 'Scattered wave $f(\\theta)\\,e^{ikr}/r$, brightened' : 'The full stationary state $\\psi = e^{ikz} + f(\\theta)\\,e^{ikr}/r$';
            g.md('lab', lab, 640, 628, { size: 25, color: c.fg2 });
            g.text('Re ψ: purple positive, teal negative', rect.x + rect.w, rect.y - 14, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
          }
        },
        say: ['In quantum mechanics there are no trajectories. Far upstream, a particle of definite momentum is a plane wave, e to the i k z, moving along the z axis.', 'The target sends out a spherical wave, like ripples from a stone in a pond, with a strength f of theta that can differ from direction to direction. Here it is brightened.', 'The stationary state is their sum, computed here exactly for a hard sphere. Behind the sphere the two waves cancel, leaving a shadow.']
      },
      {
        show: {
          type: 'eq', title: 'The scattering state, far from the target',
          lines: [
            { tex: '\\psi(\\vb r) \\approx A\\Big[e^{ikz} + f(\\theta)\\,\\frac{e^{ikr}}{r}\\Big], \\qquad E = \\frac{\\hbar^2k^2}{2m}', note: 'valid far outside the range of the potential', at: 0 },
            { tex: '\\frac{e^{ikr}}{r}\\,e^{-iEt/\\hbar}: \\quad kr - \\frac{Et}{\\hbar} = \\text{constant} \\;\\Longrightarrow\\; r \\text{ grows with } t', note: 'an outgoing wave', at: 1 },
            { tex: '\\Big|f\\,\\frac{e^{ikr}}{r}\\Big|^2 = \\frac{|f|^2}{r^2}, \\qquad \\text{area of a sphere} = 4\\pi r^2', note: 'the same probability flow crosses every sphere', at: 2 },
            { tex: 'f(\\theta): \\text{ the scattering amplitude, with units of length}', at: 3 }
          ]
        },
        say: ['Here is that state in symbols, valid far from the target. A is a constant, and k is set by the energy: E equals h-bar squared k squared over two m.', 'The scattered wave is e to the i k r over r, where r is the distance from the target. With the time factor attached, its crests move outward: it is an outgoing wave.', 'Its squared size falls like one over r squared, while a sphere’s area grows like r squared, so the same probability per second crosses every sphere around the target.', 'The scattering amplitude, f of theta, says how strongly each direction is fed. It has units of length.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Why $\\dd\\sigma/\\dd\\Omega = |f|^2$',
          lines: [
            { tex: 'J_{\\text{inc}} = \\frac{\\hbar k}{m}\\,|A|^2', note: 'a plane wave’s current: speed times squared size (Lesson 1.7)', at: 1 },
            { tex: 'J_{\\text{sc}} = \\frac{\\hbar k}{m}\\,\\frac{|A|^2\\,|f(\\theta)|^2}{r^2}', note: 'far away, a piece of the spherical wave is a plane wave with amplitude $Af/r$', at: 2 },
            { tex: 'J_{\\text{sc}}\\cdot r^2\\,\\dd\\Omega = \\frac{\\hbar k}{m}\\,|A|^2\\,|f(\\theta)|^2\\,\\dd\\Omega', note: 'the flow out through a patch of area $r^2\\dd\\Omega$', at: 3 },
            { tex: 'J_{\\text{inc}}\\,\\dd\\sigma = J_{\\text{sc}}\\,r^2\\,\\dd\\Omega \\quad\\Longrightarrow\\quad \\frac{\\dd\\sigma}{\\dd\\Omega} = |f(\\theta)|^2', note: 'a detector outside the beam sees only the scattered wave', at: 4, box: true }
          ]
        },
        say: ['Now connect f to the cross section, using probability currents.', 'Recall from Lesson 1.7 that a plane wave’s current is its speed, h-bar k over m, times its squared size. For the incident wave, that is h-bar k over m, times A squared.', 'Far away, a small piece of the spherical wave looks like a plane wave moving outward, with amplitude A f over r. So its current has A squared f squared over r squared.', 'A patch of solid angle d omega at distance r has area r squared d omega. Current times area is the probability per second flowing out, and the r squared cancels.', 'That flow must equal the incident current times the area d sigma that feeds it. Cancel the common factors: d sigma d omega is the squared size of f. Scattering comes down to finding f.'],
        hold: 1.5
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Impact parameter $b$ in, scattering angle $\\theta$ out. A ring of beam area $\\dd\\sigma$ feeds a cone of solid angle $\\dd\\Omega$.',
            '$\\dd\\sigma/\\dd\\Omega$, beam area per steradian, is measured as $\\dot N/(N_{\\text{t}}J\\,\\Delta\\Omega)$; classically it equals $\\frac{b}{\\sin\\theta}\\big|\\frac{\\dd b}{\\dd\\theta}\\big|$',
            'Hard sphere: $a^2/4$ in every direction, and $\\sigma = \\pi a^2$. A charge: Rutherford’s $(\\beta/4E)^2/\\sin^4(\\theta/2)$, with $\\sigma = \\infty$.',
            'Quantum: $\\psi \\approx A\\,[e^{ikz} + f(\\theta)\\,e^{ikr}/r]$, and $\\dd\\sigma/\\dd\\Omega = |f(\\theta)|^2$.'
          ]
        },
        say: ['To recap.', 'A particle’s impact parameter decides its angle, and a ring of beam area feeds a cone of directions.', 'The differential cross section is beam area per unit solid angle, measured by counting. Classically it is b over sine theta, times the size of d b d theta.', 'A hard sphere gives a squared over four in every direction, and a total of pi a squared. A charge gives Rutherford’s formula, with an infinite total.', 'In quantum mechanics, d sigma d omega is the squared size of the scattering amplitude. Next, we start finding f, by sorting waves by angular momentum.']
      }
    ],
    explore: [
      {
        sim: 'q7Classical', title: 'Counting a classical beam',
        config: { target: 'sphere', theta: 30, width: 6, rate: 80 },
        intro: 'Particles arrive at random impact parameters, spread evenly over a beam of radius $1.3a$ (sphere) or $2.6a$ (charge), and the sim counts where they go. The gold ring detector catches particles leaving between $\\theta - \\Delta\\theta/2$ and $\\theta + \\Delta\\theta/2$, all the way around the beam axis. The measured $\\dd\\sigma/\\dd\\Omega$ is the count divided by the number of beam particles per unit area and by the detector’s solid angle, exactly as in the lecture. For the charge, $d = \\beta/2E$, so Rutherford’s formula reads $(d/2)^2/\\sin^4(\\theta/2)$.',
        tasks: [
          'With the **Hard sphere** and the detector at $30^\\circ$, let about 3000 particles run and read the measured $\\dd\\sigma/\\dd\\Omega$. Predict its value at $150^\\circ$, then move the detector there (the counts are redone for the new position) and check.',
          'Still with the hard sphere, predict the **share of the beam deflected** and the **measured σ** from the beam area $\\pi(1.3a)^2$ and the shadow $\\pi a^2$. Then compare with the readouts.',
          'Switch to **Point charge** with $d = 0.30a$ and raise the rate to 400 per second. Predict the ratio of $\\dd\\sigma/\\dd\\Omega$ at $20^\\circ$ to that at $60^\\circ$, then measure both.',
          'Double $d$ to $0.60a$, which is what halving the beam energy does. Predict how $\\dd\\sigma/\\dd\\Omega$ at $90^\\circ$ changes, then check.',
          'With the point charge, look at the shaded **beam edge** on the plot and at **share of the beam deflected**. Use $b = d\\cot(\\theta/2)$ to predict the smallest angle a beam of radius $2.6a$ can reach. Why would a wider beam make the measured $\\sigma$ larger, without limit?'
        ]
      }
    ],
    examples: [
      {
        title: 'Pellets on a ball bearing',
        prompt: 'In a vacuum chamber, a steady spray of tiny pellets travels along the $z$ axis with a uniform flux $J = 5.0\\times10^{3}$ pellets per cm² per second. It hits a steel ball of radius $a = 4.0$ mm, held fixed on a thin rod, and the pellets bounce off like the hard sphere of the lecture. A counter with a window of area $2.0$ cm² faces the ball from $40$ cm away, at $\\theta = 110^\\circ$. (a) Predict the counter’s rate. (b) How many pellets per second are deflected in all? (c) What would the counter read at $30^\\circ$?',
        steps: [
          '**The model.** For a hard sphere, $\\dd\\sigma/\\dd\\Omega = a^2/4$ in every direction. With $a = 0.40$ cm, that is $0.16/4 = 0.040\\ \\text{cm}^2/\\text{sr}$.',
          '**The counter’s solid angle.** A small window of area $A$ at distance $r$ covers $\\Delta\\Omega = A/r^2 = 2.0/40^2 = 1.25\\times10^{-3}$ sr.',
          '**The count rate.** $\\dot N = J\\,\\dfrac{\\dd\\sigma}{\\dd\\Omega}\\,\\Delta\\Omega = (5.0\\times10^{3})(0.040)(1.25\\times10^{-3}) = 0.25$ per second: one pellet every four seconds.',
          '**All directions.** $\\sigma = \\pi a^2 = \\pi(0.40)^2 = 0.503\\ \\text{cm}^2$, so $J\\sigma = (5.0\\times10^{3})(0.503) = 2.5\\times10^{3}$ pellets per second are deflected.',
          '**Check.** The scattering is the same in every direction, so the counter should catch the fraction $\\Delta\\Omega/4\\pi = 9.95\\times10^{-5}$ of those: $2513 \\times 9.95\\times10^{-5} = 0.25$ per second. It agrees.',
          '**At $30^\\circ$.** $\\dd\\sigma/\\dd\\Omega$ does not depend on the angle, so the counter still reads $0.25$ per second, as long as it stays $40$ cm away and outside the beam.'
        ],
        takeaway: 'The count rate is flux times $\\dd\\sigma/\\dd\\Omega$ times the detector’s solid angle. For a target that scatters the same in every direction, each detector simply collects its share $\\Delta\\Omega/4\\pi$ of $J\\sigma$.'
      },
      {
        title: 'An invented deflection rule',
        prompt: 'A target deflects a particle with impact parameter $b < a$ through the angle $\\theta = \\pi(1 - b/a)$, and leaves particles with $b > a$ undeflected. Find $\\dd\\sigma/\\dd\\Omega$, describe it near $\\theta = 0$ and $\\theta = \\pi$, and check that $\\sigma = \\pi a^2$.',
        steps: [
          '**Invert the rule.** Solve for $b$: $b = a(1 - \\theta/\\pi)$. A head-on particle ($b = 0$) goes straight back, and one at the edge ($b = a$) goes straight on.',
          '**Differentiate.** $\\dfrac{\\dd b}{\\dd\\theta} = -\\dfrac{a}{\\pi}$, so $\\Big|\\dfrac{\\dd b}{\\dd\\theta}\\Big| = \\dfrac{a}{\\pi}$.',
          '**Use the formula.** $\\dfrac{\\dd\\sigma}{\\dd\\Omega} = \\dfrac{b}{\\sin\\theta}\\Big|\\dfrac{\\dd b}{\\dd\\theta}\\Big| = \\dfrac{a^2(1 - \\theta/\\pi)}{\\pi\\sin\\theta}$.',
          '**Small angles.** As $\\theta \\to 0$, $\\sin\\theta \\approx \\theta$ and $1 - \\theta/\\pi \\to 1$, so $\\dd\\sigma/\\dd\\Omega \\approx a^2/(\\pi\\theta)$, which grows without limit.',
          '**Backward.** Put $\\theta = \\pi - \\epsilon$ with $\\epsilon$ small. Then $1 - \\theta/\\pi = \\epsilon/\\pi$ and $\\sin\\theta = \\sin\\epsilon \\approx \\epsilon$, so the cross section tends to $a^2/\\pi^2 \\approx 0.10\\,a^2$ per steradian.',
          '**Total.** With $\\dd\\Omega = 2\\pi\\sin\\theta\\,\\dd\\theta$ (the $\\phi$ integral gives $2\\pi$), $\\sigma = \\displaystyle\\int_0^\\pi \\frac{a^2(1 - \\theta/\\pi)}{\\pi\\sin\\theta}\\,2\\pi\\sin\\theta\\,\\dd\\theta = 2a^2\\int_0^\\pi\\Big(1 - \\frac{\\theta}{\\pi}\\Big)\\dd\\theta = 2a^2\\cdot\\frac{\\pi}{2} = \\pi a^2$.',
          '**Interpret.** The rule decides how the deflected particles share out the directions, but the total is the beam area that meets the target at all: $\\pi a^2$, just as for the hard sphere.'
        ],
        takeaway: 'Invert $\\theta(b)$, differentiate, and use $\\dd\\sigma/\\dd\\Omega = (b/\\sin\\theta)|\\dd b/\\dd\\theta|$. Then check by integrating: the total must equal the area of beam that the target deflects.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Solid angle', prompt: 'A detector with a window of area $1.5\\ \\text{cm}^2$ faces a target from $30$ cm away. What solid angle does it cover, in millisteradians?', answer: 1.667, units: 'msr', hints: ['For a small window facing the target, $\\Delta\\Omega = A/r^2$.'], solution: '$\\Delta\\Omega = A/r^2 = 1.5/30^2 = 1.67\\times10^{-3}$ sr $= 1.67$ msr. That is about $1.3\\times10^{-4}$ of all directions, which together make $4\\pi$ sr.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A hard-sphere shadow', prompt: 'Model a nucleus as a classical hard sphere of radius $4.0$ fm. What is its total cross section, in barns? ($1\\ \\text{b} = 100\\ \\text{fm}^2$.)', answer: 0.5027, units: 'b', hints: ['A hard sphere has $\\sigma = \\pi a^2$.'], solution: '$\\sigma = \\pi a^2 = \\pi(4.0\\ \\text{fm})^2 = 50.3\\ \\text{fm}^2 = 0.503$ b, the area of the sphere’s shadow. Lesson 7.3 shows that slow quantum particles see four times this.' },
      { id: 'p3', level: 1, type: 'numeric', tag: 'Amplitude to cross section', prompt: 'At $\\theta = 60^\\circ$, a scattering amplitude is $f = (0.8 - 0.6i)$ fm. What is $\\dd\\sigma/\\dd\\Omega$ there, in fm² per steradian?', answer: 1.0, tolAbs: 0.01, units: 'fm²/sr', hints: ['$\\dd\\sigma/\\dd\\Omega = |f|^2$, and $|a + bi|^2 = a^2 + b^2$ (Lesson M1.2).'], solution: '$|f|^2 = 0.8^2 + 0.6^2 = 0.64 + 0.36 = 1.00\\ \\text{fm}^2$, so $\\dd\\sigma/\\dd\\Omega = 1.00\\ \\text{fm}^2/\\text{sr}$. The phase of $f$ does not enter the cross section.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Rutherford ratio', prompt: 'Two identical detectors, at the same distance from a gold foil, sit at $25^\\circ$ and $75^\\circ$ to a beam of alpha particles. If Rutherford’s formula holds, how many times as many particles does the $25^\\circ$ detector count?', answer: 62.58, hints: ['Only the factor $1/\\sin^4(\\theta/2)$ differs between the two detectors.'], solution: 'The ratio is $\\dfrac{\\sin^4(37.5^\\circ)}{\\sin^4(12.5^\\circ)} = \\Big(\\dfrac{0.6088}{0.2164}\\Big)^4 = (2.813)^4 = 62.6$. The beam energy and the charges cancel in the ratio.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Calibrating with vanadium', prompt: 'Vanadium scatters slow neutrons almost equally in every direction, which makes it a standard for calibrating neutron detectors. A beam with flux $2.0\\times10^{6}$ neutrons per cm² per second crosses a thin vanadium foil holding $6.0\\times10^{20}$ nuclei inside the beam spot. A detector covering $5.0$ msr counts $2.44$ neutrons per second. Assuming the scattering is the same in every direction, find the total scattering cross section per nucleus, in barns ($1\\ \\text{b} = 10^{-24}\\ \\text{cm}^2$).', answer: 5.11, units: 'b', hints: ['Turn the count rate into $\\dd\\sigma/\\dd\\Omega$ with $\\dot N = N_{\\text{t}}J\\,(\\dd\\sigma/\\dd\\Omega)\\,\\Delta\\Omega$.', 'If the scattering is the same in every direction, $\\sigma = 4\\pi\\,\\dd\\sigma/\\dd\\Omega$.'], solution: '$\\dfrac{\\dd\\sigma}{\\dd\\Omega} = \\dfrac{\\dot N}{N_{\\text{t}}J\\,\\Delta\\Omega} = \\dfrac{2.44}{(6.0\\times10^{20})(2.0\\times10^{6}\\ \\text{cm}^{-2})(5.0\\times10^{-3})} = 4.07\\times10^{-25}\\ \\text{cm}^2/\\text{sr} = 0.407$ b/sr. Spread evenly over $4\\pi$ steradians, this gives $\\sigma = 4\\pi(0.407) = 5.11$ b, close to the accepted value for vanadium, about $5.1$ b. Once a detector has counted vanadium, its efficiency is known.' },
      { id: 'p6', level: 2, type: 'expr', tag: 'Another deflection rule', prompt: 'A target deflects particles with $b < a$ through $\\theta = \\pi(1 - b^2/a^2)$ and leaves the rest undeflected. Find $\\dd\\sigma/\\dd\\Omega$ for $0 < \\theta < \\pi$. Enter it in terms of `a` and `t` (for $\\theta$).', answer: 'a^2/(2*pi*sin(t))', vars: { a: [0.5, 3], t: [0.2, 2.9] }, placeholder: 'in terms of a and t', hints: ['Solve for $b^2$: $b^2 = a^2(1 - \\theta/\\pi)$.', 'Differentiate both sides with respect to $\\theta$: $2b\\,\\dd b/\\dd\\theta = -a^2/\\pi$, so $b\\,|\\dd b/\\dd\\theta| = a^2/2\\pi$.'], solution: 'From $b^2 = a^2(1 - \\theta/\\pi)$, differentiating gives $2b\\,\\dfrac{\\dd b}{\\dd\\theta} = -\\dfrac{a^2}{\\pi}$, so $b\\Big|\\dfrac{\\dd b}{\\dd\\theta}\\Big| = \\dfrac{a^2}{2\\pi}$. Then $\\dfrac{\\dd\\sigma}{\\dd\\Omega} = \\dfrac{b}{\\sin\\theta}\\Big|\\dfrac{\\dd b}{\\dd\\theta}\\Big| = \\dfrac{a^2}{2\\pi\\sin\\theta}$. Check: $\\sigma = \\displaystyle\\int_0^\\pi \\frac{a^2}{2\\pi\\sin\\theta}\\,2\\pi\\sin\\theta\\,\\dd\\theta = \\pi a^2$, the area of beam that meets the target.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Integrating |f|²', prompt: 'A scattering amplitude is $f(\\theta) = (1.2\\ \\text{fm})\\,\\dfrac{1 + \\cos\\theta}{2}$. Find the total cross section, in fm².', answer: 6.032, units: 'fm²', hints: ['$\\sigma = \\int |f|^2\\,\\dd\\Omega = 2\\pi\\int_0^\\pi |f(\\theta)|^2\\sin\\theta\\,\\dd\\theta$.', 'Substitute $u = \\cos\\theta$, so that $\\sin\\theta\\,\\dd\\theta = -\\dd u$ and the limits become $1$ and $-1$.'], solution: '$\\sigma = 2\\pi(1.44\\ \\text{fm}^2)\\displaystyle\\int_0^\\pi\\frac{(1 + \\cos\\theta)^2}{4}\\sin\\theta\\,\\dd\\theta$. With $u = \\cos\\theta$ this is $2\\pi(1.44)\\cdot\\dfrac14\\displaystyle\\int_{-1}^{1}(1 + u)^2\\,\\dd u = 2\\pi(1.44)\\cdot\\frac14\\cdot\\frac{8}{3} = 6.03\\ \\text{fm}^2$. The amplitude is largest forward and vanishes straight back, so most of this cross section comes from forward angles.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Deflected beyond an angle', prompt: 'For Rutherford scattering, every particle with impact parameter smaller than $b(\\theta_0)$ is deflected by more than $\\theta_0$. Use $b = \\dfrac{\\beta}{2E}\\cot\\dfrac{\\theta}{2}$ to find the cross section $\\sigma(\\theta > \\theta_0)$ for deflection by more than $\\theta_0$. Then find the angle $\\theta_0$, in degrees, at which $\\sigma(\\theta > \\theta_0)$ is ten times $\\sigma(\\theta > 90^\\circ)$.', answer: 35.10, units: '°', hints: ['The particles deflected by more than $\\theta_0$ pass through a disk of radius $b(\\theta_0)$, so $\\sigma(\\theta > \\theta_0) = \\pi\\,b(\\theta_0)^2$.', 'The ratio to $\\sigma(\\theta > 90^\\circ)$ is $\\cot^2(\\theta_0/2)/\\cot^2(45^\\circ) = \\cot^2(\\theta_0/2)$. Set it equal to $10$.'], solution: 'A smaller impact parameter means a larger angle, so the particles deflected by more than $\\theta_0$ are exactly those inside the disk of radius $b(\\theta_0)$: $\\sigma(\\theta > \\theta_0) = \\pi b(\\theta_0)^2 = \\pi\\Big(\\dfrac{\\beta}{2E}\\Big)^2\\cot^2\\dfrac{\\theta_0}{2}$. Since $\\cot 45^\\circ = 1$, the ratio to $\\sigma(\\theta > 90^\\circ)$ is $\\cot^2(\\theta_0/2) = 10$. So $\\tan(\\theta_0/2) = 1/\\sqrt{10} = 0.3162$, $\\theta_0/2 = 17.55^\\circ$, and $\\theta_0 = 35.1^\\circ$, whatever the energy and the charges. As $\\theta_0 \\to 0$, $\\cot^2(\\theta_0/2)$ grows without limit: the infinite total cross section again. (Integrating Rutherford’s formula from $\\theta_0$ to $\\pi$, with $u = \\sin^2(\\theta/2)$, gives the same result.)' },
      { id: 'p9', level: 3, type: 'open', tag: 'Every particle that hits', prompt: 'A target deflects every particle with impact parameter $b < a$, and none with $b > a$. Its deflection rule $\\theta(b)$ falls steadily from $\\theta(0) = \\pi$ to $\\theta(a) = 0$, but is otherwise unknown. Show that $\\sigma = \\pi a^2$, whatever the rule.', hints: ['Write $\\sigma = \\int \\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\dd\\Omega$ with $\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$, and substitute the formula for $\\dd\\sigma/\\dd\\Omega$.', 'The $\\sin\\theta$ cancels, and $|\\dd b/\\dd\\theta|\\,\\dd\\theta$ is just the size of the change in $b$: change variables from $\\theta$ to $b$.'], solution: '$\\sigma = \\displaystyle\\int_0^{2\\pi}\\!\\!\\int_0^\\pi \\frac{b}{\\sin\\theta}\\Big|\\frac{\\dd b}{\\dd\\theta}\\Big|\\sin\\theta\\,\\dd\\theta\\,\\dd\\phi = 2\\pi\\int_0^\\pi b\\,\\Big|\\frac{\\dd b}{\\dd\\theta}\\Big|\\,\\dd\\theta$. As $\\theta$ runs from $0$ to $\\pi$, $b$ runs once from $a$ down to $0$, and $|\\dd b/\\dd\\theta|\\,\\dd\\theta$ is the size of the change in $b$. So the integral is $2\\pi\\displaystyle\\int_0^a b\\,\\dd b = 2\\pi\\cdot\\frac{a^2}{2} = \\pi a^2$.\n\nIn words: each ring of impact parameters, of area $2\\pi b\\,\\dd b$, is counted once, in the direction it is sent to, so the total is the area of the disk $b < a$. The rule only decides how that area is shared among directions.' }
    ],
    keyIdeas: [
      'A target is described by where it sends particles. The impact parameter $b$ fixes the scattering angle $\\theta$, and a ring of beam area $\\dd\\sigma$ feeds a cone of solid angle $\\dd\\Omega = \\sin\\theta\\,\\dd\\theta\\,\\dd\\phi$.',
      'The differential cross section $\\dd\\sigma/\\dd\\Omega$ is beam area per steradian, measured as $\\dot N/(N_{\\text{t}}J\\,\\Delta\\Omega)$. Classically it is $\\frac{b}{\\sin\\theta}|\\dd b/\\dd\\theta|$.',
      'The total cross section $\\sigma = \\int (\\dd\\sigma/\\dd\\Omega)\\,\\dd\\Omega$ is the area the target removes from the beam. A hard sphere scatters $a^2/4$ into every direction, for $\\sigma = \\pi a^2$, its shadow.',
      'A charge gives Rutherford’s formula, $(\\beta/4E)^2/\\sin^4(\\theta/2)$. Its total is infinite, because a force with no edge deflects every particle a little.',
      'In quantum mechanics, far from the target $\\psi \\approx A\\,[e^{ikz} + f(\\theta)\\,e^{ikr}/r]$, and comparing probability currents gives $\\dd\\sigma/\\dd\\Omega = |f(\\theta)|^2$.'
    ],
    equations: [
      { label: 'Counting', tex: '\\dot N = N_{\\text{t}}\\,J\\,\\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\Delta\\Omega, \\qquad \\Delta\\Omega = \\frac{A}{r^2}' },
      { label: 'Classical cross section', tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{b}{\\sin\\theta}\\left|\\frac{\\dd b}{\\dd\\theta}\\right|, \\qquad \\sigma = \\int\\frac{\\dd\\sigma}{\\dd\\Omega}\\,\\dd\\Omega' },
      { label: 'Hard sphere', tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\frac{a^2}{4}, \\qquad \\sigma = \\pi a^2' },
      { label: 'Rutherford', tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{\\beta}{4E}\\Big)^2\\frac{1}{\\sin^4(\\theta/2)}' },
      { label: 'Scattering state', tex: '\\psi \\approx A\\Big[e^{ikz} + f(\\theta)\\,\\frac{e^{ikr}}{r}\\Big], \\qquad \\frac{\\dd\\sigma}{\\dd\\Omega} = |f(\\theta)|^2' }
    ],
    terms: [
      { term: 'Impact parameter', def: 'The perpendicular distance $b$ between an incoming particle’s line of flight and the center of the target.' },
      { term: 'Scattering angle', def: 'The angle $\\theta$ between a particle’s direction after the collision and its direction before it.' },
      { term: 'Flux', def: 'The number of beam particles crossing a unit area, held square to the beam, per unit time: $J$.' },
      { term: 'Differential cross section', def: 'The beam area, per unit solid angle, that the target sends into a given direction: $\\dd\\sigma/\\dd\\Omega$, in area per steradian. In quantum mechanics it equals $|f(\\theta)|^2$.' },
      { term: 'Total cross section', def: 'The integral of $\\dd\\sigma/\\dd\\Omega$ over all directions: the effective area the target removes from the beam.' },
      { term: 'Scattering amplitude', def: 'The function $f(\\theta)$ multiplying the outgoing spherical wave $e^{ikr}/r$ far from the target. It has units of length.' },
      { term: 'Barn', def: 'A unit of area sized for nuclei: $1\\ \\text{b} = 10^{-28}\\ \\text{m}^2 = 100\\ \\text{fm}^2$.' }
    ],
    further: [
      'The relation $b = (\\beta/2E)\\cot(\\theta/2)$ comes from the hyperbolic orbit of a particle under a $1/r^2$ repulsion; classical mechanics texts derive it in their sections on Rutherford scattering.',
      'Lesson 7.2 sorts the scattering state by angular momentum, the first step toward computing $f(\\theta)$.'
    ]
  });

  // colors for partial waves l = 0, 1, 2, ... (matches the partialWaves sim)
  const LC = ['purple', 'teal', 'coral', 'sky', 'gold', 'slate', 'fg3', 'fg3', 'fg3'];
  const lcol = (g, l) => g.c[LC[Math.min(l, LC.length - 1)]];

  // =====================================================================================
  // 7.2  Partial waves
  // =====================================================================================
  QM.lesson({
    id: 'q7l2',
    title: 'Partial waves',
    hook: 'Sort a plane wave by angular momentum, and a target of size $a$ turns out to scatter only the pieces with $l$ up to about $ka$.',
    objectives: [
      'Explain why a central force lets each angular momentum $l$ scatter on its own, and why a beam along $z$ needs only the Legendre polynomials $P_l(\\cos\\theta)$.',
      'Use the free radial waves $j_l(kr)$ and $n_l(kr)$ and the expansion $e^{ikz} = \\sum_l (2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$, and check its first terms by integration.',
      'Estimate which partial waves a target of range $a$ scatters ($l \\lesssim ka$), and explain why slow particles scatter equally in every direction.',
      'Write $f(\\theta) = \\sum_l (2l+1)\\,a_l P_l(\\cos\\theta)$ and derive $\\sigma = 4\\pi\\sum_l (2l+1)|a_l|^2$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 7 · Lesson 7.2', title: 'Partial waves', sub: 'Sorting a plane wave by angular momentum' },
        say: ['In the last lesson, scattering came down to one function: the amplitude f of theta.', 'This lesson takes the first step toward computing it. We sort the incoming wave into pieces of definite angular momentum, called partial waves, and find that slow particles need only one of them.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['Why angular momentum, and Legendre polynomials', 'Free radial waves: $j_l(kr)$ and $n_l(kr)$', 'A plane wave as a sum of partial waves', 'Partial wave $l$ passes at impact parameter $l/k$', 'Partial-wave amplitudes, and slow particles'] },
        say: ['Here is the plan.', 'First, why angular momentum is the natural way to sort a scattering problem.', 'Then the free radial waves that live outside the target.', 'Next, a plane wave written as a sum of partial waves.', 'We find where each partial wave passes the target, which decides which ones scatter.', 'Finally we write f as a sum over partial waves, and see what happens for slow particles.'],
        hold: 1
      },
      {
        section: 'Why angular momentum',
        show: {
          type: 'cards', title: 'Why sort by angular momentum', cols: 3,
          cards: [
            { k: '01 · Central force', head: '$V$ depends on $r$ only', body: 'The target pulls toward, or pushes from, its center, like an atomic nucleus.', at: 0 },
            { k: '02 · Separation', head: 'Angular momentum is conserved', body: 'The equation separates (Lesson 4.1), with one radial equation for each $l$. Different $l$ never mix.', at: 1 },
            { k: '03 · Symmetry', head: 'Only $m = 0$', body: 'Turning the experiment about the beam axis changes nothing, so the angular shapes are Legendre polynomials $P_l(\\cos\\theta)$.', at: 2, accent: true }
          ]
        },
        say: ['Why sort by angular momentum? A typical target, like a nucleus, pulls toward its center: its potential depends only on the distance r.', 'Then angular momentum is conserved. Recall from Lesson 4.1 that the Schrödinger equation separates, with one radial equation for each l, and different values of l never mix.', 'The beam comes in along the z axis, and turning the experiment about that axis changes nothing. So only m equals zero appears, and the angular shapes are Legendre polynomials.']
      },
      {
        show: {
          type: 'canvas', title: 'Recall: Legendre polynomials',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(140, 205, 560, 350, [0, 180], [-1.15, 1.15]);
            g.grid(F, { yticks: [-1, 0, 1], xticks: [0, 45, 90, 135, 180], fmtX: v => v + '°' });
            g.text('θ', F.x + F.w + 18, F.y + F.h + 16, { font: 'mono', size: 20, color: c.fg2 });
            const Pl = [u => 1, u => u, u => 0.5 * (3 * u * u - 1), u => 0.5 * (5 * u * u * u - 3 * u)];
            const cols = [c.purple, c.teal, c.coral, c.sky];
            for (let l = 0; l < 4; l++) {
              g.fn(F, th => Pl[l](Math.cos(th * DEG)), { color: cols[l], width: 3, upto: ramp(s, 0, 0.3 + 0.6 * l, 0.9) });
              g.tex('lg' + l, 'P_' + l, F.x + 40 + 120 * l, F.y - 28, { size: 26, color: cols[l], alpha: ramp(s, 0, 0.3 + 0.6 * l, 0.4) });
            }
            const a0 = g.alpha(s, 0), a1 = g.alpha(s, 1), a2 = g.alpha(s, 2);
            g.tex('u', 'u = \\cos\\theta', 770, 215, { size: 30, anchor: 'w', color: c.fg2, alpha: a0 });
            g.tex('p01', 'P_0 = 1, \\qquad P_1 = u', 770, 270, { size: 30, anchor: 'w', alpha: a0 });
            g.tex('p2', 'P_2 = \\tfrac12\\,(3u^2 - 1)', 770, 322, { size: 30, anchor: 'w', alpha: a0 });
            g.tex('p3', 'P_3 = \\tfrac12\\,(5u^3 - 3u)', 770, 374, { size: 30, anchor: 'w', alpha: a0 });
            g.tex('o1', '\\int_{-1}^{1} P_l\\,P_{l\'}\\,\\dd u = \\frac{2}{2l+1}\\,\\delta_{ll\'}', 770, 455, { size: 30, anchor: 'w', alpha: a1 });
            g.md('kd', '$\\delta_{ll\'}$ is $1$ when $l = l\'$ and $0$ otherwise.', 770, 505, { size: 20, anchor: 'w', color: c.fg2, alpha: a1 });
            g.tex('o2', '\\int P_l\\,P_{l\'}\\,\\dd\\Omega = \\frac{4\\pi}{2l+1}\\,\\delta_{ll\'}', 770, 570, { size: 30, anchor: 'w', color: c.gold, alpha: a2 });
          }
        },
        say: ['Recall the Legendre polynomials from Lesson 4.3. In terms of u, the cosine of theta, the first few are one, u, and one half of three u squared minus one.', 'They are orthogonal: the integral of P l times P l prime, from minus one to one, is zero unless l equals l prime, when it is two over two l plus one.', 'Over directions, d omega is minus d u d phi, so the integral over all directions is four pi over two l plus one when they match, and zero otherwise.']
      },
      {
        section: 'Free radial waves',
        show: {
          type: 'eq', title: 'Outside the target: free radial waves', size: 'sm',
          lines: [
            { tex: 'u = rR: \\quad -\\frac{\\hbar^2}{2m}\\,u\'\' + \\Big[V(r) + \\frac{\\hbar^2\\,l(l+1)}{2mr^2}\\Big]u = Eu', note: 'the radial equation of Lesson 4.4', at: 1 },
            { tex: 'V = 0: \\quad u\'\' = \\Big[\\frac{l(l+1)}{r^2} - k^2\\Big]u, \\qquad k^2 = \\frac{2mE}{\\hbar^2}', note: 'multiply through by $-2m/\\hbar^2$', at: 2 },
            { tex: 'l = 0: \\quad u = \\sin kr \\text{ or } \\cos kr \\quad\\Longrightarrow\\quad j_0 = \\frac{\\sin kr}{kr}, \\quad n_0 = -\\frac{\\cos kr}{kr}', note: '$R = u/r$, divided by $k$ to make it dimensionless', at: 3 },
            { tex: 'kr \\gg l: \\quad j_l \\to \\frac{\\sin(kr - l\\pi/2)}{kr}, \\qquad n_l \\to -\\frac{\\cos(kr - l\\pi/2)}{kr}', note: 'for $l = 1$: ${j_1 \\to -\\tfrac{\\cos x}{x} = \\tfrac{\\sin(x - \\pi/2)}{x}}$', at: 5, box: true }
          ]
        },
        say: ['Outside the target the potential is zero. Let us find the radial waves that live there.', 'Recall from Lesson 4.4 that u, which is r times the radial function, obeys a one-dimensional equation with a centrifugal term, h-bar squared l times l plus one, over two m r squared.', 'Set V to zero and multiply by minus two m over h-bar squared. With k squared equal to two m E over h-bar squared, this is the second line.', 'For l equals zero, u double prime equals minus k squared u, solved by sine k r and cosine k r. Dividing by k r gives j zero and n zero.', 'For every l, the solutions are spherical Bessel functions: j l from Lesson 4.5, and n l, which blows up at the center.', 'Far out, where the centrifugal term fades, both become sine waves over k r, shifted by l pi over two.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Higher $l$ starts farther out',
          setup(g) {
            const X = Y(), n = 480, xs = [], js = [[], [], [], [], [], []], mx = [0, 0, 0, 0, 0, 0];
            for (let i = 0; i < n; i++) {
              const x = 16 * i / (n - 1), j = X.sphj(5, Math.max(x, 1e-6));
              xs.push(x);
              for (let l = 0; l < 6; l++) { js[l].push(j[l]); mx[l] = Math.max(mx[l], Math.abs(j[l])); }
            }
            g.state.xs = xs; g.state.js = js; g.state.mx = mx;
          },
          draw(g, s) {
            const c = g.c, ctx = g.ctx, st = g.state, x0 = 240, wpx = 900, X = kr => x0 + kr * wpx / 16;
            const t0 = Math.max(0, since(s, 0)), a2 = g.alpha(s, 2), a3 = g.alpha(s, 3);
            for (let l = 0; l < 6; l++) {
              const yc = 172 + 80 * l, al = g.clamp((t0 - 0.3 - 0.35 * l) / 0.5, 0, 1);
              if (al <= 0) continue;
              const tp = Math.sqrt(l * (l + 1));
              if (a2 > 0 && l > 0) g.rect(X(0), yc - 34, X(tp) - X(0), 68, { fill: c.potential, alpha: 0.55 * a2 });
              g.line(X(0), yc, X(16), yc, { color: c.axis, width: 1, alpha: al });
              ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = lcol(g, l); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.beginPath();
              st.xs.forEach((x, i) => { const y = yc - 30 * st.js[l][i] / st.mx[l]; i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); });
              ctx.stroke(); ctx.restore();
              g.tex('l' + l, 'l = ' + l, 180, yc, { size: 24, color: lcol(g, l), alpha: al });
              if (a3 > 0 && l > 0) g.dot(X(l), yc, { r: 6, color: c.gold, alpha: a3 });
            }
            const yb = 172 + 80 * 5 + 44;
            [0, 4, 8, 12, 16].forEach(v => g.text(String(v), X(v), yb, { font: 'mono', size: 16, color: c.fg3, align: 'center' }));
            g.text('kr', X(16) + 26, yb, { font: 'mono', size: 18, color: c.fg2 });
            g.md('cap', s.cue < 2 ? 'Each curve is $j_l(kr)$, scaled to the same height.' : s.cue < 3 ? 'Shaded: $kr < \\sqrt{l(l+1)}$, behind the centrifugal barrier.' : 'Gold dots: $kr = l$. Partial wave $l$ starts near $r = l/k$.', 640, 655, { size: 24, color: c.fg2 });
          }
        },
        say: ['Here are the radial waves j l of k r, for l from zero to five.', 'Apart from l equals zero, each is tiny near the center and only gets going beyond some distance. The larger l, the later it starts.', 'The centrifugal term is the reason. It walls off the region where it exceeds the energy: where k r is less than the square root of l times l plus one.', 'In words: a wave with angular momentum l stays beyond about l over k from the center. That decides which partial waves a target can scatter.'],
        hold: 1
      },
      {
        section: 'A plane wave, sorted',
        show: {
          type: 'eq', title: 'A plane wave as a sum of partial waves',
          lines: [
            { tex: 'e^{ikz} = e^{ikr\\cos\\theta} = \\sum_{l=0}^{\\infty} (2l+1)\\, i^l\\, j_l(kr)\\, P_l(\\cos\\theta)', note: 'the partial-wave expansion of a plane wave (stated)', at: 1, box: true },
            { tex: '(2l+1):\\ \\text{a weight}, \\quad i^l:\\ \\text{a phase}, \\quad j_l(kr):\\ \\text{a radial wave}, \\quad P_l(\\cos\\theta):\\ \\text{an angular shape}', at: 2, size: 28 },
            { tex: 'r = 0: \\quad j_0(0) = 1, \\;\\; j_{l \\ge 1}(0) = 0 \\;\\Longrightarrow\\; \\text{sum} = 1 = e^{0}', note: 'a first check', at: 3 }
          ]
        },
        say: ['Now the central fact of this lesson: a plane wave moving along z is a sum of partial waves.', 'Here it is. Proving it needs more about Legendre polynomials than this course develops, so we state it, read it, and check it.', 'Each term has a weight, two l plus one; a phase, i to the l; a free radial wave, j l of k r; and an angular shape, P l of cosine theta.', 'A first check: at the origin, j zero is one and every other j l is zero, so the sum is one, which is e to the zero.']
      },
      {
        show: {
          type: 'eq', title: 'Checking the $l = 0$ term',
          lines: [
            { tex: 'c_l(r) = \\frac{2l+1}{2}\\int_{-1}^{1} e^{ikru}\\,P_l(u)\\,\\dd u', note: 'multiply by $P_l$ and integrate: orthogonality leaves one term', at: 1 },
            { tex: 'c_0 = \\frac{1}{2}\\int_{-1}^{1} e^{ikru}\\,\\dd u = \\frac{1}{2}\\Big[\\frac{e^{ikru}}{ikr}\\Big]_{-1}^{1}', note: '$P_0 = 1$', at: 2 },
            { tex: '= \\frac{e^{ikr} - e^{-ikr}}{2ikr} = \\frac{2i\\sin kr}{2ikr} = \\frac{\\sin kr}{kr} = j_0(kr)', note: 'Euler: $e^{ix} - e^{-ix} = 2i\\sin x$', at: 3, box: true }
          ]
        },
        say: ['We can check the first term ourselves. Write u for the cosine of theta, so the plane wave is e to the i k r u.', 'To pick out the coefficient of P l, multiply both sides by P l and integrate over u. Orthogonality leaves only that term, times two over two l plus one.', 'For l equals zero, P zero is one, so we just integrate the exponential, between minus one and one.', 'That gives e to the i k r minus e to the minus i k r, over two i k r. By Euler’s formula, that is sine k r over k r: exactly j zero.', 'In words: the l equals zero part of a plane wave is the plane wave averaged over all directions. Worked example one checks l equals one.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Building the plane wave, one $l$ at a time',
          setup(g) { g.state.sums = rayleighSums(300, 132, 15, 14); },
          draw(g, s) {
            const c = g.c, st = g.state, rect = { x: 140, y: 150, w: 1000, h: 440 };
            let L = -1;
            if (s.cue === 1) L = 0;
            if (s.cue >= 2) L = Math.min(14, Math.floor(Math.max(0, s.T - s.cues[2] - 0.4) / 0.62));
            const buf = fieldBuffer(g, 'rb', 300, 132), n = 300 * 132;
            if (!st.pw) { st.pw = { re: new Float32Array(n), im: new Float32Array(n) }; for (let iy = 0; iy < 132; iy++) for (let ix = 0; ix < 300; ix++) { const z = -15 + 30 * (ix + 0.5) / 300, i = iy * 300 + ix; st.pw.re[i] = Math.cos(z); st.pw.im[i] = Math.sin(z); } }
            const part = L < 0 ? st.pw : st.sums[L];
            paintField(g, buf, [{ re: part.re, im: part.im, w: 1 }], 2.0 * s.T, 1, rect, null, 0.7);
            g.rect(rect.x, rect.y, rect.w, rect.h, { color: c.axis, width: 1 });
            const px = rect.w / 30, ox = rect.x + rect.w / 2, oy = rect.y + rect.h / 2;
            if (L >= 0) {
              const ctx = g.ctx;
              ctx.save(); ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
              g.circle(ox, oy, (L + 1) * px, { color: c.gold, width: 2, alpha: 0.9 });
              ctx.restore();
              g.dot(ox, oy, { r: 4, color: c.fg, ring: false });
              g.md('L', 'sum of the terms $l = 0$ to $' + L + '$', rect.x, rect.y - 20, { size: 22, color: c.gold, anchor: 'w' });
            } else g.md('L', 'the plane wave $e^{ikz}$', rect.x, rect.y - 20, { size: 22, color: c.fg2, anchor: 'w' });
            g.text('Re ψ: purple positive, teal negative', rect.x + rect.w, rect.y - 14, { font: 'mono', size: 15, color: c.fg3, align: 'right' });
            const cap = s.cue >= 3 ? 'Gold circle: $kr = l_{\\max} + 1$, with $l_{\\max}$ the last term kept. Inside it, the sum matches the plane wave.' : 'Each term: $(2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$';
            g.md('cap', cap, 640, 628, { size: 24, color: c.fg2, alpha: g.alpha(s, 1) });
          }
        },
        say: ['Here is the expansion as a picture: the plane wave, with its crests moving to the right.', 'Keep only the l equals zero term. It matches the plane wave only close to the center, and is wrong farther out.', 'Now add the terms one at a time. Each new l pushes the region of agreement, roughly the inside of the gold circle, out by about one over k.', 'So partial wave l is the part of the beam that passes the center at a distance of about l over k, just as the radial waves showed.']
      },
      {
        section: 'Which partial waves scatter',
        show: {
          type: 'eq', title: 'Where partial wave $l$ passes',
          lines: [
            { tex: 'L = p\\,b = \\hbar k\\,b', note: 'the angular momentum of a particle aimed at impact parameter $b$', at: 1 },
            { tex: '\\hbar\\sqrt{l(l+1)} \\approx \\hbar\\,l \\quad\\Longrightarrow\\quad b_l \\approx \\frac{l}{k}', note: 'the size of angular momentum (Lesson 4.10)', at: 2 },
            { tex: 'b_l < a \\quad\\Longleftrightarrow\\quad l \\lesssim ka', note: 'a target of range $a$ scatters only these', at: 3, box: true }
          ]
        },
        say: ['Classical mechanics tells the same story.', 'A particle with momentum p, aimed at impact parameter b, has angular momentum p times b, which is h-bar k b.', 'Quantum angular momentum has size h-bar times the square root of l times l plus one, close to h-bar l. Set the two equal: partial wave l passes the center at about l over k.', 'A target of range a can only affect partial waves that come within a of its center. So only l up to about k a scatter, and higher partial waves pass by untouched.'],
        hold: 1,
        ask: { q: 'Neutrons with $k = 0.20\\ \\text{fm}^{-1}$ meet a nucleus of radius $a = 6$ fm. Roughly which partial waves scatter?', choices: ['Only $l = 0$', '$l = 0$ and $l = 1$', 'Every $l$ up to about 6', 'Every $l$ up to about 30'], answer: 1, explain: 'Here $ka = 1.2$, so partial waves with $l \\lesssim 1.2$ reach the nucleus: $l = 0$ and $l = 1$. The $l = 2$ wave passes at about $2/k = 10$ fm, well outside it.' }
      },
      {
        show: {
          type: 'canvas', title: 'The beam head on: one ring per partial wave',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, cx = 390, cy = 410, ap = 64, Rmax = 225;
            const ka = s.cue < 2 ? 3.2 : 3.2 - 2.7 * ramp(s, 2, 0.3, 6.0), step = ap / ka;
            for (let l = 8; l >= 0; l--) {
              const r0 = l * step, r1 = (l + 1) * step;
              if (r0 > Rmax) continue;
              const col = lcol(g, l);
              ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Math.min(r1, Rmax), 0, TAU); ctx.arc(cx, cy, r0, 0, TAU, true); ctx.closePath();
              ctx.fillStyle = col; ctx.globalAlpha = 0.16; ctx.fill(); ctx.restore();
              ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, ap, 0, TAU); ctx.clip();
              ctx.beginPath(); ctx.arc(cx, cy, r1, 0, TAU); ctx.arc(cx, cy, r0, 0, TAU, true); ctx.closePath();
              ctx.fillStyle = col; ctx.globalAlpha = 0.75; ctx.fill(); ctx.restore();
              if (r1 <= Rmax) g.circle(cx, cy, r1, { color: col, width: 1.5, alpha: 0.9 });
              const lr = l === 0 ? 0 : r0 + 0.5 * (Math.min(r1, Rmax) - r0);   // l = 0 is a disk: label its center
              if (l <= 6 && (r1 - r0) > 13 && lr < Rmax - 6) g.text(String(l), cx + lr * 0.7071, cy - lr * 0.7071, { font: 'mono', size: 16, color: c.fg, align: 'center' });
            }
            g.circle(cx, cy, ap, { color: c.fg, width: 2.5 });
            g.text('the beam, seen head on', cx, 168, { font: 'heading', size: 20, color: c.fg2, align: 'center' });
            g.text('white circle: the target, radius a', cx, cy + Rmax + 30, { font: 'mono', size: 16, color: c.fg2, align: 'center' });
            g.md('r0', 'Ring $l$ runs from $\\dfrac{l}{k}$ to $\\dfrac{l+1}{k}$.', 720, 230, { size: 26, anchor: 'w', alpha: g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            g.tex('r1', '\\text{area} = \\frac{\\pi\\big[(l+1)^2 - l^2\\big]}{k^2} = \\frac{\\pi\\,(2l+1)}{k^2}', 720, 320, { size: 30, anchor: 'w', alpha: a1 });
            g.md('r2', 'the same weight $2l + 1$ as in the expansion', 720, 380, { size: 22, anchor: 'w', color: c.fg2, alpha: a1 });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              const L = Math.ceil(ka - 1e-9) - 1;
              g.text('ka = ' + ka.toFixed(2), 720, 470, { font: 'mono', size: 26, color: c.gold, alpha: a2 });
              g.md('r3', 'rings that meet the target: ' + (L <= 0 ? '$l = 0$ only' : '$l = 0$ to $' + L + '$'), 720, 520, { size: 24, anchor: 'w', color: c.fg, alpha: a2 });
            }
          }
        },
        say: ['Look at the beam head on, and divide it into rings: partial wave l passes between l over k and l plus one over k from the center.', 'Ring l has area pi times, l plus one squared minus l squared, over k squared. That is pi times two l plus one, over k squared: the same weight, two l plus one, that appears in the expansion.', 'Now lower the energy, so k shrinks. The rings grow, until only the central disk, l equals zero, still overlaps the target.']
      },
      {
        section: 'Partial-wave amplitudes',
        show: {
          type: 'eq', title: 'Partial-wave amplitudes and the total cross section', size: 'sm',
          lines: [
            { tex: 'f(\\theta) = \\sum_{l=0}^{\\infty} (2l+1)\\,a_l\\,P_l(\\cos\\theta)', note: 'one complex amplitude $a_l$ per partial wave, with units of length', at: 1, box: true },
            { tex: '\\sigma = \\int |f|^2\\,\\dd\\Omega = \\sum_l\\sum_{l\'}(2l+1)(2l\'+1)\\,a_l^*\\,a_{l\'}\\int P_l\\,P_{l\'}\\,\\dd\\Omega', note: 'square the sum, then integrate term by term', at: 2 },
            { tex: '= \\sum_l (2l+1)^2\\,|a_l|^2\\cdot\\frac{4\\pi}{2l+1}', note: 'orthogonality keeps only $l\' = l$', at: 3 },
            { tex: '\\sigma = 4\\pi\\sum_{l=0}^{\\infty}(2l+1)\\,|a_l|^2', at: 4, box: true }
          ]
        },
        say: ['A central target treats each partial wave separately, so the amplitude f is also a sum over l.', 'Write each term as two l plus one, times a complex number a l, times P l. The partial-wave amplitude a l, with units of length, holds everything the target does to partial wave l.', 'For sigma, integrate the squared size of f over directions. Squaring the sum gives a double sum, with two Legendre polynomials in each term.', 'Orthogonality kills every term with l prime different from l, and leaves four pi over two l plus one.', 'So sigma is four pi times the sum of two l plus one, times the squared size of a l. In words: partial waves interfere in the angular pattern, but not in the total.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'Slow particles scatter equally in every direction',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, cx = 400, cy = 410, Rp = 175;
            const a0 = 1, a1 = s.cue < 2 ? 0 : 0.11 * ramp(s, 2, 0.4, 3.2);
            const val = th => Math.pow(a0 + 3 * a1 * Math.cos(th), 2);
            const sc = Rp / 1.75;
            g.circle(cx, cy, sc, { color: c.grid, width: 1 });
            g.circle(cx, cy, sc * 1.5, { color: c.grid, width: 1 });
            g.line(cx - Rp - 30, cy, cx + Rp + 30, cy, { color: c.axis, width: 1.2 });
            g.arrow(cx - Rp - 150, cy, cx - Rp - 50, cy, { color: c.fg2, width: 2.5, head: 12 });
            g.text('beam', cx - Rp - 150, cy - 18, { font: 'mono', size: 16, color: c.fg3 });
            g.text('forward', cx + Rp + 22, cy + 24, { font: 'mono', size: 15, color: c.fg3 });
            g.text('back', cx - Rp - 26, cy + 24, { font: 'mono', size: 15, color: c.fg3 });
            const pts = [];
            for (let i = 0; i <= 180; i++) { const th = PI * i / 180, r = sc * val(th); pts.push([cx + r * Math.cos(th), cy - r * Math.sin(th)]); }
            for (let i = 180; i >= 0; i--) { const th = PI * i / 180, r = sc * val(th); pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]); }
            g.poly(pts, { fill: c.purple, close: true, alpha: 0.2 * g.alpha(s, 0) });
            g.poly(pts, { color: c.purple, width: 3, close: true, alpha: g.alpha(s, 0) });
            g.text('polar plot of dσ/dΩ', cx, 168, { font: 'heading', size: 20, color: c.fg2, align: 'center' });
            g.tex('f0', '\\text{only } l = 0: \\quad f = a_0', 740, 230, { size: 30, anchor: 'w', alpha: g.alpha(s, 0) });
            g.tex('f1', '\\frac{\\dd\\sigma}{\\dd\\Omega} = |a_0|^2, \\qquad \\sigma = 4\\pi|a_0|^2', 740, 310, { size: 30, anchor: 'w', color: c.gold, alpha: g.alpha(s, 1) });
            g.tex('f2', 'l = 0, 1: \\quad f = a_0 + 3a_1\\cos\\theta', 740, 410, { size: 30, anchor: 'w', alpha: g.alpha(s, 2) });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const fw = val(0), bw = val(PI);
              g.text('forward ÷ backward = ' + (fw / bw).toFixed(2), 740, 490, { font: 'mono', size: 24, color: c.fg, alpha: a3 });
              g.md('f3', 'with $a_1 = ' + a1.toFixed(2) + '\\,a_0$, which adds only ' + Math.round(100 * 3 * a1 * a1) + '% to $\\sigma$', 740, 540, { size: 22, anchor: 'w', color: c.fg2, alpha: a3 });
            }
          }
        },
        say: ['At low energy, k a is much less than one, and only l equals zero reaches the target. Then f is just a zero, the same at every angle.', 'So slow particles scatter equally in every direction, whatever the target’s shape, and sigma is four pi times the size of a zero, squared.', 'As the energy rises, l equals one joins in. P one is cosine theta, positive forward and negative backward, so it adds to a zero on one side and subtracts on the other.', 'Here the pattern tilts forward. That interference reveals a weak partial wave long before it adds much to sigma.'],
        hold: 1,
        ask: { q: 'Only $l = 0$ and $l = 1$ scatter, with $a_0 = 2.0$ fm and $a_1 = 0.10$ fm, both real. What is $\\dd\\sigma/\\dd\\Omega$ at $\\theta = 90^\\circ$?', choices: ['$4.0\\ \\text{fm}^2$', '$5.3\\ \\text{fm}^2$', '$2.9\\ \\text{fm}^2$', '$0$'], answer: 0, explain: 'At $90^\\circ$, $\\cos\\theta = 0$, so $P_1$ vanishes and $f = a_0 = 2.0$ fm: $\\dd\\sigma/\\dd\\Omega = 4.0\\ \\text{fm}^2$. The values $5.3$ and $2.9$ are the forward $(2.0 + 0.3)^2$ and backward $(2.0 - 0.3)^2$ values.' }
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A central force conserves angular momentum, so each $l$ scatters on its own; a beam along $z$ needs only $P_l(\\cos\\theta)$.',
            'Outside the target the radial waves are $j_l(kr)$ and $n_l(kr)$, and $e^{ikz} = \\sum_l (2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$.',
            'Partial wave $l$ passes the center at about $l/k$, so a target of range $a$ scatters only $l \\lesssim ka$.',
            '$f = \\sum_l (2l+1)\\,a_lP_l$ and $\\sigma = 4\\pi\\sum_l (2l+1)|a_l|^2$. Slow particles scatter only in $l = 0$, equally in every direction.'
          ]
        },
        say: ['To recap.', 'A central force conserves angular momentum, so each l scatters on its own, and a beam along z needs only Legendre polynomials.', 'Outside the target the radial waves are spherical Bessel functions, and a plane wave is a sum of them, one for each l.', 'Partial wave l passes the center at about l over k, so a target of range a scatters only l up to about k a.', 'The amplitude is a sum of partial-wave amplitudes, and sigma a sum of their squares; slow particles scatter only in l equals zero. Next, each a l comes down to one angle: the phase shift.']
      }
    ],
    explore: [
      {
        sim: 'partialWaves', title: 'Which partial waves scatter',
        config: { kind: 'hard', ka: 0.3, kaMax: 10 },
        intro: 'The target is a hard sphere of radius $a$, and lengths are in units of $a$, so the energy enters only through $ka$. Focus on the right-hand panels: the angular distribution $|f(\\theta)|^2$ as a polar plot (beam from the left), and the share of $\\sigma$ carried by each $l$. The left-hand panels show phase shifts and the cross section against $ka$; phase shifts are the subject of Lesson 7.3.',
        tasks: [
          'At $ka = 0.3$, predict the shape of the polar plot and the share of $\\sigma$ from $l = 0$ before you look. Then read the **share from l = 0** readout.',
          'Raise $ka$ slowly from 0.5 to 3, watching the share bars. Using the rule $l \\lesssim ka$, predict roughly where $l = 1$, and then $l = 2$, start to matter. Then check.',
          'At $ka = 5$, predict the readout **99% of σ from** before you look. Then try $ka = 8$. How well does $l \\approx ka$ do?',
          'Compare the polar plots at $ka = 0.3$ and at $ka = 3$. Which way does the pattern lean once several partial waves interfere?'
        ]
      },
      {
        sim: 'q7Rayleigh', title: 'A plane wave from partial waves',
        config: { L: 0, view: 'sum' },
        intro: 'This rebuilds $e^{ikz}$ from the expansion $\\sum_l (2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$, keeping the terms up to $l_{\\max}$. The picture is a slice through the beam axis in the coordinates $kz$ and $kx$, so it looks the same at every energy. The readout **10% match to kr** is the largest distance inside which the partial sum differs from the plane wave by less than a tenth of its size, and **area of the rings** is the beam area $\\pi(l_{\\max} + 1)^2/k^2$ of the partial waves kept.',
        tasks: [
          'At $l_{\\max} = 0$ the sum is $j_0(kr) = \\sin(kr)/kr$. Before you look closely, predict its shape: does it travel like a plane wave, or does it look the same in every direction? Then switch between **Partial sum** and **Plane wave** to compare.',
          'Raise $l_{\\max}$ one step at a time from 2 to 10, watching **10% match to kr**. By about how much does the radius grow for each added partial wave? Compare with the idea that partial wave $l$ first reaches in to $kr \\approx l$.',
          'Choose **Difference** at $l_{\\max} = 6$. Where is the partial sum wrong, and where is it right? Relate the bright region to the partial waves that are missing.',
          'Set $l_{\\max} = 12$. A target with $ka = 12$ scatters partial waves up to about $12$. Compare the **area of the rings** with the target’s cross-sectional area $\\pi a^2 = 144\\pi/k^2$.'
        ]
      }
    ],
    examples: [
      {
        title: 'The $l = 1$ term of a plane wave',
        prompt: 'Find the coefficient of $P_1(\\cos\\theta)$ in $e^{ikr\\cos\\theta}$, and check that it equals $3i\\,j_1(kr)$, where $j_1(x) = \\dfrac{\\sin x}{x^2} - \\dfrac{\\cos x}{x}$.',
        steps: [
          '**The formula.** With $x = kr$ and $u = \\cos\\theta$, the coefficient is $c_1 = \\dfrac{3}{2}\\displaystyle\\int_{-1}^{1} u\\,e^{ixu}\\,\\dd u$, because $P_1(u) = u$ and $2l + 1 = 3$.',
          '**Integrate by parts.** Differentiate $u$ and integrate $e^{ixu}$: $\\displaystyle\\int_{-1}^{1} u\\,e^{ixu}\\,\\dd u = \\Big[u\\,\\frac{e^{ixu}}{ix}\\Big]_{-1}^{1} - \\int_{-1}^{1}\\frac{e^{ixu}}{ix}\\,\\dd u$.',
          '**The boundary term.** $\\dfrac{e^{ix} - (-1)\\,e^{-ix}}{ix} = \\dfrac{e^{ix} + e^{-ix}}{ix} = \\dfrac{2\\cos x}{ix} = -\\dfrac{2i\\cos x}{x}$, using $1/i = -i$.',
          '**The remaining integral.** $\\displaystyle\\int_{-1}^{1}\\frac{e^{ixu}}{ix}\\,\\dd u = \\frac{e^{ix} - e^{-ix}}{(ix)^2} = -\\frac{2i\\sin x}{x^2}$, so subtracting it adds $+\\dfrac{2i\\sin x}{x^2}$.',
          '**Combine.** $\\displaystyle\\int_{-1}^{1} u\\,e^{ixu}\\,\\dd u = 2i\\Big(\\frac{\\sin x}{x^2} - \\frac{\\cos x}{x}\\Big) = 2i\\,j_1(x)$.',
          '**Multiply by $\\tfrac32$.** $c_1 = 3i\\,j_1(kr)$, which is $(2l + 1)\\,i^l j_l(kr)$ at $l = 1$, as the expansion says.',
          '**A check near the center.** For small $x$, $\\sin x \\approx x - x^3/6$ and $\\cos x \\approx 1 - x^2/2$, so $j_1(x) \\approx \\dfrac{1}{x} - \\dfrac{x}{6} - \\dfrac{1}{x} + \\dfrac{x}{2} = \\dfrac{x}{3}$. Directly, $e^{ixu} \\approx 1 + ixu$ gives $c_1 \\approx \\tfrac32\\cdot ix\\cdot\\tfrac23 = ix$, which matches $3i\\cdot\\tfrac{x}{3}$.'
        ],
        takeaway: 'Orthogonality turns each coefficient of the expansion into one integral over $u = \\cos\\theta$, and integration by parts handles the powers of $u$.'
      },
      {
        title: 'Electrons meeting an atom',
        prompt: 'Treat an atom as a target of radius $a \\approx 1.0$ Å. Estimate which partial waves scatter for electrons of kinetic energy $1.0$ eV, $100$ eV, and $10$ keV, and the beam area covered by the rings that reach the atom. Use $\\hbar c = 1973$ eV·Å and $m_ec^2 = 511.0$ keV, and ignore the small relativistic correction at $10$ keV.',
        steps: [
          '**Wave number.** $E = \\hbar^2k^2/2m_e$ gives $k = \\sqrt{2m_eE}/\\hbar = \\sqrt{2m_ec^2E}/\\hbar c$.',
          '**At 1.0 eV.** $k = \\sqrt{2(511\\,000)(1.0)}/1973 = 1011/1973 = 0.512\\ \\text{Å}^{-1}$, so $ka \\approx 0.5$: essentially only $l = 0$ reaches the atom.',
          '**At 100 eV.** $k$ grows like $\\sqrt{E}$, so it is ten times larger, $5.12\\ \\text{Å}^{-1}$, and $ka \\approx 5$: partial waves up to about $l = 5$.',
          '**At 10 keV.** Ten times larger again: $k = 51.2\\ \\text{Å}^{-1}$ and $ka \\approx 51$, so about fifty partial waves scatter.',
          '**The rings.** Rings $l = 0$ to $L$ fill a disk of radius $(L + 1)/k$, with area $\\displaystyle\\sum_{l=0}^{L}\\frac{\\pi(2l+1)}{k^2} = \\frac{\\pi(L+1)^2}{k^2}$. With $L + 1 \\approx ka$, that is about $\\pi a^2$: the partial waves that scatter are the ones that hit the atom.',
          '**What it means.** At 1 eV a single number, $a_0$, describes the scattering. At 10 keV about fifty amplitudes are needed, and the Born approximation of Lesson 7.4 is a far easier route.'
        ],
        takeaway: 'Estimate $ka$ first. Below one, only the s-wave matters; far above one, partial waves become impractical, and fast particles call for the Born approximation.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Ring area', prompt: 'For $k = 0.50\\ \\text{fm}^{-1}$, what is the area of the ring of the beam that belongs to the partial wave $l = 3$, in fm²?', answer: 87.96, units: 'fm²', hints: ['Ring $l$ runs from $l/k$ to $(l+1)/k$, so its area is $\\pi(2l+1)/k^2$.'], solution: 'The area is $\\pi(2l + 1)/k^2 = 7\\pi/(0.50)^2 = 28\\pi = 88.0\\ \\text{fm}^2$: the ring from $6$ fm to $8$ fm, since $\\pi(8^2 - 6^2) = 28\\pi$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Impact parameter', prompt: 'Using $\\hbar\\sqrt{l(l+1)} = \\hbar k b$, find the impact parameter of the partial wave $l = 2$ when $k = 0.40\\ \\text{fm}^{-1}$, in fm.', answer: 6.124, units: 'fm', hints: ['Solve for $b$: $b = \\sqrt{l(l+1)}/k$.'], solution: '$b = \\sqrt{2 \\cdot 3}/0.40 = \\sqrt6/0.40 = 6.12$ fm. The rough rule $b \\approx l/k$ gives $5.0$ fm; either way, this partial wave misses a nucleus of radius $4$ fm.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'Why only j', prompt: 'Why does $n_l(kr)$ not appear in the partial-wave expansion of a plane wave?', choices: ['It blows up at $r = 0$, but a plane wave is finite there', 'It does not solve the free radial equation', 'It has the wrong angular dependence', 'It belongs to a different energy'], answer: 0, why: ['Right. $n_0 = -\\cos(kr)/kr$ grows without limit at the origin, and every $n_l$ does too, while $e^{ikz}$ equals $1$ there.', 'Both $j_l$ and $n_l$ solve it; that is why both appear outside a target.', 'The angular dependence is carried by $P_l(\\cos\\theta)$, not by the radial functions.', 'Both $j_l(kr)$ and $n_l(kr)$ belong to the same $k$, and so to the same energy.'], hints: ['Look at $n_0 = -\\cos(kr)/kr$ near $r = 0$.'], solution: 'Near the origin $n_l(kr)$ grows without limit (for example $n_0 = -\\cos(kr)/kr \\to -\\infty$), but the plane wave is finite everywhere, so only the finite solutions $j_l$ can appear. Outside a target, where $r = 0$ is excluded, $n_l$ is allowed, and it is how the target leaves its mark.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'A Legendre value', prompt: 'Evaluate $P_2(\\cos\\theta)$ at $\\theta = 60^\\circ$.', answer: -0.125, tolAbs: 1e-4, hints: ['$P_2(u) = \\tfrac12(3u^2 - 1)$ with $u = \\cos 60^\\circ = \\tfrac12$.'], solution: '$P_2 = \\tfrac12\\big(3\\cdot\\tfrac14 - 1\\big) = \\tfrac12\\cdot\\big(-\\tfrac14\\big) = -0.125$. A $d$-wave amplitude enters the scattering at $60^\\circ$ with its sign reversed.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Cross section from amplitudes', prompt: 'Only two partial waves scatter, with $a_0 = 1.5$ fm and $a_1 = (0.3 + 0.2i)$ fm. Find the total cross section, in fm².', answer: 33.18, units: 'fm²', hints: ['$\\sigma = 4\\pi\\sum_l (2l+1)|a_l|^2$.', '$|a_1|^2 = 0.3^2 + 0.2^2 = 0.13\\ \\text{fm}^2$.'], solution: '$\\sigma = 4\\pi\\big(|a_0|^2 + 3|a_1|^2\\big) = 4\\pi(2.25 + 0.39)\\ \\text{fm}^2 = 4\\pi(2.64) = 33.2\\ \\text{fm}^2$. The phases of the amplitudes do not matter for $\\sigma$, because partial waves do not interfere in the total.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Forward and backward', prompt: 'Only $l = 0$ and $l = 1$ scatter, with real amplitudes $a_0 = 2.0$ fm and $a_1 = 0.20$ fm. Find the ratio of $\\dd\\sigma/\\dd\\Omega$ at $0^\\circ$ to that at $180^\\circ$.', answer: 3.449, hints: ['$f = a_0 + 3a_1\\cos\\theta$.', 'Forward $\\cos\\theta = 1$; backward $\\cos\\theta = -1$.'], solution: 'Forward, $f = 2.0 + 0.6 = 2.6$ fm; backward, $f = 2.0 - 0.6 = 1.4$ fm. The ratio is $(2.6/1.4)^2 = 3.45$. Yet the $l = 1$ wave adds only $4\\pi\\cdot 3(0.04) = 1.5\\ \\text{fm}^2$ to $\\sigma = 4\\pi(4.0 + 0.12) = 51.8\\ \\text{fm}^2$, about 3 percent.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'When a d-wave arrives', prompt: 'Neutrons meet a nucleus of radius $R = 4.0$ fm. Using the classical condition $\\hbar\\sqrt{l(l+1)} = \\hbar kR$, at what neutron kinetic energy does the partial wave $l = 2$ first reach the surface? Answer in MeV, using $\\hbar c = 197.3$ MeV·fm and $m_nc^2 = 939.6$ MeV.', answer: 7.77, units: 'MeV', hints: ['$k = \\sqrt{6}/R$ for $l = 2$.', '$E = \\dfrac{(\\hbar c\\,k)^2}{2m_nc^2}$.'], solution: '$k = \\sqrt6/4.0 = 0.612\\ \\text{fm}^{-1}$, so $E = \\dfrac{(197.3 \\times 0.612)^2}{2(939.6)} = \\dfrac{(120.8)^2}{1879.2} = 7.77$ MeV. Equivalently, $E = \\hbar^2\\,l(l+1)/2m_nR^2$: the height of the centrifugal barrier at the surface.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Phase matters', prompt: 'Only $l = 0$ and $l = 1$ scatter, with $a_0 = 1.0$ fm and $a_1 = 0.050\\,e^{i\\pi/3}$ fm. Find the ratio of $\\dd\\sigma/\\dd\\Omega$ at $0^\\circ$ to that at $180^\\circ$.', answer: 1.344, hints: ['$|a_0 + 3a_1\\cos\\theta|^2 = |a_0|^2 + 6\\,\\operatorname{Re}(a_0^*a_1)\\cos\\theta + 9|a_1|^2\\cos^2\\theta$.', '$\\operatorname{Re}(a_0^*a_1) = 0.050\\cos(\\pi/3) = 0.025\\ \\text{fm}^2$.'], solution: 'Expand $|a_0 + 3a_1\\cos\\theta|^2 = |a_0|^2 + 6\\operatorname{Re}(a_0^*a_1)\\cos\\theta + 9|a_1|^2\\cos^2\\theta$, as for any two complex numbers (Lesson M1.4). Here $|a_0|^2 = 1$, $6\\operatorname{Re}(a_0^*a_1) = 6(0.025) = 0.15$, and $9|a_1|^2 = 0.0225$, all in fm². Forward: $1 + 0.15 + 0.0225 = 1.1725$. Backward: $1 - 0.15 + 0.0225 = 0.8725$. The ratio is $1.344$. Only the part of $a_1$ in step with $a_0$ tilts the pattern: with $a_1 = 0.050\\,e^{i\\pi/2}$ the ratio would be exactly $1$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'The l = 2 term near the center', prompt: 'Use the Taylor series $e^{ixu} = 1 + ixu - \\tfrac12x^2u^2 + \\cdots$ to show that the coefficient of $P_2(u)$ in $e^{ixu}$ starts as $-x^2/3$ for small $x = kr$. Check that this agrees with $5\\,i^2 j_2(x)$, given $j_2(x) \\approx x^2/15$ for small $x$, and explain in words why the $l = 2$ term is small near the center.', hints: ['The coefficient is $c_2 = \\tfrac52\\int_{-1}^{1} e^{ixu}P_2(u)\\,\\dd u$ with $P_2 = \\tfrac12(3u^2 - 1)$.', 'The integrals of $P_2$ and of $uP_2$ vanish (the first by orthogonality to $P_0$, the second because the integrand is odd). You need $\\int_{-1}^1 u^2P_2\\,\\dd u = \\tfrac{4}{15}$.'], solution: 'The coefficient is $c_2 = \\tfrac52\\int_{-1}^{1} e^{ixu}P_2(u)\\,\\dd u$. Insert the Taylor series. The constant term gives $\\int P_2\\,\\dd u = 0$, since $P_2$ is orthogonal to $P_0 = 1$. The term $ixu$ gives $\\int uP_2\\,\\dd u = 0$, because $uP_2$ is odd. The next term gives $-\\tfrac12x^2\\int u^2P_2\\,\\dd u = -\\tfrac12x^2\\cdot\\tfrac12\\int(3u^4 - u^2)\\,\\dd u = -\\tfrac12x^2\\cdot\\tfrac12\\big(\\tfrac65 - \\tfrac23\\big) = -\\tfrac12x^2\\cdot\\tfrac{4}{15}$. So $c_2 \\approx \\tfrac52\\cdot\\big(-\\tfrac{2}{15}x^2\\big) = -\\tfrac{x^2}{3}$. The expansion predicts $5\\,i^2 j_2(x) = -5j_2(x) \\approx -5\\cdot\\tfrac{x^2}{15} = -\\tfrac{x^2}{3}$, in agreement.\n\nIn words: near the center the plane wave barely varies, and a $d$-wave shape needs variation of second order in $u$, so it first appears at order $x^2$. In general the $l$ term starts at order $x^l$: higher partial waves are pushed out of the center, just as the centrifugal barrier says.' }
    ],
    keyIdeas: [
      'For a central potential, angular momentum is conserved and each $l$ scatters on its own. A beam along $z$ is symmetric about its axis, so only $m = 0$ appears and the angular shapes are $P_l(\\cos\\theta)$.',
      'Outside the target the radial waves are the spherical Bessel functions $j_l(kr)$ (finite at the origin) and $n_l(kr)$ (infinite there). Far away both are sine waves over $kr$, shifted by $l\\pi/2$.',
      'A plane wave is a sum of partial waves: $e^{ikz} = \\sum_l (2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$. Its $l = 0$ part is the plane wave averaged over directions, $\\sin(kr)/kr$.',
      'Partial wave $l$ passes the center at about $b = l/k$, through a ring of area $\\pi(2l+1)/k^2$. A target of range $a$ scatters only $l \\lesssim ka$, so slow particles scatter in $l = 0$ only, equally in every direction.',
      'With $f = \\sum_l (2l+1)\\,a_l P_l(\\cos\\theta)$, orthogonality gives $\\sigma = 4\\pi\\sum_l (2l+1)|a_l|^2$: partial waves interfere in the angular pattern but not in the total.'
    ],
    equations: [
      { label: 'Legendre orthogonality', tex: '\\int P_l(\\cos\\theta)\\,P_{l\'}(\\cos\\theta)\\,\\dd\\Omega = \\frac{4\\pi}{2l+1}\\,\\delta_{ll\'}' },
      { label: 'Free radial waves, far away', tex: 'j_l(kr) \\to \\frac{\\sin(kr - l\\pi/2)}{kr}, \\qquad n_l(kr) \\to -\\frac{\\cos(kr - l\\pi/2)}{kr}' },
      { label: 'Plane wave', tex: 'e^{ikz} = \\sum_{l=0}^{\\infty}(2l+1)\\,i^l\\,j_l(kr)\\,P_l(\\cos\\theta)' },
      { label: 'Which waves scatter', tex: 'b_l \\approx \\frac{l}{k}, \\qquad l \\lesssim ka' },
      { label: 'Partial-wave amplitudes', tex: 'f(\\theta) = \\sum_l (2l+1)\\,a_l\\,P_l(\\cos\\theta), \\qquad \\sigma = 4\\pi\\sum_l (2l+1)\\,|a_l|^2' }
    ],
    terms: [
      { term: 'Partial wave', def: 'The part of a scattering state with definite orbital angular momentum $l$. For a beam along $z$ its angular shape is $P_l(\\cos\\theta)$.' },
      { term: 'Spherical Bessel functions', def: 'The free radial solutions $j_l(kr)$, finite at the origin, and $n_l(kr)$, infinite there; $j_0 = \\sin(kr)/kr$ and $n_0 = -\\cos(kr)/kr$.' },
      { term: 'Partial-wave expansion', def: 'The identity $e^{ikz} = \\sum_l (2l+1)\\,i^l j_l(kr)\\,P_l(\\cos\\theta)$, which sorts a plane wave by angular momentum.' },
      { term: 'Partial-wave amplitude', def: 'The complex number $a_l$, with units of length, that describes everything the target does to partial wave $l$: $f = \\sum_l (2l+1)\\,a_l P_l$.' },
      { term: 's-wave', def: 'The partial wave $l = 0$. Its angular shape is a constant, so s-wave scattering is the same in every direction. (The letters s, p, d, f for $l = 0, 1, 2, 3$ come from atomic spectroscopy.)' }
    ],
    further: [
      'The partial-wave expansion of a plane wave, sometimes named after Rayleigh, is proved in texts on mathematical methods from the generating properties of Legendre polynomials.',
      'Lesson 7.3 expresses each $a_l$ through a single real angle, the phase shift, and uses it to compute cross sections.'
    ]
  });

  // =====================================================================================
  // 7.3  Phase shifts and resonances
  // =====================================================================================
  // radial wave u = r R for an attractive square well of radius 1 and strength z0, at energy ka, partial wave l,
  // scaled by k so that far away it oscillates with amplitude 1
  function wellWave(ka, z0, l, r) {
    const X = Y(), d = X.shiftsWell(ka, z0, l)[l], K = Math.sqrt(ka * ka + z0 * z0);
    const out1 = Math.cos(d) * X.sphj(l, ka)[l] - Math.sin(d) * X.sphn(l, ka)[l];
    if (r < 1) return ka * r * out1 * X.sphj(l, K * r)[l] / X.sphj(l, K)[l];
    return ka * r * (Math.cos(d) * X.sphj(l, ka * r)[l] - Math.sin(d) * X.sphn(l, ka * r)[l]);
  }

  QM.lesson({
    id: 'q7l3',
    title: 'Phase shifts and resonances',
    hook: 'Each partial wave scatters through a single angle, the phase shift, and a phase shift racing through 90° signals a nearly bound state.',
    objectives: [
      'Explain why a target that absorbs nothing can only shift the phase of each partial wave, and define the phase shift $\\delta_l$.',
      'Derive $a_l = e^{i\\delta_l}\\sin\\delta_l/k$ and $\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l$, and use the ceiling $\\sigma_l \\le 4\\pi(2l+1)/k^2$.',
      'Find the hard-sphere phase shifts from $\\tan\\delta_l = j_l(ka)/n_l(ka)$, and show that $\\sigma \\to 4\\pi a^2$ for slow particles.',
      'Recognize a resonance, and use the Breit–Wigner shape to relate its width to the lifetime of the trapped state.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 7 · Lesson 7.3', title: 'Phase shifts and resonances', sub: 'Everything a target does to a partial wave, in one angle' },
        say: ['In the last lesson, the scattering amplitude became a sum of partial-wave amplitudes, a l, one for each angular momentum.', 'This lesson shows that each a l is fixed by a single angle, the phase shift. With it we find the cross section of a hard sphere, and meet resonances.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['A partial wave can only be shifted: the phase shift $\\delta_l$', 'From $\\delta_l$ to the amplitude $a_l$, step by step', '$\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l$, and a ceiling', 'The hard sphere: $4\\pi a^2$ at low energy', 'Resonances: a phase shift through $90^\\circ$'] },
        say: ['Here is the plan.', 'First, why the only thing a target can do to a partial wave is shift it.', 'Then we turn that shift into the amplitude a l.', 'That gives the total cross section in terms of phase shifts, and a ceiling for each partial wave.', 'We apply it to a hard sphere, and find a surprise at low energy.', 'Finally, resonances: a phase shift rising through ninety degrees.'],
        hold: 1
      },
      {
        section: 'Only a shift',
        show: {
          type: 'canvas', title: 'Everything that comes in must go back out',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, x0 = 230, x1 = 1150, rmax = 10, X = r => x0 + (x1 - x0) * r / rmax;
            const kk = TAU / 2.5, om = 2.2, t = s.T;
            const p3 = ramp(s, 3, 0.4, 2.4), del = s.cue >= 3 ? (PI / 3) * Math.sin(PI * Math.min(1, p3) / 2 + 0.5 * Math.max(0, since(s, 3) - 2.8)) : 0;
            const rows = [{ y: 255, lab: 'in', col: c.teal }, { y: 385, lab: 'out', col: c.purple }, { y: 525, lab: 'sum', col: c.gold }];
            g.rect(X(0), 190, X(1) - X(0), 395, { fill: c.potential, alpha: 0.6 });
            g.text('target', (X(0) + X(1)) / 2, 178, { font: 'mono', size: 16, color: c.fg3, align: 'center' });
            g.line(X(0), 190, X(0), 585, { color: c.fg, width: 4, alpha: g.alpha(s, 0) });
            g.text('r = 0', X(0), 606, { font: 'mono', size: 16, color: c.fg2, align: 'center', alpha: g.alpha(s, 0) });
            g.text('r', X(rmax) + 18, 606, { font: 'mono', size: 18, color: c.fg2 });
            rows.forEach((rw, i) => {
              const a = i < 2 ? g.alpha(s, 1) : g.alpha(s, 2);
              if (a <= 0) return;
              g.line(X(1), rw.y, X(rmax), rw.y, { color: c.axis, width: 1, alpha: a });
              ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = rw.col; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
              for (let j = 0; j <= 300; j++) {
                const r = 1 + (rmax - 1) * j / 300, ph = kk * (r - 1);
                let v;
                // in = Re[-e^{-ikr} e^{-iωt}], out = Re[e^{2iδ} e^{ikr} e^{-iωt}], and their sum 2 sin(kr + δ) sin(ωt - δ)
                if (i === 0) v = -Math.cos(ph + om * t);
                else if (i === 1) v = Math.cos(ph + 2 * del - om * t);
                else v = 2 * Math.sin(ph + del) * Math.sin(om * t - del);
                const y = rw.y - (i < 2 ? 34 : 24) * v;
                j ? ctx.lineTo(X(r), y) : ctx.moveTo(X(r), y);
              }
              ctx.stroke(); ctx.restore();
              g.text(rw.lab, X(0) - 16, rw.y, { font: 'mono', size: 18, color: rw.col, align: 'right', alpha: a });
            });
            const a1 = g.alpha(s, 1);
            g.arrow(X(8.6), 205, X(6.6), 205, { color: c.teal, width: 2.5, head: 11, alpha: a1 });
            g.tex('lin', 'e^{-ikr}', X(6.4), 205, { size: 24, color: c.teal, anchor: 'e', alpha: a1 });
            g.arrow(X(6.6), 335, X(8.6), 335, { color: c.purple, width: 2.5, head: 11, alpha: a1 });
            g.tex('lout', 'e^{2i\\delta}\\,e^{ikr}', X(6.4), 335, { size: 24, color: c.purple, anchor: 'e', alpha: a1 });
            g.text('a standing wave', X(10), 470, { font: 'mono', size: 16, color: c.gold, align: 'right', alpha: g.alpha(s, 2) });
            g.md('eq', 'Same size: nothing is transmitted, and nothing is absorbed.', X(5.5), 450, { size: 22, color: c.fg2, alpha: g.alpha(s, 2) });
            const a3 = g.alpha(s, 3);
            if (a3 > 0) {
              const dx = X(9.2), dy = 315, R = 26;
              g.circle(dx, dy, R, { color: c.fg3, width: 1.5, alpha: a3 });
              g.arrow(dx, dy, dx + R * Math.cos(2 * del), dy - R * Math.sin(2 * del), { color: c.purple, width: 2.5, head: 9, alpha: a3 });
              g.tex('ph', '2\\delta = ' + Math.round(2 * del / DEG) + '^\\circ', dx - R - 12, dy - 2, { size: 20, color: c.purple, anchor: 'e', alpha: a3 });
            }
          }
        },
        say: ['Start with the s-wave. Its radial function u, which is r times R, lives on the half-line r greater than zero, and must vanish at r equals zero.', 'Far out, u mixes an incoming wave, e to the minus i k r, and an outgoing one, e to the i k r. In the language of Lesson 2.15, they are the incident and reflected waves.', 'But the half-line ends at the center, so nothing is transmitted. If nothing is absorbed either, the two waves have the same size, and together they make a standing wave.', 'So the target can change only the phase of the outgoing wave. Write that change as e to the two i delta, where delta is the phase shift. Watch the outgoing wave slide as delta changes.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The phase shift, in symbols',
          lines: [
            { tex: 'u_0 \\to \\frac{1}{2i}\\big(e^{2i\\delta_0}e^{ikr} - e^{-ikr}\\big)', note: 'no target: $\\delta_0 = 0$ and $u_0 = \\sin kr$', at: 1 },
            { tex: '= \\frac{e^{i\\delta_0}}{2i}\\big(e^{i(kr + \\delta_0)} - e^{-i(kr + \\delta_0)}\\big)', note: 'factor out $e^{i\\delta_0}$', at: 2 },
            { tex: '= e^{i\\delta_0}\\,\\sin(kr + \\delta_0)', note: 'Euler: $e^{ix} - e^{-ix} = 2i\\sin x$', at: 3, box: true },
            { tex: 'u_l \\to e^{i\\delta_l}\\,\\sin\\big(kr - \\tfrac{l\\pi}{2} + \\delta_l\\big)', note: 'every $l$: the free wave of Lesson 7.2, slid by $\\delta_l$', at: 4 }
          ]
        },
        say: ['Here is the s-wave far from the target, in symbols.', 'Without a target, u is sine k r: e to the i k r minus e to the minus i k r, over two i. The target multiplies the outgoing part by e to the two i delta zero.', 'Factor out e to the i delta zero. That splits the phase evenly between the two waves.', 'By Euler’s formula what is left is sine of k r plus delta zero. So far away, the s-wave is the free sine wave slid along by delta zero, up to a constant phase.', 'Every l works the same way, starting from the free wave, sine of k r minus l pi over two. Each partial wave has its own phase shift, delta l.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'What a phase shift looks like',
          draw(g, s) {
            const c = g.c, X = Y(), ka = 1.2;
            const F = g.frame(150, 200, 960, 340, [0, 11], [-1.55, 1.55]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [1, 5, 10], fmtX: v => (v === 1 ? 'a' : v + 'a') });
            g.text('r', F.x + F.w + 20, F.Y(0), { font: 'mono', size: 20, color: c.fg2 });
            g.fn(F, r => Math.sin(ka * r), { color: c.fg3, width: 2.5 });
            g.tex('free', '\\text{free: } \\sin kr', F.X(0.25), F.Y(1.36), { size: 24, color: c.fg2, anchor: 'w' });
            const x1 = PI / ka;
            const aH = g.alpha(s, 1, 0.6) * (s.cue >= 2 ? 1 - g.alpha(s, 2, 0.8) * 0.75 : 1);
            if (s.cue >= 1) {
              g.rect(F.X(0), F.y, F.X(1) - F.X(0), F.h, { fill: c.potential, alpha: 0.8 * g.alpha(s, 1, 0.6) * (1 - g.alpha(s, 2, 0.6)) });
              g.fn(F, r => (r < 1 ? 0 : Math.sin(ka * (r - 1))), { color: c.coral, width: 3, alpha: aH });
              g.arrow(F.X(x1), F.Y(-1.25), F.X(x1 + 1), F.Y(-1.25), { color: c.coral, width: 2, head: 10, alpha: aH });
              g.tex('hs', '\\text{hard sphere: } \\delta_0 = -ka', F.X(x1 + 1) + 16, F.Y(-1.25), { size: 24, color: c.coral, anchor: 'w', alpha: aH });
            }
            if (s.cue >= 2) {
              const z0 = 1.2 * g.U.easeInOut((s.T - s.cues[2] - 0.3) / 2.2), K = Math.sqrt(ka * ka + z0 * z0);
              const d0 = X.shiftsWell(ka, Math.max(z0, 1e-4), 0)[0], A = Math.sin(ka + d0) / Math.sin(K);
              const aW = g.alpha(s, 2, 0.8), dep = 0.65 * (z0 / 1.2) * (z0 / 1.2);
              g.rect(F.X(0), F.Y(0), F.X(1) - F.X(0), F.Y(-dep) - F.Y(0), { fill: c.potential, alpha: aW });
              g.fn(F, r => (r < 1 ? A * Math.sin(K * r) : Math.sin(ka * r + d0)), { color: c.purple, width: 3, alpha: aW });
              const xw = (PI - d0) / ka;
              if (d0 > 0.05) g.arrow(F.X(x1), F.Y(1.25), F.X(xw), F.Y(1.25), { color: c.purple, width: 2, head: 10, alpha: aW });
              g.tex('wl', '\\text{attractive well: } \\delta_0 = ' + (d0 * 180 / PI).toFixed(0) + '^\\circ', F.X(x1) + 22, F.Y(1.25), { size: 24, color: c.purple, anchor: 'w', alpha: aW });
            }
            g.md('cap', 'Plotted: $u(r)$ for the $l = 0$ wave at $ka = 1.2$, all with the same size far away.', 640, 630, { size: 22, color: c.fg2, width: 1080 });
          }
        },
        say: ['Here is a phase shift you can see, for l equals zero. The gray curve is the free wave, sine k r.', 'A hard sphere of radius a forces u to vanish at r equals a, so the sine starts there. The wave slides outward by a, so delta zero is minus k a: repulsion gives a negative shift.', 'An attractive well pulls the wave in. The particle speeds up inside, the wave turns over sooner, and the phase shift is positive.'],
        hold: 1
      },
      {
        section: 'From the phase shift to the amplitude',
        show: {
          type: 'eq', title: 'From $\\delta_l$ to $a_l$', size: 'sm',
          lines: [
            { tex: 'j_0(kr) = \\frac{e^{ikr} - e^{-ikr}}{2ikr}', note: 'the $l = 0$ part of the plane wave: outgoing minus incoming', at: 0 },
            { tex: '\\psi_0 - j_0 \\;\\to\\; \\frac{e^{2i\\delta_0}e^{ikr} - e^{-ikr}}{2ikr} - \\frac{e^{ikr} - e^{-ikr}}{2ikr} = \\frac{\\big(e^{2i\\delta_0} - 1\\big)\\,e^{ikr}}{2ikr}', note: '$\\psi_0$: the $l = 0$ part of the full wave, whose outgoing part the target has changed', at: 1 },
            { tex: 'a_0\\,\\frac{e^{ikr}}{r} = \\frac{\\big(e^{2i\\delta_0} - 1\\big)\\,e^{ikr}}{2ikr} \\quad\\Longrightarrow\\quad a_0 = \\frac{e^{2i\\delta_0} - 1}{2ik}', note: 'the $l = 0$ part of $f\\,e^{ikr}/r$', at: 2 },
            { tex: 'e^{2i\\delta} - 1 = e^{i\\delta}\\big(e^{i\\delta} - e^{-i\\delta}\\big) = 2i\\,e^{i\\delta}\\sin\\delta', note: 'factor out $e^{i\\delta}$, then Euler', at: 3 },
            { tex: 'a_l = \\frac{e^{i\\delta_l}\\sin\\delta_l}{k}', note: 'the same steps work for every $l$', at: 4, box: true }
          ]
        },
        say: ['Now find a zero. The l equals zero part of the plane wave is j zero: an outgoing wave minus an incoming one, each over two i k r.', 'The target multiplies only the outgoing part, by e to the two i delta zero. Subtract the free wave, and just an outgoing wave is left.', 'That leftover is the l equals zero part of the scattered wave, a zero e to the i k r over r. So a zero is e to the two i delta zero minus one, over two i k.', 'Factor out e to the i delta: what remains, e to the i delta minus e to the minus i delta, is two i sine delta.', 'So a l is e to the i delta l, sine delta l, over k. The phase shifts alone now fix f.'],
        hold: 1.5
      },
      {
        show: {
          type: 'canvas', title: 'The amplitude lives on a circle',
          draw(g, s) {
            const c = g.c, cx = 420, cy = 560, sc = 380;
            const Xp = re => cx + sc * re, Yp = im => cy - sc * im;
            g.line(Xp(-0.75), Yp(0), Xp(0.75), Yp(0), { color: c.axis, width: 1.5 });
            g.line(Xp(0), Yp(-0.05), Xp(0), Yp(1.12), { color: c.axis, width: 1.5 });
            g.text('Re', Xp(0.75) - 4, Yp(0) + 22, { font: 'mono', size: 16, color: c.fg3, align: 'right' });
            g.text('Im', Xp(0) + 10, Yp(1.12) + 6, { font: 'mono', size: 16, color: c.fg3 });
            g.circle(Xp(0), Yp(0.5), sc * 0.5, { color: c.fg2, width: 2, alpha: g.alpha(s, 1) });
            g.dot(Xp(0), Yp(1), { r: 5, color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('i', 'i', Xp(0) - 16, Yp(1) - 4, { size: 24, color: c.fg2, alpha: g.alpha(s, 2) });
            let d;
            if (s.cue < 1) d = 0.6;
            else if (s.cue < 2) d = 0.6 + (PI - 0.6 - 0.25) * ramp(s, 1, 0.3, 5.0);
            else if (s.cue < 3) d = (PI - 0.25) + (PI / 2 - (PI - 0.25)) * ramp(s, 2, 0.2, 1.4);
            else d = PI / 2 + (PI - 0.06 - PI / 2) * ramp(s, 3, 0.2, 2.2);
            const re = Math.sin(d) * Math.cos(d), im = Math.sin(d) * Math.sin(d);
            g.arrow(Xp(0), Yp(0), Xp(re), Yp(im), { color: c.gold, width: 3.5, head: 14 });
            g.dot(Xp(re), Yp(im), { r: 7, color: c.gold });
            g.tex('ka', 'k\\,a_l', Xp(re) + (re >= 0 ? 18 : -18), Yp(im) - 18, { size: 26, color: c.gold, anchor: re >= 0 ? 'w' : 'e' });
            g.tex('d1', 'k\\,a_l = e^{i\\delta}\\sin\\delta', 760, 200, { size: 32, anchor: 'w' });
            g.tex('d2', '= \\sin\\delta\\cos\\delta + i\\,\\sin^2\\delta', 790, 255, { size: 30, anchor: 'w', color: c.fg2 });
            g.text('δ = ' + Math.round(d / DEG) + '°', 760, 340, { font: 'mono', size: 28, color: c.gold });
            g.tex('d4', '|k\\,a_l|^2 = \\sin^2\\delta = ' + (Math.sin(d) * Math.sin(d)).toFixed(2), 760, 395, { size: 28, anchor: 'w' });
            g.md('d3', 'Since $k\\,a_l - \\tfrac{i}{2} = -\\tfrac{i}{2}\\,e^{2i\\delta}$, the point stays a distance $\\tfrac12$ from $\\tfrac{i}{2}$. Its top, at $\\delta = 90^\\circ$, is the largest amplitude possible.', 760, 460, { size: 22, width: 430, anchor: 'nw', color: c.fg2, alpha: g.alpha(s, 2) });
          }
        },
        say: ['Picture k times a l in the complex plane. Its real part is sine delta cosine delta, and its imaginary part is sine squared delta.', 'As delta runs from zero to one hundred eighty degrees, the point goes once around a circle of radius one half, centered at i over two. The amplitude can be nowhere else.', 'Its distance from the origin is sine delta, largest at delta equals ninety degrees, the top of the circle, where k a l equals i.', 'At one hundred eighty degrees the amplitude is back to zero: sliding a wave by half a wavelength only flips its sign, which leaves the far wave unscattered.']
      },
      {
        section: 'The total cross section',
        show: {
          type: 'eq', title: 'The total cross section from phase shifts',
          lines: [
            { tex: '\\sigma = 4\\pi\\sum_l (2l+1)\\,|a_l|^2', note: 'Lesson 7.2', at: 1 },
            { tex: '|a_l|^2 = \\frac{|e^{i\\delta_l}|^2\\,\\sin^2\\delta_l}{k^2} = \\frac{\\sin^2\\delta_l}{k^2}', note: '$|e^{i\\delta}| = 1$', at: 2 },
            { tex: '\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l', at: 3, box: true },
            { tex: '\\sigma_l \\le \\frac{4\\pi}{k^2}\\,(2l+1)', note: '$\\sigma_l$, the $l$ term of the sum, has this ceiling, reached at $\\delta_l = 90^\\circ$', at: 4 }
          ]
        },
        say: ['Now the total cross section.', 'From the last lesson, sigma is four pi times the sum of two l plus one, times the squared size of a l.', 'The phase factor e to the i delta has size one, so the squared size of a l is sine squared delta l, over k squared.', 'So sigma is four pi over k squared, times the sum of two l plus one, sine squared delta l.', 'Sine squared is at most one, so each partial wave has a ceiling, reached at ninety degrees. In words: however strong the target, one partial wave can scatter no more than this.'],
        hold: 1.5,
        ask: { q: 'At some energy, $\\delta_0 = 180^\\circ$ and every other phase shift is negligible. What is $\\sigma$?', choices: ['$4\\pi/k^2$, the s-wave ceiling', 'Zero', '$2\\pi/k^2$', 'Infinite'], answer: 1, explain: '$\\sin^2 180^\\circ = 0$, so $\\sigma = 0$: the target is invisible at this energy. A shift of half a wavelength leaves the far-away wave unchanged apart from its sign. Slow electrons in argon come close to this: their cross section has a deep minimum at a few tenths of an electron volt (the Ramsauer–Townsend effect).' }
      },
      {
        section: 'The hard sphere',
        show: {
          type: 'eq', title: 'The hard sphere’s phase shifts', size: 'sm',
          lines: [
            { tex: 'R_l(r) \\propto \\cos\\delta_l\\,j_l(kr) - \\sin\\delta_l\\,n_l(kr), \\qquad r > a', note: 'far away this is $\\sin(kr - l\\pi/2 + \\delta_l)/kr$, by angle addition', at: 1 },
            { tex: 'R_l(a) = 0 \\quad\\Longrightarrow\\quad \\tan\\delta_l = \\frac{j_l(ka)}{n_l(ka)}', note: 'the wave cannot enter the sphere', at: 2, box: true },
            { tex: 'l = 0: \\quad \\tan\\delta_0 = \\frac{\\sin ka/ka}{-\\cos ka/ka} = -\\tan ka \\quad\\Longrightarrow\\quad \\delta_0 = -ka', at: 3 },
            { tex: 'ka \\ll 1: \\quad \\delta_1 \\approx -\\frac{(ka)^3}{3}, \\quad \\delta_2 \\approx -\\frac{(ka)^5}{45}, \\quad \\delta_l \\propto (ka)^{2l+1}', note: 'small $x = ka$: $j_l \\propto x^l$ (Lesson 4.5), $n_l \\propto x^{-(l+1)}$ (stated)', at: 4 }
          ]
        },
        say: ['Now a hard sphere of radius a. Outside it, the radial wave is a mix of j l and n l.', 'The mix that becomes the shifted sine far away is cosine delta l times j l, minus sine delta l times n l, by the angle-addition formula.', 'The wave cannot enter the sphere, so R vanishes at r equals a. That fixes the tangent of delta l as j l over n l, at k a.', 'For l equals zero, that is sine over minus cosine, or minus tangent k a. So delta zero is minus k a, as the picture showed.', 'For small k a, j l grows like k a to the l, while n l blows up like one over k a to the l plus one.', 'So at low energy delta l shrinks like k a to the power two l plus one, and only the s-wave matters.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Slow particles: four times the shadow',
          lines: [
            { tex: '\\sigma \\approx \\frac{4\\pi}{k^2}\\sin^2\\delta_0 = \\frac{4\\pi}{k^2}\\sin^2 ka', note: 's-wave only', at: 0 },
            { tex: 'ka \\to 0: \\quad \\sin ka \\approx ka \\quad\\Longrightarrow\\quad \\sigma \\to \\frac{4\\pi}{k^2}\\,(ka)^2 = 4\\pi a^2', at: 1, box: true },
            { tex: '4\\pi a^2 = 4 \\times \\big(\\pi a^2\\big)_{\\text{classical}}', at: 2 }
          ]
        },
        say: ['With only the s-wave, sigma is four pi over k squared, times sine squared of k a.', 'At low energy, sine k a is close to k a, the k squared cancels, and sigma approaches four pi a squared.', 'That is four times the classical shadow of Lesson 7.1. A wave much longer than the sphere does not travel in straight lines past it, so the classical picture fails.'],
        hold: 1.5
      },
      {
        section: 'Resonances',
        show: {
          type: 'canvas', title: 'A resonance: caught behind a barrier',
          setup(g) { g.state.z0 = 4.3; },
          draw(g, s) {
            const c = g.c, ctx = g.ctx, z0 = g.state.z0, l = 2;
            const ka = s.cue < 2 ? 0.6 : 0.6 + (0.972 - 0.6) * ramp(s, 2, 0.3, 3.4), E = ka * ka;
            const RM = 10, ticks = [1, 2, 4, 6, 8, 10], fmt = v => (v === 1 ? 'a' : v + 'a');
            const F = g.frame(150, 175, 620, 240, [0, RM], [-4, 7.5]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: ticks, fmtX: fmt });
            const xs = [], vs = [];
            for (let i = 1; i <= 800; i++) { const r = RM * i / 800; xs.push(r); vs.push(Math.max(-3.98, (r < 1 ? -z0 * z0 : 0) + l * (l + 1) / (r * r))); }
            g.potential(F, xs, vs, { alpha: 0.8, base: 0 });
            g.text('effective potential, l = 2', F.x, F.y - 18, { font: 'heading', size: 19, color: c.fg2 });
            g.text('well (deeper than shown)', F.X(1.1), F.Y(-3.3), { font: 'mono', size: 14, color: c.fg2, align: 'left' });
            g.text('centrifugal barrier', F.X(1.25), F.Y(5.6), { font: 'mono', size: 15, color: c.fg2 });
            const a1 = g.alpha(s, 1);
            g.hline(F, E, { color: c.gold, width: 2.5, alpha: a1, x0: 0.62, x1: RM });
            g.text('energy', F.X(RM) + 8, F.Y(E), { font: 'mono', size: 15, color: c.gold, alpha: a1 });
            // the radial wave at this energy, scaled to size 1 far away
            const G = g.frame(150, 482, 620, 165, [0, RM], [-4.6, 4.6]);
            g.hline(G, 0, { color: c.axis, width: 1 });
            g.vline(G, 1, { color: c.fg3, width: 1.2 });
            const a0 = g.alpha(s, 0);
            g.fn(G, r => wellWave(ka, z0, l, Math.max(r, 1e-4)), { color: c.purple, width: 3, n: 500, alpha: a0 });
            g.text('the radial wave u(r), size 1 far away', G.x, G.y - 14, { font: 'heading', size: 19, color: c.fg2, alpha: a0 });
            let inMax = 0, outMax = 0;
            for (let i = 1; i <= 300; i++) { const r = RM * i / 300, v = Math.abs(wellWave(ka, z0, l, r)); if (r < 1) inMax = Math.max(inMax, v); else if (r > 3.5) outMax = Math.max(outMax, v); }
            g.text('ka = ' + ka.toFixed(2), 860, 260, { font: 'mono', size: 28, color: c.gold });
            g.text('inside ÷ outside = ' + (inMax / outMax).toFixed(1), 860, 312, { font: 'mono', size: 24, color: c.fg, alpha: a0 });
            const dl = Y().shiftsWell(ka, z0, l)[l], dc = ka > 0.972 || dl < 0 ? dl + PI : dl;
            g.text('δ₂ = ' + Math.round(dc / DEG) + '°', 860, 364, { font: 'mono', size: 24, color: c.coral, alpha: a0 });
            g.md('cap', s.cue < 2 ? 'Off resonance: the wave barely gets in.' : 'On resonance: the wave piles up behind the barrier.', 860, 430, { size: 22, width: 360, anchor: 'nw', color: c.fg2, alpha: a1 });
          }
        },
        say: ['Now a target that attracts: a square well. For l greater than zero, add the centrifugal term, and the effective potential is a well inside a barrier. Here l is two.', 'A particle can be caught in that well at positive energy, behind the barrier. It is not truly bound: sooner or later it tunnels out. Such a nearly bound state is called a resonance.', 'When the beam energy matches it, the wave piles up inside, here four times larger than outside, and the phase shift rises through ninety degrees.'],
        hold: 1
      },
      {
        show: {
          type: 'sim', title: 'An attractive well: a resonance in $l = 2$', sim: 'partialWaves',
          config: { kind: 'well', z0: 4.3, kaMax: 3, drive: (T, s) => ({ ka: s.cue < 1 ? 0.35 : s.cue < 2 ? 0.35 + 0.62 * QM.u.easeInOut(s.cueP * 1.15) : 0.97 }) }
        },
        say: ['Here is that well in the partial-wave simulation, with phase shifts on the upper left and the cross section below.', 'As the energy rises, the coral l equals two phase shift climbs steeply through ninety degrees, and the cross section spikes to about twenty times the classical value, right at the l equals two ceiling.', 'With one partial wave dominant, the angular pattern takes the shape of P two squared: lobes forward, backward, and at ninety degrees.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'The shape of a resonance', size: 'sm',
          lines: [
            { tex: '\\tan\\delta_l \\approx \\frac{\\Gamma/2}{E_r - E}', note: 'near the resonance energy $E_r$; $\\Gamma$ is the width (stated: $\\cot\\delta_l$ expanded to first order about $E_r$, where it is zero)', at: 1 },
            { tex: '\\sin^2\\delta_l = \\frac{\\tan^2\\delta_l}{1 + \\tan^2\\delta_l} = \\frac{(\\Gamma/2)^2}{(E - E_r)^2 + (\\Gamma/2)^2}', note: 'multiply top and bottom by $(E_r - E)^2$', at: 2 },
            { tex: '\\sigma_l = \\frac{4\\pi}{k^2}\\,(2l+1)\\,\\frac{(\\Gamma/2)^2}{(E - E_r)^2 + (\\Gamma/2)^2}', note: 'the Breit–Wigner line shape', at: 3, box: true },
            { tex: '\\tau \\approx \\frac{\\hbar}{\\Gamma}', note: 'a narrow peak means a long-lived trapped state', at: 4 }
          ]
        },
        say: ['Near a resonance, the phase shift follows a simple rule.', 'Its tangent is about gamma over two, over E r minus E, where E r is the resonance energy and gamma, the width, sets how fast delta rises. We state this; it expands cotangent delta about E r.', 'Sine squared is tangent squared over one plus tangent squared. Multiply top and bottom by E r minus E, squared.', 'This is the Breit Wigner line shape. It touches the ceiling at E r, and falls to half at E r plus or minus gamma over two.', 'The width also measures time: the trapped particle lingers about h-bar over gamma. Narrow resonances are long-lived.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'A target that absorbs nothing can only shift a partial wave: far away $u_l \\to \\sin(kr - l\\pi/2 + \\delta_l)$, up to a constant phase.',
            '$a_l = e^{i\\delta_l}\\sin\\delta_l/k$ and $\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l$; each $\\sigma_l$ is at most $4\\pi(2l+1)/k^2$.',
            'Hard sphere: $\\tan\\delta_l = j_l(ka)/n_l(ka)$, $\\delta_0 = -ka$, and $\\sigma \\to 4\\pi a^2$ for slow particles.',
            'A resonance is a nearly bound state behind a barrier: $\\delta_l$ races through $90^\\circ$, and $\\sigma_l$ follows the Breit–Wigner shape, with lifetime $\\hbar/\\Gamma$.'
          ]
        },
        say: ['To recap.', 'A target that absorbs nothing can only shift each partial wave, by its phase shift.', 'The amplitude a l is e to the i delta l, sine delta l, over k, so the phase shifts fix f and sigma, and each partial wave has a ceiling.', 'A hard sphere has delta zero equal to minus k a, and slow particles see four times its shadow.', 'A resonance is a nearly bound state behind a barrier, with a phase shift racing through ninety degrees. Next lesson, a different method for fast particles: the Born approximation.']
      }
    ],
    explore: [
      {
        sim: 'partialWaves', title: 'Phase shifts, cross sections, and resonances',
        config: { kind: 'hard', ka: 0.1, z0: 4.3, kaMax: 10 },
        intro: 'Lengths are in units of the target radius $a$, so the energy enters only through $ka$. The left panels show every phase shift $\\delta_l$ and the cross section against $ka$, with your energy as the gold line. On the right are the angular distribution $|f(\\theta)|^2$ as a polar plot (beam from the left) and the share of $\\sigma$ carried by each $l$. The well’s strength is $z_0 = a\\sqrt{2mV_0}/\\hbar$.',
        tasks: [
          'Hard sphere at $ka = 0.1$. Before you look, predict $\\delta_0$ in degrees and $\\sigma/\\pi a^2$. Then read them off.',
          'Raise $ka$ toward 10 (or tick **Sweep the energy**). The classical value is $1$ in these units. Predict whether $\\sigma/\\pi a^2$ heads toward $1$, $2$, or $4$ at high energy, then watch the black curve.',
          'Switch to **Attractive well** with $z_0 = 4.3$ and sweep $ka$ from 0.5 to 1.5. Which $l$ produces the spike, and how close does it come to its ceiling $4(2l+1)/(ka)^2$ in units of $\\pi a^2$?',
          'Near the spike, read $\\delta_2$ just below and just above it, at $ka = 0.93$ and $ka = 1.02$. How fast does it change, compared with $\\delta_0$ and $\\delta_1$?',
          'Set $ka = 0.05$ and move $z_0$ slowly from 1.2 to 1.9. Predict where $\\sigma/\\pi a^2$ peaks, knowing that the well first holds an s-wave bound state at $z_0 = \\pi/2$, and compare the peak with the s-wave ceiling $4/(ka)^2$.'
        ]
      }
    ],
    examples: [
      {
        title: 'Two phase shifts, and a backward peak',
        prompt: 'At $k = 0.50\\ \\text{fm}^{-1}$, a target has $\\delta_0 = -40^\\circ$ and $\\delta_1 = 15^\\circ$, with all other phase shifts negligible. Find $\\dd\\sigma/\\dd\\Omega$ at $0^\\circ$, $90^\\circ$, and $180^\\circ$, and the total cross section.',
        steps: [
          '**Set up.** With $P_0 = 1$ and $P_1 = \\cos\\theta$, $k f(\\theta) = e^{i\\delta_0}\\sin\\delta_0 + 3\\,e^{i\\delta_1}\\sin\\delta_1\\cos\\theta$.',
          '**The s-wave piece.** $e^{i\\delta_0}\\sin\\delta_0 = \\sin\\delta_0\\cos\\delta_0 + i\\sin^2\\delta_0 = (-0.6428)(0.7660) + i(0.4132) = -0.4924 + 0.4132\\,i$.',
          '**The p-wave piece.** $3\\,e^{i\\delta_1}\\sin\\delta_1 = 3\\big[(0.2588)(0.9659) + i(0.0670)\\big] = 0.7500 + 0.2010\\,i$.',
          '**Forward, $\\cos\\theta = 1$.** $kf = 0.2576 + 0.6142\\,i$, so $|kf|^2 = 0.4436$ and $\\dd\\sigma/\\dd\\Omega = 0.4436/k^2 = 1.77\\ \\text{fm}^2/\\text{sr}$.',
          '**Sideways and backward.** At $90^\\circ$ only the s-wave survives: $0.4132/k^2 = 1.65\\ \\text{fm}^2/\\text{sr}$. At $180^\\circ$, $kf = -1.2424 + 0.2122\\,i$, $|kf|^2 = 1.5886$, and $\\dd\\sigma/\\dd\\Omega = 6.35\\ \\text{fm}^2/\\text{sr}$.',
          '**Total.** $\\sigma = \\dfrac{4\\pi}{k^2}\\big(\\sin^2\\delta_0 + 3\\sin^2\\delta_1\\big) = 50.27 \\times (0.4132 + 0.2010) = 30.9\\ \\text{fm}^2$.',
          '**A check.** The forward amplitude has $\\operatorname{Im} f(0) = 0.6142/k = 1.228$ fm, and $\\dfrac{4\\pi}{k}\\operatorname{Im} f(0) = 30.9\\ \\text{fm}^2$ again. This identity, the optical theorem, holds for any set of real phase shifts.'
        ],
        takeaway: 'When the s-wave and p-wave phase shifts have opposite signs, their pieces add backward and cancel forward, so the scattering peaks backward. The relative sign of the phase shifts shapes the pattern; the total depends only on each $\\sin^2\\delta_l$.'
      },
      {
        title: 'A narrow resonance in numbers',
        prompt: 'Neutrons scattering from a heavy nucleus show a narrow s-wave resonance at $E_r = 1.20$ keV with width $\\Gamma = 0.40$ eV. Treat the scattering as purely elastic (in reality some neutrons are also captured), and the nucleus as infinitely heavy. Find the peak cross section in barns, the energies where it falls to half, and the lifetime of the trapped state. Use $\\hbar c = 197.3$ MeV·fm, $m_nc^2 = 939.6$ MeV, and $\\hbar = 6.582\\times10^{-16}$ eV·s.',
        steps: [
          '**Wave number.** $k = \\sqrt{2m_nc^2E_r}/\\hbar c = \\sqrt{2(939.6)(1.20\\times10^{-3})}/197.3\\ \\text{fm}^{-1} = 1.502/197.3 = 7.61\\times10^{-3}\\ \\text{fm}^{-1}$.',
          '**Peak.** At $E = E_r$, $\\sin^2\\delta_0 = 1$, so $\\sigma_0 = 4\\pi/k^2 = 12.566/(5.79\\times10^{-5})\\ \\text{fm}^2 = 2.17\\times10^{5}\\ \\text{fm}^2 = 2170$ b.',
          '**Compare.** A heavy nucleus has a radius near $7$ fm, so its geometric area is about $\\pi(7)^2 = 154\\ \\text{fm}^2 = 1.5$ b. At resonance it scatters more than a thousand times that.',
          '**Half height.** The Breit–Wigner factor is $\\tfrac12$ when $(E - E_r)^2 = (\\Gamma/2)^2$, so at $E = 1200.0 \\pm 0.2$ eV. The peak is only $0.4$ eV wide, so $k$ barely changes across it.',
          '**Lifetime.** $\\tau \\approx \\hbar/\\Gamma = 6.582\\times10^{-16}/0.40\\ \\text{s} = 1.6\\times10^{-15}$ s.',
          '**Compare times.** A $1.2$ keV neutron moves at $v = c\\sqrt{2E/m_nc^2} = 1.60\\times10^{-3}\\,c = 4.8\\times10^{5}$ m/s and crosses $14$ fm in $3\\times10^{-20}$ s. The trapped neutron lingers about fifty thousand times longer.'
        ],
        takeaway: 'At a resonance the cross section reaches the ceiling $4\\pi(2l+1)/k^2$, set by the wavelength, not the size of the target. The width $\\Gamma$ converts directly into the lifetime $\\hbar/\\Gamma$ of the nearly bound state.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'One phase shift', prompt: 'At $k = 0.40\\ \\text{fm}^{-1}$, only the s-wave scatters, with $\\delta_0 = 30^\\circ$. Find $\\sigma$, in fm².', answer: 19.63, units: 'fm²', hints: ['$\\sigma = \\dfrac{4\\pi}{k^2}\\sin^2\\delta_0$.'], solution: '$\\sigma = \\dfrac{4\\pi}{(0.40)^2}\\sin^2 30^\\circ = 78.5 \\times 0.25 = 19.6\\ \\text{fm}^2$. That is a quarter of the s-wave ceiling $4\\pi/k^2 = 78.5\\ \\text{fm}^2$.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'A ceiling', prompt: 'At $k = 0.20\\ \\text{fm}^{-1}$, what is the largest cross section the $l = 1$ partial wave can produce, in fm²?', answer: 942.5, units: 'fm²', hints: ['$\\sigma_l \\le 4\\pi(2l+1)/k^2$.'], solution: '$\\sigma_1 \\le 4\\pi \\cdot 3/(0.20)^2 = 12\\pi/0.04 = 942\\ \\text{fm}^2 = 9.42$ b, reached when $\\delta_1 = 90^\\circ$. The ceiling depends on the wavelength alone, not on the size of the target.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'The top of the circle', prompt: 'What is $k\\,a_l$ when $\\delta_l = 90^\\circ$?', choices: ['$i$', '$1$', '$0$', '$-i$'], answer: 0, why: ['Right: $e^{i\\pi/2}\\sin 90^\\circ = i \\cdot 1 = i$, the top of the circle.', 'That would need $e^{i\\delta}\\sin\\delta = 1$, which never happens for real $\\delta$.', 'That is $\\delta_l = 0$ or $180^\\circ$.', 'The imaginary part $\\sin^2\\delta$ is never negative.'], hints: ['$k a_l = e^{i\\delta_l}\\sin\\delta_l$, and $e^{i\\pi/2} = i$.'], solution: '$k a_l = e^{i\\pi/2}\\sin 90^\\circ = i$. It is the top of the circle of radius $\\tfrac12$ about $\\tfrac{i}{2}$, the farthest point from the origin, so $|a_l|^2 = 1/k^2$ is as large as it can be.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Hard-sphere shift', prompt: 'A hard sphere is probed at $ka = 0.25$. What is $\\delta_0$, in degrees?', answer: -14.32, units: '°', hints: ['For a hard sphere, $\\delta_0 = -ka$ in radians.'], solution: '$\\delta_0 = -ka = -0.25$ rad $= -0.25 \\times 180^\\circ/\\pi = -14.3^\\circ$. The wave is pushed out by the radius $a$, which at this energy is a fraction $0.25/2\\pi = 4\\%$ of a wavelength.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'Three phase shifts', prompt: 'A phase-shift analysis at $k = 0.75\\ \\text{fm}^{-1}$ gives $\\delta_0 = 52^\\circ$, $\\delta_1 = -18^\\circ$, and $\\delta_2 = 7^\\circ$, with higher phase shifts negligible. Find the total cross section, in fm².', answer: 21.93, units: 'fm²', hints: ['$\\sigma = \\dfrac{4\\pi}{k^2}\\big(\\sin^2\\delta_0 + 3\\sin^2\\delta_1 + 5\\sin^2\\delta_2\\big)$.', 'The signs of the phase shifts do not matter here, since each enters squared.'], solution: '$\\sin^2 52^\\circ = 0.6209$, $3\\sin^2 18^\\circ = 0.2865$, and $5\\sin^2 7^\\circ = 0.0743$, which add to $0.9817$. With $4\\pi/k^2 = 22.34\\ \\text{fm}^2$, $\\sigma = 21.9\\ \\text{fm}^2$. The d-wave, with a phase shift of only $7^\\circ$, still adds 8 percent, thanks to its weight $2l + 1 = 5$.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A p-wave resonance', prompt: 'Neutrons scattering from a nucleus show a p-wave ($l = 1$) resonance at a kinetic energy of $0.75$ MeV. What is the largest value $\\sigma_1$ can reach there, in barns? Treat the nucleus as infinitely heavy, and use $\\hbar c = 197.3$ MeV·fm, $m_nc^2 = 939.6$ MeV, and $1\\ \\text{b} = 100\\ \\text{fm}^2$.', answer: 10.41, units: 'b', hints: ['At the peak $\\delta_1 = 90^\\circ$, so $\\sigma_1 = 4\\pi \\cdot 3/k^2$.', '$k^2 = 2m_nc^2E/(\\hbar c)^2$.'], solution: '$k^2 = \\dfrac{2(939.6)(0.75)}{(197.3)^2}\\ \\text{fm}^{-2} = 0.0362\\ \\text{fm}^{-2}$, so $\\sigma_1 = 12\\pi/k^2 = 1041\\ \\text{fm}^2 = 10.4$ b. A nucleus of radius $5$ fm has a geometric area of only $0.79$ b.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Half of four pi a squared', prompt: 'For a hard sphere, the s-wave part of the cross section is $\\sigma_0 = \\dfrac{4\\pi}{k^2}\\sin^2 ka$. At what value of $ka$ has $\\sigma_0$ fallen to half of its low-energy value $4\\pi a^2$? Give the smallest positive solution.', answer: 1.3916, hints: ['Write $\\sigma_0 = 4\\pi a^2\\,\\Big(\\dfrac{\\sin ka}{ka}\\Big)^2$.', 'Solve $\\sin x/x = 1/\\sqrt2 = 0.7071$ numerically, for example by trying values between 1 and 2.'], solution: '$\\sigma_0 = \\dfrac{4\\pi}{k^2}\\sin^2 ka = 4\\pi a^2\\Big(\\dfrac{\\sin ka}{ka}\\Big)^2$. Half of $4\\pi a^2$ needs $\\sin x/x = 0.7071$ with $x = ka$. At $x = 1.3$, $\\sin x/x = 0.7412$; at $x = 1.4$, $0.7039$; narrowing down gives $x = 1.392$. By then the p-wave is no longer small, so the full $\\sigma$ is larger than $\\sigma_0$ alone.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Down to a quarter', prompt: 'A resonance has $E_r = 2.40$ MeV and $\\Gamma = 0.20$ MeV. Using the Breit–Wigner shape and treating the factor $4\\pi(2l+1)/k^2$ as constant across the peak, find the energy $E$, above $E_r$, at which $\\sigma_l$ has fallen to a quarter of its peak value. Give $E$ itself, in MeV.', answer: 2.5732, tol: 0.002, units: 'MeV', hints: ['Set $\\dfrac{(\\Gamma/2)^2}{(E - E_r)^2 + (\\Gamma/2)^2} = \\dfrac14$.', 'This gives $(E - E_r)^2 = 3(\\Gamma/2)^2$.'], solution: 'Setting the Breit–Wigner factor to $\\tfrac14$ gives $4(\\Gamma/2)^2 = (E - E_r)^2 + (\\Gamma/2)^2$, so $(E - E_r)^2 = 3(\\Gamma/2)^2$ and $E - E_r = \\tfrac{\\sqrt3}{2}\\Gamma = 0.1732$ MeV. So $E = 2.573$ MeV. At that point $\\tan\\delta_l = (\\Gamma/2)/(E_r - E) = -1/\\sqrt3$, so the phase shift has passed $90^\\circ$ and reached $150^\\circ$ (or $-30^\\circ$ on the principal branch), and indeed $\\sin^2 150^\\circ = \\tfrac14$.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Inside the circle', prompt: 'Show that $k\\,a_l = e^{i\\delta_l}\\sin\\delta_l$ always lies on the circle $|k\\,a_l - \\tfrac{i}{2}| = \\tfrac12$. Then suppose the target also absorbs particles, so the outgoing wave of partial wave $l$ comes back weakened: $e^{2i\\delta_l}$ is replaced by $\\eta\\,e^{2i\\delta_l}$ with $0 \\le \\eta < 1$, and $k\\,a_l = \\dfrac{\\eta\\,e^{2i\\delta_l} - 1}{2i}$. Show that $k\\,a_l$ now lies strictly inside the circle, and explain what this means for scattering.', hints: ['Write $k a_l - \\tfrac{i}{2} = \\dfrac{e^{2i\\delta} - 1}{2i} - \\dfrac{i}{2}$ and use $\\dfrac{1}{i} = -i$.', 'You should find $k a_l - \\tfrac{i}{2} = \\dfrac{e^{2i\\delta}}{2i}$ without absorption and $\\dfrac{\\eta\\,e^{2i\\delta}}{2i}$ with it.'], solution: 'Since $a_l = (e^{2i\\delta_l} - 1)/2ik$, we have $k a_l - \\dfrac{i}{2} = \\dfrac{e^{2i\\delta} - 1}{2i} - \\dfrac{i}{2}$. Write $\\dfrac{i}{2} = \\dfrac{i \\cdot 2i}{2 \\cdot 2i} = \\dfrac{-1}{2i}$, so the two terms combine to $\\dfrac{e^{2i\\delta} - 1 + 1}{2i} = \\dfrac{e^{2i\\delta}}{2i}$, whose size is $\\tfrac12$. So $k a_l$ lies on the circle of radius $\\tfrac12$ about $\\tfrac{i}{2}$.\n\nWith absorption the same steps give $k a_l - \\dfrac{i}{2} = \\dfrac{\\eta\\,e^{2i\\delta}}{2i}$, of size $\\eta/2 < \\tfrac12$: strictly inside the circle. The outgoing wave carries away less probability than came in, the difference being absorbed (or sent into other channels, such as a reaction). The elastic cross section $4\\pi(2l+1)|a_l|^2$ then falls below what a lossless target with the same phase could give, and even a perfectly black target ($\\eta = 0$) still has $k a_l = \\tfrac{i}{2}$, a nonzero elastic amplitude: absorption always comes with some scattering, the shadow of the absorber.' }
    ],
    keyIdeas: [
      'For a target that absorbs nothing, everything that enters a partial wave must leave it, so the incoming and outgoing radial waves have equal size. The target can only multiply the outgoing wave by a phase $e^{2i\\delta_l}$; far away, $u_l \\to \\sin(kr - l\\pi/2 + \\delta_l)$ up to a constant phase.',
      'Subtracting the free wave leaves an outgoing wave, which gives $a_l = (e^{2i\\delta_l} - 1)/2ik = e^{i\\delta_l}\\sin\\delta_l/k$. In the complex plane, $k a_l$ moves on a circle of radius $\\tfrac12$ about $\\tfrac{i}{2}$.',
      '$\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l$, so each partial wave has a ceiling $4\\pi(2l+1)/k^2$, reached at $\\delta_l = 90^\\circ$. A phase shift of $180^\\circ$ scatters nothing.',
      'A hard sphere has $\\tan\\delta_l = j_l(ka)/n_l(ka)$, so $\\delta_0 = -ka$ and $\\delta_l \\propto (ka)^{2l+1}$ at low energy, giving $\\sigma \\to 4\\pi a^2$: four times the classical shadow.',
      'A resonance is a nearly bound state behind a barrier. Its phase shift rises quickly through $90^\\circ$, $\\sigma_l$ follows the Breit–Wigner shape with width $\\Gamma$, and the trapped state lives about $\\hbar/\\Gamma$.'
    ],
    equations: [
      { label: 'Phase shift', tex: 'u_l(r) \\to e^{i\\delta_l}\\sin\\big(kr - \\tfrac{l\\pi}{2} + \\delta_l\\big)' },
      { label: 'Partial-wave amplitude', tex: 'a_l = \\frac{e^{2i\\delta_l} - 1}{2ik} = \\frac{e^{i\\delta_l}\\sin\\delta_l}{k}' },
      { label: 'Total cross section', tex: '\\sigma = \\frac{4\\pi}{k^2}\\sum_l (2l+1)\\sin^2\\delta_l, \\qquad \\sigma_l \\le \\frac{4\\pi(2l+1)}{k^2}' },
      { label: 'Hard sphere', tex: '\\tan\\delta_l = \\frac{j_l(ka)}{n_l(ka)}, \\qquad \\delta_0 = -ka, \\qquad \\sigma \\xrightarrow{\\;ka \\to 0\\;} 4\\pi a^2' },
      { label: 'Breit–Wigner', tex: '\\sigma_l = \\frac{4\\pi(2l+1)}{k^2}\\,\\frac{(\\Gamma/2)^2}{(E - E_r)^2 + (\\Gamma/2)^2}, \\qquad \\tau \\approx \\frac{\\hbar}{\\Gamma}' }
    ],
    terms: [
      { term: 'Phase shift', def: 'The angle $\\delta_l$ by which a target slides the far-away radial wave of partial wave $l$ relative to the free wave, $\\sin(kr - l\\pi/2 + \\delta_l)$. It is defined up to a multiple of $180^\\circ$.' },
      { term: 'Unitarity limit', def: 'The ceiling $\\sigma_l \\le 4\\pi(2l+1)/k^2$ on the cross section of one partial wave, reached when $\\delta_l = 90^\\circ$. It follows from conservation of probability.' },
      { term: 'Resonance', def: 'A nearly bound state, usually trapped behind a barrier, that makes a phase shift rise quickly through $90^\\circ$ and a partial cross section peak near its ceiling.' },
      { term: 'Breit–Wigner shape', def: 'The line shape $(\\Gamma/2)^2/[(E - E_r)^2 + (\\Gamma/2)^2]$ of an isolated resonance at energy $E_r$ with full width $\\Gamma$ at half maximum.' },
      { term: 'Width', def: 'The full width $\\Gamma$ of a resonance peak at half its height. The trapped state lives for about $\\hbar/\\Gamma$.' },
      { term: 'Optical theorem', def: 'The identity $\\sigma = (4\\pi/k)\\operatorname{Im} f(0)$: the total cross section is fixed by the forward amplitude, because scattered probability is taken out of the forward beam.' }
    ],
    further: [
      'The Breit–Wigner formula is named for Gregory Breit and Eugene Wigner, who derived it in 1936 for slow-neutron resonances in nuclei.',
      'Lesson 7.4 turns to fast particles and weak potentials, where many partial waves contribute and the Born approximation is the better tool.'
    ]
  });

  // =====================================================================================
  // 7.4  The Born approximation
  // =====================================================================================
  QM.lesson({
    id: 'q7l4',
    title: 'The Born approximation',
    hook: 'For a weak potential, the scattering amplitude is the Fourier transform of the potential, evaluated at the momentum transfer.',
    objectives: [
      'Rewrite the Schrödinger equation with $V\\psi$ as a source, and explain the outgoing Green’s function $-e^{ikr}/4\\pi r$ and the exact integral equation it gives.',
      'Derive the first Born approximation $f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb q\\cdot\\vb r}V(\\vb r)\\,\\dd^3r$, and compute the momentum transfer $q = 2k\\sin(\\theta/2)$.',
      'Reduce the Born amplitude of a central potential to $f_{\\text{B}} = -\\frac{2m}{\\hbar^2q}\\int_0^\\infty rV(r)\\sin(qr)\\,\\dd r$, and evaluate it for simple potentials.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 7 · Lesson 7.4', title: 'The Born approximation', sub: 'For a weak potential, the scattering amplitude is a Fourier transform' },
        say: ['Partial waves work best when only a few angular momenta matter. Fast particles bring dozens of them.', 'For a weak potential there is a shortcut, the Born approximation: the whole angular pattern comes from one integral, a Fourier transform of the potential.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The Schrödinger equation with $V\\psi$ as a source', 'The wave from a point source, and an exact integral equation', 'Far away, and weak: the first Born approximation', 'The momentum transfer $q = 2k\\sin(\\theta/2)$', 'Central potentials: one radial integral'] },
        say: ['Here is the plan.', 'First we rewrite the Schrödinger equation so that the potential acts as a source of waves.', 'A point source sends out a spherical wave, and adding up all the sources gives an exact integral equation.', 'Far from the target, and for a weak potential, that gives the Born approximation.', 'The result depends on angle and energy only through the momentum transfer.', 'For a central potential, it comes down to one radial integral.'],
        hold: 1
      },
      {
        section: 'The potential as a source',
        show: {
          type: 'canvas', title: 'The potential as a source of waves',
          draw(g, s) {
            const c = g.c, ctx = g.ctx, cx = 340, cy = 420, Rt = 70, lam = 46, t = s.T;
            ctx.save(); ctx.beginPath(); ctx.rect(80, 165, 540, 470); ctx.clip();
            for (let x = 80 - lam + ((t * 60) % lam); x < 620; x += lam) g.line(x, 170, x, 630, { color: c.sky, width: 2, alpha: 0.45 });
            const a3 = g.alpha(s, 3, 0.8);
            if (a3 > 0) for (let k = 0; k < 6; k++) { const rr = Rt + ((t * 60 + k * lam) % (6 * lam)); g.circle(cx, cy, rr, { color: c.gold, width: 2, alpha: a3 * 0.8 * (1 - (rr - Rt) / (6 * lam)) }); }
            ctx.restore();
            g.circle(cx, cy, Rt, { fill: c.potential, color: c.potentialLine, width: 2 });
            g.tex('V', 'V \\ne 0', cx, cy, { size: 26, color: c.fg });
            g.text('incident plane wave →', 100, 190, { font: 'mono', size: 15, color: c.sky });
            g.text('outgoing ripples from the target', 100, 612, { font: 'mono', size: 15, color: c.gold, alpha: a3 });
            g.tex('e1', '-\\frac{\\hbar^2}{2m}\\,\\nabla^2\\psi + V\\psi = E\\psi', 670, 235, { size: 32, anchor: 'w', alpha: g.alpha(s, 1) });
            g.tex('e2', '\\nabla^2\\psi + \\frac{2mE}{\\hbar^2}\\,\\psi = \\frac{2m}{\\hbar^2}\\,V\\psi', 670, 335, { size: 32, anchor: 'w', alpha: g.alpha(s, 2) });
            g.md('n2', 'multiply by $-2m/\\hbar^2$; move $V\\psi$ to the right', 670, 392, { size: 20, anchor: 'w', color: c.fg2, alpha: g.alpha(s, 2) });
            g.tex('e3', '\\big(\\nabla^2 + k^2\\big)\\,\\psi = \\frac{2m}{\\hbar^2}\\,V\\psi, \\qquad k^2 = \\frac{2mE}{\\hbar^2}', 670, 470, { size: 32, anchor: 'w', color: c.gold, alpha: a3 });
            g.md('n3', 'the free wave equation on the left, a source on the right', 670, 530, { size: 20, anchor: 'w', color: c.fg2, alpha: a3 });
          }
        },
        say: ['Start from the Schrödinger equation in three dimensions, with a beam arriving at a target.', 'Here it is: minus h-bar squared over two m, times the Laplacian of psi, plus V psi, equals E psi.', 'Multiply through by minus two m over h-bar squared, and move the potential term to the right-hand side.', 'With k squared equal to two m E over h-bar squared, the left side is the free wave equation. In words: the free wave is driven by a source, V psi, which lives only inside the target and sends out ripples.']
      },
      {
        show: {
          type: 'eq', title: 'The wave from a point source',
          lines: [
            { tex: '\\big(\\nabla^2 + k^2\\big)\\,G(\\vb r) = \\delta^3(\\vb r)', note: 'a point source of unit strength at the origin', at: 1 },
            { tex: 'G(\\vb r) = -\\frac{e^{ikr}}{4\\pi r}', note: 'an outgoing spherical wave; the factor $-1/4\\pi$ sets the strength (stated)', at: 2, box: true },
            { tex: 'r > 0: \\quad \\nabla^2\\Big(\\frac{e^{ikr}}{r}\\Big) = \\frac{1}{r}\\,\\frac{\\dd^2}{\\dd r^2}\\big(e^{ikr}\\big) = -k^2\\,\\frac{e^{ikr}}{r}', note: 'for $f(r)$: $\\frac1r(rf)\'\' = f\'\' + \\frac2r f\'$, the Laplacian of Lesson M6.2', at: 3 }
          ]
        },
        say: ['Now ask what a single point source produces.', 'The Green function G is the wave from a point source of unit strength at the origin: the free wave operator acting on G gives a delta function, the spike of Lesson M5.4, now in three dimensions.', 'The answer is an outgoing spherical wave: minus e to the i k r over four pi r. We state the factor, minus one over four pi; it fixes the strength of the source.', 'Check the rest. For a function of r alone, the Laplacian is one over r times the second derivative of r times the function: here, of e to the i k r, which gives minus k squared times itself.', 'So away from the origin, G solves the free equation. It is the outgoing wave, e to the i k r over r, of Lesson 7.1.'],
        hold: 1
      },
      {
        show: {
          type: 'eq', title: 'Adding up the sources: an exact integral equation', size: 'sm',
          lines: [
            { tex: '\\psi(\\vb r) = e^{ikz} + \\frac{2m}{\\hbar^2}\\int G(\\vb r - \\vb r\')\\,V(\\vb r\')\\,\\psi(\\vb r\')\\,\\dd^3r\'', note: 'the incident wave, plus the waves from every source point $\\vb r\'$', at: 1, box: true },
            { tex: '\\big(\\nabla^2 + k^2\\big)\\,e^{ikz} = 0', note: 'the plane wave is a free solution', at: 2 },
            { tex: '\\big(\\nabla^2 + k^2\\big)\\!\\int G(\\vb r - \\vb r\')\\,S(\\vb r\')\\,\\dd^3r\' = \\int \\delta^3(\\vb r - \\vb r\')\\,S(\\vb r\')\\,\\dd^3r\' = S(\\vb r)', note: 'with $S = \\frac{2m}{\\hbar^2}V\\psi$; the sifting property (Lesson M5.4)', at: 3 }
          ]
        },
        say: ['Now add up the waves from every point of the source.', 'The full wave is the incident plane wave, plus the waves sent out by V psi at every point r prime inside the target, each spreading out as the Green function.', 'Check that this solves the equation. The free wave operator gives zero on the plane wave, which is itself a free solution.', 'Acting on the integral, it turns each Green function into a delta function, and the delta function picks out V psi at the point r: exactly the right-hand side.', 'So this integral equation, called the Lippmann Schwinger equation, is exact, with the outgoing wave built in. Its catch: psi appears on both sides.'],
        hold: 1
      },
      {
        section: 'Far from the target',
        show: {
          type: 'canvas', title: 'Far from the target: parallel rays',
          draw(g, s) {
            const c = g.c, O = [300, 470], ang = 25 * DEG, L = 760, u = [Math.cos(ang), -Math.sin(ang)];
            const D = [O[0] + L * u[0], O[1] + L * u[1]], rp = [42, -48], RP = [O[0] + rp[0], O[1] + rp[1]];
            const proj = rp[0] * u[0] + rp[1] * u[1], Pf = [O[0] + proj * u[0], O[1] + proj * u[1]];
            g.circle(O[0], O[1], 95, { fill: c.potential, color: c.potentialLine, width: 2 });
            g.text('target', O[0], O[1] + 122, { font: 'mono', size: 16, color: c.fg3, align: 'center' });
            g.dot(O[0], O[1], { r: 5, color: c.fg });
            g.line(O[0], O[1], D[0], D[1], { color: c.fg, width: 2, alpha: g.alpha(s, 0) });
            g.dot(D[0], D[1], { r: 9, color: c.sky, alpha: g.alpha(s, 0) });
            g.text('detector', D[0] - 14, D[1] - 22, { font: 'mono', size: 16, color: c.sky, align: 'right', alpha: g.alpha(s, 0) });
            g.tex('r', '\\vb r', O[0] + 0.55 * L * u[0] - 6, O[1] + 0.55 * L * u[1] - 24, { size: 26, alpha: g.alpha(s, 0) });
            g.dot(RP[0], RP[1], { r: 7, color: c.coral, alpha: g.alpha(s, 0) });
            g.tex('rp', '\\vb r\'', RP[0] - 14, RP[1] - 14, { size: 24, color: c.coral, anchor: 'e', alpha: g.alpha(s, 0) });
            g.line(RP[0], RP[1], D[0], D[1], { color: c.coral, width: 2, alpha: 0.8 * g.alpha(s, 0) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0) {
              g.line(RP[0], RP[1], Pf[0], Pf[1], { color: c.fg3, width: 1.5, alpha: a1 });
              g.line(O[0], O[1], Pf[0], Pf[1], { color: c.gold, width: 5, alpha: a1 });
              g.tex('pr', '\\vu r\\cdot\\vb r\'', Pf[0] + 18, Pf[1] + 22, { size: 22, color: c.gold, anchor: 'w', alpha: a1 });
              g.md('ru', '$\\vu r = \\vb r/r$: the unit vector toward the detector', 640, 345, { size: 20, anchor: 'w', color: c.fg2, alpha: a1 });
              g.tex('t1', '|\\vb r - \\vb r\'| \\approx r - \\vu r\\cdot\\vb r\'', 640, 400, { size: 30, anchor: 'w', alpha: a1 });
            }
            g.tex('t2', '\\frac{1}{|\\vb r - \\vb r\'|} \\approx \\frac{1}{r}', 640, 470, { size: 30, anchor: 'w', alpha: g.alpha(s, 2) });
            g.tex('t3', 'e^{ik|\\vb r - \\vb r\'|} \\approx e^{ikr}\\,e^{-ik\\vu r\\cdot\\vb r\'}', 640, 540, { size: 30, anchor: 'w', alpha: g.alpha(s, 3) });
            g.tex('t4', '\\vb k\' = k\\vu r: \\qquad e^{ikr}\\,e^{-i\\vb k\'\\cdot\\vb r\'}', 640, 610, { size: 30, anchor: 'w', color: c.gold, alpha: g.alpha(s, 4) });
          }
        },
        say: ['We want the wave far away, where the detectors are. Let r be the detector’s position, and r prime a point inside the target.', 'The detector is so far away that the lines from every source point to it are nearly parallel. So the distance from r prime is shorter than r by the projection of r prime onto the direction of r.', 'In the one over distance factor, that small correction hardly matters, so we replace the distance by r.', 'In the exponent we must keep it, because k times the correction is a phase, and phases decide interference.', 'Write k prime for the wave vector pointing at the detector, with length k. Then k times the distance is k r minus k prime dot r prime.']
      },
      {
        show: {
          type: 'eq', title: 'The scattering amplitude, still exact', size: 'sm',
          lines: [
            { tex: 'G(\\vb r - \\vb r\') \\approx -\\frac{e^{ikr}}{4\\pi r}\\,e^{-i\\vb k\'\\cdot\\vb r\'}', note: 'the far-away Green function', at: 1 },
            { tex: '\\psi(\\vb r) \\approx e^{ikz} - \\frac{m}{2\\pi\\hbar^2}\\,\\frac{e^{ikr}}{r}\\int e^{-i\\vb k\'\\cdot\\vb r\'}\\,V(\\vb r\')\\,\\psi(\\vb r\')\\,\\dd^3r\'', note: '$\\frac{2m}{\\hbar^2}\\cdot\\frac{1}{4\\pi} = \\frac{m}{2\\pi\\hbar^2}$', at: 2 },
            { tex: 'f(\\theta) = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb k\'\\cdot\\vb r\'}\\,V(\\vb r\')\\,\\psi(\\vb r\')\\,\\dd^3r\'', note: 'compare with $e^{ikz} + f\\,e^{ikr}/r$', at: 3, box: true }
          ]
        },
        say: ['Put these two approximations into the Green function.', 'Far away, G is minus e to the i k r over four pi r, times e to the minus i k prime dot r prime.', 'Insert that into the integral equation. The factor e to the i k r over r comes out of the integral, and the constants combine into m over two pi h-bar squared.', 'Compare with e to the i k z plus f e to the i k r over r, from Lesson 7.1. The amplitude f is minus m over two pi h-bar squared, times this integral: still exact, apart from being far away.']
      },
      {
        section: 'The Born approximation',
        show: {
          type: 'eq', title: 'The first Born approximation', size: 'sm',
          lines: [
            { tex: '\\psi(\\vb r\') \\approx e^{i\\vb k\\cdot\\vb r\'}', note: 'weak $V$: inside the target the wave is barely changed; $\\vb k$ points along the beam', at: 1 },
            { tex: 'f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb k\'\\cdot\\vb r}\\,V(\\vb r)\\,e^{i\\vb k\\cdot\\vb r}\\,\\dd^3r = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb q\\cdot\\vb r}\\,V(\\vb r)\\,\\dd^3r', note: 'combine the exponents, with $\\vb q = \\vb k\' - \\vb k$; rename $\\vb r\'$ as $\\vb r$', at: 2 },
            { tex: '\\tilde V(\\vb q) = \\int e^{-i\\vb q\\cdot\\vb r}\\,V(\\vb r)\\,\\dd^3r', note: 'a Fourier transform, as in Lesson M5.3, in three dimensions and without the $1/\\sqrt{2\\pi}$ factors', at: 3 },
            { tex: 'f_{\\text{B}}(\\theta) = -\\frac{m}{2\\pi\\hbar^2}\\,\\tilde V(\\vb q)', at: 4, box: true }
          ]
        },
        say: ['Now the one approximation.', 'If the potential is weak, the wave inside the target is nearly the incident plane wave, e to the i k dot r prime, where k points along the beam. Put that in place of psi under the integral.', 'The two exponentials combine into e to the minus i q dot r, where q, called the momentum transfer, is k prime minus k.', 'What remains is a Fourier transform of the potential, as in Lesson M5.3, but in three dimensions and without the one over root two pi factors.', 'In words: in the Born approximation, the scattering amplitude is minus m over two pi h-bar squared, times the Fourier transform of the potential, taken at the momentum transfer.'],
        hold: 1.5
      },
      {
        section: 'The momentum transfer',
        show: {
          type: 'canvas', title: 'The momentum transfer',
          draw(g, s) {
            const c = g.c, ctx = g.ctx;
            let thd = 50;
            if (s.cue === 2) thd = 50 + 130 * ramp(s, 2, 0.4, 3.2);
            if (s.cue >= 3) thd = 180 - 110 * ramp(s, 3, 0.2, 2.2);
            const th = thd * DEG, ox = 330, oy = 540, L = 230;
            const kx = ox + L, px = ox + L * Math.cos(th), py = oy - L * Math.sin(th);
            ctx.save(); ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ox, oy, 62, -th, 0); ctx.stroke(); ctx.restore();
            g.arrow(ox - 170, oy, ox - 12, oy, { color: c.fg3, width: 2, head: 10 });
            g.text('beam', ox - 170, oy - 18, { font: 'mono', size: 16, color: c.fg3 });
            g.arrow(ox, oy, kx, oy, { color: c.fg2, width: 3, head: 13 });
            g.arrow(ox, oy, px, py, { color: c.purple, width: 3, head: 13 });
            if (thd > 3) g.arrow(kx, oy, px, py, { color: c.gold, width: 3.5, head: 14 });
            g.tex('k', '\\vb k', ox + L / 2, oy + 28, { size: 28, color: c.fg2 });
            g.tex('kp', '\\vb k\'', ox + 0.6 * L * Math.cos(th) - 30 * Math.sin(th), oy - 0.6 * L * Math.sin(th) - 30 * Math.cos(th), { size: 28, color: c.purple });
            if (thd > 12) g.tex('q', '\\vb q', (kx + px) / 2 + 30 * Math.cos(th / 2), (oy + py) / 2 + 30 * Math.sin(th / 2), { size: 28, color: c.gold });
            g.tex('th', '\\theta', ox + 82 * Math.cos(th / 2), oy - 82 * Math.sin(th / 2), { size: 24, color: c.fg2 });
            const a1 = g.alpha(s, 1);
            g.tex('d1', 'q^2 = k^2 + k^2 - 2k^2\\cos\\theta', 720, 200, { size: 28, anchor: 'w', alpha: a1 });
            g.tex('d2', '= 2k^2(1 - \\cos\\theta) = 4k^2\\sin^2\\tfrac{\\theta}{2}', 744, 250, { size: 28, anchor: 'w', alpha: a1 });
            g.md('d2n', 'law of cosines; then $1 - \\cos\\theta = 2\\sin^2\\frac{\\theta}{2}$', 744, 296, { size: 19, anchor: 'w', color: c.fg2, alpha: a1 });
            const a2 = g.alpha(s, 2);
            if (a2 > 0) {
              g.tex('d3', 'q = 2k\\sin\\tfrac{\\theta}{2} = ' + (2 * Math.sin(th / 2)).toFixed(2) + '\\,k', 720, 350, { size: 30, anchor: 'w', color: c.gold, alpha: a2 });
              const F = g.frame(760, 420, 400, 180, [0, 180], [0, 2.2]);
              g.grid(F, { yticks: [0, 1, 2], fmtY: v => (v === 0 ? '0' : v === 1 ? 'k' : v + 'k'), xticks: [0, 90, 180], fmtX: v => v + '°' });
              g.fn(F, t => 2 * Math.sin(t * DEG / 2), { color: c.gold, width: 2.5, alpha: a2 });
              g.dot(F.X(thd), F.Y(2 * Math.sin(th / 2)), { r: 7, color: c.gold, alpha: a2 });
              g.text('θ', F.x + F.w + 18, F.Y(0), { font: 'mono', size: 18, color: c.fg2, alpha: a2 });
            }
            g.md('cap', s.cue < 3 ? 'Elastic scattering: $|\\vb k\'| = |\\vb k| = k$. The target gives the particle momentum $\\hbar\\vb q$.' : 'In the Born approximation, energy and angle enter only through $q$.', 640, 650, { size: 24, color: c.fg2 });
          }
        },
        say: ['Here is the momentum transfer. The incoming wave vector k points along the beam, and k prime points toward the detector, at angle theta. Elastic scattering keeps their lengths equal, so q, in gold, closes an isosceles triangle.', 'By the law of cosines, q squared is two k squared, times one minus cosine theta. And one minus cosine theta is two sine squared of theta over two.', 'So q is two k sine of theta over two. It grows from zero straight ahead to two k straight back. And h-bar q is the momentum the target gives the particle.', 'In the Born approximation, energy and angle enter only through q. Each angle measures the Fourier transform of the potential at one value of q.'],
        ask: { q: 'Electrons with $k = 5.0\\ \\text{Å}^{-1}$ scatter at $\\theta = 60^\\circ$. What is $q$?', choices: ['$2.5\\ \\text{Å}^{-1}$', '$5.0\\ \\text{Å}^{-1}$', '$8.7\\ \\text{Å}^{-1}$', '$10\\ \\text{Å}^{-1}$'], answer: 1, explain: '$q = 2k\\sin 30^\\circ = 2(5.0)(0.5) = 5.0\\ \\text{Å}^{-1}$. At $60^\\circ$ the triangle is equilateral, so $q = k$.' }
      },
      {
        show: {
          type: 'canvas', title: 'A Fourier transform, drawn as wavelets',
          setup(g) {
            const n = 18, sl = [];
            for (let i = 0; i < n; i++) { const sv = -1 + 2 * (i + 0.5) / n; sl.push({ s: sv, w: (1 - sv * sv) * (2 / n) }); }
            g.state.sl = sl; g.state.W = sl.reduce((a, b) => a + b.w, 0);
          },
          draw(g, s) {
            const c = g.c, ctx = g.ctx, st = g.state;
            let x = 0;
            if (s.cue === 1) x = 1.6 * g.U.easeInOut((s.T - s.cues[1] - 0.2) / 2.4);
            else if (s.cue === 2) x = 1.6 + (4.4934 - 1.6) * g.U.easeInOut((s.T - s.cues[2] - 0.2) / 3.4);
            else if (s.cue >= 3) x = 4.4934 + (5.7635 - 4.4934) * g.U.easeInOut((s.T - s.cues[3] - 0.3) / 2.6);
            const cx = 300, cy = 430, Rp = 130, n = st.sl.length;
            ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, TAU); ctx.clip();
            st.sl.forEach((q, i) => { ctx.fillStyle = g.P.phaseColor(-x * q.s, 'dark'); ctx.globalAlpha = 0.85; ctx.fillRect(cx - Rp + 2 * Rp * i / n, cy - Rp, 2 * Rp / n + 0.8, 2 * Rp); });
            ctx.restore();
            g.circle(cx, cy, Rp, { color: c.fg, width: 2 });
            g.arrow(cx - 90, cy - Rp - 40, cx + 90, cy - Rp - 40, { color: c.gold, width: 2.5, head: 12 });
            g.md('qd', 'direction of $\\vb q$', cx, cy - Rp - 68, { size: 22, color: c.gold });
            g.text('uniform sphere, radius R, sliced across q', cx, cy + Rp + 30, { font: 'mono', size: 15, color: c.fg2, align: 'center' });
            const P0x = 660, P0y = 490, Lc = 450;
            let px = P0x, py = P0y;
            st.sl.forEach(q => {
              const ph = -x * q.s, l = Lc * q.w / st.W, nx = px + l * Math.cos(ph), ny = py - l * Math.sin(ph);
              g.arrow(px, py, nx, ny, { color: g.P.phaseColor(ph, 'dark'), width: 3.5, head: Math.min(12, 0.5 * l) });
              px = nx; py = ny;
            });
            g.dot(P0x, P0y, { r: 5, color: c.fg, ring: false });
            if (Math.hypot(px - P0x, py - P0y) > 14) g.arrow(P0x, P0y + 26, px, P0y + 26, { color: c.fg, width: 3, head: 13 });
            const amp = x ? 3 * (Math.sin(x) - x * Math.cos(x)) / (x * x * x) : 1;
            g.text('sum = ' + (amp >= 0 ? '' : '−') + Math.abs(amp).toFixed(2) + ' of its forward value', P0x, P0y + 60, { font: 'mono', size: 18, color: c.fg });
            const F = g.frame(860, 200, 320, 100, [0, 7], [-0.15, 1.05]);
            g.grid(F, { yticks: [0], ylabels: false, xticks: [0, 2, 4, 6] });
            g.fn(F, t => (t ? 3 * (Math.sin(t) - t * Math.cos(t)) / (t * t * t) : 1), { color: c.purple, width: 2.5 });
            g.dot(F.X(x), F.Y(amp), { r: 6, color: c.gold });
            g.md('ft', '$\\tilde V(q)$, against $qR$', F.x, F.y - 22, { size: 20, color: c.fg2, anchor: 'w' });
            const cap = s.cue < 2 ? 'Each arrow: one slice of the target, with phase $-\\vb q\\cdot\\vb r$. Their sum is the amplitude.' : s.cue < 3 ? (x < 4.4 ? 'As $qR$ grows, the arrows curl and their sum shrinks.' : 'At $qR = 4.49$ the arrows close into a loop: zero amplitude, a diffraction minimum.') : 'Large $q$ probes short distances: strong scattering needs $qR \\lesssim 1$.';
            g.md('cap', cap, 640, 630, { size: 24, color: c.fg2 });
          }
        },
        say: ['Here is what the Fourier transform does. Slice the target into thin layers across q. Each layer sends a wavelet whose phase is set by its position along q, drawn as an arrow.', 'At small q, the arrows line up and add to a large amplitude.', 'As q grows they curl around. For this uniform sphere, near q R of four and a half, the chain closes into a loop and the amplitude vanishes: a diffraction minimum.', 'So a target of size R scatters strongly only while q R is below about one.'],
        ask: { q: 'You double the radius $R$ of a target and keep the beam energy fixed. What happens to the angular width of the forward peak?', choices: ['It doubles', 'It roughly halves', 'It stays the same, since the energy has not changed', 'It becomes four times wider'], answer: 1, explain: 'Strong scattering needs $qR \\lesssim 1$, so the peak extends to $q \\approx 1/R$. At small angles $q \\approx k\\theta$, so the peak’s angular width is about $1/kR$, and doubling $R$ halves it. Larger targets scatter into narrower cones, just as wider openings give narrower diffraction patterns.' }
      },
      {
        section: 'Central potentials',
        show: {
          type: 'eq', title: 'When $V$ depends only on $r$', size: 'sm',
          lines: [
            { tex: '\\tilde V(q) = \\int_0^\\infty\\!\\!\\int_0^\\pi\\!\\!\\int_0^{2\\pi} e^{-iqr\\cos\\theta\'}\\,V(r)\\,r^2\\sin\\theta\'\\,\\dd\\phi\'\\,\\dd\\theta\'\\,\\dd r', note: 'polar axis along $\\vb q$; volume element from Lesson M6.2', at: 1 },
            { tex: '\\int_0^\\pi e^{-iqr\\cos\\theta\'}\\sin\\theta\'\\,\\dd\\theta\' = \\int_{-1}^{1} e^{-iqru}\\,\\dd u = \\frac{e^{iqr} - e^{-iqr}}{iqr} = \\frac{2\\sin qr}{qr}', note: '$u = \\cos\\theta\'$; Euler', at: 2 },
            { tex: '\\tilde V(q) = 2\\pi\\int_0^\\infty r^2\\,V(r)\\,\\frac{2\\sin qr}{qr}\\,\\dd r = \\frac{4\\pi}{q}\\int_0^\\infty r\\,V(r)\\sin(qr)\\,\\dd r', note: 'the $\\phi\'$ integral gives $2\\pi$', at: 3 },
            { tex: 'f_{\\text{B}}(\\theta) = -\\frac{2m}{\\hbar^2 q}\\int_0^\\infty r\\,V(r)\\,\\sin(qr)\\,\\dd r, \\qquad q = 2k\\sin\\tfrac{\\theta}{2}', at: 4, box: true }
          ]
        },
        say: ['When V depends only on r, the triple integral collapses to one.', 'Point the polar axis along q, so that q dot r is q r cosine theta prime, and use the volume element from Lesson M6.2.', 'Substitute u for cosine theta prime. The angle integral becomes the integral of e to the minus i q r u from minus one to one, which by Euler’s formula is two sine q r over q r.', 'The phi integral gives two pi. Collect the factors: four pi over q, times the integral of r V sine q r.', 'Multiply by minus m over two pi h-bar squared. The Born amplitude is minus two m over h-bar squared q, times the integral of r V sine q r: one integral for the whole pattern.'],
        hold: 1.5
      },
      {
        show: {
          type: 'cards', title: 'Three consequences', cols: 3,
          cards: [
            { k: '01 · Only q matters', head: 'Forward is fixed', body: 'At $\\theta = 0$, $q = 0$ at every energy, so $f_{\\text{B}}(0)$ never changes with energy.', at: 1 },
            { k: '02 · Slow particles', head: 'The same in every direction', tex: 'f_{\\text{B}} \\to -\\frac{m}{2\\pi\\hbar^2}\\int V\\,\\dd^3r', texSize: 24, body: 'When $qR \\ll 1$ at every angle, $\\sin(qr)/qr \\approx 1$: an s-wave result, as in Lesson 7.2.', at: 2 },
            { k: '03 · Linear in V', head: 'Blind to the sign', body: 'Changing $V$ to $-V$ flips the sign of $f_{\\text{B}}$ and leaves $\\dd\\sigma/\\dd\\Omega$ unchanged.', at: 3, accent: true }
          ]
        },
        say: ['Three consequences follow at once.', 'First, only q matters. Straight ahead, q is zero at every energy, so the forward amplitude never changes with energy.', 'Second, slow particles have small q at every angle, so sine q r over q r is near one. Then f is minus m over two pi h-bar squared times the integral of V: the same in every direction, like an s-wave.', 'Third, f is linear in V. Flipping the sign of the potential flips the sign of f, and leaves the cross section unchanged: to this order, attraction and repulsion look alike.']
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            '$(\\nabla^2 + k^2)\\psi = \\frac{2m}{\\hbar^2}V\\psi$: the potential is a source, and $G = -e^{ikr}/4\\pi r$ is the wave from a point.',
            'The integral equation is exact; far away it gives $f = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb k\'\\cdot\\vb r}\\,V\\psi\\,\\dd^3r$.',
            'Born: put $\\psi \\approx e^{i\\vb k\\cdot\\vb r}$ inside, so $f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\tilde V(\\vb q)$, with $q = 2k\\sin(\\theta/2)$.',
            'Central $V$: $f_{\\text{B}} = -\\frac{2m}{\\hbar^2 q}\\int_0^\\infty rV(r)\\sin(qr)\\,\\dd r$.'
          ]
        },
        say: ['To recap.', 'Moved to the right-hand side, the potential is a source of outgoing waves, and the wave from a point source is the Green function.', 'Adding the sources gives an exact integral equation, and far away it gives f as an integral over the target.', 'For a weak potential, the wave inside is nearly the plane wave, and f becomes the Fourier transform of V at the momentum transfer, two k sine of theta over two.', 'For a central potential, that is one radial integral. Next lesson we apply it to the Yukawa potential, recover Rutherford’s formula, and ask when Born can be trusted.']
      }
    ],
    explore: [
      {
        sim: 'born', title: 'Born scattering and the Fourier transform',
        config: { pot: 'sphere', R: 1, k: 2, theta: 60, g: 0.3, ruth: false },
        intro: 'Units: $\\hbar = m = 1$. Choose a potential and its range $R$, set the beam’s wave number $k$, and move the gold marker in angle. Top left: the Born $\\dd\\sigma/\\dd\\Omega$ on a log scale. Bottom left: the same amplitude plotted against $q$, which is the Fourier transform of $V$; the shaded strip is the stretch $0 \\le q \\le 2k$ this energy can reach. The soft sphere is a uniform potential $g$ inside radius $R$.',
        tasks: [
          'With the **Soft sphere**, $R = 1$ and $k = 2$, turn on **Sweep the angle** and watch the gold dot run along the lower curve. Predict how far along the $q$ axis it gets at $\\theta = 180^\\circ$, then check the $q$ readout.',
          'Set $k = 3$. Predict the angle of the first minimum from the first zero of the sphere’s transform, $qR = 4.49$, then find it with the marker. Then raise $k$ to 4: which way does the minimum move, and why?',
          'At $k = 2$, double $R$ from 1 to 2. Predict how the width of the forward peak changes, and how much the forward value grows (the volume grows by 8). Then compare.',
          'Change the strength $g$. Which parts of the display change, and which keep their shape? Explain from $f_{\\text{B}} \\propto V$.',
          'Validity: soft sphere with $R = 1$ and $g = 0.5$. Predict whether the **Born check** $|\\psi_1(0)|$ grows or shrinks as $k$ rises from 0.5 to 4, then watch it. Lesson 7.5 explains the trend.'
        ]
      }
    ],
    examples: [
      {
        title: 'What each angle sees',
        prompt: 'Electrons with kinetic energy $200$ eV scatter from atoms of a gas. Find $k$, then $q$ and the length $1/q$ at $10^\\circ$, $60^\\circ$, and $180^\\circ$. Use $\\hbar c = 1973$ eV·Å and $m_ec^2 = 511.0$ keV.',
        steps: [
          '**Wave number.** $k = \\sqrt{2m_ec^2E}/\\hbar c = \\sqrt{2(511\\,000)(200)}\\ \\text{eV}/1973\\ \\text{eV·Å} = 14\\,297/1973 = 7.25\\ \\text{Å}^{-1}$.',
          '**At $10^\\circ$.** $q = 2k\\sin 5^\\circ = 14.49 \\times 0.0872 = 1.26\\ \\text{Å}^{-1}$, so $1/q = 0.79$ Å: about the size of a whole atom.',
          '**At $60^\\circ$.** $q = 2k\\sin 30^\\circ = k = 7.25\\ \\text{Å}^{-1}$, so $1/q = 0.14$ Å: well inside the electron cloud.',
          '**At $180^\\circ$.** $q = 2k = 14.5\\ \\text{Å}^{-1}$, so $1/q = 0.069$ Å, the shortest length this beam can resolve.',
          '**Reading it.** The Born amplitude is $\\tilde V(q)$, and $\\tilde V$ at a given $q$ is built from features of $V$ about $1/q$ across. Small angles see the atom as a whole; large angles see the region near the nucleus.',
          '**The trade-off.** The largest momentum transfer is $q = 2k$, so the shortest length a beam can resolve is about $1/2k = \\lambda/4\\pi$, where $\\lambda = 2\\pi/k$ is its wavelength. Finer detail needs a faster beam.'
        ],
        takeaway: 'Turn every angle into a momentum transfer, $q = 2k\\sin(\\theta/2)$, and every $q$ into a length, $1/q$. A scattering experiment at many angles reads the Fourier transform of the target over a range of lengths.'
      },
      {
        title: 'A hollow target and a zero',
        prompt: 'A weak potential is zero at the center and deepest at $r = a$: $V(r) = -V_0\\,\\dfrac{r}{a}\\,e^{-r/a}$. Find its Born amplitude, check the forward value against $\\int V\\,\\dd^3r$, and find the angle at which $\\dd\\sigma/\\dd\\Omega$ vanishes when $ka = 2$.',
        steps: [
          '**Set up.** $f_{\\text{B}} = -\\dfrac{2m}{\\hbar^2q}\\displaystyle\\int_0^\\infty rV\\sin(qr)\\,\\dd r = \\frac{2mV_0}{\\hbar^2qa}\\int_0^\\infty r^2e^{-r/a}\\sin(qr)\\,\\dd r$.',
          '**Use an exponential.** $\\sin(qr) = \\operatorname{Im} e^{iqr}$, so the integral is $\\operatorname{Im}\\displaystyle\\int_0^\\infty r^2e^{-sr}\\,\\dd r$ with $s = \\dfrac1a - iq$. Integrating by parts twice gives $\\displaystyle\\int_0^\\infty r^2e^{-sr}\\,\\dd r = \\frac{2}{s^3}$.',
          '**Make the bottom real.** $\\dfrac{2}{s^3} = \\dfrac{2(s^*)^3}{|s|^6}$, with $s^* = \\dfrac1a + iq$ and $|s|^2 = \\dfrac{1 + q^2a^2}{a^2}$. Expanding, $(s^*)^3 = \\dfrac{1}{a^3} - \\dfrac{3q^2}{a} + i\\Big(\\dfrac{3q}{a^2} - q^3\\Big)$.',
          '**Take the imaginary part.** $\\displaystyle\\int_0^\\infty r^2e^{-r/a}\\sin(qr)\\,\\dd r = \\frac{2q(3 - q^2a^2)/a^2}{(1 + q^2a^2)^3/a^6} = \\frac{2qa^4(3 - q^2a^2)}{(1 + q^2a^2)^3}$.',
          '**Assemble.** $f_{\\text{B}} = \\dfrac{4mV_0a^3}{\\hbar^2}\\,\\dfrac{3 - q^2a^2}{(1 + q^2a^2)^3}$.',
          '**Check forward.** At $q = 0$, $f_{\\text{B}} = 12mV_0a^3/\\hbar^2$. Directly: $-\\dfrac{m}{2\\pi\\hbar^2}\\displaystyle\\int V\\,\\dd^3r = \\frac{mV_0}{2\\pi\\hbar^2a}\\,4\\pi\\int_0^\\infty r^3e^{-r/a}\\,\\dd r = \\frac{mV_0}{2\\pi\\hbar^2a}\\,4\\pi\\cdot 6a^4 = \\frac{12mV_0a^3}{\\hbar^2}$. It agrees.',
          '**The zero.** $f_{\\text{B}}$ changes sign at $qa = \\sqrt3$. With $ka = 2$, $\\sin(\\theta/2) = \\sqrt3/(2 \\cdot 2) = 0.433$, so $\\theta = 51.3^\\circ$: no particles scatter at that angle, to this order.'
        ],
        takeaway: 'For $V$ built from $r^n e^{-r/a}$, write $\\sin(qr)$ as $\\operatorname{Im} e^{iqr}$ and use $\\int_0^\\infty r^ne^{-sr}\\,\\dd r = n!/s^{n+1}$. A target whose strength sits in a shell gives an amplitude that changes sign, and so a zero in the angular pattern.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'Momentum transfer', prompt: 'A beam with $k = 3.0\\ \\text{Å}^{-1}$ scatters at $\\theta = 90^\\circ$. Find $q$, in $\\text{Å}^{-1}$.', answer: 4.243, units: 'Å⁻¹', hints: ['$q = 2k\\sin(\\theta/2)$.'], solution: '$q = 2(3.0)\\sin 45^\\circ = 6.0 \\times 0.7071 = 4.24\\ \\text{Å}^{-1}$. This measurement is sensitive to features about $1/q = 0.24$ Å across.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'When q equals k', prompt: 'At what scattering angle, in degrees, is the momentum transfer $q$ equal to $k$?', answer: 60, units: '°', tolAbs: 0.05, hints: ['Solve $2k\\sin(\\theta/2) = k$.'], solution: '$\\sin(\\theta/2) = \\tfrac12$, so $\\theta/2 = 30^\\circ$ and $\\theta = 60^\\circ$. The triangle of $\\vb k$, $\\vb k\'$, and $\\vb q$ is then equilateral.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'The reachable range', prompt: 'Electrons with $k = 4.0\\ \\text{Å}^{-1}$ scatter at every angle from $0^\\circ$ to $180^\\circ$. Which values of $q$ can the Born cross section probe?', choices: ['From $0$ to $4.0\\ \\text{Å}^{-1}$', 'From $0$ to $8.0\\ \\text{Å}^{-1}$', 'From $4.0$ to $8.0\\ \\text{Å}^{-1}$', 'Every $q$, at a high enough angle'], answer: 1, why: ['That stops at $\\theta = 60^\\circ$, where $q = k$.', 'Right: $q = 2k\\sin(\\theta/2)$ runs from $0$ forward to $2k = 8.0\\ \\text{Å}^{-1}$ straight back.', 'Small angles give small $q$, down to $0$.', 'The largest angle is $180^\\circ$, which gives $2k$. Larger $q$ needs a larger $k$.'], hints: ['$q$ is largest straight back.'], solution: '$q = 2k\\sin(\\theta/2)$ goes from $0$ at $\\theta = 0$ to $2k = 8.0\\ \\text{Å}^{-1}$ at $\\theta = 180^\\circ$. To read the Fourier transform of the potential at larger $q$, a faster beam is needed.' },
      { id: 'p4', level: 1, type: 'choice', tag: 'Sign of the forward amplitude', prompt: 'A potential is attractive everywhere: $V(r) < 0$. In the Born approximation, what is the sign of $f_{\\text{B}}$ at $\\theta = 0$?', choices: ['Positive', 'Negative', 'Zero', 'It depends on the energy'], answer: 0, why: ['Right: $f_{\\text{B}}(0) = -\\frac{m}{2\\pi\\hbar^2}\\int V\\,\\dd^3r$, and the integral is negative.', 'That is the sign for a repulsive potential.', 'Only a potential whose volume integral vanishes gives zero.', 'At $\\theta = 0$, $q = 0$ at every energy, so the forward amplitude does not depend on energy.'], hints: ['At $q = 0$, $f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\int V\\,\\dd^3r$.'], solution: 'At $\\theta = 0$, $q = 0$ and $f_{\\text{B}}(0) = -\\dfrac{m}{2\\pi\\hbar^2}\\displaystyle\\int V\\,\\dd^3r$. For $V < 0$ the integral is negative, so $f_{\\text{B}}(0)$ is positive. A repulsive potential gives a negative forward amplitude, but the same $|f|^2$ if it is the mirror image.' },
      { id: 'p5', level: 2, type: 'multi', tag: 'Properties', prompt: 'Which statements about the first Born approximation for a real, central, short-range potential are true? Select all that apply.', choices: ['$f_{\\text{B}}$ is a real number at every angle.', 'Doubling the potential doubles $\\dd\\sigma/\\dd\\Omega$.', 'The Born cross section of $-V$ equals that of $V$.', '$f_{\\text{B}}$ depends on $k$ and $\\theta$ only through $q = 2k\\sin(\\theta/2)$.', 'At high energy, the Born $\\dd\\sigma/\\dd\\Omega$ at $\\theta = 0$ grows without limit.'], answer: [0, 2, 3], why: ['True: $\\int_0^\\infty rV(r)\\sin(qr)\\,\\dd r$ is real when $V$ is real.', 'False: $f_{\\text{B}}$ doubles, so $\\dd\\sigma/\\dd\\Omega = |f_{\\text{B}}|^2$ quadruples.', 'True: $f_{\\text{B}}$ only changes sign.', 'True: that is the central formula.', 'False: at $\\theta = 0$, $q = 0$ at every energy, so the forward value is fixed.'], hints: ['Look at the central formula $f_{\\text{B}} = -\\frac{2m}{\\hbar^2q}\\int_0^\\infty rV\\sin(qr)\\,\\dd r$ and ask what it depends on.'], solution: 'The first, third, and fourth are true. The formula $f_{\\text{B}} = -\\frac{2m}{\\hbar^2q}\\int_0^\\infty rV\\sin(qr)\\,\\dd r$ is real for real $V$, is linear in $V$ (so $-V$ gives $-f_{\\text{B}}$ and the same $|f|^2$, while $2V$ gives four times the cross section), and depends on $k$ and $\\theta$ only through $q$. Since $q = 0$ at $\\theta = 0$ for every $k$, the forward cross section does not change with energy.' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'A ramp well, forward', prompt: 'A weak well falls linearly to zero: $V(r) = -V_0(1 - r/R)$ for $r < R$, and $0$ beyond. Find the Born amplitude at $\\theta = 0$, in units of $mV_0R^3/\\hbar^2$.', answer: 0.16667, hints: ['At $\\theta = 0$, $f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\int V\\,\\dd^3r$, and for a central $V$, $\\int V\\,\\dd^3r = 4\\pi\\int_0^\\infty r^2V\\,\\dd r$.', '$\\int_0^R r^2(1 - r/R)\\,\\dd r = R^3/3 - R^3/4 = R^3/12$.'], solution: '$\\displaystyle\\int V\\,\\dd^3r = -4\\pi V_0\\int_0^R r^2\\Big(1 - \\frac{r}{R}\\Big)\\dd r = -4\\pi V_0\\,\\frac{R^3}{12} = -\\frac{\\pi V_0R^3}{3}$. So $f_{\\text{B}}(0) = -\\dfrac{m}{2\\pi\\hbar^2}\\cdot\\Big(-\\dfrac{\\pi V_0R^3}{3}\\Big) = \\dfrac{mV_0R^3}{6\\hbar^2}$, that is $\\tfrac16 = 0.167$ in these units. It is positive, as for any attractive potential.' },
      { id: 'p7', level: 2, type: 'expr', tag: 'A soft-edged well', prompt: 'A weak well with a soft edge is $V(r) = -V_0\\,\\dfrac{a^4}{(r^2 + a^2)^2}$. Use $\\displaystyle\\int_0^\\infty \\frac{r\\sin(qr)}{(r^2 + a^2)^2}\\,\\dd r = \\frac{\\pi q}{4a}\\,e^{-qa}$ to find $f_{\\text{B}}$. Enter it in units of $mV_0a^3/\\hbar^2$, in terms of `q` and `a`.', answer: 'pi/2*exp(-q*a)', vars: { q: [0.2, 3], a: [0.3, 2] }, placeholder: 'in terms of q and a', hints: ['$f_{\\text{B}} = -\\dfrac{2m}{\\hbar^2q}\\displaystyle\\int_0^\\infty rV(r)\\sin(qr)\\,\\dd r$, and $rV = -V_0a^4\\,r/(r^2 + a^2)^2$.', 'The two minus signs cancel, and so does the $q$.'], solution: '$f_{\\text{B}} = -\\dfrac{2m}{\\hbar^2q}\\,(-V_0a^4)\\,\\dfrac{\\pi q}{4a}\\,e^{-qa} = \\dfrac{mV_0a^3}{\\hbar^2}\\cdot\\dfrac{\\pi}{2}\\,e^{-qa}$. Forward, $f_{\\text{B}}(0) = \\frac{\\pi}{2}\\,mV_0a^3/\\hbar^2$, which matches $-\\frac{m}{2\\pi\\hbar^2}\\int V\\,\\dd^3r$, since $\\int V\\,\\dd^3r = -4\\pi V_0a^4\\int_0^\\infty \\frac{r^2\\,\\dd r}{(r^2 + a^2)^2} = -4\\pi V_0a^4\\cdot\\frac{\\pi}{4a} = -\\pi^2V_0a^3$. The cross section falls off as $e^{-2qa}$: a well with no sharp edge sends almost nothing to large $q$, and has no diffraction zeros.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'Where the hollow goes dark', prompt: 'A weak potential $V(r) = -V_0\\,(r/a)^2\\,e^{-r/a}$ has its strength in a shell around $r = 2a$. Using $\\displaystyle\\int_0^\\infty r^3e^{-r/a}\\sin(qr)\\,\\dd r = \\frac{24qa^5(1 - q^2a^2)}{(1 + q^2a^2)^4}$, find the scattering angle, in degrees, at which the Born $\\dd\\sigma/\\dd\\Omega$ vanishes when $ka = 1.5$.', answer: 38.94, units: '°', hints: ['$rV = -V_0\\,r^3e^{-r/a}/a^2$, so $f_{\\text{B}} \\propto (1 - q^2a^2)/(1 + q^2a^2)^4$.', 'The zero is at $qa = 1$. Then use $q = 2k\\sin(\\theta/2)$.'], solution: 'With $rV = -V_0r^3e^{-r/a}/a^2$, $f_{\\text{B}} = \\dfrac{2mV_0}{\\hbar^2qa^2}\\cdot\\dfrac{24qa^5(1 - q^2a^2)}{(1 + q^2a^2)^4} = \\dfrac{48mV_0a^3}{\\hbar^2}\\,\\dfrac{1 - q^2a^2}{(1 + q^2a^2)^4}$, which vanishes at $qa = 1$. Then $2ka\\sin(\\theta/2) = 1$, so $\\sin(\\theta/2) = 1/3$, $\\theta/2 = 19.47^\\circ$, and $\\theta = 38.9^\\circ$. The more the strength sits away from the center, the smaller the $q$ of the first zero: here $qa = 1$, against $qa = \\sqrt3$ for the shell $r\\,e^{-r/a}$ of Worked example 2.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Stretching a target', prompt: 'A potential is stretched by a factor $\\lambda$ without changing its depth: $V_\\lambda(\\vb r) = V(\\vb r/\\lambda)$. Show that its Born amplitude is $f_{\\text{B},\\lambda}(\\vb q) = \\lambda^3 f_{\\text{B}}(\\lambda\\vb q)$. Use this to explain why doubling a target’s size, at fixed energy, makes the forward cross section 64 times larger and the forward peak about half as wide in angle.', hints: ['In $\\int e^{-i\\vb q\\cdot\\vb r}V(\\vb r/\\lambda)\\,\\dd^3r$, substitute $\\vb r = \\lambda\\vb s$, so $\\dd^3r = \\lambda^3\\,\\dd^3s$.', 'Forward means $q = 0$; the peak ends roughly where the argument $\\lambda q$ reaches the value where $f_{\\text{B}}$ falls off.'], solution: 'Substitute $\\vb r = \\lambda\\vb s$, so that $\\dd^3r = \\lambda^3\\dd^3s$ and $\\vb q\\cdot\\vb r = (\\lambda\\vb q)\\cdot\\vb s$: $\\tilde V_\\lambda(\\vb q) = \\displaystyle\\int e^{-i\\vb q\\cdot\\vb r}V(\\vb r/\\lambda)\\,\\dd^3r = \\lambda^3\\int e^{-i(\\lambda\\vb q)\\cdot\\vb s}V(\\vb s)\\,\\dd^3s = \\lambda^3\\tilde V(\\lambda\\vb q)$. Multiplying by $-m/2\\pi\\hbar^2$ gives $f_{\\text{B},\\lambda}(\\vb q) = \\lambda^3 f_{\\text{B}}(\\lambda\\vb q)$.\n\nForward, $q = 0$, so $f_{\\text{B},\\lambda}(0) = \\lambda^3 f_{\\text{B}}(0)$, and the cross section, its square, grows by $\\lambda^6 = 64$ for $\\lambda = 2$: the volume integral of $V$ grows 8 times. Away from forward, $f_{\\text{B},\\lambda}$ at $q$ equals the original at $\\lambda q$, so every feature of the pattern (the end of the forward peak, each minimum) moves to a $q$ that is $\\lambda$ times smaller. At small angles $q \\approx k\\theta$, so at fixed $k$ the forward peak is $\\lambda = 2$ times narrower in angle.' }
    ],
    keyIdeas: [
      'Moving $V\\psi$ to the right-hand side turns the Schrödinger equation into the free wave equation with a source. The wave from a point source is the outgoing Green’s function $G = -e^{ikr}/4\\pi r$.',
      'Adding the waves from every source point gives an exact integral equation, $\\psi = e^{ikz} + \\frac{2m}{\\hbar^2}\\int G\\,V\\psi\\,\\dd^3r\'$, with the outgoing wave built in but $\\psi$ on both sides.',
      'Far away the rays are parallel, and $f = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb k\'\\cdot\\vb r}V\\psi\\,\\dd^3r$ exactly. For a weak potential, $\\psi \\approx e^{i\\vb k\\cdot\\vb r}$ inside, which gives the Born amplitude $f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\tilde V(\\vb q)$.',
      'The momentum transfer $\\vb q = \\vb k\' - \\vb k$ has length $q = 2k\\sin(\\theta/2)$, from $0$ forward to $2k$ backward. A target of size $R$ scatters strongly only while $qR \\lesssim 1$.',
      'For a central potential, $f_{\\text{B}} = -\\frac{2m}{\\hbar^2q}\\int_0^\\infty rV(r)\\sin(qr)\\,\\dd r$. It is real, linear in $V$, fixed at $\\theta = 0$, and the same in every direction for slow particles.'
    ],
    equations: [
      { label: 'Green’s function', tex: '\\big(\\nabla^2 + k^2\\big)G = \\delta^3(\\vb r), \\qquad G(\\vb r) = -\\frac{e^{ikr}}{4\\pi r}' },
      { label: 'Integral equation', tex: '\\psi(\\vb r) = e^{ikz} + \\frac{2m}{\\hbar^2}\\int G(\\vb r - \\vb r\')\\,V(\\vb r\')\\,\\psi(\\vb r\')\\,\\dd^3r\'' },
      { label: 'First Born approximation', tex: 'f_{\\text{B}} = -\\frac{m}{2\\pi\\hbar^2}\\int e^{-i\\vb q\\cdot\\vb r}\\,V(\\vb r)\\,\\dd^3r, \\qquad \\vb q = \\vb k\' - \\vb k' },
      { label: 'Momentum transfer', tex: 'q = 2k\\sin\\frac{\\theta}{2}' },
      { label: 'Central potential', tex: 'f_{\\text{B}}(\\theta) = -\\frac{2m}{\\hbar^2 q}\\int_0^\\infty r\\,V(r)\\sin(qr)\\,\\dd r' }
    ],
    terms: [
      { term: 'Green’s function', def: 'The response of a linear equation to a point source. For scattering, $G(\\vb r) = -e^{ikr}/4\\pi r$ solves $(\\nabla^2 + k^2)G = \\delta^3(\\vb r)$ with an outgoing wave.' },
      { term: 'Lippmann–Schwinger equation', def: 'The integral form of the scattering problem: the incident wave plus the waves radiated by $V\\psi$ from every point. It is equivalent to the Schrödinger equation with an outgoing scattered wave.' },
      { term: 'Born approximation', def: 'Solving the integral equation to first order in $V$, by replacing $\\psi$ inside the integral with the incident plane wave. The amplitude becomes a Fourier transform of the potential.' },
      { term: 'Momentum transfer', def: 'The change in wave vector $\\vb q = \\vb k\' - \\vb k$, of length $2k\\sin(\\theta/2)$ for elastic scattering. $\\hbar\\vb q$ is the momentum the particle receives from the target.' },
      { term: 'Fourier transform of a potential', def: 'In this unit, $\\tilde V(\\vb q) = \\int e^{-i\\vb q\\cdot\\vb r}V(\\vb r)\\,\\dd^3r$, without the $1/\\sqrt{2\\pi}$ factors of Lesson M5.3.' }
    ],
    further: [
      'The approximation is named for Max Born, who introduced it in 1926 in the same papers that gave the wave function its probability meaning.',
      'Putting the Born wave back under the integral gives the second Born approximation. It is the first order at which the amplitude gains the imaginary part that the optical theorem of Lesson 7.3 requires.'
    ]
  });

  // =====================================================================================
  // 7.5  Yukawa, Coulomb, and Rutherford
  // =====================================================================================
  QM.lesson({
    id: 'q7l5',
    title: 'Yukawa, Coulomb, and Rutherford',
    hook: 'A screened potential, its long-range limit, and the formula that discovered the nucleus.',
    objectives: [
      'Compute the Born amplitude of the Yukawa potential, $f_{\\text{B}} = -\\frac{2m\\beta}{\\hbar^2}\\frac{1}{\\mu^2 + q^2}$, and read its angular pattern.',
      'Take the Coulomb limit to obtain Rutherford’s formula, and explain why it agrees with the classical and exact results.',
      'Describe how electrons screen a nucleus, and judge the Born approximation with $|V_0|a/\\hbar v \\ll 1$, $m|V_0|a^2/\\hbar^2 \\ll 1$, and $Z_1Z_2\\alpha c/v \\ll 1$.'
    ],
    lecture: [
      {
        show: { type: 'title', kicker: 'Unit 7 · Lesson 7.5', title: 'Yukawa, Coulomb, and Rutherford', sub: 'A screened potential, its long-range limit, and the formula that found the nucleus' },
        say: ['In the last lesson, the Born approximation turned scattering into a Fourier transform.', 'Now we apply it to a Coulomb force softened at large distances. Its limit is Rutherford’s formula, the formula that discovered the atomic nucleus.']
      },
      {
        show: { type: 'bullets', title: 'The plan for this lesson', numbered: true, offset: 1, items: ['The Yukawa potential: a Coulomb force with a finite range', 'Its Born amplitude, step by step', 'The Coulomb limit: Rutherford’s formula, and its history', 'Screening by an atom’s electrons', 'When the Born approximation can be trusted'] },
        say: ['Here is the plan.', 'First, the Yukawa potential, a Coulomb force with a finite range.', 'We compute its Born amplitude, one step at a time.', 'Letting the range grow gives the Coulomb potential and Rutherford’s formula, with some history.', 'Then screening: what an atom’s electrons do to the nucleus’s field.', 'And finally, when the Born approximation can be trusted, tested against exact results.'],
        hold: 1
      },
      {
        section: 'The Yukawa potential',
        show: {
          type: 'canvas', title: 'The Yukawa potential',
          draw(g, s) {
            const c = g.c;
            const F = g.frame(150, 190, 560, 390, [0, 5], [0, 4]);
            g.grid(F, { yticks: [0, 1, 2, 3, 4], ylabels: false, xticks: [0, 1, 2, 3, 4, 5] });
            g.text('r (units of 1/μ₀)', F.x + F.w, F.y + F.h + 44, { font: 'heading', size: 17, color: c.fg2, align: 'right' });
            g.text('V(r)/β', F.x, F.y - 22, { font: 'heading', size: 18, color: c.fg2 });
            g.fn(F, r => 1 / Math.max(r, 1e-3), { color: c.fg3, width: 2.5, from: 0.2 });
            g.tex('cl', '\\text{Coulomb } \\beta/r', F.X(2.2), F.Y(0.62), { size: 22, color: c.fg2, anchor: 'w' });
            const mu = s.cue < 3 ? 1 : 1 - 0.95 * ramp(s, 3, 0.3, 3.0);
            g.fn(F, r => Math.exp(-mu * r) / Math.max(r, 1e-3), { color: c.purple, width: 3, from: 0.2, upto: ramp(s, 0, 0.2, 1.0) });
            const a1 = g.alpha(s, 1);
            if (a1 > 0 && mu > 0.2) {
              g.vline(F, 1 / mu, { color: c.gold, width: 2, alpha: a1 });
              g.tex('rg', '1/\\mu', F.X(1 / mu) + 10, F.Y(3.6), { size: 24, color: c.gold, anchor: 'w', alpha: a1 });
            }
            g.tex('f0', 'V(r) = \\beta\\,\\frac{e^{-\\mu r}}{r}', 790, 240, { size: 34, anchor: 'w', color: c.purple, alpha: g.alpha(s, 0) });
            g.md('f1', 'range $1/\\mu$: beyond a few ranges, $V$ is negligible', 790, 310, { size: 22, width: 400, anchor: 'w', color: c.fg2, alpha: a1 });
            g.md('f2', '**Yukawa, 1935:** a force carried by a particle of mass $M$ has range about $\\hbar/Mc$.', 790, 400, { size: 22, width: 400, anchor: 'w', color: c.fg, alpha: g.alpha(s, 2) });
            g.tex('f3', '\\mu \\to 0: \\quad V \\to \\frac{\\beta}{r}', 790, 500, { size: 32, anchor: 'w', color: c.gold, alpha: g.alpha(s, 3) });
            g.text('μ = ' + mu.toFixed(2) + ' μ₀', 790, 560, { font: 'mono', size: 20, color: c.gold, alpha: g.alpha(s, 3) });
          }
        },
        say: ['The Yukawa potential is beta e to the minus mu r, over r. Close in, it is the Coulomb potential, beta over r.', 'Farther out, the exponential cuts it off. The distance one over mu is its range: beyond a few ranges, the potential is negligible.', 'Hideki Yukawa proposed it in 1935 for the force between protons and neutrons. A force carried by a particle of mass capital M reaches about h-bar over capital M c, so he predicted a new particle, found in 1947: the pion.', 'It also models a nucleus screened by its electrons. And as mu goes to zero, the range grows without limit, and the Yukawa potential becomes the Coulomb potential.']
      },
      {
        section: 'The Born amplitude',
        show: {
          type: 'eq', title: 'The Yukawa amplitude, step by step', size: 'sm',
          lines: [
            { tex: 'f_{\\text{B}} = -\\frac{2m}{\\hbar^2q}\\int_0^\\infty r\\,\\frac{\\beta e^{-\\mu r}}{r}\\,\\sin(qr)\\,\\dd r = -\\frac{2m\\beta}{\\hbar^2q}\\int_0^\\infty e^{-\\mu r}\\sin(qr)\\,\\dd r', note: 'the central formula of Lesson 7.4; the $r$ cancels', at: 1 },
            { tex: '\\int_0^\\infty e^{-\\mu r}\\sin(qr)\\,\\dd r = \\operatorname{Im}\\int_0^\\infty e^{-(\\mu - iq)r}\\,\\dd r = \\operatorname{Im}\\frac{1}{\\mu - iq}', note: '$\\sin x = \\operatorname{Im} e^{ix}$; integrate the exponential', at: 2 },
            { tex: '\\frac{1}{\\mu - iq} = \\frac{\\mu + iq}{\\mu^2 + q^2} \\quad\\Longrightarrow\\quad \\operatorname{Im}\\frac{1}{\\mu - iq} = \\frac{q}{\\mu^2 + q^2}', note: 'multiply top and bottom by the conjugate (Lesson M1.2)', at: 3 },
            { tex: 'f_{\\text{B}} = -\\frac{2m\\beta}{\\hbar^2}\\,\\frac{1}{\\mu^2 + q^2}', note: 'the $q$ cancels', at: 4, box: true }
          ]
        },
        say: ['Now its Born amplitude, from the central formula of the last lesson.', 'Put in V. The r in front cancels the one over r of the potential, leaving the integral of e to the minus mu r, times sine q r.', 'Write sine q r as the imaginary part of e to the i q r. The exponentials combine into e to the minus, mu minus i q, times r, whose integral from zero to infinity is one over mu minus i q.', 'Make the bottom real by multiplying top and bottom by the conjugate, mu plus i q. The imaginary part is q over mu squared plus q squared.', 'That q cancels the one over q in front. The Yukawa amplitude is minus two m beta over h-bar squared, times one over mu squared plus q squared.'],
        hold: 1.5
      },
      {
        show: {
          type: 'eq', title: 'The Yukawa cross section',
          lines: [
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{2m\\beta}{\\hbar^2}\\Big)^2\\frac{1}{\\big(\\mu^2 + q^2\\big)^2}', at: 0 },
            { tex: '= \\Big(\\frac{2m\\beta}{\\hbar^2}\\Big)^2\\frac{1}{\\big(\\mu^2 + 4k^2\\sin^2\\frac{\\theta}{2}\\big)^2}', note: '$q = 2k\\sin(\\theta/2)$', at: 1, box: true },
            { tex: '\\theta = 0: \\quad \\Big(\\frac{2m\\beta}{\\hbar^2\\mu^2}\\Big)^2, \\qquad \\text{peak width } \\theta \\approx \\frac{\\mu}{k}', note: 'finite: the range cuts off small $q$', at: 2 }
          ]
        },
        say: ['The cross section is the square of the amplitude.', 'With q equal to two k sine of theta over two, the angle enters through one smooth denominator.', 'Straight ahead, q is zero and the cross section is finite, fixed by the range. The forward peak ends where q reaches mu, at an angle of about mu over k: a short range gives a broad pattern.'],
        hold: 1,
        ask: { q: 'At fixed beam energy, you halve the range of a Yukawa potential (double $\\mu$) and keep $\\beta$. What happens to the Born $\\dd\\sigma/\\dd\\Omega$ at $\\theta = 0$?', choices: ['It halves', 'It falls by a factor of 4', 'It falls by a factor of 16', 'It does not change'], answer: 2, explain: 'Forward, $\\dd\\sigma/\\dd\\Omega = (2m\\beta/\\hbar^2)^2/\\mu^4$, so doubling $\\mu$ divides it by $2^4 = 16$. A shorter range has a smaller volume integral of $V$, and the forward amplitude is set by that integral.' }
      },
      {
        section: 'The Coulomb limit',
        show: {
          type: 'eq', title: 'The Coulomb limit: Rutherford’s formula',
          lines: [
            { tex: '\\mu \\to 0: \\quad \\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{2m\\beta}{\\hbar^2}\\Big)^2\\frac{1}{16k^4\\sin^4(\\theta/2)}', note: '$\\beta = Z_1Z_2e^2/4\\pi\\epsilon_0$', at: 1 },
            { tex: '\\Big(\\frac{2m\\beta}{\\hbar^2}\\Big)^2\\frac{1}{16k^4} = \\frac{4m^2\\beta^2}{\\hbar^4}\\cdot\\frac{\\hbar^4}{16\\cdot 4m^2E^2} = \\Big(\\frac{\\beta}{4E}\\Big)^2', note: 'from $k^2 = 2mE/\\hbar^2$', at: 2 },
            { tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{\\beta}{4E}\\Big)^2\\frac{1}{\\sin^4(\\theta/2)}', note: 'Rutherford’s formula, with no $\\hbar$ left', at: 3, box: true },
            { tex: '\\Big(\\frac{\\dd\\sigma}{\\dd\\Omega}\\Big)_{\\text{Born}} = \\Big(\\frac{\\dd\\sigma}{\\dd\\Omega}\\Big)_{\\text{classical}} = \\Big(\\frac{\\dd\\sigma}{\\dd\\Omega}\\Big)_{\\text{exact}}', note: 'a coincidence of the $1/r$ potential', at: 4, size: 28 }
          ]
        },
        say: ['Now let the range grow without limit, by sending mu to zero. The Yukawa potential becomes the Coulomb potential, beta over r, with beta set by the two charges.', 'The mu squared drops out of the denominator, leaving sixteen k to the fourth, times sine to the fourth of theta over two.', 'Replace k to the fourth using E equals h-bar squared k squared over two m. Every h-bar and every m cancels, leaving beta over four E, squared.', 'This is Rutherford’s formula, exactly as Lesson 7.1 found it from classical orbits. Planck’s constant has dropped out entirely.', 'So for the Coulomb force, Born, classical orbits, and an exact quantum solution beyond this course all agree. The exact amplitude differs from Born’s only by a phase, invisible in the cross section.'],
        hold: 1.5
      },
      {
        section: 'History',
        show: {
          type: 'cards', title: 'The formula that found the nucleus', cols: 3,
          cards: [
            { k: '1909', head: 'Geiger and Marsden', body: 'Alpha particles fired at thin metal foils: a few bounce back. A positive charge spread through the whole atom could never do that.', at: 1 },
            { k: '1911', head: 'Rutherford', body: 'The positive charge sits in a tiny, heavy nucleus. Classical orbits around it give the $1/\\sin^4(\\theta/2)$ law.', at: 2 },
            { k: '1913', head: 'The test', body: 'Geiger and Marsden count alpha particles scattered by gold and silver foils at angles from $5^\\circ$ to $150^\\circ$. The law holds throughout.', at: 3, accent: true }
          ]
        },
        say: ['This formula has a famous history.', 'In 1909, Hans Geiger and Ernest Marsden fired alpha particles at thin metal foils, and found that a few bounced back. If the atom’s positive charge were spread through its whole volume, that could never happen.', 'In 1911, Ernest Rutherford explained it: the positive charge sits in a tiny, heavy nucleus. From classical orbits around it, he derived this formula.', 'In 1913, Geiger and Marsden counted alpha particles scattered by gold and silver foils at angles from five to one hundred fifty degrees. The one over sine to the fourth law held throughout.']
      },
      {
        section: 'Screening',
        show: {
          type: 'sim', title: 'Screening: from Yukawa to Rutherford', sim: 'born',
          config: { pot: 'yukawa', k: 1.5, g: 0.3, theta: 30, R: 0.4, ruth: true, qMax: 4, rMax: 6, ylog: [-3, 3.5], fmax: 2.4, drive: (T, s) => ({ R: s.cue < 1 ? 0.4 * Math.pow(3, QM.u.easeInOut((s.cueP - 0.5) / 0.45)) : s.cue < 2 ? 1.2 : 1.2 * Math.pow(8 / 1.2, QM.u.easeInOut(s.cueP * 1.15)) }) }
        },
        say: ['Here is the Yukawa cross section on a log scale, with Rutherford’s curve in gray. Watch the range R, which is one over mu, grow.', 'At large angles, where q is much larger than mu, the two already agree. The cutoff matters only at small angles, where q drops below mu and the purple curve levels off.', 'As the range grows, the flat part retreats toward zero angle and the curve climbs onto Rutherford’s. An atom’s electrons screen its nucleus in just this way, with a range near the size of the atom.'],
        hold: 1
      },
      {
        section: 'When Born works',
        show: {
          type: 'eq', title: 'Fast particles: a small extra phase', size: 'sm',
          lines: [
            { tex: 'k_{\\text{in}} = \\frac{\\sqrt{2m(E - V_0)}}{\\hbar} = k\\sqrt{1 - \\frac{V_0}{E}}', note: 'the local wave number, inside a region where $V = V_0$', at: 1 },
            { tex: '\\approx k\\Big(1 - \\frac{V_0}{2E}\\Big)', note: 'fast: $|V_0| \\ll E$; Taylor: $\\sqrt{1 - x} \\approx 1 - \\tfrac{x}{2}$', at: 2 },
            { tex: '(k - k_{\\text{in}})\\,a \\approx \\frac{kV_0}{2E}\\,a = \\frac{V_0\\,a}{\\hbar v}', note: 'the extra phase across a target of size $a$; $E = \\tfrac12mv^2$, $\\hbar k = mv$', at: 3 },
            { tex: '\\frac{|V_0|\\,a}{\\hbar v} \\ll 1', note: 'the Born condition for fast particles', at: 4, box: true }
          ]
        },
        say: ['When can we trust the Born approximation? It assumed that inside the target, the wave is nearly the incident plane wave.', 'Where the potential is V zero, the local wave number is root two m, E minus V zero, over h-bar.', 'For a fast particle, V zero is small next to E, and the Taylor expansion of the square root gives k times one minus V zero over two E.', 'Across a target of size a, the wave gains an extra phase, k V zero over two E, times a. Since E is one half m v squared and h-bar k is m v, that is V zero a over h-bar v.', 'The wave is barely changed only if that phase is small. In words: the potential must act for too short a time, a over v, to turn the wave.'],
        hold: 1
      },
      {
        show: {
          type: 'cards', title: 'Two tests, and the Coulomb case', cols: 3,
          cards: [
            { k: '01 · Slow particles', head: 'Far too weak to bind', tex: '\\frac{m|V_0|\\,a^2}{\\hbar^2} \\ll 1', texSize: 28, body: 'A square well of depth $V_0$ and radius $a$ first binds when this ratio reaches $\\pi^2/8 \\approx 1.2$.', at: 1 },
            { k: '02 · Fast particles', head: 'Little extra phase', tex: '\\frac{|V_0|\\,a}{\\hbar v} \\ll 1', texSize: 28, body: 'Faster particles make the Born approximation better.', at: 2 },
            { k: '03 · Charges', head: 'The Coulomb test', tex: 'Z_1Z_2\\,\\alpha\\,\\frac{c}{v} \\ll 1', texSize: 28, body: 'Here $|V_0|a$ becomes $\\beta = Z_1Z_2e^2/4\\pi\\epsilon_0$, and $\\alpha = e^2/4\\pi\\epsilon_0\\hbar c \\approx 1/137$.', at: 3, accent: true }
          ]
        },
        say: ['So there are two tests, one for each end of the energy range.', 'For slow particles, the potential must be far too weak to bind anything: m V zero a squared over h-bar squared much less than one. A square well first binds when that number reaches about one point two.', 'For fast particles, the extra phase, V zero a over h-bar v, must be small.', 'For charges, V zero times a becomes beta, and the test reads Z one Z two, times the fine-structure constant, times c over v, much less than one: fast, light projectiles on light nuclei.'],
        ask: { q: 'Which of these beams can the Born approximation describe well?', choices: ['10 keV electrons on hydrogen ($Z = 1$)', '5 MeV alpha particles on gold ($Z_1Z_2 = 158$)', '1 eV electrons on hydrogen', '1 MeV protons on lead ($Z_1Z_2 = 82$)'], answer: 0, explain: 'For 10 keV electrons, $v/c \\approx 0.20$, so $Z_1Z_2\\alpha c/v \\approx 0.04$: small. The others give about $22$, $3.7$, and $13$. Rutherford’s alpha particles were far from the Born regime; his formula is right anyway because, for the Coulomb force alone, Born and exact agree.' }
      },
      {
        show: {
          type: 'eq', title: 'Born or classical? One number decides',
          lines: [
            { tex: 'r_{\\min} = \\frac{\\beta}{E} = \\frac{2\\beta}{mv^2}', note: 'head-on: all the kinetic energy becomes potential energy', at: 1 },
            { tex: '\\eta \\equiv \\frac{\\beta}{\\hbar v} = \\frac{mv}{\\hbar}\\cdot\\frac{\\beta}{mv^2} = \\frac{k\\,r_{\\min}}{2}', note: 'use $\\hbar k = mv$', at: 2 },
            { tex: '\\eta \\ll 1: \\text{ the Born regime}, \\qquad \\eta \\gg 1: \\text{ classical orbits}', at: 3, box: true }
          ]
        },
        say: ['For charges, the test number has a simple picture.', 'Head on, a projectile stops where all its kinetic energy has become potential energy: at r min equals beta over E.', 'Call the test number eta: beta over h-bar v. Since h-bar k equals m v, eta is k times r min, over two. It compares the closest approach with the wavelength.', 'Small eta means the wave is longer than the region of strong force: the Born regime. Large eta means many wavelengths fit, and classical orbits work. Rutherford’s alpha particles had eta near twenty.'],
        hold: 1
      },
      {
        show: {
          type: 'canvas', title: 'Born against the exact answer',
          setup(g) {
            const X = Y(), n = 240, xs = [], cur = { we: [], wb: [], se: [], sb: [] };
            for (let i = 0; i < n; i++) {
              const ka = 0.05 + 11.95 * i / (n - 1); xs.push(ka);
              const L = X.lmaxFor(ka);
              cur.we.push(Math.log10(X.sigmaParts(X.shiftsWell(ka, 0.3, L), ka).total)); cur.wb.push(Math.log10(X.bornSigma('sphere', 0.045, 1, ka) / PI));
              cur.se.push(Math.log10(X.sigmaParts(X.shiftsWell(ka, 3.0, L), ka).total)); cur.sb.push(Math.log10(X.bornSigma('sphere', 4.5, 1, ka) / PI));
            }
            g.state.xs = xs; g.state.cur = cur;
          },
          draw(g, s) {
            const c = g.c, st = g.state, X = Y();
            const F = g.frame(170, 185, 930, 400, [0, 12], [-5, 2]);
            g.grid(F, { yticks: [-5, -4, -3, -2, -1, 0, 1, 2], fmtY: v => X.pow10(v), xticks: [0, 2, 4, 6, 8, 10, 12], zero: false });
            g.text('σ / πa²', F.x - 50, F.y - 26, { font: 'mono', size: 18, color: c.fg2 });
            g.text('ka', F.x + F.w + 16, F.Y(-5), { font: 'mono', size: 18, color: c.fg2 });
            const aW = g.alpha(s, 0, 0.8), aS = g.alpha(s, 2, 0.8), dimW = s.cue >= 2 ? 0.45 : 1;
            g.path(F, st.xs, st.cur.we, { color: c.purple, width: 4, alpha: aW * dimW });
            g.path(F, st.xs, st.cur.wb, { color: c.gold, width: 2, alpha: aW * dimW });
            if (s.cue >= 2) {
              const up = g.U.easeInOut((s.T - s.cues[2]) / 1.6);
              g.path(F, st.xs, st.cur.se, { color: c.purple, width: 4, alpha: aS, upto: up });
              g.path(F, st.xs, st.cur.sb, { color: c.gold, width: 2, alpha: aS, upto: up });
            }
            g.md('wl', 'weak well, $z_0 = 0.3$', F.X(3.2), F.Y(-2.0), { size: 22, color: c.fg2, alpha: aW * (s.cue >= 2 ? 0.6 : 1), anchor: 'w' });
            g.md('sl', 'strong well, $z_0 = 3$, one bound state', F.X(5.5), F.Y(1.05), { size: 22, color: c.fg2, alpha: aS, anchor: 'w' });
            g.text('thick purple: exact, from partial waves', F.x + F.w - 10, F.Y(-1.45), { font: 'mono', size: 16, color: c.purple, align: 'right' });
            g.text('thin gold: first Born', F.x + F.w - 10, F.Y(-1.85), { font: 'mono', size: 16, color: c.gold, align: 'right' });
            g.md('cap', 'Attractive square well of radius $a$, with strength $z_0 = a\\sqrt{2mV_0}/\\hbar$.', 640, 640, { size: 22, color: c.fg2 });
          }
        },
        say: ['Here is the test for an attractive square well. Thick purple curves are exact, from the partial waves of Lesson 7.3, and thin gold curves are the Born approximation.', 'For a weak well, the two agree at every energy.', 'For a well strong enough to bind, Born misses badly at low energy, resonances and all. But the curves merge at high energy, as the fast-particle test predicts.'],
        hold: 1
      },
      {
        show: {
          type: 'bullets', title: 'Recap', offset: 1,
          items: [
            'Yukawa: $f_{\\text{B}} = -\\frac{2m\\beta}{\\hbar^2}\\frac{1}{\\mu^2 + q^2}$, finite in every direction, with a forward peak about $\\mu/k$ wide.',
            'As $\\mu \\to 0$: Rutherford’s $(\\beta/4E)^2/\\sin^4(\\theta/2)$, the same as the classical and exact results.',
            'An atom’s electrons screen its nucleus, cutting the Coulomb cross section off below $q \\approx \\mu$.',
            'Trust Born for weak potentials or fast particles: $|V_0|a/\\hbar v \\ll 1$, or $Z_1Z_2\\alpha c/v \\ll 1$ for charges.'
          ]
        },
        say: ['To recap.', 'The Yukawa potential has a Born amplitude proportional to one over mu squared plus q squared, finite in every direction.', 'Letting its range grow gives Rutherford’s formula, the same result that classical orbits and an exact solution give.', 'An atom’s electrons screen its nucleus, cutting the cross section off at small angles.', 'And the Born approximation can be trusted for weak potentials or fast particles. That completes scattering. Unit 8 turns to what quantum mechanics means, starting with entanglement.']
      }
    ],
    explore: [
      {
        sim: 'born', title: 'Yukawa, Rutherford, and validity',
        config: { pot: 'yukawa', R: 1, k: 1.5, theta: 60, g: 0.15, ruth: true },
        intro: 'Units: $\\hbar = m = 1$. The Yukawa potential here is $g\\,e^{-r/R}/r$, so its range is $R = 1/\\mu$ and $\\beta = g$. Top left is the Born $\\dd\\sigma/\\dd\\Omega$ on a log scale, with Rutherford’s formula for the same $g$ in gray. The readouts include the **Rutherford ratio**, $\\big(q^2/(\\mu^2 + q^2)\\big)^2$, and the **Born check** $|\\psi_1(0)|$, the size of the first correction to the wave at the center of the target.',
        tasks: [
          'With $R = 1$ and $k = 1.5$, predict the Born $\\dd\\sigma/\\dd\\Omega$ at $\\theta = 0$ from $(2g/\\mu^2)^2$ (here $m = \\hbar = 1$). Then move the marker to $0^\\circ$ and check.',
          'Raise $R$ from 0.5 to 6. Does the purple curve join the gray one first at small angles or at large ones? Predict, then set $R = 2$ and find the angle where the **Rutherford ratio** is 0.5. Compare with the prediction $q = 1.554\\,\\mu$.',
          'Set $R = 2$ and double $k$ from 1.5 to 3. Predict how the angle of the screening knee moves, then check it.',
          'Validity: set $g = 0.4$ and $R = 1$. Predict whether the **Born check** grows or shrinks as $k$ rises from 0.2 to 4, then find the $k$ at which it drops below 0.3.'
        ]
      }
    ],
    examples: [
      {
        title: 'Fast electrons on a screened nucleus',
        prompt: 'Electrons with kinetic energy $5.00$ keV scatter from helium atoms. Model what a fast electron sees as a Yukawa potential, $V(r) = \\beta\\,e^{-r/R}/r$, with $\\beta = -2e^2/4\\pi\\epsilon_0$ (a nucleus of charge $2e$ attracting an electron) and a range $R = 1/\\mu = 0.30$ Å, about the size of the atom. Find the angle below which the screening matters and $\\dd\\sigma/\\dd\\Omega$ at $10^\\circ$, and check whether the Born approximation can be trusted. Use $\\hbar c = 1973$ eV·Å, $m_ec^2 = 511.0$ keV, $e^2/4\\pi\\epsilon_0 = 14.40$ eV·Å, and $\\alpha = 1/137.0$.',
        steps: [
          '**Wave number.** $k = \\sqrt{2m_ec^2E}/\\hbar c = \\sqrt{2(511.0\\times10^{3})(5000)}\\ \\text{eV}/1973\\ \\text{eV·Å} = 71\\,480/1973 = 36.2\\ \\text{Å}^{-1}$.',
          '**The edge of the forward peak.** Screening matters where $q$ drops below $\\mu = 1/R = 3.33\\ \\text{Å}^{-1}$. Setting $2k\\sin(\\theta/2) = \\mu$ gives $\\sin(\\theta/2) = 3.33/72.5 = 0.046$, so $\\theta = 5.3^\\circ$.',
          '**The momentum transfer at $10^\\circ$.** $q = 2k\\sin 5^\\circ = 72.5 \\times 0.0872 = 6.32\\ \\text{Å}^{-1}$, so $qR = 1.89$: past the edge, but not far past it.',
          '**The screening factor.** Divide the Yukawa cross section by its $\\mu \\to 0$ limit, Rutherford’s: $\\dfrac{q^4}{(\\mu^2 + q^2)^2} = \\Big(\\dfrac{q^2R^2}{1 + q^2R^2}\\Big)^2 = \\Big(\\dfrac{3.59}{4.59}\\Big)^2 = 0.61$.',
          '**Rutherford’s value.** The sign of $\\beta$ does not matter, since it is squared. With $|\\beta| = 2 \\times 14.40 = 28.80$ eV·Å, $|\\beta|/4E = 28.80/20\\,000 = 1.44\\times10^{-3}$ Å, and $\\sin^4 5^\\circ = 5.77\\times10^{-5}$, so $\\dd\\sigma/\\dd\\Omega = (1.44\\times10^{-3})^2/(5.77\\times10^{-5}) = 0.0359\\ \\text{Å}^2/\\text{sr}$ for a bare nucleus.',
          '**Screened.** $\\dd\\sigma/\\dd\\Omega = 0.61 \\times 0.0359 = 0.022\\ \\text{Å}^2/\\text{sr}$, which is $2.2\\times10^{-22}\\ \\text{m}^2/\\text{sr}$.',
          '**Can Born be trusted?** $v/c = \\sqrt{2E/m_ec^2} = \\sqrt{10/511} = 0.140$, so $\\eta = Z_1Z_2\\alpha c/v = (1)(2)/(137.0 \\times 0.140) = 0.10$. That is small, so the Born approximation is good here, to roughly ten percent.'
        ],
        takeaway: 'Find $qR$ first: it tells you at once whether screening matters at a given angle. For a charged target, $\\eta = Z_1Z_2\\alpha c/v$ decides whether the Born approximation can be trusted.'
      },
      {
        title: 'Measuring the range of a force',
        prompt: 'Fast particles with $k = 2.0\\ \\text{fm}^{-1}$ scatter from a target modeled by a weak Yukawa potential. The measured cross section at $10^\\circ$ is $4.0$ times that at $30^\\circ$. Find the range $1/\\mu$, and compare with what a pure Coulomb force would give.',
        steps: [
          '**Momentum transfers.** $q_1 = 2k\\sin 5^\\circ = 4.0 \\times 0.08716 = 0.3486\\ \\text{fm}^{-1}$ and $q_2 = 2k\\sin 15^\\circ = 4.0 \\times 0.2588 = 1.0353\\ \\text{fm}^{-1}$.',
          '**The ratio.** Only the denominator depends on angle, so $\\dfrac{\\dd\\sigma/\\dd\\Omega(10^\\circ)}{\\dd\\sigma/\\dd\\Omega(30^\\circ)} = \\Big(\\dfrac{\\mu^2 + q_2^2}{\\mu^2 + q_1^2}\\Big)^2 = 4.0$.',
          '**Take the square root.** $\\mu^2 + q_2^2 = 2(\\mu^2 + q_1^2)$, so $\\mu^2 = q_2^2 - 2q_1^2 = 1.0718 - 0.2430 = 0.8288\\ \\text{fm}^{-2}$.',
          '**The range.** $\\mu = 0.910\\ \\text{fm}^{-1}$, so $1/\\mu = 1.10$ fm.',
          '**Compare with Coulomb.** With $\\mu = 0$ the ratio would be $\\big(\\sin 15^\\circ/\\sin 5^\\circ\\big)^4 = 77.8$. The measured ratio of only 4 shows that the force dies off within about a femtometer.',
          '**Interpret.** A range near $1$ fm is what Yukawa’s argument predicts for a force carried by a particle with $Mc^2 \\approx \\hbar c/(1.1\\ \\text{fm}) = 180$ MeV, close to the pion’s $140$ MeV.'
        ],
        takeaway: 'Ratios of cross sections at two angles cancel the unknown strength $\\beta$ and leave the range. The flatter the forward peak, the shorter the range of the force.'
      }
    ],
    problems: [
      { id: 'p1', level: 1, type: 'numeric', tag: 'How short is short range', prompt: 'A Yukawa potential $\\beta e^{-\\mu r}/r$ and a Coulomb potential $\\beta/r$ have the same strength $\\beta$. At what distance has the Yukawa potential fallen to 1 percent of the Coulomb one? Give the distance in units of the range $1/\\mu$, that is, the value of $\\mu r$.', answer: 4.605, hints: ['Divide the two potentials: the $\\beta/r$ cancels, leaving $e^{-\\mu r}$.'], solution: 'The ratio is $\\dfrac{\\beta e^{-\\mu r}/r}{\\beta/r} = e^{-\\mu r}$. Setting $e^{-\\mu r} = 0.01$ gives $\\mu r = \\ln 100 = 4.61$. So at about five ranges the cutoff has removed 99 percent of the Coulomb potential: beyond a few ranges, $V$ is negligible. For the nuclear force carried by the pion, with range $\\hbar/Mc = 197.3\\ \\text{MeV·fm}/139.6\\ \\text{MeV} = 1.41$ fm, that is about $6.5$ fm.' },
      { id: 'p2', level: 1, type: 'numeric', tag: 'Alpha against proton', prompt: 'An alpha particle ($Z = 2$) and a proton ($Z = 1$) with the same kinetic energy scatter from the same nucleus. At the same angle, how many times larger is the Rutherford $\\dd\\sigma/\\dd\\Omega$ for the alpha particle?', answer: 4, tolAbs: 0.01, hints: ['$\\dd\\sigma/\\dd\\Omega \\propto (\\beta/4E)^2$, and $\\beta \\propto Z_1Z_2$.'], solution: '$\\beta$ doubles, and the cross section goes as $\\beta^2$, so it is $2^2 = 4$ times larger. The masses do not enter Rutherford’s formula, only the charges and the kinetic energy.' },
      { id: 'p3', level: 1, type: 'choice', tag: 'What leaves it unchanged', prompt: 'Which change leaves the Rutherford $\\dd\\sigma/\\dd\\Omega$ at $30^\\circ$ unchanged?', choices: ['Doubling both charges', 'Doubling the beam energy and doubling one charge', 'Doubling the beam energy', 'Halving the target’s charge'], answer: 1, why: ['That multiplies $\\beta$ by 4 and the cross section by 16.', 'Right: $\\beta/E$ is unchanged, and so is $(\\beta/4E)^2$.', 'That divides the cross section by 4.', 'That divides the cross section by 4.'], hints: ['Rutherford’s formula depends on the charges and energy only through $\\beta/E$.'], solution: 'The formula depends on charges and energy only through $\\beta/4E$, with $\\beta \\propto Z_1Z_2$. Doubling one charge doubles $\\beta$; doubling the energy doubles $E$; together they leave $\\beta/E$, and the cross section at every angle, unchanged.' },
      { id: 'p4', level: 1, type: 'numeric', tag: 'Down from the forward value', prompt: 'For a Yukawa potential in the Born approximation, by what factor is $\\dd\\sigma/\\dd\\Omega$ at $\\theta = 0$ larger than at the angle where $q = \\mu$?', answer: 4, tolAbs: 0.01, hints: ['$\\dd\\sigma/\\dd\\Omega \\propto 1/(\\mu^2 + q^2)^2$.'], solution: 'Forward, the denominator is $\\mu^4$; at $q = \\mu$ it is $(2\\mu^2)^2 = 4\\mu^4$. So the forward value is $4$ times larger. The point $q = \\mu$ marks the edge of the forward peak.' },
      { id: 'p5', level: 2, type: 'numeric', tag: 'A Coulomb test', prompt: 'Electrons of kinetic energy $50$ keV scatter from carbon nuclei ($Z = 6$). Using $\\tfrac12mv^2$ with $m_ec^2 = 511$ keV and $\\alpha = 1/137.0$, find $Z\\alpha c/v$.', answer: 0.0990, units: '', hints: ['$v/c = \\sqrt{2E/m_ec^2}$.', 'Then $Z\\alpha c/v = 6/(137.0 \\times v/c)$.'], solution: '$v/c = \\sqrt{2(50)/511} = 0.442$, so $Z\\alpha c/v = 6/(137.0 \\times 0.442) = 0.099$. Small, so the Born approximation is reasonable here, to about ten percent. (At this energy a relativistic treatment gives $v/c = 0.41$ and a value near $0.11$.)' },
      { id: 'p6', level: 2, type: 'numeric', tag: 'Rutherford in barns', prompt: 'Protons of kinetic energy $4.0$ MeV scatter from copper ($Z = 29$). Find the Rutherford $\\dd\\sigma/\\dd\\Omega$ at $60^\\circ$, in barns per steradian. Use $e^2/4\\pi\\epsilon_0 = 1.44$ MeV·fm and $1\\ \\text{b} = 100\\ \\text{fm}^2$.', answer: 1.0899, units: 'b/sr', hints: ['$\\beta = 29 \\times 1.44$ MeV·fm, and $\\beta/4E$ is a length.', 'Divide by $\\sin^4 30^\\circ = 1/16$.'], solution: '$\\beta = 41.76$ MeV·fm, so $\\beta/4E = 41.76/16 = 2.61$ fm and $(\\beta/4E)^2 = 6.81\\ \\text{fm}^2$. Dividing by $\\sin^4 30^\\circ = 0.0625$ gives $109\\ \\text{fm}^2/\\text{sr} = 1.09$ b/sr. The head-on closest approach, $\\beta/E = 10.4$ fm, is outside the copper nucleus (about $4.8$ fm), so the formula applies.' },
      { id: 'p7', level: 2, type: 'numeric', tag: 'Half-width of the forward peak', prompt: 'A weak Yukawa potential has range $1/\\mu = 1.4$ fm, and the beam has $k = 3.0\\ \\text{fm}^{-1}$. In the Born approximation, at what angle, in degrees, has $\\dd\\sigma/\\dd\\Omega$ fallen to half its forward value?', answer: 8.788, units: '°', hints: ['Set $\\Big(\\dfrac{\\mu^2}{\\mu^2 + q^2}\\Big)^2 = \\dfrac12$, so $\\mu^2 + q^2 = \\sqrt2\\,\\mu^2$.', 'Then $q = \\mu\\sqrt{\\sqrt2 - 1}$, and $\\sin(\\theta/2) = q/2k$.'], solution: 'Half the forward value needs $(\\mu^2 + q^2)^2 = 2\\mu^4$, so $q^2 = (\\sqrt2 - 1)\\mu^2$ and $q = 0.644\\,\\mu = 0.644/1.4 = 0.460\\ \\text{fm}^{-1}$. Then $\\sin(\\theta/2) = 0.460/6.0 = 0.0766$, so $\\theta = 8.79^\\circ$. A longer range or a faster beam would make this peak narrower.' },
      { id: 'p8', level: 3, type: 'numeric', tag: 'A count rate', prompt: 'A $1.0$ nA beam of $4.0$ MeV protons hits a thin copper foil holding $1.0\\times10^{19}$ nuclei per cm² ($Z = 29$). A detector at $60^\\circ$ covers $2.0$ msr. Using Rutherford’s formula, find the count rate, in counts per second. Use $e = 1.602\\times10^{-19}$ C, $e^2/4\\pi\\epsilon_0 = 1.44$ MeV·fm, and $1\\ \\text{fm}^2 = 10^{-26}\\ \\text{cm}^2$.', answer: 136.1, units: 'per s', hints: ['The beam delivers $I/e$ protons per second. If the foil holds $n$ nuclei per unit area, the count rate is $(I/e)\\,n\\,(\\dd\\sigma/\\dd\\Omega)\\,\\Delta\\Omega$: the beam area cancels, as in Lesson 7.1.', 'Find $\\dd\\sigma/\\dd\\Omega$ at $60^\\circ$ from $(\\beta/4E)^2/\\sin^4 30^\\circ$.'], solution: 'Protons per second: $I/e = 10^{-9}/1.602\\times10^{-19} = 6.24\\times10^{9}$. Each sees a foil with $n = 1.0\\times10^{19}$ nuclei per cm². With $\\beta/4E = 41.76/16 = 2.61$ fm, $\\dd\\sigma/\\dd\\Omega = 6.81/0.0625 = 109\\ \\text{fm}^2/\\text{sr} = 1.09\\times10^{-24}\\ \\text{cm}^2/\\text{sr}$. So $\\dot N = (6.24\\times10^{9})(1.0\\times10^{19})(1.09\\times10^{-24})(2.0\\times10^{-3}) = 136$ per second. The foil is thin: the fraction of protons scattered anywhere beyond $60^\\circ$ is tiny, so each proton scatters at most once.' },
      { id: 'p9', level: 3, type: 'open', tag: 'Two derivatives of Yukawa', prompt: 'Show that $\\dfrac{\\partial^2}{\\partial\\mu^2}\\Big(\\dfrac{e^{-\\mu r}}{r}\\Big) = r\\,e^{-\\mu r}$. Use this, and the fact that the Born amplitude is linear in $V$, to find the Born amplitude of the hollow potential $V(r) = -V_0\\,\\dfrac{r}{a}\\,e^{-r/a}$ from the Yukawa result, with no new integral. Compare with Worked example 2 of Lesson 7.4.', hints: ['Differentiate $e^{-\\mu r}/r$ with respect to $\\mu$, keeping $r$ fixed: each derivative brings down a factor $-r$.', 'So $V = -\\dfrac{V_0}{a}\\,\\partial_\\mu^2\\Big(\\dfrac{e^{-\\mu r}}{r}\\Big)$ at $\\mu = 1/a$. Apply $\\partial_\\mu^2$ to the Yukawa amplitude with $\\beta = 1$, $-\\dfrac{2m}{\\hbar^2}\\,\\dfrac{1}{\\mu^2 + q^2}$, then set $\\mu = 1/a$.'], solution: 'Each $\\mu$-derivative of $e^{-\\mu r}/r$ brings down $-r$: $\\partial_\\mu\\big(e^{-\\mu r}/r\\big) = -e^{-\\mu r}$, and $\\partial_\\mu^2\\big(e^{-\\mu r}/r\\big) = r\\,e^{-\\mu r}$. So $V = -\\dfrac{V_0}{a}\\,r\\,e^{-r/a} = -\\dfrac{V_0}{a}\\,\\partial_\\mu^2\\Big(\\dfrac{e^{-\\mu r}}{r}\\Big)$ at $\\mu = 1/a$. The Born amplitude is an integral linear in $V$, and the $\\mu$-derivatives can be taken outside it, so\n\n$$f_{\\text{B}} = -\\frac{V_0}{a}\\,\\partial_\\mu^2\\Big(-\\frac{2m}{\\hbar^2}\\,\\frac{1}{\\mu^2 + q^2}\\Big) = \\frac{2mV_0}{\\hbar^2a}\\,\\partial_\\mu^2\\,\\frac{1}{\\mu^2 + q^2}.$$\n\nDifferentiate twice: $\\partial_\\mu\\dfrac{1}{\\mu^2 + q^2} = \\dfrac{-2\\mu}{(\\mu^2 + q^2)^2}$, and $\\partial_\\mu^2\\dfrac{1}{\\mu^2 + q^2} = \\dfrac{-2}{(\\mu^2 + q^2)^2} + \\dfrac{8\\mu^2}{(\\mu^2 + q^2)^3} = \\dfrac{2(3\\mu^2 - q^2)}{(\\mu^2 + q^2)^3}$. With $\\mu = 1/a$, $3\\mu^2 - q^2 = (3 - q^2a^2)/a^2$ and $(\\mu^2 + q^2)^3 = (1 + q^2a^2)^3/a^6$, so\n\n$$f_{\\text{B}} = \\frac{2mV_0}{\\hbar^2a}\\cdot\\frac{2(3 - q^2a^2)\\,a^4}{(1 + q^2a^2)^3} = \\frac{4mV_0a^3}{\\hbar^2}\\,\\frac{3 - q^2a^2}{(1 + q^2a^2)^3},$$\n\nexactly the result of Worked example 2 of Lesson 7.4, zero at $qa = \\sqrt3$ included. Differentiating with respect to a parameter turns one known transform into a whole family.' }
    ],
    keyIdeas: [
      'The Yukawa potential $\\beta e^{-\\mu r}/r$ is a Coulomb potential cut off at range $1/\\mu$. Yukawa proposed it in 1935 for the nuclear force, with range $\\hbar/Mc$ set by the mass $M$ of the particle that carries the force.',
      'Its Born amplitude follows from writing $\\sin(qr) = \\operatorname{Im}e^{iqr}$: $f_{\\text{B}} = -\\frac{2m\\beta}{\\hbar^2}\\frac{1}{\\mu^2 + q^2}$. The cross section is finite in every direction, with a forward peak about $\\mu/k$ wide.',
      'As $\\mu \\to 0$ every $\\hbar$ cancels and Rutherford’s formula $(\\beta/4E)^2/\\sin^4(\\theta/2)$ appears. For the $1/r$ potential alone, the Born, classical, and exact cross sections coincide.',
      'Geiger and Marsden’s large-angle scattering (1909), Rutherford’s nucleus (1911), and their angular test (1913) made this formula the discovery of the nucleus. An atom’s electrons screen the nucleus, flattening the cross section at small angles.',
      'Trust the Born approximation when the potential is too weak to bind ($m|V_0|a^2/\\hbar^2 \\ll 1$) or the particle is fast ($|V_0|a/\\hbar v \\ll 1$). For charges the test is $Z_1Z_2\\alpha c/v \\ll 1$.'
    ],
    equations: [
      { label: 'Yukawa potential', tex: 'V(r) = \\beta\\,\\frac{e^{-\\mu r}}{r}, \\qquad \\text{range } \\frac{1}{\\mu}' },
      { label: 'Yukawa amplitude', tex: 'f_{\\text{B}} = -\\frac{2m\\beta}{\\hbar^2}\\,\\frac{1}{\\mu^2 + q^2}, \\qquad q = 2k\\sin\\frac{\\theta}{2}' },
      { label: 'Rutherford', tex: '\\frac{\\dd\\sigma}{\\dd\\Omega} = \\Big(\\frac{\\beta}{4E}\\Big)^2\\frac{1}{\\sin^4(\\theta/2)}, \\qquad \\beta = \\frac{Z_1Z_2e^2}{4\\pi\\epsilon_0}' },
      { label: 'Born validity', tex: '\\frac{m|V_0|a^2}{\\hbar^2} \\ll 1 \\;\\text{ or }\\; \\frac{|V_0|\\,a}{\\hbar v} \\ll 1; \\qquad Z_1Z_2\\,\\alpha\\,\\frac{c}{v} \\ll 1' }
    ],
    terms: [
      { term: 'Yukawa potential', def: 'The screened Coulomb potential $\\beta e^{-\\mu r}/r$, with range $1/\\mu$. Yukawa proposed it for a nuclear force carried by a massive particle.' },
      { term: 'Range of a force', def: 'The distance $1/\\mu$ beyond which a potential such as $e^{-\\mu r}/r$ becomes negligible. For a force carried by a particle of mass $M$, it is about $\\hbar/Mc$.' },
      { term: 'Screening', def: 'The weakening of a nucleus’s Coulomb field at large distances by the surrounding electrons, which cuts off the Rutherford cross section at small angles.' },
      { term: 'Rutherford scattering', def: 'Elastic scattering of charged particles by the Coulomb force, with $\\dd\\sigma/\\dd\\Omega = (\\beta/4E)^2/\\sin^4(\\theta/2)$.' },
      { term: 'Fine-structure constant', def: 'The dimensionless number $\\alpha = e^2/4\\pi\\epsilon_0\\hbar c \\approx 1/137$, which measures the strength of the electromagnetic force.' }
    ],
    further: [
      'The exact quantum solution of Coulomb scattering uses confluent hypergeometric functions. It gives exactly the Rutherford cross section, with an extra phase in the amplitude.',
      'Robert Hofstadter’s electron-scattering experiments of the 1950s used the same Fourier-transform idea to measure the sizes of protons and nuclei, recognized with the 1961 Nobel Prize in Physics.'
    ]
  });

  // ---- end of the unit 7 lessons ----
})();
