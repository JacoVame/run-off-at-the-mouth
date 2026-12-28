# Phase spec: CHI7 · «Chi sono», the author's review of 2026-12-28 (items 1–7)

Status: IN PROGRESS   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
On `/chi/`, in the wide 3D view, the first screen holds a short header whose story opens in a panel, a lens block bottom right with the wheel beside its justified text, the two view switches in a menu of their own, a Strati block that fades over a few pixels only, and (after the author's choice) a new lens in place of the Orbite spiral.

## Background and decisions (author, 2026-12-28, verbatim)
From the whole-site review in the project chat, «Pagina Chi sono»:
1. «Descrizione e spiegazione delle lenti subito sotto l'intro su di me»
2. «I pulsanti "Leggi come testo" e Voci in ordine di tempo vanno in un menu a parte come quello del movimento della scena 3D - al click mostra le due opzioni.»
3. «La spirale è poco navigabile e non è piaciuta molto, dobbiamo trovare un alternativa in termini di orbite, universo, cosmo ecc»
4. «Nella vista "Strati" il blur della scena è troppo coprente, limitarlo a pochi pixel»
5. «La ghiera delle lenti va a destra del testo che va giustificato e tutto il blocco va spostato in basso a destra - opposto al testo su di me»
6. «Il testo che mi riguarda va inserito in un pannello a comparsa mostrato al click sulla mia foto o al click su tre punti di sospensione da aggiungere dopo il testo "Con lui ho cominciato a guardare le stelle a dieci anni".»
7. «La frase "I testi di questo sito sono firmati Jacob Vame." va cambiata in "I testi sono firmati Jacob Vame" e va in una sola riga.»

Items 1 and 5 pull in different directions; the agent showed screenshots of A (lens intro under the header text) and B (lens intro inside the bottom-right lens block). Author's card, 2026-12-28: **B**.

Item 3: an interactive trial with three alternatives on the real data (artifact «Orbite: tre alternative alla spirale»: 1 concentric orbits, 2 comets, 3 light from the past) and phone stills (`/mnt/project-files/chi6/orbite-*-telefono.png`). Choice pending: CHI7-8 waits for it.

This phase changes CHI4 choices (lens sentence after the story; the switch and the list bottom left; Orbite beside the header text) and CHI5 D2 (the faded border). Those specs stay as they are; this one records the change.

## Scope
In (wide 3D view, `html.cx3d`):
- **Header (items 6, 7).** Photo, name, «I testi sono firmati Jacob Vame» on one line, the first paragraph of «Apertura» followed by a «…» button. The dots and the photo open the rest of «Apertura» in a panel under the header (× and Escape close it, focus returns to the dots). Below the threshold, in the text view and without JS the story reads in full and the dots do not exist.
- **Lens block (items 1, 5).** Bottom right of the scene: `LENTI_INTRO`, then the lens count, name, sentence and line; long texts justified; the wheel to their right. The entry card stays top right, sized to stay above the block.
- **Menu (item 2).** A round button beside the view pad shows «Leggi come testo» and «Voci in ordine di tempo (n)»; Escape and a click elsewhere close it; the list opens upwards; Escape in the list closes it.
- **Strati (item 4).** The radial veil over the block's box (opaque from 55% of its half-size) is replaced by a feather of three page-colour strokes (7, 4.5, 2 px) along the silhouette.
- **New lens (item 3).** After the author's choice, in its own commit; until then Orbite is unchanged.

Out (explicitly): items 8 and 9 (second page, contact page: their own threads); shared panel/scroll/header code (thread «Sistemare scroll, audio e Home»); new texts beyond the author's words.

## Acceptance criteria

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI7-1 | The story stops at the stars; dots and photo open the rest in a panel; × and Escape close it; elsewhere the story is whole and there are no dots | `chi7.spec.ts` CHI7-1 (two cases) | NOT-VERIFIED | |
| CHI7-2 | The two switches live in a menu of their own beside the pad; ≥ 44 px; keyboard and Escape work | `chi7.spec.ts` CHI7-2 | NOT-VERIFIED | |
| CHI7-3 | Strati has no veil over its box; the feather is ≤ 8 px | `chi7.spec.ts` CHI7-3 | NOT-VERIFIED | |
| CHI7-4 | Lens block bottom right, wheel right of its justified text, clear of the header (1280, 1440, 1600) | `chi7.spec.ts` CHI7-4; CHI4-6 (no overlaps), CHI4-7, CHI4-9 as changed | NOT-VERIFIED | |
| CHI7-5 | Signature «I testi sono firmati Jacob Vame» on one line | `chi7.spec.ts` CHI7-5 | NOT-VERIFIED | |
| CHI7-6 | CHI3D/CHI4/CHI5 criteria still hold, ≥ 45 fps per lens (median of 5, CPU ×6, fps project alone) | CI `Test` run | NOT-VERIFIED | |
| CHI7-7 | No overflow 320–1600 px, axe 0 violations, references regenerated on the runner | `chi.spec.ts`, CI `visual` | NOT-VERIFIED | |
| CHI7-8 | The lens the author chooses replaces the Orbite spiral, honest encoding (time, duration, concurrency only) | dated finding + tests | NOT-DONE | waits for the author's choice |
| CHI7-9 | The author approves the result in the 3 themes | dated finding | NOT-DONE | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- The personal reasons behind the Strati scars never appear anywhere (CHI5).
- Fluidity measure (author, 2026-12-26): median of 5 runs at CPU ×6, threshold 45.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. Merged only on the author's explicit request. `OFFLINE` stays.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: Spec drafted from the author's items 1–7 (verbatim above), split from the whole-site review by the coordinator; phase named CHI7 because CHI6 is the second «Chi sono» page (PR 60).
- 2026-12-28: Author chose B on the card (lens intro inside the bottom-right lens block).
- 2026-12-28: Item 7 uses the author's words as written, without a final full stop.
- 2026-12-28: With the lens block bottom right, the scene's form stands in the middle of the stage (it stood at 58% with the wheel bottom left); with the card open it moves to (40%, 60%), the free corner. The view pad opens upwards over the lens block, so it is drawn above it.
- 2026-12-28: Local runs: `npm test` 99/99; `check-contrast` OK; `check-dist` OK (JS max 23.29 KB gzip); Playwright `built` without the screenshot comparisons 199 passed. The `chi`/`chi3d` references differ, as expected for a visual change; on main the local references already differ from this machine's rendering (`chi · 390` fails on main too), so they are regenerated on the runner.
