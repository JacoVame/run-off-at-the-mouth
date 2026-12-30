# Phase spec: CHI8 · Orbite, legible and clickable, with two suns

Status: DONE (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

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
| CHI8-1 | After any lens change the SVG `viewBox` equals the stage size, for the three lenses, with motion on and off | Playwright: 6 ordered lens pairs × 2 motion settings | PASS | `tests/visual/chi8.spec.ts` CHI8-1, 2 of 2, local 2026-12-30; without the fix it fails: 17.4 px off (Orbite, motion on) |
| CHI8-2 | A click on the centre of every planet and of both suns not covered by page texts opens its own card, starting from each lens, at 1280×800, 1440×900, 1920×1080 | Playwright, 100% right entry | PASS | CHI8-2, 9 of 9 (3 lenses × 3 sizes): 25 of 25 marks open their own card each time; none is covered by a text. Before: 1 of 29 coming from another lens |
| CHI8-3 | In the opening view no two planets are closer than 24 px (centres), and none lies under page texts or buttons | Playwright, same sizes plus 820×700 | PASS | CHI8-3 at 6 sizes (also 1366×768, 1024×768): no mark covered, every pair ≥ 24 px |
| CHI8-4 | Labels are entirely inside the stage and cover no wheel, button or card | Playwright: every entry, four sizes | PASS | CHI8-4 at 4 sizes, with no card and with a card open |
| CHI8-5 | The tether starts 15 ± 1 px from the ring's centre and ends on the card's edge: at rest, in flight, after a lens change, a resize and a card drag | Playwright | PASS | CHI8-5: in flight ×6, at rest, after a resize, while dragged, by keyboard, after a reload |
| CHI8-6 | The card can be dragged and moved from the keyboard, stays inside the stage, remembers its place | Playwright, as F4e-6/7 | PASS | CHI8-6: drag, stop at the edge, Alt+arrows, place kept after a reload |
| CHI8-7 | Two suns, reachable by pointer and keyboard, with approved text only | Playwright; author's review | PASS | CHI8-7 in `chi8.spec.ts`; author 2026-12-30: «Approvo frasi e titoli» |
| CHI8-8 | Time stays honest: position along the orbit and trail length are unchanged by P3 and P4 | `chi.test.ts` on `sistema()` | PASS | `tests/chi.test.ts` CHI8-8 (`npm test`: 125 pass, 0 fail) |
| CHI8-9 | CHI3D, CHI4 and CHI7 criteria hold, ≥ 45 fps per lens | CI `visual` + `fps` | PASS | CI on b82f093: 383 + 15 passed; Orbite 57.5, Strati 56.5, Cammino 52.6 fps (https://github.com/JacoVame/run-off-at-the-mouth/actions/runs, job 163428452533) |
| CHI8-10 | The author approves the result in the 3 themes | Author's words | PASS | Author 2026-12-30: «Approvo la vista, unisci la #73 quando la CI è verde» |
| CHI8-11 | The planets move along their orbits, the farther the slower (Kepler's third law); durations and order never change; they stop for a hovered or chosen mark, with motion off, in a hidden tab | Unit test; Playwright | PASS | CHI8-11 in `tests/chi.test.ts` and `chi8.spec.ts` |
| CHI8-12 | The two suns differ in size and colour | Playwright | PASS | CHI8-12 in `chi8.spec.ts` |
| CHI8-13 | Every card shows its whole text without scroll, inside the stage, at 6 window sizes; the reader can move it and change its width, which is remembered | Playwright | PASS | CHI8-13 in `chi8.spec.ts` |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: spec opened with the measurements above. The existing CHI7-8 tests open the page directly on Orbite, so none of them crosses a lens change: that is why CI stayed green.
- 2026-12-30: approved, author verbatim: «Approvo le tre spec con le scelte consigliate, parti da CHI8». Decisions as recommended: D2 (a), D3 only the sun, D4 yes. D1: no year given, so the VIC-20 sun shows «a dodici anni» with no year until the author gives one. D5: the agent proposes the wording, the author approves it (CHI8-7, CHI8-10).
- 2026-12-30: P1. `measure()` read the transformed box of the SVG during the lens entrance (rotate and scale). It now reads the laid-out size.
- 2026-12-30: P3, P4. Shape, orientation and beginning of the seven orbits, and where the system stands, were searched by computer (simulated annealing on the page's measured text boxes, at six sizes and at today's date, +2.5 and +6.5 months, because the build date moves the planets of open entries). Closest pair of planets, measured on the page: 50.9 px at 1280×800, 48.7 at 1366×768, 57.9 at 1440×900, 70.6 at 1920×1080, 33.6 at 1024×768, 30.2 at 820×700 (suns included: 25.1 at least, the two suns at 820×700); before, 5.0 px. The shapes are decorative; what carries meaning (order of the orbits, place and length along them) is not touched by the search.
- 2026-12-30: P4 moves a planet at most five lanes, enough for two entries that end together on one orbit, not for four. The real entries are guarded by CHI8-3: a new entry may need a new search.
- 2026-12-30: smaller tilts (P3) lower the CHI7-8 unit threshold: planes at least 5° apart, it was about 8°. The author's words of 2026-12-28 («non sullo stesso piano e diverse tra loro») still hold.
- 2026-12-30: CHI3D-1 and CHI7-8 tests updated for D3 and D4: Orbite draws 23 entries and two suns, not 29 roles.
- 2026-12-30: test finding: Playwright's `locator.click()` on an element that moves retries and scrolls the page (420 px), so points measured before are wrong. `chi8.spec.ts` presses by coordinates.
- 2026-12-30: test finding: CHI7-11 failed once on CI (PR #70): it read the scene's place before the next frame redrew it. It now polls, same threshold.
- 2026-12-30: D5, agent's proposal, on the page for the author's review: «Qui i soli sono due, il VIC-20 e il 1995, e a girarci intorno sono le ere» and «la più antica vicino ai due soli». Card titles, also proposed: «La programmazione, col VIC-20» («a dodici anni») and «Il diploma» («1995»).
- 2026-12-30: author: «Approvo frasi e titoli, per la vista ancora una modifica: le varie Orbite sono ancora su piani troppo vicini tra loro, aumenta il tilt tra loro rispetto i due soli. I numeri dagli eventi, confondono perché non hanno un riferimento visibile immediato,toglili.» This replaces P3's smaller inclinations.
- 2026-12-30: tilts from the plane of the suns 18–37° (they were 0–5.8°), between neighbouring orbits 24–56° (about 6°), between any two at least 15.9°. The search was repeated with three more constraints: no orbit seen nearly on edge, none cut by the lower edge, crossings instead of stretches side by side. Orbits now cross on screen: that is what different planes look like. Closest pair of marks, measured on the page: 36.0 px at 1280×800, 34.4 at 1366×768, 41.0 at 1440×900, 49.9 at 1920×1080, 30.1 at 1024×768, 27.1 at 820×700. These replace the distances above. The unit threshold on the planes goes from 5° to 15°.
- 2026-12-30: orbit numbers removed. An orbit is still chosen by its line or with Up and Down, and its label says the era's title. The CHI7-8 test checks that no number is left.
- 2026-12-30: author: «Molto meglio, ma ancora delle richieste? Quanto è complicato far muovere gli eventi lungo le proprie Orbite? Ovviamente velocità diverse in funzione della distanza dai 2 soli. I 2 soli devono essere diversi in dimensione e colore. I pannelli si possono muovere/ridimensionare? I testi, seppur brevi, a volte appaiono tagliati e troppo stretti e senza scroll (voluto, non deve esserci) sono difficili da leggere.» Added as CHI8-11, CHI8-12 and CHI8-13.
- 2026-12-30: movement. Each orbit turns as one (trails, notches and planets), so the reading of time is untouched. The innermost turns in 60 s, the outermost in about 8 minutes (period² ∝ axis³). It starts 2 s after the view is shown and redraws 20 times a second at most, less on a slow machine: main thread 26% busy instead of 42% at 30 a second; at CPU ×6 the page keeps 47 fps instead of 14. The distances of CHI8-3 hold for the opening view: while they move, planets of different orbits can pass close to each other or behind a text. A click through a text reaches the planet, and clicks now work during a camera flight too.
- 2026-12-30: suns. VIC-20 radius 19, amber; 1995 radius 11, blue. The larger is nearer to the middle of the pair, as in a real double star.
- 2026-12-30: card. Before, its height was capped and it scrolled: at 1280×800 all 25 cards were cut, at 820×700 the text had 25 px. Now the height is the text's and the width is chosen from 480 px up, so that controls and suns stay free. Grip in the corner, arrow keys, double click for the automatic width. At 820×700 the longest entry (claude-academy) takes the whole width and covers part of the wheel until it is closed.
- 2026-12-30: a first version made the lens change to Orbite slower (Cammino 44–45 fps against 51 before): the orbits started during the entrance. With the 2 s wait: Orbite 56.1, Cammino 54.1; Strati 51.5–55.5.
- 2026-12-30: PR #73 merged into `main` (7b3a3fa) with CI green. All 13 criteria PASS. The site stays offline.
