# Phase spec: F1f · Import of "La carta senza margine"

Status: DONE 2026-12-31 (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

## Objective (one sentence)
Import `la-carta-senza-margine` with its five figures, readable in three themes and at 390 px, as a draft until the author sets it live.

## Scope
In: `src/content/posts/la-carta-senza-margine.md`, `public/img/posts/la-carta-senza-margine/*.svg`, `docs/verifiche/2026-12-30-la-carta-senza-margine.md`, regenerated visual references once the post is live.
Also in, delegated by the author on 2026-12-30: `relates`, `concepts` and linking tags of this post, with the concept files they need.
Out: `OFFLINE`, reader code (see finding F1f-F2), the frontmatter of other posts.

## Acceptance criteria
The authoring session measured the last column on a scratch copy of eb9dca4, with `draft: false` and `PUBLISH_AS_OF=2027-01-04`. Repeat every check here.

| # | Criterion | How to verify | Result | Authoring, 2026-12-30 |
|---|---|---|---|---|
| F1f-1 | Schema valid, site builds, draft stays hidden | `npx astro build`, no `dist/p/la-carta-senza-margine` while draft | PASS 2026-12-30: exit 0; no page for the draft; `dist/` is byte-identical to the one built from main eb9dca4, except the five added figures | exit 0; hidden as draft |
| F1f-2 | Images present, frontmatter rules | `node scripts/check-post-assets.mjs la-carta-senza-margine` | PASS 2026-12-30 on the imported files. With the relations delegated by the author the script reports only «relates not empty», as in F1e-2 | OK |
| F1f-3 | No overflow, broken image, formula error or console error, 3 themes × 1280 and 390 px | headless Chrome | PASS 2026-12-30: 6 of 6, 8 display formulas, none scrolls (build with `draft: false`, `PUBLISH_AS_OF=2027-01-04`) | 6 of 6 |
| F1f-4 | Gate commands green | `npm test`, `check-contrast`, `check-dist` | PASS 2026-12-30: 124 pass, 0 fail; all pairs; OK with 11 published posts as a draft and 12 in the simulated publication | 124 pass; all pairs; OK, 12 published posts |
| F1f-5 | No new behavioural test failure | `npm run test:visual` | PASS 2026-12-31: with the post visible and the concepts active, references regenerated on CI (5ef8684), CI green on b61a178 (job 163655367926: 400 visual and 16 fps tests passed). Before publication, locally, simulated publication with relations and concepts: reader, Leggi, home, Esplora, F4e, F4f, RV28A 152 passed, 2 skipped, 0 failed. The other specs, run before relations and concepts were added, failed only on screenshots; `fps` not run locally | same failures with and without the post: F4d-13 ×3, reference screenshots rendered with local fonts. `visual.spec` and `og.spec` screenshots were not judged locally |

## Author decisions (2026-12-30, verbatim)
- «Approvo la spec F1f, relates e concepts e tag per i legami aggiungili tu, procedi con il nuovo branch». This supersedes «author only» for the relations, concepts and tags of this post.
- «Approvo legami, tag e concetti, unisci quando la CI è verde».
- «Metti l'articolo in draft: false, pubblicalo come 31 dicembre, aggiorna l'anteprima del sito qui e lascia offline il sito.» Supersedes the date 2027-01-04.
- «Lascia le figure così, non applicare la patch» (on F1f-F2): the figures stay as they are, the patch is not applied. F1f-F2 is closed.

## At publication
1. Done 2026-12-30: `draft: false`, `publishedAt: 2026-12-31`. From 2026-12-31 (Europe/Rome): activate the `concepts` line kept as a comment. Done 2026-12-31.
2. Done 2026-12-31. Drop the `_` prefix from the three files in `src/content/concepts/`.
3. Done 2026-12-31 (5ef8684). Regenerate the visual references on CI.
4. The daily deploy is suspended (author, 2026-12-07) and `OFFLINE` is present: the post goes live only after the author removes `OFFLINE` and a deploy runs on or after 2026-12-31.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30 (F1f-F1): this is the first post that uses KaTeX in production (F1-4 tested it on a draft). 8 display formulas, none scrolls at 390 px.
- 2026-12-30 (F1f-F2): the paged reader shrinks figures without a floor (`pack()`, F4e-3). Measured picture widths at 390×844: 307, 147, 182, 307, 100 px; in `migliore-di-chi` one figure is 14 px wide at 360×740. The zoom shows them whole. `proposte/lettore-figure-minimo.patch` stops shrinking below 60%, as `fit()` already does for SVG plots; with it no picture falls below that, but the F4e-3 test («no page under half full») fails, because the figure moves to the next page. It is a choice between two author decisions, so it is not applied.
- 2026-12-30 (F1f-F3): relations chosen on the author's request, each grounded in both texts. None rests on a shared tag alone.

| To | Type | Evidence in the texts |
|---|---|---|
| il-test-che-puo-fallire | analogo | An idea counts if it can fail. Carta: «tiene un'idea finché non trova il punto in cui può rompersi, poi va a premere lì». Test: «Un test che non può fallire […] è una teoria immunizzata» |
| un-giro-completo | analogo | Knowing the invisible from its effects. Carta: «la parola *visto*, in astronomia, significa quasi sempre *dedotto bene*». Giro: «Dagli effetti si ricava la presenza» |
| il-telecomando-di-syndrome | analogo | What can be listed against what cannot. Carta: «Le stanze si contano, le storie no». Syndrome: programs can be numbered, yes/no questions «non puoi metterle in fila» |
| migliore-di-chi | analogo | The ways of choosing exceed the continuum. Carta: «*queste sì, queste no*, i modi di farlo superano anche quell'infinito». Migliore: «I modi di chiamarle migliori sono *più potenti del continuo*» |

  `p-uguale-np` has no relation: the two essays share the motto and the tag «Cantor», which already joins them on the map. Tag «matematica» added (the algebra of chapter 2, the two infinities of the closing section): it joins `riemann-e-le-macchine` and `il-vuoto-ha-un-brutto-carattere`. The other tags are unchanged.
- 2026-12-30 (F1f-F4): first real concepts: «Buco nero», «Falsificabilità», «Potenza del continuo». `getConcepts()` publishes every concept, even when the only post about it is a draft: with the files active, Esplora shows three diamonds with «0 articoli», `/c/` pages without posts are built and F4c-30 fails at 390 and 820 px (its first cube is an empty concept). With the post published, all pass. Until publication the files keep the `_` prefix, which the loader skips. A lasting fix, hiding concepts that no published post is about, is code and belongs to the engineering session.
- 2026-12-30 (F1f-F5): the bundle's instructions say that the daily deploy publishes the post on its date. That deploy has been suspended since 2026-12-07: see «At publication».
- 2026-12-30 (F1f-F6): new date 2026-12-31, on the author's request. Until midnight in Rome a normal build still hides the post, so the concepts and the visual references wait for that moment: before it, the concepts would show «0 articoli» (F1f-F4) and new references would not contain the post. The merge waits too, otherwise the references on `main` would become stale at midnight. The preview artifact already shows the state of 2026-12-31 (`PUBLISH_AS_OF=2026-12-31`, concepts active): 22 pages crawled from the home, no broken link and no console error. `OFFLINE` untouched.
- 2026-12-31 (F1f-F7): post visible and concepts active. `main` merged in, with the essay «Chi aspetta chi» of another session: 13 posts, 16 cubes. `check-dist` OK on 24 pages, 141 unit tests; Esplora, «Prova», F4e, F4f, Leggi, reader and RV28A: 152 passed, 0 failed, locally. References regenerated on CI (5ef8684): 24 changed (home, Leggi, Esplora, 404) and one new, the social image; looked at, only the new essay and its concepts differ. `OFFLINE` untouched.
- 2026-12-31 (F1f-F8): CI red on 27589a7, one test: F4c-41, the flight to a cube in Esplora, 44.5 fps against 45 (400 visual and 15 fps tests passed). The runner was slow (home 47.6 there); the same site code gave 58.0 on 025eb38. The cost was real, though, and grew with every link: one blur filter per link written by hand, and a hidden path rewritten in every frame. Now one filter covers all the halos and the hidden path is written only while lit. Locally at CPU x10, median of 7: 44.0 to 36.6 ms of work per frame, 24.8 to 28.4 fps. At rest, with a path and with a selection, in 3 themes, at most 2 pixels differ by more than 25 levels of 255. Threshold unchanged.
