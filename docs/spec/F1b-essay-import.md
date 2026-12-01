# Phase spec: F1b · Import of the three essays into the site

Status: DONE (12/12 PASS; Riemann stays `draft: true` by author decision)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-11-30

Source of truth for this phase: the three author-approved bundles
(`il-vuoto-ha-un-brutto-carattere.zip`, `riemann-e-le-macchine.zip`, `il-terzo-mondo.zip`), each with the
corrected standalone HTML, `img/`, a derived `.md` and a `CHANGELOG.md`. The HTML is canonical; the `.md` is derived
from it (charts omitted) and is only a starting point.

## Objective (one sentence)
Publish the three essays as posts of the site, rendered with the site's own themes and fonts, with zero third-party requests, closing roadmap criterion F1-6 only as far as the author's decisions allow.

## Context (verified in the repo, 2026-11-30)
- Fonts are **already self-hosted**: `src/layouts/Base.astro` imports `@fontsource-variable/source-serif-4` and `@fontsource-variable/jetbrains-mono`. No Google Fonts link exists in `src/`. The Google Fonts CDN links exist only inside the standalone essay HTML files (Riemann: Fraunces, Newsreader, JetBrains Mono; Terzo: Archivo, Spectral). Importing the essays into the site therefore removes the CDN dependency; **do not add new font packages**.
- Posts: `src/content/posts/*.md`, schema in `src/content.config.ts` (title, description 10–200 chars, publishedAt, draft, level, tags, relates, concepts).
- Essay HTML contains inline SVG charts (Riemann: 10, Il vuoto: 3) and embedded PNG/JPEG (Terzo: 7, Il vuoto: 1 cover).

