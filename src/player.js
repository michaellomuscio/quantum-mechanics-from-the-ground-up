/* Lecture player: narration clock (recorded audio, or estimated timing with optional browser speech),
   scene spans, captions, transcript, in-video questions, and progress tracking. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const U = QM.u, h = QM.h;
  const W = 1280, H = 720;
  const PRE = 0.25;     // visual change leads its first spoken segment
  const GAP_SEG = 0.55; // estimated-mode pauses (match tools/narrate.py)
  const GAP_BEAT = 1.3;

  // ---------- timeline ----------
  QM.buildTimeline = function (lesson) {
    const beats = lesson.lecture || [];
    const nar = QM.narrationData && QM.narrationData[lesson.id];
    const segsOf = b => U.segments(b.say);
    let audio = null;
    if (nar && nar.beats && nar.beats.length === beats.length && beats.every((b, i) => segsOf(b).length === nar.beats[i].length)) {
      const stale = nar.hash && nar.hash !== QM.narrationHash(lesson);
      // Recorded narration that no longer matches the script is ignored rather than played out of sync.
      if (!stale) audio = { file: nar.file, dur: nar.dur };
    }
    const tl = { beats: [], scenes: [], total: 0, audio: audio };
    let t = 0.35;
    beats.forEach((b, i) => {
      const texts = segsOf(b);
      const segs = [];
      if (audio) {
        nar.beats[i].forEach((se, k) => segs.push({ start: se[0], end: se[1], text: texts[k] }));
      } else {
        texts.forEach(txt => { const d = U.estSeconds(txt); segs.push({ start: t, end: t + d, text: txt }); t += d + GAP_SEG; });
        t += GAP_BEAT - GAP_SEG + (b.hold || 0);
        if (!texts.length) t += Math.max(1.5, b.hold || 0);
      }
      tl.beats.push({ i: i, def: b, segs: segs, section: b.section, ask: b.ask, show: b.show });
    });
    // beat boundaries
    tl.beats.forEach((b, i) => {
      if (i === 0) b.start = 0;
      else {
        const first = b.segs[0];
        const prevEnd = tl.beats[i - 1].segs.length ? tl.beats[i - 1].segs[tl.beats[i - 1].segs.length - 1].end : tl.beats[i - 1].start + 1.5;
        b.start = first ? Math.max(prevEnd + 0.05, first.start - PRE) : prevEnd + 0.5;
      }
    });
    const lastB = tl.beats[tl.beats.length - 1];
    const endGuess = lastB ? (lastB.segs.length ? lastB.segs[lastB.segs.length - 1].end + 1.2 : lastB.start + 2) : 1;
    tl.total = audio && audio.dur ? Math.max(audio.dur, endGuess - 1.0) : endGuess;
    tl.beats.forEach((b, i) => { b.end = i + 1 < tl.beats.length ? tl.beats[i + 1].start : tl.total; });
    // scene spans
    tl.beats.forEach((b, i) => {
      const startsNew = i === 0 || (b.show && !b.show.continue);
      if (startsNew) {
        const spec = b.show && !b.show.continue ? b.show : { type: 'title', kicker: 'LESSON ' + QM.lessonCode(lesson.id), title: lesson.title, sub: lesson.hook || '' };
        tl.scenes.push({ spec: spec, beats: [i], start: b.start });
      } else tl.scenes[tl.scenes.length - 1].beats.push(i);
      b.scene = tl.scenes.length - 1;
    });
    tl.scenes.forEach((sc, k) => {
      const sp = sc.spec;
      if (/^u\d+l\d+$/.test(lesson.id) && sp && !sp._autoOffset && sp.offset === undefined && !sp.at && ['bullets', 'eq', 'cards'].indexOf(sp.type) >= 0) {
        const list = sp.items || sp.lines || sp.cards || [];
        const defaults = list.every(x => typeof x === 'string' || x.at === undefined);
        const nSegs = sc.beats.reduce((a, bi) => a + tl.beats[bi].segs.length, 0);
        if (defaults && list.length >= 2 && nSegs === list.length + 1) { sp.offset = 1; sp._autoOffset = true; }
      }
      sc.end = k + 1 < tl.scenes.length ? tl.scenes[k + 1].start : tl.total;
      sc.cues = [];
      sc.beats.forEach(bi => tl.beats[bi].segs.forEach(se => sc.cues.push(Math.max(0, se.start - sc.start))));
      if (!sc.cues.length) sc.cues.push(0);
      sc.cues[0] = 0;
    });
    return tl;
  };
  QM.narrationHash = function (lesson) {
    return U.hash((lesson.lecture || []).map(b => U.segments(b.say).join('|')).join('||'));
  };

  // ---------- player ----------
  QM.Player = function (container, lesson, opts) {
    opts = opts || {};
    const self = this;
    const tl = this.timeline = QM.buildTimeline(lesson);
    const prefs = QM.store.load();
    let rate = prefs.rate || 1;
    let captionsOn = prefs.captions !== false;
    let stepMode = prefs.stepMode !== false; // pause at the end of every step until the learner continues
    const stepped = new Set();
    let stepWait = null;
    let playing = false, clock = 0, lastFrame = 0, raf = 0, dirty = true, destroyed = false, started = false;
    let curScene = null, waitingAsk = null;
    const answered = {};
    let maxSeen = (QM.store.lesson(lesson.id).watched || 0) * tl.total;
    const testMode = !!opts.test;

    // DOM
    const inner = h('div', { class: 'stage-inner' });
    const chrome = h('div', { class: 'stage-chrome' }, h('div', { class: 'code', text: 'QM ' + QM.lessonCode(lesson.id) }));
    const askLayer = h('div', { style: { position: 'absolute', inset: '0', pointerEvents: 'none' } });
    inner.append(chrome, askLayer);
    const cover = h('button', { class: 'stage-cover', type: 'button', 'aria-label': 'Play lecture', html: '<span class="bigplay">' + QM.icons.play + '</span>', onClick: () => self.play() });
    const contBtn = h('button', { class: 'stepcont', type: 'button', hidden: true, html: 'Continue ' + '<small>SPACE</small>', onClick: () => self.play() });
    const stage = h('div', { class: 'stage' }, inner, cover, contBtn);
    if (opts.test) cover.hidden = true;
    const captions = h('div', { class: 'captions', 'aria-live': 'off' });
    captions.hidden = !captionsOn;
    const btn = (icon, label, fn, extra) => h('button', Object.assign({ class: 'cbtn', type: 'button', 'aria-label': label, title: label, html: QM.icons[icon], onClick: fn }, extra || {}));
    const bPlay = btn('play', 'Play (space)', () => self.toggle());
    const bPrev = btn('prev', 'Previous step', () => self.prevBeat());
    const bNext = btn('next', 'Next step', () => self.nextBeat());
    const timeEl = h('span', { class: 'time', text: '0:00 / ' + U.mmss(tl.total) });
    const fill = h('div', { class: 'fill' }), knob = h('div', { class: 'knob' });
    const scrub = h('div', { class: 'scrub', role: 'slider', tabindex: '0', 'aria-label': 'Lecture position', 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(tl.total)) }, h('div', { class: 'track' }), fill, knob);
    tl.scenes.forEach((sc, k) => { if (k) scrub.appendChild(h('div', { class: 'tick', style: { left: (100 * sc.start / tl.total) + '%' } })); });
    const bRate = h('button', { class: 'cbtn rate', type: 'button', title: 'Playback speed', 'aria-label': 'Playback speed', text: rate + '×', onClick: () => self.cycleRate() });
    const bCC = btn('cc', 'Captions (c)', () => self.setCaptions(!captionsOn));
    bCC.classList.toggle('on', captionsOn);
    const bTr = btn('list', 'Transcript', () => { transcript.hidden = !transcript.hidden; bTr.classList.toggle('on', !transcript.hidden); });
    const bFs = btn('expand', 'Full screen (f)', () => self.fullscreen());
    const bStep = h('button', { class: 'cbtn autopause', type: 'button', title: 'Pause after each step', 'aria-pressed': String(stepMode), onClick: () => self.setStepMode(!stepMode) });
    const paintStep = () => { bStep.innerHTML = QM.icons.stepmode + '<span>Auto-pause ' + (stepMode ? 'on' : 'off') + '</span>'; bStep.classList.toggle('on', stepMode); bStep.setAttribute('aria-pressed', String(stepMode)); bStep.setAttribute('aria-label', 'Auto-pause after each step: ' + (stepMode ? 'on' : 'off')); };
    paintStep();
    const controls = h('div', { class: 'controls' }, bPlay, bPrev, bNext, scrub, timeEl, bRate, bStep, bCC, bTr, bFs);
    const transcript = h('div', { class: 'transcript', hidden: true });
    const trButtons = [];
    tl.beats.forEach((b, i) => {
      if (b.section) transcript.appendChild(h('div', { class: 'tsec', text: b.section }));
      const txt = b.segs.map(s => s.text).join(' ');
      if (!txt) return;
      const bt = h('button', { type: 'button', onClick: () => { self.seek(b.start + 0.01); } }, h('span', { text: U.mmss(b.start) }), h('span', { text: txt }));
      trButtons[i] = bt; transcript.appendChild(bt);
    });
    const el = this.el = h('div', { class: 'player', tabindex: '0', 'aria-label': 'Lecture: ' + lesson.title }, stage, captions, controls, transcript);
    container.appendChild(el);

    // audio
    let audio = null, speech = null;
    if (tl.audio && !testMode) {
      audio = new Audio();
      audio.preload = 'metadata';
      audio.src = tl.audio.file;
      audio.playbackRate = rate;
      audio.addEventListener('ended', () => { playing = false; paint(); dirty = true; });
      audio.addEventListener('error', () => { if (audio) { audio = null; setupSpeech(); } });
      audio.addEventListener('timeupdate', () => { dirty = true; });
    } else if (!testMode) setupSpeech();
    function setupSpeech() {
      if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return;
      speech = { on: true, idx: -1, speaking: false, voice: null };
      const pick = () => {
        const vs = root.speechSynthesis.getVoices().filter(v => /^en(-|_)?/i.test(v.lang));
        speech.voice = vs.find(v => /Google US English/i.test(v.name)) || vs.find(v => /Samantha|Ava|Allison|Zoe|Serena/i.test(v.name)) || vs.find(v => /en-US/i.test(v.lang)) || vs[0] || null;
      };
      pick();
      if (root.speechSynthesis.onvoiceschanged !== undefined) root.speechSynthesis.onvoiceschanged = pick;
    }

    // scale
    let scale = 1;
    const fit = () => {
      const r = stage.getBoundingClientRect();
      scale = (r.width || W) / W;
      inner.style.transform = 'scale(' + scale + ')';
      if (curScene) curScene.refit();
      dirty = true;
    };
    const ro = root.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(stage); else root.addEventListener('resize', fit);
    const pixelRatio = () => Math.min(3, scale * (root.devicePixelRatio || 1));

    // ---------- scene layers ----------
    function makeLayer(parentEl, rect) {
      const layer = h('div', { class: 'layer', style: { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' } });
      const html = h('div', { class: 'html' });
      layer.appendChild(html);
      parentEl.appendChild(layer);
      const canvases = [], children = [];
      const L = {
        layer: layer, html: html, rect: rect, pixelRatio: pixelRatio, lesson: lesson,
        canvas() {
          const cv = h('canvas');
          layer.insertBefore(cv, html);
          const view = { canvas: cv, ctx: cv.getContext('2d'), w: rect.w, h: rect.h };
          const refit = () => { const pr = pixelRatio(); cv.width = Math.round(rect.w * pr); cv.height = Math.round(rect.h * pr); cv.style.width = rect.w + 'px'; cv.style.height = rect.h + 'px'; view.ctx.setTransform(pr, 0, 0, pr, 0, 0); };
          refit(); view.refit = refit; canvases.push(view);
          return view;
        },
        sub(r, spec) { const m = mountScene(spec, layer, r); children.push(m); return m; },
        refit() { canvases.forEach(c => c.refit()); children.forEach(c => c.refit()); }
      };
      return L;
    }
    function mountScene(spec, parentEl, rect) {
      const impl = QM.scenes[spec && spec.type];
      const L = makeLayer(parentEl, rect || { x: 0, y: 0, w: W, h: H });
      let inst = null;
      try {
        if (!impl) throw new Error('Unknown scene type "' + (spec && spec.type) + '"');
        inst = impl.mount(L, spec) || {};
      } catch (e) {
        QM.reportError('scene:' + (spec && spec.type) + ' in ' + lesson.id, e);
        L.html.appendChild(h('div', { class: 'sc-note', text: 'This scene could not be drawn.' }));
        inst = {};
      }
      const out = {
        L: L,
        update: s => { if (inst.update) { try { inst.update(s); } catch (e) { if (!out._err) { out._err = true; QM.reportError('scene:' + spec.type + ' in ' + lesson.id, e); } } } },
        refit: () => { L.refit(); if (inst.refit) inst.refit(); },
        destroy: () => { try { inst.destroy && inst.destroy(); } catch (e) { } L.layer.remove(); }
      };
      return out;
    }
    function ensureScene(k) {
      if (curScene && curScene.k === k) return;
      const old = curScene;
      const sc = tl.scenes[k];
      const m = mountScene(sc.spec, inner);
      inner.insertBefore(m.L.layer, chrome);
      curScene = { k: k, m: m, refit: () => m.refit() };
      if (testMode) m.L.layer.style.transition = 'none';
      if (old) {
        if (testMode) old.m.destroy();
        else { m.L.layer.style.opacity = '0'; requestAnimationFrame(() => { m.L.layer.style.opacity = '1'; }); old.m.L.layer.style.opacity = '0'; setTimeout(() => old.m.destroy(), 380); }
      }
    }

    // ---------- clock ----------
    function now() { return audio ? audio.currentTime : clock; }
    function beatAt(t) { let i = 0; for (let j = 0; j < tl.beats.length; j++) if (tl.beats[j].start <= t + 1e-6) i = j; return i; }
    function segAt(t) {
      const b = tl.beats[beatAt(t)];
      let cur = null;
      b.segs.forEach((s, k) => { if (s.start - 0.05 <= t) cur = { s: s, k: k, beat: b }; });
      return cur;
    }
    function stateAt(t, dt) {
      const sk = tl.beats[beatAt(t)].scene;
      const sc = tl.scenes[sk];
      const T = Math.max(0, t - sc.start);
      let cue = 0;
      for (let k = 0; k < sc.cues.length; k++) if (sc.cues[k] <= T + 1e-6) cue = k;
      const c0 = sc.cues[cue], c1 = cue + 1 < sc.cues.length ? sc.cues[cue + 1] : sc.end - sc.start;
      const bi = beatAt(t), b = tl.beats[bi];
      return { T: T, cue: cue, cues: sc.cues, cueT: T - c0, cueP: U.clamp((T - c0) / Math.max(0.1, c1 - c0), 0, 1), p: U.clamp((t - b.start) / Math.max(0.1, b.end - b.start), 0, 1), beat: sc.beats.indexOf(bi), playing: playing, dt: dt || 0, dur: sc.end - sc.start, t: t, scene: sk };
    }

    function render(dt) {
      const t = U.clamp(now(), 0, tl.total);
      const s = stateAt(t, dt);
      ensureScene(s.scene);
      curScene.m.update(s);
      // captions
      const cs = segAt(t);
      const txt = cs && t <= cs.s.end + 0.6 ? cs.s.text : '';
      if (captions._t !== txt) { captions.textContent = txt; captions._t = txt; }
      // controls
      const f = (100 * t / tl.total).toFixed(2) + '%';
      fill.style.width = f; knob.style.left = f;
      scrub.setAttribute('aria-valuenow', String(Math.round(t)));
      scrub.setAttribute('aria-valuetext', U.mmss(t) + ' of ' + U.mmss(tl.total));
      const tt = U.mmss(t) + ' / ' + U.mmss(tl.total);
      if (timeEl.textContent !== tt) timeEl.textContent = tt;
      const bi = beatAt(t);
      if (self._bi !== bi) { trButtons.forEach((b, i) => b && b.classList.toggle('on', i === bi)); if (!transcript.hidden && trButtons[bi]) { const tb = trButtons[bi]; transcript.scrollTop = tb.offsetTop - transcript.clientHeight / 3; } self._bi = bi; }
      // progress
      if (t > maxSeen) { maxSeen = t; if (!self._saveAt || performance.now() - self._saveAt > 3000) saveProgress(); }
      // in-video question
      const b = tl.beats[bi];
      if (b.ask && !answered[bi] && playing && b.segs.length && t >= b.segs[b.segs.length - 1].end + 0.15) showAsk(bi);
      // step mode: hold at the end of each step until the learner continues
      else if (stepMode && playing && waitingAsk === null && !b.ask && bi < tl.beats.length - 1 && !stepped.has(bi) && t >= b.end - 0.08) holdAtStep(bi);
      // speech fallback
      if (speech && playing && !audio) driveSpeech(t);
    }
    function saveProgress() {
      self._saveAt = performance.now();
      const frac = U.clamp(maxSeen / tl.total, 0, 1);
      QM.store.update(lesson.id, l => { l.watched = Math.max(l.watched || 0, frac); });
      if (opts.onProgress) opts.onProgress(frac);
    }
    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      const dt = lastFrame ? Math.min(0.1, (ts - lastFrame) / 1000) : 0;
      lastFrame = ts;
      if (playing && !audio) {
        let next = clock + dt * rate;
        if (speech && speech.speaking && speech.seg && next > speech.seg.end) next = Math.max(clock, speech.seg.end); // hold for speech
        clock = next;
        if (clock >= tl.total) { clock = tl.total; playing = false; paint(); }
      }
      if (playing || dirty) { dirty = false; render(playing ? dt * rate : 0); }
    }

    // ---------- speech fallback ----------
    function driveSpeech(t) {
      const cs = segAt(t);
      if (!cs || t > cs.s.end) return;
      const key = cs.beat.i + ':' + cs.k;
      if (speech.key === key) return;
      speech.key = key; speech.seg = cs.s;
      if (!speech.on) return;
      try {
        root.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(cs.s.text);
        if (speech.voice) u.voice = speech.voice;
        u.rate = Math.min(2, 0.98 * rate);
        speech.speaking = true;
        u.onend = u.onerror = () => { if (speech.key === key) speech.speaking = false; };
        root.speechSynthesis.speak(u);
      } catch (e) { speech.speaking = false; }
    }
    function stopSpeech() { if (speech) { try { root.speechSynthesis.cancel(); } catch (e) { } speech.speaking = false; speech.key = null; } }

    function holdAtStep(bi) {
      stepped.add(bi);
      self.pause();
      const tt = tl.beats[bi].end - 0.08;
      clock = tt; if (audio) { try { audio.currentTime = tt; } catch (e) { } }
      stepWait = bi; contBtn.hidden = false; dirty = true;
    }

    // ---------- in-video questions ----------
    function showAsk(bi) {
      const q = tl.beats[bi].ask;
      self.pause();
      waitingAsk = bi;
      askLayer.innerHTML = '';
      let done = false;
      const explain = h('div', { class: 'explain sc-md' });
      explain.hidden = true;
      const go = h('button', { class: 'go', type: 'button', text: 'Continue', onClick: () => { answered[bi] = true; askLayer.innerHTML = ''; waitingAsk = null; self.play(); } });
      const skip = h('button', { class: 'skip', type: 'button', text: 'Skip', onClick: () => go.click() });
      const choices = h('div', { class: 'choices' }, (q.choices || []).map((c, i) => h('button', {
        class: 'choice', type: 'button', html: QM.mdInline(c), onClick: e => {
          if (done) return; done = true;
          const btns = choices.querySelectorAll('.choice');
          btns.forEach((b, j) => { if (j === q.answer) b.classList.add('right'); });
          if (i !== q.answer) e.currentTarget.classList.add('wrong');
          explain.innerHTML = '<strong>' + (i === q.answer ? 'Right. ' : 'Not quite. ') + '</strong>' + QM.mdInline(q.explain || '');
          explain.hidden = false; skip.hidden = true;
        }
      })));
      const card = h('div', { class: 'askcard' }, h('div', { class: 'eyebrow', text: 'PAUSE AND PREDICT' }), h('div', { class: 'sc-md', style: { fontSize: '27px' }, html: QM.md(q.q) }), choices, explain, h('div', { class: 'row' }, skip, go));
      askLayer.appendChild(card);
    }

    // ---------- public API ----------
    function paint() {
      bPlay.innerHTML = playing ? QM.icons.pause : QM.icons.play;
      bPlay.setAttribute('aria-label', playing ? 'Pause (space)' : 'Play (space)');
      cover.hidden = started || testMode;
    }
    this.play = function () {
      if (waitingAsk !== null) return;
      if (stepWait !== null) {
        const nb = tl.beats[stepWait + 1];
        stepWait = null; contBtn.hidden = true;
        if (nb) { const t0 = nb.start + 0.01; clock = t0; if (audio) { try { audio.currentTime = t0; } catch (e) { } } }
      }
      started = true;
      if (now() >= tl.total - 0.05) self.seek(0);
      playing = true;
      if (audio) { audio.playbackRate = rate; const p = audio.play(); if (p && p.catch) p.catch(() => { playing = false; paint(); }); }
      lastFrame = 0; paint(); dirty = true;
      QM.activePlayer = self;
    };
    this.pause = function () {
      playing = false;
      if (audio) audio.pause();
      stopSpeech();
      paint(); dirty = true; saveProgress();
    };
    this.toggle = () => (playing ? self.pause() : self.play());
    this.seek = function (t) {
      t = U.clamp(t, 0, tl.total);
      stepWait = null; contBtn.hidden = true;
      { const bi0 = beatAt(t); Array.from(stepped).forEach(i => { if (i >= bi0) stepped.delete(i); }); }
      if (waitingAsk !== null) { askLayer.innerHTML = ''; waitingAsk = null; }
      if (audio) { try { audio.currentTime = t; } catch (e) { } }
      clock = t;
      stopSpeech();
      started = true; paint();
      dirty = true;
    };
    this.prevBeat = function () { const t = now(), i = beatAt(t); const b = tl.beats[i]; self.seek(t - b.start > 1.5 || i === 0 ? b.start + 0.01 : tl.beats[i - 1].start + 0.01); };
    this.nextBeat = function () { const i = beatAt(now()); if (i + 1 < tl.beats.length) self.seek(tl.beats[i + 1].start + 0.01); };
    this.cycleRate = function () {
      const rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
      rate = rates[(rates.indexOf(rate) + 1) % rates.length];
      bRate.textContent = rate + '×';
      if (audio) audio.playbackRate = rate;
      const d = QM.store.load(); d.rate = rate; QM.store.save();
    };
    this.setStepMode = function (on) { stepMode = on; paintStep(); if (!on && stepWait !== null) { stepWait = null; contBtn.hidden = true; } const d = QM.store.load(); d.stepMode = on; QM.store.save(); };
    this.setCaptions = function (on) { captionsOn = on; captions.hidden = !on; bCC.classList.toggle('on', on); const d = QM.store.load(); d.captions = on; QM.store.save(); };
    this.fullscreen = function () {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) { const p = el.requestFullscreen(); if (p && p.catch) p.catch(() => { }); }
      } catch (e) { }
    };
    // Deterministic render for tests and screenshots.
    this.renderAt = function (t) { clock = t; if (audio) { try { audio.currentTime = t; } catch (e) { } } const s = stateAt(U.clamp(t, 0, tl.total), 0); ensureScene(s.scene); curScene.m.update(s); return s; };
    this.destroy = function () {
      destroyed = true; cancelAnimationFrame(raf);
      if (audio) { audio.pause(); audio.src = ''; }
      stopSpeech(); saveProgress();
      if (ro) ro.disconnect();
      document.removeEventListener('keydown', onKey);
      if (curScene) curScene.m.destroy();
      el.remove();
      if (QM.activePlayer === self) QM.activePlayer = null;
    };

    // scrubbing
    let dragging = false;
    const seekFromEvent = e => { const r = scrub.getBoundingClientRect(); self.seek(U.clamp((e.clientX - r.left) / r.width, 0, 1) * tl.total); };
    scrub.addEventListener('pointerdown', e => { dragging = true; scrub.setPointerCapture(e.pointerId); seekFromEvent(e); });
    scrub.addEventListener('pointermove', e => { if (dragging) seekFromEvent(e); });
    scrub.addEventListener('pointerup', () => { dragging = false; });
    scrub.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { self.seek(now() + 5); e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'ArrowLeft') { self.seek(now() - 5); e.preventDefault(); e.stopPropagation(); }
    });
    el.addEventListener('pointerdown', () => { QM.activePlayer = self; });
    function onKey(e) {
      if (QM.activePlayer !== self) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target !== el && !el.contains(e.target) && e.target !== document.body) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { self.toggle(); e.preventDefault(); }
      else if (k === 'arrowright') { self.nextBeat(); e.preventDefault(); }
      else if (k === 'arrowleft') { self.prevBeat(); e.preventDefault(); }
      else if (k === 'l') self.seek(now() + 10);
      else if (k === 'j') self.seek(now() - 10);
      else if (k === 'c') self.setCaptions(!captionsOn);
      else if (k === 'f') self.fullscreen();
    }
    document.addEventListener('keydown', onKey);

    fit();
    paint();
    if (!testMode) raf = requestAnimationFrame(loop);
    else render(0);
  };
})(typeof window !== 'undefined' ? window : globalThis);
