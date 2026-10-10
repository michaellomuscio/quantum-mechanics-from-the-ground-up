# Authoring guide: Quantum Mechanics

You are writing part of an interactive introductory quantum mechanics course: 48 short lessons in 9 units, each with a narrated animated lecture, simulations, worked examples, and a problem set. The audience is mathematically mature adults relearning the subject, math teachers, and advanced math students. Assume calculus, ODEs, complex numbers, and linear algebra. Target depth: a solid junior-level undergraduate course (the level of the standard textbooks), explained so a mathematically mature reader actually understands it.

Read these first, in order:
1. This file.
2. `content/u2l2.js`, the exemplar lesson. Match its structure, voice, density, and visual quality.
3. `content/syllabus.js`, which has the title, hook, and `plan` for your lessons. The plan is guidance: cover it, improve on it, but do not exceed 7 minutes of lecture.
4. `src/sims/core.js` for the shared simulations and how a simulation is written.
5. `src/scenes.js` (scene types) and `src/plot.js` (drawing helpers) as reference.

## Non-negotiable rules

**Originality.** Every sentence of narration, every explanation, worked example, problem, hint, and solution must be your own writing. Do not reproduce, closely paraphrase, or lightly modify text, examples, problems, or figures from any textbook or course (Griffiths, Townsend, Shankar, Sakurai, MIT OCW, anything else). Standard physics facts, equations, and results are fine; specific textbook problems with the numbers or wording changed are not. Invent fresh scenarios, numbers, and framings. Do not draw any copyrighted character or image (for example, no cartoon cats in boxes).

**Correctness.** Physics and math must be right. Verify every numerical answer and every non-trivial claim by computing it (write a quick Node or Python script in `/private/tmp/` or the scratchpad, not in the project). Check limiting cases. If unsure about a fact, leave it out.

**Files you own.** You may create and edit only `content/uN.js` and `src/sims/uN.js` for your unit(s) N. Never edit engine files (`src/*.js` outside `src/sims/uN.js`), other units' files, `content/u2l2.js`, `content/syllabus.js`, or tools. If you find an engine bug or need an engine feature, work around it inside your files and describe the issue in your final report.

**Voice.** Direct, confident, precise, warm, never hyped. No emoji anywhere. No buzzwords ("unlock", "game-changing", "seamless", "leverage"). Speak to the learner as "you"; "we" is fine for working through math together ("we normalize"). Sentence-case titles. Avoid the mannerisms "not X, but Y", colon-then-reveal, scare quotes, and stock phrases like "it's worth noting".

## File skeleton

```js
/* Unit N lessons. */
(function () {
  'use strict';
  const PI = Math.PI;
  // shared helpers for this unit's canvas scenes go here
  QM.lesson({ id: 'uNl1', ... });
  QM.lesson({ id: 'uNl2', ... });
})();
```

Simulations go in `src/sims/uN.js`:

```js
(function () {
  'use strict';
  const QM = window.QM, P = QM.plot, N = QM.num, UI = QM.ui, U = QM.u;
  QM.sim('yourSimName', { title: 'Readable title', tag: 'SHORT CAPS TAG', mount(env, cfg) { ... return { set(p) {}, destroy() {} }; } });
})();
```

Both files must not touch the DOM at load time (only inside functions). `tools/check.mjs` loads them in Node.

## The lesson object

```js
QM.lesson({
  id: 'u4l3',                      // must match the syllabus id
  title: 'The hydrogen atom: energies and spectrum',   // may refine the syllabus title (sentence case)
  hook: 'One or two sentences shown on cards and under the title.',
  objectives: ['By the end you can ...', '...', '...'],   // 2–4, each a concrete ability; markdown + $math$
  lecture: [ /* beats, see below */ ],
  explore: [ { sim: 'hydrogen', title: '...', config: {...}, intro: 'markdown', tasks: ['markdown', ...] } ],  // [] if none
  examples: [ { title, prompt, steps: ['markdown', ...], takeaway } ],   // 1–2 worked examples, 3–7 steps each
  problems: [ /* 5–7 problems, see below */ ],
  keyIdeas: ['markdown', ...],         // 3–5 sentences
  equations: [ { label: 'Bohr energies', tex: 'E_n = -\\frac{13.6\\ \\text{eV}}{n^2}' }, ... ],   // 2–6, the ones to memorize
  terms: [ { term: 'Bohr radius', def: 'markdown' }, ... ],   // 3–8 new terms for the glossary
  further: ['markdown', ...]           // optional: 1–3 pointers (book section numbers are fine, no quotes)
});
```

