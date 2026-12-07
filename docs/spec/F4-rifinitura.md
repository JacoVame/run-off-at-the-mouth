# Phase spec: F4 · Rifinitura (search, OG images, colophon)

Status: DONE (2026-12-07)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-07

## Objective (one sentence)
Close the pre-launch checklist: a reader can search the articles, every page shares with a proper preview image, and a
colophon page says how the site is built.

## Context (verified in the repo, 2026-12-07)
- Pages: `/`, `/leggi/`, `/esplora/`, `/p/{slug}/`, `/c/{slug}/`, `/404`, `/feed.xml` (`src/pages/`). No search exists.
- `src/layouts/Base.astro:35-38` emits `og:title`, `og:description`, `og:type` (always `website`), `og:locale`. No
  `og:image`, no `og:url`, no `twitter:*`, no `article:*` tags.
- No `/colophon` page; `docs/ARCHITETTURA.md` §3.1 lists `/colophon` («come è costruito il sito: coerente col tema») and
  `/privacy` in the information architecture. 5 published articles (3 essays, 2 in «Il trucco sul tavolo»).
- Content protection (F4a): CC BY-NC-ND 4.0, feed with summaries only, `robots.txt` blocks 6 AI training crawlers.
  JS budget per page enforced by `scripts/check-dist.mjs` (rule 8). Lighthouse a11y 100 (F4c-11).
- ARCHITETTURA §7 also lists «EN opzionale» for F4.

## Scope
In: search (F4-S), Open Graph / social preview images (F4-O), colophon page (F4-C), checks in CI.
Out (explicitly, unless the author adds them): English version; `/privacy` and `/chi` pages; comments and reactions;
analytics; any third-party search service.

## Author decisions required BEFORE coding (stop and ask if missing)
1. **Search: what is indexed.** (a) title, description, tags, series and level only; or (b) also the full text.
   Agent recommendation: (a). Reason: (b) publishes the whole corpus as one machine-readable file, which works against
   the F4a choice of a summary-only feed; with 5 articles, titles and descriptions already find everything.
2. **Search: engine.** (a) in-house: a JSON index written at build time and a small script that filters it (no
   dependency); or (b) a static-search library (e.g. Pagefind), a new dependency whose version and size must be sourced
   in the session before it is adopted. Agent recommendation: (a), for the JS budget and zero dependencies.
3. **Search: where.** (a) a field at the top of `/leggi/` (filters the sphere and the list); (b) its own page `/cerca/`
   linked from the header; (c) both. Agent recommendation: (a), the header is already full on phones (F4c-22/33).
