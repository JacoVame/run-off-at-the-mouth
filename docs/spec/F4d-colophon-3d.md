# Phase spec: F4d · Colophon 3D («spaccato a strati»)

Status: IN PROGRESS (S1–S3 decided and criteria approved by the author, 2026-12-08)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-08

## Objective (one sentence)
Give `/colophon/` a no-scroll 3D view, the site drawn as an exploded isometric stack of layers (one per section), as the primary reading mode from 47.5rem up, with the paged reader for long panels, while the current scrolling page stays as the fallback.

## Context
- Author's request (2026-12-08): «Sebbene la vista scroll va bene per il mobile su smartphone, l'idea di visualizzazione 3D di tutto il sito va portata anche qui, in modalità no scroll, come alternativa primaria al solito leggere scrollando.»
- Four alternatives were proposed in the session (A exploded layers, B hexagonal prism, C cubes on the grid as in Esplora, D paged book). Author's choices, verbatim: «1. A con D · 2. Va bene la tua proposta · 3. Ok · 4. 1 pannello a pagine».
- The colophon today: `src/pages/[colophon].astro`, 7 `<h2>` sections (Con cosa è costruito, Caratteri, Dove vive, Cosa viene controllato, Cosa non c'è, Musica, Licenza dei testi); versions read from the lockfile (F4-C1); music credits (FA-3); JS 1.15 KB gzip of a 40 KB budget (`check-dist` rule 8).
- Reusable parts: `src/scripts/engine3d.ts` (SVG isometric engine, camera, prisms, no WebGL, no dependency), `src/scripts/curl.ts` (page curl shared by the reader and the Esplora panels), the theme tokens in `src/styles/tokens.ts` (`face1..3`, `cube.*`).
- This phase comes before DOC and F3 by the author's choice of what to work on next (2026-12-08).

## Author decisions (2026-12-08)
| # | Decision |
|---|---|
| D1 | Alternative A (exploded layers), with D (paged reader) for panels longer than one screen |
| D2 | The 3D view starts at 47.5rem (the header's options threshold); below it the scrolling page |
| D3 | Above 47.5rem the 3D view is the default; a control «Leggi come testo» switches to the scrolling page and back; the choice is remembered in the browser, like Movimento |
| D4 | Music: one panel, paged (not one panel per album) |

## Open decisions (agent proposes, author decides)
| # | Question | Proposal |
|---|---|---|
| S1 | Order of the layers, bottom to top | The path from source to reader: 1 Con cosa è costruito → 2 Cosa viene controllato → 3 Dove vive → 4 Caratteri → 5 Musica → 6 Cosa non c'è → 7 Licenza dei testi. The page's own section order stays unchanged in the DOM and in the text view |
| S2 | Sketch | Static sketch at 1280 px, Neon viola (sent in the session, not committed): layer 5 pulled out of the stack, its section in a paged panel on the right, labels on the left with leader lines |
| S3 | Wording of the two toggle states | «Leggi come testo» / «Vista a strati» |

## Decisions taken (2026-12-08)
Author's answers, verbatim: «S1: ok cosi · S2 accetto la bozza ma da modificare se possibile: la slice alla selezione deve muoversi e diventare il pannello di lettura lasciando lo spazio vuoto, debolmente evidenziato, con un legame luminoso che unisce il bordo del pannello col centro dello spazio vuoto. Senza selezione tutto lo spazio è dedicato alla scena 3D · S3: ok · Criteri F4d-1…14 approvati».
- S1: the proposed order (source → reader).
- S2: the sketch, amended as above; the amendment is criterion F4d-15. The sketch's fixed right-hand panel is gone: the panel exists only while a layer is selected.
- S3: «Leggi come testo» / «Vista a strati».
- Agent's implementation choices, to be reviewed with F4d-14 (not author decisions): the panel closes with Escape, by choosing the selected layer again, or by clicking its empty slot; page buttons reuse the reader's labels «Pagina precedente» / «Pagina successiva»; the 3D view also needs a viewport at least 32em high (below that, the scrolling page), because seven labelled layers plus a paged panel do not fit a shorter screen without scrolling.

## Scope
In: the 3D view of `/colophon/` (stack, selection, panel, paging, toggle), its tests, visual references, budgets.
Out (explicitly): any change to the colophon's text, versions or credits; other pages; the DOC section; new dependencies or WebGL; encoding any metric in layer size (all layers have the same size: there is no real quantity to show).

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| F4d-1 | From 47.5rem up, with JS, the 3D view is the default; the page does not scroll and nothing overflows | Playwright, 3 themes, widths 760–1600 px every 80 px: `scrollHeight == innerHeight`, `scrollWidth <= innerWidth` | NOT-VERIFIED | |
| F4d-2 | Seven layers, one per `<h2>` section, in the order fixed by S1; each label is the section's heading text; all layers have the same size | Playwright: layer count = `<h2>` count, labels = headings, layer boxes equal | NOT-VERIFIED | |
| F4d-3 | Click, Enter or Space on a layer, and Up/Down arrows, select it: it slides out of the stack and the panel shows that section; the move lasts ≤ 1.2 s | Playwright: selection by mouse and keyboard; panel text = section text; animation duration measured | NOT-VERIFIED | |
| F4d-4 | A section longer than the panel is split into pages turned with the reader's curl; no list item, heading or paragraph is split across pages; Musica is one paged panel | Playwright at 1280×800 and 820×1180: every panel page fits, every `li`/`p` wholly on one page, page count of Musica ≥ 2 | NOT-VERIFIED | |
| F4d-5 | «Leggi come testo» switches to the scrolling page and back; the choice survives a reload; storage failures leave the 3D default working | Playwright: toggle, reload, state kept; with `localStorage` throwing, the page still renders | NOT-VERIFIED | |
| F4d-6 | Below 47.5rem, without JS and at 200% zoom / 320 px the page is today's scrolling page, text unchanged | Playwright at 390 px, JS off, 320 px and zoom 200%: no 3D stage, all sections visible; visual references at 390 px unchanged | NOT-VERIFIED | |
| F4d-7 | With Movimento off or reduced motion: no continuous animation; layer and page changes are instant | Playwright: `getAnimations()` empty after selection; transition durations 0 | NOT-VERIFIED | |
| F4d-8 | The audio control's link to the credits (`#musica`) opens the 3D view on the Musica layer; anchors to other sections open their layer | Playwright: load `/colophon/#musica`, Musica selected and its panel shown | NOT-VERIFIED | |
| F4d-9 | Accessibility: the sections stay in the DOM as the equivalent content; focus order stack → panel → page controls; axe without violations in 3 themes; Lighthouse accessibility ≥ 95 | Playwright + axe in 3 themes; Lighthouse 12.8.2 desktop and mobile (local measurement) | NOT-VERIFIED | |
| F4d-10 | Contrast: panel text ≥ 4.5:1, layer labels ≥ 4.5:1, layer edges against the background ≥ 3:1 in 3 themes | `node scripts/check-contrast.mjs` extended with the new pairs | NOT-VERIFIED | |
| F4d-11 | JS of `/colophon/` ≤ 40 KB gzip; no third-party request; no new dependency | `check-dist` rule 8; `package.json` diff; Playwright request log | NOT-VERIFIED | |
| F4d-12 | F4-C1 (versions = lockfile), FA-3 (credits) and the existing colophon tests stay green | `npm test`, `check-dist`, Playwright on CI | NOT-VERIFIED | |
| F4d-13 | Visual references of the 3D view, 3 themes × 1280 px (layer 1 and Musica selected), generated on the runner | `npm run test:visual` on CI | NOT-VERIFIED | |
| F4d-14 | The author approves the result in the 3 themes; approval recorded as a dated finding with the author's words | finding in this spec | NOT-VERIFIED | |
| F4d-15 | S2 as amended by the author: with no layer selected the 3D scene takes the whole stage and no panel is shown; on selection the layer moves and becomes the reading panel, its slot in the stack stays empty and faintly highlighted, and a luminous link joins the panel's edge to the slot's centre; closing the panel brings the layer back | Playwright: no selection → no panel, stack centred in the stage; selection → panel visible, slot marked empty, link endpoints = panel edge and slot centre (±2 px); close → panel gone, layer back | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author. No new copy except the toggle labels (S3).
- Technical claims anchored to files/lines or sources.
- No merge without the author's explicit request.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-08: Spec opened from the author's request and choices D1–D4. Criteria F4d-1…14 proposed; S1–S3 and the sketch await the author. No code before approval.
- 2026-12-08: Author approved S1, S3 and criteria F4d-1…14; S2 approved with an amendment (the selected layer becomes the panel, its slot stays faintly lit, a luminous link joins them; no panel without a selection), recorded as F4d-15. Implementation starts.
- 2026-12-08: First implementation. `src/scripts/colophon3d.ts` (own SVG isometric stack, no engine3d: seven slabs need no camera or floor), `src/pages/[colophon].astro` (sections wrapped in `[data-csec]` with their S1 layer number, the layered view's markup and styles, a pre-paint class so the text never flashes, with a 4 s fallback to the text if the script does not start), `tests/visual/colophon3d.spec.ts` (one test group per criterion). The panel holds copies of the section with ids and test hooks removed. Local measurements (not yet CI evidence): `npm test` 74/74; `check-contrast` green with the new F4d pairs (the panel border was first `face1`, 1.34:1 on Ambra, so it became `hi`, 5.41:1); `check-dist` green; colophon JS 9.14 KB gzip (module 6.73 KB incl. the shared curl, inline 2.63 KB) of 40 KB; no dependency added; Lighthouse 12.8.2 accessibility 100 desktop (layered view), 100 mobile (text view) and 100 desktop on `/colophon/#musica` (panel open). Playwright: all F4d behaviour tests pass locally; the F4d-13 references do not exist yet and are generated on the runner. The text view at 390 px renders exactly as before (same pixel difference from the CI reference as the unchanged base, i.e. local font rendering); at 1280 px the text view now shows the «Vista a strati» button, so those references change by design. `tests/visual/esplora.spec.ts` F4c-46 now lists the colophon as a third user of the shared curl.
- 2026-12-08: CI on a1c40cf (run 48032908825): `test` green; `visual` 206 passed, 6 failed, exactly the references this change replaces (the 9 new F4d-13 images, absent, counted in 3 tests; the text view at 1280 px, which now shows «Vista a strati»). The colophon text view at 390 px passed on the runner, unchanged. The workflow «Update visual references» (run 48032897506) wrote the references on the runner as e3093cb; with `--update-snapshots=all` it also rewrote six leggi/saggio references by sub-tolerance amounts. The test run the bot's commit started waits for approval (`action_required`), so this commit runs the checks on the new references.
- 2026-12-08: Author's review of the first version, verbatim: «C'è solo una cosa da modificare: la linea che collega la slice selezionata al pannello parte sempre dal primo, cioè o sembra che parta dal primo. Invece dovrebbe partire dal centro della slice selezionata, anche se è una parte invisibile perché ci sono le slide sopra o sotto, e poi arrivare al pannello. Non necessariamente dritta la linea, potrebbe essere anche in prospettiva in 3D o comunque una spezzata, vedi tu quale si adatta meglio.» Cause: the link was drawn above the whole stack, so its start (the slot's centre) sat visually on the slab above. Change: a broken line. Its first leg lies in the slot's plane, from the centre to the middle of the slot's right edge, and is painted in the stack's order, so the slabs above hide it; a faint dashed copy shows it through them. The second leg leaves the gap between the slabs and runs level to the panel's edge. F4d-15's measured endpoints (panel edge, slot centre) are unchanged; local F4d tests green, references regenerated on the runner.

