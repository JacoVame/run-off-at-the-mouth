# Phase spec: RV31B · the 3D scenes on small screens, and the colophon

Status: NOT STARTED (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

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
| RV31B-1 | At 360 × 740, 390 × 844, 700 × 840 and 840 × 700 px both pages open in 3D, with no horizontal overflow and no page error | `rv31.spec.ts` RV31B-1 | NOT-VERIFIED | |
| RV31B-2 | On a phone a layer of the colophon opens, its pages turn, and closing brings the stack back | `rv31.spec.ts` RV31B-2 | NOT-VERIFIED | |
| RV31B-3 | On a phone each lens of «Chi sono» shows its form inside the stage, an entry opens its card whole, and the page can be scrolled to its end | `rv31.spec.ts` RV31B-3 | NOT-VERIFIED | |
| RV31B-4 | «Leggi come testo» is available and remembered at every width | `rv31.spec.ts` RV31B-4 | NOT-VERIFIED | |
| RV31B-5 | Every statement of the colophon matches the code: what is stored in the browser, which algorithms, which checks, which third-party material | Review, statement by statement, in the findings; `check-dist.mjs` for versions and licences | NOT-VERIFIED | |
| RV31B-6 | No axe violation on the two pages at 390 px, 3 themes | `rv31.spec.ts` RV31B-6 | NOT-VERIFIED | |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
