# Phase spec: RV31A · fixes on Home, Leggi and «Chi sono»

Status: DONE (2026-12-31; approved by the author on the same day, merge on the author's yes)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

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
| RV31A-1 | Choosing a cube on the home shows its title over it, whole inside the stage, at 390, 700 and 1280 px; choosing nothing hides it | `rv31.spec.ts` RV31A-1 | PASS | Local, 2026-12-31: passed at 390, 700 and 1280 px, every article. CI, 2026-12-31, run 52931187701 on c58b882: passed |
| RV31A-2 | The tooltip opens the same article as the card | `rv31.spec.ts` RV31A-2 | PASS | Local, 2026-12-31: passed, same test. CI, 2026-12-31, run 52931187701 on c58b882: passed |
| RV31A-3 | After any search, emptying the field brings every neuron back, on the site and in the author's preview (rewritten addresses) | `rv31.spec.ts` RV31A-3, also with `data-url` rewritten as the preview does | PASS | Local, 2026-12-31: passed with both forms of the address. CI, 2026-12-31, run 52931187701 on c58b882: passed |
| RV31A-4 | The heading of «Chi sono» is «Jacob Vame» and the built page nowhere contains the author's other name | `rv31.spec.ts` RV31A-4 (heading); `node scripts/check-dist.mjs` (every page) | PASS | Local, 2026-12-31: passed; the surname as a name on no built page (see the findings: as an address it is there). CI, 2026-12-31, run 52931187701 on c58b882: passed |
| RV31A-5 | In Orbite no trail is wider than 1.5 px and no bare orbit wider than 0.6 px at the opening view, 1280 px | `rv31.spec.ts` RV31A-5 | PASS | Local, 2026-12-31: passed in the 3 themes. CI, 2026-12-31, run 52931187701 on c58b882: passed |
| RV31A-6 | `scripts/build-preview.mjs` writes a preview whose pages work from a sub-folder: every rewritten address exists | `tests/preview.test.ts` | PASS | Local, 2026-12-31: `npm test` 145 of 145, `tests/preview.test.ts` included. CI, 2026-12-31, run 52931187701 on c58b882: passed |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31: patch prepared outside the repository's project. Verified locally: `astro build`, `check-dist.mjs`, `check-contrast.mjs`, `npm test` (145), the 4 new browser tests, and 147 existing ones passing (Home, Leggi, «Chi sono», F4e, F4f), one at a time. **Not verified:** the rest of the browser suite, the frame-rate project, the visual references (Home does not change at rest; «Chi sono» does: heading and Orbite), CI.
- 2026-12-31: seen in the screenshots: on a 390 px stage the tooltip covers the cubes behind the chosen one. They are free again with «Vista d'insieme», or by turning the scene.
- 2026-12-31 (review of the patch): **the evidence of RV31A-4 was imprecise.** The surname is in 24 of 24 built pages as the site's address, and 9 times in `/chi/` as `gagliano-dev`, the id of the entry about the site (`voci.yaml`, not touched). As a name it is nowhere. The browser test read only the heading, so the rule «on no page» is now in `scripts/chi-dist.mjs`, run by `check-dist.mjs`, with a negative test.
- 2026-12-31 (review): **RV31A-F1, a defect older than this phase, fixed here.** The home's scene kept the scale of its first size: when the fonts arrive the stage narrows from 589 to 525 px (1280 px page), and the `ResizeObserver` redrew without fitting the camera. Measured over 24 loads each: `main` wrong in 5 and in 8, this branch before the fix in 4, after it in 0. Turning a phone had the same effect. One line in `home3d.ts` and a test (`rv31.spec.ts`, fails without the line).
- 2026-12-31 (review): **references from CI (e7ae478), 26 pictures, each explained.** «Chi sono» 15: heading, signature line, Orbite. Home 2 (viola and ambra, 1280): the old ones had caught RV31A-F1, the third theme was already right. Esplora 6: not this phase, it is b61a178 (one glow filter), merged after the last references; `main` and this branch give identical pixels locally in the 6 cases. Leggi 3: 23 to 38 pixels, noise that `main` also shows against itself.
- 2026-12-31 (review): the tooltip never jumped and never changed side while the camera drifted for 15 s, for each of the 13 articles at 390, 700 and 1280 px. Added: `draggable="false"`, and `touch-action: pan-y` as on the scene (not tried on a real phone).
- 2026-12-31 (review): whole browser suite, locally: 358 passed, 2 skipped by their own condition, 44 failed. 43 are pictures (the container's fonts; F4d-13 among them), one is F4c-33, out of time with three workers and passing alone in 26.8 s. After RV31A-F1, Home, controls and `rv31.spec.ts` again: 28 passed. Frame rates, alone: 9 of 16 fail (8 below 45 fps, and EX2-3), Esplora included, which this phase does not touch: the machine is slow. Home flight, 8 interleaved runs each: 34.1 fps on this branch, 33.6 on `main` (medians). CI decides.
- 2026-12-31: **CI green on c58b882** (run 52931187701): 403 browser tests passed, 2 skipped by their own condition; the frame-rate project 16 of 16 (home flight 57.0 fps, Orbite 56.5, Esplora flight 55.5); `npm test` 146 of 146. The local frame-rate failures were the container.
