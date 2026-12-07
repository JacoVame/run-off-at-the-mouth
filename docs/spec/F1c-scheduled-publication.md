# Phase spec: F1c · Scheduled publication

Status: DONE (11/11 PASS, 2026-12-07)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-02

## Objective (one sentence)
A post with `draft: false` and a future `publishedAt` stays invisible everywhere until its day arrives in the Europe/Rome calendar, and a scheduled deploy publishes it that day without human action.

## Context (verified in the repo, 2026-12-02)
- `src/lib/posts.ts` `getPublishedPosts()` filters only on `draft` (`import.meta.env.DEV || !p.data.draft`). `publishedAt` is used for sorting only. A post dated in the future with `draft: false` would therefore be published by the next deploy.
- Consumers of posts: `src/pages/feed.xml.ts`, `src/pages/leggi/index.astro`, `src/pages/p/[...slug].astro`, the relation graph (`src/lib/graph/build.ts`) and `/esplora`. The agent must confirm that every one of them goes through `getPublishedPosts()` (single choke point) and must not add a second path.
- Referential integrity in `getPublishedPosts()` throws if a relation points to a post that is not in the published set; the message says "non esiste (o è bozza)".
- `.github/workflows/deploy.yml` runs on `push` to `main` and `workflow_dispatch` only. There is no scheduled deploy. `verify-domain.yml` already uses a weekly cron (`17 5 * * 1`).
- `publishedAt` is `z.coerce.date()`: a bare `2026-12-07` becomes `2026-12-07T00:00:00Z`.
- Site is static on GitHub Pages (`astro.config`: `site: https://www.gagliano.dev`, `trailingSlash: always`): visibility can only change at build time, hence the need for a scheduled rebuild.

## Scope
In:
- A pure, unit-testable function `isPublished(post, today)` and its use inside `getPublishedPosts()`. Rule: visible iff `!draft` and `publishedAt` calendar date ≤ `today`, where `today` is the current calendar date in `Europe/Rome` at build time.
- A build-time override `PUBLISH_AS_OF=YYYY-MM-DD` (environment variable, read in one place only) to make the behaviour deterministic for tests and for author previews. It must never be set in the production workflows.
- A scheduled deploy: a `schedule` trigger (cron, UTC) that runs the same build and deploy as `push`, once a day.
- Clear failure messages: referential integrity must distinguish "draft" from "scheduled for <date>".
- Documentation of the rule in `docs/ARCHITETTURA.md` (short) and a ROADMAP row (Italian).

Out (explicitly):
- Per-post time of day, time zones per post, any editing UI, notifications, social posting, newsletters.
- Changing the post schema or the frontmatter of existing posts.
- Importing any essay or article (F1b and later phases). Until F1c is DONE, every future-dated post must keep `draft: true`.

## Author decisions required BEFORE coding (stop and ask if missing)
1. Publication moment: daily cron time. Default proposal: `10 5 * * *` UTC (06:10 in Rome in winter, 07:10 in summer). Confirm or change.
2. A published post that has a `relates` link to a scheduled (future) post: fail the build (default, safest) or silently drop the edge until the target is published.
3. In `astro dev`: show scheduled posts like drafts (default) or hide them.

