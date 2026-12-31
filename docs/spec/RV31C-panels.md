# Phase spec: RV31C · panels that move, close and maximize

Status: DONE, PR #84 (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «Tutti i pannelli di tutte le sezioni del sito devono potersi spostare, chiudere e massimizzare per facilitare la lettura.»

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
Every reading panel of the site can be moved, closed and maximized, with the same three controls everywhere.

## Scope
In: a shared module `src/scripts/panelWindow.ts` and its styles; the panels of Esplora, Leggi, Colophon and «Chi sono» (entry card, story).
Out (explicitly): blocks that are part of the page's flow (the home's card, the contacts card, the tables); the view pad and Esplora's levers, which are controls with nothing to read: they already move and close.

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31C-D1 | One bar for all: a handle, «maximize», «close» | The reader learns it once |
| RV31C-D2 | A tap on the handle moves the panel to the next corner | Dragging needs an alternative with a single press (WCAG 2.2, 2.5.7); the levers' handle already works like this |
| RV31C-D3 | Maximized = the window under the site's header, text in a readable column; Escape goes back before it closes | It is for reading: a line as wide as the screen is not |
| RV31C-D4 | The place is remembered in this browser, the maximized state is not | A page that opens covered by a panel would hide the scene |
| RV31C-D5 | In Esplora the panel starts docked; moving it lets it float and the map takes the room back; «Aggancia» docks it | The docked column is the author's choice of 2026-12-28 |
| RV31C-D6 | **Decided by the author, 2026-12-31 («Lascia così»).** The header and lens texts of «Chi sono» keep the arrow that minimizes them (CHI7-11), without the three controls | They belong to the page, they are not panels |

## Implementation notes (read on `main` 6b3d998)
| Panel | Today | Missing |
|---|---|---|
| Esplora, side panel (`.x3d-panels`) | closes (×, Esc, click on the scene), «wide» toggle; docked column, sheet below 980 px | move, maximize |
| Esplora, levers (`.x3d-levers`) | moves (drag, tap on the handle, arrows), folds to a circle | nothing (a control) |
| Leggi, card (`.l3d-card`) | moves (`movable.ts`, whole card), closes | visible handle, single-press move, maximize |
| Colophon, panel (`.c3d-panel`) | closes only by choosing its layer again, its slot or Esc | × button, move, maximize |
| «Chi sono», entry card (`.cx-card`) | moves, closes, width grip | visible handle, single-press move, maximize |
| «Chi sono», story (`#chi-storia`) | modal, closes | move, maximize |
| «Chi sono», header and lens texts | minimize (CHI7-11) | nothing: not panels (RV31C-D6) |

