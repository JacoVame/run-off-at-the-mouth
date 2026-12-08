# Phase spec: F4d · Colophon 3D («spaccato a strati»)

Status: NOT STARTED (criteria proposed, awaiting the author's approval of the sketch and of S1)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-08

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

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author. No new copy except the toggle labels (S3).
- Technical claims anchored to files/lines or sources.
- No merge without the author's explicit request.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-08: Spec opened from the author's request and choices D1–D4. Criteria F4d-1…14 proposed; S1–S3 and the sketch await the author. No code before approval.
