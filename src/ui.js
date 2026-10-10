/* DOM helpers, icons, simulation controls, and the simulation mount wrapper. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const U = QM.u;

  // h('div', {class: 'x', onClick: fn, html: '...'}, child, 'text', ...)
  const h = QM.h = function (tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i];
      if (c === undefined || c === null || c === false) continue;
      if (Array.isArray(c)) c.forEach(cc => cc && el.appendChild(typeof cc === 'string' ? document.createTextNode(cc) : cc));
      else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  };

  // Stroke icons on a 24-unit grid, 1.5px (Lucide-style geometry drawn for this course).
  const I = QM.icons = {
    play: '<svg viewBox="0 0 24 24" class="fill"><path d="M7 4.5v15l12-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" class="fill"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M18 6l-8 6 8 6z"/><path d="M6 6v12"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 6l8 6-8 6z"/><path d="M18 6v12"/></svg>',
    cc: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6"/><path d="M17 10.2a2.2 2.2 0 1 0 0 3.6"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
    expand: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    bulb: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    step: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    stepmode: '<svg viewBox="0 0 24 24"><path d="M8 4.5v10M13 4.5v10"/><path d="M4 19.5h11"/><path d="M17 16.5l3 3-3 3"/></svg>',
    volume: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
  };
  QM.icon = (name, cls) => { const s = I[name] || ''; return cls ? s.replace('<svg ', '<svg class="' + cls + '" ') : s; };

  // LL mark (from the brand kit) — light and dark versions.



  // ---------- controls ----------
  let idSeq = 0;
  const nextId = p => (p || 'c') + '-' + (++idSeq);
  const labelHTML = s => QM.mdInline(s || '');
  const UI = QM.ui = {};

  UI.slider = function (parent, o) {
    const id = o.id || nextId('sl');
    const val = h('span', { class: 'val' });
    const input = h('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || (o.max - o.min) / 200, value: o.value });
    const fmt = o.fmt || (v => U.sig(v, 3));
    const show = () => { val.textContent = fmt(+input.value) + (o.unit ? ' ' + o.unit : ''); };
    input.addEventListener('input', () => { show(); o.onInput && o.onInput(+input.value); });
    const el = h('div', { class: 'ctl' }, h('div', { class: 'ctl-row' }, h('label', { for: id, html: labelHTML(o.label) }), val), input);
    show();
    parent && parent.appendChild(el);
    return { el: el, input: input, get: () => +input.value, set: (v, silent) => { input.value = v; show(); if (!silent && o.onInput) o.onInput(+input.value); } };
  };
  UI.select = function (parent, o) {
    const id = o.id || nextId('se');
    const opts = (o.options || []).map(op => Array.isArray(op) ? { value: op[0], label: op[1] } : (typeof op === 'object' ? op : { value: op, label: String(op) }));
    const sel = h('select', { id: id, onChange: () => o.onChange && o.onChange(sel.value) }, opts.map(op => h('option', { value: op.value, text: op.label })));
    sel.value = o.value === undefined ? opts[0].value : o.value;
    const el = h('div', { class: 'ctl' }, o.label ? h('label', { for: id, html: labelHTML(o.label) }) : null, sel);
    parent && parent.appendChild(el);
    return { el: el, input: sel, get: () => sel.value, set: (v, silent) => { sel.value = v; if (!silent && o.onChange) o.onChange(v); } };
  };
  UI.seg = function (parent, o) {
    const opts = (o.options || []).map(op => Array.isArray(op) ? { value: op[0], label: op[1] } : (typeof op === 'object' ? op : { value: op, label: String(op) }));
    let cur = o.value === undefined ? opts[0].value : o.value;
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': (o.label || '').replace(/[$\\{}^_]/g, '') });
    const btns = opts.map(op => {
      const b = h('button', { type: 'button', html: labelHTML(op.label), 'aria-pressed': String(op.value === cur), onClick: () => api.set(op.value) });
      b.dataset.v = String(op.value);
      wrap.appendChild(b); return b;
    });
    const paint = () => btns.forEach(b => { const on = b.dataset.v === String(cur); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    paint();
    const el = h('div', { class: 'ctl' }, o.label ? h('span', { class: 'lab', html: labelHTML(o.label) }) : null, wrap);
    parent && parent.appendChild(el);
    const api = { el: el, get: () => cur, set: (v, silent) => { const op = opts.find(p => String(p.value) === String(v)); if (!op) return; cur = op.value; paint(); if (!silent && o.onChange) o.onChange(cur); } };
    return api;
  };
  UI.toggle = function (parent, o) {
    const id = o.id || nextId('tg');
    const input = h('input', { type: 'checkbox', id: id, onChange: () => o.onChange && o.onChange(input.checked) });
    input.checked = !!o.value;
    const el = h('label', { class: 'switch', for: id }, input, h('span', { html: labelHTML(o.label) }));
    parent && parent.appendChild(el);
    return { el: el, input: input, get: () => input.checked, set: (v, silent) => { input.checked = !!v; if (!silent && o.onChange) o.onChange(!!v); } };
  };
  UI.button = function (parent, o) {
    const b = h('button', { type: 'button', class: 'btn sm ' + (o.kind || ''), html: (o.icon ? QM.icon(o.icon, 'icon') : '') + '<span>' + U.esc(o.label || '') + '</span>', onClick: e => o.onClick && o.onClick(e) });
    if (o.title) b.title = o.title;
    parent && parent.appendChild(b);
    return { el: b, setLabel: s => { b.querySelector('span').textContent = s; } };
  };
  UI.row = function (parent) { const r = h('div', { class: 'ctl-btns' }); parent && parent.appendChild(r); return r; };
  UI.readouts = function (parent, items) {
    const map = {};
    items.forEach(it => {
      const v = h('span', { class: 'rv', text: '—' });
      const el = h('div', { class: 'readout', 'data-key': it.key }, h('span', { class: 'rl', html: labelHTML(it.label) }), v);
      map[it.key] = v; parent && parent.appendChild(el);
    });
    return { set: (k, s) => { if (map[k] && map[k].textContent !== s) map[k].textContent = s; }, els: map };
  };
  UI.legend = function (parent, items) {
    const el = h('div', { class: 'legend' });
    const draw = list => { el.innerHTML = ''; list.forEach(it => el.appendChild(h('span', null, h('i', { style: { background: it.color } }), h('span', { html: labelHTML(it.label) })))); };
    draw(items || []);
    parent && parent.appendChild(el);
    return { el: el, set: draw };
  };
  UI.msg = function (parent, md) {
    const el = h('div', { class: 'sim-msg', html: QM.md(md || '') });
    parent && parent.appendChild(el);
    return { el: el, set: s => { el.innerHTML = QM.md(s || ''); } };
  };
  UI.heading = function (parent, text) { const el = h('div', { class: 'eyebrow', text: text }); parent && parent.appendChild(el); return el; };

  // ---------- simulation mounting ----------
  // QM.mountSim(container, name, cfg, { stage, title }) → instance with destroy()
  QM.mountSim = function (container, name, cfg, opts) {
    opts = opts || {};
    cfg = cfg || {};
    const def = QM.sims[name];
    const stage = !!opts.stage;
    let root_, view, controls, readouts, legendBox;
    if (stage) {
      root_ = h('div', { class: 'sim-stage', style: { position: 'absolute', inset: '0' } });
      view = h('div', { class: 'sim-stage-view', style: { position: 'absolute', inset: '0' } });
      controls = h('div'); // detached: controls are not shown on the stage
      readouts = h('div', { class: 'sim-stage-readouts', hidden: !cfg.stageReadouts });
      legendBox = h('div', { class: 'sim-stage-legend' });
      root_.append(view, readouts, legendBox);
    } else {
      root_ = h('section', { class: 'sim', 'aria-label': (def && def.title) || name });
      const head = h('div', { class: 'sim-head' }, h('h3', { text: cfg.title || (def && def.title) || name }), def && def.tag ? h('span', { class: 'eyebrow', text: def.tag }) : null);
      view = h('div', { class: 'sim-view' });
      controls = h('div', { class: 'sim-controls' });
      readouts = h('div', { class: 'sim-readouts' });
      legendBox = h('div');
      const left = h('div', { style: { minWidth: '0' } }, view, legendBox, readouts);
      root_.append(head, h('div', { class: 'sim-body' }, left, controls));
    }
    container.appendChild(root_);
    if (!def) { view.appendChild(h('div', { class: 'empty', text: 'Simulation "' + name + '" is not available.' })); return { destroy() { root_.remove(); } }; }

    const loops = [], cleanups = [];
    let visible = !stage, paused = false, raf = 0, lastT = 0;
    const env = {
      stage: stage, root: root_, view: view, controls: controls, readoutsEl: readouts, legendEl: legendBox, cfg: cfg,
      mode: () => (stage ? 'dark' : QM.themeMode()),
      colors: () => QM.colors(stage ? 'dark' : QM.themeMode()),
      pixelRatio: opts.pixelRatio,
      canvas: o => {
        o = o || {};
        if (stage) {
          const cv = QM.plot.canvas(view, { height: opts.rect ? opts.rect.h : 720, pixelRatio: opts.pixelRatio });
          cv.box.style.height = '100%'; cv.box.style.aspectRatio = '';
          cv.canvas.dataset.stage = '1';
          cv.fit();
          return cv;
        }
        return QM.plot.canvas(view, { aspect: o.aspect || cfg.aspect || def.aspect || 16 / 9, narrowAspect: o.narrowAspect || cfg.narrowAspect || def.narrowAspect });
      },
      loop: fn => { loops.push(fn); if (!stage) kick(); return { stop: () => { const i = loops.indexOf(fn); if (i >= 0) loops.splice(i, 1); } }; },
      onDestroy: fn => cleanups.push(fn),
      isVisible: () => visible
    };
    function tick(now) {
      raf = 0;
      if (!loops.length || paused || !visible) return;
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
      lastT = now;
      loops.slice().forEach(fn => { try { fn(dt, now / 1000); } catch (e) { reportSimError(name, e); } });
      raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && !stage && visible && !paused) { lastT = 0; raf = requestAnimationFrame(tick); } }
    let io = null;
    if (!stage && root.IntersectionObserver) {
      visible = false;
      io = new IntersectionObserver(es => { es.forEach(e => { visible = e.isIntersecting; }); if (visible) kick(); }, { rootMargin: '80px' });
      io.observe(root_);
    }
    let inst = {};
    try { inst = def.mount(env, cfg) || {}; if (stage && Array.isArray(cfg.stageReadouts)) { readouts.classList.add('chosen'); readouts.querySelectorAll('.readout').forEach(el => { el.hidden = cfg.stageReadouts.indexOf(el.dataset.key) < 0; }); } } catch (e) { reportSimError(name, e); view.appendChild(h('div', { class: 'empty', text: 'This simulation hit an error: ' + e.message })); }
    return {
      el: root_,
      inst: inst,
      env: env,
      frame: s => { // stage mode: driven by the lecture clock
        const dt = s.dt || 0;
        loops.slice().forEach(fn => { try { fn(dt, s.T); } catch (e) { reportSimError(name, e); } });
        if (inst.frame) try { inst.frame(s); } catch (e) { reportSimError(name, e); }
      },
      set: (p, s) => { if (inst.set) inst.set(p, s); },
      pause: v => { paused = v; if (!v) kick(); },
      destroy: () => { if (raf) cancelAnimationFrame(raf); if (io) io.disconnect(); cleanups.forEach(f => { try { f(); } catch (e) { } }); if (inst.destroy) try { inst.destroy(); } catch (e) { } root_.remove(); }
    };
  };
  function reportSimError(name, e) {
    QM.runtimeErrors = QM.runtimeErrors || [];
    if (QM.runtimeErrors.length < 200) QM.runtimeErrors.push({ where: 'sim:' + name, message: String(e && e.stack || e) });
    if (root.console) console.error('[sim ' + name + ']', e);
  }
  QM.reportError = function (where, e) {
    QM.runtimeErrors = QM.runtimeErrors || [];
    if (QM.runtimeErrors.length < 200) QM.runtimeErrors.push({ where: where, message: String(e && e.stack || e) });
    if (root.console) console.error('[' + where + ']', e);
  };
})(typeof window !== 'undefined' ? window : globalThis);
