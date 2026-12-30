# Phase spec: EX2 · Esplora, parametric measures

Status: NOT STARTED (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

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
| EX2-1 | With the default parameters the browser gives the same values as the build | Unit test, difference < 1e-6; same groups | NOT-VERIFIED | |
| EX2-2 | Each measure is checked on small graphs with a result known by hand | `node --test` | NOT-VERIFIED | |
| EX2-3 | A parameter change redraws within 100 ms at CPU ×6 with 15 nodes; time also reported with 300 synthetic nodes | Playwright | NOT-VERIFIED | |
| EX2-4 | «Ripristina» returns to the build's map; the parameters are in the URL, so a view can be shared | Playwright | NOT-VERIFIED | |
| EX2-5 | Esplora stays within 40 KB gzip of JS (F4c-D6) | Build output | NOT-VERIFIED | |
| EX2-6 | Everything works from the keyboard, and each result is also given as text or table | Playwright + axe, 3 themes | NOT-VERIFIED | |
| EX2-7 | Each measure explains in Italian what it says and what it does not; texts approved by the author | Author's words | NOT-VERIFIED | |
| EX2-8 | F4c, F4e and EX criteria on Esplora still hold | CI `visual` | NOT-VERIFIED | |

EX2b gets its own criteria when F3b is done.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: spec opened. MIS should come before M1: Gulpease and minutes would be shown as heights, so they must be right first.
- 2026-12-30: approved, author verbatim: «Approvo le tre spec con le scelte consigliate, parti da CHI8». Decisions as recommended: D1: M1, M2, M3, M5, M6 first, then M4, M7, M8; D2 not now; D3 no; D4 in the «Prova» panel.
