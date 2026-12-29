# Phase spec: CHI7 · «Chi sono», the author's review of 2026-12-28 (items 1–7)

Status: DONE (11/11 criteria PASS, approved by the author 2026-12-29)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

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
| CHI7-1 | The story stops at the stars; dots and photo open the rest in a panel in the middle of the window, in front of everything, the rest under the page's colour at 90% (changed by the author on 2026-12-29); ×, Escape and a click outside close it; elsewhere the story is whole and there are no dots | `chi7.spec.ts` CHI7-1 (two cases) | PASS | spec green in [CI run 52459573423](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52459573423) |
| CHI7-2 | The two switches live in a menu of their own beside the pad; ≥ 44 px; keyboard and Escape work | `chi7.spec.ts` CHI7-2 | PASS | `chi7.spec.ts` CHI7-2 passed in [run 52366628917](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366628917) |
| CHI7-3 | Strati has no veil over its box; the feather is ≤ 8 px | `chi7.spec.ts` CHI7-3 | PASS | `chi7.spec.ts` CHI7-3 passed in [run 52366628917](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366628917) |
| CHI7-4 | Lens block bottom right, wheel above its justified text and aligned to its right edge (changed by the author on 2026-12-28; it was right of the text), clear of the header (1280, 1440, 1600) | `chi7.spec.ts` CHI7-4; CHI4-6 (no overlaps), CHI4-7, CHI4-9 as changed | PASS | `chi7.spec.ts` CHI7-4 passed in [run 52379434405](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52379434405) |
| CHI7-5 | Signature «I testi sono firmati Jacob Vame» on one line | `chi7.spec.ts` CHI7-5 | PASS | `chi7.spec.ts` CHI7-5 passed in [run 52366628917](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366628917) |
| CHI7-6 | CHI3D/CHI4/CHI5 criteria still hold, ≥ 45 fps per lens (median of 5, CPU ×6, fps project alone) | CI `Test` run | PASS | medians: Orbite (solar system) 55.5, Strati 56.0, Sentiero 51.1 fps, [run 52447582013](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52447582013) |
| CHI7-7 | No overflow 320–1600 px, axe 0 violations, references regenerated on the runner | `chi.spec.ts`, CI `visual` | PASS | `visual` 291 passed with the references of the runner, [run 52447582013](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52447582013) |
| CHI7-8 | The lens the author chooses replaces the Orbite spiral, honest encoding (time, duration, concurrency only) | `chi.test.ts` CHI7-8, `chi7.spec.ts` CHI7-8 | PASS | CHI7-8 passed in [run 52447582013](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52447582013); lens texts approved by the author on 2026-12-29 |
| CHI7-9 | The author approves the result in the 3 themes | dated finding | PASS | 2026-12-29, decision card with the 3 themes: «Approvo, unisci a main» |
| CHI7-10 | While the scene is moved (drag, zoom, pad, keys, flight to an entry) the header and the lens texts fade to 12%; they come back when it rests (author 2026-12-29) | `chi7.spec.ts` CHI7-10 | PASS | spec green in [CI run 52459573423](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52459573423) |
| CHI7-11 | Each fixed text over the scene (header, lens block) can be minimized with its own arrow (≥ 44 px, keyboard), open at first, the choice remembered; the header leaves the small photo and the name, the lens block the wheel and the lens's name; with both minimized the scene moves to the middle (author 2026-12-29) | `chi7.spec.ts` CHI7-11 | PASS | spec green in [CI run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262) |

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
- 2026-12-28: [CI run 52366628917](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366628917) on ccddefc: `test` green; `visual` 267 passed, 15 failed, all 15 the outdated `chi`/`chi3d` screenshot references; fps step 11/11. References regenerated on the runner (commit 008cee4); the unrelated `leggi` reference it also touched is put back as on main.
- 2026-12-28: Item 3, author: «Va bene la 1 ma le Orbite devono essere ellittiche, non sullo stesso piano e diverse tra loro, come fosse un vero sistema solare. Per gli altri punti decidiamo passo passo.» The trial now shows a solar system: one elliptical, inclined orbit per era with the sun at a focus; a full orbit is the whole era; equal time covers equal length along an orbit; an entry is a planet at its end with a trail as long as its duration; concurrent entries sit on parallel lanes. Shape and tilt of the orbits carry no data. Building it into the page waits for the author's yes on the trial.
- 2026-12-28: Author's card on the solar-system trial: «Sì, mettilo nel sito». Built into the lens `elica` (id kept: it is the stored choice of returning readers) as `sistema()` in `src/lib/chi/shapes.ts`. Differences from the trial: (1) an entry that runs on into the next era goes on along that era's orbit instead of being cut at the end of its own (four entries do), so its trail is its whole duration; (2) the kinds have the same colours as in Strati (`--st-k-*`); (3) the system stands lower left so that the sun and the inner orbits are clear of both texts, which changes the CHI4 choice of Orbite beside the header text; (4) Up/Down walk the eras, and hovering an orbit or its number names the era; there is no separate legend.
- 2026-12-28: Fluidity, local, median of 5 at CPU ×6: the full drawing during the camera flight gave 37.9 fps (below 45), so in flight the lens draws a lighter version (one path per kind of trail, no depth order): 55.5 fps.
- 2026-12-28: Local runs after the change: `npm test` 100/100, contrast and dist checks OK (JS max 24.74 KB gzip), Playwright `chi`, `chi3d`, `chi4`, `chi7` 33 passed. The lens's two sentences in `testi.ts` still speak of the spiral: new ones are proposed to the author, not changed here.
- 2026-12-28: [CI run 52377666251](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52377666251) on 0f3d93d: `test` green; `visual` 288 passed, 3 failed, the three outdated `chi3d · elica` references (regenerated in a53e706); fps medians Orbite (solar system) 58.0, Strati 58.0, Sentiero 56.5.
- 2026-12-28: Author, on the images: «La ghiera delle lenti sposta troppo il testo verso il centro. Prova a metterlo sopra il testo in modo da recuperare spazio». The wheel now stands above the text; the text reaches the right edge of the layout, 24rem wide, and its left edge moves right by about 125 px at 1440. The scene's form moves left (44%, Orbite 43%) into the freed space. Up to 54rem of height the general lens intro steps aside while an entry's card is open, so that the card keeps its room.
- 2026-12-28: [CI run 52379434405](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52379434405) on 934d61e (wheel above the text): `test` green; `visual` 279 passed, 12 failed, all outdated `chi`/`chi3d` references at 1280 px (regenerated in 31b0dd2); CHI7-4 and CHI7-8 specs passed; fps medians Orbite 56.0, Strati 55.5, Sentiero 51.1.
- 2026-12-29: Author approved the two new Orbite texts («Vai con i testi nuovi»); they replace the ones about the spiral in `src/data/chi/testi.ts`.
- 2026-12-29: CI [run 52447582013](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52447582013) on f3bedba all green: `visual` 291 passed, fps 11/11. References of other pages that the runner also rewrote (home, leggi, esplora) are kept as on main.
- 2026-12-29: Author, on the story panel: «No il pannello deve essere centrato e avanti al resto, con sfondo opaco al 90%. Chi vuole leggere il testo non è distratto dal resto.» and «Quando giochi con gli elementi 3D i testi si devono opacizzare per dare più visibilità alla scena». Readings chosen: the 90% is the cover over the page behind the panel (the panel itself is solid); «opacizzare» = the texts fade. The entry's card, the wheel and the menus do not fade: they belong to the scene's use. Texts return 1.3 s after the last movement, not while a pointer holds the scene.
- 2026-12-29: main merged into the branch (CON, EX, LEGGI2/3, CLW, RV28A): both additions kept in `ChiLenti.astro` (`data-noselect` and the new aria text) and in the page's imports; the conflicting `chi*` references are regenerated on the runner.
- 2026-12-29: Author approved the centred story panel and the fading texts («Ok, perfetto così»).
- 2026-12-29: [CI run 52459573423](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52459573423) on c349f17: `test` green; `visual` 326 passed, 7 failed, all outdated `chi`/`chi3d` references at 1280 px (regenerated in 6b902cc); CHI7-1 and CHI7-10 specs passed; fps medians Orbite 56.5, Strati 56.5, Sentiero 52.5. The `leggi` and `saggio` references the runner also rewrote are kept as on main.
- 2026-12-29: Author approved the menu with the two commands (item 2: «Si va bene») and asked: «fai anche una valutazione sul fare in modo che i testi - quelli al momento fissi - possano essere "minimizzati" come altri già implementati. La ghiera delle lenti deve rimanere visibile.» Evaluated with mockup images only (no site code changed): one arrow per text; header folds to small photo and name, lens block to wheel and lens name. Awaiting the author's choice.
- 2026-12-29: Author chose, on the decision card, «Sì, testi aperti all'inizio»: built as evaluated. State in `chi-min-testa` and `chi-min-lente` (localStorage), classes `cx-min-*` on `<html>` set before the first paint. Local: `npm test` 111 pass, contrast and check-dist OK, chi/chi3d/chi4/chi7 specs 35 passed, fps medians Orbite 56.0, Strati 57.0, Sentiero 54.1.
- 2026-12-29: Author approved the minimizable texts (card: «Sì, vanno bene»).
- 2026-12-29: main (CLW follow-up, 088bcc0) merged into the branch: only `chi3d*` references conflicted; the ones regenerated in 95c257d are kept, every other reference is as on main.
- 2026-12-29: Author approved the Strati feather (item 4, card: «Sì, va bene»).
- 2026-12-29: [CI run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262) on b35c901 all green: `visual` 336 passed, fps 13/13, medians Orbite 57.5, Strati 58.5, Sentiero 56.0.
- 2026-12-29: Author, on the card with the page in the 3 themes (items 1 and 7 included): «Approvo, unisci a main». `OFFLINE` stays. main (LEGGI4, 41f68a2) merged in before the last CI run.