## Author decisions (recorded 2026-12-02)
1. Cron `10 5 * * *` UTC (default accepted).
2. Relation from a published post to a scheduled post: **hide the edge** until the target's day (not the default). The build logs one `[pubblicazione]` line naming source, target and date. A relation to a draft or a missing post still fails the build.
3. `astro dev`: scheduled posts are shown like drafts (default accepted).
4. Already-published essays keep their dates (22 and 13 November); the proposed calendar applies to new pieces only.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| F1c-1 | `isPublished` is pure and covered by tests: draft; future date; same day; past date; Rome midnight boundaries in winter (UTC+1) and summer (UTC+2); `PUBLISH_AS_OF` override | `npm test` runs the new tests, all pass; list the cases in the test names | PASS | `npm test`: 24/24, of which 10 in `tests/schedule.test.ts`, named after the cases: draft; future date; same day; past date; bare date in Rome; Rome midnight in winter (22:59:59Z/23:00Z); Rome midnight in summer (21:59:59Z/22:00Z); timestamp read in Rome; override; invalid override (2026-02-30, 2026-13-01, …) |
| F1c-2 | A fixture post with `draft: false` and a future date is absent from every output | build with `PUBLISH_AS_OF` before the date; `grep -r "<slug>" dist` returns nothing (pages, `feed.xml`, sitemap, `/leggi/`, `/esplora/`, graph data) | PASS | Temporary fixture `f1c-fixture-target` (draft false, 2026-12-09) plus `f1c-fixture-source` relating to it, not committed. `PUBLISH_AS_OF=2026-12-08 npx astro build`, then `grep -rl f1c-fixture-target dist` returns nothing (pages, feed, sitemap, /leggi/, /esplora/ graph JSON) |
| F1c-3 | The same post appears everywhere on and after its date | rebuild with `PUBLISH_AS_OF=<date>`; the page `dist/p/<slug>/index.html` exists and the slug appears in the feed, `/leggi/` and the sitemap | PASS | Same fixtures with `PUBLISH_AS_OF=2026-12-09`: `dist/p/f1c-fixture-target/index.html` exists; the slug appears in `feed.xml`, `sitemap-0.xml`, `/leggi/`, `/esplora/`; the source page links to it (1 href) |
| F1c-4 | Direct URL of a scheduled post returns the site's 404 (file absent from `dist`) | `test ! -e dist/p/<slug>/index.html` before the date | PASS | With `PUBLISH_AS_OF=2026-12-08`: `test -e dist/p/f1c-fixture-target/index.html` reports page ABSENT |
| F1c-5 | Relation to a scheduled post follows the author decision 2, with an explicit message naming the post and its date | build fixture with the relation; capture the output | PASS | Decision 2 = hide. On 2026-12-08 the log shows `[pubblicazione] "f1c-fixture-source" punta a "f1c-fixture-target", programmato per il 2026-12-09: legame nascosto fino a quel giorno.`, and the source page has 0 links to the target. With the target as a draft the build fails: `[relazioni] "f1c-fixture-source" punta a "f1c-fixture-target" che è una bozza.` |
| F1c-6 | No second code path: all post consumers use `getPublishedPosts()` | `grep -rn "getCollection('posts'" src` returns only `src/lib/posts.ts` | PASS | `grep -rn "getCollection('posts'" src` → only `src/lib/posts.ts:16`. Consumers via `getPublishedPosts()`: `feed.xml.ts`, `leggi/index.astro`, `p/[...slug].astro`, `c/[...slug].astro`, `lib/graph/build.ts` (→ `/esplora/`) |
| F1c-7 | The workflow has a `schedule` trigger, `PUBLISH_AS_OF` is not set in any workflow, deploy permissions unchanged | review of `.github/workflows/*.yml`; `grep -rn PUBLISH_AS_OF .github` returns nothing | PASS | `deploy.yml` has `schedule: - cron: '10 5 * * *'`; `grep -rn PUBLISH_AS_OF .github` returns nothing; `permissions` block unchanged (the diff touches only `on:`) |
| F1c-8 | A scheduled run actually deploys | after merge, the author (or the agent via the Actions tab) shows a green run triggered by `schedule`; link to the run | PASS | Deploy to GitHub Pages #23, event `schedule`, branch `main` @ `33b55ce`, created 2026-12-03T05:24:07Z, jobs build and deploy `success` ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47042306733)) |
| F1c-9 | Known limits of GitHub scheduled workflows are documented with sources retrieved in the session (delays, behaviour after periods of repository inactivity, default-branch only) and a fallback is written: manual `workflow_dispatch` | the doc text cites the official GitHub documentation URL(s) fetched in the session; if the page cannot be fetched, the criterion stays NOT-DONE | PASS | `docs/ARCHITETTURA.md` §6.6 quotes https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows (fetched in the session on 2026-12-07, HTTP 200): delays and dropped runs at high load, default branch only and latest commit, auto-disable after 60 days without activity in a public repository (this one is public) and how it is reactivated, UTC by default with an optional IANA timezone, 5-minute minimum interval. Fallback `workflow_dispatch` documented in the same section |
| F1c-10 | Gate commands green | `npm test`, `node scripts/check-contrast.mjs`, `npx astro build` | PASS | `npm test` 24/24; `check-contrast` all pairs pass; `npx astro build` Complete; `check-dist` OK (6 pages, 2 essays identical to bundle) |
| F1c-11 | Roadmap updated honestly | F1c row added; F1c-8 and F1c-9 stay NOT-DONE until evidenced | PASS | F1c row added to `docs/ROADMAP.md`, with F1c-8 and F1c-9 NOT-DONE |