4. **OG image: what it shows.** (a) one image for the whole site; (b) one per article, generated at build (title, series,
   level, the site's hexagon/cube style); (c) (a) for the other pages plus (b) for articles. Agent recommendation: (c).
   The visual design of the images is the author's to approve (a mock-up first, as for F4c).
5. **OG image: how it is generated.** Generating PNGs at build needs a renderer (a new dependency, or Playwright, which
   is already a dev dependency, run as a build step). The choice and the image size must be backed by sources fetched in
   the session (Open Graph protocol and the platforms' current guidance); nothing is written from memory.
6. **Colophon: the text.** The agent drafts only the verifiable technical part (stack and versions from `package.json`,
   fonts and their licences, hosting, the build and checks, the absence of trackers); the personal part (why the site,
   who it is for) is written by the author. Confirm, or provide the whole text.
7. **English version:** stays out of F4 (agent recommendation) or enters as its own spec.

## Author decisions (recorded 2026-12-07: «come raccomandi»)
1. Search indexes title, description, tags, series and level only (no full text).
2. In-house engine: a JSON index written at build time and a small filter script; no new dependency.
3. The field sits at the top of `/leggi/` and filters the sphere and the list.
4. One OG image for the site's other pages plus one per article, generated at build; the visual design is shown to the
   author as a mock-up and approved before it is implemented.
5. Generator and image size chosen from sources fetched in the session; nothing from memory.
6. The agent drafts only the verifiable technical part of the colophon; the personal part is the author's.
7. English stays out of F4.

## Acceptance criteria (each binary, each with a verification command or measurement)
Criteria marked * depend on the decisions above and will be finalised with them.

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| F4-S1* | Typing part of a title, a word of a description, a tag or a series name shows the matching articles while typing; no match shows a clear message; clearing the field restores everything | Playwright on the real articles (5) and on the fixture set (8): one query per field type, one no-match query, clear | | |
| F4-S2 | Without JS the field is not shown and every article is still reachable (the list) | Playwright with JS disabled | | |
| F4-S3 | Field and results are accessible: labelled field, result count announced politely, keyboard only, axe clean, text ≥ 4.5:1 in the 3 themes | Playwright + axe; contrast as F4c-52 | | |
| F4-S4* | The index contains only the fields chosen in decision 1 and only published articles (no drafts, no scheduled posts before their day) | `check-dist.mjs`: parse the index, compare with `getPublishedPosts()`; test with `PUBLISH_AS_OF` | | |
| F4-S5 | JS budget still met on every page; no new runtime dependency unless decision 2 says so | `check-dist.mjs` rule 8 | | |
| F4-O1* | Every page has absolute `og:image`, `og:image:alt`, `og:image:width`/`height` (1200 × 627), `og:url` (canonical); articles have `og:type` = `article` with `article:published_time` | `check-dist.mjs` on every HTML page | | |
| F4-O2* | Every `og:image` URL resolves to a file in `dist/` with the size and format chosen in decision 5 (size from a source fetched in the session) | `check-dist.mjs`: read the PNG header | | |
| F4-O3* | Article images show the article's own title and are deterministic (same input → same bytes) | build twice, compare hashes; visual reference per article in CI | | |
| F4-O4 | Text in the images is readable: contrast ≥ 4.5:1 between title text and its background | pixel measurement as F4c-52 on the generated images | | |
| F4-C1* | `/colophon/` exists, linked from the footer of every page, with the technical part only (decision 6 as amended 2026-12-07); every version number matches `package.json` / the lockfile at build time | `check-dist.mjs`: link present on every page; versions compared to the lockfile | | |
| F4-C2 | `/colophon/` passes the same checks as other pages: Lighthouse a11y ≥ 95, axe clean, no overflow at 320–1600 px, screenshots in the 3 themes | Lighthouse, Playwright, visual references in CI | | |
| F4-G | All the above run in CI and the full pre-push suite is green | CI run link | | |

## Constraints
- Language: agent-facing files in English; human-facing text (site copy, colophon, alt texts) in Italian.
- Never invent content: the colophon's personal text and any image design are the author's.
- Claims about tools (versions, sizes, platform rules) come from sources fetched in the session and are quoted with URL
  and date; if a source cannot be fetched, the criterion stays NOT-DONE.
- No trackers, no third-party requests at runtime (ARCHITETTURA §5.5).

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-07: Spec drafted from the repo state above. Awaiting the author's decisions 1–7 and approval of the criteria.
- 2026-12-07: The author approved the criteria and took every recommended option («come raccomandi»). Criteria marked * are now fixed by decisions 1–7 above. Order of work: search (F4-S), then the OG image mock-up for approval, then F4-O, then the colophon (technical part; personal text requested from the author).
- 2026-12-07: F4-S implemented. `src/lib/search.ts` (fold: NFD, no marks, lower case, punctuation → space; every query word must be a substring of the folded title + description + tags + group (title and label, e.g. «Saggi Saggio») + level), unit-tested (`tests/search.test.ts`, 5 tests). `/leggi/`: index as inline `<script type="application/json" id="l-index">` (`<` escaped), form `[data-l-search]` hidden without JS, labelled input `#l-q` (type=search, ≥ 44 px), `.l-status` role=status; list items wrapped in `.l-item[data-post]`, empty groups hidden and their counts updated. `src/scripts/leggiSearch.ts` dispatches `l:filter`; `leggi3d.ts` fades non-matching cubes (`.off`, opacity 0.12, no pointer), hides their buttons (out of Tab order) and closes a card whose article stops matching. Escape clears the field. Phone: title and «Elenco» on the first row, field full width below. `check-dist.mjs` rule 9: index entries have exactly the 6 allowed fields and the ids equal the published `dist/p/*` (negative test: an extra `body` field and an extra id both fail; `PUBLISH_AS_OF=2026-11-26` build: 4 pages, 4 entries). Local evidence: S1 real posts (title «terzo», description «Squarepusher,», tag «musica», series «saggi» → 3, level «Per chiunque», no match) and fixture 8 posts, list, buttons and lit cubes equal the library result; S2 no field without JS, 5 items visible; S3 3 themes × 2 widths: accessible name, Tab reaches the field and then only the matching cubes, no page scroll, axe clean, worst contrast 5.50:1 (ambra, the no-match line); S5 JS budget green. Finding: the F4c-52 contrast helper measured the visually hidden label (`.sr-only`, clipped to 1 px) as visible text (1.20:1); it now skips `.sr-only`. Placeholder colour is `--muted` on `--surface`, a pair already checked ≥ 4.5:1 by `check-contrast.mjs`. Stays NOT-DONE until CI.
- 2026-12-07: CI green on 3bee0c4 (run 47838775662, 155 passed, including F4-S1 real + fixture, S2, S3 × 6): F4-S1…S5 PASS. References refreshed by the runner (33052af).
- 2026-12-07: F4-O sources (decision 5). The author will share on LinkedIn only. Fetched in the session (curl through the session proxy, hosts `ogp.me` and `www.linkedin.com` added to the environment with the author's approval):
  - https://ogp.me/ (2026-12-07): «The four required properties for every page are: og:title […] og:type […] og:image […] og:url - The canonical URL of your object»; «og:image:width - The number of pixels wide. og:image:height - The number of pixels high. og:image:alt - A description of what is in the image (not a caption). If the page specifies an og:image it should specify og:image:alt.»; «article:published_time - datetime - When the article was first published.»
  - https://www.linkedin.com/help/linkedin/answer/a521928 «Make your website shareable on LinkedIn» (page states «Last updated: 3 years ago», fetched 2026-12-07): required tags `og:title`, `og:image`, `og:description`, `og:url`; «Here are the image requirements specific to the LinkedIn sharing module: Max file size: 5 MB Minimum image dimensions: 1200 (w) x 627 (h) pixels Recommended ratio: 1.91:1»; file types «JPG, PNG, or GIF» (listed under the single image ads specifications on the same page); «Images less than 401 pixels wide display as a thumbnail image.»
  - Proposal for the author: PNG, 1200 × 627 px (exactly the documented minimum, ratio 1.914 ≈ 1.91:1), well under 5 MB. `og:image:width`/`height`/`alt` and `og:image:type` emitted. Open point: criterion F4-O1 asks for `twitter:card`, but no X/Twitter source has been fetched and the author does not plan to share there; the agent recommends dropping `twitter:card` from F4-O1 (author's decision).
- 2026-12-07: Author decisions («sì, colophon solo tecnico e via twitter:card»): (6, amended) the colophon is technical only, written by the agent from the repository; the personal text («perché il sito, per chi è») belongs to `/chi`, still out of F4. F4-O1 no longer requires `twitter:card` (only LinkedIn is targeted, no X source fetched); it requires `og:image:width`/`height` instead, per ogp.me. Image size fixed at PNG 1200 × 627 (LinkedIn minimum, ratio ≈ 1.91:1). Criteria F4-O1 and F4-C1 updated accordingly.
- 2026-12-07: Author decisions: OG design variant A approved (title left, large cube right, neon-viola palette, Fraunces + JetBrains Mono; the site-wide image reuses the site description, no new copy). «La pubblicazione non deve essere automatica: devo rifletterci», clarified as both: (1) the colophon is built only when `COLOPHON_APPROVED` (src/lib/colophon.ts) is true, or in `astro dev`, or with `COLOPHON_PREVIEW=1`; the footer link follows the same rule; (2) the scheduled daily deploy (F1c) is suspended (commented out in deploy.yml; manual dispatch and pushes to main still deploy).
- 2026-12-07: F4-C implemented as a draft. `src/pages/[colophon].astro` (getStaticPaths returns no path unless visible) reads every version from package-lock.json and every licence from the package's own package.json at build time, with `data-pkg`/`data-version` on each item. Facts checked in the repo before writing: astro 7.4.13, katex 0.19.1, shiki 4.6.0, graphology 0.26.0 (imported only by src/lib/graph/build.ts, i.e. build time), all MIT; fonts via @fontsource-variable (fraunces 5.3.1, source-serif-4 5.3.1, jetbrains-mono 5.3.0), OFL-1.1, served from dist/_astro (42 woff2); HTTPS enforced (F0-4); localStorage keys theme, motion, audio-muted, audio-pos, x3d-levers. `check-dist.mjs` rule 10: unapproved and not a preview → no /colophon/ and no link to it; built → linked from every page's footer and every shown version equals the lockfile. Local evidence: default build OK («colophon not published»); `COLOPHON_PREVIEW=1` build OK (10 pages, 9 versions = lockfile); negative tests: the preview build checked without the flag fails, a tampered version (astro 7.4.12) fails. Playwright (dev project, the page is a draft): 3 themes × 320/390/1280/1600, no horizontal scroll (an 8 px overflow at 320 px from a long package name fixed with overflow-wrap), axe clean, footer link; built project: /colophon/ is 404 and home has no link. Lighthouse 12.8.2 accessibility 100 on /colophon/ (preview build), mobile and desktop. F4-C1 stays NOT-DONE until the author approves the page (the footer criterion holds only once published); F4-C2 NOT-DONE until CI.
- 2026-12-07: References for the colophon (3 themes × 390/1280, full page, dev project) generated on the CI runner (c56ee7b, refs run 47856898477); the first CI run on 907a2f9 failed only on those 6 missing references (162 passed). Author: «quando la CI è verde fai il merge».
- 2026-12-07: CI green on 935c29e (run 47859716496): F4-C2 PASS (3 themes × 320/390/1280/1600, axe clean, no overflow, references). PR #29 merged into main (aa094c3) at the author's request («quando la CI è verde fai il merge»).
- 2026-12-07: F4-O implemented (variant A). `src/lib/og/render.ts`: text laid out with fontkitten 1.0.3 from the static Fontsource WOFF2 files (Fraunces 400/600, JetBrains Mono 400/500, 5.3.0: fontkitten's getVariation on a variable WOFF2 re-reads the compressed stream and fails, verified in the session; 5.3.1 was published 2026-12-06, so the previous version was pinned), glyphs as SVG paths (no `<text>`, no system fonts), greedy wrap then balanced (narrowest width keeping the line count), 68 px shrinking to 52 px above 3 lines, build failure above 4 lines or on a character missing from the font; rasterised by sharp 0.35.6. Endpoints `/og/site.png` and `/og/p/{id}.png`; `Base.astro` emits og:url (canonical), og:site_name, og:image (absolute), og:image:type/width/height/alt, og:type website or article + article:published_time (Rome day). Alt texts describe the image (ogp.me: «not a caption»). `check-dist.mjs` rule 11 (O1, O2, O4); unit tests `tests/og.test.ts` (size, same bytes, different titles differ, paths only, loud failures); CI step in test.yml builds twice and diffs the hashes (O3); `tests/visual/og.spec.ts` compares each image with a reference generated on the runner (O3). Local evidence: 6 images 1200×627, 9 pages pass rule 11, title ink #ebe8f5 on #0c0a14 = 16.27:1 measured on the pixels, two builds byte-identical; negative tests: a duplicate og:image:width, a 1200×630 image and a 2.52:1 title all fail. Stays NOT-DONE until CI.
- 2026-12-07: CI on 6b2ee90 (run 47862094069): test job green, including the double build («og images identical across builds: 6») and check-dist rule 11; visual failed only on the 6 new og references and the 6 colophon references changed by the two new stack rows (expected). References generated on the runner (4be215c, refs run 47862047487). Cross-machine determinism: the 6 PNGs built in the session are byte-identical to the runner's references.
- 2026-12-07: CI green on 2e3b150 (run 47865101422, test + visual): F4-O1…O4 PASS. PR #30 merged (7d9d7c4), deployed (run 47867082870). Live check from the session (host www.gagliano.dev added with the author's approval): /, /leggi/, /esplora/ and the 5 articles return 200 with their own og:image, which returns 200 image/png 1200×627, byte-identical to the build; /colophon/ is 404. LinkedIn's Post Inspector requires a login, so LinkedIn's own rendering was not verified; the author was given a simulation labelled as such.
- 2026-12-07: Author decisions: colophon approved («Colophon Ok»): `COLOPHON_APPROVED = true`, check-dist rule 10 now requires /colophon/ and the footer link on every page (local build: 10 pages, 11 versions = lockfile); tests/visual/colophon.spec.ts now checks that /colophon/ is 200 and reachable from the home footer. og:title stays complete («Title · Run off at the mouth»). «Niente pubblicazione per ora»: nothing is posted on LinkedIn and nothing is merged into main (which would deploy) without the author's go-ahead. F4-C1 stays NOT-DONE until CI.
- 2026-12-07: CI green on b5e3b67 (test + visual; the footer link stayed within the 2% screenshot tolerance); the runner refreshed 24 references with the new footer link (d9ad568). Author: «quando la CI è verde fai il merge».
- 2026-12-07: CI green on 8030251 (run 47877011011): F4-C1, F4-C2 and F4-G PASS. PR #31 merged (fcf631f), deployed (run 47877800020); live: /colophon/ 200 with 11 data-version entries, footer link on the home page. All 12 criteria PASS; phase DONE.
