# Phase spec: RV31F · Esplora: gravity

Status: NOT STARTED (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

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
| RV31F-1 | Potential and forces checked by hand on two and three bodies; forces are equal and opposite | `tests/gravity.test.ts` | NOT-VERIFIED | |
| RV31F-2 | With gravity on the floor sinks under every cube that is switched on, in the order of the masses for cubes far from the others, and stays still at the edge | `tests/gravity.test.ts` and `rv31f.spec.ts` | NOT-VERIFIED | |
| RV31F-3 | Switching a cube off, or changing the mass, changes the floor within 1 s and never the cubes' places | `rv31f.spec.ts` | NOT-VERIFIED | |
| RV31F-4 | The dents read as separate: evaluated on the 13 × 13 floor in the 3 themes, with measures in the findings | Screenshots and depth between neighbouring cubes | NOT-VERIFIED | |
| RV31F-5 | A flight keeps at least 45 frames per second at CPU × 6 with gravity on | `rv31-fps.spec.ts` | NOT-VERIFIED | |
| RV31F-6 | Works from the keyboard, with a text equivalent; no axe violation | `rv31f.spec.ts` | NOT-VERIFIED | |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
