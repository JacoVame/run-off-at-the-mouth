# Phase spec: EX2 · Esplora, parametric measures

Status: IN PROGRESS (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

Source, author, 2026-12-30, verbatim: «È possibile aggiungere altre misure, anche più complesse e parametriche, per la sezione Esplora? Al momento sembra un po' limitata. Adesso che stiamo aggiungendo un BE potresti aggiungere funzionalità e misure per le mappe?»

## Objective (one sentence)
The reader can choose what the map measures, change the assumptions behind it and see at once what holds and what falls.

## Background
- Today, computed at build time (`src/lib/graph/build.ts`): PageRank (cube height), Louvain groups (colour), betweenness (vibrating edge), reading order, Gulpease, minutes. In the browser: shortest path and spreading activation with two sliders (persistence, steps).
- The assumptions in `src/lib/graph/config.ts` (distance per relation type, tag distance) are fixed.
- With 12 essays and 3 concepts the graph is tiny. Any measure takes little computing, but small changes in the assumptions may reorder the ranking: showing that is part of this phase, not a footnote.

## Does it need the backend?
No, for the graph: the data is already in the page and is computed in the browser, on GitHub Pages too. The backend adds **new data**, not computing power. So two parts:

### EX2a · In the browser (does not depend on F3)
| # | Feature | Parameter |
|---|---|---|
| M1 | Height and colour of the cubes chosen by the reader: PageRank, bridge, closeness, number of links, Gulpease, minutes; colour by group, level or date | Measure |
| M2 | «Le mie ipotesi»: weight of each relation type and of shared tags, tags on/off; everything is recomputed | 6 weights |
| M3 | «Visto da qui»: PageRank starting from a chosen essay | Start, probability of going back to it |
| M4 | Groups, coarser or finer (Louvain) | Resolution |
| M5 | «Togli un articolo»: what breaks apart, which paths get longer | Essay |
| M6 | «Quanto è solido?»: how often each essay keeps its place in the ranking when the weights vary at random | Variation, fixed seed |
| M7 | «Nel tempo»: the map as it was on a date | Date |
| M8 | Closeness of the texts by vocabulary (TF-IDF, cosine), against the links written by hand: similar texts with no link, linked texts with different words | Threshold |

### EX2b · With the backend (after F3a and F3b)
| # | Feature | Condition |
|---|---|---|
| B1 | Height = page views of the last N days (at most 90: Analytics Engine keeps 3 months) | F3-D8 shows views only to the author in `/admin`: making them public needs a new decision |
| B2 | Height = reactions, by type | F3b, with its threshold of 5 |
| B3 | Paths really walked between essays, against the links written by hand | The beacon sends only the page path (F3a-7): it would need the previous page too. Privacy decision and change to F3 |

## Scope
In: `src/lib/graph/`, `src/scripts/explore3d.ts`, `src/pages/esplora/index.astro`, tests.
Out (explicitly): relations or concepts written by an algorithm (M8 only suggests, the author decides); accounts or saved maps; EX2b code before F3 is on `main`.

## Author decisions needed
| # | Question | Agent's recommendation |
|---|---|---|
| EX2-D1 | Which of M1–M8 come first | M1, M2, M3, M5, M6; then M4, M7, M8 |
| EX2-D2 | B1, public page views | Not now: with few visits they say little, and they reward what is already read |
| EX2-D3 | B3, previous page in the beacon | No: it weakens «only the path, nothing else» |
| EX2-D4 | Where the controls go | In the existing «Prova» panel, one experiment open at a time |

## Acceptance criteria for EX2a (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| EX2-1 | With the default parameters the browser gives the same values as the build | Unit test, difference < 1e-6; same groups | PASS | `lab.ts` is the code of both. `tests/lab.test.ts`: PageRank and betweenness within 1e-6 of graphology on 40 random graphs; `lab.spec.ts` EX2-1 on the built page |
| EX2-2 | Each measure is checked on small graphs with a result known by hand | `node --test` | PASS | `tests/lab.test.ts`, 11 tests: chain, two triangles, square, shared places, seeds; map at a date (M7); TF-IDF and cosine (M8) |
| EX2-3 | A parameter change redraws within 100 ms at CPU ×6 with 15 nodes; time also reported with 300 synthetic nodes | Playwright | PASS | CPU x6, median of 5, input to drawn frame: `lab-fps.spec.ts`, 11 nodes 61 ms (weights), 59 ms (solidity table); 150 synthetic nodes 514 and 328 ms. 300 nodes, computing time alone, no slowdown: 66 ms for all measures, 61 ms for 200 rankings. M4 42 ms, M7 54 ms, M8 33 ms with 11 nodes |
| EX2-4 | «Ripristina» returns to the build's map; the parameters are in the URL, so a view can be shared | Playwright | PASS | `lab.spec.ts` EX2-4: eight changes, each reopened from its address and undone |
| EX2-5 | Esplora stays within 40 KB gzip of JS (F4c-D6) | Build output | PASS | `check-dist.mjs`: largest page 30.25 KB |
| EX2-6 | Everything works from the keyboard, and each result is also given as text or table | Playwright + axe, 3 themes | PASS | `lab.spec.ts` EX2-6: keyboard only; axe with every experiment open, 3 themes, 1280 and 390 px |
| EX2-7 | Each measure explains in Italian what it says and what it does not; texts approved by the author | Author's words | PASS | Author, 2026-12-30: «Approvo» (six lines on the heights, four explanations, the «Prova» button). Texts of M4, M7, M8 and the line in «Metodo»: author, 2026-12-30, «Si approvo i testi» |
| EX2-8 | F4c, F4e and EX criteria on Esplora still hold | CI `visual` | PASS | CI job 163480649790 on dea57bc: 395 visual and 16 fps tests; EX2-3 there 49 and 50 ms. PR #75, first part. Second part, PR #77: job 163555987234 on 72e13e9, 398 visual and 16 fps tests; EX2-3 there at most 56 ms |

EX2b gets its own criteria when F3b is done.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: spec opened. MIS should come before M1: Gulpease and minutes would be shown as heights, so they must be right first.
- 2026-12-30: approved, author verbatim: «Approvo le tre spec con le scelte consigliate, parti da CHI8». Decisions as recommended: D1: M1, M2, M3, M5, M6 first, then M4, M7, M8; D2 not now; D3 no; D4 in the «Prova» panel.
- 2026-12-30: first part built (M1, M2, M3, M5, M6). The evidence above covers these five; M4, M7 and M8 are still to do.
- 2026-12-30: the «Prova» panel of D4 was hidden whenever the 3D scene ran, and its controls answered to no code. It is now a pane of the scene, with a «Prova» button in the toolbar (new: otherwise the pane is four page turns away). One experiment open at a time; `EX-2` in `esplora.spec.ts` now expects two buttons, still none for rotation or zoom.
- 2026-12-30: the build now runs the same code as the browser. The groups found have a higher modularity than before (0.292 against 0.284): one essay, «Il vuoto ha un brutto carattere», changes group and colour. PageRank moves by at most 0.00002.
- 2026-12-30: today only `analogo` (6 links) and `cita` (2) are written; 15 links of 23 come from shared tags. The sliders of the unused types are disabled and say so.
- 2026-12-30: with distances varying up to x1.5, 4 essays of 11 keep their place at least 8 times in 10; the first does 94% of the times.
- 2026-12-30: the floor has 169 cells (13 x 13): above that `snapToLattice` throws and the scene does not start. EX2-3's 300 nodes are therefore timed without the scene.
- 2026-12-30: visual references redone on CI (eee56ec). In Esplora only the toolbar and one cube differ, in the 3 themes at 1280 and 390 px; in Leggi a few pixels of the header.
- 2026-12-30: CI red on 17cb7d5. EX2-3 measured 95 and 112 ms while other tests ran on the same two workers: moved to the `fps` project, one test at a time (rule of CHI4-11), threshold unchanged, and made lighter (81 to 59 ms locally). LEGGI4-7 with 300 articles measured 42.6 fps against 45: the same site code gave 57.0 on f8f9606, and 46.6 to 55.0 on five other runs of that day, `main` included. It follows the speed of the runner; nothing in this phase touches `/leggi/`.
- 2026-12-30: first part approved and merged (PR #75). M4, M7 and M8 follow on `claude/ex2-gruppi-tempo-parole`.
- 2026-12-30: second part built (M4, M7, M8). M4: on today's map from 0.5 to 1.5 the groups are 3 or 4, at 3 they are 9; six colours, so from the seventh group a colour comes back and the text list tells them apart. M7: only a cube already published is shown; its links are today's, among the essays that were there (no history of the links is kept). M8: whole word forms, no lemmas; the closest pair is «P = NP» and «Riemann e le macchine» (0.13), also linked by hand; the scale is low because the essays are few and on different matters. Threshold 0.07 is a choice, not a law: at that value five pairs without a written link are similar.
- 2026-12-30: second part approved and merged (PR #77, `7ac072c`): EX2a is complete. EX2b waits for F3.
