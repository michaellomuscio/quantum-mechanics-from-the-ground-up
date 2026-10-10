# Authoring guide, edition 2: Quantum Mechanics from the Ground Up

Edition 2 rebuilds the course for a learner who has **a firm grasp of calculus and nothing else**. Complex numbers, probability, linear algebra, differential equations, Fourier analysis, operators, and 3D coordinates are all taught in Part I before the physics uses them. The physics lessons in Part III cover everything edition 1 covered, but slower, in smaller steps, with every algebra step shown.

A pilot lesson (M1.1, `content2/m1.js`) was reviewed and approved for its pace and depth. **That lesson is your model. Read it in full before writing anything.** Then read, in order:

1. This file (it overrides AUTHORING.md wherever they differ).
2. `AUTHORING.md` for the API reference: lesson object, scene types, the `g` drawing API, simulations, problem types, notation macros. Its rules on originality, correctness, narration symbols, and brand still apply.
3. `content2/syllabus.js`: your lessons' titles, hooks, plans, and `src` (the edition-1 lessons whose material you can reuse).
4. The edition-1 source lessons named in `src` (in `content/u0.js` … `content/u8.js` and `content/u2l2.js`) and the simulations they use (`src/sims/*.js`). Edition-1 material was reviewed for correctness; reuse its scene code, simulations, worked examples, and problems freely, but re-pace and expand them to the edition-2 standard.

## Who the learner is

A mathematically capable adult who studied this material long ago, teachers, and strong students. Assume: limits, derivatives, integrals (substitution, by parts), Taylor series, basic multivariable ideas. Do not assume anything else without recalling it. When a lesson uses an idea from Part I, say so and show it briefly: "Recall from Lesson M4.4 that…", with the key formula on screen.

## Pace and depth (the core of edition 2)

- **One idea per beat.** 12 to 16 beats per lesson. A beat has at most 6 segments (a plan or recap beat: an opening sentence plus up to five items); a segment is one or two short sentences, usually 15 to 35 words and never more than about 40.
- **Narration length** 900 to 1,300 words (about 7 to 9 minutes at the course voice, plus pauses); up to about 1,450 when a lesson genuinely needs it. If a lesson wants more than that, the material belongs in two lessons: tell the lead in your report rather than cramming. The checker reports estimated minutes.
- **Every algebra step on screen and in words.** Show intermediate lines; never write "it can be shown" or skip a manipulation. Name each move as you make it ("multiply both sides by psi star", "integrate by parts", "the boundary term vanishes because…"). Split long derivations across several beats. If a result is genuinely beyond the course, say so plainly and state it with an honest one-line reason.
- **Define every symbol** when it first appears in a lesson, even if an earlier lesson defined it.
- **Say what you are about to do, do it, then say what it means.** After a key result, add a segment in plain words ("In words: …") and `hold: 1` to `hold: 1.5` on that beat.
- **Check-ins.** One to three `ask` questions per lesson, each answerable from what was just shown and aimed at a common confusion.
- **Open with a short plan** (a numbered bullets beat) and **close with a recap**, as in M1.1.
- Kickers: "Part I · Lesson M3.2", "Part II · Lesson P.1", "Unit 2 · Lesson 2.4" (the lesson code is unit number dot lesson number).

## Narration and visuals must stay in step

In the pilot's first draft, bullets lit up one sentence before the narration reached them. **An element must appear exactly when the narration starts talking about it.**

- Elements reveal at cues: segment k of the scene is cue k. If a beat opens with an introductory sentence ("Here is the plan.", "To recap.", "Now combine i with ordinary numbers."), the first element belongs to cue 1, not cue 0. Use `offset: 1` on `bullets`, `eq`, and `cards`, or give every element an explicit `at`.
- Before you finish a lesson, read each beat's segment list next to its `at` values and confirm they match one to one.
- The checker warns when a scene looks one ahead (an element count one less than the segment count with default cues, or a first element appearing during an opening sentence). Fix every such warning or confirm it is intended.
- Stage simulations driven by `cues` follow the same rule: the change happens on the segment that describes it.

