# Phase spec: RV31B · the 3D scenes on small screens, and the colophon

Status: DONE (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «Con un foldable Samsung aperto molte scene 3D saltano, tipo "colophon" e "chi sono", renderle visibili anche su smartphone è possibile?»
- «Rivedi il colophon, sembra manchi qualcosa e non sia aggiornato.»

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
Colophon and «Chi sono» open in 3D on a phone and on an open foldable, and the colophon says how the site is built today.

## Scope
In: `colophon3d.ts`, `[colophon].astro`, `src/lib/colophon.ts`, `chiLenti.ts`, `ChiLenti.astro`, `chi/[...index].astro`, tests.
Out (explicitly): «Come è fatto» (still waiting for the author); the text views, which stay one press away.

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31B-D1 | One threshold for every scene: 20em × 26em, the one Home, Esplora and Leggi already use | 47.5rem × 32em left out phones and a foldable's inner screen (about 670–720 px wide) |
| RV31B-D2 | On «Chi sono» below 47.5rem the two texts start minimized (photo and name, wheel and lens name) | Open, they would cover the scene; the arrows bring them back and the choice is remembered |
| RV31B-D3 | There, a vertical swipe scrolls the page and a horizontal one turns the scene; two fingers do the rest | The scene fills the first screen: if it took every swipe the rest of the page could not be reached |
| RV31B-D4 | In the colophon below 47.5rem the panel opens over the lower part of the scene | Side by side there is no room for a readable line |

## Implementation notes (read on `main` 6b3d998)
- **Why the scenes are missing.** The same media query, `(min-width: 47.5rem) and (min-height: 32em)` (760 px), is written four times: `colophon3d.ts` (`MQ`), the inline script of `[colophon].astro`, `chiLenti.ts` (`mq`) and the inline script of `chi/[...index].astro`. The other scenes use `(min-width: 20em) and (min-height: 26em)`. Keep the inline copy and the script's equal, or the page flashes.
- **Colophon.** `geo()` already fits a phone (side about 120 px at 350 px of stage). `panelBox()` returns only `x` and `w`: on narrow stages it needs `y` and `h`, and with it `panelQuad()`, the link's end and `panelSize()`. Below the threshold `geo(open)` should equal `geo(false)`, so the stack does not move under the panel.
- **«Chi sono».** `home()`, `fitNow()` and `labels()` already branch on `WIDE` = 600 px. The overlays do not: `.cx-lenses` is `min(24rem, 33vw)` wide and the header 27rem. The minimized state (`cx-min-testa`, `cx-min-lente`, CHI7-11) is the ready answer; it must be the default only when nothing is stored. `touch-action` on `.cx-stage` is `none`: `pan-y` on narrow screens lets the page scroll.
- **Colophon, statements that no longer match the code:**
  1. «mappa dei legami … calcolati durante la costruzione, non nel tuo browser»: since EX2a the experiments of Esplora are recomputed in the browser.
  2. `graphology`, «grafo dei legami»: since EX2a the measures are the site's own code (`src/lib/graph/lab.ts`). `graphology` and `graphology-layout-forceatlas2` only compute the layout; `graphology-metrics` and `graphology-communities-louvain` are imported by tests only (they could move to `devDependencies`).
  3. «Restano nel tuo browser … il tema, il movimento ridotto, l'audio e la posizione dei cursori in Esplora»: also stored are the volume (`audio-vol`), the view of the colophon (`colophon-view`), the lens, view, minimized texts and card of «Chi sono» (`chi-lente`, `chi-vista`, `chi-min-*`, `chi-scheda`, `chi-scheda-w`) and the place of Leggi's card (`l3d-card`).
- **Colophon, missing:** how the 3D scenes are made (one SVG engine written for the site, `engine3d.ts`, no WebGL and no library); the packages for Markdown, formulas in the text, feed and sitemap (`@astrojs/markdown-remark`, `remark-math`, `rehype-katex`, `@astrojs/rss`, `@astrojs/sitemap`); the frame-rate check and the identical-images check of CI; the 7/8 theme of `/chi/oltre/`, made by `scripts/tema-7-8.py`; the contact form, which today sends nothing (`src/lib/contact/send.ts`).
- **Ask the author, do not write:** a sentence on the use of AI (DOC-D5, 2026-12-08: he wants to write it himself) and any origin of the 7/8 theme beyond what the script says.
- Tests that state the old rule: CHI3D-4/5, CHI4-5, CHI4-8, the colophon ones that open below 47.5rem, F4e-8/10 and the references `chi-*-390` and `colophon-*-390`.

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31B-1 | At 360 × 740, 390 × 844, 700 × 840 and 840 × 700 px both pages open in 3D, with no horizontal overflow and no page error | `rv31.spec.ts` RV31B-1 | PASS | `rv31.spec.ts` RV31B-1; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |
| RV31B-2 | On a phone a layer of the colophon opens, its pages turn, and closing brings the stack back | `rv31.spec.ts` RV31B-2 | PASS | `rv31.spec.ts` RV31B-2, also at 360 and 700 px; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |
| RV31B-3 | On a phone each lens of «Chi sono» shows its form inside the stage, an entry opens its card whole, and the page can be scrolled to its end | `rv31.spec.ts` RV31B-3 | PASS | `rv31.spec.ts` RV31B-3, every entry of the 3 lenses at 360 and 390 px, with real touch events; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |
| RV31B-4 | «Leggi come testo» is available and remembered at every width | `rv31.spec.ts` RV31B-4 | PASS | `rv31.spec.ts` RV31B-4, 320 to 1280 px; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |
| RV31B-5 | Every statement of the colophon matches the code: what is stored in the browser, which algorithms, which checks, which third-party material | Review, statement by statement, in the findings; `check-dist.mjs` for versions and licences | PASS | Review table in the findings; `check-dist.mjs` (17 versions = lockfile); copy approved by the author; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |
| RV31B-6 | No axe violation on the two pages at 390 px, 3 themes | `rv31.spec.ts` RV31B-6 | PASS | `rv31.spec.ts` RV31B-6, closed and open; CI [run 52936666407](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52936666407) on 2b172df |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31, implementation. One threshold, 20em × 26em, in the four places (RV31B-D1). `colophon3d.ts`: `panelBox()` now has a `y`; below 47.5rem the panel is the lower 62% of the stage (at least 20rem), the stack does not move, the link goes down to the panel's top edge. The panel can cover the labels and the slot, so there it has its own × (hidden from 47.5rem up; RV31C owns the panel's controls everywhere). A block taller than a page scrolls inside it instead of being cut. On low windows the stage keeps 21rem and the page scrolls.
- 2026-12-31, addition to D2 for the author's review. At 840 × 700 px the two texts of «Chi sono» did not fit even before this phase: the lens wheel lay over the site header. Measured with both texts open, the smallest window height where they fit is 820 px at 840 wide, 780 at 900–960, 740 at 1024, 720 at 1100, 700 at 1200–1280, 680 at 1440. So the texts start minimized also in low windows (`cx-tight`, one rule in the page's early script), and there opening one minimizes the other. On small phones the block that is not open steps aside; below 44em high or 22em wide the general lens intro is not shown.
- 2026-12-31, «Cammino» left the stage by 29 px on each side at 360 px (found by RV31B-3): on phones it is drawn at 78%.
- 2026-12-31, the longest card (the 17 courses) is 1144 px at 360 px and 1075 px at 390 px, taller than the stage: it is whole and goes on over the page, which scrolls. No scroll inside the card (author 2026-12-30).
- 2026-12-31, test tool: CDP `Input.synthesizeScrollGesture` scrolled no page here, /contatti/ included; RV31B-3 uses dispatched touch events.
- 2026-12-31, review of the colophon, statement by statement (RV31B-5). OK = matches the code; CHANGED = rewritten; NEW = added. New and changed copy waits for the author's approval.

