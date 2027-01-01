# Phase spec: RV31D · Esplora: changes you can see, and paths

Status: DONE, PR #80 (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «In "esplora" le variazioni dei parametri non si notano nella scena: trova un modo per amplificare i movimenti e cambiamenti della scena. Aggiungi delle colorazioni diverse per gli oggetti selezionati.»
- «In "esplora" i cammini minimi di Djkstra non sono evidenziati, sarebbe bello poterli vedere uno per uno, così come per il cammino più lungo. Valuta se farli vedere nella scena come alberi con radice fissa sul cubo di partenza.»

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
Whatever the reader changes in Esplora shows at once in the scene, and the shortest paths can be walked one by one from a fixed start.

## Scope
In: `explore3d.ts`, `exploreLab.ts`, `src/lib/graph/paths.ts` (new), `esplora/index.astro`, tests.
Out (explicitly): the measures themselves (EX2a) and the positions of the cubes on the map.

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31D-D1 | **Decided by the author, 2026-12-31 («Si»).** Moving a lever makes the heights follow the propagation also with no cube chosen | It changes the decision of 2026-12-07 (heights stay PageRank at rest): with that rule most of what the levers do stays invisible, which is what the author reports. «Vista d'insieme» gives PageRank back |
| RV31D-D2 | The propagation is no longer rescaled to its strongest neighbour: height = square root of the share of the source | The rescaling cancelled the effect of «Persistenza»; the root keeps small values visible |
| RV31D-D3 | Every measure is drawn from its lowest to its highest value, and the legend says so | It is what makes a small change visible; the numbers stay in the ranking |
| RV31D-D4 | After a change each cube that moved keeps for a moment the outline of where it was, green if it rose and red if it fell, with ▲ or ▼ | Before and after in the same picture; the sign does not rest on colour alone |
| RV31D-D5 | The tree of the shortest paths stays on the map: the root is fixed and tallest, each cube is as high as it is close to it, and the branches run in the air from top to top | Evaluated against moving the cubes into a tree: their places are the map, and moving them would break the comparison with every other view |
| RV31D-D6 | «Più lungo» means three different things, shown apart: the farthest cube from here, the two farthest of the map, the longest walk that never passes twice | Only the last one is hard (NP-hard): it is computed exactly up to 18 linked cubes, and above that the page says it does not |

