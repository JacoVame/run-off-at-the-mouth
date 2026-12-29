# Phase spec: CLW · Colophon, wavy layers («piani ondulati»)

Status: DONE (all criteria PASS; CLW-1…7 approved by the author 2026-12-29, follow-up CLW-8/9 approved 2026-12-29)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
The seven layers of the colophon's 3D view (F4d) become wavy meshes, each with its own shape, stacked as now; choosing one flattens its mesh into the plane that becomes the reading panel, as now, and closing lets it wave again.

## Context
- Author's request, whole-site review of 2026-12-28 (project chat), verbatim: «Pagina Colophon: Le sezioni/piani devono diventare delle mesh ondulate diverse tra loro, impilate come adesso; al click la mesh si trasforma in piano come adesso con il testo relativo». Closing line: «Decidi tu come suddividere piani e fasi, parallellizza il più possibile e chiedi per ogni dubbio, non inventare.»
- Reading taken (stated to the author in the thread): every mesh is clearly different from the others; closing or choosing another section turns the plane back into its wave; the texts do not change.
- Builds on F4d (`docs/spec/F4d-colophon-3d.md`) and F4f-9 (one continuous move of about a second). Code: `src/scripts/colophon3d.ts`, styles in `src/pages/[colophon].astro`.
- Shared code (panel scroll, text selection, header) belongs to another thread of the same review and is not touched here.