Markdown: paragraphs, `**bold**`, `*italic*`, lists, `> blockquote`, links, `$inline$` and `$$display$$` math. Remember to escape backslashes in JS strings (`'\\hbar'`).

## Lectures

A lecture is an array of **beats**. Each beat has narration (`say`) and usually a visual (`show`).

```js
{
  section: 'Optional transcript heading (starts a new section)',
  show: { type: 'eq', title: '...', lines: [...] },    // omit `show` to keep the previous visual on screen
  say: ['First narration segment.', 'Second segment.', 'Third.'],
  ask: { q: 'markdown question', choices: ['A', 'B', 'C'], answer: 1, explain: 'markdown' },   // optional, pauses the video at the end of this beat
  hold: 0.5   // optional extra seconds of silence after the beat
}
```

Length and pacing:
- 10–15 beats, 600–950 words of narration in total (about 4 to 6.5 minutes). Check reports the estimate. Keep it as short as the idea allows.
- Each beat has 1–5 **segments**; a segment is one or two sentences, under about 40 words.
- Segment boundaries are **cues**. Visual elements reveal at cues, so split narration where the picture should change. Element `at: k` appears when segment `k` of the scene begins (counting segments across every beat the scene spans).
- Beat 0 is a `title` scene: `{ type: 'title', kicker: 'Unit 4 · Lesson 3', title: '...', sub: '...' }`.
- End with a recap (`bullets`) beat that names the 3 main takeaways.
- Include at least one `ask` (pause and predict) per lesson where a real prediction is possible. The question should be answerable from what was just shown and should catch a common misconception.
- Use variety: a lecture made only of equations is a failure. Aim for roughly a third equation work, a third dynamic pictures (plots, canvas animations, live simulations), and the rest cards, bullets, and statements. **Prefer motion**: animate a parameter, sweep a curve, evolve a wave function in time. The course owner explicitly asked for dynamic content and neat graphics.

### Narration rules (it is read by a text-to-speech voice)

- Write for the ear. Say math in words: "psi of x", "h-bar", "E sub n", "x squared", "the integral from zero to a", "minus i E t over h-bar". Do not read long equations aloud; refer to "this equation" while the visual shows it, and say only the parts that matter.
- Never put symbols, LaTeX, Greek letters, or these characters in `say`: `$ \ ^ _ { } < > = + * / [ ] # ~ |`. Spell out "plus", "equals", "greater than". `tools/check.mjs` rejects them.
- No abbreviations like e.g., i.e., etc., vs. Spell numbers naturally ("ten to the minus ten meters", "thirteen point six electron volts").
- Short sentences. One idea per sentence. Vary rhythm.
- Name things by what the learner sees on screen ("the purple curve", "the gold arrow").

### Scene types

All scenes draw in a 1280 × 720 stage (dark background, always). Keep important content inside x ∈ [72, 1208], y ∈ [30, 670]. The bottom 50 px hold the lesson code; keep them clear.

Common fields: `title` (markdown, top-left), `eyebrow` (small caps above the title), `note` + `noteAt` (caption near the bottom).