## Implementation notes (read on `main` 6b3d998)
- **Why the changes do not show.** (1) `displayActivation()` rescales so that the strongest neighbour is always 0.85: most of the effect of «Persistenza» is divided away. (2) With 6 or more cubes and none chosen, `targets()` keeps the heights on the measure and the levers act only on links and transparency. (3) In `exploreLab.ts`, `tall()` starts at zero for PageRank, so small differences stay small.
- **Why the paths do not show.** They exist only after «Cammino: no» is pressed and two cubes are chosen, and then one at a time; nothing on the page says that from one cube there is a path to every other.
- Dijkstra is in `algo.ts` (`dijkstra`, `pathTo`): run without a destination, `prev` **is** the tree.
- Today's map, for a check by eye: 16 cubes, 38 links (23 from shared tags), one piece. The two farthest cubes are «Chi aspetta chi» and «Riemann e le macchine», distance 8. The longest walk that never passes twice measures 44 (sum of the distances); no walk without repeats touches more than 13 cubes, so none visits all 16.
- The longest simple path: dynamic programming over subsets, 2^n × n values; 18 cubes = 4.7 million, 19 MB as `Float32Array`. With distances as they are, «longest» is by distance; say so on the page.
- Branches in the air: the engine's `front` hook, or `overlay` for the ones behind the cubes. Writing one path per branch each frame costs like the links do; F1f-F8 (one glow filter for all) applies.
- Colours: use tokens that differ in the 3 themes and from the group colours of the tops (`--face1..3`, `--link`, `--hi`, `--struct`); `check-contrast.mjs` must know any new one.
- Tests that state the old rule: F4c-15 (second and third press), F4c-16 and F4c-43/44 (heights at rest), EX2-1 (heights from the build), F4c-24.

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31D-1 | With each lever from its lowest to its highest value, at least 3 cubes change height by 15 px or more on screen at 1280 px, with no cube chosen | `rv31d.spec.ts` RV31D-1 | PASS | CI 52932196005 on 58f1c32; locally at 1280 x 800, px of the third cube: persistence 31.3, steps 15.6 |
| RV31D-2 | After a change of weights, the cubes that moved show the outline and the sign, and only those | `rv31d.spec.ts` RV31D-2 | PASS | CI 52932196005; «cita» from 3 to 8: 4 cubes of 16 marked, the other 12 not |
| RV31D-3 | Chosen cube, start, arrival, cubes on the path and linked neighbours have five different looks in the 3 themes | `rv31d.spec.ts` RV31D-3 | PASS | CI 52932196005, 3 themes; colours also checked for contrast and distance in `check-contrast.mjs` |
| RV31D-4 | From any start, every reachable cube has its path, one at a time with ◀ and ▶; distance and steps equal Dijkstra's | `rv31d.spec.ts` RV31D-4 and `tests/paths.test.ts` | PASS | CI 52932196005; three starts walked in the browser, every start in `tests/paths.test.ts` |
| RV31D-5 | The tree has one branch fewer than its cubes, and each cube's way to the root is its shortest path | `tests/paths.test.ts` | PASS | `npm test`: by hand and on 300 random graphs |
| RV31D-6 | The three «longest» are right on graphs worked out by hand and against brute force on random ones | `tests/paths.test.ts` | PASS | `npm test`: by hand and against brute force on 300 random graphs |
| RV31D-7 | A flight keeps at least 45 frames per second at CPU × 6 with the tree on | `rv31-fps.spec.ts` | PASS | CI 52935381156 (a91073d), two attempts: 56.0 and 49.0 fps with the tree, 54.0 and 53.1 with the outlines; 49.6 and 50.0 on 58f1c32. One slow run failed: RV31D-F7 |
| RV31D-8 | Everything is also given as text and works from the keyboard; no axe violation | `rv31d.spec.ts` RV31D-8 | PASS | CI 52932196005; axe at 390 and 1280 px, 3 themes, no violation |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31: RV31D-D1: the author accepts that, once a lever is moved, the heights follow the propagation also with no cube chosen («Si»). It replaces the decision of 2026-12-07 on this point; record it in the ROADMAP.
- 2026-12-31 (RV31D-F1): the D2 formula with the old scale (160) moved the third cube by only 10 px between 1 and 5 steps (1280 x 800). The formula is unchanged; the scale of the height became 240 (`RISE` in `stage.ts`). A hub next to the source can end above it: its share of the source's activation reaches 1.42 on today's map (persistence 0.9), so the value is not clamped.
- 2026-12-31 (RV31D-F2): the two farthest cubes are not one pair but three, all at distance 8: «Chi aspetta chi» – «Riemann e le macchine», «Legami che non possono esistere» – «Riemann e le macchine», «Legami che non possono esistere» – «Un giro completo». The page lists them all and shows the first. The longest walk measures 44, as noted above; the one found touches 12 cubes.
- 2026-12-31 (RV31D-F3): with «Cammino» on, the start is fixed: the chosen cube is the start, every further press is an arrival, pressing the start again frees it. It replaces «the third press starts a new path» (test F4c-15 rewritten).
- 2026-12-31 (RV31D-F4): a longer note in the levers panel covered a cube of the map at 1280 x 800 (found by F4c-15). At rest the note is absent.
- 2026-12-31 (RV31D-F5): frame cost against the RV31A base, same machine, CPU x6, interleaved. With a `:has()` rule on the cubes a flight cost 41.5 ms a frame against 38.6 (median of 3); with a class in its place 38.0 against 43.9 (median of 7). The container is about twice as slow as the CI runner (the base itself gives 25 to 28 fps here), so RV31D-7 is decided on CI.
- 2026-12-31 (RV31D-F6): the weights «estende», «contraddice» and «applica» have no link on today's map: their sliders are disabled and move nothing.
- 2026-12-31: how to add a pane (RV31E, RV31F): a `.x3d-pane` with `data-title` in `esplora/index.astro`, an `attach…` module that owns it, and, to draw over the cubes, a function pushed into `fronts` in `explore3d.ts`.
- 2026-12-31: the author approves the new Italian copy («approvo i testi, con la frase sulle leve corretta»): in the levers panel, «Con «Cammino» acceso le leve non cambiano le altezze.» The merge is a separate approval, still to be asked.
- 2026-12-31 (RV31D-F7): CI 52933818531 (d0f4f6f) red on 4 frame-rate tests: RV31D-7 with the tree 41.3 fps, the flight to a cube 40.2, the twist 43.5 (its bound is on the moves: 40, wanted more than 40), and the home, which this phase does not touch, 42.6. The runner was slow. CPU work per frame of the flight, measured locally with the two builds interleaved: 3.80 ms here, 3.89 on `main`. The margin over 45 fps is thin on a slow runner, as it is on `main`. Where the work is: 122 `d` attributes and 30 `data-sx`/`data-sy` written per frame. Not writing those two in flight saves 7.5%, but the ring of «Chi sono» and a test of RV28A read them in flight: left as it is, a lead for RV31F, which changes the engine.
- 2026-12-31 (RV31D-F8): CI 52935381156, first attempt: RV28A-1/4/5 (essay reader) turned one page too many. A pause of more than 220 ms between two wheel events of the test makes two gestures of one; reproduced locally with a pause of 260 ms. The reader is right and is not touched by this phase; the test depends on the runner's speed. Second attempt green. To fix in its own work.
- 2027-01-01 (RV31D-F9, on the author's request: «i test falli tu qui»): with the 14th essay the third cube moved by 14.9 px between 1 and 5 steps, under the 15 of RV31D-1. The criterion is unchanged; `RISE` goes from 240 to 260, as in RV31D-F1: 16.2 px now (persistence 52.1). The value depends on the map, so a new essay can bring it under 15 again.