- `movable.ts` already has drag, Alt+arrows, clamping and memory; the levers' «next corner» lives in `explore3d.ts` (`nextCorner`) and should move to the shared module.
- `position: fixed` for the maximized state works only if no ancestor has a transform or a filter: true today for the five panels, but check during a lens change (`focusIn` animates the figure, not the card).
- Whoever draws a line to a panel must follow it: `tie()` in `leggi3d.ts` and `chiLenti.ts`, the link in `colophon3d.ts`. With the panel maximized the line is hidden.
- The colophon and Esplora's «curl» read the leaf's size: after a move to or from maximized, `paginate` (colophon) and `box = null` (Esplora) again.
- Tests to keep green: EX-1, EX-3, F4c-29/37/39/49, F4f-3/5, CHI8-6, CHI8-13, F4d-4…15.

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31C-1 | Each panel has the three controls, at least 44 × 44 px, with Italian names, in the 3 themes | `rv31c.spec.ts` RV31C-1 | PASS | CI 52968497252 (031acb5): 5 panels, 360/390/700/840/1280 px, 3 themes at 1280 px; each control on top at its centre |
| RV31C-2 | Each panel moves by drag, with one press and from the keyboard, and never leaves its stage | `rv31c.spec.ts` RV31C-2 | PASS | CI 52968497252: drag, press and arrows at the 5 widths, inside the stage, place kept after a reload. Limits in F2 |
| RV31C-3 | Maximized, a panel covers at least 90 % of the width and of the height under the header, at 390 and 1280 px, and its text is not cut | `rv31c.spec.ts` RV31C-3 | PASS | CI 52968497252: at the 5 widths, 390 and 1280 px included; line at most 46 rem; the page behind cannot be reached |
| RV31C-4 | Escape restores a maximized panel, then closes it; the focus goes back to what opened it | `rv31c.spec.ts` RV31C-4 | PASS | CI 52968497252: 390 and 1280 px, keyboard and × |
| RV31C-5 | No axe violation with each panel open and maximized | `rv31c.spec.ts` RV31C-5 | PASS | CI 52968497252: axe, 390 and 1280 px, 3 themes, open and maximized |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31: RV31C-D6: the author, on the header and lens texts of «Chi sono»: «Lascia così».
- 2026-12-31, RV31C-F1: in Leggi a card moved to the left left no room on its left, the zoom came out as 0 and the brain vanished at the next choice (already on `main`). The brain now takes the largest side the card leaves free, also when a move ends; the colophon's stack does the same.
- 2026-12-31, RV31C-F2: the colophon's panel keeps the stage's height (or, below 47.5rem, its width), so it moves along one axis only: a smaller one would hold less text per page. The story of «Chi sono» on a phone nearly fills the window and moves by about 27 px.
- 2026-12-31, RV31C-F3: the lower corners leave room for the view pad; in Leggi on narrow stages the pad takes the side the card leaves.
- 2026-12-31, RV31C-F4: in «Matrice» (RV31E) the squares had a fixed largest width, so in wide cells they all looked the same while the text says that a larger square is a stronger link. The limit now scales with the strength.
- 2026-12-31, RV31C-F5: CHI7-1 stated that × was the story's only control; it now states that Tab goes round the three.
- 2026-12-31, RV31C-F6: a local frame-rate comparison was first made against the wrong build (a preview left running on the tests' port, which Playwright reuses). Repeated with the served build checked, three alternated rounds showed swings of about 10 fps on both sides and no clear difference; CI decides.
- 2026-12-31, RV31C-F7: work per frame on Esplora at CPU ×6, alternated with `main` on the same machine. Two-finger gesture, median of 7: 3.13 ms here, 3.34 on `main`. Flight to a cube: totals 0.2–0.5 ms higher here, within the spread of the runs; split by kind (median of 16), script 1.45 against 1.49 ms, layout 0.24 against 0.23, style 1.90 against 1.79. No script was added to a flight. On CI the same code gave 46–49 fps on Esplora on a slow runner (run 52951422855, where the gesture sent 40 moves and the test asks for more than 40) and 59–60 fps with 61 moves on the next (run 52954063434, all 18 frame-rate tests green).
- 2026-12-31, RV31C-F8: with RV31E, RV31F and this phase the largest bundle, Esplora's, is 39.01 KB gzip of the 40 KB allowed (`check-dist.mjs`). A limit for the next phase that adds to Esplora: it has less than 1 KB, so it must first take something out or ask the author.
- 2026-12-31, RV31C-F9: RV31B-3 takes 22–27 s of its 30 s on CI, here and on `main` (23–24 s), and runs out of time on a loaded machine. The margin was thin before this phase; the test and its limit were not changed.
- 2026-12-31: CI green on 031acb5 (run 52968497252): 474 browser tests, 18 frame-rate tests. RV31F came in after that run; its pane is tested in the three states and the commit with it is checked by its own run on PR #84.
- 2026-12-31: the author, after the screenshots in the 3 themes: «Approvo i nomi dei comandi e l'aspetto dei pannelli». PR #84 merged (2cf2106), CI green on 1fc45bd: 491 browser tests, 20 frame-rate tests.
