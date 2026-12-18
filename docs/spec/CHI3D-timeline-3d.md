# Phase spec: CHI3D · The «Chi sono» timeline in 3D, three lenses

Status: DRAFT, awaiting the author's approval (CHI3D-S5)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-18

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
| CHI3D-S5 | The author's choice quoted and dated; this spec approved before the view enters `/chi/` | dated finding with the approval | NOT-VERIFIED | |
| CHI3D-1 | On `/chi/`, the three lenses draw the same model as the text timeline: same entries, same order, `confermato` only | `tests/chi.test.ts` (shapes on the real model) + visual spec counting segments per lens = segments of the model | NOT-VERIFIED | |
| CHI3D-2 | The lens wheel is a radio group outside the stage: click, arrows, Home/End; the chosen lens turns to the notch by the shortest way; «Lente n di 3», name, sentence and line come from `LENTI`; touch targets ≥ 44 px | visual spec (keyboard path, aria-checked, hash) + axe | NOT-VERIFIED | Examples page: done 2026-12-18 (finding in the CHI spec) |
| CHI3D-3 | Each lens has its own defocus (Orbite isotropic with spin, Strati vertical, Cammino horizontal), ≤ 650 ms; Movimento off or reduced motion: no blur, no animation, no wheel turn | visual spec: mid-transition `stdDeviation` per lens differs; with `reducedMotion: 'reduce'` no filter and no animations | NOT-VERIFIED | |
| CHI3D-4 | From 47.5rem wide and 32em high, with JS, the 3D view is shown by default (as the other 3D scenes of the site, F4d D3); a control switches to the text timeline and back; the choice is remembered like Movimento | visual spec at 1280 and 700 px, reload keeps the choice | NOT-VERIFIED | |
| CHI3D-5 | Below that threshold, without JS, at 200% zoom and 320 px: the CHI page with its text unchanged | `chi.spec.ts` no-JS and 320 px cases stay green | NOT-VERIFIED | |
| CHI3D-6 | Every segment can be chosen with mouse, Enter, Space and arrows; choosing shows the same content as its 2D entry; focus order = chronological order | visual spec | NOT-VERIFIED | |
| CHI3D-7 | Dragging has a single-pointer alternative (WCAG 2.2 SC 2.5.7, F4c-49): visible rotate and zoom buttons | visual spec clicks them and the camera changes | NOT-VERIFIED | Open point from the CHI finding of 2026-12-13 |
| CHI3D-8 | JS of `/chi/` ≤ 40 KB gzip; no third-party request; no WebGL | `check-dist` budget line for `/chi/` | NOT-VERIFIED | |
| CHI3D-9 | ≥ 45 fps for each of the three lenses | `tests/visual/fps.spec.ts`, one case per lens | NOT-VERIFIED | |
| CHI3D-10 | axe without violations in the 3 themes; Lighthouse accessibility ≥ 95; contrast ≥ 4.5:1 for text, ≥ 3:1 for graphics (wheel and lens outlines included) | axe in `chi.spec.ts`, Lighthouse 12.8.2, `check-contrast.mjs` rows | NOT-VERIFIED | |
| CHI3D-11 | `/chi/esempi/` is still never built in production | `check-dist` rule (already in `scripts/chi-dist.mjs`) | NOT-VERIFIED | |
| CHI3D-12 | Visual references: 3 lenses × 3 themes × 1280 px, generated on the runner | CI `visual` green | NOT-VERIFIED | |
| CHI3D-13 | The author approves the result in the 3 themes | dated finding | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Honesty rule (CHI spec, F4d): a geometric property encodes only time, duration or concurrency. The lens sentences are metaphors; the drawings do not show folds, faults or fossils, and nothing is added that suggests it.
- Technical claims anchored to files/lines or sources.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. PR #49 is merged only on the author's explicit request.

## Findings log (append-only, dated, never revisionist)
- 2026-12-18: Spec drafted by the agent from the CHI spec's CHI3D section and the author's decisions of 2026-12-18. Awaiting approval.
