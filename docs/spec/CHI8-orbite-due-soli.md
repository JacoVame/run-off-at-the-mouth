# Phase spec: CHI8 · Orbite, legible and clickable, with two suns

Status: IN PROGRESS (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

Source, author, 2026-12-30, verbatim: «la vista Orbite in "Chi sono" non va bene. Le Orbite sono molto vicine tra loro e si confondono, il click è complicato e spesso non si riesce, ci sono più eventi per orbita a volte non distinguibi, i pannelli dei testi non si spostano, i tooltip a volte sono fuori schermo, i segmenti curvi che uniscono eventi e pannelli a volte sono sfalsati all'inizio. I "soli" devono essere 2, il primo è la programmazione col vic20, il secondo è il 1995.»

## Objective (one sentence)
In the Orbite lens every entry can be told apart, reached and opened, its card can be moved, labels and tethers stay where they belong, and the system turns around two suns: programming on the VIC-20, and 1995.

## Diagnosis (measured 2026-12-30 on the build of eb9dca4 + F1f draft, headless Chromium)
| Complaint | Finding |
|---|---|
| Clicks fail | **Bug.** `choose()` calls `focusIn()` (entrance: rotate −6°, scale 0.96) and then `intro(false)` → `fitNow()` → `measure()`, which reads `getBoundingClientRect()` while the figure is transformed. At 1440×900 the stage is 1440×823, but the measure gives 1457.4×930.3. The SVG `viewBox` keeps that size, so the scene is drawn at 88% and shifted, while the pointer is read in stage pixels. Clicking the centre of each of the 29 planets opens the right entry for **1 of 29** after a lens change (6 open another one, 19 nothing, 3 lie under page texts), against **27 of 29** when the page opens on Orbite (the other 2 lie under page texts). The default lens is Strati, so a new reader always arrives by a lens change |
| Tethers start off | **Same bug.** The tether is drawn in a separate, unscaled SVG: it starts 49 px from the ring's centre instead of 15 after a lens change, permanently. Opened directly: 15 px always, also in flight |
| Tooltips off screen | Reproduced at 820×700: with no room at the sides, the «top» placement clamps left after right, so long titles start at x = −136 and −14. At 1440×900 a label also lies under the lens wheel |
| Entries not distinguishable | Lanes are 9 scene units apart. At 1440×900 the planets have radius 7.4 px and the closest centres are 5.0 px apart (two roles of Key To Business); 13 of 29 planets are closer than 20 px to another one. The 29 marks are roles, not entries |
| Orbits too close | Seven ellipses with radii 62–376, inclinations up to 26°, up to several lanes each: their projections cross |
| Cards do not move | `.cx-card` is fixed top right. `src/scripts/movable.ts` (F4e-6/7) already gives dragging, keyboard moves and a remembered position to other panels |

Strati and Cammino share the same measuring code, so the bug may touch them too: CHI8-1 checks all three.

## Scope
In: `src/scripts/chiLenti.ts`, `src/lib/chi/shapes.ts` (`sistema`), `src/components/ChiLenti.astro`, tests, visual references.
Out (explicitly): the CV data in `voci.yaml` (author's); the geometry of Strati and Cammino; new site copy not approved by the author.

## Proposed design (to confirm)
- **P1 · Bug first**, in its own commit: measure the untransformed stage (`clientWidth`/`clientHeight`).
- **P2 · One planet per entry.** Roles of the same entry become notches on its trail; the card already lists them. Fewer marks, nothing lost.
- **P3 · Room.** Smaller inclinations and evenly spaced orbits, with a minimum distance between neighbouring orbits; choosing an orbit (its number, or one of its planets) opens it: its lanes widen and the others recede.
- **P4 · Close planets.** Where two planets of an orbit would touch, they are pushed apart across the lanes, never along the orbit: position along the orbit is time and stays exact.
- **P5 · Labels and cards.** Labels always clamped inside the stage and clear of the wheel and buttons; the card moves with `movable`, and the tether follows it.
- **P6 · Two suns.** Both at the centre, as a double star, and all eras orbit the pair. Each sun is a mark like the others: hover, click, keyboard, card. Their card text comes only from sentences already approved in `APERTURA` (`src/data/chi/testi.ts`).

## Author decisions needed
| # | Question | Agent's recommendation |
|---|---|---|
| CHI8-D1 | The year of the VIC-20. The approved text says «a dodici anni», no year is in the data | No default: the author gives it, or the sun shows «a dodici anni» without a year |
| CHI8-D2 | How the eras turn around the two suns: (a) all around the pair; (b) the first eras around the VIC-20, the others around 1995 | (a): the seven eras all start from 1995 on, so in (b) the VIC-20 sun would have no planets |
| CHI8-D3 | Does the diploma (1995) become the second sun only, or stay a planet of «Radici» too? | Only the sun: the same fact twice confuses |
| CHI8-D4 | P2, one planet per entry | Yes |
| CHI8-D5 | The line of the lens says «la più antica vicino al Sole»: new wording for two suns | The author writes it or approves a proposal |

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI8-1 | After any lens change the SVG `viewBox` equals the stage size, for the three lenses, with motion on and off | Playwright: 6 ordered lens pairs × 2 motion settings | NOT-VERIFIED | |
| CHI8-2 | A click on the centre of every planet and of both suns not covered by page texts opens its own card, starting from each lens, at 1280×800, 1440×900, 1920×1080 | Playwright, 100% right entry | NOT-VERIFIED | |
| CHI8-3 | In the opening view no two planets are closer than 24 px (centres), and none lies under page texts or buttons | Playwright, same sizes plus 820×700 | NOT-VERIFIED | |
| CHI8-4 | Labels are entirely inside the stage and cover no wheel, button or card | Playwright: every entry, four sizes | NOT-VERIFIED | |
| CHI8-5 | The tether starts 15 ± 1 px from the ring's centre and ends on the card's edge: at rest, in flight, after a lens change, a resize and a card drag | Playwright | NOT-VERIFIED | |
| CHI8-6 | The card can be dragged and moved from the keyboard, stays inside the stage, remembers its place | Playwright, as F4e-6/7 | NOT-VERIFIED | |
| CHI8-7 | Two suns, reachable by pointer and keyboard, with approved text only | Playwright; author's review | NOT-VERIFIED | |
| CHI8-8 | Time stays honest: position along the orbit and trail length are unchanged by P3 and P4 | `chi.test.ts` on `sistema()` | NOT-VERIFIED | |
| CHI8-9 | CHI3D, CHI4 and CHI7 criteria hold, ≥ 45 fps per lens | CI `visual` + `fps` | NOT-VERIFIED | |
| CHI8-10 | The author approves the result in the 3 themes | Author's words | NOT-VERIFIED | |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: spec opened with the measurements above. The existing CHI7-8 tests open the page directly on Orbite, so none of them crosses a lens change: that is why CI stayed green.
- 2026-12-30: approved, author verbatim: «Approvo le tre spec con le scelte consigliate, parti da CHI8». Decisions as recommended: D2 (a), D3 only the sun, D4 yes. D1: no year given, so the VIC-20 sun shows «a dodici anni» with no year until the author gives one. D5: the agent proposes the wording, the author approves it (CHI8-7, CHI8-10).
