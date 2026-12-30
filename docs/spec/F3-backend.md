# Phase spec: F3 · Backend on Cloudflare (persistence, backups, metrics, contacts, reactions, comments)

Status: NOT STARTED (spec approved by the author on 2026-12-30: «Approvo la PR 71»)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

## Objective (one sentence)
Give the static site a small backend inside the same Cloudflare Worker that serves it, in TypeScript, so that the contact form really delivers, readers can react to and comment on articles (pre-moderated), the author moderates from `/admin`, data has tested backups, and the author can see the backend's health and anonymous page views, with no tracking cookies and no third-party calls beyond Turnstile.

## Background
- Author, 2026-12-30, verbatim: «Al momento abbiamo un sito statico. Vorrei adesso iniziare a strutturare anche tutto il BE per la persistenza, archivio, ricerca, log, telemetria e misure. Come le portiamo a bordo, Cloudeflare è ancora l'host più adatto?» Then, on the option list in the migration thread: «Si aprila e decidiamo tutto passo passo: opzione A.» Option A = everything on Cloudflare, in TypeScript, in the site's own Worker.
- This reverses decisions D4, D5 and D7 of `docs/ARCHITETTURA.md` (SQLite + Litestream, single VPS, .NET 10 Minimal API). The note recording it is appended there, dated; the original table is not rewritten.
- The old F3 in the roadmap (reactions and pre-moderated comments, restore proven) is the base of this phase; its gate (idempotency and rate-limit tests, working admin queue, privacy page published, restore proven) is kept.
- Dependency: hosting phase H1 (PR #69) moves the site to a Worker with static assets only and is not merged yet (it waits for the author's DNS steps). F3a code builds on top of it; nothing here can be deployed before #69 is merged and the `run-off-at-the-mouth.me` zone is active.
- The site stays offline (`OFFLINE` file) until the author removes it. The backend respects the same switch (F3a-12).

## Facts read in session (developers.cloudflare.com and www.cloudflare.com, 2026-12-30)
| Service | Free plan figure used here | Source page |
|---|---|---|
| Workers | 100,000 requests/day, 10 ms CPU per invocation; Paid from $5/month | workers/platform/pricing |
| Static assets + Worker | `assets.run_worker_first` accepts an array of route patterns, so only listed routes invoke the Worker | workers/static-assets/routing/worker-script |
| D1 | 5 M rows read/day, 100,000 rows written/day, 500 MB per database, 5 GB total, Time Travel 7 days (Paid 30); FTS5 available | d1/platform/pricing, d1/platform/limits, d1/sql-api/sql-statements |
| R2 | 10 GB-month, 1 M class A, 10 M class B per month, egress free; lifecycle rules can delete objects after N days. Standard storage price above the free tier becomes $0.0185/GB-month for subscriptions from 2027-01-01 | r2/pricing, r2/buckets/object-lifecycles |
| Analytics Engine | 100,000 data points written/day, 10,000 read queries/day; data kept 3 months | analytics/analytics-engine/pricing, analytics/analytics-engine/limits |
| Workers Logs | retention 7 days; Free ingestion 0.5 GB/day per account | workers/observability/logs/workers-logs |
| Turnstile | Free, up to 20 widgets | turnstile/plans |
| Email Service | Sending is free to verified destination addresses on every plan; on Workers Free it can send only to those | email-service/platform/pricing |
| Access (Zero Trust Free) | $0, 50 user limit | www.cloudflare.com/plans/zero-trust-services |
| Access JWT | Validate the `Cf-Access-Jwt-Assertion` header against `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, checking the application AUD | cloudflare-one/.../validating-json |
| Web Analytics | Beacon script loaded from `static.cloudflareinsights.com` (third party) | web-analytics/faq |

Expected load (a personal site, a few hundred articles, rare writes) stays far inside every Free figure above: expected cost **$0/month**. This is an estimate from the published limits, not a measurement; F3a-14 measures it after a month online.

## Decisions of the author (2026-12-30, one card each, in the project thread)
| # | Question | Decision |
|---|---|---|
| F3-D1 | What goes on the backend first | The whole old F3: contact form, reactions, pre-moderated comments (the agent had recommended the contact form alone; the author chose the whole set) |
| F3-D2 | How the author signs in to moderate | Cloudflare Access in front of `/admin` and `/api/v1/admin/*`; the Worker also verifies the Access JWT on every admin request and refuses without it |
| F3-D3 | How contact messages reach the author | Saved in D1 **and** emailed with their full text to the author's verified address (Cloudflare Email Service) |
| F3-D4 | What a commenter gives | Only a chosen display name and the text; no email, no account; every comment waits in `/admin` before it appears |
| F3-D5 | Which reactions | The three of the original design: «Chiaro», «Utile», «Fa pensare»; positive only, toggle; a count is shown only from 5 up |
| F3-D6 | What «archivio» means | Backups of the database: a nightly export of D1 to R2, kept beyond the 7-day Time Travel, with a restore actually tested |
| F3-D7 | Search towards 300 articles | Stays as it is: the static in-browser index on 5 fields (title, description, topics, series, level). No backend search now; D1 FTS5 is the path if full text is ever needed |
| F3-D8 | Logs, telemetry, measures | Workers Logs (7 days) and Analytics Engine counters for backend health (errors, spam blocked, messages and comments received), plus anonymous page views sent by the site to `/api/v1/hit`: no cookie, no IP, no identifier; data kept 3 months. No Cloudflare Web Analytics |
| F3-D9 | Retention | Contact messages 12 months; rejected comments 30 days; approved comments until someone asks to remove them; IP hashes 24 hours; database backups 30 days, rolling |
| F3-D10 | Delivery | Three sub-phases, one PR each: F3a, F3b, F3c |

## Sub-phases
| Sub-phase | Content | Depends on |
|---|---|---|
| **F3a** · Base, backups, measures, contacts | Worker script next to the static assets; D1 schema and migrations; nightly backup to R2 and restore script; retention purge; health counters and page-view beacon; `/admin` behind Access with the contact messages; the contact form really sends | #69 merged, `.me` zone active, the author's inputs F3a-I1…I4 |
| **F3b** · Reactions | The three reactions under each article, toggle, threshold 5, rate limit | F3a |
| **F3c** · Comments and moderation | Comment form (name + text), depth 1, moderation queue in `/admin`, removal on request | F3a |

F3b and F3c get their own acceptance criteria, proposed to the author when each starts; the author decides their look by seeing screenshots, as in earlier phases. This spec details F3a only.

## F3a · Scope
In:
- `wrangler.jsonc` (from H1) gains a `main` Worker script, bindings (D1 `DB`, R2 `BACKUP`, Analytics Engine `METRICS`, `send_email` `MAIL`), secrets (Turnstile secret key, IP-hash key, Access team name and AUD, Analytics Engine read token) and cron triggers. `assets.run_worker_first` lists only `/api/*` and `/admin/*`: every other path is served as a static asset without running the Worker.
- Worker code under `worker/` in TypeScript, routing kept in pure modules testable under `node --test` like the rest of the repo; bindings injected behind small interfaces.
- D1 schema with versioned migrations (`migrations/`): `contact_message`, `rate_limit`, plus the tables F3b and F3c will fill (created empty now so the backup and restore path covers them from day one). Every public POST that writes to D1 (contact now; reactions and comments later) carries an idempotency key, enforced by a UNIQUE constraint. `/api/v1/hit` writes no D1 row and is exempt: page views are approximate counts and a duplicate beacon is accepted.
- `POST /api/v1/contact`: validates as `normalize()` in `src/lib/contact/send.ts` does, checks Turnstile server side, applies a rate limit keyed on HMAC(key, day ‖ IP), stores the message, emails it to the author. A new `ContactSender` in `send.ts` calls this endpoint. **Amendment to CON-5:** `send()` gains a second argument, the Turnstile token, which `src/scripts/contact.ts` reads from the widget's `cf-turnstile-response` field of the form; the page markup only gains the widget container. `send.ts` stays free of DOM code.
- Delivery as a small outbox: the row is inserted first with `mail_status = pending`, then the email is sent and the row marked `sent`. A failed send leaves `pending`/`failed` with an attempt count; the cron retries rows older than 5 minutes, up to 5 attempts, then leaves them `failed` and visible in `/admin`. A retried request with the same idempotency key never inserts a second row and sends only if the row is not `sent`. Guarantee: a stored message is never lost and is emailed at least once; a duplicate email is possible only if the Worker dies between the send and the status update.
- Turnstile widget on `/contatti/` only; CSP widened only for `challenges.cloudflare.com`.
- `POST /api/v1/hit`: body = the page path only. The Worker accepts it only if the path is in the list of public pages generated at build time (else 204 and nothing written), and only within a Workers Rate Limiting binding keyed on HMAC(key, IP) computed in memory and never stored (approximate, per Cloudflare location). Writes one Analytics Engine data point (path, and nothing else). The beacon is sent with `navigator.sendBeacon`, only for pages of this site, never for `/admin`. No cookie, no storage, no header-derived field is written. Forged hits within the limits remain possible: the numbers are an indication, not an audit.
- Health counters in Analytics Engine: per route, outcome (ok, invalid, spam, rate-limited, error).
- Workers Logs with `invocation_logs: false`: Cloudflare's per-request invocation logs keep request headers, including `cf-connecting-ip` (workers-logs docs, read 2026-12-30). The Worker writes its own structured log lines (route, outcome, duration, error class), never IP, email, name or message text.
- `/admin` (behind Access): contact messages list, read, delete; a «Misure» view with page views per path and the health counters for the last 30 days, read through the Analytics Engine SQL API.
- Cron, nightly: export every D1 table to R2 as one dated object; purge per F3-D9 (contact messages older than 12 months, `rate_limit` rows older than 24 hours). R2 lifecycle rule: delete backups after 30 days.
- `scripts/restore-d1.mjs`: restores one backup object into an empty D1 database (local or remote) and prints row counts per table.
- Docs: `docs/ARCHITETTURA.md` dated note; `docs/F3-guida.md` with the author's dashboard steps (Access application, verified email address, Turnstile widget, R2 bucket and lifecycle rule, secrets); roadmap and findings.

Out (explicitly):
- Reactions (F3b), comments (F3c).
- Backend search, full text or semantic (F3-D7).
- Any third-party script in the browser other than Turnstile; Cloudflare Web Analytics.
- The privacy notice text: it is the author's (CON-D5). F3a provides the place for it and refuses to go live without it (F3a-12).
- Removing `OFFLINE`, DNS, repository visibility (H1 and the migration thread).

## F3a · Inputs needed from the author (not decided by the agent)
| # | Input | Why |
|---|---|---|
| F3a-I1 | The email address that receives contact messages, verified in Cloudflare (it goes in a secret/variable, never in git) | F3-D3 |
| F3a-I2 | The sender address on `run-off-at-the-mouth.me` (e.g. a `noreply@` address), once the zone is active and onboarded in Email Service | F3-D3 |
| F3a-I3 | The privacy notice text, including the retention periods of F3-D9 | GDPR; CON-D5 |
| F3a-I4 | Wording of the success and failure messages of the form (the agent proposes, the author approves, as in CON-D3) | Site copy is the author's |

## F3a · Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| F3a-1 | Only `/api/*` and `/admin/*` run the Worker; every other path is a static asset | `wrangler.jsonc` `run_worker_first` array; `check-dist`-style test on the config; `curl -sI` on a page shows no Worker header after deploy | NOT-VERIFIED | |
| F3a-2 | D1 migrations apply from empty and are idempotent | `wrangler d1 migrations apply --local` twice on a fresh DB, second run applies 0 | NOT-VERIFIED | |
| F3a-3 | A valid contact message is stored once and emailed once, even if the same request is sent twice; a failed email is retried by the cron and never lost | Integration tests: same idempotency key twice → 1 row, 1 mail call; mail binding failing → row `pending`, cron run with mail restored → `sent`, 1 mail call; 5 failures → `failed`, shown in `/admin` | NOT-VERIFIED | |
| F3a-4 | Invalid input, missing/failed Turnstile, and over-limit requests are refused with distinct status codes and nothing is stored | Unit + integration tests: 400, 403, 429; row count unchanged | NOT-VERIFIED | |
| F3a-5 | No IP or IP-derived value is stored except the 24-hour rate-limit HMAC, and the purge removes it | Schema review test (no column besides `rate_limit.key_hash`); purge test with clock moved forward 25 h | NOT-VERIFIED | |
| F3a-6 | `/admin` and `/api/v1/admin/*` refuse any request without a valid Access JWT for the configured AUD, even if Access were misconfigured | Tests: no header → 403; bad signature → 403; wrong AUD → 403; expired → 403; valid (test key) → 200 | NOT-VERIFIED | |
| F3a-7 | The page-view beacon sends only the path, sets no cookie or storage, and is skipped on `/admin` | Playwright: request body = path; `document.cookie`, `localStorage`, `sessionStorage` empty; no request on `/admin` | NOT-VERIFIED | |
| F3a-8 | On every public page the only third-party origin contacted by the browser is `challenges.cloudflare.com`, and only on `/contatti/` (`/admin` is excluded: its Access login is a redirect to the team's Access domain by design) | Playwright network log on every public page | NOT-VERIFIED | |
| F3a-16 | `/api/v1/hit` writes nothing for a path outside the public page list or over the rate limit | Unit + integration tests: unknown path → 204, 0 data points; burst over the limit → 0 extra data points | NOT-VERIFIED | |
| F3a-17 | No log line written by the Worker contains an IP, email, name or message text, and invocation logs are off | Config test on `observability.logs.invocation_logs = false`; test capturing `console` output on every route with seeded personal data | NOT-VERIFIED | |
| F3a-9 | The nightly backup writes one object per night containing every table | Cron handler test against local D1/R2: object present, row counts match | NOT-VERIFIED | |
| F3a-10 | **Restore proven**: a backup restored into an empty database gives the same row counts and contents | `node scripts/restore-d1.mjs <object>` on a fresh local D1, diff per table = 0; repeated once on the remote after deploy | NOT-VERIFIED | |
| F3a-11 | Retention runs as decided: contact messages older than 12 months deleted; R2 lifecycle deletes backups after 30 days | Purge test with dates moved; lifecycle rule shown by `wrangler r2 bucket lifecycle list` | NOT-VERIFIED | |
| F3a-12 | The contact endpoint refuses (503) while `OFFLINE` exists or while the privacy notice is missing from `/contatti/` | Build-time flag test; integration test | NOT-VERIFIED | |
| F3a-13 | The page JS budget and every existing gate still pass | `npm test`, `node scripts/check-contrast.mjs`, `npx astro build`, `node scripts/check-dist.mjs`, `npm run test:visual` | NOT-VERIFIED | |
| F3a-14 | After 30 days online, measured usage is inside the Free plan and cost is $0 | Cloudflare dashboard usage for Workers, D1, R2, Analytics Engine; screenshot | NOT-VERIFIED | |
| F3a-15 | `/admin` «Misure» shows page views per path and health counters for the last 30 days | Playwright on a local run with seeded Analytics Engine responses; one screenshot per theme | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, copy or data: stop and ask the author (F3a-I1…I4).
- Technical claims anchored to files/lines or to sources read in the session; the tooling (wrangler, the Workers test integration) is pinned and its docs re-read when implementation starts.
- No secret in git. `.dev.vars` is gitignored.

## Definition of Done gate
All F3a criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. F3 as a whole is DONE only when F3a, F3b and F3c are, and the old gate holds: idempotency and rate-limit tests, working admin queue, privacy page published, restore proven.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: Spec opened. Ten decisions taken by the author one at a time (F3-D1…D10). Prices and limits read on developers.cloudflare.com and www.cloudflare.com in this session (the two hosts were allowed by the author for this).
- 2026-12-30: The agent recommended starting with the contact form alone; the author chose the whole old F3 (F3-D1). Splitting into F3a/F3b/F3c (F3-D10) keeps each review small.
- 2026-12-30: Measured for F3-D7 on the build of main (eb9dca4): the `/leggi/` search index (`#l-index`) holds 11 posts in 4,178 bytes (1,718 gzip), about 380 bytes per post. Linear extrapolation to 300 posts: about 114 KB uncompressed. Estimate, not a measurement at 300.
- 2026-12-30: Spec approved by the author («Approvo la PR 71»), including F3a-12, which the agent had flagged as its own addition. F3a starts after PR #69; the four inputs F3a-I1…I4 are asked when each is needed.
- 2026-12-30: Review of PR #71 (Copilot, 5 points) and the privacy draft led to engineering amendments, none changing an author decision: `/hit` exempt from idempotency keys, with a path allowlist and an in-memory rate limit (F3a-16); the Turnstile token reaches the endpoint through a second `send()` argument (CON-5 amended); contact delivery as an outbox with cron retries (F3a-3 reworded: at least once, never lost); F3a-8 limited to public pages; invocation logs off because they keep `cf-connecting-ip` (F3a-17). F3-D8 still holds: Workers Logs are kept, with our own lines only.
