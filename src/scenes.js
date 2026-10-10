/* Lecture scene types. Every scene draws in a 1280×720 stage coordinate space (dark).
   A scene is mounted once per span of beats and receives a state object `s` every frame:
     s.T     seconds since the scene started (follows the narration clock, so seeking is exact)
     s.cue   index of the current narration segment within the scene (segments of all its beats, in order)
     s.cues  start time (scene-relative seconds) of every segment
     s.cueT  seconds since the current segment started;  s.cueP  0..1 progress through it
     s.p     0..1 progress through the current beat;      s.beat index of the beat within the scene
     s.dt    seconds since the last frame (0 while paused); s.playing
   Elements reveal at cue indices (`at`), fading in from the moment their segment begins. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const U = QM.u, P = QM.plot, h = QM.h;
  const TH = () => QM.palette.dark;

  // eased reveal 0..1 for cue k
  const rev = QM.rev = function (s, k, dur) {
    k = k || 0;
    if (k > s.cue) return 0;
    const t0 = s.cues[k] === undefined ? 0 : s.cues[k];
    return U.ease((s.T - t0) / (dur || 0.45));
  };
  function applyReveal(el, a, dy) {
    const o = a >= 0.999 ? '1' : a.toFixed(3);
    if (el._o !== o) { el.style.opacity = o; el._o = o; }
    const tr = a >= 0.999 ? 'none' : 'translateY(' + ((1 - a) * (dy === undefined ? 12 : dy)).toFixed(1) + 'px)';
    if (el._t !== tr) { el.style.transform = tr; el._t = tr; }
  }
  function setOpacity(el, a) { const o = a >= 0.999 ? '1' : a.toFixed(3); if (el._o !== o) { el.style.opacity = o; el._o = o; } }
  QM.applyReveal = applyReveal;

  // Common header (eyebrow + title + note) for most scenes
  function header(L, spec) {
    const out = {};
    if (spec.eyebrow) { out.eyebrow = h('div', { class: 'sc-eyebrow', text: spec.eyebrow }); L.html.appendChild(out.eyebrow); }
    if (spec.title) { out.title = h('div', { class: 'sc-title', html: QM.mdInline(spec.title) }); L.html.appendChild(out.title); }
    if (spec.note) { out.note = h('div', { class: 'sc-note sc-md', html: QM.mdInline(spec.note) }); out.note.style.fontSize = '22px'; out.note.style.color = '#B8B8BF'; L.html.appendChild(out.note); }
    out.update = s => {
      if (out.eyebrow) applyReveal(out.eyebrow, rev(s, 0, 0.35), 6);
      if (out.title) applyReveal(out.title, rev(s, spec.titleAt || 0, 0.45), 8);
      if (out.note) applyReveal(out.note, rev(s, spec.noteAt === undefined ? 0 : spec.noteAt), 6);
    };
    out.top = spec.title ? 140 : 70;
    return out;
  }

  // ---------- drawing API for canvas-based scenes ----------
  function makeG(L, opts) {
    opts = opts || {};
    const cv = L.canvas();
    const ctx = cv.ctx;
    const overlay = new Map();
    let touched = new Set();
    const g = {
      ctx: ctx, W: L.rect.w, H: L.rect.h, c: TH(), P: P, N: QM.num, U: U, state: {},
      lerp: U.lerp, ease: U.ease, clamp: U.clamp, smooth: U.smooth,
      alpha: (s, k, d) => rev(s, k, d),
      clear: () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.canvas.width, cv.canvas.height); ctx.restore(); ctx.globalAlpha = 1; },
      frame: (x, y, w, hh, xr, yr) => P.frame(x, y, w, hh, xr, yr),
      grid: (F, o) => P.grid(ctx, F, TH(), Object.assign({ font: 15 }, o)),
      fn: (F, f, o) => P.fn(ctx, F, f, Object.assign({ color: TH().purple }, o)),
      path: (F, xs, ys, o) => P.path(ctx, F, xs, ys, o),
      area: (F, xs, ys, o) => P.area(ctx, F, xs, ys, o),
      phaseArea: (F, xs, re, im, o) => P.phaseArea(ctx, F, xs, re, im, Object.assign({ mode: 'dark' }, o)),
      potential: (F, xs, Vs, o) => P.potential(ctx, F, xs, Vs, TH(), o),
      vline: (F, x, o) => P.vline(ctx, F, x, o), hline: (F, y, o) => P.hline(ctx, F, y, o),
      arrow: (x1, y1, x2, y2, o) => P.arrow(ctx, x1, y1, x2, y2, o),
      dot: (x, y, o) => P.dot(ctx, x, y, Object.assign({ ring: '#0A0A0B' }, o)),
      line: (x1, y1, x2, y2, o) => { o = o || {}; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.strokeStyle = o.color || TH().fg2; ctx.lineWidth = o.width || 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); },
      poly: (pts, o) => { o = o || {}; if (!pts.length) return; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (o.close) ctx.closePath(); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } if (o.color || !o.fill) { ctx.strokeStyle = o.color || TH().fg2; ctx.lineWidth = o.width || 2; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.restore(); },
      circle: (x, y, r, o) => { o = o || {}; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } if (o.color || !o.fill) { ctx.strokeStyle = o.color || TH().fg2; ctx.lineWidth = o.width || 2; ctx.stroke(); } ctx.restore(); },
      rect: (x, y, w, hh, o) => { o = o || {}; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha; if (o.fill) { ctx.fillStyle = o.fill; ctx.fillRect(x, y, w, hh); } if (o.color) { ctx.strokeStyle = o.color; ctx.lineWidth = o.width || 2; ctx.strokeRect(x, y, w, hh); } ctx.restore(); },
      text: (str, x, y, o) => {
        o = o || {};
        const fam = { body: 'Figtree, system-ui, sans-serif', heading: 'Urbanist, system-ui, sans-serif', mono: '"IBM Plex Mono", ui-monospace, monospace', display: '"Bebas Neue", Impact, sans-serif' }[o.font || 'body'];
        ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
        ctx.font = (o.weight || (o.font === 'heading' ? 700 : o.font === 'display' ? 400 : 500)) + ' ' + (o.size || 22) + 'px ' + fam;
        ctx.fillStyle = o.color || TH().fg; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'middle';
        if (o.font === 'mono' && 'letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
        ctx.fillText(str, x, y); ctx.restore();
      },
      // HTML overlays (KaTeX or markdown) positioned in scene coordinates. Created once per key.
      tex: (key, tex, x, y, o) => overlayItem(key, 'tex', tex, x, y, o),
      md: (key, md, x, y, o) => overlayItem(key, 'md', md, x, y, o),
      _begin: () => { touched = new Set(); },
      _end: () => { overlay.forEach((it, k) => { if (!touched.has(k)) setOpacity(it.el, 0); }); },
      _cv: cv
    };
    function overlayItem(key, kind, src, x, y, o) {
      o = o || {};
      touched.add(key);
      let it = overlay.get(key);
      if (!it) {
        const el = h('div', { class: kind === 'tex' ? 'sc-tex' : 'sc-md' });
        el.style.position = 'absolute';
        L.html.appendChild(el);
        it = { el: el, src: null, size: null, color: null };
        overlay.set(key, it);
      }
      if (it.src !== src) { it.el.innerHTML = kind === 'tex' ? QM.tex(src, false) : QM.md(src); it.src = src; }
      const size = o.size || (kind === 'tex' ? 30 : 24);
      if (it.size !== size) { it.el.style.fontSize = size + 'px'; it.size = size; }
      const col = o.color || TH().fg;
      if (it.color !== col) { it.el.style.color = col; it.color = col; }
      if (o.width && it.width !== o.width) { it.el.style.width = o.width + 'px'; it.el.style.whiteSpace = 'normal'; it.width = o.width; }
      else if (!o.width && it.width !== 0) { it.el.style.whiteSpace = 'nowrap'; it.width = 0; }
      const anchor = o.anchor || 'c';
      const tx = anchor.indexOf('w') >= 0 ? '0%' : anchor.indexOf('e') >= 0 ? '-100%' : '-50%';
      const ty = anchor.indexOf('n') >= 0 ? '0%' : anchor.indexOf('s') >= 0 ? '-100%' : '-50%';
      const tr = 'translate(' + tx + ',' + ty + ')';
      if (it.tr !== tr) { it.el.style.transform = tr; it.tr = tr; }
      const lx = Math.round(x) + 'px', ly = Math.round(y) + 'px';
      if (it.lx !== lx) { it.el.style.left = lx; it.lx = lx; }
      if (it.ly !== ly) { it.el.style.top = ly; it.ly = ly; }
      setOpacity(it.el, o.alpha === undefined ? 1 : o.alpha);
      return it.el;
    }
    return g;
  }
  QM.makeG = makeG;

  // ---------- title ----------
  QM.scene('title', {
    mount(L, spec) {
      const kick = h('div', { class: 'k', text: spec.kicker || '' });
      const title = h('h1', { text: spec.title || '' });
      const sub = h('div', { class: 's', html: QM.mdInline(spec.sub || '') });
      const rule = h('div', { class: 'rule' });
      const card = h('div', { class: 'sc-titlecard' }, rule, kick, title, sub);
      if (spec.size) title.style.fontSize = spec.size + 'px';
      L.html.appendChild(card);
      const g = makeG(L);
      return {
        update(s) {
          rule.style.width = (72 * U.ease(s.T / 0.6)) + 'px';
          applyReveal(kick, U.ease((s.T - 0.1) / 0.4), 6);
          applyReveal(title, U.ease((s.T - 0.2) / 0.5), 14);
          applyReveal(sub, rev(s, spec.subAt || 0) * U.ease((s.T - 0.45) / 0.5), 8);
          // ambient: a wave packet drifting along the floor of the frame
          g.clear(); g._begin();
          const F = P.frame(0, 520, 1280, 150, [-10, 10], [0, 1]);
          const x0 = -6 + ((s.T * 0.6) % 12), k0 = 3.2, sig = 1.1;
          const xs = [], re = [], im = [];
          for (let i = 0; i <= 320; i++) { const x = -10 + 20 * i / 320; const a = Math.exp(-(x - x0) * (x - x0) / (4 * sig * sig)); xs.push(x); re.push(a * Math.cos(k0 * x - 2 * s.T)); im.push(a * Math.sin(k0 * x - 2 * s.T)); }
          g.ctx.globalAlpha = 0.85 * U.ease((s.T - 0.3) / 1.2);
          P.phaseArea(g.ctx, F, xs, re, im, { scale: 0.75, mode: 'dark', alpha: 0.5, outline: false });
          P.path(g.ctx, F, xs, re.map(v => 0.5 + v * 0.35), { color: '#3B3B42', width: 1.5 });
          g.ctx.globalAlpha = 1;
          g._end();
        }
      };
    }
  });

  // ---------- bullets ----------
  QM.scene('bullets', {
    mount(L, spec) {
      const H = header(L, spec);
      const list = h('div', { class: 'sc-bullets' });
      list.style.top = (spec.top || H.top + 10) + 'px';
      if (spec.size) list.style.fontSize = spec.size + 'px';
      const items = (spec.items || []).map((it, i) => {
        const src = typeof it === 'string' ? it : it.text;
        const el = h('div', { class: 'sc-bullet sc-md' + (spec.numbered ? ' num' : ''), html: QM.md(src) });
        if (spec.numbered) el.setAttribute('data-n', String(i + 1).padStart(2, '0'));
        if (spec.size) el.style.fontSize = spec.size + 'px';
        list.appendChild(el);
        return { el: el, at: (typeof it === 'object' && it.at !== undefined) ? it.at : (spec.at ? spec.at[i] : i + (spec.offset || 0)) };
      });
      L.html.appendChild(list);
      return {
        update(s) {
          H.update(s);
          let latest = -1;
          items.forEach((it, i) => { if (it.at <= s.cue) latest = i; });
          items.forEach((it, i) => {
            const a = rev(s, it.at);
            applyReveal(it.el, a, 14);
            if (spec.dim !== false && a > 0) setOpacity(it.el, i === latest ? a : Math.min(a, 0.55));
          });
        }
      };
    }
  });

  // ---------- eq: a derivation that builds line by line ----------
  QM.scene('eq', {
    mount(L, spec) {
      const H = header(L, spec);
      const box = h('div', { class: 'sc-eq' + (spec.align === 'left' ? '' : ' center') });
      box.style.top = (spec.top || H.top) + 'px';
      const fs = { xl: 52, lg: 44, md: 36, sm: 30, xs: 26 }[spec.size || 'md'] || 36;
      const lines = (spec.lines || []).map((ln, i) => {
        const o = typeof ln === 'string' ? { tex: ln } : ln;
        const m = h('div', { class: 'm' + (o.box ? ' boxed' : ''), html: QM.tex('\\displaystyle ' + o.tex, false) });
        m.style.fontSize = (o.size || fs) + 'px';
        if (o.color) m.style.color = QM.col(o.color, 'dark');
        const row = h('div', { class: 'sc-eqline' }, m, o.note ? h('div', { class: 'n sc-md', html: QM.mdInline(o.note) }) : null);
        if (o.note) row.querySelector('.n').style.fontSize = '22px';
        box.appendChild(row);
        return { row: row, at: o.at !== undefined ? o.at : (spec.at ? spec.at[i] : i + (spec.offset || 0)) };
      });
      L.html.appendChild(box);
      return {
        update(s) {
          H.update(s);
          let latest = -1;
          lines.forEach((ln, i) => { if (ln.at <= s.cue) latest = i; });
          lines.forEach((ln, i) => {
            const a = rev(s, ln.at);
            applyReveal(ln.row, a, 10);
            if (spec.dim !== false && a > 0 && i !== latest) setOpacity(ln.row, Math.min(a, 0.5));
          });
        }
      };
    }
  });

  // ---------- plot ----------
  QM.scene('plot', {
    mount(L, spec) {
      const H = header(L, spec);
      const g = makeG(L);
      const rightLabels = (spec.curves || []).some(c => c.label && c.labelX === undefined) || (spec.hlines || []).some(l => l.label && l.lx === undefined);
      const fr = spec.frame || { x: 120, y: H.top + 30, w: L.rect.w - (rightLabels ? 380 : 200), h: L.rect.h - H.top - 130 };
      const yr = spec.y || [-1.2, 1.2], xr = spec.x || [0, 1];
      const F = P.frame(fr.x, fr.y, fr.w, fr.h, xr, yr);
      const th = TH();
      const legend = spec.legend ? h('div', { class: 'sc-label', html: spec.legend.map(it => '<span style="display:inline-flex;align-items:center;gap:8px;margin-right:26px"><i style="width:14px;height:14px;border-radius:2px;display:inline-block;background:' + QM.col(it.color, 'dark') + '"></i>' + QM.mdInline(it.label) + '</span>').join('') }) : null;
      if (legend) { legend.style.left = fr.x + 'px'; legend.style.top = (fr.y + fr.h + 48) + 'px'; legend.style.fontSize = '19px'; L.html.appendChild(legend); }
      const sweep = (s, at, d) => { if ((at || 0) > s.cue) return 0; return U.easeInOut((s.T - (s.cues[at || 0] || 0)) / (d || 1.0)); };
      return {
        update(s) {
          H.update(s);
          g.clear(); g._begin();
          const ctx = g.ctx;
          const gridA = rev(s, spec.gridAt || 0, 0.5);
          ctx.globalAlpha = gridA;
          P.grid(ctx, F, th, { font: 15, xticks: spec.pi ? P.piTicks(xr[0], xr[1], spec.pi) : spec.xticks, fmtX: spec.pi ? P.fmtPi(spec.pi) : spec.fmtX, yticks: spec.yticks, xlabel: spec.xlabel, ylabel: spec.ylabel, ylabels: spec.ylabels, ny: spec.ny, nx: spec.nx });
          ctx.globalAlpha = 1;
          if (spec.V) {
            const a = rev(s, spec.V.at || 0, 0.6);
            if (a > 0) {
              const n = 400, xs = new Float64Array(n), Vs = new Float64Array(n);
              for (let i = 0; i < n; i++) { xs[i] = xr[0] + (xr[1] - xr[0]) * i / (n - 1); Vs[i] = spec.V.f(xs[i], s); }
              ctx.globalAlpha = a; P.potential(ctx, F, xs, Vs, th, { scale: spec.V.scale || 1, offset: spec.V.offset || 0 }); ctx.globalAlpha = 1;
            }
          }
          (spec.hlines || []).forEach((l, i) => { const a = rev(s, l.at || 0); if (a > 0) P.hline(ctx, F, typeof l.y === 'function' ? l.y(s) : l.y, { color: QM.col(l.color || 'fg3', 'dark'), alpha: a * (l.alpha || 1), width: l.width || 1.5, x0: l.x0, x1: l.x1 }); if (l.label && a > 0) g.tex('hl' + i, l.label, F.X(l.lx !== undefined ? l.lx : xr[1]) + (l.lx !== undefined ? 0 : 12), F.Y(typeof l.y === 'function' ? l.y(s) : l.y), { anchor: l.anchor || 'w', size: l.size || 24, alpha: a, color: QM.col(l.color || 'fg2', 'dark') }); });
          (spec.vlines || []).forEach((l, i) => { const a = rev(s, l.at || 0); const x = typeof l.x === 'function' ? l.x(s) : l.x; if (a > 0) P.vline(ctx, F, x, { color: QM.col(l.color || 'fg3', 'dark'), alpha: a, width: l.width || 1.5, y0: l.y0, y1: l.y1 }); if (l.label && a > 0) g.tex('vl' + i, l.label, F.X(x), F.y - 14, { anchor: 's', size: l.size || 24, alpha: a, color: QM.col(l.color || 'fg2', 'dark') }); });
          (spec.psi || []).forEach((c, ci) => {
            if ((c.at || 0) > s.cue) return;
            const up = sweep(s, c.at, c.draw);
            const n = c.n || 480, xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
            for (let i = 0; i < n; i++) { xs[i] = xr[0] + (xr[1] - xr[0]) * i / (n - 1); const v = c.f(xs[i], s); re[i] = v[0]; im[i] = v[1]; }
            const show = c.show || 'phase', sc = c.scale || 1, base = c.base || 0;
            if (show === 'phase' || show === 'density') {
              if (show === 'phase') P.phaseArea(ctx, F, xs, re, im, { scale: sc, base: base, mode: 'dark', upto: up, alpha: c.alpha });
              else { const ys = new Float64Array(n); for (let i = 0; i < n; i++) ys[i] = base + (re[i] * re[i] + im[i] * im[i]) * sc; P.area(ctx, F, xs, ys, { base: base, color: QM.col(c.color || 'purple', 'dark'), alpha: 0.3, upto: up }); P.path(ctx, F, xs, ys, { color: QM.col(c.color || 'purple', 'dark'), width: 2.5, upto: up }); }
            }
            if (show === 'parts' || c.parts) {
              const a1 = new Float64Array(n), a2 = new Float64Array(n), ps = c.partScale || 1;
              for (let i = 0; i < n; i++) { a1[i] = base + re[i] * ps; a2[i] = base + im[i] * ps; }
              P.path(ctx, F, xs, a1, { color: QM.col(c.reColor || 'purple', 'dark'), width: 2.5, upto: up });
              if (c.im !== false) P.path(ctx, F, xs, a2, { color: QM.col(c.imColor || 'teal', 'dark'), width: 2.5, upto: up });
            }
          });
          (spec.curves || []).forEach((c, ci) => {
            if ((c.at || 0) > s.cue) return;
            const up = sweep(s, c.at, c.draw);
            const fade = c.until !== undefined && s.cue >= c.until ? 1 - rev(s, c.until) : 1;
            if (fade <= 0) return;
            ctx.globalAlpha = fade;
            const r = P.fn(ctx, F, x => c.f(x, s), { color: QM.col(c.color || QM.seriesOrder[ci % 5], 'dark'), width: c.width || 2.5, n: c.n, fill: c.fill, fillAlpha: c.fillAlpha, base: c.base, upto: up, from: c.from, to: c.to, alpha: c.alpha });
            ctx.globalAlpha = 1;
            if (c.label) {
              const lx = c.labelX !== undefined ? c.labelX : (c.to !== undefined ? c.to : xr[1]);
              const ly = c.labelY !== undefined ? c.labelY : c.f(lx, s);
              g.tex('cl' + ci, c.label, F.X(lx) + (c.dx || 10), F.Y(ly) + (c.dy || 0), { anchor: c.anchor || 'w', size: c.labelSize || 26, alpha: rev(s, c.at || 0, 1.0) * fade, color: QM.col(c.color || QM.seriesOrder[ci % 5], 'dark') });
            }
          });
          if (spec.draw) { try { spec.draw(g, s, F); } catch (e) { QM.reportError('plot.draw', e); } }
          (spec.points || []).forEach((p, i) => {
            const a = rev(s, p.at || 0); if (a <= 0) return;
            const xy = p.f ? p.f(s) : [p.x, p.y];
            P.dot(ctx, F.X(xy[0]), F.Y(xy[1]), { r: p.r || 6, color: QM.col(p.color || 'gold', 'dark'), alpha: a, ring: '#0A0A0B', ringWidth: 2 });
            if (p.label) g.tex('pt' + i, p.label, F.X(xy[0]) + (p.dx || 0), F.Y(xy[1]) + (p.dy === undefined ? -18 : p.dy), { anchor: p.anchor || 's', size: p.size || 24, alpha: a, color: QM.col(p.labelColor || 'fg', 'dark') });
          });
          (spec.marks || []).forEach((m, i) => {
            const a = rev(s, m.at || 0); if (a <= 0) return;
            const x = typeof m.x === 'function' ? m.x(s) : m.x, y = typeof m.y === 'function' ? m.y(s) : m.y;
            const px = m.px ? x : F.X(x), py = m.px ? y : F.Y(y);
            if (m.text) g.md('mk' + i, m.text, px, py, { anchor: m.anchor || 'c', size: m.size || 22, alpha: a, color: QM.col(m.color || 'fg', 'dark'), width: m.width });
            else g.tex('mk' + i, m.tex, px, py, { anchor: m.anchor || 'c', size: m.size || 28, alpha: a, color: QM.col(m.color || 'fg', 'dark') });
          });
          if (legend) setOpacity(legend, rev(s, spec.legendAt || 0));
          g._end();
        }
      };
    }
  });

  // ---------- canvas: free drawing with the g API ----------
  QM.scene('canvas', {
    mount(L, spec) {
      const H = header(L, spec);
      const g = makeG(L);
      g.top = H.top;
      if (spec.setup) { try { spec.setup(g); } catch (e) { QM.reportError('canvas.setup', e); } }
      return {
        update(s) {
          H.update(s);
          g.clear(); g._begin();
          try { spec.draw(g, s); } catch (e) { if (!g._err) { QM.reportError('canvas.draw', e); g._err = true; } }
          g._end();
        }
      };
    }
  });

  // ---------- split: two scenes side by side ----------
  QM.scene('split', {
    mount(L, spec) {
      const H = header(L, spec);
      const ratio = spec.ratio || 0.5, gap = spec.gap === undefined ? 24 : spec.gap;
      const top = spec.title ? H.top - 30 : 0;
      const w1 = Math.round((L.rect.w - gap) * ratio), w2 = L.rect.w - gap - w1;
      const kids = [
        L.sub({ x: 0, y: top, w: w1, h: L.rect.h - top }, spec.left),
        L.sub({ x: w1 + gap, y: top, w: w2, h: L.rect.h - top }, spec.right)
      ];
      return {
        update(s) { H.update(s); kids.forEach(k => k && k.update(s)); },
        destroy() { kids.forEach(k => k && k.destroy && k.destroy()); }
      };
    }
  });

  // ---------- sim: a live simulation on the stage ----------
  QM.scene('sim', {
    mount(L, spec) {
      const H = header(L, spec);
      const top = spec.title ? H.top : 0;
      const rect = spec.rect || { x: 40, y: top, w: L.rect.w - 80, h: L.rect.h - top - 50 };
      const holder = h('div', { style: { position: 'absolute', left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' } });
      L.html.appendChild(holder);
      let inst = null, applied = -1;
      const mount = () => { if (inst) inst.destroy(); inst = QM.mountSim(holder, spec.sim, Object.assign({}, spec.config || {}), { stage: true, rect: rect, pixelRatio: L.pixelRatio }); applied = -1; };
      mount();
      return {
        update(s) {
          H.update(s);
          if (spec.cues) {
            if (s.cue < applied) mount();
            for (let k = applied + 1; k <= s.cue; k++) if (spec.cues[k]) inst.set(spec.cues[k], s);
            applied = Math.max(applied, s.cue);
          }
          setOpacity(holder, rev(s, spec.at || 0, 0.5));
          inst.frame(s);
        },
        destroy() { if (inst) inst.destroy(); }
      };
    }
  });

  // ---------- cards ----------
  QM.scene('cards', {
    mount(L, spec) {
      const H = header(L, spec);
      const cards = spec.cards || [];
      const grid = h('div', { class: 'sc-cards' });
      grid.style.top = (spec.top || H.top + 10) + 'px';
      grid.style.gridTemplateColumns = 'repeat(' + (spec.cols || Math.min(3, cards.length)) + ', minmax(0, 1fr))';
      const els = cards.map((c, i) => {
        const el = h('div', { class: 'sc-card' }, c.k ? h('div', { class: 'k', text: c.k }) : null, c.head ? h('h4', { html: QM.mdInline(c.head) }) : null, c.tex ? h('div', { class: 'sc-md', style: { fontSize: (c.texSize || 30) + 'px', margin: '6px 0 10px' }, html: QM.tex('\\displaystyle ' + c.tex, false) }) : null, c.body ? h('div', { class: 'sc-md', html: QM.md(c.body) }) : null);
        if (c.accent) el.style.borderColor = '#7B2FBE';
        grid.appendChild(el);
        return { el: el, at: c.at !== undefined ? c.at : i + (spec.offset || 0) };
      });
      L.html.appendChild(grid);
      return { update(s) { H.update(s); els.forEach(c => applyReveal(c.el, rev(s, c.at), 16)); } };
    }
  });

  // ---------- big: one statement ----------
  QM.scene('big', {
    mount(L, spec) {
      const t = h('div', { class: 't' + (spec.display ? ' display' : ''), html: QM.mdInline(spec.text || '') });
      if (spec.size) t.style.fontSize = spec.size + 'px';
      const sub = spec.sub ? h('div', { class: 's sc-md', html: QM.md(spec.sub) }) : null;
      if (sub) sub.style.fontSize = '28px';
      const kick = spec.kicker ? h('div', { class: 'sc-eyebrow', style: { position: 'static' }, text: spec.kicker }) : null;
      const wrap = h('div', { class: 'sc-big' }, kick, t, sub);
      if (spec.align === 'center') { wrap.style.textAlign = 'center'; wrap.style.alignItems = 'center'; }
      L.html.appendChild(wrap);
      return {
        update(s) {
          if (kick) applyReveal(kick, rev(s, 0, 0.35), 6);
          applyReveal(t, rev(s, spec.at || 0, 0.6), 18);
          if (sub) applyReveal(sub, rev(s, spec.subAt === undefined ? (spec.at || 0) : spec.subAt, 0.5) * U.ease((s.T - (s.cues[spec.subAt || 0] || 0) - 0.25) / 0.5), 10);
        }
      };
    }
  });

  // ---------- table ----------
  QM.scene('table', {
    mount(L, spec) {
      const H = header(L, spec);
      const tbl = h('table', { class: 'sc-table' });
      tbl.style.top = (spec.top || H.top + 10) + 'px';
      if (spec.size) tbl.style.fontSize = spec.size + 'px';
      if (spec.head) tbl.appendChild(h('thead', null, h('tr', null, spec.head.map(c => h('th', { html: QM.mdInline(c) })))));
      const body = h('tbody');
      const rows = (spec.rows || []).map((r, i) => { const tr = h('tr', null, r.map(c => h('td', { html: QM.mdInline(String(c)) }))); body.appendChild(tr); return { el: tr, at: spec.at ? spec.at[i] : i + (spec.offset || 0) }; });
      tbl.appendChild(body);
      L.html.appendChild(tbl);
      return { update(s) { H.update(s); applyReveal(tbl.querySelector('thead') || tbl, rev(s, 0), 6); rows.forEach(r => applyReveal(r.el, rev(s, r.at), 10)); } };
    }
  });

  QM.sceneTypes = Object.keys(QM.scenes);
})(typeof window !== 'undefined' ? window : globalThis);
