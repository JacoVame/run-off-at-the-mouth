# Phase spec: F1e · Import of two essays

Status: DONE 2026-12-28 (PR #55, merge a11bc9c)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-26

## Objective (one sentence)
Publish `il-telecomando-di-syndrome` and `migliore-di-chi` with their images, readable in three themes and at 390 px.

## Scope
In:
- `src/content/posts/{il-telecomando-di-syndrome,migliore-di-chi}.md`, `public/img/posts/<slug>/*`, `docs/verifiche/2026-12-26-*.md`.
- Regenerated visual references.
- The change to test F4c-24 described in finding F1e-F3 (approved by the author on 2026-12-26).
Out (explicitly):
- Deleting `OFFLINE`: the author will do it after finishing the review of «Chi sono» (2026-12-26).
- Filling `concepts` (author only). `relates` was out of scope until the author's request of 2026-12-28 (below).
- Embedding the interactive viewers in the site. Every HTML page in `dist/` must pass `check-dist` (canonical, licence, audio control, OG image), and articles carry no script of their own. The viewers live on the GitHub Pages of `hunter-and-prey`; the post has still figures that link there.

## Acceptance criteria

The authoring session measured the "Authoring" column on a scratch copy of 1aabee1. Repeat every check here.

| # | Criterion | How to verify | Result | Authoring, 2026-12-26 |
|---|---|---|---|---|
| F1e-1 | Schema valid, site builds | `npx astro build` exits 0 | PASS 2026-12-28: exit 0, 17 pages | exit 0, 17 pages |
| F1e-2 | Images present, `relates` and `concepts` empty, `draft` explicit | `node scripts/check-post-assets.mjs il-telecomando-di-syndrome migliore-di-chi` | PASS 2026-12-28 on the imported files (2 × OK). `relates` empty is superseded by the author's request: with the relations the script reports only «relates not empty» | 2 × OK |
| F1e-3 | No horizontal overflow, no broken image, no console error, 3 themes × 1280 and 390 px | headless Chrome, `scrollWidth == clientWidth` | PASS 2026-12-28: 12 of 12; every figure also fully visible in the paged reader (3 theme/width pairs) | 12 of 12 |
| F1e-4 | Gate commands green | `npm test`, `check-contrast`, `check-dist` | PASS 2026-12-28: 99 pass, 0 fail; all pairs; OK, 11 published posts | 98 pass; all pairs; OK, 11 published posts |
| F1e-5 | CI `test` and `visual` green, references regenerated | workflow *Update visual references*, then CI | PASS 2026-12-28 on 3a50825: `test` and `visual` success, run 52245674745 | 228 passed locally. Failures: snapshots and OG images without a fresh reference, and the fps tests (no GPU here). One functional failure, F4c-24: see F1e-F3 |
| F1e-6 | The links to `github.com/JacoVame/hunter-and-prey` and `jacovame.github.io/hunter-and-prey/{,griglia.html,prato.html}` answer 200 | `curl -sI` | PASS 2026-12-28: the repository and the three pages answer 200 (finding F1e-F15) | not possible before publication |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Dates, set by the author on 2026-12-26: `il-telecomando-di-syndrome` 2026-12-23, `migliore-di-chi` 2026-12-26.

## Author decisions (2026-12-26, verbatim)
- `OFFLINE`: «tolgo dopo revisione pagina "chi sono" in corso».
- Test F4c-24 change: «approvo le modifiche».
- Dates: «le date sono 23 e 26 Dicembre».

## Author decisions (2026-12-28, verbatim)
- «Fai una verifica controlla immagini e tags, individua relazioni e poi inserisci nel sito. Deve ancora restare offline.» This supersedes «relates: author only» for these two posts. `OFFLINE` is untouched.
- «Approvo tutto, prosegui»: approves the four relations (F1e-F4), the tag «Cantor» on `p-uguale-np` (F1e-F5), the merge of PR #55 with the site still offline, and the creation of `hunter-and-prey`.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-26 (F1e-F1): the six charts are SVG files loaded through `<img>`, so they cannot read the theme variables. Each one carries its own background, as in F1d-4.
- 2026-12-26 (F1e-F2): both essays carry the tag «intelligenza artificiale», already used by published posts, so the most recent article has neighbours in Esplora (see F1d-F5, F4c-44).
- 2026-12-26 (F1e-F3): with 11 cubes on the map, F4c-24 fails: it clicks `il-test-che-puo-fallire`, which is now fully covered by its neighbours in the opening view («no visible point»). Without the two essays it passes. Same cause as F1d-F9: the test depends on content. The bundle carries `sito-test/F4c-24.patch`, which changes only which cube is clicked (the first connected one with a visible point); the assertions are unchanged. Measured: with the patch the whole Esplora suite passes, with and without the two essays for F4c-24. For readers the covered cube stays reachable by rotating the view and from the list.
- 2026-12-28 (F1e-F4): relations added on the author's request, each grounded in the texts. No relation rests on a shared tag alone.

| From | To | Type | Evidence in the texts |
|---|---|---|---|
| migliore-di-chi | il-test-che-puo-fallire | analogo | A measure that is gamed. Test: «quando una misura diventa un obiettivo, cessa di essere una buona misura». Migliore: the fitness that did not punish dying early; the reward model whose vote «continua a salire, mentre la qualità […] scende» |
| migliore-di-chi | p-uguale-np | analogo | Checking against finding, with the same example, the school timetable («Serve quando sai riconoscere una buona soluzione ma non hai una ricetta per costruirla»); both close on «più potenti del continuo» |
| migliore-di-chi | il-telecomando-di-syndrome | analogo | Evolution has no ladder: «una specie è adatta a un ambiente, finché quell'ambiente dura» / «migliore di chi c'era in quel momento»; both close on Cantor, 1891 |
| il-telecomando-di-syndrome | p-uguale-np | analogo | Same closing section («Legame: più potenti del continuo» / «Coda: più potenti del continuo»): what machines cannot exhaust |

- 2026-12-28 (F1e-F5): tags checked against the texts: each one has an explicit passage; «intelligenza artificiale», «C#» match the spelling of the published posts; «evoluzione» and «Cantor» join the two essays. None added or removed. Proposed to the author, not applied: «Cantor» on `p-uguale-np` (its closing section names him).
- 2026-12-28 (F1e-F6): house quote style «…» (decision X2 of 2026-12-27, PR #54, later than the bundle) applied to the prose: 4 pairs in Syndrome, 6 in Migliore. Nothing else in the texts changed.
- 2026-12-28 (F1e-F7): all 16 images opened and compared with alt text, caption and body: ratios match the declared sizes, 42 and 3.5 ears, the flipped diagonal, the plotted values. One remark for the author: in `02-punta-di-piedi.jpg` the central figure is taller, but the raised heels are barely visible.
- 2026-12-28 (F1e-F8): the paged reader shrinks a figure to the space left under the text. At 1280×800 `04-cespuglio.jpg` becomes a thumbnail, at 390 px so do `fig2-radici.svg` and `fig2-tre-definizioni.svg`, partly under the zoom button. The zoom shows them full size. Existing reader behaviour, not changed here.
- 2026-12-28 (F1e-F9): sources. arxiv.org, metr.org, deepmind.google, pmc and etymonline are not reachable from this environment, so the pages were not reopened. Web search results agree on the junior-hiring study (5,414 firms, 38%, about 40%), Istat 2025 (3.5%), METR 2026 (18% and 4%) and the authors of 2609.19799; Wikipedia confirms the 2609 of *Fringe*. For the rest the evidence is the log of 2026-12-26.
- 2026-12-28 (F1e-F10): local Playwright run of the F4c/F4e tests with the two essays: 119 passed, 2 skipped, 1 failed; F4c-24 and F4c-44 pass. The failure, F4e-12 (audio, dev-fixture project, which does not load these posts), is intermittent here: 2 of 3 repeats pass. The button says «riproduci» instead of «riprendi» when the pause comes right after the play. Not changed; it needs its own look if CI shows it too.
- 2026-12-28 (F1e-F11): the companion code was built and run here (.NET SDK 10.0.116, Linux x64): 0 warnings, all checks pass, and the 20 result files are byte-identical to the ones in the bundle.
- 2026-12-28 (F1e-F12): references regenerated on CI (8fa02c8): home, leggi, Esplora, 404 and two new OG images. This commit exists to run CI on them (the bot's commit does not trigger it).
- 2026-12-28 (F1e-F13): tag «Cantor» added to `p-uguale-np` on the author's approval; the Esplora references are regenerated again because the tag adds edges to the map.
- 2026-12-28 (F1e-F14): references regenerated after the tag (e62216b). `home-neon-corallo-1280` changed only in the scale of the 3D scene. The scale of that capture already varied on main: at 888b90d the cubes were 167 px wide in neon-viola and 184 px in neon-corallo, same page and viewport; now 197 px in both. 16 local loads all give the same width. So the capture on the runner is not fully deterministic, and stays within the 2% tolerance. Not caused by this phase, not investigated further.
- 2026-12-28 (F1e-F15): `hunter-and-prey` published (public, MIT detected, `ci` success, run 52253635705). The first `pages` run failed because Pages was not enabled; the author enabled it and run 52255856671 succeeded. The repository, `/`, `/griglia.html` and `/prato.html` answer 200; the three pages are byte-identical to the repository files. In headless Chrome both viewers start and move, no console error. cdnjs is not reachable from this environment, so three.js r128 was served from the npm package `three@0.128.0`: loading it from the CDN is the one step not observed here.
