/* Worked examples, problem sets, and a small math-expression engine for checking typed answers. */
(function (root) {
  'use strict';
  const QM = root.QM;
  const U = QM.u;

  // ---------- expression engine (no DOM; also used by tools/check.mjs) ----------
  const FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x), sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asin: Math.asin, acos: Math.acos, atan: Math.atan, arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs };
  const CONSTS = { pi: Math.PI, e: Math.E };
  const GREEK = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'rho', 'sigma', 'tau', 'phi', 'chi', 'psi', 'omega', 'Omega', 'Delta', 'Gamma', 'Phi', 'Psi', 'Lambda', 'Sigma', 'Theta'];
  const X = QM.expr = {};

  X.tokenize = function (src, vars) {
    vars = vars || [];
    const s = String(src).replace(/[−–]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/ħ/g, 'hbar').replace(/\*\*/g, '^').replace(/√/g, 'sqrt');
    const vocab = Object.keys(FUNCS).concat(Object.keys(CONSTS), vars, GREEK.filter(g => vars.indexOf(g) >= 0), ['hbar']).sort((a, b) => b.length - a.length);
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      let m;
      if ((m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/))) { out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = s.slice(i).match(/^[A-Za-z]+\d*/))) {
        const word = m[0];
        if (vars.indexOf(word) >= 0) { out.push({ t: 'id', v: word }); i += word.length; continue; }
        const letters = word.match(/^[A-Za-z]+/)[0];
        // split an unknown run into known names, longest first
        let j = 0;
        while (j < letters.length) {
          const rest = letters.slice(j);
          const hit = vocab.find(v => rest.startsWith(v));
          if (!hit) throw new Error('Unknown symbol "' + rest + '"');
          out.push({ t: 'id', v: hit }); j += hit.length;
        }
        i += letters.length;
        continue;
      }
      if ('+-*/^(),'.indexOf(c) >= 0) { out.push({ t: 'op', v: c }); i++; continue; }
      if (c === '[' || c === '{') { out.push({ t: 'op', v: '(' }); i++; continue; }
      if (c === ']' || c === '}') { out.push({ t: 'op', v: ')' }); i++; continue; }
      throw new Error('Unexpected character "' + c + '"');
    }
    return out;
  };

  X.parse = function (src, vars) {
    const tk = X.tokenize(src, vars);
    let p = 0;
    const peek = () => tk[p], next = () => tk[p++];
    const isOp = (t, v) => t && t.t === 'op' && t.v === v;
    const startsPrimary = t => t && (t.t === 'num' || t.t === 'id' || isOp(t, '('));
    function expr() {
      let a = term();
      while (isOp(peek(), '+') || isOp(peek(), '-')) { const op = next().v; a = { k: 'bin', op: op, a: a, b: term() }; }
      return a;
    }
    function term() {
      let a = unary();
      for (;;) {
        if (isOp(peek(), '*') || isOp(peek(), '/')) { const op = next().v; a = { k: 'bin', op: op, a: a, b: unary() }; }
        else if (startsPrimary(peek())) a = { k: 'bin', op: '*', a: a, b: power(), implicit: true };
        else break;
      }
      return a;
    }
    function unary() {
      if (isOp(peek(), '-')) { next(); return { k: 'neg', a: unary() }; }
      if (isOp(peek(), '+')) { next(); return unary(); }
      return power();
    }
    function power() {
      const base = primary();
      if (isOp(peek(), '^')) { next(); return { k: 'bin', op: '^', a: base, b: unary() }; }
      return base;
    }
    function primary() {
      const t = next();
      if (!t) throw new Error('Expression ended early');
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'id') {
        if (FUNCS[t.v]) {
          if (isOp(peek(), '(')) { next(); const a = expr(); if (!isOp(next(), ')')) throw new Error('Missing ")"'); return { k: 'fn', n: t.v, a: a }; }
          return { k: 'fn', n: t.v, a: power() };
        }
        return { k: 'id', n: t.v };
      }
      if (isOp(t, '(')) { const a = expr(); if (!isOp(next(), ')')) throw new Error('Missing ")"'); return { k: 'par', a: a }; }
      throw new Error('Unexpected "' + t.v + '"');
    }
    const ast = expr();
    if (p < tk.length) throw new Error('Unexpected "' + tk[p].v + '"');
    return ast;
  };

  X.evaluate = function (ast, env) {
    switch (ast.k) {
      case 'num': return ast.v;
      case 'par': return X.evaluate(ast.a, env);
      case 'neg': return -X.evaluate(ast.a, env);
      case 'id':
        if (env && Object.prototype.hasOwnProperty.call(env, ast.n)) return env[ast.n];
        if (CONSTS[ast.n] !== undefined) return CONSTS[ast.n];
        if (ast.n === 'hbar') return 1;
        throw new Error('No value for "' + ast.n + '"');
      case 'fn': return FUNCS[ast.n](X.evaluate(ast.a, env));
      case 'bin': {
        const a = X.evaluate(ast.a, env), b = X.evaluate(ast.b, env);
        return ast.op === '+' ? a + b : ast.op === '-' ? a - b : ast.op === '*' ? a * b : ast.op === '/' ? a / b : Math.pow(a, b);
      }
    }
    throw new Error('Bad expression');
  };

  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
  X.toTex = function (ast) {
    const name = n => n === 'hbar' ? '\\hbar' : n === 'pi' ? '\\pi' : GREEK.indexOf(n) >= 0 ? '\\' + n : (n.length > 1 && !/\d/.test(n) ? '\\mathrm{' + n + '}' : n.replace(/^([A-Za-z]+)(\d+)$/, '$1_{$2}'));
    // a parenthesized group binds like its contents, so wrap() puts the brackets back exactly where they are needed
    function prec(a) { return a.k === 'par' ? prec(a.a) : a.k === 'bin' ? PREC[a.op] : a.k === 'neg' ? 1.5 : 5; }
    function wrap(a, minP) { const s = go(a); return prec(a) < minP ? '\\left(' + s + '\\right)' : s; }
    function go(a) {
      switch (a.k) {
        case 'num': return String(a.v);
        case 'id': return name(a.n);
        case 'par': return go(a.a);
        case 'neg': return '-' + wrap(a.a, 2);
        case 'fn': return a.n === 'sqrt' ? '\\sqrt{' + go(a.a) + '}' : a.n === 'abs' ? '\\left|' + go(a.a) + '\\right|' : '\\' + (FUNCS[a.n] && ['sec', 'csc', 'cot', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'exp', 'ln', 'log', 'arcsin', 'arccos', 'arctan'].indexOf(a.n) >= 0 ? a.n : 'operatorname{' + a.n + '}') + '\\left(' + go(a.a) + '\\right)';
        case 'bin':
          if (a.op === '/') return '\\frac{' + go(a.a) + '}{' + go(a.b) + '}';
          if (a.op === '^') return wrap(a.a, 5) + '^{' + go(a.b) + '}';
          if (a.op === '*') { const l = wrap(a.a, 2), r = wrap(a.b, 2.1); const numNum = /\d$/.test(l) && /^\d/.test(r); return l + (numNum || !a.implicit ? ' \\cdot ' : '\\,') + r; }
          return go(a.a) + ' ' + a.op + ' ' + wrap(a.b, a.op === '-' ? 1.1 : 1);
      }
      return '';
    }
    return go(ast);
  };

  // Complex evaluation: the identifier i is the imaginary unit. Returns [re, im].
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const cexp = a => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; };
  const clog = a => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])];
  const CF = {
    sqrt: a => { const r = Math.hypot(a[0], a[1]), re = Math.sqrt((r + a[0]) / 2), im = Math.sqrt(Math.max(0, (r - a[0]) / 2)); return [re, a[1] < 0 ? -im : im]; },
    exp: cexp, ln: clog, log: clog,
    sin: a => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])],
    cos: a => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])],
    abs: a => [Math.hypot(a[0], a[1]), 0], conj: a => [a[0], -a[1]]
  };
  X.evaluateC = function (ast, env) {
    switch (ast.k) {
      case 'num': return [ast.v, 0];
      case 'par': return X.evaluateC(ast.a, env);
      case 'neg': { const v = X.evaluateC(ast.a, env); return [-v[0], -v[1]]; }
      case 'id':
        if (ast.n === 'i') return [0, 1];
        if (env && Object.prototype.hasOwnProperty.call(env, ast.n)) return [env[ast.n], 0];
        if (CONSTS[ast.n] !== undefined) return [CONSTS[ast.n], 0];
        throw new Error('No value for "' + ast.n + '"');
      case 'fn': { if (!CF[ast.n]) throw new Error('"' + ast.n + '" is not available for complex numbers'); return CF[ast.n](X.evaluateC(ast.a, env)); }
      case 'bin': {
        const a = X.evaluateC(ast.a, env), b = X.evaluateC(ast.b, env);
        if (ast.op === '+') return [a[0] + b[0], a[1] + b[1]];
        if (ast.op === '-') return [a[0] - b[0], a[1] - b[1]];
        if (ast.op === '*') return cmul(a, b);
        if (ast.op === '/') return cdiv(a, b);
        if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 64) { let r = [1, 0]; for (let k = 0; k < Math.abs(b[0]); k++) r = cmul(r, a); return b[0] < 0 ? cdiv([1, 0], r) : r; }
        if (a[0] === 0 && a[1] === 0) return [0, 0];
        return cexp(cmul(b, clog(a)));
      }
    }
    throw new Error('Bad expression');
  };
  X.parseC = src => X.parse(src, ['i', 'conj']);
  // Is the text written in the form a + bi (numbers only, fractions allowed)?
  X.isRect = function (src) {
    const s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-');
    const N = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:/\\d+)?';
    return new RegExp('^(?:[+-]?' + N + ')?(?:[+-]?(?:' + N + ')?i)?$').test(s) && s.length > 0 && !/^[+-]$/.test(s);
  };

  // Compare an expression typed by the learner with the reference at random points.
  X.equivalent = function (userSrc, refSrc, vars, opts) {
    opts = opts || {};
    const names = Object.keys(vars || {});
    const ua = X.parse(userSrc, names), ra = X.parse(refSrc, names);
    const rand = U.rng(opts.seed || 12345);
    let tested = 0;
    for (let trial = 0; trial < 40 && tested < 6; trial++) {
      const env = {};
      names.forEach(n => { const r = vars[n] || [0.5, 2.5]; env[n] = Array.isArray(r) ? r[0] + (r[1] - r[0]) * rand() : r; });
      let rv, uv;
      try { rv = X.evaluate(ra, env); } catch (e) { continue; }
      if (!isFinite(rv)) continue;
      uv = X.evaluate(ua, env);
      tested++;
      if (!isFinite(uv) || Math.abs(uv - rv) > (opts.tol || 1e-6) * Math.max(1, Math.abs(rv))) return false;
    }
    if (!tested) throw new Error('Reference could not be evaluated');
    return true;
  };

  // ---------- rendering (browser) ----------
  if (typeof document === 'undefined') return;
  const h = QM.h;
  const levelEl = n => h('span', { class: 'level', title: ['', 'Warm-up', 'Standard', 'Challenge'][n] || '', 'aria-label': 'Difficulty ' + n + ' of 3' }, [1, 2, 3].map(i => h('i', { class: i <= n ? 'on' : '' })));
  const okIcon = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const noIcon = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  QM.renderExample = function (ex, i) {
    const steps = h('div', { class: 'steps' });
    const take = ex.takeaway ? h('div', { class: 'takeaway', hidden: true }, h('div', { class: 'eyebrow', text: 'Takeaway' }), h('div', { class: 'prose', html: QM.md(ex.takeaway) })) : null;
    let shown = 0;
    const total = (ex.steps || []).length;
    const bNext = h('button', { class: 'btn sm accent', type: 'button' });
    const bAll = h('button', { class: 'btn sm ghost', type: 'button', text: 'Show all steps' });
    const paint = () => {
      bNext.textContent = shown === 0 ? 'Show step 1' : shown < total ? 'Show step ' + (shown + 1) + ' of ' + total : 'All steps shown';
      bNext.disabled = shown >= total; bAll.hidden = shown >= total;
      if (take) take.hidden = shown < total;
    };
    const showOne = () => { if (shown >= total) return; steps.appendChild(h('div', { class: 'step' }, h('div', { class: 'prose', html: QM.md(ex.steps[shown]) }))); shown++; paint(); };
    bNext.addEventListener('click', showOne);
    bAll.addEventListener('click', () => { while (shown < total) showOne(); });
    paint();
    return h('article', { class: 'example', id: ex.id || null },
      h('div', { class: 'eyebrow accent', text: 'Worked example ' + (i + 1) }),
      h('h3', { html: QM.mdInline(ex.title || '') }),
      h('div', { class: 'prose', html: QM.md(ex.prompt || '') }),
      h('p', { class: 'muted', style: { fontSize: '14px', margin: '12px 0 0' }, text: 'Try it on paper first, then reveal one step at a time.' }),
      steps, take, h('div', { class: 'ex-actions' }, bNext, bAll));
  };

  QM.renderProblem = function (lessonId, pr, i) {
    const pid = pr.id || 'p' + (i + 1);
    const st = QM.store.lesson(lessonId);
    const card = h('article', { class: 'problem' + (st.problems[pid] === 'correct' ? ' correct' : ''), id: lessonId + '-' + pid });
    const status = h('span', { class: 'pill', hidden: true });
    const setStatus = (v, label) => { QM.store.update(lessonId, l => { l.problems[pid] = v; }); status.hidden = false; status.textContent = label; status.className = 'pill' + (v === 'correct' || v === 'self-good' ? ' done' : ''); card.classList.toggle('correct', v === 'correct'); if (QM.onProgress) QM.onProgress(lessonId); };
    const prev = st.problems[pid];
    if (prev) { status.hidden = false; status.textContent = { correct: 'Solved', tried: 'Attempted', 'self-good': 'Got it', 'self-partial': 'Partly', 'self-no': 'Revisit' }[prev] || 'Attempted'; if (prev === 'correct' || prev === 'self-good') status.className = 'pill done'; }
    card.appendChild(h('div', { class: 'p-top' }, h('span', { class: 'pn', text: String(i + 1).padStart(2, '0') }), levelEl(pr.level || 1), pr.tag ? h('span', { class: 'eyebrow', text: pr.tag }) : null, h('span', { style: { flex: '1' } }), status));
    card.appendChild(h('div', { class: 'prose', html: QM.md(pr.prompt || '') }));
    const feedback = h('div', { class: 'feedback', hidden: true });
    const say = (ok, md) => { feedback.hidden = false; feedback.className = 'feedback ' + (ok ? 'ok' : 'no'); feedback.innerHTML = (ok ? okIcon : noIcon) + '<div>' + QM.mdInline(md) + '</div>'; };
    const type = pr.type || 'open';

    if (type === 'numeric' || type === 'expr' || type === 'complex') {
      const vars = pr.vars || {};
      const input = h('input', { type: 'text', id: lessonId + '-' + pid + '-in', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Your answer', placeholder: type === 'expr' ? 'e.g. ' + (pr.placeholder || 'hbar^2 pi^2/(2 m a^2)') : type === 'complex' ? (pr.placeholder || 'a + bi, e.g. 3 - 2i') : (pr.placeholder || 'Number, e.g. 0.25 or sqrt(2)/2') });
      const preview = h('div', { class: 'preview' });
      const check = h('button', { class: 'btn sm primary', type: 'button', text: 'Check' });
      input.addEventListener('input', () => {
        const v = input.value.trim();
        if (!v) { preview.innerHTML = ''; return; }
        try { const ast = type === 'complex' ? QM.expr.parseC(v) : QM.expr.parse(cleanNumeric(v, pr), Object.keys(vars)); preview.innerHTML = 'Reads as ' + QM.tex(QM.expr.toTex(ast), false); }
        catch (e) { preview.textContent = e.message; }
      });
      const doCheck = () => {
        const v = input.value.trim();
        if (!v) return;
        try {
          let ok;
          if (type === 'complex') {
            if (pr.form !== 'any' && !QM.expr.isRect(v)) { say(false, 'Write your answer in the form $a + bi$ with numbers for $a$ and $b$, for example 3 - 2i.'); return; }
            const u = QM.expr.evaluateC(QM.expr.parseC(v), {});
            const answers = Array.isArray(pr.answer) ? pr.answer : [pr.answer];
            ok = answers.some(a => { const r = QM.expr.evaluateC(QM.expr.parseC(a), {}); return Math.hypot(u[0] - r[0], u[1] - r[1]) <= (pr.tol === undefined ? 1e-4 : pr.tol) * Math.max(1, Math.hypot(r[0], r[1])); });
            say(ok, ok ? (pr.correct || 'Correct.') : (pr.wrong || 'Not yet. Check the real and imaginary parts separately.'));
          } else if (type === 'numeric') {
            const val = QM.expr.evaluate(QM.expr.parse(cleanNumeric(v, pr), []), {});
            const want = +pr.answer;
            const tol = pr.tolAbs !== undefined ? pr.tolAbs : (pr.tol === undefined ? 0.02 : pr.tol) * Math.max(Math.abs(want), 1e-300);
            ok = Math.abs(val - want) <= tol;
            say(ok, ok ? (pr.correct || 'Correct.') + (pr.tol !== undefined || pr.tolAbs !== undefined ? '' : ' (Within 2% of ' + U.sig(want, 4) + '.)') : (pr.wrong || 'Not yet. Check your setup, then try again.'));
          } else {
            ok = QM.expr.equivalent(v, pr.answer, vars);
            say(ok, ok ? (pr.correct || 'Correct. Your expression matches.') : (pr.wrong || 'Not equivalent yet. Compare limiting cases or units.'));
          }
          setStatus(ok ? 'correct' : (st.problems[pid] === 'correct' ? 'correct' : 'tried'), ok ? 'Solved' : 'Attempted');
        } catch (e) { say(false, 'Could not read that: ' + U.esc(e.message) + '.'); }
      };
      check.addEventListener('click', doCheck);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') doCheck(); });
      card.appendChild(h('div', { class: 'answer-row' }, input, pr.units ? h('span', { class: 'units', html: QM.mdInline(pr.units) }) : null, check));
      card.appendChild(preview);
    } else if (type === 'choice' || type === 'multi') {
      const multi = type === 'multi';
      const sel = new Set();
      const opts = (pr.choices || []).map((c, j) => {
        const b = h('button', { class: 'choice-opt', type: 'button', 'aria-pressed': 'false' }, h('span', { class: 'key', text: String.fromCharCode(65 + j) }), h('span', { class: 'prose', html: QM.mdInline(c) }));
        b.addEventListener('click', () => {
          if (multi) { sel.has(j) ? sel.delete(j) : sel.add(j); }
          else { sel.clear(); sel.add(j); }
          opts.forEach((o, k) => { o.classList.toggle('sel', sel.has(k)); o.setAttribute('aria-pressed', String(sel.has(k))); o.classList.remove('right', 'wrong'); });
        });
        return b;
      });
      const check = h('button', { class: 'btn sm primary', type: 'button', text: 'Check' });
      check.addEventListener('click', () => {
        if (!sel.size) return;
        const want = new Set(multi ? pr.answer : [pr.answer]);
        const ok = sel.size === want.size && [...sel].every(j => want.has(j));
        opts.forEach((o, k) => { o.classList.remove('right', 'wrong'); if (sel.has(k)) o.classList.add(want.has(k) ? 'right' : 'wrong'); });
        const why = pr.why && !multi ? pr.why[[...sel][0]] : null;
        say(ok, (ok ? 'Correct. ' : 'Not quite. ') + (why || (ok ? (pr.explain || '') : (multi ? 'Some selections are off.' : ''))));
        setStatus(ok ? 'correct' : (st.problems[pid] === 'correct' ? 'correct' : 'tried'), ok ? 'Solved' : 'Attempted');
      });
      card.appendChild(h('div', { class: 'choices' }, opts));
      card.appendChild(h('div', { class: 'answer-row' }, check, multi ? h('span', { class: 'muted', style: { fontSize: '14px' }, text: 'Select all that apply.' }) : null));
    }
    card.appendChild(feedback);

    // hints, solution, self-assessment
    const hints = pr.hints || [];
    const hintBox = h('div');
    let hi = 0;
    const row = h('div', { class: 'reveal-row' });
    const hintBtn = h('button', { class: 'btn sm', type: 'button', html: QM.icon('bulb', 'icon') + '<span></span>' });
    const paintHint = () => { hintBtn.querySelector('span').textContent = hi < hints.length ? 'Hint ' + (hi + 1) + ' of ' + hints.length : 'No more hints'; hintBtn.disabled = hi >= hints.length; };
    hintBtn.addEventListener('click', () => { if (hi >= hints.length) return; hintBox.appendChild(h('div', { class: 'hint' }, h('div', { class: 'eyebrow', text: 'Hint ' + (hi + 1) }), h('div', { class: 'prose', html: QM.md(hints[hi]) }))); hi++; paintHint(); });
    if (hints.length) { paintHint(); row.appendChild(hintBtn); }
    const solBox = h('div');
    if (pr.solution) {
      const solBtn = h('button', { class: 'btn sm ghost', type: 'button', text: 'Show full solution' });
      solBtn.addEventListener('click', () => {
        if (solBox.firstChild) { solBox.innerHTML = ''; solBtn.textContent = 'Show full solution'; return; }
        solBox.appendChild(h('div', { class: 'solution' }, h('div', { class: 'eyebrow accent', text: 'Solution' }), h('div', { class: 'prose', html: QM.md(pr.solution) })));
        solBtn.textContent = 'Hide solution';
        if (type === 'open') solBox.appendChild(selfCheck());
      });
      row.appendChild(solBtn);
    }
    function selfCheck() {
      const opts = [['self-good', 'Got it'], ['self-partial', 'Partly'], ['self-no', 'Revisit later']];
      const box = h('div', { class: 'selfcheck' }, h('span', { text: 'How did your attempt compare?' }));
      opts.forEach(([v, label]) => { const b = h('button', { class: 'btn sm' + (QM.store.lesson(lessonId).problems[pid] === v ? ' on' : ''), type: 'button', text: label }); b.addEventListener('click', () => { setStatus(v, label); box.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); }); box.appendChild(b); });
      return box;
    }
    card.append(row, hintBox, solBox);
    return card;
  };
  function cleanNumeric(v, pr) {
    let s = v.replace(/,/g, '');
    if (pr && pr.units) { const u = String(pr.units).replace(/[$\\{}]/g, '').trim(); if (u && s.endsWith(u)) s = s.slice(0, -u.length); }
    s = s.replace(/(\d)\s*[×x*]\s*10\s*\^\s*\(?\s*([+-]?\d+)\s*\)?/g, '$1e$2');
    return s.trim();
  }
})(typeof window !== 'undefined' ? window : globalThis);