| type | fields |
|---|---|
| `title` | `kicker`, `title`, `sub` |
| `bullets` | `items: ['md' or {text, at}]`, `numbered`, `size` (px, default 28), `dim` (default true dims earlier items) |
| `eq` | `lines: ['tex' or {tex, note, at, box, color, size}]`, `size: 'xl'|'lg'|'md'|'sm'|'xs'`, `align: 'left'` (default centered), `dim` |
| `plot` | `x: [a,b]`, `y: [c,d]`, `xlabel`, `ylabel`, `xticks`, `yticks` (arrays or false), `pi: denom` (π ticks), `frame: {x,y,w,h}`, `curves: [{f:(x,s)=>y, color, width, at, label (tex), labelX, fill, from, to, until}]`, `psi: [{f:(x,s)=>[re,im], show:'phase'|'density'|'parts', scale, base, at}]`, `V: {f:x=>V, scale, at}`, `points`, `vlines`, `hlines`, `marks: [{tex|text, x, y, at, anchor, size, color, px}]`, `legend: [{label, color}]`, `draw(g, s, F)` extra drawing |
| `canvas` | `setup(g)` once, `draw(g, s)` every frame: full freedom with the `g` API |
| `split` | `left`, `right` (two scene specs), `ratio` (default 0.5) |
| `sim` | `sim: 'name'`, `config: {...}`, `cues: { 2: {param: value} }` (calls the sim's `set()` when cue 2 begins), `rect` |
| `cards` | `cards: [{k (kicker), head, body (md), tex, at, accent}]`, `cols` |
| `big` | `text` (md), `sub`, `display: true` (big Bebas caps), `kicker`, `align: 'center'` |
| `table` | `head: ['md', ...]`, `rows: [['md', ...], ...]`, `at: [cue per row]`, `size` |

`s` (state passed to functions every frame): `s.T` seconds since the scene began (use for continuous motion), `s.cue` current segment index, `s.cues` start times of each segment (scene-relative), `s.cueT` seconds into the current segment, `s.cueP` 0–1 progress through it, `s.p` 0–1 progress through the current beat, `s.beat`, `s.dt`, `s.playing`. Everything must be a pure function of `s` (seeking backward must look right), except `g.state` caches you fill in `setup`.

`g` API (canvas scenes and `plot.draw`): `g.ctx` (2D context in stage pixels), `g.W`, `g.H`, `g.c` (dark palette: `purple teal coral sky gold slate fg fg2 fg3 grid axis potential potentialLine good bad bg`), `g.state`, `g.alpha(s, k, dur)` (eased 0→1 reveal for cue k), `g.ease`, `g.lerp`, `g.clamp`, `g.smooth`, `g.U` (utilities, includes `easeInOut`), `g.N` (numerics), `g.P` (plot), `g.frame(x, y, w, h, xRange, yRange)` → frame `F` with `F.X(x)`, `F.Y(y)`, `g.grid(F, opts)`, `g.fn(F, f, {color, width, from, to, upto, alpha, fill})`, `g.path(F, xs, ys, opts)`, `g.area`, `g.phaseArea(F, xs, re, im, {scale})`, `g.potential(F, xs, Vs)`, `g.vline/g.hline(F, v, opts)`, `g.line(x1,y1,x2,y2,opts)`, `g.poly(points, {fill, color, close})`, `g.circle(x,y,r,{fill,color,width})`, `g.rect(x,y,w,h,{fill,color})`, `g.arrow(x1,y1,x2,y2,{color,width,head})`, `g.dot(x,y,{r,color})`, `g.text(str,x,y,{size,color,align,baseline,font:'body'|'heading'|'mono'|'display'})`, `g.tex(key, tex, x, y, {size, color, anchor:'c'|'n'|'s'|'e'|'w'|'nw'..., alpha})` and `g.md(key, md, x, y, {size, color, width, anchor, alpha})` for KaTeX/markdown overlays (create once per key; call each frame you want them visible).

Color names for `color:` fields: `purple` (primary), `teal`, `coral`, `sky`, `gold` (use in this order for multiple series), plus `fg`, `fg2`, `fg3`, `slate`. Phase of a complex wave function is shown by `phaseArea` (a cyclic map built from the same hues).

Visual style (brand):
- Flat black stage, white text, purple as the accent. No gradients, glows, textures, emoji, or decorative illustration. Precise diagrams only.
- Charts: horizontal gridlines only, recessive axes, 2.5 px lines, **no dashed lines** (use a lighter color or thinner line instead), direct labels near curves rather than legends where possible.
- Typography is handled by the scene types; don't set fonts by hand except via `g.text` font names.
- Avoid overlaps: run the screenshot test and look at every frame you write.

## Simulations (Explore)

Each lesson should have one or two simulations when a simulation genuinely helps (most lessons). Reuse a core sim when it fits; write a new one in `src/sims/uN.js` when the lesson needs something specific.

Core sims (`src/sims/core.js`) and their `config`:
- `tdse`: wave-packet lab, split-step solver. `preset` (`free step barrier well double delta harmonic anharmonic doublewell linear box`), `presets` (list offered), `x0`, `k0`, `sigma`, `V0`, `width`, `view` (`phase parts both`), `showP`, `classical`, `speed`, `ymax`, `range`. `set({preset, V0, width, k0, sigma, x0, view, showP, classical, reset, measure, play})`.
- `eigenstates`: bound states drawn on their levels; shooting mode. `preset` (`infinite harmonic finite double quartic linear halfho`), `presets`, `mode` (`levels shoot`), `show` (`psi prob`), `count`, `select`, `zeroBased`. `set({preset, V0, select, mode, show, E})`.
- `superposition`: Σ cₙψₙe^{−iEₙt} in the infinite well or oscillator, with energy and position measurement. `system` (`well ho`), `coeffs: [[mag, phase], ...]`, `nmax`, `show`, `tscale`, `ymax`. `set({system, coeffs, t, play, show, measureE, measureX})`.
- `transmission`: T(E), R(E), and ψ at a chosen energy for `barrier step well delta double`. `preset`, `presets`, `V0`, `a`, `E`, `Emax`. `set({preset, V0, a, E})`.
- `fourier`: `mode: 'packet'` (sum of plane waves; `k0`, `sigmaK`, `count`, `animate`) or `mode: 'series'` (expansion in well states; `target: 'triangle'|'step'|'spike'`, `terms`).
- `twolevel`: Bloch sphere. `field: {x,y,z}`, `theta`, `phi`, `mode: 'static'|'rabi'`, `detuning`, `rabi`, `measureAxis`, `trail`. `set({field, theta, phi, mode, detuning, rabi, axis, measure, play, yaw})`.

Writing a sim: `mount(env, cfg)` receives
- `env.canvas({aspect})` → view `{canvas, ctx, w, h, begin()}`; call `view.begin()` at the start of each frame (clears and sets the transform), draw in CSS pixels `view.w × view.h`.
- `env.loop(fn(dt))` runs every frame while visible (and is driven by the lecture clock in stage mode).
- `env.controls` (parent for `UI.slider/seg/select/toggle/button/row/msg`), `env.readoutsEl` (for `UI.readouts`), `env.legendEl` (for `UI.legend`).
- `env.colors()` palette for the current theme (light page or dark stage) and `env.mode()`; `env.stage` is true when mounted inside a lecture. Always draw with `env.colors()` so both themes work. Scale fonts and line widths up when `env.stage` (stage is 1280 px wide).
- Helpers: `QM.plot` (frames, grid, path, fn, area, phaseArea, potential, dot, arrow, text, stamp, phaseColor), `QM.num` (FFT, TDSE, boundStates, shoot, scatter, Ylm, Yreal, hydrogenR, hoPsi, laguerre, legendre, eigSym, eigHerm, spin.*, rk4, randn, cdf, sampleIndex, linspace, trapz, simpson, niceTicks), `QM.u` (fmt, sig, clamp, ease, rng).
- Call `P.stamp(ctx, w, h, c)` at the end of each frame (brand stamp, bottom-right).
- Return `{ set(params), destroy() }` (`set` is used by lecture `sim` scenes and `cues`).
- Keep each frame under ~4 ms on a laptop. No external libraries, no network, no `alert/confirm/prompt`.
- Controls get short, specific labels with units or symbols: `'Well depth $V_0$'`. Readouts show the numbers the tasks ask about.
- Open in a realistic working state (sensible defaults, already animating when that helps).

Explore tasks: 3–5 per sim, written as predict-then-check prompts that point at specific controls and readouts ("Before you move the slider, predict ... Then set ... and compare with ..."). Each should take under two minutes.

## Worked examples

1–2 per lesson. The prompt states a fresh, concrete problem. Steps reveal one at a time, so each step should be one move with its reasoning (3–7 steps). End with a `takeaway` (one or two sentences on the transferable technique). Include at least one example with real numbers and units when the topic allows.

## Problems

5–7 per lesson, ordered easy to hard: about two at level 1 (warm-up), two or three at level 2 (standard), and at least one at level 3 (challenge). At least two must be auto-checked.

```js
{ id: 'p1', level: 1, type: 'numeric', tag: 'Scale', prompt: 'markdown', answer: 2.048, tol: 0.02 /* relative, default 2% */, units: 'MeV', hints: ['...'], solution: 'markdown' }
{ id: 'p2', level: 2, type: 'expr', prompt: '... Enter it in terms of `a` and `n`.', answer: 'a^2*(1/3 - 1/(2*n^2*pi^2))', vars: { a: [0.5, 3], n: [1, 6] }, placeholder: 'a^2*(...)', hints: [...], solution: '...' }
{ id: 'p3', level: 1, type: 'choice', prompt: '...', choices: ['md', 'md', 'md', 'md'], answer: 1, why: ['feedback per choice', ...], hints: [...], solution: '...' }
{ id: 'p4', level: 2, type: 'multi', prompt: '... Select all that apply.', choices: [...], answer: [0, 2], hints: [...], solution: '...' }
{ id: 'p5', level: 3, type: 'open', prompt: 'Show that ...', hints: ['...', '...'], solution: 'complete written solution' }
```

- `expr` answers use calculator syntax with `^`, `*`, `/`, `sqrt()`, `exp()`, `sin()`, `pi`, `hbar` (treated as a variable you list in `vars` if it appears). Every variable in the answer must be listed in `vars` with a positive sampling range. Tell the learner exactly which symbols to use. Prefer dimensionless or clearly specified forms.
- `numeric` answers are numbers in the units stated in the prompt; give constants in the prompt when needed (`ħc = 197.3 eV·nm`, `mₑc² = 0.511 MeV`). Learners may type `3.2e-19` or `sqrt(2)/2`.
- Every problem has 1–3 hints (progressive: first a nudge, last nearly the method) and a complete solution that shows the work and ends with a sentence of physical interpretation or a check.
- Write problems you have solved yourself and checked numerically. Avoid textbook-standard problems with changed numbers.

## Notation

Use the macros in `src/md.js`: `\ket{\psi}`, `\bra{\phi}`, `\braket{\phi}{\psi}`, `\mel{\phi}{\hat A}{\psi}`, `\expval{x}`, `\abs{z}`, `\norm{v}`, `\comm{A}{B}`, `\dd x`, `\dv{f}{x}`, `\pdv{f}{x}`, `\op{A}`, `\Ham`, `\Re`, `\Im`, `\Tr`, `\vb{r}`, `\vu{n}`. Time-dependent `\Psi(x,t)`, stationary `\psi(x)`. Keep `\hbar` visible in lectures and problems (SI units). Simulations use ħ = m = 1 and say so in their intro. Dirac notation from Unit 3 on (earlier units may use integrals).

## Testing (do this for every lesson)

```bash
cd ~/projects/quantum-course
node tools/check.mjs uN          # static checks: schema, narration symbols, KaTeX, answers, cue counts. Must report 0 errors.
node tools/test.mjs uNlM --shots # renders every beat at 12% and 88% of its length, mounts the sims, reports runtime errors
```

Screenshots land in `tools/shots/uNlM/` (`bNN-12.png`, `bNN-88.png`, `simK-light.png`). **Look at them** with the Read tool, every beat, and fix overlaps, clipped text, empty frames, unreadable labels, and anything that looks unfinished. Use `--beats 3,4` to re-render specific beats, `--dark` for the dark-theme sim screenshots, `--fracs 0.3,0.6` for other moments. Test a sim in a stage scene with a `sim` beat if you use one.

Another author may be mid-edit on a different unit; the tools report other units' load errors as notes only. Ignore those.

## Quality bar

Before you finish, re-read each lesson as the learner: would a mathematically strong adult who last saw this material 20 years ago follow every step, feel the "aha", and be able to do the problems? Is every visual earning its place? Is anything wrong, vague, padded, or copied? Fix it.

## Final report

When done, reply with: the lessons written (id, title, minutes, beats, problems), the sims you created (name, what they show, config/set parameters), anything you could not finish, engine issues or feature requests, and any physics points you were unsure of.