## Constraints
- Language: agent-facing files in English; human-facing text (ROADMAP, site copy, error messages shown to the author) in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources. Claims about GitHub Actions behaviour (cron delays, inactivity rules) must come from the official docs retrieved in the session, not from memory.
- The date comparison must use calendar dates in `Europe/Rome` (no naive UTC comparison, no dependency on the build machine's local time zone). Prefer `Intl.DateTimeFormat` over adding a library.
- Do not commit `.claude/`. Never force-push; if the remote is ahead, fetch and rebase.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. F1c-8 can only be PASS after a real scheduled run.

## Findings log (append-only, dated, never revisionist)
- 2026-12-02: `publishedAt` does not gate visibility today (`src/lib/posts.ts`, `src/pages/feed.xml.ts`): a future-dated post with `draft: false` would be published at the next deploy. Found while planning the publication calendar.
- 2026-12-02: `deploy.yml` has no `schedule` trigger; only `verify-domain.yml` is scheduled (weekly).
- 2026-12-02: implemented. `getPublishedPosts()` was already the only reader of the posts collection; the rule lives in `src/lib/schedule.ts`. The publication day of a post is its `publishedAt` read in Europe/Rome, so a bare date stays on its own day; a timestamp after 23:00Z (winter) moves to the next day.
- 2026-12-02: docs.github.com is not reachable from this session (curl: proxy 403; fetch: ENOTFOUND). The F1c-9 limits are not written from memory.
- 2026-12-02: `getPublishedPosts()` runs once per page, so the hidden-relation warning is deduplicated per build.
- 2026-12-03: first scheduled run green: Deploy #23 (https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47042306733). Cron `10 5 * * *` UTC, run created at 05:24:07Z, i.e. 14 minutes after the scheduled minute (observed, one sample; no claim on GitHub's guarantees, see F1c-9).
- 2026-12-07: docs.github.com added to the environment's allowed hosts (author approved). curl through the session proxy: HTTP 200 on https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows; the WebFetch agent still fails (ENOTFOUND: it does not use the session network). Quotes copied into `docs/ARCHITETTURA.md` §6.6. F1c-9 PASS. Findings for the author: (a) the repository is public, so the daily deploy stops by itself after 60 days without repository activity; (b) GitHub now accepts `timezone` on a schedule, so `10 5 * * *` could become a fixed Rome time all year. Both are author decisions; nothing changed in the workflow.
- 2026-12-07: Author decision: schedule in `Europe/Rome`. `deploy.yml` now `cron: '10 6 * * *'` with `timezone: 'Europe/Rome'` (06:10 Rome all year, the old winter time). Syntax as in the docs example (`cron` then `timezone` in the same schedule item). Evidence that it fires at 06:10 Rome: the next scheduled Deploy run (05:10Z in winter); to be recorded here. The 60-day auto-disable question is still open with the author.