## Agent's choices, to be reviewed by the author (not author decisions)
| # | Choice | Why |
|---|---|---|
| A1 | Seven shapes, one per layer from the bottom: long swell, ripples, diagonal folds, concentric rings, crossed waves, saddle, dune | Decoration only: no shape stands for a section's content |
| A2 | Same wave height for all (3% of the slab side, author's choice of 2026-12-28; first proposed at 5%), same footprint as before; each shape rescaled to span exactly ±1 on the mesh's vertices | F4d's scope: no size encodes a quantity. With 3% < half the 15% gap, two meshes never touch |
| A3 | A 10 × 10 mesh, quads shaded by slope, thin mesh lines, front sides following the wave | Reads as a mesh in the 3 themes; about 700 SVG paths, frames ≤ 16.8 ms locally |
| A4 | The mesh flattens during the first 30% of the 1050 ms move while the plane rises out of it; coming back, it waves again during the last 30% | Keeps F4d-3 (≤ 1.2 s) and F4f-9 (one continuous move) unchanged. Alternative asked to the author: flatten first in place, then move (≈ 1.35 s, F4d-3 would need relaxing) |
| A5 | Static waves: nothing moves while nothing is chosen | Not asked; keeps the page still and cheap |

## Decisions taken (2026-12-28)
Author's choices on two cards in the project thread, after examples in the 3 themes (files `colophon-onde/esempi/`):
- Intensity: «1 · Più calma (3%)». AMP becomes 0.03 (waves 3% of the slab side; A2 otherwise unchanged).
- Opening: «A · Mentre parte (1,05 s)». A4 stays as built; F4d-3 (≤ 1.2 s) unchanged.

## Scope
In: the look of the layers in the 3D view, the flatten / wave-again transition, tests, visual references.
Out: the colophon's text, versions and credits; the text view; panel paging and scroll; other pages; new dependencies or WebGL.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CLW-1 | Seven wavy meshes (10 × 10 quads), pairwise different shapes, in the 3 themes | Playwright `CLW-1`: height profiles differ by > 3 px between every pair | PASS | Playwright `CLW-1` in 3 themes; [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-2 | Choosing a layer flattens its mesh while it moves (amplitude only falls, flat before mid-move); closing or choosing another lets it land and wave again | Playwright `CLW-2` | PASS | Playwright `CLW-2`; [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-3 | Movimento off and reduced motion: flat and waved again at once, no animation, no change over time | Playwright `CLW-3` | PASS | Playwright `CLW-3`; [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-4 | With nothing chosen the scene is still | Playwright `CLW-4`: SVG unchanged over 800 ms | PASS | Playwright `CLW-4`; [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-5 | F4d-1…15 and F4f-9 stay green (F4d-2's height check becomes «same width, same wave amplitude», since heights now follow each shape; F4d-3 clicks inside the left face) | `npx playwright test colophon3d f4f colophon` | PASS | `colophon3d.spec`, `colophon.spec`, `f4f.spec` green (F4d-2/F4d-3 adapted, findings); [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-6 | Gates green: `npm test`, `check-contrast`, build, `check-dist`, `test:visual` on CI with the F4d-13 references regenerated on the runner | CI run | PASS | `test` and `visual` green (310 + 13 passed) on the references regenerated on the runner (ccd8387); [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-7 | The author approves the look in the 3 themes; approval recorded as a dated finding with the author's words | finding in this spec | PASS | Author, 2026-12-29: «Approvo, unisci» |
| CLW-8 | Every mesh has the same drawn wave height, 2 × AMP × side peak to peak (±0.6 px) | Playwright `CLW-8` on the drawn vertices | PASS | Playwright `CLW-8`; [CI d274760, run 52457817520](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52457817520) |
| CLW-9 | The rising plane starts on the mesh's rim as drawn (waved), not on a flat plane | Playwright `CLW-9`: ghost's first frame within 1 px of the rim | PASS | Playwright `CLW-9`; [CI d274760, run 52457817520](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52457817520) |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content: no new copy.
- No merge without the author's explicit request.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: Spec opened from the author's request. A first version was built as a trial of the look, before the spec's approval, because the author asked to see the shapes early (screenshots in the 3 themes sent in the project thread, files in the project folder `colophon-onde/`). Two questions put to the author: the shapes' intensity, and whether the mesh should flatten in place before the move (A4).
- 2026-12-28: Local measurements (not CI evidence): `CLW-1…4` green; `colophon3d.spec` and `f4f.spec` green except the F4d-13 references, which change by design. Mutation check: with one shape for every layer and no flattening, 5 of the 6 CLW tests fail. Frames during the move at 1280 × 800, headless, three moves: longest 33.3 ms on the first open (2 frames over 20 ms, panel pagination), then 16.8 ms.
- 2026-12-28: F4d-2 adapted: the boxes' heights now differ by shape, which the author asked for; width and amplitude stay equal. F4d-3's click moved inside the left face's left end: the face now follows the wave and its box centre can fall on the mesh below.
- 2026-12-28: CI on ada20d5 (run 52364088475): `visual` built project 282 passed, F4d-13 included (within the 2% tolerance); the separate `fps` step failed once on F4c-41 «home · camera flies to a column», 44.6 fps against 45. This diff does not touch the home; `main` (35f39cb) is green on the same test. References regenerated on the runner by «Update visual references» (run 52364076587) as 1fef35c; the test run of the bot's commit waits for approval (`action_required`), so this commit runs the checks on the new references.
- 2026-12-28: CI on ebf0050 (run 52365574321) with the references of 1fef35c: `test` and `visual` green, `fps` included.
- 2026-12-28: The author chose, on the cards, the calmer intensity (3%) and opening A. AMP set to 0.03; locally `CLW-1…4`, F4d-1…12, F4d-15 and F4f-9 green; the F4d-13 references change again and are regenerated on the runner.
- 2026-12-28: References for AMP 0.03 regenerated on the runner by «Update visual references» (run 52369007108) as 30096d7; this commit runs the checks on them.
- 2026-12-29: Author, verbatim: «Lo spessore di ogni slice non porta alcuna informazione, riducilo.» Slab thickness THICK 0.085 → 0.03 of the side (gap unchanged, so the stack is shorter and the slabs a little wider at the same stage). `main` (e963456, EX and LEGGI2) merged into the branch, ROADMAP conflict resolved by keeping both sections. Locally: `npm test` 101/101, `check-contrast` and `check-dist` green, colophon/F4d/F4f/CLW tests green except the F4d-13 references, regenerated on the runner.
- 2026-12-29: CI on b4644a4 (run 52447682221): 289 passed, 1 failed, F4d-13 Ambra against the old reference, as expected for a commit that changes the look. References for the thinner slabs regenerated on the runner (run 52447678643) as 9118ba4; this commit runs the checks on them.
- 2026-12-29: `main` (e5662c0: CON, LEGGI3, brain credit in the colophon) merged into the branch; reference conflicts taken from `main` and all references regenerated on the runner (run 52452357947) as ccd8387. Locally after the merge: `npm test` 110/110, contrast, build and `check-dist` green; colophon tests green except F4d-13 against the old references. This commit runs the checks on the new references; CLW-1…6 get their evidence from that run.
- 2026-12-29: Author, verbatim: «Approvo, unisci». CLW-7 PASS; the author asked to merge once the checks are green.
- 2026-12-29: CI on a74024e (run 52453372431): `test` green, `visual` 310 passed and `fps` 13 passed. Evidence recorded for CLW-1…6; phase CLW DONE.
- 2026-12-29: An automated review of PR #61 (posted minutes before the merge, read after it) found three real issues: the raw shapes spanned 1.87–2.0 instead of the same height (rings lowest); the ghost started on the flat top quad while the mesh was still waved; A2 still read 5%. Follow-up on the same branch name restarted from `main`: `normalised()` rescales each shape to ±1 on the mesh's vertices; the ghost starts on the mesh's rim (4G points) and every ghost polygon is resampled to 4G points; A2 corrected. New tests `CLW-8` and `CLW-9`. Mutation check: without `normalised()` CLW-8 fails on layer 2; with the flat start CLW-9 fails (on layer 7: layer 5's rim is flat along its edges, so the first draft of the test on layer 5 could not fail, and was changed). Look approved by the author (3% waves, thin slabs, opening A) unchanged.
- 2026-12-29: CI on f561692 (run 52456556678) green with the previous references (within tolerance); references regenerated on the runner (run 52456526789) as c73a473; this commit runs the checks on them.
- 2026-12-29: CI on d274760 (run 52457817520): `test` and `visual` green on the references of c73a473. Author, verbatim, on the follow-up with before/after images: «Approvo». CLW-8 and CLW-9 PASS; phase CLW DONE.
- 2026-12-29: `main` (4637e39, RV28A) merged into the follow-up branch; reference conflicts taken from `main`; CI on 5b5b15f (run 52460603990) green; references regenerated on the runner (run 52460599201) as 656da9c. This commit runs the checks on them before the merge the author approved.
