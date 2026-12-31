# Phase spec: RV31F · Esplora: gravity

Status: DONE, PR #85 (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «Vorrei aggiungere anche il concetto di gravità su ogni cubo, immaginando di usare le leggi di gravitazione e attrazione tra corpi nel tessuto spazio-tempo, in modo che la mesh si deformi in funzione di queste misure. Valuta però se la mesh è abbastanza larga da mantenere un bell'effetto visivo, magari giocando con uno switch on/off sui cubi o introducendo la variazione di massa (non le distanze).»

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
Each cube can weigh: its mass bends the floor of the map, and the reader switches cubes on and off and changes the masses, never the distances.

## Scope
In: `src/lib/graph/gravity.ts` (new), a floor whose height can change in `engine3d.ts`, a «Gravità» pane, tests.
Out (explicitly): moving the cubes (the author: «non le distanze»); general relativity: the picture is the Newtonian potential drawn as a depth.

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31F-D1 | Mass = 0.4 + 0.6 × the measure chosen for the heights, times a slider | The measure is already there and means something; the narrower range keeps the light cubes visible (see the notes); the slider is the variation the author asks for |
| RV31F-D2 | Potential −G·m / √(r² + ε²), summed over the cubes and brought to zero at the floor's edge | Newton's, softened so that it is finite under the cube, and cut at about 3 cells so that neighbouring dents stay apart (see the notes); the page says it is cut |
| RV31F-D3 | The arrows on the floor show the pull each cube receives from the others | Attraction between bodies, not only the shape |
| RV31F-D4 | The dents are a picture: nothing falls and no cube moves | The page says so |

## Implementation notes (measured on `main` 6b3d998, 2026-12-31; `docs/spec/reference/RV31F-gravity.ts`)
**Is the mesh wide enough? Yes, with three conditions.** On the 13 × 13 floor the two nearest cubes are 2 cells apart, the median 2.8. A dent «reads as separate» here if the floor rises by at least 10 % of the deepest dent on the way to the nearest cube:

| Masses | Softening ε (cells) | Cut-off radius (cells) | Separate dents | Edge sinks to (share of the deepest) |
|---|---|---|---|---|
| PageRank as it is | 0.35 | 3 | 14 of 16 | 3 % |
| PageRank as it is | 0.5 | 6 | 10 of 16 | 10 % |
| PageRank as it is | 1.2 | 6 | 5 of 16 | 19 % |
| all equal | 0.35 | 3 | 16 of 16 | 6 % |
| all equal | 0.5 | 3 | 16 of 16 | 9 % |
| all equal | 0.8 | 13 | 6 of 16 | 38 % |

1. **Narrow dents**: ε between 0.35 and 0.5 cells.
2. **A short reach**: potential brought to zero at about 3 cells. Newton's has no end; the page must say it is cut.
3. **Masses closer together**: PageRank goes from 0.15 to 1 and the light cubes vanish beside the heavy ones. Proposal: mass = 0.4 + 0.6 × measure, then the slider. Between the two rows above; to be measured.