| Statement | Checked against | Outcome |
|---|---|---|
| Versions and licences read at build time | `row()` in `[colophon].astro`; `check-dist.mjs` rule 10 | OK |
| Static site, only files served | `astro.config.mjs`, `deploy.yml` | OK |
| «mappa dei legami» computed at build, not in the browser | `build.ts` (layout), `lab.ts` (measures, also in the browser) | CHANGED: positions at build; measures in both, same code |
| Stack: astro, katex, shiki, fontkitten, sharp | `package-lock.json`, `astro.config.mjs`, `src/lib/og/render.ts` | OK |
| `graphology`: graph of the links | `src/lib/graph/build.ts` imports it and `graphology-layout-forceatlas2` only | CHANGED role; NEW row for the layout |
| Markdown, formulas in the text, feed, sitemap | `astro.config.mjs`, `src/pages/feed.xml.ts` | NEW: 5 rows |
| 3D scenes: SVG, no WebGL, no library | `engine3d.ts`, imported by `home3d`, `explore3d`, `leggi3d`, `chiLenti`; `colophon3d.ts` draws by itself | NEW |
| BodyParts3D credit | `check-dist.mjs` rule 14 | OK |
| Fonts served by the site | `Base.astro`, `@fontsource-variable/*` | OK |
| GitHub Pages, HTTPS, rebuilt on `main` or by hand | `deploy.yml` (schedule suspended) | OK (while `OFFLINE` exists the placeholder is served) |
| Unit tests on the calculations | `package.json` `test` | CHANGED: the map's measures added |
| Contrast at least 4.5:1 in the 3 themes | `check-contrast.mjs` | OK |
| Built site: licence, robots, feed, copy, JS ceiling, search index | `check-dist.mjs` rules 1b, 3, 4, 5, 8, 9 | OK |
| Preview images identical in two builds | `test.yml`, step F4-O3 | NEW |
| At least 45 fps at CPU ×6 in Home, Esplora, Leggi, «Chi sono» (the colophon is not measured) | `fps.spec.ts` (`MIN_FPS`, `RATE`); RV31B-5 test ties the two numbers | NEW |
| Pages in the browser, 3 themes, images and accessibility | `tests/visual`, `playwright.config.ts` | OK |
| No tracking, cookies, statistics, third-party requests | `check-dist.mjs`; F4d-11 test | OK |
| What stays in the browser | every `localStorage` write in `src/`: `theme`, `motion`, `audio-on`, `audio-vol`, `audio-pos`, `colophon-view`, `chi-lente`, `chi-vista`, `chi-min-*`, `chi-scheda-w`, places of panels (`chi-scheda`, `l3d-card`, `x3d-levers`, `x3d-pad:*`) | CHANGED: the list was incomplete |
| «la posizione dei cursori in Esplora» is stored | `x3d-levers` is the place of the panel; the values go to the address (`exploreLab.ts`, `toQuery`) | CHANGED: it was wrong |
| The contact form sends and keeps nothing | `src/lib/contact/send.ts`, `notConnected` | NEW |
| Music: three albums, FMA, CC, OGG, louder tracks lowered | `src/lib/audio.ts`; `check-dist.mjs` rule 7 | OK |
| 7/8 theme generated by a program, no samples | `scripts/tema-7-8.py`, header | NEW |
| Licence of the texts, feed, robots | `src/lib/license.ts`, `public/robots.txt` | OK |

