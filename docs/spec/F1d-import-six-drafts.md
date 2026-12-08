# Phase spec: F1d · Import of six reviewed drafts

Status: DONE 2026-12-08 (approved and amended by the author on 2026-12-08, see «Author decisions»; merged as PR #39)  ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-05

## Objective (one sentence)
Import six already-reviewed posts as `draft: true`, with their images, so that they build, render in three themes and do not overflow on a 390 px viewport.

## Scope
In:
- Copy `src/content/posts/*.md` (6 files) and `public/img/posts/<slug>/*` from the bundle. Frontmatter is already schema-valid.
- Copy `scripts/check-post-assets.mjs` and `docs/verifiche/*`, `docs/codice-*`, `docs/snippet-*`, `docs/riproducibilita-*` (reference material, not built).
- Add an ordered ROADMAP entry listing the open author decisions below as NOT-DONE.
Out (explicitly):
- Setting any `draft: false`. Publication is gated on F1c (scheduled publication) being DONE.
- Filling `relates` or `concepts` (author only).
- Editing article text, titles, descriptions, tags, levels or dates (author decisions).
- Site CSS changes. See finding F1d-F1 for a proposed one-line fix; it needs its own approval.

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F1d-1 | Six posts validate against the content schema and the site builds | `npx astro build` exits 0 | PASS | 2026-12-08: exit 0, 13 pages; `check-dist` OK, search index = 8 published posts |
| F1d-2 | All six are `draft: true`, `relates: []`, `concepts: []`, every `/img/posts/...` reference exists | `node scripts/check-post-assets.mjs` exits 0 | PASS (as amended 2026-12-08) | `draft: true` superseded by the author's decision (three posts published); the script now checks that `draft` is an explicit boolean and also follows `<img src>`. `node scripts/check-post-assets.mjs p-uguale-np legami-che-non-possono-esistere un-giro-completo il-bottone-dellascensore`: 4 × OK, exit 0. The two already-published posts keep their authored `relates` and are not in its scope |
| F1d-3 | No page-level horizontal overflow at 390 px for the six pages (temporarily build with draft false in a scratch copy, never commit that) | headless Chrome, iframe 390 px, `documentElement.scrollWidth <= clientWidth` | PASS | 2026-12-08, Playwright viewport 390 px, 3 themes: scrollWidth = clientWidth = 390 on the five built pages; `il-bottone-dellascensore` measured in a scratch copy with `draft: false` (390 = 390, 3 themes), never committed |
| F1d-4 | Figures legible in the 3 themes (`neon-viola`, `neon-corallo`, `ambra`) on `un-giro-completo` and `p-uguale-np` | screenshots per theme, reviewed | PASS | 2026-12-08: full-page screenshots at 1280 and 390 px in the 3 themes, reviewed. The SVG figures carry their own dark background (#3f4659) and the PNG charts a white one, so neither depends on the theme. 0 broken images |
| F1d-5 | Gate commands green | `npm test`, `node scripts/check-contrast.mjs`, `npx astro build` | PASS | 2026-12-08: `npm test` 74 pass 0 fail; check-contrast «Tutte le coppie rispettano la soglia»; build exit 0. `test:visual` is tracked separately in finding F1d-F5 |
| F1d-6 | KaTeX renders the two display formulas of `legami-che-non-possono-esistere` | built HTML contains `class="katex"` (2+) | PASS | 2026-12-08: `grep -o 'class="katex"' dist/p/legami-che-non-possono-esistere/index.html` → 2; rendered in the screenshot |
| F1d-7 (added 2026-12-08) | `il-bottone-dellascensore` published with the author's image | image in `public/img/posts/il-bottone-dellascensore/`, `draft: false`, page 200 | PASS | 2026-12-08: author's image (WebP 1318×736) as `01-bottone-ascensore.webp`; build 14 pages, search index 9 posts; page 200 in the 3 themes at 1280 and 390 px, scrollWidth = clientWidth, 0 broken images; F4c-44 passes locally |
| F1d-8 (added 2026-12-08) | `npm run test:visual` green on CI | CI Test job | PASS | 86a1054: `test` and `visual` success, run https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48116710447 (findings F1d-F5, F1d-F9, F1d-F10) |

## Author decisions (2026-12-08, verbatim, supersede the scope where they conflict)
- Request: «nuovo bundle da pubblicare, review già eseguita. […] le date degli articoli devono essere successive a quelle già pubblicate, con una nota per il saggio "Un giro completo" che deve avere data 3/12/2026 perchè uin omaggio a mio figlio. Quindi rivedi le date di pubblicazione in tal senso.» This supersedes «Out: setting any `draft: false`».
- `un-giro-completo` privacy (name, birth time, coordinates): «Così com'è».
- `lo-stesso-fiume` and `il-test-che-puo-fallire`, already published: «Aggiorno il testo». Applied as: body from the bundle; the repo frontmatter (title, description, tags, `publishedAt`, `relates`) and the repo image tag are kept; `updatedAt: 2026-12-08` added.
- Dates: «Tutti online oggi». `p-uguale-np` 2026-12-01, `legami-che-non-possono-esistere` 2026-12-02, `un-giro-completo` 2026-12-03, `draft: false`; `il-bottone-dellascensore` 2026-12-07.
- `il-bottone-dellascensore` image: «No, mentre fai gli altri ti creo l'immagine, dammi il prompt». It stays `draft: true` until the image arrives; no placeholder.

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.
- `il-bottone-dellascensore` has no image yet (the author has not supplied it). Do not add a placeholder.

## Open author decisions (record in ROADMAP as NOT-DONE, do not resolve)
- `un-giro-completo`: whether to publish the birthplace coordinates (about 30 m precision) and the child's name; Lumina watermark terms; AI-image captions; the time-relative words were replaced with absolute dates on 2026-12-08, so no wording decision remains; Siwarha phases in diagram 4 are the author's deduction and are labelled as such.
- `p-uguale-np`: block A of `docs/verifiche/p-uguale-np.md` must be re-checked on the publication day; the Aaronson quotation is from memory; the table row n=1000 was corrected on 2026-12-08 (3.4e284 years, not 1e275).
- `legami-che-non-possono-esistere`: the four C# examples in `docs/codice-*` were never compiled.
- `lo-stesso-fiume`, `il-bottone-dellascensore`, `il-test-che-puo-fallire`: C# snippets were not executed (no .NET SDK in the authoring environment); the Java and Rust ones were. See `docs/verifiche/<slug>.md`.
- `lo-stesso-fiume` links to `/p/il-vuoto-ha-un-brutto-carattere/`: the slug is an assumption until that essay is in the repo.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-05 (F1d-F1): at 390 px, bare long URLs in the sources lists made `documentElement.scrollWidth` exceed the viewport (measured 474 to 687 px against 375 on five pages; `pre` blocks were not the cause, they already scroll). The bundle avoids this by writing sources as `[host](url)`. Future posts with long inline link text would trip it again. Proposed fix, not applied: `.prose a { overflow-wrap: anywhere; }` in `src/styles/global.css`.
- 2026-12-05 (F1d-F2): in a scratch copy of the repo, with the six files in place and `draft: false`, `astro build` produced 10 pages with no error; with `draft: true` the build produced 4 pages and no error. `npm test`: 14 pass, 0 fail. `node scripts/check-contrast.mjs`: all pairs pass. This is authoring-side evidence, to be repeated by the F1d session.
- 2026-12-08 (F1d-F3): the bundle wrote images as `![alt](/img/posts/<slug>/x)` followed by an `*italic caption*` line. Rendered as is, the images had no `width`/`height` (layout shift) and no `<figure>`. They are now `<figure><img … width height loading decoding><figcaption>` with the caption kept as Markdown inside `<figcaption>`, so its links and emphasis still render. Dimensions read from the files (Pillow; SVG from `viewBox`). Paths stay under `/img/posts/<slug>/`, unlike the older `/img/<slug>/` convention of `scripts/import-article.py`; both work, the difference is recorded, not resolved.
- 2026-12-08 (F1d-F4): tags were converted from the bundle's kebab-case to the repository's readable form (e.g. `csharp` → `C#`, `il-trucco-sul-tavolo` → `il trucco sul tavolo`), so that the Esplora tag edges match the published posts. The mapping is in the commit; no tag was added or removed.
- 2026-12-08 (F1d-F5): `npm run test:visual` locally: the expected failures are the new OG images without reference (3), the pages whose content changed (home, Esplora, «trucco») and the local font-rendering differences already known. One failure is not cosmetic: F4c-44 («with no selection the levers move heights and links, from the most recent article») fails because the most recent published article, `un-giro-completo`, shares no tag and has no authored relation, so activation from it moves nothing (links `[0,0,0,0,0,0,0]` before and after). Not changed: it needs the author (relations, or a different start rule for the criterion).
- 2026-12-08 (F1d-F6): `p-uguale-np` says «Scrivo il 4 dicembre 2026», cites an NSA release of 2 December 2026 and lists sources «lette l'8 dicembre 2026», while its `publishedAt` is 2026-12-01. Text and date are both the author's; recorded for the author, not changed.
- 2026-12-08 (F1d-F7): author's answer on F1d-F6 and F4c-44, verbatim: «F4c-44: non mi hai dato più il prompt / Data di «P = NP»: ok per il 1° dicembre, "Giro completo" il 3 dicembre, lo stesso fiume il 7 dicembre». Read as: `p-uguale-np` keeps 2026-12-01 with its text as is; F4c-44 is resolved by publishing `il-bottone-dellascensore` (image prompt given again). «lo stesso fiume il 7 dicembre» is ambiguous (`lo-stesso-fiume` is published on 2026-11-20; `il-bottone-dellascensore` is the post dated 2026-12-07): asked, nothing changed.
- 2026-12-08 (F1d-F8): the author resolved the ambiguity of F1d-F7, verbatim: «"Il bottone dell'ascensore" al 7 dicembre». `lo-stesso-fiume` keeps 2026-11-20. The author's image arrived; the alt text was written by the agent from what the image shows (no caption, like the other «trucco» covers).
- 2026-12-08 (F1d-F9): CI `visual` on 1fe3333 (run 48112153953): F4c-44 now passes. A new functional failure, reproduced locally: F4c-48 (mouse gestures) clicked the first `.x-cube` in the DOM (`il-vuoto-ha-un-brutto-carattere`), which after the test's pan and rotation is fully covered by a neighbour once `il-bottone-dellascensore` is in the scene («no visible point»). The gestures are correct; the test depended on content. Changed the test only in which cube it clicks (the first one with a visible point); the assertion (a plain click selects) is unchanged. Esplora suite locally: 29 passed. The other failures of the run are the snapshot references being regenerated by the `[visual-refs]` run.
- 2026-12-08 (F1d-F10): the `[visual-refs]` run on eb22bcc (run 48115693041) passed (F4c-48 included) and committed d4dc520 «Update visual references (generated on the CI runner)»: 34 files, 4 new OG references (the four new posts) and the pages whose content changed (home, leggi, Esplora, «trucco», 404). Spot-checked: the OG image of `il-bottone-dellascensore` and `home-neon-viola-1280` (9 published cubes, «Il bottone» as the latest article). This commit exists to run CI on the new references (the bot's commit does not trigger it).
- 2026-12-08 (F1d-F11): CI on 86a1054 (run 48116710447): `test` success, `visual` success. F1d-8 PASS.
- 2026-12-08 (F1d-F12): merged on the author's request («si, fai il merge e vai on line») as PR #39, merge commit 14639e0; Deploy to GitHub Pages success (run https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48120212876). Live check on www.gagliano.dev at 390 px: the six post pages return 200 with dates 1, 2, 3, 7 dicembre, 20 and 30 novembre; no broken image (5, 3, 11, 1, 1, 1 images); no horizontal overflow; home shows «9 cubi pubblicati»; OG image and the author's webp return 200. Open bundle decisions stay with the author (ROADMAP F1d).