- **The drawn mesh is too coarse for this.** With `grid > 9` `buildFloor()` puts one vertex per cell on the lines and shades 2 × 2 blocks: a dent half a cell wide falls between the vertices. It needs at least 3 subdivisions per cell with gravity on. That is the 1456-vertex floor that dropped the flight to about 36 fps (EX-F1): draw the fine floor at rest and the coarse one while `flying`, as CHI3D-9 does.
- `relief()` is used by the floor, `quad()`/`prism()`, `linkCurve()`, the cameras and the links (computed once at start): a changing height must reach them all, or cubes and links float. A height function passed to the engine, with `relief` as its default, keeps the other scenes identical byte for byte (F4c-47).
- The decorative relief goes from −25 to +24: the deepest dent should be at least 3 times that, or fade the relief while gravity is on (it «measures nothing», the page says so).
- Forces: F = G·m₁·m₂·r / (r² + ε²)^(3/2), the gradient of the same softened potential, or the arrows contradict the floor.

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31F-1 | Potential and forces checked by hand on two and three bodies; forces are equal and opposite | `tests/gravity.test.ts` | PASS | Local, 2026-12-31: `npm test` 155 of 155. Two and three bodies by hand; forces add up to 0 within 1e-12 on 20 random maps; force = mass × slope of the drawn floor within 1e-6, by finite differences. CI 52955213441 (732f3e8): 169 unit tests of 169 |
| RV31F-2 | With gravity on the floor sinks under every cube that is switched on, in the order of the masses for cubes far from the others, and stays still at the edge | `tests/gravity.test.ts` and `rv31f.spec.ts` | PASS | Local, 2026-12-31: `tests/gravity.test.ts` and `rv31f.spec.ts`: on the page every cube is lower than on the flat floor, in proportion to the law; the heaviest alone is at least 1.8 times as deep as the lightest alone; switched off, floor and cubes are again exactly those of before. The edge at 0 is checked on the law. CI 52955213441 (732f3e8): passed, unit and browser |
| RV31F-3 | Switching a cube off, or changing the mass, changes the floor within 1 s and never the cubes' places | `rv31f.spec.ts` | PASS | Local, 2026-12-31: the floor is still after 733, 723 and 732 ms (gravity on, one cube off, all masses doubled). CI 52955213441 (732f3e8): still after 732, 721 and 719 ms |
| RV31F-4 | The dents read as separate: evaluated on the 13 × 13 floor in the 3 themes, with measures in the findings | Screenshots and depth between neighbouring cubes | PASS | Local, 2026-12-31: by the rule of the notes 16 of 16 dents separate; by the stricter «as seen» rule 14 of 16. Screenshots in the 3 themes at 390 and 1280 px; to be judged by the author. CI 52955213441 (732f3e8): passed in the 3 themes at 390 and 1280 px; the screenshots were shown to the author |
| RV31F-5 | A flight keeps at least 45 frames per second at CPU × 6 with gravity on | `rv31-fps.spec.ts` | PASS | Local, 2026-12-31: median of 5: 45.6 fps (flight to a cube), 46.1 fps (flight while every mass changes). Thin margin on this container. CI 52955213441 (732f3e8): median of 5: 50.0 fps (flight to a cube, 48.5 to 52.5) and 51.0 fps (flight while every mass changes, 51.0 to 53.0) |
| RV31F-6 | Works from the keyboard, with a text equivalent; no axe violation | `rv31f.spec.ts` | PASS | Local, 2026-12-31: `rv31f.spec.ts`: keyboard, every number of the table against the law, no axe violation in the 3 themes at 390 and 1280 px. CI 52955213441 (732f3e8): passed, no axe violation in the 3 themes at 390 and 1280 px |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31, part 1: `src/lib/graph/gravity.ts` and `tests/gravity.test.ts` (10 tests). Nothing on the site uses them yet. Measures below: `node docs/spec/reference/RV31F-gravity-measure.ts`, after `npx astro build`, on the 16 cubes of this build.
- 2026-12-31, **the cut changes the law, not only the depth.** Lowering Newton's depth to zero at the cut leaves a crease there, where the slope drops at once; keeping Newton's pull would draw arrows along a flat floor. The law used takes a constant and a term in r² away from the softened potential, so depth and pull reach zero together: `well(r) = s(r) − s(R) − (R² − r²)·s(R)³/2` and `pull(r) = r·(s(r)³ − s(R)³)`, with `s(r) = 1/√(r² + ε²)` and R the reach. This replaces, inside the reach, the plain formula in the notes above (F = G·m₁·m₂·r/(r² + ε²)^(3/2)), which is the gradient of the potential without a cut.
- 2026-12-31, **the edge.** A cube in an outer column is 2.5 cells from the edge of the drawn floor, less than the reach, so the cut alone does not give zero there. `edgeFade` is 1 over the whole lattice and falls to 0 over the 2 cells beyond it. No cube stands there, so slope and force still agree under every cube; between the lattice and the edge the floor is not the exact potential.
- 2026-12-31, **the table left open: proposed masses (0.4 + 0.6 × PageRank).** «As seen» starts from the cube's outline, because the bottom of the dent is hidden under the cube; same 10 % rule, on the deepest visible point. The edge is before `edgeFade`. All these rows have 16 of 16 separate dents by the spec's own rule.

| Cut | ε | Reach | Separate as seen | Edge | Cubes that feel no pull |
|---|---|---|---|---|---|
| depth only | 0.35 | 3 | 16 of 16 | 1.9 % | 7 |
| depth only | 0.5 | 3 | 14 of 16 | 2.7 % | 7 |
| depth only | 0.5 | 3.5 | 13 of 16 | 4.4 % | 0 |
| depth only | 0.5 | 6 | 9 of 16 | 8.3 % | 0 |
| depth and pull | 0.35 | 3 | 16 of 16 | 0.5 % | 7 |
| depth and pull | 0.35 | 3.5 | 16 of 16 | 1.3 % | 0 |
| depth and pull | 0.5 | 3 | 16 of 16 | 0.7 % | 7 |
| **depth and pull** | **0.5** | **3.5** | **16 of 16** | **1.9 %** | **0** |
| depth and pull | 0.5 | 4 | 15 of 16 | 3.0 % | 0 |
| depth and pull | 0.6 | 3.5 | 15 of 16 | 2.3 % | 0 |