- 2026-12-31, left to the author, not written: a sentence on the use of AI (DOC-D5) and any further origin of the 7/8 theme. Not done, out of the spec's criteria: moving `graphology-metrics` and `graphology-communities-louvain` to `devDependencies`.
- 2026-12-31, local run on the merge with RV31A: `npm test` 145/145, contrast and `check-dist` OK (JS max 30.76 KB of 40), fps project 16/16. Browser tests 379 of 410 pass; the 31 failures are all image comparisons: `chi-*-390` and `colophon-*` changed by this phase, the others (home, saggio, trucco, 404, chi-oltre, colophon3d) on local fonts. For home, 404, both essays and /chi/oltre/ the built HTML and CSS are identical to RV31A's.
- 2026-12-31, the author on the colophon copy, shown in full: «Approvo tutti i testi».
- 2026-12-31, CI green on 2b172df (run 52936666407): 411 browser tests passed, 2 skipped, 16 frame-rate tests passed. References regenerated on CI (9efa9be). The addition to D2 (texts minimized in low windows too) still waits for the author's answer.
- 2026-12-31, the author confirmed the addition to D2 and asked for the merge: «Confermo, unisci la PR #81 a CI verde».
- 2026-12-31: `MIN_FPS` and `RATE` moved from `fps.spec.ts` to `tests/visual/fps-median.ts` (PR #86); the RV31B-5 test reads them there. Tried with 40 in place of 45: it still fails when the colophon and the bar differ.
- 2026-12-31: RV31B-3 is now six tests, one per screen (360, 390 px) and lens, each on its own page, with the same checks and the same 30 s limit (author: «Sì, dividi la RV31B-3 e unisci a CI verde»). As a single test it took 22 to 27 s on CI (RV31C-F9); locally the longest part takes 6 s. Not repeated here: passing from one lens to the next on the same page, which the «Chi sono» tests cover on a wide window.
- 2026-12-31: three more tests close to their 30 s on CI are split, checks and limit unchanged (author: «Sì, dividi anche queste tre e unisci a CI verde»). RV31B-4 (25.5 s): one test per width. F4c-33 (25.9 s): one per page, plus one for the «Opzioni» menu. F4c-1 (27.6 s, growing by about 2 s with each article): three runs of consecutive cubes per theme, plus a test that no two articles share a camera.
- 2026-12-31: how F4c-1 may be split. Taking every third cube failed 2 times out of 33 locally: reached from another cube's camera, cube 10 shows only a sliver, with no room around the clicked point, and the slow sway of the camera moves it from under the click. In consecutive runs each cube is reached from the same camera as before. The last cube was already clicked 1 to 2 px from an edge: the test now takes the visible point farthest from one (4 px and more).
