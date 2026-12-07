# Phase spec: F4 · Rifinitura (search, OG images, colophon)

Status: APPROVED (2026-12-07), NOT STARTED   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-07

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
| F4-O1* | Every page has absolute `og:image`, `og:image:alt`, `og:url`, and `twitter:card`; articles have `og:type` = `article` with `article:published_time` | `check-dist.mjs` on every HTML page | | |
| F4-O2* | Every `og:image` URL resolves to a file in `dist/` with the size and format chosen in decision 5 (size from a source fetched in the session) | `check-dist.mjs`: read the PNG header | | |
| F4-O3* | Article images show the article's own title and are deterministic (same input → same bytes) | build twice, compare hashes; visual reference per article in CI | | |
| F4-O4 | Text in the images is readable: contrast ≥ 4.5:1 between title text and its background | pixel measurement as F4c-52 on the generated images | | |
| F4-C1* | `/colophon/` exists, linked from the footer of every page, with the author's text and the technical part; every version number matches `package.json` / the lockfile at build time | `check-dist.mjs`: link present on every page; versions compared to the lockfile | | |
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