## Practice

- 7 to 9 problems per lesson: at least 3 warm-ups (level 1, one step each), 2 or 3 standard (level 2), and 1 or 2 challenges (level 3). At least 5 must be auto-checked.
- Problem types: `numeric`, `expr`, `choice`, `multi`, `open`, and **`complex`** (new): the learner types `a + bi`. Use `answer: '5+5i'` or a list of acceptable answers, `answer: ['1+i', '-1-i']`. By default the learner must write the result in simplified a + bi form (so typing the unsimplified expression does not count); set `form: 'any'` to accept any expression.
- Hints are progressive (a nudge first, the method last). Solutions show every step and end with a check or a sentence of interpretation.
- Two worked examples per lesson, 5 to 8 steps each, one algebra move per step, each step starting with a bold label (see M1.1).

## Originality (read twice)

Every sentence, example, problem, hint, and solution must be your own. **Never reproduce a textbook problem or worked example, and never produce one with minor changes or substitutions** (new numbers, a moved position, a different function on the same skeleton, the same question asked of a different state). Edition-1 reviewers had to remove about thirty such items. Do not reintroduce them or anything like them. Examples of what was removed:

- the particle spread uniformly over the left half of a well, then asked for an energy probability;
- the tent-shaped initial state with normalize, cₙ, P(E₁), ⟨H⟩;
- ⟨x⟩, ⟨x²⟩, σₓσₚ for the nth well state;
- a Gaussian times e^(−iωt) asked for the potential that supports it;
- the delta-well bound state asked for ⟨V⟩;
- the bulk modulus of the free electron gas;
- a half oscillator solved by WKB;
- the half-step perturbation and the delta perturbation of the well;
- the Born cross section of a Gaussian;
- the Balmer-line separation of hydrogen and deuterium.

Invent fresh physical scenarios and questions. Standard derivations presented as lecture content are fine; famous end-of-chapter problems are not. Do not draw copyrighted characters or images.

## Files you own

Each author owns exactly the files named in their assignment, normally `content2/<key>.js` and `src/sims2/<key>.js`. Never edit any other file: not the engine, not edition-1 files, not other authors' files. Your simulations go in your own `src/sims2/<key>.js`. Edition-1 sims (`src/sims/*.js`) are loaded in edition 2, and you may use them but not edit them. If one needs a fix or a new option, build a wrapper or a new sim in your own file, and describe the issue in your report.

Both files must not touch the DOM at load time. Use `const QM = (typeof window !== 'undefined' ? window : globalThis).QM` at the top of a sims file, never `window.QM` alone.

## Testing (do this for every lesson)

Edition-2 lesson ids (`s0l1`, `m3l2`, `p1l1`, `q2l4`) select edition 2 automatically in every tool.

```bash
cd ~/projects/quantum-course
node tools/check.mjs <lessonId>            # 0 errors; fix warnings about pacing and reveals
node tools/test.mjs <lessonId> --practice  # every reference answer must be accepted through the UI
node tools/test.mjs <lessonId> --shots --fracs 0.25,0.9 --out tools/shots_v2
tools/tts/.venv/bin/python -I tools/contact_sheet.py --shots tools/shots_v2 --frac 90 <lessonId>
```

Look at the contact sheet `tools/shots_v2/sheets/<lessonId>.png` (one image with every beat), then open individual frames (`tools/shots_v2/<lessonId>/bNN-25.png`, `bNN-90.png`) only where something needs a closer look. This keeps review cheap. Check sims in light mode and once with `--dark` for each new sim. Do not render narration audio; the lead does that.

## Final report

Lessons written (id, title, minutes, beats, problems), sims created or extended (name and config), anything unfinished, engine issues, and physics or math points you were unsure of.
