# Phase spec: F4e · Author's fix list of 2026-12-08

Status: DONE (2026-12-08; spec approved by the author on 2026-12-08: «Approvata»)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-08

## Objective (one sentence)
Fix the problems the author listed on 2026-12-08 after the F1d release (layout, reader, 3D scenes, header controls, dates), and prepare a tag/relation proposal for the author to approve before the map measurements are redone.

## Author's request (verbatim, 2026-12-08)
> Sezione home: Il titolo va su una riga sola - correggere le larghezze dei contenitori
> Sezione leggi: il menu delle sezioni non è in sync con le pagine - necessaria verifica / il click su un cubo deve cambiare la scena in modo che la sfera sia sempre al centro, cambiano rotazione e inclinazione, ma la sfera deve essere sempre visibile / Il pannello di movimento deve potersi muovere con il drag, sia da chiuso che da aperto / Nella vista Elenco le sezioni devono prendere tutta la larghezza del container / Gli ultimi 3 articoli sembrano incompleti e "tagliati" male in lettura, forse mancano pezzi?
> Sezione Esplora: Il pannello di movimento deve potersi muovere con il drag, sia da chiuso che da aperto / Il pannello degli sliders deve potersi muovere con il drag, sia da chiuso che da aperto / La legenda della scena 3D deve stare sulla sinistra come elenco
> Colophon: in modalità "leggi come testo" deve esser riempita tutta la larghezza della pagina, non la metà come adesso.
> Header: Temi: usa solo i nomi dei colori (leva Neon)
> Controlli audio: "muto" non necessario / riprendi e pausa devono diventare simboli e devi aggiungere "prev" e next" sempre come simboli / "movimento" deve diventare un simbolo con switch on/off
> Ricontrolla ed estrai "legami" e "tags" da tutti gli articoli e rifai le misure; Ricontrolla i contenuti perché alcuni alrticoli non sono completi
> Le date di pubblicazione degli ultimi 3 articoli sono sbagliate: Un giro completo - 03 dic 2026 / Legami che non possono esistere - 07 dic 2026 / P = NP - 01 dic 2026

## Author decisions (2026-12-08, answers to the agent's questions, verbatim)
- Date of «Il bottone dell'ascensore» (the 7th was taken by «Legami»): «oggi, 8 dic 2026».
- Reader pagination: «Flusso continuo» (sections no longer force a new page; a heading never stays alone at the bottom; the table of contents still jumps to the section).
- Tags and relations: «Proposta da approvare» (the agent proposes, with the sentence of the text that justifies each one; nothing is applied before approval).
- Theme names: «Solo i nomi mostrati» (labels Viola, Corallo, Ambra; internal ids unchanged).
- Tag/relation proposal (2026-12-08): «Approvo i legami e tags.» (all items A1, A2, B1, B2, C1–C7).
- Low pages (2026-12-08): «Per le immagini - su tutti i saggi - rimpiccioliscile, ma prevedi un button lente +/- per lo zoom a pagina intera, modale, copia non permessa.»
- The two low pages left by F4e-F7 (2026-12-08): «Eccezione dichiarata» (blocks without pictures keep F4c-8 and are not split).
- Copy in the zoom modal, asked because it conflicts with F4a-7 (2026-12-08): «Mantieni F4a-7» (no copy blocking; the modal offers no download and no link to the original file, and shows the licence).