## Scope
In:
- Convert each essay to `src/content/posts/<slug>.md` (+ images under the site's asset pipeline) keeping text verbatim from the bundle HTML. Slugs: `il-vuoto-ha-un-brutto-carattere`, `riemann-e-le-macchine`, `il-terzo-mondo`.
- Inline SVG charts must use the site's theme variables (3 themes, WCAG AA) instead of the essays' own colours; every figure keeps `role="img"` + `aria-label` and its caption.
- Raster images: `alt` text and caption from the essay; `width`/`height` set; lazy-loaded below the fold.
- Remove any `<script>` coming from the source HTML. Known case: an injected script that overrides `navigator.userAgent`/`plugins` was found and removed from two source files.

Out (explicitly):
- Any edit to the essays' wording, facts or censored words (`c****`, `s******`, `i********` are deliberate, author-approved).
- `relates:` and `concepts:` frontmatter: leave empty unless the author supplies them. Do not invent relations or concept nodes.
- Self-hosting new fonts, redesigning themes, F2 content work, PODD/LinkedIn articles.
- Regenerating raster images (the Il vuoto Fig. 1 PNG shows the sentence without the profanity; leave as is).

## Author decisions required BEFORE coding (stop and ask if missing)
1. `publishedAt` for each post (Riemann source kicker says 2026-11-25; the other two are not stated in the sources).
2. `level` and `tags` per post.
3. `description` (≤ 200 chars): the agent may propose one from each essay's own subtitle; the author approves.
4. Riemann: publish now or keep `draft: true`. The bundle CHANGELOG lists claims NOT verified (61 GB, Tao 2050 / 10 %, Masullo draft length, 175,187 modules, Bridson quote, 17 M lines) and the missing "Aggiornamento del 30 novembre" block. Default: `draft: true` until the author lifts it.
5. Rendering strategy for the interactive/SVG figures: (A) inline SVG in Markdown, restyled with theme variables (recommended); (B) keep the original standalone HTML under `public/` as-is. B keeps the author's look but bypasses the themes and the contrast gate. Default if undecided: A.

## Author decisions (recorded 2026-12-01)
1. `publishedAt`: Riemann 2026-11-25, Il vuoto 2026-11-22, Il terzo mondo 2026-11-13.
2. `level`: Riemann `scavare`, Il vuoto `tecnico`, Il terzo mondo `per-chiunque`. Main tags: matematica / analisi / musica; the author asked the agent to extract the others from the content: Riemann `numeri primi`, `ipotesi di Riemann`, `intelligenza artificiale`; Il vuoto `matematica`, `insiemi`, `logica`; Il terzo mondo `musica elettronica`, `analisi del suono`, `robot`.
3. `description`: each essay's own subtitle, approved.
4. Riemann stays `draft: true`.
5. Rendering: option A.
6. Technical work in the engineering session; the article session re-reads text identity.
7. Profanity: keep the author's original colloquial wording (F1b-5 amended). Out-of-scope note on censored words superseded.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| F1b-1 | Three posts exist and build; Riemann may be `draft: true` | `npx astro build`; `ls dist/p/` lists the published slugs; draft ones absent from `dist/` and feed | PASS | 2026-12-01: `dist/p/` = `il-terzo-mondo`, `il-vuoto-ha-un-brutto-carattere`; Riemann (`draft: true`) absent from `dist/` and `feed.xml` |
| F1b-2 | Text identical to the bundle HTML | script: extract visible text of each bundle HTML and of `dist/p/<slug>/index.html` main content, diff after whitespace normalisation; empty diff except site chrome | PASS | `scripts/check-dist.mjs` §6 vs `tests/fixtures/essays/*.txt`: 3/3 identical (Riemann checked with `draft: false` set temporarily, not committed); negative test (one changed letter) detected. Chrome removed: `<h1>` (rendered by the site) and Riemann kicker (date shown by the site) |
| F1b-3 | Zero third-party requests in built output | `grep -rE "fonts\.(googleapis|gstatic)\.com" dist` returns nothing; `grep -rE "https?://" dist --include=*.html` listing contains only `gagliano.dev`, `<a href>` citations and sitemap/feed namespaces | PASS | no Google Fonts in `dist`; Playwright: 0 non-local requests on load for all 3 posts in 3 themes; hosts in the post HTML are own site, `creativecommons.org` (license) and citation links |
| F1b-4 | No injected script survives | `grep -rE "Agency/|navigator,\s*'plugins'" dist` returns nothing; `grep -c "<script" ` on each post page equals the site baseline | PASS | `check-dist.mjs` §6: pattern absent; 2 `<script>` per post page = baseline `/leggi/` |
| F1b-5 | *(amended 2026-12-01 by author decision)* Il vuoto keeps the author's original colloquial wording; the pipeline neither censors nor rewrites it | the published text equals the author's final text (F1b-2 against a fixture regenerated from it) | PASS | author's choice: the two quoted sentences only, «Ma quanto cazzo è piccolo questo epsilon?» and «…brutto, stronzo e incazzato…», as exact `author_edits` in `scripts/essays/il-vuoto-ha-un-brutto-carattere.json`; fixture regenerated from the edited source; `check-dist.mjs` identical; narrative text and Fig. 1 unchanged |
| F1b-6 | All figures present and accessible | count `<figure>` and `img/svg` per page equals the source (Riemann 10 SVG, Il vuoto 3 SVG + 1 img, Terzo 7 img); each has alt or aria-label | PASS | `check-dist.mjs` §6: Riemann 10 svg, Il vuoto 3 svg + 1 img, Terzo 7 img; every svg has `role="img"` + `aria-label`, every img `alt` + `width`/`height`. `<figure>` counts follow the source (Riemann 9, Il vuoto 4, Terzo 6 + hero) |
| F1b-7 | Three themes, WCAG AA, including SVG colours | `node scripts/check-contrast.mjs` green; extend it or add a check covering the colours used by the imported SVGs | PASS | Riemann charts use only theme variables; `check-contrast.mjs` extended with muted/hi on surface (4.5) and struct on surface (3): all green. Il vuoto illustrations keep their painted palette; label text darkened via CSS to `#1e110c` (same palette): ≥ 4.96:1 at every label position (was 3.45–4.48) |
| F1b-8 | Visual check in 3 themes, desktop and 390 px mobile, no horizontal overflow | headless Chrome screenshots per post per theme; `document.documentElement.scrollWidth <= window.innerWidth` at 390 px | PASS | 3 posts × 3 themes × {1280, 390} px: no overflow (after `overflow-wrap:anywhere` on essay links: long source URLs overflowed Riemann at 390 px) |
| F1b-9 | F1-4 extended: Lighthouse accessibility ≥ 95 on a real article page | Lighthouse on `/p/<slug>/` for each published post | PASS | Lighthouse 12.8.2, local preview, 2026-12-01: accessibility 100 / 100 / 100 (Riemann, Il vuoto, Terzo) |
| F1b-10 | F1-5: JS ≤ 50 KB gzip on the article page | measure transferred JS of `/p/<slug>/` (gzip) | PASS | 0 bytes of external JS; inline JS 763 B (411 B gzip) on each post page |
| F1b-11 | Gate commands green | `npm test`, `node scripts/check-contrast.mjs`, `npx astro build` | PASS | plus `node scripts/check-dist.mjs` (CLAUDE.md rule 6): all green, 2026-12-01 |
| F1b-12 | Roadmap updated honestly | F1-6 marked DONE only if ≥ 3 real articles are published (not draft); otherwise stays NOT-DONE with the count; F1-4/F1-5 updated with the measured values | PASS | F1-6 NOT-DONE, 2/3 published (Riemann draft); F1-4 and F1-5 updated with the values above |

## Constraints
- Language: agent-facing files in English; human-facing text (site copy, ROADMAP) in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.
- Do not commit `.claude/`. Never force-push; if the remote is ahead, fetch and rebase.
- Do not touch the essays' facts. If a factual doubt arises, log it as a finding, do not edit the text.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. Note: F1b-9/10 failures must be reported with the measured value, not rounded away.

## Findings log (append-only, dated, never revisionist)
- 2026-11-30: Fonts are already self-hosted via Fontsource in `src/layouts/Base.astro`; the CDN fonts exist only in the standalone essay HTML. The earlier plan of a separate font-migration phase is not needed.
- 2026-11-30: An injected `<script>` (navigator.userAgent/plugins override) was found in the downloaded Riemann and Terzo HTML and removed; Il vuoto had none. Origin unknown (likely added by the download/export path, not authored).
- 2026-11-30: Riemann source claims not verified in-session (WebFetch blocked): see `riemann-e-le-macchine/CHANGELOG.md`.
- 2026-12-01: Bundles received and inspected (extracted outside the repo, not committed). Counts match F1b-6 for media: Riemann 10 inline SVG (all `role="img"` + `aria-label`) in 9 `<figure>`; Il vuoto 3 inline SVG + 1 embedded JPEG in 4 `<figure>`; Terzo 7 embedded PNG (all with `alt`) in 6 `<figure>`. Raster images are embedded as base64 `data:` URIs in the HTML; `img/` holds file copies. Riemann `img/` has 5 PNG not referenced by the HTML; Il vuoto `img/` has PNG/WebP files not referenced by the HTML (its CHANGELOG says the WebP is unused).
- 2026-12-01: No `<script>` element in any of the three bundle HTML files; the injected userAgent/plugins pattern is absent (consistent with the CHANGELOGs).
- 2026-12-01: **Contradiction with this spec.** No censored forms (`c****`, `s******`, `i********`) occur in any bundle HTML, and no profanity either. Il vuoto CHANGELOG item 4 says the profanity was *replaced* with neutral words (author-approved), not asterisked. As written, F1b-5 would fail and the "Out" note on censored words does not match the sources. Needs an author amendment before coding.
- 2026-12-01: Third-party hosts in the bundle HTML: Google Fonts only in Riemann and Terzo (as stated in Context); every other host is a citation link. Il vuoto CHANGELOG item 5: the AI-image disclosure sentence was drafted by an agent and awaits the author's check.
- 2026-12-01: Implementation: `scripts/import-essay.py` converts each bundle (verbatim text; `e-` class prefix to avoid collisions with site classes such as `.hero`/`.kicker`; SVG ids made unique per figure because the source repeats `id="warm"` etc.; embedded images written to `public/img/<slug>/` with width/height and lazy loading). Styles in `src/styles/essays.css`, article pages only.
- 2026-12-01: The Il vuoto cover embedded in the HTML differs from `img/01-copertina.jpg` in the bundle (different bytes); the embedded one (canonical HTML) is published.
- 2026-12-01: Il vuoto illustration labels (`#4a2a1c` on the painted wall) measured 3.45–4.48:1, below AA, already in the source; fixed with a CSS override to `#1e110c` (≥ 4.96:1), markup unchanged.
- 2026-12-01: Riemann Fig. 1 y-axis title ("quanti primi") is clipped at its left edge by the scrolling chart container; the source has the same structure (`overflow-x:auto`), so it is a pre-existing defect of the figure, left unchanged.
- 2026-12-01: Il terzo mondo raster charts keep their dark backgrounds in the light theme (rasters, not regenerated by scope). The spectrogram PNG is 1.06 MB and loads eagerly as the hero: Lighthouse performance 75 on that page (not a criterion; re-encoding is an author decision).
- 2026-12-01: Author decision: the Il terzo mondo spectrogram is published as lossless WebP (1,056,678 → 376,280 bytes; pixel difference with the source PNG is empty). Import parameters now live in `scripts/essays/<slug>.json` so the conversion is reproducible.
- 2026-12-01: F1b-5 closed: the author placed the colloquial words in the two quoted sentences only; applied as exact replacements on the bundle source by the converter, which now also regenerates the text fixture from the same edited source. Re-generated Riemann and Terzo fixtures are byte-identical to the previous ones.
