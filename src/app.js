/* Course shell: routing, pages, progress, and test hooks. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const U = QM.u, h = QM.h;
  const COURSE = QM.courseInfo = Object.assign({ title: 'Quantum Mechanics', org: '' }, QM.courseInfo || {});
  let disposables = [];
  const dispose = () => { disposables.forEach(d => { try { d(); } catch (e) { } }); disposables = []; };

  // ---------- derived facts ----------
  const lessonMinutes = id => {
    const l = QM.lessons[id];
    if (!l || !l.lecture || !l.lecture.length) return l && l.minutes ? l.minutes : 0;
    if (!l._tl) l._tl = QM.buildTimeline(l);
    return l._tl.total / 60;
  };
  const hasContent = id => { const l = QM.lessons[id]; return !!(l && l.lecture && l.lecture.length); };
  const status = id => {
    const p = QM.store.lesson(id);
    if (p.done) return 'done';
    const tried = Object.keys(p.problems || {}).length;
    return (p.watched > 0.05 || tried) ? 'started' : 'new';
  };
  const progressFrac = () => { const ids = QM.order(); if (!ids.length) return 0; return ids.filter(id => status(id) === 'done').length / ids.length; };
  function stats() {
    const ids = QM.order().filter(hasContent);
    let mins = 0, sims = new Set(), probs = 0;
    ids.forEach(id => { const l = QM.lessons[id]; mins += lessonMinutes(id); (l.explore || []).forEach(e => sims.add(e.sim)); probs += (l.problems || []).length; });
    return { lessons: ids.length, minutes: mins, sims: sims.size, problems: probs };
  }

  // ---------- shell ----------
  function appRoot() {
    let el = document.getElementById('app');
    if (!el) { el = document.createElement('div'); el.id = 'app'; document.body.appendChild(el); }
    return el;
  }
  function shell() {
    const app = appRoot();
    app.innerHTML = '';
    const nav = h('nav', { class: 'topnav', 'aria-label': 'Main' },
      h('a', { href: '#home', text: 'Course', 'data-r': 'home' }),
      h('a', { href: '#formulas', text: 'Formulas', class: 'opt', 'data-r': 'formulas' }),
      h('a', { href: '#glossary', text: 'Glossary', class: 'opt', 'data-r': 'glossary' }),
      h('a', { href: '#about', text: 'About', 'data-r': 'about' }));
    const top = h('header', { class: 'topbar' }, h('div', { class: 'wrap' },
      h('a', { class: 'brand', href: '#home', 'aria-label': 'Quantum Mechanics, course home', html: '<span class="brand-name"><b>QUANTUM MECHANICS</b>' + (COURSE.subtitle ? '<span>' + COURSE.subtitle + '</span>' : '') + '</span>' }), nav));
    const note = COURSE.disclaimer ? h('div', { class: 'ai-note', role: 'note', text: COURSE.disclaimer }) : null;
    const main = h('main', { id: 'main', tabindex: '-1' });
    const foot = h('footer', { class: 'site' }, h('div', { class: 'wrap' },
      h('p', { html: 'Original course material, written for this course' + (COURSE.disclaimer ? ' by AI. It may contain errors' : '') + '. <a class="ll-link" href="#about">About and credits</a>.' }),
      // the owner's legal line: plain words, no logo (courseInfo.legal, courseInfo.copyright; the text of the terms is QM.termsText)
      COURSE.legal ? h('p', { class: 'legal' }, COURSE.legal + ' ', QM.termsText ? h('a', { class: 'll-link', href: '#terms', text: 'Disclaimer and terms of use' }) : null, QM.termsText ? '. ' : '', COURSE.copyright ? h('span', { style: { whiteSpace: 'nowrap' }, text: COURSE.copyright + '.' }) : null) : null));
    if (note) app.append(note);
    app.append(top, main, foot);
    return main;
  }

  // ---------- routing ----------
  function route() {
    const raw = (location.hash || '').replace(/^#/, '') || 'home';
    dispose();
    const main = document.getElementById('main') || shell();
    main.innerHTML = '';
    let page = 'home', section = null;
    const lm = raw.match(/^([a-z]+\d*l\d+)(?:-([a-z]+))?$/);
    try {
      if (lm && QM.lessons[lm[1]]) { page = 'lesson'; section = lm[2]; renderLesson(main, lm[1], section); }
      else if (QM.unitMap[raw]) { page = 'unit'; renderUnit(main, raw); }
      else if (raw === 'formulas') { page = 'formulas'; renderFormulas(main); }
      else if (raw === 'glossary') { page = 'glossary'; renderGlossary(main); }
      else if (raw === 'about') { page = 'about'; renderAbout(main); }
      else if (raw === 'terms' && QM.termsText) { page = 'terms'; renderTerms(main); }
      else renderHome(main);
    } catch (e) {
      QM.reportError('route:' + raw, e);
      main.appendChild(h('div', { class: 'wrap', style: { padding: '40px 0' } }, h('h2', { text: 'This page could not be shown.' }), h('p', { class: 'muted', text: String(e.message) })));
    }
    document.querySelectorAll('.topnav a').forEach(a => a.setAttribute('aria-current', a.dataset.r === page || (a.dataset.r === 'home' && (page === 'unit' || page === 'lesson')) ? 'page' : 'false'));
    if (!section) root.scrollTo(0, 0);
  }

  // ---------- home ----------
  function renderHome(main) {
    const st = stats();
    const last = QM.store.load().last;
    const first = QM.order().find(hasContent) || QM.order()[0];
    const nextUp = last && QM.lessons[last] ? last : null;
    const wrap = h('div', { class: 'wrap' });
    const figure = h('figure', { class: 'hero-figure', style: { margin: 0 } }, h('figcaption', null, h('span', { text: 'Ψ(x,t), three oscillator states · color shows phase' })));
    const heroText = h('div', null,
      h('div', { class: 'eyebrow accent', text: 'Interactive course' }),
      h('h1', { class: 'display', html: 'Quantum<br>mechanics' }),
      h('p', { class: 'lede', text: QM.parts ? 'A complete first course in quantum mechanics, built from the ground up: narrated lectures that go one step at a time, simulations you can run, worked examples, and problem sets with full solutions. Written for people who know calculus. Everything else, from complex numbers to linear algebra, is taught along the way.' : 'A complete first course in quantum mechanics: short narrated lectures, simulations you can run, worked examples, and problem sets with full solutions. Written for people who know calculus and linear algebra and want a real working understanding.' }),
      h('div', { class: 'hero-actions' },
        nextUp ? h('a', { class: 'btn primary', href: '#' + nextUp, text: 'Continue ' + QM.lessonCode(nextUp) + ': ' + QM.lessons[nextUp].title }) : h('a', { class: 'btn primary', href: '#' + first, text: 'Start with lesson ' + QM.lessonCode(first) }),
        h('a', { class: 'btn', href: '#about', text: 'How the course works' })),
      h('div', { class: 'stats' },
        statEl(st.lessons, st.lessons === 1 ? 'Lesson' : 'Lessons'), statEl(Math.round(st.minutes), Math.round(st.minutes) === 1 ? 'Minute of lecture' : 'Minutes of lecture'), statEl(st.sims, st.sims === 1 ? 'Simulation' : 'Simulations'), statEl(st.problems, st.problems === 1 ? 'Problem' : 'Problems')));
    wrap.appendChild(h('section', { class: 'hero' }, heroText, figure));
    if (COURSE.experiment) wrap.appendChild(h('section', { class: 'made-note', 'aria-label': 'How this course was made' }, h('div', { class: 'eyebrow accent', text: 'How this course was made' }), h('p', { text: COURSE.experiment })));
    heroAnimation(figure);

    const pf = progressFrac();
    const unitsSec = h('section', { class: 'section', id: 'units' },
      h('div', { class: 'section-head' }, h('div', null, h('div', { class: 'eyebrow', text: 'Syllabus' }), h('h2', { text: QM.parts ? 'From calculus to Bell’s theorem, one step at a time' : QM.units.length + ' units, from the wave function to Bell’s theorem' })),
        h('div', { style: { minWidth: '200px' } }, h('div', { class: 'eyebrow', style: { marginBottom: '6px' }, text: Math.round(pf * 100) + '% complete' }), h('div', { class: 'bar' }, h('i', { style: { width: (pf * 100) + '%' } })))),
      QM.parts ? h('div', { class: 'parts' }, QM.parts.map(pt => { const us = QM.units.filter(u => u.part === pt.id); if (!us.length) return null; return h('div', { class: 'part' }, h('div', { class: 'part-head' }, h('h3', { text: pt.title }), pt.blurb ? h('p', { class: 'muted', text: pt.blurb }) : null), h('div', { class: 'units' }, us.map(unitCard))); })) : h('div', { class: 'units' }, QM.units.map(unitCard)));
    wrap.appendChild(unitsSec);
    wrap.appendChild(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('div', null, h('div', { class: 'eyebrow', text: 'Each lesson' }), h('h2', { text: 'Watch, explore, work it, review' }))),
      h('div', { class: 'howto' },
        howItem('01', 'Watch', QM.parts ? 'A narrated, animated lecture of seven to ten minutes that can pause after every step. Captions, transcript, and adjustable speed.' : 'A narrated, animated lecture, usually four to seven minutes. Captions, transcript, and adjustable speed.'),
        howItem('02', 'Explore', 'A simulation built around the lesson, with short tasks that ask you to predict before you look.'),
        howItem('03', 'Work it', 'Worked examples you reveal one step at a time, then problems with hints, answer checking, and full solutions.'),
        howItem('04', 'Review', 'Key ideas, the equations to remember, and new terms. Everything feeds the formula sheet and glossary.'))));
    main.appendChild(wrap);
  }
  const statEl = (n, label) => h('div', { class: 'stat' }, h('b', { class: 'num', text: String(n) }), h('span', { text: label }));
  const howItem = (n, t, d) => h('div', null, h('div', { class: 'eyebrow accent', text: n }), h('h4', { text: t }), h('p', { text: d }));
  function unitCard(u) {
    const ids = u.lessons.filter(id => QM.lessons[id]);
    const mins = ids.reduce((a, id) => a + lessonMinutes(id), 0);
    return h('article', { class: 'unit-card' },
      h('div', { class: 'unit-top' }, h('div', { class: 'unit-num', text: String(u.num) }),
        h('div', { style: { minWidth: '0' } }, h('h3', null, h('a', { href: '#' + u.id, text: u.title })), h('div', { class: 'eyebrow', style: { marginTop: '6px' }, text: ids.length + (ids.length === 1 ? ' lesson · ' : ' lessons · ') + Math.round(mins) + ' min' }))),
      u.blurb ? h('p', { class: 'muted', style: { margin: 0, fontSize: '15px' }, text: u.blurb }) : null,
      h('ul', { class: 'lesson-list' }, ids.map(id => h('li', null, h('a', { href: '#' + id },
        h('span', { class: 'ln', html: '<span class="status-dot ' + status(id) + '"></span>' + QM.lessonCode(id) }),
        h('span', { class: 'lt', text: QM.lessons[id].title }),
        h('span', { class: 'lm', text: hasContent(id) ? Math.max(1, Math.round(lessonMinutes(id))) + ' min' : '' }))))));
  }
  function heroAnimation(fig) {
    const cv = QM.plot.canvas(fig, { aspect: 4 / 3 });
    cv.box.style.position = 'absolute'; cv.box.style.inset = '0'; cv.box.style.aspectRatio = '';
    cv.fit();
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = [[0, 0.62, 0], [1, 0.62, 0.8], [2, 0.48, 2.1]];
    const norm = Math.sqrt(c.reduce((a, q) => a + q[1] * q[1], 0));
    const n = 360, xs = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n), V = new Float64Array(n);
    const basis = c.map(q => { const arr = new Float64Array(n); return arr; });
    for (let i = 0; i < n; i++) { xs[i] = -4.2 + 8.4 * i / (n - 1); V[i] = 0.5 * xs[i] * xs[i]; c.forEach((q, k) => { basis[k][i] = QM.num.hoPsi(q[0], xs[i]); }); }
    const th = QM.palette.dark;
    let t0 = performance.now(), raf = 0, alive = true;
    const draw = () => {
      if (!alive) return;
      const t = reduce ? 1.2 : (performance.now() - t0) / 1000 * 0.9;
      cv.begin();
      const ctx = cv.ctx, w = cv.w, hh = cv.h;
      const F = QM.plot.frame(18, 26, w - 36, hh - 76, [-4.2, 4.2], [0, 1.25]);
      for (let i = 0; i < n; i++) {
        let r = 0, m = 0;
        c.forEach((q, k) => { const E = q[0] + 0.5, ph = -E * t + q[2]; r += q[1] / norm * basis[k][i] * Math.cos(ph); m += q[1] / norm * basis[k][i] * Math.sin(ph); });
        re[i] = r; im[i] = m;
      }
      QM.plot.potential(ctx, F, xs, V, th, { scale: 0.13, alpha: 0.35 });
      QM.plot.phaseArea(ctx, F, xs, re, im, { scale: 1.45, mode: 'dark', outlineColor: '#F8F8F8' });
      // expectation value marker
      let ex = 0, w0 = 0; for (let i = 0; i < n; i++) { const p = re[i] * re[i] + im[i] * im[i]; ex += p * xs[i]; w0 += p; }
      ex /= w0;
      QM.plot.vline(ctx, F, ex, { color: '#D9B9F0', width: 1.5, y0: 0, y1: 1.18 });
      QM.plot.text(ctx, '⟨x⟩', F.X(ex) + 6, F.Y(1.14), { size: 13, color: '#D9B9F0', font: QM.plot.fonts.mono(12) });
      QM.plot.stamp(ctx, w, 22, th, { size: 12, pad: 14 });
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    const go = () => { cancelAnimationFrame(raf); draw(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    disposables.push(() => { alive = false; cancelAnimationFrame(raf); cv.destroy && cv.destroy(); });
  }

  // ---------- unit ----------
  function renderUnit(main, uid) {
    const u = QM.unitMap[uid];
    const ids = u.lessons.filter(id => QM.lessons[id]);
    const wrap = h('div', { class: 'wrap' });
    wrap.appendChild(h('div', { class: 'crumbs', style: { paddingTop: '24px' } }, h('a', { class: 'eyebrow', href: '#home', text: 'Course' }), h('span', { class: 'eyebrow', text: '/' }), h('span', { class: 'eyebrow', text: 'Unit ' + u.num })));
    wrap.appendChild(h('section', { class: 'unit-hero' }, h('div', { class: 'unit-num', text: String(u.num) }),
      h('div', { style: { minWidth: '0' } }, h('h1', { text: u.title }), u.blurb ? h('p', { class: 'lede', style: { marginTop: '10px' }, text: u.blurb }) : null)));
    wrap.appendChild(h('div', { class: 'lesson-rows' }, ids.map(id => {
      const l = QM.lessons[id];
      return h('a', { class: 'lesson-row', href: '#' + id },
        h('span', { class: 'ln', text: QM.lessonCode(id) }),
        h('div', { style: { minWidth: '0' } }, h('h3', { text: l.title }), l.hook ? h('p', { html: QM.mdInline(l.hook) }) : null),
        h('div', { class: 'meta' }, h('span', { class: 'pill' + (status(id) === 'done' ? ' done' : ''), text: status(id) === 'done' ? 'Complete' : hasContent(id) ? Math.max(1, Math.round(lessonMinutes(id))) + ' min' : 'Soon' }),
          (l.problems || []).length ? h('span', { class: 'eyebrow', text: l.problems.length + ' problems' }) : null));
    })));
    const ui = QM.units.indexOf(u);
    const nav = h('div', { class: 'lesson-nav' });
    if (ui > 0) nav.appendChild(h('a', { href: '#' + QM.units[ui - 1].id }, h('span', { class: 'eyebrow', text: '← Unit ' + QM.units[ui - 1].num }), h('b', { text: QM.units[ui - 1].title })));
    if (ui + 1 < QM.units.length) nav.appendChild(h('a', { class: 'next', href: '#' + QM.units[ui + 1].id }, h('span', { class: 'eyebrow', text: 'Unit ' + QM.units[ui + 1].num + ' →' }), h('b', { text: QM.units[ui + 1].title })));
    wrap.appendChild(nav);
    main.appendChild(wrap);
  }

  // ---------- lesson ----------
  function renderLesson(main, id, section) {
    const l = QM.lessons[id];
    const u = QM.unitMap[l.unit];
    QM.store.setLast(id);
    const code = QM.lessonCode(id);
    const wrap = h('div', { class: 'wrap' });
    const metaPills = h('div', { class: 'lesson-meta' });
    const statusPill = h('span', { class: 'pill' });
    const paintStatus = () => { const s = status(id); statusPill.textContent = s === 'done' ? 'Complete' : s === 'started' ? 'In progress' : 'Not started'; statusPill.className = 'pill' + (s === 'done' ? ' done' : s === 'started' ? ' accent' : ''); };
    paintStatus();
    if (hasContent(id)) metaPills.append(h('span', { class: 'pill', text: Math.max(1, Math.round(lessonMinutes(id))) + ' min lecture' }));
    if ((l.explore || []).length) metaPills.append(h('span', { class: 'pill', text: l.explore.length + (l.explore.length > 1 ? ' simulations' : ' simulation') }));
    if ((l.problems || []).length) metaPills.append(h('span', { class: 'pill', text: l.problems.length + ' problems' }));
    metaPills.append(statusPill);
    wrap.appendChild(h('header', { class: 'lesson-head' },
      h('div', { class: 'crumbs' }, h('a', { class: 'eyebrow', href: '#home', text: 'Course' }), h('span', { class: 'eyebrow', text: '/' }), h('a', { class: 'eyebrow', href: '#' + u.id, text: 'Unit ' + u.num + ' · ' + u.title })),
      h('div', { class: 'eyebrow accent', text: 'Lesson ' + code }),
      h('h1', { text: l.title }),
      l.hook ? h('p', { class: 'lede', html: QM.mdInline(l.hook) }) : null,
      metaPills));
    const secs = [];
    const col = h('div', { style: { minWidth: '0' } });
    const addSec = (key, title, eyebrow, body) => {
      const sec = h('section', { class: 'lsec', id: id + '-' + key }, h('header', null, h('h2', null, title, eyebrow ? h('small', { text: eyebrow }) : null)), body);
      col.appendChild(sec); secs.push({ key: key, title: title, el: sec });
      return sec;
    };
    if (!hasContent(id)) {
      col.appendChild(h('div', { class: 'empty', text: 'This lesson is not available yet.' }));
    } else {
      // lecture
      const lecBody = h('div');
      if ((l.objectives || []).length) lecBody.appendChild(h('div', { style: { marginBottom: '18px' } }, h('div', { class: 'eyebrow', style: { marginBottom: '8px' }, text: 'By the end you can' }), h('ul', { class: 'objectives' }, l.objectives.map(o => h('li', null, h('span', { class: 'prose', html: QM.mdInline(o) }))))));
      const holder = h('div');
      lecBody.appendChild(holder);
      addSec('lecture', 'Lecture', Math.max(1, Math.round(lessonMinutes(id))) + ' min', lecBody);
      const player = new QM.Player(holder, l, { onProgress: () => { paintStatus(); } });
      disposables.push(() => player.destroy());
      lecBody.appendChild(h('p', { class: 'player-note', text: 'With Auto-pause on, the lecture stops after each step so you can think; press Space or Continue to go on. Turn it off in the controls to watch straight through. Arrow keys move between steps, C toggles captions, and the speed button goes down to 0.75×.' }));
      // explore
      if ((l.explore || []).length) {
        const exBody = h('div');
        l.explore.forEach((ex, k) => {
          const item = h('div', { class: 'explore-item' });
          if (ex.intro) item.appendChild(h('div', { class: 'prose', html: QM.md(ex.intro) }));
          const slot = h('div', { style: { minHeight: '320px' } });
          item.appendChild(slot);
          if ((ex.tasks || []).length) {
            const tasks = h('div', { class: 'tasks' }, ex.tasks.map((t, j) => {
              const key = k + ':' + j;
              const cb = h('input', { type: 'checkbox', id: id + '-task-' + k + '-' + j, 'aria-label': 'Mark task done' });
              cb.checked = !!(QM.store.lesson(id).tasks || {})[key];
              cb.addEventListener('change', () => QM.store.update(id, p => { p.tasks = p.tasks || {}; p.tasks[key] = cb.checked; }));
              return h('div', { class: 'task' }, h('div', { class: 'prose', html: QM.md(t) }), cb);
            }));
            item.appendChild(h('div', { class: 'eyebrow', style: { marginTop: '20px' }, text: 'Try this' }));
            item.appendChild(tasks);
          }
          exBody.appendChild(item);
          lazy(slot, () => { slot.style.minHeight = ''; const inst = QM.mountSim(slot, ex.sim, Object.assign({ title: ex.title }, ex.config || {})); disposables.push(() => inst.destroy()); });
        });
        addSec('explore', 'Explore', null, exBody);
      }
      if ((l.examples || []).length) addSec('examples', 'Worked examples', null, h('div', null, l.examples.map((ex, k) => QM.renderExample(ex, k))));
      if ((l.problems || []).length) addSec('practice', 'Practice', l.problems.length + ' problems', h('div', { class: 'problems' }, l.problems.map((p, k) => QM.renderProblem(id, p, k))));
      // summary
      const sum = h('div', { class: 'summary-grid' });
      if ((l.keyIdeas || []).length) sum.appendChild(h('div', null, h('h3', { style: { marginBottom: '12px' }, text: 'Key ideas' }), h('ul', { class: 'keyideas' }, l.keyIdeas.map(k => h('li', null, h('span', { class: 'prose', html: QM.mdInline(k) }))))));
      if ((l.equations || []).length) sum.appendChild(h('div', { style: { minWidth: '0' } }, h('h3', { style: { marginBottom: '8px' }, text: 'Equations to know' }), h('div', { class: 'eqlist' }, l.equations.map(eq => h('div', { class: 'eqitem' }, eq.label ? h('div', { class: 'eyebrow', text: eq.label }) : null, h('div', { class: 'mathblock', html: QM.tex(eq.tex, true) }))))));
      if ((l.terms || []).length) sum.appendChild(h('div', null, h('h3', { style: { marginBottom: '12px' }, text: 'New terms' }), h('dl', { class: 'terms' }, l.terms.map(t => [h('dt', { text: t.term }), h('dd', { html: QM.mdInline(t.def) })]).flat())));
      const sumWrap = h('div', null, sum);
      if ((l.further || []).length) sumWrap.appendChild(h('div', { class: 'further', style: { marginTop: '24px' } }, h('div', { class: 'eyebrow', style: { marginBottom: '6px' }, text: 'Going further' }), h('div', { class: 'prose', html: QM.md(l.further.map(f => '- ' + f).join('\n')) })));
      addSec('summary', 'Summary', null, sumWrap);
      // completion
      const doneBtn = h('button', { class: 'btn', type: 'button' });
      const paintDone = () => { const d = QM.store.lesson(id).done; doneBtn.innerHTML = d ? QM.icon('check', 'icon') + '<span>Completed</span>' : '<span>Mark lesson complete</span>'; doneBtn.className = 'btn' + (d ? '' : ' primary'); paintStatus(); };
      doneBtn.addEventListener('click', () => { QM.store.update(id, p => { p.done = !p.done; }); paintDone(); });
      paintDone();
      const solved = () => Object.values(QM.store.lesson(id).problems || {}).filter(v => v === 'correct' || v === 'self-good').length;
      const prog = h('div', { class: 'grow' }, h('div', { class: 'eyebrow', text: 'Your progress here' }), h('div', { class: 'muted', style: { fontSize: '15px' }, text: Math.round((QM.store.lesson(id).watched || 0) * 100) + '% of the lecture watched · ' + solved() + ' of ' + (l.problems || []).length + ' problems solved' }));
      col.appendChild(h('div', { class: 'complete-bar' }, prog, doneBtn));
      QM.onProgress = () => { paintStatus(); };
    }
    // prev / next
    const order = QM.order(), idx = order.indexOf(id);
    const nav = h('div', { class: 'lesson-nav' });
    if (idx > 0) nav.appendChild(h('a', { href: '#' + order[idx - 1] }, h('span', { class: 'eyebrow', text: '← ' + QM.lessonCode(order[idx - 1]) }), h('b', { text: QM.lessons[order[idx - 1]].title })));
    if (idx + 1 < order.length) nav.appendChild(h('a', { class: 'next', href: '#' + order[idx + 1] }, h('span', { class: 'eyebrow', text: QM.lessonCode(order[idx + 1]) + ' →' }), h('b', { text: QM.lessons[order[idx + 1]].title })));
    col.appendChild(nav);
    // jump links & toc
    const jump = h('nav', { class: 'jump', 'aria-label': 'Lesson sections' }, secs.map(s => h('a', { href: '#' + id + '-' + s.key, text: s.title, onClick: e => { e.preventDefault(); scrollToSec(s.el); } })));
    const tocLinks = secs.map(s => h('a', { href: '#' + id + '-' + s.key, text: s.title, onClick: e => { e.preventDefault(); scrollToSec(s.el); } }));
    const toc = h('nav', { class: 'toc', 'aria-label': 'On this page' }, h('div', { class: 'eyebrow', text: 'On this page' }), tocLinks,
      h('div', { class: 'toc-progress' }, h('div', { class: 'eyebrow', style: { padding: 0 }, text: 'Unit ' + u.num + ' progress' }), h('div', { class: 'bar' }, h('i', { style: { width: (100 * u.lessons.filter(x => status(x) === 'done').length / Math.max(1, u.lessons.length)) + '%' } }))));
    wrap.appendChild(jump);
    wrap.appendChild(h('div', { class: 'lesson-grid' }, col, toc));
    main.appendChild(wrap);
    // highlight toc entry in view
    if (root.IntersectionObserver && secs.length) {
      const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { const k = secs.findIndex(s => s.el === e.target); tocLinks.forEach((a, j) => a.classList.toggle('on', j === k)); } }); }, { rootMargin: '-30% 0px -60% 0px' });
      secs.forEach(s => io.observe(s.el));
      disposables.push(() => io.disconnect());
    }
    if (section) { const s = secs.find(x => x.key === section); if (s) setTimeout(() => scrollToSec(s.el, true), 60); }
  }
  function scrollToSec(el, instant) { const y = el.getBoundingClientRect().top + root.scrollY - 70; root.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' }); }
  function lazy(el, fn) {
    if (!root.IntersectionObserver) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); try { fn(); } catch (e) { QM.reportError('lazy-mount', e); } } }, { rootMargin: '300px' });
    io.observe(el);
    disposables.push(() => io.disconnect());
  }

  // ---------- formula sheet ----------
  function renderFormulas(main) {
    const wrap = h('div', { class: 'wrap' });
    wrap.appendChild(h('header', { class: 'lesson-head' }, h('div', { class: 'eyebrow accent', text: 'Reference' }), h('h1', { text: 'Formula sheet' }), h('p', { class: 'lede', text: 'The equations each lesson asks you to know, collected in course order. Select any lesson code to go back to where it was introduced.' })));
    QM.units.forEach(u => {
      const items = [];
      u.lessons.forEach(id => { const l = QM.lessons[id]; (l && l.equations || []).forEach(eq => items.push({ id: id, eq: eq })); });
      if (!items.length) return;
      wrap.appendChild(h('section', { class: 'ref-unit' }, h('h2', { text: 'Unit ' + u.num + ' · ' + u.title }),
        h('div', { class: 'ref-grid' }, items.map(it => h('div', { class: 'eqitem' }, h('div', { class: 'eyebrow' }, h('a', { href: '#' + it.id, text: QM.lessonCode(it.id) }), it.eq.label ? ' · ' + it.eq.label : ''), h('div', { class: 'mathblock', html: QM.tex(it.eq.tex, true) }))))));
    });
    main.appendChild(wrap);
  }

  // ---------- glossary ----------
  function renderGlossary(main) {
    const wrap = h('div', { class: 'wrap' });
    const all = [];
    QM.order().forEach(id => (QM.lessons[id].terms || []).forEach(t => all.push({ id: id, term: t.term, def: t.def })));
    all.sort((a, b) => a.term.localeCompare(b.term));
    const box = h('input', { class: 'searchbox', type: 'search', id: 'glossary-search', placeholder: 'Filter terms', 'aria-label': 'Filter terms' });
    const list = h('dl', { class: 'terms ref-grid', style: { marginTop: '20px' } });
    const draw = () => {
      const q = box.value.trim().toLowerCase();
      list.innerHTML = '';
      all.filter(t => !q || t.term.toLowerCase().includes(q) || t.def.toLowerCase().includes(q)).forEach(t => list.append(h('div', { class: 'eqitem' }, h('dt', null, t.term, ' ', h('a', { class: 'eyebrow', href: '#' + t.id, text: QM.lessonCode(t.id) })), h('dd', { html: QM.mdInline(t.def) }))));
      if (!list.children.length) list.append(h('p', { class: 'muted', text: 'No terms match that filter.' }));
    };
    box.addEventListener('input', draw);
    wrap.appendChild(h('header', { class: 'lesson-head' }, h('div', { class: 'eyebrow accent', text: 'Reference' }), h('h1', { text: 'Glossary' }), h('p', { class: 'lede', text: all.length + ' terms defined across the course.' }), box));
    wrap.appendChild(list);
    draw();
    main.appendChild(wrap);
  }

  // ---------- terms ----------
  function renderTerms(main) {
    const wrap = h('div', { class: 'wrap' });
    wrap.appendChild(h('header', { class: 'lesson-head' }, h('div', { class: 'eyebrow accent', text: 'The fine print' }), h('h1', { text: 'Disclaimer and terms of use' }),
      COURSE.termsUpdated ? h('p', { class: 'muted', style: { margin: '0', fontSize: '14px' }, text: 'Last updated ' + COURSE.termsUpdated }) : null));
    wrap.appendChild(h('div', { class: 'prose', style: { paddingBottom: '48px' }, html: QM.md(QM.termsText) }));
    main.appendChild(wrap);
  }

  // ---------- about ----------
  function renderAbout(main) {
    const wrap = h('div', { class: 'wrap' });
    const md = QM.aboutText || '';
    wrap.appendChild(h('header', { class: 'lesson-head' }, h('div', { class: 'eyebrow accent', text: 'About' }), h('h1', { text: 'How this course works' })));
    wrap.appendChild(h('div', { class: 'prose', style: { paddingBottom: '48px' }, html: QM.md(md) }));
    const reset = h('button', { class: 'btn sm', type: 'button', text: 'Clear my progress on this device' });
    let armed = false;
    reset.addEventListener('click', () => { if (!armed) { armed = true; reset.textContent = 'Select again to confirm'; return; } QM.store.reset(); reset.textContent = 'Progress cleared'; armed = false; });
    wrap.appendChild(h('div', { style: { paddingBottom: '48px' } }, reset));
    main.appendChild(wrap);
  }

  // ---------- test hooks (used by tools/test.mjs) ----------
  QM.test = {
    player: null, box: null,
    open(id) {
      dispose();
      const app = appRoot(); app.innerHTML = '';
      document.body.style.margin = '0';
      const box = this.box = h('div', { style: { width: '1280px', position: 'absolute', left: '0', top: '0', background: '#0A0A0B' } });
      app.appendChild(box);
      this.player = new QM.Player(box, QM.lessons[id], { test: true });
      const tl = this.player.timeline;
      return { beats: tl.beats.map(b => ({ start: b.start, end: b.end, scene: b.scene, segs: b.segs.length })), scenes: tl.scenes.length, total: tl.total };
    },
    beat(i, frac) { const b = this.player.timeline.beats[i]; const t = b.start + (b.end - b.start) * (frac === undefined ? 0.6 : frac); this.player.renderAt(t); return t; },
    at(t) { this.player.renderAt(t); return t; },
    sims(id, mode) {
      dispose();
      const app = appRoot(); app.innerHTML = '';
      if (mode) document.documentElement.setAttribute('data-theme', mode);
      const box = h('div', { style: { width: '1100px', padding: '16px', background: 'var(--bg)' } });
      app.appendChild(box);
      const insts = (QM.lessons[id].explore || []).map((ex, k) => { const slot = h('div', { id: 'sim-' + k, style: { marginBottom: '24px' } }); box.appendChild(slot); return QM.mountSim(slot, ex.sim, Object.assign({ title: ex.title }, ex.config || {})); });
      return insts.length;
    },
    // Enter each problem's reference answer through the real UI and report whether it is accepted.
    practice(id) {
      dispose();
      const app = appRoot(); app.innerHTML = '';
      const l = QM.lessons[id], box = h('div'); app.appendChild(box);
      const out = [];
      (l.examples || []).forEach((ex, k) => { const el = QM.renderExample(ex, k); box.appendChild(el); const all = [...el.querySelectorAll('button')].find(b => /Show all/.test(b.textContent)); if (all) all.click(); out.push({ id: 'example' + (k + 1), ok: el.querySelectorAll('.step').length === (ex.steps || []).length }); });
      (l.problems || []).forEach((p, k) => {
        const card = QM.renderProblem(id, p, k); box.appendChild(card);
        const t = p.type || 'open';
        const fb = () => card.querySelector('.feedback');
        if (t === 'numeric' || t === 'expr' || t === 'complex') {
          const input = card.querySelector('input[type="text"]');
          input.value = t === 'numeric' ? String(p.answer) : t === 'complex' ? String(Array.isArray(p.answer) ? p.answer[0] : p.answer) : p.answer;
          input.dispatchEvent(new Event('input'));
          card.querySelector('.answer-row .btn.primary').click();
          out.push({ id: p.id || 'p' + (k + 1), type: t, ok: !!(fb() && fb().classList.contains('ok')), msg: fb() ? fb().textContent.slice(0, 120) : 'no feedback' });
        } else if (t === 'choice' || t === 'multi') {
          const opts = card.querySelectorAll('.choice-opt');
          (t === 'multi' ? p.answer : [p.answer]).forEach(i => opts[i] && opts[i].click());
          card.querySelector('.answer-row .btn.primary').click();
          out.push({ id: p.id || 'p' + (k + 1), type: t, ok: !!(fb() && fb().classList.contains('ok')), msg: fb() ? fb().textContent.slice(0, 120) : 'no feedback' });
        }
        // hints and solution open without errors
        const hb = [...card.querySelectorAll('button')].find(b => /^Hint/.test(b.textContent.trim())); if (hb) hb.click();
        const sb = [...card.querySelectorAll('button')].find(b => /full solution/.test(b.textContent)); if (sb) sb.click();
      });
      return out;
    },
    errors() { return { runtime: (QM.runtimeErrors || []).slice(), tex: (QM.texErrors || []).slice(), load: (QM.loadErrors || []).slice() }; },
    page(hash) { const app = appRoot(); if (!document.getElementById('main')) { app.innerHTML = ''; } history.replaceState(null, '', '#' + hash); route(); return true; }
  };

  // ---------- boot ----------
  QM.start = function () {
    shell();
    root.addEventListener('hashchange', route);
    const go = () => route();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
  };
})(typeof window !== 'undefined' ? window : globalThis);
