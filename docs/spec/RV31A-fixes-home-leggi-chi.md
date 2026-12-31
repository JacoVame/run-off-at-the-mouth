# Phase spec: RV31A · fixes on Home, Leggi and «Chi sono»

Status: IN PROGRESS (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «In "home" alla selezione di un cubo deve apparire un tooltip con il titolo perché in modalità smartphone non si avverte il cambio della card corrispondente perché sta in basso (è necessario scrollare per vederlo).»
- «In "leggi", dopo una ricerca qualsiasi, i neuroni spariscono e non è più possibile farli riapparire, se non con un refresh.»
- «In "chi sono" leva il mio nome, lascia solo Jacob Vame. La lente Orbite ha le orbite degli eventi troppo spesse, confondono, rendile molto sottili.»

The rest of the message belongs to RV31B (small screens, colophon), RV31C (panels), RV31D (Esplora: scene and paths), RV31E (Esplora: matrix) and RV31F (Esplora: gravity).

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
The chosen cube says its title where the reader is looking, a search in Leggi can always be undone, and «Chi sono» shows only the pen name and thin orbits.

## Scope
In: `home3d.ts`, `HomeScene.astro`, `leggi3d.ts`, `leggi/index.astro`, `chiLenti.ts`, `ChiLenti.astro`, `src/data/chi/testi.ts`, `scripts/build-preview.mjs` (new), tests.
Out (explicitly): the texts of the essays; the repository's history, where the name stays.

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31A-D1 | The tooltip holds the title and «Leggi →», and opens the article | On a phone the card with its link is below the fold |
| RV31A-D2 | The tooltip is hidden from assistive technologies | The card already announces the change (aria-live): twice would be noise |
| RV31A-D3 | The line «I testi sono firmati Jacob Vame» goes too | Under a heading that reads «Jacob Vame» it repeats it |
| RV31A-D4 | The chosen entry's trail is twice as thick as the others | With every line this thin, the choice must still show |
| RV31A-D5 | Neurons left out by a search fade to 22 %, from 12 % | At 12 % they looked gone |

## Implementation notes (read on `main` 6b3d998)
- **Leggi, root cause (read in the published preview's files; the new test runs with both forms of the address).** `leggi3d.ts` derived a neuron's id from its address: `data-url.replace(/^\/p\/|\/$/g, '')`. The author's preview rewrites `/p/x/` as `../p/x/index.html`, so after the first `l:filter` event no id matched, every neuron got `.off`, and emptying the field could not bring them back: only a reload did. On the site at `/` the defect does not show. Fix: the id travels in its own attribute, `data-post`.
- The preview was built by a script that is not in the repository. `scripts/build-preview.mjs` rebuilds it; checked against the published preview (version `1798664462-1c79`): `c/buco-nero/index.html` and `brain/cervello.txt` are byte-identical, and the others differ where «Chi aspetta chi» is now visible or a stylesheet address is written in a shorter form.
- **Tooltip.** `home3d.ts` places it in the engine's `front` hook, so it follows the flight and the drift.
- **Orbite.** A trail is a filled ribbon (`TRAIL_W`, half its width), a bare orbit a stroke (`.cx-or.ring`). Trails were up to about 5 px wide.
- Replaced by RV31A-4: tests CHI4-10 and CHI7-5.
- **A patch with the whole phase is in the bundle** (`patch/RV31A.patch`): code, tests and this spec.

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31A-1 | Choosing a cube on the home shows its title over it, whole inside the stage, at 390, 700 and 1280 px; choosing nothing hides it | `rv31.spec.ts` RV31A-1 | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: passed at 390, 700 and 1280 px, every article |
| RV31A-2 | The tooltip opens the same article as the card | `rv31.spec.ts` RV31A-2 | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: passed, same test |
| RV31A-3 | After any search, emptying the field brings every neuron back, on the site and in the author's preview (rewritten addresses) | `rv31.spec.ts` RV31A-3, also with `data-url` rewritten as the preview does | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: passed with both forms of the address |
| RV31A-4 | The heading of «Chi sono» is «Jacob Vame» and the built page nowhere contains the author's other name | `rv31.spec.ts` RV31A-4 | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: passed; `grep` of the surname over the built HTML: 0 files |
| RV31A-5 | In Orbite no trail is wider than 1.5 px and no bare orbit wider than 0.6 px at the opening view, 1280 px | `rv31.spec.ts` RV31A-5 | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: passed in the 3 themes |
| RV31A-6 | `scripts/build-preview.mjs` writes a preview whose pages work from a sub-folder: every rewritten address exists | `tests/preview.test.ts` | PASS locally, NOT-VERIFIED on CI | Local, 2026-12-31: `npm test` 145 of 145, `tests/preview.test.ts` included |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31: patch prepared outside the repository's project. Verified locally: `astro build`, `check-dist.mjs`, `check-contrast.mjs`, `npm test` (145), the 4 new browser tests, and 147 existing ones passing (Home, Leggi, «Chi sono», F4e, F4f), one at a time. **Not verified:** the rest of the browser suite, the frame-rate project, the visual references (Home does not change at rest; «Chi sono» does: heading and Orbite), CI.
- 2026-12-31: seen in the screenshots: on a 390 px stage the tooltip covers the cubes behind the chosen one. They are free again with «Vista d'insieme», or by turning the scene.
