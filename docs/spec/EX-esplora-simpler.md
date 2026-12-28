# Phase spec: EX · Esplora, simpler

Status: DONE (approved by the author on 2026-12-28, «Approvata così», choices D1–D8 as written)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

Source: the author's whole-site review of 2026-12-28 (project chat), Esplora items 1, 3, 4, 5, quoted:
1. «togli Il pulsante "pannelli", al click su un cubo si apre il pannello, al click sulla scena il pannello si nasconde»
3. «i pulsanti di zoom e rotazione sono duplicati, levali dalla toolbar e aggiungi lo zoom nel pannello di spostamento»
4. «prevedi il button "wide" sul pannello in modo da poterlo espandere in larghezza per leggere meglio testi e tabelle»
5. «La griglia dei cubi deve diventare 13x13, i cubi ora sembrano ammassati»

Item 2 (panel scroll through pages, then sections), text selection, smooth translation and the header are built once in
shared code by another phase of the same review; this phase takes them from `main` and does not reimplement them.

## Objective (one sentence)

Esplora loses its duplicate controls and its «Pannelli» button, opens and hides the panels from the scene, lets the
panels widen, and spreads the cubes on a 13 × 13 lattice.

## Scope
In: `src/pages/esplora/index.astro`, `src/scripts/explore3d.ts`; an optional lattice size in `src/lib/graph/stage.ts`
(`XGRID`, `floorAlpha`/`snapToLattice`/`buildFloor` take `grid`, default 9) and `src/scripts/engine3d.ts` (`grid`
option, default 9); tests.
Out (explicitly): home, Leggi, «Chi sono» and colophon scenes (their 9 × 9 floor is unchanged: same default, same
output, asserted by unit tests); panel pagination and scrolling (other phase); the shared view pad markup (it already
had an optional zoom row, `zoom` prop, CHI3D-7).

## Choices made by the agent (to confirm or change)
- D1 · A click (or Enter) on a cube always chooses it and opens the panels; a second click on the chosen cube no longer
  deselects it. «Vista d'insieme» deselects (as before) and leaves the panels open.
- D2 · A click on the empty scene hides the panels and keeps the chosen cube and the camera. A drag (pan, rotate, tilt,
  pinch) is not a click and leaves the panels as they are.
- D3 · Without «Pannelli», the other panels («Da dove cominciare», «Relazioni», «Metodo») are reached by choosing a
  cube and turning the panels with the arrows, or by choosing a cube and then «Vista d'insieme».
- D4 · Keyboard: Enter on a cube opens the panels; Esc or × closes them and returns the focus to the chosen cube (or
  the first cube). The «Pannelli» button that used to take the focus is gone.
- D5 · «Wide»: a ↔ button beside × (name «Pannello largo» / «Pannello stretto», `aria-pressed`). Wide = the panels'
  column goes from 24rem to min(46rem, 55% of the stage area): 432 → 609 px at 1280 and 1600 px windows. Not
  remembered between visits. Hidden below 980 px, where the sheet is already full width.
- D6 · Rotation is now only in the view pad (15° a step) and with Q/E or the gestures; the toolbar's 90° steps are gone.
- D7 · 13 × 13: same cell size as before, so the whole floor is drawn smaller (9/13) and the 11 cubes, spread by the
  layout over the larger lattice, have more empty cells between them. No filler cubes are added (Esplora never had any).
- D8 · To keep F4c-41/50 (≥ 45 fps on an emulated phone), the 13 × 13 floor is shaded in 2 × 2 cell blocks and its
  grid lines go straight from corner to corner (finding EX-F1). The cubes still stand on the exact cell quads.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| EX-1 | No «Pannelli» button; a cube opens the panels at 1280 and 390 px; a click on the empty scene hides them; a drag does not; Esc and × close and return the focus to the cube | `tests/visual/esplora.spec.ts` EX-1 | PASS | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-2 | No rotation or zoom buttons in the toolbar; the view pad has zoom − and +, ×1.25 a step; axe clean | EX-2, F4c-28/48 rewritten | PASS | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-3 | «Wide» widens the open panels by at least 1.4×, nothing scrolls or overflows, a second press restores them; absent below 980 px | EX-3 (1280, 1600, 390) | PASS: 432 → 609 px | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-4 | Cubes on a 13 × 13 lattice, spread over it (x span > 8 cells), one cube per node, no filler | EX-4, `tests/stage.test.ts` XGRID | PASS: 11 cubes, cells 0–12 on both axes | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-5 | The 9 × 9 floor of the other scenes is unchanged | `tests/stage.test.ts`: `buildFloor()` = `buildFloor(3, GRID)`, `snapToLattice` default = 9 | PASS | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-6 | F4c-41/50 still hold (≥ 45 fps at CPU ×6, Pixel 7) on Esplora | `fps` project on CI | PASS: flight 57.5 fps, at rest 60.0, one-finger pan 60.0, twist 59.5 (home flight 51.1) | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-7 | Gate: `npm test`, contrast, build, `check-dist`, `test:visual` green on CI; Esplora references refreshed on the runner | CI | PASS: `test` and `visual` green, 284 + 11 passed; Esplora references regenerated on the runner (9395d0b), the other references left as on `main` | [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-8 | Screenshots in the 3 themes, 1280 and 390 px, no overflow | headless Chrome | PASS | screenshots in the PR thread; no overflow 320–1600 px |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28 · EX-F1: with the 9 × 9 floor settings the 13 × 13 floor projected 1456 vertices a frame (720 before) and
  drew 277 shaded quads (149 before). In this container, at CPU ×6 on an emulated Pixel 7, Esplora's camera flight went
  from 48.0 / 53.0 fps on `main` to 36.5 fps, the two-finger twist from 58.5 / 54.5 to 46.1. Straight grid lines alone
  (296 vertices) were not enough (flight 41–52, twist 42–52 over 3 runs): the cost was the painted quads. With 2 × 2
  shading blocks (61) and straight lines: flight 46.5 / 52.5 / 56.5, twist 55.0 / 60.0 / 55.0 over 3 runs, in line with
  `main`. This container is slower than the CI runner (the untouched home flight measured 35.7 fps here, ~58 on CI), so
  EX-6 is decided on CI.
- 2026-12-28 · EX-F2: on CI (run 52367870925, 390 px) a click on the empty scene after a drag did not hide the panels;
  it did not reproduce locally (6 of 6 passes). The shared gesture flag (`gestures3d.ts`) is cleared only when every
  pointer it tracks is released on the SVG, so a release elsewhere can leave it set. The hide-on-click no longer depends
  on that flag: it measures its own press-to-click distance (< 6 px) and ignores multi-pointer gestures. The shared
  module is left unchanged (it belongs to the shared-scene phase).