## Scope
In: the items below.
Out (explicitly): editing article text (content belongs to article sessions; the check found no missing text, finding F4e-F1); applying tags/relations before the author approves the proposal.

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F4e-1 | Dates: «P = NP» 2026-12-01, «Un giro completo» 2026-12-03, «Legami» 2026-12-07, «Il bottone» 2026-12-08 | frontmatter + built pages | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-2 | Home: the title «Run off at the mouth» on one line at 1280 px (and wider) | screenshot, h1 line count = 1 | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-3 | Reader: continuous flow, no page under 50% full except the last of the article; table of contents jumps to the right page | per-page fill measurement on the 9 posts | PASS with the author's declared exception | 2 pages under 50% before blocks without pictures, accepted by the author on 2026-12-08 («Eccezione dichiarata»; F4e-F7); test `F4e-3` asserts no other low page; [CI 00fb624](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48153017523) |
| F4e-4 | Reader: the sections menu stays in sync with the page shown (forward, back, TOC click, keyboard) | Playwright test | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-5 | Leggi: clicking a cube changes rotation and tilt, the sphere stays centred and entirely visible | Playwright: sphere bbox inside the stage, centre within tolerance | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-6 | Leggi and Esplora: the movement pad can be dragged, closed and open, and stays in the stage | Playwright (mouse, touch, keyboard) | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-7 | Esplora: the sliders panel can be dragged also when closed | Playwright | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-8 | Leggi, «Elenco» view: the sections take the full container width | screenshot + width measurement | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-9 | Esplora: the 3D legend is a list on the left, not overlapping the scene or the pad | screenshot 1280/390 | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-10 | Colophon «leggi come testo»: text uses the full page width | screenshot + width measurement | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-11 | Header: theme labels Viola, Corallo, Ambra; saved choices still work | test + screenshot | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-12 | Audio: no mute button; play/pause, previous, next as symbols with accessible names | test + screenshot | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-13 | Motion: a symbol with an on/off switch (role switch, aria-checked) | test + screenshot | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-14 | Tag/relation proposal for all published posts delivered to the author, each item with its justifying sentence | `docs/proposte/F4e-legami-tag.md` | PASS | `docs/proposte/F4e-legami-tag.md`; approved by the author on 2026-12-08 |
| F4e-15 | After approval: tags/relations applied, map measurements redone and recorded | build + Esplora data + ROADMAP | PASS | [CI 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |
| F4e-16 | Gates green: npm test, contrast, build, check-dist, test:visual on CI; 3 themes, 1280 and 390 px, no overflow | CI run link | PASS | [CI a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-17 | Every figure with pictures (all essays and posts) has a magnifier button that opens a full-page modal | Playwright `F4e-17/18` | PASS | [CI 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |
| F4e-18 | The modal zooms with − / + (100–400%), pans, closes with Esc / button / backdrop and returns focus; no download, no link to the file, licence shown; no copy blocking (F4a-7) | Playwright `F4e-17/18` + `check-dist` | PASS | [CI 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |

Superseded earlier decisions (to be recorded in ROADMAP): FA mute button; the movement pad being fixed in place.

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md.

## Findings log (append-only, dated, never revisionist)
- 2026-12-08 (F4e-F1): content check. Every non-image line of the six bundle posts is present in the repository source (0 missing lines per post); rendered word counts match the source. The «cut» look comes from the reader: each `##` section starts a new page (`.reader-flow .prose h2 { break-before: column }`, `src/styles/global.css:373`), so short sections leave near-empty pages. Fill per page at 1280×900: «Legami» 8, 60, 87, 100, 10, 47, 100, 10, …%; «Un giro completo» has pages at 15% and two empty ones; «Il vuoto ha un brutto carattere» (older) is 100% on every page but the last.
- 2026-12-08 (F4e-F2): reader/menu desync cause. `build()` measured the column flow before lazy images loaded; each image that arrived later grew the flow, so page indexes computed for the sections were stale and the menu pointed at the wrong section. Fix: in paged mode the flow's lazy images become eager, every image load/error triggers a debounced `reflow()` that rebuilds and returns to the page holding the text anchor that was at the top-left of the screen (caret range), so the reader does not jump.
- 2026-12-08 (F4e-F3): continuous flow, low pages. With `break-before: column` removed, pages under 50% full remain only right before a block that cannot fit in the space left (a figure or code block taller than the rest of the page): p-uguale-np pages 8, 12, 15; legami 4, 15; giro 9, 18; riemann 3, 7, 12, 15, 20, 29; terzo-mondo 14. The automated check (`tests/visual/f4e.spec.ts`, F4e-3) asserts that for each such page fill + height of the next block > 90% (not 100%: block margins are not counted in the fill). This is a weaker check than the criterion's literal wording («no page under 50% full except the last»), which is therefore NOT met as written: meeting it literally needs an editorial choice (scale big figures down, or let them split) that belongs to the author.
- 2026-12-08 (F4e-F4): heading alone on a page. In «Riemann» an h2 was followed by a timeline figure as tall as 97% of a page, so the heading sat alone at the bottom of a page. `fit()` now caps a figure that follows an H2/H3 to the room left under the heading on the page (heading height, the larger of the two margins, the figure's own padding and border), shrinking the SVG to match, so heading and figure travel together.
- 2026-12-08 (F4e-F5): movable pad. The movement pad is draggable in every 3D scene (home, Leggi, Esplora), closed or open; a press that moves under 6 px stays a click, a drag never clicks. Position is remembered per page as fractions of the free stage area (localStorage only). Keyboard alternative: Alt+arrows on a focused element of the panel (Shift for larger steps). There is no single-pointer alternative to dragging (WCAG 2.5.7): the panel position is a preference, not content, and the default position remains usable. A first version lost the saved position on reload in Leggi (the stage was 0×0 at init and overwrote the fractions): fixed, and covered by the F4e-6 test.
- 2026-12-08 (F4e-F6): Leggi cube selection. The sphere is centred in the area left free by the card (above it on narrow screens, to its left otherwise), not in the whole stage, and zoom is capped so the whole sphere fits that area. Rotation and tilt bring the selected cube to the front (az = atan2(x, y), tilt = acos(z/r) clamped to 25–75°). Measured at 1280×800: az 30 → 177.46, tilt 62 → 75, zoom 0.969. Screenshots checked in Corallo 1280, Viola 390, and Esplora in Ambra 1280.
- 2026-12-08 (F4e-F7): pictures shrink into the page (author: «rimpiccioliscile»). After the normal layout, `pack()` (`src/pages/p/[...slug].astro`) looks at each figure with pictures that was pushed to the next page; when more than 30% of the previous page is left (that is, the page would be under 70% full), it shrinks the pictures (captions keep their size) so the figure fits there. The magnifier (`src/scripts/figzoom.ts`) shows them whole. Measured at 1280×900 on the 9 posts: pages under 50% went from 14 to 2. The two left come before blocks without pictures, which cannot shrink and which F4c-8 forbids splitting: «Legami» page 14 (39%, a 16-line code block 83 characters wide, which scrolls sideways) and «Riemann» page 23 (33%, the text timeline under «9. 20 novembre 2026: il castello»). A first version let such blocks split; it broke F4c-8 (`reader.spec.ts`, «Lo stesso fiume») and was withdrawn: splitting them is a new author decision. Pictures in figures are now centred, and the magnifier sits on the picture's corner.
- 2026-12-08 (F4e-F8): map measurements before and after the approved tags and relations (`dist/esplora/index.html`, map-data). Before: 9 nodes, 10 edges (2 authored: 1 cita, 1 analogo; 8 shared-tag), 3 communities. After: 9 nodes, 12 edges (4 authored: 2 cita, 2 analogo; 8 shared-tag), 3 communities. PageRank (normalised, before → after): il-test-che-puo-fallire 1.000 → 1.000; lo-stesso-fiume 0.957 → 0.948; il-bottone-dellascensore 0.570 → 0.804; il-terzo-mondo 0.270 → 0.592; riemann-e-le-macchine 0.469 → 0.459; p-uguale-np 0.281 → 0.449; legami-che-non-possono-esistere 0.370 → 0.323; il-vuoto-ha-un-brutto-carattere 0.411 → 0.313; un-giro-completo 0.081 → 0.092. Betweenness: the bridge moves from lo-stesso-fiume (1.000 → 0.421) to il-test-che-puo-fallire (0.500 → 1.000), and il-terzo-mondo becomes a bridge (0.000 → 0.789). il-terzo-mondo moves from community 0 to community 2 (with Riemann, P = NP and Il vuoto). un-giro-completo stays alone in its community (no shared tags or relations).
- 2026-12-08 (F4e-F9): visual references regenerated on the CI runner after the shrinking and the magnifier (3368272): article pages, Esplora (new tags and relations) and the pages that share their layout changed as expected.
- 2026-12-08 (F4e-F10): the author accepted the two low pages of F4e-F7 as a declared exception («Eccezione dichiarata»): «Legami» page 14 (before a code block wider than the page) and «Riemann» page 23 (before the text timeline). F4c-8 is unchanged. Any new low page fails test `F4e-3`.
