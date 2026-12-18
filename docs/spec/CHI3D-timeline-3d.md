# Phase spec: CHI3D · The «Chi sono» timeline in 3D, three lenses

Status: IN PROGRESS (approved by the author 2026-12-18)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-18

## Objective (one sentence)
On `/chi/`, the timeline of «Il percorso» can be seen in 3D through three lenses (Orbite, Strati, Cammino), chosen with a filter wheel. The text timeline stays the same and remains the fallback.

## Background and decisions (verbatim in docs/spec/CHI-chi-sono.md, findings 2026-12-12 … 2026-12-18)
- The CHI3D-E examples (`/chi/esempi/`, preview only) showed three forms. The author decided to keep **all three**, as three lenses on the same story (2026-12-18), instead of choosing one form (the original CHI3D-S5).
- The selector is a telescope filter wheel beside the stage ("la 1 con la 3"), with a different defocus per lens.
- Lens names Orbite / Strati / Cammino, their sentences and lines, and the intro sentence (variant A) were approved on 2026-12-18. They live in `src/data/chi/testi.ts` (`LENTI_INTRO`, `LENTI`).
- `/chi/` and the 3D view ship together in one PR (#49), which supersedes #45.

## Scope
In:
- The three forms of `src/lib/chi/shapes.ts` (`elicoide`, `strataMorbidi`, `sentieroCurvo`) drawn with `engine3d` on `/chi/` from the real model (`confermato` entries only).
- The lens wheel, the three defocus transitions, the switch between the 3D view and the text timeline.
- Tests, budgets and visual references for the view.

Out (explicitly):
- The 3D face model of the photo (the author postponed it on 2026-12-13: the photo stays flat).
- Variant C of the intro ("tre sezioni"): kept in the CHI spec for a future choice.
- WebGL and any new dependency.

## Acceptance criteria

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI3D-S1…S4 | Spike on ≥ 4 forms, sketches, comparison table, WebGL sources | — | NOT-DONE (superseded) | The author chose after seeing the CHI3D-E examples of three forms; tagged NOT-DONE in ROADMAP with this reason, pending the author's confirmation of this spec |
| CHI3D-S5 | The author's choice quoted and dated; this spec approved before the view enters `/chi/` | dated finding with the approval | DONE | Finding 2026-12-18: «approvo la spec CHI3D, procedi» |
| CHI3D-1 | On `/chi/`, the three lenses draw the same model as the text timeline: same entries, same order, `confermato` only | `tests/chi.test.ts` (shapes on the real model) + visual spec counting segments per lens = segments of the model | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-1 green (27 entries per lens = text timeline); `chi.test.ts` shape tests on the fixture model green (npm test 98/98); the real model is covered by the visual count |
| CHI3D-2 | The lens wheel is a radio group outside the stage: click, arrows, Home/End; the chosen lens turns to the notch by the shortest way; «Lente n di 3», name, sentence and line come from `LENTI`; touch targets ≥ 44 px | visual spec (keyboard path, aria-checked, hash) + axe | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-2 green on `/chi/`; axe in `chi.spec.ts` green |
| CHI3D-3 | Each lens has its own defocus (Orbite isotropic with spin, Strati vertical, Cammino horizontal), ≤ 650 ms; Movimento off or reduced motion: no blur, no animation, no wheel turn | visual spec: mid-transition `stdDeviation` per lens differs; with `reducedMotion: 'reduce'` no filter and no animations | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-3 green (three different `stdDeviation` mid-transition; none with reduced motion) |
| CHI3D-4 | From 47.5rem wide and 32em high, with JS, the 3D view is shown by default (as the other 3D scenes of the site, F4d D3); a control switches to the text timeline and back; the choice is remembered like Movimento | visual spec at 1280 and 700 px, reload keeps the choice | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-4/5 green (3D at 1280, text at 700 and 1280×480, reload keeps the choice) |
| CHI3D-5 | Below that threshold, without JS, at 200% zoom and 320 px: the CHI page with its text unchanged | `chi.spec.ts` no-JS and 320 px cases stay green | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-4/5 (no JS) and `chi.spec.ts` 320 px / no-JS cases green |
| CHI3D-6 | Every segment can be chosen with mouse, Enter, Space and arrows; choosing shows the same content as its 2D entry; focus order = chronological order | visual spec | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-6 green |
| CHI3D-7 | Dragging has a single-pointer alternative (WCAG 2.2 SC 2.5.7, F4c-49): visible rotate and zoom buttons | visual spec clicks them and the camera changes | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-7 green (pad rotate and zoom change the camera) |
| CHI3D-8 | JS of `/chi/` ≤ 40 KB gzip; no third-party request; no WebGL | `check-dist` budget line for `/chi/` | DONE | 2026-12-18: `check-dist` OK in production and preview, largest JS 17.48 KB gzip (budget 40), CHI-7 rule allows only the lens data and one module |
| CHI3D-9 | ≥ 45 fps for each of the three lenses | `tests/visual/fps.spec.ts`, one case per lens | DONE | 2026-12-18 runner, commit 41fb4af: «Update visual references» run 50274627059 elica 58.5, strati 59.0, sentiero 56.0 fps (272 passed); Test run 50274633750 `visual` job elica 55.5, strati 57.5, sentiero 49.6 fps (pass) |
| CHI3D-10 | axe without violations in the 3 themes; Lighthouse accessibility ≥ 95; contrast ≥ 4.5:1 for text, ≥ 3:1 for graphics (wheel and lens outlines included) | axe in `chi.spec.ts`, Lighthouse 12.8.2, `check-contrast.mjs` rows | DONE | 2026-12-18: axe in `chi.spec.ts` green in the 3 themes; Lighthouse 12.8.2 accessibility 100 on `/chi/` at 1280×900 (3D view); `check-contrast.mjs` CHI3D rows ≥ 3:1 (lowest: lens outline in Ambra 3.74:1) |
| CHI3D-11 | `/chi/esempi/` is still never built in production | `check-dist` rule (already in `scripts/chi-dist.mjs`) | DONE | 2026-12-18: production `check-dist` OK («chi built (approved)», no `/chi/esempi/`) |
| CHI3D-12 | Visual references: 3 lenses × 3 themes × 1280 px, generated on the runner | CI `visual` green | DONE | 2026-12-18: generated by the runner (b6c389f, run 50274627059); Test run 50275826464 on 2f5b74e green, `visual` 272 passed |
| CHI3D-13 | The author approves the result in the 3 themes | dated finding | DONE | 2026-12-18: «approvo CHI3D-13» (Findings) |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Honesty rule (CHI spec, F4d): a geometric property encodes only time, duration or concurrency. The lens sentences are metaphors; the drawings do not show folds, faults or fossils, and nothing is added that suggests it.
- Technical claims anchored to files/lines or sources.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. PR #49 is merged only on the author's explicit request.

## Findings log (append-only, dated, never revisionist)
- 2026-12-18: Spec drafted by the agent from the CHI spec's CHI3D section and the author's decisions of 2026-12-18. Awaiting approval.
- 2026-12-18: The author approved this spec: «approvo la spec CHI3D, procedi». Status → IN PROGRESS (CHI3D-S5).
- 2026-12-18: CHI3D-9 first measured below target on `/chi/` (CPU ×6, fly to an entry then change lens): elica 18.2, strati 29.5, sentiero 25.2 fps. Traces (devtools timeline) showed the cost was style recalc and paint of hundreds of SVG paths rewritten every frame (Elica: ~640 elements restyled per frame) plus script formatting coordinates (`f1`, decimal number-to-string, the top script cost). A first experiment that hid the rest of the page and gave 60 fps was invalid (its selector hid the stage too) and is discarded.
- 2026-12-18: CHI3D-9 changes, none of which alters the picture at rest (9 at-rest screenshots, 3 lenses × 3 themes, pixel-identical before and after; the lit ones differ only by antialiasing, no channel sum > 30):
  - `f1` now formats through integers only, with the same output (`tests/engine3d-f1.test.ts`: edge cases and 200 000 random coordinates); moved to `src/lib/fmt.ts` and re-exported by `engine3d.ts`.
  - Strati and Cammino project and format each grid/lattice point once per frame; Strati projects the underside only for the lit layer; label text is rewritten only when it changes.
  - Elica hit-testing reads a `WeakMap` updated every frame; `data-id`/`data-era` are written at rest only.
  - Level of detail during camera tweens only (engine passes `flying`, never true on the last frame): Elica draws a coarser helix (perTurn 2, samples 8) without walls and year grooves; Strati draws its grid at half resolution; Cammino draws every other floor line. The final frame and every frame at rest draw the full picture. A coarser Elica (perTurn 1, samples 4) measured higher but looked broken mid-flight and was rejected. This is a visual trade-off during motion, to be shown to the author with CHI3D-13.
  - Result, local: elica 46.6–53.1, strati 50.6–56.0, sentiero 50.2–54.5 fps over several runs. The other fps cases (home, esplora) stay green.
- 2026-12-18: On the runner (c95c126) CHI3D-9 failed: `visual` job elica 39.2, strati 53.6, sentiero 44.1 fps; the «Update visual references» run on the same commit elica 30.0, strati 37.2, sentiero 32.0 (it stopped there, so no references were committed). The runner is about 1.5–2× slower than the local machine and varies widely between runs. Locally at CPU ×12 (to approximate it) the camera flights were the cost (elica 29, strati 40, sentiero 39 fps), and the lens change too, because the new lens flew its entrance under the defocus.
- 2026-12-18: Lens change: the camera now goes straight to the new lens's view and the defocus alone is the transition; the turning entrance stays only for the first appearance of the view. Local, CPU ×6: elica 50.6–51.6, strati 55.5–58.0, sentiero 54.5–55.6 (three runs); CPU ×12: change 47–53 fps, flights unchanged. Profile of a Strati flight after this: script is small; the cost is the browser parsing path data (`setAttribute` ~16% of samples) and rendering (~70%). Further gains need a simpler picture or a deeper restructuring: decision for the author.

- 2026-12-18: Runner, same commit bf2fd8f, two jobs: `visual` elica 47.1, strati 57.0, sentiero 53.0 fps (pass); «Update visual references» (dispatched) elica 39.7, strati 44.1, sentiero 41.2 (fail, so again no references committed). CHI3D-9 is not robust on the runner: it stays NOT-VERIFIED and the 9 lens references stay ungenerated until the author chooses how to proceed (simpler picture in motion, deeper restructuring, or how this page is measured).
- 2026-12-18: The author chose the simplified drawing in motion: «procedi con il disegno semplificato in movimento, mandami le schermate».
- 2026-12-18: Implemented. During a camera tween each lens draws a sketch instead of its full drawing: Orbite the inner and outer edges of the ribbon and a tick where each era begins; Strati the outline of each layer's core; Cammino the edge of the ground and the trail (60 points); the lit entry or era in the highlight colour; the cubes of Strati and Cammino draw only their tops (engine option `sketchCubes`, off for the other scenes). The last frame of the tween and every frame at rest draw the full picture. The full group is moved off the stage with one transform during the tween: emptying its paths, or hiding the group with `display: none` or `opacity: 0`, cost 200–400 ms frames at the switches and was measured and dropped. The engine now writes `viewBox` only when it changes (an identical value still invalidated the SVG's layout). The previous level of detail (coarser helix, half-resolution grid, every other floor line) is removed. At rest, 18 screenshots (3 lenses × 3 themes, plain and lit) are identical to those taken before any CHI3D-9 change (no channel sum > 30; same preview build). Local, fps spec alone, CPU ×6: elica 55.0 / 55.0, strati 50.1 / 49.6, sentiero 52.6 / 54.1 (two runs, all 11 fps cases green); full visual suite: all fps cases green. The runner decides CHI3D-9.
- 2026-12-18: Runner, commit 41fb4af (sketch in motion): «Update visual references» run 50274627059 green, 272 passed, CHI3D-9 elica 58.5, strati 59.0, sentiero 56.0 fps; it committed the references as b6c389f. Test run 50274633750 on the same commit: `test` green, `visual` CHI3D-9 elica 55.5, strati 57.5, sentiero 49.6 fps (pass), its only failures the 9 lens references not yet present. CHI3D-9 → DONE. Margin note: Cammino's lowest runner value is 49.6, 4.6 fps above the threshold. The Test run triggered by the runner's own push (b6c389f) waits for approval (`action_required`), so CHI3D-12 waits for the `visual` job on the next commit.
- 2026-12-18: Test run 50275826464 on 2f5b74e (contains the runner's references): `test` and `visual` green, 272 passed. CHI3D-12 → DONE. CHI3D-9 on this run: elica 52.1, strati 54.5, sentiero 46.1 fps. Over the three runner measurements of the sketch version Cammino ranges 46.1–56.0 fps, so its margin over 45 can be as thin as 1.1 fps: a slower runner could make this case fail intermittently. Recorded as a risk, not changed.
- 2026-12-18: The author saw the at-rest and in-motion screenshots in the 3 themes and four videos of the sketch in motion (the 3 themes side by side at one third speed, and one per theme at real speed; local headless Chrome, production build, three camera flights per lens and a lens change) and approved: «approvo CHI3D-13». CHI3D-13 → DONE.
