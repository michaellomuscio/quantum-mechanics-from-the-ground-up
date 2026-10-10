/* Minimal markdown + KaTeX renderer. Pure string functions (no DOM), so tools/check.mjs can run it in Node. */
(function (root) {
  'use strict';
  const QM = root.QM;

  // Shared notation. Authors use these instead of ad-hoc constructions (see AUTHORING.md).
  QM.texMacros = {
    '\\ket': '\\left|#1\\right\\rangle',
    '\\bra': '\\left\\langle #1\\right|',
    '\\braket': '\\left\\langle #1\\,\\middle|\\,#2\\right\\rangle',
    '\\mel': '\\left\\langle #1\\,\\middle|\\,#2\\,\\middle|\\,#3\\right\\rangle',
    '\\expval': '\\left\\langle #1\\right\\rangle',
    '\\abs': '\\left|#1\\right|',
    '\\norm': '\\left\\|#1\\right\\|',
    '\\comm': '\\left[#1,#2\\right]',
    '\\acomm': '\\left\\{#1,#2\\right\\}',
    '\\dd': '\\mathrm{d}',
    '\\dv': '\\frac{\\mathrm{d}#1}{\\mathrm{d}#2}',
    '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
    '\\op': '\\hat{#1}',
    '\\Ham': '\\hat{H}',
    '\\Re': '\\operatorname{Re}',
    '\\Im': '\\operatorname{Im}',
    '\\Tr': '\\operatorname{Tr}',
    '\\vb': '\\mathbf{#1}',
    '\\vu': '\\hat{\\mathbf{#1}}',
    '\\order': '\\mathcal{O}\\!\\left(#1\\right)',
    '\\ee': '\\mathrm{e}',
    '\\ii': 'i',
    '\\hl': '\\colorbox{##3A1F55}{$#1$}',
    '\\purple': '\\textcolor{##A96BDB}{#1}',
    '\\teal': '\\textcolor{##00A991}{#1}',
    '\\coral': '\\textcolor{##E05C48}{#1}',
    '\\sky': '\\textcolor{##449ACB}{#1}',
    '\\gold': '\\textcolor{##B78C1F}{#1}',
    '\\muted': '\\textcolor{##8B8B93}{#1}'
  };

  const texCache = new Map();
  QM.texErrors = [];
  // Unicode middle dots (eV·nm) are not valid inside \text{} in KaTeX; split the text run around them.
  QM.texPre = function (tex) {
    let t = String(tex), guard = 0;
    while (/\\text\{[^{}]*·[^{}]*\}/.test(t) && guard++ < 20) t = t.replace(/\\text\{([^{}]*)·([^{}]*)\}/, '\\text{$1}\\cdot\\text{$2}');
    return t.replace(/·/g, '\\cdot ');
  };
  QM.tex = function (tex, display, opts) {
    const k = (display ? 'D' : 'I') + tex;
    if (texCache.has(k) && !(opts && opts.strict)) return texCache.get(k);
    const katex = root.katex;
    let html;
    if (!katex) {
      html = '<code>' + QM.u.esc(tex) + '</code>';
    } else {
      try {
        html = katex.renderToString(QM.texPre(tex), { displayMode: !!display, throwOnError: true, macros: Object.assign({}, QM.texMacros), strict: 'ignore', trust: false, output: 'html' });
      } catch (e) {
        QM.texErrors.push({ tex: tex, message: String(e.message || e) });
        if (opts && opts.strict) throw e;
        html = '<span class="tex-err" title="' + QM.u.esc(String(e.message || e)) + '">' + QM.u.esc(tex) + '</span>';
      }
    }
    if (texCache.size > 4000) texCache.clear();
    texCache.set(k, html);
    return html;
  };

  // Pull math out first so markdown never touches it.
  function extractMath(src, store) {
    const put = (tex, display) => { store.push({ tex: tex, display: display }); return '\u0000' + (store.length - 1) + '\u0000'; };
    let s = src.replace(/\$\$([\s\S]+?)\$\$/g, (m, t) => put(t.trim(), true));
    s = s.replace(/\\\[([\s\S]+?)\\\]/g, (m, t) => put(t.trim(), true));
    s = s.replace(/\\\(([\s\S]+?)\\\)/g, (m, t) => put(t.trim(), false));
    s = s.replace(/(^|[^\\$])\$([^\s$](?:[^$]*?[^\s\\$])?)\$(?!\d)/g, (m, pre, t) => pre + put(t, false));
    s = s.replace(/\\\$/g, '$');
    return s;
  }
  function restoreMath(html, store) {
    return html.replace(/\u0000(\d+)\u0000/g, (m, i) => {
      const it = store[+i];
      if (!it) return '';
      return it.display ? '<div class="mathblock">' + QM.tex(it.tex, true) + '</div>' : QM.tex(it.tex, false);
    });
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#[\w.~-]+)\)/g, (m, t, u) => '<a href="' + u + '"' + (u[0] === '#' ? '' : ' target="_blank" rel="noopener"') + '>' + t + '</a>');
    s = s.replace(/ {2}\n/g, '<br>');
    return s;
  }

  QM.mdInline = function (src) {
    if (src === undefined || src === null) return '';
    const store = [];
    const s = extractMath(String(src), store);
    return restoreMath(inline(s), store);
  };

  QM.md = function (src) {
    if (src === undefined || src === null) return '';
    const store = [];
    const text = extractMath(String(src).replace(/\r\n/g, '\n'), store);
    const lines = text.split('\n');
    const out = [];
    let i = 0;
    const isBlank = l => /^\s*$/.test(l);
    while (i < lines.length) {
      const line = lines[i];
      if (isBlank(line)) { i++; continue; }
      let m;
      if (/^```/.test(line)) {
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push('<pre class="ll-code-block"><code>' + esc(buf.join('\n')) + '</code></pre>');
        continue;
      }
      if ((m = line.match(/^(#{2,4})\s+(.*)$/))) {
        const lvl = Math.min(4, m[1].length + 1);
        out.push('<h' + lvl + '>' + inline(m[2]) + '</h' + lvl + '>');
        i++; continue;
      }
      if (/^\s*>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out.push('<blockquote>' + QM.md(restoreRaw(buf.join('\n'), store)) + '</blockquote>');
        continue;
      }
      if (/^\s*([-*]|\d+[.)])\s+/.test(line)) {
        const ordered = /^\s*\d+[.)]\s+/.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])) {
          let item = lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, '');
          i++;
          while (i < lines.length && !isBlank(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i]) && /^\s{2,}\S/.test(lines[i])) { item += ' ' + lines[i].trim(); i++; }
          items.push('<li>' + inline(item) + '</li>');
        }
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>'));
        continue;
      }
      // paragraph: gather until blank line or block start
      const buf = [line]; i++;
      while (i < lines.length && !isBlank(lines[i]) && !/^(#{2,4}\s|```|\s*>\s?|\s*([-*]|\d+[.)])\s+)/.test(lines[i])) { buf.push(lines[i]); i++; }
      const para = buf.join('\n');
      // A paragraph that is only a display-math placeholder renders as a block.
      if (/^\s*\u0000\d+\u0000\s*$/.test(para) && store[+para.trim().slice(1, -1)] && store[+para.trim().slice(1, -1)].display) out.push(para.trim());
      else out.push('<p>' + inline(para) + '</p>');
    }
    return restoreMath(out.join('\n'), store);
  };
  // Blockquotes are re-parsed; give their math back as raw source first.
  function restoreRaw(s, store) {
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => { const it = store[+i]; return it.display ? '$$' + it.tex + '$$' : '$' + it.tex + '$'; });
  }

  // Every string a lesson renders, for validation (used by tools/check.mjs and the in-browser test).
  QM.collectText = function (lesson) {
    const out = [];
    const add = (where, s) => { if (typeof s === 'string') out.push({ where: where, md: s }); };
    add('hook', lesson.hook);
    (lesson.objectives || []).forEach((s, i) => add('objectives[' + i + ']', s));
    (lesson.explore || []).forEach((e, i) => { add('explore[' + i + '].intro', e.intro); (e.tasks || []).forEach((t, j) => add('explore[' + i + '].tasks[' + j + ']', t)); });
    (lesson.examples || []).forEach((e, i) => { add('examples[' + i + '].prompt', e.prompt); (e.steps || []).forEach((t, j) => add('examples[' + i + '].steps[' + j + ']', t)); add('examples[' + i + '].takeaway', e.takeaway); });
    (lesson.problems || []).forEach((p, i) => { add('problems[' + i + '].prompt', p.prompt); add('problems[' + i + '].solution', p.solution); (p.hints || []).forEach((t, j) => add('problems[' + i + '].hints[' + j + ']', t)); (p.choices || []).forEach((t, j) => add('problems[' + i + '].choices[' + j + ']', t)); add('problems[' + i + '].explain', p.explain); });
    (lesson.keyIdeas || []).forEach((s, i) => add('keyIdeas[' + i + ']', s));
    (lesson.terms || []).forEach((t, i) => add('terms[' + i + ']', t.def));
    (lesson.further || []).forEach((s, i) => add('further[' + i + ']', s));
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