- 2026-12-31, **chosen: ε = 0.5, reach = 3.5 cells.** The nearest cubes are 2 to 3.16 cells apart, and 7 of 16 are exactly 3 or more away: with a reach of 3 those would have no arrow at all. At 3.5 every cube feels a pull and no dent is lost. ε = 0.5 rather than 0.35 because more of the dent shows around the cube (65 % of the deepest point against 51 %). A new article moves the cubes: run the script again then.
- 2026-12-31, **limit: other masses.** With 2000 random draws of the measure on the same cells, the dents separate as seen are 14.6 of 16 on average and 11 at worst (15 at worst by the spec's own rule). A light cube beside a heavy one can disappear. RV31F-4 must be evaluated with more than PageRank.
- 2026-12-31, **the decorative relief contradicts the arrows.** With the relief as it is, the angle between downhill and the arrow has a median of 45° and reaches 179°; at a quarter of the relief, still 20° and 178°. Only with no relief it is 0. So of the two ways in the notes, making the dents 3 times deeper is not enough: with gravity on, the relief has to fade to zero.
- 2026-12-31, **the depth stays open.** `DEPTH` = 75 gives 77 world units at the outline of the deepest cube (3 times the relief) and 30 around the lightest one alone. But at the opening tilt the floor is then steeper than the line of sight out to 1.13 cells from the centre of a cube of mass 1, and the near wall folds behind its rim. Alone, it stops folding at 30 or less. With the relief faded the factor of 3 is no longer needed: to be chosen between 30 and 75 from the screenshots of RV31F-4.
- 2026-12-31, **arrows.** The strongest pull is about 8 times the weakest (0.070 against 0.009): if the length follows the force, the weakest arrows will be hard to see. The scale is a choice for part 2, to be stated on the page.
- 2026-12-31, **plan for part 2, the height function** (read on `beed9ca`; to be checked again after RV31D and RV31E, which may add links and overlays). `type Height = (x, y) => number`; an optional last argument, default `relief`, in `quad`, `prism`, `linkCurve` and `buildFloor`; `height` in `EngineOptions` with the same default. Every use of `relief()`:

| Where | Used for | With gravity |
|---|---|---|
| `stage.ts` `quad()`, hence `prism()` | Base and top of cubes and tiles; `engine3d.ts` calls it every frame | Pass the engine's current height |
| `stage.ts` `linkCurve()` | Links; `explore3d.ts` calls it once, at start | Keep x and y, recompute z when the height changes |
| `stage.ts` `buildFloor()`, twice | Vertices and shading; the engine calls it once, at start | Recompute z, and the opacity groups, which depend on the slope |
| `engine3d.ts` `draw()`, `ctr` | Painting order and `data-sx`, `data-sy` | Current height |
| `explore3d.ts` `camTarget()`, `fz` | Camera on the chosen cube | Target height, not the one in motion |
| `home3d.ts` title over the cube and `fz`; `lib/chi/shapes.ts`, twice; `tests/stage.test.ts` | Home, «Chi sono», tests | Unchanged: they keep the default |

- 2026-12-31, **plan, the change of height.** `engine.setHeight(z)` keeps the old and the new z of each floor vertex and link point and mixes them with the tween of the cubes' heights (`H_MS` = 900 ms, inside the 1 s of RV31F-3); cube corners use the same mix, so nothing floats. Until it is called, the engine takes today's path: same arrays, same elements, same bytes (F4c-47).
- 2026-12-31, **plan, fine floor at rest, coarse in flight.** Today's floor (277 vertices) stays and is drawn while `flying`. A second floor, built the first time gravity is switched on, replaces it at rest: 3 pieces per cell, lines and shading, 2359 vertices and 2225 shaded pieces. `buildFloor` needs an option for the shading step, now fixed at 2 × 2 cells. Straight pieces stray from the floor by up to 18.7 world units with 1 piece per cell, 3.6 with 2, 2.7 with 3 (at depth 75): the coarse floor will visibly jump at the end of a flight. If it does, try 2 pieces per cell in flight (787 vertices with today's shading) and measure RV31F-5.
- 2026-12-31, **plan, the cube's foot.** A cube rests on its four corners, and the floor halfway along a side is up to 18.7 units lower (depth 75): the cube would look lifted. With gravity on, the lower edge of each side needs a middle point on the floor.
- 2026-12-31, open for part 2: the mass of a cube on which the chosen measure says nothing (`tall()` returns null). Proposal: no mass, like a cube switched off, rather than an invented 0.4. To be confirmed by the author.
- 2026-12-31, **author's decision** on the point left open above, verbatim: «nessuna massa, come un cubo spento». A cube on which the chosen measure says nothing has no mass: no dent, no pull. `massOf(null)` returns 0, tested in `tests/gravity.test.ts`.
- 2026-12-31, part 2: `main` merged (RV31A, B, D, E). Since RV31D-D3 the measure goes from the lowest value (0) to the highest (1), no longer from 0.15: the masses spread wider than those of part 1. Measured again: 16 of 16 separate by the rule of the notes, 14 of 16 as seen (it was 16), 0 cubes with no pull, edge 1.7 % before the fade. ε and reach stay: a reach of 3 gives 15 of 16 as seen but leaves 7 cubes with no arrow.
- 2026-12-31, **depth: 60**, from screenshots at 30, 45, 60 and 75, 390 and 1280 px. At 30 and 45 the floor still looks flat; at 75 the bottom of a dent shows under the heavy cubes. In the 3 themes checked at 60. The relief fades to zero with gravity on.
- 2026-12-31, choices of part 2, to be confirmed in the author's review: gravity bends the floor under whatever the map is showing and takes nothing from the other panes; «Vista d'insieme» leaves it on; the slider goes from × 0.2 to × 2, on all the cubes or on one; with the pane open, a cube pressed on the map becomes the slider's; moving the slider or a box with gravity off switches it on.
- 2026-12-31, **arrows.** Their length follows the square root of the pull, as the page says, up to 1.7 cells. Drawn under the cubes, about half were hidden: they are drawn over them. Each keeps to its own side, or two cubes that pull each other would share one arrow with two heads.
- 2026-12-31, **the floor in flight.** Lines in 2 pieces per cell, shading in the usual 2 × 2 blocks. Interleaved with `main`, same machine, CPU × 6, median of 5, flight to a cube, all the work of a frame and frame rate:

| Version | Work, ms a frame | Frames per second |
|---|---|---|
| `main` | 19.7 | 49.6 |
| this branch, gravity off | 20.4 | 47.8 |
| gravity on, shading as fine as the lines | 26.2 | 39.1 |
| gravity on, shading in single cells | 24.2 | 43.5 |
| **gravity on, shading in 2 × 2 blocks** | **21.5** | **46.1** |

  With gravity off the code adds no drawing; the difference from `main` (0.7 ms here, 1.1 in a run of 7) is not explained and may be noise.
- 2026-12-31, **found by RV31F-3**: the fine floor waited for the end of the camera's tween (1.2 s) even with the camera still. It now waits only for what really moves, and the floor has its own 700 ms.
- 2026-12-31, **F4c-47, byte for byte.** The SVG of each scene compared with `main`, at every step of the same actions under a fake clock, at 390 and 1280 px. Home, in motion: identical in every run. Leggi and «Chi sono», identical with motion off (Leggi: rotation and zoom; «Chi sono»: two changes of lens); with motion on they cannot be compared, `main` differs from itself. Esplora with gravity off, in motion, without the empty group of the arrows: identical in most runs, and where it differs `main` differs from itself in the same way (which frame the first click falls on).
- 2026-12-31: the Italian copy of the pane and the lines added to «Come è calcolato» are a proposal, to be approved by the author. No source is cited: the page names Newton only.
- 2026-12-31: the author approves the Italian copy of the pane and the lines added to «Come è calcolato» («Approvo»), shown in full in the session's chat with the screenshots.
- 2026-12-31: CI 52955213441 (732f3e8) green at the first attempt: 169 unit tests, 452 visual tests (2 skipped), 20 frame-rate tests. No visual reference changed. The flight of Esplora with gravity off: 58.0 fps.
- 2026-12-31: full visual suite in the local container on 732f3e8: 424 passed, 28 failed, 2 skipped. The 28 are all image comparisons (colophon, home, essays, 404, «Chi sono»), whose references come from the CI runner, where they pass.
